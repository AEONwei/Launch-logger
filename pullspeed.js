// Pull speed test: how quickly can launches follow each other and still be recorded?
// Every launch the Battle Pass sends is logged with its arrival time. The Pass's own
// launch counter shows any pull it counted but that never arrived on its own (merged).
// Optional mic: a rip is loud, so the mic marks the moment of the pull and we can
// measure how long the Battle Pass takes to report it (detection delay).
(() => {
  const $ = id => document.getElementById(id);
  const fmt = n => Math.round(n).toLocaleString('en-US');
  let T = null; // the running test
  let mic = null;

  function start() {
    T = { t0: performance.now(), rows: [], loads: [], peaks: [], lastT: null };
    $('ptStart').hidden = true; $('ptStop').hidden = false; $('ptOut').hidden = false;
    $('ptNote').textContent = 'Recording. Do two normal pulls, then go faster each time: reload and rip as quick as you safely can.';
    if (window.LL) LL.say('Pull speed test. Start ripping.');
    if ($('ptMic').checked) startMic(); render();
  }
  function stop() {
    if (!T) return; T.done = true; stopMic();
    $('ptStart').hidden = false; $('ptStop').hidden = true; $('ptStart').textContent = 'Run again';
    $('ptNote').textContent = 'Done. Results below.'; render(); if (window.LL) LL.say('Test done');
  }

  // called from the app when a live launch message arrives; delta = how far the counter moved
  function onLaunch(values, delta, counter) {
    if (!T || T.done) return; const now = performance.now();
    const gap = T.lastT == null ? null : now - T.lastT; T.lastT = now;
    const load = T.loads.filter(t => t < now).pop(), peak = T.peaks.filter(t => t < now && now - t < 4000).pop();
    T.rows.push({ t: now, gap, sp: values[values.length - 1], delta, counter, loadToRip: load != null ? now - load : null, delay: peak != null ? now - peak : null, merged: delta > 1 ? values.slice(-delta, -1) : [] });
    render();
  }
  function onLoad() { if (T && !T.done) T.loads.push(performance.now()); }

  async function startMic() {
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const ctx = new (window.AudioContext || window.webkitAudioContext)(), src = ctx.createMediaStreamSource(st), an = ctx.createAnalyser(); an.fftSize = 512; src.connect(an);
      const buf = new Float32Array(an.fftSize); let floor = .02, last = 0;
      mic = { st, ctx, iv: setInterval(() => { an.getFloatTimeDomainData(buf); let r = 0; for (const v of buf) r += v * v; r = Math.sqrt(r / buf.length);
        floor = floor * .98 + Math.min(r, .2) * .02; const now = performance.now();
        if (r > Math.max(.08, floor * 6) && now - last > 400 && T && !T.done) { last = now; T.peaks.push(now); render(); } }, 10) };
      $('ptNote').textContent += ' Mic is listening for the rip.';
    } catch (e) { $('ptNote').textContent += ' (Mic not available here, so detection delay can’t be measured.)'; $('ptMic').checked = false; }
  }
  function stopMic() { if (!mic) return; clearInterval(mic.iv); mic.st.getTracks().forEach(t => t.stop()); try { mic.ctx.close(); } catch (e) {} mic = null; }

  function render() {
    if (!T) return; const R = T.rows, sec = ms => ms == null ? '—' : (ms / 1000).toFixed(2) + 's';
    const seen = R.length, counted = R.reduce((a, r) => a + Math.max(1, r.delta || 1), 0), missed = counted - seen;
    const okGaps = R.filter(r => r.gap != null && r.delta === 1).map(r => r.gap), badGaps = R.filter(r => r.gap != null && r.delta > 1).map(r => r.gap);
    const fastest = okGaps.length ? Math.min(...okGaps) : null, delays = R.map(r => r.delay).filter(d => d != null);
    $('ptSum').innerHTML = `
      <div class="ptk"><small>Launches arrived</small><b>${seen}</b></div>
      <div class="ptk"><small>Counted by the Pass</small><b>${counted}</b></div>
      <div class="ptk ${missed ? 'bad' : ''}"><small>Merged / missed</small><b>${missed}</b></div>
      <div class="ptk"><small>Fastest clean gap</small><b>${sec(fastest)}</b></div>
      ${delays.length ? `<div class="ptk"><small>Detection delay (avg)</small><b>${sec(delays.reduce((a, b) => a + b, 0) / delays.length)}</b></div>` : ''}
      ${T.peaks.length ? `<div class="ptk"><small>Rips heard by mic</small><b>${T.peaks.length}</b></div>` : ''}`;
    $('ptRows').innerHTML = R.map((r, i) => `<tr class="${r.delta > 1 ? 'bad' : ''}"><td>${i + 1}</td><td>${fmt(r.sp)}</td><td>${sec(r.gap)}</td><td>${sec(r.loadToRip)}</td>${delays.length ? `<td>${sec(r.delay)}</td>` : ''}<td>${r.delta > 1 ? `+${r.delta} on counter: ${r.merged.map(fmt).join(', ')} came bundled` : 'clean'}</td></tr>`).join('');
    $('ptHead').innerHTML = `<th>#</th><th>Power</th><th>Since last</th><th>Load→rip</th>${delays.length ? '<th>Delay</th>' : ''}<th>Status</th>`;
    let v = '';
    if (T.done || seen >= 4) {
      if (!seen) v = 'No launches arrived. Make sure the Battle Pass is connected.';
      else if (missed) v = `The Pass counted ${missed} pull${missed === 1 ? '' : 's'} that didn’t arrive on ${missed === 1 ? 'its' : 'their'} own. They came bundled into the next message (the app now logs those too). Fastest gap that stayed clean: ${sec(fastest)}${badGaps.length ? `; bundling happened at ${sec(Math.min(...badGaps))}` : ''}. Leave at least ${sec((fastest || 3000) + 500)} between rips to see each one live.`;
      else v = `Every pull arrived on its own. Fastest gap: ${sec(fastest)}. The Battle Pass kept up with you. The limit is how fast you can reload, not the device.`;
    }
    $('ptVerdict').textContent = v; $('ptVerdict').hidden = !v;
  }

  window.LLPT = { onLaunch, onLoad, get on() { return !!(T && !T.done); } };
  document.addEventListener('click', e => { if (e.target.id === 'ptStart') start(); if (e.target.id === 'ptStop') stop(); });
})();
