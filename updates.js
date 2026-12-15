/* Updates page. To add a release: put it first in LOG, move finished things out of NEXT, and bump the version in index.html.
   Each feature: [id, title, one plain line, type, where it opens: tab, element to point at, battle mode] */
(() => {
  const $ = id => document.getElementById(id), LL = () => window.LL;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LOG = [
    { v: 69, d: 'Dec 15, 2026', name: 'Train smarter', items: [
      ['pull', 'Pull check', 'Each launch says “Full pull” or “Cut short”, right after you rip.', 'Training', 'practice', '.readout'],
      ['pace', 'Pace timer', 'A ring counts 6 seconds, then chimes when it’s time to go again.', 'Training', 'practice', '.readout'],
      ['step', 'Step goal', 'Starts at your recent level and climbs 250 at a time toward your long goal.', 'Training', 'practice', '.tkgoal'],
      ['session', 'Session report', 'Your best streak, every launch on one chart, and one thing to work on.', 'Training', 'session', '.tkhero'],
      ['count', 'Real launch count', 'Uses the Battle Pass’s own counter, so missed launches still count. Tells you when to rest.', 'Training', 'practice', '.tkcount'],
      ['sensor', 'Sensor check', 'Warns you when readings look wrong, so you can clean the launcher.', 'Training', 'session', '#tkSession'],
      ['fair', 'Foes match your level', 'Foe health and limits scale to your step goal, so fights are hard but fair.', 'Battle', 'battle', '#bMode'],
      ['flow', 'Flow bonus', 'Strong launches in a row add up to 40% damage.', 'Battle', 'battle', '#bStage'],
      ['weak', 'Weak spots', 'A foe shows a power range. Land inside it for 50% more damage.', 'Battle', 'battle', '#bStage'],
      ['hits', 'Light and heavy hits', 'Foes lean, slide and recover by how hard you rip.', 'Battle', 'battle', '#bStage'],
      ['quest', 'Daily quest', 'One small challenge a day for 60 aurora.', 'Game', 'home', '.tkquest'],
      ['ghost', 'Ghost race', 'Ten launches against your own best ten in a row.', 'Game', 'ghost', '.tkrace'],
      ['board', 'Leaderboard', 'Everyone you’ve met in an online room, by best launch or best ten.', 'Friends', 'board', '.tkboard'],
      ['sharp', 'Sharper pixel art', 'Crisper fighters, true colours, and slots ready for the new Cruelty art.', 'Art', 'battle', '#bStage'],
      ['updates', 'This Updates page', 'Everything new in one place, with a button that takes you to it.', 'App', 'updates', '.upnow']] },
    { v: 68, d: 'Dec 15, 2026', name: 'Smoother timing', items: [['t68', 'Timing cursor keeps moving', 'Loading your Bey no longer sends it back to the start.', 'Battle', 'battle', '#bKill'], ['s68', 'Slow-mo that ramps', 'Drops to 15% speed, then speeds back up.', 'Battle', 'battle', '#bStage']] },
    { v: 67, d: 'Dec 15, 2026', name: 'Run a tournament', items: [['e67', 'Host up to 32 players', 'Swiss rounds. Players report scores from their own phones.', 'Friends', 'tour', '']] },
    { v: 66, d: 'Dec 15, 2026', name: 'Timing and power', items: [['k66', 'Timing bar and power meter', 'The bar is about when you release. Power multiplies the hit.', 'Battle', 'battle', '#bKill']] },
    { v: 65, d: 'Dec 15, 2026', name: 'Release test', items: [['l65', 'Release timing test', 'Measures how late the app hears your release.', 'Training', 'lab', '#lgBox']] },
    { v: 64, d: 'Dec 15, 2026', name: 'Clear battle screen', items: [['h64', 'Foe health on top', 'Your own display is small, and the background is clear.', 'Battle', 'battle', '#bStage']] },
    { v: 63, d: 'Dec 15, 2026', name: 'Matchups', items: [['m63', 'Tournament log', 'Decks, opponents, scores and RPM.', 'Friends', 'tour', '']] },
    { v: 62, d: 'Dec 15, 2026', name: 'Kill Chain', items: [['c62', 'Four golds finish a boss', 'Plus hit-stop, cracks and rarity glow.', 'Battle', 'battle', '#bKill']] },
    { v: 61, d: 'Dec 15, 2026', name: 'Loot', items: [['b61', 'Bosses burst into loot', 'Keepsakes, aurora and rare gear.', 'Battle', 'battle', '#bStage']] },
    { v: 60, d: 'Dec 15, 2026', name: 'Together', items: [['o60', 'Team Boss', 'Two players, one boss.', 'Friends', 'online', ''], ['c60', 'Colour schemes', 'Pick how the app looks.', 'App', 'settings', '#lkScheme']] },
    { v: 59, d: 'Dec 15, 2026', name: 'Stacked hits', items: [['d59', 'True RPM next to damage', 'Bonus damage lands as extra hits.', 'Battle', 'battle', '#bTrue']] },
    { v: 58, d: 'Dec 15, 2026', name: 'Online battle', items: [['r58', 'Rooms by QR code', 'Two phones, two Battle Passes.', 'Friends', 'online', '']] }
  ];
  // what's ahead: [state, title, line]. States: you = waiting on Grei, art = ChatGPT is drawing it, next = planned
  const NEXT = [
    ['you', 'Run the Release timing test', 'About 10 launches. It tightens the gold zone to your real release.', 'lab', '#lgBox'],
    ['you', 'Publish the tournament rules', 'Needed once in Firebase before you host.', 'rules'],
    ['art', 'Cruelty’s new look', 'Three rough ideas first, then you pick one.'],
    ['next', 'The other four foes', 'After Cruelty sets the style.'],
    ['next', 'New items, loot and backgrounds', 'Drawn to match the foes.']];
  const WHO = { you: 'Waiting on you', art: 'ChatGPT is drawing', next: 'Planned' };
  const tried = () => LL().cfg.tried || {}, cur = LOG[0];
  let all = false, filter = '';
  function dot() { const n = LL().cfg.seenV !== cur.v; document.querySelectorAll('.updot').forEach(e => e.hidden = !n); }
  function render() {
    const el = $('upBox'); if (!el) return; const T = tried(), done = cur.items.filter(x => T[x[0]]).length, kinds = [...new Set(cur.items.map(x => x[3]))];
    const item = (x, box) => `<li class="${box && T[x[0]] ? 'ok' : ''}">${box ? `<button class="upck" data-try="${x[0]}" aria-pressed="${!!T[x[0]]}" aria-label="Mark ${esc(x[1])} as tried"></button>` : ''}<div><small>${x[3]}</small><b>${esc(x[1])}</b><p>${esc(x[2])}</p></div><button class="small upgo" data-goto="${x[4]}" data-at="${esc(x[5] || '')}">Open it</button></li>`;
    el.innerHTML = `<div class="upnow"><small>Newest version · ${cur.d}</small><b>v${cur.v}</b><span>${cur.name}</span><div class="upprog"><i style="width:${done / cur.items.length * 100}%"></i></div><em>${done} of ${cur.items.length} tried</em></div>
      <div class="chips upf"><button class="chip${filter ? '' : ' on'}" data-upf="">All</button>${kinds.map(k => `<button class="chip${filter === k ? ' on' : ''}" data-upf="${k}">${k}</button>`).join('')}</div>
      <ul class="uplist">${cur.items.filter(x => !filter || x[3] === filter).map(x => item(x, true)).join('')}</ul>
      <h2 class="uph">What’s next</h2><ul class="upnext">${NEXT.map(x => `<li class="${x[0]}"><small>${WHO[x[0]]}</small><b>${x[1]}</b><p>${x[2]}</p>${x[3] === 'rules' ? '<a class="btnlike small" href="https://aeonwei.github.io/Launch-logger/rules.html" target="_blank" rel="noopener">Open it</a>' : x[3] ? `<button class="small upgo" data-goto="${x[3]}" data-at="${x[4]}">Open it</button>` : ''}</li>`).join('')}</ul>
      <h2 class="uph">Update log</h2><div class="uplog">${LOG.slice(1, all ? 99 : 5).map(r => `<details><summary><i>v${r.v}</i><b>${r.name}</b><span>${r.items.length} change${r.items.length > 1 ? 's' : ''}</span></summary><ul class="uplist">${r.items.map(x => item(x, false)).join('')}</ul></details>`).join('')}</div>${all ? '' : '<button class="small" id="upAll">Show older versions</button>'}`;
    if (LL().cfg.seenV !== cur.v) { LL().cfg.seenV = cur.v; LL().saveCfg(); } dot();
  }
  function point(sel) { const e = sel && document.querySelector(sel); if (!e) return; const calm = document.documentElement.dataset.calm === 'on'; e.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); e.classList.add('uphere'); setTimeout(() => e.classList.remove('uphere'), 2600); }
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-goto]'), t = e.target.closest('[data-try]'), f = e.target.closest('[data-upf]');
    if (g) { LL().go(g.dataset.goto, true); setTimeout(() => point(g.dataset.at), 250); }
    else if (t) { const c = LL().cfg; c.tried = { ...(c.tried || {}), [t.dataset.try]: !tried()[t.dataset.try] }; LL().saveCfg(); LL().beep(1100, .05); render(); }
    else if (f) { filter = f.dataset.upf; render(); } else if (e.target.id === 'upAll') { all = true; render(); }
  });
  window.LLUpdates = { render, dot, version: cur.v, log: LOG }; setTimeout(dot, 0);
})();
