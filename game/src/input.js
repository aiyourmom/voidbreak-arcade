// Keyboard and pointer input. One button fires: Space, a mouse click or a
// tap all do the same thing, in the same frame the press lands. P pauses,
// R restarts instantly, M mutes. Enter confirms on the title screen.

export const ACTION_FIRE = 'fire';
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_RESTART = 'restart';
export const ACTION_MUTE = 'mute';

export function createInput(canvas) {
  const pressed = new Set();
  const queue = [];

  function push(action) {
    queue.push(action);
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    const key = event.key;
    if (key === ' ' || key === 'Spacebar') {
      event.preventDefault();
      push(ACTION_FIRE);
      push(ACTION_CONFIRM);
    } else if (key === 'Enter') {
      push(ACTION_CONFIRM);
    } else if (key === 'p' || key === 'P') {
      push(ACTION_PAUSE);
    } else if (key === 'r' || key === 'R') {
      push(ACTION_RESTART);
    } else if (key === 'm' || key === 'M') {
      push(ACTION_MUTE);
    }
  }

  function onPointerDown(event) {
    event.preventDefault();
    push(ACTION_FIRE);
    push(ACTION_CONFIRM);
  }

  function onContextMenu(event) {
    event.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('contextmenu', onContextMenu);

  return {
    // Drain every action queued since the last frame, in order.
    drain() {
      if (queue.length === 0) return [];
      const actions = queue.slice();
      queue.length = 0;
      return actions;
    },
    // Held keys, for anything that ever needs them.
    isHeld(action) {
      return pressed.has(action);
    },
  };
}
