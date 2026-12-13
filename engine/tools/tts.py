"""Narration: Piper TTS line by line, exact word timings, best take chosen by ear (Whisper).

  python3 engine/tools/tts.py videos/<slug>

script.json:
  "voice": "tr_TR-dfki-medium", "length_scale": 0.86, "takes": 3,
  "lexicon": {"osman": "[[ˈɔsman]]"},            # optional pronunciation fixes
  "lines": [{"id", "shot", "cap", "pause"?, "rate"?}]
    cap    caption text = what is said. Numbers are read out by trtext.py.
           " | " inside cap = short dramatic pause (0.32 s), " || " = long (0.65 s);
           pause marks never show up in the captions.
    pause  silence after the line (s), default 0.12
    rate   multiplies length_scale for this line (>1 slower, <1 faster)

Word timings come from Piper's own phoneme alignment (per-phoneme sample counts),
so captions and on-word animation cues land exactly on the spoken word.
Each line is synthesized `takes` times (Piper is not deterministic); Whisper
transcribes every take and the one heard most correctly wins.

Writes build/lines/<id>.wav, build/narration.wav, build/timeline.json, build/asr_report.json
"""
import json, os, re, subprocess, sys, wave
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import trtext

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
VOICES = os.path.join(REPO, ".cache", "voices")
VOICE_URL = "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-{v}.tar.bz2"

try:
    from piper_tts import PiperVoice, SynthesisConfig
except ImportError:  # older piper-tts
    from piper import PiperVoice, SynthesisConfig

LEAD_IN = 0.10      # silence before the first word
TAIL = 1.4          # end card hold after the last line
FPS = 30
PAUSES = {"|": 0.32, "||": 0.65}
SENT_GAP = 0.06     # extra air between sentences inside one line
PUNCT = set(",.!?;:…")
TAKE_JITTER = [(1.0, 1.0, 1.0), (0.8, 0.75, 1.0), (1.15, 1.2, 0.98), (0.9, 1.1, 1.02), (0.7, 0.9, 1.0), (1.1, 0.8, 1.0)]


def load_voice(name):
    model = os.path.join(VOICES, f"vits-piper-{name}", f"{name}.onnx")
    if not os.path.exists(model):
        os.makedirs(VOICES, exist_ok=True)
        print("downloading voice", name)
        subprocess.run(f"curl -sSL {VOICE_URL.format(v=name)} | tar xj -C {VOICES}", shell=True, check=True)
    return PiperVoice.load(model, include_alignments=True)


def synth_part(voice, text, cfg):
    """Synthesize one pause-free part. Returns audio and [(start_s, end_s)] per spoken word."""
    audio, words, off = [], [], 0
    sr = voice.config.sample_rate
    for ch in voice.synthesize(text, syn_config=cfg, include_alignments=True):
        a = ch.audio_float_array
        al = ch.phoneme_alignments
        if al:
            pos, cur = off, None
            for p in al:
                n = int(p.num_samples)
                if p.phoneme in ("^", "$", "_"):
                    pass
                elif p.phoneme == " ":
                    if cur:
                        words.append(cur); cur = None
                elif p.phoneme in PUNCT:
                    pass                                # pause after the word, not part of it
                else:
                    if cur is None:
                        cur = [pos, pos + n]
                    else:
                        cur[1] = pos + n
                pos += n
            if cur:
                words.append(cur)
        else:
            words = None
        audio.append(a)
        off += len(a)
        gap = np.zeros(int(SENT_GAP * sr), dtype=np.float32)
        audio.append(gap)
        off += len(gap)
    audio = np.concatenate(audio[:-1]) if audio else np.zeros(1, np.float32)
    if words is not None:
        words = [(s / sr, e / sr) for s, e in words]
    return audio, words


def synth_line(voice, ln, lex, cfg):
    """One take of a whole line: parts split by pause marks, word timings per caption token."""
    sr = voice.config.sample_rate
    toks = ln["cap"].split()
    # split tokens into parts at pause marks
    parts, cur = [], []
    for t in toks:
        if t in PAUSES:
            parts.append((cur, PAUSES[t])); cur = []
        else:
            cur.append(t)
    parts.append((cur, 0.0))
    audio, tok_times, t0 = [], [], 0.0
    for ptoks, pause_after in parts:
        if not ptoks:
            continue
        _, per, say = trtext.speakable(" ".join(ptoks), lex)
        a, wt = synth_part(voice, say, cfg)
        dur = len(a) / sr
        n_spoken = sum(per)
        if wt is None or len(wt) != n_spoken:
            # alignment unavailable or espeak split/merged a word: spread by spoken length
            print(f"   ! {ln['id']}: {0 if wt is None else len(wt)} aligned words vs {n_spoken} expected, estimating")
            weights = [max(1, len(w)) for w in say.split()]
            tot, acc, wt = sum(weights), 0.0, []
            for w in weights:
                wt.append((acc / tot * dur, (acc + w) / tot * dur)); acc += w
        k = 0
        for tok, n in zip(ptoks, per):
            if n == 0:
                continue
            s, e = wt[k][0], wt[k + n - 1][1]
            tok_times.append({"w": tok, "s": t0 + s, "e": t0 + e})
            k += n
        audio.append(a)
        t0 += dur
        if pause_after:
            audio.append(np.zeros(int(pause_after * sr), dtype=np.float32))
            t0 += pause_after
    audio = np.concatenate(audio)
    # trim: keep 40 ms before the first word, 90 ms after the last
    a0 = max(0.0, tok_times[0]["s"] - 0.04)
    a1 = min(len(audio) / sr, tok_times[-1]["e"] + 0.09)
    audio = audio[int(a0 * sr):int(a1 * sr)]
    for w in tok_times:
        w["s"] = round(w["s"] - a0, 3)
        w["e"] = round(w["e"] - a0, 3)
    return audio, tok_times


def write_wav(path, x, sr):
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def main():
    vdir = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
    out = os.path.join(vdir, "build")
    os.makedirs(os.path.join(out, "lines"), exist_ok=True)
    script = json.load(open(os.path.join(vdir, "script.json"), encoding="utf-8"))
    voice = load_voice(script["voice"])
    sr = voice.config.sample_rate
    lex = trtext.load_lexicon(script)
    base_ls = script.get("length_scale", 1.0)
    takes = int(os.environ.get("TAKES", script.get("takes", 3)))
    try:
        import asr
        asr.recognizer()
    except (SystemExit, Exception) as e:  # no Whisper model: single take, no check
        print("ASR not available, one take per line:", e)
        asr, takes = None, 1

    t = LEAD_IN
    pieces, lines_out, report = [], [], []
    for ln in script["lines"]:
        best = None
        for k in range(takes):
            # Piper repeats itself for identical settings, so each take nudges the noise a little
            ns, nw, lsj = TAKE_JITTER[k % len(TAKE_JITTER)]
            cfg = SynthesisConfig(length_scale=base_ls * ln.get("rate", 1.0) * lsj,
                                  noise_scale=script.get("noise_scale", 0.667) * ns,
                                  noise_w_scale=script.get("noise_w", 0.8) * nw)
            audio, words = synth_line(voice, ln, lex, cfg)
            if asr:
                heard = asr.transcribe(audio, sr)
                wer, wrong = asr.diff(ln["cap"].replace("||", "").replace("|", ""), heard)
            else:
                heard, wer, wrong = "", 0.0, []
            dur = len(audio) / sr
            cand = (wer, k, audio, words, heard, wrong, dur)
            if best is None or wer < best[0] - 1e-9:
                best = cand
            if wer == 0:
                break
        wer, k, audio, words, heard, wrong, dur = best
        write_wav(os.path.join(out, "lines", ln["id"] + ".wav"), audio, sr)
        for w in words:
            w["s"] = round(w["s"] + t, 3)
            w["e"] = round(w["e"] + t, 3)
        lines_out.append({"id": ln["id"], "shot": ln["shot"], "start": round(t, 3),
                          "end": round(t + dur, 3), "cap": ln["cap"], "words": words})
        report.append({"id": ln["id"], "wer": round(wer, 3), "heard": heard, "wrong": wrong, "take": k})
        pieces.append((t, audio))
        flag = "  " if not wrong else "!!"
        print(f"{flag} {ln['id']:10s} {t:6.2f}s +{dur:5.2f}s  take {k}  WER {wer:4.0%}  {'; '.join(f'{a}→{b}' for a, b in wrong)}")
        t += dur + ln.get("pause", 0.12)

    total = t + TAIL
    mix = np.zeros(int(total * sr) + sr, dtype=np.float32)
    for st, a in pieces:
        i = int(st * sr)
        mix[i:i + len(a)] += a
    mix = mix[:int(total * sr)]
    mix = mix / (np.max(np.abs(mix)) + 1e-9) * 0.9
    write_wav(os.path.join(out, "narration.wav"), mix, sr)

    # shots: contiguous runs of lines sharing a shot id
    shots = []
    for ln in lines_out:
        if shots and shots[-1]["shot"] == ln["shot"]:
            shots[-1]["lines"].append(ln["id"])
        else:
            shots.append({"shot": ln["shot"], "lines": [ln["id"]], "start": ln["start"]})
    shots[0]["start"] = 0.0
    for i, s in enumerate(shots):
        # cut a hair before the next line starts so the new picture leads the voice
        s["start"] = round(max(0.0, s["start"] - (0.1 if i else 0)), 3)
    for i, s in enumerate(shots):
        s["end"] = shots[i + 1]["start"] if i + 1 < len(shots) else round(total, 3)

    timeline = {"fps": FPS, "duration": round(total, 3), "title": script["title"],
                "lines": lines_out, "shots": shots}
    json.dump(timeline, open(os.path.join(out, "timeline.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump(report, open(os.path.join(out, "asr_report.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    n_bad = sum(1 for r in report if r["wrong"])
    print(f"total {total:.2f}s, {len(shots)} shots, {n_bad} lines with ASR differences")


if __name__ == "__main__":
    main()
