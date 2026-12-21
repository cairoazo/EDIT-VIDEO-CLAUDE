# SNOVAX APPAREL — Keynote Explainer (three.js)

Output: `final/SNOVAX_KEYNOTE_1080x1920.mp4` (1080x1920, 30fps, 36s, muzik + SFX).

## Babak
| Masa | Babak | Kesan |
|---|---|---|
| 0–4.2 | Intro "Memperkenalkan SNOVAX APPAREL" | huruf slam + blur, tracking APPAREL, zoom-through ke 3D + flash |
| 4.2–9.6 | "Jersi sublimation. Direka untuk menang." | **orbit zoom-in** dari atas (46 → 15 unit), rim light cyan/magenta menyala |
| 9.6–14.6 | "Tak pudar. Tak merekah. Tak luntur." | dolly macro ke fabrik (tekstur jaring), kinetic slam per huruf |
| 14.6–20.2 | "Warna anda. Design anda. Identiti pasukan." | turntable 360°, wipe 4 colorway + swatch aktif |
| 20.4–26.2 | Proses 01 Design → 02 Print → 03 Heat Press → 04 Jahit & QC | wireframe, print reveal, heat glow oren, progress bar |
| 26.4–30.2 | "Satu design. Semua saiz." | slot-machine XS → 5XL, jersi membesar |
| 30.4–36 | Lockup SNOVAX APPAREL + CTA WhatsApp 017-977 3440 | orbit pull-back, fade |

## Edit & render
- Semua animasi dalam `index.html` (three.js + GSAP, boleh seek). Preview: serve folder ni dan buka `index.html` (atau `?t=12.5` untuk satu frame).
- Render: `node tools/keynote_render.mjs video out.mp4 30` → `python3 tools/keynote_mix.py out.mp4 final/SNOVAX_KEYNOTE_1080x1920.mp4` (muzik + SFX).
- Stills: `OUT=dir node tools/keynote_render.mjs stills 5,10,15`
