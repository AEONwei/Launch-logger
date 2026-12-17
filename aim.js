/* Aim trainer: angle, position and timing. The Battle Pass can't sense any of them, so you pick what you're trying and tap how it went after each launch.
   RPM fills itself in. Saved on this phone in ll_aim: { id, t, sp, a, p, m, r } where r is 2 hit, 1 close, 0 missed. */
(() => {
  const $ = id => document.getElementById(id), LL = () => window.LL, fmt = n => Math.round(n).toLocaleString('en-US');
  const read = () => { try { return JSON.parse(localStorage.getItem('ll_aim')) || []; } catch (e) { return []; } }, put = l => { try { localStorage.setItem('ll_aim', JSON.stringify(l.slice(-3000))); } catch (e) { LL().toast('This phone’s storage is full, so that wasn’t saved'); } };
  const G = {
    a: ['Angle', [['flat', 'Flat'], ['slight', 'Slight tilt'], ['big', 'Big tilt']]],
    p: ['Where it lands', [['mid', 'Centre'], ['line', 'X-line'], ['their', 'Their side']]],
    m: ['Let go', [['early', 'Early'], ['shoot', 'On “Shoot”'], ['late', 'Late']]]
  };
  const name = (g, k) => (G[g][1].find(x => x[0] === k) || ['', '?'])[1], R = [[2, 'Hit it'], [1, 'Close'], [0, 'Missed']];
  const clock = t => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' });
  let wait = null, all = false;
  const set = () => { const c = LL().cfg; c.aim = Object.assign({ a: 'flat', p: 'mid', m: 'shoot' }, c.aim || {}); return c.aim; };
  const text = s => [name('a', s.a), name('p', s.p), name('m', s.m)].join(' · ');
  const open = () => !$('tab-aim').hidden;

  // a launch takes on whatever is picked at that moment, so changing the setup afterwards doesn't rewrite it
  function onLaunch(s) { if (!open() || !s || s.bad || s.player === 2) return; const q = set(); wait = { id: s.id, t: s.t, sp: s.sp, a: q.a, p: q.p, m: q.m }; render(); }
  function rate(r) { put([...read(), { ...(wait || { id: null, t: Date.now(), sp: null, ...set() }), r }]); wait = null; LL().beep(r === 2 ? 1320 : r ? 880 : 440, .12); if (LL().cfg.aimCall) { shuffle(); LL().say('Next. ' + text(set()).replace(/ · /g, ', ').replace(/[“”]/g, '')); } render(); }
  // the least practised setup comes first, so everything gets a fair number of tries
  function shuffle() { const l = read(), n = {}; l.slice(-60).forEach(x => { const k = x.a + x.p + x.m; n[k] = (n[k] || 0) + 1; }); const o = G.a[1].flatMap(a => G.p[1].flatMap(p => G.m[1].map(m => ({ a: a[0], p: p[0], m: m[0] })))), c = set(), f = x => n[x.a + x.p + x.m] || 0, low = Math.min(...o.map(f)), pool = o.filter(x => f(x) <= low && x.a + x.p + x.m !== c.a + c.p + c.m); Object.assign(c, pool[Math.floor(Math.random() * pool.length)] || o[0]); LL().saveCfg(); }
  const sum = l => { const v = l.filter(x => x.sp); return { n: l.length, hit: l.filter(x => x.r === 2).length, rpm: v.length ? v.reduce((a, x) => a + x.sp, 0) / v.length : 0 }; };

  function results(l) {
    if (!l.length) return `<p class="scnote" style="margin:0">${all ? 'Nothing yet. Pick a setup, launch, then tap how it went.' : 'Nothing yet today.'}</p>`;
    const combos = {}; l.forEach(x => { const k = text(x); (combos[k] = combos[k] || []).push(x); });
    const rank = Object.entries(combos).map(([k, v]) => [k, sum(v)]).filter(x => x[1].n >= 5).sort((a, b) => b[1].hit / b[1].n - a[1].hit / a[1].n || b[1].n - a[1].n)[0], most = Math.max(...Object.values(combos).map(v => v.length));
    const h = sum(l.filter(x => x.r === 2)), o = sum(l.filter(x => x.r === 0)), vh = l.filter(x => x.r === 2 && x.sp).length, vo = l.filter(x => x.r === 0 && x.sp).length;
    return `${rank && rank[1].hit ? `<div class="aimbest"><small>Working best</small><b>${rank[0]}</b><span>Hit ${rank[1].hit} of ${rank[1].n}${rank[1].rpm ? `, average ${fmt(rank[1].rpm)}` : ''}</span></div>` : `<p class="scnote" style="margin-top:0">Your best setup shows after 5 tries with the same one. Most so far: ${most}.</p>`}
      ${Object.entries(G).map(([g, [t, o]]) => `<h3 class="aimh">${t}</h3>${o.map(([k, n]) => { const s = sum(l.filter(x => x[g] === k)); return `<div class="aimr"><span>${n}</span><i><u style="width:${s.n ? 100 * s.hit / s.n : 0}%"></u></i><b>${s.n ? `${s.hit} of ${s.n}` : '—'}</b><em>${s.rpm ? fmt(s.rpm) : ''}</em></div>`; }).join('')}`).join('')}
      <p class="scnote">The bar is how often you hit it. The last number is your average RPM.${vh >= 5 && vo >= 5 ? ` Your hits averaged ${fmt(h.rpm)} and your misses ${fmt(o.rpm)}.` : ''}</p>`;
  }
  function render() {
    const el = $('aimBox'); if (!el || !open()) return; const q = set(), L = read(), day = new Date().toDateString(), l = all ? L : L.filter(x => new Date(x.t).toDateString() === day);
    el.innerHTML = `<div class="panel"><h2>What I’m trying</h2>${Object.entries(G).map(([g, [t, o]]) => `<h3 class="aimh">${t}</h3><div class="aimg" role="group" aria-label="${t}">${o.map(([k, n]) => `<button data-g="${g}" data-k="${k}" aria-pressed="${q[g] === k}">${n}</button>`).join('')}</div>`).join('')}
        <label class="dgsw aimsw"><span><b>Call my setups</b><small>After each rating, the app picks and says the next one.</small></span><input type="checkbox" id="aimCall"${LL().cfg.aimCall ? ' checked' : ''}></label></div>
      <div class="panel" id="aimRate"><h2>${wait ? 'How did it go?' : 'Launch when you’re ready'}</h2>${wait ? `<div class="aimlast"><b>${fmt(wait.sp)}</b><span>${clock(wait.t)}<br>${text(wait)}</span></div>` : `<p class="scnote" style="margin-top:0">${LL().connected() ? 'Your launch shows here by itself. Then tap how it went.' : 'The Battle Pass isn’t connected. You can still tap a result after each launch, just without RPM.'}</p>`}
        <div class="aimg">${R.map(([r, n]) => `<button class="aimres" data-r="${r}">${n}</button>`).join('')}</div>${L.length ? '<button class="small" data-x="undo" style="margin-top:12px">Undo last rating</button>' : ''}</div>
      <div class="panel"><div class="row" style="justify-content:space-between;margin-bottom:10px"><h2 style="margin:0">Results</h2><div class="aimt" role="group" aria-label="Which launches to show"><button class="small" data-x="day" aria-pressed="${!all}">Today</button><button class="small" data-x="all" aria-pressed="${all}">All</button></div></div>${results(l)}</div>`;
  }
  $('aimBox').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const y = scrollY;
    if (b.dataset.g) { set()[b.dataset.g] = b.dataset.k; LL().saveCfg(); render(); } else if (b.dataset.r) rate(+b.dataset.r);
    else if (b.dataset.x === 'undo') { const l = read(), x = l.pop(); put(l); if (x && x.sp) wait = x; render(); } else if (b.dataset.x) { all = b.dataset.x === 'all'; render(); } scrollTo(0, y);
  });
  $('aimBox').addEventListener('change', e => { if (e.target.id === 'aimCall') { LL().cfg.aimCall = e.target.checked; LL().saveCfg(); } });
  window.LLAim = { render, onLaunch, read };
  render();
})();
