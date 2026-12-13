"""Synthesize the narration line by line with Piper and build timeline.json.

Each line is synthesized separately so every shot knows exactly when its
narration starts and ends. Word timings for the captions are estimated:
silent gaps in the audio are matched to punctuation in the caption text,
then words inside each stretch get time in proportion to their length.
"""
import json, os, re, sys, wave
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICES = os.environ.get("VOICE_DIR", os.path.join(ROOT, "build", "voices"))
OUT = os.path.join(ROOT, "build")

try:
    from piper_tts import PiperVoice, SynthesisConfig
except ImportError:  # older piper-tts
    from piper import PiperVoice, SynthesisConfig

LEAD_IN = 0.12      # silence before the first word
TAIL = 1.6          # end card hold after the last line
FPS = 30
DRAMATIC_PAUSE = 0.38


def trim(x, sr, thr=0.012, keep=0.03):
    idx = np.where(np.abs(x) > thr)[0]
    if len(idx) == 0:
        return x
    a = max(0, idx[0] - int(keep * sr))
    b = min(len(x), idx[-1] + int(keep * sr))
    return x[a:b]


def silent_gaps(x, sr, win=0.02, thr_db=-38, min_len=0.09):
    """Return centres (s) of pauses inside the clip, longest first info kept."""
    n = int(win * sr)
    frames = len(x) // n
    rms = np.array([np.sqrt(np.mean(x[i * n:(i + 1) * n] ** 2) + 1e-12) for i in range(frames)])
    db = 20 * np.log10(rms / (np.max(rms) + 1e-12))
    quiet = db < thr_db
    gaps, i = [], 0
    while i < frames:
        if quiet[i]:
            j = i
            while j < frames and quiet[j]:
                j += 1
            s, e = i * win, j * win
            if e - s >= min_len and s > 0.15 and e < len(x) / sr - 0.15:
                gaps.append((s, e))
            i = j
        else:
            i += 1
    return gaps


UNITS = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"]
TENS = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"]


def tr_number(n):
    """Turkish reading of an integer, used only to estimate how long it takes to say."""
    out = ""
    if n >= 1000:
        k = n // 1000
        out += ("" if k == 1 else UNITS[k]) + "bin"
        n %= 1000
    if n >= 100:
        h = n // 100
        out += ("" if h == 1 else UNITS[h]) + "yüz"
        n %= 100
    return out + TENS[n // 10] + UNITS[n % 10]


def spoken_weight(word):
    w = re.sub(r"[^\wçğıöşüâîûÇĞİÖŞÜÂÎÛ0-9]", "", word)
    w = re.sub(r"\d+", lambda m: tr_number(int(m.group())), w)
    return max(1.5, len(w))


BREAK_RE = re.compile(r"[,.:;!?…]+[\"']?$")


def word_timings(cap, dur, gaps):
    words = cap.split()
    weights = [spoken_weight(w) for w in words]
    breaks = [i for i, w in enumerate(words[:-1]) if BREAK_RE.search(w)]
    total_w = sum(weights)
    # expected time of each break if speech were uniform
    cum = np.cumsum(weights)
    used, cuts = set(), []
    for bi in breaks:
        est = cum[bi] / total_w * dur
        best, bd = None, 0.6  # only accept a gap within 0.6 s of the estimate
        for gi, (gs, ge) in enumerate(gaps):
            if gi in used:
                continue
            c = (gs + ge) / 2
            if abs(c - est) < bd and (not cuts or gs > cuts[-1][2]):
                best, bd = gi, abs(c - est)
        if best is not None:
            used.add(best)
            cuts.append((bi, gaps[best][0], gaps[best][1]))
    # build segments of words between matched cuts
    segs, start_word, t0 = [], 0, 0.0
    for bi, gs, ge in cuts:
        segs.append((start_word, bi + 1, t0, gs))
        start_word, t0 = bi + 1, ge
    segs.append((start_word, len(words), t0, dur))
    out = []
    for a, b, s, e in segs:
        ws = weights[a:b]
        tot = sum(ws)
        t = s
        for k, w in enumerate(words[a:b]):
            d = (e - s) * ws[k] / tot
            out.append({"w": w, "s": round(t, 3), "e": round(t + d, 3)})
            t += d
    return out


def main():
    script = json.load(open(os.path.join(ROOT, "script.json"), encoding="utf-8"))
    vname = script["voice"]
    model = os.path.join(VOICES, f"vits-piper-{vname}", f"{vname}.onnx")
    voice = PiperVoice.load(model)
    cfg = SynthesisConfig(length_scale=script.get("length_scale", 1.0),
                          noise_scale=0.6, noise_w_scale=0.75)
    os.makedirs(os.path.join(OUT, "lines"), exist_ok=True)

    sr = None
    pieces, t = [], LEAD_IN
    lines_out = []
    for ln in script["lines"]:
        say = ln.get("say", ln["cap"])
        # " | " in the spoken text marks a deliberate dramatic pause
        parts = []
        for k, part in enumerate(say.split("|")):
            chunks = list(voice.synthesize(part.strip(), syn_config=cfg))
            sr = chunks[0].sample_rate
            a = trim(np.concatenate([c.audio_float_array for c in chunks]).astype(np.float32), sr)
            if k:
                parts.append(np.zeros(int(DRAMATIC_PAUSE * sr), dtype=np.float32))
            parts.append(a)
        audio = np.concatenate(parts)
        dur = len(audio) / sr
        gaps = silent_gaps(audio, sr)
        words = word_timings(ln["cap"], dur, gaps)
        for w in words:
            w["s"] = round(w["s"] + t, 3)
            w["e"] = round(w["e"] + t, 3)
        lines_out.append({"id": ln["id"], "shot": ln["shot"], "start": round(t, 3),
                          "end": round(t + dur, 3), "cap": ln["cap"], "words": words})
        pieces.append((t, audio))
        print(f"{ln['id']:8s} {t:6.2f}s  +{dur:5.2f}s  gaps={len(gaps)}")
        t += dur + ln.get("pause", 0.25)

    total = t + TAIL
    mix = np.zeros(int(total * sr) + sr, dtype=np.float32)
    for st, a in pieces:
        i = int(st * sr)
        mix[i:i + len(a)] += a
    mix = mix[:int(total * sr)]
    mix = mix / (np.max(np.abs(mix)) + 1e-9) * 0.9
    with wave.open(os.path.join(OUT, "narration.wav"), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes((mix * 32767).astype(np.int16).tobytes())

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
        s["start"] = round(max(0.0, s["start"] - (0.12 if i else 0)), 3)
    for i, s in enumerate(shots):
        s["end"] = shots[i + 1]["start"] if i + 1 < len(shots) else round(total, 3)

    timeline = {"fps": FPS, "duration": round(total, 3), "title": script["title"],
                "lines": lines_out, "shots": shots}
    json.dump(timeline, open(os.path.join(OUT, "timeline.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    print(f"total {total:.2f}s, {len(shots)} shots")


if __name__ == "__main__":
    main()
