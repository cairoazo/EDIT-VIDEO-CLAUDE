"""Muzik latar sintesis (piano + strings + cello + timpani), 70 BPM, ikut struktur timeline.js.
Bukan lagu sebenar — sekadar guide track untuk contoh video. Tukar dengan lagu/vokal sendiri."""
import wave
import numpy as np

SR = 44100
BPM = 70
BAR = 60 / BPM * 4
BEAT = BAR / 4
DUR = 22 * BAR + 1.6
N = int(DUR * SR) + SR * 4
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(3)

def mtof(m): return 440 * 2 ** ((m - 69) / 12)

def put(sig, t, pan=0.0, gain=1.0):
    i = int(t * SR); j = min(N, i + len(sig)); s = sig[: j - i] * gain
    L[i:j] += s * np.sqrt(0.5 * (1 - pan)); R[i:j] += s * np.sqrt(0.5 * (1 + pan))

def piano(m, vel=0.5, dur=3.0):
    f = mtof(m); n = int(dur * SR); t = np.arange(n) / SR
    out = np.zeros(n)
    for k in range(1, 9):
        fk = f * k * np.sqrt(1 + 0.0004 * k * k)
        if fk > SR / 2: break
        decay = 1.1 + 0.9 * k + f / 400
        out += np.sin(2 * np.pi * fk * t + rng.random()) * np.exp(-decay * t) / k ** 1.3
    out *= np.minimum(1, t / 0.004) * np.minimum(1, (dur - t) / 0.15)
    hammer = rng.standard_normal(n) * np.exp(-t * 300) * 0.03
    return (out + hammer) * vel * (0.7 + 0.3 * (60 / max(m, 30)))

def pad(m, t0, dur, vel=0.2, attack=1.2, bright=0.5):
    n = int(dur * SR); t = np.arange(n) / SR; f = mtof(m)
    out = np.zeros(n)
    for det in (-0.08, 0.0, 0.07):
        ff = f * 2 ** (det / 12)
        ph = 2 * np.pi * ff * t + 0.003 * np.sin(2 * np.pi * 5.2 * t) * ff / 4
        for k in range(1, 7):
            out += np.sin(k * ph + rng.random() * 6) / k * (bright ** (k - 1))
    env = np.minimum(1, t / attack) * np.minimum(1, (dur - t) / 0.9)
    return out * env * vel / 3

def boom(vel=1.0, f0=55, dur=2.5):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f0 * (1 + 0.6 * np.exp(-t * 18))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) * np.exp(-t * 2.2) + rng.standard_normal(n) * np.exp(-t * 25) * 0.15) * vel

def riser(dur):
    n = int(dur * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n)
    # crude band-pass sweep via moving average difference
    env = (t / dur) ** 2.5
    k = 30; sm = np.convolve(x, np.ones(k) / k, mode='same')
    return (x - sm) * env * 0.12

CH = {
    'Am': (45, [57, 60, 64]), 'F': (41, [57, 60, 65]), 'C': (48, [55, 60, 64]), 'G': (43, [55, 59, 62]),
    'Em': (40, [55, 59, 64]), 'E': (40, [56, 59, 64]), 'Dm': (38, [57, 62, 65]),
}
PROG = ['Am', 'Am', 'F', 'C', 'G', 'F', 'G', 'Em', 'E',
        'F', 'G', 'Em', 'Am', 'F', 'G', 'Am', 'Am', 'F', 'G', 'Em', 'F', 'Am']
CHORUS = range(9, 17)

for b, name in enumerate(PROG):
    t0 = b * BAR; bass, ch = CH[name]
    sec = 'hook' if b == 0 else 'intro' if b < 5 else 'pre' if b < 9 else 'chorus' if b < 17 else 'outro'
    if sec == 'hook':
        put(piano(bass + 12, 0.35, 4), t0 + 0.6, 0)
        for i, m in enumerate(ch): put(piano(m, 0.18, 4), t0 + 0.65 + i * 0.05, -0.2 + 0.2 * i)
        continue
    ritard = 1.0 + (0.08 * (b - 16) if sec == 'outro' else 0)
    # bass
    put(piano(bass, 0.55, 4.5), t0, -0.1)
    if sec in ('chorus',): put(piano(bass - 12, 0.4, 4.5), t0, -0.1)
    # arpeggio (8ths) — up/down with top melody note
    arp = [ch[0], ch[1], ch[2], ch[1] + 12, ch[2] + 12, ch[1] + 12, ch[2], ch[1]]
    if sec == 'intro' or sec == 'outro':
        steps = [0, 2, 3, 4, 6]
    else:
        steps = range(8)
    for s in steps:
        if sec == 'outro' and b == 21 and s > 3: break
        v = 0.26 if sec != 'chorus' else 0.3
        put(piano(arp[s], v * (1.15 if s in (0, 4) else 1), 2.8), t0 + s * BEAT / 2 * ritard + rng.random() * 0.008, -0.35 + 0.1 * s)
    # melody (top voice) suggests the sung line
    if sec in ('chorus', 'pre'):
        mel = [ch[2] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24 if sec == 'chorus' else ch[0] + 12]
        for i, m in enumerate(mel):
            put(piano(m, 0.2 if sec == 'pre' else 0.27, 2.5), t0 + i * BEAT + 0.01, 0.25)
    # strings
    if sec in ('pre', 'chorus', 'outro'):
        vel = {'pre': 0.05 + 0.03 * (b - 5), 'chorus': 0.17, 'outro': 0.08 * (22 - b) / 5}[sec]
        for m in ch: put(pad(m, t0, BAR + 0.8, vel, 1.0 if sec == 'chorus' else 1.8), t0, rng.uniform(-.5, .5))
        put(pad(bass + 12, t0, BAR + 0.8, vel * 0.9, 1.0, 0.65), t0, 0)  # cello
        if sec == 'chorus':
            for m in ch: put(pad(m + 12, t0, BAR + 0.8, 0.07, 0.8, 0.4), t0, rng.uniform(-.7, .7))
    # pulse
    if sec == 'chorus':
        put(boom(0.5 if b > 9 else 1.0), t0)
        put(boom(0.25, 50, 1.5), t0 + 2 * BEAT)

put(riser(BAR * 1.0), 8 * BAR)
put(boom(0.6, 41, 4), 17 * BAR)

# reverb: FFT convolution with decaying noise IR
def reverb(x, seed, secs=2.8):
    n = int(secs * SR); t = np.arange(n) / SR
    ir = np.random.default_rng(seed).standard_normal(n) * np.exp(-t * 2.4)
    ir[: int(0.02 * SR)] *= np.linspace(0, 1, int(0.02 * SR))
    ir /= np.sqrt(np.sum(ir ** 2))
    size = 1 << int(np.ceil(np.log2(len(x) + n)))
    return np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(ir, size), size)[: len(x)]

wet = 0.45
Lo = L + wet * reverb(L, 1); Ro = R + wet * reverb(R, 2)
st = np.stack([Lo, Ro], 1)[: int(DUR * SR)]
# fade in/out + normalise
n = len(st); t = np.arange(n) / SR
st *= np.minimum(1, t / 0.4)[:, None] * np.clip((DUR - t) / 2.2, 0, 1)[:, None]
st = np.tanh(st / np.max(np.abs(st)) * 1.2) * 0.85
with wave.open('out/music.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype('<i2').tobytes())
print('music', DUR)
