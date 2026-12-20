/* Spin time for Solo battle. After both launches, a timer runs for each Beyblade from its own launch. Tap its button when it stops.
   Rounds keep sa and sb in seconds. LLSpin.panel(slot, stop, N) the timer · stats(R, N) the results panel · tick() keeps the clocks moving. */
(() => {
  const HUE = window.LLSoloHue || (window.LLSoloHue = { a: '#4cc9f0', b: '#ffa14a' }), avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null, f1 = x => x == null ? '–' : x.toFixed(1), fmt = n => Math.round(n).toLocaleString('en-US');
  const from = x => x && (x.t || x.t0), sec = x => Math.min(600, (Date.now() - from(x)) / 1000);
  function panel(slot, stop, N) {
    return `<div class="panel spP"><h2>Spin time</h2><div class="spG">${['a', 'b'].map(k => { const on = stop[k] != null; return `<button type="button" class="spB${on ? ' on' : ''}" data-so="stop" data-k="${k}" style="--c:${HUE[k]}" aria-pressed="${on}"><small>${N[k]}</small><b ${on ? '' : `data-run="${k}"`}>${f1(on ? stop[k] : sec(slot[k]))}</b><span>${on ? 'stopped · tap to undo' : 'Tap when it stops'}</span></button>`; }).join('')}</div><p class="scnote">Each clock started at that Beyblade’s launch. Skip it if one bursts or flies out.</p></div>`;
  }
  function tick(slot) { document.querySelectorAll('[data-run]').forEach(e => { const x = slot[e.dataset.run]; if (x) e.textContent = f1(sec(x)); }); }
  function stats(R, N) {
    const T = ['a', 'b'].map(k => { const l = R.filter(r => r['s' + k] && r[k]); return { k, n: l.length, s: avg(l.map(r => r['s' + k])), m: l.length ? Math.max(...l.map(r => r['s' + k])) : null, p: avg(l.map(r => r['s' + k] / (r[k] / 1000))) }; });
    if (!T.some(x => x.n)) return ''; const both = T.every(x => x.n >= 3), d = both ? T[0].p - T[1].p : 0, k = d >= 0 ? 'a' : 'b';
    return `<div class="panel"><h2>Spin time</h2><table class="sst"><thead><tr><th style="color:${HUE.a}">${N.a}</th><td></td><th style="color:${HUE.b}">${N.b}</th></tr></thead><tbody>${[['Timed', x => x.n], ['Average', x => f1(x.s) + ' s'], ['Longest', x => f1(x.m) + ' s'], ['Per 1,000 RPM', x => f1(x.p) + ' s']].map(([n, f]) => `<tr><td>${T[0].n ? f(T[0]) : '–'}</td><th scope="row">${n}</th><td>${T[1].n ? f(T[1]) : '–'}</td></tr>`).join('')}</tbody></table>${both ? `<p class="soans"><b>${Math.abs(d) < .15 ? 'They last about the same at the same RPM.' : `${N[k]} lasts longer: about ${f1(Math.abs(d) * 9)} s more at 9,000 RPM.`}</b></p>` : '<p class="soans">Time 3 or more rounds for each to compare them fairly.</p>'}<p class="scnote">Per 1,000 RPM evens out launch strength, so it shows the combo itself.</p></div>`;
  }
  const css = document.createElement('style'); css.textContent = '.spG{display:grid;grid-template-columns:1fr 1fr;gap:10px}.spB{display:flex;flex-direction:column;align-items:center;gap:2px;min-height:116px;padding:10px 6px;border-radius:16px;border:2px solid var(--c)!important;min-width:0}.spB small{font-size:15px;color:var(--c);font-weight:600;overflow-wrap:anywhere;text-align:center}.spB b{font:700 40px/1.1 Rajdhani,Inter,sans-serif;font-variant-numeric:tabular-nums}.spB span{font-size:13px;color:var(--mute)}.spB.on{background:color-mix(in srgb,var(--c) 18%,transparent)!important}';
  document.head.appendChild(css);
  window.LLSpin = { panel, tick, stats };
})();
