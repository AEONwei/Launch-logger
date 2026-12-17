/* Tournament log: my deck, who I faced, every round's beys, finish, score and true RPM.
   Every logged round feeds Matchups, which shows how each bey really does against each other bey.
   A round is { m, o } = index of my bey and theirs, w = 1 I won / 0 they won, f = finish, rpm, orpm. */
(() => {
  const $ = id => document.getElementById(id), LL = () => window.LL;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => n == null || isNaN(n) ? '—' : Math.round(n).toLocaleString('en-US'), uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const FIN = { spin: ['Spin', 1], over: ['Over', 2], burst: ['Burst', 2], xtreme: ['Xtreme', 3], pen: ['Penalty', 1] };

  /* ---------- parts. "Name/Hasbro name", a leading < means left spin ---------- */
  const BLADES = ('Aero Pegasus|Bear Scratch/Savage Bear|Bison Valor/Valor Bison|Black Shell/Obsidian Shell|Bullet Griffon/Rocket Griffon|Clock Mirage/Mirage Clock|<Cobalt Dragoon|Cobalt Drake|Crimson Garuda/Scarlet Garuda|Croc Crunch/Bite Croc|<Dragoon Storm|Driger Slash|Dran Buster/Buster Dran|Dran Dagger/Dagger Dran|Dran Strike/Strike Dran|Dran Sword/Sword Dran|Dran Sword V2|Dranzer Spiral|Draciel Shield|Ghost Circle/Circle Ghost|Glory Valkyrie/Glory Valkerion|Goat Tackle/Tackle Goat|Golem Rock/Rock Golem|Heavens Ring/Ring Aether|Hells Chain/Chain Incendio|Hells Hammer/Hammer Incendio|Hells Nether/Nether Incendio|Hells Scythe/Scythe Incendio|Hells Scythe V2|Hurricane Enlil/Enlil Hurricane|Impact Drake|Knight Lance/Lance Knight|Knight Mail/Mail Knight|Knight Shield/Helm Knight|Knight Shield V2|Leon Claw/Claw Leon|Leon Crest/Crest Leon|<Lightning L-Drago|<Luster Dragoon|Mammoth Tusk/Tusk Mammoth|<Meteor Dragoon/Meteoroid Dragoon|Mummy Curse/Curse Mummy|Orochi Cluster/Coil Orochi|Phoenix Feather/Feather Phoenix|Phoenix Rudder/Rudder Phoenix|Phoenix Wing/Soar Phoenix|Ptera Swing/Talon Ptera|Quetzalcoatlus|Rhino Horn/Horn Rhino|Rock Leone|Samurai Calibur/Calibur Samurai|Samurai Saber/Saber Samurai|Samurai Steel/Steel Samurai|Scorpio Spear/Spear Scorpio|Shark Edge/Keel Shark|Shark Gill/Gill Shark|Shark Scale/Scale Shark|Shelter Drake|Shinobi Knife/Knife Shinobi|Shinobi Shadow/Shadow Shinobi|Sieg Superion/Suppress Superion|Silver Wolf/Sterling Wolf|Sphinx Cowl/Cowl Sphinx|Spinosaurus|Storm Pegasis/Storm Pegasus|Storm Spriggan/Storm Spryzen|Tricera Press/Brace Triceratops|Tricera Spiky/Ridge Triceratops|Tyranno Beat/Beat Tyranno|Tyranno Roar/Roar Tyranno|Unicorn Sting/Sting Unicorn|Vanish Lucifer|Vice Tiger/Pearl Tiger|Victory Valkyrie/Victory Valtryek|Viper Tail/Tail Viper|Whale Wave/Tide Whale|Wizard Arrow/Arrow Wizard|Wizard Arrow V2|Wizard Rod/Wand Wizard|Wyvern Gale/Gale Wyvern|Wyvern Hover/Hover Wyvern|Xeno Xcalibur/Xeno Xcalius'
    + '|Bahamut Blitz/Blitz Bahamut|Brachio Whip|Cerberus Dark|Cerberus Flame/Flame Cerberus|Dran Brave/Courage Dran|Emperor Might|Eva Arc|Eva Brave|Eva Brush|Fox Brush|Hells Reaper|Knight Fortress|Leon Fang|Pegasus Blast/Blast Pegasus|Perseus Dark|Phoenix Flare|Ragna Rage|Sol Eclipse|Valkyrie Volt|Whale Flame|Wizard Arc|Wolf Flame|Wolf Hunt'
    + '|Aegis Rampart/Rampart Aegis|Bat Gust/Gust Bat|Crab Clamp|Cyclops Eye/Glare Cyclops|Horus Shatter|Jaguar Clutch/Seize Jaguar|Kong Yell/Yell Kong|Medusa Stun/Stun Medusa|Shinobi Shuriken/Cutter Shinobi|Viking Hack/Hack Viking').split('|')
    .map(x => { const left = x[0] === '<', [n, alt = ''] = x.replace('<', '').split('/'); return { n, alt, left }; });
  const RATS = '0-60 0-70 0-80 1-50 1-60 1-70 1-80 2-60 2-70 2-80 3-60 3-70 3-80 3-85 4-50 4-55 4-60 4-70 4-80 5-50 5-60 5-70 5-80 6-60 6-70 6-80 7-55 7-60 7-70 7-80 8-70 8-80 9-60 9-65 9-70 9-80 M-65 M-85'.split(' ').map(n => ({ n, alt: '' }));
  const BITS = 'A:Accel|B:Ball|BS:Bound Spike|C:Cyclone|D:Dot|DB:Disk Ball|DS:Disk Spike|E:Elevate|F:Flat|FB:Free Ball|FF:Free Flat|G:Glide|GB:Gear Ball|GF:Gear Flat|GN:Gear Needle|GP:Gear Point|GR:Gear Rush|GU:Gear Unite|H:Hexa|HN:High Needle|HT:High Taper|I:Ignition|J:Jolt|K:Kick|L:Level|LC:Low Cyclone|LF:Low Flat|LO:Low Orb|LP:Low Point|LR:Low Rush|M:Merge|MN:Metal Needle|MT:Metal Taper|N:Needle|Nr:Narrow|O:Orb|Op:Operate|P:Point|Q:Quake|R:Rush|RA:Rubber Accel|S:Spike|T:Taper|TK:Trans Kick|TP:Trans Point|Tr:Turbo|U:Unite|UF:Under Flat|UN:Under Needle|V:Vortex|W:Wedge|WB:Wall Ball|WW:Wall Wedge|Y:Yielding|Z:Zap'.split('|').map(x => { const [n, alt] = x.split(':'); return { n, alt }; });
  const PARTS = { b: BLADES, r: RATS, t: BITS }, PNAME = { b: 'blade', r: 'ratchet', t: 'bit' };
  const known = n => BLADES.find(b => b.n === n), altOf = n => (known(n) || {}).alt || '';
  // either name is accepted, so "Hover Wyvern" and "Wyvern Hover" never split one bey's record in two
  const canon = n => { const q = String(n || '').trim().toLowerCase(), b = BLADES.find(x => x.n.toLowerCase() === q || x.alt.toLowerCase() === q); return b ? b.n : String(n || '').trim().slice(0, 40); };
  const nm = b => b && b.b ? b.b : '', full = b => nm(b) + (b && (b.r || b.t) ? ' ' + (b.r || '') + (b.t || '') : '');

  /* ---------- storage: this browser always; the claude.ai copy also keeps it in the app's own store, without other people's names ---------- */
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  let D = { tours: [], mine: [], gone: [], ...get('ll_tours', {}) }, db = null, V = { p: 'list' }, sheet = null, live = { m: 0, o: 0, rpm: '', orpm: '', shot: null, src: '' }, F = { side: 'me', only: 'all', by: 'b', open: '' };
  const T = () => D.tours.find(t => t.id === V.t), M = () => { const t = T(); return t && t.matches.find(m => m.id === V.m); };
  function save(t) {
    if (t) t.u = Date.now(); if (!put('ll_tours', D)) LL().toast('This browser couldn’t save. Copy your data from the Tournament page');
    if (db && t) db.doc('tours/' + t.id).set({ ...t, matches: t.matches.map(({ opp, ...m }) => m) }).catch(() => {});
    if (db && !t) db.doc('config/beys').set({ mine: D.mine }).catch(() => {});
  }
  function merge(list) { // newest copy of each tournament wins; names kept only on this device are put back
    let n = 0; list.forEach(t => {
      if (!t || typeof t.id !== 'string' || !Array.isArray(t.matches) || !Array.isArray(t.deck) || D.gone.includes(t.id)) return; const i = D.tours.findIndex(x => x.id === t.id), old = D.tours[i];
      if (old && (old.u || 0) >= (t.u || 0)) return; const names = Object.fromEntries((old ? old.matches : []).map(m => [m.id, m.opp]));
      t = { ...t, matches: t.matches.filter(m => m && Array.isArray(m.rounds) && Array.isArray(m.od)).map(m => ({ ...m, opp: m.opp || names[m.id] || '' })) }; if (old) D.tours[i] = t; else D.tours.push(t); n++;
    }); D.tours.sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.t - a.t); return n;
  }
  function useDb(d) {
    db = d; db.collection('tours').get().then(s => { merge(s.docs.map(x => ({ ...x.data(), id: x.id }))); const have = new Map(s.docs.map(x => [x.id, x.data().u || 0])); put('ll_tours', D); D.tours.filter(t => (t.u || 0) > (have.get(t.id) || 0)).forEach(t => save(t)); render(); }).catch(() => {});
    db.doc('config/beys').get().then(s => { if (s.exists) { D.mine = [...new Set([...D.mine, ...(s.data().mine || [])])]; put('ll_tours', D); } }).catch(() => {});
  }

  /* ---------- sums ---------- */
  const pts = (m, w) => m.rounds.filter(r => r.w === w).reduce((a, r) => a + (FIN[r.f] || [0, 0])[1], 0);
  const over = m => pts(m, 1) >= m.to || pts(m, 0) >= m.to, won = m => pts(m, 1) >= m.to;
  const rec = t => { if (t.kind === 'test') { const r = t.matches.flatMap(m => m.rounds).filter(r => r.f !== 'pen'); return [r.filter(x => x.w).length, r.filter(x => !x.w).length]; } const d = t.matches.filter(over); return [d.filter(won).length, d.filter(m => !won(m)).length]; };
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  // every real round (penalties decide no matchup), flattened with both beys
  function rounds() { const out = []; D.tours.forEach(t => { if (F.only !== 'all' && t.kind !== F.only) return; t.matches.forEach(m => m.rounds.forEach(r => { if (r.f === 'pen') return; const a = t.deck[r.m] && (r.mb || t.deck[r.m]), b = r.ob || m.od[r.o]; if (nm(a) && nm(b)) out.push({ ...r, a, b, t, match: m }); })); }); return out; }
  const pair = (me, op) => rounds().filter(r => r.a.b === me && r.b.b === op);

  /* ---------- pieces ---------- */
  const head = (title, back, extra = '') => `<div class="row tnh">${back ? `<button class="small" data-a="back" data-v="${back}">‹ Back</button>` : ''}<h1>${title}</h1>${extra}</div>`;
  const slot = (b, i, who) => `<button class="tbey${nm(b) ? '' : ' none'}" data-a="pick" data-who="${who}" data-i="${i}"><small>${i + 1}</small><b>${nm(b) ? esc(nm(b)) : 'Pick a bey'}</b><span>${nm(b) ? esc([b.r, b.t].filter(Boolean).join(' ')) || 'Add parts' : ''}</span></button>`;
  const deck = (d, who) => `<div class="tdeck">${d.map((b, i) => slot(b, i, who)).join('')}</div>`;
  function dupes(d) { const bad = []; ['b', 'r', 't'].forEach(k => { const s = d.map(b => b[k]).filter(Boolean); s.filter((x, i) => s.indexOf(x) !== i).forEach(x => bad.push(x)); }); return [...new Set(bad)]; }

  function vList() {
    const n = rounds().length;
    return head('Tournament', '') + `<p class="mute" style="margin:-6px 0 12px">Log your deck, who you faced and every round, with your true RPM.</p>
      <div class="row" style="margin-bottom:12px"><button class="pri" data-a="new" data-v="tour">New tournament</button><button data-a="new" data-v="test">Test session</button><button data-a="go" data-v="stats">Matchups${n ? ' · ' + n : ''}</button></div><a class="tcard trun" href="${/github\.io$|^127\.|^localhost$/.test(location.hostname) ? 'event.html' : 'https://aeonwei.github.io/Launch-logger/event.html'}"><span><b>Run a tournament</b><small>Swiss rounds and knockout. Players scan a code and report their own scores</small></span><em>›</em></a>`
      + (D.tours.length ? D.tours.map(t => { const [w, l] = rec(t); return `<button class="tcard" data-a="open" data-v="${t.id}"><span><b>${esc(t.name)}</b><small>${esc(t.date)} · ${t.deck.filter(nm).map(b => esc(nm(b))).join(', ') || 'No deck yet'}</small></span><em>${w}–${l}</em></button>`; }).join('') : '<div class="panel"><p style="margin:0">Nothing logged yet. Start a tournament, or a test session at home to build up matchup data faster.</p></div>')
      + `<details class="panel" style="margin-top:12px"><summary>Move or back up my data</summary><p class="mute" style="font-size:14px">This data is saved in this browser. To use it in another copy of the app, copy it here and paste it there.</p><div class="row"><button class="small" data-a="copy">Copy my data</button><button class="small" data-a="paste">Add pasted data</button></div><textarea id="tnIo" placeholder="Paste here" style="margin-top:8px"></textarea></details>`;
  }
  function vTour() {
    const t = T(), [w, l] = rec(t), all = t.matches.flatMap(m => m.rounds).filter(r => r.rpm), d = dupes(t.deck);
    const perf = t.deck.map((b, i) => { const r = t.matches.flatMap(m => m.rounds).filter(r => r.m === i && r.f !== 'pen'); return nm(b) && r.length ? `<tr><td>${esc(nm(b))}</td><td>${r.filter(x => x.w).length}–${r.filter(x => !x.w).length}</td><td>${fmt(avg(r.filter(x => x.rpm).map(x => x.rpm)))}</td></tr>` : ''; }).join('');
    return head(esc(t.name), 'list', `<button class="small" data-a="edit">Edit</button>`) + `<p class="mute" style="margin:-6px 0 10px">${esc(t.date)} · first to ${t.to} · ${t.kind === 'test' ? 'rounds' : 'matches'} ${w}–${l}${all.length ? ' · average ' + fmt(avg(all.map(r => r.rpm))) + ' RPM' : ''}</p>
      <div class="panel"><h2>My deck</h2>${deck(t.deck, 'me')}${d.length ? `<p class="tnw">Used twice: ${d.map(esc).join(', ')}. 3on3 decks usually can’t repeat a part.</p>` : ''}</div>
      <button class="pri" data-a="match" style="width:100%;min-height:52px;font-size:18px;margin-bottom:12px">New match</button>
      ${t.matches.slice().reverse().map(m => `<button class="tcard ${over(m) ? won(m) ? 'w' : 'l' : ''}" data-a="openm" data-v="${m.id}"><span><b>${esc(m.opp || 'Match ' + (t.matches.indexOf(m) + 1))}</b><small>${m.od.filter(nm).map(b => esc(nm(b))).join(', ') || 'Their beys not set'}</small></span><em>${pts(m, 1)}–${pts(m, 0)}<small>${over(m) ? won(m) ? 'Won' : 'Lost' : 'In play'}</small></em></button>`).join('')}
      ${perf ? `<div class="panel" style="margin-top:12px"><h2>How my beys did</h2><table class="btrows"><thead><tr><th>Bey</th><th>Rounds</th><th>Avg RPM</th></tr></thead><tbody>${perf}</tbody></table></div>` : ''}`;
  }
  const finBtns = w => Object.entries(FIN).map(([k, [n, p]]) => `<button class="tfin ${w ? 'w' : 'l'}${k === 'pen' ? ' pen' : ''}" data-a="fin" data-w="${w}" data-v="${k}">${n}<b>+${p}</b></button>`).join('');
  function vMatch() {
    const t = T(), m = M(), a = pts(m, 1), b = pts(m, 0), end = over(m), me = t.deck[live.m], op = m.od[live.o], h = nm(me) && nm(op) ? pair(nm(me), nm(op)) : [];
    const chips = (d, k) => d.map((x, i) => `<button class="tchip${live[k] === i ? ' on' : ''}" data-a="sel" data-k="${k}" data-v="${i}"${nm(x) ? '' : ' disabled'}>${nm(x) ? esc(nm(x)) : 'Bey ' + (i + 1)}</button>`).join('');
    return head(esc(m.opp || 'Match ' + (t.matches.indexOf(m) + 1)), 'tour') + `
      <div class="tscore ${end ? won(m) ? 'w' : 'l' : ''}"><div><small>Me</small><b>${a}</b></div><span>${end ? won(m) ? 'You win' : 'They win' : 'First to ' + m.to}</span><div><small>${esc(m.opp || 'Opponent')}</small><b>${b}</b></div></div>
      ${end ? `<button class="pri" data-a="match" style="width:100%;min-height:52px;margin-bottom:12px">Next match</button>` : `
      <div class="panel"><h2>Round ${m.rounds.length + 1}</h2>
        <div class="tnl">My bey</div><div class="tchips">${chips(t.deck, 'm')}</div>
        <div class="tnl">Their bey</div><div class="tchips">${chips(m.od, 'o')}</div>
        ${h.length ? `<p class="tnh2h">${esc(nm(me))} vs ${esc(nm(op))} so far: <b>${h.filter(r => r.w).length}–${h.filter(r => !r.w).length}</b></p>` : ''}
        <div class="trpm"><label>My RPM<input id="tnRpm" type="number" inputmode="numeric" placeholder="${LL().connected() ? 'Launch…' : 'Type it'}" value="${esc(live.rpm)}"></label><label>Their RPM<input id="tnORpm" type="number" inputmode="numeric" placeholder="If known" value="${esc(live.orpm)}"></label></div>
        <p class="mute" style="font-size:13px;margin:6px 0 10px" id="tnSrc">${live.src || (LL().connected() ? 'Your next launch fills this in by itself.' : 'Connect your Battle Pass on Practice and launches fill in by themselves.')}</p>
        <div class="tnl">I won by</div><div class="tfins">${finBtns(1)}</div><div class="tnl">They won by</div><div class="tfins">${finBtns(0)}</div>
        <p class="mute" style="font-size:13px;margin:8px 0 0">For a draw, launch again. Your new RPM replaces the old one.</p></div>`}
      <div class="panel"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Their beys</h2><button class="small" data-a="oppname">${m.opp ? 'Rename' : 'Add a name'}</button></div><div style="margin-top:8px">${deck(m.od, 'op')}</div></div>
      ${m.rounds.length ? `<div class="panel"><div class="row" style="justify-content:space-between;margin-bottom:6px"><h2 style="margin:0">Rounds</h2><button class="small" data-a="undo">Undo last</button></div>${m.rounds.map((r, i) => rline(r, r.mb || t.deck[r.m], r.ob || m.od[r.o], i + 1)).reverse().join('')}</div>` : ''}
      <button class="small danger" data-a="delm">Delete this match</button>`;
  }
  const rline = (r, a, b, n) => `<div class="trl ${r.w ? 'w' : 'l'}"><i>${n}</i><span>${r.f === 'pen' ? 'Penalty point' : `<b>${esc(full(a) || 'My bey')}</b> vs ${esc(full(b) || 'their bey')}`}<small>${r.w ? 'Won' : 'Lost'} · ${(FIN[r.f] || ['?'])[0]} +${(FIN[r.f] || [0, 0])[1]}${r.rpm ? ` · ${fmt(r.rpm)} RPM` : ''}${r.orpm ? ` · theirs ${fmt(r.orpm)}` : ''}</small></span></div>`;
  function bands(R) {
    const g = R.filter(r => r.rpm); if (g.length < 2) return ''; const B = [[0, 7000, 'Under 7,000'], [7000, 8500, '7,000–8,499'], [8500, 10000, '8,500–9,999'], [10000, 11500, '10,000–11,499'], [11500, 1e9, '11,500 and up']];
    return `<div class="tnl">Win rate by my RPM</div>${B.map(([lo, hi, n]) => { const x = g.filter(r => r.rpm >= lo && r.rpm < hi); if (!x.length) return ''; const p = Math.round(x.filter(r => r.w).length / x.length * 100); return `<div class="tband"><span>${n}</span><i><u style="width:${p}%"></u></i><em>${p}% of ${x.length}</em></div>`; }).join('')}`;
  }
  function vStats() {
    const R = rounds(), mine = F.side === 'me', key = (r, s) => F.by === 'b' ? r[s].b : full(r[s]), g = new Map();
    R.forEach(r => { const k = key(r, 'a') + '\u0001' + key(r, 'b'); if (!g.has(k)) g.set(k, []); g.get(k).push(r); });
    const groups = new Map(); g.forEach((v, k) => { const [a, b] = k.split('\u0001'), h = mine ? a : b; if (!groups.has(h)) groups.set(h, []); groups.get(h).push({ a, b, k, v }); });
    const seg = (k, o) => `<div class="seg wide">${o.map(([v, n]) => `<button class="${F[k] === v ? 'on' : ''}" data-a="filt" data-k="${k}" data-v="${v}">${n}</button>`).join('')}</div>`;
    const tot = x => x.reduce((s, y) => s + y.v.length, 0), wr = v => v.filter(r => r.w).length / v.length;
    return head('Matchups', 'list') + `<div class="tseg">${seg('side', [['me', 'My beys'], ['op', 'Their beys']])}${seg('only', [['all', 'All'], ['tour', 'Tournaments'], ['test', 'Tests']])}${seg('by', [['b', 'Blade'], ['c', 'Full combo']])}</div>`
      + (R.length ? [...groups].sort((x, y) => tot(y[1]) - tot(x[1])).map(([h, list]) => {
        const all = list.flatMap(x => x.v), w = all.filter(r => r.w).length;
        return `<div class="panel"><div class="row" style="justify-content:space-between"><h2 style="margin:0">${mine ? '' : 'Against '}${esc(h)}</h2><span class="mute">${w}–${all.length - w}</span></div>${list.sort((x, y) => mine ? y.v.length - x.v.length : wr(y.v) - wr(x.v) || y.v.length - x.v.length).map(x => {
          const n = x.v.length, win = x.v.filter(r => r.w), los = x.v.filter(r => !r.w), p = Math.round(win.length / n * 100), open = F.open === x.k, r = l => fmt(avg(l.filter(q => q.rpm).map(q => q.rpm)));
          return `<button class="tmu${open ? ' open' : ''}" data-a="mu" data-v="${esc(x.k)}"><span><b>${mine ? 'vs ' + esc(x.b) : esc(x.a)}</b><small>${win.length}–${los.length}${n < 5 ? ' · too few to judge' : n < 15 ? ' · early sign' : ''}</small></span><i><u style="width:${p}%"></u></i><em>${p}%</em></button>${open ? `<div class="tmd"><table class="btrows"><thead><tr><th></th><th>Rounds</th><th>My avg RPM</th></tr></thead><tbody><tr><td>When I won</td><td>${win.length}</td><td>${r(win)}</td></tr><tr><td>When I lost</td><td>${los.length}</td><td>${r(los)}</td></tr></tbody></table><p class="mute" style="font-size:13px;margin:8px 0">Won by ${fins(win)}. Lost by ${fins(los)}.</p>${bands(x.v)}<div class="tnl">Latest rounds</div>${x.v.slice().sort((c, d) => d.t2 - c.t2).slice(0, 12).map((q, i) => rline(q, q.a, q.b, i + 1)).join('')}</div>` : ''}`; }).join('')}</div>`; }).join('') + '<p class="mute" style="font-size:13px">Win rates from a handful of rounds swing a lot. Test sessions are the quickest way to get enough.</p>'
        : '<div class="panel"><p style="margin:0">No rounds here yet. Log a match, and each round shows up as a matchup.</p></div>');
  }
  const fins = l => { const c = {}; l.forEach(r => { c[r.f] = (c[r.f] || 0) + 1; }); return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${FIN[k][0].toLowerCase()} ×${n}`).join(', ') || 'nothing yet'; };

  /* ---------- part picker ---------- */
  function usedBefore(k, who, blade) {
    const c = new Map(), add = b => { if (b && b[k] && (k === 'b' || !blade || b.b === blade)) c.set(b[k], (c.get(b[k]) || 0) + 1); };
    D.tours.forEach(t => { if (who === 'me') t.deck.forEach(add); else t.matches.forEach(m => m.od.forEach(add)); }); return [...c].sort((a, b) => b[1] - a[1]).map(x => x[0]);
  }
  function openSheet(who, i, k = 'b') { sheet = { who, i, k, q: '' }; drawSheet(true); }
  const target = () => (sheet.who === 'me' ? T().deck : M().od);
  function drawSheet(focus) {
    let el = $('tnSheet'); if (!sheet) { el.hidden = true; el.innerHTML = ''; return; } el.hidden = false;
    const b = target()[sheet.i];
    el.innerHTML = `<div class="tsb"><div class="row" style="justify-content:space-between"><b>${sheet.who === 'me' ? 'My' : 'Their'} bey ${sheet.i + 1}${nm(b) && sheet.k !== 'b' ? ': ' + esc(full(b)) : ''}</b><button class="small" data-a="shut">Done</button></div>
      <div class="seg wide">${Object.entries(PNAME).map(([k, n]) => `<button class="${sheet.k === k ? 'on' : ''}" data-a="part" data-v="${k}"${k !== 'b' && !nm(b) ? ' disabled' : ''}>${n}</button>`).join('')}</div>
      <input id="tnQ" placeholder="Search ${PNAME[sheet.k]}s" autocomplete="off" autocapitalize="words" value="${esc(sheet.q)}"><div id="tnRes"></div></div>`;
    results(); if (focus && sheet.k === 'b') setTimeout(() => $('tnQ') && $('tnQ').focus(), 60);
  }
  function results() {
    const k = sheet.k, q = sheet.q.trim().toLowerCase(), b = target()[sheet.i], list = PARTS[k], hit = p => !q || p.n.toLowerCase().includes(q) || p.alt.toLowerCase().includes(q) || (p.n + p.alt).toLowerCase().replace(/[^a-z0-9]/g, '').includes(q.replace(/[^a-z0-9]/g, ''));
    const recent = usedBefore(k, sheet.who, nm(b)), first = [...new Set([...recent, ...(k === 'b' && sheet.who === 'me' ? D.mine : [])])], pick = (n, alt, left) => `<button class="tpk${b[k] === n ? ' on' : ''}" data-a="part1" data-v="${esc(n)}">${k !== 'b' && window.LLParts ? `<span class="pim">${LLParts.art(k, n)}</span>` : ''}<b>${esc(n)}</b>${alt ? `<small>${esc(alt)}</small>` : ''}${left ? '<small>Left spin</small>' : ''}</button>`;
    const top = first.map(n => list.find(p => p.n === n) || { n, alt: '' }).filter(hit), rest = list.filter(p => hit(p) && !first.includes(p.n)), exact = list.concat(top).some(p => p.n.toLowerCase() === q || (k === 'b' && p.alt.toLowerCase() === q));
    if (k === 't' && q) rest.sort((x, y) => (y.n.toLowerCase() === q) - (x.n.toLowerCase() === q));
    $('tnRes').innerHTML = (top.length ? `<div class="tnl">${sheet.who === 'me' && k === 'b' ? 'My beys' : 'Used before'}</div><div class="tpks">${top.map(p => pick(p.n, p.alt, p.left)).join('')}</div>` : '') + (rest.length ? `<div class="tnl">All ${PNAME[k]}s</div><div class="tpks">${rest.map(p => pick(p.n, p.alt, p.left)).join('')}</div>` : '') + (q && !exact ? `<button class="small" data-a="part1" data-v="${esc(sheet.q.trim().slice(0, 40))}" style="margin-top:10px">Use “${esc(sheet.q.trim().slice(0, 40))}”</button>` : '') + (k !== 'b' && b[k] ? `<button class="small" data-a="part1" data-v="" style="margin-top:10px">Clear ${PNAME[k]}</button>` : '');
  }

  /* ---------- drawing ---------- */
  function render() {
    const el = $('tourRoot'); if (!el || !LL() || $('tab-tour').hidden) return; const a = document.activeElement; if (a && el.contains(a) && /INPUT|TEXTAREA/.test(a.tagName)) return;
    if (V.p === 'tour' && !T()) V = { p: 'list' }; if (V.p === 'match' && !M()) V.p = T() ? 'tour' : 'list';
    el.innerHTML = { list: vList, tour: vTour, match: vMatch, stats: vStats }[V.p]();
  }
  const show = v => { V = { ...V, ...v }; if (document.activeElement) document.activeElement.blur(); try { sessionStorage.setItem('ll_tv', JSON.stringify(V)); } catch (e) {} render(); scrollTo(0, 0); };
  const redraw = () => { if (document.activeElement) document.activeElement.blur(); render(); };
  try { V = JSON.parse(sessionStorage.getItem('ll_tv')) || V; } catch (e) {}
  const clearRpm = () => { live.rpm = ''; live.orpm = ''; live.shot = null; live.src = ''; };
  function form(t, kind) {
    const el = $('tnSheet'), now = new Date(), day = new Date(now - now.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); el.hidden = false;
    el.innerHTML = `<form class="tsb" id="tnForm" data-id="${t ? t.id : ''}" data-kind="${kind}"><h2>${t ? 'Edit' : kind === 'test' ? 'New test session' : 'New tournament'}</h2><label>Name<input name="n" maxlength="60" required placeholder="${kind === 'test' ? 'Home testing' : 'Store or event'}" value="${esc(t ? t.name : kind === 'test' ? 'Home testing' : '')}"></label><label>Date<input name="d" type="date" required value="${esc(t ? t.date : day)}"></label>
      <label>First to<select name="to">${[3, 4, 5, 7, 10, 20, 50].map(n => `<option${n === (t ? t.to : kind === 'test' ? 50 : 4) ? ' selected' : ''}>${n}</option>`).join('')}</select></label>${!t && D.tours.some(x => x.deck.some(nm)) ? '<label class="row"><input name="last" type="checkbox" checked> Start with my last deck</label>' : ''}
      <div class="row"><button class="pri">Save</button><button type="button" data-a="shut">Cancel</button>${t ? '<button type="button" class="danger" data-a="delt">Delete</button>' : ''}</div></form>`;
  }
  const blank = () => [{}, {}, {}].map(() => ({ b: '', r: '', t: '' }));
  let armed = 0; const sure = (b, msg) => { if (Date.now() - armed < 4000 && b.dataset.s) return true; armed = Date.now(); b.dataset.s = 1; b.textContent = msg; return false; };
  const ACT = {
    back: v => show({ p: v }), go: v => show({ p: v }), open: v => show({ p: 'tour', t: v }),
    openm(v) { live.m = live.o = 0; clearRpm(); show({ p: 'match', m: v }); nextUp(); redraw(); },
    new: v => form(null, v), edit: () => form(T(), T().kind), shut() { sheet = null; $('tnSheet').hidden = true; $('tnSheet').innerHTML = ''; redraw(); },
    match() { const t = T(), last = t.matches[t.matches.length - 1], m = { id: uid(), t: Date.now(), opp: '', to: t.to, od: t.kind === 'test' && last ? last.od.map(b => ({ ...b })) : blank(), rounds: [] }; t.matches.push(m); save(t); live.m = live.o = 0; clearRpm(); show({ p: 'match', m: m.id }); if (!nm(m.od[0])) openSheet('op', 0); },
    pick: (v, b) => openSheet(b.dataset.who, +b.dataset.i), part: v => { sheet.k = v; sheet.q = ''; drawSheet(); },
    part1(v) {
      const k = sheet.k, d = target(), b = { ...d[sheet.i] }; b[k] = k === 'b' ? canon(v) : v;
      if (k === 'b') { const prev = D.tours.flatMap(t => sheet.who === 'me' ? t.deck : t.matches.flatMap(m => m.od)).reverse().find(x => x.b === b.b && (x.r || x.t)); if (sheet.who === 'me') { b.r = prev ? prev.r : ''; b.t = prev ? prev.t : ''; if (!D.mine.includes(b.b)) { D.mine.push(b.b); save(); } } else b.r = b.t = ''; }
      // rounds already logged keep the parts they were played with
      const t = T(), old = d[sheet.i]; (sheet.who === 'me' ? t.matches : [M()]).forEach(m => m.rounds.forEach(r => { if (sheet.who === 'me' && r.m === sheet.i && !r.mb && nm(old)) r.mb = { ...old }; if (sheet.who === 'op' && r.o === sheet.i && !r.ob && nm(old)) r.ob = { ...old }; }));
      d[sheet.i] = b; save(t); const w = sheet.who, i = sheet.i;
      if (k === 'b') { if (w === 'me') { sheet.k = 'r'; sheet.q = ''; drawSheet(); } else { const n = d.findIndex((x, j) => j > i && !nm(x)); if (n > 0) openSheet('op', n); else ACT.shut(); } }
      else if (k === 'r') { sheet.k = 't'; sheet.q = ''; drawSheet(); } else ACT.shut(); render();
    },
    sel(v, b) { live[b.dataset.k] = +v; redraw(); },
    fin(v, b) {
      const t = T(), m = M(); if (!m || over(m)) return; const w = +b.dataset.w; readRpm(); const pen = v === 'pen', rpm = +live.rpm, o = +live.orpm, ok = x => x > 0 && x < 30000 ? Math.round(x) : null;
      m.rounds.push({ m: live.m, o: live.o, w, f: v, rpm: pen ? null : ok(rpm), orpm: pen ? null : ok(o), shot: pen ? null : live.shot, t2: Date.now() }); if (!pen) { if (live.shot && LL().tagShot) LL().tagShot(live.shot, full(t.deck[live.m])); clearRpm(); } save(t); if (!pen) nextUp(); LL().beep(w ? 1320 : 440, .15);
      if (over(m)) { LL().toast(won(m) ? `Match won ${pts(m, 1)}–${pts(m, 0)}` : `Match lost ${pts(m, 1)}–${pts(m, 0)}`); scrollTo(0, 0); } redraw();
    },
    undo() { const m = M(), r = m.rounds.pop(); if (r) { live.m = r.m; live.o = r.o; live.rpm = r.rpm || ''; live.orpm = r.orpm || ''; live.shot = r.shot; live.src = ''; save(T()); redraw(); LL().toast('Last round removed'); } },
    oppname() { const m = M(), el = $('tnSheet'); el.hidden = false; el.innerHTML = `<form class="tsb" id="tnName"><h2>Who are you facing?</h2><input name="n" maxlength="30" placeholder="First name or nickname" value="${esc(m.opp)}"><p class="mute" style="font-size:13px;margin:8px 0">Names stay on this device.</p><div class="row"><button class="pri">Save</button><button type="button" data-a="shut">Cancel</button></div></form>`; },
    delm(v, b) { if (!sure(b, 'Tap again to delete')) return; const t = T(); t.matches = t.matches.filter(m => m.id !== V.m); save(t); show({ p: 'tour' }); },
    delt(v, b) { if (!sure(b, 'Tap again to delete')) return; const id = V.t; D.tours = D.tours.filter(t => t.id !== id); D.gone.push(id); put('ll_tours', D); if (db) db.doc('tours/' + id).delete().catch(() => {}); sheet = null; $('tnSheet').hidden = true; show({ p: 'list' }); },
    filt(v, b) { F[b.dataset.k] = v; F.open = ''; redraw(); }, mu(v) { F.open = F.open === v ? '' : v; redraw(); },
    async copy() { const s = JSON.stringify({ lltour: 1, tours: D.tours, mine: D.mine }), o = $('tnIo'); try { await navigator.clipboard.writeText(s); LL().toast('Copied. Paste it into the other copy of the app'); } catch (e) { o.value = s; o.select(); LL().toast('Copy the text in the box'); } },
    paste() { const o = $('tnIo'); let j; try { j = JSON.parse(o.value); } catch (e) {} if (!j || !j.lltour) { LL().toast('That isn’t Tournament data. Copy it again from the other app'); return; }
      const n = merge(Array.isArray(j.tours) ? j.tours : []), before = D.mine.length; D.mine = [...new Set([...D.mine, ...(Array.isArray(j.mine) ? j.mine.filter(x => typeof x === 'string').map(canon) : [])])]; D.tours.forEach(t => save(t)); save(); o.value = ''; LL().toast(`Added ${n} event${n === 1 ? '' : 's'} and ${D.mine.length - before} beys`); redraw(); }
  };
  // 3on3 runs 1, 2, 3 and round again; in a test session the same pair stays up
  function nextUp() { const t = T(), m = M(); if (!t || !m || t.kind === 'test') return; const n = m.rounds.filter(r => r.f !== 'pen').length % 3; live.m = nm(t.deck[n]) ? n : 0; live.o = nm(m.od[n]) ? n : 0; }
  function readRpm() { const a = $('tnRpm'), b = $('tnORpm'); if (a) { if (String(live.rpm) !== a.value) live.shot = null; live.rpm = a.value; } if (b) live.orpm = b.value; }

  document.addEventListener('click', e => { const b = e.target.closest('#tab-tour [data-a]'); if (!b || b.disabled) { if (e.target.id === 'tnSheet') ACT.shut(); return; } const f = ACT[b.dataset.a]; if (f) { if (b.dataset.a !== 'fin') readRpm(); f(b.dataset.v, b); } });
  document.addEventListener('input', e => { if (e.target.id === 'tnQ') { sheet.q = e.target.value; results(); } });
  document.addEventListener('change', e => { if (e.target.id === 'tnRpm' || e.target.id === 'tnORpm') readRpm(); });
  document.addEventListener('submit', e => {
    if (e.target.id === 'tnName') { e.preventDefault(); M().opp = e.target.n.value.trim(); save(T()); ACT.shut(); }
    if (e.target.id === 'tnForm') { e.preventDefault(); const f = e.target, id = f.dataset.id; let t = D.tours.find(x => x.id === id); const last = D.tours.slice().sort((a, b) => b.t - a.t).find(x => x.deck.some(nm));
      if (!t) { t = { id: uid(), t: Date.now(), kind: f.dataset.kind, deck: f.last && f.last.checked && last ? last.deck.map(b => ({ ...b })) : blank(), matches: [] }; D.tours.push(t); }
      t.name = f.n.value.trim() || 'Tournament'; t.date = f.d.value; t.to = +f.to.value; D.tours.sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.t - a.t); save(t); sheet = null; $('tnSheet').hidden = true; show({ p: 'tour', t: t.id }); }
  });
  const inMatch = () => { const s = $('tab-tour'); return !!(s && !s.hidden && V.p === 'match' && M() && !over(M())); };
  /* ---------- for the Scores page: every match, and a quick scoreboard with no deck to fill in ---------- */
  const games = () => D.tours.filter(t => t.kind !== 'test').flatMap(t => t.matches.map(m => ({ id: m.id, t: m.t, where: t.quick ? '' : t.name, opp: m.opp, a: pts(m, 1), b: pts(m, 0), to: m.to, over: over(m), won: won(m), rounds: m.rounds.map(r => ({ w: r.w, f: (FIN[r.f] || ['?'])[0], p: (FIN[r.f] || [0, 0])[1], rpm: r.rpm })) }))).sort((x, y) => x.t - y.t);
  const quickLast = () => { const l = D.tours.filter(t => t.quick).flatMap(t => t.matches.map(m => ({ t, m }))).sort((x, y) => y.m.t - x.m.t)[0]; return l && Date.now() - Math.max(l.m.t, ...l.m.rounds.map(r => r.t2 || 0)) < 6 * 36e5 ? l : null; };
  const quick = {
    fins: FIN, get last() { const l = quickLast(); return l ? { id: l.m.id, a: pts(l.m, 1), b: pts(l.m, 0), to: l.m.to, over: over(l.m), won: won(l.m), n: l.m.rounds.length } : null; },
    start(to) { const n = new Date(), date = new Date(n - n.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), id = 'quick-' + date; let t = D.tours.find(x => x.id === id); if (!t) { D.gone = D.gone.filter(x => x !== id); t = { id, t: Date.now(), quick: true, kind: 'tour', name: 'Quick games', date, to, deck: blank(), matches: [] }; D.tours.push(t); D.tours.sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.t - a.t); } t.matches.push({ id: uid(), t: Date.now(), opp: '', to, od: blank(), rounds: [] }); save(t); },
    // the launch you just made goes with the point, once
    point(w, f) { const l = quickLast(); if (!l || over(l.m)) return; const used = new Set(D.tours.flatMap(t => t.matches.flatMap(m => m.rounds.map(r => r.shot)))), s = f === 'pen' ? null : LL().shots.filter(x => !x.warm && !x.bad && x.player !== 2 && x.sp > 0 && x.t >= l.m.t - 18e4 && Date.now() - x.t < 3e5).pop(), ok = s && !used.has(s.id); l.m.rounds.push({ m: 0, o: 0, w, f, rpm: ok ? s.sp : null, orpm: null, shot: ok ? s.id : null, t2: Date.now() }); save(l.t); },
    undo() { const l = quickLast(); if (l && l.m.rounds.pop()) save(l.t); }, remove() { const l = quickLast(); if (l) { l.t.matches = l.t.matches.filter(m => m !== l.m); save(l.t); } }
  };
  window.LLTour = { parts: { r: RATS, t: BITS }, games, quick, render, useDb,
    // a real launch fills in this round's RPM; nothing is spoken or counted down during a match, since the judge calls it
    onLaunch(s) { if (!inMatch() || s.warm || s.player === 2) return; readRpm(); live.rpm = s.sp; live.shot = s.id; live.src = `From your Battle Pass: ${fmt(s.sp)} RPM. Now tap how the round ended.`; const a = document.activeElement; if (a && a.id === 'tnRpm') a.blur(); const i = $('tnRpm'); if (i) { i.value = s.sp; $('tnSrc').textContent = live.src; i.classList.remove('got'); void i.offsetWidth; i.classList.add('got'); } },
    quiet: inMatch };
})();
