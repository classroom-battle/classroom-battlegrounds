// ===== UPDATE 06: THE YAPPER BOSS STAGE =====
// A dedicated arena (not in the normal arena list), a boss AI with three phases and a readable rhythm,
// and the permanent unlock (Unlocks in update06.js, saved in localStorage like the other settings).

const BOSS = { hp: 230, time: 240, dmgMul: 0.8, gap: [0, 76, 60, 46], block: [0, 0.25, 0.33, 0.4], cdMul: [0, 1.15, 0.95, 0.8] };

// ---------------- arena: the school auditorium stage, mid-speech ----------------
ARENAS.yapperstage = {
  name: 'The Yapper\'s Stage', thai: 'เวทีหอประชุม',
  desc: 'Boss stage: the school auditorium, where The Yapper has taken the microphone and will not give it back.',
  floor: 760, wallL: 40, wallR: 1760,
  decor: [], platforms: [],
  spawns: { '1v1': [560, 1240], '2v2': [560, 380, 1240, 1420] },
  bg: '#2a1638',
  boss: true,
  paint(g, P, W) {
    const F = W.floor;
    // back wall
    const wall = g.createLinearGradient(0, -500, 0, F); wall.addColorStop(0, '#3a1d4f'); wall.addColorStop(1, '#5b2f6e');
    g.fillStyle = wall; g.fillRect(-500, -600, 2900, F + 600);
    // stage curtains
    for (const [x0, dir] of [[-420, 1], [2220, -1]]) {
      for (let i = 0; i < 9; i++) {
        const x = x0 + dir * i * 70; g.fillStyle = i % 2 ? '#a3122e' : '#8a0f27';
        g.beginPath(); g.moveTo(x, -560); g.quadraticCurveTo(x + dir * 40, F * 0.4, x + dir * 10, F); g.lineTo(x + dir * 70, F); g.quadraticCurveTo(x + dir * 90, F * 0.4, x + dir * 70, -560); g.closePath(); g.fill();
      }
    }
    // top valance
    g.fillStyle = '#b0172f'; g.fillRect(-500, -560, 2900, 120);
    g.fillStyle = '#e8c35a'; g.fillRect(-500, -446, 2900, 8);
    for (let x = -480; x < 2400; x += 60) { g.fillStyle = '#9a1229'; g.beginPath(); g.arc(x + 30, -440, 30, 0, Math.PI); g.fill(); }
    // banner
    g.fillStyle = '#ffd23f'; rr(g, 560, 80, 680, 120, 18); g.fill();
    g.strokeStyle = '#7a4b00'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#4a1a6b'; g.font = '900 54px "Baloo 2", system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('THE YAPPER · LIVE', 900, 128);
    thaiText(g, 'ห้ามคุยระหว่างเรียน (ยกเว้นเขา)', 900, 178, 24, '#4a1a6b', 600);
    // big speakers
    for (const sx of [260, 1540]) {
      g.fillStyle = '#1c1a22'; rr(g, sx - 90, 330, 180, 330, 14); g.fill();
      g.strokeStyle = '#3c3946'; g.lineWidth = 6; g.stroke();
      for (const [cy, r] of [[420, 52], [570, 72]]) { g.fillStyle = '#2b2833'; g.beginPath(); g.arc(sx, cy, r, 0, 7); g.fill(); g.fillStyle = '#4a4656'; g.beginPath(); g.arc(sx, cy, r * 0.45, 0, 7); g.fill(); g.fillStyle = '#16141b'; g.beginPath(); g.arc(sx, cy, r * 0.18, 0, 7); g.fill(); }
    }
    // podium with microphone
    g.fillStyle = '#6b3b1f'; g.beginPath(); g.moveTo(830, 560); g.lineTo(970, 560); g.lineTo(955, 700); g.lineTo(845, 700); g.closePath(); g.fill();
    g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(900, 615, 26, 0, 7); g.fill(); g.fillStyle = '#6b3b1f'; g.font = '900 26px "Baloo 2", system-ui'; g.fillText('Y', 900, 616);
    g.strokeStyle = '#2b2833'; g.lineWidth = 5; g.beginPath(); g.moveTo(900, 560); g.lineTo(915, 500); g.stroke();
    g.fillStyle = '#8b909b'; g.beginPath(); g.ellipse(918, 492, 9, 13, 0.3, 0, 7); g.fill();
    // stage floor (wooden boards) + front edge
    g.fillStyle = '#8a5a34'; g.fillRect(-500, F, 2900, 600);
    g.strokeStyle = '#74492a'; g.lineWidth = 3; for (let x = -480; x < 2400; x += 90) { g.beginPath(); g.moveTo(x, F); g.lineTo(x - 40, F + 400); g.stroke(); }
    g.fillStyle = '#5c3a20'; g.fillRect(-500, F, 2900, 10);
    g.fillStyle = '#2a1a10'; g.fillRect(-500, F + 120, 2900, 500);
    // footlights
    for (let x = 0; x < 1800; x += 150) { g.fillStyle = 'rgba(255,230,150,.9)'; g.beginPath(); g.ellipse(x + 75, F + 110, 22, 8, 0, 0, 7); g.fill(); }
    // spotlight cones
    g.fillStyle = 'rgba(255,240,190,.08)';
    for (const sx of [500, 1300]) { g.beginPath(); g.moveTo(sx - 30, -440); g.lineTo(sx + 30, -440); g.lineTo(sx + 260, F); g.lineTo(sx - 260, F); g.closePath(); g.fill(); }
  }
};

// ---------------- boss AI ----------------
// Close → Laughing Air Punches; medium → Rapid Clap Shockwaves; target inside the talk zone → Endless
// Talking. One skill at a time with a pause after each (shorter in later phases), every skill keeps its
// normal wind-up, and the boss blocks / breaks out of long combos like a strong bot would.
class BossBot {
  constructor(f) {
    this.f = f; this.c = f.ctrl; this.level = 'boss'; this.L = BOT_LEVELS.hard;
    this.phase = 1; this.gap = 100; this.hold = 0; this.blockT = 0; this.threatId = null; this.lastAtk = null; this.strafe = 0;
    f.clapN = 3; f.talkLen = 300;
  }
  tap(a) { this.c.release(a); this.c.press(a); }
  enterPhase(g, p) {
    const f = this.f; this.phase = p;
    f.clapN = p >= 2 ? 4 : 3; f.talkLen = p >= 3 ? 380 : p >= 2 ? 340 : 300;
    if (f.atk) f.cancelAttack(g); f.setState('idle');
    f.inv = 50; this.hold = 50; this.gap = 60;
    SFX.play('boss'); FX.shake(14); FX.ring(f.x, f.y - 90, '#c8a8ff', 220, 22, 10); FX.ring(f.x, f.y - 90, '#ffffff', 140, 14, 5);
    FX.label(f.x, f.textY(30), p === 2 ? 'PHASE 2 — LOUDER!' : 'PHASE 3 — HE WILL NOT STOP!', '#d9c2ff', 26);
    g.bossPhaseT = 120; g.bossPhase = p;
    for (const e of f.enemies(g)) if (e.alive && Math.abs(e.x - f.x) < 180) Combat.hit(f, e, { dmg: 2, kind: 'hit', kb: [11, 5], stun: 18, power: 5, color: '#c8a8ff', sfx: 'clap', dir: sign(e.x - f.x) || 1 }, f.x, g);
  }
  update(g) {
    const f = this.f, c = this.c;
    for (const a of ['jump', 'punch', 's1', 's2', 's3', 'dodge']) if (c.held[a] && FRAME - (c.pressT[a] || 0) > 1) c.release(a);
    c.down = false; c.run = false;
    if (!f.alive || g.phase !== 'fight') { c.mx = 0; return; }
    const frac = f.hp / f.maxHp;
    if (this.phase === 1 && frac <= 0.6) return this.enterPhase(g, 2);
    if (this.phase === 2 && frac <= 0.3) return this.enterPhase(g, 3);
    // faster cooldowns in later phases (applied once per skill use)
    if (f.atk && f.atk !== this.lastAtk) { this.lastAtk = f.atk; if (f.atk.key !== 'punch') f.cd[f.atk.key] = Math.round(f.cd[f.atk.key] * BOSS.cdMul[this.phase]); }
    let tgt = null, bd = 1e9; for (const o of f.enemies(g)) if (o.alive && !o.summon) { const d = Math.abs(o.x - f.x); if (d < bd) { bd = d; tgt = o; } }
    if (!tgt) { c.mx = 0; return; }
    const dx = tgt.x - f.x, adx = Math.abs(dx), dy = tgt.y - f.y;
    if (STUN_STATES.has(f.state) && f.combo.n >= 4 && f.cd.dodge <= 0 && Math.random() < 0.06) { c.mx = -sign(dx); this.tap('dodge'); return; }
    if (f.state === 'attack' || !f.canAct()) { c.mx = 0; return; }
    if (this.hold > 0) { this.hold--; c.mx = 0; return; }
    // defence
    if (this.blockT > 0 && !f.guardLocked) { this.blockT--; c.mx = 0; c.down = true; return; }
    const th = Bot.prototype.findThreat.call(this, g);
    if (th) {
      if (this.threatId !== th.id) {
        this.threatId = th.id; const r = Math.random();
        if (th.blockable && f.grounded && f.guard > 25 && r < BOSS.block[this.phase]) { this.blockT = 18; c.mx = 0; c.down = true; return; }
        if (r > 0.85 && f.cd.dodge <= 0) { c.mx = th.dodgeDir || -sign(dx); this.tap('dodge'); return; }
      }
    } else this.threatId = null;
    // offence: one readable attack, then a pause
    if (--this.gap <= 0) {
      let k = null;
      if (adx < 110 && Math.abs(dy) < 70 && f.cd.s1 <= 0) k = 's1';
      else if (adx >= 40 && adx <= f.talkLen - 30 && Math.abs(dy) < 90 && f.cd.s3 <= 0 && Math.random() < 0.55) k = 's3';
      else if (adx >= 120 && adx <= 440 && Math.abs(dy) < 90 && f.cd.s2 <= 0) k = 's2';
      else if (adx < 95 && Math.abs(dy) < 60 && f.cd.punch <= 0 && Math.random() < 0.5) k = 'punch';
      if (k) { c.mx = sign(dx); this.tap(k); this.gap = k === 'punch' ? 22 : BOSS.gap[this.phase] + randi(0, 20); return; }
      this.gap = 10;
    }
    // spacing: hover around talking range, close in when far, occasionally step back
    let mx = 0;
    if (adx > 300) { mx = sign(dx); c.run = adx > 560; }
    else if (adx < 80 && Math.random() < 0.04) mx = -sign(dx);
    else if (this.strafe) { mx = sign(this.strafe); this.strafe -= sign(this.strafe); }
    else if (Math.random() < 0.01) this.strafe = randi(-1, 1) * randi(6, 16);
    c.mx = mx;
    if (f.grounded && dy < -120 && adx < 220 && Math.random() < 0.03) this.tap('jump');
  }
}

// ---------------- game hooks ----------------
// Boss bar: a dedicated wide bar under the timer with the phase thresholds marked.
function drawBossBar(g, ctx, VW, top) {
  const b = g.fighters.find(f => f.boss); if (!b) return;
  const w = Math.min(560, VW * 0.5), x = VW / 2 - w / 2, y = top, h = 18;
  ctx.fillStyle = 'rgba(20,14,40,.85)'; g.pill(ctx, x - 6, y - 24, w + 12, h + 32, 12); ctx.fill();
  ctx.strokeStyle = '#a26bff'; ctx.lineWidth = 2; ctx.stroke();
  ctx.font = '900 15px "Baloo 2", system-ui'; ctx.fillStyle = '#d9c2ff';
  g.textAt(ctx, 'BOSS · ' + b.name.toUpperCase(), x + 4, y - 12, 'left');
  ctx.fillStyle = '#fff'; g.textAt(ctx, `PHASE ${g.bossPhase || 1}  ·  ${Math.ceil(b.hp)} / ${b.maxHp}`, x + w - 4, y - 12, 'right');
  const p = clamp(b.hp / b.maxHp, 0, 1), dp = clamp(b.dispHp / b.maxHp, 0, 1);
  ctx.fillStyle = '#3a2a4a'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#fff'; ctx.fillRect(x, y, w * dp, h);
  const gr = ctx.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#c8a8ff'); gr.addColorStop(1, '#7a3fe0');
  ctx.fillStyle = gr; ctx.fillRect(x, y, w * p, h);
  ctx.fillStyle = '#ffd23f'; for (const t of [0.6, 0.3]) ctx.fillRect(x + w * t - 1.5, y - 3, 3, h + 6); // phase thresholds
}
