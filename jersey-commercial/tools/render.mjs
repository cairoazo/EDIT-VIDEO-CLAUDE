#!/usr/bin/env node
// Render the commercial to an MP4 (1080×1920, 30 fps, H.264 + AAC), frame by
// frame and deterministically, using headless Chromium + ffmpeg.
//
//   node tools/render.mjs                       → renders/snovax-beyond-the-limits.mp4
//   node tools/render.mjs --stills 2,6,10,16    → PNG stills only
//   node tools/render.mjs --from 13 --to 20 --scale 0.5 --out renders/scene4.mp4
//
// Needs: node ≥ 18, `npm i playwright` (or a global Playwright), ffmpeg on PATH.
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => {
  if (v.startsWith('--')) a.push([v.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
  return a;
}, []));
const FPS = 30;
const from = parseFloat(args.from ?? 0), to = parseFloat(args.to ?? 30);
const scale = parseFloat(args.scale ?? 1);
const out = path.resolve(ROOT, args.out ?? 'renders/snovax-beyond-the-limits.mp4');
fs.mkdirSync(path.dirname(out), { recursive: true });

// tiny static server
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const url = `http://127.0.0.1:${server.address().port}/index.html?render=1`;

let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: scale });
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
page.on('pageerror', (e) => console.log('[page error]', e.message));
await page.goto(url);
await page.waitForFunction(() => window.COMMERCIAL && window.COMMERCIAL.seek, null, { timeout: 180000 });
await page.evaluate(() => window.COMMERCIAL.ready);
const stage = await page.$('#stage');

const shoot = async (t, file) => {
  await page.evaluate((x) => window.COMMERCIAL.seek(x), t);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r())));
  return stage.screenshot({ type: file ? 'png' : 'jpeg', quality: file ? undefined : 94, path: file });
};

if (args.stills) {
  const dir = path.resolve(ROOT, args.dir ?? 'renders/stills');
  fs.mkdirSync(dir, { recursive: true });
  for (const s of String(args.stills).split(',').map(Number)) {
    const f = path.join(dir, `t${s.toFixed(2).padStart(5, '0')}.png`);
    await shoot(s, f);
    console.log('still', f);
  }
} else {
  // soundtrack straight from the page's OfflineAudioContext
  const wavB64 = await page.evaluate(() => window.COMMERCIAL.wav());
  const wav = out.replace(/\.mp4$/, '.wav');
  if (wavB64) fs.writeFileSync(wav, Buffer.from(wavB64, 'base64'));
  const frames = Math.round((to - from) * FPS);
  const ff = spawn('ffmpeg', [
    '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    ...(wavB64 ? ['-ss', String(from), '-t', String(to - from), '-i', wav] : []),
    '-vf', `scale=${Math.round(1080 * scale / 2) * 2}:${Math.round(1920 * scale / 2) * 2}:flags=lanczos,format=yuv420p`,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-profile:v', 'high', '-movflags', '+faststart',
    ...(wavB64 ? ['-c:a', 'aac', '-b:a', '256k', '-shortest'] : []),
    out,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let i = 0; i < frames; i++) {
    const buf = await shoot(from + i / FPS);
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 30 === 0) {
      const el = (Date.now() - t0) / 1000;
      console.log(`frame ${i}/${frames}  ${(from + i / FPS).toFixed(2)}s  elapsed ${el.toFixed(0)}s  eta ${((el / (i + 1)) * (frames - i - 1)).toFixed(0)}s`);
    }
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log('wrote', out);
}
await browser.close();
server.close();
