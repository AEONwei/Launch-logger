/* Watch the fix: slow-motion diagrams of a string pull, and the light on a new number.
   Each lane shows a launcher, the string and the pulling hand. The dots are dropped at equal moments, so wider gaps mean a faster hand.
   "Your pull" and "Your best" run from the real time of every turn; the Avoid and Do this lanes are drawings of the idea. */
(() => {
  const soft = () => document.documentElement.dataset.calm === 'on' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GOOD = [.4, .555, .665, .752, .826, .886, .933, .967, 1], X0 = 74, LEN = 176, FULL = 9;
  // [name, what to avoid, what to do, steps, stage to light up, how each lane moves]
  const FIX = {
    start: ['Take up the slack first', 'Going from a loose string. Your hand moves, but the launcher doesn’t.', 'String already tight. Hand and launcher move together.', ['Draw the string out gently until you feel it catch. Stop there.', 'Hold that light tension through “3, 2, 1”.', 'Go straight from there, with no wind-up.'], 0, { slack: true }, {}],
    build: ['Push off early', 'Easing into it. The dots stay close together at the start.', 'Speeding up right away. The gaps grow from the first dots.', ['Start with the string tight.', 'Treat the first third of the string like a sprint start.', 'Grow the speed. Don’t snatch, because a jerk can slip or strain your shoulder.'], 1, { v: [.24, .28, .33, .4, .48, .58, .69, .8, .9] }, {}],
    drive: ['Keep getting faster', 'Coasting in the middle. The gaps get smaller.', 'Still speeding up in the middle. Every gap is a bit wider.', ['Start smooth, so you have something left.', 'Think “faster, faster” as the string comes out.', 'Your hand should be quickest near the end, not halfway.'], 2, { v: [.4, .555, .665, .7, .62, .56, .55, .58, .62] }, {}],
    finish: ['Pull past the end', 'Aiming for the end of the string, so your hand slows down before it gets there.', 'Aiming past the end, so your hand is still fast when the string runs out.', ['Pick a spot about a hand’s width past where the string stops.', 'Send your hand to that spot in a straight line.', 'Let your elbow bend and relax after the string stops.'], 3, { v: [.4, .555, .665, .752, .82, .86, .78, .6, .42] }, { past: true }],
    short: ['Use the whole string', 'Stopping early. There’s still string left in the launcher.', 'All the way out, every time.', ['Stand so your arm has room to reach full length without twisting your shoulder.', 'Do 5 slow full pulls to learn where the end is.', 'Then go at speed, and stop only when the string does.'], 3, { stop: 5.6 }, { past: true }],
    dip: ['One smooth, straight line', 'The hand wobbles off line and the speed dips.', 'Launcher still, hand in one straight line.', ['Hold the launcher still with your other hand.', 'Keep the launcher, string and hand in one line.', 'Keep the same grip from start to end.'], -1, { v: [.4, .555, .665, .7, .42, .6, .78, .86, .92], bend: true }, {}],
    rep: ['Make them match', 'Every pull different. One big, the next one small.', 'Ten that land close together, at about 80% effort.', ['Same stance and same grip each time.', 'Breathe out before every pull.', 'Only push harder once 10 in a row match.'], -1]
  };
  const turnsAt = (cum, t) => { if (t <= 0) return 0; for (let i = 0; i < cum.length; i++) if (t < cum[i]) { const a = i ? cum[i - 1] : 0; return i + (t - a) / (cum[i] - a); } return cum.length; };
  // a lane is: time for each turn (in ms of real life), plus how it looks
  function lane(v, o = {}, scale = 1) { const g = v.map(x => 7.6 / x * scale), cum = []; g.reduce((a, x) => { cum.push(a + x); return a + x; }, 0); return { cum, ms: cum[cum.length - 1], ...o }; }
  const real = g => { const cum = []; g.reduce((a, x) => { cum.push(a + x); return a + x; }, 0); return { cum, ms: cum[cum.length - 1] }; };
  const names = ['Start', 'Build', 'Drive', 'Finish'], cuts = [0, 1, 4, 7, 9];
  const pos = n => X0 + LEN * Math.min(1, n / FULL);

  function laneSvg(y, c, hot, past) {
    const zone = hot >= 0 ? `<rect class="fz" x="${pos(cuts[hot])}" y="${y - 25}" width="${pos(cuts[hot + 1]) - pos(cuts[hot])}" height="54" rx="5"/>` : '';
    return `<g class="fl ${c}">${zone}<line class="fe" x1="${X0 + LEN}" x2="${X0 + LEN}" y1="${y - 27}" y2="${y + 27}"/>${past ? `<circle class="fp" cx="${X0 + LEN + 26}" cy="${y}" r="9"/><circle class="fp" cx="${X0 + LEN + 26}" cy="${y}" r="2.5"/>` : ''}<g class="dots"></g><path class="str" d=""/><rect class="lb" x="12" y="${y - 22}" width="48" height="44" rx="11"/><g class="wh" data-y="${y}"><circle cx="36" cy="${y}" r="15"/><path d="M36 ${y}V${y - 13}M36 ${y}l11 7M36 ${y}l-11 7"/></g><g class="hd"><rect x="-5" y="-15" width="9" height="30" rx="4.5"/><rect x="2" y="-11" width="20" height="22" rx="8"/></g></g>`;
  }
  function stageSvg(hot, past) { return `<svg viewBox="0 0 320 206" role="img" aria-hidden="true">${laneSvg(44, 'a', hot, false)}${laneSvg(134, 'b', hot, past)}${names.map((n, i) => `<text class="${i === hot ? 'on' : ''}" x="${(pos(cuts[i]) + pos(cuts[i + 1])) / 2 + (i === 0 ? -6 : 0)}" y="186" text-anchor="middle">${n}</text>`).join('')}<text x="${X0}" y="202">String in</text><text x="${X0 + LEN}" y="202" text-anchor="end">All the way out</text></svg>`; }
  const store = new Map(); let seq = 0;
  // the fix as a drawing: avoid on top, do this underneath
  function html(k) {
    const f = FIX[k]; if (!f) return ''; const [t, no, yes, steps, hot] = f, st = `<ol class="fxs">${steps.map(s => `<li>${s}</li>`).join('')}</ol>`;
    if (k === 'rep') { const bar = (h, i, c) => `<rect class="${c}" x="${30 + i * 26}" y="${0}" width="16" height="0" rx="3" data-h="${h}"/>`; const row = (a, y, c) => a.map((h, i) => `<rect class="${c}" x="${34 + i * 26}" y="${y - h}" width="16" height="${h}" rx="3"/>`).join(''); return `<div class="fx"><h3>${t}</h3><p class="fn">${no}</p><svg viewBox="0 0 320 64" aria-hidden="true"><line class="fe" x1="26" x2="300" y1="60" y2="60"/>${row([34, 52, 22, 47, 30, 56, 18, 44, 27, 50], 60, 'rb')}</svg><p class="fy">${yes}</p><svg viewBox="0 0 320 64" aria-hidden="true"><line class="fe" x1="26" x2="300" y1="60" y2="60"/>${row([41, 43, 40, 42, 43, 41, 42, 40, 43, 42], 60, 'rg')}</svg>${st}</div>`; }
    const id = 'fx' + ++seq, a = f[5], b = f[6]; let A = lane(a.v || GOOD, a), B = lane(GOOD, b); if (a.stop) A.stop = a.stop; store.set(id, { A, B, slow: 24 });
    return `<div class="fx" data-fx="${id}"><h3>${t}</h3><p class="fn">${no}</p>${stageSvg(hot, !!b.past)}<p class="fy">${yes}</p>${st}<p class="fxn">Dots drop at equal moments, so wider gaps mean a faster hand. The mistake is exaggerated so it’s easy to see.</p></div>`;
  }
  // two real pulls side by side, each turn taking the time it really took
  function replay(g, ref, o) {
    const id = 'fx' + ++seq; store.set(id, { A: real(g), B: real(ref), slow: 24 }); const n = cuts.slice(0, 4).map((c, i) => [g.slice(c, i === 3 ? undefined : cuts[i + 1]), ref.slice(c, i === 3 ? undefined : cuts[i + 1])].map(x => x.reduce((a, b) => a + b, 0))), tot = Math.max(g.reduce((a, b) => a + b, 0), ref.reduce((a, b) => a + b, 0));
    const strip = (k, c, t) => `<div class="fxt"><small>${t}</small><div>${n.map((x, i) => x[k] ? `<i class="s${i}${i === o.hot ? ' hot' : ''}" style="width:${100 * x[k] / tot}%">${x[k] / tot > .1 ? Math.round(x[k]) : ''}</i>` : '').join('')}</div></div>`;
    return `<div class="fx" data-fx="${id}"><h3>${o.title}</h3><p class="fn own">${o.a}</p>${stageSvg(o.hot ?? -1, false)}<p class="fy">${o.b}</p><h4>Milliseconds in each stage</h4>${strip(0, 'a', o.a)}${strip(1, 'b', o.b)}<div class="fxk">${names.map((x, i) => `<span><i class="s${i}"></i>${x}</span>`).join('')}</div><p class="fxn">Shown about 24 times slower than real life. The real pull is over in under a tenth of a second, so set it up before you go. You can’t correct it halfway.</p></div>`;
  }

  function draw(L, g, t) {
    let y = +g.querySelector('.wh').dataset.y, slack = L.slack ? 20 : 0, n, hx, sag = 0; const tt = t - slack; n = turnsAt(L.cum, tt); if (L.stop) n = Math.min(n, L.stop);
    hx = X0 + 4 + (LEN - 4) * Math.min(1, n / FULL); if (L.slack) { const p = Math.max(0, Math.min(1, t / slack)); hx = Math.max(X0 + 4 + 34 * p, hx + 0); if (tt > 0) hx = Math.max(X0 + 38, X0 + 38 + (LEN - 38) * Math.min(1, n / FULL)); sag = 22 * (1 - p); }
    const done = n >= Math.min(L.stop || 99, L.cum.length); if (L.past && done) hx += Math.min(26, (tt - L.ms) * 1.6); const dy = L.bend ? 17 * Math.sin(Math.PI * Math.max(0, Math.min(1, (n - 2.4) / 3.4))) : 0, end = Math.min(hx, L.past ? X0 + LEN : 999);
    g.querySelector('.str').setAttribute('d', `M58 ${y}Q${(58 + end) / 2} ${y + sag * 2} ${end} ${y + dy}`); g.querySelector('.hd').setAttribute('transform', `translate(${hx} ${y + dy})`); const w = g.querySelector('.wh'); w.setAttribute('transform', `rotate(${(n * 360) % 360} 36 ${y})`); return { hx, y: y + dy, done: done && (!L.past || tt > L.ms + 16) };
  }
  function trail(L, g) { const o = []; const y = +g.querySelector('.wh').dataset.y, T = L.ms + (L.slack ? 20 : 0); for (let t = 0; t <= T + .01; t += 8) { const r = draw(L, g, t); if (L.stop && r.done) break; o.push([t, r.hx, r.y]); } g.querySelector('.dots').innerHTML = o.map(d => `<circle cx="${d[1].toFixed(1)}" cy="${(d[2] + 17).toFixed(1)}" r="3.6" data-t="${d[0]}"/>`).join(''); return [...g.querySelectorAll('.dots circle')]; }
  let els = [], raf = 0;
  function mount(root) {
    els = els.filter(e => e.el.isConnected); (root || document).querySelectorAll('[data-fx]').forEach(el => { if (els.some(e => e.el === el)) return; const d = store.get(el.dataset.fx); if (!d) return; const a = el.querySelector('.fl.a'), b = el.querySelector('.fl.b'), e = { el, d, a, b, da: trail(d.A, a), db: trail(d.B, b), t0: performance.now(), len: Math.max(d.A.ms + (d.A.slack ? 20 : 0), d.B.ms + (d.B.past ? 18 : 0)) }; els.push(e); frame(e, soft() ? e.len : 0); });
    [...store.keys()].forEach(k => { if (!els.some(e => e.el.dataset.fx === k)) store.delete(k); }); if (els.length && !raf && !soft()) raf = requestAnimationFrame(loop);
  }
  function frame(e, t) { draw(e.d.A, e.a, t); draw(e.d.B, e.b, t); e.da.forEach(c => { c.style.opacity = +c.dataset.t <= t ? 1 : 0; }); e.db.forEach(c => { c.style.opacity = +c.dataset.t <= t ? 1 : 0; }); }
  function loop(now) { raf = 0; els = els.filter(e => e.el.isConnected); if (!els.length || document.hidden) return; els.forEach(e => { if (!e.el.offsetParent) return; const r = e.el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const cyc = e.len * e.d.slow + 1700, t = ((now - e.t0) % cyc) - 500; frame(e, Math.max(0, t / e.d.slow)); }); raf = requestAnimationFrame(loop); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && els.length && !raf && !soft()) raf = requestAnimationFrame(loop); });

  /* ---------- light on a new number ---------- */
  // gold for your top tenth, blue for the better half, violet for the rest. It brightens once and settles, with no flashing.
  const tier = beat => beat >= 90 ? 'l3' : beat >= 50 ? 'l2' : 'l1';
  let cnt = 0; function count(el, to, t0) { cancelAnimationFrame(cnt); const f = n => Math.round(n).toLocaleString('en-US'); if (!el || soft()) return; const step = now => { if (!el.isConnected) return; const k = Math.min(1, (now - t0) / 650); el.textContent = f(to * (.35 + .65 * (1 - Math.pow(1 - k, 3)))); if (k < 1) cnt = requestAnimationFrame(step); }; cnt = requestAnimationFrame(step); }
  function light(el, sp, beat) { if (!el) return; el.classList.remove('lit', 'l1', 'l2', 'l3'); void el.offsetWidth; el.style.setProperty('--d', '0ms'); el.classList.add('lit', tier(beat)); }
  window.LLFix = { html, replay, mount, light, tier, count, FIX };
})();
