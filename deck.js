/* Deck builder for Solo battle. Rates every combo from the rounds you've played, with speed taken out:
   log odds that X beats Y = s(X) - s(Y) + q * (X's RPM - Y's RPM) / 1000. A win while slower lifts s more than a win while faster.
   Then tries every set of three combos with no shared blade, ratchet or bit, and picks the one that is strong on average
   and whose worst matchup is least bad, so you don't bring three combos that all lose to the same thing.
   LLDeck.fit(sessions, full) → {C (combos), q, P(i, j)} · panel(sessions, full) */
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), sg = x => 1 / (1 + Math.exp(-x)), pc = x => Math.round(x * 100), MIN = 6;
  function solve(A, b) { const n = b.length, M = A.map((r, i) => [...r, b[i]]); for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]]; const d = M[c][c] || 1e-9; for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / d; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; } } return M.map((r, i) => r[n] / (r[i] || 1e-9)); }
  function fit(ses, full) {
    const P = window.LLParts, ix = new Map(), C = [], G = [];
    const id = (s, k) => { const n = full(s, k), key = n.trim().toLowerCase(); if (!ix.has(key)) { const p = s['p' + k] || {}; ix.set(key, C.length); C.push({ n, blade: s[k].trim().toLowerCase(), r: p.r && p.r !== 'none' ? p.r : '', t: p.t || '', g: 0, w: 0, sp: [] }); } return ix.get(key); };
    ses.forEach(s => { if (s.a.trim().toLowerCase() === s.b.trim().toLowerCase() && full(s, 'a').toLowerCase() === full(s, 'b').toLowerCase()) return; s.r.forEach(r => { if (!r.a || !r.b || r.w === 'd') return; const i = id(s, 'a'), j = id(s, 'b'); G.push({ i, j, x: (r.a - r.b) / 1000, y: r.w === 'a' ? 1 : 0 }); C[i].g++; C[j].g++; C[r.w === 'a' ? i : j].w++; C[i].sp.push(r.a); C[j].sp.push(r.b); }); });
    const n = C.length; if (n < 2 || G.length < 5) return { C, G, n }; let th = new Array(n + 1).fill(0); th[n] = .4; // prior: ratings N(0, 1), speed N(0.4, 0.7)
    for (let it = 0; it < 30; it++) {
      const g = th.map((v, k) => k < n ? -v : -(v - .4) / .49), H = th.map((_, a) => th.map((_, b) => a === b ? (a < n ? -1 : -1 / .49) : 0));
      G.forEach(({ i, j, x, y }) => { const m = sg(th[i] - th[j] + th[n] * x), v = m * (1 - m), e = y - m, d = [[i, 1], [j, -1], [n, x]]; d.forEach(([a, da]) => { g[a] += e * da; d.forEach(([b, db]) => { H[a][b] -= v * da * db; }); }); });
      const st = solve(H.map(r => r.map(v => -v)), g); th = th.map((v, k) => v + Math.max(-1, Math.min(1, st[k]))); if (st.reduce((a, v) => a + Math.abs(v), 0) < 1e-6) break;
    }
    const mean = th.slice(0, n).reduce((a, v) => a + v, 0) / n; C.forEach((c, k) => { c.s = th[k] - mean; c.vs = sg(c.s); c.avg = c.sp.length ? c.sp.reduce((a, v) => a + v, 0) / c.sp.length : 0; });
    return { C, G, n, q: th[n], P: (i, j) => sg(C[i].s - C[j].s) };
  }
  const clash = (a, b) => a.blade === b.blade || (a.r && a.r === b.r) || (a.t && a.t === b.t);
  function best(m) {
    const ok = m.C.map((c, i) => i).filter(i => m.C[i].g >= MIN); if (ok.length < 3) return null; let top = null;
    for (let a = 0; a < ok.length; a++) for (let b = a + 1; b < ok.length; b++) for (let c = b + 1; c < ok.length; c++) {
      const D = [ok[a], ok[b], ok[c]]; if (clash(m.C[D[0]], m.C[D[1]]) || clash(m.C[D[0]], m.C[D[2]]) || clash(m.C[D[1]], m.C[D[2]])) continue;
      const opp = ok.filter(i => !D.includes(i)), str = D.reduce((x, i) => x + m.C[i].vs, 0) / 3; let worst = 1, wo = null; opp.forEach(o => { const v = Math.max(...D.map(i => m.P(i, o))); if (v < worst) { worst = v; wo = o; } });
      const sc = str + .35 * (opp.length ? worst : .5); if (!top || sc > top.sc) top = { D, sc, str, worst: opp.length ? worst : null, wo };
    }
    return top;
  }
  function panel(ses, full) {
    const m = fit(ses, full), h = '<div class="panel" id="dkP"><h2>Deck builder</h2>'; if (!m.q) return `${h}<p class="mute" style="margin:0">Play Solo battle rounds with different combos and this picks your best three for a tournament. It needs at least 3 combos with ${MIN} or more rounds each.</p></div>`;
    const R = m.C.map((c, i) => ({ ...c, i })).sort((a, b) => b.s - a.s), d = best(m), few = m.C.filter(c => c.g >= MIN).length, sp = pc(sg(m.q) - .5);
    const pick = d ? `<div class="dkD">${d.D.map(i => m.C[i]).sort((a, b) => b.s - a.s).map(c => `<div><b>${esc(c.n)}</b><span>${pc(c.vs)}% vs an average combo at the same RPM · ${c.g} rounds</span></div>`).join('')}</div>
      <p class="soans">${d.worst != null ? `<b>Its weakest spot:</b> against ${esc(m.C[d.wo].n)}, even its best answer wins about ${pc(d.worst)}% at the same RPM.` : 'You haven’t tested other combos against these yet, so this is just your three strongest.'} No two share a blade, ratchet or bit.</p>${d.D.some(i => m.C[i].g < 15) ? '<p class="scnote">Early pick: some of these have under 15 rounds. More rounds will firm it up.</p>' : ''}`
      : `<p class="soans">${few < 3 ? `Needs 3 combos with ${MIN}+ rounds each. You have ${few}.` : 'Your top combos share a blade, ratchet or bit, so no legal deck of three fits yet. Test some different parts.'}</p>`;
    return `${h}${pick}<h3 class="dkH">Every combo, speed taken out</h3><ol class="dkR">${R.map(c => `<li class="${c.g < MIN ? 'lo' : ''}"><span><b>${esc(c.n)}</b><small>${c.w}–${c.g - c.w} · average ${Math.round(c.avg).toLocaleString('en-US')} RPM${c.g < MIN ? ' · needs more rounds' : ''}</small></span><u><s style="width:${pc(c.vs)}%"></s></u><em>${pc(c.vs)}%</em></li>`).join('')}</ol><p class="scnote">The % is its chance to beat an average combo of yours if both launch at the same RPM. Across your rounds, 1,000 RPM more is worth about ${sp >= 0 ? '+' : ''}${sp} points of win chance.</p></div>`;
  }
  const css = document.createElement('style'); css.textContent = '.dkD{display:grid;gap:8px;margin:4px 0 6px}.dkD div{border:1px solid var(--acc);border-radius:12px;padding:10px 12px}.dkD b{display:block;font-size:17px;overflow-wrap:anywhere}.dkD span{font-size:14px;color:var(--mute)}.dkH{font-size:15px;color:var(--mute);margin:16px 0 4px;font-weight:600}.dkR{list-style:none;padding:0;margin:0}.dkR li{display:grid;grid-template-columns:minmax(0,1fr) 70px 44px;gap:8px;align-items:center;padding:9px 0;border-top:1px solid var(--line)}.dkR li.lo{opacity:.6}.dkR b{display:block;font-size:16px;overflow-wrap:anywhere}.dkR small{font-size:13px;color:var(--mute)}.dkR u{display:block;height:6px;border-radius:3px;background:var(--line);overflow:hidden}.dkR s{display:block;height:100%;background:var(--acc)}.dkR em{font:700 20px/1 Rajdhani,Inter,sans-serif;text-align:right;font-style:normal}';
  document.head.appendChild(css);
  window.LLDeck = { fit, best, panel };
})();
