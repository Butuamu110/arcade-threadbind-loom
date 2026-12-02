// HUD: the arcade frame. SCORE big at top centre, thread spools (lives)
// top-left, LOOM + WAVE top-right, combo + tension meter as a bottom bar,
// controls named along the bottom edge. Every gameplay shot carries it.
import { W, H } from './config.js';
import { perfectWindow } from './thread.js';
import { roundRect } from './render.js';

export function drawHud(ctx, G, pal) {
  ctx.save();
  // Top bar: deep-jade panel, cream + gold on it.
  ctx.fillStyle = pal.panelDeep;
  ctx.fillRect(0, 0, W, 64);
  ctx.strokeStyle = pal.panelDeep;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 64); ctx.lineTo(W, 64); ctx.stroke();
  // Lives: thread spools, top-left.
  ctx.fillStyle = pal.cream;
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('THREAD', 18, 26);
  for (let i = 0; i < 5; i++) {
    const x = 24 + i * 30;
    ctx.beginPath();
    ctx.arc(x, 44, 9, 0, Math.PI * 2);
    if (i < G.lives) {
      ctx.fillStyle = pal.gold;
      ctx.fill();
      ctx.strokeStyle = pal.cream;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(255,243,214,0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  // Score, top centre — always the biggest number on screen.
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.creamDim;
  ctx.font = 'bold 14px monospace';
  ctx.fillText('S C O R E', 640, 24);
  ctx.fillStyle = pal.goldHot;
  ctx.font = 'bold 34px monospace';
  ctx.fillText(String(G.score).padStart(6, '0'), 640, 56);
  // Loom + wave, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = pal.cream;
  ctx.font = 'bold 17px monospace';
  ctx.fillText('LOOM ' + G.wave + '/8', W - 18, 26);
  ctx.fillStyle = pal.cream;
  ctx.font = 'bold 15px monospace';
  ctx.fillText(G.loom.season + ' · ' + G.loom.pattern.toUpperCase(), W - 18, 48);
  // Combo badge under the score when it matters.
  if (G.combo >= 2) {
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.goldDeep;
    ctx.font = 'bold 22px monospace';
    ctx.fillText('COMBO ×' + G.combo, 640, 92);
  }
  // Tension meter: bottom-centre, with the gold PERFECT window marked.
  const mw = 420, mx = 640 - mw / 2, my = H - 52;
  const win = perfectWindow(G);
  const tension = G.thread.loops.length > 0
    ? Math.max(...G.thread.loops.map((l) => l.tension)) : 0;
  ctx.fillStyle = pal.panel;
  roundRect(ctx, mx - 12, my - 22, mw + 24, 40, 8);
  ctx.fill();
  ctx.fillStyle = pal.cream;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('LOOP TENSION', mx - 8, my - 6);
  ctx.textAlign = 'right';
  ctx.fillText(G.thread.loops.length > 0 ? Math.round(tension * 100) + '%' : 'NO LOOP', mx + mw + 8, my - 6);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(mx, my, mw, 10);
  ctx.fillStyle = 'rgba(255,230,102,0.55)';
  ctx.fillRect(mx + mw * win.low, my, mw * (win.high - win.low), 10);
  ctx.fillStyle = tension > 0.8 ? '#ff8fa3' : pal.gold;
  ctx.fillRect(mx, my, mw * Math.min(1, tension), 10);
  // Gold outline around the PERFECT window, drawn over the fill so the
  // zone stays visible at any tension.
  ctx.strokeStyle = pal.goldHot;
  ctx.lineWidth = 2;
  ctx.strokeRect(mx + mw * win.low, my, mw * (win.high - win.low), 10);
  ctx.strokeStyle = pal.cream;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(mx, my, mw, 10);
  // PERFECT WINDOW label on a dark chip beside the meter — gold text on
  // cream paper was invisible, so the label gets its own dark panel.
  const chipX = mx + mw + 20, chipW = 118;
  ctx.fillStyle = pal.jadeDeep;
  roundRect(ctx, chipX, my - 22, chipW, 40, 8);
  ctx.fill();
  ctx.fillStyle = pal.goldHot;
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PERFECT', chipX + chipW / 2, my - 7);
  ctx.fillText('WINDOW', chipX + chipW / 2, my + 9);
  // Bottom control bar: every button named.
  ctx.fillStyle = pal.panelDeep;
  ctx.fillRect(0, H - 26, W, 26);
  ctx.fillStyle = pal.cream;
  ctx.font = '13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    'MOUSE move needle · HOLD LMB weave thread · SPACE / RMB CINCH · 1-3 draft · R restart · M sound ' + (G.muted ? 'OFF' : 'ON') +
    '   ·   ATELIER THREAD Lv.' + G.atelierLevel + ' (permanent)',
    640, H - 8,
  );
  // Owned weaves, bottom-left above the bar.
  if (G.upgrades.owned.length > 0) {
    ctx.textAlign = 'left';
    ctx.fillStyle = pal.jadeDeep;
    ctx.font = 'bold 13px monospace';
    ctx.fillText('WEAVES: ' + G.upgrades.owned.join(' · ').toUpperCase(), 18, H - 62);
  }
  // Banner + message. The boss nameplate carries the boss banner, so the
  // wave banner stays quiet on boss waves (no text collision).
  if (G.bannerLife > 0 && !G.boss) {
    ctx.globalAlpha = Math.min(1, G.bannerLife);
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.panelDeep;
    ctx.font = 'bold 30px monospace';
    ctx.fillText(G.banner, 640, 150);
    ctx.fillStyle = pal.ink;
    ctx.font = '17px monospace';
    ctx.fillText(G.loom.line, 640, 178);
    ctx.globalAlpha = 1;
  }
  if (G.msgLife > 0) {
    ctx.globalAlpha = Math.min(1, G.msgLife);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d61f45';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(G.msg, 640, 210);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
