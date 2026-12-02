// Moth Queen: the boss. She hovers centre-field, drifts side to side, and
// runs a readable attack clock: swarm call, then a telegraphed MASS CUT
// (a red warning bar counts it down; every open loop is shredded when it
// lands), then — at low HP — a COCOON phase where she cannot be wounded
// until enough mothlings are trapped and cinched. Her nameplate is drawn
// ANCHORED to her body, never floating free.
import { TUNE } from './config.js';
import { spawnMothling, addFloat, releaseLoop } from './sprites.js';
import { bossPhase } from './data-bosses.js';

export function stepBoss(G, dt, audio) {
  const b = G.boss;
  if (!b) return;
  if (b.flash > 0) b.flash -= dt;
  const phase = bossPhase(b.def, b.hp);
  b.phaseText = phase.text;
  // Slow centre drift around her home; a dive in phase 3.
  b.dive = Math.max(0, b.dive - dt);
  const targetX = b.homeX + Math.sin(G.time * 0.45) * 120;
  b.x += (targetX - b.x) * Math.min(1, dt * 0.9);
  b.y = b.homeY + Math.sin(G.time * 0.8) * 18 + (b.dive > 0 ? Math.sin(G.time * 9) * 10 : 0);
  if (phase.text.includes('dives') && b.dive <= 0 && G.rng.chance(dt * 0.25)) {
    b.dive = 0.9;
  }
  // Swarm call: mothlings join the fight.
  b.swarmTimer -= dt;
  if (b.swarmTimer <= 0) {
    b.swarmTimer = 6;
    const n = b.cocoon ? 2 : Math.min(b.def.swarm, 4);
    for (let i = 0; i < n; i++) spawnMothling(G, b);
    addFloat(G, b.x, b.y - 200, 'THE SWARM COMES', '#7a4fb8');
  }
  // Cocoon at the phase-2 threshold, once per fight.
  if (!b.cocoon && !b.cocoonDone && b.hp <= Math.ceil(b.def.hp * 0.55) && b.def.hp >= 5) {
    b.cocoon = true;
    b.cocoonDone = true;
    b.cocoonTrapped = 0;
    addFloat(G, b.x, b.y - 200, 'COCOON! TRAP ' + b.cocoonNeed + ' MOTHS TO CRACK IT', '#c07f00');
    if (audio) audio.boss();
  }
  // Mass cut: telegraph, then shred every open loop.
  if (!b.cocoon) {
    b.cutTimer -= dt;
    if (b.cutTimer <= 2 && b.cutTimer > 0) G.bossCutWarning = b.cutTimer;
    else G.bossCutWarning = 0;
    if (b.cutTimer <= 0) {
      b.cutTimer = b.def.cutEvery;
      massCut(G, audio);
    }
  } else {
    G.bossCutWarning = 0;
  }
}

function massCut(G, audio) {
  const loops = [...G.thread.loops];
  if (loops.length === 0) {
    addFloat(G, 640, 180, 'MASS CUT — NO LOOPS TO SHRED', '#d61f45');
    return;
  }
  for (const loop of loops) {
    G.stats.threadsCut += 1;
    releaseLoop(G, loop, true);
  }
  G.msg = 'MASS CUT! THE QUEEN SHREDDED EVERY LOOP!';
  G.msgLife = 1.8;
  G.shake = 12;
  if (audio) audio.snap();
  addFloat(G, 640, 180, 'MASS CUT!', '#d61f45');
}
