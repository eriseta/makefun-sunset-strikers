// Boot and the frame loop. The match advances in fixed steps (config.STEP)
// however fast the display runs; rendering happens once per animation
// frame. With ?shot=<scene>&seed=<n> the page stages that screenshot scene
// from shots.js, draws one frame, and flags window.__shotReady so the
// maker's screenshot tooling can capture a reproducible render.

import { STEP, VIEW } from './config.js';
import { Input } from './input.js';
import { SoundBox } from './audio.js';
import { createMatch, stepMatch } from './match.js';
import { buildCrowd, drawGame } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') ?? '1', 10) || 1;
const shot = params.get('shot');

const state = createMatch(seed);
state.step = (dt, controls) => stepMatch(state, dt, controls);
const crowd = buildCrowd();
const sound = new SoundBox();

function playEvents() {
  for (const event of state.events) {
    if (event.sound === 'kick') sound.kick(event.power ?? 0.5);
    else if (event.sound === 'bounce') sound.bounce();
    else if (event.sound === 'whistle') sound.whistle(event.times ?? 1);
    else if (event.sound === 'cheer') sound.cheer();
  }
}

if (shot !== null) {
  stageShot(shot, state);
  drawGame(ctx, state, crowd);
  window.__shotReady = true;
  window.__match = state;
} else {
  const input = new Input(canvas);
  const unlock = () => sound.unlock();
  window.addEventListener('keydown', unlock, { once: true });
  canvas.addEventListener('pointerdown', unlock, { once: true });
  window.__match = state;

  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    accumulator += Math.min(0.1, (now - last) / 1000);
    last = now;
    const controls = input.read();
    while (accumulator >= STEP) {
      stepMatch(state, STEP, controls);
      playEvents();
      accumulator -= STEP;
      // Buttons are one-step pulses; movement keys are re-read next frame.
      controls.pass = false;
      controls.shoot = false;
      controls.start = false;
    }
    drawGame(ctx, state, crowd);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
