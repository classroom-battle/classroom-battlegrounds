// ===== NET: online multiplayer over Supabase Realtime (Broadcast) =====
// Model: HOST-AUTHORITATIVE. The room creator's device runs the real simulation (same code as offline).
// Guests send only their controller input; the host sends back state snapshots ~15×/s plus the
// visual/sound events that happened, and guests render them. Everyone sees the same fight.
//
// Channels:  cbg-<ROOM>            host <-> everyone: lobby, start, snapshots, results
//            cbg-<ROOM>-i-<PID>    one per guest: that guest's input -> host (keeps message counts low)
//
// Free-plan budget (100 msgs/s per project, each broadcast counts 1 + 1 per receiver):
//   1v1 ≈ 15 snapshots×2 + ~10 inputs×2 ≈ 50 msgs/s.  Snapshots drop to 12/s with 3+ players.

const NET_CONFIG = {
  url: 'https://eyzilosuvodwfiycvooy.supabase.co',
  key: 'sb_publishable_e3hiswtX_wfuaChB596FJg_q1kFijd4' // publishable key: designed to be public
};
const NET_VERSION = 6; // 4: fourteen characters + status effects (Update 06)
const NET_TIMEOUT = 6000;           // ms without messages before a player counts as disconnected
const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I / O (easily confused with 1 / 0)

// ---------------- transports ----------------
// Supabase Realtime Broadcast (production)
const SupaTransport = {
  client: null,
  available() { return !!(window.supabase && window.supabase.createClient); },
  open(name, onMsg, onStatus) {
    if (!this.client) this.client = window.supabase.createClient(NET_CONFIG.url, NET_CONFIG.key, {
      auth: { persistSession: false, autoRefreshToken: false },
      realtime: { params: { eventsPerSecond: 60 } }
    });
    const ch = this.client.channel(name, { config: { broadcast: { self: false, ack: false } } });
    ch.on('broadcast', { event: 'm' }, msg => onMsg(msg.payload));
    ch.subscribe(status => onStatus && onStatus(status));
    return {
      send: payload => ch.send({ type: 'broadcast', event: 'm', payload }),
      close: () => { try { this.client.removeChannel(ch); } catch (e) {} }
    };
  }
};
// Same-browser test transport (BroadcastChannel between tabs). Enabled with ?net=local
const LocalTransport = {
  available() { return 'BroadcastChannel' in window; },
  open(name, onMsg, onStatus) {
    const bc = new BroadcastChannel(name), me = Math.random();
    bc.onmessage = e => { if (e.data && e.data.from !== me) onMsg(e.data.payload); };
    setTimeout(() => onStatus && onStatus('SUBSCRIBED'), 30);
    return { send: payload => { bc.postMessage({ from: me, payload }); Net.stats.sent++; }, close: () => bc.close() };
  }
};

// Remote player's controller on the host: filled from that guest's input messages.
class RemoteController extends Controller {
  apply(m) {
    this.mx = m.x || 0; this.run = !!m.r; this.down = !!m.d; this.up = !!m.u;
    if (m.p) for (const a of m.p) this.press(a);        // button presses since the last message
    for (let i = 0; i < NET_BUTTONS.length; i++) this.held[NET_BUTTONS[i]] = !!(m.h & (1 << i));
  }
}
const NET_BUTTONS = ['jump', 'punch', 's1', 's2', 's3', 'dodge', 'block'];

// ---------------- serialisation helpers ----------------
const r1 = v => Math.round(v * 10) / 10;
function primitives(obj, skip) {
  const o = {};
  for (const k in obj) {
    if (skip && skip[k]) continue;
    const v = obj[k], t = typeof v;
    if (t === 'number') o[k] = Number.isFinite(v) ? Math.round(v * 100) / 100 : (v > 0 ? 1e9 : -1e9);
    else if (t === 'string' || t === 'boolean') o[k] = v;
    else if (v && t === 'object' && !Array.isArray(v) && !(v instanceof Map) && !(v instanceof Set)) o[k] = true; // references become a flag (e.g. "grabbed")
  }
  return o;
}
const ENTITY_SKIP = { owner: 1, atkRef: 1, _r: 1, grads: 1, target: 1, tagged: 1, hits: 1, counts: 1, atk: 1, _nid: 1, px: 1, py: 1, rx: 1, ry: 1 };
const ENTITY_KINDS = () => ({ Robot, OmeletteShot, PoopTornado, LandingMarker, MusicCircle, Piano, ExamPaper, FartGrenade, GasCloud, Volleyball, RollAura, DuckParade, Backpack, FootBall, YHat, CottonBall, SpinAura, KhaoKhaMu, CheeseBomb, SmellCloud, ClapWave, TalkZone, PingBall, TextShot, PixelCat, CubeIcon, FallingObj, StareBeam, Plane, AirBomb, Knight, BearSticker, LostItem, Lotus });

const Net = {
  active: false, role: null, room: null, pid: Math.random().toString(36).slice(2, 10),
  transport: null, main: null, inputs: {}, myInput: null,
  lobby: null, remotes: {}, lastSeen: {}, lastHost: 0, localFid: 0,
  events: [], recording: false, depth: 0, eid: 0, sendEvery: 4, stats: { sent: 0, recv: 0 },
  status: '', onLobby: null, onStatus: null,

  pickTransport() {
    const local = /[?&]net=local/.test(location.search);
    this.transport = local ? LocalTransport : SupaTransport;
    return this.transport.available();
  },
  setStatus(s, kind) { this.status = s; if (this.onStatus) this.onStatus(s, kind); },
  newRoomCode() { let s = ''; for (let i = 0; i < 4; i++) s += ROOM_CHARS[(Math.random() * ROOM_CHARS.length) | 0]; return s; },

  // ---------- host ----------
  createRoom(mode, arena, char) {
    if (!this.pickTransport()) return this.setStatus('Could not load the online service. Check your internet connection.', 'err');
    this.leave(true);
    this.active = true; this.role = 'host'; this.room = this.newRoomCode();
    const n = mode === '2v2' ? 4 : 2;
    this.lobby = { v: NET_VERSION, mode, arena, started: false,
      slots: Array.from({ length: n }, (_, i) => i === 0 ? { kind: 'host', pid: this.pid, char } : { kind: 'open', pid: null, char: CHAR_ORDER[(i * 2 + 1) % 5] }) };
    this.setStatus('Connecting…');
    this.main = this.transport.open('cbg-' + this.room, m => this.hostOnMain(m), st => {
      if (st === 'SUBSCRIBED') { this.setStatus('Room ready', 'ok'); this.broadcastLobby(); }
      else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') this.setStatus('Connection problem (' + st + '). Try again.', 'err');
    });
    this.lobbyTimer = setInterval(() => this.hostTick(), 1000);
    if (this.onLobby) this.onLobby();
  },
  broadcastLobby() { if (this.main && this.role === 'host') this.main.send(Object.assign({ t: 'lobby' }, this.lobby)); if (this.onLobby) this.onLobby(); },
  hostOnMain(m) {
    this.stats.recv++;
    if (!m || !m.t) return;
    if (m.pid) this.lastSeen[m.pid] = performance.now();
    const L = this.lobby;
    if (m.t === 'hello') {
      if (m.v !== NET_VERSION) return this.main.send({ t: 'reject', pid: m.pid, why: 'version' });
      let slot = L.slots.findIndex(s => s.pid === m.pid);
      if (slot < 0) {
        if (L.started) return this.main.send({ t: 'reject', pid: m.pid, why: 'started' });
        const order = L.slots.length === 4 ? [2, 1, 3] : [1];
        slot = order.find(i => L.slots[i].kind !== 'guest');
        if (slot === undefined) return this.main.send({ t: 'reject', pid: m.pid, why: 'full' });
        L.slots[slot] = { kind: 'guest', pid: m.pid, char: CHARS[m.char] ? m.char : 'kung' };
        this.listenInput(m.pid);
        SFX.play('select');
      }
      this.broadcastLobby();
    } else if (m.t === 'pick') {
      const s = L.slots.find(s => s.pid === m.pid); if (s && CHARS[m.char] && !L.started) { s.char = m.char; this.broadcastLobby(); }
    } else if (m.t === 'leave') this.dropGuest(m.pid, 'left');
  },
  listenInput(pid) {
    if (this.inputs[pid]) return;
    const rc = this.remotes[pid] || (this.remotes[pid] = new RemoteController());
    this.inputs[pid] = this.transport.open('cbg-' + this.room + '-i-' + pid, m => {
      this.stats.recv++; this.lastSeen[pid] = performance.now();
      if (m && m.t === 'in') rc.apply(m);
    });
  },
  dropGuest(pid, why) {
    const L = this.lobby; if (!L) return;
    const i = L.slots.findIndex(s => s.pid === pid); if (i < 0) return;
    if (this.inputs[pid]) { this.inputs[pid].close(); delete this.inputs[pid]; }
    if (L.started) { // mid-match: a bot takes over that fighter
      const f = G.fighters[i];
      if (f && f.alive) { f.ctrl = new Controller(); f.tag = 'CPU'; f._tagW = 0; G.bots.push(new Bot(f, 'normal')); FX.label(f.cx, f.textY(18), 'P' + (i + 1) + ' disconnected', '#ff9a9a', 18); }
      L.slots[i] = { kind: 'bot', pid: null, char: L.slots[i].char };
    } else L.slots[i] = { kind: 'open', pid: null, char: L.slots[i].char };
    this.broadcastLobby();
  },
  hostTick() { // once a second: timeouts + lobby keepalive
    const now = performance.now(), L = this.lobby; if (!L) return;
    for (const s of L.slots) if (s.kind === 'guest' && now - (this.lastSeen[s.pid] || now) > NET_TIMEOUT) this.dropGuest(s.pid, 'timeout');
    if (!L.started) this.broadcastLobby();
  },
  setMode(mode) {
    const L = this.lobby; if (this.role !== 'host' || L.started || L.mode === mode) return;
    const guests = L.slots.filter(s => s.kind === 'guest');
    const n = mode === '2v2' ? 4 : 2;
    if (guests.length > n - 1) return this.setStatus('Too many players for 1v1 — someone has to leave first.', 'err');
    const host = L.slots[0];
    L.mode = mode; L.slots = Array.from({ length: n }, (_, i) => i === 0 ? host : { kind: 'open', pid: null, char: CHAR_ORDER[(i * 2 + 1) % 5] });
    const order = n === 4 ? [2, 1, 3] : [1];
    guests.forEach((gst, k) => { L.slots[order[k]] = gst; });
    this.broadcastLobby();
  },
  setArena(a) { if (this.role === 'host' && !this.lobby.started && ARENAS[a]) { this.lobby.arena = a; this.broadcastLobby(); } },
  pickChar(c) {
    if (!this.lobby || !CHARS[c]) return;
    if (this.role === 'host') { this.lobby.slots[0].char = c; this.broadcastLobby(); }
    else if (this.main) { this.main.send({ t: 'pick', pid: this.pid, char: c, cos: typeof Cosmetics !== 'undefined' ? Cosmetics.netCos() : undefined }); this.myChar = c; }
  },
  humans() { return this.lobby ? this.lobby.slots.filter(s => s.kind === 'host' || s.kind === 'guest').length : 0; },
  startMatch() {
    const L = this.lobby; if (this.role !== 'host' || this.humans() < 2) return;
    L.started = true;
    this.sendEvery = this.humans() > 2 ? 5 : 4; // 12 or 15 snapshots per second
    for (const pid in this.remotes) this.remotes[pid].reset();
    const cfg = this.matchConfig();
    this.main.send({ t: 'start', cfg, lobby: L });
    this.beginMatch(cfg);
  },
  matchConfig() {
    const L = this.lobby;
    return { mode: L.mode, arena: L.arena, online: true, difficulty: 'normal',
      slots: L.slots.map((s, i) => ({ char: s.char, team: L.mode === '2v2' ? (i < 2 ? 0 : 1) : i, kind: s.kind === 'open' ? 'bot' : s.kind, pid: s.pid })) };
  },
  beginMatch(cfg) {
    this.events.length = 0; this.eid = 0; this.guestEnts = new Map(); this.snapN = 0;
    this.lastHost = performance.now();
    const mine = cfg.slots.findIndex(s => s.pid === this.pid);
    this.localFid = mine >= 0 ? mine + 1 : 0; // fighters are created in slot order with ids 1..n
    G.start(cfg);
    this.recording = this.role === 'host';
    UI.onMatchStart(G);
  },
  // called by G.step on the host after each simulation step
  hostAfterStep() {
    if (!this.lobby || !this.lobby.started) return;
    if (FRAME % this.sendEvery === 0 || G.phase === 'result') this.sendSnapshot();
  },
  sendSnapshot() {
    const F = G.fighters.map(f => {
      const a = f.atk;
      return [r1(f.x), r1(f.y), r1(f.vx), r1(f.vy), f.facing, f.state, f.st, r1(f.hp), r1(f.guard), f.guardLocked ? 1 : 0,
        f.cd.s1, f.cd.s2, f.cd.s3, f.cd.dodge, f.cd.punch, r1(f.rot), f.slow, f.inv, f.hitstop, f.flash,
        f.comboShow.n, r1(f.comboShow.dmg), f.comboShow.t, f.grounded ? 1 : 0, f.dodgeDir || 0,
        a ? [a.key, a.m === f.ch.airPunch ? -1 : a.step, a.t, primitives(a.data)] : 0,
        r1(f.stats.dmg), f.stats.maxCombo, f.tag, f.ch.id, f.team, f.maxHp, f.sweat, f.summon ? 1 : 0,
        [f.cotton, f.dizzy, f.burn, f.saluteT, f.big, r1(f.shield), f.hatOff, f.talkSlow, f.frozeT | 0, f.auraT | 0, f.emId | 0, f.emT | 0]];
    });
    const E = [];
    const K = ENTITY_KINDS();
    for (const e of G.entities) {
      if (e.dead) continue;
      if (!e._nid) e._nid = ++this.eid;
      let kind = null; for (const k in K) if (e instanceof K[k]) { kind = k; break; }
      if (!kind) continue;
      E.push([e._nid, kind, primitives(e, ENTITY_SKIP)]);
    }
    const snap = { t: 's', n: ++this.snapN, ph: G.phase, pt: G.phaseT, tm: G.timer === Infinity ? -1 : G.timer, sl: G.slowmo, fl: FX.flash,
      res: G.result, F, E, ev: this.events.splice(0) };
    this.main.send(snap);
  },

  // ---------- guest ----------
  joinRoom(code, char) {
    code = (code || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
    if (code.length !== 4) return this.setStatus('Room codes have 4 letters.', 'err');
    if (!this.pickTransport()) return this.setStatus('Could not load the online service. Check your internet connection.', 'err');
    this.leave(true);
    this.active = true; this.role = 'guest'; this.room = code; this.myChar = char; this.lobby = null;
    this.setStatus('Looking for room ' + code + '…');
    this.main = this.transport.open('cbg-' + code, m => this.guestOnMain(m), st => {
      if (st === 'SUBSCRIBED') { this.sayHello(); }
      else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') this.setStatus('Connection problem (' + st + '). Try again.', 'err');
    });
    this.myInput = this.transport.open('cbg-' + code + '-i-' + this.pid, () => {});
    this.helloTries = 0;
    this.guestTimer = setInterval(() => this.guestTick(), 1000);
  },
  sayHello() { if (this.main) this.main.send({ t: 'hello', v: NET_VERSION, pid: this.pid, char: this.myChar }); },
  guestTick() {
    const now = performance.now();
    if (!this.lobby) { // still looking for the room
      if (++this.helloTries > 6) { this.setStatus('Room ' + this.room + ' not found. Check the code and that the host is still in the lobby.', 'err'); this.leave(true); if (this.onLobby) this.onLobby(); return; }
      this.sayHello(); return;
    }
    if (now - this.lastHost > NET_TIMEOUT) { this.lostHost(); return; }
    if (!this.lobby.started && this.main) this.main.send({ t: 'ka', pid: this.pid }); // lobby keepalive
  },
  lostHost() {
    const wasPlaying = G.phase !== 'menu';
    this.leave(true);
    UI.netLost(wasPlaying ? 'Lost connection to the host.' : 'The host closed the room.');
  },
  guestOnMain(m) {
    this.stats.recv++;
    if (!m || !m.t) return;
    if (m.t === 'reject' && m.pid === this.pid) {
      const why = { full: 'That room is full.', started: 'That match has already started.', version: 'The host has a different game version — both refresh the page.' }[m.why] || 'Could not join.';
      this.setStatus(why, 'err'); this.leave(true); if (this.onLobby) this.onLobby(); return;
    }
    this.lastHost = performance.now();
    if (m.t === 'lobby') {
      const inRoom = m.slots.some(s => s.pid === this.pid);
      if (!inRoom) { if (this.lobby) { this.setStatus('You were removed from the room.', 'err'); this.leave(true); if (this.onLobby) this.onLobby(); } return; }
      const was = this.lobby; this.lobby = m;
      if (!was) { this.setStatus('Joined room ' + this.room, 'ok'); SFX.play('select'); }
      if (!m.started && G.phase !== 'menu' && G.netGuest) UI.netBackToLobby(); // host went back to the lobby after a match
      if (this.onLobby) this.onLobby();
    } else if (m.t === 'start') { this.lobby = m.lobby; this.beginMatch(m.cfg); }
    else if (m.t === 's') this.applySnapshot(m);
    else if (m.t === 'bye') { this.leave(true); UI.netLost('The host closed the room.'); }
  },
  // guest: send local controls (only when they change, at most ~20×/s, plus a keepalive)
  guestSendInput() {
    if (this.role !== 'guest' || !this.myInput || !this.lobby || !this.lobby.started) return;
    const c = Input.p1, now = performance.now();
    const presses = this._presses || (this._presses = []);
    const lp = this._lastPressT || (this._lastPressT = {});
    for (const a of NET_BUTTONS) { const t = c.pressT[a]; if (t !== undefined && t !== lp[a] && t > 0) { presses.push(a); lp[a] = t; } }
    let h = 0; NET_BUTTONS.forEach((a, i) => { if (c.held[a]) h |= 1 << i; });
    const x = Math.round((c.mx || 0) * 20) / 20;
    const key = x + '|' + (c.run ? 1 : 0) + (c.down ? 1 : 0) + (c.up ? 1 : 0) + '|' + h;
    const changed = key !== this._lastKey || presses.length;
    const due = now - (this._lastSend || 0) > 1500;
    if ((changed && now - (this._lastSend || 0) >= 45) || due) {
      this.myInput.send({ t: 'in', x, r: c.run ? 1 : 0, d: c.down ? 1 : 0, u: c.up ? 1 : 0, h, p: presses.length ? presses.slice() : undefined });
      presses.length = 0; this._lastKey = key; this._lastSend = now;
    }
  },
  applySnapshot(s) {
    if (!G.netGuest) return;
    if (s.n <= (this.lastSnapN || 0) && s.n > 5) return; this.lastSnapN = s.n;
    G.phase = s.ph; G.phaseT = s.pt; G.timer = s.tm < 0 ? Infinity : s.tm; G.slowmo = s.sl; FX.flash = Math.max(FX.flash, s.fl || 0);
    G.result = s.res;
    // summoned companions (Claude) come and go: keep the guest's fighter list in step with the host's
    while (G.fighters.length > s.F.length) G.fighters.pop();
    s.F.forEach((d, i) => {
      let f = G.fighters[i];
      if (d[33] && (!f || f.ch.id !== d[29])) {
        f = new Fighter(d[29], d[30], new Controller(), { x: d[0], hp: d[31], summon: true });
        f.y = d[1]; f.px = f.x; f.py = f.y; G.fighters[i] = f;
      }
      if (!f) return;
      if (d[31]) f.maxHp = d[31]; f.sweat = d[32] || 0;
      if (d[34]) [f.cotton, f.dizzy, f.burn, f.saluteT, f.big, f.shield, f.hatOff, f.talkSlow, f.frozeT, f.auraT, f.emId, f.emT] = d[34];
      f.netBase = { x: d[0], y: d[1], vx: d[2], vy: d[3], frame: FRAME };
      if (Math.abs(f.x - d[0]) > 250 || Math.abs(f.y - d[1]) > 250) { f.x = d[0]; f.y = d[1]; } // big jumps snap
      f.vx = d[2]; f.vy = d[3]; f.facing = d[4];
      if (f.state !== d[5]) { f.state = d[5]; }
      f.st = d[6]; f.hp = d[7]; f.guard = d[8]; f.guardLocked = !!d[9];
      f.cd.s1 = d[10]; f.cd.s2 = d[11]; f.cd.s3 = d[12]; f.cd.dodge = d[13]; f.cd.punch = d[14];
      f.rot = d[15]; f.slow = d[16]; f.inv = d[17]; f.hitstop = d[18]; f.flash = d[19];
      f.comboShow.n = d[20]; f.comboShow.dmg = d[21]; f.comboShow.t = d[22]; f.grounded = !!d[23]; f.dodgeDir = d[24];
      const a = d[25];
      if (a) {
        const m = a[0] === 'punch' ? (a[1] === -1 ? f.ch.airPunch : f.ch.punch[a[1]]) : f.ch.moves[a[0]];
        if (!f.atk || f.atk.key !== a[0] || f.atk.step !== a[1]) f.atk = { key: a[0], m, t: a[2], data: {}, step: a[1], hit: new Map() };
        f.atk.t = a[2]; f.atk.data = a[3];
      } else f.atk = null;
      f.stats.dmg = d[26]; f.stats.maxCombo = d[27];
      if (f.tag !== d[28]) { f.tag = d[28]; f._tagW = 0; }
      if (f.state === 'ko' && !f._koSeen) { f._koSeen = true; }
    });
    // entities: update existing, create new, remove gone
    const K = ENTITY_KINDS(), seen = new Set();
    for (const [id, kind, fields] of s.E) {
      seen.add(id);
      let e = this.guestEnts.get(id);
      if (!e) { e = Object.create(K[kind].prototype); e._nid = id; e._r = { x: 0, y: 0, w: 0, h: 0 }; this.guestEnts.set(id, e); G.entities.push(e); Object.assign(e, fields); e.px = e.x; e.py = e.y; }
      else Object.assign(e, fields);
      e.dead = false;
    }
    for (const [id, e] of this.guestEnts) if (!seen.has(id)) { e.dead = true; this.guestEnts.delete(id); }
    G.entities = G.entities.filter(e => !e.dead);
    // replay effects and sounds
    for (const [name, args] of s.ev) {
      if (name === 'sfx') SFX.play(args[0]);
      else if (FX[name]) { try { FX[name].apply(FX, args); } catch (e) {} }
    }
    if (G.phase === 'result' && !this.resultShown) { this.resultShown = true; UI.showResult(G); }
    if (G.phase !== 'result') this.resultShown = false;
  },
  // guest: advance animation between snapshots (no gameplay logic runs here)
  guestStep() {
    FRAME++;
    for (const f of G.fighters) { f.px = f.x; f.py = f.y; }
    for (const e of G.entities) { e.px = e.x; e.py = e.y; }
    if (G.timer !== Infinity && G.phase === 'fight' && G.timer > 0) G.timer--;
    for (const f of G.fighters) {
      if (f.hitstop > 0) f.hitstop--; else { f.st++; if (f.atk) f.atk.t++; }
      if (f.comboShow.t > 0) f.comboShow.t--;
      if (f.flash > 0) f.flash--;
      const b = f.netBase;
      if (b) {
        const k = Math.min(FRAME - b.frame, 8);
        const tx = b.x + b.vx * k, ty = Math.min(WORLD.floor, b.y + b.vy * k);
        f.x += (tx - f.x) * 0.5; f.y += (ty - f.y) * 0.5;
      }
      f.animate(G);
    }
    for (const e of G.entities) {
      e.t = (e.t || 0) + 1;
      if (typeof e.vx === 'number' && e.state !== 'summon' && !(e.delay > 0)) { e.x += e.vx; if (typeof e.vy === 'number') e.y += e.vy; }
      else if (typeof e.dir === 'number' && e instanceof PoopTornado) e.x += e.dir * 2.6;
    }
    FX.update();
    Arena.update(G.view);
    this.guestSendInput();
  },

  // ---------- leaving ----------
  leave(silent) {
    if (this.main) {
      try { this.main.send(this.role === 'host' ? { t: 'bye' } : { t: 'leave', pid: this.pid }); } catch (e) {}
      this.main.close();
    }
    for (const pid in this.inputs) this.inputs[pid].close();
    if (this.myInput) this.myInput.close();
    clearInterval(this.lobbyTimer); clearInterval(this.guestTimer);
    this.main = null; this.myInput = null; this.inputs = {}; this.lobby = null;
    this.active = false; this.role = null; this.recording = false; this.localFid = 0; this.lastSnapN = 0;
    G.netGuest = false;
    if (!silent) this.setStatus('');
  }
};

// ---------- record effects & sounds on the host so guests can replay them ----------
(function hookFX() {
  const names = ['impact', 'sparks', 'ring', 'dust', 'crack', 'dmgText', 'label', 'shake', 'flair', 'p'];
  for (const n of names) {
    const orig = FX[n];
    FX[n] = function (...args) {
      if (Net.recording && Net.depth === 0) Net.events.push([n, args]);
      Net.depth++;
      try { return orig.apply(FX, args); } finally { Net.depth--; }
    };
  }
  const play = SFX.play;
  SFX.play = function (name) { if (Net.recording && Net.depth === 0) Net.events.push(['sfx', [name]]); return play.call(SFX, name); };
})();
window.addEventListener('beforeunload', () => { if (Net.active) Net.leave(true); });
