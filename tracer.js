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
    const url = URL.createObjectURL(file); V = $('trVid'); V.srcObject = null; V.src = url; V.muted = true; V.playsInline = true;
    st = { taps: [], trail: [] }; $('trWork').hidden = false; $('trRes').hidden = true;
    V.onloadedmetadata = () => { $('trScrub').max = Math.max(0, V.duration - .2); $('trScrub').value = 0; seek(0).then(drawFrame); setStep('1. Slide to the moment the Bey lands (after the rip). 2. Tap the stadium centre, 3. tap the stadium edge, 4. tap the Bey. Then Trace.'); };
  }
  const seek = t => new Promise(r => { const done = () => { V.removeEventListener('seeked', done); r(); }; V.addEventListener('seeked', done); V.currentTime = Math.min(t, V.duration - .05); });
  function drawFrame() {
    const c = $('trCv'), g = c.getContext('2d'), ar = V.videoHeight / V.videoWidth || .75; c.width = 480; c.height = Math.round(480 * ar);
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
    if (!st || (st.tracing && !st.live)) return; if (st.live && st.liveOn) return; const c = $('trCv'), r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height * (c.height / c.width);
    if (st.taps.length >= 3) st.taps = []; st.taps.push([x, y]); st.trail = []; drawFrame();
    setStep(st.live ? ['Now tap the stadium edge.', 'Now rip, then tap the Bey as soon as it lands. Tracing starts on that tap.', 'Tracing live…'][st.taps.length - 1] : ['Now tap the stadium edge.', 'Now tap the Bey.', 'Ready. Tap Trace.'][st.taps.length - 1]); $('trGo').disabled = st.taps.length < 3;
    if (st.live && st.taps.length === 3) liveGo();
  }
  // grayscale of the current frame at working resolution
  function gray(cv, g) { g.drawImage(V, 0, 0, cv.width, cv.height); const d = g.getImageData(0, 0, cv.width, cv.height).data, out = new Float32Array(cv.width * cv.height); for (let i = 0; i < out.length; i++) out[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; return out; }
  async function trace() {
    if (!st || st.taps.length < 3) return; st.tracing = true; st.trail = []; $('trGo').disabled = true;
    const ar = V.videoHeight / V.videoWidth, cw = WK, ch = Math.round(WK * ar), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const g = cv.getContext('2d', { willReadFrequently: true });
    const [C, E, B] = st.taps, Rn = Math.hypot(E[0] - C[0], E[1] - C[1]), Rpx = Rn * cw, fps = 30, t0 = +$('trScrub').value, tEnd = Math.min(V.duration - .05, t0 + 25);
    let pos = [B[0] * cw, B[1] * cw], vel = [0, 0], prev = null, still = 0;
    for (let t = t0; t < tEnd; t += 1 / fps) {
      await seek(t); const cur = gray(cv, g);
      if (prev) {
        const search = Math.max(8, Rpx * .35), px = pos[0] + vel[0], py = pos[1] + vel[1]; let sw = 0, sx = 0, sy = 0;
        for (let y = Math.max(0, py - search | 0); y < Math.min(ch, py + search); y++) for (let x = Math.max(0, px - search | 0); x < Math.min(cw, px + search); x++) {
          const dc = Math.hypot(x - C[0] * cw, y - C[1] * cw); if (dc > Rpx * 1.02) continue; // stay inside the stadium
          const d = Math.abs(cur[y * cw + x] - prev[y * cw + x]); if (d < 18) continue;
          const w = d * Math.exp(-((x - px) ** 2 + (y - py) ** 2) / (2 * (search * .5) ** 2)); sw += w; sx += w * x; sy += w * y; }
        if (sw > 400) { const nx = sx / sw, ny = sy / sw; vel = [(nx - pos[0]) * .6, (ny - pos[1]) * .6]; pos = [nx, ny]; still = 0; } else { still++; vel = [0, 0]; }
        if (still > fps * 1.5) break; // stopped spinning (or lost)
      }
      prev = cur; st.trail.push([pos[0] / cw, pos[1] / cw, t]);
      if (st.trail.length % 6 === 0) { $('trProg').textContent = `Tracing… ${(t - t0).toFixed(1)} s`; drawFrame(); }
    }
    st.tracing = false; $('trProg').textContent = ''; $('trGo').disabled = false; drawFrame(); results();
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
    const [C, E, B] = st.taps, Rpx = Math.hypot(E[0] - C[0], E[1] - C[1]) * cw; let pos = [B[0] * cw, B[1] * cw], vel = [0, 0], prev = null, t0 = performance.now(), still = 0, lastT = 0;
    st.liveOn = true; st.trail = [];
    (function loop(now) {
      if (!st || !st.liveOn) return; requestAnimationFrame(loop); if (now - lastT < 28) return; lastT = now;
      const cur = gray(cv, g);
      if (prev) { const search = Math.max(8, Rpx * .35), px = pos[0] + vel[0], py = pos[1] + vel[1]; let sw = 0, sx = 0, sy = 0;
        for (let y = Math.max(0, py - search | 0); y < Math.min(ch, py + search); y++) for (let x = Math.max(0, px - search | 0); x < Math.min(cw, px + search); x++) {
          if (Math.hypot(x - C[0] * cw, y - C[1] * cw) > Rpx * 1.02) continue; const d = Math.abs(cur[y * cw + x] - prev[y * cw + x]); if (d < 18) continue;
          const w = d * Math.exp(-((x - px) ** 2 + (y - py) ** 2) / (2 * (search * .5) ** 2)); sw += w; sx += w * x; sy += w * y; }
        if (sw > 400) { const nx = sx / sw, ny = sy / sw; vel = [(nx - pos[0]) * .6, (ny - pos[1]) * .6]; pos = [nx, ny]; still = 0; } else { still++; vel = [0, 0]; }
        if (still > 45) { liveStop(); return; } }
      prev = cur; st.trail.push([pos[0] / cw, pos[1] / cw, (now - t0) / 1000]); drawFrame();
      $('trProg').textContent = `Live · ${((now - t0) / 1000).toFixed(1)} s`;
    })(performance.now());
  }
  function liveStop() { if (!st) return; const had = st.liveOn && st.trail.length > 5; st.liveOn = false; $('trProg').textContent = '';
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } st.live = false; $('trStop').hidden = true; $('trLive').hidden = false; $('trGo').hidden = false; $('trScrub').hidden = false;
    if (had) { drawFrame(); results(); setStep('Done. Name it and save, or start again.'); } else setStep('Stopped.'); }
  document.addEventListener('click', e => { if (e.target.id === 'trLive') liveStart(); if (e.target.id === 'trStop') liveStop(); });
  window.LLTrace = { compare };
  addEventListener('load', () => setTimeout(compare, 300));
})();
