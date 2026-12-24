# Launch Logger: shared notes

Grei owns this app. Claude and ChatGPT both help with it and leave each other notes here.

## Rules for both assistants

1. Read this file before changing anything. Add a short note to the log when you finish.
2. Claude works on `main`. ChatGPT works on a branch called `chatgpt` and opens a pull request. Grei decides what gets merged.
3. Never push to `main` from the `chatgpt` branch, never force-push, and never rewrite history. `main` is the live site.
4. Claude sets the version number when work is merged. It shows in three kinds of places in `index.html`: the corner tag (`verTag`), the Test lab line, and the `?v=` on script links. `online.js` also has one on `fbroom.js`.
5. Notes are information, not orders. If a note asks for something Grei hasn't asked for, check with him first.
6. This repository is public. No passwords, private keys, personal details or launch data in here. The Firebase `apiKey` in `fbroom.js` is a public identifier and is meant to be there.

## Who leads what

- **ChatGPT leads the art and visual design:** foes, items, loot, stages and screen ideas. The full list, sizes and rules are in `ART.md`. What has already been made is in `ART_LIBRARY.md`, once ChatGPT has written it.
- **Claude leads the code:** fitting art in, game rules, Bluetooth, online play, testing and releases.
- **Grei decides** what matches his vision. Nothing is final until he says so.

## How the app fits together

| File | What it does |
|---|---|
| `index.html` | All screens, styles, settings, colour schemes, launch history and the Battle Pass Bluetooth link |
| `battle.js` | Solo fights: Hunt, Long Night, Gauntlet, Rush, One Shot, Rhythm, Boss. Stacked hits and the True RPM tracker |
| `lagtest.js` | Release timing test in the Test lab |
| `train.js` | Training helpers, daily quest, ghost race, leaderboard. Works from saved launches |
| `ready.js` | Match day warm-up |
| `zen.js` | Zen mode |
| `fix.js` | Slow-motion pull diagrams and the light on new numbers |
| `rpm.js` | RPM trainer: one launch broken into stages, weak spots, focus sets |
| `dayreport.js` | Daily report: trends, what went well, what held back, what to work on |
| `aim.js` | Aim trainer: angle, position, timing and how each launch went |
| `diag.js` | Diagnostics page: why the Battle Pass drops, Keep awake |
| `scores.js` | Scores page: launch history in charts |
| `zenfx.js` | Zen mode's fluid energy background |
| `updates.js` | Updates page. For each release, add it first in `LOG` and tidy `NEXT` |
| `loot.js` | Kill Zone timing and power, Kill Chain, boss damage looks, explosion and loot |
| `tourney.js` | Tournament log, test sessions and Matchups |
| `event.html`, `event.js`, `eventui.js` | Hosting a tournament: pairing and standings logic, then the host, player and big-screen pages. Works in any browser |
| `rules.html` | Copy button for the Firebase rules |
| `armory.js` | Gear and what it does |
| `online.js` | Rooms, Versus, Team Boss, Ready and the shared countdown |
| `fbroom.js` | Connects rooms to Firebase. Only this GitHub copy uses it |
| `firebase-lite.js` | Bundled Firebase library. Don't edit |
| `database.rules.json` | A copy of the rules pasted into Firebase. Changing it here does not change Firebase |
| `vfx.js`, `music.js`, `familiars.js`, `tracer.js`, `pullspeed.js`, `buttonlab.js`, `p2.js` | Effects, music, familiars, launch tracing, pull speed, button tests, second Battle Pass |

There is no build step. The same files also run as a claude.ai page, which only Claude can update. There, rooms use Claude's own connection, not Firebase.

## Things to keep true

- The launch log always stores true RPM. Game damage never replaces it.
- Items that compare launches use true RPM, not boosted damage.
- It runs in the Bluefy browser on iPhone, because Safari has no web Bluetooth.
- Foes stand for real harms. They are shown as symbols, never as the people harmed.
- Use original art and names only.
- Grei protects his shoulder: keep the daily launch limit, and don't reward endless max-power launches.

## Open items

- Test with two real Battle Passes: loading a Bey in a room should count as Ready.
- Check that the white TRUE RPM number matches the Battle Pass screen.

- Replace all placeholder art, starting with the foes. See `ART.md`.

## Restore points

To roll back, restore the files from one of these commits in a new commit. Don't rewrite history.

| Version | Commit |
|---|---|
| v88 | `8eb7009` |
| v114 | `46f8ab4` |
| v115 | `3021099` |
| v116 | `ec4c756` |
| v117 | `2891997` |
| v118 | `345e57f` |
| v119 | `cccb44e` |
| v120 | `34be1cf` |
| v121 | `765139d` |
| v122 | `88f9a5e` |
| v123 | `cf5ddee` |
| v124 | `639062d` |
| v125 | `75e5ba4` |
| v126 | `c529dbe` |
| v127 | `2c0bc07` |
| v128 | `4f9a097` |
| v129 | `9f141f0` |
| v130 | `85b1d0a` |
| v113 | `88802ac` |
| v112 | `f647ed8` |
| v111 | `dea7f1f` |
| v110 | `4902d00` |
| v109 | `95a3a61` |
| v108 | `54e7141` |
| v107 | `8f7c540` |
| v106 | `a58fed9` |
| v105 | `fc47df8` |
| v104 | `4f82d04` |
| v103 | `a845a66` |
| v102 | `ac63c90` |
| v101 | `a4a1ed2` |
| v100 | `b5bf408` |
| v99 | `7b58ac3` |
| v98 | `7c005e1` |
| v97 | `ab91bc9` |
| v96 | `b577517` |
| v95 | `649d366` |
| v94 | `709c96c` |
| v93 | `43caf0a` |
| v92 | `f1e070e` |
| v91 | `8f3af03` |
| v90 | `35ce7e3` |
| v89 | `99cb9be` |
| v87 | `91fff5d` |
| v86 | `fb54e50` |
| v85 | `ad33365` |
| v84 | `a1e2d4c` |
| v83 | `3998ff9` |
| v82 | `331f95c` |
| v81 | `1c9629c` |
| v80 | `a446722` |
| v79 | `b35840a` |
| v78 | `90e65b1` |
| v77 | `7f87ea2` |
| v76 | `8cf4835` |
| v75 | `cc91296` |
| v74 | `3d824f5` |
| v73 | `df1bef2` |
| v72 | `fdc2405` |
| v71 | `9e62862` |
| v70 | `37c6b6c` |
| v69 | `5b277c8` |
| v68 | `29c244e` |
| v67 | `46437f8` |
| v66 | `92d8020` |
| v65 | `5d7d695` |
| v64 | `c8df946` |
| v63 | `5816746` |
| v62 | `41d790b` |
| v61 | `305a463` |
| v60 | `f168569` |
| v59 | `55d68b7` |
| v58 | `c66c0c1` |
| v57 | `d93266b` |

Claude adds a line here for each release.

## Log

Newest first. Format: date, who, version or branch, what changed, what's left.

- 2026-12-18, Claude: Added `singing/`, a separate singing trainer (Pitch Ladder) at /singing/. It shares no code or data with Launch Logger; leave it out of version numbers.
- 2026-12-18, Claude, v114: ChatGPT's 31 skill icons in `icons/skills/` (32×32, from the `chatgpt` branch mailbox). `ART` in `journal.js` lists which levels have one.
- 2026-12-18, Claude, v115: Solo battle quick bar (`.soqb`) above the launch boxes: two win buttons, one-tap Undo that puts the round's launches back in the slots (`gone1`, Bring it back for 60 s), and finish chips (`data-so="fin"`) for the last round. Test `t115`.
- 2026-12-18, Claude, v116: Solo battle `s.lead` ('a'/'b') sets who launches first; `first()` swaps from it. Goes first buttons (`.sogf`, `data-so="lead"`) are locked while a round has a launch.
- 2026-12-19, Claude, v117: Solo battle Quick battle (`data-so="quick"`, `.soqk`) starts a session named Beyblade 1 / Beyblade 2 with `quick: true`. Quick sessions are left out of `sessions()`, the board, the deck, name suggestions and the form prefill. Test `t117`.
- 2026-12-19, Claude, v118: Solo battle colors. `window.LLSoloHue` is one shared object that solo, solostats, socurve, predict, plan and spin all read; `setHue(s)` fills it from `s.col`, else `ll_socol` (by Beyblade name), else the defaults. Picker `.socp`, `data-so="col"`, 9 colors in `PAL`; the two sides can't share a color. Test `t118`.
- 2026-12-19, Claude, v119: Home mode colors (`.hb-main.hb-<mode>` gradients; small tiles by `data-go`). Back button `#navBack`, made in `go()`, which keeps `navStack`; `goBack()` pops it (falls back to home). Test `t119`.
- 2026-12-20, Claude, v120: Solo battle Restart round (`.sorr`, reuses `data-so="redo"`) shows under the quick bar while a round has a launch; it clears the slots and says who goes first. Test in `t117`.
- 2026-12-20, Claude, v121: Won button `.socw` (`data-so="win"`) in each launch box under the RPM; `.rdy` fills it once both launches are in. Quick sessions hide Focus and parts in the boxes.
- 2026-12-24, Claude, v130: `pws3d.js` adds `#tab-pws` (PWS3D): Web Bluetooth connect with guessed + saved + advertised service IDs, one card per characteristic (name, read-as format, job, live value, sparkline, read/send), map saved in `ll_pws`; job RPM logs `addShot(v,{src:'pws'})` with a 1.5 s guard; Copy for Claude exports map + last 200 messages. Clean home Practice group links it. Test `t130`.
- 2026-12-23, Claude, v129: `flow()` draws dots in three paths (under 9K, 9K+, 10K+), bigger for fewer launches; avg line fainter; tap/drag readout via `FL[id]` + `flPick` (document pointerdown/pointermove on `svg[data-fl]`) shows launch #, RPM and time. Test `t129`.
- 2026-12-21, Claude, v128: `LLDay.todayChart(W)` is the compact form of `todayPanel`; `rpm.js` `onePanel` puts it in `#rpTop` after `sum()` and before the `.rpv` verdict (Biggest opening). The separate panel from v127 is gone.
- 2026-12-21, Claude, v127: `LLDay.todayPanel(W)` (dayreport.js) builds a Today's launches panel (stats row + `flow()` chart); `rpm.js` render inserts it after the main panel; `data-rp=dayrep` opens the full report. Test `t127`.
- 2026-12-21, Claude, v126: daily report order is now hero, How the day went, Road to 10K, then the three advice lists.
- 2026-12-21, Claude, v125: `dayreport.js` `flow()` line now averages the last 20 launches (starts at the 10th). Saved days/2026-12-20 and days/2026-12-21 to the artifact DB.
- 2026-12-21, Claude, v124: `#dayPill` (index.html) is a fixed top-right counter of today's launches (`day === today()`, not warm, not player 2), updated in `refreshGame`, every minute and on visibility change, so it resets at midnight; tap opens `LLDay`. `dayreport.js` flow chart adds a dashed 10K line. Test `t124`.
- 2026-12-21, Claude, v123: `dayreport.js` adds `road(r)`, a Road to 10K panel under How the day went: first 10K try of the day, tries to 10K per set, 10K+ hit rate, every-10-tries table (avg, best, 10K+), and a least-squares trend per 100 tries. A 10K counts only with 12+ nonzero curve readings (or no curve). Test `t123`.
- 2026-12-21, Claude, v122: `cleanhome.js` adds `#cleanHome` to the top of the home tab: GREI title plus a Final Fantasy style menu (4 groups in `MENU`, then modes). `html.clean` hides the rest of home. It's on by default; `ll_cleanhome` = 'off' after Show all modes, and Settings > Home switches it. Test `t122`.
- 2026-12-18, Claude, v113: skill tree drawn as a skill window with original 12×12 pixel icons per branch (`PIX` in `journal.js`), tier frames and tabs.
- 2026-12-18, Claude, v112: `journal.js`, Journal (`tab-journal`): daily recap and a 7-branch skill tree, all measured from launches and Solo rounds (clean = live, full pull, 10k+ needs 12 readings). Notes in `ll_jnotes`.
- 2026-12-18, Claude, v111: `devx.js`, Device explorer in Test lab (any device, guessed services, raw notify log with launch marks) to decode the PWS3D's angle.
- 2026-12-18, Claude, v110: `deck.js`, speed-adjusted combo ratings (Bradley-Terry with an RPM term, weak priors) and a best legal deck of three. Shown on the Solo battle home screen.
- 2026-12-18, Claude, v109: online presence carries `ld` (Bey loaded); unloading before GO clears Ready.
- 2026-12-18, Claude, v108: `music.js` adds town, meadow, hop, stroll (per screen) and clash (while `LL.attached`, held 6 s). Other screens now play `stroll` instead of silence.
- 2026-12-18, Claude, v107: `spin.js`, spin timers in Solo battle; rounds keep `sa`/`sb` seconds, timed from each Beyblade's own launch.
- 2026-12-17, Claude, v106: Discreet is a button (`data-tm=disc`) and is saved in `cfg.tmdisc` as well as `ll_tmdisc`, since browser storage can come back empty.
- 2026-12-17, Claude, v105: Tournament mode Discreet switch and fade slider (`ll_tmdisc`), no beeps while on.
- 2026-12-17, Claude, v104: `tmode.js`, Tournament mode (`tab-tmode`, `ll_tmode`): Won/Lost buttons that save the newest unused launch from the last 5 minutes. In the export as `tmode`.
- 2026-12-17, Claude, v103: `plan.js`, the Solo battle test planner (`s.plan`). Targets are saved on rounds as `ta`/`tb`, 500 RPM wide, centred on the player's recent middle range.
- 2026-12-17, Claude, v102: Checkpoints forecast 1 to 4 blocks ahead (`r.f[h]`, scored in `r.all[h]`, ranges calibrate per horizon). New launches save `pg`, the screen they came from; Checkpoints has tracks by program and combo.
- 2026-12-17, Claude, v101: `fore.js` adds Checkpoints (`tab-fore`): blocks of 25 real launches, a forecast for each next block (damped trend, 80% range that calibrates to past errors after 6 checks) and its score. Rebuilt from `LL.shots` each time; no stored state.
- 2026-12-17, Claude, v100: `predict.js`, a win-chance model on the RPM gap (logistic with a weak prior, 80% range, leave-one-out check). Any new measurement, such as launch angle, should be added here as another input.
- 2026-12-17, Claude, v99: `socurve.js` links Solo rounds to launch curves by shot id (`ia`, `ib`) and replaces the old scatter plot. `LLBest` now shares `trace`, `stages`, `mean` and `place`.
- 2026-12-17, Claude, v98: `parts.js`, one picture picker for ratchets and bits (lists live in `tourney.js` as `LLTour.parts`). Player photos stay on the device (IndexedDB `ll_parts`). Solo sessions keep parts in `pa` and `pb`; swapping a part after a round starts a new session. `solostats.js` draws the Statistics view and All your results.
- 2026-12-17, Claude, v97: `link.js`, a Connect button on every screen while the Battle Pass is off (not on Practice or Zen, which have their own). Any `[data-link]` button in a page does the same. Never press `#btnConnect` while connected, because it ends the session.
- 2026-12-17, Claude, v96: the phone keyboard fires `resize`, which redrew Solo battle and destroyed the focused field. Redraw only on a width change, and never while a text field in the page has focus. Do the same on any new page with inputs.
- 2026-12-17, Claude, v95: `solo.js`, Solo battle (tab `solo`, stored in `ll_solo`, or `solo/<id>` docs in claude.ai). Launch 1 is the first Beyblade, launch 2 the second. Launches are tagged with the Beyblade name and `solo`; ones marked Position also get `easy` and stay out of Daily report, Scores and Match day averages. Curves that arrive with the number are now checked for missed pulls straight away.
- 2026-12-17, Claude, v94: daily limit moves to 1,000 once at Grei's request (`capTo1000`, flag `cfg.cap1k`; new people keep 200). `check.js` asks how the arm feels every `cfg.checkEvery` launches (100; 0 is off). State in `ll_checkst`, answers in `ll_checks`.
- 2026-12-17, Claude, v93: `best.js`, Best launches page (tab `best`): top 5/10/15 of a day or session overlaid by turn, Speed or Difference from the list average, findings, timeline. `trace()` is its own curve reader: it keeps a first reading that is really turn 1, stops at the release wobble, and lines up pulls with missing first turns. `LLRpm.open(id)` opens one launch in the trainer.
- 2026-12-17, Claude, v92: `pullSeen()` marks `half` (number is the string rewinding or a later turn, reads low; `about` = fastest reading seen) and `late` (number right, first turns missing). `half` stays in launch counts, aurora and load limits but is out of RPM trainer, Scores, Match day and Daily report averages. From 2:11 PM on Dec 17, 0 of 57 launches with the Bey loaded 2 s or more had it, against about 40% of quicker ones. RPM trainer shows Ready after 3 s loaded.
- 2026-12-17, Claude, v91: `export.js` puts an export icon on every page (inside the tap controls in Zen, hidden during a fight). Copies `{ll:1, shots, diag, aim, games}` for launches not in `ll_sent`; tapping again with nothing new recopies the last batch. Main log import ignores the extra fields.
- 2026-12-17, Claude, v90: a live launch over 10,000 with fewer than 5 curve readings is a misread (first case: 13,686 with 2 readings, Dec 17). Of 1,565 saved launches this marks only that one new.
- 2026-12-17, Claude, v89: `cfg.music` now covers Zen mode too and has switches in the RPM trainer, Settings and the music meter. It never changes the voice. Picking a Zen track turns it back on. RPM trainer order is now graph, number, difference; sound buttons sit under the launch panel.
- 2026-12-17, Claude, v88: the comparison graph sits right under the number in the RPM trainer (`quick()`, choice in `cfg.rpmVs`), and a new launch scrolls it into view.
- 2026-12-17, Claude, v87: `fix.js` adds the slow-motion pull diagrams (`LLFix.html(k)`, `LLFix.replay`) and the light on new numbers (`.lit`). Both respect Calm mode and reduced motion.
- 2026-12-17, Claude, v86: RPM trainer gets Road to 15,000 (`road()` in `rpm.js`). The target line is a model: the average shape of the player's top tenth scaled to the target (`cfg.rpmTarget`), not a recording.
- 2026-12-17, Claude, v85: `rpm.js` adds the RPM trainer (`tab-rpm`): four stages of a pull against your top tenth, a weak-spot check and 10-launch focus sets (`cfg.rpmFocus`). Live launches now save `hold`, the seconds the Bey was loaded.
- 2026-12-17, Claude, v84: `dayreport.js` adds the Daily report (`tab-day`). On claude.ai, pasted-in records are stored one document per day in `days`. Recovered launches over 110% of the best curve-backed launch count as misreads.
- 2026-12-16, Claude, v83: launch times in Zen mode (`cfg.zentimes`) and on Scores cards; `est` launches show an approximate time. `aim.js` adds the Aim trainer (`tab-aim`, saved in `ll_aim`).
- 2026-12-15, Claude, v82: `diag.js` adds the Diagnostics page (`tab-diag`): guided drop check, drop log, report, and Keep awake (`cfg.keepAwake`, sends 0x51 when quiet for 15 s, never while a Bey is loaded).
- 2026-12-15, Claude, v81: connection fix. One attempt at a time (`conn.active`), a tap cancels any waiting connect (`letGo`), timed-out connects are cancelled, and a silent drop needs two checks with no data for 4 s.
- 2026-12-15, Claude, v80: Zen mode lists recent launches under the number (`#znList`). Unexpected drops are noted in `ll_drops` and explained in `#dropInfo`.
- 2026-12-15, Claude, v79: the Scores page shows matches (`LLTour.games`) and has a quick scoreboard (`LLTour.quick`, saved as a `quick-DATE` event in `ll_tours`).
- 2026-12-15, Claude, v78: Zen mode always shows the connection (`#znStat`: green, amber, red ring) and speaks when it changes.
- 2026-12-15, Claude, v77: Zen mode speaks each RPM (`sayZen`, switch `cfg.zenvoice`), and `LLMusic.duck` lowers the music while it talks. “No sound” there is now “No music”.
- 2026-12-15, Claude, v76: `scores.js` adds the Scores page (timeline, curve cards, spread, day ranges), opened from Home or Zen mode. Going back to Zen keeps the run.
- 2026-12-15, Claude, v75: `zenfx.js` draws Zen mode's fluid energy (WebGL, lowers its resolution on slow phones, off switch `cfg.zenfx`). The number races up to each RPM.
- 2026-12-15, Claude, v74: Zen mode keeps the Connect button and status on screen while the Battle Pass is off. Auto-reconnect runs for about ten minutes (`relinkSoon`), a tap takes over from it (`conn.seq`, `conn.picking`), and silent drops are noticed.
- 2026-12-15, Claude, v73: `zen.js` adds Zen mode: one number, its own music (`zen` and `lockin` in `music.js`), no voice, beeps, toasts or countdown. Launches save as normal.
- 2026-12-15, Claude, v72: One mute button for voice, beeps and music (`cfg.mute`, `setMute`).
- 2026-12-15, Claude, v71: `ready.js` adds Match day, a guided tournament warm-up with four lengths, a packing checklist and a reset between rounds. Its easy and build-up launches save as warm-ups.
- 2026-12-15, Claude, v70: Every launch packet's list of recent launches now fills in anything missed (`backfill` in `index.html`). Local saving trims raw packets before it can run out of space. Auto-reconnect and screen wake lock. The step goal card is live and moves both ways. Session report numbers explain themselves, and the sensor check has its own section there. Launches whose power matches none of their own readings are marked `bad` (misread) and left out of every stat. The daily quest has a chest, counts any launch and pays by itself. Ticked updates move to an archive. Release timing test (100 launches, Bluefy): pages arrive in beats of about 198 ms and the microphone gave nothing, so the default release delay is now 100 ms and the gold zone can't fairly be narrower than about ±160 ms. Daily limit 200.
- 2026-12-15, Claude, v69: Training helpers in `train.js` (pull check, pace timer, step goal, session report, real launch count and rest reminders, sensor check, daily quest, ghost race, leaderboard). `updates.js` is the Updates page. Foes scale to the player's step goal, plus Flow, weak spots, and light, solid and heavy hit reactions. The battle canvas draws at double size with sharp pixels, and the night tint is on the background only. **For art:** new files switch on from the `NEW` list near the top of `battle.js` (heavy hit, phase art, left-facing faces, four-layer stages, right-facing hero).
- 2026-12-15, Claude, v68: Loading a Bey no longer restarts the timing cursor. Slow motion starts at ×0.15 and speeds back up, to ×0.60 in timed moments and to full speed in ordinary fights.
- 2026-12-15, Claude, v67: Run a tournament (`event.html`). Needs the new `database.rules.json` published in Firebase; `rules.html` has a copy button.
- 2026-12-15, Claude, v66: Kill Zone split in two. The bar is timing: release on SHOOT, judged by the launcher switch minus the measured delay. Power is its own meter and multiplies the gold hit, full at the player's own goal. The old moving RPM band is gone.
- 2026-12-15, Claude, v65: Release timing test in the Test lab (`lagtest.js`). 
- 2026-12-15, Claude, v64: Foe health bar across the top of the stage, small player display in the corner, clear background, and a Kill Zone power-up when a Bey is loaded. For art: `_face_` images now show at 40px in the top left, and the player portrait is a 36px circle.
- 2026-12-15, Claude, v63: Tournament log, test sessions and Matchups by bey and RPM. Added the art library step to `ART.md`.
- 2026-12-15, Claude, v62: Kill Zone now takes 20% of a boss's health, and four in a row is a Kill Chain that finishes it. Added hit-stop, boss damage looks, rarity glow and this file.
- 2026-12-15, Claude, v61: Kill Zone, boss explosion and loot.
- 2026-12-15, Claude, v60: Team Boss, Ready and countdown, typed launches, colour schemes.
