// ===== CORE: constants, math helpers, settings =====
'use strict';
const FPS = 60;
const DT = 1 / FPS;
const WORLD = { w: 1800, h: 900, floor: 760, wallL: 40, wallR: 1760 };
// Solid landing surfaces besides the floor. Intentionally empty: characters land ONLY on the main
// fighting ground; arena furniture is scenery (see ARENAS[*].decor).
const PLATFORMS = [];
const GRAVITY = 0.85;
const MAX_FALL = 22;
const TEAM_COLORS = ['#2f8cff', '#ff4d5e'];
const TEAM_NAMES = ['Blue', 'Red'];

const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const sign = v => (v < 0 ? -1 : 1);
const D2R = Math.PI / 180;
const rectsOverlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const circleRect = (cx, cy, r, b) => {
  const nx = clamp(cx, b.x, b.x + b.w), ny = clamp(cy, b.y, b.y + b.h);
  return (cx - nx) ** 2 + (cy - ny) ** 2 <= r * r;
};

const Settings = {
  sound: true, volume: 0.7, shake: true, hitboxes: false, damageNumbers: true, perf: false,
  load() {
    try { Object.assign(this, JSON.parse(localStorage.getItem('cb_settings') || '{}')); } catch (e) {}
  },
  save() {
    try {
      const { sound, volume, shake, hitboxes, damageNumbers, perf } = this;
      localStorage.setItem('cb_settings', JSON.stringify({ sound, volume, shake, hitboxes, damageNumbers, perf }));
    } catch (e) {}
  }
};
Settings.load();
