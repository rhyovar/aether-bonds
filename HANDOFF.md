# Aether Bonds — Handoff

**Repo:** rhyovar/aether-bonds (private) · **Play:** open `index.html` · **Tests:** `npm install && npm test`

## State (Jan 1, 2027, v0.5)
The single-file canvas prototype was rebuilt around the same loop and art, following the previous handoff's list:

| Previous gap | Now |
|---|---|
| Static JPGs pasted on | Backgrounds removed; character cut into a 4-part rig with 7 animated poses; 8 spirit colours; islands drawn with a seamless 3-slice in 3 tints; parallax sky layers |
| Bonding was a hold timer | Attunement rhythm mini-game (see GDD.md) with juice and a no-fail retry |
| Simple random clusters | 18 handcrafted chunks in 5 tiers + sanctuary/summit, stacked per run; every chunk checked climbable by simulated jumps |
| No real structure | 5 authored runs (~15 min) + endless Free Ascent, saved spirit codex, lanterns as checkpoints |
| Messy one-file code | `src/js/` modules built into one `index.html` by `tools/build.py`; fixed 60 Hz timestep (the old loop ran faster on 120/144 Hz screens) |
| File size 2.2 MB | 0.7 MB (WebP sprites) |

Also: asset gallery + walkable Playground (G on title / `#gallery`), gamepad support, pause, mute, tutorial hints for first-time players.

## Layout
- `src/js/core.js` constants/helpers · `data.js` spirits, runs, chunks · `player.js` physics · `world.js` run building and world step · `bond.js` attunement · `cards.js` · `assets.js` · `audio.js` · `input.js` · `fx.js` particles + event→effect bridge · `render.js` world drawing · `hud.js` · `scenes.js` title/summary/save/hints · `gallery.js` · `main.js` loop.
- The simulation (`core, data, player, world, bond, cards`) has no DOM dependencies and is deterministic for a seed, so tests drive it directly.
- `tools/process_art.py` regenerates `art/` from `assets/` (numpy + Pillow). `tools/build.py` writes `index.html`.
- `tests/run.js` — 23 tests; `tests/reach.js` — jump planner; `tests/bot.js` — autopilot; `tests/shoot.js` — headless screenshots with @napi-rs/canvas.

## Not yet checked
- Nobody has played it in a real browser yet: the build was verified headlessly (Node + Skia canvas), so audio, input feel, performance and fonts on real machines still need a human pass. Fonts are system fonts (Trebuchet MS / Segoe UI / system-ui), so text will look slightly different per OS.
- Difficulty and the "15+ minutes" estimate come from the autopilot (run 1 in ~40 s, run 2 in ~52 s) scaled for a human; tune after playtesting.
- Moving platforms are not covered by the autopilot (their chunks are checked for reachability with sampled positions only).

## Next steps
1. Playtest in Chrome/Firefox/Safari; tune `AB.PHYS`, attunement windows (`AB.BOND_WINDOW`) and chunk layouts.
2. Record the 30 s trailer: run 1 start (bond Zephyr → Updraft), a Rosewind spring chain, a Radiant bond, Nova at the Aether Crown.
3. More art if available: dedicated run/jump frames and unique spirit designs would replace the rig and colour variants.
4. Submission: upload `index.html` to itch.io as an HTML game; include the AI disclosure from README.md.
