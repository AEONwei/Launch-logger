// Path tracer: film a battle from above, mark the stadium and the Bey, and the app follows the
// spinning Bey frame by frame (a spinning top always shows motion), then draws and scores its path.
// Traces are saved per bit/setup so you can compare which bits hold the centre and which ride the rim.
(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const WK = 240; // working width for tracking
  let V = null, st = null; // video element, state
  const load = () => { try { return JSON.parse(localStorage.getItem('ll_traces') || '[]'); } catch (e) { return []; } };
  const save = a => { try { localStorage.setItem('ll_traces', JSON.stringify(a.slice(-60))); } catch (e) {} };

  function setStep(t) { $('trStep').textContent = t; }
  function pick(file) {
    if (V && V.src && V.src.startsWith('blob:')) URL.revokeObjectURL(V.src); const url = URL.createObjectURL(file); V = $('trVid'); V.srcObject = null; setStep('Loading the video…'); V.src = url; V.muted = true; V.playsInline = true;
    st = { taps: [], trail: [] }; $('trWork').hidden = false; $('trRes').hidden = true;
    V.preload = 'auto'; V.load(); V.onerror = () => setStep('This video can’t be opened here. Try Record video, or a shorter clip.');
    V.onloadedmetadata = async () => { await V.play().then(() => V.pause()).catch(() => {}); $('trScrub').max = Math.max(0, V.duration - .2); $('trScrub').value = 0; await seek(.01); drawFrame(); setStep('1. Slide to the moment the Bey lands (after the rip). 2. Tap the stadium centre, 3. tap the stadium edge, 4. tap the Bey. Then Trace.'); };
  }
  const seek = t => new Promise(r => { let ok = false; const done = () => { if (ok) return; ok = true; V.removeEventListener('seeked', done); r(); }; V.addEventListener('seeked', done); setTimeout(done, 500); V.currentTime = Math.max(0, Math.min(t, V.duration - .05)); });
  function drawFrame() {
    if (!V || !V.videoWidth) return; const c = $('trCv'), g = c.getContext('2d'), ar = V.videoHeight / V.videoWidth || .75; c.width = 480; c.height = Math.round(480 * ar);
    g.drawImage(V, 0, 0, c.width, c.height); overlay(g, c);
  }
  function overlay(g, c) {
    const T = st.taps, s = c.width;
    if (T[0] && T[1]) { const R = Math.hypot(T[1][0] - T[0][0], T[1][1] - T[0][1]) * s; g.strokeStyle = 'rgba(63,209,168,.9)'; g.lineWidth = 2; g.beginPath(); g.arc(T[0][0] * s, T[0][1] * s, R, 0, 6.29); g.stroke();
      [.33, .75].forEach(k => { g.setLineDash([4, 4]); g.beginPath(); g.arc(T[0][0] * s, T[0][1] * s, R * k, 0, 6.29); g.stroke(); g.setLineDash([]); }); }
    T.forEach((p, i) => { g.fillStyle = ['#3fd1a8', '#3fd1a8', '#ff4fd8'][i]; g.beginPath(); g.arc(p[0] * s, p[1] * s, 5, 0, 6.29); g.fill(); });
    const tr = st.trail; if (tr.length > 1) { for (let i = 1; i < tr.length; i++) { const k = i / tr.length; g.strokeStyle = `hsl(${180 + 140 * k},100%,${60 + 10 * k}%)`; g.lineWidth = 3; g.beginPath(); g.moveTo(tr[i - 1][0] * s, tr[i - 1][1] * s); g.lineTo(tr[i][0] * s, tr[i][1] * s); g.stroke(); } }
  }
  function tap(e) {
    if (!st) return; const c = $('trCv'), r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height * (c.height / c.width);
    if (st.tracing || st.liveOn) { st.relock = [x, y]; LL && LL.beep && LL.beep(880, .05); return; }
    if (st.taps.length >= 3) st.taps = []; st.taps.push([x, y]); st.trail = []; drawFrame();
    setStep(st.live ? ['Now tap the stadium edge.', 'Now rip, then tap the Bey as soon as it lands. Tracing starts on that tap.', 'Tracing live…'][st.taps.length - 1] : ['Now tap the stadium edge.', 'Now tap the Bey.', 'Ready. Tap Trace.'][st.taps.length - 1]); $('trGo').disabled = st.taps.length < 3;
    if (st.live && st.taps.length === 3) liveGo();
  }
  // grayscale of the current frame at working resolution
  function gray(cv, g) { g.drawImage(V, 0, 0, cv.width, cv.height); const d = g.getImageData(0, 0, cv.width, cv.height).data, out = new Float32Array(cv.width * cv.height); for (let i = 0; i < out.length; i++) out[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; return out; }
  // one tracking step. Returns new pos. Ignores whole-frame changes (shake, exposure) with an adaptive threshold,
  // and when the Bey is lost it searches the whole stadium for the strongest moving spot.
  function step(T, cur, prev, cw, ch) {
    const C = T.C, Rpx = T.Rpx; let n = 0, sum = 0;
    for (let i = 0; i < 400; i++) { const a = Math.random() * 6.283, rr = Math.sqrt(Math.random()) * Rpx, x = C[0] * cw + Math.cos(a) * rr | 0, y = C[1] * cw + Math.sin(a) * rr | 0; if (x < 0 || y < 0 || x >= cw || y >= ch) continue; sum += Math.abs(cur[y * cw + x] - prev[y * cw + x]); n++; }
    const bg = n ? sum / n : 0, thr = Math.max(18, bg * 3 + 10);
    const lost = T.still > 4, search = lost ? Rpx * 1.05 : Math.max(8, Rpx * .35), px = lost ? C[0] * cw : T.pos[0] + T.vel[0], py = lost ? C[1] * cw : T.pos[1] + T.vel[1];
    let sw = 0, sx = 0, sy = 0, best = 0, bx = 0, by = 0;
    for (let y = Math.max(0, py - search | 0); y < Math.min(ch, py + search); y += lost ? 2 : 1) for (let x = Math.max(0, px - search | 0); x < Math.min(cw, px + search); x += lost ? 2 : 1) {
      if (Math.hypot(x - C[0] * cw, y - C[1] * cw) > Rpx * .98) continue; const d = Math.abs(cur[y * cw + x] - prev[y * cw + x]) - thr; if (d <= 0) continue;
      if (lost) { if (d > best) { best = d; bx = x; by = y; } continue; }
      const w = d * Math.exp(-((x - px) ** 2 + (y - py) ** 2) / (2 * (search * .5) ** 2)); sw += w; sx += w * x; sy += w * y; }
    if (lost) { if (best > 25) { T.pos = [bx, by]; T.vel = [0, 0]; T.still = 0; } else T.still++; }
    else if (sw > 250) { const nx = sx / sw, ny = sy / sw; T.vel = [(nx - T.pos[0]) * .5, (ny - T.pos[1]) * .5]; T.pos = [nx, ny]; T.still = 0; } else { T.still++; T.vel = [0, 0]; }
    T.shaky = bg > 12;
  }
  function relock(T, cw) { if (st.relock) { T.pos = [st.relock[0] * cw, st.relock[1] * cw]; T.vel = [0, 0]; T.still = 0; st.relock = null; } }
  async function trace() {
    if (!st || st.taps.length < 3) return; st.tracing = true; st.trail = []; $('trGo').disabled = true;
    const ar = V.videoHeight / V.videoWidth, cw = WK, ch = Math.round(WK * ar), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const g = cv.getContext('2d', { willReadFrequently: true });
    const [C, E, B] = st.taps, Rn = Math.hypot(E[0] - C[0], E[1] - C[1]), Rpx = Rn * cw, fps = 30, t0 = +$('trScrub').value, tEnd = Math.min(V.duration - .05, t0 + 25);
    const TK = { C, Rpx, pos: [B[0] * cw, B[1] * cw], vel: [0, 0], still: 0 }; let prev = null;
    for (let t = t0; t < tEnd && !st.cancel; t += 1 / fps) {
      await seek(t); const cur = gray(cv, g); relock(TK, cw);
      if (prev) { step(TK, cur, prev, cw, ch); if (TK.still > fps * 2) break; } // stopped spinning (or lost for 2 s)
      prev = cur; if (TK.still < 3) st.trail.push([TK.pos[0] / cw, TK.pos[1] / cw, t]);
      if (st.trail.length % 6 === 0) { $('trProg').textContent = `Tracing… ${(t - t0).toFixed(1)} s · tap the Bey if the line wanders off it`; drawFrame(); }
    }
    st.tracing = false; st.cancel = false; $('trProg').textContent = ''; $('trGo').disabled = false; drawFrame(); results();
  }
  function stats(trail, C, Rn) {
    const r = trail.map(p => Math.hypot(p[0] - C[0], p[1] - C[1]) / Rn), n = r.length || 1;
    let len = 0, ang = 0; for (let i = 1; i < trail.length; i++) { len += Math.hypot(trail[i][0] - trail[i - 1][0], trail[i][1] - trail[i - 1][1]) / Rn;
      const a1 = Math.atan2(trail[i - 1][1] - C[1], trail[i - 1][0] - C[0]), a2 = Math.atan2(trail[i][1] - C[1], trail[i][0] - C[0]); let d = a2 - a1; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; if (r[i] > .15) ang += d; }
    const centre = r.filter(x => x < .33).length / n * 100, rim = r.filter(x => x > .75).length / n * 100, laps = Math.abs(ang) / (2 * Math.PI), dur = trail.length ? trail[trail.length - 1][2] - trail[0][2] : 0;
    const style = centre > 60 ? 'Centre holder' : rim > 45 && laps > 1.5 ? 'Rim rider (flower pattern)' : laps > 1 ? 'Orbiter' : 'Wanderer';
    return { avgR: r.reduce((a, b) => a + b, 0) / n, centre, rim, laps, len, dur, style };
  }
  function results() {
    const [C, E] = st.taps, Rn = Math.hypot(E[0] - C[0], E[1] - C[1]), S = stats(st.trail, C, Rn); st.stats = S;
    $('trRes').hidden = false;
    $('trSum').innerHTML = `<b>${S.style}</b><span>${S.dur.toFixed(1)} s tracked · ${S.laps.toFixed(1)} laps around the centre · travelled ${S.len.toFixed(1)} stadium radii</span><span>Centre zone ${Math.round(S.centre)}% · middle ${Math.round(100 - S.centre - S.rim)}% · rim ${Math.round(S.rim)}% · average distance ${Math.round(S.avgR * 100)}% of the way out</span>`;
    $('trLabel').value = $('trLabel').value || (window.LL && LL.cfg.combo) || '';
  }
  function keep() {
    if (!st || !st.stats) return; const [C, E] = st.taps, Rn = Math.hypot(E[0] - C[0], E[1] - C[1]);
    const pts = st.trail.filter((_, i) => i % 2 === 0).map(p => [+((p[0] - C[0]) / Rn).toFixed(3), +((p[1] - C[1]) / Rn).toFixed(3)]);
    const a = load(); a.push({ t: Date.now(), label: ($('trLabel').value || 'Unlabelled').slice(0, 60), pts, s: st.stats }); save(a); LL && LL.toast && LL.toast('Trace saved'); compare();
  }
  // compare: group saved traces by label (bit / setup) and overlay them
  function compare() {
    const a = load(), el = $('trCmp'); if (!el) return; if (!a.length) { el.innerHTML = '<p class="mute">Saved traces show up here, grouped by bit, so you can see which ones hold the centre and which ride the rim.</p>'; return; }
    const groups = {}; a.forEach(x => (groups[x.label] = groups[x.label] || []).push(x));
    el.innerHTML = Object.entries(groups).map(([lab, xs]) => { const m = k => xs.reduce((s, x) => s + x.s[k], 0) / xs.length;
      const paths = xs.slice(-6).map((x, j) => `<polyline fill="none" stroke="hsl(${190 + j * 30},100%,65%)" stroke-width=".025" stroke-opacity=".85" points="${x.pts.map(p => p.join(',')).join(' ')}"/>`).join('');
      return `<div class="trg"><svg viewBox="-1.1 -1.1 2.2 2.2" class="trmini"><circle r="1" fill="#0b0a16" stroke="rgba(63,209,168,.6)" stroke-width=".02"/><circle r=".75" fill="none" stroke="rgba(154,124,255,.3)" stroke-width=".01" stroke-dasharray=".04"/><circle r=".33" fill="none" stroke="rgba(154,124,255,.3)" stroke-width=".01" stroke-dasharray=".04"/>${paths}</svg>
        <div><b>${esc(lab)}</b><small>${xs.length} trace${xs.length === 1 ? '' : 's'}</small><span>Centre ${Math.round(m('centre'))}% · rim ${Math.round(m('rim'))}% · ${m('laps').toFixed(1)} laps · ${m('dur').toFixed(1)} s</span><em>${[...new Set(xs.map(x => x.s.style))].join(', ')}</em></div></div>`; }).join('');
  }
  document.addEventListener('change', e => { if ((e.target.id === 'trFile' || e.target.id === 'trRec') && e.target.files[0]) pick(e.target.files[0]); if (e.target.id === 'trScrub' && V) seek(+e.target.value).then(() => { st.trail = []; drawFrame(); }); });
  document.addEventListener('input', e => { if (e.target.id === 'trScrub' && V && !st.tracing) seek(+e.target.value).then(drawFrame); });
  document.addEventListener('click', e => { if (e.target.id === 'trCv') tap(e); if (e.target.id === 'trGo') trace(); if (e.target.id === 'trKeep') keep(); });
  // LIVE: trace straight from the camera, in real time
  let stream = null;
  async function liveStart() {
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60 } }, audio: false }); }
    catch (e) { setStep('Camera not available here (' + e.name + '). Use Record video instead.'); $('trWork').hidden = false; return; }
    V = $('trVid'); V.srcObject = stream; V.muted = true; V.playsInline = true; await V.play().catch(() => {});
    st = { taps: [], trail: [], live: true }; $('trWork').hidden = false; $('trRes').hidden = true; $('trScrub').hidden = true; $('trGo').hidden = true; $('trStop').hidden = false; $('trLive').hidden = true;
    setStep('Hold the phone steady above the stadium. Tap the stadium centre, then its edge.');
    (function preview() { if (!st || !st.live) return; if (!st.liveOn) drawFrame(); requestAnimationFrame(preview); })();
  }
  function liveGo() {
    const ar = V.videoHeight / V.videoWidth, cw = WK, ch = Math.round(WK * ar), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const g = cv.getContext('2d', { willReadFrequently: true });
    const [C, E, B] = st.taps, Rpx = Math.hypot(E[0] - C[0], E[1] - C[1]) * cw, TK = { C, Rpx, pos: [B[0] * cw, B[1] * cw], vel: [0, 0], still: 0 }; let prev = null, t0 = performance.now(), lastT = 0;
    st.liveOn = true; st.trail = [];
    (function loop(now) {
      if (!st || !st.liveOn) return; requestAnimationFrame(loop); if (now - lastT < 28) return; lastT = now;
      if (!V.videoWidth) return; const cur = gray(cv, g); relock(TK, cw);
      if (prev) { step(TK, cur, prev, cw, ch); if (TK.still > 70 && now - t0 > 3000) { liveStop(); return; } }
      prev = cur; if (TK.still < 3) st.trail.push([TK.pos[0] / cw, TK.pos[1] / cw, (now - t0) / 1000]); drawFrame();
      $('trProg').textContent = `Live · ${((now - t0) / 1000).toFixed(1)} s${TK.shaky ? ' · hold the phone steadier' : ''} · tap the Bey to re-lock`;
    })(performance.now());
  }
  function liveStop() { if (!st) return; const had = st.liveOn && st.trail.length > 5; st.liveOn = false; $('trProg').textContent = '';
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } st.live = false; $('trStop').hidden = true; $('trLive').hidden = false; $('trGo').hidden = false; $('trScrub').hidden = false;
    if (had) { drawFrame(); results(); setStep('Done. Name it and save, or start again.'); } else setStep('Stopped.'); }
  document.addEventListener('click', e => { if (e.target.id === 'trLive') liveStart(); if (e.target.id === 'trStop') liveStop(); });
  // RECORD inside the app (the phone's own camera screen can reload the page in Bluefy and lose the clip)
  let rec = null, recChunks = [];
  async function recStart() {
    if (!navigator.mediaDevices || !window.MediaRecorder) { $('trRec').click(); return; }
    let s; try { s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60 } }, audio: false }); }
    catch (e) { $('trRec').click(); return; }
    stream = s; V = $('trVid'); V.removeAttribute('src'); V.srcObject = s; V.muted = true; V.playsInline = true; await V.play().catch(() => {});
    st = { taps: [], trail: [], rec: true }; $('trWork').hidden = false; $('trRes').hidden = true; $('trRecBtn').hidden = true; $('trLive').hidden = true; $('trRecStop').hidden = false;
    const type = ['video/mp4', 'video/webm;codecs=vp8', 'video/webm'].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
    recChunks = []; rec = new MediaRecorder(s, type ? { mimeType: type } : undefined); rec.ondataavailable = e => e.data && e.data.size && recChunks.push(e.data);
    rec.onstop = () => { const blob = new Blob(recChunks, { type: rec.mimeType || type || 'video/mp4' }); s.getTracks().forEach(t => t.stop()); stream = null; V.srcObject = null; rec = null;
      $('trRecStop').hidden = true; $('trRecBtn').hidden = false; $('trLive').hidden = false; if (blob.size < 1000) { setStep('Nothing was recorded. Try again.'); return; } pick(blob); };
    rec.start(250); const t0 = performance.now();
    setStep('Recording. Hold the phone steady above the stadium, rip, and let the Bey spin out. Then tap Stop recording.');
    (function preview() { if (!rec) return; drawFrame(); $('trProg').textContent = `● REC ${((performance.now() - t0) / 1000).toFixed(1)} s`; requestAnimationFrame(preview); })();
  }
  function recStop() { $('trProg').textContent = ''; if (rec && rec.state !== 'inactive') rec.stop(); }
  document.addEventListener('click', e => { if (e.target.id === 'trRecBtn') recStart(); if (e.target.id === 'trRecStop') recStop(); });
  window.LLTrace = { compare };
  addEventListener('load', () => setTimeout(compare, 300));
})();
