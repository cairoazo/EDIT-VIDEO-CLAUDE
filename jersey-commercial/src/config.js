// ─────────────────────────────────────────────────────────────
//  SNOVAX — BEYOND THE LIMITS · project configuration
//  Everything you are expected to change lives in this file.
// ─────────────────────────────────────────────────────────────

export const FILM = {
  title: 'BEYOND THE LIMITS',
  brand: 'SNOVAX',
  tagline: 'MADE FOR PERFORMANCE',
  width: 1080,
  height: 1920,
  fps: 30,
  duration: 30,
};

// The six chapters of the storyboard (seconds).
export const SCENES = [
  { id: 1, key: 'journey', name: 'The Journey', start: 0, end: 4 },
  { id: 2, key: 'details', name: 'The Details', start: 4, end: 8 },
  { id: 3, key: 'preparation', name: 'The Preparation', start: 8, end: 13 },
  { id: 4, key: 'challenge', name: 'The Challenge', start: 13, end: 20 },
  { id: 5, key: 'victory', name: 'The Victory', start: 20, end: 25 },
  { id: 6, key: 'reveal', name: 'The Brand Reveal', start: 25, end: 30 },
];

// ── Jersey assets ────────────────────────────────────────────
// The placeholder jersey is built from the two flat product shots below:
// a pillow-shaped front shell and back shell, cut to the outline polygons
// (pixel coordinates inside the texture image) and lit as fabric.
//
// To use a real 3D jersey instead, set modelUrl to a .glb/.gltf file in
// assets/models/. It is centred, scaled to `modelHeight` metres and used in
// the studio reveal (scene 6) and the floating product shots.
export const JERSEY = {
  modelUrl: null, // e.g. 'assets/models/jersey.glb'
  modelHeight: 0.98, // metres, collar to hem
  modelRotationY: 0, // radians, if your model does not face +Z
  applyTexturesToModel: false, // true: replace the GLB's own materials with the textures below

  frontTexture: 'assets/textures/jersey-front.jpg',
  backTexture: 'assets/textures/jersey-back.jpg',
  textureSize: [610, 775], // px of the two images above
  pixelToMetre: 0.00128, // 610 px wide → 0.78 m including sleeves

  // Silhouettes traced on the supplied product shots (x, y in px, y down).
  frontOutline: [
    [223, 16], [175, 35], [115, 58], [65, 80], [43, 130], [27, 200], [15, 270], [11, 312],
    [65, 322], [123, 332], [127, 420], [127, 560], [127, 660], [125, 730], [140, 755], [225, 764],
    [305, 768], [395, 764], [473, 755], [488, 730], [488, 560], [487, 420], [487, 332], [545, 320],
    [601, 302], [593, 250], [583, 200], [567, 130], [555, 98], [525, 75], [475, 58], [430, 38],
    [387, 18], [355, 12], [305, 10], [255, 12],
  ],
  backOutline: [
    [217, 14], [175, 32], [125, 55], [93, 75], [55, 115], [37, 180], [21, 250], [8, 306],
    [60, 322], [117, 336], [125, 420], [125, 660], [125, 730], [140, 758], [225, 765], [305, 768],
    [395, 764], [479, 756], [487, 730], [487, 420], [488, 336], [545, 322], [601, 306], [591, 260],
    [579, 208], [563, 160], [550, 116], [525, 90], [503, 74], [455, 52], [415, 32], [383, 16],
    [345, 10], [305, 9], [255, 10],
  ],
  // Regions of the front image used on the athletes' sleeves [x, y, w, h]
  sleeveRight: [11, 80, 114, 252], // wearer's right sleeve (viewer's left)
  sleeveLeft: [487, 80, 114, 252],
};

// ── Sound design ─────────────────────────────────────────────
// The soundtrack is synthesised in the browser (no copyrighted music).
// To use your own audio, put the file in assets/audio/, set `use: true`.
// `replaces` mutes the procedural layer(s) for that cue.
export const AUDIO = {
  volume: 0.85,
  cues: [
    { at: 0, label: 'Atmospheric wind + deep drone', file: 'assets/audio/01_wind_drone.mp3', use: false, gain: 1, replaces: ['atmos'] },
    { at: 4, label: 'Fabric movement + texture', file: 'assets/audio/02_fabric.mp3', use: false, gain: 1, replaces: ['fabric'] },
    { at: 8, label: 'Low cinematic percussion', file: 'assets/audio/03_percussion.mp3', use: false, gain: 1, replaces: ['perc'] },
    { at: 13, label: 'Rhythmic build-up', file: 'assets/audio/04_build.mp3', use: false, gain: 1, replaces: ['build'] },
    { at: 20, label: 'Orchestral impact + climax', file: 'assets/audio/05_climax.mp3', use: false, gain: 1, replaces: ['climax'] },
    { at: 25, label: 'Deep bass impact + brand reveal', file: 'assets/audio/06_brand.mp3', use: false, gain: 1, replaces: ['brand'] },
  ],
  // A full 30-second licensed track can replace every procedural layer:
  music: { file: 'assets/audio/music.mp3', use: false, gain: 1, at: 0 },
};

export const RENDER = {
  maxPixelRatio: 2,
  minScale: 0.45, // adaptive resolution floor
  targetFrameMs: 22,
};
