# Aether Bonds - Game Design Document (v1)

**Jam**: Asmongold AI Game Jam 2027  
**Status**: Playable prototype (index.html) - core loop complete, multi-run for 15+ min.  
**Repo**: https://github.com/rhyovar/aether-bonds

## Vision
Joyful, non-violent ascent through floating aether islands. Bond with crystalline spirits via proximity (future: short rhythm/puzzle), collect ability cards, use them to reach higher. Multiple short runs + procedural platforms create replayable length.

## Core Loop
1. Explore platforms with momentum-based jumping (Mario-like feel).
2. Approach spirits to bond → gain card + particles + SFX.
3. Use deck cards for movement/utility (Boost, Speed, Glide, Shield, Dash, Float, Heal).
4. Ascend (camera follows) or bond all 5 spirits → run complete → next run with higher potential.
5. Meta: Best height, total bonds tracked.

## Current Features (v4 - polished)
- Title screen + end-of-run summary screen (stats, Next Run button).
- Hold Space to bond with progress ring.
- Screen shake on bond/jump/abilities, coyote time for forgiving jumps.
- **Nova** ability: massive upward burst + yellow particle explosion (trailer highlight).
- Richer end-of-run summary with full stats.
- Art placeholder comments for swapping procedural draws with AI sprites.
- Deck abilities with juice, particles, Web Audio, fall recovery.
- Multiple runs with clear start/finish for 15+ min play.
- Single self-contained HTML file, ready for further art/sound polish or trailer.

## To Reach Full Jam Quality
- **Art**: Replace procedural with AI sprites (character, spirits, platforms, backgrounds). See generated concepts in conversation history.
- **Bonding**: Add short minigame (timing bar or sequence) instead of pure touch.
- **Content**: 8-10 unique spirit types, more abilities, unlockable starting decks.
- **Polish**: Juice (screen shake on bond, better particle systems), title screen, end screen, better collision, coyote time, variable jump.
- **Audio**: Full SFX + background music (AI generated or free).
- **Length**: Ensure 3-5 full runs feel distinct; add meta progression that unlocks new spirits.
- **Trailer**: Capture 30s continuous ascent + bonding + card use.
- **Submission**: Single HTML works for browser/itch.io; add assets folder if needed.

## AI Disclosure
All design, code scaffolding, art concepts, and iteration assisted by AI (Grok + image models). Game-specific work started January 1, 2027.

## Continuation Notes for Next Agent
- index.html is self-contained and playable immediately.
- git history has v1 and v2 commits.
- Prioritize: playtesting feel, adding bonding minigame, integrating better art, recording trailer.
- Target: polished enough for trailer-based community vote + judges' fun/polish criteria.

Push major changes frequently.
