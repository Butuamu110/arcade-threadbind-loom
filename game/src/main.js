// THREADBIND LOOM — entry point. Boots the canvas, runs the fixed-step
// loop (dt = 1/60, seeded RNG — fully deterministic per seed), wires input
// to the thread systems, and exposes the __loom pose API the screenshot
// harness drives: poseCover / poseTitle / poseDraft / poseEnd / posePlay.
// window.__loomGame is the live state object the playtest reads.
import { W, H, TUNE, styleFor } from './config.js';
import { createGame, startRun, beginWave, waveCleared } from './state.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stepSprites, checkNeedleBites } from './sprites.js';
import { stepThread, layThreadPoint, cinch } from './thread.js';
import { stepBoss } from './boss.js';
import { offerDraft, pickDraft } from './draft.js';
import { WEAVES } from './data-weaves.js';
import { drawBackground, drawThread, drawSprites, drawBoss, drawNeedle, drawParticles } from './render.js';
import { drawHud } from './hud.js';
import { drawTitle, drawDraft, drawEnd } from './screens.js';
import { stepParticles, spawnMotes, stepMotes } from './particles.js';
import { makeSprite } from './sprites.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seedParam = parseInt(params.get('seed') || '1337', 10);
const styleName = params.get('style') || 'bold';

const G = createGame(Number.isFinite(seedParam) ? seedParam : 1337);
G.style = styleName;
const pal = styleFor(styleName);
const input = createInput(canvas);
const audio = createAudio();
window.__loomGame = G;

function draw() {
  ctx.save();
  if (G.shake > 0) {
    ctx.translate(Math.sin(G.time * 47) * G.shake * 0.6, Math.cos(G.time * 53) * G.shake * 0.6);
  }
  drawBackground(ctx, G, pal);
  if (G.state === 'title') {
    drawTitle(ctx, G, pal);
  } else if (G.state === 'draft') {
    // No sprites on the draft screen: the three cards are the whole shot.
    drawDraft(ctx, G, pal);
  } else if (G.state === 'gameover') {
    // No sprites on the end screen: grade + stats stay clean.
    drawEnd(ctx, G, pal);
  } else {
    drawThread(ctx, G, pal);
    drawSprites(ctx, G, pal);
    drawBoss(ctx, G, pal);
    drawNeedle(ctx, G, pal);
    drawParticles(ctx, G);
    drawHud(ctx, G, pal);
  }
  ctx.restore();
}

function step(dt) {
  G.time += dt;
  G.frame += 1;
  if (G.spawnGrace > 0) G.spawnGrace -= dt;
  if (G.state === 'playing') G.waveAge += dt;
  spawnMotes(G);
  stepMotes(G, dt);
  stepParticles(G, dt);
  if (G.state !== 'playing') return;
  // Needle follows the mouse every frame; WASD/arrows nudge it too.
  const speed = 520;
  let nx = input.mouseX, ny = input.mouseY;
  if (input.keys.has('ArrowLeft') || input.keys.has('KeyA')) nx = G.needle.x - speed * dt;
  if (input.keys.has('ArrowRight') || input.keys.has('KeyD')) nx = G.needle.x + speed * dt;
  if (input.keys.has('ArrowUp') || input.keys.has('KeyW')) ny = G.needle.y - speed * dt;
  if (input.keys.has('ArrowDown') || input.keys.has('KeyS')) ny = G.needle.y + speed * dt;
  G.needle.px = G.needle.x;
  G.needle.py = G.needle.y;
  G.needle.x = Math.max(16, Math.min(W - 16, nx));
  G.needle.y = Math.max(76, Math.min(H - 40, ny));
  // Lay thread while the left button is held — drain the full-resolution
  // mouse path so a fast drag still weaves a true circle.
  if (input.mouseDown) {
    if (!G.thread.drawing) {
      G.thread.drawing = true;
      G.thread.points = [];
    }
    const path = input.drainPath();
    if (path.length === 0) layThreadPoint(G, G.needle.x, G.needle.y, audio);
    for (const p of path) layThreadPoint(G, p.x, p.y, audio);
  } else {
    input.drainPath();
    if (G.thread.drawing) {
      G.thread.drawing = false;
      G.thread.points = [];
    }
  }
  if (input.rightClicked || input.wasPressed('Space')) {
    cinch(G, audio);
  }
  stepThread(G, dt, audio);
  stepSprites(G, dt);
  stepBoss(G, dt, audio);
  checkNeedleBites(G);
  if (waveCleared(G)) {
    if (G.wave >= 8) {
      G.state = 'gameover';
      G.victory = true;
      if (audio) audio.over();
    } else {
      offerDraft(G);
    }
  }
}

// State-screen input + fixed-step loop + pose API — appended to main.js.

function handleScreens() {
  if (input.wasPressed('KeyM')) {
    audio.unlock();
    G.muted = audio.toggleMute();
  }
  if (input.wasPressed('KeyR') && (G.state === 'gameover' || G.state === 'playing' || G.state === 'draft')) {
    audio.unlock();
    startRun(G, G.seed + 1);
    return;
  }
  if (G.state === 'title') {
    if (input.clicked || input.wasPressed('Enter') || input.wasPressed('Space')) {
      audio.unlock();
      startRun(G, G.seed);
    }
    return;
  }
  if (G.state === 'draft') {
    let pick = input.draftPick;
    if (input.clicked) {
      // Click a card: three cards across the middle of the screen.
      const cw = 330, gap = 26, total = cw * 3 + gap * 2;
      const x0 = 640 - total / 2;
      const y0 = 180, y1 = 480;
      if (input.mouseY >= y0 && input.mouseY <= y1) {
        for (let i = 0; i < 3; i++) {
          if (input.mouseX >= x0 + i * (cw + gap) && input.mouseX <= x0 + i * (cw + gap) + cw) pick = i + 1;
        }
      }
    }
    if (pick >= 1 && pick <= 3) {
      if (pickDraft(G, pick - 1, audio)) beginWave(G);
    }
    return;
  }
  if (G.state === 'gameover') {
    if (input.clicked || input.wasPressed('Enter')) {
      audio.unlock();
      startRun(G, G.seed + 1);
    }
  }
}

// Fixed-step loop: gameplay advances in exact 1/60s steps, so a run with
// the same seed and the same inputs always plays the same way.
let acc = 0;
let last = 0;
function frame(ts) {
  if (!last) last = ts;
  let dt = (ts - last) / 1000;
  last = ts;
  if (dt > 0.25) dt = 0.25;
  acc += dt;
  const STEP = 1 / 60;
  let n = 0;
  while (acc >= STEP && n < 5) {
    handleScreens();
    step(STEP);
    acc -= STEP;
    n++;
  }
  if (n === 5) acc = 0;
  draw();
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- Pose API: staged scenes for the screenshots. Every pose builds its
// scene from the run seed, so the same pose always renders the same frame.
function resetForPose(state) {
  startRun(G, 1337);
  G.state = state;
}

function stageBossFight() {
  // Wave 8, final Queen, phase 3: giant loop, 18 trapped sprites, combo ×7.
  // The loop is BIGGER than the Queen so the trapped ring reads against
  // the paper; the banner and cut warning are silenced for the shot so no
  // text collides with the boss nameplate anchored above her.
  G.wave = 8;
  beginWave(G);
  G.bannerLife = 0;
  G.bossCutWarning = 0;
  G.score = 284760;
  G.combo = 7;
  G.bestCombo = 9;
  G.lives = 3;
  G.boss.hp = 4;
  G.boss.cocoon = true; // phase 2: the cocoon shell shows in the cover
  G.boss.cocoonDone = true;
  G.boss.cocoonTrapped = 5;
  G.boss.x = 640;
  G.boss.y = 340;
  G.boss.homeX = 640;
  G.boss.homeY = 340;
  // Giant gold loop around the Queen: ellipse rx 460, ry 205.
  const pts = [];
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    pts.push({ x: 640 + Math.cos(a) * 460, y: 385 + Math.sin(a) * 205 });
  }
  const loop = { points: pts, area: 296000, cx: 640, cy: 385, tension: 0.58, trapped: 18, bites: 0, born: 0 };
  G.thread.loops = [loop];
  // 18 sprites trapped in the annulus between the Queen and the rim —
  // visible, not hidden behind her wings.
  G.sprites = [];
  const kinds = ['wisp', 'dart', 'gnawer', 'mothling'];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.3;
    const s = makeSprite(G, kinds[i % 4], 640 + Math.cos(a) * 418, 385 + Math.sin(a) * 186);
    s.trapped = true;
    s.loop = loop;
    G.sprites.push(s);
  }
  // Moth swarm ring outside the loop.
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.6;
    const m = makeSprite(G, 'mothling', 640 + Math.cos(a) * 520, 385 + Math.sin(a) * 235);
    G.sprites.push(m);
  }
  G.stats.trapped = 96;
  G.stats.biggestLoop = 18;
  G.stats.threadsCut = 7;
  G.stats.cinches = 11;
  G.stats.perfects = 6;
  G.stats.bossesFelled = 2;
  G.needle.x = 1015;
  G.needle.y = 520;
  input.mouseX = 1015;
  input.mouseY = 520;
}

window.__loom = {
  poseCover() {
    resetForPose('playing');
    stageBossFight();
  },
  poseTitle() {
    G.state = 'title';
    G.score = 0;
    G.wave = 1;
  },
  poseDraft() {
    resetForPose('draft');
    G.score = 142380;
    G.combo = 4;
    G.wave = 3;
    G.lives = 3;
    // Fixed offer for the shot: three recognisable weaves.
    G.draft = [WEAVES[1], WEAVES[3], WEAVES[12]];
    G.draftOffer = G.draft;
    G.draftPick = 0;
    G.state = 'draft';
  },
  poseEnd() {
    resetForPose('gameover');
    G.victory = true;
    G.score = 284760;
    G.combo = 0;
    G.bestCombo = 9;
    G.wave = 8;
    G.lives = 2;
    G.stats.trapped = 132;
    G.stats.biggestLoop = 18;
    G.stats.threadsCut = 7;
    G.stats.cinches = 14;
    G.stats.perfects = 8;
    G.stats.bossesFelled = 3;
    G.deathReason = '';
  },
  posePlay() {
    // Fresh run, title up: the playtest clicks centre to start it.
    G.state = 'title';
    G.score = 0;
    G.wave = 1;
    G.lives = 3;
    G.combo = 0;
  },
};
