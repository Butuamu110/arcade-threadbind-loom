// Wild sprites and bosses for THREADBIND LOOM.
// A sprite wanders the playfield, flees the needle when it comes close,
// and chews any thread loop it touches. A boss is a big sprite with phases:
// each phase changes how it moves and what it does to the thread.
import { clamp, dist, randInt } from './random.js';
import { PLAY, SPRITES } from './config.js';

let nextId = 1;

export function makeSprite(rng, kind, wave) {
  const def = SPRITES[kind];
  const speed = def.speed * (1 + (wave - 1) * 0.07);
  const angle = rng() * Math.PI * 2;
  return {
    id: nextId++, kind, def,
    x: PLAY.x + 40 + rng() * (PLAY.w - 80),
    y: PLAY.y + 40 + rng() * (PLAY.h - 80),
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    speed,
    radius: def.radius,
    trapped: false,
    trappedIn: -1,
    biteTimer: 0,
    wobble: rng() * Math.PI * 2,
    wobbleSpeed: 1.5 + rng() * 2,
    flash: 0,
    // Fireflies blink; beetles charge in short bursts.
    chargeTimer: 1 + rng() * 2,
    charging: false,
  };
}

// Steer a sprite for one step (dt seconds). Sprites bounce off the field
// walls, flee the needle inside 90 px, and drift with a sine wobble.
export function stepSprite(s, dt, needleX, needleY, magnet) {
  s.wobble += s.wobbleSpeed * dt;
  const nd = dist(s.x, s.y, needleX, needleY);
  let ax = Math.cos(s.wobble) * 14;
  let ay = Math.sin(s.wobble * 0.8) * 14;
  if (nd < 90 && !s.trapped) {
    const away = 220 * (1 - nd / 90);
    ax += ((s.x - needleX) / Math.max(nd, 1)) * away;
    ay += ((s.y - needleY) / Math.max(nd, 1)) * away;
  }
  if (magnet && s.trappedIn >= 0) {
    ax += (640 - s.x) * 0.02;
    ay += (360 - s.y) * 0.02;
  }
  if (s.kind === 'beetle') {
    s.chargeTimer -= dt;
    if (s.chargeTimer <= 0) {
      s.charging = !s.charging;
      s.chargeTimer = s.charging ? 0.5 : 1.5;
    }
  }
  const mult = s.charging ? 1.8 : 1;
  s.vx = clamp(s.vx + ax * dt, -s.speed * mult, s.speed * mult);
  s.vy = clamp(s.vy + ay * dt, -s.speed * mult, s.speed * mult);
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  if (s.x < PLAY.x + s.radius) { s.x = PLAY.x + s.radius; s.vx = Math.abs(s.vx); }
  if (s.x > PLAY.x + PLAY.w - s.radius) { s.x = PLAY.x + PLAY.w - s.radius; s.vx = -Math.abs(s.vx); }
  if (s.y < PLAY.y + s.radius) { s.y = PLAY.y + s.radius; s.vy = Math.abs(s.vy); }
  if (s.y > PLAY.y + PLAY.h - s.radius) { s.y = PLAY.y + PLAY.h - s.radius; s.vy = -Math.abs(s.vy); }
  if (s.flash > 0) s.flash -= dt;
}

// Point-in-polygon test: is a sprite inside a closed thread loop?
export function pointInLoop(x, y, loop) {
  let inside = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const xi = loop[i].x, yi = loop[i].y;
    const xj = loop[j].x, yj = loop[j].y;
    if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

// --- Bosses ---------------------------------------------------------------

export function makeBoss(rng, def, wave) {
  return {
    id: nextId++, kind: 'boss', def,
    name: def.name,
    x: PLAY.x + PLAY.w / 2,
    y: PLAY.y + 110,
    vx: 30, vy: 0,
    speed: 42 + wave * 2,
    // R2: the Moth Queen is 1.5x her R1 size (56 -> 84) so her winged
    // silhouette dominates the cover; the other bosses keep their size.
    radius: def.id === 'moth-queen' ? 84 : 56,
    hp: def.hp,
    maxHp: def.hp,
    phase: 1,
    phases: def.phases,
    phaseNames: def.phaseNames,
    trapped: false,
    trappedIn: -1,
    cutTimer: 2.5,
    spawnTimer: 1.2,
    flash: 0,
    wobble: 0,
  };
}

// Boss movement per phase. Phase 1 drifts and calls a swarm; phase 2
// (Moth Queen) cuts thread in a radius; final phase cocoons and hardens.
export function stepBoss(b, dt, game) {
  b.wobble += dt;
  const phase = b.phase;
  if (b.name === 'MOTH QUEEN' && phase === 2) {
    b.cutTimer -= dt;
    if (b.cutTimer <= 0) {
      b.cutTimer = 2.5;
      game.cutThreadNear(b.x, b.y, 130);
    }
  }
  if (b.name === 'MOTH QUEEN' && phase === 1) {
    b.spawnTimer -= dt;
    if (b.spawnTimer <= 0) {
      b.spawnTimer = 3.0;
      game.spawnSprite('moth');
      game.spawnSprite('gnat');
    }
  }
  if (b.name === 'EMBER KING') {
    b.x += b.vx * dt * 1.6;
    if (b.x < PLAY.x + 60 || b.x > PLAY.x + PLAY.w - 60) b.vx = -b.vx;
    b.y = PLAY.y + 110 + Math.sin(b.wobble * 1.4) * 60;
  } else if (b.name === 'WISP MATRIARCH' && phase === 2) {
    b.x += Math.cos(b.wobble * 2.2) * 90 * dt;
    b.y += Math.sin(b.wobble * 3.1) * 70 * dt;
  } else {
    b.x += Math.cos(b.wobble * 0.9) * b.speed * dt;
    b.y += Math.sin(b.wobble * 1.3) * 26 * dt;
  }
  b.x = clamp(b.x, PLAY.x + b.radius, PLAY.x + PLAY.w - b.radius);
  b.y = clamp(b.y, PLAY.y + b.radius, PLAY.y + PLAY.h - b.radius);
  if (b.flash > 0) b.flash -= dt;
}

// Damage a boss; returns true when a phase breaks.
export function damageBoss(b, amount) {
  b.hp -= amount;
  b.flash = 0.25;
  if (b.hp <= 0) {
    if (b.phase < b.phases) {
      b.phase += 1;
      b.hp = b.maxHp;
      return 'phase';
    }
    return 'dead';
  }
  return 'hit';
}

export function spriteCountForWave(wave) {
  return Math.min(6 + wave * 2, 26);
}
