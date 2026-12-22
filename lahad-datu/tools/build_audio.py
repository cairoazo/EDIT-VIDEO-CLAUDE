"""Pilih take, susun masa, selaraskan sari kata, sintesis muzik + SFX. guna: build_audio.py VO_DIR WHISPER_DIR"""
import sys, json, os, wave, subprocess, re, numpy as np
from faster_whisper import WhisperModel
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(H); SR = 48000
vo, wh = sys.argv[1:3]
TAKES = json.load(open(f"{H}/takes.json"))
CAP = {  # paparan | sebutan
"01": ["Macam mana sebuah", "kampung kecil di Sabah,", "boleh jadi medan pertempuran?"],
"02": ["11 Februari 2013.|Sebelas Februari, dua ribu tiga belas.", "235 orang dari Filipina,|Dua ratus tiga puluh lima orang dari Filipina,", "sebahagiannya bersenjata,"],
"03": ["mendarat di Kampung Tanduo,", "Lahad Datu."],
"04": ["Mereka dihantar oleh", "Jamalul Kiram III,|Jamalul Kiram Ketiga,", "salah seorang penuntut takhta", "Kesultanan Sulu.", "Matlamatnya?", "Menuntut Sabah."],
"05": ["Pasukan keselamatan", "kepung kampung itu.", "Rundingan dibuat secara aman.", "Tapi mereka enggan berundur."],
"06": ["Pagi 1 Mac,|Pada pagi satu Mac,", "pertempuran meletus.", "Dua anggota Komando 69|Dua anggota Komando enam puluh sembilan", "terkorban."],
"07": ["Di Semporna pula,", "enam anggota polis terkorban,", "dalam satu serangan hendap."],
"08": ["5 Mac, pukul 7 pagi.|Lima Mac, pukul tujuh pagi.", "Tiga jet Hornet,", "dan lima jet Hawk,", "melancarkan serangan bom", "ke tempat persembunyian mereka."],
"09": ["Dua hari kemudian,", "ESSCOM ditubuhkan,", "untuk mengawal", "pantai timur Sabah."],
"10": ["10 anggota keselamatan|Sepuluh anggota keselamatan", "kita telah gugur.", "Nama mereka,", "jangan kita lupa."]}
GAP = {"01": .45, "02": .12, "03": .75, "04": .5, "05": .45, "06": .55, "07": .5, "08": .6, "09": .55, "10": 0}
def load(f, sr=SR):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).copy()
m = WhisperModel(wh, compute_type="int8", cpu_threads=3)
t, lines, caps, voice = .35, {}, [], np.zeros(SR * 100)
for k in sorted(CAP):
    a = load(f"{vo}/{k}_{TAKES[k]['seed']}.wav")
    if TAKES[k].get("end"): a = a[:int(TAKES[k]["end"] * SR)]
    e = np.convolve(np.abs(a), np.ones(960) / 960, "same"); on = np.where(e > .012)[0]
    a = a[max(0, on[0] - 1500):on[-1] + 4000]; n = 1500; a[-n:] *= np.linspace(1, 0, n)
    a *= .13 / np.sqrt(np.mean(a[np.abs(a) > .01] ** 2)); d = len(a) / SR
    tmp = f"/tmp/_al_{os.getpid()}.wav"
    with wave.open(tmp, "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16))
    ws = [w for s in m.transcribe(load(tmp, 16000), language="ms", word_timestamps=True, initial_prompt=" ".join(c.split("|")[-1] for c in CAP[k]))[0] for w in s.words]; os.remove(tmp)
    L = lambda s: len(re.sub(r"\W", "", s))
    tot = sum(L(w.word) for w in ws) or 1; pos = [0]; tm = [ws[0].start if ws else 0]
    for w in ws: pos.append(pos[-1] + L(w.word) / tot); tm.append(w.end)
    sp = [L(c.split("|")[-1]) for c in CAP[k]]; cum = np.cumsum([0] + sp) / sum(sp)
    st = []
    for c in cum[:-1]:  # permulaan perkataan terdekat
        i = min(range(len(ws)), key=lambda j: abs(pos[j] - c)); st.append(0 if c == 0 else ws[i].start)
    lines[k] = [round(t, 3), round(t + d, 3)]
    for i, c in enumerate(CAP[k]): caps.append([round(t + st[i], 3), round(t + (st[i + 1] if i + 1 < len(st) else d + .1), 3), c.split("|")[0]])
    i = int(t * SR); voice[i:i + len(a)] += a; t += d + GAP[k]
DUR = round(t + 6, 2); N = int(DUR * SR); voice = voice[:N]
# titik potong babak (whip di tengah jeda)
cut = lambda a, b: round((lines[a][1] + lines[b][0]) / 2, 3)
cs = lambda s: next(c[0] for c in caps if c[2].startswith(s))
C = dict(boats=cut("01", "02"), map=cut("02", "03"), cork=cut("03", "04"), road=cut("04", "05"), dawn=cut("05", "06"), beret=cs("Dua anggota") - .1,
         water=cut("06", "07"), jets=cut("07", "08"), smoke=cs("melancarkan") - .1, patrol=cut("08", "09"), candles=cut("09", "10"))
T = dict(y2013=.2 + C["boats"] + .25, n235=cs("235"), pin=lines["03"][0] + .35, stamp=cs("Menuntut"), undur=cs("Tapi mereka"), mac1=cs("Pagi 1") + .1, two=cs("Dua anggota") + .3,
         six=cs("enam"), mac5=cs("5 Mac") + .15, circle=cs("ke tempat")+.2, ess=cs("ESSCOM"), ten=cs("10 anggota"), names=cs("Nama mereka"))
json.dump(dict(dur=DUR, lines=lines, caps=caps, cuts=C, t=T), open(f"{R}/assets/timeline.json", "w"), ensure_ascii=False, indent=1)
rng = np.random.default_rng(7); tt = np.arange(N) / SR
def lp(x, f):  # one-pole x2 melalui FFT
    F = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F / (1 + (q / f) ** 4), len(x))
def bp(x, a, b): return lp(x, b) - lp(x, a)
mus = np.zeros((N, 2)); CH = [(38, 45, 50, 53), (34, 41, 50, 53), (36, 43, 48, 55), (33, 40, 49, 52)]; bar = 60 / 72 * 8
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
for b in range(int(DUR / bar) + 1):
    s = int(b * bar * SR); n = min(N - s, int((bar + 1.5) * SR))
    if n <= 0: break
    u = np.arange(n) / SR; env = np.clip(u / 1.4, 0, 1) * np.clip((bar + 1.5 - u) / 1.5, 0, 1)
    for j, nt in enumerate(CH[b % 4]):
        for ch in (0, 1):
            f = hz(nt) * (1 + (.0018 if ch else -.0018)); mus[s:s + n, ch] += env * sum(np.sin(2 * np.pi * f * h * u + j + h) / h ** 1.7 for h in range(1, 6)) * (.05 if j else .085)
    for q, st in enumerate([0, 3, 4, 7]):  # piano jarang
        i = s + int((q * 2 + .0) * bar / 8 * SR); nt = CH[b % 4][q % 4] + 24
        if i >= N: break
        L_ = min(N - i, int(2.6 * SR)); v = np.arange(L_) / SR
        x = sum(np.sin(2 * np.pi * hz(nt) * h * v) * np.exp(-v * (1.5 + h)) / h ** 1.5 for h in range(1, 6)) * np.clip(v / .006, 0, 1) * .045
        mus[i:i + L_, 0] += x * (1 if q % 2 else .6); mus[i:i + L_, 1] += x * (.6 if q % 2 else 1)
def add(x, t0, g, pan=0):
    i = int(t0 * SR)
    if i < 0: x = x[-i:]; i = 0
    x = x[:max(0, N - i)]; sfx[i:i + len(x), 0] += x * g * (1 - max(0, pan)); sfx[i:i + len(x), 1] += x * g * (1 + min(0, pan))
sfx = np.zeros((N, 2))
def boom(l=2.2, f0=95, f1=36):
    v = np.arange(int(l * SR)) / SR; f = f1 + (f0 - f1) * np.exp(-v * 9); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-v * 2.6) + .35 * lp(rng.normal(size=len(v)), 260) * np.exp(-v * 7) * 3
def whoosh(l=.75):
    n = int(l * SR); v = np.arange(n) / n; x = rng.normal(size=n); return (bp(x, 300, 1400) * (1 - v) + bp(x, 1200, 5000) * v) * np.sin(np.pi * v) ** 2.2
def jet():
    n = int(4.2 * SR); v = np.arange(n) / n; return (bp(rng.normal(size=n), 90, 900) * 1.6 + bp(rng.normal(size=n), 900, 3500) * .5) * np.exp(-((v - .42) / .2) ** 2)
def scr(l=.45):
    n = int(l * SR); v = np.arange(n) / SR; return bp(rng.normal(size=n), 1800, 6000) * (.5 + .5 * np.sin(2 * np.pi * 11 * v)) * np.sin(np.pi * np.arange(n) / n)
for k in ("boats", "map", "cork", "road", "dawn", "water", "jets", "patrol", "candles"): add(whoosh(), C[k] - .38, .55)
add(boom(), .02, .5)
for k in ("n235", "stamp", "two", "six", "ten"): add(boom(1.8), T[k], .42)
add(boom(3, 70, 28), T["mac1"] + .55, .6); add(jet(), C["jets"] - .3, .5, .3)
for k in (0, .45, 1.0): add(lp(boom(3, 60, 26), 200), C["smoke"] + .1 + k, .5)
add(scr(), T["pin"] + .35, .16); add(scr(), T["circle"], .16); add(scr(.35), C["cork"] + 1.5, .12)
sea = bp(rng.normal(size=N), 150, 900) * (.55 + .45 * np.sin(2 * np.pi * tt / 7)) * .05
g = lambda a, b: np.clip((tt - a) / .8, 0, 1) * np.clip((b - tt) / .8, 0, 1)
sfx += (sea * np.maximum.reduce([g(-1, C["map"]), g(C["water"], C["jets"]), g(C["patrol"], C["candles"])]))[:, None]
duck = 1 - .5 * np.clip(lp(np.abs(voice), 3) * 14, 0, 1)
fade = np.clip(tt / .6, 0, 1) * np.clip((DUR - tt) / 2.6, 0, 1)
mix = voice[:, None] * 1.0 + (mus * duck[:, None] * .62 + sfx * .8) * fade[:, None]
raw = np.clip(mix / max(1, np.abs(mix).max()), -1, 1)
with wave.open(f"{R}/audio/_mix.wav", "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((raw * 32767).astype(np.int16))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{R}/audio/_mix.wav", "-af", "loudnorm=I=-15:TP=-1.2:LRA=9", "-ar", "48000", "-c:a", "aac", "-b:a", "256k", f"{R}/audio/mix.m4a"], check=True); os.remove(f"{R}/audio/_mix.wav")
print(DUR, json.dumps(lines), json.dumps(caps, ensure_ascii=False))
