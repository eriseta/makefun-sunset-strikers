# Sunset Strikers

An original five-a-side arcade soccer game for the make.fun bounty
**"Make the best soccer game"** (`best-soccer-game-20261207-1600`).
Sunset Strikers (orange) play Harbor Rovers (teal) under the evening lights:
a two-minute match on a marked pitch with two goals, a scoreboard and a
countdown clock, and a full-time whistle that ends it.

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/eriseta/makefun-sunset-strikers/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/eriseta/makefun-sunset-strikers/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Built for the [make.fun bounty "Make the best soccer game" ($100)](https://make.fun/bounty/best-soccer-game-20261207-1600).

## Play it

Serve the static game and open it in a desktop browser — it plays fully
offline, every file it loads lives under `game/`:

```
node serve.ts            # http://localhost:8080
```

- **Move:** WASD or arrow keys — you steer whichever Striker is nearest the ball (gold ring)
- **Sprint:** SHIFT, while the stamina bar under your player lasts
- **Pass:** K, SPACE, or left-click — to the most open team-mate, or toward the mouse
- **Shoot:** J or right-click — aim with the mouse; shots rise and can beat the keeper
- **Start / restart:** ENTER or click

Passing, pressing, tackles, keeper saves and parries, goal kicks, kickoffs,
a celebrating crowd and confetti on every goal are all in. The clock turns
red and the scoreboard reads FINAL SECONDS in the last ten seconds of play,
and the goal-kick banner names the side taking the kick. Sound is
synthesised live with WebAudio (kick thumps, whistles, a crowd roar) — there
are no audio files.

## Layout

- `main.ts` — the hand-in program (Node 22, standard library only): copies
  `game/` and `screenshots/` to the output directory and writes
  `dossier.json` with the vendored library. `MAKEFUN_OUTPUT_DIR=out node main.ts`
- `vendor/makefun-game.ts` — the kit's library, copied unchanged
- `game/index.html` — the page; `game/src/` holds the game, one job per file:
  - `config.js` — pitch, match length, tuning, kits and colours
  - `random.js` — the seeded random source behind the crowd and the AI
  - `audio.js` — the WebAudio sound box
  - `input.js` — keyboard and mouse controls
  - `ball.js` — ball physics, height, goal-line rules
  - `players.js` — the ten players: human control, team-mate runs, pressing, tackles, keeper
  - `match.js` — phases, clock, score, celebrations
  - `render.js` — stands, pitch, players, scoreboard and banners
  - `shots.js` — the deterministic `?shot=start|play|goal|end` screenshot scenes
  - `main.js` — boot and the fixed-step frame loop
- `screenshots/` — four real renders of the game (title, open play, a goal, full time)
- `shots.json` — the scene and seed behind each screenshot
- `serve.ts` — the local static server above
- `LICENSE` — MIT

## Screenshots

Each screenshot is the game's own `?shot=` scene at seed 1, rendered in
Chromium at 1280×720 and saved as JPEG: the title over the lined-up teams, a
moment of open play, the goal celebration with the crowd up, and the
full-time result.
