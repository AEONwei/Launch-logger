/* Diagnostics: finds out why the Battle Pass disconnects.
   The check changes one thing at a time: sit idle, sit idle while the app keeps asking for a status, then launch.
   Keep awake sends the same harmless status request (0x51) the app already uses when it connects. */
(() => {
  const $ = id => document.getElementById(id), LL = () => window.LL, C = () => __ll.conn, up = () => !!(C().wr);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const T = { idle: 180e3, every: 15e3, launches: 5, after: 6e3, launchMax: 180e3 };
  const dur = s => s == null ? '—' : s < 60 ? Math.round(s) + ' s' : s < 3600 ? Math.floor(s / 60) + ' min' + (s % 60 >= 1 ? ' ' + Math.round(s % 60) + ' s' : '') : Math.floor(s / 3600) + ' h ' + Math.round(s % 3600 / 60) + ' min';
  const clock = t => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' });
  const open = () => !$('tab-diag').hidden;
  let run = null, ping = { at: 0, sent: 0, failed: 0, ok: 0 }, sure = false;

  /* ---------- keep awake ---------- */
  const awake = () => run && run.step !== 'done' ? run.step === 'ping' : !!LL().cfg.keepAwake;
  async function beat() {
    if (!awake() || !LL().connected() || C().attached) return; const now = Date.now(), gap = run && run.step === 'ping' ? run.every : T.every;
    if (now - Math.max(C().heard || 0, ping.at, C().upAt || 0) < gap) return; ping.at = now; ping.sent++;
    try { await LL().write(0x51); } catch (e) { ping.failed++; return; }
    setTimeout(() => { if ((C().heard || 0) >= now) ping.ok++; }, 1500);
  }

  /* ---------- the check ---------- */
  function say(t) { LL().say(t); }
  function begin() { run = { step: '', next: 'idle', t0: Date.now(), res: {}, every: T.every, launches: 0 }; ping = { at: 0, sent: 0, failed: 0, ok: 0 }; go('idle'); }
  function go(step) {
    run.next = step; run.launches = 0; run.lastShot = 0;
    if (!up()) { run.step = 'wait'; run.since = Date.now(); render(); return; }
    run.step = step; run.t = Date.now(); const s = ping.sent, o = ping.ok; run.p0 = [s, o];
    if (step === 'ping') { const d = run.res.idle.after; run.every = Math.max(1000, Math.min(T.every, d * 1000 / 3)); run.len = Math.min(T.idle, Math.max(T.idle / 3, d * 1000 * 1.6)); } else run.len = step === 'idle' ? T.idle : T.launchMax;
    say(step === 'launch' ? `Now launch ${T.launches} times, like normal.` : step === 'ping' ? 'Again. Leave it still.' : 'Take the Bey out, put the launcher down and leave it still.'); render();
  }
  function end(step, r) {
    run.res[step] = r; const R = run.res;
    if (step === 'idle') go(r.drop ? 'ping' : 'launch'); else if (step === 'ping') go('launch'); else finish();
  }
  function finish() {
    run.step = 'done'; const R = run.res, v = verdict(R); if (v.k === 'sleep') { LL().cfg.keepAwake = true; LL().saveCfg(); }
    put('ll_diag', [{ t: run.t0, k: v.k, res: R, bat: C().battery ?? null }, ...read('ll_diag', [])].slice(0, 10)); say('Check finished. ' + v.h); render();
  }
  function verdict(R) {
    const i = R.idle || {}, p = R.ping, l = R.launch || {};
    if (i.drop && p && !p.drop) return { k: 'sleep', h: 'It goes to sleep when it sits idle', b: `It let go after ${dur(i.after)} of sitting still, and stayed connected when the app kept checking in with it. Keep awake is now on to stop that. Play as normal, and look at Today below to see if the drops stop.` };
    if (i.drop && p && p.drop) return { k: 'power', h: 'It drops even while the app checks in', b: 'So it isn’t just sleeping. Try these one at a time, then run the check again: fresh AAA batteries, close BeyGear and BeyMate completely, then turn your iPhone’s Bluetooth off and on.' };
    if (l.drop) return { k: 'launch', h: 'It drops when you launch', b: `It was fine sitting still, and let go ${l.n ? 'after launch ' + l.n : 'before a launch was recorded'}. That points to the batteries or the fit. Put in fresh AAA batteries and check they sit tight, and click the Battle Pass firmly onto the launcher.` };
    if (!l.n) return { k: 'part', h: 'It stayed connected sitting still', b: 'No launches came through in the last part, so launching wasn’t tested. Run the check again and launch when it asks.' };
    return { k: 'fine', h: 'It stayed connected the whole time', b: 'Nothing here makes it drop. If it happens at tournaments, the crowd of other Bluetooth devices may be the reason. Run this check at the venue, with your phone close to the launcher.' };
  }
  function tick() {
    beat(); if (!run || run.step === 'done') { if (open()) live(); return; }
    const now = Date.now();
    if (document.hidden) { run.hid = true; return; }
    if (run.hid) { run.hid = false; if (run.step !== 'wait') { run.note = 'You left this page, so this part started again.'; go(run.step); return; } }
    if (run.step === 'wait') { if (up() && now - (C().upAt || 0) > 1500) { const n = run.next; if (n === 'launch') run.relinked = true; go(n); } else if (open()) live(); return; }
    if (run.step === 'launch') { if (run.launches >= T.launches && now - run.lastShot > T.after) end('launch', { n: run.launches }); else if (now - run.t > run.len) end('launch', { n: run.launches }); }
    else if (C().attached) { if (!run.held) { run.held = true; run.note = 'Take the Bey out for this part. The timer starts again when it’s out.'; render(); } run.t = now; }
    else { if (run.held) { run.held = false; run.note = ''; render(); } if (now - run.t > run.len) end(run.step, { drop: false, secs: run.len / 1000, sent: ping.sent - run.p0[0], ok: ping.ok - run.p0[1] }); }
    if (open()) live();
  }
  setInterval(tick, 500);

  /* ---------- what index.html tells us ---------- */
  function onDrop(d) {
    if (!run || run.step === 'done' || run.step === 'wait') { if (open()) render(); return; }
    const s = run.step, after = Math.round((Date.now() - run.t) / 1000); if (document.hidden || d.away) { run.hid = true; return; }
    run.note = ''; end(s, s === 'launch' ? { drop: true, n: run.launches, after } : { drop: true, after, sent: ping.sent - run.p0[0], ok: ping.ok - run.p0[1] });
  }
  function onLaunch() {
    if (!run || run.step === 'done') return; run.lastShot = Date.now(); if (run.step === 'launch') { run.launches++; if (open()) render(); } else if (run.step !== 'wait') { run.note = 'That was a launch, so the timer started again. Leave it still for this part.'; run.t = Date.now(); if (open()) render(); }
  }

  /* ---------- page ---------- */
  const PARTS = [['idle', 'Sit still', 'Bey out, launcher down, hands off.'], ['ping', 'Sit still, kept awake', 'Same again, but the app checks in with it.'], ['launch', 'Launch', `${T.launches} normal launches.`]];
  function drops() { return read('ll_drops', []); }
  function today() { const k = new Date().toDateString(); return drops().filter(d => new Date(d.t).toDateString() === k); }
  // today as one bar: filled while connected, a gap and a mark at each drop
  function strip(d) {
    const now = Date.now(), seg = d.filter(x => x.up).map(x => [x.t - x.up * 1000, x.t]); if (up() && C().upAt) seg.push([C().upAt, now]); if (!seg.length) return ''; const a = Math.min(...seg.map(s => s[0])), b = Math.max(now, a + 60e3), W = 320, x = t => W * (t - a) / (b - a);
    return `<svg viewBox="0 0 ${W} 30" width="100%" height="30" preserveAspectRatio="none" role="img" aria-label="Connected time today, with ${d.length} drops"><rect class="dt" x="0" y="11" width="${W}" height="10" rx="3"/>${seg.map(s => `<rect class="du" x="${x(s[0])}" y="11" width="${Math.max(1.5, x(s[1]) - x(s[0]))}" height="10"/>`).join('')}${d.map(q => `<rect class="dx" x="${Math.min(W - 2, x(q.t))}" y="4" width="2" height="24"/>`).join('')}</svg><div class="dgax"><span>${clock(a).replace(/:\d\d /, ' ')}</span><span>Now</span></div>`;
  }
  function doing(d) { return d.away ? 'App in the background or screen off' : d.loaded ? 'Bey loaded' : d.idle == null ? 'No launches since it connected' : d.idle <= 5 ? 'Right after a launch' : dur(d.idle) + ' after a launch'; }
  function report() {
    const c = C(); return 'LAUNCH LOGGER DIAGNOSTICS\n' + JSON.stringify({ v: ($('verTag') || {}).textContent, now: Date.now(), ua: navigator.userAgent.slice(0, 160), connected: up(), upFor: up() && c.upAt ? Math.round((Date.now() - c.upAt) / 1000) : null, battery: c.battery ?? null, keepAwake: !!LL().cfg.keepAwake, ping, checks: read('ll_diag', []), drops: drops().slice(-60), steps: __ll.steps ? __ll.steps() : [] });
  }
  function live() {
    const c = C(), on = up(), set = (id, v) => { const e = $(id); if (e && e.textContent !== v) e.textContent = v; }; if (!$('dgLight')) return;
    $('dgLight').className = on ? 'ok' : c.active || c.next ? 'busy' : 'off'; set('dgState', on ? 'Connected' : c.active || c.next ? 'Trying to connect…' : 'Not connected'); $('dgConn').hidden = on;
    set('dgUp', on && c.upAt ? dur((Date.now() - c.upAt) / 1000) : '—'); set('dgHeard', on && c.heard ? dur((Date.now() - c.heard) / 1000) + ' ago' : '—'); set('dgBat', c.battery != null ? 'About ' + c.battery + '%' : '—');
    if (run && run.step !== 'done' && $('dgLeft')) { const s = run.step; set('dgLeft', s === 'wait' ? 'Waiting for it to reconnect' : s === 'launch' ? `${Math.min(run.launches, T.launches)} of ${T.launches}` : dur(Math.max(0, Math.ceil((run.len - (Date.now() - run.t)) / 1000)))); const b = $('dgBar'); if (b) b.style.width = (s === 'wait' ? 0 : s === 'launch' ? 100 * Math.min(1, run.launches / T.launches) : 100 * Math.min(1, (Date.now() - run.t) / run.len)) + '%'; }
  }
  function checkPanel() {
    if (!run || run.step === 'done') {
      const last = read('ll_diag', [])[0], v = run ? verdict(run.res) : last ? verdict(last.res) : null;
      return `<div class="panel"><h2>Find out why it drops</h2>${v ? `<div class="dgver"><b>${v.h}</b><p>${v.b}</p>${last ? `<small>Checked ${new Date(last.t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</small>` : ''}</div>` : '<p class="scnote">This takes 4 to 10 minutes. Connect first, then keep this page open with the screen on.</p>'}<button class="pri dgbig" data-dg="start">${v ? 'Run the check again' : 'Start the check'}</button></div>`;
    }
    const s = run.step === 'wait' ? run.next : run.step, ix = PARTS.findIndex(p => p[0] === s);
    return `<div class="panel"><h2>Checking</h2><ol class="dgparts">${PARTS.map(([k, n, d], i) => { const r = run.res[k], st = r ? r.drop ? 'Dropped after ' + dur(r.after) : 'Stayed connected' : k === s ? d : k === 'ping' && ix > 1 ? 'Not needed' : ''; return `<li class="${k === s ? 'on' : r ? r.drop ? 'bad' : 'good' : ''}"><b>${n}</b><span>${st}</span></li>`; }).join('')}</ol>
      <div class="dgleft" id="dgLeft"></div><div class="dgbar"><i id="dgBar"></i></div>${run.step === 'wait' ? '<p class="scnote">If it doesn’t come back, hold its button until it flashes green and orange, then tap Connect.</p>' : ''}${run.note ? `<p class="scnote">${esc(run.note)}</p>` : ''}<div class="row">${run.step === 'launch' ? '<button class="small" data-dg="skip">Finish without launching</button>' : ''}<button class="small" data-dg="stop">Stop the check</button></div></div>`;
  }
  function render() {
    const el = $('dgBox'); if (!el || !open()) return; const d = today(), all = drops();
    el.innerHTML = `<div class="panel"><div class="dghead"><i id="dgLight"></i><b id="dgState"></b><button class="small" id="dgConn" data-dg="conn">Connect</button></div><div class="dgst"><span><small>Connected for</small><b id="dgUp"></b></span><span><small>Last signal</small><b id="dgHeard"></b></span><span><small>Battery</small><b id="dgBat"></b></span></div></div>
      ${checkPanel()}
      <div class="panel"><label class="dgsw"><span><b>Keep awake</b><small>Checks in with the Battle Pass every 15 seconds so it doesn’t fall asleep. Uses a little more of its battery.</small></span><input type="checkbox" id="dgAwake"${LL().cfg.keepAwake ? ' checked' : ''}></label></div>
      <div class="panel"><h2>Today</h2>${d.length ? `<p class="scnote" style="margin-top:0">${d.length} drop${d.length > 1 ? 's' : ''}. The bar is filled while it was connected, and each line is a drop.</p>` : `<p class="scnote" style="margin-top:0">No drops today.</p>`}${strip(d)}
      ${d.length ? `<div class="dgl">${[...d].reverse().slice(0, 12).map(x => `<div><b>${clock(x.t)}</b><span>${doing(x)}<small>Had been connected ${dur(x.up)}${x.bat != null ? ', battery about ' + x.bat + '%' : ''}</small></span></div>`).join('')}</div>` : ''}</div>
      <div class="panel"><h2>Send it to Claude</h2><p class="scnote" style="margin-top:0">Copies the drops, check results and connection log. Paste it in the chat.</p><div class="row"><button data-dg="copy">Copy report</button>${all.length ? `<button class="small danger" data-dg="clear">${sure ? 'Tap again to clear' : 'Clear drop log'}</button>` : ''}</div><textarea id="dgOut" rows="5" readonly hidden aria-label="Diagnostics report"></textarea></div>`;
    live();
  }
  $('dgBox').addEventListener('click', async e => {
    const b = e.target.closest('[data-dg]'); if (!b) return; const k = b.dataset.dg;
    if (k === 'conn') { if (!up()) $('btnConnect').click(); } else if (k === 'start') { begin(); if (!up()) LL().toast('Connect your Battle Pass to start'); $('dgBox').children[1].scrollIntoView({ block: 'nearest' }); }
    else if (k === 'stop') { run = null; render(); } else if (k === 'skip') end('launch', { n: run.launches });
    else if (k === 'clear') { if (!sure) { sure = true; render(); setTimeout(() => { if (sure) { sure = false; render(); } }, 4000); } else { sure = false; put('ll_drops', []); render(); } }
    else if (k === 'copy') { const t = report(); try { await navigator.clipboard.writeText(t); LL().toast('Copied. Paste it into the chat with Claude.'); } catch (x) { const o = $('dgOut'); o.hidden = false; o.value = t; o.select(); LL().toast('Select all and copy the text below.'); } }
  });
  $('dgBox').addEventListener('change', e => { if (e.target.id === 'dgAwake') { LL().cfg.keepAwake = e.target.checked; LL().saveCfg(); LL().toast(e.target.checked ? 'Keep awake is on' : 'Keep awake is off'); } });
  window.LLDiag = { render, report, onDrop, onLaunch, T, get run() { return run; }, get ping() { return ping; } };
  render();
})();
