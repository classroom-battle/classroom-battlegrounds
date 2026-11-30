// ===== CHARACTERS & SKILLS: stats, punch strings, 15 unique skills, summons and projectiles =====

// ---------- punch builder ----------
// Melee punch hitbox: starts slightly behind the fist side of the body (so a hugging opponent is
// still hit), reaches ~16 units further forward than before and is 32 units taller, so it covers
// the whole upper body of tall and short characters alike — but it is still a box in front of you,
// so clearly distant opponents are never hit.
function punchBox(b, extra = 16) {
  const x0 = Math.min(b.x, -10);
  return { x: x0, y: b.y - 16, w: b.x + b.w - x0 + extra, h: b.h + 32 };
}
function mkPunch(o) {
  const s = o.startup, a = o.active, r = o.recovery, total = s + a + r;
  const A = o.arm === 'b' ? ['ba1', 'ba2'] : ['fa1', 'fa2'];
  const wind = {}, ext = {};
  if (o.type === 'upper') {
    Object.assign(wind, { [A[0]]: 10, [A[1]]: 60, hy: 16, lean: 12 }); Object.assign(ext, { [A[0]]: 150, [A[1]]: 170, lean: -6, hy: -2, ffx: 22 });
  } else if (o.type === 'smash') {
    Object.assign(wind, { [A[0]]: 190, [A[1]]: 210, lean: -10 }); Object.assign(ext, { [A[0]]: 75, [A[1]]: 45, lean: 26, hy: 14, ffx: 28, bfx: -20 });
  } else if (o.type === 'belly') {
    Object.assign(wind, { lean: 18, fa1: -30, ba1: -30, hy: 8 }); Object.assign(ext, { lean: -26, fa1: -50, fa2: -30, ba1: -60, ba2: -40, ffx: 32, bfx: -8, hy: 2 });
  } else if (o.type === 'knee') {
    Object.assign(wind, { hy: 8, lean: 6 }); Object.assign(ext, { ffx: 34, ffy: 52, lean: -4, hy: -6, fa1: 40, fa2: 150, ba1: -30, ba2: 10 });
  } else if (o.type === 'kick') { // short front kick (THE FOOTBALLER's toe poke)
    Object.assign(wind, { ik: 0, fl1: -30, fl2: -55, bl1: 0, bl2: 0, lean: -2, hy: 2 }); Object.assign(ext, { ik: 0, fl1: 80, fl2: 70, bl1: -4, bl2: 0, lean: -16, fa1: -30, fa2: -10, ba1: 50, ba2: 30, hy: 4 });
  } else if (o.type === 'baton') {
    Object.assign(wind, { fa1: 140, fa2: 170, baton: 40 }); Object.assign(ext, { fa1: 95, fa2: 85, baton: o.reach || 60, lean: 12, ffx: 24 });
  } else if (o.type === 'batonUp') {
    Object.assign(wind, { fa1: 20, fa2: 30, baton: 50, hy: 12 }); Object.assign(ext, { fa1: 160, fa2: 175, baton: 70, lean: -8 });
  } else { // jab / cross
    Object.assign(wind, { [A[0]]: 50, [A[1]]: 160, lean: 2 }); Object.assign(ext, { [A[0]]: 92, [A[1]]: 90, lean: 16, ffx: 26, bfx: -18, hy: 6 });
  }
  Object.assign(ext, o.extra || {});
  return {
    name: 'Punch', startup: s, active: a, recovery: r, total, chainFrom: s + a - 1, cancelFrom: s,
    sfx: o.sfx,
    // keep most of the momentum through startup (run-in punches), then settle during recovery
    frictionAt: t => (t <= s + a ? 0.94 : 0.8),
    begin: (f) => {
      const fwd = f.vx * f.facing, base = o.lunge !== undefined ? o.lunge : 3.5;
      f.vx = f.facing * Math.max(base, Math.min(fwd * 0.92, 9.5)); // forward step; running punches keep their speed
    },
    hits: [{ from: s, to: s + a, box: punchBox(o.box, o.type === 'baton' || o.type === 'batonUp' ? 2 : 16), dmg: o.dmg, kb: o.kb || [1.6, 0], stun: o.stun || 16, kind: o.kind, power: o.power || Math.min(5, o.dmg), color: o.color, onHit: o.onHit }],
    pose: (f, t) => kf(t, [[0, pose({})], [Math.max(1, s - 1), wind], [s, ext], [s + a + 1, ext], [total, pose({})]])
  };
}
function mkAirPunch(o) {
  return {
    name: 'Air Attack', startup: 5, active: 7, recovery: 10, total: 22, cancelFrom: 5,
    hits: [{ from: 5, to: 12, box: o.box || { x: 0, y: -105, w: 62, h: 70 }, dmg: o.dmg || 4, kb: o.kb || [4, 3], stun: 18, power: 4, color: o.color }],
    pose: (f, t) => kf(t, [[0, { ik: 0, fa1: 160, fa2: 180, fl1: 50, fl2: -20, bl1: -30, bl2: -60 }], [5, Object.assign({ ik: 0, fa1: 55, fa2: 55, lean: 20, fl1: 50, fl2: 10, bl1: -30, bl2: -60 }, o.ext || {})], [14, Object.assign({ ik: 0, fa1: 55, fa2: 55, lean: 20, fl1: 50, fl2: 10, bl1: -30, bl2: -60 }, o.ext || {})], [22, { ik: 0, fl1: 25, fl2: 5, bl1: -10, bl2: -35, fa1: 110, fa2: 140 }]])
  };
}
function targetOrFront(f, g, maxD = 700, def = 250) {
  const e = f.nearestEnemy(g);
  if (e && Math.abs(e.x - f.x) < maxD) return { e, x: e.x, gy: e.grounded ? e.y : e.groundBelow() };
  return { e: null, x: clamp(f.x + f.facing * def, WORLD.wallL + 30, WORLD.wallR - 30), gy: f.groundBelow() };
}

// Ground impact for jumping slam skills. Position based: every enemy standing on the fighting ground
// whose body edge is within `radius` of the impact point is hit — sprites don't need to overlap.
// Each enemy is hit at most once per impact. makeHit(centreRatio, dir) returns the hit definition.
// reachUp: how far above the floor the shockwave still catches an enemy (a small hop doesn't escape).
function groundSlam(f, g, x, radius, makeHit, reachUp = 60) {
  let hits = 0;
  for (const e of f.enemies(g)) {
    if (!e.alive) continue;
    if (!(e.grounded || e.y >= WORLD.floor - reachUp)) continue; // on the ground, or too low to clear the shockwave
    const half = e.ch.hurtW / 2, dx = e.x - x;
    if (Math.abs(dx) - half > radius) continue;                  // outside the radius: no damage
    const dir = Math.abs(dx) < 1 ? f.facing : sign(dx);
    const r = Combat.hit(f, e, makeHit(clamp(Math.abs(dx) / radius, 0, 1), dir), x, g, { hx: e.x - dir * Math.min(half, Math.abs(dx)), hy: e.y - 30 });
    if (r === 'hit') { hits++; if (f.atk) f.atk.confirmed = true; }
  }
  return hits;
}

// ============ ENTITIES ============
class Entity {
  constructor(owner) { this.owner = owner; this.team = owner.team; this.dead = false; this.t = 0; this.layer = 'front'; this.atkRef = owner.atk; this.isProjectile = false; this._r = { x: 0, y: 0, w: 0, h: 0 }; }
  rect(x, y, w, h) { const r = this._r; r.x = x; r.y = y; r.w = w; r.h = h; return r; }
  confirm(r) { if (r === 'hit' && this.owner.atk && this.owner.atk === this.atkRef) this.atkRef.confirmed = true; }
}

// ---- Mini Pi: tiny robot ----
class Robot extends Entity {
  constructor(owner, target, x, y, delay, idx) {
    super(owner); this.isProjectile = true; this.target = target; this.x = x; this.y = y; this.gy = y; this.delay = delay; this.idx = idx;
    this.vx = 0; this.vy = 0; this.dir = sign(target.x - x); this.travel = 0; this.leapt = false; this.hue = idx % 3;
  }
  update(g) {
    this.t++;
    if (this.delay > 0) { this.delay--; if (this.delay === 0) { FX.sparks(this.x, this.y - 12, '#3cf0ff', 8, 5); FX.ring(this.x, this.y - 12, '#3cf0ff', 26, 10, 3); this.dir = sign(this.target.x - this.x) || 1; } return; }
    const spd = 9;
    this.vx = this.dir * spd; this.x += this.vx; this.travel += spd;
    const dx = this.target.x - this.x;
    if (!this.leapt && Math.abs(dx) < 140 && this.target.y < this.gy - 30) { this.leapt = true; this.vy = clamp((this.target.cy - this.y) / 9, -15, -5); }
    if (this.y < this.gy || this.vy < 0) { this.vy += 0.7; this.y += this.vy; if (this.y >= this.gy) { this.y = this.gy; this.vy = 0; } }
    if (this.t % 7 === 0) FX.p({ x: this.x - this.dir * 10, y: this.y - 6, vx: -this.dir * 1, vy: -0.5, life: 10, size: 2, color: '#7df9ff' });
    const box = this.rect(this.x - 14, this.y - 26, 28, 26);
    if (Settings.hitboxes) g.debugBox(box);
    for (const e of g.fighters) {
      if (e.team === this.team || !e.alive || Math.abs(e.x - this.x) > 110) continue; // broad phase
      if (rectsOverlap(box, e.hurtbox())) {
        const r = Combat.hit(this.owner, e, { cat: 'ranged', dmg: 2.4, kb: [3, 1.5], stun: 14, power: 2, color: '#3cf0ff', sfx: 'robotHit', dir: this.dir, hitstop: 2 }, this.x - this.dir * 10, g, { hx: this.x, hy: this.y - 20 });
        this.confirm(r); if (r !== 'miss') { this.explode(); return; }
      }
    }
    if (this.travel > 760 || this.x < WORLD.wallL || this.x > WORLD.wallR) this.explode();
  }
  explode() { this.dead = true; FX.sparks(this.x, this.y - 14, '#3cf0ff', 10, 6); for (let i = 0; i < 4; i++) FX.p({ x: this.x, y: this.y - 12, vx: rand(-4, 4), vy: rand(-6, -2), g: 0.4, life: 30, size: 5, color: '#9aa6b2', type: 'shard', vr: 0.3, floor: true }); }
  draw(ctx) {
    if (this.delay > 0) { ctx.globalAlpha = 0.5; ctx.strokeStyle = '#3cf0ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(this.x, this.y, 18, 5, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; return; }
    ctx.save(); ctx.translate(this.x, this.y); ctx.scale(this.dir, 1);
    const step = Math.sin(this.t * 0.9) * 4;
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-5, -8); ctx.lineTo(-6 + step, 0); ctx.moveTo(5, -8); ctx.lineTo(6 - step, 0); ctx.stroke();
    const body = ['#dfe6ee', '#ffd6e8', '#d6f5ff'][this.hue];
    ctx.fillStyle = body; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-12, -28, 24, 20, 6) : ctx.rect(-12, -28, 24, 20); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b2533'; ctx.fillRect(-2, -24, 12, 9);
    ctx.fillStyle = '#3cf0ff'; ctx.fillRect(1, -22, 3, 4); ctx.fillRect(6, -22, 3, 4);
    ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(-4, -28); ctx.lineTo(-6, -36); ctx.stroke();
    ctx.fillStyle = this.t % 20 < 10 ? '#ff4d5e' : '#ffd166'; ctx.beginPath(); ctx.arc(-6, -37, 3, 0, 7); ctx.fill();
    // little arm punching forward
    ctx.strokeStyle = '#7c8794'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(10, -16); ctx.lineTo(16 + Math.abs(step), -16); ctx.stroke();
    ctx.restore();
  }
}

// ---- Omelette Man: omelette projectile ----
class OmeletteShot extends Entity {
  constructor(owner, x, y, vx, vy) { super(owner); this.isProjectile = true; this.x = x; this.y = y; this.vx = vx; this.vy = vy; this.rot = 0; }
  update(g) {
    // swept box: covers the distance travelled this frame so a fast omelette can't skip through a thin target
    const px = this.x; this.t++; this.x += this.vx; this.y += this.vy; this.vy += 0.06; this.rot += 0.25 * sign(this.vx);
    const x1 = Math.min(px, this.x) - 20, box = this.rect(x1, this.y - 12, Math.abs(this.x - px) + 40, 24);
    if (Settings.hitboxes) g.debugBox(box);
    for (const e of g.fighters) {
      if (e.team === this.team || !e.alive || Math.abs(e.x - this.x) > 120) continue;
      if (rectsOverlap(box, e.hurtbox())) {
        const r = Combat.hit(this.owner, e, { cat: 'ranged', dmg: 3.5, kb: [4, 1.5], stun: 16, power: 3, color: '#ffd23f', sfx: 'splat', dir: sign(this.vx) }, this.x - this.vx, g, { hx: this.x, hy: this.y });
        this.confirm(r); if (r !== 'miss') return this.splat();
      }
    }
    if (this.y > WORLD.floor - 8 || this.x < WORLD.wallL || this.x > WORLD.wallR || this.t > 90) this.splat();
  }
  splat() {
    this.dead = true;
    for (let i = 0; i < 10; i++) FX.p({ x: this.x, y: this.y, vx: rand(-5, 5), vy: rand(-6, 1), g: 0.4, life: 28, size: rand(3, 6), color: i % 3 ? '#fffbe8' : '#ffc61a', floor: true });
  }
  draw(ctx) {
    ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot);
    ctx.fillStyle = '#fffbe8'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, r = 19 + (i % 2) * 4; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.75); } ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffb000'; ctx.beginPath(); ctx.arc(2, -1, 8, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -3, 2.5, 0, 7); ctx.fill();
    ctx.restore();
  }
}

// ---- Omelette Man: poop tornado ----
class PoopTornado extends Entity {
  constructor(owner, x, y, dir) { super(owner); this.x = x; this.y = y; this.dir = dir; this.life = 150; this.hits = new Map(); this.layer = 'back'; this.counts = new Map(); }
  update(g) {
    this.t++; this.x = clamp(this.x + this.dir * 2.6, WORLD.wallL + 50, WORLD.wallR - 50);
    if (this.t % 30 === 1) SFX.play('tornado');
    const grow = Math.min(1, this.t / 12), fade = Math.min(1, (this.life - this.t) / 15);
    const box = this.rect(this.x - 58, this.y - 170, 116, 170);
    if (Settings.hitboxes) g.debugBox(box);
    if (grow > 0.6 && fade > 0.3) for (const e of g.fighters) {
      if (e.team === this.team || !e.alive) continue;
      const last = this.hits.get(e.id) || -99, cnt = this.counts.get(e.id) || 0;
      if (this.t - last >= 16 && cnt < 5 && rectsOverlap(box, e.hurtbox())) {
        const d = sign(e.x - this.x);
        const r = Combat.hit(this.owner, e, { cat: 'multi', dmg: 2, kb: [7, 4], stun: 14, power: 2, color: '#9b6a3c', sfx: 'punch_omelette', dir: d, hitstop: 2 }, this.x, g, { hx: e.x - d * 10, hy: e.cy });
        this.confirm(r); if (r !== 'miss') { this.hits.set(e.id, this.t); this.counts.set(e.id, cnt + 1); }
      }
    }
    if (this.t % 4 === 0) FX.p({ x: this.x + rand(-40, 40), y: this.y - rand(0, 20), vx: rand(-2, 2), vy: -rand(0.5, 2), life: 25, size: rand(5, 10), color: 'rgba(130,90,50,', type: 'puff' });
    if (this.t >= this.life) this.dead = true;
  }
  draw(ctx) {
    const grow = Math.min(1, this.t / 12), fade = clamp((this.life - this.t) / 15, 0, 1);
    ctx.save(); ctx.translate(this.x, this.y); ctx.globalAlpha = fade; ctx.scale(grow, grow);
    // swirl layers
    for (let i = 0; i < 7; i++) {
      const y = -i * 24 - 12, w = 26 + i * 9 + Math.sin(this.t * 0.3 + i) * 4, off = Math.sin(this.t * 0.25 + i * 0.8) * 8;
      ctx.fillStyle = i % 2 ? '#8a5a2b' : '#a06a35'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(off, y, w, 14, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#6b4220'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(off, y, w * 0.75, 7, 0, (this.t * 0.4 + i) % 6, (this.t * 0.4 + i) % 6 + 2.4); ctx.stroke();
    }
    // comedic swirl tip & eyes
    ctx.fillStyle = '#a06a35'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-14, -176); ctx.quadraticCurveTo(0, -205, 12, -176); ctx.fill(); ctx.stroke();
    for (const ex of [-12, 12]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, -100, 9, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex + Math.sin(this.t * 0.2) * 3, -99, 4, 0, 7); ctx.fill(); }
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -80, 10, 0.2, Math.PI - 0.2); ctx.stroke();
    // stink lines + flies
    ctx.strokeStyle = 'rgba(120,200,80,.8)'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) { const x = -30 + i * 30; ctx.beginPath(); ctx.moveTo(x, -190); ctx.bezierCurveTo(x + 10, -205, x - 10, -215, x, -232 - Math.sin(this.t * 0.2 + i) * 5); ctx.stroke(); }
    ctx.fillStyle = INK;
    for (let i = 0; i < 4; i++) { const a = this.t * 0.18 + i * 1.6; ctx.beginPath(); ctx.arc(Math.cos(a) * 70, -130 + Math.sin(a * 1.3) * 40, 3, 0, 7); ctx.fill(); }
    ctx.restore(); ctx.globalAlpha = 1;
  }
}

// ---- Omelette Man: landing indicator for the butt slam ----
class LandingMarker extends Entity {
  constructor(owner, atk) { super(owner); this.atk = atk; this.layer = 'back'; this.x = 0; this.y = WORLD.floor; }
  update() { this.t++; if (this.owner.atk !== this.atk || this.atk.data.landed) { this.dead = true; return; } this.x = this.atk.data.tx; this.y = this.atk.data.gy; }
  draw(ctx) {
    const p = 0.6 + Math.sin(this.t * 0.4) * 0.2;
    ctx.strokeStyle = `rgba(255,60,60,${p})`; ctx.fillStyle = 'rgba(255,60,60,.15)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(this.x, this.y, 165, 26, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(this.x, this.y, 60, 10, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ff3c3c'; ctx.font = '900 30px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', this.x, this.y - 30 - Math.abs(Math.sin(this.t * 0.2)) * 10);
  }
}

// ---- Conductor: musical circle ----
class MusicCircle extends Entity {
  constructor(owner, x, y) { super(owner); this.x = x; this.y = y; this.r = 115; this.layer = 'back'; this.tagged = new Set(); this.life = 180; this.grads = null; }
  update(g) {
    this.t++;
    const active = this.t > 18 && this.t < this.life;
    if (active) for (const e of g.fighters) {
      if (e.team === this.team || !e.alive) continue;
      if (Math.abs(e.x - this.x) < this.r && e.y > this.y - 230 && e.y < this.y + 20) {
        e.slow = Math.max(e.slow, 60); // slowed while inside, wears off 1 s after leaving (no long stacking)
        if (!this.tagged.has(e.id)) {
          const r = Combat.hit(this.owner, e, { cat: 'ranged', dmg: 2, kb: [0, 0], stun: 12, power: 2, color: '#b388ff', sfx: 'music', hitstop: 2 }, this.x, g);
          this.confirm(r); if (r !== 'miss') { this.tagged.add(e.id); FX.label(e.cx, e.textY(18), 'SLOWED', '#b388ff', 18); }
        }
      }
    }
    if (active && this.t % 6 === 0) FX.p({ x: this.x + rand(-this.r, this.r), y: this.y - 5, vx: rand(-0.5, 0.5), vy: -rand(1.5, 3), life: 50, size: rand(16, 24), color: ['#b388ff', '#ffd166', '#7df9ff'][randi(0, 2)], type: 'note', glyph: ['♪', '♫', '♩', '♬'][randi(0, 3)], drag: 1 });
    if (this.t >= this.life + 15) this.dead = true;
  }
  draw(ctx) {
    const form = Math.max(0.05, Math.min(1, this.t / 18)), fade = clamp((this.life + 15 - this.t) / 15, 0, 1);
    ctx.save(); ctx.translate(this.x, this.y); ctx.globalAlpha = fade;
    const R = this.r, r = R * form;
    if (!this.grads) { // created once at full size, then scaled while the circle forms
      const a = ctx.createRadialGradient(0, 0, 10, 0, 0, R); a.addColorStop(0, 'rgba(179,136,255,.05)'); a.addColorStop(1, 'rgba(179,136,255,.35)');
      const b = ctx.createLinearGradient(0, 0, 0, -220); b.addColorStop(0, 'rgba(179,136,255,.25)'); b.addColorStop(1, 'rgba(179,136,255,0)');
      this.grads = [a, b];
    }
    ctx.save(); ctx.scale(form, form);
    ctx.fillStyle = this.grads[0]; ctx.beginPath(); ctx.ellipse(0, 0, R, R * 0.22, 0, 0, 7); ctx.fill();
    ctx.restore();
    // staff lines ring (radius never negative, even on the first frame)
    ctx.strokeStyle = this.t > 18 ? '#c9a7ff' : 'rgba(201,167,255,.5)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) { const rr = Math.max(0.5, r - i * 5); ctx.moveTo(rr, 0); ctx.ellipse(0, 0, rr, rr * 0.22, 0, 0, 7); }
    ctx.stroke();
    // column of light
    if (this.t > 18) { ctx.fillStyle = this.grads[1]; ctx.fillRect(-r, -220, r * 2, 220); }
    // orbiting clef glyphs
    ctx.fillStyle = '#ffd166'; ctx.font = '700 22px serif'; ctx.textAlign = 'center';
    for (let i = 0; i < 4; i++) { const a = this.t * 0.05 + i * Math.PI / 2; ctx.fillText(i % 2 ? '♫' : '𝄞', Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.2 - 4); }
    ctx.restore(); ctx.globalAlpha = 1;
  }
}

// ---- Conductor: flying piano ----
class Piano extends Entity {
  constructor(owner, atk) { super(owner); this.isProjectile = true; this.atk = atk; this.state = 'summon'; this.x = owner.x; this.y = owner.y - 260; this.vx = 0; this.vy = 0; this.rot = 0; this.scale = 0; }
  update(g) {
    this.t++;
    const o = this.owner;
    if (this.state === 'summon') {
      if (o.atk !== this.atk) { this.dead = true; FX.sparks(this.x, this.y, '#b388ff', 10, 5); return; }
      this.scale = Math.min(1, this.scale + 0.07); this.x = o.x - o.facing * 10; this.y = o.y - 250 + Math.sin(this.t * 0.3) * 3;
      if (this.t % 3 === 0) FX.p({ x: this.x + rand(-60, 60), y: this.y + rand(-30, 30), vx: 0, vy: -1, life: 20, size: 16, color: '#b388ff', type: 'note', glyph: '♪' });
      return;
    }
    this.x += this.vx; this.y += this.vy; this.vy += 0.42; this.rot += 0.06 * sign(this.vx);
    const box = this.rect(this.x - 55, this.y - 35, 110, 70);
    if (Settings.hitboxes) g.debugBox(box);
    let boom = false;
    for (const e of g.fighters) if (e.team !== this.team && e.alive && e.inv <= 0 && Math.abs(e.x - this.x) < 160 && rectsOverlap(box, e.hurtbox())) boom = true;
    if (this.y > WORLD.floor - 30 || this.x < WORLD.wallL + 40 || this.x > WORLD.wallR - 40) boom = true;
    if ((this.x - this.endX) * sign(this.vx) >= 0) boom = true;
    if (boom) this.explode(g);
  }
  launch(endX, aimY) {
    this.state = 'fly'; this.endX = endX; this.vx = this.owner.facing * 12.5;
    const T = Math.max(8, Math.abs(endX - this.x) / 12.5);
    this.vy = (aimY - this.y - 0.5 * 0.42 * T * T) / T;
  }
  explode(g) {
    this.dead = true;
    const R = 160;
    for (const e of g.fighters) {
      if (e.team === this.team || !e.alive) continue;
      const hb = e.hurtbox();
      if (circleRect(this.x, this.y, R, hb)) {
        const d = Math.hypot(e.cx - this.x, e.cy - this.y);
        const dmg = Math.round(lerp(13, 8, clamp(d / R, 0, 1)));
        this.confirm(Combat.hit(this.owner, e, { cat: 'ranged', dmg, kb: [11, 10], stun: 30, power: 10, kind: 'launch', color: '#ffb347', sfx: 'explosion', dir: sign(e.x - this.x) || 1, blockable: false }, this.x, g));
      }
    }
    SFX.play('explosion'); SFX.play('piano'); FX.shake(18);
    FX.ring(this.x, this.y, '#ffb347', R, 22, 10); FX.ring(this.x, this.y, '#fff', R * 0.6, 14, 6);
    FX.sparks(this.x, this.y, '#ffd166', 26, 13);
    for (let i = 0; i < 16; i++) FX.p({ x: this.x, y: this.y, vx: rand(-9, 9), vy: rand(-12, -2), g: 0.45, life: 50, size: rand(8, 16), color: i % 2 ? '#111' : '#f8f8f0', type: 'shard', vr: rand(-0.4, 0.4), floor: true });
    for (let i = 0; i < 14; i++) FX.p({ x: this.x + rand(-50, 50), y: this.y + rand(-40, 40), vx: rand(-2, 2), vy: rand(-2, 0), life: 45, size: rand(12, 24), color: 'rgba(90,80,90,', type: 'puff', drag: 0.94 });
    for (let i = 0; i < 6; i++) FX.p({ x: this.x, y: this.y, vx: rand(-4, 4), vy: rand(-6, -2), life: 50, size: 22, color: '#ffd166', type: 'note', glyph: '♫' });
    if (this.y > WORLD.floor - 60) FX.crack(this.x, WORLD.floor, 1.2);
  }
  draw(ctx) {
    ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot); ctx.scale(this.scale || 1, this.scale || 1);
    if (this.state === 'summon') { ctx.globalAlpha = 0.4 + this.scale * 0.6; }
    ctx.fillStyle = '#121212'; ctx.strokeStyle = '#444'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-60, -10); ctx.lineTo(40, -10); ctx.quadraticCurveTo(70, -10, 62, -40); ctx.quadraticCurveTo(50, -62, 10, -48); ctx.lineTo(-60, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillRect(-60, -10, 122, 22);
    ctx.fillStyle = '#fff'; ctx.fillRect(-58, 10, 118, 14);
    ctx.fillStyle = '#111'; for (let i = 0; i < 14; i++) if (i % 7 !== 2 && i % 7 !== 6) ctx.fillRect(-52 + i * 8.4, 10, 4.5, 8);
    ctx.strokeStyle = '#999'; ctx.lineWidth = 1; for (let i = 0; i < 15; i++) { ctx.beginPath(); ctx.moveTo(-58 + i * 8.4, 10); ctx.lineTo(-58 + i * 8.4, 24); ctx.stroke(); }
    ctx.fillStyle = '#121212'; ctx.fillRect(-52, 24, 7, 28); ctx.fillRect(48, 24, 7, 28); ctx.fillRect(-2, 24, 7, 22);
    ctx.fillStyle = '#d4af37'; ctx.fillRect(-49, 50, 4, 4); ctx.fillRect(51, 50, 4, 4);
    ctx.restore(); ctx.globalAlpha = 1;
  }
}

// ============ CHARACTER DEFINITIONS ============
const ROBOT_RANGE = 650;
const CHARS = {};
function defChar(c) {
  c.height = (SKEL.hip + SKEL.torso + SKEL.neck + c.headR * 1.9) * c.scale;
  c.hurtW = 44 * c.scale * (c.bw / 27);
  CHARS[c.id] = c;
  for (const k of ['s1', 's2', 's3']) if (c.moves[k] && c.moves[k].total === undefined) c.moves[k].total = c.moves[k].startup + c.moves[k].active + c.moves[k].recovery;
}

// Head Stomp touchdown: a short-radius ground impact where Mini Pi lands
function stompLand(f, g) {
  const d = f.atk.data; d.landT = f.atk.t; f.vx = 0;
  FX.dust(f.x, f.y, 10); SFX.play('land');
  if (d.hitDone) return; // already bonked a head in mid-air: no second hit
  const n = groundSlam(f, g, f.x, 36, (k, dir) => ({ dmg: 9, kind: 'stun', stun: 46, kb: [1.5, 0], power: 7, color: '#3cf0ff', sfx: 'stomp', dir }));
  FX.ring(f.x, f.y, '#3cf0ff', 80, 14, 5); FX.shake(n ? 8 : 4);
  if (n) { d.hitDone = true; FX.label(f.x, f.textY(10), 'STOMP!', '#ffe14d', 24); }
  else FX.label(f.x, f.textY(10), 'miss', '#ddd', 16);
}

// ---------------- 1. MINI PI ----------------
defChar({
  id: 'minipi', jumpSquat: 3, name: 'Mini Pi', role: 'Summoner / Trickster', color: '#3cf0ff', skin: '#f1c9a2',
  walk: 5.0, run: 8.4, jump: 15.5, jumps: 2, weight: 1.05, scale: 0.95, bw: 26, headR: 25,
  blurb: 'Builds robots in the science lab. His left arm is a home-made machine that extends, grabs and grows.',
  stats: { power: 3, speed: 4, range: 4, control: 4, combo: 3 },
  combos: ['Punch → Punch → Tiny Robot Swarm', 'Head Stomp → land → Punch → Punch → Tiny Robot Swarm', 'Punch → Mechanical Arm Crush'],
  punchCancels: ['s1', 's3', 's2'],
  punch: [
    mkPunch({ arm: 'b', startup: 4, active: 3, recovery: 9, dmg: 3, box: { x: 8, y: -118, w: 58, h: 34 }, color: '#ffe066' }),
    mkPunch({ arm: 'f', startup: 5, active: 3, recovery: 10, dmg: 3.5, box: { x: 8, y: -118, w: 74, h: 34 }, color: '#3cf0ff', extra: { mechExt: 14 } }),
    mkPunch({ arm: 'f', type: 'upper', startup: 7, active: 4, recovery: 14, dmg: 5, kb: [3, 9], stun: 24, box: { x: 4, y: -160, w: 62, h: 70 }, color: '#3cf0ff', extra: { mechExt: 8 } })
  ],
  airPunch: mkAirPunch({ color: '#3cf0ff', ext: { mechExt: 10 } }),
  moves: {
    s1: {
      name: 'Tiny Robot Swarm', desc: 'Summons six tiny robots on both sides of an opponent within range; they rush in from left and right. Each robot hits on its own — block the front ones, dodge or jump the rest.',
      cd: 7, startup: 14, active: 0, recovery: 16, sfx: 'robot', cancels: ['punch'],
      ai: { min: 0, max: 640 },
      tick(f, g, t) {
        if (t === 14) {
          let tg = f.nearestEnemy(g);
          // limited reach: only opponents within 650 are surrounded; otherwise the robots converge on a
          // point in front of Mini Pi and keep marching, so they still threaten anyone who walks into them
          if (!tg || Math.abs(tg.x - f.x) > ROBOT_RANGE) { const px = clamp(f.x + f.facing * 320, WORLD.wallL + 40, WORLD.wallR - 40); tg = { x: px, y: WORLD.floor, cy: WORLD.floor - 80 }; }
          const gy = WORLD.floor;
          for (let i = 0; i < 6; i++) {
            const side = i % 2 ? 1 : -1, d = 230 + (i >> 1) * 55;
            const x = clamp(tg.x + side * d, WORLD.wallL + 20, WORLD.wallR - 20);
            g.entities.push(new Robot(f, tg, x, gy, 1 + i * 6, i));
          }
          { const hp = f.handPos || { x: f.x, y: f.y - 120 }; FX.ring(hp.x, hp.y, '#3cf0ff', 50, 16, 4); }
        }
      },
      pose: (f, t) => kf(t, [[0, {}], [8, { fa1: 165, fa2: 185, clawOpen: 1, lean: -4, ba1: -20, ba2: 20 }], [16, { fa1: 120, fa2: 110, clawOpen: 1, lean: 8 }], [30, {}]])
    },
    s2: {
      name: 'Head Stomp', desc: 'Leaps over the opponent and stomps down for a dizzying stun — on their head in mid-air, or with a small shockwave where Mini Pi lands. Misses if they move away.',
      cd: 6, startup: 8, active: 30, recovery: 14, custom: true, cancels: ['punch', 's1'], cancelFrom: 1,
      ai: { min: 110, max: 380 },
      begin(f, g, a) {
        const T = targetOrFront(f, g, 600, 260); f.atk.data.tx = T.x;
      },
      tick(f, g, t) {
        const d = f.atk.data;
        if (t === 8) { f.vy = -17; f.grounded = false; f.vx = clamp((d.tx - f.x) / 20, -14, 14); SFX.play('jump'); FX.dust(f.x, f.y, 8); }
        if (t > 8 && !d.plunge && f.vy >= 0 && !d.landT) { d.plunge = true; f.vx *= 0.08; f.vy = 15; FX.ring(f.x, f.y, '#3cf0ff', 40, 10, 3); }
        if (t > 8 && !d.landT) {
          if (f.vy > 0 && !d.hitDone) {
            const box = f._box; box.x = f.x - 24; box.y = f.y - 26; box.w = 48; box.h = 30;
            if (Settings.hitboxes) g.debugBox(box);
            for (const e of f.enemies(g)) {
              const hb = e.hurtbox();
              if (rectsOverlap(box, { x: hb.x, y: hb.y, w: hb.w, h: Math.min(60, hb.h) })) {
                const r = Combat.hit(f, e, { dmg: 9, kind: 'stun', stun: 46, kb: [1.5, 0], power: 7, color: '#3cf0ff', sfx: 'stomp', dir: f.facing }, f.x, g, { hx: e.x, hy: e.y - e.height });
                if (r !== 'miss') { d.hitDone = true; f.atk.confirmed = r === 'hit'; f.vy = -11; f.vx *= 0.3; FX.ring(e.x, e.y - e.height, '#fff', 70, 14, 6); FX.label(e.x, e.textY(18), 'BONK!', '#ffe14d', 26); }
                break;
              }
            }
          }
        }
        if (t > 9 && !d.landT && f.grounded) stompLand(f, g); // safety: landing always resolves
        if (d.landT && t - d.landT >= (d.hitDone ? 8 : 20)) f.atk.done = true;
        if (t > 120) f.atk.done = true;
      },
      onLand(f, g, v) { if (f.atk.t > 9 && !f.atk.data.landT) stompLand(f, g); },
      pose: (f, t) => {
        const d = f.atk.data;
        if (t < 8) return pose({ hy: 22, lean: 14, ffx: 20, bfx: -18, fa1: -30, ba1: -40 });
        if (d.landT) return pose({ hy: 20, ffx: 22, bfx: -20, lean: 10 });
        if (f.vy < 0) return pose({ ik: 0, fl1: 80, fl2: -30, bl1: 60, bl2: -50, fa1: 150, fa2: 180, ba1: 140, ba2: 170, lean: 10 });
        return pose({ ik: 0, fl1: 5, fl2: 0, bl1: -8, bl2: -5, fa1: 170, fa2: 190, ba1: -160, ba2: -170, lean: 0, hy: -6 });
      }
    },
    s3: {
      name: 'Mechanical Arm Crush', desc: 'Aims and fires the mechanical left arm. If the claw connects it grabs, grows huge and slams the opponent into the floor. Unblockable but slow.',
      cd: 11, startup: 16, active: 14, recovery: 18, custom: true, sfx: 'charge',
      ai: { min: 50, max: 300, dy: 90 },
      begin(f, g) { const e = f.nearestEnemy(g); f.atk.data = { ext: 0, phase: 'aim', aim: 90, tgt: e }; },
      tick(f, g, t) {
        const d = f.atk.data, s = f.ch.scale;
        const rootX = f.x + f.facing * 6, rootY = f.y - f.height * 0.68;
        if (d.phase === 'aim') {
          if (d.tgt && d.tgt.alive) {
            const dx = Math.max(40, Math.abs(d.tgt.cx - rootX)), dy = d.tgt.cy - rootY;
            d.aim = 90 + clamp(-Math.atan2(dy, dx) / D2R, -35, 35);
          }
          if (t >= 16) { d.phase = 'extend'; SFX.play('armExtend'); }
        } else if (d.phase === 'extend') {
          d.ext = Math.min(250, d.ext + 19);
          const L = (SKEL.ua + SKEL.fa + d.ext) * s, r = d.aim * D2R;
          const tx = rootX + Math.sin(r) * L * f.facing, ty = rootY + Math.cos(r) * L;
          const box = f.box({ x: 0, y: 0, w: 0, h: 0 }, f._box); box.x = tx - 22; box.y = ty - 22; box.w = 44; box.h = 44;
          if (Settings.hitboxes) g.debugBox(box);
          for (const e of f.enemies(g)) if (rectsOverlap(box, e.hurtbox())) {
            if (Combat.grab(f, e, g)) { d.phase = 'lift'; d.grabbed = e; d.pt = 0; e.inv = 0; f.atk.confirmed = true; FX.sparks(tx, ty, '#3cf0ff', 12, 7); break; }
          }
          if (d.phase === 'extend' && d.ext >= 250) { d.phase = 'retract'; d.pt = 0; }
        } else if (d.phase === 'retract') {
          d.ext = Math.max(0, d.ext - 20); d.pt++;
          if (d.pt > 30) f.atk.done = true;
        } else if (d.phase === 'lift' || d.phase === 'slam') {
          d.pt++;
          const e = d.grabbed;
          if (d.phase === 'lift') {
            d.scale = lerp(1, 2.2, Math.min(1, d.pt / 20)); d.ext = lerp(d.ext, 70, 0.15); d.aim = lerp(d.aim, 168, 0.12);
            if (d.pt === 10) FX.shake(4);
            if (d.pt >= 26) { d.phase = 'slam'; d.pt = 0; }
          } else {
            d.aim = lerp(d.aim, 55, 0.45); d.ext = lerp(d.ext, 90, 0.3);
          }
          const L = (SKEL.ua + SKEL.fa + d.ext) * s, r = d.aim * D2R;
          const tx = rootX + Math.sin(r) * L * f.facing, ty = rootY + Math.cos(r) * L;
          if (e.state === 'grabbed' && e.grabbedBy === f) {
            e.x = clamp(tx, WORLD.wallL + 20, WORLD.wallR - 20); e.y = Math.min(WORLD.floor, ty + e.height * 0.55); e.vx = e.vy = 0;
            e.facing = -f.facing;
          } else if (d.phase !== 'done') { d.phase = 'done'; d.pt = 0; }
          if (d.phase === 'slam' && d.pt >= 8) {
            e.y = f.groundBelow(); e.grounded = true;
            Combat.hit(f, e, { dmg: 16, kind: 'knockdown', kb: [3, 0], power: 10, blockable: false, color: '#3cf0ff', sfx: 'slam', hitstop: 10 }, f.x, g, { hx: e.x, hy: e.y - 20 });
            FX.crack(e.x, e.y, 1.3); FX.dust(e.x, e.y, 20, 2); FX.ring(e.x, e.y, '#3cf0ff', 150, 22, 8); FX.shake(18);
            d.phase = 'done'; d.pt = 0;
          }
        } else if (d.phase === 'done') {
          d.pt++; d.scale = lerp(d.scale || 1, 1, 0.15); d.ext = lerp(d.ext, 0, 0.2);
          if (d.pt > 20) f.atk.done = true;
        }
      },
      cancel(f, g) { const d = f.atk.data; if (d.grabbed && d.grabbed.grabbedBy === f) Combat.release(d.grabbed, f.facing * 3, -5); },
      end(f, g) { const d = f.atk.data; if (d.grabbed && d.grabbed.grabbedBy === f) Combat.release(d.grabbed, f.facing * 3, -5); },
      pose: (f, t) => {
        const d = f.atk.data;
        const base = { lean: 10, hy: 10, ffx: 24, bfx: -22, ba1: -30, ba2: 0, fa1: d.aim, fa2: d.aim, mechExt: d.ext, mechScale: d.scale || 1, clawOpen: d.grabbed ? 0.05 : 0.9 };
        if (d.phase === 'aim') return pose(Object.assign(base, { fa1: d.aim - 40 + Math.sin(t) * 3, fa2: d.aim - 60, mechExt: 0, lean: 0, clawOpen: 1 }));
        return pose(base);
      }
    }
  },
  victoryPose: t => pose({ fa1: 175, fa2: 185, ba1: 60, ba2: -20, hy: Math.abs(Math.sin(t * 0.15)) * -6, clawOpen: 0.5 + Math.sin(t * 0.2) * 0.5, mechScale: 1.3 })
});

// Butt Slam touchdown on the fighting ground: big radius, damage falls off from the centre
function buttSlamLand(f, g) {
  const d = f.atk.data;
  d.phase = 'land'; d.landed = true; d.landT = f.atk.t; f.vx = 0;
  const R = 170;
  groundSlam(f, g, f.x, R, (k, dir) => ({ dmg: Math.round(lerp(15, 8, k)), kind: 'launch', kb: [12, 11], stun: 30, power: 10, color: '#ffd23f', sfx: 'buttSlam', dir, blockable: false }), 150); // same shockwave height as the original slam
  SFX.play('buttSlam'); FX.shake(22); FX.crack(f.x, f.y, 1.6); FX.ring(f.x, f.y, '#ffd23f', R + 30, 24, 10); FX.dust(f.x, f.y, 30, 3);
  for (let i = 0; i < 12; i++) FX.p({ x: f.x + rand(-60, 60), y: f.y, vx: rand(-7, 7), vy: rand(-10, -3), g: 0.5, life: 40, size: rand(5, 9), color: '#7a5434', type: 'shard', vr: 0.3, floor: true });
}

// ---------------- 2. OMELETTE MAN ----------------
defChar({
  id: 'omelette', jumpSquat: 4, name: 'Omelette Man', role: 'Area Control / Heavy', color: '#ffd23f', skin: '#e3b089',
  walk: 4.2, run: 6.8, jump: 14.6, jumps: 2, weight: 0.85, scale: 1.05, bw: 34, belly: 0.14, headR: 26,
  blurb: 'The calmest kid in class and the hungriest. Fills the arena with flying omelettes and a very rude tornado.',
  stats: { power: 4, speed: 2, range: 4, control: 4, combo: 2 },
  combos: ['Punch → Punch → Belly Bump → Omelette Shots', 'Poop Tornado → Omelette Shots', 'Omelette Shots → Poop Tornado (trap them inside)'],
  punchCancels: ['s1', 's2'],
  punch: [
    mkPunch({ arm: 'f', startup: 6, active: 3, recovery: 10, dmg: 3.6, box: { x: 6, y: -122, w: 64, h: 44 }, color: '#ffd23f' }),
    mkPunch({ arm: 'b', startup: 6, active: 3, recovery: 11, dmg: 3.6, box: { x: 6, y: -122, w: 64, h: 44 }, color: '#ffd23f' }),
    mkPunch({ type: 'belly', startup: 9, active: 5, recovery: 16, dmg: 5.5, kb: [9, 3], stun: 20, box: { x: 0, y: -115, w: 70, h: 75 }, color: '#ffd23f', lunge: 6 })
  ],
  airPunch: mkAirPunch({ color: '#ffd23f', dmg: 5, box: { x: -10, y: -90, w: 70, h: 80 } }),
  moves: {
    s1: {
      name: 'Omelette Shots', desc: 'Throws three omelettes in quick succession. Each one is a separate projectile with its own hitbox — jump or dodge between them.',
      cd: 7, startup: 10, active: 20, recovery: 16, sfx: 'egg', cancels: ['s2'],
      ai: { min: 180, max: 700, dy: 120 },
      tick(f, g, t) {
        if (t === 10 || t === 20 || t === 30) {
          const e = f.nearestEnemy(g);
          const x = f.x + f.facing * 38, y = f.y - f.height * 0.62;
          const vy = e ? clamp((e.cy - y) / 45, -3, 3) - 1.2 : -1.2;
          g.entities.push(new OmeletteShot(f, x, y, f.facing * 11.5, vy)); SFX.play('egg');
        }
      },
      pose: (f, t) => { const k = ((t - 4) % 10 + 10) % 10; return pose({ fa1: k < 5 ? 30 : 105, fa2: k < 5 ? 160 : 100, lean: k < 5 ? -4 : 12, ffx: 22, bfx: -20 }); }
    },
    s2: {
      name: 'Poop Tornado', desc: 'Spins up a cartoon poop tornado that drifts forward, hitting repeatedly and pushing enemies out of its area.',
      cd: 9, startup: 12, active: 6, recovery: 16, sfx: 'fart', cancels: ['s1', 's3'],
      ai: { min: 0, max: 240 },
      tick(f, g, t) { if (t === 12) { g.entities.push(new PoopTornado(f, clamp(f.x + f.facing * 70, WORLD.wallL + 50, WORLD.wallR - 50), f.groundBelow(), f.facing)); FX.dust(f.x + f.facing * 70, f.y, 14, 1.5); } },
      pose: (f, t) => pose({ fa1: 100 + Math.sin(t * 0.8) * 30, fa2: 100, ba1: 100 - Math.sin(t * 0.8) * 30, ba2: 100, lean: Math.sin(t * 0.6) * 10, hy: 10 })
    },
    s3: {
      name: 'Earth-Shattering Butt Slam', desc: 'Leaps high, shows a red landing marker, then drops butt-first. Huge area damage and knockback. Unblockable — but the marker gives everyone time to get out.',
      cd: 12, startup: 10, active: 40, recovery: 32, custom: true, sfx: 'bigJump',
      ai: { min: 140, max: 520 },
      begin(f, g) {
        const T = targetOrFront(f, g, 650, 320); f.atk.data = { tx: clamp(T.x, WORLD.wallL + 60, WORLD.wallR - 60), gy: T.gy, phase: 'crouch' };
        g.entities.push(new LandingMarker(f, f.atk));
      },
      tick(f, g, t) {
        const d = f.atk.data;
        if (d.phase === 'crouch' && t >= 10) { d.phase = 'rise'; f.vy = -24; f.grounded = false; f.vx = (d.tx - f.x) / 30; FX.dust(f.x, f.y, 14, 2); }
        else if (d.phase === 'rise' && f.vy >= 0) { d.phase = 'hang'; d.ht = 0; }
        else if (d.phase === 'hang') { f.vy = -GRAVITY; f.vx = 0; f.x = lerp(f.x, d.tx, 0.3); if (++d.ht >= 12) { d.phase = 'drop'; f.vy = 30; FX.ring(f.x, f.y - 60, '#fff', 60, 10, 4); } }
        else if (d.phase === 'drop') { f.vy = 30; f.vx = 0; if (t % 2 === 0) f.pushTrail(8); if (f.grounded) buttSlamLand(f, g); }
        else if (d.phase === 'land') { if (t - d.landT >= 32) f.atk.done = true; }
        if (t > 200) f.atk.done = true;
      },
      onLand(f, g, v) {
        const d = f.atk.data;
        if (d.phase === 'drop') buttSlamLand(f, g);
        else if (d.phase === 'rise' || d.phase === 'hang') { d.phase = 'land'; d.landT = f.atk.t; d.landed = true; }
      },
      pose: (f, t) => {
        const d = f.atk.data;
        if (d.phase === 'crouch') return pose({ hy: 26, lean: 18, ffx: 24, bfx: -24, fa1: -50, ba1: -60 });
        if (d.phase === 'rise') return pose({ ik: 0, fl1: 10, fl2: 0, bl1: -10, bl2: 0, fa1: 175, fa2: 180, ba1: 175, ba2: 180, hy: -4 });
        if (d.phase === 'hang' || d.phase === 'drop') return pose({ ik: 0, lean: -28, fl1: 95, fl2: 95, bl1: 88, bl2: 88, fa1: 170, fa2: 160, ba1: 160, ba2: 150, hy: 6 });
        return pose({ hy: 34, lean: -10, ffx: 34, bfx: -30, fa1: 120, fa2: 100, ba1: 110, ba2: 90 });
      }
    }
  },
  victoryPose: t => pose({ fa1: 60, fa2: -40, ba1: 60, ba2: -40, lean: -6 + Math.sin(t * 0.1) * 3, hy: 2 })
});

// ---------------- 3. THE CONDUCTOR ----------------
defChar({
  id: 'conductor', jumpSquat: 3, name: 'The Conductor', role: 'Control / Zoner', color: '#b388ff', skin: '#e6b78f',
  walk: 4.7, run: 7.6, jump: 15, jumps: 2, weight: 1.0, scale: 1.0, bw: 25, headR: 25,
  blurb: 'Leads the school band with a baton he treats like a rapier. Keeps opponents at the far end of the orchestra pit.',
  stats: { power: 3, speed: 3, range: 5, control: 5, combo: 3 },
  combos: ['Musical Circle → Conductor Stab', 'Conductor Stab → Flying Piano', 'Baton → Baton → Rising Swipe → Stab'],
  punchCancels: ['s2', 's1'],
  punch: [
    mkPunch({ type: 'baton', startup: 4, active: 3, recovery: 8, dmg: 2.5, reach: 62, box: { x: 10, y: -120, w: 88, h: 28 }, color: '#fff3b0' }),
    mkPunch({ type: 'baton', startup: 4, active: 3, recovery: 9, dmg: 2.5, reach: 66, box: { x: 10, y: -112, w: 92, h: 28 }, color: '#fff3b0' }),
    mkPunch({ type: 'batonUp', startup: 6, active: 4, recovery: 14, dmg: 4, kb: [2, 10], stun: 24, box: { x: 10, y: -175, w: 70, h: 90 }, color: '#b388ff' })
  ],
  airPunch: mkAirPunch({ color: '#b388ff', dmg: 3.5, box: { x: 10, y: -100, w: 80, h: 60 }, ext: { baton: 60 } }),
  moves: {
    s1: {
      name: 'Musical Circle', desc: 'Conducts a glowing musical circle under the opponent. Anyone inside moves slower and deals 20% less damage, until a second after they step out.',
      cd: 10, startup: 14, active: 4, recovery: 16, sfx: 'music', cancels: ['s2', 'punch'],
      ai: { min: 120, max: 620 },
      tick(f, g, t) {
        if (t === 14) {
          for (const en of g.entities) if (en instanceof MusicCircle && en.owner === f && en.t < en.life) en.life = en.t; // only one circle at a time
          const T = targetOrFront(f, g, 650, 300); g.entities.push(new MusicCircle(f, T.x, T.gy));
        }
      },
      pose: (f, t) => pose({ fa1: 140 + Math.sin(t * 0.5) * 30, fa2: 160 + Math.sin(t * 0.5 + 1) * 30, ba1: 110, ba2: 140, lean: -4, baton: 40 })
    },
    s2: {
      name: 'Conductor Stab', desc: 'The baton shoots out into a thin lance. Fast with good reach, but only hits in a straight line at chest height.',
      cd: 5, startup: 6, active: 6, recovery: 14, sfx: 'stab', cancels: ['s3', 's1', 'punch'],
      ai: { min: 70, max: 225, dy: 40 },
      hits: [{ from: 6, to: 12, box: { x: 20, y: -116, w: 212, h: 24 }, dmg: 7.5, kb: [7, 2], stun: 24, power: 5, color: '#fff3b0', sfx: 'stab' }],
      begin(f) { f.vx = f.facing * 5; },
      tick(f, g, t) { if (t === 6) { for (let i = 0; i < 6; i++) FX.p({ x: f.x + f.facing * (40 + i * 30), y: f.y - 104, vx: f.facing * 3, life: 10, size: 2, color: '#fff3b0', type: 'spark' }); } },
      pose: (f, t) => kf(t, [[0, {}], [5, { fa1: 40, fa2: 60, baton: 20, lean: -6, hy: 8 }], [6, { fa1: 90, fa2: 90, baton: 217, lean: 20, ffx: 36, bfx: -28, hy: 14 }], [12, { fa1: 90, fa2: 90, baton: 217, lean: 20, ffx: 36, bfx: -28, hy: 14 }], [17, { fa1: 90, fa2: 90, baton: 34, lean: 12, ffx: 30, bfx: -24, hy: 10 }], [26, {}]])
    },
    s3: {
      name: 'Flying Piano', desc: 'Summons a grand piano and hurls it in an arc. It explodes on contact, on the floor, or at its endpoint — big area damage. Unblockable: dodge or get out of the blast.',
      cd: 13, startup: 22, active: 2, recovery: 20, sfx: 'piano', cancels: [],
      ai: { min: 220, max: 720 },
      begin(f, g) { const p = new Piano(f, f.atk); f.atk.data.piano = p; g.entities.push(p); },
      tick(f, g, t) {
        if (t === 22) {
          const T = targetOrFront(f, g, 760, 600);
          let endX = T.x; const dist = (endX - f.x) * f.facing;
          if (dist < 160) endX = f.x + f.facing * 160;
          if (dist > 760) endX = f.x + f.facing * 760;
          f.atk.data.piano.launch(endX, T.e ? T.e.cy : T.gy - 60); SFX.play('swing');
        }
      },
      pose: (f, t) => kf(t, [[0, {}], [10, { fa1: 175, fa2: 185, ba1: 170, ba2: 185, lean: -10, hy: 4, baton: 40 }], [21, { fa1: 175, fa2: 185, ba1: 170, ba2: 185, lean: -14 }], [24, { fa1: 70, fa2: 70, ba1: 60, ba2: 50, lean: 22, ffx: 30, bfx: -24, hy: 10 }], [44, {}]])
    }
  },
  victoryPose: t => pose({ fa1: 140 + Math.sin(t * 0.25) * 35, fa2: 170 + Math.sin(t * 0.25 + 1) * 30, ba1: 70, ba2: 120, lean: -4, baton: 40 })
});

// ---------------- 4. TUFF GUY ----------------
defChar({
  id: 'tuff', jumpSquat: 3, name: 'Tuff Guy', role: 'Heavy / Power', color: '#ff6b3d', skin: '#d7a074', shoe: '#1a1a1a',
  walk: 4.8, run: 8.0, jump: 14.4, jumps: 1, weight: 0.8, scale: 1.08, bw: 32, headR: 26,
  blurb: 'Buzz cut, no small talk. Every swing is slow and telegraphed — and every one that lands changes the round.',
  stats: { power: 5, speed: 2, range: 2, control: 3, combo: 3 },
  combos: ['Neck Kick → Heavy Punch', 'Punch → Punch → Neck Kick → Heavy Punch', 'Punch → Punch → Neck Kick → Palm Smash'],
  punchCancels: ['s2', 's1'],
  punch: [
    mkPunch({ arm: 'f', startup: 6, active: 3, recovery: 11, dmg: 3.5, box: { x: 8, y: -128, w: 64, h: 40 }, color: '#ff6b3d' }),
    mkPunch({ arm: 'b', startup: 7, active: 3, recovery: 12, dmg: 4.5, box: { x: 8, y: -128, w: 68, h: 40 }, color: '#ff6b3d', lunge: 3 }),
    mkPunch({ arm: 'f', type: 'smash', startup: 10, active: 4, recovery: 18, dmg: 7, kb: [7, 2], stun: 28, box: { x: 6, y: -150, w: 72, h: 90 }, color: '#ff6b3d', lunge: 4 })
  ],
  airPunch: mkAirPunch({ color: '#ff6b3d', dmg: 5.5, kb: [5, 4] }),
  moves: {
    s1: {
      name: 'Heavy Punch', desc: 'Winds up a glowing fist (watch for the "!"), then lunges with a punch that always breaks a block. Shrugs off one hit late in the wind-up. Massive damage, easy to dodge if you see it coming.',
      cd: 7, startup: 28, active: 5, recovery: 24, sfx: 'charge', cancels: [], armor: [12, 28],
      ai: { min: 40, max: 150 },
      hits: [{ from: 28, to: 33, box: { x: 6, y: -140, w: 114, h: 66 }, dmg: 18, kind: 'launch', kb: [16, 7], stun: 30, power: 10, guardBreak: true, color: '#ff6b3d', sfx: 'heavy' }],
      tick(f, g, t) {
        if (t === 1) FX.label(f.x, f.textY(10), '!', '#ff3c3c', 40);
        if (t < 28 && t % 2 === 0 && f.handPos) FX.p({ x: f.handPos.x + rand(-40, 40), y: f.handPos.y + rand(-40, 40), vx: 0, vy: 0, life: 10, size: 3, color: '#ff6b3d', drag: 0.8 });
        if (t === 28) { f.vx = f.facing * 10; FX.ring(f.x + f.facing * 60, f.y - 110, '#ff6b3d', 60, 10, 5); }
      },
      pose: (f, t) => kf(t, [[0, {}], [10, { fa1: -70, fa2: -30, ba1: 60, ba2: 120, lean: -14, hy: 12, ffx: 26, bfx: -26, fist: 1.5 }], [27, { fa1: -80, fa2: -40, ba1: 70, ba2: 130, lean: -18, hy: 14, ffx: 26, bfx: -26, fist: 1.8 }], [29, { fa1: 92, fa2: 90, ba1: -40, ba2: -20, lean: 30, hy: 16, ffx: 42, bfx: -34, fist: 1.8 }], [38, { fa1: 92, fa2: 90, ba1: -40, ba2: -20, lean: 30, hy: 16, ffx: 42, bfx: -34, fist: 1.6 }], [57, {}]])
    },
    s2: {
      name: 'Neck Kick', desc: 'A fast high roundhouse aimed at neck height. Causes a short dizzy stun — cancel straight into Heavy Punch to land the classic combo.',
      cd: 4, startup: 7, active: 5, recovery: 14, sfx: 'swing', cancels: ['s1', 's3', 'punch'],
      ai: { min: 30, max: 135, dy: 30 },
      hits: [{ from: 7, to: 12, box: { x: 10, y: -160, w: 106, h: 46 }, dmg: 8, kind: 'stun', stun: 32, kb: [3, 0], power: 6, color: '#ffd166', sfx: 'kick' }],
      pose: (f, t) => kf(t, [[0, {}], [5, { ffx: 20, ffy: 40, lean: -10, hy: 2, fa1: 50, fa2: 150 }], [7, { ffx: 66, ffy: 118, bfx: -10, lean: -32, hy: -2, fa1: -20, fa2: 20, ba1: 60, ba2: 140 }], [13, { ffx: 66, ffy: 118, bfx: -10, lean: -32, hy: -2, fa1: -20, fa2: 20, ba1: 60, ba2: 140 }], [26, {}]])
    },
    s3: {
      name: 'Palm Smash', desc: 'Swings the arm all the way back, then delivers a colossal open-palm strike with a shockwave. Biggest knockback in the game, longest wind-up; armoured against light hits just before it lands. Unblockable — dodge it.',
      cd: 14, startup: 32, active: 6, recovery: 28, sfx: 'charge', cancels: [], armor: [16, 32],
      ai: { min: 30, max: 170 },
      hits: [{ from: 32, to: 38, box: { x: 0, y: -170, w: 155, h: 170 }, dmg: 20, kind: 'launch', kb: [22, 9], stun: 30, power: 10, color: '#ff9f1c', sfx: 'palm', blockable: false }],
      tick(f, g, t) {
        if (t === 32) {
          f.vx = f.facing * 6; FX.shake(14);
          const x = f.x + f.facing * 90, y = f.y - 95;
          FX.ring(x, y, '#ff9f1c', 140, 20, 10); FX.ring(x, y, '#fff', 80, 12, 6);
          for (let i = 0; i < 14; i++) FX.p({ x, y: y + rand(-70, 70), vx: f.facing * rand(10, 20), vy: rand(-1, 1), life: 14, size: 3, color: '#fff', type: 'spark' });
          FX.dust(f.x + f.facing * 60, f.y, 14, 2);
        }
        if (t > 8 && t < 32 && t % 3 === 0) FX.p({ x: f.x - f.facing * rand(30, 70), y: f.y - rand(60, 160), vx: f.facing * 2, vy: 0, life: 12, size: 2, color: '#ffcf99', type: 'spark' });
      },
      pose: (f, t) => kf(t, [[0, {}], [16, { fa1: -120, fa2: -100, ba1: 70, ba2: 120, lean: -18, hy: 10, ffx: 24, bfx: -28, fist: 1.6 }], [30, { fa1: -150, fa2: -130, ba1: 80, ba2: 130, lean: -22, hy: 12, ffx: 24, bfx: -28, fist: 2 }], [33, { fa1: 98, fa2: 110, ba1: -50, ba2: -30, lean: 32, hy: 18, ffx: 46, bfx: -36, fist: 2.3 }], [44, { fa1: 98, fa2: 110, ba1: -50, ba2: -30, lean: 32, hy: 18, ffx: 46, bfx: -36, fist: 2.1 }], [66, {}]])
    }
  },
  victoryPose: t => pose({ fa1: 95, fa2: 185 + Math.sin(t * 0.2) * 10, ba1: 95, ba2: 185 - Math.sin(t * 0.2) * 10, lean: 0, hy: 6, ffx: 24, bfx: -24, fist: 1.3 })
});

// ---------------- 5. VINTAGE KUNG ----------------
defChar({
  id: 'kung', jumpSquat: 3, name: 'Vintage Kung', role: 'Rushdown / Combo Fighter', color: '#4dff9a', skin: '#c88b62', shoe: '#5b3a1e',
  walk: 5.8, run: 9.6, jump: 16, jumps: 2, weight: 1.1, scale: 1.0, bw: 27, headR: 25,
  blurb: 'Learned martial arts from old kung-fu tapes. Fastest feet in school and a 4-hit punch string.',
  stats: { power: 3, speed: 5, range: 2, control: 2, combo: 5 },
  combos: ['Jab ×3 → Side Kick → Ground and Pound', 'Rapid Punches (mash) → Side Kick → Ground and Pound', 'Jab ×3 → Rising Knee (launcher)'],
  punchCancels: ['s2', 's3', 's1'],
  punch: [
    mkPunch({ arm: 'f', startup: 4, active: 2, recovery: 7, dmg: 2.8, box: { x: 8, y: -124, w: 60, h: 34 }, color: '#4dff9a' }),
    mkPunch({ arm: 'b', startup: 4, active: 2, recovery: 7, dmg: 2.8, box: { x: 8, y: -124, w: 62, h: 34 }, color: '#4dff9a' }),
    mkPunch({ arm: 'f', startup: 5, active: 3, recovery: 8, dmg: 3, box: { x: 8, y: -128, w: 66, h: 40 }, color: '#4dff9a', lunge: 3 }),
    mkPunch({ type: 'knee', startup: 6, active: 4, recovery: 14, dmg: 4, kb: [3, 9], stun: 24, box: { x: 6, y: -120, w: 56, h: 70 }, color: '#4dff9a', lunge: 4 })
  ],
  airPunch: mkAirPunch({ color: '#4dff9a', dmg: 4.5, box: { x: 6, y: -70, w: 70, h: 60 }, ext: { fl1: 80, fl2: 85, bl1: -20, bl2: -60, lean: -10, fa1: 120, fa2: 150 } }),
  moves: {
    s1: {
      name: 'Ground and Pound', desc: 'Dashes forward to grab, pins the opponent to the floor and lands three punches. Misses completely if they jump or dodge the rush.',
      cd: 9, startup: 6, active: 22, recovery: 22, custom: true, sfx: 'swing', ground: true,
      ai: { min: 50, max: 330, dy: 40 },
      begin(f) { f.atk.data = { phase: 'rush' }; },
      tick(f, g, t) {
        const d = f.atk.data;
        if (d.phase === 'rush') {
          if (t >= 6 && t < 28) {
            f.vx = f.facing * 13 * f.speedMul();
            if (t % 3 === 0) FX.dust(f.x, f.y, 1, 0.5);
            const box = f.box({ x: 0, y: -140, w: 54, h: 120 });
            if (Settings.hitboxes) g.debugBox(box);
            for (const e of f.enemies(g)) if (rectsOverlap(box, e.hurtbox()) && e.grounded === f.grounded) {
              if (Combat.grab(f, e, g)) {
                d.phase = 'pin'; d.pt = 0; d.tgt = e; f.vx = 0; f.atk.confirmed = true; e.inv = 0;
                e.setState('pinned'); e.facing = -f.facing; e.x = clamp(f.x + f.facing * 30, WORLD.wallL + 30, WORLD.wallR - 30); e.y = f.groundBelow(); e.grounded = true;
                FX.dust(e.x, e.y, 14, 1.6); SFX.play('land'); FX.shake(6);
                break;
              }
            }
          }
          if (t >= 28 && d.phase === 'rush') { d.phase = 'miss'; d.pt = 0; FX.label(f.x, f.textY(10), 'miss', '#ddd', 16); }
        } else if (d.phase === 'miss') { f.vx *= 0.8; if (++d.pt >= 22) f.atk.done = true; }
        else if (d.phase === 'pin') {
          d.pt++;
          const e = d.tgt;
          f.x = lerp(f.x, e.x + f.facing * 46, 0.3); f.vx = 0;
          if (!(e.state === 'pinned' && e.grabbedBy === f)) { d.phase = 'end'; d.pt = 0; }
          else if (d.pt === 14 || d.pt === 28 || d.pt === 44) {
            const last = d.pt === 44;
            d.arm = (d.arm || 0) + 1;
            const hx = e.x + f.facing * 70;
            Combat.hit(f, e, last ? { dmg: 6.5, kind: 'launch', kb: [7, 8], stun: 20, power: 7, color: '#4dff9a', blockable: false, sfx: 'punch_tuff' }
              : { dmg: 4.5, kind: 'hit', kb: [0, 0], stun: 30, power: 5, color: '#4dff9a', blockable: false, hitstop: 5 }, f.x, g, { hx, hy: e.y - 26 });
            if (!last && e.alive) { e.setState('pinned'); e.grabbedBy = f; e.vx = 0; e.vy = 0; e.y = f.groundBelow(); e.grounded = true; }
            FX.dust(hx, e.y, 5);
            if (last) { d.phase = 'end'; d.pt = 0; }
          }
        } else if (d.phase === 'end') { if (++d.pt >= 16) f.atk.done = true; }
      },
      cancel(f) { const d = f.atk.data; if (d.tgt && d.tgt.grabbedBy === f) Combat.release(d.tgt, f.facing * 2, -4); },
      end(f) { const d = f.atk.data; if (d.tgt && d.tgt.grabbedBy === f) Combat.release(d.tgt, f.facing * 2, -4); },
      pose: (f, t) => {
        const d = f.atk.data;
        if (d.phase === 'rush') return t < 6 ? pose({ hy: 18, lean: 20, fa1: -30, ba1: -40 }) : pose({ lean: 38, hy: 10, fa1: 95, fa2: 95, ba1: 85, ba2: 85, ffx: 30 * Math.sin(t * 0.8), ffy: Math.max(0, Math.cos(t * 0.8)) * 14, bfx: -30 * Math.sin(t * 0.8), bfy: Math.max(0, -Math.cos(t * 0.8)) * 14 });
        if (d.phase === 'pin') {
          const k = d.pt % 14, up = k < 9;
          const arm = (d.arm || 0) % 2 === 0;
          const hit = { fa1: up && arm ? 160 : 35, fa2: up && arm ? 120 : 30, ba1: up && !arm ? 160 : 35, ba2: up && !arm ? 120 : 30 };
          return pose(Object.assign({ hy: 40, lean: 40, ffx: 30, bfx: -26, ffy: 0 }, hit));
        }
        if (d.phase === 'miss') return pose({ lean: 30, hy: 16, fa1: 60, fa2: 40, ba1: 40, ba2: 20, ffx: 30, bfx: -14 });
        return pose({ hy: 20 });
      }
    },
    s2: {
      name: 'Side Kick', desc: 'A powerful side kick to the body that stuns and pushes the opponent back. Cancels into Ground and Pound or Rapid Punches.',
      cd: 4, startup: 8, active: 4, recovery: 12, sfx: 'swing', cancels: ['s1', 's3', 'punch'],
      ai: { min: 30, max: 125, dy: 40 },
      hits: [{ from: 8, to: 12, box: { x: 18, y: -112, w: 84, h: 46 }, dmg: 8, kind: 'stun', stun: 32, kb: [12, 0], power: 6, color: '#4dff9a', sfx: 'kick' }],
      begin(f) { f.vx = f.facing * 4; },
      pose: (f, t) => kf(t, [[0, {}], [6, { ffx: 10, ffy: 50, lean: -6, hy: 4 }], [8, { ffx: 82, ffy: 74, bfx: -14, lean: -30, hy: 2, fa1: -10, fa2: 30, ba1: 70, ba2: 150 }], [14, { ffx: 82, ffy: 74, bfx: -14, lean: -30, hy: 2, fa1: -10, fa2: 30, ba1: 70, ba2: 150 }], [24, {}]])
    },
    s3: {
      name: 'Rapid Punches', desc: 'For 1.5 seconds, every press (or hold) of Punch fires a fast jab with its own hitbox. You steer and turn while punching. Breakout-dodge escapes it.',
      cd: 10, startup: 4, active: 90, recovery: 14, custom: true, sfx: 'rapid', cancels: ['s2'], cancelFrom: 10,
      ai: { min: 20, max: 110, dy: 50 },
      begin(f) { f.atk.data = { next: 0, n: 0, arm: 0 }; },
      tick(f, g, t) {
        const d = f.atk.data, c = f.ctrl;
        if (t < 94) {
          f.vx = c.mx * 3.6; if (c.mx) f.facing = sign(c.mx);
          if (d.next > 0) d.next--;
          if (t >= 4 && d.next <= 0 && (c.held.punch || c.buffered('punch') || f.isBot)) {
            c.consume('punch');
            d.next = 5; d.n++; d.arm ^= 1; d.lastT = t;
            SFX.play('rapid');
            const box = f.box({ x: 8, y: -134 + (d.n % 3) * 10, w: 78, h: 46 });
            if (Settings.hitboxes) g.debugBox(box);
            for (const e of f.enemies(g)) if (rectsOverlap(box, e.hurtbox())) {
              const r = Combat.hit(f, e, { cat: 'multi', dmg: 1.7, kind: 'hit', kb: [2.4, 0], stun: 12, power: 1.5, color: '#4dff9a', sfx: 'punch_kung', hitstop: 1 }, f.x, g);
              if (r === 'hit') f.atk.confirmed = true;
            }
            FX.p({ x: f.x + f.facing * rand(50, 85), y: f.y - rand(100, 135), vx: f.facing * 3, life: 6, size: 9, color: 'rgba(77,255,154,.7)' });
          }
        } else if (t >= 94 + 14) f.atk.done = true;
      },
      pose: (f, t) => {
        const d = f.atk.data, since = t - (d.lastT || -99), ext = since < 3;
        if (t >= 94) return pose({});
        const A = d.arm ? { fa1: ext ? 92 : 60, fa2: ext ? 90 : 150, ba1: 50, ba2: 160 } : { ba1: ext ? 92 : 60, ba2: ext ? 90 : 150, fa1: 50, fa2: 160 };
        return pose(Object.assign({ lean: 18, hy: 10, ffx: 26, bfx: -22 }, A));
      }
    }
  },
  victoryPose: t => { const j = Math.abs(Math.sin(t * 0.12)); return pose({ fa1: 160 + j * 20, fa2: 180, ba1: 40, ba2: 150, hy: -j * 14, ffx: 14, bfx: -14 }); }
});

const CHAR_ORDER = ['minipi', 'omelette', 'conductor', 'tuff', 'kung'];
