// heavy skills that can't be blocked (bots dodge these instead)
const UNBLOCKABLE_MOVES = new Set(['tuff:s1', 'tuff:s3', 'kung:s1', 'minipi:s3', 'omelette:s3', 'smiley:s2']);
const UNBLOCKABLE_ENTITY = en => (typeof Piano !== 'undefined' && en instanceof Piano) || (typeof FartGrenade !== 'undefined' && en instanceof FartGrenade) || (typeof Backpack !== 'undefined' && en instanceof Backpack);
// ===== BOTS: spacing, threat reaction (dodge/block), skill selection, combo routes =====
const BOT_LEVELS = {
  dummy: null,
  easy:   { react: 30, think: 22, aggr: 0.35, dodge: 0.10, block: 0.14, combo: 0.15, breakout: 0.004, jump: 0.004, label: 'Easy' },
  normal: { react: 16, think: 10, aggr: 0.60, dodge: 0.30, block: 0.33, combo: 0.50, breakout: 0.015, jump: 0.008, label: 'Normal' },
  hard:   { react: 7,  think: 4,  aggr: 0.85, dodge: 0.55, block: 0.40, combo: 0.90, breakout: 0.05,  jump: 0.010, label: 'Hard' }
};
const PREF_DIST = { minipi: 190, omelette: 230, conductor: 215, tuff: 80, kung: 60 }; // Conductor hovers at Stab range

const BOT_THINK = { easy: { conductor: 0.5, gramps: 0.6 }, normal: { conductor: 0.5, gramps: 0.6 }, hard: { conductor: 0.7 } }; // per-level decision speed for kits with narrow windows

class Bot {
  constructor(f, level) {
    this.f = f; this.c = f.ctrl; this.level = level; this.L = BOT_LEVELS[level];
    this.timer = 0; this.reactAt = 0; this.threatId = null; this.blockT = 0; this.comboTried = null; this.strafe = 0; this.pdNoise = rand(-30, 30);
  }
  tap(a) { this.c.release(a); this.c.press(a); }
  update(g) {
    const f = this.f, c = this.c, L = this.L;
    // release one-frame taps
    for (const a of ['jump', 'punch', 's1', 's2', 's3', 'dodge']) if (c.held[a] && FRAME - (c.pressT[a] || 0) > 1) c.release(a);
    c.down = false; c.run = false;
    if (!L || !f.alive || g.phase !== 'fight') { c.mx = 0; return; }
    let tgt = f.nearestEnemy(g);
    if (tgt && tgt.summon) { // focus the real opponent unless the companion is clearly closer
      let best = null, bd = 1e9; for (const o of f.enemies(g)) if (!o.summon) { const d = Math.abs(o.x - f.x); if (d < bd) { bd = d; best = o; } }
      if (best && bd < Math.abs(tgt.x - f.x) + 160) tgt = best;
    }
    if (!tgt) { c.mx = 0; return; }
    const dx = tgt.x - f.x, adx = Math.abs(dx), dy = tgt.y - f.y;

    // ----- escape from long combos -----
    if (STUN_STATES.has(f.state) && f.combo.n >= 3 && f.cd.dodge <= 0 && Math.random() < L.breakout * 4) { c.mx = -sign(dx); this.tap('dodge'); return; }
    if (f.state === 'attack') return this.continueCombo(g, tgt, adx, dx);
    if (!f.canAct()) { c.mx = 0; return; }

    // ----- defence -----
    if (this.blockT > 0 && !f.guardLocked) { this.blockT--; c.mx = 0; c.down = true; return; }
    const th = this.findThreat(g);
    if (th) {
      if (this.threatId !== th.id) { this.threatId = th.id; this.reactAt = FRAME + L.react + randi(0, 6); this.decided = false; }
      if (FRAME >= this.reactAt && !this.decided) {
        this.decided = true;
        const r = Math.random();
        if (r < L.dodge && f.cd.dodge <= 0) { c.mx = th.dodgeDir || -sign(dx); this.tap('dodge'); return; }
        if (r < L.dodge + L.block && f.grounded && th.blockable && !f.guardLocked && f.guard > 25) { this.blockT = 22; c.mx = 0; c.down = true; return; }
        if (r < L.dodge + L.block + 0.1 && f.grounded) { this.tap('jump'); }
      }
    } else this.threatId = null;

    // ----- offence -----
    if (--this.timer <= 0) {
      const th = Math.max(2, Math.round(L.think * ((BOT_THINK[this.level] || {})[f.ch.id] || 1))); // some kits need quicker decisions to use their narrow windows
      this.timer = th + randi(0, th);
      this.g = g;
      const opts = this.options(tgt, adx, dy);
      if (opts.length && Math.random() < L.aggr) {
        const pick = opts[randi(0, opts.length - 1)];
        c.mx = sign(dx); this.tap(pick); this.comboTried = null; return;
      }
      if (Math.random() < 0.25) this.strafe = randi(-1, 1) * randi(8, 20);
    }

    // ----- movement & spacing -----
    const pd = (PREF_DIST[f.ch.id] || 120) + this.pdNoise;
    let mx = 0;
    if (adx > pd + 40) { mx = sign(dx); c.run = adx > 420; }
    else if (adx < pd - 70 && pd > 150) mx = -sign(dx);
    else if (this.strafe) { mx = sign(this.strafe); this.strafe -= sign(this.strafe); }
    c.mx = mx;
    // vertical navigation
    if (f.grounded) {
      if (dy < -110 && adx < 260 && Math.random() < 0.08) this.tap('jump');
      else if (dy > 60 && f.y < WORLD.floor - 1 && Math.random() < 0.05) { c.down = true; this.tap('jump'); }
      else if (Math.random() < L.jump) this.tap('jump');
    } else if (f.vy > 2 && dy < -60 && f.jumpsLeft > 0 && Math.random() < 0.05) this.tap('jump');
  }
  options(tgt, adx, dy) {
    const f = this.f, out = [];
    const ady = Math.abs(dy);
    for (const k of ['s1', 's2', 's3']) {
      if (f.cd[k] > 0) continue;
      const m = f.ch.moves[k], ai = m.ai || {};
      if (adx < (ai.min || 0) || adx > (ai.max || 200)) continue;
      if (m.canUse && !m.canUse(f, this.g)) continue;
      if (ady > (ai.dy || 140)) continue;
      // big committal moves are smarter on a stunned target
      if ((f.ch.id === 'tuff' && k !== 's2') && tgt.state !== 'stunned' && Math.random() < 0.35) continue;
      out.push(k);
    }
    if (f.cd.punch <= 0 && adx < 92 && ady < 70) { out.push('punch'); out.push('punch'); }
    return out;
  }
  continueCombo(g, tgt, adx, dx) {
    const f = this.f, a = f.atk, c = this.c;
    if (a.key === 's3' && f.ch.id === 'kung') { c.mx = sign(dx); c.held.punch = true; }
    if (!a.confirmed || this.comboTried === a) return;
    if (a.t < (a.m.cancelFrom || a.m.startup || 1)) return;
    this.comboTried = a;
    if (Math.random() > this.L.combo) return;
    if (a.key === 'punch' && a.step < f.ch.punch.length - 1 && Math.random() < 0.6) { this.tap('punch'); this.comboTried = null; return; }
    const list = (a.key === 'punch' ? f.ch.punchCancels : (a.m.cancels || [])).filter(k => k === 'punch' ? f.cd.punch <= 0 : f.cd[k] <= 0);
    if (!list.length) return;
    const k = list[randi(0, list.length - 1)];
    c.mx = sign(dx); this.tap(k);
  }
  findThreat(g) {
    const f = this.f;
    for (const e of f.enemies(g)) {
      if (e.state !== 'attack' || !e.atk) continue;
      const m = e.atk.m, range = ((m.ai && m.ai.max) || 110) + 40;
      const facingMe = sign(f.x - e.x) === e.facing;
      if (Math.abs(e.x - f.x) < range && (facingMe || m.ai) && e.atk.t <= (m.startup || 6) + 2)
        return { id: e.atk, blockable: !UNBLOCKABLE_MOVES.has(e.ch.id + ':' + e.atk.key), dodgeDir: -sign(e.x - f.x) };
    }
    for (const en of g.entities) {
      if (en.team === f.team || en.dead) continue;
      if (en instanceof LandingMarker && Math.abs(en.x - f.x) < 200) return { id: en, blockable: false, dodgeDir: sign(f.x - en.x) || 1 };
      if (en.danger && Math.abs(en.x - f.x) < (en.dangerR || 200)) return { id: en, blockable: true, dodgeDir: sign(f.x - en.x) || 1 }; // UPDATE 09: marked drop zones
      if (en.vx !== undefined && Math.abs(en.x - f.x) < 200 && sign(f.x - en.x) === sign(en.vx || 0)) return { id: en, blockable: !UNBLOCKABLE_ENTITY(en), dodgeDir: sign(en.vx) };
    }
    return null;
  }
}
