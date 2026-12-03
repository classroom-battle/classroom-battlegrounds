// ===== UPDATE 06: Yangzi, MamyPoko, Love, Master Chef, The Yapper (+ boss stage & unlock) =====
// Everything is built on the existing systems: defChar/mkPunch moves, hits[] boxes resolved by
// Combat (block / dodge / armor / combo scaling all apply), Entity projectiles, FX particles and SFX.
// New status effects (cotton, dizzy, burn, salute, transformation shield, talking slow) live on the
// Fighter (fighter.js) so they tick, expire and sync online in one place.

// ---------------- art helpers ----------------
function drawSword(ctx, x, y, ang, ext) { // ceremonial sabre (กระบี่) held in the front hand
  const r = ang * D2R + 0.05, len = 66 + ext * 0.35;
  const dx = Math.sin(r), dy = Math.cos(r);
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx * len, y + dy * len); ctx.stroke();
  ctx.strokeStyle = '#eef3f8'; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + dx * 8, y + dy * 8); ctx.lineTo(x + dx * (len - 4), y + dy * (len - 4)); ctx.stroke();
  // gold hand guard + grip
  ctx.strokeStyle = '#c99a2e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 9, r + 1.2, r + 3.6); ctx.stroke();
  ctx.strokeStyle = '#6b3b1f'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x - dx * 4, y - dy * 4); ctx.lineTo(x - dx * 12, y - dy * 12); ctx.stroke();
  ctx.fillStyle = '#e8c35a'; ctx.beginPath(); ctx.arc(x - dx * 13, y - dy * 13, 3, 0, 7); ctx.fill();
}
function drawLadle(ctx, x, y, ang) {
  const r = ang * D2R, dx = Math.sin(r), dy = Math.cos(r);
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx * 30, y + dy * 30); ctx.stroke();
  ctx.strokeStyle = '#c7ccd4'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#c7ccd4'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + dx * 34, y + dy * 34, 6, 0, 7); ctx.fill(); ctx.stroke();
}
function drawPaddle(ctx, x, y, a2) { // Love's ping pong paddle: wooden handle + red rubber face
  const r = a2 * D2R, dx = Math.sin(r), dy = Math.cos(r);
  ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx * 12, y + dy * 12); ctx.stroke();
  ctx.strokeStyle = '#c98a4b'; ctx.lineWidth = 4; ctx.stroke();
  ctx.save(); ctx.translate(x + dx * 24, y + dy * 24); ctx.rotate(-r);
  ctx.fillStyle = '#d8262e'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, 11, 13, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(-2, -3, 6, 3.6, 5); ctx.stroke();
  ctx.restore();
}
function drawPot(ctx, x, y, k) { // steaming pot for Boiling Water Splash
  ctx.save(); ctx.translate(x + 10, y + 2); ctx.globalAlpha *= Math.min(1, k);
  ctx.fillStyle = '#9aa3ad'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(-14, -10); ctx.lineTo(18, -10); ctx.lineTo(15, 12); ctx.lineTo(-11, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5fc4ff'; ctx.fillRect(-12, -10, 28, 4);
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(-22, -8); ctx.moveTo(18, -6); ctx.lineTo(26, -8); ctx.stroke();
  ctx.restore();
}
// Yangzi's red ceremonial tunic (generic ceremonial details: gold collar & buttons, white belt,
// epaulettes, ribbon bars + medals and silver parachutist wings)
function drawGuardTunic(ctx, bw, L) {
  ctx.fillStyle = '#e8c35a'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-bw * 0.32, -L - 4); ctx.lineTo(bw * 0.36, -L - 4); ctx.lineTo(bw * 0.3, -L + 5); ctx.lineTo(-bw * 0.26, -L + 5); ctx.closePath(); ctx.fill(); ctx.stroke(); // high collar
  ctx.fillStyle = '#ffd86b'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(bw * 0.24, -L + 12 + i * 8, 2.2, 0, 7); ctx.fill(); } // buttons
  ctx.fillStyle = '#e8c35a'; ctx.beginPath(); ctx.ellipse(-bw * 0.38, -L + 1, 9, 4, -0.2, 0, 7); ctx.fill(); ctx.stroke(); // epaulette
  // silver parachutist wings
  ctx.fillStyle = '#dfe6ee'; ctx.strokeStyle = '#7b8794'; ctx.lineWidth = 1;
  const wx = bw * 0.02, wy = -L * 0.8;
  ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 8, wy - 5, wx + 16, wy - 1); ctx.lineTo(wx + 8, wy + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx - 8, wy - 5, wx - 14, wy - 1); ctx.lineTo(wx - 7, wy + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c7d0da'; ctx.beginPath(); ctx.ellipse(wx, wy - 1, 2.5, 4, 0, 0, 7); ctx.fill();
  // ribbon bars + medals
  const cols = ['#ffd23f', '#3b6fd8', '#ffffff', '#2fa84f', '#d62f3a', '#ffd23f'];
  for (let i = 0; i < 6; i++) { ctx.fillStyle = cols[i]; ctx.fillRect(-bw * 0.12 + (i % 3) * 6, -L * 0.66 + Math.floor(i / 3) * 4, 6, 4); }
  ctx.strokeStyle = INK; ctx.lineWidth = 0.8; ctx.strokeRect(-bw * 0.12, -L * 0.66, 18, 8);
  for (let i = 0; i < 2; i++) { const mx = -bw * 0.06 + i * 9, my = -L * 0.42; ctx.fillStyle = i ? '#d62f3a' : '#3b6fd8'; ctx.fillRect(mx - 2, my - 7, 4, 6); ctx.fillStyle = '#e8c35a'; ctx.beginPath(); ctx.arc(mx, my + 2, 3.5, 0, 7); ctx.fill(); ctx.stroke(); }
  // white belt with gold buckle
  ctx.fillStyle = '#f4f4f0'; ctx.fillRect(-bw * 0.47, -4, bw * 0.95, 8); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.strokeRect(-bw * 0.47, -4, bw * 0.95, 8);
  ctx.fillStyle = '#e8c35a'; ctx.fillRect(bw * 0.12, -4, 9, 8);
}
// MamyPoko's transformation: the same body and skeleton as always (his own head and face), but everything below the
// neck turns into fluffy white cotton — puffy torso, thick fluffy arms and legs, cotton hands and feet. Original design.
const COTTON_W = '#fbfbf7', COTTON_SH = '#e3e6eb';
let _cottonCh = null;
function cottonBody(ch) {
  if (!_cottonCh || _cottonCh.base !== ch) _cottonCh = Object.assign({}, ch, { base: ch, skin: COTTON_W, fluff: true, fluffW: 5, shirt: COTTON_W, shirtShade: COTTON_SH, shorts: COTTON_W, legSkin: COTTON_W, armSkin: COTTON_W, glove: COTTON_W, sockC: COTTON_W, shoe: COTTON_W, diaper: false });
  return _cottonCh;
}
function drawFluffTorso(ctx, bw, L, belly) {
  // a ring of cotton bumps along the torso outline + soft fibre strokes
  ctx.fillStyle = COTTON_W; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
  const pts = [[-0.5, -0.95], [-0.6, -0.6], [-0.58, -0.25], [-0.48, 0.02], [0.5, -0.95], [0.62 + belly, -0.6], [0.6 + belly, -0.25], [0.5, 0.02], [0, -1.08]];
  ctx.beginPath(); for (const [x, y] of pts) { ctx.moveTo(bw * x + 8, L * y); ctx.arc(bw * x, L * y, 8, 0, 7); } ctx.stroke(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -L * 0.48, bw * (0.52 + belly * 0.5), L * 0.56, 0, 0, 7); ctx.fill();
  ctx.fillStyle = COTTON_SH; ctx.beginPath(); ctx.ellipse(-bw * 0.36, -L * 0.45, bw * 0.16, L * 0.44, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#a3abb5'; ctx.lineWidth = 1.3; ctx.beginPath();
  for (const [x, y] of [[-0.1, -0.8], [0.2, -0.55], [-0.15, -0.3], [0.25, -0.15], [0.05, -0.65]]) { ctx.moveTo(bw * x, L * y); ctx.quadraticCurveTo(bw * x + 4, L * y - 4, bw * x + 8, L * y); }
  ctx.stroke();
}

// MamyPoko's original mascot suit body: puffy sky-blue cloud costume, white cloud belly patch with a star badge
// (designed for this game — not a copy of any brand's mascot). In the big form the star glows.
function drawMascotSuit(ctx, bw, L, big) {
  ctx.fillStyle = '#a9dcff'; ctx.strokeStyle = INK; ctx.lineWidth = 3; // round, puffy costume body
  ctx.beginPath(); ctx.ellipse(bw * 0.02, -L * 0.48, bw * 0.78, L * 0.62, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8cc8ee'; ctx.beginPath(); ctx.ellipse(-bw * 0.36, -L * 0.44, bw * 0.28, L * 0.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = 'rgba(80,130,170,.55)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); for (const [x, y, r] of [[0.0, -0.42, 0.34], [-0.2, -0.3, 0.22], [0.22, -0.3, 0.22], [0.02, -0.2, 0.26]]) { ctx.moveTo(bw * x + bw * r, L * y); ctx.arc(bw * x, L * y, bw * r, 0, 7); } ctx.fill();
  if (big) { ctx.fillStyle = 'rgba(255,220,80,.45)'; ctx.beginPath(); ctx.arc(bw * 0.02, -L * 0.36, 11, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.beginPath();
  for (let k = 0; k < 10; k++) { const r = k % 2 ? 3 : 7, an = k * Math.PI / 5 - Math.PI / 2; ctx.lineTo(bw * 0.02 + Math.cos(an) * r, -L * 0.36 + Math.sin(an) * r); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-bw * 0.28, -L * 0.75, 5, 3.4, 5.2); ctx.stroke(); // soft sheen
}
// on-body status visuals (cheap: a few shapes per affected fighter)
function drawStatus(ctx, f) {
  const x = f.x, top = f.y - f.height, T = FRAME;
  if (f.cotton > 0) { // fluffy cotton stuck on the legs and body
    const a = Math.min(1, f.cotton / 30); ctx.globalAlpha = a; ctx.fillStyle = '#fbfdff'; ctx.strokeStyle = 'rgba(150,170,190,.8)'; ctx.lineWidth = 1.5;
    for (const [dx, dy, r] of [[-12, 0.82, 13], [12, 0.88, 12], [0, 0.55, 15], [-16, 0.4, 10], [15, 0.3, 9]]) { ctx.beginPath(); ctx.arc(x + dx, f.y - f.height * (1 - dy) - 8, r, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  if (f.dizzy > 0) { // swirling stink + spiral over the head
    ctx.strokeStyle = '#7ad66b'; ctx.lineWidth = 2.5;
    ctx.beginPath(); for (let i = 0; i < 26; i++) { const a = T * 0.2 + i * 0.5, r = i * 0.9; ctx.lineTo(x + Math.cos(a) * r, top - 14 + Math.sin(a) * r * 0.45); } ctx.stroke();
    ctx.strokeStyle = 'rgba(120,200,110,.55)';
    for (let i = 0; i < 2; i++) { const sx = x + (i ? 20 : -22); ctx.beginPath(); ctx.moveTo(sx, top + 30); ctx.quadraticCurveTo(sx + 6 * Math.sin(T * 0.2 + i), top + 15, sx, top); ctx.stroke(); }
  }
  if (f.burn > 0) { // scalded: little flames + steam
    for (let i = 0; i < 3; i++) {
      const ph = ((T * 0.08 + i * 0.33) % 1), fx = x + (i - 1) * 16, fy = f.y - f.height * (0.35 + i * 0.18) - ph * 18;
      ctx.globalAlpha = 1 - ph; ctx.fillStyle = i % 2 ? '#ff9a3c' : '#ff5a2a';
      ctx.beginPath(); ctx.moveTo(fx - 5, fy + 6); ctx.quadraticCurveTo(fx, fy - 12, fx + 5, fy + 6); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (f.shield > 0) { // transformation shield bubble (fades as it is used up)
    ctx.strokeStyle = `rgba(150,215,255,${0.25 + 0.5 * f.shield / 25})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, f.y - f.height * 0.5, f.ch.hurtW * 0.9, f.height * 0.6, 0, 0, 7); ctx.stroke();
  }
}

// ---------------- heads (faces from the five reference photos) ----------------
Object.assign(HEADS, {
  // 10. Yangzi — wide face, short black hair with a soft fringe, black browline glasses, calm closed smile.
  // Wears a black ceremonial peaked cap with a tall black plume (taken off while it's thrown).
  yangzi(ctx, R, expr) {
    const skin = '#d9a47e', hair = '#14100e', hat = !HEAD_OPT.hatOff;
    ctx.fillStyle = hair; ctx.beginPath(); ctx.ellipse(-R * 0.14, -R * 0.22, R * 0.98, R * 0.88, 0, 0, 7); ctx.fill();
    faceBase(ctx, R, skin, 0.95, 1.04);
    ear(ctx, R, skin, 1.1, -0.36);
    ctx.fillStyle = hair; ctx.beginPath(); ctx.moveTo(-R * 0.98, R * 0.1);
    ctx.quadraticCurveTo(-R * 1.1, -R * 0.9, -R * 0.1, -R * 1.12); ctx.quadraticCurveTo(R * 0.85, -R * 1.08, R * 1.0, -R * 0.36);
    for (const [px, py] of [[0.82, -0.3], [0.62, -0.44], [0.44, -0.26], [0.24, -0.42], [0.02, -0.28], [-0.2, -0.4], [-0.4, -0.12]]) ctx.lineTo(R * px, R * py);
    ctx.lineTo(-R * 0.6, R * 0.16); ctx.closePath(); ctx.fill();
    brows(ctx, R, 2.6, expr === 'angry', -0.2, 0.42, 0.18);
    eyes(ctx, R, 'normal', expr, 0.0, 0.42, 0.18);
    // browline glasses: thick black top rims, thin lower rims
    ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
    for (const ex of [0.18, 0.6]) { ctx.beginPath(); ctx.moveTo(R * (ex - 0.2), -R * 0.13); ctx.lineTo(R * (ex + 0.2), -R * 0.13); ctx.stroke(); }
    ctx.lineWidth = 1.2; ctx.strokeStyle = '#8a8f98';
    for (const ex of [0.18, 0.6]) { ctx.beginPath(); ctx.moveTo(R * (ex - 0.2), -R * 0.13); ctx.quadraticCurveTo(R * (ex - 0.2), R * 0.15, R * ex, R * 0.15); ctx.quadraticCurveTo(R * (ex + 0.2), R * 0.15, R * (ex + 0.2), -R * 0.13); ctx.stroke(); }
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(R * 0.38, -R * 0.12); ctx.lineTo(R * 0.4, -R * 0.12); ctx.moveTo(-R * 0.02, -R * 0.12); ctx.lineTo(-R * 0.4, -R * 0.06); ctx.stroke();
    nose(ctx, R, 0.9, 0.22);
    mouth(ctx, R, expr === 'angry' ? 'flat' : 'smirk', expr === 'angry' ? 'shout' : expr, 0.44, 0.52);
    if (hat) {
      // plume (black, swept back) behind the crown
      ctx.fillStyle = '#0d0c10'; ctx.strokeStyle = '#2a2830'; ctx.lineWidth = 1;
      for (let i = 0; i < 7; i++) { const a = -1.75 - i * 0.12; ctx.beginPath(); ctx.ellipse(-R * 0.1 + Math.cos(a) * R * 0.42, -R * 0.98 + Math.sin(a) * R * 0.42, R * 0.15, R * 0.48, a + 1.57, 0, 7); ctx.fill(); ctx.stroke(); }
      // crown + band + peak
      ctx.fillStyle = '#16151b'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-R * 0.9, -R * 0.52); ctx.quadraticCurveTo(-R * 1.05, -R * 1.05, -R * 0.1, -R * 1.12); ctx.quadraticCurveTo(R * 0.9, -R * 1.1, R * 0.95, -R * 0.58); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c9a23a'; ctx.fillRect(-R * 0.86, -R * 0.66, R * 1.78, R * 0.13);
      ctx.fillStyle = '#0b0a0e'; ctx.beginPath(); ctx.moveTo(R * 0.2, -R * 0.56); ctx.quadraticCurveTo(R * 1.0, -R * 0.62, R * 1.25, -R * 0.38); ctx.lineTo(R * 0.25, -R * 0.42); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8c35a'; ctx.beginPath(); ctx.arc(R * 0.4, -R * 0.86, R * 0.13, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke(); // cap badge
    }
  },
  // 11. MamyPoko — round cheerful face, short neat side-parted hair, crinkled smiling eyes, big toothy smile
  mamypoko(ctx, R, expr) {
    if (HEAD_OPT.big) { // transformed: the whole head is fluffy white cotton too (same face features, no hair)
      ctx.fillStyle = COTTON_W; ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.beginPath();
      for (let i = 0; i < 9; i++) { const an = -Math.PI * 0.95 + i / 8 * Math.PI * 0.9, x = Math.cos(an) * R * 0.92, y = Math.sin(an) * R * 0.92 - R * 0.06; ctx.moveTo(x + R * 0.22, y); ctx.arc(x, y, R * 0.22, 0, 7); }
      ctx.stroke(); const puffs = new Path2D(); for (let i = 0; i < 9; i++) { const an = -Math.PI * 0.95 + i / 8 * Math.PI * 0.9, x = Math.cos(an) * R * 0.92, y = Math.sin(an) * R * 0.92 - R * 0.06; puffs.moveTo(x + R * 0.22 - 1.2, y); puffs.arc(x, y, R * 0.22 - 1.2, 0, 7); }
      faceBase(ctx, R, COTTON_W, 0.96, 1.02);
      ctx.fillStyle = COTTON_W; ctx.fill(puffs); // cotton crown over the top of the face outline
      ear(ctx, R, COTTON_W, 1.12, -0.38);
      ctx.fillStyle = COTTON_SH; ctx.beginPath(); ctx.ellipse(-R * 0.62, R * 0.1, R * 0.2, R * 0.55, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#a3abb5'; ctx.lineWidth = 1.3; ctx.beginPath();
      for (const [x, y] of [[-0.4, -0.7], [0.1, -0.85], [0.5, -0.62], [-0.2, -0.48]]) { ctx.moveTo(R * x, R * y); ctx.quadraticCurveTo(R * x + 4, R * y - 4, R * x + 8, R * y); }
      ctx.stroke();
      brows(ctx, R, 2.4, expr === 'angry', -0.24, 0.42, 0.18);
      eyes(ctx, R, 'smile', expr, -0.02, 0.42, 0.18);
      nose(ctx, R, 0.88, 0.18);
      mouth(ctx, R, 'grin', expr, 0.44, 0.5);
      return;
    }
    const skin = '#e7b48e', hair = '#16110e';
    faceBase(ctx, R, skin, 0.96, 1.02);
    ear(ctx, R, skin, 1.12, -0.38);
    ctx.fillStyle = hair; ctx.beginPath(); ctx.moveTo(-R * 0.96, R * 0.12);
    ctx.quadraticCurveTo(-R * 1.08, -R * 0.95, -R * 0.05, -R * 1.08); ctx.quadraticCurveTo(R * 0.86, -R * 1.04, R * 0.98, -R * 0.42);
    ctx.quadraticCurveTo(R * 0.6, -R * 0.56, R * 0.3, -R * 0.46); ctx.quadraticCurveTo(0, -R * 0.62, -R * 0.3, -R * 0.4); ctx.lineTo(-R * 0.6, R * 0.12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-R * 0.2, -R * 0.95); ctx.quadraticCurveTo(R * 0.2, -R * 1.0, R * 0.55, -R * 0.82); ctx.stroke();
    brows(ctx, R, 2.4, expr === 'angry', -0.24, 0.42, 0.18);
    eyes(ctx, R, 'smile', expr, -0.02, 0.42, 0.18);
    ctx.fillStyle = 'rgba(235,120,110,.25)'; for (const cx of [0.08, 0.78]) { ctx.beginPath(); ctx.arc(R * cx, R * 0.3, R * 0.12, 0, 7); ctx.fill(); }
    nose(ctx, R, 0.88, 0.18);
    mouth(ctx, R, 'grin', expr, 0.44, 0.5);
  },
  // 12. Love — slim, long face, black hair with a long side-swept fringe, calm eyes, small pout
  love(ctx, R, expr) {
    const skin = '#e2b48c', hair = '#141012';
    ctx.fillStyle = hair; ctx.beginPath(); ctx.ellipse(-R * 0.15, -R * 0.2, R * 0.92, R * 0.95, 0, 0, 7); ctx.fill();
    faceBase(ctx, R, skin, 0.82, 1.1);
    ear(ctx, R, skin, 1.05, -0.32);
    ctx.fillStyle = hair; ctx.beginPath(); ctx.moveTo(-R * 0.9, R * 0.25);
    ctx.quadraticCurveTo(-R * 1.08, -R * 0.9, -R * 0.1, -R * 1.14); ctx.quadraticCurveTo(R * 0.8, -R * 1.12, R * 0.92, -R * 0.4);
    ctx.quadraticCurveTo(R * 0.76, -R * 0.2, R * 0.66, -R * 0.06); ctx.lineTo(R * 0.52, -R * 0.3); ctx.quadraticCurveTo(R * 0.2, -R * 0.18, -R * 0.1, -R * 0.42);
    ctx.lineTo(-R * 0.36, -R * 0.2); ctx.lineTo(-R * 0.5, R * 0.22); ctx.closePath(); ctx.fill();
    brows(ctx, R, 2.2, expr === 'angry', -0.2, 0.38, 0.18);
    eyes(ctx, R, 'normal', expr, 0.0, 0.38, 0.18);
    nose(ctx, R, 0.84, 0.24);
    if (expr === 'normal') { ctx.fillStyle = '#c98576'; ctx.beginPath(); ctx.ellipse(R * 0.42, R * 0.56, R * 0.12, R * 0.05, 0, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(R * 0.3, R * 0.55); ctx.lineTo(R * 0.54, R * 0.54); ctx.stroke(); }
    else mouth(ctx, R, 'flat', expr, 0.42, 0.56);
  },
  // 13. Master Chef — round full face, thick black hair pushed up with a side-swept fringe, squinting eyes, wide open smile
  chef(ctx, R, expr) {
    const skin = '#f1c9a2', hair = '#120e0c';
    ctx.fillStyle = hair; ctx.beginPath(); ctx.ellipse(-R * 0.1, -R * 0.3, R * 0.98, R * 0.86, 0, 0, 7); ctx.fill();
    faceBase(ctx, R, skin, 1.0, 1.02);
    ear(ctx, R, skin, 1.15, -0.4);
    ctx.fillStyle = hair; ctx.beginPath(); ctx.moveTo(-R * 1.0, R * 0.02);
    ctx.quadraticCurveTo(-R * 1.15, -R * 1.0, -R * 0.1, -R * 1.28); ctx.quadraticCurveTo(R * 0.85, -R * 1.3, R * 1.02, -R * 0.62);
    ctx.quadraticCurveTo(R * 0.7, -R * 0.7, R * 0.4, -R * 0.52); ctx.quadraticCurveTo(R * 0.1, -R * 0.8, -R * 0.36, -R * 0.42); ctx.lineTo(-R * 0.62, R * 0.04); ctx.closePath(); ctx.fill();
    brows(ctx, R, 3.4, expr === 'angry', -0.22, 0.42, 0.16);
    eyes(ctx, R, expr === 'normal' ? 'smile' : 'normal', expr, 0.0, 0.42, 0.16);
    nose(ctx, R, 0.92, 0.22);
    mouth(ctx, R, 'grin', expr, 0.44, 0.52);
    // white chef's toque: band + puffy top
    const puffs = [[-0.5, -1.3, 0.42], [0.05, -1.48, 0.5], [0.58, -1.28, 0.42]];
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    for (const [x, y, r] of puffs) { ctx.beginPath(); ctx.arc(R * x, R * y, R * r, 0, 7); ctx.stroke(); } // outlines first…
    for (const [x, y, r] of puffs) { ctx.beginPath(); ctx.arc(R * x, R * y, R * r - 1.2, 0, 7); ctx.fill(); } // …then fill over the inner overlaps
    ctx.beginPath(); ctx.moveTo(-R * 0.86, -R * 0.62); ctx.lineTo(R * 0.92, -R * 0.62); ctx.lineTo(R * 0.86, -R * 1.1); ctx.lineTo(-R * 0.82, -R * 1.1); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#d8dde4'; ctx.lineWidth = 1.5; for (const x of [-0.4, 0.05, 0.5]) { ctx.beginPath(); ctx.moveTo(R * x, -R * 1.08); ctx.lineTo(R * (x + 0.02), -R * 1.4); ctx.stroke(); }
  },
  // 14. The Yapper — big round face, short spiky crew cut, narrow eyes, chubby cheeks, sly smirk.
  // While attacking his mouth never stops moving (exaggerated talking).
  yapper(ctx, R, expr) {
    const skin = '#e6b38c', hair = '#15110f';
    faceBase(ctx, R, skin, 1.04, 1.04);
    ear(ctx, R, skin, 1.12, -0.42);
    ctx.fillStyle = hair; ctx.beginPath(); ctx.moveTo(-R * 1.0, -R * 0.1);
    const sp = [[-1.04, -0.56], [-0.9, -0.82], [-0.7, -0.98], [-0.42, -1.1], [-0.12, -1.14], [0.18, -1.12], [0.48, -1.02], [0.74, -0.86], [0.94, -0.6]];
    for (const [x, y] of sp) ctx.lineTo(R * x, R * y);
    ctx.lineTo(R * 0.86, -R * 0.52); ctx.lineTo(R * 0.7, -R * 0.62); ctx.lineTo(R * 0.52, -R * 0.5); ctx.lineTo(R * 0.3, -R * 0.62); ctx.lineTo(R * 0.06, -R * 0.5); ctx.lineTo(-R * 0.18, -R * 0.6); ctx.lineTo(-R * 0.4, -R * 0.4); ctx.lineTo(-R * 0.62, -R * 0.08); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1.2; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(R * (-0.6 + i * 0.3), -R * 0.98); ctx.lineTo(R * (-0.52 + i * 0.3), -R * 0.78); ctx.stroke(); }
    brows(ctx, R, 3, expr === 'angry', -0.22, 0.42, 0.16);
    eyes(ctx, R, expr === 'normal' ? 'lidded' : 'normal', expr, -0.02, 0.42, 0.16);
    ctx.fillStyle = 'rgba(225,120,100,.22)'; for (const cx of [0.06, 0.8]) { ctx.beginPath(); ctx.arc(R * cx, R * 0.34, R * 0.15, 0, 7); ctx.fill(); }
    nose(ctx, R, 0.92, 0.2);
    if (expr === 'angry') { // yapping: the mouth flaps open and shut
      const o = 0.06 + Math.abs(Math.sin(FRAME * 0.55)) * 0.16;
      ctx.fillStyle = '#5a1a1a'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.ellipse(R * 0.46, R * 0.56, R * 0.2, R * o, 0, 0, 7); ctx.fill(); ctx.stroke();
      if (o > 0.12) { ctx.fillStyle = '#ff8a8a'; ctx.beginPath(); ctx.ellipse(R * 0.46, R * (0.56 + o * 0.5), R * 0.1, R * o * 0.35, 0, 0, 7); ctx.fill(); }
    } else mouth(ctx, R, 'smirk', expr, 0.46, 0.55);
  }
});
// while Endless Talking runs the Yapper's mouth keeps flapping even outside the attack pose
const _yapHead = HEADS.yapper; HEADS.yapper = (ctx, R, expr) => _yapHead(ctx, R, HEAD_OPT.talk && expr === 'normal' ? 'angry' : expr);

// ---------------- entities ----------------
// Yangzi's thrown cap: flies out, turns round, flies back to his head. It can hit each target once on the
// way out and once on the way back. It always comes home (caught, or returned instantly after a timeout).
// ---- Love: Rapid Ping Pong Shots — every ball is its own projectile with its own hit check ----
class PingBall extends Entity {
  constructor(owner, x, y, vx, last) { super(owner); this.isProjectile = true; this.x = x; this.y = y; this.vx = vx; this.last = last ? 1 : 0; }
  update(g) {
    const px = this.x; this.t++; this.x += this.vx;
    // swept box: covers this frame's travel so a fast ball can't skip through a thin target
    const box = this.rect(Math.min(px, this.x) - 7, this.y - 8, Math.abs(this.x - px) + 14, 16);
    if (Settings.hitboxes) g.debugBox(box);
    for (const e of g.fighters) {
      if (e.team === this.team || !e.alive || Math.abs(e.x - this.x) > 110 || !rectsOverlap(box, e.hurtbox())) continue;
      const r = Combat.hit(this.owner, e, this.last
        ? { cat: 'ranged', dmg: 2.3, kind: 'hit', kb: [5, 2.5], stun: 18, power: 3, hitstop: 3, color: '#ff8a3d', sfx: 'pong', dir: sign(this.vx) }
        : { cat: 'ranged', dmg: 1.7, kind: 'hit', kb: [1.2, 0], stun: 13, power: 2, hitstop: 2, color: '#ff8a3d', sfx: 'pong', dir: sign(this.vx) }, this.x - this.vx, g, { hx: this.x, hy: this.y });
      this.confirm(r);
      if (r === 'block' && e.state === 'blockstun') e.hitstun = Math.max(e.hitstun, 13); // keep the guard up between balls so a held block stops the whole volley
      if (r !== 'miss') { // one ball = one hit at most; a dodge lets it fly on through
        this.dead = true; FX.sparks(this.x, this.y, '#ffb35c', 5, 5, -sign(this.vx)); FX.ring(this.x, this.y, '#fff3d6', 22, 8, 2);
        return;
      }
    }
    if (this.t >= 22 || this.x < WORLD.wallL || this.x > WORLD.wallR) { this.dead = true; FX.p({ x: this.x, y: this.y, vx: -this.vx * 0.15, vy: -2, g: 0.35, life: 18, size: 4, color: '#fff7ea', floor: true }); } // limited range: the ball drops away
  }
  draw(ctx) {
    const d = sign(this.vx);
    ctx.globalAlpha = 0.35; ctx.strokeStyle = '#ffd9a8'; ctx.lineWidth = 6; ctx.lineCap = 'round'; // subtle motion trail
    ctx.beginPath(); ctx.moveTo(this.x - d * 30, this.y); ctx.lineTo(this.x - d * 6, this.y); ctx.stroke();
    ctx.globalAlpha = 1; ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(this.x, this.y, 6, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.arc(this.x - 1.5, this.y - 1.5, 1.8, 0, 7); ctx.fill();
  }
}
class YHat extends Entity {
  constructor(owner) {
    super(owner); this.isProjectile = true; this.dir = owner.facing; this.x = owner.x + this.dir * 30; this.y = owner.y - owner.height + 6;
    this.vx = this.dir * 14; this.vy = 0; this.phase = 'out'; this.dist = 0; this.rot = 0; this.hitSet = new Set();
  }
  update(g) {
    const o = this.owner; this.t++; this.rot += 0.5;
    if (!o.alive || this.t > 200) { o.hatOff = 0; this.dead = true; return; } // never lost
    if (this.phase === 'out') {
      this.x += this.vx; this.dist += Math.abs(this.vx);
      if (this.dist >= 400 || this.x < WORLD.wallL + 10 || this.x > WORLD.wallR - 10) { this.phase = 'back'; FX.sparks(this.x, this.y, '#e8c35a', 4, 3); }
    } else {
      const hx = o.x, hy = o.y - o.height + 6, dx = hx - this.x, dy = hy - this.y, d = Math.hypot(dx, dy) || 1;
      const sp = 15; this.vx = dx / d * sp; this.vy = dy / d * sp; this.x += this.vx; this.y += this.vy;
      if (d < 30) { o.hatOff = 0; this.dead = true; FX.ring(hx, hy, '#e8c35a', 30, 8, 3); SFX.play('ui'); return; }
    }
    const box = this.rect(this.x - 24, this.y - 14, 48, 28);
    if (Settings.hitboxes) g.debugBox(box);
    for (const e of g.fighters) {
      if (e.team === this.team || !e.alive || Math.abs(e.x - this.x) > 120) continue;
      const key = e.id * 2 + (this.phase === 'out' ? 0 : 1);
      if (this.hitSet.has(key) || !rectsOverlap(box, e.hurtbox())) continue;
      const dir = sign(this.vx) || this.dir;
      const r = Combat.hit(o, e, { cat: 'ranged', dmg: 5, kind: 'hit', kb: [4, 2], stun: 16, power: 4, color: '#e8c35a', sfx: 'hatthrow', dir }, this.x - dir * 10, g, { hx: this.x, hy: this.y });
      this.confirm(r); if (r !== 'miss') this.hitSet.add(key);
    }
  }
  draw(ctx) {
    ctx.save(); ctx.translate(this.x, this.y); ctx.scale(1, 0.55); ctx.rotate(this.rot);
    ctx.fillStyle = '#16151b'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(0, 0, 24, 18, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#c9a23a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, 0, 18, 13, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#e8c35a'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill();
    ctx.restore();
  }
}
// MamyPoko's cotton ball: no damage, sticks to whoever it hits and slows them down.
class CottonBall extends Entity {
  constructor(owner) { super(owner); this.isProjectile = true; this.dir = owner.facing; this.x = owner.x + this.dir * 34; this.y = owner.y - 90; this.vx = this.dir * 11.5; this.vy = -5.5; this.rot = 0; }
  update(g) {
    this.t++; this.x += this.vx; this.y += this.vy; this.vy += 0.3; this.rot += 0.1;
    if (this.y > WORLD.floor - 12 || this.x < WORLD.wallL || this.x > WORLD.wallR || this.t > 110) { this.poof(); return; }
    const box = this.rect(this.x - 20, this.y - 20, 40, 40);
    if (Settings.hitboxes) g.debugBox(box);
    for (const e of g.fighters) {
      if (e.team === this.team || !e.alive || Math.abs(e.x - this.x) > 120 || !rectsOverlap(box, e.hurtbox())) continue;
      if (e.inv > 0 || e.state === 'getup') { if (e.state === 'dodge' && e.lblT <= 0) { e.lblT = 24; FX.label(e.cx, e.textY(18), 'DODGE', '#7df9ff', 18); } continue; }
      const blocking = (e.state === 'block' || e.state === 'blockstun') && !e.guardLocked && (Math.abs(this.x - e.x) < 5 || sign(this.x - e.x) === e.facing);
      if (blocking) { FX.label(e.cx, e.textY(18), 'BLOCKED', '#9be7ff', 16); e.guard -= 6; e.guardDelay = GUARD.delay; SFX.play('block'); this.poof(); return; }
      e.cotton = Math.max(e.cotton, 240); e.lastAttacker = this.owner; // 4 s, refreshed — never stacked
      FX.label(e.cx, e.textY(18), 'COTTON!', '#ffffff', 22); SFX.play('cotton');
      if (this.owner.atk === this.atkRef && this.atkRef) this.atkRef.confirmed = true;
      this.poof(); return;
    }
  }
  poof() { this.dead = true; for (let i = 0; i < 7; i++) FX.p({ x: this.x + rand(-10, 10), y: this.y + rand(-10, 10), vx: rand(-2, 2), vy: rand(-2, 1), life: 26, size: rand(7, 12), color: 'rgba(255,255,255,', type: 'puff' }); }
  draw(ctx) {
    ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot);
    ctx.fillStyle = '#fbfdff'; ctx.strokeStyle = 'rgba(140,160,185,.9)'; ctx.lineWidth = 2;
    for (const [dx, dy, r] of [[0, 0, 15], [-11, -6, 10], [11, -7, 10], [-9, 8, 9], [10, 8, 9]]) { ctx.beginPath(); ctx.arc(dx, dy, r, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  }
}
// Love's spinning-top aura: swirl lines around him while he spins (purely visual, follows the owner).
// Love's Spinning Top: where in the spin we are, from the move's own frame counter.
// Returns null outside the spin (before the wind-up ends or after the last turn).
// n = turn index (0..TURNS-1), f = frame within the turn, p = 0..1 progress, c = cos of the turn angle.
function spinTurn(f) {
  const a = f.atk; if (!a || a.key !== 's3' || f.ch.id !== 'love' || f.state !== 'attack') return null;
  const m = f.ch.moves.s3, s = a.t - m.startup;
  if (s < 0 || s >= m.TURN * m.TURNS) return null;
  const n = Math.floor(s / m.TURN), fr = s - n * m.TURN, p = fr / m.TURN;
  return { n, f: fr, p, c: Math.cos(p * Math.PI * 2) };
}
class SpinAura extends Entity {
  constructor(owner) { super(owner); this.x = owner.x; this.y = owner.y; }
  update(g) { const o = this.owner; this.t++; if (o.atk !== this.atkRef || !o.alive || (o.atk && o.atk.t > o.ch.moves.s3.startup && !spinTurn(o))) { this.dead = true; return; } this.x = o.x; this.y = o.y; const sp = spinTurn(o); this.ph = sp ? sp.n + sp.p : 0; }
  draw(ctx) {
    if (this.owner && (this.owner.atk !== this.atkRef || !this.owner.alive) && !G.netGuest) return; // move already over: never draw a stale ring
    const a = (this.ph || 0) * Math.PI * 2;
    ctx.strokeStyle = 'rgba(255,95,162,.75)'; ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) { const yy = this.y - 40 - i * 34; ctx.beginPath(); ctx.ellipse(this.x, yy, 46 - i * 6, 9, 0, a + i, a + i + 3.6); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(this.x, this.y - 74, 52, 11, 0, -a, -a + 2.4); ctx.stroke();
  }
}
// Master Chef: a plate of Khao Kha Mu (rice + braised pork leg + egg + greens)
class KhaoKhaMu extends Entity {
  constructor(owner) { super(owner); this.isProjectile = true; this.dir = owner.facing; this.x = owner.x + this.dir * 40; this.y = owner.y - 100; this.vx = this.dir * 14; this.vy = -3.5; this.rot = 0; }
  update(g) {
    this.t++; this.x += this.vx; this.y += this.vy; this.vy += 0.24; this.rot += 0.18 * this.dir;
    if (this.y > WORLD.floor - 10 || this.x < WORLD.wallL || this.x > WORLD.wallR || this.t > 80) { this.smash(); return; }
    const box = this.rect(this.x - 22, this.y - 14, 44, 28);
    if (Settings.hitboxes) g.debugBox(box);
    for (const e of g.fighters) {
      if (e.team === this.team || !e.alive || Math.abs(e.x - this.x) > 120 || !rectsOverlap(box, e.hurtbox())) continue;
      const r = Combat.hit(this.owner, e, { cat: 'ranged', dmg: 8, kind: 'hit', kb: [6, 3], stun: 20, power: 5, color: '#c9773a', sfx: 'plate', dir: this.dir }, this.x - this.dir * 10, g, { hx: this.x, hy: this.y });
      this.confirm(r); if (r === 'miss') continue;
      if (r === 'hit') FX.label(e.cx, e.textY(18), 'ข้าวขาหมู!', '#ffb347', 20);
      this.smash(); return;
    }
  }
  smash() { this.dead = true; SFX.play('plate'); for (let i = 0; i < 8; i++) FX.p({ x: this.x, y: this.y, vx: rand(-4, 4), vy: rand(-5, -1), life: 24, size: rand(3, 5), color: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#8a4a24' : '#f5f0e0', drag: 0.95 }); }
  draw(ctx) {
    ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot * 0.25);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 4, 22, 7, 0, 0, 7); ctx.fill(); ctx.stroke(); // plate
    ctx.fillStyle = '#f7f3e6'; ctx.beginPath(); ctx.ellipse(-5, -1, 12, 7, 0, Math.PI, 0); ctx.fill(); // rice
    ctx.fillStyle = '#7a3e1c'; ctx.beginPath(); ctx.ellipse(7, -3, 9, 6, 0.3, 0, 7); ctx.fill(); ctx.stroke(); // pork leg
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(-12, 0, 3.5, 0, 7); ctx.fill(); // egg yolk
    ctx.fillStyle = '#4caf50'; ctx.fillRect(13, 0, 6, 3); // greens
    ctx.restore();
  }
}
// Master Chef: blue cheese bomb → explodes into a smell cloud
class CheeseBomb extends Entity {
  constructor(owner) { super(owner); this.isProjectile = true; this.dir = owner.facing; this.x = owner.x + this.dir * 34; this.y = owner.y - 100; this.vx = this.dir * 8.5; this.vy = -6; this.rot = 0; }
  update(g) {
    this.t++; this.x += this.vx; this.y += this.vy; this.vy += 0.4; this.rot += 0.22;
    let boom = this.y > WORLD.floor - 10 || this.t > 60 || this.x < WORLD.wallL + 10 || this.x > WORLD.wallR - 10;
    if (!boom) { const box = this.rect(this.x - 16, this.y - 16, 32, 32); for (const e of g.fighters) if (e.team !== this.team && e.alive && e.inv <= 0 && rectsOverlap(box, e.hurtbox())) { boom = true; break; } }
    if (!boom) return;
    this.dead = true; this.y = Math.min(this.y, WORLD.floor - 40); this.x = clamp(this.x, WORLD.wallL + 20, WORLD.wallR - 20);
    SFX.play('cheese'); FX.ring(this.x, this.y, '#8fd16b', 110, 16, 6); FX.shake(5);
    for (const e of g.fighters) {
      if (e.team === this.team || !e.alive || Math.hypot(e.x - this.x, e.cy - this.y) > 90) continue;
      const dir = sign(e.x - this.x) || this.dir;
      this.confirm(Combat.hit(this.owner, e, { cat: 'skill', dmg: 3, kind: 'hit', kb: [3, 2], stun: 14, power: 3, color: '#8fd16b', sfx: 'cheese', dir }, this.x, g));
    }
    g.entities.push(new SmellCloud(this.owner, this.x, this.y));
  }
  draw(ctx) {
    ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot);
    ctx.fillStyle = '#f2ead0'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-15, 10); ctx.lineTo(15, 10); ctx.lineTo(0, -14); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#4a7fd0'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-8, 6); ctx.lineTo(-2, 0); ctx.lineTo(-4, -4); ctx.moveTo(4, 7); ctx.lineTo(7, 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,200,100,.7)'; ctx.beginPath(); ctx.moveTo(0, -18); ctx.quadraticCurveTo(5, -24, 0, -30); ctx.stroke();
    ctx.restore();
  }
}
class SmellCloud extends Entity {
  constructor(owner, x, y) { super(owner); this.x = x; this.y = y; this.r = 115; this.life = 150; this.layer = 'front'; }
  update(g) {
    this.t++; if (this.t >= this.life) { this.dead = true; return; }
    if (this.t % 3) return; // check 20x a second (cheap)
    for (const e of g.fighters) {
      if (e.team === this.team || !e.alive || e.dizzy > 0 || e.dizzyImm > 0) continue;
      if (Math.hypot(e.x - this.x, e.cy - this.y) > this.r + 20) continue;
      if (e.inv > 0) continue;
      e.dizzy = 90; e.lastAttacker = this.owner; // 1.5 s of swapped left/right, then 1.5 s immunity
      FX.label(e.cx, e.textY(18), 'DIZZY!', '#8fd16b', 20);
    }
  }
  draw(ctx) {
    const a = Math.min(1, (this.life - this.t) / 30) * Math.min(1, this.t / 8);
    ctx.globalAlpha = a * 0.5; ctx.fillStyle = '#9fd77f';
    for (let i = 0; i < 6; i++) { const an = i * 1.05 + this.t * 0.02, rr = this.r * 0.55; ctx.beginPath(); ctx.arc(this.x + Math.cos(an) * rr, this.y + Math.sin(an) * rr * 0.6, this.r * 0.5, 0, 7); ctx.fill(); }
    ctx.globalAlpha = a * 0.55; ctx.strokeStyle = '#7fc25f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(this.x, this.y, this.r, 0, 7); ctx.stroke(); // exact area
    ctx.globalAlpha = a * 0.8; ctx.strokeStyle = '#5f9e44'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) { const sx = this.x + (i - 1) * 40; ctx.beginPath(); ctx.moveTo(sx, this.y + 20); ctx.quadraticCurveTo(sx + 12 * Math.sin(this.t * 0.15 + i), this.y - 10, sx, this.y - 40); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
}
// The Yapper: clap shockwave (each wave has its own hit list)
class ClapWave extends Entity {
  constructor(owner, big) { super(owner); this.isProjectile = true; this.dir = owner.facing; this.x = owner.x + this.dir * 40; this.y = owner.y - 90; this.vx = this.dir * 9; this.big = big ? 1 : 0; this.hitSet = new Set(); }
  update(g) {
    this.t++; this.x += this.vx;
    if (this.t > 40 || this.x < WORLD.wallL || this.x > WORLD.wallR) { this.dead = true; return; }
    const h = this.big ? 150 : 120, box = this.rect(this.x - 18, this.y - h / 2, 36, h);
    if (Settings.hitboxes) g.debugBox(box);
    for (const e of g.fighters) {
      if (e.team === this.team || !e.alive || this.hitSet.has(e.id) || Math.abs(e.x - this.x) > 100 || !rectsOverlap(box, e.hurtbox())) continue;
      const r = Combat.hit(this.owner, e, { cat: 'ranged', dmg: 3.5, kind: 'hit', kb: [4, 1], stun: 14, power: 3, color: '#c8a8ff', sfx: 'clap', dir: this.dir }, this.x - this.dir * 10, g, { hx: this.x, hy: e.cy });
      this.confirm(r); if (r !== 'miss') this.hitSet.add(e.id);
    }
  }
  draw(ctx) {
    const a = 1 - this.t / 40, h = this.big ? 150 : 120;
    ctx.globalAlpha = a; ctx.strokeStyle = '#b890ff'; ctx.lineWidth = 5;
    for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.ellipse(this.x - this.dir * i * 12, this.y, 12 + i * 4, h / 2 - i * 10, 0, this.dir > 0 ? -1.3 : Math.PI - 1.3, this.dir > 0 ? 1.3 : Math.PI + 1.3); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
}
// The Yapper: Endless Talking zone in front of him. Ticks damage every 30 frames, slows while you stay inside.
class TalkZone extends Entity {
  constructor(owner, len, w) { super(owner); this.dir = owner.facing; this.x = owner.x; this.y = owner.y; this.len = len; this.w = w; this.layer = 'back'; this.words = 0; }
  update(g) {
    const o = this.owner; this.t++;
    if (!o.alive || this.t > 180) { this.dead = true; return; } // lasts 3 s even if he gets hit; ends if he's KO'd
    if (!o.boss) { this.x = o.x; this.y = o.y; this.dir = o.facing; } // the boss's zone stays where he started talking (easy to read and step out of)
    o.talkT = 2; // keeps yapping while he moves
    if (this.t % 24 === 0) SFX.play('talk');
    if (this.t % 18 === 0) { const words = ['บลา บลา', 'YAP YAP', 'แล้วก็นะ…', 'BLAH!', 'ฟังก่อน!', '…และ…']; FX.label(this.x + this.dir * rand(60, this.len - 40), this.y - rand(120, 200), words[(this.words++) % words.length], '#d9c2ff', 16); }
    const x1 = this.dir > 0 ? this.x : this.x - this.len, x2 = this.dir > 0 ? this.x + this.len : this.x;
    for (const e of g.fighters) {
      if (e.team === this.team || !e.alive) continue;
      if (e.x < x1 || e.x > x2 || e.y < this.y - this.w) continue;
      if (e.inv > 0 && e.state === 'dodge') continue;
      e.talkSlow = 12; // slowed only while inside (wears off right after leaving)
      if (this.t % 30 === 0) {
        const blocking = (e.state === 'block' || e.state === 'blockstun') && !e.guardLocked && sign(o.x - e.x) === e.facing;
        Combat.dot(o, e, blocking ? 0.8 : 2.8, g, '#d9c2ff');
        if (blocking) { e.guard -= 4; e.guardDelay = GUARD.delay; }
      }
    }
  }
  draw(ctx) {
    const d = this.dir, a = Math.min(1, this.t / 10) * (this.t > 150 && this.t % 8 < 4 ? 0.45 : 1); // blinks when it's about to end
    const zx = d > 0 ? this.x + 20 : this.x - this.len;
    ctx.globalAlpha = 0.14 * a; ctx.fillStyle = '#a26bff'; ctx.fillRect(zx, this.y - this.w, this.len - 20, this.w);
    ctx.globalAlpha = 0.7 * a; ctx.strokeStyle = '#c8a8ff'; ctx.lineWidth = 2; ctx.strokeRect(zx, this.y - this.w, this.len - 20, this.w);
    ctx.globalAlpha = 0.6 * a; ctx.strokeStyle = '#c8a8ff'; ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) { const ph = ((this.t * 4 + i * this.len / 4) % this.len); ctx.beginPath(); ctx.ellipse(this.x + d * (30 + ph), this.y - 100, 14 + ph * 0.12, 60 + ph * 0.1, 0, d > 0 ? -1.2 : Math.PI - 1.2, d > 0 ? 1.2 : Math.PI + 1.2); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
}

// ---------------- characters ----------------
// ---------------- 10. YANGZI ----------------
defChar({
  id: 'yangzi', jumpSquat: 3, name: 'Yangzi', role: 'Special / Melee / Crowd Control', color: '#d62f3a', skin: '#d9a47e',
  walk: 5.0, run: 8.6, jump: 15.2, jumps: 2, weight: 1.0, scale: 1.0, bw: 27, headR: 25,
  guard: true, hatH: 18, shirt: '#c8202e', shirtShade: '#a5182a', longSleeve: true, glove: '#ffffff', shorts: '#1c1f2b', legSkin: '#1c1f2b', stripe: '#c8202e', sockC: '#14151c', shoe: '#0c0c10', sword: true,
  blurb: 'Turns up in his red ceremonial uniform, peaked cap, plume, medals and sabre. Precise sword thrusts, a boomerang cap and a parade-ground shout that freezes everyone mid-salute.',
  stats: { power: 4, speed: 3, range: 4, control: 5, combo: 3 },
  combos: ['Punch → Punch → Sword Thrust', 'Attention Command → (they salute) → Sword Thrust → Punch', 'Hat Throw on the way out → catch it on the way back for a second hit'],
  punchCancels: ['s1', 's2'],
  punch: [
    mkPunch({ arm: 'b', startup: 4, active: 3, recovery: 9, dmg: 3, box: { x: 8, y: -120, w: 58, h: 34 }, color: '#d62f3a' }),
    mkPunch({ arm: 'b', startup: 5, active: 3, recovery: 10, dmg: 3.2, box: { x: 8, y: -120, w: 60, h: 36 }, color: '#d62f3a' }),
    mkPunch({ arm: 'f', type: 'smash', startup: 7, active: 4, recovery: 14, dmg: 4.6, kb: [4, 4], stun: 20, box: { x: 6, y: -150, w: 74, h: 80 }, color: '#e8c35a' })
  ],
  airPunch: mkAirPunch({ color: '#d62f3a', dmg: 4, ext: { fa1: 100, fa2: 95, sword: 20 } }),
  moves: {
    s1: {
      name: 'Sword Thrust (จ้วงกระบี่)', desc: 'Steps in and drives the sabre straight forward. Long, narrow reach in front of him only (never behind). Blockable and dodgeable; hits each target once.',
      cd: 4, startup: 9, active: 5, recovery: 16, sfx: 'sword', cancels: ['punch', 's3'],
      ai: { min: 40, max: 170, dy: 60 },
      begin(f) { f.vx = f.facing * 5; },
      hits: [{ from: 9, to: 14, box: { x: 30, y: -132, w: 150, h: 40 }, dmg: 9, kb: [5, 1], stun: 18, power: 5, color: '#e8f4ff', sfx: 'sword' }],
      tick(f, g, t) { if (t === 9) { FX.p({ x: f.x + f.facing * 170, y: f.y - 112, vx: f.facing * 3, vy: 0, life: 10, size: 4, color: '#ffffff', type: 'spark' }); f.vx = f.facing * 8; } },
      pose: (f, t) => kf(t, [[0, {}], [7, { fa1: 30, fa2: 20, ba1: -30, ba2: 0, lean: -6, hy: 8, ffx: 10, bfx: -26, sword: 0 }], [9, { fa1: 92, fa2: 90, ba1: -60, ba2: -40, lean: 18, hy: 10, ffx: 40, bfx: -30, sword: 40 }], [16, { fa1: 92, fa2: 90, ba1: -60, ba2: -40, lean: 18, hy: 10, ffx: 40, bfx: -30, sword: 40 }], [30, {}]])
    },
    s2: {
      name: 'Hat Throw (ปาหมวก)', desc: 'Takes off his ceremonial cap and flings it forward like a boomerang. After about 400 units it turns back and returns to his head. It can hit once on the way out and once on the way back.',
      cd: 7, startup: 10, active: 0, recovery: 14, custom: true, sfx: 'hatthrow',
      ai: { min: 120, max: 420, dy: 90 },
      canUse: f => !(f.hatOff > 0),
      tick(f, g, t) {
        if (f.grounded) f.vx *= 0.7;
        if (t === 10) { const h = new YHat(f); g.entities.push(h); f.hatOff = 240; }
        if (t >= 24) f.atk.done = true;
      },
      pose: (f, t) => t < 6 ? pose({ fa1: 150, fa2: 200, ba1: 20, ba2: 140, lean: -4 }) : t < 10 ? pose({ fa1: 160, fa2: 250, ba1: 10, ba2: 120, lean: -10, hy: 6 }) : pose({ fa1: 95, fa2: 80, ba1: -40, ba2: -10, lean: 16, hy: 8, ffx: 30, bfx: -24 })
    },
    s3: {
      name: 'Attention Command (วันทยาวุธ!)', desc: 'Raises the sabre and bellows “วันทยาวุธ!”. Every opponent within the circle around him freezes and salutes for about 1.3 s. Blocking (facing him) stops it; teammates are never affected; anyone who just saluted is immune for 5 s, so it can\'t stun-lock.',
      cd: 16, startup: 22, active: 0, recovery: 20, custom: true, sfx: 'charge',
      ai: { min: 0, max: 220, dy: 120 },
      tick(f, g, t) {
        if (f.grounded) f.vx *= 0.6;
        if (t === 1) FX.mark(f.x, f.y, 230, '#ffd86b', 30); // exact reach of the shout
        if (t === 8 || t === 16) FX.ring(f.x, f.y - 100, '#e8c35a', 40 + t * 4, 10, 3);
        if (t === 22) {
          SFX.play('salute'); FX.shake(10);
          FX.ring(f.x, f.y - 80, '#ffd86b', 240, 18, 8); FX.ring(f.x, f.y - 80, '#ffffff', 160, 12, 5);
          FX.label(f.x, f.textY(20), 'วันทยาวุธ!', '#ffd86b', 30);
          for (const e of f.enemies(g)) {
            if (!e.alive || Math.abs(e.x - f.x) - e.ch.hurtW / 2 > 230 || Math.abs(e.y - f.y) > 200) continue;
            if (e.saluteImm > 0) { FX.label(e.cx, e.textY(18), 'IMMUNE', '#cfcfcf', 16); continue; }
            const dir = sign(e.x - f.x) || f.facing;
            const r = Combat.hit(f, e, { cat: 'skill', dmg: 4, kind: 'stun', stun: 80, kb: [2, 0], power: 6, color: '#ffd86b', sfx: 'salute', dir }, f.x, g, { hx: e.x, hy: e.cy });
            if (r === 'hit' && e.state === 'stunned') { e.saluteT = e.hitstun; e.saluteImm = e.hitstun + 300; f.atk.confirmed = true; FX.label(e.cx, e.textY(36), 'SALUTE!', '#ffd86b', 18); }
          }
        }
        if (t >= 42) f.atk.done = true;
      },
      pose: (f, t) => t < 22 ? pose({ fa1: 160, fa2: 175, ba1: -10, ba2: 0, lean: -8, hy: 2, head: -10, sword: 10 }) : pose({ fa1: 175, fa2: 180, ba1: -10, ba2: 0, lean: -12, hy: 0, head: -14, sword: 20 })
    }
  },
  victoryPose: t => pose({ fa1: 128, fa2: 222, ba1: -4, ba2: -2, hy: -2, lean: -4, ffx: 6, bfx: -6 })
});

// ---------------- 11. MAMYPOKO ----------------
defChar({
  id: 'mamypoko', jumpSquat: 3, name: 'MamyPoko', role: 'Debuff / Transformation / Close Combat', color: '#7ec8ff', skin: '#e7b48e',
  walk: 4.8, run: 8.2, jump: 15.0, jumps: 2, weight: 0.95, scale: 1.0, bw: 30, belly: 0.08, headR: 26, cottonForm: true,
  blurb: 'Always smiling, always ready to headbutt. Smothers opponents in cotton and, when things get serious, transforms completely into a giant, fluffy white cotton-puff creature.',
  stats: { power: 4, speed: 3, range: 2, control: 4, combo: 3 },
  combos: ['Punch → Punch → Headbutt', 'Cotton Throw (they slow down) → walk in → Headbutt → Punch', 'Transform → Headbutt and punches hit 30% harder'],
  punchCancels: ['s1', 's2'],
  punch: [
    mkPunch({ arm: 'f', startup: 4, active: 3, recovery: 9, dmg: 3, box: { x: 8, y: -120, w: 56, h: 34 }, color: '#7ec8ff' }),
    mkPunch({ arm: 'b', startup: 5, active: 3, recovery: 10, dmg: 3.4, box: { x: 8, y: -120, w: 58, h: 36 }, color: '#7ec8ff' }),
    mkPunch({ arm: 'f', type: 'belly', startup: 7, active: 4, recovery: 14, dmg: 5, kb: [6, 2], stun: 20, box: { x: 0, y: -110, w: 62, h: 60 }, color: '#7ec8ff' })
  ],
  airPunch: mkAirPunch({ color: '#7ec8ff', dmg: 4 }),
  moves: {
    s1: {
      name: 'Headbutt', desc: 'Lowers his head and charges a short distance into a big headbutt. Goes straight ahead (no tracking), blockable and dodgeable.',
      cd: 5, startup: 10, active: 8, recovery: 18, sfx: 'whoosh', cancels: ['punch', 's2'], friction: 0.9,
      ai: { min: 20, max: 150, dy: 60 },
      hits: [{ from: 10, to: 18, box: { x: 4, y: -165, w: 78, h: 70 }, dmg: 10, kb: [6, 3], stun: 22, power: 6, color: '#7ec8ff', sfx: 'headbutt' }],
      tick(f, g, t) { if (t === 10) { f.vx = f.facing * 11; FX.dust(f.x, f.y, 4); } if (t > 10 && t < 18 && t % 2 === 0) f.pushTrail(8); },
      pose: (f, t) => kf(t, [[0, {}], [8, { lean: -10, head: 14, hy: 10, ffx: 16, bfx: -24, fa1: -20, ba1: -30 }], [11, { lean: 38, head: 26, hy: 16, ffx: 40, bfx: -40, fa1: -60, fa2: -40, ba1: -70, ba2: -50 }], [20, { lean: 38, head: 26, hy: 16, ffx: 40, bfx: -40, fa1: -60, fa2: -40, ba1: -70, ba2: -50 }], [36, {}]])
    },
    s2: {
      name: 'Cotton Throw', desc: 'Lobs a big ball of cotton. NO damage — it sticks to whoever it hits for 4 s: much slower movement and much lower, slower jumps. They can still attack, block and dodge. Doesn\'t stack (it refreshes); blocking it in front knocks it away.',
      cd: 7, startup: 12, active: 0, recovery: 16, custom: true, sfx: 'cotton',
      ai: { min: 140, max: 520, dy: 160 },
      tick(f, g, t) { if (f.grounded) f.vx *= 0.7; if (t === 12) g.entities.push(new CottonBall(f)); if (t >= 28) f.atk.done = true; },
      pose: (f, t) => t < 12 ? pose({ fa1: -40, fa2: -10, ba1: 20, ba2: 140, lean: -8, hy: 6 }) : pose({ fa1: 140, fa2: 120, ba1: -20, ba2: 10, lean: 12, hy: 4, ffx: 26, bfx: -22 })
    },
    s3: {
      name: 'MamyPoko Transformation', desc: 'A spin, a cloud of baby powder… and he turns completely into a giant fluffy white cotton creature for 10 s: bigger body, attacks deal 30% more damage, he is knocked back less, and a 25-point shield soaks damage first. HP is never refilled and the max HP never changes; the shield vanishes when the form ends. Long cooldown.',
      cd: 23, startup: 30, active: 0, recovery: 10, custom: true, sfx: 'transform', armor: [4, 30],
      ai: { min: 0, max: 600, dy: 300 },
      canUse: f => !(f.big > 0),
      tick(f, g, t) {
        if (f.grounded) f.vx *= 0.6;
        if (t % 4 === 0 && t < 30) FX.p({ x: f.x + rand(-40, 40), y: f.y - rand(10, 150), vx: rand(-1, 1), vy: -rand(0.5, 1.5), life: 30, size: rand(8, 14), color: 'rgba(255,255,255,', type: 'puff' });
        if (t === 30) {
          f.big = 600; f.shield = 25; FX.shake(8); FX.ring(f.x, f.y - 90, '#bfe6ff', 160, 20, 8); FX.label(f.x, f.textY(24), 'MAMYPOKO MODE!', '#7ec8ff', 26);
          for (let i = 0; i < 16; i++) FX.p({ x: f.x, y: f.y - 80, vx: rand(-7, 7), vy: rand(-7, 3), life: 30, size: rand(8, 14), color: 'rgba(255,255,255,', type: 'puff' });
        }
        if (t >= 34) f.atk.done = true;
      },
      pose: (f, t) => t < 30 ? pose({ fa1: 160 + Math.sin(t * 0.7) * 20, fa2: 190, ba1: 150, ba2: 180, lean: Math.sin(t * 0.5) * 10, hy: 8 }) : pose({ fa1: 100, fa2: 170, ba1: 100, ba2: 170, lean: -6, hy: -4, fist: 1.4 })
    }
  },
  victoryPose: t => pose({ fa1: 160, fa2: 200 + Math.sin(t * 0.2) * 15, ba1: 150, ba2: 190 - Math.sin(t * 0.2) * 15, hy: Math.abs(Math.sin(t * 0.15)) * -8 })
});

// ---------------- 12. LOVE ----------------
defChar({
  id: 'love', jumpSquat: 2, name: 'Love', role: 'Mobility / Close Combat / Combo', color: '#ff5fa2', skin: '#e2b48c',
  walk: 5.8, run: 9.8, jump: 16.0, jumps: 2, weight: 0.95, scale: 0.97, bw: 25, headR: 25,
  blurb: 'Quiet, light on his feet and very hard to pin down. A burst of ping pong smashes starts his combos, a midair spin kick finishes them, and he can turn into a human spinning top.',
  stats: { power: 3, speed: 5, range: 2, control: 4, combo: 5 },
  combos: ['Ping Pong Shots → dash in → Punch → Air Spin Kick', 'Punch → Punch → Ping Pong Shots → Air Spin Kick', 'Spinning Top → jump over a projectile → spin into them'],
  punchCancels: ['s1', 's2'],
  punch: [
    mkPunch({ arm: 'f', startup: 3, active: 3, recovery: 8, dmg: 3, box: { x: 8, y: -118, w: 56, h: 32 }, color: '#ff5fa2' }),
    mkPunch({ arm: 'b', startup: 4, active: 3, recovery: 9, dmg: 3.2, box: { x: 8, y: -118, w: 58, h: 34 }, color: '#ff5fa2' }),
    mkPunch({ arm: 'f', type: 'kick', startup: 6, active: 4, recovery: 13, dmg: 4.5, kb: [5, 3], stun: 20, box: { x: 6, y: -82, w: 70, h: 56 }, color: '#ff5fa2', lunge: 3 })
  ],
  airPunch: mkAirPunch({ color: '#ff5fa2', dmg: 4, ext: { fl1: 95, fl2: 85, fa1: 120, fa2: 140, lean: -10 } }),
  moves: {
    s1: {
      name: 'Rapid Ping Pong Shots', desc: 'Pulls out a ping pong paddle and smashes 5 balls forward in quick succession. Each ball is its own projectile and hits once: 1.7 damage each, the last one 2.3 and a small knockback (about 7.4 total with combo scaling). Limited range (the balls drop after ~4 body lengths) and they fly straight at chest height: Dodge through them or block from the front (blocking stops the whole volley).',
      cd: 3, startup: 6, active: 0, recovery: 12, custom: true, sfx: 'pong', cancels: ['punch', 's2'], cancelFrom: 22,
      ai: { min: 0, max: 200, dy: 50 },
      SHOTS: [6, 10, 14, 18, 22],
      begin(f) { f.vx *= 0.3; },
      tick(f, g, t) {
        f.vx *= 0.8;
        const i = f.ch.moves.s1.SHOTS.indexOf(t);
        if (i >= 0) {
          const last = i === 4, y = f.y - 104 + (i % 2 ? 8 : -4);
          g.entities.push(new PingBall(f, f.x + f.facing * 44, y, f.facing * 14, last));
          SFX.play('pong'); FX.p({ x: f.x + f.facing * 46, y, vx: f.facing * 2, vy: -1, g: 0, life: 8, size: 5, color: '#ffffff' });
        }
        if (t >= 34) f.atk.done = true;
      },
      pose: (f, t) => {
        if (t < 6) return kf(t, [[0, {}], [5, { fa1: -20, fa2: -60, ba1: 30, ba2: 120, lean: -6, ffx: 24, bfx: -20, paddle: 1 }]]);
        const ph = ((t - 6) % 4) / 4, sw = Math.sin(ph * Math.PI); // a fast forehand flick every 4 frames
        return pose({ fa1: lerp(-10, 95, sw), fa2: lerp(-40, 80, sw), ba1: 30, ba2: 120, lean: lerp(-4, 10, sw), ffx: 24, bfx: -20, paddle: t < 30 ? 1 : 0.2 });
      }
    },
    s2: {
      name: 'Air Spin Kick', desc: 'Hops up and whips round in a full spinning kick. Hits all around him (but only within the kick\'s radius) once per target, with moderate knockback — a combo finisher.',
      cd: 5, startup: 7, active: 16, recovery: 12, sfx: 'spin', cancels: [],
      ai: { min: 0, max: 120, dy: 120 },
      hits: [{ from: 8, to: 24, box: { x: -78, y: -180, w: 156, h: 170 }, dmg: 10, kind: 'launch', kb: [8, 7], stun: 24, power: 6, color: '#ff5fa2', sfx: 'punch_love' }],
      tick(f, g, t) {
        if (t === 5) { f.vy = -10; f.grounded = false; f.vx = f.facing * 3.5; }
        f.atk.data.spin = t >= 6 && t <= 26 ? (t - 6) * 18 * f.facing : 0;
        if (t >= 8 && t <= 24 && t % 3 === 0) f.pushTrail(8);
      },
      end(f) { f.rot = 0; }, cancel(f) { f.rot = 0; },
      pose: (f, t) => t < 6 ? pose({ hy: 14, lean: 10, ffx: 18, bfx: -18 }) : pose({ ik: 0, fl1: 90, fl2: 92, bl1: -30, bl2: -60, fa1: 120, fa2: 150, ba1: -110, ba2: -90, lean: -4 })
    },
    s3: {
      name: 'Spinning Top', desc: 'Turns into a human spinning top for exactly 3 full turns (about 1.8 s). Steer with left/right (he drifts forward on his own), jump while spinning, and bump into opponents for damage: each opponent can be hit once per turn (3 hits max). After the third turn he stops at once. Press Dodge to stop early. A hit knocks him out of it.',
      cd: 13, startup: 8, active: 0, recovery: 12, custom: true, sfx: 'spin', friction: 1,
      ai: { min: 60, max: 360, dy: 120 },
      // One shared clock for the animation, the hit checks and the end of the move: the spin
      // runs on sim frames (fixed 60 Hz step, so render frame rate doesn't matter) and lasts
      // exactly TURNS turns of TURN frames each. Everything below reads spinTurn().
      TURN: 36, TURNS: 3,
      begin(f, g) { f.atk.data = { hits: {}, face: f.facing }; g.entities.push(new SpinAura(f)); },
      tick(f, g, t) {
        const d = f.atk.data, c = f.ctrl, m = f.ch.moves.s3;
        if (t < 8) { f.vx *= 0.7; return; }
        const spin = spinTurn(f);
        if (!spin || (t > 20 && c.buffered('dodge'))) { // 3rd turn finished (or Dodge): stop right now, no more hits
          if (c.buffered('dodge')) c.consume('dodge');
          f.atk.done = true; f.facing = d.face || f.facing; f.vx *= 0.4; return;
        }
        const dir = Math.abs(c.mx) > 0.15 ? sign(c.mx) : 0;
        if (dir) d.face = dir;
        const sp = 8 * f.speedMul(), want = (dir || d.face) * (dir ? sp : 3.5);
        f.vx = approach(f.vx, want, 0.7);
        if (c.buffered('jump') && f.grounded) { c.consume('jump'); f.vy = -12.5 * f.jumpMul(); f.grounded = false; SFX.play('jump'); }
        f.facing = spin.c >= 0 ? d.face : -d.face; // body faces front/back with the turn
        if (spin.f === 0) SFX.play('spin');
        if (t % 6 === 0) FX.dust(f.x, f.y, 1, 0.5);
        d.turn = spin.n + 1;
        for (const e of f.enemies(g)) {
          if (!e.alive || Math.abs(e.x - f.x) > 58 + e.ch.hurtW / 2 || e.y < f.y - 150 || e.y - e.height > f.y) continue;
          const rec = d.hits[e.id] || (d.hits[e.id] = { n: 0, turn: -1 });
          if (rec.n >= m.TURNS || rec.turn === spin.n) continue; // once per opponent per turn
          const kdir = sign(e.x - f.x) || d.face;
          const r = Combat.hit(f, e, { cat: 'multi', dmg: 5, kind: 'hit', kb: [7, 4], stun: 16, power: 4, color: '#ff5fa2', sfx: 'punch_love', dir: kdir }, f.x, g);
          if (r !== 'miss') { rec.n++; rec.turn = spin.n; if (r === 'hit') f.atk.confirmed = true; }
        }
      },
      end(f) { if (f.atk && f.atk.data.face) f.facing = f.atk.data.face; },
      cancel(f) { if (f.atk && f.atk.data.face) f.facing = f.atk.data.face; },
      pose: (f, t) => t < 8 ? pose({ hy: 10, lean: -6, fa1: 60, ba1: 60 }) : pose({ fa1: 92, fa2: 95, ba1: 92, ba2: 95, lean: 0, hy: 4, ffx: 6, bfx: -6, head: Math.sin(t) * 6 })
    }
  },
  victoryPose: t => pose({ ik: 0, fl1: 90, fl2: 92, bl1: 0, bl2: 0, fa1: 170, fa2: 180, ba1: -40, ba2: -20, lean: -6 })
});

// ---------------- 13. MASTER CHEF ----------------
defChar({
  id: 'chef', jumpSquat: 3, name: 'Master Chef', role: 'Ranged / Debuff / Damage Over Time', color: '#ff9f43', skin: '#f1c9a2',
  walk: 5.0, run: 8.4, jump: 14.8, jumps: 2, weight: 0.96, scale: 1.0, bw: 30, belly: 0.12, headR: 27, ladle: true, hatH: 26,
  blurb: 'Runs the best stall in the school canteen and never leaves his ladle behind. Throws Khao Kha Mu, stink-bombs with blue cheese, and settles things with a pot of boiling water.',
  stats: { power: 4, speed: 3, range: 5, control: 4, combo: 2 },
  combos: ['Punch → Punch → Khao Kha Mu Throw', 'Blue Cheese (they\'re dizzy) → Boiling Water Splash', 'Khao Kha Mu → walk in → Punch → Boiling Water Splash'],
  punchCancels: ['s1', 's3'],
  punch: [
    mkPunch({ arm: 'f', startup: 4, active: 3, recovery: 9, dmg: 3, box: { x: 8, y: -120, w: 56, h: 34 }, color: '#ff9f43' }),
    mkPunch({ arm: 'b', startup: 5, active: 3, recovery: 10, dmg: 3.3, box: { x: 8, y: -120, w: 58, h: 36 }, color: '#ff9f43' }),
    mkPunch({ arm: 'f', type: 'smash', startup: 7, active: 4, recovery: 14, dmg: 4.8, kb: [4, 4], stun: 20, box: { x: 6, y: -150, w: 70, h: 80 }, color: '#ff9f43' })
  ],
  airPunch: mkAirPunch({ color: '#ff9f43', dmg: 4 }),
  moves: {
    s1: {
      name: 'Khao Kha Mu Throw', desc: 'Frisbees a plate of ข้าวขาหมู at the opponent. A real arcing projectile: smashes on whoever it hits, on the floor or on the walls. Blockable and dodgeable.',
      cd: 5, startup: 12, active: 0, recovery: 14, custom: true, sfx: 'whoosh',
      ai: { min: 120, max: 560, dy: 140 },
      tick(f, g, t) { if (f.grounded) f.vx *= 0.7; if (t === 12) g.entities.push(new KhaoKhaMu(f)); if (t >= 26) f.atk.done = true; },
      pose: (f, t) => t < 12 ? pose({ fa1: -60, fa2: -20, ba1: 30, ba2: 120, lean: -10, hy: 6 }) : pose({ fa1: 100, fa2: 90, ba1: -30, ba2: 20, lean: 16, hy: 6, ffx: 28, bfx: -22 })
    },
    s2: {
      name: 'Blue Cheese Explosion', desc: 'Lobs a wedge of blue cheese that bursts on contact, on the floor or after a short fuse (3 damage) and leaves a smell cloud for 2.5 s. Anyone who wanders into it gets dizzy for 1.5 s (left and right swap) and then can\'t be dizzied again for 1.5 s.',
      cd: 10, startup: 14, active: 0, recovery: 16, custom: true, sfx: 'whoosh',
      ai: { min: 140, max: 420, dy: 160 },
      tick(f, g, t) { if (f.grounded) f.vx *= 0.7; if (t === 14) g.entities.push(new CheeseBomb(f)); if (t >= 30) f.atk.done = true; },
      pose: (f, t) => t < 14 ? pose({ fa1: -50, fa2: -10, ba1: 20, ba2: 140, lean: -10, hy: 8 }) : pose({ fa1: 150, fa2: 130, ba1: -20, ba2: 20, lean: 10, hy: 4, ffx: 24, bfx: -20 })
    },
    s3: {
      name: 'Boiling Water Splash', desc: 'Swings a pot and splashes boiling water forward: his biggest hit (11). On a clean hit the target is scalded for 4 s and loses 1.5 HP every 2/3 s (6 ticks max); hitting again only refreshes the timer. Blocking it stops the scald.',
      cd: 14, startup: 18, active: 8, recovery: 20, sfx: 'charge', cancels: [],
      ai: { min: 20, max: 190, dy: 70 },
      hits: [{ from: 18, to: 26, box: { x: 20, y: -150, w: 175, h: 150 }, dmg: 11, kb: [7, 4], stun: 24, power: 7, cat: 'heavy', color: '#7fd0ff', sfx: 'splash',
        onHit: (att, e, g, r) => { if (r === 'hit' && e.alive) { e.burn = 240; e.burnBy = att; e.burnTick = 0; FX.label(e.cx, e.textY(36), 'SCALDED!', '#ff8a5c', 18); SFX.play('sizzle'); } } }],
      tick(f, g, t) {
        if (t === 18) {
          SFX.play('splash');
          for (let i = 0; i < 18; i++) FX.p({ x: f.x + f.facing * 40, y: f.y - 110, vx: f.facing * rand(6, 15), vy: rand(-5, 3), life: 22, size: rand(3, 6), color: i % 3 ? '#7fd0ff' : '#e6f7ff', drag: 0.95 });
          for (let i = 0; i < 6; i++) FX.p({ x: f.x + f.facing * rand(60, 170), y: f.y - rand(40, 140), vx: 0, vy: -rand(0.5, 1.2), life: 40, size: rand(10, 16), color: 'rgba(240,248,255,', type: 'puff' });
        }
      },
      pose: (f, t) => kf(t, [[0, {}], [14, { fa1: -110, fa2: -90, ba1: -100, ba2: -80, lean: -16, hy: 8, pot: 1 }], [18, { fa1: -120, fa2: -100, ba1: -110, ba2: -90, lean: -18, hy: 8, pot: 1 }], [20, { fa1: 95, fa2: 80, ba1: 90, ba2: 75, lean: 22, hy: 12, ffx: 34, bfx: -26, pot: 1 }], [30, { fa1: 95, fa2: 80, ba1: 90, ba2: 75, lean: 22, hy: 12, ffx: 34, bfx: -26, pot: 1 }], [46, { pot: 0 }]])
    }
  },
  victoryPose: t => pose({ fa1: 150, fa2: 200, ba1: 40, ba2: 120 + Math.sin(t * 0.25) * 20, hy: 2 })
});

// ---------------- 14. THE YAPPER (unlockable) ----------------
const YAP = { clapN: 3, talkLen: 300, talkW: 210 }; // the boss raises these in later phases (per fighter, see boss.js)
defChar({
  id: 'yapper', jumpSquat: 3, name: 'The Yapper', role: 'Area Control / Sound Damage / Crowd Control', color: '#a26bff', skin: '#e6b38c',
  walk: 5.4, run: 8.8, jump: 14.5, jumps: 2, weight: 0.9, scale: 1.02, bw: 31, belly: 0.14, headR: 28, mic: true, locked: true,
  blurb: 'Has never once stopped talking. Laughs while he punches the air, claps out shockwaves, and his Endless Talking turns any room into a slow, painful lecture. Unlock him by beating him in his boss stage.',
  stats: { power: 3, speed: 2, range: 4, control: 5, combo: 3 },
  combos: ['Punch → Laughing Air Punches', 'Rapid Clap Shockwaves to keep them out → Endless Talking when they walk in', 'Punch → Punch → Rapid Clap Shockwaves (point blank)'],
  punchCancels: ['s1', 's2'],
  punch: [
    mkPunch({ arm: 'f', startup: 4, active: 3, recovery: 9, dmg: 3, box: { x: 8, y: -120, w: 56, h: 34 }, color: '#a26bff' }),
    mkPunch({ arm: 'b', startup: 5, active: 3, recovery: 10, dmg: 3.3, box: { x: 8, y: -120, w: 58, h: 36 }, color: '#a26bff' }),
    mkPunch({ arm: 'f', type: 'belly', startup: 7, active: 4, recovery: 14, dmg: 4.8, kb: [6, 2], stun: 20, box: { x: 0, y: -110, w: 62, h: 60 }, color: '#a26bff' })
  ],
  airPunch: mkAirPunch({ color: '#a26bff', dmg: 4 }),
  moves: {
    s1: {
      name: 'Laughing Air Punches', desc: 'Bursts out laughing and machine-guns the air in front of him: 8 quick punches of 2.3 each (combo scaling applies) and the last one knocks back. Each punch can hit only once; stepping away, dodging or a counter-hit stops it.',
      cd: 5, startup: 10, active: 40, recovery: 14, sfx: 'laugh', cancels: [],
      ai: { min: 0, max: 125, dy: 60 },
      hits: Array.from({ length: 8 }, (_, i) => ({ from: 10 + i * 5, to: 13 + i * 5, group: i + 1, box: { x: 8, y: -140, w: 112, h: 70 }, dmg: i === 7 ? 4 : 2.3, kb: i === 7 ? [6, 3] : [0.8, 0], stun: i === 7 ? 18 : 12, power: i === 7 ? 4 : 2, cat: 'multi', color: '#c8a8ff', sfx: 'punch_yapper' })),
      tick(f, g, t) {
        if (t === 2) FX.label(f.x, f.textY(10), 'HAHAHA!', '#d9c2ff', 22);
        if (t === 2) FX.mark(f.x + f.facing * 60, f.y, 60, '#c8a8ff', 48);
        if (t >= 10 && t < 50 && f.grounded) f.vx = f.facing * 1.6; // shuffles forward while punching
        if (t >= 10 && t < 50 && t % 5 === 0) FX.ring(f.x + f.facing * rand(60, 90), f.y - rand(90, 130), '#e2d2ff', 18, 6, 2);
        if (t === 30) SFX.play('laugh');
      },
      pose: (f, t) => {
        if (t < 10) return pose({ lean: -14, head: -16, hy: 6, fa1: 30, fa2: 60, ba1: 20, ba2: 50 });
        const k = Math.floor((t - 10) / 5) % 2, s = (t - 10) % 5 < 3;
        return pose({ lean: 12, hy: 8, ffx: 24, bfx: -20, fa1: k ? 90 : 40, fa2: k ? 90 : 140, ba1: k ? 40 : 90, ba2: k ? 140 : 90, fist: s ? 1.2 : 1 });
      }
    },
    s2: {
      name: 'Rapid Clap Shockwaves', desc: 'Claps three times, fast. Every clap sends a sound shockwave forward (about 360 units, each with its own hit check): 3.5 damage and a small push each. Block them in front, dodge through or jump over.',
      cd: 6, startup: 10, active: 0, recovery: 14, custom: true, sfx: 'clap',
      ai: { min: 120, max: 400, dy: 80 },
      tick(f, g, t) {
        if (f.grounded) f.vx *= 0.7;
        const n = f.clapN || YAP.clapN, gap = 10;
        if (t >= 12 && (t - 12) % gap === 0 && (t - 12) / gap < n) { g.entities.push(new ClapWave(f, f.boss)); SFX.play('clap'); FX.ring(f.x + f.facing * 26, f.y - 92, '#e2d2ff', 30, 6, 3); }
        if (t >= 12 + gap * (n - 1) + 14) f.atk.done = true;
      },
      pose: (f, t) => { const open = t >= 12 ? ((t - 12) % 10) > 4 : t < 6; return pose({ fa1: open ? 70 : 92, fa2: open ? 40 : 100, ba1: open ? 110 : 92, ba2: open ? 140 : 80, lean: 6, hy: 6 }); }
    },
    s3: {
      name: 'Endless Talking', desc: 'Opens his mouth and simply does not stop for 3 s. A big zone of sound waves follows him, in front of wherever he faces: anyone inside is slowed and loses 2.8 HP every half second (0.8 when blocking towards him). He can keep moving and fighting while he talks. Walk, dodge or jump out of it — the slow wears off as soon as you\'re out.',
      cd: 16, startup: 12, active: 0, recovery: 12, custom: true, sfx: 'talk',
      canUse: f => !(f.talkT > 0),
      ai: { min: 40, max: 280, dy: 80 },
      tick(f, g, t) {
        if (f.grounded) f.vx *= 0.5;
        if (t === 12) { g.entities.push(new TalkZone(f, f.talkLen || YAP.talkLen, YAP.talkW)); FX.label(f.x, f.textY(18), 'AND ANOTHER THING…', '#d9c2ff', 20); }
        if (t >= 24) f.atk.done = true;
      },
      pose: (f, t) => pose({ lean: -6, head: Math.sin(t * 0.6) * 8, hy: 4, fa1: 60 + Math.sin(t * 0.4) * 50, fa2: 120 + Math.sin(t * 0.5) * 40, ba1: 40 + Math.cos(t * 0.45) * 40, ba2: 100, ffx: 18, bfx: -18 })
    }
  },
  victoryPose: t => pose({ fa1: 70 + Math.sin(t * 0.3) * 40, fa2: 140, ba1: 40, ba2: 120, head: Math.sin(t * 0.5) * 8, hy: 2 })
});

CHAR_ORDER.push('yangzi', 'mamypoko', 'love', 'chef', 'yapper');
Object.assign(PREF_DIST, { yangzi: 120, mamypoko: 90, love: 70, chef: 260, yapper: 150 });

// ---------------- unlocks (saved with the existing localStorage save) ----------------
const Unlocks = {
  key: 'cb_unlocks', set: {},
  load() { try { this.set = JSON.parse(localStorage.getItem(this.key) || '{}') || {}; } catch (e) { this.set = {}; } },
  has(id) { return !CHARS[id] || !CHARS[id].locked || !!this.set[id]; },
  unlock(id) { this.set[id] = true; try { localStorage.setItem(this.key, JSON.stringify(this.set)); } catch (e) {} },
  playable() { return CHAR_ORDER.filter(id => this.has(id)); }
};
Unlocks.load();
