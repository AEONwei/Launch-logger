/* Run a tournament: Swiss rounds, then an optional knockout. The host runs it, players report from their own phones.
   event/<code> = { meta, players/<id>, rounds/<r>/<m> = { a, b, t }, results/<r>/<m>/{ a, b, f }, claims/<uid> }
   a and b in results are what each player reported: { w: 'a'|'b', l: loser's points }. f is the host's ruling and always wins.
   Standings are worked out from that on every phone, so there is nothing to keep in step. */
const EV = (() => {
  const shuffle = (a, rnd = Math.random) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const list = o => Array.isArray(o) ? o.map((v, i) => [String(i), v]).filter(x => x[1]) : Object.entries(o || {});
  const at = (o, k) => (o || {})[k];
  // the agreed result of one match, or why there isn't one yet
  function result(E, r, m) {
    const p = at(at(E.rounds, r), m); if (!p) return { s: 'none' }; if (p.b === 'bye') return { s: 'done', w: 'a', l: 0, bye: true };
    const x = at(at(E.results, r), m) || {}; if (x.f) return { s: 'done', w: x.f.w, l: x.f.l, host: true };
    if (x.a && x.b) return x.a.w === x.b.w && x.a.l === x.b.l ? { s: 'done', w: x.a.w, l: x.a.l } : { s: 'clash', a: x.a, b: x.b };
    return x.a || x.b ? { s: 'half', by: x.a ? 'a' : 'b', ...(x.a || x.b) } : { s: 'wait' };
  }
  const swissN = E => Math.min(E.meta.round || 0, E.meta.rounds);
  function table(E, upto = swissN(E)) {
    const T = {}; list(E.players).forEach(([id, p]) => { T[id] = { id, name: p.name, drop: !!p.drop, w: 0, l: 0, pf: 0, pa: 0, opp: [], bye: 0, seed: p.n || 0 }; });
    for (let r = 1; r <= upto; r++) list(at(E.rounds, r)).forEach(([m, p]) => {
      const a = T[p.a], b = T[p.b], x = result(E, r, m); if (a && b) { a.opp.push(p.b); b.opp.push(p.a); } if (p.b === 'bye') { if (a) { a.w++; a.bye++; } return; }
      if (x.s !== 'done' || !a || !b) return; const W = x.w === 'a' ? a : b, L = x.w === 'a' ? b : a; W.w++; L.l++; W.pf += E.meta.to; W.pa += x.l; L.pf += x.l; L.pa += E.meta.to;
    });
    const rows = Object.values(T); rows.forEach(p => { p.bh = p.opp.reduce((s, o) => s + (T[o] ? T[o].w : 0), 0); p.diff = p.pf - p.pa; });
    // wins, then how strong their opponents were, then points difference, then points scored
    return rows.sort((a, b) => b.w - a.w || b.bh - a.bh || b.diff - a.diff || b.pf - a.pf || a.seed - b.seed || (a.id < b.id ? -1 : 1));
  }
  function swiss(E, rnd = Math.random) {
    const T = table(E), live = shuffle(T.filter(p => !p.drop), rnd).sort((a, b) => b.w - a.w), met = new Map(T.map(p => [p.id, new Set(p.opp)])); if (live.length < 2) return [];
    let pool = live, bye = null; if (pool.length % 2) { const c = pool.slice().reverse(); bye = c.find(p => !p.bye) || c[0]; pool = pool.filter(p => p !== bye); }
    // pair from the top with the closest record they haven't faced; back up and retry when it gets stuck
    let steps = 0; const go = L => { if (!L.length) return []; if (++steps > 4000) return null; const [p, ...rest] = L; for (let i = 0; i < rest.length; i++) { if (met.get(p.id).has(rest[i].id)) continue; const q = go(rest.filter((_, j) => j !== i)); if (q) return [[p.id, rest[i].id], ...q]; if (steps > 4000) return null; } return null; };
    let out = null; for (let k = 0; k < 12 && !out; k++) { steps = 0; out = go(k ? shuffle(pool, rnd).sort((a, b) => b.w - a.w) : pool); }
    if (!out) { out = []; const L = pool.slice(); while (L.length) { const p = L.shift(); let i = L.findIndex(q => !met.get(p.id).has(q.id)); if (i < 0) i = 0; out.push([p.id, L.splice(i, 1)[0].id]); } }
    if (bye) out.push([bye.id, 'bye']); return out;
  }
  // 1 v 8, 4 v 5, 3 v 6, 2 v 7: the best two can only meet in the final
  function seeds(n) { let s = [1]; while (s.length < n) { const k = s.length * 2 + 1; s = s.flatMap(x => [x, k - x]); } return s; }
  function knockout(E) {
    const m = E.meta, r = m.round; if (r === m.rounds) { const T = table(E).filter(p => !p.drop); let n = m.cut; while (n > T.length) n /= 2; if (n < 2) return []; const s = seeds(n); return Array.from({ length: n / 2 }, (_, i) => [T[s[i * 2] - 1].id, T[s[i * 2 + 1] - 1].id]); }
    const prev = list(E.rounds[r]).sort((a, b) => a[0].slice(1) - b[0].slice(1)).map(([k, p]) => p[result(E, r, k).w]), out = []; for (let i = 0; i + 1 < prev.length; i += 2) out.push([prev[i], prev[i + 1]]); return out;
  }
  const open = (E, r = E.meta.round) => list(at(E.rounds, r)).filter(([m]) => result(E, r, m).s !== 'done');
  // what comes after the current round: more Swiss, the knockout, or the end
  function next(E) { const m = E.meta, r = m.round || 0; if (r && open(E).length) return 'playing'; if (r < m.rounds) return 'swiss'; if (!m.cut) return 'done'; return r > m.rounds && list(E.rounds[r]).length === 1 ? 'done' : 'cut'; }
  const pairs = E => next(E) === 'swiss' ? swiss(E) : next(E) === 'cut' ? knockout(E) : [];
  function champion(E) { if (next(E) !== 'done' || !E.meta.round) return null; const m = E.meta; if (m.round > m.rounds) { const [k, p] = list(E.rounds[m.round])[0]; return p[result(E, m.round, k).w]; } const t = table(E)[0]; return t && t.id; }
  function roundName(E, r) { const m = E.meta; if (r <= m.rounds) return 'Round ' + r; const n = list(at(E.rounds, r)).length; return n === 1 ? 'Final' : n === 2 ? 'Semifinals' : n === 4 ? 'Quarterfinals' : 'Top ' + n * 2; }
  const advise = n => Math.max(1, Math.ceil(Math.log2(Math.max(2, n))));
  return { result, table, swiss, knockout, seeds, next, pairs, open, champion, roundName, advise, list };
})();
if (typeof module !== 'undefined') module.exports = EV;
