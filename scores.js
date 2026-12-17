/* Scores: your game scores and launch history as pictures. Opened from Zen mode or Home.
   Everything is drawn from saved launches. Warm-ups, misreads and Player 2 are left out. */
(() => {
  const $ = id => document.getElementById(id), LL = () => window.LL;
  const fmt = n => Math.round(n).toLocaleString('en-US'), avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  const mine = () => LL().shots.filter(s => !s.warm && !s.bad && !s.half && !s.easy && s.player !== 2 && s.sp > 0);
  const when = t => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const dayName = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const BREAK = 15 * 60e3, RANGES = [['session', 'This session'], ['day', 'Today'], ['week', '7 days'], ['all', 'All']];
  let range = 'session', sel = null, more = 12, zen = false, geo = null;

  function sessions(l) { const o = []; l.forEach(s => { const p = o[o.length - 1]; if (!p || s.t - p[p.length - 1].t > BREAK) o.push([s]); else p.push(s); }); return o; }
  // the launches being shown, and the stretch just before them to compare with
  function pick(all) {
    const day0 = new Date().setHours(0, 0, 0, 0), cut = (a, b) => all.filter(s => s.t >= a && s.t < b);
    if (range === 'session') { const s = sessions(all); return [s[s.length - 1] || [], s[s.length - 2] || [], 'the session before']; }
    if (range === 'day') { const l = cut(day0, Infinity), b = all.filter(s => s.t < day0), d = b.length ? new Date(b[b.length - 1].t).setHours(0, 0, 0, 0) : 0; return [l, b.filter(s => s.t >= d), b.length ? dayName(d) : '']; }
    if (range === 'week') { const a = day0 - 6 * 864e5; return [cut(a, Infinity), cut(a - 7 * 864e5, a), 'the 7 days before']; }
    return [all, [], ''];
  }
  // speed readings through the pull, without stray sensor spikes
  const memo = new Map();
  function curve(s) { if (!s.curve || !s.curve.length) return []; const k = s.id + s.curve.length; if (!memo.has(k)) memo.set(k, LL().speedOf(s.curve).filter(v => v > 0 && v <= s.sp * 1.08)); return memo.get(k); }
  const line = p => p.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('');
  function nice(lo, hi) { const st = [250, 500, 1000, 2000, 2500, 5000].find(x => (hi - lo) / x <= 4) || 5000; return { lo: Math.max(0, Math.floor(lo / st) * st), hi: Math.ceil((hi + 1) / st) * st, st }; }
  const tick = v => v >= 1e4 ? (v / 1e3).toFixed(v % 1e3 ? 1 : 0) + 'K' : fmt(v);

  function timeline(l, W) {
    const H = 210, L = 46, R = 12, T = 26, B = 24, sp = l.map(s => s.sp), ax = nice(Math.min(...sp), Math.max(...sp)), n = l.length;
    const x = i => n === 1 ? (L + W - R) / 2 : L + 6 + (W - L - R - 12) * i / (n - 1), y = v => H - B - (H - T - B) * (v - ax.lo) / (ax.hi - ax.lo);
    geo = { l, x, y, n, L, W, R }; let g = ''; for (let v = ax.lo; v <= ax.hi + 1; v += ax.st) g += `<line class="g" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${tick(v)}</text>`;
    const win = n > 200 ? 25 : n > 60 ? 10 : 5, av = l.map((s, i) => [x(i), y(avg(sp.slice(Math.max(0, i - win + 1), i + 1)))]).slice(Math.min(win - 1, n - 1));
    const b = sp.indexOf(Math.max(...sp)), bx = x(b), by = y(sp[b]), anchor = bx < W * .25 ? 'start' : bx > W * .75 ? 'end' : 'middle', r = n > 300 ? 3 : n > 80 ? 5 : 8;
    const multi = dayName(l[0].t) !== dayName(l[n - 1].t), ends = multi ? [dayName(l[0].t), dayName(l[n - 1].t)] : [new Date(l[0].t), new Date(l[n - 1].t)].map(d => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }));
    return [`<svg id="scLine" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${n} launches in order, best ${fmt(sp[b])}">${g}<path class="dots" style="stroke-width:${r}" d="${l.map((s, i) => `M${x(i).toFixed(1)} ${y(s.sp).toFixed(1)}h0`).join('')}"/>${n >= win + 2 ? `<path class="avg" d="${line(av)}"/>` : ''}<circle class="best" cx="${bx}" cy="${by}" r="5.5"/><text class="v" x="${bx}" y="${by - 12}" text-anchor="${anchor}">Best ${fmt(sp[b])}</text><g id="scCur"></g><text x="${L}" y="${H - 5}">${ends[0]}</text>${n > 1 ? `<text x="${W - R}" y="${H - 5}" text-anchor="end">${ends[1]}</text>` : ''}</svg>`, n >= win + 2 ? win : 0];
  }
  function shape(s, W, H, big) {
    const v = curve(s); if (v.length < 3) return ''; const T = big ? 24 : 6, B = big ? 8 : 3, top = Math.max(...v), x = i => 5 + (W - 10) * i / (v.length - 1), y = q => H - B - (H - T - B) * q / top, p = v.map((q, i) => [x(i), y(q)]), k = v.indexOf(top), kx = x(k);
    return `<svg viewBox="0 0 ${W} ${H}" ${big ? `width="${W}" height="${H}"` : 'preserveAspectRatio="none"'} aria-hidden="true"><path class="area" d="${line(p)}L${x(v.length - 1)} ${H - B}L${x(0)} ${H - B}Z"/><path class="avg" d="${line(p)}"/>${big ? `<circle class="best" cx="${kx}" cy="${y(top)}" r="5"/><text class="v" x="${kx}" y="${y(top) - 10}" text-anchor="${kx < W * .25 ? 'start' : kx > W * .75 ? 'end' : 'middle'}">Fastest here</text>` : ''}</svg>`;
  }
  function spread(l, W) {
    const st = 500, m = new Map(); l.forEach(s => { const k = Math.floor(s.sp / st) * st; m.set(k, (m.get(k) || 0) + 1); }); const ks = [...m.keys()], lo = Math.min(...ks), hi = Math.max(...ks), n = (hi - lo) / st + 1, H = 150, B = 22, T = 22, w = (W - 8) / n, bw = Math.min(40, w - 2), mx = Math.max(...m.values());
    const top = ks.filter(k => m.get(k) === mx).sort((a, b) => b - a)[0]; let o = `<line class="g" x1="0" x2="${W}" y1="${H - B}" y2="${H - B}"/>`; const each = Math.ceil(n / (W / 62));
    for (let i = 0; i < n; i++) { const k = lo + i * st, c = m.get(k) || 0, h = (H - T - B) * c / mx, cx = 4 + w * (i + .5), r = Math.min(4, h, bw / 2); if (c) o += `<path class="bar${k === top ? ' on' : ''}" d="M${cx - bw / 2} ${H - B}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}Z"/>`; if (k === top) o += `<text class="v" x="${cx}" y="${H - B - h - 7}" text-anchor="middle">${c}</text>`; if (i % each === 0 && cx < W - 14) o += `<text x="${cx < 18 ? 0 : cx}" y="${H - 5}" text-anchor="${cx < 18 ? 'start' : 'middle'}">${tick(k)}</text>`; o += `<rect data-bin="${fmt(k)} to ${fmt(k + st - 1)}: ${c} launch${c === 1 ? '' : 'es'}" x="${4 + w * i}" y="0" width="${w}" height="${H}" fill="transparent"/>`; }
    return [`<svg id="scSpread" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="How many launches landed in each 500 RPM step">${o}</svg>`, `Your most common range is ${fmt(top)} to ${fmt(top + st - 1)}. Tap a bar to see its count.`];
  }
  function days(all) {
    const m = new Map(); all.forEach(s => { const k = new Date(s.t).setHours(0, 0, 0, 0); (m.get(k) || m.set(k, []).get(k)).push(s.sp); }); const d = [...m].slice(-14).reverse(), f = d.flatMap(x => x[1]), lo = Math.min(...f), hi = Math.max(...f), p = v => hi === lo ? 50 : 100 * (v - lo) / (hi - lo);
    return `<div class="scdays"><div class="scd h"><span>Day</span><span>Lowest to best</span><span>Average</span><span>Best</span></div>${d.map(([k, v]) => { const a = Math.min(...v), b = Math.max(...v), g = avg(v); return `<div class="scd"><span>${dayName(k)}<small>${v.length}</small></span><span class="rg"><i style="left:${p(a)}%;width:${Math.max(1, p(b) - p(a))}%"></i><u style="left:${p(g)}%"></u></span><span>${fmt(g)}</span><b>${fmt(b)}</b></div>`; }).join('')}</div>`;
  }
  /* ---------- game scores: matches from the Tournament page and the quick scoreboard here ---------- */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  let allGames = false, sureDel = false;
  // each point is a block: up is mine, down is theirs, taller is a bigger finish
  function strip(r) { const w = 11, W = Math.max(44, r.length * w); return `<svg viewBox="0 0 ${W} 46" width="${W}" height="46" aria-hidden="true"><line class="g" x1="0" x2="${W}" y1="23" y2="23"/>${r.map((q, i) => { const h = q.p * 6.5; return `<rect class="${q.w ? 'gw' : 'gl'}" x="${i * w + 1}" y="${q.w ? 22 - h : 24}" width="8" height="${h}" rx="2"/>`; }).join('')}</svg>`; }
  function gamesPanel() {
    if (!window.LLTour || !LLTour.games) return ''; const Q = LLTour.quick, q = Q.last, live = q && !q.over, day0 = new Date().setHours(0, 0, 0, 0), from = range === 'all' ? 0 : range === 'week' ? day0 - 6 * 864e5 : day0;
    const l = LLTour.games().filter(m => m.t >= from && m.rounds.length), done = l.filter(m => m.over), w = done.filter(m => m.won).length, R = l.flatMap(m => m.rounds), cnt = k => { const c = {}; R.filter(r => r.w === k).forEach(r => { c[r.f] = (c[r.f] || 0) + 1; }); return Object.entries(c).sort((a, b) => b[1] - a[1]); };
    const btn = k => Object.entries(Q.fins).filter(f => f[0] !== 'pen').map(([f, [n, p]]) => `<button class="tfin ${k ? 'w' : 'l'}" data-pt="${k}" data-f="${f}" aria-label="${k ? 'I' : 'They'} got ${n}, ${p}">${n}<b>+${p}</b></button>`).join('');
    const to = LL().cfg.gameTo || 4, rpm = k => { const v = R.filter(r => r.w === k && r.rpm).map(r => r.rpm); return v.length >= 3 ? avg(v) : 0; }, rw = rpm(1), rl = rpm(0), most = Math.max(1, ...cnt(1).map(x => x[1]), ...cnt(0).map(x => x[1]));
    const board = live ? `<div class="tscore"><div><small>Me</small><b>${q.a}</b></div><span>First to ${q.to}</span><div><small>Them</small><b>${q.b}</b></div></div><div class="tnl">I got</div><div class="tfins">${btn(1)}</div><div class="tnl">They got</div><div class="tfins">${btn(0)}</div><div class="row scgr">${q.n ? '<button class="small" data-gm="undo">Undo last</button>' : ''}<button class="small danger" data-gm="del">${sureDel ? 'Tap again to delete' : 'Delete game'}</button></div>`
      : `<div class="scnew"><button class="pri" data-gm="new">Score a game</button><label>First to <select id="scTo">${[3, 4, 5, 7, 10].map(n => `<option${n === to ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>${q && q.n ? `<p class="scnote">${q.won ? 'You won' : 'They won'} ${q.a}–${q.b}. <button class="small" data-gm="undo">Undo last point</button></p>` : ''}`;
    const fins = cnt(1).length || cnt(0).length ? `<div class="scfin"><span></span><b>Mine</b><b>Theirs</b>${Object.values(Q.fins).map(([n]) => { const a = (cnt(1).find(x => x[0] === n) || [0, 0])[1], b = (cnt(0).find(x => x[0] === n) || [0, 0])[1]; return a || b ? `<span>${n}</span><i><u class="gw" style="width:${75 * a / most}%"></u>${a}</i><i><u class="gl" style="width:${75 * b / most}%"></u>${b}</i>` : ''; }).join('')}</div>` : '';
    const rows = [...l].reverse(), show = allGames ? rows : rows.slice(0, 5);
    return `<div class="panel" id="scGames"><h2>Game scores</h2>${board}${l.length ? `${done.length ? `<div class="scwl"><b>${w}–${done.length - w}</b><span>${w} won, ${done.length - w} lost<br>${done.reduce((a, m) => a + m.a, 0)} points for, ${done.reduce((a, m) => a + m.b, 0)} against</span></div>` : ''}
      ${show.map(m => `<div class="scg"><span><b>${m.over ? m.won ? 'Won' : 'Lost' : 'In play'}</b><small>${esc(m.opp ? 'vs ' + m.opp : m.where || '')}${m.opp || m.where ? '<br>' : ''}${when(m.t)}</small></span><span class="st">${strip(m.rounds)}</span><em>${m.a}–${m.b}</em></div>`).join('')}${rows.length > show.length ? `<button class="small" data-gm="all">Show all ${rows.length}</button>` : ''}
      <p class="scnote"><span class="k u"></span>Up is your points <span class="k n"></span>Down is theirs. Taller is a bigger finish.</p>${fins}${rw && rl ? `<p class="scnote">Your launches averaged ${fmt(rw)} in rounds you won and ${fmt(rl)} in rounds you lost.</p>` : ''}` : `<p class="scnote">${range === 'all' ? 'No games yet. Tap “Score a game” and tap each finish as it happens.' : 'No games in this range yet.'} Matches from the Tournament page show here too.</p>`}</div>`;
  }
  function gameTap(b) {
    const Q = LLTour.quick, g = b.dataset.gm, y = scrollY; if (b.dataset.pt) { Q.point(+b.dataset.pt, b.dataset.f); const q = Q.last; LL().beep(+b.dataset.pt ? 1320 : 440, .15); if (q && q.over) LL().toast(`${q.won ? 'Game won' : 'Game lost'} ${q.a}–${q.b}`); }
    else if (g === 'new') { Q.start(LL().cfg.gameTo || 4); sureDel = false; } else if (g === 'undo') Q.undo(); else if (g === 'all') allGames = true; else if (g === 'del') { if (!sureDel) { sureDel = true; setTimeout(() => { if (sureDel) { sureDel = false; render(); } }, 4000); } else { sureDel = false; Q.remove(); } }
    render(); scrollTo(0, y);
  }
  function detail(s, best, W) {
    const i = geo.l.indexOf(s), c = shape(s, W, 130, true), cur = $('scCur'); if (cur && i >= 0) cur.innerHTML = `<line x1="${geo.x(i)}" x2="${geo.x(i)}" y1="26" y2="186"/><circle cx="${geo.x(i)}" cy="${geo.y(s.sp)}" r="5"/>`;
    const p = window.LLTrain ? LLTrain.pullName(s) : '', gap = best.sp - s.sp;
    $('scSel').innerHTML = `<div class="scsel"><b>${fmt(s.sp)}</b><span>${s.est ? 'About ' : ''}${when(s.t)}${p ? '<br>' + p : ''}<br>${gap ? fmt(gap) + ' below the best here' : 'The best here'}</span></div>${c || '<p class="mute scnote">No speed curve was saved for this one.</p>'}`;
    document.querySelectorAll('.sccard').forEach(e => e.setAttribute('aria-pressed', e.dataset.s === s.id));
  }
  function render() {
    const el = $('scBox'); if (!el || $('tab-scores').hidden) return; const all = mine(), back = zen ? '<button class="small scback" data-sc="back">‹ Back to Zen mode</button>' : '';
    if (!all.length) { el.innerHTML = back + gamesPanel() + '<div class="panel"><h2>Launch scores</h2><p class="mute" style="margin:0">Your launches show up here after your first launch.</p></div>'; return; }
    const [l, before, name] = pick(all), W = Math.max(260, Math.min(760, el.clientWidth - 34)), tabs = `<div class="scr" role="group" aria-label="Which launches to show">${RANGES.map(r => `<button data-r="${r[0]}" aria-pressed="${range === r[0]}">${r[1]}</button>`).join('')}</div>`;
    if (!l.length) { el.innerHTML = back + tabs + gamesPanel() + '<div class="panel"><p class="mute" style="margin:0">No launches here yet. Try a longer range.</p></div>' + `<div class="panel"><h2>Day by day</h2>${days(all)}</div>`; return; }
    const sp = l.map(s => s.sp), best = l[sp.indexOf(Math.max(...sp))], a = avg(sp), diff = before.length >= 3 && l.length >= 3 ? Math.round(a - avg(before.map(s => s.sp))) : null, [tl, win] = timeline(l, W), [sv, sn] = spread(l, W), cv = [...l].reverse().filter(s => curve(s).length > 2);
    el.innerHTML = `${back}${tabs}
      <div class="panel schero"><small>Best launch</small><b>${fmt(best.sp)}</b><div><span><b>${fmt(a)}</b>average</span><span><b>${fmt(l.length)}</b>launch${l.length > 1 ? 'es' : ''}</span></div>${diff == null ? '' : `<p>${diff ? `Average is ${fmt(Math.abs(diff))} ${diff > 0 ? 'higher ▲' : 'lower ▼'} than ${name}` : `Same average as ${name}`}</p>`}</div>
      ${gamesPanel()}
      <div class="panel"><h2>Every launch</h2>${tl}<p class="scnote">${win ? `<span class="k d"></span>Each launch <span class="k l"></span>Average of the last ${win}. ` : ''}Tap or slide to pick one.</p><div id="scSel"></div></div>
      <div class="panel"><h2>Launch curves</h2>${cv.length ? `<p class="scnote">Your speed through each pull, newest first. Tap one to see it bigger.</p><div class="scgrid">${cv.slice(0, more).map(s => `<button class="sccard" data-s="${s.id}" aria-label="${fmt(s.sp)} RPM, ${when(s.t)}">${shape(s, 100, 46)}<b>${fmt(s.sp)}</b><time>${s.est ? '~' : ''}${new Date(s.t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</time></button>`).join('')}</div>${cv.length > more ? '<button class="small" data-sc="more">Show 12 more</button>' : ''}` : '<p class="mute scnote">Curves come with launches made while the Battle Pass is connected.</p>'}</div>
      <div class="panel"><h2>Where your scores land</h2>${sv}<p class="scnote" id="scBin">${sn}</p></div>
      <div class="panel"><h2>Day by day</h2>${days(all)}<p class="scnote">The bar runs from your lowest to your best. The mark is your average. Your last 14 practice days.</p></div>
      <button data-go="history" class="scall">See every launch as a list</button>`;
    detail(l.find(s => s.id === sel) || l[l.length - 1], best, W); geo.best = best;
  }
  const box = $('scBox');
  box.addEventListener('click', e => {
    const b = e.target.closest('button'), bin = e.target.closest('[data-bin]'); if (bin) { $('scBin').textContent = bin.dataset.bin; return; } if (!b) return; if (b.dataset.gm || b.dataset.pt) { gameTap(b); return; }
    if (b.dataset.r) { range = b.dataset.r; sel = null; more = 12; render(); } else if (b.dataset.sc === 'more') { more += 12; render(); } else if (b.dataset.sc === 'back') { zen = false; LLZen.resume(); }
    else if (b.dataset.go) LL().go(b.dataset.go); else if (b.dataset.s) { sel = b.dataset.s; const s = geo.l.find(x => x.id === sel); if (s) { detail(s, geo.best, geo.W); $('scSel').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } }
  });
  box.addEventListener('change', e => { if (e.target.id === 'scTo') { LL().cfg.gameTo = +e.target.value; LL().saveCfg(); } });
  let held = false; const at = e => { const r = $('scLine').getBoundingClientRect(), X = (e.clientX - r.left) * geo.W / r.width, i = geo.n === 1 ? 0 : Math.max(0, Math.min(geo.n - 1, Math.round((X - geo.L - 6) / (geo.W - geo.L - geo.R - 12) * (geo.n - 1)))), s = geo.l[i]; if (s && s.id !== sel) { sel = s.id; detail(s, geo.best, geo.W); } };
  box.addEventListener('pointerdown', e => { if (e.target.closest('#scLine')) { held = true; at(e); } });
  box.addEventListener('pointermove', e => { if ((held || e.pointerType === 'mouse') && e.target.closest('#scLine')) at(e); });
  ['pointerup', 'pointercancel'].forEach(t => addEventListener(t, () => { held = false; }));
  let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(render, 150); });
  window.LLScores = { render, open(fromZen) { zen = !!fromZen; range = 'session'; sel = null; more = 12; if (mine().length && pick(mine())[0].length < 2) range = 'all'; LL().go('scores'); } };
  render();
})();
