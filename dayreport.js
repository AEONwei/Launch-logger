/* Daily report: every launch from one day, what the numbers say, what went well, what held you back and what to work on.
   Everything is worked out from the saved launches. Power words only use launches that have a speed curve behind them. */
(() => {
  const $ = id => document.getElementById(id), LL = () => window.LL, fmt = n => Math.round(n).toLocaleString('en-US');
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, q = (a, p) => { const s = [...a].sort((x, y) => x - y), i = (s.length - 1) * p, k = Math.floor(i); return s.length ? s[k] + ((s[k + 1] ?? s[k]) - s[k]) * (i - k) : 0; }, med = a => q(a, .5);
  const clock = t => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const D = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }, name = (k, o = { weekday: 'long', month: 'long', day: 'numeric' }) => D(k).toLocaleDateString('en-US', o), short = k => name(k, { month: 'short', day: 'numeric' });
  const BREAK = 15 * 60e3, LOW = 3000, all = () => LL().shots.filter(s => s.player !== 2 && s.sp > 0), open = () => !$('tab-day').hidden;
  let day = null, txt = '';

  // one launch: the fastest speed that a neighbouring reading agrees with, how fast the pull began, and how long it built
  const memo = new Map();
  function look(s) {
    if (!s.curve || !s.curve.length) return null; const key = s.id + s.curve.length; if (memo.has(key)) return memo.get(key);
    const v = LL().speedOf(s.curve).filter(x => x > 0 && x <= s.sp * 1.03); let top = 0; v.forEach((x, i) => { if (x > top && [v[i - 1], v[i + 1]].some(y => y && Math.abs(y - x) / x <= .1)) top = x; });
    const pk = v.indexOf(Math.max(...v)), r = v.length < 4 || !top ? null : { top, start: v[0] < v[pk] * .6 ? v[0] : null, len: pk + 1 }; memo.set(key, r); return r;
  }
  function sets(l) { const o = []; l.forEach(s => { const p = o[o.length - 1]; if (!p || s.t - p[p.length - 1].t > BREAK) o.push([s]); else p.push(s); }); return o; }
  // compare the launches high in some measure with those low in it
  function split(l, f) { const r = l.map(s => ({ s, k: look(s) })).filter(x => x.k && x.k[f] != null); if (r.length < 36) return null; r.sort((a, b) => a.k[f] - b.k[f]); const n = Math.floor(r.length / 3), lo = r.slice(0, n), hi = r.slice(-n), a = avg(lo.map(x => x.s.sp)), b = avg(hi.map(x => x.s.sp)); return { lo: a, hi: b, n, gain: b / a - 1, at: med(hi.map(x => x.k[f])), from: med(lo.map(x => x.k[f])) }; }

  function study(k, A) {
    const raw = A.filter(s => s.day === k), half = raw.filter(s => s.half && !s.bad && !s.warm).length, easy = raw.filter(s => s.easy && !s.half && !s.bad && !s.warm).length, l = raw.filter(s => !s.bad && !s.warm && !s.half && !s.easy), good = l.filter(s => s.sp >= LOW), v = good.map(s => s.sp); if (v.length < 5) return { k, n: l.length, few: true, l, raw };
    const S = sets(l).map(x => ({ l: x, v: x.filter(s => s.sp >= LOW).map(s => s.sp), a: x[0].t, b: x[x.length - 1].t })).filter(x => x.v.length), big = S.filter(x => x.v.length >= 15), checked = good.map(s => ({ s, k: look(s) })).filter(x => x.k).sort((a, b) => b.k.top - a.k.top);
    const nums = raw.filter(s => s.n != null).map(s => s.n), miss = nums.length ? Math.max(...nums) - Math.min(...nums) + 1 - new Set(nums).size : 0;
    const r = { k, l, raw, half, easy, n: l.length + half + easy, v, med: med(v), avg: avg(v), lo: q(v, .25), hi: q(v, .75), S, big, miss: miss > 0 && miss < 3000 ? miss : 0, bad: raw.filter(s => s.bad).length, est: l.filter(s => s.est).length, low: l.length - good.length, curves: checked.length, best: checked[0] || null, high: Math.max(...v) };
    r.peak = r.best && checked.length >= good.length * .5 ? r.best.k.top : r.high; r.checked = r.peak !== r.high || !r.best || r.best.s.sp === r.high; const one = S.map(x => x.l.filter(s => s.sp >= LOW)).sort((a, b) => b.filter(look).length - a.filter(look).length)[0] || []; r.start = split(one, 'start'); r.len = split(one, 'len'); r.one = one.length ? clock(one[0].t) : ''; r.over = r.high > r.peak * 1.05; r.starts = med(checked.map(x => x.k.start).filter(Boolean));
    r.top = big.length ? big.reduce((a, b) => avg(b.v) > avg(a.v) ? b : a) : null; r.weak = big.length > 1 ? big.reduce((a, b) => avg(b.v) < avg(a.v) ? b : a) : null;
    // the strongest 25 in a row, and how the longest set ended
    let b = null; good.forEach((s, i) => { if (i < 24 || s.t - good[i - 24].t > 2 * 36e5) return; const a = avg(v.slice(i - 24, i + 1)); if (!b || a > b.a) b = { a, from: good[i - 24].t, to: s.t }; }); r.run = b; r.top25 = b ? b.a : null;
    const L = big.length ? big.reduce((a, b) => b.v.length > a.v.length ? b : a) : null; if (L && L.v.length >= 60) { const t = Math.floor(L.v.length / 4), blocks = [0, 1, 2, 3].map(i => avg(L.v.slice(i * t, i === 3 ? undefined : (i + 1) * t))), pk = Math.max(...blocks), at = blocks.indexOf(pk); r.long = { n: L.v.length, drop: 1 - blocks[3] / pk, at, after: Math.round((at + 1) * L.v.length / 4), pk, end: blocks[3] }; }
    return r;
  }
  const pct = x => Math.abs(Math.round(x * 100)) + '%', span = x => clock(x.a) + ' to ' + clock(x.b);

  function verdict(r, p) {
    const good = [], bad = [], next = [], cap = LL().cfg.cap || 200, total = r.n + r.miss, swing = (r.hi - r.lo) / r.med;
    if (p && r.med > p.med * 1.03) good.push(['Stronger than last time', `Your typical launch was ${fmt(r.med)}, up from ${fmt(p.med)} on ${short(p.k)}.`]);
    if (r.run) good.push(['Your strongest stretch', `You averaged ${fmt(r.run.a)} over 25 launches in a row, from ${clock(r.run.from)} to ${clock(r.run.to)}. That’s power you can repeat.`]);
    if (p && !p.few && (p.hi - p.lo) / p.med > swing * 1.15) good.push(['More consistent', `Half your launches landed between ${fmt(r.lo)} and ${fmt(r.hi)}. On ${short(p.k)} that range was ${fmt(p.hi - p.lo)} wide, and this time it was ${fmt(r.hi - r.lo)}.`]);
    else if (swing <= .14) good.push(['Steady', `Half your launches landed between ${fmt(r.lo)} and ${fmt(r.hi)}.`]);
    if (p && p.starts && r.starts > p.starts * 1.15) good.push(['Quicker starts', `Your pulls began at about ${fmt(r.starts)}, up from ${fmt(p.starts)} on ${short(p.k)}.`]);
    if (r.big.length > 2 && avg(r.big[r.big.length - 1].v) > avg(r.big[0].v) * 1.05) good.push(['You built through the day', `Your first long set averaged ${fmt(avg(r.big[0].v))} and your last averaged ${fmt(avg(r.big[r.big.length - 1].v))}.`]);

    if (total > cap * 1.2) bad.push(['A lot of launches', `${r.miss ? 'The Battle Pass counted about ' : 'You made '}${fmt(total)}, and your limit is ${cap}. That’s a heavy load for your arm.`]);
    if (r.start && r.start.gain > .04) bad.push(['Slow starts cost you power', `In your ${r.one} set, the third of your pulls that started slowest averaged ${fmt(r.start.lo)}. The third that started quickest averaged ${fmt(r.start.hi)}.`]);
    if (r.weak && r.top && avg(r.weak.v) < avg(r.top.v) * .85) bad.push(['One set was much weaker', `${span(r.weak)} averaged ${fmt(avg(r.weak.v))}, against ${fmt(avg(r.top.v))} in your best set.`]);
    if (r.long && r.long.drop > .03 && r.long.at < 3) bad.push(['You faded late', `In your longest set (${r.long.n} launches), the last quarter averaged ${fmt(r.long.end)}, down ${pct(r.long.drop)} from your peak.`]);
    if (r.len && r.len.gain > .05) bad.push(['Short pulls', `In your ${r.one} set, pulls that built speed for longer averaged ${fmt(r.len.hi)}. The shortest averaged ${fmt(r.len.lo)}.`]);
    if (swing > .2) bad.push(['Big swings', `Half your launches landed between ${fmt(r.lo)} and ${fmt(r.hi)}, which is a wide range.`]);
    if (p && r.med < p.med * .97) bad.push(['Lower than last time', `Your typical launch was ${fmt(r.med)}, down from ${fmt(p.med)} on ${short(p.k)}.`]);

    if (r.start && r.start.gain > .04) next.push(['Start the pull quicker', `Take up the slack first, then speed up smoothly right away. No jerk, and stop if your shoulder hurts. Aim for a starting speed near ${fmt(Math.round(r.start.at / 100) * 100)}. Try 10 launches thinking only about the start.`]);
    if (total > cap * 1.2 || (r.long && r.long.drop > .03 && r.long.at < 3)) next.push(['Stop while you’re strong', `Keep sets to about 50 launches, and stay near ${cap} for the day.${r.long && r.long.at < 3 && r.long.drop > .03 ? ` In your longest set, your power slipped after about ${r.long.after} launches.` : ''}`]);
    if (r.len && r.len.gain > .05) next.push(['Use the whole string', 'Pull in one straight line until the string runs out, then stop. Keep it smooth, with no jerk at the end.']);
    if (swing > .2 && next.length < 3) next.push(['Find your repeatable launch', `Make 10 launches within 500 of ${fmt(r.med)} before you push for more.`]);
    if (!next.length) next.push(['Keep this going', `Aim for 25 in a row averaging ${fmt(Math.round((r.run ? r.run.a : r.med) / 50) * 50 + 100)}.`]);
    return { good: good.slice(0, 4), bad: bad.slice(0, 4), next: next.slice(0, 3) };
  }

  /* ---------- pictures ---------- */
  const path = p => p.map((a, i) => (i ? 'L' : 'M') + a[0].toFixed(1) + ' ' + a[1].toFixed(1)).join(''), tick = v => v >= 1e4 ? v / 1e3 + 'K' : fmt(v);
  function axis(lo, hi, W, H, y) { const st = [250, 500, 1000, 2000].find(x => (hi - lo) / x <= 4.01) || 4000; let g = ''; for (let v = Math.ceil(lo / st) * st; v <= hi; v += st) g += `<line class="g" x1="46" x2="${W - 8}" y1="${y(v)}" y2="${y(v)}"/><text x="38" y="${y(v) + 4}" text-anchor="end">${tick(v)}</text>`; return g; }
  // the day in order: each launch is a dot, the line is the average of the last 20, and it breaks between sets
  // the day in order: every launch is its own dot (10K+ amber, 9K+ blue), a faint line averages the last 20. Tap or drag to read any launch.
  const FL = {}; let flN = 0;
  function flow(r, W) {
    const H = 240, n = r.v.length, gap = 10, w = W - 62, tot = n + gap * (r.S.length - 1), lo = Math.floor(Math.min(...r.v) / 1000) * 1000, hi = Math.max(Math.ceil(Math.max(...r.v) / 1000) * 1000, Math.max(...r.v) > 8500 ? 1e4 + 500 : 0), y = v => H - 26 - (H - 40) * (v - lo) / (hi - lo); let i = 0, d0 = '', d9 = '', d10 = '', lines = '', lab = '', last = -99, no = 0; const P = [];
    r.S.forEach((x, k) => { const x0 = 50 + w * i / tot, G = x.l.filter(s => s.sp >= LOW), pts = x.v.map((v, j) => { const X = 50 + w * (i + j) / tot, m = `M${X.toFixed(1)} ${y(v).toFixed(1)}h0`; if (v >= 1e4) d10 += m; else if (v >= 9000) d9 += m; else d0 += m; P.push([+X.toFixed(1), v, G[j] ? G[j].t : 0, ++no]); return j >= 9 ? [X, y(avg(x.v.slice(Math.max(0, j - 19), j + 1)))] : null; }).filter(Boolean); if (pts.length > 1) lines += path(pts); if (x0 - last > 62 && x0 < W - 50) { lab += `<text x="${x0}" y="${H - 6}">${clock(x.a)}</text>`; last = x0; } i += x.v.length + gap; });
    const ten = hi >= 1e4 && lo < 1e4 ? `<line x1="46" x2="${W - 8}" y1="${y(1e4)}" y2="${y(1e4)}" stroke="#ffb547" stroke-dasharray="5 4" stroke-width="1.5"/><text x="${W - 10}" y="${y(1e4) - 5}" text-anchor="end" style="fill:#ffb547">10K</text>` : '';
    const id = 'fl' + (++flN), sw = n > 400 ? 3.5 : n > 150 ? 4.5 : 6; FL[id] = { P, y, H, W }; if (flN > 40) delete FL['fl' + (flN - 40)];
    return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Every launch of the day in order. Tap to read one." data-fl="${id}" style="touch-action:pan-y;cursor:crosshair">${axis(lo, hi, W, H, y)}${ten}<path class="dots" style="stroke-width:${sw}" d="${d0}"/><path class="dots d9" style="stroke-width:${sw}" d="${d9}"/><path class="dots d10" style="stroke-width:${sw + 1}" d="${d10}"/><path class="avg" d="${lines}"/>${lab}<text x="${W - 8}" y="${H - 6}" text-anchor="end">${fmt(n)} launches</text><g class="fltip"></g></svg>`;
  }
  function flPick(svg, ev) {
    const f = FL[svg.dataset.fl]; if (!f) return; const r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) * f.W / r.width; let best = null, bd = 1e9; for (const p of f.P) { const dd = Math.abs(p[0] - x); if (dd < bd) { bd = dd; best = p; } } if (!best) return;
    const g = svg.querySelector('.fltip'), Y = f.y(best[1]), tx = `#${best[3]} · ${fmt(best[1])}${best[2] ? ' · ' + new Date(best[2]).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : ''}`, bw = tx.length * 7 + 16, bx = Math.min(Math.max(best[0] - bw / 2, 48), f.W - bw - 4), by = Math.max(Y - 34, 2);
    g.innerHTML = `<line x1="${best[0]}" x2="${best[0]}" y1="14" y2="${f.H - 22}" stroke="#e9e7ff" stroke-opacity=".35"/><circle cx="${best[0]}" cy="${Y}" r="6" fill="none" stroke="#e9e7ff" stroke-width="2"/><rect x="${bx}" y="${by}" width="${bw}" height="24" rx="6" fill="#0e0f1c" stroke="#e9e7ff" stroke-opacity=".4"/><text x="${bx + bw / 2}" y="${by + 16}" text-anchor="middle" style="fill:#e9e7ff;font-weight:600">${tx}</text>`;
  }
  for (const t of ['pointerdown', 'pointermove']) document.addEventListener(t, e => { const s = e.target.closest && e.target.closest('svg[data-fl]'); if (!s || (t === 'pointermove' && e.pointerType !== 'mouse' && !e.buttons)) return; flPick(s, e); });
  // the road to 10K: how many tries it took to reach 10,000, per set and across the day, and the trend per 100 tries
  const TEN = 1e4, ok10 = s => s.sp >= TEN && (!s.curve || s.curve.filter(x => x > 0).length >= 12);
  function road(r) {
    const T = r.l, first = T.findIndex(ok10), hits = T.filter(ok10).length, v = r.v, n = v.length;
    let slope = 0; if (n >= 20) { const mx = (n - 1) / 2, my = avg(v); let a = 0, b = 0; v.forEach((y, x) => { a += (x - mx) * (y - my); b += (x - mx) ** 2; }); slope = a / b * 100; }
    const trend = n < 20 ? '' : Math.abs(slope) < 30 ? `Across the day your launches stayed level, within ${fmt(30)} RPM per 100 tries.` : `Across the day your launches ${slope > 0 ? 'rose' : 'fell'} about ${fmt(Math.abs(slope))} RPM per 100 tries.`;
    const head = first < 0 ? `No launch reached 10,000 this day. Your best was ${fmt(r.peak)}.` : `Your first 10K came on try <b>${first + 1}</b> of the day. You hit 10K+ <b>${hits}</b> time${hits === 1 ? '' : 's'} in ${fmt(T.length)} tries${hits > 1 ? `, about 1 in every ${Math.round(T.length / hits)}` : ''}.`;
    const sets = r.S.map(x => { const i = x.l.findIndex(ok10), h = x.l.filter(ok10).length; return `<div><span>${clock(x.a)}</span><span>${i < 0 ? '—' : fmt(i + 1)}</span><span>${h}</span><b>${h ? '1 in ' + Math.round(x.l.length / h) : '—'}</b></div>`; }).join('');
    const B = []; for (let i = 0; i < T.length; i += 10) { const c = T.slice(i, i + 10), g = c.filter(s => s.sp >= LOW).map(s => s.sp); B.push({ a: i + 1, b: i + c.length, av: avg(g), hi: g.length ? Math.max(...g) : 0, h: c.filter(ok10).length }); }
    const top = Math.max(...B.map(x => x.av)), blocks = B.map(x => `<div${x.av === top ? ' class="on"' : ''}><span>${x.a}–${x.b}${x.av === top ? ' ★' : ''}</span><span>${x.av ? fmt(x.av) : '—'}</span><span>${x.hi ? fmt(x.hi) : '—'}</span><b>${x.h || ''}</b></div>`).join('');
    return `<div class="panel"><h2>Road to 10K</h2><p style="margin:0 0 6px">${head}</p>${trend ? `<p class="scnote" style="margin-top:0">${trend}</p>` : ''}
      <h3 class="aimh">Each set</h3><div class="dys"><div class="h"><span>Set</span><span>Tries to 10K</span><span>10K+ hits</span><span>How often</span></div>${sets}</div>
      <h3 class="aimh">Every 10 tries</h3><div class="dys"><div class="h"><span>Tries</span><span>Average</span><span>Best</span><span>10K+</span></div>${blocks}</div>
      <p class="scnote">Tries count every pull in order, slips included. A 10K only counts when its speed curve backs it up. ★ marks your strongest 10.</p></div>`;
  }
  // today's launches as one chart, for the RPM trainer and anywhere else that wants it
  function todayChart(W) {
    const h = todayPanel(W); return h.replace('<div class="panel dyc"><h2>Today’s launches</h2>', '<div class="dyc rptoday"><h3 class="aimh">Today’s launches</h3>');
  }
  function todayPanel(W) {
    const t = new Date(), k = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
    const r = study(k, all().sort((a, b) => a.t - b.t)); if (r.few) return `<div class="panel"><h2>Today’s launches</h2><p class="scnote" style="margin:0">Your chart of every launch starts after 5 launches today.</p></div>`;
    const T = r.l, first = T.findIndex(ok10), hits = T.filter(ok10).length;
    return `<div class="panel dyc"><h2>Today’s launches</h2><div class="dys" style="margin:0 0 6px"><div class="h"><span>Launches</span><span>Typical</span><span>Best</span><span>10K+</span></div><div><span>${fmt(r.n)}</span><span>${fmt(r.med)}</span><span>${fmt(r.peak)}</span><b>${hits}${first >= 0 ? ` <small style="font-weight:400;color:var(--mute)">(first on try ${first + 1})</small>` : ''}</b></div></div>${flow(r, W)}<p class="scnote"><span class="k d"></span>Each launch, <span style="color:#6fc3ff">9K+</span>, <span style="color:#ffb547">10K+</span> <span class="k l"></span>Average of the last 20. Tap the chart to read any launch. Dashed line is 10K. <button class="small" data-rp="dayrep">Full daily report</button></p></div>`;
  }
  /* ---------- compare days ---------- */
  let view = 'one', picks = null; // picks: up to 3 days, each keeping its own colour slot
  const HUE = ['#3987e5', '#d95926', '#199e70'];
  // names at the line ends, pushed apart so they never overlap
  function ends(l, lo, hi) { const o = l.map(x => ({ ...x })).sort((a, b) => a.y - b.y); o.forEach((x, i) => { x.ly = i ? Math.max(x.y, o[i - 1].ly + 17) : Math.max(lo, x.y); }); const over = o.length ? o[o.length - 1].ly - hi : 0; if (over > 0) for (let i = o.length - 1; i >= 0; i--) o[i].ly = Math.min(o[i].ly, i === o.length - 1 ? hi : o[i + 1].ly - 17); return o; }
  // three stats on one RPM scale, one point per day
  const STATS = [['peak', 'Best launch', 'Best'], ['top25', 'Best 25 in a row', 'Best 25'], ['med', 'Typical launch', 'Typical']];
  function progress(days, W) {
    const H = 250, R = 74, all = days.flatMap(d => STATS.map(s => d[s[0]]).filter(Boolean)), lo = Math.floor(Math.min(...all) / 1000) * 1000, hi = Math.ceil(Math.max(...all) / 1000) * 1000, x = i => 62 + (W - 62 - R) * (days.length === 1 ? .5 : i / (days.length - 1)), y = v => H - 30 - (H - 46) * (v - lo) / (hi - lo), ev = Math.ceil(days.length / (W / 78));
    const L = STATS.map(([k, n, t], c) => ({ c, t, p: days.map((d, i) => d[k] ? [x(i), y(d[k])] : null).filter(Boolean) })).filter(z => z.p.length);
    return `<svg id="cpProg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Best launch, best 25 in a row and typical launch for each day">${axis(lo, hi, W - R + 20, H, y)}<g id="cpCur"></g>${L.map(z => `<path class="ln" style="stroke:${HUE[z.c]}" d="${path(z.p)}"/>${z.p.map(q => `<circle class="pt" style="fill:${HUE[z.c]}" cx="${q[0]}" cy="${q[1]}" r="5"/>`).join('')}`).join('')}${ends(L.map(z => ({ t: z.t, y: z.p[z.p.length - 1][1] })), 16, H - 34).map(z => `<text class="v" x="${W - R + 18}" y="${z.ly + 4}">${z.t}</text>`).join('')}${days.map((d, i) => (days.length - 1 - i) % ev ? '' : `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${short(d.k)}</text>`).join('')}${days.map((d, i) => `<rect data-cp="${d.k}" x="${x(i) - Math.max(20, (W - R - 62) / Math.max(1, days.length - 1) / 2)}" y="0" width="${Math.max(40, (W - R - 62) / Math.max(1, days.length - 1))}" height="${H}" fill="transparent"/>`).join('')}</svg>`;
  }
  // each chosen day as one line from its first launch to its last, so a short day and a long day can be laid over each other
  function curveOf(d) { const n = 30, w = Math.max(6, Math.round(d.v.length * .07)); return Array.from({ length: n }, (_, i) => { const c = (d.v.length - 1) * i / (n - 1); return avg(d.v.slice(Math.max(0, Math.round(c - w)), Math.round(c + w) + 1)); }); }
  function overlay(sel, W) {
    const H = 240, R = 58, C = sel.map(x => ({ ...x, p: curveOf(x.d) })), f = C.flatMap(c => c.p), lo = Math.floor(Math.min(...f) / 500) * 500, hi = Math.ceil(Math.max(...f) / 500) * 500, x = i => 50 + (W - 50 - R) * i / 29, y = v => H - 30 - (H - 44) * (v - lo) / (hi - lo || 1);
    return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Average RPM through each chosen day">${axis(lo, hi, W - R + 12, H, y)}${C.map(c => `<path class="ln" style="stroke:${HUE[c.c]}" d="${path(c.p.map((v, i) => [x(i), y(v)]))}"/><circle class="pt" style="fill:${HUE[c.c]}" cx="${x(29)}" cy="${y(c.p[29])}" r="4.5"/>`).join('')}${ends(C.map(c => ({ t: short(c.d.k), y: y(c.p[29]) })), 14, H - 34).map(z => `<text class="v" x="${W - R + 10}" y="${z.ly + 4}">${z.t}</text>`).join('')}<text x="50" y="${H - 8}">First launch</text><text x="${x(29)}" y="${H - 8}" text-anchor="end">Last</text></svg>`;
  }
  // [label, value, how to show it, which way is better]
  const ROWS = [['Typical launch', d => d.med, fmt, 1], ['Best launch', d => d.peak, fmt, 1], ['Best 25 in a row', d => d.top25, fmt, 1], ['Swing', d => d.hi - d.lo, v => '±' + fmt(v / 2), -1], ['Starting speed', d => d.starts, fmt, 1], ['Over 8,000', d => d.v.filter(v => v >= 8000).length / d.v.length * 100, v => Math.round(v) + '%', 1], ['Launches', d => d.n + d.miss, fmt, 0]];
  function change(days) { if (days.length < 2) return ''; const a = days[days.length - 2], b = days[days.length - 1], x = b.med - a.med; return Math.abs(x) < 40 ? `Your typical launch on ${short(b.k)} matched ${short(a.k)}.` : `Your typical launch went ${x > 0 ? 'up' : 'down'} ${fmt(Math.abs(x))} from ${short(a.k)} to ${short(b.k)}.`; }
  function compare(days, W) {
    if (days.length < 2) return '<div class="panel"><p class="mute" style="margin:0">You need two days with at least 10 launches to compare.</p></div>';
    if (!picks) picks = days.slice(-3).map((d, c) => ({ k: d.k, c })); picks = picks.filter(p => days.some(d => d.k === p.k)); const sel = picks.map(p => ({ c: p.c, d: days.find(d => d.k === p.k) })).sort((a, b) => a.d.k < b.d.k ? -1 : 1), last = days.slice(-10);
    return `<div class="panel"><h2>Progress over time</h2><p class="scnote" style="margin-top:0">${change(last)}</p><div class="cpkey">${STATS.map((s, i) => `<span><i style="background:${HUE[i]}"></i>${s[1]}</span>`).join('')}</div>${progress(last, W)}<p class="scnote" id="cpRead" role="status">Tap a day to see its numbers. Higher is better on all three lines.</p></div>
      <div class="panel"><h2>Days on top of each other</h2><p class="scnote" style="margin-top:0">Pick up to three days. A line that drops toward the right can mean you were tiring.</p><div class="cpdays" role="group" aria-label="Days to compare">${days.slice(-14).map(d => { const p = picks.find(x => x.k === d.k); return `<button data-pk="${d.k}" aria-pressed="${!!p}"><i style="${p ? `background:${HUE[p.c]}` : ''}"></i>${short(d.k)}</button>`; }).join('')}</div>${sel.length ? overlay(sel, W) : '<p class="scnote">Pick a day to draw its line.</p>'}</div>
      ${sel.length ? `<div class="panel"><h2>Side by side</h2><div class="cpt" style="--n:${sel.length}"><div class="h"><span></span>${sel.map(s => `<span><i style="background:${HUE[s.c]}"></i>${short(s.d.k)}</span>`).join('')}</div>${ROWS.map(([n, f, show, way]) => { const v = sel.map(s => f(s.d) || null), ok = v.filter(x => x != null), top = way && ok.length > 1 ? (way > 0 ? Math.max(...ok) : Math.min(...ok)) : null; return `<div><span>${n}</span>${v.map(x => x == null ? '<span>—</span>' : `<span${x === top ? ' class="top"' : ''}>${x === top ? '★ ' : ''}${show(x)}</span>`).join('')}</div>`; }).join('')}</div><p class="scnote">★ is the best of these days. Swing is how far your usual launches sit either side of the middle, so smaller is steadier. Starting speed is how fast your pull begins.</p></div>` : ''}`;
  }
  const pair = (t, a, la, b, lb) => { const m = Math.max(a, b); return `<h3 class="aimh">${t}</h3>${[[la, a], [lb, b]].map(([n, v]) => `<div class="dyp"><span>${n}</span><i><u style="width:${100 * v / m}%"></u></i><b>${fmt(v)}</b></div>`).join('')}`; };
  const list = (t, l, c) => l.length ? `<div class="panel dyl ${c}"><h2>${t}</h2>${l.map(([a, b]) => `<div><b>${a}</b><p>${b}</p></div>`).join('')}</div>` : '';
  const isT = k => (LL().cfg.tdays || ['2026-12-15', '2026-12-16']).includes(k) || (window.LLTour && LLTour.games ? LLTour.games().some(g => g.where && LL().shots.length && new Date(g.t).toDateString() === D(k).toDateString()) : false);

  function render() {
    const el = $('dayBox'); if (!el || !open()) return; const A = all().sort((a, b) => a.t - b.t), keys = [...new Set(A.map(s => s.day))].sort(); if (!keys.length) { el.innerHTML = '<div class="panel"><p class="mute" style="margin:0">Your first report shows here after a day of launches.</p></div>'; return; }
    if (!keys.includes(day)) day = keys[keys.length - 1]; const at = keys.indexOf(day), W = Math.max(260, Math.min(760, el.clientWidth - 34)), st = keys.map(k => study(k, A)), r = st[at], p = st.slice(0, at).reverse().find(x => !x.few && x.v.length >= 20) || null;
    const nav = `<div class="dynav"><button data-dy="-1" aria-label="Day before"${at ? '' : ' disabled'}>‹</button><select id="dySel" aria-label="Day">${keys.map(k => `<option value="${k}"${k === day ? ' selected' : ''}>${name(k)}</option>`).reverse().join('')}</select><button data-dy="1" aria-label="Day after"${at < keys.length - 1 ? '' : ' disabled'}>›</button></div>`, tabs = `<div class="dyv" role="group" aria-label="Report view"><button data-dy="one" aria-pressed="${view === 'one'}">One day</button><button data-dy="cmp" aria-pressed="${view === 'cmp'}">Compare days</button></div>`, tag = `<button class="small dytag" data-dy="t" aria-pressed="${isT(day)}">${isT(day) ? 'Tournament day' : 'Mark as tournament day'}</button>`;
    if (view === 'cmp') { el.innerHTML = tabs + compare(st.filter(x => !x.few && x.v.length >= 10), W); return; }
    if (r.few) { el.innerHTML = tabs + nav + `<div class="panel"><p class="mute" style="margin:0">Only ${r.n} launch${r.n === 1 ? '' : 'es'} counted this day, which is too few for a report.</p></div>`; return; }
    const V = verdict(r, p), notes = []; { const c = window.LLCheck && LLCheck.line(day); if (c) notes.push(c); }
    if (r.over) notes.push(`The highest number the Battle Pass showed was ${fmt(r.high)}. ${r.l.find(s => s.sp === r.high).curve ? 'Its speed curve doesn’t back that up, so' : 'It was recovered without a speed curve, so it can’t be checked, and'} this report uses ${fmt(r.peak)} as your best.`);
    if (r.bad) notes.push(`${r.bad} reading${r.bad > 1 ? 's were' : ' was'} left out as ${r.bad > 1 ? 'sensor misreads' : 'a sensor misread'}.`); if (r.easy) notes.push(`${r.easy} Solo battle launch${r.easy > 1 ? 'es' : ''} marked Position ${r.easy > 1 ? 'were' : 'was'} left out of the averages.`); if (r.half) notes.push(`${r.half} launch${r.half > 1 ? 'es were' : ' was'} left out of the averages because the Battle Pass missed the pull and read too low. Waiting 3 seconds after loading helps.`); if (r.miss) notes.push(`${fmt(r.miss)} launch${r.miss > 1 ? 'es were' : ' was'} never saved. The Battle Pass only keeps about 50, so older ones are lost if the app isn’t connected.`); if (r.est) notes.push(`${fmt(r.est)} launches were recovered after a disconnect, so their times are estimates.`); if (r.low) notes.push(`${r.low} launch${r.low > 1 ? 'es' : ''} under ${fmt(LOW)} count${r.low > 1 ? '' : 's'} as slips and stay${r.low > 1 ? '' : 's'} out of the averages.`);
    const pairs = [r.start && r.start.gain > .02 ? pair('How fast the pull started', r.start.hi, 'Quick start', r.start.lo, 'Slow start') : '', r.len && r.len.gain > .02 ? pair('How long it built speed', r.len.hi, 'Long build', r.len.lo, 'Short build') : ''].join('');
    txt = [`DAILY REPORT, ${name(day)}${isT(day) ? ' (tournament day)' : ''}`, `Typical ${fmt(r.med)}, best ${fmt(r.peak)}, ${fmt(r.n)} launches`, ...[['What went well', V.good], ['What held you back', V.bad], ['Work on next', V.next]].flatMap(([t, l]) => l.length ? ['', t, ...l.map(x => `- ${x[0]}: ${x[1]}`)] : []), '', ...notes].join('\n');
    el.innerHTML = `${tabs}${nav}${tag}
      <div class="panel schero"><small>Typical launch</small><b>${fmt(r.med)}</b><div><span><b>${fmt(r.peak)}</b>best</span><span><b>${fmt(r.n)}</b>launches</span><span><b>${r.S.length}</b>set${r.S.length > 1 ? 's' : ''}</span></div>${p ? `<p>${Math.abs(r.med - p.med) < 40 ? 'About the same as' : `${fmt(Math.abs(r.med - p.med))} ${r.med > p.med ? 'higher ▲' : 'lower ▼'} than`} ${short(p.k)}</p>` : ''}</div>
      <div class="panel"><h2>How the day went</h2>${flow(r, W)}<p class="scnote"><span class="k d"></span>Each launch, <span style="color:#6fc3ff">9K+</span>, <span style="color:#ffb547">10K+</span> <span class="k l"></span>Average of the last 20. Tap the chart to read any launch. Gaps are breaks of 15 minutes or more.</p>
        <div class="dys"><div class="h"><span>Set</span><span>Launches</span><span>Average</span><span>High</span></div>${r.S.map(x => `<div${x === r.top ? ' class="on"' : ''}><span>${clock(x.a)}${x === r.top ? ' ★' : ''}</span><span>${x.v.length}</span><span>${fmt(avg(x.v))}</span><b>${fmt(Math.max(...x.v))}</b></div>`).join('')}</div></div>
      ${road(r)}
      ${list('What went well', V.good, 'up')}${list('What held you back', V.bad, 'dn')}${list('Work on next', V.next, 'nx')}
      ${pairs ? `<div class="panel"><h2>What made the difference</h2>${pairs}<p class="scnote">Average RPM for the top and bottom third of your pulls in the ${r.one} set. These go together in your data, but that doesn’t prove one causes the other.</p></div>` : ''}
      ${notes.length ? `<div class="panel"><h2>About the numbers</h2><ul class="dyn">${notes.map(n => `<li>${n}</li>`).join('')}</ul></div>` : ''}
      <div class="row" style="margin-bottom:12px"><button data-dy="copy">Copy report</button><button data-dy="hist">See every launch</button><button data-dy="best">See your best 15</button></div><textarea id="dyOut" rows="6" readonly hidden aria-label="Daily report text"></textarea>`;
  }
  const box = $('dayBox');
  box.addEventListener('click', async e => {
    const c = e.target.closest('[data-cp]'), pk = e.target.closest('[data-pk]');
    if (c) { const d = study(c.dataset.cp, all().sort((a, b) => a.t - b.t)), x = +c.getAttribute('x') + c.getAttribute('width') / 2; $('cpRead').innerHTML = `<b>${name(d.k, { month: 'long', day: 'numeric' })}:</b> best ${fmt(d.peak)}, best 25 ${d.top25 ? fmt(d.top25) : 'not enough launches'}, typical ${fmt(d.med)}`; $('cpCur').innerHTML = `<line x1="${x}" x2="${x}" y1="8" y2="220"/>`; return; }
    if (pk) { const k = pk.dataset.pk, i = picks.findIndex(p => p.k === k), y = scrollY; if (i >= 0) picks.splice(i, 1); else { if (picks.length === 3) picks.shift(); picks.push({ k, c: [0, 1, 2].find(c => !picks.some(p => p.c === c)) }); } render(); scrollTo(0, y); return; }
    const b = e.target.closest('[data-dy]'); if (!b) return; if (b.dataset.dy === 'one' || b.dataset.dy === 'cmp') { view = b.dataset.dy; render(); return; } const k = b.dataset.dy, keys = [...new Set(all().map(s => s.day))].sort();
    if (k === 'best') { LLBest.open(day); return; } if (k === 'hist') { LL().go('history'); const s = $('histDay'); if (s) { s.value = day; s.dispatchEvent(new Event('change')); } }
    else if (k === 't') { const c = LL().cfg, l = c.tdays || ['2026-12-15', '2026-12-16']; c.tdays = l.includes(day) ? l.filter(x => x !== day) : [...l, day]; LL().saveCfg(); render(); }
    else if (k === 'copy') { try { await navigator.clipboard.writeText(txt); LL().toast('Report copied'); } catch (x) { const o = $('dyOut'); o.hidden = false; o.value = txt; o.select(); LL().toast('Select all and copy the text below.'); } }
    else { day = keys[keys.indexOf(day) + +k] || day; render(); scrollTo(0, 0); } });
  box.addEventListener('change', e => { if (e.target.id === 'dySel') { day = e.target.value; render(); scrollTo(0, 0); } });
  let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(render, 150); });
  window.LLDay = { render, todayPanel, todayChart, study: k => study(k, all().sort((a, b) => a.t - b.t)), text: () => txt, open(k) { day = k || null; LL().go('day'); } }; render();
})();
