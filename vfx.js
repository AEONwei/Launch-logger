// Battle VFX: an additive canvas over the stage (works over 2D, 2.5D and 3D).
// Impact frames, shockwaves, focus lines, energy flares, lightning and particle storms,
// all scaled by launch power. Bright energy palette: cyan, violet, magenta, gold.
(() => {
  const $ = id => document.getElementById(id);
  const stage = $('bStage'); if (!stage) return;
  const cv = document.createElement('canvas'); cv.id = 'bVfx';
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';
  stage.insertBefore(cv, $('bBrace')); const g = cv.getContext('2d');
  // glow pass: a small, blurred, screen-blended copy of the effects makes them bloom
  const gl = document.createElement('canvas'); gl.id = 'bGlow';
  gl.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;filter:blur(7px) brightness(1.6);mix-blend-mode:screen;opacity:.95';
  stage.insertBefore(gl, cv); const gg = gl.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  function size() { dpr = Math.min(2, devicePixelRatio || 1); W = stage.clientWidth; H = stage.clientHeight; cv.width = W * dpr; cv.height = H * dpr; }
  size(); addEventListener('resize', size);

  const PAL = {
    energy: ['#3df5ff', '#7a5cff', '#ff4fd8', '#ffe066', '#ffffff'],
    aurora: ['#3fd1a8', '#5bf0ff', '#9a7cff', '#ff6fd8', '#ffffff'],
    cursed: ['#ff2a4a', '#ff7a1a', '#1a0010', '#ff3df0', '#ffffff'],
    hurt: ['#ff2a1a', '#ff8a3d', '#ffd0a0'],
    gold: ['#ffe066', '#ffb800', '#fff5c0', '#ff9d3b', '#ffffff']
  };
  const P = [], R = [], L = [], B = [], S = []; // particles, rings, lines, bolts, sky streaks
  let frameFx = null, aura = null, asc = false, foeA = false, last = performance.now();
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
  // anchors are the fighters' heads in 0..1 screen space; hit points sit a little below
  const at = who => { const a = window.LLBattle && LLBattle.anchors && LLBattle.anchors(); const q = a && a[who];
    return q && isFinite(q[0]) ? [q[0] * W, q[1] * H + H * (who === 'mon' ? .26 : .22)] : who === 'hero' ? [W * .3, H * .62] : [W * .68, H * .55]; };

  function impact(who, power = 1, pal = 'energy') {
    if (!W) size(); const [x, y] = at(who), k = Math.max(.4, Math.min(1.8, power)), cols = PAL[pal] || PAL.energy;
    // shockwave rings
    for (let i = 0; i < 2 + (k > 1 ? 2 : 0); i++) R.push({ x, y, r: 6, v: 260 + i * 140 * k, w: 10 * k - i * 2, c: cols[i % cols.length], t: 0, life: .45 + i * .08 });
    // sparks: streaking, gravity, drag
    for (let i = 0; i < 70 * k; i++) { const a = rnd(0, 6.283), v = rnd(180, 760) * k; P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, c: pick(cols), s: rnd(1.5, 3.5), t: 0, life: rnd(.4, .9), kind: 'spark' }); }
    // energy flares: soft blobs that bloom and rise
    for (let i = 0; i < 18 * k; i++) P.push({ x: x + rnd(-20, 20), y: y + rnd(-20, 20), vx: rnd(-60, 60), vy: rnd(-160, -40), c: pick(cols), s: rnd(10, 26) * k, t: 0, life: rnd(.35, .7), kind: 'flare' });
    // anime focus lines converging on the hit
    if (k >= .8) for (let i = 0; i < 26 * k; i++) L.push({ a: rnd(0, 6.283), x, y, len: rnd(.25, .5), t: 0, life: .22, c: i % 3 ? '#ffffff' : pick(cols) });
    if (k >= 1) bolts(x, y, 3 + (k * 2 | 0), cols);
  }
  function bolts(x, y, n, cols) {
    for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), len = rnd(.25, .55) * Math.max(W, H), pts = [[x, y]]; let px = x, py = y;
      for (let s = 1; s <= 9; s++) { px = x + Math.cos(a) * len * s / 9 + rnd(-18, 18); py = y + Math.sin(a) * len * s / 9 + rnd(-18, 18); pts.push([px, py]); }
      B.push({ pts, c: pick(cols), t: 0, life: rnd(.15, .3) }); }
  }
  // the big one: a split-second black-and-colour impact frame, then a white bloom
  function flash(who, pal = 'cursed') { const [x, y] = at(who); frameFx = { x, y, t: 0, cols: PAL[pal] || PAL.cursed }; bolts(x, y, 9, PAL[pal] || PAL.cursed); }
  function hurt() { impact('hero', .7, 'hurt'); const [x, y] = at('hero'); for (let i = 0; i < 3; i++) L.push({ slash: 1, x: x + rnd(-30, 30), y: y + rnd(-40, 20), a: rnd(-.9, -.5), len: rnd(.12, .2), t: 0, life: .35, c: '#ff2a1a' }); }
  // instant transmission: a pillar of light collapses where you stood…
  function teleport(who) { const [x, y] = at(who);
    R.push({ x, y, r: 40, v: -120, w: 4, c: '#3df5ff', t: 0, life: .25 });
    for (let i = 0; i < 26; i++) P.push({ x: x + rnd(-14, 14), y: y + rnd(-60, 40), vx: rnd(-30, 30), vy: rnd(-500, -200), c: pick(['#ffffff', '#3df5ff', '#9a7cff']), s: rnd(1.5, 3), t: 0, life: rnd(.2, .45), kind: 'spark' });
    L.push({ pillar: 1, x, y, t: 0, life: .22, c: '#bff8ff' }); }
  // …and bursts open where you land
  function appear(who) { setTimeout(() => { const [x, y] = at(who);
    R.push({ x, y, r: 4, v: 520, w: 6, c: '#ffffff', t: 0, life: .3 }); R.push({ x, y, r: 4, v: 300, w: 5, c: '#3df5ff', t: 0, life: .4 });
    for (let i = 0; i < 10; i++) P.push({ x, y, vx: rnd(-80, 80), vy: rnd(-80, 80), c: pick(PAL.energy), s: rnd(12, 22), t: 0, life: .3, kind: 'flare' }); }, 40); }
  function dash(who) { const [x, y] = at(who); for (let i = 0; i < 16; i++) L.push({ streak: 1, x: x + rnd(-10, 30), y: y + rnd(-50, 40), len: rnd(40, 120), t: 0, life: .25, c: pick(['#ffffff', '#3df5ff']) }); }
  function rise() { const [x, y] = at('hero'); for (let i = 0; i < 3; i++) R.push({ x, y: y + 40, r: 10, v: 300 + i * 160, w: 8, c: pick(PAL.aurora), t: 0, life: .6 }); for (let i = 0; i < 50; i++) P.push({ x: x + rnd(-30, 30), y: y + 40, vx: rnd(-200, 200), vy: rnd(-60, 0), c: pick(PAL.aurora), s: rnd(10, 20), t: 0, life: rnd(.4, .8), kind: 'flare' }); }
  function slam() { const [x] = at('mon'), y = H * .9; for (let i = 0; i < 5; i++) R.push({ x, y, r: 10, v: 400 + i * 220, w: 14 - i * 2, c: pick(PAL.aurora), t: 0, life: .7 }); impact('mon', 1.8, 'aurora'); for (let i = 0; i < 40; i++) P.push({ x: x + rnd(-W * .3, W * .3), y, vx: rnd(-60, 60), vy: rnd(-900, -400), c: pick(['#c9b28a', '#ffffff', '#ffe066']), s: rnd(2, 4), t: 0, life: rnd(.5, .9), kind: 'spark' }); }
  // anime cut-in: a slanted band slams across with a face and a shout
  const css = document.createElement('style'); css.textContent = `
.cutin{position:absolute;left:0;right:0;top:22%;height:44%;z-index:4;pointer-events:none;display:flex;align-items:center;overflow:hidden;
 clip-path:polygon(0 18%,100% 0,100% 82%,0 100%);animation:ciIn .9s cubic-bezier(.2,.9,.2,1) forwards}
.cutin.r{flex-direction:row-reverse;clip-path:polygon(0 0,100% 18%,100% 100%,0 82%)}
.cutin::before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(100deg,rgba(255,255,255,.16) 0 2px,transparent 2px 22px),linear-gradient(90deg,var(--c),#0b0a10 70%);animation:ciLines .9s linear}
.cutin.r::before{background:repeating-linear-gradient(80deg,rgba(255,255,255,.16) 0 2px,transparent 2px 22px),linear-gradient(270deg,var(--c),#0b0a10 70%)}
.cutin img{position:relative;height:150%;max-width:46%;object-fit:cover;object-position:50% 20%;margin:0 3%;image-rendering:auto;filter:drop-shadow(0 0 12px var(--c));animation:ciFace .9s ease-out}
.cutin b{position:relative;flex:1;min-width:0;text-align:center;padding:0 3%;overflow-wrap:anywhere;font:400 clamp(22px,8vw,44px)/1 "IM Fell English SC",serif;color:#fff;letter-spacing:.06em;text-shadow:0 0 14px var(--c),3px 3px 0 #000;transform:skewX(-10deg);animation:ciTxt .9s ease-out}
@keyframes ciIn{0%{transform:translateX(-110%)}14%{transform:translateX(0)}80%{transform:translateX(0);opacity:1}100%{transform:translateX(30%);opacity:0}}
.cutin.r{animation-name:ciInR}@keyframes ciInR{0%{transform:translateX(110%)}14%{transform:translateX(0)}80%{transform:translateX(0);opacity:1}100%{transform:translateX(-30%);opacity:0}}
@keyframes ciLines{to{background-position:-200px 0,0 0}}@keyframes ciFace{0%{transform:scale(1.35)}20%{transform:scale(1)}}
@keyframes ciTxt{0%,10%{opacity:0;transform:skewX(-10deg) scale(1.8)}25%{opacity:1;transform:skewX(-10deg) scale(1)}}`;
  document.head.appendChild(css);
  function cutin(src, text, side = 'l', color = '#7a5cff') {
    stage.querySelectorAll('.cutin').forEach(e => e.remove());
    const d = document.createElement('div'); d.className = 'cutin' + (side === 'r' ? ' r' : ''); d.style.setProperty('--c', color);
    const im = document.createElement('img'); im.src = src; im.alt = ''; const b = document.createElement('b'); b.textContent = text;
    d.append(im, b); stage.appendChild(d); setTimeout(() => d.remove(), 950); }
  function setAura(on, pal = 'energy') { aura = on ? { pal, t: 0 } : null; }

  function draw(now) {
    requestAnimationFrame(draw);
    const ts = window.LLBattle && LLBattle.timeScale ? LLBattle.timeScale() : 1, dt = Math.min(.05, (now - last) / 1000) * ts; last = now;
    const sec = $('tab-battle'); if (!sec || sec.hidden) return;
    if (cv.width !== Math.round(stage.clientWidth * dpr)) size();
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    // living aurora sky: thin vertical light curtains drifting across the top of the stage
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) { const c = [[63, 209, 168], [154, 124, 255], [255, 111, 216]][i], ph = now / (4200 + i * 1500) + i * 2.1;
      for (let x = 0; x < W; x += 3) { const u = x / W, y0 = H * (.06 + .05 * i) + Math.sin(u * 5 + ph) * H * .05 + Math.sin(u * 13 - ph * 1.6) * H * .018,
          len = H * (.1 + .07 * (.5 + .5 * Math.sin(u * 9 + ph * 2.3))), a = .1 + .09 * (.5 + .5 * Math.sin(u * 17 + now / 700 + i));
        const gr = g.createLinearGradient(0, y0, 0, y0 + len); gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(.25, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = gr; g.fillRect(x, y0, 3, len); } }
    // sky rush: when the fight takes to the air, speed lines stream past
    const air = window.LLBattle && LLBattle.air ? LLBattle.air() : 0;
    if (air > .05) { if (Math.random() < air) for (let i = 0; i < 3; i++) S.push({ x: rnd(0, W), y: -40, v: rnd(900, 1600), l: rnd(30, 90), c: pick(['#ffffff', '#3df5ff', '#9a7cff']) });
      g.globalAlpha = .9 * air; g.fillStyle = 'rgba(61,245,255,.06)'; g.fillRect(0, 0, W, H); }
    for (let i = S.length - 1; i >= 0; i--) { const q = S[i]; q.y += q.v * dt; if (q.y > H + 100) { S.splice(i, 1); continue; } g.globalAlpha = .55 * Math.max(air, .15); g.strokeStyle = q.c; g.lineWidth = 1.5; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x, q.y - q.l); g.stroke(); }
    g.globalAlpha = 1;
    if (foeA) { const [x, y] = at('mon');
      for (let i = 0; i < 3; i++) { const side = Math.random() < .5 ? -1 : 1; P.push({ x: x + side * rnd(30, 60), y: y + rnd(-20, 100), vx: side * rnd(0, 30), vy: rnd(-380, -180), c: pick(['#ff2a4a', '#ff7a1a', '#ff3df0']), s: rnd(2, 3.5), t: 0, life: rnd(.25, .5), kind: 'spark' }); }
      g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, y, 10, x, y, 130 + Math.sin(now / 90) * 14); gr.addColorStop(0, 'rgba(255,42,74,0)'); gr.addColorStop(.5, 'rgba(255,42,74,.14)'); gr.addColorStop(1, 'rgba(255,42,74,0)'); g.fillStyle = gr; g.fillRect(x - 150, y - 160, 300, 320); }
    if (asc) { const [x, y] = at('hero'), cols = PAL.gold;
      for (let i = 0; i < 4; i++) { const side = Math.random() < .5 ? -1 : 1; P.push({ x: x + side * rnd(26, 46), y: y + rnd(-10, 90), vx: side * rnd(0, 20), vy: rnd(-520, -280), c: pick(cols), s: rnd(2, 3.5), t: 0, life: rnd(.25, .45), kind: 'spark' }); }
      if (Math.random() < .5) P.push({ x: x + rnd(-40, 40), y: y + rnd(40, 100), vx: 0, vy: rnd(-300, -160), c: pick(cols), s: rnd(5, 9), t: 0, life: .3, kind: 'flare' });
      g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, y, 6, x, y, 110 + Math.sin(now / 60) * 10); gr.addColorStop(0, 'rgba(255,224,102,0)'); gr.addColorStop(.45, 'rgba(255,184,0,.16)'); gr.addColorStop(.7, 'rgba(255,224,102,.1)'); gr.addColorStop(1, 'rgba(255,184,0,0)');
      g.fillStyle = gr; g.fillRect(x - 130, y - 150, 260, 300);
      if (Math.random() < .12) { const pts = [[x + rnd(-30, 30), y - 70]]; for (let s = 1; s < 6; s++) pts.push([pts[0][0] + rnd(-26, 26), pts[0][1] + s * 24]); B.push({ pts, c: '#9ff5ff', t: 0, life: .1 }); } }
    // charging aura: particles spiral in toward the hero
    if (aura) { aura.t += dt; const [x, y] = at('hero'), cols = PAL[aura.pal];
      for (let i = 0; i < 3; i++) { const a = rnd(0, 6.283), r = rnd(40, 90); P.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, tx: x, ty: y, c: pick(cols), s: rnd(2, 4), t: 0, life: .5, kind: 'in' }); }
      g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, y, 4, x, y, 70 + Math.sin(now / 90) * 8);
      gr.addColorStop(0, cols[1] + 'aa'); gr.addColorStop(1, cols[1] + '00'); g.fillStyle = gr; g.fillRect(x - 90, y - 90, 180, 180); }
    // impact frame (drawn under the glow)
    if (frameFx) { const f = frameFx; f.t += dt;
      if (f.t < .12) { g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(5,0,8,.88)'; g.fillRect(0, 0, W, H);
        g.strokeStyle = f.cols[0]; g.lineWidth = 3; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; g.beginPath(); g.moveTo(f.x + Math.cos(a) * 20, f.y + Math.sin(a) * 20); g.lineTo(f.x + Math.cos(a) * W, f.y + Math.sin(a) * W); g.stroke(); } }
      else if (f.t < .45) { g.globalCompositeOperation = 'lighter'; const k = 1 - (f.t - .12) / .33, gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, W * .7);
        gr.addColorStop(0, `rgba(255,255,255,${.9 * k})`); gr.addColorStop(.3, f.cols[3] + Math.round(k * 160).toString(16).padStart(2, '0')); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
      else frameFx = null; }
    g.globalCompositeOperation = 'lighter';
    // focus lines and slashes
    for (let i = L.length - 1; i >= 0; i--) { const l = L[i]; l.t += dt; if (l.t > l.life) { L.splice(i, 1); continue; } const k = 1 - l.t / l.life;
      g.strokeStyle = l.c; g.globalAlpha = k; g.lineWidth = l.slash ? (l.w || 5) * k : 2.5;
      g.beginPath();
      if (l.pillar) { g.lineWidth = 26 * k; g.moveTo(l.x, 0); g.lineTo(l.x, l.y + 50); }
      else if (l.streak) { g.lineWidth = 2; g.moveTo(l.x - l.len * (1 - k), l.y); g.lineTo(l.x - l.len * (1 - k) - l.len, l.y); }
      else if (l.slash) { const d = l.len * W; g.moveTo(l.x - Math.cos(l.a) * d, l.y - Math.sin(l.a) * d); g.lineTo(l.x + Math.cos(l.a) * d, l.y + Math.sin(l.a) * d); }
      else { const R0 = Math.max(W, H), r1 = R0 * (1.1 - l.len * (1 - k * .4)); g.moveTo(l.x + Math.cos(l.a) * R0, l.y + Math.sin(l.a) * R0); g.lineTo(l.x + Math.cos(l.a) * r1 * .5, l.y + Math.sin(l.a) * r1 * .5); }
      g.stroke(); }
    // lightning
    for (let i = B.length - 1; i >= 0; i--) { const b = B[i]; b.t += dt; if (b.t > b.life) { B.splice(i, 1); continue; } const k = 1 - b.t / b.life;
      [[7, .35], [2.5, 1]].forEach(([w, a]) => { g.strokeStyle = a === 1 ? '#ffffff' : b.c; g.globalAlpha = k * a; g.lineWidth = w; g.beginPath(); b.pts.forEach(([x, y], j) => j ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }); }
    // rings
    for (let i = R.length - 1; i >= 0; i--) { const r = R[i]; r.t += dt; if (r.t > r.life) { R.splice(i, 1); continue; } const k = 1 - r.t / r.life; r.r += r.v * dt;
      g.strokeStyle = r.c; g.globalAlpha = k; g.lineWidth = Math.max(1, r.w * k); g.beginPath(); g.ellipse(r.x, r.y, r.r, r.r * .55, 0, 0, 6.283); g.stroke(); }
    // particles
    if (P.length > 900) P.splice(0, P.length - 900);
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t > p.life) { P.splice(i, 1); continue; } const k = 1 - p.t / p.life;
      if (p.kind === 'in') { p.x += (p.tx - p.x) * dt * 6; p.y += (p.ty - p.y) * dt * 6; g.fillStyle = p.c; g.globalAlpha = k; g.fillRect(p.x, p.y, p.s, p.s); continue; }
      const ox = p.x, oy = p.y; p.vx *= 1 - 2.2 * dt; p.vy = p.vy * (1 - 2.2 * dt) + (p.kind === 'spark' ? 520 : -40) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'spark') { g.strokeStyle = p.c; g.globalAlpha = k; g.lineWidth = p.s; g.beginPath(); g.moveTo(ox - p.vx * dt * 2, oy - p.vy * dt * 2); g.lineTo(p.x, p.y); g.stroke(); }
      else { const s = p.s * (1 + (1 - k) * 1.4), gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, s); gr.addColorStop(0, p.c); gr.addColorStop(1, p.c + '00'); g.globalAlpha = k * .8; g.fillStyle = gr; g.fillRect(p.x - s, p.y - s, s * 2, s * 2); } }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (gl.width !== (W / 3 | 0)) { gl.width = W / 3 | 0; gl.height = H / 3 | 0; }
    gg.clearRect(0, 0, gl.width, gl.height); gg.drawImage(cv, 0, 0, gl.width, gl.height);
  }
  requestAnimationFrame(draw);
    // the iaido cut: one huge white slash across the whole stage, with an afterglow
  function slash() { const y = H * .5; L.push({ slash: 1, x: W * .5, y, a: -.32, len: .75, t: 0, life: .5, c: '#ffffff', w: 16 }); L.push({ slash: 1, x: W * .5, y: y + 3, a: -.32, len: .8, t: 0, life: .7, c: '#9ff5ff', w: 30 });
    for (let i = 0; i < 40; i++) { const u = Math.random() * 2 - 1; P.push({ x: W * .5 + u * W * .6, y: y - u * W * .6 * .33, vx: rnd(-80, 80), vy: rnd(-120, 60), c: pick(['#ffffff', '#bff8ff', '#ffd0f4']), s: rnd(1.5, 3), t: 0, life: rnd(.3, .7), kind: 'spark' }); } }
  window.LLVfx = { slash, foeAura(on) { foeA = on; }, ascend(on) { asc = on; if (on) { flash('hero', 'gold'); rise(); impact('hero', 1.4, 'gold'); } }, impact, flash, hurt, aura: setAura, teleport, appear, dash, rise, slam, cutin };
})();
