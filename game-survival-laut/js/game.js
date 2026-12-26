// Permainan: pemain, kawalan, HUD, siang dan malam, gelung utama.
'use strict';
const $ = s => document.querySelector(s), touch = matchMedia('(pointer:coarse)').matches; if (touch) document.body.classList.add('touch');
const DAY_LEN = 300, REACH = 3.4, SPEAR = 5.2;

class Player {
  constructor(G) {
    this.G = G; this.pos = new V3(); this.vel = new V3(); this.bob = 0;
    const h = this.hand = new THREE.Group(), m = std({ vertexColors: true, roughness: .6 });
    const spear = merge([cyl(.018, .022, 2.1, '#8a5f33', 0, 0, -.55, 1.5708), place(colored(new THREE.ConeGeometry(.045, .34, 4), '#cfd9da'), 0, 0, -1.76, -1.5708), cyl(.032, .032, .13, '#e8501a', 0, 0, -1.52, 1.5708), cyl(.03, .03, .18, '#d8c8a0', 0, 0, -.1, 1.5708)]);
    const arm = merge([place(colored(new THREE.SphereGeometry(.058, 10, 8), '#a8714c'), .005, -.02, -.02), place(colored(new THREE.CapsuleGeometry(.047, .2, 4, 10), '#a8714c'), .05, -.1, .12, .9, 0, .25), place(colored(new THREE.CapsuleGeometry(.075, .4, 4, 10), '#e8501a'), .13, -.27, .36, .9, 0, .25)]);
    h.add(new THREE.Mesh(spear, m), new THREE.Mesh(arm, m)); G.camera.add(h);
    this.reset();
  }
  reset() { Object.assign(this, { hp: 100, food: 85, water: 80, air: 100, stam: 100, airMax: 1, yaw: -2.07, pitch: -.08, mode: 'raft', inWater: false, under: false, sprinting: false, bleed: 0, swing: 0, stab: 0, dmg: 25, lvl: 1, stepY: 0, cause: '', inv: { kayu: 4, besi: 0, makanan: 2, air: 2, ubat: 1, radio: 0 } }); this.pos.set(.9, 2, 1.6); this.vel.set(0, 0, 0); }
  hurt(n, cause, from, soft) {
    if (this.G.mode !== 'play') return; this.hp -= n; this.cause = cause; const G = this.G;
    if (!soft) { G.hurtFx = 1; G.shake(.8); if (from) G.sfx.play('flesh'); } else G.hurtFx = Math.max(G.hurtFx, .35);
    if (this.hp <= 0) { this.hp = 0; G.end(false); }
  }
  look(dir = new V3()) { return dir.set(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)); }
  update(dt, t) {
    const G = this.G, I = G.input, raft = G.world.raft, p = this.pos, v = this.vel; let f = I.f, s = I.s; const m = Math.hypot(f, s); if (m > 1) { f /= m; s /= m; }
    const moving = m > .15; this.sprinting = I.sprint && moving && this.stam > 2; this.stam = clamp(this.stam + (this.sprinting ? -13 : 15) * dt, 0, 100); if (this.stam <= 2) I.sprint = false;
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), wx = -sy * f + cy * s, wz = -cy * f - sy * s, wl = waveH(p.x, p.z, t);
    if (this.mode === 'raft') {
      const sp = this.sprinting ? 6 : 3.6; v.x = lerp(v.x, wx * sp, 1 - Math.exp(-12 * dt)); v.z = lerp(v.z, wz * sp, 1 - Math.exp(-12 * dt)); v.y = 0; p.x += v.x * dt; p.z += v.z * dt;
      if (!raft.tileAt(p.x, p.z)) this.mode = 'air'; else { p.y = raft.deckY(p.x, p.z) + 1.65; if (I.up) { this.mode = 'air'; v.y = 4.6; p.y += .05; } }
      if (moving) this.bob += dt * sp * 2;
    } else if (this.mode === 'air') {
      v.y -= 13 * dt; v.x = lerp(v.x, wx * 4, dt * 2); v.z = lerp(v.z, wz * 4, dt * 2); p.addScaledVector(v, dt); const tile = raft.tileAt(p.x, p.z), dk = tile ? raft.deckY(p.x, p.z) + 1.65 : -99;
      if (tile && v.y <= 0 && p.y <= dk && p.y > dk - 1.1) { this.mode = 'raft'; p.y = dk; } else if (p.y < wl + .25) { this.mode = 'swim'; G.sfx.play('splash'); G.fx.emit(0, p.x, wl, p.z, 35, .5, 2.4); v.multiplyScalar(.45); }
    } else {
      const top = wl + .3, surf = p.y > wl - .55, sp = (this.sprinting ? 6.6 : 3.9), L = this.look(_a), dive = L.y < -.42 && f > .1 || I.down; let wy = L.y * f + (I.up ? 1 : 0) - (I.down ? 1 : 0); const hz = surf && !dive ? 1 : Math.max(.15, Math.cos(this.pitch));
      if (surf && !dive) wy = 0;
      const k = 1 - Math.exp(-3.4 * dt); v.x = lerp(v.x, wx * sp * hz, k); v.z = lerp(v.z, wz * sp * hz, k); v.y = lerp(v.y, wy * sp, k); if (surf && !dive) v.y += (top - p.y) * 9 * dt - v.y * 2 * dt;
      const r = Math.hypot(p.x, p.z); if (r > WORLD_R) { v.x -= p.x / r * 14 * dt; v.z -= p.z / r * 14 * dt; if (Math.random() < dt) G.toast('Arus kuat menolak anda balik.', true); }
      p.addScaledVector(v, dt); if (p.y > top) { p.y = top; v.y = Math.min(v.y, 0); }
      const fl = terrainH(p.x, p.z) + .8; if (p.y < fl) { p.y = fl; v.y = Math.max(v.y, 0); }
      const tile = raft.tileAt(p.x, p.z, .35);
      if (tile) {
        if (p.y > raft.pos.y - 1.05) {
          const w = raft.worldOf(tile), to = (w.x - p.x) * wx + (w.z - p.z) * wz > 0;
          if (moving && to || I.up) { const oy = p.y; p.x = clamp(p.x, w.x - .75, w.x + .75); p.z = clamp(p.z, w.z - .75, w.z + .75); this.mode = 'raft'; p.y = raft.deckY(p.x, p.z) + 1.65; this.stepY = oy - p.y; G.sfx.play('splash'); }
          else { const dx = p.x - w.x, dz = p.z - w.z, l = Math.hypot(dx, dz) || 1; p.x += dx / l * 2 * dt; p.z += dz / l * 2 * dt; }
        } else p.y = Math.min(p.y, raft.pos.y - 1.1);
      }
    }
    this.inWater = this.mode === 'swim'; const wasU = this.under; this.under = this.inWater && p.y < wl - .02; if (wasU && !this.under && this.air < 55) G.sfx.play('drink');
    this.stepY *= Math.exp(-7 * dt);
    if (G.mode !== 'play') return;
    // keperluan badan
    this.food = Math.max(0, this.food - dt * (this.sprinting ? .34 : .22)); this.water = Math.max(0, this.water - dt * (this.sprinting ? .4 : .28)); this.bleed = Math.max(0, this.bleed - dt);
    this.air = clamp(this.air + (this.under ? -100 / (38 * this.airMax) * (this.sprinting ? 1.35 : 1) : 55) * dt, 0, 100);
    if (this.air <= 0) this.hurt(11 * dt, 'Kehabisan oksigen', null, true); if (this.food <= 0) this.hurt(1.6 * dt, 'Kebuluran', null, true); if (this.water <= 0) this.hurt(2.2 * dt, 'Kehausan', null, true);
    if (this.food > 35 && this.water > 35 && this.hp < 100 && this.bleed <= 0) this.hp = Math.min(100, this.hp + .7 * dt);
    if (this.under && Math.random() < dt * 5) G.fx.emit(1, p.x - sy * .4, p.y - .25, p.z - cy * .4, 2, .12, .3);
    this.swing = Math.max(0, this.swing - dt); if (I.attack && this.swing <= 0) { this.swing = .55; this.stab = .28; this.stam = Math.max(0, this.stam - 5); G.sfx.play('swing'); }
    if (this.stab > 0) { this.stab -= dt; if (this.attack()) this.stab = 0; } // tikaman aktif seketika, jadi masa tidak perlu tepat
  }
  attack() {
    const G = this.G, o = this.pos, d = this.look(new V3()), q = new V3(); let best = null, bt = SPEAR;
    const test = (p, r, cb) => { q.copy(p).sub(o); const k = clamp(q.dot(d), 0, SPEAR); if (q.addScaledVector(d, -k).length() < r && k < bt) { bt = k; best = cb; } };
    for (const c of G.beasts) if (c.state !== 'hidden' && c.state !== 'dead') c.hits.forEach((h, i) => test(h.p, h.r + .25, at => { c.damage(this.dmg, at, i); $('#cross').className = 'hit'; setTimeout(() => $('#cross').className = '', 160); }));
    for (const f of G.world.fish) if (f.dead <= 0) test(f.p, .5, at => { f.dead = 40; this.inv.makanan++; G.fx.emit(2, at.x, at.y, at.z, 5, .15, .5); G.sfx.play('flesh'); G.toast('Ikan ditangkap: +1 makanan'); });
    if (best) best(o.clone().addScaledVector(d, bt)); return !!best;
  }
  viewmodel(dt, t) {
    const k = this.swing > 0 ? Math.sin(clamp((.55 - this.swing) / .4, 0, 1) * Math.PI) : 0, swim = this.inWater ? Math.sin(t * 2.2) * .02 : 0;
    this.hand.position.set(.34 - k * .16, -.27 + Math.sin(this.bob) * .012 + swim + k * .06, -.42 - k * .85); this.hand.rotation.set(.10 - k * .06 + swim, .13 - k * .1, 0);
  }
}

class Game {
  constructor() {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: $('#view'), antialias: !touch, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; this.ratio = Math.min(devicePixelRatio || 1, touch ? 1.4 : 1.75);
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog('#aaccdd', 1000, 1); this.camera = new THREE.PerspectiveCamera(72, 1, .07, 1100); this.camera.rotation.order = 'YXZ'; this.scene.add(this.camera);
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); Object.assign(this.sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 140 }); this.sun.shadow.bias = -.0008; this.sun.shadow.normalBias = .05;
    this.hemi = new THREE.HemisphereLight('#cfeaf5', '#3a6a66', 1.4); this.scene.add(this.sun, this.sun.target, this.hemi);
    this.torch = new THREE.SpotLight('#e9fbff', 0, 55, .5, .55, 1.1); this.torch.position.set(.2, -.1, 0); this.torch.target.position.set(0, 0, -10); this.camera.add(this.torch, this.torch.target);
    this.sky = makeSky(); this.sea = makeSea(); this.fx = new Particles(); this.uw = makeUnderwaterFx(); this.scene.add(this.sky, this.sea, this.fx.mesh, this.uw);
    this.sfx = new Sfx(); this.input = { f: 0, s: 0, up: false, down: false, sprint: false, attack: false, use: false }; this.keys = {}; this.stats = { kills: 0 }; this.mode = 'menu'; this.day = 1; this.time = 0; this.rescue = 0; this.shakeV = 0; this.hurtFx = 0; this.toastT = 0; this.useCd = 0;
    this.player = new Player(this); this.world = new World(this.scene); this.beasts = [this.mega = new Megalodon(this), this.naga = new NagaLaut(this), this.sotong = new Sotong(this)];
    this.ship = makeShip(RESCUE_PAL); this.ship.scale.setScalar(1.7); this.ship.visible = false; this.scene.add(this.ship);
    this.buildHud(); this.bind(); this.fit(); this.reset(); this.showBest(); document.body.classList.add('menu');
    this.last = performance.now(); this.slow = 0; this.frame = this.frame.bind(this); requestAnimationFrame(this.frame);
  }
  reset() { this.day = 1; this.clock = .31; this.time = 0; this.rescue = 0; this.stats = { kills: 0 }; this.stillWater = 1; this.world.reset(); this.player.reset(); this.beasts.forEach(b => b.reset()); this.ship.visible = false; this.torch.intensity = 0; this.hurtFx = 0; this.shakeV = 0; this.warn = {}; }
  // ---- aliran permainan
  play() {
    this.sfx.start(); if (this.mode !== 'pause') { this.reset(); this.toast(touch ? 'Dayung ke barang terapung dan tekan Ambil.' : 'Kutip papan terapung dengan E. Awasi sirip di permukaan.'); }
    this.mode = 'play'; document.body.classList.remove('menu'); document.activeElement?.blur(); this.lock();
  }
  lock() { if (touch) return; try { const p = $('#view').requestPointerLock(); p?.catch?.(() => { this.free = true; }); } catch { this.free = true; } }
  panel(title, lead, btn) { $('#title').textContent = title; $('#lead').textContent = lead; $('#play').textContent = btn; document.body.classList.add('menu'); this.keys = {}; for (const k in this.input) this.input[k] = typeof this.input[k] === 'number' ? 0 : false; if (document.pointerLockElement) document.exitPointerLock(); }
  pause() { if (this.mode !== 'play') return; this.mode = 'pause'; this.panel('Rehat', 'Permainan dihentikan sementara. Jerung pun menunggu.', 'Sambung'); }
  end(win) {
    if (this.mode !== 'play') return; this.mode = 'over'; const m = Math.floor(this.time / 60), s = Math.floor(this.time % 60), dur = `${m} minit ${s} saat`; let best = 0; try { best = +localStorage.getItem('terapung.best') || 0; if (this.time > best) localStorage.setItem('terapung.best', this.time); if (win) localStorage.setItem('terapung.menang', 1); } catch { }
    const k = this.stats.kills ? ` Megalodon ditewaskan: ${this.stats.kills}.` : '';
    if (win) { this.sfx.play('horn'); this.panel('Selamat!', `Kapal penyelamat menemui anda pada hari ${this.day}, selepas ${dur}.${k}`, 'Main semula'); } else this.panel('Anda tewas', `Punca: ${this.player.cause}. Anda bertahan ${dur} dan mengumpul ${this.player.inv.radio} daripada 3 komponen radio.${k}`, 'Cuba lagi'); this.showBest();
  }
  showBest() { try { const b = +localStorage.getItem('terapung.best'); if (b) $('#best').textContent = `Rekod terlama: ${Math.floor(b / 60)} minit ${Math.floor(b % 60)} saat${localStorage.getItem('terapung.menang') ? '. Pernah diselamatkan.' : ''}`; } catch { } }
  shake(n) { this.shakeV = Math.max(this.shakeV, n); }
  toast(s, bad) { const e = $('#toast'); e.textContent = s; e.className = 'on' + (bad ? ' bad' : ''); this.toastT = 3.6; }
  // ---- tindakan
  target() {
    const p = this.player, L = p.look(new V3()), q = new V3(); let b = null, bs = 1e9; const reach = p.inWater ? REACH : REACH + .8;
    for (const i of this.world.items) { q.copy(i.m.position).sub(p.pos); const d = q.length(); if (d > reach) continue; const s = d * (1.6 - q.normalize().dot(L)); if (s < bs) { bs = s; b = { item: i, text: ITEM[i.type].name }; } }
    if (this.mega.state === 'dead' && this.mega.meat > 0 && this.mega.hits.some(h => h.p.distanceTo(p.pos) < h.r + 3.5)) b = { meat: true, text: `Potong daging (${this.mega.meat} lagi)` };
    const r = this.world.raft; if (!b && p.mode === 'raft' && r.top.visible) {
      const at = (x, z) => Math.hypot(p.pos.x - r.pos.x - x, p.pos.z - r.pos.z - z);
      if (p.inv.radio >= 3 && !this.rescue && at(-.62, -.55) < 2.6) b = { sos: true, text: 'Hantar isyarat SOS' };
      else if (at(.62, -.5) < 1.9) b = { still: true, text: this.stillWater >= 1 ? `Ambil air tapisan (${Math.floor(this.stillWater)})` : 'Penapis air sedang mengisi', off: this.stillWater < 1 };
    }
    return b;
  }
  use() {
    const b = this.target(), I = this.player.inv; if (!b || b.off) return;
    if (b.item) {
      const i = b.item; let g = ITEM[i.type].give; if (!g) g = [{ makanan: 2, air: 1 }, { besi: 2, air: 1 }, { ubat: 1, makanan: 1 }, { kayu: 2, besi: 1 }][Math.floor(rand(4))];
      for (const k in g) I[k] += g[k]; this.world.remove(i); if (i.float) this.world.addFloat(false); this.sfx.play('pick');
      this.toast(i.type === 'radio' ? (I.radio < 3 ? `Komponen radio ${I.radio} daripada 3!` : 'Lengkap! Pulang ke rakit dan hantar SOS.') : Object.entries(g).map(([k, n]) => `+${n} ${LABEL[k]}`).join(', '));
    } else if (b.meat) { this.mega.meat--; I.makanan++; this.sfx.play('flesh'); this.toast('+1 makanan'); }
    else if (b.still) { this.stillWater--; I.air++; this.sfx.play('drink'); this.toast('+1 air'); }
    else if (b.sos) { this.rescue = 80; this.sfx.play('sos'); this.toast('SOS diterima! Bertahan 80 saat. Bunyi radio menarik binatang laut.', true); this.mega.rage = Math.max(this.mega.rage, 9); const a = 1.1; this.ship.userData.a = a; }
  }
  act(n) {
    if (this.mode !== 'play') return; const p = this.player, I = p.inv, no = s => { this.sfx.play('no'); this.toast(s); };
    if (n === 1) { if (!I.makanan) return no('Tiada makanan. Tikam ikan atau kutip kelapa.'); I.makanan--; p.food = Math.min(100, p.food + 26); this.sfx.play('eat'); }
    if (n === 2) { if (!I.air) return no('Tiada air. Guna penapis air di rakit.'); I.air--; p.water = Math.min(100, p.water + 30); this.sfx.play('drink'); }
    if (n === 3) {
      if (I.kayu < 2) return no('Perlu 2 kayu untuk satu petak rakit.'); const r = this.world.raft;
      if (!r.tiles.size) { r.pos.set(p.pos.x, 0, p.pos.z); r.addTile(0, 0); this.toast('Rakit baharu dibina.'); }
      else {
        const worn = p.mode === 'raft' && r.tileAt(p.pos.x, p.pos.z), full = q => q.i || q.j ? 2 : 6;
        if (worn && worn.hp < full(worn)) { worn.hp = full(worn); worn.m.rotation.z = 0; this.toast('Petak dibaiki.'); }
        else { if (Math.hypot(p.pos.x - r.pos.x, p.pos.z - r.pos.z) > 11) return no('Terlalu jauh dari rakit.'); const L = p.look(new V3()), s = r.tiles.has('0,0') ? r.freeSpot(p.pos.x + L.x * 2, p.pos.z + L.z * 2) : [0, 0]; if (!s) return no('Rakit sudah cukup besar.'); r.addTile(...s); this.toast('Petak rakit ditambah.'); }
      }
      I.kayu -= 2; this.sfx.play('build');
    }
    if (n === 4) { if (!I.ubat) return no('Tiada ubat.'); if (p.hp > 98) return no('Anda masih sihat.'); I.ubat--; p.hp = Math.min(100, p.hp + 50); p.bleed = 0; this.sfx.play('pick'); this.toast('Luka dirawat.'); }
    if (n === 5) { if (p.lvl >= 4) return no('Lembing sudah paling tajam.'); if (I.besi < 4) return no('Perlu 4 besi untuk menajamkan lembing.'); I.besi -= 4; p.lvl++; p.dmg += 12; this.sfx.play('build'); this.toast(`Lembing tahap ${p.lvl}.`); }
    if (n === 6) { if (p.airMax >= 2.4) return no('Tangki sudah paling besar.'); if (I.besi < 5) return no('Perlu 5 besi untuk tangki oksigen.'); I.besi -= 5; p.airMax += .5; p.air = 100; this.sfx.play('build'); this.toast('Anda boleh menyelam lebih lama.'); }
  }
  lamp() { this.torch.intensity = this.torch.intensity ? 0 : 60; this.sfx.play('swing'); }
  // ---- kawalan
  bind() {
    const K = this.keys, cv = $('#view'); addEventListener('resize', () => this.fit()); $('#play').onclick = () => this.play();
    addEventListener('keydown', e => {
      if (this.mode !== 'play') return; if (/^(Space|Arrow|Tab)/.test(e.code)) e.preventDefault(); if (e.repeat) return; K[e.code] = 1;
      if (/^Digit[1-6]$/.test(e.code)) this.act(+e.code[5]); if (e.code === 'KeyF') this.lamp(); if (e.code === 'KeyM') this.toast(this.sfx.toggle() ? 'Bunyi hidup' : 'Bunyi mati'); if (e.code === 'KeyP' || e.code === 'Escape') this.pause();
    });
    addEventListener('keyup', e => { delete K[e.code]; }); addEventListener('blur', () => { for (const k in K) delete K[k]; if (this.mode === 'play') this.pause(); });
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) this.free = false; else if (this.mode === 'play' && !this.free) this.pause(); }); document.addEventListener('pointerlockerror', () => { this.free = true; });
    const turn = (dx, dy, k) => { const p = this.player; p.yaw -= dx * k; p.pitch = clamp(p.pitch - dy * k, -1.5, 1.5); };
    if (!touch) {
      addEventListener('mousemove', e => { if (this.mode === 'play' && (document.pointerLockElement || this.free)) turn(clamp(e.movementX, -160, 160), clamp(e.movementY, -160, 160), .0022); });
      cv.addEventListener('mousedown', e => { if (this.mode !== 'play') return; if (!document.pointerLockElement && !this.free) this.lock(); if (e.button === 0) K.attack = 1; }); addEventListener('mouseup', () => { delete K.attack; }); cv.addEventListener('contextmenu', e => e.preventDefault());
    } else {
      let id = null, x = 0, y = 0; cv.addEventListener('pointerdown', e => { if (id === null) { id = e.pointerId; x = e.clientX; y = e.clientY; } }); addEventListener('pointermove', e => { if (e.pointerId === id && this.mode === 'play') { turn(e.clientX - x, e.clientY - y, .0055); x = e.clientX; y = e.clientY; } });
      const st = $('#stick'), nub = st.firstElementChild; let sid = null; const mv = e => { const r = st.getBoundingClientRect(); let a = (e.clientX - r.left - r.width / 2) / 48, b = (e.clientY - r.top - r.height / 2) / 48; const l = Math.hypot(a, b); K.fast = l > 1.35; if (l > 1) { a /= l; b /= l; } K.sx = a; K.sy = b; nub.style.transform = `translate(${a * 42}px,${b * 42}px)`; };
      st.addEventListener('pointerdown', e => { sid = e.pointerId; mv(e); }); addEventListener('pointermove', e => { if (e.pointerId === sid) mv(e); });
      const end = e => { if (e.pointerId === id) id = null; if (e.pointerId === sid) { sid = null; K.sx = K.sy = 0; K.fast = false; nub.style.transform = ''; } }; addEventListener('pointerup', end); addEventListener('pointercancel', end);
      for (const b of document.querySelectorAll('#touch button')) { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); if (k === 'lamp') this.lamp(); else if (k === 'pause') this.pause(); else K[k] = 1; }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { delete K[k]; }); }
    }
  }
  readInput() { const K = this.keys, I = this.input, h = (...a) => a.some(k => K[k]); I.f = (h('KeyW', 'ArrowUp') ? 1 : 0) - (h('KeyS', 'ArrowDown') ? 1 : 0) - (K.sy || 0); I.s = (h('KeyD', 'ArrowRight') ? 1 : 0) - (h('KeyA', 'ArrowLeft') ? 1 : 0) + (K.sx || 0); I.up = h('Space', 'up'); I.down = h('KeyC', 'ControlLeft', 'down'); const sp = h('ShiftLeft', 'ShiftRight') || K.fast; if (!sp) this.tired = false; if (this.player.stam <= 2) this.tired = true; I.sprint = !!sp && !this.tired; I.attack = h('attack'); I.use = h('KeyE', 'use'); }
  // ---- HUD
  buildHud() {
    this.gauges = [['hp', 'Nyawa', '#ff5a1f'], ['food', 'Lapar', '#f2c14b'], ['water', 'Dahaga', '#58c4ec'], ['air', 'Oksigen', '#f2fbf8'], ['stam', 'Tenaga', '#9ad66b']];
    $('#stats').innerHTML = this.gauges.map(([k, n, c]) => `<div id="g-${k}">${n}<i><u style="background:${c}"></u></i></div>`).join('');
    this.slots = [['Makan', i => i.makanan, i => i.makanan], ['Minum', i => i.air, i => i.air], ['Bina', i => i.kayu + '/2', i => i.kayu >= 2], ['Rawat', i => i.ubat, i => i.ubat], ['Tajamkan', i => i.besi + '/4', i => i.besi >= 4], ['Oksigen', i => i.besi + '/5', i => i.besi >= 5]];
    $('#bar').innerHTML = this.slots.map((s, i) => `<button data-n="${i + 1}"><kbd><span>${i + 1}</span><span class="q"></span></kbd>${s[0]}${['', '', '<small>kayu</small>', '', '<small>besi</small>', '<small>besi</small>'][i]}</button>`).join(''); $('#bar').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); this.act(+b.dataset.n); } });
    this.marks = [{ n: 'Rakit', p: () => this.world.raft.tiles.size ? this.world.raft.pos : null }, ...WRECKS.map((w, i) => ({ n: 'Bangkai', c: 't', p: () => this.world.items.some(q => q.radio === i) ? w : null })), { n: 'Penyelamat', c: 't', p: () => this.ship.visible ? this.ship.position : null }];
    $('#marks').innerHTML = this.marks.map(m => `<span class="${m.c || ''}"></span>`).join('') + ['U', 'T', 'S', 'B'].map(c => `<span>${c}</span>`).join('');
  }
  hud() {
    const p = this.player, I = p.inv, W = $('#compass').clientWidth; for (const [k] of this.gauges) { const e = $('#g-' + k), v = p[k]; e.querySelector('u').style.transform = `scaleX(${v / 100})`; e.className = v < 25 ? 'warn' : ''; }
    document.querySelectorAll('#bar button').forEach((b, i) => { const s = this.slots[i], q = String(s[1](I)), e = b.querySelector('.q'); if (e.textContent !== q) e.textContent = q; b.className = s[2](I) ? '' : 'no'; });
    const put = (e, a) => { a = Math.atan2(Math.sin(a), Math.cos(a)); const on = Math.abs(a) < 1.35; e.style.display = on ? '' : 'none'; if (on) e.style.left = W * (.5 + a / 2.7) + 'px'; }, el = $('#marks').children, n = this.marks.length;
    // label paling dekat didahulukan; label yang bertindih disembunyikan
    const taken = [], free = (e, gap) => { if (e.style.display === 'none') return; const x = parseFloat(e.style.left); if (taken.some(q => Math.abs(q - x) < gap)) e.style.display = 'none'; else taken.push(x); };
    const list = this.marks.map((m, i) => { const q = m.p(); return { m, e: el[i], q, d: q ? Math.hypot(q.x - p.pos.x, q.z - p.pos.z) : 1e9 }; }).sort((a, b) => a.d - b.d);
    for (const { m, e, q, d } of list) { if (!q || q === this.world.raft.pos && d < 6) { e.style.display = 'none'; continue; } e.innerText = `${m.n}\n${Math.round(d)} m`; put(e, p.yaw + Math.atan2(q.x - p.pos.x, -(q.z - p.pos.z))); free(e, 62); }
    [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((a, i) => { put(el[n + i], a + p.yaw); free(el[n + i], 40); });
    const hh = this.clock * 24; $('#clock').textContent = `Hari ${this.day}, ${String(Math.floor(hh)).padStart(2, '0')}:${String(Math.floor(hh % 1 * 6) * 10).padStart(2, '0')}`;
    $('#goaltext').textContent = this.rescue > 0 ? `Bertahan! Penyelamat tiba dalam ${Math.ceil(this.rescue)} saat` : I.radio < 3 ? `Cari komponen radio di bangkai kapal: ${I.radio}/3` : 'Pulang ke rakit dan hantar SOS';
    const b = this.target(); $('#prompt').textContent = b ? (b.off || touch ? b.text : `E: ${b.text}`) : '';
    let th = null; for (const c of this.beasts) if (c.threat > .7 && (!th || c.threat > th.threat)) th = c; const D = $('#danger'); if (th) { D.style.opacity = .6 + .4 * Math.sin(this.time * 12); D.style.transform = `rotate(${p.yaw + Math.atan2(th.pos.x - p.pos.x, -(th.pos.z - p.pos.z))}rad)`; } else D.style.opacity = 0;
    $('#hurt').style.opacity = Math.max(this.hurtFx * .9, p.hp < 30 ? .35 + .15 * Math.sin(this.time * 5) : 0); $('#low').style.opacity = p.under ? smooth(30, 0, p.air) * .9 : 0;
  }
  // ---- simulasi satu langkah
  step(dt) {
    const p = this.player, play = this.mode === 'play'; U.uT.value += dt; const t = U.uT.value; if (this.mode !== 'pause' && this.mode !== 'over') { this.clock += dt / DAY_LEN * (play ? 1 : 0); if (this.clock >= 1) { this.clock -= 1; this.day++; this.toast(`Hari ${this.day}. Binatang laut semakin ganas.`); } }
    if (play) {
      this.time += dt; this.readInput(); this.stillWater = Math.min(3, this.stillWater + dt / 28); p.update(dt, t); this.useCd -= dt; if (this.input.use) { if (this.useCd <= 0) { this.use(); this.useCd = .35; } } else this.useCd = 0;
      const w = (k, c, s) => { if (c && !this.warn[k]) this.toast(s, true); this.warn[k] = c; }; w('f', p.food < 20, 'Anda lapar. Makan sesuatu.'); w('w', p.water < 20, 'Anda dahaga. Cari air.'); w('a', p.air < 28, 'Oksigen hampir habis. Naik!');
      w('n', this.clock > .74, 'Malam tiba. Balik ke rakit dan bersedia.');
      if (this.rescue > 0) { this.rescue -= dt; const k = clamp(this.rescue / 80, 0, 1), a = this.ship.userData.a, r = 15 + k * 330, s = this.ship, c = this.world.raft.pos; s.visible = true; s.position.set(c.x + Math.cos(a) * r, 0, c.z + Math.sin(a) * r); s.position.y = waveH(s.position.x, s.position.z, t) * .4 + 1.6; s.rotation.set(Math.sin(t * .7) * .03, Math.atan2(-Math.cos(a), -Math.sin(a)), Math.sin(t * .5) * .05); if (this.rescue <= 0) { this.rescue = 0; this.end(true); } }
    }
    this.world.update(dt, t, p.pos); for (const b of this.beasts) b.update(dt, t); this.fx.update(dt);
    this.toastT -= dt; if (this.toastT < 0) $('#toast').className = ''; this.shakeV = Math.max(0, this.shakeV - dt * 1.7); this.hurtFx = Math.max(0, this.hurtFx - dt * 1.4);
  }
  // ---- kamera, cahaya, lukis
  render(dt) {
    const p = this.player, c = this.camera, t = U.uT.value, fly = this.mode === 'menu';
    if (fly) { const a = t * .06 + 2.2, r = this.world.raft.pos; c.position.set(r.x + Math.cos(a) * 9.5, 2.3 + Math.sin(t * .3) * .3, r.z + Math.sin(a) * 9.5); c.up.set(0, 1, 0); c.lookAt(r.x - Math.sin(a) * (innerWidth > 800 ? 3.4 : 0), 1, r.z + Math.cos(a) * (innerWidth > 800 ? 3.4 : 0)); }
    else { const s = this.shakeV * this.shakeV * .09, roll = p.mode === 'raft' ? (this.world.raft.sx * Math.cos(p.yaw) + -this.world.raft.sz * Math.sin(p.yaw)) * .35 : p.inWater ? Math.sin(t * .8) * .012 : 0; c.position.copy(p.pos); c.position.y += p.stepY + Math.sin(p.bob) * .03; c.rotation.set(p.pitch + rand(-s, s), p.yaw + rand(-s, s), roll + rand(-s, s)); }
    p.hand.visible = !fly && this.mode !== 'over'; p.viewmodel(dt, t);
    // matahari dan warna langit
    const an = (this.clock - .25) * Math.PI * 2, sy = Math.sin(an); U.uSun.value.set(Math.cos(an) * .85, sy, .42).normalize(); const day = smooth(-.12, .28, sy), dusk = Math.exp(-Math.pow((sy - .04) / .2, 2)); U.uDay.value = day; U.uDusk.value = dusk;
    const mix = (a, b, d) => lerp(a, b, day) + d * dusk; U.uHaze.value.setRGB(mix(.035, .70, .16), mix(.065, .85, -.08), mix(.12, .90, -.22)); this.scene.fog.color.setRGB(U.uHaze.value.r, U.uHaze.value.g, U.uHaze.value.b, THREE.SRGBColorSpace);
    const lvl = clamp(waveH(c.position.x, c.position.z, t), -3, 3), under = c.position.y < lvl, dep = Math.max(0, lvl - c.position.y); U.uLvl.value = lvl; this.scene.fog.near = Math.floor((lvl + 10) * 100) + day * .98; this.scene.fog.far = 1 + t % 2000;
    const moon = sy < -.05, L = this.sun; L.color.set(moon ? '#8fb2e6' : '#fff1d8'); if (!moon) L.color.lerp(_c.set('#ff8a3c'), dusk * .75); L.intensity = (moon ? .7 : 3.1 * smooth(-.05, .3, sy) + .15) * Math.exp(-dep * .018); const foc = fly ? this.world.raft.pos : p.pos; L.target.position.copy(foc); L.position.copy(foc).addScaledVector(_b.copy(U.uSun.value).multiplyScalar(moon ? -1 : 1), 70);
    this.hemi.intensity = lerp(.75, 1.7, day) * Math.exp(-dep * .012);
    this.sky.position.copy(c.position); this.sea.position.set(c.position.x, 0, c.position.z); this.uw.visible = under; this.renderer.render(this.scene, c); if (!fly) this.hud();
  }
  fit() { const w = innerWidth, h = innerHeight; this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.fov = w < h ? 84 : 72; this.camera.updateProjectionMatrix(); }
  frame(now) {
    requestAnimationFrame(this.frame); if (this.manual) return; const raw = (now - this.last) / 1000, dt = Math.min(.05, Math.max(0, raw)); this.last = now; if (this.mode !== 'pause') this.step(dt); this.render(dt);
    // turunkan resolusi jika peranti perlahan
    this.slow = raw > .027 && raw < .5 ? this.slow + 1 : Math.max(0, this.slow - 1); if (this.slow > 70 && this.ratio > .65) { this.ratio *= .82; this.slow = 0; this.fit(); }
  }
}
const _c = new THREE.Color();
try { window.GAME = new Game(); } catch (e) { console.error(e); $('#title').textContent = 'Tidak dapat dibuka'; $('#lead').textContent = 'Permainan ini memerlukan WebGL. Hidupkan pecutan perkakasan atau cuba pelayar lain.'; $('#play').hidden = true; }
