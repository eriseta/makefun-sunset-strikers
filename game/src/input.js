// Keyboard input: arrows or WASD to move, Shift to sprint, J or Space
// to kick, Enter to start from kickoff or restart after full time.
// Presses are queued edge-triggered so a tap is never lost between frames.
export function createInput() {
  const keys = new Set();
  const pressedQueue = [];

  function onKeyDown(e) {
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'Space') {
      e.preventDefault();
    }
    if (!e.repeat) pressedQueue.push(e.code);
    keys.add(e.code);
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return {
    axis() {
      let x = 0;
      let y = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
      if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
      return { x, y };
    },
    sprint() {
      return keys.has('ShiftLeft') || keys.has('ShiftRight');
    },
    pressed(code) {
      const i = pressedQueue.indexOf(code);
      if (i >= 0) {
        pressedQueue.splice(i, 1);
        return true;
      }
      return false;
    },
  };
}
