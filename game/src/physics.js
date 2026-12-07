// Ball and player physics: movement with acceleration, dribbling,
// kicks, bounces off the pitch walls and the net, and goal detection.
import { PITCH, PITCH_CY, GOAL_DEPTH, GOAL_MOUTH, PLAYER_R, BALL_R } from './config.js';

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function nearestToBall(match) {
  let best = null;
  let bestD = Infinity;
  for (const p of match.players) {
    const d = dist(p.x, p.y, match.ball.x, match.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { player: best, distance: bestD };
}

export function movePlayer(p, mx, my, sprint, dt) {
  const len = Math.hypot(mx, my);
  const nx = len > 0.001 ? mx / len : 0;
  const ny = len > 0.001 ? my / len : 0;
  const canSprint = sprint && p.stamina > 8;
  const maxSpeed = canSprint ? 255 : 175;
  if (canSprint && len > 0.001) {
    p.stamina = Math.max(0, p.stamina - 26 * dt);
  } else {
    p.stamina = Math.min(100, p.stamina + 13 * dt);
  }
  const tx = nx * maxSpeed;
  const ty = ny * maxSpeed;
  const k = 1 - Math.exp(-10 * dt);
  p.vx += (tx - p.vx) * k;
  p.vy += (ty - p.vy) * k;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > 20) p.face = Math.atan2(p.vy, p.vx);
  const minX = PITCH.x - 12;
  const maxX = PITCH.x + PITCH.w + 12;
  p.x = Math.max(minX, Math.min(maxX, p.x));
  p.y = Math.max(PITCH.y + PLAYER_R, Math.min(PITCH.y + PITCH.h - PLAYER_R, p.y));
}

export function separatePlayers(players) {
  for (let i = 0; i < players.length; i += 1) {
    for (let j = i + 1; j < players.length; j += 1) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_R * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

export function kickBall(match, player, targetX, targetY, speed) {
  const dx = targetX - match.ball.x;
  const dy = targetY - match.ball.y;
  const d = Math.hypot(dx, dy) || 1;
  match.ball.vx = (dx / d) * speed;
  match.ball.vy = (dy / d) * speed;
  match.ball.freeTimer = 0.3;
  player.kickCooldown = 0.35;
  match.shots[player.team] += 1;
}

export function stepBall(match, dt) {
  const ball = match.ball;
  if (ball.freeTimer > 0) ball.freeTimer -= dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const damp = Math.exp(-1.1 * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  if (Math.hypot(ball.vx, ball.vy) < 4) {
    ball.vx = 0;
    ball.vy = 0;
  }
  ball.trail.unshift({ x: ball.x, y: ball.y });
  if (ball.trail.length > 6) ball.trail.pop();
  const top = PITCH.y + BALL_R;
  const bottom = PITCH.y + PITCH.h - BALL_R;
  const inMouth = Math.abs(ball.y - PITCH_CY) < GOAL_MOUTH / 2 - 2;
  if (ball.y < top) {
    ball.y = top;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y > bottom) {
    ball.y = bottom;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  const left = PITCH.x + BALL_R;
  const right = PITCH.x + PITCH.w - BALL_R;
  if (!inMouth) {
    if (ball.x < left) {
      ball.x = left;
      ball.vx = Math.abs(ball.vx) * 0.55;
    }
    if (ball.x > right) {
      ball.x = right;
      ball.vx = -Math.abs(ball.vx) * 0.55;
    }
  } else {
    const netLeft = PITCH.x - GOAL_DEPTH + BALL_R;
    const netRight = PITCH.x + PITCH.w + GOAL_DEPTH - BALL_R;
    if (ball.x < netLeft) {
      ball.x = netLeft;
      ball.vx = Math.abs(ball.vx) * 0.3;
    }
    if (ball.x > netRight) {
      ball.x = netRight;
      ball.vx = -Math.abs(ball.vx) * 0.3;
    }
  }
}

export function checkGoal(match) {
  const ball = match.ball;
  const inMouth = Math.abs(ball.y - PITCH_CY) < GOAL_MOUTH / 2;
  if (!inMouth) return null;
  if (ball.x <= PITCH.x) return 'away';
  if (ball.x >= PITCH.x + PITCH.w) return 'home';
  return null;
}

export function dribbleBall(match, player, dt) {
  const ball = match.ball;
  const tx = player.x + Math.cos(player.face) * 17;
  const ty = player.y + Math.sin(player.face) * 17;
  ball.x += (tx - ball.x) * Math.min(1, 14 * dt);
  ball.y += (ty - ball.y) * Math.min(1, 14 * dt);
  ball.vx = player.vx;
  ball.vy = player.vy;
  // A dribble must never push the ball through a wall or behind a goal:
  // clamp it exactly the way stepBall does, so a ball carried into the
  // mouth still counts as a goal instead of wedging behind the net.
  ball.y = Math.max(PITCH.y + BALL_R, Math.min(PITCH.y + PITCH.h - BALL_R, ball.y));
  const inMouth = Math.abs(ball.y - PITCH_CY) < GOAL_MOUTH / 2 - 2;
  if (inMouth) {
    ball.x = Math.max(PITCH.x - GOAL_DEPTH + BALL_R, Math.min(PITCH.x + PITCH.w + GOAL_DEPTH - BALL_R, ball.x));
  } else {
    ball.x = Math.max(PITCH.x + BALL_R, Math.min(PITCH.x + PITCH.w - BALL_R, ball.x));
  }
}
