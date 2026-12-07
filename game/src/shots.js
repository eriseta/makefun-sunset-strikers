// The screenshot scenes behind ?shot=start|play|goal|end. Each one runs the
// real match forward from a fresh, seeded game, steered by the autopilot
// below (it plays the human's side the way a hurried player would: run at
// the ball, dribble at the goal, shoot when close), so every frame is a
// genuine moment of the game and the same seed always deals the same frame.

import { PITCH, STEP } from './config.js';
import { PHASE, startMatch } from './match.js';
import { nearestOutfielder } from './players.js';
import { noControls } from './input.js';

const CENTRE_Y = (PITCH.top + PITCH.bottom) / 2;

/** Controls for the human's player, decided from the match state alone. */
export function autopilotControls(state) {
  const controls = noControls();
  const me = nearestOutfielder(state.players, 0, state.ball);
  if (me === null || state.phase !== PHASE.PLAY) return controls;
  const ball = state.ball;
  if (ball.owner === me) {
    const dx = PITCH.right - me.x;
    const dy = CENTRE_Y - me.y;
    const len = Math.hypot(dx, dy) || 1;
    controls.move = { x: dx / len, y: dy / len };
    controls.sprint = me.stamina > 25;
    if (me.x > PITCH.right - 320) controls.shoot = true;
    else if (me.x > PITCH.right - 430 && state.next() < 0.02) controls.shoot = true;
    else if (state.next() < 0.01) controls.pass = true;
    return controls;
  }
  // Chase the ball when it is loose or ours to win; otherwise hold a run toward it.
  controls.move = { x: Math.sign(ball.x - me.x), y: Math.sign(ball.y - me.y) };
  const d = Math.hypot(ball.x - me.x, ball.y - me.y);
  if (d > 1) {
    controls.move = { x: (ball.x - me.x) / d, y: (ball.y - me.y) / d };
  }
  controls.sprint = d > 120 && me.stamina > 20;
  return controls;
}

function simSeconds(state, seconds, withAutopilot) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    state.step(STEP, withAutopilot ? autopilotControls(state) : noControls());
  }
}

/**
 * Set `state` (a fresh match whose step function is attached) to the named
 * scene and return the phase it settled in.
 */
export function stageShot(name, state) {
  if (name === 'play') {
    startMatch(state);
    simSeconds(state, 34, true);
    // Settle in open play: step until the phase is play and the ball is moving.
    for (let i = 0; i < 60 * 20 && state.phase !== PHASE.PLAY; i += 1) {
      state.step(STEP, autopilotControls(state));
    }
    simSeconds(state, 1.2, true);
    return state.phase;
  }
  if (name === 'goal') {
    startMatch(state);
    // Play until the first goal is scored, then freeze inside the party.
    for (let i = 0; i < 60 * 300 && state.phase !== PHASE.GOAL; i += 1) {
      state.step(STEP, autopilotControls(state));
      if (state.phase === PHASE.FULLTIME) break;
    }
    simSeconds(state, 0.9, false);
    return state.phase;
  }
  if (name === 'end') {
    startMatch(state);
    state.clock = 55; // a short evening: the same rules, a nearer whistle
    for (let i = 0; i < 60 * 300 && state.phase !== PHASE.FULLTIME; i += 1) {
      state.step(STEP, autopilotControls(state));
    }
    return state.phase;
  }
  // start: the title over a fresh pitch, both teams in formation.
  return state.phase;
}
