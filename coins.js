// ===== SCHOOL COINS (SC) — Phase 1: the currency only (no shop, no inventory) =====
// One currency, earned only by playing. Everything that touches the balance goes through this
// module, so the Phase 2 shop / skins / emotes can plug in with Coins.spend() and Coins.onChange().
//
// Storage: this device's localStorage ('cb_coins' + a backup copy), the same place the game already
// keeps settings and boss unlocks. There are no player accounts or cloud saves in the game yet, so
// the "player ID" is a random ID created once per device/browser.
//
// Public API (all safe to call from anywhere):
//   Coins.balance()                     → current balance (integer ≥ 0)
//   Coins.format(n)                     → "1,000 SC"
//   Coins.add(type, amount, claimId, info) → { ok, amount, balance, why } — validated, never twice per claimId
//   Coins.spend(amount, reason, claimId)   → { ok, balance, why } — for Phase 2 purchases (not used yet)
//   Coins.isClaimed(claimId)            → true if that reward/purchase was already processed
//   Coins.validate(type, amount)        → null if OK, otherwise the reason it is rejected
//   Coins.grant(type, opts)             → reward a non-match activity (survival / daily mission / achievement)
//   Coins.onChange(fn)                  → fn(balance) after every change (UI, future shop)
//   Coins.load() / Coins.save()         → storage (save happens only when something changed)
const Coins = (() => {
  const KEY = 'cb_coins', BAK = 'cb_coins_bak', VERSION = 1;
  const MAX_BAL = 999999999;
  const KEEP_CLAIMS = 600, KEEP_HISTORY = 100;

  // ---- reward table: the only amounts the game may grant (validated on every add) ----
  const REWARDS = {
    match_1v1_win: { min: 30, max: 30, label: '1v1 win' },
    match_1v1_lose: { min: 15, max: 15, label: '1v1 match' },
    match_2v2_win: { min: 40, max: 40, label: '2v2 win' },
    match_2v2_lose: { min: 20, max: 20, label: '2v2 match' },
    boss_win: { min: 100, max: 300, label: 'Boss defeated' },
    survival_5: { min: 50, max: 50, label: 'Survival: 5 waves' },      // ready for a future Survival mode
    survival_10: { min: 120, max: 120, label: 'Survival: 10 waves' },
    daily_mission: { min: 50, max: 150, label: 'Daily mission' },     // ready for a future mission system
    achievement: { min: 100, max: 500, label: 'Achievement' }        // ready for a future achievement system
  };
  // Boss rewards rise with boss difficulty: Boss 1 → 100 SC … Boss 6 → 300 SC
  const BOSS_REWARD = [100, 140, 180, 220, 260, 300];

  // ---- anti-farming (generous enough that normal play never hits it) ----
  const RULES = {
    minFightSec: 15,       // a match shorter than this (in real fight time) pays nothing
    minLoseDmg: 15,        // a loss only pays if you actually fought (dealt ≥ this much damage)
    dailyFull: 30,         // first 30 rewarded matches each day: full reward
    dailyHalf: 60,         // matches 31–60: half reward; after that: none until tomorrow
    sameOppFull: 6,        // vs the same human opponent(s) per day: first 6 full,
    sameOppHalf: 12,       //   7–12 half, then none (stops two friends trading wins forever)
    bossRepeatMul: 0.5     // beating the same boss again on the same day pays half
  };

  let D = null; const subs = [];
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const rid = n => { let s = ''; const c = 'abcdefghijkmnpqrstuvwxyz23456789'; const r = (window.crypto && crypto.getRandomValues) ? crypto.getRandomValues(new Uint8Array(n)) : Array.from({ length: n }, () => Math.random() * 256 | 0); for (const b of r) s += c[b % c.length]; return s; };
  const sum = o => { const s = JSON.stringify([o.pid, o.bal, o.claims.length, o.earned]); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const fresh = () => ({ v: VERSION, pid: 'p_' + rid(12), created: Date.now(), bal: 0, earned: 0, spent: 0, claims: [], hist: [], daily: { day: today(), n: 0, opp: {}, boss: {} }, missions: {}, achievements: {}, inv: { skins: {}, emotes: {}, victory: {} }, equip: { skins: {}, emotes: [], victory: null } });
  const clean = o => { // repair anything missing/invalid instead of throwing the data away
    if (!o || typeof o !== 'object' || typeof o.pid !== 'string') return null;
    o.bal = Number.isFinite(o.bal) ? Math.max(0, Math.min(MAX_BAL, Math.floor(o.bal))) : 0;
    o.earned = Number.isFinite(o.earned) ? o.earned : o.bal; o.spent = Number.isFinite(o.spent) ? o.spent : 0;
    if (!Array.isArray(o.claims)) o.claims = []; if (!Array.isArray(o.hist)) o.hist = [];
    if (!o.daily || typeof o.daily !== 'object') o.daily = { day: today(), n: 0, opp: {}, boss: {} };
    o.daily.opp = o.daily.opp || {}; o.daily.boss = o.daily.boss || {}; o.daily.n = o.daily.n | 0;
    o.missions = o.missions || {}; o.achievements = o.achievements || {};
    // SHOP: inventory (owned items, kept forever) + what is equipped
    const inv = o.inv && typeof o.inv === 'object' ? o.inv : {}; o.inv = { skins: inv.skins || {}, emotes: inv.emotes || {}, victory: inv.victory || {} };
    const eq = o.equip && typeof o.equip === 'object' ? o.equip : {};
    o.equip = { skins: eq.skins && typeof eq.skins === 'object' ? eq.skins : {}, emotes: Array.isArray(eq.emotes) ? eq.emotes.filter(x => typeof x === 'string') : [], victory: typeof eq.victory === 'string' ? eq.victory : null };
    return o;
  };
  const read = k => { try { const raw = localStorage.getItem(k); if (!raw) return { none: true }; const o = JSON.parse(raw); return { o: clean(o), ok: o && o.sum === sum(clean(o) || fresh()) }; } catch (e) { return { bad: true }; } };

  function load() {
    const a = read(KEY);
    if (a.o && a.ok) D = a.o;
    else {
      const b = read(BAK);
      if (b.o && b.ok) D = b.o;                    // main copy damaged: fall back to the last good copy
      else if (a.o) D = a.o;                       // checksum off but readable: keep it rather than lose coins
      else if (b.o) D = b.o;
      else D = fresh();                            // genuinely new player (or both copies unreadable)
      if (a.bad) { try { localStorage.setItem(KEY + '_damaged', localStorage.getItem(KEY)); } catch (e) {} }
      save();
    }
    rollDay();
    return D;
  }
  function save() {
    if (!D) return false;
    D.sum = sum(D);
    try {
      const prev = localStorage.getItem(KEY);
      if (prev) localStorage.setItem(BAK, prev);   // previous good copy becomes the backup
      localStorage.setItem(KEY, JSON.stringify(D));
      return true;
    } catch (e) { return false; }
  }
  // another tab of the game changed the coins: pick that up before we write (no lost updates)
  function sync() { const a = read(KEY); if (a.o && a.o.pid === (D && D.pid)) { D = a.o; rollDay(); } else if (!D) load(); }
  function rollDay() { if (D.daily.day !== today()) D.daily = { day: today(), n: 0, opp: {}, boss: {} }; }

  const balance = () => { if (!D) load(); return D.bal; };
  const isClaimed = id => { if (!D) load(); return !!id && D.claims.includes(id); };
  const format = n => (Math.max(0, Math.floor(n || 0))).toLocaleString('en-US') + ' SC';
  function validate(type, amount) {
    const r = REWARDS[type];
    if (!r) return 'unknown reward type';
    if (!Number.isInteger(amount)) return 'amount is not a whole number';
    if (amount <= 0) return 'amount must be positive';
    if (amount > r.max) return 'amount above the maximum for ' + type;
    return null;
  }
  function emit() { for (const f of subs) { try { f(D.bal); } catch (e) {} } }
  function record(claimId, entry) {
    D.claims.push(claimId); if (D.claims.length > KEEP_CLAIMS) D.claims.splice(0, D.claims.length - KEEP_CLAIMS);
    D.hist.push(entry); if (D.hist.length > KEEP_HISTORY) D.hist.splice(0, D.hist.length - KEEP_HISTORY);
  }
  function add(type, amount, claimId, info) {
    sync();
    if (!claimId || typeof claimId !== 'string') return { ok: false, why: 'missing claim ID', balance: D.bal };
    if (D.claims.includes(claimId)) return { ok: false, why: 'already claimed', balance: D.bal };
    const bad = validate(type, amount); if (bad) return { ok: false, why: bad, balance: D.bal };
    const amt = Math.min(amount, MAX_BAL - D.bal);
    D.bal += amt; D.earned += amt;
    record(claimId, { id: claimId, type, amt, t: Date.now(), info: info || undefined });
    save(); emit();
    return { ok: true, amount: amt, balance: D.bal };
  }
  function spend(amount, reason, claimId) { // Phase 2 (shop) will use this; nothing calls it yet
    sync();
    if (!claimId) return { ok: false, why: 'missing purchase ID', balance: D.bal };
    if (D.claims.includes(claimId)) return { ok: false, why: 'already processed', balance: D.bal };
    if (!Number.isInteger(amount) || amount <= 0) return { ok: false, why: 'invalid amount', balance: D.bal };
    if (amount > D.bal) return { ok: false, why: 'not enough School Coins', balance: D.bal }; // never negative
    D.bal -= amount; D.spent += amount;
    record(claimId, { id: claimId, type: 'spend', amt: -amount, t: Date.now(), info: reason });
    save(); emit();
    return { ok: true, balance: D.bal };
  }
  // non-match rewards for future systems: Coins.grant('achievement', { id: 'first_ko', amount: 200 })
  function grant(type, opts = {}) {
    const r = REWARDS[type]; if (!r) return { ok: false, why: 'unknown reward type' };
    const amount = opts.amount != null ? opts.amount : r.max;
    let claimId;
    if (type === 'daily_mission') claimId = 'mission:' + today() + ':' + opts.id;     // once per mission per day
    else if (type === 'achievement') claimId = 'ach:' + opts.id;                       // once ever
    else claimId = opts.claimId || (type + ':' + opts.id);
    if (!opts.id && !opts.claimId) return { ok: false, why: 'missing ID' };
    const res = add(type, amount, claimId, opts.info);
    if (res.ok) { if (type === 'daily_mission') D.missions[claimId] = Date.now(); if (type === 'achievement') D.achievements[opts.id] = Date.now(); save(); }
    return res;
  }

  // ---------------- matches ----------------
  // Every match gets a unique Match ID when it starts. Online, the host makes the ID and sends it to
  // everyone in the start message, so all players share it (each device can still claim it only once).
  const newMatchId = () => 'm_' + Date.now().toString(36) + '_' + rid(8);
  let cur = null; // the match being played right now
  function beginMatch(cfg) {
    if (!D) load();
    const mode = cfg.mode;
    const eligible = mode === '1v1' || mode === '2v2' || mode === 'boss'; // practice never pays
    cur = { id: cfg.mid || newMatchId(), mode, online: !!cfg.online, local2p: !!cfg.local2p, boss: cfg.boss || null,
      eligible, startTimer: null, done: false, reward: null };
    if (G) G.coinMatch = cur;
    return cur;
  }
  function fightSeconds(g) { // real fight time, from the match timer (works on online guests too)
    if (!cur || cur.startTimer == null || !Number.isFinite(g.timer)) return 0;
    return Math.max(0, (cur.startTimer - g.timer) / 60);
  }
  // Called once when a match is decided (host/offline: endMatch; online guest: first result snapshot).
  function onMatchEnd(g) {
    const m = cur; if (!m || m.done || !g.result) return null;
    m.done = true;
    const res = { amount: 0, why: '', type: null };
    m.reward = res;
    if (!m.eligible) { res.why = m.mode === 'practice' ? '' : 'This mode does not give School Coins.'; return res; }
    const me = g.human(); if (!me) { res.why = 'No player.'; return res; }
    const won = !m.local2p && g.result.winTeam === me.team;
    const secs = fightSeconds(g), dmg = me.stats ? me.stats.dmg : 0;
    if (secs < RULES.minFightSec) { res.why = 'Match too short for a reward (under ' + RULES.minFightSec + ' s).'; return res; }

    let type, base;
    if (m.mode === 'boss') {
      if (!g.result.bossWin) { res.why = 'Beat the boss to earn School Coins.'; return res; }
      const B = bossDef(m.boss); type = 'boss_win'; base = BOSS_REWARD[Math.max(0, Math.min(5, (B.n || 1) - 1))];
    } else {
      if (!won && dmg < RULES.minLoseDmg) { res.why = 'No reward: you need to fight back (deal ' + RULES.minLoseDmg + '+ damage).'; return res; }
      type = 'match_' + m.mode + '_' + (won ? 'win' : 'lose'); base = REWARDS[type].max;
    }

    // diminishing returns: daily match count, same-opponent count, repeated boss clears
    sync(); rollDay();
    const dl = D.daily; let mul = dl.n < RULES.dailyFull ? 1 : dl.n < RULES.dailyHalf ? 0.5 : 0;
    let oppKey = null;
    if (m.local2p) oppKey = 'local2p';
    else if (m.online) {
      const foes = (g.config.slots || []).filter(s => s.team !== me.team && (s.kind === 'host' || s.kind === 'guest')).map(s => s.cid || s.pid).sort();
      if (foes.length) oppKey = 'on:' + foes.join('+');
    }
    let cause = mul < 1 ? 'daily' : '';
    if (oppKey) { const k = dl.opp[oppKey] | 0, om = k < RULES.sameOppFull ? 1 : k < RULES.sameOppHalf ? 0.5 : 0; if (om < mul) { mul = om; cause = 'opp'; } }
    if (type === 'boss_win' && (dl.boss[m.boss] | 0) > 0 && RULES.bossRepeatMul < mul) { mul = RULES.bossRepeatMul; cause = 'boss'; }
    const amount = Math.round(base * mul);
    if (amount <= 0) { res.why = cause === 'opp' ? (oppKey === 'local2p' ? 'Daily local 2-player reward limit reached — resets tomorrow.' : 'Daily limit vs this opponent reached — play someone else or come back tomorrow.') : 'Daily match reward limit reached — resets tomorrow.'; return res; }

    const r = add(type, amount, 'match:' + m.id, { mode: m.mode, won: m.mode === 'boss' ? true : won, boss: m.boss || undefined, online: m.online || undefined, secs: Math.round(secs) });
    if (!r.ok) { res.why = r.why === 'already claimed' ? 'Reward for this match was already collected.' : 'Reward rejected: ' + r.why; return res; }
    const dn = D.daily; // add() re-read the save: update the fresh copy
    dn.n++; if (oppKey) dn.opp[oppKey] = (dn.opp[oppKey] | 0) + 1; if (type === 'boss_win') dn.boss[m.boss] = (dn.boss[m.boss] | 0) + 1;
    save();
    res.amount = r.amount; res.type = type; res.reduced = mul < 1;
    res.why = mul >= 1 ? '' : cause === 'boss' ? 'Half reward: already beaten this boss today.' : cause === 'opp' ? 'Half reward: many matches vs the same opponent today.' : 'Half reward: lots of matches today.';
    return res;
  }

  // ---------------- SHOP: inventory + purchases (uses this same save, so coins and items change together) ----------------
  let CATALOG = {}; // id -> { id, cat, price, char? } — registered by cosmetics.js
  let buying = false;
  const owns = id => { if (!D) load(); const it = CATALOG[id]; return !!(it && D.inv[it.cat] && D.inv[it.cat][id]); };
  function checkBuy(id) {
    if (!D) load();
    const it = typeof id === 'string' && Object.prototype.hasOwnProperty.call(CATALOG, id) ? CATALOG[id] : null;
    if (!it) return { ok: false, code: 'invalid', why: 'Unknown item.' };
    if (owns(id)) return { ok: false, code: 'owned', why: 'You already own this.' };
    if (!Number.isInteger(it.price) || it.price <= 0) return { ok: false, code: 'noprice', why: 'Price not set yet — coming soon.' };
    if (D.bal < it.price) return { ok: false, code: 'poor', why: 'Not enough School Coins (need ' + format(it.price - D.bal) + ' more).' };
    return { ok: true, item: it };
  }
  function buy(id) {
    if (buying) return { ok: false, code: 'busy', why: 'Purchase already in progress.' }; // double-click guard
    buying = true;
    try {
      sync(); // another tab may have bought/spent since: always decide on the latest save
      const c = checkBuy(id); if (!c.ok) return c;
      const it = c.item, claim = 'buy:' + id;
      if (D.claims.includes(claim)) return { ok: false, code: 'owned', why: 'You already own this.' };
      D.bal -= it.price; D.spent += it.price;
      if (D.bal < 0) { D.bal += it.price; D.spent -= it.price; return { ok: false, code: 'poor', why: 'Not enough School Coins.' }; }
      D.inv[it.cat][id] = Date.now();
      record(claim, { id: claim, type: 'buy', amt: -it.price, t: Date.now(), info: it.cat });
      save(); emit();
      return { ok: true, balance: D.bal, item: it };
    } finally { buying = false; }
  }
  // equip/unequip: skins (one per character), emotes (any owned ones), victory animation (one or none)
  function equip(id, on = true) {
    sync();
    const it = CATALOG[id]; if (!it) return { ok: false, why: 'Unknown item.' };
    if (on && !owns(id)) return { ok: false, why: 'Buy it first.' };
    const E = D.equip;
    if (it.cat === 'skins') { if (on) E.skins[it.char] = id; else if (E.skins[it.char] === id) delete E.skins[it.char]; }
    else if (it.cat === 'emotes') { E.emotes = E.emotes.filter(x => x !== id); if (on) E.emotes.push(id); }
    else if (it.cat === 'victory') { if (on) E.victory = id; else if (E.victory === id) E.victory = null; }
    save(); emit();
    return { ok: true };
  }
  const isEquipped = id => { if (!D) load(); const it = CATALOG[id]; if (!it) return false; const E = D.equip;
    return it.cat === 'skins' ? E.skins[it.char] === id : it.cat === 'emotes' ? E.emotes.includes(id) : E.victory === id; };
  // only owned items ever count as equipped (protects against an edited save)
  const equippedSkin = charId => { if (!D) load(); const id = D.equip.skins[charId]; return id && owns(id) && CATALOG[id].char === charId ? id : null; };
  const equippedEmotes = () => { if (!D) load(); return D.equip.emotes.filter(owns); };
  const equippedVictory = () => { if (!D) load(); return D.equip.victory && owns(D.equip.victory) ? D.equip.victory : null; };

  // ---------------- UI ----------------
  const ICON = '<svg class="scicon" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#a87d00"/><circle cx="16" cy="15" r="14" fill="#ffd23f"/><circle cx="16" cy="15" r="10.5" fill="none" stroke="#e0a800" stroke-width="2"/>' +
    '<path d="M9 12.2 16 9l7 3.2-7 3.2z" fill="#1a1030"/><path d="M11.4 13.6v3.4c0 1.3 2.1 2.4 4.6 2.4s4.6-1.1 4.6-2.4v-3.4L16 15.8z" fill="#1a1030"/><path d="M22.4 12.6v4.2" stroke="#1a1030" stroke-width="1.3"/><circle cx="22.4" cy="17.4" r="1" fill="#1a1030"/></svg>';
  function render() {
    const b = balance(), txt = b.toLocaleString('en-US');
    document.querySelectorAll('.scbal').forEach(el => { if (el.textContent !== txt) el.textContent = txt; });
    document.querySelectorAll('.scpill').forEach(el => el.setAttribute('aria-label', 'School Coins: ' + txt));
  }
  function renderResult() {
    const el = document.getElementById('resCoins'); if (!el) return;
    const m = cur, r = m && m.reward;
    if (!r || (!r.amount && !r.why)) { el.style.display = 'none'; return; }
    el.style.display = '';
    el.innerHTML = r.amount ? ICON + '<b>+' + r.amount.toLocaleString('en-US') + ' SC</b><span>' + (REWARDS[r.type] ? REWARDS[r.type].label : '') + (r.why ? ' · ' + r.why : '') + '</span>'
      : ICON + '<span>' + r.why + '</span>';
    el.classList.toggle('none', !r.amount);
    if (r.amount) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  }
  function init() {
    load();
    document.querySelectorAll('.scpill').forEach(el => { if (!el.querySelector('.scicon')) el.insertAdjacentHTML('afterbegin', ICON); });
    render();
    subs.push(render);
    // another tab changed the balance: refresh the display (no polling)
    window.addEventListener('storage', e => { if (e.key === KEY) { sync(); render(); } });
  }

  return { setCatalog: c => { CATALOG = c; }, owns, checkBuy, buy, equip, isEquipped, equippedSkin, equippedEmotes, equippedVictory,
    REWARDS, BOSS_REWARD, RULES, load, save, balance, format, add, spend, grant, validate, isClaimed, onChange: f => subs.push(f),
    beginMatch, onMatchEnd, newMatchId, current: () => cur, playerId: () => (D || load()).pid, data: () => (D || load()), init, render, renderResult, ICON };
})();

// ---------------- hooks into the existing game (no game logic changed) ----------------
(() => {
  // every match start → a fresh Match ID; remember the timer so we know how long the fight lasted
  const start = G.start.bind(G);
  G.start = function (cfg) { start(cfg); Coins.beginMatch(cfg); const m = Coins.current(); if (m) m.startTimer = this.timer; };
  // offline + online host: the match is decided here (quitting before this never pays)
  const end = G.endMatch.bind(G);
  G.endMatch = function (winTeam, how) { end(winTeam, how); if (!this.netGuest) { Coins.onMatchEnd(this); Coins.renderResult(); } };
  // online guest: the result arrives in a snapshot (many times) — the Match ID makes it pay once
  const snap = Net.applySnapshot.bind(Net);
  Net.applySnapshot = function (s) { snap(s); if (G.netGuest && G.result && G.coinMatch && !G.coinMatch.done) { Coins.onMatchEnd(G); Coins.renderResult(); } };
  // the result screen shows what this match paid
  const show = UI.showResult.bind(UI);
  UI.showResult = function (g) { show(g); Coins.renderResult(); };
  // online: the host makes one Match ID for everyone and players carry their coin ID (anti-farming per opponent)
  const mc = Net.matchConfig.bind(Net);
  Net.matchConfig = function () { const c = mc(); c.mid = Coins.newMatchId(); c.slots.forEach((s, i) => { const L = this.lobby.slots[i]; if (s.kind === 'host') s.cid = Coins.playerId(); else if (L && L.cid) s.cid = L.cid; }); return c; };
  const hello = Net.sayHello.bind(Net);
  Net.sayHello = function () { if (this.main) this.main.send({ t: 'hello', v: NET_VERSION, pid: this.pid, char: this.myChar, cid: Coins.playerId(), cos: typeof Cosmetics !== 'undefined' ? Cosmetics.netCos() : undefined }); else hello(); };
  const onMain = Net.hostOnMain.bind(Net);
  Net.hostOnMain = function (m) { onMain(m); if (m && m.t === 'hello' && m.cid && this.lobby) { const s = this.lobby.slots.find(s => s.pid === m.pid); if (s && typeof m.cid === 'string' && m.cid.length < 40) s.cid = m.cid; } };
  window.addEventListener('load', () => Coins.init());
})();
