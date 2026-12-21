# Edit Notes — Blender Skills reel (preview draft)

Sumber: 46.6s, 576x1024 → Preview: **42.3s**, kanvas 1080x1920 (HyperFrames).
Status: **FINAL dirender** — `final/FINAL_1080p.mp4` (1080x1920, 42.3s, kualiti delivery). Preview: `preview/PREVIEW_draft_540p.mp4`.

## Transcript (asal)
| Masa | Ayat |
|---|---|
| 0.00 | Sekarang, Claude boleh buat animasi 3D untuk video viral korang. |
| 3.94 | Korang taip je apa yang korang nak. |
| 6.00 | Free ke? Tak semua. Tunggu hujung. |
| 8.78 | Nama dia Blender Skills. |
| 10.68 | 94 skill, free open source. |
| 13.36 | Claude terus jadi artist 3D peribadi korang. |
| 16.28 | Mula-mula, download Blender, pasang add-on yang sambung dia dengan Claude. |
| 20.46 | Lepas tu, taip je. |
| 21.76 | Contoh, kereta sport untuk game lumba. |
| 24.36 | Skill director ambil alih. |
| 26.00 | Rancang kerja, bina kereta, masukkan driver, siap dengan render. |
| 30.24 | Animasi macam ni, dulu kena upah orang. |
| 32.86 | Sekarang boleh buat sendiri. |
| 34.50 | Blender dengan skill ni memang free. |
| 36.72 | Tapi Claude Code kena plan Pro, $20 sebulan. |
| 40.34 | Comment Blender, saya DM link dengan cara setup. |

## Hook baru
Buka dengan **"Animasi macam ni, dulu kena upah orang."** (dashboard 60K+ views), terus potong ke
**"Sekarang, Claude boleh buat animasi 3D…"** → jadi kontras *DULU vs SEKARANG* dalam 3 saat pertama.
Ayat "Sekarang boleh buat sendiri" kekal di tengah selepas "siap dengan render".

## Potongan pause (14 pause > 0.36s dipendekkan ke ~0.22s)
Pause selepas "Free ke?" dan "Tak semua." dikekalkan sedikit panjang (~0.28s) untuk beat dramatik.
Brand card Quartz di hujung dipendekkan dari ~3.1s → 1.8s. Setiap potongan bertukar zoom 1.00/1.045 untuk sorok jump cut.

## Motion graphic & SFX (masa di preview)
| Masa | Apa |
|---|---|
| 0.00 | Slam zoom 1.18→1 + **BOOM**, tag merah "DULU · KENA UPAH ORANG" |
| 2.42 | Flash putih + **WHOOSH**, tag hijau "SEKARANG · CLAUDE BUAT" |
| 8.20 | "Free ke?": punch zoom + shake + **POP** |
| 9.68 | Tag "HARGA · jawapan di hujung video" (open loop) + click |
| 10.34 / 11.90 | Punch zoom + whoosh / pop (Blender Skills, 94 skill) |
| 17.2 / 21.2 / 24.8 | Whoosh pada STEP 1 / 2 / 3 |
| 26.4 / 27.6 / 28.8 | Click pada Rancang / Bina / Driver (sama dengan checkmark) |
| 30.28 / 32.9 | Punch zoom + **DING** ("buat sendiri", "memang free") |
| 36.04 | "$20 sebulan": flash bingkai merah + shake + **BOOM** |
| 37.30 | CTA: ring oren berdenyut pada kotak komen + anak panah melantun + pop |
| 40.51 | Flash ke brand card |
| sepanjang | Progress bar oren di atas (retention) |

SFX disintesis dengan ffmpeg (tiada lesen diperlukan) — boleh ditukar dengan SFX library sendiri.

## Render final (lepas approve)
```
cd project && npx hyperframes render -q delivery -o final.mp4
```

---

# Edit Notes — Reel "Gunung" (gaya neon hijau / hologram)

Sumber: 11.0s, 464x832 → **`final/GUNUNG_FINAL_1080p.mp4`** (1080x1920, 11.0s). Projek: `gunung/`.

## Transcript
| Masa | Ayat |
|---|---|
| 0.76 | Mungkin selama 26 tahun ini kau hidup, kau tak perasan yang kau tumpang |
(Selepas 4.9s hanya bunyi angin — tiada ucapan dikesan.)

## Pipeline
1. `gunung/fr/` ← frame 1080 lebar (ffmpeg). Matte orang: rembg `u2net_human_seg` → `gunung/matte/`.
2. `tools/gunung_plate.py` → latar jadi bilik gelap hijau (grid lantai perspektif, cahaya dari atas, vignette),
   orang kekal berwarna + rim glow hijau → `gunung/assets/plate.mp4` (dengan audio asal).
3. `gunung/index.html` (HyperFrames) → tajuk (italic serif + Anton besar), ikon hologram SVG, sari kata perkataan demi perkataan, SFX.

## Babak
| Masa | Apa |
|---|---|
| 0.76 / 1.70 | "mungkin *selama*" → **26 TAHUN** (kiraan 0→26) + jam pasir hologram, boom + flash |
| 2.84 / 2.94 | "ini kau" → **HIDUP** + jantung & garis ECG |
| 3.32 / 3.50 | "kau *tak*" → **PERASAN** (dicoret) + mata berkelip, ding |
| 4.12 / 4.38 | "yang *kau*" → **TUMPANG**, kekal semasa orang berjalan ke kamera |
| 7.30 | Orang penuhi skrin = wipe semula jadi → flash + glob hologram berpusing + pin |
| 8.85 | "jangan lupa" **FOLLOW** + kad (+) atas cincin bertingkat |

## Render semula
```
python3 tools/gunung_plate.py 0 1        # jika ubah gaya latar, kemudian encode semula plate.mp4
cd gunung && npx hyperframes render -q delivery -o ../final/GUNUNG_FINAL_1080p.mp4
```
