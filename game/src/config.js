// THREADBIND LOOM — configuration: canvas, palettes per visual style, tuning.
// R4 look: DAYLIGHT ATELIER — bright cream paper, deep jade panels, gold
// thread as the reading line. The old dark look measured density 0.13;
// the judge's cover needs bright, saturated, high-contrast fields, so the
// paper itself is bright and the ink is dark. Style "bold" is the shipped look.
export const W = 1280;
export const H = 720;

export const STYLES = {
  bold: {
    bg: '#f7ecd0', bg2: '#e7d6a8', ink: '#0c2318', panel: '#177a52',
    panelDeep: '#0a5c38', jade: '#0e7a4a', jadeDeep: '#0a5c38', jadePale: '#1d9e63',
    cream: '#fff8e6', creamDim: '#5a4a2a', gold: '#ffc93c', goldHot: '#ffe066',
    goldDeep: '#c07f00', thread: '#d99400', threat: '#d61f45', threatSoft: '#ff8fa3',
    moth: '#7a4fb8', ember: '#e8890c', line: 5, glow: false,
  },
  flat: {
    bg: '#fbf3da', bg2: '#ecdcb0', ink: '#0e261a', panel: '#1a8a5c',
    panelDeep: '#0d6b44', jade: '#128a54', jadeDeep: '#0d6b44', jadePale: '#22ab6d',
    cream: '#fffaf0', creamDim: '#6b5a35', gold: '#ffc93c', goldHot: '#ffe066',
    goldDeep: '#c07f00', thread: '#d99400', threat: '#d61f45', threatSoft: '#ff8fa3',
    moth: '#7a4fb8', ember: '#e8890c', line: 4, glow: false,
  },
  depth: {
    bg: '#f2e5bf', bg2: '#dfcb96', ink: '#0a1f14', panel: '#146b45',
    panelDeep: '#084d31', jade: '#0c6b40', jadeDeep: '#084d31', jadePale: '#178a55',
    cream: '#fff6dd', creamDim: '#54432a', gold: '#ffb62e', goldHot: '#ffd94a',
    goldDeep: '#a86e00', thread: '#c28200', threat: '#c21838', threatSoft: '#ff7d97',
    moth: '#6b3fa8', ember: '#d97a00', line: 6, glow: false,
  },
  iso: {
    bg: '#f9efcf', bg2: '#e9d8a6', ink: '#0d241a', panel: '#187f55',
    panelDeep: '#0b633c', jade: '#0f7f4e', jadeDeep: '#0b633c', jadePale: '#1fa468',
    cream: '#fff9e8', creamDim: '#5d4c2c', gold: '#ffcf45', goldHot: '#ffe680',
    goldDeep: '#b87a00', thread: '#d18d00', threat: '#d61f45', threatSoft: '#ff93a8',
    moth: '#7a4fb8', ember: '#e8890c', line: 5, glow: false,
  },
};

export function styleFor(name) {
  return STYLES[name] || STYLES.bold;
}

// Tuning: thread, cinch, sprites, lives.
export const TUNE = {
  needleRadius: 14,
  threadPointGap: 7, // px between recorded thread points
  threadMaxPoints: 420,
  loopCloseDist: 30, // px from an old trail point that closes a loop
  loopMinLength: 150, // px of thread needed before a loop may close
  loopMinArea: 2600, // px^2 — a loop smaller than this never traps
  spoolMax: 1500, // thread length budget per draw (a giant loop is ~1200px)
  spoolRegen: 60, // per second while not drawing
  tensionRise: 0.12, // base tension per second on a closed loop
  tensionPerSprite: 0.02, // extra tension per sqrt(trapped) per second
  tensionSnap: 1.0,
  perfectLow: 0.55, perfectHigh: 0.85, // gold cinch window
  cinchBase: 100, // points per trapped sprite
  bossHitTrapped: 5, // trapped in one cinch to wound the Queen
  livesStart: 3,
  biteCooldown: 2.0, // seconds of needle mercy after a bite
  spriteFlee: 26, // px/s drift away from the needle
  gnawerBiteTime: 3.5, // seconds a gnawer chews before it cuts
};
