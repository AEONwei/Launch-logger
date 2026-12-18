/* Journal: a daily recap and a skill tree.
   Recap: the day's numbers against the day before, highlights, what the data taught, milestones reached that day and what to focus on next.
   Skill tree: seven branches of linked milestones, each measured from your launches and Solo battle rounds. Some need a node from another branch first.
   Everything is worked out from saved data; only your own notes are stored (ll_jnotes). */
(() => {
  const $ = id => document.getElementById(id), LL = () => window.LL, esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const fmt = n => n == null || !isFinite(n) ? '–' : Math.round(n).toLocaleString('en-US'), avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const sd = a => { if (a.length < 5) return null; const m = avg(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); }, pc = (a, b) => b ? Math.round(a / b * 100) : 0;
  const nice = d => new Date(d + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  // a clean reading: a live launch with a full pull, and big numbers only with enough readings behind them (one-off misreads stay out)
  const reads = s => (s.curve || []).filter(x => x > 0).length, live = s => s.src === 'live' && !s.warm && !s.bad && s.player !== 2 && s.sp > 0;
  const clean = s => live(s) && !s.half && !s.late && s.sp < 14000 && (s.sp < 10000 || reads(s) >= 12);
  const PG = { practice: 'Practice', rpm: 'RPM trainer', zen: 'Zen mode', solo: 'Solo battle', battle: 'Battle', aim: 'Aim trainer', ready: 'Match day', tour: 'Tournament', online: 'Online battle', tmode: 'Tournament mode' };
  const sessions = l => { const o = []; let c = []; l.forEach(s => { if (c.length && s.t - c[c.length - 1].t > 10 * 6e4) { o.push(c); c = []; } c.push(s); }); if (c.length) o.push(c); return o; };

  /* ---------- what the data says up to a moment ---------- */
  function measure(until) {
    const A = LL().shots.filter(s => s.t <= until).sort((a, b) => a.t - b.t), C = A.filter(clean), L = A.filter(live), v = C.slice(-100).map(s => s.sp), lv = L.slice(-100);
    const days = [...new Set(A.map(s => s.day))].sort(), byDay = {}; A.forEach(s => { byDay[s.day] = (byDay[s.day] || 0) + 1; });
    let streak = 0; for (let d = new Date(until); ; d.setDate(d.getDate() - 1)) { const k = d.toLocaleDateString('en-CA'); if (byDay[k]) streak++; else if (k !== new Date(until).toLocaleDateString('en-CA') || streak) break; if (streak > 400) break; }
    let fade = null; sessions(C).filter(x => x.length >= 60).forEach(x => { const t = Math.floor(x.length / 3), a = avg(x.slice(0, t).map(s => s.sp)), b = avg(x.slice(-t).map(s => s.sp)), f = (a - b) / a; if (fade == null || f < fade) fade = f; });
    const S = window.LLSolo ? LLSolo.sessions() : [], R = S.flatMap(s => s.r.filter(r => r.t <= until).map(r => ({ ...r, s }))), full = window.LLSolo && LLSolo.full, cm = {};
    R.forEach(r => { if (!full) return; ['a', 'b'].forEach(k => { const n = full(r.s, k).toLowerCase(); cm[n] = (cm[n] || 0) + 1; }); });
    const T = R.flatMap(r => ['a', 'b'].filter(k => r['t' + k] && r[k]).map(k => r[k] >= r['t' + k][0] && r[k] <= r['t' + k][1]));
    const ck = (() => { try { return (window.LLCheck ? LLCheck.read() : []).filter(c => c.t <= until).length; } catch (e) { return 0; } })();
    return { n: A.length, avg: v.length >= 25 ? avg(v) : null, swing: sd(v), miss: lv.length >= 30 ? lv.filter(s => s.half).length / lv.length : null, best: C.length ? Math.max(...C.map(s => s.sp)) : null, tens: C.filter(s => s.sp >= 10000).length,
      maxDay: Math.max(0, ...Object.values(byDay)), days: days.length, streak, fade, rounds: R.length, combos: Object.values(cm).filter(x => x >= 6).length, timed: R.filter(r => r.sa || r.sb).length, aim: T.length >= 20 ? T.filter(Boolean).length / T.length : null, aimN: T.length, checks: ck };
  }

  /* ---------- the skill tree ---------- */
  // up: higher is better, from: where the bar starts. need: other nodes that must be done first
  const B = [
    { id: 'P', name: 'Power', tip: 'Average of your last 100 clean launches.', k: 'avg', u: 'RPM average', nodes: [7500, 8500, 9500, 10500, 12000], from: 6000, need: { 3: ['T2'], 4: ['C3'], 5: ['E3'] } },
    { id: 'K', name: 'Peak', tip: 'Your best clean launch ever.', k: 'best', u: 'RPM best', nodes: [10000, 11000, 12000, 13000, 15000], from: 8000, need: { 3: ['P3'], 5: ['P4'] } },
    { id: 'C', name: 'Consistency', tip: 'How far your last 100 launches usually land from their average. Smaller is steadier.', k: 'swing', low: true, u: '± swing', nodes: [1500, 1200, 1000, 800, 600], from: 2200, need: { 4: ['T3'] } },
    { id: 'T', name: 'Technique', tip: 'Share of missed pulls in your last 100 live launches. Wait 2 seconds after loading.', k: 'miss', low: true, pct: true, u: 'missed', nodes: [.1, .05, .02, .01], from: .2 },
    { id: 'E', name: 'Endurance', tip: 'Launch volume and holding your level through a long session.', custom: [['Launches in one day', 'maxDay', 100], ['Launches in one day', 'maxDay', 300], ['A 60+ launch session that fades under 5%', 'fade', .05]] },
    { id: 'L', name: 'Battle lab', tip: 'Solo battle testing that feeds the predictor and deck builder.', custom: [['Solo battle rounds', 'rounds', 10], ['Solo battle rounds', 'rounds', 50], ['Combos with 6+ rounds (deck builder)', 'combos', 3], ['Spin-timed rounds', 'timed', 20], ['Test plan launches in range', 'aim', .6]], need: { 5: ['C2'] } },
    { id: 'D', name: 'Discipline', tip: 'Showing up, and checking in on your arm.', custom: [['Days trained', 'days', 3], ['Days in a row', 'streak', 7], ['Arm check-ins', 'checks', 10], ['Days trained', 'days', 30]] }
  ];
  const roman = i => ['I', 'II', 'III', 'IV', 'V'][i];
  function tree(m) {
    const all = {}, out = B.map(b => {
      const list = b.custom ? b.custom.map(([t, k, g], i) => ({ i, t, k, g, low: k === 'fade', pct: k === 'aim' || k === 'fade' })) : b.nodes.map((g, i) => ({ i, t: b.u, k: b.k, g, low: b.low, pct: b.pct }));
      return { ...b, list: list.map(x => {
        const v = m[x.k], ok = v != null && (x.low ? v <= x.g : v >= x.g), prev = x.i ? (b.custom ? 0 : b.nodes[x.i - 1]) : (b.from ?? 0);
        let p = v == null ? 0 : x.low ? (prev - v) / (prev - x.g) : (v - prev) / (x.g - prev); if (x.k === 'fade' && v != null) p = v <= x.g ? 1 : Math.max(0, (.2 - v) / .15); if (x.k === 'aim') p = m.aimN < 20 ? m.aimN / 20 * .5 : (v ?? 0) / x.g;
        const node = { ...x, id: b.id + (x.i + 1), v, ok, p: ok ? 1 : Math.max(0, Math.min(.99, p)), need: (b.need || {})[x.i + 1] || [] }; all[node.id] = node; return node; }) };
    });
    out.forEach(b => b.list.forEach((x, j) => { x.open = (!j || b.list[j - 1].ok) && x.need.every(n => all[n] && all[n].ok); }));
    return { out, all };
  }
  const show = (x, v) => v == null ? '–' : x.pct ? Math.round(v * 100) + '%' : x.k === 'swing' ? '±' + fmt(v) : fmt(v);
  function step(x, m, all) {
    if (x.ok) return 'Done';
    const lock = x.need.filter(n => !all[n].ok); if (lock.length) return `First reach ${lock.map(n => B.find(b => b.id === n[0]).name + ' ' + roman(+n.slice(1) - 1)).join(' and ')}.`;
    const v = x.v; switch (x.k) {
      case 'avg': return v == null ? 'Do 25 clean launches to get a reading.' : `Raise your 100-launch average by ${fmt(x.g - v)} RPM.`;
      case 'best': return v == null ? 'Land one clean launch.' : `${fmt(x.g - v)} RPM more on your best launch.`;
      case 'swing': return v == null ? 'Do 5 clean launches.' : `Tighten your swing by ${fmt(v - x.g)} RPM. Same stance and the same smooth pull every time.`;
      case 'miss': return v == null ? 'Do 30 live launches.' : `Missed pulls at ${Math.round(v * 100)}%. Wait a full 2 seconds after loading before you pull.`;
      case 'fade': return v == null ? 'Do one session of 60+ clean launches.' : `Your best long session faded ${Math.round(v * 100)}%. Take short breaks and stop when your average drops.`;
      case 'aim': return m.aimN < 20 ? `Turn on Test plan in Solo battle: ${20 - m.aimN} more targeted launches.` : `${Math.round((v || 0) * 100)}% in range. Aim for the middle of each target.`;
      case 'rounds': return `${fmt(x.g - (v || 0))} more Solo battle rounds.`;
      case 'combos': return `${x.g - (v || 0)} more combo${x.g - (v || 0) === 1 ? '' : 's'} with 6+ Solo battle rounds.`;
      case 'timed': return `Time ${x.g - (v || 0)} more Solo battle rounds with the spin clocks.`;
      case 'streak': return `Train ${x.g - (v || 0)} more days in a row.`;
      case 'days': return `Train on ${x.g - (v || 0)} more days.`;
      case 'checks': return `Answer ${x.g - (v || 0)} more arm check-ins.`;
      case 'maxDay': return `${fmt(x.g - (v || 0))} more launches in one day. Only if your arm feels good.`;
      default: return `${fmt(x.g - (v || 0))} more.`;
    }
  }

  /* ---------- the daily recap ---------- */
  const dayEnd = d => new Date(d + 'T23:59:59.999').getTime();
  function recap(d, prev) {
    const A = LL().shots.filter(s => s.day === d).sort((a, b) => a.t - b.t), C = A.filter(clean), L = A.filter(live), P = prev ? LL().shots.filter(s => s.day === prev && clean(s)) : [];
    if (!A.length) return '<div class="panel"><p class="mute" style="margin:0">No launches on this day.</p></div>';
    const v = C.map(s => s.sp), a = avg(v), pa = avg(P.map(s => s.sp)), best = v.length ? Math.max(...v) : null, sw = sd(v), psw = sd(P.map(s => s.sp)), miss = L.length ? L.filter(s => s.half).length / L.length : 0;
    const m1 = measure(dayEnd(d)), m0 = measure(new Date(d + 'T00:00').getTime() - 1), t1 = tree(m1), t0 = tree(m0), won = Object.values(t1.all).filter(x => x.ok && !t0.all[x.id].ok);
    const H = [], N = [];
    const top = C.slice().sort((x, y) => y.sp - x.sp)[0]; if (top) H.push(`Best clean launch: <b>${fmt(top.sp)}</b> at ${new Date(top.t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}${top.sp >= (m0.best || 0) && m0.best ? ', a new all-time best' : ''}.`);
    const tn = v.filter(x => x >= 10000).length; if (tn) H.push(`<b>${tn}</b> clean launch${tn === 1 ? '' : 'es'} at 10,000 or more.`);
    let b25 = null; for (let i = 0; i + 25 <= v.length; i++) { const x = avg(v.slice(i, i + 25)); if (!b25 || x > b25.x) b25 = { x, i }; } if (b25) H.push(`Best stretch of 25 averaged <b>${fmt(b25.x)}</b>.`);
    if (pa) N.push(`Average ${a > pa + 100 ? 'up' : a < pa - 100 ? 'down' : 'steady'}: <b>${fmt(a)}</b>, ${a >= pa ? '+' : '−'}${fmt(Math.abs(a - pa))} on the day before.`); else if (a) N.push(`Average <b>${fmt(a)}</b>.`);
    if (sw && psw && Math.abs(sw - psw) > 80) N.push(sw < psw ? `Steadier: launches landed within ±${fmt(sw)} (was ±${fmt(psw)}).` : `Less steady: ±${fmt(sw)} (was ±${fmt(psw)}).`);
    // what the data taught today
    const T = [], hl = L.filter(s => s.hold != null), q = hl.filter(s => s.hold < 1), w = hl.filter(s => s.hold >= 2);
    if (q.length >= 10 && w.length >= 10) T.push(`Waiting pays: missed pulls were ${pc(q.filter(s => s.half).length, q.length)}% when you pulled within 1 second of loading, and ${pc(w.filter(s => s.half).length, w.length)}% after 2 seconds.`);
    sessions(C).filter(x => x.length >= 45).forEach(x => { const t = Math.floor(x.length / 3), f = avg(x.slice(0, t).map(s => s.sp)), l = avg(x.slice(-t).map(s => s.sp)); if (Math.abs(f - l) > 250) T.push(`In your ${x.length}-launch session from ${new Date(x[0].t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}, you ${l < f ? `faded from ${fmt(f)} to ${fmt(l)}. That’s your cue to rest earlier` : `got stronger, from ${fmt(f)} to ${fmt(l)}`}.`); });
    const pg = {}; C.forEach(s => { if (s.pg) (pg[s.pg] = pg[s.pg] || []).push(s.sp); }); const g = Object.entries(pg).filter(x => x[1].length >= 10).sort((x, y) => avg(y[1]) - avg(x[1])); if (g.length > 1) T.push(`Strongest mode: ${PG[g[0][0]] || g[0][0]}, averaging ${fmt(avg(g[0][1]))}. Weakest: ${PG[g[g.length - 1][0]] || g[g.length - 1][0]} at ${fmt(avg(g[g.length - 1][1]))}.`);
    const S = window.LLSolo ? LLSolo.sessions() : [], R = S.flatMap(s => s.r.filter(r => new Date(r.t).toLocaleDateString('en-CA') === d && r.w !== 'd').map(r => ({ r, s })));
    if (R.length && LLSolo.full) { const c = {}; R.forEach(({ r, s }) => { const n = LLSolo.full(s, r.w), lo = r[r.w] < r[r.w === 'a' ? 'b' : 'a']; c[n] = c[n] || [0, 0]; c[n][0]++; if (lo) c[n][1]++; }); const top = Object.entries(c).sort((x, y) => y[1][0] - x[1][0])[0]; T.push(`Solo battle: ${R.length} rounds. ${esc(top[0])} won ${top[1][0]}${top[1][1] ? `, ${top[1][1]} of them while launching slower` : ''}.`); }
    const tm = (() => { try { return (window.LLTmode ? LLTmode.read() : []).filter(r => new Date(r.t).toLocaleDateString('en-CA') === d); } catch (e) { return []; } })(); if (tm.length) T.push(`Tournament mode: ${tm.filter(r => r.w).length} won, ${tm.filter(r => !r.w).length} lost.`);
    if (miss > .08 && L.length >= 30) T.push(`${pc(L.filter(s => s.half).length, L.length)}% of pulls were missed today, so those launches read low.`);
    const nx = focus(t1, m1).slice(0, 3), notes = (() => { try { return JSON.parse(localStorage.getItem('ll_jnotes') || '{}')[d] || ''; } catch (e) { return ''; } })();
    return `<div class="panel jr"><div class="jrn"><div><b>${fmt(A.length)}</b><small>launches</small></div><div><b>${fmt(a)}</b><small>clean average</small></div><div><b>${fmt(best)}</b><small>best</small></div></div>
      ${won.length ? `<h3>Milestones reached</h3><ul class="jml">${won.map(x => `<li><i>★</i>${B.find(b => b.id === x.id[0]).name} ${roman(x.i)}: ${esc(x.t)} ${show(x, x.g)}</li>`).join('')}</ul>` : ''}
      <h3>Highlights</h3><ul>${H.map(t => `<li>${t}</li>`).join('')}</ul><h3>What changed</h3><ul>${N.map(t => `<li>${t}</li>`).join('') || '<li>First day with enough launches to compare.</li>'}</ul>
      ${T.length ? `<h3>What the data taught</h3><ul>${T.map(t => `<li>${t}</li>`).join('')}</ul>` : ''}
      <h3>Focus next</h3><ol class="jfx">${nx.map(x => `<li><b>${B.find(b => b.id === x.id[0]).name} ${roman(x.i)}</b> · ${Math.round(x.p * 100)}% there<br>${step(x, m1, t1.all)}</li>`).join('')}</ol>
      <h3>Your notes</h3><textarea id="jNote" data-d="${d}" rows="3" placeholder="How did it feel? What did you try?">${esc(notes)}</textarea></div>`;
  }
  // closest open milestones first, then ones that unlock others
  function focus(t, m) { const unl = id => B.reduce((n, b) => n + Object.values(b.need || {}).flat().filter(x => x === id).length, 0); return Object.values(t.all).filter(x => x.open && !x.ok).sort((a, b) => (b.p + .15 * unl(b.id)) - (a.p + .15 * unl(a.id))); }

  /* ---------- drawing ---------- */
  let view = 'day', day = null, pick = null;
  /* ---------- skill window: original pixel icons, MapleStory-style ---------- */
  // 12×12 pixel art per branch. d outline, a main, b shade, c light, . empty
  const PIX = {
    P: { c: ['#ff9a1f', '#d8361e', '#ffe066', '#2a1006'], m: ['....d.......', '...dad......', '...dcad.....', '..dacad..d..', '..dacaad.dd.', '.dacccaadad.', '.dacccaaaad.', 'dacccccaaabd', 'dacccccaaabd', 'dabcccaaabbd', '.dabbbbbbbd.', '..dddddddd..'] },
    K: { c: ['#46d16f', '#1f7a3c', '#c8ffb0', '#0b2a14'], m: ['.....dd.....', '....dccd....', '...dcaacd...', '..dcaaaacd..', '.dddaaaaddd.', '...daaaad...', '...daaaad...', '...dabbad...', '...dabbad...', '...dabbad...', '...dbbbbd...', '...dddddd...'] },
    C: { c: ['#e8403a', '#fff4e0', '#ff8a7a', '#3a0d0d'], m: ['...dddddd...', '..dccccccd..', '.dcaaaaaacd.', 'dcabbbbbbacd', 'dcabaaaabacd', 'dcabadda bacd'.replace(' ', ''), 'dcabaddabacd', 'dcabaaaabacd', 'dcabbbbbbacd', '.dcaaaaaacd.', '..dccccccd..', '...dddddd...'] },
    T: { c: ['#6fa8ff', '#2c4f9e', '#d6e8ff', '#0b1630'], m: ['....dddd....', '.dd.dccd.dd.', '.dcddaaddcd.', '..daaaaaad..', 'dddaaddaaddd', 'dcaad..daacd', 'dcaad..daacd', 'dddaaddaaddd', '..daaaaaad..', '.dcddaaddcd.', '.dd.dbbd.dd.', '....dddd....'] },
    E: { c: ['#ff5c8a', '#b0204e', '#ffc2d4', '#33060f'], m: ['............', '.ddd....ddd.', 'dccad..daaad', 'dcaaaddaaaad', 'dcaaaaaaaabd', 'daaaaaaaaabd', '.daaaaaaabd.', '..daaaaabd..', '...daaabd...', '....dabd....', '.....dd.....', '............'] },
    L: { c: ['#b46bff', '#e9d2ff', '#a8f0ff', '#1e0b33'], m: ['...dddddd...', '....dccd....', '....dccd....', '....dccd....', '...dccccd...', '..dccccccd..', '.dccccccccd.', '.daaaaaaaad.', 'dabaaabaaaad', 'daaaabaaabad', 'dbaaaaaaaabd', '.dddddddddd.'] },
    D: { c: ['#e5484d', '#d9c9a3', '#fff6df', '#2b1a0a'], m: ['.d.d....d.d.', 'dddddddddddd', 'daaaaaaaaaad', 'dddddddddddd', 'dccccccccdbd', 'dcccccccdcbd', 'dcdccccdccbd', 'dccdccdcccbd', 'dcccddccccbd', 'dcccccccccbd', 'dbbbbbbbbbbd', 'dddddddddddd'] }
  };
  const TIER = ['#b07a47', '#c9d3e0', '#ffcf4a', '#b98cff', '#5ef0ff'], NAME = { P: 'Iron Pull', K: 'Sky Rip', C: 'Steady Hand', T: 'Clean Draw', E: 'Second Wind', L: 'Combo Lab', D: 'Iron Will' };
  function icon(id, tier, st, big) {
    const p = PIX[id], k = { a: p.c[0], b: p.c[1], c: p.c[2], d: p.c[3] }; let r = '';
    p.m.forEach((row, y) => row.padEnd(12, '.').slice(0, 12).split('').forEach((ch, x) => { if (k[ch]) r += `<rect x="${x + 2}" y="${y + 2}" width="1" height="1" fill="${k[ch]}"/>`; }));
    const fr = st === 'lk' ? '#555a6b' : TIER[Math.min(tier, 4)];
    // ChatGPT's 32×32 icon for this exact skill level, drawn inside the tier frame; the hand-made pixels above are the fallback
    const png = `icons/skills/${id}${tier + 1}.png`, art = ART[id] && ART[id] > tier ? `<image href="${png}" x="0" y="0" width="16" height="16" style="image-rendering:pixelated"/>` : r;
    return `<svg class="jpx ${st}${big ? ' big' : ''}" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><rect x=".5" y=".5" width="15" height="15" rx="2" fill="#141a2e"/><g${st === 'lk' ? ' filter="url(#jgray)"' : ''}>${art}</g><rect x=".5" y=".5" width="15" height="15" rx="2" fill="none" stroke="${fr}"/><rect x="1" y="1" width="14" height="1" fill="#ffffff" opacity=".12"/>${st === 'lk' ? '<g><rect x="10" y="10" width="5" height="5" fill="#141a2e"/><rect x="11" y="12" width="3" height="3" fill="#9aa0b4"/><rect x="11.5" y="10.5" width="2" height="2" fill="none" stroke="#9aa0b4" stroke-width=".7"/></g>' : ''}</svg>`;
  }
  const ART = { P: 5, K: 5, C: 5, T: 4, E: 3, L: 5, D: 4 }; // levels with a drawn icon in icons/skills
  let tab = null;
  function drawTree() {
    const m = measure(Date.now()), t = tree(m), done = Object.values(t.all).filter(x => x.ok).length, tot = Object.keys(t.all).length, nx = focus(t, m)[0];
    if (!tab) tab = nx ? nx.id[0] : 'P'; const b = t.out.find(q => q.id === tab), lv = b.list.filter(x => x.ok).length;
    return `<svg width="0" height="0" style="position:absolute"><filter id="jgray"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".45"/></feComponentTransfer></filter></svg>
      <div class="jsw"><div class="jswh"><b>SKILL</b><span>${done} / ${tot} milestones</span></div><div class="jsp"><i style="width:${done / tot * 100}%"></i></div>
      <div class="jtabs" role="tablist">${t.out.map(q => { const n = q.list.filter(x => x.ok).length; return `<button type="button" role="tab" data-jt="${q.id}" aria-selected="${q.id === tab}" aria-label="${q.name}, ${n} of ${q.list.length}">${icon(q.id, Math.max(0, n - 1), n ? 'ok' : 'op')}<small>${n}/${q.list.length}</small></button>`; }).join('')}</div>
      <div class="jbr"><div>${icon(b.id, Math.max(0, lv - 1), lv ? 'ok' : 'op', 1)}</div><div><b>${b.name}</b><span>Lv. ${lv} / ${b.list.length}</span><p>${esc(b.tip)}</p></div></div>
      <ul class="jsk">${b.list.map(x => { const st = x.ok ? 'ok' : x.open ? 'op' : 'lk', sel = pick === x.id; return `<li class="${st}"><button type="button" data-jn="${x.id}" aria-expanded="${sel}">${icon(b.id, x.i, st)}<span class="jsn"><b>${NAME[b.id]} ${roman(x.i)}</b><small>${esc(x.t)} ${show(x, x.g)}</small><u><s style="width:${x.p * 100}%"></s></u></span><em>${x.ok ? 'MAX' : x.open ? Math.round(x.p * 100) + '%' : 'LOCK'}</em></button>${sel ? `<div class="jsd"><span>Now: ${show(x, x.v)}</span><p>${step(x, m, t.all)}</p>${x.need.length ? `<small>Needs ${x.need.map(n => `${NAME[n[0]]} ${roman(+n.slice(1) - 1)}`).join(' and ')}</small>` : ''}</div>` : ''}</li>`; }).join('')}</ul></div>
      ${nx ? `<p class="scnote">Closest skill: ${NAME[nx.id[0]]} ${roman(nx.i)}, ${Math.round(nx.p * 100)}% there. Tap a skill to see what it takes. Some need a skill from another tab first.</p>` : ''}`;
  }
  function render() {
    const el = $('jBox'); if (!el || $('tab-journal').hidden) return; const days = [...new Set(LL().shots.map(s => s.day))].filter(Boolean).sort(); if (!day || !days.includes(day)) day = days[days.length - 1];
    const i = days.indexOf(day);
    el.innerHTML = `<div class="sof two" role="group" aria-label="Show"><button data-jv="day" aria-pressed="${view === 'day'}">Daily recap</button><button data-jv="tree" aria-pressed="${view === 'tree'}">Skill tree</button></div>
      ${view === 'tree' ? drawTree() : !days.length ? '<div class="panel"><p class="mute" style="margin:0">Your first day of launches shows up here.</p></div>' : `<div class="scn"><button type="button" data-jd="-1" aria-label="Day before"${i ? '' : ' disabled'}>‹</button><b>${nice(day)}</b><button type="button" data-jd="1" aria-label="Day after"${i < days.length - 1 ? '' : ' disabled'}>›</button></div>${recap(day, days[i - 1])}`}`;
  }
  const sec = document.createElement('section'); sec.id = 'tab-journal'; sec.hidden = true; sec.innerHTML = '<h1>Journal</h1><div id="jBox"></div>'; $('tab-best').after(sec);
  const hb = document.createElement('button'); hb.className = 'hb hb-main'; hb.dataset.go = 'journal'; hb.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M9 9h6M9 13h4"/></svg><span><b>Journal</b><small>Your daily recap and skill tree</small></span>'; document.querySelector('.hb-best').before(hb);
  new MutationObserver(() => { if (!sec.hidden) render(); }).observe(sec, { attributes: true, attributeFilter: ['hidden'] });
  sec.addEventListener('click', e => { const v = e.target.closest('[data-jv]'), d = e.target.closest('[data-jd]'), n = e.target.closest('[data-jn]'), jt = e.target.closest('[data-jt]'); if (jt) { tab = jt.dataset.jt; pick = null; render(); } else if (v) { view = v.dataset.jv; render(); } else if (d) { const ds = [...new Set(LL().shots.map(s => s.day))].filter(Boolean).sort(); day = ds[ds.indexOf(day) + +d.dataset.jd] || day; render(); } else if (n) { const y = scrollY; pick = pick === n.dataset.jn ? null : n.dataset.jn; render(); scrollTo(0, y); } });
  sec.addEventListener('input', e => { if (e.target.id !== 'jNote') return; try { const o = JSON.parse(localStorage.getItem('ll_jnotes') || '{}'); o[e.target.dataset.d] = e.target.value.slice(0, 2000); localStorage.setItem('ll_jnotes', JSON.stringify(o)); } catch (x) {} });
  const css = document.createElement('style'); css.textContent = '.jrn{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center}.jrn b{display:block;font:700 30px/1.1 Rajdhani,Inter,sans-serif}.jrn small{color:var(--mute);font-size:13px}.jr h3{font-size:15px;color:var(--mute);margin:16px 0 6px;font-weight:600}.jr ul,.jr ol{margin:0;padding-left:20px;font-size:16px;line-height:1.5}.jr li{margin:5px 0}.jml{list-style:none;padding:0!important}.jml i{font-style:normal;color:#ffd166;margin-right:8px}.jfx li{margin:8px 0}.jr textarea{width:100%;box-sizing:border-box;font-size:16px;min-height:80px}.jtt{display:flex;align-items:baseline;gap:8px}.jtt b{font:700 40px/1 Rajdhani,Inter,sans-serif}.jtt span{color:var(--mute)}.jbar{height:10px;border-radius:5px;background:var(--line);overflow:hidden;margin-top:8px}.jbar i{display:block;height:100%;background:linear-gradient(90deg,#7a5cff,#ffd166)}.jbh b{font-size:18px}.jbh small{display:block;color:var(--mute);font-size:14px;margin-top:2px}.jch{display:flex;align-items:center;margin:14px 0 6px}.jln{flex:1;height:3px;min-width:6px;background:var(--line);border-radius:2px}.jln.on{background:#ffd166}.jn{flex:none;width:48px;height:48px;min-height:0;padding:0;border-radius:50%;display:grid;place-items:center;border:0!important;background:conic-gradient(#7a5cff var(--p),var(--line) 0)!important}.jn span{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:var(--bg,#0b0d1c);font:700 15px Inter,sans-serif}.jn.ok{background:#ffd166!important}.jn.ok span{background:#ffd166;color:#1a1200}.jn.lk{opacity:.55}.jn.sel{outline:2px solid var(--ink);outline-offset:2px}.jdt{border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-top:8px}.jdt b{display:block;font-size:16px}.jdt span{font-size:14px;color:var(--mute)}.jdt p{margin:6px 0 0;font-size:15px}.jdt small{display:block;margin-top:4px;color:var(--mute)}.jnx{margin:4px 0 0;font-size:14px;color:var(--mute)}';
  css.textContent += '.jsw{background:linear-gradient(#2b3658,#1a2138);border:2px solid #c9a95c;border-radius:12px;padding:10px;box-shadow:inset 0 0 0 1px #000,0 4px 14px rgba(0,0,0,.4)}.jswh{display:flex;justify-content:space-between;align-items:baseline;padding:2px 4px 6px;border-bottom:1px solid rgba(201,169,92,.45)}.jswh b{font:700 18px Rajdhani,Inter,sans-serif;letter-spacing:.2em;color:#ffd87a;text-shadow:0 1px 0 #000}.jswh span{font-size:14px;color:#d7dcf0}.jsp{height:8px;margin:8px 2px 10px;border-radius:4px;background:#0d1122;border:1px solid #000;overflow:hidden}.jsp i{display:block;height:100%;background:linear-gradient(#fff3a0,#f2b51f)}.jtabs{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}.jtabs button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:5px 0 3px;min-height:58px;border-radius:8px;background:#121830!important;border:1px solid #3a4468!important}.jtabs button[aria-selected=true]{background:#33406b!important;border-color:#ffd87a!important}.jtabs small{font-size:12px;color:#d7dcf0}.jpx{width:34px;height:34px;image-rendering:pixelated;flex:none}.jpx.big{width:56px;height:56px}.jpx.ok{filter:drop-shadow(0 0 4px rgba(255,216,122,.55))}.jbr{display:flex;gap:12px;align-items:center;margin:12px 2px 8px;padding:10px;border-radius:10px;background:rgba(0,0,0,.25)}.jbr b{display:block;font-size:19px;color:#fff}.jbr span{font-size:14px;color:#ffd87a}.jbr p{margin:4px 0 0;font-size:14px;color:#c4c9de}.jsk{list-style:none;margin:0;padding:0}.jsk li{border-radius:10px;margin-top:6px;background:linear-gradient(#232c4a,#1b2240);border:1px solid #39436a}.jsk li.ok{border-color:#8a7536}.jsk li>button{display:flex;align-items:center;gap:10px;width:100%;padding:8px;min-height:60px;background:none!important;border:0!important;text-align:left}.jsn{flex:1;min-width:0}.jsn b{display:block;font-size:16px;color:#fff}.jsk li.lk .jsn b{color:#9aa0b4}.jsn small{display:block;font-size:13px;color:#c4c9de;overflow-wrap:anywhere}.jsn u{display:block;height:7px;margin-top:5px;border-radius:4px;background:#0d1122;border:1px solid #000;overflow:hidden}.jsn s{display:block;height:100%;background:linear-gradient(#fff3a0,#f2b51f)}.jsk li.ok .jsn s{background:linear-gradient(#b4ff9c,#3fbf4a)}.jsk em{font:700 15px Rajdhani,Inter,sans-serif;font-style:normal;color:#ffd87a;min-width:42px;text-align:right}.jsk li.lk em{color:#8a90a6}.jsk li.ok em{color:#7dff8a}.jsd{padding:0 10px 10px 54px;font-size:15px;color:#e3e6f3}.jsd span{color:#ffd87a;font-size:14px}.jsd p{margin:4px 0}.jsd small{color:#9aa0b4}';
  document.head.appendChild(css);
  window.LLJournal = { measure, tree, render, recap };
})();
