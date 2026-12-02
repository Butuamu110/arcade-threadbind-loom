// Renderer: draws the whole game on one 1280×720 canvas. Bold saturated
// jade + cream on black ink, gold thread as the reading line. The boss is
// drawn GIANT and layered; her nameplate is anchored to her body.
import { W, H, styleFor } from './config.js';
import { perfectWindow } from './thread.js';

export function drawBackground(ctx, G, pal) {
  ctx.save();
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, W, H);
  // Loom warp: deep jade diamonds, faint so the play stays readable.
  ctx.strokeStyle = pal.bg2;
  ctx.lineWidth = 2;
  const s = 64;
  ctx.beginPath();
  for (let x = -s; x < W + s; x += s) {
    for (let y = -s; y < H + s; y += s) {
      ctx.moveTo(x + s / 2, y);
      ctx.lineTo(x + s, y + s / 2);
      ctx.lineTo(x + s / 2, y + s);
      ctx.lineTo(x, y + s / 2);
      ctx.closePath();
    }
  }
  ctx.stroke();
  // Vignette: a breath of jade at the corners pulls the eye to centre field.
  const vg = ctx.createRadialGradient(640, 360, 240, 640, 360, 720);
  vg.addColorStop(0, 'rgba(10,92,56,0)');
  vg.addColorStop(1, 'rgba(10,92,56,0.16)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
  // Deep-jade frame: the atelier's edge, on every screen.
  ctx.strokeStyle = pal.panelDeep;
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, W - 12, H - 12);
  // Gold motes.
  if (G.motes) {
    for (const m of G.motes) {
      const a = 0.35 + 0.25 * Math.sin(m.ph);
      ctx.fillStyle = 'rgba(192,127,0,' + a.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawThread(ctx, G, pal) {
  const t = G.thread;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // Closed loops: filled gold-tinted jade, thick gold rim, tension shimmer.
  for (const loop of t.loops) {
    ctx.beginPath();
    loop.points.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.closePath();
    ctx.fillStyle = loop.tension > 0.8 ? 'rgba(214,31,69,0.16)' : 'rgba(23,185,120,0.20)';
    ctx.fill();
    // Dark under-stroke, then deep-gold rim: the loop reads on cream paper.
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = pal.line + 3;
    ctx.stroke();
    ctx.strokeStyle = loop.tension > 0.8 ? pal.threat : pal.thread;
    ctx.lineWidth = pal.line;
    ctx.stroke();
    // Tension ticks around the rim.
    const n = Math.round(loop.tension * 10);
    ctx.fillStyle = loop.tension > 0.8 ? pal.threat : pal.goldDeep;
    for (let i = 0; i < n; i++) {
      const p = loop.points[Math.floor((i / 10) * loop.points.length)] || loop.points[0];
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Live thread being laid: dark edge, deep-gold core.
  if (t.points.length > 1) {
    ctx.beginPath();
    t.points.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = pal.line + 3;
    ctx.stroke();
    ctx.beginPath();
    t.points.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.strokeStyle = pal.thread;
    ctx.lineWidth = pal.line;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSprite(ctx, G, pal, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  const bob = Math.sin(s.wob * 2) * 2;
  ctx.translate(0, bob);
  if (s.trapped) {
    // Trapped: gold cage ring + worried face.
    ctx.strokeStyle = pal.goldDeep;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, s.r + 7, 0, Math.PI * 2);
    ctx.stroke();
  }
  const d = s.def;
  if (s.kind === 'dart') {
    // Arrow sprite, pointing along its velocity.
    const a = Math.atan2(s.vy, s.vx);
    ctx.rotate(a);
    ctx.fillStyle = d.color;
    ctx.strokeStyle = d.rim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s.r + 4, 0); ctx.lineTo(-s.r, -s.r * 0.8); ctx.lineTo(-s.r * 0.4, 0); ctx.lineTo(-s.r, s.r * 0.8);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (s.kind === 'mothling') {
    // Little moth: two pale wings + dark body.
    const flap = Math.sin(s.wob * 6) * 0.35;
    ctx.fillStyle = d.color;
    ctx.strokeStyle = d.rim;
    ctx.lineWidth = 2.5;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.rotate(side * flap);
      ctx.beginPath();
      ctx.ellipse(side * 9, -3, 10, 7, side * 0.5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#2a1a3a';
    ctx.beginPath(); ctx.ellipse(0, 0, 4, 9, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    // Wisp / gnawer: bold round body, cream face, rim colour reads the kind.
    ctx.fillStyle = d.color;
    ctx.strokeStyle = d.rim;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, s.r, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    if (s.kind === 'gnawer') {
      // Teeth: the threat you can read at a glance.
      ctx.fillStyle = '#fff';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 6 - 3, s.r * 0.25);
        ctx.lineTo(i * 6, s.r * 0.62);
        ctx.lineTo(i * 6 + 3, s.r * 0.25);
        ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = '#7a1020';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(6, -2); ctx.stroke();
    }
    // Eyes (cream on the bold body) and worried mouth.
    ctx.fillStyle = '#fff8e6';
    ctx.beginPath(); ctx.arc(-5, -3, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(5, -3, 2.6, 0, Math.PI * 2); ctx.fill();
    if (s.trapped) {
      ctx.strokeStyle = '#fff8e6';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 5, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }
  }
  if (s.flash > 0) {
    ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.8, s.flash * 2).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(0, 0, s.r + 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawSprites(ctx, G, pal) {
  for (const s of G.sprites) drawSprite(ctx, G, pal, s);
}

// Boss, needle, particles, floats — appended to render.js.

export function drawBoss(ctx, G, pal) {
  const b = G.boss;
  if (!b) return;
  const w = b.def.width;
  const h = w * 0.62;
  ctx.save();
  ctx.translate(b.x, b.y);
  if (b.flash > 0) {
    ctx.shadowColor = '#ff8fa3';
    ctx.shadowBlur = 40;
  }
  const flap = Math.sin(G.time * 2.2) * 0.16;
  // Patterned wings — layered, scalloped, unmistakably the Queen.
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.rotate(side * flap * 0.4);
    // Upper wing.
    ctx.fillStyle = b.cocoon ? '#8a7bb8' : '#c9a7e8';
    ctx.strokeStyle = b.cocoon ? '#5c4a8a' : '#7a4fb8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.bezierCurveTo(90, -150, 250, -170, 265, -70);
    ctx.bezierCurveTo(270, -20, 180, 10, 0, 6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Wing eye-spots: gold rings on violet.
    for (const [ex, ey, er] of [[150, -95, 26], [205, -60, 16]]) {
      ctx.fillStyle = pal.gold;
      ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2a1a3a';
      ctx.beginPath(); ctx.arc(ex, ey, er * 0.55, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pal.cream;
      ctx.beginPath(); ctx.arc(ex - er * 0.2, ey - er * 0.2, er * 0.18, 0, Math.PI * 2); ctx.fill();
    }
    // Lower wing, scalloped edge.
    ctx.fillStyle = b.cocoon ? '#6f5ba3' : '#a87fd6';
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.bezierCurveTo(120, 30, 220, 60, 200, 120);
    ctx.quadraticCurveTo(160, 150, 120, 120);
    ctx.quadraticCurveTo(80, 150, 40, 110);
    ctx.quadraticCurveTo(10, 90, 0, 40);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // Cocoon shell when invulnerable.
  if (b.cocoon) {
    ctx.strokeStyle = pal.goldDeep;
    ctx.lineWidth = 6;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.32, h * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,230,102,0.14)';
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.32, h * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Body: fat, fuzzy, cream-banded.
  ctx.fillStyle = '#3a2a4d';
  ctx.strokeStyle = '#120a1e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 86, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = pal.gold;
  ctx.lineWidth = 7;
  for (const yy of [-40, -8, 24]) {
    ctx.beginPath();
    ctx.ellipse(0, yy, 30, 9, 0, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  // Head + antennae + crown.
  ctx.fillStyle = '#3a2a4d';
  ctx.beginPath(); ctx.arc(0, -96, 26, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#120a1e'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, -96, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = pal.gold;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-12, -116); ctx.quadraticCurveTo(-40, -160, -58, -150); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, -116); ctx.quadraticCurveTo(40, -160, 58, -150); ctx.stroke();
  ctx.fillStyle = pal.gold;
  for (const ax of [-58, 58]) { ctx.beginPath(); ctx.arc(ax, -150, 6, 0, Math.PI * 2); ctx.fill(); }
  // Eyes: angry gold.
  ctx.fillStyle = pal.goldHot;
  ctx.beginPath(); ctx.arc(-10, -100, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(10, -100, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#120a1e';
  ctx.beginPath(); ctx.arc(-10, -100, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(10, -100, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // NAMEPLATE ANCHORED TO THE BOSS — it rides her body, never floats free.
  const pw = 460;
  const px = Math.max(8, Math.min(W - pw - 8, b.x - pw / 2));
  const py = b.y - h / 2 - 60;
  ctx.save();
  ctx.fillStyle = 'rgba(4,18,11,0.88)';
  ctx.strokeStyle = pal.gold;
  ctx.lineWidth = 3;
  roundRect(ctx, px, py, pw, 46, 8);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = pal.goldHot;
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(b.def.name + '  ·  ' + b.def.title, px + pw / 2, py + 20);
  // HP pips, anchored in the same plate.
  const pipW = (pw - 28) / b.maxHp;
  for (let i = 0; i < b.maxHp; i++) {
    ctx.fillStyle = i < b.hp ? (b.cocoon ? '#b79cff' : '#d61f45') : 'rgba(255,255,255,0.18)';
    ctx.fillRect(px + 14 + i * pipW + 2, py + 29, pipW - 4, 9);
  }
  ctx.restore();
  // Phase line under the plate.
  if (b.phaseText) {
    ctx.save();
    ctx.fillStyle = pal.ink;
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(b.phaseText, b.x, py + 66);
    ctx.restore();
  }
  // Mass-cut warning: a full-width bar above the tension meter, impossible
  // to miss and clear of the boss.
  if (G.bossCutWarning > 0) {
    ctx.save();
    const ww = 600;
    const wx = 640 - ww / 2, wy = 606;
    ctx.fillStyle = 'rgba(214,31,69,0.20)';
    ctx.fillRect(wx, wy, ww, 16);
    ctx.fillStyle = '#d61f45';
    ctx.fillRect(wx, wy, ww * (G.bossCutWarning / 2), 16);
    ctx.strokeStyle = '#d61f45';
    ctx.lineWidth = 2;
    ctx.strokeRect(wx, wy, ww, 16);
    ctx.fillStyle = '#d61f45';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MASS CUT IN ' + G.bossCutWarning.toFixed(1) + 's — CINCH NOW!', 640, wy + 34);
    ctx.restore();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawNeedle(ctx, G, pal) {
  const n = G.needle;
  ctx.save();
  ctx.translate(n.x, n.y);
  // Gold ring + needle: the player, readable as YOU.
  ctx.strokeStyle = pal.goldDeep;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = pal.ink;
  ctx.strokeStyle = pal.goldDeep;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -20); ctx.lineTo(5, 4); ctx.lineTo(0, 10); ctx.lineTo(-5, 4);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = pal.goldHot;
  ctx.beginPath(); ctx.arc(0, -8, 2.4, 0, Math.PI * 2); ctx.fill();
  if (G.mercy > 0 && Math.floor(G.time * 8) % 2 === 0) {
    ctx.strokeStyle = 'rgba(12,35,24,0.7)';
    ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = pal.ink;
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('YOU', 0, 34);
  ctx.restore();
}

export function drawParticles(ctx, G) {
  ctx.save();
  for (const p of G.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
    ctx.rotate(-p.rot);
    ctx.translate(-p.x, -p.y);
  }
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'center';
  for (const f of G.floats) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.font = 'bold 20px monospace';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}
