// Draft weaves for THREADBIND LOOM: the upgrade pool, the draft offer,
// and the per-weave effects the game reads. A draft happens after every
// wave that is not a boss wave; the player picks 1 of 3 (or 4 with
// QUICK FINGERS). Effects are flags on the run state, applied in game.js.
import { WEAVES } from './config.js';
import { randShuffle } from './random.js';

// Fresh run state for weave effects. Every flag starts at its base value.
export function createWeaveState() {
  return {
    owned: [],               // weave ids taken, in order
    threadHpBonus: 0,
    loopCapacityBonus: 0,
    needleSpeed: 1,
    cinchSpeed: 1,
    scoreMult: 1,
    beetleMult: 1,
    comboBonus: 0,
    balmWaves: 0,            // waves left where moths do not bite
    draftSize: 3,
    magnet: false,
    cocoonBreaker: false,
    deepWeave: false,
    luckyShuttle: false,
    cinchCount: 0,
  };
}

// Offer `size` weaves the run does not own yet, shuffled by the run rng.
export function offerWeaves(rng, weaveState) {
  const pool = WEAVES.filter((w) => !weaveState.owned.includes(w.id));
  const shuffled = randShuffle(rng, pool);
  return shuffled.slice(0, weaveState.draftSize);
}

// Apply a weave's effect to the run state. Returns a one-line summary.
export function applyWeave(weaveState, weave) {
  weaveState.owned.push(weave.id);
  switch (weave.id) {
    case 'double-thread': weaveState.cinchSpeed += 1; break;
    case 'steel-knot': weaveState.threadHpBonus += 60; break;
    case 'snare-net': weaveState.loopCapacityBonus += 4; break;
    case 'lightning-needle': weaveState.needleSpeed += 0.35; weaveState.cinchSpeed += 0.5; break;
    case 'golden-silk': weaveState.scoreMult += 0.25; break;
    case 'wide-loom': break; // field widening is visual only in this build
    case 'spare-spool': break; // life is granted by game.js on take
    case 'moth-balm': weaveState.balmWaves += 2; break;
    case 'echo-loop': weaveState.comboBonus += 1; break;
    case 'iron-cinch': weaveState.beetleMult = 2; break;
    case 'quick-fingers': weaveState.draftSize = 4; break;
    case 'thread-magnet': weaveState.magnet = true; break;
    case 'cocoon-breaker': weaveState.cocoonBreaker = true; break;
    case 'lucky-shuttle': weaveState.luckyShuttle = true; break;
    case 'deep-weave': weaveState.deepWeave = true; break;
    default: break;
  }
  return weave.name + ' woven in.';
}

// Score for cinching one trapped sprite. Loop area pays for risk: a big
// loop is slow to cinch and easy to bite, so it pays more per sprite.
export function cinchScoreFor(sprite, loopAreaPx, combo, weaveState) {
  const areaBonus = 1 + Math.min(loopAreaPx / 60000, 2);
  let value = sprite.def.value * areaBonus * (1 + combo * 0.15);
  if (sprite.kind === 'beetle') value *= weaveState.beetleMult;
  value *= weaveState.scoreMult;
  if (weaveState.luckyShuttle && weaveState.cinchCount > 0 && weaveState.cinchCount % 5 === 0) {
    value *= 3;
  }
  return Math.round(value);
}
