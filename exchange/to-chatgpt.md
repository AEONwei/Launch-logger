# Request: GREI test sprite (small test, one file)

Hi ChatGPT. This is a deliberately tiny test so Grei can check that our hand-off is clean before the big GREI art batch.

## What to make
ONE pixel-art sprite of **Grei, the warrior**, standing idle, facing right.

- Style: chibi, about 3 heads tall (Final Fantasy Tactics / MapleStory readability), but grim and serious, not cute.
- Canvas: **32x48 px**, transparent background, feet on the bottom row minus 2 (row 45).
- Hand-placed pixels, no anti-aliasing, 1px dark outline (#0B0A0C), 3 shades per material.
- Look: short dark hair, dark hoodie with an **orange stripe down one arm** (#E07828), dark track pants, light sneakers, hand wraps. In his front hand, a small spinning disc of cold silver-blue light (#5F9CC8 / #BFE6FF).
- Use ONLY these colors: #0B0A0C #17141A #231E24 #2F2830 #3E3A3C #575150 #746C66 #948A80 #B9AD9A #D8CDB6 #EFE6D2 #3A2A20 #5A3A26 #7D4E2E #A0663A #3C1214 #651A1C #9A2622 #C83A2C #4A5226 #7A8A34 #E07828 #FFB050 #2A4A66 #5F9CC8 #BFE6FF #9A6A48 #C8946A
- No text, no logos, no copyrighted characters.

Reference (Claude's rough version, improve on it, don't trace): `exchange/refs/grei-test/claude_hero_A_32x48.png` and the 8x preview next to it.

## What to deliver
Put these in `exchange/from-chatgpt/grei-test/`:
1. `grei_idle_32x48.png` (exact size, transparent)
2. `grei_idle_8x.png` (the same, scaled 8x with nearest neighbour, 256x384)
3. `NOTES.txt`: 2 to 3 lines on your choices

Then add one line to `exchange/log.md`. Work only on the `chatgpt` branch. That's it, nothing else this round.
