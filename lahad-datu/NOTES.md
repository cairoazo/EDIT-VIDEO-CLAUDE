# Lahad Datu 2013 — reel dokumentari 9:16

Hasil: `final/LAHAD_DATU_2013_FINAL_1080p.mp4` (1080x1920, 30fps).
Fakta: https://ms.wikipedia.org/wiki/Krisis_pencerobohan_Lahad_Datu_2013 (dibaca 22 Dis 2026).

- Tarikh serangan Semporna tidak disebut: artikel bercanggah (2 Mac / 3 Mac).
- "10 anggota gugur" = kiraan senarai nama dalam artikel (8 polis, 2 tentera).
- Gambar: ilustrasi AI (RealVisXL V5 Lightning), bukan foto sebenar. Peta: Natural Earth. Suara: Chatterbox Multilingual (MIT), suara terbina. Muzik/SFX: disintesis.

## Bina semula
1. `tools/gen_images.py`, `tools/fix_plates.py`, `tools/prep_images.py` → `assets/img`
2. `tools/gen_voice.py` (teks: `tools/script.json`, pilihan take: `tools/takes.json`)
3. `tools/build_audio.py` → `assets/timeline.json` + `audio/mix.m4a`
4. `node tools/render.cjs ../final/LAHAD_DATU_2013_FINAL_1080p.mp4`
