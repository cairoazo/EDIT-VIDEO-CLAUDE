// Binatang besar: Megalodon (sentiasa memburu), Sotong Gergasi (malam, serang rakit), Naga Laut (kawasan dalam).
'use strict';
function table(rows, u) {
  let i = 0; while (i < rows.length - 2 && rows[i + 1][0] < u) i++;
  const a = rows[i], b = rows[i + 1], t = smooth(0, 1, clamp((u - a[0]) / (b[0] - a[0]), 0, 1)) * .5 + clamp((u - a[0]) / (b[0] - a[0]), 0, 1) * .5;
  return a.map((v, k) => lerp(v, b[k], t));
}
// Sirip: rentang mengikut vektor s, kord sepanjang z, disapu ke belakang.
const fin = (o, s, chord, tip, sweep, th, hex) => {
  const n = new V3().crossVectors(new V3(...s).normalize(), new V3(0, 0, 1)).normalize();
  return loft(7, 14, (u, v) => {
    const a = v * Math.PI * 2, c = lerp(chord, tip, Math.pow(u, .8)), t = Math.sin(a) * th * (1 - u * .85), z = Math.cos(a) * c / 2 - sweep * Math.pow(u, 1.3);
    return [o[0] + s[0] * u + n.x * t, o[1] + s[1] * u + n.y * t, o[2] + z];
  }, () => hex);
};
const tooth = (x, y, z, down, s = 1) => place(colored(new THREE.ConeGeometry(.075 * s, .34 * s, 5), '#fbf7e6'), x, y, z, down ? Math.PI : 0);
const lit = o => { o.castShadow = true; return o; };
const _a = new V3(), _b = new V3(), _q = new THREE.Quaternion();

// Tiub lentur yang dibina semula setiap bingkai daripada senarai titik.
class Tube {
  constructor(rings, sides, col, shape = () => 1, mat) {
    this.r = rings; this.s = sides; this.shape = Array.from({ length: sides + 1 }, (_, j) => shape(j / sides * Math.PI * 2));
    const g = this.g = new THREE.BufferGeometry(), n = rings * (sides + 1), C = new Float32Array(n * 3), I = [], c = new THREE.Color();
    for (let i = 0; i < rings; i++) for (let j = 0; j <= sides; j++) { c.set(col(i / (rings - 1), j / sides * Math.PI * 2)).toArray(C, (i * (sides + 1) + j) * 3); if (i < rings - 1 && j < sides) { const a = i * (sides + 1) + j, b = a + sides + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } }
    this.P = new Float32Array(n * 3); this.N = new Float32Array(n * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I);
    this.m = lit(new THREE.Mesh(g, mat || std({ vertexColors: true, roughness: .45, side: THREE.DoubleSide }))); this.m.frustumCulled = false;
  }
  set(pts, rad, up0) {
    const T = new V3(), N = new V3().copy(up0 || new V3(0, 1, 0)), B = new V3(); let k = 0;
    for (let i = 0; i < this.r; i++) {
      T.copy(pts[Math.min(i + 1, this.r - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize();
      N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-5) N.set(T.y, T.z, T.x); N.normalize(); B.crossVectors(T, N);
      const r = rad(i / (this.r - 1));
      for (let j = 0; j <= this.s; j++, k += 3) {
        const a = j / this.s * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = r * this.shape[j], p = pts[i];
        const x = N.x * c + B.x * s, y = N.y * c + B.y * s, z = N.z * c + B.z * s;
        this.P[k] = p.x + x * q; this.P[k + 1] = p.y + y * q; this.P[k + 2] = p.z + z * q; this.N[k] = x; this.N[k + 1] = y; this.N[k + 2] = z;
      }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
}
// Pusing vektor arah menuju sasaran dengan had sudut.
function steer(dir, want, max) {
  const an = dir.angleTo(want); if (an < 1e-4) return;
  _a.crossVectors(dir, want); if (_a.lengthSq() < 1e-8) _a.set(0, 1, 0);
  dir.applyQuaternion(_q.setFromAxisAngle(_a.normalize(), Math.min(an, max))).normalize();
}

class Megalodon {
  constructor(G) {
    this.G = G; this.name = 'Megalodon'; const g = this.g = new THREE.Group(); G.scene.add(g);
    const prof = [[0, .06, .16, .02], [.05, .5, .5, -.12], [.14, .95, .98, -.3], [.22, 1.22, 1.25, -1.05], [.38, 1.48, 1.55, -1.5], [.55, 1.2, 1.32, -1.25], [.75, .6, .72, -.66], [.92, .22, .27, -.24], [1, .1, .18, -.18]];
    const top = new THREE.Color('#43575f'), bel = new THREE.Color('#e3e8e2'), red = new THREE.Color('#7c1f22'), c = new THREE.Color();
    const body = loft(56, 28, (u, v) => { const [, w, t, b] = table(prof, u), a = v * Math.PI * 2, s = Math.sin(a), k = Math.cos(a); return [Math.sign(k) * Math.pow(Math.abs(k), .85) * w, s > 0 ? s * t : -s * b, 7 - 14 * u]; }, (u, v, p) => {
      const s = Math.sin(v * Math.PI * 2), n = fbm2(p[2] * .9 + 20, p[0] + p[1] * 2 + 20) - .5;
      if (u < .2 && s < -.35) return red;
      c.copy(top).lerp(bel, smooth(.05, -.3, s + n * .5)); c.multiplyScalar(.85 + n * .5);
      if (u > .23 && u < .33 && Math.abs(s) < .55 && (u * 100 + s * 1.5) % 2.2 < .5) c.multiplyScalar(.3); // insang
      if (Math.abs(p[1] * .6 + p[2] + .4) < .07 && s > .1 && p[0] > 0) c.set('#b9c2bf'); // parut lama
      return c;
    });
    const D = '#3b4e56', parts = [body,
      fin([0, 1.25, 1], [0, 2.5, 0], 2.6, .5, 1.7, .16, D), fin([0, .55, -4.2], [0, .6, 0], .8, .2, .5, .06, D),
      fin([1.1, -.7, 2.2], [3, -1.1, 0], 2, .4, 1.9, .16, D), fin([-1.1, -.7, 2.2], [-3, -1.1, 0], 2, .4, 1.9, .16, D),
      fin([.4, -.7, -2.6], [1, -.5, 0], .9, .2, .6, .08, D), fin([-.4, -.7, -2.6], [-1, -.5, 0], .9, .2, .6, .08, D),
      fin([0, 0, -6.5], [0, 3.1, 0], 1.5, .3, 2.1, .1, D), fin([0, 0, -6.5], [0, -2, 0], 1.4, .3, 1.2, .1, D)];
    for (let i = 0; i < 17; i++) { const a = (i / 16 - .5) * 2.7, x = Math.sin(a) * .86, z = 4.3 + Math.cos(a) * 1.95; parts.push(tooth(x, -.38 + .1 * Math.cos(a), z, true, 1.2)); parts.push(tooth(x * .86, -.34, z - .22, true, .9)); }
    this.geo = merge(parts); this.base = this.geo.attributes.position.array.slice();
    this.mat = std({ vertexColors: true, roughness: .42, side: THREE.DoubleSide });
    const mesh = lit(new THREE.Mesh(this.geo, this.mat)); mesh.frustumCulled = false; g.add(mesh);
    // rahang bawah berengsel
    const jaw = this.jaw = new THREE.Group(); jaw.position.set(0, -.5, 3.9);
    const jp = [loft(14, 16, (u, v) => { const w = lerp(1.12, .12, Math.pow(u, 2.2)), a = Math.PI + v * Math.PI; return [Math.cos(a) * w, Math.sin(a) * lerp(.62, .16, u), u * 2.35 - .1]; }, (u, v) => Math.sin(v * Math.PI) > .3 ? bel : '#8d9a9a'),
      loft(14, 6, (u, v) => { const w = lerp(1.08, .1, Math.pow(u, 2.2)); return [(v * 2 - 1) * w, -.1 - .12 * Math.sin(v * Math.PI), u * 2.3 - .1]; }, () => '#8e2a2c')];
    for (let i = 0; i < 15; i++) { const a = (i / 14 - .5) * 2.7; jp.push(tooth(Math.sin(a) * .84, .1, .35 + Math.cos(a) * 1.8, false, 1.1)); }
    jaw.add(lit(new THREE.Mesh(merge(jp), this.mat))); g.add(jaw);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 10), std({ color: '#050505', roughness: .08 })); e.position.set(s * .93, .42, 5.02); g.add(e); }
    this.pos = new V3(); this.dir = new V3(0, 0, 1); this.want = new V3(); this.hits = [0, 1, 2, 3].map(() => ({ p: new V3(), r: 1.6 })); this.reset();
  }
  reset() { this.hp = this.max = 100; this.pos.set(-45, -8, -30); this.dir.set(0, 0, 1); this.state = 'circle'; this.t = 0; this.rage = -9; this.ang = rand(6.28); this.speed = 6; this.phase = 0; this.meat = 0; this.blood = 0; this.bit = false; this.roll = 0; this.gape = 0; this.g.visible = true; }
  get threat() { return this.state === 'charge' || this.state === 'windup' ? 1 : this.state === 'circle' ? clamp((this.rage - 5) / 8, 0, .6) : 0; }
  to(s) { this.state = s; this.t = 0; this.bit = false; }
  damage(n, at) {
    const G = this.G; if (this.state === 'dead') return;
    this.hp -= n; this.blood = 6; G.fx.emit(2, at.x, at.y, at.z, 14, .5, 1.2); G.sfx.play('flesh');
    if (this.hp <= 0) { this.to('dead'); this.meat = 5; G.toast('Megalodon tumbang. Ambil dagingnya sebelum yang lain tiba!'); G.stats.kills++; return; }
    if (this.state === 'charge' || this.state === 'windup') G.toast('Serangan ditangkis!');
    if (this.state !== 'retreat') this.to('retreat');
  }
  update(dt, t) {
    const G = this.G, P = G.player, menu = G.mode === 'menu', raft = G.world.raft, hard = 1 + .14 * (G.day - 1) + (G.rescue > 0 ? .3 : 0);
    this.t += dt; this.blood = Math.max(0, this.blood - dt);
    if (this.state === 'dead') {
      this.roll = Math.min(Math.PI, this.roll + dt * 1.2); this.speed = 0; this.gape = .5;
      this.pos.y = lerp(this.pos.y, waveH(this.pos.x, this.pos.z, t) - .7, dt * .6);
      if (this.t > 75) { const c = raft.pos, a = rand(6.28); this.reset(); this.max = this.hp = 100 + 25 * G.stats.kills; this.pos.set(c.x + Math.cos(a) * 95, -14, c.z + Math.sin(a) * 95); G.toast('Seekor lagi Megalodon mengesan bau darah.', true); }
    } else {
      const inW = P.inWater && !menu, focus = inW ? P.pos : raft.pos, d = this.want.copy(focus).sub(this.pos), dist = d.length(); let turn = 1.1, v = 6, gape = .05;
      if (this.state === 'circle') {
        const R = menu ? 13 : lerp(34, 19, clamp(this.rage / 14, 0, 1)); this.ang += dt * 6.5 / R;
        const y = inW && P.under ? P.pos.y - 1.5 : -2.35;
        d.set(focus.x + Math.cos(this.ang) * R, y, focus.z + Math.sin(this.ang) * R).sub(this.pos); v = clamp(3 + d.length() * .55, 5, 12);
        this.rage += dt * (inW ? (P.sprinting ? 1.7 : 1) : .42) * (P.bleed > 0 ? 1.6 : 1) * hard;
        if (menu) this.rage = 0;
        else if (this.rage > 13 && (inW ? dist < 60 : raft.tiles.size)) { this.to('windup'); G.sfx.play('roar'); this.ram = !inW; G.toast(this.ram ? 'Megalodon menuju rakit! Tikam apabila ia hampir.' : 'Megalodon menyerang! Mengelak ke tepi atau tikam mulutnya.', true); }
      } else if (this.state === 'windup') { v = 4; turn = 2.6; gape = .25; if (this.t > 1.1) this.to('charge'); }
      else if (this.state === 'charge') {
        v = 14.5 * Math.min(1.35, hard); gape = dist < 14 ? .75 : .3; const mouth = _b.copy(this.pos).addScaledVector(this.dir, 5.4);
        if (this.ram && inW) this.ram = false;
        if (this.ram) {
          const tile = raft.target(this.pos); if (!tile) this.to('retreat');
          else {
            const w = raft.worldOf(tile); d.copy(w).sub(this.pos); d.y -= .4; turn = 2.4; const near = Math.hypot(mouth.x - w.x, mouth.z - w.z);
            if (near < 1.7) {
              const under = raft.tileAt(P.pos.x, P.pos.z) === tile && P.mode === 'raft', gone = raft.hurt(tile, 2);
              G.fx.emit(0, w.x, w.y, w.z, 60, 1.2, 4.5); G.sfx.play('crash'); G.shake(1); G.toast(gone ? 'Rakit digigit! Satu petak hilang.' : 'Rakit rosak!', true);
              if (under) P.hurt(14, 'Megalodon', this.pos); this.to('retreat');
            } else if (this.t > 7) this.to('retreat');
          }
        } else {
          // Pusingan terhad apabila dekat, supaya pemain boleh mengelak.
          turn = dist < 13 ? .3 : 1.7; if (dist > 13) d.addScaledVector(P.vel, .3);
          if (!this.bit && mouth.distanceTo(P.pos) < 2.1) { this.bit = true; P.hurt(34, 'Megalodon', this.pos); P.bleed = 12; P.vel.addScaledVector(this.dir, 9); G.fx.emit(2, P.pos.x, P.pos.y - .3, P.pos.z, 30, .7, 1.5); G.sfx.play('bite'); this.to('retreat'); }
          else if (this.t > 1 && dist < 15 && this.dir.dot(_a.copy(P.pos).sub(this.pos)) < 0 || this.t > 6 || !inW) this.to('retreat');
        }
      } else { // retreat
        v = 11; d.copy(this.pos).sub(focus).setY(0); if (d.lengthSq() < 1) d.copy(this.dir); d.normalize().multiplyScalar(20); d.y = -9 - this.pos.y;
        if (this.t > 5 || this.t > 2 && dist > 50) { this.to('circle'); this.rage = rand(-3, 2); this.ang = Math.atan2(this.pos.z - focus.z, this.pos.x - focus.x); this.hp = Math.min(this.max, this.hp + 4); }
      }
      // elak dasar laut dan bahagian bawah rakit
      const fl = terrainH(this.pos.x + this.dir.x * 7, this.pos.z + this.dir.z * 7) + 2.4; if (this.pos.y < fl) d.y += (fl - this.pos.y) * 4 + 4;
      const rd = Math.hypot(this.pos.x - raft.pos.x, this.pos.z - raft.pos.z); if (rd < 12 && raft.tiles.size && !(this.state === 'charge' && this.ram) && this.pos.y > -4.2) d.y -= 7;
      d.normalize(); d.y = clamp(d.y, -.75, .75); steer(this.dir, d.normalize(), turn * dt); this.speed = lerp(this.speed, v, 1.8 * dt);
      this.pos.addScaledVector(this.dir, this.speed * dt); this.pos.y = clamp(this.pos.y, terrainH(this.pos.x, this.pos.z) + 1.6, -1.1);
      this.roll = lerp(this.roll, 0, dt * 2); this.gape = lerp(this.gape, gape, 5 * dt);
      if (this.pos.y > -2.8 && Math.random() < dt * 22) G.fx.emit(0, this.pos.x, waveH(this.pos.x, this.pos.z, t) + .1, this.pos.z, 2, .4, .8);
      if (this.state === 'charge' && Math.random() < dt * 30) G.fx.emit(1, this.pos.x, this.pos.y, this.pos.z, 3, 1.6, 1);
      if (this.blood > 0 && Math.random() < dt * 8) G.fx.emit(2, this.pos.x, this.pos.y, this.pos.z, 1, .8, .3);
    }
    this.g.position.copy(this.pos); this.g.lookAt(_a.copy(this.pos).add(this.dir)); this.g.rotateZ(this.roll); this.jaw.rotation.x = this.gape;
    this.phase += dt * (1.2 + this.speed * .42); const P0 = this.base, A = this.geo.attributes.position.array;
    if (this.state !== 'dead') { for (let i = 0; i < A.length; i += 3) { const k = clamp((5 - P0[i + 2]) / 12, 0, 1.15); A[i] = P0[i] + Math.sin(this.phase + P0[i + 2] * .42) * k * k * 1.05; } this.geo.attributes.position.needsUpdate = true; }
    this.hits.forEach((h, i) => { h.p.copy(this.pos).addScaledVector(this.dir, 5.6 - i * 3); h.r = i === 0 ? 1.3 : i === 3 ? .9 : 1.7; });
  }
}

class NagaLaut {
  constructor(G) {
    this.G = G; this.name = 'Naga Laut'; this.N = 44; this.gap = 1.15; const c = new THREE.Color(), a = new THREE.Color('#12454a'), b = new THREE.Color('#b9a15a');
    this.pts = Array.from({ length: this.N }, () => new V3());
    this.body = new Tube(this.N, 14, (u, an) => { const k = Math.cos(an); c.copy(a).lerp(b, smooth(-.2, -.8, k)); if (Math.floor(u * 40) % 3 === 0) c.multiplyScalar(.6); if (k > .92) c.set('#c2452f'); return c; }, an => Math.cos(an) > .93 ? 1.95 : 1);
    G.scene.add(this.body.m);
    const h = this.head = new THREE.Group(); G.scene.add(h); const D = '#175156';
    const m = std({ vertexColors: true, roughness: .4, side: THREE.DoubleSide });
    const up = [loft(16, 16, (u, v) => { const w = lerp(1.15, .5, Math.pow(u, 1.5)) * (u > .95 ? .7 : 1), an = v * 6.283, s = Math.sin(an); return [Math.cos(an) * w, s > 0 ? s * lerp(1.1, .45, u) : s * .18, u * 4.2 - .6]; }, (u, v) => Math.sin(v * 6.283) < -.2 ? '#6e1c26' : D)];
    for (const s of [-1, 1]) { up.push(fin([s * .8, .5, 0], [s * 1.6, 1.8, 0], 1, .1, 2.4, .12, '#c2452f'), fin([s * .6, .8, .8], [s * .5, 1.5, 0], .5, .05, 1.6, .14, '#d8c88a')); for (let i = 0; i < 8; i++) up.push(tooth(s * lerp(.86, .4, i / 7), -.26, .9 + i * .36, true, i % 3 ? 1.3 : 2.4)); }
    h.add(lit(new THREE.Mesh(merge(up), m)));
    const j = this.jaw = new THREE.Group(); j.position.set(0, -.25, .2); const lo = [loft(12, 12, (u, v) => { const w = lerp(1, .38, u), an = v * 6.283, s = Math.sin(an); return [Math.cos(an) * w, s > 0 ? s * .05 : s * lerp(.6, .22, u), u * 3.3 - .4]; }, (u, v) => Math.sin(v * 6.283) > .1 ? '#8c2430' : '#b9a15a')];
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) lo.push(tooth(s * lerp(.74, .3, i / 6), .16, .7 + i * .36, false, i % 3 ? 1.1 : 2));
    j.add(lit(new THREE.Mesh(merge(lo), m))); h.add(j);
    const glow = this.glow = new THREE.MeshBasicMaterial({ color: '#7dffe0' });
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 8), glow); e.position.set(s * .82, .62, 1.3); h.add(e); }
    this.light = new THREE.PointLight('#4dffd8', 30, 20); this.light.position.set(0, 1, 3.5); h.add(this.light);
    this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(.12, 6, 5), glow, 60); this.dots.frustumCulled = false; G.scene.add(this.dots); this.O = new THREE.Object3D();
    this.pos = new V3(); this.dir = new V3(1, 0, 0); this.want = new V3(); this.hits = [0, 1, 2, 3, 4].map(() => ({ p: new V3(), r: 1.6 })); this.reset();
  }
  reset() { this.hp = 160; this.ang = 3.6; this.state = 'patrol'; this.t = 0; this.speed = 6; this.gape = .1; this.pos.set(Math.cos(3.6) * 135, -30, Math.sin(3.6) * 135); this.pts.forEach((p, i) => p.copy(this.pos).add(_a.set(0, 0, -i * this.gap))); this.warned = false; }
  get threat() { return this.state === 'hunt' ? 1 : 0; }
  to(s) { this.state = s; this.t = 0; }
  damage(n, at) { const G = this.G; this.hp -= n; G.fx.emit(2, at.x, at.y, at.z, 14, .5, 1.2); G.sfx.play('flesh'); if (this.hp <= 0) { this.hp = 160; this.long = true; G.toast('Naga Laut lari ke jurang untuk seketika.'); } else G.toast('Naga Laut berundur!'); this.to('retreat'); }
  update(dt, t) {
    const G = this.G, P = G.player, d = this.want, pr = Math.hypot(P.pos.x, P.pos.z); this.t += dt; let v = 6, turn = .7, gape = .08;
    const dist = this.pos.distanceTo(P.pos), prey = G.mode === 'play' && P.inWater && (P.pos.y < -20 && dist < 60 || pr > WORLD_R - 25);
    if (this.state === 'patrol') {
      this.ang += dt * .05; const x = Math.cos(this.ang) * 125, z = Math.sin(this.ang) * 125; d.set(x, terrainH(x, z) + 9 + Math.sin(t * .3) * 3, z).sub(this.pos); v = d.length() > 30 ? 10 : 6;
      if (prey && this.t > 6) { this.to('hunt'); G.sfx.play('deep'); G.toast('Naga Laut nampak anda! Naik ke permukaan.', true); }
    } else if (this.state === 'hunt') {
      v = 10.5; turn = dist < 9 ? .6 : 1.3; gape = dist < 15 ? .8 : .3; d.copy(P.pos).sub(this.pos); const m = _b.copy(this.pos).addScaledVector(this.dir, 2.6);
      if (m.distanceTo(P.pos) < 2.2) { P.hurt(42, 'Naga Laut', this.pos); P.bleed = 12; P.vel.addScaledVector(this.dir, 10); G.sfx.play('bite'); G.fx.emit(2, P.pos.x, P.pos.y, P.pos.z, 30, .7, 1.5); this.to('retreat'); }
      else if (!P.inWater || P.pos.y > -9 && pr < WORLD_R - 25 || this.t > 16) this.to('retreat');
    } else { v = 12; d.copy(this.pos).sub(P.pos).setY(0).normalize().multiplyScalar(20); d.y = -35 - this.pos.y; if (this.t > (this.long ? 40 : 7)) { this.long = false; this.to('patrol'); this.ang = Math.atan2(this.pos.z, this.pos.x); } if (Math.hypot(this.pos.x, this.pos.z) > 190) { d.x = -this.pos.x; d.z = -this.pos.z; } }
    const fl = terrainH(this.pos.x + this.dir.x * 6, this.pos.z + this.dir.z * 6) + 2.5; if (this.pos.y < fl) d.y += (fl - this.pos.y) * 5 + 6;
    d.normalize(); d.y += Math.sin(t * 1.3) * .12; steer(this.dir, d.normalize(), turn * dt); this.speed = lerp(this.speed, v, 1.5 * dt); this.pos.addScaledVector(this.dir, this.speed * dt);
    this.pos.y = clamp(this.pos.y, terrainH(this.pos.x, this.pos.z) + 1.4, -2);
    this.pts[0].copy(this.pos); for (let i = 1; i < this.N; i++) { const a = this.pts[i - 1], b = this.pts[i]; b.sub(a); if (b.lengthSq() < 1e-6) b.set(0, 0, -1); b.setLength(this.gap).add(a); b.y = Math.max(b.y, terrainH(b.x, b.z) + .8); }
    const side = _b.set(this.dir.z, 0, -this.dir.x).normalize(), vis = this.vis || (this.vis = this.pts.map(() => new V3()));
    for (let i = 0; i < this.N; i++) vis[i].copy(this.pts[i]).addScaledVector(side, Math.sin(t * 2.6 - i * .32) * Math.min(i * .06, .9));
    this.body.set(vis, u => 1.12 * (.95 + .25 * Math.sin(u * 3)) * Math.pow(1 - u, .55) + .03);
    this.head.position.copy(this.pos); this.head.lookAt(_a.copy(this.pos).add(this.dir)); this.gape = lerp(this.gape, gape, 4 * dt); this.jaw.rotation.x = this.gape;
    for (let i = 0; i < 60; i++) { const k = 2 + (i >> 1) * 1.35 | 0, p = vis[Math.min(k, this.N - 1)], r = 1.15 * Math.pow(1 - k / this.N, .55) + .05, q = vis[Math.min(k + 1, this.N - 1)]; _a.copy(q).sub(p).cross(_q0).normalize(); this.O.position.copy(p).addScaledVector(_a, (i % 2 ? 1 : -1) * r); this.O.updateMatrix(); this.dots.setMatrixAt(i, this.O.matrix); }
    this.dots.instanceMatrix.needsUpdate = true;
    this.hits.forEach((h, i) => { if (i) h.p.copy(vis[i * 5]); else h.p.copy(this.pos).addScaledVector(this.dir, 1.8); h.r = 1.5; });
  }
}
const _q0 = new V3(0, 1, 0);

class Sotong {
  constructor(G) {
    this.G = G; this.name = 'Sotong Gergasi'; const g = this.g = new THREE.Group(); G.scene.add(g); const c = new THREE.Color();
    const mat = std({ vertexColors: true, roughness: .3, side: THREE.DoubleSide, emissive: '#5a1712', emissiveIntensity: .55 }); // berpendar sedikit supaya kelihatan pada waktu malam
    const skin = (x, y) => c.set('#8f2a26').lerp(new THREE.Color('#d98a6a'), smooth(.45, .7, fbm2(x * 3 + 9, y * 1.4 + 30)));
    g.add(lit(new THREE.Mesh(merge([
      loft(26, 22, (u, v) => { const r = u < .22 ? lerp(1.5, 1.75, u / .22) : 1.95 * Math.pow(Math.max(0, 1 - Math.pow((u - .22) / .78, 1.9)), .75), a = v * 6.283; return [Math.cos(a) * r, u * 9 - 1, Math.sin(a) * r * .9]; }, (u, v) => skin(v * 4, u * 6)),
      ...[-1, 1].map(s => loft(10, 6, (u, v) => [s * (.5 + Math.sin(u * Math.PI) * 2.6 * v), 4.6 + u * 3.6, -.3 + .25 * v * Math.sin(u * 9)], () => '#7a211f'))]), mat)));
    this.eye = new THREE.MeshBasicMaterial({ color: '#ffd23a' });
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.52, 16, 12), this.eye); e.position.set(s * 1.25, .45, 1.05); const p = new THREE.Mesh(new THREE.BoxGeometry(.62, .2, .3), std({ color: '#000000' })); p.position.set(s * 1.36, .45, 1.45); p.rotation.y = s * .5; const b = lit(new THREE.Mesh(colored(new THREE.TorusGeometry(.56, .14, 8, 16), '#6b1a1a'), mat)); b.position.copy(e.position); b.rotation.y = s * .75; g.add(e, p, b); }
    this.R = 20; this.arms = Array.from({ length: 8 }, (_, i) => { const tube = new Tube(this.R, 9, (u, a) => Math.cos(a) < -.55 ? (Math.floor(u * 38) % 2 ? '#f3d3c0' : '#c98d7b') : skin(a * 1.2, u * 9), undefined, mat); G.scene.add(tube.m); return { tube, i, pts: Array.from({ length: this.R }, () => new V3()), tip: new V3(0, -30, 0), slam: 0, tile: null, ph: i * 1.7 }; });
    this.pos = new V3(); this.hits = Array.from({ length: 26 }, () => ({ p: new V3(0, -99, 0), r: .75 })); this.reset();
  }
  reset() { this.hp = 90; this.state = 'hidden'; this.t = 0; this.cool = 3; this.done = -1; this.pos.set(0, -45, 0); this.grab = false; this.show(false); }
  show(v) { this.g.visible = v; for (const a of this.arms) a.tube.m.visible = v; }
  get threat() { return this.state === 'attack' ? .8 : 0; }
  damage(n, at, k) { const G = this.G; this.hp -= n * (k === 0 ? 1.5 : 1); G.fx.emit(2, at.x, at.y, at.z, 12, .4, 1.4); G.sfx.play('flesh'); if (this.grab) { this.grab = false; this.cool = 4; G.toast('Anda terlepas!'); } if (this.hp <= 0 && this.state !== 'leave') { this.state = 'leave'; this.t = 0; this.done = G.day; G.toast('Sotong Gergasi mengalah dan tenggelam semula.'); G.world.add('kelapa', this.pos.x + 3, this.pos.z, true); } }
  update(dt, t) {
    const G = this.G, P = G.player, raft = G.world.raft; this.t += dt; const night = U.uDay.value < .3;
    if (this.state === 'hidden') {
      this.show(false); if (!night || G.mode !== 'play' || this.done === G.day || !raft.tiles.size) { this.t = 0; return; }
      if (this.t > 14) { this.state = 'attack'; this.t = 0; this.hp = 90 + 15 * (G.day - 1); this.side = rand(6.28); this.pos.set(raft.pos.x + Math.cos(this.side) * 8.5, -22, raft.pos.z + Math.sin(this.side) * 8.5); this.show(true); G.sfx.play('deep'); G.toast('Sotong Gergasi naik dari bawah! Tikam sesungutnya.', true); G.shake(.6); }
      return;
    }
    const wy = waveH(this.pos.x, this.pos.z, t);
    if (this.state === 'attack') { this.pos.y = lerp(this.pos.y, wy + 1.5, dt * .9); if (!night) { this.state = 'leave'; this.done = G.day; this.t = 0; G.toast('Matahari terbit. Sotong Gergasi berundur.'); } }
    else { this.pos.y -= dt * 5; this.grab = false; if (this.t > 6) { this.state = 'hidden'; this.t = 0; this.show(false); return; } }
    const face = Math.atan2(raft.pos.x - this.pos.x, raft.pos.z - this.pos.z); this.g.position.copy(this.pos); this.g.rotation.set(-.32 + Math.sin(t * .8) * .05, face, Math.sin(t * .6) * .07, 'YXZ');
    this.cool -= dt; const up = this.state === 'attack' && this.pos.y > -3;
    if (up && this.cool < 0 && !this.grab) {
      const near = P.inWater && P.pos.distanceTo(this.pos) < 11, a = this.arms[Math.floor(rand(8))];
      if (near) { this.grab = true; this.arm = a; this.cool = 6; G.toast('Sesungut membelit anda! Tikam untuk lepas.', true); G.sfx.play('bite'); }
      else if (raft.tiles.size) { a.slam = 1.7; const l = [...raft.tiles.values()].filter(q => q.i || q.j); a.tile = P.mode === 'raft' && Math.random() < .5 ? raft.tileAt(P.pos.x, P.pos.z) : l.length ? l[Math.floor(rand(l.length))] : raft.target(this.pos); this.cool = Math.max(1.8, 3.6 - G.day * .3); }
    }
    if (this.grab) { if (!P.inWater) this.grab = false; else { P.hurt(7 * dt, 'Sotong Gergasi', null, true); P.vel.add(_a.copy(this.pos).setY(-4).sub(P.pos).setLength(dt * 9)); } }
    const fx = Math.sin(face), fz = Math.cos(face), root = new V3(), c1 = new V3(), c2 = new V3(), want = new V3(); let hi = 0;
    this.hits[hi].r = 1.9; this.hits[hi++].p.copy(this.pos).setY(this.pos.y + 1); this.hits[hi].r = 1.5; this.hits[hi++].p.copy(this.pos).setY(this.pos.y + 3.2);
    for (const a of this.arms) {
      const s = (a.i - 3.5) / 3.5, w = t * .9 + a.ph; const out = s + Math.sign(s) * .35; root.set(this.pos.x + fz * s * 1.6 + fx * .5, this.pos.y - 1.1, this.pos.z - fx * s * 1.6 + fz * .5);
      const reach = 5.2 + Math.sin(w * .7) * 1.2; want.set(this.pos.x + fz * out * 7 + fx * reach, this.pos.y + 2.4 + Math.sin(w) * 1.7, this.pos.z - fx * out * 7 + fz * reach); let k = 2.4, arch = 3.2;
      if (this.grab && this.arm === a) { want.copy(P.pos); want.y -= .7; k = 9; arch = .5; }
      else if (a.slam > 0 && a.tile) {
        const q = raft.worldOf(a.tile), b = a.slam; a.slam -= dt; if (b > .55) { want.set(q.x, q.y + 6, q.z); k = 4; } else { want.set(q.x, q.y + .3, q.z); k = 16; }
        if (b > .3 && a.slam <= .3 && raft.tiles.has(raft.key(a.tile.i, a.tile.j))) { const near = P.mode === 'raft' && Math.hypot(P.pos.x - q.x, P.pos.z - q.z) < 1.8, gone = raft.hurt(a.tile, 1); G.fx.emit(0, q.x, q.y, q.z, 40, 1, 3.5); G.sfx.play('crash'); G.shake(.7); if (gone) G.toast('Satu petak rakit dihancurkan!', true); if (near) P.hurt(16, 'Sotong Gergasi', this.pos); }
      }
      a.tip.lerp(want, Math.min(1, k * dt)); c1.copy(root).lerp(a.tip, .25); c1.y += arch * .5; c1.x += fz * out * 2.6; c1.z -= fx * out * 2.6; c2.copy(root).lerp(a.tip, .75); c2.y += arch;
      for (let i = 0; i < this.R; i++) { const u = i / (this.R - 1), v = 1 - u, p = a.pts[i]; p.set(0, 0, 0).addScaledVector(root, v * v * v).addScaledVector(c1, 3 * v * v * u).addScaledVector(c2, 3 * v * u * u).addScaledVector(a.tip, u * u * u); const wv = Math.sin(t * 2.4 - u * 7 + a.ph) * u * .35; p.x += fz * wv; p.z -= fx * wv; }
      a.tube.set(a.pts, u => .5 * Math.pow(1 - u, .8) + .06 + (u > .8 ? .1 * Math.sin((u - .8) * 15.7) : 0), _a.set(fx * .3, 1, fz * .3).clone());
      for (const q of [8, 13, 18]) this.hits[hi++].p.copy(a.pts[q]);
    }
  }
}
