# Edit Notes — GPT‑6.3 Astra explainer (Apple keynote style, Three.js)

Kanvas 1080x1920 (phone), 30fps, **47s**. HyperFrames + Three.js r160 (WebGL, deterministic: semua animasi 3D ialah fungsi masa `t`).
Render: `final/ASTRA_FINAL_1080p.mp4`.

## Fakta (sumber: CNBC, MacRumors, Fortune, OpenAI — 11 Dis 2026)
- Flagship baharu untuk ChatGPT, Codex & API (`gpt-6.3-astra`)
- Coding, visual design, kerja profesional; #1 Terminal‑Bench 4.1 (dakwaan OpenAI), #1/31 di Vals Index
- Faham gerakan & bunyi secara terus buat kali pertama
- Persistent mode: kerja sampai 24 jam dalam API
- 3x had guna untuk Plus/Pro/Business berbanding 6.2; API $8 input / $40 output per 1J token (sama)
- Penilaian OpenAI: Critical (siber), High (bio, kimia, self‑improvement)

## Konsep visual
"Astra" = bintang. Satu sistem bintang 3D: teras bintang (shader noise + corona iridescent + anamorphic streak),
cakera debu, starfield, dan 4 planet = 4 ciri:
1. Coding — kubus 4x4x4 yang meletup & dibina semula (sweep diagonal)
2. Design — torus knot iridescent (pulse pada setiap slam perkataan)
3. Audio & video — orb + ring visualizer 72 bar
4. Persistent mode — 24 tick jam menyala ikut kaunter 00→24, arka progres + bulan kecil

## Timeline
| Masa | Babak | Kamera | Tipografi kinetik |
|---|---|---|---|
| 0–2.6 | Cold open | jauh, titik cahaya berdenyut | "Satu. / Bintang. / Baharu." slam + scatter |
| 2.6–5 | Pencucuhan bintang | **orbit zoom‑in** 150→26 | flash putih, tarikh fade |
| 5–9.5 | Tajuk | orbit perlahan | "Astra" huruf flip 3D + rapat |
| 9.5–13 | Apa yang baharu? | tarik ke belakang, orbit dilukis | flip 3D perkataan, chip |
| 13–18.5 | 01 Coding | orbit‑zoom ke planet 1 | mask reveal, typewriter, kad #1 |
| 18.5–23.5 | 02 Design | orbit‑zoom ke planet 2 | slam Design./Slide./Laporan. |
| 23.5–28.5 | 03 Audio & video | orbit‑zoom ke planet 3 | line mask, gradient sweep, waveform |
| 28.5–33.4 | 04 Persistent | orbit laju sekeliling planet 4 | kaunter 00→24 jam |
| 33.4–39 | 3× & harga | pandangan atas + punch | slam 3×, $8 / $40 |
| 39–42 | Keselamatan | limb bintang dekat | Siber: Critical. |
| 42–47 | Outro | tarik jauh, orbit lebar | tajuk semula, chip pelan, fade hitam |

## Audio
`assets/audio/soundtrack.wav` disintesis oleh `tools/astra_audio.py` (pad, arpeggio, kick, whoosh, boom, tick kaunter) —
tiada lesen diperlukan. Tukar masa hit dalam skrip kalau timeline berubah.

## Render semula
```
cd astra && npx hyperframes render -q delivery -o ../final/ASTRA_FINAL_1080p.mp4
```
