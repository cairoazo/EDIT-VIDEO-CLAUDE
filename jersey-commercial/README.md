# SNOVAX — BEYOND THE LIMITS

A 30-second vertical (9:16, 1080×1920, 30 fps) cinematic jersey commercial for **SNOVAX Apparel**, built as a
real-time film with **Three.js** (WebGL 2), a **GSAP** master timeline, HTML/CSS kinetic typography and a
procedurally synthesised soundtrack. It plays in the browser and renders to MP4 frame-accurately.

Tagline: **MADE FOR PERFORMANCE**

```
jersey-commercial/
├── index.html            player page (stage + controls)
├── style.css             layout, kinetic-type styles
├── main.js               boot, render loop, adaptive resolution, player controls
├── src/
│   ├── config.js         ← everything you are expected to edit (scenes, jersey assets, audio cues)
│   ├── director.js       shot list, camera rigs, transitions, typography timing (GSAP master timeline)
│   ├── compositor.js     post: rack-focus DOF, 2-shot transitions, motion blur, bloom, sun rays, grade, grain
│   ├── world.js          mountain world: sky, ranges, cloud sea, forest, trail, summit, fog, dust, lights
│   ├── terrain.js        analytic height field shared by terrain, trail, feet and cameras
│   ├── macro.js          scene 2 fabric macro (displaced knit, ribbed collar, stitches)
│   ├── studio.js         scene 6 product stage (spot + haze beam, rims, glossy floor, logo glow)
│   ├── jersey.js         placeholder jersey built from your product shots + GLB loader
│   ├── athlete.js        procedural athlete rig (walk / dress IK / victory)
│   ├── typography.js     DOM builder for title cards (lines → words → chars)
│   ├── textures.js       procedural textures (knit maps, noise, sprites, torso wrap)
│   ├── audio.js          offline-rendered sound design + external cue mixing + WAV encoder
│   └── noise.js          seeded random + gradient / ridged noise
├── assets/
│   ├── textures/         jersey-front.jpg, jersey-back.jpg (cut from the supplied mockups)
│   ├── images/           snovax-mark.png, snovax-wordmark.png (keyed from the supplied mockups)
│   ├── models/           put jersey.glb here (optional)
│   ├── audio/            put licensed audio here (optional)
│   ├── fonts/            Anton, Barlow Condensed (OFL)
│   └── vendor/           three r169, GSAP 3.12.5 (local copies, so it runs offline)
└── tools/render.mjs      headless renderer → MP4 (H.264 + AAC) or PNG stills
```

---

## 1 · Storyboard

| # | Scene | Time | Picture | Type on screen |
|---|---|---|---|---|
| 01 | **The Journey** | 00:00–00:04 | Drone push-in over a sea of cloud at sunrise. The summit ridge cuts diagonally through layered ranges, cirrus catches the light, sun just off frame left, dust drifting past the lens. Fades in from black. | THE JOURNEY / BEGINS |
| 02 | **The Details** | 00:04–00:08 | Extreme macro of the jersey: perforated athletic knit in raking light, the ribbed red collar and its double cover-stitch, then a pull-back over the printed fabric. | ENGINEERED / FOR PERFORMANCE |
| 03 | **The Preparation** | 00:08–00:13 | Dawn at the trailhead. The athlete pulls the jersey down (handheld), rack focus onto the MOUNT TAHAN M2K chest badge, a sleeve-patch detail, then the athlete turns and steps off: we see the route-map back print. | EVERY DETAIL / MATTERS |
| 04 | **The Challenge** | 00:13–00:20 | Match cut to the same back framing, now on the ridge with the crew ahead. Tracking from behind → diagonal three-quarter wide of the line of hikers above the cloud sea → side tracking close on the jersey in motion, accelerating into a white flash. | PUSH BEYOND / YOUR LIMITS (+ outline crawl BEYOND THE LIMITS) |
| 05 | **The Victory** | 00:20–00:25 | Summit. Slow 180° orbit: front-lit hero raises both arms; the camera comes round behind into the sunrise, sun rays and fog below. | BUILT FOR / EVERY JOURNEY |
| 06 | **The Brand Reveal** | 00:25–00:30 | Black stage, top spot with a haze beam, cool and red rims, glossy floor reflection. The jersey turns a full revolution and settles facing camera; the SNOVAX mark glows on the back wall and wipes in with a light sweep. | (S mark) SNOVAX APPAREL / MADE FOR PERFORMANCE. |

## 2 · Shot list

| Shot | In → Out | Lens (vertical FOV) | Camera | DOF / focus | Notes |
|---|---|---|---|---|---|
| 1A aerial | 0.00 → 4.00 | 42°→38° | Drone dolly-in beside the summit ridge, 1480 m → 1170 m, slow roll-out | deep | fade-in from black 0–1.6 s; whip-pan right 3.62–4.00 |
| 2A macro-knit | 4.00 → 5.60 | 34° | Macro slide across the knit, 5 cm off the surface | rack 3 cm → 6 cm | arrives from the whip with motion blur |
| 2B macro-seam | 5.60 → 6.80 | 30° | Tracks along the collar seam | focus pulls onto the stitches | |
| 2C macro-print | 6.80 → 8.25 | 32° | Pull-back 7 cm → 20 cm with a slight arc | rack onto the print | exits with a fast vertical move |
| 3A dress | 7.75 → 9.70 | 34° | Handheld front ¾, 2.2 m, settles from above | athlete sharp, crew in bokeh | jersey pulled from chest to hips (IK hands) |
| 3B logo | 9.70 → 11.30 | 30° | Dolly-in 0.78 m → 0.6 m on the chest badge | rack focus background → badge | |
| 3C sleeve | 11.30 → 12.20 | 30° | Short orbit on the shoulder/sleeve patch | shallow | |
| 3D turn | 12.20 → 13.00 | 36° | Behind the athlete, 1.9 m, 1.42 m high | medium | athlete steps off → **match cut** |
| 4A track | 13.00 → 15.80 | 36° | Tracking from behind, walking bob + shake, drifts to 3 m | on hero | crew of three ahead |
| 4B diagonal | 15.20 → 18.30 | 30° | Low ¾-front, slow lateral dolly | on the group | in by **directional mask reveal** |
| 4C side | 17.75 → 20.00 | 30° | Side tracking at walking speed, push-in at the end | on the jersey | in by **crossfade**; out by **flash frame** |
| 5 summit | 20.00 → 25.35 | 44°→36° | 180° orbit, radius 4.8 → 3.7 m, rising | on hero | arms up 21.0–21.9 |
| 6 studio | 24.55 → 30.00 | 32°→34° | Dolly-out 1.9 m → 3.7 m, rising | on jersey | in by **crossfade**; logo reveal 27.1; fade to black 29.45 |

## 3 · Animation timeline (seconds)

| t | Picture | Type | Sound |
|---|---|---|---|
| 0.00 | fade-in from black, exposure 0.55 → 1 | | wind + deep drone |
| 1.05 | | THE JOURNEY: chars rise, tracking 0.32em → 0.02em | |
| 1.35 / 1.90 | | BEGINS / red bar | |
| 3.30 | | title blurs up and out | |
| 3.62 | **whip-pan** right + horizontal motion blur | | whoosh |
| 4.00 | cut to macro, blur decays | | fabric rustles (4.05, 4.7, 5.55, 6.2, 6.85, 7.4) |
| 4.50 / 4.75 | | ENGINEERED masked rise / FOR PERFORMANCE slides in | |
| 5.60 / 6.80 | cut to seam / cut to print | | |
| 7.35 | | card slides out right | |
| 7.75–8.25 | **motion-blur transition** (vertical blur + crossfade) | | reverse whoosh |
| 8.00 | dressing shot | | tom hit, low pad |
| 8.60 / 8.90 / 9.70 | | EVERY / DETAIL / MATTERS scale-impact | tom hits |
| 9.70 | cut to logo, rack focus | | tom |
| 11.30 / 12.20 | cut to sleeve / cut to back view | | toms |
| 12.50 | | card scales out | |
| 13.00 | **match cut** to the trail | | kick on every half beat (120 bpm) |
| 13.20 | | outline crawl BEYOND THE LIMITS slides for 6 s | |
| 13.60 / 14.00 | | PUSH slam / BEYOND slides in | |
| 15.20–15.80 | **directional mask reveal** to the diagonal | | whoosh, hats from 15.5 |
| 16.00 | | YOUR LIMITS slides in from the right | snares from 16.5 |
| 17.00 | | | riser starts |
| 17.75–18.30 | **smooth crossfade** to side tracking | | snare roll from 18.0 |
| 19.40–20.00 | push-in, exposure up, chromatic fringe | | riser peaks |
| 20.00 | **flash frame**, cut to summit | | orchestral impact, string pad |
| 21.00 | arms up | | |
| 21.60 / 21.90 | | BUILT FOR / EVERY JOURNEY chars + tracking | |
| 22.60 | | | chord change |
| 24.30 | | card out | reverse swell |
| 24.55–25.35 | **crossfade** summit → studio, dip in exposure | | |
| 25.00 | studio lights come up, jersey turns | | deep bass impact |
| 27.10 | **logo reveal**: S mark wipes in + light sweep, logo glow on the back wall | | shimmer |
| 27.60 | | SNOVAX APPAREL chars rise, tracking | |
| 28.15 / 28.25 | | red bar / MADE FOR PERFORMANCE. slides in | soft low hit |
| 29.45–30.00 | fade to black | | master fade, reverb tail |

### The eight transitions

1. **Cinematic fade-in** — `fx.fade` and `fx.exposure` (0–1.6 s).
2. **Whip-pan** — camera yaw +1.25 rad with `power3.in`, then 14-tap directional blur (3.62–4.36 s).
3. **Motion-blur transition** — both shots rendered, vertical blur peaks at the cut (7.75–8.32 s).
4. **Match cut** — the back view of 3D and the tracking shot of 4A share one camera offset relative to the athlete (13.0 s).
5. **Flash frame** — HDR white mixed into the composite for ~4 frames with chromatic fringe (19.93–20.2 s).
6. **Directional mask reveal** — feathered diagonal wipe between two live shots with a light-leak edge (15.2–15.8 s).
7. **Smooth crossfade** — 17.75–18.3 s and 24.55–25.35 s.
8. **Cinematic logo reveal** — clip-path wipe + light sweep on the mark, glow wall, staggered type (27.1–28.9 s).

---

## 4 · Run it locally

ES modules need a web server (opening the file directly will not work). From this folder:

```bash
python3 -m http.server 8080
```

Then open <http://localhost:8080/>. Any static server works (`npx serve`, VS Code Live Server…).

The film starts on its own, muted. Click **Tap for sound** (browsers only allow audio after a click).

Controls: **Space** play/pause · **R** replay · **M** mute · **F** fullscreen · **1–6** jump to a scene ·
**← / →** on the timeline step 1 s · scene chips + **Loop the selected scene** for previewing one chapter.

Developer mode: open `/?dev` and press **O** to fly a free OrbitControls camera around the current shot.

## 5 · Render the MP4

Requires Node 18+, Playwright and ffmpeg.

```bash
npm i -D playwright && npx playwright install chromium
```

```bash
node tools/render.mjs
```

Output: `renders/snovax-beyond-the-limits.mp4` (1080×1920, 30 fps, H.264 CRF 17 + AAC 256k) and the WAV soundtrack.
Useful options: `--from 13 --to 20` (a range), `--scale 0.5` (half-size draft), `--stills 2,10,22` (PNG frames).
Every frame is a pure function of time (seeded noise, no `Math.random`, GSAP seeked with `timeline.time(t)`), so
renders are repeatable and segments can be rendered in parallel and concatenated.

## 6 · Replace the placeholder jersey with your own assets

The placeholder is already made from your artwork: `assets/textures/jersey-front.jpg` and `jersey-back.jpg` are cut
from the two mockups, and `JERSEY.frontOutline / backOutline` in `src/config.js` trace their silhouettes. The shell is
inflated from that outline, lit as fabric (sheen + knit normal map) and moves with a wind shader.

**New flat artwork (same layout):** overwrite the two JPGs with front/back product shots, set
`JERSEY.textureSize` to their pixel size and re-trace the two outline polygons in those pixel coordinates (x, y, y
pointing down). Sleeves on the athletes come from `sleeveRight` / `sleeveLeft` rectangles in the front image; the
athletes' torsos use the column `x 127–488` of both images (`makeTorsoTexture` in `src/textures.js`).

**A real 3D jersey (GLB/GLTF):**

1. Export the jersey with its materials and textures embedded (`.glb`), Y-up, any scale.
2. Copy it to `assets/models/jersey.glb`.
3. In `src/config.js` set:
   ```js
   modelUrl: 'assets/models/jersey.glb',
   modelHeight: 0.98,          // collar to hem in metres; the model is centred and scaled to this
   modelRotationY: 0,          // e.g. Math.PI if your model faces −Z
   applyTexturesToModel: false // true to use the front texture instead of the model's materials
   ```
4. Reload. The model replaces the placeholder in the studio reveal (scene 6), including the floor reflection. If the
   file fails to load, the placeholder is kept and a warning is logged.

Texture maps for a GLB are best baked into the file (base colour, normal, roughness). If you keep them separate, put
them in `assets/textures/` and reference them from the GLTF with relative paths.

## 7 · Replace or add audio

The soundtrack is generated in the browser by `src/audio.js` — wind, drone, fabric, percussion, build-up, impacts and
pads, timed to the cues below. No copyrighted music is used. To use licensed files, drop them in `assets/audio/` and
flip `use: true` in `AUDIO.cues` (`src/config.js`); each cue mutes the procedural layer it replaces.

| Cue | File | Replaces |
|---|---|---|
| 00:00 wind + drone | `01_wind_drone.mp3` | atmos |
| 00:04 fabric | `02_fabric.mp3` | fabric |
| 00:08 percussion | `03_percussion.mp3` | perc |
| 00:13 build-up | `04_build.mp3` | build |
| 00:20 orchestral impact | `05_climax.mp3` | climax |
| 00:25 bass impact + reveal | `06_brand.mp3` | brand |
| full track | `music.mp3` | all |

Volume and mute are in the player; the default level is `AUDIO.volume`.

## 8 · Rendering & performance notes

- Render buffer is always 9:16; its size follows the stage × device pixel ratio (capped at 2 and at 1080×1920) and
  **adapts** between 45 % and 100 % to hold ~45 fps (`RENDER` in `config.js`).
- Two-shot rendering happens only inside transitions; otherwise one scene + three cheap full-screen passes.
- Bloom and sun rays run at quarter resolution; particles are a single `Points` draw per world; trees, shrubs and
  rocks are `InstancedMesh`.
- WebGL failure or a lost context shows a message with the static jersey shots instead of a blank stage.

## 9 · Credits

Jersey artwork, SNOVAX mark and wordmark: from the SNOVAX product mockups supplied for this project.
Fonts: Anton and Barlow Condensed (SIL Open Font License). Libraries: three.js (MIT), GSAP (GreenSock standard license).
