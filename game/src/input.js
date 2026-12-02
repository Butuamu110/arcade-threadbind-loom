// Input: mouse + keyboard, one frame at a time. The needle follows the
// mouse every frame; holding the left button lays thread; right-click or
// SPACE cinches; 1/2/3 pick a draft card; R restarts instantly; M mutes.
export function createInput(canvas) {
  const input = {
    mouseX: 640, mouseY: 360,
    mouseDown: false, // left button held — laying thread
    clicked: false, // left button pressed this frame
    rightClicked: false, // right button pressed this frame (cinch)
    keys: new Set(),
    pressed: new Set(), // keys pressed this frame (edge-triggered)
    draftPick: 0, // 1..3 when a draft key was pressed this frame
    // Full-resolution mouse path: every mousemove is queued here, so the
    // thread follows the real mouse path even when frames run slow
    // (headless rendering) and a dragged circle still closes.
    path: [],
  };

  function toGame(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * 1280,
      y: ((e.clientY - r.top) / r.height) * 720,
    };
  }

  function queuePoint(p) {
    const q = input.path;
    const last = q[q.length - 1];
    if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= 4) {
      q.push(p);
      if (q.length > 2000) q.splice(0, q.length - 2000);
    }
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    input.mouseX = p.x; input.mouseY = p.y;
    queuePoint(p);
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toGame(e);
    input.mouseX = p.x; input.mouseY = p.y;
    queuePoint(p);
    if (e.button === 0) { input.mouseDown = true; input.clicked = true; }
    if (e.button === 2) { input.rightClicked = true; }
  });
  canvas.addEventListener('mouseup', (e) => {
    if (e.button === 0) input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('mouseleave', () => { input.mouseDown = false; });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    input.keys.add(e.code);
    input.pressed.add(e.code);
    if (e.code === 'Digit1') input.draftPick = 1;
    if (e.code === 'Digit2') input.draftPick = 2;
    if (e.code === 'Digit3') input.draftPick = 3;
    if (e.code === 'Space') e.preventDefault();
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => { input.keys.clear(); input.mouseDown = false; });

  input.endFrame = function endFrame() {
    input.clicked = false;
    input.rightClicked = false;
    input.pressed.clear();
    input.draftPick = 0;
  };
  input.wasPressed = function wasPressed(code) { return input.pressed.has(code); };
  input.drainPath = function drainPath() {
    const q = input.path;
    input.path = [];
    return q;
  };
  return input;
}
