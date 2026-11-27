// Gobble Dash — input: keyboard and mouse, one shared state object.
// Arrow keys / WASD move, Space / Up / W jumps, Down / S hides,
// Shift sprints, P pauses, M mutes, Enter starts, R restarts.
// Mouse: click jumps, click-and-hold sprints; menu buttons are clickable.
export const input = {
  left: false,
  right: false,
  jump: false,       // held
  jumpPressed: false, // edge: consumed by the game loop each frame
  down: false,
  sprint: false,
  mouseX: 0,
  mouseY: 0,
  mouseDown: false,
  clicked: false,    // edge: a mouse click happened this frame
  clickX: 0,
  clickY: 0,
};

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
  ArrowDown: 'down', KeyS: 'down',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
};

export const keys = {
  enter: false, restart: false, pause: false, mute: false,
};

export function initInput(canvas, onFirstGesture) {
  let gestured = false;
  function gesture() {
    if (!gestured) { gestured = true; if (onFirstGesture) onFirstGesture(); }
  }
  window.addEventListener('keydown', (e) => {
    gesture();
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    const k = KEYMAP[e.code];
    if (k) {
      if (k === 'jump' && !e.repeat && !input.jump) input.jumpPressed = true;
      input[k] = true;
    }
    if (e.code === 'Enter') keys.enter = true;
    if (e.code === 'KeyR') keys.restart = true;
    if (e.code === 'KeyP' || e.code === 'Escape') keys.pause = true;
    if (e.code === 'KeyM') keys.mute = true;
  });
  window.addEventListener('keyup', (e) => {
    const k = KEYMAP[e.code];
    if (k) input[k] = false;
  });
  window.addEventListener('blur', () => {
    input.left = input.right = input.jump = input.down = input.sprint = false;
    input.mouseDown = false;
  });

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  }
  canvas.addEventListener('pointerdown', (e) => {
    gesture();
    const p = pos(e);
    input.mouseX = p.x; input.mouseY = p.y;
    input.mouseDown = true;
    input.clicked = true; input.clickX = p.x; input.clickY = p.y;
    if (!input.jump) input.jumpPressed = true;
    input.jump = true;
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pos(e);
    input.mouseX = p.x; input.mouseY = p.y;
  });
  canvas.addEventListener('pointerup', () => { input.mouseDown = false; input.jump = false; });
  canvas.addEventListener('pointerleave', () => { input.mouseDown = false; input.jump = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

// Called at the end of each frame: edges live for exactly one frame.
export function endFrameInput() {
  input.jumpPressed = false;
  input.clicked = false;
  keys.enter = keys.restart = keys.pause = keys.mute = false;
}
