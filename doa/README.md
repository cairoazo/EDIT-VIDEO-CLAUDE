# Kembali Kepadamu — contoh lyric video 9:16 (watak 3D blok)

Output: `final/YA_RABB_contoh_9x16.mp4` (1080x1920, 30fps, 70s)

Struktur: Hook "Ugh" (3:12 AM) → Intro → Pre-chorus → Chorus (cahaya dari langit, tadah tangan) → Outro.
Verse 1, Verse 2, Rap, Bridge dan Final Chorus belum dimasukkan dalam contoh ini; tambah baris dalam `timeline.js`.

- `timeline.js` — lirik + masa (1 baris = 1 bar @ 70 BPM). Tukar bila dah ada lagu sebenar.
- `index.html` — scene three.js (watak, kamera, cahaya, kapsyen). `window.seek(t)` render masa t.
- `music.py` — muzik latar sintesis (guide track sahaja, tiada vokal).

```bash
cd doa
python3 music.py
PW=$(npm root -g)/playwright node render.mjs            # render penuh → out/video_noaudio.mp4
PW=$(npm root -g)/playwright node render.mjs --snap 5,33 # snapshot ke snaps/
ffmpeg -i out/video_noaudio.mp4 -i out/music.wav -c:v copy -c:a aac -shortest ../final/KEMBALI_KEPADAMU_contoh_9x16.mp4
```
