// Keyboard and mouse state for the human's player. The match reads a plain
// control object each step: a move direction (from WASD or the arrow keys),
// sprint, and edge-triggered pass / shoot / start buttons. Mouse aim sets a
// target point a pass or shot travels toward.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.passQueued = false;
    this.shootQueued = false;
    this.startQueued = false;
    this.shootHeld = false;
    this.aim = null; // {x, y} in logical pitch coordinates, or null
    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.keys.add(event.code);
      if (event.code === 'KeyK' || event.code === 'Space') this.passQueued = true;
      if (event.code === 'KeyJ') this.shootQueued = true;
      if (event.code === 'Enter') this.startQueued = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.aim = {
        x: ((event.clientX - rect.left) / rect.width) * 1280,
        y: ((event.clientY - rect.top) / rect.height) * 720,
      };
    });
    canvas.addEventListener('pointerdown', (event) => {
      if (event.button === 0) this.passQueued = true;
      if (event.button === 2) this.shootQueued = true;
      this.startQueued = true;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  /** The human's controls for this step; pass/shoot/start are consumed as read. */
  read() {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    const length = Math.hypot(x, y);
    if (length > 0) {
      x /= length;
      y /= length;
    }
    const controls = {
      move: { x, y },
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      pass: this.passQueued,
      shoot: this.shootQueued,
      start: this.startQueued,
      aim: this.aim,
    };
    this.passQueued = false;
    this.shootQueued = false;
    this.startQueued = false;
    return controls;
  }
}

/** Empty controls, for the AI teams and the screenshot scenes' idle side. */
export function noControls() {
  return { move: { x: 0, y: 0 }, sprint: false, pass: false, shoot: false, start: false, aim: null };
}
