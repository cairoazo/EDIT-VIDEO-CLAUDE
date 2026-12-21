// Procedural textures (generated once at boot, deterministic).
import * as THREE from 'three';
import { mulberry32 } from './noise.js';

const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
};

// ── Athletic mesh knit: height + normal maps (tileable) ─────────────
export function makeKnitMaps(size = 256) {
  const H = new Float32Array(size * size);
  const cols = 8, rows = 10;
  const cw = size / cols, rh = size / rows;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let d = 1e9;
      const r = Math.floor(y / rh);
      for (let rr = r - 1; rr <= r + 1; rr++) {
        const off = (((rr % rows) + rows) % 2) * cw * 0.5;
        const cy = (rr + 0.5) * rh;
        const c = Math.floor((x - off) / cw);
        for (let cc = c - 1; cc <= c + 1; cc++) {
          const cx = (cc + 0.5) * cw + off;
          const dx = x - cx, dy = (y - cy) * 1.15;
          d = Math.min(d, Math.hypot(dx, dy));
        }
      }
      // perforation + yarn ribs
      const hole = Math.min(1, Math.max(0, (d - cw * 0.16) / (cw * 0.2)));
      const rib = 0.5 + 0.5 * Math.sin((x + y * 0.5) * Math.PI * 2 / (cw / 3));
      H[y * size + x] = hole * (0.82 + 0.18 * rib);
    }
  }
  const hC = canvas(size, size), nC = canvas(size, size);
  const hI = hC.getContext('2d').createImageData(size, size);
  const nI = nC.getContext('2d').createImageData(size, size);
  const at = (x, y) => H[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const h = at(x, y);
      hI.data[i] = hI.data[i + 1] = hI.data[i + 2] = h * 255; hI.data[i + 3] = 255;
      const dx = (at(x + 1, y) - at(x - 1, y)) * 3.2;
      const dy = (at(x, y + 1) - at(x, y - 1)) * 3.2;
      const l = Math.hypot(dx, dy, 1);
      nI.data[i] = (-dx / l * 0.5 + 0.5) * 255;
      nI.data[i + 1] = (dy / l * 0.5 + 0.5) * 255;
      nI.data[i + 2] = (1 / l * 0.5 + 0.5) * 255;
      nI.data[i + 3] = 255;
    }
  }
  hC.getContext('2d').putImageData(hI, 0, 0);
  nC.getContext('2d').putImageData(nI, 0, 0);
  const mk = (c, srgb) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return t;
  };
  return { height: mk(hC, false), normal: mk(nC, false) };
}

// ── Tileable value-noise fbm in R, G (for clouds and fog) ───────────
export function makeNoiseTexture(size = 256, seed = 7) {
  const rnd = mulberry32(seed);
  const data = new Uint8Array(size * size * 4);
  const lattices = [4, 8, 16, 32, 64].map((p) => {
    const g = new Float32Array(p * p);
    for (let i = 0; i < g.length; i++) g[i] = rnd();
    return { p, g };
  });
  const sample = ({ p, g }, u, v) => {
    const x = u * p, y = v * p;
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = x - x0, fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const G = (a, b) => g[((b % p) + p) % p * p + ((a % p) + p) % p];
    const a = G(x0, y0) + (G(x0 + 1, y0) - G(x0, y0)) * sx;
    const b = G(x0, y0 + 1) + (G(x0 + 1, y0 + 1) - G(x0, y0 + 1)) * sx;
    return a + (b - a) * sy;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      let r = 0, gg = 0, amp = 0.5, n = 0;
      lattices.forEach((L, i) => {
        r += sample(L, u, v) * amp;
        gg += sample(L, (u + 0.37) % 1, (v + 0.61) % 1) * amp;
        n += amp; amp *= 0.55;
        void i;
      });
      const k = (y * size + x) * 4;
      data[k] = (r / n) * 255;
      data[k + 1] = (gg / n) * 255;
      data[k + 2] = 0; data[k + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

// ── Soft cloud puff sprite ───────────────────────────────────────────
export function makeCloudSprite(seed = 3) {
  const s = 256, c = canvas(s, s), g = c.getContext('2d');
  const rnd = mulberry32(seed);
  for (let i = 0; i < 46; i++) {
    const a = rnd() * Math.PI * 2, r = Math.pow(rnd(), 0.7) * s * 0.26;
    const x = s / 2 + Math.cos(a) * r, y = s / 2 + Math.sin(a) * r * 0.62;
    const rad = s * (0.08 + rnd() * 0.16);
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(255,255,255,${0.16 + rnd() * 0.12})`);
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, s, s);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeDotSprite() {
  const s = 64, c = canvas(s, s), g = c.getContext('2d');
  const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
  return new THREE.CanvasTexture(c);
}

// ── Jersey silhouette mask + inflated height field ───────────────────
export function makeOutlineMask(outline, w, h, scale = 1) {
  const c = canvas(Math.round(w * scale), Math.round(h * scale));
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff';
  g.beginPath();
  outline.forEach(([x, y], i) => (i ? g.lineTo(x * scale, y * scale) : g.moveTo(x * scale, y * scale)));
  g.closePath(); g.fill();
  return c;
}

// Returns a function (u,v)->[0..1] : 0 on the outline, rising towards the centre.
export function makeInflation(outline, w, h) {
  const sc = 0.2, c = makeOutlineMask(outline, w, h, sc);
  const W = c.width, Hh = c.height;
  const src = c.getContext('2d').getImageData(0, 0, W, Hh).data;
  let a = new Float32Array(W * Hh), b = new Float32Array(W * Hh);
  const inside = new Float32Array(W * Hh);
  for (let i = 0; i < W * Hh; i++) inside[i] = a[i] = src[i * 4] / 255;
  const R = 5;
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      let s = 0, n = 0;
      for (let k = -R; k <= R; k++) { const xx = x + k; if (xx >= 0 && xx < W) { s += a[y * W + xx]; n++; } }
      b[y * W + x] = s / n;
    }
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      let s = 0, n = 0;
      for (let k = -R; k <= R; k++) { const yy = y + k; if (yy >= 0 && yy < Hh) { s += b[yy * W + x]; n++; } }
      a[y * W + x] = s / n;
    }
  }
  return (u, v) => {
    const x = Math.min(W - 1, Math.max(0, Math.round(u * (W - 1))));
    const y = Math.min(Hh - 1, Math.max(0, Math.round((1 - v) * (Hh - 1))));
    const i = y * W + x;
    // keep only the inside, normalise so the chest is ~1
    return inside[i] > 0.5 ? Math.max(0, (a[i] - 0.5) * 2) : 0;
  };
}

// ── Wrap-around torso texture for the athletes ───────────────────────
// [ back (wearer's left half) | front | back (wearer's right half) ] so that
// a lathe with phiStart = PI shows the front print on +Z.
export function makeTorsoTexture(frontImg, backImg) {
  const W = 2048, H = 1024, c = canvas(W, H), g = c.getContext('2d');
  const x0 = 127, x1 = 488, y0 = 18, y1 = 768; // torso column inside the crops
  const cw = x1 - x0, mid = x0 + cw / 2;
  g.drawImage(backImg, mid, y0, x1 - mid, y1 - y0, 0, 0, W * 0.25, H);
  g.drawImage(frontImg, x0, y0, cw, y1 - y0, W * 0.25, 0, W * 0.5, H);
  g.drawImage(backImg, x0, y0, mid - x0, y1 - y0, W * 0.75, 0, W * 0.25, H);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function makeCropTexture(img, [x, y, w, h], outW = 256, outH = 512) {
  const c = canvas(outW, outH), g = c.getContext('2d');
  g.drawImage(img, x, y, w, h, 0, 0, outW, outH);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

// Studio floor: subtle radial falloff
export function makeRadialTexture(inner = '#ffffff', outer = 'rgba(255,255,255,0)') {
  const s = 256, c = canvas(s, s), g = c.getContext('2d');
  const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Images are requested CORS-clean first (needed for WebGL when the page is served
// from a sandboxed origin), then plainly as a fallback.
export function loadImage(url) {
  const tryLoad = (cors) => new Promise((res, rej) => {
    const im = new Image();
    if (cors) im.crossOrigin = 'anonymous';
    im.onload = () => res(im);
    im.onerror = () => rej(new Error('Could not load ' + url));
    im.src = url;
  });
  return tryLoad(true).catch(() => tryLoad(false));
}
