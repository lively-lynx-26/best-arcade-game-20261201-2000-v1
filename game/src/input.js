// STAR HARVEST — keyboard + mouse + touch input in one place.
// The game reads this each step: held keys, the pointer's field position,
// and edge-triggered presses (start, restart, pause, mute).
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const pointer = { x: 640, y: 580, down: false, active: false };

  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 1280,
      y: ((clientY - rect.top) / rect.height) * 720,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault();
    if (!event.repeat) pressed.add(event.key.toLowerCase());
    keys.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => { keys.clear(); pointer.down = false; });

  canvas.addEventListener('pointermove', (event) => {
    const point = toField(event.clientX, event.clientY);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.active = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toField(event.clientX, event.clientY);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.down = true;
    pointer.active = true;
    pressed.add('pointer');
  });
  window.addEventListener('pointerup', () => { pointer.down = false; });

  function axis(negative, positive) {
    let value = 0;
    if (keys.has(negative)) value -= 1;
    if (keys.has(positive)) value += 1;
    return value;
  }

  return {
    keys,
    pointer,
    /** -1/0/1 from the movement keys, with WASD and arrows both working. */
    moveX() { return axis('arrowleft', 'arrowright') || axis('a', 'd'); },
    moveY() { return axis('arrowup', 'arrowdown') || axis('w', 's'); },
    get firing() { return keys.has(' ') || pointer.down; },
    /** True once for a key pressed since the last call, then cleared. */
    wasPressed(name) {
      if (!pressed.has(name)) return false;
      pressed.delete(name);
      return true;
    },
    endFrame() { pressed.clear(); },
  };
}
