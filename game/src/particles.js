// Particles + floating text: gold shards from every cinch, drifting motes
// for atmosphere, and the score popups that make a cinch feel paid.
import { W, H } from './config.js';

export function stepParticles(G, dt) {
  for (const p of [...G.particles]) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.vx *= (1 - 0.6 * dt);
    p.rot += p.spin * dt;
    if (p.life <= 0) G.particles.splice(G.particles.indexOf(p), 1);
  }
  for (const f of [...G.floats]) {
    f.life -= dt;
    f.y -= 34 * dt;
    if (f.life <= 0) G.floats.splice(G.floats.indexOf(f), 1);
  }
  if (G.bannerLife > 0) G.bannerLife -= dt;
  if (G.msgLife > 0) G.msgLife -= dt;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 26);
  if (G.mercy > 0) G.mercy -= dt;
}

export function spawnMotes(G) {
  // Ambient gold dust, seeded once per run — cheap atmosphere.
  if (G.motes) return;
  G.motes = [];
  for (let i = 0; i < 46; i++) {
    G.motes.push({
      x: G.rng.range(0, W), y: G.rng.range(0, H),
      r: G.rng.range(1, 2.6), v: G.rng.range(4, 14),
      ph: G.rng.range(0, Math.PI * 2),
    });
  }
}

export function stepMotes(G, dt) {
  if (!G.motes) return;
  for (const m of G.motes) {
    m.y -= m.v * dt;
    m.ph += dt;
    if (m.y < -4) { m.y = H + 4; m.x = G.rng.range(0, W); }
  }
}
