// Game state machine for THREADBIND LOOM.
// States: title → playing → draft → playing … → gameover. One fixed-seed
// run: the rng is created once per run, so the same inputs replay the same
// waves. Score, lives, wave and combo live here; rendering lives in
// render.js / hud.js / screens.js.
import { makeRng, clamp, dist, randInt } from './random.js';
import {
  FIELD, PLAY, RUN_SEED, START_LIVES, THREAD_MAX,
  loomForWave, bossForWave, pickSpriteKind, gradeFor,
} from './config.js';
import { makeSprite, stepSprite, makeBoss, stepBoss, damageBoss, spriteCountForWave } from './entities.js';
import {
  createThreadState, addThreadPoint, trapSpritesInLoop, cinchStep,
  chewLoop, releaseLoop, cutThreadNear as cutThreadNearLoop, loopArea, clampToPlay,
} from './threads.js';
import { createWeaveState, offerWeaves, applyWeave, cinchScoreFor } from './upgrades.js';
import { WEAVES } from './config.js';
import {
  sfxLoopClose, sfxCinch, sfxBite, sfxLoseLife, sfxDraft,
  sfxBoss, sfxWaveClear, toggleMute, startMusic, stopMusic,
} from './audio.js';

export const STATES = ['title', 'playing', 'draft', 'paused', 'gameover'];

export function createGame(style) {
  const game = {
    style: style || 'flat',
    state: 'title',
    rng: makeRng(RUN_SEED),
    score: 0,
    lives: START_LIVES,
    wave: 1,
    combo: 0,
    loom: loomForWave(1),
    sprites: [],
    boss: null,
    thread: createThreadState(),
    weaves: createWeaveState(),
    needleX: 640, needleY: 360,
    needleSpeed: 420,
    objectiveTotal: 6,
    objectiveDone: 0,
    draftOffer: [],
    draftHover: -1,
    popups: [],
    cinchFlash: 0,
    cinchingLoop: null,
    invulnerable: 0,
    stats: {
      wavesCleared: 0, bestWave: 1, spritesCinched: 0, bossesBroken: 0,
      bestCombo: 0, biggestLoop: 0, weavesDrafted: 0, loopsSnapped: 0,
      playSeconds: 0,
    },
    // Exposed for the screenshot harness only; the game never reads it.
    shot: null,
  };
  game.weaveById = function weaveById(id) {
    return WEAVES.find((w) => w.id === id) || null;
  };
  // Bosses call this to cut thread near them (Moth Queen phase 2).
  game.cutThreadNear = function cutThreadNearAt(x, y, radius) {
    cutThreadNear(game, x, y, radius);
  };
  return game;
}

function addPopup(game, x, y, text, color, size) {
  game.popups.push({ x, y, text, color: color || '#ffd94d', size: size || 18, life: 1.1, maxLife: 1.1 });
}

export function startRun(game) {
  game.rng = makeRng(RUN_SEED);
  game.score = 0;
  game.lives = START_LIVES;
  game.wave = 1;
  game.combo = 0;
  game.loom = loomForWave(1);
  game.sprites = [];
  game.boss = null;
  game.thread = createThreadState();
  game.weaves = createWeaveState();
  game.objectiveTotal = 6;
  game.objectiveDone = 0;
  game.popups = [];
  game.cinchingLoop = null;
  game.invulnerable = 0;
  game.stats = {
    wavesCleared: 0, bestWave: 1, spritesCinched: 0, bossesBroken: 0,
    bestCombo: 0, biggestLoop: 0, weavesDrafted: 0, loopsSnapped: 0,
    playSeconds: 0,
  };
  game.state = 'playing';
  startWave(game);
  startMusic();
}

function startWave(game) {
  onWaveStart(game);
  game.loom = loomForWave(game.wave);
  game.thread.loops = [];
  game.thread.points = [];
  game.cinchingLoop = null;
  const bossDef = bossForWave(game.wave);
  game.boss = bossDef ? makeBoss(game.rng, bossDef, game.wave) : null;
  if (game.boss) {
    sfxBoss();
    addPopup(game, 640, 200, '⚠ ' + bossDef.name + ' — ' + bossDef.phaseNames[0], '#e2603c', 26);
  }
  const n = spriteCountForWave(game.wave);
  for (let i = 0; i < n; i++) {
    game.sprites.push(makeSprite(game.rng, pickSpriteKind(game.rng, game.wave), game.wave));
  }
  game.objectiveTotal = Math.min(4 + game.wave, n);
  game.objectiveDone = 0;
  addPopup(game, 640, 150, 'WAVE ' + game.wave + ' — ' + game.loom.season + ' ' + game.loom.pattern, '#8fe3bd', 22);
}

export function spawnSprite(game, kind) {
  game.sprites.push(makeSprite(game.rng, kind, game.wave));
}

export function cutThreadNear(game, x, y, radius) {
  const cut = cutThreadNearLoop(game.thread, x, y, radius);
  if (cut > 0) {
    addPopup(game, x, y, 'THREAD CUT!', '#e2603c', 20);
    sfxBite();
  }
}

function loseLife(game, reason) {
  if (game.invulnerable > 0) return;
  game.lives -= 1;
  game.invulnerable = 2;
  game.combo = 0;
  game.thread = createThreadState();
  game.thread.threadHp = THREAD_MAX;
  game.cinchingLoop = null;
  for (const s of game.sprites) { s.trapped = false; s.trappedIn = -1; }
  if (game.boss) { game.boss.trapped = false; game.boss.trappedIn = -1; }
  sfxLoseLife();
  addPopup(game, 640, 300, reason + ' — SPOOL LOST!', '#e2603c', 26);
  if (game.lives <= 0) {
    game.state = 'gameover';
    stopMusic();
  }
}

function finishCinch(game, loop) {
  const area = loopArea(loop.points);
  const caught = game.sprites.filter((s) => s.trappedIn === loop.id);
  const bossCaught = game.boss && game.boss.trappedIn === loop.id ? game.boss : null;
  let gained = 0;
  game.weaves.cinchCount += 1;
  for (const s of caught) {
    const pts = cinchScoreFor(s, area, game.combo, game.weaves);
    gained += pts;
    game.stats.spritesCinched += 1;
    game.objectiveDone += 1;
  }
  game.sprites = game.sprites.filter((s) => s.trappedIn !== loop.id);
  if (caught.length > game.stats.biggestLoop) game.stats.biggestLoop = caught.length;
  if (bossCaught) {
    const result = damageBoss(bossCaught, game.weaves.cocoonBreaker ? 2 : 1);
    if (result === 'phase') {
      gained += 1000;
      addPopup(game, bossCaught.x, bossCaught.y - 60, 'PHASE BROKEN! +1000', '#c9b8ff', 24);
      bossCaught.trapped = false;
      bossCaught.trappedIn = -1;
    } else if (result === 'dead') {
      gained += bossCaught.def.value;
      game.stats.bossesBroken += 1;
      addPopup(game, bossCaught.x, bossCaught.y, bossCaught.name + ' SHATTERED! +' + bossCaught.def.value, '#ffd94d', 28);
      game.boss = null;
    } else {
      gained += 250;
      bossCaught.trapped = false;
      bossCaught.trappedIn = -1;
    }
  }
  game.score += gained;
  game.combo += 1 + game.weaves.comboBonus;
  if (game.combo > game.stats.bestCombo) game.stats.bestCombo = game.combo;
  game.cinchFlash = 0.6;
  sfxCinch(game.combo);
  const c = { x: 640, y: 300 };
  if (caught.length > 0 || bossCaught) {
    addPopup(game, c.x, c.y, '+' + gained + '  ·  x' + game.combo + ' COMBO', '#ffd94d', 24);
  }
  releaseLoop(loop, game.sprites, game.boss);
  game.thread.loops = game.thread.loops.filter((l) => l.id !== loop.id);
  game.cinchingLoop = null;
  checkWaveClear(game);
}

function checkWaveClear(game) {
  if (game.sprites.length === 0 && !game.boss && game.state === 'playing') {
    game.stats.wavesCleared += 1;
    if (game.wave > game.stats.bestWave) game.stats.bestWave = game.wave;
    sfxWaveClear();
    game.state = 'draft';
    game.draftOffer = offerWeaves(game.rng, game.weaves);
    game.draftHover = -1;
  }
}

function pickDraft(game, index) {
  const weave = game.draftOffer[index];
  if (!weave) return;
  applyWeave(game.weaves, weave);
  game.stats.weavesDrafted += 1;
  if (weave.id === 'spare-spool') game.lives = Math.min(5, game.lives + 1);
  sfxDraft();
  game.wave += 1;
  game.state = 'playing';
  startWave(game);
}

function tryCinch(game) {
  if (game.cinchingLoop) return;
  // Cinch the loop holding the most sprites (oldest first on ties).
  let best = null, bestCount = -1;
  for (const loop of game.thread.loops) {
    const n = game.sprites.filter((s) => s.trappedIn === loop.id).length
      + (game.boss && game.boss.trappedIn === loop.id ? 1 : 0);
    if (n > bestCount) { bestCount = n; best = loop; }
  }
  if (best && bestCount > 0) {
    game.cinchingLoop = best;
  } else if (best) {
    // Empty loop: just dissolve it with a soft pop.
    game.thread.loops = game.thread.loops.filter((l) => l.id !== best.id);
  }
}

export function updateGame(game, input, dt) {
  // Global keys work in every state.
  if (input.wasPressed('m')) toggleMute();
  if (input.wasPressed('r') && game.state !== 'title') { startRun(game); return; }
  if (input.wasPressed('p') && (game.state === 'playing' || game.state === 'paused')) {
    game.state = game.state === 'playing' ? 'paused' : 'playing';
  }

  if (game.state === 'title') {
    if (input.wasPressed('enter') || input.mouseClicked) startRun(game);
    return;
  }
  if (game.state === 'gameover') {
    if (input.wasPressed('enter') || input.mouseClicked) startRun(game);
    return;
  }
  if (game.state === 'paused') return;

  if (game.state === 'draft') {
    // Hover highlight follows the mouse; click or 1-4 picks.
    const cardW = 280, gap = 24;
    const totalW = game.draftOffer.length * cardW + (game.draftOffer.length - 1) * gap;
    const startX = 640 - totalW / 2;
    game.draftHover = -1;
    for (let i = 0; i < game.draftOffer.length; i++) {
      const x = startX + i * (cardW + gap);
      if (input.mouseX >= x && input.mouseX <= x + cardW && input.mouseY >= 220 && input.mouseY <= 520) {
        game.draftHover = i;
        if (input.mouseClicked) { pickDraft(game, i); return; }
      }
    }
    for (let i = 0; i < game.draftOffer.length; i++) {
      if (input.wasPressed(String(i + 1))) { pickDraft(game, i); return; }
    }
    return;
  }

  // ---- playing ----
  game.stats.playSeconds += dt;
  if (game.invulnerable > 0) game.invulnerable -= dt;
  if (game.cinchFlash > 0) game.cinchFlash -= dt;
  for (const p of game.popups) { p.life -= dt; p.y -= 24 * dt; }
  game.popups = game.popups.filter((p) => p.life > 0);

  // Needle follows the mouse; arrow keys nudge it for keyboard play.
  const target = clampToPlay(input.mouseX, input.mouseY);
  game.needleX = target.x;
  game.needleY = target.y;
  const keySpeed = game.needleSpeed * game.weaves.needleSpeed * dt;
  if (input.keys['arrowleft']) game.needleX -= keySpeed;
  if (input.keys['arrowright']) game.needleX += keySpeed;
  if (input.keys['arrowup']) game.needleY -= keySpeed;
  if (input.keys['arrowdown']) game.needleY += keySpeed;
  const clamped = clampToPlay(game.needleX, game.needleY);
  game.needleX = clamped.x;
  game.needleY = clamped.y;

  // Lay thread while the left button is held.
  if (input.mouseDown) {
    if (!game.thread.laying) { game.thread.laying = true; game.thread.points = []; }
    const loop = addThreadPoint(game.thread, game.needleX, game.needleY, game.weaves.loopCapacityBonus);
    if (loop) {
      const caught = trapSpritesInLoop(loop, game.sprites, game.boss);
      if (caught.length > 0) {
        sfxLoopClose();
        addPopup(game, game.needleX, game.needleY - 20, 'LOOP CLOSED — ' + caught.length + ' TRAPPED!', '#8fe3bd', 18);
      }
    }
  } else {
    game.thread.laying = false;
  }

  // Cinch on SPACE or right click.
  if (input.wasPressed(' ') || input.mouseRightClicked) tryCinch(game);

  // Active cinch shrinks its loop until it pops.
  if (game.cinchingLoop) {
    const loop = game.cinchingLoop;
    const done = cinchStep(loop, game.sprites, game.boss, dt, 1.6 * game.weaves.cinchSpeed);
    if (done) finishCinch(game, loop);
  }

  // Sprites move; trapped ones chew their loop.
  const balm = game.weaves.balmWaves > 0;
  for (const s of game.sprites) {
    if (!s.trapped) stepSprite(s, dt, game.needleX, game.needleY, game.weaves.magnet);
  }
  if (game.boss) stepBoss(game.boss, dt, game);

  // Chewing: any loop whose HP hits zero snaps open.
  for (const loop of game.thread.loops.slice()) {
    if (loop === game.cinchingLoop) continue;
    if (chewLoop(loop, game.sprites, game.boss, dt, balm)) {
      releaseLoop(loop, game.sprites, game.boss);
      game.thread.loops = game.thread.loops.filter((l) => l.id !== loop.id);
      game.stats.loopsSnapped += 1;
      game.thread.threadHp = Math.max(0, game.thread.threadHp - 15);
      sfxBite();
      addPopup(game, game.needleX, game.needleY - 30, 'THREAD SNAPPED!', '#e2603c', 18);
    }
  }

  // Global spool drains while anything chews, regrows otherwise. Chewing
  // drains faster than regrowth, so a spool under sustained bites runs out.
  const chewing = game.thread.loops.some((loop) =>
    game.sprites.some((s) => s.trappedIn === loop.id));
  game.thread.threadHp = clamp(
    game.thread.threadHp + (chewing ? -8 * dt : 4 * dt), 0, THREAD_MAX + game.weaves.threadHpBonus);
  if (game.thread.threadHp <= 0) {
    loseLife(game, 'THE THREAD GAVE OUT');
    return;
  }

  // Boss touching the needle costs a spool.
  if (game.boss && dist(game.boss.x, game.boss.y, game.needleX, game.needleY) < game.boss.radius + 14) {
    loseLife(game, 'THE ' + game.boss.name + ' STRUCK THE NEEDLE');
    return;
  }

  // Balm wears off one wave at a time (checked at wave start instead).
  if (game.state === 'playing' && game.sprites.length === 0 && !game.boss) {
    checkWaveClear(game);
  }
}

// Called by startWave's successor: decrement balm when a new wave begins.
export function onWaveStart(game) {
  if (game.weaves.balmWaves > 0) game.weaves.balmWaves -= 1;
}

export { gradeFor };
