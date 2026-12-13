"""Whisper round-trip check: transcribe narration and diff it against what was meant.

The renderer box has no speakers, so this is the "ear": words Whisper hears
differently are the ones a listener is likely to stumble on too.

  python3 engine/tools/asr.py videos/<slug>          -> check every line of build/lines/
  python3 engine/tools/asr.py file.wav "beklenen metin"
"""
import difflib, json, os, re, sys, wave
import numpy as np

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ASR_DIR = os.path.join(REPO, ".cache", "asr", "sherpa-onnx-whisper-turbo")
ASR_URL = "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-turbo.tar.bz2"
_rec = None


def recognizer():
    global _rec
    if _rec is None:
        import sherpa_onnx
        if not os.path.exists(os.path.join(ASR_DIR, "turbo-tokens.txt")):
            sys.exit(f"Whisper modeli yok. İndir: curl -sSL {ASR_URL} | tar xj -C {os.path.dirname(ASR_DIR)}")
        _rec = sherpa_onnx.OfflineRecognizer.from_whisper(
            encoder=os.path.join(ASR_DIR, "turbo-encoder.int8.onnx"),
            decoder=os.path.join(ASR_DIR, "turbo-decoder.int8.onnx"),
            tokens=os.path.join(ASR_DIR, "turbo-tokens.txt"), language="tr", num_threads=4)
    return _rec


def transcribe(audio, sr):
    rec = recognizer()
    if sr != 16000:
        from scipy.signal import resample_poly
        audio = resample_poly(audio, 16000, sr)
    s = rec.create_stream()
    s.set_option("max_tokens_per_second", "20")   # fast Turkish narration otherwise gets cut off
    s.accept_waveform(16000, np.asarray(audio, dtype=np.float32))
    rec.decode_stream(s)
    return s.result.text.strip()


def read_wav(path):
    with wave.open(path) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
        return x, w.getframerate()


def norm_words(text):
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from trtext import speakable, lower_tr
    spoken = speakable(text, {})[2]           # numbers in either side become words
    spoken = lower_tr(spoken).replace("â", "a").replace("î", "i").replace("û", "u")
    return re.findall(r"[a-zçğıöşü]+", spoken)


def diff(expected, heard):
    a, b = norm_words(expected), norm_words(heard)
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    errs, wrong = 0, []
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op != "equal":
            errs += max(i2 - i1, j2 - j1)
            wrong.append((" ".join(a[i1:i2]) or "∅", " ".join(b[j1:j2]) or "∅"))
    return errs / max(1, len(a)), wrong


def main():
    arg = sys.argv[1]
    if arg.endswith(".wav"):
        x, sr = read_wav(arg)
        heard = transcribe(x, sr)
        print("duydu:", heard)
        if len(sys.argv) > 2:
            wer, wrong = diff(sys.argv[2], heard)
            print(f"WER {wer:.0%}", wrong)
        return
    tl = json.load(open(os.path.join(arg, "build", "timeline.json"), encoding="utf-8"))
    tot_err = tot = 0
    report = []
    for ln in tl["lines"]:
        x, sr = read_wav(os.path.join(arg, "build", "lines", ln["id"] + ".wav"))
        heard = transcribe(x, sr)
        wer, wrong = diff(ln["cap"], heard)
        n = len(norm_words(ln["cap"]))
        tot += n; tot_err += round(wer * n)
        flag = "OK " if not wrong else "!! "
        print(f"{flag}{ln['id']:10s} {wer:4.0%}  {heard}")
        for a, b in wrong:
            print(f"      beklenen «{a}»  duyulan «{b}»")
        report.append({"id": ln["id"], "cap": ln["cap"], "heard": heard, "wer": round(wer, 3), "wrong": wrong})
    print(f"\nToplam WER {tot_err / max(1, tot):.1%}  ({tot_err}/{tot} kelime)")
    json.dump(report, open(os.path.join(arg, "build", "asr_report.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
