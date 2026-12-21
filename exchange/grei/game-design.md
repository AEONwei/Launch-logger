# GREI game design document

Dec 21, 2026 · @Pinkie

## Overview

GREI is a grim pixel-art RPG powered by real Beyblade X launches: every launch Grei makes in real life trains his warrior, and every battle is a launch against a monster that embodies a real evil. It lives inside Launch Logger, behind the GREI home screen, and uses the Bey Battle Pass as its controller.

The pitch in one line: *a lone warrior climbs a tower of evils, and the only way up is to launch better.*

This is a first draft for Grei to approve. The art direction it builds on is in [GREI art direction](https://claude.ai/artifact/PCzgPXs6N8wtc852fyGWbS).

**Pillars**

- **Real effort, real power.** Launch speed (RPM) and consistency drive damage and growth. Nothing is handed out.
- **Evil made visible.** Each monster is one evil (slavery, cruelty, addiction, plague), shown through symbols and echoes, never glorified.
- **Serious stakes.** Losing costs something: two losses lock battle mode for about an hour, which also rests the launching arm.
- **Movement is identity.** The warrior fights like a breaker. Grei’s own freezes, windmills and footwork become his poses and specials.
- **Clear under the grime.** However dark the world, buttons, numbers and silhouettes read at a glance.

## Game flow

A session is a loop of training and climbing: launches build the warrior, floors of the tower test him, and losses send him back to train.

*Diagram: Every climb runs on real launches; two losses send you to rest (core loop · train, climb, battle, rest)*

1. **Home.** The GREI screen asks “What do you want to do?” with a short curated menu: Train, Climb the Tower, Bestiary, Gear, Records.
2. **Train.** Free launches against the dark. Each clean launch gives XP; a launch over his recent best fills the Breakthrough gauge. Lessons from the arm and form checks appear here as short tips.
3. **Climb the Tower.** Each floor holds one monster that embodies one evil. Floors unlock in order, like Tower of God and Hercules’ labours. Every tenth floor is a boss.
4. **Battle.** Turn-based. Grei launches; the RPM sets the damage of his strike, and consistency across launches builds combos. The monster strikes back between launches with its own pattern. A missed pull or a mislaunch is a lost turn, not a crash.
5. **Breakthrough.** When the gauge is full, the next strong launch triggers a transformation (silver-blue light, a breaking freeze as the pose). Saved for big moments, like DBZ and Bleach.
6. **Spoils.** A win reveals a page of the monster’s story (the human cost behind the evil), adds it to the Bestiary, and may drop gear.
7. **Rest.** A first loss lets you retry the floor. A second loss locks battle mode for about an hour at the campfire; training stays open but gentle, and the arm gets a real rest.

**Progression:** warrior level from XP, a visible rank ladder like Claymore’s, modular gear (weapon, armor, charms) in the MapleStory style but grim, and legendary pieces tied to real milestones such as a new launch record.

## Characters

The cast is one warrior against a tower of evils; every monster is drawn from one evil, and Grei is the only face in the game.

### Grei, the warrior

A self-portrait: Grei as a lone breaker-warrior. He fights with his body and a spinning blade of light launched from his hand, the in-world form of his Beyblade.

- **Look:** short dark hair, dark hoodie or worn jacket with the orange stripe on one arm (kept from the Afterlight sheets), track pants, sneakers, wraps on the hands.
- **Light:** cold silver-blue, used only for Grei and the player’s power.
- **Moves:** idle bounce in a top-rock stance; launch strike; dodge as a footwork sweep; Breakthrough pose as a freeze (one hand down, legs up). Grei’s own filmed moves will replace the placeholders.
- **Grows by:** rank, gear and Breakthrough forms, each brighter and more armored, never cuter.

### Monsters, first floors

| Floor | Monster | Evil | What it shows | Weakness |
| --- | --- | --- | --- | --- |
| 1 | The Chainwarden | Slavery | A hunched overseer of rusted iron, chains for arms, a cage in its chest holding faint shadow figures | Break the chains; freed shadows fight beside you |
| 2 | The Hollow Mouth | Addiction and vice | A swollen grin of rotting teeth, sour breath you can almost see, hands that keep reaching | Refuse it: steady, consistent launches starve it |
| 3 | The Smiling Mask | Cruelty hidden in plain sight | An ordinary face that splits open into blades, like Parasyte | Only a launch at the moment it opens lands |
| 4 | The Plague Choir | Sickness and decay | Bodies fused into one singing mass, flies, wet skin | Fire and light; it weakens each turn you stay calm |
| 5 | The Ledger King | Greed | A throne of coins and grasping hands, a crown of receipts | It buys back its health; hit hard before it pays |
| 10 | The Marching Hunger | War | A walking wall of helmets and empty boots, a mouth of a cannon | Boss: three phases, needs a Breakthrough |

**The feeling each monster must give:** a gut reaction first, then anger, then the urge to act. Every design carries three things: a victim you can see (hands through bars, a captive’s shadow), proof of what was taken (tally marks, empty shackles, a ledger of names), and a way to fight back that frees someone. The win should feel like standing up for someone, not just killing a monster.

All monsters follow the limits in the art direction: echoes not portraits, no living people, harm to children only through symbols, no sexual imagery, nothing a living religion worships.

**Open question:** should the Afterlight heroine appear as an ally or guide, or does Grei stay alone?

## Pixel art style

GREI keeps the hand-placed pixel craft Grei already uses for The Afterlight (chibi sprites, Final Fantasy Tactics and MapleStory readability) and drains it into the Fear and Hunger palette, with silver-blue as the only clean light.

**Where it comes from**

- **Grei’s existing style:** the Grei character sheets and the Afterlight style guide: chibi proportions about 3 heads tall, 1px dark outlines, 3 to 4 shade cel shading, dithering only in shadows, three-quarter camera.
- **Final Fantasy Tactics and VII to VIII:** menu windows, grid battles, painted moody backdrops.
- **MapleStory:** how clearly small sprites read, and modular gear on the avatar. Craft only, not the cute tone.
- **Fear and Hunger, Darkwood, Blasphemous:** grim, crude, hand-made, candle-lit darkness.

**Rules**

| Rule | Setting |
| --- | --- |
| Pixels | Hand-placed, no anti-aliasing, nearest-neighbour scaling, visible grid |
| Hero sprite | 32x48 px base cell (chibi), 64x96 for portraits and Breakthrough |
| Monster sprite | 64x64 to 128x128; bosses up to 192x192 |
| Outline | 1px, darkest soot, never pure black on Grei’s light |
| Shading | 3 to 4 shades per material, light from upper left or the nearest candle |
| Dithering | Shadows and fog only |
| Backgrounds | 320x180 base, scaled 4x to 6x; parallax layers sky, far, mid, near |
| UI | 9-slice frames on an 8px grid; numbers in a chunky pixel font |

**GREI palette (27 colors)**

| Group | Colors | Use |
| --- | --- | --- |
| Soot and ash | #0B0A0C #17141A #231E24 #2F2830 #3E3A3C #575150 #746C66 #948A80 | Darkness, stone, fog |
| Bone and ivory | #B9AD9A #D8CDB6 #EFE6D2 | Text, bone, highlights |
| Mud and rust | #3A2A20 #5A3A26 #7D4E2E #A0663A | Iron, leather, wood |
| Old blood | #3C1214 #651A1C #9A2622 #C83A2C | Danger, damage, monsters |
| Infection | #4A5226 #7A8A34 | Sickness, rot |
| Ember | #E07828 #FFB050 | Candles, fire, rewards |
| Grei’s light | #2A4A66 #5F9CC8 #BFE6FF | Only Grei and the player’s power |

The mockups test four directions on the same hero and monster: Tactics chibi, Hunger crude, HD-2D tall, and Ink one-bit. Grei picks one, or a mix, as the house style.

## Screens and UI

Every screen is a dark scene with one framed window on top, so the world carries the mood and the window carries the choice.

| Screen | What it shows | Feel |
| --- | --- | --- |
| Title | GREI forged in iron, a lone silhouette, candles, slow fog | The night before the trial |
| Home menu | “What do you want to do?” in a worn frame, 5 choices, a cursor that flickers like a flame | Final Fantasy menu, grim materials |
| Train | The warrior in a dark yard, launch RPM shown on an iron gauge, XP and Breakthrough bars | Quiet, focused |
| Tower map | A vertical climb of floors, beaten floors lit, the next floor’s monster shown as a shadow | Tower of God, Darkest Dungeon |
| Battle | Grei on the left, monster on the right, HP as cracked bars, the last RPM huge in the middle, a “Launch!” prompt | Turn-based, tense |
| Spoils | The monster’s story page, drops in slots, rank change | Heavy, not celebratory |
| Rest | A campfire, the lockout timer, arm care tip | Forced calm |
| Gear | Avatar with modular slots, item cards with rarity borders | MapleStory clarity, cursed iron |

**Window frames to test:** forged iron with rivets, worn leather stitched to wood, carved stone, and blood ink on parchment. The mockups show all four.

**Numbers stay readable:** RPM, HP and timers use bone white on soot with a 1px outline, at least 4.5:1 contrast, never color alone.

## Asset list for ChatGPT

ChatGPT draws the art in Grei’s chosen style; the first batch is the hero, one monster and the menu frame, because those three set the whole look.

| Priority | Asset | Size | Notes |
| --- | --- | --- | --- |
| 1 | Grei hero sheet: idle, launch strike, dodge, hit, freeze | 32x48 cells, 6 to 8 frames each | Faces right; real left-facing redraw with the orange stripe on the same arm |
| 1 | The Chainwarden: idle, attack, hit, death | 96x96 cells | Echoes only; captives as shadows |
| 1 | Menu window 9-slice in the chosen material | 8px grid, 48x48 source | Plus cursor and selected-row highlight |
| 2 | Title screen | 320x180 | GREI wordmark forged in iron, silhouette, candles |
| 2 | Battle background: tower floor | 320x180, 4 parallax layers | Stone, chains, candle niches |
| 2 | UI kit: HP bar, Breakthrough bar, RPM gauge, buttons | 8px grid | Bone on soot, cracked iron |
| 3 | Monsters for floors 2 to 5 | 64 to 128 px | One evil each, from the Characters table |
| 3 | Gear icons: 12 weapons, armor, charms in 4 rarities | 24x24 | Worn, cursed, never shiny |
| 3 | Campfire rest scene | 320x180 | Warm ember light, the one cozy screen |
| 4 | Breakthrough form portraits | 64x96 | Silver-blue, armored, brighter each tier |

**Hard rules for ChatGPT:** hand-placed pixels, only the GREI palette, transparent PNGs, the same pixel scale across a set, no text or logos inside art, no real people’s faces, no copyrighted characters, and the monster limits from the art direction. ChatGPT works on the `chatgpt` branch and sends files through the `exchange/` mailbox.

## Mockups and next steps

Claude’s solo mockups are on the canvas [GREI mockups, Claude solo](https://claude.ai/artifact/L4j56X8k79CnTRS35kp4AR): the hero and the Chainwarden in four styles each, a title screen, a battle screen, the home menu in four materials, and four backgrounds. They are procedural pixel art made in code, so they show layout, palette and mood, not final art quality.

- [ ] Grei picks a hero style, a monster style and a menu material
- [ ] Run one small test with ChatGPT through the mailbox to check the hand-off is clean
- [ ] ChatGPT redraws the first batch (hero, Chainwarden, menu frame) in the chosen style
- [ ] Compare Claude solo against Claude with ChatGPT side by side
- [ ] Grei films breaking moves to replace the placeholder poses
- [ ] Build the Train and Battle screens in Launch Logger once the art is approved
