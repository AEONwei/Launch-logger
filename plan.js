/* Solo battle test planner. Before each round it gives both Beyblades a target RPM, chosen so the round tests a speed gap you haven't covered much
   (and where the win chance is least sure), at speeds you can really reach. Rounds still count with whatever you actually launched.
   LLPlan.pick(R, base) → {g, a: [lo, hi], b: [lo, hi], why} · hit(c, sp) · aims(R, N) the hit-rate panel. Targets are saved on each round as ta and tb. */
(() => {
  const fmt = n => Math.round(n).toLocaleString('en-US'), avg = a => a.reduce((x, y) => x + y, 0) / a.length, W = 250, HUE = window.LLSoloHue || (window.LLSoloHue = { a: '#4cc9f0', b: '#ffa14a' });
  // what this player can really launch right now: the middle of their last 150 real launches
  function reach() { const l = LL.shots.filter(s => !s.warm && !s.bad && !s.half && s.player !== 2 && s.sp > 0).slice(-150).map(s => s.sp).sort((a, b) => a - b); if (l.length < 20) return { lo: 6000, hi: 9500, mid: 8000 }; const q = p => l[Math.floor(p * (l.length - 1))]; return { lo: Math.max(4000, Math.round(q(.15) / 250) * 250), hi: Math.round(q(.85) / 250) * 250, mid: Math.round(q(.5) / 250) * 250 }; }
  function pick(R) {
    const V = R.filter(r => r.a && r.b && r.w !== 'd'), m = window.LLPredict ? LLPredict.fit(R) : null, z = reach(), room = z.hi - z.lo, n = V.length; let best = null;
    for (let g = -3000; g <= 3000; g += 500) {
      if (Math.abs(g) > room) continue; const c = V.filter(r => Math.abs(r.a - r.b - g) < 250).length; let u = 1; if (m) { const x = m.at(z.mid + g / 2, z.mid - g / 2); u = .3 + (x.hi - x.lo) + 4 * x.p * (1 - x.p); } // unsure or close to even: worth testing
      const sc = u / (1 + c) - Math.abs(g) / 30000 + ((g / 500 + n) % 3 === 0 ? 1e-4 : 0); if (!best || sc > best.sc) best = { g, c, sc };
    }
    if (!best) best = { g: 0, c: 0 }; let a = z.mid + best.g / 2, b = z.mid - best.g / 2; const sh = Math.max(0, z.lo - Math.min(a, b)) - Math.max(0, Math.max(a, b) - z.hi); a += sh; b += sh; a = Math.round(a / 250) * 250; b = Math.round(b / 250) * 250;
    return { g: a - b, a: [a - W, a + W], b: [b - W, b + W], c: best.c };
  }
  const hit = (c, sp) => !!(c && sp && sp >= c[0] && sp <= c[1]);
  function why(p, N) { const k = p.g > 0 ? 'a' : 'b'; return `${p.g === 0 ? 'Tests both at the same speed' : `Tests ${N[k]} ${fmt(Math.abs(p.g))} faster`}. ${p.c ? `You have ${p.c} round${p.c === 1 ? '' : 's'} like this.` : 'You haven’t tested this gap yet.'}`; }
  function aims(R, N) {
    const T = ['a', 'b'].map(k => { const l = R.filter(r => r['t' + k] && r[k]); return { k, n: l.length, h: l.filter(r => hit(r['t' + k], r[k])).length, off: l.length ? avg(l.map(r => r[k] - (r['t' + k][0] + r['t' + k][1]) / 2)) : 0 }; }); if (!T.some(x => x.n)) return '';
    return `<div class="panel"><h2>Hitting your targets</h2><ul class="ssl">${T.filter(x => x.n).map(x => `<li><b><i style="background:${HUE[x.k]}"></i>${N[x.k]}</b><span>In range ${x.h} of ${x.n} (${Math.round(x.h / x.n * 100)}%) · on average ${fmt(Math.abs(x.off))} ${x.off >= 0 ? 'over' : 'under'} the middle</span></li>`).join('')}</ul><p class="scnote">A target is 500 RPM wide. Every round counts with the speed you really launched, in range or not.</p></div>`;
  }
  window.LLPlan = { pick, hit, why, aims, reach };
})();
