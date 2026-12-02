// Keyboard + mouse, in one place. The world reads an axis (-1..1 on each
// axis) and the pointer every step; one-shot actions (confirm, pause, restart,
// mute) are consumed once per press so holding a key never double-fires.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_RESTART = 'restart';
export const ACTION_MUTE = 'mute';

const KEY_ACTIONS = {
  Enter: ACTION_CONFIRM,
  Space: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyR: ACTION_RESTART,
  KeyM: ACTION_MUTE,
};

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const pointer = { x: 0, y: 0, down: false, inside: false };

  function keyOf(event) {
    return event.code;
  }

  function onKeyDown(event) {
    const code = keyOf(event);
    if (code === 'Space' || code.startsWith('Arrow')) event.preventDefault();
    if (!event.repeat) {
      keys.add(code);
      const action = KEY_ACTIONS[code];
      if (action !== undefined) pressed.add(action);
    }
  }

  function onKeyUp(event) {
    keys.delete(keyOf(event));
  }

  function onBlur() {
    keys.clear();
    pointer.down = false;
  }

  function updatePointer(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    pointer.inside = true;
  }

  function onMouseMove(event) {
    updatePointer(event);
  }

  function onMouseDown(event) {
    updatePointer(event);
    pointer.down = true;
    pressed.add(ACTION_CONFIRM);
  }

  function onMouseUp() {
    pointer.down = false;
  }

  function onMouseLeave() {
    pointer.inside = false;
    pointer.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('mouseleave', onMouseLeave);

  return {
    pointer,
    /** -1..1 movement axis from WASD / arrow keys. */
    axis() {
      let x = 0;
      let y = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
      if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
      if (x !== 0 && y !== 0) {
        x *= Math.SQRT1_2;
        y *= Math.SQRT1_2;
      }
      return { x, y };
    },
    /** True once per press; consumes the press. */
    take(action) {
      if (!pressed.has(action)) return false;
      pressed.delete(action);
      return true;
    },
  };
}
