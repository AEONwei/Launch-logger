/* Training helpers: pull check, pace timer, step goal, session report, real launch count, sensor check,
   daily quest, ghost race and the room leaderboard.
   Everything is worked out from the saved launches, so it also works on old data. Game damage is never used here. */
(() => {
  const $ = id => document.getElementById(id), LL = () => window.LL, cfg = () => LL().cfg;
  const fmt = n => n == null || isNaN(n) ? '—' : Math.round(n).toLocaleString('en-US');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const med = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const dev = a => { const m = avg(a); return Math.sqrt(avg(a.map(x => (x - m) ** 2))); };
  const dayOf = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const clock = t => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const mine = () => LL().shots.filter(s => !s.warm && s.player !== 2 && s.sp > 0);
  const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };

  /* ---------- pull check ---------- */
  const PULL = { full: ['Full pull', 'Your speed peaked and then eased off, so the string ran out before your arm did.'], cut: ['Cut short', 'You were still speeding up when the Bey left. Finish the pull.'], brief: ['Short build', 'It peaked early in the pull. Use more of the string.'] };
  const pullMemo = new Map();
  // 'cut' = the fastest reading is the last one; null = the reading is too partial to say
  function pull(s) {
    if (!s || !s.curve || !s.curve.length) return null; const key = s.id + ':' + s.curve.length; if (pullMemo.has(key)) return pullMemo.get(key);
    const v = LL().speedOf(s.curve); let r = null;
    if (v.length >= 2) { let pk = 0; v.forEach((x, i) => { if (x > v[pk]) pk = i; }); const seen = v[0] < v[pk] * .6; // we saw it from near the start
      r = pk === v.length - 1 && v.length <= 10 ? 'cut' : !seen ? null : pk >= 6 ? 'full' : pk <= 4 ? 'brief' : null; }
    pullMemo.set(key, r); return r;
  }
  const pullName = s => { const p = pull(s); return p ? PULL[p][0] : ''; };

  /* ---------- sensor check: a reading much faster than the recorded launch can't be real ---------- */
  function blip(s) { if (!s.curve || !s.curve.length || !s.sp) return false; let n = s.curve.length; while (n && !s.curve[n - 1]) n--; const lim = 7500000 / s.sp * .9; return s.curve.slice(1, n).some(x => x < lim); }
  function sensor() { const l = LL().shots.filter(s => s.src === 'live' && s.curve && s.curve.length).slice(-20), n = l.filter(blip).length; return { of: l.length, n, bad: l.length >= 8 && n / l.length >= .25 }; }

  /* ---------- sessions: a break of 15 minutes starts a new one ---------- */
  const BREAK = 15 * 60e3;
  function sessions() { const out = []; mine().forEach(s => { const l = out[out.length - 1]; if (!l || s.t - l[l.length - 1].t > BREAK) out.push([s]); else l.push(s); }); return out; }
  function bestRun(l, n) { if (l.length < n) return null; let b = null; for (let i = 0; i + n <= l.length; i++) { const w = l.slice(i, i + n), a = avg(w.map(s => s.sp)); if (!b || a > b.avg) b = { avg: a, list: w }; } return b; }

  /* ---------- step goal: your recent level, climbing toward the long goal ---------- */
  const r250 = v => Math.round(v / 250) * 250, smart = () => cfg().smart !== false;
  function level() { const v = mine().slice(-60).map(s => s.sp).sort((a, b) => a - b); return v.length < 10 ? null : Math.max(3000, Math.min(cfg().goal, r250(v[Math.floor(v.length * .8)]))); }
  function goal() { if (!smart()) return cfg().goal || 10000; return Math.min(cfg().step || level() || cfg().goal, cfg().goal) || 10000; }
  let climb = [];
  function stepUp(s, prev) {
    if (!smart()) return; const c = cfg();
    if (!c.step || !prev || s.t - prev.t > BREAK) { const l = level(); climb = []; if (l) { const n = c.step ? Math.max(l, c.step - 500) : l; if (n !== c.step) { c.step = Math.min(n, c.goal); LL().saveCfg(); } } }
    if (!c.step) return; climb.push(s.sp >= c.step); climb = climb.slice(-5);
    if (climb.filter(Boolean).length >= 3 && c.step < c.goal) { c.step = Math.min(c.goal, c.step + 250); climb = []; LL().saveCfg(); setTimeout(() => { LL().toast('Step goal up: ' + fmt(c.step)); LL().beep(1320, .2); LL().say('Step goal up. ' + c.step); }, 2600); }
  }

  /* ---------- launch count from the Battle Pass's own counter, and rest ---------- */
  function count(day = dayOf(Date.now())) {
    const l = LL().shots.filter(s => s.day === day && s.player !== 2), ns = [...new Set(l.filter(s => s.n != null).map(s => s.n))].sort((a, b) => a - b);
    let real = ns.length ? 1 : 0; for (let i = 1; i < ns.length; i++) { const d = ns[i] - ns[i - 1]; real += d <= 300 ? d : 1; }
    const typed = l.filter(s => s.n == null).length; return { logged: l.length, real: real + typed, missed: real - ns.length };
  }
  function rest(list) {
    const c = count(), cap = cfg().cap || 100; if (cfg().restOff) return;
    const said = store('ll_rest') || {}, d = dayOf(Date.now()); if (said.d !== d) { said.d = d; said.k = ''; }
    const k = c.real >= cap * 1.5 ? 'stop' : c.real >= cap ? 'cap' : c.real >= cap * .8 ? 'near' : '';
    if (k && k !== said.k) { said.k = k; store('ll_rest', said); const m = { near: `${cap - c.real} launches left today`, cap: `That's ${c.real} launches. You've reached today's limit`, stop: `${c.real} launches today. Time to stop and rest your shoulder` }[k]; setTimeout(() => { LL().toast(m); LL().say(m); }, 3200); return; }
    if (list.length && list.length % 40 === 0) setTimeout(() => { LL().toast('40 launches. Take two minutes and shake out your arm'); LL().say('Forty launches. Take two minutes.'); }, 3200);
  }

  /* ---------- pace: a quiet cue when it's a good time to go again ---------- */
  let paceAt = 0, paceMs = 0, paceRang = true;
  const paceSecs = () => cfg().pace == null ? 6 : +cfg().pace;
  const quiet = () => !!(window.LLTour && LLTour.quiet && LLTour.quiet());
  function pace() { if (!paceSecs() || tabOn('online') || (tabOn('battle') && window.LLBattle && ['rush', 'rhythm'].includes(LLBattle.mode()))) { paceMs = 0; document.querySelectorAll('.tkring').forEach(e => e.classList.add('idle')); return; } paceAt = performance.now(); paceMs = paceSecs() * 1000; paceRang = false; }
  (function ring() {
    requestAnimationFrame(ring); if (!paceMs) return; const k = Math.min(1, (performance.now() - paceAt) / paceMs);
    if (k >= 1 && !paceRang) { paceRang = true; if (!quiet()) { LL().beep(523, .09); setTimeout(() => LL().beep(784, .12), 90); } }
    const gone = performance.now() - paceAt > paceMs + 4000; document.querySelectorAll('.tkring').forEach(el => { el.style.setProperty('--k', k * 100); el.classList.toggle('go', k >= 1); el.classList.toggle('idle', gone); const b = el.firstElementChild; const t = gone ? '' : k >= 1 ? 'GO' : Math.ceil((1 - k) * paceMs / 1000); if (b && b.textContent !== String(t)) b.textContent = t; });
    if (gone) paceMs = 0;
  })();
  function chip(s) {
    const p = pull(s); document.querySelectorAll('.tkpull').forEach(el => { el.className = 'tkpull ' + (p || ''); el.textContent = p ? PULL[p][0] : ''; el.classList.remove('in'); void el.offsetWidth; if (p) el.classList.add('in'); });
    const w = $('tkWhy'); if (w) w.textContent = p ? PULL[p][1] : s.curve && s.curve.length ? 'The reading was too partial to judge this pull.' : '';
  }

  /* ---------- daily quest: one a day, small enough to leave launches for tomorrow ---------- */
  const QUESTS = [
    ['over', g => `Land 8 launches over ${fmt(g.over)}`, 8, (l, g) => l.filter(s => s.sp >= g.over).length],
    ['full', () => 'Make 5 full pulls in a row', 5, l => { let b = 0, r = 0; l.forEach(s => { const p = pull(s); if (p === 'full') r++; else if (p) r = 0; b = Math.max(b, r); }); return b; }],
    ['near', g => `Land 4 launches within 400 of ${fmt(g.near)}`, 4, (l, g) => l.filter(s => Math.abs(s.sp - g.near) <= 400).length],
    ['row', g => `Get 4 in a row over ${fmt(g.over)}`, 4, (l, g) => { let b = 0, r = 0; l.forEach(s => { r = s.sp >= g.over ? r + 1 : 0; b = Math.max(b, r); }); return b; }],
    ['warm', () => 'Finish a warm-up', 8, (l, g, d) => LL().shots.filter(s => s.warm && s.day === d).length],
    ['foe', () => 'Beat one foe', 1, (l, g, d) => (cfg().wins || []).filter(w => w.t && dayOf(w.t) === d && w.m !== 'oneshot' && w.m !== 'rhythm').length],
    ['calm', g => `Land 3 in a row within 500 of each other, all over ${fmt(g.low)}`, 3, (l, g) => { let b = 0; for (let i = 0; i < l.length; i++) { let lo = l[i].sp, hi = lo, n = 0; for (let j = i; j < l.length; j++) { lo = Math.min(lo, l[j].sp); hi = Math.max(hi, l[j].sp); if (hi - lo > 500 || lo < g.low) break; n++; } b = Math.max(b, n); } return b; }]
  ];
  const REWARD = 60;
  function quest() {
    const d = dayOf(Date.now()); let q = store('ll_quest'); if (!q || q.d !== d || !QUESTS.some(x => x[0] === q.id)) { const g = goal(), i = Math.floor(new Date(d + 'T12:00:00').getTime() / 864e5); q = { d, id: QUESTS[i % QUESTS.length][0], g: { over: r250(g * .9), near: r250(g * .85), low: r250(g * .7) } }; if (mine().length >= 10 || LL().shots.length) store('ll_quest', q); }
    const Q = QUESTS.find(x => x[0] === q.id), l = mine().filter(s => s.day === d), v = Math.min(Q[2], Q[3](l, q.g, d)), got = !!((cfg().quests || {})[d]);
    return { id: q.id, d, text: Q[1](q.g), v: got ? Q[2] : v, of: Q[2], got, done: got || v >= Q[2] };
  }
  function checkQuest() { const q = quest(); if (!q.done || q.got) return; const c = cfg(); c.quests = { ...(c.quests || {}), [q.d]: REWARD }; LL().saveCfg(); LL().refreshGame(true); setTimeout(() => { LL().toast(`Daily quest done: +${REWARD} aurora`); LL().say('Daily quest done'); [880, 1100, 1480].forEach((f, i) => setTimeout(() => LL().beep(f, .14), i * 110)); }, 2000); }

  /* ---------- streak bonus for battles: consistency pays ---------- */
  let flow = 0; const flowAt = () => Math.round(goal() * .8);
  const flowMult = () => flow < 2 ? 1 : 1 + Math.min(.4, .08 * (flow - 1));
  function flowHit(sp) { flow = sp >= flowAt() ? flow + 1 : 0; return { n: flow, mult: flowMult() }; }

  /* ---------- one hook per launch ---------- */
  function onLaunch(s) {
    const l = mine(), i = l.findIndex(x => x.id === s.id), prev = i > 0 ? l[i - 1] : null; if (s.warm) { checkQuest(); return; }
    chip(s); pace(); if (s.player !== 2) stepUp(s, prev);
    if (pull(s) === 'cut' && cfg().pullVoice !== false && s.sp < goal() * .8 && !quiet()) setTimeout(() => LL().say('Cut short. Finish the pull.'), 2000);
    const ss = sessions(); rest(ss[ss.length - 1] || []); checkQuest(); if (tabOn('ghost')) ghostHit(s); const b = sensor(); if (b.bad && !onLaunch.told) { onLaunch.told = true; setTimeout(() => LL().toast('Stray sensor readings. Check your launcher for dust or a loose fit'), 4200); }
    render();
  }
  const tabOn = t => { const e = $('tab-' + t); return e && !e.hidden; };

  /* ---------- screens ---------- */
  const st = (k, v, c = '') => `<div class="stat"><small>${k}</small><b${c ? ` class="${c}"` : ''}>${v}</b></div>`;
  function bars(l, g) { const mx = Math.max(g, ...l.map(s => s.sp)); return `<div class="tkbars" role="img" aria-label="${l.length} launches, best ${fmt(Math.max(...l.map(s => s.sp)))}"><s style="bottom:${g / mx * 100}%"></s>${l.map(s => `<i class="${s.sp >= g ? 'hi' : pull(s) === 'cut' ? 'cut' : ''}" style="height:${Math.max(3, s.sp / mx * 100)}%"></i>`).join('')}</div>`; }
  function facts(l) {
    const v = l.map(s => s.sp), judged = l.filter(s => pull(s)), cut = judged.filter(s => pull(s) === 'cut').length, gaps = l.slice(1).map((s, i) => (s.t - l[i].t) / 1000), third = Math.floor(v.length / 3);
    const f = { n: l.length, avg: avg(v), best: Math.max(...v), run: bestRun(l, 10) || bestRun(l, 5), full: judged.length ? Math.round((1 - cut / judged.length) * 100) : null, gap: med(gaps), sd: dev(v), fall: third >= 4 ? avg(v.slice(-third)) / avg(v.slice(0, third)) - 1 : 0, blips: l.filter(blip).length };
    f.tip = f.full != null && f.full < 70 && judged.length >= 6 ? ['Finish the pull', `${cut} of ${judged.length} pulls were still speeding up when the Bey left. Pull all the way through before you think about power.`]
      : f.gap && f.gap < 4 && f.n >= 10 ? ['Slow down', `You reloaded about every ${f.gap.toFixed(1)} seconds. Wait for the pace cue so each pull gets a full setup.`]
      : f.fall < -.1 ? ['Shorter sets', `Your last third was ${Math.round(-f.fall * 100)}% weaker than your first. Stop a little earlier, or rest halfway.`]
      : f.sd / f.avg > .22 ? ['Find your repeatable launch', `Your launches swing by about ±${fmt(f.sd)}. Aim for 80% effort and make ten that match.`]
      : ['Keep this rhythm', `Steady set. Your launches stayed within about ±${fmt(f.sd)} of each other.`];
    return f;
  }
  let pick = null;
  function renderSession() {
    const el = $('tkSession'); if (!el) return; const all = sessions(); if (!all.length) { el.innerHTML = '<div class="panel"><p class="mute" style="margin:0">Your first session shows up here after a few launches.</p></div>'; return; }
    const i = pick == null || pick >= all.length ? all.length - 1 : pick, l = all[i], f = facts(l), p = all[i - 1] && facts(all[i - 1]), d = p ? f.avg - p.avg : 0, c = count(l[0].day);
    el.innerHTML = `<div class="tkpick"><button class="small" data-tk="prev" ${i ? '' : 'disabled'} aria-label="Earlier session">‹</button><b>${new Date(l[0].t).toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${clock(l[0].t)}–${clock(l[l.length - 1].t)}</b><button class="small" data-tk="next" ${i < all.length - 1 ? '' : 'disabled'} aria-label="Later session">›</button></div>
      <div class="panel tkhero"><small>Best ${f.run ? f.run.list.length : 1} in a row</small><b>${fmt(f.run ? f.run.avg : f.best)}</b><span>${p ? `Average ${d >= 0 ? 'up' : 'down'} ${fmt(Math.abs(d))} on the session before` : 'Your first session on record'}</span></div>
      <div class="stats" style="margin-bottom:12px">${st('Launches', f.n)}${st('Average', fmt(f.avg))}${st('Best', fmt(f.best), 'gold')}${st('Not cut short', f.full == null ? '—' : f.full + '%')}${st('Pace', f.gap ? f.gap.toFixed(1) + ' s' : '—')}${st('Spread', '±' + fmt(f.sd))}</div>
      <div class="panel"><h2>Every launch</h2>${bars(l, goal())}<p class="tkkey"><span class="hi">At step goal</span><span class="cut">Cut short</span><span class="ln">Step goal ${fmt(goal())}</span></p></div>
      <div class="panel tktip"><small>Work on this next</small><b>${f.tip[0]}</b><p>${f.tip[1]}</p></div>
      <div class="panel"><h2>That day</h2><p style="margin:0">${c.real} launches in total, ${c.logged} saved here.${c.missed ? ` ${c.missed} weren’t saved.` : ''}</p>${f.blips ? `<p class="mute" style="margin:6px 0 0">${f.blips} launches had stray sensor readings.</p>` : ''}</div>
      <button class="small" data-tk="copy">Copy this report</button>`;
    el.dataset.txt = `Launch Logger session ${new Date(l[0].t).toLocaleString()}\n${f.n} launches, average ${fmt(f.avg)}, best ${fmt(f.best)}, best ${f.run ? f.run.list.length : 1} in a row ${fmt(f.run ? f.run.avg : f.best)}\nNot cut short ${f.full == null ? 'unknown' : f.full + '%'}, pace ${f.gap ? f.gap.toFixed(1) : '?'} s, spread ±${fmt(f.sd)}\nNext: ${f.tip[0]}. ${f.tip[1]}`;
    el.dataset.i = i;
  }
  function questCard() { const q = quest(); return `<button class="tkquest${q.done ? ' done' : ''}" data-tk="quest"><small>Daily quest${q.done ? ' · done' : ` · +${REWARD} aurora`}</small><b>${q.text}</b><span class="tkbar"><i style="width:${q.v / q.of * 100}%"></i></span><em>${q.v} / ${q.of}</em></button>`; }
  function home() { const el = $('tkHome'); if (el) el.innerHTML = questCard(); }
  function practice() {
    const el = $('tkPrac'); if (!el) return; const c = count(), cap = cfg().cap || 100, g = goal(), b = sensor(), k = Math.min(100, c.real / cap * 100);
    el.innerHTML = `<div class="tkgoal"><div><small>${smart() ? 'Step goal' : 'Goal'}</small><b>${fmt(g)}</b><span>${smart() ? g >= cfg().goal ? 'You’ve climbed to your long goal' : `Beat it 3 times in 5 to climb. Long goal ${fmt(cfg().goal)}` : 'Turn on the step goal in Settings to climb in small steps'}</span></div></div>
      <div class="tkcount"><small>Launches today</small><b>${c.real}<em> / ${cap}</em></b><span class="tkbar${c.real >= cap ? ' over' : c.real >= cap * .8 ? ' near' : ''}"><i style="width:${k}%"></i></span>${c.missed ? `<p>${c.missed} weren’t saved here. <button class="small" data-tk="sync"${LL().connected() ? '' : ' disabled'}>Pull last 50</button>${LL().connected() ? '' : ' <span class="mute">Connect first</span>'}</p>` : ''}</div>
      ${b.bad ? `<div class="warn">Stray readings in ${b.n} of your last ${b.of} launches. Clean the launcher and check the Battle Pass clicks on tight.</div>` : ''}${questCard()}
      <div class="row"><button class="small" data-tk="session">Session report</button><button class="small" data-tk="ghost">Race your ghost</button><button class="small" data-tk="board">Leaderboard</button></div>`;
  }

  /* ---------- ghost race: ten launches against the best ten you've ever put together ---------- */
  let race = null;
  const ghost = () => { let b = null; sessions().forEach(l => { const r = bestRun(l, 10); if (r && (!b || r.avg > b.avg)) b = r; }); return b; };
  function ghostStart() { const g = ghost(); if (!g) return; race = { g: g.list.map(s => s.sp), when: g.list[0].t, me: [], over: false }; LL().say('Race your ghost. Ten launches'); LL().beep(880, .2); renderGhost(); }
  function ghostHit(s) {
    if (!race || race.over || s.player === 2) return; race.me.push(s.sp); const n = race.me.length, lead = race.me.reduce((a, x) => a + x, 0) - race.g.slice(0, n).reduce((a, x) => a + x, 0);
    if (n >= 10) { race.over = true; race.win = lead > 0; LL().toast(race.win ? 'You beat your ghost!' : 'Your ghost holds. This time'); LL().say(race.win ? 'You beat your ghost' : 'Your ghost holds'); if (race.win) [880, 1100, 1320, 1760].forEach((f, i) => setTimeout(() => LL().beep(f, .16), i * 110)); }
    else if (cfg().voice) setTimeout(() => LL().say((lead >= 0 ? 'Ahead by ' : 'Behind by ') + Math.abs(Math.round(lead))), 1700);
  }
  function renderGhost() {
    const el = $('tkGhost'); if (!el) return; const g = ghost();
    if (!race && !g) { el.innerHTML = `<div class="panel"><p style="margin:0">Your ghost is your best 10 launches in a row. Do one session of 10 and it appears.</p></div>`; return; }
    const r = race || { g: g.list.map(s => s.sp), when: g.list[0].t, me: [], idle: true }, tot = r.g.reduce((a, x) => a + x, 0), n = r.me.length, a = r.me.reduce((x, y) => x + y, 0), b = r.g.slice(0, n).reduce((x, y) => x + y, 0), top = Math.max(tot, a), lead = a - b;
    const lane = (cls, name, v) => `<div class="tklane ${cls}"><small>${name}</small><div><img src="battle/hero_${cls === 'me' && n && !r.over ? 'walk' : 'idle'}.webp" alt="" style="left:${v / top * 86}%"></div><b>${fmt(v)}</b></div>`;
    el.innerHTML = `<div class="panel tkrace">${lane('me', cfg().name || 'You', a)}${lane('gh', 'Your ghost', b)}<p class="tklead ${!n ? '' : lead >= 0 ? 'up' : 'dn'}">${r.over ? r.win ? `You win by ${fmt(lead)}. This is your new ghost.` : `Your ghost wins by ${fmt(-lead)}.` : !n ? `Average to beat: ${fmt(tot / 10)}, set ${new Date(r.when).toLocaleDateString([], { month: 'short', day: 'numeric' })}` : lead >= 0 ? `Ahead by ${fmt(lead)}` : `Behind by ${fmt(-lead)}`}</p></div>
      <div class="row" style="margin-bottom:12px"><button class="pri" data-tk="race">${r.idle ? 'Start the race' : 'Start again'}</button><form class="row" id="tkType" style="flex:1;flex-wrap:nowrap"><input type="number" inputmode="numeric" placeholder="Enter RPM" style="flex:1;min-width:0"><button class="small">Launch</button></form></div>
      <div class="panel"><h2>Launch by launch</h2><table class="btrows"><thead><tr><th>#</th><th>You</th><th>Ghost</th><th>Gap</th></tr></thead><tbody>${r.g.map((x, i) => `<tr><td>${i + 1}</td><td><b>${r.me[i] ? fmt(r.me[i]) : '—'}</b></td><td>${fmt(x)}</td><td class="${r.me[i] ? r.me[i] >= x ? 'up' : 'dn' : ''}">${r.me[i] ? (r.me[i] >= x ? '+' : '−') + fmt(Math.abs(r.me[i] - x)) : ''}</td></tr>`).join('')}</tbody></table></div>`;
  }

  /* ---------- leaderboard: you, and everyone who has launched in a room with you. Typed launches don't count. ---------- */
  const seen = new Set();
  function peer(nm, l) { if (!nm || !l || !l.sp || /^typed/.test(l.id || '')) return; const k = nm + l.id; if (seen.has(k)) return; const b = store('ll_board') || {}, p = b[nm] || { s: [], ids: [] }; if (p.ids.includes(l.id)) { seen.add(k); return; } seen.add(k); p.s = p.s.concat(l.sp).slice(-200); p.ids = p.ids.concat(l.id).slice(-20); p.t = Date.now(); b[nm] = p; store('ll_board', b); if (tabOn('board')) renderBoard(); }
  const top10 = v => { let b = null; for (let i = 0; i + 10 <= v.length; i++) { const a = avg(v.slice(i, i + 10)); if (b == null || a > b) b = a; } return b; };
  let by = 'best';
  function renderBoard() {
    const el = $('tkBoard'); if (!el) return; const me = mine().map(s => s.sp), g = ghost(), b = store('ll_board') || {};
    const rows = [{ nm: cfg().name || 'You', me: true, best: me.length ? Math.max(...me) : null, ten: g ? g.avg : null, n: me.length }, ...Object.entries(b).map(([nm, p]) => ({ nm, best: Math.max(...p.s), ten: top10(p.s), n: p.s.length }))].sort((x, y) => (y[by] || 0) - (x[by] || 0));
    el.innerHTML = `<div class="seg wide" style="margin-bottom:12px"><button data-tk="by-best" class="${by === 'best' ? 'on' : ''}">Best launch</button><button data-tk="by-ten" class="${by === 'ten' ? 'on' : ''}">Best 10 in a row</button></div>
      <div class="tkboard">${rows.map((r, i) => `<div class="${r.me ? 'me' : ''}${i < 3 && r[by] ? ' p' + (i + 1) : ''}"><i>${i + 1}</i><span><b>${esc(r.nm)}</b><small>${r.n} launches</small></span><em>${fmt(r[by])}</em></div>`).join('')}</div>
      ${rows.length < 2 ? '<p class="mute">Battle someone in an online room and they join this board by themselves.</p>' : ''}<button class="small" data-tk="online">Open online battle</button>`;
  }

  function render() { if (tabOn('home')) home(); if (tabOn('practice')) practice(); if (tabOn('session')) renderSession(); if (tabOn('ghost')) renderGhost(); if (tabOn('board')) renderBoard(); }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-tk]'); if (!b || b.disabled) return; const k = b.dataset.tk, n = sessions().length;
    if (k === 'session' || k === 'ghost' || k === 'board' || k === 'online') { pick = null; LL().go(k); } else if (k === 'prev') { pick = +$('tkSession').dataset.i - 1; renderSession(); } else if (k === 'next') { pick = Math.min(n - 1, +$('tkSession').dataset.i + 1); renderSession(); }
    else if (k === 'race') ghostStart(); else if (k === 'sync') $('btnSync').click(); else if (k.startsWith('by-')) { by = k.slice(3); renderBoard(); }
    else if (k === 'quest') { const q = quest(); LL().go(q.id === 'foe' ? 'battle' : q.id === 'warm' ? 'coach' : 'practice'); }
    else if (k === 'copy') { const t = $('tkSession').dataset.txt; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => LL().toast('Report copied'), () => { const a = document.createElement('textarea'); a.value = t; a.readOnly = true; b.replaceWith(a); a.select(); }); }
  });
  document.addEventListener('submit', e => { if (e.target.id !== 'tkType') return; e.preventDefault(); const v = +e.target.querySelector('input').value; if (!(v > 0 && v < 30000)) return; if (!race || race.over) ghostStart(); LL().afterLaunch(LL().addShot(v, { src: 'manual' })); });
  // settings
  const SET = [['tkSmart', 'smart', true], ['tkFair', 'fair', true], ['tkVoice', 'pullVoice', true]];
  function settings() { SET.forEach(([id, k]) => { $(id).checked = cfg()[k] !== false; }); $('tkRest').checked = !cfg().restOff; $('tkPace').value = String(paceSecs()); }
  SET.forEach(([id, k]) => $(id) && ($(id).onchange = () => { cfg()[k] = $(id).checked; LL().saveCfg(); render(); })); $('tkRest').onchange = () => { cfg().restOff = !$('tkRest').checked; LL().saveCfg(); }; $('tkPace').onchange = () => { cfg().pace = +$('tkPace').value; LL().saveCfg(); };
  window.LLTrain = { onLaunch, render, settings, goal, pull, pullName, blip, sensor, count, sessions, facts, quest, flowHit, flowAt, flow: () => flow, peer, ghost, level };
})();
