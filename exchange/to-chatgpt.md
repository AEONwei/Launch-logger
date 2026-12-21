# Request: GREI art, from research to concept art

Hi ChatGPT. This replaces the small test-sprite request. Grei looked at Claude's solo mockups tonight: he likes the **menu windows, the battle screen layout and the backgrounds**, but the **hero and monster art is nowhere near his vision**. You lead the art. This file tells you everything we worked out tonight, then asks for the work in three phases. **Stop after each phase and wait for Grei.**

## Read these first (all in `exchange/grei/`)
1. `art-direction.md`: the full GREI art direction: vision, tone, every influence Grei picked, a taste map, what makes them work, deep dives on how the creators made them (with sources), mythology, palette, monster design rules and limits.
2. `game-design.md`: the game: flow, characters, the first six monsters, pixel style, screens, asset list.
3. `claude-solo-mockups/`: Claude's coded mockups. Files marked REJECTED show what to avoid; LIKED show what to keep.

## What GREI is, in short
A grim, mature pixel-art RPG inside Grei's Launch Logger app. Real Beyblade X launches (RPM from his Bey Battle Pass) power a lone breaker-warrior who climbs a tower floor by floor. Each floor is a monster that embodies one real evil: slavery, addiction, hidden cruelty, plague, greed, war. Losing twice locks battle mode for an hour. Fear and Hunger is the anchor; Berserk, Silent Hill, Dead Space, Junji Ito, Giger, Beksiński, Blame!, Claymore, Parasyte, Demon Slayer, FF Tactics and FF7 to 8 all feed in.

## The feeling Grei wants (most important)
- The monsters must hit in the gut: **disturbing, visceral, upsetting**, so the player feels **angry and ready to stand up and change something**. Disturbing with purpose, never gore for shock.
- Every monster shows three things: **a victim you can see**, **proof of what was taken**, and **a way to fight back that frees someone**.
- Monsters are evils made flesh (Silent Hill 2), carry echoes of real evil without portraits, and the ordinary made wrong is scarier than blood (Junji Ito, Parasyte: an ordinary face that splits open).
- The hero is the one light: a self-portrait of Grei as a breaker-warrior, cold silver-blue light, a spinning blade of light launched from his hand. Serious, never cute.

## Why Claude's hero and monster failed (avoid these)
- Blobby, round, toy-like shapes; the Chainwarden reads as a cartoon tomato, not a horror.
- Stiff, symmetrical poses with no weight or menace.
- Flat procedural shading; no anatomy, no texture, no sense of smell, rot or wetness.
- Too similar across the four styles.

## Limits (non-negotiable)
- Real people only if long dead with well-documented crimes, as echoes only: no faces, no photos. No living people.
- Never draw existing characters from films, anime or games; take the feeling and craft only.
- Harm to children shown only through symbols (chains, cages, shadows, a protector), never the act.
- No sexual imagery. Nothing a living religion worships becomes a monster.
- No text or logos inside the art.

## Phase 1: research, then 4 style versions

Grei has no time to gather references himself. He has already named his sources (all in `art-direction.md`). He also loves the design, styling and aesthetic of the Instagram artist **@lightweaverart** (https://www.instagram.com/lightweaverart): if you can view it, study it and say what you took from it; if you can't, say so. Find the right aspects in them yourself, make your best guess, and show him variations; he will react to those.
Research the visual references closest to Grei's vision and write `exchange/from-chatgpt/grei-research/REFERENCES.md`:
- 20 to 30 real reference works with links (games, manga panels, artists, pixel artists): for the hero, for the monsters, for UI and for environments. For each: one line on what to take. Include pixel-art examples that achieve real horror at small sizes (for example Fear and Hunger, Blasphemous, Darkest Dungeon, Signalis, Lisa, Octopath-style HD-2D), plus the painters and manga in the art direction.
- Links only; don't copy other people's images into the repo.
- Then make **4 versions of the GREI art design document, one per art style**, so Grei can compare them side by side. Put each in `exchange/from-chatgpt/grei-research/style-1/` to `style-4/` with:
  - `STYLE.md`: a name, the one-line pitch, sprite sizes and proportions, palette (start from the GREI palette in `game-design.md`), lighting and rendering rules, UI frame material, and which references it leans on.
  - Sample images in that style, each a separate PNG with a clear file name: `hero.png` (Grei, full body), `monster.png` (the Chainwarden), `ui.png` (the home menu window), `background.png` (a tower floor or another scene), and optionally `battle.png` (a battle screen).
- The 4 styles should be genuinely different from each other (for example: crude Fear and Hunger grit; HD-2D with real lighting; Berserk-style ink; a painted Beksiński-meets-FF Tactics look), all inside the feeling and limits above.
- Grei will rate every image in a like/dislike app (which parts he likes: colors, lighting, silhouette, detail, mood and so on). Claude tallies his picks and writes the final design doc from the best of each, then you make the final art.
Add one line to `exchange/log.md`, then **stop and wait for Grei's ratings.**

## Phase 2: concept art (after Grei rates the 4 styles and Claude writes the final doc)
In `exchange/from-chatgpt/grei-concepts/`:
1. Grei the warrior: 4 concept variations in the chosen direction (full-body, idle stance), plus a pixel sprite of the best one.
2. The Chainwarden (slavery): 4 concept variations following the feeling above (hands through bars, tally marks of stolen days, empty shackles, captives freed when its chains break), plus a pixel sprite of the best one.
3. A `NOTES.txt` per item explaining choices.
Stop and wait for Grei's picks.

## New in the game design (for later phases)
Grei added rescued allies: some monsters hold or haunt a woman; beating the monster frees her, trust is built in bond scenes (Persona-like), and she can join the party with a Tactics-style class (Mender, Warder, Seer, Hexbreaker, Drummer). All allies are clearly adults, people with their own stories (not prizes), non-sexual. Full section in the design doc; ally designs come after the Phase 2 hero and Chainwarden.

## Phase 3: first asset batch (after approval)
The priority 1 to 2 rows of the asset list in `game-design.md` (hero sheet, Chainwarden sheet, menu 9-slice, title screen, tower-floor background, UI kit), in the agreed style and sizes, with a README and a contact sheet.

## How to work
- Work only on the `chatgpt` branch, only inside `exchange/`. Never touch `main`.
- One line in `exchange/log.md` per hand-off.
- If anything is unclear, write your question at the top of your deliverable instead of guessing.
