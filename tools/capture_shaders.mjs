// Writes down every shader program a placed game uses, so that its page can prepare them while the game is still being downloaded.
//
//   node tools/capture_shaders.mjs <slug> ["wait 8; click .36 .81; wait 12; key 2 5 1; hold F2; click .5 .5; wait 3"]
//
// A browser compiles shaders when a game first asks for them, one after the other, and everything stands still meanwhile (16 s in the first
// build of hand-signs). Programs it has seen before come from its cache. The page therefore compiles the same sources in the background, all
// at once, during the download. The steps play a little of the game: what they never show is not prepared, only slower the first time.
// QUERY='?meter&auto' adds to the address, for a game that plays by itself when asked there.
// Uses an invisible Chrome with an empty profile and serves the site itself. Run again after every new build (build_unity_web.sh does).
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const [, , slug, steps = 'wait 5'] = process.argv;
const root = resolve(import.meta.dirname, '..'), out = join(root, slug, 'Build', 'shaders.json.gz');
rmSync(out, { force: true });
const server = createServer((req, res) => {
  const path = join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  try { const data = readFileSync(path); res.setHeader('Content-Type', path.endsWith('.html') ? 'text/html' : path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'application/octet-stream'); res.end(data); }
  catch { res.statusCode = 404; res.end(); }
}).listen(0, '127.0.0.1');
await new Promise(r => server.on('listening', r));

const profile = mkdtempSync(join(tmpdir(), 'mocks-shaders-')), W = 960, H = 540;
const chrome = spawn(process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
  '--ignore-gpu-blocklist', '--no-first-run', '--mute-audio', `--window-size=${W},${H}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const quit = code => { chrome.kill(); server.close(); setTimeout(() => { try { rmSync(profile, { recursive: true, force: true }); } catch { /* still being closed */ } process.exit(code); }, 1500); };
setTimeout(() => { console.error('capture_shaders: took too long'); quit(1); }, 300000);
const port = await new Promise(r => { let text = ''; chrome.stderr.on('data', d => { const m = (text += d).match(/127\.0\.0\.1:(\d+)/); if (m) r(m[1]); }); });
const sleep = s => new Promise(r => setTimeout(r, s * 1000));
const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const waiting = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) waiting.get(m.id)?.(m.result); };
const send = (method, params = {}) => new Promise(r => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async x => (await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result?.value;

await send('Page.enable');
await send('Emulation.setFocusEmulationEnabled', { enabled: true });
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
  const P = WebGL2RenderingContext.prototype, source = new Map(), parts = new Map(), names = new Map(), all = window.__programs = [];
  const wrap = (k, f) => { const o = P[k]; P[k] = function (...a) { f(...a); return o.apply(this, a); }; };
  wrap('shaderSource', (s, t) => source.set(s, t));
  wrap('attachShader', (p, s) => { if (!parts.has(p)) parts.set(p, []); parts.get(p).push(source.get(s)); });
  wrap('bindAttribLocation', (p, i, n) => { if (!names.has(p)) names.set(p, []); names.get(p).push([i, n]); });
  wrap('linkProgram', p => all.push([...parts.get(p), names.get(p) || []]));
})()` });
await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/${slug}/${process.env.QUERY ?? ''}` });
for (let i = 0; ; i++) {
  if (await js("(() => { const b = document.querySelector('#unity-loading-bar'); return !!b && getComputedStyle(b).display === 'none'; })()")) break;
  if (i > 200) { console.error('capture_shaders: the game never started'); quit(1); await sleep(9); }
  await sleep(.5);
}
const mouse = (type, x, y, more = {}) => send('Input.dispatchMouseEvent', { type, x: x * W, y: y * H, ...more });
for (const [what, ...a] of steps.split(';').map(s => s.trim().split(/\s+/))) {
  if (what === 'wait') await sleep(+a[0]);
  else if (what === 'click') { await mouse('mouseMoved', ...a); await sleep(.2); await mouse('mousePressed', ...a, { button: 'left', buttons: 1, clickCount: 1 }); await sleep(.2); await mouse('mouseReleased', ...a, { button: 'left', clickCount: 1 }); }
  else if (what === 'hold') { // hold KeyW 1.5, hold F2 .1: any key by its code
    const [code, time = .12] = a, vk = { Space: 32, Enter: 13, ShiftLeft: 16 }[code] ?? (/^F\d+$/.test(code) ? 111 + +code.slice(1) : code.slice(-1).charCodeAt(0));
    const key = { code, windowsVirtualKeyCode: vk, key: code.startsWith('Key') ? code.slice(3).toLowerCase() : code === 'Space' ? ' ' : code };
    await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...key }); await sleep(+time); await send('Input.dispatchKeyEvent', { type: 'keyUp', ...key }); await sleep(.1);
  }
  else if (what === 'key') for (const k of a) { const key = { key: k, code: 'Digit' + k, windowsVirtualKeyCode: k.charCodeAt(0) }; await send('Input.dispatchKeyEvent', { type: 'keyDown', text: k, ...key }); await sleep(.12); await send('Input.dispatchKeyEvent', { type: 'keyUp', ...key }); await sleep(.25); }
}
const programs = JSON.parse(await js('JSON.stringify(__programs)')), seen = new Set(), list = programs.filter(p => { const k = JSON.stringify(p); return !seen.has(k) && seen.add(k); });
writeFileSync(out, gzipSync(JSON.stringify(list), { level: 9 }));
console.log(`Captured ${list.length} shader programs of ${slug} (${(readFileSync(out).length / 1024).toFixed(0)} KB)`);
quit(0);
