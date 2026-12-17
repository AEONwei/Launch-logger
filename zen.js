/* Zen mode: a dark screen, one number, calm or lock-in music, and nothing else. It waits for a launch.
   It says your RPM (Voice button) and nothing else: no beeps, countdown, toasts or goals. Tap the screen to show the few controls; they fade by themselves.
   Launches are saved like any other. */
(() => {
  const $ = id => document.getElementById(id), LL = () => window.LL, cfg = () => LL().cfg;
  const fmt = n => Math.round(n).toLocaleString('en-US');
  let from = 'home', got = [], hide = 0, live = false;
  const on = () => { const e = $('tab-zen'); return !!(e && !e.hidden); };
  const sound = () => cfg().music === false ? 'off' : ['zen', 'lock', 'off'].includes(cfg().zen) ? cfg().zen : 'zen'; // the app's music switch covers Zen too
  // The connection light is always on screen: green Connected, amber while trying, red ring Disconnected with a Connect button
  let was = null;
  function link() {
    const c = __ll.conn, up = !!c.wr, t = $('cStatT').textContent, bad = $('cStat').className.includes('bad'), set = (id, v) => { if ($(id).textContent !== v) $(id).textContent = v; };
    if (was === false && up) tell('Battle Pass connected'); if (was && !up) { onUnload(); tell('Battle Pass disconnected'); }
    was = up; const again = !up && !c.picking && (c.next || /^Reconnecting/.test(t)), joining = !up && /^(Connecting|Finding)/.test(t);
    $('znConn').className = up ? 'ok' : again || joining || c.picking ? 'busy' : 'off';
    set('znStatT', up ? 'Connected' : again ? 'Disconnected. Reconnecting…' : joining ? 'Connecting…' : 'Disconnected');
    const tries = __ll.tries ? __ll.tries() : 0;
    set('znConnT', up ? '' : again && tries >= 2 ? 'Hold its button until it flashes green and orange.' : c.picking ? 'Pick BEYBLADE_TOOL01 from the list' : !again && !joining && bad ? (/^(Not connected|Disconnected)$/.test(t) ? 'Couldn’t connect. Turn it on and hold its button until it flashes green and orange.' : t) : '');
    set('znLink', c.dev ? 'Reconnect Battle Pass' : 'Connect Battle Pass');
  }
  function controls(stay) { const e = $('tab-zen'); e.classList.add('show'); clearTimeout(hide); if (!stay) hide = setTimeout(() => e.classList.remove('show'), 3500); ui(); }
  function ui() { const m = cfg().mute ? 'off' : sound(); document.querySelectorAll('#znSound button').forEach(b => b.setAttribute('aria-pressed', b.dataset.zn === m)); link(); }
  function num(t, c = '') { const n = $('znNum'); n.className = c; n.textContent = t; n.style.setProperty('--fit', t.length > 5 ? .78 : 1); if (c === 'in') { n.classList.remove('in'); void n.offsetWidth; n.classList.add('in'); } }
  // The number races from the last one up to the new one, swelling with the burst, and always lands on the exact RPM
  let roll = 0;
  const soft = () => document.documentElement.dataset.calm === 'on' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  function race(to) {
    cancelAnimationFrame(roll); const n = $('znNum'), p = Math.max(0, Math.min(1, (to - 4000) / 6500)), t0 = performance.now(), D = 720, a = Math.max(0, to * .12);
    if (soft()) { num(fmt(to), 'in'); return; }
    n.setAttribute('aria-live', 'off'); n.className = 'run'; n.style.setProperty('--fit', fmt(to).length > 5 ? .78 : 1); let shown = 0;
    const step = now => {
      const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3), after = (now - t0 - D) / 1100, wob = k < .85 ? Math.random() * 90 : 0;
      if (k < 1) { if (now - shown > 32) { shown = now; n.textContent = fmt(Math.min(to, a + (to - a) * e + wob)); } n.style.setProperty('--s', (.82 + (.18 + .06 + .08 * p) * e).toFixed(3)); n.style.setProperty('--g', (e * (.45 + .55 * p)).toFixed(3)); }
      else { if (shown !== -1) { shown = -1; n.setAttribute('aria-live', 'polite'); n.textContent = fmt(to); } const r = Math.max(0, 1 - after), q = r * r; n.style.setProperty('--s', (1 + (.06 + .08 * p) * q).toFixed(3)); n.style.setProperty('--g', ((.45 + .55 * p) * q).toFixed(3)); if (!r) return; }
      roll = requestAnimationFrame(step);
    }; roll = requestAnimationFrame(step); setTimeout(() => { if (got[got.length - 1] === to && n.className === 'run') n.textContent = fmt(to); }, D + 60);
  }
  function still() { cancelAnimationFrame(roll); const n = $('znNum'); n.setAttribute('aria-live', 'polite'); n.style.setProperty('--s', 1); n.style.setProperty('--g', 0); if (got.length && n.className === 'run') n.textContent = fmt(got[got.length - 1]); }
  // The launches before the big number, newest first. It shows as many as fit above the connection light.
  const times = () => cfg().zentimes !== false, clock = (s, sec) => (s.est ? 'about ' : '') + new Date(s.t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', ...(sec && !s.est ? { second: '2-digit' } : {}) });
  let shown = '', latest = null;
  function list(fresh) {
    if (!on()) return; const el = $('znList'), all = LL().shots.filter(s => !s.warm && !s.bad && !s.half && s.player !== 2 && s.sp > 0), l = []; for (let i = all.length - 1; i >= 0 && l.length < 60; i--) { if (l.length ? l[l.length - 1].t - all[i].t > 9e5 : Date.now() - all[i].t > 9e5 && !got.length) break; l.push(all[i]); }
    const best = Math.max(...l.map(s => s.sp)), prev = got.length && l[0] && l[0].sp === got[got.length - 1] ? l.slice(1) : l, wide = innerHeight <= 480;
    const tl = $('znTime'), low = $('znNum').offsetTop + $('znNum').offsetHeight, tt = times() && got.length && latest ? clock(latest, true) : ''; tl.style.top = low + (wide ? 4 : 10) + 'px'; if (tl.textContent !== tt) tl.textContent = tt;
    let n = Math.max(2, Math.min(5, Math.floor(innerWidth / (times() ? 165 : 130)))); if (!wide) { const a = low + (tt ? 40 : 14), b = $('znConn').offsetTop - 14; el.style.top = a + 'px'; n = Math.max(0, Math.min(6, Math.floor((b - a) / 30))); }
    const v = prev.slice(0, n), key = v.map(s => s.id).join() + best + times(); if (key === shown && !fresh) return; shown = key;
    el.innerHTML = v.map((s, i) => `<li${fresh && !i ? ' class="in"' : ''}><span>${fmt(s.sp)}</span><i><u style="width:${Math.round(100 * s.sp / best)}%"></u></i><small>${s.sp === best ? 'Best' : ''}</small>${times() ? `<time>${clock(s).replace('about ', '~')}</time>` : ''}</li>`).join('');
  }
  addEventListener('resize', () => setTimeout(list, 60));
  const voice = () => cfg().zenvoice !== false;
  let sayT = 0; function tell(t) { clearTimeout(sayT); if (voice()) sayT = setTimeout(() => { if (on() && voice()) LL().sayZen(t); }, 350); }
  function hush() { clearTimeout(sayT); try { speechSynthesis.cancel(); } catch (e) {} }
  // iPhones only let a page speak after a tap has started speech once
  function prime() { if (!voice() || cfg().mute) return; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {} }
  const fx = () => window.LLZenFx;
  function mood() { const l = sound() === 'lock'; $('tab-zen').classList.toggle('znlock', l); if (fx()) { fx().mood(sound()); fx().show(live && cfg().zenfx !== false); } const b = $('znFxB'); b.textContent = cfg().zenfx === false ? 'Energy off' : 'Energy on'; b.setAttribute('aria-pressed', cfg().zenfx !== false); const v = $('znVoice'), vo = voice() && !cfg().mute; v.textContent = vo ? 'Voice on' : 'Voice off'; v.setAttribute('aria-pressed', vo); $('znTimes').textContent = times() ? 'Times on' : 'Times off'; $('znTimes').setAttribute('aria-pressed', times()); }
  let keep = false, back = false; // looking at your scores and coming back carries on the same run
  function enter() { if (live) return ui(); live = true; was = null; got = back ? got : []; back = keep = false; still(); if (got.length) num(fmt(got[got.length - 1])); else num('0', 'wait'); mood(); shown = ''; setTimeout(list, 0); document.body.classList.add('zenning'); controls(); if (window.LLMusic) LLMusic.zone(false); }
  function leave() { // called whenever another page opens
    if (!live) return; live = false; hush(); still(); if (fx()) { fx().load(false); fx().show(false); } clearTimeout(hide); $('tab-zen').classList.remove('show'); document.body.classList.remove('zenning'); if (window.LLMusic) LLMusic.zone(false);
    if (got.length && !keep) { const n = window.LLTrain ? LLTrain.count().real : 0, over = n >= (cfg().cap || 200); LL().toast(`${got.length} launch${got.length > 1 ? 'es' : ''} · best ${fmt(Math.max(...got))} · average ${fmt(got.reduce((a, x) => a + x, 0) / got.length)}${over ? `. ${n} today, time to rest` : ''}`); }
  }
  function onLoad() { if (!on()) return false; still(); $('znNum').className = 'charge'; if (fx()) fx().load(true); if (window.LLMusic) LLMusic.zone(true); return true; } // Bey on: the last number dims and the music closes in
  function onUnload() { if (!on()) return; if ($('znNum').className === 'charge') $('znNum').className = 'wait'; if (fx()) fx().load(false); if (window.LLMusic) LLMusic.zone(false); }
  function onLaunch(s) { got.push(s.sp); latest = s; if (fx()) fx().burst(s.sp); race(s.sp); list(true); tell(String(s.sp)); if (window.LLMusic) { LLMusic.zone(false); if (sound() !== 'off') LLMusic.bowl(); } }
  function miss() { if (on()) { still(); num('—', 'wait'); tell('Misread'); } } // a sensor misread has no number worth showing
  $('tab-zen').addEventListener('click', e => {
    const b = e.target.closest('[data-zn]'); if (!b) { const s = $('tab-zen').classList.contains('show'); if (s) { clearTimeout(hide); $('tab-zen').classList.remove('show'); } else controls(); return; }
    const k = b.dataset.zn;
    if (k === 'exit') { LL().go(from === 'zen' ? 'home' : from); return; }
    if (k === 'link') { b.disabled = true; setTimeout(() => { b.disabled = false; }, 1500); if (!__ll.conn.wr) $('btnConnect').click(); link(); return; }
    if (k === 'scores') { keep = true; LLScores.open(true); return; }
    if (k === 'voice') { const was = voice() && !cfg().mute; cfg().zenvoice = !was; LL().saveCfg(); if (was) hush(); else { if (cfg().mute) LL().setMute(false); LL().sayZen('Voice on'); } mood(); controls(); return; }
    if (k === 'times') { cfg().zentimes = !times(); LL().saveCfg(); mood(); list(); controls(); return; }
    if (k === 'fx') { cfg().zenfx = cfg().zenfx === false; LL().saveCfg(); mood(); controls(); return; }
    cfg().zen = k; if (k !== 'off') cfg().music = true; LL().saveCfg(); if (k !== 'off' && cfg().mute) LL().setMute(false); mood(); controls();
  });
  document.addEventListener('click', e => { const b = e.target.closest('[data-go=zen]'); if (b) { const s = b.closest('section'); from = s ? s.id.replace('tab-', '') : 'home'; prime(); if (!b.closest('.home')) LL().go('zen'); } }, true);
  document.addEventListener('keydown', e => { if (on() && e.key === 'Escape') LL().go(from); });
  setInterval(() => { if (on()) { link(); list(); } }, 500);
  window.LLZen = { resume() { back = keep; LL().go('zen'); }, on, enter, leave, onLoad, onUnload, onLaunch, miss, track: () => on() && sound() !== 'off' ? sound() === 'lock' ? 'lockin' : 'zen' : null };
  if (on()) enter();
})();
