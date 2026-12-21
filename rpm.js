/* RPM trainer: work on one launch at a time.
   The Battle Pass times every turn of the launcher in steps of 8 microseconds (RPM = 7,500,000 / steps, so one reading is taken as one turn).
   A full pull is about 9 turns. Each launch is split into four stages whose speed gains add up to the top speed,
   then compared with the average of your own best pulls, so the gaps add up to exactly how far off you were. */
(() => {
  const $ = id => document.getElementById(id), LL = () => window.LL, K = 7500000, fmt = n => Math.round(n).toLocaleString('en-US'), avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const open = () => !$('tab-rpm').hidden, sign = n => (Math.round(n) > 0 ? '+' : Math.round(n) < 0 ? '−' : '') + fmt(Math.abs(n));
  const ST = [
    ['start', 'Start', 'Turn 1', 'Take up the slack before you pull, so the string moves the instant your hand does.'],
    ['build', 'Build', 'Turns 2 to 4', 'Speed up hard but smoothly through the first third of the string. Let it grow, with no jerk.'],
    ['drive', 'Drive', 'Turns 5 to 7', 'Keep your hand getting faster through the middle. Don’t let it coast.'],
    ['finish', 'Finish', 'Turn 8 on', 'Pull past the end. Pick a spot beyond where the string stops and send your hand there in a straight line.']];
  const stage = k => ST.find(s => s[0] === k);

  /* ---------- one launch ---------- */
  const memo = new Map();
  function look(s) { if (!s || !s.curve || !s.curve.length || s.half || s.late) return null; const key = s.id + ':' + s.curve.length; if (!memo.has(key)) memo.set(key, study(s)); return memo.get(key); }
  function study(s) {
    let g = s.curve[0] > 1900 && s.curve[0] < 2700 && s.curve[1] < 1800 ? s.curve.slice() : s.curve.slice(1); const z = g.findIndex(x => !x); if (z >= 0) g = g.slice(0, z); if (g.length < 3) return null;
    let v = g.map(x => K / x); if (v[0] < 2400 && v[1] > v[0] * 1.5) { v = v.slice(1); g = g.slice(1); } // a part turn while the slack comes out
    const near = i => [v[i - 1], v[i + 1]].some(y => y && Math.abs(y - v[i]) / v[i] <= .1); let pk = -1; v.forEach((x, i) => { if (near(i) && (pk < 0 || x > v[pk])) pk = i; }); if (pk < 1 || v[pk] > s.sp * 1.03) return null;
    for (let i = 1; i <= pk; i++) if (v[i] < v[i - 1] * .85 || (i > 1 && v[i] > v[i - 1] * 1.6)) return null; // stray readings inside the pull
    const at = i => v[Math.min(i, pk)], dips = []; for (let i = 1; i < pk; i++) if (v[i] < v[i - 1] * .98) dips.push(i + 1);
    return { g: g.slice(0, pk + 1).map(x => x * .008), v, pk, turns: pk + 1, top: v[pk], ms: g.slice(0, pk + 1).reduce((a, x) => a + x, 0) * .008, rate: (v[pk] - v[0]) / Math.max(1, g.slice(1, pk + 1).reduce((a, x) => a + x, 0) * .008), dips, start: v[0], build: at(3) - v[0], drive: at(6) - at(3), finish: v[pk] - at(6) };
  }
  const mine = () => LL().shots.filter(s => !s.warm && !s.bad && s.player !== 2 && s.sp > 0);
  // what your best pulls look like: the average of your top tenth, from the last 600 that can be read
  let bk = '', bv = null;
  function best() {
    const l = mine(), key = l.length + ':' + (l.length ? l[l.length - 1].id + (l[l.length - 1].curve || []).length : ''); if (key === bk) return bv; bk = key;
    const r = l.map(look).filter(Boolean).slice(-600), n = {}; r.slice(-200).forEach(x => { if (x.turns >= 7) n[x.turns] = (n[x.turns] || 0) + 1; }); const full = +(Object.entries(n).sort((a, b) => b[1] - a[1])[0] || [9])[0], ok = r.filter(x => x.turns >= Math.min(8, full)).sort((a, b) => b.top - a.top);
    if (ok.length < 30) return bv = { need: 30 - ok.length, full }; const t = ok.slice(0, Math.max(5, Math.round(ok.length / 10))), o = { full, n: t.length, top: avg(t.map(x => x.top)), ms: avg(t.map(x => x.ms)), rate: avg(t.map(x => x.rate)) }; ST.forEach(([k]) => { o[k] = avg(t.map(x => x[k])); });
    const len = Math.round(avg(t.map(x => x.turns))); o.v = Array.from({ length: len }, (_, i) => avg(t.filter(x => x.pk >= i).map(x => x.v[i]))); o.g = o.v.map(v => K / v * .008); return bv = o;
  }
  const gaps = (x, b) => ST.map(([k]) => [k, x[k] - b[k]]), short = (x, b) => x.turns <= b.full - 2;
  function verdict(x, b) {
    if (b.need) return { t: 'Reading your pull', d: `After ${b.need} more full pull${b.need > 1 ? 's' : ''}, this compares you with your own best.` };
    if (short(x, b)) return { k: 'short', t: 'You stopped early', d: `The pull built speed for ${x.turns} turns, and your full pull is ${b.full}. Keep pulling until the string runs out.`, say: 'You stopped early. Pull the whole string.' };
    if (x.dips.length) return { k: 'dip', t: 'There was a hitch', d: `Your speed dipped at turn ${x.dips[0]}. Keep your grip and the pull angle the same from start to end.`, say: 'There was a hitch. One smooth line.' };
    const g = gaps(x, b).sort((p, q) => p[1] - q[1])[0], tot = x.top - b.top; if (tot > -b.top * .02 || g[1] > -60) return { k: 'good', t: tot > 0 ? 'Better than your best pulls' : 'Right there with your best pulls', d: 'Remember how that one felt, and do it again.', say: 'That’s your best form. Same again.' };
    const s = stage(g[0]); return { k: g[0], t: `Biggest opening: ${s[1]}`, d: `You lost about ${fmt(-g[1])} RPM there. ${s[3]}`, say: `Work on the ${s[1].toLowerCase()}.` };
  }

  /* ---------- time with the Bey loaded ---------- */
  let onAt = 0, held = null; setInterval(() => { const a = !!(window.__ll && __ll.conn.attached); if (a && !onAt) { onAt = Date.now(); held = null; } else if (!a && onAt) { held = (Date.now() - onAt) / 1000; onAt = 0; } ready(); }, 100);
  // the Battle Pass reads the whole pull when the Bey has been in for a few seconds
  let rdy = null; const HOLD = 3000; function readyText() { return !onAt ? 'Connected. Load a Bey.' : Date.now() - onAt < HOLD ? 'Loaded. Hold on…' : 'Ready. Rip.'; }
  function ready() { const k = !onAt ? 0 : Date.now() - onAt < HOLD ? 1 : 2; if (k === rdy) return; const was = rdy; rdy = k; const e = $('rpRdy'); if (!e) return; e.textContent = readyText(); e.parentNode.classList.toggle('wait', k === 1); if (k === 2 && was === 1 && open() && coach() && !LL().cfg.countdown) LL().beep(990, .12); }
  const hold = () => { const h = onAt ? (Date.now() - onAt) / 1000 : held; held = null; return h != null && h < 120 ? Math.round(h * 10) / 10 : null; };

  /* ---------- live ---------- */
  let sel = null, wait = 0, spoke = null, span = 50, lit = null, shows = null, tab2 = 'fix'; // shows: which fix is open in the list below
  const coach = () => LL().cfg.rpmVoice !== false && !LL().cfg.mute, music = () => !!(window.LLMusic && LLMusic.on());
  function onLaunch(s) { sel = null; lit = { id: s.id, t: performance.now() }; tab2 = 'fix'; wait = Date.now(); spoke = null; LL().say(String(s.sp)); if (look(s)) onCurve(s); else setTimeout(() => { if (spoke !== s.id && open()) render(); }, 2600); render(); const top = $('rpTop'); if (top) { const r = top.getBoundingClientRect(); if (r.top < 0 || r.top > 110) scrollTo({ top: Math.max(0, scrollY + r.top - 10), behavior: 'auto' }); } }
  function onCurve(s) { if (!open() || spoke === s.id) return; spoke = s.id; wait = 0; const x = look(s), b = best(); if (x && coach()) { const v = verdict(x, b); if (v.say) setTimeout(() => { if (open()) LL().say(v.say); }, 1100); } render(); const f = focus(); if (f && f.done === f.n && f.last === s.id) LL().toast(f.msg); }

  /* ---------- focus: ten launches on one stage ---------- */
  function focus() {
    const f = LL().cfg.rpmFocus, b = best(); if (!f || b.need || !stage(f.k)) return null; const n = 10, l = mine().filter(s => s.t > f.t).map(s => [s, look(s)]).filter(x => x[1] && !short(x[1], b)).slice(0, n), now = avg(l.map(x => x[1][f.k])), d = now - f.base;
    return { ...f, n, done: l.length, now, d, last: l.length ? l[l.length - 1][0].id : null, msg: `${stage(f.k)[1]}: ${Math.abs(d) < 25 ? 'about the same as before' : `${fmt(Math.abs(d))} RPM ${d > 0 ? 'better' : 'lower'} than before`}` };
  }
  function setFocus(k) { const b = best(), r = mine().map(look).filter(x => x && !short(x, b)).slice(-20); LL().cfg.rpmFocus = { k, t: Date.now(), base: avg(r.map(x => x[k])) }; LL().saveCfg(); }

  /* ---------- pictures ---------- */
  const path = p => p.map((a, i) => (i ? 'L' : 'M') + a[0].toFixed(1) + ' ' + a[1].toFixed(1)).join('');
  function chart(x, b, W, H = 250) {
    const R = 66, L = 44, mine = x.v.slice(0, x.pk + 1), ref = b.v || [], n = Math.max(mine.length, ref.length, 9), top = Math.max(...mine, ...ref), hi = Math.ceil(top / 1000) * 1000, X = i => L + 8 + (W - L - R - 8) * i / (n - 1), Y = v => H - 40 - (H - 54) * v / hi; let g = ''; for (let v = 0; v <= hi; v += hi > 8000 ? 2000 : 1000) g += `<line class="g" x1="${L}" x2="${W - R + 8}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${v >= 1e4 ? v / 1e3 + 'K' : fmt(v)}</text>`;
    const cut = [.5, 3.5, 6.5].map(i => `<line class="sp" x1="${X(i)}" x2="${X(i)}" y1="12" y2="${H - 40}"/>`).join(''), name = [[0, 'Start'], [2, 'Build'], [5, 'Drive'], [(7 + n - 1) / 2, 'Finish']].map(([i, t]) => `<text x="${X(i)}" y="${H - 22}" text-anchor="middle">${t}</text>`).join('');
    const m = Math.min(mine.length, ref.length), area = m > 1 ? `<path class="gap" d="${path(mine.slice(0, m).map((v, i) => [X(i), Y(v)]))}L${ref.slice(0, m).map((v, i) => [X(i), Y(v)]).reverse().map(p => p.map(q => q.toFixed(1)).join(' ')).join('L')}Z"/>` : '';
    let y1 = mine.length ? Y(mine[mine.length - 1]) : 0, y2 = ref.length ? Y(ref[ref.length - 1]) : 0; const e1 = X(mine.length - 1); if (mine.length && ref.length && Math.abs(y1 - y2) < 17 && Math.abs(mine.length - ref.length) < 2) { const c = (y1 + y2) / 2, up = y1 <= y2 ? -9 : 9; y1 = Math.max(16, c + up); y2 = y1 - up * 2; }
    return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Speed at each turn of this pull, over your best pulls">${g}${cut}${name}<text x="${(L + W - R) / 2}" y="${H - 4}" text-anchor="middle">Turns of the launcher</text>${area}${ref.length ? `<path class="ref" d="${path(ref.map((v, i) => [X(i), Y(v)]))}"/><text x="${X(ref.length - 1) + 9}" y="${y2 + 4}">Your best</text>` : ''}${mine.length ? `<path class="avg" pathLength="1" d="${path(mine.map((v, i) => [X(i), Y(v)]))}"/>${mine.map((v, i) => `<circle class="best" cx="${X(i)}" cy="${Y(v)}" r="${i === mine.length - 1 ? 5.5 : 3.5}"/>`).join('')}<text class="v" x="${e1 + 9}" y="${y1 + 4}">This one</text>` : ''}</svg>`;
  }
  // left of the middle is RPM lost against your best pulls, right is RPM gained
  function bars(g, act) { const m = Math.max(250, ...g.map(x => Math.abs(x[1]))), low = Math.min(...g.map(x => x[1])); return g.map(([k, d]) => { const s = stage(k), w = 50 * Math.abs(d) / m; return `<div class="rpb${d === low && d < -60 ? ' low' : ''}"><span><b>${s[1]}</b><small>${s[2]}</small></span><i><u class="${d < 0 ? 'lo' : 'up'}" style="width:${w}%;${d < 0 ? `right:50%` : 'left:50%'}"></u></i><em>${sign(d)}</em>${act ? `<button class="small" data-rp="focus" data-k="${k}" aria-label="Work on ${s[1]}">Train</button>` : ''}</div>`; }).join(''); }
  /* ---------- road to 15,000 ----------
     Nobody's 15,000 pull is on file, so the line is a model: the shape of your own best pulls, which barely changes between 7,500 and 9,700, scaled up to the target. */
  const GOALS = [10000, 11000, 12000, 13000, 15000], goal = () => LL().cfg.rpmTarget || 15000;
  const aimAt = (b, T) => { const e = b.v[b.v.length - 1], v = b.v.map(x => x / e * T), n = v.length; return { v, top: T, start: v[0], build: v[3] - v[0], drive: v[6] - v[3], finish: T - v[6], ms: b.ms * b.top / T, n }; };
  function record(l) { let r = null; l.forEach(s => { const x = look(s); if (x && x.turns >= 7 && (!r || x.top > r.x.top)) r = { s, x }; }); return r; }
  const K1 = v => v >= 1e4 ? (v / 1e3).toFixed(v % 1e3 ? 1 : 0) + 'K' : fmt(v);
  function roadChart(x, rec, t, W, H = 290) {
    const R = 72, L = 44, me = x.v.slice(0, x.pk + 1), rc = rec ? rec.x.v.slice(0, rec.x.pk + 1) : [], n = Math.max(me.length, rc.length, t.n), hi = Math.ceil(Math.max(t.top, ...me, ...rc) / 1000) * 1000, X = i => L + 8 + (W - L - R - 8) * i / (n - 1), Y = v => H - 40 - (H - 56) * v / hi; let g = ''; const st = hi > 12000 ? 3000 : 2000; for (let v = 0; v <= hi; v += st) g += `<line class="g" x1="${L}" x2="${W - R + 8}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${K1(v)}</text>`;
    const ln = (c, v) => `<path class="${c}" d="${path(v.map((q, i) => [X(i), Y(q)]))}"/>`, ends = [{ c: 'v', n: K1(t.top), i: t.n - 1, y: Y(t.top) }, rc.length ? { c: '', n: 'Record', i: rc.length - 1, y: Y(rc[rc.length - 1]) } : null, me.length ? { c: 'v', n: 'This one', i: me.length - 1, y: Y(me[me.length - 1]) } : null].filter(Boolean).sort((a, b) => a.y - b.y); ends.forEach((e, i) => { e.ly = i ? Math.max(e.y, ends[i - 1].ly + 17) : Math.max(14, e.y); });
    const m = Math.min(me.length, t.n), gap = m < 2 ? '' : `<path class="gap" d="${path(me.slice(0, m).map((v, i) => [X(i), Y(v)]))}L${t.v.slice(0, m).map((v, i) => [X(i), Y(v)]).reverse().map(p => p.map(q => q.toFixed(1)).join(' ')).join('L')}Z"/>`;
    const cut = [.5, 3.5, 6.5].map(i => `<line class="sp" x1="${X(i)}" x2="${X(i)}" y1="12" y2="${H - 40}"/>`).join(''), names = [[0, 'Start'], [2, 'Build'], [5, 'Drive'], [(7 + n - 1) / 2, 'Finish']].map(([i, q]) => `<text x="${X(i)}" y="${H - 6}" text-anchor="middle">${q}</text>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="This pull, your record and a ${fmt(t.top)} pull, turn by turn">${g}${cut}${gap}${ln('tg', t.v)}${rc.length ? ln('ref', rc) : ''}${me.length ? ln('avg', me) : ''}${t.v.map((v, i) => `<circle class="tp" cx="${X(i)}" cy="${Y(v)}" r="3.5"/>`).join('')}${me.map((v, i) => `<circle class="best" cx="${X(i)}" cy="${Y(v)}" r="${i === me.length - 1 ? 5.5 : 3.5}"/>`).join('')}${ends.map(e => `<text class="${e.c}" x="${W - R + 12}" y="${e.ly + 4}">${e.n}</text>`).join('')}${Array.from({ length: n }, (_, i) => `<text x="${X(i)}" y="${H - 23}" text-anchor="middle">${i + 1}</text>`).join('')}${names}</svg>`;
  }
  function road(x, b, l, W) {
    if (b.need) return `<div class="panel"><h2>Road to 15,000</h2><p class="scnote" style="margin:0">Make ${b.need} more full pull${b.need > 1 ? 's' : ''} with the Battle Pass connected, and this draws a target line from your own best pulls.</p></div>`;
    const T = goal(), t = aimAt(b, T), rec = record(l), me = x.v.slice(0, x.pk + 1), all = x.top / T, rows = t.v.map((v, i) => { const q = me[i], r = q ? q / v : null; return { i, v, q, r, k: r == null ? 'none' : r >= .97 ? 'there' : r >= all - .015 ? 'step' : 'back' }; });
    const pass = t.v.findIndex(v => v >= x.top), share = ST.map(([k, n]) => ({ k, n, me: x[k], t: t[k], r: x[k] / t[k] })).sort((a, c) => a.r - c.r), w = share[0], s = stage(w.k), turns = a => { const o = []; a.forEach(i => { const p = o[o.length - 1]; if (p && p[1] === i - 1) p[1] = i; else o.push([i, i]); }); return o.map(p => p[0] === p[1] ? p[0] + 1 : `${p[0] + 1} to ${p[1] + 1}`).join(' and '); };
    const there = rows.filter(r => r.k === 'there').map(r => r.i), back = rows.filter(r => r.k === 'back').map(r => r.i), next = GOALS.find(q => q > b.top * 1.02) || 15000, words = { there: 'Matched', step: 'In step', back: 'Behind', none: 'Not reached' };
    const say = x.top >= T ? `This pull got there. It topped ${fmt(T)}.` : `${there.length ? `You match it on turn${there.length > 1 ? 's' : ''} ${turns(there)}.` : 'No turn matches it yet.'} ${back.length ? `You fall furthest behind on turn${back.length > 1 ? 's' : ''} ${turns(back)}.` : 'Every turn is behind by about the same amount, so your shape is right and the whole pull needs to be faster.'}`;
    const tips = []; if (w.r < all - .04) tips.push([`Fix the ${s[1].toLowerCase()} first`, w.k === 'start' ? `Your first turn hit ${fmt(w.me)}. The target is ${fmt(w.t)}.` : `You added ${fmt(Math.max(0, w.me))} RPM in this stage. The target adds ${fmt(w.t)}.`, `<p class="do">${s[3]}</p>`]);
    tips.push(['Make the whole pull quicker', `This one took about ${Math.round(x.ms)} ms. A ${fmt(T)} pull takes about ${Math.round(t.ms)} ms over the same string.`, `<p class="do">Same smooth pull, faster hand. Stop if your shoulder hurts.</p>${window.LLFix ? `<button class="small" data-rp="show" data-k="race" aria-expanded="${shows === 'race'}" style="margin-top:8px">${shows === 'race' ? 'Hide' : 'Show me the difference'}</button>${shows === 'race' ? LLFix.replay(x.g, t.v.map(v => K / v * .008), { title: `This pull next to ${fmt(T)}`, a: 'This pull', b: `A ${fmt(T)} pull` }) : ''}` : ''}`]);
    if (next < T) tips.push([`Get to ${fmt(next)} first`, `Your best pulls average ${fmt(b.top)}, so this is your next step. ${fmt(T)} takes about ${((T / b.top) ** 2).toFixed(1)} times the spin energy.`, `<button class="small" data-rp="goal" data-n="${next}" style="margin-top:8px">Show the ${next / 1000}K line</button>`]);
    return `<div class="panel" id="rpRoad"><h2>Road to ${fmt(T)}</h2><div class="rpg" role="group" aria-label="Target speed">${GOALS.map(q => `<button data-rp="goal" data-n="${q}" aria-pressed="${q === T}">${q / 1000}K</button>`).join('')}</div>
      <div class="cpkey"><span><i class="kt"></i>${fmt(T)} pull</span>${rec ? `<span><i class="lr"></i>Your record, ${fmt(rec.x.top)}</span>` : ''}<span><i class="lm"></i>This one, ${fmt(x.top)}</span></div>${roadChart(x, rec, t, W)}
      <p class="rpsay"><b>You’re ${Math.round(all * 100)}% of the way.</b> ${say}</p>${x.top < T && pass >= 0 ? `<p class="scnote">A ${fmt(T)} pull passes this launch’s top speed by turn ${pass + 1}.${rec && rec.x.top > x.top * 1.02 && rec.x.top < T ? ` Your record got ${Math.round(rec.x.top / T * 100)}% of the way there.` : ''}</p>` : ''}
      <h3 class="aimh">How close each turn is</h3><div class="rpm" style="--n:${rows.length}">${rows.map(r => `<div class="${r.k}"><small>${r.i + 1}</small><i><u style="height:${r.r ? Math.min(100, r.r * 100) : 0}%"></u></i><b>${r.r ? Math.round(r.r * 100) + '%' : '–'}</b></div>`).join('')}</div><div class="cpkey rpk">${['there', 'step', 'back'].filter(k => rows.some(r => r.k === k)).map(k => `<span class="${k}"><i></i>${words[k]}</span>`).join('')}</div><p class="scnote">The number is your speed as a share of the target at that turn. “In step” means no further behind than the rest of the pull.</p>
      ${x.top < T ? `<h3 class="aimh">How to get closer</h3>${tips.map(([h, d, go], i) => `<div class="rpi"><i>${i + 1}</i><div><b>${h}</b><p>${d}</p>${go}</div></div>`).join('')}` : ''}
      <p class="scnote">The target line is a model, not a real recording. It takes the shape of your best pulls and scales it up. A real ${fmt(T)} pull could look a little different.</p></div>`;
  }
  const tile = (n, v, d, c = '') => `<div class="rpt ${c}"><small>${n}</small><b>${v}</b><span>${d}</span></div>`;

  const vs = () => LL().cfg.rpmVs === 'goal' ? 'goal' : 'best';
  function quick(x, b, l, W, fresh) {
    if (b.need) return x ? `<div class="rpq">${chart(x, b, W, 220)}</div>` : ''; const y = x || { v: [], pk: -1 }, T = goal();
    return `<div class="rpq${fresh ? ' new' : ''}">${vs() === 'goal' ? roadChart(y, record(l), aimAt(b, T), W, 240) : chart(y, b, W, 220)}</div>`;
  }
  function sum(x, b) {
    if (b.need) return ''; const T = goal(), d = x ? Math.round(x.top - (vs() === 'goal' ? T : b.top)) : 0;
    return `<div class="rpsum"><p>${x ? `<b>${fmt(Math.abs(d))} ${d < 0 ? 'below' : 'above'}</b> ${vs() === 'goal' ? fmt(T) : 'your best pulls'}` : 'Reading your pull…'}</p><div class="rpvs" role="group" aria-label="Compare with"><button data-rp="vs" data-n="best" aria-pressed="${vs() === 'best'}">My best</button><button data-rp="vs" data-n="goal" aria-pressed="${vs() === 'goal'}">${fmt(T)}</button></div></div>`;
  }
  function watch(v, x, b) {
    if (!window.LLFix || b.need) return ''; const fix = LLFix.FIX[v.k], show = !fix || tab2 === 'mine' ? 'mine' : 'fix', hot = ['start', 'build', 'drive', 'finish'].indexOf(v.k);
    return `<div class="fxw">${fix ? `<div class="dyv" role="group" aria-label="What to watch"><button data-rp="tab" data-n="fix" aria-pressed="${show === 'fix'}">Watch the fix</button><button data-rp="tab" data-n="mine" aria-pressed="${show === 'mine'}">My pull in slow motion</button></div>` : ''}${show === 'fix' ? LLFix.html(v.k) : LLFix.replay(x.g, b.g, { title: 'Your pull next to your best', a: 'This pull', b: 'Your best pulls', hot: hot < 0 ? undefined : hot })}</div>`;
  }
  const more = k => window.LLFix && LLFix.FIX[k] ? `<button class="small" data-rp="show" data-k="${k}" aria-expanded="${shows === k}" style="margin-top:8px">${shows === k ? 'Hide' : 'Show me how'}</button>${shows === k ? LLFix.html(k) : ''}` : '';
  function onePanel(l, W, b, snd) {
    const i = sel ? l.findIndex(s => s.id === sel) : l.length - 1, s = l[i] || l[l.length - 1], at = l.indexOf(s), x = look(s), recent = l.filter(q => !q.half).slice(-200), beat = Math.round(100 * recent.filter(q => q.sp < s.sp).length / recent.length);
    const on = lit && lit.id === s.id && window.LLFix, head = `<div class="rph"><button data-rp="-1" aria-label="Launch before"${at > 0 ? '' : ' disabled'}>‹</button><div><b${on ? ` id="rpNum" class="lit ${LLFix.tier(beat)}" style="--d:-${Math.round(performance.now() - lit.t)}ms"` : ''}>${fmt(s.sp)}</b><span>${at === l.length - 1 ? 'Latest launch' : 'Earlier launch'}, ${s.est ? 'about ' : ''}${new Date(s.t).toLocaleString('en-US', { ...(new Date(s.t).toDateString() === new Date().toDateString() ? {} : { month: 'short', day: 'numeric' }), hour: 'numeric', minute: '2-digit', second: s.est ? undefined : '2-digit' })}</span></div><button data-rp="1" aria-label="Launch after"${at < l.length - 1 ? '' : ' disabled'}>›</button></div>`;
    if (!x) { const w = wait && Date.now() - wait < 2500 && at === l.length - 1; if (w && !b.need) return `<div class="panel" id="rpTop">${quick(null, b, l, W)}${head}${sum(null, b)}</div>`; return `<div class="panel" id="rpTop">${head}<p class="scnote" style="text-align:center">${w ? 'Reading your pull…' : s.half ? `The Battle Pass missed your pull here and timed the string winding back, so this number is too low.${s.about ? ` Your pull got to about <b>${fmt(s.about)}</b>.` : ''} It’s left out of your averages. Next time, load the Bey and wait for <b>Ready</b>.` : s.late ? 'This number is right, but the Battle Pass missed the first turns, so the pull can’t be broken down. Load the Bey and wait for <b>Ready</b>.' : !s.curve || !s.curve.length ? 'This one has no speed curve, so it can’t be broken down. Curves only come while the app is connected.' : 'The sensor reading on this one is too patchy to break down. If that keeps happening, check the Battle Pass is clicked on tight.'}</p>${snd}</div>`; }
    const v = verdict(x, b), tot = b.need ? 0 : x.top - b.top, gone = s.sp > x.top * 1.04;
    const tiles = [tile('Pull length', `${x.turns} turn${x.turns > 1 ? 's' : ''}`, x.turns >= b.full ? 'All the way ✓' : x.turns === b.full - 1 ? 'Just short of your full ' + b.full : `Stopped early. Full is ${b.full}`, x.turns <= b.full - 2 ? 'no' : ''), tile('Pull time', Math.round(x.ms) + ' ms', b.need ? 'Estimated' : `Your best pulls: ${Math.round(b.ms)} ms`), tile('Acceleration', '+' + Math.round(x.rate), b.need ? 'RPM each millisecond' : `RPM each ms. Best pulls: +${Math.round(b.rate)}`), tile('Smoothness', x.dips.length ? `${x.dips.length} hitch${x.dips.length > 1 ? 'es' : ''}` : 'Smooth', x.dips.length ? 'Speed dipped at turn ' + x.dips.join(', ') : 'No dips in speed', x.dips.length ? 'no' : ''), s.hold ? tile('Loaded for', s.hold + ' s', 'From clicking the Bey in to launch') : '', tile('Rank', beat >= 50 ? `Top ${Math.max(1, 100 - beat)}%` : `Beat ${beat}%`, `Of your last ${recent.length} launches`)].join('');
    return `<div class="panel" id="rpTop">${quick(x, b, l, W, on && performance.now() - lit.t < 3000 && !lit.drawn && (lit.drawn = true))}${head}${sum(x, b)}${window.LLDay && LLDay.todayChart ? LLDay.todayChart(W - 34) : ''}<div class="rpv ${v.k === 'good' ? 'good' : ''}"><b>${v.t}</b><p>${v.d}</p></div>${watch(v, x, b)}${snd}</div>
      <div class="panel"><h2>Where you gained or lost RPM</h2>${b.need ? '' : `<p class="scnote" style="margin-top:0">${tot < 0 ? `You finished ${fmt(-tot)} below your best pulls.` : `You finished ${fmt(tot)} above your best pulls.`} “Your best” is the average of your top ${b.n}.</p>${bars(gaps(x, b))}<p class="scnote">These add up to the ${fmt(Math.abs(tot))} difference.</p>`}${gone ? `<p class="scnote">The Battle Pass showed ${fmt(s.sp)}, but the curve only supports ${fmt(x.top)}.</p>` : ''}<div class="rptiles">${tiles}</div></div>${road(x, b, l, W)}`;
  }
  function areas(l, b) {
    const r = l.map(s => [s, look(s)]).filter(x => x[1]).slice(-span).map(x => x[1]); if (b.need || r.length < 10) return `<div class="panel"><h2>Where you can improve</h2><p class="scnote" style="margin:0">${b.need ? `Make ${b.need} more full pull${b.need > 1 ? 's' : ''} with the Battle Pass connected to unlock this.` : 'Make 10 launches with the Battle Pass connected to unlock this.'}</p></div>`;
    const full = r.filter(x => !short(x, b)), cut = r.length - full.length, hit = full.filter(x => x.dips.length).length, g = ST.map(([k]) => [k, avg(full.map(x => x[k])) - b[k]]), worst = {}; full.forEach(x => { const w = gaps(x, b).sort((p, q) => p[1] - q[1])[0]; if (w[1] < -60) worst[w[0]] = (worst[w[0]] || 0) + 1; });
    const o = full.length ? [...g].sort((p, q) => p[1] - q[1])[0] : null, tops = full.map(x => x.top).sort((p, q) => p - q), q1 = tops[Math.floor(tops.length * .25)], q3 = tops[Math.floor(tops.length * .75)], list = [];
    if (cut / r.length >= .1) list.push(['Pulling all the way', `${cut} of ${r.length} pulls stopped early. They averaged ${fmt(avg(r.filter(x => short(x, b)).map(x => x.top)))}, against ${fmt(avg(tops))} for full ones.`, 'Keep pulling until the string runs out.', 'short']);
    if (o && o[1] < -60) { const s = stage(o[0]); list.push([`${s[1]}, ${s[2].toLowerCase()}`, `You lose about ${fmt(-o[1])} RPM here on average. It was your weakest stage in ${worst[o[0]] || 0} of ${full.length} full pulls.`, s[3], o[0]]); }
    if (hit / r.length >= .08) list.push(['Smoothness', `${hit} of ${full.length} pulls had a hitch in them.`, 'Keep your grip and pull angle the same from start to end.', 'dip']);
    if (q3 - q1 > b.top * .12) list.push(['Repeating it', `Half your pulls land between ${fmt(q1)} and ${fmt(q3)}.`, 'Make 10 in a row at 80% effort, as close together as you can.', 'rep']);
    const f = focus(), fp = f ? `<div class="rpf"><b>Training: ${stage(f.k)[1]}</b><p>${stage(f.k)[3]}</p><div class="dgbar"><i style="width:${10 * f.done}%"></i></div><span>${f.done} of ${f.n} launches${f.done ? `. ${f.msg}.` : ''}</span><button class="small" data-rp="stop">${f.done >= f.n ? 'Done' : 'Stop'}</button></div>` : '';
    return `<div class="panel" id="rpAreas"><h2>Where you can improve</h2><div class="rpr" role="group" aria-label="How many launches to check">${[20, 50, 200].map(n => `<button data-rp="span" data-n="${n}" aria-pressed="${span === n}">Last ${n}</button>`).join('')}</div>${fp}
      ${list.length ? list.slice(0, 3).map((x, i) => `<div class="rpi"><i>${i + 1}</i><div><b>${x[0]}</b><p>${x[1]}</p><p class="do">${x[2]}</p>${more(x[3])}</div></div>`).join('') : '<p class="scnote">No weak spot stands out. These pulls are close to your best.</p>'}
      ${full.length ? `<h3 class="aimh">Average RPM gained or lost against your best pulls</h3>${bars(g, true)}<p class="scnote">Tap Train to work on one stage for 10 launches. You’ll see if it moved.</p>` : ''}</div>`;
  }
  function render() {
    const el = $('rpBox'); if (!el || !open()) return; const l = mine(), up = LL().connected(), b = best(), W = Math.max(260, Math.min(760, el.clientWidth - 34));
    const bar = `<div class="rpbar"><span class="${up ? 'ok' : 'off'}"><i></i>${up ? `<b id="rpRdy" role="status">${readyText()}</b>` : 'Not connected'}</span>${up ? '' : '<button class="small" data-rp="conn">Connect</button>'}</div>`;
    const snd = `<div class="rpbar rpsnd"><button class="small" data-rp="voice" aria-pressed="${coach()}">${coach() ? 'Coach voice on' : 'Coach voice off'}</button><button class="small" data-rp="music" aria-pressed="${music()}">${music() ? 'Music on' : 'Music off'}</button></div>`;
    queueMicrotask(() => { if (!window.LLFix) return; LLFix.mount(el); const n = $('rpNum'); if (n && lit && performance.now() - lit.t < 640) LLFix.count(n, LL().shots.find(s => s.id === lit.id).sp, lit.t); });
    el.innerHTML = bar + (l.length ? onePanel(l, W, b, snd) + areas(l, b) + '<div class="panel"><h2>What this can and can’t see</h2><p class="scnote" style="margin:0">It sees how fast the launcher turns through your pull, how long you pulled and when. It can’t see your launch angle, your stance or where the Bey lands. Use the Aim trainer for those. Pull time is an estimate.</p></div>' : '<div class="panel"><p class="mute" style="margin:0">Connect your Battle Pass, load a Bey and rip. Each launch gets broken down here.</p>' + snd + '</div>');
  }
  const box = $('rpBox');
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-rp]'); if (!b) return; const k = b.dataset.rp, l = mine(), y = scrollY;
    if (k === 'dayrep') { LLDay.open(); return; } if (k === 'conn') $('btnConnect').click(); else if (k === 'voice') { const on = !coach(); LL().cfg.rpmVoice = on; LL().saveCfg(); if (on && LL().cfg.mute) LL().setMute(false); } else if (k === 'music') LLMusic.toggle(); else if (k === 'vs') { LL().cfg.rpmVs = b.dataset.n; LL().saveCfg(); } else if (k === 'tab') tab2 = b.dataset.n; else if (k === 'show') shows = shows === b.dataset.k ? null : b.dataset.k; else if (k === 'span') span = +b.dataset.n; else if (k === 'goal') { LL().cfg.rpmTarget = +b.dataset.n; LL().saveCfg(); } else if (k === 'focus') { setFocus(b.dataset.k); LL().toast(`Next 10 launches: ${stage(b.dataset.k)[1]}`); } else if (k === 'stop') { LL().cfg.rpmFocus = null; LL().saveCfg(); }
    else { const i = sel ? l.findIndex(s => s.id === sel) : l.length - 1, n = l[i + +k]; if (n) sel = n === l[l.length - 1] ? null : n.id; }
    render(); scrollTo(0, y);
  });
  let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(render, 150); });
  let link = null; setInterval(() => { if (!open()) return; const c = LL().connected(); if (c !== link) { link = c; render(); } }, 700);
  window.LLRpm = { open(id) { LL().go('rpm'); sel = id; render(); scrollTo(0, 0); }, render, onLaunch, onCurve, hold, look, best, verdict }; render();
})();
