// Opponent and team-mate AI: goalkeepers guard their line, outfielders
// chase a loose ball, press the carrier, support a team-mate who has the
// ball, and dribble, pass or shoot when they win it.
import { PITCH, PITCH_CY } from './config.js';
import { dist, nearestToBall } from './physics.js';

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

export function attackGoalX(team) {
  return team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
}

export function defendGoalX(team) {
  return team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
}

function moveToward(player, tx, ty, sprint, kick) {
  return { mx: tx - player.x, my: ty - player.y, sprint, kick };
}

export function bestPassTarget(match, player) {
  let best = null;
  let bestScore = 0;
  for (const mate of match.players) {
    if (mate.team !== player.team || mate === player) continue;
    const dx = mate.x - player.x;
    const dy = mate.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d < 110 || d > 380) continue;
    const ang = Math.atan2(dy, dx);
    let diff = Math.abs(ang - player.face);
    if (diff > Math.PI) diff = 2 * Math.PI - diff;
    if (diff > 1.1) continue;
    const progress = player.team === 'home' ? mate.x - player.x : player.x - mate.x;
    const score = progress - d * 0.2;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return bestScore > 40 ? best : null;
}

export function aiControl(match, player) {
  const ball = match.ball;
  const attackX = attackGoalX(player.team);
  const defendX = defendGoalX(player.team);
  const { player: owner, distance: ownerDist } = nearestToBall(match);
  const iOwnIt = owner === player && ownerDist < 26;

  if (player.role === 'GK') {
    const gx = defendX + (player.team === 'home' ? 26 : -26);
    const ballNear = dist(ball.x, ball.y, gx, PITCH_CY) < 190;
    const threat = owner && owner.team !== player.team && Math.abs(ball.x - defendX) < 200;
    if (ballNear || threat) {
      return moveToward(player, ball.x, ball.y, true, null);
    }
    return moveToward(player, gx, clamp(ball.y, PITCH_CY - 58, PITCH_CY + 58), false, null);
  }

  if (iOwnIt) {
    const goalDist = dist(ball.x, ball.y, attackX, PITCH_CY);
    if (goalDist < 240) {
      return moveToward(player, attackX, PITCH_CY, false, { kind: 'shoot' });
    }
    const mate = bestPassTarget(match, player);
    if (mate && goalDist > 340) {
      return moveToward(player, attackX, PITCH_CY, false, { kind: 'pass', mate });
    }
    const lane = player.y < PITCH_CY ? 30 : -30;
    return moveToward(player, attackX, PITCH_CY + lane, goalDist > 220, null);
  }

  const ownTeamHasIt = owner && owner.team === player.team;
  if (ownTeamHasIt) {
    const sx = clamp(player.homeX + (ball.x - (PITCH.x + PITCH.w / 2)) * 0.35, PITCH.x + 30, PITCH.x + PITCH.w - 30);
    const sy = clamp(player.homeY + (ball.y - PITCH_CY) * 0.35, PITCH.y + 30, PITCH.y + PITCH.h - 30);
    return moveToward(player, sx, sy, false, null);
  }

  const chasers = match.players
    .filter((p) => p.team === player.team && p.role !== 'GK')
    .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
  if (chasers[0] === player || chasers[1] === player) {
    const far = dist(player.x, player.y, ball.x, ball.y) > 160;
    return moveToward(player, ball.x, ball.y, far, null);
  }
  const hx = clamp(player.homeX + (ball.x - (PITCH.x + PITCH.w / 2)) * 0.18, PITCH.x + 30, PITCH.x + PITCH.w - 30);
  const hy = clamp(player.homeY + (ball.y - PITCH_CY) * 0.18, PITCH.y + 30, PITCH.y + PITCH.h - 30);
  return moveToward(player, hx, hy, false, null);
}
