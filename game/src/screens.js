// Screens: title, draft and game-over, drawn on the same canvas. The title
// states GOAL / WIN / LOSE / HOW TO PLAY in plain text; the end screen
// shows grade + full run stats + RUN AGAIN. All of it is real game state.
import { W, H } from './config.js';
import { roundRect } from './render.js';
import { gradeFor } from './state.js';

export function drawTitle(ctx, G, pal) {
  ctx.save();
  ctx.textAlign = 'center';
  // Masthead.
  ctx.fillStyle = pal.panelDeep;
  ctx.font = 'bold 64px monospace';
  ctx.fillText('THREADBIND LOOM', 640, 118);
  ctx.fillStyle = pal.jadeDeep;
  ctx.font = 'bold 22px monospace';
  ctx.fillText('— weave loops · trap the wild sprites · cinch them to shards —', 640, 152);
  // Decorative gold loop: a low arc under the text, clear of every line.
  ctx.strokeStyle = pal.goldDeep;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(640, 660, 430, 80, 0, Math.PI, Math.PI * 2);
  ctx.stroke();
  // Four plain-text blocks: GOAL / WIN / LOSE / HOW TO PLAY.
  const blocks = [
    { t: 'GOAL', b: 'Trap wild sprites in loops of gold thread,\nthen CINCH the loop to shatter them for score.' },
    { t: 'WIN', b: 'Clear all 8 looms and fell the MOTH QUEEN\nin her Night Loom — grade S is 200,000+.' },
    { t: 'LOSE', b: 'Lose all 3 thread spools: gnawers bite the\nneedle, giant loops snap, the Queen shreds.' },
    { t: 'HOW TO PLAY', b: 'MOUSE moves the needle · HOLD LEFT BUTTON to weave\nSPACE or RIGHT-CLICK to cinch · bigger loop = bigger\nscore, but tension climbs and sprites bite free.' },
  ];
  const bw = 560, bh = 100, gap = 14;
  const x0 = 640 - bw - gap / 2, x1 = 640 + gap / 2;
  blocks.forEach((blk, i) => {
    const x = i % 2 === 0 ? x0 : x1;
    const y = 210 + Math.floor(i / 2) * (bh + gap);
    ctx.fillStyle = pal.panelDeep;
    roundRect(ctx, x, y, bw, bh, 10);
    ctx.fill();
    ctx.strokeStyle = pal.gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = pal.goldHot;
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(blk.t, x + 16, y + 26);
    ctx.fillStyle = pal.cream;
    ctx.font = '16px monospace';
    const lines = blk.b.split('\n');
    lines.forEach((ln, j) => ctx.fillText(ln, x + 16, y + 52 + j * 20));
  });
  // Loom list + meta.
  ctx.fillStyle = pal.ink;
  ctx.font = '15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('8 LOOMS · 4 SEASONS · 3 MOTH QUEENS · 15 WEAVE PATTERNS · ATELIER THREAD Lv.3 (PERMANENT)', 640, 468);
  ctx.fillStyle = pal.goldDeep;
  ctx.font = 'bold 26px monospace';
  ctx.fillText('▶  CLICK OR PRESS ENTER TO WEAVE  ◀', 640, 512);
  ctx.fillStyle = pal.creamDim;
  ctx.font = '14px monospace';
  ctx.fillText('Best grade this atelier: — · Endless after Loom 8 · Sound: M to mute', 640, 544);
  ctx.restore();
}

export function drawDraft(ctx, G, pal) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.panelDeep;
  ctx.font = 'bold 40px monospace';
  ctx.fillText('LOOM ' + (G.wave) + ' CLEAR!', 640, 110);
  ctx.fillStyle = pal.ink;
  ctx.font = '19px monospace';
  ctx.fillText('Choose a weave pattern — it stays with you for the whole run.', 640, 142);
  const cw = 330, ch = 300, gap = 26;
  const total = cw * 3 + gap * 2;
  G.draft.forEach((w, i) => {
    const x = 640 - total / 2 + i * (cw + gap);
    const y = 180;
    const hot = G.draftPick === i + 1;
    ctx.fillStyle = pal.panelDeep;
    roundRect(ctx, x, y, cw, ch, 12);
    ctx.fill();
    ctx.strokeStyle = hot ? pal.goldHot : pal.gold;
    ctx.lineWidth = hot ? 4 : 2;
    ctx.stroke();
    ctx.fillStyle = pal.goldHot;
    ctx.font = 'bold 15px monospace';
    ctx.fillText('PRESS ' + (i + 1) + '  ·  TIER ' + w.tier, x + cw / 2, y + 30);
    ctx.fillStyle = pal.gold;
    ctx.font = '52px monospace';
    ctx.fillText(w.glyph, x + cw / 2, y + 100);
    ctx.fillStyle = pal.cream;
    ctx.font = 'bold 21px monospace';
    ctx.fillText(w.name, x + cw / 2, y + 140);
    ctx.fillStyle = '#e8d9ae';
    ctx.font = '16px monospace';
    wrapText(ctx, w.text, x + cw / 2, y + 172, cw - 36, 22);
  });
  ctx.fillStyle = pal.ink;
  ctx.font = '16px monospace';
  ctx.fillText('SCORE ' + String(G.score).padStart(6, '0') + '   ·   THREAD ×' + G.lives + '   ·   NEXT: LOOM ' + (G.wave + 1), 640, 540);
  ctx.restore();
}

function wrapText(ctx, text, cx, y, maxW, lh) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  lines.forEach((ln, i) => ctx.fillText(ln, cx, y + i * lh));
}

export function drawEnd(ctx, G, pal) {
  const grade = gradeFor(G);
  const gradeColor = grade === 'S' ? pal.goldDeep : grade === 'A' ? pal.jadeDeep : grade === 'B' ? pal.ink : '#d61f45';
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.panelDeep;
  ctx.font = 'bold 44px monospace';
  ctx.fillText(G.victory ? 'THE LOOM IS YOURS!' : 'GAME OVER', 640, 100);
  ctx.fillStyle = pal.ink;
  ctx.font = '18px monospace';
  ctx.fillText(
    G.victory ? 'All 8 looms woven · the Moth Queen felled · the atelier endures'
      : (G.deathReason || 'The thread ran out.') + ' — Loom ' + G.wave + '/8',
    640, 132,
  );
  // Grade, huge.
  ctx.fillStyle = gradeColor;
  ctx.font = 'bold 150px monospace';
  ctx.fillText(grade, 640, 280);
  ctx.fillStyle = pal.creamDim;
  ctx.font = 'bold 15px monospace';
  ctx.fillText('G R A D E', 640, 300);
  // Final score.
  ctx.fillStyle = pal.ink;
  ctx.font = 'bold 16px monospace';
  ctx.fillText('FINAL SCORE', 640, 340);
  ctx.fillStyle = pal.goldDeep;
  ctx.font = 'bold 46px monospace';
  ctx.fillText(String(G.score).padStart(6, '0'), 640, 392);
  // Full stats grid.
  const stats = [
    ['SPRITES TRAPPED', String(G.stats.trapped)],
    ['BIGGEST LOOP', String(G.stats.biggestLoop) + ' sprites'],
    ['THREADS CUT', String(G.stats.threadsCut)],
    ['CINCHES', String(G.stats.cinches)],
    ['PERFECT CINCHES', String(G.stats.perfects)],
    ['BEST COMBO', '×' + G.bestCombo],
    ['QUEENS FELLED', String(G.stats.bossesFelled) + ' / 3'],
    ['LOOMS CLEARED', String(Math.min(8, G.victory ? 8 : G.wave - 1)) + ' / 8'],
  ];
  const cw = 300, ch = 52;
  stats.forEach((row, i) => {
    const col = i % 2, r = Math.floor(i / 2);
    const x = 640 - cw - 12 + col * (cw + 24);
    const y = 420 + r * (ch + 8);
    ctx.fillStyle = pal.panelDeep;
    roundRect(ctx, x, y, cw, ch, 8);
    ctx.fill();
    ctx.strokeStyle = pal.gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#e8d9ae';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(row[0], x + 14, y + 22);
    ctx.fillStyle = pal.goldHot;
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(row[1], x + cw - 14, y + 24);
  });
  ctx.fillStyle = pal.panelDeep;
  roundRect(ctx, 640 - 300, 660, 600, 40, 10);
  ctx.fill();
  ctx.strokeStyle = pal.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = pal.goldHot;
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('▶  RUN AGAIN — PRESS R OR CLICK  ◀', 640, 687);
  ctx.restore();
}
