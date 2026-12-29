# Macam Mana Merdeka 118 Dibangun?
Video 85 s, 9:16, dirender sepenuhnya dengan Three.js + GLSL (tanpa Blender atau penjana video AI).

    npm install && pip install numpy scipy      # perlu juga Playwright + Chromium dan FFmpeg
    python3 audio/make_audio.py                 # audio/mix.wav dan audio/subs.json
    node render.js --frames 0 2550 --out frames/v1080   # boleh disambung; bingkai siap dilangkau
    python3 qa.py frames/v1080                  # bingkai hilang, lompatan cahaya, kelipan
    sh encode.sh frames/v1080 output/final.mp4 18

Versi 16:9: tambah `--w 1920 --h 1080`. Dokumen: `docs/research.md`, `docs/storyboard.md`, `docs/credits.md`, `docs/references.md`.
