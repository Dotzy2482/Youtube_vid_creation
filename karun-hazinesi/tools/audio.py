"""Music bed + sound effects, all synthesized, mixed under the narration.

Reads build/timeline.json, build/cues.json (written by the renderer) and
build/narration.wav; writes build/mix.wav (44.1 kHz stereo).
"""
import json, os, subprocess, wave
import numpy as np
from scipy import signal

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = os.path.join(ROOT, "build")
SR = 44100
rng = np.random.default_rng(7)


def put(out, s, i):
    s = s[: max(0, len(out) - i)]
    out[i:i + len(s)] += s


def t_(d):
    return np.arange(int(d * SR)) / SR


def env(n, a=0.005, d=0.2, curve=4.0):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-curve * np.maximum(0, t - a) / max(d, 1e-3))
    return e


def bp(x, lo, hi, order=2):
    sos = signal.butter(order, [lo, hi], btype="band", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def lp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, btype="low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, btype="high", fs=SR, output="sos"), x)


def noise(d):
    return rng.standard_normal(int(d * SR))


def saw(f, d):
    t = t_(d)
    return 2 * ((t * f) % 1) - 1


def pluck(f, d, bright=0.5, decay=0.996):
    """Karplus-Strong string."""
    n = int(d * SR)
    p = max(2, int(SR / f))
    buf = rng.uniform(-1, 1, p)
    buf = lp(buf, 800 + 6000 * bright, 1) if p > 8 else buf
    out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = decay * 0.5 * (buf[i % p] + buf[(i + 1) % p])
    return out


def bell(f, d=1.2, partials=((1, 1), (2.01, 0.5), (3.02, 0.25), (4.9, 0.12))):
    t = t_(d)
    x = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * (2.5 + m)) for m, a in partials)
    return x * env(len(t), 0.002, d, 1.0)


def sweep(f0, f1, d, shape="exp"):
    t = t_(d)
    f = f0 * (f1 / f0) ** (t / d) if shape == "exp" else f0 + (f1 - f0) * t / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def mtof(m):
    return 440 * 2 ** ((m - 69) / 12)


# ---------------- sound effects ----------------
def sfx_whoosh(d=0.38):
    n = noise(d)
    t = t_(d)
    out = np.zeros_like(n)
    # moving band: split into blocks with rising centre frequency
    blocks = 12
    L = len(n) // blocks
    for i in range(blocks):
        fc = 300 * (12 ** (i / blocks))
        seg = bp(n[max(0, i * L - 400):(i + 1) * L], fc * 0.6, min(fc * 1.8, 16000))
        out[i * L:(i + 1) * L] = seg[-L:]
    return out * np.sin(np.pi * t / d) ** 2 * 0.5


def sfx_shimmer(d=1.2):
    out = np.zeros(int(d * SR))
    for k, m in enumerate([84, 88, 91, 96, 100]):
        s = bell(mtof(m), d - k * 0.07) * 0.25
        i = int(k * 0.07 * SR)
        put(out, s, i)
    return out


def sfx_sparkle(d=1.0):
    out = np.zeros(int(d * SR))
    for k in range(9):
        s = bell(mtof(88 + rng.integers(0, 14)), 0.5) * 0.18
        i = int(rng.uniform(0, d - 0.5) * SR)
        put(out, s, i)
    return out + sfx_shimmer(d) * 0.6


def sfx_ding(d=1.4):
    return bell(mtof(88), d) * 0.5 + bell(mtof(95), d) * 0.25


def sfx_stamp(d=0.35):
    t = t_(d)
    thump = np.sin(2 * np.pi * (110 * np.exp(-t * 10) + 45) * t) * env(len(t), 0.001, 0.09)
    click = hp(noise(d), 1500) * env(len(t), 0.0005, 0.02)
    return thump * 0.9 + click * 0.4


def chord_stab(notes, d, cutoff=2500, decay=0.5):
    x = sum(saw(mtof(m), d) + saw(mtof(m) * 1.004, d) for m in notes)
    return lp(x, cutoff) * env(int(d * SR), 0.01, decay, 2.5) / len(notes)


def sfx_sting(d=1.3):
    t = t_(d)
    boom = np.sin(2 * np.pi * (60 * np.exp(-t * 3) + 30) * t) * env(len(t), 0.002, 0.5)
    return chord_stab([38, 50, 53, 57, 62], d, 3000, 0.45) * 0.9 + boom * 0.7


def sfx_hit(d=1.8):
    t = t_(d)
    boom = np.sin(2 * np.pi * (80 * np.exp(-t * 4) + 28) * t) * env(len(t), 0.001, 0.8)
    crash = lp(noise(d), 5000) * env(len(t), 0.001, 0.35)
    return boom * 0.9 + crash * 0.25 + chord_stab([38, 41, 45, 50, 56], d, 2200, 0.7) * 0.8


def sfx_boing(d=0.6):
    t = t_(d)
    f = 180 + 260 * (t / d) + 40 * np.sin(2 * np.pi * 14 * t) * np.exp(-t * 3)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.005, 0.35) * 0.5


def sfx_keys(d=0.5):
    out = np.zeros(int(d * SR))
    for k in range(10):
        f = rng.uniform(3000, 7000)
        s = bell(f, 0.12, ((1, 1), (1.53, 0.6), (2.4, 0.3))) * 0.12
        i = int(rng.uniform(0, d - 0.13) * SR)
        put(out, s, i)
    return out


def sfx_coins(d=0.8):
    out = np.zeros(int(d * SR))
    for k in range(16):
        f = rng.uniform(2200, 5200)
        s = bell(f, 0.18, ((1, 1), (2.7, 0.5), (5.1, 0.25))) * 0.12
        i = int((k / 16) ** 1.3 * (d - 0.19) * SR)
        put(out, s, i)
    return out


def sfx_dig(d=0.3):
    t = t_(d)
    thud = np.sin(2 * np.pi * (90 * np.exp(-t * 14) + 50) * t) * env(len(t), 0.002, 0.08)
    dirt = bp(noise(d), 300, 2500) * env(len(t), 0.01, 0.12) * 0.35
    return thud * 0.7 + dirt


def sfx_magic(d=1.6):
    out = np.zeros(int(d * SR))
    for k, m in enumerate([74, 77, 81, 86, 89, 93, 98]):
        s = bell(mtof(m), 0.9) * 0.18
        i = int(k * 0.08 * SR)
        put(out, s, i)
    sw = hp(noise(d), 2000) * np.sin(np.pi * t_(d) / d) ** 2 * 0.12
    pad = chord_stab([62, 66, 69, 74], d, 4000, 1.0) * 0.5
    return out + sw + pad


def sfx_night(d):
    t = t_(d)
    out = np.zeros(len(t))
    for c in range(3):
        f = 4300 + c * 350
        gate = (np.sin(2 * np.pi * (3.1 + c * 0.7) * t + c) > 0.6) * (np.sin(2 * np.pi * 45 * t) > 0)
        out += np.sin(2 * np.pi * f * t) * gate * 0.05
    return lp(out, 6000) + lp(noise(d), 400) * 0.02


def sfx_waves(d):
    t = t_(d)
    return lp(noise(d), 700) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.25 * t)) * 0.25


def sfx_horn(d=1.3):
    x = lp(saw(98, d) + saw(98 * 1.5, d) * 0.5, 600)
    return x * env(int(d * SR), 0.12, 1.0, 1.2) * 0.35


def sfx_thunder(d=2.4):
    t = t_(d)
    crack = hp(noise(d), 1200) * env(len(t), 0.001, 0.06) * 0.6
    rumble = lp(noise(d), 160, 4) * env(len(t), 0.05, 1.4, 2.0) * 4
    return crack + rumble


def sfx_rain(d):
    t = t_(d)
    fade = np.minimum(1, np.minimum(t / 0.3, (d - t) / 0.3))
    return hp(lp(noise(d), 9000), 1500) * 0.08 * fade


def sfx_typing(d):
    out = np.zeros(int(d * SR))
    tt = 0.0
    while tt < d - 0.05:
        s = hp(noise(0.03), 2500) * env(int(0.03 * SR), 0.0005, 0.008) * 0.3
        i = int(tt * SR)
        put(out, s, i)
        tt += rng.uniform(0.07, 0.16)
    return out


def sfx_paper(d=0.3):
    t = t_(d)
    return bp(noise(d), 1500, 7000) * np.sin(np.pi * t / d) ** 1.5 * 0.35


def sfx_gavel(d=0.4):
    t = t_(d)
    knock = (np.sin(2 * np.pi * 190 * t) + 0.6 * np.sin(2 * np.pi * 640 * t)) * env(len(t), 0.0005, 0.05)
    return knock * 0.8 + hp(noise(d), 2000) * env(len(t), 0.0003, 0.01) * 0.5


def sfx_count(d):
    out = np.zeros(int(d * SR))
    n = int(d / 0.045)
    for k in range(n):
        s = np.sin(2 * np.pi * (900 + k * 25) * t_(0.02)) * env(int(0.02 * SR), 0.0005, 0.006) * 0.25
        i = int(k * 0.045 * SR)
        put(out, s, i)
    return out


def sfx_fanfare(d=1.4):
    out = np.zeros(int(d * SR))
    for k, m in enumerate([62, 66, 69, 74]):
        s = chord_stab([m, m + 12], d - k * 0.12, 3200, 0.6 if k < 3 else 1.0) * 0.5
        i = int(k * 0.12 * SR)
        put(out, s, i)
    return out


def sfx_crowd(d):
    t = t_(d)
    x = sum(saw(mtof(m) * (1 + 0.004 * np.sin(2 * np.pi * (5 + k) * t)), d) for k, m in enumerate([57, 60, 64, 69]))
    x = bp(x, 400, 1200)
    return x * np.minimum(1, np.minimum(t / 0.4, (d - t) / 0.5)) * 0.06


def sfx_scan(d=0.25):
    t = t_(d)
    return np.sin(2 * np.pi * 1350 * t) * (np.sin(2 * np.pi * 28 * t) > 0) * env(len(t), 0.002, 0.2, 1) * 0.18


def sfx_swoosh2(d=0.7):
    return sfx_whoosh(d) * 1.1


def sfx_drumroll(d):
    out = np.zeros(int(d * SR) + SR // 10)
    tt = 0.0
    while tt < d:
        g = 0.15 + 0.85 * (tt / d) ** 1.5
        s = bp(noise(0.05), 1200, 6000) * env(int(0.05 * SR), 0.0005, 0.02) * 0.35 * g
        i = int(tt * SR)
        put(out, s, i)
        tt += 0.038
    return out


def sfx_clang(d=1.6):
    t = t_(d)
    x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, a, k in [(210, 1, 2.2), (472, 0.7, 2.8), (833, 0.5, 3.5), (1310, 0.35, 4), (2045, 0.2, 5)])
    return x * 0.35 + hp(noise(d), 1500) * env(len(t), 0.0005, 0.03) * 0.5


def sfx_pop(d=0.12):
    t = t_(d)
    return np.sin(2 * np.pi * (700 * np.exp(-t * 25) + 250) * t) * env(len(t), 0.001, 0.05) * 0.45


def sfx_sad(d=2.4):
    out = np.zeros(int(d * SR))
    notes = [(58, 0.0, 0.42), (57, 0.45, 0.42), (56, 0.9, 0.42), (55, 1.35, 1.0)]
    for m, st, ln in notes:
        tt = t_(ln)
        vib = 1 + (0.02 * np.sin(2 * np.pi * 6 * tt) if ln > 0.5 else 0)
        f = mtof(m) * vib
        x = 2 * ((np.cumsum(f) / SR) % 1) - 1
        x = lp(x, 1100) * env(len(tt), 0.03, ln * 0.8, 1.5)
        i = int(st * SR)
        put(out, x * 0.3, i)
    return out


def sfx_vault(d=1.0):
    t = t_(d)
    return sfx_stamp(d) * 0.8 + sfx_clang(d) * 0.3 + lp(noise(d), 200) * env(len(t), 0.01, 0.3) * 0.6


def sfx_slide(d=0.5):
    t = t_(d)
    return bp(noise(d), 200, 1500) * np.sin(np.pi * t / d) * 0.25


SFX = {k[4:]: v for k, v in globals().items() if k.startswith("sfx_")}


# ---------------- music ----------------
def music(total, sections):
    """Playful-mysterious loop in D (phrygian dominant flavour) at 104 bpm."""
    bpm = 104
    beat = 60 / bpm
    n = int(total * SR) + SR * 3
    L = np.zeros(n)
    R = np.zeros(n)

    def add(x, at, gain=1.0, pan=0.0):
        i = int(at * SR)
        if i >= n:
            return
        x = x[: n - i] * gain
        L[i:i + len(x)] += x * (1 - pan) * 0.7071 * 1.0
        R[i:i + len(x)] += x * (1 + pan) * 0.7071 * 1.0

    def mode(t):
        for a, b, m in sections:
            if a <= t < b:
                return m
        return "groove"

    kick = (lambda: np.sin(2 * np.pi * (110 * np.exp(-t_(0.3) * 20) + 45) * t_(0.3)) * env(int(0.3 * SR), 0.001, 0.12))()
    snare = bp(noise(0.2), 900, 7000) * env(int(0.2 * SR), 0.001, 0.06) * 0.5
    hat = hp(noise(0.05), 7000) * env(int(0.05 * SR), 0.0005, 0.012) * 0.35
    tick = bell(1900, 0.08, ((1, 1), (2.3, 0.3))) * 0.25
    tock = bell(1300, 0.08, ((1, 1), (2.3, 0.3))) * 0.25
    # D phrygian dominant: D Eb F# G A Bb C
    bassline = [38, 38, 45, 38, 39, 39, 38, 36]          # one note per beat pair
    melody = [74, None, 75, 74, 78, None, 77, 75, 74, None, 70, 72, 74, None, None, None,
              74, None, 75, 74, 78, 79, 81, None, 79, 78, 75, None, 74, None, None, None]
    chords = [[50, 54, 57], [51, 55, 58], [50, 54, 57], [48, 52, 55]]
    pads = {}
    for ci, ch in enumerate(chords):
        d = beat * 8
        x = sum(saw(mtof(m), d) + saw(mtof(m) * 1.005, d) for m in ch)
        x = lp(x, 900) * np.minimum(1, np.minimum(t_(d) / 0.6, (d - t_(d)) / 0.6)) / 6
        pads[ci] = x
    plucks = {m: pluck(mtof(m), 0.6, 0.6, 0.995) for m in set(x for x in melody if x) | {74, 77, 81, 86}}
    bplucks = {m: pluck(mtof(m), 0.9, 0.3, 0.997) for m in set(bassline)}

    t, step = 0.0, 0
    while t < total + 1:
        m = mode(t)
        bar_pos = step % 32           # 32 eighth notes = 4 bars
        if step % 16 == 0:
            ci = (step // 16) % 4
            add(pads[ci], t, 0.55 if m != "groove" else 0.4, -0.2)
            add(pads[ci], t + 0.012, 0.55 if m != "groove" else 0.4, 0.2)
        if m in ("groove", "build"):
            if step % 4 == 0:
                add(kick, t, 0.9)
            if step % 8 == 4:
                add(snare, t, 0.55)
            add(hat, t, 0.5 if step % 2 else 0.8, 0.3)
            if step % 2 == 0:
                add(bplucks[bassline[(step // 4) % 8]], t, 0.9)
            mm = melody[bar_pos]
            if mm and m == "groove":
                add(plucks[mm], t, 0.45, -0.25)
            if m == "build" and step % 2 == 0:
                add(plucks[[74, 77, 81, 86][(step // 2) % 4]], t, 0.35, 0.25)
        elif m == "tension":
            if step % 4 == 0:
                add(bplucks[38], t, 1.0)
            add(tick if step % 2 == 0 else tock, t, 0.7, 0.4 if step % 2 else -0.4)
            if step % 8 == 0:
                add(kick, t, 0.6)
        elif m == "intro":
            add(tick if step % 2 == 0 else tock, t, 0.6, 0.4 if step % 2 else -0.4)
            if step % 8 == 0:
                add(bplucks[38], t, 0.8)
        t += beat / 2
        step += 1
    mix = np.stack([L, R], 1)[: int(total * SR)]
    # gentle fade out at the end
    fo = int(1.5 * SR)
    mix[-fo:] *= np.linspace(1, 0, fo)[:, None]
    return mix


def read_wav(path):
    with wave.open(path) as w:
        sr = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
        if w.getnchannels() == 2:
            x = x.reshape(-1, 2).mean(1)
    if sr != SR:
        x = signal.resample_poly(x, SR, sr)
    return x


def main():
    tl = json.load(open(os.path.join(B, "timeline.json"), encoding="utf-8"))
    cues = json.load(open(os.path.join(B, "cues.json")))
    total = tl["duration"]
    n = int(total * SR)
    voice = read_wav(os.path.join(B, "narration.wav"))[:n]
    voice = np.pad(voice, (0, n - len(voice)))

    shots = {s["shot"]: s for s in tl["shots"]}
    sections = [(0, shots["king"]["start"], "intro"),
                (shots["letter"]["start"], shots["germany"]["start"], "tension"),
                (shots["germany"]["start"], shots["outro"]["start"], "build")]
    mus = music(total, sections)
    # duck the music under the voice
    envv = np.abs(voice)
    envv = signal.sosfilt(signal.butter(1, 6, fs=SR, output="sos"), envv)
    duck = 1 - 0.55 * np.clip(envv / 0.05, 0, 1)
    mus *= (0.5 * duck)[:, None]

    fx = np.zeros((n, 2))
    for c in cues:
        f = SFX.get(c["name"])
        if f is None:
            print("no sfx for", c["name"])
            continue
        x = f(c["dur"]) if c.get("dur") else f()
        x = x / (np.max(np.abs(x)) + 1e-9) * 0.5 * c.get("gain", 1)
        i = int(c["t"] * SR)
        if i >= n:
            continue
        x = x[: n - i]
        pan = (hash(c["name"]) % 7 - 3) * 0.04
        fx[i:i + len(x), 0] += x * (1 - pan)
        fx[i:i + len(x), 1] += x * (1 + pan)

    mix = mus + fx * 0.55 + voice[:, None] * 0.95
    mix /= max(1.0, np.max(np.abs(mix)) / 0.98)
    out = os.path.join(B, "mix.wav")
    with wave.open(out, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    print("wrote", out, f"{total:.2f}s", len(cues), "cues")


if __name__ == "__main__":
    main()
