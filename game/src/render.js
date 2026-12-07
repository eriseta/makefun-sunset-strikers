// Everything the player sees, drawn on one canvas: the stands and their
// crowd, the striped pitch with its markings and goals, the players and the
// ball, the scoreboard bar with the clock, and the title / goal / full-time
// banners. The crowd is a fixed field of dots built once from a seed; when
// the excitement rises (a goal, full time) the dots jump.

import { FONT, PALETTE, PITCH, PLAYER, TEAMS, VIEW } from './config.js';
import { PHASE, resultText } from './match.js';
import { makeRandom } from './random.js';

const CENTRE_X = (PITCH.left + PITCH.right) / 2;
const CENTRE_Y = (PITCH.top + PITCH.bottom) / 2;
const KEEPER_KITS = ['#ffd23d', '#8f7bff'];
const CROWD_COLOURS = ['#e8b04b', '#d96f4e', '#7fb2d9', '#e6e1d3', '#9fd08a', '#c95d8f', '#f2f0e6', '#5d8a66'];

/** A few hundred crowd dots outside the pitch, each with its own colour and bounce phase. */
export function buildCrowd() {
  const next = makeRandom(20261207);
  const dots = [];
  for (let x = 10; x < VIEW.width - 6; x += 13) {
    for (let y = 70; y < VIEW.height - 4; y += 13) {
      if (x > PITCH.left - 14 && x < PITCH.right + 14 && y > PITCH.top - 14 && y < PITCH.bottom + 14) continue;
      if (next() < 0.22) continue;
      dots.push({ x: x + next() * 5, y: y + next() * 5, colour: CROWD_COLOURS[Math.floor(next() * CROWD_COLOURS.length)], phase: next() * 6.28 });
    }
  }
  return dots;
}

function drawCrowd(ctx, state, crowd) {
  ctx.fillStyle = PALETTE.standDark;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const bounce = state.crowdExcitement;
  for (const dot of crowd) {
    const hop = bounce > 0.2 ? Math.abs(Math.sin(state.time * 7 + dot.phase)) * 5 * bounce : 0;
    ctx.fillStyle = dot.colour;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y - hop, 2.6, 0, 6.29);
    ctx.fill();
  }
}

function drawPitch(ctx) {
  const w = PITCH.right - PITCH.left;
  const h = PITCH.bottom - PITCH.top;
  // Mowing stripes along the length.
  const bands = 14;
  for (let i = 0; i < bands; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
    ctx.fillRect(PITCH.left + (w * i) / bands, PITCH.top, w / bands + 1, h);
  }
  ctx.strokeStyle = PALETTE.grassEdge;
  ctx.lineWidth = 6;
  ctx.strokeRect(PITCH.left - 3, PITCH.top - 3, w + 6, h + 6);

  ctx.strokeStyle = PALETTE.line;
  ctx.fillStyle = PALETTE.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, w, h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(CENTRE_X, PITCH.top);
  ctx.lineTo(CENTRE_X, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CENTRE_X, CENTRE_Y, 74, 0, 6.29);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CENTRE_X, CENTRE_Y, 4, 0, 6.29);
  ctx.fill();
  // Boxes, spots and corner arcs at both ends.
  for (const side of [0, 1]) {
    const dir = side === 0 ? 1 : -1;
    const lineX = side === 0 ? PITCH.left : PITCH.right;
    ctx.strokeRect(Math.min(lineX, lineX + dir * 132), CENTRE_Y - 158, 132, 316);
    ctx.strokeRect(Math.min(lineX, lineX + dir * 52), CENTRE_Y - 92, 52, 184);
    ctx.beginPath();
    ctx.arc(lineX + dir * 92, CENTRE_Y, 4, 0, 6.29);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(lineX + dir * 132, CENTRE_Y, 62, dir > 0 ? -0.9 : 2.25, dir > 0 ? 0.9 : 4.03);
    ctx.stroke();
  }
  for (const [cx, cy, a0] of [[PITCH.left, PITCH.top, 0], [PITCH.right, PITCH.top, 1.57], [PITCH.right, PITCH.bottom, 3.14], [PITCH.left, PITCH.bottom, 4.71]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 16, a0, a0 + 1.57);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  for (const side of [0, 1]) {
    const dir = side === 0 ? -1 : 1;
    const lineX = side === 0 ? PITCH.left : PITCH.right;
    const x0 = Math.min(lineX, lineX + dir * PITCH.goalWidth);
    const y0 = CENTRE_Y - PITCH.goalMouth / 2;
    ctx.fillStyle = 'rgba(240, 248, 255, 0.35)';
    ctx.fillRect(x0, y0, PITCH.goalWidth, PITCH.goalMouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= PITCH.goalWidth; gx += 6) {
      ctx.beginPath();
      ctx.moveTo(x0 + gx, y0);
      ctx.lineTo(x0 + gx, y0 + PITCH.goalMouth);
      ctx.stroke();
    }
    for (let gy = 0; gy <= PITCH.goalMouth; gy += 12) {
      ctx.beginPath();
      ctx.moveTo(x0, y0 + gy);
      ctx.lineTo(x0 + PITCH.goalWidth, y0 + gy);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(x0, y0, PITCH.goalWidth, PITCH.goalMouth);
  }
}

function drawBall(ctx, ball) {
  const lift = ball.z;
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 6, 9 - Math.min(4, lift / 40), 3.4, 0, 0, 6.29);
  ctx.fill();
  const r = 8 + Math.min(5, lift / 22);
  const y = ball.y - lift * 0.55;
  ctx.fillStyle = '#fbfbf7';
  ctx.beginPath();
  ctx.arc(ball.x, y, r, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = '#22252d';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#22252d';
  for (let i = 0; i < 5; i += 1) {
    const a = ball.spin + (i * 6.29) / 5;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58, r * 0.2, 0, 6.29);
    ctx.fill();
  }
}

function drawPlayer(ctx, state, player) {
  const team = TEAMS[player.team];
  const speed = Math.hypot(player.vx, player.vy);
  const run = Math.sin(state.time * 11 + player.index * 1.7 + player.team * 3) * Math.min(1, speed / 160);
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 13, 13, 4.4, 0, 0, 6.29);
  ctx.fill();
  // Legs, swinging as he runs.
  ctx.strokeStyle = team.shorts;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(player.x - 4, player.y + 6);
  ctx.lineTo(player.x - 4 + run * 6, player.y + 15);
  ctx.moveTo(player.x + 4, player.y + 6);
  ctx.lineTo(player.x + 4 - run * 6, player.y + 15);
  ctx.stroke();
  // Body in the kit, a trim stripe, then the head.
  ctx.fillStyle = player.keeper ? KEEPER_KITS[player.team] : team.kit;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER.radius, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = team.kitTrim;
  ctx.fillRect(player.x - PLAYER.radius, player.y - 3, PLAYER.radius * 2, 5);
  ctx.fillStyle = team.skin;
  ctx.beginPath();
  ctx.arc(player.x + player.face.x * 4, player.y - 3 + player.face.y * 4, 6.4, 0, 6.29);
  ctx.fill();
  if (player.isHuman) {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius + 5, 0, 6.29);
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(player.x - 6, player.y - 30);
    ctx.lineTo(player.x + 6, player.y - 30);
    ctx.lineTo(player.x, player.y - 22);
    ctx.closePath();
    ctx.fill();
    // Stamina under the human's player.
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(player.x - 15, player.y + 21, 30, 4);
    ctx.fillStyle = player.stamina > 30 ? '#7be382' : '#ff5d5d';
    ctx.fillRect(player.x - 15, player.y + 21, 30 * (player.stamina / 100), 4);
  }
}

function clockText(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawScoreboard(ctx, state) {
  ctx.fillStyle = PALETTE.hudBar;
  ctx.fillRect(0, 0, VIEW.width, 62);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 62, VIEW.width, 2);
  ctx.font = `700 25px ${FONT}`;
  ctx.textBaseline = 'middle';
  // Sunset Strikers, left.
  ctx.fillStyle = TEAMS[0].kit;
  ctx.fillRect(28, 17, 26, 28);
  ctx.fillStyle = PALETTE.hudText;
  ctx.textAlign = 'left';
  ctx.fillText('SUNSET STRIKERS', 66, 32);
  ctx.font = `800 30px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(String(state.score[0]), 470, 32);
  // Clock and phase, centre. The clock turns red in the final ten seconds.
  ctx.textAlign = 'center';
  const urgent = state.phase === PHASE.PLAY && state.clock <= 10;
  ctx.fillStyle = urgent ? '#ff5d5d' : PALETTE.gold;
  ctx.font = `800 30px ${FONT}`;
  const label = state.phase === PHASE.TITLE ? 'SOCCER' : state.phase === PHASE.FULLTIME ? 'FULL TIME' : clockText(state.clock);
  ctx.fillText(label, CENTRE_X, 26);
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.fillText(`${urgent ? 'FINAL SECONDS' : 'MATCH CLOCK'} • FIRST TO THE FINAL WHISTLE • SHOTS ${state.shots[0]}–${state.shots[1]}`, CENTRE_X, 49);
  // Harbor Rovers, right.
  ctx.font = `800 30px ${FONT}`;
  ctx.fillStyle = PALETTE.hudText;
  ctx.textAlign = 'left';
  ctx.fillText(String(state.score[1]), 810, 32);
  ctx.font = `700 25px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('HARBOR ROVERS', 1214, 32);
  ctx.fillStyle = TEAMS[1].kit;
  ctx.fillRect(1226, 17, 26, 28);
}

function panel(ctx, w, h) {
  ctx.fillStyle = 'rgba(10, 12, 26, 0.82)';
  ctx.beginPath();
  ctx.roundRect(CENTRE_X - w / 2, CENTRE_Y - h / 2, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 61, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawBanners(ctx, state) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (state.phase === PHASE.TITLE) {
    panel(ctx, 780, 300);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `900 54px ${FONT}`;
    ctx.fillText('SUNSET STRIKERS', CENTRE_X, CENTRE_Y - 92);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `600 21px ${FONT}`;
    ctx.fillText('a five-a-side arcade match under the evening lights', CENTRE_X, CENTRE_Y - 48);
    ctx.fillText('Sunset Strikers vs Harbor Rovers — two minutes to the whistle', CENTRE_X, CENTRE_Y - 16);
    ctx.font = `500 18px ${FONT}`;
    ctx.fillStyle = '#c9cede';
    ctx.fillText('Move: WASD or arrow keys      Sprint: SHIFT (mind the stamina bar)', CENTRE_X, CENTRE_Y + 28);
    ctx.fillText('Pass: K, SPACE or click      Shoot: J or right-click (aim with the mouse)', CENTRE_X, CENTRE_Y + 56);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 23px ${FONT}`;
    ctx.fillText('PRESS ENTER OR CLICK TO KICK OFF', CENTRE_X, CENTRE_Y + 104);
    return;
  }
  if (state.phase === PHASE.GOAL) {
    const scorer = TEAMS[state.lastScorer];
    ctx.fillStyle = 'rgba(10, 12, 26, 0.55)';
    ctx.fillRect(0, CENTRE_Y - 74, VIEW.width, 148);
    ctx.fillStyle = scorer.kit;
    ctx.font = `900 84px ${FONT}`;
    ctx.fillText('GOAL!', CENTRE_X, CENTRE_Y - 16);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText(`${scorer.name} SCORE — ${state.score[0]} : ${state.score[1]}`, CENTRE_X, CENTRE_Y + 44);
    return;
  }
  if (state.phase === PHASE.GOALKICK) {
    // Name the side taking the kick, so the restart is never a mystery.
    const taker = state.ball.owner;
    const kickTeam = taker === null || taker === undefined ? '' : ` — ${TEAMS[taker.team].name}`;
    ctx.fillStyle = 'rgba(10, 12, 26, 0.5)';
    ctx.beginPath();
    ctx.roundRect(CENTRE_X - 190, 84, 380, 44, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `700 21px ${FONT}`;
    ctx.fillText(`GOAL KICK${kickTeam}`, CENTRE_X, 107);
    return;
  }
  if (state.phase === PHASE.FULLTIME) {
    panel(ctx, 640, 272);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `900 46px ${FONT}`;
    ctx.fillText('FULL TIME', CENTRE_X, CENTRE_Y - 84);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `800 58px ${FONT}`;
    ctx.fillText(`${state.score[0]}  —  ${state.score[1]}`, CENTRE_X, CENTRE_Y - 22);
    ctx.font = `700 25px ${FONT}`;
    ctx.fillText(resultText(state), CENTRE_X, CENTRE_Y + 28);
    ctx.font = `500 18px ${FONT}`;
    ctx.fillStyle = '#c9cede';
    ctx.fillText(`Shots: Strikers ${state.shots[0]} · Rovers ${state.shots[1]}`, CENTRE_X, CENTRE_Y + 64);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 20px ${FONT}`;
    ctx.fillText('PRESS ENTER TO PLAY AGAIN', CENTRE_X, CENTRE_Y + 104);
  }
}

function drawConfetti(ctx, state) {
  for (const bit of state.confetti) {
    ctx.save();
    ctx.translate(bit.x, bit.y);
    ctx.rotate(bit.spin);
    ctx.fillStyle = bit.colour;
    ctx.fillRect(-3.4, -2, 6.8, 4);
    ctx.restore();
  }
}

/** Draw the whole game: stands, pitch, goals, players, ball, scoreboard, banners. */
export function drawGame(ctx, state, crowd) {
  drawCrowd(ctx, state, crowd);
  drawPitch(ctx);
  drawGoals(ctx);
  // Keepers first, then outfielders, so the human's ring sits on top.
  for (const player of state.players) if (player.keeper) drawPlayer(ctx, state, player);
  for (const player of state.players) if (!player.keeper) drawPlayer(ctx, state, player);
  drawBall(ctx, state.ball);
  drawConfetti(ctx, state);
  drawScoreboard(ctx, state);
  drawBanners(ctx, state);
}
