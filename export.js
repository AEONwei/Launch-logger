/* The export icon: one tap on any page copies every launch Claude hasn't had yet, ready to paste into the chat.
   It shares its "already sent" list (ll_sent) with Copy new launches on History. The paste also carries the
   Battle Pass check, aim notes and game scores, so one tap is enough from any page. */
(() => {
  const $ = id => document.getElementById(id), LL = () => window.LL, read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="up" d="M12 15V3M7.5 7.5 12 3l4.5 4.5M5 12v8h14v-8"/><path class="ck" d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const page = () => { const s = [...document.querySelectorAll('section[id^=tab-]')].find(s => !s.hidden); return s ? s.id.slice(4) : ''; }, many = n => `${n} launch${n === 1 ? '' : 'es'}`;
  const part = f => { try { return f(); } catch (e) { return undefined; } };

  function pick() {
    const all = LL().shots, sent = new Set(read('ll_sent', [])), t0 = new Date().setHours(0, 0, 0, 0), from = read('ll_expfrom', sent.size ? 0 : null), today = all.filter(s => s.t >= t0);
    const fresh = all.filter(s => !sent.has(s.id) && s.t >= (from ?? t0));
    if (read('ll_lastsent', null) === null && today.length) { const l = all.filter(s => today.includes(s) || fresh.includes(s)); return { l, say: `Copied ${many(l.length)}` }; } // first use: all of today, in case an earlier copy never arrived
    if (fresh.length) return { l: fresh, say: `Copied ${fresh.length} new launch${fresh.length === 1 ? '' : 'es'}` }; // the very first time that's today's launches, not years of them
    const last = new Set(read('ll_lastsent', [])), again = all.filter(s => last.has(s.id)), l = again.length ? again : today; // copying the same batch again covers a paste that never made it
    return { l, again: true, say: l.length ? `Nothing new. Copied your last ${l.length} again` : 'No launches yet. Copied the Battle Pass check' };
  }
  function text(l) {
    const days = new Set(l.map(s => s.day)), o = { ll: 1, v: ($('verTag') || document.querySelector('.verTag') || {}).textContent, page: page(), at: Date.now(), shots: l.map(({ raw, ...s }) => s) };
    o.diag = part(() => LLDiag.report()); o.tmode = part(() => LLTmode.read().filter(x => days.has(new Date(x.t).toLocaleDateString('en-CA')))); o.solo = part(() => LLSolo.sessions().filter(x => days.has(new Date(x.t).toLocaleDateString('en-CA')))); o.checks = part(() => LLCheck.read().filter(c => days.has(c.d))); o.aim = part(() => LLAim.read().filter(x => !x.t || days.has(new Date(x.t).toLocaleDateString('en-CA')))); o.games = part(() => LLTour.games().filter(g => !g.t || days.has(new Date(g.t).toLocaleDateString('en-CA'))));
    return JSON.stringify(o);
  }
  function mark(p) { if (read('ll_expfrom', null) === null) keep('ll_expfrom', read('ll_sent', []).length ? 0 : new Date().setHours(0, 0, 0, 0)); const ids = p.l.map(s => s.id); if (!ids.length || p.again) return; keep('ll_sent', [...new Set(read('ll_sent', []).concat(ids))]); keep('ll_lastsent', ids); const i = $('sendInfo'); if (i) i.textContent = 'Everything new has been copied.'; }

  let tm = 0; function done(msg) {
    LL().toast(msg + '. Paste to Claude.'); document.querySelectorAll('[data-exp]').forEach(b => b.classList.add('ok')); const z = $('znExpT'); if (z) z.textContent = msg.replace('Nothing new. Copied your last', 'Copied last').replace('No launches yet. ', '').replace('the Battle Pass check', 'check');
    clearTimeout(tm); tm = setTimeout(() => { document.querySelectorAll('[data-exp]').forEach(b => b.classList.remove('ok')); if (z) z.textContent = ''; }, 3000);
  }
  function sheet(t, p) { // when the browser won't copy by itself
    let d = $('expSheet'); if (!d) { d = document.createElement('dialog'); d.id = 'expSheet'; d.innerHTML = '<h2>Copy your launches</h2><p>This browser wouldn’t copy by itself. Press and hold the text, tap Select All, then Copy.</p><textarea readonly aria-label="Your launches"></textarea><div class="row"><button class="pri" data-x="ok">I copied it</button><button data-x="no">Close</button></div>'; document.body.appendChild(d); d.addEventListener('click', e => { const x = e.target.dataset.x; if (!x) return; if (x === 'ok') mark(d.p); d.close(); }); }
    d.p = p; const a = d.querySelector('textarea'); a.value = t; if (!d.open) d.showModal(); a.focus(); a.select();
  }
  async function run() { const p = pick(), t = text(p.l); try { await navigator.clipboard.writeText(t); } catch (e) { sheet(t, p); return; } mark(p); done(p.say); }

  const st = document.createElement('style'); st.textContent = '#expBtn{position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom) + 118px);z-index:5;width:44px;height:44px;min-height:44px;padding:0;border-radius:50%;display:grid;place-items:center;background:rgba(14,15,28,.86);border:1px solid rgb(var(--c2l)/.35)}[data-exp] svg{width:22px;height:22px;fill:none;stroke:#e9e7ff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}[data-exp] .ck,[data-exp].ok .up{display:none}[data-exp].ok .ck{display:block}[data-exp].ok svg{stroke:#3ddc84}#expBtn.ok{border-color:#3ddc84}.zenning #expBtn,body:has(#tab-battle.infight:not([hidden])) #expBtn{display:none}#znExp{position:absolute;left:calc(12px + env(safe-area-inset-left,0px));top:calc(64px + env(safe-area-inset-top,0px));display:flex;align-items:center;gap:8px;padding:0 12px}#expSheet{width:min(420px,calc(100vw - 32px));box-sizing:border-box;background:#10121f;color:#e9e7ff;border:1px solid rgb(var(--c2l)/.4);border-radius:16px;padding:18px;font:16px/1.5 Inter,sans-serif}#expSheet::backdrop{background:rgba(0,0,0,.7)}#expSheet textarea{width:100%;height:150px;box-sizing:border-box;font-size:16px;margin-bottom:12px}#expSheet p{margin:0 0 12px}';
  document.head.appendChild(st);
  const b = document.createElement('button'); b.id = 'expBtn'; b.type = 'button'; b.dataset.exp = '1'; b.setAttribute('aria-label', 'Copy new launches for Claude'); b.innerHTML = ICON; document.body.appendChild(b);
  const ui = document.querySelector('#tab-zen .znui'); if (ui) { const z = document.createElement('button'); z.id = 'znExp'; z.type = 'button'; z.dataset.exp = '1'; z.setAttribute('aria-label', 'Copy new launches for Claude'); z.innerHTML = ICON + '<span id="znExpT" role="status"></span>'; ui.appendChild(z); }
  document.querySelectorAll('[data-exp]').forEach(x => x.addEventListener('click', e => { e.stopPropagation(); run(); }));
  window.LLExport = { pick, text, run };
})();
