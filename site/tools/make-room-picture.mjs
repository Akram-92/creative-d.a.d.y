// Takes the two pictures of the 3D room that the homepage shows until the real room is built: public/3d/room.webp and room-phone.webp.
// Run again after changing the room:  npm run dev  in one window, then  node tools/make-room-picture.mjs http://127.0.0.1:4321/
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const url = process.argv[2] ?? 'http://127.0.0.1:4321/', browser = process.env.BROWSER_PATH ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const edge = spawn(browser, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'hero-'))}`, '--no-first-run', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const ws = new WebSocket(await new Promise((done) => { let s = ''; edge.stderr.on('data', (c) => { s += c; const m = s.match(/ws:\/\/\S+/); if (m) done(m[0]); }); }));
await new Promise((done) => { ws.onopen = done; });
let id = 0; const waiting = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); waiting.get(m.id)?.(m.result ?? m); waiting.delete(m.id); };
const send = (method, params = {}, sessionId) => new Promise((done) => { waiting.set(++id, done); ws.send(JSON.stringify({ id, method, params, sessionId })); });

// The room stands partly outside the window on the page, so it is moved to the middle, drawn once, and cut out with its margin.
const take = `(() => {
  const { studio, fit: { box }, wide, W, H, MARGIN } = window.room, gl = document.querySelector('canvas.gl'), mid = [(box[0] + box[1]) / 2, (box[2] + box[3]) / 2];
  Object.assign(studio.state, wide, { design: 0, code: 0, social: 0, phone: 0, r0: 0, r1: 0, r2: 0, sx: -mid[0] / W, sy: -mid[1] / H }); studio.ptr.x = studio.ptr.y = 0; studio.render(1);
  const k = gl.width / W, w = (box[1] - box[0]) * (1 + MARGIN * 2), h = (box[3] - box[2]) * (1 + MARGIN * 2), c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(gl, (W - w) / 2 * k, (H - h) / 2 * k, w * k, h * k, 0, 0, c.width, c.height);
  return c.width + 'x' + c.height + '|' + c.toDataURL('image/webp', 0.86);
})()`;
for (const [file, width, height, deviceScaleFactor] of [['room', 1440, 900, 2], ['room-phone', 390, 844, 3]]) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }), { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const ask = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true }, sessionId)).result?.value;
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: width < 500 }, sessionId);
  await send('Page.navigate', { url: `${url}#services` }, sessionId); // a link to a section skips the opening
  for (let n = 0; n < 250 && !(await ask('!!(window.room && window.studioReady)')); n++) await new Promise((done) => setTimeout(done, 200));
  const [size, data] = (await ask(take)).split('|'), bytes = Buffer.from(data.split(',')[1], 'base64');
  writeFileSync(new URL(`../public/3d/${file}.webp`, import.meta.url), bytes); console.log(file, size, `${Math.round(bytes.length / 1024)} KB`);
  await send('Target.closeTarget', { targetId });
}
send('Browser.close'); setTimeout(() => process.exit(0), 800);
