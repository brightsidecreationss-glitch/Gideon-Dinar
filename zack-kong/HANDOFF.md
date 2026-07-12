# Handoff — Zack Kong

Context for picking this up in a new chat session.

## What this is

A browser-based Donkey-Kong-style climbing game, no build step or
dependencies — just `index.html`, `style.css`, `script.js` in this
folder. Open `zack-kong/index.html` in a browser (or serve the
directory) to play.

A goofy, affectionate tribute game: Zack (a friend, drawn as a cartoon,
olive-drab shirt, sunglasses, dog tag, overflowing backpack) stands at
the top of a 5-floor structure, comically dropping everyday stuff
(coffee, falafel, paperwork, alarm clocks, phone notifications — drawn
as emoji) that rolls/falls down the floors. The player climbs zigzag
ladders to reach him, dodging hazards by jumping (Space) or timing
ladder climbs. No weapons, no real-world conflict framing, no depiction
of any real-world group as an adversary — the "obstacles" are just
relatable daily-life chaos.

## Current state

Implemented and verified working (headless-browser tested: walking,
ladder climbing floor-to-floor, hazard spawn/collision/scoring, hop/
jump, reaching the top triggers a win toast + score bonus + next lap
with slightly faster/more frequent hazards, no console errors):

- Canvas-rendered 5-floor level with zigzag ladders (`FLOORS` array in
  `script.js`)
- Walk (arrows/WASD), climb (up/down near a ladder), hop (Space) to
  dodge a hazard, pause (P)
- Hazards spawn near Zack and roll along floors, with a chance to drop
  through the ladder gap to the floor below each time they pass it
- 3 lives, brief invincibility + respawn at the bottom floor on a hit
- Score: +5 per hazard that rolls off without hitting you, +150 for
  reaching Zack; reaching the top loops you back to the bottom for
  another (slightly harder) round rather than ending the game
- Best score persisted (`localStorage`), mute toggle persisted
- Synthesized sound effects (hop/hit/climb/win/game-over) via Web
  Audio — no audio files
- Particle burst + screen-shake on hits, toast banner on reaching Zack

## Where to look

- `script.js` is a single IIFE — layout constants at the top
  (`FLOORS`, hazard icons), then persistence/audio helpers, then
  player/hazard update logic, then draw functions, then input wiring.
- Zack and the player are drawn with canvas vector shapes (no image
  assets); hazards are rendered as emoji via `fillText`.

## Verification approach used

No test framework — verified by serving the directory and driving a
headless Chromium via Playwright (`/opt/pw-browsers/chromium-1194`),
scripting keyboard input to walk/climb the full zigzag path to the top
floor and confirming score/toast/state, plus checking `console`
for errors.

## Ideas discussed but not built

More hazard variety, a proper start-of-round countdown, an actual
sprite for Zack instead of vector shapes, a second/harder layout.
