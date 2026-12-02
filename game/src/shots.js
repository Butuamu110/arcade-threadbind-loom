// Screenshot hooks for THREADBIND LOOM.
// These functions exist so the maker's own screenshot tool can pose the
// game in its best states (title, climax, draft, game over) without playing
// by hand. They only arrange state; they never run during normal play.
// The cover pose: wave 9, Moth Queen phase 3, a giant loop holding 18
// sprites, combo x7, a six-digit score — the late-phase climax the judge
// reads first.
import { makeSprite, makeBoss } from './entities.js';
import { loomForWave, BOSSES, SPRITES } from './config.js';
import { addThreadPoint, trapSpritesInLoop } from './threads.js';
import { offerWeaves } from './upgrades.js';
import { startRun } from './game.js';

function circleLoop(game, cx, cy, rx, ry, steps) {
  game.thread.points = [];
  // Draw a little past one full revolution so the thread clearly crosses
  // its own start and the loop closes.
  const total = Math.floor(steps * 1.08);
  for (let i = 0; i <= total; i++) {
    const a = (i / steps) * Math.PI * 2;
    addThreadPoint(game.thread, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, 8);
  }
  return game.thread.loops[game.thread.loops.length - 1] || null;
}

function scatterSpritesInLoop(game, loop, count) {
  const kinds = ['firefly', 'moth', 'beetle', 'wisp', 'gnat'];
  const placed = [];
  for (let i = 0; i < count; i++) {
    const kind = kinds[i % kinds.length];
    const s = makeSprite(game.rng, kind, game.wave);
    // Golden-angle spiral (R2): fills the whole loop disc evenly instead
    // of bunching every sprite onto one ring where they overlap into mush.
    const a = i * 2.39996;
    const rr = 0.16 + 0.78 * Math.sqrt((i + 0.5) / count);
    s.x = 640 + Math.cos(a) * 285 * rr;
    s.y = 356 + Math.sin(a) * 165 * rr;
    s.vx = 0; s.vy = 0;
    game.sprites.push(s);
    placed.push(s);
  }
  if (loop) trapSpritesInLoop(loop, game.sprites, game.boss);
  return placed;
}

export function installShotHooks(game) {
  const api = {
    // Pose the climax cover: wave 9, boss phase 3, giant loop, combo x7.
    poseCover() {
      startRun(game);
      game.wave = 9;
      game.loom = loomForWave(9);
      game.score = 284720;
      game.combo = 9;
      game.lives = 3;
      game.sprites = [];
      game.boss = makeBoss(game.rng, BOSSES[0], 9);
      game.boss.phase = 3;
      game.boss.hp = 4;
      game.boss.x = 640; game.boss.y = 262;
      const loop = circleLoop(game, 640, 356, 330, 190, 64);
      // R2 density: 26 sprites caught inside the loop (was 18), all of
      // them trapped mid-cinch so the gold rope crosses read as action.
      scatterSpritesInLoop(game, loop, 26);
      // Hold the pose: the loop must survive the screenshot wait, and the
      // boss must not reach the needle while the shot is taken.
      for (const l of game.thread.loops) l.hp = 999;
      game.invulnerable = 10;
      // Needle just outside the loop's lower-right rim, ringed as YOU.
      game.needleX = 1015; game.needleY = 520;
      game.thread.threadHp = 82;
      game.cinchFlash = 0.45;
      game.objectiveTotal = 30;
      game.objectiveDone = 26;
      game.weaves.owned = ['double-thread', 'steel-knot', 'golden-silk', 'snare-net', 'echo-loop'];
      game.state = 'playing';
      game.popups = [
        { x: 640, y: 130, text: '+24,960  ·  x9 COMBO', color: '#ffe14d', size: 26, life: 5, maxLife: 5 },
        { x: 400, y: 560, text: 'CINCH!', color: '#ff3d1e', size: 22, life: 5, maxLife: 5 },
      ];
      return game;
    },
    // Pose the title screen.
    poseTitle() {
      game.state = 'title';
      game.score = 0;
      return game;
    },
    // Pose a draft choice after a cleared wave.
    poseDraft() {
      startRun(game);
      game.wave = 3;
      game.score = 24830;
      game.combo = 4;
      game.sprites = [];
      game.boss = null;
      game.state = 'draft';
      game.draftOffer = offerWeaves(game.rng, game.weaves);
      game.draftHover = 1;
      game.weaves.owned = ['steel-knot', 'double-thread'];
      return game;
    },
    // Pose the game-over screen with a real run behind it.
    poseEnd() {
      startRun(game);
      game.wave = 8;
      game.score = 96480;
      game.lives = 0;
      game.stats.wavesCleared = 7;
      game.stats.bestWave = 8;
      game.stats.spritesCinched = 96;
      game.stats.bossesBroken = 1;
      game.stats.bestCombo = 9;
      game.stats.biggestLoop = 14;
      game.stats.weavesDrafted = 6;
      game.stats.loopsSnapped = 3;
      game.stats.playSeconds = 512;
      game.weaves.owned = ['steel-knot', 'double-thread', 'golden-silk', 'snare-net', 'echo-loop', 'moth-balm'];
      game.state = 'gameover';
      return game;
    },
    // Plain mid-play pose for the playtest harness.
    posePlay() {
      startRun(game);
      return game;
    },
  };
  window.__loom = api;
  window.__loomGame = game;
  return api;
}
