// Game loop and wiring: input to the controlled striker, AI to the other
// nine players, physics, goals, the clock, and the match state exposed
// as window.__match. Staged screenshot scenes skip the live update and
// only render, then raise window.__shotReady.
import { PITCH_CY } from './config.js';
import { createMatch, resetMatch, resetPositions } from './state.js';
import { aiControl, attackGoalX, bestPassTarget } from './ai.js';
import { checkGoal, dribbleBall, kickBall, movePlayer, nearestToBall, separatePlayers, stepBall } from './physics.js';
import { createInput } from './input.js';
import { draw } from './render.js';
import { stageScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const match = createMatch();
window.__match = match;
window.__shotReady = false;

const input = createInput();
const staged = new URLSearchParams(window.location.search).has('shot');
if (staged) stageScene(match, window.location.search);

function playerKick(player, sprint) {
  const near = nearestToBall(match);
  if (near.player !== player || near.distance > 30 || player.kickCooldown > 0) return;
  const mate = bestPassTarget(match, player);
  if (mate) {
    kickBall(match, player, mate.x + mate.vx * 0.25, mate.y + mate.vy * 0.25, 450);
  } else {
    const aimY = PITCH_CY + (player.y - PITCH_CY) * 0.15;
    kickBall(match, player, attackGoalX(player.team), aimY, sprint ? 640 : 520);
  }
}

function onGoal(scorer) {
  match.score[scorer] += 1;
  match.goalScorer = scorer;
  match.goalTimer = 1.1;
  match.excitement = 1;
  // The celebration runs inside the play phase on purpose: the phase
  // stays 'play' from kickoff to full time, so the clock keeps running
  // through a goal exactly like a real match.
  match.celebrating = true;
}

function update(dt) {
  if (match.excitement > 0) match.excitement = Math.max(0, match.excitement - dt * 0.45);
  for (const p of match.players) {
    if (p.kickCooldown > 0) p.kickCooldown -= dt;
  }

  if (match.phase === 'kickoff') {
    if (input.pressed('Enter') && !match.started) {
      match.started = true;
      match.phase = 'play';
    }
    return;
  }

  if (match.phase === 'fulltime') {
    if (input.pressed('Enter')) resetMatch(match);
    return;
  }

  // Playing: the clock runs, the striker follows the keys, the rest is AI.
  // A goal celebration pauses play but not the clock; when it ends the
  // teams reset to kickoff positions and play resumes at once.
  if (match.celebrating) {
    match.goalTimer -= dt;
    match.clock = Math.max(0, match.clock - dt);
    if (match.clock <= 0) {
      match.clock = 0;
      match.celebrating = false;
      match.phase = 'fulltime';
      return;
    }
    if (match.goalTimer <= 0) {
      match.celebrating = false;
      resetPositions(match);
    }
    return;
  }

  match.clock -= dt;
  if (match.clock <= 0) {
    match.clock = 0;
    match.phase = 'fulltime';
    return;
  }

  const me = match.players[match.controlledIndex];
  const axis = input.axis();
  movePlayer(me, axis.x, axis.y, input.sprint(), dt);
  if (input.pressed('KeyJ') || input.pressed('Space')) playerKick(me, input.sprint());
  input.pressed('Enter');

  for (let i = 0; i < match.players.length; i += 1) {
    if (i === match.controlledIndex) continue;
    const p = match.players[i];
    const c = aiControl(match, p);
    movePlayer(p, c.mx, c.my, c.sprint, dt);
    if (c.kick) {
      const near = nearestToBall(match);
      if (near.player === p && near.distance < 30 && p.kickCooldown <= 0) {
        if (c.kick.kind === 'shoot') {
          const aimErr = (Math.random() * 2 - 1) * 45;
          kickBall(match, p, attackGoalX(p.team), PITCH_CY + (p.y - PITCH_CY) * 0.15 + aimErr, 540);
        } else if (c.kick.mate) {
          const m = c.kick.mate;
          kickBall(match, p, m.x + m.vx * 0.25, m.y + m.vy * 0.25, 440);
        }
      }
    }
  }

  separatePlayers(match.players);

  const owner = nearestToBall(match);
  const ballSpeed = Math.hypot(match.ball.vx, match.ball.vy);
  if (owner.player && owner.distance < 24 && owner.player.kickCooldown <= 0 && match.ball.freeTimer <= 0 && ballSpeed < 340) {
    dribbleBall(match, owner.player, dt);
  } else {
    stepBall(match, dt);
  }

  const scorer = checkGoal(match);
  if (scorer) onGoal(scorer);
}

let last = performance.now();
let shotReadySet = false;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!match.staged) update(dt);
  draw(ctx, match, now);
  if (staged && !shotReadySet) {
    shotReadySet = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
