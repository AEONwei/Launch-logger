/* Online battle: two phones, two Battle Passes, one room.
   Each phone keeps its own launch log; the room only carries each player's latest numbers as presence. */
(() => {
  const $ = id => document.getElementById(id);
  const LL = () => window.LL;
  const ART = 'https://claude.ai/artifact/RigcxYguzgbau84vDfT8Cq';
  const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const fmt = n => n == null || isNaN(n) ? '—' : Math.round(n).toLocaleString('en-US');
  const clean = (s, n = 24) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').slice(0, n);
  const num = v => (typeof v === 'number' && isFinite(v) && v >= 0 && v < 40000) ? v : null;

  let api = null, room = null, code = null, host = false, unsubs = [], joining = false;
  const st = { mine: [], opp: null, oppPeer: null, others: 0, lastOppId: null, pend: { me: null, opp: null }, rounds: [], matchAt: Date.now(), bp: null, lastPing: 0 };
  try { const sv = JSON.parse(sessionStorage.getItem('ll_online') || 'null'); if (sv && sv.code) { st.rounds = sv.rounds || []; st.matchAt = sv.matchAt || Date.now(); } } catch (e) {}
  const persist = () => { try { sessionStorage.setItem('ll_online', JSON.stringify({ code, rounds: st.rounds.slice(-50), matchAt: st.matchAt })); } catch (e) {} };

  function status(kind, t, s) { const el = $('olStat'); if (!el) return; el.className = 'cstat ' + kind; $('olStatT').textContent = t; $('olStatS').textContent = s || ''; }
  function loadScript(src, test) { return new Promise((res, rej) => { if (test()) return res(); const s = document.createElement('script'); s.src = src; s.onload = () => test() ? res() : rej(new Error('library did not load')); s.onerror = () => rej(new Error('couldn’t load ' + src.split('/npm/')[1])); document.head.appendChild(s); }); }

  /* ---------- my state, sent as presence ---------- */
  const myName = () => clean((LL() && LL().cfg.name) || 'Grei', 16);
  const myBest = () => st.mine.reduce((m, l) => Math.max(m, l.sp), 0);
  const myAvg = () => st.mine.length ? st.mine.reduce((a, l) => a + l.sp, 0) / st.mine.length : null;
  const myLast = () => st.mine[st.mine.length - 1] || null;
  function pushPresence(extra = {}) {
    if (!room) return;
    const l = myLast();
    room.presence({ v: 1, nm: myName(), bp: !!(LL() && LL().connected()), l: l ? { id: l.id, sp: l.sp } : null, best: myBest(), n: st.mine.length, avg: myAvg() == null ? null : Math.round(myAvg()), mt: st.matchAt, ...extra }).catch(e => status('bad', 'Room trouble', 'Couldn’t send your launch: ' + (e.code || e.message)));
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
    st.pend.me = { sp: s.sp, at: Date.now() };
    if (stale(st.pend.opp)) st.pend.opp = null;
    pushPresence(); resolve(); render();
  }

  /* ---------- the other phone ---------- */
  function onPeers(ch) {
    const others = ch.peers.filter(p => !p.isMe && p.kind === 'viewer' && p.presence && p.presence.v === 1);
    st.others = Math.max(0, others.length - 1);
    const p = others.find(x => x.peer === st.oppPeer) || others[0] || null;
    if (!p) { if (st.opp) { st.opp = null; st.oppPeer = null; LL() && LL().toast('Your opponent left the room'); } render(); return; }
    const fresh = st.oppPeer !== p.peer; st.oppPeer = p.peer;
    const pr = p.presence, l = pr.l && typeof pr.l === 'object' ? { id: clean(pr.l.id, 64), sp: num(pr.l.sp) } : null;
    st.opp = { nm: clean(pr.nm, 16) || 'Opponent', bp: !!pr.bp, best: num(pr.best), n: num(pr.n), avg: num(pr.avg), l, guest: p.guest };
    if (fresh) { st.lastOppId = l ? l.id : null; LL() && LL().toast(st.opp.nm + ' joined the room'); LL() && LL().beep(990, .12); if (host) hideCode(true); pushPresence(); }
    // they started a new match after we did: follow them
    const mt = num(pr.mt) == null ? Number(pr.mt) : pr.mt;
    if (typeof pr.mt === 'number' && pr.mt > st.matchAt && Date.now() - pr.mt < 600000) { st.matchAt = pr.mt; st.rounds = []; st.pend = { me: null, opp: null }; persist(); }
    if (typeof pr.ping === 'number' && pr.ping > st.lastPing) { st.lastPing = pr.ping; if (!fresh) LL() && LL().toast('Link check from ' + st.opp.nm + ' ✓'); }
    if (l && l.sp && l.id !== st.lastOppId) {
      st.lastOppId = l.id; st.pend.opp = { sp: l.sp, at: Date.now() };
      if (stale(st.pend.me)) st.pend.me = null;
      flash('olOpp'); resolve();
    }
    render();
  }

  function flash(id) { const el = $(id); if (!el) return; el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }

  /* ---------- join / leave ---------- */
  async function enter(c, asHost) {
    if (joining) return; c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (c.length !== 4) { status('bad', 'That code isn’t right', 'Room codes are 4 letters and numbers, like K7QM.'); return; }
    joining = true; status('busy', 'Joining room ' + c + '…', 'One moment.');
    try {
      if (!window.claude?.use) throw { code: 'no_claude' };
      api = api || await window.claude.use('room');
      if (!api) throw { code: 'no_room' };
      if (room) await leave(true);
      room = await api.join('ll-' + c.toLowerCase());
      code = c; host = asHost;
      if (!asHost) { st.rounds = []; st.matchAt = Date.now(); }
      st.pend = { me: null, opp: null }; st.opp = null; st.oppPeer = null;
      unsubs.push(room.onPeers(onPeers, e => status('bad', 'Room closed', explain(e.code))));
      unsubs.push(room.onConnection(ok => { if (!ok) setTimeout(() => { if (room && !room.connected()) status('busy', 'Reconnecting…', 'The link dropped for a moment.'); }, 2000); else render(); }));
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
    if (c === 'no_claude' || c === 'no_room') return 'Online battle needs this page open on claude.ai while signed in. Your opponent must be invited to Launch Logger: Share, then add their email.';
    if (c === 'not_permitted' || c === 'not_granted') return 'This account can’t join rooms on this page. Ask the owner to invite this email from the Share menu, then sign in with it.';
    if (c === 'limit_reached') return 'Too many rooms open right now. Leave one, or try again in a minute.';
    return 'The connection didn’t answer. Check the internet and try again.';
  }
  async function leave(quiet) {
    unsubs.forEach(u => { try { u(); } catch (e) {} }); unsubs = [];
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
      const q = window.qrcode(0, 'M'); q.addData(ART + '#room=' + code); q.make();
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
    el.querySelector('.wins').textContent = wins;
    return el;
  }
  function render(justWon) {
    if (!$('olVs')) return;
    if (!room) { if (!$('olLobby').hidden) return; $('olLobby').hidden = false; $('olRoom').hidden = true; return; }
    const r = st.rounds.filter(x => x.at >= st.matchAt || true), wm = r.filter(x => x.w === 'me').length, wo = r.filter(x => x.w === 'opp').length;
    const l = myLast(), me = { nm: myName(), bp: !!(LL() && LL().connected()), l: l ? { sp: l.sp } : null, best: myBest(), n: st.mine.length, avg: myAvg() };
    const vs = $('olVs'); vs.replaceChildren(card('me', me, wm, 'me' + (justWon === 'me' ? ' win' : '')), card('opp', st.opp, wo, justWon === 'opp' ? 'win' : ''));
    if (justWon) setTimeout(() => document.querySelectorAll('.olp.win').forEach(x => x.classList.remove('win')), 2500);
    const rb = $('olRound'); rb.replaceChildren();
    const t = document.createElement('b'), s = document.createElement('span');
    if (!st.opp) { t.textContent = 'Room ' + code; s.textContent = host ? 'Waiting for your opponent to scan the code.' : 'Waiting for the other player…'; }
    else if (st.pend.me && !st.pend.opp) { t.textContent = 'You ripped ' + fmt(st.pend.me.sp); s.textContent = 'Waiting for ' + st.opp.nm + '’s launch…'; }
    else if (st.pend.opp && !st.pend.me) { t.textContent = st.opp.nm + ' ripped ' + fmt(st.pend.opp.sp); s.textContent = 'Your launch decides the round.'; }
    else if (r.length) { const x = r[r.length - 1], d = Math.abs(x.me - x.opp); t.textContent = x.w === 'me' ? `You out-ripped them by ${fmt(d)}` : x.w === 'opp' ? `${st.opp.nm} out-ripped you by ${fmt(d)}` : 'Dead even'; s.textContent = `Round ${r.length} · ${fmt(x.me)} vs ${fmt(x.opp)}`; }
    else { t.textContent = 'Ready'; s.textContent = 'Launch together. The harder launch takes the round.'; }
    rb.append(t, s);
    const list = $('olRounds'); list.replaceChildren();
    if (!r.length) { const p = document.createElement('p'); p.className = 'mute'; p.style.margin = '0'; p.textContent = 'No rounds yet.'; list.append(p); }
    r.slice().reverse().slice(0, 30).forEach((x, i) => { const row = document.createElement('div'); row.className = 'shot'; const n = document.createElement('span'); n.className = 'n'; n.textContent = '#' + (r.length - i); const m = document.createElement('span'); m.className = 'm'; m.textContent = x.w === 'me' ? 'You win' : x.w === 'opp' ? (st.opp ? st.opp.nm : 'They') + ' wins' : 'Tie'; const v = document.createElement('span'); v.className = 'v'; v.textContent = fmt(x.me) + ' – ' + fmt(x.opp); row.append(n, m, v, document.createElement('span')); list.append(row); });
    const visitor = window.LLVisitor ? ' Your launches stay on this phone only.' : '';
    if (room && room.connected && room.connected()) status('ok', st.opp ? 'In room ' + code + ' with ' + st.opp.nm : 'In room ' + code, (me.bp ? '' : 'Connect your Battle Pass on Practice, then come back. ') + (st.others ? st.others + ' more watching. ' : '') + visitor);
  }

  /* ---------- buttons ---------- */
  function newCode() { let c = ''; const a = new Uint32Array(4); crypto.getRandomValues(a); a.forEach(v => c += ABC[v % ABC.length]); return c; }
  $('olHost').onclick = () => { st.rounds = []; st.matchAt = Date.now(); enter(newCode(), true); };
  $('olScan').onclick = () => { if (cam) return; startCam(); };
  $('olCamStop').onclick = () => { stopCam(); $('olCam').hidden = true; };
  $('olJoinForm').addEventListener('submit', e => { e.preventDefault(); enter($('olCodeIn').value, false); });
  $('olLeave').onclick = () => leave(false);
  $('olShowCode').onclick = () => hideCode(!$('olCodeBox').hidden);
  $('olReset').onclick = () => { st.matchAt = Date.now(); st.rounds = []; st.pend = { me: null, opp: null }; persist(); pushPresence(); render(); LL() && LL().toast('New match: rounds back to 0–0'); };
  $('olTest').onclick = () => { if (!room) return; pushPresence({ ping: Date.now() }); LL() && LL().toast(st.opp ? 'Link check sent to ' + st.opp.nm : 'Nobody else is in the room yet'); };
  // Battle Pass connects or drops: tell the other phone
  setInterval(() => { if (!room) return; const bp = !!(LL() && LL().connected()); if (bp !== st.bp) { st.bp = bp; pushPresence(); render(); } }, 2000);
  addEventListener('pagehide', () => { stopCam(); });

  // a code in the link (if the viewer passes it through), or a room this tab was in before a reload
  try { const m = (location.hash + location.search).match(/room=([A-Za-z0-9]{4})/); if (m) setTimeout(() => enter(m[1], false), 600); else { const sv = JSON.parse(sessionStorage.getItem('ll_online') || 'null'); if (sv && sv.code) setTimeout(() => enter(sv.code, false), 800); } } catch (e) {}

  window.LLOnline = { onLaunch, render: () => render() };
})();
