// Game state: one plain object, created once, mutated by every system.
// window.__loomGame IS this object — the harness playtest reads its
// state / score / sprites / combo / thread.loops straight off it.
import { TUNE } from './config.js';
import { makeRng } from './rng.js';
import { LOOMS } from './data-looms.js';
import { BOSSES } from './data-bosses.js';
import { freshUpgrades } from './data-weaves.js';
import { spawnWaveSprites } from './sprites.js';

export function createGame(seed) {
  const G = {
    seed,
    rng: makeRng(seed),
    state: 'title', // title | playing | draft | gameover
    style: 'bold',
    score: 0,
    bestCombo: 0,
    combo: 0,
    lives: TUNE.livesStart,
    wave: 1,
    loom: LOOMS[0],
    sprites: [],
    boss: null, // live boss runtime object or null
    bossHp: 0,
    thread: {
      drawing: false,
      points: [], // {x, y} trail of the live thread
      loops: [], // closed loops: {points, area, tension, trapped, bites, born}
      spool: TUNE.spoolMax,
      threadHp: 1, // thread integrity: drains while a loop is chewed, snaps a spool at 0
    },
    upgrades: freshUpgrades(),
    draft: [], // 3 offered weaves
    draftPick: 0,
    particles: [],
    floats: [], // floating score text {x,y,text,life,color}
    stats: {
      trapped: 0, biggestLoop: 0, threadsCut: 0,
      cinches: 0, perfects: 0, bossesFelled: 0, bites: 0,
    },
    needle: { x: 640, y: 360, px: 640, py: 360 },
    mercy: 0, // seconds of bite immunity left
    spawnGrace: 0, // seconds after a run starts during which no bite lands
    waveAge: 0, // seconds since the current wave began (sprites wake slowly)
    shake: 0,
    time: 0,
    frame: 0,
    deathReason: '',
    victory: false,
    atelierLevel: 3, // permanent thread, earned across runs (meta layer)
    muted: false,
    banner: '', bannerLife: 0,
    bossCutWarning: 0, // seconds until the Queen's mass cut lands
    msg: '', msgLife: 0,
  };
  // Aliases the harness reads: weaves is the upgrade set, draftOffer is
  // the live draft (same array as draft, kept in sync by draft.js).
  G.weaves = G.upgrades;
  G.draftOffer = G.draft;
  return G;
}

export function startRun(G, seed) {
  G.seed = seed;
  G.rng = makeRng(seed);
  G.state = 'playing';
  G.score = 0;
  G.combo = 0;
  G.bestCombo = 0;
  G.lives = TUNE.livesStart;
  G.wave = 1;
  G.loom = LOOMS[0];
  G.sprites = [];
  G.boss = null;
  G.bossHp = 0;
  G.thread.drawing = false;
  G.thread.points = [];
  G.thread.loops = [];
  G.thread.threadHp = 1;
  G.thread.spool = TUNE.spoolMax + G.upgrades.spoolBonus;
  G.particles = [];
  G.floats = [];
  G.stats = { trapped: 0, biggestLoop: 0, threadsCut: 0, cinches: 0, perfects: 0, bossesFelled: 0, bites: 0 };
  G.mercy = 0;
  G.spawnGrace = 1.5;
  G.deathReason = '';
  G.victory = false;
  G.bossCutWarning = 0;
  beginWave(G);
}

export function beginWave(G) {
  const loom = LOOMS[G.wave - 1];
  G.loom = loom;
  G.waveAge = 0;
  G.sprites = spawnWaveSprites(G, loom);
  G.thread.loops = [];
  G.thread.points = [];
  G.thread.drawing = false;
  G.boss = null;
  G.bossHp = 0;
  if (loom.boss) {
    const def = BOSSES[loom.boss];
    G.boss = {
      def, hp: def.hp, maxHp: def.hp,
      x: 640, y: 300, homeX: 640, homeY: 300, vx: 0, vy: 0,
      cutTimer: def.cutEvery, swarmTimer: 4,
      cocoon: false, cocoonDone: false, cocoonNeed: def.key === 'moth-queen-3' ? 12 : 10,
      cocoonTrapped: 0, flash: 0, dive: 0,
    };
    G.bossHp = def.hp;
    G.banner = def.name + ' — ' + def.title;
    G.bannerLife = 2.6;
  } else {
    G.banner = 'LOOM ' + loom.n + ' — ' + loom.pattern.toUpperCase();
    G.bannerLife = 2.2;
  }
}

export function waveCleared(G) {
  if (G.boss) return G.boss.hp <= 0 && G.sprites.length === 0;
  return G.sprites.length === 0;
}

export function gradeFor(G) {
  const s = G.score;
  if (G.victory && s >= 200000) return 'S';
  if (s >= 150000) return 'A';
  if (s >= 80000) return 'B';
  if (s >= 30000) return 'C';
  return 'D';
}
