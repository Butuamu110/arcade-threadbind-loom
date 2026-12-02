// Screenshot + playtest driver for THREADBIND LOOM.
// Serves the repo over local HTTP (ES modules need http, not file://),
// opens the game in headless Chromium, poses each screen with the game's
// own __loom hooks, and writes real renders to screenshots/.
// Also runs a scripted playtest: draws a loop with the mouse, cinches it,
// and verifies the score moves and the state changes (PLAYING proof).
// Usage: node tools/shots.mjs [--style flat|bold|depth|iso] [--variants]
import http from 'node:http';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const repo = fileURLToPath(new URL('..', import.meta.url));
const shotsDir = join(repo, 'screenshots');
const variantsDir = join(repo, 'tools', 'variants');
mkdirSync(shotsDir, { recursive: true });
mkdirSync(variantsDir, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png' };

function serve() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = decodeURIComponent(req.url.split('?')[0]);
      const path = join(repo, url === '/' ? 'game/index.html' : url);
      if (!path.startsWith(repo) || !existsSync(path)) { res.writeHead(404); res.end('not found'); return; }
      res.writeHead(200, { 'Content-Type': MIME[extname(path)] || 'application/octet-stream' });
      res.end(readFileSync(path));
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

const args = process.argv.slice(2);
const onlyStyle = (args.find((a) => a.startsWith('--style=')) || '').split('=')[1] || null;
const doVariants = args.includes('--variants');

const server = await serve();
const port = server.address().port;
const base = `http://127.0.0.1:${port}/game/index.html`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('PAGE ERROR:', String(e)));
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE ERROR:', m.text()); });

async function shot(style, pose, out) {
  await page.goto(base + '?style=' + style, { waitUntil: 'load' });
  await page.waitForTimeout(400);
  await page.evaluate((p) => window.__loom[p](), pose);
  // The needle follows the mouse every frame, so for the cover pose park
  // the mouse at the loop's lower-right rim — the needle (ringed as YOU)
  // lands there instead of hiding behind the boss at centre field.
  if (pose === 'poseCover') await page.mouse.move(1015, 520);
  await page.waitForTimeout(500);
  await page.screenshot({ path: out, type: 'jpeg', quality: 88 });
  console.log('wrote', out);
}

async function measureJpeg(path) {
  // Load the JPEG into a canvas in the page and measure luminance stats.
  const buf = readFileSync(path).toString('base64');
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = 'data:image/jpeg;base64,' + b64;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let sum = 0, sum2 = 0, n = 0, bright = 0;
    for (let i = 0; i < d.length; i += 16) {
      const lum = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      sum += lum; sum2 += lum * lum; n++;
      if (lum > 90) bright++;
    }
    const mean = sum / n;
    const std = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
    return { mean: +mean.toFixed(1), contrast: +std.toFixed(1), density: +(bright / n).toFixed(3), w: img.width, h: img.height };
  }, buf);
}

const report = { style: onlyStyle || 'bold', files: {} };

// --- Variant covers for the duel ladder ---
if (doVariants) {
  for (const style of ['flat', 'bold', 'depth', 'iso']) {
    const out = join(variantsDir, 'cover-' + style + '.jpg');
    await shot(style, 'poseCover', out);
    report.files['cover-' + style] = await measureJpeg(out);
  }
}

// --- Final set (default style, or --style=X) ---
const style = onlyStyle || 'bold';
await shot(style, 'poseCover', join(shotsDir, '1-cover.jpg'));
await shot(style, 'poseTitle', join(shotsDir, '2-title.jpg'));
await shot(style, 'poseDraft', join(shotsDir, '3-choice.jpg'));
await shot(style, 'poseEnd', join(shotsDir, '4-end.jpg'));
for (const f of ['1-cover.jpg', '2-title.jpg', '3-choice.jpg', '4-end.jpg']) {
  report.files[f] = await measureJpeg(join(shotsDir, f));
}

// --- Playtest: draw a loop by mouse, cinch it, verify score moves ---
await page.goto(base + '?style=' + style, { waitUntil: 'load' });
await page.waitForTimeout(300);
await page.evaluate(() => window.__loom.posePlay());
await page.waitForTimeout(300);
await page.mouse.click(640, 360); // ENTER equivalent: start the run
await page.waitForTimeout(400);
const before = await page.evaluate(() => ({
  state: window.__loomGame.state,
  score: window.__loomGame.score,
  sprites: window.__loomGame.sprites.length,
}));
// Drag a big circle with the mouse to lay a loop.
await page.mouse.move(640, 200);
await page.mouse.down();
for (let i = 0; i <= 40; i++) {
  const a = (i / 40) * Math.PI * 2;
  await page.mouse.move(640 + Math.cos(a) * 180, 356 + Math.sin(a) * 120, { steps: 2 });
}
await page.mouse.up();
await page.waitForTimeout(300);
const looped = await page.evaluate(() => ({
  loops: window.__loomGame.thread.loops.length,
  trapped: window.__loomGame.sprites.filter((s) => s.trapped).length,
}));
// Cinch with a real right-click (SPACE is the same path; headless
// keyboard focus proved flaky, the mouse path is the primary control).
await page.mouse.click(640, 356, { button: 'right' });
await page.waitForTimeout(2500);
const after = await page.evaluate(() => ({
  state: window.__loomGame.state,
  score: window.__loomGame.score,
  sprites: window.__loomGame.sprites.length,
  combo: window.__loomGame.combo,
}));
console.log('PLAYTEST before:', JSON.stringify(before));
console.log('PLAYTEST looped:', JSON.stringify(looped));
console.log('PLAYTEST after :', JSON.stringify(after));
report.playtest = { before, looped, after };
report.playing = after.state === 'playing' && (after.score > before.score || after.sprites < before.sprites);
console.log('PLAYING:', report.playing ? 'YES' : 'NO');

writeFileSync(join(repo, 'tools', 'shot-report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await browser.close();
server.close();
