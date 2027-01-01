# Aether Bonds — Game Design (v2)

**Jam:** Asmongold AI Game Jam 2027 · **Format:** single HTML5 canvas file · **Tone:** joyful, non-violent.

## Pitch
Climb a tower of floating aether islands. Crystal spirits float along the way; attune with them through a three-to-six note rhythm and they give you a movement card. Cards are how you reach higher, faster, and find the optional routes.

## Core loop (30 seconds)
1. Platform upward (coyote time, jump buffer, variable jump, apex hang, squash and stretch).
2. Reach a spirit → press E → **Attunement**: rings close on the beat; press as they meet the circle.
3. Bond → flash, petals, the spirit spirals into you, the card flies into your hand.
4. Use the card (1–5) → big burst of movement → ascend.
5. Lanterns are checkpoints; falling drifts you back to the last one. The beacon ends the run.

The first 5 seconds of run 1 are built for a trailer: the Updraft spirit waits on the start island, so move → bond → card → soar happens immediately.

## Attunement
- 100 BPM, 36 frames per beat. Two count-in ticks, then the spirit's pattern (e.g. Zephyr 0-1-2, Rosalie 0-½-1-1½-2½).
- Windows: perfect ±5 frames (83 ms), good ±11 (183 ms), stray presses within ±20 count as slips; presses far from a ring are ignored.
- ≤1 slip → bond. 0 slips + all perfect → Radiant (card has 2 uses). More slips → "Listen again…" and the pattern repeats with a 30% wider window (up to 1.9×).

## Spirits and cards
| Spirit | Card | Effect |
|---|---|---|
| Zephyr | Updraft | Launch ~290 px up |
| Sprig | Twin Leap | Air jump once per airtime for 10 s |
| Mistral | Glide | Hold jump while falling to drift (8 s) |
| Lumen | Crystal Step | Spawns a temporary crystal platform (9 s) |
| Ember | Dash | Horizontal rush; hold Up to rush diagonally |
| Rosalie | Bloom | Next 3 landings bounce you up |
| Nimbus | Hover | Float upward for 2.5 s |
| Solenne | Nova | Huge burst (~590 px) and pulls in every nearby mote |

Hand holds 5 cards. Motes fill a Resonance ring (15) that grants a card from a spirit you've befriended before.

## Levels
18 handcrafted chunks in tiers 1–5 (static islands, clouds, crumbling stones, spring flowers, drifting isles, wind columns), plus sanctuary (spirit + lantern) and summit chunks. A run stacks chunks by tier and mirrors them at random; every chunk starts and ends over the centre band so any chunk can follow any other. Optional side islands hold extra spirits and motes.

Every chunk is verified climbable without cards by simulating real jumps with the game's physics (tests/reach.js), and an autopilot climbs runs 1–2 to the beacon in the test suite.

## Runs
1. Lilac Shallows (tiers 1–2) · 2. Rosewind Reach (springs, crumbles) · 3. Cloudsong Drift (drifting isles, wind) · 4. Duskglass Spires · 5. The Aether Crown (Solenne, the Nova spirit, waits at the last sanctuary) · then endless Free Ascent.

The sky darkens toward starlight and aurora as you climb within a run and across runs.

## Presentation
- Character: cut-out rig made from the concept art (body, two legs, staff arm) animated procedurally for idle, run, rise, fall, dash, hover and attune poses.
- Spirits: 8 colour variants of the concept spirit with glow, bob, breathing and orbiting shards.
- Islands: three-slice scaled island art (three tints), semi-solid clouds, cracked crumbling stones, rune-lit drifting isles.
- Sky: painted backdrop + altitude grading, stars, aurora, two parallax island layers, cloud layers, foreground wisps, vignette.
- Juice: particles (glow, petals, stars, streaks, dust), rings, floating text, screen shake, hitstop, flashes, camera zoom during attunement.
- Audio: generative Web Audio score (Dmaj9–Bm9–Gmaj9–A6sus pad, bass, arpeggio, delay, reverb) and synthesized effects; attunement notes climb a pentatonic scale.
