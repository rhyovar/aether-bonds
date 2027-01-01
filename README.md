# Aether Bonds

A joyful, non-violent platformer for the Asmongold AI Game Jam 2027. Climb floating aether islands, befriend crystal spirits with a short rhythm "attunement", and ride the movement cards they give you to the summit beacon.

**Play:** open `index.html` in any modern browser. It is one self-contained file (about 0.7 MB): art, code and audio are all inside, and it works straight from disk or on itch.io / GitHub Pages.

## How to play
- **Move:** Arrow keys or A/D. **Jump:** Space (also W, Z or Up). Hold for height; Down + Jump drops through a platform.
- **Attune:** walk up to a spirit and press **E** (or X). Rings close in on the beat: press E or Space as each ring meets the circle. One slip is forgiven; all perfect = a **Radiant** bond and a 2-use card. Missing more just makes the spirit sing again, so there is no failure.
- **Cards:** 1–5 (or click; Q uses the first). Updraft, Twin Leap, Glide, Crystal Step, Dash, Bloom, Hover and Nova.
- **Motes:** gather them for score; 15 fill your Resonance ring and give a free card.
- **Falling** just carries you back to the last lantern you lit.
- Gamepad works too (A jump, X attune, B cancel, Y/RB/LB cards). P or Esc pauses, M mutes.

Five authored runs (Lilac Shallows → The Aether Crown) take roughly 15 minutes, then Free Ascent builds new towers forever. Progress and befriended spirits are saved in the browser.

Press **G** on the title screen (or open `index.html#gallery`) for the asset gallery: character rig poses, all spirits, world pieces, cards, every level chunk, and a walkable Playground with one of everything.

## Developing
- `src/js/*.js` — game code (plain scripts, load order in `src/order.json`).
- `src/index.html` — page template.
- `assets/` — the original generated concept art (JPG).
- `art/` — game sprites made from it by `tools/process_art.py` (background removal, character rig cut-outs, spirit colour variants, island slices).
- `python3 tools/build.py` — inlines code + sprites into `index.html`.
- `npm install && npm test` — builds, then runs the Node test suite (physics, level reachability with simulated jumps, attunement, cards, an autopilot that climbs whole runs, and headless rendering of every scene). `npm run shots` saves screenshots to `shots/`.

See **HANDOFF.md** for the state of the project and next steps, and **GDD.md** for the design.

## AI disclosure (jam requirement)
All game-specific work started on or after January 1, 2027.
- Concept art (character, spirit, island, sky) generated with AI image models.
- The first prototype's design and code were made with Grok.
- The current version's code, sprite processing, level design, audio synthesis and tests were written with Claude (Anthropic), working from the art above.
