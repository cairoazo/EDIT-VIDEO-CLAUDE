# Pulanglah Hati — Atmosfera Mimpi (Lirik Video 16:9)

Kanvas 1920x1080, 206s (ikut panjang lagu). Audio: `assets/song.wav` (lagu sebenar dari Suno). Gaya: **typography effects + tracking animation**.

## Sync lirik
Masa setiap baris diambil daripada transkrip Whisper (medium, bahasa `ms`, word timestamps) dan disenaraikan dalam
`START` dalam `tools/build.py`. Teks muncul 0.35s sebelum suara. Baris kedua muncul tepat ketika dinyanyikan,
kecuali bahagian rap laju (98–110s): di situ kedua-dua baris muncul serentak supaya sempat dibaca.
"Pulanglah" dalam korus akhir tidak dikesan Whisper, jadi masanya dianggar (122.2s, 133.4s).

## Struktur
| Masa | Bahagian |
|---|---|
| 0–8.5s | Cover album (dari frame 0, jadi thumbnail) → larut ke babak lelaki & masjid |
| 8.5–166s | 22 kad lirik (2 baris), lower-third, ikut vokal |
| 167.7–175s | "Dunia padam." / "Langit diam." — skrin malap |
| 175–187s | "Jalan pulang tak hilang — aku yang terlalu jauh pergi." — cahaya masjid kembali |
| 187.5–206s | End card PULANGLAH HATI · ATMOSFERA MIMPI (outro muzik), fade ke hitam |

## Animasi tipografi
- **Tracking in**: huruf bermula renggang (+0.55em) & kabur, mampat ke posisi (expo.out, 2.2s).
- **Tracking drift**: semasa baris dipaparkan, huruf merenggang perlahan (+0.05em) — rasa sinematik.
- **Tracking out**: huruf merenggang (+0.32em) sambil kabur & hilang.
- Baris **bold** (korus/klimaks) → Cinzel emas, setiap huruf muncul dari tengah (scale + blur stagger).
- Tracking dibuat dengan `x` setiap huruf (bukan `letter-spacing`) supaya licin tanpa sekat-sekat.
- Latar: push-in perlahan, cahaya matahari bernafas, habuk cahaya terapung.

## Fail
- `tools/build.py` — lirik & masa (ubah di sini) → jana `index.html`
- `tools/template.html`, `tools/timeline.js` — rupa & animasi

## Ubah & render semula
```
python3 tools/build.py && npx hyperframes check && npx hyperframes render -q delivery -o ../final/PULANGLAH_HATI_LIRIK_1080p.mp4
```
