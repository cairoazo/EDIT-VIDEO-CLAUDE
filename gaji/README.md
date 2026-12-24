# Gaji Masuk, Duit Lesap! (30s, 1080x1920, 24fps)

Animasi 3D Blender (`bpy`, Cycles CPU) + suara Chatterbox Multilingual (ms) + muzik FluidSynth.
Skrip bekerja dalam `/tmp/gaji` (salin semua fail ke situ; buat folder `tex font fr stl vo`).

1. `tex.py` grafik telefon/kad, `geo.py` model watak -> `meshes.npz`
2. `tts.py`, `tts2.py`, `laugh.py` suara; `HA=ha_1,1.36,1.99 voice.py` trek suara + lip-sync
3. `music.py`, `mix.py`, kemudian `ffmpeg -i mix_raw.wav -af loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000 mix.wav`
4. `anim.py r 0 720 1` render 720x1280, `comp.py out.mp4` naik taraf ke 1080x1920 + teks penutup
