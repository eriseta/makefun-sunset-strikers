// The ten players: two goalkeepers and four outfielders a side. The human
// steers whichever Sunset outfielder is nearest the ball; every other
// player is driven here: keepers guard their line and clear danger, the
// ball's owner dribbles, shoots or passes, team-mates make supporting runs,
// and the side without the ball presses with its nearest man while the rest
// hold a formation that shifts with the ball. Tackles, pickups and kicks
// (passes that travel, shots that rise) are resolved here too.

import { BALL, FORMATION, PITCH, PLAYER, TEAMS } from './config.js';
import { strikeBall } from './ball.js';
import { noControls } from './input.js';

const CENTRE_X = (PITCH.left + PITCH.right) / 2;
const CENTRE_Y = (PITCH.top + PITCH.bottom) / 2;

export function createPlayers(next) {
  const players = [];
  for (let team = 0; team < 2; team += 1) {
    for (let i = 0; i < FORMATION.length; i += 1) {
      const spot = formationSpot(team, i, CENTRE_X);
      players.push({
        team,
        index: i,
        keeper: i === 0,
        x: spot.x,
        y: spot.y,
        vx: 0,
        vy: 0,
        face: { x: TEAMS[team].attacks, y: 0 },
        stamina: PLAYER.staminaMax,
        tackleCooldown: 0,
        decideCooldown: 0.2 + next() * 0.3,
        stumble: 0,
        isHuman: false,
      });
    }
  }
  return players;
}

/** Where formation man i of `team` stands when the ball is at ballX: the shape slides toward the ball. */
export function formationSpot(team, i, ballX) {
  const f = FORMATION[i];
  const shift = (ballX - CENTRE_X) * 0.22;
  const fromOwnGoal = team === 0 ? f.x : 1 - f.x;
  return {
    x: PITCH.left + fromOwnGoal * (PITCH.right - PITCH.left) + (team === 0 ? shift : shift),
    y: PITCH.top + f.y * (PITCH.bottom - PITCH.top),
  };
}

function goalTarget(team) {
  // The goal `team` attacks: Strikers (0) shoot right, Rovers (1) shoot left.
  return { x: TEAMS[team].attacks > 0 ? PITCH.right + PITCH.goalWidth : PITCH.left - PITCH.goalWidth, y: CENTRE_Y };
}

function ownGoal(team) {
  return { x: TEAMS[team].attacks > 0 ? PITCH.left : PITCH.right, y: CENTRE_Y };
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function nearestOf(players, point, filter) {
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    if (!filter(p)) continue;
    const d = dist(p, point);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

/** The outfielder of `team` nearest the ball: the pressing man, and the one the human steers. */
export function nearestOutfielder(players, team, ball) {
  return nearestOf(players, ball, (p) => p.team === team && !p.keeper);
}

/** How open a player is: the distance from him to the nearest opponent. */
function openness(players, player) {
  const foe = nearestOf(players, player, (p) => p.team !== player.team);
  return foe === null ? 999 : dist(foe, player);
}

/** The team-mate a pass should find: the most open one ahead of the ball, else the most open at all. */
export function bestPassTarget(state, passer) {
  const dir = TEAMS[passer.team].attacks;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of state.players) {
    if (mate === passer || mate.team !== passer.team || mate.keeper) continue;
    const forward = (mate.x - passer.x) * dir;
    const score = openness(state.players, mate) + Math.max(0, forward) * 0.6 - dist(mate, passer) * 0.15;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

function kickToward(state, player, tx, ty, speed, lift, eventName) {
  const ball = state.ball;
  strikeBall(ball, tx, ty, speed, lift);
  state.events.push({ sound: 'kick', power: Math.min(1, speed / PLAYER.shootSpeed) });
  state.lastKick = { team: player.team, kind: eventName };
  if (eventName === 'shot') state.shots[player.team] += 1;
}

/** An AI owner's brain, refreshed a few times a second: shoot in range, pass under pressure, else dribble. */
function decideAiOwner(state, player, dt) {
  player.decideCooldown -= dt;
  const ball = state.ball;
  const goal = goalTarget(player.team);
  const dGoal = dist(player, goal);
  const pressure = openness(state.players, player);
  if (player.keeper) {
    const mate = bestPassTarget(state, player);
    if (mate !== null && player.decideCooldown <= 0) {
      kickToward(state, player, mate.x, mate.y, PLAYER.passSpeed * 1.05, 0.25, 'clearance');
      player.decideCooldown = 0.6;
    }
    return { x: 0, y: 0 };
  }
  if (dGoal < 300 && player.decideCooldown <= 0) {
    const aimY = CENTRE_Y + (state.next() - 0.5) * PITCH.goalMouth * 0.72;
    kickToward(state, player, goal.x, aimY, PLAYER.shootSpeed, 0.35 + state.next() * 0.3, 'shot');
    player.decideCooldown = 0.5;
    return { x: 0, y: 0 };
  }
  if (pressure < 62 && player.decideCooldown <= 0) {
    const mate = bestPassTarget(state, player);
    if (mate !== null && state.next() < 0.8) {
      kickToward(state, player, mate.x + mate.vx * 0.25, mate.y + mate.vy * 0.25, PLAYER.passSpeed, 0.05, 'pass');
      player.decideCooldown = 0.45;
      return { x: 0, y: 0 };
    }
  }
  // Dribble: run at the goal, veering away from the nearest opponent.
  const foe = nearestOf(state.players, player, (p) => p.team !== player.team && !p.keeper);
  let dx = goal.x - player.x;
  let dy = goal.y - player.y + Math.sin(state.time * 1.7 + player.index * 2.1) * 60;
  if (foe !== null && dist(foe, player) < 90) {
    dy += (player.y - foe.y) * 1.4;
    dx += (player.x - foe.x) * 0.4;
  }
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len };
}

/** Where a non-owner should run to this step. */
function desiredMove(state, player, humanControls) {
  const ball = state.ball;
  const owner = ball.owner;
  if (player.keeper) {
    const goal = ownGoal(player.team);
    const lineX = goal.x + (player.team === 0 ? 20 : -20);
    const reach = PITCH.goalMouth / 2 + 26;
    const y = Math.max(CENTRE_Y - reach, Math.min(CENTRE_Y + reach, ball.y));
    // A keeper whose box holds a loose ball rushes it; otherwise he guards.
    if (owner === null && Math.abs(ball.x - goal.x) < 130 && Math.abs(ball.y - CENTRE_Y) < 190) {
      return { x: ball.x - player.x, y: ball.y - player.y, rush: true };
    }
    return { x: lineX - player.x, y: y - player.y, rush: false };
  }
  if (player.isHuman) {
    return { x: humanControls.move.x, y: humanControls.move.y, rush: humanControls.sprint };
  }
  if (owner === player) return { x: 0, y: 0, rush: false }; // handled by decideAiOwner
  if (owner !== null && owner.team === player.team) {
    // Support: hold the formation spot, pushed up toward the attack.
    const spot = formationSpot(player.team, player.index, ball.x);
    return { x: spot.x - player.x, y: spot.y - player.y, rush: false };
  }
  if (owner !== null && owner.team !== player.team) {
    const presser = nearestOutfielder(state.players, player.team, ball);
    if (presser === player) return { x: owner.x - player.x, y: owner.y - player.y, rush: true };
    const spot = formationSpot(player.team, player.index, ball.x);
    return { x: spot.x - player.x, y: spot.y - player.y, rush: false };
  }
  // Loose ball: the nearest two men on each side chase it, the rest hold shape.
  const chaser = nearestOutfielder(state.players, player.team, ball);
  if (chaser === player) return { x: ball.x - player.x, y: ball.y - player.y, rush: true };
  const spot = formationSpot(player.team, player.index, ball.x);
  return { x: spot.x - player.x, y: spot.y - player.y, rush: false };
}

function movePlayer(state, player, move, dt) {
  const sprinting = move.rush === true && player.stamina > 1;
  const top = sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  if (move.x === 0 && move.y === 0) {
    player.vx *= Math.max(0, 1 - 10 * dt);
    player.vy *= Math.max(0, 1 - 10 * dt);
  } else {
    const len = Math.hypot(move.x, move.y) || 1;
    const tired = PLAYER.staminaFloor + (1 - PLAYER.staminaFloor) * (player.stamina / PLAYER.staminaMax);
    const speed = sprinting ? top * tired : top;
    player.vx += ((move.x / len) * speed - player.vx) * Math.min(1, PLAYER.accel * dt / top);
    player.vy += ((move.y / len) * speed - player.vy) * Math.min(1, PLAYER.accel * dt / top);
    player.face = { x: move.x / len, y: move.y / len };
  }
  if (sprinting && (move.x !== 0 || move.y !== 0)) {
    player.stamina = Math.max(0, player.stamina - PLAYER.staminaDrain * dt);
  } else {
    player.stamina = Math.min(PLAYER.staminaMax, player.stamina + PLAYER.staminaRegen * dt);
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.x = Math.max(PITCH.left - 6, Math.min(PITCH.right + 6, player.x));
  player.y = Math.max(PITCH.top + 6, Math.min(PITCH.bottom - 6, player.y));
}

/** Tackles and pickups: a free ball is won by touching it; an owned ball can be stolen in range. */
function resolvePossession(state, dt) {
  const ball = state.ball;
  for (const player of state.players) {
    player.tackleCooldown = Math.max(0, player.tackleCooldown - dt);
    player.stumble = Math.max(0, player.stumble - dt);
  }
  if (ball.owner === null) {
    if (ball.kickCooldown > 0) return;
    const speed = Math.hypot(ball.vx, ball.vy);
    // A keeper inside his reach parries even a struck shot: he knocks it
    // away toward the nearest touchline rather than gathering it.
    for (const keeper of state.players) {
      if (!keeper.keeper || keeper.stumble > 0) continue;
      if (dist(keeper, ball) <= PLAYER.keeperReach && speed >= 200 && ball.z < 60) {
        const away = ball.y < CENTRE_Y ? -1 : 1;
        strikeBall(ball, keeper.x + (keeper.team === 0 ? 260 : -260), ball.y + away * 190, speed * 0.55, 0.3);
        state.events.push({ sound: 'bounce' });
        state.lastKick = { team: keeper.team, kind: 'save' };
        return;
      }
    }
    for (const player of state.players) {
      if (player.stumble > 0) continue;
      if (dist(player, ball) <= BALL.pickupRange + PLAYER.radius * 0.4 && speed < 430) {
        ball.owner = player;
        ball.vx = 0;
        ball.vy = 0;
        return;
      }
    }
    return;
  }
  const owner = ball.owner;
  for (const foe of state.players) {
    if (foe.team === owner.team || foe.stumble > 0 || foe.tackleCooldown > 0) continue;
    if (dist(foe, owner) <= PLAYER.tackleRange) {
      foe.tackleCooldown = PLAYER.tackleCooldown;
      if (state.next() < 0.42) {
        ball.owner = foe;
        owner.stumble = 0.45;
        state.events.push({ sound: 'bounce' });
        return;
      }
    }
  }
}

/** The human's pass and shoot buttons, and the carried ball keeping up with its owner. */
function resolveHumanKicks(state, humanControls) {
  const ball = state.ball;
  const owner = ball.owner;
  if (owner === null) return;
  if (owner.isHuman) {
    if (humanControls.shoot) {
      const goal = goalTarget(owner.team);
      const aim = humanControls.aim;
      const tx = aim === null ? goal.x : aim.x;
      const ty = aim === null ? CENTRE_Y + (state.next() - 0.5) * 60 : aim.y;
      const lift = dist(owner, goal) > 200 ? 0.45 : 0.2;
      kickToward(state, owner, tx, ty, PLAYER.shootSpeed, lift, 'shot');
      return;
    }
    if (humanControls.pass) {
      if (humanControls.aim !== null) {
        kickToward(state, owner, humanControls.aim.x, humanControls.aim.y, PLAYER.passSpeed, 0.05, 'pass');
      } else {
        const mate = bestPassTarget(state, owner);
        if (mate !== null) kickToward(state, owner, mate.x + mate.vx * 0.2, mate.y + mate.vy * 0.2, PLAYER.passSpeed, 0.05, 'pass');
      }
      return;
    }
  }
  // Carried ball: a step ahead of its owner, in his facing direction.
  ball.x = owner.x + owner.face.x * (PLAYER.radius + BALL.radius - 2);
  ball.y = owner.y + owner.face.y * (PLAYER.radius + BALL.radius - 2);
  ball.z = 0;
  ball.vz = 0;
}

/**
 * Advance every player one step. `humanControls` steers the human's current
 * player (team 0's nearest outfielder) and carries his pass/shoot buttons.
 */
export function stepPlayers(state, dt, humanControls = noControls()) {
  const human = nearestOutfielder(state.players, 0, state.ball);
  for (const p of state.players) p.isHuman = p === human;

  for (const player of state.players) {
    if (player.stumble > 0) {
      movePlayer(state, player, { x: 0, y: 0, rush: false }, dt);
      continue;
    }
    if (state.ball.owner === player && !player.isHuman) {
      const move = decideAiOwner(state, player, dt);
      movePlayer(state, player, { x: move.x, y: move.y, rush: true }, dt);
    } else if (state.ball.owner === player && player.isHuman) {
      movePlayer(state, player, { x: humanControls.move.x, y: humanControls.move.y, rush: humanControls.sprint }, dt);
    } else {
      const move = desiredMove(state, player, humanControls);
      movePlayer(state, player, move, dt);
    }
  }
  resolveHumanKicks(state, humanControls);
  resolvePossession(state, dt);
}
