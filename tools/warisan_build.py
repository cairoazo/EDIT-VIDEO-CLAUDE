"""Generate warisan/index.html: Warisan Busana Melayu, a 9:16 (1080x1920) illustrated
fashion-editorial reel: traditional Malay attire of the 13 states and the Federal Territories.
GSAP timeline registered on window.__timelines["main"] (HyperFrames-compatible), rendered by
tools/warisan_render.js."""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "warisan", "index.html")

GOLD, GOLD2, CREAM, INK = "#d4ab5a", "#f1d796", "#f4ead8", "#1b0f0a"
INTRO, STEP, LINEUP, END = 3.6, 3.4, 8.0, 3.2

SKINS = ["#c48a5e", "#b4774c", "#d39f74", "#a86c44", "#c99367", "#b98257"]

# fabric spec: ("solid", base) | ("songket", base, thread) | ("batik", base, motif)
# woman: top style, top fabric, kain fabric, hijab colour, extras
# man: collar style, baju fabric, samping fabric, headwear, bengkung
SCENES = [
    dict(state="Perlis",
         w=dict(top="cekak", topf=("solid", "#8f6aa6"), kain=("songket", "#4b2a5c", "#e2bd6a"), hijab="#efe3cf"),
         m=dict(collar="cekak", baju=("solid", "#ece0c6"), samping=("songket", "#6e1f2b", "#e0b55c"), head="songkok"),
         wl="Baju Kurung Cekak Musang · Kain Songket", ml="Baju Melayu Cekak Musang · Samping · Songkok"),
    dict(state="Kedah",
         w=dict(top="kedah", topf=("solid", "#c76c47"), kain=("batik", "#27495a", "#e3b46a"), hijab="#ead8bf"),
         m=dict(collar="cekak", baju=("solid", "#1f4e4a"), samping=("songket", "#191515", "#d9ad55"), head="tanjak",
                headf=("songket", "#8a1d24", "#e8c06a")),
         wl="Baju Kurung Kedah · Kain Batik Sarung", ml="Baju Melayu Cekak Musang · Tanjak"),
    dict(state="Pulau Pinang",
         w=dict(top="kebaya", topf=("solid", "#f2ede2"), kain=("batik", "#7b2a3a", "#f0c98a"), hijab="#d9c3a0",
                selendang="#c9a14a"),
         m=dict(collar="teluk", baju=("solid", "#38598a"), samping=("songket", "#2a2033", "#dcb25c"), head="songkok"),
         wl="Baju Kebaya Labuh · Selendang · Kerongsang", ml="Baju Melayu Teluk Belanga · Songkok"),
    dict(state="Perak",
         w=dict(top="teluk", topf=("solid", "#6a1b2e"), kain=("songket", "#6a1b2e", "#e6c06c"), hijab="#f0e2c6",
                tekat=True),
         m=dict(collar="cekak", baju=("solid", "#e2c262"), samping=("songket", "#2b1d12", "#e7c46e"), head="tengkolok",
                headf=("songket", "#151010", "#e2bb62"), bengkung=True),
         wl="Baju Kurung Teluk Belanga Bertekat", ml="Baju Melayu Cekak Musang · Tengkolok · Bengkung"),
    dict(state="Selangor",
         w=dict(top="riau", topf=("solid", "#d7a29c"), kain=("songket", "#5b2241", "#e8c37a"), hijab="#f3e6d6"),
         m=dict(collar="cekak", baju=("solid", "#59693a"), samping=("songket", "#24375f", "#dcb35e"), head="tanjak",
                headf=("songket", "#24375f", "#dcb35e")),
         wl="Baju Kurung Riau · Kain Songket", ml="Baju Melayu Cekak Musang · Tanjak"),
    dict(state="Negeri Sembilan",
         w=dict(top="teluk", topf=("songket", "#1d3b2f", "#d8b25e"), kain=("songket", "#1d3b2f", "#d8b25e"),
                hijab="#e9dcc4", selendang="#a8823c"),
         m=dict(collar="teluk", baju=("solid", "#7c2531"), samping=("songket", "#1d1a17", "#d9b15b"), head="tengkolok",
                headf=("songket", "#7c2531", "#e5bf66")),
         wl="Baju Kurung Teluk Belanga · Songket · Selendang", ml="Baju Melayu Teluk Belanga · Tengkolok"),
    dict(state="Melaka",
         w=dict(top="kebaya", topf=("solid", "#3f6f7b"), kain=("batik", "#efe2c4", "#8a3b2c"), hijab="#efe6d4"),
         m=dict(collar="teluk", baju=("solid", "#efe7d6"), samping=("songket", "#4d1e5d", "#e1ba64"), head="songkok"),
         wl="Baju Kebaya Labuh · Kain Batik · Kerongsang", ml="Baju Melayu Teluk Belanga · Samping · Songkok"),
    dict(state="Johor",
         w=dict(top="teluk", topf=("solid", "#2f5f8f"), kain=("songket", "#1b2c4b", "#e0ba68"), hijab="#e4d7c5"),
         m=dict(collar="teluk", baju=("solid", "#141c2e"), samping=("songket", "#6b1a23", "#e3b95f"), head="songkok",
                johor=True),
         wl="Baju Kurung Teluk Belanga · Kain Songket", ml="Baju Melayu Johor (Teluk Belanga) · Songkok"),
    dict(state="Pahang",
         w=dict(top="pahang", topf=("solid", "#b6455c"), kain=("songket", "#3a1a29", "#e7c072"), hijab="#f0e0d1"),
         m=dict(collar="cekak", baju=("solid", "#2c3e2e"), samping=("songket", "#a0702c", "#f3d48b"), head="tanjak",
                headf=("songket", "#2c3e2e", "#e3bc66"), bengkung=True),
         wl="Baju Kurung Pahang · Tenun Pahang", ml="Baju Melayu Cekak Musang · Tanjak · Bengkung"),
    dict(state="Terengganu",
         w=dict(top="cekak", topf=("batik", "#0f5c66", "#f0c27a"), kain=("songket", "#0f3b42", "#e8c070"), hijab="#e6dccb"),
         m=dict(collar="teluk", baju=("solid", "#d9c8e6"), samping=("songket", "#4a1838", "#ecc677"), head="songkok"),
         wl="Baju Kurung Batik Terengganu · Kain Songket", ml="Baju Melayu Teluk Belanga · Samping Songket"),
    dict(state="Kelantan",
         w=dict(top="teluk", topf=("songket", "#8b1c2b", "#f0c878"), kain=("songket", "#8b1c2b", "#f0c878"),
                hijab="#f2e4cc", dokoh=True),
         m=dict(collar="cekak", baju=("songket", "#1b2a4a", "#e2bb66"), samping=("songket", "#1b2a4a", "#e2bb66"),
                head="tanjak", headf=("songket", "#8b1c2b", "#f0c878")),
         wl="Busana Songket Penuh · Dokoh", ml="Baju Melayu Songket · Tanjak"),
    dict(state="Sabah",
         w=dict(top="kurung", topf=("solid", "#e6b75a"), kain=("batik", "#3a2a5c", "#e6b75a"), hijab="#f3ead9",
                selendang="#3a2a5c"),
         m=dict(collar="cekak", baju=("solid", "#6b3c2a"), samping=("songket", "#1b1b1b", "#e6b75a"), head="dastar",
                headf=("songket", "#3a2a5c", "#e6b75a")),
         wl="Baju Kurung · Selendang · Kain Batik", ml="Baju Melayu Cekak Musang · Dastar"),
    dict(state="Sarawak",
         w=dict(top="kurung", topf=("solid", "#2e6b5c"), kain=("songket", "#5a1420", "#e9c472"), hijab="#e8dcc8",
                selendang="#e9c472"),
         m=dict(collar="teluk", baju=("solid", "#e8dcc4"), samping=("songket", "#123a33", "#e2ba63"), head="songkok"),
         wl="Baju Kurung · Kain Songket Sarawak", ml="Baju Melayu Teluk Belanga · Songkok"),
    dict(state="Wilayah Persekutuan",
         sub="Kuala Lumpur · Putrajaya · Labuan",
         w=dict(top="teluk", topf=("songket", "#f1e7cf", "#c9a14a"), kain=("songket", "#f1e7cf", "#c9a14a"),
                hijab="#f6efe0", dokoh=True, selendang="#e2c27a", tekat=True),
         m=dict(collar="cekak", baju=("songket", "#f1e7cf", "#c9a14a"), samping=("songket", "#5c1222", "#e7c26c"),
                head="tengkolok", headf=("songket", "#5c1222", "#e7c26c"), bengkung=True),
         wl="Busana Pengantin Songket · Dokoh", ml="Busana Istiadat · Tengkolok · Bengkung"),
]


# ---------------------------------------------------------------- fabrics
def fabric(spec, pid):
    kind = spec[0]
    if kind == "solid":
        return "", spec[1]
    base, c2 = spec[1], spec[2]
    if kind == "songket":
        d = (f'<pattern id="{pid}" width="14" height="14" patternUnits="userSpaceOnUse">'
             f'<rect width="14" height="14" fill="{base}"/>'
             f'<path d="M7,1.5 L12.5,7 L7,12.5 L1.5,7 Z" fill="none" stroke="{c2}" stroke-width="1"/>'
             f'<circle cx="7" cy="7" r="1.3" fill="{c2}"/>'
             f'<circle cx="0" cy="0" r="1" fill="{c2}"/><circle cx="14" cy="0" r="1" fill="{c2}"/>'
             f'<circle cx="0" cy="14" r="1" fill="{c2}"/><circle cx="14" cy="14" r="1" fill="{c2}"/>'
             f'</pattern>')
    else:  # batik: floral bunga + leaf
        petals = "".join(
            f'<circle cx="{11 + 4.2 * dx}" cy="{11 + 4.2 * dy}" r="2.6" fill="{c2}" opacity=".9"/>'
            for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1), (.7, .7), (-.7, -.7), (.7, -.7), (-.7, .7)])
        d = (f'<pattern id="{pid}" width="30" height="30" patternUnits="userSpaceOnUse">'
             f'<rect width="30" height="30" fill="{base}"/>{petals}'
             f'<circle cx="11" cy="11" r="2.2" fill="{base}"/>'
             f'<path d="M20,22 Q26,18 29,26 Q23,28 20,22 Z" fill="{c2}" opacity=".7"/>'
             f'<circle cx="25" cy="6" r="1.4" fill="{c2}" opacity=".8"/></pattern>')
    return d, f"url(#{pid})"


def darker(hexc, f=0.62):
    h = hexc.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return "#%02x%02x%02x" % (int(r * f), int(g * f), int(b * f))


def base_of(spec):
    return spec[1]


def shaded(path, fill, extra=""):
    return (f'<path d="{path}" fill="{fill}" {extra}/>'
            f'<path d="{path}" fill="url(#shade)" {extra}/>')


# ---------------------------------------------------------------- man (viewBox 0 0 200 620)
M_TROUSER = "M70,262 L130,262 L135,590 L108,590 L100,340 L92,590 L65,590 Z"
M_BAJU = ("M86,98 Q100,104 114,98 L140,108 Q151,112 153,126 L161,300 L145,305 L138,172 L141,338 "
          "L59,338 L62,172 L55,305 L39,300 L47,126 Q49,112 60,108 Z")
M_SAMPING = "M57,252 L143,252 L152,414 L48,414 Z"


def man(spec, pid, skin):
    defs, out = [], []
    bd, bfill = fabric(spec["baju"], pid + "b")
    sd, sfill = fabric(spec["samping"], pid + "s")
    defs += [bd, sd]
    bcol = base_of(spec["baju"])
    edge = darker(bcol)
    out.append(f'<ellipse cx="100" cy="600" rx="62" ry="10" fill="#000" opacity=".35"/>')
    out.append(f'<ellipse cx="79" cy="594" rx="16" ry="6" fill="#3a2414"/><ellipse cx="121" cy="594" rx="16" ry="6" fill="#3a2414"/>')
    out.append(shaded(M_TROUSER, bfill))
    out.append(f'<path d="M100,340 L100,590" stroke="{edge}" stroke-width="1.5" opacity=".6"/>')
    out.append('<rect x="93" y="86" width="14" height="18" fill="%s"/>' % skin)
    out.append(shaded(M_BAJU, bfill))
    # chest pocket
    out.append(f'<path d="M118,150 L134,150 L134,168 L118,168" fill="none" stroke="{edge}" stroke-width="1.4" opacity=".7"/>')
    if spec["collar"] == "cekak":
        out.append(f'<path d="M86,95 Q100,103 114,95 L114,106 Q100,114 86,106 Z" fill="{bfill}" stroke="{edge}" stroke-width="1.6"/>')
        out.append(f'<path d="M100,112 L100,184" stroke="{edge}" stroke-width="1.8"/>')
        out.append("".join(f'<circle cx="100" cy="{y}" r="2.8" fill="{GOLD2}" stroke="#7a5a20" stroke-width=".6"/>'
                           for y in (122, 142, 162)))
    else:  # teluk belanga: round neck with tulang belut stitch
        out.append(f'<path d="M85,99 Q100,121 115,99" fill="none" stroke="{edge}" stroke-width="2"/>')
        out.append(f'<path d="M88,102 Q100,124 112,102" fill="none" stroke="{GOLD2}" stroke-width="1.4" stroke-dasharray="2 1.6"/>')
        out.append(f'<path d="M100,113 L100,152" stroke="{edge}" stroke-width="1.6"/>')
        out.append(f'<circle cx="100" cy="114" r="2.6" fill="{GOLD2}"/>')
    # samping
    out.append(shaded(M_SAMPING, sfill))
    out.append(f'<path d="M60,254 Q78,330 76,414" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="2"/>')
    out.append(f'<rect x="48.5" y="398" width="103" height="5" fill="{GOLD}" opacity=".9"/>')
    out.append(f'<rect x="48" y="406" width="104" height="2" fill="{GOLD}" opacity=".7"/>')
    if spec.get("bengkung"):
        out.append(f'<rect x="56" y="246" width="88" height="15" rx="2" fill="{GOLD}"/>'
                   f'<rect x="56" y="250" width="88" height="2" fill="#8a6420"/><rect x="56" y="255" width="88" height="2" fill="#8a6420"/>')
    else:
        out.append(f'<rect x="57" y="249" width="86" height="6" fill="{darker(bcol, .5)}"/>')
    # hands + head
    out.append(f'<circle cx="47" cy="312" r="9" fill="{skin}"/><circle cx="153" cy="312" r="9" fill="{skin}"/>')
    out.append(f'<ellipse cx="100" cy="68" rx="22" ry="25" fill="{skin}"/>')
    out.append(f'<ellipse cx="100" cy="68" rx="22" ry="25" fill="url(#faceshade)"/>')
    out.append(head(spec, pid))
    defs.append(fabric(spec.get("headf", ("songket", "#141414", GOLD)), pid + "h")[0])
    return "".join(defs), "".join(out)


def head(spec, pid):
    kind = spec["head"]
    hfill = f"url(#{pid}h)"
    if kind == "songkok":
        return ('<path d="M76,58 L78,38 Q100,32 122,38 L124,58 Q100,63 76,58 Z" fill="#121212"/>'
                '<path d="M79,40 Q100,35 121,40" stroke="#3a3a3a" stroke-width="1.5" fill="none"/>'
                '<path d="M76,57 Q100,62 124,57" stroke="#2c2c2c" stroke-width="1.5" fill="none"/>')
    if kind == "tanjak":
        return (f'<path d="M74,62 Q100,68 126,62 L124,45 Q100,39 76,45 Z" fill="{hfill}"/>'
                f'<path d="M77,46 Q86,22 113,8 L119,12 Q115,30 124,46 Z" fill="{hfill}"/>'
                f'<path d="M113,8 L103,45" stroke="{GOLD2}" stroke-width="1.4"/>'
                f'<path d="M77,46 Q86,22 113,8 L119,12 Q115,30 124,46 Z" fill="url(#shade)"/>'
                f'<path d="M74,62 Q100,68 126,62" stroke="{GOLD}" stroke-width="2" fill="none"/>')
    if kind == "tengkolok":
        return (f'<path d="M71,63 Q100,71 129,63 L127,41 Q100,33 73,41 Z" fill="{hfill}"/>'
                f'<path d="M73,42 L58,14 L98,37 Z" fill="{hfill}"/><path d="M73,42 L58,14 L98,37 Z" fill="url(#shade)"/>'
                f'<path d="M127,42 L140,24 L111,37 Z" fill="{hfill}"/>'
                f'<path d="M71,63 Q100,71 129,63" stroke="{GOLD}" stroke-width="2.2" fill="none"/>'
                f'<path d="M58,14 L80,40" stroke="{GOLD2}" stroke-width="1.2"/>')
    # dastar: soft wrapped headcloth, front knot
    return (f'<path d="M72,62 Q100,70 128,62 Q132,40 100,32 Q68,40 72,62 Z" fill="{hfill}"/>'
            f'<path d="M92,38 L100,18 L110,38 Z" fill="{hfill}"/><path d="M92,38 L100,18 L110,38 Z" fill="url(#shade)"/>'
            f'<path d="M72,62 Q100,70 128,62" stroke="{GOLD}" stroke-width="2" fill="none"/>')


# ---------------------------------------------------------------- woman (viewBox 0 0 200 620)
W_KAIN = "M67,296 L133,296 L138,592 L62,592 Z"
W_KURUNG = ("M84,104 Q100,110 116,104 L138,112 Q149,116 151,130 L160,330 L144,334 L135,180 L147,408 "
            "L53,408 L65,180 L56,334 L40,330 L49,130 Q51,116 62,112 Z")
W_KEDAH = ("M84,104 Q100,110 116,104 L138,112 Q149,116 151,130 L158,300 L143,304 L135,180 L139,302 "
           "L61,302 L65,180 L57,304 L42,300 L49,130 Q51,116 62,112 Z")
W_KEBAYA = ("M84,104 Q100,110 116,104 L136,112 Q147,116 149,130 L156,330 L143,333 L133,178 Q126,220 128,250 "
            "L142,398 L58,398 L72,250 Q74,220 67,178 L57,333 L44,330 L51,130 Q53,116 64,112 Z")
W_HIJAB = ("M100,40 Q73,40 71,72 Q69,98 56,120 Q58,150 100,160 Q142,150 144,120 Q131,98 129,72 Q127,40 100,40 Z")


def woman(spec, pid, skin):
    defs, out = [], []
    td, tfill = fabric(spec["topf"], pid + "t")
    kd, kfill = fabric(spec["kain"], pid + "k")
    defs += [td, kd]
    tcol = base_of(spec["topf"])
    edge = darker(tcol)
    top = spec["top"]
    out.append('<ellipse cx="100" cy="600" rx="56" ry="10" fill="#000" opacity=".35"/>')
    out.append('<ellipse cx="82" cy="594" rx="13" ry="5" fill="#5a3a22"/><ellipse cx="118" cy="594" rx="13" ry="5" fill="#5a3a22"/>')
    out.append(shaded(W_KAIN, kfill))
    out.append(f'<path d="M116,298 Q125,450 121,592" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="2"/>')
    if spec["kain"][0] == "songket":
        out.append(f'<rect x="62" y="572" width="76" height="6" fill="{GOLD}" opacity=".85"/>')
    if spec.get("selendang"):
        sc = spec["selendang"]
        out.append(f'<path d="M66,112 Q50,210 58,440 L80,440 Q74,230 90,140 Z" fill="{sc}" opacity=".92"/>'
                   f'<path d="M66,112 Q50,210 58,440 L80,440 Q74,230 90,140 Z" fill="url(#shade)"/>'
                   f'<path d="M58,440 L80,440" stroke="{GOLD2}" stroke-width="3" stroke-dasharray="1.5 1.5"/>')
    body = {"kedah": W_KEDAH, "kebaya": W_KEBAYA}.get(top, W_KURUNG)
    out.append(shaded(body, tfill))
    hem = {"kedah": 302, "kebaya": 398}.get(top, 408)
    if spec.get("tekat"):
        out.append(f'<rect x="54" y="{hem - 14}" width="92" height="7" fill="{GOLD}" opacity=".9"/>'
                   + "".join(f'<circle cx="{x}" cy="{hem - 21}" r="2.2" fill="{GOLD2}"/>' for x in range(60, 142, 9)))
    if top == "kebaya":
        out.append(f'<path d="M92,150 L100,196 L100,398" fill="none" stroke="{edge}" stroke-width="1.8"/>')
        out.append("".join(f'<circle cx="100" cy="{y}" r="5" fill="{GOLD}" stroke="#7a5a20" stroke-width="1"/>'
                           f'<circle cx="100" cy="{y}" r="2" fill="#b3222f"/>' for y in (200, 228, 256)))
    elif top == "pahang":
        out.append(f'<path d="M100,158 L100,240" stroke="{edge}" stroke-width="1.8"/>')
        out.append("".join(f'<circle cx="100" cy="{y}" r="2.6" fill="{GOLD2}"/>' for y in (172, 194, 216)))
        out.append("".join(f'<path d="M{x},162 L{x},214" stroke="{edge}" stroke-width="1.1" opacity=".8"/>'
                           for x in (88, 92, 108, 112)))
    elif top == "riau":
        out.append(f'<path d="M100,158 L100,232" stroke="{edge}" stroke-width="1.8"/>')
        out.append(f'<path d="M100,158 L88,170 L100,176 Z M100,158 L112,170 L100,176 Z" fill="{edge}" opacity=".55"/>')
        out.append("".join(f'<circle cx="100" cy="{y}" r="2.6" fill="{GOLD2}"/>' for y in (186, 206, 226)))
    elif top == "cekak":
        out.append(f'<path d="M100,158 L100,214" stroke="{edge}" stroke-width="1.8"/>')
        out.append("".join(f'<circle cx="100" cy="{y}" r="2.6" fill="{GOLD2}"/>' for y in (170, 190, 210)))
    elif top == "teluk":
        out.append(f'<path d="M88,160 Q100,178 112,160" fill="none" stroke="{GOLD2}" stroke-width="1.3" stroke-dasharray="2 1.6"/>')
    # hands
    wy = 302 if top == "kedah" else 340
    out.append(f'<circle cx="{48 if top != "kebaya" else 50}" cy="{wy}" r="8" fill="{skin}"/>'
               f'<circle cx="{152 if top != "kebaya" else 150}" cy="{wy}" r="8" fill="{skin}"/>')
    # hijab + face
    hc = spec["hijab"]
    out.append(f'<path d="{W_HIJAB}" fill="{hc}"/><path d="{W_HIJAB}" fill="url(#shade)"/>')
    out.append(f'<path d="M78,108 Q100,150 122,108" fill="none" stroke="{darker(hc, .8)}" stroke-width="1.2"/>')
    out.append(f'<ellipse cx="100" cy="76" rx="16" ry="21" fill="{skin}"/>'
               f'<ellipse cx="100" cy="76" rx="16" ry="21" fill="url(#faceshade)"/>')
    if spec.get("dokoh"):
        out.append("".join(f'<path d="M{80 - i * 4},{140 + i * 8} Q100,{168 + i * 14} {120 + i * 4},{140 + i * 8}" '
                           f'fill="none" stroke="{GOLD}" stroke-width="2.2"/>' for i in range(3)))
        out.append("".join(f'<circle cx="100" cy="{155 + i * 11}" r="{5 + i}" fill="{GOLD}" stroke="#7a5a20" stroke-width="1"/>'
                           for i in range(3)))
        out.append(f'<circle cx="100" cy="192" r="3" fill="#a3172a"/>')
    if spec.get("selendang"):
        # drape crosses the front shoulder over the hijab
        out.append(f'<path d="M64,112 Q74,100 92,118 L86,150 Q74,136 64,140 Z" fill="{spec["selendang"]}" opacity=".9"/>')
    return "".join(defs), "".join(out)


def pair_svg(i, s, w=560, h=1050, lbl=False):
    skin_m, skin_w = SKINS[i % len(SKINS)], SKINS[(i + 3) % len(SKINS)]
    md, mo = man(s["m"], f"m{i}", skin_m)
    wd, wo = woman(s["w"], f"w{i}", skin_w)
    return (f'<svg viewBox="22 0 316 620" width="{w}" height="{h}" overflow="visible">'
            f'<defs>{md}{wd}</defs><g class="fm">{mo}</g><g class="fw" transform="translate(150,0)">{wo}</g></svg>')


def lineup_svg():
    slot = 300
    parts, defs = [], []
    for i, s in enumerate(SCENES):
        skin_m, skin_w = SKINS[i % len(SKINS)], SKINS[(i + 3) % len(SKINS)]
        md, mo = man(s["m"], f"lm{i}", skin_m)
        wd, wo = woman(s["w"], f"lw{i}", skin_w)
        defs += [md, wd]
        x = i * slot
        parts.append(f'<g transform="translate({x},0)">{mo}<g transform="translate(130,0)">{wo}</g>'
                     f'<text x="165" y="660" class="ln">{s["state"].upper()}</text>'
                     f'<path d="M115,636 L215,636" stroke="{GOLD}" stroke-width="1.2"/></g>')
    total = len(SCENES) * slot + 40
    return total, (f'<svg viewBox="20 0 {total} 680" width="{total * 1.45:.0f}" height="{680 * 1.45:.0f}" overflow="visible">'
                   f'<defs>{"".join(defs)}</defs>{"".join(parts)}</svg>')


# ---------------------------------------------------------------- background (carved wood house)
def carving_svg():
    # kerawang lattice panels + arch (gerbang) + floor, viewBox 1080x1920
    return f'''<svg viewBox="0 0 1080 1920" width="1080" height="1920">
<defs>
 <pattern id="kerawang" width="90" height="90" patternUnits="userSpaceOnUse">
  <rect width="90" height="90" fill="#2a160d"/>
  <path d="M45,6 Q62,28 45,45 Q28,28 45,6 Z M45,84 Q62,62 45,45 Q28,62 45,84 Z M6,45 Q28,28 45,45 Q28,62 6,45 Z M84,45 Q62,28 45,45 Q62,62 84,45 Z"
   fill="#3d2112" stroke="#5a3218" stroke-width="2"/>
  <circle cx="45" cy="45" r="6" fill="#5a3218"/>
  <circle cx="0" cy="0" r="9" fill="#3d2112" stroke="#5a3218" stroke-width="2"/><circle cx="90" cy="0" r="9" fill="#3d2112" stroke="#5a3218" stroke-width="2"/>
  <circle cx="0" cy="90" r="9" fill="#3d2112" stroke="#5a3218" stroke-width="2"/><circle cx="90" cy="90" r="9" fill="#3d2112" stroke="#5a3218" stroke-width="2"/>
 </pattern>
 <pattern id="awan" width="160" height="60" patternUnits="userSpaceOnUse">
  <rect width="160" height="60" fill="#3a1f10"/>
  <path d="M0,30 Q20,4 40,30 T80,30 T120,30 T160,30" fill="none" stroke="{GOLD}" stroke-opacity=".45" stroke-width="2.5"/>
  <path d="M20,30 q6,-14 16,-6 q-6,8 -16,6 M100,30 q6,14 16,6 q-6,-8 -16,-6" fill="#7a4a22" fill-opacity=".8"/>
 </pattern>
 <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2814"/><stop offset="1" stop-color="#1a0c06"/></linearGradient>
 <radialGradient id="archglow" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#ffcf86" stop-opacity=".55"/><stop offset=".6" stop-color="#b8692c" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1080" height="1920" fill="url(#kerawang)"/>
<rect width="1080" height="1920" fill="#120804" opacity=".35"/>
<!-- arch window -->
<path d="M190,1540 L190,700 Q190,420 540,380 Q890,420 890,700 L890,1540 Z" fill="#1a0c06"/>
<path d="M190,1540 L190,700 Q190,420 540,380 Q890,420 890,700 L890,1540 Z" fill="url(#archglow)"/>
<path d="M190,1540 L190,700 Q190,420 540,380 Q890,420 890,700 L890,1540" fill="none" stroke="{GOLD}" stroke-opacity=".55" stroke-width="5"/>
<path d="M160,1540 L160,690 Q160,380 540,340 Q920,380 920,690 L920,1540" fill="none" stroke="#6b3a1a" stroke-width="22"/>
<path d="M160,1540 L160,690 Q160,380 540,340 Q920,380 920,690 L920,1540" fill="none" stroke="{GOLD}" stroke-opacity=".35" stroke-width="2"/>
<!-- tebuk tembus crest above arch -->
<g transform="translate(540,342)" fill="#7a4a22" stroke="{GOLD}" stroke-opacity=".5" stroke-width="2">
 <path d="M0,-70 Q30,-40 0,0 Q-30,-40 0,-70 Z"/><path d="M-40,-20 Q-80,-60 -120,-10 Q-80,-30 -40,-20 Z"/><path d="M40,-20 Q80,-60 120,-10 Q80,-30 40,-20 Z"/>
 <circle cx="0" cy="-30" r="8" fill="{GOLD}" fill-opacity=".6"/>
</g>
<!-- cornice frieze -->
<rect x="0" y="120" width="1080" height="60" fill="url(#awan)"/>
<rect x="0" y="116" width="1080" height="4" fill="{GOLD}" opacity=".5"/><rect x="0" y="180" width="1080" height="4" fill="{GOLD}" opacity=".5"/>
<!-- pillars -->
<rect x="40" y="184" width="40" height="1360" fill="#4a2814"/><rect x="1000" y="184" width="40" height="1360" fill="#4a2814"/>
<rect x="76" y="184" width="4" height="1360" fill="{GOLD}" opacity=".25"/><rect x="1000" y="184" width="4" height="1360" fill="{GOLD}" opacity=".25"/>
<!-- floor planks -->
<rect x="0" y="1540" width="1080" height="380" fill="url(#floor)"/>
{"".join(f'<path d="M540,1540 L{x},1920" stroke="#000" stroke-opacity=".28" stroke-width="2"/>' for x in range(-900, 2000, 150))}
<rect x="0" y="1536" width="1080" height="6" fill="{GOLD}" opacity=".35"/>
</svg>'''


def ornament(cls):
    return (f'<svg class="{cls}" viewBox="0 0 600 30" width="600" height="30">'
            f'<path d="M0,15 L262,15 M338,15 L600,15" stroke="{GOLD}" stroke-width="2"/>'
            f'<path d="M300,2 L313,15 L300,28 L287,15 Z" fill="none" stroke="{GOLD}" stroke-width="2"/>'
            f'<circle cx="300" cy="15" r="4" fill="{GOLD}"/>'
            f'<circle cx="272" cy="15" r="3" fill="{GOLD}"/><circle cx="328" cy="15" r="3" fill="{GOLD}"/></svg>')


# ---------------------------------------------------------------- build
def build():
    n = len(SCENES)
    lineup_start = INTRO + n * STEP
    end_start = lineup_start + LINEUP
    total = end_start + END

    dust = []
    import random
    rnd = random.Random(7)
    for k in range(42):
        dust.append((rnd.uniform(0, 1080), rnd.uniform(300, 1700), rnd.uniform(2, 5.5), rnd.uniform(.25, .7),
                     rnd.uniform(-60, 60), rnd.uniform(-160, -60)))

    scenes_html = []
    for i, s in enumerate(SCENES):
        sub = f'<div class="sub">{s["sub"]}</div>' if s.get("sub") else ""
        scenes_html.append(f'''
      <section id="sc{i}" class="scene">
        <div class="kicker">WARISAN BUSANA MELAYU <b>·</b> {i + 1:02d} / {n:02d}</div>
        <h1 class="state">{s["state"]}</h1>{sub}
        {ornament("orn")}
        <div class="figs">{pair_svg(i, s)}</div>
        <div class="shine"></div>
        <div class="cap">
          <div class="row r1"><span>LELAKI</span><em>{s["ml"]}</em></div>
          <div class="row r2"><span>WANITA</span><em>{s["wl"]}</em></div>
        </div>
      </section>''')

    lw, lsvg = lineup_svg()
    lpx = lw * 1.45

    js = []
    A = js.append
    A('const tl = gsap.timeline({ paused: true });')
    A('gsap.set(".scene, #lineup, #end", { autoAlpha: 0 });')
    # background camera drift + glow breathing
    A(f'tl.fromTo("#bg", {{ scale: 1.12, y: 30 }}, {{ scale: 1.0, y: -30, duration: {total}, ease: "none" }}, 0);')
    A(f'tl.to("#glow", {{ opacity: .55, duration: 2.6, repeat: {int(total / 2.6)}, yoyo: true, ease: "sine.inOut" }}, 0);')
    for k, (x, y, r, o, dx, dy) in enumerate(dust):
        A(f'tl.fromTo("#d{k}", {{ x: 0, y: 0, opacity: 0 }}, {{ x: {dx:.0f}, y: {dy:.0f}, opacity: {o:.2f}, duration: {total / 2:.1f}, '
          f'repeat: 1, yoyo: true, ease: "sine.inOut" }}, {k * 0.13:.2f});')
    # intro
    A('tl.set("#intro", { autoAlpha: 1 }, 0);')
    A('tl.fromTo("#intro .ik", { opacity: 0, letterSpacing: "0.9em" }, { opacity: 1, letterSpacing: "0.45em", duration: 1.4, ease: "power2.out" }, 0.2);')
    A('tl.fromTo("#intro .it", { opacity: 0, y: 60, scale: .94 }, { opacity: 1, y: 0, scale: 1, duration: 1.3, ease: "power3.out" }, 0.45);')
    A('tl.fromTo("#intro .orn", { scaleX: 0 }, { scaleX: 1, duration: 1.0, ease: "power2.inOut" }, 0.9);')
    A('tl.fromTo("#intro .is", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .8 }, 1.3);')
    A('tl.fromTo("#intro .iu", { opacity: 0 }, { opacity: .85, duration: .8 }, 1.7);')
    A(f'tl.to("#intro", {{ autoAlpha: 0, scale: 1.04, duration: .6, ease: "power2.in" }}, {INTRO - 0.45});')
    for i in range(n):
        t0 = INTRO + i * STEP
        sc = f"#sc{i}"
        A(f'tl.fromTo("{sc}", {{ autoAlpha: 0 }}, {{ autoAlpha: 1, duration: .5, ease: "power1.out" }}, {t0 - 0.2:.2f});')
        A(f'tl.fromTo("{sc} .figs", {{ scale: 1.0 }}, {{ scale: 1.045, duration: {STEP + 0.4}, ease: "none" }}, {t0 - 0.2:.2f});')
        A(f'tl.fromTo("{sc} .fm", {{ y: 70, opacity: 0 }}, {{ y: 0, opacity: 1, duration: .9, ease: "power3.out" }}, {t0:.2f});')
        A(f'tl.fromTo("{sc} .fw", {{ y: 70, opacity: 0 }}, {{ y: 0, opacity: 1, duration: .9, ease: "power3.out" }}, {t0 + 0.14:.2f});')
        A(f'tl.fromTo("{sc} .kicker", {{ opacity: 0, y: 14 }}, {{ opacity: 1, y: 0, duration: .5 }}, {t0 + 0.05:.2f});')
        A(f'tl.fromTo("{sc} .state", {{ opacity: 0, y: 40, letterSpacing: "0.12em" }}, {{ opacity: 1, y: 0, letterSpacing: "0.02em", duration: .9, ease: "power3.out" }}, {t0 + 0.12:.2f});')
        A(f'tl.fromTo("{sc} .sub", {{ opacity: 0 }}, {{ opacity: .9, duration: .6 }}, {t0 + 0.45:.2f});')
        A(f'tl.fromTo("{sc} .orn", {{ scaleX: 0 }}, {{ scaleX: 1, duration: .8, ease: "power2.inOut" }}, {t0 + 0.3:.2f});')
        A(f'tl.fromTo("{sc} .shine", {{ xPercent: -120 }}, {{ xPercent: 120, duration: 1.5, ease: "power1.inOut" }}, {t0 + 0.8:.2f});')
        A(f'tl.fromTo("{sc} .r1", {{ opacity: 0, y: 24 }}, {{ opacity: 1, y: 0, duration: .55, ease: "power2.out" }}, {t0 + 0.6:.2f});')
        A(f'tl.fromTo("{sc} .r2", {{ opacity: 0, y: 24 }}, {{ opacity: 1, y: 0, duration: .55, ease: "power2.out" }}, {t0 + 0.78:.2f});')
        A(f'tl.to("{sc}", {{ autoAlpha: 0, duration: .5, ease: "power1.in" }}, {t0 + STEP - 0.3:.2f});')
    # lineup pan
    A(f'tl.fromTo("#lineup", {{ autoAlpha: 0 }}, {{ autoAlpha: 1, duration: .6 }}, {lineup_start - 0.2:.2f});')
    A(f'tl.fromTo("#strip", {{ x: 60 }}, {{ x: {-(lpx - 1080 + 60):.0f}, duration: {LINEUP + 0.6}, ease: "power1.inOut" }}, {lineup_start - 0.2:.2f});')
    A(f'tl.fromTo("#lineup .lk", {{ opacity: 0, y: 20 }}, {{ opacity: 1, y: 0, duration: .7 }}, {lineup_start + 0.2:.2f});')
    A(f'tl.fromTo("#lineup .lt", {{ opacity: 0, y: 30 }}, {{ opacity: 1, y: 0, duration: .9, ease: "power3.out" }}, {lineup_start + 0.35:.2f});')
    # end card
    A(f'tl.fromTo("#end", {{ autoAlpha: 0 }}, {{ autoAlpha: 1, duration: .8 }}, {end_start - 0.4:.2f});')
    A(f'tl.to("#lineup", {{ opacity: .25, duration: .8 }}, {end_start - 0.4:.2f});')
    A(f'tl.fromTo("#end .et", {{ opacity: 0, y: 50, scale: .95 }}, {{ opacity: 1, y: 0, scale: 1, duration: 1.1, ease: "power3.out" }}, {end_start - 0.1:.2f});')
    A(f'tl.fromTo("#end .orn", {{ scaleX: 0 }}, {{ scaleX: 1, duration: .9, ease: "power2.inOut" }}, {end_start + 0.3:.2f});')
    A(f'tl.fromTo("#end .es", {{ opacity: 0 }}, {{ opacity: .9, duration: .8 }}, {end_start + 0.6:.2f});')
    A(f'tl.to("#fade", {{ opacity: 1, duration: .6 }}, {total - 0.6:.2f});')
    A(f'tl.to({{}}, {{ duration: .01 }}, {total - 0.01:.2f});')
    A('window.__timelines = window.__timelines || {}; window.__timelines["main"] = tl; window.__duration = %.2f; tl.seek(0);' % total)

    dust_html = "".join(
        f'<i id="d{k}" class="dust" style="left:{x:.0f}px;top:{y:.0f}px;width:{r:.1f}px;height:{r:.1f}px"></i>'
        for k, (x, y, r, o, dx, dy) in enumerate(dust))

    html = f'''<!doctype html>
<html lang="ms" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <title>Warisan Busana Melayu</title>
    <script src="assets/gsap.min.js"></script>
    <style>
      @font-face {{ font-family: "Cormorant"; font-weight: 600; src: url(assets/fonts/cormorant-garamond-latin-600-normal.woff2) format("woff2"); }}
      @font-face {{ font-family: "Cormorant"; font-weight: 700; src: url(assets/fonts/cormorant-garamond-latin-700-normal.woff2) format("woff2"); }}
      @font-face {{ font-family: "Cormorant"; font-style: italic; font-weight: 600; src: url(assets/fonts/cormorant-garamond-latin-600-italic.woff2) format("woff2"); }}
      @font-face {{ font-family: "Montserrat"; font-weight: 600; src: url(assets/fonts/montserrat-latin-600-normal.woff2) format("woff2"); }}
      @font-face {{ font-family: "Montserrat"; font-weight: 800; src: url(assets/fonts/montserrat-latin-800-normal.woff2) format("woff2"); }}
      * {{ margin:0; padding:0; box-sizing:border-box; }}
      html, body {{ width:1080px; height:1920px; overflow:hidden; background:#120804; }}
      #root {{ position:relative; width:1080px; height:1920px; overflow:hidden; color:{CREAM}; font-family:"Montserrat",sans-serif; }}
      #bg {{ position:absolute; inset:0; transform-origin:50% 45%; }}
      #glow {{ position:absolute; inset:0; opacity:.3; background: radial-gradient(620px 900px at 50% 52%, rgba(255,196,120,.45), transparent 70%); mix-blend-mode:screen; }}
      #vig {{ position:absolute; inset:0; background: radial-gradient(1100px 1500px at 50% 50%, transparent 45%, rgba(6,2,0,.78) 100%); }}
      .beam {{ position:absolute; top:-200px; width:260px; height:2400px; background:linear-gradient(90deg, transparent, rgba(255,214,150,.10), transparent); transform:rotate(18deg); mix-blend-mode:screen; }}
      .dust {{ position:absolute; border-radius:50%; background:#ffe2a8; box-shadow:0 0 8px #ffd27a; opacity:0; }}
      .scene, #intro, #lineup, #end {{ position:absolute; inset:0; }}
      .kicker {{ position:absolute; top:236px; left:0; right:0; text-align:center; font-weight:600; font-size:22px; letter-spacing:.42em; color:{GOLD}; }}
      .kicker b {{ color:{GOLD2}; font-weight:800; }}
      .state {{ position:absolute; top:278px; left:40px; right:40px; text-align:center; font-family:"Cormorant",serif; font-weight:700;
               font-size:118px; line-height:1; color:{CREAM}; text-shadow:0 6px 30px rgba(0,0,0,.6); }}
      #sc13 .state {{ font-size:96px; top:292px; }}
      .sub {{ position:absolute; top:396px; left:0; right:0; text-align:center; font-family:"Cormorant",serif; font-style:italic; font-weight:600; font-size:34px; color:{GOLD2}; }}
      .orn {{ position:absolute; top:418px; left:240px; transform-origin:50% 50%; }}
      #sc13 .orn {{ top:446px; }}
      .figs {{ position:absolute; top:478px; left:0; right:0; height:1050px; display:flex; justify-content:center; transform-origin:50% 100%; }}
      .shine {{ position:absolute; top:470px; left:0; width:1080px; height:1080px; pointer-events:none; mix-blend-mode:soft-light;
               background:linear-gradient(100deg, transparent 35%, rgba(255,236,190,.85) 50%, transparent 65%); }}
      .cap {{ position:absolute; top:1558px; left:60px; right:60px; padding:26px 30px 24px; border-top:1.5px solid rgba(212,171,90,.6);
             border-bottom:1.5px solid rgba(212,171,90,.6); background:linear-gradient(180deg, rgba(20,9,4,.72), rgba(20,9,4,.88)); }}
      .row {{ display:flex; align-items:baseline; gap:20px; }}
      .row + .row {{ margin-top:10px; }}
      .row span {{ flex:none; width:118px; font-weight:800; font-size:18px; letter-spacing:.28em; color:{GOLD}; }}
      .row em {{ font-family:"Cormorant",serif; font-style:italic; font-weight:600; font-size:39px; line-height:1.08; color:{CREAM}; }}
      #intro {{ display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; transform-origin:50% 50%; }}
      #intro .ik {{ font-weight:600; font-size:24px; letter-spacing:.45em; color:{GOLD}; margin-bottom:34px; }}
      #intro .it {{ font-family:"Cormorant",serif; font-weight:700; font-size:180px; line-height:.92; color:{CREAM}; text-shadow:0 10px 40px rgba(0,0,0,.7); }}
      #intro .it small {{ display:block; font-size:84px; font-style:italic; font-weight:600; color:{GOLD2}; margin-top:18px; }}
      #intro .orn {{ position:relative; top:auto; left:auto; margin:44px 0 30px; }}
      #intro .is {{ font-family:"Cormorant",serif; font-style:italic; font-weight:600; font-size:50px; color:{CREAM}; }}
      #intro .iu {{ margin-top:22px; font-weight:600; font-size:20px; letter-spacing:.34em; color:{GOLD}; }}
      #lineup .lk {{ position:absolute; top:236px; left:0; right:0; text-align:center; font-weight:600; font-size:22px; letter-spacing:.42em; color:{GOLD}; }}
      #lineup .lt {{ position:absolute; top:282px; left:0; right:0; text-align:center; font-family:"Cormorant",serif; font-weight:700; font-size:92px; line-height:1; color:{CREAM}; }}
      #strip {{ position:absolute; top:520px; left:0; }}
      .ln {{ font: 800 15px Montserrat, sans-serif; letter-spacing:.22em; fill:{GOLD2}; text-anchor:middle; }}
      #end {{ display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center;
             background: radial-gradient(700px 700px at 50% 50%, rgba(20,9,4,.55), rgba(20,9,4,.25)); }}
      #end .et {{ font-family:"Cormorant",serif; font-weight:700; font-size:120px; line-height:1; color:{CREAM}; text-shadow:0 10px 40px rgba(0,0,0,.8); }}
      #end .et i {{ display:block; font-weight:600; color:{GOLD2}; font-size:100px; margin-top:10px; }}
      #end .orn {{ position:relative; top:auto; left:auto; margin:40px 0 28px; }}
      #end .es {{ font-weight:600; font-size:21px; letter-spacing:.36em; color:{GOLD}; }}
      #fade {{ position:absolute; inset:0; background:#000; opacity:0; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{total:.2f}" data-width="1080" data-height="1920">
      <div id="bg">{carving_svg()}</div>
      <div id="glow"></div>
      <div class="beam" style="left:120px"></div><div class="beam" style="left:520px;opacity:.7"></div>
      {dust_html}
      <section id="intro">
        <div class="ik">13 NEGERI · WILAYAH PERSEKUTUAN</div>
        <div class="it">Warisan<small>Busana Melayu</small></div>
        {ornament("orn")}
        <div class="is">Songket, batik &amp; tenun dari seluruh Malaysia</div>
        <div class="iu">SEBUAH EDITORIAL BUDAYA</div>
      </section>
      {"".join(scenes_html)}
      <section id="lineup">
        <div class="lk">SATU WARISAN</div>
        <div class="lt">Seluruh Malaysia</div>
        <div id="strip">{lsvg}</div>
      </section>
      <section id="end">
        <div class="et">Warisan<i>Busana Melayu</i></div>
        {ornament("orn")}
        <div class="es">JAGA · PAKAI · WARISKAN</div>
      </section>
      <div id="vig"></div>
      <div id="fade"></div>
      <svg width="0" height="0" style="position:absolute">
        <defs>
          <linearGradient id="shade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="#fff" stop-opacity=".20"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/>
            <stop offset=".7" stop-color="#000" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".34"/>
          </linearGradient>
          <radialGradient id="faceshade" cx=".38" cy=".35" r=".8">
            <stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".6" stop-color="#000" stop-opacity="0"/>
            <stop offset="1" stop-color="#000" stop-opacity=".28"/>
          </radialGradient>
        </defs>
      </svg>
    </div>
    <script>
      {chr(10).join("      " + l for l in js).strip()}
    </script>
  </body>
</html>
'''
    with open(OUT, "w") as f:
        f.write(html)
    print(f"wrote {OUT}  duration={total:.2f}s  scenes={n}")


if __name__ == "__main__":
    build()
