// The mountain: one analytic height function shared by the far terrain,
// the detailed trail patch, the athletes' feet and the camera rigs.
import { fbm2, ridged2, smoothstep, lerp } from './noise.js';

export const SUMMIT = { x: 0, z: 0 };
// Direction of the summit ridge, from the summit outward (towards the camera side).
export const RIDGE = (() => { const x = 0.48, z = 0.877, l = Math.hypot(x, z); return { x: x / l, z: z / l }; })();
export const CLOUD_Y = 330;

// s = distance along the ridge from the summit, p = signed offset across it
export function ridgeCoords(x, z) {
  return { s: x * RIDGE.x + z * RIDGE.z, p: -x * RIDGE.z + z * RIDGE.x };
}
export function ridgePoint(s, p = 0) {
  return { x: RIDGE.x * s - RIDGE.z * p, z: RIDGE.z * s + RIDGE.x * p };
}

// Height of the walking line along the ridge: steep near the summit, a gentle
// shoulder between s≈300 and 650 (where the athletes walk), steep again below.
const TRAIL = (() => {
  const t = new Float32Array(4001);
  let h = 1000;
  for (let i = 0; i <= 4000; i++) {
    t[i] = h;
    const s = i;
    const shoulder = smoothstep(250, 330, s) * (1 - smoothstep(640, 720, s));
    h -= 0.55 - 0.45 * shoulder;
  }
  return t;
})();
export function trailHeight(s) {
  const c = Math.min(4000, Math.max(0, s));
  const i = Math.floor(Math.min(3999, c)), f = c - i;
  return TRAIL[i] + (TRAIL[i + 1] - TRAIL[i]) * f;
}

// smooth maximum: blends two landforms without a hard crease
function smax(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
}

// A spur ridge radiating from the summit
function spur(x, z, ax, az, top, slope, width, seed) {
  const s = x * ax + z * az, p = -x * az + z * ax;
  if (s < 0) return -1e4;
  const ap = Math.abs(p);
  const jag = fbm2(x / 260 + seed, z / 260 - seed, 4);
  return top - slope * s - width * Math.pow(ap, 1.17) * (1 + 0.35 * jag) + jag * 40 * smoothstep(20, 140, ap);
}

const SPURS = [
  [-0.93, 0.36, 960, 0.38, 1.25, 3.3],
  [-0.35, -0.94, 990, 0.30, 1.15, 7.1],
  [0.82, -0.57, 940, 0.42, 1.3, 1.9],
  [-0.70, -0.71, 900, 0.36, 1.2, 5.5],
].map(([x, z, ...r]) => { const l = Math.hypot(x, z); return [x / l, z / l, ...r]; });

export function height(x, z) {
  const r2 = x * x + z * z, r = Math.sqrt(r2);
  // Rolling rainforest ranges everywhere
  let h = ridged2(x / 1700 + 3.1, z / 1700 - 1.7) * 470 + fbm2(x / 380, z / 380, 4) * 45 - 120;
  h += ridged2(x / 3200 - 7.3, z / 3200 + 2.2, 5) * 380 * smoothstep(2200, 5200, r);
  // Summit massif
  const cone = 1012 - 1.25 * Math.pow(r, 1.1) + fbm2(x / 200, z / 200, 4) * 40 * smoothstep(40, 200, r);
  h = smax(h, cone, 60);
  for (const sp of SPURS) h = smax(h, spur(x, z, ...sp), 50);
  // Main ridge carrying the trail
  const { s, p } = ridgeCoords(x, z);
  if (s > -50) {
    const ap = Math.abs(p);
    const jag = fbm2(x / 240 + 9.2, z / 240 - 4.4, 4);
    const ridge = trailHeight(Math.max(s, 0)) - 0.9 * Math.pow(ap, 1.16) * (1 + 0.3 * jag) + jag * 35 * smoothstep(25, 150, ap) + fbm2(x / 110, z / 110, 4) * 30 * smoothstep(30, 120, ap);
    h = smax(h, ridge, 50);
    // flatten the walking line itself
    const w = Math.exp(-(p * p) / (2 * 9 * 9)) * smoothstep(40, 120, s) * (1 - smoothstep(1300, 1600, s));
    h = lerp(h, trailHeight(s) + fbm2(x / 30, z / 30, 3) * 0.8, w);
  }
  // Rounded rocky summit
  const sw = Math.exp(-r2 / (2 * 45 * 45));
  h = lerp(h, 1012 - r2 * 0.006 + fbm2(x / 18, z / 18, 3) * 2, sw);
  return h;
}
