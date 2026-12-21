// The mountain world used by scenes 1, 3, 4 and 5: sky, layered ranges,
// sea of cloud, rainforest canopy, the ridge trail, the summit, fog cards,
// sunrise light and floating dust.
import * as THREE from 'three';
import { height, ridgeCoords, ridgePoint, CLOUD_Y, RIDGE } from './terrain.js';
import { mulberry32, fbm2, smoothstep } from './noise.js';
import { Athlete } from './athlete.js';

export const SUN_DIR = new THREE.Vector3(-0.651, 0.17, -0.758).normalize();
export const FORWARD = new THREE.Vector3(-RIDGE.x, 0, -RIDGE.z); // towards the summit
export const RIGHT = new THREE.Vector3(-FORWARD.z, 0, FORWARD.x);
export const HEADING = Math.atan2(FORWARD.x, FORWARD.z);

const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = p.xyww;
  }
`;
const SKY_FRAG = /* glsl */ `
  varying vec3 vDir;
  uniform vec3 sunDir, zenith, horizon, sunCol, haze;
  uniform sampler2D noiseTex;
  uniform float time;
  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    float sd = max(dot(d, sunDir), 0.0);
    vec3 col = mix(horizon, zenith, pow(smoothstep(-0.02, 0.55, h), 0.45));
    float band = pow(1.0 - clamp(abs(h - 0.02), 0.0, 1.0), 9.0);
    col += sunCol * band * (0.03 + 0.8 * pow(sd, 3.0));
    col += sunCol * (pow(sd, 30.0) * 0.5 + pow(sd, 300.0) * 4.0 + smoothstep(0.9993, 0.99965, sd) * 30.0);
    // high cirrus streaks catching the sunrise
    vec2 cp = d.xz / max(h + 0.12, 0.05) * 0.18 + vec2(time * 0.002, 0.0);
    float c = texture2D(noiseTex, cp * vec2(0.6, 2.4)).r;
    float cir = smoothstep(0.5, 0.78, c) * smoothstep(0.02, 0.2, h) * (1.0 - smoothstep(0.45, 0.8, h));
    col = mix(col, mix(haze, sunCol * 1.6, pow(sd, 2.0)), cir * 0.55);
    col = mix(col, haze * 0.7, smoothstep(0.0, -0.25, h));
    gl_FragColor = vec4(col, 1.0);
  }
`;

const CLOUD_VERT = /* glsl */ `
  varying vec3 vW;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const CLOUD_FRAG = /* glsl */ `
  varying vec3 vW;
  uniform sampler2D noiseTex;
  uniform float time, opacity, seed, fogDen;
  uniform vec3 lit, shade, fogCol, camPos, sunDir;
  void main() {
    vec2 p = vW.xz / 2600.0 + seed;
    float n = texture2D(noiseTex, p + vec2(time * 0.0016, time * 0.0009)).r;
    float n2 = texture2D(noiseTex, p * 3.3 - vec2(time * 0.0035, -time * 0.001)).g;
    float n3 = texture2D(noiseTex, p * 9.0 + vec2(time * 0.006, 0.0)).r;
    float dens = smoothstep(0.34, 0.66, n * 0.62 + n2 * 0.3 + n3 * 0.14);
    vec3 v = normalize(vW - camPos);
    float toward = pow(max(dot(v, sunDir), 0.0), 6.0);
    vec3 col = mix(shade, lit, 0.35 + 0.65 * n2) + lit * toward * 0.45 * (1.0 - dens * 0.5);
    float dist = length(vW - camPos);
    float fog = 1.0 - exp(-dist * fogDen);
    col = mix(col, fogCol, fog * 0.75);
    float edge = 1.0 - smoothstep(9000.0, 14000.0, length(vW.xz));
    gl_FragColor = vec4(col, dens * opacity * edge);
  }
`;

const DUST_VERT = /* glsl */ `
  attribute vec4 seed;
  uniform float time, size, pr;
  uniform vec3 box;
  varying float vA;
  void main() {
    vec3 p = seed.xyz * box;
    p.x += sin(time * 0.3 + seed.w * 6.28) * 0.25 + time * 0.12;
    p.y += time * (0.03 + seed.w * 0.05) + sin(time * 0.7 + seed.w * 12.0) * 0.08;
    p.z += cos(time * 0.25 + seed.w * 3.0) * 0.2;
    p = mod(p + box * 0.5, box) - box * 0.5;
    p.z -= box.z * 0.5 + 0.3;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = size * pr * (0.4 + seed.w) / -mv.z;
    vA = smoothstep(0.0, 1.2, -mv.z) * (0.4 + 0.6 * fract(seed.w * 7.3));
  }
`;
const DUST_FRAG = /* glsl */ `
  uniform sampler2D map;
  uniform vec3 color;
  uniform float opacity;
  varying float vA;
  void main() {
    float a = texture2D(map, gl_PointCoord).a;
    gl_FragColor = vec4(color * 2.2, a * vA * opacity);
  }
`;

export function createDust(dotTex, count = 700, color = 0xffd2a0) {
  const rnd = mulberry32(99);
  const g = new THREE.BufferGeometry();
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count * 4; i++) seeds[i] = i % 4 === 3 ? rnd() : rnd() - 0.5;
  g.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const m = new THREE.ShaderMaterial({
    vertexShader: DUST_VERT, fragmentShader: DUST_FRAG, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      time: { value: 0 }, size: { value: 26 }, pr: { value: 1 }, box: { value: new THREE.Vector3(6, 4, 9) },
      map: { value: dotTex }, color: { value: new THREE.Color(color) }, opacity: { value: 0.55 },
    },
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  return pts;
}

function terrainMesh() {
  const N = 300, EXT = 13000;
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array((N + 1) * (N + 1) * 3);
  const idx = [];
  for (let j = 0; j <= N; j++) {
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * 2 - 1, b = (j / N) * 2 - 1;
      const x = Math.sign(a) * Math.pow(Math.abs(a), 1.85) * EXT;
      const z = Math.sign(b) * Math.pow(Math.abs(b), 1.85) * EXT;
      const k = (j * (N + 1) + i) * 3;
      pos[k] = x; pos[k + 1] = height(x, z); pos[k + 2] = z;
    }
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  colorTerrain(g);
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.95, metalness: 0,
    polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = false;
  return mesh;
}

function colorTerrain(g, trail = false) {
  const p = g.attributes.position, n = g.attributes.normal;
  const col = new Float32Array(p.count * 3);
  const forest = new THREE.Color(0.03, 0.075, 0.038), forest2 = new THREE.Color(0.06, 0.12, 0.05);
  const moss = new THREE.Color(0.13, 0.15, 0.06), rock = new THREE.Color(0.2, 0.185, 0.165);
  const dirt = new THREE.Color(0.24, 0.16, 0.095), tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = n.getY(i);
    const v = fbm2(x / 90, z / 90, 3) * 0.5 + 0.5;
    tmp.copy(forest).lerp(forest2, v);
    tmp.lerp(moss, smoothstep(860, 990, y) * 0.7);
    tmp.lerp(rock, smoothstep(0.5, 0.25, ny) * 0.8 + smoothstep(990, 1008, y) * 0.5);
    if (trail) {
      const { p: pp } = ridgeCoords(x, z);
      const w = 1 - smoothstep(0.45, 1.1 + fbm2(x / 3, z / 3, 2) * 0.4, Math.abs(pp));
      tmp.lerp(dirt, w * 0.92);
      const speck = fbm2(x * 1.7, z * 1.7, 2);
      tmp.multiplyScalar(0.85 + speck * 0.35);
    }
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

// Detailed ground strip along the ridge where the athletes walk.
function trailPatch(s0, s1, halfW) {
  const NS = 220, NP = 90;
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array((NS + 1) * (NP + 1) * 3);
  const idx = [];
  for (let j = 0; j <= NS; j++) for (let i = 0; i <= NP; i++) {
    const s = s0 + (s1 - s0) * (j / NS);
    const pp = (i / NP * 2 - 1);
    const p = Math.sign(pp) * Math.pow(Math.abs(pp), 1.6) * halfW;
    const { x, z } = ridgePoint(s, p);
    const k = (j * (NP + 1) + i) * 3;
    const micro = fbm2(x * 0.9, z * 0.9, 3) * 0.06 + fbm2(x * 0.15, z * 0.15, 2) * 0.12;
    pos[k] = x; pos[k + 1] = height(x, z) + 0.05 + micro * smoothstep(0.4, 1.4, Math.abs(p)); pos[k + 2] = z;
  }
  for (let j = 0; j < NS; j++) for (let i = 0; i < NP; i++) {
    const a = j * (NP + 1) + i, b = a + 1, c = a + NP + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  colorTerrain(g, true);
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
  mesh.receiveShadow = true;
  return mesh;
}

function instanced(geo, mat, list, cast = false) {
  const m = new THREE.InstancedMesh(geo, mat, list.length);
  const o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((it, i) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
    o.scale.set(it.sx, it.sy, it.sz);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    c.setRGB(it.r, it.g, it.b);
    m.setColorAt(i, c);
  });
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

export class MountainWorld {
  constructor({ noiseTex, cloudTex, dotTex, torsoTex, sleeveTexR, sleeveTexL, knitNormal }) {
    const scene = (this.scene = new THREE.Scene());
    this.fogColor = new THREE.Color(0x5f6d8d);
    scene.fog = new THREE.FogExp2(this.fogColor, 0.00011);
    scene.background = null;

    // Sky
    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(30000, 32, 16),
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: {
          sunDir: { value: SUN_DIR }, zenith: { value: new THREE.Color(0x0b2350) }, horizon: { value: new THREE.Color(0x5d7398) },
          sunCol: { value: new THREE.Color(0xff9c55) }, haze: { value: new THREE.Color(0x52607e) },
          noiseTex: { value: noiseTex }, time: { value: 0 },
        },
      })
    );
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -10;
    scene.add(this.sky);

    // Light
    this.sun = new THREE.DirectionalLight(0xffc08a, 3.4);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = sc.bottom = -9; sc.right = sc.top = 9; sc.near = 1; sc.far = 300;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0x9db4e0, 0x3a3826, 1.25);
    scene.add(this.hemi);
    this.fill = new THREE.DirectionalLight(0xa8bdff, 0.9);
    scene.add(this.fill, this.fill.target);

    // Ranges + detail
    this.terrain = terrainMesh();
    scene.add(this.terrain);
    this.patch = trailPatch(470, 700, 70);
    scene.add(this.patch);

    // Sea of cloud: three stacked translucent layers read as volume
    this.clouds = [];
    [[-26, 0.0, 0.85], [0, 0.31, 0.75], [24, 0.67, 0.55]].forEach(([dy, seed, op], i) => {
      const m = new THREE.ShaderMaterial({
        vertexShader: CLOUD_VERT, fragmentShader: CLOUD_FRAG, transparent: true, depthWrite: false, fog: false,
        uniforms: {
          noiseTex: { value: noiseTex }, time: { value: 0 }, opacity: { value: op }, seed: { value: seed },
          lit: { value: new THREE.Color(0xd8c4b0) }, shade: { value: new THREE.Color(0x3d4868) },
          fogCol: { value: this.fogColor }, fogDen: { value: 0.00009 }, camPos: { value: new THREE.Vector3() }, sunDir: { value: SUN_DIR },
        },
      });
      const c = new THREE.Mesh(new THREE.PlaneGeometry(30000, 30000, 1, 1), m);
      c.rotation.x = -Math.PI / 2;
      c.position.y = CLOUD_Y + dy;
      c.renderOrder = 2 + i;
      scene.add(c);
      this.clouds.push(c);
    });

    this._forest();
    this._trailDressing();
    this._summit();
    this._fogCards(cloudTex);

    // Athletes: the hero + a crew of three
    const kit = { torsoTex, sleeveTexR, sleeveTexL, knitNormal };
    this.hero = new Athlete({ ...kit, pack: false, skin: 0x8a5a3c, cap: 0x15171b, tights: 0x15171a, accent: 0xd8262c });
    this.crew = [
      new Athlete({ ...kit, pack: true, skin: 0xb07a55, cap: 0xd8262c, tights: 0x1b1e24, accent: 0xd8262c }),
      new Athlete({ ...kit, pack: true, skin: 0x6e4630, cap: 0x2a3140, tights: 0x121417, accent: 0x2f6bd8 }),
      new Athlete({ ...kit, pack: true, skin: 0x9c6a48, cap: 0xe8e4dc, tights: 0x1a1c20, accent: 0xd8262c }),
    ];
    scene.add(this.hero.root, ...this.crew.map((c) => c.root));

    this.dust = createDust(dotTex, 650);
    scene.add(this.dust);
    this._v = new THREE.Vector3();
  }

  _forest() {
    const rnd = mulberry32(11), list = [];
    for (let i = 0; i < 26000 && list.length < 11000; i++) {
      const r = 300 + Math.pow(rnd(), 0.8) * 5200, a = rnd() * Math.PI * 2;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const y = height(x, z);
      if (y < CLOUD_Y - 40 || y > 830) continue;
      const { s, p } = ridgeCoords(x, z);
      if (s > 380 && s < 760 && Math.abs(p) < 60) continue;
      const k = 6 + rnd() * 8, g = 0.08 + rnd() * 0.07;
      list.push({ x, y: y + k * 0.1, z, sx: k, sy: k * (0.5 + rnd() * 0.3), sz: k, ry: rnd() * 6, r: g * 0.5, g, b: g * 0.4 });
    }
    const m = instanced(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), list);
    this.scene.add(m);
  }

  _trailDressing() {
    const rnd = mulberry32(23);
    const shrubs = [], rocks = [], crowns = [], trunks = [];
    for (let i = 0; i < 2600; i++) {
      const s = 470 + rnd() * 230;
      const side = rnd() < 0.5 ? -1 : 1;
      const p = side * (1.3 + Math.pow(rnd(), 1.5) * 62);
      const { x, z } = ridgePoint(s, p);
      const y = height(x, z);
      const k = (0.25 + rnd() * 0.75) * (1 + Math.abs(p) * 0.03);
      const red = rnd() < 0.07;
      const g = 0.035 + rnd() * 0.06;
      shrubs.push({ x, y: y + k * 0.2, z, sx: k * 1.2, sy: k * 0.75, sz: k, ry: rnd() * 6,
        r: red ? 0.35 : g * 0.5, g: red ? 0.02 : g, b: red ? 0.015 : g * 0.35 });
    }
    for (let i = 0; i < 160; i++) {
      const s = 470 + rnd() * 230, p = (rnd() < 0.5 ? -1 : 1) * (0.9 + rnd() * 18);
      const { x, z } = ridgePoint(s, p);
      const k = 0.15 + Math.pow(rnd(), 2) * 1.1, v = 0.09 + rnd() * 0.05;
      rocks.push({ x, y: height(x, z) + k * 0.15, z, sx: k * 1.3, sy: k * 0.7, sz: k, rx: rnd(), ry: rnd() * 6, r: v, g: v * 0.95, b: v * 0.88 });
    }
    for (let i = 0; i < 320; i++) {
      const s = 470 + rnd() * 230, p = (rnd() < 0.5 ? -1 : 1) * (4 + rnd() * 60);
      const { x, z } = ridgePoint(s, p);
      const y = height(x, z), hgt = 3 + rnd() * 4.5;
      trunks.push({ x, y: y + hgt / 2, z, sx: 0.12, sy: hgt, sz: 0.12, rz: (rnd() - 0.5) * 0.3, r: 0.05, g: 0.035, b: 0.025 });
      const k = 1.6 + rnd() * 2.2, g = 0.03 + rnd() * 0.04;
      crowns.push({ x, y: y + hgt, z, sx: k * 1.3, sy: k * 0.7, sz: k * 1.2, ry: rnd() * 6, r: g * 0.5, g, b: g * 0.4 });
    }
    const leaf = new THREE.MeshStandardMaterial({ roughness: 0.85 });
    this.scene.add(instanced(new THREE.IcosahedronGeometry(1, 1), leaf, shrubs, true));
    this.scene.add(instanced(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), rocks, true));
    this.scene.add(instanced(new THREE.CylinderGeometry(0.6, 1, 1, 6), new THREE.MeshStandardMaterial({ roughness: 1 }), trunks, true));
    this.scene.add(instanced(new THREE.IcosahedronGeometry(1, 1), leaf, crowns, true));
  }

  _summit() {
    const rnd = mulberry32(51), rocks = [];
    const top = height(0, 0);
    this.summitY = top + 0.62;
    rocks.push({ x: 0, y: top + 0.05, z: 0, sx: 1.6, sy: 0.6, sz: 1.3, ry: 0.4, r: 0.12, g: 0.115, b: 0.1 });
    for (let i = 0; i < 46; i++) {
      const a = rnd() * Math.PI * 2, r = 1.8 + Math.pow(rnd(), 1.3) * 16;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const k = 0.3 + Math.pow(rnd(), 2) * 1.6, v = 0.085 + rnd() * 0.05;
      rocks.push({ x, y: height(x, z) + k * 0.1, z, sx: k * 1.3, sy: k * 0.8, sz: k, rx: rnd(), ry: rnd() * 6, r: v, g: v * 0.96, b: v * 0.9 });
    }
    const shr = [];
    for (let i = 0; i < 260; i++) {
      const a = rnd() * Math.PI * 2, r = 2.5 + Math.pow(rnd(), 0.8) * 40;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const k = 0.3 + rnd() * 0.8, g = 0.03 + rnd() * 0.05, red = rnd() < 0.08;
      shr.push({ x, y: height(x, z) + k * 0.15, z, sx: k * 1.2, sy: k * 0.7, sz: k, r: red ? 0.32 : g * 0.6, g: red ? 0.02 : g, b: red ? 0.015 : g * 0.35 });
    }
    // summit marker pillar
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.25, 0.32), new THREE.MeshStandardMaterial({ color: 0xbfbab0, roughness: 0.8 }));
    pillar.position.set(2.6, height(2.6, -2.2) + 0.6, -2.2);
    pillar.rotation.y = 0.5;
    pillar.castShadow = pillar.receiveShadow = true;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.12, 0.33), new THREE.MeshStandardMaterial({ color: 0xc8262c, roughness: 0.6 }));
    band.position.y = 0.45;
    pillar.add(band);
    this.scene.add(pillar);
    this.scene.add(instanced(new THREE.DodecahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), rocks, true));
    this.scene.add(instanced(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 0.85 }), shr, true));
  }

  _fogCards(tex) {
    const rnd = mulberry32(77);
    this.cards = [];
    const add = (x, y, z, k, op) => {
      const m = new THREE.SpriteMaterial({ map: tex, color: 0xdfe4f0, transparent: true, opacity: op, depthWrite: false, fog: true });
      const sp = new THREE.Sprite(m);
      sp.position.set(x, y, z);
      sp.scale.set(k, k * 0.55, 1);
      sp.userData = { x, y, z, sp: 0.6 + rnd() * 1.2, ph: rnd() * 6 };
      this.scene.add(sp);
      this.cards.push(sp);
    };
    // drifting mist on the ridge flanks
    for (let i = 0; i < 26; i++) {
      const s = 480 + rnd() * 220, p = (rnd() < 0.5 ? -1 : 1) * (14 + rnd() * 50);
      const { x, z } = ridgePoint(s, p);
      add(x, height(x, z) + 6 + rnd() * 14, z, 40 + rnd() * 50, 0.45);
    }
    // mist below the summit
    for (let i = 0; i < 22; i++) {
      const a = rnd() * Math.PI * 2, r = 40 + rnd() * 160;
      add(Math.cos(a) * r, 960 + rnd() * 40, Math.sin(a) * r, 60 + rnd() * 90, 0.5);
    }
    // big banks over the cloud sea for the aerial
    for (let i = 0; i < 30; i++) {
      const s = 900 + rnd() * 5000, p = (rnd() - 0.5) * 4000;
      const { x, z } = ridgePoint(s, p);
      add(x, CLOUD_Y + 30 + rnd() * 120, z, 900 + rnd() * 1300, 0.55);
    }
  }

  trailGround(s, p = 0) {
    const { x, z } = ridgePoint(s, p);
    return this._v.set(x, height(x, z) + 0.05, z).clone();
  }

  /** place an athlete on the ridge trail */
  placeOnTrail(a, s, p, yaw = 0) {
    const g = this.trailGround(s, p);
    a.root.position.copy(g);
    a.root.rotation.set(0, HEADING + yaw, 0);
    a.root.visible = true;
  }

  hideAthletes() {
    this.hero.root.visible = false;
    this.crew.forEach((c) => (c.root.visible = false));
  }

  /** per-frame environment update (time in seconds, camera for this shot) */
  update(t, camera, opts = {}) {
    this.sky.material.uniforms.time.value = t;
    this.sky.position.copy(camera.position);
    for (const c of this.clouds) {
      c.material.uniforms.time.value = t + 40;
      c.material.uniforms.camPos.value.copy(camera.position);
    }
    for (const sp of this.cards) {
      const u = sp.userData;
      sp.position.x = u.x + Math.sin(t * 0.05 * u.sp + u.ph) * 6 + t * u.sp * 1.5;
      sp.position.y = u.y + Math.sin(t * 0.13 + u.ph) * 1.5;
    }
    this.scene.fog.density = opts.fog ?? 0.00011;
    // dust rides with the camera
    this.dust.position.copy(camera.position);
    this.dust.quaternion.copy(camera.quaternion);
    this.dust.material.uniforms.time.value = t;
    this.dust.material.uniforms.opacity.value = opts.dust ?? 0.5;
    this.dust.visible = (opts.dust ?? 0.5) > 0;
    // shadow frustum follows the subject
    const focus = opts.shadowFocus || camera.position;
    this.sun.position.copy(focus).addScaledVector(SUN_DIR, 120);
    this.sun.target.position.copy(focus);
    this.sun.intensity = opts.sun ?? 3.4;
    // camera-side fill light so the jersey reads against the sunrise
    camera.getWorldDirection(this._v);
    this.fill.position.copy(camera.position).addScaledVector(this._v, -10).add(new THREE.Vector3(0, 4, 0));
    this.fill.target.position.copy(camera.position).addScaledVector(this._v, 10);
    this.fill.intensity = opts.fill ?? 0.9;
  }
}
