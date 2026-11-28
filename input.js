// ===== INPUT: controllers for keyboard, touch and bots =====
let FRAME = 0; // global sim frame counter (used for input buffering)
const BUFFER = 9; // input buffer window in frames

class Controller {
  constructor() { this.reset(); }
  reset() {
    this.mx = 0; this.down = false; this.up = false; this.run = false;
    this.held = {}; this.pressT = {};
  }
  // Every physical press is an edge, even if a missed pointerup/keyup left the button marked as held
  // (that used to silently swallow presses on touch screens). Key auto-repeat is filtered at the source.
  press(a) { this.pressT[a] = FRAME; this.held[a] = true; }
  release(a) { this.held[a] = false; }
  buffered(a) { const t = this.pressT[a]; return t !== undefined && FRAME - t <= BUFFER; }
  consume(a) { this.pressT[a] = -1e9; }
}

const Input = (() => {
  const p1 = new Controller(), p2 = new Controller();
  const keys = {};
  const map1 = { KeyA: 'left', KeyD: 'right', KeyW: 'jump', Space: 'jump', KeyS: 'down',
    KeyJ: 'punch', KeyK: 's1', KeyL: 's2', KeyI: 's3', ShiftLeft: 'dodge', KeyU: 'dodge' };
  const map2 = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ArrowDown: 'down',
    Numpad1: 'punch', Comma: 'punch', Numpad2: 's1', Period: 's1', Numpad3: 's2', Slash: 's2',
    Numpad5: 's3', Semicolon: 's3', ShiftRight: 'dodge', Numpad0: 'dodge' };
  const lastTap = { 1: { left: -99, right: -99 }, 2: { left: -99, right: -99 } };
  const runLatch = { 1: false, 2: false };
  let twoPlayerKeys = false;
  let keyboardUsed = false;

  function applyKey(code, isDown) {
    for (const [map, c, id] of [[map1, p1, 1], [map2, p2, 2]]) {
      const act = map[code];
      if (!act) continue;
      if (id === 2 && !twoPlayerKeys && map1[code] === undefined) {
        // single player: arrow keys also control P1
        applyAct(p1, act, isDown, 1, code);
        continue;
      }
      applyAct(c, act, isDown, id, code);
    }
  }
  function applyAct(c, act, isDown, id, code) {
    if (act === 'left' || act === 'right') {
      if (isDown && !keys[code + id]) {
        const now = performance.now();
        if (now - lastTap[id][act] < 260) runLatch[id] = true;
        lastTap[id][act] = now;
      }
      keys[code + id] = isDown;
      c['k_' + act] = isDown;
      c.mx = (c.k_right ? 1 : 0) - (c.k_left ? 1 : 0);
      if (c.mx === 0) runLatch[id] = false;
      c.run = runLatch[id];
      return;
    }
    keys[code + id] = isDown;
    if (act === 'down') { c.down = isDown; return; }
    if (act === 'jump') c.up = isDown;
    if (isDown) c.press(act); else c.release(act);
  }
  window.addEventListener('keydown', e => {
    if (e.repeat) { if (map1[e.code] || map2[e.code]) e.preventDefault(); return; }
    if (map1[e.code] || map2[e.code]) { e.preventDefault(); keyboardUsed = true; }
    SFX.init();
    applyKey(e.code, true);
  });
  window.addEventListener('keyup', e => applyKey(e.code, false));
  window.addEventListener('blur', () => { p1.reset(); p2.reset(); });

  return {
    p1, p2,
    setTwoPlayer(v) { twoPlayerKeys = v; p1.reset(); p2.reset(); },
    get keyboardUsed() { return keyboardUsed; }
  };
})();
