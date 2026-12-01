// Thread loops for THREADBIND LOOM.
// The player lays thread by dragging; when the thread crosses itself the
// tail after the crossing becomes a closed loop. A loop traps every sprite
// inside it. CINCH shrinks the loop and crushes what it holds. Sprites
// chew the thread: a loop whose thread HP hits zero snaps open.
import { dist, clamp } from './random.js';
import { PLAY, THREAD_MAX } from './config.js';
import { pointInLoop } from './entities.js';

let nextLoopId = 1;

export function createThreadState() {
  return {
    laying: false,
    points: [],          // raw thread polyline, newest last
    loops: [],           // closed loops: { id, points, hp, maxHp, age }
    threadHp: THREAD_MAX,
    cinching: null,      // loop id currently being cinched
    cinchProgress: 0,
  };
}

// Shoelace area of a polygon; a loop needs real area to trap anything.
export function loopArea(points) {
  let sum = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    sum += (points[j].x + points[i].x) * (points[j].y - points[i].y);
  }
  return Math.abs(sum) / 2;
}

// Do two line segments cross? Used to find where the thread closes.
function segmentsCross(a, b, c, d) {
  const d1 = (d.x - c.x) * (a.y - c.y) - (d.y - c.y) * (a.x - c.x);
  const d2 = (d.x - c.x) * (b.y - c.y) - (d.y - c.y) * (b.x - c.x);
  const d3 = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const d4 = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x);
  return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
}

// Add a thread point while laying. Returns a new loop when the thread
// crosses itself, or null.
export function addThreadPoint(thread, x, y, loopCapacityBonus) {
  const pts = thread.points;
  const last = pts[pts.length - 1];
  if (last && dist(last.x, last.y, x, y) < 6) return null;
  pts.push({ x, y });
  if (pts.length < 12) return null;
  // Check the newest segment against older segments (skip neighbours).
  const n = pts.length;
  const a = pts[n - 2], b = pts[n - 1];
  for (let i = 0; i < n - 4; i++) {
    if (segmentsCross(a, b, pts[i], pts[i + 1])) {
      const loopPts = pts.slice(i + 1);
      const area = loopArea(loopPts);
      if (area < 2500) return null; // too small to hold anything
      const loop = {
        id: nextLoopId++,
        points: loopPts,
        hp: THREAD_MAX,
        maxHp: THREAD_MAX,
        age: 0,
        capacity: 6 + (loopCapacityBonus || 0),
      };
      thread.points = [];
      thread.loops.push(loop);
      return loop;
    }
  }
  // Thread is finite: old tail fades so the player cannot paint the field.
  if (pts.length > 220) pts.splice(0, pts.length - 220);
  return null;
}

// Mark which sprites are inside which loop. Returns the loop's catch.
export function trapSpritesInLoop(loop, sprites, boss) {
  const caught = [];
  for (const s of sprites) {
    if (!s.trapped && pointInLoop(s.x, s.y, loop.points)) {
      s.trapped = true;
      s.trappedIn = loop.id;
      caught.push(s);
    }
  }
  if (boss && !boss.trapped && pointInLoop(boss.x, boss.y, loop.points)) {
    boss.trapped = true;
    boss.trappedIn = loop.id;
    caught.push(boss);
  }
  return caught;
}

// Shrink a loop toward its centroid for one cinch step. Sprites inside
// are dragged inward with it. Returns true when the cinch finishes.
export function cinchStep(loop, sprites, boss, dt, speed) {
  const cx = loop.points.reduce((s, p) => s + p.x, 0) / loop.points.length;
  const cy = loop.points.reduce((s, p) => s + p.y, 0) / loop.points.length;
  const shrink = 1 - speed * dt;
  for (const p of loop.points) {
    p.x = cx + (p.x - cx) * shrink;
    p.y = cy + (p.y - cy) * shrink;
  }
  for (const s of sprites) {
    if (s.trappedIn === loop.id) {
      s.x = cx + (s.x - cx) * shrink;
      s.y = cy + (s.y - cy) * shrink;
    }
  }
  if (boss && boss.trappedIn === loop.id) {
    boss.x = cx + (boss.x - cx) * shrink;
    boss.y = cy + (boss.y - cy) * shrink;
  }
  return loopArea(loop.points) < 900;
}

// Sprites trapped in a loop chew its thread. Returns true when it snaps.
export function chewLoop(loop, sprites, boss, dt, balm) {
  let bite = 0;
  for (const s of sprites) {
    if (s.trappedIn === loop.id) bite += s.def.bite;
  }
  if (boss && boss.trappedIn === loop.id) bite += 10;
  if (balm) bite *= 0.25;
  loop.hp -= bite * dt;
  loop.age += dt;
  if (loop.hp <= 0) return true;
  // An overstuffed loop strains: beyond capacity it loses HP fast.
  const count = sprites.filter((s) => s.trappedIn === loop.id).length
    + (boss && boss.trappedIn === loop.id ? 1 : 0);
  if (count > loop.capacity) loop.hp -= (count - loop.capacity) * 5 * dt;
  return loop.hp <= 0;
}

// Free every sprite held by a loop (it snapped or was spent).
export function releaseLoop(loop, sprites, boss) {
  for (const s of sprites) {
    if (s.trappedIn === loop.id) { s.trapped = false; s.trappedIn = -1; }
  }
  if (boss && boss.trappedIn === loop.id) { boss.trapped = false; boss.trappedIn = -1; }
}

// Cut every loop whose points pass near (x, y) — the Moth Queen's trick.
export function cutThreadNear(thread, x, y, radius) {
  let cut = 0;
  for (const loop of thread.loops) {
    for (const p of loop.points) {
      if (dist(p.x, p.y, x, y) < radius) { loop.hp = 0; cut++; break; }
    }
  }
  return cut;
}

export function loopCenter(loop) {
  return {
    x: loop.points.reduce((s, p) => s + p.x, 0) / loop.points.length,
    y: loop.points.reduce((s, p) => s + p.y, 0) / loop.points.length,
  };
}

export function clampToPlay(x, y) {
  return {
    x: clamp(x, PLAY.x, PLAY.x + PLAY.w),
    y: clamp(y, PLAY.y, PLAY.y + PLAY.h),
  };
}
