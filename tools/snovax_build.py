"""Generate snovax/index.html: SNOVAX sublimation workflow reel (HyperFrames, 1080x1920)."""
import json, os

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "snovax", "index.html")

INTRO, STEP, OUTRO = 3.6, 4.4, 4.0
C, M, Y, K, W = "#00b8f0", "#ff2e88", "#ffd400", "#0b0b10", "#ffffff"

STEPS = [
    ("Research &amp; Konsep", ["Tema &amp; identiti design", "Inspirasi: gunung, sukan, geometri", "Warna utama + moodboard"]),
    ("Design Development", ["Depan, belakang &amp; lengan", "Collar, side panel &amp; hem", "Logo, nombor &amp; nama"]),
    ("Artwork Digital &amp; Vector", ["Adobe Illustrator", "Pattern &amp; elemen grafik", "Logo &amp; font dalam vector"]),
    ("Template &amp; Susunan Panel", ["Masuk cutting template", "Saiz XS hingga 5XL", "Bleed &amp; alignment panel"]),
    ("Artwork Teknikal", ["Saiz &amp; resolusi sebenar", "CMYK &amp; color profile", "Font outline, bleed, safe area"]),
    ("Printing Sublimation", ["Printer sublimation", "Kertas transfer sublimation", "Semak warna &amp; ketajaman"]),
    ("Heat Transfer", ["Dakwat ke fabrik polyester", "Kawal suhu, masa &amp; tekanan", "Semak hasil warna"]),
    ("Cutting Panel", ["Potong ikut cutting template", "Saiz &amp; bentuk tepat", "Asingkan ikut saiz"]),
    ("Jahitan &amp; Pemasangan", ["Cantum depan &amp; belakang", "Lengan, collar &amp; cuff", "Kemas jahitan &amp; finishing"]),
    ("Quality Control &amp; Packaging", ["Semak saiz, warna &amp; jahitan", "Final inspection", "Lipat, label &amp; bungkus"]),
]

# Jersey silhouette, viewBox 0 0 400 440
JERSEY = "M130,22 L165,12 Q200,48 235,12 L270,22 L378,84 L336,170 L298,148 L298,424 L102,424 L102,148 L64,170 L22,84 Z"
COLLAR = "M165,12 Q200,48 235,12"


def jersey(fill="none", stroke=W, sw=6, cls="", extra=""):
    return f'<path class="{cls}" d="{JERSEY}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" {extra}/>'


def svg(inner, vb="0 0 400 440", w=500, h=540):
    return f'<svg viewBox="{vb}" width="{w}" height="{h}" overflow="visible">{inner}</svg>'


def illus(i):
    p = f"s{i}"
    if i == 0:  # moodboard + swatches
        tiles, cols = [], [C, M, Y, "#2b2b36", M, C]
        for n, (x, y) in enumerate([(20, 30), (150, 30), (280, 30), (20, 170), (150, 170), (280, 170)]):
            shape = ["<polygon points='50,90 20,110 80,110' fill='#fff' opacity='.85'/>",
                     "<circle cx='50' cy='60' r='26' fill='#fff' opacity='.85'/>",
                     "<rect x='22' y='40' width='56' height='56' transform='rotate(45 50 68)' fill='#fff' opacity='.85'/>"][n % 3]
            tiles.append(f'<g class="{p}-pop" transform="translate({x},{y})"><rect width="100" height="120" rx="14" fill="{cols[n]}"/>{shape}</g>')
        sw = "".join(f'<circle class="{p}-sw" cx="{70 + n * 87}" cy="380" r="34" fill="{c}" stroke="#fff" stroke-width="5"/>' for n, c in enumerate([C, M, Y, K]))
        return svg("".join(tiles) + sw)
    if i == 1:  # front / back panels filling
        def view(tx, label, neck):
            return (f'<g transform="translate({tx},40) scale(.48)">'
                    f'<clipPath id="{p}c{tx}"><path d="{JERSEY}"/></clipPath>'
                    f'<g clip-path="url(#{p}c{tx})"><rect class="{p}-fill" x="0" y="0" width="400" height="440" fill="{C}"/>'
                    f'<polygon class="{p}-stripe" points="0,300 400,140 400,220 0,380" fill="{M}"/>'
                    f'<polygon class="{p}-stripe" points="0,360 400,200 400,240 0,400" fill="{Y}"/></g>'
                    f'{jersey()}<path d="{neck}" fill="none" stroke="#fff" stroke-width="6"/></g>'
                    f'<text x="{tx + 96}" y="290" class="lbl" text-anchor="middle">{label}</text>')
        return svg(view(0, "FRONT", COLLAR) + view(206, "BACK", "M165,12 Q200,26 235,12") +
                   f'<g class="{p}-num"><text x="302" y="190" text-anchor="middle" font-size="64" font-weight="900" fill="#fff">10</text></g>', vb="0 0 400 320")
    if i == 2:  # vector pen tool
        anchors = [(130, 22), (270, 22), (378, 84), (336, 170), (298, 148), (298, 424), (102, 424), (102, 148), (64, 170), (22, 84)]
        pts = "".join(f'<rect class="{p}-anc" x="{x - 9}" y="{y - 9}" width="18" height="18" fill="#fff" stroke="{C}" stroke-width="4"/>' for x, y in anchors)
        return svg(f'<path class="{p}-draw" d="{JERSEY}" fill="none" stroke="{C}" stroke-width="6" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>'
                   f'<path class="{p}-draw" d="M102,260 C170,200 230,330 298,250" fill="none" stroke="{M}" stroke-width="6" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>'
                   f'<line class="{p}-handle" x1="170" y1="200" x2="102" y2="260" stroke="#fff" stroke-width="2"/><circle class="{p}-handle" cx="170" cy="200" r="8" fill="{M}"/>'
                   f'{pts}<g transform="translate(298,250)"><g class="{p}-pen"><path d="M0,0 L-18,-60 L0,-80 L18,-60 Z" fill="{Y}" stroke="#000" stroke-width="3"/><circle cx="0" cy="-42" r="5" fill="#000"/></g></g>')
    if i == 3:  # exploded panels + sizes
        panels = [("M40,40 L200,40 L200,260 L40,260 Z", C, "FRONT"), ("M220,40 L380,40 L380,260 L220,260 Z", M, "BACK"),
                  ("M40,290 L160,280 L170,360 L60,370 Z", Y, "L"), ("M240,280 L360,290 L340,370 L230,360 Z", Y, "R")]
        g = "".join(f'<g class="{p}-panel"><path d="{d}" fill="{c}" stroke="#fff" stroke-width="4" stroke-dasharray="10 8"/>'
                    f'<text x="{(140 if n % 2 == 0 else 300) if n < 2 else (105 if n == 2 else 295)}" y="{160 if n < 2 else 335}" class="lbl" text-anchor="middle" fill="#0b0b10">{t}</text></g>'
                    for n, (d, c, t) in enumerate(panels))
        sizes = "".join(f'<g class="{p}-size"><rect x="{n * 57 + 2}" y="400" width="50" height="38" rx="8" fill="#1d1d28" stroke="#fff" stroke-width="2"/>'
                        f'<text x="{n * 57 + 27}" y="426" font-size="17" font-weight="800" fill="#fff" text-anchor="middle">{s}</text></g>'
                        for n, s in enumerate(["XS", "S", "M", "L", "XL", "2XL", "5XL"]))
        return svg(g + sizes)
    if i == 4:  # technical: bleed lines, CMYK, DPI
        return svg(f'{jersey(fill="#1d1d28", stroke="#fff", sw=4)}'
                   f'<path class="{p}-bleed" d="{JERSEY}" fill="none" stroke="{M}" stroke-width="3" stroke-dasharray="12 10" transform="translate(200,220) scale(1.07) translate(-200,-220)"/>'
                   f'<path class="{p}-safe" d="{JERSEY}" fill="none" stroke="{C}" stroke-width="3" stroke-dasharray="4 8" transform="translate(200,230) scale(.86) translate(-200,-230)"/>'
                   + "".join(f'<g class="{p}-ink"><rect x="{60 + n * 75}" y="180" width="60" height="60" rx="10" fill="{c}" stroke="#fff" stroke-width="3"/>'
                             f'<text x="{90 + n * 75}" y="222" font-size="30" font-weight="900" text-anchor="middle" fill="{"#000" if n < 3 else "#fff"}">{l}</text></g>'
                             for n, (c, l) in enumerate([(C, "C"), (M, "M"), (Y, "Y"), (K, "K")]))
                   + f'<g class="{p}-dpi"><rect x="120" y="290" width="160" height="56" rx="28" fill="#fff"/><text x="200" y="328" font-size="28" font-weight="900" text-anchor="middle" fill="#0b0b10">VECTOR</text></g>')
    if i == 5:  # printer + paper roll
        stripes = "".join(f'<rect x="{-60 + n * 50}" y="0" width="26" height="400" fill="{[C, M, Y][n % 3]}" transform="skewX(-25)"/>' for n in range(12))
        return svg(f'<clipPath id="{p}clip"><rect x="70" y="150" width="260" height="290"/></clipPath>'
                   f'<g clip-path="url(#{p}clip)"><g class="{p}-paper"><rect x="80" y="0" width="240" height="300" fill="#f4f4f8"/>'
                   f'<g transform="translate(80,0)"><clipPath id="{p}pc"><rect width="240" height="300"/></clipPath><g clip-path="url(#{p}pc)" opacity=".9">{stripes}</g></g></g></g>'
                   f'<rect x="20" y="60" width="360" height="110" rx="18" fill="#2b2b36" stroke="#fff" stroke-width="4"/>'
                   f'<rect x="60" y="145" width="280" height="12" rx="6" fill="#000"/>'
                   + "".join(f'<circle class="{p}-led" cx="{300 + n * 22}" cy="95" r="7" fill="{c}"/>' for n, c in enumerate([C, M, Y]))
                   + f'<g class="{p}-head"><rect x="60" y="112" width="60" height="26" rx="6" fill="{Y}"/></g>', vb="0 0 400 440")
    if i == 6:  # heat press
        gauges = "".join(f'<g class="{p}-g"><circle cx="{80 + n * 120}" cy="400" r="40" fill="#1d1d28" stroke="{c}" stroke-width="6"/>'
                         f'<line class="{p}-needle" x1="{80 + n * 120}" y1="400" x2="{80 + n * 120}" y2="370" stroke="#fff" stroke-width="5" stroke-linecap="round" data-cx="{80 + n * 120}"/>'
                         f'<text x="{80 + n * 120}" y="462" class="lbl2" text-anchor="middle">{t}</text></g>' for n, (c, t) in enumerate([(M, "SUHU"), (Y, "MASA"), (C, "TEKANAN")]))
        return svg(f'<rect x="40" y="250" width="320" height="40" rx="8" fill="#2b2b36" stroke="#fff" stroke-width="3"/>'
                   f'<g transform="translate(110,170) scale(.45)"><path d="{JERSEY}" fill="#fff"/><path class="{p}-ink" d="{JERSEY}" fill="{M}" opacity="0"/></g>'
                   f'<g class="{p}-press"><rect x="30" y="60" width="340" height="60" rx="10" fill="#d0d0da" stroke="#fff" stroke-width="3"/>'
                   f'<rect x="185" y="-40" width="30" height="100" fill="#8a8a99"/><rect class="{p}-heat" x="40" y="118" width="320" height="8" fill="{M}" opacity="0"/></g>'
                   + gauges, vb="0 0 400 480")
    if i == 7:  # cutting
        return svg(f'<path d="{JERSEY}" fill="{C}" opacity=".9"/>'
                   f'<path class="{p}-cut" d="{JERSEY}" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="14 10"/>'
                   f'<path class="{p}-trace" d="{JERSEY}" fill="none" stroke="{Y}" stroke-width="7" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>'
                   f'<g class="{p}-sc"><circle cx="-14" cy="18" r="12" fill="none" stroke="#fff" stroke-width="5"/><circle cx="14" cy="18" r="12" fill="none" stroke="#fff" stroke-width="5"/>'
                   f'<path d="M-8,8 L18,-34 M8,8 L-18,-34" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>')
    if i == 8:  # sewing stitches
        seams = ["M102,148 L102,424", "M298,148 L298,424", "M130,22 L102,148", "M270,22 L298,148", COLLAR, "M102,410 L298,410"]
        st = "".join(f'<path class="{p}-st" d="{d}" fill="none" stroke="{Y}" stroke-width="5" stroke-dasharray="10 8" pathLength="1" />' for d in seams)
        return svg(f'{jersey(fill=M, stroke="#fff", sw=5)}<polygon points="102,300 298,200 298,250 102,350" fill="{C}"/>{st}'
                   f'<g class="{p}-nfollow"><g class="{p}-needle"><rect x="-4" y="-50" width="8" height="50" fill="#e0e0ea"/><circle cx="0" cy="-42" r="3" fill="#0b0b10"/></g></g>')
    if i == 9:  # QC checklist + box
        rows = "".join(f'<g class="{p}-row"><rect x="20" y="{30 + n * 70}" width="44" height="44" rx="10" fill="none" stroke="#fff" stroke-width="4"/>'
                       f'<path class="{p}-tick" d="M30,{52 + n * 70} L40,{63 + n * 70} L58,{38 + n * 70}" fill="none" stroke="{Y}" stroke-width="7" stroke-linecap="butt" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>'
                       f'<rect x="84" y="{44 + n * 70}" width="{150 - n * 14}" height="16" rx="8" fill="#3a3a48"/></g>' for n in range(4))
        return svg(rows + f'<g class="{p}-box"><path d="M250,250 L380,250 L380,400 L250,400 Z" fill="#c89a5e" stroke="#fff" stroke-width="4"/>'
                          f'<path d="M250,250 L315,215 L380,250 L315,285 Z" fill="#dcb47c" stroke="#fff" stroke-width="4"/>'
                          f'<rect x="270" y="320" width="90" height="40" rx="6" fill="#fff"/><text x="315" y="347" font-size="17" font-weight="900" text-anchor="middle" fill="#0b0b10">SNOVAX</text></g>'
                          f'<g class="{p}-badge"><circle cx="330" cy="140" r="46" fill="{Y}"/><text x="330" y="150" font-size="28" font-weight="900" text-anchor="middle" fill="#0b0b10">QC</text></g>')


def steps_t(i):
    return round(INTRO + i * STEP, 3)


TOTAL = round(INTRO + len(STEPS) * STEP + OUTRO, 3)

scenes, js = [], []
for i, (title, bullets) in enumerate(STEPS):
    t = steps_t(i)
    acc = [C, M, Y][i % 3]
    bl = "".join(f'<li class="b{i}"><span class="dot" style="background:{acc}"></span>{b}</li>' for b in bullets)
    scenes.append(f'''      <section id="sc{i}" class="clip scene" data-start="{t}" data-duration="{STEP}" data-track-index="1">
        <div class="num" style="--acc:{acc}"><span class="n">{i + 1:02d}</span><span class="of">/10</span></div>
        <h2 class="title t{i}">{title}</h2>
        <div class="art a{i}">{illus(i)}</div>
        <ul class="bul">{bl}</ul>
      </section>''')
    js.append(f'''      // step {i + 1}
      tl.fromTo("#sc{i} .num", {{ x: -120, opacity: 0 }}, {{ x: 0, opacity: 1, duration: 0.45, ease: "expo.out" }}, {t + 0.25});
      tl.fromTo("#sc{i} .title", {{ y: 60, opacity: 0, clipPath: "inset(0 0 100% 0)" }}, {{ y: 0, opacity: 1, clipPath: "inset(0 0 0% 0)", duration: 0.5, ease: "power4.out" }}, {t + 0.35});
      tl.fromTo("#sc{i} .art", {{ scale: 0.85, opacity: 0 }}, {{ scale: 1, opacity: 1, duration: 0.5, ease: "back.out(1.6)" }}, {t + 0.45});
      tl.fromTo("#sc{i} .bul li", {{ x: 60, opacity: 0 }}, {{ x: 0, opacity: 1, duration: 0.35, stagger: 0.22, ease: "power3.out" }}, {t + 0.9});
      tl.to("#sc{i} .art", {{ y: -14, duration: {STEP - 1.2}, ease: "sine.inOut" }}, {t + 0.95});''')
    a = t + 0.8  # illustration-specific motion
    spec = {
        0: f'tl.fromTo(".s0-pop", {{scale:0, transformOrigin:"50% 50%"}}, {{scale:1, duration:0.35, stagger:0.08, ease:"back.out(2)"}}, {a}); tl.fromTo(".s0-sw", {{y:60, opacity:0}}, {{y:0, opacity:1, duration:0.3, stagger:0.1, ease:"back.out(2)"}}, {a + 0.6});',
        1: f'tl.fromTo(".s1-fill", {{attr:{{y:440}}}}, {{attr:{{y:0}}, duration:0.7, ease:"power2.out"}}, {a}); tl.fromTo(".s1-stripe", {{opacity:0, x:-200}}, {{opacity:1, x:0, duration:0.5, stagger:0.12, ease:"power3.out"}}, {a + 0.5}); tl.fromTo(".s1-num", {{opacity:0, scale:2, transformOrigin:"302px 170px"}}, {{opacity:1, scale:1, duration:0.3, ease:"back.out(2)"}}, {a + 1.0});',
        2: f'tl.to(".s2-draw", {{attr:{{"stroke-dashoffset":0}}, duration:1.2, stagger:0.4, ease:"power1.inOut"}}, {a}); tl.fromTo(".s2-anc", {{scale:0, transformOrigin:"50% 50%"}}, {{scale:1, duration:0.2, stagger:0.06}}, {a + 0.2}); tl.fromTo(".s2-handle", {{opacity:0}}, {{opacity:1, duration:0.2}}, {a + 1.4}); tl.fromTo(".s2-pen", {{opacity:0, y:-40}}, {{opacity:1, y:0, duration:0.3}}, {a + 1.2});',
        3: f'tl.fromTo(".s3-panel", {{scale:0.4, opacity:0, transformOrigin:"200px 200px"}}, {{scale:1, opacity:1, duration:0.5, stagger:0.12, ease:"back.out(1.6)"}}, {a}); tl.fromTo(".s3-size", {{y:30, opacity:0}}, {{y:0, opacity:1, duration:0.25, stagger:0.07, ease:"back.out(2)"}}, {a + 0.8});',
        4: f'tl.fromTo(".s4-bleed", {{opacity:0}}, {{opacity:1, duration:0.4}}, {a}); tl.fromTo(".s4-safe", {{opacity:0}}, {{opacity:1, duration:0.4}}, {a + 0.3}); tl.fromTo(".s4-ink", {{y:-40, opacity:0}}, {{y:0, opacity:1, duration:0.3, stagger:0.1, ease:"back.out(2)"}}, {a + 0.5}); tl.fromTo(".s4-dpi", {{scale:0, transformOrigin:"200px 318px"}}, {{scale:1, duration:0.35, ease:"back.out(2)"}}, {a + 1.1});',
        5: f'tl.fromTo(".s5-paper", {{y:-150}}, {{y:150, duration:2.6, ease:"none"}}, {a}); tl.fromTo(".s5-head", {{x:0}}, {{x:220, duration:0.35, yoyo:true, repeat:7, ease:"sine.inOut"}}, {a}); tl.fromTo(".s5-led", {{opacity:0.2}}, {{opacity:1, duration:0.2, stagger:0.15, yoyo:true, repeat:5}}, {a});',
        6: f'tl.fromTo(".s6-press", {{y:0}}, {{y:118, duration:0.45, ease:"power3.in"}}, {a + 0.2}); tl.to(".s6-heat", {{opacity:1, duration:0.3}}, {a + 0.65}); tl.to(".s6-ink", {{opacity:1, duration:1.0}}, {a + 0.7}); tl.to(".s6-press", {{y:0, duration:0.5, ease:"power2.out"}}, {a + 2.0}); tl.to(".s6-heat", {{opacity:0, duration:0.3}}, {a + 2.0}); document.querySelectorAll(".s6-needle").forEach((el, n) => tl.fromTo(el, {{rotation:-80, svgOrigin: el.dataset.cx + " 400"}}, {{rotation:40 + n * 10, duration:0.9, ease:"power2.out"}}, {a + 0.6} + n * 0.12));',
        7: f'tl.to(".s7-trace", {{attr:{{"stroke-dashoffset":0}}, duration:2.4, ease:"none"}}, {a});',
        8: f'tl.fromTo(".s8-st", {{attr:{{"stroke-dashoffset":1}}, opacity:0}}, {{attr:{{"stroke-dashoffset":0}}, opacity:1, duration:0.4, stagger:0.3}}, {a}); tl.fromTo(".s8-needle", {{y:-16}}, {{y:0, duration:0.12, yoyo:true, repeat:15, ease:"sine.inOut"}}, {a});',
        9: f'tl.fromTo(".s9-row", {{x:-40, opacity:0}}, {{x:0, opacity:1, duration:0.25, stagger:0.12}}, {a}); tl.to(".s9-tick", {{attr:{{"stroke-dashoffset":0}}, duration:0.25, stagger:0.3}}, {a + 0.4}); tl.fromTo(".s9-box", {{y:80, opacity:0}}, {{y:0, opacity:1, duration:0.4, ease:"back.out(1.8)"}}, {a + 1.2}); tl.fromTo(".s9-badge", {{scale:0, transformOrigin:"330px 140px"}}, {{scale:1, rotation:360, duration:0.5, ease:"back.out(2)"}}, {a + 1.8});',
    }[i]
    js.append("      " + spec)

# scissors follow the cut line (sampled, deterministic)
js.append(f'''      const sample = (el, n) => {{ const L = el.getTotalLength(), a = []; for (let k = 0; k <= n; k++) {{ const q = el.getPointAtLength(L * k / n); a.push([q.x, q.y]); }} return a; }};
      const CUT = sample(document.querySelector(".s7-cut"), 240);
      const SEAM = Array.from(document.querySelectorAll(".s8-st")).flatMap((el) => sample(el, 40));
      const follow = (sel, pts, t, dur) => {{ const el = document.querySelector(sel), o = {{ v: 0 }};
        tl.fromTo(o, {{ v: 0 }}, {{ v: 1, duration: dur, ease: "none", onUpdate: () => {{
          const q = pts[Math.round(o.v * (pts.length - 1))]; el.setAttribute("transform", `translate(${{q[0]}},${{q[1]}})`); }} }}, t); }};
      follow(".s7-sc", CUT, {steps_t(7) + 0.8}, 2.4);
      follow(".s8-nfollow", SEAM, {steps_t(8) + 0.8}, 1.8);''')

# CMYK wipe at each scene boundary
bounds = [INTRO] + [steps_t(i) for i in range(1, len(STEPS))] + [round(INTRO + len(STEPS) * STEP, 3)]
for b in bounds:
    js.append(f'      tl.fromTo(".wipe", {{ xPercent: -101 }}, {{ xPercent: 101, duration: 0.55, stagger: 0.06, ease: "power3.inOut", immediateRender: false }}, {round(b - 0.3, 3)});')

# audio: music bed + SFX
sfx = [("boom", 0.05, 0.7)] + [("whoosh", round(b - 0.3, 3), 0.45) for b in bounds]
for i in range(len(STEPS)):
    for k in range(3):
        sfx.append(("click", round(steps_t(i) + 0.9 + k * 0.22, 3), 0.35))
sfx += [("ding", round(steps_t(9) + 2.6, 3), 0.5), ("boom", round(bounds[-1] + 0.4, 3), 0.6)]
D = dict(boom=0.6, whoosh=0.45, pop=0.12, click=0.05, ding=0.8)
audio = "\n".join(f'      <audio id="fx{n}" src="assets/sfx/{s}.wav" data-start="{t}" data-duration="{D[s]}" data-volume="{v}" data-track-index="{6 + n % 3}"></audio>' for n, (s, t, v) in enumerate(sfx))

OUT_T = bounds[-1]
html = f'''<!doctype html>
<html lang="ms" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="assets/gsap.min.js"></script>
    <style>
      @font-face {{ font-family: "Montserrat"; font-weight: 600; src: url(assets/fonts/montserrat-latin-600-normal.woff2) format("woff2"); }}
      @font-face {{ font-family: "Montserrat"; font-weight: 800; src: url(assets/fonts/montserrat-latin-800-normal.woff2) format("woff2"); }}
      @font-face {{ font-family: "Montserrat"; font-weight: 900; src: url(assets/fonts/montserrat-latin-900-normal.woff2) format("woff2"); }}
      :root {{ --ground:{K}; --ink:#fff; --c:{C}; --m:{M}; --y:{Y}; --font-display:"Montserrat",sans-serif; }}
      * {{ margin:0; padding:0; box-sizing:border-box; }}
      html, body {{ width:1080px; height:1920px; overflow:hidden; background:var(--ground); }}
      #root {{ position:relative; width:1080px; height:1920px; overflow:hidden; font-family:var(--font-display); color:#fff;
              background: radial-gradient(900px 900px at 80% 10%, rgba(0,184,240,.16), transparent 60%),
                          radial-gradient(900px 900px at 10% 90%, rgba(255,46,136,.14), transparent 60%), var(--ground); }}
      #grid {{ position:absolute; inset:0; background-image:linear-gradient(rgba(255,255,255,.045) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,.045) 2px, transparent 2px); background-size:90px 90px; }}
      .brand {{ position:absolute; top:400px; left:560px; right:170px; justify-content:flex-end; font-size:24px; display:flex; justify-content:space-between; font-weight:800; font-size:26px; letter-spacing:.2em; opacity:0; z-index:5; }}
      .brand i {{ font-style:normal; color:var(--y); }}
      .scene {{ position:absolute; inset:0; }}
      .num {{ position:absolute; top:360px; left:135px; display:flex; align-items:baseline; gap:10px; }}
      .num .n {{ font-size:120px; font-weight:900; line-height:1; color:var(--acc); letter-spacing:-.04em; }}
      .num .of {{ font-size:40px; font-weight:800; opacity:.5; }}
      .title {{ position:absolute; top:510px; left:135px; right:170px; font-size:66px; font-weight:900; line-height:1.02; letter-spacing:-.025em; text-transform:uppercase; }}
      .art {{ position:absolute; top:900px; left:0; right:0; height:560px; display:flex; justify-content:center; align-items:center; }}
      .lbl {{ font: 800 22px var(--font-display); fill:#fff; letter-spacing:.12em; }}
      .lbl2 {{ font: 800 18px var(--font-display); fill:#fff; letter-spacing:.1em; }}
      .bul {{ position:absolute; top:700px; left:135px; right:170px; list-style:none; display:flex; flex-direction:column; gap:18px; }}
      .bul li {{ font-size:40px; font-weight:600; display:flex; align-items:center; gap:22px; }}
      .bul .dot {{ width:22px; height:22px; border-radius:6px; flex:none; }}
      #intro, #outro {{ position:absolute; inset:0; display:flex; flex-direction:column; justify-content:center; padding:0 170px 0 135px; }}
      .kicker {{ font-size:32px; font-weight:800; letter-spacing:.3em; color:var(--y); }}
      .big {{ font-size:92px; font-weight:900; line-height:.95; letter-spacing:-.04em; text-transform:uppercase; margin-top:28px; }}
      .big span {{ display:block; }}
      .big .hl {{ color:var(--y); }}
      .sub {{ margin-top:40px; font-size:34px; font-weight:600; opacity:.8; }}
      .cmyk {{ display:flex; gap:16px; margin-top:56px; }}
      .cmyk b {{ width:90px; height:16px; border-radius:8px; display:block; }}
      #introArt {{ position:absolute; right:-260px; bottom:120px; opacity:.10; }}
      .wipe {{ position:absolute; top:0; left:0; width:1080px; height:1920px; z-index:50; }}
      #bar {{ position:absolute; left:135px; right:170px; top:310px; height:6px; background:rgba(255,255,255,.12); border-radius:3px; z-index:5; overflow:hidden; }}
      #barFill {{ width:100%; height:100%; background:linear-gradient(90deg,var(--c),var(--m),var(--y)); transform-origin:0 50%; transform:scaleX(0); }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="1080" data-height="1920">
      <div id="grid"></div>
      <div class="brand" id="brand"><span>SNOVAX <i>APPAREL</i></span></div>
      <div id="bar"><div id="barFill"></div></div>
      <section id="intro" class="clip" data-start="0" data-duration="{INTRO}" data-track-index="1">
        <div id="introArt">{svg(jersey(fill="#fff", stroke="none"), w=900, h=990)}</div>
        <div class="kicker">SNOVAX APPAREL</div>
        <h1 class="big"><span>Proses</span><span>Design</span><span class="hl">Baju</span><span>Sublimation</span></h1>
        <div class="sub">10 langkah dari idea ke jersi siap</div>
        <div class="cmyk"><b style="background:{C}"></b><b style="background:{M}"></b><b style="background:{Y}"></b><b style="background:#fff"></b></div>
      </section>
{chr(10).join(scenes)}
      <section id="outro" class="clip" data-start="{OUT_T}" data-duration="{OUTRO}" data-track-index="1">
        <div class="kicker">DARI IDEA KE JERSI SIAP</div>
        <h1 class="big"><span>SNOVAX</span><span class="hl">Apparel</span></h1>
        <div class="sub">Sublimation Jersey Design &amp; Production</div>
        <div class="cmyk"><b style="background:{C}"></b><b style="background:{M}"></b><b style="background:{Y}"></b><b style="background:#fff"></b></div>
      </section>
      <div class="wipe" style="background:{C}" data-layout-allow-occlusion></div>
      <div class="wipe" style="background:{M}" data-layout-allow-occlusion></div>
      <div class="wipe" style="background:{Y}" data-layout-allow-occlusion></div>
      <audio id="music" src="assets/sfx/music.wav" data-start="0" data-duration="{TOTAL}" data-volume="0.55" data-fade-out="1.5" data-track-index="5"></audio>
{audio}
    </div>
    <script>
      window.__timelines = window.__timelines || {{}};
      const tl = gsap.timeline({{ paused: true }});
      tl.set(".wipe", {{ x: 0, xPercent: -101 }}, 0);
      // intro
      tl.fromTo("#intro .kicker", {{ y: 40, opacity: 0 }}, {{ y: 0, opacity: 1, duration: 0.4, ease: "power3.out" }}, 0.1);
      tl.fromTo("#intro .big span", {{ y: 120, opacity: 0, clipPath: "inset(0 0 100% 0)" }}, {{ y: 0, opacity: 1, clipPath: "inset(0 0 0% 0)", duration: 0.55, stagger: 0.12, ease: "power4.out" }}, 0.2);
      tl.fromTo("#intro .sub", {{ opacity: 0, y: 30 }}, {{ opacity: 0.8, y: 0, duration: 0.4 }}, 1.0);
      tl.fromTo("#intro .cmyk b", {{ scaleX: 0, transformOrigin: "0 50%" }}, {{ scaleX: 1, duration: 0.35, stagger: 0.08, ease: "power3.out" }}, 1.2);
      tl.fromTo("#introArt", {{ rotation: -12, scale: 0.9 }}, {{ rotation: 0, scale: 1, duration: {INTRO}, ease: "none" }}, 0);
      tl.fromTo("#brand", {{ opacity: 0 }}, {{ opacity: 0.75, duration: 0.3 }}, {INTRO});
      tl.to("#brand", {{ opacity: 0, duration: 0.3 }}, {round(INTRO + len(STEPS) * STEP, 3)});
      // progress bar across the 10 steps
      tl.fromTo("#barFill", {{ scaleX: 0 }}, {{ scaleX: 1, duration: {len(STEPS) * STEP}, ease: "none" }}, {INTRO});
{chr(10).join(js)}
      // outro
      tl.fromTo("#outro .kicker", {{ y: 40, opacity: 0 }}, {{ y: 0, opacity: 1, duration: 0.4 }}, {OUT_T + 0.3});
      tl.fromTo("#outro .big span", {{ y: 120, opacity: 0 }}, {{ y: 0, opacity: 1, duration: 0.55, stagger: 0.15, ease: "power4.out" }}, {OUT_T + 0.4});
      tl.fromTo("#outro .sub", {{ opacity: 0 }}, {{ opacity: 0.8, duration: 0.4 }}, {OUT_T + 1.0});
      tl.fromTo("#outro .cmyk b", {{ scaleX: 0, transformOrigin: "0 50%" }}, {{ scaleX: 1, duration: 0.35, stagger: 0.08 }}, {OUT_T + 1.2});
      window.__timelines["main"] = tl;
      tl.seek(0);
    </script>
  </body>
</html>
'''
open(OUT, "w").write(html)
print("total", TOTAL, "steps at", [steps_t(i) for i in range(len(STEPS))])
