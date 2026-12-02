// Static configuration for THREADBIND LOOM: palette, field size, looms,
// weaves (draftable upgrades), bosses and grade bands. No logic lives here,
// only data the game reads. Everything is fixed so a run is deterministic.
import { randPick } from './random.js';

export const FIELD = { w: 1280, h: 720 };
export const PLAY = { x: 150, y: 96, w: 980, h: 520 };
export const RUN_SEED = 20261202;
export const START_LIVES = 3;
export const THREAD_MAX = 100;

// Deep midnight-teal + cream on black ink; gold thread is the reading line.
// R2 challenger palette: the cloth went dark and saturated so the sprites
// (also saturated, thick ink outlines) punch off it instead of washing out.
export const PALETTE = {
  ink: '#050807',
  ink2: '#0a120d',
  jade: '#12c978',
  jadeDeep: '#0a5c38',
  jadePale: '#5ff5b0',
  cream: '#fff3d6',
  creamDim: '#cbbd97',
  gold: '#ffb300',
  goldHot: '#ffe14d',
  ember: '#ff3d1e',
  violet: '#8b3dff',
  moth: '#b26bff',
};

// 4 weaving seasons x 2 patterns = 8 looms. Each loom is a realm the run
// travels through; the loom changes the field tint and the sprite mix.
export const LOOMS = [
  { id: 'spring-plain', season: 'SPRING', pattern: 'PLAIN WEAVE', tint: '#2fae7d', note: 'soft sprites, gentle drift' },
  { id: 'spring-twill', season: 'SPRING', pattern: 'TWILL WEAVE', tint: '#5ec98f', note: 'quick sprites, diagonal runs' },
  { id: 'summer-plain', season: 'SUMMER', pattern: 'PLAIN WEAVE', tint: '#e8b93c', note: 'bright swarm, bold bites' },
  { id: 'summer-twill', season: 'SUMMER', pattern: 'TWILL WEAVE', tint: '#e2a63a', note: 'hot sprites, fast cinch' },
  { id: 'autumn-plain', season: 'AUTUMN', pattern: 'PLAIN WEAVE', tint: '#e2603c', note: 'heavy sprites, slow turns' },
  { id: 'autumn-twill', season: 'AUTUMN', pattern: 'TWILL WEAVE', tint: '#c96a3c', note: 'ember moths, thread burn' },
  { id: 'winter-plain', season: 'WINTER', pattern: 'PLAIN WEAVE', tint: '#8fc7e8', note: 'cold sprites, frozen thread' },
  { id: 'winter-twill', season: 'WINTER', pattern: 'TWILL WEAVE', tint: '#9a6ee8', note: 'queen country, violet swarm' },
];

// Sprite kinds. value = base points when cinched. bite = thread damage per
// second while chewing a loop. speed = pixels per second at wave 1.
export const SPRITES = {
  firefly: { name: 'FIREFLY', value: 100, bite: 0, speed: 46, radius: 17, color: '#ffe600' },
  moth: { name: 'MOTH', value: 200, bite: 2, speed: 58, radius: 22, color: '#b26bff' },
  beetle: { name: 'BEETLE', value: 350, bite: 6, speed: 34, radius: 26, color: '#ff3d1e' },
  wisp: { name: 'WISP', value: 500, bite: 4, speed: 74, radius: 20, color: '#00ffa3' },
  gnat: { name: 'GNAT', value: 60, bite: 1, speed: 88, radius: 13, color: '#ffffff' },
};

// 15 draftable weaves. Each draft offers 3; the player takes 1.
export const WEAVES = [
  { id: 'double-thread', name: 'DOUBLE THREAD', desc: 'Two threads at once: loops close twice as fast.', tag: 'SPEED' },
  { id: 'steel-knot', name: 'STEEL KNOT', desc: 'Thread HP +60. Bites barely scratch it.', tag: 'ARMOR' },
  { id: 'snare-net', name: 'SNARE NET', desc: 'Loops hold +4 sprites before they strain.', tag: 'CAPACITY' },
  { id: 'lightning-needle', name: 'LIGHTNING NEEDLE', desc: 'Needle moves 35% faster. Cinch is instant.', tag: 'SPEED' },
  { id: 'golden-silk', name: 'GOLDEN SILK', desc: 'All cinch scores +25%. Gold thread, gold pay.', tag: 'SCORE' },
  { id: 'wide-loom', name: 'WIDE LOOM', desc: 'Playfield grows wider. Room for giant loops.', tag: 'FIELD' },
  { id: 'spare-spool', name: 'SPARE SPOOL', desc: '+1 life, right now. A spool in reserve.', tag: 'LIFE' },
  { id: 'moth-balm', name: 'MOTH BALM', desc: 'Moths stop biting for 2 waves. Sweet calm.', tag: 'CALM' },
  { id: 'echo-loop', name: 'ECHO LOOP', desc: 'Every cinch echoes: +1 combo step, free.', tag: 'COMBO' },
  { id: 'iron-cinch', name: 'IRON CINCH', desc: 'Cinch crushes beetles for double points.', tag: 'SCORE' },
  { id: 'quick-fingers', name: 'QUICK FINGERS', desc: 'Draft offers 4 weaves instead of 3.', tag: 'DRAFT' },
  { id: 'thread-magnet', name: 'THREAD MAGNET', desc: 'Sprites near a loop drift into it.', tag: 'PULL' },
  { id: 'cocoon-breaker', name: 'COCOON BREAKER', desc: 'Boss cocoons crack in half the time.', tag: 'BOSS' },
  { id: 'lucky-shuttle', name: 'LUCKY SHUTTLE', desc: 'Every 5th cinch pays triple. Shuttle luck.', tag: 'SCORE' },
  { id: 'deep-weave', name: 'DEEP WEAVE', desc: 'Loops may hold a boss phase inside them.', tag: 'BOSS' },
];

// Bosses, one per season block. Moth Queen has 3 phases; the other two
// are single-phase brutes that guard the later looms.
export const BOSSES = [
  { id: 'moth-queen', name: 'MOTH QUEEN', phases: 3, hp: 9, value: 5000, color: '#b26bff',
    phaseNames: ['SWARM CALL', 'THREAD CUT', 'COCOON'] },
  { id: 'ember-beetle-king', name: 'EMBER KING', phases: 1, hp: 12, value: 8000, color: '#ff3d1e',
    phaseNames: ['EMBER CHARGE'] },
  { id: 'winter-wisp-matriarch', name: 'WISP MATRIARCH', phases: 2, hp: 10, value: 12000, color: '#00c2ff',
    phaseNames: ['FROST VEIL', 'SHATTER'] },
];

// Grade bands on final score.
export function gradeFor(score) {
  if (score >= 150000) return 'S';
  if (score >= 100000) return 'A';
  if (score >= 60000) return 'B';
  if (score >= 30000) return 'C';
  if (score >= 12000) return 'D';
  return 'E';
}

// Loom for a given wave: seasons rotate every 2 waves.
export function loomForWave(wave) {
  return LOOMS[(Math.floor((wave - 1) / 2)) % LOOMS.length];
}

// Boss wave every 4th wave; boss index cycles through the three bosses.
export function bossForWave(wave) {
  if (wave % 4 !== 0) return null;
  return BOSSES[(Math.floor(wave / 4) - 1) % BOSSES.length];
}

// Sprite mix weights for a wave (heavier kinds appear later).
export function spriteMixForWave(wave) {
  const table = [
    ['firefly', 5], ['gnat', 4], ['moth', 3], ['beetle', 2], ['wisp', 1],
  ];
  if (wave >= 5) table[3][1] = 4;
  if (wave >= 7) table[4][1] = 3;
  if (wave >= 9) table[2][1] = 5;
  return table;
}

export function pickSpriteKind(rng, wave) {
  const mix = spriteMixForWave(wave);
  let total = 0;
  for (const entry of mix) total += entry[1];
  let roll = rng() * total;
  for (const entry of mix) {
    roll -= entry[1];
    if (roll <= 0) return entry[0];
  }
  return randPick(rng, ['firefly', 'moth']);
}
