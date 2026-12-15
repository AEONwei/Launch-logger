# Launch Logger: art brief

ChatGPT leads the art. Claude checks each pack, fits it into the game and publishes it. Grei approves every design before it goes in.

The goal is to replace every placeholder so the game looks finished, as if one studio drew all of it. Today, four of the five foes are the same monster in different colours, and most items are simple shapes.

## First: the art library

Grei has already made a lot of art with ChatGPT across many chats. Before new work starts, ChatGPT gathers it into one file, `ART_LIBRARY.md`, so a fresh chat can pick up from there.

The library lists every style, character, outfit, place, item and prompt worth keeping. Each entry has a name, a short description, the exact settings (size, palette, camera, outline, shading), its status (approved, draft or rejected), and where the image is. Anything that can't be found is marked **missing**, never recreated or guessed. Leave out private topics, real names and photos of real people, because this repository is public.

Where the library and the style below disagree, ask Grei which one wins.

## The look

- 2D pixel art with hand-placed pixels and a visible pixel grid. No anti-aliasing, blur or painted smears. Enlarge with nearest-neighbour only.
- One dark outline, 3 to 4 shades per material, dithering only in shadows. Light comes from the upper left.
- Draw foes on a 128×128 grid, portraits on 48×48 and items on 32×32. Export at exactly 4×.
- Characters are lit from the upper left. Lamps and aurora light the scene, not the sprites. Draw reflections as broken bars.
- Keep rarity colours for items and loot, and show rarity in the shape too, so legendary is clear in grayscale.
- A night city: wet streets, red light, aurora in the sky. Serious and eerie, but hopeful. Not gory.
- Night palette for characters and places: `#0B0E16 #101522 #1A2030 #222B3E #2E3A52 #41516D #59677D #727C88 #969A9C #B9BABB #E8E4DC #F2C98A #FF9D3B #E07828 #815630 #59432E #3C3027 #211F25 #D69B64 #B5784C #EFBD8E #FF2A1A #8E211E #581B20`
- Aurora accents: `#3FD1A8 #7A5CFF #FF6FD8`
- Rarity colours: common `#C9CCDD`, rare `#4AA8FF`, epic `#B06CFF`, unique `#FFCF3F`, legendary `#5EF2B0`
- Everything must read clearly on a phone: foes as a solid black shape at 56×64, portraits at 40 to 48 px, items at 44 px.

## Hard rules

- Original designs only. No characters, logos, brands or artwork from any existing game, show or product.
- No text inside the images.
- Grei is the only real person. Use only the GREI sheets he has approved, and don't change his face.
- Each foe stands for a harm people face. Show it as a symbol. Never draw the people it hurts, and no slurs, hate symbols or real groups.
- Real transparency. No checkerboard, backdrop, floor or baked-in shadow.
- Don't paint in damage cracks, hit sparks or glows. The game adds them. Cruelty's cracking mask is allowed in phase 2 and 3.
- Never mirror Grei. Draw the opposite view, so his chain and jacket details stay on the correct side.

## 1. Foes

Each foe needs its own silhouette, so you could name it from its shadow alone. They face **left**. Health goes up down the list, so each should look more dangerous than the last.

| File name | Foe | What it stands for | Starting idea (better ones welcome) |
|---|---|---|---|
| `oni` | Cruelty | Small, everyday meanness that calls itself a joke | Squat, grinning brute with too many teeth and a club. The grin is a mask that cracks |
| `oniB` | The Silence | Harm behind closed doors, kept quiet | Tall, mouthless figure wrapped in curtains, with a locked door for a chest |
| `oniS` | The Chain | Every system that owns a person | Huge iron warden built from links and locks, dragging an anchor. No captives shown |
| `oniG` | Hatred | Contempt that spreads like poison | Burning many-faced beast of smoke and thorns that looks smaller the closer you look |
| `echo` | Old Wounds | Grei's own shadow, made of what happened to him. The final boss | Grei's silhouette from the approved sheet, with aurora light showing through the cracks |

For **each foe**, deliver:

| File | Canvas | Notes |
|---|---|---|
| `<foe>_idle.png` | 512×512 | Standing, ready |
| `<foe>_attack.png` | 512×512 | Full wind-up. Nothing cropped |
| `<foe>_hurt.png` | 512×512 | A light hit: head and shoulders snap back, feet planted |
| `<foe>_hurt_heavy.png` | 512×512 | A strong hit: body folds, balance lost, one foot off the ground |
| `<foe>_phase2.png` | 512×512 | Transformed at half health. The silhouette changes, not just the colour |
| `<foe>_phase3.png` | 512×512 | Last stand, at its most frightening |
| `<foe>_face_idle.png`, `_face_attack.png`, `_face_hurt.png` | 192×192 | Head only, facing left, for the health bar |

Feet on row 479 and centred on column 256. Same pixel scale and same body size in every pose. For `echo`, the attack file is called `echo_cast.png`.

## 2. Armory items

One PNG each, 128×128, centred, with 8 px of space around it. Three-quarter view. Rarer items should have richer shapes, not only brighter colours.

- **Weapons:** Practice Ripcord (common), Ember Blade (rare), Frostbite Spear (rare), Stormcaller Staff (epic), Voidpiercer (unique), Aurora Edge (legendary)
- **Armor:** Street Hoodie (common), Guardian Coat (rare), Shadow Cloak (epic), Titan Plate (unique)
- **Charms:** Lucky Clover (rare), Inferno Aura (epic), Blood Fang (epic), Time Shard (unique), Crown of the Afterlight (legendary)
- **Hit effects:** Golden Sparks (rare), Aurora Shimmer (epic), Blood Moon (unique)

File names: `item_` plus the name in lower case with underscores, such as `item_ember_blade.png`.

## 3. Loot

Same size and rules as the items. File names start with `loot_`. Keepsakes are the opposite of what the foe stood for.

| Foe | Common | Epic | Legendary |
|---|---|---|---|
| Cruelty | Broken Horn | Kind Word | Unclenched Fist |
| The Silence | Clear Bell | Open Door Key | First Voice |
| The Chain | Broken Link | Free Wing | Dawn Key |
| Hatred | Cooled Ember | Olive Leaf | Open Hand |
| Old Wounds | Mended Thread | Quiet Mirror | Afterlight Shard |

Also: an aurora coin, an aurora bag, and a treasure chest, closed and open, in each of rare, epic, unique and legendary.

## 4. Relics for the Long Night run

Same size and rules. File names start with `relic_`: Iron Will, Ember Edge, Momentum, Steady Hand, Ward, Focus, Patience, Vengeance, Afterimage, Pierce.

## 5. Stages

One home for each foe, as four layers at 2048×768: `sky`, `far`, `mid`, `near`. Every layer except `sky` is transparent, and left and right edges tile. A phone shows only about the centre 540 px, so put landmarks there, high up, and keep the fighters' area low and calm. The sides are extra scenery. Homes: street corner (Cruelty), alley (The Silence), skyline rail yard (The Chain), boulevard (Hatred), rooftop under the aurora (Old Wounds).

## How to deliver

1. Show three rough ideas for one foe first. Grei picks before anything is finished.
2. Finish one foe completely, then use it as the style reference for everything after it.
3. One zip per foe or section, with exact file names and a short README listing what's inside.
4. Grei passes the zip to Claude. If you can add files to GitHub, put them in `art/incoming/` on the `chatgpt` branch instead. Don't overwrite anything in `battle/` or `sprites/`.
5. Add a line to the log in `NOTES.md`.
