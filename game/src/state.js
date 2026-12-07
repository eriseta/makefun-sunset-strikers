// Match state: the single object the game loop, the AI and the renderer
// share. It is also exposed as window.__match so the outside world can
// read the phase, clock, score, shots and ball, and stage the clock.
import { MATCH_SECONDS, PITCH_CX, PITCH_CY } from './config.js';

function makePlayer(team, role, number, x, y) {
  return {
    team,
    role,
    number,
    x,
    y,
    vx: 0,
    vy: 0,
    face: team === 'home' ? 0 : Math.PI,
    stamina: 100,
    kickCooldown: 0,
    homeX: x,
    homeY: y,
  };
}

export function formationPlayers() {
  return [
    makePlayer('home', 'GK', 1, 74, PITCH_CY),
    makePlayer('home', 'DF', 4, 230, 195),
    makePlayer('home', 'DF', 5, 230, 445),
    makePlayer('home', 'FW', 9, 410, 245),
    makePlayer('home', 'FW', 11, 410, 395),
    makePlayer('away', 'GK', 1, 886, PITCH_CY),
    makePlayer('away', 'DF', 4, 730, 195),
    makePlayer('away', 'DF', 5, 730, 445),
    makePlayer('away', 'FW', 9, 550, 245),
    makePlayer('away', 'FW', 11, 550, 395),
  ];
}

export function createMatch() {
  return {
    phase: 'kickoff',
    started: false,
    clock: MATCH_SECONDS,
    score: { home: 0, away: 0 },
    shots: { home: 0, away: 0 },
    ball: { x: PITCH_CX, y: PITCH_CY, vx: 0, vy: 0, freeTimer: 0, trail: [] },
    players: formationPlayers(),
    controlledIndex: 3,
    goalTimer: 0,
    goalScorer: null,
    celebrating: false,
    excitement: 0,
    staged: false,
  };
}

export function resetPositions(match) {
  const fresh = formationPlayers();
  for (let i = 0; i < match.players.length; i += 1) {
    const p = match.players[i];
    const f = fresh[i];
    p.x = f.x;
    p.y = f.y;
    p.vx = 0;
    p.vy = 0;
    p.face = f.face;
    p.kickCooldown = 0;
    p.stamina = 100;
  }
  match.ball.x = PITCH_CX;
  match.ball.y = PITCH_CY;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.freeTimer = 0;
  match.ball.trail.length = 0;
}

export function resetMatch(match) {
  match.score.home = 0;
  match.score.away = 0;
  match.shots.home = 0;
  match.shots.away = 0;
  match.clock = MATCH_SECONDS;
  match.phase = 'kickoff';
  match.started = false;
  match.goalTimer = 0;
  match.goalScorer = null;
  match.celebrating = false;
  match.excitement = 0;
  resetPositions(match);
}
