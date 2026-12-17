/* Arm check-in: every 100 launches (Settings can change it) a small card asks how the arm feels. One tap answers it and it never blocks a launch.
   Tired brings the next check sooner and times a 10-minute break. Sore says to stop, and says so again every 10 launches.
   It waits until a match, a battle or the match-day guide is over. Answers are kept in ll_checks and show in the Daily report. */
(() => {
  const $ = id => document.getElementById(id), LL = () => window.LL, get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const dayK = () => new Date().toLocaleDateString('en-CA'), every = () => { const n = LL().cfg.checkEvery; return n == null ? 100 : +n; }, made = () => window.LLTrain ? LLTrain.count().real : LL().shots.filter(s => s.day === dayK()).length;
  const WORD = { good: 'good', tired: 'a little tired', sore: 'sore' }, read = day => get('ll_checks', []).filter(c => !day || c.d === day);
  let st = null, due = 0, showAt = 0, askedAt = 0, brk = 0;
  function state(n) { if (!st) st = get('ll_checkst', null); if (!st || st.d !== dayK()) { const e = every() || 100; st = { d: dayK(), next: (Math.floor(Math.max(0, n - 1) / e) + 1) * e, sore: 0 }; due = 0; hide(); save(); } return st; }
  const save = () => put('ll_checkst', st);
  const busy = () => { try { return !!(window.LLTour && LLTour.quiet && LLTour.quiet()) || !!(window.LLReady && LLReady.on()) || !!(window.LLSolo && LLSolo.mid()) || document.querySelector('#tab-battle.infight:not([hidden])') != null || !$('tab-online').hidden; } catch (e) { return false; } };
  function speak(t) { const z = document.body.classList.contains('zenning'); if (z) { if (LL().cfg.zenvoice !== false) LL().sayZen(t); } else LL().say(t); }

  function onLaunch(s) {
    if (!s || s.player === 2 || !every()) return; const n = made(), x = state(n);
    if (x.sore) { if (n >= x.sore + 10) { x.sore = n; save(); setTimeout(() => { const t = 'You said your arm was sore. Please stop for today.'; LL().toast(t); speak(t); }, 3400); } return; }
    if (n >= x.next && !due) { due = n; showAt = Date.now() + 3400; } else if (due && !$('ckCard').hidden && n >= askedAt + 25) { askedAt = n; setTimeout(() => speak('How does your arm feel?'), 3400); }
  }
  // after the number and any coaching have been read out
  setInterval(() => {
    if (due && $('ckCard').hidden && Date.now() >= showAt && !busy()) show();
    if (brk && Date.now() >= brk) { brk = 0; const t = 'Ten minutes are up. Only go on if your arm feels fine.'; LL().toast(t); if (!busy()) speak(t); }
  }, 500);
  function show() { askedAt = made(); $('ckN').textContent = `${askedAt.toLocaleString('en-US')} launches today`; card.hidden = false; card.classList.remove('said'); speak(`${due} launches. How does your arm feel?`); }
  function hide() { const c = $('ckCard'); if (c) c.hidden = true; }
  function answer(a) {
    const n = made(), x = state(n), e = every() || 100; put('ll_checks', [...get('ll_checks', []), { d: dayK(), t: Date.now(), n, a }].slice(-400)); due = 0; let m;
    if (a === 'good') { x.next = (Math.floor(n / e) + 1) * e; m = `Good. I’ll ask again at ${x.next.toLocaleString('en-US')}.`; }
    else if (a === 'tired') { x.next = n + Math.round(e / 2); brk = Date.now() + 6e5; m = `Take 10 minutes. I’ll tell you when it’s up, and ask again in ${Math.round(e / 2)} launches.`; }
    else { x.sore = n; m = 'Stop here for today and let it rest. If it still hurts in a few days, or your arm feels weak or numb, see a doctor or physio.'; }
    save(); $('ckMsg').textContent = m; card.classList.add('said'); speak(m); clearTimeout(answer.t); answer.t = setTimeout(hide, a === 'sore' ? 12000 : 4500); if (window.LLDay) LLDay.render();
  }

  const css = document.createElement('style'); css.textContent = '#ckCard{position:fixed;z-index:9999;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom) + 74px);max-width:460px;margin:0 auto;box-sizing:border-box;padding:16px;border-radius:18px;background:#12142a;color:#f1efff;border:1px solid rgb(var(--c2l)/.5);box-shadow:0 14px 40px rgba(0,0,0,.6);font:16px/1.45 Inter,sans-serif}#ckCard[hidden]{display:none}#ckCard small{color:#b4b2d0;font-size:14px}#ckCard h2{margin:2px 0 12px;font-size:21px}#ckCard .ckb{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}#ckCard .ckb button{min-height:58px;padding:6px 4px;font-size:16px;line-height:1.2}#ckCard [data-ck=good]{border-color:#3ddc84}#ckCard [data-ck=tired]{border-color:#ffb545}#ckCard [data-ck=sore]{border-color:#ff6b5e}#ckMsg{margin:0;display:none}#ckCard.said .ckb,#ckCard.said h2,#ckCard.said small{display:none}#ckCard.said #ckMsg{display:block}.zenning #ckCard{bottom:calc(env(safe-area-inset-bottom) + 16px)}';
  document.head.appendChild(css);
  const card = document.createElement('div'); card.id = 'ckCard'; card.hidden = true; card.setAttribute('role', 'group'); card.setAttribute('aria-label', 'Arm check-in');
  card.innerHTML = '<small id="ckN"></small><h2>How does your arm feel?</h2><div class="ckb"><button data-ck="good">Good</button><button data-ck="tired">A little tired</button><button data-ck="sore">Sore</button></div><p id="ckMsg" role="status"></p>'; document.body.appendChild(card);
  card.addEventListener('click', e => { const b = e.target.closest('[data-ck]'); if (b) answer(b.dataset.ck); else if (card.classList.contains('said')) hide(); });
  const sel = $('sCheck'); if (sel) { const fill = () => { sel.value = String(every()); }; fill(); document.addEventListener('click', e => { if (e.target.closest('[data-go=settings]')) fill(); }); sel.onchange = () => { LL().cfg.checkEvery = +sel.value; LL().saveCfg(); st = null; put('ll_checkst', null); due = 0; hide(); }; setTimeout(fill, 2500); }
  window.LLCheck = { onLaunch, answer, read, line(day) { const l = read(day); return l.length ? 'Your arm: ' + l.map(c => `${WORD[c.a]} at ${c.n.toLocaleString('en-US')}`).join(', ') + '.' : ''; } };
})();
