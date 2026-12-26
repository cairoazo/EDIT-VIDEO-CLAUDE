// Semua bunyi dijana dengan WebAudio, tiada fail audio.
'use strict';
class Sfx {
  constructor() { this.on = true; }
  start() {
    if (this.c) { this.c.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.c = new A(); this.out = c.createGain(); this.out.gain.value = this.on ? .8 : 0; this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 18000; this.lp.connect(this.out).connect(c.destination);
    const b = this.noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, freq, vol) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; f.type = type; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(this.lp); s.start(rand(3) * 0); return g; };
    this.sea = loop('lowpass', 520, .16); this.wind = loop('bandpass', 900, .025); this.deep = loop('lowpass', 110, 0);
    this.drone = c.createGain(); this.drone.gain.value = 0; this.drone.connect(this.lp); for (const f of [41, 43.5, 61.7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const q = c.createBiquadFilter(); q.frequency.value = 240; o.connect(q).connect(this.drone); o.start(); }
    this.beat = 0;
  }
  toggle() { this.on = !this.on; if (this.c) this.out.gain.value = this.on ? .8 : 0; return this.on; }
  burst(type, f0, f1, dur, vol, delay = 0) { const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + delay; s.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(g).connect(this.lp); s.start(t, Math.random() * 2); s.stop(t + dur); }
  tone(type, f0, f1, dur, vol, delay = 0) { const c = this.c, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + delay; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.05, dur * .2)); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(this.lp); o.start(t); o.stop(t + dur); }
  play(n) {
    if (!this.c || !this.on) return;
    ({
      splash: () => this.burst('lowpass', 3500, 300, .7, .5), swing: () => this.burst('bandpass', 600, 2200, .2, .22), pick: () => { this.tone('sine', 520, 780, .12, .2); this.tone('sine', 780, 1040, .14, .16, .08); },
      flesh: () => { this.burst('lowpass', 900, 120, .28, .7); this.tone('sine', 140, 50, .25, .5); }, bite: () => { this.burst('lowpass', 2400, 90, .5, .9); this.tone('sawtooth', 120, 34, .5, .5); },
      roar: () => { this.tone('sawtooth', 70, 32, 1.5, .5); this.burst('lowpass', 420, 60, 1.5, .8); }, deep: () => { this.tone('sine', 48, 95, 1.6, .6); this.tone('sawtooth', 96, 40, 2.6, .28, .5); },
      crash: () => { this.burst('lowpass', 2600, 100, .8, .9); this.burst('bandpass', 1500, 500, .18, .6, .05); this.burst('bandpass', 1100, 300, .22, .5, .15); }, eat: () => { this.burst('bandpass', 1500, 700, .1, .4); this.burst('bandpass', 1300, 600, .1, .4, .17); },
      drink: () => { this.tone('sine', 260, 420, .1, .25); this.tone('sine', 280, 460, .1, .25, .16); }, build: () => { this.burst('bandpass', 900, 400, .08, .8); this.burst('bandpass', 1000, 400, .08, .8, .2); }, no: () => this.tone('square', 160, 120, .15, .08),
      sos: () => { for (let i = 0; i < 9; i++) this.tone('square', 740, 740, i > 2 && i < 6 ? .24 : .1, .09, i * .3); }, horn: () => { this.tone('sawtooth', 110, 108, 2.2, .35); this.tone('sawtooth', 138, 136, 2.2, .25); }
    })[n]?.();
  }
  update(dt, under, threat) {
    if (!this.c) return; const t = this.c.currentTime; this.lp.frequency.setTargetAtTime(under ? 750 : 18000, t, .08); this.deep.gain.setTargetAtTime(under ? .5 : 0, t, .3); this.sea.gain.setTargetAtTime(under ? .03 : .16, t, .2); this.wind.gain.setTargetAtTime(under ? 0 : .025, t, .2);
    this.drone.gain.setTargetAtTime(threat * .11, t, .6); this.beat -= dt;
    if (threat > .15 && this.beat <= 0 && this.on) { this.beat = lerp(1.15, .42, threat); this.tone('sine', 62, 40, .16, .5 * threat + .2); this.tone('sine', 56, 36, .16, .35 * threat + .1, .17); }
  }
}
