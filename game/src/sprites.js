// Sprites: the wild things — definitions, spawning, movement and bites.
// Four kinds, each with a readable behaviour: wisp drifts, dart flees fast,
// gnawer chews the thread, mothling swarms the Queen. They flee the needle
// slowly enough that a drawn loop catches them, fast enough that a lazy
// loop catches nothing. Gnawers chew a loop open; a chewed loop snaps.
import { TUNE, W, H } from './config.js';

export const SPRITE_DEFS = {
  wisp:    { r: 15, speed: 34, score: 100, color: '#0e7a4a', rim: '#0a5c38', teeth: false },
  dart:    { r: 12, speed: 74, score: 150, color: '#e8890c', rim: '#8a5200', teeth: false },
  gnawer:  { r: 17, speed: 26, score: 200, color: '#d61f45', rim: '#7a1020', teeth: true },
  mothling:{ r: 13, speed: 58, score: 150, color: '#b79cff', rim: '#7a4fb8', teeth: false },
};

let nextId = 1;

export function makeSprite(G, kind, x, y) {
  const def = SPRITE_DEFS[kind];
  const a = G.rng.range(0, Math.PI * 2);
  return {
    id: nextId++, kind, def,
    x, y, r: def.r,
    vx: Math.cos(a) * def.speed, vy: Math.sin(a) * def.speed,
    trapped: false, loop: null,
    bite: 0, // chewing progress on a loop (gnawers)
    wob: G.rng.range(0, Math.PI * 2),
    flash: 0,
  };
}

export function spawnWaveSprites(G, loom) {
  const out = [];
  const kinds = [];
  for (const [kind, count] of Object.entries(loom.mix)) {
    for (let i = 0; i < count; i++) kinds.push(kind);
  }
  // Deterministic shuffle with the run seed, gnawers last: the first five
  // sprites (the ones woven around the needle's home) are never gnawers,
  // so a first loop is never chewed open before it can be cinched.
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(G.rng.next() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  kinds.sort((a, b) => (a === 'gnawer' ? 1 : 0) - (b === 'gnawer' ? 1 : 0));
  for (const kind of kinds) {
    // Spawn in a ring clear of the needle's home (centre) so wave 1 never
    // opens with a bite on the player's face — except a few central sprites
    // on loom 1, so a first loop drawn around the middle catches something.
    let x, y;
    if (loom.n === 1 && out.length < 5) {
      const a = G.rng.range(0, Math.PI * 2);
      const rr = G.rng.range(60, 110);
      x = 640 + Math.cos(a) * rr;
      y = 356 + Math.sin(a) * rr * 0.6;
    } else {
      const a = G.rng.range(0, Math.PI * 2);
      const rr = G.rng.range(180, 330);
      x = Math.min(W - 60, Math.max(60, 640 + Math.cos(a) * rr * 1.5));
      y = Math.min(H - 90, Math.max(90, 360 + Math.sin(a) * rr));
    }
    out.push(makeSprite(G, kind, x, y));
  }
  return out;
}

export function spawnMothling(G, near) {
  const s = makeSprite(G, 'mothling',
    Math.min(W - 50, Math.max(50, near.x + G.rng.range(-160, 160))),
    Math.min(H - 80, Math.max(80, near.y + G.rng.range(-110, 110))));
  G.sprites.push(s);
  return s;
}

export function stepSprites(G, dt) {
  const calm = 1 - Math.min(0.6, G.upgrades.calmBonus);
  for (const s of G.sprites) {
    s.wob += dt * 3;
    if (s.flash > 0) s.flash -= dt;
    if (s.trapped) {
      // Wiggle inside the loop; gnawers chew their way out.
      s.x += Math.sin(s.wob * 2.1) * 14 * dt;
      s.y += Math.cos(s.wob * 1.7) * 14 * dt;
      if (s.kind === 'gnawer' && s.loop) {
        s.bite += dt;
        if (s.bite >= TUNE.gnawerBiteTime) chewThrough(G, s);
      }
      continue;
    }
    // Flee the needle when it comes close — but sprites wake slowly:
    // during the first 1.2s of a wave they barely stir, so a quick first
    // loop can catch them before they learn to run. While the player is
    // actively weaving, the gold shimmer holds them: flee is halved.
    const wake = Math.min(1, G.waveAge / 1.2);
    const shimmer = G.thread.drawing ? 0.5 : 1;
    const dx = s.x - G.needle.x;
    const dy = s.y - G.needle.y;
    const d = Math.hypot(dx, dy) || 1;
    const fleeR = 170;
    if (d < fleeR && wake > 0) {
      const f = (1 - d / fleeR) * s.def.speed * 1.6 * calm * wake * shimmer;
      s.vx += (dx / d) * f * dt * 2;
      s.vy += (dy / d) * f * dt * 2;
    }
    // Gentle wander so the field never sits still.
    s.vx += Math.sin(s.wob) * 9 * dt;
    s.vy += Math.cos(s.wob * 0.8) * 9 * dt;
    const sp = Math.hypot(s.vx, s.vy) || 1;
    // Panic: a sprite with the needle right on top of it runs at double
    // speed, so a fast repositioning flick does not simply run it over.
    const panic = d < 80 ? 2 : 1;
    const max = s.def.speed * (s.kind === 'dart' ? 1.35 : 1) * calm * panic;
    if (sp > max) { s.vx = (s.vx / sp) * max; s.vy = (s.vy / sp) * max; }
    // Settle: velocity decays when nothing pushes, so a sprite that was
    // startled drifts back to a hover instead of sailing off for seconds.
    s.vx *= Math.max(0, 1 - 0.8 * dt);
    s.vy *= Math.max(0, 1 - 0.8 * dt);
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    // Soft walls: bounce inside the play field.
    if (s.x < 46) { s.x = 46; s.vx = Math.abs(s.vx); }
    if (s.x > W - 46) { s.x = W - 46; s.vx = -Math.abs(s.vx); }
    if (s.y < 76) { s.y = 76; s.vy = Math.abs(s.vy); }
    if (s.y > H - 56) { s.y = H - 56; s.vy = -Math.abs(s.vy); }
  }
}

function chewThrough(G, s) {
  const loop = s.loop;
  if (!loop) return;
  loop.bites = (loop.bites || 0) + 1;
  s.bite = 0;
  G.stats.threadsCut += 1;
  addFloat(G, s.x, s.y - 20, 'CHEWED THROUGH!', '#d61f45');
  // Steel knots absorb one bite per loop.
  if (loop.bites <= G.upgrades.knotArmor) {
    addFloat(G, s.x, s.y - 44, 'STEEL KNOT HOLDS', '#0a5c38');
    return;
  }
  releaseLoop(G, loop, true);
}

export function releaseLoop(G, loop, snapped) {
  const idx = G.thread.loops.indexOf(loop);
  if (idx >= 0) G.thread.loops.splice(idx, 1);
  let freed = 0;
  for (const s of G.sprites) {
    const held = s.loop === loop || (s.trappedIn !== undefined && loop.id !== undefined && s.trappedIn === loop.id);
    if (held) {
      s.trapped = false;
      s.loop = null;
      s.trappedIn = undefined;
      s.bite = 0;
      freed++;
    }
  }
  if (snapped && freed > 0) {
    G.msg = 'THREAD SNAPPED — ' + freed + ' SPRITES ESCAPED!';
    G.msgLife = 1.6;
    if (!G.upgrades.comboSafe) G.combo = 0;
    if (freed >= 8) loseLife(G, 'A giant loop snapped with ' + freed + ' sprites inside');
  }
}

export function addFloat(G, x, y, text, color) {
  G.floats.push({ x, y, text, life: 1.4, color: color || '#0c2318' });
}

export function loseLife(G, reason) {
  if (G.mercy > 0 || G.state !== 'playing') return;
  G.lives -= 1;
  G.stats.bites += 1;
  G.mercy = TUNE.biteCooldown + G.upgrades.mercyBonus;
  G.deathReason = reason;
  G.shake = 9;
  G.combo = 0;
  addFloat(G, G.needle.x, G.needle.y - 26, reason.toUpperCase(), '#d61f45');
  if (G.lives <= 0) {
    G.state = 'gameover';
    G.victory = false;
  }
}

export function checkNeedleBites(G) {
  if (G.mercy > 0 || G.spawnGrace > 0 || G.state !== 'playing') return;
  // A weaving needle cannot be bitten: the gold thread is being laid and
  // sprites cannot catch the tool in motion. They bite an idle needle —
  // repositioning through the field is the risk — and they chew loops
  // (see chewThrough), which is where the thread really bleeds.
  if (G.thread.drawing) return;
  for (const s of G.sprites) {
    if (s.trapped) continue;
    const d = Math.hypot(s.x - G.needle.x, s.y - G.needle.y);
    if (d < s.r + 12) {
      loseLife(G, s.kind === 'gnawer' ? 'A gnawer bit the needle!' : 'A ' + s.kind + ' slammed the needle!');
      return;
    }
  }
}
