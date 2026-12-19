"""Synthesize the GPT-6.3 Astra explainer soundtrack (pad + pulse + SFX), 48 kHz stereo WAV.

Everything is generated here, so no music licence is needed. Hit times match astra/index.html.
"""
import os
import wave

import numpy as np

SR = 48000
DUR = 47.0
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "astra", "assets", "audio", "soundtrack.wav")

rng = np.random.default_rng(7)
N = int(SR * DUR)
t = np.arange(N) / SR
L = np.zeros(N)
R = np.zeros(N)


def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def env_adsr(n, a, r):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    if na:
        e[:na] = np.linspace(0, 1, na) ** 2
    if nr:
        e[-nr:] *= np.linspace(1, 0, nr) ** 2
    return e


def add(sig, start, gain=1.0, pan=0.0):
    i = int(start * SR)
    if i >= N:
        return
    sig = sig[: N - i]
    gl, gr = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    L[i:i + len(sig)] += sig * gain * gl * 1.414
    R[i:i + len(sig)] += sig * gain * gr * 1.414


def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for k in range(len(x)):  # small signals only
        acc = (1 - a) * x[k] + a * acc
        y[k] = acc
    return y


def onepole(x, cutoff):
    # vectorised-ish one-pole using scipy-free recursion in blocks
    from itertools import accumulate
    a = np.exp(-2 * np.pi * cutoff / SR)
    return np.fromiter(accumulate(x * (1 - a), lambda p, v: p * a + v), float, len(x))


# ---------- pad: soft additive chords ----------
CHORDS = [  # (start, dur, notes)
    (0.0, 9.5, [50, 57, 62, 64, 69]),     # D add9
    (9.5, 9.0, [47, 54, 59, 62, 66]),     # Bm
    (18.5, 10.0, [43, 50, 55, 59, 62, 66]),  # Gmaj7
    (28.5, 10.5, [45, 52, 57, 61, 64, 69]),  # A
    (39.0, 8.0, [50, 57, 62, 66, 69, 74]),   # D
]
for st, du, notes in CHORDS:
    n = int((du + 1.5) * SR)
    tt = np.arange(n) / SR
    e = env_adsr(n, 1.6, 2.2)
    for j, m in enumerate(notes):
        f = midi(m)
        s = np.zeros(n)
        for h, amp in [(1, 1.0), (2, 0.35), (3, 0.12), (4, 0.06)]:
            for det in (-0.12, 0.12):
                s += amp * np.sin(2 * np.pi * f * h * (1 + det / 100) * tt + j)
        s *= 0.5 + 0.5 * np.sin(2 * np.pi * (0.13 + j * 0.03) * tt + j) * 0.35 + 0.35
        add(s * e * 0.016, st, pan=(j / max(1, len(notes) - 1)) * 1.2 - 0.6)

# shimmering high arpeggio after the title
arp = [74, 78, 81, 86, 81, 78]
for k in range(int((42 - 5.2) / 0.3)):
    ts = 5.2 + k * 0.3
    m = arp[k % len(arp)] + (0 if ts < 28.5 else -2 if ts < 39 else 0)
    n = int(0.9 * SR)
    tt = np.arange(n) / SR
    s = np.sin(2 * np.pi * midi(m) * tt) * np.exp(-tt * 6)
    add(s * 0.012, ts, pan=np.sin(k * 0.7) * 0.7)

# ---------- pulse: soft kick + sub from the feature section ----------
def kick(g=1.0):
    n = int(0.45 * SR)
    tt = np.arange(n) / SR
    f = 46 + 90 * np.exp(-tt * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-tt * 7) * g


BEAT = 0.6
k = 0
while True:
    ts = 9.5 + k * BEAT
    if ts >= 42.0:
        break
    add(kick(0.30 if k % 2 == 0 else 0.18), ts)
    # closed hat-ish tick on off-beats
    if ts > 13.0:
        n = int(0.05 * SR)
        nz = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 90)
        nz = nz - onepole(nz, 6000)
        add(nz * 0.03, ts + BEAT / 2, pan=0.3)
    k += 1


# ---------- SFX ----------
def whoosh(dur=0.9, up=True):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    nz = rng.standard_normal(n)
    cut = np.linspace(400, 5000, n) if up else np.linspace(5000, 400, n)
    a = np.exp(-2 * np.pi * cut / SR)
    y = np.zeros(n)
    acc = 0.0
    x = nz
    for i in range(n):
        acc = (1 - a[i]) * x[i] + a[i] * acc
        y[i] = acc
    e = np.sin(np.pi * tt / dur) ** 2
    return y * e * 1.4


def boom(dur=2.5):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    f = 38 + 70 * np.exp(-tt * 6)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 1.6)
    nz = onepole(rng.standard_normal(n), 900) * np.exp(-tt * 3) * 0.6
    return s + nz


def riser(dur=2.4):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    f = 200 * (2 ** (tt / dur * 3))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25
    nz = rng.standard_normal(n)
    nz = nz - onepole(nz, 2500)
    return (s + nz * 0.5) * (tt / dur) ** 2.2


def chime(m=86, dur=2.2):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    s = sum(a * np.sin(2 * np.pi * midi(m) * h * tt) for h, a in [(1, 1), (2.01, 0.4), (3.98, 0.2), (5.2, 0.08)])
    return s * np.exp(-tt * 2.4)


def tick():
    n = int(0.06 * SR)
    tt = np.arange(n) / SR
    return np.sin(2 * np.pi * 2400 * tt) * np.exp(-tt * 80)


def thud():
    n = int(0.5 * SR)
    tt = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(60 + 140 * np.exp(-tt * 35)) / SR) * np.exp(-tt * 9)


# cold-open word hits
for ts in (0.30, 1.05, 1.75):
    add(thud() * 0.35, ts)
add(riser(2.2) * 0.30, 0.45)
add(boom() * 0.55, 2.6)          # star ignition
add(chime(86) * 0.05, 2.62, pan=-0.3)
add(chime(93) * 0.035, 2.66, pan=0.3)

for ts in (5.0, 9.5, 13.0, 18.5, 23.5, 28.5, 33.4, 36.4, 39.0, 42.0):
    add(whoosh(0.8) * 0.10, ts - 0.45, pan=-0.4)
    add(whoosh(0.8, up=False) * 0.07, ts - 0.2, pan=0.4)

# title chord bloom
add(chime(81) * 0.05, 5.45)
add(chime(86) * 0.04, 5.6, pan=0.4)
# kinetic slams in the design scene
for ts in (19.6, 20.3, 21.0):
    add(thud() * 0.3, ts)
# counter ticks 00->24 between 29.4 and 32.4
for h in range(1, 25):
    add(tick() * 0.06, 29.4 + (h / 24) ** 0.8 * 3.0, pan=np.sin(h) * 0.5)
add(chime(93) * 0.05, 32.45)
# 3x slam, price
add(boom(1.6) * 0.35, 33.7)
add(thud() * 0.3, 36.7)
add(thud() * 0.3, 37.05)
# outro bloom
add(riser(1.8) * 0.18, 40.2)
add(boom(3.0) * 0.35, 42.0)
add(chime(86) * 0.05, 42.05)
add(chime(90) * 0.04, 42.2, pan=-0.4)
add(chime(93) * 0.04, 42.35, pan=0.4)

# ---------- master ----------
mix = np.stack([L, R], 1)
fade = np.ones(N)
nf = int(2.0 * SR)
fade[-nf:] = np.linspace(1, 0, nf) ** 1.5
mix *= fade[:, None]
peak = np.max(np.abs(mix))
mix = np.tanh(mix / peak * 1.3) * 0.85
pcm = (mix * 32767).astype("<i2")
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with wave.open(OUT, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("wrote", OUT, f"{DUR}s")
