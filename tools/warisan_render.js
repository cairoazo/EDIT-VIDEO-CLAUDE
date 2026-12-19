// Render warisan/index.html (GSAP timeline on window.__timelines.main) to frames or MP4.
//   node tools/warisan_render.js snap <outDir> 1,5,9          -> PNG stills at those seconds
//   node tools/warisan_render.js video <out.mp4> [fps] [scale] -> silent H.264 video
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

(async () => {
  const [mode, out, arg3, arg4] = process.argv.slice(2);
  const scale = parseFloat(arg4 || '1');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: scale });
  await page.goto('file://' + path.resolve(__dirname, '../warisan/index.html'));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const dur = await page.evaluate(() => window.__duration);
  const seek = (t) => page.evaluate((t) => { window.__timelines.main.seek(t, false); }, t);

  if (mode === 'snap') {
    fs.mkdirSync(out, { recursive: true });
    for (const t of arg3.split(',').map(Number)) {
      await seek(t);
      await page.screenshot({ path: path.join(out, `t${String(t).padStart(5, '0')}.png`) });
    }
  } else {
    const fps = parseInt(arg3 || '30', 10);
    const W = Math.round(1080 * scale), H = Math.round(1920 * scale);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
      '-vf', `scale=${W}:${H}`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', out],
      { stdio: ['pipe', 'inherit', 'inherit'] });
    const n = Math.round(dur * fps);
    for (let i = 0; i < n; i++) {
      await seek(i / fps);
      const buf = await page.screenshot({ type: 'jpeg', quality: 94 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if (i % 150 === 0) console.log(`frame ${i}/${n}`);
    }
    ff.stdin.end();
    await new Promise((r) => ff.on('close', r));
  }
  await browser.close();
  console.log('done', dur);
})();
