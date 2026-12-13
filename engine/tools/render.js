// Render the page frame by frame with headless Chromium and encode with ffmpeg.
//   node engine/tools/render.js videos/<slug> stills 1.0 5.5 12   -> build/stills/t_XX.png (quick look)
//   node engine/tools/render.js videos/<slug> sheet 16             -> build/stills/sheet.png (contact sheet)
//   node engine/tools/render.js videos/<slug> check [step]          -> overlap QA report
//   node engine/tools/render.js videos/<slug> video [workers]      -> build/video_silent.mp4
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');          // repo root is served
const VIDEO = path.relative(ROOT, path.resolve(process.argv[2] || 'videos/karun-hazinesi'));
const BUILD = path.join(ROOT, VIDEO, 'build');
const ARGS = process.argv.slice(3);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png' };

function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); rsp.end(); return; }
      rsp.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(rsp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

async function openPage(browser, port) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => { console.error('PAGE ERROR', e.message); process.exitCode = 1; });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.error('console:', m.text()); });
  await page.goto(`http://127.0.0.1:${port}/engine/web/index.html?v=${encodeURIComponent(VIDEO)}`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  const info = await page.evaluate(() => window.setup());
  return { page, info };
}

async function main() {
  const mode = ARGS[0] || 'stills';
  const srv = await serve();
  const port = srv.address().port;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    if (mode === 'stills' || mode === 'sheet') {
      const { page, info } = await openPage(browser, port);
      console.log('setup', info);
      const out = path.join(BUILD, 'stills'); fs.mkdirSync(out, { recursive: true });
      let times = ARGS.slice(1).map(Number);
      if (mode === 'sheet') times = [];
      for (const t of times) {
        const t0 = Date.now();
        await page.evaluate((t) => window.renderAt(t), t);
        const f = path.join(out, `t_${t.toFixed(2)}.png`);
        await page.screenshot({ path: f, type: 'png' });
        console.log(f, Date.now() - t0, 'ms');
      }
      if (mode === 'sheet') {
        const n = Number(ARGS[1] || 16), cols = 4, rows = Math.ceil(n / cols);
        const files = [];
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) * info.duration / n;
          await page.evaluate((t) => window.renderAt(t), t);
          const f = path.join(out, `sheet_${String(i).padStart(2, '0')}.jpg`);
          await page.screenshot({ path: f, type: 'jpeg', quality: 80 }); files.push(f);
        }
        execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', path.join(out, 'sheet_%02d.jpg'),
          '-vf', `scale=270:480,tile=${cols}x${rows}:padding=6`, '-frames:v', '1', path.join(out, 'sheet.png')]);
        console.log(path.join(out, 'sheet.png'));
      }
      fs.writeFileSync(path.join(BUILD, 'cues.json'), JSON.stringify(await page.evaluate(() => window.getCues()), null, 1));
    } else if (mode === 'check') {
      // overlap QA every `step` seconds: toons inside props/each other, stickers over faces
      const { page, info } = await openPage(browser, port);
      const step = Number(ARGS[1] || 0.25);
      const seen = new Map();
      for (let t = 0; t < info.duration; t += step) {
        const r = await page.evaluate((t) => window.checkOverlaps(t), t);
        for (const i of r.issues) {
          const key = r.shot + ' ' + JSON.stringify({ ...i, depth: undefined, frac: undefined, dist: undefined, at: undefined });
          if (!seen.has(key)) seen.set(key, { shot: r.shot, first: t, last: t, worst: i });
          const e = seen.get(key); e.last = t;
          if ((i.depth || i.frac || 0) > (e.worst.depth || e.worst.frac || 0)) e.worst = i;
        }
      }
      if (!seen.size) console.log('overlap check: clean');
      for (const e of seen.values()) console.log(`${e.shot.padEnd(10)} ${e.first.toFixed(2)}-${e.last.toFixed(2)}s  ${JSON.stringify(e.worst)}`);
    } else if (mode === 'video') {
      const workers = Number(ARGS[1] || 4);
      const probe = await openPage(browser, port);
      const { duration, fps } = probe.info;
      fs.writeFileSync(path.join(BUILD, 'cues.json'), JSON.stringify(await probe.page.evaluate(() => window.getCues()), null, 1));
      await probe.page.close();
      const total = Math.ceil(duration * fps);
      console.log(`rendering ${total} frames @${fps}fps with ${workers} workers`);
      const per = Math.ceil(total / workers);
      const segs = [];
      const t0 = Date.now();
      let done = 0;
      await Promise.all(Array.from({ length: workers }, async (_, w) => {
        const a = w * per, b = Math.min(total, a + per);
        if (a >= b) return;
        const seg = path.join(BUILD, `seg_${w}.mp4`); segs[w] = seg;
        const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
          '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(fps), seg], { stdio: ['pipe', 'inherit', 'inherit'] });
        const { page } = await openPage(browser, port);
        for (let i = a; i < b; i++) {
          await page.evaluate((t) => window.renderAt(t), i / fps);
          const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
          if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
          done++;
          if (done % 60 === 0) { const el = (Date.now() - t0) / 1000; console.log(`${done}/${total}  ${el.toFixed(0)}s  eta ${((total - done) * el / done).toFixed(0)}s`); }
        }
        ff.stdin.end();
        await new Promise(r => ff.on('close', r));
        await page.close();
      }));
      const list = path.join(BUILD, 'segs.txt');
      fs.writeFileSync(list, segs.filter(Boolean).map(s => `file '${s}'`).join('\n'));
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', path.join(BUILD, 'video_silent.mp4')]);
      console.log('video done in', ((Date.now() - t0) / 1000).toFixed(0), 's');
    }
  } finally {
    await browser.close();
    srv.close();
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
