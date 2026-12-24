/* Clean home: a Final Fantasy style "What do you want to do?" menu in place of the full grid of modes.
   On by default. "Show all modes" switches to the full home; Settings > Home switches back. */
(function () {
  const KEY = 'll_cleanhome', NAME = 'GREI';
  const MENU = [
    { id: 'launch', t: 'Practice my launches', s: 'Power, consistency and feel', c: '#5fd3ff', items: [
      ['zen', 'Zen mode', 'One number. Just launch'], ['practice', 'Practice', 'Connect and launch with full stats'],
      ['rpm', 'RPM trainer', 'Break down one launch and fix it'], ['aim', 'Aim trainer', 'Hit a target RPM'],
      ['trace', 'Launch tracer', 'See the shape of each pull'], ['pws', 'PWS3D', 'Connect your Battle Bypass and map its controls']] },
    { id: 'battle', t: 'Battle and test combos', s: 'Find what wins', c: '#ff8a5c', items: [
      ['solo', 'Solo battle', 'Launch both Beyblades and log who wins'], ['battle', 'Battle', 'Your launch power is your damage'],
      ['online', 'Online', 'Battle a friend on another phone'], ['lab', 'Lab', 'Test ideas side by side']] },
    { id: 'compete', t: 'Get ready to compete', s: 'Match day and tournaments', c: '#ffcf5c', items: [
      ['ready', 'Match day', 'Warm up, lock in and go'], ['tmode', 'Tournament mode', 'Quick Won and Lost buttons'],
      ['tour', 'Tournament', 'Log matches and scores']] },
    { id: 'review', t: 'See how I am doing', s: 'Progress, reports and records', c: '#b48cff', items: [
      ['journal', 'Journal', 'Daily recap and skill tree'], ['day', 'Daily report', 'What went well and what to work on'],
      ['scores', 'Scores', 'Your games and launches in charts'], ['best', 'Best launches', 'Your top 15 on one graph'],
      ['fore', 'Checkpoints', 'Forecasts every 25 launches'], ['analysis', 'Analysis', 'Deeper numbers'], ['history', 'History', 'Every launch']] }
  ];
  let open = null;
  const on = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } };
  const set = v => { try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch (e) {} apply(); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const css = document.createElement('style');
  css.textContent = `
html.clean #tab-home>*:not(#cleanHome){display:none!important}
#cleanHome{display:none;min-height:calc(100vh - 150px);padding:8px 2px 24px;position:relative}
html.clean #cleanHome{display:block}
#cleanHome .chTitle{text-align:center;margin:18px 0 6px;font:700 56px/1 Cinzel,serif;letter-spacing:.18em;padding-left:.18em;background:linear-gradient(180deg,#fff 20%,#a9d8ff 55%,#5b8fd6);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 14px rgba(120,190,255,.45))}
#cleanHome .chSub{text-align:center;font:600 12px/1.4 Cinzel,serif;letter-spacing:.35em;color:#9fc4ec;margin-bottom:6px}
#cleanHome .chGem{display:block;margin:6px auto 18px;width:22px;height:34px;background:linear-gradient(160deg,#e9fbff,#62c6ff 45%,#2a5fb8);clip-path:polygon(50% 0,100% 40%,50% 100%,0 40%);filter:drop-shadow(0 0 10px #6cc8ff);animation:chGem 3.2s ease-in-out infinite}
@keyframes chGem{50%{transform:translateY(-5px)}}
html.calm #cleanHome .chGem{animation:none}
#cleanHome .chWin{background:linear-gradient(180deg,rgba(28,48,120,.94),rgba(10,20,64,.96));border:2px solid #dfe8ff;border-radius:10px;box-shadow:0 0 0 2px #1a2a5c,0 10px 30px rgba(0,0,0,.5),inset 0 0 0 1px rgba(255,255,255,.12);padding:16px 14px 10px;color:#f2f5ff}
#cleanHome .chQ{font:700 20px/1.3 Cinzel,serif;margin:0 0 12px 4px;color:#fff;text-shadow:0 2px 0 #0a1440}
#cleanHome .chOpt{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:transparent;border:0;border-radius:8px;color:inherit;padding:12px 8px;min-height:60px;font:inherit}
#cleanHome .chOpt+.chOpt{border-top:1px solid rgba(223,232,255,.14)}
#cleanHome .chOpt:active,#cleanHome .chOpt:focus-visible{background:rgba(255,255,255,.1);outline:none}
#cleanHome .chOpt .hand{width:18px;flex:none;color:#fff;opacity:0;font-size:16px;transition:opacity .15s}
#cleanHome .chOpt:hover .hand,#cleanHome .chOpt:focus-visible .hand,#cleanHome .chOpt:active .hand{opacity:1}
#cleanHome .chOpt i{flex:none;width:12px;height:12px;border-radius:50%;background:var(--c);box-shadow:0 0 10px var(--c)}
#cleanHome .chOpt b{display:block;font-size:18px;font-weight:700}
#cleanHome .chOpt small{display:block;font-size:13px;color:#b9c8ee;margin-top:2px}
#cleanHome .chBack{background:transparent;border:0;color:#b9c8ee;font-size:15px;padding:8px 4px;margin:0 0 4px;min-height:0}
#cleanHome .chAll{display:block;margin:18px auto 0;background:transparent;border:1px solid rgba(223,232,255,.3);color:#c9d6f5;border-radius:999px;padding:9px 18px;font-size:14px;min-height:0}
#cleanHome .chStat{text-align:center;color:#9fb3dc;font-size:13px;margin:12px 0 0}`;
  document.head.appendChild(css);

  function view() {
    if (!open) return `<div class="chWin" role="menu" aria-label="What do you want to do?"><p class="chQ">What do you want to do?</p>${MENU.map(m => `<button class="chOpt" data-ch="${m.id}" style="--c:${m.c}" role="menuitem"><span class="hand">▶</span><i></i><span><b>${esc(m.t)}</b><small>${esc(m.s)}</small></span></button>`).join('')}</div>`;
    const m = MENU.find(x => x.id === open);
    return `<div class="chWin" role="menu" aria-label="${esc(m.t)}"><button class="chBack" data-ch="back">◀ Back</button><p class="chQ">${esc(m.t)}</p>${m.items.filter(([g]) => document.getElementById('tab-' + g)).map(([g, t, s]) => `<button class="chOpt" data-chgo="${g}" style="--c:${m.c}" role="menuitem"><span class="hand">▶</span><i></i><span><b>${esc(t)}</b><small>${esc(s)}</small></span></button>`).join('')}</div>`;
  }
  function stat() { try { const L = window.LL; const n = L && L.todayCount ? L.todayCount() : null; return n != null ? `${n} launches today` : ''; } catch (e) { return ''; } }
  function render() {
    const el = document.getElementById('cleanHome'); if (!el) return;
    const st = stat();
    el.innerHTML = `<div class="chTitle">${NAME}</div><div class="chSub">LAUNCH LOGGER</div><span class="chGem" aria-hidden="true"></span>${view()}${st ? `<p class="chStat">${st}</p>` : ''}<button class="chAll" data-ch="all">Show all modes</button>`;
  }
  function apply() { document.documentElement.classList.toggle('clean', on()); const b = document.querySelectorAll('[data-chset]'); b.forEach(x => x.setAttribute('aria-pressed', String((x.dataset.chset === 'on') === on()))); render(); }
  function init() {
    const home = document.getElementById('tab-home'); if (!home || document.getElementById('cleanHome')) return;
    const el = document.createElement('div'); el.id = 'cleanHome'; home.prepend(el);
    el.addEventListener('click', e => {
      const g = e.target.closest('[data-chgo]'); if (g) { if (window.LL && LL.go) LL.go(g.dataset.chgo); return; }
      const b = e.target.closest('[data-ch]'); if (!b) return; const k = b.dataset.ch;
      if (k === 'all') { set(false); scrollTo(0, 0); return; }
      open = k === 'back' ? null : k; render();
      const f = el.querySelector('.chOpt'); if (f) f.focus({ preventScroll: true });
    });
    const s = document.querySelector('#tab-settings h1');
    if (s) { const p = document.createElement('div'); p.className = 'panel'; p.innerHTML = '<h2>Home</h2><div class="lk" style="margin:0"><span>Home screen</span><div class="seg wide"><button data-chset="on">Clean menu</button><button data-chset="off">All modes</button></div></div>'; s.after(p); p.addEventListener('click', e => { const b = e.target.closest('[data-chset]'); if (b) set(b.dataset.chset === 'on'); }); }
    apply();
  }
  window.LLCleanHome = { open: m => { open = m || null; set(true); }, on, set, render };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
