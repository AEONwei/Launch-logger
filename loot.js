/* Kill Zone and boss loot.
   Kill Zone: a narrow band of RPM that moves for every launch. Land your true launch inside it and a normal foe falls at once.
   A boss loses a fifth of its full health instead, and four in a row is a Kill Chain that finishes it.
   Loot: a beaten foe bursts apart and drops aurora, keepsakes and, sometimes, armory gear you don't own yet. */
(() => {
  const $ = id => document.getElementById(id), LL = () => window.LL;
  const fmt = n => Math.round(n).toLocaleString('en-US'), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
  const COL = { common: '#c9ccdd', rare: '#4aa8ff', epic: '#b06cff', unique: '#ffcf3f', legendary: '#5ef2b0', aurora: '#7df0cf' };

  /* ---------- Kill Zone ---------- */
  const HALF = 75, LO = 4000, HI = 15000, CHAIN = 4, CHUNK = .2, zones = {}, runs = {}, boss = {};
  let charged = false;
  const tip = k => charged ? 'BEY LOADED. GET SET!' : !boss[k] ? 'Land your launch in the gold for a one-hit kill' : runs[k] ? `${runs[k]} in a row. ${CHAIN - runs[k]} more for a Kill Chain` : `Gold takes ${CHUNK * 100}% of its health. ${CHAIN} in a row finishes it`;
  const pos = v => Math.max(0, Math.min(100, (v - LO) / (HI - LO) * 100));
  function roll(k) {
    // sits around what this player really launches, so it is always within reach
    const r = LL().shots.filter(s => !s.warm && s.player !== 2).slice(-30).map(s => s.sp).sort((a, b) => a - b), mid = r.length > 4 ? r[r.length >> 1] : 8500;
    const was = zones[k]; let c; for (let i = 0; i < 8; i++) { c = Math.round(Math.max(LO + 500, Math.min(HI - 500, mid + rnd(-1300, 1300))) / 50) * 50; if (!was || Math.abs(c - was) > 250) break; }
    return zones[k] = c;
  }
  function paint(el, k) {
    if (!el || !LL()) return; const c = zones[k] || roll(k);
    if (!el.querySelector('.kzh')) el.insertAdjacentHTML('afterbegin', '<div class="kzh"><b>KILL ZONE</b><span class="kzr"></span></div><div class="kzb"><i class="kzz"></i><i class="kzc sweep"></i></div><div class="kzt"><span></span><em></em><span></span></div>');
    el.querySelector('.kzh b').innerHTML = 'KILL ZONE' + (boss[k] ? '<u>' + Array.from({ length: CHAIN }, (_, i) => `<i class="${i < (runs[k] || 0) ? 'on' : ''}"></i>`).join('') + '</u>' : '');
    if (!el._t) el.querySelector('em').textContent = tip(k);
    el.querySelector('.kzr').textContent = `${fmt(c - HALF)} – ${fmt(c + HALF)} RPM`;
    const z = el.querySelector('.kzz'); z.style.left = pos(c - HALF) + '%'; z.style.width = pos(c + HALF) - pos(c - HALF) + '%';
    const t = el.querySelectorAll('.kzt span'); t[0].textContent = fmt(LO); t[1].textContent = fmt(HI);
  }
  // the launch is judged at once; the cursor then runs to it, and the band moves on for the next one
  function strike(el, k, sp) {
    const c = zones[k] || roll(k), off = Math.abs(sp - c), hit = off <= HALF; roll(k);
    runs[k] = hit ? (runs[k] || 0) + 1 : 0; const n = runs[k], chain = hit && boss[k] && n >= CHAIN; if (chain) runs[k] = 0;
    if (el && el.querySelector('.kzc')) {
      const cur = el.querySelector('.kzc'), say = el.querySelector('em'); cur.classList.remove('sweep'); cur.style.left = pos(sp) + '%'; el.classList.toggle('hit', hit);
      el.querySelectorAll('u i').forEach((x, i) => x.classList.toggle('on', i < n));
      say.textContent = hit ? `${fmt(sp)}. ${chain ? 'KILL CHAIN' : boss[k] ? n + ' in a row' : 'ONE-HIT KILL'}` : `${fmt(sp)} · ${fmt(off - HALF)} ${sp < c ? 'under' : 'over'}`;
      clearTimeout(el._t); el._t = setTimeout(() => { el._t = 0; el.classList.remove('hit'); cur.classList.add('sweep'); cur.style.left = ''; paint(el, k); }, 2600);
    }
    if (hit) [1200, 1600, 2000, 2400].slice(0, boss[k] ? n : 4).forEach((f, i) => setTimeout(() => LL().beep(f, .14), i * 70));
    return { hit, n, kill: hit && (!boss[k] || chain), chain, chunk: hit && boss[k] && !chain ? CHUNK : 0 };
  }
  // the Battle Pass feels a Bey click in: the bar powers up until the launch, so you know it's live
  function charge(on) {
    if (on === charged) return; charged = on;
    document.querySelectorAll('.kz').forEach(el => {
      if (on && !el.querySelector('.kzf')) { const f = document.createElement('div'); f.className = 'kzf'; f.innerHTML = Array.from({ length: 16 }, (_, i) => `<i style="left:${(i + .5) / 16 * 100 - 1}%;animation-delay:-${(i * 37 % 80) / 100}s;height:${22 + i * 53 % 22}px"></i>`).join(''); el.append(f); }
      el.classList.toggle('charged', on); if (!on) { el.classList.remove('fired'); void el.offsetWidth; el.classList.add('fired'); }
      const k = el.id === 'olKill' ? 'team' : 'solo', t = el.querySelector('em'); if (t && (on || !el._t)) t.textContent = tip(k);
    });
    ['bStage', 'olBoss'].forEach(id => $(id) && $(id).classList.toggle('charged', on));
    const seen = [...document.querySelectorAll('.kz')].some(e => e.offsetParent); if (on && seen) [220, 330, 440, 660, 880, 1320].forEach((f, i) => setTimeout(() => charged && LL().beep(f, .09), i * 65));
  }
  // a new fight starts the chain again
  function setup(el, k, isBoss) { boss[k] = !!isBoss; runs[k] = 0; if (el) { clearTimeout(el._t); el._t = 0; el.classList.remove('hit'); if (el.querySelector('.kzc')) { const c = el.querySelector('.kzc'); c.classList.add('sweep'); c.style.left = ''; } paint(el, k); } }

  /* ---------- a foe wears its damage: darker, then cracked and glowing ---------- */
  const wearAt = p => p > .75 ? 0 : p > .5 ? 1 : p > .2 ? 2 : 3, wornC = new Map();
  function worn(im, lv) {
    if (!lv || !im || !im.width) return im; let m = wornC.get(im); if (!m) wornC.set(im, m = {}); if (m[lv]) return m[lv];
    const K = 2, c = document.createElement('canvas'); c.width = im.width * K; c.height = im.height * K; const g = c.getContext('2d'); g.scale(K, K); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop';
    g.fillStyle = `rgba(14,4,16,${.1 + lv * .11})`; g.fillRect(0, 0, im.width, im.height); let q = 91; const R = () => (q = q * 16807 % 2147483647) / 2147483647;
    // each crack starts at a wound, zigzags outward, thins to nothing and may fork
    const H = im.height, crack = (x, y, a, n, w) => { const p = [[x, y]]; for (let j = 0; j < n; j++) { const t = a + (j % 2 ? 1 : -1) * (.45 + R() * .75), d = H * (.012 + .026 * R()); x += Math.cos(t) * d; y += Math.sin(t) * d; p.push([x, y]); if (w > .7 && R() < .28) crack(x, y, a + (R() < .5 ? -1 : 1) * 1.1, 3, w * .55); } cracks.push([p, w]); }, cracks = [];
    for (let i = 0; i < [0, 2, 4, 6][lv]; i++) { const x = im.width * (.28 + .44 * R()), y = H * (.12 + .6 * R()), n = 2 + (R() * 2 | 0), o = R() * 6.28; for (let j = 0; j < n; j++) crack(x, y, o + j * 6.28 / n + R() * .6, 5 + lv, 1.1 + lv * .12); }
    [[2.1, '#0d0208', 1], [.85, lv > 2 ? '#ffd27a' : '#ff7a26', .95]].forEach(([k, col, al]) => { g.strokeStyle = col; g.globalAlpha = al; g.lineJoin = 'miter'; g.lineCap = 'butt'; cracks.forEach(([p, w]) => p.slice(1).forEach((v, n) => { g.lineWidth = Math.max(.25, w * k * (1 - n / p.length)); g.beginPath(); g.moveTo(...p[n]); g.lineTo(...v); g.stroke(); })); }); g.globalAlpha = 1;
    if (lv > 2) { g.globalCompositeOperation = 'source-atop'; const l = g.createRadialGradient(im.width / 2, im.height * .4, 2, im.width / 2, im.height * .4, im.height * .55); l.addColorStop(0, 'rgba(255,90,20,.26)'); l.addColorStop(1, 'rgba(120,0,20,.1)'); g.fillStyle = l; g.fillRect(0, 0, im.width, im.height); }
    return m[lv] = c;
  }


  /* ---------- what each foe can drop: the opposite of what it stands for ---------- */
  const KEEP = {
    oni: [['k_horn', 'Broken Horn', 'common', 'horn'], ['k_word', 'Kind Word', 'epic', 'heart'], ['k_fist', 'Unclenched Fist', 'legendary', 'star']],
    oniB: [['k_bell', 'Clear Bell', 'common', 'bell'], ['k_door', 'Open Door Key', 'epic', 'key'], ['k_voice', 'First Voice', 'legendary', 'star']],
    oniS: [['k_link', 'Broken Link', 'common', 'link'], ['k_wing', 'Free Wing', 'epic', 'wing'], ['k_dawn', 'Dawn Key', 'legendary', 'key']],
    oniG: [['k_ember', 'Cooled Ember', 'common', 'gem'], ['k_leaf', 'Olive Leaf', 'epic', 'wing'], ['k_hand', 'Open Hand', 'legendary', 'heart']],
    echo: [['k_thread', 'Mended Thread', 'common', 'link'], ['k_mirror', 'Quiet Mirror', 'epic', 'gem'], ['k_after', 'Afterlight Shard', 'legendary', 'star']]
  };
  const ART = {
    horn: '<path d="M6 27C6 14 14 6 27 4c-4 5-5 9-6 13-2 7-8 10-15 10z"/><path d="M11 24l7-9M15 25l6-8" stroke="#0008" stroke-width="2"/>',
    heart: '<path d="M16 28C4 19 3 13 5 9c3-5 9-4 11 1 2-5 8-6 11-1 2 4 1 10-11 19z"/><path d="M9 10c1-2 3-2 4-1" stroke="#fff" stroke-width="2" fill="none"/>',
    star: '<path d="M16 2l4 9 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1z"/><path d="M16 8l2 5 5 1" stroke="#fff" stroke-width="1.5" fill="none"/>',
    bell: '<path d="M16 4c6 0 8 5 8 11l3 7H5l3-7c0-6 2-11 8-11z"/><circle cx="16" cy="26" r="3"/>',
    key: '<circle cx="10" cy="11" r="7"/><circle cx="10" cy="11" r="3" fill="#0b0a16"/><path d="M14 15l13 13-4 1-3-3-2 2-3-3 2-2-5-5z"/>',
    link: '<path d="M6 10h9v5h-5v6h5v5H6zM18 6h8v16h-8v-5h4v-6h-4z"/>',
    wing: '<path d="M4 26C6 12 16 4 29 4c-1 6-4 8-7 9 2 0 3 0 5-1-2 6-6 8-9 8 1 1 3 1 4 0-4 6-11 6-18 6z"/>',
    gem: '<path d="M8 5h16l6 8-14 16L2 13z"/><path d="M2 13h28M11 13l5 16 5-16-5-8z" stroke="#fff8" stroke-width="1.2" fill="none"/>',
    bag: '<path d="M12 4h8l-2 6c8 3 11 18 6 18H8C3 28 6 13 14 10z"/><path d="M11 10h10" stroke="#0008" stroke-width="2"/><path d="M16 14l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" fill="#fff"/>',
    coin: '<circle cx="16" cy="16" r="11"/><path d="M9 20c3-7 5-8 7-3s4 3 7-3" stroke="#fff" stroke-width="2.5" fill="none"/>',
    chest: '<path d="M4 13c0-6 4-8 12-8s12 2 12 8v2H4z"/><path d="M4 17h24v11H4z"/><rect x="13" y="13" width="6" height="8" fill="#fff"/>'
  };
  const svg = (a, c) => `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 32 32"><g fill="${c}" stroke="#0b0a16" stroke-width="1.4" stroke-linejoin="round">${ART[a]}</g></svg>`;
  const cache = {}; const icon = (a, c) => { const k = a + c; if (!cache[k]) { cache[k] = new Image(); cache[k].src = 'data:image/svg+xml,' + encodeURIComponent(svg(a, c)); } return cache[k]; };
  const bag = () => { const c = LL().cfg; c.loot = c.loot || {}; c.loot.k = c.loot.k || {}; c.loot.g = c.loot.g || {}; return c.loot; };

  // decides and records the drops; the caller adds the aurora to the win and saves
  function open(foe, big, lucky) {
    const B = bag(), K = KEEP[foe.id] || KEEP.oni, items = [], luck = lucky ? 1.5 : 1; let coins = 0;
    const add = (n, v, a) => { for (let i = 0; i < n; i++) { coins += v; items.push({ a, c: COL.aurora, r: 'aurora', v }); } };
    add(big ? 7 : 4, Math.max(1, Math.round(foe.reward * .05)), 'coin'); add(big ? 2 : 1, Math.max(2, Math.round(foe.reward * .15)), 'bag');
    const keep = x => { const fresh = !B.k[x[0]]; B.k[x[0]] = (B.k[x[0]] || 0) + 1; items.push({ id: x[0], n: x[1], r: x[2], a: x[3], c: COL[x[2]], fresh }); };
    for (let i = 0, n = big ? 3 : 1 + (Math.random() < .5); i < n; i++) keep(K[0]);
    if (Math.random() < (big ? .5 : .15) * luck) keep(K[1]);
    if (Math.random() < (big ? .14 : .03) * luck) keep(K[2]);
    if (Math.random() < (big ? .3 : .08) * luck) {
      const W = { rare: 10, epic: 5, unique: 2, legendary: 1 }, pool = window.LLArmory ? LLArmory.missing() : []; let t = pool.reduce((a, g) => a + (W[g.r] || 0), 0) * Math.random();
      const g = pool.find(x => (t -= W[x.r] || 0) <= 0); if (g) { B.g[g.id] = 1; items.push({ id: g.id, n: g.n, r: g.r, a: 'chest', c: COL[g.r], fresh: true, gear: true }); }
    }
    return { items, coins, foe };
  }

  /* ---------- the burst ---------- */
  let live = null;
  function burst(R, stage, src, at, listEl, size = .5) {
    if (live) live.stop(); if (!stage) return; list(R, listEl);
    if (document.documentElement.dataset.calm === 'on') return;
    const box = stage.getBoundingClientRect(); if (!box.width) return;
    const cv = document.createElement('canvas'), D = Math.min(2, devicePixelRatio || 1), W = box.width, H = box.height; cv.className = 'lootcv'; cv.width = W * D; cv.height = H * D; stage.appendChild(cv);
    const g = cv.getContext('2d'); g.scale(D, D); const X = W * at[0], Y = H * at[1], floor = H * .9, t0 = performance.now(); let raf = 0, last = t0, gone = 0, shards = [];
    const im = new Image(); im.onload = () => { const h = H * size, k = h / im.height, w = im.width * k, nx = 7, ny = 10, sw = im.width / nx, sh = im.height / ny;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = X - w / 2 + (i + .5) * w / nx, y = Y - h / 2 + (j + .5) * h / ny, a = Math.atan2(y - Y, x - X) + rnd(-.4, .4), v = rnd(140, 460); shards.push({ sx: i * sw, sy: j * sh, sw, sh, w: w / nx, h: h / ny, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, r: 0, vr: rnd(-9, 9) }); } }; im.src = src;
    const sparks = Array.from({ length: 70 }, () => { const a = rnd(0, 6.28), v = rnd(80, 520); return { x: X, y: Y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: pick(['#ffe066', '#ff9d3b', '#fff', '#ff6fd8', '#7df0cf']), s: rnd(2, 5) }; });
    const order = R.items.slice().sort(() => Math.random() - .5), n = order.length;
    const drops = order.map((it, i) => { const tx = W * (.07 + .86 * (n > 1 ? i / (n - 1) : .5)), T = rnd(.75, 1.05); return { it, at: .12 + i * .035, x: X, y: Y, vx: (tx - X) / T, vy: -rnd(330, 480), tx, down: false, s: it.gear ? 40 : it.r === 'aurora' ? 24 : 32, img: icon(it.a, it.c), ph: rnd(0, 6) }; });
    const good = order.filter(i => ['epic', 'unique', 'legendary'].includes(i.r) || i.gear);
    [90, 70, 55].forEach((f, i) => setTimeout(() => LL().beep(f, .35), i * 60)); drops.forEach((d, i) => setTimeout(() => LL().beep(700 + (i % 6) * 120, .04), 900 + i * 45)); if (good.length) setTimeout(() => [1047, 1319, 1568, 2093].forEach((f, i) => setTimeout(() => LL().beep(f, .16), i * 90)), 1300);
    function collect() { if (gone) return; gone = performance.now(); drops.forEach((d, i) => setTimeout(() => LL().beep(1300 + i * 40, .03), i * 30)); }
    function stop() { cancelAnimationFrame(raf); cv.remove(); clearTimeout(tm); live = null; }
    const tm = setTimeout(collect, 5200); cv.onclick = collect; live = { stop };
    (function draw(now) {
      const dt = Math.max(0, Math.min(.04, (now - last) / 1000)), t = Math.max(0, (now - t0) / 1000); last = now; g.clearRect(0, 0, W, H);
      if (t < .25) { g.fillStyle = `rgba(255,255,255,${.9 - t * 3.6})`; g.fillRect(0, 0, W, H); }
      if (t < .9) { g.lineWidth = 10 * (1 - t / .9); g.strokeStyle = `rgba(255,224,102,${1 - t / .9})`; g.beginPath(); g.arc(X, Y, t * W * .9, 0, 7); g.stroke(); }
      if (t < 1.5) shards.forEach(s => { s.vy += 620 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += s.vr * dt; g.save(); g.globalAlpha = Math.max(0, 1 - t / 1.4); g.translate(s.x, s.y); g.rotate(s.r); g.drawImage(im, s.sx, s.sy, s.sw, s.sh, -s.w / 2, -s.h / 2, s.w, s.h); g.restore(); });
      if (t < 1.3) sparks.forEach(s => { s.vx *= .97; s.vy = s.vy * .97 + 240 * dt; s.x += s.vx * dt; s.y += s.vy * dt; g.globalAlpha = Math.max(0, 1 - t / 1.2); g.fillStyle = s.c; g.fillRect(s.x, s.y, s.s, s.s); }); g.globalAlpha = 1;
      const k = gone ? Math.min(1, (now - gone) / 550) : 0;
      drops.forEach(d => {
        if (t < d.at) return; if (!d.down) { d.vy += 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.y > floor && d.vy > 0) { d.y = floor; if (d.vy > 160) { d.vy *= -.38; d.vx *= .3; } else d.down = true; } d.x = Math.max(16, Math.min(W - 16, d.x)); }
        const y = d.y - d.s / 2 - (d.down ? 4 + Math.sin(t * 4 + d.ph) * 4 : 0), x = d.x + (W / 2 - d.x) * k * k, yy = y + (H * .12 - y) * k * k, hi = ['epic', 'unique', 'legendary'].includes(d.it.r);
        g.globalAlpha = 1 - k * k; if (hi && d.down) { const b = g.createLinearGradient(0, yy, 0, yy - H * .5); b.addColorStop(0, d.it.c + 'cc'); b.addColorStop(1, d.it.c + '00'); g.fillStyle = b; g.fillRect(x - 9, yy - H * .5, 18, H * .5); }
        if (d.it.r !== 'aurora') { g.shadowColor = d.it.c; g.shadowBlur = 14; } if (d.img.complete && d.img.naturalWidth) g.drawImage(d.img, x - d.s / 2, yy - d.s / 2, d.s, d.s); g.shadowBlur = 0;
        if (hi && d.down && !gone) { g.font = '700 13px Rajdhani, Inter, sans-serif'; const w = g.measureText(d.it.n).width / 2 + 4, tx = Math.max(w, Math.min(W - w, x)), ty = yy - d.s * .75 - (d.ph > 3 ? 18 : 0); g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#000'; g.strokeText(d.it.n, tx, ty); g.fillStyle = d.it.c; g.fillText(d.it.n, tx, ty); }
        g.globalAlpha = 1;
      });
      if (k >= 1) return stop(); raf = requestAnimationFrame(draw);
    })(t0);
  }
  const tile = (a, c, n, sub, cls) => `<div class="lt ${cls || ''}" style="--lc:${c}"><span>${svg(a, c)}</span><b>${n}</b><small>${sub}</small></div>`;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  function list(R, el) {
    if (!el) return; const by = {}; R.items.filter(i => i.r !== 'aurora').forEach(i => { (by[i.id] = by[i.id] || { ...i, q: 0 }).q++; by[i.id].fresh = by[i.id].fresh || i.fresh; });
    const rank = { legendary: 0, unique: 1, epic: 2, rare: 3, common: 4 };
    el.hidden = false; el.innerHTML = `<h2>Loot from ${R.foe.name}</h2><div class="lts">${Object.values(by).sort((a, b) => rank[a.r] - rank[b.r]).map(i => tile(i.a, i.c, i.n + (i.q > 1 ? ' ×' + i.q : ''), i.gear ? cap(i.r) + ' gear. Equip it in the Armory' : cap(i.r) + (i.fresh ? ' · New' : ''), i.fresh ? 'new' : '')).join('')}${tile('bag', COL.aurora, '+' + R.coins + ' aurora', 'Picked up')}</div>`;
  }
  function collection(el) {
    if (!el || !window.LLBattle) return; const B = bag(), all = Object.values(KEEP).flat(), got = all.filter(k => B.k[k[0]]).length;
    el.innerHTML = `<summary>Loot bag · ${got} of ${all.length} keepsakes found</summary>` + LLBattle.foes.map(f => `<p>${f.name}</p><div class="lts">${KEEP[f.id].map(k => B.k[k[0]] ? tile(k[3], COL[k[2]], k[1], cap(k[2]) + ' · ×' + B.k[k[0]]) : tile(k[3], '#3a3d52', '???', cap(k[2]), 'no')).join('')}</div>`).join('');
  }
  window.LLLoot = { busy: () => !!live, charge, setup, worn, wearAt, paint, strike, zone: k => zones[k] || roll(k), open, burst, collection, clear(el) { if (live) live.stop(); if (el) el.hidden = true; }, has: id => !!bag().g[id] };
})();
