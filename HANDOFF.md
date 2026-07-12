# Handoff — Snake game

Context for picking this up in a new chat session.

## What this is

A browser-based Snake game, no build step or dependencies — just
`index.html`, `style.css`, `script.js`. Open `index.html` in a browser
(or serve the directory) to play.

## Repo / branch

- Repo: `brightsidecreationss-glitch/gideon-dinar`
- Branch: `claude/simple-video-game-qwfc6k`
- No PR opened yet.

## Current state

Implemented and verified working (headless-browser tested: movement,
scoring, collisions, no console errors):

- Canvas-rendered snake on a 20×20 grid, keyboard (arrows/WASD), swipe,
  and on-screen touch controls
- Score + persisted best score (`localStorage`)
- Pause (Space)
- Difficulty picker (Easy/Normal/Hard) — controls base speed and how
  fast obstacles ramp up (`DIFFICULTIES` in `script.js`)
- Obstacles spawn on the board as score climbs; colliding with one ends
  the run
- Synthesized sound effects (eat/turn/game-over) via Web Audio, with a
  persisted mute toggle — no audio files
- Particle burst on eating food, screen-shake on death
- Game loop runs on `requestAnimationFrame` (grid-step timing decoupled
  from effect animation)

## Where to look

- `script.js` is a single IIFE — state at the top, then persistence,
  audio, grid helpers, draw, the step/loop functions, then input
  wiring and init at the bottom.
- `style.css` uses CSS custom properties on `:root` for the palette
  (`--accent`, `--accent-2`, `--danger`, etc.) if reskinning.

## Verification approach used

No test framework — verified by serving the directory and driving a
headless Chromium via Playwright (`/opt/pw-browsers/chromium-1194`),
checking score updates, collision-triggered game over, and
`console --errors`. Re-use that approach for further changes; there's
no CI configured.

## Ideas discussed but not built

Offered and not yet requested: leaderboard, power-ups, a second game
mode.

## Artifact

An Artifact preview was published from this session for quick
playtesting (not part of the repo, just a live copy of the same code
at that point in time).
