# Aether Bonds

Playable prototype for the Asmongold AI Game Jam 2027.

**Open `index.html`** (images are base64-embedded).

See **HANDOFF.md** for the full state, original vision, known problems, and what the next agent should do.

**Live playable prototype**: https://raw.githubusercontent.com/rhyovar/aether-bonds/main/index.html (save as .html and open, or host)

Non-violent anime-style roguelike platformer / deckbuilder for Asmongold’s AI Game Jam 2027.

## Current Status (Jan 1, 2027 - Day 1, v4)
- Polished playable prototype in single HTML file.
- Title screen, hold-to-bond with progress, end-of-run summary, screen shake, coyote time, dense levels, abilities with juice.
- Multiple runs provide clear 15+ minutes of gameplay with start and finish.
- Ready for art integration, additional content, trailer recording, and itch.io/Spawn submission.

## Concept
Ascend floating aether islands by bonding with crystalline spirits instead of fighting. Joyful Mario-like movement, collect spirit cards for abilities, complete runs by bonding spirits or reaching high altitudes. Multiple runs provide 15+ minutes of gameplay.

## How to Play
- Open `index.html` in any modern browser (or host on itch.io / Spawn / GitHub Pages).
- WASD / Arrows to move, Space to jump.
- Touch glowing spirits to bond with them and add their ability card to your deck.
- Click cards to use abilities (Boost, Speed, Heal, Glide, Shield, Dash, Float).
- Complete a run by bonding all 5 spirits or ascending high. Next run starts automatically for more playtime.
- Goal: Maximize bonds and height across runs.

## Tech
Pure HTML5 Canvas + Vanilla JS. No dependencies. AI-generated concept art used for inspiration; current build uses procedural rendering for immediate playability. Web Audio for SFX.

## AI Disclosure (for jam submission)
- Game design and code scaffolding assisted by Grok / AI tools.
- Concept art generated via AI image models.
- All game-specific work started on/after January 1, 2027.

## Next Steps for Continuation
See GDD.md for full plan.
- Replace procedural graphics with generated sprite sheets and backgrounds.
- Add short bonding minigame (timing/rhythm).
- More spirit types, meta progression, juice, title screen.
- Record 60s trailer with 30s continuous gameplay.
- Package for itch.io ZIP (single HTML + assets folder).

## Controls & Win
Reach high altitude + bond spirits. Multiple runs ensure length.

Created for rapid jam iteration. Commit history tracks major steps for seamless agent handoff.