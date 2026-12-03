// ===== SHOP UPDATE: cosmetics (skins, emotes, victory animations) =====
// Everything here is drawing only. Skins only change colours and add clothing details on top of the
// existing body; the skeleton, scale, head/face, hitboxes, stats and moves come from the original
// character untouched (a skin is Object.create(original) with colour overrides).

// ---------------- product catalog ----------------
// price: whole number of School Coins (approved: skins 300, emotes 200, victory animations 500), or null = not for sale yet.
const SHOP_ITEMS = [
  { id: 'skin_minipi_bunny', cat: 'skins', char: 'minipi', name: 'Bunny Boy', price: 300 },
  { id: 'skin_omelette_og', cat: 'skins', char: 'omelette', name: 'OG Skin', price: 300 },
  { id: 'skin_conductor_maestro', cat: 'skins', char: 'conductor', name: 'The Music Conductor', price: 300 },
  { id: 'skin_tuff_boxer', cat: 'skins', char: 'tuff', name: 'Tuff Boxer', price: 300 },
  { id: 'skin_kung_teppabut', cat: 'skins', char: 'kung', name: 'Teppabut Kung', price: 300 },
  { id: 'emote_wave', cat: 'emotes', name: 'Wave Hello', price: 200 },
  { id: 'emote_flower', cat: 'emotes', name: 'Happy Flower', price: 200 },
  { id: 'emote_angel', cat: 'emotes', name: 'Angel Flight', price: 200 },
  { id: 'emote_wai', cat: 'emotes', name: 'Wai', price: 200 },
  { id: 'emote_liedown', cat: 'emotes', name: 'Lie Down', price: 200 },
  { id: 'victory_crematorium', cat: 'victory', name: 'Crematorium Farewell', price: 500 },
  { id: 'victory_dance', cat: 'victory', name: 'Celebration Dance', price: 500 },
  { id: 'victory_fartbomb', cat: 'victory', name: 'Fart Bomb Celebration', price: 500 }
];
const SHOP_BY_ID = Object.fromEntries(SHOP_ITEMS.map(i => [i.id, i]));

// ---------------- skins ----------------
const SKIN_DEFS = {
  // Mini Pi — Bunny Boy: a full-cover black bunny costume (long sleeves + long legs), black ears on a
  // headband, white collar, black bow tie and a white pom-pom tail. Mini Pi's own face and robot arm stay.
  skin_minipi_bunny: {
    shirt: '#232129', shirtShade: '#151319', shorts: '#232129', legSkin: '#232129', longSleeve: true, plainCuff: true,
    outfit(ctx, bw, L) {
      ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bw * 0.08, -L + 8); ctx.quadraticCurveTo(bw * 0.12, -L * 0.5, bw * 0.06, -2); ctx.stroke(); // satin sheen
      ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 2; // white wing collar
      ctx.beginPath(); ctx.moveTo(-12, -L - 6); ctx.lineTo(2, -L + 5); ctx.lineTo(-6, -L + 9); ctx.lineTo(-15, -L + 1); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(16, -L - 6); ctx.lineTo(4, -L + 5); ctx.lineTo(12, -L + 9); ctx.lineTo(19, -L + 1); ctx.closePath(); ctx.fill(); ctx.stroke();
      bowTie(ctx, 3, -L + 6, '#111', 1);
    },
    headAcc(ctx, R) { // headband + two tall black bunny ears with a soft grey inner
      ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      for (const [x, a] of [[-R * 0.32, -0.28], [R * 0.12, 0.08]]) {
        ctx.save(); ctx.translate(x, -R * 0.82); ctx.rotate(a);
        ctx.fillStyle = '#1c1a22'; ctx.beginPath(); ctx.ellipse(0, -R * 0.62, R * 0.22, R * 0.68, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#4a4552'; ctx.beginPath(); ctx.ellipse(0, -R * 0.6, R * 0.1, R * 0.48, 0, 0, 7); ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = '#1c1a22'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, R * 0.05, R * 0.98, -Math.PI * 0.86, -Math.PI * 0.18); ctx.stroke();
      ctx.restore();
    },
    backAcc(ctx, bw, hipY) { // fluffy white tail on the back of the hips
      ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-bw * 0.56, hipY - 4, 9, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e6e9ef'; ctx.beginPath(); ctx.arc(-bw * 0.6, hipY - 1, 4, 0, 7); ctx.fill();
    }
  },
  // Omelette Man — OG Skin: oversized muted-teal hoodie, white tee showing at the hem, dark navy trousers
  skin_omelette_og: {
    shirt: '#5f9a84', shirtShade: '#4d8371', shorts: '#232b45', legSkin: '#232b45', longSleeve: true, plainCuff: true, fluffW: 2,
    outfit(ctx, bw, L, belly) {
      ctx.fillStyle = '#4d8371'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2; // hood bunched behind the neck
      ctx.beginPath(); ctx.moveTo(-bw * 0.42, -L - 2); ctx.quadraticCurveTo(-bw * 0.2, -L - 16, bw * 0.1, -L - 8); ctx.quadraticCurveTo(-bw * 0.05, -L + 2, -bw * 0.42, -L - 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-2, -L - 6); ctx.quadraticCurveTo(6, -L + 1, 14, -L - 6); ctx.lineTo(10, -L - 7); ctx.quadraticCurveTo(6, -L - 3, 2, -L - 7); ctx.closePath(); ctx.fill(); ctx.lineWidth = 1.5; ctx.stroke(); // white tee neckline
      ctx.strokeStyle = '#e9efe9'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(2, -L - 2); ctx.lineTo(1, -L * 0.62); ctx.moveTo(9, -L - 2); ctx.lineTo(10, -L * 0.6); ctx.stroke(); // drawstrings
      ctx.fillStyle = '#558e79'; ctx.strokeStyle = 'rgba(20,30,28,.55)'; ctx.lineWidth = 1.6; // kangaroo pocket
      ctx.beginPath(); ctx.moveTo(-bw * 0.22, -L * 0.32); ctx.lineTo(bw * (0.42 + belly * 0.5), -L * 0.32); ctx.lineTo(bw * (0.5 + belly * 0.5), -4); ctx.lineTo(-bw * 0.3, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4d8371'; ctx.fillRect(-bw * 0.48, -5, bw * (1.0 + belly), 6); // ribbed hem
      ctx.fillStyle = '#fbfbf8'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.rect(-bw * 0.44, 1, bw * (0.9 + belly * 0.6), 5); ctx.fill(); ctx.stroke(); // white tee below the hoodie
    }
  },
  // The Conductor — The Music Conductor: black tailcoat over a white formal shirt, white bow tie, black trousers
  skin_conductor_maestro: {
    shirt: '#fbfbf8', shirtShade: '#e4e7ee', jacket: '#17161d', shorts: '#17161d', legSkin: '#17161d', stripe: '#34333d', plainCuff: true,
    outfit(ctx, bw, L) {
      ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6; // wing collar
      ctx.beginPath(); ctx.moveTo(-4, -L - 6); ctx.lineTo(1, -L + 1); ctx.lineTo(-7, -L - 1); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -L - 6); ctx.lineTo(5, -L + 1); ctx.lineTo(13, -L - 1); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#d5d9e2'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let i = 0; i < 4; i++) { ctx.moveTo(bw * 0.04, -L * (0.78 - i * 0.17)); ctx.lineTo(bw * 0.2, -L * (0.78 - i * 0.17)); } ctx.stroke(); // pleated shirt front
      ctx.fillStyle = '#c9ced8'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(bw * 0.12, -L * (0.7 - i * 0.2), 1.6, 0, 7); ctx.fill(); }
      bowTie(ctx, 3, -L + 4, '#ffffff', 1);
    },
    hipAcc(ctx, bw, hipY) { // tailcoat tails hanging at the back
      ctx.fillStyle = '#17161d'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-bw * 0.5, hipY - 2); ctx.lineTo(-bw * 0.2, hipY - 2); ctx.lineTo(-bw * 0.42, hipY + 34); ctx.lineTo(-bw * 0.66, hipY + 30); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  },
  // Tuff Guy — Tuff Boxer: Muay Thai fighter look. Red boxing gloves, wide red Muay Thai shorts with a black
  // waistband and black/white side trim, bare feet. (No brand logos.)
  skin_tuff_boxer: {
    shirt: '#d7a074', shirtShade: '#c28c62', armSkin: '#d7a074', shorts: '#c8162e', glove: '#d8202c', sockC: '#d7a074', shoe: '#d7a074', fluffW: 1,
    outfit(ctx, bw, L) {
      ctx.strokeStyle = 'rgba(120,70,40,.45)'; ctx.lineWidth = 1.6; // simple chest/ab lines
      ctx.beginPath(); ctx.moveTo(-bw * 0.06, -L * 0.74); ctx.quadraticCurveTo(bw * 0.12, -L * 0.66, bw * 0.38, -L * 0.74); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bw * 0.16, -L * 0.6); ctx.lineTo(bw * 0.15, -L * 0.12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bw * 0.02, -L * 0.42); ctx.lineTo(bw * 0.3, -L * 0.42); ctx.moveTo(bw * 0.03, -L * 0.25); ctx.lineTo(bw * 0.29, -L * 0.25); ctx.stroke();
    },
    hipAcc(ctx, bw, hipY) { // black waistband with white piping + side trim
      ctx.fillStyle = '#c8162e'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-bw * 0.52, hipY - 6); ctx.lineTo(bw * 0.54, hipY - 6); ctx.lineTo(bw * 0.5, hipY + 18); ctx.lineTo(-bw * 0.5, hipY + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#141414'; ctx.fillRect(-bw * 0.52, hipY - 7, bw * 1.06, 8);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-bw * 0.52, hipY + 1.5); ctx.lineTo(bw * 0.54, hipY + 1.5); ctx.stroke();
      ctx.fillStyle = '#141414'; ctx.fillRect(bw * 0.3, hipY + 1, 6, 17); ctx.fillStyle = '#fff'; ctx.fillRect(bw * 0.3 + 2, hipY + 3, 2, 13);
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-bw * 0.2, hipY + 8); ctx.quadraticCurveTo(-bw * 0.05, hipY + 4, bw * 0.12, hipY + 10); ctx.stroke(); // decorative stitch swoosh (no lettering)
    }
  },
  // Vintage Kung — Teppabut Kung: white raj-pattern long-sleeved jacket, gold chain sash and medal, gold belt with
  // a hanging gold sash panel, dark patterned chong kraben with gold weave.
  skin_kung_teppabut: {
    shirt: '#f7f2e4', shirtShade: '#e6dfcb', longSleeve: true, shorts: '#4b3423', legSkin: '#4b3423', stripe: '#c9a13b', fluffW: 3, shoe: '#2a1d12', sockC: '#4b3423',
    outfit(ctx, bw, L) {
      ctx.fillStyle = '#f7f2e4'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.fillRect(-7, -L - 8, 20, 7); ctx.strokeRect(-7, -L - 8, 20, 7); // mandarin (raj) collar
      ctx.fillStyle = '#d8b44a'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(bw * 0.16, -L * (0.84 - i * 0.2), 2, 0, 7); ctx.fill(); } // gold buttons
      ctx.strokeStyle = '#d8b44a'; ctx.lineWidth = 3; ctx.setLineDash([3, 2]); ctx.beginPath(); ctx.moveTo(-bw * 0.36, -L - 2); ctx.quadraticCurveTo(bw * 0.05, -L * 0.6, bw * 0.46, -L * 0.18); ctx.stroke(); ctx.setLineDash([]); // gold chain sash
      ctx.fillStyle = '#e8c35a'; ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(bw * 0.02, -L * 0.58, 5, 0, 7); ctx.fill(); ctx.stroke(); // medal
      ctx.fillStyle = '#3d5ad6'; ctx.beginPath(); ctx.moveTo(bw * 0.02, -L * 0.52); ctx.lineTo(bw * 0.02 - 4, -L * 0.38); ctx.lineTo(bw * 0.02 + 4, -L * 0.38); ctx.closePath(); ctx.fill(); // rosette ribbon
      ctx.fillStyle = '#e2bb4a'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.fillRect(-bw * 0.5, -7, bw * 1.02, 9); ctx.strokeRect(-bw * 0.5, -7, bw * 1.02, 9); // gold belt
      ctx.strokeStyle = '#a5801f'; ctx.lineWidth = 1; ctx.beginPath(); for (let x = -bw * 0.46; x < bw * 0.5; x += 5) { ctx.moveTo(x, -6); ctx.lineTo(x + 3, 1); } ctx.stroke();
      ctx.fillStyle = '#f0cf62'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(bw * 0.12, -2.5, 6, 5, 0, 0, 7); ctx.fill(); ctx.stroke(); // belt buckle
    },
    hipAcc(ctx, bw, hipY) { // gold sash panel hanging from the belt over the chong kraben
      ctx.fillStyle = '#c9a13b'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(bw * 0.02, hipY - 2); ctx.lineTo(bw * 0.22, hipY - 2); ctx.lineTo(bw * 0.26, hipY + 38); ctx.lineTo(bw * 0.12, hipY + 44); ctx.lineTo(-bw * 0.02, hipY + 38); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#8a6a17'; ctx.lineWidth = 1; ctx.beginPath(); for (let y = hipY + 4; y < hipY + 38; y += 6) { ctx.moveTo(bw * 0.02, y); ctx.lineTo(bw * 0.24, y + 3); } ctx.stroke();
      ctx.fillStyle = '#4b3423'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; // the folded top of the chong kraben
      ctx.beginPath(); ctx.moveTo(-bw * 0.5, hipY - 1); ctx.lineTo(bw * 0.52, hipY - 1); ctx.lineTo(bw * 0.5, hipY + 14); ctx.lineTo(-bw * 0.48, hipY + 14); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#c9a13b'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let x = -bw * 0.46; x < bw * 0.48; x += 8) { ctx.moveTo(x, hipY + 1); ctx.lineTo(x + 4, hipY + 7); ctx.lineTo(x, hipY + 13); } ctx.stroke(); // woven pattern
    }
  }
};
function bowTie(ctx, x, y, c, s) {
  ctx.fillStyle = c; ctx.strokeStyle = c === '#111' ? '#000' : INK; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 8 * s, y - 5 * s); ctx.lineTo(x - 8 * s, y + 5 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 8 * s, y - 5 * s); ctx.lineTo(x + 8 * s, y + 5 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 2.6 * s, 0, 7); ctx.fill(); ctx.stroke();
}
const _skinCache = {};
// The character as drawn with a skin. Everything not overridden (moves, stats, hitboxes, face) comes from the original.
function skinnedChar(ch, skinId) {
  const d = skinId && SKIN_DEFS[skinId], item = SHOP_BY_ID[skinId];
  if (!d || !item || item.char !== ch.id) return ch;
  return _skinCache[skinId] || (_skinCache[skinId] = Object.assign(Object.create(ch), d));
}

// ---------------- emotes ----------------
// An emote is drawing only: the fighter stays in its normal 'idle' state the whole time (same hurtbox,
// same position, no invulnerability). Any action, movement, hit, stun or KO ends it at once.
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
const EMOTE_IDS = ['emote_wave', 'emote_flower', 'emote_angel', 'emote_wai', 'emote_liedown']; // network code n = index + 1
const EMOTE_CD = 150; // frames of cooldown after an emote ends (2.5 s) — no spamming
const EMOTES = {
  emote_wave: { len: 96, frame(t) {
    const w = Math.sin(t * 0.38);
    return { P: pose({ fa1: 96, fa2: 158 + w * 26, ba1: 12, ba2: 18, lean: -2, head: -6 + w * 2, hy: 4 }), expr: 'happy' };
  } },
  emote_flower: { len: 168, frame(t) {
    if (t < 84) { // happy steps on the spot (feet go up and down, the body does not travel)
      const s = Math.sin(t * 0.32), up = Math.max(0, s), dn = Math.max(0, -s);
      return { P: pose({ ffx: 8, ffy: up * 16, bfx: -8, bfy: dn * 16, hy: -Math.abs(s) * 4 + 4, fa1: 30 - s * 30, fa2: 110 - s * 20, ba1: 30 + s * 30, ba2: 110 + s * 20, lean: 2, head: s * 4 }), expr: 'happy' };
    }
    const k = ease((t - 84) / 14);
    return { P: pose({ fa1: 30 + k * 32, fa2: 110 + k * 62, ba1: 18, ba2: 40, lean: -4 * k, head: -14 * k, hy: 4 }), expr: 'happy', flower: true, sniff: t > 104 };
  } },
  emote_angel: { len: 168, frame(t) {
    const up = t < 60 ? ease(t / 60) : t < 96 ? 1 : 1 - ease((t - 96) / 72);
    const flap = Math.sin(t * 0.3);
    return { P: pose({ ik: 0, fl1: 14, fl2: 4, bl1: -8, bl2: -16, fa1: 100 + flap * 14, fa2: 120 + flap * 10, ba1: 100 - flap * 14, ba2: 120, lean: -2, head: -4, hy: 2 }),
      expr: 'happy', dy: -78 * up + Math.sin(t * 0.12) * 4 * up, wings: Math.min(1, t / 14) * (t > 150 ? Math.max(0, (168 - t) / 18) : 1), flap };
  } },
  emote_wai: { len: 84, frame(t) {
    const k = ease(t / 16), b = t < 22 ? 0 : t < 56 ? ease((t - 22) / 12) : 1 - ease((t - 56) / 22);
    return { P: pose({ fa1: 35 - k * 22, fa2: 140 - k * 18, ba1: 20 - k * 7, ba2: 150 - k * 28, lean: 6 + b * 10, head: b * 18, hy: 4 + b * 2 }), expr: 'normal' };
  } },
  emote_liedown: { len: 180, frame(t) {
    const k = t < 22 ? ease(t / 22) : t < 156 ? 1 : 1 - ease((t - 156) / 24);
    return { P: pose({ ik: 0, fl1: 2, fl2: 0, bl1: -2, bl2: 0, fa1: 175 * k + 35 * (1 - k), fa2: 175 * k + 140 * (1 - k), ba1: 160 * k + 20 * (1 - k), ba2: 190 * k + 150 * (1 - k), lean: 0, hy: 0 }),
      expr: 'normal', lie: k, zzz: t > 40 && t < 156 };
  } }
};
function drawWings(ctx, ch, bw, hipY, shx, shy, lean, a, flap) {
  if (a <= 0) return;
  ctx.save(); ctx.translate(shx - 6, shy + 10); ctx.scale(a, a);
  for (const [sx, k] of [[-1, 1], [-0.75, 0.85]]) {
    ctx.save(); ctx.rotate((-0.5 - flap * 0.35) * k); ctx.scale(sx < -0.9 ? 1 : 0.85, 1);
    ctx.fillStyle = sx < -0.9 ? '#ffffff' : '#eef3ff'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-30, -40, -70, -36); ctx.quadraticCurveTo(-62, -22, -66, -12); ctx.quadraticCurveTo(-52, -6, -56, 6); ctx.quadraticCurveTo(-40, 6, -40, 18); ctx.quadraticCurveTo(-18, 14, 0, 0); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#c9d4ee'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-14, -6); ctx.quadraticCurveTo(-36, -16, -58, -12); ctx.moveTo(-12, 2); ctx.quadraticCurveTo(-28, 2, -44, 8); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
function drawFlower(ctx, x, y, a2, front) {
  if (!front) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.4);
  ctx.strokeStyle = '#3f9d4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -22); ctx.stroke();
  ctx.fillStyle = '#5cc46a'; ctx.beginPath(); ctx.ellipse(5, -6, 6, 3, -0.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff7eb6'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i++) { const an = i / 5 * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(an) * 6, -24 + Math.sin(an) * 6, 5, 0, 7); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, -24, 4, 0, 7); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// ---------------- victory animations (after the match is decided; drawing only) ----------------
const VICTORY = {
  victory_crematorium: { len: 270 },
  victory_dance: { len: 210 },
  victory_fartbomb: { len: 230 }
};
function drawCrematorium(ctx, x, y, rise, doorShut) {
  if (rise <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(1, rise);
  const W = 150;
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  // base + steps
  ctx.fillStyle = '#f3ede0'; ctx.fillRect(-W / 2 - 14, -16, W + 28, 16); ctx.strokeRect(-W / 2 - 14, -16, W + 28, 16);
  // body
  ctx.fillStyle = '#fbf7ee'; ctx.fillRect(-W / 2, -150, W, 134); ctx.strokeRect(-W / 2, -150, W, 134);
  ctx.fillStyle = '#e8c35a'; ctx.fillRect(-W / 2, -150, W, 10); ctx.strokeRect(-W / 2, -150, W, 10);
  // tiered Thai roof + spire (stylised, no flames anywhere)
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.moveTo(-W / 2 - 18, -150); ctx.lineTo(0, -205); ctx.lineTo(W / 2 + 18, -150); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2e7d4f'; ctx.beginPath(); ctx.moveTo(-W / 2 + 4, -176); ctx.lineTo(0, -228); ctx.lineTo(W / 2 - 4, -176); ctx.lineTo(W / 2 - 22, -176); ctx.lineTo(0, -212); ctx.lineTo(-W / 2 + 22, -176); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e8c35a'; ctx.beginPath(); ctx.moveTo(-10, -222); ctx.lineTo(0, -300); ctx.lineTo(10, -222); ctx.closePath(); ctx.fill(); ctx.stroke(); // golden spire
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * (W / 2 + 18), -150); ctx.quadraticCurveTo(s * (W / 2 + 30), -160, s * (W / 2 + 26), -174); ctx.stroke(); } // chofa roof tips
  // door
  const dw = 54, dh = 78;
  ctx.fillStyle = '#3b2418'; ctx.fillRect(-dw / 2, -16 - dh, dw, dh);
  if (doorShut) { ctx.fillStyle = '#8b5a2b'; ctx.fillRect(-dw / 2, -16 - dh, dw, dh); ctx.strokeRect(-dw / 2, -16 - dh, dw, dh); ctx.beginPath(); ctx.moveTo(0, -16 - dh); ctx.lineTo(0, -16); ctx.stroke(); ctx.fillStyle = '#e8c35a'; ctx.beginPath(); ctx.arc(-5, -16 - dh / 2, 3, 0, 7); ctx.arc(5, -16 - dh / 2, 3, 0, 7); ctx.fill(); }
  else ctx.strokeRect(-dw / 2, -16 - dh, dw, dh);
  ctx.fillStyle = '#e8c35a'; ctx.beginPath(); ctx.moveTo(-dw / 2 - 6, -16 - dh); ctx.lineTo(0, -16 - dh - 22); ctx.lineTo(dw / 2 + 6, -16 - dh); ctx.closePath(); ctx.fill(); ctx.stroke(); // gold arch
  ctx.restore();
}
function puff(ctx, x, y, r, c, a) { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.arc(x + r * 0.7, y + r * 0.2, r * 0.75, 0, 7); ctx.arc(x - r * 0.7, y + r * 0.25, r * 0.7, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
function drawBomb(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.2);
  ctx.fillStyle = '#4b5a2c'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#a6e05a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 6, 0.3, 4.6); ctx.stroke(); // stink swirl
  ctx.fillStyle = '#6b6b6b'; ctx.fillRect(-4, -18, 8, 6); ctx.strokeStyle = '#c8a46a'; ctx.beginPath(); ctx.moveTo(0, -18); ctx.quadraticCurveTo(6, -26, 2, -30); ctx.stroke();
  ctx.fillStyle = FRAME % 6 < 3 ? '#ffd23f' : '#ff9f1c'; ctx.beginPath(); ctx.arc(2, -31, 3.5, 0, 7); ctx.fill();
  ctx.restore();
}
function vtext(ctx, s, x, y, c, size, a = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.font = '900 ' + size + 'px "Baloo 2", system-ui'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.strokeText(s, x, y); ctx.fillStyle = c; ctx.fillText(s, x, y); ctx.restore();
}

const Cosmetics = (() => {
  Coins.setCatalog(SHOP_BY_ID);
  // ---- emote engine (host / offline only; guests receive emId/emT in snapshots) ----
  function emoteStep(g) {
    if (g.netGuest) return;
    for (const f of g.fighters) {
      const player = f.ctrl === Input.p1 || f.ctrl === Input.p2 || f.ctrl instanceof RemoteController; // CPUs and summons never emote
      if (f.summon || !player) { f.emId = 0; continue; }
      if (f.emCd > 0) f.emCd--;
      if (f.emId) {
        const E = EMOTES[EMOTE_IDS[f.emId - 1]];
        f.emT++;
        if (f.state !== 'idle' || !f.grounded || !f.alive || g.phase !== 'fight' || f.emT >= E.len) { f.emId = 0; f.emT = 0; f.emCd = EMOTE_CD; }
        continue;
      }
      if (g.phase !== 'fight' || f.emCd > 0) continue;
      for (let n = 1; n <= EMOTE_IDS.length; n++) {
        const key = 'emote' + n;
        if (!f.ctrl || !f.ctrl.buffered || !f.ctrl.buffered(key)) continue;
        f.ctrl.pressT[key] = -999; // consume
        const id = EMOTE_IDS[n - 1];
        const mine = f.ctrl === Input.p1 || f.ctrl === Input.p2; // a player on this device: must own + equip it
        if (mine && !Coins.equippedEmotes().includes(id)) break;
        if (f.state === 'idle' && f.grounded && f.alive && !f.atk) { f.emId = n; f.emT = 0; }
        break;
      }
    }
  }
  // what to draw for a fighter that is emoting
  function emoteFrame(f) {
    if (!f.emId || f.state !== 'idle' || !f.alive) return null;
    const E = EMOTES[EMOTE_IDS[f.emId - 1]]; if (!E) return null;
    return E.frame(Math.min(f.emT, E.len - 1));
  }

  // ---- victory animation choice (host / offline, once, when the winners start celebrating) ----
  function pickVictory(g) {
    if (!g.result || g.result.va) return;
    const W = g.fighters.filter(f => f.team === g.result.winTeam && !f.summon && f.alive && f.victoryAnim && VICTORY[f.victoryAnim]);
    const w = W.find(f => f.human) || W[0]; if (!w) return;
    const foes = g.fighters.filter(f => f.team !== w.team && !f.summon);
    if (!foes.length) return;
    const l = foes.reduce((a, b) => Math.abs(b.x - w.x) < Math.abs(a.x - w.x) ? b : a);
    g.result.va = { w: g.fighters.indexOf(w), l: g.fighters.indexOf(l), a: w.victoryAnim, len: VICTORY[w.victoryAnim].len,
      wx: Math.round(clamp(w.x, WORLD.wallL + 110, WORLD.wallR - 110)), lx: Math.round(clamp(l.x, WORLD.wallL + 110, WORLD.wallR - 110)), y: WORLD.floor };
    if (Math.abs(g.result.va.lx - g.result.va.wx) < 120) g.result.va.lx = clamp(g.result.va.wx + (Math.sign(l.x - w.x) || 1) * 160, WORLD.wallL + 110, WORLD.wallR - 110);
  }
  const vaNow = g => { const v = g.result && g.result.va; if (!v || !(g.phase === 'ko' || g.phase === 'result')) return null; const t = g.phase === 'result' ? v.len : g.phaseT - 70; return t >= 0 ? { v, t: Math.min(t, v.len) } : null; };
  const sfxOnce = (key, fn) => { const m = G.coinMatch ? G.coinMatch.id : ''; if (sfxOnce.k[key] === m) return; sfxOnce.k[key] = m; try { fn(); } catch (e) {} };
  sfxOnce.k = {};
  // draw a fighter at a chosen spot with a chosen pose, without touching any game state
  function drawFig(ctx, f, x, y, P, facing, rot, expr, extra) {
    const hp = f.handPos, ex = f.expr, dx = f._dx;
    f.expr = expr || f.expr; f._dx = extra || null;
    ctx.save(); ctx.translate(x, y); if (rot) { ctx.translate(0, -60); ctx.rotate(rot); ctx.translate(0, 60); }
    f.drawAt(ctx, 0, 0, P, facing, 0); ctx.restore();
    f.handPos = hp; f.expr = ex; f._dx = dx;
  }
  const walkP = t => { const s = Math.sin(t * 0.35); return pose({ ffx: 14 + s * 14, ffy: Math.max(0, s) * 10, bfx: -14 - s * 14, bfy: Math.max(0, -s) * 10, fa1: 30 - s * 25, ba1: 30 + s * 25, fa2: 90, ba2: 90 }); };
  // returns true if it drew this fighter itself
  function drawVictory(ctx, f, g) {
    const N = vaNow(g); if (!N) return false;
    const { v, t } = N, isW = g.fighters[v.w] === f, isL = g.fighters[v.l] === f;
    if (!isW && !isL) return false;
    const dir = Math.sign(v.lx - v.wx) || 1, Y = v.y, L = g.fighters[v.l], Wf = g.fighters[v.w];
    const lie = pose({ ik: 0, fl1: 0, fl2: 0, bl1: 0, bl2: 0, fa1: 170, fa2: 170, ba1: 160, ba2: 175 });
    if (v.a === 'victory_crematorium') {
      const cx = clamp(v.lx + dir * 210, WORLD.wallL + 100, WORLD.wallR - 100), stand = v.lx - dir * 58;
      const shut = t >= 150;
      if (isL) { // the defeated fighter: lying → lifted → thrown into the door → gone
        drawCrematorium(ctx, cx, Y, ease(t / 26), shut);
        if (t >= 150) {
          for (let i = 0; i < 4; i++) { const k = (t - 150 - i * 22) / 60; if (k > 0 && k < 1) puff(ctx, cx + Math.sin(k * 6 + i) * 10, Y - 300 - k * 120, 14 + k * 20, '#d9dde4', 0.85 * (1 - k)); } // soft grey cartoon puffs
          if (t < 170) { vtext(ctx, 'POOF!', cx, Y - 120, '#fff', 34, 1 - (t - 150) / 20); sfxOnce('poof', () => { SFX.noise(0.25, 0.25, 900); SFX.tone(300, 0.2, 'sine', 0.15, 120); }); }
          return true;
        }
        if (t < 78) { drawFig(ctx, f, v.lx, Y, lie, -dir, Math.PI / 2 * -dir, 'ko'); return true; }
        if (t < 100) { const k = ease((t - 78) / 22); drawFig(ctx, f, stand + dir * 6, Y - 130 * k - 20 * (1 - k), lie, -dir, Math.PI / 2 * -dir, 'ko'); return true; }
        const k = clamp((t - 100) / 48, 0, 1), x0 = stand + dir * 6, y0 = Y - 130, x1 = cx, y1 = Y - 40;
        sfxOnce('throw', () => SFX.play('jump'));
        drawFig(ctx, f, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 140, lie, -dir, (Math.PI / 2 + k * 9) * -dir, 'ko');
        return true;
      }
      // winner: walk over → lift → throw → face the building → one wai
      let x = v.wx, P = Wf.ch.victoryPose ? pose({}) : pose({}), fac = dir, expr = 'happy';
      if (t < 26) P = pose({});
      else if (t < 78) { const k = ease((t - 26) / 52); x = v.wx + (stand - v.wx) * k; P = walkP(t); }
      else if (t < 100) { x = stand; P = pose({ fa1: 175 * ease((t - 78) / 14), fa2: 180, ba1: 170 * ease((t - 78) / 14), ba2: 180, hy: 6, lean: -4 }); }
      else if (t < 150) { x = stand; P = pose({ fa1: 120 - (t - 100) * 1.5, fa2: 110, ba1: 60, ba2: 90, lean: 10 }); }
      else if (t < 196) { x = stand; P = pose({}); expr = 'normal'; }
      else { // one respectful wai toward the crematorium
        x = stand; expr = 'normal';
        const tt = t - 196, k = ease(tt / 14), b = tt < 18 ? 0 : tt < 50 ? ease((tt - 18) / 12) : 1 - ease((tt - 50) / 20);
        P = pose({ fa1: 35 - k * 22, fa2: 140 - k * 18, ba1: 20 - k * 7, ba2: 150 - k * 28, lean: 6 + b * 10, head: b * 18, hy: 4 + b * 2 });
        if (tt === 20 || (tt > 20 && tt < 23)) sfxOnce('wai', () => SFX.tone(880, 0.35, 'sine', 0.08));
      }
      drawFig(ctx, f, x, Y, P, fac, 0, expr);
      return true;
    }
    if (v.a === 'victory_dance') {
      if (isL) return false; // the loser stays as is
      const b = Math.floor(t / 24) % 4, s = Math.sin(t * 0.26), hop = Math.abs(Math.sin(t * 0.13)) * 22;
      const P = b === 0 ? pose({ fa1: 170, fa2: 175, ba1: 30, ba2: 120, lean: s * 10, hy: 4 })
        : b === 1 ? pose({ fa1: 40, fa2: 130, ba1: 170, ba2: 175, lean: -s * 10, hy: 4 })
        : b === 2 ? pose({ fa1: 120 + s * 30, fa2: 160, ba1: 120 - s * 30, ba2: 160, hy: 10, ffx: 20, bfx: -20 })
        : pose({ fa1: 175, fa2: 180, ba1: 175, ba2: 180, lean: s * 6 });
      const fac = Math.floor(t / 48) % 2 ? -dir : dir;
      drawFig(ctx, f, v.wx, Y - (b === 3 ? hop : 0), P, fac, 0, 'happy');
      for (let i = 0; i < 26; i++) { // confetti (fixed count, no particles left behind)
        const px = v.wx + ((i * 97) % 520) - 260 + Math.sin(t * 0.05 + i) * 18, py = Y - 420 + ((t * 3.2 + i * 41) % 400);
        ctx.fillStyle = ['#ffd23f', '#ff5fa2', '#3cf0ff', '#4dff9a', '#b388ff'][i % 5];
        ctx.save(); ctx.translate(px, py); ctx.rotate(t * 0.1 + i); ctx.fillRect(-5, -3, 10, 6); ctx.restore();
      }
      for (let i = 0; i < 3; i++) { const k = ((t + i * 30) % 90) / 90; vtext(ctx, '♪', v.wx + (i - 1) * 50 + Math.sin(k * 6) * 8, Y - 190 - k * 90, '#fff', 30, 1 - k); }
      if (t < 4) sfxOnce('dance', () => SFX.play('victory'));
      return true;
    }
    if (v.a === 'victory_fartbomb') {
      if (isL) {
        drawFig(ctx, f, v.lx, Y, lie, -dir, Math.PI / 2 * -dir, 'ko');
        if (t >= 62) { // green cartoon cloud over the defeated fighter
          const k = clamp((t - 62) / 120, 0, 1);
          for (let i = 0; i < 7; i++) { const an = i / 7 * Math.PI * 2 + t * 0.02; puff(ctx, v.lx + Math.cos(an) * (30 + k * 50), Y - 40 + Math.sin(an) * (18 + k * 26) - k * 30, 20 + k * 16, i % 2 ? '#9ee06a' : '#c4ee8a', 0.8 * (1 - k * 0.7)); }
          ctx.strokeStyle = '#5b8f2a'; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { const x = v.lx - 30 + i * 30, yy = Y - 110 - ((t * 1.2 + i * 14) % 40); ctx.beginPath(); ctx.moveTo(x, yy); ctx.quadraticCurveTo(x + 8, yy - 10, x, yy - 20); ctx.quadraticCurveTo(x - 8, yy - 30, x, yy - 40); ctx.stroke(); } // stink lines
          if (t < 96) vtext(ctx, 'PFFFT!', v.lx, Y - 150, '#c4ee8a', 40, 1 - (t - 62) / 34);
          sfxOnce('fart', () => { SFX.tone(110, 0.5, 'sawtooth', 0.12, 60); SFX.noise(0.5, 0.18, 300, 'lowpass'); });
        }
        return true;
      }
      let P, dy = 0;
      if (t < 22) P = pose({ fa1: -40 - t * 2, fa2: -20, ba1: 40, ba2: 90, lean: -6 });
      else if (t < 40) P = pose({ fa1: 110, fa2: 120, ba1: 30, ba2: 90, lean: 8 });
      else { const s = Math.abs(Math.sin((t - 40) * 0.14)); dy = s * 46; P = pose({ fa1: 140, fa2: 165, ba1: 160, ba2: 178, ik: s > 0.2 ? 0 : 1, fl1: 30, fl2: -20, bl1: -10, bl2: -40 }); }
      drawFig(ctx, f, v.wx, Y - dy, P, dir, 0, 'happy');
      if (t >= 22 && t < 62) { const k = (t - 22) / 40; drawBomb(ctx, v.wx + (v.lx - v.wx) * k, Y - 120 + (80) * k - Math.sin(k * Math.PI) * 120, t); sfxOnce('toss', () => SFX.play('jump')); }
      return true;
    }
    return false;
  }

  // ---- hooks into the game (drawing + one choice at the end; no combat code touched) ----
  // 1) skins + emote drawing
  const drawAt0 = Fighter.prototype.drawAt;
  Fighter.prototype.drawAt = function (ctx, x, y, P, facing, rot, ghost) {
    const E = !ghost && !this._dx ? emoteFrame(this) : null;
    if (!E) return drawAt0.call(this, ctx, x, y, P, facing, rot, ghost);
    const hp = this.handPos, ex = this.expr;
    this.expr = E.expr || this.expr;
    this._dx = { back: E.wings ? (c, ch, bw, hipY, shx, shy, lean) => drawWings(c, ch, bw, hipY, shx, shy, lean, E.wings, E.flap) : null, handProp: E.flower ? drawFlower : null };
    if (E.lie) { // lie flat on the back: drawn only, the fighter's real position and hurtbox stay put
      const s = this.ch.scale * (this.bodyScale ? this.bodyScale() : 1);
      ctx.save(); ctx.translate(x + facing * 70 * s * E.lie, y - 16 * E.lie); ctx.rotate(-facing * Math.PI / 2 * E.lie); drawAt0.call(this, ctx, 0, 0, E.P, facing, 0, false); ctx.restore();
      if (E.zzz) vtext(ctx, 'z', x + facing * 30 + Math.sin(this.emT * 0.08) * 6, y - 70 - (this.emT % 50), '#fff', 20 + (this.emT % 50) / 5, 1 - (this.emT % 50) / 50);
    } else drawAt0.call(this, ctx, x, y + (E.dy || 0), E.P, facing, rot, false);
    this._dx = null; this.expr = ex;
    this.handPos = hp; // drawing an emote never moves where projectiles come from
  };
  // 2) victory animations replace the normal drawing of the two fighters involved
  const draw0 = Fighter.prototype.draw;
  Fighter.prototype.draw = function (ctx, g) { if (g && g.result && g.result.va && drawVictory(ctx, this, g)) return; return draw0.call(this, ctx, g); };
  // 2b) during a victory animation the camera frames the whole little scene
  const cam0 = G.updateCamera.bind(G);
  G.updateCamera = function () {
    const N = vaNow(this); if (!N) return cam0();
    const v = N.v, pts = [{ x: v.wx, y: v.y, height: 170 }, { x: v.lx, y: v.y, height: 170 }];
    if (v.a === 'victory_crematorium') { const dir = Math.sign(v.lx - v.wx) || 1; pts.push({ x: clamp(v.lx + dir * 210, WORLD.wallL + 100, WORLD.wallR - 100) + dir * 90, y: v.y, height: 330 }); }
    const fs = this.fighters; this.fighters = pts;
    try { cam0(); } finally { this.fighters = fs; }
  };
  // 3) emotes step after the normal game step (host/offline)
  const step0 = G.step.bind(G);
  G.step = function () { step0(); if (this.phase === 'fight' || this.phase === 'ko') emoteStep(this); };
  // 4) who wears what: skins/victory come from the match config (online: from each player's lobby info)
  const start0 = G.start; // (already wrapped by coins.js)
  G.start = function (cfg) {
    start0.call(this, cfg);
    this.fighters.forEach((f, i) => {
      f.emId = 0; f.emT = 0; f.emCd = 0;
      let skin = null, va = null;
      if (cfg.online) { const sl = cfg.slots && cfg.slots[i]; if (sl) { skin = sl.skin || null; va = sl.victory || null; } }
      else if (f.human) { skin = Coins.equippedSkin(f.ch.id); va = Coins.equippedVictory(); }
      f.skin = skin && SHOP_BY_ID[skin] && SHOP_BY_ID[skin].char === f.ch.id ? skin : null;
      f.victoryAnim = va && VICTORY[va] ? va : null;
    });
    UIEmote.refresh();
  };
  // 5) online: share equipped cosmetics through the lobby (cosmetic only, validated on arrival)
  const netCos = () => ({ skins: Object.fromEntries(['minipi', 'omelette', 'conductor', 'tuff', 'kung'].map(c => [c, Coins.equippedSkin(c)]).filter(e => e[1])), victory: Coins.equippedVictory() });
  const cleanCos = c => { if (!c || typeof c !== 'object') return null; const o = { skins: {}, victory: null };
    if (c.skins && typeof c.skins === 'object') for (const k in c.skins) { const it = SHOP_BY_ID[c.skins[k]]; if (it && it.cat === 'skins' && it.char === k) o.skins[k] = it.id; }
    if (typeof c.victory === 'string' && VICTORY[c.victory]) o.victory = c.victory; return o; };
  const onMain0 = Net.hostOnMain.bind(Net);
  Net.hostOnMain = function (m) { onMain0(m); if (m && (m.t === 'hello' || m.t === 'pick') && this.lobby) { const s = this.lobby.slots.find(s => s.pid === m.pid); if (s) s.cos = cleanCos(m.cos); } };
  const mc0 = Net.matchConfig.bind(Net);
  Net.matchConfig = function () {
    const c = mc0();
    c.slots.forEach((s, i) => {
      const cos = s.kind === 'host' ? netCos() : s.kind === 'guest' ? (this.lobby.slots[i] && this.lobby.slots[i].cos) : null;
      if (cos) { s.skin = cos.skins[s.char] || null; s.victory = cos.victory || null; }
    });
    return c;
  };
  // 6) after a win, choose the animation (called from the game at the moment winners start celebrating)
  return { netCos, pickVictory, emoteFrame, drawVictory, EMOTES, VICTORY, EMOTE_IDS };
})();

// ---------------- in-battle emote button (PC keys 1–5, or tap the button) ----------------
const UIEmote = (() => {
  let btn, bar;
  function build() {
    if (btn) return;
    btn = document.createElement('button'); btn.id = 'emoteBtn'; btn.setAttribute('aria-label', 'Emotes');
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#ffd23f" stroke="#1a1030" stroke-width="2"/><circle cx="8.5" cy="10" r="1.6" fill="#1a1030"/><circle cx="15.5" cy="10" r="1.6" fill="#1a1030"/><path d="M7.5 14.5q4.5 4 9 0" fill="none" stroke="#1a1030" stroke-width="2" stroke-linecap="round"/></svg>';
    bar = document.createElement('div'); bar.id = 'emoteBar';
    document.getElementById('hud').append(btn, bar);
    btn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); bar.classList.toggle('on'); });
    bar.addEventListener('pointerdown', e => { const b = e.target.closest('button[data-n]'); if (!b) return; e.preventDefault(); e.stopPropagation(); fire(+b.dataset.n); bar.classList.remove('on'); });
    window.addEventListener('keydown', e => {
      if (!/^Digit[1-5]$/.test(e.code) || e.repeat || !document.getElementById('hud').classList.contains('on')) return;
      const list = Coins.equippedEmotes(), id = list[+e.code.slice(5) - 1]; if (id) fire(EMOTE_IDS.indexOf(id) + 1);
    });
  }
  function fire(n) { if (n >= 1 && n <= 5 && G.phase === 'fight') Input.p1.press('emote' + n); setTimeout(() => Input.p1.release('emote' + n), 60); }
  function refresh() {
    build();
    const list = Coins.equippedEmotes();
    const show = list.length > 0 && !(G.config && G.config.local2p);
    btn.style.display = show ? '' : 'none'; bar.classList.remove('on');
    bar.innerHTML = list.map((id, i) => '<button data-n="' + (EMOTE_IDS.indexOf(id) + 1) + '"><b>' + (i + 1) + '</b>' + SHOP_BY_ID[id].name + '</button>').join('');
  }
  return { refresh, fire };
})();
// online guests must send emote presses to the host like any other button
NET_BUTTONS.push('emote1', 'emote2', 'emote3', 'emote4', 'emote5');

// ---------------- SHOP + INVENTORY screen ----------------
const ShopUI = (() => {
  const CAT_NAMES = { skins: 'Skins', emotes: 'Emotes', victory: 'Victory Animations' };
  let view = 'shop', cat = 'skins', pending = null, anim = 0, prevItem = null;
  const $ = s => document.querySelector(s);
  const priceText = it => Number.isInteger(it.price) ? Coins.format(it.price) : 'Price coming soon';
  const previewChar = () => { const c = (UI.st && UI.st.main) || 'kung'; return CHARS[c] && !CHARS[c].locked ? c : 'kung'; };
  function fakeFighter(id, team) { const f = new Fighter(id, team, new Controller(), { x: 0 }); f.y = 0; f.grounded = true; f.state = 'idle'; f.alive = true; return f; }
  // ---- static card previews (drawn once when the list is built) ----
  function drawCard(cv, it) {
    const ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    if (it.cat === 'skins') {
      ctx.save(); ctx.translate(W / 2 - 6, H - 8); ctx.scale(H / 175, H / 175); drawBody(ctx, skinnedChar(CHARS[it.char], it.id), pose({}), {}); ctx.restore();
    } else if (it.cat === 'emotes') {
      const f = fakeFighter(previewChar(), 0); f.skin = Coins.equippedSkin(f.ch.id);
      const E = EMOTES[it.id]; f.emId = EMOTE_IDS.indexOf(it.id) + 1; f.emT = Math.floor(E.len * (it.id === 'emote_angel' ? 0.45 : it.id === 'emote_flower' ? 0.75 : 0.4));
      ctx.save(); ctx.translate(W / 2 - (it.id === 'emote_liedown' ? 50 : 0), H - 10 + (it.id === 'emote_angel' ? 40 : 0)); const k = H / (it.id === 'emote_angel' ? 250 : 190); ctx.scale(k, k); f.drawAt(ctx, 0, 0, pose({}), 1, 0); ctx.restore();
    } else drawVictoryPreview(ctx, W, H, it.id, Math.round(VICTORY[it.id].len * (it.id === 'victory_crematorium' ? 0.42 : 0.5)));
  }
  let vf = null;
  function drawVictoryPreview(ctx, W, H, id, t) {
    if (!vf || vf.c !== previewChar()) { vf = { c: previewChar(), w: fakeFighter(previewChar(), 0), l: fakeFighter(previewChar() === 'tuff' ? 'kung' : 'tuff', 1) }; vf.l.state = 'ko'; }
    vf.w.skin = Coins.equippedSkin(vf.w.ch.id);
    const g = { fighters: [vf.w, vf.l], phase: 'ko', phaseT: 70 + t, result: { va: { w: 0, l: 1, a: id, len: VICTORY[id].len, wx: 600, lx: 820, y: WORLD.floor } } };
    const k = H / 470;
    ctx.save(); ctx.translate(W / 2, H - 8); ctx.scale(k, k); ctx.translate(-815, -WORLD.floor);
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(300, WORLD.floor, 900, 6);
    const old = G.coinMatch; G.coinMatch = { id: 'preview' };
    const muted = SFX.play; SFX.play = () => {}; const mt = SFX.tone, mn = SFX.noise; SFX.tone = () => {}; SFX.noise = () => {};
    try { drawVictory0(ctx, vf.l, g); drawVictory0(ctx, vf.w, g); } finally { SFX.play = muted; SFX.tone = mt; SFX.noise = mn; G.coinMatch = old; }
    ctx.restore();
  }
  const drawVictory0 = (ctx, f, g) => {
    if (Cosmetics.drawVictory(ctx, f, g)) return;
    if (f === g.fighters[1]) { ctx.save(); ctx.translate(g.result.va.lx, WORLD.floor - 14); ctx.rotate(Math.PI / 2); f.drawAt(ctx, 0, 0, pose({ ik: 0, fl1: 0, fl2: 0, bl1: 0, bl2: 0 }), -1, 0); ctx.restore(); } // the loser lies on the floor
    else f.drawAt(ctx, g.result.va.wx, WORLD.floor, pose({}), 1, 0);
  };

  // ---- list ----
  function itemsFor() { return SHOP_ITEMS.filter(i => i.cat === cat && (view === 'shop' || Coins.owns(i.id))); }
  function card(it) {
    const own = Coins.owns(it.id), eq = own && Coins.isEquipped(it.id), priced = Number.isInteger(it.price);
    let btn;
    if (view === 'shop' && !own) btn = priced ? '<button class="btn gold sbuy" data-buy="' + it.id + '">Buy</button>' : '<button class="btn ghost" disabled>Coming soon</button>';
    else if (own) btn = eq ? '<button class="btn ghost" data-uneq="' + it.id + '">' + (it.cat === 'emotes' ? 'Remove' : 'Unequip') + '</button>' : '<button class="btn" data-eq="' + it.id + '">' + (it.cat === 'emotes' ? 'Equip' : it.cat === 'victory' ? 'Select' : 'Equip') + '</button>';
    else btn = '';
    const sub = it.cat === 'skins' ? CHARS[it.char].name : it.cat === 'emotes' ? 'Emote' : 'Victory animation';
    return '<div class="scard' + (eq ? ' eq' : '') + '" data-id="' + it.id + '">' +
      '<button class="sprev" data-prev="' + it.id + '" aria-label="Preview ' + it.name + '"><canvas width="220" height="200"></canvas><span class="splay">▶ Preview</span></button>' +
      '<div class="sname">' + it.name + '</div><div class="ssub">' + sub + '</div>' +
      '<div class="sprice' + (priced ? '' : ' tba') + '">' + (priced ? Coins.ICON : '') + priceText(it) + '</div>' +
      '<div class="stags">' + (own ? '<span class="tag own">Owned</span>' : '') + (eq ? '<span class="tag eqd">' + (it.cat === 'victory' ? 'Selected' : 'Equipped') + '</span>' : '') + '</div>' +
      btn + '</div>';
  }
  function render() {
    $('#shopTitle').textContent = view === 'shop' ? 'Shop' : 'My Items';
    document.querySelectorAll('#shopView button').forEach(b => b.classList.toggle('sel', b.dataset.v === view));
    document.querySelectorAll('#shopTabs button').forEach(b => b.classList.toggle('sel', b.dataset.c === cat));
    const list = itemsFor();
    $('#shopGrid').innerHTML = list.length ? list.map(card).join('') : '<p class="sempty">' + (view === 'inv' ? 'You don\'t own any ' + CAT_NAMES[cat].toLowerCase() + ' yet. Buy them in the Shop.' : 'Nothing here yet.') + '</p>';
    $('#shopNote').textContent = cat === 'emotes' ? 'Use equipped emotes in battle with the 😊 button (or keys 1–5 on a keyboard). Emotes are just for fun: no damage, no protection.'
      : cat === 'victory' ? 'Your selected victory animation plays after you win a match. Only one can be selected.'
      : 'Skins change clothes only. Stats, skills and hitboxes stay exactly the same.';
    $('#shopGrid').querySelectorAll('.scard').forEach(el => drawCard(el.querySelector('canvas'), SHOP_BY_ID[el.dataset.id]));
    Coins.render();
  }
  // ---- buying (with confirmation) ----
  function askBuy(id) {
    const c = Coins.checkBuy(id), it = SHOP_BY_ID[id];
    const box = $('#shopModal'); box.classList.add('on'); pending = c.ok ? id : null;
    $('#smTitle').textContent = c.ok ? 'Buy ' + it.name + '?' : it ? it.name : 'Shop';
    $('#smBody').innerHTML = c.ok ? 'Price: <b>' + Coins.format(it.price) + '</b><br>Your balance after buying: <b>' + Coins.format(Coins.balance() - it.price) + '</b>' : c.why;
    $('#smOk').style.display = c.ok ? '' : 'none'; $('#smOk').disabled = false; $('#smCancel').textContent = c.ok ? 'Cancel' : 'OK';
  }
  function confirmBuy() {
    const id = pending; if (!id) return close();
    $('#smOk').disabled = true; pending = null; // a second click can't buy twice
    const r = Coins.buy(id);
    if (r.ok) { if (SHOP_BY_ID[id].cat === 'skins' || SHOP_BY_ID[id].cat === 'victory' || SHOP_BY_ID[id].cat === 'emotes') Coins.equip(id, true); SFX.play('select'); $('#smTitle').textContent = 'Bought!'; $('#smBody').innerHTML = SHOP_BY_ID[id].name + ' is yours and equipped.<br>Balance: <b>' + Coins.format(r.balance) + '</b>'; }
    else { $('#smTitle').textContent = 'Not bought'; $('#smBody').textContent = r.why; }
    $('#smOk').style.display = 'none'; $('#smCancel').textContent = 'OK';
    render();
  }
  function close() { $('#shopModal').classList.remove('on'); pending = null; }
  // ---- animated preview (runs only while the preview is open) ----
  function openPreview(id) {
    prevItem = SHOP_BY_ID[id]; if (!prevItem) return;
    $('#spTitle').textContent = prevItem.name + (prevItem.cat === 'skins' ? ' — ' + CHARS[prevItem.char].name : '');
    $('#shopPrev').classList.add('on');
    const cv = $('#spCanvas'), ctx = cv.getContext('2d');
    const f = fakeFighter(prevItem.cat === 'skins' ? prevItem.char : previewChar(), 0);
    let t = 0;
    cancelAnimationFrame(anim);
    const tick = () => {
      if (!$('#shopPrev').classList.contains('on')) return;
      t++; ctx.clearRect(0, 0, cv.width, cv.height);
      if (prevItem.cat === 'skins') {
        const ph = Math.floor(t / 120) % 3, P = ph === 0 ? pose({ hy: 4 + Math.sin(t * 0.08) * 2 }) : ph === 1 ? pose({ ffx: 14 + Math.sin(t * 0.3) * 14, bfx: -14 - Math.sin(t * 0.3) * 14, ffy: Math.max(0, Math.sin(t * 0.3)) * 10, bfy: Math.max(0, -Math.sin(t * 0.3)) * 10, fa1: 30 - Math.sin(t * 0.3) * 25, ba1: 30 + Math.sin(t * 0.3) * 25 }) : CHARS[prevItem.char].victoryPose(t);
        ctx.save(); ctx.translate(cv.width / 2, cv.height - 20); const k = cv.height / 240; ctx.scale(k, k); drawBody(ctx, skinnedChar(CHARS[prevItem.char], prevItem.id), P, { expr: ph === 2 ? 'happy' : 'normal' }); ctx.restore();
      } else if (prevItem.cat === 'emotes') {
        const E = EMOTES[prevItem.id], len = E.len + 40; f.skin = Coins.equippedSkin(f.ch.id);
        const tt = t % len; f.emId = tt < E.len ? EMOTE_IDS.indexOf(prevItem.id) + 1 : 0; f.emT = tt;
        ctx.save(); ctx.translate(cv.width / 2 - (prevItem.id === 'emote_liedown' ? 50 : 0), cv.height - 20); const k = cv.height / 300; ctx.scale(k, k); f.drawAt(ctx, 0, 0, pose({}), 1, 0); ctx.restore();
      } else { const len = VICTORY[prevItem.id].len + 50; drawVictoryPreview(ctx, cv.width, cv.height, prevItem.id, t % len); }
      anim = requestAnimationFrame(tick);
    };
    anim = requestAnimationFrame(tick);
  }
  function closePreview() { $('#shopPrev').classList.remove('on'); cancelAnimationFrame(anim); }
  function open() { view = 'shop'; cat = 'skins'; UI.show('shop'); render(); }
  function init() {
    $('#shopView').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) { view = b.dataset.v; render(); } });
    $('#shopTabs').addEventListener('click', e => { const b = e.target.closest('button[data-c]'); if (b) { cat = b.dataset.c; render(); } });
    $('#shopGrid').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.buy) askBuy(b.dataset.buy);
      else if (b.dataset.eq) { Coins.equip(b.dataset.eq, true); SFX.play('select'); render(); }
      else if (b.dataset.uneq) { Coins.equip(b.dataset.uneq, false); render(); }
      else if (b.dataset.prev) openPreview(b.dataset.prev);
    });
    $('#smOk').addEventListener('click', confirmBuy);
    $('#smCancel').addEventListener('click', close);
    $('#spClose').addEventListener('click', closePreview);
    $('#shopPrev').addEventListener('click', e => { if (e.target.id === 'shopPrev') closePreview(); });
    Coins.onChange(() => { if (UI.screen === 'shop') Coins.render(); });
  }
  return { open, init, render, askBuy, confirmBuy, openPreview, closePreview, state: () => ({ view, cat }) };
})();
(() => {
  const go0 = UI.go.bind(UI);
  UI.go = function (name) { if (name === 'shop') return ShopUI.open(); return go0(name); };
  window.addEventListener('load', () => { ShopUI.init(); UIEmote.refresh(); });
})();
