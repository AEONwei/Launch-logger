/* Launch Logger · Battle mode. Your real launch power is your attack damage.
   Art: Grei and the oni from Soulshore Tactics (Grei's own ChatGPT sprite sheets); stages from the Afterlight kit.
   Three views share one fight: 2D side-on, 2.5D (HD-2D style depth), 3D (Three.js arena with billboard sprites). */
(() => {
  const LL = window.LL; if (!LL) return;
  const $ = id => document.getElementById(id);
  const fmt = n => Math.round(n).toLocaleString('en-US');
  // Each foe is a real thing people stand against. Shown as symbols, never as the people it harms.
  const MON = [
    { id: 'oni', name: 'Cruelty', set: 'oni_', hp: 20000, turns: 4, guard: 6000, strike: 9000, reward: 40, stage: 'corner', note: 'Strikes back at launches under 6,000.', why: 'The small, everyday meanness that tells itself it’s only a joke.' },
    { id: 'oniB', name: 'The Silence', set: 'oniB_', hp: 30000, turns: 4, guard: 7500, strike: 9500, armor: 1000, reward: 60, stage: 'alley', note: 'Thick hide: every hit loses 1,000. Strikes back under 7,500.', why: 'For everyone who was hurt behind a closed door and told to keep quiet. Abuse lives on silence.' },
    { id: 'oniS', name: 'The Chain', set: 'oniS_', hp: 36000, turns: 4, guard: 8500, strike: 10000, evade: 7000, reward: 90, stage: 'skyline', note: 'Slips past launches under 7,000. Strikes back under 8,500.', why: 'Slavery, trafficking, every system that owns a person. It is older than any of us and it is still here.' },
    { id: 'oniG', name: 'Hatred', set: 'oniG_', hp: 45000, turns: 5, guard: 9000, strike: 10500, armor: 1500, reward: 130, stage: 'boulevard', note: 'Armoured: every hit loses 1,500. Strikes back under 9,000.', why: 'Contempt for people because of who they are. It spreads like poison, one shrug at a time.' },
    { id: 'echo', name: 'Old Wounds', set: 'echo_', hp: 52000, turns: 5, guard: 9500, strike: 11000, half: 9500, reward: 220, stage: 'rooftop', boss: 1, note: 'Launches under 9,500 only do half. Strikes back under 9,500.', why: 'Your own shadow, made of what happened to you. You can’t delete it. You can stop letting it lead.' }
  ];
  // FOES MATCH YOUR LEVEL: every number below was tuned for a 10,000 launch. LV shrinks or grows them to the step goal.
  // It only changes between fights. Team Boss keeps the originals, so both phones agree.
  const BASES = MON.map(m => ({ ...m })); let LV = 1;
  const rl = v => Math.round(v * LV / 50) * 50;
  const sc = (s, from = 5000) => LV === 1 ? s : String(s).replace(/\d{1,2},\d{3}/g, x => { const v = +x.replace(',', ''); return v >= from ? fmt(rl(v)) : x; });
  function syncLevel() {
    if (fight && !fight.over) return; LV = LL.cfg.fair === false ? 1 : Math.max(.4, Math.min(1.2, LL.goalNow() / 10000));
    MON.forEach((m, i) => { const b = BASES[i]; ['hp', 'guard', 'strike', 'armor', 'evade', 'half'].forEach(k => { if (b[k]) m[k] = rl(b[k]); }); m.note = sc(b.note, 0); });
  }
  // Roguelike run: relics picked between stages change the rules.
  const RELICS = [
    { id: 'heart', name: 'Iron Will', d: '+1 heart', c: '#FF2A1A' },
    { id: 'blade', name: 'Ember Edge', d: '+15% damage', c: '#FF9D3B' },
    { id: 'mom', name: 'Momentum', d: '+600 per launch, stacks', c: '#F2C98A' },
    { id: 'steady', name: 'Steady Hand', d: '×1.3 if launch is within 400 of last', c: '#8fd694' },
    { id: 'ward', name: 'Ward', d: 'Block 1 hit each stage', c: '#6fa8ff' },
    { id: 'focus', name: 'Focus', d: 'Crits 1,000 easier', c: '#c9a2ff' },
    { id: 'patience', name: 'Patience', d: '+1 launch per stage', c: '#E8E4DC' },
    { id: 'venge', name: 'Vengeance', d: '×2 after you’re hit', c: '#8E211E' },
    { id: 'echo', name: 'Afterimage', d: '+25% echo damage', c: '#ff6b5a' },
    { id: 'pierce', name: 'Pierce', d: 'Ignores armour', c: '#B9BABB' }
  ];
  // Relic icons: chunky, outlined game-item art in an item slot (MapleStory-style), drawn as crisp SVG.
  const K = '#0B0E16', ICON = {
    heart: `<path d="M8 14 2.5 8.6C.8 6.8 1.2 3.6 3.6 2.8 5.4 2.2 7 3.2 8 4.6 9 3.2 10.6 2.2 12.4 2.8 14.8 3.6 15.2 6.8 13.5 8.6Z" fill="#FF2A1A" stroke="${K}" stroke-width="1.2"/><path d="M4 4.6 5.4 4.2 4.6 6.4Z" fill="#ffd0c8"/><path d="M3.6 9.6h8.8" stroke="#B9BABB" stroke-width="1.6"/>`,
    blade: `<path d="M13.6 1.6 14.4 2.4 6.8 10.4 5.6 9.2Z" fill="#E8E4DC" stroke="${K}" stroke-width="1"/><path d="M12.6 3.2 7.4 8.6" stroke="#FF9D3B" stroke-width="1.4"/><path d="M3.6 8.6 7.4 12.4M6 11 2.2 14.6" stroke="${K}" stroke-width="2.6"/><path d="M3.6 8.6 7.4 12.4" stroke="#F2C98A" stroke-width="1.4"/><path d="M6 11 2.2 14.6" stroke="#815630" stroke-width="1.4"/><path d="M11 1.2c1 1.4 3.4 1.4 3.8 3.8-1-.4-2-.2-2.6-1.2" fill="#FF9D3B"/>`,
    mom: `<path d="M1.5 3h3l4 5-4 5h-3l4-5ZM7.5 3h3l4 5-4 5h-3l4-5Z" fill="#F2C98A" stroke="${K}" stroke-width="1.1" stroke-linejoin="round"/><path d="M2.6 4 5.6 8" stroke="#fff6d8" stroke-width=".8"/>`,
    steady: `<circle cx="8" cy="8" r="6.2" fill="#2E3A52" stroke="${K}" stroke-width="1.2"/><circle cx="8" cy="8" r="4" fill="none" stroke="#8fd694" stroke-width="1.3"/><circle cx="8" cy="8" r="1.6" fill="#8fd694" stroke="${K}" stroke-width=".6"/><path d="M8 .8v3M8 12.2v3M.8 8h3M12.2 8h3" stroke="${K}" stroke-width="1.4"/>`,
    ward: `<path d="M8 1.2 14 3.4v4.4c0 3.6-2.6 6-6 7.2-3.4-1.2-6-3.6-6-7.2V3.4Z" fill="#41516D" stroke="${K}" stroke-width="1.2"/><path d="M8 2.8 12.4 4.4v3.4c0 2.6-1.8 4.4-4.4 5.4Z" fill="#6fa8ff"/><path d="M8 4.4v7" stroke="#E8E4DC" stroke-width="1.2"/><path d="M5 7h6" stroke="#E8E4DC" stroke-width="1.2"/>`,
    focus: `<path d="M.8 8C3 4 5.4 2.8 8 2.8S13 4 15.2 8C13 12 10.6 13.2 8 13.2S3 12 .8 8Z" fill="#E8E4DC" stroke="${K}" stroke-width="1.2"/><circle cx="8" cy="8" r="3.2" fill="#c9a2ff" stroke="${K}" stroke-width="1"/><circle cx="8" cy="8" r="1.3" fill="${K}"/><rect x="8.6" y="6" width="1.2" height="1.2" fill="#fff"/>`,
    patience: `<path d="M3 1.4h10v1.8L9.2 8l3.8 4.8v1.8H3v-1.8L6.8 8 3 3.2Z" fill="#815630" stroke="${K}" stroke-width="1.1"/><path d="M4.6 3.2h6.8L8 7.4ZM5 13.2h6L8 10.2Z" fill="#F2C98A"/><path d="M8 7.4v2.8" stroke="#F2C98A" stroke-width=".9"/>`,
    venge: `<path d="M2 2 14 14M14 2 2 14" stroke="${K}" stroke-width="3.4" stroke-linecap="round"/><path d="M2 2 14 14M14 2 2 14" stroke="#B9BABB" stroke-width="1.6" stroke-linecap="round"/><circle cx="8" cy="8" r="2.6" fill="#8E211E" stroke="${K}" stroke-width="1"/><path d="M8 6.4v2.4" stroke="#FF2A1A" stroke-width="1"/>`,
    echo: `<circle cx="6" cy="6.2" r="3" fill="#ff6b5a" opacity=".45"/><path d="M3.4 14c0-3 1.2-4.6 2.6-4.6S8.6 11 8.6 14" fill="#ff6b5a" opacity=".45"/><circle cx="10" cy="6.2" r="3" fill="#E8E4DC" stroke="${K}" stroke-width="1"/><path d="M6.8 14.6c0-3.4 1.4-5 3.2-5s3.2 1.6 3.2 5Z" fill="#E8E4DC" stroke="${K}" stroke-width="1"/><rect x="9" y="5.4" width="1" height="1.2" fill="${K}"/><rect x="10.8" y="5.4" width="1" height="1.2" fill="${K}"/>`,
    pierce: `<path d="M1.6 14.4 10.6 5.4" stroke="${K}" stroke-width="2.6"/><path d="M1.6 14.4 10.6 5.4" stroke="#815630" stroke-width="1.2"/><path d="M9 4 14.8 1.2 12 7Z" fill="#B9BABB" stroke="${K}" stroke-width="1"/><path d="M3.2 10.4 5.6 12.8" stroke="#FF2A1A" stroke-width="1.6"/>`
  };
  const icon = (id, size) => `<span class="rico" style="--rc:${(RELICS.find(r => r.id === id) || {}).c || '#F2C98A'};width:${size}px;height:${size}px"><svg viewBox="0 0 16 16">${ICON[id] || ''}</svg></span>`;
  // NEW ART SLOTS. Add a file to battle/ or sprites/, then list it here and the game starts using it. Nothing else to change.
  //   foes: any of 'hurt_heavy', 'phase2', 'phase3', and 'faces' once the face images look left.   e.g. oni: ['hurt_heavy', 'phase2', 'phase3', 'faces']
  //   stages: names with all four layers, sprites/<stage>_sky|far|mid|near.png (2048x768).            e.g. ['corner']
  //   hero: true once hero_*.webp are drawn facing right, so he is no longer mirrored.
  const NEW = { foes: {}, stages: [], hero: false };
  const newArt = (m, k) => (NEW.foes[m.id] || []).includes(k);
  const POSE = { idle: 'idle', attack: 'attack', hurt: 'hurt', walk: 'walk' };
  const IMG = {};
  const load = (k, src) => new Promise(r => { const im = new Image(); im.onload = () => { IMG[k] = im; r(); }; im.onerror = r; im.src = src; });
  const files = ['hero_idle', 'hero_cast', 'hero_hurt', 'hero_walk', 'por_neutral', 'por_determined', 'por_hurt', 'por_smile'];
  MON.forEach(m => ['idle', 'attack', 'hurt', 'walk'].forEach(p => files.push(m.set + (m.id === 'echo' && p === 'attack' ? 'cast' : p))));
  MON.forEach(m => ['idle', 'attack', 'hurt'].forEach(p => files.push(m.set.replace('_', '') + '_face_' + p)));
  Promise.all(files.map(f => load(f, 'battle/' + f + '.webp')).concat(['rooftop', 'skyline', 'corner', 'alley', 'boulevard'].map(f => load('st_' + f, 'sprites/' + f + '.png')))).then(() => { ready = true; });
  MON.forEach(m => (NEW.foes[m.id] || []).filter(k => k !== 'faces').forEach(k => load(m.set + k, 'battle/' + m.set + k + '.webp')));
  NEW.stages.forEach(n => ['sky', 'far', 'mid', 'near'].forEach(l => load(`ly_${n}_${l}`, `sprites/${n}_${l}.png`)));
  let ready = false, sel = 0, fight = null, view = (LL.cfg.bview) || '25d', mode = 'hunt', run = null;
  const A = { hero: 'idle', mon: 'idle', hx: 0, mx: 0, shake: 0, flash: 0, fade: 1, sparks: [], q: [], air: 0, airV: 0, ha: 1 };
  const FX = () => window.LLVfx || null;
  // ZONE / bullet time: timed moments run on a game clock. Empty launcher = time runs quick;
  // a Bey loaded (the Battle Pass's switch) = slow motion that starts deep and speeds back up, until you rip.
  // In a timed moment it settles at Z_END; in an ordinary fight it's for show and settles at full speed.
  const Z_FAST = 1.25, Z_DEEP = .15, Z_HOLD = 500, Z_END = .6, Z_RAMP = 6000, Z_SHOW = 3500; let gT = 0, vT = 0, gLast = 0, slowAt = -1e9, wasTimed = false; A.ts = 1; A.loaded = false;
  const slowTs = (age, timed) => { const k = Math.max(0, Math.min(1, (age - Z_HOLD) / (timed ? Z_RAMP : Z_SHOW))); return Z_DEEP + ((timed ? Z_END : 1) - Z_DEEP) * k * k * (3 - 2 * k); };
  const gt = () => gT;
  const timedNow = () => !!((fight && !fight.over && (fight.brace || fight.ssj || (fight.chain && fight.chain.t))) || (rh && rh.t));
  function tick(now) { const timed = timedNow(); if (timed && !wasTimed && A.loaded) slowAt = now; wasTimed = timed;
    const target = A.loaded && (timed || (fight && !fight.over)) ? slowTs(now - slowAt, timed) : timed ? Z_FAST : 1; A.ts += (target - A.ts) * (target < A.ts || !A.loaded ? .25 : .12);
    if (gLast) { const d = Math.min(100, now - gLast) * A.ts; gT += d; vT += d; } gLast = now;
    const z = A.loaded && fight && !fight.over; $('bStage').classList.toggle('inzone', !!z); const zl = $('bZoneTag'); if (zl) zl.textContent = timed || A.ts < .97 ? `ZONE · ×${A.ts.toFixed(2)} time` : 'ZONE · ready';
    if (window.LLMusic && LLMusic.zone) LLMusic.zone(!!z); }
  function onLoad(on) {
    if (on && !A.loaded) slowAt = performance.now(); A.loaded = !!on; if (!fight || fight.over) return;
    if (on) { LL.beep(880, .08); setTimeout(() => LL.beep(520, .1), 70); setTimeout(() => LL.beep(300, .18), 140);
      if (FX()) FX().impact('hero', .6, 'aurora'); cam('hero', .5, 0);
      if (!fight.zoned) { fight.zoned = true; cut(POR('determined'), 'IN THE ZONE', 'l', '#5bf0ff'); } }
  }
  A.zoom = 0; A.rot = 0; A.zx = .5; A.zy = .5;
  // camera punch: zoom toward a fighter and tilt, then ease back
  function cam(who, z, rot) { const a = anchors && anchors[who]; if (a && isFinite(a[0])) { A.zx = a[0]; A.zy = Math.min(.9, a[1] + .18); } A.zoom = z; A.rot = rot || 0; }
  const POR = p => 'battle/por_' + p + '.webp', FACE = m => 'battle/' + m.set.replace('_', '') + '_face_attack.webp';
  const cut = (...a) => FX() && FX().cutin(...a);
  const wins = () => LL.cfg.wins || [];
  const unlocked = i => i === 0 || wins().some(w => w.m === MON[i - 1].id);
  const monImg = (m, p) => IMG[m.set + (m.id === 'echo' && p === 'attack' ? 'cast' : p)];
  const heroImg = p => IMG['hero_' + ({ idle: 'idle', attack: 'cast', hurt: 'hurt', walk: 'walk', win: 'cast' }[p] || 'idle')];

  /* ---------- fight logic ---------- */
  const has = id => run && run.relics.includes(id);
  // AIM (VATS-style): pick a body part before you rip. Each asks for a different launch.
  let aim = 'core';
  const rollT = () => rl(8500 + 500 * Math.floor(Math.random() * 6));
  const AIMS = {
    core: { n: 'Core', d: () => 'Full damage. No conditions.' },
    head: { n: 'Head', d: () => `Precision: land within 500 of ${fmt(fight ? fight.aimT : 10000)} for ×2 damage through armour. Miss the band and it only grazes (×0.6).` },
    arms: { n: 'Arms', d: () => sc('Disarm: 9,000+ weakens its next strike by ') + fmt(rl(1500)) + sc(', easier to block. Under 9,000 does ×0.8.') },
    legs: { n: 'Legs', d: () => sc('Cripple: ×0.8 damage, but at 7,000+ it can’t strike back this turn.') }
  };
  function aimUI() { document.querySelectorAll('#bAim [data-a]').forEach(b => b.classList.toggle('on', b.dataset.a === aim));
    $('bAimT').textContent = fight && !fight.over ? fmt(fight.aimT) : ''; $('bAimHelp').textContent = AIMS[aim].d(); }
  function foe() { const m = MON[fight ? fight.mi : sel]; if (!run) return m; const k = 1 + .12 * (run.stage - 1); return { ...m, hp: Math.round(m.hp * k / 100) * 100, turns: m.turns + (has('patience') ? 1 : 0) }; }
  /* ---------- COMBOS: every rip is a button (S soft · M medium · H hard); three in the right order fire a skill ---------- */
  const cls = sp => sp >= rl(9500) ? 'H' : sp >= rl(7000) ? 'M' : 'S';
  const COMBOS = [
    { seq: 'SMH', name: 'Crescendo', d: 'Third hit ×2', c: '#3fd1a8' },
    { seq: 'HSH', name: 'Feint Strike', d: 'Third hit ×1.6, ignores armour and dodges', c: '#7a5cff' },
    { seq: 'HHH', name: 'Storm Barrage', d: 'Third hit ×1.8, and it can’t strike back', c: '#ffb800' },
    { seq: 'SSH', name: 'Coiled Spring', d: 'Third hit ×1.4, and you heal a heart', c: '#ff6fd8' },
    { seq: 'MMM', name: 'Steady Flow', d: 'Limit gauge +60', c: '#5bf0ff' }];
  function comboUI() {
    const el = $('bCombo'); if (!el) return; const seq = (fight && !fight.g && fight.seq) || '';
    el.hidden = mode === 'gauntlet';
    const cur = seq.length % 3 ? seq.slice(-(seq.length % 3)) : seq.slice(-3), shown = cur.split('').concat(['', '', '']).slice(0, 3);
    el.querySelector('.slots').innerHTML = shown.map(k => `<i class="k${k || '0'}">${k || '·'}</i>`).join('');
    el.querySelector('.moves').dataset.key = `S soft under ${fmt(rl(7000))} · M medium up to ${fmt(rl(9500))} · H hard above that`;
    el.querySelector('.moves').innerHTML = COMBOS.map(c => { const part = seq ? (c.seq.startsWith(seq.slice(-(seq.length % 3 || 3))) && seq.length % 3 ? ' hot' : '') : '';
      return `<div class="mv${part}" style="--c:${c.c}"><span>${c.seq.split('').map(k => `<i class="k${k}">${k}</i>`).join('')}</span><b>${c.name}</b><small>${c.d}</small></div>`; }).join('');
  }
  /* ---------- GAUNTLET: a ladder of foes, each holding a number. Accuracy, not power. ---------- */
  // each rung is a 1,000-wide range that can start anywhere from 4,500 to 11,000 (e.g. 6,230–7,230),
  // in no fixed order, and never too close to the one before, so you keep re-aiming
  const TOL = 500, N_RUNGS = 7;
  const makeRungs = () => { const out = []; while (out.length < N_RUNGS) { const lo = Math.round((4500 + Math.random() * 6500) / 10) * 10; if (!out.length || Math.abs(lo + TOL - out[out.length - 1]) >= 800) out.push(lo + TOL); } return out; };
  const kk = v => String(+(v / 1000).toFixed(2)), band = c => `${kk(c - TOL)}–${kk(c + TOL)}k`;
  let RUNGS = makeRungs();
  let gaunt = null;
  function gStart() {
    if (!gaunt) { gaunt = { rung: 0, hearts: 3, score: 0, streak: 0, errs: [], tmr: 0 }; RUNGS = makeRungs(); }
    clearTimeout(gaunt.tmr); sel = gaunt.rung % MON.length; const m = MON[sel], t = RUNGS[gaunt.rung];
    fight = { mi: sel, hp: 1, max: 1, turns: 1, turn: 0, hearts: gaunt.hearts, over: false, result: null, log: [], limit: 0, g: true, target: t, aimT: 0, disarm: 0, ascended: true };
    Object.assign(A, { hero: 'idle', mon: 'idle', hx: 0, mx: 0, fade: 1, q: [] });
    msg(`Rung ${gaunt.rung + 1} of ${RUNGS.length}. ${m.name} holds the range ${fmt(t - TOL)} to ${fmt(t + TOL)}. Land inside it to break through. Dead centre, ${fmt(t)}, scores most.`);
    LL.say(`Rung ${gaunt.rung + 1}. ${fmt(t - TOL)} to ${fmt(t + TOL)}`); cut(FACE(m), band(t), 'r', '#3fd1a8'); portrait('determined'); $('bStart').textContent = 'Restart'; hud();
  }
  function gauntHit(sp) {
    const t = fight.target, err = Math.round(sp - t), ae = Math.abs(err), m = MON[fight.mi], now = performance.now(), sgn = err >= 0 ? '+' : '−';
    if (ae <= TOL) {
      const grade = ae <= 100 ? 'PERFECT' : ae <= 250 ? 'GREAT' : 'GOOD', pts = Math.round(100 - ae / 5) + gaunt.streak * 10;
      gaunt.score += pts; gaunt.streak++; gaunt.errs.push(ae); fight.over = true; fight.result = 'win'; gaunt.rung++;
      A.q = [[now, () => { A.ha = 0; FX() && FX().teleport('hero'); setTimeout(() => { A.hx = 1; A.ha = 1; A.hero = 'attack'; FX() && FX().appear('hero'); }, 150); }],
        [now + 330, () => { A.mon = 'hurt'; A.shake = grade === 'PERFECT' ? 1.3 : .8; pop(grade, `${sgn}${fmt(ae)}`, 'mon'); if (FX()) { FX().impact('mon', grade === 'PERFECT' ? 1.6 : 1.1, 'aurora'); if (grade === 'PERFECT') FX().flash('mon', 'aurora'); }
          if (grade === 'PERFECT') cut(POR('smile'), 'PERFECT', 'l', '#3fd1a8'); cam('mon', grade === 'PERFECT' ? 1.2 : .7, grade === 'PERFECT' ? 6 : 0); LL.beep(grade === 'PERFECT' ? 1700 : 1300, .2); hud(); }],
        [now + 1000, () => { A.hx = 0; A.hero = 'idle'; }]];
      LL.say(`${grade.toLowerCase()}. ${fmt(ae)} off`);
      if (gaunt.rung >= RUNGS.length) { setTimeout(() => gFinish(true), 1400); msg(`${grade}. ${fmt(sp)}, ${sgn}${fmt(ae)}. +${pts}. The ladder is yours.`); }
      else { msg(`${grade}. ${fmt(sp)}, ${sgn}${fmt(ae)} from ${fmt(t)}. +${pts}${gaunt.streak > 1 ? ` (streak ${gaunt.streak})` : ''}. Next: ${fmt(RUNGS[gaunt.rung] - TOL)} to ${fmt(RUNGS[gaunt.rung] + TOL)}.`); gaunt.tmr = setTimeout(gStart, 1800); }
    } else {
      gaunt.hearts--; fight.hearts = gaunt.hearts; gaunt.streak = 0; gaunt.errs.push(ae);
      A.q = [[now, () => { A.mon = 'attack'; A.mx = 1; }], [now + 300, () => { A.hero = 'hurt'; A.flash = .8; A.shake = .6; portrait('hurt'); FX() && FX().hurt(); cam('hero', .6, -5); pop('−1 ♥', err > 0 ? 'TOO HIGH' : 'TOO LOW', 'hero'); LL.beep(180, .25); hud(); }],
        [now + 1000, () => { A.mon = 'idle'; A.mx = 0; A.hero = 'idle'; portrait(gaunt && gaunt.hearts < 2 ? 'hurt' : 'determined'); }]];
      LL.say(`${fmt(ae)} too ${err > 0 ? 'high' : 'low'}`);
      if (gaunt.hearts <= 0) { msg(`${fmt(sp)}: ${fmt(ae)} too ${err > 0 ? 'high' : 'low'}.`); setTimeout(() => gFinish(false), 1200); }
      else msg(`${fmt(sp)}: ${fmt(ae)} too ${err > 0 ? 'high' : 'low'}. ${err > 0 ? 'Ease off a little' : 'A touch more'}: ${fmt(t - TOL)} to ${fmt(t + TOL)}. ${gaunt.hearts} heart${gaunt.hearts === 1 ? '' : 's'} left.`);
    }
  }
  function gFinish(won) {
    if (!gaunt) return; const G = gaunt, avg = G.errs.length ? Math.round(G.errs.reduce((a, b) => a + b, 0) / G.errs.length) : 0;
    const best = Math.max(LL.cfg.bestGauntlet || 0, G.score), isBest = G.score > (LL.cfg.bestGauntlet || 0); LL.cfg.bestGauntlet = best;
    const coins = Math.round(G.score / 15); LL.cfg.wins = [...wins(), { m: 'gauntlet', t: Date.now(), coins, launches: G.errs.length, run: false, score: G.score, rungs: G.rung }]; LL.saveCfg(); LL.refreshGame(true);
    fight.over = true; fight.result = won ? 'win' : 'lose'; A.hero = won ? 'win' : 'hurt'; portrait(won ? 'smile' : 'hurt');
    cut(POR(won ? 'smile' : 'hurt'), won ? 'LADDER CLEARED' : `RUNG ${G.rung + 1}`, 'l', won ? '#ffe066' : '#8E211E');
    msg(`${won ? 'Every rung cleared.' : `The gauntlet ends on rung ${G.rung + 1}.`} ${G.score} points, average ${fmt(avg)} off target${isBest ? ', a new best' : `. Best: ${best}`}. +${coins} aurora.`);
    LL.say(`${G.score} points. Average ${fmt(avg)} off.`); gaunt = null; $('bStart').textContent = 'New gauntlet'; hud();
  }
  function gHud() {
    const G = gaunt, t = fight && fight.g ? fight.target : RUNGS[0];
    $('bHp').style.width = '100%'; { const tr = $('bHpTrail'); if (tr) tr.style.width = '100%'; }
    $('bHpTxt').textContent = `Range ${band(t)}`;
    $('bTurns').textContent = G ? `Rung ${Math.min(G.rung + 1, RUNGS.length)} of ${RUNGS.length} · ${G.score} pts${G.streak > 1 ? ' · streak ' + G.streak : ''}` : `Best: ${LL.cfg.bestGauntlet || 0} pts`;
    $('bRelics').innerHTML = '<span class="ladder">' + RUNGS.map((r, i) => `<i class="${G && i < G.rung ? 'done' : G && i === G.rung ? 'cur' : ''}">${band(r)}</i>`).join('') + '</span>';
    ['bLimit', 'bAscend'].forEach(id => $(id).hidden = true);
  }
  /* ---------- RUSH: rip nonstop. No turns, no counters. Chains, fever, endless foes. ---------- */
  const CHAIN_MS = 15000, FEVER_MS = 12000; let rush = null;
  function rStart() {
    if (!rush) { bzReset(); } if (!rush) rush = { wave: 0, chain: 0, last: 0, total: 0, felled: 0, best: 0, rips: 0, fever: 0, t0: performance.now(), dmg: [0, 0, 0] };
    sel = rush.wave % MON.length; const base = MON[sel], k = 1 + .15 * Math.floor(rush.wave / MON.length);
    fight = { mi: sel, hp: Math.round(base.hp * k), max: Math.round(base.hp * k), turns: 999, turn: 0, hearts: 3, over: false, result: null, log: [], limit: 0, rush: true, aimT: 0, disarm: 0, ascended: true };
    Object.assign(A, { hero: 'idle', mon: 'idle', hx: 0, mx: 1.2, fade: 1, q: [] }); A.q = [[performance.now() + 30, () => { A.mx = 0; }]];
    msg(rush.wave ? `${base.name} steps in. Keep ripping.` : 'RUSH. Rip nonstop. Every rip hits. Keep the chain alive (rip again within 15 seconds) and every 5 in a row sets off a Fever.');
    if (!rush.wave) { LL.say('Rush. Rip nonstop'); cut(POR('determined'), 'RUSH', 'l', '#ff4fd8'); } $('bStart').textContent = 'End rush'; hud();
  }
  /* ---------- BERSERK: three rips in a row, each higher than the last, and Grei goes berserk.
     Every further climb raises the multiplier; the first rip that isn't higher ends it. ---------- */
  let bz = { climb: 0, last: 0, lv: 0 };
  const bzReset = () => { if (bz.lv) bzOff(true); bz = { climb: 0, last: 0, lv: 0 }; };
  const bzMult = lv => lv ? Math.min(3, 1.5 + .25 * (lv - 1)) : 1;
  function bzOff(quiet) { const st = $('bStage'); if (st) st.classList.remove('berserk'); FX() && FX().aura(false); if (window.LLMusic && LLMusic.zone) {} if (!quiet) { pop('BERSERK FADES', '', 'hero'); LL.say('Berserk fades'); } }
  function berserk(sp) {
    const was = bz.lv; if (bz.last && sp > bz.last) bz.climb++; else bz.climb = 0; bz.last = sp;
    bz.lv = bz.climb >= 2 ? bz.climb - 1 : 0;
    if (bz.lv && !was) { const st = $('bStage'); if (st) st.classList.add('berserk'); cut(POR('determined'), 'BERSERK', 'l', '#ff2a4a'); if (FX()) { FX().aura(true, 'cursed'); FX().flash('hero', 'cursed'); FX().impact('hero', 1.5, 'cursed'); } A.shake = 1.4;
      LL.say('Berserk'); [220, 180, 140].forEach((f, i) => setTimeout(() => LL.beep(f, .18), i * 90)); }
    else if (bz.lv > was) { LL.beep(300 + bz.lv * 80, .1); }
    else if (was && !bz.lv) bzOff(false);
    return { mult: bzMult(bz.lv), tag: bz.lv ? `BERSERK ${bz.lv} · ×${bzMult(bz.lv).toFixed(2).replace(/0$/, '')}` : '' };
  }
  function rushHit(sp, pl = 1) {
    if (!rush || !fight || !fight.rush) rStart(); const R = rush, now = performance.now(), m = MON[fight.mi];
    const FB = window.LLFam ? LLFam.bonus() : { dmg: 1, chain: 0 }, CW = CHAIN_MS + FB.chain;
    if (R.last && now - R.last > CW) R.chain = 0;
    const L = ledger(sp); R.chain++; R.last = now; R.rips++; R.best = Math.max(R.best, R.chain);
    const fever = R.fever > now; let mult = Math.min(3, 1 + .1 * (R.chain - 1)) * (fever ? 2 : 1), tag = R.chain > 1 ? `${R.chain} HIT · ×${mult.toFixed(1)}` : '';
    if (sp >= rl(10000)) { mult *= 1.25; tag = 'BIG · ' + tag; }
    { const bk = berserk(sp); if (bk.mult > 1) { mult *= bk.mult; tag = bk.tag + (tag ? ' · ' + tag : ''); } }
    let v = sp; const ck = Math.min(3, 1 + .1 * (R.chain - 1)); v *= ck; L.mark(v, R.chain + ' CHAIN'); if (fever) { v *= 2; L.mark(v, 'FEVER'); } if (sp >= rl(10000)) { v *= 1.25; L.mark(v, 'BIG RIP'); } if (bz.lv) { v *= bzMult(bz.lv); L.mark(v, 'BERSERK ' + bz.lv); } v = gearSteps(v, FB, L.mark);
    const dmg = Math.round(v); track(sp, dmg, pl); R.total += dmg; R.dmg[pl] += dmg; fight.hp = Math.max(0, fight.hp - dmg); if (pl === 2) tag = 'P2 · ' + tag;
    const pal = fever ? 'gold' : R.chain >= 3 ? 'aurora' : 'energy', big = sp >= rl(10000) || fever;
    A.q = [[now, () => { A.ha = 0; FX() && FX().teleport('hero'); setTimeout(() => { A.hx = 1; A.ha = 1; A.hero = 'attack'; FX() && FX().appear('hero'); }, 120); }],
      [now + 260, () => { if (big) hitStop(90); A.mon = 'hurt'; A.mx = -0.5; A.shake = .7 + Math.min(1, mult / 3); stack(sp, L.parts, dmg, pl === 2 ? 'P2' : ''); if (FX()) { FX().impact('mon', Math.min(1.8, .8 + mult * .3), pal); if (big) FX().flash('mon', fever ? 'gold' : 'cursed'); }
        cam('mon', .5 + Math.min(1, mult * .25), R.chain % 2 ? 5 : -5); LL.beep(800 + Math.min(1200, R.chain * 80), .1); hud(); }],
      [now + 700, () => { A.mon = 'idle'; A.mx = 0; A.hx = 0; A.hero = 'idle'; if (fight.hp <= 0) rushFell(); }]];
    if (R.chain % 5 === 0) { R.fever = now + FEVER_MS; FX() && FX().ascend(true); cut(POR('determined'), 'FEVER ×2', 'l', '#ffb800'); LL.say('Fever'); [700, 900, 1100, 1400].forEach((f, i) => setTimeout(() => LL.beep(f, .12), i * 80)); }
    else LL.say(R.chain > 1 ? `${R.chain} chain` : fmt(dmg));
  }
  function rushFell() { const R = rush, m = MON[fight.mi]; R.felled++; R.wave++; burst(50); cut(FACE(m), 'FELLED', 'r', '#3fd1a8'); LL.beep(1500, .2); A.fade = 1; setTimeout(() => { if (rush) rStart(); }, 650); }
  function rFinish() {
    const R = rush; if (!R) return; rush = null; FX() && FX().ascend(false);
    const coins = Math.round(R.total / 3000), best = Math.max(LL.cfg.bestRush || 0, R.total), isBest = R.total > (LL.cfg.bestRush || 0); LL.cfg.bestRush = best;
    LL.cfg.wins = [...wins(), { m: 'rush', t: Date.now(), coins, launches: R.rips, run: false, score: R.total }]; LL.saveCfg(); LL.refreshGame(true);
    if (fight) { fight.over = true; fight.result = 'win'; } A.hero = 'win'; portrait('smile'); cut(POR('smile'), 'RUSH COMPLETE', 'l', '#ffe066');
    msg(`Rush over. ${R.rips} rips, ${fmt(R.total)} damage${R.dmg[2] ? ` (you ${fmt(R.dmg[1])}, ${LLP2.name()} ${fmt(R.dmg[2])})` : ''}, ${R.felled} foe${R.felled === 1 ? '' : 's'} felled, best chain ${R.best}${isBest ? '. A new best' : `. Best: ${fmt(best)}`}. +${coins} aurora.`);
    LL.say(`Rush over. ${fmt(R.total)} damage`); $('bStart').textContent = 'Rush again'; hud();
  }
  function rHud() {
    const R = rush, now = performance.now(); if (!R) { $('bTurns').textContent = `Best rush: ${fmt(LL.cfg.bestRush || 0)}`; return; }
    const CW = CHAIN_MS + (window.LLFam ? LLFam.bonus().chain : 0), left = R.last ? Math.max(0, CW - (now - R.last)) : CW, fever = R.fever > now;
    const two = window.LLP2 && LLP2.connected();
    $('bTurns').textContent = `${two ? `P1 ${fmt(R.dmg[1])} · P2 ${fmt(R.dmg[2])} · ` : ''}Wave ${R.wave + 1} · ${R.chain ? R.chain + ' chain' : 'no chain'}${R.chain && left ? ' · ' + Math.ceil(left / 1000) + 's' : ''}${fever ? ' · FEVER ' + Math.ceil((R.fever - now) / 1000) + 's' : ''}`;
    const rc = $('bRushC'); if (rc) { rc.hidden = !R.chain; rc.className = 'rushc' + (fever ? ' fever' : ''); rc.innerHTML = `<b>${R.chain}</b><span>CHAIN · ×${(Math.min(3, 1 + .1 * (R.chain - 1)) * (fever ? 2 : 1)).toFixed(1)}</span><i style="width:${left / CW * 100}%"></i>`; }
    $('bLim').parentNode.style.visibility = 'hidden';
  }
  /* ---------- ONE SHOT: one hit, one shot, one kill. A duel decided by a single rip. ---------- */
  let os = null;
  function osStart() {
    if (window.LLP2 && LLP2.connected()) return vsStart();
    if (!os) os = { streak: 0, best: LL.cfg.bestShot || 0 };
    sel = os.streak % MON.length; const m = MON[sel];
    os.spirit = Math.round(((m.strike || 10000) - rl(1500) + os.streak * rl(350) + (Math.random() - .5) * rl(800)) / 10) * 10; os.done = false;
    fight = { mi: sel, hp: 1, max: 1, turns: 1, turn: 0, hearts: 1, over: false, result: null, log: [], limit: 0, os: true, aimT: 0, disarm: 0, ascended: true };
    Object.assign(A, { hero: 'idle', mon: 'idle', hx: 0, mx: 0, fade: 1, q: [] });
    const lo = Math.floor((os.spirit - 600) / 500) * 500, hi = lo + 1500;
    msg(`${m.name} faces you. One rip decides it. Its spirit is somewhere between ${fmt(lo)} and ${fmt(hi)}. Load, breathe, be still. Then put everything into one.`);
    LL.say(os.streak ? 'Next duel' : 'One shot. One kill'); cut(FACE(m), 'ONE SHOT', 'r', '#e8e8f0'); cam('mon', .4, 0);
    $('bStart').textContent = 'Restart'; hud();
  }
  // VERSUS: with two Battle Passes connected, One Shot becomes a duel between the players
  function vsStart() { os = os || { streak: 0, best: 0 }; os.vs = { 1: null, 2: null }; os.score = os.score || { 1: 0, 2: 0 }; os.done = false;
    fight = { mi: sel, hp: 1, max: 1, turns: 1, turn: 0, hearts: 1, over: false, result: null, log: [], limit: 0, os: true, aimT: 0, disarm: 0, ascended: true };
    Object.assign(A, { hero: 'idle', mon: 'idle', hx: 0, mx: 0, fade: 1, q: [] });
    msg(`VERSUS. You against ${LLP2.name()}. One rip each, highest wins the round. Score ${os.score[1]}–${os.score[2]}.`); cut(POR('determined'), 'VERSUS', 'l', '#ff4fd8'); LL.say('Versus. One rip each'); hud(); }
  function vsHit(sp, pl) {
    if (!os || !os.vs) vsStart(); if (os.vs[pl] != null) return; os.vs[pl] = sp;
    const who = pl === 1 ? (LL.cfg.name || 'Grei') : LLP2.name(); pop('✓', who.toUpperCase() + ' LOCKED IN', pl === 1 ? 'hero' : 'mon'); LL.beep(pl === 1 ? 700 : 900, .1);
    msg(`${who} has ripped. ${os.vs[1] != null && os.vs[2] != null ? '' : 'Waiting for ' + (pl === 1 ? LLP2.name() : (LL.cfg.name || 'Grei')) + '…'}`);
    if (os.vs[1] == null || os.vs[2] == null) return;
    const a = os.vs[1], b = os.vs[2], now = performance.now(), w = Math.abs(a - b) < 150 ? 0 : a > b ? 1 : 2;
    A.q = [[now, () => { FX() && FX().slash(); A.flash = 1; cut(POR('determined'), fmt(a), 'l', '#ffffff'); }],
      [now + 900, () => cut(POR('determined'), fmt(b), 'r', '#ff4fd8')],
      [now + 1800, () => { if (w) os.score[w]++; const name = w === 1 ? (LL.cfg.name || 'Grei') : w === 2 ? LLP2.name() : '';
        if (FX()) { FX().flash(w === 1 ? 'hero' : 'mon', 'aurora'); FX().impact(w === 1 ? 'mon' : 'hero', 1.6, 'gold'); }
        cut(POR(w ? 'smile' : 'determined'), w ? name.toUpperCase() + ' WINS' : 'CLASH', 'l', '#ffe066');
        msg(`${fmt(a)} against ${fmt(b)}. ${w ? name + ' takes the round' : 'Too close to call, a clash'}. Score ${os.score[1]}–${os.score[2]}. Next round when you’re both ready.`);
        LL.say(w ? name + ' wins' : 'Clash'); setTimeout(() => { if (os && os.vs) { os.vs = { 1: null, 2: null }; hud(); } }, 2500); hud(); }]];
  }
  function osHit(sp) {
    if (window.LLP2 && LLP2.connected()) return vsHit(sp, 1);
    if (!os || !fight || !fight.os || fight.over) osStart(); if (os.done) return; os.done = true; fight.over = true;
    const m = MON[fight.mi], diff = sp - os.spirit, now = performance.now(), res = Math.abs(diff) < 150 ? 'draw' : diff > 0 ? 'win' : 'lose';
    A.q = [[now, () => { A.ha = 0; FX() && FX().teleport('hero'); A.flash = 1; LL.beep(1900, .05); }],
      [now + 250, () => { A.ha = 1; A.hx = 1; A.hero = 'attack'; cut(POR('determined'), fmt(sp), 'l', '#ffffff'); FX() && FX().slash(); LL.beep(300, .4); }],
      [now + 1150, () => { cut(FACE(m), fmt(os.spirit), 'r', '#ff2a1a'); A.mon = 'attack'; A.mx = .6; }],
      [now + 2100, () => {
        if (res === 'win') { os.streak++; os.best = Math.max(os.best, os.streak);
          if (FX()) { FX().flash('mon', 'aurora'); FX().slam(); FX().impact('mon', 1.8, 'gold'); } A.mon = 'hurt'; A.shake = 1.8; cam('mon', 1.6, 9); A.fade = .99; fight.result = 'win';
          cut(POR('smile'), 'ONE KILL', 'l', '#ffe066'); [600, 800, 1000, 1300, 1700].forEach((f, i) => setTimeout(() => LL.beep(f, .14), i * 90));
          msg(`ONE KILL. ${fmt(sp)} against its ${fmt(os.spirit)}, by ${fmt(diff)}. ${m.name} falls in a single strike. Streak ${os.streak}. Reload when you’re ready, the next one is stronger.`); LL.say('One kill'); setTimeout(() => { if (os) osStart(); }, 3500); }
        else if (res === 'draw') { A.shake = 1; FX() && FX().impact('mon', 1.2, 'energy'); cut(POR('determined'), 'CLASH', 'l', '#9a7cff');
          msg(`Steel on steel. ${fmt(sp)} against ${fmt(os.spirit)}, a draw. Face it again.`); LL.say('Draw. Again'); setTimeout(() => { if (os) { os.done = false; fight.over = false; A.hx = 0; A.hero = 'idle'; A.mon = 'idle'; A.mx = 0; } }, 1800); }
        else { A.hero = 'hurt'; A.flash = 1; FX() && FX().hurt(); cam('hero', 1, -8); fight.result = 'lose'; cut(POR('hurt'), 'CUT DOWN', 'l', '#8E211E');
          const st = os.streak, best = Math.max(LL.cfg.bestShot || 0, st), coins = st * 15; LL.cfg.bestShot = best;
          if (st) { LL.cfg.wins = [...wins(), { m: 'oneshot', t: Date.now(), coins, launches: st + 1, run: false, score: st }]; LL.refreshGame(true); } LL.saveCfg();
          msg(`Cut down. ${fmt(sp)} against its ${fmt(os.spirit)}, short by ${fmt(-diff)}. Your streak ends at ${st}${st > (best - (st === best ? 0 : 1)) && st === best && st ? ', a new best' : `. Best: ${best}`}.${coins ? ` +${coins} aurora.` : ''}`);
          LL.say('Cut down. Streak ' + st); os = null; $('bStart').textContent = 'Duel again'; }
        hud(); }],
      [now + 3000, () => { if (res !== 'win') { A.mon = 'idle'; A.mx = 0; } A.hx = 0; if (res === 'win') A.hero = 'win'; }]];
  }
  /* ---------- RHYTHM: the foe beats out a pattern (soft · medium · hard); rip it back on the beat ---------- */
  const RH_BEAT = 9000, RH_WIN = 1500, TONE = { S: 440, M: 660, H: 990 }, TNAME = { S: 'soft', M: 'medium', H: 'hard' };
  let rh = null;
  function rhStart() { if (!rh) rh = { round: 0, score: 0, misses: 0, best: LL.cfg.bestRhythm || 0 }; sel = rh.round % MON.length;
    fight = { mi: sel, hp: 1, max: 1, turns: 1, turn: 0, hearts: 3, over: false, result: null, log: [], limit: 0, rh: true, aimT: 0, disarm: 0, ascended: true };
    Object.assign(A, { hero: 'idle', mon: 'idle', hx: 0, mx: 0, fade: 1, q: [] }); rhRound(); }
  function rhRound() {
    const n = Math.min(5, 2 + rh.round); rh.pat = Array.from({ length: n }, () => 'SMH'[Math.random() * 3 | 0]); rh.i = 0; rh.t = null; rh.res = [];
    const m = MON[fight.mi]; msg(`Round ${rh.round + 1}. ${m.name} beats out ${n}: ${rh.pat.map(k => TNAME[k]).join(', ')}. Rip it back, each on its beat.`);
    cut(FACE(m), rh.pat.join(' · '), 'r', '#9a7cff');
    rh.pat.forEach((k, j) => setTimeout(() => { if (!rh) return; LL.beep(TONE[k], .22); A.mon = 'attack'; A.shake = .3; rhBox(j, true); setTimeout(() => { A.mon = 'idle'; }, 250); }, 900 + j * 700));
    setTimeout(() => { if (rh) { LL.say('Your turn'); rhBeat(); } }, 900 + rh.pat.length * 700 + 600); rhBox(-1); hud(); }
  function rhBox(hi, demo) { boxShow(`RHYTHM · ROUND ${rh.round + 1}`, '', 'lim'); $('bBraceTxt').innerHTML = rh.pat.map((k, j) => `<i class="rhk k${k}${j === hi ? ' hi' : ''}${rh.res[j] ? ' ' + rh.res[j] : ''}">${k}</i>`).join('') + (demo ? '' : `<br><small>${rh.t ? 'Rip ' + TNAME[rh.pat[rh.i]].toUpperCase() + ' on “NOW”' : 'Listen…'}${sc(' · S under 7,000 · M 7,000–9,499 · H 9,500+')}</small>`); }
  function rhBeat() { const now = gt(); rh.t = { start: now, strike: now + RH_BEAT, until: now + RH_BEAT + RH_WIN, said: {} }; rhBox(rh.i); }
  function rhHit(sp) {
    if (!rh) rhStart(); if (!rh.t) { msg('Wait for your turn, then rip on the beat.'); return; }
    const want = rh.pat[rh.i], got = cls(sp), onBeat = Math.abs(gt() - rh.t.strike) <= RH_WIN; rh.t = null;
    let r, pts; if (got === want && onBeat) { r = 'perfect'; pts = 100; } else if (got === want) { r = 'good'; pts = 50; } else { r = 'miss'; pts = 0; rh.misses++; }
    rh.score += pts; rh.res[rh.i] = r; const now = performance.now();
    A.q = [[now, () => { A.ha = 0; FX() && FX().teleport('hero'); setTimeout(() => { A.ha = 1; A.hx = 1; A.hero = 'attack'; }, 120); }],
      [now + 260, () => { A.mon = r === 'miss' ? 'idle' : 'hurt'; A.shake = r === 'perfect' ? 1.1 : .5; pop(r === 'miss' ? (onBeat ? 'WRONG POWER' : 'MISS') : r.toUpperCase(), `${TNAME[got]} ${fmt(sp)}${r === 'miss' ? ' · wanted ' + TNAME[want] : ''}`, 'mon');
        if (FX() && r !== 'miss') { FX().impact('mon', r === 'perfect' ? 1.3 : .8, 'aurora'); if (r === 'perfect') FX().flash('mon', 'aurora'); } if (r === 'miss') { FX() && FX().hurt(); A.hero = 'hurt'; }
        LL.beep(r === 'miss' ? 180 : TONE[want] * (r === 'perfect' ? 2 : 1), .15); hud(); }],
      [now + 800, () => { A.mon = 'idle'; A.hx = 0; A.hero = 'idle'; rhNext(); }]];
    LL.say(r === 'miss' ? 'miss' : r);
  }
  function rhNext() {
    if (!rh) return; rh.i++; fight.hearts = Math.max(0, 3 - rh.misses); hud();
    if (rh.misses >= 3) return rhEnd();
    if (rh.i >= rh.pat.length) { const clean = rh.res.every(x => x === 'perfect'); rh.score += clean ? 150 : 0; rh.round++;
      cut(POR(clean ? 'smile' : 'determined'), clean ? 'FULL COMBO' : 'ROUND CLEAR', 'l', clean ? '#ffe066' : '#3fd1a8'); if (FX()) FX().impact('mon', 1.4, clean ? 'gold' : 'aurora');
      msg(`${clean ? 'Full combo, +150. ' : ''}Round cleared. Score ${rh.score}. The next pattern is longer.`); setTimeout(() => { if (rh) rhRound(); }, 2400); return; }
    rhBeat();
  }
  function rhEnd() { const R = rh; rh = null; $('bBrace').hidden = true; const best = Math.max(LL.cfg.bestRhythm || 0, R.score), coins = Math.round(R.score / 40); LL.cfg.bestRhythm = best;
    LL.cfg.wins = [...wins(), { m: 'rhythm', t: Date.now(), coins, launches: 0, run: false, score: R.score }]; LL.saveCfg(); LL.refreshGame(true);
    if (fight) { fight.over = true; fight.result = 'lose'; } cut(POR('hurt'), 'OFF BEAT', 'l', '#8E211E');
    msg(`Three misses. ${R.round} round${R.round === 1 ? '' : 's'} cleared, ${R.score} points${R.score >= best && R.score ? ', a new best' : `. Best: ${best}`}. +${coins} aurora.`); LL.say('Rhythm over. ' + R.score + ' points'); $('bStart').textContent = 'Play again'; hud(); }
  function start() {
    if (!run || run.stage === 1) syncLevel();
    if (window.LLLoot) LLLoot.clear($('bLoot'));
    bzReset();
    if (mode === 'rhythm') { rh = null; return rhStart(); }
    if (mode === 'oneshot') return osStart();
    if (mode === 'rush') return rStart();
    if (mode === 'gauntlet') return gStart();
    if (mode === 'run' && !run) { run = { stage: 1, relics: [], hearts: 3, coins: 0, last: 0, mom: 0, venge: false, limit: 0 }; }
    if (mode === 'run') sel = (run.stage - 1) % MON.length;
    else if (!unlocked(sel)) return;
    const m = foe(); monFx = '';
    if (mode === 'boss') { const hp = Math.round(m.hp * 2.5 / 100) * 100;
      fight = { mi: sel, hp, max: hp, turns: m.turns + 1, turn: 0, hearts: 3, over: false, result: null, log: [], warded: false, limit: 0, aimT: rollT(), disarm: 0, boss: true, phase: 1 };
      Object.assign(A, { hero: 'idle', mon: 'idle', hx: 0, mx: 0, fade: 1, q: [] }); A.loaded = !!(LL.attached); if (window.LLMusic && LLMusic.boss) LLMusic.boss(1);
      msg(`Boss: ${m.name}, ${fmt(hp)} HP. ${m.note} At half health it transforms and the rules change. At 20% it makes a last stand.`); LL.say('Boss battle. ' + m.name);
      hud(); portrait('determined'); $('bPick').hidden = true; $('bStart').textContent = 'Restart'; return; }
    fight = { mi: sel, hp: m.hp, max: m.hp, turns: m.turns, turn: 0, hearts: run ? run.hearts : 3, over: false, result: null, log: [], warded: false, limit: run ? run.limit : 0, aimT: rollT(), disarm: 0 };
    Object.assign(A, { hero: 'idle', mon: 'idle', hx: 0, mx: 0, fade: 1, q: [] }); A.loaded = !!(LL.attached);
    msg(`${run ? 'Stage ' + run.stage + '. ' : ''}${m.name} stands before you. ${m.why} ${m.note}`);
    LL.say((run ? 'Stage ' + run.stage + '. ' : '') + m.name);
    hud(); portrait('determined'); $('bPick').hidden = true; $('bStart').textContent = 'Restart';
  }
  /* ---------- BOSS PHASES: at 50% the boss transforms (new look, music, rule); at 20% it makes a last stand ---------- */
  const PH2 = [
    { id: 'stone', name: 'Stone Skin', d: 'Only rips of 10,000+ get through fully. Anything less does a quarter.', c: '#9ad1ff', fx: 'hue-rotate(190deg) saturate(1.5) brightness(1.15)' },
    { id: 'core', name: 'Shifting Core', d: 'A 1,000-wide window moves after every hit. Land inside it for ×1.8; outside does half.', c: '#ff6fd8', fx: 'hue-rotate(280deg) saturate(1.8) brightness(1.1)' },
    { id: 'frenzy', name: 'Frenzy', d: 'It strikes back at anything under 9,500, but takes ×1.3 from every hit.', c: '#ff5a2a', fx: 'saturate(2.2) contrast(1.25) brightness(1.05)' }];
  const PH3 = { id: 'last', name: 'Last Stand', d: 'Every rip must beat your previous one, or it does a third. Climb.', c: '#ffe066', fx: 'hue-rotate(320deg) saturate(2.4) contrast(1.4) brightness(.95)' };
  const rollCore = () => { fight.core = rl(6000 + Math.round(Math.random() * 45) * 100); };
  function phaseRule(sp, dmg) {
    const r = fight.rule; if (!r) return [dmg, ''];
    if (r.id === 'stone' && sp < rl(10000)) return [dmg * .25, 'DEFLECTED'];
    if (r.id === 'core') { const inside = sp >= fight.core && sp < fight.core + 1000; rollCore(); return inside ? [dmg * 1.8, 'CORE HIT'] : [dmg * .5, 'OFF CORE']; }
    if (r.id === 'frenzy') return [dmg * 1.3, ''];
    if (r.id === 'last') { const ok = !fight.prevSp || sp > fight.prevSp; return ok ? [dmg * 1.2, 'CLIMB'] : [dmg / 3, 'FALTERED']; }
    return [dmg, ''];
  }
  function phaseShift(n) {
    const m = foe(), r = n === 2 ? PH2[Math.random() * PH2.length | 0] : PH3; fight.phase = n; fight.rule = r; fight.turns += n === 2 ? 3 : 2;
    if (r.id === 'core') rollCore(); fight.guardOver = r.id === 'frenzy' ? rl(9500) : 0; monFx = r.fx;
    A.mon = 'attack'; A.shake = 1.6; cam('mon', 1.4, n === 2 ? -6 : 6); if (FX()) { FX().flash('mon', n === 2 ? 'aurora' : 'gold'); FX().impact('mon', 1.8, n === 2 ? 'aurora' : 'gold'); FX().foeAura && FX().foeAura(true); }
    cut(FACE(m), `PHASE ${n} · ${r.name.toUpperCase()}`, 'r', r.c); LL.beep(120, .5); setTimeout(() => LL.beep(90, .6), 260);
    if (window.LLMusic && LLMusic.boss) LLMusic.boss(n);
    msg(`${m.name} ${n === 2 ? 'transforms' : 'makes its last stand'}. ${r.name}: ${sc(r.d)}${r.id === 'core' ? ` Core now: ${fmt(fight.core)}–${fmt(fight.core + 1000)}.` : ''} +${n === 2 ? 3 : 2} launches.`);
    LL.say(`Phase ${n}. ${r.name}. ${sc(r.d)}`); setTimeout(() => { A.mon = 'idle'; }, 700); hud();
  }
  // WEAK SPOT: an 800-wide range near the player's own level. Moves after every launch.
  const WIDE = 800;
  function rollWeak() { if (!fight) return; const g = rl(10000); fight.weak = fight.rule && fight.rule.id === 'core' ? 0 : Math.round((g * (.68 + Math.random() * .34) - WIDE / 2) / 100) * 100; }
  function weakUI(got) {
    const el = $('bWeak'); if (!el) return; const on = fight && !fight.over && (mode === 'hunt' || mode === 'run' || mode === 'boss') && !fight.brace && !fight.chain && !fight.ssj; el.hidden = !on; if (!on) return;
    if (!fight.weak && !(fight.rule && fight.rule.id === 'core')) rollWeak(); const n = window.LLTrain ? LLTrain.flow() : 0;
    el.innerHTML = [fight.rule && fight.rule.id === 'core' ? `Core <b>${fmt(fight.core)}–${fmt(fight.core + 1000)}</b>` : fight.weak ? `Weak spot <b>${fmt(fight.weak)}–${fmt(fight.weak + WIDE)}</b>` : '', n > 1 ? `<span id="bFlow">Flow ×${n}</span>` : ''].filter(Boolean).join(' · '); el.hidden = !el.innerHTML; if (got) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
  }
  // HOW A FOE TAKES A HIT: light, solid or heavy, by launch strength. push = slide back, tilt = degrees it leans, hold = extra recovery.
  const REACT = [{ push: -.22, tilt: 5, shake: .5, stop: 0, hold: -260, zoom: .25 }, { push: -.5, tilt: 12, shake: 1, stop: 70, hold: 0, zoom: .5 }, { push: -1, tilt: 24, shake: 1.5, stop: 130, hold: 320, zoom: 1.05 }];
  const tier = sp => sp >= rl(10000) ? 2 : sp >= rl(6500) ? 1 : 0;
  function hit(sp, isPB) {
    if (!fight || fight.over) return false;
    const m = foe(); let dmg = sp, tag = ''; const L = ledger(sp);
    const critAt = (LL.cfg.fair === false ? Math.max(LL.cfg.goal || 10000, 10000) : rl(10000)) - (has('focus') ? rl(1000) : 0);
    if (m.evade && sp < m.evade && !has('pierce')) { dmg = 0; tag = 'MISS'; }
    else {
      const WK = fight.weak && sp >= fight.weak && sp < fight.weak + WIDE, FL = window.LLTrain ? LLTrain.flowHit(sp) : { n: 0, mult: 1 };
      if (WK) { dmg *= 1.5; tag = 'WEAK SPOT'; L.mark(dmg, tag); }
      if (FL.mult > 1) { dmg *= FL.mult; L.mark(dmg, 'FLOW ×' + FL.n); }
      if (run && run.mom) { dmg += run.mom; L.mark(dmg, 'MOMENTUM'); }
      if (isPB) { dmg *= 1.5; tag = 'OVERDRIVE'; L.mark(dmg, tag); } else if (sp >= critAt) { dmg *= 1.25; tag = 'CRITICAL'; L.mark(dmg, tag); }
      if (has('steady') && run.last && Math.abs(sp - run.last) <= 400) { dmg *= 1.3; tag = tag || 'STEADY'; L.mark(dmg, 'STEADY HAND'); }
      if (has('venge') && run.venge) { dmg *= 2; tag = 'VENGEANCE'; run.venge = false; L.mark(dmg, tag); }
      if (has('blade')) { dmg *= 1.15; L.mark(dmg, 'EMBER EDGE'); }
      if (has('echo')) { dmg *= 1.25; L.mark(dmg, 'AFTERIMAGE'); }
      if (m.half && sp < m.half && !has('pierce')) { dmg /= 2; tag = 'RESISTED'; L.mark(dmg, tag); }
      let noArmor = false;
      if (aim === 'head') { if (Math.abs(sp - fight.aimT) <= 500) { dmg *= 2; tag = 'HEADSHOT'; noArmor = true; } else { dmg *= .6; tag = tag || 'GRAZED'; } fight.aimT = rollT(); L.mark(dmg, noArmor ? 'HEADSHOT' : 'GRAZED'); }
      else if (aim === 'arms') { if (sp >= rl(9000)) { fight.disarm += rl(1500); tag = tag || 'DISARMED'; } else { dmg *= .8; L.mark(dmg, 'ARMS'); } }
      else if (aim === 'legs') { dmg *= .8; L.mark(dmg, 'LEGS'); if (sp >= rl(7000)) { fight.crippled = true; tag = tag || 'CRIPPLED'; } }
      if (window.LLFam) dmg = gearSteps(dmg, LLFam.bonus(), L.mark);
      if (m.armor && !has('pierce') && !noArmor) dmg -= m.armor;
      dmg = Math.max(0, Math.round(dmg)); L.mark(dmg, 'ARMOUR');
    }
    { const bk = berserk(sp); if (bk.mult > 1 && dmg) { dmg = Math.round(dmg * bk.mult); L.mark(dmg, 'BERSERK ' + bz.lv); tag = tag ? bk.tag + ' · ' + tag : bk.tag; } }
    // combo input: the last three rips in this fight, in order
    fight.seq = (fight.seq || '') + cls(sp); let combo = null;
    if (fight.seq.length % 3 === 0) { combo = COMBOS.find(c => fight.seq.endsWith(c.seq)) || null; }
    if (combo) {
      const k = { SMH: 2, HSH: 1.6, HHH: 1.8, SSH: 1.4 }[combo.seq];
      if (combo.seq === 'HSH') { dmg = sp; L.reset(sp); } // feint: undo evade and armour, start clean
      if (k) { dmg = Math.round(dmg * k); L.mark(dmg, combo.name.toUpperCase()); }
      if (combo.seq === 'HHH') fight.noCounter = true;
      if (combo.seq === 'SSH') { const cap = Math.max(3, run ? run.hearts : 3); fight.hearts = Math.min(cap, fight.hearts + 1); if (run) run.hearts = fight.hearts; }
      if (combo.seq === 'MMM') setTimeout(() => gain(60), 500);
      tag = combo.name.toUpperCase(); fight.lastCombo = combo;
    }
    if (fight.boss && dmg) { const [d2, t2] = phaseRule(sp, dmg); dmg = Math.max(0, Math.round(d2)); L.mark(dmg, t2 || fight.rule && fight.rule.name.toUpperCase() || ''); if (t2) tag = tag ? tag + ' · ' + t2 : t2; }
    fight.prevSp = sp; weakUI(sp >= fight.weak && sp < fight.weak + WIDE); rollWeak();
    const KZ = window.LLLoot ? LLLoot.strike($('bKill'), 'solo', sp) : {}, kill = KZ.kill;
    if (kill) { fight.oneHit = true; tag = KZ.chain ? 'KILL CHAIN' : 'ONE-HIT KILL'; dmg = Math.max(dmg, sp, fight.hp); L.mark(dmg, tag); }
    else if (KZ.chunk) { dmg += Math.round(fight.max * KZ.chunk); tag = `KILL ZONE ×${KZ.n}`; L.mark(dmg, tag); }
    fight.hp = Math.max(0, fight.hp - dmg); fight.turn++;
    if (fight.boss && !kill) { const floor = fight.phase === 1 ? Math.round(fight.max * .5) : fight.phase === 2 ? Math.round(fight.max * .2) : 0; if (fight.hp < floor) fight.hp = floor; }
    let shiftTo = 0; if (fight.boss && fight.hp > 0) { if (fight.phase === 1 && fight.hp <= fight.max * .5) shiftTo = 2; else if (fight.phase === 2 && fight.hp <= fight.max * .2) shiftTo = 3; }
    if (run) { run.last = sp; if (has('mom')) run.mom += 600; }
    gain(25 * Math.min(1.5, sp / rl(10000)));
    let counter = fight.hp > 0 && sp < (fight.guardOver || m.guard); if (shiftTo) counter = false;
    if (fight.crippled) { fight.crippled = false; if (counter) { counter = false; tag = 'CRIPPLED'; } }
    if (fight.noCounter) { fight.noCounter = false; counter = false; }
    if (counter && has('ward') && !fight.warded) { fight.warded = true; counter = false; tag = tag || 'WARDED'; }
    const win = fight.hp <= 0, lose = !win && !counter && !shiftTo && fight.turn >= fight.turns;
    fight.log.push({ sp, dmg, tag }); track(sp, dmg);
    const RX = REACT[KZ.hit || isPB ? 2 : tier(sp)];
    // animation timeline; a long stack of hits holds the next beat back until it has landed
    const now = performance.now(), late = Math.max(0, (dmg ? stackMs(sp, L.parts) : 0) - 250), note = /^(DISARMED|CRIPPLED|WARDED)$/.test(tag) ? tag : '';
    A.q = [
      [now, () => { portrait('determined'); const big = sp >= rl(10000) || isPB; if (big && FX()) { A.hero = 'walk'; A.ha = 0; FX().teleport('hero'); LL.beep(1900, .05); setTimeout(() => { A.hx = 1; A.ha = 1; FX().appear('hero'); }, 200); } else { A.hero = 'walk'; A.hx = 1; FX() && FX().dash('hero'); LL.beep(500, .08); } }],
      [now + 300, () => { A.hero = 'attack'; }],
      [now + 450, () => { if (dmg && RX.stop) hitStop(KZ.hit || isPB ? 190 : RX.stop); A.heavy = RX === REACT[2]; A.mon = dmg ? 'hurt' : 'idle'; A.shake = dmg ? RX.shake : 0; A.tilt = dmg ? RX.tilt : 0; A.mx = dmg ? RX.push : 0.8; stack(sp, L.parts, dmg, L.parts.length && dmg ? note : tag); if (dmg) cam('mon', RX.zoom, RX === REACT[2] ? (Math.random() < .5 ? -5 : 5) : 0); if (combo) { cut(POR('determined'), combo.name.toUpperCase(), 'l', combo.c); FX() && FX().flash('mon', combo.seq === 'HHH' ? 'gold' : 'aurora'); cam('mon', 1.3, 7); [0, 1, 2, 3].forEach(i => setTimeout(() => LL.beep(1000 + i * 260, .12), i * 80)); LL.say(combo.name); } else if (/HEADSHOT|OVERDRIVE|ONE-HIT|KILL/.test(tag)) cut(POR('determined'), tag + '!', 'l', KZ.hit ? '#ffe066' : tag === 'HEADSHOT' ? '#3fd1a8' : '#ff4fd8'); if (dmg && window.LLVfx) { LLVfx.impact('mon', sp / rl(10000), aim === 'head' ? 'aurora' : 'energy'); if (sp >= rl(10000) || /OVERDRIVE|HEADSHOT|CRITICAL|VENGEANCE/.test(tag)) LLVfx.flash('mon', /HEADSHOT/.test(tag) ? 'aurora' : 'cursed'); } burst(dmg ? (tag ? 26 : 14) : 0); LL.beep(dmg ? (tag ? 1300 : 900) : 300, .15); hud(); }],
      [now + 1000 + late + RX.hold, () => { A.mon = 'idle'; A.mx = 0; A.heavy = false; A.hx = 0; A.hero = 'idle'; }]
    ];
    if (shiftTo) A.q.push([now + 1150 + late + Math.max(0, RX.hold), () => phaseShift(shiftTo)]);
    else if (counter) A.q.push([now + 1150 + late + Math.max(0, RX.hold), () => braceStart(m)]);
    else A.q.push([now + 1300 + late + Math.max(0, RX.hold), () => end(win, lose, m)]);
    LL.say((tag ? tag.toLowerCase() + '. ' : '') + (dmg ? fmt(dmg) + ' damage' : 'miss'));
    if (!win && !lose && !counter) msg(`${tag ? tag + '. ' : ''}${dmg ? dmgText(sp, dmg) : 'It slipped past you.'} ${fight.turns - fight.turn} launch${fight.turns - fight.turn === 1 ? '' : 'es'} left.${fight.rule && fight.rule.id === 'core' ? ` Core: ${fmt(fight.core)}–${fmt(fight.core + 1000)}.` : ''}`);
    else if (counter) msg(`${tag ? tag + '. ' : ''}${dmg ? dmgText(sp, dmg) : 'It slipped past you.'} ${m.name} rears back to strike…`);
    return true;
  }
  // LIMIT BREAK: when a foe strikes back you get a window to launch and blunt the blow.
  // Timed counter: the foe winds up, the strike lands at a set moment, and only a launch
  // released inside the window around that moment, at 10,000 or more, turns it back.
  const WIND_MS = 10000, WIN_MS = 1500, BEAT_MS = 9000;
  function gain(n) { if (!fight) return; const was = fight.limit; fight.limit = Math.min(100, fight.limit + n); if (run) run.limit = fight.limit;
    if (was < 100 && fight.limit >= 100) { LL.say('Limit ready'); LL.beep(1500, .15); setTimeout(() => LL.beep(1800, .2), 160); } hud(); }
  function boxShow(title, txt, cls) { const b = $('bBrace'); b.hidden = false; b.className = 'brace ' + (cls || ''); b.querySelector('b').textContent = title; $('bBraceTxt').textContent = txt; }
  // COUNTER FLURRY: the foe charges a strike; for 20 seconds every rip adds up. Reach the
  // (inflated) total before it lands to block it and throw part of it back.
  const BRACE_MS = 20000, NEED_K = 2.8, STEP = .15, TIERS = ['', 'RISING', 'SURGE', 'OVERFLOW', 'TRANSCEND'], TPAL = ['energy', 'energy', 'aurora', 'gold', 'gold'];
  function braceStart(m) {
    if (!fight || fight.over) return;
    const now = gt();
    const pow = Math.round(((m.strike || 10000) + (run ? rl(300) * Math.floor((run.stage - 1) / MON.length) : 0) + (Math.random() - .5) * rl(1000)) / 100) * 100;
    const dis = fight.disarm; fight.disarm = 0; const pw = Math.max(6000, pow - dis), need = Math.round(pw * NEED_K * (window.LLFam ? LLFam.bonus().need : 1) / 100) * 100;
    fight.brace = { start: now, until: now + BRACE_MS, m, pow: pw, need, total: 0, rips: 0, said: {}, beat: now };
    A.mon = 'attack'; A.mx = .3; portrait('determined'); if (FX()) { FX().aura(true, 'energy'); FX().foeAura && FX().foeAura(true); }
    cut(FACE(m), fmt(pw) + '!', 'r', '#ff2a1a'); cam('mon', .6, 3);
    boxShow(`BLOCK · 0 / ${fmt(need)}`, `${m.name} charges a ${fmt(pw)} strike${dis ? ` (disarmed −${fmt(dis)})` : ''}. Every rip adds up and the multiplier climbs. Reach ${fmt(need)} to block it.`, 'fill');
    $('bBraceBar').style.width = '0%';
    msg(`${m.name} charges a ${fmt(pw)} strike. You have 20 seconds: rip as many times as you can. Your launches add up, each one at a higher multiplier, and ${fmt(need)} blocks it and throws it back.`);
    LL.say(`Incoming. Rip ${fmt(need)} total`); LL.beep(700, .1); setTimeout(() => LL.beep(900, .12), 140);
  }
  function braceAdd(sp) {
    const b = fight && fight.brace; if (!b) return;
    // every rip in the flurry climbs: ×1, ×1.15, ×1.3, ×1.45… and each tier hits bigger
    const mult = 1 + STEP * b.rips, add = Math.round(sp * mult); track(sp, add); b.total += add; b.rips++;
    const tier = Math.min(TIERS.length - 1, b.rips - 1), tname = TIERS[tier], pal = TPAL[tier];
    const now = performance.now(), pct = Math.min(1, b.total / b.need);
    A.q = [[now, () => { A.hero = 'attack'; A.hx = .7; if (tier >= 2 && FX()) { A.ha = 0; FX().teleport('hero'); setTimeout(() => { A.ha = 1; FX().appear('hero'); }, 140); } else FX() && FX().dash('hero'); }],
      [now + 220, () => { A.mon = 'hurt'; A.shake = .6 + tier * .25; pop('+' + fmt(add), `${mult > 1 ? '×' + mult.toFixed(2) + ' ' + tname + ' · ' : ''}${fmt(b.total)} / ${fmt(b.need)}`, 'mon');
        if (FX()) { FX().impact('mon', .7 + tier * .3, pal); if (tier >= 2) FX().flash('mon', pal === 'gold' ? 'gold' : 'aurora'); }
        if (tier >= 2) cut(POR('determined'), `×${mult.toFixed(2)} ${tname}`, 'l', pal === 'gold' ? '#ffb800' : '#3fd1a8');
        cam('mon', .5 + tier * .25, b.rips % 2 ? 4 + tier : -4 - tier); [0, 1, 2].slice(0, 1 + Math.min(2, tier)).forEach((k, i) => setTimeout(() => LL.beep(900 + tier * 220 + i * 180, .1), i * 70)); }],
      [now + 650, () => { A.mon = 'attack'; A.hx = 0; A.hero = 'cast'; }]];
    $('bBrace').querySelector('b').textContent = `BLOCK · ${fmt(b.total)} / ${fmt(b.need)}`;
    $('bBraceTxt').textContent = b.total >= b.need ? 'Blocked!' : `${b.rips} rip${b.rips === 1 ? '' : 's'} · ${fmt(b.need - b.total)} to go · next ×${(1 + STEP * b.rips).toFixed(2)}`;
    if (b.total >= b.need) setTimeout(() => braceFinish(true), 650); else LL.say(`${tname ? tname.toLowerCase() + '. ' : ''}${fmt(b.need - b.total)} to go`);
  }
  function braceFinish(blocked) {
    const b = fight && fight.brace; if (!b) return; fight.brace = null; if (FX()) { FX().aura(false); FX().foeAura && FX().foeAura(false); } $('bBrace').hidden = true;
    const m = b.m, now = performance.now(), back = Math.round(b.total * .35);
    A.q = [[now, () => { A.mon = 'attack'; A.mx = 1; if (blocked) { A.ha = 0; FX() && FX().teleport('hero'); LL.beep(1900, .05); } }],
      [now + 300, () => {
        if (!blocked) { gain(40); fight.hearts--; if (run) { run.hearts = fight.hearts; run.mom = 0; run.venge = true; } A.hero = 'hurt'; A.flash = 1; A.shake = .8; portrait('hurt'); FX() && FX().hurt(); cam('hero', .8, -6); pop('−1 ♥', 'BROKE THROUGH', 'hero'); LL.beep(160, .25); }
        else { gain(25); cut(POR('determined'), 'COUNTER!', 'l', '#3df5ff'); cam('mon', 1.2, 6); A.ha = 1; A.hx = 1; FX() && FX().appear('hero'); fight.hp = Math.max(0, fight.hp - back); A.mon = 'hurt'; A.shake = 1.2; burst(34); if (FX()) { FX().impact('mon', 1.5, 'energy'); FX().flash('mon', 'cursed'); } pop(fmt(back), 'COUNTER', 'mon'); LL.beep(1400, .2); LL.say('Blocked. Counter'); }
        hud(); }],
      [now + 1000, () => { A.mon = 'idle'; A.mx = 0; A.hx = 0; A.ha = 1; A.hero = 'idle'; }],
      [now + 1200, () => { const win = fight.hp <= 0, lose = !win && (fight.hearts <= 0 || fight.turn >= m.turns);
        if (!win && !lose) { msg(`${blocked ? `Blocked with ${fmt(b.total)} over ${b.rips} rip${b.rips === 1 ? '' : 's'}, and threw ${fmt(back)} back.` : `${fmt(b.total)} of ${fmt(b.need)}. It breaks through.`} ${fight.turns - fight.turn} launch${fight.turns - fight.turn === 1 ? '' : 'es'} left.${fight.rule && fight.rule.id === 'core' ? ` Core: ${fmt(fight.core)}–${fmt(fight.core + 1000)}.` : ''}`); portrait(fight.hearts < 2 ? 'hurt' : 'neutral'); }
        end(win, lose, m); }]];
  }
  // LIMIT: FF8-style chain. Three timed rips, each on-beat rip raises the multiplier;
  // land all three on the beat and the ultimate opens.
  const ULT = 'Aurora Divide';
  // BANKAI BURST: once per fight, a 45-second transformation. Every clean hard rip (9,000+) is a
  // free hit at a climbing multiplier; nothing strikes back while it lasts.
  const ASC_MS = 45000, CLEAN = () => rl(9000);
  function ascendStart() {
    if (!fight || fight.over || fight.brace || fight.chain || fight.ssj || fight.ascended) return;
    fight.ascended = true; const now = gt();
    fight.ssj = { start: now, until: now + ASC_MS, combo: 0, hits: 0, total: 0 };
    $('bAscend').hidden = true; A.hero = 'cast'; A.air = .5; A.shake = 1.2; A.flash = .6;
    FX() && FX().ascend(true); cut(POR('determined'), 'BANKAI', 'l', '#ffb800'); cam('hero', 1.3, 0);
    [600, 760, 920, 1100, 1320].forEach((f, i) => setTimeout(() => LL.beep(f, .14), i * 90));
    LL.say('Bankai. Forty-five seconds. Rip hard.');
    boxShow('BANKAI BURST', `Rip hard and clean: ${fmt(CLEAN())}+ hits at ×1.5 and climbing. Nothing strikes back.`, 'ssj');
    msg(`Bankai. Forty-five seconds. Every clean rip of ${fmt(CLEAN())} or more lands free, and each one in a row hits harder.`); hud();
  }
  function ssjHit(sp) {
    const S = fight.ssj, m = foe(), clean = sp >= CLEAN(); let mult;
    if (clean) { S.combo++; mult = 1.25 + .25 * S.combo; } else { S.combo = 0; mult = .5; }
    const dmg = Math.round(sp * mult); track(sp, dmg); S.hits++; S.total += dmg; fight.hp = Math.max(0, fight.hp - dmg);
    const now = performance.now();
    A.q = [[now, () => { A.ha = 0; FX() && FX().teleport('hero'); LL.beep(1900, .05); setTimeout(() => { A.hx = 1; A.ha = 1; A.hero = 'attack'; FX() && FX().appear('hero'); }, 140); }],
      [now + 300, () => { A.mon = 'hurt'; A.mx = -0.6; A.shake = clean ? 1.3 : .5; stack(sp, [{ l: clean ? `×${mult.toFixed(2)} CLEAN` : 'WEAK', d: dmg - sp }], dmg, '');
        if (FX()) { FX().impact('mon', clean ? 1.5 : .6, 'gold'); if (clean) FX().flash('mon', 'gold'); } cam('mon', clean ? 1.1 : .4, clean ? (S.combo % 2 ? 6 : -6) : 0); LL.beep(clean ? 1600 : 400, .15); hud(); }],
      [now + 800, () => { A.mon = 'idle'; A.mx = 0; A.hx = 0; A.hero = 'cast'; if (fight.hp <= 0) ascendEnd(true); }]];
    LL.say(clean ? `Clean. ${S.combo} in a row` : 'Weak');
    $('bBraceTxt').textContent = `${S.hits} rip${S.hits === 1 ? '' : 's'} · ${fmt(S.total)} damage · ${S.combo ? S.combo + ' clean in a row' : 'chain broken'}`;
  }
  function ascendEnd(killed) {
    const S = fight.ssj; if (!S) return; fight.ssj = null; $('bBrace').hidden = true; FX() && FX().ascend(false); A.air = 0; A.hero = 'idle';
    const m = foe(); msg(`The light fades. ${S.hits} rip${S.hits === 1 ? '' : 's'}, ${fmt(S.total)} damage.${killed ? '' : ` ${m.turns - fight.turn} launch${m.turns - fight.turn === 1 ? '' : 'es'} left.`}`);
    LL.say(fmt(S.total) + ' damage'); hud(); if (killed || fight.hp <= 0) end(true, false, m);
  }
  function limitStart() {
    if (!fight || fight.over || fight.brace || fight.chain || fight.limit < 100) return;
    fight.limit = 0; if (run) run.limit = 0;
    fight.chain = { n: 0, mult: 1, perfect: 0, total: 0, ult: false }; beat();
    $('bLimit').hidden = true; A.hero = 'cast'; A.air = 1; FX() && FX().rise(); cut(POR('determined'), 'LIMIT BREAK', 'l', '#7a5cff'); cam('hero', .8, -4); portrait('determined'); LL.beep(1200, .12); setTimeout(() => LL.beep(1600, .2), 150); hud();
  }
  function beat() { const c = fight.chain, now = gt(), strike = now + BEAT_MS; if (c.ult) setTimeout(() => cut(POR('smile'), ULT.toUpperCase(), 'l', '#3fd1a8'), 50); window.LLVfx && LLVfx.aura(true, 'aurora');
    c.t = { start: now, strike, until: strike + WIN_MS, said: {} };
    if (c.ult) { boxShow('★ ' + ULT.toUpperCase() + ' ★', `Ultimate. One last rip on “NOW”. ×${(c.mult + 1).toFixed(1)}, ignores all defences.`, 'ult'); msg(`All three on the beat. ${ULT} is open. Load up for one last rip.`); LL.say(ULT + '. Load up'); }
    else { boxShow(`LIMIT BREAK · ${c.n + 1}/3`, `Rip on “NOW”. Next hit ×${c.mult.toFixed(1)}. Off-beat hits do half and break the streak.`, 'lim'); msg(c.n ? `Hit ${c.n + 1} of 3. Reload. Next beat is ×${c.mult.toFixed(1)}.` : `LIMIT BREAK. Three rips, each on the beat. Every on-beat rip raises the multiplier, and three in a row opens the ultimate.`); LL.say(c.n ? 'Reload' : 'Limit break. Load up'); }
  }
  function chainResolve(sp) {
    const c = fight.chain, t = c.t, now = performance.now(), m = foe(); if (!t) return; c.t = null; window.LLVfx && LLVfx.aura(false); $('bBrace').hidden = true;
    const onBeat = sp != null && Math.abs(gt() - t.strike) <= WIN_MS; let dmg = 0, tag;
    if (sp == null) tag = 'MISSED';
    else if (c.ult) { dmg = onBeat ? sp * (c.mult + 1) : sp; tag = onBeat ? ULT.toUpperCase() : 'OFF BEAT'; }
    else if (onBeat) { dmg = sp * c.mult; tag = `×${c.mult.toFixed(1)} ON BEAT`; c.perfect++; c.mult += .5; }
    else { dmg = sp * .5; tag = gt() < t.strike ? 'EARLY' : 'LATE'; c.mult = Math.max(1, c.mult - .5); }
    dmg = Math.round(dmg); track(sp, dmg); c.total += dmg; fight.hp = Math.max(0, fight.hp - dmg);
    const ult = c.ult && onBeat;
    A.q = [[now, () => { if (sp == null) { A.hero = 'idle'; return; } A.ha = 0; FX() && FX().teleport('hero'); LL.beep(1900, .05); setTimeout(() => { A.hx = 1; A.ha = 1; A.hero = 'attack'; FX() && FX().appear('hero'); }, 160); }],
      [now + 300, () => { if (ult) { A.air = 0; FX() && setTimeout(() => FX().slam(), 180); cam('mon', 1.5, 8); } else if (dmg) cam('mon', onBeat ? .9 : .4, onBeat ? (c.n % 2 ? 5 : -5) : 0); if (dmg) { A.mon = 'hurt'; A.mx = -0.6; A.shake = ult ? 1.6 : 1; A.flash = ult ? 1 : .3; burst(ult ? 70 : 28); if (window.LLVfx) { LLVfx.impact('mon', ult ? 1.8 : Math.max(.8, sp / 10000 * c.mult / 1.5), 'aurora'); if (ult || onBeat) LLVfx.flash('mon', ult ? 'aurora' : 'energy'); } } if (dmg && dmg !== sp) stack(sp, [{ l: tag, d: dmg - sp }], dmg, ''); else pop(dmg ? fmt(dmg) : '—', tag, 'mon'); LL.beep(dmg ? (ult ? 1800 : 1300) : 250, ult ? .4 : .15); hud(); }],
      [now + 1000, () => { A.mon = 'idle'; A.mx = 0; A.hx = 0; A.hero = 'idle';
        if (fight.hp <= 0) { fight.chain = null; A.air = 0; msg(`${ult ? ULT + '. ' : ''}${fmt(c.total)} total.`); return end(true, false, m); }
        if (c.ult || c.n === 2 && c.perfect < 3) { fight.chain = null; A.air = 0; msg(`Limit ends: ${fmt(c.total)} total${ult ? ', ultimate landed' : ''}. ${fight.turns - fight.turn} launch${fight.turns - fight.turn === 1 ? '' : 'es'} left.${fight.rule && fight.rule.id === 'core' ? ` Core: ${fmt(fight.core)}–${fmt(fight.core + 1000)}.` : ''}`); LL.say(fmt(c.total) + ' total'); portrait('neutral'); hud(); return; }
        c.n++; if (c.n === 3) c.ult = true; beat(); }]];
    LL.say(dmg ? (ult ? ULT : fmt(dmg)) : 'missed');
  }
  function end(win, lose, m) {
    if (!win && !lose) { portrait(fight.hearts < 2 ? 'hurt' : 'neutral'); return; }
    fight.over = true; fight.result = win ? 'win' : 'lose'; if (fight.boss) { monFx = ''; FX() && FX().foeAura && FX().foeAura(false); if (window.LLMusic && LLMusic.boss) LLMusic.boss(0); if (win) { LL.cfg.bossWins = (LL.cfg.bossWins || 0) + 1; } } A.air = 0; A.ha = 1; if (fight.ssj) { fight.ssj = null; FX() && FX().ascend(false); } fight.chain = null; $('bBrace').hidden = true; $('bLimit').hidden = true;
    if (win) {
      const loot = window.LLLoot ? LLLoot.open(m, !!fight.boss, fight.oneHit) : null;
      const coins = Math.round(m.reward * (run ? .6 + .1 * run.stage : 1) * (fight.boss ? 2 : 1)) + (fight.hearts === 3 && !run ? 20 : 0) + (loot ? loot.coins : 0);
      LL.cfg.wins = [...wins(), { m: m.id, t: Date.now(), coins, launches: fight.turn, run: !!run }]; LL.saveCfg(); LL.refreshGame(true);
      A.fade = 1; A.hero = 'win'; portrait('smile'); burst(40); cut(POR('smile'), 'IT FALLS', 'l', '#ffe066'); cam('hero', .6, 0);
      if (loot) { const a = anchors.mon; A.fade = 0; LLLoot.burst(loot, $('bStage'), 'battle/' + m.set + 'hurt.webp', [isFinite(a[0]) ? a[0] : .7, Math.min(.6, (isFinite(a[1]) ? a[1] : .35) + .2)], $('bLoot'), .42); }
      LL.toast(m.name + ' falls. +' + coins + ' aurora');
      if (run) {
        run.coins += coins; run.stage++;
        msg(`${m.name} falls. Not forever, but tonight you stood against it. +${coins} aurora. Choose what you carry into stage ${run.stage}.`);
        LL.say(m.name + ' falls. Choose a relic'); offerRelics();
      } else {
        msg(`${m.name} falls in ${fight.turn} launch${fight.turn === 1 ? '' : 'es'}. Not forever, but tonight you stood against it. +${coins} aurora${fight.hearts === 3 ? ', flawless' : ''}.${MON[fight.mi + 1] ? ' Next: ' + MON[fight.mi + 1].name + '.' : ''}`);
        LL.say(m.name + ' falls');
        if (MON[fight.mi + 1]) sel = fight.mi + 1;
      }
    } else {
      A.hero = 'hurt'; portrait('hurt'); cut(POR('hurt'), 'NOT YET…', 'l', '#8E211E');
      if (run) {
        const best = Math.max(LL.cfg.bestRun || 0, run.stage - 1); LL.cfg.bestRun = best; LL.saveCfg();
        msg(`The run ends at stage ${run.stage}. You cleared ${run.stage - 1} stage${run.stage === 2 ? '' : 's'} and gathered ${run.coins} aurora. Best run: ${best}. Rest, then rise again.`);
        LL.say('The run ends at stage ' + run.stage); run = null;
      } else { msg(`${m.name} holds, with ${fmt(fight.hp)} left. It doesn’t win. It just isn’t finished. Breathe, reset, go again.`); LL.say('Not yet. Go again'); }
    }
    $('bStart').textContent = run ? 'Next stage' : win && MON[fight.mi + 1] ? 'Next foe' : 'Fight again'; renderList(); hud();
  }
  const msg = t => { $('bMsg').textContent = t; };
  function offerRelics() {
    const pool = RELICS.filter(r => !run.relics.includes(r.id)).sort(() => Math.random() - .5).slice(0, 3);
    const box = $('bPick'); box.hidden = false; $('bStart').hidden = true;
    box.innerHTML = '<h2>Choose a relic</h2><div class="relics">' + pool.map(r => `<button class="relic" data-r="${r.id}">${icon(r.id, 56)}<b>${r.name}</b><small>${r.d}</small></button>`).join('') + '</div>';
  }
  $('bPick').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b || !run) return; run.relics.push(b.dataset.r); if (b.dataset.r === 'heart') run.hearts++; $('bPick').hidden = true; $('bStart').hidden = false; LL.beep(1100, .15); start(); });
  const portrait = p => { const im = $('bPor'); if (im) im.src = 'battle/por_' + p + '.webp'; };
  function hud() {
    const m = foe(), max = fight ? fight.max : m.hp, hp = fight ? fight.hp : m.hp, hearts = fight ? fight.hearts : (run ? run.hearts : 3), cap = Math.max(3, run ? run.hearts : 3, hearts);
    $('bMonName').textContent = m.name; $('bHp').style.width = (hp / max * 100) + '%'; { const tr = $('bHpTrail'); if (tr) tr.style.width = (hp / max * 100) + '%'; } $('bHpTxt').textContent = `${fmt(hp)} / ${fmt(max)}`;
    $('bHearts').textContent = '♥'.repeat(Math.max(0, hearts)) + '♡'.repeat(Math.max(0, cap - hearts));
    const turns = fight ? fight.turns : m.turns;
    $('bTurns').textContent = (run ? `Stage ${run.stage} · ` : '') + (fight && !fight.over ? `${turns - fight.turn} of ${turns} launches left` : `${turns} launches`);
    $('bRelics').innerHTML = run && run.relics.length ? run.relics.map(id => `<span class="rchip" title="${RELICS.find(r => r.id === id).name}">${icon(id, 30)}</span>`).join('') : (mode === 'run' ? `Best run: ${LL.cfg.bestRun || 0} stages` : '');
    $('bHeroName').textContent = LL.cfg.name || 'Grei'; aimUI(); comboUI();
    const lim = fight ? fight.limit : (run ? run.limit : 0); $('bLim').style.width = lim + '%'; $('bLim').parentNode.classList.toggle('full', lim >= 100);
    { const sg = $('bStage'), p = hp / max, c = p > .5 ? 1 : p > .2 ? 2 : 3, plain = !['gauntlet', 'oneshot', 'rhythm'].includes(mode); sg.style.setProperty('--lim', mode === 'rush' ? 0 : lim); sg.classList.toggle('limfull', lim >= 100 && mode !== 'rush'); sg.classList.toggle('isboss', mode === 'boss'); sg.dataset.cond = plain ? c : 1;
      $('bCond').textContent = !plain ? '' : hp <= 0 ? 'Defeated' : fight && fight.boss ? `Phase ${fight.phase}${fight.rule ? ' · ' + fight.rule.name : ''}` : p > .75 ? '' : p > .5 ? 'Wounded' : p > .2 ? 'Cracking' : 'About to fall'; }
    weakUI(); $('bLimit').hidden = !(fight && !fight.over && lim >= 100 && !fight.brace && !fight.chain && !fight.ssj);
    $('bAscend').hidden = !(fight && !fight.over && !fight.ascended && fight.turn >= 1 && !fight.brace && !fight.chain && !fight.ssj);
    if (fight && fight.boss && !fight.over) $('bTurns').textContent = `${fight.turns - fight.turn} launches left`;
    if (bz.lv && fight && !fight.over) $('bTurns').textContent = `🔥 BERSERK ${bz.lv} ×${bzMult(bz.lv).toFixed(2).replace(/0$/, '')} · ` + $('bTurns').textContent;
    const pure = mode === 'gauntlet' || mode === 'rush' || mode === 'oneshot' || mode === 'rhythm';
    if (mode === 'rhythm') { ['bLimit', 'bAscend'].forEach(id => $(id).hidden = true); $('bTurns').textContent = rh ? `Round ${rh.round + 1} · ${rh.score} pts` : `Best: ${LL.cfg.bestRhythm || 0} pts`; $('bHpTxt').textContent = rh ? `${3 - rh.misses} miss${3 - rh.misses === 1 ? '' : 'es'} left` : ''; $('bHp').style.width = rh ? ((3 - rh.misses) / 3 * 100) + '%' : '100%'; $('bLim').parentNode.style.visibility = 'hidden'; } $('bAim').hidden = $('bAimHelp').hidden = pure; if (window.LLLoot) { $('bKill').hidden = pure; const kb = mode === 'boss' ? 'boss' : 'foe', kf = kb + (fight ? fight.kid = fight.kid || Math.random() : ''); if (!pure && $('bKill').dataset.f !== kf) { $('bKill').dataset.f = kf; LLLoot.setup($('bKill'), 'solo', kb === 'boss'); } } if ($('bCombo')) $('bCombo').hidden = pure;
    if (mode === 'oneshot') { ['bLimit', 'bAscend'].forEach(id => $(id).hidden = true); $('bTurns').textContent = os && os.vs ? `Versus · ${os.score[1]}–${os.score[2]}` : `Streak ${os ? os.streak : 0} · Best ${LL.cfg.bestShot || 0}`; if (os && fight && fight.os) { const lo = Math.floor((os.spirit - 600) / 500) * 500; $('bHpTxt').textContent = `Spirit ${fmt(lo)}–${fmt(lo + 1500)}`; $('bHp').style.width = '100%'; } $('bLim').parentNode.style.visibility = 'hidden'; } if (mode === 'gauntlet') gHud();
    if (mode === 'rush') { rHud(); ['bLimit', 'bAscend'].forEach(id => $(id).hidden = true); } else { $('bLim').parentNode.style.visibility = ''; const rc = $('bRushC'); if (rc) rc.hidden = true; }
  }
  function renderList() {
    $('bMons').innerHTML = MON.map((m, i) => { const ok = unlocked(i), beat = wins().filter(w => w.m === m.id).length;
      return `<button class="mon${i === sel ? ' on' : ''}" data-mi="${i}"${ok && (mode === 'hunt' || mode === 'boss') ? '' : ' disabled'}><img src="battle/${m.set}idle.webp" alt=""${ok ? '' : ' style="filter:brightness(0)"'}><span><b>${ok ? m.name : '???'}</b><small>${ok ? m.why : 'Defeat ' + MON[i - 1].name + ' to face it'}</small><small class="st">${ok ? `${fmt(m.hp)} · ${m.turns} launches · ${m.reward} aurora${beat ? ` · fallen ${beat}×` : ''}` : ''}</small></span></button>`; }).join('');
  }
  /* ---------- effects in the DOM, shared by every view ---------- */
  let anchors = { mon: [.72, .35], hero: [.3, .4] };
  function pop(text, tag, who) {
    const fx = $('bFx'), d = document.createElement('div'); d.className = 'dmg' + (tag ? ' crit' : '') + (who === 'hero' ? ' hurt' : '');
    d.innerHTML = (tag ? `<small>${tag}</small>` : '') + text; let [x, y] = anchors[who];
    // keep numbers on screen and clear of the HUD box at the top
    const stg = $('bStage'), hb = stg && stg.querySelector('.bfoe'); if (stg && hb) { const sr = stg.getBoundingClientRect(), r = hb.getBoundingClientRect(); if (sr.height) y = Math.max(y, (r.bottom - sr.top + 6) / sr.height); }
    if (!isFinite(x) || !isFinite(y)) [x, y] = who === 'hero' ? [.3, .4] : [.7, .4]; x = Math.min(.85, Math.max(.15, x + (Math.random() - .5) * .08)); y = Math.min(.75, y);
    d.style.left = (x * 100) + '%'; d.style.top = (y * 100) + '%'; fx.appendChild(d); setTimeout(() => d.remove(), 1600);
  }
  /* Stacked hits: the first number is always the launch itself, untouched. Everything gear, relics,
     crits and combos add lands as extra hits on top, each with its name, and a total that adds up.
     Splitting never changes the damage, only how it is shown. */
  function ledger(sp) {
    let was = sp; const parts = [];
    return { parts, mark(v, label) { const d = Math.round(v) - Math.round(was); if (d) parts.push({ l: label, d }); was = v; }, reset(v) { parts.length = 0; was = v; } };
  }
  const GAP = 75;
  function stackLines(sp, parts) {
    const up = parts.filter(p => p.d > 0), size = Math.max(sp, 1000, up.reduce((a, p) => a + p.d, 0) / 8), out = [{ t: fmt(sp), l: 'TRUE RPM', k: 'base' }];
    up.forEach(p => { let left = p.d, first = true; while (left > 0) { const n = left > size * 1.05 ? Math.round(size) : left; out.push({ t: fmt(n), l: first ? p.l : '', k: 'plus' }); left -= n; first = false; } });
    parts.filter(p => p.d < 0).forEach(p => out.push({ t: '−' + fmt(-p.d), l: p.l, k: 'minus' }));
    return out;
  }
  const stackMs = (sp, parts) => parts.length ? stackLines(sp, parts).length * GAP : 0;
  function stack(sp, parts, dmg, note, on, side) {
    if (!on && (!parts.length || !dmg)) { pop(dmg ? fmt(dmg) : 'MISS', note, 'mon'); return; }
    const fx = on || $('bFx'), lines = stackLines(sp, parts), box = document.createElement('div'); fx.querySelectorAll(side ? '.dstack.left' : '.dstack:not(.left)').forEach(x => x.remove());
    box.className = 'dstack' + (side ? ' left' : '') + (lines.length > 6 ? ' many' : ''); fx.appendChild(box);
    const hits = lines.filter(x => x.k !== 'minus').length;
    lines.forEach((x, i) => setTimeout(() => {
      if (!box.isConnected) return; const d = document.createElement('div'); d.className = 'dl ' + x.k; d.style[side ? 'marginLeft' : 'marginRight'] = (i % 2 ? 10 : 0) + 'px';
      const a = document.createElement('small'), b = document.createElement('b'); a.textContent = x.l; b.textContent = x.t; d.append(a, b); box.prepend(d);
      if (i) { LL.beep(x.k === 'minus' ? 260 : Math.min(2200, 950 + i * 110), .05); if (x.k === 'plus') A.shake = Math.max(A.shake || 0, .45); }
    }, i * GAP));
    setTimeout(() => { if (!box.isConnected) return; const d = document.createElement('div'); d.className = 'dl total'; const a = document.createElement('small'), b = document.createElement('b'); a.textContent = note || (hits > 1 ? hits + ' HITS' : 'TOTAL'); b.textContent = fmt(dmg); d.append(a, b); box.prepend(d); }, lines.length * GAP + 60);
    setTimeout(() => box.classList.add('out'), lines.length * GAP + 1300); setTimeout(() => box.remove(), lines.length * GAP + 1750);
  }
  const dmgText = (sp, dmg) => dmg === sp ? fmt(dmg) + ' damage.' : dmg > sp ? `${fmt(sp)} true RPM + ${fmt(dmg - sp)} bonus = ${fmt(dmg)} damage.` : `${fmt(sp)} true RPM, cut to ${fmt(dmg)} damage.`;
  /* True RPM tracker: what the Battle Pass really read, next to what the game made of it. */
  let hits = []; try { hits = JSON.parse(localStorage.getItem('ll_hits') || '[]'); if (!Array.isArray(hits)) hits = []; } catch (e) {}
  const trueFrom = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return hits.filter(h => h.t >= d.getTime()); };
  function track(sp, dmg, pl) {
    if (pl === 2 || sp == null) return; hits.push({ sp, dmg, t: Date.now() }); hits = hits.slice(-300);
    try { localStorage.setItem('ll_hits', JSON.stringify(hits)); } catch (e) {} trueRender();
  }
  function trueRender() {
    const el = $('bTrue'); if (!el) return; const h = trueFrom(), l = h[h.length - 1]; $('bTrueNone').hidden = !!l; $('bTrueBox').hidden = !l; if (!l) return;
    $('bTrueRpm').textContent = fmt(l.sp); $('bTrueDmg').textContent = fmt(l.dmg); $('bTrueX').textContent = '×' + (l.dmg / l.sp).toFixed(2);
    $('bTrueSum').textContent = `Today in battle: ${h.length} rip${h.length === 1 ? '' : 's'} · true average ${fmt(h.reduce((a, x) => a + x.sp, 0) / h.length)} · true best ${fmt(Math.max(...h.map(x => x.sp)))}`;
    $('bTrueRows').innerHTML = h.slice(-10).reverse().map((x, i) => `<tr><td>${h.length - i}</td><td><b>${fmt(x.sp)}</b></td><td>${fmt(x.dmg)}</td><td>×${(x.dmg / x.sp).toFixed(2)}</td></tr>`).join('');
  }
  function gearSteps(v, B, mark) { const ps = B.parts || [[B.name || 'GEAR', B.dmg]]; ps.forEach(([l, k]) => { v *= k; mark(v, String(l).toUpperCase()); }); return v; }
  function burst(n) { const now = performance.now(); for (let i = 0; i < n; i++) A.sparks.push({ a: Math.random() * 6.28, v: .4 + Math.random() * .9, t0: now, c: Math.random() < .5 ? '#F2C98A' : '#FF9D3B' }); }

  /* ---------- 2D and 2.5D on canvas ---------- */
  const cv = $('bCanvas'), cx = cv.getContext('2d');
  let monFx = '';
  // the canvas is drawn at twice its old size so pixels stay sharp on a phone; all positions still use the 400-wide layout
  let DPR = Math.min(2, Math.max(1, Math.ceil(window.devicePixelRatio || 1)));
  function sprite(im, x, base, h, flip, alpha, fx, tilt) {
    if (!im) return;
    // new art is 512 tall with its feet on row 479 and 4x4 pixel blocks: drop the empty rows and keep every block a whole size
    if (im.naturalHeight === 512 || im.art512) { h *= 1.12; const b = Math.max(1, Math.round(h * DPR / 128)) / DPR; h = b * 128; base += h * 32 / 512; }
    const w = im.width * h / im.height; cx.save(); cx.globalAlpha = alpha == null ? 1 : alpha; if (fx) cx.filter = fx;
    cx.translate(x, base); if (tilt) cx.rotate(tilt * Math.PI / 180); if (flip) cx.scale(-1, 1); cx.drawImage(im, -w / 2, -h, w, h);
    cx.restore();
  }
  // the violet and cyan night tint goes on the background only, so fighters keep their drawn colours
  function nightTint(W, H) { cx.save(); cx.globalCompositeOperation = 'overlay'; const gr = cx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(122,92,255,.45)'); gr.addColorStop(.55, 'rgba(255,79,216,.18)'); gr.addColorStop(1, 'rgba(61,245,255,.3)'); cx.fillStyle = gr; cx.fillRect(0, 0, W, H); cx.restore(); }
  function layers(stage, W, H, sway) {
    if (!NEW.stages.includes(stage) || !IMG[`ly_${stage}_near`]) return false; const h = H, w = 2048 * h / 768;
    ['sky', 'far', 'mid', 'near'].forEach((l, i) => { const im = IMG[`ly_${stage}_${l}`]; if (im) cx.drawImage(im, Math.round((W - w) / 2 - sway * [.1, .35, .7, 1.1][i]), 0, w, h); }); return true;
  }
  function shadow(x, y, w) { cx.fillStyle = 'rgba(5,7,12,.5)'; cx.beginPath(); cx.ellipse(x, y, w, w * .22, 0, 0, 6.29); cx.fill(); }
  function stageImg(m) { return IMG['st_' + m.stage]; }
  function draw2d(now, m, W, H) {
    const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0B0E16'); g.addColorStop(1, '#1A2030'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    const st = stageImg(m);
    if (st) { if (m.stage === 'rooftop') cx.drawImage(st, 0, H - st.height * W / st.width * .8, W, st.height * W / st.width); else { const h = H * .78, w = st.width * h / st.height; cx.drawImage(st, (W - w) / 2, H - 34 - h, w, h); } }
    cx.fillStyle = '#101522'; cx.fillRect(0, H - 36, W, 36); cx.fillStyle = '#2E3A52'; cx.fillRect(0, H - 36, W, 2);
    if (!layers(m.stage, W, H, 0)) nightTint(W, H);
    const base = H - 22, hx = W * .27 + A.hx * W * .2, mx = W * .73 - A.ms * W * .18;
    const lift = A.airV * H * .3, bob = Math.sin(now / 260) * 5 * A.airV;
    shadow(hx, base, 34 * (1 - A.airV * .5)); shadow(mx, base, (m.boss ? 40 : 44) * (1 - A.airV * .5));
    sprite(heroImg(A.hero), hx, base - lift + bob, H * .56, !NEW.hero, A.ha);
    sprite(wornMon(m), mx, base - lift * .8 - bob, H * (m.boss ? .62 : .66), false, A.fade, monLook(), A.tilt);
    anchors = { mon: [mx / W, (base - lift * .8 - H * .6) / H], hero: [hx / W, (base - lift - H * .56) / H] };
    return [mx, base - H * .3];
  }
  function draw25(now, m, W, H) {
    const t = now / 1000, sway = Math.sin(t * .35) * 12, hor = H * .42;
    const g = cx.createLinearGradient(0, 0, 0, hor); g.addColorStop(0, '#05070c'); g.addColorStop(1, '#222B3E'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    cx.fillStyle = '#E8E4DC'; cx.fillRect(W * .82 - sway * .1, 22, 10, 10);
    const sk = IMG.st_skyline; if (sk) { const h = hor * .7, w = sk.width * h / sk.height; for (let x = -((sway * .2) % w) - w; x < W; x += w) { cx.globalAlpha = .55; cx.drawImage(sk, x, hor - h, w, h); } cx.globalAlpha = 1; }
    const st = m.stage === 'rooftop' || m.stage === 'skyline' ? IMG.st_corner : stageImg(m);
    if (st) { const h = hor * .95, w = st.width * h / st.height; cx.drawImage(st, (W - w) / 2 - sway * .5, hor - h + 6, w, h); }
    // perspective floor
    const fg = cx.createLinearGradient(0, hor, 0, H); fg.addColorStop(0, '#1A2030'); fg.addColorStop(1, '#2E3A52'); cx.fillStyle = fg; cx.fillRect(0, hor, W, H - hor);
    cx.strokeStyle = 'rgba(89,103,125,.45)'; cx.lineWidth = 1; const vx = W / 2 - sway;
    for (let i = -10; i <= 10; i++) { cx.beginPath(); cx.moveTo(vx + i * 8, hor); cx.lineTo(vx + i * 90, H); cx.stroke(); }
    for (let k = 1; k < 9; k++) { const y = hor + (H - hor) * Math.pow(k / 8, 1.8); cx.beginPath(); cx.moveTo(0, y); cx.lineTo(W, y); cx.stroke(); }
    const lamp = cx.createRadialGradient(W * .5 - sway, H * .78, 10, W * .5 - sway, H * .78, W * .5); lamp.addColorStop(0, 'rgba(255,157,59,.28)'); lamp.addColorStop(1, 'rgba(255,157,59,0)'); cx.fillStyle = lamp; cx.fillRect(0, hor, W, H - hor);
    if (!layers(m.stage, W, H, sway)) nightTint(W, H);
    // depth placement: monster further back, hero near the camera
    const mb = hor + (H - hor) * .42, hb = H - 14, mxp = W * .66 - sway * .6 - A.ms * W * .14, hxp = W * .3 - sway * 1.1 + A.hx * W * .22;
    const zoom = A.shake > .3 ? 1.04 : 1; cx.save(); if (zoom > 1) { cx.translate(mxp, mb); cx.scale(zoom, zoom); cx.translate(-mxp, -mb); }
    const lift = A.airV * H * .3, bob = Math.sin(now / 260) * 5 * A.airV;
    shadow(mxp, mb, 34 * (1 - A.airV * .5)); sprite(wornMon(m), mxp, mb - lift * .7 - bob, H * (m.boss ? .5 : .54), false, A.fade, monLook(), A.tilt);
    shadow(hxp, hb, 40 * (1 - A.airV * .5)); sprite(heroImg(A.hero), hxp, hb - lift + bob, H * .66, !NEW.hero, A.ha);
    cx.restore();
    const v = cx.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, W * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); cx.fillStyle = v; cx.fillRect(0, 0, W, H);
    anchors = { mon: [mxp / W, (mb - lift * .7 - H * .52) / H], hero: [hxp / W, (hb - lift - H * .62) / H] };
    return [mxp, mb - H * .25];
  }

  /* ---------- 3D with Three.js ---------- */
  let T = null, t3loading = false;
  function init3d() {
    if (T || t3loading) return; t3loading = true;
    const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    s.onload = () => { const base = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/', list = ['shaders/CopyShader.js', 'shaders/LuminosityHighPassShader.js', 'postprocessing/EffectComposer.js', 'postprocessing/ShaderPass.js', 'postprocessing/RenderPass.js', 'postprocessing/UnrealBloomPass.js'];
      const next = i => { if (i >= list.length) { t3loading = false; build3d(); return; } const e = document.createElement('script'); e.src = base + list[i]; e.onload = () => next(i + 1); e.onerror = () => { t3loading = false; build3d(); }; document.head.appendChild(e); };
      next(0); }; s.onerror = () => { t3loading = false; msg('3D view couldn’t load. Try 2.5D.'); }; document.head.appendChild(s);
  }
  function tex(im) { const t = new THREE.Texture(im); t.needsUpdate = true; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; return t; }
  const THEME = { oni: 0xFF9D3B, oniB: 0x6fa8ff, oniS: 0xb9a0ff, oniG: 0x8fdc5a, echo: 0xFF2A1A };
  function glowTex(inner, outer) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, inner); r.addColorStop(1, outer); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }
  function build3d() {
    const host = $('b3d'), r = new THREE.WebGLRenderer({ antialias: true, alpha: false }); r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setClearColor(0x05070c);
    host.appendChild(r.domElement);
    const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x05070c, 10, 30);
    const cam = new THREE.PerspectiveCamera(42, 1.6, .1, 120);
    const hemi = new THREE.HemisphereLight(0x59677D, 0x101522, .8); scene.add(hemi);
    const lamp = new THREE.PointLight(0xFF9D3B, 1.6, 16); lamp.position.set(0, 4.5, 1); scene.add(lamp);
    const rim = new THREE.DirectionalLight(0x8090b0, .35); rim.position.set(-4, 6, -8); scene.add(rim);
    // rooftop floor, slightly wet so the lamp catches it
    const fc = document.createElement('canvas'); fc.width = fc.height = 64; const f = fc.getContext('2d');
    f.fillStyle = '#1A2030'; f.fillRect(0, 0, 64, 64); f.fillStyle = '#222B3E'; f.fillRect(1, 1, 30, 30); f.fillRect(33, 33, 30, 30); f.fillStyle = '#161b28'; f.fillRect(33, 1, 30, 30); f.fillRect(1, 33, 30, 30);
    const ft = new THREE.CanvasTexture(fc); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(16, 16); ft.magFilter = THREE.NearestFilter;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), new THREE.MeshStandardMaterial({ map: ft, roughness: .45, metalness: .35 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
    // the cypher ring: an outer line and a slow pulsing inner glow
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xFF9D3B, transparent: true, opacity: .6 });
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.38, 64), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.y = .012; scene.add(ring);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(3.2, 48), new THREE.MeshBasicMaterial({ map: glowTex('rgba(255,157,59,.35)', 'rgba(255,157,59,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pool.rotation.x = -Math.PI / 2; pool.position.y = .015; scene.add(pool);
    // far skyline ring and the foe's street on curved panels behind it
    let sky = null;
    if (IMG.st_skyline) { const st = tex(IMG.st_skyline); st.wrapS = THREE.RepeatWrapping; st.repeat.set(5, 1);
      sky = new THREE.Mesh(new THREE.CylinderGeometry(26, 26, 8, 48, 1, true), new THREE.MeshBasicMaterial({ map: st, transparent: true, side: THREE.BackSide, fog: false, color: 0x9aa4b8 })); sky.position.y = 3.2; scene.add(sky); }
    const streets = [];
    ['corner', 'alley', 'boulevard'].forEach((k, i) => { const im = IMG['st_' + k]; if (!im) return; const t = tex(im), w = 12, h = w * im.height / im.width;
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, color: 0x7a8090 })); const a = -0.9 + i * 0.9, R = 15;
      pl.position.set(Math.sin(a) * R, h / 2 - .2, -Math.cos(a) * R); pl.lookAt(0, h / 2, 0); scene.add(pl); streets.push(pl); });
    // moon with halo
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(232,228,220,1)', 'rgba(232,228,220,0)'), fog: false, transparent: true, depthWrite: false })); moon.scale.set(5, 5, 1); moon.position.set(-10, 13, -22); scene.add(moon);
    // searchlights sweeping the sky
    const beams = [-1, 1].map(sd => { const g = new THREE.ConeGeometry(1.6, 26, 20, 1, true); g.translate(0, -13, 0); const b = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xE8E4DC, transparent: true, opacity: .05, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      const piv = new THREE.Object3D(); piv.position.set(sd * 14, -1, -18); piv.add(b); scene.add(piv); return piv; });
    // rooftop props
    const pm = new THREE.MeshStandardMaterial({ color: 0x2E3A52, roughness: .7, metalness: .2 });
    [[-6, -4, 1.4, 1, 1.2], [6.5, -3, 1, 1.6, 1], [-4.5, 5, 2, .8, 1], [5, 5, 1.2, 1.2, 1.2], [-8, 1, .3, 3.4, .3], [8.5, 2, .3, 2.8, .3]].forEach(([x, z, w, h, d]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), pm); b.position.set(x, h / 2, z); scene.add(b); });
    [[-8, 3.5, 1], [8.5, 2.9, 2]].forEach(([x, y, z]) => { const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,42,26,1)', 'rgba(255,42,26,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); l.scale.set(.7, .7, 1); l.position.set(x, y, z); scene.add(l); });
    // embers / ash rising through the night
    const N = 260, eg = new THREE.BufferGeometry(), ep = new Float32Array(N * 3), ev = [];
    for (let i = 0; i < N; i++) { ep[i * 3] = (Math.random() - .5) * 26; ep[i * 3 + 1] = Math.random() * 10; ep[i * 3 + 2] = (Math.random() - .5) * 26; ev.push(.3 + Math.random() * .7); }
    eg.setAttribute('position', new THREE.Float32BufferAttribute(ep, 3));
    const embers = new THREE.Points(eg, new THREE.PointsMaterial({ color: 0xFF9D3B, size: .09, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(embers);
    const mkCard = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .4, side: THREE.DoubleSide })); scene.add(m); return m; };
    const blob = () => { const s = new THREE.Mesh(new THREE.CircleGeometry(.6, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .5 })); s.rotation.x = -Math.PI / 2; s.position.y = .02; scene.add(s); return s; };
    const sparkGeo = new THREE.BufferGeometry(); sparkGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(60 * 3), 3));
    const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: 0xF2C98A, size: .14, blending: THREE.AdditiveBlending, transparent: true })); scene.add(sparks);
    T = { r, scene, cam, hemi, hero: mkCard(), mon: mkCard(), hs: blob(), ms: blob(), sparks, texCache: new Map(), lamp, ringMat, pool, sky, beams, embers, ev, streets,
      cp: new THREE.Vector3(6, 2.2, 6), ct: new THREE.Vector3(0, 1.1, 0), fov: 42, roll: 0, shot: '', cutAt: 0, idleShot: 0, idleAt: 0, bolt: 0, nextBolt: performance.now() + 5000 };
    // bloom: bright things (ring, beacons, embers, moon, energy) bleed light like real glow
    try { if (THREE.EffectComposer && THREE.UnrealBloomPass) { const comp = new THREE.EffectComposer(r); comp.addPass(new THREE.RenderPass(scene, cam));
      const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(400, 250), .8, .55, .5); comp.addPass(bloom); T.comp = comp; T.bloom = bloom; } } catch (e) { T.comp = null; }
    resize3d();
  }
  function setCard(card, im, h, flip) {
    if (!im) return; let t = T.texCache.get(im); if (!t) { t = tex(im); T.texCache.set(im, t); }
    if (card.material.map !== t) { card.material.map = t; card.material.needsUpdate = true; }
    const w = h * im.width / im.height; card.scale.set(flip ? -w : w, h, 1);
  }
  function resize3d() { if (!T) return; const host = $('bStage'), w = host.clientWidth, h = host.clientHeight; T.r.setSize(w, h); if (T.comp) { T.comp.setSize(w, h); T.bloom.setSize(w, h); } T.cam.aspect = w / h; T.cam.updateProjectionMatrix(); }
  // The director: picks a shot from what's happening. Action shots cut hard; idle shots drift.
  function direct(now, hx, mx) {
    const t = now / 1000, V = (x, y, z) => new THREE.Vector3(x, y, z);
    let shot, pos, tgt, fov, roll = 0;
    if (A.hero === 'walk' || A.hero === 'attack') { shot = 'charge'; pos = V(hx - 2.2, .9, 2.4); tgt = V(mx, 1.5, 0); fov = 36; roll = .04; }
    else if (A.mon === 'hurt' && A.shake > .25) { shot = 'impact'; pos = V(mx - 1.6, 1.4 + Math.sin(t * 40) * .03, 2.3); tgt = V(mx, 1.6, 0); fov = 28; roll = -.07; }
    else if (A.mon === 'attack') { shot = 'reverse'; pos = V(mx + 2, 1.8, -2.6); tgt = V(hx, 1.2, 0); fov = 40; roll = .03; }
    else if (A.hero === 'hurt' && !(fight && fight.over)) { shot = 'hit'; pos = V(hx + .6, .8, 2.3); tgt = V(hx, 1.3, 0); fov = 32; roll = -.05; }
    else if (fight && fight.over && fight.result === 'win') { shot = 'victory'; const a = t * .45; pos = V(hx + Math.sin(a) * 3, .6, Math.cos(a) * 3); tgt = V(hx, 1.6, 0); fov = 38; }
    else if (fight && fight.over) { shot = 'defeat'; pos = V(hx - .5, 4.5, 3); tgt = V(hx, .6, 0); fov = 34; }
    else {
      if (now - T.idleAt > 7000) { T.idleShot = (T.idleShot + 1) % 4; T.idleAt = now; }
      shot = 'idle' + T.idleShot;
      if (T.idleShot === 0) { const a = -0.55 + Math.sin(t * .2) * .4; pos = V(Math.sin(a) * 7.6, 2.3, Math.cos(a) * 7.6); tgt = V(0, 1.2, 0); fov = 42; }
      else if (T.idleShot === 1) { pos = V(7 + Math.sin(t * .3), 6.5, 7); tgt = V(0, .9, 0); fov = 30; }
      else if (T.idleShot === 2) { pos = V(-1 + Math.sin(t * .25) * 2.5, .45, 5.6); tgt = V(0, 1.5, 0); fov = 50; roll = .02; }
      else { pos = V(hx - 1.4, 1.5, -2.2); tgt = V(mx, 1.6, .5); fov = 44; }
    }
    const action = !shot.startsWith('idle');
    if (shot !== T.shot) { if (action && shot !== 'victory') { T.cp.copy(pos); T.ct.copy(tgt); T.fov = fov + 6; T.roll = roll; } T.shot = shot; T.cutAt = now; }
    const k = action ? .14 : .025;
    T.cp.lerp(pos, k); T.ct.lerp(tgt, k); T.fov += (fov - T.fov) * (action ? .2 : .03); T.roll += (roll - T.roll) * .1;
    T.cam.position.copy(T.cp); T.cam.fov = T.fov; T.cam.updateProjectionMatrix(); T.cam.lookAt(T.ct); T.cam.rotateZ(T.roll);
    $('bStage').classList.toggle('cine', action);
  }
  function draw3d(now, m) {
    if (!T) return; const t = now / 1000;
    const hx = -1.6 + A.hx * 1.7, mx = 1.6 - A.ms * 1.4;
    direct(now, hx, mx);
    const col = THEME[m.id] || 0xFF9D3B;
    setCard(T.hero, heroImg(A.hero), 2.3, true); setCard(T.mon, poseImg(m), m.boss ? 2.6 : 2.8, false);
    { const lf = A.airV * 1.6, bb = Math.sin(now / 260) * .06 * A.airV; T.hero.position.set(hx, T.hero.scale.y / 2 + lf + bb, .2); T.mon.position.set(mx, T.mon.scale.y / 2 + lf * .8 - bb, -.2); } T.hero.material.opacity = A.ha; T.hero.material.transparent = true;
    T.mon.material.opacity = A.fade; T.mon.material.alphaTest = A.fade < 1 ? 0 : .4; T.hs.position.x = hx; T.ms.position.x = mx;
    T.mon.rotation.z = -(A.tilt || 0) * Math.PI / 180; [T.hero, T.mon].forEach(c => { c.rotation.y = Math.atan2(T.cam.position.x - c.position.x, T.cam.position.z - c.position.z); });
    // lighting, ring and embers take the foe's colour
    T.lamp.color.setHex(col); T.ringMat.color.setHex(col); T.embers.material.color.setHex(col);
    T.lamp.intensity = 1.5 + Math.sin(t * 3) * .15 + (A.flash > .3 ? 1.6 : 0) + (A.shake > .3 ? .8 : 0);
    T.ringMat.opacity = .45 + Math.sin(t * 2) * .15; T.pool.material.opacity = .7 + Math.sin(t * 1.3) * .3;
    // lightning: rare, sudden
    if (now > T.nextBolt) { T.bolt = 1; T.nextBolt = now + 6000 + Math.random() * 9000; }
    T.bolt *= .86; T.hemi.intensity = .8 + T.bolt * 2.2 * (Math.random() < .6 ? 1 : .3);
    if (T.sky) { T.sky.rotation.y = t * .01; T.sky.material.color.setScalar(.6 + T.bolt * .9); }
    T.beams.forEach((b, i) => { b.rotation.z = Math.sin(t * .35 + i * 2) * .45 + (i ? -.2 : .2); b.rotation.x = Math.cos(t * .27 + i) * .25; });
    const ep = T.embers.geometry.attributes.position, ea = ep.array;
    for (let i = 0; i < T.ev.length; i++) { ea[i * 3 + 1] += T.ev[i] * .012; ea[i * 3] += Math.sin(t + i) * .004; if (ea[i * 3 + 1] > 10) { ea[i * 3 + 1] = 0; ea[i * 3] = (Math.random() - .5) * 26; ea[i * 3 + 2] = (Math.random() - .5) * 26; } }
    ep.needsUpdate = true;
    const pos = T.sparks.geometry.attributes.position, ar = pos.array;
    for (let i = 0; i < 60; i++) { const p = A.sparks[i]; if (p) { const k = (now - p.t0) / 1000; ar[i * 3] = mx + Math.cos(p.a) * p.v * k * 2.4; ar[i * 3 + 1] = 1.5 + Math.sin(p.a) * p.v * k * 2.4 - k * k * 2; ar[i * 3 + 2] = Math.sin(p.a * 3) * .6; } else { ar[i * 3 + 1] = -9; } }
    pos.needsUpdate = true;
    if (T.comp) { T.bloom.strength = .75 + A.flash * 1.6 + A.shake * .5 + (fight && fight.ssj ? .5 : 0) + (fight && fight.chain ? .3 : 0); T.comp.render(); } else T.r.render(T.scene, T.cam);
    const pr = v => { v.project(T.cam); return [(v.x + 1) / 2, (1 - v.y) / 2]; };
    anchors = { mon: pr(new THREE.Vector3(mx, T.mon.scale.y + .2 + A.airV * 1.3, -.2)), hero: pr(new THREE.Vector3(hx, T.hero.scale.y + .2 + A.airV * 1.6, .2)) };
  }

  /* ---------- main loop ---------- */
  // HIT-STOP: on a big rip the foe goes white, the picture holds for a moment, then everything shakes loose
  let stopAt = 0, stopTo = 0, held = false;
  function hitStop(ms) { if (document.documentElement.dataset.calm === 'on') return; stopAt = performance.now(); stopTo = stopAt + ms; held = false; $('bStage').classList.add('stopped'); setTimeout(() => { $('bStage').classList.remove('stopped'); A.shake = Math.max(A.shake, 2); }, ms); }
  // phase and heavy-hit art replace the pose, and the game's own cracks and colour filters, only where that art exists
  const phaseArt = m => fight && fight.boss && fight.phase > 1 && A.mon === 'idle' && newArt(m, 'phase' + fight.phase) ? IMG[m.set + 'phase' + fight.phase] : null;
  const poseImg = m => phaseArt(m) || (A.mon === 'hurt' && A.heavy && IMG[m.set + 'hurt_heavy']) || monImg(m, A.mon);
  const wornMon = m => { const im = poseImg(m); if (phaseArt(m)) return im; return window.LLLoot && fight && !fight.rush && !fight.g && !fight.os && mode !== 'rhythm' && fight.max ? LLLoot.worn(im, LLLoot.wearAt(fight.hp / fight.max)) : im; };
  const monLook = () => performance.now() < stopTo ? 'brightness(0) invert(1)' : NEW.foes[(MON[fight ? fight.mi : sel] || {}).id] ? '' : monFx;
  // an older phone that can't keep up goes back to the normal size by itself
  let slowN = 0, lastF = 0;
  function pacing(now) { const d = now - lastF; lastF = now; if (DPR === 1 || d > 250) return; slowN = Math.max(0, slowN + (d > 27 ? 1 : -1)); if (slowN > 90) { DPR = 1; slowN = 0; } }
  function frame(now) {
    requestAnimationFrame(frame);
    if (performance.now() < stopTo) { if (held) return; held = true; }
    const sec = $('tab-battle'); if (!sec || sec.hidden || !ready) return;
    while (A.q.length && A.q[0][0] <= now) A.q.shift()[1]();
    pacing(now); tick(now); const G = gT;
    if (rush) { if (rush.fever && rush.fever < now) { rush.fever = 0; FX() && FX().ascend(false); } if ((now | 0) % 6 === 0) rHud(); }
    // full-screen while fighting; keep the canvas's drawing size matched to its new shape
    $('tab-battle').classList.toggle('infight', !!((fight && !fight.over) || (window.LLLoot && LLLoot.busy()) || gaunt || rush || os || rh || (fight && (fight.brace || fight.chain || fight.ssj))));
    if (cv.clientWidth) { if (cv.width !== 400 * DPR) cv.width = 400 * DPR; const want = Math.round(400 * DPR * cv.clientHeight / cv.clientWidth); if (want > 100 && Math.abs(cv.height - want) > 2) cv.height = want; }
    if (fight && fight.ssj) { const S = fight.ssj, left = S.until - G; $('bBraceBar').style.left = Math.min(100, (G - S.start) / ASC_MS * 100) + '%';
      $('bBrace').querySelector('b').textContent = 'BANKAI BURST · ' + Math.max(0, Math.ceil(left / 1000)) + 's'; $('bBraceSec').textContent = '';
      if (left <= 0) ascendEnd(false); }
    if (fight && fight.brace) { const b = fight.brace, left = b.until - G, k = 1 - left / BRACE_MS;
      $('bBraceBar').style.width = Math.min(100, b.total / b.need * 100) + '%'; $('bBraceSec').textContent = Math.max(0, Math.ceil(left / 1000)) + 's' + (A.loaded ? ' · SLOW-MO' : '');
      // keep it alive: the foe sways and surges, the camera creeps in and rolls, a heartbeat quickens
      if (A.mon !== 'hurt') { A.mx = .25 + .18 * Math.sin(now / 170) + .25 * k; A.mon = 'attack'; }
      A.zoom = Math.max(A.zoom, .18 + .45 * k + .05 * Math.sin(now / 240)); A.rot = Math.sin(now / 650) * (2 + 3 * k);
      if (anchors && anchors.mon) { A.zx += ((anchors.mon[0] + .3) / 2 - A.zx) * .05; A.zy += (.55 - A.zy) * .05; }
      if (G - b.beat > 1000 - 650 * k) { b.beat = G; LL.beep(95, .09); A.shake = Math.max(A.shake, .15 + .3 * k); }
      [3, 2, 1].forEach(q => { if (left <= q * 1000 && !b.said[q]) { b.said[q] = 1; LL.beep(660, .12); LL.say(String(q)); } });
      if (left <= 0) braceFinish(false); }
    if (rh && rh.t) { const b = rh.t, toStrike = b.strike - G, tot = b.until - b.start; $('bBraceBar').style.left = Math.min(100, (G - b.start) / tot * 100) + '%';
      const inWin = Math.abs(toStrike) <= RH_WIN; $('bBrace').classList.toggle('now', inWin); $('bBraceSec').textContent = inWin ? 'NOW!' : toStrike > 0 ? Math.ceil(toStrike / 1000) + '…' : '';
      [3, 2, 1].forEach(k => { if (toStrike <= k * 1000 && !b.said[k]) { b.said[k] = 1; LL.beep(660, .1); LL.say(String(k)); } });
      if (toStrike <= 0 && !b.said.now) { b.said.now = 1; LL.beep(TONE[rh.pat[rh.i]] * 2, .3); LL.say('Now ' + TNAME[rh.pat[rh.i]]); }
      if (G > b.until) { rh.t = null; rh.res[rh.i] = 'miss'; rh.misses++; pop('MISS', 'too late', 'hero'); LL.beep(180, .2); rhNext(); } }
    const tm = fight && fight.chain && fight.chain.t;
    if (tm) { const b = tm, toStrike = b.strike - G, tot = b.until - b.start;
      $('bBraceBar').style.left = Math.min(100, (G - b.start) / tot * 100) + '%';
      const inWin = Math.abs(toStrike) <= WIN_MS; $('bBrace').classList.toggle('now', inWin);
      $('bBraceSec').textContent = inWin ? 'NOW!' : toStrike > 0 ? Math.ceil(toStrike / 1000) + '…' : '';
      [3, 2, 1].forEach(k => { if (toStrike <= k * 1000 && !b.said[k]) { b.said[k] = 1; LL.beep(660, .12); LL.say(String(k)); } });
      if (toStrike <= 0 && !b.said.now) { b.said.now = 1; LL.beep(1250, .3); LL.say('Now'); }
      if (G > b.until) chainResolve(null); }
    { const mm = MON[fight ? fight.mi : sel], face = 'battle/' + mm.set.replace('_', '') + '_face_' + (A.mon === 'hurt' ? 'hurt' : A.mon === 'attack' ? 'attack' : 'idle') + '.webp', fp = $('bFoePor'); if (fp && fp.getAttribute('src') !== face) fp.setAttribute('src', face); if (fp) fp.style.transform = newArt(mm, 'faces') ? 'none' : ''; }
    A.ms = (A.ms || 0) + (A.mx - (A.ms || 0)) * .3; A.tilt = Math.abs(A.tilt || 0) < .1 ? 0 : A.tilt * (A.heavy ? .965 : .93);
    A.airV += (A.air - A.airV) * .07; A.shake *= .9; A.flash *= .9; if (fight && fight.over && fight.result === 'win') A.fade = Math.max(0, A.fade - .02);
    const m = MON[fight ? fight.mi : sel], stage = $('bStage');
    const sx = (Math.random() - .5) * 10 * A.shake, sy = (Math.random() - .5) * 6 * A.shake;
    stage.style.transform = `translate(${sx}px,${sy}px)`;
    A.zoom *= .93; A.rot *= .9; { const tf = A.zoom > .005 || Math.abs(A.rot) > .05 ? `scale(${1 + A.zoom * .28}) rotate(${A.rot}deg)` : '', org = `${A.zx * 100}% ${A.zy * 100}%`;
      [cv, $('b3d'), $('bVfx'), $('bGlow')].forEach(el => { if (el) { el.style.transformOrigin = org; el.style.transform = tf; } }); }
    $('bFlash').style.opacity = A.flash * .6;
    A.sparks = A.sparks.filter(p => now - p.t0 < 1100);
    if (view === '3d') { cv.hidden = true; $('b3d').hidden = false; if (!T) init3d(); else draw3d(now, m); return; }
    cv.hidden = false; $('b3d').hidden = true;
    const W = 400, H = cv.height / DPR; cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.imageSmoothingEnabled = false;
    const [px, py] = view === '2d' ? draw2d(vT, m, W, H) : draw25(vT, m, W, H);
    A.sparks.forEach(p => { const k = (now - p.t0) / 1000; cx.fillStyle = p.c; cx.fillRect(px + Math.cos(p.a) * p.v * k * 120, py + Math.sin(p.a) * p.v * k * 120 + k * k * 120, 4, 4); });
  }
  requestAnimationFrame(frame);
  addEventListener('resize', resize3d);
  { const n = document.createElement('canvas'); n.width = n.height = 128; const g = n.getContext('2d'), d = g.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); try { document.querySelector('#tab-battle .grain').style.backgroundImage = `url(${n.toDataURL()})`; } catch (e) {} }

  /* ---------- wiring ---------- */
  function setView(v) { view = v; LL.cfg.bview = v; LL.saveCfg(); document.querySelectorAll('#bView button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); if (v === '3d') { init3d(); setTimeout(resize3d, 50); } }
  $('bView').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) setView(b.dataset.v); });
  $('bMons').addEventListener('click', e => { const b = e.target.closest('[data-mi]'); if (!b || b.disabled) return; sel = +b.dataset.mi; if (!fight || fight.over) { fight = null; A.fade = 1; A.hero = 'idle'; } renderList(); hud(); msg(MON[sel].note); });
  $('bMovesBtn').onclick = () => { const mv = document.querySelector('#bCombo .moves'); mv.hidden = !mv.hidden; };
  // leave whatever is running and get the menus back
  $('bLeave').onclick = () => { if (rush) rFinish(); if (gaunt) clearTimeout(gaunt.tmr);
    if (fight && fight.brace) { fight.brace = null; } if (fight && fight.ssj) { fight.ssj = null; } FX() && (FX().ascend(false), FX().aura(false), FX().foeAura && FX().foeAura(false));
    run = null; gaunt = null; rush = null; os = null; rh = null; fight = null; bzReset(); monFx = ''; if (window.LLMusic && LLMusic.boss) LLMusic.boss(0); $('bBrace').hidden = true; Object.assign(A, { hero: 'idle', mon: 'idle', hx: 0, mx: 0, fade: 1, q: [], air: 0 });
    $('bStart').textContent = mode === 'run' ? 'Begin run' : mode === 'gauntlet' ? 'Begin gauntlet' : mode === 'rush' ? 'Start rush' : mode === 'oneshot' ? 'Begin duel' : mode === 'rhythm' ? 'Start rhythm' : mode === 'boss' ? 'Face the boss' : 'Fight'; renderList(); hud(); msg('Left the fight. Pick a mode or a foe.'); };
  $('bLimit').onclick = limitStart; $('bAscend').onclick = ascendStart;
  $('bAim').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; aim = b.dataset.a; LL.beep(800, .05); aimUI(); });
  $('bMusic').onclick = () => { if (window.LLMusic) LLMusic.toggle(); };
  $('bStart').onclick = () => { if (mode === 'rhythm') { rh = null; $('bStart').textContent = 'Restart'; rhStart(); return; } if (mode === 'oneshot') { os = null; osStart(); return; } if (mode === 'rush') { if (rush) rFinish(); else rStart(); return; } if (mode === 'gauntlet') { if (gaunt) clearTimeout(gaunt.tmr); gaunt = null; start(); renderList(); return; } if (!run && fight && fight.over && fight.result === 'win' && MON[fight.mi + 1]) sel = fight.mi + 1; start(); renderList(); $('bStart').textContent = 'Restart'; };
  $('bMode').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; mode = b.dataset.m; run = null; fight = null; syncLevel(); if (gaunt) clearTimeout(gaunt.tmr); gaunt = null; if (rush) { rush = null; FX() && FX().ascend(false); } os = null; rh = null; monFx = ''; FX() && FX().foeAura && FX().foeAura(false); if (window.LLMusic && LLMusic.boss) LLMusic.boss(0); $('bBrace').hidden = true; A.fade = 1; A.hero = 'idle'; $('bPick').hidden = true; $('bStart').hidden = false; $('bStart').textContent = mode === 'run' ? 'Begin run' : mode === 'gauntlet' ? 'Begin gauntlet' : mode === 'rush' ? 'Start rush' : mode === 'oneshot' ? 'Begin duel' : mode === 'rhythm' ? 'Start rhythm' : mode === 'boss' ? 'Face the boss' : 'Fight';
    document.querySelectorAll('#bMode button').forEach(x => x.classList.toggle('on', x === b)); if (mode === 'run') sel = 0; renderList(); hud();
    msg(mode === 'boss' ? 'Boss: pick a foe you’ve unlocked. It has 2.5× HP and can’t be skipped past a phase. At half health it transforms: new look, new music, and a new rule (Stone Skin, Shifting Core or Frenzy). At 20% it makes a Last Stand where every rip must beat the one before. Double aurora if you win.' : mode === 'rhythm' ? sc('Rhythm: the foe beats out a pattern of soft, medium and hard. Then it’s your turn: rip each one back on its beat. Soft is under 7,000, medium 7,000 to 9,499, hard 9,500 and up. On the beat with the right power is Perfect; right power off the beat is Good; wrong power is a miss. Three misses ends it. Patterns grow each round.') : mode === 'oneshot' ? 'One Shot: one hit, one shot, one kill. Each foe has a spirit number. You get one rip. Beat its number and it falls in a single strike; fall short and you are cut down. Win and the next duel is stronger. Load, breathe, be still, then put everything into one.' : mode === 'rush' ? 'Rush: rip nonstop. No turns, no counters, no waiting. Every rip hits, foes keep coming, and the chain multiplier climbs as long as you rip again within 15 seconds. Every 5 in a row sets off a 12-second Fever at double damage.' : mode === 'gauntlet' ? `The Gauntlet: seven foes, each holding a 1,000-wide range that can sit anywhere between 4,500 and 12,000, like 6,230 to 7,230. Every gauntlet is different. Land inside the range to break through; dead centre scores most. Three hearts. This one trains control, not power.` : mode === 'run' ? 'A run: face each foe in turn. Between stages, choose a relic that bends the rules. Foes grow stronger each stage. One run ends when your hearts do.' : `Choose a foe. ${MON[sel].why}`); });
  $('bManual').addEventListener('submit', e => { e.preventDefault(); const v = +$('bIn').value; if (!(v > 0 && v < 30000)) return; if (!$('bPick').hidden) { msg('Choose a relic first, then launch.'); return; } if (mode !== 'rush' && (!fight || (fight.over && !fight.brace && !fight.chain && !fight.ssj))) start(); LL.afterLaunch(LL.addShot(v, { src: 'manual' })); $('bIn').value = ''; });
  window.LLBattle = {
    // used by the online team boss, so both modes share the same foes, hits and records
    foes: BASES, sc, level: () => LV, react: tier, unlocked, ledger, gearSteps, track, phases: { two: PH2, last: PH3 },
    stackOn(el, sp, parts, dmg, note, left) { stack(sp, parts, dmg, note, el, left); },
    teamWin(i, launches, extra = 0) { const m = MON[i], coins = m.reward * 2 + extra; LL.cfg.wins = [...wins(), { m: m.id, t: Date.now(), coins, launches, run: false, team: true }]; LL.cfg.bossWins = (LL.cfg.bossWins || 0) + 1; LL.saveCfg(); LL.refreshGame(true); renderList(); return coins; },
    render() { syncLevel(); if (window.LLMusic) LLMusic.label(); trueRender(); renderList(); hud(); setView(view); if (!fight) msg(`Pick a monster and tap Fight. Every real launch is an attack: your launch power is the damage. ${MON[sel].note}`); },
    onLaunch(s, isPB) { const sec = $('tab-battle'); if (!sec || sec.hidden || s.warm) return; if (!$('bPick').hidden) { msg('Choose a relic first, then launch.'); return; }
      if (mode === 'gauntlet') { if (!fight || fight.over || !fight.g) start(); gauntHit(s.sp); return; }
      if (mode === 'rush') { rushHit(s.sp); return; }
      if (mode === 'oneshot') { osHit(s.sp); return; }
      if (mode === 'rhythm') { rhHit(s.sp); return; } if (fight && fight.brace) { braceAdd(s.sp); return; } if (fight && fight.chain) { chainResolve(s.sp); return; } if (fight && fight.ssj) { ssjHit(s.sp); return; } if (!fight || fight.over) start(); hit(s.sp, isPB); },
    anchors() { return anchors; }, air() { return A.airV; }, timeScale() { return A.ts; }, onLoad,
    state() { return fight && !fight.over ? 'fight' : fight && fight.result === 'win' ? 'win' : 'idle'; },
    onLaunch2(s) { const sec = $('tab-battle'); if (!sec || sec.hidden || s.warm) return;
      if (mode === 'oneshot') { if (!os || !os.vs) vsStart(); return vsHit(s.sp, 2); }
      if (mode === 'rush') return rushHit(s.sp, 2);
      this.onLaunch(s, false); },
    mode: () => mode, get fight() { return fight; },
    phase() { return fight && fight.boss && !fight.over ? fight.phase : 0; },
    play(m) { const b = document.querySelector(`#bMode [data-m="${m}"]`); if (b) b.click(); },
    quick() { const i = MON.map((_, k) => k).filter(unlocked).pop(); sel = i; start(); }
  };
})();
