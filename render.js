// ===== RENDER: cartoon heads (based on the five reference photos), bodies in Thai school uniform, arena =====
const INK = '#2a1a14';

// ---------- HEADS ----------
// Each head is drawn facing right (+x) at origin with radius R.
function faceBase(ctx, R, skin, rx = 0.92, ry = 1, jaw = 0) {
  ctx.fillStyle = skin; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(R * 0.05, 0, R * rx, R * ry, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  if (jaw) { // squarer / fuller jaw
    ctx.beginPath(); ctx.ellipse(R * 0.12, R * 0.38, R * rx * 0.86, R * 0.55 * jaw, 0, 0, Math.PI); ctx.fill();
    ctx.beginPath(); ctx.ellipse(R * 0.12, R * 0.38, R * rx * 0.86, R * 0.55 * jaw, 0, 0.1, Math.PI - 0.1); ctx.stroke();
  }
}
function ear(ctx, R, skin, size = 1, x = -0.32) {
  ctx.fillStyle = skin; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.ellipse(R * x, R * 0.08, R * 0.17 * size, R * 0.24 * size, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(R * x, R * 0.08, R * 0.08 * size, -1, 1.5); ctx.stroke();
}
function nose(ctx, R, x = 0.82, y = 0.12) {
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(R * (x - 0.05), R * (y - 0.18)); ctx.quadraticCurveTo(R * (x + 0.1), R * (y + 0.05), R * (x - 0.06), R * (y + 0.08)); ctx.stroke();
}
function eyes(ctx, R, style, expr, y = -0.02, gap = 0.4, x0 = 0.18) {
  const xs = [x0, x0 + gap];
  ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineWidth = 2.4;
  for (let i = 0; i < 2; i++) {
    const ex = R * xs[i], ey = R * y, w = i === 0 ? 0.85 : 1;
    if (expr === 'ko') {
      const s = R * 0.1;
      ctx.beginPath(); ctx.moveTo(ex - s, ey - s); ctx.lineTo(ex + s, ey + s); ctx.moveTo(ex + s, ey - s); ctx.lineTo(ex - s, ey + s); ctx.stroke();
    } else if (expr === 'hurt') {
      const s = R * 0.1;
      ctx.beginPath(); ctx.moveTo(ex - s, ey - s * 0.8); ctx.lineTo(ex + s * 0.6, ey); ctx.lineTo(ex - s, ey + s * 0.8); ctx.stroke();
    } else if (style === 'smile' || expr === 'happy') {
      ctx.beginPath(); ctx.arc(ex, ey + R * 0.05, R * 0.11 * w, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    } else if (style === 'lidded') {
      ctx.beginPath(); ctx.ellipse(ex, ey, R * 0.1 * w, R * 0.065, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(ex - R * 0.13 * w, ey - R * 0.04); ctx.lineTo(ex + R * 0.12 * w, ey - R * 0.05); ctx.stroke();
    } else {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex, ey, R * 0.11 * w, R * 0.09, 0, 0, 7); ctx.fill();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex + R * 0.03, ey, R * 0.065, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + R * 0.05, ey - R * 0.03, R * 0.022, 0, 7); ctx.fill();
    }
  }
}
function brows(ctx, R, thick = 2.5, angry = false, y = -0.24, gap = 0.4, x0 = 0.18) {
  ctx.strokeStyle = INK; ctx.lineWidth = thick; ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const ex = R * (x0 + gap * i), d = angry ? (i === 0 ? 0.07 : -0.07) * R : 0;
    ctx.beginPath(); ctx.moveTo(ex - R * 0.13, R * y - d); ctx.lineTo(ex + R * 0.13, R * y + d); ctx.stroke();
  }
}
function mouth(ctx, R, kind, expr, x = 0.42, y = 0.48) {
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  const mx = R * x, my = R * y;
  if (expr === 'hurt' || expr === 'ko') {
    ctx.fillStyle = '#5a1a1a'; ctx.beginPath(); ctx.ellipse(mx, my, R * 0.11, R * 0.13, 0, 0, 7); ctx.fill(); ctx.stroke(); return;
  }
  if (expr === 'shout') {
    ctx.fillStyle = '#5a1a1a'; ctx.beginPath(); ctx.ellipse(mx, my, R * 0.18, R * 0.12, 0, 0, 7); ctx.fill(); ctx.stroke(); return;
  }
  if (kind === 'grin' || expr === 'happy') {
    ctx.fillStyle = '#fff'; ctx.beginPath();
    ctx.moveTo(mx - R * 0.3, my - R * 0.08); ctx.quadraticCurveTo(mx, my + R * 0.32, mx + R * 0.3, my - R * 0.1);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(mx - R * 0.26, my - R * 0.02); ctx.lineTo(mx + R * 0.26, my - R * 0.04); ctx.stroke();
  } else if (kind === 'smirk') {
    ctx.beginPath(); ctx.moveTo(mx - R * 0.24, my - R * 0.02); ctx.quadraticCurveTo(mx, my + R * 0.16, mx + R * 0.26, my - R * 0.08); ctx.stroke();
  } else if (kind === 'flat') {
    ctx.fillStyle = '#c97b6a';
    ctx.beginPath(); ctx.ellipse(mx, my, R * 0.2, R * 0.06, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(mx - R * 0.2, my); ctx.lineTo(mx + R * 0.2, my); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(mx - R * 0.15, my); ctx.lineTo(mx + R * 0.15, my - R * 0.01); ctx.stroke();
  }
}

const HEADS = {
  // 1. Mini Pi — thick messy black mop with spiky fringe, big bright grin
  minipi(ctx, R, expr) {
    const skin = '#f1c9a2';
    // back hair volume
    ctx.fillStyle = '#16120f';
    ctx.beginPath(); ctx.ellipse(-R * 0.15, -R * 0.25, R * 0.95, R * 0.85, 0, 0, 7); ctx.fill();
    faceBase(ctx, R, skin, 0.9, 1.0);
    ear(ctx, R, skin, 1, -0.38);
    ctx.fillStyle = '#16120f';
    ctx.beginPath();
    ctx.moveTo(-R * 0.95, R * 0.25);
    ctx.quadraticCurveTo(-R * 1.15, -R * 0.9, -R * 0.1, -R * 1.12);
    ctx.quadraticCurveTo(R * 0.85, -R * 1.1, R * 1.02, -R * 0.35);
    ctx.lineTo(R * 0.82, -R * 0.42); ctx.lineTo(R * 0.72, -R * 0.2); ctx.lineTo(R * 0.55, -R * 0.4);
    ctx.lineTo(R * 0.35, -R * 0.18); ctx.lineTo(R * 0.18, -R * 0.42); ctx.lineTo(0, -R * 0.25);
    ctx.lineTo(-R * 0.15, -R * 0.45); ctx.lineTo(-R * 0.42, -R * 0.2); ctx.lineTo(-R * 0.6, R * 0.2);
    ctx.closePath(); ctx.fill();
    // tufts on top
    ctx.beginPath(); ctx.moveTo(-R * 0.4, -R * 1.0); ctx.lineTo(-R * 0.25, -R * 1.32); ctx.lineTo(-R * 0.05, -R * 1.05); ctx.lineTo(R * 0.2, -R * 1.25); ctx.lineTo(R * 0.3, -R * 1.0); ctx.fill();
    brows(ctx, R, 2, expr === 'angry', -0.2, 0.38, 0.2);
    eyes(ctx, R, 'smile', expr, 0.0, 0.38, 0.2);
    nose(ctx, R, 0.86, 0.18);
    mouth(ctx, R, 'grin', expr, 0.45, 0.5);
  },
  // 2. Omelette Man — full round face, tall bushy untamed hair, calm stoic stare
  omelette(ctx, R, expr) {
    const skin = '#e3b089';
    faceBase(ctx, R, skin, 1.0, 1.04, 1.1);
    ear(ctx, R, skin, 1.05, -0.4);
    ctx.fillStyle = '#17120f';
    ctx.beginPath();
    ctx.moveTo(-R * 0.98, R * 0.15);
    ctx.lineTo(-R * 1.12, -R * 0.4); ctx.lineTo(-R * 0.98, -R * 0.62); ctx.lineTo(-R * 1.1, -R * 0.95);
    ctx.lineTo(-R * 0.75, -R * 1.05); ctx.lineTo(-R * 0.7, -R * 1.4); ctx.lineTo(-R * 0.4, -R * 1.2);
    ctx.lineTo(-R * 0.2, -R * 1.5); ctx.lineTo(0, -R * 1.22); ctx.lineTo(R * 0.25, -R * 1.45); ctx.lineTo(R * 0.4, -R * 1.18);
    ctx.lineTo(R * 0.7, -R * 1.3); ctx.lineTo(R * 0.75, -R * 1.0); ctx.lineTo(R * 1.08, -R * 0.85);
    ctx.lineTo(R * 0.95, -R * 0.5); ctx.lineTo(R * 1.02, -R * 0.38);
    ctx.lineTo(R * 0.7, -R * 0.4); ctx.lineTo(R * 0.55, -R * 0.28); ctx.lineTo(R * 0.4, -R * 0.42);
    ctx.lineTo(R * 0.1, -R * 0.32); ctx.lineTo(-R * 0.15, -R * 0.45); ctx.lineTo(-R * 0.55, -R * 0.2); ctx.lineTo(-R * 0.62, R * 0.15);
    ctx.closePath(); ctx.fill();
    brows(ctx, R, 3, expr === 'angry', -0.17, 0.42, 0.18);
    eyes(ctx, R, 'normal', expr, 0.04, 0.42, 0.18);
    // under-eye shading (tired look from the photo)
    if (expr !== 'ko') { ctx.strokeStyle = 'rgba(120,70,50,.45)'; ctx.lineWidth = 1.6; for (const ex of [0.18, 0.6]) { ctx.beginPath(); ctx.arc(R * ex, R * 0.08, R * 0.11, 0.3, 2.8); ctx.stroke(); } }
    nose(ctx, R, 0.9, 0.24);
    mouth(ctx, R, 'flat', expr, 0.45, 0.58);
  },
  // 3. The Conductor — neat straight fringe, round wire glasses, composed expression
  conductor(ctx, R, expr) {
    const skin = '#e6b78f';
    faceBase(ctx, R, skin, 0.86, 1.04);
    ear(ctx, R, skin, 1.2, -0.35);
    ctx.fillStyle = '#15110e';
    ctx.beginPath();
    ctx.moveTo(-R * 0.82, R * 0.12);
    ctx.quadraticCurveTo(-R * 1.0, -R * 0.95, -R * 0.05, -R * 1.1);
    ctx.quadraticCurveTo(R * 0.8, -R * 1.08, R * 0.93, -R * 0.38);
    ctx.lineTo(R * 0.92, -R * 0.33); ctx.lineTo(-R * 0.05, -R * 0.38);
    ctx.quadraticCurveTo(-R * 0.4, -R * 0.4, -R * 0.55, R * 0.12);
    ctx.closePath(); ctx.fill();
    // fine texture lines on fringe
    ctx.strokeStyle = '#2d2620'; ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(R * (-0.1 + i * 0.17), -R * 0.95); ctx.lineTo(R * (-0.05 + i * 0.17), -R * 0.4); ctx.stroke(); }
    brows(ctx, R, 2.2, expr === 'angry', -0.22, 0.42, 0.2);
    eyes(ctx, R, 'normal', expr, 0.0, 0.42, 0.2);
    // round wire glasses
    ctx.strokeStyle = '#3b332e'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(R * 0.18, R * 0.0, R * 0.21, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(R * 0.64, R * 0.0, R * 0.21, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(R * 0.39, -R * 0.04); ctx.lineTo(R * 0.43, -R * 0.04); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-R * 0.03, -R * 0.02); ctx.lineTo(-R * 0.3, -R * 0.02); ctx.stroke();
    ctx.globalAlpha = 0.25; ctx.fillStyle = '#bfe3ff';
    ctx.beginPath(); ctx.arc(R * 0.64, R * 0.0, R * 0.2, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    nose(ctx, R, 0.85, 0.2);
    mouth(ctx, R, 'flat', expr, 0.42, 0.55);
  },
  // 4. Tuff Guy — buzz cut with fade, thick brows, light mustache, serious stare
  tuff(ctx, R, expr) {
    const skin = '#d7a074';
    faceBase(ctx, R, skin, 1.0, 1.02, 1.15);
    ear(ctx, R, skin, 1.15, -0.4);
    // buzz cut cap
    ctx.fillStyle = 'rgba(20,16,13,.92)';
    ctx.beginPath();
    ctx.moveTo(-R * 0.92, -R * 0.05);
    ctx.quadraticCurveTo(-R * 0.95, -R * 1.05, R * 0.05, -R * 1.06);
    ctx.quadraticCurveTo(R * 0.85, -R * 1.02, R * 0.95, -R * 0.45);
    ctx.lineTo(R * 0.4, -R * 0.5); ctx.lineTo(-R * 0.3, -R * 0.45); ctx.lineTo(-R * 0.55, -R * 0.05);
    ctx.closePath(); ctx.fill();
    // fade on side
    ctx.fillStyle = 'rgba(20,16,13,.35)';
    ctx.beginPath(); ctx.moveTo(-R * 0.55, -R * 0.05); ctx.lineTo(-R * 0.3, -R * 0.45); ctx.lineTo(-R * 0.15, -R * 0.15); ctx.lineTo(-R * 0.4, R * 0.15); ctx.closePath(); ctx.fill();
    brows(ctx, R, 4.2, expr !== 'happy', -0.2, 0.42, 0.2);
    eyes(ctx, R, 'lidded', expr, 0.02, 0.42, 0.2);
    nose(ctx, R, 0.9, 0.22);
    // mustache
    ctx.strokeStyle = 'rgba(30,20,15,.7)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(R * 0.25, R * 0.42); ctx.quadraticCurveTo(R * 0.45, R * 0.36, R * 0.68, R * 0.42); ctx.stroke();
    mouth(ctx, R, 'flat', expr, 0.45, 0.56);
  },
  // 5. Vintage Kung — swept-up quiff, short sides, warm tan skin, cheerful smile
  kung(ctx, R, expr) {
    const skin = '#c88b62';
    faceBase(ctx, R, skin, 0.96, 1.0, 0.9);
    ear(ctx, R, skin, 1.1, -0.38);
    ctx.fillStyle = '#16110e';
    // short sides
    ctx.beginPath(); ctx.moveTo(-R * 0.9, R * 0.0); ctx.quadraticCurveTo(-R * 0.95, -R * 0.8, -R * 0.2, -R * 0.95); ctx.lineTo(-R * 0.1, -R * 0.55); ctx.lineTo(-R * 0.6, R * 0.05); ctx.closePath(); ctx.fill();
    // big swept quiff
    ctx.beginPath();
    ctx.moveTo(-R * 0.6, -R * 0.7);
    ctx.quadraticCurveTo(-R * 0.6, -R * 1.45, R * 0.35, -R * 1.42);
    ctx.quadraticCurveTo(R * 1.1, -R * 1.3, R * 1.0, -R * 0.62);
    ctx.quadraticCurveTo(R * 0.8, -R * 0.95, R * 0.45, -R * 0.62);
    ctx.quadraticCurveTo(R * 0.1, -R * 0.78, -R * 0.2, -R * 0.55);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3a2e26'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-R * 0.3 + i * R * 0.25, -R * 0.75); ctx.quadraticCurveTo(R * 0.1 + i * R * 0.25, -R * 1.35, R * 0.55 + i * R * 0.12, -R * 1.25); ctx.stroke(); }
    brows(ctx, R, 2.6, expr === 'angry', -0.2, 0.42, 0.2);
    eyes(ctx, R, 'smile', expr, 0.0, 0.42, 0.2);
    // cheeks
    ctx.fillStyle = 'rgba(200,90,70,.25)'; ctx.beginPath(); ctx.arc(R * 0.62, R * 0.28, R * 0.14, 0, 7); ctx.fill();
    nose(ctx, R, 0.9, 0.2);
    mouth(ctx, R, 'grin', expr, 0.45, 0.48);
  },
  // 6. Grandfather — slim face, straight black hair swept into a side fringe, gold aviator sunglasses, cool smirk
  gramps(ctx, R, expr) {
    const skin = '#d9a27a';
    ctx.fillStyle = '#121010';
    ctx.beginPath(); ctx.ellipse(-R * 0.12, -R * 0.2, R * 0.92, R * 0.86, 0, 0, 7); ctx.fill();
    faceBase(ctx, R, skin, 0.86, 1.04);
    ear(ctx, R, skin, 1, -0.36);
    ctx.fillStyle = '#121010';
    ctx.beginPath();
    ctx.moveTo(-R * 0.92, R * 0.15);
    ctx.quadraticCurveTo(-R * 1.05, -R * 0.95, -R * 0.05, -R * 1.1);
    ctx.quadraticCurveTo(R * 0.8, -R * 1.12, R * 0.98, -R * 0.45);
    ctx.quadraticCurveTo(R * 0.9, -R * 0.2, R * 0.78, -R * 0.12); // fringe tip swept down over the brow
    ctx.quadraticCurveTo(R * 0.55, -R * 0.42, R * 0.18, -R * 0.36);
    ctx.quadraticCurveTo(-R * 0.1, -R * 0.4, -R * 0.35, -R * 0.15);
    ctx.lineTo(-R * 0.55, R * 0.22);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3a3330'; ctx.lineWidth = 1.3;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-R * 0.2 + i * R * 0.25, -R * 0.95); ctx.quadraticCurveTo(R * 0.35 + i * R * 0.18, -R * 0.75, R * 0.55 + i * R * 0.12, -R * 0.3); ctx.stroke(); }
    if (expr === 'ko' || expr === 'hurt') { eyes(ctx, R, 'normal', expr, 0.02, 0.4, 0.2); }
    else {
      // aviator sunglasses: gold frame, brown gradient tear-drop lenses
      ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-R * 0.3, -R * 0.08); ctx.lineTo(R * 0.06, -R * 0.1); ctx.stroke(); // arm to the ear
      for (const ex of [0.22, 0.64]) {
        const g = ctx.createLinearGradient(0, -R * 0.2, 0, R * 0.2); g.addColorStop(0, '#5a3418'); g.addColorStop(1, '#c58a4a');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(R * ex, R * 0.02, R * 0.17, R * 0.13, 0.15, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(R * (ex - 0.05), -R * 0.03, R * 0.05, R * 0.025, -0.4, 0, 7); ctx.fill();
      }
      ctx.beginPath(); ctx.moveTo(R * 0.39, -R * 0.05); ctx.quadraticCurveTo(R * 0.43, -R * 0.1, R * 0.47, -R * 0.05); ctx.stroke(); // bridge
    }
    nose(ctx, R, 0.88, 0.2);
    mouth(ctx, R, 'smirk', expr, 0.45, 0.52);
  },
  // 7. Smiley Boy — round chubby face, black bowl cut with straight bangs, huge toothy grin
  smiley(ctx, R, expr) {
    const skin = '#f0c49a';
    ctx.fillStyle = '#141110';
    ctx.beginPath(); ctx.ellipse(-R * 0.1, -R * 0.25, R * 1.0, R * 0.86, 0, 0, 7); ctx.fill();
    faceBase(ctx, R, skin, 1.02, 1.0, 1.25);
    ear(ctx, R, skin, 1.15, -0.42);
    ctx.fillStyle = '#141110';
    ctx.beginPath();
    ctx.moveTo(-R * 1.0, R * 0.05);
    ctx.quadraticCurveTo(-R * 1.1, -R * 1.05, R * 0.1, -R * 1.08);
    ctx.quadraticCurveTo(R * 1.0, -R * 1.02, R * 1.06, -R * 0.38);
    ctx.lineTo(R * 0.92, -R * 0.3); ctx.lineTo(R * 0.85, -R * 0.4); ctx.lineTo(R * 0.7, -R * 0.28); ctx.lineTo(R * 0.55, -R * 0.4);
    ctx.lineTo(R * 0.38, -R * 0.27); ctx.lineTo(R * 0.2, -R * 0.4); ctx.lineTo(0, -R * 0.3); ctx.lineTo(-R * 0.2, -R * 0.38);
    ctx.lineTo(-R * 0.48, -R * 0.12); ctx.lineTo(-R * 0.62, R * 0.15);
    ctx.closePath(); ctx.fill();
    brows(ctx, R, 2.6, expr === 'angry', -0.2, 0.42, 0.18);
    eyes(ctx, R, 'smile', expr, 0.02, 0.42, 0.18);
    ctx.fillStyle = 'rgba(230,110,90,.3)'; ctx.beginPath(); ctx.arc(R * 0.72, R * 0.3, R * 0.15, 0, 7); ctx.fill();
    nose(ctx, R, 0.94, 0.22);
    if (expr === 'hurt' || expr === 'ko' || expr === 'shout') mouth(ctx, R, 'grin', expr, 0.48, 0.56);
    else { // wide open toothy laugh
      const mx = R * 0.48, my = R * 0.5;
      ctx.fillStyle = '#7a2a26'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(mx - R * 0.36, my - R * 0.1); ctx.quadraticCurveTo(mx, my + R * 0.42, mx + R * 0.36, my - R * 0.12); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(mx - R * 0.32, my - R * 0.08); ctx.lineTo(mx + R * 0.32, my - R * 0.1); ctx.lineTo(mx + R * 0.26, my + R * 0.02); ctx.lineTo(mx - R * 0.26, my + R * 0.04); ctx.closePath(); ctx.fill();
    }
  },
  // 8. The Duck — the classmate's own face: short spiky crew cut, large thin metal glasses, chin-up smug smile
  duck(ctx, R, expr) {
    const skin = '#c99472';
    ctx.fillStyle = '#16120f';
    ctx.beginPath(); ctx.ellipse(-R * 0.1, -R * 0.28, R * 0.9, R * 0.78, 0, 0, 7); ctx.fill();
    faceBase(ctx, R, skin, 0.9, 1.04, 0.9);
    ear(ctx, R, skin, 1.12, -0.36);
    // short spiky crew cut
    ctx.fillStyle = '#16120f';
    ctx.beginPath(); ctx.moveTo(-R * 0.88, R * 0.02);
    const sp = [[-0.98, -0.5], [-0.82, -0.72], [-0.86, -0.95], [-0.6, -0.98], [-0.52, -1.18], [-0.3, -1.04], [-0.16, -1.22], [0.02, -1.06], [0.2, -1.2], [0.34, -1.02], [0.54, -1.12], [0.66, -0.9], [0.86, -0.92], [0.9, -0.62]];
    for (const [x, y] of sp) ctx.lineTo(R * x, R * y);
    ctx.lineTo(R * 0.78, -R * 0.5); ctx.lineTo(R * 0.6, -R * 0.56); ctx.lineTo(R * 0.4, -R * 0.48); ctx.lineTo(R * 0.15, -R * 0.56);
    ctx.lineTo(-R * 0.1, -R * 0.48); ctx.lineTo(-R * 0.38, -R * 0.3); ctx.lineTo(-R * 0.55, R * 0.1);
    ctx.closePath(); ctx.fill();
    brows(ctx, R, 2.4, expr === 'angry', -0.24, 0.4, 0.2);
    eyes(ctx, R, expr === 'normal' ? 'lidded' : 'normal', expr, -0.04, 0.4, 0.2);
    // large thin metal glasses with soft hexagonal frames
    ctx.strokeStyle = '#7b7f88'; ctx.lineWidth = 1.8;
    for (const ex of [0.2, 0.6]) {
      ctx.beginPath();
      for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; ctx.lineTo(R * ex + Math.cos(a) * R * 0.2, -R * 0.04 + Math.sin(a) * R * 0.17); }
      ctx.closePath(); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(R * 0.37, -R * 0.1); ctx.quadraticCurveTo(R * 0.4, -R * 0.14, R * 0.43, -R * 0.1); ctx.moveTo(R * 0.01, -R * 0.08); ctx.lineTo(-R * 0.36, -R * 0.02); ctx.stroke();
    nose(ctx, R, 0.88, 0.2);
    mouth(ctx, R, 'smirk', expr, 0.46, 0.52);
  },
  // 9. THE FOOTBALLER — the classmate's own face: thick, fluffy black hair with a long, piece-y fringe down to the
  // brows, hair over the tops of the ears, narrow smiling crescent eyes, a calm closed-mouth smile and a small cheek mole
  footballer(ctx, R, expr) {
    const skin = '#ecc19c', hair = '#15110f';
    ctx.fillStyle = hair; // back volume
    ctx.beginPath(); ctx.ellipse(-R * 0.16, -R * 0.2, R * 1.02, R * 0.98, 0, 0, 7); ctx.fill();
    faceBase(ctx, R, skin, 0.9, 1.06);
    ear(ctx, R, skin, 1.12, -0.36);
    // fluffy top + fringe: big rounded crown, piece-y strands falling over the forehead to the brow line
    ctx.fillStyle = hair; ctx.strokeStyle = hair; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-R * 1.08, R * 0.2);
    ctx.quadraticCurveTo(-R * 1.25, -R * 0.75, -R * 0.55, -R * 1.12);
    ctx.quadraticCurveTo(-R * 0.1, -R * 1.38, R * 0.42, -R * 1.18);
    ctx.quadraticCurveTo(R * 1.05, -R * 0.98, R * 1.04, -R * 0.42);
    // fringe tips (left to right as seen from the front of the face)
    const tips = [[0.98, -0.22], [0.86, -0.38], [0.76, -0.16], [0.62, -0.36], [0.5, -0.14], [0.36, -0.34], [0.22, -0.12], [0.08, -0.32], [-0.06, -0.12], [-0.2, -0.3], [-0.32, -0.04]];
    for (const [x, y] of tips) ctx.lineTo(R * x, R * y);
    ctx.quadraticCurveTo(-R * 0.4, R * 0.0, -R * 0.42, R * 0.12); // hair over the top of the ear
    ctx.quadraticCurveTo(-R * 0.5, -R * 0.18, -R * 0.64, -R * 0.12);
    ctx.lineTo(-R * 0.78, R * 0.34); ctx.lineTo(-R * 0.94, R * 0.3);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1.6; // soft shine strands
    ctx.beginPath(); ctx.moveTo(-R * 0.5, -R * 0.95); ctx.quadraticCurveTo(-R * 0.1, -R * 1.15, R * 0.3, -R * 1.02); ctx.moveTo(-R * 0.2, -R * 0.78); ctx.quadraticCurveTo(R * 0.2, -R * 0.9, R * 0.55, -R * 0.72); ctx.stroke();
    brows(ctx, R, 2.2, expr === 'angry', -0.2, 0.42, 0.2);
    eyes(ctx, R, 'smile', expr, 0.02, 0.42, 0.2);
    ctx.fillStyle = 'rgba(230,120,100,.22)'; ctx.beginPath(); ctx.arc(R * 0.72, R * 0.3, R * 0.13, 0, 7); ctx.fill();
    ctx.fillStyle = '#5a3a2c'; ctx.beginPath(); ctx.arc(R * 0.3, R * 0.42, R * 0.035, 0, 7); ctx.fill(); // small cheek mole
    nose(ctx, R, 0.92, 0.2);
    if (expr === 'normal' || expr === 'happy') { // calm closed-mouth smile
      ctx.strokeStyle = INK; ctx.lineWidth = 2.3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(R * 0.26, R * 0.5); ctx.quadraticCurveTo(R * 0.48, R * 0.64, R * 0.7, R * 0.46); ctx.stroke();
    } else mouth(ctx, R, 'smirk', expr, 0.47, 0.54);
  },
  // Companion summoned by The Duck — an original friendly helper with a terracotta beanie
  claude(ctx, R, expr) {
    const skin = '#f2c9a8';
    faceBase(ctx, R, skin, 0.92, 0.98);
    ear(ctx, R, skin, 0.95, -0.36);
    ctx.fillStyle = '#5b3b26';
    ctx.beginPath(); ctx.moveTo(-R * 0.85, R * 0.1); ctx.quadraticCurveTo(-R * 0.9, -R * 0.5, -R * 0.4, -R * 0.55); ctx.quadraticCurveTo(R * 0.3, -R * 0.62, R * 0.85, -R * 0.4); ctx.quadraticCurveTo(R * 0.5, -R * 0.25, R * 0.1, -R * 0.32); ctx.quadraticCurveTo(-R * 0.3, -R * 0.3, -R * 0.55, R * 0.15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d97757'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-R * 0.92, -R * 0.38); ctx.quadraticCurveTo(-R * 0.6, -R * 1.25, R * 0.25, -R * 1.12); ctx.quadraticCurveTo(R * 0.95, -R * 0.95, R * 0.9, -R * 0.42); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b85c3e'; ctx.beginPath(); ctx.moveTo(-R * 0.95, -R * 0.32); ctx.lineTo(R * 0.93, -R * 0.36); ctx.lineTo(R * 0.9, -R * 0.52); ctx.lineTo(-R * 0.92, -R * 0.48); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff3e8'; ctx.beginPath(); ctx.arc(-R * 0.25, -R * 1.18, R * 0.15, 0, 7); ctx.fill(); ctx.stroke();
    eyes(ctx, R, 'normal', expr, 0.02, 0.4, 0.2);
    ctx.fillStyle = 'rgba(230,110,90,.28)'; ctx.beginPath(); ctx.arc(R * 0.66, R * 0.28, R * 0.12, 0, 7); ctx.fill();
    nose(ctx, R, 0.86, 0.18);
    mouth(ctx, R, 'smirk', expr === 'normal' ? 'happy' : expr, 0.45, 0.5);
  }
};

let HEAD_OPT = {}; // extra per-draw options for heads (e.g. Yangzi's cap is off while it's thrown)
function drawHead(ctx, id, R, expr) { HEADS[id](ctx, R, expr); }

// ---------- BODY ----------
const SKEL = { hip: 64, torso: 48, neck: 7, ua: 25, fa: 24, th: 32, sh: 32 };
function legAnglesIK(hx, hy, fx, fy, L1, L2) {
  // returns [thighAngle, shinAngle] in our convention (0 = down, +90 = forward)
  const dx = fx - hx, dy = fy - hy;
  let d = Math.hypot(dx, dy); d = Math.min(d, L1 + L2 - 0.01);
  const base = Math.atan2(dx, dy); // angle from down
  const a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const th = base + a; // knee bends forward
  const kx = hx + Math.sin(th) * L1, ky = hy + Math.cos(th) * L1;
  const sh = Math.atan2(fx - kx, fy - ky);
  return [th / D2R, sh / D2R];
}
function limb(ctx, x, y, a1, a2, l1, l2, w, c1, c2, split = 0.55) {
  const r1 = a1 * D2R, r2 = a2 * D2R;
  const kx = x + Math.sin(r1) * l1, ky = y + Math.cos(r1) * l1;
  const ex = kx + Math.sin(r2) * l2, ey = ky + Math.cos(r2) * l2;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // outline pass
  ctx.strokeStyle = INK; ctx.lineWidth = w + 4;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(kx, ky); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.strokeStyle = c2; ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(kx, ky); ctx.lineTo(ex, ey); ctx.stroke();
  if (c1) {
    const sx = x + (kx - x) * split, sy = y + (ky - y) * split;
    ctx.strokeStyle = c1; ctx.lineWidth = w + 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(sx, sy); ctx.stroke();
  }
  return { kx, ky, ex, ey };
}

const UNIFORM = { shirt: '#fbfbf8', shirtShade: '#dfe4ea', shorts: '#1f2a4d', sock: '#ffffff', shoe: '#151515', belt: '#3b2a1f', tag: '#1d3d8f' };

function drawBody(ctx, ch, P, o = {}) {
  if (o.big && ch.cottonForm) ch = cottonBody(ch); // MamyPoko's transformation: same body, all fluffy white cotton
  // ctx is already translated to feet & flipped for facing. Units are pre-scale.
  const s = ch.scale;
  ctx.save(); ctx.scale(s, s);
  const bw = ch.bw;
  const hipY = -SKEL.hip + (P.hy || 0);
  const lean = (P.lean || 0) * D2R;
  const shx = Math.sin(lean) * SKEL.torso, shy = hipY - Math.cos(lean) * SKEL.torso;
  const skin = ch.skin;
  // Leg angles: IK when grounded, FK when airborne
  let fl, bl;
  if (P.ik > 0.5) {
    fl = legAnglesIK(4, hipY, P.ffx, -P.ffy, SKEL.th, SKEL.sh);
    bl = legAnglesIK(-4, hipY, P.bfx, -P.bfy, SKEL.th, SKEL.sh);
  } else { fl = [P.fl1, P.fl2]; bl = [P.bl1, P.bl2]; }
  // SHOP: cosmetic extras behind the body (skin tail, emote wings) — drawing only
  if (ch.backAcc) ch.backAcc(ctx, bw, hipY, shx, shy, lean);
  if (o.back) o.back(ctx, ch, bw, hipY, shx, shy, lean);

  const drawLeg = (x, a) => {
    const shortsC = o.big && ch.diaper ? '#f7fbff' : ch.shorts || UNIFORM.shorts;
    const r = limb(ctx, x, hipY, a[0], a[1], SKEL.th, SKEL.sh, 15 + (ch.fluffW || 0), shortsC, ch.legSkin || skin, 0.62);
    if (ch.stripe) { ctx.strokeStyle = ch.stripe; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x + Math.sin(a[0] * D2R) * 6, hipY + Math.cos(a[0] * D2R) * 6); ctx.lineTo(r.kx, r.ky); ctx.lineTo(r.ex - Math.sin(a[1] * D2R) * 8, r.ey - Math.cos(a[1] * D2R) * 8); ctx.stroke(); } // trouser stripe
    const ang = a[1] * D2R;
    if (ch.feet === 'web') { // orange webbed duck feet instead of socks and shoes
      ctx.fillStyle = '#ff9f1c'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(r.ex - 6, r.ey); ctx.lineTo(r.ex + 20, r.ey - 2); ctx.lineTo(r.ex + 16, r.ey + 4); ctx.lineTo(r.ex + 21, r.ey + 6); ctx.lineTo(r.ex + 12, r.ey + 7); ctx.lineTo(r.ex - 6, r.ey + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      return;
    }
    // sock + shoe
    const sx = r.ex - Math.sin(ang) * 9, sy = r.ey - Math.cos(ang) * 9;
    if (ch.sock) { // long football socks up the shin, with a white band
      const kx = r.ex - Math.sin(ang) * 30, ky = r.ey - Math.cos(ang) * 30, bx = r.ex - Math.sin(ang) * 24, by = r.ey - Math.cos(ang) * 24;
      ctx.strokeStyle = ch.sock; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(r.ex, r.ey); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.sin(ang) * 3, by + Math.cos(ang) * 3); ctx.stroke();
    } else { ctx.strokeStyle = ch.sockC || UNIFORM.sock; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(r.ex, r.ey); ctx.stroke(); }
    ctx.fillStyle = ch.shoe || UNIFORM.shoe; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.ex + 6, r.ey + 2, 12, 6, 0, 0, 7); ctx.fill(); ctx.stroke();
    if (ch.studs) { // football boots: coloured stripe + studs
      ctx.strokeStyle = ch.sock || '#39a0ff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(r.ex - 2, r.ey - 2); ctx.lineTo(r.ex + 10, r.ey + 3); ctx.stroke();
      ctx.fillStyle = INK; for (const k of [-3, 4, 11]) ctx.fillRect(r.ex + k, r.ey + 7, 3, 3);
    }
  };
  const drawArm = (front, a1, a2) => {
    const ox = shx + (front ? 3 : -3), oy = shy + 4;
    if (front && ch.id === 'minipi') return drawMechArm(ctx, ox, oy, a1, a2, P);
    const r = ch.jacket ? limb(ctx, ox, oy, a1, a2, SKEL.ua, SKEL.fa - 3, 12, null, ch.jacket, 0.6)
      : ch.longSleeve ? limb(ctx, ox, oy, a1, a2, SKEL.ua, SKEL.fa, 12, null, ch.shirt, 0.6)
      : limb(ctx, ox, oy, a1, a2, SKEL.ua, SKEL.fa, 11 + (ch.fluffW || 0), ch.shirt || UNIFORM.shirt, ch.armSkin || skin, 0.6);
    if (ch.longSleeve && !ch.plainCuff) { ctx.strokeStyle = '#e8c35a'; ctx.lineWidth = 3; const cx = r.kx + (r.ex - r.kx) * 0.78, cy = r.ky + (r.ey - r.ky) * 0.78; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 7); ctx.stroke(); } // gold cuff
    // fist
    ctx.fillStyle = ch.glove || skin; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    const fs = (P.fist && front) ? P.fist : 1;
    ctx.beginPath(); ctx.arc(r.ex, r.ey, 7.5 * fs, 0, 7); ctx.fill(); ctx.stroke();
    if (front && ch.id === 'conductor') drawBaton(ctx, r.ex, r.ey, a2, P.baton || 34);
    if (front && ch.sword) drawSword(ctx, r.ex, r.ey, a2, P.sword || 0);
    if (front && P.pot > 0.3) drawPot(ctx, r.ex, r.ey, P.pot);
    if (front && P.paddle > 0.3) drawPaddle(ctx, r.ex, r.ey, a2);
    if (!front && ch.ladle) drawLadle(ctx, r.ex, r.ey, a2);
    if (ch.handProp) ch.handProp(ctx, r.ex, r.ey, a2, P, front); // UPDATE 09: teachers' props (laptop, book, globe, box, spear)
    if (o.handProp) o.handProp(ctx, r.ex, r.ey, a2, front); // SHOP: emote props (flower)
    if (front && fs > 1.2) { ctx.fillStyle = 'rgba(255,80,40,.35)'; ctx.beginPath(); ctx.arc(r.ex, r.ey, 7.5 * fs + 6, 0, 7); ctx.fill(); }
    return r;
  };
  drawArm(false, P.ba1, P.ba2);
  drawLeg(-4, bl);
  // torso
  ctx.save(); ctx.translate(0, hipY); ctx.rotate(lean);
  const L = SKEL.torso, belly = ch.belly || 0;
  ctx.fillStyle = ch.shirt || UNIFORM.shirt; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-bw * 0.45, 4);
  ctx.quadraticCurveTo(-bw * 0.6, -L * 0.5, -bw * 0.5, -L - 2);
  ctx.quadraticCurveTo(0, -L - 9, bw * 0.5, -L - 2);
  ctx.quadraticCurveTo(bw * (0.62 + belly), -L * 0.45, bw * 0.48, 4);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // shading & details
  ctx.fillStyle = ch.shirtShade || UNIFORM.shirtShade; ctx.beginPath(); ctx.moveTo(-bw * 0.45, 4); ctx.quadraticCurveTo(-bw * 0.58, -L * 0.5, -bw * 0.48, -L); ctx.lineTo(-bw * 0.25, -L); ctx.quadraticCurveTo(-bw * 0.35, -L * 0.5, -bw * 0.25, 4); ctx.fill();
  if (ch.guard) drawGuardTunic(ctx, bw, L);
  else if (ch.mascot) drawMascotSuit(ctx, bw, L, o.big);
  else if (ch.fluff) drawFluffTorso(ctx, bw, L, belly);
  else if (ch.outfit) ch.outfit(ctx, bw, L, belly, o); // UPDATE 09: teachers' own clothes
  else {
  // collar
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-6, -L - 6); ctx.lineTo(4, -L + 6); ctx.lineTo(12, -L - 5); ctx.closePath(); ctx.fill(); ctx.stroke();
  // button placket
  ctx.strokeStyle = '#c9ced6'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(bw * 0.22, -L + 6); ctx.lineTo(bw * 0.2, 2); ctx.stroke();
  // embroidered name tag (navy thread) — Thai school uniform detail
  ctx.strokeStyle = UNIFORM.tag; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bw * 0.02, -L * 0.62); ctx.lineTo(bw * 0.38, -L * 0.64); ctx.stroke();
  ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(bw * 0.05, -L * 0.55); ctx.lineTo(bw * 0.3, -L * 0.56); ctx.stroke();
  // belt
  ctx.fillStyle = UNIFORM.belt; ctx.fillRect(-bw * 0.47, -3, bw * 0.95, 7);
  ctx.fillStyle = '#d8c27a'; ctx.fillRect(bw * 0.12, -3, 7, 7);
  if (ch.mic) { ctx.fillStyle = '#9aa0aa'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(bw * 0.12, -L + 2, 5.5, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#5d636e'; ctx.fillRect(bw * 0.12 - 1.5, -L + 6, 3, 5); } // fluffy clip-on mic
  }
  // Grandfather's open black jacket / the companion's knitted vest, worn over the school shirt
  if (ch.jacket || ch.vest) {
    const c = ch.jacket || ch.vest, w = ch.jacket ? 0.3 : 0.34;
    ctx.fillStyle = c; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-bw * 0.46, 6); ctx.quadraticCurveTo(-bw * 0.62, -L * 0.5, -bw * 0.5, -L - 2); ctx.lineTo(-bw * (0.5 - w), -L - 4); ctx.lineTo(-bw * (0.46 - w), 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bw * 0.48, 6); ctx.quadraticCurveTo(bw * (0.62 + belly), -L * 0.45, bw * 0.5, -L - 2); ctx.lineTo(bw * (0.5 - w), -L - 4); ctx.lineTo(bw * (0.46 - w), 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (ch.jacket) { ctx.strokeStyle = 'rgba(120,130,160,.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(bw * 0.3, -L + 4); ctx.lineTo(bw * 0.26, -4); ctx.moveTo(-bw * 0.34, -L + 8); ctx.lineTo(-bw * 0.3, -6); ctx.stroke(); }
  }
  // team stripe on sleeve-side (shoulder badge)
  if (o.team !== undefined) { ctx.fillStyle = TEAM_COLORS[o.team]; ctx.beginPath(); ctx.arc(-bw * 0.2, -L + 8, 4, 0, 7); ctx.fill(); }
  ctx.restore();
  // shorts hip block (MamyPoko's big form: a giant puffy nappy with a blue waistband)
  if (o.big && ch.diaper) {
    ctx.fillStyle = '#f7fbff'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-bw * 0.62, hipY - 2); ctx.lineTo(bw * 0.64, hipY - 2); ctx.quadraticCurveTo(bw * 0.78, hipY + 22, bw * 0.3, hipY + 28); ctx.quadraticCurveTo(0, hipY + 34, -bw * 0.3, hipY + 28); ctx.quadraticCurveTo(-bw * 0.78, hipY + 22, -bw * 0.62, hipY - 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7ec8ff'; ctx.fillRect(-bw * 0.6, hipY - 2, bw * 1.22, 6);
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(bw * 0.05, hipY + 14, 4, 0, 7); ctx.fill();
  } else if (ch.fluff) { // cotton hips: two soft puffs
    ctx.fillStyle = ch.shorts; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    ctx.beginPath(); for (const x of [-0.24, 0.26]) { ctx.moveTo(bw * x + 13, hipY + 6); ctx.arc(bw * x, hipY + 6, 13, 0, 7); } ctx.stroke(); ctx.fill();
  } else {
  ctx.fillStyle = ch.shorts || UNIFORM.shorts; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-bw * 0.46, hipY + 2); ctx.lineTo(bw * 0.48, hipY + 2); ctx.lineTo(bw * 0.42, hipY + 16); ctx.lineTo(-bw * 0.42, hipY + 16); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (ch.hipAcc) ch.hipAcc(ctx, bw, hipY); // SHOP: skin details on the shorts/trousers
  drawLeg(4, fl);
  if (ch.skirt) drawSkirt(ctx, ch, bw, hipY, fl, bl); // UPDATE 09: long Thai sarong (pha sin) over both legs
  // head
  const R = ch.headR;
  const hx = shx + Math.sin(lean) * (SKEL.neck + R * 0.9), hy = shy - Math.cos(lean) * (SKEL.neck + R * 0.9);
  ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(shx, shy); ctx.lineTo(hx, hy + R * 0.5); ctx.stroke();
  ctx.strokeStyle = skin; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(shx, shy); ctx.lineTo(hx, hy + R * 0.5); ctx.stroke();
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(((P.head || 0) + (P.lean || 0) * 0.4) * D2R);
  HEAD_OPT = o; drawHead(ctx, ch.id, R, o.expr || 'normal'); HEAD_OPT = {};
  if (ch.headAcc) ch.headAcc(ctx, R); // SHOP: skin headwear drawn on top (the face itself is never changed)
  ctx.restore();
  const hand = drawArm(true, P.fa1, P.fa2);
  ctx.restore();
  return { hx: hx * s, hy: hy * s, hand: hand ? { x: hand.ex * s, y: hand.ey * s } : null };
}

function drawMechArm(ctx, x, y, a1, a2, P) {
  const sc = P.mechScale || 1, ext = P.mechExt || 0;
  const l1 = SKEL.ua, l2 = SKEL.fa + ext;
  const r1 = a1 * D2R, r2 = a2 * D2R;
  const kx = x + Math.sin(r1) * l1, ky = y + Math.cos(r1) * l1;
  const ex = kx + Math.sin(r2) * l2, ey = ky + Math.cos(r2) * l2;
  ctx.lineCap = 'round';
  // sleeve
  ctx.strokeStyle = INK; ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (kx - x) * 0.5, y + (ky - y) * 0.5); ctx.stroke();
  ctx.strokeStyle = UNIFORM.shirt; ctx.lineWidth = 13; ctx.stroke();
  // metal upper
  ctx.strokeStyle = INK; ctx.lineWidth = 13 * Math.sqrt(sc) + 4; ctx.beginPath(); ctx.moveTo(x + (kx - x) * 0.5, y + (ky - y) * 0.5); ctx.lineTo(kx, ky); ctx.stroke();
  ctx.strokeStyle = '#8d99a6'; ctx.lineWidth = 13 * Math.sqrt(sc); ctx.stroke();
  // telescoping forearm segments
  const segs = Math.max(1, Math.round(l2 / 24));
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs, w = (12 - i * 0.4) * sc;
    ctx.strokeStyle = INK; ctx.lineWidth = w + 4;
    ctx.beginPath(); ctx.moveTo(kx + (ex - kx) * t0, ky + (ey - ky) * t0); ctx.lineTo(kx + (ex - kx) * t1, ky + (ey - ky) * t1); ctx.stroke();
    ctx.strokeStyle = i % 2 ? '#a9b4c0' : '#7c8794'; ctx.lineWidth = w; ctx.stroke();
  }
  // elbow joint with glow
  ctx.fillStyle = '#3cf0ff'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(kx, ky, 5 * Math.sqrt(sc), 0, 7); ctx.fill(); ctx.stroke();
  // claw hand
  const cs = 10 * sc;
  ctx.save(); ctx.translate(ex, ey); ctx.rotate(-r2 + Math.PI / 2);
  ctx.fillStyle = '#5f6b78'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, cs * 0.75, 0, 7); ctx.fill(); ctx.stroke();
  const open = P.clawOpen || 0.3;
  for (const d of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(cs * 0.3, d * cs * 0.3); ctx.lineTo(cs * 1.3, d * cs * (0.3 + open)); ctx.lineTo(cs * 1.6, d * cs * 0.1); ctx.stroke();
  }
  ctx.fillStyle = '#3cf0ff'; ctx.beginPath(); ctx.arc(0, 0, cs * 0.25, 0, 7); ctx.fill();
  ctx.restore();
  return { ex, ey, kx, ky };
}
function drawBaton(ctx, x, y, ang, len) {
  const r = ang * D2R + (len > 60 ? 0 : 0.35);
  const ex = x + Math.sin(r) * len, ey = y + Math.cos(r) * len;
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.strokeStyle = '#fffdf5'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = '#6b3b1f'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(r) * 9, y + Math.cos(r) * 9); ctx.stroke();
  if (len > 60) { ctx.fillStyle = 'rgba(255,240,150,.8)'; ctx.beginPath(); ctx.arc(ex, ey, 6, 0, 7); ctx.fill(); }
}

// Arenas live in arenas.js
