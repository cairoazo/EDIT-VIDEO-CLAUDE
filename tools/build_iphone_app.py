#!/usr/bin/env python3
"""Bina web app iPhone (PWA) daripada dashboard/ ke docs/ untuk GitHub Pages.

Guna: python3 tools/build_iphone_app.py
"""
import hashlib, json, re, shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / "dashboard", ROOT / "docs"
CSP = ("default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
       "img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; manifest-src 'self'; "
       "worker-src 'self'; base-uri 'none'; form-action 'none'")
HEAD = f"""<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Kewangan">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="format-detection" content="telephone=no">
<meta name="theme-color" content="#0a1730">
<link rel="manifest" href="app.webmanifest">
<link rel="apple-touch-icon" href="ikon-180.png">
<link rel="icon" href="ikon-192.png">"""


def sub(pattern, new, text):
    text, n = re.subn(pattern, lambda m: new, text)
    assert n == 1, f"{pattern}: {n} padanan"
    return text


html = (SRC / "index.html").read_text()
html = sub(r'<html lang="ms"', '<html lang="ms" data-app="1"', html)
html = sub(r'<meta name="claude:search"[^>]*>\n', "", html)
html = sub(r'<meta name="viewport"[^>]*>', HEAD, html)
html = sub(r'<link rel="stylesheet" href="https://fonts[^>]*>\n', "", html)
html = sub(r"</style>\n</head>", '</style>\n<link rel="stylesheet" href="app.css">\n</head>', html)
html = sub(r'<script src="import.js"></script>',
           "<script>self.LIB_PENYATA='vendor/'</script>\n<script src=\"import.js\"></script>", html)
html = sub(r"</body>", '<script src="app.js"></script>\n</body>', html)

if OUT.exists():
    assert (OUT / "app.webmanifest").exists(), "docs/ bukan hasil skrip ini; tidak dipadam"
    shutil.rmtree(OUT)
shutil.copytree(SRC / "pwa", OUT, ignore=shutil.ignore_patterns("sw.js", "ikon.svg"))
shutil.copy(SRC / "import.js", OUT)
(OUT / "index.html").write_text(html)
(OUT / ".nojekyll").touch()
(OUT / "app.webmanifest").write_text(json.dumps({
    "name": "Dashboard kewangan", "short_name": "Kewangan", "lang": "ms", "id": "./", "start_url": "./", "scope": "./",
    "display": "standalone", "background_color": "#0a1730", "theme_color": "#0a1730",
    "icons": [{"src": f"ikon-{n}.png", "sizes": f"{n}x{n}", "type": "image/png", "purpose": p}
              for n in (192, 512) for p in ("any", "maskable")]}, indent=1))

files = sorted(p for p in OUT.rglob("*") if p.is_file() and p.name != ".nojekyll" and "LICENSE" not in p.name)
tpl = (SRC / "pwa/sw.js").read_text()
h = hashlib.sha256(tpl.encode())
for p in files:
    h.update(str(p.relative_to(OUT)).encode() + p.read_bytes())
names = ["./"] + [str(p.relative_to(OUT)) for p in files if p.name != "index.html"]
(OUT / "sw.js").write_text(tpl.replace("__VERSI__", h.hexdigest()[:12]).replace("__FAIL__", json.dumps(names)))
print(f"docs/ siap: {len(names)} fail, versi {h.hexdigest()[:12]}")
