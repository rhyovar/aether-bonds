# Aether Bonds — Handoff for Next Agent

**Repo:** https://github.com/rhyovar/aether-bonds  
**Play:** Open `index.html` (assets are now base64-embedded so they load from file://).  
**Latest commit:** Check `git log --oneline`.

## Original Vision (from start of jam)
A joyful, non-violent platformer/roguelike set on floating aether islands.  
Player bonds with crystalline spirits (hold near them), gains ability cards, uses cards to ascend higher.  
Mario-like movement feel. Multiple short runs for 15+ minutes of play.  
Visual target was the early generated concept art: colorful anime-style floating islands, soft spirits, dreamy purple sky, expressive character with staff.

## What Exists Right Now
- Single-file HTML5 Canvas game (`index.html`, ~2.2 MB because images are base64-embedded).
- Title screen, end-of-run summary, multi-run structure.
- Movement: coyote time, jump buffer, variable jump height, squash & stretch, particles, screen shake, hitstop on bond.
- Bonding: hold Space near a spirit → progress ring → gain card.
- Cards: Boost, Shield, Heal, Speed, Glide, Dash, Float, Bounce, Nova.
- Generated assets embedded:
  - Character (anime adventurer with staff)
  - Spirit (crystalline flower)
  - Island platform
  - Background sky
- Procedural island clusters (better than pure random, still simple).
- Web Audio procedural SFX + ambient drone.
- `assets/` folder still has the original JPGs if you want to re-process them.
- Older snapshots: `index_v1.html`, `index_v4.html`.

## Known Problems
- Visuals still look like a prototype even with the images. The images are static JPGs drawn at fixed sizes; no animation frames, no proper integration/lighting, limited variety.
- Level design is functional but not interesting (simple ascending clusters).
- Bonding is just a hold timer — not a satisfying minigame.
- No real animation, no parallax layers, no proper UI polish.
- Previous bugs (missing `shake` declaration, broken function headers) have been fixed, but the code has grown messy from rapid iteration.
- Opening via `file://` works now only because images are base64. Relative paths in `assets/` will still fail in some browsers if you switch back.

## What “Winning Quality” Actually Needs
1. **Art direction match**  
   - Multiple animation frames for the character (idle, run, jump, bond).  
   - Several distinct spirit designs.  
   - Better island tiles or layered backgrounds that feel like the original concept art.  
   - Proper scaling, glow, and layering so the images don’t look pasted on.

2. **Game feel**  
   - Already has coyote, buffer, squash/stretch, particles, shake. Tune values and add more landing/jump dust if needed.

3. **Bonding mechanic**  
   - Turn the hold into a short, readable timing or rhythm interaction so it feels skillful and juicy.

4. **Level design**  
   - Designed island sequences with clear paths, optional routes, and moments that look good in a 30-second trailer.

5. **Trailer readiness**  
   - The first 5–10 seconds must show clear, juicy action (move → bond with big feedback → use card → ascend).  
   - Visuals must read on mute.

6. **Submission**  
   - Keep it single HTML or easy to host (itch.io / GitHub Pages).  
   - AI disclosure is required for the jam.

## Recommended Next Steps for the Next Agent
1. Pull the repo and open `index.html` (or serve it with `python -m http.server` if anything fails).
2. Decide: keep improving this canvas version, or rebuild the same loop in a better framework (Godot, Phaser, etc.) using the existing assets as reference.
3. Generate or source proper sprite sheets (character frames, spirit variants, island tiles).
4. Replace the static `drawImage` calls with animated / better-composited versions.
5. Redesign 2–3 handcrafted level sections that look good and play well.
6. Polish the bonding interaction and card feedback so a 30s clip is compelling.
7. Update `GDD.md` and this file as you go. Commit often.

## Key Files
- `index.html` — entire game (logic + embedded images).
- `assets/` — original generated JPGs.
- `GDD.md` — design notes (somewhat outdated; trust the code more).
- `README.md` — short status.
- `index_v1.html` / `index_v4.html` — earlier versions.

## Constraints
- Must remain easy to submit (preferably still a single HTML or simple static site).
- Non-violent, joyful tone.
- 15+ minutes of content via multiple runs.
- AI disclosure required.

Start by making the existing assets actually look good in motion, then expand content. The core loop is already there; the gap is presentation and feel.
