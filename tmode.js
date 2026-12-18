/* Tournament mode: the simplest thing to use at an event. A big RPM from the last launch and two buttons, Won and Lost.
   Each tap saves a round with the newest launch that isn't used yet (from the last 5 minutes). Saved in ll_tmode as {t, w: 1 | 0, rpm, id}. */
(() => {
  const $ = id => document.getElementById(id), LL = () => window.LL, fmt = n => Math.round(n).toLocaleString('en-US'), avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null, clock = t => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }), day = t => new Date(t).toLocaleDateString('en-CA');
  const get = () => { try { return JSON.parse(localStorage.getItem('ll_tmode')) || []; } catch (e) { return []; } }; let R = get(), arm = 0;
  const put = () => { try { localStorage.setItem('ll_tmode', JSON.stringify(R)); } catch (e) { LL().toast('This browser can’t save right now'); } };
  const fresh = () => { const used = new Set(R.map(r => r.id)); return LL().shots.filter(s => !s.bad && s.player !== 2 && s.sp > 0 && !used.has(s.id) && Date.now() - s.t < 3e5).pop(); };
  function render() {
    const el = $('tmBox'); if (!el || $('tab-tmode').hidden) return; const T = R.filter(r => day(r.t) === day(Date.now())), w = T.filter(r => r.w).length, l = T.length - w, s = fresh(), aw = avg(T.filter(r => r.w && r.rpm).map(r => r.rpm)), al = avg(T.filter(r => !r.w && r.rpm).map(r => r.rpm));
    el.innerHTML = `<div class="tmS"><b class="w">${w}</b><span>Won – Lost<small>today</small></span><b class="l">${l}</b></div>
      <div class="tmL"><small>Last launch</small><b>${s ? fmt(s.half && s.about ? s.about : s.sp) : '–'}</b><small>${s ? `${clock(s.t)}${s.half ? ' · missed pull' : ''}` : 'Launch, then tap who won'}</small></div>
      <button class="tmB w" data-tm="1">Won</button><button class="tmB l" data-tm="0">Lost</button>
      ${T.length ? `<button class="small tmU" data-tm="undo">${Date.now() - arm < 3000 ? 'Tap again to undo' : 'Undo last'}</button>` : ''}
      ${aw || al ? `<p class="tmA">Average RPM when you won <b>${aw ? fmt(aw) : '–'}</b>, when you lost <b>${al ? fmt(al) : '–'}</b></p>` : ''}
      ${T.length ? `<ol class="tmR">${T.map((r, i) => [r, i]).reverse().map(([r, i]) => `<li><i>${i + 1}</i><b class="${r.w ? 'w' : 'l'}">${r.w ? 'Won' : 'Lost'}</b><span>${r.rpm ? fmt(r.rpm) + ' RPM' : 'no launch'}</span><em>${clock(r.t)}</em></li>`).join('')}</ol>` : ''}`;
  }
  function tap(v) {
    if (v === 'undo') { if (Date.now() - arm < 3000) { R.pop(); put(); arm = 0; } else { arm = Date.now(); setTimeout(render, 3100); } render(); return; }
    const s = fresh(), w = +v; R.push({ t: Date.now(), w, rpm: s ? Math.round(s.half && s.about ? s.about : s.sp) : null, id: s ? s.id : null }); put(); LL().beep(w ? 1320 : 440, .15); if (navigator.vibrate) navigator.vibrate(30); render();
  }
  const sec = document.createElement('section'); sec.id = 'tab-tmode'; sec.hidden = true; sec.innerHTML = '<h1>Tournament mode</h1><div id="tmBox"></div>'; $('tab-best').after(sec);
  const hb = document.createElement('button'); hb.className = 'hb hb-main'; hb.dataset.go = 'tmode'; hb.innerHTML = '<svg viewBox="0 0 24 24"><path d="M7 4h10v5a5 5 0 0 1-10 0zM12 14v4M8 20h8"/></svg><span><b>Tournament mode</b><small>Your launch, then Won or Lost. That’s it.</small></span>'; document.querySelector('.hb-solo').before(hb);
  sec.addEventListener('click', e => { const b = e.target.closest('[data-tm]'); if (b) tap(b.dataset.tm); });
  new MutationObserver(() => { if (!sec.hidden) render(); }).observe(sec, { attributes: true, attributeFilter: ['hidden'] });
  let n = -1; setInterval(() => { if (sec.hidden) return; const k = LL().shots.length + ':' + (LL().shots.length && LL().shots[LL().shots.length - 1].sp); if (k !== n) { n = k; render(); } }, 500);
  const css = document.createElement('style'); css.textContent = '.tmS{display:flex;align-items:center;justify-content:center;gap:22px;margin:4px 0 10px}.tmS b{font:700 64px/1 Rajdhani,Inter,sans-serif}.tmS .w{color:#2ee68a}.tmS .l{color:#ff6b5e}.tmS span{text-align:center;color:var(--mute);font-size:15px}.tmS small{display:block;font-size:13px}.tmL{text-align:center;margin:0 0 14px}.tmL small{display:block;color:var(--mute);font-size:15px}.tmL b{display:block;font:700 72px/1.05 Rajdhani,Inter,sans-serif;font-variant-numeric:tabular-nums}.tmB{display:block;width:100%;min-height:96px;margin:0 0 12px;font:700 32px Inter,sans-serif;border-radius:20px;border:2px solid}.tmB.w{background:rgba(46,230,138,.16)!important;border-color:#2ee68a;color:#2ee68a}.tmB.l{background:rgba(255,107,94,.14)!important;border-color:#ff6b5e;color:#ff8a7d}.tmU{display:block;margin:0 auto 12px;min-height:44px}.tmA{text-align:center;font-size:15px;color:var(--mute)}.tmA b{color:var(--ink)}.tmR{list-style:none;padding:0;margin:8px 0}.tmR li{display:grid;grid-template-columns:28px 56px 1fr auto;gap:8px;align-items:center;min-height:44px;border-top:1px solid var(--line);font-size:16px;font-variant-numeric:tabular-nums}.tmR i{font-style:normal;color:var(--mute);font-size:14px}.tmR .w{color:#2ee68a}.tmR .l{color:#ff8a7d}.tmR em{font-style:normal;color:var(--mute);font-size:14px}';
  document.head.appendChild(css);
  window.LLTmode = { read: () => R, render };
})();
