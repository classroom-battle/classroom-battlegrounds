// ===== UPDATE 03: Grandfather, Smiley Boy, The Duck (+ Claude, the Duck's summoned companion) =====
// Built on the same systems as the original five: Entity projectiles, Combat.hit (block / dodge / armor /
// combo scaling all apply), punch strings, cooldowns and the pose animation system.

// ============ ENTITIES ============

// ---- Grandfather: three exam papers (ONET straight, TGAT lob, TPAT floor skimmer) ----
const PAPER_STYLE = { ONET: '#ff6b6b', TGAT: '#4dabff', TPAT: '#7dff9a' };
class ExamPaper extends Entity {
  constructor(owner, kind, x, y, vx, vy, grav) {
    super(owner); this.isProjectile = true; this.kind = kind; this.x = x; this.y = y; this.vx = vx; this.vy = vy; this.grav = grav; this.rot = 0; this.skim = 0;
  }
  update(g) {
    const px = this.x, py = this.y; this.t++;
    this.x += this.vx; this.y += this.vy; this.vy += this.grav; this.rot += 0.3 * sign(this.vx);
    if (this.kind === 'TPAT' && this.y >= WORLD.floor - 16) { this.y = WORLD.floor - 16; this.vy = 0; this.grav = 0; this.skim++; } // slides along the floor
    if (this.t % 5 === 0) FX.p({ x: this.x, y: this.y, vx: -this.vx * 0.1, vy: rand(-0.5, 0.5), life: 14, size: 2.5, color: PAPER_STYLE[this.kind] });
    const x1 = Math.min(px, this.x) - 16, y1 = Math.min(py, this.y) - 16;
    const box = this.rect(x1, y1, Math.abs(this.x - px) + 32, Math.abs(this.y - py) + 32);
    if (Settings.hitboxes) g.debugBox(box);
    const dir = sign(this.vx) || 1;
    for (const e of g.fighters) {
      if (e.team === this.team || !e.alive || Math.abs(e.x - this.x) > 120) continue;
      if (rectsOverlap(box, e.hurtbox())) {
        const r = Combat.hit(this.owner, e, { cat: 'ranged', dmg: 4.5, kb: [4, 2], stun: 18, power: 3, color: PAPER_STYLE[this.kind], sfx: 'paper', dir, hitstop: 2 }, this.x - dir * 12, g, { hx: this.x, hy: this.y });
        this.confirm(r);
        if (r !== 'miss') { if (r === 'hit') FX.label(e.cx, e.textY(18), this.kind + '!', PAPER_STYLE[this.kind], 18); this.burst(); return; }
      }
    }
    if (this.t > 60 || this.x < WORLD.wallL || this.x > WORLD.wallR || (this.kind !== 'TPAT' && this.y > WORLD.floor - 6) || this.skim > 34) this.burst();
  }
  burst() {
    this.dead = true;
    for (let i = 0; i < 5; i++) FX.p({ x: this.x, y: this.y, vx: rand(-3, 3), vy: rand(-4, -1), g: 0.18, life: 34, size: 6, color: i % 2 ? '#fffbe8' : PAPER_STYLE[this.kind], type: 'shard', vr: 0.3, floor: true });
  }
  draw(ctx) {
    ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot);
    ctx.fillStyle = '#fffdf3'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.fillRect(-13, -17, 26, 34); ctx.strokeRect(-13, -17, 26, 34);
    ctx.fillStyle = PAPER_STYLE[this.kind]; ctx.fillRect(-13, -17, 26, 9);
    ctx.fillStyle = INK; ctx.font = '900 8px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(this.kind, 0, -10);
    ctx.strokeStyle = '#9aa3b5'; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 0; i < 4; i++) { ctx.moveTo(-9, -3 + i * 5); ctx.lineTo(9, -3 + i * 5); } ctx.stroke();
    ctx.fillStyle = '#ff3b3b'; ctx.font = '900 10px sans-serif'; ctx.fillText('0', 6, 14); // a funny big red zero score
    ctx.restore();
  }
}

// ---- Grandfather: fart grenade + lingering green gas ----
class FartGrenade extends Entity {
  constructor(owner, x, y, vx, vy, grav) { super(owner); this.isProjectile = true; this.x = x; this.y = y; this.vx = vx; this.vy = vy; this.grav = grav; this.rot = 0; }
  update(g) {
    const px = this.x, py = this.y; this.t++;
    this.x += this.vx; this.y += this.vy; this.vy += this.grav; this.rot += 0.2 * sign(this.vx);
    if (this.t % 3 === 0) FX.p({ x: this.x, y: this.y, vx: rand(-0.5, 0.5), vy: -0.5, life: 22, size: rand(6, 9), color: 'rgba(150,220,90,', type: 'puff' });
    const box = this.rect(Math.min(px, this.x) - 14, Math.min(py, this.y) - 14, Math.abs(this.x - px) + 28, Math.abs(this.y - py) + 28);
    if (Settings.hitboxes) g.debugBox(box);
    for (const e of g.fighters) if (e.team !== this.team && e.alive && Math.abs(e.x - this.x) < 110 && rectsOverlap(box, e.hurtbox())) { this.explode(g); return; }
    if (this.y >= WORLD.floor - 8) { this.y = WORLD.floor - 8; this.explode(g); return; }
    if (this.x < WORLD.wallL + 10 || this.x > WORLD.wallR - 10 || this.t > 120) this.explode(g);
  }
  explode(g) {
    this.dead = true;
    const R = 135, x = this.x, y = this.y;
    for (const e of this.owner.enemies(g)) {
      if (!e.alive) continue;
      const dx = e.x - x, half = e.ch.hurtW / 2;
      if (Math.abs(dx) - half > R || Math.abs(e.cy - y) > 150) continue;
      const k = clamp(Math.abs(dx) / R, 0, 1), dir = Math.abs(dx) < 1 ? this.owner.facing : sign(dx);
      const r = Combat.hit(this.owner, e, { cat: 'ranged', dmg: Math.round(lerp(10, 5, k)), kind: 'launch', kb: [6, 7], stun: 22, power: 6, color: '#9be15d', sfx: 'fart', dir, blockable: false }, x, g, { hx: e.x - dir * half, hy: e.cy });
      this.confirm(r); if (r === 'hit') FX.label(e.cx, e.textY(18), 'STINKY!', '#9be15d', 20);
    }
    SFX.play('fart'); SFX.play('explosion'); FX.shake(8);
    FX.ring(x, y, '#9be15d', R, 20, 8); FX.label(x, y - 70, 'PFFFT!', '#b6ff6b', 30);
    for (let i = 0; i < 18; i++) FX.p({ x: x + rand(-30, 30), y: y - rand(0, 40), vx: rand(-5, 5), vy: rand(-5, 0), life: rand(30, 50), size: rand(14, 24), color: 'rgba(140,210,80,', type: 'puff', drag: 0.92 });
    g.entities.push(new GasCloud(this.owner, x, Math.min(y, WORLD.floor - 20)));
  }
  draw(ctx) {
    ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot);
    ctx.fillStyle = '#5b8f3a'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(0, 2, 13, 15, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-12, 2); ctx.lineTo(12, 2); ctx.moveTo(0, -12); ctx.lineTo(0, 16); ctx.stroke();
    ctx.fillStyle = '#c9c9c9'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.fillRect(-6, -18, 12, 6); ctx.strokeRect(-6, -18, 12, 6);
    ctx.beginPath(); ctx.arc(9, -17, 5, 0, 7); ctx.stroke(); // pin ring
    ctx.fillStyle = '#fff'; ctx.font = '900 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💨', 0, 7);
    ctx.restore();
  }
}
class GasCloud extends Entity {
  constructor(owner, x, y) { super(owner); this.x = x; this.y = y; this.life = 100; this.layer = 'front'; }
  update() { this.t++; if (this.t % 8 === 0) FX.p({ x: this.x + rand(-100, 100), y: this.y - rand(0, 70), vx: rand(-0.4, 0.4), vy: -rand(0.2, 0.8), life: 40, size: rand(16, 26), color: 'rgba(150,220,90,', type: 'puff', drag: 0.99 }); if (this.t >= this.life) this.dead = true; }
  draw(ctx) {
    const a = clamp(Math.min(this.t / 10, (this.life - this.t) / 30), 0, 1) * 0.38;
    ctx.fillStyle = `rgba(140,210,80,${a})`;
    for (let i = 0; i < 5; i++) { const ox = Math.sin(this.t * 0.03 + i * 1.7) * 18; ctx.beginPath(); ctx.ellipse(this.x - 100 + i * 50 + ox, this.y - 25 - (i % 2) * 20, 52, 34, 0, 0, 7); ctx.fill(); }
  }
}

// ---- Smiley Boy: volleyball ----
class Volleyball extends Entity {
  constructor(owner, x, y, vx, vy) { super(owner); this.isProjectile = true; this.x = x; this.y = y; this.vx = vx; this.vy = vy; this.rot = 0; this.bounces = 0; this.spent = 0; }
  update(g) {
    const px = this.x, py = this.y; this.t++;
    this.x += this.vx; this.y += this.vy; this.vy += 0.22; this.rot += this.vx * 0.04;
    if (this.y >= WORLD.floor - 16) { this.y = WORLD.floor - 16; this.vy *= -0.55; this.vx *= 0.75; this.bounces++; this.spent = 1; FX.dust(this.x, WORLD.floor, 5); if (this.bounces === 1) SFX.play('volley'); }
    if (!this.spent) {
      const box = this.rect(Math.min(px, this.x) - 18, Math.min(py, this.y) - 18, Math.abs(this.x - px) + 36, Math.abs(this.y - py) + 36);
      if (Settings.hitboxes) g.debugBox(box);
      const dir = sign(this.vx) || 1;
      for (const e of g.fighters) {
        if (e.team === this.team || !e.alive || Math.abs(e.x - this.x) > 130) continue;
        if (rectsOverlap(box, e.hurtbox())) {
          const r = Combat.hit(this.owner, e, { cat: 'ranged', dmg: 10, kind: 'launch', kb: [8, 6], stun: 24, power: 6, color: '#ffd23f', sfx: 'volley', dir }, this.x - dir * 14, g, { hx: this.x, hy: this.y });
          this.confirm(r);
          if (r !== 'miss') { this.spent = 1; this.vx = -this.vx * 0.3; this.vy = -6; FX.ring(this.x, this.y, '#ffd23f', 60, 12, 5); if (r === 'hit') FX.label(e.cx, e.textY(18), 'SPIKE!', '#ffd23f', 22); break; }
        }
      }
    }
    if (this.bounces >= 3 || this.t > 110 || this.x < WORLD.wallL - 40 || this.x > WORLD.wallR + 40) { this.dead = true; FX.sparks(this.x, this.y, '#ffe9a0', 6, 4); }
  }
  draw(ctx) {
    const a = this.spent ? clamp((110 - this.t) / 20, 0.3, 1) : 1;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(this.x, this.y); ctx.rotate(this.rot);
    ctx.fillStyle = '#fff8e1'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 16, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 16, -0.5, 1.3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4dabff'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 16, 2.6, 4.2); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, 16, 0, 7); ctx.moveTo(-16, 0); ctx.quadraticCurveTo(0, -10, 16, 0); ctx.moveTo(0, -16); ctx.quadraticCurveTo(10, 0, 0, 16); ctx.stroke();
    ctx.restore();
  }
}
// ---- Smiley Boy: rolling-ball aura (purely visual, follows the roller) ----
class RollAura extends Entity {
  constructor(owner, atk) { super(owner); this.atk = atk; this.x = owner.x; this.y = owner.y; this.vx = 0; this.spin = 0; this.ball = 0; this.sc = owner.ch.scale; this.r = 44 * this.sc; }
  update() {
    const o = this.owner; this.t++;
    if (o.atk !== this.atk || !o.alive) { this.dead = true; return; }
    this.x = o.x; this.y = o.y; this.vx = o.vx; this.spin = this.atk.data.spin || 0; this.ball = this.atk.data.ball || 0;
    if (this.t % 4 === 0 && o.grounded) FX.dust(o.x - o.vx * 2, o.y, 2, 0.6);
  }
  draw(ctx) {
    const R = this.r, cy = this.y - R;
    ctx.save(); ctx.translate(this.x, cy);
    if (this.ball) { // Smiley Boy curled up into a ball: school shirt, shorts band, knees, and his grinning face spinning round
      ctx.save(); ctx.rotate(this.spin * D2R);
      ctx.fillStyle = UNIFORM.shirt; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = UNIFORM.shorts; ctx.beginPath(); ctx.arc(0, 0, R - 1.5, 0.4, 1.9); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f0c49a'; for (const a of [1.0, 1.45]) { ctx.beginPath(); ctx.arc(Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62, R * 0.2, 0, 7); ctx.fill(); ctx.stroke(); } // knees
      ctx.fillStyle = UNIFORM.shoe; ctx.beginPath(); ctx.ellipse(Math.cos(2.3) * R * 0.7, Math.sin(2.3) * R * 0.7, R * 0.2, R * 0.12, 2.3, 0, 7); ctx.fill();
      ctx.translate(Math.cos(-0.9) * R * 0.36, Math.sin(-0.9) * R * 0.36); drawHead(ctx, 'smiley', R * 0.5, 'happy');
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(255,126,182,.6)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, R + 6, 0, 7); ctx.stroke();
    ctx.rotate(this.spin * D2R); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, R + 6, i * 2.1, i * 2.1 + 0.9); ctx.stroke(); }
    ctx.restore();
  }
}

// ---- The Duck: family parade — mother + 4 ducklings in a fixed line ----
const PARADE_GAP = 34;
class DuckParade extends Entity {
  constructor(owner, x, dir) { super(owner); this.isProjectile = true; this.x = x; this.y = WORLD.floor; this.dir = dir; this.vx = 0; this.mask = 31; this.travel = 0; this.hitIds = ''; }
  duckX(i) { return this.x - this.dir * (i === 0 ? 0 : 26 + i * PARADE_GAP); }
  update(g) {
    this.t++;
    if (this.t < 10) { if (this.t === 1) FX.ring(this.x, this.y - 20, '#ffe066', 50, 14, 4); return; } // ducks pop out
    const spd = Math.min(5.6, 2 + this.t * 0.12);
    this.vx = this.dir * spd; this.x += this.vx; this.travel += spd;
    if (this.t % 18 === 0) SFX.play('quack');
    for (let i = 0; i < 5; i++) {
      if (!(this.mask & (1 << i))) continue;
      const big = i === 0, dx = this.duckX(i), w = big ? 52 : 28, h = big ? 50 : 26;
      const box = this.rect(dx - w / 2, this.y - h, w, h);
      if (Settings.hitboxes) g.debugBox(box);
      for (const e of g.fighters) {
        if (e.team === this.team || !e.alive || Math.abs(e.x - dx) > 90) continue;
        if (!rectsOverlap(box, e.hurtbox())) continue;
        const key = i + ':' + e.id + ';'; if (this.hitIds.indexOf(key) >= 0) continue;
        const r = Combat.hit(this.owner, e, big
          ? { cat: 'ranged', dmg: 6.5, kind: 'launch', kb: [8, 5], stun: 22, power: 6, color: '#ffe066', sfx: 'quack', dir: this.dir }
          : { cat: 'multi', dmg: 1.8, kind: 'hit', kb: [2.5, 1], stun: 12, power: 2, color: '#fff6c8', sfx: 'quack', dir: this.dir, hitstop: 2 }, dx - this.dir * 10, g, { hx: dx, hy: this.y - h * 0.6 });
        this.confirm(r);
        if (r !== 'miss') {
          this.hitIds += key; this.mask &= ~(1 << i);
          for (let k = 0; k < (big ? 8 : 4); k++) FX.p({ x: dx, y: this.y - h / 2, vx: rand(-3, 3), vy: -rand(1, 5), g: 0.08, life: 40, size: big ? 7 : 5, color: k % 2 ? '#fff6c8' : '#ffe066', type: 'shard', vr: 0.15 });
          if (big && r === 'hit') FX.label(e.cx, e.textY(18), 'MAMA DUCK!', '#ffe066', 20);
          break;
        }
      }
    }
    const lead = this.duckX(0);
    if (!this.mask || this.travel > 980 || this.t > 230 || lead < WORLD.wallL - 20 || lead > WORLD.wallR + 20) {
      this.dead = true;
      for (let i = 0; i < 5; i++) if (this.mask & (1 << i)) FX.p({ x: this.duckX(i), y: this.y - 14, vx: 0, vy: -1, life: 26, size: 14, color: 'rgba(255,240,180,', type: 'puff' });
    }
  }
  draw(ctx) {
    const pop = Math.min(1, this.t / 10);
    for (let i = 4; i >= 0; i--) {
      if (!(this.mask & (1 << i))) continue;
      const big = i === 0, s = (big ? 1.5 : 0.85) * pop, x = this.duckX(i), bob = Math.abs(Math.sin(this.t * 0.45 + i * 0.9)) * 4;
      ctx.save(); ctx.translate(x, this.y - bob); ctx.scale(this.dir * s, s); ctx.rotate(Math.sin(this.t * 0.45 + i) * 0.08);
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, bob / s, 16, 4, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
      ctx.fillStyle = '#ff9f1c'; const st = Math.sin(this.t * 0.45 + i * 0.9) * 4; // waddling feet
      ctx.beginPath(); ctx.ellipse(-4 + st, -1, 6, 2.5, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(5 - st, -1, 6, 2.5, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = big ? '#fffaf0' : '#ffe066';
      ctx.beginPath(); ctx.ellipse(0, -14, 16, 12, 0, 0, 7); ctx.fill(); ctx.stroke(); // body
      ctx.beginPath(); ctx.moveTo(-14, -18); ctx.lineTo(-22, -24); ctx.lineTo(-12, -12); ctx.fill(); // tail
      ctx.beginPath(); ctx.arc(10, -30, 9, 0, 7); ctx.fill(); ctx.stroke(); // head
      ctx.fillStyle = '#ff9f1c'; ctx.beginPath(); ctx.moveTo(17, -31); ctx.lineTo(27, -28); ctx.lineTo(17, -25); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(12, -32, 1.8, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(-1, -14, 7, 0.4, 2.4); ctx.stroke(); // wing
      if (big) { ctx.fillStyle = '#ff7eb6'; ctx.beginPath(); ctx.moveTo(4, -38); ctx.lineTo(10, -42); ctx.lineTo(9, -36); ctx.lineTo(15, -40); ctx.lineTo(13, -34); ctx.closePath(); ctx.fill(); } // mama's bow
      ctx.restore();
    }
  }
}

// ---- The Duck: 100 kg backpack ----
class Backpack extends Entity {
  constructor(owner, x, y, vx, vy) { super(owner); this.isProjectile = true; this.x = x; this.y = y; this.vx = vx; this.vy = vy; this.rot = 0; this.landed = 0; this.spent = 0; this.lt = 0; }
  update(g) {
    const px = this.x, py = this.y; this.t++;
    if (!this.landed) {
      this.x += this.vx; this.y += this.vy; this.vy += 0.6; this.rot += 0.08 * sign(this.vx);
      if (!this.spent) {
        const box = this.rect(Math.min(px, this.x) - 26, Math.min(py, this.y) - 26, Math.abs(this.x - px) + 52, Math.abs(this.y - py) + 52);
        if (Settings.hitboxes) g.debugBox(box);
        const dir = sign(this.vx) || 1;
        for (const e of g.fighters) {
          if (e.team === this.team || !e.alive || Math.abs(e.x - this.x) > 140) continue;
          if (rectsOverlap(box, e.hurtbox())) {
            const r = Combat.hit(this.owner, e, { cat: 'heavy', dmg: 10.5, kind: 'launch', kb: [13, 8], stun: 28, power: 9, hitstop: 9, color: '#8b5cf6', sfx: 'thud', dir, blockable: false }, this.x - dir * 20, g, { hx: this.x, hy: this.y });
            this.confirm(r);
            if (r !== 'miss') { this.spent = 1; this.vx = -dir * 2; this.vy = -5; FX.shake(10); FX.ring(this.x, this.y, '#c4b5fd', 90, 16, 7); if (r === 'hit') FX.label(e.cx, e.textY(18), '100 KG!', '#c4b5fd', 26); break; }
          }
        }
      }
      if (this.y >= WORLD.floor - 22) {
        this.y = WORLD.floor - 22; this.landed = 1; this.rot = 0; this.spent = 1;
        SFX.play('thud'); FX.shake(6); FX.dust(this.x, WORLD.floor, 14, 1.6); FX.crack(this.x, WORLD.floor, 0.6);
      }
      if (this.x < WORLD.wallL + 20 || this.x > WORLD.wallR - 20) { this.vx = -this.vx * 0.3; this.x = clamp(this.x, WORLD.wallL + 20, WORLD.wallR - 20); }
    } else {
      this.vx *= 0.75; this.x += this.vx; this.lt++;
      if (this.lt > 45) this.dead = true;
    }
  }
  draw(ctx) {
    const a = this.landed ? clamp((45 - this.lt) / 15, 0, 1) : 1;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(this.x, this.y); ctx.rotate(this.rot);
    ctx.fillStyle = '#6d4bd1'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-24, -24, 48, 48, 12) : ctx.rect(-24, -24, 48, 48); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8b6cf0'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-16, 2, 32, 18, 6) : ctx.rect(-16, 2, 32, 18); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -26, 9, Math.PI, 0); ctx.stroke(); // handle
    ctx.fillStyle = '#ffe066'; ctx.font = '900 13px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('100KG', 0, -6);
    ctx.restore();
  }
}

// ============ CLAUDE: AI-controlled companion (an in-game character, no external service) ============
class ClaudeBrain {
  // Claude follows The Duck and stays out of fights — until something damages Claude. Then Claude
  // turns on that attacker and punches back right away (basic punches only), for a short while.
  constructor(f, owner) { this.f = f; this.owner = owner; this.c = f.ctrl; this.tgt = null; this.angryT = 0; this.punchCd = 0; this.lastHp = f.hp; this.owed = 0; this.stuckT = 0; this.lastX = f.x; }
  tap(a) { this.c.release(a); this.c.press(a); }
  update(g) {
    const f = this.f, o = this.owner, c = this.c;
    for (const a of ['jump', 'punch']) if (c.held[a] && FRAME - (c.pressT[a] || 0) > 1) c.release(a);
    c.run = false; c.down = false;
    if (o.alive && f.alive) o.cd.s3 = Math.max(o.cd.s3, Math.round(o.ch.moves.s3.cd * 60)); // can't re-summon while Claude is out
    if (this.punchCd > 0) this.punchCd--;
    // took damage? -> retaliate against whoever hit Claude
    if (f.hp < this.lastHp - 0.01) {
      const att = f.lastAttacker;
      if (att && att.alive && att.team !== f.team) { this.tgt = att; this.angryT = 120; this.owed = 1; this.punchCd = 0; FX.label(f.x, f.textY(10), '!', '#ffb08a', 22); }
      if (f.state === 'hitstun' && f.hitstun > 5) f.hitstun = 5; // shrugs off light hits fast so the counter comes right away
    }
    this.lastHp = f.hp;
    if (!f.alive || !o.alive || g.phase !== 'fight') { c.mx = 0; return; }
    if (this.tgt && (!this.tgt.alive || --this.angryT <= 0)) { this.tgt = null; this.owed = 0; }
    if (f.state === 'attack' || !f.canAct()) { c.mx = 0; return; }
    if (this.tgt) {
      const dx = this.tgt.x - f.x;
      if (Math.abs(dx) > 70) { c.mx = sign(dx); c.run = true; }
      else {
        c.mx = 0; f.facing = sign(dx) || f.facing;
        if ((this.owed || this.punchCd <= 0) && Math.abs(this.tgt.y - f.y) < 80) { this.tap('punch'); this.owed = 0; this.punchCd = 45; }
      }
    } else {
      const home = clamp(o.x - o.facing * 85, WORLD.wallL + 30, WORLD.wallR - 30), dx = home - f.x;
      if (Math.abs(dx) > 34) { c.mx = sign(dx); c.run = Math.abs(dx) > 240; } else c.mx = 0;
      if (o.y < f.y - 120 && f.grounded && Math.random() < 0.05) this.tap('jump');
    }
    // never stuck: if trying to move but not moving, hop
    if (c.mx && Math.abs(f.x - this.lastX) < 0.3) { if (++this.stuckT > 40 && f.grounded) { this.tap('jump'); this.stuckT = 0; } } else this.stuckT = 0;
    this.lastX = f.x;
  }
}

// ============ CHARACTER DEFINITIONS ============
const THROW_POSE = (t, at) => kf(t, [[0, {}], [at - 4, { fa1: 200, fa2: 230, lean: -10, hy: 6, ba1: -30 }], [at, { fa1: 80, fa2: 70, lean: 16, ffx: 26, bfx: -16 }], [at + 8, { fa1: 80, fa2: 70, lean: 16, ffx: 26, bfx: -16 }], [at + 22, {}]]);

// ---------------- 6. GRANDFATHER ----------------
defChar({
  id: 'gramps', jumpSquat: 3, name: 'Grandfather', role: 'Control / Debuff / Trickster', color: '#9be15d', skin: '#d9a27a', jacket: '#1d2028',
  walk: 5.0, run: 8.6, jump: 15.4, jumps: 2, weight: 1.05, scale: 0.98, bw: 26, headR: 25,
  blurb: 'The coolest old soul in class: aviators, a black jacket and an endless supply of exam papers. Wears his opponents down rather than out.',
  stats: { power: 2, speed: 4, range: 4, control: 5, combo: 3 },
  combos: ['Punch → Punch → Sweaty Hand Wipe', 'Sweaty Hand Wipe → Punch → Fart Grenade', 'Examination Storm from range → Fart Grenade on the landing spot'],
  punchCancels: ['s2', 's1', 's3'],
  punch: [
    mkPunch({ arm: 'f', startup: 4, active: 3, recovery: 9, dmg: 3, box: { x: 8, y: -122, w: 60, h: 34 }, color: '#9be15d' }),
    mkPunch({ arm: 'b', startup: 5, active: 3, recovery: 10, dmg: 3.4, box: { x: 8, y: -124, w: 64, h: 36 }, color: '#9be15d' }),
    mkPunch({ arm: 'f', type: 'smash', startup: 6, active: 3, recovery: 14, dmg: 4.6, kb: [6, 3], stun: 22, box: { x: 6, y: -126, w: 68, h: 44 }, color: '#9be15d' })
  ],
  airPunch: mkAirPunch({ color: '#9be15d', dmg: 4 }),
  moves: {
    s1: {
      name: 'Examination Storm', desc: 'Throws three exam papers on three different paths: ONET flies straight, TGAT lobs high, TPAT drops and skims the floor. Each paper hits on its own — jump, block or dodge between them.',
      cd: 7, startup: 13, active: 0, recovery: 16, sfx: 'paper', cancels: ['punch'],
      ai: { min: 140, max: 640, dy: 120 },
      tick(f, g, t) {
        if (t !== 13) return;
        const d = f.facing, x = f.x + d * 30, y = f.y - 110 * f.ch.scale;
        g.entities.push(new ExamPaper(f, 'ONET', x, y, d * 13.5, 0, 0));
        g.entities.push(new ExamPaper(f, 'TGAT', x, y - 10, d * 8.5, -10, 0.42));
        g.entities.push(new ExamPaper(f, 'TPAT', x, y + 30, d * 10.5, 3, 0.3));
        SFX.play('paper'); FX.label(f.x, f.textY(10), 'EXAM TIME!', '#fffbe8', 20);
      },
      pose: (f, t) => THROW_POSE(t, 13)
    },
    s2: {
      name: 'Sweaty Hand Wipe', desc: 'Scoots forward and wipes a very sweaty hand on the opponent. Low damage, but a connected wipe makes them slow (and hit softer) for 2.5 seconds. Misses if they move away; blocking stops the debuff.',
      cd: 8, startup: 8, active: 18, recovery: 18, custom: true, sfx: 'sweat', cancels: ['punch', 's3'], cancelFrom: 10,
      ai: { min: 30, max: 230, dy: 50 },
      begin(f) { f.atk.data = { phase: 'rush' }; },
      tick(f, g, t) {
        const d = f.atk.data;
        if (d.phase === 'rush') {
          if (t >= 8 && t < 26) {
            f.vx = f.facing * 10.5 * f.speedMul();
            if (t % 4 === 0) FX.p({ x: f.x + f.facing * 40, y: f.y - 100, vx: rand(-1, 1), vy: rand(0, 2), g: 0.3, life: 18, size: 3, color: '#7fd3ff' });
            const box = f.box({ x: 8, y: -132, w: 60, h: 90 });
            if (Settings.hitboxes) g.debugBox(box);
            for (const e of f.enemies(g)) if (rectsOverlap(box, e.hurtbox())) {
              const r = Combat.hit(f, e, { dmg: 4, kind: 'hit', kb: [2, 0], stun: 24, power: 2, color: '#7fd3ff', sfx: 'sweat' }, f.x, g);
              if (r === 'hit') { f.atk.confirmed = true; e.slow = Math.max(e.slow, 150); e.sweat = 150; FX.label(e.cx, e.textY(18), 'SWEATY! SLOWED', '#7fd3ff', 20); for (let k = 0; k < 8; k++) FX.p({ x: e.x, y: e.cy, vx: rand(-3, 3), vy: -rand(1, 4), g: 0.3, life: 26, size: 3.5, color: '#9fe3ff' }); }
              if (r !== 'miss') { d.phase = 'end'; d.pt = 0; f.vx = 0; break; }
            }
          }
          if (t >= 26 && d.phase === 'rush') { d.phase = 'end'; d.pt = 0; FX.label(f.x, f.textY(10), 'miss', '#ddd', 16); }
        } else { f.vx *= 0.75; if (++d.pt >= 18) f.atk.done = true; }
      },
      pose: (f, t) => {
        const d = f.atk.data;
        if (t < 8) return pose({ hy: 10, lean: 6, fa1: 20, fa2: 120, ffx: 6 });
        if (d.phase === 'rush') return pose({ lean: 22, hy: 8, fa1: 100, fa2: 92, ba1: 30, ba2: 60, ffx: 26 * Math.sin(t * 0.9), bfx: -26 * Math.sin(t * 0.9), fist: 1.15 });
        return pose({ lean: 10, fa1: 110 - d.pt * 4, fa2: 100, ba1: 20, ba2: 60, ffx: 16, bfx: -12 });
      }
    },
    s3: {
      name: 'Fart Grenade', desc: 'Lobs a fart grenade at the opponent. It bursts on contact or where it lands, hitting everyone in a wide stink cloud (more damage near the centre). You can\'t block a smell — dodge or get out of the cloud.',
      cd: 9, startup: 14, active: 0, recovery: 18, sfx: 'swing', cancels: ['punch'],
      ai: { min: 120, max: 620, dy: 160 },
      tick(f, g, t) {
        if (t !== 14) return;
        const T = targetOrFront(f, g, 650, 380), x0 = f.x + f.facing * 26, y0 = f.y - 115 * f.ch.scale, N = 34, vy = -11;
        const vx = clamp((T.x - x0) / N, -14, 14);
        const grav = 2 * (WORLD.floor - y0 - vy * N) / (N * N);
        g.entities.push(new FartGrenade(f, x0, y0, vx, vy, grav));
        FX.label(f.x, f.textY(10), 'FIRE IN THE HOLE!', '#b6ff6b', 16);
      },
      pose: (f, t) => kf(t, [[0, {}], [10, { fa1: 210, fa2: 240, ba1: 40, ba2: 60, lean: -14, hy: 8 }], [14, { fa1: 120, fa2: 150, lean: 10, ffx: 24, bfx: -14 }], [24, { fa1: 120, fa2: 150, lean: 10, ffx: 24, bfx: -14 }], [32, {}]])
    }
  },
  victoryPose: t => pose({ fa1: 170, fa2: 200, ba1: 60, ba2: 120, lean: -4, hy: Math.sin(t * 0.1) * 3, head: Math.sin(t * 0.08) * 8 })
});

// ---------------- 7. SMILEY BOY ----------------
const ROLL_CD = 12 * 60; // Smiley Boy roll: 12 s, counted from when the roll ends
defChar({
  id: 'smiley', jumpSquat: 4, name: 'Smiley Boy', role: 'Mobility / Heavy Attack / Rolling', color: '#ff7eb6', skin: '#f0c49a',
  walk: 5.2, run: 8.8, jump: 15.2, jumps: 2, weight: 0.82, scale: 1.04, bw: 29, belly: 0.16, headR: 26,
  blurb: 'Always laughing, always moving. The volleyball team\'s spiker pushes harder than anyone and rolls around the arena like a bowling ball.',
  stats: { power: 4, speed: 3, range: 3, control: 3, combo: 3 },
  combos: ['Punch → Punch → Double-Hand Push', 'Rolling Ball into the opponent → Double-Hand Push', 'Double-Hand Push → Volleyball Smash while they fly'],
  punchCancels: ['s2', 's1', 's3'],
  punch: [
    mkPunch({ arm: 'f', startup: 5, active: 3, recovery: 10, dmg: 3.2, box: { x: 8, y: -126, w: 62, h: 38 }, color: '#ff7eb6' }),
    mkPunch({ arm: 'b', startup: 5, active: 3, recovery: 10, dmg: 3.4, box: { x: 8, y: -126, w: 64, h: 38 }, color: '#ff7eb6' }),
    mkPunch({ arm: 'b', type: 'belly', startup: 7, active: 4, recovery: 15, dmg: 5.5, kb: [7, 4], stun: 22, box: { x: 4, y: -112, w: 66, h: 58 }, color: '#ff7eb6', lunge: 4 })
  ],
  airPunch: mkAirPunch({ color: '#ff7eb6', dmg: 4.5 }),
  moves: {
    s1: {
      name: 'Volleyball Smash', desc: 'Jumps, tosses a volleyball and spikes it at an opponent within range (limited auto-aim; no target in range = a forward-down spike). Launches on hit; block it or dodge the line.',
      cd: 5, startup: 6, active: 16, recovery: 12, custom: true, sfx: 'jump',
      ai: { min: 120, max: 680, dy: 300 },
      begin(f, g) {
        const e = f.nearestEnemy(g);
        if (e && Math.abs(e.x - f.x) < 720 && Math.abs(e.x - f.x) > 4) f.facing = sign(e.x - f.x);
        f.atk.data = { tgt: e && Math.abs(e.x - f.x) < 720 && Math.abs(e.y - f.y) < 400 ? e : null };
      },
      tick(f, g, t) {
        const d = f.atk.data;
        if (t === 6) { f.vy = f.grounded ? -13 : Math.min(f.vy, -6); f.grounded = false; f.vx *= 0.4; }
        if (t === 22) {
          const hx = f.x + f.facing * 26, hy = f.y - f.height - 14;
          let vx, vy;
          if (d.tgt && d.tgt.alive) {
            const dx = d.tgt.cx - hx, dy = d.tgt.cy - hy;
            let ang = Math.atan2(dy, Math.abs(dx)); ang = clamp(ang, -0.35, 1.2); // forward only, between slightly-up and steep-down
            vx = f.facing * Math.cos(ang) * 16; vy = Math.sin(ang) * 16;
          } else { vx = f.facing * Math.cos(0.6) * 16; vy = Math.sin(0.6) * 16; }
          g.entities.push(new Volleyball(f, hx, hy, vx, vy));
          SFX.play('volley'); FX.ring(hx, hy, '#ffd23f', 40, 10, 4); f.vy = Math.min(f.vy, -2);
        }
        if (t > 24 && f.grounded) { if (!d.landT) d.landT = t; if (t - d.landT >= 10) f.atk.done = true; }
        if (t > 90) f.atk.done = true;
      },
      pose: (f, t) => {
        if (t < 6) return pose({ hy: 20, lean: 12, fa1: -20, ba1: -30 });
        if (t < 22) return pose({ ik: 0, fl1: 60, fl2: -60, bl1: 20, bl2: -40, fa1: 190, fa2: 200, ba1: 150, ba2: 170, lean: -12 });
        if (t < 34) return pose({ ik: 0, fl1: 40, fl2: -30, bl1: -10, bl2: -40, fa1: 70, fa2: 60, ba1: 40, ba2: 60, lean: 22 });
        return pose({ hy: 12 });
      }
    },
    s2: {
      name: 'Double-Hand Push', desc: 'A slow, two-handed shove with huge horizontal knockback and the highest single-hit damage in his kit. Unblockable, but needs to be right next to the opponent — it whiffs if they step away.',
      cd: 6, startup: 9, active: 5, recovery: 20, sfx: 'swing', cancels: ['s1'], armor: [2, 12], // braced stance: light hits don't stop the shove
      ai: { min: 20, max: 105, dy: 40 },
      hits: [{ from: 9, to: 14, box: { x: 12, y: -132, w: 90, h: 80 }, dmg: 13, cat: 'heavy', kind: 'hit', kb: [20, 2], stun: 30, power: 8, color: '#ff7eb6', sfx: 'push', blockable: false, onHit: (a, e, g, r) => { if (r === 'hit') { FX.label(e.cx, e.textY(18), 'PUSH!', '#ff7eb6', 26); FX.ring(e.x, e.cy, '#ff7eb6', 80, 14, 6); } } }],
      begin(f) { f.vx = f.facing * 3; },
      pose: (f, t) => kf(t, [[0, {}], [7, { fa1: 30, fa2: 150, ba1: 20, ba2: 150, lean: -8, hy: 10, bfx: -22, ffx: 6 }], [9, { fa1: 92, fa2: 88, ba1: 88, ba2: 84, lean: 24, hy: 6, ffx: 34, bfx: -26, fist: 1.4 }], [16, { fa1: 92, fa2: 88, ba1: 88, ba2: 84, lean: 24, hy: 6, ffx: 34, bfx: -26, fist: 1.4 }], [36, {}]])
    },
    s3: {
      name: 'Rolling Ball', desc: 'Curls into a ball and rolls for 5 seconds. Steer left/right (it keeps rolling if you let go), Jump to hop. Bumping an opponent hits them, at most 3 times per opponent with a short gap. Bounces off walls; a hit knocks him out of it. The cooldown starts once he stops rolling.',
      cd: 12, startup: 10, active: 300, recovery: 14, custom: true, sfx: 'roll', friction: 1, armor: [10, 300], // light hits can't stop a rolling ball; heavy hits (power 8+) and grabs still do
      ai: { min: 60, max: 520, dy: 60 },
      begin(f, g) { f.atk.data = { spin: 0, hits: new Map() }; g.entities.push(new RollAura(f, f.atk)); },
      tick(f, g, t) {
        const d = f.atk.data, c = f.ctrl;
        f.cd.s3 = ROLL_CD; // the 12 s cooldown only starts counting once he's back on his feet
        if (t < 10) { f.vx *= 0.8; d.spin += 6 * f.facing; return; }
        if (t < 310) {
          d.ball = 1;
          let mx = c.mx;
          if (f.isBot) { const e = f.nearestEnemy(g); mx = e ? sign(e.x - f.x) : f.facing; }
          const target = Math.abs(mx) > 0.2 ? sign(mx) * 12.5 : (sign(f.vx) || f.facing) * 9;
          f.vx += (target - f.vx) * 0.1;
          if (Math.abs(f.vx) > 0.5) f.facing = sign(f.vx);
          d.spin += f.vx * 2.4;
          if (f.grounded && c.buffered('jump')) { c.consume('jump'); f.vy = -12; f.grounded = false; SFX.play('jump'); }
          if (f.x <= WORLD.wallL + 26 && f.vx < 0 || f.x >= WORLD.wallR - 26 && f.vx > 0) { f.vx = -f.vx * 0.7; f.x = clamp(f.x, WORLD.wallL + 26, WORLD.wallR - 26); FX.dust(f.x, f.y, 6); SFX.play('land'); }
          if (t % 40 === 10) SFX.play('roll');
          const box = f._box; box.x = f.x - 58 * f.ch.scale; box.y = f.y - 88 * f.ch.scale; box.w = 116 * f.ch.scale; box.h = 88 * f.ch.scale; // reaches past the soft body separation
          if (Settings.hitboxes) g.debugBox(box);
          for (const e of f.enemies(g)) {
            if (!rectsOverlap(box, e.hurtbox())) continue;
            const rec = d.hits.get(e.id) || { n: 0, last: -99 };
            if (rec.n >= 3 || t - rec.last < 35) continue;
            const dir = sign(e.x - f.x) || f.facing;
            const r = Combat.hit(f, e, { cat: 'heavy', dmg: 7, kind: 'hit', kb: [9, 5], stun: 24, power: 5, color: '#ff7eb6', sfx: 'punch_smiley', dir }, f.x, g);
            if (r !== 'miss') { rec.n++; rec.last = t; d.hits.set(e.id, rec); f.vx = -dir * 4; if (r === 'hit') f.atk.confirmed = true; }
          }
          return;
        }
        d.ball = 0; f.vx *= 0.8; d.spin = lerp(d.spin, Math.round(d.spin / 360) * 360, 0.3);
        if (t >= 324) { f.atk.done = true; f.rot = 0; }
      },
      end(f) { f.rot = 0; f.cd.s3 = ROLL_CD; },
      cancel(f) { f.rot = 0; f.cd.s3 = ROLL_CD; },
      pose: (f, t) => (t < 6 || t >= 312) ? pose({ hy: 18, lean: 20 }) : pose({ ik: 0, fl1: 120, fl2: -40, bl1: 110, bl2: -50, fa1: 130, fa2: 40, ba1: 120, ba2: 30, lean: 50, hy: 30, head: 30 })
    }
  },
  victoryPose: t => { const j = Math.abs(Math.sin(t * 0.14)); return pose({ fa1: 170, fa2: 175, ba1: 165, ba2: 175, hy: -j * 16, ffx: 10, bfx: -10 }); }
});

// ---------------- 8. THE DUCK ----------------
defChar({
  id: 'duck', jumpSquat: 3, name: 'The Duck', role: 'Summoner / Heavy Projectile / Support', color: '#ffe066', skin: '#c99472',
  walk: 5.1, run: 8.0, jump: 15.8, jumps: 2, weight: 1.0, scale: 0.94, bw: 28, headR: 26,
  blurb: 'Glasses, crew cut and a very smug smile. Nicknamed The Duck: brings a whole duck family to fights, carries a backpack nobody else can lift, and has a friend called Claude.',
  stats: { power: 3, speed: 3, range: 5, control: 3, combo: 2 },
  combos: ['Punch → Punch → 100 KG Backpack (point blank)', 'Duck Family Parade → follow the mother duck in → Punch string', 'Summon Claude → fight next to Claude so anyone who hits Claude gets punched back'],
  punchCancels: ['s2', 's1'],
  punch: [
    mkPunch({ arm: 'f', startup: 4, active: 3, recovery: 9, dmg: 3, box: { x: 8, y: -116, w: 58, h: 34 }, color: '#ffe066' }),
    mkPunch({ arm: 'b', startup: 5, active: 3, recovery: 12, dmg: 3.6, kb: [3, 2], box: { x: 8, y: -118, w: 64, h: 38 }, color: '#ffe066' })
  ],
  airPunch: mkAirPunch({ color: '#ffe066', dmg: 4 }),
  moves: {
    s1: {
      name: 'Duck Family Parade', desc: 'A big mother duck leads four ducklings across the floor in a neat line. Mama hits hard; each duckling nips lightly. Every duck hits separately — block them, dodge through, or jump the line.',
      cd: 10, startup: 12, active: 0, recovery: 16, sfx: 'quack', cancels: ['punch'],
      ai: { min: 100, max: 800, dy: 60 },
      tick(f, g, t) {
        if (t !== 12) return;
        const e = f.nearestEnemy(g), dir = e && Math.abs(e.x - f.x) < 900 && Math.abs(e.x - f.x) > 4 ? sign(e.x - f.x) : f.facing;
        g.entities.push(new DuckParade(f, clamp(f.x + dir * 50, WORLD.wallL + 30, WORLD.wallR - 30), dir));
        FX.label(f.x, f.textY(10), 'QUACK QUACK!', '#ffe066', 20);
      },
      pose: (f, t) => kf(t, [[0, {}], [8, { fa1: 150, fa2: 170, ba1: 150, ba2: 170, hy: 6 }], [12, { fa1: 100, fa2: 70, ba1: 60, ba2: 40, lean: 14, ffx: 18 }], [28, {}]])
    },
    s2: {
      name: '100 KG Backpack', desc: 'Hurls a 100 kg school bag — on the ground or in the air. Hold Up to lob it higher, Down to throw it flatter. Heavy gravity, huge damage and knockback. Unblockable — dodge or jump it.',
      cd: 9, startup: 14, active: 0, recovery: 18, sfx: 'swing', cancels: ['punch'],
      ai: { min: 60, max: 420, dy: 120 },
      tick(f, g, t) {
        if (t !== 14) return;
        const c = f.ctrl, d = f.facing;
        let vy = f.grounded ? -5 : -1.5;
        if (c.up) vy -= 4; else if (c.down) vy += 2.5;
        g.entities.push(new Backpack(f, f.x + d * 34, f.y - 96 * f.ch.scale, d * 12.5, vy));
        if (!f.grounded) f.vx -= d * 3; // recoil keeps the air throw readable
        FX.shake(3);
      },
      pose: (f, t) => kf(t, [[0, {}], [10, { fa1: 200, fa2: 210, ba1: 195, ba2: 205, lean: -16, hy: 12 }], [14, { fa1: 95, fa2: 80, ba1: 90, ba2: 75, lean: 22, ffx: 26, bfx: -20 }], [24, { fa1: 95, fa2: 80, ba1: 90, ba2: 75, lean: 22, ffx: 26, bfx: -20 }], [32, {}]])
    },
    s3: {
      name: 'Summon Claude', desc: 'Calls Claude, a friendly companion who follows The Duck. Claude doesn\'t start fights: the moment something damages Claude, Claude turns on that attacker and punches back immediately (basic punches only, same damage as The Duck\'s punch). Claude\'s HP is 40% of The Duck\'s current HP and opponents can knock Claude out. Only one Claude at a time; the cooldown starts after Claude is gone.',
      cd: 22, startup: 28, active: 0, recovery: 14, sfx: 'summon',
      ai: { min: 0, max: 2000, dy: 2000 },
      canUse(f) { return !(f.claude && f.claude.alive); },
      tick(f, g, t) {
        if (t !== 28 || (f.claude && f.claude.alive)) return;
        const hp = Math.max(8, Math.round(f.hp * 0.4));
        const x = clamp(f.x - f.facing * 70, WORLD.wallL + 30, WORLD.wallR - 30);
        const c = new Fighter('claude', f.team, new Controller(), { x, hp, summon: true, owner: f, bot: true, tag: 'CLAUDE' });
        c.facing = f.facing; c.inv = 20; c.brain = new ClaudeBrain(c, f);
        g.fighters.push(c); f.claude = c;
        FX.ring(x, f.y - 50, '#d97757', 90, 20, 6); FX.sparks(x, f.y - 60, '#ffd0b8', 14, 7); FX.label(x, f.textY(30), 'CLAUDE JOINS! (' + hp + ' HP)', '#ffb08a', 20);
      },
      onSummonGone(f) { f.cd.s3 = Math.round(f.ch.moves.s3.cd * 60); },
      pose: (f, t) => kf(t, [[0, {}], [14, { fa1: 170, fa2: 180, ba1: 170, ba2: 180, hy: 4, head: -10 }], [28, { fa1: 150, fa2: 200, ba1: 30, ba2: 100, lean: 6 }], [42, {}]])
    }
  },
  victoryPose: t => { const w = Math.sin(t * 0.3); return pose({ fa1: 150 + w * 20, fa2: 170, ba1: 150 - w * 20, ba2: 170, hy: Math.abs(w) * -4 }); }
});

// ---------------- Claude (companion, not selectable) ----------------
defChar({
  id: 'claude', jumpSquat: 3, name: 'Claude', role: 'Companion', color: '#d97757', skin: '#f2c9a8', vest: '#d97757',
  walk: 4.8, run: 7.6, jump: 14.2, jumps: 1, weight: 1.1, scale: 0.84, bw: 25, headR: 24, summonOnly: true,
  blurb: 'The Duck\'s friendly helper.', stats: { power: 1, speed: 3, range: 1, control: 1, combo: 1 }, combos: [], punchCancels: [],
  punch: [mkPunch({ arm: 'f', startup: 5, active: 3, recovery: 12, dmg: 3, box: { x: 8, y: -104, w: 56, h: 32 }, color: '#d97757' })], // = The Duck's basic punch
  airPunch: mkAirPunch({ color: '#d97757', dmg: 3 }),
  moves: {},
  victoryPose: t => pose({ fa1: 160, fa2: 180, ba1: 40, ba2: 120 })
});

CHAR_ORDER.push('gramps', 'smiley', 'duck');
Object.assign(PREF_DIST, { gramps: 180, smiley: 90, duck: 220, claude: 60 });
