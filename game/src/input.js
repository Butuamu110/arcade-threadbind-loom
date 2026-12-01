// Keyboard + mouse input for THREADBIND LOOM.
// The needle follows the mouse; holding the left button lays thread.
// SPACE (or right click) cinches a closed loop. Keys are edge-triggered:
// `pressed` is true only on the frame the key went down.
export function createInput(canvas) {
  const input = {
    mouseX: 640, mouseY: 360,
    mouseDown: false, mouseRight: false,
    mouseClicked: false, mouseRightClicked: false,
    keys: Object.create(null),
    pressed: Object.create(null),
  };

  function canvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    const sx = canvas.width / rect.width;
    const sy = canvas.height / rect.height;
    return { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = canvasPos(e);
    input.mouseX = p.x; input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = canvasPos(e);
    input.mouseX = p.x; input.mouseY = p.y;
    if (e.button === 0) { input.mouseDown = true; input.mouseClicked = true; }
    if (e.button === 2) { input.mouseRight = true; input.mouseRightClicked = true; }
    e.preventDefault();
  });
  canvas.addEventListener('mouseup', (e) => {
    if (e.button === 0) input.mouseDown = false;
    if (e.button === 2) input.mouseRight = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('mouseleave', () => { input.mouseDown = false; });

  window.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === ' ' || k === 'ArrowUp' || k === 'ArrowDown') e.preventDefault();
    // Edge-triggered, recorded by the event itself: a tap shorter than one
    // frame must still register, so the press is stored here, not sampled.
    if (!e.repeat && !input.keys[k]) input.pressed[k] = true;
    input.keys[k] = true;
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    input.keys[k] = false;
  });
  window.addEventListener('blur', () => {
    input.keys = Object.create(null);
    input.mouseDown = false;
  });

  // Call once per frame after the game has read the input. Presses are
  // recorded by the keydown handler itself; this only clears them so each
  // press is seen exactly once. (Events cannot interleave the synchronous
  // updateGame/endFrame pair, so nothing is lost between them.)
  input.endFrame = function endFrame() {
    input.pressed = Object.create(null);
    input.mouseClicked = false;
    input.mouseRightClicked = false;
  };

  input.wasPressed = function wasPressed(key) {
    return !!input.pressed[key];
  };
  return input;
}
