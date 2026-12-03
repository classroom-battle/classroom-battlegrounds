// ===== FIGHTER: state machine, physics, hurtboxes, animation poses =====
// ===== COMBAT: hit resolution, blocking, combos, damage/stun/knockback scaling =====
let FID = 0;
const BASE_POSE = { lean: 6, hy: 4, head: 0, fa1: 35, fa2: 140, ba1: 20, ba2: 150, ik: 1, ffx: 16, ffy: 0, bfx: -16, bfy: 0,
  fl1: 10, fl2: 0, bl1: -10, bl2: 0, fist: 1, baton: 34, mechExt: 0, mechScale: 1, clawOpen: 0.3, sword: 0, pot: 0, paddle: 0 };
const POSE_KEYS = Object.keys(BASE_POSE);
const pose = o => Object.assign({}, BASE_POSE, o);
// keyframe interpolation: frames = [[t, {..}], ...]
const _kfOut = {};
// keyframe interpolation without allocating merged poses (result is consumed immediately by animate())
function kf(t, frames) {
  if (t <= frames[0][0]) return pose(frames[0][1]);
  for (let i = 0; i < frames.length - 1; i++) {
    const f0 = frames[i], f1 = frames[i + 1];
    if (t <= f1[0]) {
      const k = (t - f0[0]) / (f1[0] - f0[0]), e = k * k * (3 - 2 * k), a = f0[1], b = f1[1];
      for (let j = 0; j < POSE_KEYS.length; j++) {
        const key = POSE_KEYS[j], va = a[key] !== undefined ? a[key] : BASE_POSE[key], vb = b[key] !== undefined ? b[key] : BASE_POSE[key];
        _kfOut[key] = va + (vb - va) * e;
      }
      return _kfOut;
    }
  }
  return pose(frames[frames.length - 1][1]);
}
const DODGE = { speed: 18, burst: 6, decel: 0.84, total: 24, inv: 14, cd: 180 }; // 3.0 s cooldown (was 1.1 s); distance & i-frames unchanged
// ---- Block / Guard ----
// Damage taken while blocking = damage × (1 − reduction). Guard damage = damage × guardMul (stronger hits drain more).
const GUARD = {
  max: 100, regen: 0.45, delay: 50,   // regen ≈27/s after 50 frames without blocking or being hit
  holdDrain: 0.08, holdFloor: 30,     // holding block slowly drains guard (never breaks it by itself)
  unlock: 40, breakStun: 70,          // after a Guard Break: stunned 70 frames, can't block until guard ≥ 40
  reduce:  { punch: 0.70, heavy: 0.50, ranged: 0.60, multi: 0.50, skill: 0.60 },
  guardMul:{ punch: 3.0,  heavy: 3.2,  ranged: 2.2,  multi: 2.6,  skill: 2.8 },
  stunMul: { punch: 0.40, heavy: 0.60, ranged: 0.40, multi: 0.35, skill: 0.45 }
};
const TRAIL_POOL = [];
// Movement tuning (units per 60 Hz simulation step; the sim runs on a fixed timestep driven by real
// elapsed time, so speeds are identical at 30, 60, 90 or 120 fps).
const MOVE = { walkAcc: 1.1, runAcc: 0.7, stopDec: 1.5, turnDec: 2.6, airAcc: 0.6, airDrag: 0.99, coyote: 6 };
const PUNCH_ASSIST = { dx: 170, dy: 140 }; // auto-face range for basic punches (not homing: decided once, at startup)
const approach = (v, target, step) => (v < target ? Math.min(target, v + step) : Math.max(target, v - step));
const FREE_STATES = new Set(['idle', 'walk', 'run', 'jump', 'fall', 'land', 'block']);
const STUN_STATES = new Set(['hitstun', 'launched', 'knockdown', 'stunned', 'grabbed', 'pinned', 'blockstun']);

class Fighter {
  constructor(charId, team, ctrl, opts = {}) {
    this.id = ++FID; this.ch = CHARS[charId]; this.team = team; this.ctrl = ctrl;
    this.name = this.ch.name; this.tag = opts.tag || ''; this.isBot = !!opts.bot;
    this.x = opts.x || 600; this.y = WORLD.floor; this.vx = 0; this.vy = 0;
    this.facing = team === 0 ? 1 : -1; this.grounded = true; this.jumpsLeft = this.ch.jumps;
    this.hp = opts.hp || 100; this.maxHp = opts.hp || 100; this.dispHp = this.hp;
    this.summon = !!opts.summon; this.owner = opts.owner || null; this.sweat = 0;
    this.state = 'idle'; this.st = 0; this.atk = null;
    this.cd = { punch: 0, s1: 0, s2: 0, s3: 0, dodge: 0 };
    this.hitstun = 0; this.inv = 0; this.hitstop = 0; this.slow = 0; this.dropT = 0; this.airDodge = false;
    this.combo = { n: 0, dmg: 0, limit: false }; this.comboShow = { n: 0, dmg: 0, t: 0 };
    this.pose = pose({}); this.rot = 0; this.trail = []; this.flash = 0; this.expr = 'normal';
    this.grabbedBy = null; this.stats = { dmg: 0, maxCombo: 0 }; this.walkPh = 0; this.landT = 0;
    this.practiceRefill = !!opts.refill; this.idleT = 0;
    this._hb = { x: 0, y: 0, w: 0, h: 0 }; this.coyote = 0;
    this.guard = GUARD.max; this.guardDelay = 0; this.guardLocked = false; this.guardFlash = 0; this._box = { x: 0, y: 0, w: 0, h: 0 }; this.lblT = 0;
    this.px = this.x; this.py = this.y;
    // UPDATE 06 status effects (all timed in frames, refreshed rather than stacked)
    this.cotton = 0; this.dizzy = 0; this.dizzyImm = 0; this.burn = 0; this.burnTick = 0; this.burnBy = null;
    this.saluteT = 0; this.saluteImm = 0; this.talkSlow = 0; this.talkT = 0; this.big = 0; this.shield = 0; this.hatOff = 0; this.boss = !!opts.boss;
  }
  get alive() { return this.state !== 'ko'; }
  get height() { return this.ch.height * this.bodyScale(); }
  bodyScale() { return this.big > 0 ? 1.18 : this.boss ? 1.15 : 1; } // MamyPoko's big form / the boss are drawn (and hit) bigger
  get cx() { return this.x; }
  get cy() { return this.y - this.height * 0.55; }
  // movement debuffs don't multiply together: the strongest active one wins
  speedMul() { let m = 1; if (this.slow > 0) m = 0.65; if (this.talkSlow > 0) m = Math.min(m, 0.6); if (this.cotton > 0) m = Math.min(m, 0.45); return m; } // Musical Circle 0.65, Endless Talking 0.6, Cotton 0.45
  jumpMul() { return this.cotton > 0 ? 0.74 : 1; } // cotton makes jumps much lower (and slower in the air via speedMul)
  // Hurtbox is written into a reused rect (no allocation in the collision loops).
  hurtbox() {
    const h = this.height, w = this.ch.hurtW, r = this._hb, s = this.state;
    if (s === 'knockdown' || (s === 'ko' && this.grounded) || s === 'pinned') { r.x = this.x - h * 0.5; r.y = this.y - 42; r.w = h; r.h = 42; }
    else if (s === 'block' || s === 'blockstun' || s === 'land') { r.x = this.x - w / 2; r.y = this.y - h * 0.86; r.w = w; r.h = h * 0.86; }
    else if (s === 'dodge') { r.x = this.x - w / 2; r.y = this.y - h * 0.7; r.w = w; r.h = h * 0.7; }
    else { r.x = this.x - w / 2; r.y = this.y - h; r.w = w; r.h = h; }
    return r;
  }
  headY() { return this.y - this.height; }
  // where floating combat text starts: just above this fighter's name tag (tags may be stacked)
  textY(off = 0) { const top = this.tagTop !== undefined && this.state !== 'knockdown' ? this.tagTop : this.y - this.height - 56; return top - off; }
  // convert a local hitbox (x forward, y up negative) into a world rect
  box(b, out) {
    const r = out || this._box;
    r.x = this.facing > 0 ? this.x + b.x : this.x - (b.x + b.w); r.y = this.y + b.y; r.w = b.w; r.h = b.h;
    return r;
  }
  // enemy list is cached once per simulation step by the game (see G.step)
  enemies(g) { return g.enemyCache ? g.enemyCache[this.team] : g.fighters.filter(o => o.team !== this.team && o.alive); }
  nearestEnemy(g) {
    let best = null, bd = 1e9;
    for (const o of this.enemies(g)) { const d = Math.abs(o.x - this.x) + Math.abs(o.y - this.y) * 0.5; if (d < bd) { bd = d; best = o; } }
    return best;
  }
  canAct() { return FREE_STATES.has(this.state); }
  setState(s) { if (this.state !== s) { this.state = s; this.st = 0; } }

  // ---------------- main update ----------------
  update(g) {
    if (this.hitstop > 0) {
      this.hitstop--;
      // freeze the input buffer during hit-stop so cancels pressed on impact still come out
      const pt = this.ctrl.pressT; for (const k in pt) if (pt[k] > 0) pt[k]++;
      return;
    }
    if (this.lblT > 0) this.lblT--;
    this.st++;
    for (const k in this.cd) if (this.cd[k] > 0) this.cd[k]--;
    if (this.inv > 0) this.inv--;
    if (this.slow > 0) this.slow--;
    if (this.sweat > 0) this.sweat--;
    if (this.dropT > 0) this.dropT--;
    if (this.coyote > 0) this.coyote--;
    this.updateStatus(g);
    this.updateGuard();
    if (this.flash > 0) this.flash--;
    if (this.comboShow.t > 0) this.comboShow.t--;
    const c = this.ctrl;
    const s = this.state;

    // combo window expiry: once the victim is free again, the combo resets
    if (this.combo.n > 0 && !STUN_STATES.has(s) && s !== 'ko') {
      this.combo.freeT = (this.combo.freeT || 0) + 1;
      if (this.combo.freeT > 8) { this.combo.n = 0; this.combo.dmg = 0; this.combo.limit = false; this.combo.freeT = 0; }
    } else this.combo.freeT = 0;

    // practice dummy refill
    if (this.practiceRefill && this.combo.n === 0 && this.hp < 100) { this.idleT++; if (this.idleT > 120) { this.hp = Math.min(100, this.hp + 2); } } else this.idleT = 0;

    if (s === 'ko' || s === 'victory' || s === 'defeat') { this.physics(g, true); return; }
    if (s === 'grabbed' || s === 'pinned') {
      // safety: release if the grabber is gone or no longer performing the grab
      const gb = this.grabbedBy;
      if (!gb || !gb.alive || !gb.atk || gb.state !== 'attack') { Combat.release(this, 0, -4); return; }
      if (s === 'grabbed') return; // positioned by grabber
    }

    // ----- breakout (escape) mechanic: dodge out of a combo -----
    if ((s === 'hitstun' || s === 'launched' || s === 'stunned') && this.combo.n >= 3 && this.cd.dodge <= 0 && c.buffered('dodge')) {
      c.consume('dodge');
      this.breakout(g); return;
    }

    const flip = this.dizzy > 0 && c.mx; // Blue Cheese dizziness: left and right are swapped for a moment
    if (flip) c.mx = -c.mx;
    this.updateState(g, s);
    if (flip) c.mx = -c.mx;
  }
  updateStatus(g) {
    // effects tick down and show a small, consistent cue when they wear off
    if (this.cotton > 0 && --this.cotton === 0) { for (let i = 0; i < 5; i++) FX.p({ x: this.x + rand(-18, 18), y: this.y - rand(10, 90), vx: rand(-2, 2), vy: rand(0.5, 2), life: 22, size: rand(6, 10), color: 'rgba(255,255,255,', type: 'puff' }); }
    if (this.dizzy > 0) { if (--this.dizzy === 0) { this.dizzyImm = 90; FX.ring(this.x, this.y - this.height - 10, '#8fd16b', 34, 10, 3); } } else if (this.dizzyImm > 0) this.dizzyImm--;
    if (this.saluteT > 0) { this.saluteT--; if (this.state !== 'stunned') this.saluteT = 0; }
    if (this.saluteImm > 0) this.saluteImm--;
    if (this.talkSlow > 0) this.talkSlow--;
    if (this.talkT > 0) this.talkT--;
    if (this.hatOff > 0 && --this.hatOff === 0) {} // safety: the hat always comes back
    if (this.big > 0 && --this.big === 0) { this.shield = 0; FX.ring(this.x, this.y - 70, '#bfe6ff', 90, 16, 5); FX.label(this.cx, this.textY(14), 'BACK TO NORMAL', '#bfe6ff', 16); }
    if (this.burn > 0 && this.alive) { // Boiling Water: small periodic damage, ends with the timer (refreshed, never stacked)
      this.burn--; this.burnTick++;
      if (this.burnTick % 40 === 0 && this.burnBy) Combat.dot(this.burnBy, this, 1.5, g, '#ff8a5c');
      if (this.burn === 0) { this.burnBy = null; for (let i = 0; i < 4; i++) FX.p({ x: this.x + rand(-16, 16), y: this.y - rand(40, 120), vx: 0, vy: -rand(0.6, 1.2), life: 30, size: rand(8, 12), color: 'rgba(235,245,255,', type: 'puff' }); }
    }
  }
  updateState(g, s) {
    const c = this.ctrl;
    switch (s) {
      case 'hitstun': case 'blockstun':
        if (--this.hitstun <= 0) this.setState(this.grounded ? 'idle' : 'fall');
        this.physics(g, true); break;
      case 'stunned':
        if (--this.hitstun <= 0) { this.setState('idle'); this.inv = 10; }
        this.physics(g, true); break;
      case 'launched':
        this.rot += this.vx * 0.6 * this.facing;
        this.physics(g, true);
        break;
      case 'knockdown':
        this.physics(g, true);
        if (this.st > 38) { this.setState('getup'); this.inv = 24; this.rot = 0; }
        break;
      case 'pinned':
        this.physics(g, true); break;
      case 'getup':
        this.physics(g, true);
        if (this.st > 16) this.setState('idle');
        break;
      case 'jumpsquat':
        this.vx *= 0.9; this.physics(g);
        if (this.st >= this.ch.jumpSquat) this.launchJump(0);
        break;
      case 'dodge': this.updateDodge(g); break;
      case 'attack':
        if (!this.atk) { this.setState(this.grounded ? 'idle' : 'fall'); this.updateFree(g); break; }
        this.updateAttack(g); break;
      default: this.updateFree(g);
    }
  }

  updateFree(g) {
    const c = this.ctrl, ch = this.ch;
    // Block is held with the BLOCK button (or down on the stick / S key). While blocking the character
    // never turns by itself: you must face the attack. Pushing a direction turns you (without moving).
    const wantBlock = this.grounded && !this.guardLocked && (c.held.block || (c.down && !c.mx));
    // facing
    if (wantBlock) { if (Math.abs(c.mx) > 0.15) this.facing = sign(c.mx); }
    else if (c.mx) this.facing = sign(c.mx);
    else if (this.grounded) { const e = this.nearestEnemy(g); if (e && Math.abs(e.x - this.x) > 8) this.facing = sign(e.x - this.x); }

    // dodge (a press during the cooldown is discarded so it can't fire late by accident)
    if (c.buffered('dodge')) {
      if (this.cd.dodge > 0) c.consume('dodge');
      else if (this.grounded || !this.airDodge) { c.consume('dodge'); return this.startDodge(g); }
    }
    // attacks
    for (const k of ['s3', 's2', 's1']) if (c.buffered(k)) { if (this.tryMove(g, k)) { c.consume(k); return; } }
    if (c.buffered('punch') && this.cd.punch <= 0) { c.consume('punch'); this.startPunch(g, 0); return; }
    // jump / drop through
    if (c.buffered('jump')) {
      if (this.grounded) { c.consume('jump'); this.setState('jumpsquat'); FX.dust(this.x, this.y, 3); return this.physics(g); } // short visible take-off crouch
      else if (this.coyote > 0) { c.consume('jump'); this.coyote = 0; this.launchJump(1); } // walked off a ledge a moment ago: still a full jump
      else if (this.jumpsLeft > 0 && this.st > 3) { c.consume('jump'); this.vy = -ch.jump * 0.88 * this.jumpMul(); this.jumpsLeft--; this.setState('jump'); SFX.play('jump'); FX.ring(this.x, this.y, '#fff', 30, 12, 3); }
    }
    // block
    if (wantBlock) { this.setState('block'); this.vx *= 0.7; this.physics(g); return; }
    else if (this.state === 'block') this.setState('idle');

    // horizontal movement: constant acceleration / deceleration (no slippery exponential easing)
    const dir = Math.abs(c.mx) > 0.15 ? sign(c.mx) : 0;
    const run = c.run && dir !== 0;
    const want = dir * (run ? ch.run : ch.walk) * this.speedMul();
    if (this.grounded) {
      if (dir === 0) this.vx = approach(this.vx, 0, MOVE.stopDec * (Math.abs(this.vx) > ch.walk ? 1.25 : 1));
      else if (this.vx !== 0 && sign(this.vx) !== dir) { // turning around: brake hard, then accelerate
        if (Math.abs(this.vx) > 6 && this.st % 3 === 0) FX.dust(this.x + sign(this.vx) * 10, this.y, 1, 0.5);
        this.vx = approach(this.vx, 0, MOVE.turnDec);
        if (Math.abs(this.vx) < MOVE.turnDec) this.vx = dir * MOVE.walkAcc;
      } else this.vx = approach(this.vx, want, Math.abs(this.vx) < Math.abs(want) ? (Math.abs(this.vx) < ch.walk ? MOVE.walkAcc : MOVE.runAcc) : MOVE.stopDec);
    } else {
      // air control: a bit weaker than on the ground, keeps running-jump momentum
      if (dir === 0) this.vx *= MOVE.airDrag;
      else if (sign(this.vx) === dir && Math.abs(this.vx) > Math.abs(want)) this.vx *= 0.995;
      else this.vx = approach(this.vx, dir * Math.max(ch.walk, Math.abs(want)), MOVE.airAcc);
    }
    if (this.grounded) {
      if (this.state === 'land' && this.st < 5) { /* landing recovery: brief, keeps a little momentum */ this.vx *= 0.75; }
      else if (Math.abs(c.mx) > 0.1) this.setState(run ? 'run' : 'walk');
      else this.setState('idle');
      if (this.state === 'run' && this.st % 12 === 0) FX.dust(this.x - this.facing * 10, this.y, 2, 0.5);
    } else if (this.state !== 'jump' || this.vy > 0) this.setState('fall');
    this.physics(g);
  }

  physics(g, stunned = false) {
    const wasGround = this.grounded;
    const prevY = this.y;
    if (!this.grounded || this.vy < 0) { this.vy = Math.min(this.vy + GRAVITY * (this.state === 'launched' ? 0.9 : 1), MAX_FALL); }
    this.x += this.vx; this.y += this.vy;
    if (this.grounded && stunned) this.vx *= this.state === 'knockdown' ? 0.85 : 0.9;
    // walls
    const minX = WORLD.wallL + 18, maxX = WORLD.wallR - 18;
    if (this.x < minX || this.x > maxX) {
      if (Math.abs(this.vx) > 12 && (this.state === 'launched' || this.state === 'hitstun')) {
        FX.impact(this.x < minX ? minX : maxX, this.cy, 5, '#ffd166'); FX.shake(8); SFX.play('land');
        this.vx *= -0.45;
      } else this.vx = 0;
      this.x = clamp(this.x, minX, maxX);
    }
    // ground & one-way platforms
    this.grounded = false;
    let landY = null;
    if (this.y >= WORLD.floor) landY = WORLD.floor; // ground-only landing: nothing else is solid vertically
    if (wasGround && landY === null && this.vy >= 0 && (this.state === 'walk' || this.state === 'run' || this.state === 'idle')) this.coyote = MOVE.coyote;
    if (landY !== null) {
      const impactV = this.vy;
      this.y = landY;
      if (this.vy >= 0) {
        this.vy = 0; this.grounded = true; this.jumpsLeft = this.ch.jumps; this.airDodge = false;
        if (!wasGround) this.onLand(g, impactV);
      }
    }
  }
  onLand(g, v) {
    if (this.state === 'launched') {
      if (v > 9 && !this.bounced) { this.vy = -v * 0.35; this.grounded = false; this.bounced = true; FX.dust(this.x, this.y, 10, 1.5); SFX.play('land'); FX.shake(4); return; }
      this.bounced = false; this.rot = ((this.rot % 360) + 540) % 360 - 180;
      if (this.hp <= 0) { this.setState('ko'); return; }
      this.setState('knockdown'); this.inv = 46; this.hitstun = 0;
      this.combo.n = 0; this.combo.dmg = 0; this.combo.limit = false; // landing ends juggles
      FX.dust(this.x, this.y, 10, 1.5); return;
    }
    if (this.state === 'ko') { this.rot = ((this.rot % 360) + 540) % 360 - 180; FX.dust(this.x, this.y, 12, 1.6); return; }
    if (this.state === 'jump' || this.state === 'fall') { this.setState('land'); FX.dust(this.x, this.y, 6); SFX.play('land'); }
    if (this.atk && this.atk.m.onLand) this.atk.m.onLand(this, g, v);
  }

  // ---------------- dodge ----------------
  updateGuard() {
    const blocking = this.state === 'block' || this.state === 'blockstun';
    if (this.guardFlash > 0) this.guardFlash--;
    if (blocking) { if (this.state === 'block' && this.guard > GUARD.holdFloor) this.guard = Math.max(GUARD.holdFloor, this.guard - GUARD.holdDrain); return; }
    if (this.guardDelay > 0) { this.guardDelay--; return; }
    if (this.guard < GUARD.max) this.guard = Math.min(GUARD.max, this.guard + GUARD.regen);
    if (this.guardLocked && this.guard >= GUARD.unlock && this.state !== 'stunned') { this.guardLocked = false; this.guardFlash = 20; }
  }
  launchJump(squatFrames) {
    const c = this.ctrl, ch = this.ch;
    this.vy = -ch.jump * this.jumpMul(); this.grounded = false; this.jumpsLeft = ch.jumps - 1; this.coyote = 0;
    // carry the stick direction into the jump so running jumps feel natural
    const dir = Math.abs(c.mx) > 0.15 ? sign(c.mx) : 0;
    if (dir && Math.abs(this.vx) < ch.walk) this.vx = dir * ch.walk;
    this.setState('jump'); SFX.play('jump'); FX.dust(this.x, this.y, 5);
  }
  // nearest opponent close enough for punch auto-facing (decided once, when the punch starts)
  punchFacing(g) {
    const c = this.ctrl, held = Math.abs(c.mx) > 0.15 ? sign(c.mx) : 0;
    let best = null, bd = 1e9, inHeld = null, hd = 1e9;
    for (const e of this.enemies(g)) {
      if (!e.alive) continue;
      const dx = e.x - this.x, ady = Math.abs((e.y - e.height * 0.5) - (this.y - this.height * 0.5));
      if (Math.abs(dx) > PUNCH_ASSIST.dx || ady > PUNCH_ASSIST.dy) continue;
      if (Math.abs(dx) < bd) { bd = Math.abs(dx); best = e; }
      if (held && (sign(dx) === held || Math.abs(dx) < 4) && Math.abs(dx) < hd) { hd = Math.abs(dx); inHeld = e; }
    }
    if (inHeld) return Math.abs(inHeld.x - this.x) < 4 ? this.facing : sign(inHeld.x - this.x); // manual aim wins when it points at someone
    if (best) return Math.abs(best.x - this.x) < 4 ? this.facing : sign(best.x - this.x);
    return held || this.facing;
  }
  // Dodge: 6-frame burst at full speed, then smooth deceleration; i-frames cover the burst only.
  // Travel ≈ 205 units (was ≈ 115). Total 24 frames, last 4 are recovery (can't act, vulnerable).
  startDodge(g, dir) {
    const c = this.ctrl;
    dir = dir || (c.mx ? sign(c.mx) : -this.facing);
    this.setState('dodge'); this.dodgeDir = dir; this.inv = DODGE.inv; this.cd.dodge = DODGE.cd;
    if (!this.grounded) { this.airDodge = true; this.vy = Math.min(this.vy, -3); }
    this.vx = dir * DODGE.speed; SFX.play('dodge');
    FX.dust(this.x, this.y, 6);
  }
  updateDodge(g) {
    const t = this.st;
    if (t <= DODGE.burst) this.vx = this.dodgeDir * DODGE.speed;
    else this.vx *= DODGE.decel;
    if (!this.grounded) this.vy = Math.min(this.vy, 4);
    const wasX = this.x;
    this.physics(g);
    if (Math.abs(this.x - wasX) < 0.5 && t > 2 && t <= DODGE.burst) this.vx = 0; // pinned against a wall: stop pushing
    if (t % 2 === 0 && t < DODGE.burst + 8) this.pushTrail(10);
    if (t >= DODGE.total) this.setState(this.grounded ? 'idle' : 'fall');
  }
  pushTrail(life) {
    const tr = TRAIL_POOL.pop() || { pose: {} };
    tr.x = this.x; tr.y = this.y; tr.facing = this.facing; tr.rot = this.rot; tr.life = life;
    for (let i = 0; i < POSE_KEYS.length; i++) tr.pose[POSE_KEYS[i]] = this.pose[POSE_KEYS[i]];
    if (this.trail.length >= 8) { const old = this.trail.shift(); if (TRAIL_POOL.length < 64) TRAIL_POOL.push(old); }
    this.trail.push(tr);
  }
  breakout(g) {
    this.setState('dodge'); this.st = 4; this.inv = 30; this.cd.dodge = 200; this.hitstun = 0;
    const a = this.lastAttacker;
    const dir = a ? sign(this.x - a.x) : -this.facing;
    this.vx = dir * 14; this.vy = -6; this.grounded = false; this.rot = 0; this.dodgeDir = dir;
    this.combo.n = 0; this.combo.dmg = 0;
    FX.ring(this.cx, this.cy, '#7df9ff', 110, 22, 8); FX.label(this.cx, this.textY(18), 'BREAKOUT!', '#7df9ff', 22);
    SFX.play('breakout');
    if (a && a.atk && Math.abs(a.x - this.x) < 160) a.hitstop = 10; // brief punish window
  }

  // ---------------- attacks ----------------
  tryMove(g, key) {
    if (this.cd[key] > 0) return false;
    const m = this.ch.moves[key];
    if (m.ground && !this.grounded) return false;
    if (m.canUse && !m.canUse(this, g)) return false;
    this.startMove(g, key, m); return true;
  }
  startPunch(g, step) {
    const m = this.grounded ? this.ch.punch[step] : this.ch.airPunch;
    this.startMove(g, 'punch', m, this.grounded ? step : 0);
  }
  startMove(g, key, m, step = 0) {
    const c = this.ctrl;
    if (key === 'punch') this.facing = this.punchFacing(g);
    else if (Math.abs(c.mx) > 0.15) this.facing = sign(c.mx);
    else { const e = this.nearestEnemy(g); if (e && Math.abs(e.x - this.x) < 700 && Math.abs(e.x - this.x) > 4) this.facing = sign(e.x - this.x); }
    if (this.atk) this.cancelAttack(g, true);
    this.atk = { key, m, t: 0, data: {}, hit: new Map(), confirmed: false, step };
    if (key !== 'punch') this.cd[key] = Math.round(m.cd * 60);
    this.setState('attack');
    if (m.sfx) SFX.play(m.sfx); else if (key === 'punch') SFX.play('swing');
    if (m.begin) m.begin(this, g);
  }
  cancelAttack(g, chaining = false) {
    if (!this.atk) return;
    const m = this.atk.m;
    if (m.cancel) m.cancel(this, g);
    if (!chaining && this.atk.key === 'punch') this.cd.punch = 10;
    this.atk = null;
  }
  endAttack(g) {
    const a = this.atk; if (!a) return;
    if (a.m.end) a.m.end(this, g);
    if (a.key === 'punch') this.cd.punch = (a.step >= this.ch.punch.length - 1 || !this.grounded) ? 16 : 5;
    this.atk = null;
    this.setState(this.grounded ? 'idle' : 'fall');
  }
  updateAttack(g) {
    const a = this.atk, m = a.m, c = this.ctrl;
    a.t++;
    if (a.t > 420) { this.cancelAttack(g); this.setState(this.grounded ? 'idle' : 'fall'); return; } // hard safety limit
    // ground friction / air drift while attacking
    if (this.grounded) this.vx *= m.frictionAt ? m.frictionAt(a.t) : m.friction !== undefined ? m.friction : 0.78;
    else this.vx += (c.mx * this.ch.walk * 0.6 - this.vx) * 0.03;
    if (m.tick) m.tick(this, g, a.t);
    if (!this.atk || this.atk !== a) return; // move ended or changed itself
    // generic hitboxes are collected after every fighter has moved (see collectHits / Combat.resolve)
    if (!this.atk) return;
    // combo routes: cancels on hit confirm
    if (a.confirmed && a.t >= (m.cancelFrom || m.startup || 1)) {
      const list = a.key === 'punch' ? this.ch.punchCancels : (m.cancels || []);
      for (const k of list) {
        if (k === 'punch') continue;
        if (c.buffered(k) && this.cd[k] <= 0 && (!this.ch.moves[k].canUse || this.ch.moves[k].canUse(this, g))) { c.consume(k); this.startMove(g, k, this.ch.moves[k]); return; }
      }
      if (list.includes('punch') && a.key !== 'punch' && c.buffered('punch') && this.cd.punch <= 0) { c.consume('punch'); this.startPunch(g, 0); return; }
    }
    // punch string chaining
    if (a.key === 'punch' && this.grounded && c.buffered('punch') && a.t >= m.chainFrom && a.step < this.ch.punch.length - 1) {
      c.consume('punch'); this.startPunch(g, a.step + 1); return;
    }
    if (m.custom) { if (a.done) this.endAttack(g); else this.physics(g); return; }
    this.physics(g);
    if (a.t >= m.total) this.endAttack(g);
  }

  // Phase 2 of a simulation step: gather overlaps for this fighter's active hitboxes using
  // everyone's final positions. Resolution happens for all fighters together, so attacks that
  // become active on the same frame trade instead of the first-updated fighter always winning.
  collectHits(g, out) {
    const a = this.atk;
    if (!a || this.hitstop > 0 || !a.m.hits) return;
    for (const h of a.m.hits) {
      if (a.t < h.from || a.t >= h.to) continue;
      const box = this.box(h.box);
      if (Settings.hitboxes) g.debugBox(box);
      const reach = Math.abs(h.box.x) + h.box.w + 90;
      for (const e of this.enemies(g)) {
        if (!e.alive || Math.abs(e.x - this.x) > reach + e.height) continue; // broad phase
        if (!h._keys) h._keys = new Map();
        let key = h._keys.get(e.id); if (key === undefined) { key = e.id * 16 + (h.group || 0); h._keys.set(e.id, key); }
        if (a.hit.has(key)) continue;
        if (rectsOverlap(box, e.hurtbox()) && (!h.check || h.check(this, e))) out.push(this, e, h, key, a);
      }
    }
  }

  // ---------------- animation ----------------
  computePose(g) {
    const s = this.state, t = this.st, F = FRAME;
    const br = Math.sin(F * 0.08 + this.id) * 1.5;
    this.expr = 'normal';
    switch (s) {
      case 'idle': return pose({ hy: 4 + br, fa2: 140 + br * 3, ba2: 150 - br * 2 });
      case 'walk': case 'run': {
        const run = s === 'run';
        this.walkPh += Math.abs(this.vx) * (run ? 0.055 : 0.07) * this.speedMul() + 0.02;
        const ph = this.walkPh, st = run ? 30 : 18, lift = run ? 18 : 9;
        return pose({ lean: run ? 18 : 8, hy: 3 + Math.abs(Math.sin(ph)) * -3,
          ffx: Math.sin(ph) * st + 4, ffy: Math.max(0, Math.cos(ph)) * lift, bfx: -Math.sin(ph) * st - 4, bfy: Math.max(0, -Math.cos(ph)) * lift,
          fa1: run ? 40 - Math.sin(ph) * 55 : 30 - Math.sin(ph) * 25, fa2: run ? 130 - Math.sin(ph) * 30 : 110,
          ba1: run ? 40 + Math.sin(ph) * 55 : 10 + Math.sin(ph) * 25, ba2: run ? 130 + Math.sin(ph) * 30 : 100 });
      }
      case 'jumpsquat': return pose({ hy: 18, lean: 12, ffx: 20, bfx: -20, fa1: -20, fa2: 30, ba1: -30, ba2: 20 });
      case 'jump': return pose({ ik: 0, lean: 8, fl1: 60, fl2: -5, bl1: -15, bl2: -60, fa1: 150, fa2: 170, ba1: -60, ba2: -30, hy: -4 });
      case 'fall': return pose({ ik: 0, lean: 4, fl1: 25, fl2: 5, bl1: -10, bl2: -35, fa1: 110, fa2: 140, ba1: -100, ba2: -70 });
      case 'land': return pose({ hy: 20 - t * 2, ffx: 20, bfx: -20, lean: 14 - t, fa1: 60, fa2: 100, ba1: 40, ba2: 90 });
      case 'block': return pose({ hy: 14, lean: -2, fa1: 70, fa2: 175, ba1: 60, ba2: 170, ffx: 20, bfx: -18, fist: 1.1 });
      case 'blockstun': return pose({ hy: 16, lean: -10, fa1: 70, fa2: 175, ba1: 60, ba2: 170, ffx: 18, bfx: -22 });
      case 'hitstun': this.expr = 'hurt'; return pose({ lean: -22, head: -18, hy: 8, fa1: -40, fa2: -10, ba1: -60, ba2: -30, ffx: 22, bfx: -10 });
      case 'stunned': if (this.saluteT > 0) { this.expr = 'normal'; return pose({ hy: -2, lean: -4, head: -6, fa1: 128, fa2: 222, ba1: -4, ba2: -2, ffx: 6, bfx: -6, fist: 0.9 }); } // Attention Command: stiff salute
        this.expr = 'hurt'; return pose({ lean: Math.sin(F * 0.15) * 12, head: Math.sin(F * 0.15 + 1) * 20, hy: 12, fa1: 5, fa2: 0, ba1: -5, ba2: 0 });
      case 'launched': this.expr = 'hurt'; return pose({ ik: 0, lean: -30, head: -20, fa1: 160, fa2: 200, ba1: -150, ba2: -170, fl1: 50, fl2: 20, bl1: 20, bl2: -20 });
      case 'grabbed': case 'pinned': this.expr = 'hurt'; return pose({ ik: 0, lean: -10, fa1: 120, fa2: 150, ba1: 100, ba2: 130, fl1: 15, fl2: 5, bl1: -15, bl2: -10 });
      case 'knockdown': this.expr = 'hurt'; return pose({ ik: 0, lean: 0, fa1: 140, fa2: 160, ba1: -40, ba2: -60, fl1: 20, fl2: 0, bl1: -10, bl2: 0 });
      case 'getup': return pose({ hy: 30 - t * 1.6, lean: 30 - t * 1.5, ffx: 24, bfx: -20 });
      case 'dodge': return pose({ ik: 0, lean: 35 * (this.dodgeDir === this.facing ? 1 : -1), hy: 14, fl1: 80, fl2: -10, bl1: 20, bl2: -60, fa1: -40, fa2: -20, ba1: -60, ba2: -40 });
      case 'ko': this.expr = 'ko'; return pose({ ik: 0, fa1: 150, fa2: 170, ba1: -60, ba2: -80, fl1: 25, fl2: 5, bl1: -5, bl2: 0 });
      case 'victory': this.expr = 'happy'; return this.ch.victoryPose(t);
      case 'defeat': this.expr = 'hurt'; return pose({ hy: 34, lean: 40, head: 30, ffx: 26, ffy: 0, bfx: -24, bfy: 0, fa1: 20, fa2: 10, ba1: 10, ba2: 0 });
      case 'attack': {
        this.expr = 'angry';
        const a = this.atk; if (!a) return pose({});
        return a.m.pose ? a.m.pose(this, a.t) : pose({});
      }
    }
    return pose({});
  }
  animate(g) {
    const target = this.computePose(g);
    const rate = this.state === 'attack' ? 0.6 : (this.state === 'walk' || this.state === 'run') ? 0.5 : 0.3;
    for (const k of POSE_KEYS) this.pose[k] = lerp(this.pose[k], target[k], rate);
    this.pose.ik = target.ik;
    // rotation for lying / tumbling states
    if (this.state === 'knockdown' || (this.state === 'ko' && this.grounded) || this.state === 'pinned') this.rot = lerp(this.rot, -90, 0.4);
    else if (this.state === 'attack' && this.atk && this.atk.data && typeof this.atk.data.spin === 'number') this.rot = this.atk.data.spin; // Rolling Ball
    else if (this.state !== 'launched' && this.state !== 'ko') this.rot = lerp(this.rot, 0, 0.4);
    // motion trail when flying fast
    if ((this.state === 'launched' || this.state === 'hitstun') && this.vx * this.vx + this.vy * this.vy > 121 && FRAME % 2 === 0) this.pushTrail(8);
    let w = 0;
    for (const tr of this.trail) { if (--tr.life > 0) this.trail[w++] = tr; else if (TRAIL_POOL.length < 64) TRAIL_POOL.push(tr); }
    this.trail.length = w;
    this.dispHp = lerp(this.dispHp, this.hp, 0.08);
  }
  draw(ctx, g) {
    // ground shadow
    const gy = this.groundBelow();
    const sh = clamp(1 - (gy - this.y) / 400, 0.3, 1);
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(this.x, gy, 34 * sh, 8 * sh, 0, 0, 7); ctx.fill();
    // team ring
    ctx.strokeStyle = TEAM_COLORS[this.team]; ctx.globalAlpha = 0.7; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(this.x, gy, 38 * sh, 10 * sh, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    for (const tr of this.trail) {
      ctx.globalAlpha = tr.life / 25; this.drawAt(ctx, tr.x, tr.y, tr.pose, tr.facing, tr.rot || 0, true); ctx.globalAlpha = 1;
    }
    const jig = this.hitstop > 0 && this.flash > 0 ? rand(-3, 3) : 0;
    if (this.inv > 0 && this.state !== 'knockdown' && FRAME % 6 < 3 && this.state !== 'dodge') ctx.globalAlpha = 0.55;
    if (this.state === 'attack' && this.atk && this.atk.data && this.atk.data.ball) this.handPos = { x: this.x, y: this.y - 60 }; // drawn as a ball by its RollAura
    else {
      // Love's Spinning Top: draw the body actually turning (width follows the turn angle), from the same clock the hits use
      const sp = typeof spinTurn === 'function' ? spinTurn(this) : null;
      const vf = sp ? (this.atk.data.face || this.facing) * (sp.c >= 0 ? 1 : -1) * Math.max(0.16, Math.abs(sp.c)) : this.facing;
      this.drawAt(ctx, this.x + jig, this.y, this.pose, vf, this.rot);
    }
    ctx.globalAlpha = 1;
    // sweaty-hand debuff: dripping drops + sweat icon
    if (this.sweat > 0) {
      ctx.fillStyle = '#7fd3ff'; ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) {
        const ph = ((FRAME * 0.9 + i * 13) % 40) / 40, dx = (i - 1) * 16, dy = this.y - this.height * (0.9 - ph * 0.6);
        ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.moveTo(this.x + dx, dy - 7); ctx.quadraticCurveTo(this.x + dx + 5, dy, this.x + dx, dy + 3); ctx.quadraticCurveTo(this.x + dx - 5, dy, this.x + dx, dy - 7); ctx.fill(); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (this.cotton > 0 || this.dizzy > 0 || this.burn > 0 || this.shield > 0 || this.frozeT > 0 || this.auraT > 0) drawStatus(ctx, this);
    // slow debuff notes, stun stars
    if (this.slow > 0 && !this.sweat) { ctx.fillStyle = '#b388ff'; ctx.font = '700 18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('♪', this.x + Math.sin(FRAME * 0.1) * 26, this.y - this.height - 14 + Math.cos(FRAME * 0.1) * 6); }
    if (this.state === 'stunned' && !this.saluteT) {
      for (let i = 0; i < 3; i++) {
        const a = FRAME * 0.12 + i * 2.1, sx = this.x + Math.cos(a) * 26, sy = this.y - this.height - 8 + Math.sin(a) * 7;
        ctx.fillStyle = '#ffe14d'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath();
        for (let k = 0; k < 10; k++) { const r = k % 2 ? 3.5 : 8, an = k * Math.PI / 5 - Math.PI / 2; ctx.lineTo(sx + Math.cos(an) * r, sy + Math.sin(an) * r); }
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }
    if (this.guardLocked) { // cracked shield above the head until guard recovers enough to block again
      const sx = this.x - this.facing * 34, sy = this.y - this.height + 18; // beside the head, clear of the name tag
      ctx.globalAlpha = 0.85; ctx.strokeStyle = '#ff7b54'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(sx - 9, sy - 10); ctx.lineTo(sx + 9, sy - 10); ctx.lineTo(sx + 8, sy + 2); ctx.lineTo(sx, sy + 9); ctx.lineTo(sx - 8, sy + 2); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx - 2, sy - 10); ctx.lineTo(sx + 2, sy - 3); ctx.lineTo(sx - 2, sy + 2); ctx.lineTo(sx + 1, sy + 8); ctx.stroke(); ctx.globalAlpha = 1;
    }
    if (this.state === 'block' || this.state === 'blockstun') {
      const gq = this.guard / GUARD.max; ctx.strokeStyle = gq > 0.5 ? 'rgba(120,200,255,.65)' : gq > 0.25 ? 'rgba(255,210,90,.7)' : 'rgba(255,110,80,.75)'; ctx.lineWidth = 3 + gq * 3;
      ctx.beginPath(); ctx.arc(this.x + this.facing * 14, this.y - this.height * 0.55, this.height * 0.48, -1.1, 1.1); if (this.facing < 0) { ctx.beginPath(); ctx.arc(this.x - 14, this.y - this.height * 0.55, this.height * 0.48, Math.PI - 1.1, Math.PI + 1.1); } ctx.stroke();
    }
    if (Settings.hitboxes) { const h = this.hurtbox(); ctx.strokeStyle = 'rgba(0,255,120,.8)'; ctx.lineWidth = 2; ctx.strokeRect(h.x, h.y, h.w, h.h); }
  }
  drawAt(ctx, x, y, P, facing, rot, ghost) {
    ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
    if (rot) {
      if (this.state === 'launched' || (this.state === 'ko' && !this.grounded)) { ctx.translate(0, -this.height * 0.5); ctx.rotate(rot * D2R); ctx.translate(0, this.height * 0.5); }
      else if (this.state === 'attack' && this.atk && this.atk.data && typeof this.atk.data.spin === 'number') { const c = 40 * this.ch.scale; ctx.translate(0, -c); ctx.rotate(rot * D2R); ctx.translate(0, c); }
      else { ctx.translate(0, -14 * Math.min(1, Math.abs(rot) / 90)); ctx.rotate(rot * D2R); }
    }
    if (ghost) ctx.globalAlpha *= 0.5;
    const k = this.bodyScale(); if (k !== 1) ctx.scale(k, k); // MamyPoko transformation / boss: bigger body
    const o = { team: this.team, expr: ghost ? 'normal' : this.expr, hatOff: this.hatOff > 0, big: this.big > 0, talk: this.talkT > 0 };
    if (this._dx) { if (this._dx.back) o.back = this._dx.back; if (this._dx.handProp) o.handProp = this._dx.handProp; } // SHOP: emote props (drawing only)
    const info = drawBody(ctx, this.skin && typeof skinnedChar === 'function' ? skinnedChar(this.ch, this.skin) : this.ch, P, o); // SHOP: skins change the clothes only
    ctx.restore();
    if (!ghost) this.handPos = info.hand ? { x: x + info.hand.x * facing * k, y: y + info.hand.y * k } : { x, y: y - 90 };
  }
  groundBelow() { return WORLD.floor; } // the main fighting ground is the only floor
}

// ---------------- COMBAT ----------------
const Combat = {
  pending: [],
  // apply every hit gathered this step (flat array of [att, target, hitDef, key, attackInstance] tuples)
  resolve(g) {
    const P = this.pending;
    for (let i = 0; i < P.length; i += 5) {
      const att = P[i], e = P[i + 1], h = P[i + 2], key = P[i + 3], a = P[i + 4];
      if (a.hit.has(key)) continue; // never the same hitbox on the same target twice
      const r = this.hit(att, e, h, att.x, g);
      if (r !== 'miss') a.hit.set(key, a.t); // a whiff on a dodging (invulnerable) target doesn't use up the hitbox
      if (r === 'hit' || r === 'block') { a.confirmed = a.confirmed || r === 'hit'; if (h.onHit) h.onHit(att, e, g, r); }
    }
    P.length = 0;
  },
  // hit: {dmg, kb:[x,y], stun, kind:'hit'|'launch'|'stun'|'knockdown', blockable, guardBreak, power, color, sfx, hitstop}
  hit(att, tgt, h, srcX, g, opts = {}) {
    if (!tgt.alive || tgt.team === att.team) return 'miss';
    if (tgt.inv > 0 || tgt.state === 'getup') {
      if (tgt.state === 'dodge' && tgt.lblT <= 0) { tgt.lblT = 24; FX.label(tgt.cx, tgt.textY(18), 'DODGE', '#7df9ff', 18); }
      return 'miss';
    }
    if (tgt.state === 'grabbed' && tgt.grabbedBy !== att && !opts.grab) return 'miss';
    let dir = tgt.x === srcX ? att.facing : sign(tgt.x - srcX);
    if (h.dir) dir = h.dir;
    // ---- block: directional, reduces damage by attack type, drains the Guard Meter ----
    const blocking = (tgt.state === 'block' || tgt.state === 'blockstun') && !tgt.guardLocked;
    if (blocking && h.blockable !== false) {
      const front = Math.abs(srcX - tgt.x) < 5 || sign(srcX - tgt.x) === tgt.facing;
      if (front) return this.blockHit(att, tgt, h, dir, g);
      if (tgt.lblT <= 0) { tgt.lblT = 24; FX.label(tgt.cx, tgt.textY(18), 'BACK HIT!', '#ff9a9a', 18); } // guard bypassed from behind
    }
    // ---- super armor: heavy wind-ups absorb a light hit without being interrupted ----
    const ar = tgt.atk && tgt.atk.m.armor;
    if (ar && tgt.atk.t >= ar[0] && tgt.atk.t <= ar[1] && (h.power || 0) < 8 && !opts.grab) {
      this.damage(att, tgt, h.dmg * 0.8, h);
      att.hitstop = tgt.hitstop = 5; FX.impact(tgt.cx, tgt.cy, 3, '#ffb347'); FX.label(tgt.cx, tgt.textY(18), 'ARMOR', '#ffb347', 18);
      SFX.play('block'); return 'block';
    }
    // ---- clean hit ----
    if (tgt.atk) tgt.cancelAttack(g);
    tgt.grabbedBy = null;
    // release anything this target was grabbing
    for (const o of g.fighters) if (o.grabbedBy === tgt) Combat.release(o);
    const freshCombo = !STUN_STATES.has(tgt.state) || tgt.combo.n === 0;
    if (freshCombo) { tgt.combo.n = 0; tgt.combo.dmg = 0; tgt.combo.limit = false; }
    tgt.combo.n++;
    const n = tgt.combo.n;
    const dScale = Math.max(0.3, 1 - 0.09 * (n - 1));
    const sScale = Math.max(0.45, 1 - 0.07 * (n - 1));
    const kScale = 1 + 0.035 * (n - 1);
    const mul = (att.slow > 0 ? 0.8 : 1) * (att.big > 0 ? 1.3 : 1) * (att.boss ? (att.bossMul || BOSS.dmgMul) : 1); // musical circle debuff reduces outgoing damage; MamyPoko's big form hits 30% harder; boss tuning
    const dmg = Math.max(0.5, h.dmg * dScale * mul);
    this.damage(att, tgt, dmg, h);
    tgt.combo.dmg += dmg;
    tgt.lastAttacker = att;
    // combo display (per attacker)
    att.comboShow = { n, dmg: tgt.combo.dmg, t: 90 };
    att.stats.maxCombo = Math.max(att.stats.maxCombo, n);
    // anti-infinite: hard cap forces a knockdown
    let kind = h.kind || 'hit';
    if (n >= 11 || tgt.combo.dmg >= 42) { kind = 'launch'; tgt.combo.limit = true; }
    const heavy = tgt.big > 0 ? 0.75 : tgt.boss ? 0.7 : 1; // big MamyPoko / the boss are pushed around less
    let kbx = (h.kb ? h.kb[0] : 3) * kScale * tgt.ch.weight * heavy;
    let kby = (h.kb ? h.kb[1] : 0) * kScale * tgt.ch.weight * heavy;
    if (tgt.combo.limit) { kbx = Math.max(kbx, 9); kby = Math.max(kby, 9); }
    const stun = Math.round((h.stun || 14) * sScale);
    tgt.facing = -dir;
    if (tgt.hp <= 0) {
      tgt.hp = 0; tgt.setState('ko'); tgt.vx = dir * Math.max(10, kbx); tgt.vy = -Math.max(10, kby); tgt.grounded = false;
      SFX.play('ko'); FX.shake(16); g.onKO(tgt, att);
    } else if (kind === 'launch' || kby > 6 || (!tgt.grounded && kind !== 'stun')) {
      tgt.setState('launched'); tgt.vx = dir * kbx; tgt.vy = -Math.max(kby, tgt.grounded ? 6 : 4); tgt.grounded = false; tgt.hitstun = stun;
    } else if (kind === 'stun') {
      tgt.setState('stunned'); tgt.hitstun = stun; tgt.vx = dir * kbx; if (!tgt.grounded) tgt.vy = Math.min(tgt.vy, -2);
    } else if (kind === 'knockdown') {
      tgt.setState('knockdown'); tgt.vx = dir * kbx; tgt.vy = 0; tgt.inv = 40; tgt.combo.n = 0; tgt.combo.dmg = 0;
    } else {
      tgt.setState('hitstun'); tgt.hitstun = stun; tgt.vx = dir * kbx; if (kby) { tgt.vy = -kby; tgt.grounded = false; }
    }
    const power = h.power || Math.min(10, h.dmg / 2);
    const hs = h.hitstop !== undefined ? h.hitstop : Math.round(3 + power * 0.8);
    att.hitstop = hs; tgt.hitstop = hs; tgt.flash = hs;
    const hx = opts.hx !== undefined ? opts.hx : tgt.x - dir * 12, hy = opts.hy !== undefined ? opts.hy : tgt.cy;
    FX.impact(hx, hy, power, h.color || att.ch.color);
    if (att.atk && att.atk.key === 'punch' && att.atk.m.hits && att.atk.m.hits.includes(h)) FX.flair(att.ch.id, hx, hy, dir);
    if (power >= 6) FX.shake(power * 1.4); else if (power >= 3) FX.shake(power * 0.8);
    SFX.play(h.sfx || ('punch_' + att.ch.id));
    return 'hit';
  },
  // attack category used for block damage reduction / guard damage
  category(att, h) {
    if (h.cat) return h.cat;
    if (att.atk && att.atk.key === 'punch' && att.atk.m.hits && att.atk.m.hits.includes(h)) return 'punch';
    if ((h.power || 0) >= 8 || h.dmg >= 12) return 'heavy';
    return 'skill';
  },
  blockHit(att, tgt, h, dir, g) {
    const cat = this.category(att, h);
    const mul = (att.slow > 0 ? 0.8 : 1) * (att.big > 0 ? 1.3 : 1);
    // consecutive blocked hits scale down like a combo does, so blocking a long string is never worse than eating it
    tgt.blockChain = FRAME - (tgt.lastBlockF || -999) < 40 ? (tgt.blockChain || 0) + 1 : 1; tgt.lastBlockF = FRAME;
    const chainScale = Math.max(0.3, 1 - 0.09 * (tgt.blockChain - 1));
    const dmg = h.dmg * (1 - GUARD.reduce[cat]) * mul * chainScale;
    const gd = h.guardBreak ? GUARD.max * 2 : h.dmg * GUARD.guardMul[cat];
    tgt.guard -= gd; tgt.guardDelay = GUARD.delay; tgt.lastAttacker = att;
    this.damage(att, tgt, dmg, h, true);
    if (tgt.guard <= 0) { this.breakGuard(att, tgt, dir, g); return 'hit'; } // Guard Break: the attacker may follow up
    tgt.setState('blockstun'); tgt.hitstun = Math.round((h.stun || 12) * GUARD.stunMul[cat]) + 4;
    tgt.vx = dir * (h.kb ? h.kb[0] : 4) * (cat === 'heavy' ? 0.8 : cat === 'multi' ? 1.15 : 0.55); // multi-hits push the blocker out, like they do on hit
    FX.sparks(tgt.x - dir * 10, tgt.cy, '#9be7ff', cat === 'heavy' ? 14 : 8, cat === 'heavy' ? 9 : 6, -dir);
    FX.ring(tgt.x + tgt.facing * 18, tgt.cy, '#9be7ff', cat === 'heavy' ? 70 : 40, 10, 3);
    SFX.play('block');
    att.hitstop = tgt.hitstop = cat === 'heavy' ? 7 : 4;
    return 'block';
  },
  breakGuard(att, tgt, dir, g) {
    tgt.guard = 0; tgt.guardLocked = true; tgt.guardDelay = GUARD.breakStun;
    if (tgt.atk) tgt.cancelAttack(g);
    tgt.setState('stunned'); tgt.hitstun = GUARD.breakStun; tgt.vx = dir * 4; tgt.inv = 0;
    tgt.combo.n = 1; tgt.combo.dmg = 0; tgt.lastAttacker = att;
    FX.label(tgt.cx, tgt.textY(18), 'GUARD BREAK!', '#ff7b54', 24);
    FX.ring(tgt.cx, tgt.cy, '#9be7ff', 120, 22, 8); FX.shake(10);
    for (let i = 0; i < 12; i++) { const p = FX.spawn('shard', tgt.x + tgt.facing * 18, tgt.cy + rand(-30, 30), rand(-6, 6), rand(-9, -2), 40, rand(8, 14), i % 2 ? '#9be7ff' : '#e8fbff', 0.45, 0.97, 2); if (p) { p.vr = rand(-0.4, 0.4); p.floor = true; } }
    SFX.play('heavy'); SFX.play('block');
    att.hitstop = tgt.hitstop = 9;
  },
  damage(att, tgt, dmg, h, chip) {
    if (tgt.shield > 0) { const a = Math.min(tgt.shield, dmg); tgt.shield -= a; dmg -= a; if (tgt.shield <= 0.01) { tgt.shield = 0; FX.ring(tgt.cx, tgt.cy, '#bfe6ff', 70, 12, 4); } if (dmg <= 0) { FX.dmgText(tgt.cx, tgt.textY(0), Math.round(a * 10) / 10 + '', '#bfe6ff', false); return; } } // transformation shield soaks damage first
    if (tgt.practiceInvincible) dmg = Math.min(dmg, Math.max(0, tgt.hp - 1));
    tgt.hp = Math.max(0, tgt.hp - dmg);
    att.stats.dmg += dmg;
    const r = Math.round(dmg * 10) / 10;
    FX.dmgText(tgt.cx, tgt.textY(0), chip ? r.toFixed(1) : (r % 1 ? r.toFixed(1) : String(r)), chip ? '#9be7ff' : dmg >= 12 ? '#ff5e5e' : dmg >= 6 ? '#ffb347' : '#fff', dmg >= 14);
    if (!chip) SFX.play('hurt');
  },
  // damage over time (burn, sound waves): no hitstun, no combo count, can still finish a fighter
  dot(att, tgt, dmg, g, color) {
    if (!tgt.alive || g.phase !== 'fight') return;
    if (tgt.shield > 0) { const a = Math.min(tgt.shield, dmg); tgt.shield -= a; dmg -= a; if (dmg <= 0) return; }
    if (tgt.practiceInvincible) dmg = Math.min(dmg, Math.max(0, tgt.hp - 1));
    if (att.boss) dmg *= (att.bossMul || BOSS.dmgMul);
    tgt.hp = Math.max(0, tgt.hp - dmg); att.stats.dmg += dmg; tgt.lastAttacker = att;
    FX.dmgText(tgt.cx, tgt.textY(0), (Math.round(dmg * 10) / 10).toFixed(1), color || '#ffb38a', false);
    if (tgt.hp <= 0) {
      if (tgt.atk) tgt.cancelAttack(g);
      tgt.setState('ko'); tgt.vx = sign(tgt.x - att.x) * 6 || 6; tgt.vy = -8; tgt.grounded = false;
      SFX.play('ko'); FX.shake(12); g.onKO(tgt, att);
    }
  },
  grab(att, tgt, g) {
    if (!tgt.alive || tgt.inv > 0 || tgt.team === att.team || tgt.state === 'grabbed' || tgt.state === 'knockdown' || tgt.state === 'getup') return false;
    if (tgt.atk) tgt.cancelAttack(g);
    for (const o of g.fighters) if (o.grabbedBy === tgt) Combat.release(o);
    if (!STUN_STATES.has(tgt.state)) { tgt.combo.n = 0; tgt.combo.dmg = 0; }
    tgt.setState('grabbed'); tgt.grabbedBy = att; tgt.vx = tgt.vy = 0; tgt.lastAttacker = att;
    SFX.play('grab'); return true;
  },
  release(tgt, vx = 0, vy = -4) {
    if (tgt.state !== 'grabbed' && tgt.state !== 'pinned') { tgt.grabbedBy = null; return; }
    tgt.grabbedBy = null; tgt.setState('launched'); tgt.vx = vx; tgt.vy = vy; tgt.grounded = false;
  }
};
