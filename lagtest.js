/* Release timing test: how long after the real release does the app find out?
   Three clocks for each launch: the sound of the rip (microphone), the launcher switch opening (byte 3, bit 0x04 of a
   status page), and the first page of launch data. Sound to switch is the delay that matters for timing games.
   Only loudness is kept, about 100 numbers a second around a launch. No audio is recorded or sent anywhere. */
(() => {
  const $ = id => document.getElementById(id), LL = () => window.LL, med = a => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const NEED = 10, STEP = 5; let on = false, mic = null, env = [], sw = null, wait = null, runs = [], tmr = 0;
  const now = () => performance.now();
  // half the distance between the middle 80% of launches: one odd launch can't ruin the result
  const spread = a => { if (a.length < 3) return null; const s = a.slice().sort((x, y) => x - y), q = p => s[Math.round(p * (s.length - 1))]; return (q(.9) - q(.1)) / 2; };

  async function listen() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('no microphone here');
    const str = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const C = window.AudioContext || window.webkitAudioContext, ctx = new C(); await ctx.resume(); const src = ctx.createMediaStreamSource(str), sp = ctx.createScriptProcessor(512, 1, 1), mute = ctx.createGain(); mute.gain.value = 0;
    let n = 0, base = Infinity, acc = 0, cnt = 0; const per = Math.round(ctx.sampleRate * STEP / 1000);
    sp.onaudioprocess = e => { // blocks arrive unevenly, so time is counted in samples from the earliest one seen
      const d = e.inputBuffer.getChannelData(0); n += d.length; base = Math.min(base, now() - n / ctx.sampleRate * 1000); const t0 = base + (n - d.length) / ctx.sampleRate * 1000;
      for (let i = 0; i < d.length; i++) { acc += d[i] * d[i]; if (++cnt >= per) { feed(t0 + i / ctx.sampleRate * 1000, Math.sqrt(acc / cnt)); acc = cnt = 0; } }
    };
    src.connect(sp); sp.connect(mute); mute.connect(ctx.destination); mic = { stop() { str.getTracks().forEach(t => t.stop()); ctx.close().catch(() => {}); } };
  }
  function feed(t, v) { env.push([t, v]); if (env.length > 2400) env.splice(0, 800); }

  // every Battle Pass page comes through here first, before any decoding delay
  function onPage(p) {
    if (!on) return; const t = now();
    if (p[0] === 0xa0) { const s = !!(p[3] & 4); if (sw === true && !s && !wait) { wait = { off: t, data: null, pages: [] }; clearTimeout(tmr); tmr = setTimeout(close, 6000); } if (s && !sw) say('Loaded. Launch when you like.'); sw = s; }
    if (wait) { wait.pages.push([Math.round(t - wait.off), p[0]]); if (wait.data == null && ((p[0] >= 0xb0 && p[0] <= 0xb7) || (p[0] >= 0x70 && p[0] <= 0x73))) { wait.data = t; clearTimeout(tmr); tmr = setTimeout(close, 1200); } }
  }
  function close() {
    const w = wait; wait = null; if (!w) return; if (w.data == null) { say('That looked like the Bey being taken off, not launched, so it wasn’t counted.'); return; }
    const win = env.filter(([t]) => t > w.off - 1200 && t < w.off + 400), r = { data: Math.round(w.data - w.off), lag: null, on: null, sp: null, pages: w.pages.slice(0, 24), env: [] };
    if (win.length > 50) {
      const sm = win.map((x, i) => [x[0], (win[i - 1] || x)[1] * .25 + x[1] * .5 + (win[i + 1] || x)[1] * .25]).filter(x => x[0] < w.off + 40), floor = med(sm.map(x => x[1])), pk = sm.reduce((a, b) => b[1] > a[1] ? b : a);
      if (pk[1] > floor * 4 && pk[1] > .01) { r.lag = Math.round(w.off - pk[0]); const i = sm.indexOf(pk); let j = i; while (j > 0 && sm[j][1] > floor + (pk[1] - floor) * .2) j--; r.on = Math.round(w.off - sm[j][0]); }
      const top = Math.max(...win.map(x => x[1])) || 1; for (let t = -1200; t < 400; t += 10) { const x = win.filter(q => q[0] - w.off >= t && q[0] - w.off < t + 10); r.env.push(x.length ? Math.round(Math.max(...x.map(q => q[1])) / top * 99) : 0); }
    }
    runs.push(r); const left = NEED - runs.length; say(r.lag == null && mic ? 'Counted, but I couldn’t pick out the rip sound. Keep the phone closer.' : left > 0 ? `Got it. ${left} more.` : 'That’s enough for a good answer. Keep going or tap Finish.'); LL().beep(1100, .06); draw();
  }
  // what the phone already remembers from earlier launches: switch to data, no microphone needed
  function past() {
    let log = []; try { log = JSON.parse(localStorage.getItem('ll_lab') || '{}').log || []; } catch (e) {} const out = []; let s = null, off = 0;
    log.forEach(x => { const b = parseInt(x.hex.slice(0, 2), 16); if (b === 0xa0) { const q = !!(parseInt(x.hex.slice(6, 8), 16) & 4); if (s && !q) off = x.t; s = q; } else if (off && ((b >= 0xb0 && b <= 0xb7) || (b >= 0x70 && b <= 0x73))) { const d = x.t - off; if (d >= 0 && d < 6000) out.push(d); off = 0; } }); return out;
  }
  const say = t => { const e = $('lgSay'); if (e) e.textContent = t; };
  function verdict(lag, sd, n) {
    if (lag == null) return n === 0 && runs.length >= 5 ? 'The microphone didn’t pick anything up, so the exact delay can’t be measured here. Your Battle Pass reports about every 200 ms, and the gold zone already allows for that.' : ''; const l = Math.round(lag), s = Math.round(sd || 0); if (n < 5) return `About ${l} ms so far. A few more launches will firm that up.`;
    if (lag < -60) return 'The switch opened before the loudest sound, so the sound may be the Bey landing. Copy the results for Claude to check.';
    return `The app hears about your release around ${l} ms late, give or take ${s} ms. ` + (s <= 40 ? 'That’s steady, so the app can subtract it. You wouldn’t need to release early.' : s <= 90 ? 'That’s a bit uneven. A timing mode could work with a wider gold mark.' : 'That’s too uneven for a fair timing game.');
  }
  function draw() {
    const el = $('lgOut'); if (!el) return; const h = past(), L = runs.filter(r => r.lag != null).map(r => r.lag), sd = spread(L), D = runs.map(r => r.data);
    el.innerHTML = (runs.length ? `<div class="btnow"><div><b>${L.length ? Math.round(med(L)) + ' ms' : '—'}</b><small>release to button${sd != null ? ' · ±' + Math.round(sd) : ''}</small></div><div><b>${(med(D) / 1000).toFixed(2)} s</b><small>button to RPM</small></div></div><p style="font-size:14px;margin:10px 0">${verdict(med(L), sd, L.length)}</p>
      <table class="btrows"><thead><tr><th>Launch</th><th>Release to button</th><th>Button to RPM</th></tr></thead><tbody>${runs.map((r, i) => `<tr><td>${i + 1}</td><td>${r.lag == null ? 'no sound' : r.lag + ' ms'}</td><td>${r.data} ms</td></tr>`).join('')}</tbody></table>` : '')
      + (h.length > 2 ? `<p class="mute" style="font-size:13px;margin:10px 0 0">From your last ${h.length} launches on this phone: the RPM arrives ${(med(h) / 1000).toFixed(2)} s after the button opens.</p>` : '');
    $('lgCopy').hidden = !runs.length && h.length < 3; $('lgN').textContent = on ? `${Math.min(runs.length, 99)} of ${NEED}` : '';
  }
  async function start() {
    if (!LL().connected()) { say('Connect your Battle Pass on Practice first.'); return; }
    runs = []; env = []; wait = null; sw = LL().attached; $('lgGo').disabled = true; say('Asking for the microphone…'); let note = '';
    try { await listen(); } catch (e) { note = 'No microphone, so I can only time the button and the RPM. '; }
    on = true; $('lgGo').disabled = false; $('lgGo').textContent = 'Finish'; say(note + 'Put the phone within arm’s reach. Load a Bey, launch, and repeat. Easy launches are fine.'); draw();
  }
  function stop() {
    on = false; clearTimeout(tmr); if (wait && wait.data != null) close(); wait = null; if (mic) mic.stop(); mic = null; $('lgGo').textContent = 'Start again';
    const L = runs.filter(r => r.lag != null).map(r => r.lag); if (L.length >= 5) { LL().cfg.lag = { ms: Math.round(med(L)), sd: Math.round(spread(L)), n: L.length, t: Date.now() }; LL().saveCfg(); } say(runs.length ? 'Done. Tap Copy for Claude and paste it into our chat.' : 'Stopped.'); draw();
  }
  async function copy() {
    const s = JSON.stringify({ lltiming: 1, ua: navigator.userAgent.slice(0, 120), past: past().slice(-100), runs }), o = $('lgTxt');
    try { await navigator.clipboard.writeText(s); LL().toast('Copied. Paste it into your chat with Claude'); } catch (e) { o.hidden = false; o.value = s; o.select(); LL().toast('Copy the text in the box'); }
  }
  document.addEventListener('click', e => { if (e.target.id === 'lgGo') on ? stop() : start(); if (e.target.id === 'lgCopy') copy(); if (e.target.closest('[data-go=lab]')) setTimeout(draw, 50); });
  setTimeout(draw, 300);
  window.LLLag = { onPage, feed, get on() { return on; }, get runs() { return runs; } };
})();
