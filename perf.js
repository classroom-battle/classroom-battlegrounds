// ===== PERF: development performance monitor + adaptive render resolution =====
// Toggle with the ` (backquote) key or F3, or Settings > Performance monitor.
const Perf = {
  on: false, el: null,
  frames: 0, acc: 0, worst: 0, simMs: 0, renderMs: 0, simAcc: 0, renderAcc: 0, nextUpdate: 0,
  fps: 60, frameMs: 16.7, frameTimes: new Float32Array(120), fi: 0, slowStreak: 0, fastStreak: 0,
  init() {
    this.el = document.getElementById('perf');
    this.on = !!Settings.perf;
    this.el.style.display = this.on ? 'block' : 'none';
    window.addEventListener('keydown', e => { if (e.code === 'Backquote' || e.code === 'F3') { e.preventDefault(); this.toggle(); } });
  },
  toggle(v) {
    this.on = v === undefined ? !this.on : v; Settings.perf = this.on; Settings.save();
    this.el.style.display = this.on ? 'block' : 'none';
    const chk = document.getElementById('setPerf'); if (chk) chk.checked = this.on;
  },
  // called once per rAF with the real frame delta (ms) and cost of sim/render work (ms)
  record(dtMs, simMs, renderMs) {
    this.frames++; this.acc += dtMs; this.worst = Math.max(this.worst, dtMs);
    this.simAcc += simMs; this.renderAcc += renderMs;
    this.frameTimes[this.fi++ % 120] = simMs + renderMs;
    this.adapt(simMs + renderMs);
    const now = performance.now();
    if (now >= this.nextUpdate) {
      if (this.frames) {
        this.fps = Math.round(1000 * this.frames / this.acc); this.frameMs = this.acc / this.frames;
        this.simMs = this.simAcc / this.frames; this.renderMs = this.renderAcc / this.frames;
      }
      if (this.on) this.paint();
      this.frames = 0; this.acc = 0; this.simAcc = 0; this.renderAcc = 0; this.worstShown = this.worst; this.worst = 0;
      this.nextUpdate = now + 500;
    }
  },
  // Adaptive resolution: only lowers the backing-store resolution when the device
  // genuinely cannot keep up (sustained >13 ms of CPU work per frame), and restores it later.
  adapt(cost) {
    if (G.phase === 'menu') return;
    if (cost > 13) { this.slowStreak++; this.fastStreak = 0; } else { this.fastStreak++; this.slowStreak = Math.max(0, this.slowStreak - 1); }
    if (this.slowStreak > 90 && G.renderScale > 0.7) { G.renderScale = Math.max(0.7, G.renderScale - 0.1); G.resize(); this.slowStreak = 0; }
    else if (this.fastStreak > 600 && G.renderScale < 1) { G.renderScale = Math.min(1, G.renderScale + 0.1); G.resize(); this.fastStreak = 0; }
  },
  paint() {
    let proj = 0; for (const e of G.entities) if (e.isProjectile && !e.dead) proj++;
    this.el.textContent =
      `FPS ${this.fps}  frame ${this.frameMs.toFixed(1)}ms (worst ${(this.worstShown || 0).toFixed(1)})\n` +
      `sim ${this.simMs.toFixed(2)}ms  render ${this.renderMs.toFixed(2)}ms\n` +
      `fighters ${G.fighters.length}  entities ${G.entities.length}  projectiles ${proj}\n` +
      `particles ${FX.parts.length} (pool ${FX.pool.length})  rings ${FX.rings.length}  texts ${FX.texts.length}\n` +
      `resolution ${(G.dpr).toFixed(2)}x  canvas ${G.canvas.width}×${G.canvas.height}`;
  }
};
