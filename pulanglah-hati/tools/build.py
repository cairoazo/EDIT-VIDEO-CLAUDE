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
INTRO = 8.0          # lyrics start
CARD = 5.8           # normal card length
CARD_EM = 6.6        # card containing an emphasised line
BREATH = 0.7         # pause between stanzas
OUT = 0.9            # exit duration

def is_em(s): return s.startswith("**")
def clean(s): return s.strip("*")

def chars(s):
    out = []
    for w_i, w in enumerate(s.split(" ")):
        if w_i: out.append('<span class="ch sp">&nbsp;</span>')
        out.append('<span class="wd">' + "".join(f'<span class="ch">{html.escape(c)}</span>' for c in w) + "</span>")
    return "".join(out)

cards, js, t = [], [], INTRO
for si, st in enumerate(STANZAS):
    for ci, pair in enumerate(st):
        cid = f"c{si}_{ci}"
        dur = CARD_EM if any(is_em(l) for l in pair) else CARD
        lines = []
        for li, l in enumerate(pair):
            em = " em" if is_em(l) else ""
            lines.append(f'<p class="ln{em} l{li}">{chars(clean(l))}</p>')
        cards.append(f'<div class="card" id="{cid}">{"".join(lines)}<i class="rule"></i></div>')
        js.append(f'card("#{cid}", {t:.2f}, {dur:.2f});')
        t += dur
    t += BREATH
LYR_END = t
# finale
T_DUNIA = LYR_END + 0.6
T_LANGIT = T_DUNIA + 3.6
T_JALAN = T_LANGIT + 4.0
T_END = T_JALAN + 8.6
TOTAL = round(T_END + 7.0, 2)

import re
tpl = open(os.path.join(ROOT, "tools", "template.html")).read()
tpl = tpl.replace("{{JS}}", open(os.path.join(ROOT, "tools", "timeline.js")).read())
tpl = re.sub(r"\{\{S:(.*?)\}\}", lambda m: chars(m.group(1)), tpl)
out = (tpl.replace("{{CARDS}}", "\n        ".join(cards))
          .replace("{{CARDJS}}", "\n      ".join(js))
          .replace("{{TOTAL}}", str(TOTAL))
          .replace("{{CONST}}", json.dumps(dict(INTRO=INTRO, LYR_END=round(LYR_END,2), T_DUNIA=round(T_DUNIA,2),
                    T_LANGIT=round(T_LANGIT,2), T_JALAN=round(T_JALAN,2), T_END=round(T_END,2), TOTAL=TOTAL, OUT=OUT))))
open(os.path.join(ROOT, "index.html"), "w").write(out)
print("TOTAL", TOTAL, "lyrics end", round(LYR_END, 2))
