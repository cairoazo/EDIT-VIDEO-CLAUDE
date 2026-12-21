// Sound design. The whole 30-second mix is synthesised once in an
// OfflineAudioContext (deterministic, no copyrighted material), then played
// back from any offset in sync with the timeline. External files listed in
// config.AUDIO are mixed in, and can replace the procedural layers.
import { AUDIO, FILM } from './config.js';
import { mulberry32 } from './noise.js';

const SR = 44100;
const LEN = FILM.duration + 0.5;

function noiseBuffer(ctx, seconds, seed) {
  const rnd = mulberry32(seed);
  const b = ctx.createBuffer(2, Math.floor(SR * seconds), SR);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
  }
  return b;
}

function impulse(ctx, seconds, decay, seed) {
  const rnd = mulberry32(seed);
  const n = Math.floor(SR * seconds);
  const b = ctx.createBuffer(2, n, SR);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < n; i++) d[i] = (rnd() * 2 - 1) * Math.pow(1 - i / n, decay);
  }
  return b;
}

async function fetchDecode(ctx, url) {
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    return await ctx.decodeAudioData(await r.arrayBuffer());
  } catch { return null; }
}

/** Build the soundtrack. Returns an AudioBuffer. */
export async function renderSoundtrack() {
  const ctx = new OfflineAudioContext(2, Math.floor(SR * LEN), SR);
  const muted = new Set();
  const external = [];
  for (const cue of [...AUDIO.cues, { ...AUDIO.music, replaces: ['atmos', 'fabric', 'perc', 'build', 'climax', 'brand'] }]) {
    if (!cue.use || !cue.file) continue;
    const buf = await fetchDecode(ctx, cue.file);
    if (!buf) { console.warn('[audio] could not load', cue.file); continue; }
    external.push({ buf, at: cue.at || 0, gain: cue.gain ?? 1 });
    (cue.replaces || []).forEach((r) => muted.add(r));
  }

  const NOISE = noiseBuffer(ctx, 4, 1234);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 3.5; comp.attack.value = 0.004; comp.release.value = 0.22;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.9, 0);
  master.gain.setValueAtTime(0.9, 29.0);
  master.gain.linearRampToValueAtTime(0.0, 30.0);
  master.connect(comp).connect(ctx.destination);
  const verb = ctx.createConvolver();
  verb.buffer = impulse(ctx, 3.8, 2.6, 77);
  const verbOut = ctx.createGain();
  verbOut.gain.value = 0.55;
  verb.connect(verbOut).connect(master);

  const bus = (name, sendAmt = 0.2) => {
    const g = ctx.createGain();
    g.gain.value = muted.has(name) ? 0 : 1;
    g.connect(master);
    const s = ctx.createGain();
    s.gain.value = muted.has(name) ? 0 : sendAmt;
    g.connect(s).connect(verb);
    return g;
  };

  const noise = (dest, t0, dur, { type = 'bandpass', f0 = 800, f1 = f0, q = 1, gain = 0.3, attack = 0.01, release = 0.1, curve = 'exp' } = {}) => {
    const src = ctx.createBufferSource();
    src.buffer = NOISE; src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t0);
    if (curve === 'exp') f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    else f.frequency.linearRampToValueAtTime(f1, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + attack);
    g.gain.setValueAtTime(gain, Math.max(t0 + attack, t0 + dur - release));
    g.gain.linearRampToValueAtTime(0, t0 + dur);
    src.connect(f).connect(g).connect(dest);
    src.start(t0, (t0 * 7.31) % 3.5);
    src.stop(t0 + dur + 0.05);
    return { f, g };
  };

  const tone = (dest, t0, dur, { type = 'sine', f0 = 60, f1 = f0, gain = 0.5, attack = 0.005, decay = dur, detune = 0 } = {}) => {
    const o = ctx.createOscillator();
    o.type = type; o.detune.value = detune;
    o.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + Math.min(dur, decay));
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    o.connect(g).connect(dest);
    o.start(t0); o.stop(t0 + dur + 0.05);
    return g;
  };

  const kick = (dest, t, gain = 0.9, low = 42) => {
    tone(dest, t, 0.55, { f0: 120, f1: low, gain, decay: 0.12 });
    noise(dest, t, 0.04, { type: 'highpass', f0: 2500, gain: gain * 0.25, attack: 0.001, release: 0.03 });
  };
  const tom = (dest, t, gain = 0.7, f = 90) => {
    tone(dest, t, 0.9, { f0: f * 1.6, f1: f, gain, decay: 0.2 });
    noise(dest, t, 0.25, { type: 'lowpass', f0: 600, f1: 200, gain: gain * 0.3, attack: 0.002, release: 0.2 });
  };
  const snare = (dest, t, gain = 0.45) => {
    noise(dest, t, 0.22, { type: 'bandpass', f0: 2200, f1: 1600, q: 0.8, gain, attack: 0.001, release: 0.2 });
    tone(dest, t, 0.18, { f0: 220, f1: 160, gain: gain * 0.6 });
  };
  const whoosh = (dest, t, dur = 0.45, gain = 0.35, up = true) =>
    noise(dest, t, dur, { type: 'bandpass', f0: up ? 250 : 3500, f1: up ? 4200 : 300, q: 1.4, gain, attack: dur * 0.7, release: dur * 0.3 });
  const chord = (dest, t, dur, notes, gain = 0.06, cutoff = 1600, attack = 0.6) => {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = cutoff; f.Q.value = 0.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1, t + attack);
    g.gain.setValueAtTime(1, t + dur - 1.2);
    g.gain.linearRampToValueAtTime(0, t + dur);
    f.connect(g).connect(dest);
    for (const n of notes) for (const d of [-9, 0, 8]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth'; o.frequency.value = 440 * Math.pow(2, (n - 69) / 12); o.detune.value = d;
      const og = ctx.createGain(); og.gain.value = gain;
      o.connect(og).connect(f);
      o.start(t); o.stop(t + dur + 0.05);
    }
    return f;
  };

  // ── 00:00 atmosphere: wind + deep drone ─────────────────────
  const atmos = bus('atmos', 0.25);
  {
    const duck = ctx.createGain();
    duck.connect(atmos);
    const w = noise(duck, 0, 30, { type: 'bandpass', f0: 380, f1: 260, q: 0.6, gain: 0.32, attack: 2.2, release: 3, curve: 'lin' });
    [[3, 620], [6, 300], [10, 520], [14, 340], [18, 700], [22, 420], [26, 300]].forEach(([t, f]) => w.f.frequency.linearRampToValueAtTime(f, t));
    duck.gain.setValueAtTime(1, 0);
    duck.gain.setValueAtTime(1, 12.5);
    duck.gain.linearRampToValueAtTime(0.4, 14);
    duck.gain.setValueAtTime(0.4, 19.9);
    duck.gain.linearRampToValueAtTime(0.95, 20.4);
    duck.gain.linearRampToValueAtTime(0.15, 25.5);
    const dr = ctx.createBiquadFilter();
    dr.type = 'lowpass'; dr.frequency.value = 320;
    const dg = ctx.createGain();
    dg.gain.setValueAtTime(0, 0);
    dg.gain.linearRampToValueAtTime(0.22, 2.5);
    dg.gain.setValueAtTime(0.22, 19.5);
    dg.gain.linearRampToValueAtTime(0.0, 21);
    dr.connect(dg).connect(atmos);
    for (const [f, d] of [[36.7, -6], [36.7, 7], [55, 0], [73.4, 4]]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d;
      const og = ctx.createGain(); og.gain.value = 0.18;
      o.connect(og).connect(dr);
      o.start(0); o.stop(21.5);
    }
  }

  // ── 00:04 fabric movement + texture ─────────────────────────
  const fabric = bus('fabric', 0.15);
  whoosh(fabric, 3.62, 0.42, 0.5, true);
  [4.05, 4.7, 5.55, 6.2, 6.85, 7.4].forEach((t, i) => {
    noise(fabric, t, 0.32 + (i % 2) * 0.12, { type: 'bandpass', f0: 3200 + i * 300, f1: 1800, q: 1.2, gain: 0.16, attack: 0.06, release: 0.22 });
    noise(fabric, t + 0.05, 0.18, { type: 'highpass', f0: 6000, f1: 5000, gain: 0.05, attack: 0.02, release: 0.12 });
  });
  whoosh(fabric, 7.6, 0.42, 0.4, false);

  // ── 00:08 low cinematic percussion ───────────────────────────
  const perc = bus('perc', 0.35);
  [[8.0, 1], [9.7, 1], [10.5, 0.6], [11.3, 0.9], [12.2, 0.9], [12.6, 0.6]].forEach(([t, g]) => tom(perc, t, 0.75 * g, 70));
  [8.6, 8.9].forEach((t) => tom(perc, t, 0.45, 110));
  chord(perc, 8.0, 5.0, [38, 45, 50], 0.035, 500, 1.2);

  // ── 00:13 rhythmic build-up ──────────────────────────────────
  const build = bus('build', 0.18);
  for (let t = 13.0; t < 19.9; t += 0.5) kick(build, t, 0.85);
  for (let t = 15.5; t < 19.9; t += 0.25) noise(build, t, 0.05, { type: 'highpass', f0: 7000, gain: t % 0.5 === 0 ? 0.08 : 0.05, attack: 0.001, release: 0.04 });
  for (let t = 16.0; t < 19.9; t += 1.0) snare(build, t + 0.5, 0.4);
  for (let t = 18.0; t < 19.9; t += 0.125) snare(build, t, 0.08 + (t - 18) * 0.08);
  noise(build, 17.0, 2.95, { type: 'highpass', f0: 300, f1: 6000, gain: 0.32, attack: 2.9, release: 0.05 });
  tone(build, 18.0, 1.95, { type: 'sawtooth', f0: 110, f1: 440, gain: 0.05, attack: 1.8, decay: 1.95 });
  whoosh(build, 15.15, 0.5, 0.35, true);
  chord(build, 13.0, 7.0, [38, 45, 50, 57], 0.03, 700, 2.5);

  // ── 00:20 orchestral impact + emotional climax ───────────────
  const climax = bus('climax', 0.45);
  tone(climax, 20.0, 2.6, { f0: 70, f1: 32, gain: 1.0, decay: 1.2 });
  noise(climax, 20.0, 1.6, { type: 'lowpass', f0: 3000, f1: 120, gain: 0.55, attack: 0.002, release: 1.5 });
  chord(climax, 20.0, 1.2, [50, 57, 62, 65, 69], 0.06, 2600, 0.02);
  chord(climax, 20.05, 5.2, [38, 50, 57, 62, 65, 76], 0.04, 1500, 0.9);
  chord(climax, 22.6, 2.9, [46, 53, 58, 62, 65, 74], 0.04, 1700, 0.7);
  [20.0, 21.0, 22.0, 22.6, 23.6].forEach((t) => tom(climax, t, 0.4, 60));

  // ── 00:25 deep bass impact + brand reveal ────────────────────
  const brand = bus('brand', 0.5);
  noise(brand, 24.2, 0.8, { type: 'bandpass', f0: 200, f1: 5000, q: 0.8, gain: 0.3, attack: 0.78, release: 0.02 });
  tone(brand, 25.0, 3.4, { f0: 58, f1: 27, gain: 1.1, decay: 1.6 });
  tone(brand, 25.0, 0.4, { type: 'triangle', f0: 180, f1: 50, gain: 0.4 });
  noise(brand, 25.0, 1.2, { type: 'lowpass', f0: 1200, f1: 80, gain: 0.4, attack: 0.002, release: 1.1 });
  chord(brand, 25.1, 4.6, [41, 48, 53, 57, 60], 0.025, 1100, 1.5);
  // logo shimmer
  [[27.15, 1318.5], [27.27, 1975.5], [27.4, 2637], [28.2, 1760]].forEach(([t, f]) => tone(brand, t, 2.2, { f0: f, gain: 0.05, attack: 0.004 }));
  whoosh(brand, 27.0, 0.5, 0.18, true);
  tone(brand, 28.25, 2.0, { f0: 46, f1: 38, gain: 0.5, decay: 1.0 });

  for (const e of external) {
    const s = ctx.createBufferSource();
    s.buffer = e.buf;
    const g = ctx.createGain(); g.gain.value = e.gain;
    s.connect(g).connect(master);
    s.start(e.at);
  }
  return ctx.startRendering();
}

/** Live playback of the rendered buffer, slaved to the film clock. */
export class Soundtrack {
  constructor() {
    this.buffer = null; this.ctx = null; this.src = null;
    this.volume = AUDIO.volume; this.muted = false;
  }
  async build() { this.buffer = await renderSoundtrack(); return this.buffer; }
  _ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.gain = this.ctx.createGain();
      this.gain.connect(this.ctx.destination);
      this._applyGain();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  _applyGain() { if (this.gain) this.gain.gain.value = this.muted ? 0 : this.volume; }
  setVolume(v) { this.volume = v; this._applyGain(); }
  setMuted(m) { this.muted = m; this._applyGain(); }
  get unlocked() { return !!this.ctx && this.ctx.state === 'running'; }
  /** start playing at film time t (call from a user gesture the first time) */
  play(t) {
    if (!this.buffer) return;
    try { this._ensure(); } catch { return; }
    this.stop();
    const s = this.ctx.createBufferSource();
    s.buffer = this.buffer;
    s.connect(this.gain);
    s.start(0, Math.max(0, Math.min(t, this.buffer.duration - 0.01)));
    this.src = s;
  }
  stop() { if (this.src) { try { this.src.stop(); } catch { /* already stopped */ } this.src.disconnect(); this.src = null; } }
}

/** Encode an AudioBuffer as 16-bit PCM WAV (used by the MP4 render script). */
export function toWav(buf) {
  const n = buf.length, ch = buf.numberOfChannels;
  const out = new DataView(new ArrayBuffer(44 + n * ch * 2));
  const W = (o, s) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  W(0, 'RIFF'); out.setUint32(4, 36 + n * ch * 2, true); W(8, 'WAVE'); W(12, 'fmt ');
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true);
  out.setUint32(24, buf.sampleRate, true); out.setUint32(28, buf.sampleRate * ch * 2, true);
  out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); W(36, 'data'); out.setUint32(40, n * ch * 2, true);
  const data = [...Array(ch)].map((_, c) => buf.getChannelData(c));
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) {
    const v = Math.max(-1, Math.min(1, data[c][i]));
    out.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2;
  }
  return new Uint8Array(out.buffer);
}
