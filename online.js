/* Online battle: two phones, two Battle Passes, one room.
   Each phone keeps its own launch log; the room only carries each player's latest numbers as presence. */
(() => {
  const $ = id => document.getElementById(id);
  const LL = () => window.LL;
  // on claude.ai the room comes from Claude; anywhere else (the GitHub copy) it comes from Firebase
  const onClaude = () => !!(window.claude && window.claude.use) || /claude/.test(location.hostname);
  const PAGE = () => onClaude() ? 'https://claude.ai/artifact/RigcxYguzgbau84vDfT8Cq' : location.origin + location.pathname;
  const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const fmt = n => n == null || isNaN(n) ? '—' : Math.round(n).toLocaleString('en-US');
  const clean = (s, n = 24) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').slice(0, n);
  const num = v => (typeof v === 'number' && isFinite(v) && v >= 0 && v < 40000) ? v : null;

  let api = null, room = null, code = null, host = false, unsubs = [], joining = false;
  const st = { mine: [], opp: null, oppPeer: null, others: 0, lastOppId: null, pend: { me: null, opp: null }, rounds: [], matchAt: Date.now(), bp: null, lastPing: 0, awayT: 0, lastPeer: null,
    R: 1, ready: false, strikeR: 0, goAt: 0, md: 0, tm: null, oppTm: null, oppSeen: null, prevSp: 0, rhit: null, bonusR: 0, done: 0, oldPeer: false };
  const zero = () => ({ td: 0, th: 0, hr: 0, ld: 0 }); st.tm = zero();
  const KEEP = ['R', 'md', 'tm', 'oppTm', 'oppSeen', 'prevSp', 'bonusR', 'done'];
  try { const sv = JSON.parse(sessionStorage.getItem('ll_online') || 'null'); if (sv && sv.code) { st.rounds = sv.rounds || []; st.matchAt = sv.matchAt || Date.now(); st.mine = sv.mine || []; st.lastPeer = sv.lastPeer || null; st.lastOppId = sv.lastOppId || null; if (sv.pend) st.pend = sv.pend; KEEP.forEach(k => { if (sv[k] != null) st[k] = sv[k]; }); } } catch (e) {}
  const persist = () => { try { sessionStorage.setItem('ll_online', JSON.stringify({ code, host, rounds: st.rounds.slice(-50), matchAt: st.matchAt, mine: st.mine.slice(-200), pend: st.pend, lastPeer: st.lastPeer, lastOppId: st.lastOppId, ...Object.fromEntries(KEEP.map(k => [k, st[k]])) })); } catch (e) {} };

  function status(kind, t, s) { const el = $('olStat'); if (!el) return; el.className = 'cstat ' + kind; $('olStatT').textContent = t; $('olStatS').textContent = s || ''; }
  function loadScript(src, test) { return new Promise((res, rej) => { if (test()) return res(); const s = document.createElement('script'); s.src = src; s.onload = () => test() ? res() : rej(new Error('library did not load')); s.onerror = () => rej(new Error('couldn’t load ' + src.split('/').pop())); document.head.appendChild(s); }); }

  /* ---------- my state, sent as presence ---------- */
  const myName = () => clean((LL() && LL().cfg.name) || 'Grei', 16);
  const myBest = () => st.mine.reduce((m, l) => Math.max(m, l.sp), 0);
  const myAvg = () => st.mine.length ? st.mine.reduce((a, l) => a + l.sp, 0) / st.mine.length : null;
  const myLast = () => st.mine[st.mine.length - 1] || null;
  function myState() {
    const l = myLast();
    return { v: 1, nm: myName(), bp: !!(LL() && LL().connected()), l: l ? { id: String(l.id).slice(0, 64), sp: l.sp } : null, best: myBest(), n: st.mine.length, avg: myAvg() == null ? null : Math.round(myAvg()), mt: st.matchAt, rd: st.R, ry: st.ready ? 1 : 0, ld: LL() && LL().attached ? 1 : 0, md: st.md, ...st.tm };
  }
  function pushPresence(extra = {}) {
    if (!room) return;
    room.presence({ ...myState(), ...extra }).catch(e => status('bad', 'Room trouble', 'Couldn’t send your launch: ' + (e.code || e.message)));
  }

  /* ---------- rounds: pair my next launch with theirs ---------- */
  function resolve() {
    const a = st.pend.me, b = st.pend.opp; if (!a || !b) return;
    st.pend = { me: null, opp: null };
    const w = a.sp > b.sp ? 'me' : b.sp > a.sp ? 'opp' : 'tie';
    st.rounds.push({ me: a.sp, opp: b.sp, w, at: Date.now() }); persist();
    const on = LL() && LL().cfg.voice;
    if (on) setTimeout(() => LL().say(`${clean(st.opp && st.opp.nm, 16) || 'Opponent'} ${b.sp}. ${w === 'me' ? 'You take the round' : w === 'opp' ? 'They take the round' : 'Dead even'}`), 1600);
    LL() && LL().beep(w === 'me' ? 1320 : w === 'opp' ? 440 : 880, .25);
    render(w);
  }
  function stale(p) { return p && Date.now() - p.at > 45000; }

  function onLaunch(s) {
    if (!room || !s || s.warm) return;
    st.mine.push({ id: s.id, sp: s.sp, at: Date.now() }); if (st.mine.length > 200) st.mine.shift();
    if (st.md) { teamHit(s); return; }
    st.pend.me = { sp: s.sp, at: Date.now() };
    if (stale(st.pend.opp)) st.pend.opp = null;
    pushPresence(); resolve(); persist(); render();
  }

  /* ---------- matches, Ready and the shared countdown ---------- */
  function newMatch(at, md) { st.matchAt = at; if (md != null) st.md = md; st.rounds = []; st.pend = { me: null, opp: null }; st.tm = zero(); st.oppTm = null; st.oppSeen = 0; st.prevSp = 0; st.rhit = null; st.bonusR = 0; st.ready = false; const b = $('olFx'); if (b) b.replaceChildren(); st.oneHit = false; if (window.LLLoot) LLLoot.clear($('olLoot')); const f = $('olFoe'); if (f) f.style.visibility = ''; persist(); }
  const freshMatch = md => { newMatch(Math.max(Date.now(), st.matchAt + 1), md); pushPresence(); render(); };
  // Each phone carries the round number and whether it is ready. Both ready on the same round starts the count;
  // a phone that sees the other one already move on starts too, so nobody is left behind.
  function checkReady() {
    const o = st.opp; if (!o || !o.rd) return;
    if (st.ready && ((o.rd === st.R && o.ry) || o.rd === st.R + 1)) return startCount();
    if (o.rd > st.R) { st.R = o.rd; st.ready = false; pushPresence(); persist(); }
  }
  let cds = [];
  function startCount() {
    st.strikeR = st.R; st.R = Math.max(st.R + 1, st.opp.rd); st.ready = false; st.goAt = Date.now() + 2400; st.pend = { me: null, opp: null }; st.rhit = null; pushPresence(); persist(); render();
    cds.forEach(clearTimeout); const el = $('olCount'); if (st.md) LLLoot.sync(2400);
    cds = ['3', '2', '1', 'GO SHOOT!'].map((w, i) => setTimeout(() => { el.hidden = false; el.textContent = w; el.className = i === 3 ? 'go' : ''; void el.offsetWidth; el.classList.add('in'); LL().beep(i === 3 ? 1100 : 660, i === 3 ? .4 : .15); LL().say(i === 3 ? 'Go, shoot!' : w); }, i * 800));
    cds.push(setTimeout(() => { el.hidden = true; }, 3600));
  }
  const inStrike = () => st.strikeR && Date.now() > st.goAt - 1500 && Date.now() < st.goAt + 10000;
  function setReady(v) { if (!room || !st.opp) { LL().toast('Wait for the other player first'); return; } st.ready = v; pushPresence(); checkReady(); render(); }

  /* ---------- team boss: each phone reports only its own damage, so the health bar can never disagree for long ---------- */
  const B = () => window.LLBattle, foe = () => B().foes[st.md - 1];
  const oppT = () => st.oppTm && st.oppTm.mt === st.matchAt ? st.oppTm : { td: 0, th: 0 };
  const maxHp = () => Math.round(foe().hp * 4.5), hpNow = () => Math.max(0, maxHp() - st.tm.td - oppT().td);
  const limit = () => 2 * (foe().turns + 5), used = () => st.tm.th + oppT().th;
  const phase = () => { const p = hpNow() / maxHp(); return p > .5 ? 1 : p > .2 ? 2 : 3; };
  const rule = () => phase() === 1 ? null : phase() === 3 ? B().phases.last : B().phases.two[st.matchAt % B().phases.two.length];
  const core = () => 6000 + ((st.matchAt % 9973) * 31 + used() * 7919) % 46 * 100;
  const ruleText = q => q.id === 'frenzy' ? 'Every hit lands for ×1.3.' : q.id === 'core' ? `Land inside ${fmt(core())}–${fmt(core() + 1000)} for ×1.8. Outside does half.` : q.id === 'last' ? 'Beat your own last launch for ×1.2, or it does a third.' : q.d;
  function teamHit(s) {
    if (hpNow() <= 0 || used() >= limit()) { LL().toast('This fight is over. Tap New match to go again'); return; }
    if (s.typed) LLLoot.launch(s); const sp = s.sp, L = B().ledger(sp), q = rule(), was = phase(); let d = sp;
    if (sp >= Math.max(LL().cfg.goal || 10000, 10000)) { d *= 1.25; L.mark(d, 'CRITICAL'); }
    d = B().gearSteps(d, LLArmory.boosts(s), L.mark);
    if (q) {
      if (q.id === 'stone' && sp < 10000) { d *= .25; L.mark(d, 'DEFLECTED'); }
      else if (q.id === 'core') { const hit = sp >= core() && sp < core() + 1000; d *= hit ? 1.8 : .5; L.mark(d, hit ? 'CORE HIT' : 'OFF CORE'); }
      else if (q.id === 'frenzy') { d *= 1.3; L.mark(d, 'FRENZY'); }
      else if (q.id === 'last') { const up = !st.prevSp || sp > st.prevSp; d = up ? d * 1.2 : d / 3; L.mark(d, up ? 'CLIMB' : 'FALTERED'); }
    }
    d = Math.round(d); const KZ = LLLoot.strike($('olKill'), 'team', sp); st.oneHit = KZ.kill;
    if (KZ.kill) { d = Math.max(d, hpNow()); L.mark(d, 'KILL CHAIN'); LL().toast('KILL CHAIN!'); LL().say('Kill chain'); }
    else if (KZ.chunk) { d += Math.round(maxHp() * KZ.chunk); L.mark(d, `KILL ZONE ×${KZ.n}`); LL().say(KZ.n + ' in a row'); }
    st.prevSp = sp; const r = inStrike() ? st.strikeR : 0; st.rhit = r ? { r, d } : null;
    st.tm = { td: st.tm.td + d, th: st.tm.th + 1, hr: r, ld: d };
    if (!s.typed) B().track(sp, d); B().stackOn($('olFx'), sp, L.parts, d, 'YOU'); struck(sp >= 10000 || KZ.hit);
    teamBonus(); pushPresence(); persist(); after(was);
  }
  // both launched on the same countdown: each phone adds a quarter of its own hit
  function teamBonus() {
    const o = st.opp; if (!st.rhit || !o || !o.hr || o.mt !== st.matchAt || o.hr !== st.rhit.r || st.bonusR === st.rhit.r) return false;
    const b = Math.round(st.rhit.d * .25); st.bonusR = st.rhit.r; st.tm.td += b; const el = $('olTeamFx'), tot = b + Math.round((o.ld || 0) * .25);
    setTimeout(() => { el.textContent = 'TEAM ATTACK +' + fmt(tot); el.hidden = false; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); LL().beep(1500, .3); struck(); setTimeout(() => { el.hidden = true; }, 2200); }, 900);
    return true;
  }
  // the foe is drawn on a canvas so its damage shows; it raises its weapon for the last stand
  const pics = {}; let pose = '';
  function art(p) { const k = foe().set + (foe().id === 'echo' && p === 'attack' ? 'cast' : p); if (!pics[k]) { pics[k] = new Image(); pics[k].onload = () => drawFoe(true); pics[k].src = 'battle/' + k + '.webp'; } return pics[k]; }
  let drawn = '';
  function drawFoe(force) {
    const c = $('olFoe'); if (!c || !st.md) return; const lv = LLLoot.wearAt(hpNow() / maxHp()), im = art(pose || (lv > 2 && hpNow() > 0 ? 'attack' : 'idle')); if (!im.complete || !im.naturalWidth) return;
    const k = im.src + lv; if (k === drawn && !force) return; drawn = k; const w = LLLoot.worn(im, lv); c.width = im.width * 2; c.height = im.height * 2; c.style.height = Math.round(250 * im.height / art('idle').height || 250) + 'px'; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(w, 0, 0, c.width, c.height);
  }
  function struck(big) {
    const c = $('olFoe'); if (!c || !st.md) return; pose = 'hurt'; drawFoe(); c.classList.remove('hit', 'big'); $('olBoss').classList.remove('quake'); void c.offsetWidth;
    if (big && document.documentElement.dataset.calm !== 'on') { c.classList.add('big'); setTimeout(() => $('olBoss').classList.add('quake'), 170); } else c.classList.add('hit');
    clearTimeout(struck.t); struck.t = setTimeout(() => { pose = ''; drawFoe(); }, 650);
  }
  function after(was) {
    render(); if (!st.md) return;
    if (hpNow() <= 0) return finish(true);
    const now = phase(); if (now > was) { const q = rule(); LL().say(`Phase ${now}. ${q.name}`); LL().toast(`Phase ${now}: ${q.name}`); LL().beep(120, .5); }
    if (used() >= limit()) { const m = st.matchAt; setTimeout(() => { if (m === st.matchAt && st.md && hpNow() > 0) finish(false); }, 2000); }
  }
  function finish(win) {
    if (st.done === st.matchAt) return; st.done = st.matchAt; persist();
    if (win) { const R = LLLoot.open(foe(), true, st.oneHit), c = B().teamWin(st.md - 1, used(), R.coins); const m = st.matchAt; setTimeout(() => { if (!st.md || m !== st.matchAt) return; $('olFoe').style.visibility = 'hidden'; LLLoot.burst(R, $('olBoss'), 'battle/' + foe().set + 'hurt.webp', [.5, .62], $('olLoot'), .6); }, 1300); LL().say(foe().name + ' falls. You did it together'); LL().toast(`${foe().name} falls. +${c} aurora for you`); [880, 1100, 1320, 1760].forEach((f, i) => setTimeout(() => LL().beep(f, .15), i * 110)); }
    else LL().say('Not yet. Go again'); render();
  }

  /* ---------- the other phone ---------- */
  function onPeers(ch) {
    const others = ch.peers.filter(p => !p.isMe && p.kind === 'viewer' && p.presence && p.presence.v === 1);
    st.others = Math.max(0, others.length - 1);
    const p = others.find(x => x.peer === st.oppPeer) || others[0] || null;
    if (!p) {
      // a short signal drop isn't leaving: give them a few seconds before clearing their side
      if (st.opp && !st.awayT) st.awayT = setTimeout(() => { st.awayT = 0; if (!room) return; st.opp = null; st.oppPeer = null; LL() && LL().toast('Your opponent left the room'); render(); }, 8000);
      render(); return;
    }
    clearTimeout(st.awayT); st.awayT = 0;
    const fresh = st.oppPeer !== p.peer, back = st.lastPeer === p.peer; st.oppPeer = st.lastPeer = p.peer;
    const pr = p.presence, l = pr.l && typeof pr.l === 'object' ? { id: clean(pr.l.id, 64), sp: num(pr.l.sp) } : null;
    st.opp = { nm: clean(pr.nm, 16) || 'Opponent', bp: !!pr.bp, best: num(pr.best), n: num(pr.n), avg: num(pr.avg), l, guest: p.guest };
    const int = k => typeof pr[k] === 'number' && isFinite(pr[k]) && pr[k] >= 0 ? Math.round(pr[k]) : 0;
    Object.assign(st.opp, { ld: !!pr.ld, mt: int('mt'), rd: int('rd'), ry: !!pr.ry, md: Math.min(int('md'), 5), td: Math.min(int('td'), 1e8), th: int('th'), hr: int('hr'), ld: Math.min(int('ld'), 1e7) }); st.oldPeer = pr.rd == null;
    if (fresh) { if (!back) st.lastOppId = l ? l.id : null; LL() && LL().toast(st.opp.nm + ' joined the room'); LL() && LL().beep(990, .12); if (host) hideCode(true);
      if (!back) { if (st.matchAt) newMatch(Math.max(Date.now(), st.matchAt + 1)); st.oppSeen = null; } pushPresence(); }
    // they started a new match after we did: follow them
    if (st.opp.mt > st.matchAt && st.opp.mt < Date.now() + 864e5) { newMatch(st.opp.mt, st.opp.md); pushPresence(); }
    if (st.opp.mt === st.matchAt) {
      const was = st.md ? phase() : 0, seen = st.oppSeen; st.oppTm = { mt: st.matchAt, td: st.opp.td, th: st.opp.th }; st.oppSeen = st.opp.th;
      if (st.md) {
        if (seen != null && st.opp.th > seen && l && l.sp) { B().stackOn($('olFx'), l.sp, st.opp.ld !== l.sp ? [{ l: st.opp.ld > l.sp ? 'GEAR' : 'CUT', d: st.opp.ld - l.sp }] : [], st.opp.ld, st.opp.nm.toUpperCase(), true); struck(l.sp >= 10000); flash('olOpp'); }
        if (teamBonus()) pushPresence();
        after(was);
      }
    }
    if (l && window.LLTrain) LLTrain.peer(st.opp.nm, l);
    checkReady();
    if (typeof pr.ping === 'number' && pr.ping > st.lastPing) { st.lastPing = pr.ping; if (!fresh) LL() && LL().toast('Link check from ' + st.opp.nm + ' ✓'); }
    if (st.md && l) st.lastOppId = l.id;
    if (l && l.sp && l.id !== st.lastOppId) {
      st.lastOppId = l.id; st.pend.opp = { sp: l.sp, at: Date.now() };
      if (stale(st.pend.me)) st.pend.me = null;
      flash('olOpp'); resolve();
    }
    persist();
    render();
  }

  function flash(id) { const el = $(id); if (!el) return; el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }

  /* ---------- join / leave ---------- */
  async function enter(c, asHost, resume) {
    if (joining) return; c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (c.length !== 4) { status('bad', 'That code isn’t right', 'Room codes are 4 letters and numbers, like K7QM.'); return; }
    if (!askName()) { $('olCodeIn').value = asHost ? '' : c; return; }
    joining = true; status('busy', 'Joining room ' + c + '…', 'One moment.');
    try {
      if (room) await leave(true);
      if (!resume) { newMatch(asHost ? Date.now() : 0, 0); st.R = 1; st.done = 0; st.oppSeen = null; st.mine = []; st.pend = { me: null, opp: null }; st.lastPeer = null; st.lastOppId = null; }
      if (onClaude()) {
        if (!window.claude?.use) throw { code: 'no_claude' };
        api = api || await window.claude.use('room');
        if (!api) throw { code: 'no_room' };
        room = await api.join('ll-' + c.toLowerCase());
      } else {
        try {
          await loadScript('firebase-lite.js?v=58', () => !!window.FBLite);
          await loadScript('fbroom.js?v=68', () => !!window.LLFbRoom);
        } catch (e) { throw { code: 'offline' }; }
        for (let i = 0; ; i++) {
          try { room = await window.LLFbRoom.join(c, { host: asHost, resume: !!resume, first: myState() }); break; }
          catch (e) { if (e.code === 'code_taken' && i < 4) c = newCode(); else throw e; }
        }
      }
      code = c; host = asHost;
      st.opp = null; st.oppPeer = null;
      unsubs.push(room.onPeers(onPeers, e => { leave(false); status('bad', 'Room closed', explain(e.code)); }));
      unsubs.push(room.onConnection(ok => { if (!ok) setTimeout(() => { if (room && !room.connected()) status('busy', 'Reconnecting…', 'The link dropped for a moment.'); }, 2000); else { pushPresence(); render(); } }));
      pushPresence(); persist();
      $('olLobby').hidden = true; $('olRoom').hidden = false;
      await showCode(asHost);
      render();
    } catch (e) {
      room = null; code = null;
      status('bad', 'Couldn’t join the room', explain(e && e.code));
    } finally { joining = false; }
  }
  function explain(c) {
    if (c === 'empty_room') return 'Nobody is in that room right now. Check the code, and make sure the other phone still has the room open.';
    if (c === 'room_full') return 'Two bladers are already in that room. Make a new one instead.';
    if (c === 'rules') return 'The database turned this phone away. Its rules need to be pasted into Firebase, under Realtime Database, Rules.';
    if (c === 'guest_off') return 'Guest sign-in is off. Turn on Anonymous in Firebase, under Authentication, Sign-in method.';
    if (c === 'no_claude' || c === 'no_room') return 'Online battle needs this page open on claude.ai while signed in. Your opponent must be invited to Launch Logger: Share, then add their email.';
    if (c === 'not_permitted' || c === 'not_granted') return 'This account can’t join rooms on this page. Ask the owner to invite this email from the Share menu, then sign in with it.';
    if (c === 'limit_reached') return 'Too many rooms open right now. Leave one, or try again in a minute.';
    return 'The connection didn’t answer. Check the internet and try again.';
  }
  async function leave(quiet) {
    unsubs.forEach(u => { try { u(); } catch (e) {} }); unsubs = []; clearTimeout(st.awayT); st.awayT = 0;
    const r = room; room = null; code = null; st.opp = null; st.oppPeer = null; stopCam();
    if (r) try { await r.leave(); } catch (e) {}
    try { sessionStorage.removeItem('ll_online'); } catch (e) {}
    if (!quiet) { $('olLobby').hidden = false; $('olRoom').hidden = true; status('off', 'Not in a room', 'Make a room and let your opponent scan the code, or scan theirs.'); }
  }

  /* ---------- QR code ---------- */
  async function showCode(asHost) {
    $('olCode').textContent = code; $('olCodeBox').hidden = false;
    $('olQrHint').textContent = asHost ? 'Your opponent taps Scan code in their Launch Logger, or types the code.' : 'Show this if someone else wants to join.';
    try {
      await loadScript('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js', () => typeof window.qrcode === 'function');
      const q = window.qrcode(0, 'M'); q.addData(PAGE() + '#room=' + code); q.make();
      $('olQr').innerHTML = q.createSvgTag(4, 2); $('olQr').hidden = false;
    } catch (e) { $('olQr').hidden = true; $('olQrHint').textContent = 'The QR picture didn’t load, so share the code above instead.'; }
  }
  function hideCode(v) { $('olCodeBox').hidden = !!v; $('olShowCode').textContent = v ? 'Show code' : 'Hide code'; }

  /* ---------- scanning ---------- */
  let cam = null, scanT = 0, det = null;
  async function startCam() {
    $('olCam').hidden = false; $('olCamMsg').textContent = 'Starting the camera…';
    try {
      if (!('BarcodeDetector' in window)) await loadScript('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js', () => typeof window.jsQR === 'function');
      else det = new window.BarcodeDetector({ formats: ['qr_code'] });
      cam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      const v = $('olVid'); v.srcObject = cam; await v.play();
      $('olCamMsg').textContent = 'Point the camera at the code on the other phone.';
      const cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true });
      const tick = async () => {
        if (!cam) return;
        try {
          let txt = null;
          if (v.videoWidth) {
            if (det) { const r = await det.detect(v); txt = r[0] && r[0].rawValue; }
            else { const w = 480, h = Math.round(v.videoHeight * 480 / v.videoWidth); cv.width = w; cv.height = h; x.drawImage(v, 0, 0, w, h); const r = window.jsQR(x.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' }); txt = r && r.data; }
          }
          const m = txt && (String(txt).match(/room=([A-Za-z0-9]{4})/) || String(txt).trim().match(/^([A-Za-z0-9]{4})$/));
          if (m) { LL() && LL().beep(1320, .12); stopCam(); enter(m[1], false); return; }
          if (txt) $('olCamMsg').textContent = 'That QR isn’t a Launch Logger room. Point at the code on the other phone.';
        } catch (e) {}
        scanT = setTimeout(tick, 180);
      };
      tick();
    } catch (e) {
      stopCam(); $('olCam').hidden = false;
      $('olCamMsg').textContent = e && e.name === 'NotAllowedError' ? 'Camera blocked. Allow the camera, or type the code instead.' : 'Camera didn’t start (' + ((e && e.message) || 'unknown') + '). Type the code instead.';
    }
  }
  function stopCam() { clearTimeout(scanT); if (cam) cam.getTracks().forEach(t => t.stop()); cam = null; const v = $('olVid'); if (v) v.srcObject = null; }

  /* ---------- drawing ---------- */
  function card(who, p, wins, cls) {
    const el = document.createElement('div'); el.className = 'olp ' + cls; el.id = who === 'me' ? 'olMe' : 'olOpp';
    if (!p) { el.innerHTML = '<b class="nm"></b><div class="wait"></div>'; el.querySelector('.nm').textContent = 'Opponent'; el.querySelector('.wait').textContent = 'Waiting for someone to join…'; return el; }
    el.innerHTML = '<b class="nm"></b><div class="rpm"></div><small class="last"></small><small class="stats"></small><div class="bp"></div><div class="wins"></div><small>rounds</small>';
    el.querySelector('.nm').textContent = (who === 'me' ? 'You · ' : '') + p.nm;
    el.querySelector('.rpm').textContent = p.l && p.l.sp ? fmt(p.l.sp) : '—';
    el.querySelector('.last').textContent = p.l && p.l.sp ? 'latest launch' : 'no launch yet';
    el.querySelector('.stats').textContent = p.n ? `best ${fmt(p.best)} · avg ${fmt(p.avg)} · ${p.n} rip${p.n === 1 ? '' : 's'}` : '';
    const bp = el.querySelector('.bp'); bp.className = 'bp ' + (p.bp ? 'on' : 'off'); bp.textContent = p.bp ? '● Battle Pass connected' : '○ Battle Pass not connected';
    el.querySelector('.wins').textContent = wins; if (st.md) el.lastChild.textContent = 'damage';
    if (who === 'me' ? st.ready : p.ry) { const b = document.createElement('div'); b.className = 'rdy'; b.textContent = '✓ READY'; el.append(b); }
    return el;
  }
  function render(justWon) {
    if (!$('olVs')) return;
    if (!room) { lobby(); if (!$('olLobby').hidden) return; $('olLobby').hidden = false; $('olRoom').hidden = true; return; }
    const r = st.rounds.filter(x => x.at >= st.matchAt || true), wm = r.filter(x => x.w === 'me').length, wo = r.filter(x => x.w === 'opp').length;
    const l = myLast(), me = { nm: myName(), bp: !!(LL() && LL().connected()), l: l ? { sp: l.sp } : null, best: myBest(), n: st.mine.length, avg: myAvg() };
    const vs = $('olVs'); vs.replaceChildren(card('me', me, st.md ? fmt(st.tm.td) : wm, 'me' + (justWon === 'me' ? ' win' : '')), card('opp', st.opp, st.md ? fmt(oppT().td) : wo, justWon === 'opp' ? 'win' : ''));
    if (justWon) setTimeout(() => document.querySelectorAll('.olp.win').forEach(x => x.classList.remove('win')), 2500);
    paintRoom();
    const rb = $('olRound'); rb.replaceChildren();
    const t = document.createElement('b'), s = document.createElement('span');
    if (st.oldPeer && st.opp) { t.textContent = st.opp.nm + ' has an older version'; s.textContent = 'Ask them to close Launch Logger and open it again.'; }
    else if (st.md && hpNow() <= 0) { const o = oppT(), all = st.tm.td + o.td || 1, top = st.tm.td >= o.td ? me.nm : st.opp ? st.opp.nm : 'Your partner'; t.textContent = foe().name + ' falls'; s.textContent = `${used()} launches together. Most damage: ${top} (${Math.round(Math.max(st.tm.td, o.td) / all * 100)}%). True best: you ${fmt(me.best)}${st.opp ? `, ${st.opp.nm} ${fmt(st.opp.best)}` : ''}.`; }
    else if (st.md && used() >= limit()) { t.textContent = foe().name + ' holds'; s.textContent = `${fmt(hpNow())} health left. Tap New match and go again.`; }
    else if (st.md && st.opp) { t.textContent = `${limit() - used()} launches left`; s.textContent = 'Every rip from either of you hurts it. Launch on the same countdown for a Team Attack.'; }
    else if (!st.opp) { t.textContent = 'Room ' + code; s.textContent = host ? 'Waiting for your opponent to scan the code.' : 'Waiting for the other player…'; }
    else if (st.pend.me && !st.pend.opp) { t.textContent = 'You ripped ' + fmt(st.pend.me.sp); s.textContent = 'Waiting for ' + st.opp.nm + '’s launch…'; }
    else if (st.pend.opp && !st.pend.me) { t.textContent = st.opp.nm + ' ripped ' + fmt(st.pend.opp.sp); s.textContent = 'Your launch decides the round.'; }
    else if (r.length) { const x = r[r.length - 1], d = Math.abs(x.me - x.opp); t.textContent = x.w === 'me' ? `You out-ripped them by ${fmt(d)}` : x.w === 'opp' ? `${st.opp.nm} out-ripped you by ${fmt(d)}` : 'Dead even'; s.textContent = `Round ${r.length} · ${fmt(x.me)} vs ${fmt(x.opp)}`; }
    else { t.textContent = 'Ready'; s.textContent = 'Launch together. The harder launch takes the round.'; }
    rb.append(t, s);
    const list = $('olRounds'); list.replaceChildren();
    if (!r.length) { const p = document.createElement('p'); p.className = 'mute'; p.style.margin = '0'; p.textContent = 'No rounds yet.'; list.append(p); }
    r.slice().reverse().slice(0, 30).forEach((x, i) => { const row = document.createElement('div'); row.className = 'shot'; const n = document.createElement('span'); n.className = 'n'; n.textContent = '#' + (r.length - i); const m = document.createElement('span'); m.className = 'm'; m.textContent = x.w === 'me' ? 'You win' : x.w === 'opp' ? (st.opp ? st.opp.nm : 'They') + ' wins' : 'Tie'; const v = document.createElement('span'); v.className = 'v'; v.textContent = fmt(x.me) + ' – ' + fmt(x.opp); row.append(n, m, v, document.createElement('span')); list.append(row); });
    const visitor = window.LLVisitor ? ' Your launches stay on this phone only.' : '';
    if (room && room.connected && room.connected()) status('ok', st.opp ? 'In room ' + code + ' with ' + st.opp.nm : 'In room ' + code, (me.bp ? '' : 'No Battle Pass connected. Connect it on Practice, or type your launches below. ') + (st.others ? st.others + ' more watching. ' : '') + visitor);
  }

  /* ---------- name ---------- */
  function askName() {
    const i = $('olName'), v = clean(i.value, 16).trim() || clean(LL() && LL().cfg.name, 16).trim();
    if (!v) { status('bad', 'What’s your blader name?', 'Type it below so the other player knows who they’re facing.'); $('olLobby').hidden = false; i.focus(); return false; }
    i.value = v;
    if (LL() && LL().cfg.name !== v) { LL().cfg.name = v; LL().saveCfg(); LL().refreshGame(); }
    return true;
  }
  function lobby() {
    const i = $('olName'); if (!i) return; if (document.activeElement !== i && !i.value) i.value = clean(LL() && LL().cfg.name, 16);
    $('olHow').textContent = onClaude() ? 'Your opponent needs their own Claude account, and you invite them once: Share, then add their email.' : 'No accounts needed. Your opponent opens this same page in Bluefy: ' + PAGE().replace(/^https?:\/\//, '');
  }

  function paintRoom() {
    $('olModeV').classList.toggle('on', !st.md); $('olModeT').classList.toggle('on', !!st.md);
    $('olKill').hidden = !st.md || hpNow() <= 0; if (st.md && $('olKill').dataset.f !== String(st.matchAt)) { $('olKill').dataset.f = st.matchAt; LLLoot.setup($('olKill'), 'team', true); }
    $('olBoss').hidden = !st.md; $('olFoes').hidden = !st.md; $('olLog').hidden = !!st.md;
    const c = $('olReady'); c.textContent = st.ready ? 'Ready ✓ (tap to cancel)' : 'Ready'; c.classList.toggle('pri', !st.ready); c.disabled = !st.opp;
    const me = LL().attached ? 'Your Bey is loaded' : 'Your Bey isn’t loaded', th = st.opp ? `${st.opp.nm}’s ${st.opp.ld ? 'is loaded' : 'isn’t loaded yet'}` : '';
    $('olReadyTxt').textContent = !st.opp ? 'Waiting for the other player.' : st.ready && !st.opp.ry ? `${me}. Waiting for ${st.opp.nm}: ${th}.` : st.opp.ry && !st.ready ? `${st.opp.nm} is ready${st.opp.ld ? ' and loaded' : ''}. Load yours and both phones count down together.` : `Load your Bey to get ready. When both Beys are loaded, both phones count down together. ${me}. ${th}.`;
    if (!st.md) return;
    const f = foe(), q = rule(), hp = hpNow(), img = $('olFoe'); drawFoe();
    $('olFoes').innerHTML = B().foes.map((m, i) => `<button class="small${st.md === i + 1 ? ' pri' : ''}" data-foe="${i}"${B().unlocked(i) || st.md === i + 1 ? '' : ' disabled'}>${B().unlocked(i) || st.md === i + 1 ? m.name : '🔒'}</button>`).join('');
    img.classList.toggle('down', hp <= 0); $('olFoeName').textContent = f.name; $('olHp').style.width = hp / maxHp() * 100 + '%'; $('olHpTxt').textContent = `${fmt(hp)} / ${fmt(maxHp())}`;
    $('olPhase').textContent = hp <= 0 ? 'Defeated' : 'Phase ' + phase() + (q ? ' · ' + q.name + ': ' + ruleText(q) : '');
    $('olBoss').dataset.ph = phase();
  }

  /* ---------- buttons ---------- */
  $('olModeV').onclick = () => { if (st.md) freshMatch(0); };
  $('olModeT').onclick = () => { if (!st.md) freshMatch(1); };
  $('olFoes').addEventListener('click', e => { const b = e.target.closest('[data-foe]'); if (b && !b.disabled && st.md !== +b.dataset.foe + 1) freshMatch(+b.dataset.foe + 1); });
  $('olReady').onclick = () => setReady(!st.ready);
  $('olTypeForm').addEventListener('submit', e => { e.preventDefault(); const i = $('olType'), v = Math.round(+i.value); if (!(v > 0 && v < 30000)) { LL().toast('Type a launch between 1 and 29,999'); return; } i.value = ''; i.blur(); onLaunch({ id: 'typed' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), sp: v, t: Date.now(), typed: true }); });
  function newCode() { let c = ''; const a = new Uint32Array(4); crypto.getRandomValues(a); a.forEach(v => c += ABC[v % ABC.length]); return c; }
  $('olHost').onclick = () => { enter(newCode(), true); };
  $('olScan').onclick = () => { if (cam || !askName()) return; startCam(); };
  $('olCamStop').onclick = () => { stopCam(); $('olCam').hidden = true; };
  $('olJoinForm').addEventListener('submit', e => { e.preventDefault(); enter($('olCodeIn').value, false); });
  $('olLeave').onclick = () => leave(false);
  $('olShowCode').onclick = () => hideCode(!$('olCodeBox').hidden);
  $('olReset').onclick = () => { freshMatch(st.md); LL() && LL().toast(st.md ? 'New fight: full health' : 'New match: rounds back to 0–0'); };
  $('olTest').onclick = () => { if (!room) return; pushPresence({ ping: Date.now() }); LL() && LL().toast(st.opp ? 'Link check sent to ' + st.opp.nm : 'Nobody else is in the room yet'); };
  // Battle Pass connects or drops: tell the other phone
  setInterval(() => { if (!room) return; const bp = !!(LL() && LL().connected()); if (bp !== st.bp) { st.bp = bp; pushPresence(); render(); } }, 2000);
  let wasLd = false; setInterval(() => { if (!room) return; const ld = !!(LL() && LL().attached); if (ld === wasLd) return; wasLd = ld; if (!ld && st.ready && Date.now() > st.goAt + 1500) { st.ready = false; LL().toast('Bey unloaded. You’re not ready any more'); } pushPresence(); render(); }, 300);
  addEventListener('pagehide', () => { stopCam(); });

  // a code in the link (if the viewer passes it through), or a room this tab was in before a reload
  try { const m = (location.hash + location.search).match(/room=([A-Za-z0-9]{4})/); if (m) setTimeout(() => enter(m[1], false), 600); else { const sv = JSON.parse(sessionStorage.getItem('ll_online') || 'null'); if (sv && sv.code) setTimeout(() => enter(sv.code, !!sv.host, true), 800); } } catch (e) {}

  window.LLOnline = { onLaunch, render: () => render(), bossOn: () => !!(room && st.md),
    // a Bey was loaded: in a room that means Ready, and the shared countdown replaces the solo one
    onLoad() { const t = $('tab-online'); if (!room || !st.opp || !t || t.hidden) return false; if (!st.ready && Date.now() > st.goAt + 1500) setReady(true); return true; } };
})();
