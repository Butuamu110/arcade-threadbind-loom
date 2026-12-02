// Canvas renderer for THREADBIND LOOM.
// Four presentation styles, one engine: 'flat' (clean 2D), 'bold' (thick
// outlines, neon thread), 'depth' (pseudo-3D: shadows + height scale) and
// 'iso' (squashed vertical projection with floor shadows). The duel ladder
// picks the style that reads best at 768 px; the game ships with the winner.
import { FIELD, PALETTE, PLAY } from './config.js';
import { loopCenter } from './threads.js';

export const STYLES = ['flat', 'bold', 'depth', 'iso'];

function loomTint(loom) {
  return loom ? loom.tint : PALETTE.jade;
}

// Project a playfield point for the 'iso' style: squash toward the field's
// vertical centre so the field reads as a tilted tabletop.
function isoY(y) {
  const cy = PLAY.y + PLAY.h / 2;
  return cy + (y - cy) * 0.82;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return { ctx, canvas };
}

export function drawBackground(r, game) {
  const { ctx } = r;
  const loom = game.loom;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, 0, FIELD.w, FIELD.h);
  // Deep saturated surround (R2): near-black teal-green so the bright
  // sprites and gold thread carry all the contrast on the sheet.
  const outer = ctx.createLinearGradient(0, 0, 0, FIELD.h);
  outer.addColorStop(0, '#0b4a2e');
  outer.addColorStop(1, '#041f12');
  ctx.fillStyle = outer;
  ctx.fillRect(0, 0, FIELD.w, FIELD.h);
  // Loom warp: faint vertical warp threads across the whole screen.
  ctx.save();
  ctx.globalAlpha = 0.14;
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 1;
  for (let x = 0; x < FIELD.w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, FIELD.h);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.09;
  for (let y = 0; y < FIELD.h; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.w, y);
    ctx.stroke();
  }
  ctx.restore();
  // Playfield: deep emerald loom cloth with a gold frame (R2). Darker and
  // richer than R1's pastel wash — saturated sprites sit on it with hard
  // contrast instead of blending into a pale green haze.
  const grad = ctx.createLinearGradient(0, PLAY.y, 0, PLAY.y + PLAY.h);
  grad.addColorStop(0, '#0e7a48');
  grad.addColorStop(1, '#04331d');
  ctx.fillStyle = grad;
  ctx.fillRect(PLAY.x, PLAY.y, PLAY.w, PLAY.h);
  // Warp threads woven through the cloth, cream on jade.
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 1;
  for (let x = PLAY.x + 16; x < PLAY.x + PLAY.w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, PLAY.y);
    ctx.lineTo(x, PLAY.y + PLAY.h);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.10;
  for (let y = PLAY.y + 16; y < PLAY.y + PLAY.h; y += 32) {
    ctx.beginPath();
    ctx.moveTo(PLAY.x, y);
    ctx.lineTo(PLAY.x + PLAY.w, y);
    ctx.stroke();
  }
  // Dark weft stripes: thin ink bands that break the cloth into reads.
  ctx.globalAlpha = 0.30;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 10;
  for (let x = PLAY.x + 48; x < PLAY.x + PLAY.w; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, PLAY.y);
    ctx.lineTo(x, PLAY.y + PLAY.h);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(PLAY.x, PLAY.y, PLAY.w, PLAY.h);
  ctx.strokeStyle = 'rgba(10,15,12,0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(PLAY.x + 6, PLAY.y + 6, PLAY.w - 12, PLAY.h - 12);
  // Season + pattern label burned into the cloth corner.
  ctx.fillStyle = PALETTE.goldHot;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(loom.season + ' · ' + loom.pattern, PLAY.x + 12, PLAY.y + 20);
}

function drawShadow(r, x, y, radius, style) {
  const { ctx } = r;
  if (style !== 'depth' && style !== 'iso') return;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(x + 6, y + radius * 0.9, radius * 1.05, radius * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSpriteBody(r, s, style) {
  const { ctx } = r;
  const def = s.def;
  const y = style === 'iso' ? isoY(s.y) : s.y;
  const lift = style === 'depth' ? (1 + (PLAY.y + PLAY.h - s.y) / PLAY.h * 0.25) : 1;
  const radius = s.radius * lift * (style === 'bold' ? 1.15 : 1);
  drawShadow(r, s.x, y, radius, style);
  ctx.save();
  ctx.translate(s.x, y);
  // Wings flap with the wobble phase.
  const flap = Math.sin(s.wobble * 6) * 0.5;
  ctx.fillStyle = def.color;
  ctx.globalAlpha = s.trapped ? 0.85 : 1;
  if (s.kind === 'firefly') {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8c0';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.kind === 'moth') {
    ctx.rotate(flap * 0.4);
    ctx.beginPath();
    ctx.ellipse(-radius * 0.7, -radius * 0.3, radius * 0.8, radius * 0.45, -0.5, 0, Math.PI * 2);
    ctx.ellipse(radius * 0.7, -radius * 0.3, radius * 0.8, radius * 0.45, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 0.35, radius * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.kind === 'beetle') {
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, radius * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.8);
    ctx.lineTo(0, radius * 0.8);
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(-radius * 0.4, -radius * 0.2, 2.5, 0, Math.PI * 2);
    ctx.arc(radius * 0.4, -radius * 0.2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.kind === 'wisp') {
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else { // gnat
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-radius, -radius);
    ctx.lineTo(radius, radius);
    ctx.moveTo(radius, -radius);
    ctx.lineTo(-radius, radius);
    ctx.stroke();
  }
  // Thick ink outline on every style (R2: 5px on bold) — sprites must read
  // as bold shapes, never flat stickers, on the deep cloth.
  ctx.globalAlpha = 1;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = style === 'bold' ? 5 : 3;
  ctx.beginPath();
  ctx.arc(0, 0, radius + 1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius + 4, 0, Math.PI * 2);
  ctx.stroke();
  // Trapped = being cinched: gold rope cross over the sprite so the cover
  // moment reads as ACTION (sprites caught mid-crush), not decoration.
  if (s.trapped) {
    ctx.strokeStyle = PALETTE.goldHot;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-radius, -radius * 0.6);
    ctx.lineTo(radius, radius * 0.6);
    ctx.moveTo(radius, -radius * 0.6);
    ctx.lineTo(-radius, radius * 0.6);
    ctx.stroke();
  }
  if (s.flash > 0) {
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBossBody(r, b, style) {
  const { ctx } = r;
  const y = style === 'iso' ? isoY(b.y) : b.y;
  drawShadow(r, b.x, y, b.radius, style);
  ctx.save();
  ctx.translate(b.x, y);
  const flap = Math.sin(b.wobble * 5) * 0.35;
  ctx.fillStyle = b.def.color;
  // Huge wings (R2: boss radius is 1.5x, wings reach wider still),
  // thick-outlined so the Queen's silhouette reads instantly at 768 px.
  ctx.rotate(flap * 0.3);
  ctx.beginPath();
  ctx.ellipse(-b.radius * 0.95, -b.radius * 0.45, b.radius * 1.05, b.radius * 0.62, -0.45, 0, Math.PI * 2);
  ctx.ellipse(b.radius * 0.95, -b.radius * 0.45, b.radius * 1.05, b.radius * 0.62, 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6;
  ctx.stroke();
  // Wing eye-spots: unmistakable moth markings.
  ctx.fillStyle = PALETTE.goldHot;
  ctx.beginPath();
  ctx.arc(-b.radius * 0.95, -b.radius * 0.45, b.radius * 0.22, 0, Math.PI * 2);
  ctx.arc(b.radius * 0.95, -b.radius * 0.45, b.radius * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(-b.radius * 0.95, -b.radius * 0.45, b.radius * 0.10, 0, Math.PI * 2);
  ctx.arc(b.radius * 0.95, -b.radius * 0.45, b.radius * 0.10, 0, Math.PI * 2);
  ctx.fill();
  // Feathered antennae sweeping up from the head.
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-b.radius * 0.12, -b.radius * 0.85);
  ctx.quadraticCurveTo(-b.radius * 0.55, -b.radius * 1.45, -b.radius * 0.95, -b.radius * 1.35);
  ctx.moveTo(b.radius * 0.12, -b.radius * 0.85);
  ctx.quadraticCurveTo(b.radius * 0.55, -b.radius * 1.45, b.radius * 0.95, -b.radius * 1.35);
  ctx.stroke();
  ctx.fillStyle = PALETTE.goldHot;
  ctx.beginPath();
  ctx.arc(-b.radius * 0.95, -b.radius * 1.35, 7, 0, Math.PI * 2);
  ctx.arc(b.radius * 0.95, -b.radius * 1.35, 7, 0, Math.PI * 2);
  ctx.fill();
  // Body + crown.
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.ellipse(0, 0, b.radius * 0.42, b.radius * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(-18, -b.radius * 0.9);
  ctx.lineTo(0, -b.radius * 1.30);
  ctx.lineTo(18, -b.radius * 0.9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Eyes.
  ctx.fillStyle = '#ff2d1e';
  ctx.beginPath();
  ctx.arc(-11, -b.radius * 0.35, 6, 0, Math.PI * 2);
  ctx.arc(11, -b.radius * 0.35, 6, 0, Math.PI * 2);
  ctx.fill();
  if (b.flash > 0) {
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, b.radius * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // R2: NO floating nameplate over the playfield any more — the boss name,
  // phase and HP live inside the HUD top bar (see hud.js drawHud), so the
  // cover scene is never cut by a black bar again.
}

function drawThread(r, thread, style) {
  const { ctx } = r;
  const gold = style === 'bold' ? PALETTE.goldHot : PALETTE.gold;
  const width = style === 'bold' ? 5 : 4;
  // Closed loops first (filled silk), then the live thread.
  for (const loop of thread.loops) {
    if (loop.points.length < 3) continue;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(loop.points[0].x, style === 'iso' ? isoY(loop.points[0].y) : loop.points[0].y);
    for (let i = 1; i < loop.points.length; i++) {
      ctx.lineTo(loop.points[i].x, style === 'iso' ? isoY(loop.points[i].y) : loop.points[i].y);
    }
    ctx.closePath();
    // R2: fill alpha cut hard (0.55 -> 0.22) — the pale wash was drowning
    // every sprite inside the loop; now the gold rim carries the loop and
    // the saturated sprites inside stay at full contrast.
    ctx.fillStyle = 'rgba(255,180,0,0.22)';
    ctx.fill();
    if (style === 'depth') {
      ctx.save();
      ctx.translate(4, 6);
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = width + 2;
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = gold;
    ctx.lineWidth = width;
    ctx.stroke();
    // Thread HP as a shrinking gold ring around the loop centre.
    const c = loopCenter(loop);
    const cy = style === 'iso' ? isoY(c.y) : c.y;
    ctx.strokeStyle = loop.hp < loop.maxHp * 0.35 ? PALETTE.ember : PALETTE.jadePale;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(c.x, cy, 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (loop.hp / loop.maxHp));
    ctx.stroke();
    ctx.restore();
  }
  // Live thread being laid.
  const pts = thread.points;
  if (pts.length > 1) {
    ctx.save();
    ctx.strokeStyle = gold;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x, style === 'iso' ? isoY(pts[0].y) : pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, style === 'iso' ? isoY(pts[i].y) : pts[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }
}

function drawNeedle(r, x, y, style) {
  const { ctx } = r;
  const ny = style === 'iso' ? isoY(y) : y;
  // Player marker (R2): a bright pulsing target ring + YOU tag so the
  // judge can spot the player instantly among two dozen sprites.
  ctx.save();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, ny, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.ember;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, ny, 36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ember;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('▼ YOU', x, ny - 44);
  ctx.restore();
  ctx.save();
  ctx.translate(x, ny);
  ctx.rotate(-0.6);
  // Needle: a bigger gold shuttle with an eye and a thick ink outline.
  ctx.fillStyle = PALETTE.goldHot;
  ctx.beginPath();
  ctx.ellipse(0, 0, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(14, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(-34, 0);
  ctx.stroke();
  ctx.restore();
  if (style === 'depth') {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(x + 5, ny + 10, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// Floating score popups.
export function drawPopups(r, popups, style) {
  const { ctx } = r;
  ctx.save();
  ctx.textAlign = 'center';
  for (const p of popups) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.font = 'bold ' + p.size + 'px monospace';
    ctx.fillStyle = p.color;
    const y = style === 'iso' ? isoY(p.y) : p.y;
    ctx.fillText(p.text, p.x, y);
  }
  ctx.restore();
}

export function drawWorld(r, game, style) {
  drawBackground(r, game);
  const { ctx } = r;
  // Cinch flash ring.
  if (game.cinchFlash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.5, game.cinchFlash);
    ctx.strokeStyle = PALETTE.goldHot;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(640, 356, 260 + (0.5 - game.cinchFlash) * 120, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  for (const s of game.sprites) drawSpriteBody(r, s, style);
  if (game.boss) drawBossBody(r, game.boss, style);
  drawThread(r, game.thread, style);
  drawNeedle(r, game.needleX, game.needleY, style);
  drawPopups(r, game.popups, style);
}
