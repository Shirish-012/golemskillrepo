#!/usr/bin/env node
// Headless Motion Canvas render: starts a private Vite server, opens the editor in headless
// Chrome with ?render (the editor's own auto-render switch), streams browser errors to this
// terminal, waits until the exporter stops writing, then shuts everything down. Uses the
// project's saved Rendering settings (its .meta file): exporter, fps, size, range.
//
//   node tools/render.mjs <episode-slug | lab | project> [--port 9310] [--timeout 1800]
//                         [--settle 10] [--clean] [--expect <frames>] [--verbose]
//
//   <slug>   episodes/<slug>/project.ts  (expected frame count is taken from timeline.json)
//   lab      src/lab.ts                  (kit test bench)
//
// Output: output/<meta name>/NNNNNN.(png|jpg) or output/<meta name>.mp4 (FFmpeg exporter).
// Exit code 0 when frames/video appeared, 1 otherwise. Never touches an editor on :9000.
import {spawn} from 'node:child_process';
import {existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const project = args.find(a => !a.startsWith('--')) ?? 'project';
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def;
};
const port = Number(opt('port', '9310'));
const timeoutS = Number(opt('timeout', '1800'));
const settleS = Number(opt('settle', '10'));
const clean = args.includes('--clean');

const CHROME = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
].find(p => existsSync(p));
if (!CHROME) {
  console.error('render: no Chrome/Chromium/Brave found in /Applications');
  process.exit(1);
}

// Resolve the project file: an episode slug, or a project in src/.
const epDir = path.join(ROOT, 'episodes', project);
const isEpisode = existsSync(path.join(epDir, 'project.ts'));
const urlPath = isEpisode ? `episodes/${project}/project` : `src/${project}`;
const metaPath = path.join(ROOT, `${urlPath}.meta`);
if (!existsSync(path.join(ROOT, `${urlPath}.ts`))) {
  console.error(`render: no project at ${urlPath}.ts`);
  process.exit(1);
}
// An episode's format (script.json "format") decides its size. A new episode gets its .meta
// written here (size, 30 fps, JPEG frames); an existing .meta with the wrong size is an error,
// never silently changed.
if (isEpisode && existsSync(path.join(epDir, 'script.json'))) {
  const format = JSON.parse(readFileSync(path.join(epDir, 'script.json'), 'utf8')).format ?? 'short';
  const want = {short: [1080, 1920], long: [1920, 1080]}[format];
  if (!want) {
    console.error(`render: unknown format '${format}' in episodes/${project}/script.json (short | long)`);
    process.exit(1);
  }
  if (!existsSync(metaPath)) {
    const fresh = {
      version: 1,
      shared: {background: null, range: [0, null], size: {x: want[0], y: want[1]}, audioOffset: 0},
      preview: {fps: 30, resolutionScale: 0.5},
      rendering: {fps: 30, resolutionScale: 1, colorSpace: 'srgb', exporter: {name: '@motion-canvas/core/image-sequence', options: {fileType: 'image/jpeg', quality: 96, groupByScene: false}}},
      name: project,
    };
    writeFileSync(metaPath, JSON.stringify(fresh, null, 2));
    console.log(`render: wrote ${path.relative(ROOT, metaPath)} (${format}, ${want[0]}x${want[1]})`);
  }
  const size = JSON.parse(readFileSync(metaPath, 'utf8')).shared?.size ?? {};
  if (size.x !== want[0] || size.y !== want[1]) {
    console.error(`render: '${project}' is a ${format} episode (${want[0]}x${want[1]}) but ${path.relative(ROOT, metaPath)} has size ${size.x}x${size.y}: fix shared.size`);
    process.exit(1);
  }
}
const meta = existsSync(metaPath) ? JSON.parse(readFileSync(metaPath, 'utf8')) : {};
const outName = meta.name ?? urlPath;
const outDir = path.join(ROOT, 'output', outName);
const outMp4 = path.join(ROOT, 'output', `${outName}.mp4`);
let expect = Number(opt('expect', '0'));
if (!expect && isEpisode && existsSync(path.join(epDir, 'timeline.json'))) {
  const fps = meta.rendering?.fps ?? 30;
  expect = Math.floor(JSON.parse(readFileSync(path.join(epDir, 'timeline.json'), 'utf8')).duration * fps) - 1;
}
// The FFmpeg exporter writes output/<name>.mp4 itself. With image sequences that file is
// tools/master.mjs's product, so it must never be read as render progress.
const ffmpegExport = String(meta.rendering?.exporter?.name ?? '').includes('ffmpeg');
if (clean) {
  rmSync(outDir, {recursive: true, force: true});
  // image sequences: keep the mastered mp4, but say it no longer matches the new frames
  if (ffmpegExport) rmSync(outMp4, {force: true});
  else if (existsSync(outMp4)) console.log(`render: ${path.relative(ROOT, outMp4)} is from the previous frames: run node tools/master.mjs ${project} after this render`);
}

const kids = [];
const stop = code => {
  for (const k of kids) {
    try {
      process.kill(-k.pid, 'SIGTERM');
    } catch {
      try {
        k.kill('SIGTERM');
      } catch {}
    }
  }
  process.exit(code);
};
process.on('SIGINT', () => stop(130));

const vite = spawn(path.join(ROOT, 'node_modules', '.bin', 'vite'), ['--port', String(port), '--strictPort'], {
  cwd: ROOT,
  detached: true,
  stdio: ['ignore', 'pipe', 'pipe'],
});
kids.push(vite);
let viteLog = '';
vite.stdout.on('data', d => (viteLog += d));
vite.stderr.on('data', d => (viteLog += d));

const waitFor = async (fn, ms, what) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await fn()) return true;
    await new Promise(r => setTimeout(r, 250));
  }
  throw new Error(`timed out waiting for ${what}`);
};

const count = () => {
  if (ffmpegExport) return existsSync(outMp4) ? -1 : 0;
  if (!existsSync(outDir)) return 0;
  return readdirSync(outDir).filter(f => /\.(png|jpe?g|webp)$/.test(f)).length;
};

// Stream page errors/warnings over the DevTools protocol (Node's built-in WebSocket).
// --verbose relays every console message. If no frames appear, the editor's on-screen text
// (where Motion Canvas shows scene errors) is dumped before giving up.
let pageErrors = 0;
let pageWs = null;
const verbose = args.includes('--verbose');
async function pageText() {
  if (!pageWs) return '(no devtools connection)';
  return await new Promise(resolve => {
    const id = 9001;
    const prev = pageWs.onmessage;
    const timer = setTimeout(() => resolve('(page did not answer: main thread busy or hung)'), 5000);
    pageWs.onmessage = ev => {
      const m = JSON.parse(ev.data);
      if (m.id === id) {
        clearTimeout(timer);
        pageWs.onmessage = prev;
        resolve(m.result?.result?.value ?? '(no text)');
      } else prev?.(ev);
    };
    pageWs.send(JSON.stringify({id, method: 'Runtime.evaluate', params: {expression: 'document.body.innerText.slice(0, 2500)', returnByValue: true}}));
  });
}
async function watchConsole(debugPort) {
  let target;
  await waitFor(async () => {
    try {
      const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
      target = list.find(t => t.type === 'page' && t.url.includes(urlPath));
      return !!target;
    } catch {
      return false;
    }
  }, 30000, 'devtools');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  pageWs = ws;
  ws.onopen = () => {
    ws.send(JSON.stringify({id: 1, method: 'Runtime.enable'}));
    ws.send(JSON.stringify({id: 2, method: 'Log.enable'}));
  };
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    let msg = null;
    if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      msg = `exception: ${d.exception?.description ?? d.text}`;
    } else if (m.method === 'Runtime.consoleAPICalled' && (verbose || ['error', 'warning'].includes(m.params.type))) {
      msg = `${m.params.type}: ${m.params.args.map(a => a.value ?? a.description ?? '').join(' ')}`;
    } else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') {
      msg = `log: ${m.params.entry.text} ${m.params.entry.url ?? ''}`;
    }
    if (msg && !/DevTools|favicon|preload/.test(msg)) {
      pageErrors++;
      console.log(`\n[browser] ${msg.split('\n').slice(0, 6).join('\n          ')}`);
    }
  };
}

try {
  await waitFor(() => /Local:|ready in/i.test(viteLog), 60000, 'vite');
  const profile = mkdtempSync(path.join(tmpdir(), 'mc-render-'));
  const url = `http://localhost:${port}/${urlPath}?render`;
  const debugPort = port + 1;
  const chrome = spawn(
    CHROME,
    [
      '--headless=new',
      `--user-data-dir=${profile}`,
      `--remote-debugging-port=${debugPort}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      '--autoplay-policy=no-user-gesture-required',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--window-size=1600,1000',
      url,
    ],
    {detached: true, stdio: 'ignore'},
  );
  kids.push(chrome);
  console.log(`render: ${url}${expect ? `  (expect ~${expect + 1} frames)` : ''}`);
  watchConsole(debugPort).catch(e => console.log(`render: console watch off (${e.message})`));
  const t0 = Date.now();
  let last = -2;
  let lastChange = Date.now();
  let lastMp4Size = -1;
  for (;;) {
    await new Promise(r => setTimeout(r, 1000));
    const n = count();
    if (n === -1) {
      // FFmpeg exporter: finished when the file size stops growing.
      const size = statSync(outMp4).size;
      if (size === lastMp4Size && Date.now() - lastChange > settleS * 1000) break;
      if (size !== lastMp4Size) lastChange = Date.now();
      lastMp4Size = size;
      continue;
    }
    if (n !== last) {
      last = n;
      lastChange = Date.now();
      const fps = n / Math.max(1, (Date.now() - t0) / 1000);
      process.stdout.write(`\rrender: ${n}${expect ? `/${expect + 1}` : ''} frames  (${((Date.now() - t0) / 1000).toFixed(0)} s, ${fps.toFixed(1)} fps)   `);
    }
    if (expect && n >= expect && Date.now() - lastChange > 3000) break;
    if (n > 0 && Date.now() - lastChange > settleS * 1000) break;
    if (Date.now() - t0 > timeoutS * 1000) throw new Error('render timed out');
    if (n === 0 && Date.now() - t0 > 90000) {
      console.log(`\n--- editor text ---\n${await pageText()}`);
      throw new Error('no frames after 90 s (see [browser] errors and editor text above / vite log)');
    }
  }
  const n = count();
  console.log(`\nrender: done, ${n === -1 ? outMp4 : `${n} frames in ${outDir}`} in ${((Date.now() - t0) / 1000).toFixed(1)} s${pageErrors ? `, ${pageErrors} browser errors` : ''}`);
  rmSync(profile, {recursive: true, force: true});
  stop(n === 0 ? 1 : 0);
} catch (e) {
  console.error(`\nrender: ${e.message}\n--- vite ---\n${viteLog.slice(-2000)}`);
  stop(1);
}
