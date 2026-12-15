/* Rooms for the standalone copy, over Firebase Realtime Database.
   Same small interface as the claude.ai room, so online.js can use either one.
   A room has two seats, a and b. Each phone may only write the seat it holds,
   and the server empties a seat by itself when that phone disconnects.
   The settings below are public identifiers, not secrets; database.rules.json is what protects the data. */
(() => {
  const CONFIG = {
    apiKey: 'AIzaSyBwFOaJCwiy2Iru8H8mozZsR41hrKSois0',
    authDomain: 'launch-logger-321e8.firebaseapp.com',
    databaseURL: 'https://launch-logger-321e8-default-rtdb.firebaseio.com',
    projectId: 'launch-logger-321e8',
    appId: '1:247378303257:web:7f72b947f5c602716f0d88'
  };
  const SEATS = ['a', 'b'], STALE = 6 * 3600e3, WAIT = 15000;
  const fail = code => Object.assign(new Error(code), { code });
  const denied = e => /permission.?denied/i.test((e && (e.code || '')) + ' ' + (e && e.message || ''));
  const within = (p, ms, code) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(fail(code)), ms); })]).finally(() => clearTimeout(t)); };
  let app = null, auth = null, db = null;

  /* The database rules only know the basic fields, so the battle state (round, ready, mode, team damage)
     travels packed inside the launch id, which the rules allow as free text up to 64 characters. */
  const X = ['rd', 'ry', 'md', 'td', 'th', 'hr', 'ld'];
  function pack(p) {
    const o = { ...p }, l = p.l || {}; X.forEach(k => delete o[k]);
    const sid = String(l.id || '').replace(/[^A-Za-z0-9]/g, '').slice(-10);
    o.l = { id: [sid, ...X.map(k => Math.max(0, Math.round(+p[k] || 0)).toString(36))].join('~').slice(0, 64), sp: l.sp || 0 };
    return o;
  }
  function unpack(v) {
    const a = String(v.l && v.l.id || '').split('~'); if (a.length !== X.length + 1) return v;
    const o = { ...v, l: a[0] && v.l.sp ? { id: a[0], sp: v.l.sp } : null }; X.forEach((k, i) => { o[k] = parseInt(a[i + 1], 36) || 0; }); return o;
  }

  async function signIn() {
    const F = window.FBLite;
    if (!app) {
      app = F.initializeApp(CONFIG);
      auth = F.initializeAuth(app, { persistence: [F.browserLocalPersistence, F.inMemoryPersistence] });
      db = F.getDatabase(app);
    }
    await auth.authStateReady();
    if (!auth.currentUser) {
      try { await F.signInAnonymously(auth); }
      catch (e) { throw fail(/operation-not-allowed|admin-restricted|configuration-not-found/.test(e.code || '') ? 'guest_off' : 'offline'); }
    }
    return auth.currentUser.uid;
  }

  async function join(code, { host = false, resume = false, first = null } = {}) {
    const F = window.FBLite, me = await within(signIn(), WAIT, 'offline');
    F.goOnline(db);
    const roomRef = F.ref(db, 'rooms/' + code);
    let seat = null, last = first || {}, up = false, gone = false, claiming = null, snap = {}, lostT = 0;
    const offs = [], peersCbs = new Set(), connCbs = new Set(), errCbs = new Set();
    const seatRef = s => F.ref(db, `rooms/${code}/${s}`);
    const body = () => { const o = { uid: me, t: F.serverTimestamp() }; const p = pack(last); for (const k in p) if (p[k] != null) o[k] = p[k]; return o; };
    const mine = v => !!v && v.uid === me;
    const live = v => !!v && !!v.uid && Date.now() - (v.t || 0) < STALE;

    function claim(check) {
      if (claiming) return claiming;
      claiming = (async () => {
        let now;
        try { now = (await F.get(roomRef)).val() || {}; } catch (e) { throw fail(denied(e) ? 'rules' : 'offline'); }
        const others = SEATS.filter(s => live(now[s]) && !mine(now[s]));
        if (check && host && others.length) throw fail('code_taken');
        if (check && !host && !others.length) throw fail('empty_room');
        const held = SEATS.find(s => mine(now[s]));
        const order = held ? [held] : SEATS.filter(s => !others.includes(s)).sort((x, y) => (y === seat) - (x === seat));
        for (const s of order) {
          try { await F.onDisconnect(seatRef(s)).remove(); await F.set(seatRef(s), body()); seat = s; return; }
          catch (e) { if (!denied(e)) throw fail('offline'); }
        }
        // a free seat that still refuses us means the rules are missing or out of date
        throw fail(others.length >= 2 ? 'room_full' : 'rules');
      })().finally(() => { claiming = null; });
      return claiming;
    }
    const tell = () => { const peers = SEATS.filter(s => live(snap[s])).map(s => ({ peer: snap[s].uid, isMe: mine(snap[s]), kind: 'viewer', guest: true, presence: unpack(snap[s]) })); peersCbs.forEach(f => f({ peers })); };
    const stop = e => { if (gone) return; shut(); errCbs.forEach(f => f({ code: e.code || 'offline' })); };
    function shut() { gone = true; clearTimeout(lostT); offs.splice(0).forEach(f => f()); }
    async function back() { try { await claim(false); if (!gone) connCbs.forEach(f => f(true)); } catch (e) { if (e.code !== 'offline') stop(e); } }

    try {
      let ready = false;
      await within(new Promise(ok => offs.push(F.onValue(F.ref(db, '.info/connected'), s => {
        up = s.val() === true;
        if (!ready) { if (up) ok(); return; }
        if (up) back(); else connCbs.forEach(f => f(false));
      }))), WAIT, 'offline');
      await within(claim(!resume), WAIT, 'offline');
      ready = true;
      offs.push(F.onValue(roomRef, s => {
        snap = s.val() || {};
        // an old, half-dead connection can empty our seat after we came back: sit down again
        if (up && seat && !mine(snap[seat])) { clearTimeout(lostT); lostT = setTimeout(() => { if (!gone && up && !mine(snap[seat])) back(); }, 300); }
        tell();
      }, e => stop(fail(denied(e) ? 'rules' : 'offline'))));
    } catch (e) { shut(); F.goOffline(db); throw e; }

    return {
      async presence(p) { last = p; if (gone || !up || claiming) { if (claiming) { await claiming; if (!gone && up) await F.set(seatRef(seat), body()); } return; } await F.set(seatRef(seat), body()); },
      onPeers(f, err) { peersCbs.add(f); if (err) errCbs.add(err); setTimeout(() => peersCbs.has(f) && tell(), 0); return () => { peersCbs.delete(f); errCbs.delete(err); }; },
      onConnection(f) { connCbs.add(f); return () => connCbs.delete(f); },
      connected: () => up && !gone,
      async leave() {
        const was = gone; shut();
        if (!was && up && seat) { try { await within(F.remove(seatRef(seat)), 3000, 'offline'); } catch (e) {} }
        F.goOffline(db);
      }
    };
  }
  // the tournament page shares this sign-in and database
  async function open() { const uid = await within(signIn(), WAIT, 'offline'); window.FBLite.goOnline(db); return { F: window.FBLite, db, uid }; }
  window.LLFbRoom = { join, open };
})();
