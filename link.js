/* Connect button for every screen: a small button above the menu that shows only while the Battle Pass isn't connected. One tap connects or reconnects.
   Practice has its own big button and Zen its own link, so it stays away there. Solo battle shows the same button inside the page ([data-link]). */
(() => {
  const $ = id => document.getElementById(id), C = () => window.__ll ? __ll.conn : {}, can = !!navigator.bluetooth, up = () => !!C().wr, shown = id => { const s = $('tab-' + id); return !!s && !s.hidden; };
  let lost = false, was = false, tapped = 0;
  function tap() { if (up()) return; tapped = Date.now(); $('btnConnect').click(); draw(); } // the same button ends the session when it's connected, so never press it then
  const words = () => { const c = C(), busy = !!c.active || Date.now() - tapped < 1200; return busy ? (c.dev ? 'Reconnecting…' : 'Connecting…') : c.dev ? 'Reconnect' : 'Connect'; };
  function draw() {
    const u = up(); if (was && !u) lost = true; if (u) lost = false; was = u; const t = words(), full = t + (/…/.test(t) ? '' : ' Battle Pass');
    const b = $('lkPill'), hide = u || !can || shown('practice') || shown('zen'); if (b.hidden !== hide) b.hidden = hide; b.classList.toggle('lost', lost); if (b.lastChild.textContent !== t) b.lastChild.textContent = t; b.setAttribute('aria-label', full);
    document.querySelectorAll('[data-link]').forEach(x => { const h = u || !can; if (x.hidden !== h) x.hidden = h; if (x.textContent !== full) x.textContent = full; });
  }
  const css = document.createElement('style'); css.textContent = '#lkPill{position:fixed;z-index:6;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 66px);display:flex;align-items:center;gap:8px;min-height:46px;padding:8px 16px;border-radius:99px;background:#15172c;color:#f1efff;border:1px solid #ff8a7d;font:600 15px Inter,sans-serif;white-space:nowrap;box-shadow:0 6px 20px rgba(0,0,0,.5)}#lkPill[hidden],[data-link][hidden]{display:none!important}#lkPill i{width:10px;height:10px;border-radius:50%;border:2.5px solid #ff6b5e;box-sizing:border-box;flex:none}#lkPill.lost{background:#43161c;border-color:#ff6b5e}body:has(#tab-solo:not([hidden]) .sogrid) #lkPill,body:has(#ckCard:not([hidden])) #lkPill{display:none}';
  document.head.appendChild(css);
  const b = document.createElement('button'); b.id = 'lkPill'; b.type = 'button'; b.hidden = true; b.innerHTML = '<i></i><span>Connect</span>'; document.body.appendChild(b);
  document.addEventListener('click', e => { if (e.target.closest('#lkPill,[data-link]')) tap(); });
  setInterval(draw, 400); draw(); window.LLLink = { draw, tap };
})();
