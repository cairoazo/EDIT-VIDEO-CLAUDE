// The director: shot list, camera rigs, transitions and kinetic type, all on a
// single paused GSAP master timeline. frame(t) is a pure function of t.
import * as THREE from 'three';
import { FILM } from './config.js';
import { FORWARD, RIGHT, HEADING, SUN_DIR } from './world.js';
import { noise2 } from './noise.js';
import { card, crawl } from './typography.js';

const gsap = window.gsap;
const UP = new THREE.Vector3(0, 1, 0);
const ASPECT = FILM.width / FILM.height;

// deterministic handheld camera shake
function shake(t, amp, freq, seed = 0) {
  return new THREE.Vector3(
    noise2(t * freq, seed + 1.3) * amp,
    noise2(t * freq * 0.9, seed + 7.1) * amp * 0.8,
    noise2(t * freq * 1.1, seed + 3.7) * amp * 0.5
  );
}

function cam(fov, near, far) {
  const c = new THREE.PerspectiveCamera(fov, ASPECT, near, far);
  return c;
}

function aim(c, pos, target, roll = 0, fov) {
  c.position.copy(pos);
  c.up.set(0, 1, 0);
  c.lookAt(target);
  if (roll) c.rotateZ(roll);
  if (fov !== undefined && c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); }
  c.updateMatrixWorld(true);
}

export class Director {
  constructor({ world, macro, studio, compositor, typeLayer }) {
    this.world = world; this.macro = macro; this.studio = studio; this.comp = compositor;
    this.typeLayer = typeLayer;
    this.fx = {
      fade: 0, exposure: 1, flash: 0, blurLen: 0, blurAng: 0, mix: 0, mode: 0, soft: 0.08, wipeAng: 0,
      bloom: 0.55, rays: 0, thresh: 1.4, vignette: 0.6, grain: 0.042, fringe: 0.0012, sat: 1.04,
      sunX: 0.5, sunY: 0.5, sunVis: 0, frame: 0,
    };
    this.tl = gsap.timeline({ paused: true, defaults: { ease: 'none', immediateRender: false } });
    this.shots = [];
    this.transitions = [];
    this._v = new THREE.Vector3();
    this._buildShots();
    this._buildTransitions();
    this._buildType();
    this.tl.set({}, {}, FILM.duration); // pin duration to exactly 30 s
  }

  // helper: tween rig props between two values at absolute times
  k(target, from, to, at, dur, ease = 'none') {
    this.tl.fromTo(target, from, { ...to, duration: dur, ease, immediateRender: false }, at);
  }

  shot(def) {
    const s = { aperture: 0, focus: 10, ...def };
    this.shots.push(s);
    return s;
  }

  _buildShots() {
    const W = this.world, M = this.macro, S = this.studio;
    const heroS3 = 592;
    const H3 = W.trailGround(heroS3, 0);
    const crewIdle = (t) => {
      const spots = [[598.5, -1.3, 0.3], [600, 1.2, -0.4], [602.2, -0.2, 0.1]];
      W.crew.forEach((c, i) => {
        W.placeOnTrail(c, spots[i][0], spots[i][1], spots[i][2]);
        c.rest();
        c.spine.rotation.x = 0.02 + Math.sin(t * 1.3 + i) * 0.015;
        c.head.rotation.y = Math.sin(t * 0.4 + i * 2) * 0.3;
      });
    };
    // where the hero walks in scene 4
    const heroS = (t) => 552 - 1.25 * (t - 13);
    const walkers = (t) => {
      const s = heroS(t);
      W.placeOnTrail(W.hero, s, 0.05);
      W.hero.walk((t - 13) * 5.4, 1, 0.08);
      const off = [[-2.5, 0.35, 1.7], [-5.1, -0.35, 3.1], [-7.6, 0.2, 4.6]];
      W.crew.forEach((c, i) => {
        W.placeOnTrail(c, s + off[i][0], off[i][1]);
        c.walk((t - 13) * 5.2 + off[i][2], 0.95, 0.1);
      });
      return s;
    };

    // ── SCENE 01 · THE JOURNEY — aerial drone push-in ──────────────
    {
      const rig = { k: 0, yaw: 0, roll: 0.03, fov: 40, dy: 0 };
      const P0 = new THREE.Vector3(), P1 = new THREE.Vector3();
      const a = { x: 0.48 * 4300 + 0.877 * 1300, z: 0.877 * 4300 - 0.48 * 1300 };
      const b = { x: 0.48 * 2100 + 0.877 * 650, z: 0.877 * 2100 - 0.48 * 650 };
      P0.set(a.x, 1480, a.z); P1.set(b.x, 1170, b.z);
      const c = cam(40, 1, 40000);
      this.shot({
        name: 'aerial', scene: W.scene, camera: c, start: 0, end: 4, rays: 0.55, thresh: 1.7,
        prepare: (t) => {
          W.hideAthletes();
          const p = P0.clone().lerp(P1, rig.k);
          p.y += rig.dy + Math.sin(t * 0.5) * 6;
          const tgt = new THREE.Vector3(0, 900 + rig.k * 70, 0);
          const dir = tgt.clone().sub(p).applyAxisAngle(UP, -rig.yaw);
          aim(c, p, p.clone().add(dir), rig.roll, rig.fov);
          W.update(t, c, { fog: 0.00012, dust: 0.25, fill: 0.4 });
        },
      });
      this.k(rig, { k: 0 }, { k: 1 }, 0, 4, 'sine.out');
      this.k(rig, { roll: 0.035, fov: 42 }, { roll: -0.01, fov: 38 }, 0, 4, 'sine.inOut');
      // whip-pan out
      this.k(rig, { yaw: 0 }, { yaw: 1.25 }, 3.62, 0.38, 'power3.in');
      this.k(this.fx, { blurLen: 0, blurAng: 0 }, { blurLen: 0.16, blurAng: 0 }, 3.66, 0.34, 'power3.in');
      // cinematic fade-in
      this.k(this.fx, { fade: 0, exposure: 0.55 }, { fade: 1, exposure: 1.0 }, 0, 1.6, 'power2.out');
    }

    // ── SCENE 02 · THE DETAILS — extreme macro ─────────────────────
    {
      const a = { x: 0.22, focus: 0.03, ap: 1.0, whip: 0.14 };
      const c = cam(34, 0.004, 4);
      this.shot({
        name: 'macro-knit', scene: M.scene, camera: c, start: 4, end: 5.6, rays: 0, thresh: 1.6,
        prepare: (t) => {
          const x = a.x + a.whip;
          const p = new THREE.Vector3(x, -0.07, 0.05);
          const tgt = new THREE.Vector3(x - 0.035, -0.085, -0.02 * x * x);
          aim(c, p.add(shake(t, 0.0012, 0.8, 4)), tgt, -0.12);
          M.update(t, c);
          this.cur.focus = a.focus; this.cur.aperture = a.ap;
        },
      });
      this.k(a, { x: 0.22 }, { x: 0.05 }, 4, 1.7, 'sine.inOut');
      this.k(a, { whip: 0.14 }, { whip: 0 }, 4, 0.42, 'power3.out');
      this.k(this.fx, { blurLen: 0.16 }, { blurLen: 0 }, 4, 0.36, 'power2.out');
      this.k(a, { focus: 0.03 }, { focus: 0.062 }, 4.25, 0.9, 'power2.inOut');

      const b = { u: 0.28, focus: 0.06 };
      const c2 = cam(30, 0.004, 4);
      const arc = new THREE.CatmullRomCurve3([-0.34, -0.17, 0, 0.17, 0.34].map((x) => new THREE.Vector3(x, 0.24 - x * x * 0.9, -0.35 * x * x)));
      this.shot({
        name: 'macro-seam', scene: M.scene, camera: c2, start: 5.6, end: 6.8, rays: 0, thresh: 1.6,
        prepare: (t) => {
          const pt = arc.getPoint(b.u), tg = arc.getTangent(b.u);
          const p = pt.clone().add(new THREE.Vector3(0, -0.075, 0.055)).addScaledVector(tg, -0.03);
          const tgt = pt.clone().add(new THREE.Vector3(0, -0.032, 0)).addScaledVector(tg, 0.02);
          aim(c2, p.add(shake(t, 0.001, 0.7, 9)), tgt, 0.18);
          M.update(t, c2);
          this.cur.focus = b.focus; this.cur.aperture = 1.0;
        },
      });
      this.k(b, { u: 0.3 }, { u: 0.56 }, 5.6, 1.2, 'none');
      this.k(b, { focus: 0.04 }, { focus: 0.088 }, 5.6, 0.5, 'power2.out');

      const d = { dist: 0.07, rot: 0.25, focus: 0.07, dy: 0 };
      const c3 = cam(32, 0.004, 4);
      this.shot({
        name: 'macro-print', scene: M.scene, camera: c3, start: 6.8, end: 8.25, rays: 0, thresh: 1.6,
        prepare: (t) => {
          const centre = new THREE.Vector3(0.03, -0.08 + d.dy, -0.004);
          const p = centre.clone().add(new THREE.Vector3(Math.sin(d.rot) * d.dist * 0.6, -d.dist * 0.35, d.dist));
          aim(c3, p.add(shake(t, 0.0012, 0.7, 12)), centre, -0.08);
          M.update(t, c3);
          this.cur.focus = d.focus; this.cur.aperture = 0.9;
        },
      });
      this.k(d, { dist: 0.07, rot: 0.25 }, { dist: 0.2, rot: -0.15 }, 6.8, 1.2, 'power2.inOut');
      this.k(d, { focus: 0.04 }, { focus: 0.22 }, 6.85, 1.0, 'power2.inOut');
      this.k(d, { dy: 0 }, { dy: -0.25 }, 7.75, 0.5, 'power3.in');
    }

    // ── SCENE 03 · THE PREPARATION ─────────────────────────────────
    {
      const pr = { pull: 0, dy: 0.5, push: 0 };
      const c = cam(34, 0.05, 30000);
      this.shot({
        name: 'dress', scene: W.scene, camera: c, start: 7.75, end: 9.7, rays: 0.5, thresh: 1.6,
        prepare: (t) => {
          W.placeOnTrail(W.hero, heroS3, 0);
          W.hero.dress(pr.pull);
          crewIdle(t);
          const tgt = H3.clone().addScaledVector(UP, 1.4 + pr.dy * 0.3);
          const p = H3.clone().addScaledVector(FORWARD, 2.2 - pr.push).addScaledVector(RIGHT, 0.6).addScaledVector(UP, 1.2 + pr.dy);
          aim(c, p.add(shake(t, 0.014, 1.1, 1)), tgt.add(shake(t, 0.008, 0.9, 2)), 0.02, 34);
          this.cur.focus = p.distanceTo(tgt); this.cur.aperture = 0.45;
          W.update(t, c, { fog: 0.00011, dust: 0.6, shadowFocus: H3, fill: 1.2 });
        },
      });
      this.k(pr, { pull: 0 }, { pull: 1 }, 8.05, 1.45, 'power2.inOut');
      this.k(pr, { dy: 0.5 }, { dy: 0 }, 7.75, 0.75, 'power3.out');
      this.k(pr, { push: 0 }, { push: 0.25 }, 8.2, 1.5, 'sine.inOut');

      const lg = { d: 0.78, focus: 3.0 };
      const c2 = cam(30, 0.02, 30000);
      this.shot({
        name: 'logo', scene: W.scene, camera: c2, start: 9.7, end: 11.3, rays: 0.4, thresh: 1.6,
        prepare: (t) => {
          W.placeOnTrail(W.hero, heroS3, 0);
          W.hero.rest();
          W.hero.chest.scale.setScalar(1 + Math.sin(t * 2.2) * 0.006);
          crewIdle(t);
          const chest = H3.clone().addScaledVector(UP, 1.47).addScaledVector(FORWARD, 0.13);
          const p = chest.clone().addScaledVector(FORWARD, lg.d).addScaledVector(RIGHT, 0.06).addScaledVector(UP, 0.03);
          aim(c2, p.add(shake(t, 0.004, 0.9, 5)), chest, -0.03, 30);
          this.cur.focus = lg.focus; this.cur.aperture = 0.8;
          W.update(t, c2, { dust: 0.6, shadowFocus: H3, fill: 1.25 });
        },
      });
      this.k(lg, { d: 0.78 }, { d: 0.6 }, 9.7, 1.6, 'sine.inOut');
      this.k(lg, { focus: 3.0 }, { focus: 0.62 }, 9.82, 0.6, 'power2.inOut');

      const sl = { a: -0.35, d: 0.34 };
      const c3 = cam(30, 0.02, 30000);
      this.shot({
        name: 'sleeve', scene: W.scene, camera: c3, start: 11.3, end: 12.2, rays: 0.4, thresh: 1.6,
        prepare: (t) => {
          W.placeOnTrail(W.hero, heroS3, 0);
          W.hero.rest();
          crewIdle(t);
          W.hero.root.updateMatrixWorld(true);
          const sleeve = W.hero.armL.upper.localToWorld(new THREE.Vector3(0.03, -0.12, 0));
          const out = RIGHT.clone().negate().applyAxisAngle(UP, sl.a);
          const p = sleeve.clone().addScaledVector(out, sl.d).addScaledVector(FORWARD, 0.12).addScaledVector(UP, 0.02);
          aim(c3, p.add(shake(t, 0.004, 1.0, 6)), sleeve, 0.05, 30);
          this.cur.focus = p.distanceTo(sleeve); this.cur.aperture = 0.8;
          W.update(t, c3, { dust: 0.6, shadowFocus: H3, fill: 1.25 });
        },
      });
      this.k(sl, { a: -0.7, d: 0.95 }, { a: -0.1, d: 0.8 }, 11.3, 0.9, 'sine.inOut');

      // back view — framing matched by the first shot of scene 4
      const c4 = cam(36, 0.05, 30000);
      this.shot({
        name: 'turn', scene: W.scene, camera: c4, start: 12.2, end: 13.0, rays: 0.5, thresh: 1.8,
        prepare: (t) => {
          const go = Math.max(0, t - 12.55);
          const s = heroS3 - 0.6 * go * go;
          W.placeOnTrail(W.hero, s, 0);
          if (go > 0) W.hero.walk(go * 5.4, Math.min(1, go * 2.2), 0.06); else W.hero.rest();
          crewIdle(t);
          const H = W.trailGround(s, 0);
          const p = H.clone().addScaledVector(FORWARD, -1.9).addScaledVector(RIGHT, 0.28).addScaledVector(UP, 1.42);
          const tgt = H.clone().addScaledVector(FORWARD, 1.2).addScaledVector(UP, 1.15);
          aim(c4, p.add(shake(t, 0.012, 1.2, 8)), tgt, 0, 36);
          this.cur.focus = 2.0; this.cur.aperture = 0.3;
          W.update(t, c4, { dust: 0.55, shadowFocus: H, fill: 1.3 });
        },
      });
    }

    // ── SCENE 04 · THE CHALLENGE ───────────────────────────────────
    {
      const tr = { back: 1.9, h: 1.42, side: 0.28 };
      const c = cam(36, 0.05, 30000);
      this.shot({
        name: 'track', scene: W.scene, camera: c, start: 13.0, end: 15.8, rays: 0.5, thresh: 1.8,
        prepare: (t) => {
          const s = walkers(t);
          const H = W.trailGround(s, 0);
          const bob = Math.abs(Math.sin((t - 13) * 5.4)) * 0.02;
          const p = H.clone().addScaledVector(FORWARD, -tr.back).addScaledVector(RIGHT, tr.side).addScaledVector(UP, tr.h + bob);
          const tgt = H.clone().addScaledVector(FORWARD, 1.2).addScaledVector(UP, 1.15);
          aim(c, p.add(shake(t, 0.02, 1.3, 11)), tgt, Math.sin(t * 0.7) * 0.012, 36);
          this.cur.focus = tr.back + 0.2; this.cur.aperture = 0.25;
          W.update(t, c, { dust: 0.5, shadowFocus: H, fill: 1.3 });
        },
      });
      this.k(tr, { back: 1.9, h: 1.42, side: 0.28 }, { back: 3.0, h: 1.75, side: 0.75 }, 13.0, 2.8, 'sine.inOut');

      const sd = { off: 4.2, lift: 0.75, slide: 0 };
      const c2 = cam(30, 0.1, 30000);
      this.shot({
        name: 'side', scene: W.scene, camera: c2, start: 15.2, end: 18.3, rays: 1.0, thresh: 1.45,
        prepare: (t) => {
          const s = walkers(t);
          const lead = s - 7.6;
          const G = W.trailGround(lead - 3.2 + sd.slide, 0);
          const p = W.trailGround(lead - 3.2 + sd.slide, sd.off).setY(G.y + sd.lift);
          const tgt = W.trailGround(s - 3.0, 0).addScaledVector(UP, 1.0);
          aim(c2, p.add(shake(t, 0.01, 0.8, 13)), tgt, 0.015, 30);
          this.cur.focus = p.distanceTo(W.trailGround(s - 2.5, 0)); this.cur.aperture = 0.22;
          W.update(t, c2, { dust: 0.45, shadowFocus: tgt, fill: 1.2 });
        },
      });
      this.k(sd, { slide: 0.6, off: 4.8 }, { slide: -1.4, off: 3.6 }, 15.2, 3.1, 'none');

      const fr = { side: 3.0, h: 1.15, lead: 0.9, push: 0 };
      const c3 = cam(34, 0.05, 30000);
      this.shot({
        name: 'front', scene: W.scene, camera: c3, start: 17.75, end: 20.0, rays: 0.8, thresh: 1.5,
        prepare: (t) => {
          const s = walkers(t);
          const H = W.trailGround(s, 0);
          const bob = Math.abs(Math.sin((t - 13) * 5.4)) * 0.025;
          const p = H.clone().addScaledVector(RIGHT, fr.side - fr.push).addScaledVector(FORWARD, fr.lead).addScaledVector(UP, fr.h + bob);
          const tgt = H.clone().addScaledVector(UP, 1.5);
          aim(c3, p.add(shake(t, 0.016, 1.4, 17)), tgt, -0.03, 30);
          this.cur.focus = p.distanceTo(tgt); this.cur.aperture = 0.35;
          W.update(t, c3, { dust: 0.6, shadowFocus: H, fill: 1.1 });
        },
      });
      this.k(fr, { side: 3.0, lead: 0.9, h: 1.15 }, { side: 2.4, lead: -0.3, h: 1.3 }, 17.75, 1.7, 'sine.inOut');
      this.k(fr, { push: 0 }, { push: 1.2 }, 19.4, 0.6, 'power3.in');
      this.k(this.fx, { exposure: 1 }, { exposure: 1.35 }, 19.5, 0.5, 'power2.in');
    }

    // ── SCENE 05 · THE VICTORY — summit orbit ──────────────────────
    {
      const orb = { phi: 0, r: 4.6, h: 0.1, v: 0, fov: 40 };
      const c = cam(40, 0.05, 40000);
      const sunFlat = new THREE.Vector3(SUN_DIR.x, 0, SUN_DIR.z).normalize();
      const yaw = Math.atan2(sunFlat.x, sunFlat.z);
      const C = new THREE.Vector3(0, W.summitY + 1.15, 0);
      this.shot({
        name: 'summit', scene: W.scene, camera: c, start: 20.0, end: 25.35, rays: 1.3, thresh: 1.35,
        prepare: (t) => {
          W.hideAthletes();
          W.hero.root.visible = true;
          W.hero.root.position.set(0, W.summitY, 0);
          W.hero.root.rotation.set(0, yaw + 0.25, 0);
          W.hero.victory(orb.v, Math.sin(t * 2.0));
          const phi = yaw + 0.25 + orb.phi;
          const p = C.clone().add(new THREE.Vector3(Math.sin(phi) * orb.r, orb.h, Math.cos(phi) * orb.r));
          aim(c, p.add(shake(t, 0.01, 0.6, 21)), C.clone().add(new THREE.Vector3(0, 0.6, 0)), 0, orb.fov);
          this.cur.focus = orb.r; this.cur.aperture = 0.12;
          W.update(t, c, { fog: 0.00009, dust: 0.7, shadowFocus: C, fill: 0.9 });
        },
      });
      this.k(orb, { phi: -0.2, r: 4.8, h: -0.2 }, { phi: Math.PI - 0.1, r: 3.7, h: 0.55 }, 20.0, 5.35, 'power1.inOut');
      this.k(orb, { v: 0 }, { v: 1 }, 21.0, 0.9, 'power2.out');
      this.k(orb, { fov: 44 }, { fov: 36 }, 20.0, 5.35, 'sine.inOut');
      this.k(this.fx, { exposure: 1.15 }, { exposure: 1.0 }, 20.0, 1.0, 'power2.out');
    }

    // ── SCENE 06 · THE BRAND REVEAL ────────────────────────────────
    {
      const st = { dist: 1.9, h: 1.36, ty: 1.3, rot: -0.9, logo: 0, light: 0, fov: 32 };
      const c = cam(32, 0.05, 60);
      this.shot({
        name: 'studio', scene: S.scene, camera: c, start: 24.55, end: 30.01, rays: 0, thresh: 1.1,
        prepare: (t) => {
          S.update(t, c, { rot: st.rot, logo: st.logo, light: st.light });
          const p = new THREE.Vector3(Math.sin(0.12) * st.dist, st.h, Math.cos(0.12) * st.dist);
          aim(c, p.add(shake(t, 0.004, 0.5, 31)), new THREE.Vector3(0, st.ty, 0), 0, st.fov);
          this.cur.focus = st.dist; this.cur.aperture = 0.22;
        },
      });
      this.k(st, { dist: 1.9, h: 1.36, ty: 1.3, fov: 32 }, { dist: 3.7, h: 1.5, ty: 1.02, fov: 34 }, 24.55, 4.2, 'power2.inOut');
      this.k(st, { rot: -0.9 }, { rot: Math.PI * 2 - 0.38 }, 24.55, 2.85, 'power2.inOut');
      this.k(st, { rot: Math.PI * 2 - 0.38 }, { rot: Math.PI * 2 - 0.12 }, 27.4, 2.6, 'sine.out');
      this.k(st, { light: 0 }, { light: 1 }, 24.7, 1.1, 'power2.out');
      this.k(st, { logo: 0 }, { logo: 1 }, 27.1, 0.9, 'power2.out');
      this.k(this.fx, { fade: 1 }, { fade: 0 }, 29.45, 0.55, 'power1.in');
    }
  }

  _buildTransitions() {
    const fx = this.fx;
    const by = (n) => this.shots.find((s) => s.name === n);
    const T = (at, pre, post, from, to, mode, extra) => this.transitions.push({ at, a: at - pre, b: at + post, from: by(from), to: by(to), mode, ...extra });
    // 3. motion-blur transition (macro → dressing)
    T(8.0, 0.25, 0.25, 'macro-print', 'dress', 0);
    this.k(fx, { mix: 0 }, { mix: 1 }, 7.75, 0.5, 'sine.inOut');
    this.k(fx, { blurLen: 0, blurAng: Math.PI / 2 }, { blurLen: 0.11, blurAng: Math.PI / 2 }, 7.75, 0.25, 'power2.in');
    this.k(fx, { blurLen: 0.11 }, { blurLen: 0 }, 8.0, 0.32, 'power2.out');
    // 6. directional mask reveal (tracking → side)
    T(15.5, 0.3, 0.3, 'track', 'side', 1);
    this.k(fx, { mix: 0, soft: 0.06, wipeAng: Math.PI * 0.82 }, { mix: 1, soft: 0.06, wipeAng: Math.PI * 0.82 }, 15.2, 0.6, 'power2.inOut');
    // 7. smooth crossfades
    T(18.0, 0.25, 0.3, 'side', 'front', 0);
    this.k(fx, { mix: 0 }, { mix: 1 }, 17.75, 0.55, 'sine.inOut');
    T(24.95, 0.4, 0.4, 'summit', 'studio', 0);
    this.k(fx, { mix: 0 }, { mix: 1 }, 24.55, 0.8, 'sine.inOut');
    this.k(fx, { exposure: 1 }, { exposure: 0.75 }, 24.55, 0.4, 'power2.in');
    this.k(fx, { exposure: 0.75 }, { exposure: 1 }, 24.95, 0.6, 'power2.out');
    // 5. flash frame into the summit
    this.k(fx, { flash: 0 }, { flash: 1 }, 19.93, 0.07, 'power2.in');
    this.k(fx, { flash: 1 }, { flash: 0 }, 20.0, 0.2, 'power3.out');
    this.k(fx, { fringe: 0.0012 }, { fringe: 0.006 }, 19.6, 0.4, 'power2.in');
    this.k(fx, { fringe: 0.006 }, { fringe: 0.0012 }, 20.0, 0.4, 'power2.out');
  }

  _buildType() {
    const L = this.typeLayer;
    const tl = this.tl;
    const seen = new Set();
    let uid = 0;
    const key = (el) => el.dataset.k || (el.dataset.k = String(++uid));
    const F = (els, from, to, at) => {
      const list = Array.isArray(els) ? els : [els];
      let first = false;
      for (const el of list) for (const p of Object.keys(from)) {
        const k = key(el) + ':' + p;
        if (!seen.has(k)) { seen.add(k); first = true; }
      }
      return tl.fromTo(els, from, { ...to, immediateRender: first }, at);
    };

    // 01 — character reveal + tracking
    const t1 = card(L, { id: 't1', cls: 'pos-mid', lines: [{ text: 'THE JOURNEY' }, { text: 'BEGINS', cls: 'big' }] });
    F(t1.el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 1.0);
    F(t1.lines[0].chars, { yPercent: 110 }, { yPercent: 0, duration: 0.7, ease: 'power3.out', stagger: 0.04 }, 1.05);
    F(t1.lines[1].chars, { yPercent: 110 }, { yPercent: 0, duration: 0.8, ease: 'power3.out', stagger: 0.05 }, 1.35);
    F(t1.lines.map((l) => l.inner), { letterSpacing: '0.32em' }, { letterSpacing: '0.02em', duration: 2.2, ease: 'power2.out' }, 1.05);
    F(t1.bar, { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: 'power3.out' }, 1.9);
    F(t1.el, { autoAlpha: 1, y: 0, filter: 'blur(0px)' }, { autoAlpha: 0, y: -40, filter: 'blur(14px)', duration: 0.35, ease: 'power2.in' }, 3.3);

    // 02 — masked line reveal + horizontal slide
    const t2 = card(L, { id: 't2', cls: 'pos-low left', lines: [{ text: 'ENGINEERED' }, { text: 'FOR PERFORMANCE', cls: 'thin hmask' }] });
    F(t2.el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 4.45);
    F(t2.lines[0].inner, { yPercent: 105 }, { yPercent: 0, duration: 0.7, ease: 'expo.out' }, 4.5);
    F(t2.lines[1].inner, { xPercent: -105 }, { xPercent: 0, duration: 0.8, ease: 'expo.out' }, 4.75);
    F(t2.bar, { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: 'power3.out' }, 5.0);
    F(t2.lines[0].inner, { x: 0 }, { x: 26, duration: 2.8, ease: 'none' }, 4.5);
    F(t2.el, { autoAlpha: 1, xPercent: 0 }, { autoAlpha: 0, xPercent: 18, duration: 0.4, ease: 'power3.in' }, 7.35);

    // 03 — scale-up impact, word by word on the percussion
    const t3 = card(L, { id: 't3', cls: 'pos-low', lines: [{ text: 'EVERY DETAIL' }, { text: 'MATTERS', cls: 'big' }] });
    F(t3.el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 8.55);
    const w3 = [...t3.lines[0].words, ...t3.lines[1].words];
    [8.6, 8.9, 9.7].forEach((at, i) => {
      F(w3[i], { scale: 1.9, autoAlpha: 0, filter: 'blur(18px)' }, { scale: 1, autoAlpha: 1, filter: 'blur(0px)', duration: 0.38, ease: 'expo.out' }, at);
    });
    F(t3.bar, { scaleX: 0 }, { scaleX: 1, duration: 0.4, ease: 'power3.out' }, 9.9);
    F(t3.el, { autoAlpha: 1, scale: 1 }, { autoAlpha: 0, scale: 1.08, duration: 0.3, ease: 'power2.in' }, 12.5);

    // 04 — slam + horizontal sliding type
    const cr = crawl(L, { id: 'crawl', text: 'BEYOND THE LIMITS — BEYOND THE LIMITS — ' });
    F(cr, { autoAlpha: 0, xPercent: 0 }, { autoAlpha: 0.16, xPercent: -8, duration: 0.6, ease: 'power2.out' }, 13.2);
    F(cr, { xPercent: -8 }, { xPercent: -44, duration: 6.2, ease: 'none' }, 13.8);
    F(cr, { autoAlpha: 0.16 }, { autoAlpha: 0, duration: 0.3 }, 19.6);
    const t4 = card(L, { id: 't4', cls: 'pos-top', lines: [{ text: 'PUSH BEYOND' }, { text: 'YOUR LIMITS', cls: 'big hmask' }] });
    F(t4.el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 13.55);
    F(t4.lines[0].words[0], { scale: 2.4, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.32, ease: 'expo.out' }, 13.6);
    F(t4.lines[0].words[1], { xPercent: 60, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, duration: 0.5, ease: 'expo.out' }, 14.0);
    F(t4.lines[1].inner, { xPercent: 110 }, { xPercent: 0, duration: 0.7, ease: 'expo.out' }, 16.0);
    F(t4.bar, { scaleX: 0 }, { scaleX: 1, duration: 0.4, ease: 'power3.out' }, 16.4);
    F(t4.el, { x: 0 }, { x: -30, duration: 6, ease: 'none' }, 13.6);
    F(t4.el, { autoAlpha: 1, filter: 'blur(0px)' }, { autoAlpha: 0, filter: 'blur(10px)', duration: 0.25, ease: 'power2.in' }, 19.65);

    // 05 — character reveal + tracking
    const t5 = card(L, { id: 't5', cls: 'pos-top center', lines: [{ text: 'BUILT FOR' , cls: 'thin' }, { text: 'EVERY JOURNEY' }] });
    F(t5.el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 21.55);
    F(t5.lines[0].chars, { autoAlpha: 0, yPercent: 60 }, { autoAlpha: 1, yPercent: 0, duration: 0.6, ease: 'power3.out', stagger: 0.035 }, 21.6);
    F(t5.lines[1].chars, { autoAlpha: 0, yPercent: 110 }, { autoAlpha: 1, yPercent: 0, duration: 0.7, ease: 'power3.out', stagger: { each: 0.035, from: 'center' } }, 21.9);
    F(t5.lines.map((l) => l.inner), { letterSpacing: '0.24em' }, { letterSpacing: '0.03em', duration: 2.6, ease: 'power2.out' }, 21.6);
    F(t5.bar, { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: 'power3.out' }, 22.6);
    F(t5.el, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -30, duration: 0.4, ease: 'power2.in' }, 24.3);

    // 06 — final logo reveal
    const end = document.createElement('div');
    end.className = 'endcard';
    end.innerHTML = '<div class="mark"><img src="assets/images/snovax-mark.png" alt=""><i class="sweep"></i></div>';
    L.appendChild(end);
    const brand = card(end, { id: 'b1', cls: 'brand', lines: [{ text: 'SNOVAX APPAREL' }], accent: false });
    const tag = card(end, { id: 'b2', cls: 'tag', lines: [{ text: 'MADE FOR PERFORMANCE.', cls: 'hmask' }], accent: true });
    const mark = end.querySelector('.mark');
    const sweep = end.querySelector('.sweep');
    F(end, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 27.05);
    F(mark, { clipPath: 'inset(0 100% 0 0)', scale: 1.25, filter: 'blur(10px) drop-shadow(0 0 0px rgba(120,160,255,0))' },
      { clipPath: 'inset(0 0% 0 0)', scale: 1, filter: 'blur(0px) drop-shadow(0 0 28px rgba(120,160,255,0.55))', duration: 0.9, ease: 'expo.out' }, 27.1);
    F(sweep, { xPercent: -160 }, { xPercent: 260, duration: 1.0, ease: 'power2.inOut' }, 27.35);
    F(brand.lines[0].chars, { yPercent: 115 }, { yPercent: 0, duration: 0.7, ease: 'expo.out', stagger: 0.035 }, 27.6);
    F(brand.lines[0].inner, { letterSpacing: '0.3em' }, { letterSpacing: '0.04em', duration: 1.6, ease: 'power3.out' }, 27.6);
    F(tag.bar, { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: 'power3.out' }, 28.15);
    F(tag.lines[0].inner, { xPercent: -102 }, { xPercent: 0, duration: 0.8, ease: 'expo.out' }, 28.25);
    F(tag.lines[0].inner, { letterSpacing: '0.5em' }, { letterSpacing: '0.18em', duration: 1.4, ease: 'power3.out' }, 28.25);
  }

  setRenderHeight(h) {
    const pr = h / FILM.height;
    for (const d of [this.world.dust, this.macro.dust, this.studio.dust]) d.material.uniforms.pr.value = pr * 1.6;
  }

  _activeAt(t) {
    for (const tr of this.transitions) if (t >= tr.a && t < tr.b) return [tr.from, tr.to, tr];
    let s = this.shots.find((x) => t >= x.start && t < x.end);
    if (!s) s = t < 0 ? this.shots[0] : this.shots[this.shots.length - 1];
    return [s, null, null];
  }

  _sun(shot) {
    const c = shot.camera;
    c.getWorldDirection(this._v);
    const facing = this._v.dot(SUN_DIR);
    const p = c.position.clone().addScaledVector(SUN_DIR, 5000).project(c);
    const vis = facing > 0 ? Math.max(0, 1 - Math.max(Math.abs(p.x), Math.abs(p.y)) * 0.6) : 0;
    return { x: p.x * 0.5 + 0.5, y: p.y * 0.5 + 0.5, vis: (shot.rays || 0) > 0 ? vis : 0 };
  }

  /** Render the film at time t (seconds). Pure function of t. */
  frame(t) {
    t = Math.min(FILM.duration - 1e-4, Math.max(0, t));
    this.tl.time(t, false);
    const [A, B, tr] = this._activeAt(t);
    const wrap = (shot) => {
      const ctx = { scene: shot.scene, camera: shot.camera, focus: 10, aperture: 0 };
      ctx.prepare = () => {
        this.cur = ctx;
        shot.prepare(t);
      };
      return ctx;
    };
    const a = wrap(A), b = B ? wrap(B) : null;
    // prepare A once up-front to know its camera for the sun position
    a.prepare();
    const dom = B && this.fx.mix > 0.5 ? B : A;
    if (B) b.prepare();
    const sun = this._sun(dom);
    const fx = this.fx;
    const frame = {
      ...fx, mode: tr ? tr.mode : 0, mix: tr ? fx.mix : 0,
      sunX: sun.x, sunY: sun.y, sunVis: sun.vis, rays: dom.rays || 0, thresh: dom.thresh || 1.4,
      frame: Math.floor(t * FILM.fps),
    };
    this.comp.render(a, b, frame);
    return { shot: dom.name };
  }
}
