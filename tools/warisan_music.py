"""Synthesize a gentle gamelan/Malay-inspired ambient score for the Warisan reel (no samples, no licence).
Pentatonic bonang-like bells, a soft drone, kompang/rebana hand-drum pulse and a gong on each scene."""
import os, wave
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "warisan", "assets", "sfx", "music.wav")
SR = 48000
INTRO, STEP, N, LINEUP, END = 3.6, 3.4, 14, 8.0, 3.2
DUR = INTRO + N * STEP + LINEUP + END
n = int(DUR * SR)
L = np.zeros(n); R = np.zeros(n)
rng = np.random.default_rng(3)


def add(sig, t, pan=0.0, gain=1.0):
    i = int(t * SR)
    if i >= n:
        return
    s = sig[: n - i] * gain
    L[i:i + len(s)] += s * (1 - pan) * 0.5 ** 0.5 * 1.2
    R[i:i + len(s)] += s * (1 + pan) * 0.5 ** 0.5 * 1.2


def bell(f, d=2.4):
    t = np.arange(int(d * SR)) / SR
    parts = [(1, 1.0, 2.2), (2.76, .45, 4.5), (5.40, .22, 7), (8.93, .08, 10)]
    s = sum(a * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * k) for m, a, k in parts)
    s *= np.minimum(1, t / .004)
    return s


def gong(f=58, d=5.0):
    t = np.arange(int(d * SR)) / SR
    s = (np.sin(2 * np.pi * f * t) + .55 * np.sin(2 * np.pi * (f * 1.012) * t)
         + .3 * np.sin(2 * np.pi * f * 2.02 * t) * np.exp(-t * 1.5) + .15 * np.sin(2 * np.pi * f * 3.1 * t) * np.exp(-t * 3))
    return s * np.exp(-t * .75) * np.minimum(1, t / .01)


def drum(low=True):
    d = .35
    t = np.arange(int(d * SR)) / SR
    if low:  # deep rebana "dum"
        f = 95 * np.exp(-t * 9) + 70
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 11)
    else:  # kompang slap "tak"
        s = rng.standard_normal(len(t)) * np.exp(-t * 45) * .6 + np.sin(2 * np.pi * 330 * t) * np.exp(-t * 30) * .4
    return s


# drone (A + E, slow swell)
t = np.arange(n) / SR
drone = (np.sin(2 * np.pi * 110 * t) * .5 + np.sin(2 * np.pi * 164.8 * t) * .3 + np.sin(2 * np.pi * 220.4 * t) * .15)
drone *= (0.55 + 0.45 * np.sin(2 * np.pi * t / 9.0) ** 2) * .09
L += drone; R += drone

# pentatonic scale (A C D E G) over two octaves
scale = [440 * 2 ** (s / 12) for s in (-12, -9, -7, -5, -2, 0, 3, 5, 7, 10, 12)]
BPM = 84
beat = 60 / BPM
melody = [5, 7, 8, 7, 5, 4, 3, 4, 5, 8, 9, 8, 7, 5, 4, 5,
          3, 4, 5, 7, 8, 7, 5, 3, 4, 5, 4, 3, 1, 3, 4, 5]
k = 0
tt = 1.2
while tt < DUR - 2.5:
    idx = melody[k % len(melody)]
    add(bell(scale[idx], 2.6), tt, pan=(-.35 if k % 2 else .35), gain=.16)
    if k % 4 == 0:
        add(bell(scale[max(idx - 5, 0)] / 2, 3.2), tt, pan=0, gain=.10)
    if k % 2 == 1:  # bonang interlock, softer, an octave up
        add(bell(scale[min(idx + 2, 10)] * 2, 1.2), tt + beat / 2, pan=.6, gain=.05)
    tt += beat
    k += 1

# hand-drum pulse from the first scene until the end card
tt = INTRO
pat = [(0, True), (1, False), (1.5, False), (2, True), (3, False), (3.5, True)]
while tt < DUR - END:
    for off, low in pat:
        add(drum(low), tt + off * beat, pan=(-.2 if low else .25), gain=(.22 if low else .09))
    tt += 4 * beat

# gong on intro and each scene change, lineup and end
for gt in [0.05] + [INTRO + i * STEP for i in range(N)] + [INTRO + N * STEP, INTRO + N * STEP + LINEUP]:
    add(gong(), gt, gain=.22)

# simple stereo reverb (feedback comb filters)
def reverb(x, delays=(0.0297, 0.0371, 0.0411, 0.0437), fb=.72, mix=.28):
    out = np.zeros_like(x)
    for d in delays:
        D = int(d * SR * 2.1)
        y = x.copy()
        for i in range(D, len(y), D):
            y[i:i + D] += y[i - D:i][: len(y[i:i + D])] * fb
        out += y
    return x * (1 - mix) + out / len(delays) * mix

L = reverb(L); R = reverb(R, delays=(0.0313, 0.0353, 0.0427, 0.0451))

# fades + normalize
fade_in, fade_out = int(1.0 * SR), int(2.5 * SR)
env = np.ones(n); env[:fade_in] = np.linspace(0, 1, fade_in); env[-fade_out:] = np.linspace(1, 0, fade_out)
L *= env; R *= env
peak = max(np.abs(L).max(), np.abs(R).max())
L, R = L / peak * .89, R / peak * .89
data = (np.stack([L, R], 1) * 32767).astype(np.int16)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with wave.open(OUT, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(data.tobytes())
print("wrote", OUT, f"{DUR:.2f}s")
