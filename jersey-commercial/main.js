// SNOVAX — BEYOND THE LIMITS
// Boot, render loop, adaptive resolution and the player controls.
import * as THREE from 'three';
import { FILM, SCENES, RENDER, JERSEY } from './src/config.js';
import {
  makeKnitMaps, makeNoiseTexture, makeCloudSprite, makeDotSprite, makeTorsoTexture, makeCropTexture, loadImage,
} from './src/textures.js';
import { buildJerseyShell, loadJerseyModel } from './src/jersey.js';
import { MountainWorld } from './src/world.js';
import { MacroWorld } from './src/macro.js';
import { StudioWorld } from './src/studio.js';
import { Compositor } from './src/compositor.js';
import { Director } from './src/director.js';
import { Soundtrack, toWav } from './src/audio.js';

const qs = new URLSearchParams(location.search);
const RENDER_MODE = qs.has('render');
const DEV = qs.has('dev');
if (RENDER_MODE) document.body.classList.add('render');

const $ = (id) => document.getElementById(id);
const stage = $('stage'), canvas = $('gl'), typeLayer = $('type');
const lprog = $('lprog'), lmsg = $('lmsg');
const progress = (k, msg) => { lprog.style.width = Math.round(k * 100) + '%'; if (msg) lmsg.textContent = msg; };
const fail = (msg) => {
  $('loader').classList.add('done');
  $('err').hidden = false;
  if (msg) $('errmsg').textContent = msg;
  console.error('[commercial]', msg);
};

let readyResolve;
const ready = new Promise((r) => (readyResolve = r));
window.COMMERCIAL = { ready, duration: FILM.duration, fps: FILM.fps };

async function boot() {
  progress(0.05, 'Loading the jersey artwork…');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: RENDER_MODE });
  } catch (e) {
    fail('This browser could not start WebGL, so the 3D film cannot play here. Try a recent Chrome, Edge, Safari or Firefox with hardware acceleration turned on.');
    return;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping; // tone mapping happens in the grade pass
  renderer.setPixelRatio(1);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail('The graphics context was lost (the GPU was reset or ran out of memory). Reload the page to restart the film.'); });

  const [frontImg, backImg, markImg] = await Promise.all([
    loadImage(JERSEY.frontTexture), loadImage(JERSEY.backTexture), loadImage('assets/images/snovax-mark.png'),
    document.fonts ? document.fonts.load('400 100px Anton').then(() => document.fonts.load('700 40px "Barlow Condensed"')) : null,
  ]);
  progress(0.2, 'Weaving the fabric…');
  await new Promise((r) => setTimeout(r, 0));

  const tex = (img) => {
    const t = new THREE.Texture(img);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    t.needsUpdate = true;
    return t;
  };
  const frontTex = tex(frontImg), backTex = tex(backImg), markTex = tex(markImg);
  const knit = makeKnitMaps(256);
  const noiseTex = makeNoiseTexture(256, 7);
  const cloudTex = makeCloudSprite(3);
  const dotTex = makeDotSprite();
  const torsoTex = makeTorsoTexture(frontImg, backImg);
  const sleeveTexR = makeCropTexture(frontImg, JERSEY.sleeveRight);
  const sleeveTexL = makeCropTexture(frontImg, JERSEY.sleeveLeft);
  const knitBody = knit.normal.clone(); knitBody.repeat.set(30, 18); knitBody.needsUpdate = true;

  progress(0.35, 'Raising the mountains…');
  await new Promise((r) => setTimeout(r, 0));
  const world = new MountainWorld({ noiseTex, cloudTex, dotTex, torsoTex, sleeveTexR, sleeveTexL, knitNormal: knitBody });
  progress(0.55, 'Lighting the studio…');
  await new Promise((r) => setTimeout(r, 0));
  const macro = new MacroWorld({ frontTex, knit, dotTex });
  const shell = buildJerseyShell(frontTex, backTex, knit);
  const model = await loadJerseyModel(frontTex);
  const studio = new StudioWorld({ jersey: model || shell.group, markTex, dotTex });

  // image-based lighting: sunrise sky for the mountain, softboxes for the studio
  const pmrem = new THREE.PMREMGenerator(renderer);
  const skyScene = new THREE.Scene();
  skyScene.add(world.sky.clone());
  world.scene.environment = pmrem.fromScene(skyScene, 0.04).texture;
  world.scene.environmentIntensity = 0.85;
  const box = new THREE.Scene();
  box.background = new THREE.Color(0x020203);
  const panel = (w, h, x, y, z, c, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); box.add(m);
  };
  panel(3, 1.2, 0, 4, 0.5, 0xffffff, 6);
  panel(0.6, 4, -4, 1, -1.5, 0x7ea6ff, 4);
  panel(0.6, 4, 4, 1, -1.5, 0xff4040, 2.5);
  panel(4, 2, 0, 1, 5, 0xc8d4ff, 0.8);
  const studioEnv = pmrem.fromScene(box, 0.02).texture;
  studio.scene.environment = studioEnv;
  studio.scene.environmentIntensity = 0.8;
  macro.scene.environment = studioEnv;
  macro.scene.environmentIntensity = 0.5;

  const compositor = new Compositor(renderer);
  const director = new Director({ world, macro, studio, compositor, typeLayer });

  progress(0.7, 'Scoring the soundtrack…');
  const sound = new Soundtrack();
  try { await sound.build(); } catch (e) { console.warn('[audio] soundtrack unavailable', e); }

  // ── sizing ───────────────────────────────────────────────
  let scale = RENDER_MODE ? 1 : 0.85;
  let cssW = 0, cssH = 0;
  const resize = () => {
    const r = stage.getBoundingClientRect();
    cssW = r.width; cssH = r.height;
    typeLayer.style.setProperty('--s', String(cssW / FILM.width));
    let h;
    if (RENDER_MODE) h = FILM.height;
    else h = Math.min(FILM.height, cssH * Math.min(window.devicePixelRatio || 1, RENDER.maxPixelRatio) * scale);
    h = Math.max(320, Math.round(h / 2) * 2);
    const w = Math.round(h * FILM.width / FILM.height / 2) * 2;
    renderer.setSize(w, h, false);
    compositor.setSize(w, h);
    director.setRenderHeight(h);
  };
  resize();
  new ResizeObserver(() => { resize(); dirty = true; }).observe(stage);

  // ── clock ────────────────────────────────────────────────
  let t = 0, playing = false, dirty = true;
  let wallStart = 0, tStart = 0;
  const sceneAt = (x) => SCENES.find((s) => x >= s.start && x < s.end) || SCENES[SCENES.length - 1];
  let loopScene = null;

  const draw = (time) => {
    shell.uniforms.uTime.value = time;
    shell.uniforms.uWind.value = 0.45;
    return director.frame(time);
  };

  // ── offline rendering API (tools/render.mjs) ─────────────
  Object.assign(window.COMMERCIAL, {
    seek: (time) => { t = time; draw(time); return true; },
    wav: () => {
      if (!sound.buffer) return null;
      const bytes = toWav(sound.buffer);
      let s = '';
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      return btoa(s);
    },
  });

  // ── player UI ────────────────────────────────────────────
  const playBtn = $('play'), fill = $('fill'), head = $('head'), timeEl = $('time'), nowEl = $('now'), scrub = $('scrub');
  const chips = $('chips'), ticks = $('ticks'), soundBtn = $('sound'), muteBtn = $('mute'), vol = $('vol');
  chips.innerHTML = SCENES.map((s) => `<button type="button" data-id="${s.id}">${s.name.replace('The ', '')}</button>`).join('');
  ticks.innerHTML = SCENES.slice(1).map((s) => `<i style="left:${(s.start / FILM.duration) * 100}%"></i>`).join('');
  const fmt = (x) => {
    const m = Math.floor(x / 60), s = x - m * 60;
    return `${String(m).padStart(2, '0')}:${s.toFixed(1).padStart(4, '0')}`;
  };
  let lastScene = null;
  const ui = () => {
    const k = t / FILM.duration;
    fill.style.width = k * 100 + '%';
    head.style.left = k * 100 + '%';
    timeEl.innerHTML = `${fmt(t)} <em>/ ${fmt(FILM.duration)}</em>`;
    scrub.setAttribute('aria-valuenow', t.toFixed(1));
    const sc = sceneAt(t);
    if (sc !== lastScene) {
      lastScene = sc;
      nowEl.textContent = sc.name;
      chips.querySelectorAll('button').forEach((b) => b.classList.toggle('on', +b.dataset.id === sc.id));
    }
    playBtn.classList.toggle('playing', playing);
    playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  };

  const play = () => {
    if (t >= FILM.duration - 0.05) t = loopScene ? loopScene.start : 0;
    playing = true;
    wallStart = performance.now(); tStart = t;
    sound.play(t);
    soundBtn.hidden = sound.unlocked || sound.muted;
    ui();
  };
  const pause = () => { playing = false; sound.stop(); dirty = true; ui(); };
  const seek = (x, keepPlaying = playing) => {
    t = Math.max(0, Math.min(FILM.duration, x));
    dirty = true;
    if (keepPlaying) play(); else { sound.stop(); ui(); }
  };

  playBtn.onclick = () => (playing ? pause() : play());
  $('replay').onclick = () => { loopScene = $('loop').checked ? loopScene : null; seek(0, true); };
  soundBtn.onclick = () => { sound.setMuted(false); muteBtn.classList.remove('muted'); if (playing) play(); else play(); soundBtn.hidden = true; };
  muteBtn.onclick = () => {
    sound.setMuted(!sound.muted);
    muteBtn.classList.toggle('muted', sound.muted);
    muteBtn.setAttribute('aria-label', sound.muted ? 'Unmute' : 'Mute');
    if (!sound.muted && playing) play();
  };
  vol.oninput = () => { sound.setVolume(+vol.value); if (sound.muted && +vol.value > 0) muteBtn.click(); };
  $('fs').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await (stage.requestFullscreen ? stage.requestFullscreen() : stage.webkitRequestFullscreen());
    } catch { /* fullscreen refused by the browser or frame */ }
  };
  chips.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const sc = SCENES.find((s) => s.id === +b.dataset.id);
    loopScene = sc;
    seek(sc.start, true);
  };
  $('loop').onchange = () => { if ($('loop').checked) loopScene = sceneAt(t); else loopScene = null; };

  let dragging = false, wasPlaying = false;
  const scrubTo = (e) => {
    const r = scrub.getBoundingClientRect();
    seek(((e.clientX - r.left) / r.width) * FILM.duration, false);
  };
  scrub.addEventListener('pointerdown', (e) => { dragging = true; wasPlaying = playing; pause(); scrub.setPointerCapture(e.pointerId); scrubTo(e); });
  scrub.addEventListener('pointermove', (e) => dragging && scrubTo(e));
  scrub.addEventListener('pointerup', () => { dragging = false; if (wasPlaying) play(); });
  scrub.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { seek(t + 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { seek(t - 1); e.preventDefault(); }
  });
  window.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input')) return;
    if (e.code === 'Space') { e.preventDefault(); playing ? pause() : play(); }
    else if (e.key === 'r' || e.key === 'R') seek(0, true);
    else if (e.key === 'm' || e.key === 'M') muteBtn.click();
    else if (e.key === 'f' || e.key === 'F') $('fs').click();
    else if (e.key >= '1' && e.key <= '6') chips.querySelector(`[data-id="${e.key}"]`).click();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause(); });

  // ── developer orbit camera (?dev) ────────────────────────
  let devCam = null, devControls = null, devOn = false;
  if (DEV) {
    const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');
    devCam = new THREE.PerspectiveCamera(40, FILM.width / FILM.height, 0.05, 40000);
    devControls = new OrbitControls(devCam, canvas);
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'o' && e.key !== 'O') return;
      devOn = !devOn;
      const shot = director._activeAt(t)[0];
      devCam.position.copy(shot.camera.position);
      devControls.target.copy(shot.camera.position).add(shot.camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(5));
      devControls.update();
      console.log('[dev] orbit camera', devOn ? 'on' : 'off');
    });
    console.log('[dev] press O to toggle a free OrbitControls camera on the current shot');
  }

  // ── adaptive resolution ──────────────────────────────────
  let acc = 0, n = 0;
  const adapt = (dt) => {
    if (RENDER_MODE || !playing) return;
    acc += dt; n++;
    if (n < 24) return;
    const avg = acc / n; acc = 0; n = 0;
    if (avg > RENDER.targetFrameMs * 1.5 && scale > RENDER.minScale) { scale = Math.max(RENDER.minScale, scale - 0.1); resize(); }
    else if (avg < RENDER.targetFrameMs * 0.75 && scale < 1) { scale = Math.min(1, scale + 0.05); resize(); }
  };

  // ── loop ─────────────────────────────────────────────────
  let last = performance.now();
  const tick = (now) => {
    requestAnimationFrame(tick);
    const dt = now - last; last = now;
    if (RENDER_MODE) return;
    if (playing && !dragging) {
      t = tStart + (now - wallStart) / 1000;
      const end = loopScene && $('loop').checked ? loopScene.end : FILM.duration;
      if (t >= end) {
        if (loopScene && $('loop').checked) { seek(loopScene.start, true); }
        else { t = FILM.duration; pause(); }
      }
      dirty = true;
    }
    if (dirty) {
      if (devOn) {
        draw(t);
        devControls.update();
        const shot = director._activeAt(t)[0];
        renderer.setRenderTarget(null);
        renderer.render(shot.scene, devCam);
      } else draw(t);
      ui();
      dirty = false;
      adapt(dt);
    }
  };

  progress(1, 'Ready');
  draw(0);
  ui();
  $('loader').classList.add('done');
  requestAnimationFrame(tick);
  readyResolve(true);
  if (!RENDER_MODE) {
    soundBtn.hidden = false;
    play(); // the film starts on its own; sound joins on the first tap
  }
}

boot().catch((e) => fail('The film could not start: ' + (e && e.message ? e.message : e)));
