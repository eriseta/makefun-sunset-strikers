# Sunset Strikers — 5v5 Arcade Soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/eriseta/makefun-sunset-strikers/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/eriseta/makefun-sunset-strikers/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete 5v5 arcade soccer game that runs offline in a desktop browser
from its own static files. Built for the make.fun bounty
[best-soccer-game-20261207-1600](https://make.fun/bounty/best-soccer-game-20261207-1600).

## The game

Sunset Strikers (orange) host Rivertown Rovers (blue) in a two-minute
match under the floodlights. A marked pitch, two goals with nets, a
scoreboard with a live clock, a crowd that jumps when the ball crosses
the line, and a match that ends at full time.

You control the number 9 striker (gold ring). Your team-mates and the
opposition are driven by AI: goalkeepers guard their line and rush out
on danger, defenders press the ball carrier, and whoever wins the ball
dribbles up the pitch, passes to a better-placed team-mate, or shoots
when the goal is in range. Sprinting drains stamina — spend it on the
run that matters, not on chasing every ball.

## Controls

- **Arrow keys / WASD** — move
- **Shift** — sprint (drains stamina, refills when you ease off)
- **J or Space** — kick: a pass to a team-mate ahead of you, or a shot
  at goal when nobody is on. Hold Shift while kicking for a harder shot.
- **Enter** — kick off from the title screen, restart after full time

## Run it

```sh
node serve.ts --port 8080
```

Then open the address it prints and play. No network requests: every
file the game loads sits under `game/`.

## Layout

- `main.ts` — entry program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the kit's library.
- `serve.ts` — tiny static server for local play and screenshots.
- `shots.json` — the four staged screenshot scenes.
- `game/index.html` — the page.
- `game/src/config.js` — pitch, teams and constants.
- `game/src/state.js` — match state and formations.
- `game/src/physics.js` — movement, dribbling, kicks, bounces, goals.
- `game/src/ai.js` — goalkeeper, pressing, support, dribble/pass/shoot.
- `game/src/input.js` — keyboard state.
- `game/src/render.js` — stadium, pitch, players, ball, crowd, HUD.
- `game/src/shots.js` — staged screenshot scenes.
- `game/src/main.js` — game loop and wiring.
