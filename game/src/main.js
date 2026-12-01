// Bootstrap for THREADBIND LOOM.
// Reads the presentation style from the URL (?style=flat|bold|depth|iso,
// default flat), creates the game, and runs a fixed-step loop. The loop
// clamps each frame's delta so a slow frame never jumps the simulation,
// and the game logic itself is seeded, so the same inputs replay the same
// run. Keyboard + mouse come from input.js; drawing from render/hud/screens.
import { createGame, updateGame } from './game.js';
import { createInput } from './input.js';
import { createRenderer, drawWorld } from './render.js';
import { drawHud } from './hud.js';
import { drawTitle, drawDraft, drawPause, drawGameOver } from './screens.js';
import { installShotHooks } from './shots.js';

const canvas = document.getElementById('stage');
const fallback = document.getElementById('fallback');
if (!canvas || !canvas.getContext) {
  if (fallback) fallback.hidden = false;
  throw new Error('canvas unavailable');
}

const params = new URLSearchParams(window.location.search);
const styleParam = (params.get('style') || 'bold').toLowerCase();
const STYLE = ['flat', 'bold', 'depth', 'iso'].includes(styleParam) ? styleParam : 'flat';

const game = createGame(STYLE);
const input = createInput(canvas);
const renderer = createRenderer(canvas);
installShotHooks(game);

// Expose the style for the duel harness to read back.
window.__loomStyle = STYLE;

let lastTime = 0;
function frame(now) {
  const dtMs = lastTime === 0 ? 16 : now - lastTime;
  lastTime = now;
  // Clamp: a tab that slept must not fast-forward the loom.
  const dt = Math.min(Math.max(dtMs / 1000, 0), 0.05);
  updateGame(game, input, dt);
  input.endFrame();
  drawWorld(renderer, game, game.style);
  if (game.state !== 'title') drawHud(renderer, game);
  if (game.state === 'title') drawTitle(renderer, game);
  if (game.state === 'draft') drawDraft(renderer, game);
  if (game.state === 'paused') drawPause(renderer, game);
  if (game.state === 'gameover') drawGameOver(renderer, game);
  window.requestAnimationFrame(frame);
}
window.requestAnimationFrame(frame);
