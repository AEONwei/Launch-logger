/* Updates page. To add a release: put it first in LOG, move finished things out of NEXT, and bump the version in index.html.
   Each feature: [id, title, one plain line, type, where it opens: tab, element to point at, battle mode] */
(() => {
  const $ = id => document.getElementById(id), LL = () => window.LL;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LOG = [
    { v: 113, d: 'Dec 18, 2026', name: 'Skill window', items: [['jwin', 'A game-style skill window', 'The skill tree now looks like an RPG skill window: a tab for each branch with its own pixel-art icon, skills named like Iron Pull and Clean Draw, frames from bronze to gold, and yellow EXP bars that fill as you get closer.', 'Training', 'journal', '#jBox']] },
    { v: 112, d: 'Dec 18, 2026', name: 'Journal and skill tree', items: [['jday', 'Daily recap', 'A diary for each day: launches, clean average and best, milestones reached, highlights, what changed since the day before, what the data taught, and the three things to focus on next. Add your own notes too.', 'Training', 'journal', '#jBox'], ['jtree', 'Skill tree', 'Seven branches of linked milestones (Power, Peak, Consistency, Technique, Endurance, Battle lab, Discipline). Each node shows how close you are and the steps left, and some need a node from another branch first.', 'Training', 'journal', '#jBox']] },
    { v: 111, d: 'Dec 18, 2026', name: 'Device explorer', items: [['devx', 'Device explorer, the first step to launch angle', 'In Test lab: connect your PWS3D or any gadget, press Record, tap Mark launch as you launch, then Copy for Claude. Claude decodes which numbers are the angle and builds it into the app.', 'Settings', 'lab', '#dxP']] },
    { v: 110, d: 'Dec 18, 2026', name: 'Deck builder', items: [['deck', 'Deck builder', 'On the Solo battle home screen. It rates every combo with speed taken out, so a win while slower counts for more, then picks the best three with no shared blade, ratchet or bit, choosing the set whose weakest matchup is least bad.', 'Battle', 'solo', '#soBox']] },
    { v: 109, d: 'Dec 18, 2026', name: 'Loaded means ready', items: [['olload', 'Online battle starts when both Beys are loaded', 'Each phone now shows whether the other player’s Bey is loaded. When both are loaded, both phones count down together and show each other’s RPM after the launch. Unloading before the count cancels your Ready.', 'Battle', 'online', '#olReady']] },
    { v: 108, d: 'Dec 18, 2026', name: 'Music for every mode', items: [['mmodes', 'A tune for each mode', 'Bright, bouncy original music: Practice and Aim get the Town theme, the RPM trainer gets Meadow, Solo battle and Tournament mode get Hop, and the other screens get a gentle waltz. Home, Battle and Zen keep their own.', 'Settings', 'home', ''], ['mload', 'Battle music when a Bey is loaded', 'Load a Bey and the music switches to a serious battle theme. It goes back a few seconds after you launch. Tournament mode stays silent while Discreet is on.', 'Settings', 'home', '']] },
    { v: 107, d: 'Dec 18, 2026', name: 'Spin time', items: [['spin', 'Spin time in Solo battle', 'After both launches, each Beyblade gets a running clock from its own launch. Tap its button when it stops. Statistics compares average and longest spin, and spin per 1,000 RPM, which shows which combo really lasts longer at the same speed.', 'Battle', 'solo', '#soBox']] },
    { v: 106, d: 'Dec 17, 2026', name: 'Discreet fix', items: [['tmdisc2', 'Discreet stays on', 'Discreet is now a button, and it’s saved with your settings, so it stays on when you leave and come back.', 'Battle', 'tmode', '#tmBox']] },
    { v: 105, d: 'Dec 17, 2026', name: 'Discreet Tournament mode', items: [['tmdisc', 'Discreet', 'Turn on Discreet in Tournament mode and everything goes grey and see-through, so people nearby can’t read your screen. A slider sets how faint it is, and the beeps stay off.', 'Battle', 'tmode', '#tmBox']] },
    { v: 104, d: 'Dec 17, 2026', name: 'Tournament mode', items: [['tmode', 'Tournament mode', 'One screen for events: your last launch in big numbers and two buttons, Won and Lost. Each tap saves the round with that launch. It also shows today’s score and your average RPM in wins and losses.', 'Battle', 'tmode', '#tmBox']] },
    { v: 103, d: 'Dec 17, 2026', name: 'Test plan', items: [['tplan', 'Test plan in Solo battle', 'Turn on Test plan and each round gives both Beyblades a target RPM, picked to test the speed gaps you haven’t covered yet, at speeds you can really reach. The voice says your aim and whether you hit it. Statistics shows how often you land in range.', 'Battle', 'solo', '#soBox']] },
    { v: 102, d: 'Dec 17, 2026', name: 'Forecasts to 100, by program', items: [['fc100', 'Forecasts 25, 50, 75 and 100 ahead', 'Each Checkpoints report now forecasts four steps ahead, and each one is scored when you get there.', 'Training', 'fore', '#fcBox'], ['fctrack', 'A track for each program', 'Pick a track at the top of Checkpoints: all launches, one program (Practice, RPM trainer, Zen, Solo battle, Battle and more) or one combo. Launches from before this update only count under All and their combo.', 'Training', 'fore', '#fcTrack']] },
    { v: 101, d: 'Dec 17, 2026', name: 'Checkpoints', items: [['checkpt', 'A report every 25 launches', 'Each set of 25 gets a short report and a forecast for your next 25: average, best and how many reach your goal. When those 25 are done, it shows whether the forecast was right, and keeps score of how accurate it is.', 'Training', 'fore', '#fcBox']] },
    { v: 100, d: 'Dec 17, 2026', name: 'Win chance', items: [['winch', 'Who wins at any RPM', 'Choose a speed for each Beyblade and see the chance each one wins, how sure that is, and the RPM the underdog needs. It learns from your rounds and shows how often it would have been right.', 'Battle', 'solo', '#soBox'], ['livech', 'Prediction before you tap', 'After both launches, Solo battle says who should win. It needs 5 rounds of that matchup first.', 'Battle', 'solo', '#soBox']] },
    { v: 99, d: 'Dec 17, 2026', name: 'RPM against winning', items: [['rpmwin', 'RPM and who won', 'A clearer graph in Solo battle Statistics. Each row is a round with both speeds, split into rounds the faster one won and rounds the slower one won.', 'Battle', 'solo', '#soBox'], ['solocv', 'Both launch curves', 'See the two pulls of any round on one graph, your averages, and winning launches against losing ones. The latest pair also shows on the Battle view.', 'Battle', 'solo', '#soBox'], ['winlink', 'What goes with winning', 'Checks whether top speed, your start, the middle, the finish or the length of the pull goes with winning more often.', 'Battle', 'solo', '#soBox']] },
    { v: 98, d: 'Dec 17, 2026', name: 'Ratchets, bits and Solo statistics', items: [['partpick', 'Pick your ratchet and bit', 'Choose each Beyblade’s ratchet and bit from a list with pictures. Tap Add photos to use photos of your own parts. Works in Solo battle, Practice and the Tournament log.', 'Battle', 'solo', '#soBox'], ['solostat', 'Solo battle statistics', 'Open Statistics in a session for a side-by-side table, who wins at each speed gap, how each one wins and your RPM round by round. All your results ranks every combo, blade, ratchet and bit.', 'Battle', 'solo', '#soBox']] },
    { v: 97, d: 'Dec 17, 2026', name: 'Connect from any screen', items: [['linkany', 'Connect button everywhere', 'When the Battle Pass isn’t connected, a Connect button shows on every screen. It goes away once you’re connected.', 'App', 'home', '#lkPill']] },
    { v: 96, d: 'Dec 17, 2026', name: 'Solo battle naming fix', items: [['solofix', 'Naming your Beyblades works', 'The name boxes no longer close when the keyboard opens. You can also tap a name you’ve used before.', 'Battle', 'solo', '#soBox']] },
    { v: 95, d: 'Dec 17, 2026', name: 'Solo battle', items: [['solob', 'Test two Beyblades by yourself', 'Your first launch goes to the first Beyblade and your second launch goes to the second. Tap who won. Over time you see whether the faster one really wins, and if good positioning beats RPM.', 'Battle', 'solo', '#soBox']] },
    { v: 94, d: 'Dec 17, 2026', name: '1,000 a day, arm check-ins', items: [['cap1000', 'Daily limit is now 1,000', 'Change it any time in Settings.', 'App', 'settings', '#sCap'], ['armck', 'Arm check-ins', 'Every 100 launches a card asks how your arm feels. Tap Good, A little tired or Sore. Tired times a 10-minute break. Sore reminds you to stop. Your answers show in the Daily report.', 'Training', 'settings', '#sCheck']] },
    { v: 93, d: 'Dec 17, 2026', name: 'Best launches', items: [['bestl', 'Review your best launches', 'See your top 5, 10 or 15 of any day on one graph, each in its own color. Tap a line for its time and numbers. Under that: what’s good, what holds you back, trends and what to work on.', 'Training', 'best', '#blBox']] },
    { v: 92, d: 'Dec 17, 2026', name: 'Missed pulls, ready cue', items: [['halfread', 'Missed pulls are caught', 'If the Battle Pass misses your pull and times the string winding back, the number comes out too low. The app now spots that, tells you about how fast you really went when it can, and leaves it out of your averages.', 'Training', 'rpm', '#rpTop'], ['rdycue', 'Ready cue', 'In the RPM trainer, load your Bey and wait for Ready. After about 3 seconds the Battle Pass can read the whole pull.', 'Training', 'rpm', '#rpBox']] },
    { v: 91, d: 'Dec 17, 2026', name: 'Export icon', items: [['expicon', 'Send launches from any page', 'Tap the round arrow icon above the sound button. It copies every launch Claude hasn’t seen, plus your Battle Pass check, aim notes and game scores. Then paste it into the chat. In Zen mode, tap the screen first.', 'App', 'rpm', '#expBtn']] },
    { v: 90, d: 'Dec 17, 2026', name: 'False record fix', items: [['falserec', 'False records are left out', 'A number over 10,000 with almost no sensor readings behind it no longer counts as a record. It stays in History, marked as a misread.', 'App', 'history']] },
    { v: 89, d: 'Dec 17, 2026', name: 'Graph on top, music switch', items: [['graphtop', 'Graph above the number', 'The comparison graph is now the first thing you see in the RPM trainer. Your number sits right under it.', 'Training', 'rpm', '#rpTop'], ['musicsw', 'Music off, voice on', 'One switch turns off the background music everywhere and leaves the coach voice alone. Find it in the RPM trainer, in Settings, or tap the small music meter.', 'App', 'rpm', '#rpBox']] },
    { v: 88, d: 'Dec 17, 2026', name: 'Graph under the number', items: [['graphup', 'See the comparison right away', 'Your pull is drawn right under the RPM after each launch. Switch between your best and your target.', 'Training', 'rpm', '#rpBox']] },
    { v: 87, d: 'Dec 17, 2026', name: 'Watch the fix', items: [
      ['watch', 'See how to do each fix', 'A slow-motion drawing shows what to avoid and what to do, with three steps. Or watch your own pull next to your best.', 'Training', 'rpm', '#rpBox'],
      ['numlit', 'Light on your number', 'Each new launch lights up: gold for your top tenth, blue for your better half, violet for the rest.', 'Training', 'rpm', '#rpBox']] },
    { v: 86, d: 'Dec 17, 2026', name: 'Road to 15,000', items: [['road', 'Your pull against a 15K pull', 'See a 15,000 line over your launch, how close each turn is, and what to fix first. Pick a nearer target too.', 'Training', 'rpm', '#rpBox']] },
    { v: 85, d: 'Dec 17, 2026', name: 'RPM trainer', items: [
      ['rpmtr', 'Break down one launch', 'Rip once and see your pull turn by turn over your best pulls, and where you lost RPM.', 'Training', 'rpm', '#rpBox'],
      ['rpmar', 'Where you can improve', 'Checks your last 20, 50 or 200 launches for weak spots, then trains one of them for 10 launches.', 'Training', 'rpm', '#rpAreas']] },
    { v: 84, d: 'Dec 17, 2026', name: 'Daily report', items: [
      ['dayrep', 'A report for every day', 'See trends, what went well, what held you back and what to work on. Pick any day with launches.', 'Training', 'day', '#dayBox'],
      ['cmpday', 'Compare days', 'See your best, best 25 and typical launch as lines over time, or lay up to three days on top of each other.', 'Training', 'day', '#dayBox'],
      ['recmis', 'False highs left out', 'Recovered launches far above your best checked launch no longer count as records.', 'App', 'day', '#dayBox']] },
    { v: 83, d: 'Dec 16, 2026', name: 'Launch times and Aim trainer', items: [
      ['times', 'See when each launch happened', 'Zen mode shows the time under your number and next to each recent launch. Tap Times to hide them.', 'Training', 'home', '.hb-zen'],
      ['aim', 'Aim trainer', 'Pick your angle, position and timing, launch, and tap how it went. See which setup works best.', 'Training', 'aim', '#aimBox']] },
    { v: 82, d: 'Dec 15, 2026', name: 'Diagnostics', items: [
      ['diag', 'Find out why the Battle Pass drops', 'A guided check tests sitting still and launching, then tells you the likely cause. It logs every drop too.', 'App', 'diag', '#dgBox'],
      ['awake', 'Keep awake', 'Checks in with the Battle Pass so it doesn’t fall asleep between launches.', 'App', 'diag', '#dgAwake']] },
    { v: 81, d: 'Dec 15, 2026', name: 'Connection fix', items: [['confix', 'Reconnecting works properly', 'Automatic tries could hide the Battle Pass from the list when you tapped Connect. Now a tap always takes over.', 'App', 'practice', '#btnConnect']] },
    { v: 80, d: 'Dec 15, 2026', name: 'Zen score list', items: [
      ['zlist', 'Your last scores under the big number', 'Zen mode lists your recent launches and marks the best one.', 'Training', 'home', '.hb-zen'],
      ['drops', 'Why the Battle Pass drops', 'The app notes what was happening each time, then shows the likely reason under Connect.', 'App', 'practice', '#cStat']] },
    { v: 79, d: 'Dec 15, 2026', name: 'Game scores', items: [['games', 'Game scores next to your launches', 'Tap each finish to score a game, then see your record, how every game went and how you win. Tournament matches show too.', 'Training', 'scores', '#scGames']] },
    { v: 78, d: 'Dec 15, 2026', name: 'Connection light', items: [['light', 'See your connection in Zen mode', 'Green means connected, amber means reconnecting, and a red ring means disconnected with a Connect button under it. It says so out loud too.', 'Training', 'home', '.hb-zen']] },
    { v: 77, d: 'Dec 15, 2026', name: 'Zen voice', items: [['zvoice', 'Zen mode says your RPM', 'Hear your number after every launch while the music dips. Tap Voice to turn it off.', 'Training', 'home', '.hb-zen']] },
    { v: 76, d: 'Dec 15, 2026', name: 'Scores', items: [['scores', 'Your scores in pictures', 'Every launch on one line, the speed curve of each pull, where your scores land, and every practice day. Also opens from Zen mode.', 'Training', 'scores', '#scBox']] },
    { v: 75, d: 'Dec 15, 2026', name: 'Zen energy', items: [['energy', 'Living energy in Zen mode', 'Fluid energy gathers when you load a Bey and bursts when you launch, while the number surges up to your RPM.', 'Training', 'home', '.hb-zen']] },
    { v: 74, d: 'Dec 15, 2026', name: 'Reconnect in Zen mode', items: [['relink', 'Reconnect without leaving Zen mode', 'If the Battle Pass drops, a Reconnect button stays on screen while the app keeps trying by itself.', 'Training', 'home', '.hb-zen']] },
    { v: 73, d: 'Dec 15, 2026', name: 'Zen mode', items: [['zen', 'Zen mode', 'A dark screen, one RPM number, and calm or lock-in music. It just waits for you to launch.', 'Training', 'home', '.hb-zen']] },
    { v: 72, d: 'Dec 15, 2026', name: 'Quiet mode', items: [['mute', 'Mute button', 'The speaker in the bottom corner turns off voice, beeps and music at once.', 'App', 'home', '#muteBtn']] },
    { v: 71, d: 'Dec 15, 2026', name: 'Match day', items: [
      ['ready', 'Match day warm-up', 'Loosen up, breathe and lock in your match power with as few launches as possible.', 'Training', 'ready', '#rdBox'],
      ['pack', 'Before you leave checklist', 'Deck, launchers, Battle Pass and the rest, so nothing stays home.', 'Training', 'ready', '.rdpack'],
      ['reset', 'Between rounds reset', 'One minute, no launches. Shake off the last round and refocus.', 'Training', 'ready', '.rdwide']] },
    { v: 70, d: 'Dec 15, 2026', name: 'Every launch counts', items: [
      ['save', 'Missed launches come back', 'The Battle Pass remembers about 50. Each new launch now fills in any the app missed.', 'Training', 'practice', '.tkcount'],
      ['live', 'Step goal updates live', 'See your last launch, your last five tries and how close you are to the next step.', 'Training', 'practice', '.tkgoal'],
      ['means', 'Tap a number to understand it', 'Every number in the session report explains what it measures and what yours means.', 'Training', 'session', '.tkstats'],
      ['sens', 'Sensor check has its own section', 'See if your launcher is reading cleanly, what that means and how to fix it.', 'Training', 'session', '#tkSensor'],
      ['bad', 'Catches false records', 'If the sensor glitches, the launch is marked “misread” and doesn’t count toward your best or average.', 'Training', 'history', '#histList'],
      ['chest', 'Daily quest treasure chest', 'It fills from any launch, opens by itself and pays you. Nothing to start or claim.', 'Game', 'home', '.tkquest'],
      ['gold', 'Gold zone matched to your Battle Pass', 'Your timing test showed it reports about every 200 ms, so the gold zone is now centred on that.', 'Battle', 'battle', '#bKill'],
      ['arch', 'Updates archive', 'Tick off what you’ve tried and it moves out of the way. New updates stay on top.', 'App', 'updates', '.upnow'],
      ['cap', 'Daily limit is now 200', 'Launches past the limit still save. Change it any time in Settings.', 'App', 'settings', '#sCap'],
      ['link', 'Reconnects by itself', 'If the Battle Pass drops, the app tries again and keeps your screen awake.', 'App', 'practice', '#btnConnect']] },
    { v: 69, d: 'Dec 15, 2026', name: 'Train smarter', items: [
      ['pull', 'Pull check', 'Each launch says “Full pull” or “Cut short”, right after you rip.', 'Training', 'practice', '.readout'],
      ['pace', 'Pace timer', 'A ring counts 6 seconds, then chimes when it’s time to go again.', 'Training', 'practice', '.readout'],
      ['step', 'Step goal', 'Starts at your recent level and climbs 250 at a time toward your long goal.', 'Training', 'practice', '.tkgoal'],
      ['session', 'Session report', 'Your best streak, every launch on one chart, and one thing to work on.', 'Training', 'session', '.tkhero'],
      ['count', 'Real launch count', 'Uses the Battle Pass’s own counter, so missed launches still count. Tells you when to rest.', 'Training', 'practice', '.tkcount'],
      ['sensor', 'Sensor check', 'Warns you when readings look wrong, so you can clean the launcher.', 'Training', 'session', '#tkSensor'],
      ['fair', 'Foes match your level', 'Foe health and limits scale to your step goal, so fights are hard but fair.', 'Battle', 'battle', '#bMode'],
      ['flow', 'Flow bonus', 'Strong launches in a row add up to 40% damage.', 'Battle', 'battle', '#bStage'],
      ['weak', 'Weak spots', 'A foe shows a power range. Land inside it for 50% more damage.', 'Battle', 'battle', '#bStage'],
      ['hits', 'Light and heavy hits', 'Foes lean, slide and recover by how hard you rip.', 'Battle', 'battle', '#bStage'],
      ['quest', 'Daily quest', 'One small challenge a day for 60 aurora.', 'Game', 'home', '.tkquest'],
      ['ghost', 'Ghost race', 'Ten launches against your own best ten in a row.', 'Game', 'ghost', '.tkrace'],
      ['board', 'Leaderboard', 'Everyone you’ve met in an online room, by best launch or best ten.', 'Friends', 'board', '.tkboard'],
      ['sharp', 'Sharper pixel art', 'Crisper fighters, true colours, and slots ready for the new Cruelty art.', 'Art', 'battle', '#bStage'],
      ['updates', 'This Updates page', 'Everything new in one place, with a button that takes you to it.', 'App', 'updates', '.upnow']] },
    { v: 68, d: 'Dec 15, 2026', name: 'Smoother timing', items: [['t68', 'Timing cursor keeps moving', 'Loading your Bey no longer sends it back to the start.', 'Battle', 'battle', '#bKill'], ['s68', 'Slow-mo that ramps', 'Drops to 15% speed, then speeds back up.', 'Battle', 'battle', '#bStage']] },
    { v: 67, d: 'Dec 15, 2026', name: 'Run a tournament', items: [['e67', 'Host up to 32 players', 'Swiss rounds. Players report scores from their own phones.', 'Friends', 'tour', '']] },
    { v: 66, d: 'Dec 15, 2026', name: 'Timing and power', items: [['k66', 'Timing bar and power meter', 'The bar is about when you release. Power multiplies the hit.', 'Battle', 'battle', '#bKill']] },
    { v: 65, d: 'Dec 15, 2026', name: 'Release test', items: [['l65', 'Release timing test', 'Measures how late the app hears your release.', 'Training', 'lab', '#lgBox']] },
    { v: 64, d: 'Dec 15, 2026', name: 'Clear battle screen', items: [['h64', 'Foe health on top', 'Your own display is small, and the background is clear.', 'Battle', 'battle', '#bStage']] },
    { v: 63, d: 'Dec 15, 2026', name: 'Matchups', items: [['m63', 'Tournament log', 'Decks, opponents, scores and RPM.', 'Friends', 'tour', '']] },
    { v: 62, d: 'Dec 15, 2026', name: 'Kill Chain', items: [['c62', 'Four golds finish a boss', 'Plus hit-stop, cracks and rarity glow.', 'Battle', 'battle', '#bKill']] },
    { v: 61, d: 'Dec 15, 2026', name: 'Loot', items: [['b61', 'Bosses burst into loot', 'Keepsakes, aurora and rare gear.', 'Battle', 'battle', '#bStage']] },
    { v: 60, d: 'Dec 15, 2026', name: 'Together', items: [['o60', 'Team Boss', 'Two players, one boss.', 'Friends', 'online', ''], ['c60', 'Colour schemes', 'Pick how the app looks.', 'App', 'settings', '#lkScheme']] },
    { v: 59, d: 'Dec 15, 2026', name: 'Stacked hits', items: [['d59', 'True RPM next to damage', 'Bonus damage lands as extra hits.', 'Battle', 'battle', '#bTrue']] },
    { v: 58, d: 'Dec 15, 2026', name: 'Online battle', items: [['r58', 'Rooms by QR code', 'Two phones, two Battle Passes.', 'Friends', 'online', '']] }
  ];
  // what's ahead: [state, title, line]. States: you = waiting on Grei, art = ChatGPT is drawing it, next = planned
  const NEXT = [
    ['you', 'Publish the tournament rules', 'Needed once in Firebase before you host.', 'rules'],
    ['art', 'Cruelty’s new look', 'Three rough ideas first, then you pick one.'],
    ['next', 'The other four foes', 'After Cruelty sets the style.'],
    ['next', 'New items, loot and backgrounds', 'Drawn to match the foes.']];
  const WHO = { you: 'Waiting on you', art: 'ChatGPT is drawing', next: 'Planned' };
  const tried = () => LL().cfg.tried || {}, cur = LOG[0];
  let all = false, filter = '', arch = false;
  // features you can tick off. Ticking one moves it to the Archive, so the list only ever shows what's still new to you.
  const FROM = 69, todo = LOG.filter(r => r.v >= FROM);
  function dot() { const n = LL().cfg.seenV !== cur.v; document.querySelectorAll('.updot').forEach(e => e.hidden = !n); }
  function render() {
    const el = $('upBox'); if (!el) return; const T = tried(), every = todo.flatMap(r => r.items.map(x => ({ x, v: r.v }))), open = every.filter(q => !T[q.x[0]]), done = every.filter(q => T[q.x[0]]), kinds = [...new Set(open.map(q => q.x[3]))]; if (filter && !kinds.includes(filter)) filter = '';
    const item = (x, mode, v) => `<li class="${mode === 'arch' ? 'ok' : ''}" data-id="${x[0]}">${mode ? `<button class="upck" data-try="${x[0]}" aria-pressed="${mode === 'arch'}" aria-label="${mode === 'arch' ? 'Bring back' : 'Archive'} ${esc(x[1])}"></button>` : ''}<div><small>${x[3]}${mode === 'arch' ? ' · v' + v : ''}</small><b>${esc(x[1])}</b><p>${esc(x[2])}</p></div><button class="small upgo" data-goto="${x[4]}" data-at="${esc(x[5] || '')}">Open it</button></li>`;
    const show = open.filter(q => !filter || q.x[3] === filter);
    el.innerHTML = `<div class="upnow"><small>Newest version · ${cur.d}</small><b>v${cur.v}</b><span>${cur.name}</span><div class="upprog"><i style="width:${done.length / every.length * 100}%"></i></div><em>${open.length ? `${open.length} to try · ${done.length} archived` : 'All caught up'}</em></div>
      ${kinds.length > 1 ? `<div class="chips upf"><button class="chip${filter ? '' : ' on'}" data-upf="">All</button>${kinds.map(k => `<button class="chip${filter === k ? ' on' : ''}" data-upf="${k}">${k}</button>`).join('')}</div>` : ''}
      ${open.length ? '<p class="mute" style="margin:0 0 10px;font-size:14px">Tick one off once you’ve tried it and it moves to your archive.</p>' : '<div class="panel" style="text-align:center"><p style="margin:0">You’ve tried everything. New updates will show up here.</p></div>'}
      ${todo.map(r => { const l = show.filter(q => q.v === r.v); return l.length ? `<h2 class="uph upv">v${r.v} <span>${r.name}</span></h2><ul class="uplist" id="upV${r.v}">${l.map(q => item(q.x, 'new', q.v)).join('')}</ul>` : ''; }).join('')}
      ${done.length ? `<details class="uparch" id="upArch"${arch ? ' open' : ''}><summary><b>Archive</b><span>${done.length} tried</span></summary><ul class="uplist">${done.map(q => item(q.x, 'arch', q.v)).join('')}</ul></details>` : ''}
      <h2 class="uph">What’s next</h2><ul class="upnext">${NEXT.map(x => `<li class="${x[0]}"><small>${WHO[x[0]]}</small><b>${x[1]}</b><p>${x[2]}</p>${x[3] === 'rules' ? '<a class="btnlike small" href="https://aeonwei.github.io/Launch-logger/rules.html" target="_blank" rel="noopener">Open it</a>' : x[3] ? `<button class="small upgo" data-goto="${x[3]}" data-at="${x[4]}">Open it</button>` : ''}</li>`).join('')}</ul>
      <h2 class="uph">Update log</h2><div class="uplog">${LOG.slice(0, all ? 99 : 6).map(r => `<details><summary><i>v${r.v}</i><b>${r.name}</b><span>${r.items.length} change${r.items.length > 1 ? 's' : ''}</span></summary><ul class="uplist">${r.items.map(x => item(x, '')).join('')}</ul></details>`).join('')}</div>${all ? '' : '<button class="small" id="upAll">Show older versions</button>'}`;
    if (LL().cfg.seenV !== cur.v && !LL().loading) { LL().cfg.seenV = cur.v; LL().saveCfg(); } dot();
  }
  function point(sel) { const e = sel && document.querySelector(sel); if (!e) return; const calm = document.documentElement.dataset.calm === 'on'; e.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); e.classList.add('uphere'); setTimeout(() => e.classList.remove('uphere'), 2600); }
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-goto]'), t = e.target.closest('[data-try]'), f = e.target.closest('[data-upf]');
    if (g) { LL().go(g.dataset.goto, true); setTimeout(() => point(g.dataset.at), 250); }
    else if (t) { const c = LL().cfg; c.tried = { ...(c.tried || {}), [t.dataset.try]: !tried()[t.dataset.try] }; LL().saveCfg(); LL().beep(1100, .05); const li = t.closest('li'), ad = $('upArch'); arch = !!(ad && ad.open); if (li && document.documentElement.dataset.calm !== 'on') { t.setAttribute('aria-pressed', c.tried[t.dataset.try]); li.classList.add('upaway'); setTimeout(render, 320); } else render(); }
    else if (f) { filter = f.dataset.upf; render(); } else if (e.target.id === 'upAll') { all = true; render(); }
  });
  window.LLUpdates = { render, dot, version: cur.v, log: LOG }; setTimeout(dot, 0);
})();
