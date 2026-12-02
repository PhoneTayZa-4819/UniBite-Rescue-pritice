// Offline render driver: serves the repo locally, opens render.html in headless
// Chromium (WebGL via SwiftShader) and writes WebP frames into /assets.
//
//   node render.mjs hero              -> assets/frames/{desktop,mobile}/hero-XXX.webp
//   node render.mjs products          -> assets/products/<id>.webp (+ @2x for modal)
//   node render.mjs preview 0 0.5 1   -> out/preview-*.webp (quick look at given t values)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const FRAMES = Number(process.env.FRAMES || 120);
const RENDER_SIZE = Number(process.env.RENDER_SIZE || 1400);
const DESKTOP = Number(process.env.DESKTOP || 960);
const MOBILE = Number(process.env.MOBILE || 560);

const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json' };
function serve() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
      if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}
const save = (file, dataUrl) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
  return fs.statSync(file).size;
};

const mode = process.argv[2] || 'preview';
const server = await serve();
const port = server.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1600 } });
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${port}/tools/render/render.html`);
await page.waitForFunction(() => window.UB_READY === true, null, { timeout: 60000 });

const t0 = Date.now();
if (mode === 'hero' || mode === 'preview') {
  await page.evaluate((s) => window.UB.setupHero(s), RENDER_SIZE);
  const ts = mode === 'preview'
    ? process.argv.slice(3).map(Number)
    : Array.from({ length: FRAMES }, (_, i) => i / (FRAMES - 1));
  let total = { d: 0, m: 0 };
  for (let i = 0; i < ts.length; i++) {
    const outs = [{ width: DESKTOP, height: DESKTOP, quality: 0.78 }, { width: MOBILE, height: MOBILE, quality: 0.74 }];
    const [d, m] = await page.evaluate(([t, o]) => window.UB.heroFrame(t, o), [ts[i], outs]);
    const name = mode === 'preview' ? `preview-${ts[i].toFixed(2)}` : `hero-${String(i).padStart(3, '0')}`;
    if (mode === 'preview') {
      total.d += save(path.join(here, 'out', `${name}.webp`), d);
    } else {
      total.d += save(path.join(root, 'assets/frames/desktop', `${name}.webp`), d);
      total.m += save(path.join(root, 'assets/frames/mobile', `${name}.webp`), m);
    }
    if (i % 10 === 0 || mode === 'preview') console.log(`frame ${i + 1}/${ts.length} t=${ts[i].toFixed(3)} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  }
  console.log(`desktop total ${(total.d / 1024).toFixed(0)} KB, mobile total ${(total.m / 1024).toFixed(0)} KB`);
}
if (mode === 'products') {
  const only = process.argv.slice(3);
  const ids = only.length ? only : await page.evaluate(() => window.UB.ids());
  for (const id of ids) {
    const outs = [{ width: 640, height: 480, quality: 0.8 }, { width: 1120, height: 840, quality: 0.8 }];
    const [sm, lg] = await page.evaluate(([id, o]) => window.UB.product(id, 1500, 1125, o), [id, outs]);
    const a = save(path.join(root, 'assets/products', `${id}.webp`), sm);
    const b = save(path.join(root, 'assets/products', `${id}@2x.webp`), lg);
    console.log(`${id}: ${(a / 1024).toFixed(0)} KB / ${(b / 1024).toFixed(0)} KB`);
  }
}
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
await browser.close();
server.close();
