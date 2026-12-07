// Canvas renderer: the stadium, the marked pitch, both goals, the two
// kits, the ball with its motion trail, the crowd, the scoreboard with
// the clock and stamina, and the kickoff / goal / full-time banners.
import { CANVAS_W, CANVAS_H, PITCH, PITCH_CX, PITCH_CY, GOAL_DEPTH, GOAL_MOUTH, TEAM_HOME, TEAM_AWAY, PLAYER_R, BALL_R } from './config.js';
import { teamOf } from './config.js';

function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fixed crowd so every render of the same scene looks the same.
const CROWD = [];
{
  const rnd = mulberry32(20261207);
  const colors = ['#ffd166', '#ef476f', '#06d6a0', '#f8f9fa', '#118ab2', '#ff9f1c', '#e0aaff'];
  for (let row = 0; row < 2; row += 1) {
    for (let i = 0; i < 110; i += 1) {
      CROWD.push({
        x: 24 + rnd() * (CANVAS_W - 48),
        top: row === 0,
        color: colors[Math.floor(rnd() * colors.length)],
        phase: rnd() * Math.PI * 2,
      });
    }
  }
}

function clockText(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

function drawCrowd(ctx, match, now) {
  for (const dot of CROWD) {
    const bounce = match.excitement > 0 ? Math.abs(Math.sin(now / 130 + dot.phase)) * 7 * match.excitement : 0;
    const y = dot.top ? 76 - bounce : 574 - bounce;
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(dot.x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPitch(ctx) {
  for (let i = 0; i < 10; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2a8a3c';
    ctx.fillRect(PITCH.x + (i * PITCH.w) / 10, PITCH.y, PITCH.w / 10, PITCH.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(PITCH_CX, PITCH.y);
  ctx.lineTo(PITCH_CX, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 70, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 3, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, goal boxes and spots, both ends.
  for (const side of [0, 1]) {
    const left = side === 0;
    const bx = left ? PITCH.x : PITCH.x + PITCH.w - 130;
    ctx.strokeRect(bx, PITCH_CY - 120, 130, 240);
    const gx = left ? PITCH.x : PITCH.x + PITCH.w - 55;
    ctx.strokeRect(gx, PITCH_CY - 75, 55, 150);
    const sx = left ? PITCH.x + 92 : PITCH.x + PITCH.w - 92;
    ctx.beginPath();
    ctx.arc(sx, PITCH_CY, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs (quarter circles inside the pitch).
  const corners = [
    [PITCH.x, PITCH.y, 0, Math.PI / 2],
    [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2, Math.PI],
    [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2, 0],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI, Math.PI * 1.5],
  ];
  for (const [cx, cy, a0, a1] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 12, a0, a1);
    ctx.stroke();
  }
}

function drawGoal(ctx, left) {
  const gx = left ? PITCH.x - GOAL_DEPTH : PITCH.x + PITCH.w;
  const gy = PITCH_CY - GOAL_MOUTH / 2;
  ctx.fillStyle = '#e9e9e9';
  ctx.fillRect(gx, gy, GOAL_DEPTH, GOAL_MOUTH);
  ctx.strokeStyle = '#b9b9b9';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(gx + (i * GOAL_DEPTH) / 4, gy);
    ctx.lineTo(gx + (i * GOAL_DEPTH) / 4, gy + GOAL_MOUTH);
    ctx.stroke();
  }
  for (let i = 1; i < 6; i += 1) {
    ctx.beginPath();
    ctx.moveTo(gx, gy + (i * GOAL_MOUTH) / 6);
    ctx.lineTo(gx + GOAL_DEPTH, gy + (i * GOAL_MOUTH) / 6);
    ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(gx, gy, GOAL_DEPTH, GOAL_MOUTH);
}

function drawPlayers(ctx, match) {
  for (let i = 0; i < match.players.length; i += 1) {
    const p = match.players[i];
    const team = teamOf(p.team);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + PLAYER_R - 2, PLAYER_R, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (i === match.controlledIndex) {
      ctx.strokeStyle = '#ffd60a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER_R + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd60a';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - PLAYER_R - 14);
      ctx.lineTo(p.x - 6, p.y - PLAYER_R - 24);
      ctx.lineTo(p.x + 6, p.y - PLAYER_R - 24);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = team.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.dark;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + Math.cos(p.face) * (PLAYER_R - 2), p.y + Math.sin(p.face) * (PLAYER_R - 2));
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), p.x, p.y + 0.5);
  }
}

function drawBall(ctx, match) {
  const ball = match.ball;
  for (let i = ball.trail.length - 1; i >= 1; i -= 1) {
    const t = ball.trail[i];
    ctx.fillStyle = `rgba(255,255,255,${0.05 + 0.04 * (6 - i)})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, BALL_R - 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL_R + 1, BALL_R, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 2.5, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * 5, ball.y + Math.sin(a) * 5, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScoreboard(ctx, match) {
  ctx.fillStyle = '#101418';
  ctx.fillRect(0, 0, CANVAS_W, 54);
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = TEAM_HOME.color;
  ctx.fillText(TEAM_HOME.name.toUpperCase(), 24, 20);
  ctx.textAlign = 'right';
  ctx.fillStyle = TEAM_AWAY.color;
  ctx.fillText(TEAM_AWAY.name.toUpperCase(), CANVAS_W - 24, 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${match.score.home} - ${match.score.away}`, CANVAS_W / 2 - 120, 22);
  ctx.font = 'bold 26px ui-monospace, monospace';
  ctx.fillText(clockText(match.clock), CANVAS_W / 2 + 120, 22);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#9aa0a6';
  ctx.textAlign = 'left';
  ctx.fillText(`SHOTS ${match.shots.home} - ${match.shots.away}`, 24, 44);
  const me = match.players[match.controlledIndex];
  ctx.fillStyle = '#333333';
  ctx.fillRect(CANVAS_W / 2 - 70, 36, 140, 7);
  ctx.fillStyle = me.stamina > 25 ? '#ffd60a' : '#ef476f';
  ctx.fillRect(CANVAS_W / 2 - 70, 36, 140 * (me.stamina / 100), 7);
  ctx.fillStyle = '#9aa0a6';
  ctx.font = '10px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SPRINT', CANVAS_W / 2 + 76, 40);
}

function banner(ctx, title, sub) {
  ctx.fillStyle = 'rgba(8,12,10,0.72)';
  ctx.fillRect(0, 218, CANVAS_W, 150);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(title, CANVAS_W / 2, 268);
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(sub, CANVAS_W / 2, 322);
  }
}

export function draw(ctx, match, now) {
  ctx.fillStyle = '#0b1f14';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#22452e';
  ctx.fillRect(0, 54, CANVAS_W, 38);
  ctx.fillRect(0, 548, CANVAS_W, 52);
  drawCrowd(ctx, match, now);
  drawPitch(ctx);
  drawGoal(ctx, true);
  drawGoal(ctx, false);
  drawPlayers(ctx, match);
  drawBall(ctx, match);
  drawScoreboard(ctx, match);

  if (match.phase === 'kickoff' && !match.started) {
    banner(ctx, 'SUNSET STRIKERS', '5 lawan 5  ·  2 menit  ·  Tekan Enter untuk kickoff');
  } else if (match.phase === 'kickoff' && match.started) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText('KICKOFF', CANVAS_W / 2, 150);
  } else if (match.phase === 'goal' || match.celebrating) {
    const scorer = teamOf(match.goalScorer || 'home');
    banner(ctx, 'GOAL!', `${scorer.name}  ·  ${match.score.home} - ${match.score.away}`);
  } else if (match.phase === 'fulltime') {
    const winner = match.score.home === match.score.away
      ? 'Hasil imbang'
      : `${teamOf(match.score.home > match.score.away ? 'home' : 'away').name} menang`;
    banner(ctx, 'FULL TIME', `${match.score.home} - ${match.score.away}  ·  ${winner}  ·  Tekan Enter untuk main lagi`);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Panah / WASD gerak  ·  Shift lari  ·  J / Spasi tendang  ·  Enter mulai', CANVAS_W / 2, 586);
}
