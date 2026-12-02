// ===== UI: menus, character select with live previews, touch controls, pause, results =====
const SHORT = {
  minipi: ['Robots', 'Stomp', 'Arm Crush'], omelette: ['Omelette', 'Tornado', 'Butt Slam'],
  conductor: ['Circle', 'Stab', 'Piano'], tuff: ['Heavy', 'Neck Kick', 'Palm'], kung: ['Ground & Pound', 'Side Kick', 'Rapid'],
  gramps: ['Exams', 'Sweaty Hand', 'Fart Bomb'], smiley: ['Volley', 'Push', 'Roll'], duck: ['Ducks', 'Backpack', 'Claude'],
  footballer: ['Auto Shot', 'Backheel', 'Fire Shot'],
  yangzi: ['Thrust', 'Hat', 'Salute!'], mamypoko: ['Headbutt', 'Cotton', 'Transform'], love: ['Ping Pong', 'Spin Kick', 'Top'],
  chef: ['Kha Mu', 'Cheese', 'Boiling'], yapper: ['Laugh', 'Clap', 'Talk'],
  comvech: ['Hello World', 'Cats', 'Platform'], barley: ['Book', 'Stare', 'Globe'], villailak: ['-1 ค่ะ', 'Sticker', '45° Kick'],
  pinkie: ['Lost&Found', 'Spin Slam', 'Minus'], buddha: ['Lotus', 'Aura', 'Bell']
};
const TB_KEYS = ['s1', 's2', 's3', 'dodge', 'punch'];
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const UI = {
  st: { mode: '1v1', diff: 'normal', pdiff: 'dummy', local2p: false, steps: [], step: 0, picks: [], cur: 'minipi', main: 'minipi', touch: 'auto', arena: 'classroom' },
  arenaNext: 'mode',
  screen: 'main',
  init() {
    try { const s = JSON.parse(localStorage.getItem('cb_ui') || '{}'); Object.assign(this.st, { main: s.main || 'minipi', diff: s.diff || 'normal', touch: s.touch || 'auto', arena: ARENAS[s.arena] ? s.arena : 'classroom' }); } catch (e) {}
    const isTouch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
    if (isTouch && !matchMedia('(pointer: fine)').matches) $('#lp2wrap').style.display = 'none';
    document.addEventListener('pointerdown', () => SFX.init(), { passive: true });
    $$('[data-go]').forEach(b => b.addEventListener('click', () => { SFX.init(); SFX.play('ui'); this.go(b.dataset.go); }));
    $$('.mode').forEach(b => b.addEventListener('click', () => { $$('.mode').forEach(x => x.classList.toggle('sel', x === b)); this.st.mode = b.dataset.mode; SFX.play('ui'); }));
    this.seg('#diffSeg', 'd', v => this.st.diff = v, this.st.diff);
    this.seg('#pdiffSeg', 'd', v => this.st.pdiff = v, this.st.pdiff);
    this.seg('#touchSeg', 't', v => { this.st.touch = v; this.save(); }, this.st.touch);
    $('#modeNext').addEventListener('click', () => { SFX.play('select'); this.st.local2p = $('#local2p').checked; this.openSelect(this.st.mode); });
    $('#selOk').addEventListener('click', () => this.pick(this.st.cur));
    $('#selBack').addEventListener('click', () => {
      SFX.play('ui');
      if (this.st.step > 0) { this.st.step--; this.st.picks.pop(); this.renderStep(); }
      else this.go(this.st.mode === 'browse' ? 'main' : this.st.mode === 'practice' ? 'arena' : 'mode');
    });
    // settings
    const bindChk = (id, key) => { const el = $(id); el.checked = Settings[key]; el.addEventListener('change', () => { Settings[key] = el.checked; Settings.save(); }); };
    bindChk('#setSound', 'sound'); bindChk('#setShake', 'shake'); bindChk('#setDmg', 'damageNumbers'); bindChk('#setHit', 'hitboxes');
    $('#setVol').value = Settings.volume; $('#setVol').addEventListener('input', e => { Settings.volume = +e.target.value; Settings.save(); });
    // pause & results
    $('#pauseBtn').addEventListener('click', () => this.pause(true));
    $('#resume').addEventListener('click', () => this.pause(false));
    $('#restart').addEventListener('click', () => { this.pause(false); G.start(G.config); });
    $('#quit').addEventListener('click', () => { if (Net.active) { Net.leave(); } this.toMenu(); });
    $('#pauseHelp').addEventListener('click', () => { this.helpFromPause = true; this.go('howto'); });
    $('#rematch').addEventListener('click', () => {
      SFX.play('select');
      if (Net.active) { if (Net.role === 'host') this.netHostToLobby(); return; }
      G.start(G.config);
    });
    $('#rechoose').addEventListener('click', () => { G.phase = 'menu'; $('#hud').classList.remove('on'); this.openSelect(G.config.mode); });
    $('#resMenu').addEventListener('click', () => { if (Net.active) Net.leave(); this.toMenu(); });
    window.addEventListener('keydown', e => {
      if ((e.code === 'Escape' || e.code === 'KeyP') && (G.phase === 'fight' || G.phase === 'intro')) this.pause(!G.paused);
      else if (e.code === 'Enter' && this.screen === 'select') $('#selOk').click();
      else if (this.screen === 'select' && (e.code === 'ArrowRight' || e.code === 'ArrowLeft')) {
        const N = CHAR_ORDER.length, i = CHAR_ORDER.indexOf(this.st.cur), n = (i + (e.code === 'ArrowRight' ? 1 : N - 1)) % N; this.focusChar(CHAR_ORDER[n]);
      }
    });
    this.rotEl = $('#rotate');
    const pc = $('#setPerf'); pc.checked = !!Settings.perf; pc.addEventListener('change', () => Perf.toggle(pc.checked));
    $('#arenaBack').addEventListener('click', () => { SFX.play('ui'); this.show('main'); });
    $('#arenaNext').addEventListener('click', () => { SFX.play('select'); if (this.arenaNext === 'practice') this.openSelect('practice'); else this.show('mode'); });
    this.initOnline();
    this.buildRoster();
    this.buildTouch();
    window.addEventListener('resize', () => this.layoutTouch());
  },
  save() { try { localStorage.setItem('cb_ui', JSON.stringify({ main: this.st.main, diff: this.st.diff, touch: this.st.touch, arena: this.st.arena })); } catch (e) {} },
  seg(sel, key, fn, init) {
    const btns = $$(sel + ' button');
    btns.forEach(b => { b.classList.toggle('sel', b.dataset[key] === init); b.addEventListener('click', () => { btns.forEach(x => x.classList.toggle('sel', x === b)); fn(b.dataset[key]); SFX.play('ui'); }); });
  },
  go(name) {
    if (name === 'roster') return this.openSelect('browse');
    if (name === 'arena-play') { this.arenaNext = 'mode'; return this.openArena(); }
    if (name === 'practice') { this.arenaNext = 'practice'; return this.openArena(); }
    if (name === 'arena') return this.openArena();
    if (name === 'online') return this.openOnline();
    if (name === 'boss') { this.st.local2p = false; this.st.boss = this.st.boss || 'yapper'; return this.openSelect('boss'); }
    if (name === 'bosses') return this.openBosses();
    if (name === 'main' && this.helpFromPause) { this.helpFromPause = false; return this.show('pause'); }
    this.show(name);
  },
  show(name) {
    this.screen = name;
    $$('.screen').forEach(s => s.classList.toggle('on', s.id === 'scr-' + name));
  },
  toMenu() { G.paused = false; G.phase = 'menu'; G.fighters = []; G.entities = []; G.bots = []; G.enemyCache = null; FX.clear(); $('#hud').classList.remove('on'); this.rotEl.style.display = 'none'; this._rot = false; this.show('main'); },
  pause(on) {
    if (on && !(G.phase === 'fight' || G.phase === 'intro')) return;
    if (Net.active) { // online: the match keeps running for everyone; this is just a menu
      $('#resume').textContent = 'Back to match'; $('#restart').style.display = 'none'; $('#quit').textContent = 'Leave match';
      if (on) this.show('pause'); else this.show('none');
      return;
    }
    $('#resume').textContent = 'Resume'; $('#restart').style.display = ''; $('#quit').textContent = 'Quit to menu';
    G.paused = on; Input.p1.reset(); Input.p2.reset();
    if (on) this.show('pause'); else { this.show('none'); G.last = performance.now(); }
  },

  // ---------------- online ----------------
  initOnline() {
    Net.onStatus = (msg, kind) => { for (const id of ['#netStatus', '#lobStatus']) { const el = $(id); el.textContent = msg; el.className = 'netstatus ' + (kind || ''); } };
    Net.onLobby = () => this.renderLobby();
    $('#netCreate').addEventListener('click', () => { SFX.init(); SFX.play('select'); Net.createRoom('1v1', this.st.arena, this.st.main); this.show('lobby'); this.renderLobby(); });
    const join = () => { SFX.init(); SFX.play('ui'); Net.joinRoom($('#netCode').value, this.st.main); };
    $('#netJoin').addEventListener('click', join);
    $('#netCode').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') join(); });
    $('#netCode').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); });
    $('#lobLeave').addEventListener('click', () => { SFX.play('ui'); Net.leave(); this.show('online'); });
    $('#lobStart').addEventListener('click', () => { SFX.play('select'); Net.startMatch(); });
    $$('#lobMode button').forEach(b => b.addEventListener('click', () => { SFX.play('ui'); Net.setMode(b.dataset.m); }));
    const A = $('#lobArena');
    for (const id of ARENA_ORDER) { const b = document.createElement('button'); b.dataset.a = id; b.textContent = ARENAS[id].name.replace('School ', ''); b.addEventListener('click', () => { SFX.play('ui'); this.st.arena = id; this.save(); Net.setArena(id); }); A.appendChild(b); }
    const P = $('#lobPick');
    for (const id of CHAR_ORDER) {
      const b = document.createElement('button'); b.dataset.c = id; b.innerHTML = '<canvas width="96" height="96"></canvas><span></span>';
      b.querySelector('span').textContent = CHARS[id].name; this.drawPortrait(b.querySelector('canvas'), id, 96);
      b.addEventListener('click', () => { SFX.play('ui'); this.st.main = id; this.save(); Net.pickChar(id); this.renderLobby(); });
      P.appendChild(b);
    }
  },
  openOnline() {
    this.refreshLocks();
    if (Net.active && Net.lobby) { this.show('lobby'); this.renderLobby(); return; }
    Net.onStatus(Net.status || '', '');
    this.show('online');
  },
  renderLobby() {
    const L = Net.lobby;
    if (!Net.active) { if (this.screen === 'lobby') this.show('online'); return; }
    if (Net.role === 'guest' && !L) return; // still searching for the room
    if (this.screen === 'online') this.show('lobby');
    if (!L) return;
    $('#lobCode').textContent = Net.room;
    const host = Net.role === 'host';
    $('#lobHostOpts').style.display = host ? 'flex' : 'none';
    $$('#lobMode button').forEach(b => b.classList.toggle('sel', b.dataset.m === L.mode));
    $$('#lobArena button').forEach(b => b.classList.toggle('sel', b.dataset.a === L.arena));
    $('#lobMeta').textContent = (L.mode === '2v2' ? '2 VS 2' : '1 VS 1') + ' · ' + ARENAS[L.arena].name;
    const S = $('#lobSlots'); S.innerHTML = '';
    let pn = 1;
    L.slots.forEach((sl, i) => {
      const team = L.mode === '2v2' ? (i < 2 ? 0 : 1) : i;
      const human = sl.kind === 'host' || sl.kind === 'guest';
      const row = document.createElement('div'); row.className = 'slot' + (team ? ' t1' : '') + (human ? '' : ' open');
      row.innerHTML = '<canvas width="112" height="112"></canvas><div><b></b><span></span></div>';
      this.drawPortrait(row.querySelector('canvas'), sl.char, 112);
      const who = human ? 'P' + (pn++) + (sl.kind === 'host' ? ' · host' : '') : (L.started ? 'CPU' : 'Open — a bot fills this slot');
      row.querySelector('b').textContent = human ? CHARS[sl.char].name : 'Waiting for player…';
      row.querySelector('span').textContent = who + ' · ' + (team ? 'Red team' : 'Blue team');
      if (sl.pid === Net.pid) { const y = document.createElement('i'); y.className = 'you'; y.textContent = 'YOU'; row.querySelector('b').appendChild(y); }
      S.appendChild(row);
    });
    const mine = L.slots.find(sl => sl.pid === Net.pid);
    $$('#lobPick button').forEach(b => b.classList.toggle('sel', mine && b.dataset.c === mine.char));
    const st = $('#lobStart');
    st.style.display = host ? '' : 'none';
    st.disabled = Net.humans() < 2;
    st.textContent = Net.humans() < 2 ? 'Waiting for a friend…' : 'Start match';
    if (!host) Net.onStatus(L.started ? 'Match in progress…' : 'Waiting for the host to start…', 'ok');
    else if (Net.humans() < 2) Net.onStatus('Share the code ' + Net.room + ' with a friend. They tap Online → Join.', 'ok');
    else Net.onStatus(Net.humans() + ' players in the room. Empty slots are played by bots.', 'ok');
  },
  netHostToLobby() {
    Net.lobby.started = false; Net.recording = false;
    G.phase = 'menu'; G.fighters = []; G.entities = []; G.bots = []; FX.clear();
    $('#hud').classList.remove('on');
    Net.broadcastLobby();
    this.show('lobby'); this.renderLobby();
  },
  netBackToLobby() { // guest: the host returned everyone to the lobby
    G.phase = 'menu'; G.netGuest = false; G.fighters = []; G.entities = []; FX.clear();
    $('#hud').classList.remove('on'); this.show('lobby'); this.renderLobby();
  },
  netLost(msg) {
    G.phase = 'menu'; G.netGuest = false; G.paused = false; G.fighters = []; G.entities = []; G.bots = []; FX.clear();
    $('#hud').classList.remove('on');
    this.show('online'); Net.onStatus(msg, 'err');
  },

  // ---------------- arena select ----------------
  openArena() {
    const L = $('#arenaList');
    if (!L.children.length) {
      for (const id of ARENA_ORDER) {
        const d = ARENAS[id], b = document.createElement('button');
        b.className = 'ar'; b.dataset.id = id;
        b.innerHTML = '<canvas width="384" height="216"></canvas><div><b></b><i></i><p></p></div>';
        b.querySelector('b').textContent = d.name; b.querySelector('i').textContent = d.thai; b.querySelector('p').textContent = d.desc;
        b.addEventListener('click', () => { if (this.st.arena === id) { $('#arenaNext').click(); return; } SFX.play('ui'); this.pickArena(id); });
        L.appendChild(b);
      }
      // thumbnails are painted lazily, one per frame, so opening the screen never stalls
      ARENA_ORDER.forEach((id, i) => setTimeout(() => {
        const cv = L.querySelector(`[data-id="${id}"] canvas`); cv.getContext('2d').drawImage(Arena.thumb(id, 384, 216), 0, 0);
      }, 30 + i * 60));
    }
    this.pickArena(this.st.arena, true);
    this.show('arena');
  },
  pickArena(id, quiet) {
    this.st.arena = id; this.save();
    $$('.ar').forEach(b => b.classList.toggle('sel', b.dataset.id === id));
    if (G.phase === 'menu') Arena.load(id); // menu background shows the chosen arena
  },

  // ---------------- character select ----------------
  // One dynamic grid built from CHAR_ORDER every time: every character in its existing order, then RANDOM appended
  // as the very last card. Nothing is positioned by hand — adding/removing characters moves RANDOM automatically,
  // and the grid wraps into as many rows as it needs.
  buildRoster() {
    const r = $('#roster'); r.innerHTML = '';
    const grid = document.createElement('div'); grid.className = 'rgrid';
    for (const id of CHAR_ORDER) {
      const ch = CHARS[id]; if (!ch) continue;
      const b = document.createElement('button'); b.className = 'pc' + (ch.name.length > 12 ? ' longname' : ''); b.dataset.id = id;
      b.innerHTML = `<canvas width="160" height="160"></canvas><span></span><em></em><i class="badge"></i>`;
      b.querySelector('span').textContent = ch.name; b.querySelector('em').textContent = ch.role;
      b.setAttribute('aria-label', ch.name + ', ' + ch.role);
      this.drawPortrait(b.querySelector('canvas'), id, 160);
      if (ch.locked) { const lk = document.createElement('div'); lk.className = 'lock'; lk.innerHTML = '<b>🔒</b><small></small>'; lk.querySelector('small').textContent = ch.unlockText || 'Defeat The Yapper Boss to unlock'; b.appendChild(lk); }
      b.addEventListener('click', () => { SFX.play('ui'); this.cancelShuffle(); $('#randRes').textContent = ''; if (this.st.cur === id) this.pick(id); else this.focusChar(id); });
      grid.appendChild(b);
    }
    const b = document.createElement('button'); b.className = 'pc rand'; b.id = 'randCard';
    b.innerHTML = `<div class="q">?</div><span>RANDOM</span><em></em>`;
    b.setAttribute('aria-label', 'Random character');
    b.addEventListener('click', () => this.randomPick());
    grid.appendChild(b); // always the final slot
    r.appendChild(grid);
    this.prev = { f: null, t: 0, seq: [], i: 0 };
    this.refreshLocks();
  },
  // lock overlay + Random's count follow the saved unlocks (called whenever the select screen opens)
  refreshLocks() {
    $$('.pc[data-id]').forEach(b => b.classList.toggle('locked', !Unlocks.has(b.dataset.id)));
    const em = $('#randCard em'); if (em) em.textContent = 'Any of the ' + Unlocks.playable().length;
    $$('#lobPick button[data-c]').forEach(b => { const l = !Unlocks.has(b.dataset.c); b.disabled = l; b.classList.toggle('locked', l); });
  },
  // RANDOM: every unlocked character has exactly the same 1/N chance (locked ones are never picked). A short shuffle, then the result is shown
  // and focused so the player can see who they got before confirming with Select.
  // the eligible pool is rebuilt on every roll: all unlocked characters, each with exactly the same chance
  randomChoice() { const pool = Unlocks.playable(); return pool[Math.floor(Math.random() * pool.length)]; },
  randomPick() {
    if (this.shuf) return;
    SFX.play('ui');
    const result = this.randomChoice();
    const cards = $$('.pc[data-id]:not(.locked)'); let n = 0;
    $('#randRes').textContent = 'Rolling…'; $('#randCard').classList.add('sel');
    this.shuf = setInterval(() => {
      cards.forEach(c => c.classList.remove('shuffle'));
      if (++n < 12) { cards[(n * 3) % cards.length].classList.add('shuffle'); SFX.play('ui'); return; }
      this.cancelShuffle();
      this.focusChar(result); $('#randCard').classList.add('sel');
      $('#randRes').textContent = '🎲 Random picked: ' + CHARS[result].name + ' — press ' + $('#selOk').textContent + ' to confirm';
      SFX.play('select');
    }, 65);
  },
  cancelShuffle() { if (this.shuf) { clearInterval(this.shuf); this.shuf = null; } $$('.pc').forEach(c => c.classList.remove('shuffle')); const rc = $('#randCard'); if (rc) rc.classList.remove('sel'); },
  drawPortrait(cv, id, size, team) {
    const g = cv.getContext('2d'), ch = CHARS[id];
    g.clearRect(0, 0, size, size);
    const grd = g.createLinearGradient(0, 0, 0, size); grd.addColorStop(0, ch.color); grd.addColorStop(1, '#2a1d4e');
    g.fillStyle = grd; g.beginPath(); g.arc(size / 2, size / 2, size * 0.47, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(size / 2, size / 2, size * 0.47, 0, 7); g.clip();
    // shoulders in school shirt
    g.fillStyle = ch.shirt || UNIFORM.shirt; g.strokeStyle = INK; g.lineWidth = size * 0.02;
    g.beginPath(); g.ellipse(size / 2, size * 1.02, size * 0.36, size * 0.28, 0, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = UNIFORM.tag; g.lineWidth = size * 0.015; g.beginPath(); g.moveTo(size * 0.56, size * 0.9); g.lineTo(size * 0.68, size * 0.89); g.stroke();
    g.translate(size / 2, size * 0.52); drawHead(g, id, size * 0.27, 'normal');
    g.restore();
  },
  // UPDATE 09: Boss Battle — the six bosses in order, with lock state, difficulty and a Fight button
  openBosses() {
    const L = $('#bossList'); L.innerHTML = '';
    BOSSES.forEach((B, i) => {
      const open = BossProgress.unlocked(i), done = BossProgress.defeated(B.id), ch = CHARS[B.id];
      const c = document.createElement('div'); c.className = 'bcard' + (open ? '' : ' locked') + (done ? ' done' : '');
      c.innerHTML = `<div class="bpic"><canvas width="120" height="120"></canvas>${open ? '' : '<b class="blk">🔒</b>'}</div><div class="binfo"><div class="bn"></div><h3></h3><div class="stars"></div><p></p><div class="st"></div></div>`;
      this.drawPortrait(c.querySelector('canvas'), B.id, 120);
      c.querySelector('.bn').textContent = 'BOSS ' + B.n;
      c.querySelector('h3').textContent = ch.name;
      c.querySelector('.stars').textContent = '★'.repeat(B.stars) + '☆'.repeat(6 - B.stars);
      c.querySelector('.stars').setAttribute('aria-label', 'Difficulty ' + B.stars + ' of 6');
      c.querySelector('p').textContent = B.desc;
      c.querySelector('.st').textContent = done ? '✓ Defeated — playable' : open ? 'Unlocked — not defeated yet' : `Locked — defeat Boss ${B.n - 1} first`;
      const btn = document.createElement('button'); btn.className = 'btn ' + (open ? 'boss' : 'ghost'); btn.textContent = open ? 'Fight Boss' : '🔒 Locked'; btn.disabled = !open;
      btn.addEventListener('click', () => { SFX.play('select'); this.st.boss = B.id; this.st.local2p = false; this.openSelect('boss'); });
      c.querySelector('.binfo').appendChild(btn);
      L.appendChild(c);
    });
    this.show('bosses');
  },
  openSelect(mode) {
    this.st.mode = mode; this.st.step = 0; this.st.picks = [];
    const S = {
      '1v1': [{ t: 'Choose YOUR fighter', team: 0 }, { t: 'Choose your opponent', team: 1 }],
      '2v2': [{ t: 'Choose YOUR fighter', team: 0 }, { t: 'Choose your teammate', team: 0 }, { t: 'Choose opponent 1', team: 1 }, { t: 'Choose opponent 2', team: 1 }],
      practice: [{ t: 'Practice — choose YOUR fighter', team: 0 }, { t: 'Choose the practice target', team: 1 }],
      boss: [{ t: `Boss ${bossDef(this.st.boss).n}: ${CHARS[bossDef(this.st.boss).id].name} — choose YOUR fighter`, team: 0 }],
      browse: [{ t: 'Character Selection', team: 0 }]
    };
    this.st.steps = S[mode]; this.refreshLocks();
    if (!Unlocks.has(this.st.main)) this.st.main = 'minipi';
    if (this.st.local2p && mode !== 'practice') { if (mode === '1v1') S[mode][1].t = 'Player 2 — choose your fighter'; else S[mode][2].t = 'Player 2 — choose your fighter'; }
    $('#practiceOpts').style.display = mode === 'practice' ? 'flex' : 'none';
    this.show('select');
    this.renderStep();
  },
  renderStep() {
    const s = this.st.steps[this.st.step];
    $('#selStep').innerHTML = `<span class="dot" style="background:${TEAM_COLORS[s.team]}"></span>`;
    $('#selStep').appendChild(document.createTextNode(s.t + (this.st.steps.length > 1 ? `  (${this.st.step + 1}/${this.st.steps.length})` : '')));
    this.cancelShuffle(); $('#randRes').textContent = '';
    const last = this.st.step === this.st.steps.length - 1;
    $('#selOk').textContent = this.st.mode === 'browse' ? 'Set as my main' : last ? 'FIGHT!' : 'Select';
    $$('.pc[data-id]').forEach(b => {
      const i = this.st.picks.indexOf(b.dataset.id), badge = b.querySelector('.badge');
      const owners = this.st.picks.map((p, k) => p === b.dataset.id ? k : -1).filter(k => k >= 0);
      badge.textContent = owners.map(k => k === 0 ? 'YOU' : this.st.steps[k].team === 0 ? 'ALLY' : 'CPU').join(' ');
      badge.style.background = owners.length ? TEAM_COLORS[this.st.steps[owners[0]].team] : 'transparent';
    });
    this.focusChar(this.st.step === 0 ? this.st.main : this.st.cur);
  },
  focusChar(id) {
    this.st.cur = id;
    $$('.pc').forEach(b => b.classList.toggle('sel', b.dataset.id === id));
    const ch = CHARS[id];
    const st = ch.stats, bars = Object.keys(st).map(k => `<span>${k[0].toUpperCase() + k.slice(1)}</span><div class="bar"><i style="width:${st[k] * 20}%;background:${ch.color}"></i></div>`).join('');
    const p = ch.punch;
    const sk = [
      `<div class="sk"><b>Punch</b><em>${p.length}-hit string</em><br>${p.map(x => x.hits[0].dmg).join(' / ')} damage. Air version when jumping.</div>`,
      ...['s1', 's2', 's3'].map((k, i) => { const m = ch.moves[k]; return `<div class="sk"><b>Skill ${i + 1}: ${m.name}</b><em>${m.cd}s</em><br>${m.desc}</div>`; })
    ].join('');
    $('#charInfo').innerHTML = `<h2></h2><div class="role"></div><p style="margin:6px 0" class="blurb"></p><div class="stats">${bars}</div><div class="skills">${sk}<div class="sk combo"><b>Combo routes</b><br>${ch.combos.map(c => '• ' + c).join('<br>')}</div></div>`;
    $('#charInfo h2').textContent = ch.name; $('#charInfo .role').textContent = ch.role; $('#charInfo .blurb').textContent = ch.blurb;
    this.setupPreview(id);
  },
  pick(id) {
    if (this.shuf) return; // wait for RANDOM to land
    this.cancelShuffle(); $('#randRes').textContent = '';
    SFX.play('select');
    if (!Unlocks.has(id)) { SFX.play('ui'); $('#randRes').textContent = '🔒 ' + CHARS[id].name + ' is locked. ' + (CHARS[id].unlockText || 'Defeat The Yapper Boss to unlock') + '.'; return; }
    if (this.st.mode === 'browse') { this.st.main = id; this.save(); this.show('main'); return; }
    this.st.picks.push(id);
    if (this.st.step === 0) { this.st.main = id; this.save(); }
    if (this.st.step < this.st.steps.length - 1) {
      this.st.step++;
      const rest = Unlocks.playable().filter(c => !this.st.picks.includes(c));
      this.st.cur = rest.length ? rest[randi(0, rest.length - 1)] : id;
      this.renderStep(); return;
    }
    const P = this.st.picks, m = this.st.mode;
    if (m === 'boss') { const B = bossDef(this.st.boss); G.start({ mode: 'boss', boss: B.id, p1: P[0], arena: B.arena, difficulty: 'hard', local2p: false }); return; }
    const cfg = m === '2v2' ? { mode: '2v2', p1: P[0], ally: P[1], opp: [P[2], P[3]] }
      : { mode: m, p1: P[0], p2: P[1] };
    cfg.difficulty = m === 'practice' ? this.st.pdiff : this.st.diff;
    cfg.local2p = m !== 'practice' && this.st.local2p;
    cfg.arena = this.st.arena;
    G.start(cfg);
  },
  setupPreview(id) {
    const f = new Fighter(id, 0, new Controller(), { x: 0 });
    const ch = CHARS[id], seq = [['idle', 50, 'Idle'], ['walk', 45, 'Walk'], ['run', 35, 'Run']];
    ch.punch.forEach((m, i) => seq.push(['atk', m.total, 'Punch ' + (i + 1), m, 'punch', i]));
    ['s1', 's2', 's3'].forEach(k => seq.push(['atk', Math.min(110, ch.moves[k].total || 60), ch.moves[k].name, ch.moves[k], k]));
    seq.push(['jump', 22, 'Jump'], ['fall', 18, 'Fall'], ['land', 10, 'Land'], ['block', 30, 'Block'], ['hitstun', 24, 'Hit reaction'], ['stunned', 50, 'Stunned'], ['victory', 80, 'Victory'], ['defeat', 50, 'Defeat']);
    this.prev = { f, seq, i: 0, t: 0 };
    this.applyPrev();
  },
  applyPrev() {
    const p = this.prev, s = p.seq[p.i], f = p.f;
    f.atk = null; f.state = s[0] === 'atk' ? 'attack' : s[0]; f.st = 0; f.vx = s[0] === 'walk' ? 4 : s[0] === 'run' ? 8 : 0; f.vy = s[0] === 'jump' ? -5 : 2;
    if (s[0] === 'atk') f.atk = { key: s[4], m: s[3], t: 0, data: {}, step: s[5] || 0, hit: new Map() };
    $('#prevLabel').textContent = s[2];
  },
  previewData(f, t) {
    const a = f.atk, id = f.ch.id, k = a.key;
    if (id === 'minipi' && k === 's2') { a.data.landT = t > 60 ? 60 : 0; f.vy = t < 8 ? 0 : t < 34 ? -5 : 5; }
    if (id === 'minipi' && k === 's3') Object.assign(a.data, t < 16 ? { phase: 'aim', aim: 90, ext: 0 } : t < 32 ? { phase: 'extend', aim: 90, ext: (t - 16) * 15 } : { phase: 'lift', aim: lerp(90, 168, Math.min(1, (t - 32) / 20)), ext: 90, scale: lerp(1, 2.2, Math.min(1, (t - 32) / 20)), grabbed: true });
    if (id === 'omelette' && k === 's3') a.data.phase = t < 10 ? 'crouch' : t < 30 ? 'rise' : t < 60 ? 'drop' : 'land';
    if (id === 'kung' && k === 's1') Object.assign(a.data, t < 30 ? { phase: 'rush' } : { phase: 'pin', pt: t - 30, arm: Math.floor((t - 30) / 14) });
    if (id === 'kung' && k === 's3') Object.assign(a.data, { lastT: t - (t % 5), arm: Math.floor(t / 5) % 2 });
    if (id === 'gramps' && k === 's2') Object.assign(a.data, t < 26 ? { phase: 'rush' } : { phase: 'end', pt: t - 26 });
    if (id === 'smiley' && k === 's1') f.vy = t < 6 ? 0 : t < 22 ? -4 : 4;
    if (id === 'footballer' && k === 's2') Object.assign(a.data, t < 30 ? { phase: 'dash' } : { phase: 'heel', kt: 30 });
    if (id === 'love' && k === 's2') a.data.spin = t >= 6 && t <= 26 ? (t - 6) * 18 : 0;
  },
  drawPreview() {
    const cv = $('#prevCanvas'); if (!cv || this.screen !== 'select' || !this.prev.f) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const p = this.prev, f = p.f, s = p.seq[p.i];
    p.t++; f.st++; FRAME++;
    if (f.atk) { f.atk.t++; this.previewData(f, f.atk.t); }
    f.animate(G);
    const sc = (H * 0.68) / 185, gy = H * 0.9;
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(W / 2, gy, 60 * sc, 10 * sc, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, gy); g.lineTo(W, gy); g.stroke();
    g.save(); g.translate(W / 2, gy); g.scale(sc, sc);
    f.drawAt(g, 0, 0, f.pose, 1, 0);
    g.restore();
    if (p.t >= s[1]) { p.i = (p.i + 1) % p.seq.length; p.t = 0; this.applyPrev(); }
  },

  // Pause sits centred directly under the timer; size/position come from the canvas HUD layout (k = HUD scale)
  placePause(k, L) {
    const el = $('#pauseBtn'), w = Math.max(44, L.pauseW * k), h = Math.max(32, L.pauseH * k);
    el.style.width = w + 'px'; el.style.height = h + 'px';
    el.style.left = (G.W / 2 - w / 2) + 'px'; el.style.top = (L.pauseY * k) + 'px';
    G.pauseBottom = L.pauseY * k + h; // the canvas places the mode label under the real button
  },
  refreshArenaThumbs() {
    for (const id of ARENA_ORDER) {
      const cv = document.querySelector(`#arenaList [data-id="${id}"] canvas`);
      if (cv) { const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(Arena.thumb(id, cv.width, cv.height), 0, 0); }
    }
    if (G._tm) G._tm.clear();
    G._menuDrawnAt = null;
  },
  // ---------------- touch controls ----------------
  buildTouch() {
    const T = $('#touch');
    this.tbtn = {};
    const defs = [['punch', 'PUNCH'], ['jump', 'JUMP'], ['dodge', 'DODGE'], ['block', 'BLOCK'], ['s1', 'S1'], ['s2', 'S2'], ['s3', 'S3']];
    for (const [a, l] of defs) {
      const b = document.createElement('div'); b.className = 'tb ' + a; b.innerHTML = (a === 'block' ? '<i class="gv"></i>' : '') + `<div class="cdv"></div><span></span><b class="cdn"></b>`;
      b.querySelector('span').textContent = l; T.appendChild(b); this.tbtn[a] = b; b._cdn = b.querySelector('.cdn');
      const down = e => { e.preventDefault(); SFX.init(); try { b.setPointerCapture(e.pointerId); } catch (x) {} Input.p1.press(a); b.classList.add('down'); };
      const up = e => { e.preventDefault(); Input.p1.release(a); b.classList.remove('down'); };
      b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
      b.addEventListener('contextmenu', e => e.preventDefault());
    }
    // floating joystick
    const zone = $('#stickZone'), stick = $('#stick'), knob = stick.querySelector('i');
    let pid = null, ox = 0, oy = 0;
    const R = () => stick.offsetWidth * 0.5 || 60;
    const move = e => {
      const r = R(); let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy);
      if (d > r) { dx = dx / d * r; dy = dy / d * r; }
      knob.style.transform = `translate(${dx}px,${dy}px)`;
      const c = Input.p1, nx = dx / r;
      c.mx = Math.abs(nx) < 0.2 ? 0 : clamp(nx * 1.25, -1, 1);
      c.run = Math.abs(nx) > 0.72;
      c.down = dy / r > 0.5 && Math.abs(nx) < 0.6;
    };
    zone.addEventListener('pointerdown', e => {
      e.preventDefault(); SFX.init(); if (pid !== null) return; pid = e.pointerId; try { zone.setPointerCapture(pid); } catch (x) {}
      ox = e.clientX; oy = e.clientY; stick.style.left = ox + 'px'; stick.style.top = oy + 'px'; stick.style.display = 'block'; $('#stickHint').style.display = 'none'; move(e);
    });
    zone.addEventListener('pointermove', e => { if (e.pointerId === pid) move(e); });
    const end = e => { if (e.pointerId !== pid) return; pid = null; stick.style.display = 'none'; knob.style.transform = ''; Input.p1.mx = 0; Input.p1.run = false; Input.p1.down = false; };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    this.layoutTouch();
  },
  layoutTouch() {
    const B = parseFloat(getComputedStyle($('.tb')).width) || 64;
    const sa = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sar')) || 0;
    const W = window.innerWidth, H = window.innerHeight, m = Math.max(10, B * 0.12);
    const L = { punch: [-1.0, -1.0, 1.35], jump: [-2.42, -0.62, 1], dodge: [-3.55, -0.62, 1], block: [-3.72, -1.82, 1], s1: [-2.55, -1.86, 1], s2: [-1.58, -2.56, 1], s3: [-0.48, -2.46, 1] };
    for (const k in L) {
      const [x, y, s] = L[k], el = this.tbtn[k], size = B * s;
      el.style.left = (W - m - sa + x * B - size / 2) + 'px'; el.style.top = (H - m + y * B - size / 2) + 'px';
    }
  },
  onMatchStart(g) {
    this.show('none');
    $('#hud').classList.add('on');
    const pref = this.st.touch;
    g.touch = pref === 'on' || (pref === 'auto' && (matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && !Input.keyboardUsed)));
    $('#touch').classList.toggle('on', g.touch);
    $('#stickHint').style.display = '';
    const id = g.human().ch.id;
    ['s1', 's2', 's3'].forEach((k, i) => { this.tbtn[k].querySelector('span').textContent = SHORT[id][i]; this.tbtn[k].style.borderColor = CHARS[id].color; });
    this.layoutTouch();
  },
  // Runs every animation frame, so it only touches the DOM when a value actually changes.
  frame(g) {
    if (this.screen === 'select') this.drawPreview();
    if (g.phase !== 'menu' && g.touch) {
      const f = g.human();
      if (f) for (const k of TB_KEYS) {
        const el = this.tbtn[k], rem = f.cd[k], max = k === 'dodge' ? Math.max(DODGE.cd, rem) : k === 'punch' ? 16 : f.ch.moves[k].cd * 60;
        const p = rem > 0 ? Math.round(clamp(rem / max * 100, 0, 100)) : 0; // whole-percent steps: ~100 style writes per cooldown, not 600
        if (el._p !== p) {
          el.style.setProperty('--p', p); el._p = p;
          const off = rem > 0; if (el._off !== off) { el.classList.toggle('off', off); el._off = off; }
          const txt = rem > 20 && k !== 'punch' ? String(Math.ceil(rem / 60)) : '';
          if (el._txt !== txt) { el._cdn.textContent = txt; el._txt = txt; }
        }
      }
    }
    if (g.phase !== 'menu' && g.touch) {
      const f = g.human(), el = this.tbtn.block;
      if (f) {
        const gp = Math.round(f.guard / GUARD.max * 100), locked = f.guardLocked;
        if (el._g !== gp) { el.style.setProperty('--g', gp); el._g = gp; }
        if (el._lk !== locked) { el.classList.toggle('locked', locked); el._lk = locked; }
      }
    }
    const show = g.phase !== 'menu' && g.touch && window.innerHeight > window.innerWidth && window.innerWidth < 600;
    if (this._rot !== show) { this.rotEl.style.display = show ? 'flex' : 'none'; this._rot = show; }
  },
  showResult(g) {
    const r = g.result, me = g.human();
    const won = r.winTeam === me.team;
    $('#resTitle').textContent = g.config.local2p ? `${TEAM_NAMES[r.winTeam].toUpperCase()} WINS!` : won ? 'VICTORY!' : 'DEFEAT';
    $('#resTitle').style.color = g.config.local2p ? TEAM_COLORS[r.winTeam] : won ? '#ffd23f' : '#ff6b6b';
    $('#resSub').textContent = (r.how === 'TIME' ? 'Time ran out — most health left wins. ' : 'Knockout! ') + `${TEAM_NAMES[r.winTeam]} team takes the round.`;
    const boss = g.config.mode === 'boss';
    if (boss) {
      const B = bossDef(g.config.boss), nm = CHARS[B.id].name, nx = BOSSES[B.n]; // UPDATE 09: texts for every boss
      $('#resTitle').textContent = r.bossWin ? `BOSS ${B.n} DEFEATED!` : 'DEFEAT';
      $('#resSub').textContent = r.bossWin
        ? (r.unlockNew ? `🔓 ${nm.toUpperCase()} UNLOCKED as a playable character (normal PvP stats) — now on the character select screen and in Random.` + (nx ? ` Boss ${nx.n}: ${CHARS[nx.id].name} is now open in Boss Battle!` : ' You have beaten every boss!') : `${nm} is already unlocked — nice rematch!`)
        : (B.legacy ? (r.how === 'TIME' ? 'He talked until the clock ran out. ' : 'He talked you into the ground. ') : (r.how === 'TIME' ? 'Time ran out — bosses can only be beaten by knockout. ' : `${nm} wins this round. `)) + 'Press Retry to try again.';
      if (r.bossWin) SFX.play('unlock');
    }
    $('#resUnlock').style.display = boss && r.bossWin && r.unlockNew ? '' : 'none';
    if (boss && r.bossWin && r.unlockNew) { const B = bossDef(g.config.boss); const cv = $('#resUnlock canvas'); this.drawPortrait(cv, B.id, 120); $('#resUnlock span').textContent = `🔓 ${CHARS[B.id].name.toUpperCase()} UNLOCKED!`; $('#resUnlock').classList.remove('pop'); void $('#resUnlock').offsetWidth; $('#resUnlock').classList.add('pop'); }
    const L = $('#resList'); L.innerHTML = '';
    for (const f of g.fighters) {
      if (f.summon) continue;
      const row = document.createElement('div'); row.className = 'rr'; row.style.borderLeft = `6px solid ${TEAM_COLORS[f.team]}`;
      row.innerHTML = `<canvas width="88" height="88"></canvas><div style="text-align:left"></div><div class="n"></div><div class="n"></div>`;
      this.drawPortrait(row.querySelector('canvas'), f.ch.id, 88);
      row.children[1].textContent = `${f.name} · ${f.tag}`;
      row.children[2].textContent = `${Math.round(f.stats.dmg)} dmg`;
      row.children[3].textContent = `best combo ${f.stats.maxCombo}`;
      L.appendChild(row);
    }
    const online = Net.active;
    $('#rechoose').style.display = online ? 'none' : '';
    $('#rematch').textContent = online ? (Net.role === 'host' ? 'Back to lobby' : 'Waiting for host…') : boss && !r.bossWin ? 'Retry' : 'Rematch';
    $('#rematch').disabled = online && Net.role !== 'host';
    $('#resMenu').textContent = online ? 'Leave room' : 'Main menu';
    this.show('result');
  }
};

window.addEventListener('load', () => { UI.init(); G.init(); Perf.init(); });
