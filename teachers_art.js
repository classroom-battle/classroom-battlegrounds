// ===== UPDATE 09: BOSS BATTLE EXPANSION — art for the five teacher bosses =====
// Heads (from the five reference photos, in the game's cartoon style), clothes, hand props and the five
// boss arenas. Everything plugs into existing hooks: HEADS, ch.outfit / ch.skirt / ch.handProp in
// drawBody, and ARENAS (painted once into the cached arena bitmap; only the spectators animate).

// ---------- extra pose channels for the props (0 = hidden) ----------
for (const k of ['laptop', 'book', 'globe', 'box', 'spear']) if (!(k in BASE_POSE)) { BASE_POSE[k] = 0; POSE_KEYS.push(k); }

// ---------- long sarong / pha sin: covers both legs, follows the feet ----------
function drawSkirt(ctx, ch, bw, hipY, fl, bl) {
  const S = ch.skirt;
  const end = (x, a) => { const kx = x + Math.sin(a[0] * D2R) * SKEL.th, ky = hipY + Math.cos(a[0] * D2R) * SKEL.th; return [kx, ky, kx + Math.sin(a[1] * D2R) * SKEL.sh, ky + Math.cos(a[1] * D2R) * SKEL.sh]; };
  const F = end(4, fl), B = end(-4, bl);
  const hem = Math.min(Math.max(F[3], B[3]) - (S.len || 10), hipY + 58);
  let x1 = Math.min(F[2], B[2], F[0], B[0]) - 13, x2 = Math.max(F[2], B[2], F[0], B[0]) + 13;
  const minW = bw * 1.05; if (x2 - x1 < minW) { const m = (x1 + x2) / 2; x1 = m - minW / 2; x2 = m + minW / 2; }
  ctx.fillStyle = S.c; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-bw * 0.52, hipY - 4); ctx.lineTo(bw * 0.54, hipY - 4);
  ctx.quadraticCurveTo(x2 + 2, (hipY + hem) / 2, x2, hem); ctx.lineTo(x1, hem); ctx.quadraticCurveTo(x1 - 2, (hipY + hem) / 2, -bw * 0.52, hipY - 4);
  ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip();
  if (S.pat) { // woven diamond pattern
    ctx.strokeStyle = S.pat; ctx.lineWidth = 1.4; ctx.beginPath();
    for (let x = x1 - 60; x < x2 + 20; x += 13) { ctx.moveTo(x, hipY - 4); ctx.lineTo(x + 60, hem); ctx.moveTo(x + 60, hipY - 4); ctx.lineTo(x, hem); }
    ctx.stroke();
  }
  if (S.band) { ctx.fillStyle = S.band; ctx.fillRect(x1 - 4, hem - 14, x2 - x1 + 8, 9); ctx.fillStyle = S.pat || S.band; ctx.fillRect(x1 - 4, hem - 4, x2 - x1 + 8, 3); }
  if (S.front) { ctx.fillStyle = S.front; ctx.fillRect(bw * 0.04, hipY - 4, bw * 0.24, hem - hipY + 4); } // the pleated front panel of a sinh
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-bw * 0.52, hipY - 4); ctx.lineTo(bw * 0.54, hipY - 4);
  ctx.quadraticCurveTo(x2 + 2, (hipY + hem) / 2, x2, hem); ctx.lineTo(x1, hem); ctx.quadraticCurveTo(x1 - 2, (hipY + hem) / 2, -bw * 0.52, hipY - 4); ctx.stroke();
}

// ---------- outfits (drawn on the torso, in torso space: hip at y 0, shoulders at y -L) ----------
function sabai(ctx, bw, L, c, edge, pleats) { // diagonal Thai shoulder sash from the left shoulder to the right hip
  ctx.fillStyle = c; ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-bw * 0.52, -L - 3); ctx.lineTo(-bw * 0.08, -L - 6); ctx.lineTo(bw * 0.56, -L * 0.2); ctx.lineTo(bw * 0.5, 2); ctx.lineTo(bw * 0.12, 2); ctx.lineTo(-bw * 0.52, -L * 0.66); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = edge; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-bw * 0.08, -L - 4); ctx.lineTo(bw * 0.54, -L * 0.2); ctx.moveTo(-bw * 0.5, -L * 0.64); ctx.lineTo(bw * 0.12, 0); ctx.stroke();
  if (pleats) { ctx.strokeStyle = pleats; ctx.lineWidth = 1.2; ctx.beginPath(); for (let i = 1; i < 6; i++) { const k = i / 6; ctx.moveTo(-bw * 0.52 + bw * 0.44 * k, -L - 4 + L * 0.34 * k * 0); ctx.lineTo(-bw * 0.52 + (bw * 0.64) * k + bw * 0.1, -L * 0.66 + L * 0.66 * k - L * 0.3 * (1 - k)); } ctx.stroke(); }
}
const OUTFITS = {
  // T.Comvech: red polo with white pinstripes under a black bomber jacket, lanyard + committee badge
  comvech(ctx, bw, L) {
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); for (const x of [-0.1, 0.1]) { ctx.moveTo(bw * x, -L + 4); ctx.lineTo(bw * x, -2); } ctx.stroke();
    ctx.fillStyle = '#c0262c'; ctx.strokeStyle = INK; ctx.lineWidth = 2; // polo collar
    ctx.beginPath(); ctx.moveTo(-9, -L - 6); ctx.lineTo(1, -L + 7); ctx.lineTo(-2, -L - 7); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -L - 6); ctx.lineTo(3, -L + 7); ctx.lineTo(6, -L - 7); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#d8d0c0'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-6, -L - 4); ctx.lineTo(2, -L * 0.42); ctx.lineTo(10, -L - 4); ctx.stroke(); // lanyard
    ctx.fillStyle = '#fffdf6'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; rr(ctx, -6, -L * 0.44, 17, 12, 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e98ab6'; ctx.fillRect(-5, -L * 0.44 + 7, 15, 3); ctx.fillStyle = '#7a3fb0'; ctx.fillRect(-3, -L * 0.44 + 3, 9, 2);
  },
  // T.Barley: red silk blouse with a red-and-gold patterned sabai and a jewelled brooch
  barley(ctx, bw, L) {
    sabai(ctx, bw, L, '#c8312b', '#e2b04a');
    ctx.save(); ctx.beginPath(); ctx.moveTo(-bw * 0.52, -L - 3); ctx.lineTo(-bw * 0.08, -L - 6); ctx.lineTo(bw * 0.56, -L * 0.2); ctx.lineTo(bw * 0.5, 2); ctx.lineTo(bw * 0.12, 2); ctx.lineTo(-bw * 0.52, -L * 0.66); ctx.closePath(); ctx.clip();
    ctx.fillStyle = '#e8b54e'; for (let y = -L; y < 4; y += 9) for (let x = -bw * 0.6 + ((y / 9) % 2 ? 4 : 0); x < bw * 0.6; x += 9) { ctx.beginPath(); ctx.moveTo(x, y - 3); ctx.lineTo(x + 3, y); ctx.lineTo(x, y + 3); ctx.lineTo(x - 3, y); ctx.fill(); }
    ctx.restore();
    ctx.fillStyle = '#f2d0d8'; ctx.strokeStyle = '#8c1d2a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(bw * 0.1, -L * 0.62, 4.5, 0, 7); ctx.fill(); ctx.stroke(); // brooch
    ctx.fillStyle = '#e2b04a'; ctx.fillRect(-bw * 0.47, -3, bw * 0.95, 5);
  },
  // T.Villailak: cream silk blouse, pink pleated sabai, golden belt and a gold chain across the chest
  villailak(ctx, bw, L) {
    sabai(ctx, bw, L, '#f2a7c8', '#e9c35a', 'rgba(170,70,120,.45)');
    ctx.strokeStyle = '#e6b43a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bw * 0.46, -L); ctx.quadraticCurveTo(bw * 0.2, -L * 0.5, -bw * 0.2, 0); ctx.stroke(); // gold chain
    ctx.fillStyle = '#e6b43a'; ctx.strokeStyle = '#9a7418'; ctx.lineWidth = 1.2; ctx.fillRect(-bw * 0.5, -6, bw * 1.02, 8); ctx.strokeRect(-bw * 0.5, -6, bw * 1.02, 8);
    ctx.beginPath(); ctx.arc(bw * 0.06, -2, 5, 0, 7); ctx.fill(); ctx.stroke(); // belt buckle
  },
  // T.Pinkie: cream lace blouse with a scalloped hem and an embroidered neckline
  pinkie(ctx, bw, L) {
    ctx.strokeStyle = 'rgba(190,170,130,.8)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let y = -L + 10; y < -4; y += 9) for (let x = -bw * 0.4 + ((y / 9) & 1) * 4; x < bw * 0.45; x += 9) { ctx.moveTo(x + 2.5, y); ctx.arc(x, y, 2.5, 0, 7); }
    ctx.stroke();
    ctx.fillStyle = '#f5efdf'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); // scalloped lace hem over the sarong
    for (let i = 0; i < 6; i++) { const x = -bw * 0.5 + i * bw * 0.2; ctx.moveTo(x, 2); ctx.arc(x + bw * 0.1, 2, bw * 0.1, Math.PI, 0, true); }
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(190,170,130,.9)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(2, -L - 4, 9, 0.3, Math.PI - 0.3); ctx.stroke();
  },
  // T.Buddha: plain black short-sleeved shirt, pen in the pocket, black belt with a yellow key fob
  buddha(ctx, bw, L) {
    ctx.fillStyle = '#0e0e12'; ctx.strokeStyle = '#3a3a44'; ctx.lineWidth = 1.5; // collar
    ctx.beginPath(); ctx.moveTo(-8, -L - 6); ctx.lineTo(2, -L + 6); ctx.lineTo(-1, -L - 7); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -L - 6); ctx.lineTo(4, -L + 6); ctx.lineTo(7, -L - 7); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#3a3a44'; ctx.beginPath(); ctx.moveTo(bw * 0.12, -L + 6); ctx.lineTo(bw * 0.1, -2); ctx.stroke();
    ctx.fillStyle = '#555562'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(bw * 0.11, -L + 10 + i * 10, 1.3, 0, 7); ctx.fill(); }
    ctx.strokeStyle = '#3a3a44'; ctx.strokeRect(-bw * 0.32, -L * 0.72, bw * 0.26, L * 0.2); // pocket
    ctx.strokeStyle = '#c9ccd6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-bw * 0.24, -L * 0.74); ctx.lineTo(-bw * 0.24, -L * 0.62); ctx.stroke(); // pen
    ctx.fillStyle = '#0a0a0c'; ctx.fillRect(-bw * 0.48, -4, bw * 0.97, 7);
    ctx.fillStyle = '#b8bcc6'; ctx.fillRect(bw * 0.04, -4, 8, 7);
    ctx.strokeStyle = '#9aa0aa'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-bw * 0.2, 2); ctx.lineTo(-bw * 0.24, 12); ctx.stroke();
    ctx.fillStyle = '#ffd400'; ctx.strokeStyle = INK; ctx.lineWidth = 1; rr(ctx, -bw * 0.3, 11, 7, 11, 2); ctx.fill(); ctx.stroke(); // key fob
  },
  // spear warriors (Spin the Globe): a simple fantasy tunic with a round shield on the back
  spearman(ctx, bw, L) {
    ctx.fillStyle = '#7d5a35'; ctx.fillRect(-bw * 0.48, -6, bw * 0.97, 7);
    ctx.fillStyle = '#c9a548'; ctx.beginPath(); ctx.arc(bw * 0.04, -3, 3, 0, 7); ctx.fill();
    ctx.fillStyle = '#6d7a8a'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-bw * 0.42, -L * 0.55, 15, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c9a548'; ctx.beginPath(); ctx.arc(-bw * 0.42, -L * 0.55, 5, 0, 7); ctx.fill();
  }
};

// ---------- hand props ----------
function drawTeacherProp(ctx, x, y, a2, P, front) {
  if (front && P.laptop > 0.3) { // a little laptop held open in front, keys flashing while he types
    ctx.save(); ctx.translate(x + 4, y + 2);
    ctx.fillStyle = '#2c2f36'; ctx.strokeStyle = INK; ctx.lineWidth = 2; rr(ctx, -20, -2, 40, 8, 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3a3e47'; ctx.beginPath(); ctx.moveTo(-18, -2); ctx.lineTo(-13, -30); ctx.lineTo(19, -30); ctx.lineTo(18, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0c1a12'; ctx.fillRect(-12, -27, 28, 22);
    ctx.fillStyle = '#4cff8a'; for (let i = 0; i < 4; i++) ctx.fillRect(-10, -24 + i * 5, 6 + ((FRAME * 3 + i * 7) % 18), 2);
    ctx.restore();
  }
  if (front && P.book > 0.3) { // a thick social-studies textbook
    const r = a2 * D2R; ctx.save(); ctx.translate(x + Math.sin(r) * 10, y + Math.cos(r) * 10); ctx.rotate(-r);
    ctx.fillStyle = '#2f6db5'; ctx.strokeStyle = INK; ctx.lineWidth = 2; rr(ctx, -16, -4, 32, 40, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f7f1df'; ctx.fillRect(-14, 30, 28, 5); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, 14, 7, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2f6db5'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-7, 14); ctx.lineTo(7, 14); ctx.moveTo(0, 7); ctx.lineTo(0, 21); ctx.stroke();
    ctx.restore();
  }
  if (front && P.globe > 0.3) drawGlobe(ctx, x + 6, y - 30, 22, FRAME * 0.35 * P.globe);
  if (!front && P.box > 0.3) { // the Lost & Found box, carried on the back arm
    ctx.save(); ctx.translate(x, y - 6);
    ctx.fillStyle = '#c9965a'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.fillRect(-20, -18, 40, 30); ctx.strokeRect(-20, -18, 40, 30);
    ctx.fillStyle = '#fff6dc'; ctx.fillRect(-15, -8, 30, 10); ctx.fillStyle = INK; ctx.font = '800 7px "Baloo 2", system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('LOST&FOUND', 0, -3);
    ctx.restore();
  }
  if (front && P.spear > 0.3) {
    const r = a2 * D2R, dx = Math.sin(r), dy = Math.cos(r);
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - dx * 40, y - dy * 40); ctx.lineTo(x + dx * 62, y + dy * 62); ctx.stroke();
    ctx.strokeStyle = '#8a6236'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#d7dde6'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + dx * 82, y + dy * 82); ctx.lineTo(x + dx * 60 - dy * 6, y + dy * 60 + dx * 6); ctx.lineTo(x + dx * 60 + dy * 6, y + dy * 60 - dx * 6); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}
function drawGlobe(ctx, x, y, r, spin) {
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = '#9a7418'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r + 5, -2.4, 0.9); ctx.stroke();
  ctx.fillStyle = '#5aa7e0'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = '#6fbf5a';
  for (let i = 0; i < 3; i++) { const px = ((spin * 9 + i * r * 0.9) % (r * 3)) - r * 1.5; ctx.beginPath(); ctx.ellipse(px, -r * 0.2 + i * r * 0.3, r * 0.4, r * 0.24, 0.4, 0, 7); ctx.fill(); }
  ctx.restore(); ctx.stroke();
  ctx.fillStyle = '#9a7418'; ctx.fillRect(-4, r + 4, 8, 10); ctx.fillRect(-12, r + 12, 24, 5);
  ctx.restore();
}

// ---------- heads (facing right) ----------
Object.assign(HEADS, {
  // T.Comvech — side-swept black hair with a heavy fringe, rectangular dark-rimmed glasses, light stubble, calm look
  comvech(ctx, R, expr) {
    const skin = '#e6b88f', hair = '#111015';
    ctx.fillStyle = hair; ctx.beginPath(); ctx.ellipse(-R * 0.14, -R * 0.2, R * 0.98, R * 0.98, 0, 0, 7); ctx.fill();
    faceBase(ctx, R, skin, 0.9, 1.08);
    ear(ctx, R, skin, 1.08, -0.34);
    ctx.fillStyle = hair; ctx.beginPath(); ctx.moveTo(-R * 0.96, R * 0.05);
    ctx.quadraticCurveTo(-R * 1.12, -R * 1.0, -R * 0.05, -R * 1.18); ctx.quadraticCurveTo(R * 0.92, -R * 1.18, R * 1.02, -R * 0.42);
    ctx.quadraticCurveTo(R * 0.9, -R * 0.62, R * 0.62, -R * 0.3); ctx.quadraticCurveTo(R * 0.42, -R * 0.56, R * 0.1, -R * 0.4); ctx.quadraticCurveTo(-R * 0.2, -R * 0.62, -R * 0.42, -R * 0.2);
    ctx.lineTo(-R * 0.62, R * 0.06); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(40,30,30,.35)'; for (const [x, y] of [[0.3, 0.72], [0.42, 0.78], [0.54, 0.74], [0.36, 0.84], [0.5, 0.86], [0.62, 0.66]]) { ctx.beginPath(); ctx.arc(R * x, R * y, 1.1, 0, 7); ctx.fill(); } // light stubble
    brows(ctx, R, 2.6, expr === 'angry', -0.24, 0.42, 0.18);
    eyes(ctx, R, 'normal', expr, 0.0, 0.42, 0.18);
    ctx.strokeStyle = '#1a1512'; ctx.lineWidth = 2.6; // rectangular glasses
    for (const ex of [0.18, 0.6]) { rr(ctx, R * (ex - 0.19), -R * 0.15, R * 0.38, R * 0.27, 3); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(R * 0.37, -R * 0.06); ctx.lineTo(R * 0.41, -R * 0.06); ctx.moveTo(-R * 0.01, -R * 0.08); ctx.lineTo(-R * 0.4, -R * 0.02); ctx.stroke();
    nose(ctx, R, 0.88, 0.24);
    ctx.strokeStyle = 'rgba(30,20,20,.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(R * 0.24, R * 0.4); ctx.lineTo(R * 0.62, R * 0.38); ctx.stroke(); // thin moustache
    mouth(ctx, R, expr === 'angry' ? 'flat' : 'line', expr === 'angry' ? 'shout' : expr, 0.44, 0.54);
  },
  // T.Barley — sleek black hair pulled back into a low ponytail, bright smile, gentle arched brows
  barley(ctx, R, expr) {
    const skin = '#f1caa6', hair = '#18110f';
    ctx.fillStyle = hair; ctx.beginPath(); ctx.ellipse(-R * 1.05, R * 0.15, R * 0.3, R * 0.62, 0.35, 0, 7); ctx.fill(); // ponytail
    ctx.fillStyle = '#c8312b'; ctx.beginPath(); ctx.arc(-R * 0.86, -R * 0.18, R * 0.1, 0, 7); ctx.fill();
    faceBase(ctx, R, skin, 0.88, 1.06);
    ear(ctx, R, skin, 1.0, -0.32);
    ctx.fillStyle = '#e2b04a'; ctx.beginPath(); ctx.arc(-R * 0.32, R * 0.34, R * 0.06, 0, 7); ctx.fill(); // earring
    ctx.fillStyle = hair; ctx.beginPath(); ctx.moveTo(-R * 0.92, R * 0.02);
    ctx.quadraticCurveTo(-R * 1.0, -R * 1.02, R * 0.05, -R * 1.1); ctx.quadraticCurveTo(R * 0.88, -R * 1.05, R * 0.96, -R * 0.46);
    ctx.quadraticCurveTo(R * 0.5, -R * 0.82, -R * 0.1, -R * 0.66); ctx.quadraticCurveTo(-R * 0.4, -R * 0.5, -R * 0.52, -R * 0.1); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-R * 0.4, -R * 0.86); ctx.quadraticCurveTo(R * 0.2, -R * 1.02, R * 0.6, -R * 0.8); ctx.stroke();
    brows(ctx, R, 1.8, expr === 'angry', -0.26, 0.42, 0.2);
    eyes(ctx, R, 'smile', expr, -0.02, 0.42, 0.2);
    ctx.fillStyle = 'rgba(235,120,120,.25)'; for (const cx of [0.1, 0.78]) { ctx.beginPath(); ctx.arc(R * cx, R * 0.3, R * 0.11, 0, 7); ctx.fill(); }
    nose(ctx, R, 0.86, 0.18);
    mouth(ctx, R, 'grin', expr, 0.44, 0.5);
  },
  // T.Villailak — round, full face, hair pulled back in a bun with a white flower clip, big cheerful smile
  villailak(ctx, R, expr) {
    const skin = '#f3d0b0', hair = '#3a2119';
    ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(-R * 0.6, -R * 0.62, R * 0.38, 0, 7); ctx.fill(); // bun
    faceBase(ctx, R, skin, 1.0, 1.02);
    ear(ctx, R, skin, 1.0, -0.36);
    ctx.fillStyle = hair; ctx.beginPath(); ctx.moveTo(-R * 0.98, R * 0.0);
    ctx.quadraticCurveTo(-R * 1.04, -R * 1.0, R * 0.1, -R * 1.04); ctx.quadraticCurveTo(R * 0.92, -R * 0.98, R * 1.02, -R * 0.5);
    ctx.quadraticCurveTo(R * 0.5, -R * 0.84, -R * 0.12, -R * 0.7); ctx.quadraticCurveTo(-R * 0.42, -R * 0.56, -R * 0.56, -R * 0.08); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#c9c2b4'; ctx.lineWidth = 1; // white flower clip
    for (let i = 0; i < 5; i++) { const a = i * 1.256; ctx.beginPath(); ctx.ellipse(-R * 0.54 + Math.cos(a) * R * 0.13, -R * 0.2 + Math.sin(a) * R * 0.13, R * 0.1, R * 0.06, a, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#e9c35a'; ctx.beginPath(); ctx.arc(-R * 0.54, -R * 0.2, R * 0.06, 0, 7); ctx.fill();
    brows(ctx, R, 2.0, expr === 'angry', -0.28, 0.44, 0.2);
    eyes(ctx, R, 'smile', expr, -0.04, 0.44, 0.2);
    ctx.fillStyle = 'rgba(240,120,130,.28)'; for (const cx of [0.08, 0.84]) { ctx.beginPath(); ctx.arc(R * cx, R * 0.28, R * 0.13, 0, 7); ctx.fill(); }
    nose(ctx, R, 0.9, 0.18);
    mouth(ctx, R, 'grin', expr, 0.46, 0.5);
  },
  // T.Pinkie — dark hair pulled back neatly with a small clip, round face, warm smile with narrowed eyes
  pinkie(ctx, R, expr) {
    const skin = '#ebc19c', hair = '#1b1412';
    ctx.fillStyle = hair; ctx.beginPath(); ctx.ellipse(-R * 0.2, -R * 0.18, R * 0.94, R * 0.94, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(-R * 0.86, -R * 0.1, R * 0.26, 0, 7); ctx.fill(); // small knot at the back
    faceBase(ctx, R, skin, 0.96, 1.02);
    ear(ctx, R, skin, 1.0, -0.36);
    ctx.fillStyle = hair; ctx.beginPath(); ctx.moveTo(-R * 0.95, R * 0.05);
    ctx.quadraticCurveTo(-R * 1.02, -R * 1.02, R * 0.08, -R * 1.06); ctx.quadraticCurveTo(R * 0.9, -R * 1.0, R * 0.98, -R * 0.46);
    ctx.quadraticCurveTo(R * 0.62, -R * 0.72, R * 0.12, -R * 0.62); ctx.quadraticCurveTo(-R * 0.3, -R * 0.6, -R * 0.5, -R * 0.1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8fd3d6'; ctx.strokeStyle = INK; ctx.lineWidth = 1; rr(ctx, -R * 0.3, -R * 0.82, R * 0.36, R * 0.1, 2); ctx.fill(); ctx.stroke(); // hair clip
    brows(ctx, R, 2.0, expr === 'angry', -0.26, 0.42, 0.2);
    eyes(ctx, R, 'smile', expr, -0.02, 0.42, 0.2);
    ctx.fillStyle = 'rgba(235,120,120,.22)'; for (const cx of [0.08, 0.8]) { ctx.beginPath(); ctx.arc(R * cx, R * 0.3, R * 0.12, 0, 7); ctx.fill(); }
    nose(ctx, R, 0.9, 0.2);
    mouth(ctx, R, 'grin', expr, 0.44, 0.5);
  },
  // T.Buddha — short black hair, deeper tan skin, small moustache, steady serious expression
  buddha(ctx, R, expr) {
    const skin = '#ad724c', hair = '#0e0c0c';
    faceBase(ctx, R, skin, 0.92, 1.06);
    ear(ctx, R, skin, 1.1, -0.34);
    ctx.fillStyle = hair; ctx.beginPath(); ctx.moveTo(-R * 0.95, R * 0.0);
    ctx.quadraticCurveTo(-R * 1.02, -R * 1.02, R * 0.05, -R * 1.08); ctx.quadraticCurveTo(R * 0.86, -R * 1.04, R * 0.92, -R * 0.56);
    ctx.quadraticCurveTo(R * 0.5, -R * 0.7, R * 0.0, -R * 0.66); ctx.quadraticCurveTo(-R * 0.4, -R * 0.6, -R * 0.56, -R * 0.1); ctx.closePath(); ctx.fill();
    brows(ctx, R, 3.2, expr === 'angry', -0.24, 0.42, 0.18);
    eyes(ctx, R, 'normal', expr, 0.0, 0.42, 0.18);
    nose(ctx, R, 0.9, 0.22);
    ctx.fillStyle = '#1a1210'; ctx.beginPath(); ctx.moveTo(R * 0.2, R * 0.4); ctx.quadraticCurveTo(R * 0.44, R * 0.3, R * 0.68, R * 0.38); ctx.lineTo(R * 0.64, R * 0.44); ctx.quadraticCurveTo(R * 0.44, R * 0.38, R * 0.24, R * 0.46); ctx.closePath(); ctx.fill(); // moustache
    mouth(ctx, R, 'line', expr === 'angry' ? 'shout' : expr, 0.44, 0.58);
  },
  // Spear warrior (fictional, fantasy): bronze crested helmet, cheek guards
  spearman(ctx, R, expr) {
    const skin = '#d9a77e';
    faceBase(ctx, R, skin, 0.9, 1.02);
    ctx.fillStyle = '#c9a548'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-R * 0.98, R * 0.3); ctx.quadraticCurveTo(-R * 1.08, -R * 1.08, R * 0.05, -R * 1.1); ctx.quadraticCurveTo(R * 1.0, -R * 1.04, R * 1.0, -R * 0.3); ctx.lineTo(R * 0.6, -R * 0.3); ctx.lineTo(R * 0.6, R * 0.1); ctx.lineTo(R * 0.4, R * 0.1); ctx.lineTo(R * 0.38, -R * 0.4); ctx.lineTo(-R * 0.6, -R * 0.4); ctx.lineTo(-R * 0.5, R * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b8322c'; ctx.beginPath(); ctx.moveTo(-R * 0.7, -R * 1.0); ctx.quadraticCurveTo(-R * 0.1, -R * 1.55, R * 0.6, -R * 1.02); ctx.quadraticCurveTo(-R * 0.1, -R * 1.25, -R * 0.7, -R * 1.0); ctx.fill(); ctx.stroke(); // crest
    brows(ctx, R, 2.6, true, -0.22, 0.4, 0.12);
    eyes(ctx, R, 'normal', expr, 0.02, 0.36, 0.08);
    mouth(ctx, R, 'flat', expr === 'angry' ? 'shout' : expr, 0.3, 0.52);
  }
});

// ---------- arenas (boss stages; not in the normal arena list) ----------
const BOSS_ARENA = (extra) => Object.assign({ floor: 760, wallL: 40, wallR: 1760, decor: [], platforms: [], spawns: { '1v1': [560, 1240], '2v2': [560, 380, 1240, 1420] }, boss: true }, extra);
function woodFloor(g, F, c1, c2) {
  g.fillStyle = c1; g.fillRect(-500, F, 2900, 700);
  g.strokeStyle = c2; g.lineWidth = 3; for (let x = -480; x < 2400; x += 110) { g.beginPath(); g.moveTo(x, F); g.lineTo(x - 50, F + 500); g.stroke(); }
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-500, F, 2900, 12);
}
function tileFloor(g, F, c1, c2) {
  g.fillStyle = c1; g.fillRect(-500, F, 2900, 700);
  g.strokeStyle = c2; g.lineWidth = 2; for (let x = -480; x < 2400; x += 90) { g.beginPath(); g.moveTo(x, F); g.lineTo(x - 30, F + 500); g.stroke(); }
  for (let y = F + 40; y < F + 500; y += 50) { g.beginPath(); g.moveTo(-500, y); g.lineTo(2400, y); g.stroke(); }
  g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(-500, F, 2900, 10);
}
function wallPaint(g, F, top, bottom, skirt) {
  const w = g.createLinearGradient(0, -500, 0, F); w.addColorStop(0, top); w.addColorStop(1, bottom);
  g.fillStyle = w; g.fillRect(-500, -600, 2900, F + 600);
  if (skirt) { g.fillStyle = skirt; g.fillRect(-500, F - 70, 2900, 70); }
}
function windowPane(g, x, y, w, h) {
  g.fillStyle = '#bfe3f5'; g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(x + w * 0.15, y); g.lineTo(x + w * 0.45, y); g.lineTo(x + w * 0.1, y + h); g.lineTo(x - w * 0.2 + w * 0.2, y + h); g.closePath(); g.fill();
  g.strokeStyle = '#e8e2d4'; g.lineWidth = 10; g.strokeRect(x, y, w, h); g.lineWidth = 6; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.stroke();
}
function signBoard(g, x, y, w, h, en, th, bg, fg) {
  g.fillStyle = bg; rr(g, x, y, w, h, 14); g.fill(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 5; g.stroke();
  g.fillStyle = fg; g.font = '900 40px "Baloo 2", system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(en, x + w / 2, y + h * 0.36);
  thaiText(g, th, x + w / 2, y + h * 0.74, 22, fg, 600);
}

Object.assign(ARENAS, {
  // Boss 2: computer classroom — rows of desks, monitors with code, a projector screen
  comlab: BOSS_ARENA({
    name: 'Computer Lab', thai: 'ห้องคอมพิวเตอร์', bg: '#1d2533',
    desc: 'Boss stage: the computer classroom. Rows of monitors, humming towers and a projector still showing the lesson.',
    paint(g, P, W) {
      const F = W.floor;
      wallPaint(g, F, '#cfd9e3', '#e7edf2', '#9fb1c2');
      g.fillStyle = '#f4f6f8'; g.fillRect(-500, -560, 2900, 90); // ceiling
      for (let x = -400; x < 2300; x += 300) { g.fillStyle = '#ffffff'; g.fillRect(x, -470, 200, 16); g.fillStyle = 'rgba(255,255,240,.35)'; g.fillRect(x - 20, -454, 240, 6); }
      for (const x of [-300, 1700]) windowPane(g, x, 60, 260, 300);
      // projector screen with code
      g.fillStyle = '#fafbfc'; g.fillRect(560, 40, 680, 380); g.strokeStyle = '#8a96a3'; g.lineWidth = 8; g.strokeRect(560, 40, 680, 380);
      g.fillStyle = '#1e2430'; g.fillRect(590, 70, 620, 320);
      g.font = '700 28px ui-monospace, Menlo, monospace'; g.textAlign = 'left'; g.textBaseline = 'middle';
      const lines = [['#c678dd', 'def ', '#61afef', 'greet', '#e6e6e6', '():'], ['#e6e6e6', '    ', '#56b6c2', 'print', '#e6e6e6', '("', '#98c379', 'hello world', '#e6e6e6', '")'], ['', ''], ['#7f8c98', '# บทที่ 3: ภาษาไพทอนเบื้องต้น'], ['#61afef', 'greet', '#e6e6e6', '()']];
      lines.forEach((ln, i) => { let x = 620; for (let k = 0; k < ln.length; k += 2) { if (!ln[k]) continue; g.fillStyle = ln[k]; g.fillText(ln[k + 1], x, 110 + i * 52); x += g.measureText(ln[k + 1]).width; } });
      signBoard(g, 1300, 70, 340, 120, 'COMPUTER LAB', 'ห้องปฏิบัติการคอมพิวเตอร์', '#2b6cb0', '#ffffff');
      // two rows of desks with monitors and towers
      for (const [y, s, dark] of [[560, 0.8, 0.82], [690, 1, 1]]) {
        for (let x = -360; x < 2300; x += 300 * s) {
          const dw = 250 * s;
          g.fillStyle = dark < 1 ? '#a88b6a' : '#b8986f'; g.fillRect(x, y, dw, 16 * s); g.fillStyle = '#8a6e50'; g.fillRect(x + 10 * s, y + 16 * s, 12 * s, F - y - 16 * s); g.fillRect(x + dw - 22 * s, y + 16 * s, 12 * s, F - y - 16 * s);
          for (const mx of [0.25, 0.7]) {
            const cx = x + dw * mx;
            g.fillStyle = '#23262d'; rr(g, cx - 48 * s, y - 86 * s, 96 * s, 66 * s, 5); g.fill();
            g.fillStyle = mx < 0.5 ? '#1b3550' : '#173a2a'; g.fillRect(cx - 42 * s, y - 80 * s, 84 * s, 52 * s);
            g.fillStyle = mx < 0.5 ? '#3b82c4' : '#43b36a'; for (let i = 0; i < 4; i++) g.fillRect(cx - 36 * s, y - 72 * s + i * 11 * s, (20 + ((x * 7 + i * 13) % 40)) * s, 4 * s);
            g.fillStyle = '#3a3d45'; g.fillRect(cx - 5 * s, y - 20 * s, 10 * s, 20 * s); g.fillRect(cx - 22 * s, y - 4 * s, 44 * s, 4 * s);
            g.fillStyle = '#d9dde3'; g.fillRect(cx - 34 * s, y + 2 * s, 68 * s, 8 * s); // keyboard
          }
          g.fillStyle = '#2d3038'; g.fillRect(x + dw * 0.45, y + 30 * s, 34 * s, 70 * s); g.fillStyle = '#4cff8a'; g.fillRect(x + dw * 0.45 + 6 * s, y + 40 * s, 4 * s, 4 * s); // tower
        }
      }
      tileFloor(g, F, '#c8ccd2', '#b2b7bf');
    }
  }),
  // Boss 3: social studies teachers' office — desks, globes, bookshelves, world map
  socialoffice: BOSS_ARENA({
    name: 'Social Studies Office', thai: 'ห้องพักครูสังคมศึกษา', bg: '#3a2a1e',
    desc: 'Boss stage: the social studies teachers\' office. Maps on the wall, globes on every desk, and very heavy textbooks.',
    paint(g, P, W) {
      const F = W.floor;
      wallPaint(g, F, '#efe1c4', '#f6ecd8', '#c9a882');
      g.fillStyle = '#fbf6ea'; g.fillRect(-500, -560, 2900, 90);
      // world map
      g.fillStyle = '#7fc1e6'; g.fillRect(520, 40, 760, 380); g.strokeStyle = '#6b4a2c'; g.lineWidth = 12; g.strokeRect(520, 40, 760, 380);
      g.fillStyle = '#9ccf6b';
      for (const [x, y, rx, ry] of [[650, 170, 90, 70], [720, 300, 50, 80], [930, 160, 70, 50], [960, 290, 60, 90], [1110, 180, 120, 70], [1190, 340, 50, 34]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0.3, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; for (let x = 560; x < 1280; x += 80) { g.beginPath(); g.moveTo(x, 50); g.lineTo(x, 410); g.stroke(); } for (let y = 80; y < 420; y += 70) { g.beginPath(); g.moveTo(530, y); g.lineTo(1270, y); g.stroke(); }
      signBoard(g, 1330, 60, 360, 120, 'SOCIAL STUDIES', 'กลุ่มสาระสังคมศึกษาฯ', '#8a3b2a', '#fff3d6');
      // bookshelves
      for (const sx of [-380, 160, 1720]) {
        g.fillStyle = '#7a5232'; g.fillRect(sx, 80, 300, F - 80); g.fillStyle = '#5f3e24';
        for (let y = 140; y < F - 40; y += 120) { g.fillRect(sx + 10, y + 96, 280, 12); for (let bx = sx + 18; bx < sx + 280; bx += 22) { g.fillStyle = ['#c0392b', '#2f6db5', '#e2b04a', '#3f8f5a', '#7d4fa0', '#d9783c'][(bx + y) % 6 | 0]; g.fillRect(bx, y + 30 + ((bx * 3) % 20), 18, 66 - ((bx * 3) % 20)); } g.fillStyle = '#5f3e24'; }
      }
      // teachers' desks with globes, stacks of books and papers
      for (const x of [-200, 520, 1180, 1800]) {
        g.fillStyle = '#8b5e38'; g.fillRect(x, 610, 360, 22); g.fillStyle = '#6e4a2c'; g.fillRect(x + 10, 632, 340, F - 632);
        g.fillStyle = '#5a3c22'; for (const dx of [40, 200]) g.fillRect(x + dx, 650, 120, 50);
        drawGlobe(g, x + 90, 560, 34, x);
        for (let i = 0; i < 4; i++) { g.fillStyle = ['#2f6db5', '#c0392b', '#e2b04a', '#3f8f5a'][i]; g.fillRect(x + 190, 596 - i * 14, 90 - i * 6, 13); }
        g.fillStyle = '#fbfbf6'; g.save(); g.translate(x + 300, 604); g.rotate(-0.1); g.fillRect(-26, -4, 52, 6); g.restore();
      }
      woodFloor(g, F, '#9a6b42', '#86592f');
    }
  }),
  // Boss 4: a normal classroom with students standing at the back, watching
  classwatch: BOSS_ARENA({
    name: 'Classroom (Audience)', thai: 'ห้องเรียน (มีผู้ชม)', bg: '#2b2440',
    desc: 'Boss stage: an ordinary classroom — except the whole class is standing at the back to watch.',
    spectators: true,
    paint(g, P, W) {
      const F = W.floor;
      wallPaint(g, F, '#f1e7c9', '#f7eed6', '#cdb88e');
      g.fillStyle = '#2e5a3c'; g.fillRect(470, 40, 860, 360); g.strokeStyle = '#7a5232'; g.lineWidth = 16; g.strokeRect(470, 40, 860, 360);
      g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '700 44px "Baloo 2", system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
      thaiText(g, 'คะแนนความประพฤติ', 900, 120, 46, 'rgba(255,255,255,.9)', 700);
      thaiText(g, 'คุยในห้อง  -1   ·   ไม่ส่งงาน  -1   ·   มาสาย  -1', 900, 210, 30, 'rgba(255,255,255,.8)', 500);
      g.font = '800 70px "Baloo 2", system-ui'; g.fillStyle = 'rgba(255,240,150,.9)'; g.fillText('-1', 900, 310);
      for (const x of [-320, 1600]) windowPane(g, x, 60, 280, 320);
      g.fillStyle = '#1f3a5f'; g.fillRect(-500, -560, 2900, 70);
      woodFloor(g, F, '#b07c4c', '#946538');
    },
    // students standing along the back wall: cached crowd sprites, a few frames of idle movement
    dyn(ctx, v, t) {
      if (!Crowd.atlas) Crowd.buildAtlas();
      const A = Crowd.atlas, cw = Crowd.cellW, chh = Crowd.cellH;
      const list = this._spec || (this._spec = Array.from({ length: 18 }, (_, i) => ({ x: -180 + i * 112 + (i * 37) % 40, look: (i * 5) % Crowd.looks, phase: i * 53, period: 90 + (i * 17) % 70, s: 0.95 + ((i * 7) % 5) * 0.02 })));
      const y = this.floor - 60;
      for (const p of list) {
        if (p.x < v.x1 - 80 || p.x > v.x2 + 80) continue;
        const m = (t + p.phase) % 520, fr = m < 36 ? 2 : (m > 300 && m < 328) ? 3 : ((t + p.phase) % p.period < p.period / 2 ? 0 : 1);
        ctx.drawImage(A, fr * cw, p.look * chh, cw, chh, p.x - cw * p.s / 2, y - chh * p.s, cw * p.s, chh * p.s);
      }
    }
  }),
  // Boss 5: teachers' meeting room — long table, chairs, documents, projector, water dispenser
  meeting: BOSS_ARENA({
    name: 'Teachers\' Meeting Room', thai: 'ห้องประชุมครู', bg: '#2a2f3a',
    desc: 'Boss stage: the teachers\' meeting room. Agendas, document folders, a long table and an air conditioner that never works.',
    paint(g, P, W) {
      const F = W.floor;
      wallPaint(g, F, '#dfe4e8', '#eef1f3', '#8e9aa6');
      g.fillStyle = '#f7f8f9'; g.fillRect(-500, -560, 2900, 90);
      g.fillStyle = '#f2f2f2'; rr(g, 1420, 20, 300, 90, 10); g.fill(); g.fillStyle = '#c7cdd3'; for (let i = 0; i < 5; i++) g.fillRect(1440, 70 + i * 6, 260, 2); // air conditioner
      g.fillStyle = '#fafbfc'; g.fillRect(560, 40, 680, 340); g.strokeStyle = '#8a96a3'; g.lineWidth = 8; g.strokeRect(560, 40, 680, 340);
      thaiText(g, 'วาระการประชุม', 900, 100, 44, '#2b3a55', 700);
      ['1. เรื่องแจ้งเพื่อทราบ', '2. ผลการเรียน ภาคเรียนที่ 2', '3. คะแนนจิตพิสัย', '4. เรื่องอื่น ๆ'].forEach((s, i) => thaiText(g, s, 900, 170 + i * 50, 28, '#3d4a63', 500));
      signBoard(g, 80, 70, 340, 120, 'MEETING ROOM', 'ห้องประชุม', '#4b5d78', '#ffffff');
      // long meeting table with chairs, folders and water bottles
      for (let x = -360; x < 2300; x += 210) { g.fillStyle = '#2b3445'; rr(g, x + 60, 540, 90, 130, 14); g.fill(); g.fillStyle = '#39445a'; g.fillRect(x + 66, 560, 78, 60); }
      g.fillStyle = '#9b7350'; g.fillRect(-500, 620, 2900, 26); g.fillStyle = '#7d5a3c'; g.fillRect(-500, 646, 2900, 12);
      for (let x = -300; x < 2300; x += 260) { g.fillStyle = '#7a8fb8'; g.fillRect(x, 604, 60, 16); g.fillStyle = '#ffffff'; g.fillRect(x + 70, 610, 50, 10); g.fillStyle = 'rgba(180,220,255,.85)'; g.fillRect(x + 140, 586, 16, 34); g.fillStyle = '#4aa3df'; g.fillRect(x + 140, 582, 16, 6); }
      for (let x = -300; x < 2300; x += 600) { g.fillStyle = '#5c4632'; g.fillRect(x + 20, 658, 16, F - 658); g.fillRect(x + 420, 658, 16, F - 658); }
      tileFloor(g, F, '#8f97a3', '#7e8692');
    }
  }),
  // Boss 6: Buddhist prayer room — altar with tiered tables, lotus offerings, candles, soft golden light
  prayer: BOSS_ARENA({
    name: 'Prayer Room', thai: 'ห้องพระ', bg: '#2a1a10',
    desc: 'Boss stage: the school prayer room. A quiet altar, lotus offerings and warm golden light — please keep your voice down.',
    paint(g, P, W) {
      const F = W.floor;
      wallPaint(g, F, '#7a3a1e', '#a6582a', '#5a2a14');
      g.fillStyle = 'rgba(255,214,120,.12)'; g.beginPath(); g.ellipse(900, 260, 700, 420, 0, 0, 7); g.fill();
      // carved wooden frame and the altar (tiered tables with offerings; the image itself is left out of the stage)
      g.fillStyle = '#5a2a14'; g.fillRect(560, 0, 680, 440); g.fillStyle = '#c99a3a'; g.fillRect(580, 20, 640, 400);
      g.fillStyle = '#8a1f1f'; g.fillRect(600, 40, 600, 360);
      g.strokeStyle = '#e9c35a'; g.lineWidth = 4; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(900, 400, 80 + i * 50, Math.PI, 0); g.stroke(); }
      for (const [w, y] of [[520, 460], [420, 520], [320, 580]]) { g.fillStyle = '#b8862e'; g.fillRect(900 - w / 2, y, w, 20); g.fillStyle = '#8a5a1a'; g.fillRect(900 - w / 2 + 10, y + 20, w - 20, 40); g.fillStyle = '#e9c35a'; g.fillRect(900 - w / 2, y, w, 4); }
      for (const x of [700, 1100]) { g.fillStyle = '#f3e6c8'; g.fillRect(x - 6, 400, 12, 60); g.fillStyle = '#ffcf5a'; g.beginPath(); g.ellipse(x, 392, 6, 12, 0, 0, 7); g.fill(); } // candles
      for (const x of [780, 1020]) drawLotus(g, x, 456, 22, '#f2a2c0'); // lotus offerings
      g.fillStyle = '#3f7a3a'; for (const x of [860, 940]) { g.beginPath(); g.ellipse(x, 512, 20, 8, 0, 0, 7); g.fill(); }
      // lotus motifs on the walls
      for (const x of [-250, 150, 1650, 2050]) { g.globalAlpha = 0.35; drawLotus(g, x, 260, 70, '#ffd9a0'); g.globalAlpha = 1; }
      // hanging lanterns
      for (const x of [-100, 300, 1500, 1900]) { g.strokeStyle = '#3a1a0a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, -560); g.lineTo(x, 40); g.stroke(); g.fillStyle = '#e9a23a'; rr(g, x - 26, 40, 52, 70, 18); g.fill(); g.fillStyle = 'rgba(255,240,180,.6)'; g.fillRect(x - 14, 54, 28, 42); }
      // woven mat on the polished wood
      woodFloor(g, F, '#6e3d1c', '#5c3116');
      g.fillStyle = '#c7a25a'; g.fillRect(300, F + 30, 1200, 140); g.strokeStyle = '#a9843f'; g.lineWidth = 2; for (let x = 300; x < 1500; x += 16) { g.beginPath(); g.moveTo(x, F + 30); g.lineTo(x, F + 170); g.stroke(); }
    }
  })
});
function drawLotus(g, x, y, r, c) {
  g.save(); g.translate(x, y);
  g.fillStyle = c; g.strokeStyle = 'rgba(120,40,70,.55)'; g.lineWidth = Math.max(1, r * 0.06);
  for (const [a, s] of [[-1.1, 0.8], [1.1, 0.8], [-0.55, 0.95], [0.55, 0.95], [0, 1.05]]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-r * 0.34, -r * 0.6 * s, 0, -r * s); g.quadraticCurveTo(r * 0.34, -r * 0.6 * s, 0, 0); g.fill(); g.stroke(); g.restore(); }
  g.fillStyle = '#ffd66b'; g.beginPath(); g.ellipse(0, -r * 0.1, r * 0.22, r * 0.12, 0, 0, 7); g.fill();
  g.restore();
}
