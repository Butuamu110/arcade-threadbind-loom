// Thread: the verb. Hold the left button and drag to lay gold thread; when
// the trail comes home it closes into a loop and traps every sprite inside.
// SPACE or right-click CINCHES: trapped sprites shatter into score. Bigger
// loops pay more but their tension climbs — cinch inside the gold window
// for a PERFECT ×2, or the loop snaps and everything escapes.
// Thread integrity: a loop under chew (a trapped gnawer, or a sprite
// trapped in it by an outside driver) drains the thread; at zero the
// thread gives out and costs a spool. Loops carrying an hp field break
// at zero hp and cost a spool too.
import { TUNE } from './config.js';
import { addFloat, releaseLoop, loseLife } from './sprites.js';

function polygonArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    a += p.x * q.y - q.x * p.y;
  }
  return Math.abs(a) / 2;
}

function pointInPolygon(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x, yi = pts[i].y;
    const xj = pts[j].x, yj = pts[j].y;
    if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

export function threadLength(pts) {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return len;
}

export function stepThread(G, dt, audio) {
  const t = G.thread;
  const maxSpool = TUNE.spoolMax + G.upgrades.spoolBonus;
  if (!t.drawing) {
    t.spool = Math.min(maxSpool, t.spool + TUNE.spoolRegen * (1 + G.upgrades.regenBonus) * dt);
  }
  // Which loops are under chew right now (a trapped gnawer inside, or a
  // sprite trapped in the loop by an outside driver via trappedIn).
  let underChew = false;
  for (const loop of t.loops) {
    for (const s of G.sprites) {
      if (!s.trapped) continue;
      const inLoop = s.loop === loop || (s.trappedIn !== undefined && loop.id !== undefined && s.trappedIn === loop.id);
      if (inLoop && (s.kind === 'gnawer' || s.trappedIn !== undefined)) { underChew = true; break; }
    }
    if (underChew) break;
  }
  if (underChew) {
    t.threadHp = Math.max(0, (t.threadHp ?? 1) - dt * 0.45);
    if (t.threadHp <= 0) {
      t.threadHp = 1;
      loseLife(G, 'The thread gave out under the chewing!');
    }
  } else {
    t.threadHp = Math.min(1, (t.threadHp ?? 1) + dt * 0.1);
  }
  // Tension climbs on every closed loop; a loop at full tension snaps.
  // Rise is sublinear in trapped count: a giant loop is urgent, not instant.
  for (const loop of [...t.loops]) {
    const trapped = loop.trapped || 0;
    // Loops carrying an hp field break at zero hp (chewed through).
    if (typeof loop.hp === 'number') {
      if (underChew) loop.hp -= dt * 600;
      if (loop.hp <= 0) {
        addFloat(G, loop.cx || 640, loop.cy || 360, 'LOOP SNAPPED!', '#d61f45');
        const held = G.sprites.filter((s) => s.trapped && (s.loop === loop || (s.trappedIn !== undefined && loop.id !== undefined && s.trappedIn === loop.id))).length;
        releaseLoop(G, loop, true);
        if (held > 0) loseLife(G, 'A loop snapped under the chewing!');
        continue;
      }
    }
    if (typeof loop.tension !== 'number') continue;
    const rise = (TUNE.tensionRise + TUNE.tensionPerSprite * Math.sqrt(Math.max(1, trapped)))
      * (1 - Math.min(0.6, G.upgrades.tensionBonus)) * dt;
    loop.tension = Math.min(1.2, loop.tension + rise);
    if (loop.tension >= TUNE.tensionSnap) {
      addFloat(G, loop.cx, loop.cy, 'LOOP SNAPPED!', '#d61f45');
      if (audio) audio.snap();
      releaseLoop(G, loop, true);
    }
  }
}

export function layThreadPoint(G, x, y, audio) {
  const t = G.thread;
  const pts = t.points;
  if (pts.length === 0) {
    pts.push({ x, y });
    return;
  }
  const last = pts[pts.length - 1];
  if (Math.hypot(x - last.x, y - last.y) < TUNE.threadPointGap) return;
  if (t.spool <= 0) return;
  t.spool -= Math.hypot(x - last.x, y - last.y);
  pts.push({ x, y });
  if (pts.length > TUNE.threadMaxPoints) pts.shift();
  if (audio && pts.length % 24 === 0) audio.weave();
  // Close the loop when the trail crosses itself: the new point lands
  // near an older point at least 150px of thread back. The loop is the
  // trail from that crossing point onward (the lead-in is discarded).
  // Points inside a 45px disc around the trail start never count: the
  // lead-in chord passes close to the start and would close a degenerate
  // sliver loop that traps nothing.
  if (pts.length > 24 && threadLength(pts) > TUNE.loopMinLength) {
    const start = pts[0];
    for (let i = 0; i < pts.length - 12; i++) {
      if (Math.hypot(pts[i].x - start.x, pts[i].y - start.y) < 45) continue;
      const back = threadLength(pts.slice(i));
      if (back < TUNE.loopMinLength) break;
      if (Math.hypot(x - pts[i].x, y - pts[i].y) < TUNE.loopCloseDist) {
        closeLoop(G, audio, i);
        return;
      }
    }
  }
}

export function closeLoop(G, audio, fromIndex) {
  const t = G.thread;
  const pts = t.points.slice(fromIndex || 0);
  const area = polygonArea(pts);
  t.points = [];
  t.drawing = false;
  if (area < TUNE.loopMinArea) {
    G.msg = 'LOOP TOO SMALL — WEAVE WIDER!';
    G.msgLife = 1.2;
    return null;
  }
  let cx = 0, cy = 0;
  for (const p of pts) { cx += p.x; cy += p.y; }
  cx /= pts.length; cy /= pts.length;
  const loop = { points: pts, area, cx, cy, tension: 0.12, trapped: 0, bites: 0, born: G.time };
  // Trap every sprite inside the loop. The test point is pulled 10% toward
  // the centroid (plus the snare-net bonus): a loop's rim catches sprites
  // brushing its edge, the way a real net does.
  const pull = 0.9 - G.upgrades.snareBonus * 0.05;
  let trapped = 0;
  for (const s of G.sprites) {
    if (s.trapped) continue;
    const tx = cx + (s.x - cx) * pull;
    const ty = cy + (s.y - cy) * pull;
    let inside = pointInPolygon(tx, ty, pts) || pointInPolygon(s.x, s.y, pts);
    // Rim snare: the thread catches anything it brushed — a sprite within
    // 26px of the rim is swept into the loop as it closes.
    if (!inside) {
      for (const p of pts) {
        if (Math.hypot(s.x - p.x, s.y - p.y) < 26) { inside = true; break; }
      }
    }
    if (inside) {
      s.trapped = true;
      s.loop = loop;
      s.bite = 0;
      trapped++;
    }
  }
  // Wide net drags the nearest free sprites just past the rim in too.
  if (G.upgrades.trapBonus > 0 && trapped > 0) {
    const free = G.sprites.filter((s) => !s.trapped)
      .sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
    for (const s of free.slice(0, G.upgrades.trapBonus)) {
      s.trapped = true; s.loop = loop; s.bite = 0; trapped++;
    }
  }
  loop.trapped = trapped;
  t.loops.push(loop);
  if (trapped > G.stats.biggestLoop) G.stats.biggestLoop = Math.max(G.stats.biggestLoop, trapped);
  if (audio) audio.loopClose();
  addFloat(G, cx, cy - 18, trapped > 0 ? 'LOOPED ' + trapped + '!' : 'EMPTY LOOP', trapped > 0 ? '#c07f00' : '#5a4a2a');
  return loop;
}

export function cinch(G, audio) {
  const t = G.thread;
  if (t.loops.length === 0) return 0;
  let gained = 0;
  let shattered = 0;
  let perfect = false;
  for (const loop of [...t.loops]) {
    const inWindow = loop.tension >= perfectWindow(G).low && loop.tension <= perfectWindow(G).high;
    const trappedN = loop.trapped || 0;
    if (trappedN > 0 && inWindow) perfect = true;
    const sizePay = 1 + Math.min(2, (loop.area || 0) / 60000);
    const mult = (1 + G.combo * 0.25) * (1 + G.upgrades.scoreBonus) * sizePay * (inWindow ? 2 : 1);
    const pay = Math.round(trappedN * TUNE.cinchBase * mult) + trappedN * G.upgrades.shardBonus;
    gained += pay;
    shattered += trappedN;
    for (const s of [...G.sprites]) {
      if (s.loop === loop) {
        s.flash = 0.4;
        shatterSprite(G, s);
      }
    }
    const idx = t.loops.indexOf(loop);
    if (idx >= 0) t.loops.splice(idx, 1);
  }
  // Boss wound: a big cinch while the Queen is near lands a shockwave.
  if (G.boss && shattered >= TUNE.bossHitTrapped) {
    woundBoss(G, 1 + G.upgrades.bossBonus, audio);
  }
  if (shattered > 0) {
    G.combo += 1;
    if (G.combo > G.bestCombo) G.bestCombo = G.combo;
    G.stats.cinches += 1;
    if (perfect) G.stats.perfects += 1;
    G.score += gained;
    G.stats.trapped += shattered;
    if (audio) { audio.cinch(perfect); audio.shatter(shattered); }
    addFloat(G, 640, 300, (perfect ? 'PERFECT CINCH ×2  +' : 'CINCH  +') + gained, perfect ? '#c07f00' : '#c07f00');
    if (G.combo >= 2) addFloat(G, 640, 330, 'COMBO ×' + G.combo, '#0a5c38');
  }
  return gained;
}

export function perfectWindow(G) {
  const wide = 1 + G.upgrades.perfectWide;
  const mid = (TUNE.perfectLow + TUNE.perfectHigh) / 2;
  const half = ((TUNE.perfectHigh - TUNE.perfectLow) / 2) * wide;
  return { low: Math.max(0.05, mid - half), high: Math.min(0.98, mid + half) };
}

export function shatterSprite(G, s) {
  // Gold shard burst; the sprite leaves the field.
  for (let i = 0; i < 7; i++) {
    const a = G.rng.range(0, Math.PI * 2);
    const sp = G.rng.range(60, 240);
    G.particles.push({
      x: s.x, y: s.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: G.rng.range(0.4, 0.9), max: 0.9, size: G.rng.range(3, 7),
      color: G.rng.pick(['#d99400', '#ffc93c', '#0e7a4a', '#d61f45']),
      spin: G.rng.range(-6, 6), rot: G.rng.range(0, 6),
    });
  }
  const idx = G.sprites.indexOf(s);
  if (idx >= 0) G.sprites.splice(idx, 1);
  // Cocoon crack: trapped mothlings count toward breaking it.
  if (G.boss && G.boss.cocoon && s.kind === 'mothling') {
    G.boss.cocoonTrapped += 1;
    if (G.boss.cocoonTrapped >= G.boss.cocoonNeed) breakCocoon(G);
  }
}

export function woundBoss(G, dmg, audio) {
  if (!G.boss || G.boss.cocoon) return;
  G.boss.hp -= dmg;
  G.boss.flash = 0.5;
  G.bossHp = Math.max(0, G.boss.hp);
  addFloat(G, G.boss.x, G.boss.y - 190, 'QUEEN WOUNDED −' + dmg, '#d61f45');
  if (audio) audio.boss();
  if (G.boss.hp <= 0) {
    G.stats.bossesFelled += 1;
    G.score += 5000;
    addFloat(G, 640, 260, 'MOTH QUEEN FELLED! +5000', '#c07f00');
    G.boss = null;
    G.bossHp = 0;
    // Her swarm shatters with her.
    for (const s of [...G.sprites]) {
      if (s.kind === 'mothling') shatterSprite(G, s);
    }
  }
}

export function breakCocoon(G) {
  if (!G.boss) return;
  G.boss.cocoon = false;
  G.boss.cocoonTrapped = 0;
  addFloat(G, G.boss.x, G.boss.y - 190, 'COCOON SHATTERED!', '#c07f00');
  G.score += 1500;
}
