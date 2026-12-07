// The match itself: phases (title, kickoff, play, goal celebration, goal
// kick, full time), the countdown clock, the score, and the crowd's mood.
// stepMatch advances the whole game one fixed step; everything the renderer
// needs hangs off the state object built here.

import { MATCH, PITCH } from './config.js';
import { createBall, placeBall, stepBall, strikeBall } from './ball.js';
import { createPlayers, formationSpot, stepPlayers } from './players.js';
import { makeRandom } from './random.js';
import { noControls } from './input.js';

const CENTRE_X = (PITCH.left + PITCH.right) / 2;
const CENTRE_Y = (PITCH.top + PITCH.bottom) / 2;

export const PHASE = {
  TITLE: 'title',
  KICKOFF: 'kickoff',
  PLAY: 'play',
  GOAL: 'goal',
  GOALKICK: 'goalkick',
  FULLTIME: 'fulltime',
};

export function createMatch(seed) {
  const next = makeRandom(seed);
  const state = {
    next,
    time: 0,
    phase: PHASE.TITLE,
    phaseTime: 0,
    clock: MATCH.lengthSeconds,
    score: [0, 0],
    shots: [0, 0],
    ball: createBall(),
    players: createPlayers(next),
    kickoffTeam: 0,
    lastScorer: -1,
    message: '',
    events: [],
    confetti: [],
    crowdExcitement: 0.15,
    lastKick: null,
  };
  return state;
}

/** Everyone back to formation, the ball on the centre spot, `team` to play it. */
export function resetForKickoff(state, team) {
  state.kickoffTeam = team;
  for (const player of state.players) {
    const spot = formationSpot(player.team, player.index, CENTRE_X);
    player.x = spot.x;
    player.y = spot.y;
    player.vx = 0;
    player.vy = 0;
    player.stumble = 0;
    player.stamina = Math.min(100, player.stamina + 30);
  }
  placeBall(state.ball, CENTRE_X, CENTRE_Y);
  // The kickoff side's forward starts on the ball.
  const taker = state.players.find((p) => p.team === team && p.index === 4);
  if (taker !== undefined) {
    taker.x = CENTRE_X - (team === 0 ? 18 : -18);
    taker.y = CENTRE_Y;
    state.ball.owner = taker;
  }
  state.phase = PHASE.KICKOFF;
  state.phaseTime = MATCH.kickoffSeconds;
}

export function startMatch(state) {
  state.score = [0, 0];
  state.shots = [0, 0];
  state.clock = MATCH.lengthSeconds;
  state.confetti = [];
  resetForKickoff(state, 0);
  state.events.push({ sound: 'whistle', times: 1 });
}

function burstConfetti(state, atGoalTeam) {
  const colours = ['#ffd23d', '#ff8b3d', '#2ec4b6', '#f5f2e8', '#ff5d73'];
  const x = atGoalTeam === 0 ? PITCH.right : PITCH.left;
  for (let i = 0; i < 130; i += 1) {
    state.confetti.push({
      x: x + (state.next() - 0.5) * 60,
      y: CENTRE_Y + (state.next() - 0.5) * PITCH.goalMouth,
      vx: (state.next() - 0.5) * 320 - (atGoalTeam === 0 ? 60 : -60),
      vy: -state.next() * 300 - 40,
      colour: colours[Math.floor(state.next() * colours.length)],
      life: 1.6 + state.next() * 1.4,
      spin: state.next() * 6.28,
    });
  }
}

function stepConfetti(state, dt) {
  for (const bit of state.confetti) {
    bit.life -= dt;
    bit.vy += 300 * dt;
    bit.x += bit.vx * dt;
    bit.y += bit.vy * dt;
    bit.spin += dt * 6;
  }
  state.confetti = state.confetti.filter((bit) => bit.life > 0 && bit.y < PITCH.bottom + 30);
}

function onGoal(state, scoringTeam) {
  state.score[scoringTeam] += 1;
  state.lastScorer = scoringTeam;
  state.phase = PHASE.GOAL;
  state.phaseTime = MATCH.celebrationSeconds;
  state.crowdExcitement = 1;
  state.events.push({ sound: 'cheer' });
  state.events.push({ sound: 'whistle', times: 1 });
  burstConfetti(state, scoringTeam);
  state.ball.owner = null;
}

function onGoalKick(state, defendingTeam) {
  state.phase = PHASE.GOALKICK;
  state.phaseTime = MATCH.goalKickSeconds;
  const keeper = state.players.find((p) => p.team === defendingTeam && p.keeper);
  if (keeper !== undefined) {
    placeBall(state.ball, keeper.x + (defendingTeam === 0 ? 26 : -26), keeper.y);
    state.ball.owner = keeper;
  }
  state.message = 'GOAL KICK';
}

/**
 * Advance the match one step. Human controls matter only in play; the start
 * button opens the match from the title and restarts it at full time.
 */
export function stepMatch(state, dt, humanControls = noControls()) {
  state.time += dt;
  state.events = [];
  state.crowdExcitement = Math.max(0.15, state.crowdExcitement - dt * 0.12);
  stepConfetti(state, dt);

  switch (state.phase) {
    case PHASE.TITLE: {
      if (humanControls.start) startMatch(state);
      return;
    }
    case PHASE.KICKOFF: {
      state.phaseTime -= dt;
      stepPlayers(state, dt, noControls());
      if (state.phaseTime <= 0) {
        state.phase = PHASE.PLAY;
        // The taker knocks it to his midfielder as the whistle goes.
        const taker = state.ball.owner;
        if (taker !== null && taker !== undefined) {
          const mate = state.players.find((p) => p.team === taker.team && p.index === 3);
          if (mate !== undefined) strikeBall(state.ball, mate.x, mate.y, 380, 0.02);
        }
      }
      return;
    }
    case PHASE.PLAY: {
      state.clock = Math.max(0, state.clock - dt);
      stepPlayers(state, dt, humanControls);
      const event = stepBall(state.ball, dt);
      if (event !== null) {
        if (event.type === 'goal') onGoal(state, event.team);
        else onGoalKick(state, event.team);
      }
      if (state.clock <= 0 && state.phase === PHASE.PLAY) {
        state.phase = PHASE.FULLTIME;
        state.events.push({ sound: 'whistle', times: 3 });
        state.crowdExcitement = 0.7;
      }
      return;
    }
    case PHASE.GOAL: {
      state.phaseTime -= dt;
      // Players drift and celebrate; the ball rests in the net.
      stepPlayers(state, dt, noControls());
      if (state.phaseTime <= 0) {
        if (state.clock <= 0) {
          state.phase = PHASE.FULLTIME;
          state.events.push({ sound: 'whistle', times: 3 });
        } else {
          resetForKickoff(state, state.lastScorer === 0 ? 1 : 0);
        }
      }
      return;
    }
    case PHASE.GOALKICK: {
      state.phaseTime -= dt;
      stepPlayers(state, dt, noControls());
      if (state.phaseTime <= 0) {
        state.phase = PHASE.PLAY;
        state.message = '';
        // The keeper launches it toward his furthest team-mate.
        const keeper = state.ball.owner;
        if (keeper !== null && keeper !== undefined && keeper.keeper) {
          const mate = state.players.find((p) => p.team === keeper.team && p.index === 4);
          if (mate !== undefined) strikeBall(state.ball, mate.x, mate.y + (state.next() - 0.5) * 80, 620, 0.4);
        }
      }
      return;
    }
    case PHASE.FULLTIME: {
      if (humanControls.start) startMatch(state);
      return;
    }
    default:
      return;
  }
}

/** The result line for the full-time screen. */
export function resultText(state) {
  const [sun, har] = state.score;
  if (sun > har) return 'SUNSET STRIKERS WIN';
  if (har > sun) return 'HARBOR ROVERS WIN';
  return 'HONOURS EVEN — A DRAW';
}
