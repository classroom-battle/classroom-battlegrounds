// ===== UPDATE 04: THE FOOTBALLER =====
// Built on the existing systems: Entity projectiles, Combat.hit (directional block / dodge / armor / combo
// scaling all apply), punch strings, cooldowns, poses and the bot's move ranges.

// One FootBall entity serves all three skills. 'held' = at his feet (dribbling / charging), 'fly' = kicked.
// A kicked ball hits at most one target once (then it's spent), never homes after the kick, and dies at
// the walls or when its lifetime ends. Fire on the power shot is cosmetic only (no burn damage).
const FB_KIND = {
  auto: { dmg: 7.5, kind: 'hit', kb: [7, 4], stun: 20, power: 5, cat: 'ranged', grav: 0.12, life: 70, color: '#39a0ff', sfx: 'kick', label: 'GOAL!' },
  heel: { dmg: 8, kind: 'hit', kb: [9, 5], stun: 24, power: 6, cat: 'ranged', grav: 0.08, life: 42, color: '#7dd3ff', sfx: 'kick', label: 'BACKHEEL!' },
  fire: { dmg: 15, kind: 'launch', kb: [13, 8], stun: 30, power: 9, cat: 'heavy', grav: 0, life: 85, color: '#ff7a1a', sfx: 'fireshot', label: 'POWER SHOT!' }
};
class FootBall extends Entity {
  constructor(owner, kind, ox = 34) {
    super(owner); this.kind = kind; this.mode = 'held'; this.ox = ox; this.x = owner.x + owner.facing * ox; this.y = owner.y - 14;
    this.vx = 0; this.vy = 0; this.rot = 0; this.spent = 0; this.heat = 0; this.dir = owner.facing;
  }
  launch(vx, vy, x, y) { this.mode = 'fly'; this.isProjectile = true; this.vx = vx; this.vy = vy; this.x = x; this.y = y; this.t = 0; this.dir = sign(vx) || this.dir; }
  update(g) {
    const o = this.owner;
    if (this.mode === 'held') {
      if (o.atk !== this.atkRef || !o.alive) { this.dead = true; FX.dust(this.x, this.y + 10, 3); return; } // move interrupted: the ball is lost
      this.t++;
      const bounce = this.kind === 'heel' ? Math.abs(Math.sin(this.t * 0.45)) * 10 : 0; // dribbling
      this.x = o.x + o.facing * this.ox; this.y = o.y - 14 - bounce; this.dir = o.facing;
      this.rot += (o.vx || 0) * 0.05;
      if (this.kind === 'fire') this.heat = Math.min(1, this.t / 36);
      return;
    }
    const K = FB_KIND[this.kind], px = this.x, py = this.y; this.t++;
    this.x += this.vx; this.y += this.vy; this.vy += K.grav; this.rot += this.vx * 0.045;
    if (this.y >= WORLD.floor - 14) { // the first bounce ends a kicked ball's threat
      this.y = WORLD.floor - 14; this.vy = -Math.abs(this.vy) * 0.5; this.vx *= 0.7; if (!this.spent) FX.dust(this.x, WORLD.floor, 4); this.spent = 1;
    }
    if (!this.spent) {
      if (this.kind === 'fire') { if (this.t % 3 === 0) FX.p({ x: this.x - this.vx * 0.6, y: this.y + rand(-6, 6), vx: -this.vx * 0.12, vy: -rand(0.5, 1.6), life: 16, size: rand(5, 8), color: this.t % 6 ? '#ffb020' : '#ff4d1a', drag: 0.94 }); }
      else if (this.t % 4 === 0) FX.p({ x: this.x, y: this.y, vx: -this.vx * 0.1, vy: 0, life: 10, size: 3, color: '#dff1ff' });
      const box = this.rect(Math.min(px, this.x) - 16, Math.min(py, this.y) - 16, Math.abs(this.x - px) + 32, Math.abs(this.y - py) + 32);
      if (Settings.hitboxes) g.debugBox(box);
      const dir = sign(this.vx) || this.dir;
      for (const e of g.fighters) {
        if (e.team === this.team || !e.alive || Math.abs(e.x - this.x) > 140) continue;
        if (!rectsOverlap(box, e.hurtbox())) continue;
        const r = Combat.hit(o, e, { cat: K.cat, dmg: K.dmg, kind: K.kind, kb: K.kb, stun: K.stun, power: K.power, color: K.color, sfx: K.sfx, dir }, this.x - dir * 12, g, { hx: this.x, hy: this.y });
        this.confirm(r);
        if (r === 'miss') continue; // a dodging target: the ball flies on through
        this.spent = 1;
        if (this.kind === 'fire') { this.boom(r === 'hit'); return; }
        this.vx = -this.vx * 0.3; this.vy = -6; FX.ring(this.x, this.y, K.color, 55, 12, 5);
        if (r === 'hit') FX.label(e.cx, e.textY(18), K.label, K.color, 22);
        break;
      }
    }
    const out = this.x < WORLD.wallL - 10 || this.x > WORLD.wallR + 10;
    if (out && this.kind === 'fire' && !this.spent) { this.boom(false); return; }
    if (out || this.t > K.life + (this.spent ? 25 : 0)) { this.dead = true; FX.sparks(this.x, this.y, '#e8f4ff', 5, 4); }
  }
  boom(hit) {
    this.dead = true; FX.ring(this.x, this.y, '#ff7a1a', 90, 16, 8); FX.ring(this.x, this.y, '#ffe08a', 50, 10, 5);
    for (let i = 0; i < 10; i++) FX.p({ x: this.x, y: this.y, vx: rand(-6, 6), vy: rand(-6, 2), life: 22, size: rand(5, 9), color: i % 2 ? '#ff9a1a' : '#ffd24d', drag: 0.92 });
    if (hit) { FX.label(this.x, this.y - 50, FB_KIND.fire.label, '#ffb020', 26); FX.shake(8); }
    SFX.play('explosion');
  }
  draw(ctx) {
    const flying = this.mode === 'fly', K = FB_KIND[this.kind];
    const a = this.spent && flying ? clamp((K.life + 25 - this.t) / 20, 0.25, 1) : 1;
    ctx.save(); ctx.globalAlpha = a;
    if (flying && !this.spent) { // motion trail (fire = flame tail)
      const d = sign(this.vx) || this.dir, L = this.kind === 'fire' ? 74 : 34;
      const gr = ctx.createLinearGradient(this.x, 0, this.x - d * L, 0);
      gr.addColorStop(0, this.kind === 'fire' ? 'rgba(255,170,40,.85)' : 'rgba(220,240,255,.55)'); gr.addColorStop(1, 'rgba(255,90,20,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(this.x, this.y - 13); ctx.quadraticCurveTo(this.x - d * L * 0.6, this.y - 17 + Math.sin(this.t) * 3, this.x - d * L, this.y); ctx.quadraticCurveTo(this.x - d * L * 0.6, this.y + 17, this.x, this.y + 13); ctx.closePath(); ctx.fill();
    }
    if (this.kind === 'fire' && (this.heat > 0.2 || flying) && !this.spent) { // glowing aura while charging / flying
      const r = 20 + (flying ? 6 : this.heat * 6) + Math.sin(this.t * 0.8) * 2;
      ctx.fillStyle = 'rgba(255,120,30,.35)'; ctx.beginPath(); ctx.arc(this.x, this.y, r, 0, 7); ctx.fill();
      if (!flying) { ctx.fillStyle = 'rgba(255,190,60,.5)'; for (let k = 0; k < 3; k++) { const fx = this.x + Math.sin(this.t * 0.5 + k * 2.1) * 9; ctx.beginPath(); ctx.moveTo(fx - 6, this.y - 8); ctx.quadraticCurveTo(fx, this.y - 30 - this.heat * 10 - k * 3, fx + 6, this.y - 8); ctx.fill(); } }
    }
    ctx.translate(this.x, this.y); ctx.rotate(this.rot);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1e1e24'; // classic black pentagon patches
    const pent = (cx, cy, r) => { ctx.beginPath(); for (let k = 0; k < 5; k++) { const an = -Math.PI / 2 + k * 2 * Math.PI / 5; ctx.lineTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r); } ctx.closePath(); ctx.fill(); };
    pent(0, 0, 4.6);
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 12.6, 0, 7); ctx.clip();
    for (let k = 0; k < 5; k++) { const an = -Math.PI / 2 + k * 2 * Math.PI / 5; pent(Math.cos(an) * 11.5, Math.sin(an) * 11.5, 4); }
    ctx.restore();
    if (this.kind === 'fire' && (this.heat > 0.5 || flying)) { ctx.fillStyle = 'rgba(255,140,40,.35)'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill(); }
    ctx.restore();
  }
}

// nearest enemy inside a limited box (never across the whole map); front = only ones ahead of him
function fbTarget(f, g, rx, ry, front) {
  let best = null, bd = 1e9;
  for (const e of f.enemies(g)) {
    const dx = e.x - f.x;
    if (!e.alive || Math.abs(dx) > rx || Math.abs(e.y - f.y) > ry) continue;
    if (front && dx * f.facing <= 10) continue;
    if (Math.abs(dx) < bd) { bd = Math.abs(dx); best = e; }
  }
  return best;
}

// ---------------- 9. THE FOOTBALLER ----------------
defChar({
  id: 'footballer', jumpSquat: 3, name: 'The Footballer', role: 'Mobility / Ranged / Technical', color: '#39a0ff', skin: '#ecc19c',
  sock: '#1f6fd6', studs: true, shoe: '#f4f4f4',
  walk: 5.6, run: 9.6, jump: 15.6, jumps: 2, weight: 1.0, scale: 0.98, bw: 27, headR: 26,
  blurb: 'Fluffy fringe, calm smile and the school team\'s best striker. Never stands still: he shoots from range, dribbles straight past you and backheels the ball into your back.',
  stats: { power: 3, speed: 5, range: 4, control: 4, combo: 2 },
  combos: ['Punch → Punch → Toe Poke → Auto Aim Shot', 'Backheel Breaker past a blocking opponent (the ball hits their back)', 'Auto Aim Shot to stop them → Flaming Power Shot while they recover'],
  punchCancels: ['s1', 's2'],
  punch: [
    mkPunch({ arm: 'f', startup: 4, active: 3, recovery: 9, dmg: 2.8, box: { x: 8, y: -120, w: 58, h: 34 }, color: '#39a0ff' }),
    mkPunch({ arm: 'b', startup: 5, active: 3, recovery: 10, dmg: 3, box: { x: 8, y: -120, w: 60, h: 36 }, color: '#39a0ff' }),
    mkPunch({ arm: 'f', type: 'kick', startup: 7, active: 4, recovery: 14, dmg: 4.5, kb: [6, 3], stun: 20, box: { x: 6, y: -78, w: 70, h: 56 }, color: '#39a0ff', lunge: 3 })
  ],
  airPunch: mkAirPunch({ color: '#39a0ff', dmg: 4, ext: { fl1: 95, fl2: 85, fa1: 120, fa2: 140, lean: -10 } }),
  moves: {
    s1: {
      name: 'Auto Aim Shot', desc: 'Drops a ball at his feet and kicks it at the nearest opponent in range. Aim assist only: the ball flies in a straight line toward where they were (no homing), so they can block, dodge or jump it. Hits once.',
      cd: 5.5, startup: 14, active: 0, recovery: 16, custom: true, sfx: 'swing',
      ai: { min: 140, max: 620, dy: 220 },
      begin(f, g) {
        const e = fbTarget(f, g, 650, 300, false);
        if (e && Math.abs(e.x - f.x) > 4) f.facing = sign(e.x - f.x);
        const b = new FootBall(f, 'auto', 34); g.entities.push(b);
        f.atk.data = { tgt: e, fb: b };
      },
      tick(f, g, t) {
        const d = f.atk.data;
        if (f.grounded) f.vx *= 0.75;
        if (t === 14) {
          const hx = f.x + f.facing * 40, hy = f.y - 30;
          let ang = -0.06;
          if (d.tgt && d.tgt.alive) ang = clamp(Math.atan2(d.tgt.cy - hy, Math.abs(d.tgt.x - hx)), -0.5, 0.45);
          d.fb.launch(f.facing * Math.cos(ang) * 15.5, Math.sin(ang) * 15.5 - 1.2, hx, hy);
          SFX.play('kick'); FX.ring(hx, hy, '#39a0ff', 34, 8, 3); FX.dust(f.x + f.facing * 30, f.y, 4);
        }
        if (t >= 30 && (f.grounded || t > 60)) f.atk.done = true;
      },
      pose: (f, t) => t < 10 ? pose({ ik: 0, fl1: -35 * Math.min(1, t / 6), fl2: -60 * Math.min(1, t / 6), bl1: 0, bl2: 0, lean: -6, fa1: 60, fa2: 40, ba1: -40, ba2: -10, hy: 2 })
        : t < 22 ? pose({ ik: 0, fl1: 85, fl2: 78, bl1: -6, bl2: 0, lean: -16, fa1: -40, fa2: -20, ba1: 70, ba2: 40, hy: 4 })
        : pose({ hy: 6 })
    },
    s2: {
      name: 'Backheel Breaker', desc: 'Dribbles forward at full speed, slips past the opponent in front of him and backheels the ball into their back. Limited dash distance: if nobody is passed (or they run away or jump), the ball just flies backwards and can miss. A blocker who doesn\'t turn around takes it in the back.',
      cd: 8, startup: 6, active: 0, recovery: 16, custom: true, sfx: 'whoosh',
      ai: { min: 30, max: 300, dy: 60 },
      begin(f, g) {
        const b = new FootBall(f, 'heel', 30); g.entities.push(b);
        f.atk.data = { phase: 'dash', tgt: fbTarget(f, g, 330, 80, true), fb: b, x0: f.x, kt: 0 };
      },
      tick(f, g, t) {
        const d = f.atk.data;
        if (t < 6) { f.vx *= 0.7; return; }
        if (d.phase === 'dash') {
          f.passThru = true; f.vx = f.facing * 15 * f.speedMul(); // slips past bodies (no soft-body push) — walls still stop him
          if (t % 3 === 0) FX.dust(f.x - f.facing * 10, f.y, 1, 0.6);
          const past = d.tgt && d.tgt.alive ? (f.x - d.tgt.x) * f.facing : -1e9;
          const wall = f.facing > 0 ? f.x >= WORLD.wallR - 44 : f.x <= WORLD.wallL + 44;
          if (past >= 80 || Math.abs(f.x - d.x0) >= 380 || wall || t > 40) { d.phase = 'heel'; d.kt = t; f.vx *= 0.35; f.passThru = false; f.x = clamp(f.x, WORLD.wallL + 30, WORLD.wallR - 30); }
          return;
        }
        if (d.phase === 'heel') {
          f.vx *= 0.75;
          if (t === d.kt + 5) {
            const back = -f.facing, hx = f.x + back * 30, hy = f.y - 34;
            let ang = 0;
            if (d.tgt && d.tgt.alive && (d.tgt.x - f.x) * back > 0) ang = clamp(Math.atan2(d.tgt.cy - hy, Math.abs(d.tgt.x - hx)), -0.35, 0.3);
            d.fb.launch(back * Math.cos(ang) * 16, Math.sin(ang) * 16 - 0.8, hx, hy);
            SFX.play('kick'); FX.ring(hx, hy, '#7dd3ff', 34, 8, 3);
          }
          if (t >= d.kt + 21) f.atk.done = true;
        }
      },
      end(f) { f.passThru = false; },
      cancel(f) { f.passThru = false; },
      pose: (f, t) => {
        const d = f.atk.data || {};
        if (t < 6) return pose({ hy: 14, lean: 18, ffx: 20, bfx: -26 });
        if (d.phase === 'heel') {
          const k = t - (d.kt || 0);
          return k < 4 ? pose({ ik: 0, fl1: 10, fl2: 0, bl1: 30, bl2: 100, lean: 14, fa1: 40, fa2: 30, ba1: -20, ba2: 0, hy: 4 })
            : pose({ ik: 0, fl1: 4, fl2: 0, bl1: -70, bl2: -40, lean: 26, fa1: 70, fa2: 50, ba1: -60, ba2: -30, hy: 8 });
        }
        const s = Math.sin(t * 0.9);
        return pose({ ik: 0, fl1: 40 * s, fl2: -30 - 30 * Math.max(0, -s), bl1: -40 * s, bl2: -30 - 30 * Math.max(0, s), lean: 24, fa1: -40 * s + 20, fa2: 40, ba1: 40 * s + 20, ba2: 40, hy: 6 });
      }
    },
    s3: {
      name: 'Flaming Power Shot', desc: 'Plants his foot, pulls the kicking leg all the way back while the ball catches fire, then blasts it straight ahead at full force. Long, obvious wind-up and no aim assist: block it, dodge it or jump over it. The fire is just for show.',
      cd: 13, startup: 36, active: 0, recovery: 22, custom: true, sfx: 'charge',
      ai: { min: 160, max: 900, dy: 50 },
      begin(f, g) { const b = new FootBall(f, 'fire', 36); g.entities.push(b); f.atk.data = { fb: b }; },
      tick(f, g, t) {
        const d = f.atk.data;
        if (f.grounded) f.vx *= 0.6;
        if (t < 36) {
          if (t % 4 === 0) FX.p({ x: f.x + f.facing * 36 + rand(-12, 12), y: f.y - 18 - rand(0, 16), vx: rand(-0.6, 0.6), vy: -rand(1, 2.4), life: 18, size: rand(4, 7), color: t % 8 ? '#ffb020' : '#ff5a1a', drag: 0.95 });
          if (t === 12 || t === 26) FX.ring(f.x + f.facing * 36, f.y - 18, '#ff8a2a', 40 + t, 10, 3);
        }
        if (t === 36) {
          const hx = f.x + f.facing * 44, hy = f.y - 44;
          d.fb.launch(f.facing * 21, 0, hx, hy);
          SFX.play('fireshot'); FX.shake(6); FX.ring(hx, hy, '#ff7a1a', 70, 14, 6); f.vx -= f.facing * 2.5;
        }
        if (t >= 58) f.atk.done = true;
      },
      pose: (f, t) => {
        if (t < 36) { const k = Math.min(1, t / 22), q = t > 22 ? Math.sin(t * 1.6) * 2 : 0; return pose({ ik: 0, fl1: -70 * k + q, fl2: -95 * k, bl1: 6, bl2: 0, lean: -12 * k, fa1: 30 + 60 * k, fa2: 20, ba1: -40 - 50 * k, ba2: -20, hy: 6 * k }); }
        if (t < 46) return pose({ ik: 0, fl1: 110, fl2: 100, bl1: -10, bl2: 0, lean: -24, fa1: -60, fa2: -30, ba1: 90, ba2: 60, hy: 4 });
        return pose({ hy: 8, lean: 6 });
      }
    }
  },
  victoryPose: t => { const j = Math.abs(Math.sin(t * 0.12)); return pose({ ik: 0, fl1: 60 * j, fl2: -20 - 50 * j, bl1: 0, bl2: 0, fa1: 170, fa2: 180, ba1: 40, ba2: 100, hy: -j * 6, lean: -4 }); }
});

CHAR_ORDER.push('footballer');
PREF_DIST.footballer = 230;
