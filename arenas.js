// ===== ARENAS: three selectable environments, each with its own layout, platforms, spawns,
// pre-rendered static background, and a lightweight animated layer (fans, steam, flag, crowd). =====
// Static scenery is painted once into an offscreen bitmap per arena (only the current arena is kept
// in memory). Animated details are drawn per frame from cached sprites, culled to the visible view.

const ARENA_BOUNDS = { ox: -400, oy: -500, w: 2600, h: 1500 }; // area covered by the background bitmap

const ARENAS = {
  // ---------------- 1. CLASSROOM 3/1 (the original arena) ----------------
  classroom: {
    name: 'Classroom 3/1', thai: 'ห้องเรียน ม.3/1',
    desc: 'The original arena: chalkboard, lockers and the teacher\'s shelf. Everyone fights on the classroom floor.',
    floor: 760, wallL: 40, wallR: 1760,
    decor: [{ x1: 300, x2: 560, y: 575 }, { x1: 1240, x2: 1500, y: 575 }, { x1: 760, x2: 1040, y: 430 }],
    platforms: [], // ground-only landing: scenery above is never solid
    spawns: { '1v1': [640, 1160], '2v2': [560, 380, 1240, 1420] },
    bg: '#2b2440',
    paint(g, P, WORLD) {
    const F = WORLD.floor;
    // ceiling & wall
    g.fillStyle = '#eadcbc'; g.fillRect(-500, -600, WORLD.w + 1000, F + 600);
    g.fillStyle = '#d9c9a5'; g.fillRect(-500, -600, WORLD.w + 1000, 520); // upper wall shade
    g.fillStyle = '#c4b28c'; g.fillRect(-500, -90, WORLD.w + 1000, 12); // cornice
    // ceiling fans
    for (const fx of [450, 1350]) {
      g.strokeStyle = '#6e6250'; g.lineWidth = 4; g.beginPath(); g.moveTo(fx, -90); g.lineTo(fx, -10); g.stroke();
    }
    // wainscot
    g.fillStyle = '#4f9a94'; g.fillRect(-500, F - 150, WORLD.w + 1000, 150);
    g.fillStyle = '#3f827d'; g.fillRect(-500, F - 156, WORLD.w + 1000, 8);
    // windows
    const win = (x) => {
      g.fillStyle = '#7d6a4f'; g.fillRect(x - 8, 110, 236, 330);
      const sky = g.createLinearGradient(0, 118, 0, 430); sky.addColorStop(0, '#7cc6ff'); sky.addColorStop(1, '#d8f1ff');
      g.fillStyle = sky; g.fillRect(x, 118, 220, 314);
      g.fillStyle = '#6dbb5c'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + 20 + i * 48, 400 - (i % 2) * 30, 46, 0, 7); g.fill(); }
      g.fillStyle = '#fff'; g.globalAlpha = 0.8; g.beginPath(); g.ellipse(x + 70, 170, 40, 14, 0, 0, 7); g.ellipse(x + 100, 160, 30, 14, 0, 0, 7); g.fill(); g.globalAlpha = 1;
      g.fillStyle = '#7d6a4f'; g.fillRect(x + 106, 118, 8, 314); g.fillRect(x, 270, 220, 8);
    };
    win(-180); win(1760);
    win(60); win(1520);
    // chalkboard
    g.fillStyle = '#7b5a3a'; g.fillRect(540, 120, 720, 300);
    g.fillStyle = '#25483a'; g.fillRect(556, 134, 688, 272);
    g.fillStyle = '#7b5a3a'; g.fillRect(530, 416, 740, 12);
    g.fillStyle = '#fff'; g.font = '700 34px "Baloo 2", system-ui'; g.textAlign = 'center'; g.globalAlpha = 0.85;
    g.fillText('CLASSROOM BATTLEGROUNDS', 900, 190);
    g.font = '24px "Baloo 2", system-ui'; g.globalAlpha = 0.6;
    g.fillText('E = mc²', 660, 260); g.fillText('x² + 2x − 8 = 0', 1110, 260); thaiText(g, 'ห้องเรียน ม.3/1', 900, 372, 24, '#fff', 500);
    g.strokeStyle = '#fff'; g.lineWidth = 3;
    // chalk stick figures fighting
    const stick = (x, d) => { g.beginPath(); g.arc(x, 290, 10, 0, 7); g.moveTo(x, 300); g.lineTo(x, 330); g.lineTo(x - 10, 350); g.moveTo(x, 330); g.lineTo(x + 10, 350); g.moveTo(x, 310); g.lineTo(x + 20 * d, 305); g.moveTo(x, 310); g.lineTo(x - 12 * d, 322); g.stroke(); };
    stick(860, 1); stick(940, -1);
    g.beginPath(); g.moveTo(892, 300); g.lineTo(906, 306); g.moveTo(895, 312); g.lineTo(908, 310); g.stroke();
    g.globalAlpha = 1;
    // clock
    g.fillStyle = '#fff'; g.strokeStyle = '#333'; g.lineWidth = 6; g.beginPath(); g.arc(900, 60, 34, 0, 7); g.fill(); g.stroke();
    g.lineWidth = 4; g.beginPath(); g.moveTo(900, 60); g.lineTo(900, 38); g.moveTo(900, 60); g.lineTo(916, 66); g.stroke();
    // posters
    const poster = (x, y, col, t) => { g.fillStyle = col; g.fillRect(x, y, 90, 120); g.globalAlpha = 1; thaiText(g, t, x + 45, y + 60, 18, '#fff', 700, 78); };
    poster(330, 190, '#ff8f5a', 'อ่านหนังสือ'); poster(1380, 190, '#8a7dff', 'SCIENCE');
    // lockers (left/right platforms)
    for (const p of P.slice(0, 2)) {
      const w = p.x2 - p.x1;
      g.fillStyle = '#5a6f8f'; g.fillRect(p.x1, p.y, w, F - p.y);
      for (let i = 0; i < 4; i++) {
        const lx = p.x1 + 6 + i * (w - 12) / 4;
        g.fillStyle = '#6d84a8'; g.fillRect(lx, p.y + 10, (w - 12) / 4 - 6, F - p.y - 18);
        g.fillStyle = '#4a5c78'; for (let k = 0; k < 4; k++) g.fillRect(lx + 10, p.y + 26 + k * 7, (w - 12) / 4 - 26, 3);
        g.fillStyle = '#d6dbe3'; g.fillRect(lx + (w - 12) / 4 - 18, p.y + 90, 4, 18);
      }
      g.fillStyle = '#3e4d66'; g.fillRect(p.x1 - 6, p.y - 6, w + 12, 14);
    }
    // wall shelf (top platform)
    const sp = P[2];
    g.fillStyle = '#8a5a34'; g.fillRect(sp.x1, sp.y, sp.x2 - sp.x1, 16);
    g.fillStyle = '#6b4224'; g.fillRect(sp.x1 + 20, sp.y + 16, 10, 40); g.fillRect(sp.x2 - 30, sp.y + 16, 10, 40);
    const books = ['#e8505b', '#f9d56e', '#14b1ab', '#7c73e6', '#f3825f'];
    // floor
    const fl = g.createLinearGradient(0, F, 0, F + 240); fl.addColorStop(0, '#c99a6b'); fl.addColorStop(1, '#a87b52');
    g.fillStyle = fl; g.fillRect(-500, F, WORLD.w + 1000, 240);
    g.strokeStyle = 'rgba(90,55,30,.35)'; g.lineWidth = 2;
    for (let x = -500; x < WORLD.w + 500; x += 90) { g.beginPath(); g.moveTo(x, F); g.lineTo(x - 60, F + 240); g.stroke(); }
    for (let y = F + 40; y < F + 240; y += 50) { g.beginPath(); g.moveTo(-500, y); g.lineTo(WORLD.w + 500, y); g.stroke(); }
    g.fillStyle = '#7a5434'; g.fillRect(-500, F - 4, WORLD.w + 1000, 8);
    // arena walls (pillars)
    for (const wx of [WORLD.wallL - 40, WORLD.wallR]) {
      g.fillStyle = '#b9a47f'; g.fillRect(wx, -600, 40, F + 600);
      g.fillStyle = '#a28e69'; g.fillRect(wx + 30, -600, 10, F + 600);
    }
    // books on the shelf are static, so they are baked into the background bitmap
    for (let i = 0; i < 9; i++) { g.fillStyle = books[i % 5]; g.fillRect(sp.x1 + 40 + i * 14 + (i > 4 ? 90 : 0), sp.y - 36 + (i % 3) * 4, 12, 36 - (i % 3) * 4); }
    },
    fans: [450, 1350]
  },

  // ---------------- 2. SCHOOL CAFETERIA ----------------
  cafeteria: {
    name: 'School Cafeteria', thai: 'โรงอาหาร',
    desc: 'Noodle stalls, chicken rice and pink-milk drinks, with steel dining tables and a drinks cooler in the middle.',
    floor: 760, wallL: 40, wallR: 1760,
    decor: [{ x1: 320, x2: 600, y: 640 }, { x1: 1200, x2: 1480, y: 640 }, { x1: 790, x2: 1010, y: 470 }],
    platforms: [], // ground-only landing: scenery above is never solid
    spawns: { '1v1': [660, 1140], '2v2': [650, 220, 1150, 1580] },
    bg: '#30263a',
    paint(g, P, W) { paintCafeteria(g, P, W); },
    fans: [300, 900, 1500],
    steam: [[205, 545], [575, 545], [1235, 545]]
  },

  // ---------------- 3. SCHOOL ASSEMBLY GROUND ----------------
  assembly: {
    name: 'School Assembly Ground', thai: 'ลานเข้าแถว',
    desc: 'Morning assembly at the flagpole, with the whole school lined up behind you. A wide, open courtyard.',
    floor: 760, wallL: 40, wallR: 1760,
    decor: [{ x1: 770, x2: 1030, y: 655 }, { x1: 250, x2: 430, y: 700 }, { x1: 1370, x2: 1550, y: 700 }],
    platforms: [], // ground-only landing: scenery above is never solid
    spawns: { '1v1': [620, 1180], '2v2': [600, 140, 1200, 1660] },
    bg: '#8fcfff',
    paint(g, P, W) { paintAssembly(g, P, W); },
    flag: { x: 900, top: 330, base: 600 },
    crowd: true
  }
};
const ARENA_ORDER = ['classroom', 'cafeteria', 'assembly'];

// ---------------- shared painting helpers ----------------
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// Environment text: centered on (x, cy) = the middle of its sign. Thai strings use a real Thai font
// first (Mitr, then the system Thai font) — when a Latin-only font is listed first, Safari centers the
// text with the wrong width and Thai signs drift to the right. maxW shrinks text to fit its board.
const THAI_RE = /[\u0E00-\u0E7F]/;
function envFont(t, size, weight) {
  return THAI_RE.test(t)
    ? `${Math.min(weight, 700)} ${size}px "Mitr", "Thonburi", "Leelawadee UI", "Noto Sans Thai", sans-serif`
    : `${weight} ${size}px "Baloo 2", system-ui, sans-serif`;
}
// Safari's canvas mis-centres Thai text (textAlign 'center' / measureText are wrong for it), so sign text
// never relies on them: it is drawn LEFT-aligned on a scratch canvas, the true ink edges are found from
// the pixels, and that exact patch is copied centred onto (x, cy). Runs only while painting the static
// arena bitmap (a few dozen strings once per arena), never per frame.
const _signCanvas = document.createElement('canvas');
_signCanvas.width = 1600; _signCanvas.height = 160;
const _signCtx = _signCanvas.getContext('2d', { willReadFrequently: true });
function inkBounds(q, w, h) {
  const d = q.getImageData(0, 0, w, h).data;
  let x1 = w, x2 = -1, y1 = h, y2 = -1;
  for (let y = 0; y < h; y++) {
    const row = y * w * 4;
    for (let x = 0; x < w; x++) if (d[row + x * 4 + 3] > 20) { if (x < x1) x1 = x; if (x > x2) x2 = x; if (y < y1) y1 = y; if (y > y2) y2 = y; }
  }
  return x2 < 0 ? null : { x1, x2, y1, y2 };
}
function thaiText(g, t, x, cy, size, color, weight = 800, maxW = 0) {
  const c = _signCanvas, q = _signCtx, X0 = 40, BASE = 110;
  let fs = size;
  for (let pass = 0; pass < 3; pass++) {
    q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, c.width, c.height);
    q.font = envFont(t, fs, weight); q.textAlign = 'left'; q.textBaseline = 'alphabetic'; q.fillStyle = color;
    q.fillText(t, X0, BASE);
    const b = inkBounds(q, c.width, c.height);
    if (!b) return;
    const w = b.x2 - b.x1 + 1, h = b.y2 - b.y1 + 1;
    if (maxW && w > maxW && pass < 2) { fs = Math.max(8, Math.floor(fs * maxW / w * 0.98)); continue; }
    // horizontal: centre the real ink; vertical: keep a common baseline (so lines with/without Thai
    // tone marks sit on the same line) placed where a centred line of this size belongs
    const baseline = cy + fs * 0.34;
    g.drawImage(c, b.x1, b.y1, w, h, x - w / 2, baseline - (BASE - b.y1), w, h);
    return;
  }
}

// ---------------- CAFETERIA painter ----------------
function paintCafeteria(g, P, W) {
  const F = W.floor, L = -400, R = 2200;
  // ceiling + upper wall
  g.fillStyle = '#efe6d2'; g.fillRect(L, -500, R - L, F + 500);
  g.fillStyle = '#d9cdb2'; g.fillRect(L, -500, R - L, 430);
  g.fillStyle = '#c2b493'; g.fillRect(L, -80, R - L, 12);
  // structural columns
  for (const cx of [-140, 900, 1940]) { g.fillStyle = '#d4c6a4'; g.fillRect(cx - 34, -70, 68, F + 70); g.fillStyle = '#bfb08c'; g.fillRect(cx + 20, -70, 14, F + 70); }
  // fluorescent tube lights with soft light pools
  for (let x = -250; x < 2150; x += 300) {
    const pool = g.createRadialGradient(x, -40, 10, x, 80, 360); pool.addColorStop(0, 'rgba(255,255,240,.55)'); pool.addColorStop(1, 'rgba(255,255,240,0)');
    g.fillStyle = pool; g.fillRect(x - 360, -60, 720, 520);
    g.fillStyle = '#9aa0a8'; g.fillRect(x - 70, -62, 140, 8); g.fillStyle = '#fbfff4'; g.fillRect(x - 64, -55, 128, 7);
  }
  // school banner
  g.fillStyle = '#1d3d8f'; rr(g, 640, -20, 520, 70, 10); g.fill();
  thaiText(g, 'โรงอาหาร · SCHOOL CAFETERIA', 900, 15, 34, '#ffd23f', 800, 490);
  // lower wall tiles (typical white/green ceramic tiles)
  g.fillStyle = '#e8f2ee'; g.fillRect(L, F - 260, R - L, 260);
  g.strokeStyle = 'rgba(120,160,150,.35)'; g.lineWidth = 2;
  for (let y = F - 260; y < F; y += 26) { g.beginPath(); g.moveTo(L, y); g.lineTo(R, y); g.stroke(); }
  for (let x = L; x < R; x += 26) { g.beginPath(); g.moveTo(x, F - 260); g.lineTo(x, F); g.stroke(); }
  g.fillStyle = '#3f8f7a'; g.fillRect(L, F - 266, R - L, 8);

  // ---- food stalls ----
  const stalls = [
    { x: 80, w: 250, name: 'ก๋วยเตี๋ยว', en: 'NOODLES', c1: '#e63946', c2: '#fff', menu: ['เส้นเล็ก ฿30', 'เส้นใหญ่ ฿30', 'บะหมี่ ฿35'], food: 'pots' },
    { x: 450, w: 250, name: 'ข้าวมันไก่', en: 'CHICKEN RICE', c1: '#f4a261', c2: '#fff7e6', menu: ['ธรรมดา ฿35', 'พิเศษ ฿45', 'ไก่ทอด ฿40'], food: 'chicken' },
    { x: 1110, w: 250, name: 'ข้าวราดแกง', en: 'CURRY & RICE', c1: '#2a9d8f', c2: '#f1faee', menu: ['1 อย่าง ฿30', '2 อย่าง ฿40', 'ไข่ดาว ฿10'], food: 'curry' },
    { x: 1480, w: 260, name: 'เครื่องดื่ม', en: 'DRINKS', c1: '#7b2cbf', c2: '#f8edff', menu: ['นมชมพู ฿15', 'ชาเย็น ฿20', 'น้ำแดง ฿10'], food: 'drinks' }
  ];
  for (const s of stalls) {
    const top = F - 420, cx = s.x + s.w / 2;
    // stall frame
    g.fillStyle = '#c9ced6'; g.fillRect(s.x, top + 40, s.w, 380);
    g.fillStyle = '#aeb5bf'; g.fillRect(s.x, top + 40, 10, 380); g.fillRect(s.x + s.w - 10, top + 40, 10, 380);
    // striped awning
    for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? s.c2 : s.c1; g.fillRect(s.x - 12 + i * (s.w + 24) / 10, top, (s.w + 24) / 10 + 1, 44); }
    g.fillStyle = s.c1; for (let i = 0; i < 10; i++) { g.beginPath(); g.arc(s.x - 12 + (i + 0.5) * (s.w + 24) / 10, top + 44, (s.w + 24) / 20, 0, Math.PI); g.fill(); }
    // name sign
    g.fillStyle = '#fffdf5'; rr(g, s.x + 20, top - 58, s.w - 40, 52, 10); g.fill();
    g.strokeStyle = s.c1; g.lineWidth = 4; g.stroke();
    thaiText(g, s.name, cx, top - 32, 28, s.c1, 800, s.w - 64);
    // menu board
    g.fillStyle = '#2b3a2f'; rr(g, s.x + 28, top + 70, s.w - 56, 104, 8); g.fill();
    g.strokeStyle = '#8a5a34'; g.lineWidth = 5; g.stroke();
    thaiText(g, s.en, cx, top + 89, 15, '#ffd166', 700, s.w - 80);
    s.menu.forEach((m, i) => thaiText(g, m, cx, top + 113 + i * 22, 17, '#f5f5f5', 500, s.w - 80));
    // counter with glass display
    const cy = F - 150;
    g.fillStyle = '#d8dde4'; g.fillRect(s.x - 6, cy, s.w + 12, 150);
    g.fillStyle = '#b6bec8'; g.fillRect(s.x - 6, cy, s.w + 12, 12);
    g.fillStyle = 'rgba(190,230,255,.45)'; g.fillRect(s.x + 10, cy - 70, s.w - 20, 70);
    g.strokeStyle = '#8f9aa6'; g.lineWidth = 3; g.strokeRect(s.x + 10, cy - 70, s.w - 20, 70);
    // food displays
    if (s.food === 'pots') {
      for (const px of [s.x + 55, s.x + 125, s.x + 195]) {
        g.fillStyle = '#9aa3ad'; rr(g, px - 30, cy - 62, 60, 56, 8); g.fill(); g.fillStyle = '#c4ccd4'; g.fillRect(px - 32, cy - 66, 64, 8);
        g.fillStyle = '#e9d8a6'; g.beginPath(); g.ellipse(px, cy - 62, 26, 5, 0, 0, 7); g.fill();
      }
      g.fillStyle = '#f4d35e'; for (let i = 0; i < 6; i++) { g.fillRect(s.x + 30 + i * 32, cy - 20, 24, 10); }
    } else if (s.food === 'chicken') {
      for (let i = 0; i < 3; i++) { g.fillStyle = '#f2c57c'; g.beginPath(); g.ellipse(s.x + 60 + i * 66, cy - 30, 26, 16, 0, 0, 7); g.fill(); g.fillStyle = '#d68c45'; g.beginPath(); g.ellipse(s.x + 60 + i * 66, cy - 36, 18, 8, 0, 0, 7); g.fill(); }
      g.fillStyle = '#7a3e1d'; g.fillRect(s.x + 200, cy - 64, 6, 50); g.fillRect(s.x + 180, cy - 64, 46, 6);
    } else if (s.food === 'curry') {
      const cols = ['#e76f51', '#2a9d8f', '#e9c46a', '#9c6644', '#f4a261'];
      for (let i = 0; i < 5; i++) { g.fillStyle = '#eef1f4'; g.fillRect(s.x + 20 + i * 44, cy - 34, 38, 28); g.fillStyle = cols[i]; g.fillRect(s.x + 24 + i * 44, cy - 30, 30, 18); }
    } else {
      const jugs = [['#ff8fb1', 'นมชมพู'], ['#e76f51', 'ชาเย็น'], ['#d62828', 'น้ำแดง'], ['#52b788', 'น้ำเขียว']];
      jugs.forEach(([c, t], i) => {
        const jx = s.x + 40 + i * 58;
        g.fillStyle = 'rgba(255,255,255,.6)'; rr(g, jx - 22, cy - 66, 44, 60, 8); g.fill();
        g.fillStyle = c; rr(g, jx - 18, cy - 46, 36, 38, 6); g.fill();
        g.fillStyle = '#555'; g.fillRect(jx - 4, cy - 8, 8, 6);
        thaiText(g, t, jx, cy - 76, 11, '#4a2a6a', 600, 54);
      });
      for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(s.x + 20 + i * 28, cy + 20, 18, 22); g.fillStyle = ['#ff8fb1', '#e76f51', '#d62828', '#52b788'][i % 4]; g.fillRect(s.x + 20 + i * 28, cy + 30, 18, 12); }
    }
    // trays stacked on counter
    g.fillStyle = '#c0c7cf'; for (let i = 0; i < 4; i++) g.fillRect(s.x + s.w - 70, cy - 10 - i * 5, 60, 4);
  }
  // ---- central drinks cooler (platform) ----
  const cp = P[2];
  g.fillStyle = '#e8eef5'; rr(g, cp.x1, cp.y, cp.x2 - cp.x1, F - cp.y, 10); g.fill();
  g.fillStyle = '#1d6fb8'; g.fillRect(cp.x1, cp.y, cp.x2 - cp.x1, 34);
  thaiText(g, 'เย็นชื่นใจ', (cp.x1 + cp.x2) / 2, cp.y + 17, 22, '#fff', 700, cp.x2 - cp.x1 - 24);
  g.fillStyle = 'rgba(170,220,255,.6)'; g.fillRect(cp.x1 + 16, cp.y + 46, cp.x2 - cp.x1 - 32, F - cp.y - 70);
  for (let sh = 0; sh < 5; sh++) {
    const sy = cp.y + 80 + sh * 46;
    g.fillStyle = '#9fb3c8'; g.fillRect(cp.x1 + 16, sy + 26, cp.x2 - cp.x1 - 32, 4);
    for (let b = 0; b < 8; b++) { g.fillStyle = ['#ff8fb1', '#52b788', '#ffd166', '#e63946', '#fff'][(b + sh) % 5]; rr(g, cp.x1 + 26 + b * 23, sy - 4, 14, 30, 4); g.fill(); }
  }
  g.fillStyle = '#c0c9d4'; g.fillRect(cp.x2 - 30, cp.y + 120, 8, 90);
  // ---- background dining tables (decor) ----
  const steelTable = (x, w, y, scale = 1) => {
    g.fillStyle = '#7f8b98'; g.fillRect(x + 12 * scale, y + 10 * scale, 8 * scale, F - y - 10 * scale); g.fillRect(x + w - 20 * scale, y + 10 * scale, 8 * scale, F - y - 10 * scale);
    g.fillStyle = '#d5dde6'; rr(g, x, y, w, 14 * scale, 4); g.fill(); g.fillStyle = '#aab5c1'; g.fillRect(x, y + 10 * scale, w, 5 * scale);
  };
  // ---- foreground long tables (platforms) with benches, trays and cups ----
  for (const p of P.slice(0, 2)) {
    const w = p.x2 - p.x1;
    // benches
    g.fillStyle = '#5c6b7a'; g.fillRect(p.x1 - 20, F - 54, w + 40, 12); g.fillRect(p.x1, F - 42, 8, 42); g.fillRect(p.x2 - 8, F - 42, 8, 42);
    // legs
    g.fillStyle = '#6c7a89'; g.fillRect(p.x1 + 20, p.y + 16, 12, F - p.y - 16); g.fillRect(p.x2 - 32, p.y + 16, 12, F - p.y - 16);
    g.fillStyle = '#8796a6'; g.fillRect(p.x1 + 20, (p.y + F) / 2, w - 40, 8);
    // stainless top
    const tg = g.createLinearGradient(0, p.y, 0, p.y + 18); tg.addColorStop(0, '#f2f6fa'); tg.addColorStop(1, '#aebccb');
    g.fillStyle = tg; rr(g, p.x1 - 8, p.y, w + 16, 18, 5); g.fill();
    // trays & cups
    for (let i = 0; i < 3; i++) {
      const tx = p.x1 + 24 + i * (w - 48) / 3;
      g.fillStyle = '#b8c2cc'; rr(g, tx, p.y - 7, 56, 7, 2); g.fill();
      g.fillStyle = ['#f4a261', '#e9c46a', '#e76f51'][i]; g.beginPath(); g.ellipse(tx + 18, p.y - 8, 10, 4, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(tx + 38, p.y - 20, 10, 14); g.fillStyle = '#ff8fb1'; g.fillRect(tx + 38, p.y - 13, 10, 7);
    }
  }
  // ---- trash bins (Thai colour-coded recycling) ----
  const bins = [['#2a9d8f', 'เปียก'], ['#ffd166', 'รีไซเคิล'], ['#1d6fb8', 'ทั่วไป'], ['#e63946', 'อันตราย']];
  for (const [bx, i] of [[-180, 0], [-120, 1], [1960, 2], [2020, 3]]) {
    const [c, t] = bins[i];
    g.fillStyle = c; rr(g, bx - 24, F - 86, 48, 86, 6); g.fill();
    g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(bx - 26, F - 92, 52, 10);
    thaiText(g, t, bx, F - 43, 12, '#fff', 600, 42);
  }
  // decorative bunting
  for (let x = -380; x < 2180; x += 36) {
    g.fillStyle = ['#e63946', '#ffd166', '#2a9d8f', '#1d6fb8', '#ff8fb1'][((x + 400) / 36 | 0) % 5];
    const y = -66 + Math.sin(x / 120) * 10 + 14;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30, y); g.lineTo(x + 15, y + 26); g.closePath(); g.fill();
  }
  g.strokeStyle = '#8a7b5c'; g.lineWidth = 2; g.beginPath(); for (let x = -380; x < 2180; x += 12) { const y = -52 + Math.sin(x / 120) * 10; x === -380 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
  // clock + poster
  g.fillStyle = '#fff'; g.strokeStyle = '#333'; g.lineWidth = 5; g.beginPath(); g.arc(1630, 90, 30, 0, 7); g.fill(); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.moveTo(1630, 90); g.lineTo(1630, 70); g.moveTo(1630, 90); g.lineTo(1644, 96); g.stroke();
  g.fillStyle = '#ffd166'; rr(g, 120, 40, 200, 110, 10); g.fill(); thaiText(g, 'ทานให้หมด', 220, 78, 28, '#7a3e1d', 700, 180); thaiText(g, 'ไม่เหลือทิ้ง', 220, 114, 22, '#7a3e1d', 600, 180);
  // floor: polished terrazzo
  const fl = g.createLinearGradient(0, F, 0, F + 240); fl.addColorStop(0, '#cfc6b8'); fl.addColorStop(1, '#b3a999');
  g.fillStyle = fl; g.fillRect(L, F, R - L, 240);
  g.fillStyle = 'rgba(90,80,70,.18)'; for (let i = 0; i < 500; i++) { const x = L + ((i * 977) % (R - L)), y = F + ((i * 613) % 240); g.fillRect(x, y, 3, 2); }
  g.strokeStyle = 'rgba(80,70,60,.25)'; g.lineWidth = 2;
  for (let x = L; x < R; x += 120) { g.beginPath(); g.moveTo(x, F); g.lineTo(x - 70, F + 240); g.stroke(); }
  g.fillStyle = '#8d7f6c'; g.fillRect(L, F - 4, R - L, 8);
  // arena boundary pillars
  for (const wx of [W.wallL - 40, W.wallR]) { g.fillStyle = '#cbbd99'; g.fillRect(wx, -500, 40, F + 500); g.fillStyle = '#b3a37e'; g.fillRect(wx + 30, -500, 10, F + 500); }
}

// ---------------- ASSEMBLY GROUND painter ----------------
function paintAssembly(g, P, W) {
  const F = W.floor, L = -400, R = 2200, H = 560; // H = horizon (base of the buildings)
  // morning sky
  const sky = g.createLinearGradient(0, -500, 0, H); sky.addColorStop(0, '#6fb8ff'); sky.addColorStop(0.7, '#bfe3ff'); sky.addColorStop(1, '#ffe9c4');
  g.fillStyle = sky; g.fillRect(L, -500, R - L, H + 500);
  // low morning sun
  const sun = g.createRadialGradient(1650, 120, 10, 1650, 120, 220); sun.addColorStop(0, 'rgba(255,250,220,1)'); sun.addColorStop(0.2, 'rgba(255,236,170,.9)'); sun.addColorStop(1, 'rgba(255,236,170,0)');
  g.fillStyle = sun; g.fillRect(1430, -100, 440, 440);
  // clouds
  g.fillStyle = 'rgba(255,255,255,.85)';
  for (const [x, y, s] of [[200, 40, 1], [700, -40, 1.3], [1200, 70, 0.9], [-200, 120, 1.1], [1900, -10, 1]]) { g.beginPath(); g.ellipse(x, y, 90 * s, 26 * s, 0, 0, 7); g.ellipse(x + 50 * s, y - 16 * s, 60 * s, 26 * s, 0, 0, 7); g.ellipse(x - 50 * s, y - 6 * s, 50 * s, 20 * s, 0, 0, 7); g.fill(); }
  // distant trees
  for (let x = L; x < R; x += 70) { g.fillStyle = x % 140 ? '#5aa469' : '#4c9460'; g.beginPath(); g.arc(x, H - 250 + Math.sin(x) * 14, 60, 0, 7); g.fill(); }
  // school buildings (3 storeys, open corridors, Thai-style roofs)
  const building = (x, w, floors) => {
    const fh = 92, top = H - floors * fh;
    // roof
    g.fillStyle = '#c4452d'; g.beginPath(); g.moveTo(x - 30, top); g.lineTo(x + w / 2, top - 70); g.lineTo(x + w + 30, top); g.closePath(); g.fill();
    g.fillStyle = '#a3361f'; g.beginPath(); g.moveTo(x - 30, top); g.lineTo(x + w + 30, top); g.lineTo(x + w + 18, top + 12); g.lineTo(x - 18, top + 12); g.closePath(); g.fill();
    g.strokeStyle = '#ffd166'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 30, top); g.lineTo(x - 44, top - 22); g.moveTo(x + w + 30, top); g.lineTo(x + w + 44, top - 22); g.stroke(); // chofa-like tips
    // walls
    g.fillStyle = '#f6e7c1'; g.fillRect(x, top + 12, w, floors * fh - 12);
    for (let f = 0; f < floors; f++) {
      const fy = top + 12 + f * fh;
      g.fillStyle = '#e8d3a3'; g.fillRect(x, fy + fh - 18, w, 18); // corridor slab
      g.fillStyle = '#7d5a3c'; for (let d = x + 30; d < x + w - 40; d += 90) { g.fillRect(d, fy + 22, 36, fh - 42); } // classroom doors
      g.fillStyle = '#9fd3f2'; for (let d = x + 72; d < x + w - 40; d += 90) { g.fillRect(d, fy + 26, 30, 28); }
      g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, fy + fh - 34); g.lineTo(x + w, fy + fh - 34); g.stroke(); // railing
      for (let r = x; r < x + w; r += 14) { g.beginPath(); g.moveTo(r, fy + fh - 34); g.lineTo(r, fy + fh - 18); g.stroke(); }
    }
    // columns
    g.fillStyle = '#efdcae'; for (let c = x; c <= x + w; c += 180) g.fillRect(c - 6, top + 12, 12, floors * fh - 12);
  };
  building(-380, 820, 3); building(1180, 1000, 3);
  // central hall with school name
  g.fillStyle = '#fbefcf'; g.fillRect(500, H - 300, 800, 300);
  g.fillStyle = '#c4452d'; g.beginPath(); g.moveTo(470, H - 300); g.lineTo(900, H - 420); g.lineTo(1330, H - 300); g.closePath(); g.fill();
  g.fillStyle = '#1d3d8f'; rr(g, 610, H - 280, 580, 64, 10); g.fill();
  thaiText(g, 'โรงเรียนมัธยมวิทยา', 900, H - 248, 36, '#ffd23f', 700, 540);
  g.fillStyle = '#7d5a3c'; for (let d = 560; d < 1260; d += 110) g.fillRect(d, H - 180, 60, 180);
  // portrait-shaped notice boards & a covered walkway
  g.fillStyle = '#3d5a80'; g.fillRect(-380, H - 40, R + 380, 40);
  // courtyard ground (concrete, slight perspective)
  const ground = g.createLinearGradient(0, H, 0, F + 240); ground.addColorStop(0, '#d8d2c4'); ground.addColorStop(1, '#bcb3a1');
  g.fillStyle = ground; g.fillRect(L, H, R - L, F + 240 - H);
  g.strokeStyle = 'rgba(110,100,85,.25)'; g.lineWidth = 2;
  for (let y = H + 30; y < F + 240; y += 42) { g.beginPath(); g.moveTo(L, y); g.lineTo(R, y); g.stroke(); }
  for (let x = L; x < R + 600; x += 160) { g.beginPath(); g.moveTo(x, H); g.lineTo(x - (x - 900) * 0.55, F + 240); g.stroke(); }
  // painted assembly lines (where each class lines up)
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 4;
  for (let i = 0; i < 4; i++) { const y = 588 + i * 18; g.beginPath(); g.moveTo(L, y); g.lineTo(R, y); g.stroke(); }
  // front fighting-zone line
  g.strokeStyle = 'rgba(255,210,63,.9)'; g.lineWidth = 6; g.beginPath(); g.moveTo(L, F - 2); g.lineTo(R, F - 2); g.stroke();
  // flagpole plinth (behind crowd gap)
  g.fillStyle = '#f3f3ef'; g.beginPath(); g.ellipse(900, 606, 92, 18, 0, 0, 7); g.fill();
  g.fillStyle = '#dcdcd4'; g.fillRect(808, 590, 184, 16); g.fillStyle = '#f3f3ef'; g.fillRect(830, 576, 140, 16);
  // pole
  const pg = g.createLinearGradient(892, 0, 908, 0); pg.addColorStop(0, '#d9dde2'); pg.addColorStop(0.5, '#ffffff'); pg.addColorStop(1, '#a9b1ba');
  g.fillStyle = pg; g.fillRect(894, 330, 12, 250);
  g.fillStyle = '#ffd166'; g.beginPath(); g.arc(900, 326, 10, 0, 7); g.fill();
  // low stage (platform 0) — teachers' podium in front of the pole
  const st = P[0];
  g.fillStyle = '#8c2f39'; g.fillRect(st.x1, st.y, st.x2 - st.x1, F - st.y);
  g.fillStyle = '#b23a48'; g.fillRect(st.x1 - 6, st.y - 6, st.x2 - st.x1 + 12, 14);
  g.fillStyle = '#ffd166'; for (let x = st.x1 + 10; x < st.x2 - 10; x += 26) { g.beginPath(); g.arc(x, st.y + 26, 4, 0, 7); g.fill(); }
  g.fillStyle = '#6b4a2b'; rr(g, 870, st.y - 64, 60, 58, 6); g.fill(); // lectern
  g.fillStyle = '#333'; g.fillRect(896, st.y - 92, 4, 30); g.beginPath(); g.arc(898, st.y - 94, 6, 0, 7); g.fill(); // microphone
  // planters (platforms 1 & 2)
  for (const p of P.slice(1)) {
    g.fillStyle = '#9c6644'; g.fillRect(p.x1, p.y, p.x2 - p.x1, F - p.y);
    g.fillStyle = '#7f5539'; g.fillRect(p.x1, p.y, p.x2 - p.x1, 10);
    for (let x = p.x1 + 16; x < p.x2 - 10; x += 30) { g.fillStyle = '#2d6a4f'; g.beginPath(); g.arc(x, p.y - 4, 16, Math.PI, 0); g.fill(); g.fillStyle = ['#ff8fb1', '#ffd166', '#e63946'][((x / 30) | 0) % 3]; g.beginPath(); g.arc(x, p.y - 12, 4, 0, 7); g.fill(); }
  }
  // boundary fence posts
  for (const wx of [W.wallL - 40, W.wallR]) { g.fillStyle = '#a7b0b8'; g.fillRect(wx + 10, H - 120, 20, F - H + 120); g.fillStyle = '#d9dde2'; g.fillRect(wx + 10, H - 120, 6, F - H + 120); }
}

// ---------------- STUDENT CROWD (assembly ground) ----------------
// A small sprite atlas is drawn once: 8 student looks × 4 animation frames. Hundreds of students are
// then just drawImage() calls from that atlas — no per-student AI, no per-frame allocation.
const Crowd = {
  atlas: null, cellW: 64, cellH: 150, looks: 8, frames: 4, students: [], chunks: null, fidgeters: [], rows: [],
  buildAtlas() {
    const c = document.createElement('canvas');
    c.width = this.cellW * this.frames; c.height = this.cellH * this.looks;
    const g = c.getContext('2d');
    const skins = ['#f1c9a2', '#e3b089', '#d7a074', '#c88b62', '#eac3a0', '#d9a37a', '#f0c4a0', '#c98d62'];
    for (let look = 0; look < this.looks; look++) {
      const girl = look % 2 === 1, skin = skins[look];
      for (let fr = 0; fr < this.frames; fr++) {
        g.save(); g.translate(fr * this.cellW + this.cellW / 2, look * this.cellH + this.cellH - 4);
        const bob = fr === 1 ? 2 : 0;
        // legs & shoes
        g.fillStyle = girl ? '#f3f3f3' : skin; g.fillRect(-9, -40, 7, 34); g.fillRect(2, -40, 7, 34);
        g.fillStyle = girl ? '#111' : '#151515'; g.fillRect(-11, -8, 10, 8); g.fillRect(1, -8, 10, 8);
        if (!girl) { g.fillStyle = '#fff'; g.fillRect(-9, -16, 7, 8); g.fillRect(2, -16, 7, 8); }
        // shorts / skirt
        g.fillStyle = '#1f2a4d';
        if (girl) { g.beginPath(); g.moveTo(-14, -70 + bob); g.lineTo(14, -70 + bob); g.lineTo(18, -36); g.lineTo(-18, -36); g.closePath(); g.fill(); }
        else g.fillRect(-13, -68 + bob, 26, 30);
        // shirt / blouse
        g.fillStyle = '#fbfbf8'; rr(g, -15, -118 + bob, 30, 52, 8); g.fill();
        g.strokeStyle = '#c9ced6'; g.lineWidth = 1.5; g.stroke();
        if (girl) { g.fillStyle = '#1d3d8f'; g.beginPath(); g.moveTo(-6, -116 + bob); g.lineTo(6, -116 + bob); g.lineTo(0, -104 + bob); g.closePath(); g.fill(); } // bow tie
        g.strokeStyle = '#1d3d8f'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(3, -100 + bob); g.lineTo(12, -100 + bob); g.stroke(); // embroidered name
        // arms
        g.strokeStyle = skin; g.lineWidth = 6; g.lineCap = 'round';
        g.beginPath(); g.moveTo(-15, -110 + bob); g.lineTo(-17, -78 + bob); g.stroke();
        if (fr === 3) { g.beginPath(); g.moveTo(15, -110 + bob); g.lineTo(22, -128); g.lineTo(14, -140); g.stroke(); } // hand up (scratching head / waving)
        else { g.beginPath(); g.moveTo(15, -110 + bob); g.lineTo(17, -78 + bob); g.stroke(); }
        // head
        const hx = fr === 2 ? 3 : 0, hy = -134 + bob;
        g.fillStyle = skin; g.beginPath(); g.ellipse(hx, hy, 13, 15, 0, 0, 7); g.fill();
        g.fillStyle = '#16120f';
        if (girl) { // bob cut, regulation length
          g.beginPath(); g.ellipse(hx, hy - 4, 15, 14, 0, Math.PI, 0); g.fill(); g.fillRect(hx - 15, hy - 4, 6, 16); g.fillRect(hx + 9, hy - 4, 6, 16);
        } else if (look % 4 === 0) { g.beginPath(); g.ellipse(hx, hy - 6, 14, 10, 0, Math.PI, 0); g.fill(); } // short crop
        else { g.globalAlpha = 0.85; g.beginPath(); g.ellipse(hx, hy - 7, 13.5, 9, 0, Math.PI, 0); g.fill(); g.globalAlpha = 1; } // buzz cut
        // tiny face (looking toward the flag)
        g.fillStyle = '#2a1a14'; g.fillRect(hx + 2 + (fr === 2 ? 3 : 0), hy, 2.5, 2.5); g.fillRect(hx + 8 + (fr === 2 ? 3 : 0), hy, 2.5, 2.5);
        g.restore();
      }
    }
    this.atlas = c;
  },
  // rows of students behind the fighting area, with a gap around the flagpole
  layout() {
    this.students.length = 0; this.chunks = null;
    // four rows standing back on the courtyard (smaller = further away), well behind the fighting line
    const rows = [{ y: 586, s: 0.4 }, { y: 604, s: 0.44 }, { y: 622, s: 0.48 }, { y: 640, s: 0.52 }];
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let r = 0; r < rows.length; r++) {
      const { y, s } = rows[r], step = 33 * s / 0.62;
      for (let x = -380 + r * 9; x < 2190; x += step) {
        if (x > 800 && x < 1000) continue; // leave the flagpole visible
        this.students.push({ x: x + (rnd() - 0.5) * 6, y, s, look: (rnd() * this.looks) | 0, phase: (rnd() * 600) | 0, fidget: rnd() < 0.13, period: 90 + ((rnd() * 120) | 0) });
      }
    }
  },
  // Batching: calm students are pre-rendered in groups of up to 12 into small strip canvases (one draw per
  // group, animated with a subtle breathing squash); only fidgeting students are drawn individually.
  bake() {
    if (!this.atlas) this.buildAtlas();
    const K = 1.5, A = this.atlas, cw = this.cellW, chh = this.cellH;
    this.chunks = []; this.fidgeters = [];
    let cur = null;
    const flush = () => {
      if (!cur || !cur.list.length) return;
      const x1 = Math.min(...cur.list.map(p => p.x - cw * p.s / 2)), x2 = Math.max(...cur.list.map(p => p.x + cw * p.s / 2));
      const h = chh * cur.list[0].s, y = cur.list[0].y;
      const c = document.createElement('canvas'); c.width = Math.ceil((x2 - x1) * K); c.height = Math.ceil(h * K);
      const g = c.getContext('2d');
      for (const p of cur.list) { const w = cw * p.s; g.drawImage(A, 0, p.look * chh, cw, chh, (p.x - w / 2 - x1) * K, 0, w * K, h * K); }
      this.chunks.push({ x: x1, w: x2 - x1, y, h, c, phase: cur.list[0].phase, row: cur.row });
      cur = null;
    };
    let row = -1;
    for (const p of this.students) {
      if (p.y !== row) { flush(); row = p.y; }
      if (p.fidget) { this.fidgeters.push(p); continue; }
      if (!cur || cur.list.length >= 12 || p.x - cur.list[cur.list.length - 1].x > 60) { flush(); cur = { list: [], row: p.y }; }
      cur.list.push(p);
    }
    flush();
    this.rows = [...new Set(this.students.map(p => p.y))];
  },
  draw(ctx, v, t) {
    if (!this.chunks) this.bake();
    const A = this.atlas, cw = this.cellW, chh = this.cellH;
    for (const ry of this.rows) { // back rows first
      for (const k of this.chunks) {
        if (k.row !== ry || k.x + k.w < v.x1 || k.x > v.x2) continue; // cull
        const b = Math.sin((t + k.phase) * 0.045) * 0.9; // breathing squash, ~1 unit
        ctx.drawImage(k.c, k.x, k.y - k.h + b, k.w, k.h - b);
      }
      for (const p of this.fidgeters) {
        if (p.y !== ry) continue;
        const w = cw * p.s, h = chh * p.s;
        if (p.x + w < v.x1 || p.x - w > v.x2) continue;
        const m = (t + p.phase) % 480;
        const fr = m < 40 ? 2 : (m > 300 && m < 330) ? 3 : ((t + p.phase) % p.period < p.period / 2 ? 0 : 1);
        ctx.drawImage(A, fr * cw, p.look * chh, cw, chh, p.x - w / 2, p.y - h, w, h);
      }
    }
  }
};

// ---------------- ARENA MANAGER ----------------
const Arena = {
  id: 'classroom', def: ARENAS.classroom, canvas: null, ox: ARENA_BOUNDS.ox, oy: ARENA_BOUNDS.oy, t: 0, thumbs: {},
  // apply an arena's world bounds and platforms (shared by physics, bots and camera)
  load(id) {
    const d = ARENAS[id] || ARENAS.classroom;
    if (this.id === id && this.canvas) return;
    this.id = ARENAS[id] ? id : 'classroom'; this.def = d;
    WORLD.floor = d.floor; WORLD.wallL = d.wallL; WORLD.wallR = d.wallR;
    PLATFORMS.length = 0; for (const p of d.platforms) PLATFORMS.push(Object.assign({}, p));
    this.canvas = null; // release the previous arena's bitmap
    if (!d.crowd) Crowd.chunks = null; // and the crowd strips when they aren't needed
    this.build();
    if (d.crowd && !Crowd.students.length) Crowd.layout();
  },
  paintInto(d, canvas) {
    const g = canvas.getContext('2d');
    g.save(); g.translate(-ARENA_BOUNDS.ox, -ARENA_BOUNDS.oy);
    g.fillStyle = d.bg; g.fillRect(ARENA_BOUNDS.ox, ARENA_BOUNDS.oy, ARENA_BOUNDS.w, ARENA_BOUNDS.h);
    d.paint(g, d.decor, { floor: d.floor, wallL: d.wallL, wallR: d.wallR, w: WORLD.w, h: WORLD.h });
    g.restore();
  },
  build() {
    const c = document.createElement('canvas'); c.width = ARENA_BOUNDS.w; c.height = ARENA_BOUNDS.h;
    this.paintInto(this.def, c);
    this.canvas = c;
  },
  // per-step ambient updates (cheap; only spawns particles when that spot is on screen)
  update(view) {
    this.t++;
    const d = this.def;
    if (d.steam && this.t % 9 === 0 && FX.parts.length < 300) {
      for (const [sx, sy] of d.steam) if (!view || (sx > view.x1 - 50 && sx < view.x2 + 50)) FX.spawn('puff', sx + rand(-20, 20), sy, rand(-0.3, 0.3), -rand(0.6, 1.2), 50, rand(8, 14), 'rgba(255,255,255,', 0, 0.99, 0);
    }
  },
  // the cached static background, cropped to the visible view
  draw(ctx, v) {
    if (!this.canvas) this.build();
    const c = this.canvas;
    if (!v) { ctx.drawImage(c, this.ox, this.oy); this.drawDynamic(ctx, { x1: this.ox, x2: this.ox + c.width, y1: this.oy, y2: this.oy + c.height }); return; }
    const sx = clamp(Math.floor(v.x1 - this.ox) - 2, 0, c.width), sy = clamp(Math.floor(v.y1 - this.oy) - 2, 0, c.height);
    const ex = clamp(Math.ceil(v.x2 - this.ox) + 2, 0, c.width), ey = clamp(Math.ceil(v.y2 - this.oy) + 2, 0, c.height);
    if (ex - sx >= 1 && ey - sy >= 1) ctx.drawImage(c, sx, sy, ex - sx, ey - sy, this.ox + sx, this.oy + sy, ex - sx, ey - sy);
    this.drawDynamic(ctx, v);
  },
  // animated layer behind the fighters: ceiling fans, waving flag, student crowd
  drawDynamic(ctx, v) {
    const d = this.def, t = this.t;
    if (d.fans) for (const fx of d.fans) {
      if (fx < v.x1 - 140 || fx > v.x2 + 140 || v.y1 > 10) continue;
      const a = Math.cos(t * 0.35), fy = d === ARENAS.classroom ? -6 : -14;
      if (d !== ARENAS.classroom) { ctx.strokeStyle = '#6e6250'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(fx, -80); ctx.lineTo(fx, fy); ctx.stroke(); }
      ctx.fillStyle = '#857a66'; // spinning blades seen edge-on
      ctx.beginPath(); ctx.ellipse(fx, fy, 120 * Math.abs(a) + 12, 9, 0, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#5a5040'; ctx.beginPath(); ctx.arc(fx, fy, 12, 0, 6.2832); ctx.fill();
    }
    if (d.flag) this.drawFlag(ctx, d.flag, t);
    if (d.crowd) Crowd.draw(ctx, v, t);
    if (d.dyn) d.dyn(ctx, v, t); // UPDATE 09: boss-stage spectators
  },
  // Thai national flag (red-white-blue-white-red, blue band double width), waving in vertical strips
  drawFlag(ctx, f, t) {
    // each colour band is one wavy polygon (5 fills per frame instead of one rect per strip per band)
    const W = 170, Hh = 112, x0 = f.x + 6, y0 = f.top + 10, N = 12;
    const bands = [['#a51931', 0, 1], ['#f4f5f8', 1, 2], ['#2d2a4a', 2, 4], ['#f4f5f8', 4, 5], ['#a51931', 5, 6]];
    const off = this._flagOff || (this._flagOff = new Float32Array(N + 1));
    for (let i = 0; i <= N; i++) off[i] = Math.sin(t * 0.09 - i * 0.65) * 7 * (i / N);
    for (const [c, a, b] of bands) {
      ctx.fillStyle = c; ctx.beginPath();
      for (let i = 0; i <= N; i++) ctx.lineTo(x0 + i * W / N, y0 + off[i] + Hh * a / 6);
      for (let i = N; i >= 0; i--) ctx.lineTo(x0 + i * W / N, y0 + off[i] + Hh * b / 6 + 0.5);
      ctx.fill();
    }
    ctx.strokeStyle = '#ccc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(f.x + 6, y0); ctx.lineTo(f.x + 6, y0 + Hh); ctx.stroke();
  },
  // Web fonts load asynchronously; repaint the cached arena art once they are ready so signs use them.
  watchFonts() {
    if (!document.fonts || !document.fonts.load) return;
    Promise.all(['500 20px "Mitr"', '700 20px "Mitr"', '800 20px "Baloo 2"', '700 20px "Baloo 2"'].map(f => document.fonts.load(f, 'กขค ABC')))
      .then(() => {
        this.thumbs = {}; this.canvas = null; this.build(); this.fontGen = (this.fontGen || 0) + 1;
        if (typeof UI !== 'undefined' && UI.refreshArenaThumbs) UI.refreshArenaThumbs();
      }).catch(() => {});
  },
  // menu / selection thumbnails, painted once per arena at small size
  thumb(id, w, h) {
    if (this.thumbs[id + w]) return this.thumbs[id + w];
    const d = ARENAS[id];
    const big = document.createElement('canvas'); big.width = ARENA_BOUNDS.w; big.height = ARENA_BOUNDS.h;
    this.paintInto(d, big);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    // frame the playable area: x 0..1800, y 60..~1060
    const sx = 0 - ARENA_BOUNDS.ox, sy = 60 - ARENA_BOUNDS.oy, sw = 1800, shh = 1800 * h / w;
    g.drawImage(big, sx, sy, sw, shh, 0, 0, w, h);
    const k = w / 1800;
    g.save(); g.scale(k, k); g.translate(0, -60);
    if (d.flag) this.drawFlag(g, d.flag, 0);
    if (d.crowd) { if (!Crowd.students.length) Crowd.layout(); Crowd.draw(g, { x1: -500, x2: 2300 }, 0); }
    g.restore();
    this.thumbs[id + w] = c;
    return c;
  }
};
