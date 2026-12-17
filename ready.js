/* Match day: a short guided warm-up before a tournament, a ready card to take with you, and a one-minute reset between rounds.
   Launch counts are kept low on purpose so the arm is fresh for real matches. Easy and build-up launches are saved as warm-ups,
   so they never pull down averages or the step goal. */
(() => {
  const $ = id => document.getElementById(id), LL = () => window.LL, cfg = () => LL().cfg;
  const fmt = n => Math.round(n).toLocaleString('en-US'), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
  // match power: what the player can repeat, not a record. The middle of the stronger half of the last 40 launches.
  function power() { const v = LL().shots.filter(s => !s.warm && !s.bad && !s.half && !s.easy && s.player !== 2).slice(-40).map(s => s.sp).sort((a, b) => b - a); return v.length < 6 ? null : Math.round(med(v.slice(0, Math.ceil(v.length / 2))) / 100) * 100; }
  const body = {
    roll: ['Shoulder rolls', 'Slow rolls backwards, then forwards. Keep them small and easy.'],
    circ: ['Small arm circles', 'Arms low, small circles. Stay in a range that feels good. Nothing sharp.'],
    hand: ['Hands and wrists', 'Open and close your hands, then circle your wrists. Finish with a soft grip.'],
    step: ['Find your stance', 'Feet set, hips loose, lean slightly forward. Pull slowly in the air with no Bey.']
  };
  const B = (k, s) => ({ k: 'time', t: body[k][0], d: body[k][1], s }), BR = n => ({ k: 'breath', t: 'Settle your breath', d: 'In through your nose, then a longer breath out.', n });
  const L = (k, n) => ({ k, n, t: { easy: 'Easy launches', build: 'Build up', match: 'Match launches' }[k], d: { easy: 'About half power. Pull all the way through.', build: 'About 80 percent. Smooth start, fast finish.', match: 'Just like the real thing. Wait for the call, then rip.' }[k] });
  const PIC = s => ({ k: 'time', t: 'See the first match', d: 'Close your eyes. Hear the call. Feel a clean, full pull. Watch your Bey win.', s });
  const PLANS = {
    full: ['Full warm-up', '8 minutes, up to 13 launches', [B('roll', 30), B('circ', 30), B('hand', 30), B('step', 30), BR(6), L('easy', 5), L('build', 3), L('match', 5), PIC(25)]],
    quick: ['Quick', '4 minutes, up to 8 launches', [B('roll', 25), B('hand', 25), BR(3), L('easy', 3), L('build', 2), L('match', 3), PIC(15)]],
    save: ['Save my arm', '5 minutes, up to 5 launches', [B('roll', 30), B('circ', 30), B('hand', 30), BR(6), L('easy', 3), L('match', 2), PIC(25)]],
    venue: ['At the venue', '2 minutes, no launches', [B('hand', 25), BR(4), PIC(25)]],
    reset: ['Between rounds', '1 minute, no launches', [B('hand', 15), BR(3), PIC(12)]]
  };
  const PACK = ['Deck, checked and locked tight', 'Launchers and string', 'Spare bits and ratchets', 'Battle Pass, charged', 'Phone, charged', 'Water and a snack'];
  const dayK = () => new Date().toDateString(), get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  let run = null, plan = null, iv = 0, cd = 0, nx = 0, wake = null;
  const shown = () => { const e = $('tab-ready'); return e && !e.hidden; }, on = () => !!(run && !run.done && shown());
  const step = () => run && run.steps[run.i];
  const awake = async y => { try { if (y && !wake && navigator.wakeLock) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => wake = null); } else if (!y && wake) { await wake.release(); wake = null; } } catch (e) {} };
  const suggested = () => window.LLTrain && LLTrain.count().real >= (cfg().cap || 200) * .6 ? 'save' : 'full';
  function cues() { return (cfg().cues && cfg().cues.length ? cfg().cues : ['Breathe out, shoulders down', 'Soft grip, pull straight', 'Pull all the way through']).slice(0, 3); }

  function begin(k) { clear(); run = { key: k, steps: PLANS[k][2], i: -1, hits: [], done: false, p: power() }; awake(true); to(0); window.scrollTo(0, 0); }
  function clear() { clearInterval(iv); clearTimeout(cd); clearTimeout(nx); iv = 0; }
  function to(i) {
    clear(); if (!run) return; if (i >= run.steps.length) return finish(); run.i = Math.max(0, i); run.n = 0; run.msg = ''; const s = step(); LL().beep(880, .15);
    LL().say(`${s.t}. ${s.k === 'match' ? (run.p ? `Aim for around ${Math.round(run.p / 100) * 100}. ` : '') + 'Load your Bey.' : s.d}`);
    if (s.k === 'time') { run.len = s.s * 1000; run.end = Date.now() + run.len; iv = setInterval(tick, 200); }
    if (s.k === 'breath') { run.len = s.n * 10000; run.t0 = Date.now() + 2500; run.ph = ''; iv = setInterval(tick, 100); }
    draw(); if (s.k === 'match' && LL().attached) cd = setTimeout(call, 3500);
  }
  function tick() {
    const s = step(); if (!shown()) { pause(); return; }
    if (s.k === 'time') { const left = run.end - Date.now(); if (left <= 0) return to(run.i + 1); const e = $('rdNum'); if (e) e.textContent = Math.ceil(left / 1000); ring(1 - left / run.len); return; }
    const t = Date.now() - run.t0; if (t < 0) return; if (t >= run.len) return to(run.i + 1); const ph = t % 10000 < 4000 ? 'in' : 'out';
    if (ph !== run.ph) { run.ph = ph; const o = $('rdOrb'), w = $('rdNum'); if (o) o.className = 'rdorb ' + ph; if (w) w.textContent = ph === 'in' ? 'Breathe in' : 'Breathe out'; LL().beep(ph === 'in' ? 392 : 294, .25); } ring(t / run.len);
  }
  // leaving the page stops the clock instead of finishing the warm-up without you
  function pause() { clear(); run.paused = true; }
  const ring = k => { const e = $('rdOrb'); if (e) e.style.setProperty('--k', Math.round(k * 100)); };
  // the official call, spoken only while a Bey is loaded
  function call() { clearTimeout(cd); if (!on() || step().k !== 'match') return; const w = ['3', '2', '1', 'Go, shoot!']; let i = 0; LL().say('Breathe out'); const f = () => { if (!on() || !LL().attached || step().k !== 'match') return; LL().beep(i === 3 ? 1100 : 660, i === 3 ? .4 : .15); LL().say(w[i]); const e = $('rdNum'); if (e) e.textContent = w[i]; if (++i < 4) cd = setTimeout(f, 900); }; cd = setTimeout(f, 1800); }
  function onLoad() { if (!on()) return false; if (step().k === 'match') call(); return true; }
  const launchStep = () => on() && ['easy', 'build', 'match'].includes(step().k);
  function onLaunch(s) {
    if (!launchStep() || s.player === 2) return; const st = step(); if (run.n >= st.n || run.locked === run.i) return; clearTimeout(cd); run.n++; const pull = window.LLTrain ? LLTrain.pull(s) : null, p = run.p; let m;
    if (st.k === 'easy') m = p && s.sp > p * .8 ? 'Lighter. Save it for the match' : pull === 'cut' ? 'Finish the pull' : 'Good. Smooth';
    else if (st.k === 'build') m = pull === 'cut' ? 'Pull all the way through' : p && s.sp > p ? 'Strong. Hold a little back' : 'Nice. Building';
    else { const good = !p || s.sp >= p * .9; run.hits.push({ sp: s.sp, good }); m = good ? 'That’s the one' : pull === 'cut' ? 'Finish the pull' : 'Reset. Breathe. Again'; }
    run.msg = m; run.last = s.sp; const enough = run.n >= st.n || (st.k === 'match' && run.hits.filter(h => h.good).length >= 2);
    if (enough) run.locked = run.i; draw(); setTimeout(() => LL().say(m), 250); if (enough) nx = setTimeout(() => { if (run && !run.done) to(run.i + 1); }, 2600);
  }
  function tapped() { if (!launchStep()) return; const st = step(); run.n++; LL().beep(1100, .06); if (run.n >= st.n) to(run.i + 1); else draw(); } // no Battle Pass: count by tap
  function finish() {
    clear(); awake(false); run.done = true; const g = run.hits.filter(h => h.good); run.lock = g.length ? Math.round(g.reduce((a, h) => a + h.sp, 0) / g.length) : null;
    const first = run.key === 'reset' ? 'Reset done. Next round, fresh start.' : run.lock ? `You’re ready. Locked in at ${run.lock}. Go get it.` : 'You’re ready. Clean pulls win matches. Go get it.'; LL().say(first); [660, 880, 1100, 1320].forEach((f, i) => setTimeout(() => LL().beep(f, .16), i * 110));
    if (!['reset', 'venue'].includes(run.key)) put('ll_ready', { d: dayK(), lock: run.lock }); draw(); window.scrollTo(0, 0);
  }
  const bar = () => `<div class="rdbar">${run.steps.map((s, i) => `<i class="${i < run.i ? 'y' : i === run.i ? 'n' : ''}"></i>`).join('')}</div>`;
  function draw() {
    const el = $('rdBox'); if (!el) return;
    if (!run) {
      const c = window.LLTrain ? LLTrain.count().real : 0, sg = suggested(), k = plan || sg, t = get('ll_ready', {}), today = t.d === dayK();
      el.innerHTML = `<div class="rdhero"><small>${today ? 'Warmed up today' : 'Tournament warm-up'}</small><b>${today ? t.lock ? fmt(t.lock) : 'Ready' : 'Get match ready'}</b><span>${today ? t.lock ? 'Locked-in match power' : 'Run it again any time' : 'Body, breath, then just enough launches to feel sharp.'}</span></div>
        ${sg === 'save' ? `<div class="note" style="margin-bottom:12px">You’ve already done ${c} launches today, so “Save my arm” is picked. Keep your power for the matches.</div>` : ''}
        <div class="rdplans" role="radiogroup" aria-label="Warm-up length">${['full', 'quick', 'save', 'venue'].map(p => `<button role="radio" aria-checked="${p === k}" class="${p === k ? 'on' : ''}" data-rd="plan-${p}"><b>${PLANS[p][0]}</b><small>${PLANS[p][1]}</small></button>`).join('')}</div>
        <button class="pri rdgo" data-rd="start">Start</button>
        ${k !== 'venue' && !LL().connected() ? '<p class="mute" style="text-align:center;font-size:14px;margin:10px 0 0">No Battle Pass connected. You can still do it and tap after each launch.</p><div class="row" style="justify-content:center;margin-top:8px"><button class="small" data-rd="connect">Connect first</button></div>' : ''}
        ${pack()}<button class="rdwide" data-rd="reset"><b>Between rounds</b><small>1 minute reset, no launches</small></button>`; return;
    }
    if (run.done) {
      const lost = run.hits.length && !run.lock;
      el.innerHTML = `<div class="rdhero done"><small>${run.key === 'reset' ? 'Reset done' : 'Match ready'}</small><b>${run.lock ? fmt(run.lock) : 'Ready'}</b><span>${run.lock ? 'That’s your locked-in power. You don’t need more than this.' : lost ? 'Power was a little down, so play it clean. A full, straight pull beats a forced one.' : 'Calm, loose and focused.'}</span></div>
        <div class="panel"><h2>Take these with you</h2><ol class="rdcues">${cues().map(c => `<li>${esc(c)}</li>`).join('')}</ol><p class="mute" style="margin:10px 0 0;font-size:14px">No more practice launches now. Save them for the matches.</p></div>
        ${pack()}<div class="row"><button class="pri" data-rd="tour">Open tournament log</button><button data-rd="reset">Between rounds</button><button data-rd="home">Done</button></div>`; return;
    }
    const s = step(), L3 = ['easy', 'build', 'match'].includes(s.k);
    el.innerHTML = `${bar()}<div class="rdstage"><small>Step ${run.i + 1} of ${run.steps.length}</small><h2>${s.t}</h2><div id="rdOrb" class="rdorb${L3 ? ' rip' : ''}"><span id="rdNum">${s.k === 'time' ? s.s : s.k === 'breath' ? 'Get ready' : run.last && run.n ? fmt(run.last) : s.k === 'match' && run.p ? fmt(run.p) : 'Load'}</span></div>
      <p>${L3 && run.msg ? `<b>${run.msg}</b>` : s.d}</p>${L3 ? `<div class="rddots" role="img" aria-label="${run.n} of ${s.n} launches">${Array.from({ length: s.n }, (_, i) => `<i class="${i < run.n ? s.k === 'match' && run.hits[i] && !run.hits[i].good ? 'm' : 'y' : ''}"></i>`).join('')}</div>${s.k === 'match' ? `<p class="mute" style="font-size:14px">Two good ones and you’re done early.</p>` : ''}${LL().connected() ? '' : '<button class="pri rdgo" data-rd="tap">I launched</button>'}` : ''}</div>
      <div class="row" style="justify-content:center">${run.paused ? '<button class="pri" data-rd="resume">Carry on</button>' : ''}<button data-rd="back"${run.i ? '' : ' disabled'}>Back</button><button data-rd="skip">Skip</button><button data-rd="stop">Stop</button></div>
      <p class="mute" style="text-align:center;font-size:13px;margin:14px 0 0">If your shoulder hurts or feels loose, stop here.</p>`;
  }
  function pack() { const p = get('ll_pack', {}), t = p.d === dayK() ? p.t || [] : []; return `<details class="panel rdpack"${p.open === false ? '' : ' open'}><summary><b>Before you leave</b><span>${t.length} of ${PACK.length}</span></summary>${PACK.map((x, i) => `<button data-rd="pack-${i}" aria-pressed="${t.includes(i)}"><i></i>${x}</button>`).join('')}</details>`; }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-rd]'); if (!b || b.disabled) return; const k = b.dataset.rd;
    if (k.startsWith('plan-')) { plan = k.slice(5); draw(); } else if (k === 'start') begin(plan || suggested()); else if (k === 'reset') begin('reset'); else if (k === 'skip') to(run.i + 1); else if (k === 'back') to(run.i - 1); else if (k === 'resume') { run.paused = false; to(run.i); }
    else if (k === 'stop' || k === 'home') { clear(); awake(false); run = null; if (k === 'home') LL().go('home'); else draw(); } else if (k === 'tap') tapped(); else if (k === 'connect') LL().go('practice'); else if (k === 'tour') { run = null; LL().go('tour'); }
    else if (k.startsWith('pack-')) { const i = +k.slice(5), p = get('ll_pack', {}), t = p.d === dayK() ? p.t || [] : []; put('ll_pack', { d: dayK(), t: t.includes(i) ? t.filter(x => x !== i) : [...t, i] }); const o = b.closest('details'); o.querySelector('summary span').textContent = `${get('ll_pack', {}).t.length} of ${PACK.length}`; b.setAttribute('aria-pressed', !t.includes(i)); LL().beep(1100, .05); }
  });
  // redrawing on every app refresh would restart the breathing circle, so a running step is left alone
  window.LLReady = { on, onLoad, onLaunch, easy: () => launchStep() && step().k !== 'match' && run.n < step().n, render() { if (!run || run.done || run.paused) draw(); else if (!$('rdOrb')) draw(); }, power, get run() { return run; } };
})();
