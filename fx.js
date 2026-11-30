// ===== VISUAL EFFECTS: pooled particles, shockwaves, cracks, damage numbers, shake =====
// Particles are recycled through a pool and removed in place (no per-frame array allocation).
// A soft budget keeps big brawls smooth: cosmetic puffs are thinned first, impact sparks last.
const FX_MAX = 600;        // hard cap on live particles
const FX_SOFT = 420;       // above this, low-priority particles are thinned out
const _rgbCache = new Map();
function toRGB(c) { // 'rgba(190,170,140,' -> 'rgb(190,170,140)' (cached, so puffs draw with globalAlpha instead of building strings)
  let v = _rgbCache.get(c);
  if (!v) { v = c.endsWith(',') ? c.replace('rgba', 'rgb').slice(0, -1) + ')' : c; _rgbCache.set(c, v); }
  return v;
}
const _fontCache = new Map();
const fontPx = (size, weight = 900) => { const k = weight * 1000 + Math.round(size); let f = _fontCache.get(k); if (!f) { f = `${weight} ${Math.round(size)}px "Baloo 2", system-ui, sans-serif`; _fontCache.set(k, f); } return f; };

const FX = {
  parts: [], pool: [], rings: [], cracks: [], texts: [], marks: [], shakeAmt: 0, flash: 0, view: null,
  clear() {
    for (const p of this.parts) this.pool.push(p);
    this.parts.length = 0; this.rings.length = 0; this.cracks.length = 0; this.texts.length = 0; this.marks.length = 0; this.shakeAmt = 0; this.flash = 0;
  },
  shake(a) { if (Settings.shake) this.shakeAmt = Math.max(this.shakeAmt, a); },
  // low-level spawn with positional args (no temporary object)
  spawn(type, x, y, vx, vy, life, size, color, g = 0, drag = 0.96, prio = 1) {
    const n = this.parts.length;
    if (n >= FX_MAX) return null;
    if (n > FX_SOFT && prio < 2 && Math.random() < (n - FX_SOFT) / (FX_MAX - FX_SOFT)) return null;
    const p = this.pool.pop() || {};
    p.type = type; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.life = life; p.max = life; p.size = size;
    p.color = type === 'puff' ? toRGB(color) : color; p.g = g; p.drag = drag; p.rot = 0; p.vr = 0; p.floor = false; p.glyph = null;
    this.parts.push(p); return p;
  },
  // object-style spawn kept for less frequent effects
  p(o) {
    const p = this.spawn(o.type || 'dot', o.x, o.y, o.vx || 0, o.vy || 0, o.life || 30, o.size || 4, o.color || '#fff', o.g || 0, o.drag !== undefined ? o.drag : 0.96, o.type === 'note' || o.type === 'shard' ? 2 : 1);
    if (p) { p.vr = o.vr || 0; p.floor = !!o.floor; p.glyph = o.glyph || null; }
  },
  sparks(x, y, color = '#ffe066', n = 10, spd = 9, dir = 0) {
    for (let i = 0; i < n; i++) {
      const a = dir ? (dir > 0 ? 0 : Math.PI) + rand(-0.9, 0.9) : rand(0, Math.PI * 2);
      const s = rand(spd * 0.4, spd);
      this.spawn('spark', x, y, Math.cos(a) * s, Math.sin(a) * s, randi(10, 20), rand(2, 4), color, 0, 0.96, 2);
    }
  },
  dust(x, y, n = 8, spread = 1) {
    for (let i = 0; i < n; i++) this.spawn('puff', x + rand(-15, 15) * spread, y - 4, rand(-3, 3) * spread, rand(-2.5, -0.5), randi(20, 40), rand(6, 14), 'rgba(190,170,140,', 0, 0.92, 1);
  },
  // floor range marker for area attacks (telegraphs exactly how far a wind-up will reach); capped, no allocation churn
  mark(x, y, r, color = '#fff', life = 20) { if (this.marks.length < 12) this.marks.push({ x, y, r, color, life, max: life }); },
  ring(x, y, color = '#fff', maxR = 80, life = 18, width = 6) { if (this.rings.length < 40) this.rings.push({ x, y, r: 4, maxR, life, max: life, color, width }); },
  impact(x, y, power, color) {
    this.sparks(x, y, color, 6 + power * 2, 5 + power * 1.2);
    this.ring(x, y, color, 20 + power * 8, 12, 3 + power * 0.4);
    this.spawn('star', x, y, 0, 0, 6, 14 + power * 4, '#fff', 0, 0.96, 2);
  },
  // signature punch impacts, one per character
  flair(id, x, y, dir) {
    if (id === 'minipi') { // electric zaps + tiny gear shards
      for (let i = 0; i < 4; i++) this.spawn('spark', x, y, dir * rand(3, 8), rand(-6, 6), 8, 2, '#7df9ff', 0, 0.85, 2);
      for (let i = 0; i < 3; i++) { const p = this.spawn('shard', x, y, dir * rand(1, 4), rand(-5, -2), 22, 6, '#9aa6b2', 0.4, 0.97, 2); if (p) p.vr = 0.4; }
    } else if (id === 'omelette') { // yolk-and-egg-white splats
      for (let i = 0; i < 7; i++) this.spawn('dot', x, y, dir * rand(1, 5), rand(-5, 0), 24, rand(3, 6), i % 2 ? '#ffc61a' : '#fffbe8', 0.35, 0.96, 2);
    } else if (id === 'conductor') { // musical notes
      for (let i = 0; i < 2; i++) { const p = this.spawn('note', x + rand(-8, 8), y - 10, dir * rand(0.5, 2), -rand(1.5, 3), 34, 18, i ? '#b388ff' : '#ffd166', 0, 0.98, 2); if (p) p.glyph = i ? '♫' : '♪'; }
    } else if (id === 'tuff') { // heavy dust burst + extra ring
      this.ring(x, y, '#ff9f1c', 55, 12, 6);
      for (let i = 0; i < 4; i++) this.spawn('puff', x, y, dir * rand(1, 4), rand(-2, 1), 22, rand(8, 12), 'rgba(255,190,140,', 0, 0.9, 2);
    } else if (id === 'gramps') { // sweat drops + a flutter of paper
      for (let i = 0; i < 4; i++) this.spawn('dot', x, y, dir * rand(1, 4), rand(-5, -1), 22, rand(2.5, 4), '#9fe3ff', 0.35, 0.96, 2);
      const p = this.spawn('shard', x, y - 6, dir * rand(1, 3), -rand(2, 4), 26, 7, '#fffbe8', 0.15, 0.97, 2); if (p) p.vr = 0.3;
    } else if (id === 'smiley' || id === 'claude') { // round bounce rings
      this.ring(x, y, id === 'smiley' ? '#ff7eb6' : '#d97757', 40, 10, 4);
    } else if (id === 'duck') { // feathers
      for (let i = 0; i < 4; i++) { const p = this.spawn('shard', x, y, dir * rand(0.5, 3), -rand(1, 4), 34, 6, i % 2 ? '#fff6c8' : '#ffe066', 0.08, 0.95, 2); if (p) p.vr = 0.15; }
    } else if (id === 'footballer') { // grass flecks + a blue swoosh ring
      this.ring(x, y, '#39a0ff', 34, 8, 3);
      for (let i = 0; i < 4; i++) this.spawn('dot', x, y, dir * rand(1, 4), rand(-4, -1), 20, rand(2, 3.5), i % 2 ? '#5fd36a' : '#2fa84f', 0.3, 0.96, 2);
    } else if (id === 'kung') { // speed lines
      for (let i = 0; i < 5; i++) this.spawn('spark', x - dir * 30, y + rand(-22, 22), dir * rand(10, 16), 0, 7, 2, '#c8ffe0', 0, 0.9, 2);
    }
  },
  crack(x, y, size = 1) {
    const lines = [];
    for (let i = 0; i < 6; i++) {
      const pts = [[x, y]]; let cx = x, cy = y, a = Math.PI + (i / 6) * Math.PI + rand(-0.2, 0.2);
      for (let s = 0; s < 4; s++) { cx += Math.cos(a) * rand(14, 28) * size; cy += Math.abs(Math.sin(a)) * rand(2, 6) * size; a += rand(-0.5, 0.5); pts.push([cx, cy]); }
      lines.push(pts);
    }
    this.cracks.push({ lines, life: 240, max: 240 });
    if (this.cracks.length > 12) this.cracks.shift();
  },
  dmgText(x, y, dmg, color = '#fff', big = false) {
    if (!Settings.damageNumbers) return;
    if (this.texts.length > 30) this.texts.shift();
    // stack on top of recent numbers at the same spot instead of overprinting them
    for (const t of this.texts) if (t.life > t.max - 24 && Math.abs(t.x - x) < 60 && Math.abs(t.y - y) < 26) y = t.y - 26;
    this.texts.push({ x: x + rand(-6, 6), y, vy: -2.2, life: 50, max: 50, text: dmg, color, size: big ? 34 : 22 + Math.min(14, +dmg || 0) });
  },
  label(x, y, text, color = '#fff', size = 20) {
    if (this.texts.length > 30) this.texts.shift();
    for (const t of this.texts) if (t.life > t.max - 24 && Math.abs(t.x - x) < 70 && Math.abs(t.y - y) < 24) y = t.y - 24;
    this.texts.push({ x, y, vy: -1.2, life: 55, max: 55, text, color, size }); },
  update() {
    const P = this.parts; let w = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      p.vx *= p.drag; p.vy = p.vy * p.drag + p.g; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      if (p.floor && p.y > WORLD.floor) { p.y = WORLD.floor; p.vy *= -0.4; p.vx *= 0.7; }
      if (--p.life > 0) P[w++] = p; else this.pool.push(p);
    }
    P.length = w;
    if (this.pool.length > 900) this.pool.length = 900;
    w = 0; for (const r of this.rings) { r.life--; r.r += (r.maxR - r.r) * 0.25; if (r.life > 0) this.rings[w++] = r; } this.rings.length = w;
    w = 0; for (const c of this.cracks) { if (--c.life > 0) this.cracks[w++] = c; } this.cracks.length = w;
    w = 0; for (const m of this.marks) { if (--m.life > 0) this.marks[w++] = m; } this.marks.length = w;
    w = 0; for (const t of this.texts) { t.y += t.vy; t.vy *= 0.95; if (--t.life > 0) this.texts[w++] = t; } this.texts.length = w;
    this.shakeAmt *= 0.86; if (this.shakeAmt < 0.3) this.shakeAmt = 0;
    if (this.flash > 0) this.flash--;
  },
  visible(x, y, m) { const v = this.view; return !v || (x > v.x1 - m && x < v.x2 + m && y > v.y1 - m && y < v.y2 + m); },
  drawFloor(ctx) {
    for (const m of this.marks) {
      const k = m.life / m.max, grow = Math.min(1, (m.max - m.life) / 6);
      ctx.globalAlpha = 0.18 * k; ctx.fillStyle = m.color; ctx.beginPath(); ctx.ellipse(m.x, m.y, m.r * grow, 18, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 0.85 * k; ctx.strokeStyle = m.color; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgb(40,30,25)';
    for (const c of this.cracks) {
      ctx.globalAlpha = 0.75 * Math.min(1, c.life / 60);
      ctx.beginPath();
      for (const l of c.lines) { ctx.moveTo(l[0][0], l[0][1]); for (let i = 1; i < l.length; i++) ctx.lineTo(l[i][0], l[i][1]); }
      ctx.stroke(); // one stroke per crack instead of one per line
    }
    ctx.globalAlpha = 1;
  },
  draw(ctx) {
    ctx.lineCap = 'round';
    for (const p of this.parts) {
      if (!this.visible(p.x, p.y, 40)) continue; // off-screen culling
      const a = p.life / p.max;
      switch (p.type) {
        case 'spark':
          ctx.strokeStyle = p.color; ctx.globalAlpha = a; ctx.lineWidth = p.size;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 2, p.y - p.vy * 2); ctx.stroke(); break;
        case 'puff':
          ctx.globalAlpha = a * 0.6; ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.6 - a * 0.6), 0, 6.2832); ctx.fill(); break;
        case 'star': {
          ctx.globalAlpha = a; ctx.fillStyle = p.color;
          const s = p.size * (1.3 - a * 0.3); ctx.beginPath();
          for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.35 : s, an = i * 0.7854; ctx.lineTo(p.x + Math.cos(an) * r, p.y + Math.sin(an) * r); }
          ctx.fill(); break;
        }
        case 'note':
          ctx.globalAlpha = a; ctx.fillStyle = p.color; ctx.font = fontPx(p.size, 700); ctx.textAlign = 'center';
          ctx.fillText(p.glyph || '♪', p.x, p.y); break;
        case 'shard': {
          ctx.globalAlpha = a; ctx.fillStyle = p.color;
          const c = Math.cos(p.rot), s = Math.sin(p.rot);
          ctx.setTransform(ctx._a * c, ctx._a * s, -ctx._a * s, ctx._a * c, ctx._e + p.x * ctx._a, ctx._f + p.y * ctx._a);
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
          ctx.setTransform(ctx._a, 0, 0, ctx._a, ctx._e, ctx._f); break;
        }
        default:
          ctx.globalAlpha = a; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.2832); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    for (const r of this.rings) {
      ctx.globalAlpha = r.life / r.max; ctx.strokeStyle = r.color; ctx.lineWidth = r.width * (r.life / r.max) + 1;
      ctx.beginPath(); ctx.ellipse(r.x, r.y, Math.max(0.5, r.r), Math.max(0.5, r.r * 0.8), 0, 0, 6.2832); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },
  drawTexts(ctx) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1a1030';
    for (const t of this.texts) {
      ctx.globalAlpha = Math.min(1, t.life / 20); ctx.font = fontPx(t.size);
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color; ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }
};
