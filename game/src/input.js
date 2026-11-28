// Keyboard + mouse input. The game reads this one object every frame: keys held,
// keys just pressed this frame, and the last click position. Nothing here knows
// about the turkey — it only reports what the player's hands did.
export function makeInput() {
  return {
    up: false, // jump (Space / W / ArrowUp)
    down: false, // slide (S / ArrowDown)
    dash: false, // Shift
    jumpPressed: false, // edge: jump was pressed this frame
    slidePressed: false, // edge: slide was pressed this frame
    dashPressed: false, // edge: dash was pressed this frame
    anyPressed: false, // edge: any action key was pressed this frame
    clickX: -1, // last mouse click x (world), -1 when none this frame
    clickY: -1,
    clicked: false, // edge: the mouse was clicked this frame
  };
}

const JUMP_KEYS = new Set(['Space', 'KeyW', 'ArrowUp']);
const SLIDE_KEYS = new Set(['KeyS', 'ArrowDown']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight']);

// Wire the browser's keyboard and mouse into an input object. Returns a function
// that detaches the listeners again (the title screen uses it, the game uses it).
export function attachInput(input, element) {
  function onKeyDown(event) {
    if (JUMP_KEYS.has(event.code)) {
      if (!input.up) input.jumpPressed = true;
      input.up = true;
      input.anyPressed = true;
      event.preventDefault();
    } else if (SLIDE_KEYS.has(event.code)) {
      if (!input.down) input.slidePressed = true;
      input.down = true;
      input.anyPressed = true;
      event.preventDefault();
    } else if (DASH_KEYS.has(event.code)) {
      if (!input.dash) input.dashPressed = true;
      input.dash = true;
      input.anyPressed = true;
      event.preventDefault();
    }
  }
  function onKeyUp(event) {
    if (JUMP_KEYS.has(event.code)) input.up = false;
    else if (SLIDE_KEYS.has(event.code)) input.down = false;
    else if (DASH_KEYS.has(event.code)) input.dash = false;
  }
  function onClick(event) {
    const rect = element.getBoundingClientRect();
    input.clickX = ((event.clientX - rect.left) / rect.width) * 1280;
    input.clickY = ((event.clientY - rect.top) / rect.height) * 720;
    input.clicked = true;
    input.anyPressed = true;
  }
  element.addEventListener('keydown', onKeyDown);
  element.addEventListener('keyup', onKeyUp);
  element.addEventListener('click', onClick);
  element.tabIndex = 0;
  return function detachInput() {
    element.removeEventListener('keydown', onKeyDown);
    element.removeEventListener('keyup', onKeyUp);
    element.removeEventListener('click', onClick);
  };
}

// Clear the per-frame edges after the world has read them.
export function clearInputEdges(input) {
  input.jumpPressed = false;
  input.slidePressed = false;
  input.dashPressed = false;
  input.anyPressed = false;
  input.clicked = false;
  input.clickX = -1;
  input.clickY = -1;
}
