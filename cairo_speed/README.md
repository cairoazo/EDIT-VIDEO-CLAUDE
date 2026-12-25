# CAIRO SPEED — 15s anime reel (1920x1080, 24fps)
Sumber: `board.webp` (storyboard 15 shot). Hasil: `final/CAIRO_SPEED_FINAL_1080p.mp4`.

1. `up.py` potong + upscale panel (Real-ESRGAN anime)
2. `prompts.py`, `enc.py`, `gen.py` image-to-video (LTX-Video 2B 0.9.8 distilled, CPU)
3. `ups.py` upscale frame; `proc.py` shot 10 & 11 (butang start, jarum RPM)
4. `vo.py` (Kokoro TTS), `audio.py` muzik + SFX + enjin disintesis -> `mix.wav`
5. `SEL="2=2 4=3 7=3 9=2 12=2" python comp.py v.mp4`, kemudian mux dengan `mix.wav`

Seed terpilih: shot 2,9,12 = seed 2; shot 4,7 = seed 3; selebihnya seed 1 (seed 1 guna prompt yang sama).
Model dimuat turun ke `dl/` (tidak disertakan).
