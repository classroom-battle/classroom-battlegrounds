// ===== UPDATE 09: BOSS BATTLE EXPANSION =====
// Six bosses in order (The Yapper stays Boss 1), five new teacher bosses with their own arenas, skills
// and boss AI, saved progression (each win unlocks the next boss and that teacher as a playable
// character). Boss fights use a separate boss configuration (boss HP, boss damage multiplier, boss AI);
// the playable characters below always use normal PvP stats (100 HP, no multipliers).

// ---------------- sounds (synthesised, like the rest) ----------------
Object.assign(SFX.lib, {
  type: () => { for (let i = 0; i < 6; i++) SFX.tone(1700 + Math.random() * 700, 0.02, 'square', 0.03, null, i * 0.05); },
  code: () => { SFX.tone(660, 0.08, 'square', 0.06, 1320); SFX.tone(990, 0.1, 'square', 0.05, null, 0.08); },
  meow: () => { SFX.tone(650, 0.16, 'triangle', 0.08, 1050); SFX.tone(1050, 0.16, 'triangle', 0.06, 600, 0.14); },
  crash: () => { SFX.tone(70, 0.4, 'sine', 0.5, 35); SFX.noise(0.5, 0.4, 700); },
  book: () => { SFX.noise(0.08, 0.45, 1200, 'bandpass', 0, 0.8); SFX.tone(140, 0.1, 'sine', 0.3, 70); },
  stare: () => { SFX.tone(200, 0.5, 'sawtooth', 0.05, 90); SFX.tone(1200, 0.4, 'sine', 0.03, 1600, 0.05); },
  freeze: () => { SFX.noise(0.3, 0.2, 6000, 'highpass'); SFX.tone(1500, 0.2, 'sine', 0.05, 2400); },
  globe: () => SFX.noise(0.55, 0.14, 900, 'bandpass', 0, 4),
  horn: () => { [196, 247, 294].forEach((f, i) => SFX.tone(f, 0.22, 'sawtooth', 0.07, null, i * 0.12)); },
  plane: () => { SFX.noise(1.2, 0.2, 500, 'bandpass', 0, 0.8); SFX.tone(110, 1.2, 'sawtooth', 0.04, 90); },
  boom: () => { SFX.tone(60, 0.45, 'sine', 0.55, 30); SFX.noise(0.45, 0.45, 500); },
  gallop: () => { for (let i = 0; i < 4; i++) SFX.tone(120, 0.05, 'sine', 0.3, 80, i * 0.11); },
  minus: () => SFX.tone(520, 0.07, 'square', 0.06, 380),
  sticker: () => { SFX.noise(0.06, 0.25, 3000, 'highpass'); SFX.tone(880, 0.08, 'triangle', 0.06, 1200); },
  kick45: () => { SFX.noise(0.1, 0.3, 2000, 'bandpass', 0, 0.7); SFX.tone(180, 0.12, 'sine', 0.35, 90); },
  toss: () => SFX.noise(0.12, 0.15, 2500, 'bandpass', 0, 1.2),
  slam: () => { SFX.tone(55, 0.5, 'sine', 0.6, 30); SFX.noise(0.5, 0.5, 400); },
  lotus: () => { [660, 880, 990].forEach((f, i) => SFX.tone(f, 0.25, 'sine', 0.05, null, i * 0.06)); },
  aura: () => { [392, 494, 587, 784].forEach((f, i) => SFX.tone(f, 0.6, 'sine', 0.05, null, i * 0.05)); },
  bell: () => { SFX.tone(180, 2.2, 'sine', 0.35, 170); SFX.tone(362, 1.6, 'sine', 0.12, 350); SFX.tone(540, 1.0, 'sine', 0.06, 520); },
  punch_comvech: () => { SFX.tone(700, 0.05, 'square', 0.06, 400); SFX.noise(0.06, 0.22, 2600); },
  punch_barley: () => { SFX.tone(380, 0.06, 'triangle', 0.12, 220); SFX.noise(0.06, 0.25, 1800); },
  punch_villailak: () => { SFX.tone(820, 0.05, 'triangle', 0.08, 520); SFX.noise(0.05, 0.22, 2800); },
  punch_pinkie: () => { SFX.tone(600, 0.05, 'triangle', 0.1, 360); SFX.noise(0.06, 0.24, 2200); },
  punch_buddha: () => { SFX.tone(150, 0.1, 'sine', 0.35, 70); SFX.noise(0.08, 0.3, 900); },
  punch_spearman: () => { SFX.noise(0.08, 0.25, 4000, 'highpass'); SFX.tone(260, 0.06, 'sine', 0.2, 140); }
});

// ---------------- shared helpers ----------------
const nearestFoe = (f, g, maxD = 1e9) => { let b = null, bd = maxD; for (const e of g.fighters) if (e.team !== f.team && e.alive && !e.summon) { const d = Math.abs(e.x - f.x); if (d < bd) { bd = d; b = e; } } return b; }; // works for fighters and entities
// hit every enemy overlapping box once (entities keep their own per-target hit list)
function entityHits(en, g, box, h, srcX, opts) {
  let any = null;
  for (const e of g.fighters) {
    if (e.team === en.team || !e.alive || (en.hits && en.hits[e.id])) continue;
    if (!rectsOverlap(box, e.hurtbox())) continue;
    const r = Combat.hit(en.owner, e, h, srcX, g, opts);
    if (r === 'miss') continue;
    if (en.hits) en.hits[e.id] = 1;
    en.confirm(r); any = r;
  }
  return any;
}

// ================= ENTITIES =================
// Floating text projectile: "hello world", "-1 ค่ะ", "-7"… Optional gentle homing (limited turn rate,
// switched off for good once it misses, e.g. through a dodge). Hits once.
class TextShot extends Entity {
  constructor(owner, text, x, y, vx, o) {
    super(owner); this.isProjectile = true; this.text = text; this.x = x; this.y = y; this.vx = vx; this.vy = 0;
    this.dmg = o.dmg; this.stun = o.stun || 16; this.k0 = o.kb ? o.kb[0] : 4; this.k1 = o.kb ? o.kb[1] : 1; this.col = o.color || '#fff';
    this.size = o.size || 26; this.life = o.life || 70; this.homing = o.homing || 0; this.spd = Math.abs(vx); this.passed = 0;
    this.digital = o.digital ? 1 : 0; this.thai = o.thai ? 1 : 0; this.snd = o.sfx || 'minus'; this.hw = Math.max(18, text.length * this.size * (this.thai ? 0.26 : 0.29));
  }
  update(g) {
    this.t++;
    if (this.homing && !this.passed) {
      const e = nearestFoe(this, g, 900);
      if (e) {
        const want = Math.atan2(e.cy - this.y, e.x - this.x), cur = Math.atan2(this.vy, this.vx);
        let d = want - cur; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        const a = cur + clamp(d, -this.homing, this.homing); this.vx = Math.cos(a) * this.spd; this.vy = Math.sin(a) * this.spd;
        if (sign(e.x - this.x) !== sign(this.vx) && Math.abs(e.x - this.x) > 60) this.passed = 1; // flew past: stop chasing
      }
    }
    this.x += this.vx; this.y += this.vy;
    if (this.digital && this.t % 4 === 0) FX.p({ x: this.x - sign(this.vx) * (this.hw + 6), y: this.y + rand(-12, 12), vx: -this.vx * 0.1, vy: 0, life: 14, size: 3, color: '#4cff8a' });
    const box = this.rect(this.x - this.hw, this.y - this.size * 0.5, this.hw * 2, this.size);
    if (Settings.hitboxes) g.debugBox(box);
    for (const e of g.fighters) {
      if (e.team === this.team || !e.alive || Math.abs(e.x - this.x) > this.hw + 80 || !rectsOverlap(box, e.hurtbox())) continue;
      const r = Combat.hit(this.owner, e, { cat: 'ranged', dmg: this.dmg, kind: 'hit', kb: [this.k0, this.k1], stun: this.stun, power: 4, color: this.col, sfx: this.snd, dir: sign(this.vx) || 1 }, this.x - this.vx * 2, g, { hx: this.x, hy: this.y });
      if (r === 'miss') { this.passed = 1; continue; }
      this.confirm(r); this.dead = true;
      FX.sparks(this.x, this.y, this.col, 8, 6, -sign(this.vx)); FX.ring(this.x, this.y, this.col, 34, 10, 3);
      return;
    }
    if (this.t > this.life || this.x < WORLD.wallL - 40 || this.x > WORLD.wallR + 40 || this.y > WORLD.floor + 20) { this.dead = true; FX.p({ x: this.x, y: this.y, vx: 0, vy: -1, life: 16, size: 12, color: 'rgba(255,255,255,', type: 'puff' }); }
  }
  draw(ctx) {
    ctx.save(); ctx.translate(this.x, this.y);
    ctx.font = this.digital ? `700 ${this.size}px ui-monospace, Menlo, Consolas, monospace` : this.thai ? `700 ${this.size}px "Mitr", system-ui` : `900 ${this.size}px "Baloo 2", system-ui`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (this.digital) { ctx.fillStyle = 'rgba(10,30,18,.75)'; rr(ctx, -this.hw - 6, -this.size * 0.62, this.hw * 2 + 12, this.size * 1.24, 6); ctx.fill(); ctx.strokeStyle = '#4cff8a'; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.lineJoin = 'round'; ctx.strokeStyle = this.digital ? 'rgba(0,0,0,0)' : INK; ctx.lineWidth = 6; ctx.strokeText(this.text, 0, 1);
    ctx.fillStyle = this.col; ctx.fillText(this.text, 0, 1);
    ctx.restore();
  }
}

// An original round orange tabby cat that runs at the target and pounces once.
class PixelCat extends Entity {
  constructor(owner, x, y, dir, delay) { super(owner); this.isProjectile = true; this.x = x; this.y = y; this.vy = 0; this.vx = 0; this.dir = dir; this.delay = delay; this.pounce = 0; this.hits = {}; this.life = 240; }
  update(g) {
    this.t++;
    if (this.delay > 0) { if (--this.delay === 0) { FX.ring(this.x, this.y - 20, '#ffb347', 40, 12, 4); SFX.play('meow'); } return; }
    const e = nearestFoe(this, g);
    if (e && this.t % 15 === 0 && !this.pounce) this.dir = sign(e.x - this.x) || this.dir;
    const grounded = this.y >= WORLD.floor;
    if (!this.pounce) this.vx = this.dir * 6.6;
    if (e && grounded && !this.pounce && Math.abs(e.x - this.x) < 120) { this.pounce = 1; this.vy = -9; this.vx = this.dir * 8.5; }
    this.vy += 0.6; this.x += this.vx; this.y += this.vy;
    if (this.y >= WORLD.floor) { this.y = WORLD.floor; this.vy = 0; if (this.pounce && this.t > 8) this.pounce = 2; }
    if (this.pounce === 2) this.vx *= 0.85;
    const box = this.rect(this.x - 22, this.y - 34, 44, 34);
    if (Settings.hitboxes) g.debugBox(box);
    const r = entityHits(this, g, box, { cat: 'ranged', dmg: 4, kind: 'hit', kb: [5, 3], stun: 16, power: 3, color: '#ffb347', sfx: 'meow', dir: this.dir }, this.x - this.dir * 10, { hx: this.x, hy: this.y - 20 });
    if (r) { this.dead = true; FX.sparks(this.x, this.y - 20, '#ffb347', 8, 6); }
    if (--this.life <= 0 || this.x < WORLD.wallL - 60 || this.x > WORLD.wallR + 60 || this.pounce === 2 && Math.abs(this.vx) < 0.5) { this.dead = true; FX.p({ x: this.x, y: this.y - 16, vx: 0, vy: -1, life: 18, size: 14, color: 'rgba(255,220,170,', type: 'puff' }); }
  }
  draw(ctx) {
    if (this.delay > 0) { ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(this.x, this.y - 20, 18 + (this.delay % 10), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; return; }
    const d = this.dir, run = Math.sin(this.t * 0.6);
    ctx.save(); ctx.translate(this.x, this.y); ctx.scale(d, 1);
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.fillStyle = '#f39a2e';
    ctx.lineWidth = 5; ctx.strokeStyle = '#f39a2e'; ctx.beginPath(); ctx.moveTo(-20, -18); ctx.quadraticCurveTo(-36, -26 + run * 4, -30, -40); ctx.stroke(); // tail
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    for (const [lx, ph] of [[-12, 0], [10, 1]]) { const k = Math.sin(this.t * 0.6 + ph * 3) * 6; ctx.fillStyle = '#e48a20'; ctx.fillRect(lx + k * 0.5 - 3, -10, 6, 10); }
    ctx.fillStyle = '#f39a2e'; ctx.beginPath(); ctx.ellipse(-2, -18, 22, 12, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#c66d12'; ctx.lineWidth = 2.5; ctx.beginPath(); for (const sx of [-12, -4, 4]) { ctx.moveTo(sx, -29); ctx.lineTo(sx + 2, -22); } ctx.stroke();
    ctx.fillStyle = '#fff1d6'; ctx.beginPath(); ctx.ellipse(2, -12, 12, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#f39a2e'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(20, -28, 12, 0, 7); ctx.fill(); ctx.stroke();
    for (const ex of [12, 26]) { ctx.beginPath(); ctx.moveTo(ex - 5, -36); ctx.lineTo(ex, -46); ctx.lineTo(ex + 5, -36); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#fff1d6'; ctx.beginPath(); ctx.ellipse(25, -24, 6, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(18, -30, 1.8, 0, 7); ctx.arc(26, -30, 1.8, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff8fa3'; ctx.beginPath(); ctx.arc(29, -25, 1.6, 0, 7); ctx.fill();
    ctx.restore();
  }
}

// A generic 3D-modelling cube icon popping up above T.Comvech's head (no real logo)
class CubeIcon extends Entity {
  constructor(owner) { super(owner); this.x = owner.x; this.y = owner.y - owner.height - 50; this.layer = 'front'; }
  update(g) { this.t++; if (this.owner && this.owner.alive) { this.x = this.owner.x; this.y = this.owner.y - this.owner.height - 50; } if (this.t > 46) this.dead = true; }
  draw(ctx) {
    const k = Math.min(1, this.t / 8), s = 22 * k, a = this.t * 0.08;
    ctx.save(); ctx.translate(this.x, this.y - Math.sin(this.t * 0.2) * 3); ctx.globalAlpha = Math.min(1, (47 - this.t) / 8);
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(0, 0, s * 1.6, 0, 7); ctx.fill(); ctx.strokeStyle = '#2b6cb0'; ctx.lineWidth = 2.5; ctx.stroke();
    const c = Math.cos(a), sn = Math.sin(a), P = [];
    for (const [x, y, z] of [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]) { const X = x * c - z * sn, Z = x * sn + z * c; P.push([X * s * 0.6, (y * 0.9 - Z * 0.35) * s * 0.6]); }
    ctx.strokeStyle = '#2b6cb0'; ctx.lineWidth = 2; ctx.beginPath();
    for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) { ctx.moveTo(P[i][0], P[i][1]); ctx.lineTo(P[j][0], P[j][1]); }
    ctx.stroke(); ctx.restore();
  }
}

// Something heavy dropped from above onto a marked spot: a modelling platform slab or a giant temple bell.
// Phase 1 (warn frames): a pulsing ring + shadow on the floor. Phase 2: falls fast. Impact: one area hit.
class FallingObj extends Entity {
  constructor(owner, x, o) {
    super(owner); this.x = x; this.y = -420; this.vy = 0; this.kind = o.kind; this.warn = o.warn; this.r = o.r; this.dmg = o.dmg; this.stun = o.stun || 30;
    this.hk = o.hitKind || 'stun'; this.k0 = o.kb ? o.kb[0] : 4; this.k1 = o.kb ? o.kb[1] : 2; this.col = o.color || '#fff'; this.landT = 0; this.danger = true; this.dangerR = this.r + 60; this.layer = 'front';
  }
  update(g) {
    this.t++;
    if (this.t <= this.warn) { if (this.t === 1) FX.mark(this.x, WORLD.floor, this.r, this.col, this.warn + 6); return; }
    if (!this.landT) {
      this.vy = Math.min(this.vy + 2.2, 42); this.y += this.vy;
      if (this.y >= WORLD.floor) {
        this.y = WORLD.floor; this.landT = this.t; this.danger = false;
        const o = this.owner;
        groundSlam(o, g, this.x, this.r, (k, dir) => ({ cat: 'heavy', dmg: this.dmg, kind: this.hk, stun: this.stun, kb: [this.k0, this.k1], power: 8, color: this.col, sfx: this.kind === 'bell' ? 'bell' : 'crash', dir }), 200);
        FX.shake(12); FX.dust(this.x, this.y, 16, 2); FX.ring(this.x, this.y - 10, this.col, this.r + 40, 18, 7); FX.crack(this.x, this.y, 1.2);
        SFX.play(this.kind === 'bell' ? 'bell' : 'crash');
        if (this.kind === 'bell') for (let i = 1; i <= 3; i++) FX.ring(this.x, this.y - 110, '#ffe08a', 90 + i * 60, 18 + i * 8, 4);
      }
    } else if (this.t - this.landT > (this.kind === 'bell' ? 50 : 34)) this.dead = true;
  }
  draw(ctx) {
    const F = WORLD.floor;
    if (!this.landT) { // shadow growing as it approaches
      const k = this.t <= this.warn ? this.t / this.warn : 1, pulse = 0.5 + 0.5 * Math.sin(this.t * 0.4);
      ctx.fillStyle = `rgba(0,0,0,${0.12 + 0.2 * k})`; ctx.beginPath(); ctx.ellipse(this.x, F + 4, this.r * (0.5 + 0.5 * k), 12, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = this.col; ctx.globalAlpha = 0.5 + 0.5 * pulse; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(this.x, F + 4, this.r, 16, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = this.col; ctx.font = '900 34px "Baloo 2", system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', this.x, F - 40); ctx.globalAlpha = 1;
      if (this.t <= this.warn) return;
    }
    const fade = this.landT ? clamp(1 - (this.t - this.landT - 20) / 15, 0, 1) : 1;
    ctx.save(); ctx.globalAlpha = fade; ctx.translate(this.x, this.y);
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    if (this.kind === 'slab') {
      const w = this.r * 1.5;
      ctx.fillStyle = '#e9eef4'; ctx.beginPath(); ctx.moveTo(-w / 2, -36); ctx.lineTo(-w / 2 + 26, -56); ctx.lineTo(w / 2 + 26, -56); ctx.lineTo(w / 2, -36); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b8c4d2'; ctx.fillRect(-w / 2, -36, w, 36); ctx.strokeRect(-w / 2, -36, w, 36);
      ctx.fillStyle = '#93a2b4'; ctx.beginPath(); ctx.moveTo(w / 2, -36); ctx.lineTo(w / 2 + 26, -56); ctx.lineTo(w / 2 + 26, -20); ctx.lineTo(w / 2, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#2b6cb0'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let x = -w / 2 + 20; x < w / 2; x += 26) { ctx.moveTo(x, -36); ctx.lineTo(x + 26, -56); } ctx.stroke(); // grid lines
    } else { // giant temple bell (rakhang): knob, dome, bands, flared mouth
      ctx.fillStyle = '#d9a73a';
      ctx.beginPath(); ctx.moveTo(-34, -232); ctx.quadraticCurveTo(-40, -270, 0, -276); ctx.quadraticCurveTo(40, -270, 34, -232); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-70, -200); ctx.quadraticCurveTo(-80, -250, 0, -252); ctx.quadraticCurveTo(80, -250, 70, -200); ctx.lineTo(84, -40); ctx.quadraticCurveTo(110, -8, 112, 0); ctx.lineTo(-112, 0); ctx.quadraticCurveTo(-110, -8, -84, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b9862a'; for (const y of [-196, -120, -46]) ctx.fillRect(-82 + (y + 200) * 0.02, y, 164 - (y + 200) * 0.04, 10);
      ctx.fillStyle = 'rgba(255,240,180,.5)'; ctx.beginPath(); ctx.ellipse(-34, -150, 12, 60, 0.1, 0, 7); ctx.fill();
      ctx.fillStyle = '#e9c35a'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -286, 12, 0, 7); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
}

// Deadly Stare: the visible warning line from T.Barley's eyes (visual only; the freeze is resolved by the skill)
class StareBeam extends Entity {
  constructor(owner, len, warn) { super(owner); this.x = owner.x; this.y = owner.y - 118 * owner.bodyScale(); this.dir = owner.facing; this.len = len; this.warn = warn; }
  update(g) { this.t++; const o = this.owner; if (o && o.alive && o.atk) { this.x = o.x + o.facing * 14; this.y = o.y - 118 * o.bodyScale(); this.dir = o.facing; } else this.dead = true; if (this.t > this.warn + 12) this.dead = true; }
  draw(ctx) {
    const fire = this.t >= this.warn, k = Math.min(1, this.t / this.warn);
    ctx.save(); ctx.translate(this.x, this.y);
    if (!fire) {
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(this.t * 0.6); ctx.strokeStyle = '#ff3b3b'; ctx.lineWidth = 2;
      for (const dy of [-6, 6]) { ctx.beginPath(); ctx.moveTo(0, dy * 0.5); ctx.lineTo(this.dir * this.len * k, dy * 6); ctx.stroke(); }
      ctx.globalAlpha = 0.15; ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(this.dir * this.len * k, -36); ctx.lineTo(this.dir * this.len * k, 36); ctx.lineTo(0, 3); ctx.closePath(); ctx.fill();
    } else {
      ctx.globalAlpha = clamp(1 - (this.t - this.warn) / 12, 0, 1); ctx.fillStyle = 'rgba(255,80,80,.55)';
      ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(this.dir * this.len, -40); ctx.lineTo(this.dir * this.len, 40); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}

// Airstrike: a cartoon prop plane crosses the sky; each bomb shows its landing ring before it falls
class Plane extends Entity {
  constructor(owner, dir) { super(owner); this.dir = dir; this.x = dir > 0 ? WORLD.wallL - 260 : WORLD.wallR + 260; this.y = 230; this.sp = dir * 15; this.layer = 'front'; } // (no vx: bots shouldn't treat the plane itself as an incoming hit)
  update(g) { this.t++; this.x += this.sp; if (this.t % 30 === 1) SFX.play('plane'); if (this.x < WORLD.wallL - 400 || this.x > WORLD.wallR + 400) this.dead = true; }
  draw(ctx) {
    ctx.save(); ctx.translate(this.x, this.y + Math.sin(this.t * 0.1) * 4); ctx.scale(this.dir, 1);
    ctx.fillStyle = '#7d8fa3'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, 90, 20, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5f7186'; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(20, 0); ctx.lineTo(-10, 46); ctx.lineTo(-40, 46); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-20, -4); ctx.lineTo(10, -4); ctx.lineTo(-20, -40); ctx.lineTo(-44, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-80, -6); ctx.lineTo(-96, -40); ctx.lineTo(-72, -40); ctx.lineTo(-60, -10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#bfe3f5'; ctx.beginPath(); ctx.ellipse(46, -8, 18, 9, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(40,40,40,.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(94, -22 * Math.sin(this.t)); ctx.lineTo(94, 22 * Math.sin(this.t)); ctx.stroke();
    ctx.restore();
  }
}
class AirBomb extends Entity {
  constructor(owner, x, delay) { super(owner); this.x = x; this.y = 250; this.vy = 0; this.delay = delay; this.danger = true; this.dangerR = 130; this.hits = {}; }
  update(g) {
    this.t++;
    if (this.t === 1) FX.mark(this.x, WORLD.floor, 75, '#ff5a3c', this.delay + 40);
    if (this.t < this.delay) return;
    this.vy = Math.min(this.vy + 0.75, 30); this.y += this.vy;
    if (this.y >= WORLD.floor - 6) {
      this.dead = true;
      groundSlam(this.owner, g, this.x, 75, (k, dir) => ({ cat: 'heavy', dmg: 6, kind: 'launch', stun: 24, kb: [6, 8], power: 7, color: '#ff7a3c', sfx: 'boom', dir }), 160);
      SFX.play('boom'); FX.shake(9); FX.ring(this.x, WORLD.floor - 20, '#ffb347', 110, 16, 8); FX.sparks(this.x, WORLD.floor - 20, '#ff7a3c', 14, 9); FX.dust(this.x, WORLD.floor, 10, 1.5);
    }
  }
  draw(ctx) {
    const F = WORLD.floor;
    ctx.strokeStyle = '#ff5a3c'; ctx.globalAlpha = 0.5 + 0.4 * Math.sin(this.t * 0.5); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(this.x, F + 4, 75, 13, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    if (this.t < this.delay) return;
    ctx.save(); ctx.translate(this.x, this.y);
    ctx.fillStyle = '#3d4450'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, 10, 18, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5c6575'; ctx.fillRect(-9, -26, 18, 6);
    ctx.restore();
  }
}

// Mounted knight charge: warning chevrons along the lane, then a knight gallops all the way across
class Knight extends Entity {
  constructor(owner, dir) { super(owner); this.dir = dir; this.x = dir > 0 ? WORLD.wallL - 120 : WORLD.wallR + 120; this.y = WORLD.floor; this.vx = 0; this.warn = 50; this.hits = {}; this.layer = 'front'; }
  update(g) {
    this.t++;
    if (this.t === 1) { FX.label(this.dir > 0 ? WORLD.wallL + 120 : WORLD.wallR - 120, WORLD.floor - 220, 'CHARGE!', '#ffd23f', 30); SFX.play('horn'); }
    if (this.t < this.warn) return;
    this.vx = this.dir * 13; this.x += this.vx;
    if (this.t % 12 === 0) { SFX.play('gallop'); FX.dust(this.x - this.dir * 40, WORLD.floor, 4, 1); }
    const box = this.rect(this.dir > 0 ? this.x - 40 : this.x - 110, WORLD.floor - 150, 150, 130);
    if (Settings.hitboxes) g.debugBox(box);
    entityHits(this, g, box, { cat: 'heavy', dmg: 11, kind: 'launch', stun: 26, kb: [11, 8], power: 8, color: '#e8f4ff', sfx: 'sword', dir: this.dir }, this.x - this.dir * 200, {});
    if (this.x < WORLD.wallL - 260 || this.x > WORLD.wallR + 260) this.dead = true;
  }
  draw(ctx) {
    const F = WORLD.floor;
    if (this.t < this.warn) { // warning chevrons along the lane
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(this.t * 0.5); ctx.fillStyle = '#ffd23f';
      for (let x = WORLD.wallL + 60; x < WORLD.wallR; x += 140) { ctx.beginPath(); ctx.moveTo(x, F - 6); ctx.lineTo(x + this.dir * 30, F - 20); ctx.lineTo(x, F - 34); ctx.lineTo(x + this.dir * 12, F - 20); ctx.closePath(); ctx.fill(); }
      ctx.globalAlpha = 1; return;
    }
    const gal = Math.sin(this.t * 0.7);
    ctx.save(); ctx.translate(this.x, F); ctx.scale(this.dir, 1);
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.fillStyle = '#6b4226'; for (const [lx, p] of [[-34, 0], [-20, 1.6], [26, 3.2], [40, 4.8]]) { const k = Math.sin(this.t * 0.7 + p) * 14; ctx.beginPath(); ctx.moveTo(lx, -46); ctx.lineTo(lx + k, -6); ctx.lineTo(lx + k + 6, -6); ctx.lineTo(lx + 8, -46); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.ellipse(0, -64 + gal * 2, 56, 24, 0, 0, 7); ctx.fill(); ctx.stroke(); // horse body
    ctx.beginPath(); ctx.moveTo(40, -74); ctx.lineTo(70, -108); ctx.lineTo(92, -100); ctx.lineTo(70, -66); ctx.closePath(); ctx.fill(); ctx.stroke(); // neck + head
    ctx.fillStyle = '#3a2414'; ctx.beginPath(); ctx.moveTo(42, -84); ctx.lineTo(66, -112); ctx.lineTo(60, -94); ctx.closePath(); ctx.fill(); // mane
    ctx.fillStyle = '#b8322c'; ctx.fillRect(-30, -84, 60, 16); // saddle cloth
    ctx.fillStyle = '#c4ccd6'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.beginPath(); rr(ctx, -16, -140, 32, 52, 8); ctx.fill(); ctx.stroke(); // rider armour
    ctx.beginPath(); ctx.arc(2, -156, 16, 0, 7); ctx.fill(); ctx.stroke(); // helmet
    ctx.fillStyle = '#2a2f36'; ctx.fillRect(4, -160, 14, 4);
    ctx.fillStyle = '#b8322c'; ctx.beginPath(); ctx.moveTo(-6, -170); ctx.quadraticCurveTo(-26, -186, -40, -168); ctx.quadraticCurveTo(-24, -176, -6, -164); ctx.fill(); // plume
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(10, -116); ctx.lineTo(120, -96); ctx.stroke(); ctx.strokeStyle = '#e8eef5'; ctx.lineWidth = 3.5; ctx.stroke(); // long sword
    ctx.restore();
  }
}

// Butter-yellow bear… no: an original brown teddy-bear sticker in a white heart-shaped border, thrown in an arc
class BearSticker extends Entity {
  constructor(owner, x, y, dir) { super(owner); this.isProjectile = true; this.x = x; this.y = y; this.vx = dir * 9.5; this.vy = -6; this.rot = 0; this.hits = {}; }
  update(g) {
    this.t++; this.vy += 0.32; this.x += this.vx; this.y += this.vy; this.rot += 0.25 * sign(this.vx);
    const box = this.rect(this.x - 20, this.y - 20, 40, 40);
    if (Settings.hitboxes) g.debugBox(box);
    const r = entityHits(this, g, box, { cat: 'ranged', dmg: 8, kind: 'hit', kb: [6, 3], stun: 20, power: 5, color: '#ff8fb1', sfx: 'sticker', dir: sign(this.vx) }, this.x - this.vx, { hx: this.x, hy: this.y });
    if (r) { this.dead = true; for (let i = 0; i < 6; i++) FX.p({ x: this.x, y: this.y, vx: rand(-4, 4), vy: rand(-5, -1), life: 24, size: 6, color: i % 2 ? '#ff8fb1' : '#ffd23f', g: 0.2 }); FX.ring(this.x, this.y, '#ff8fb1', 40, 10, 3); return; }
    if (this.y > WORLD.floor || this.x < WORLD.wallL - 40 || this.x > WORLD.wallR + 40 || this.t > 140) { this.dead = true; FX.p({ x: this.x, y: Math.min(this.y, WORLD.floor - 6), vx: 0, vy: -1, life: 16, size: 10, color: 'rgba(255,255,255,', type: 'puff' }); }
  }
  draw(ctx) {
    ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 20); ctx.bezierCurveTo(-30, 2, -22, -24, 0, -12); ctx.bezierCurveTo(22, -24, 30, 2, 0, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9b6a43'; for (const ex of [-9, 9]) { ctx.beginPath(); ctx.arc(ex, -9, 5, 0, 7); ctx.fill(); }
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.fill();
    ctx.fillStyle = '#e3c4a2'; ctx.beginPath(); ctx.ellipse(0, 4, 5, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-4, -2, 1.4, 0, 7); ctx.arc(4, -2, 1.4, 0, 7); ctx.arc(0, 3, 1.4, 0, 7); ctx.fill();
    ctx.restore();
  }
}

// Lost & Found items: headphones, power bank, glasses, pencil case, water bottle (each with its own flight)
const LOST_ITEMS = [
  { name: 'headphones', dmg: 3, vx: 10, vy: -5, g: 0.3, spin: 0.2 },
  { name: 'power bank', dmg: 4, vx: 13, vy: -1.5, g: 0.12, spin: 0.05 },
  { name: 'glasses', dmg: 2.5, vx: 11.5, vy: -3, g: 0.18, spin: 0.35 },
  { name: 'pencil case', dmg: 3, vx: 10.5, vy: -4, g: 0.25, spin: 0.15 },
  { name: 'water bottle', dmg: 3.5, vx: 9, vy: -7, g: 0.35, spin: 0.25 }
];
class LostItem extends Entity {
  constructor(owner, x, y, dir, kind) { super(owner); this.isProjectile = true; const K = LOST_ITEMS[kind]; this.kind = kind; this.x = x; this.y = y; this.vx = dir * K.vx; this.vy = K.vy; this.gr = K.g; this.sp = K.spin * dir; this.rot = 0; this.dmg = K.dmg; this.hits = {}; }
  update(g) {
    this.t++; this.vy += this.gr; this.x += this.vx; this.y += this.vy; this.rot += this.sp;
    const box = this.rect(this.x - 16, this.y - 14, 32, 28);
    if (Settings.hitboxes) g.debugBox(box);
    const r = entityHits(this, g, box, { cat: 'ranged', dmg: this.dmg, kind: 'hit', kb: [5, 2], stun: 16, power: 4, color: '#6cc3c7', sfx: 'punch_pinkie', dir: sign(this.vx) }, this.x - this.vx, { hx: this.x, hy: this.y });
    if (r) { this.dead = true; FX.sparks(this.x, this.y, '#ffffff', 6, 5); return; }
    if (this.y > WORLD.floor - 4 || this.x < WORLD.wallL - 40 || this.x > WORLD.wallR + 40 || this.t > 120) { this.dead = true; FX.dust(this.x, WORLD.floor, 3, 0.6); }
  }
  draw(ctx) {
    ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot); ctx.strokeStyle = INK; ctx.lineWidth = 2;
    switch (this.kind) {
      case 0: ctx.lineWidth = 4; ctx.strokeStyle = '#2b2b33'; ctx.beginPath(); ctx.arc(0, 2, 13, Math.PI, 0); ctx.stroke(); ctx.fillStyle = '#e0457b'; ctx.strokeStyle = INK; ctx.lineWidth = 2; for (const x of [-14, 14]) { ctx.beginPath(); ctx.ellipse(x, 6, 6, 9, 0, 0, 7); ctx.fill(); ctx.stroke(); } break;
      case 1: ctx.fillStyle = '#2f3440'; rr(ctx, -9, -15, 18, 30, 4); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#4cff8a'; for (let i = 0; i < 3; i++) ctx.fillRect(-4 + i * 3, -10, 2, 2); break;
      case 2: ctx.strokeStyle = '#1b1b22'; ctx.lineWidth = 2.5; for (const x of [-8, 8]) { ctx.beginPath(); ctx.arc(x, 0, 6.5, 0, 7); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-1.5, -1); ctx.lineTo(1.5, -1); ctx.stroke(); ctx.fillStyle = 'rgba(190,230,255,.6)'; for (const x of [-8, 8]) { ctx.beginPath(); ctx.arc(x, 0, 5, 0, 7); ctx.fill(); } break;
      case 3: ctx.fillStyle = '#7d5fd0'; rr(ctx, -16, -7, 32, 14, 6); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(-12, -7); ctx.lineTo(12, -7); ctx.stroke(); break;
      default: ctx.fillStyle = 'rgba(180,225,255,.9)'; rr(ctx, -6, -14, 12, 28, 4); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#4aa3df'; ctx.fillRect(-5, -18, 10, 5); ctx.strokeRect(-5, -18, 10, 5);
    }
    ctx.restore();
  }
}

// One of the seven lotus flowers: blooms in place, damages enemies who touch it (shared per-target
// cooldown across all of one caster's lotuses so standing in the field can't chain-stun forever)
class Lotus extends Entity {
  constructor(owner, x, delay, life) { super(owner); this.x = x; this.y = WORLD.floor; this.delay = delay; this.life = life; this.layer = 'back'; }
  update(g) {
    this.t++;
    if (this.t === this.delay) { FX.p({ x: this.x, y: this.y - 20, vx: 0, vy: -1.5, life: 20, size: 5, color: '#ffd9e8' }); }
    if (this.t < this.delay + 6) return;
    const box = this.rect(this.x - 22, this.y - 46, 44, 46);
    if (Settings.hitboxes) g.debugBox(box);
    const o = this.owner, cdT = o.lotusHitT || (o.lotusHitT = {});
    for (const e of g.fighters) {
      if (e.team === this.team || !e.alive || Math.abs(e.x - this.x) > 70 || !rectsOverlap(box, e.hurtbox())) continue;
      if (FRAME - (cdT[e.id] || -999) < 36) continue;
      const r = Combat.hit(o, e, { cat: 'skill', dmg: 3.6, kind: 'hit', kb: [7, 6], stun: 16, power: 3, color: '#ff9cc4', sfx: 'lotus', dir: sign(e.x - o.x) || o.facing }, this.x, g, { hx: this.x, hy: this.y - 30 });
      if (r !== 'miss') { cdT[e.id] = FRAME; this.confirm(r); for (let i = 0; i < 4; i++) FX.p({ x: this.x, y: this.y - 30, vx: rand(-3, 3), vy: rand(-4, -1), life: 22, size: 5, color: '#ffb3d1', g: 0.15 }); }
    }
    if (this.t > this.delay + this.life) this.dead = true;
  }
  draw(ctx) {
    if (this.t < this.delay) return;
    const k = Math.min(1, (this.t - this.delay) / 12), end = clamp((this.delay + this.life - this.t) / 14, 0, 1);
    ctx.save(); ctx.globalAlpha = end;
    ctx.fillStyle = 'rgba(255,215,120,.25)'; ctx.beginPath(); ctx.ellipse(this.x, this.y - 2, 30 * k, 8, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#3f8f5a'; ctx.beginPath(); ctx.ellipse(this.x, this.y - 3, 26 * k, 6, 0, 0, 7); ctx.fill();
    drawLotus(ctx, this.x, this.y - 6, 34 * k, '#f7a8c8');
    ctx.restore();
  }
}

// ================= STATUS: Deadly Stare freeze + Golden Aura =================
const _upStatus09 = Fighter.prototype.updateStatus;
Fighter.prototype.updateStatus = function (g) {
  _upStatus09.call(this, g);
  if (this.frozeT > 0) { // frozen in place by the stare: can't move, loses a little health
    if (this.state !== 'stunned') this.frozeT = 0;
    else if (--this.frozeT % 20 === 0 && this.frozeBy) Combat.dot(this.frozeBy, this, 0.8, g, '#ff7a7a');
  }
  if (this.frozeImm > 0) this.frozeImm--;
  if (this.auraT > 0) { this.auraT--; if (this.auraT % 8 === 0) FX.p({ x: this.x + rand(-30, 30), y: this.y - rand(20, this.height), vx: 0, vy: -1.2, life: 26, size: 4, color: '#ffe08a' }); }
};
const _drawStatus09 = drawStatus;
drawStatus = function (ctx, f) { // eslint-disable-line no-global-assign
  _drawStatus09(ctx, f);
  if (f.frozeT > 0) { // a pale stone-blue shell + a staring eye above the head
    ctx.save(); ctx.globalAlpha = 0.45; ctx.fillStyle = '#cfe6ff'; ctx.strokeStyle = '#7fa7d6'; ctx.lineWidth = 3;
    ctx.beginPath(); rr(ctx, f.x - f.ch.hurtW * 0.75, f.y - f.height - 6, f.ch.hurtW * 1.5, f.height + 6, 12); ctx.fill(); ctx.globalAlpha = 0.9; ctx.stroke();
    const ey = f.y - f.height - 30; ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(f.x, ey, 15, 9, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d62f3a'; ctx.beginPath(); ctx.arc(f.x, ey, 5, 0, 7); ctx.fill(); ctx.restore();
  }
  if (f.auraT > 0) { // golden halo around the caster
    const a = Math.min(1, f.auraT / 30);
    ctx.save(); ctx.globalAlpha = 0.5 * a; ctx.strokeStyle = '#ffd86b'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(f.x, f.y - f.height * 0.5, f.ch.hurtW * 1.1 + Math.sin(FRAME * 0.15) * 4, f.height * 0.68, 0, 0, 7); ctx.stroke();
    ctx.globalAlpha = 0.8 * a; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y - f.height - 8, 20, 0, 7); ctx.stroke(); ctx.restore();
  }
};
// Golden Aura also protects the caster a little: 25% less damage taken while it shines
const _damage09 = Combat.damage.bind(Combat);
Combat.damage = function (att, tgt, dmg, h, blocked) { return _damage09(att, tgt, tgt.auraT > 0 ? dmg * 0.75 : dmg, h, blocked); };
// Golden Aura: a warm glare over the BATTLE VIEW of anyone fighting against the caster. Drawn in screen
// space after the world and before the HUD, so health bars, buttons, timer and pause stay fully visible.
function drawAuraGlare(g, ctx, W, H) {
  let src = null; const me = g.human && g.human();
  for (const f of g.fighters) if (f.auraT > 0 && f.alive && (!me || f.team !== me.team)) { src = f; break; }
  if (!src) return;
  const c = g.cam, sx = (src.x - c.x) * c.s + W / 2, sy = (src.y - src.height * 0.6 - c.y) * c.s + H / 2;
  const a = Math.min(1, src.auraT / 30) * Math.min(1, (300 - src.auraT + 30) / 30);
  const gr = ctx.createRadialGradient(sx, sy, 10, sx, sy, Math.max(W, H) * 0.75);
  gr.addColorStop(0, `rgba(255,248,215,${0.82 * a})`); gr.addColorStop(0.22, `rgba(255,224,130,${0.6 * a})`); gr.addColorStop(0.6, `rgba(255,205,90,${0.32 * a})`); gr.addColorStop(1, `rgba(255,190,60,${0.5 * a})`);
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
}

// ================= CHARACTERS (playable PvP versions: normal stats) =================
const TEACHER_LOCK = (n, name) => `Defeat Boss ${n}: ${name} to unlock`;
const typingPose = (t) => pose({ laptop: 1, fa1: 55 + (t % 6 < 3 ? 6 : -4), fa2: 95, ba1: 45 + (t % 6 < 3 ? -4 : 6), ba2: 105, lean: 6, hy: 6, head: 10, ffx: 14, bfx: -14 });

// ---------------- Boss 2: T.COMVECH ----------------
defChar({
  id: 'comvech', jumpSquat: 3, name: 'T.Comvech', role: 'Zoner / Summoner / Tech', color: '#3b82c4', skin: '#e6b88f',
  walk: 4.7, run: 8.2, jump: 14.6, jumps: 2, weight: 1.0, scale: 1.04, bw: 30, headR: 25,
  shirt: '#cf2e34', shirtShade: '#a8242a', jacket: '#1c1c22', shorts: '#24242a', legSkin: '#24242a', sockC: '#141417', shoe: '#101012',
  outfit: OUTFITS.comvech, handProp: drawTeacherProp, locked: true, unlockText: TEACHER_LOCK(2, 'T.Comvech'),
  blurb: 'The computer teacher. Types code faster than you can read it, sends his cats after you and drops 3D-modelled platforms out of nowhere. Unlock him by beating Boss 2.',
  stats: { power: 3, speed: 3, range: 5, control: 4, combo: 2 },
  combos: ['Pixel Cats → push them toward the cats → Punch', 'Hello World from range → Platform Crush on the spot they land', 'Punch → Punch → Hello World (point blank)'],
  punchCancels: ['s1'],
  punch: [
    mkPunch({ arm: 'f', startup: 4, active: 3, recovery: 9, dmg: 3, box: { x: 8, y: -122, w: 56, h: 34 }, color: '#3b82c4' }),
    mkPunch({ arm: 'b', startup: 5, active: 3, recovery: 10, dmg: 3.2, box: { x: 8, y: -122, w: 58, h: 36 }, color: '#3b82c4' }),
    mkPunch({ arm: 'f', startup: 7, active: 4, recovery: 14, dmg: 4.6, kb: [6, 3], stun: 20, box: { x: 8, y: -124, w: 64, h: 40 }, color: '#4cff8a' })
  ],
  airPunch: mkAirPunch({ color: '#3b82c4', dmg: 4 }),
  moves: {
    s1: {
      name: 'Hello World Attack', desc: 'Types print("hello world") on his laptop, then the words "hello world" fly forward as a glowing text projectile (8 damage). Straight line, chest height: jump it, dodge it or block it.',
      cd: 4, startup: 22, active: 0, recovery: 14, custom: true, sfx: 'type', cancels: ['s3'], cancelFrom: 23,
      ai: { min: 140, max: 760, dy: 70 },
      tick(f, g, t) {
        if (f.grounded) f.vx *= 0.6;
        if (t % 5 === 1 && t < 20) SFX.play('type');
        if (t === 10) FX.label(f.x + f.facing * 20, f.textY(16), 'print("hello world")', '#4cff8a', 18);
        if (t === 22) { g.entities.push(new TextShot(f, 'hello world', f.x + f.facing * 70, f.y - 112 * f.bodyScale(), f.facing * 10.5, { dmg: 8, stun: 18, kb: [6, 2], color: '#4cff8a', digital: 1, size: 24, life: 80, sfx: 'code' })); SFX.play('code'); }
        if (t >= 36) f.atk.done = true;
      },
      pose: (f, t) => t < 22 ? typingPose(t) : pose({ laptop: 1, fa1: 70, fa2: 70, ba1: 40, ba2: 100, lean: 10, ffx: 20, bfx: -16 })
    },
    s2: {
      name: 'Pixel Cat Summon', desc: 'Calls two orange tabby cats (three for the boss later in the fight). They appear at random spots — the far walls or dropping from the top corners — run at the nearest opponent and pounce once (4 damage each). Only one set of cats at a time.',
      cd: 10, startup: 20, active: 0, recovery: 12, custom: true, sfx: 'meow',
      ai: { min: 0, max: 1000, dy: 400 },
      canUse: (f, g) => !(g || G).entities.some(e => e instanceof PixelCat && e.owner === f && !e.dead),
      tick(f, g, t) {
        if (f.grounded) f.vx *= 0.6;
        if (t === 20) {
          const n = f.boss && (f.bossPhase || 1) >= 2 ? 3 : 2, e = nearestFoe(f, g);
          const spots = [[WORLD.wallL + 30, WORLD.floor, 1], [WORLD.wallR - 30, WORLD.floor, -1], [WORLD.wallL + 120, 160, 1], [WORLD.wallR - 120, 160, -1]];
          for (let i = spots.length - 1; i > 0; i--) { const j = randi(0, i); [spots[i], spots[j]] = [spots[j], spots[i]]; }
          let made = 0;
          for (const [x, y, d] of spots) {
            if (made >= n) break;
            if (e && Math.abs(e.x - x) < 200) continue; // never right on top of the target
            g.entities.push(new PixelCat(f, x, y, e ? sign(e.x - x) || d : d, 10 + made * 12)); made++;
          }
          FX.ring(f.x, f.y - 60, '#ffb347', 70, 14, 4);
        }
        if (t >= 32) f.atk.done = true;
      },
      pose: (f, t) => t < 20 ? typingPose(t) : pose({ fa1: 160, fa2: 175, ba1: 40, ba2: 120, lean: -4, head: -8 })
    },
    s3: {
      name: '3D Platform Crush', desc: 'A 3D-modelling cube icon pops up over his head, then a heavy platform slab drops onto the opponent\'s position. A pulsing ring marks the spot for about 0.8 s before it falls: 13 damage and a short stun if it lands on you. Blockable from any side.',
      cd: 12, startup: 16, active: 0, recovery: 16, custom: true, sfx: 'code',
      ai: { min: 0, max: 900, dy: 300 },
      tick(f, g, t) {
        if (f.grounded) f.vx *= 0.6;
        if (t === 1) g.entities.push(new CubeIcon(f));
        if (t === 16) { const T = targetOrFront(f, g, 900, 260); g.entities.push(new FallingObj(f, clamp(T.x, WORLD.wallL + 80, WORLD.wallR - 80), { kind: 'slab', warn: 48, r: 85, dmg: 13, stun: 40, hitKind: 'stun', kb: [4, 2], color: '#7fb8ff' })); }
        if (t >= 34) f.atk.done = true;
      },
      pose: (f, t) => pose({ fa1: 150, fa2: 160, ba1: 150, ba2: 160, lean: -6, head: -12, hy: 2 })
    }
  },
  victoryPose: t => typingPose(t)
});

// ---------------- Boss 3: T.BARLEY ----------------
const GLOBE_RESULTS = ['SPEAR WARRIORS!', 'AIRSTRIKE!', 'KNIGHT CHARGE!'];
defChar({
  id: 'barley', jumpSquat: 3, name: 'T.Barley', role: 'Bruiser / Control / Wildcard', color: '#c8312b', skin: '#f1caa6',
  walk: 5.2, run: 8.8, jump: 14.8, jumps: 2, weight: 1.0, scale: 1.04, bw: 28, headR: 25,
  shirt: '#b3202a', shirtShade: '#911a22', longSleeve: true, shorts: '#c2352f', legSkin: '#f1caa6', sockC: '#f1caa6', shoe: '#f4f4f4',
  skirt: { c: '#c2352f', pat: 'rgba(226,176,74,.55)', band: '#e2b04a' },
  outfit: OUTFITS.barley, handProp: drawTeacherProp, locked: true, unlockText: TEACHER_LOCK(3, 'T.Barley'),
  blurb: 'The social studies teacher, in red Thai silk. Swings a very heavy history textbook, freezes you with one look, and spins the globe to call in a piece of history. Unlock her by beating Boss 3.',
  stats: { power: 4, speed: 3, range: 3, control: 5, combo: 3 },
  combos: ['Punch → Punch → History Book Smack', 'Deadly Stare (frozen) → walk in → History Book Smack', 'Spin the Globe → fight next to whatever it calls'],
  punchCancels: ['s1', 's2'],
  punch: [
    mkPunch({ arm: 'f', startup: 4, active: 3, recovery: 9, dmg: 3.5, box: { x: 8, y: -122, w: 58, h: 34 }, color: '#c8312b' }),
    mkPunch({ arm: 'b', startup: 5, active: 3, recovery: 10, dmg: 3.8, box: { x: 8, y: -122, w: 60, h: 36 }, color: '#c8312b' }),
    mkPunch({ arm: 'f', type: 'smash', startup: 7, active: 4, recovery: 14, dmg: 5.5, kb: [5, 4], stun: 20, box: { x: 6, y: -150, w: 72, h: 80 }, color: '#e2b04a' })
  ],
  airPunch: mkAirPunch({ color: '#c8312b', dmg: 4 }),
  moves: {
    s1: {
      name: 'History Book Smack', desc: 'Steps in and brings a thick social-studies textbook down in front of her: 10 damage and solid knockback. Melee range only; blockable.',
      cd: 2.5, startup: 10, active: 5, recovery: 12, sfx: 'book', cancels: ['punch', 's2'],
      ai: { min: 0, max: 120, dy: 60 },
      begin(f) { f.vx = f.facing * 6; },
      hits: [{ from: 10, to: 14, box: { x: 10, y: -160, w: 96, h: 100 }, dmg: 10, kb: [9, 4], stun: 20, power: 6, color: '#2f6db5', sfx: 'book' }],
      pose: (f, t) => kf(t, [[0, {}], [8, { book: 1, fa1: 175, fa2: 190, ba1: 20, ba2: 120, lean: -10, hy: 4 }], [11, { book: 1, fa1: 85, fa2: 70, ba1: -20, ba2: 40, lean: 22, hy: 10, ffx: 30, bfx: -22 }], [20, { book: 1, fa1: 70, fa2: 50, ba1: -20, ba2: 40, lean: 18, hy: 10, ffx: 30, bfx: -22 }], [31, { book: 0.4 }]])
    },
    s2: {
      name: 'Deadly Stare', desc: 'Fixes the opponent with a stare. A red sight line shows the danger zone for about 0.45 s (light hits cannot interrupt her while she stares), then anyone in it (in front of her, about 440 units, head-to-waist height) is frozen for ~1 s and loses a little health while frozen (about 5 damage in total). Dodge through it, jump out of the line, or block facing her. Frozen players are immune to another freeze for 5 s.',
      cd: 10, startup: 26, active: 0, recovery: 16, custom: true, sfx: 'stare', cancels: ['s1'], cancelFrom: 27, armor: [1, 25],
      ai: { min: 60, max: 430, dy: 60 },
      tick(f, g, t) {
        if (f.grounded) f.vx *= 0.5;
        if (t === 1) { g.entities.push(new StareBeam(f, 440, 26)); SFX.play('stare'); }
        if (t === 26) {
          const ey = f.y - 118 * f.bodyScale();
          for (const e of f.enemies(g)) {
            if (!e.alive || sign(e.x - f.x) !== f.facing || Math.abs(e.x - f.x) - e.ch.hurtW / 2 > 440) continue;
            const hb = e.hurtbox(); if (hb.y > ey + 40 || hb.y + hb.h < ey - 40) continue; // above / below the line of sight
            if (e.frozeImm > 0) { FX.label(e.cx, e.textY(18), 'IMMUNE', '#cfcfcf', 16); continue; }
            const r = Combat.hit(f, e, { cat: 'skill', dmg: 3, kind: 'stun', stun: 62, kb: [0.5, 0], power: 4, color: '#ff5a5a', sfx: 'freeze', dir: f.facing }, f.x, g, { hx: e.x, hy: ey });
            if (r === 'hit' && e.state === 'stunned') { e.frozeT = e.hitstun; e.frozeBy = f; e.frozeImm = e.hitstun + 300; f.atk.confirmed = true; FX.label(e.cx, e.textY(30), 'FROZEN!', '#9fd0ff', 20); }
          }
        }
        if (t >= 42) f.atk.done = true;
      },
      pose: (f, t) => pose({ fa1: 10, fa2: 120, ba1: 15, ba2: 120, lean: 10, head: 8, hy: 2 })
    },
    s3: {
      name: 'Spin the Globe', desc: 'Spins her desk globe (light hits can\'t interrupt the spin) and calls one of three things at random: SPEAR WARRIORS (two fantasy warriors, 10 HP each, chase you and each thrust a spear once for 7), AIRSTRIKE (a plane drops 3 bombs on marked rings, 6 each) or KNIGHT CHARGE (after a warning, a mounted knight gallops across the whole arena, 11 damage — dodge through it). The result is shown above her head.',
      cd: 14, startup: 26, active: 0, recovery: 14, custom: true, sfx: 'globe', armor: [1, 25],
      ai: { min: 0, max: 1100, dy: 600 },
      tick(f, g, t) {
        if (f.grounded) f.vx *= 0.5;
        if (t === 2) SFX.play('globe');
        if (t === 26) {
          const k = randi(0, 2), boss = f.boss, ph = f.bossPhase || 1, e = nearestFoe(f, g);
          FX.label(f.x, f.textY(40), GLOBE_RESULTS[k], ['#ffb347', '#ff7a5c', '#bfe3ff'][k], 24); SFX.play('horn');
          if (k === 0) {
            const n = boss && ph >= 2 ? 3 : 2;
            for (let i = 0; i < n; i++) {
              const x = clamp(f.x - f.facing * (60 + i * 50), WORLD.wallL + 30, WORLD.wallR - 30);
              const s = new Fighter('spearman', f.team, new Controller(), { x, hp: 10, summon: true, owner: f, bot: true, tag: 'WARRIOR' });
              s.facing = f.facing; s.inv = 20; s.brain = new SpearBrain(s, f, i * 20); g.fighters.push(s);
              FX.ring(x, f.y - 50, '#ffb347', 70, 16, 5);
            }
          } else if (k === 1) {
            const dir = e ? (e.x > (WORLD.wallL + WORLD.wallR) / 2 ? 1 : -1) : f.facing, tx = e ? e.x : f.x + f.facing * 300;
            const n = boss && ph >= 2 ? 4 : 3, start = dir > 0 ? WORLD.wallL - 260 : WORLD.wallR + 260;
            g.entities.push(new Plane(f, dir));
            for (let i = 0; i < n; i++) { const bx = clamp(tx + (i - (n - 1) / 2) * 130, WORLD.wallL + 60, WORLD.wallR - 60); g.entities.push(new AirBomb(f, bx, Math.round(Math.abs(bx - start) / 15))); }
          } else {
            const dir = e ? (e.x > f.x ? 1 : -1) : f.facing; g.entities.push(new Knight(f, dir));
          }
        }
        if (t >= 40) f.atk.done = true;
      },
      pose: (f, t) => pose({ globe: t < 32 ? 1 : 0.4, fa1: 120, fa2: 150, ba1: 110, ba2: 140, lean: -4, head: -6 })
    }
  },
  victoryPose: t => pose({ book: 1, fa1: 150, fa2: 170, ba1: 20, ba2: 130, hy: -2 })
});
// spear warrior summon (not selectable)
defChar({
  id: 'spearman', jumpSquat: 3, name: 'Spear Warrior', role: 'Summon', color: '#c9a548', skin: '#d9a77e',
  walk: 5.3, run: 8.0, jump: 13, jumps: 1, weight: 1.1, scale: 0.9, bw: 27, headR: 23, summonOnly: true,
  shirt: '#9c4a2a', shirtShade: '#7d3a20', shorts: '#5a3a22', legSkin: '#d9a77e', sockC: '#7d5a35', shoe: '#5a3a22',
  outfit: OUTFITS.spearman, handProp: (ctx, x, y, a2, P, front) => { if (front) drawTeacherProp(ctx, x, y, a2, Object.assign({}, P, { spear: 1, laptop: 0, book: 0, globe: 0, box: 0 }), true); },
  blurb: 'A fictional fantasy warrior called up by the globe.', stats: { power: 3, speed: 3, range: 3, control: 1, combo: 1 }, combos: [], punchCancels: [],
  punch: [mkPunch({ arm: 'f', startup: 12, active: 4, recovery: 18, dmg: 7, kb: [6, 2], stun: 18, box: { x: 10, y: -112, w: 110, h: 30 }, color: '#e8eef5', sfx: 'punch_spearman', lunge: 6 })],
  airPunch: mkAirPunch({ color: '#c9a548', dmg: 3 }),
  moves: {},
  victoryPose: t => pose({ fa1: 160, fa2: 180, ba1: 40, ba2: 120 })
});
// warrior brain: walk to the nearest opponent, thrust (with a clear 12-frame wind-up) twice, then vanish
class SpearBrain {
  constructor(f, owner, delay) { this.f = f; this.owner = owner; this.c = f.ctrl; this.t = -delay; this.thrusts = 0; this.wait = 20; }
  update(g) {
    const f = this.f, c = this.c;
    for (const a of ['punch', 'jump']) if (c.held[a] && FRAME - (c.pressT[a] || 0) > 1) c.release(a);
    c.run = false; c.mx = 0;
    if (!f.alive || g.phase !== 'fight') return;
    if (++this.t < 0) return;
    if ((this.thrusts >= 1 && f.state !== 'attack' && this.wait < 30) || this.t > 420) { g.removeSummon(f); return; } // one thrust each, then gone
    if (f.state === 'attack' || !f.canAct()) return;
    const e = nearestFoe(f, g); if (!e) return;
    const dx = e.x - f.x, adx = Math.abs(dx);
    if (this.wait > 0) this.wait--;
    if (adx > 105) { c.mx = sign(dx); c.run = adx > 320; return; }
    f.facing = sign(dx) || f.facing;
    if (this.wait <= 0 && Math.abs(e.y - f.y) < 80) { c.release('punch'); c.press('punch'); this.thrusts++; this.wait = 46; }
  }
}

// ---------------- Boss 4: T.VILLAILAK ----------------
defChar({
  id: 'villailak', jumpSquat: 3, name: 'T.Villailak', role: 'Zoner / Launcher', color: '#f2a7c8', skin: '#f3d0b0',
  walk: 4.6, run: 8.0, jump: 14.4, jumps: 2, weight: 1.08, scale: 1.04, bw: 35, belly: 0.2, headR: 26,
  shirt: '#f3ead2', shirtShade: '#ddd0b2', longSleeve: true, shorts: '#c8b2cc', legSkin: '#c8b2cc', sockC: '#f3d0b0', shoe: '#e8d9c4',
  outfit: OUTFITS.villailak, handProp: drawTeacherProp, locked: true, unlockText: TEACHER_LOCK(4, 'T.Villailak'),
  blurb: 'Pink sabai, gold belt, white flower in her hair and a big smile — right up until she says “-1 ค่ะ”. Homing point deductions, bear stickers and a kick that sends you flying at 45°. Unlock her by beating Boss 4.',
  stats: { power: 4, speed: 2, range: 4, control: 4, combo: 3 },
  combos: ['-1 ค่ะ → Bear Sticker as they recover', 'Punch → Punch → 45-Degree Kick', 'Bear Sticker → walk in → 45-Degree Kick'],
  punchCancels: ['s3'],
  punch: [
    mkPunch({ arm: 'f', startup: 4, active: 3, recovery: 9, dmg: 3, box: { x: 8, y: -120, w: 56, h: 34 }, color: '#f2a7c8' }),
    mkPunch({ arm: 'b', startup: 5, active: 3, recovery: 10, dmg: 3.3, box: { x: 8, y: -120, w: 58, h: 36 }, color: '#f2a7c8' }),
    mkPunch({ arm: 'f', type: 'belly', startup: 7, active: 4, recovery: 14, dmg: 4.8, kb: [6, 2], stun: 20, box: { x: 0, y: -112, w: 62, h: 60 }, color: '#e9c35a' })
  ],
  airPunch: mkAirPunch({ color: '#f2a7c8', dmg: 4 }),
  moves: {
    s1: {
      name: 'Minus One (-1 ค่ะ)', desc: 'Points and says “-1 ค่ะ”. The words fly toward the opponent and gently home in on them (5 damage). It turns slowly, so a late sidestep, a jump over it or a dodge makes it miss — once it misses it stops chasing. Blockable.',
      cd: 4, startup: 12, active: 0, recovery: 14, custom: true, sfx: 'talk',
      ai: { min: 120, max: 700, dy: 220 },
      tick(f, g, t) {
        if (f.grounded) f.vx *= 0.6;
        if (t === 4) SFX.play('talk');
        if (t === 12) { g.entities.push(new TextShot(f, '-1 ค่ะ', f.x + f.facing * 60, f.y - 120 * f.bodyScale(), f.facing * 7.5, { dmg: 5, stun: 16, kb: [4, 1], color: '#ff4d6d', size: 30, thai: 1, homing: 0.045, life: 130, sfx: 'minus' })); }
        if (t >= 26) f.atk.done = true;
      },
      pose: (f, t) => pose({ fa1: 95, fa2: 95, ba1: 20, ba2: 140, lean: 4, head: t < 12 ? -6 : 0, ffx: 18, bfx: -16 })
    },
    s2: {
      name: 'Bear Sticker', desc: 'Flicks a cute bear sticker in a heart-shaped frame at the opponent. It flies in an arc (8 damage, short stun). Blockable; you can walk under the arc up close.',
      cd: 6, startup: 12, active: 0, recovery: 14, custom: true, sfx: 'sticker',
      ai: { min: 110, max: 520, dy: 140 },
      tick(f, g, t) {
        if (f.grounded) f.vx *= 0.6;
        if (t === 12) { g.entities.push(new BearSticker(f, f.x + f.facing * 40, f.y - 120 * f.bodyScale(), f.facing)); SFX.play('sticker'); }
        if (t >= 26) f.atk.done = true;
      },
      pose: (f, t) => t < 12 ? pose({ fa1: 160, fa2: 220, ba1: 20, ba2: 130, lean: -6 }) : pose({ fa1: 100, fa2: 85, ba1: -20, ba2: 20, lean: 14, ffx: 24, bfx: -18 })
    },
    s3: {
      name: '45-Degree Kick', desc: 'A big, committed front kick that launches the opponent up and away at about 45° (11 damage). Long recovery: if it is blocked or dodged she is wide open.',
      cd: 8, startup: 12, active: 5, recovery: 26, sfx: 'kick45', cancels: [],
      ai: { min: 0, max: 125, dy: 60 },
      begin(f) { f.vx = f.facing * 4; },
      hits: [{ from: 12, to: 16, box: { x: 4, y: -118, w: 100, h: 74 }, dmg: 11, kind: 'launch', kb: [9, 9], stun: 26, power: 8, color: '#f2a7c8', sfx: 'kick45' }],
      pose: (f, t) => kf(t, [[0, {}], [9, { ik: 0, fl1: -30, fl2: -60, bl1: 0, bl2: 0, lean: -10, fa1: 30, fa2: 120, ba1: -40, ba2: -10 }], [12, { ik: 0, fl1: 125, fl2: 120, bl1: -10, bl2: 0, lean: -24, fa1: -40, fa2: -10, ba1: 70, ba2: 40, hy: 2 }], [20, { ik: 0, fl1: 125, fl2: 120, bl1: -10, bl2: 0, lean: -24, fa1: -40, fa2: -10, ba1: 70, ba2: 40, hy: 2 }], [43, {}]])
    }
  },
  victoryPose: t => pose({ fa1: 150, fa2: 170, ba1: 30, ba2: 120, hy: -2 })
});

// ---------------- Boss 5: T.PINKIE ----------------
defChar({
  id: 'pinkie', jumpSquat: 3, name: 'T.Pinkie', role: 'Thrower / Area / Burst', color: '#6cc3c7', skin: '#ebc19c',
  walk: 4.7, run: 8.2, jump: 14.8, jumps: 2, weight: 1.05, scale: 1.02, bw: 33, belly: 0.12, headR: 26,
  shirt: '#f5efdf', shirtShade: '#e3d8c0', shorts: '#6cc3c7', legSkin: '#ebc19c', sockC: '#ebc19c', shoe: '#eeeeee',
  skirt: { c: '#6cc3c7', pat: 'rgba(40,120,128,.45)', band: '#a8e0e1' },
  outfit: OUTFITS.pinkie, handProp: drawTeacherProp, locked: true, unlockText: TEACHER_LOCK(5, 'T.Pinkie'),
  blurb: 'Cream lace blouse, turquoise sarong, and the keys to the Lost & Found box. Throws whatever was left behind, spins out of the sky, and reads out point deductions faster than you can argue. Unlock her by beating Boss 5.',
  stats: { power: 4, speed: 3, range: 4, control: 3, combo: 2 },
  combos: ['Lost & Found Throw → Rapid Minus Spam while they block', 'Sky Spin Slam → Punch → Punch', 'Punch → Punch → Lost & Found Throw'],
  punchCancels: ['s1'],
  punch: [
    mkPunch({ arm: 'f', startup: 4, active: 3, recovery: 9, dmg: 3, box: { x: 8, y: -120, w: 56, h: 34 }, color: '#6cc3c7' }),
    mkPunch({ arm: 'b', startup: 5, active: 3, recovery: 10, dmg: 3.3, box: { x: 8, y: -120, w: 58, h: 36 }, color: '#6cc3c7' }),
    mkPunch({ arm: 'f', type: 'smash', startup: 7, active: 4, recovery: 14, dmg: 4.6, kb: [5, 4], stun: 20, box: { x: 6, y: -150, w: 72, h: 80 }, color: '#a8e0e1' })
  ],
  airPunch: mkAirPunch({ color: '#6cc3c7', dmg: 4 }),
  moves: {
    s1: {
      name: 'Lost and Found Throw', desc: 'Digs into the Lost & Found box and throws three random items in a row: headphones (3), a power bank (4, fast and flat), glasses (2.5), a pencil case (3) or a water bottle (3.5, high arc). Each item flies differently. Blockable.',
      cd: 7, startup: 10, active: 0, recovery: 12, custom: true, sfx: 'toss',
      ai: { min: 110, max: 620, dy: 140 },
      tick(f, g, t) {
        if (f.grounded) f.vx *= 0.6;
        if (t === 10 || t === 19 || t === 28) { g.entities.push(new LostItem(f, f.x + f.facing * 40, f.y - 122 * f.bodyScale(), f.facing, randi(0, LOST_ITEMS.length - 1))); SFX.play('toss'); }
        if (t >= 40) f.atk.done = true;
      },
      pose: (f, t) => { const ph = t < 10 ? 0 : ((t - 10) % 9) / 9; return pose({ box: 1, fa1: lerp(170, 95, Math.min(1, ph * 2)), fa2: lerp(220, 80, Math.min(1, ph * 2)), ba1: 30, ba2: 110, lean: lerp(-6, 12, ph), ffx: 20, bfx: -18 }); }
    },
    s2: {
      name: 'Sky Spin Slam', desc: 'Jumps high, spins on the way down and slams into the floor where you were standing. A ring on the floor marks the landing area from take-off: 12 damage and a launch inside it. Dodge, jump late or block it (heavy hit).',
      cd: 11, startup: 10, active: 40, recovery: 18, custom: true, cancels: [], sfx: 'jump',
      ai: { min: 60, max: 420, dy: 200 },
      begin(f, g) { const T = targetOrFront(f, g, 520, 240); f.atk.data.tx = clamp(T.x, f.x - 420, f.x + 420); f.atk.data.tx = clamp(f.atk.data.tx, WORLD.wallL + 60, WORLD.wallR - 60); },
      tick(f, g, t) {
        const d = f.atk.data;
        if (t === 10) { f.vy = -19; f.grounded = false; f.vx = (d.tx - f.x) / 40; SFX.play('jump'); FX.dust(f.x, f.y, 10); FX.mark(d.tx, WORLD.floor, 140, '#a8e0e1', 46); }
        if (t > 10 && !d.landT && f.vy > 0) { d.spin = (d.spin || 0) + 32 * f.facing; f.vx *= 0.92; } // spinning on the way down
        if (t > 12 && !d.landT && f.grounded) pinkieSlam(f, g);
        if (d.landT && t - d.landT >= 18) f.atk.done = true;
        if (t > 140) f.atk.done = true;
      },
      onLand(f, g) { if (f.atk.t > 12 && !f.atk.data.landT) pinkieSlam(f, g); },
      pose: (f, t) => { const d = f.atk.data; if (t < 10) return pose({ hy: 20, lean: 12, ffx: 20, bfx: -18, fa1: -30, ba1: -40 }); if (d.landT) return pose({ hy: 22, ffx: 26, bfx: -24, lean: 14, fa1: 60, ba1: -60 }); return pose({ ik: 0, fl1: 70, fl2: -40, bl1: 50, bl2: -60, fa1: 150, fa2: 180, ba1: 140, ba2: 170, lean: 0 }); }
    },
    s3: {
      name: 'Rapid Minus Spam', desc: 'Rattles off point deductions: three numbers between -5 and -10 fly out one after another. Each one that hits takes exactly that many HP (blocking reduces it). The numbers are spaced out so you can block, jump or dodge between them.',
      cd: 18, startup: 12, active: 0, recovery: 14, custom: true, sfx: 'minus',
      ai: { min: 100, max: 480, dy: 140 },
      tick(f, g, t) {
        if (f.grounded) f.vx *= 0.6;
        const n = 3, k = (t - 12) / 20;
        if (t >= 12 && (t - 12) % 20 === 0 && k < n) { const v = randi(5, 10); g.entities.push(new TextShot(f, '-' + v, f.x + f.facing * 50, f.y - (112 + (k % 2) * 16) * f.bodyScale(), f.facing * 7.5, { dmg: v / (f.boss ? (f.bossMul || 1) : 1), /* the shown number is exactly the HP taken */ stun: 12, kb: [5, 2], color: '#ff3b3b', size: 36, life: 70, sfx: 'minus' })); SFX.play('minus'); }
        if (t >= 12 + (n - 1) * 20 + 16) f.atk.done = true;
      },
      pose: (f, t) => pose({ fa1: (t % 20) < 10 ? 100 : 80, fa2: 90, ba1: 20, ba2: 130, lean: 8, head: (t % 8) < 4 ? -4 : 4 })
    }
  },
  victoryPose: t => pose({ box: 1, fa1: 150, fa2: 170, ba1: 30, ba2: 110, hy: -2 })
});
function pinkieSlam(f, g) {
  const d = f.atk.data; d.landT = f.atk.t; f.vx = 0; d.spin = undefined;
  groundSlam(f, g, f.x, 140, (k, dir) => ({ cat: 'heavy', dmg: 12, kind: 'launch', stun: 26, kb: [9, 8], power: 8, color: '#a8e0e1', sfx: 'slam', dir }), 70);
  SFX.play('slam'); FX.shake(12); FX.ring(f.x, f.y - 10, '#a8e0e1', 170, 18, 8); FX.dust(f.x, f.y, 16, 2); FX.crack(f.x, f.y, 1);
}

// ---------------- Boss 6: T.BUDDHA (keeps his own clothes: black shirt and trousers) ----------------
defChar({
  id: 'buddha', jumpSquat: 3, name: 'T.Buddha', role: 'Area Control / Heavy', color: '#e9b949', skin: '#ad724c',
  walk: 5.0, run: 8.4, jump: 14.4, jumps: 2, weight: 0.92, scale: 1.05, bw: 31, headR: 25,
  shirt: '#1b1b20', shirtShade: '#111115', shorts: '#1b1b20', legSkin: '#1b1b20', sockC: '#0e0e10', shoe: '#0b0b0d',
  outfit: OUTFITS.buddha, handProp: drawTeacherProp, locked: true, unlockText: TEACHER_LOCK(6, 'T.Buddha'),
  blurb: 'Calm, serious, all in black. Grows a row of seven lotus flowers, fills the room with golden light and brings a giant temple bell down from above. Unlock him by beating Boss 6.',
  stats: { power: 5, speed: 2, range: 4, control: 4, combo: 2 },
  combos: ['Seven Lotus Flowers → push them into the flowers', 'Golden Aura → Giant Temple Bell while they squint', 'Punch → Punch → Seven Lotus Flowers'],
  punchCancels: ['s1'],
  punch: [
    mkPunch({ arm: 'f', startup: 5, active: 3, recovery: 10, dmg: 4, box: { x: 8, y: -122, w: 58, h: 34 }, color: '#e9b949' }),
    mkPunch({ arm: 'b', startup: 6, active: 3, recovery: 11, dmg: 4.3, box: { x: 8, y: -122, w: 60, h: 36 }, color: '#e9b949' }),
    mkPunch({ arm: 'f', type: 'smash', startup: 8, active: 4, recovery: 15, dmg: 6, kb: [6, 4], stun: 20, box: { x: 6, y: -150, w: 74, h: 80 }, color: '#ffd86b' })
  ],
  airPunch: mkAirPunch({ color: '#e9b949', dmg: 4 }),
  moves: {
    s1: {
      name: 'Seven Lotus Flowers', desc: 'Puts his palms together and seven lotus flowers bloom in a line in front of him for 2.5 s. Each flower has its own hitbox: touching one does 3.6 damage and pops you away (at most one lotus hit every ~0.6 s). Jump over the line or wait it out.',
      cd: 7, startup: 14, active: 0, recovery: 16, custom: true, sfx: 'lotus',
      ai: { min: 0, max: 380, dy: 60 },
      tick(f, g, t) {
        if (f.grounded) f.vx *= 0.5;
        if (t === 14) { for (let i = 0; i < 7; i++) { const x = f.x + f.facing * (70 + i * 48); if (x > WORLD.wallL + 10 && x < WORLD.wallR - 10) g.entities.push(new Lotus(f, x, 1 + i * 3, 150)); } SFX.play('lotus'); }
        if (t >= 30) f.atk.done = true;
      },
      pose: (f, t) => pose({ fa1: 35, fa2: 165, ba1: 35, ba2: 165, lean: 2, head: 6, hy: 4 })
    },
    s2: {
      name: 'Golden Aura', desc: 'Releases a bright golden aura for 5 s. Anyone fighting against him gets a warm glare over the battle view (bright near him, hazy at the edges) — health bars, buttons, timer and pause stay fully visible. While it shines he also takes 25% less damage. It deals no damage itself.',
      cd: 15, startup: 18, active: 0, recovery: 14, custom: true, sfx: 'aura',
      ai: { min: 0, max: 2000, dy: 2000 },
      canUse: f => !(f.auraT > 0),
      tick(f, g, t) {
        if (f.grounded) f.vx *= 0.5;
        if (t === 18) { f.auraT = 300; SFX.play('aura'); FX.ring(f.x, f.y - 80, '#ffd86b', 220, 22, 8); FX.ring(f.x, f.y - 80, '#ffffff', 140, 16, 4); FX.label(f.x, f.textY(30), 'GOLDEN AURA', '#ffd86b', 22); }
        if (t >= 32) f.atk.done = true;
      },
      pose: (f, t) => pose({ fa1: 35, fa2: 165, ba1: 35, ba2: 165, head: -10, hy: t < 18 ? 6 : 0 })
    },
    s3: {
      name: 'Giant Temple Bell', desc: 'Calls a giant golden temple bell down onto the opponent\'s position. A ring marks the spot for about 0.7 s before it lands: 16 damage and a big launch. Blockable from any side (heavy hit) or dodge out.',
      cd: 10, startup: 20, active: 0, recovery: 18, custom: true, sfx: 'bell',
      ai: { min: 0, max: 900, dy: 400 },
      tick(f, g, t) {
        if (f.grounded) f.vx *= 0.5;
        if (t === 20) { const T = targetOrFront(f, g, 900, 280); g.entities.push(new FallingObj(f, clamp(T.x, WORLD.wallL + 100, WORLD.wallR - 100), { kind: 'bell', warn: 42, r: 110, dmg: 16, stun: 26, hitKind: 'launch', kb: [10, 9], color: '#ffd86b' })); }
        if (t >= 38) f.atk.done = true;
      },
      pose: (f, t) => pose({ fa1: 170, fa2: 180, ba1: 170, ba2: 180, head: -14, lean: -4 })
    }
  },
  victoryPose: t => pose({ fa1: 35, fa2: 165, ba1: 35, ba2: 165, head: 6 })
});

CHAR_ORDER.push('comvech', 'barley', 'villailak', 'pinkie', 'buddha');
Object.assign(PREF_DIST, { comvech: 360, barley: 110, villailak: 300, pinkie: 280, buddha: 170, spearman: 70 });

// ================= BOSS SYSTEM =================
// Boss stats (boss fights only) vs PvP stats (everywhere else): the boss fighter gets boss HP, a
// damage multiplier and the boss AI. Nothing here changes the character definitions above.
const BOSSES = [
  { id: 'yapper', n: 1, arena: 'yapperstage', legacy: true, hp: BOSS.hp, dmgMul: BOSS.dmgMul, time: BOSS.time, stars: 1,
    desc: 'Took the microphone at assembly and never gave it back. Laughing air punches, clap shockwaves and an endless talking zone.' },
  { id: 'comvech', n: 2, arena: 'comlab', hp: 210, dmgMul: 0.75, time: 240, stars: 2,
    ai: { gap: 72, block: 0.3, dodge: 0.12, punish: 0.15, chain: 0.2, breakout: 0.03 },
    desc: 'The computer teacher. Keeps his distance, types "hello world" at you, sends cats from every corner and drops 3D platforms.' },
  { id: 'barley', n: 3, arena: 'socialoffice', hp: 258, dmgMul: 0.9, time: 240, stars: 3,
    ai: { gap: 48, block: 0.36, dodge: 0.16, punish: 0.25, chain: 0.3, breakout: 0.04 },
    desc: 'The social studies teacher. A heavy textbook up close, a freezing stare, and a globe that calls warriors, planes or a knight.' },
  { id: 'villailak', n: 4, arena: 'classwatch', hp: 245, dmgMul: 0.92, time: 240, stars: 4,
    ai: { gap: 56, block: 0.42, dodge: 0.2, punish: 0.35, chain: 0.4, breakout: 0.05 },
    desc: 'The whole class is watching. Homing “-1 ค่ะ”, bear stickers, and a 45° kick that punishes anyone who gets greedy.' },
  { id: 'pinkie', n: 5, arena: 'meeting', hp: 212, dmgMul: 0.75, time: 240, stars: 5,
    ai: { gap: 62, block: 0.47, dodge: 0.24, punish: 0.45, chain: 0.5, breakout: 0.06 },
    desc: 'Mid-meeting and not happy about it. Lost & Found barrages, a spinning slam from the ceiling, and point deductions you can read.' },
  { id: 'buddha', n: 6, arena: 'prayer', hp: 245, dmgMul: 0.9, time: 240, stars: 6,
    ai: { gap: 38, block: 0.52, dodge: 0.28, punish: 0.55, chain: 0.6, breakout: 0.07 },
    desc: 'The final boss, calm and patient. Lotus fields, a golden glare, and a temple bell from above. Reads you and punishes mistakes.' }
];
const bossDef = id => BOSSES.find(b => b.id === id) || BOSSES[0];
const BossProgress = {
  unlocked(i) { return i === 0 || !!Unlocks.set[BOSSES[i - 1].id]; },
  defeated(id) { return !!Unlocks.set[id]; }
};
const BOSS_CDMUL = [1, 1, 0.88, 0.76];

// Teacher boss AI: same readable skills as the playable versions, chosen by range with no immediate
// repeats; each later boss waits less between attacks, blocks/dodges more, punishes recovery and chains
// confirmed hits more often. Phases at 60% and 30% HP shorten cooldowns. Always leaves a recovery gap.
class TeacherBossBot {
  constructor(f, B) {
    this.f = f; this.c = f.ctrl; this.B = B; this.A = B.ai; this.L = BOT_LEVELS.hard; this.level = 'boss';
    this.phase = 1; this.gap = 100; this.hold = 0; this.blockT = 0; this.threatId = null; this.lastAtk = null; this.lastKey = null; this.strafe = 0; this.chained = null;
    f.bossPhase = 1;
  }
  tap(a) { this.c.release(a); this.c.press(a); }
  enterPhase(g, p) {
    const f = this.f; this.phase = p; f.bossPhase = p;
    if (f.atk) f.cancelAttack(g); f.setState('idle');
    f.inv = 50; this.hold = 45; this.gap = 50;
    SFX.play('boss'); FX.shake(12); FX.ring(f.x, f.y - 90, f.ch.color, 220, 22, 10); FX.ring(f.x, f.y - 90, '#ffffff', 140, 14, 5);
    FX.label(f.x, f.textY(30), p === 2 ? 'PHASE 2!' : 'FINAL PHASE!', '#ffffff', 26);
    g.bossPhaseT = 120; g.bossPhase = p;
    for (const e of f.enemies(g)) if (e.alive && Math.abs(e.x - f.x) < 170) Combat.hit(f, e, { dmg: 2, kind: 'hit', kb: [10, 5], stun: 16, power: 5, color: f.ch.color, sfx: 'clap', dir: sign(e.x - f.x) || 1 }, f.x, g);
  }
  update(g) {
    const f = this.f, c = this.c, A = this.A;
    for (const a of ['jump', 'punch', 's1', 's2', 's3', 'dodge']) if (c.held[a] && FRAME - (c.pressT[a] || 0) > 1) c.release(a);
    c.down = false; c.run = false;
    if (!f.alive || g.phase !== 'fight') { c.mx = 0; return; }
    const frac = f.hp / f.maxHp;
    if (this.phase === 1 && frac <= 0.6) return this.enterPhase(g, 2);
    if (this.phase === 2 && frac <= 0.3) return this.enterPhase(g, 3);
    if (f.atk && f.atk !== this.lastAtk) { this.lastAtk = f.atk; if (f.atk.key !== 'punch') f.cd[f.atk.key] = Math.round(f.cd[f.atk.key] * BOSS_CDMUL[this.phase]); }
    const tgt = nearestFoe(f, g);
    if (!tgt) { c.mx = 0; return; }
    const dx = tgt.x - f.x, adx = Math.abs(dx), dy = tgt.y - f.y;
    // escape long combos (uses the normal breakout rule)
    if (STUN_STATES.has(f.state) && f.combo.n >= 3 && f.cd.dodge <= 0 && Math.random() < A.breakout) { c.mx = -sign(dx); this.tap('dodge'); return; }
    // follow up a confirmed hit with a cancel (better bosses do it more often)
    if (f.state === 'attack' && f.atk) {
      const a = f.atk;
      if (a.confirmed && this.chained !== a && a.t >= (a.m.cancelFrom || a.m.startup || 1)) {
        this.chained = a;
        if (Math.random() < A.chain) {
          const list = (a.key === 'punch' ? f.ch.punchCancels : (a.m.cancels || [])).filter(k => k === 'punch' ? f.cd.punch <= 0 : f.cd[k] <= 0 && (!f.ch.moves[k].canUse || f.ch.moves[k].canUse(f, g)));
          if (a.key === 'punch' && a.step < f.ch.punch.length - 1 && Math.random() < 0.6) { this.tap('punch'); this.chained = null; return; }
          if (list.length) { c.mx = sign(dx); this.tap(list[randi(0, list.length - 1)]); }
        }
      }
      c.mx = 0; return;
    }
    if (!f.canAct()) { c.mx = 0; return; }
    if (this.hold > 0) { this.hold--; c.mx = 0; return; }
    // defence: block or dodge incoming attacks/projectiles (decided once per threat)
    if (this.blockT > 0 && !f.guardLocked) { this.blockT--; c.mx = 0; c.down = true; return; }
    const th = Bot.prototype.findThreat.call(this, g);
    if (th) {
      if (this.threatId !== th.id) {
        this.threatId = th.id; const r = Math.random();
        if (th.blockable && f.grounded && f.guard > 25 && r < A.block * (this.phase === 3 ? 1.1 : 1)) { this.blockT = 18; c.mx = 0; c.down = true; return; }
        if (r > 1 - A.dodge && f.cd.dodge <= 0) { c.mx = th.dodgeDir || -sign(dx); this.tap('dodge'); return; }
      }
    } else this.threatId = null;
    // punish: the opponent is stuck in the recovery of a whiffed attack right in front
    if (tgt.state === 'attack' && tgt.atk && adx < 130 && Math.abs(dy) < 60 && tgt.atk.t > (tgt.atk.m.startup || 6) + (tgt.atk.m.active || 3) && !tgt.atk.confirmed && this.punishOn !== tgt.atk) {
      this.punishOn = tgt.atk;
      if (Math.random() < A.punish) { c.mx = sign(dx); f.facing = sign(dx) || f.facing; const m1 = f.ch.moves.s1; this.tap(m1.ai && m1.ai.max <= 140 && f.cd.s1 <= 0 ? 's1' : 'punch'); this.gap = Math.max(this.gap, 16); return; }
    }
    // offence: one readable skill, then a pause (shorter for later bosses and phases)
    if (--this.gap <= 0) {
      const cand = [];
      for (const k of ['s1', 's2', 's3']) {
        const m = f.ch.moves[k], ai = m.ai || {};
        if (f.cd[k] > 0 || (m.canUse && !m.canUse(f, g))) continue;
        if (adx < (ai.min || 0) || adx > (ai.max || 200) || Math.abs(dy) > (ai.dy || 140)) continue;
        cand.push(k);
      }
      let pool = cand.filter(k => k !== this.lastKey); if (!pool.length) pool = cand;
      let k = pool.length ? pool[randi(0, pool.length - 1)] : null;
      if (!k && adx < 95 && Math.abs(dy) < 60 && f.cd.punch <= 0) k = 'punch';
      if (k) { c.mx = sign(dx); f.facing = sign(dx) || f.facing; this.tap(k); this.lastKey = k; this.gap = k === 'punch' ? 20 : Math.round(A.gap * (this.phase === 3 ? 0.82 : this.phase === 2 ? 0.9 : 1)) + randi(0, 18); return; }
      this.gap = 8;
    }
    // spacing around the boss's preferred distance, with small random steps so it isn't robotic
    const pd = PREF_DIST[f.ch.id] || 150;
    let mx = 0;
    if (adx > pd + 60) { mx = sign(dx); c.run = adx > pd + 380; }
    else if (adx < pd - 80 && pd > 200) { mx = -sign(dx); if (Math.random() < 0.02 && f.grounded) this.tap('jump'); } // zoners back off
    else if (this.strafe) { mx = sign(this.strafe); this.strafe -= sign(this.strafe); }
    else if (Math.random() < 0.012) this.strafe = randi(-1, 1) * randi(6, 16);
    if ((f.x < WORLD.wallL + 90 && mx < 0) || (f.x > WORLD.wallR - 90 && mx > 0)) mx = 0; // don't get cornered by its own spacing
    c.mx = mx;
    if (f.grounded && dy < -120 && adx < 220 && Math.random() < 0.03) this.tap('jump');
  }
}
