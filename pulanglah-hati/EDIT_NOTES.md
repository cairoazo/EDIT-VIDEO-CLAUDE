# Pulanglah Hati — Atmosfera Mimpi (Lirik Video 16:9)

Kanvas 1920x1080, 171.9s. Gaya: **typography effects + tracking animation**.

## Struktur
| Masa | Bahagian |
|---|---|
| 0–7s | Cover album (dari frame 0, jadi thumbnail) → larut ke babak lelaki & masjid |
| 8–148s | 22 kad lirik (2 baris), lower-third |
| 148–156s | "Dunia padam." / "Langit diam." — skrin malap |
| 156–165s | "Jalan pulang tak hilang — aku yang terlalu jauh pergi." — cahaya masjid kembali |
| 165–172s | End card PULANGLAH HATI · ATMOSFERA MIMPI, fade ke hitam |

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
- `tools/music.py` — muzik ambien **sementara** (sintesis). Tukar `assets/music.wav` dengan lagu sebenar.

## Sync dengan lagu sebenar
Bila ada audio lagu, ubah masa setiap kad dalam `tools/build.py` (atau transkrip lagu dan ikut masa vokal), kemudian:
```
python3 tools/build.py && npx hyperframes check && npx hyperframes render -q delivery -o ../final/PULANGLAH_HATI_LIRIK_1080p.mp4
```
