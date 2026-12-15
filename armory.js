/* Armory: pick gear before each battle. Weapon, armor and charm change how hits land on monsters;
   hit effect, jacket, aura and idle move are looks (the last three are the same as the Locker's).
   Effects ride on the familiar bonus the battle already reads, so the battle code is untouched. */
(() => {
  const $ = id => document.getElementById(id);
  const fmt = n => Math.round(n).toLocaleString('en-US');
  const RAR = { common: 'Common', rare: 'Rare', epic: 'Epic', unique: 'Unique', legendary: 'Legendary' };
  const svg = (body, c) => `<svg class="ico" viewBox="0 0 32 32" style="color:${c}"><g fill="currentColor" stroke="none">${body}</g></svg>`;
  const IC = {
    cord: '<rect x="14" y="4" width="4" height="18" rx="2"/><circle cx="16" cy="25" r="4" fill="none" stroke="currentColor" stroke-width="2.5"/>',
    blade: '<path d="M22 3l5 2-13 15-3-3z"/><path d="M8 18l6 6-2 2-2-1-4 4-2-2 4-4-1-2z" opacity=".8"/>',
    spear: '<path d="M26 3l3 3-5 1-15 15-2-2L22 5z"/><path d="M6 21l5 5-4 3-3-1-1-3z" opacity=".7"/><path d="M26 3l3 3-3 3-3-3z" fill="#fff" opacity=".6"/>',
    staff: '<rect x="15" y="10" width="2.5" height="20" rx="1"/><path d="M16 1l3 6-3 4-3-4z"/><path d="M10 6l3 1M22 6l-3 1M9 12l4-1M23 12l-4-1" stroke="currentColor" stroke-width="1.5"/>',
    void: '<path d="M16 2l4 12-4 16-4-16z"/><circle cx="16" cy="14" r="3" fill="#0b0a16"/>',
    edge: '<path d="M6 26C10 14 18 6 28 3c-3 10-11 18-23 23z"/><path d="M9 23c4-7 9-12 16-16" stroke="#fff" stroke-width="1" opacity=".7"/>',
    hood: '<path d="M16 4c6 0 9 5 9 10v14H7V14c0-5 3-10 9-10z"/><path d="M11 14c0-3 2-5 5-5s5 2 5 5v4H11z" fill="#0b0a16"/>',
    coat: '<path d="M10 4h12l5 6-3 3v15H8V13l-3-3z"/><path d="M16 6v22" stroke="#0b0a16" stroke-width="1.5"/>',
    cloak: '<path d="M16 3c7 2 10 9 11 25l-6-3-5 4-5-4-6 3C6 12 9 5 16 3z"/>',
    plate: '<path d="M6 6l10-3 10 3v9c0 7-5 12-10 14-5-2-10-7-10-14z"/><path d="M16 7v18M10 12h12" stroke="#0b0a16" stroke-width="1.5"/>',
    none: '<circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 3"/>',
    clover: '<circle cx="12" cy="11" r="5"/><circle cx="20" cy="11" r="5"/><circle cx="12" cy="19" r="5"/><circle cx="20" cy="19" r="5"/><path d="M16 16l5 13" stroke="currentColor" stroke-width="2"/>',
    fang: '<path d="M7 5h18c0 8-3 18-9 23C10 23 7 13 7 5z"/><path d="M12 9l2 7 2-7 2 7 2-7" fill="#0b0a16"/>',
    glass: '<path d="M8 3h16v3l-6 10 6 10v3H8v-3l6-10L8 6z"/><path d="M12 25h8l-4-5z" fill="#0b0a16" opacity=".5"/>',
    crown: '<path d="M4 24l2-14 6 6 4-10 4 10 6-6 2 14z"/><rect x="4" y="25" width="24" height="3"/>',
    spark: '<path d="M16 2l3 10 10 4-10 4-3 10-3-10-10-4 10-4z"/>',
    aurora: '<path d="M3 22c5-12 9-16 13-6s8 6 13-6v14H3z" opacity=".85"/>',
    moon: '<path d="M20 4a12 12 0 1 0 8 18A10 10 0 0 1 20 4z"/>',
    star: '<path d="M16 3l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z"/>'
  };
  // slot, id, name, rarity, aurora, level, icon, colour, effect text
  const GEAR = [
    ['weapon', 'w_cord', 'Practice Ripcord', 'common', 0, 0, 'cord', '#b9bccf', 'No effect. Honest work.'],
    ['weapon', 'w_ember', 'Ember Blade', 'rare', 300, 0, 'blade', '#ff9d3b', 'Burn: rips of 10,000+ deal +20%.'],
    ['weapon', 'w_frost', 'Frostbite Spear', 'rare', 500, 0, 'spear', '#8fd8ff', 'Frost: soft rips under 8,000 deal +35%, so a careful launch still bites.'],
    ['weapon', 'w_storm', 'Stormcaller Staff', 'epic', 900, 3, 'staff', '#c9a2ff', 'Chain lightning: every 3rd hit strikes again for +50%.'],
    ['weapon', 'w_void', 'Voidpiercer', 'unique', 1500, 5, 'void', '#ffcf3f', 'Rend: +10% on every hit, +35% against bosses.'],
    ['weapon', 'w_aurora', 'Aurora Edge', 'legendary', 2500, 7, 'edge', '#5ef2b0', 'Resonance: +15% always, and a launch within 300 of your last launch hits ×1.6. Bonuses don’t affect the match.'],
    ['armor', 'a_hood', 'Street Hoodie', 'common', 0, 0, 'hood', '#b9bccf', 'No effect.'],
    ['armor', 'a_guard', 'Guardian Coat', 'rare', 400, 0, 'coat', '#4aa8ff', 'When a foe strikes back, your Limit Break needs 8% less power.'],
    ['armor', 'a_shadow', 'Shadow Cloak', 'epic', 1000, 4, 'cloak', '#b06cff', 'Counters need 15% less power, and Rush chains stay open 1 s longer.'],
    ['armor', 'a_titan', 'Titan Plate', 'unique', 1800, 6, 'plate', '#ffcf3f', 'Counters need 22% less power. Built for long nights.'],
    ['charm', 'c_none', 'No charm', 'common', 0, 0, 'none', '#b9bccf', 'An empty slot.'],
    ['charm', 'c_clover', 'Lucky Clover', 'rare', 350, 0, 'clover', '#7be07b', 'Lucky strike: 15% chance any hit deals double.'],
    ['charm', 'c_burn', 'Inferno Aura', 'epic', 600, 2, 'spark', '#ff5a2a', 'Burn aura: a rip of 10,000+ sets the foe alight, and your next 3 hits each burn for +15%.'],
    ['charm', 'c_fang', 'Blood Fang', 'epic', 800, 3, 'fang', '#ff4f7a', 'Bloodlust: each rip in a row at your goal adds +8%, up to +40%.'],
    ['charm', 'c_glass', 'Time Shard', 'unique', 1400, 5, 'glass', '#ffcf3f', 'Rush chains stay open 1.5 s longer, and counters need 5% less.'],
    ['charm', 'c_crown', 'Crown of the Afterlight', 'legendary', 3000, 8, 'crown', '#5ef2b0', '+10% on every hit, and a new personal best hits twice as hard again.'],
    ['effect', 'e_none', 'Plain', 'common', 0, 0, 'none', '#b9bccf', 'The battle’s own effects.'],
    ['effect', 'e_spark', 'Golden Sparks', 'rare', 250, 0, 'spark', '#F2C98A', 'Gold flash on every strike.'],
    ['effect', 'e_aurora', 'Aurora Shimmer', 'epic', 700, 3, 'aurora', '#5ef2b0', 'Northern-light burst on every strike.'],
    ['effect', 'e_moon', 'Blood Moon', 'unique', 1200, 5, 'moon', '#ff2a4a', 'The whole stage pulses red when your gear triggers.']
  ];
  const SLOTS = [['weapon', 'Weapon'], ['armor', 'Armor'], ['charm', 'Charm'], ['effect', 'Hit effect'], ['jacket', 'Clothing'], ['aura', 'Aura'], ['move', 'Idle move']];
  const DEF = { weapon: 'w_cord', armor: 'a_hood', charm: 'c_none', effect: 'e_none' };
  const G = id => GEAR.find(g => g[1] === id);
  const tx = t => window.LLBattle ? LLBattle.sc(t) : t; // gear text shows the same numbers the fight uses
  let slot = 'weapon';

  const LLx = () => window.LL;
  const A = () => { const c = LLx().cfg; c.armory = c.armory || { cur: 0, sets: [{ ...DEF }, { ...DEF }, { ...DEF }] }; c.armory.sets = c.armory.sets || []; while (c.armory.sets.length < 3) c.armory.sets.push({ ...DEF }); return c.armory; };
  const set = () => { const a = A(); return { ...DEF, ...a.sets[a.cur] }; };
  const econ = () => LLx().econ || { earned: 0, level: 1 };
  const owned = g => { const e = econ(); return (window.LLLoot && LLLoot.has(g[1])) || (!(g[5] && e.level < g[5]) && e.earned >= g[4]); };

  /* ---------- effects on monsters ---------- */
  const st = { burn: 0, lastId: null, mult: 1, tag: '', parts: [], hits: 0, lastSp: 0, streak: 0, best: 0 };
  function compute(shot) {
    const s = set(), w = s.weapon, c = s.charm, sp = shot.sp, goal = LLx().goalNow(), lv = (window.LLOnline && LLOnline.bossOn()) || !window.LLBattle ? 1 : LLBattle.level(), boss = (window.LLBattle && LLBattle.phase && LLBattle.phase() > 0) || (window.LLOnline && LLOnline.bossOn());
    let m = 1; const parts = [], x = (k, label) => { m *= k; parts.push([label, k]); }; let note = '';
    st.hits++;
    if (w === 'w_ember' && sp >= 10000 * lv) x(1.2, 'EMBER BURN');
    if (w === 'w_frost' && sp < 8000 * lv) x(1.35, 'FROST');
    if (w === 'w_storm' && st.hits % 3 === 0) x(1.5, 'LIGHTNING');
    if (w === 'w_void') x(boss ? 1.35 : 1.1, 'REND');
    // both matches below compare the launches themselves, never the damage after bonuses
    if (w === 'w_aurora') { x(1.15, 'AURORA EDGE'); if (st.lastSp && Math.abs(sp - st.lastSp) <= 300) x(1.6, 'RESONANCE'); }
    if (c === 'c_burn') { if (st.burn > 0) { x(1.15, 'BURNING'); st.burn--; } if (sp >= 10000 * lv) { st.burn = 3; note = 'IGNITED'; } }
    if (c === 'c_clover' && Math.random() < .15) x(2, 'LUCKY');
    st.streak = sp >= goal ? st.streak + 1 : 0;
    if (c === 'c_fang' && st.streak > 1) x(1 + Math.min(.4, .08 * (st.streak - 1)), 'BLOODLUST');
    if (c === 'c_crown') { x(1.1, 'CROWN'); if (st.best && sp > st.best) x(2, 'CROWNED'); }
    st.best = Math.max(st.best, sp); st.lastSp = sp;
    return { m, parts, note, tag: parts.map(p => p[0]).concat(note || []).join(' · ') };
  }
  function proc(r) {
    const s = set(), fx = window.LLVfx;
    try { if (s.effect === 'e_spark' && fx && fx.flash) fx.flash('mon', 'gold'); if (s.effect === 'e_aurora' && fx && fx.flash) fx.flash('mon', 'aurora'); } catch (e) {}
    if (!r.tag) return;
    const box = $('bFx'); if (box && r.note) { const d = document.createElement('div'); d.className = 'dmg crit'; d.style.left = '70%'; d.style.top = '18%'; d.style.fontSize = '20px'; d.textContent = r.note; box.appendChild(d); setTimeout(() => d.remove(), 1600); }
    if (s.effect === 'e_moon') { const f = $('bFlash'); if (f) { f.style.transition = 'none'; f.style.opacity = '.45'; requestAnimationFrame(() => { f.style.transition = 'opacity .8s'; f.style.opacity = '0'; }); } }
    LLx().beep(1500, .06);
  }
  let famBonus = null;
  // the online boss asks for one launch's boosts directly, typed launches included
  function boosts(shot) {
    if (shot.id !== st.lastId) { st.lastId = shot.id; const q = compute(shot); st.mult = q.m; st.parts = q.parts; st.tag = q.tag; }
    const b = famBonus ? famBonus() : { dmg: 1 }, parts = [[b.name || 'FAMILIAR', b.dmg || 1], ...st.parts];
    return { dmg: parts.reduce((a, p) => a * p[1], 1), parts };
  }
  function hookFam() {
    const F = window.LLFam; if (!F || F._arm) return !!F;
    const orig = F.bonus.bind(F); famBonus = orig;
    F.bonus = () => {
      const b = { ...orig() }, s = set();
      // a hit is happening: the newest real launch is the one being struck with
      const sh = LLx().shots, last = sh[sh.length - 1];
      if (last && last.id !== st.lastId && Date.now() - last.t < 4000 && !last.warm) { st.lastId = last.id; const r = compute(last); st.mult = r.m; st.parts = r.parts; st.tag = r.tag; setTimeout(() => proc(r), 480); }
      const on = last && last.id === st.lastId; b.parts = [[b.name || 'FAMILIAR', b.dmg || 1], ...(on ? st.parts : [])];
      b.dmg = (b.dmg || 1) * (on ? st.mult : 1);
      const need = { a_guard: .92, a_shadow: .85, a_titan: .78 }[s.armor] || 1;
      b.need = (b.need || 1) * need * (s.charm === 'c_glass' ? .95 : 1);
      b.chain = (b.chain || 0) + (s.armor === 'a_shadow' ? 1000 : 0) + (s.charm === 'c_glass' ? 1500 : 0);
      return b;
    };
    F._arm = true; return true;
  }
  const hk = setInterval(() => { if (hookFam()) clearInterval(hk); }, 300);

  /* ---------- screen ---------- */
  function looks(type) { // Locker items: jacket, aura, move
    const L = { jacket: [['j_ember', 'Ember', 0, 0, '#FF9D3B'], ['j_crimson', 'Crimson', 150, 0, '#FF2A1A'], ['j_gold', 'Gold', 300, 0, '#F2C98A'], ['j_ice', 'Ice', 400, 0, '#a8e4ff'], ['j_toxic', 'Toxic', 500, 0, '#c2f060'], ['j_violet', 'Violet', 650, 4, '#c9a2ff']],
      aura: [['a_none', 'No aura', 0, 0, '#b9bccf'], ['a_ember', 'Ember glow', 400, 0, '#FF9D3B'], ['a_echo', 'The Echo', 700, 3, '#FF2A1A'], ['a_gold', 'Champion gold', 1200, 6, '#F2C98A']],
      move: [['m_toprock', 'Toprock', 0, 0, '#b9bccf'], ['m_freeze', 'Freeze', 350, 0, '#8fd8ff'], ['m_flare', 'Flares', 1500, 5, '#5ef2b0']] }[type];
    const rar = p => p >= 1200 ? 'unique' : p >= 600 ? 'epic' : p > 0 ? 'rare' : 'common';
    return L.map(([id, name, price, lvl, col]) => [type, id, name, rar(price), price, lvl, type === 'jacket' ? 'hood' : type === 'aura' ? 'aurora' : 'star', col, type === 'jacket' ? 'Jacket stripes, shown on your avatar.' : type === 'aura' ? 'A glow around your avatar.' : 'How your avatar moves while idle.']);
  }
  const eqLook = () => ({ jacket: 'j_ember', aura: 'a_none', move: 'm_toprock', ...(LLx().cfg.equip || {}) });
  function cur(sl) { return ['jacket', 'aura', 'move'].includes(sl) ? eqLook()[sl] : set()[sl]; }
  function equip(sl, id) {
    const c = LLx().cfg;
    if (['jacket', 'aura', 'move'].includes(sl)) { c.equip = { ...eqLook(), stage: (c.equip && c.equip.stage) || 's_rooftop', [sl]: id }; const a = A(); a.sets[a.cur] = { ...a.sets[a.cur], [sl]: id }; }
    else { const a = A(); a.sets[a.cur] = { ...set(), [sl]: id }; }
    LLx().saveCfg(); LLx().beep(1200, .08); render();
  }
  function card(g) {
    const [, id, name, rar, price, lvl, ic, col, fx] = g, on = cur(g[0]) === id, have = owned(g);
    return `<div class="item arm rar-${rar}${on ? ' eq' : ''}${have ? '' : ' locked'}" data-id="${id}">${svg(IC[ic] || IC.star, col)}<span class="rk">${RAR[rar]}</span><b>${name}</b><span class="fx">${tx(fx)}</span><small>${have ? (on ? 'Equipped' : 'Unlocked') : lvl && econ().level < lvl ? 'Unlocks at level ' + lvl : 'Unlocks at ' + fmt(price) + ' aurora'}</small><button class="small${have && !on ? ' pri' : ''}" data-eq="${id}"${on || !have ? ' disabled' : ''}>${on ? 'Equipped' : have ? 'Equip' : '🔒'}</button></div>`;
  }
  function render() {
    if (!$('armItems') || !LLx()) return;
    const e = econ(), a = A();
    $('armCoins').textContent = fmt(e.earned || 0); $('armLv').textContent = 'Lv ' + (e.level || 1) + (e.title ? ' · ' + e.title : '');
    $('armSets').innerHTML = a.sets.map((_, i) => `<button data-set="${i}" class="${i === a.cur ? 'on' : ''}">Loadout ${'ABC'[i]}</button>`).join('');
    $('armTabs').innerHTML = SLOTS.map(([k, l]) => `<button data-slot="${k}" class="${k === slot ? 'on' : ''}">${l}</button>`).join('');
    const s = set();
    $('armSum').innerHTML = [['weapon', 'Weapon'], ['armor', 'Armor'], ['charm', 'Charm'], ['effect', 'Effect']].map(([k, l]) => { const g = G(s[k]) || G(DEF[k]); return `<div class="gl rar-${g[3]}"><b>${l}</b><span>${g[2]}</span><small class="mute">${g[3] === 'common' ? '' : tx(g[8])}</small></div>`; }).join('');
    const list = ['jacket', 'aura', 'move'].includes(slot) ? looks(slot) : GEAR.filter(g => g[0] === slot);
    $('armItems').innerHTML = list.map(card).join(''); if (window.LLLoot) LLLoot.collection($('armLoot'));
  }
  function gearLine() {
    const t = $('bGearTxt'); if (!t || !LLx()) return; const s = set();
    t.textContent = '⚔ ' + [s.weapon, s.armor, s.charm].map(id => G(id)).filter(g => g && g[3] !== 'common').map(g => g[2]).join(' · ') || '⚔ No gear effects';
    if (t.textContent === '⚔ ') t.textContent = '⚔ No gear effects';
  }
  document.addEventListener('click', ev => {
    const q = ev.target.closest('[data-eq]'); if (q && q.closest('#armItems')) { const id = q.dataset.eq, g = G(id) || ['jacket', 'aura', 'move'].flatMap(looks).find(x => x[1] === id); if (g && owned(g)) equip(g[0], id); return; }
    const sl = ev.target.closest('#armTabs [data-slot]'); if (sl) { slot = sl.dataset.slot; render(); return; }
    const se = ev.target.closest('#armSets [data-set]'); if (se) { const a = A(); a.cur = +se.dataset.set; const ls = a.sets[a.cur]; const c = LLx().cfg; c.equip = { ...eqLook(), ...['jacket', 'aura', 'move'].reduce((o, k) => (ls[k] ? { ...o, [k]: ls[k] } : o), {}) }; LLx().saveCfg(); LLx().beep(900, .06); render(); return; }
    if (ev.target.id === 'armGo') { st.hits = 0; st.burn = 0; st.streak = 0; st.lastSp = 0; st.best = LLx().shots.reduce((m, x) => Math.max(m, x.warm ? 0 : x.sp), 0); LLx().say('Gear up. ' + (G(set().weapon) || G('w_cord'))[2] + ' equipped.'); LLx().go('battle'); return; }
    if (ev.target.id === 'bGearBtn') { LLx().go('armory'); }
  });
  window.LLArmory = { missing: () => GEAR.filter(g => ['weapon', 'armor', 'charm'].includes(g[0]) && !owned(g)).map(g => ({ id: g[1], n: g[2], r: g[3] })), render, gearLine, set, boosts };
})();
