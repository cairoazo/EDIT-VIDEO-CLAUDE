# ATLANTIS: THE LOST CIVILIZATION

A 117-second documentary film, 3840×2160 at 24 fps, narrated in Bahasa Melayu. Every picture is rendered from code (Three.js, WebGL2, GLSL). No Blender, stock footage, image generator or third-party 3D models.

> Atlantis is a legend told by Plato. Its existence is not established. The film labels what is text, evidence and imagination.

## Finished film
- [4K UHD, HEVC 10-bit, 93 MB](../final/ATLANTIS_4K_UHD.mp4)
- [1080p, H.264, 76 MB](../preview/ATLANTIS_1080p.mp4)
- [9:16 portrait, 1080×1920, H.264](../final/ATLANTIS_9x16.mp4)

The 583 MB high-bitrate master is too large for GitHub and is not in the repository.

## Documents
1. [Research](docs/01_RESEARCH.md)
2. [Timeline](docs/02_TIMELINE.md)
3. [Visual references](docs/03_VISUAL_REFERENCES.md)
4. [Visual concept](docs/04_VISUAL_CONCEPT.md)
5. [Storyboard and narration](docs/05_STORYBOARD.md)

## Code
| File | Role |
|---|---|
| `engine/src/geo.js`, `sdf.js`, `humans.js` | 3D assets: temples, ships, bridges, statues, people, divers, all procedural |
| `engine/src/world.js` | City, temple interior, ruins, terrain |
| `engine/src/shaders.js`, `engine.js` | Deferred PBR renderer: shadows, SSAO, reflections, water, caustics, volumetric light, particles, grade |
| `engine/src/shots.js` | 18 shots: camera paths, light, animation |
| `engine/titles.mjs`, `assemble.py` | Titles, source labels, edit, encode |
| `audio/mix.py` | Voice, score and effects mix |

## Render
```bash
cd engine && npm ci
```
```bash
OUT=. node render.js still 2a 4 1920 960
```
```bash
./queue.sh /path/chunks 1a 1b 2a 2b 3a 3b 4a 4b 5a 5b 6a 6b 6c 7a 7b 8a 8b 8c
```
```bash
node titles.mjs /path/titles && python3 ../audio/mix.py /path/mix.wav && python3 assemble.py /path/chunks /path/titles /path/mix.wav /path/out
```

### Portrait 9:16
Seven wide shots (1a 2a 5a 6a 6b 8a 8c) are re-rendered with their own cameras (`engine/src/vertical.js`); the other eleven are reframed from the 4K renders, following the subject.
```bash
VERT=1 OW=1080 IW=810 ./queue.sh /path/chunks_v 1a 2a 5a 6a 6b 8a 8c
```
```bash
VERT=1 node titles.mjs /path/titles_v && WIDE=/path/chunks python3 assemble.py /path/chunks_v /path/titles_v /path/mix.wav /path/out_v
```

## Technical notes
- **Resolution:** output is 3840×2160. Each frame is shaded at 1920×1080 with sub-pixel jitter and rebuilt to 4K over successive frames, similar to upscaling in game engines. It is not brute-force native 4K shading.
- **Hardware:** rendered on a 4-core CPU without a GPU.
- **Audio:** AI narration (ElevenLabs), AI-generated score and effects. Target −14 LUFS.
- **Coastlines** in the closing shot: Natural Earth via `world-atlas`.
- **Fonts:** Cinzel and Cormorant Garamond (SIL OFL).
