// End-to-end flow test for THREADBIND LOOM: clear wave 1 by cinching
// every sprite, take a draft pick, confirm wave 2 starts, restart with R,
// then force a game over and confirm RUN AGAIN restarts the run.
import http from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const repo = '/home/hatch/workspace/makefun-arcade/rojanon11';
const server = http.createServer((req, res) => {
  const p = join(repo, req.url.split('?')[0] === '/' ? 'game/index.html' : req.url.split('?')[0]);
  if (!existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' });
  res.end(readFileSync(p));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('PAGE ERROR:', String(e)));
await page.goto(`http://127.0.0.1:${port}/game/index.html?style=bold`);
await page.waitForTimeout(300);
await page.evaluate(() => window.__loom.posePlay());
await page.waitForTimeout(200);
await page.mouse.click(640, 360);
await page.waitForTimeout(200);

async function cinchAll() {
  // Teleport every free sprite into a small circle, loop it, cinch it.
  for (let round = 0; round < 12; round++) {
    const remaining = await page.evaluate(() => window.__loomGame.sprites.filter((s) => !s.trapped).length);
    if (remaining === 0 && (await page.evaluate(() => window.__loomGame.thread.loops.length)) === 0) break;
    await page.evaluate(() => {
      const g = window.__loomGame;
      const free = g.sprites.filter((s) => !s.trapped);
      free.forEach((s, i) => {
        const a = (i / Math.max(free.length, 1)) * Math.PI * 2;
        s.x = 640 + Math.cos(a) * 80; s.y = 356 + Math.sin(a) * 60; s.vx = 0; s.vy = 0;
      });
    });
    await page.mouse.move(640, 200);
    await page.mouse.down();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      await page.mouse.move(640 + Math.cos(a) * 180, 356 + Math.sin(a) * 120, { steps: 2 });
    }
    await page.mouse.up();
    await page.waitForTimeout(200);
    await page.mouse.click(640, 356, { button: 'right' });
    await page.waitForTimeout(1800);
  }
}

await cinchAll();
const afterWave1 = await page.evaluate(() => ({
  state: window.__loomGame.state,
  wave: window.__loomGame.wave,
  score: window.__loomGame.score,
  sprites: window.__loomGame.sprites.length,
  draftOffer: window.__loomGame.draftOffer.length,
}));
console.log('AFTER WAVE 1:', JSON.stringify(afterWave1));

// Pick draft card 2 by clicking its centre.
await page.mouse.click(640, 370);
await page.waitForTimeout(400);
const afterDraft = await page.evaluate(() => ({
  state: window.__loomGame.state,
  wave: window.__loomGame.wave,
  sprites: window.__loomGame.sprites.length,
  owned: window.__loomGame.weaves.owned.length,
}));
console.log('AFTER DRAFT:', JSON.stringify(afterDraft));

// Restart with R.
await page.keyboard.press('r');
await page.waitForTimeout(300);
const afterRestart = await page.evaluate(() => ({
  state: window.__loomGame.state,
  wave: window.__loomGame.wave,
  score: window.__loomGame.score,
  lives: window.__loomGame.lives,
}));
console.log('AFTER R:', JSON.stringify(afterRestart));

// Force game over: set lives to 1, trap a sprite so the spool is being
// chewed, and drain the spool to nearly nothing.
await page.evaluate(() => {
  const g = window.__loomGame;
  g.lives = 1;
  const s = g.sprites[0];
  if (s) { s.trapped = true; s.trappedIn = 999; }
  g.thread.loops = [{ id: 999, points: [{ x: 600, y: 300 }, { x: 700, y: 300 }, { x: 700, y: 400 }, { x: 600, y: 400 }], hp: 100, maxHp: 100, age: 0, capacity: 6 }];
  g.thread.threadHp = 0.5;
});
await page.waitForTimeout(600);
const gameOver = await page.evaluate(() => ({
  state: window.__loomGame.state,
  lives: window.__loomGame.lives,
}));
console.log('GAME OVER:', JSON.stringify(gameOver));

// RUN AGAIN with R.
await page.keyboard.press('r');
await page.waitForTimeout(300);
const runAgain = await page.evaluate(() => ({
  state: window.__loomGame.state,
  wave: window.__loomGame.wave,
  score: window.__loomGame.score,
  lives: window.__loomGame.lives,
}));
console.log('RUN AGAIN:', JSON.stringify(runAgain));

const pass = afterWave1.state === 'draft' && afterWave1.draftOffer === 3
  && afterDraft.state === 'playing' && afterDraft.wave === 2 && afterDraft.owned === 1
  && afterRestart.state === 'playing' && afterRestart.wave === 1 && afterRestart.score === 0
  && gameOver.state === 'gameover'
  && runAgain.state === 'playing' && runAgain.lives === 3;
console.log('E2E:', pass ? 'PASS' : 'FAIL');
await browser.close();
server.close();
process.exit(pass ? 0 : 1);
