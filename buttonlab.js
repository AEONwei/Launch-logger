// Button sandbox: find out what the Battle Pass sends when its button (under the light) is
// pressed, then map that signal to an action in the app. Read-only: it only ever sends 0x51
// (status), which the app already sends on every connect.
(() => {
  const $ = id => document.getElementById(id);
  const hex = p => Array.from(p, b => b.toString(16).padStart(2, '0')).join(' ');
  const KNOWN = new Set([0xa0, 0xb0, 0xb1, 0xb2, 0xb3, 0xb4, 0xb5, 0xb6, 0xb7, 0x70, 0x71, 0x72, 0x73]);
  // header bytes that change for known reasons: 3 bit 0x04 = bey attached, 4 = battery, 9–10 = launch counter
  const sig = p => Array.from(p).map((b, i) => i === 3 ? b & ~0x04 : i === 4 || i === 9 || i === 10 ? 0 : b).join(',');
  let W = null, poll = null, lastHead = null, lastFire = 0, sw = null, swCount = 0;

  function lab(cls, txt) { const li = document.createElement('li'); li.className = cls; li.textContent = txt; const ul = $('bxLog'); ul.prepend(li); while (ul.children.length > 60) ul.lastChild.remove(); }
  const rel = t => W ? ((t - W.t0) / 1000).toFixed(1) + 's' : new Date().toLocaleTimeString();

  // every page the Battle Pass sends comes through here first
  function onPage(p) {
    const now = performance.now();
    if (W) W.pages.push({ t: now, p: Array.from(p) });
    let signal = null;
    if (!KNOWN.has(p[0])) signal = `new message type ${p[0].toString(16)}`;
    if (p[0] === 0xa0) {
      // the launcher switch: byte 3 bit 0x04 is set while a Bey presses it
      const on = !!(p[3] & 4);
      if (sw !== null && on !== sw) { if (on) swCount++; if (W) lab('mark', `${rel(now)} launcher switch ${on ? 'PRESSED (Bey in)' : 'released (Bey out)'}`);
        if (on && !W && (LL.cfg.loadAction || 'none') !== 'none' && now - lastFire > 1500) { lastFire = now; run(LL.cfg.loadAction); } }
      sw = on; swUI();
      if (lastHead) { const changed = []; p.forEach((b, i) => { if (b !== lastHead[i]) changed.push(i); });
        const odd = sig(p) !== sig(lastHead);
        if (W && changed.length) lab(odd ? 'hot' : '', `${rel(now)} status changed: byte${changed.length > 1 ? 's' : ''} ${changed.join(', ')}${odd ? '  ← not battery, launch or bey-loaded' : ''}${changed.includes(3) ? `  (mode flag ${p[3] & 0x10 ? 'ALT' : 'normal'}, bey ${p[3] & 4 ? 'on' : 'off'})` : ''}`);
        if (odd) signal = signal || `status bytes ${changed.filter(i => i !== 4 && i !== 9 && i !== 10).join(', ')} changed`; }
      lastHead = Array.from(p);
    }
    if (W && !KNOWN.has(p[0])) lab('hot', `${rel(now)} ${signal}: ${hex(p)}`);
    if (signal) fire(signal, now);
  }
  function fire(why, now) {
    if (W) { W.signals.push({ t: now, why }); lab('hot', `${rel(now)} ⚡ possible button signal (${why})`); }
    const act = (window.LL && LL.cfg.btnAction) || 'none';
    if (W || act === 'none' || now - lastFire < 1500) return; lastFire = now; run(act);
  }
  function run(act) {
    const click = id => { const e = $(id); if (e && !e.hidden && !e.disabled) { e.click(); return true; } return false; };
    if (window.LL) LL.beep(1500, .08);
    ({ countdown: () => window.LL && LL.countdown && LL.countdown(),
      fight: () => click('bStart'), limit: () => click('bLimit') || click('bAscend'), bankai: () => click('bAscend'),
      music: () => window.LLMusic && LLMusic.toggle(), sync: () => click('btnSync'),
      speed: () => click('ptStart') || click('ptStop') }[act] || (() => {}))();
  }

  function swUI() { const el = $('bxSwitch'); if (!el) return; el.className = 'bxsw' + (sw ? ' on' : '');
    el.innerHTML = sw === null ? '<i></i>Launcher switch: waiting for status…' : `<i></i>Launcher switch: <b>${sw ? 'PRESSED · Bey in' : 'released · empty'}</b> · pressed ${swCount} time${swCount === 1 ? '' : 's'}`; }
  function start() {
    if (!window.LL || !LL.connected()) { $('bxNote').textContent = 'Connect the Battle Pass first (Practice → Connect).'; return; }
    W = { t0: performance.now(), pages: [], marks: [], signals: [] }; $('bxLog').innerHTML = '';
    $('bxStart').hidden = true; $('bxStop').hidden = false; $('bxMark').hidden = false; $('bxOut').hidden = false; $('bxResult').hidden = true;
    $('bxNote').textContent = 'Watching. To test the launcher switch, just load and unload a Bey: the light above turns on while it’s pressed. For the button under the light: wait 5 seconds, then short-press it. After each press, tap “I pressed it”. Do it 3 times. Don’t hold it down: a long press turns the Pass off.';
    lab('', `${rel(performance.now())} watching started, asking for status every second`);
    poll = setInterval(() => LL.write(0x51).catch(() => {}), 1000);
  }
  function mark() { if (!W) return; const now = performance.now(); W.marks.push(now); lab('mark', `${rel(now)} ● you pressed it`); LL.beep(900, .05); }
  function stop() {
    if (!W) return; clearInterval(poll); poll = null; const w = W; W = null;
    $('bxStart').hidden = false; $('bxStop').hidden = true; $('bxMark').hidden = true; $('bxStart').textContent = 'Watch again';
    // a press "shows up" if a signal landed within 3 seconds after one of your marks
    const hits = w.marks.filter(m => w.signals.some(s => s.t >= m - 1000 && s.t <= m + 3000));
    const around = w.marks.map(m => w.pages.filter(x => x.t >= m - 1500 && x.t <= m + 3000).length);
    let v;
    if (!w.marks.length) v = 'You didn’t mark any presses, so there’s nothing to compare. Run it again and tap “I pressed it” after each press.';
    else if (hits.length >= Math.max(1, Math.ceil(w.marks.length * .6))) v = `Found it. ${hits.length} of ${w.marks.length} presses produced a signal the app can see. You can map the button below.`;
    else if (w.signals.length) v = `Some signals appeared, but they didn’t line up with your presses (${hits.length} of ${w.marks.length}). It may be noise. Try again with presses spaced 5 seconds apart.`;
    else v = `No change was seen when you pressed it (${around.join(', ')} message${around.length === 1 ? '' : 's'} around each press, all ordinary status). The button seems to only work on the device itself, like power and the light, and doesn’t tell the app. It can’t be mapped this way.`;
    $('bxResult').textContent = v; $('bxResult').hidden = false; $('bxMap').hidden = !hits.length && !(window.LL && LL.cfg.btnAction && LL.cfg.btnAction !== 'none');
    $('bxNote').textContent = 'Done.';
  }
  // when mapped, keep a light status poll going so presses are noticed even outside the sandbox
  setInterval(() => { if (!W && window.LL && !(LL.busy && LL.busy()) && LL.connected() && ((LL.cfg.btnAction || 'none') !== 'none' || (LL.cfg.loadAction || 'none') !== 'none')) LL.write(0x51).catch(() => {}); }, 1500);

  document.addEventListener('click', e => { const id = e.target.id; if (id === 'bxStart') start(); if (id === 'bxStop') stop(); if (id === 'bxMark') mark(); if (id === 'bxTry') run($('bxAct').value); });
  document.addEventListener('change', e => { if (e.target.id === 'bxAct' && window.LL) { LL.cfg.btnAction = e.target.value; LL.saveCfg(); } if (e.target.id === 'bxLoadAct' && window.LL) { LL.cfg.loadAction = e.target.value; LL.saveCfg(); } });
  addEventListener('load', () => { swUI(); const l = $('bxLoadAct'); if (l && window.LL) l.value = LL.cfg.loadAction || 'none'; const s = $('bxAct'); if (s && window.LL) { s.value = LL.cfg.btnAction || 'none'; if ((LL.cfg.btnAction || 'none') !== 'none') $('bxMap').hidden = false; } });
  window.LLBTN = { onPage };
})();
