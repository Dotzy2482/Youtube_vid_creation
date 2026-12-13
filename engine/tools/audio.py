"""Music bed + sound effects, all synthesized, mixed under the narration.

  python3 engine/tools/audio.py videos/<slug>

Reads <video>/script.json ("music" sections + "music_style"), build/timeline.json,
build/cues.json (written by the renderer) and build/narration.wav; writes
build/mix.wav (44.1 kHz stereo). The narration goes through a small voice chain
(high-pass, mud cut, presence, 3:1 compressor) so the TTS sits forward in the mix.
"""
import json, os, sys, wave
import numpy as np
from scipy import signal

VID = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else "videos/karun-hazinesi")
B = os.path.join(VID, "build")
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


def sfx_freeze(d=0.6):
    """freeze-frame: shutter clack + falling 'tape stop' tone"""
    t = t_(d)
    clack = hp(noise(d), 2500) * (env(len(t), 0.0003, 0.012) + np.roll(env(len(t), 0.0003, 0.015), int(0.05 * SR)) * 0.7)
    f = 620 * np.exp(-t * 5) + 70
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.003, 0.35, 2) * 0.6
    return clack * 0.8 + lp(tone, 2000)


def sfx_wink(d=0.45):
    t = t_(d)
    up = np.sin(2 * np.pi * np.cumsum(900 + 1600 * (t / d) ** 0.6) / SR) * env(len(t), 0.003, 0.12, 3) * 0.35
    put(up, bell(mtof(98), d) * 0.5, 0)
    return up


def sfx_tick(d=0.12):
    return bell(2100, d, ((1, 1), (2.3, 0.3))) * 0.5 + hp(noise(d), 4000) * env(int(d * SR), 0.0003, 0.004) * 0.3


def sfx_bell(d=1.0):
    """tram bell: ding-ding"""
    out = np.zeros(int(d * SR))
    strike = bell(1046, 0.8, ((1, 1), (2.76, 0.45), (5.4, 0.2), (8.9, 0.08)))
    put(out, strike * 0.8, 0)
    put(out, strike * 0.65, int(0.2 * SR))
    return out


def sfx_buzz(d=0.55):
    t = t_(d)
    x = np.sign(np.sin(2 * np.pi * 104 * t)) + np.sign(np.sin(2 * np.pi * 110.5 * t))
    return lp(x, 2500) * env(len(t), 0.005, d, 0.6) * 0.25


def sfx_brake(d=0.9):
    t = t_(d)
    squeal = np.sin(2 * np.pi * np.cumsum(2900 + 140 * np.sin(2 * np.pi * 7 * t)) / SR) * 0.25
    hiss = bp(noise(d), 2200, 5200) * 0.35
    rumble = lp(noise(d), 180, 3) * 2.5
    fade = np.minimum(1, t / 0.05) * np.clip(1 - t / d, 0, 1) ** 1.5
    return (squeal + hiss + rumble) * fade


def sfx_whistle(d=0.55):
    t = t_(d)
    f = 2850 + 260 * np.sign(np.sin(2 * np.pi * 26 * t))          # pea-whistle trill
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + bp(noise(d), 2500, 3500) * 0.3
    return x * np.minimum(1, t / 0.02) * np.clip((d - t) / 0.08, 0, 1) * 0.35


def sfx_scratch(d=0.5):
    """record scratch: noise through a band that swings back and forth"""
    t = t_(d)
    n = noise(d)
    out = np.zeros_like(n)
    blocks = 40
    L = len(n) // blocks
    for i in range(blocks):
        ph = i / blocks
        fc = 500 + 2600 * abs(np.sin(np.pi * ph * 2.2))
        seg = bp(n[max(0, i * L - 300):(i + 1) * L], fc * 0.7, min(fc * 1.5, 15000))
        out[i * L:(i + 1) * L] = seg[-L:]
    return out * np.minimum(1, t / 0.01) * np.clip((d - t) / 0.06, 0, 1) * 0.9


def sfx_poof(d=0.7):
    t = t_(d)
    puff = lp(noise(d), 1800, 2) * env(len(t), 0.004, 0.22, 3)
    thump = np.sin(2 * np.pi * (140 * np.exp(-t * 12) + 50) * t) * env(len(t), 0.001, 0.1) * 0.6
    sparkle = np.zeros(len(t))
    put(sparkle, bell(mtof(93), 0.5) * 0.15, 0)
    return puff * 1.2 + thump + sparkle


SFX = {k[4:]: v for k, v in globals().items() if k.startswith("sfx_")}


# ---------------- music ----------------
STYLES = {
    # Karun: playful-mysterious, D phrygian dominant
    "mystery": dict(bpm=104,
                    bass=[38, 38, 45, 38, 39, 39, 38, 36],
                    melody=[74, None, 75, 74, 78, None, 77, 75, 74, None, 70, 72, 74, None, None, None,
                            74, None, 75, 74, 78, 79, 81, None, 79, 78, 75, None, 74, None, None, None],
                    chords=[[50, 54, 57], [51, 55, 58], [50, 54, 57], [48, 52, 55]], oompah=False),
    # Istanbul con-man caper: A hicaz (A Bb C# D E F G), bouncy oom-pah at 116 bpm
    "caper": dict(bpm=116,
                  bass=[45, 40, 45, 40, 46, 41, 45, 40],
                  melody=[76, None, 77, 76, 73, None, 74, 73, 70, None, 69, None, 73, 74, 76, None,
                          81, None, 79, 77, 76, None, 77, 76, 74, 73, 70, None, 69, None, None, None],
                  chords=[[57, 61, 64], [58, 62, 65], [55, 58, 62], [57, 61, 64]], oompah=True),
}
SAD = dict(chords=[[57, 60, 64], [53, 57, 60], [55, 58, 62], [52, 56, 59]],
           melody=[69, None, None, None, 72, None, 71, None, 69, None, None, None, 68, None, None, None])


def music(total, sections, style="mystery"):
    """Synth band. Modes per section: intro, groove, tension, build, stop (clock only), sad."""
    S = STYLES[style]
    bpm = S["bpm"]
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
    bassline, melody, chords = S["bass"], S["melody"], S["chords"]

    def mkpads(chs):
        out = {}
        for ci, ch in enumerate(chs):
            d = beat * 8
            x = sum(saw(mtof(m), d) + saw(mtof(m) * 1.005, d) for m in ch)
            out[ci] = lp(x, 900) * np.minimum(1, np.minimum(t_(d) / 0.6, (d - t_(d)) / 0.6)) / 6
        return out
    pads, sadpads = mkpads(chords), mkpads(SAD["chords"])
    plucks = {m: pluck(mtof(m), 0.6, 0.6, 0.995) for m in set(x for x in melody + SAD["melody"] if x) | {74, 77, 81, 86}}
    bplucks = {m: pluck(mtof(m), 0.9, 0.3, 0.997) for m in set(bassline) | {38}}
    stabs = {ci: sum(pluck(mtof(m + 12), 0.25, 0.7, 0.99) for m in ch) / len(ch) for ci, ch in enumerate(chords)}

    t, step = 0.0, 0
    while t < total + 1:
        m = mode(t)
        bar_pos = step % 32           # 32 eighth notes = 4 bars
        ci = (step // 16) % 4
        if step % 16 == 0 and m not in ("stop",):
            P = sadpads if m == "sad" else pads
            g = 0.7 if m == "sad" else 0.55 if m != "groove" else 0.4
            add(P[ci], t, g, -0.2)
            add(P[ci], t + 0.012, g, 0.2)
        if m == "sad":
            mm = SAD["melody"][step % 16]
            if mm:
                add(plucks[mm], t, 0.4, 0.15)
        elif m == "stop":
            if step % 2 == 0:
                add(tick if step % 4 == 0 else tock, t, 0.35, 0.3 if step % 4 else -0.3)
        elif m in ("groove", "build"):
            if S["oompah"] and step % 4 == 2:
                add(stabs[ci], t, 0.55, 0.2)
            if step % 4 == 0:
                add(kick, t, 0.9)
            if step % 8 == 4:
                add(snare, t, 0.55)
            add(hat, t, 0.5 if step % 2 else 0.8, 0.3)
            if step % 2 == 0 and not (S["oompah"] and step % 4 == 2):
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


def voice_chain(v):
    """TTS polish: 80 Hz high-pass, mud cut, presence lift, 3:1 RMS compressor, peak 0.9."""
    v = hp(v, 80)
    v = v - 0.3 * bp(v, 220, 420)
    v = v + 0.3 * bp(v, 2200, 4200) + 0.1 * hp(v, 9000)
    v = v / (np.max(np.abs(v)) + 1e-9) * 0.9
    rms = np.sqrt(np.maximum(lp(v * v, 25, 1), 1e-10))
    thr = 0.08
    gain = np.where(rms > thr, (rms / thr) ** (1 / 3 - 1), 1.0)
    gain = lp(gain, 15, 1)
    v = v * gain
    return v / (np.max(np.abs(v)) + 1e-9) * 0.9


def main():
    tl = json.load(open(os.path.join(B, "timeline.json"), encoding="utf-8"))
    cues = json.load(open(os.path.join(B, "cues.json")))
    script = json.load(open(os.path.join(VID, "script.json"), encoding="utf-8"))
    total = tl["duration"]
    n = int(total * SR)
    voice = voice_chain(read_wav(os.path.join(B, "narration.wav")))[:n]
    voice = np.pad(voice, (0, n - len(voice)))

    # music sections: script.json "music": [[shot, mode], ...] -> each runs until the next entry
    shots = {}
    for sh in tl["shots"]:
        shots.setdefault(sh["shot"], sh["start"])
    plan = [(shots[name], mode) for name, mode in script.get("music", [[tl["shots"][0]["shot"], "groove"]])]
    plan.sort()
    sections = [(a, plan[i + 1][0] if i + 1 < len(plan) else total + 5, m) for i, (a, m) in enumerate(plan)]
    sections[0] = (0, sections[0][1], sections[0][2])
    mus = music(total, sections, script.get("music_style", "mystery"))
    # sidechain: duck the music under the voice and carve the speech band (0.8-4 kHz) out of it,
    # so the narration stays intelligible (checked with Whisper on the final mix)
    envv = np.abs(voice)
    envv = signal.sosfilt(signal.butter(1, 6, fs=SR, output="sos"), envv)
    act = np.clip(envv / 0.04, 0, 1)
    mus = mus - np.stack([bp(mus[:, 0], 800, 4000), bp(mus[:, 1], 800, 4000)], 1) * (0.6 * act)[:, None]
    mus *= (0.5 * (1 - 0.78 * act))[:, None]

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

    # effects: same speech-band carve + a lighter duck, so they punch in the gaps but never cover a word
    fx = fx - np.stack([bp(fx[:, 0], 700, 6000), bp(fx[:, 1], 700, 6000)], 1) * (0.7 * act)[:, None]
    fx *= (1 - 0.45 * act)[:, None]
    if os.environ.get("STEMS"):          # debug: write stems for intelligibility checks
        for name, x in (("voice", np.stack([voice, voice], 1) * 0.95), ("music", mus), ("fx", fx * 0.55)):
            with wave.open(os.path.join(B, f"stem_{name}.wav"), "wb") as w:
                w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
                w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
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
