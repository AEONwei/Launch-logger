/* Zen mode: a dark screen, one number, calm or lock-in music, and nothing else. It waits for a launch.
   No voice, beeps, countdown, toasts or goals. Tap the screen to show the few controls; they fade by themselves.
   Launches are saved like any other. */
(() => {
  const $ = id => document.getElementById(id), LL = () => window.LL, cfg = () => LL().cfg;
  const fmt = n => Math.round(n).toLocaleString('en-US');
  let from = 'home', got = [], hide = 0, live = false;
  const on = () => { const e = $('tab-zen'); return !!(e && !e.hidden); };
  const sound = () => ['zen', 'lock', 'off'].includes(cfg().zen) ? cfg().zen : 'zen';
  // While the Battle Pass isn't connected, its status and the Connect button stay on screen. They never fade with the other controls.
  let was = null, okT = 0;
  function link() {
    const c = __ll.conn, up = !!c.wr, box = $('znConn'), t = $('cStatT').textContent, bad = $('cStat').className.includes('bad');
    if (was === false && up) { okT = Date.now() + 2500; setTimeout(link, 2600); }
    if (was && !up && window.LLMusic) LLMusic.zone(false);
    was = up; const ok = up && Date.now() < okT; box.hidden = up && !ok; box.classList.toggle('ok', ok); if (box.hidden) return;
    const again = !up && !c.picking && (c.next || /^Reconnecting/.test(t));
    const m = ok ? 'Battle Pass connected' : c.picking ? 'Pick BEYBLADE_TOOL01 from the list' : again ? 'Battle Pass disconnected. Reconnecting…' : /^(Connecting|Finding)/.test(t) ? t : bad ? (/^(Not connected|Disconnected)$/.test(t) ? 'Couldn’t connect. Turn it on and hold its button until it flashes green and orange.' : t) : '';
    if ($('znConnT').textContent !== m) $('znConnT').textContent = m;
    const l = c.dev ? 'Reconnect Battle Pass' : 'Connect Battle Pass'; if ($('znLink').textContent !== l) $('znLink').textContent = l;
  }
  function controls(stay) { const e = $('tab-zen'); e.classList.add('show'); clearTimeout(hide); if (!stay) hide = setTimeout(() => e.classList.remove('show'), 3500); ui(); }
  function ui() { const m = cfg().mute ? 'off' : sound(); document.querySelectorAll('#znSound button').forEach(b => b.setAttribute('aria-pressed', b.dataset.zn === m)); link(); }
  function num(t, c = '') { const n = $('znNum'); n.className = c; n.textContent = t; n.style.setProperty('--fit', t.length > 5 ? .78 : 1); if (c === 'in') { n.classList.remove('in'); void n.offsetWidth; n.classList.add('in'); } }
  function enter() { if (live) return ui(); live = true; was = null; got = []; num('0', 'wait'); document.body.classList.add('zenning'); controls(); if (window.LLMusic) LLMusic.zone(false); }
  function leave() { // called whenever another page opens
    if (!live) return; live = false; clearTimeout(hide); $('tab-zen').classList.remove('show'); document.body.classList.remove('zenning'); if (window.LLMusic) LLMusic.zone(false);
    if (got.length) { const n = window.LLTrain ? LLTrain.count().real : 0, over = n >= (cfg().cap || 200); LL().toast(`${got.length} launch${got.length > 1 ? 'es' : ''} · best ${fmt(Math.max(...got))} · average ${fmt(got.reduce((a, x) => a + x, 0) / got.length)}${over ? `. ${n} today, time to rest` : ''}`); }
  }
  function onLoad() { if (!on()) return false; if (got.length) $('znNum').className = 'wait'; if (window.LLMusic) LLMusic.zone(true); return true; } // Bey on: the last number dims and the music closes in
  function onUnload() { if (on() && window.LLMusic) LLMusic.zone(false); }
  function onLaunch(s) { got.push(s.sp); num(fmt(s.sp), 'in'); if (window.LLMusic) { LLMusic.zone(false); if (sound() !== 'off') LLMusic.bowl(); } }
  function miss() { if (on()) num('—', 'wait'); } // a sensor misread has no number worth showing
  $('tab-zen').addEventListener('click', e => {
    const b = e.target.closest('[data-zn]'); if (!b) { const s = $('tab-zen').classList.contains('show'); if (s) { clearTimeout(hide); $('tab-zen').classList.remove('show'); } else controls(); return; }
    const k = b.dataset.zn;
    if (k === 'exit') { LL().go(from === 'zen' ? 'home' : from); return; }
    if (k === 'link') { b.disabled = true; setTimeout(() => { b.disabled = false; }, 1500); if (!__ll.conn.wr) $('btnConnect').click(); link(); return; }
    cfg().zen = k; LL().saveCfg(); if (k !== 'off' && cfg().mute) LL().setMute(false); controls();
  });
  document.addEventListener('click', e => { const b = e.target.closest('[data-go=zen]'); if (b) { const s = b.closest('section'); from = s ? s.id.replace('tab-', '') : 'home'; if (!b.closest('.home')) LL().go('zen'); } }, true);
  document.addEventListener('keydown', e => { if (on() && e.key === 'Escape') LL().go(from); });
  setInterval(() => { if (on()) link(); }, 500);
  window.LLZen = { on, enter, leave, onLoad, onUnload, onLaunch, miss, track: () => on() && sound() !== 'off' ? sound() === 'lock' ? 'lockin' : 'zen' : null };
  if (on()) enter();
})();
