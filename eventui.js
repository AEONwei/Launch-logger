/* Screens for event.html. #CODE opens it as a player, #host=CODE.KEY as a host or judge, #tv=CODE as a big screen. */
(() => {
  const $ = id => document.getElementById(id), app = $('app'), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', rand = n => Array.from(crypto.getRandomValues(new Uint32Array(n)), v => ABC[v % ABC.length]).join(''), clean = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const ls = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
  // no control or invisible characters in names
  const name = s => [...String(s || '')].filter(c => { const n = c.codePointAt(0); return n > 31 && !(n > 126 && n < 160) && !(n > 8202 && n < 8208) && !(n > 8231 && n < 8239) && !(n > 8287 && n < 8304) && n !== 65279; }).join('').trim().slice(0, 24);
  let X = null, code = '', key = '', role = '', E = null, up = true, tab = 'now', pick = {}, edit = null, off = [], last = {}, busy = false, autoT = 0, autoAt = 0, wake = null, draft = {};
  const here = () => location.origin + location.pathname, link = () => here() + '#' + code, hostLink = () => here() + '#host=' + code + '.' + key;
  let sayT; const say = t => { $('say').textContent = t; $('say').hidden = false; clearTimeout(sayT); sayT = setTimeout(() => { $('say').hidden = true; }, 3200); };
  const ref = p => X.F.ref(X.db, p), ev = p => ref('events/' + code + (p ? '/' + p : ''));
  const why = e => /permission/i.test((e && (e.code || '') + e.message) || '') ? 'That wasn’t allowed. The round may have moved on, or the database rules need updating.' : 'No connection. Check the internet and try again.';
  async function put(p, v) { try { await X.F.set(ev(p), v); return true; } catch (e) { say(why(e)); return false; } }
  const pname = id => id === 'bye' ? 'Bye' : (E.players && E.players[id] || {}).name || 'Removed player';
  const me = () => { if (!X || !E) return null; const f = EV.list(E.players).find(([, p]) => p.uid === X.uid); return f ? f[0] : null; };
  const norm = v => { if (!v || !v.meta) return null; v.players = v.players || {}; v.rounds = v.rounds || {}; v.results = v.results || {}; return v; };
  const order = r => EV.list(E.rounds[r]).sort((a, b) => a[0].slice(1) - b[0].slice(1)), spot = t => { const n = E.meta.tables || 0; return n && t > n ? { t: (t - 1) % n + 1, w: Math.floor((t - 1) / n) + 1 } : { t, w: 1 }; }, where = t => { const s = spot(t); return 'Table ' + s.t + (s.w > 1 ? `, match ${s.w} there` : ''); };

  /* ---------- pieces ---------- */
  const net = () => up ? '' : '<div id="net">No connection. Trying again…</div>';
  function mrow(r, [m, p], tap) {
    const x = EV.result(E, r, m), s = spot(p.t), w = k => x.s === 'done' && x.w === k ? ' class="wn"' : '', sc = x.s === 'done' && !x.bye ? (x.w === 'a' ? `${E.meta.to}–${x.l}` : `${x.l}–${E.meta.to}`) : '';
    const st = x.bye ? 'Free win' : x.s === 'done' ? sc : x.s === 'half' ? `<small>${esc(pname(p[x.by]))} reported</small>Check` : x.s === 'clash' ? '<small>They disagree</small>Fix' : 'Playing';
    return `<${tap ? 'button' : 'div'} class="m ${x.s}" ${tap ? `data-a="edit" data-v="${r}/${m}"` : ''}><b>${p.b === 'bye' ? '–' : s.t}</b><span><span${w('a')}>${esc(pname(p.a))}</span> <small style="display:inline">vs</small> <span${w('b')}>${esc(pname(p.b))}</span>${s.w > 1 ? `<small>Match ${s.w} at this table</small>` : ''}</span><em>${st}</em></${tap ? 'button' : 'div'}>`;
  }
  function standings(full) {
    const T = EV.table(E), id = me(), cut = E.meta.cut, n = T.filter(p => !p.drop).length; let c = 0;
    return `<table><thead><tr><th>#</th><th>Player</th><th>W–L</th><th>Opp.</th><th>Pts ±</th></tr></thead><tbody>${T.map((p, i) => { if (!p.drop) c++; return `<tr class="${p.id === id ? 'me ' : ''}${p.drop ? 'x ' : ''}${cut && c === Math.min(cut, n) && !p.drop ? 'cut' : ''}"><td>${i + 1}</td><td>${esc(p.name)}${p.drop ? ' (left)' : ''}</td><td>${p.w}–${p.l}</td><td>${p.bh}</td><td>${p.diff > 0 ? '+' : ''}${p.diff}</td></tr>`; }).join('')}</tbody></table>${full ? `<p class="mu" style="font-size:13px;margin:10px 0 0">Ties are broken by how many wins your opponents have, then points difference.${cut ? ` The top ${cut} go through to the knockout.` : ''}</p>` : ''}`;
  }
  const knock = () => { const m = E.meta; if (!(m.round > m.rounds)) return ''; let h = ''; for (let r = m.rounds + 1; r <= m.round; r++) h += `<h2 style="margin-top:12px">${EV.roundName(E, r)}</h2>${order(r).map(x => mrow(r, x, role === 'host')).join('')}`; return h; };
  function champ() { const id = EV.champion(E); return id ? `<div class="c champ"><small>Champion</small><b>${esc(pname(id))}</b></div>` : ''; }

  /* ---------- reporting: who won, then the loser's points ---------- */
  function reporter(p, d, host) {
    const A = esc(host ? pname(p.a) : 'I'), B = host ? esc(pname(p.b)) : '', to = E.meta.to;
    return `<div class="two"><button class="${host ? '' : 'win'} ${d.w === 'a' ? 'on' : ''}" data-a="pw" data-v="a">${host ? A + '<br><small>won</small>' : 'I won'}</button><button class="${host ? '' : 'los'} ${d.w === 'b' ? 'on' : ''}" data-a="pw" data-v="b">${host ? B + '<br><small>won</small>' : 'I lost'}</button></div>
      ${d.w ? `<p style="margin:14px 0 0">${host ? 'Points the loser got' : d.w === 'a' ? 'Points they got' : 'Points I got'}</p><div class="num">${Array.from({ length: to }, (_, i) => `<button class="${d.l === i ? 'on' : ''}" data-a="pl" data-v="${i}">${i}</button>`).join('')}</div>` : ''}
      ${d.w && d.l != null ? `<button class="go" data-a="${host ? 'rule' : 'send'}">${host ? 'Save result' : `Send ${d.w === 'a' ? to + '–' + d.l + ' win' : d.l + '–' + to + ' loss'}`}</button>` : ''}`;
  }

  /* ---------- player ---------- */
  function vPlayer() {
    const id = me(), M = E.meta, r = M.round || 0; let h = net() + `<div class="r sb" style="margin:0 0 14px"><h1>${esc(M.name)}</h1><small>${EV.list(E.players).filter(x => !x[1].drop).length} players</small></div>`;
    if (!id) {
      const cl = E.claims && E.claims[X.uid]; if (cl) return h + `<div class="c"><h2>Waiting for the host</h2><p>You asked to play as <b>${esc(pname(cl))}</b>. The host needs to approve this phone.</p><button data-a="unclaim">Cancel</button></div>`;
      return h + (M.open ? `<form class="c" id="join"><h2>Join this tournament</h2><label>Your name or blader name<input id="nm" maxlength="24" autocomplete="nickname" required value="${esc(draft.nm || ls('ll_ev_name') || '')}"></label><p class="mu" style="font-size:14px">Everyone in the tournament can see it. A nickname is fine.</p><button class="go">Join</button></form>` : '<div class="c"><h2>Sign-up is closed</h2><p style="margin:0">Ask the host to add you, or watch the standings below.</p></div>')
        + (EV.list(E.players).length ? `<details class="c"><summary>I’m already on the list</summary><p class="mu" style="margin:10px 0">New phone, or the host added you? Pick your name and the host will approve it.</p>${EV.list(E.players).map(([k, p]) => `<div class="pl"><span>${esc(p.name)}</span><button class="s" data-a="claim" data-v="${esc(k)}">That’s me</button></div>`).join('')}</details>` : '') + (r ? `<div class="c"><h2>Standings</h2>${standings(1)}</div>` : '');
    }
    const P = E.players[id], row = EV.table(E).find(p => p.id === id); h += champ();
    if (!r) h += `<div class="c" style="text-align:center"><h2>You’re in, ${esc(P.name)}</h2><p>Keep this page open. Your first match shows up here when the host starts.</p></div><div class="c"><h2>Players</h2>${EV.list(E.players).map(([, p]) => esc(p.name)).join(', ')}</div>`;
    else {
      const mt = order(r).find(([, p]) => p.a === id || p.b === id), left = EV.open(E).length;
      if (mt) {
        const [m, p] = mt, side = p.a === id ? 'a' : 'b', opp = side === 'a' ? p.b : p.a, x = EV.result(E, r, m), mine = (E.results[r] && E.results[r][m] || {})[side], s = spot(p.t), win = w => w === side;
        const score = q => win(q.w) ? `${M.to}–${q.l} win for you` : `${q.l}–${M.to} loss for you`;
        h += `<div class="c"><div class="r sb"><b>${EV.roundName(E, r)}</b><small>Won ${row.w}, lost ${row.l}</small></div>`;
        if (p.b === 'bye') h += '<h2 style="margin-top:10px">You have a free win this round</h2><p>There’s an odd number of players. Take a break and stay close.</p>';
        else {
          h += `<div class="tb"><small>Table</small>${s.t}${s.w > 1 ? `<small>Match ${s.w} at this table</small>` : ''}</div><div class="vs"><span>${esc(P.name)}</span><i>vs</i><span>${esc(pname(opp))}</span></div>`;
          if (x.s === 'done') h += `<div class="c ${win(x.w) ? 'win' : 'los'}" style="margin:0;text-align:center"><h2 style="margin:0">${win(x.w) ? 'You won' : 'You lost'} ${win(x.w) ? M.to + '–' + x.l : x.l + '–' + M.to}</h2></div><p style="margin:12px 0 0;text-align:center">${EV.next(E) === 'done' ? '' : left ? `Waiting for ${left} more match${left === 1 ? '' : 'es'}.` : 'Round finished. The next one starts soon.'}</p>`;
          else if (mine && !pick.fix) h += x.s === 'clash' ? `<h2 class="bad">Your scores don’t match</h2><p>You sent a ${score(mine)}. ${esc(pname(opp))} sent something different. Check with them, then fix it here, or call the host.</p><button data-a="fix">Change my report</button>` : `<h2>Sent: ${score(mine)}</h2><p>Waiting for ${esc(pname(opp))} to confirm.</p><button data-a="fix">Change it</button>`;
          else if (x.s === 'half' && !pick.fix) h += `<h2>${esc(pname(opp))} reported a ${score(x)}</h2><p>Is that right?</p><div class="two"><button class="win" data-a="agree">Yes</button><button data-a="fix">No, fix it</button></div>`;
          else h += `<h2>How did it go? First to ${M.to}</h2>` + reporter(p, pick, false);
        } h += '</div>';
      } else h += `<div class="c"><h2>${P.drop ? 'You’ve left the tournament' : EV.next(E) === 'done' ? 'That’s the end. Thanks for playing' : r > M.rounds ? 'You’re out of the knockout. Thanks for playing' : 'You’re in from the next round'}</h2><p style="margin:0">You’ve won ${row ? row.w : 0} and lost ${row ? row.l : 0}.</p></div>`;
      h += (r > M.rounds ? `<div class="c">${knock()}</div>` : '') + `<div class="c"><h2>Standings</h2>${standings(1)}</div>`;
    }
    if (EV.next(E) !== 'done') h += `<button class="s" data-a="drop">${P.drop ? 'Rejoin from the next round' : 'Leave the tournament'}</button>`; return h;
  }

  /* ---------- host ---------- */
  function vHost() {
    const M = E.meta, r = M.round || 0, act = EV.list(E.players).filter(x => !x[1].drop).length, nx = EV.next(E), tot = r ? order(r).length : 0, left = r ? EV.open(E).length : 0, wait = r ? order(r).filter(([m]) => EV.result(E, r, m).s === 'half').length : 0, cl = EV.list(E.claims);
    let h = net() + `<div class="r sb" style="margin:0 0 12px"><h1>${esc(M.name)}</h1><small>Hosting · ${act} players</small></div>` + (cl.length ? `<div class="c" style="border-color:var(--g)"><h2>Approve a phone</h2>${cl.map(([u, p]) => `<div class="pl"><span>Someone says they’re <b>${esc(pname(p))}</b></span><span class="r"><button class="s" data-a="ok" data-v="${esc(u)}">Approve</button><button class="s" data-a="nok" data-v="${esc(u)}">No</button></span></div>`).join('')}</div>` : '') + champ();
    h += `<div class="tabs">${[['now', r ? EV.roundName(E, r) : 'Sign-up'], ['st', 'Standings'], ['pl', 'Players'], ['set', 'Settings']].map(([k, n]) => `<button class="${tab === k ? 'on' : ''}" data-a="tab" data-v="${k}">${n}</button>`).join('')}</div>`;
    if (edit) { const p = (E.rounds[edit.r] || {})[edit.m]; if (p && p.b !== 'bye') return h + `<div class="c"><div class="r sb"><h2>${where(p.t)}</h2><button class="s" data-a="noedit">Close</button></div>${(() => { const x = EV.result(E, edit.r, edit.m), q = k => { const v = (E.results[edit.r] && E.results[edit.r][edit.m] || {})[k]; return v ? `${esc(pname(p[k]))} reported that ${esc(pname(p[v.w]))} won ${M.to}–${v.l}.` : ''; }; return x.s === 'done' ? '<p>This match has a result. Saving replaces it.</p>' : `<p>${[q('a'), q('b')].filter(Boolean).join(' ') || 'Nobody has reported yet.'}</p>`; })()}${edit.r < r ? '<p class="bad">This round is over. Changing it updates the standings, but not pairings already made.</p>' : ''}${reporter(p, edit, true)}</div>`; edit = null; }
    if (tab === 'now') {
      if (!r) h += `<div class="c"><div class="qr" id="qr"></div><p class="code">${code}</p><p style="text-align:center">Players scan this with their camera, or open <b>${esc(here().replace(/^https?:\/\//, ''))}</b> and type the code.</p><div class="r" style="justify-content:center"><button class="s" data-a="copy" data-v="p">Copy player link</button><button class="s" data-a="tv">Big screen</button></div></div>
        <div class="c"><h2>${act} signed up</h2><p>${EV.list(E.players).map(([, p]) => esc(p.name)).join(', ') || 'Nobody yet.'}</p><form class="r" id="add" style="flex-wrap:nowrap"><input id="an" maxlength="24" placeholder="Add someone without a phone"><button>Add</button></form></div>
        <div class="c"><h2>${M.rounds} Swiss round${M.rounds === 1 ? '' : 's'}${M.cut ? `, then top ${M.cut}` : ''}, first to ${M.to}</h2><p class="mu">${act > 1 && M.rounds !== EV.advise(act) ? `For ${act} players, ${EV.advise(act)} rounds is the usual number. <button class="s" data-a="adv">Use ${EV.advise(act)}</button>` : 'Change this in Settings.'}</p><button class="go" data-a="next" ${act < 2 ? 'disabled' : ''}>Start round 1</button></div>`;
      else {
        h += `<div class="c"><div class="r sb"><b>${tot - left} of ${tot} matches done</b><small>${M.started ? Math.max(0, Math.round((Date.now() - M.started) / 6e4)) + ' min' : ''}</small></div><div class="bar"><i style="width:${tot ? (tot - left) / tot * 100 : 0}%"></i></div>
          ${nx === 'playing' ? (wait ? `<button data-a="acc">Accept ${wait} one-sided report${wait === 1 ? '' : 's'}</button>` : '<p class="mu" style="margin:0">Players report their own scores. Tap a match to enter or fix one.</p>') : nx === 'done' ? `<p>All finished.</p><button data-a="copy" data-v="s">Copy final standings</button>` : `<button class="go" data-a="next">${nx === 'cut' ? (r === M.rounds ? `Start the top ${M.cut}` : 'Start the next knockout round') : `Start round ${r + 1}`}</button>${M.auto && M.host === X.uid ? `<p class="mu" id="auto" style="margin:10px 0 0;text-align:center"></p>` : ''}`}</div>
          ${order(r).sort((a, b) => ({ clash: 0, half: 1, wait: 2, done: 3 }[EV.result(E, r, a[0]).s] - { clash: 0, half: 1, wait: 2, done: 3 }[EV.result(E, r, b[0]).s]) || a[1].t - b[1].t).map(x => mrow(r, x, x[1].b !== 'bye')).join('')}
          ${r > 1 ? `<details class="c" style="margin-top:14px"><summary>Earlier rounds</summary>${Array.from({ length: r - 1 }, (_, i) => r - 1 - i).map(q => `<h2 style="margin-top:14px">${EV.roundName(E, q)}</h2>${order(q).map(x => mrow(q, x, x[1].b !== 'bye')).join('')}`).join('')}</details>` : ''}`;
      }
    }
    if (tab === 'st') h += `<div class="c">${standings(1)}</div>${r > M.rounds ? `<div class="c">${knock()}</div>` : ''}`;
    if (tab === 'pl') h += `<div class="c"><form class="r" id="add" style="flex-wrap:nowrap;margin:0 0 10px"><input id="an" maxlength="24" placeholder="Add a player"><button>Add</button></form>${EV.list(E.players).sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([k, p]) => `<div class="pl ${p.drop ? 'x' : ''}"><span>${esc(p.name)}${p.uid ? '' : ' <small>(no phone)</small>'}</span><button class="s" data-a="${r ? 'hdrop' : 'rm'}" data-v="${esc(k)}">${r ? (p.drop ? 'Bring back' : 'Drop') : 'Remove'}</button></div>`).join('') || '<p>Nobody yet.</p>'}</div>`;
    if (tab === 'set') h += `<form class="c" id="cfg">${form(M, r)}<button class="go">Save</button></form><div class="c"><h2>Share</h2><div class="r"><button class="s" data-a="copy" data-v="p">Copy player link</button><button class="s" data-a="tv">Big screen</button><button class="s" data-a="copy" data-v="h">Copy judge link</button></div><p class="mu" style="font-size:14px;margin:10px 0 0">The judge link gives full control. Save it somewhere safe: it’s also how you get back in from another phone.</p></div><button class="s bad" data-a="del">Delete this tournament</button>`;
    return h;
  }
  const opt = (v, cur, n) => `<option value="${v}"${+v === +cur ? ' selected' : ''}>${n || v}</option>`;
  const form = (M, r) => `<label>Tournament name<input name="name" maxlength="60" required value="${esc(M.name)}"></label><div class="f2"><label>Matches are first to<select name="to" ${r ? 'disabled' : ''}>${[3, 4, 5, 7].map(v => opt(v, M.to, v + ' points')).join('')}</select></label><label>Swiss rounds<select name="rounds" ${r > M.rounds ? 'disabled' : ''}>${Array.from({ length: 9 }, (_, i) => i + 1).filter(v => v >= r).map(v => opt(v, M.rounds)).join('')}</select></label><label>Then a knockout<select name="cut" ${r > M.rounds ? 'disabled' : ''}>${opt(0, M.cut, 'No, Swiss only')}${[2, 4, 8, 16].map(v => opt(v, M.cut, v === 2 ? 'Final only' : 'Top ' + v)).join('')}</select></label><label>Stadiums you have<input name="tables" type="number" inputmode="numeric" min="0" max="200" value="${M.tables || ''}" placeholder="One per match"></label></div>
    <label class="ck"><input type="checkbox" name="open" ${M.open ? 'checked' : ''}> People can sign up themselves</label><label class="ck"><input type="checkbox" name="auto" ${M.auto ? 'checked' : ''}> Start the next round by itself, 20 seconds after the last result</label>`;
  const readForm = f => ({ name: f.name.value === undefined ? '' : f.elements.name.value.trim().slice(0, 60) || 'Tournament', to: +f.elements.to.value, rounds: +f.elements.rounds.value, cut: +f.elements.cut.value, tables: Math.max(0, Math.min(200, Math.round(+f.elements.tables.value || 0))), open: f.elements.open.checked, auto: f.elements.auto.checked });

  function vHome(msg) {
    const mine = ls('ll_ev_host') || []; return `<div class="r sb" style="margin:0 0 14px"><h1>Tournaments</h1><a href="index.html" style="color:var(--mu)">Launch Logger</a></div>${msg ? `<div class="c bad">${esc(msg)}</div>` : ''}<form class="c" id="enter"><h2>Join one</h2><div class="r" style="flex-wrap:nowrap"><input id="cd" maxlength="5" placeholder="5-letter code" autocapitalize="characters" autocomplete="off" style="text-transform:uppercase;letter-spacing:.15em"><button>Open</button></div></form>
      ${mine.length ? `<div class="c"><h2>Ones I’m running</h2>${mine.map(m => `<div class="pl"><span>${esc(m.n)} <small>${esc(m.c)}</small></span><button class="s" data-a="reopen" data-v="${esc(m.c)}.${esc(m.k)}">Open</button></div>`).join('')}</div>` : ''}
      <form class="c" id="make"><h2>Run one</h2>${form({ name: '', to: 4, rounds: 5, cut: 0, open: true, auto: false }, 0)}<button class="go">Create tournament</button></form>`;
  }
  function vTv() {
    const M = E.meta, r = M.round || 0; return `<div class="r sb" style="margin:0 0 18px;flex-wrap:nowrap"><div><h1>${esc(M.name)}</h1><p style="font-size:24px;margin:4px 0 0">${r ? EV.roundName(E, r) + ' · ' + (order(r).length - EV.open(E).length) + ' of ' + order(r).length + ' done' : EV.list(E.players).length + ' signed up'}</p></div><div class="r" style="flex-wrap:nowrap"><div style="text-align:right"><p class="code" style="margin:0">${code}</p><small>Scan to ${M.open ? 'join or ' : ''}report</small></div><div class="qr" id="qr"></div></div></div>${champ()}<div class="g"><div class="${r > M.rounds ? '' : 'ms'}">${r > M.rounds ? knock() : r ? order(r).map(x => mrow(r, x, false)).join('') : EV.list(E.players).map(([, p]) => `<div class="m"><b>✓</b><span>${esc(p.name)}</span></div>`).join('')}</div><div class="c">${standings(0)}</div></div>`;
  }

  /* ---------- drawing ---------- */
  function draw() {
    if (!E) return; const a = document.activeElement, typing = a && app.contains(a) && /INPUT|SELECT/.test(a.tagName) && a.type !== 'checkbox'; if (typing) { draw.late = true; return; } draw.late = false;
    const op = [...app.querySelectorAll('details')].map(d => d.open), y = scrollY; app.innerHTML = role === 'tv' ? vTv() : role === 'host' ? vHost() : vPlayer(); app.querySelectorAll('details').forEach((d, i) => { d.open = !!op[i]; }); scrollTo(0, y); qr(); alerts(); auto();
  }
  document.addEventListener('focusout', () => setTimeout(() => draw.late && draw(), 150));
  async function qr() {
    const el = $('qr'); if (!el) return; const t = link(); if (qr.t === t) { el.innerHTML = qr.h; return; }
    try { if (!window.qrcode) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); const q = window.qrcode(0, 'M'); q.addData(t); q.make(); qr.t = t; qr.h = q.createSvgTag(4, 2); if ($('qr')) $('qr').innerHTML = qr.h; } catch (e) { if ($('qr')) $('qr').hidden = true; }
  }
  // a new match buzzes and beeps, so nobody has to watch the page
  let ac = null; document.addEventListener('click', () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {} }, { passive: true });
  function ping() { try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {} try { [660, 880, 1320].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .16; o.frequency.value = f; g.gain.setValueAtTime(.2, t); g.gain.exponentialRampToValueAtTime(.001, t + .15); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .16); }); } catch (e) {} }
  function alerts() { const r = E.meta.round || 0; if (last.r != null && r > last.r) { pick = {}; edit = null; ping(); document.title = EV.roundName(E, r) + ' · ' + E.meta.name; if (role === 'player') scrollTo(0, 0); } else if (role === 'host') { const c = r ? order(r).filter(([m]) => EV.result(E, r, m).s === 'clash').length : 0; if (c > (last.c || 0)) { ping(); say('Two players sent different scores'); } last.c = c; } last.r = r; }
  function auto() { // only the phone that created the event does this, so two hosts can't both start a round
    const n = EV.next(E), go = role === 'host' && E.meta.auto && E.meta.host === X.uid && E.meta.round > 0 && (n === 'swiss' || n === 'cut') && !edit; if (!go) { clearInterval(autoT); autoT = 0; return; } if (!autoT) { autoAt = Date.now() + 20000; autoT = setInterval(tick, 500); } tick();
  }
  function tick() { const s = Math.ceil((autoAt - Date.now()) / 1000), el = $('auto'); if (s <= 0) { clearInterval(autoT); autoT = 0; ACT.next(); } else if (el) el.innerHTML = `Starts by itself in ${s} s. <button class="s" data-a="hold">Wait</button>`; }

  /* ---------- joining a page to an event ---------- */
  async function connect() { if (!X) { X = await window.LLFbRoom.open(); X.F.onValue(ref('.info/connected'), s => { const was = up; up = s.val() === true; if (was !== up) setTimeout(() => draw(), up ? 0 : 1500); }); } return X; }
  async function watch(c, as) {
    off.splice(0).forEach(f => f()); code = c; role = as; E = null; last = {}; pick = {}; document.body.classList.toggle('tv', as === 'tv'); app.innerHTML = '<p class="mu">Connecting…</p>'; up = true;
    off.push(X.F.onValue(ev(), s => { const v = norm(s.val()); if (!v) { home(E ? 'That tournament was deleted.' : 'There’s no tournament with the code ' + c + '.'); return; } E = v; if (as === 'player' || as === 'tv') document.title = v.meta.name; draw(); }, e => home(why(e))));
    try { if (!wake && navigator.wakeLock && as !== 'player') wake = await navigator.wakeLock.request('screen'); } catch (e) {}
  }
  function home(msg) { off.splice(0).forEach(f => f()); E = null; role = ''; code = ''; document.body.classList.remove('tv'); history.replaceState(null, '', location.pathname); app.innerHTML = vHome(msg); }
  async function route() {
    const h = decodeURIComponent(location.hash.slice(1)); if (!h) { app.innerHTML = vHome(); return; } app.innerHTML = '<p class="mu">Connecting…</p>';
    try { await connect(); } catch (e) { app.innerHTML = vHome(e.code === 'guest_off' ? 'Guest sign-in is off in Firebase.' : 'No connection. Check the internet and try again.'); return; }
    if (h.startsWith('host=')) { const [c, k] = h.slice(5).split('.'); try { await X.F.set(ref(`staff/${clean(c)}/${X.uid}`), k); } catch (e) { home('That host link doesn’t work.'); return; } key = k; await watch(clean(c), 'host'); remember(); } else if (h.startsWith('tv=')) watch(clean(h.slice(3)), 'tv'); else watch(clean(h).slice(0, 5), 'player');
  }
  function remember(n) { const L = (ls('ll_ev_host') || []).filter(x => x.c !== code); L.unshift({ c: code, k: key, n: n || (E && E.meta.name) || 'Tournament' }); ls('ll_ev_host', L.slice(0, 12)); }

  const side = () => { const r = E.meta.round, id = me(), f = order(r).find(([, p]) => p.a === id || p.b === id); return f && { r, m: f[0], p: f[1], s: f[1].a === id ? 'a' : 'b' }; };
  let armT = 0; const sure = (b, t) => { if (b.dataset.s && Date.now() - armT < 5000) return true; armT = Date.now(); b.dataset.s = 1; b.textContent = t; return false; };
  const ACT = {
    tab(v) { tab = v; edit = null; draw(); scrollTo(0, 0); }, pw(v) { (edit || pick).w = v; draw(); }, pl(v) { (edit || pick).l = +v; draw(); }, fix() { pick = { fix: true }; draw(); },
    async send() { const q = side(); if (!q || pick.w == null || pick.l == null) return; const w = pick.w === 'a' ? q.s : q.s === 'a' ? 'b' : 'a', l = pick.l; if (await put(`results/${q.r}/${q.m}/${q.s}`, { w, l })) { pick = {}; say('Sent'); draw(); } },
    async agree() { const q = side(), x = q && EV.result(E, q.r, q.m); if (x && x.s === 'half' && await put(`results/${q.r}/${q.m}/${q.s}`, { w: x.w, l: x.l })) say('Confirmed'); },
    async drop(v, b) { const id = me(), d = !!E.players[id].drop; if (!d && !sure(b, 'Tap again to leave')) return; await put(`players/${id}/drop`, !d); },
    claim: v => put('claims/' + X.uid, v), unclaim: () => X.F.remove(ev('claims/' + X.uid)).catch(e => say(why(e))),
    async ok(u) { const p = E.claims[u]; if (E.players[p] && await put(`players/${p}/uid`, u)) X.F.remove(ev('claims/' + u)).catch(() => {}); }, nok: u => X.F.remove(ev('claims/' + u)).catch(e => say(why(e))),
    edit(v) { const [r, m] = v.split('/'), x = EV.result(E, r, m); edit = { r: +r, m, w: x.s === 'done' ? x.w : null, l: x.s === 'done' ? x.l : null }; draw(); scrollTo(0, 0); }, noedit() { edit = null; draw(); },
    async rule() { const q = edit; if (await put(`results/${q.r}/${q.m}/f`, { w: q.w, l: q.l })) { edit = null; say('Saved'); draw(); } },
    async acc() { const r = E.meta.round; for (const [m] of order(r)) { const x = EV.result(E, r, m); if (x.s === 'half') await put(`results/${r}/${m}/f`, { w: x.w, l: x.l }); } },
    async next() {
      if (busy || !E) return; const n = EV.next(E); if (n === 'playing' || n === 'done') return; busy = true; const r = (E.meta.round || 0) + 1, P = EV.pairs(E), o = {}; P.forEach(([a, b], i) => { o['m' + i] = { a, b, t: b === 'bye' ? 0 : i + 1 }; });
      if (P.length && await put('rounds/' + r, o) && await put('meta/started', Date.now()) && await put('meta/rk', String(r))) await put('meta/round', r); busy = false; tab = 'now'; draw(); scrollTo(0, 0);
    },
    hold() { clearInterval(autoT); autoT = 1; const e = $('auto'); if (e) e.textContent = 'Paused. Tap the button above when you’re ready.'; }, adv: () => put('meta/rounds', EV.advise(EV.list(E.players).filter(x => !x[1].drop).length)),
    rm(v, b) { if (sure(b, 'Tap again')) X.F.remove(ev('players/' + v)).catch(e => say(why(e))); }, hdrop: v => put(`players/${v}/drop`, !E.players[v].drop),
    async copy(v) { const t = v === 'p' ? link() : v === 'h' ? hostLink() : E.meta.name + '\n' + EV.table(E).map((p, i) => `${i + 1}. ${p.name} ${p.w}–${p.l}`).join('\n') + (EV.champion(E) ? '\nChampion: ' + pname(EV.champion(E)) : ''); try { await navigator.clipboard.writeText(t); say('Copied'); } catch (e) { prompt('Copy this', t); } },
    tv() { open(here() + '#tv=' + code, '_blank') || (location.href = here() + '#tv=' + code); }, reopen(v) { location.hash = 'host=' + v; },
    async del(v, b) { if (!sure(b, 'Tap again to delete it for everyone')) return; try { await X.F.remove(ev()); ls('ll_ev_host', (ls('ll_ev_host') || []).filter(x => x.c !== code)); } catch (e) { say(why(e)); } }
  };
  document.addEventListener('click', e => { const b = e.target.closest('#app [data-a]'); if (b && !b.disabled) ACT[b.dataset.a](b.dataset.v, b); });
  document.addEventListener('input', e => { if (e.target.id === 'nm') draft.nm = e.target.value; });
  document.addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target; if (document.activeElement) document.activeElement.blur();
    if (f.id === 'enter') { const c = clean($('cd').value); if (c.length === 5) location.hash = c; else say('Codes have 5 letters and numbers'); }
    if (f.id === 'join') { const n = name($('nm').value); if (!n) return; if (EV.list(E.players).some(([, p]) => p.name.toLowerCase() === n.toLowerCase())) { say('That name is taken. Add an initial'); return; } ls('ll_ev_name', n); if (await put('players/' + X.uid, { name: n, uid: X.uid, n: Date.now() })) draw(); }
    if (f.id === 'add') { const n = name($('an').value); if (!n) return; if (EV.list(E.players).some(([, p]) => p.name.toLowerCase() === n.toLowerCase())) { say('That name is taken'); return; } $('an').value = ''; await put('players/h' + rand(8), { name: n, n: Date.now() }); draw(); if ($('an')) $('an').focus(); }
    if (f.id === 'cfg') { const v = readForm(f), r = E.meta.round || 0; if (await put('meta', { ...E.meta, ...v, rounds: r > E.meta.rounds ? E.meta.rounds : Math.max(r, v.rounds), cut: r > E.meta.rounds ? E.meta.cut : v.cut, to: r ? E.meta.to : v.to })) { say('Saved'); remember(v.name); draw(); } }
    if (f.id === 'make') {
      const v = readForm(f), b = f.querySelector('.go'); b.disabled = true; b.textContent = 'Creating…';
      try { await connect(); key = rand(20); for (let i = 0; ; i++) { code = rand(5); try { await X.F.set(ref('eventKeys/' + code), key); break; } catch (er) { if (i > 2) throw er; } } await X.F.set(ref(`staff/${code}/${X.uid}`), key); await X.F.set(ev('meta'), { ...v, host: X.uid, round: 0, t: Date.now() }); remember(v.name); history.replaceState(null, '', '#host=' + code + '.' + key); tab = 'now'; await watch(code, 'host'); }
      catch (er) { b.disabled = false; b.textContent = 'Create tournament'; say(/permission/i.test(er.code + er.message) ? 'The database needs its new rules first. Paste them into Firebase, then try again.' : why(er)); }
    }
  });
  addEventListener('hashchange', route); setInterval(() => { if (E && role === 'host' && tab === 'now' && !edit) draw(); }, 30000); route();
})();
