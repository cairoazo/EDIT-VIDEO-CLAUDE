"""Generate index.html for the 'Pulanglah Hati' lyric video (16:9, tracking typography).
Edit LYRICS / timings here, then: python3 tools/build.py && npx hyperframes check"""
import html, json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# (section, [line1, line2]) ; lines wrapped in ** ** are emphasised (gold, per-letter tracking)
STANZAS = [
 [["Aku pernah dekat,", "sebelum langkah menjauh."], ["Langit pernah terang,", "sebelum kupilih kelam."]],
 [["Dulu sunyi mengenalkan-Mu,", "kini dunia terlalu bising."], ["Aku mengejar cahaya,", "hingga lupa arah pulang."]],
 [["Cahaya yang kupuja,", "perlahan membakar mata."], ["Yang kukira jalan bahagia,", "rupanya jalan kehilangan."]],
 [["Pintu-Mu masih terbuka,", "aku yang memilih berpaling."], ["Azan jatuh dari langit,", "aku tenggelam dalam bising."]],
 [["**Pulanglah hati, pulanglah,**", "sebelum gelap jadi rumah."], ["**Pulanglah hati, pulanglah,**", "sebelum jalan hilang arah."]],
 [["Aku datang tanpa apa,", "cuma dosa dan air mata."], ["Jika masih ada rahmat-Mu,", "**jangan biar aku tenggelam.**"]],
 [["Pujian menjadi racun,", "mahkota dibayar jiwa."], ["Kugenggam pasir dunia,", "makin erat, makin tiada."]],
 [["Nama manusia kuingat,", "nama-Mu makin terlupa."], ["Kubina istana di dunia,", "sedang tanah menunggu nama."]],
 [["Aku bukan kehilangan Tuhan,", "aku kehilangan arah."], ["Dosa menjadi bayang,", "hati perlahan rebah."]],
 [["**Pulanglah hati, pulanglah,**", "walau tinggal serpihan jiwa."], ["**Pulanglah hati, pulanglah,**", "sebelum tanah menyimpan nama."]],
 [["Ya Allah, jika Kau dengar,", "tarik aku dari gelap."], ["Sebelum nafasku berakhir,", "**biar aku pulang kepada-Mu.**"]],
]
# Vocal start (s) of each sung line, from a Whisper word-level transcript of assets/song.wav
# (48 lines: 44 in the stanzas above + 4 finale lines). Edit here to nudge sync.
START = [8.84, 12.74, 15.62, 18.22,   32.12, 35.58, 38.18, 40.68,   43.88, 46.48, 48.98, 52.00,
         54.30, 57.56, 60.48, 63.06,  65.96, 69.92, 77.04, 82.86,   86.10, 88.02, 90.84, 93.82,
         98.42, 100.42, 101.68, 102.96, 104.36, 105.80, 107.22, 108.64, 110.14, 112.56, 115.44, 117.78,
         122.20, 126.18, 133.40, 137.46, 142.70, 150.48, 154.66, 159.42,
         167.96, 171.88, 175.30, 181.02]
SONG = 206.02        # song length (video length)
LEAD = 0.35          # text starts this much before the voice
MAXHOLD = 6.5        # a card leaves at most this long after its 2nd line is sung
OUT = 0.9

def is_em(s): return s.startswith("**")
def clean(s): return s.strip("*")

def chars(s):
    out = []
    for w_i, w in enumerate(s.split(" ")):
        if w_i: out.append('<span class="ch sp">&nbsp;</span>')
        out.append('<span class="wd">' + "".join(f'<span class="ch">{html.escape(c)}</span>' for c in w) + "</span>")
    return "".join(out)

pairs = [pair for st in STANZAS for pair in st]
assert len(pairs) * 2 + 4 == len(START)
cards, js = [], []
for k, pair in enumerate(pairs):
    cid = f"c{k}"
    t1, t2 = START[2 * k] - LEAD, START[2 * k + 1] - LEAD
    nxt = START[2 * k + 2] - LEAD
    end = min(nxt - 0.05, t2 + LEAD + MAXHOLD)
    if end - t2 < 2.2:          # fast-rap card: show both lines together so the 2nd is readable
        t2 = t1 + 0.3
    lines = []
    for li, l in enumerate(pair):
        em = " em" if is_em(l) else ""
        lines.append(f'<p class="ln{em} l{li}">{chars(clean(l))}</p>')
    cards.append(f'<div class="card" id="{cid}">{"".join(lines)}<i class="rule"></i></div>')
    js.append(f'card("#{cid}", {t1:.2f}, {t2:.2f}, {end:.2f});')
LYR_END = end
F = [t - 0.3 for t in START[-4:]]
T_DUNIA, T_LANGIT, T_JALAN, T_AKU = F
T_END = START[-1] + 6.5
TOTAL = SONG
INTRO = START[0] - LEAD

import re
tpl = open(os.path.join(ROOT, "tools", "template.html")).read()
tpl = tpl.replace("{{JS}}", open(os.path.join(ROOT, "tools", "timeline.js")).read())
tpl = re.sub(r"\{\{S:(.*?)\}\}", lambda m: chars(m.group(1)), tpl)
out = (tpl.replace("{{CARDS}}", "\n        ".join(cards))
          .replace("{{CARDJS}}", "\n      ".join(js))
          .replace("{{TOTAL}}", str(TOTAL))
          .replace("{{CONST}}", json.dumps(dict(INTRO=INTRO, LYR_END=round(LYR_END,2), T_DUNIA=round(T_DUNIA,2),
                    T_LANGIT=round(T_LANGIT,2), T_JALAN=round(T_JALAN,2), T_AKU=round(T_AKU,2), T_END=round(T_END,2), TOTAL=TOTAL, OUT=OUT))))
open(os.path.join(ROOT, "index.html"), "w").write(out)
print("TOTAL", TOTAL, "lyrics end", round(LYR_END, 2))
