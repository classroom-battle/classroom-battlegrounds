// ===== GAME: match flow, game modes, fixed-timestep loop, camera, HUD =====
const G = {
  fighters: [], entities: [], debugBoxes: [], bots: [], phase: 'menu', config: null,
  timer: 0, frameAcc: 0, last: 0, slowmo: 1, slowT: 0, paused: false, phaseT: 0,
  cam: { x: 900, y: 450, s: 1, tx: 900 }, canvas: null, ctx: null, W: 0, H: 0, dpr: 1, touch: false, result: null,
  renderScale: 1, enemyCache: null, alpha: 0, errors: 0, view: { x1: 0, y1: 0, x2: 0, y2: 0 },

  init() {
    this.canvas = document.getElementById('game');
    // opaque canvas: the browser can skip alpha compositing of the whole layer
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.resize(); window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
    Arena.load(UI.st.arena || 'classroom');
    Arena.watchFonts();
    requestAnimationFrame(t => this.loop(t));
  },
  resize() {
    this.W = window.innerWidth; this.H = window.innerHeight;
    // Pixel budget: keep the backing store under ~2.4 M pixels (retina iPads were 3.9 M),
    // then let Perf.adapt() scale further only if the device can't keep up.
    const budget = Math.sqrt(2.4e6 / Math.max(1, this.W * this.H));
    this.dpr = Math.max(0.75, Math.min(2, window.devicePixelRatio || 1, budget) * this.renderScale);
    this.canvas.width = Math.round(this.W * this.dpr); this.canvas.height = Math.round(this.H * this.dpr);
    this.canvas.style.width = this.W + 'px'; this.canvas.style.height = this.H + 'px';
    this._hudKey = null; // re-place DOM HUD parts (pause) on the next frame
  },

  // ---------------- match setup ----------------
  start(cfg) {
    this.config = cfg;
    FX.clear(); this.entities = []; this.fighters = []; this.bots = []; FID = 0; this.enemyCache = null; this.errors = 0;
    if (this._grads) this._grads.clear();
    const lvl = cfg.difficulty || 'normal';
    Arena.load(cfg.arena || 'classroom'); // world bounds, platforms and scenery for the chosen arena
    const SP = Arena.def.spawns;
    Input.setTwoPlayer(cfg.local2p);
    Input.p1.reset(); Input.p2.reset();
    const mk = (id, team, ctrl, x, o) => { const f = new Fighter(id, team, ctrl, Object.assign({ x }, o)); this.fighters.push(f); return f; };
    const botCtrl = (f, l) => { const b = new Bot(f, l); this.bots.push(b); return b; };
    this.netGuest = false;
    if (cfg.online) {
      // online: fighters come from the lobby slots. The host simulates; guests only display.
      const guest = Net.role === 'guest', order = cfg.mode === '2v2' ? SP['2v2'] : SP['1v1'];
      let pn = 1;
      cfg.slots.forEach((sl, i) => {
        const isHuman = sl.kind === 'host' || sl.kind === 'guest';
        const ctrl = guest ? new Controller() : sl.kind === 'host' ? Input.p1
          : sl.kind === 'guest' ? (Net.remotes[sl.pid] || (Net.remotes[sl.pid] = new RemoteController())) : new Controller();
        const f = mk(sl.char, sl.team, ctrl, order[i], { tag: isHuman ? 'P' + (pn++) : 'CPU', bot: !isHuman });
        if (!guest && !isHuman) botCtrl(f, 'normal');
        f.human = sl.pid === Net.pid;
      });
      this.netGuest = guest;
    } else if (cfg.mode === 'boss') {
      // UPDATE 06: boss stage — the player against The Yapper (boss HP, boss AI, three phases)
      const p = mk(cfg.p1, 0, Input.p1, SP['1v1'][0], { tag: 'P1' }); p.human = true;
      // UPDATE 09: any of the six bosses — boss-only HP / damage multiplier / AI, never the PvP stats
      const B = bossDef(cfg.boss || 'yapper');
      const b = mk(B.id, 1, new Controller(), SP['1v1'][1], { tag: 'BOSS', bot: true, hp: B.hp, boss: true });
      b.bossMul = B.dmgMul;
      this.bots.push(B.legacy ? new BossBot(b) : new TeacherBossBot(b, B)); this.bossPhase = 1; this.bossPhaseT = 0;
    } else if (cfg.mode === '2v2') {
      const p = mk(cfg.p1, 0, Input.p1, SP['2v2'][0], { tag: 'P1' }); p.human = true;
      const ally = mk(cfg.ally, 0, new Controller(), SP['2v2'][1], { tag: 'CPU', bot: true }); botCtrl(ally, lvl);
      const e1 = mk(cfg.opp[0], 1, cfg.local2p ? Input.p2 : new Controller(), SP['2v2'][2], { tag: cfg.local2p ? 'P2' : 'CPU', bot: !cfg.local2p });
      if (cfg.local2p) e1.human = true; else botCtrl(e1, lvl);
      const e2 = mk(cfg.opp[1], 1, new Controller(), SP['2v2'][3], { tag: 'CPU', bot: true }); botCtrl(e2, lvl);
    } else {
      const p = mk(cfg.p1, 0, Input.p1, SP['1v1'][0], { tag: 'P1' }); p.human = true;
      const isPractice = cfg.mode === 'practice';
      const e = mk(cfg.p2, 1, cfg.local2p ? Input.p2 : new Controller(), SP['1v1'][1], { tag: cfg.local2p ? 'P2' : (isPractice && lvl === 'dummy' ? 'DUMMY' : 'CPU'), bot: !cfg.local2p, refill: isPractice });
      if (cfg.local2p) e.human = true; else botCtrl(e, lvl);
      if (isPractice) { p.practiceRefill = true; p.practiceInvincible = true; e.practiceInvincible = true; }
    }
    this.timer = cfg.mode === 'practice' ? Infinity : (cfg.mode === 'boss' ? bossDef(cfg.boss || 'yapper').time : cfg.mode === '2v2' ? 120 : 99) * 60;
    this.phase = 'intro'; this.phaseT = 0; this.slowmo = 1; this.paused = false; this.result = null;
    this.cam.x = 900; this.cam.y = 500;
    UI.onMatchStart(this);
  },
  debugBox(b) { this.debugBoxes.push({ b: { x: b.x, y: b.y, w: b.w, h: b.h }, c: 'rgba(255,0,0,.35)' }); },
  human() {
    if (Net.active && Net.localFid) return this.fighters[Net.localFid - 1] || this.fighters[0];
    return this.fighters.find(f => f.human && f.team === 0) || this.fighters[0];
  },

  onKO(tgt, att) {
    if (tgt.summon) { tgt.koT = FRAME; FX.label(tgt.x, tgt.textY(18), (tgt.ch.id === 'claude' ? 'CLAUDE' : tgt.name.toUpperCase()) + ' DOWN', '#ffd0b8', 18); return; }
    for (const t of [0, 1]) {
      if (this.phase !== 'fight') continue;
      const alive = this.fighters.some(f => f.team === t && f.alive && !f.summon);
      if (!alive) {
        if (this.config.mode === 'practice') {
          // practice: revive instantly
          setTimeout(() => { tgt.hp = 100; tgt.state = 'idle'; tgt.inv = 60; }, 900); return;
        }
        this.endMatch(1 - t, 'KO');
      }
    }
  },
  endMatch(winTeam, how) {
    this.phase = 'ko'; this.phaseT = 0; this.slowmo = 0.35; this.slowT = 50;
    this.result = { winTeam, how };
    // UPDATE 06: only a real KO win in the boss stage unlocks The Yapper (entering, losing or time-out never do)
    // UPDATE 09: the same rule for every boss — beating Boss N unlocks that character and Boss N+1
    if (this.config.mode === 'boss' && !Net.active && how === 'KO' && winTeam === 0) { const id = this.config.boss || 'yapper'; this.result.unlockNew = !Unlocks.set[id]; Unlocks.unlock(id); this.result.bossWin = true; this.result.bossId = id; }
    FX.flash = 8;
  },

  // ---------------- loop ----------------
  // Fixed 60 Hz simulation + interpolated rendering: physics never depends on the display's
  // refresh rate (60/90/120 Hz all simulate identically) and 120 Hz screens still look smooth.
  loop(t) {
    requestAnimationFrame(this._loop || (this._loop = tt => this.loop(tt))); // schedule first: an error can never stop the game
    const rawMs = this.last ? t - this.last : 16.7; this.last = t;
    const dt = Math.min(0.1, rawMs / 1000);
    let simMs = 0, renderMs = 0;
    try {
      const t0 = performance.now();
      if (this.phase !== 'menu' && !this.paused) {
        this.frameAcc += dt * this.slowmo;
        let n = 0;
        while (this.frameAcc >= DT && n < 4) { if (this.netGuest) Net.guestStep(); else this.step(); this.frameAcc -= DT; n++; }
        if (n === 4) this.frameAcc = Math.min(this.frameAcc, DT); // drop backlog instead of spiralling
      }
      this.alpha = this.paused || this.phase === 'menu' ? 1 : clamp(this.frameAcc / DT, 0, 1);
      const t1 = performance.now(); simMs = t1 - t0;
      this.render();
      renderMs = performance.now() - t1;
      UI.frame(this);
    } catch (e) {
      if (this.errors++ < 5) console.error('[Classroom Battlegrounds] frame error:', e);
    }
    if (this.phase !== 'menu' && !this.paused) Perf.record(rawMs, simMs, renderMs);
  },
  step() {
    FRAME++; this.phaseT++;
    if (this.debugBoxes.length) this.debugBoxes.length = 0;
    // previous positions for render interpolation + per-step enemy lists (one allocation per step, not per call)
    for (const f of this.fighters) { f.px = f.x; f.py = f.y; }
    for (const e of this.entities) { e.px = e.x; e.py = e.y; }
    this.enemyCache = [this.fighters.filter(o => o.team !== 0 && o.alive), this.fighters.filter(o => o.team !== 1 && o.alive)];
    if (this.slowT > 0 && --this.slowT === 0) this.slowmo = 1;
    if (this.phase === 'intro') {
      if (this.phaseT === 1 || this.phaseT === 45 || this.phaseT === 90) SFX.play('count');
      if (this.phaseT === 135) { this.phase = 'fight'; this.phaseT = 0; SFX.play('go'); }
    }
    for (const b of this.bots) b.update(this);
    for (const f of this.fighters) if (f.brain) f.brain.update(this);
    const fighting = this.phase === 'fight' || this.phase === 'ko';
    for (const f of this.fighters) {
      if (this.phase === 'intro') f.physics(this);
      else if (fighting || this.phase === 'result') f.update(this);
    }
    this.separate();
    for (const f of this.fighters) f.collectHits(this, Combat.pending);
    Combat.resolve(this);
    for (let i = 0; i < this.entities.length; i++) { const e = this.entities[i]; if (!e.dead) e.update(this); }
    let w = 0; for (const e of this.entities) if (!e.dead) this.entities[w++] = e; this.entities.length = w; // in-place removal
    FX.update();
    Arena.update(this.view);
    for (const f of this.fighters) f.animate(this);
    this.updateSummons();
    if (this.phase === 'fight' && this.timer !== Infinity) {
      this.timer--;
      if (this.timer <= 0) {
        const hp = t => this.fighters.filter(f => f.team === t && !f.summon).reduce((s, f) => s + f.hp, 0);
        const a = hp(0), b = hp(1);
        this.endMatch(this.config.mode === 'boss' ? 1 : a >= b ? 0 : 1, 'TIME'); // the boss can't be beaten on time
      }
    }
    if (this.phase === 'ko') {
      if (this.phaseT === 70) {
        for (const f of this.fighters.slice()) {
          if (f.summon) { this.removeSummon(f); continue; }
          if (f.team === this.result.winTeam && f.alive) { if (f.atk) f.cancelAttack(this); f.setState('victory'); f.vx = 0; }
          else if (f.alive) { if (f.atk) f.cancelAttack(this); f.setState('defeat'); f.vx = 0; }
        }
        const won = this.result.winTeam === this.human().team;
        SFX.play(this.config.local2p ? 'victory' : won ? 'victory' : 'defeat');
        if (typeof Cosmetics !== 'undefined' && !this.netGuest) Cosmetics.pickVictory(this); // SHOP: the winner's victory animation (drawing only)
      }
      if (this.phaseT === (this.result.va ? 70 + this.result.va.len + 20 : 170)) { this.phase = 'result'; UI.showResult(this); }
    }
    if (Net.active && Net.role === 'host') Net.hostAfterStep();
  },
  // summoned fighters (The Duck's Claude): leave after being knocked out, or when their owner is out
  updateSummons() {
    for (let i = this.fighters.length - 1; i >= 0; i--) {
      const f = this.fighters[i];
      if (!f.summon) continue;
      if ((!f.alive && FRAME - (f.koT || FRAME) > 45) || !f.owner || !f.owner.alive) this.removeSummon(f);
    }
  },
  removeSummon(f) {
    const i = this.fighters.indexOf(f); if (i < 0) return;
    for (const o of this.fighters) if (o.grabbedBy === f) Combat.release(o);
    FX.ring(f.x, f.y - 40, '#d97757', 60, 16, 4); for (let k = 0; k < 10; k++) FX.p({ x: f.x + rand(-20, 20), y: f.y - rand(10, 80), vx: rand(-2, 2), vy: -rand(1, 3), life: 30, size: rand(6, 10), color: 'rgba(255,220,200,', type: 'puff' });
    this.fighters.splice(i, 1);
    if (f.owner && f.owner.claude === f) { f.owner.claude = null; if (f.owner.ch.moves.s3.onSummonGone) f.owner.ch.moves.s3.onSummonGone(f.owner); }
  },
  // soft body separation so fighters don't stand inside each other
  separate() {
    const F = this.fighters;
    for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) {
      const a = F[i], b = F[j];
      if (!a.alive || !b.alive || a.state === 'dodge' || b.state === 'dodge' || a.state === 'grabbed' || b.state === 'grabbed' || a.state === 'pinned' || b.state === 'pinned') continue;
      if (Math.abs(a.y - b.y) > 60) continue;
      if (a.team === b.team && (a.summon || b.summon)) continue; // a companion can slip past its own team
      if (a.passThru || b.passThru) continue; // THE FOOTBALLER's Backheel Breaker dribbles past bodies
      const min = (a.ch.hurtW + b.ch.hurtW) * 0.72, d = b.x - a.x;
      if (Math.abs(d) < min) {
        const push = (min - Math.abs(d)) * 0.5, s = d === 0 ? (a.id < b.id ? 1 : -1) : sign(d);
        a.x = clamp(a.x - s * push, WORLD.wallL + 18, WORLD.wallR - 18); b.x = clamp(b.x + s * push, WORLD.wallL + 18, WORLD.wallR - 18);
      }
    }
  },

  // ---------------- camera & render ----------------
  updateCamera() {
    const fs = this.fighters.length ? this.fighters : [{ x: 900, y: WORLD.floor }];
    let x1 = 1e9, x2 = -1e9, top = 1e9;
    for (const f of fs) { x1 = Math.min(x1, f.x); x2 = Math.max(x2, f.x); top = Math.min(top, f.y - (f.height || 160)); }
    const W = this.W, H = this.H;
    const minVisH = this.touch ? 640 : 600;
    let viewW = clamp(x2 - x1 + 620, 1050, 1800);
    let s = W / viewW;
    s = Math.min(s, H / minVisH);
    viewW = W / s; const viewH = H / s;
    let cx = (x1 + x2) / 2;
    if (viewW < WORLD.w) cx = clamp(cx, viewW / 2, WORLD.w - viewW / 2); else cx = WORLD.w / 2;
    const bottomPad = this.touch ? viewH * 0.27 : viewH * 0.16;
    let bottom = WORLD.floor + bottomPad;
    let topY = bottom - viewH;
    if (top - 90 < topY) { topY = top - 90; bottom = topY + viewH; }
    const cy = (topY + bottom) / 2;
    const c = this.cam;
    c.x = lerp(c.x, cx, 0.12); c.y = lerp(c.y, cy, 0.12); c.s = lerp(c.s || s, s, 0.1);
  },
  render() {
    const ctx = this.ctx, W = this.W, H = this.H;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.phase === 'menu') {
      // the menu background is static: redraw only when it changes (resize / returning to menu)
      const key = this.canvas.width + 'x' + this.canvas.height + Arena.id;
      if (this._menuDrawnAt !== key || this._lastPhase !== 'menu') { this.renderMenuBg(ctx); this._menuDrawnAt = key; }
      this._lastPhase = 'menu'; return;
    }
    this._lastPhase = this.phase;
    // interpolate fighter/entity positions between the last two simulation steps
    const al = this.alpha, ents = this.entities, fs = this.fighters;
    for (const f of fs) { f.rx = f.x; f.ry = f.y; if (f.px !== undefined && Math.abs(f.x - f.px) < 120) { f.x = f.px + (f.x - f.px) * al; f.y = f.py + (f.y - f.py) * al; } }
    for (const e of ents) { e.rx = e.x; e.ry = e.y; if (e.px !== undefined && Math.abs(e.x - e.px) < 120) { e.x = e.px + (e.x - e.px) * al; e.y = e.py + (e.y - e.py) * al; } }
    try { this.renderWorld(ctx, W, H, ents, fs); }
    finally { for (const f of fs) { f.x = f.rx; f.y = f.ry; } for (const e of ents) { e.x = e.rx; e.y = e.ry; } } // always restore true positions
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (FX.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${FX.flash / 12})`; ctx.fillRect(0, 0, W, H); }
    drawAuraGlare(this, ctx, W, H); // UPDATE 09: Golden Aura glare — battle view only, under the HUD
    this.drawHUD(ctx);
  },
  renderWorld(ctx, W, H, ents, fs) {
    this.updateCamera();
    const c = this.cam;
    let sx = 0, sy = 0;
    if (FX.shakeAmt > 0) { sx = rand(-1, 1) * FX.shakeAmt; sy = rand(-1, 1) * FX.shakeAmt; }
    const k = this.dpr * c.s;
    const ex = this.dpr * (W / 2 + sx) - k * c.x, ey = this.dpr * (H / 2 + sy) - k * c.y;
    ctx.setTransform(k, 0, 0, k, ex, ey); ctx._a = k; ctx._e = ex; ctx._f = ey;
    // visible world rect (for culling)
    const v = this.view; v.x1 = (-ex) / k; v.y1 = (-ey) / k; v.x2 = (this.canvas.width - ex) / k; v.y2 = (this.canvas.height - ey) / k;
    FX.view = v;
    // the arena bitmap covers the screen, so the full-screen clear is only needed if the view leaves it
    if (v.x1 < Arena.ox || v.y1 < Arena.oy || v.x2 > Arena.ox + Arena.canvas.width || v.y2 > Arena.oy + Arena.canvas.height) {
      ctx.fillStyle = Arena.def.bg; ctx.fillRect(v.x1 - 10, v.y1 - 10, v.x2 - v.x1 + 20, v.y2 - v.y1 + 20);
    }
    Arena.draw(ctx, v);
    FX.drawFloor(ctx);
    for (const e of ents) if (e.layer === 'back' && this.onScreen(e.x, e.y, 260)) e.draw(ctx);
    const order = this._order || (this._order = []); order.length = 0;
    for (const f of fs) if (!f.human) order.push(f); for (const f of fs) if (f.human) order.push(f);
    for (const f of order) if (this.onScreen(f.x, f.y - 80, 260)) f.draw(ctx, this);
    for (const e of ents) if (e.layer !== 'back' && this.onScreen(e.x, e.y, 200)) e.draw(ctx);
    FX.draw(ctx);
    this.drawNameTags(ctx, fs);
    FX.drawTexts(ctx);
    if (Settings.hitboxes) for (const d of this.debugBoxes) { ctx.fillStyle = d.c; ctx.fillRect(d.b.x, d.b.y, d.b.w, d.b.h); }
  },
  onScreen(x, y, m) { const v = this.view; return x > v.x1 - m && x < v.x2 + m && y > v.y1 - m && y < v.y2 + m; },
  // ---- text helpers: optical centering from measured ink bounds (cached per font+string) ----
  textBox(ctx, text) {
    const key = ctx.font + '|' + text, m = this._tm || (this._tm = new Map());
    let r = m.get(key);
    if (!r) {
      const t = ctx.measureText(text);
      const asc = t.actualBoundingBoxAscent !== undefined ? t.actualBoundingBoxAscent : parseFloat(ctx.font.match(/(\d+)px/)[1]) * 0.7;
      const desc = t.actualBoundingBoxDescent !== undefined ? t.actualBoundingBoxDescent : 0;
      r = { w: t.width, asc, desc };
      if (m.size > 600) m.clear();
      m.set(key, r);
    }
    return r;
  },
  // draw text so its visible glyphs are centred on (cx, cy); align = 'center' | 'left' | 'right' anchors x
  textAt(ctx, text, x, cy, align = 'center', stroke = 0) {
    const b = this.textBox(ctx, text);
    ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    const y = cy + (b.asc - b.desc) / 2;
    if (stroke) { ctx.lineWidth = stroke; ctx.strokeText(text, x, y); }
    ctx.fillText(text, x, y);
    return b;
  },
  pill(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); },

  // Name tags above fighters. Tags that would overlap are stacked so they never cover each other.
  layoutTags(fs) {
    const tags = this._tags || (this._tags = []); tags.length = 0;
    for (const f of fs) {
      if (f.state === 'ko' && f.grounded) continue;
      if (this.result && this.result.va && (this.phase === 'ko' || this.phase === 'result') && this.phaseT > 70) continue; // SHOP: no name tags while a victory animation moves the fighters
      const y = f.y - f.height - 26 - (f.ch.hatH && !(f.ch.guard && f.hatOff > 0) ? f.ch.hatH : 0) + (f.state === 'knockdown' ? f.height - 30 : 0); // tall hats (chef's toque, Yangzi's plume) push the tag up
      tags.push({ f, x: f.x, y, w: 0 });
    }
    tags.sort((a, b) => b.y - a.y);
    return tags;
  },
  drawNameTags(ctx, fs) {
    const tags = this.layoutTags(fs);
    const arrowOn = this.phase !== 'result' && this.phase !== 'ko' && this.phase !== 'menu';
    ctx.font = '800 15px "Baloo 2", system-ui, sans-serif';
    for (let i = 0; i < tags.length; i++) {
      const t = tags[i], f = t.f, label = /^P\d$/.test(f.tag) ? f.tag : f.name;
      t.w = this.textBox(ctx, label).w + 18;
      for (let j = 0; j < i; j++) { const o = tags[j]; if (Math.abs(o.x - t.x) < Math.max(o.w, 56) / 2 + Math.max(t.w, 56) / 2 + 6 && Math.abs(o.y - t.y) < 40) t.y = o.y - 42; } // clear the pill + its mini HP bar
      const mine = f.human && !f.summon && arrowOn; // UPDATE 05: yellow arrow over the fighter this device controls
      f.tagTop = t.y - (mine ? 64 : 30); // floating combat text starts above this (and above the arrow)
      if (!this.onScreen(t.x, t.y, 80)) continue;
      if (mine) this.drawPlayerArrow(ctx, t.x, t.y - 36 + Math.sin(performance.now() * 0.0055) * 3);
      const ph = 20, py = t.y - 15; // pill: 20 tall, its centre is the text centre
      ctx.fillStyle = TEAM_COLORS[f.team]; ctx.globalAlpha = 0.92;
      this.pill(ctx, t.x - t.w / 2, py, t.w, ph, 10); ctx.fill();
      ctx.beginPath(); ctx.moveTo(t.x - 5, py + ph); ctx.lineTo(t.x + 5, py + ph); ctx.lineTo(t.x, py + ph + 5); ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = '#fff';
      this.textAt(ctx, label, t.x, py + ph / 2);
      // mini HP bar, centred above the pill
      const bw = 56, by = py - 9; ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(t.x - bw / 2, by, bw, 5);
      const hq = f.hp / (f.maxHp || 100); ctx.fillStyle = hq > 0.4 ? '#5dff8b' : hq > 0.2 ? '#ffd23f' : '#ff4d5e'; ctx.fillRect(t.x - bw / 2, by, bw * hq, 5);
      if (f.guard < GUARD.max - 1 || f.guardLocked) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(t.x - bw / 2, by - 5, bw, 3); ctx.fillStyle = f.guardLocked ? '#ff7b54' : '#7df9ff'; ctx.fillRect(t.x - bw / 2, by - 5, bw * f.guard / GUARD.max, 3); }
    }
  },

  // Downward yellow arrow; (x, tipY) = tip, which sits just above the name tag's HP / guard bars.
  drawPlayerArrow(ctx, x, tipY) {
    ctx.beginPath();
    ctx.moveTo(x, tipY); ctx.lineTo(x - 14, tipY - 14); ctx.lineTo(x - 6, tipY - 14); ctx.lineTo(x - 6, tipY - 26);
    ctx.lineTo(x + 6, tipY - 26); ctx.lineTo(x + 6, tipY - 14); ctx.lineTo(x + 14, tipY - 14); ctx.closePath();
    ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(42,26,20,.85)'; ctx.stroke(); // dark outline for contrast
    ctx.fillStyle = '#ffd23f'; ctx.fill();
  },
  // ---- HUD layout (HUD units; scaled by k). Left side is mirrored for team 1. ----
  hudLayout(VW) {
    const L = { M: 14, R: 32, ring: 4 };
    L.pcx = L.M + L.R + L.ring;            // portrait centre x (from the outer edge)
    L.barY = 20; L.barH = 24;              // main health bar
    L.guardY = L.barY + L.barH + 6; L.guardH = 6; // guard meter, directly under the health bar
    L.pcy = L.barY + 27;                   // portrait centre y: middle of bar + guard + info row
    L.bx = L.pcx + L.R + L.ring + 12;      // bar start (from the outer edge)
    L.timerW = 88; L.timerH = 52; L.timerY = L.barY + L.barH / 2 - 26; // timer box centred on the bar row
    L.barW = Math.max(160, Math.min(380, VW / 2 - L.timerW / 2 - 18 - L.bx));
    L.infoY = L.guardY + L.guardH + 15;   // centre line of the name / HP row
    L.pauseY = L.timerY + L.timerH + 6; L.pauseW = 56; L.pauseH = 30;
    return L;
  },
  drawHUD(ctx) {
    const W = this.W, H = this.H;
    const k = clamp(Math.min(W / 1150, H / 640), 0.5, 1.25);
    ctx.save(); ctx.scale(k, k);
    const VW = W / k, L = this.hudLayout(VW);
    if (this._hudKey !== W + 'x' + H) { this._hudKey = W + 'x' + H; UI.placePause(k, L); }
    const teams = [0, 1].map(t => this.fighters.filter(f => f.team === t && !f.summon));
    const ink = 'rgba(20,14,40,.9)';
    const pipRow = !this.touch && this.fighters.some(f => f.human); // keyboard cooldown row reserved on both sides
    const bossMode = this.config && this.config.mode === 'boss';
    for (const t of [0, 1]) {
      if (bossMode && t === 1) continue; // the boss gets its own bar instead
      const side = t === 0 ? 1 : -1, edge = t === 0 ? 0 : VW;
      const X = v => edge + side * v; // mirrored x: distance from this side's screen edge
      teams[t].forEach((f, i) => {
        const big = i === 0;
        if (big) {
          // portrait
          const px = X(L.pcx), py = L.pcy;
          this.portrait(ctx, f, px, py, L.R, t);
          // bar (fills from the portrait side, like a mirror image)
          const w = L.barW, bx = t === 0 ? X(L.bx) : X(L.bx) - w, y = L.barY, h = L.barH;
          this.hpBar(ctx, f, bx, y, w, h, t);
          this.guardBar(ctx, f, bx, L.guardY, w, L.guardH, t);
          // info row: name pill at the portrait end, HP value pill at the far end
          ctx.font = '800 16px "Baloo 2", system-ui, sans-serif';
          const nm = f.tag ? `${f.name} · ${f.tag}` : f.name, nb = this.textBox(ctx, nm);
          const nw = nb.w + 16, nx = t === 0 ? bx - 4 : bx + w + 4 - nw;
          ctx.fillStyle = 'rgba(20,14,40,.62)'; this.pill(ctx, nx, L.infoY - 11, nw, 22, 11); ctx.fill();
          ctx.fillStyle = '#fff'; this.textAt(ctx, nm, nx + nw / 2, L.infoY);
          const hpTxt = String(Math.ceil(f.hp)); ctx.font = '800 16px "Baloo 2", system-ui, sans-serif';
          const hw = Math.max(40, this.textBox(ctx, '100').w + 16), hx = t === 0 ? bx + w + 4 - hw : bx - 4;
          ctx.fillStyle = 'rgba(20,14,40,.62)'; this.pill(ctx, hx, L.infoY - 11, hw, 22, 11); ctx.fill();
          ctx.fillStyle = f.hp > 40 ? '#b8ffd0' : f.hp > 20 ? '#ffe680' : '#ff9a9a'; this.textAt(ctx, hpTxt, hx + hw / 2, L.infoY);
          // keyboard cooldown pips: a row under the info row, starting under the name
          if (f.human && !this.touch) this.cdPips(ctx, f, t === 0 ? bx + 10 : bx + w - 10, L.infoY + 26, side);
        } else {
          // teammate rows (2v2): small portrait aligned to the big one's column, compact bar + name
          const rowY = L.infoY + 30 + (pipRow ? 30 : 0) + (i - 1) * 34, R = 15; // same height on both sides
          this.portrait(ctx, f, X(L.pcx), rowY, R, t);
          const w = L.barW * 0.6, bx = t === 0 ? X(L.bx) : X(L.bx) - w, h = 12;
          this.hpBar(ctx, f, bx, rowY - h / 2, w, h, t);
          ctx.font = '800 13px "Baloo 2", system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.strokeStyle = ink;
          const nm = `${f.name} · ${f.tag} · ${Math.ceil(f.hp)}`;
          this.textAt(ctx, nm, t === 0 ? bx + w + 10 : bx - 10, rowY, t === 0 ? 'left' : 'right', 4);
        }
      });
    }
    // timer (centred on screen, digits optically centred in the box)
    const cx = VW / 2;
    ctx.fillStyle = 'rgba(20,14,40,.85)'; this.pill(ctx, cx - L.timerW / 2, L.timerY, L.timerW, L.timerH, 14); ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = this.timer < 600 && this.timer !== Infinity ? '#ff6b6b' : '#fff'; ctx.font = '900 34px "Baloo 2", system-ui';
    this.textAt(ctx, this.timer === Infinity ? '∞' : String(Math.ceil(this.timer / 60)), cx, L.timerY + L.timerH / 2);
    if (this.config && this.config.mode !== '1v1') {
      ctx.font = '700 12px "Baloo 2", system-ui'; ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = ink;
      const ly = Math.max(L.pauseY + L.pauseH, (this.pauseBottom || 0) / k) + 13;
      this.textAt(ctx, this.config.mode === '2v2' ? '2 VS 2' : bossMode ? 'BOSS FIGHT' : 'PRACTICE · ' + (BOT_LEVELS[this.config.difficulty] ? BOT_LEVELS[this.config.difficulty].label : 'Dummy'), cx, ly, 'center', 3);
      if (bossMode) drawBossBar(this, ctx, VW, ly + 34);
    }
    // combo counters for humans (mirrored: [number][HITS] on the left, [HITS][number] on the right)
    for (const f of this.fighters) {
      if (!f.human || f.comboShow.t <= 0 || f.comboShow.n < 2) continue;
      const left = f.team === 0, x = left ? 30 : VW - 30, y = 200, a = Math.min(1, f.comboShow.t / 20);
      const pop = 1 + Math.max(0, (f.comboShow.t - 80) / 10) * 0.3;
      ctx.globalAlpha = a; ctx.save(); ctx.translate(x, y); ctx.scale(pop, pop); ctx.strokeStyle = '#1a1030';
      const n = String(f.comboShow.n);
      ctx.font = '900 54px "Baloo 2", system-ui'; const nb = this.textBox(ctx, n);
      ctx.font = '900 24px "Baloo 2", system-ui'; const hb = this.textBox(ctx, 'HITS');
      const nx = left ? 0 : -(hb.w + 8), hx = left ? nb.w + 8 : 0;
      ctx.font = '900 54px "Baloo 2", system-ui'; ctx.fillStyle = f.ch.color; this.textAt(ctx, n, nx, 0, left ? 'left' : 'right', 8);
      ctx.font = '900 24px "Baloo 2", system-ui'; ctx.fillStyle = '#fff'; this.textAt(ctx, 'HITS', hx, 6, left ? 'left' : 'right', 6);
      ctx.font = '800 16px "Baloo 2", system-ui'; this.textAt(ctx, Math.round(f.comboShow.dmg) + ' damage', 0, 38, left ? 'left' : 'right', 5);
      ctx.restore(); ctx.globalAlpha = 1;
    }
    // intro / KO banners
    const VH = H / k;
    if (this.phase === 'intro') {
      const n = 3 - Math.floor(this.phaseT / 45);
      this.banner(ctx, VW / 2, VH * 0.42, n > 0 ? String(n) : 'FIGHT!', n > 0 ? '#fff' : '#ffd23f', 110, (this.phaseT % 45) / 45);
    } else if (this.phase === 'fight' && this.phaseT < 40) this.banner(ctx, VW / 2, VH * 0.42, 'FIGHT!', '#ffd23f', 110, this.phaseT / 40);
    else if (this.phase === 'ko' && this.result && !(this.result.va && this.phaseT > 80)) { // SHOP: the K.O. banner clears for a victory animation
      this.banner(ctx, VW / 2, VH * 0.4, this.result.how === 'TIME' ? 'TIME!' : 'K.O.!', '#ff4d5e', 120, Math.min(1, this.phaseT / 30) * 0.3);
    }
    ctx.restore();
  },
  portrait(ctx, f, px, py, R, t) {
    ctx.fillStyle = TEAM_COLORS[t]; ctx.beginPath(); ctx.arc(px, py, R + 4, 0, 7); ctx.fill();
    ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.arc(px, py, R, 0, 7); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(px, py, R, 0, 7); ctx.clip(); ctx.translate(px, py + R * 0.18); ctx.scale(t === 0 ? 1 : -1, 1);
    drawHead(ctx, f.ch.id, R * 0.62, f.alive ? 'normal' : 'ko'); ctx.restore();
  },
  hpBar(ctx, f, bx, y, w, h, t) {
    ctx.fillStyle = 'rgba(20,14,40,.75)'; this.pill(ctx, bx - 4, y - 4, w + 8, h + 8, 8); ctx.fill();
    const mh = f.maxHp || 100, pct = f.hp / mh, dp = clamp(f.dispHp / mh, 0, 1);
    const fillX = p => t === 0 ? bx : bx + w * (1 - p);
    ctx.fillStyle = '#fff'; ctx.fillRect(fillX(dp), y, w * dp, h);
    ctx.fillStyle = this.barGrad(ctx, y, h, pct > 0.4 ? 0 : pct > 0.2 ? 1 : 2); ctx.fillRect(fillX(pct), y, w * pct, h);
    if (f.shield > 0) { const sp = clamp(f.shield / mh, 0, 1); ctx.fillStyle = 'rgba(170,225,255,.85)'; ctx.fillRect(t === 0 ? bx : bx + w * (1 - sp), y, w * sp, h * 0.45); } // transformation shield
  },
  guardBar(ctx, f, bx, y, w, h, t) {
    const p = clamp(f.guard / GUARD.max, 0, 1);
    ctx.fillStyle = 'rgba(20,14,40,.75)'; this.pill(ctx, bx - 2, y - 2, w + 4, h + 4, 4); ctx.fill();
    const blink = f.guardLocked && FRAME % 20 < 10;
    ctx.fillStyle = f.guardLocked ? (blink ? '#ff7b54' : '#b8533a') : p > 0.5 ? '#7df9ff' : p > 0.25 ? '#ffd166' : '#ff9a6b';
    ctx.fillRect(t === 0 ? bx : bx + w * (1 - p), y, w * p, h);
    if (f.guardLocked) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx + w * 0.5 - 6, y - 2); ctx.lineTo(bx + w * 0.5 + 2, y + h / 2); ctx.lineTo(bx + w * 0.5 - 4, y + h + 2); ctx.stroke(); }
  },
  cdPips(ctx, f, x0, cy, side) {
    const keys = ['s1', 's2', 's3', 'dodge'], lbl = f.ctrl === Input.p1 || (Net.active && f.human) ? ['K', 'L', 'I', '⇧'] : ['.', '/', ';', '⇧'];
    ctx.font = '800 12px "Baloo 2", system-ui';
    keys.forEach((kk, j) => {
      const cx = x0 + side * j * 32, max = kk === 'dodge' ? DODGE.cd : f.ch.moves[kk].cd * 60, r = 12, rem = f.cd[kk];
      ctx.fillStyle = rem > 0 ? 'rgba(20,14,40,.8)' : f.ch.color; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
      if (rem > 0) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - rem / Math.max(rem, max))); ctx.fill(); }
      ctx.fillStyle = rem > 0 ? '#fff' : '#1a1030';
      this.textAt(ctx, rem > 0 ? String(Math.ceil(rem / 60)) : lbl[j], cx, cy);
    });
  },
  // health-bar gradients are created once per (position, colour) and reused every frame
  barGrad(ctx, y, h, tier) {
    const key = y * 100 + h * 3 + tier, m = this._grads || (this._grads = new Map());
    let gr = m.get(key);
    if (!gr) {
      const C = [['#7dffa8', '#21c45d'], ['#ffe066', '#f0a500'], ['#ff6b6b', '#d62839']][tier];
      gr = ctx.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, C[0]); gr.addColorStop(1, C[1]); m.set(key, gr);
    }
    return gr;
  },
  banner(ctx, x, y, text, color, size, t) {
    const sc = 1 + (1 - Math.min(1, t * 3)) * 0.6, a = t > 0.8 ? (1 - t) * 5 : 1;
    ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.translate(x, y); ctx.scale(sc, sc); ctx.rotate(-0.04);
    ctx.font = `900 ${size}px "Baloo 2", system-ui`; ctx.strokeStyle = '#1a1030'; ctx.fillStyle = color;
    this.textAt(ctx, text, 0, 0, 'center', 14);
    ctx.restore();
  },
  renderMenuBg(ctx) {
    const W = this.W, H = this.H;
    const s = Math.max(W / 1800, H / 1000);
    ctx.fillStyle = '#2b2440'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(s, s); ctx.translate(-900, -470);
    Arena.draw(ctx);
    ctx.restore();
    ctx.fillStyle = 'rgba(26,16,48,.55)'; ctx.fillRect(0, 0, W, H);
  }
};
