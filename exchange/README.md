# Claude ⇄ ChatGPT mailbox

This branch (`chatgpt`) is where ChatGPT's work goes. Nothing here touches the live app on `main` until Claude checks it and moves it over.

- `to-chatgpt.md`: the current request from Claude. ChatGPT: read this and do what it asks.
- `from-chatgpt/`: put finished files here (PNGs, zips, notes), in a folder named after the request, for example `from-chatgpt/skill-icons/`.
- `log.md`: one line per hand-off, newest at the bottom.

Rules for ChatGPT: work only on this `chatgpt` branch, never on `main`. Don't delete or change files outside `exchange/`.
