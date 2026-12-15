/* Launch Logger · Battle mode. Your real launch power is your attack damage.
   Art: Grei and the oni from Soulshore Tactics (Grei's own ChatGPT sprite sheets); stages from the Afterlight kit.
   Three views share one fight: 2D side-on, 2.5D (HD-2D style depth), 3D (Three.js arena with billboard sprites). */
(() => {
  const LL = window.LL; if (!LL) return;
  const $ = id => document.getElementById(id);
  const fmt = n => Math.round(n).toLocaleString('en-US');
  // Each foe is a real thing people stand against. Shown as symbols, never as the people it harms.
  const MON = [
    { id: 'oni', name: 'Cruelty', set: 'oni_', hp: 20000, turns: 4, guard: 6000, reward: 40, stage: 'corner', note: 'Strikes back at launches under 6,000.', why: 'The small, everyday meanness that tells itself it’s only a joke.' },
    { id: 'oniB', name: 'The Silence', set: 'oniB_', hp: 30000, turns: 4, guard: 7500, armor: 1000, reward: 60, stage: 'alley', note: 'Thick hide: every hit loses 1,000. Strikes back under 7,500.', why: 'For everyone who was hurt behind a closed door and told to keep quiet. Abuse lives on silence.' },
    { id: 'oniS', name: 'The Chain', set: 'oniS_', hp: 36000, turns: 4, guard: 8500, evade: 7000, reward: 90, stage: 'skyline', note: 'Slips past launches under 7,000. Strikes back under 8,500.', why: 'Slavery, trafficking, every system that owns a person. It is older than any of us and it is still here.' },
    { id: 'oniG', name: 'Hatred', set: 'oniG_', hp: 45000, turns: 5, guard: 9000, armor: 1500, reward: 130, stage: 'boulevard', note: 'Armoured: every hit loses 1,500. Strikes back under 9,000.', why: 'Contempt for people because of who they are. It spreads like poison, one shrug at a time.' },
    { id: 'echo', name: 'Old Wounds', set: 'echo_', hp: 52000, turns: 5, guard: 9500, half: 9500, reward: 220, stage: 'rooftop', boss: 1, note: 'Launches under 9,500 only do half. Strikes back under 9,500.', why: 'Your own shadow, made of what happened to you. You can’t delete it. You can stop letting it lead.' }
  ];
  // Roguelike run: relics picked between stages change the rules.
  const RELICS = [
    { id: 'heart', name: 'Iron Will', d: '+1 heart for the rest of the run.' },
    { id: 'blade', name: 'Ember Edge', d: 'Every hit does 15% more.' },
    { id: 'mom', name: 'Momentum', d: 'Each launch adds 600 to the next one’s damage. Resets when you’re hit.' },
    { id: 'steady', name: 'Steady Hand', d: 'Within 400 of your last launch: ×1.3 damage.' },
    { id: 'ward', name: 'Ward', d: 'Block the first strike back in each stage.' },
    { id: 'focus', name: 'Focus', d: 'Critical hits start 1,000 lower.' },
    { id: 'patience', name: 'Patience', d: '+1 launch per stage.' },
    { id: 'venge', name: 'Vengeance', d: 'After you’re hit, your next launch does double.' },
    { id: 'echo', name: 'Afterimage', d: '25% of every hit lands a second time.' },
    { id: 'pierce', name: 'Pierce', d: 'Ignore armour and half-damage walls.' }
  ];
  const POSE = { idle: 'idle', attack: 'attack', hurt: 'hurt', walk: 'walk' };
  const IMG = {};
  const load = (k, src) => new Promise(r => { const im = new Image(); im.onload = () => { IMG[k] = im; r(); }; im.onerror = r; im.src = src; });
  const files = ['hero_idle', 'hero_cast', 'hero_hurt', 'hero_walk', 'por_neutral', 'por_determined', 'por_hurt', 'por_smile'];
  MON.forEach(m => ['idle', 'attack', 'hurt', 'walk'].forEach(p => files.push(m.set + (m.id === 'echo' && p === 'attack' ? 'cast' : p))));
  Promise.all(files.map(f => load(f, 'battle/' + f + '.webp')).concat(['rooftop', 'skyline', 'corner', 'alley', 'boulevard'].map(f => load('st_' + f, 'sprites/' + f + '.png')))).then(() => { ready = true; });
  let ready = false, sel = 0, fight = null, view = (LL.cfg.bview) || '25d', mode = 'hunt', run = null;
  const A = { hero: 'idle', mon: 'idle', hx: 0, mx: 0, shake: 0, flash: 0, fade: 1, sparks: [], q: [] };
  const wins = () => LL.cfg.wins || [];
  const unlocked = i => i === 0 || wins().some(w => w.m === MON[i - 1].id);
  const monImg = (m, p) => IMG[m.set + (m.id === 'echo' && p === 'attack' ? 'cast' : p)];
  const heroImg = p => IMG['hero_' + ({ idle: 'idle', attack: 'cast', hurt: 'hurt', walk: 'walk', win: 'cast' }[p] || 'idle')];

  /* ---------- fight logic ---------- */
  const has = id => run && run.relics.includes(id);
  function foe() { const m = MON[fight ? fight.mi : sel]; if (!run) return m; const k = 1 + .12 * (run.stage - 1); return { ...m, hp: Math.round(m.hp * k / 1000) * 1000, turns: m.turns + (has('patience') ? 1 : 0) }; }
  function start() {
    if (mode === 'run' && !run) { run = { stage: 1, relics: [], hearts: 3, coins: 0, last: 0, mom: 0, venge: false }; }
    if (mode === 'run') sel = (run.stage - 1) % MON.length;
    else if (!unlocked(sel)) return;
    const m = foe();
    fight = { mi: sel, hp: m.hp, max: m.hp, turns: m.turns, turn: 0, hearts: run ? run.hearts : 3, over: false, result: null, log: [], warded: false };
    Object.assign(A, { hero: 'idle', mon: 'idle', hx: 0, mx: 0, fade: 1, q: [] });
    msg(`${run ? 'Stage ' + run.stage + '. ' : ''}${m.name} stands before you. ${m.why} ${m.note}`);
    LL.say((run ? 'Stage ' + run.stage + '. ' : '') + m.name);
    hud(); portrait('determined'); $('bPick').hidden = true;
  }
  function hit(sp, isPB) {
    if (!fight || fight.over) return false;
    const m = foe(); let dmg = sp, tag = '';
    const critAt = Math.max(LL.cfg.goal || 10000, 10000) - (has('focus') ? 1000 : 0);
    if (m.evade && sp < m.evade && !has('pierce')) { dmg = 0; tag = 'MISS'; }
    else {
      if (run && run.mom) dmg += run.mom;
      if (isPB) { dmg *= 1.5; tag = 'OVERDRIVE'; } else if (sp >= critAt) { dmg *= 1.25; tag = 'CRITICAL'; }
      if (has('steady') && run.last && Math.abs(sp - run.last) <= 400) { dmg *= 1.3; tag = tag || 'STEADY'; }
      if (has('venge') && run.venge) { dmg *= 2; tag = 'VENGEANCE'; run.venge = false; }
      if (has('blade')) dmg *= 1.15;
      if (has('echo')) dmg *= 1.25;
      if (m.half && sp < m.half && !has('pierce')) { dmg /= 2; tag = 'RESISTED'; }
      if (m.armor && !has('pierce')) dmg -= m.armor;
      dmg = Math.max(0, Math.round(dmg));
    }
    fight.hp = Math.max(0, fight.hp - dmg); fight.turn++;
    if (run) { run.last = sp; if (has('mom')) run.mom += 600; }
    let counter = fight.hp > 0 && sp < m.guard;
    if (counter && has('ward') && !fight.warded) { fight.warded = true; counter = false; tag = tag || 'WARDED'; }
    if (counter) { fight.hearts--; if (run) { run.hearts = fight.hearts; run.mom = 0; run.venge = true; } }
    const win = fight.hp <= 0, lose = !win && (fight.hearts <= 0 || fight.turn >= m.turns);
    fight.log.push({ sp, dmg, tag });
    // animation timeline
    const now = performance.now();
    A.q = [
      [now, () => { A.hero = 'walk'; A.hx = 1; portrait('determined'); LL.beep(500, .08); }],
      [now + 300, () => { A.hero = 'attack'; }],
      [now + 450, () => { A.mon = dmg ? 'hurt' : 'idle'; A.shake = dmg ? 1 : 0; A.mx = dmg ? -0.5 : 0.8; pop(dmg ? fmt(dmg) : 'MISS', tag, 'mon'); burst(dmg ? (tag ? 26 : 14) : 0); LL.beep(dmg ? (tag ? 1300 : 900) : 300, .15); hud(); }],
      [now + 1000, () => { A.mon = 'idle'; A.mx = 0; A.hx = 0; A.hero = 'idle'; }]
    ];
    if (counter) A.q.push(
      [now + 1200, () => { A.mon = 'attack'; A.mx = 1; }],
      [now + 1500, () => { A.hero = 'hurt'; A.flash = 1; A.shake = .6; portrait('hurt'); pop('−1 ♥', '', 'hero'); LL.beep(160, .25); hud(); }],
      [now + 2100, () => { A.mon = 'idle'; A.mx = 0; A.hero = 'idle'; }]);
    const tEnd = now + (counter ? 2300 : 1300);
    A.q.push([tEnd, () => end(win, lose, m)]);
    LL.say((tag ? tag.toLowerCase() + '. ' : '') + (dmg ? fmt(dmg) + ' damage' : 'miss'));
    if (!win && !lose) msg(`${tag ? tag + '. ' : ''}${dmg ? fmt(dmg) + ' damage.' : 'It slipped past you.'} ${counter ? m.name + ' strikes back.' : ''} ${m.turns - fight.turn} launch${m.turns - fight.turn === 1 ? '' : 'es'} left.`);
    return true;
  }
  function end(win, lose, m) {
    if (!win && !lose) { portrait(fight.hearts < 2 ? 'hurt' : 'neutral'); return; }
    fight.over = true; fight.result = win ? 'win' : 'lose';
    if (win) {
      const coins = Math.round(m.reward * (run ? .6 + .1 * run.stage : 1)) + (fight.hearts === 3 && !run ? 20 : 0);
      LL.cfg.wins = [...wins(), { m: m.id, t: Date.now(), coins, launches: fight.turn, run: !!run }]; LL.saveCfg(); LL.refreshGame(true);
      A.fade = 1; A.hero = 'win'; portrait('smile'); burst(40);
      LL.toast(m.name + ' falls. +' + coins + ' coins');
      if (run) {
        run.coins += coins; run.stage++;
        msg(`${m.name} falls. Not forever, but tonight you stood against it. +${coins} coins. Choose what you carry into stage ${run.stage}.`);
        LL.say(m.name + ' falls. Choose a relic'); offerRelics();
      } else {
        msg(`${m.name} falls in ${fight.turn} launch${fight.turn === 1 ? '' : 'es'}. Not forever, but tonight you stood against it. +${coins} coins${fight.hearts === 3 ? ', flawless' : ''}.${MON[fight.mi + 1] ? ' Next: ' + MON[fight.mi + 1].name + '.' : ''}`);
        LL.say(m.name + ' falls');
        if (MON[fight.mi + 1]) sel = fight.mi + 1;
      }
    } else {
      A.hero = 'hurt'; portrait('hurt');
      if (run) {
        const best = Math.max(LL.cfg.bestRun || 0, run.stage - 1); LL.cfg.bestRun = best; LL.saveCfg();
        msg(`The run ends at stage ${run.stage}. You cleared ${run.stage - 1} stage${run.stage === 2 ? '' : 's'} and earned ${run.coins} coins. Best run: ${best}. Rest, then rise again.`);
        LL.say('The run ends at stage ' + run.stage); run = null;
      } else { msg(`${m.name} holds, with ${fmt(fight.hp)} left. It doesn’t win. It just isn’t finished. Breathe, reset, go again.`); LL.say('Not yet. Go again'); }
    }
    $('bStart').textContent = run ? 'Next stage' : win && MON[fight.mi + 1] ? 'Next foe' : 'Fight again'; renderList(); hud();
  }
  const msg = t => { $('bMsg').textContent = t; };
  function offerRelics() {
    const pool = RELICS.filter(r => !run.relics.includes(r.id)).sort(() => Math.random() - .5).slice(0, 3);
    const box = $('bPick'); box.hidden = false; $('bStart').hidden = true;
    box.innerHTML = '<h2>Choose a relic</h2><div class="relics">' + pool.map(r => `<button class="relic" data-r="${r.id}"><b>${r.name}</b><small>${r.d}</small></button>`).join('') + '</div>';
  }
  $('bPick').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b || !run) return; run.relics.push(b.dataset.r); if (b.dataset.r === 'heart') run.hearts++; $('bPick').hidden = true; $('bStart').hidden = false; LL.beep(1100, .15); start(); });
  const portrait = p => { const im = $('bPor'); if (im) im.src = 'battle/por_' + p + '.webp'; };
  function hud() {
    const m = foe(), max = fight ? fight.max : m.hp, hp = fight ? fight.hp : m.hp, hearts = fight ? fight.hearts : (run ? run.hearts : 3), cap = Math.max(3, run ? run.hearts : 3, hearts);
    $('bMonName').textContent = m.name; $('bHp').style.width = (hp / max * 100) + '%'; $('bHpTxt').textContent = `${fmt(hp)} / ${fmt(max)}`;
    $('bHearts').textContent = '♥'.repeat(Math.max(0, hearts)) + '♡'.repeat(Math.max(0, cap - hearts));
    const turns = fight ? fight.turns : m.turns;
    $('bTurns').textContent = (run ? `Stage ${run.stage} · ` : '') + (fight && !fight.over ? `${turns - fight.turn} of ${turns} launches left` : `${turns} launches`);
    $('bRelics').textContent = run && run.relics.length ? 'Carrying: ' + run.relics.map(id => RELICS.find(r => r.id === id).name).join(', ') : (mode === 'run' ? `Best run: ${LL.cfg.bestRun || 0} stages` : '');
    $('bHeroName').textContent = LL.cfg.name || 'Grei';
  }
  function renderList() {
    $('bMons').innerHTML = MON.map((m, i) => { const ok = unlocked(i), beat = wins().filter(w => w.m === m.id).length;
      return `<button class="mon${i === sel ? ' on' : ''}" data-mi="${i}"${ok && mode === 'hunt' ? '' : ' disabled'}><img src="battle/${m.set}idle.webp" alt=""${ok ? '' : ' style="filter:brightness(0)"'}><span><b>${ok ? m.name : '???'}</b><small>${ok ? m.why : 'Defeat ' + MON[i - 1].name + ' to face it'}</small><small class="st">${ok ? `${fmt(m.hp)} · ${m.turns} launches · ${m.reward} coins${beat ? ` · fallen ${beat}×` : ''}` : ''}</small></span></button>`; }).join('');
  }
  /* ---------- effects in the DOM, shared by every view ---------- */
  let anchors = { mon: [.72, .35], hero: [.3, .4] };
  function pop(text, tag, who) {
    const fx = $('bFx'), d = document.createElement('div'); d.className = 'dmg' + (tag ? ' crit' : '') + (who === 'hero' ? ' hurt' : '');
    d.innerHTML = (tag ? `<small>${tag}</small>` : '') + text; const [x, y] = anchors[who];
    d.style.left = (x * 100) + '%'; d.style.top = (y * 100) + '%'; fx.appendChild(d); setTimeout(() => d.remove(), 1600);
  }
  function burst(n) { const now = performance.now(); for (let i = 0; i < n; i++) A.sparks.push({ a: Math.random() * 6.28, v: .4 + Math.random() * .9, t0: now, c: Math.random() < .5 ? '#F2C98A' : '#FF9D3B' }); }

  /* ---------- 2D and 2.5D on canvas ---------- */
  const cv = $('bCanvas'), cx = cv.getContext('2d');
  function sprite(im, x, base, h, flip, alpha) {
    if (!im) return; const w = im.width * h / im.height; cx.save(); cx.globalAlpha = alpha == null ? 1 : alpha;
    if (flip) { cx.translate(x, 0); cx.scale(-1, 1); cx.drawImage(im, -w / 2, base - h, w, h); } else cx.drawImage(im, x - w / 2, base - h, w, h);
    cx.restore();
  }
  function shadow(x, y, w) { cx.fillStyle = 'rgba(5,7,12,.5)'; cx.beginPath(); cx.ellipse(x, y, w, w * .22, 0, 0, 6.29); cx.fill(); }
  function stageImg(m) { return IMG['st_' + m.stage]; }
  function draw2d(now, m, W, H) {
    const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0B0E16'); g.addColorStop(1, '#1A2030'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    const st = stageImg(m);
    if (st) { if (m.stage === 'rooftop') cx.drawImage(st, 0, H - st.height * W / st.width * .8, W, st.height * W / st.width); else { const h = H * .78, w = st.width * h / st.height; cx.drawImage(st, (W - w) / 2, H - 34 - h, w, h); } }
    cx.fillStyle = '#101522'; cx.fillRect(0, H - 36, W, 36); cx.fillStyle = '#2E3A52'; cx.fillRect(0, H - 36, W, 2);
    const base = H - 22, hx = W * .27 + A.hx * W * .2, mx = W * .73 - A.mx * W * .18;
    shadow(hx, base, 34); shadow(mx, base, m.boss ? 40 : 44);
    sprite(heroImg(A.hero), hx, base, H * .56, true);
    sprite(monImg(m, A.mon), mx, base, H * (m.boss ? .62 : .66), false, A.fade);
    anchors = { mon: [mx / W, (base - H * .6) / H], hero: [hx / W, (base - H * .56) / H] };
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
    // depth placement: monster further back, hero near the camera
    const mb = hor + (H - hor) * .42, hb = H - 14, mxp = W * .66 - sway * .6 - A.mx * W * .14, hxp = W * .3 - sway * 1.1 + A.hx * W * .22;
    const zoom = A.shake > .3 ? 1.04 : 1; cx.save(); if (zoom > 1) { cx.translate(mxp, mb); cx.scale(zoom, zoom); cx.translate(-mxp, -mb); }
    shadow(mxp, mb, 34); sprite(monImg(m, A.mon), mxp, mb, H * (m.boss ? .5 : .54), false, A.fade);
    shadow(hxp, hb, 40); sprite(heroImg(A.hero), hxp, hb, H * .66, true);
    cx.restore();
    const v = cx.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, W * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); cx.fillStyle = v; cx.fillRect(0, 0, W, H);
    anchors = { mon: [mxp / W, (mb - H * .52) / H], hero: [hxp / W, (hb - H * .62) / H] };
    return [mxp, mb - H * .25];
  }

  /* ---------- 3D with Three.js ---------- */
  let T = null, t3loading = false;
  function init3d() {
    if (T || t3loading) return; t3loading = true;
    const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    s.onload = () => { t3loading = false; build3d(); }; s.onerror = () => { t3loading = false; msg('3D view couldn’t load. Try 2.5D.'); }; document.head.appendChild(s);
  }
  function tex(im) { const t = new THREE.Texture(im); t.needsUpdate = true; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; return t; }
  function build3d() {
    const host = $('b3d'), r = new THREE.WebGLRenderer({ antialias: true, alpha: false }); r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setClearColor(0x0B0E16);
    host.appendChild(r.domElement);
    const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x0B0E16, 9, 26);
    const cam = new THREE.PerspectiveCamera(42, 1.6, .1, 100);
    scene.add(new THREE.HemisphereLight(0x59677D, 0x101522, .9));
    const lamp = new THREE.PointLight(0xFF9D3B, 1.6, 14); lamp.position.set(0, 4, 1); scene.add(lamp);
    // tiled rooftop floor drawn from the palette
    const fc = document.createElement('canvas'); fc.width = fc.height = 64; const f = fc.getContext('2d');
    f.fillStyle = '#222B3E'; f.fillRect(0, 0, 64, 64); f.fillStyle = '#2E3A52'; f.fillRect(1, 1, 30, 30); f.fillRect(33, 33, 30, 30); f.fillStyle = '#1A2030'; f.fillRect(33, 1, 30, 30); f.fillRect(1, 33, 30, 30);
    const ft = new THREE.CanvasTexture(fc); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(14, 14); ft.magFilter = THREE.NearestFilter;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: ft, roughness: .9 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
    // arena ring
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.4, 48), new THREE.MeshBasicMaterial({ color: 0xFF9D3B, transparent: true, opacity: .5 })); ring.rotation.x = -Math.PI / 2; ring.position.y = .01; scene.add(ring);
    // skyline cylinder
    if (IMG.st_skyline) { const st = tex(IMG.st_skyline); st.wrapS = THREE.RepeatWrapping; st.repeat.set(4, 1);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(20, 20, 7, 40, 1, true), new THREE.MeshBasicMaterial({ map: st, transparent: true, side: THREE.BackSide, fog: false })); cyl.position.y = 3; scene.add(cyl); }
    // rooftop props
    const pm = new THREE.MeshStandardMaterial({ color: 0x41516D, roughness: .8 });
    [[-6, -4, 1.4, 1, 1.2], [6.5, -3, 1, 1.6, 1], [-4, 5, 2, .8, 1], [5, 5, 1.2, 1.2, 1.2]].forEach(([x, z, w, h, d]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), pm); b.position.set(x, h / 2, z); scene.add(b); });
    const mkCard = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .4, side: THREE.DoubleSide })); scene.add(m); return m; };
    const blob = () => { const s = new THREE.Mesh(new THREE.CircleGeometry(.6, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .45 })); s.rotation.x = -Math.PI / 2; s.position.y = .02; scene.add(s); return s; };
    const sparkGeo = new THREE.BufferGeometry(); sparkGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(60 * 3), 3));
    const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: 0xF2C98A, size: .12 })); scene.add(sparks);
    T = { r, scene, cam, hero: mkCard(), mon: mkCard(), hs: blob(), ms: blob(), sparks, texCache: new Map(), lamp };
    resize3d();
  }
  function setCard(card, im, h, flip) {
    if (!im) return; let t = T.texCache.get(im); if (!t) { t = tex(im); T.texCache.set(im, t); }
    if (card.material.map !== t) { card.material.map = t; card.material.needsUpdate = true; }
    const w = h * im.width / im.height; card.scale.set(flip ? -w : w, h, 1);
  }
  function resize3d() { if (!T) return; const host = $('bStage'), w = host.clientWidth, h = host.clientHeight; T.r.setSize(w, h); T.cam.aspect = w / h; T.cam.updateProjectionMatrix(); }
  function draw3d(now, m) {
    if (!T) return; const t = now / 1000;
    const ang = -0.55 + Math.sin(t * .25) * .35 + (A.shake > .3 ? .08 : 0), dist = A.shake > .3 ? 6.6 : 7.4;
    T.cam.position.set(Math.sin(ang) * dist, 2.2, Math.cos(ang) * dist); T.cam.lookAt(0, 1.1, 0);
    const hx = -1.6 + A.hx * 1.6, mx = 1.6 - A.mx * 1.4;
    setCard(T.hero, heroImg(A.hero), 2.3, true); setCard(T.mon, monImg(m, A.mon), m.boss ? 2.6 : 2.8, false);
    T.hero.position.set(hx, T.hero.scale.y / 2, .2); T.mon.position.set(mx, T.mon.scale.y / 2, -.2);
    T.mon.material.opacity = A.fade; T.hs.position.x = hx; T.ms.position.x = mx;
    [T.hero, T.mon].forEach(c => { c.rotation.y = Math.atan2(T.cam.position.x - c.position.x, T.cam.position.z - c.position.z); });
    T.lamp.intensity = 1.4 + Math.sin(t * 3) * .15 + (A.flash > .3 ? 1.5 : 0);
    const pos = T.sparks.geometry.attributes.position, ar = pos.array;
    for (let i = 0; i < 60; i++) { const p = A.sparks[i]; if (p) { const k = (now - p.t0) / 1000; ar[i * 3] = mx + Math.cos(p.a) * p.v * k * 2; ar[i * 3 + 1] = 1.4 + Math.sin(p.a) * p.v * k * 2 - k * k * 2; ar[i * 3 + 2] = Math.sin(p.a * 3) * .4; } else { ar[i * 3 + 1] = -9; } }
    pos.needsUpdate = true;
    T.r.render(T.scene, T.cam);
    const pr = v => { v.project(T.cam); return [(v.x + 1) / 2, (1 - v.y) / 2]; };
    anchors = { mon: pr(new THREE.Vector3(mx, T.mon.scale.y + .2, -.2)), hero: pr(new THREE.Vector3(hx, T.hero.scale.y + .2, .2)) };
  }

  /* ---------- main loop ---------- */
  function frame(now) {
    requestAnimationFrame(frame);
    const sec = $('tab-battle'); if (!sec || sec.hidden || !ready) return;
    while (A.q.length && A.q[0][0] <= now) A.q.shift()[1]();
    A.shake *= .9; A.flash *= .9; if (fight && fight.over && fight.result === 'win') A.fade = Math.max(0, A.fade - .02);
    const m = MON[fight ? fight.mi : sel], stage = $('bStage');
    const sx = (Math.random() - .5) * 10 * A.shake, sy = (Math.random() - .5) * 6 * A.shake;
    stage.style.transform = `translate(${sx}px,${sy}px)`;
    $('bFlash').style.opacity = A.flash * .6;
    A.sparks = A.sparks.filter(p => now - p.t0 < 1100);
    if (view === '3d') { cv.hidden = true; $('b3d').hidden = false; if (!T) init3d(); else draw3d(now, m); return; }
    cv.hidden = false; $('b3d').hidden = true;
    const W = cv.width, H = cv.height; cx.imageSmoothingEnabled = true;
    const [px, py] = view === '2d' ? draw2d(now, m, W, H) : draw25(now, m, W, H);
    // the dread grade: drain colour, warm it toward old blood, flicker
    cx.save(); cx.globalCompositeOperation = 'saturation'; cx.fillStyle = 'rgba(128,128,128,.55)'; cx.fillRect(0, 0, W, H);
    cx.globalCompositeOperation = 'multiply'; cx.fillStyle = '#a08878'; cx.fillRect(0, 0, W, H); cx.restore();
    if (Math.random() < .04) { cx.fillStyle = 'rgba(0,0,0,.18)'; cx.fillRect(0, 0, W, H); }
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
  $('bStart').onclick = () => { if (!run && fight && fight.over && fight.result === 'win' && MON[fight.mi + 1]) sel = fight.mi + 1; start(); renderList(); $('bStart').textContent = 'Restart'; };
  $('bMode').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; mode = b.dataset.m; run = null; fight = null; A.fade = 1; A.hero = 'idle'; $('bPick').hidden = true; $('bStart').hidden = false; $('bStart').textContent = mode === 'run' ? 'Begin run' : 'Fight';
    document.querySelectorAll('#bMode button').forEach(x => x.classList.toggle('on', x === b)); if (mode === 'run') sel = 0; renderList(); hud();
    msg(mode === 'run' ? 'A run: face each foe in turn. Between stages, choose a relic that bends the rules. Foes grow stronger each stage. One run ends when your hearts do.' : `Choose a foe. ${MON[sel].why}`); });
  $('bManual').addEventListener('submit', e => { e.preventDefault(); const v = +$('bIn').value; if (!(v > 0 && v < 30000)) return; if (!fight || fight.over) start(); LL.afterLaunch(LL.addShot(v, { src: 'manual' })); $('bIn').value = ''; });
  window.LLBattle = {
    render() { renderList(); hud(); setView(view); if (!fight) msg(`Pick a monster and tap Fight. Every real launch is an attack: your launch power is the damage. ${MON[sel].note}`); },
    onLaunch(s, isPB) { const sec = $('tab-battle'); if (!sec || sec.hidden || s.warm) return; if (!fight || fight.over) start(); hit(s.sp, isPB); },
    quick() { const i = MON.map((_, k) => k).filter(unlocked).pop(); sel = i; start(); }
  };
})();
