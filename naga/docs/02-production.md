# Misteri Naga Tasik Chini: production book

120 s · 3840×2160 · 24 fps · 16:9 · Bahasa Melayu narration · BM and English subtitles

![Scenes](img/storyboard.jpg)

## 1. Environmental references

The seven supplied images set the look. No third-party photograph appears in the film.

| Reference | Used for |
|---|---|
| Aerial of Tasik Chini: islands, linked basins, sunbeams | Scenes 1 and 8: lake layout, low backlight, cloud shafts |
| Misty teal lake, overhanging tree, palms | Scene 2 framing and palette; Scene 6 shoreline |
| Floating wooden house and paddler | Stilt houses and dugout boats |
| Emerald naga in a jungle river, crest and golden eyes | Naga colour, eyes, crest |
| Bronze dragon, whiskers, water pouring from the mouth | Horns, whiskers, bronze accents, falling water in Scene 4 |
| Underwater ruins with arch and columns | Scene 5 |
| Backlit underwater naga, mane, glowing eyes | Scenes 3 and 5 |

**Grade.** Deep forest green and muted turquoise in the shadows, moonlight blue at night, bronze reserved for firelight, lamps and scale highlights.

## 2. Naga design

One model is used in every scene, so scale pattern, colour and proportions never change.

| Part | Design |
|---|---|
| Body | 96 m, 4.5 m at its widest, no legs: a serpent-naga, not a four-legged dragon |
| Head | Long crocodilian skull, plated scales, separate jaw, two ringed horns |
| Eyes | Amber, vertical pupil, working eyelids, self-lit |
| Mane and spines | Layered blades behind the jaw; one main dorsal row and two lateral rows |
| Whiskers | Two long pairs and ten chin strands, trailing with movement |
| Colour | Black and dark emerald base, turquoise mane, clustered bronze scales |
| Bioluminescence | Faint teal patches along the flank |

## 3. Storyboard

| # | Time | Picture | Camera | Label on screen |
|---|---|---|---|---|
| 1 | 0:00–0:17 | Dawn over linked basins and islands; main title | Descending drone, 300 m to 50 m | Fakta |
| 2 | 0:17–0:34 | Old lakeside settlement; coils rise far off in mist | Slow dolly past a foreground tree | Cerita lisan Orang Asli Jakun |
| 3 | 0:34–0:49 | Drowned trees and light shafts; the body passes, never whole | Sinks from surface to 13 m | Dakwaan 1959, tidak disahkan |
| 4 | 0:49–1:05 | Ripples, breach, eyes open, roar under the moon | Wide, close-up, push-in | Visual rekaan |
| 5 | 1:05–1:21 | Sunken city; the naga comes through the gate | Tracking forward | Interpretasi artistik, bukan penemuan arkeologi |
| 6 | 1:21–1:33 | Boats and houses at dusk; elders and children at a fire | Gentle drift | Rekonstruksi visual |
| 7 | 1:33–1:46 | Lantern boat; shadow passes beneath; one coil turns over | Eye level, overhead, eye level | Dramatisasi |
| 8 | 1:46–2:00 | Rising aerial, silhouette below, cut to black, closing question | Rise and tilt down | – |

**Scene 6** shows only everyday activity: paddling, sitting, talking. No ceremony, costume or belief was invented.

## 4. Narration

Voice: ElevenLabs "Shahrul – Resonant Documentary Narrator". A speech-to-text pass matched the script.

1. Di pedalaman Pahang... terbentang sebuah tasik yang dikelilingi hutan hujan tropika. Dua belas perairan yang saling bersambung... yang digelar penduduk asalnya sebagai laut. Inilah... Tasik Chini.
2. Menurut cerita lisan Orang Asli Jakun, tasik ini lahir apabila sebatang tongkat dicabut dari bumi... lalu air memancut tanpa henti. Dan di dalamnya, bersemayam seekor naga. Namanya... Seri Gumum.
3. Tiada bukti saintifik bahawa makhluk itu wujud. Namun, pada tahun 1959, seorang jurutera British dikatakan pernah melihat sesuatu... di permukaan tasik ini.
4. Dalam bayangan legenda... beginilah ia bangkit.
5. Ada pula kisah tentang sebuah kota purba yang tenggelam di dasar tasik. Penjelajah pernah mencarinya... namun kewujudannya tidak pernah dibuktikan. Apa yang anda lihat ini... hanyalah imaginasi.
6. Bagi masyarakat Jakun, tasik ini bukan sekadar legenda. Ia sumber air... sumber rezeki... dan ingatan yang diwariskan dari mulut ke mulut.
7. Dan apabila malam turun... kabus menutup permukaan. Tasik menjadi sunyi. Terlalu sunyi.
8. Adakah Naga Seri Gumum sekadar legenda... atau ada sesuatu yang masih bersembunyi... di dasar tasik ini?

**Mix** (`tools/mix.py`). Orchestral and gamelan score ducked under the voice; jungle, water and underwater beds; splash, breathing and roar effects. −15 LUFS, −1.2 dBTP. No whispered vocals.

## 5. Pipeline: code only, no Blender

```
tools/bake_*.py   sculpt the head, bake textures; pose and dress the villagers  -> assets/
src/naga.js       spline-driven body, jaw, eyelids, spines, whiskers
src/forest.js     branching trees baked to multi-angle impostors, up to ~99,000 per shot
src/world.js      terrain, water, houses, boats, people, spray
src/under.js      lake bed, ruins, weeds, fish, drifting particles
src/pipe.js       shadows, reflections, PBR + HDR, volumetric fog and light shafts, bloom, grade
src/scenes.js     the eight scenes: light, cameras, performance
src/titles.js     labels and titles
tools/render.mjs  headless Chromium (WebGL2) -> ffmpeg
```

**How 4K is made.** Each frame adds four 1920×1080 passes, each shifted by a fraction of a pixel and a moment in time, into a 3840×2160 buffer. That gives motion blur, anti-aliasing and more detail than plain upscaling, though less than native 4K with many samples. The machine has no GPU, so rendering runs on the CPU.

### Rebuild

```bash
tools/final.sh out
```
```bash
python3 tools/mix.py audio mix.wav
```
```bash
tools/assemble.sh out mix.wav final
```

`tools/final.sh` resumes where it stopped. Single frames: `node tools/render.mjs --stills 1410,1500 --size 960x540 --n 3 --o look`.

## 6. Vertical edition: "Naga Seri Gumum" (9:16)

Same script and score, with the closing line re-recorded to say "Naga Seri Gumum".

- **Frame.** 2160×3840. Every scene has its own vertical lens and aim (`PF` in `src/scenes.js`). Two fireside portraits replace the last four seconds of the wide shot in scene 6.
- **Villagers.** Anatomical MakeHuman bodies with Asian features, eight characters from child to elder, each in two poses that blend over time (`tools/bake_villagers.py`). Skin, eyes, hair, cotton and checked sarong each have their own shading. Clothing is plain everyday wear, not a claim about Jakun dress.
- **Trees.** Leaf sprays are drawn as fine twigs with a few hundred small leaves, replacing large single leaves. The tree pictures used at distance are 43% sharper on each side, and tall trunks are paler, as in dipterocarp forest.
- **Subtitles.** Malay, burned in, from the same cue table as the SRT (`tools/srt.py`), placed above the area that phone apps cover with buttons.

```bash
SIZE=1080x1920 OUT=2160x3840 tools/final.sh out916
```
```bash
NAME=naga-seri-gumum-9x16 LW=1080 TITLE="Naga Seri Gumum" tools/assemble.sh out916 mix.wav final
```

The 16:9 edition in `final/` was rendered before these changes and keeps the earlier figures, trees and title.

## 7. Credits and licences

Villager bodies, skins and hair: MakeHuman system assets (CC0), exported in fixed poses · three.js and ez-tree (MIT) · Cinzel and Montserrat (SIL OFL) · voice, music and effects generated with ElevenLabs under the account holder's plan · everything else written for this project.
