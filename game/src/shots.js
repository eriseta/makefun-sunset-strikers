// Staged screenshot scenes (?shot=start|play|goal|end): fixed, deterministic
// match states so the four screenshots show the game at its best — kickoff,
// open play, a goal with the crowd reacting, and full time.
import { resetMatch } from './state.js';

export function stageScene(match, search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot') || 'start';
  match.staged = true;
  resetMatch(match);
  match.started = true;

  if (shot === 'start') {
    match.started = false;
    match.phase = 'kickoff';
  } else if (shot === 'play') {
    match.phase = 'play';
    match.clock = 67;
    match.score.home = 1;
    match.score.away = 1;
    match.shots.home = 4;
    match.shots.away = 3;
    const me = match.players[3];
    me.x = 520;
    me.y = 300;
    me.face = 0;
    const mate = match.players[4];
    mate.x = 470;
    mate.y = 380;
    const opp = match.players[8];
    opp.x = 600;
    opp.y = 330;
    const df = match.players[6];
    df.x = 660;
    df.y = 280;
    match.ball.x = 545;
    match.ball.y = 305;
    match.ball.vx = 120;
    match.ball.vy = 20;
  } else if (shot === 'goal') {
    match.phase = 'goal';
    match.goalTimer = 1.1;
    match.goalScorer = 'home';
    match.score.home = 2;
    match.score.away = 1;
    match.shots.home = 6;
    match.shots.away = 3;
    match.clock = 48;
    match.excitement = 1;
    match.ball.x = 930;
    match.ball.y = 315;
    match.ball.vx = 0;
    match.ball.vy = 0;
    const me = match.players[3];
    me.x = 830;
    me.y = 300;
    me.face = 0;
    const mate = match.players[4];
    mate.x = 800;
    mate.y = 360;
    const gk = match.players[5];
    gk.x = 880;
    gk.y = 350;
  } else if (shot === 'end') {
    match.phase = 'fulltime';
    match.clock = 0;
    match.score.home = 3;
    match.score.away = 2;
    match.shots.home = 9;
    match.shots.away = 7;
    match.ball.x = 620;
    match.ball.y = 360;
    const me = match.players[3];
    me.x = 590;
    me.y = 340;
  }
}
