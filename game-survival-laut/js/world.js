// Dunia: dasar laut, rumpai, batu, bangkai kapal, ikan, barang dan rakit.
'use strict';
function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const vh = (x, z) => { let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
function noise2(x, z) {
  const i = Math.floor(x), j = Math.floor(z); let u = x - i, v = z - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v);
  return lerp(lerp(vh(i, j), vh(i + 1, j), u), lerp(vh(i, j + 1), vh(i + 1, j + 1), u), v);
}
const fbm2 = (x, z) => noise2(x, z) * .55 + noise2(x * 2.1 + 9, z * 2.1) * .28 + noise2(x * 4.3, z * 4.3 + 5) * .17;
const WORLD_R = 210;
function terrainH(x, z) {
  const r = Math.hypot(x, z);
  let h = -15 - r * .125 - 40 * smooth(150, 260, r) + (fbm2(x * .028 + 40, z * .028 + 7) - .5) * 17;
  h += Math.pow(Math.max(0, noise2(x * .05 + 3, z * .05 + 80) - .62) * 2.6, 2) * 12;
  return Math.min(h, -9);
}

const std = (o) => new THREE.MeshStandardMaterial({ roughness: .85, metalness: 0, ...o });
function colored(geo, hex) {
  const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
}
function place(geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  return geo.applyMatrix4(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(1, 1, 1)));
}
function merge(list) {
  const P = [], N = [], C = [];
  for (let g of list) {
    if (g.index) g = g.toNonIndexed();
    const n = g.attributes.position.count;
    for (const v of g.attributes.position.array) P.push(v);
    for (const v of g.attributes.normal.array) N.push(v);
    if (g.attributes.color) for (const v of g.attributes.color.array) C.push(v); else for (let i = 0; i < n * 3; i++) C.push(1);
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return o;
}
// Permukaan parametrik: fn(u,v) memberi [x,y,z], col(u,v,p) memberi warna.
function loft(nu, nv, fn, col) {
  const P = [], C = [], I = [], c = new THREE.Color();
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const p = fn(i / nu, j / nv); P.push(...p);
    if (col) { c.set(col(i / nu, j / nv, p)); C.push(c.r, c.g, c.b); }
    if (i < nu && j < nv) { const a = i * (nv + 1) + j; I.push(a, a + 1, a + nv + 1, a + 1, a + nv + 2, a + nv + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I); g.computeVertexNormals(); return g;
}
const box = (w, h, d, hex, ...at) => place(colored(new THREE.BoxGeometry(w, h, d), hex), ...at);
const cyl = (r1, r2, h, hex, ...at) => place(colored(new THREE.CylinderGeometry(r1, r2, h, 10), hex), ...at);

function makeShip(P) {
  const hull = loft(24, 16, (u, v) => {
    const s = v * 2 - 1, w = 3.2 * Math.min(1, Math.pow((1 - u) * 2.3, .62) + .02) * (u < .1 ? .82 + u * 1.8 : 1), up = 1.4 * u * u;
    return [Math.sign(s) * Math.pow(Math.abs(s), .55) * w * (.75 + .25 * Math.abs(s)), -2.6 * (1 - Math.pow(Math.abs(s), 2.2)) + 1.2 * Math.pow(Math.abs(s), 2.2) + up, (u - .5) * 20];
  }, (u, v, p) => p[1] > .75 + u * u ? P.trim : p[1] > -.5 ? P.hull : P.keel);
  const parts = [hull,
    box(5.4, .2, 15.5, P.deck, 0, .7, -1.8), box(3.8, 2.6, 4.6, P.cabin, 0, 2.1, -4), box(3.95, .8, 3.2, P.glass, 0, 2.6, -3.4), box(4.4, .22, 5.4, P.trim, 0, 3.5, -4),
    cyl(.45, .55, 2, P.hull, 0, 4.4, -5.4), cyl(.11, .16, 7.5, P.mast, 0, 4.4, 2), cyl(.07, .07, 5, P.mast, 0, 6.2, 4, 1.1), box(1.7, .9, 1.7, P.box, 1, 1.2, 5), box(1.3, 1.1, 1.5, P.box, -1.3, 1.2, 3.4)];
  const m = new THREE.Mesh(merge(parts), std({ vertexColors: true, side: THREE.DoubleSide }));
  m.castShadow = m.receiveShadow = true; return m;
}
const WRECK_PAL = { hull: '#5b4a3c', trim: '#7d5a3e', keel: '#46281c', deck: '#4d4a3a', cabin: '#77806f', glass: '#0b1a1c', mast: '#4b4438', box: '#6b5534' };
const RESCUE_PAL = { hull: '#e8501a', trim: '#f4f4ee', keel: '#7a1d10', deck: '#8b9a94', cabin: '#f4f4ee', glass: '#12323c', mast: '#f0f0ea', box: '#e8501a' };

const WRECKS = [{ a: .5, r: 48 }, { a: 2.7, r: 88 }, { a: 4.6, r: 122 }].map(w => { const x = Math.cos(w.a) * w.r, z = Math.sin(w.a) * w.r; return { x, z, y: terrainH(x, z) }; });

const ITEM = {
  kayu: { name: 'Papan kayu', give: { kayu: 2 } },
  tong: { name: 'Tong bekalan', give: null },
  kelapa: { name: 'Kelapa', give: { makanan: 1, air: 1 } },
  besi: { name: 'Besi buruk', give: { besi: 2 } },
  ubat: { name: 'Peti ubat', give: { ubat: 1 } },
  radio: { name: 'Komponen radio', give: { radio: 1 } }
};
const LABEL = { kayu: 'kayu', besi: 'besi', makanan: 'makanan', air: 'air', ubat: 'ubat', radio: 'komponen radio' };

class World {
  constructor(scene) {
    this.scene = scene; const R = rng(77);
    // dasar laut
    const g = new THREE.PlaneGeometry(620, 620, 170, 170).rotateX(-Math.PI / 2), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    const sand = new THREE.Color('#dccb98'), rock = new THREE.Color('#5d6455'), weed = new THREE.Color('#7d8a55');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = terrainH(x, z); p.setY(i, h);
      const sl = Math.hypot(terrainH(x + 2, z) - h, terrainH(x, z + 2) - h) / 2;
      c.copy(sand).lerp(weed, smooth(.5, .7, fbm2(x * .06, z * .06 + 30)) * .7).lerp(rock, smooth(.35, .75, sl)); c.toArray(col, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x2 = cv.getContext('2d'), im = x2.createImageData(256, 256);
    for (let i = 0; i < 65536; i++) { const x = i % 256, y = i >> 8, v = 205 + 22 * Math.sin((y + 7 * Math.sin(x * Math.PI / 64)) * Math.PI / 16) + R() * 34 - 12; im.data.set([v, v, v, 255], i * 4); }
    x2.putImageData(im, 0, 0);
    const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(110, 110); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const ground = new THREE.Mesh(g, std({ vertexColors: true, map: tex, roughness: 1 })); ground.receiveShadow = true; scene.add(ground);

    // tumbuhan dan batu, secara instanced
    const O = new THREE.Object3D(), tint = new THREE.Color();
    const scatter = (geo, mat, n, fn) => { const m = new THREE.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) { O.rotation.set(0, R() * 6.28, 0); O.scale.setScalar(1); tint.set(fn(O, i)); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, tint); } m.frustumCulled = false; scene.add(m); return m; };
    const spot = (o, min, max, sink = .2) => { const a = R() * 6.28, r = lerp(min, max, Math.sqrt(R())); o.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); o.position.y = terrainH(o.position.x, o.position.z) - sink; };
    const kelpG = new THREE.PlaneGeometry(.55, 1, 1, 9).translate(0, .5, 0);
    { const q = kelpG.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i); q.setX(i, q.getX(i) * (1 - y * .7) + Math.sin(y * 14) * .09); } }
    const kelpM = std({ side: THREE.DoubleSide, color: '#ffffff' });
    kelpM.onBeforeCompile = s => { s.uniforms.uT = U.uT; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip=instanceMatrix[3].xyz;float kb=position.y*position.y*1.7;transformed.x+=sin(uT*.9+ip.x*.3+position.y*2.5)*kb;transformed.z+=cos(uT*.7+ip.z*.3+position.y*2.)*kb;`); };
    const beds = Array.from({ length: 26 }, () => { const a = R() * 6.28, r = 14 + R() * 140; return [Math.cos(a) * r, Math.sin(a) * r]; });
    scatter(kelpG, kelpM, 1300, (o, i) => { const b = beds[i % 26], a = R() * 6.28, r = R() * 9; const x = b[0] + Math.cos(a) * r, z = b[1] + Math.sin(a) * r, y = terrainH(x, z); o.position.set(x, y - .2, z); o.scale.set(1 + R(), Math.min(4 + R() * 9, -y - 2), 1 + R()); return ['#5f7d2c', '#7c8f2f', '#3f6b35'][i % 3]; });
    const rockG = new THREE.IcosahedronGeometry(1, 2);
    { const q = rockG.attributes.position, v = new V3(); for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); v.multiplyScalar(.75 + .5 * fbm2(v.x * 1.6 + v.y * 2 + 9, v.z * 1.6 - v.y + 4)); q.setXYZ(i, v.x, v.y * .75, v.z); } rockG.computeVertexNormals(); }
    scatter(rockG, std({}), 190, o => { spot(o, 10, 200, .3); const s = 1 + Math.pow(R(), 4) * 8; o.scale.set(s, s * (.7 + R() * .8), s); return R() < .5 ? '#6d7468' : '#857c6a'; }).castShadow = true;
    const branch = merge(Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, t = i ? .25 + (i % 3) * .22 : 0; return new THREE.CylinderGeometry(.06, .15, 1.5, 6).translate(0, .75, 0).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.cos(a) * t, 0, Math.sin(a) * t))); }));
    scatter(branch, std({}), 260, (o, i) => { spot(o, 6, 120); o.scale.setScalar(.7 + R() * 1.6); return ['#ff7a5c', '#ffb14a', '#e85c8a', '#c9e0d0'][i % 4]; });
    const dome = new THREE.SphereGeometry(1, 14, 8, 0, 6.29, 0, 1.6).scale(1, .7, 1);
    scatter(dome, std({}), 150, (o, i) => { spot(o, 6, 120, .05); o.scale.setScalar(.4 + R() * 1.1); return ['#d9a05b', '#b8573f', '#8f9f5a'][i % 3]; });

    this.wrecks = WRECKS.map((w, i) => { const m = makeShip(WRECK_PAL); m.position.set(w.x, w.y + 1.3, w.z); m.rotation.set(.12 - i * .1, i * 2.1 + .4, .38 - i * .3); scene.add(m); return m; });

    // ikan
    const fg = merge([
      loft(8, 8, (u, v) => { const r = Math.sin(Math.PI * Math.pow(u, .8)) * .13 + .008, a = v * 6.283; return [Math.cos(a) * r * .5, Math.sin(a) * r, (.5 - u) * .62]; }, (u, v, p) => p[1] > .02 ? '#ffffff' : '#fff6d8'),
      colored(new THREE.BufferGeometry().setFromPoints([new V3(0, 0, -.26), new V3(0, .16, -.46), new V3(0, -.16, -.46)]), '#ffffff'),
      colored(new THREE.BufferGeometry().setFromPoints([new V3(0, .1, .08), new V3(0, .2, -.08), new V3(0, .07, -.14)]), '#ffffff')].map(q => { if (!q.attributes.normal) q.computeVertexNormals(); return q; }));
    const NF = this.NF = 150; this.fishMesh = new THREE.InstancedMesh(fg, std({ side: THREE.DoubleSide, roughness: .35, vertexColors: true }), NF); this.fishMesh.frustumCulled = false; scene.add(this.fishMesh);
    this.schools = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 6.28 + .4, r = 12 + i * 11; return { p: new V3(Math.cos(a) * r, -5 - i, Math.sin(a) * r), h: a, scare: 0 }; });
    this.fish = Array.from({ length: NF }, (_, i) => { this.fishMesh.setColorAt(i, tint.set(['#ffb52e', '#5fd0e8', '#ff6b4a', '#dfe9ea', '#f7e04d', '#7fb0ff'][i % 6])); return { s: i % 6, o: new V3(rand(-3, 3), rand(-1.6, 1.6), rand(-3, 3)), p: new V3(0, -8, 0), d: new V3(0, 0, 1), ph: rand(6), sc: rand(1.1, 2), dead: 0 }; });
    this._O = O;

    // barang
    const M = std({ vertexColors: true, roughness: .7 });
    this.itemGeo = {
      kayu: merge([box(1.9, .12, .34, '#a8773f', 0, 0, .2, 0, .05), box(1.7, .12, .3, '#8a5c2e', 0, .03, -.2, 0, -.08)]),
      tong: merge([cyl(.4, .4, 1.05, '#1f7fb5', 0, 0, 0, 0, 0, 1.57), cyl(.42, .42, .08, '#e8e8df', .28, 0, 0, 0, 0, 1.57), cyl(.42, .42, .08, '#e8e8df', -.28, 0, 0, 0, 0, 1.57)]),
      kelapa: merge([colored(new THREE.SphereGeometry(.24, 10, 8), '#6b8f2a'), place(colored(new THREE.SphereGeometry(.22, 10, 8), '#7a5a30'), .36, -.02, .1)]),
      besi: merge([box(.9, .1, .5, '#b06a3a', 0, .05, 0, .2, .3), cyl(.07, .07, 1.2, '#8d9797', 0, .18, 0, 0, 0, 1.4), box(.35, .3, .35, '#a4532a', .3, .15, .2)]),
      ubat: merge([box(.6, .4, .42, '#f4f4ee'), box(.3, .1, .44, '#d8301c', 0, 0, 0), box(.1, .3, .44, '#d8301c')]),
      radio: merge([box(.6, .42, .36, '#ffd23c'), cyl(.03, .03, .8, '#dddddd', .22, .5, 0), box(.38, .2, .38, '#1b2b30')])
    };
    this.itemMat = M; this.items = [];
    this.raft = new Raft(scene);
  }
  reset() {
    for (const i of this.items) this.scene.remove(i.m);
    this.items = [];
    for (let i = 0; i < 26; i++) this.addFloat(true);
    const R = rng(5);
    for (let i = 0; i < 34; i++) { const a = R() * 6.28, r = 8 + R() * 110; this.add('besi', Math.cos(a) * r, Math.sin(a) * r); }
    WRECKS.forEach((w, i) => {
      const r = this.add('radio', w.x + 4.6, w.z + 1.5); r.radio = i; r.m.scale.setScalar(1.5);
      r.m.add(Object.assign(new THREE.PointLight('#ffcf40', 14, 14), {}));
      this.add('ubat', w.x - 4.5, w.z - 3); for (let k = 0; k < 4; k++) this.add('besi', w.x + rand(-9, 9), w.z + rand(-9, 9));
    });
    this.raft.reset();
  }
  add(type, x, z, float = false) {
    const m = new THREE.Mesh(this.itemGeo[type], this.itemMat); m.rotation.y = rand(6.28); m.position.set(x, float ? 0 : terrainH(x, z) + .3, z);
    const it = { type, m, float }; this.items.push(it); this.scene.add(m); return it;
  }
  addFloat(anywhere) {
    const q = Math.random(), t = q < .55 ? 'kayu' : q < .8 ? 'kelapa' : 'tong', c = this.raft.pos, a = anywhere ? rand(6.28) : rand(2.2, 4.2), r = anywhere ? rand(7, 60) : rand(50, 65);
    return this.add(t, c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, true);
  }
  remove(it) { this.scene.remove(it.m); this.items.splice(this.items.indexOf(it), 1); }
  update(dt, t, player) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i], p = it.m.position;
      if (it.float) {
        p.x += .42 * dt; p.z += .12 * dt; p.y = waveH(p.x, p.z, t) + .02;
        it.m.rotation.x = Math.sin(t * 1.1 + i) * .12; it.m.rotation.z = Math.cos(t * .9 + i) * .12;
        if (p.x - this.raft.pos.x > 72) { this.remove(it); this.addFloat(false); }
      } else if (it.type === 'radio') { it.m.rotation.y += dt; it.m.children[0].intensity = 8 + 8 * Math.sin(t * 4); }
    }
    for (const s of this.schools) {
      s.h += Math.sin(t * .2 + s.p.y * 3) * dt * .5; const r = Math.hypot(s.p.x, s.p.z);
      if (r > 85) s.h = Math.atan2(-s.p.z, -s.p.x);
      if (s.p.distanceTo(player) < 5) s.scare = 1.2; s.scare = Math.max(0, s.scare - dt);
      const v = s.scare > 0 ? 3.2 : 1.1; s.p.x += Math.cos(s.h) * v * dt; s.p.z += Math.sin(s.h) * v * dt;
      s.p.y = clamp(-5 - 3 * Math.sin(t * .05 + s.p.y * .01), terrainH(s.p.x, s.p.z) + 2.5, -2.5);
    }
    const O = this._O, tgt = new V3(), d = new V3();
    this.fish.forEach((f, i) => {
      if (f.dead > 0) { f.dead -= dt; O.scale.setScalar(0); O.position.set(0, -50, 0); }
      else {
        const s = this.schools[f.s], a = t * .5 + f.ph; tgt.set(s.p.x + f.o.x + Math.cos(a) * 1.4, s.p.y + f.o.y, s.p.z + f.o.z + Math.sin(a) * 1.4);
        d.copy(tgt).sub(f.p); if (d.length() > 25) f.p.copy(tgt); f.p.addScaledVector(d, Math.min(1, 1.4 * dt)); d.y *= .5; if (d.lengthSq() > 1e-4) f.d.lerp(d.normalize(), Math.min(1, 4 * dt));
        O.position.copy(f.p); O.scale.setScalar(f.sc); O.up.set(0, 1, 0); O.lookAt(tgt.copy(f.p).add(f.d)); O.rotateY(Math.sin(t * 11 + f.ph) * .22);
      }
      O.updateMatrix(); this.fishMesh.setMatrixAt(i, O.matrix);
    });
    this.fishMesh.instanceMatrix.needsUpdate = true;
    this.raft.update(dt, t);
  }
}

const TILE = 2;
class Raft {
  constructor(scene) {
    this.scene = scene; this.g = new THREE.Group(); scene.add(this.g); this.pos = new V3(); this.tiles = new Map(); this.kick = 0; this.sx = 0; this.sz = 0;
    const R = rng(9), parts = [];
    for (let i = 0; i < 5; i++) parts.push(box(TILE / 5 - .035, .13, TILE - .03, ['#b98a50', '#a57641', '#c79a5e', '#936636'][Math.floor(R() * 4)], (i - 2) * TILE / 5, 0, (R() - .5) * .08));
    parts.push(box(TILE, .14, .16, '#6d4a26', 0, -.13, .65), box(TILE, .14, .16, '#6d4a26', 0, -.13, -.65), cyl(.27, .27, 1.7, '#e8501a', -.5, -.42, 0, 1.57), cyl(.27, .27, 1.7, '#1f7fb5', .5, -.42, 0, 1.57));
    this.tileGeo = merge(parts); this.mat = std({ vertexColors: true });
    const top = this.top = new THREE.Group();
    const sail = loft(10, 10, (u, v) => [(u - .5) * 2.3, 1.5 + v * 1.9, Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * .4 + .1], (u) => Math.floor(u * 4.99) % 2 ? '#f2ead6' : '#e8501a');
    const body = new THREE.Mesh(merge([cyl(.06, .09, 3.9, '#7a5630', 0, 1.95, 0), cyl(.04, .04, 2.5, '#7a5630', 0, 3.4, .05, 0, 0, 1.57), cyl(.04, .04, 2.5, '#7a5630', 0, 1.5, .05, 0, 0, 1.57), box(.8, .55, .5, '#7f8b8a', -.62, .34, -.55), box(.5, .26, .06, '#142a2e', -.62, .42, -.28), cyl(.02, .02, 1.2, '#cfd6d4', -.95, 1.1, -.6)]), std({ vertexColors: true }));
    const sm = new THREE.Mesh(sail, std({ vertexColors: true, side: THREE.DoubleSide }));
    const still = new THREE.Mesh(merge([cyl(.34, .4, .6, '#1f7fb5', .62, .37, -.5), place(colored(new THREE.ConeGeometry(.42, .4, 12), '#d5f2f2'), .62, .86, -.5)]), std({ vertexColors: true, roughness: .4 }));
    this.lamp = new THREE.PointLight('#ffb566', 0, 22, 1.6); this.lamp.position.set(.3, 2.9, .4);
    this.bulb = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffd9a0' })); this.bulb.position.copy(this.lamp.position);
    top.add(body, sm, still, this.lamp, this.bulb); for (const m of [body, sm, still]) m.castShadow = m.receiveShadow = true;
    this.g.add(top);
  }
  key(i, j) { return i + ',' + j; }
  reset() { for (const t of [...this.tiles.values()]) this.g.remove(t.m); this.tiles.clear(); this.pos.set(0, 0, 0); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) this.addTile(i, j); }
  addTile(i, j) { const m = new THREE.Mesh(this.tileGeo, this.mat); m.position.set(i * TILE, 0, j * TILE); m.castShadow = m.receiveShadow = true; this.g.add(m); this.tiles.set(this.key(i, j), { i, j, m, hp: i || j ? 2 : 6 }); this.top.visible = this.tiles.has('0,0'); }
  tileAt(x, z, pad = 0) {
    if (!pad) return this.tiles.get(this.key(Math.round((x - this.pos.x) / TILE), Math.round((z - this.pos.z) / TILE)));
    for (const t of this.tiles.values()) if (Math.abs(x - this.pos.x - t.i * TILE) < TILE / 2 + pad && Math.abs(z - this.pos.z - t.j * TILE) < TILE / 2 + pad) return t;
  }
  deckY(x, z) { return this.pos.y + .07 + (x - this.pos.x) * this.sx + (z - this.pos.z) * this.sz; }
  worldOf(t, out = new V3()) { out.set(this.pos.x + t.i * TILE, 0, this.pos.z + t.j * TILE); out.y = this.deckY(out.x, out.z); return out; }
  // Petak paling hampir dengan titik; petak tengah hanya jika tiada yang lain.
  target(p) { let b = null, bd = 1e9; for (const t of this.tiles.values()) { const w = this.worldOf(t), d = w.distanceTo(p) + (t.i || t.j ? 0 : 1000); if (d < bd) { bd = d; b = t; } } return b; }
  hurt(t, n) { t.hp -= n; this.kick = .5; t.m.rotation.z = rand(-.12, .12); if (t.hp > 0) return false; this.g.remove(t.m); this.tiles.delete(this.key(t.i, t.j)); this.top.visible = this.tiles.has('0,0'); return true; }
  // Tempat kosong terbaik di hadapan pemain, bersambung dengan rakit.
  freeSpot(x, z) {
    let b = null, bd = 1e9;
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
      if (this.tiles.has(this.key(i, j)) || ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(o => this.tiles.has(this.key(i + o[0], j + o[1])))) continue;
      const d = Math.hypot(this.pos.x + i * TILE - x, this.pos.z + j * TILE - z); if (d < bd) { bd = d; b = [i, j]; }
    }
    return b;
  }
  update(dt, t) {
    const { x, z } = this.pos, e = 2.4, a = waveH(x + e, z, t), b = waveH(x - e, z, t), c = waveH(x, z + e, t), d = waveH(x, z - e, t);
    this.kick = Math.max(0, this.kick - dt * .6); const k = Math.sin(t * 13) * this.kick * .22;
    this.pos.y = (a + b + c + d) / 4 + .42; this.sx = (a - b) / (2 * e) * .8 + k; this.sz = (c - d) / (2 * e) * .8 + k * .6;
    this.g.position.copy(this.pos); this.g.rotation.set(-Math.atan(this.sz), 0, Math.atan(this.sx));
    const n = 1 - U.uDay.value; this.lamp.intensity = 26 * n * (this.top.visible ? 1 : 0);
  }
}
