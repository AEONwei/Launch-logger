// Familiars: each Bey you play becomes a spirit companion that levels up with the launches you
// log using it. Spirits are original designs; the name is your Bey's. The active familiar is
// whichever Bey is selected in Practice, and it lends a small type bonus in Battle.
(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Math.round(n).toLocaleString('en-US');
  // original spirit emblems (simple SVG, 64×64)
  const SP = {
    shark: ['Tide Shark', '#3df5ff', '#1a6bff', '<path d="M8 40c10-4 18-4 26 0s16 4 22 0v8c-6 4-14 4-22 0s-16-4-26 0z" opacity=".55"/><path d="M14 36c8-14 18-24 30-28-4 8-5 16-2 26-9-2-18-1-28 2z"/>'],
    bison: ['Iron Bison', '#ffb547', '#b3541e', '<path d="M10 22c4 2 8 2 12 0l-2-8c-4 2-8 4-10 8zM54 22c-4 2-8 2-12 0l2-8c4 2 8 4 10 8z"/><path d="M20 22h24c4 6 4 18-2 26-6 6-14 6-20 0-6-8-6-20-2-26z"/><circle cx="27" cy="32" r="2.5" fill="#1b0b12"/><circle cx="37" cy="32" r="2.5" fill="#1b0b12"/>'],
    mage: ['Rune Mage', '#9a7cff', '#4b2bb8', '<path d="M32 6l12 30H20z"/><path d="M14 38h36l-4 6H18z"/><path d="M32 46v14" stroke-width="4" stroke="currentColor"/><path d="M46 12l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff"/>'],
    valk: ['Dawn Valkyrie', '#ffe066', '#c98a00', '<path d="M32 14c8 0 14 6 14 14v8H18v-8c0-8 6-14 14-14z"/><path d="M18 26C10 22 6 14 6 8c6 4 10 8 12 14zM46 26c8-4 12-12 12-18-6 4-10 8-12 14z"/><path d="M24 36h16v6c0 6-4 10-8 10s-8-4-8-10z" opacity=".7"/>'],
    dragon: ['Ember Drake', '#ff4f7a', '#9b1238', '<path d="M12 46c6-2 10-8 10-16 0-10 8-18 18-18 4 0 8 2 10 4l-6 2c4 2 6 6 6 10-4-2-8-2-12 0 4 4 4 12-2 18-6 4-16 4-24 0z"/><circle cx="40" cy="22" r="2" fill="#1b0b12"/>'],
    phoenix: ['Sky Phoenix', '#ff9d3b', '#d6361b', '<path d="M32 10c4 8 4 14 0 20-4-6-4-12 0-20z"/><path d="M32 30C22 24 12 24 6 28c8 2 14 8 18 16 2-6 4-10 8-14zM32 30c10-6 20-6 26-2-8 2-14 8-18 16-2-6-4-10-8-14z"/><path d="M28 44h8l-4 14z"/>'],
    wolf: ['Moon Wolf', '#c9d2ff', '#5562a8', '<path d="M16 14l10 10h12l10-10v18c0 12-8 20-16 22-8-2-16-10-16-22z"/><path d="M26 34l6 6 6-6" fill="none" stroke="#1b0b12" stroke-width="2.5"/><circle cx="25" cy="30" r="2" fill="#1b0b12"/><circle cx="39" cy="30" r="2" fill="#1b0b12"/>'],
    serpent: ['Jade Serpent', '#3fd1a8', '#137a5c', '<path d="M46 14c-8-4-20-2-22 6s10 8 14 14-2 14-12 14c-6 0-10-2-12-6 4 2 8 2 12 0 6-2 6-8 0-12S10 24 16 14c4-8 20-10 30 0z"/><circle cx="44" cy="15" r="2" fill="#1b0b12"/>']
  };
  const TYPES = { attack: ['Attack', 'Damage +1% per level'], defense: ['Defense', 'Counter target −1% per level'], stamina: ['Stamina', 'Rush chain window +0.5 s per level'], balance: ['Balance', 'Damage +0.5% and counter −0.5% per level'] };
  const guess = n => /shark|whale|kraken|aqua/i.test(n) ? ['shark', 'attack'] : /bison|rhino|bull|leon/i.test(n) ? ['bison', 'defense'] : /wizard|rod|mage|knight/i.test(n) ? ['mage', 'stamina'] : /valk|glory|pegasus/i.test(n) ? ['valk', 'attack'] : /dran|drag/i.test(n) ? ['dragon', 'attack'] : /phoenix|wing|fox/i.test(n) ? ['phoenix', 'balance'] : /wolf|hell/i.test(n) ? ['wolf', 'balance'] : ['serpent', 'balance'];
  const art = (sp, size, lvl) => { const s = SP[sp] || SP.serpent; return `<svg class="famart" width="${size}" height="${size}" viewBox="0 0 64 64" style="--c1:${s[1]};--c2:${s[2]}"><defs><radialGradient id="g${sp}${size}" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="${s[1]}"/><stop offset="1" stop-color="${s[2]}"/></radialGradient></defs><circle cx="32" cy="32" r="30" fill="#0b0a16" stroke="${s[1]}" stroke-opacity=".5" stroke-width="${lvl >= 10 ? 3 : 1.5}"/><g fill="url(#g${sp}${size})" color="${s[1]}">${s[3]}</g></svg>`; };
  const cfgF = () => { LL.cfg.fam = LL.cfg.fam || {}; return LL.cfg.fam; };
  function famOf(name) { const F = cfgF(); if (!F[name]) { const [sp, ty] = guess(name); F[name] = { spirit: sp, type: ty }; } return F[name]; }
  function statsOf(name) {
    const sh = LL.shots.filter(s => s.combo === name && !s.warm && s.player !== 2), xp = sh.reduce((a, s) => a + 10 + s.sp / 1000, 0);
    const level = Math.min(30, Math.floor(Math.sqrt(xp / 25)) + 1), cur = 25 * (level - 1) ** 2, nxt = 25 * level ** 2;
    return { n: sh.length, best: sh.length ? Math.max(...sh.map(s => s.sp)) : 0, avg: sh.length ? sh.reduce((a, s) => a + s.sp, 0) / sh.length : 0, xp, level, pct: level >= 30 ? 100 : (xp - cur) / (nxt - cur) * 100 };
  }
  function active() { const n = LL.cfg.combo; if (!n) return null; const f = famOf(n), st = statsOf(n); return { name: n, ...f, ...st }; }
  // battle bonuses, scaled by level
  function bonus() { const a = active(); if (!a) return { dmg: 1, need: 1, chain: 0, name: '', level: 0 }; const L = a.level;
    return { dmg: a.type === 'attack' ? 1 + .01 * L : a.type === 'balance' ? 1 + .005 * L : 1, need: a.type === 'defense' ? 1 - .01 * L : a.type === 'balance' ? 1 - .005 * L : 1, chain: a.type === 'stamina' ? 500 * L : 0, name: a.name, level: L, spirit: a.spirit }; }

  function render() {
    const el = $('famList'); if (!el || !window.LL) return;
    const names = [...new Set([...(LL.cfg.combos || []), ...LL.shots.map(s => s.combo).filter(Boolean)])];
    if (!names.length) { el.innerHTML = '<p class="mute">No Beys yet. Add the Beys you play below (or as combos in Practice), and each one becomes a familiar that grows as you launch with it.</p>'; return; }
    el.innerHTML = names.map(n => { const f = famOf(n), st = statsOf(n), on = LL.cfg.combo === n, s = SP[f.spirit];
      return `<div class="fam${on ? ' on' : ''}" data-n="${esc(n)}"><div class="famtop">${art(f.spirit, 72, st.level)}<div><b>${esc(n)}</b><small>${s[0]} · ${TYPES[f.type][0]}</small><span class="famlv">Lv ${st.level}</span><div class="famxp"><i style="width:${st.pct}%"></i></div></div></div>
        <div class="famst"><span>${st.n} launches</span><span>best ${st.best ? fmt(st.best) : '—'}</span><span>avg ${st.avg ? fmt(st.avg) : '—'}</span></div>
        <small class="mute">${TYPES[f.type][1]}: now ${f.type === 'stamina' ? '+' + (st.level * .5).toFixed(1) + ' s' : f.type === 'attack' ? '+' + st.level + '%' : f.type === 'defense' ? '−' + st.level + '%' : '+' + (st.level * .5).toFixed(1) + '% / −' + (st.level * .5).toFixed(1) + '%'}</small>
        <div class="row famctl"><button class="small${on ? ' pri' : ''}" data-act="use">${on ? '✓ Active' : 'Use this Bey'}</button>
        <select data-act="spirit">${Object.entries(SP).map(([k, v]) => `<option value="${k}"${k === f.spirit ? ' selected' : ''}>${v[0]}</option>`).join('')}</select>
        <select data-act="type">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}"${k === f.type ? ' selected' : ''}>${v[0]}</option>`).join('')}</select></div></div>`; }).join('');
    const b = $('famBadge'); if (b) { const a = active(); b.innerHTML = a ? art(a.spirit, 26, a.level) + `<em>Lv ${a.level}</em>` : ''; b.title = a ? a.name : ''; }
  }
  document.addEventListener('click', e => { const b = e.target.closest('.fam [data-act=use]'); if (!b) return; const n = b.closest('.fam').dataset.n; LL.cfg.combo = n; LL.saveCfg(); LL.beep(1100, .08); LL.say(n + ' is with you'); render(); });
  document.addEventListener('change', e => { const s = e.target.closest('.fam select'); if (!s) return; const n = s.closest('.fam').dataset.n, F = famOf(n); F[s.dataset.act] = s.value; LL.saveCfg(); render(); });
  document.addEventListener('submit', e => { if (e.target.id !== 'famAdd') return; e.preventDefault(); const v = $('famIn').value.trim().slice(0, 60); if (v) { LL.cfg.combos = LL.cfg.combos || []; if (!LL.cfg.combos.includes(v)) LL.cfg.combos.push(v); famOf(v); LL.saveCfg(); $('famIn').value = ''; render(); } });
  // level-up announcements
  let lastLv = {};
  setInterval(() => { if (!window.LL) return; const a = active(); const tf = $('tab-fam'); if (!a) { if (tf && !tf.hidden) render(); return; } const was = lastLv[a.name]; lastLv[a.name] = a.level; if (was && a.level > was) { LL.toast(`${a.name} reached Lv ${a.level}!`); LL.say(`${a.name} levelled up`); window.LLVfx && LLVfx.cutin && LLVfx.cutin('data:image/svg+xml,' + encodeURIComponent(art(a.spirit, 200, a.level).replace('class="famart" ', 'xmlns="http://www.w3.org/2000/svg" ')), 'LV ' + a.level, 'l', (SP[a.spirit] || SP.serpent)[1]); }
    if ((tf && !tf.hidden && !document.activeElement.closest('.fam')) || !$('famBadge').innerHTML) render(); else { const b = $('famBadge'); if (b) b.innerHTML = art(a.spirit, 26, a.level) + `<em>Lv ${a.level}</em>`; } }, 3000);
  window.LLFam = { bonus, render, active, art };
  addEventListener('load', () => setTimeout(render, 200));
})();
