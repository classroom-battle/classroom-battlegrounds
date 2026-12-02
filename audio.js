// ===== AUDIO: synthesized sound effects (no external files) =====
const SFX = (() => {
  let ctx = null, master = null, noiseBuf = null;
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
  }
  const ok = () => ctx && Settings.sound;
  function tone(freq, dur, type = 'sine', vol = 0.3, slideTo = null, delay = 0) {
    if (!ok()) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol * Settings.volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol = 0.3, filt = 1200, type = 'lowpass', delay = 0, q = 1) {
    if (!ok()) return;
    const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = filt; f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol * Settings.volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.02);
  }
  const lib = {
    // per-character punch whoosh/impact flavours
    swing: () => noise(0.08, 0.12, 2500, 'bandpass', 0, 0.8),
    punch_minipi: () => { tone(900, 0.06, 'square', 0.08, 300); noise(0.08, 0.3, 3000, 'highpass'); },
    punch_omelette: () => { tone(160, 0.12, 'sine', 0.35, 60); noise(0.12, 0.25, 600); },
    punch_conductor: () => { tone(1400, 0.05, 'triangle', 0.18, 900); noise(0.05, 0.2, 4000, 'highpass'); },
    punch_tuff: () => { tone(110, 0.18, 'sine', 0.5, 40); noise(0.15, 0.35, 500); },
    punch_kung: () => { tone(500, 0.04, 'square', 0.08, 200); noise(0.06, 0.3, 2000); },
    hurt: () => tone(320, 0.12, 'sawtooth', 0.08, 180),
    block: () => { tone(1800, 0.05, 'square', 0.06, 1200); noise(0.05, 0.15, 5000, 'highpass'); },
    jump: () => tone(300, 0.12, 'sine', 0.15, 600),
    land: () => noise(0.1, 0.18, 300),
    dodge: () => noise(0.18, 0.15, 1800, 'bandpass', 0, 2),
    robot: () => { for (let i = 0; i < 3; i++) tone(1200 + i * 300, 0.05, 'square', 0.05, null, i * 0.05); },
    robotHit: () => { tone(1800, 0.04, 'square', 0.05, 900); noise(0.04, 0.12, 6000, 'highpass'); },
    stomp: () => { tone(90, 0.25, 'sine', 0.5, 35); noise(0.2, 0.3, 400); },
    armExtend: () => tone(200, 0.25, 'sawtooth', 0.1, 700),
    slam: () => { tone(70, 0.4, 'sine', 0.6, 30); noise(0.35, 0.45, 350); },
    egg: () => { tone(500, 0.08, 'sine', 0.15, 900); },
    splat: () => { noise(0.12, 0.3, 900); tone(220, 0.08, 'sine', 0.15, 90); },
    tornado: () => noise(1.2, 0.18, 500, 'bandpass', 0, 3),
    fart: () => { tone(90, 0.35, 'sawtooth', 0.15, 55); },
    bigJump: () => tone(200, 0.35, 'sine', 0.2, 900),
    buttSlam: () => { tone(55, 0.5, 'sine', 0.7, 25); noise(0.5, 0.5, 300); },
    music: () => { [523, 659, 784].forEach((f, i) => tone(f, 0.25, 'triangle', 0.1, null, i * 0.06)); },
    stab: () => { tone(2000, 0.06, 'triangle', 0.12, 700); noise(0.06, 0.15, 3500, 'highpass'); },
    piano: () => { [261, 330, 392, 523].forEach(f => tone(f, 0.6, 'triangle', 0.09)); },
    explosion: () => { noise(0.7, 0.6, 700); tone(80, 0.5, 'sine', 0.5, 30); },
    charge: () => tone(150, 0.45, 'sawtooth', 0.08, 500),
    heavy: () => { tone(60, 0.35, 'sine', 0.7, 30); noise(0.3, 0.5, 600); },
    kick: () => { tone(260, 0.07, 'sine', 0.3, 90); noise(0.08, 0.25, 1500); },
    palm: () => { tone(45, 0.6, 'sine', 0.8, 25); noise(0.6, 0.55, 450); },
    grab: () => noise(0.1, 0.2, 800, 'bandpass'),
    rapid: () => { tone(600, 0.03, 'square', 0.05, 300); noise(0.03, 0.15, 2500); },
    ko: () => { tone(300, 0.8, 'sawtooth', 0.15, 60); noise(0.5, 0.3, 500); },
    victory: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'square', 0.07, null, i * 0.12)); tone(1046, 0.6, 'triangle', 0.12, null, 0.5); },
    defeat: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, 'triangle', 0.1, null, i * 0.18)); },
    ui: () => tone(700, 0.05, 'triangle', 0.08),
    select: () => { tone(600, 0.06, 'triangle', 0.1); tone(900, 0.08, 'triangle', 0.1, null, 0.06); },
    count: () => tone(440, 0.15, 'square', 0.08),
    go: () => tone(880, 0.35, 'square', 0.1),
    breakout: () => { tone(400, 0.2, 'triangle', 0.15, 1600); },
    // Update 03 characters
    punch_gramps: () => { tone(700, 0.05, 'triangle', 0.1, 350); noise(0.07, 0.25, 2200); },
    punch_smiley: () => { tone(140, 0.14, 'sine', 0.4, 55); noise(0.12, 0.3, 700); },
    punch_claude: () => { tone(660, 0.05, 'triangle', 0.08, 420); noise(0.06, 0.2, 2400); },
    punch_duck: () => { tone(820, 0.05, 'square', 0.06, 500); noise(0.06, 0.22, 2600, 'highpass'); },
    paper: () => { noise(0.12, 0.18, 6000, 'highpass'); tone(1200, 0.06, 'triangle', 0.05, 1800); },
    sweat: () => { tone(500, 0.18, 'sine', 0.12, 140); noise(0.12, 0.15, 900, 'bandpass', 0.03); },
    volley: () => { tone(220, 0.1, 'sine', 0.4, 90); noise(0.1, 0.35, 1800); },
    push: () => { tone(90, 0.3, 'sine', 0.6, 40); noise(0.25, 0.45, 900); },
    roll: () => { noise(0.35, 0.18, 400, 'lowpass'); tone(90, 0.3, 'triangle', 0.08, 70); },
    quack: () => { tone(620, 0.09, 'sawtooth', 0.08, 420); tone(560, 0.09, 'sawtooth', 0.07, 380, 0.11); },
    thud: () => { tone(50, 0.5, 'sine', 0.8, 25); noise(0.4, 0.6, 350); },
    // Update 04: THE FOOTBALLER
    punch_footballer: () => { tone(760, 0.05, 'triangle', 0.09, 420); noise(0.06, 0.22, 2400); },
    kick: () => { tone(180, 0.09, 'sine', 0.45, 70); noise(0.07, 0.3, 1500, 'bandpass'); },
    fireshot: () => { tone(120, 0.35, 'sawtooth', 0.12, 50); noise(0.4, 0.45, 900); tone(200, 0.12, 'sine', 0.5, 60); },
    whoosh: () => noise(0.22, 0.2, 1200, 'bandpass', 0, 0.9),
    summon: () => { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.18, 'triangle', 0.08, null, i * 0.07)); },
    // Update 06
    punch_yangzi: () => { tone(820, 0.05, 'square', 0.06, 500); noise(0.06, 0.22, 2600); },
    punch_mamypoko: () => { tone(300, 0.08, 'sine', 0.3, 160); noise(0.06, 0.2, 1400); },
    punch_love: () => { tone(900, 0.04, 'triangle', 0.08, 600); noise(0.05, 0.2, 3000); },
    pong: () => { tone(1900, 0.035, 'sine', 0.09, 1500); noise(0.02, 0.12, 6000, 'highpass'); }, // ping pong paddle / ball tock
    punch_chef: () => { tone(420, 0.06, 'triangle', 0.12, 260); noise(0.06, 0.22, 1800); },
    punch_yapper: () => { tone(260, 0.07, 'sawtooth', 0.06, 180); noise(0.07, 0.24, 1500); },
    sword: () => { noise(0.12, 0.25, 5000, 'highpass'); tone(1400, 0.12, 'sine', 0.06, 2200); },
    hatthrow: () => { noise(0.25, 0.16, 1600, 'bandpass', 0, 1.5); },
    salute: () => { [220, 220, 330].forEach((f, i) => tone(f, 0.16, 'sawtooth', 0.11, f * 0.9, i * 0.13)); noise(0.35, 0.25, 700, 'bandpass', 0.05); },
    headbutt: () => { tone(110, 0.16, 'sine', 0.6, 60); noise(0.1, 0.35, 900); },
    cotton: () => { noise(0.3, 0.12, 2500, 'lowpass'); tone(700, 0.12, 'sine', 0.05, 900); },
    transform: () => { [262, 330, 392, 523, 659].forEach((f, i) => tone(f, 0.2, 'triangle', 0.1, null, i * 0.08)); noise(0.6, 0.15, 3000, 'bandpass', 0.1); },
    spin: () => { noise(0.3, 0.16, 900, 'bandpass', 0, 3); },
    plate: () => { tone(1800, 0.08, 'triangle', 0.08, 1500); noise(0.08, 0.2, 3500, 'highpass'); },
    cheese: () => { tone(90, 0.3, 'sine', 0.5, 40); noise(0.5, 0.35, 500); tone(160, 0.25, 'sawtooth', 0.06, 70, 0.08); },
    splash: () => { noise(0.45, 0.4, 2200, 'bandpass', 0, 0.6); tone(240, 0.2, 'sine', 0.15, 120); },
    sizzle: () => noise(0.18, 0.1, 6000, 'highpass'),
    laugh: () => { [520, 480, 540, 470].forEach((f, i) => tone(f, 0.08, 'sawtooth', 0.06, f * 0.8, i * 0.1)); },
    clap: () => { noise(0.06, 0.45, 2200, 'bandpass', 0, 1.2); tone(150, 0.08, 'sine', 0.2, 80); },
    talk: () => { for (let i = 0; i < 6; i++) tone(240 + Math.random() * 260, 0.06, 'square', 0.035, null, i * 0.07); },
    boss: () => { tone(80, 0.9, 'sawtooth', 0.12, 50); tone(120, 0.9, 'square', 0.05, 60, 0.1); noise(0.8, 0.2, 400); },
    unlock: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, 'triangle', 0.1, null, i * 0.1)); }
  };
  function play(name) { try { if (lib[name]) lib[name](); } catch (e) {} }
  return { init, play, lib, tone, noise };
})();
