// The ball: position, velocity, a little height (z) on struck shots so a
// rising shot can be drawn and can sail over a keeper's reach, and the
// goal-line rules. While a player owns it, the ball is carried (players.js
// moves it); while free, stepBall rolls it, bounces it off the top and
// bottom touchlines, and reports goals and goal kicks.

import { BALL, PITCH } from './config.js';

export const BALL_FREE = null;

export function createBall() {
  return {
    x: (PITCH.left + PITCH.right) / 2,
    y: (PITCH.top + PITCH.bottom) / 2,
    vx: 0,
    vy: 0,
    z: 0,
    vz: 0,
    owner: BALL_FREE, // a player object while dribbled, null while free
    kickCooldown: 0, // seconds before anyone may pick it up again
    spin: 0, // visual rotation, radians
  };
}

export function placeBall(ball, x, y) {
  ball.x = x;
  ball.y = y;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.owner = BALL_FREE;
  ball.kickCooldown = 0;
}

/** Strike the ball toward (tx, ty) at `speed`, lifting it by `lift` (0..1 of a full lob). */
export function strikeBall(ball, tx, ty, speed, lift) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.vz = lift * 340;
  ball.owner = BALL_FREE;
  ball.kickCooldown = BALL.kickCooldown;
}

/**
 * Roll a free ball for dt seconds. Returns an event object when the ball
 * crosses a goal line: { type: 'goal', team } naming the team that scored,
 * or { type: 'goalkick', team } naming the team whose keeper restarts play;
 * otherwise null.
 */
export function stepBall(ball, dt) {
  if (ball.owner !== BALL_FREE) return null;
  ball.kickCooldown = Math.max(0, ball.kickCooldown - dt);

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const damp = Math.max(0, 1 - BALL.friction * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  ball.spin += (ball.vx * dt) / BALL.radius;

  // Height: gravity pulls a lifted ball back to the grass, with one bounce.
  if (ball.z > 0 || ball.vz > 0) {
    ball.vz -= 900 * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = Math.abs(ball.vz) > 120 ? -ball.vz * 0.35 : 0;
    }
  }

  const centreY = (PITCH.top + PITCH.bottom) / 2;
  const inMouth = Math.abs(ball.y - centreY) <= PITCH.goalMouth / 2;

  // Top and bottom touchlines are arcade walls: the ball stays in play.
  if (ball.y < PITCH.top + BALL.radius) {
    ball.y = PITCH.top + BALL.radius;
    ball.vy = Math.abs(ball.vy);
  } else if (ball.y > PITCH.bottom - BALL.radius) {
    ball.y = PITCH.bottom - BALL.radius;
    ball.vy = -Math.abs(ball.vy);
  }

  // Goal lines: through the mouth is a goal; past the line elsewhere is a
  // goal kick to the defending keeper; the posts turn the ball back.
  if (ball.x < PITCH.left - PITCH.goalWidth + BALL.radius && inMouth) {
    return { type: 'goal', team: 1 }; // Harbor Rovers attack the left goal
  }
  if (ball.x > PITCH.right + PITCH.goalWidth - BALL.radius && inMouth) {
    return { type: 'goal', team: 0 }; // Sunset Strikers attack the right goal
  }
  if (ball.x < PITCH.left + BALL.radius && !inMouth) {
    if (ball.y > centreY - PITCH.goalMouth / 2 - BALL.radius && ball.y < centreY + PITCH.goalMouth / 2 + BALL.radius) {
      ball.x = PITCH.left + BALL.radius; // the post
      ball.vx = Math.abs(ball.vx);
    } else {
      return { type: 'goalkick', team: 0 };
    }
  }
  if (ball.x > PITCH.right - BALL.radius && !inMouth) {
    if (ball.y > centreY - PITCH.goalMouth / 2 - BALL.radius && ball.y < centreY + PITCH.goalMouth / 2 + BALL.radius) {
      ball.x = PITCH.right - BALL.radius;
      ball.vx = -Math.abs(ball.vx);
    } else {
      return { type: 'goalkick', team: 1 };
    }
  }
  return null;
}
