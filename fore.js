/* Checkpoints: every 25 launches a report on what they show and a forecast for the next 25. When those 25 are done, the forecast is scored.
   Everything is worked out again from the launches each time, and each forecast only uses launches from before it, so the record can't cheat.
   Warm-ups, misreads, missed pulls and player 2 are left out. A break of 30 minutes or more inside a block is noted, since a fresh arm changes things. */
(() => {
  const $ = id => document.getElementById(id), LL = () => window.LL, N = 25, BRK = 30 * 60e3, fmt = n => Math.round(n).toLocaleString('en-US'), avg = a => a.reduce((x, y) => x + y, 0) / a.length, sd = a => { const m = avg(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length - 1)); };
  const Phi = z => 1 / (1 + Math.exp(-1.702 * z)), sign = n => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n)), when = t => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const slope = v => { const n = v.length, mx = (n - 1) / 2, my = avg(v); let a = 0, b = 0; v.forEach((y, i) => { a += (i - mx) * (y - my); b += (i - mx) ** 2; }); return b ? a / b : 0; };
  const goal = () => LL().cfg.goal || 10000, list = () => LL().shots.filter(s => !s.warm && !s.bad && !s.half && s.player !== 2 && s.sp > 0).sort((a, b) => a.t - b.t);
  function stats(l, i) { const v = l.map(s => s.sp), h = v.length >> 1; return { i, from: i * N + 1, t0: l[0].t, t1: l[l.length - 1].t, avg: avg(v), best: Math.max(...v), low: Math.min(...v), sd: sd(v), at: v.filter(x => x >= goal()).length, early: avg(v.slice(0, h)), late: avg(v.slice(-h)), brk: l.some((s, j) => j && s.t - l[j - 1].t >= BRK), v }; }
  // the next block's average: this one's, nudged by the recent trend (half of it, since trends fade), unsure by the launch-to-launch spread plus how much blocks drift
  function guess(B, k, errs) {
    const b = B[k], run = [b]; for (let j = k - 1; j >= 0 && run.length < 4 && b.t0 - B[j].t1 < 3 * 3600e3 && run[0].t0 - B[j].t1 < BRK; j--) run.unshift(B[j]);
    const tr = run.length >= 2 ? slope(run.map(x => x.avg)) : slope(b.v) * N, step = Math.max(-600, Math.min(600, tr * .5)), m = b.avg + step;
    let w = 1.28 * Math.sqrt(b.sd ** 2 / N + 220 ** 2); if (errs.length >= 6) { const e = errs.map(Math.abs).sort((x, y) => x - y); w = Math.max(120, e[Math.floor(e.length * .8)]); }
    return { avg: m, lo: m - w, hi: m + w, best: m + Math.min(2500, b.best - b.avg), at: Math.round(N * (1 - Phi((goal() - m) / Math.max(150, b.sd)))), step, run: run.length };
  }
  function build() {
    const l = list(), B = []; for (let i = 0; (i + 1) * N <= l.length; i++) B.push(stats(l.slice(i * N, (i + 1) * N), i)); const errs = [], R = [];
    B.forEach((b, k) => { const r = { b }; if (k) { const f = R[k - 1].f; r.got = { f, err: b.avg - f.avg, in: b.avg >= f.lo && b.avg <= f.hi, fresh: b.t0 - R[k - 1].b.t1 >= BRK }; } r.f = guess(B, k, errs.slice(-30)); if (r.got) errs.push(r.got.err); R.push(r); }); // each forecast only sees errors scored before it // forecasts after a break are scored but marked
    return { R, open: l.slice(B.length * N), errs };
  }
  function says(r, p) {
    const b = r.b, o = [];
    if (p) { const d = b.avg - p.b.avg; o.push(Math.abs(d) < 100 ? `Average held steady at ${fmt(b.avg)}.` : `Average ${d > 0 ? 'rose' : 'fell'} ${fmt(Math.abs(d))} to ${fmt(b.avg)}.`); const c = b.sd - p.b.sd; if (Math.abs(c) >= 120) o.push(c < 0 ? `More consistent: your launches landed closer together (±${fmt(b.sd)}, was ±${fmt(p.b.sd)}).` : `Less consistent: your launches spread out more (±${fmt(b.sd)}, was ±${fmt(p.b.sd)}).`); }
    else o.push(`Average ${fmt(b.avg)}, usually within ±${fmt(b.sd)}.`);
    o.push(`Best ${fmt(b.best)}. ${b.at} of ${N} reached your goal of ${fmt(goal())}.`); const f = b.late - b.early;
    if (Math.abs(f) >= 200) o.push(f > 0 ? `You got stronger as you went: the second half averaged ${fmt(f)} more.` : `You faded inside this set: the second half averaged ${fmt(-f)} less.${f < -500 ? ' If your arm feels it, take a break.' : ''}`);
    if (b.brk) o.push('There was a break of 30 minutes or more in this set.'); return o;
  }
  const row = (k, a, b, c = '') => `<div class="fcr${c}"><span>${k}</span><b>${a}</b>${b != null ? `<em>${b}</em>` : ''}</div>`;
  function card(r, p, last) {
    const b = r.b, f = r.f, g = r.got, dir = Math.abs(f.step) < 60 ? 'about the same' : f.step > 0 ? 'a little higher' : 'a little lower';
    return `<div class="panel fcp"><div class="fch"><h2>Launches ${fmt(b.from)}–${fmt(b.from + N - 1)}</h2><small>${when(b.t1)}</small></div>
      ${g ? `<div class="fcg ${g.in ? 'ok' : 'no'}"><b>${g.in ? '✓ Forecast hit' : '✗ Forecast missed'}</b>${g.fresh ? '<small>after a break</small>' : ''}${row('Average', `${fmt(b.avg)}`, `forecast ${fmt(g.f.lo)}–${fmt(g.f.hi)} · ${sign(g.err)}`)}${row('Best', fmt(b.best), `forecast about ${fmt(g.f.best)}`)}${row('At goal', `${b.at} of ${N}`, `forecast ${g.f.at}`)}</div>` : ''}
      <h3>What it says</h3><ul class="fcl">${says(r, p).map(t => `<li>${t}</li>`).join('')}</ul>
      <h3>Forecast for the next ${N}</h3><p class="soans">Average <b>${fmt(f.lo)}–${fmt(f.hi)}</b>, most likely about ${fmt(f.avg)} (${dir}). Best about ${fmt(f.best)}. About ${f.at} of ${N} at goal.${last ? '' : ''}</p></div>`;
  }
  function chart(R, W) {
    const S = R.slice(-14), H = 220; if (S.length < 2) return ''; const ys = S.flatMap(r => [r.b.avg, ...(r.got ? [r.got.f.lo, r.got.f.hi] : [])]).concat([S[S.length - 1].f.lo, S[S.length - 1].f.hi]), lo = Math.floor(Math.min(...ys) / 500) * 500, hi = Math.ceil(Math.max(...ys) / 500) * 500, n = S.length + 1, X = i => 48 + (W - 64) * (i + .5) / n, Y = v => 10 + (H - 40) * (hi - v) / (hi - lo || 1); let g = '';
    for (let v = lo; v <= hi; v += hi - lo > 3000 ? 1000 : 500) g += `<line class="g" x1="44" x2="${W - 12}" y1="${Y(v)}" y2="${Y(v)}"/><text x="38" y="${Y(v) + 4}" text-anchor="end">${(v / 1000).toFixed(1)}K</text>`;
    const bars = S.map((r, i) => r.got ? `<rect x="${X(i) - 7}" y="${Y(r.got.f.hi)}" width="14" height="${Math.max(2, Y(r.got.f.lo) - Y(r.got.f.hi))}" rx="3" class="fcb"/>` : '').join('') + (() => { const f = S[S.length - 1].f, i = S.length; return `<rect x="${X(i) - 7}" y="${Y(f.hi)}" width="14" height="${Y(f.lo) - Y(f.hi)}" rx="3" class="fcb nx"/><text x="${X(i)}" y="${H - 8}" text-anchor="middle">Next</text>`; })();
    const pts = S.map((r, i) => `<circle cx="${X(i)}" cy="${Y(r.b.avg)}" r="5.5" class="${r.got ? r.got.in ? 'in' : 'out' : 'nf'}"/>`).join('');
    return `<svg class="sov" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Average of each 25 launches against its forecast range">${g}${bars}<polyline fill="none" stroke="var(--mute)" stroke-width="1.5" points="${S.map((r, i) => `${X(i)},${Y(r.b.avg)}`).join(' ')}"/>${pts}<text x="${X(0)}" y="${H - 8}" text-anchor="middle">${fmt(S[0].b.from)}</text></svg><div class="sokey"><span><i class="fk"></i>Forecast range</span><span><i style="background:#2ee68a;border-radius:50%"></i>Landed inside</span><span><i style="background:#ff6b5e;border-radius:50%"></i>Missed</span></div>`;
  }
  let show = 6;
  function render() {
    const el = $('fcBox'); if (!el || $('tab-fore').hidden) return; const { R, open } = build(), W = Math.max(260, Math.min(620, el.clientWidth - 34)), G = R.filter(r => r.got), hit = G.filter(r => r.got.in).length, e = G.length ? avg(G.map(r => Math.abs(r.got.err))) : 0, L = R[R.length - 1];
    if (!R.length) { el.innerHTML = `<div class="panel"><p class="soans" style="margin:0"><b>${open.length} of ${N}</b> launches toward your first report.</p></div>`; return; }
    const ov = open.length ? avg(open.map(s => s.sp)) : null;
    el.innerHTML = `<div class="panel"><div class="fcbar"><i style="width:${open.length / N * 100}%"></i></div><p class="soans"><b>${open.length} of ${N}</b> toward the next report.${ov ? ` So far these average <b>${fmt(ov)}</b>. The forecast is ${fmt(L.f.lo)}–${fmt(L.f.hi)}${open.length >= 5 ? `, so you’re ${ov < L.f.lo ? 'below it' : ov > L.f.hi ? 'above it' : 'on track'}` : ''}.` : ''}</p></div>
      ${G.length ? `<div class="panel"><h2>How accurate the forecasts are</h2><div class="fcn"><b>${hit} of ${G.length}</b><span>averages landed inside the forecast range</span></div><p class="soans">Off by ${fmt(e)} RPM on average. The range is set to catch about 8 in 10${G.length >= 6 ? `, and it widens or narrows to match how the forecasts have really done` : ''}.</p>${chart(R, W)}</div>` : ''}
      ${R.slice(-show).reverse().map((r, j, a) => card(r, R[R.indexOf(r) - 1], !j)).join('')}${R.length > show ? `<button type="button" class="small" data-fc="more" style="width:100%;min-height:46px">Show earlier reports</button>` : ''}`;
  }
  // a toast when a set of 25 is finished
  let seen = null; setInterval(() => { const n = Math.floor(list().length / N); if (seen == null) seen = n; else if (n > seen) { seen = n; LL().toast(`${n * N} launches: your checkpoint report is ready on Home, Checkpoints`); if (!$('tab-fore').hidden) render(); } else if (!$('tab-fore').hidden && $('fcBox').dataset.n !== String(list().length)) { $('fcBox').dataset.n = list().length; render(); } }, 1500);
  const sec = document.createElement('section'); sec.id = 'tab-fore'; sec.hidden = true; sec.innerHTML = '<h1>Checkpoints</h1><p class="mute" style="margin:-6px 0 12px">Every 25 launches: what they show, a forecast for the next 25, and how the last forecast did.</p><div id="fcBox"></div>'; $('tab-best').after(sec);
  const hb = document.createElement('button'); hb.className = 'hb hb-main'; hb.dataset.go = 'fore'; hb.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 19h16M5 15l4-4 3 2 4-5"/><path d="M16 8h3v3" /><path d="M19 4v2M19 13v2" stroke-dasharray="1 2"/></svg><span><b>Checkpoints</b><small>A report every 25 launches, with a forecast</small></span>'; document.querySelector('.hb-best').after(hb);
  new MutationObserver(() => { if (!sec.hidden) render(); }).observe(sec, { attributes: true, attributeFilter: ['hidden'] });
  sec.addEventListener('click', e => { if (e.target.closest('[data-fc=more]')) { show += 10; render(); } });
  const css = document.createElement('style'); css.textContent = '.fch{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.fch small{color:var(--mute);font-size:14px}.fcp h3{font-size:15px;color:var(--mute);margin:14px 0 6px;font-weight:600}.fcl{margin:0;padding-left:20px;font-size:16px;line-height:1.5}.fcl li{margin:4px 0}.fcg{border-radius:12px;padding:10px 12px;margin:8px 0 4px;border:1px solid}.fcg.ok{border-color:#2ee68a;background:rgba(46,230,138,.07)}.fcg.no{border-color:#ff6b5e;background:rgba(255,107,94,.07)}.fcg>b{font-size:16px}.fcg>small{margin-left:8px;color:var(--mute)}.fcr{display:grid;grid-template-columns:72px auto 1fr;gap:8px;align-items:baseline;font-size:15px;margin-top:6px}.fcr span{color:var(--mute)}.fcr b{font-variant-numeric:tabular-nums}.fcr em{font-style:normal;color:var(--mute);font-size:14px;text-align:right}.fcbar{height:10px;border-radius:5px;background:var(--line);overflow:hidden}.fcbar i{display:block;height:100%;background:var(--acc)}.fcn{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.fcn b{font:700 40px/1 Rajdhani,Inter,sans-serif}.fcn span{color:var(--mute)}.sov .fcb{fill:rgba(140,150,200,.3);stroke:#9aa3d0}.sov .fcb.nx{stroke-dasharray:3 3}.sov .in{fill:#2ee68a;stroke:var(--bg);stroke-width:2}.sov .out{fill:#ff6b5e;stroke:var(--bg);stroke-width:2}.sov .nf{fill:var(--mute)}.sokey .fk{background:rgba(140,150,200,.3);border:1px solid #9aa3d0}';
  document.head.appendChild(css);
  window.LLFore = { build, render };
})();
