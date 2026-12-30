// Paints the studio's surface textures (no photos, nothing to license). Run: node tools/make-textures.mjs
// Every "-n" file is the matching relief map. All surfaces tile.
import sharp from 'sharp';
import { mkdirSync, statSync } from 'node:fs';

const OUT = new URL('../public/3d/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const file = (n) => decodeURIComponent(new URL(`${n}.webp`, OUT).pathname).replace(/^\/([A-Z]:)/i, '$1');

// ---- noise that repeats every `per` cells ----
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n;
function noise(x, y, perX, perY, s) {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const h = (i, j) => hash(mod(xi + i, perX), mod(yi + j, perY), s);
  return (h(0, 0) * (1 - a) + h(1, 0) * a) * (1 - b) + (h(0, 1) * (1 - a) + h(1, 1) * a) * b;
}
const fbm = (u, v, fx, fy, oct, s) => { let t = 0, a = 0.5, n = 0; for (let i = 0; i < oct; i++) { t += a * noise(u * fx, v * fy, fx, fy, s + i); n += a; a *= 0.5; fx *= 2; fy *= 2; } return t / n; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

async function save(name, size, shade, relief, quality = 80) {
  const n = size * size, rgb = Buffer.alloc(n * 3), height = new Float32Array(n);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [c, h] = shade(x / size, y / size, x, y), i = y * size + x; height[i] = h;
    for (let k = 0; k < 3; k++) rgb[i * 3 + k] = clamp(c[k], 0, 255);
  }
  await sharp(rgb, { raw: { width: size, height: size, channels: 3 } }).webp({ quality }).toFile(file(name));
  if (!relief) return;
  const nor = Buffer.alloc(n * 3), at = (x, y) => height[mod(y, size) * size + mod(x, size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(x - 1, y) - at(x + 1, y)) * relief, dy = (at(x, y + 1) - at(x, y - 1)) * relief, l = Math.hypot(dx, dy, 1), i = (y * size + x) * 3;
    nor[i] = (dx / l * 0.5 + 0.5) * 255; nor[i + 1] = (dy / l * 0.5 + 0.5) * 255; nor[i + 2] = (1 / l * 0.5 + 0.5) * 255;
  }
  await sharp(nor, { raw: { width: size, height: size, channels: 3 } }).webp({ quality: 82 }).toFile(file(`${name}-n`));
}

// ---- old red brick: 8 bricks by 24 courses ----
await save('brick', 1024, (u, v) => {
  const row = Math.floor(v * 24), off = row % 2 ? 0.5 : 0, bx = u * 8 + off, col = mod(Math.floor(bx), 8);
  const wob = (fbm(u, v, 40, 40, 2, 5) - 0.5) * 0.05;
  const fx = bx - Math.floor(bx), fy = v * 24 - row, ex = Math.min(fx, 1 - fx) * 225, ey = Math.min(fy, 1 - fy) * 75; // mm from the edge
  const edge = step(4 + wob * 60, 8 + wob * 60, Math.min(ex, ey));
  const r1 = hash(col, row, 1), r2 = hash(col, row, 2), grain = fbm(u, v, 128, 128, 3, 9), blot = fbm(u, v, 24, 48, 3, 12);
  let c = mix3([150, 70, 50], [112, 48, 38], r1); if (r2 > 0.82) c = mix3(c, [74, 42, 40], 0.75); if (r2 < 0.12) c = mix3(c, [188, 112, 80], 0.6);
  const k = 0.74 + grain * 0.34 + blot * 0.2; c = c.map((q) => q * k);
  c = mix3(c, [196, 176, 160], step(0.66, 0.85, blot) * 0.3);                        // chalky bloom
  const mort = mix3([128, 118, 106], [164, 154, 140], grain);
  const soot = 0.86 + 0.22 * fbm(u, v, 3, 2, 3, 30);
  return [mix3(mort, c, edge).map((q) => q * soot), edge * (0.75 + r1 * 0.25) + grain * 0.28 + blot * 0.12];
}, 3.2);

// ---- stone paving: 3 by 4 staggered slabs ----
await save('paving', 1024, (u, v) => {
  const row = Math.floor(v * 4), bx = u * 3 + (row % 2) * 0.5, col = mod(Math.floor(bx), 3), fx = bx - Math.floor(bx), fy = v * 4 - row;
  const e = Math.min(Math.min(fx, 1 - fx) * 600, Math.min(fy, 1 - fy) * 450), edge = step(4, 9, e);
  const r = hash(col, row, 3), g = fbm(u, v, 160, 160, 2, 4), b = fbm(u, v, 6, 6, 5, 8), stain = step(0.58, 0.75, fbm(u, v, 5, 5, 4, 21));
  const k = 0.78 + r * 0.16 + (g - 0.5) * 0.3 + (b - 0.5) * 0.4 - stain * 0.12;
  return [mix3([62, 58, 54], [172 * k, 165 * k, 156 * k], edge), edge * (0.8 + r * 0.1) + g * 0.14 + b * 0.12];
}, 3);

await save('asphalt', 512, (u, v, x, y) => {
  const s = hash(x, y, 1), g = fbm(u, v, 128, 128, 2, 2), b = fbm(u, v, 4, 4, 5, 3), stone = step(0.62, 0.8, g);
  const k = 46 + b * 22 + stone * 34 + s * 14; return [[k, k * 0.99, k * 1.0], g * 0.8 + s * 0.2];
}, 2.4);

await save('concrete', 512, (u, v, x, y) => {
  const b = fbm(u, v, 4, 4, 6, 6), g = fbm(u, v, 96, 96, 2, 8), pit = step(0.8, 0.9, fbm(u, v, 48, 48, 2, 14));
  const k = 196 + (b - 0.5) * 70 + (g - 0.5) * 34 - pit * 46 + (hash(x, y, 2) - 0.5) * 8; return [[k, k * 0.985, k * 0.96], b * 0.35 + g * 0.3 - pit * 0.6];
}, 2);

// wall paint: almost white, so it can take any colour
await save('plaster', 512, (u, v, x, y) => {
  const b = fbm(u, v, 5, 5, 5, 16), g = fbm(u, v, 80, 80, 3, 18), k = 238 + (b - 0.5) * 26 + (g - 0.5) * 10 + (hash(x, y, 5) - 0.5) * 3;
  return [[k, k, k], g * 0.6 + b * 0.4];
}, 1.1);

// ---- oak boards: 6 across ----
await save('oak', 1024, (u, v) => {
  const w = u * 6, b = Math.floor(w), fx = w - b, vv = v + hash(b, 0, 7), len = Math.floor(vv * 2), fy = vv * 2 - len, id = hash(b, mod(len, 2), 8);
  const e = Math.min(Math.min(fx, 1 - fx) * 170, Math.min(fy, 1 - fy) * 1000), edge = step(0.8, 2.6, e);
  const warp = fbm(u, v, 6, 4, 3, 40 + b) * 1.6, ring = 0.5 + 0.5 * Math.sin((fx * 5 + warp * 5 + id * 9) * 6.283), fine = fbm(u, v, 256, 8, 3, 50), pore = step(0.66, 0.8, fbm(u, v, 384, 12, 2, 60));
  const k = 0.82 + id * 0.24 + (ring - 0.5) * 0.12 + (fine - 0.5) * 0.3 - pore * 0.12;
  return [mix3([46, 30, 20], [176 * k, 130 * k, 88 * k], edge), edge + fine * 0.14 - pore * 0.12];
}, 2);

await save('grass', 512, (u, v, x, y) => {
  const a = fbm(u, v, 160, 40, 2, 1), b = fbm(u, v, 5, 5, 4, 2), s = hash(x, y, 4), k = 0.5 + a * 0.7 + (s - 0.5) * 0.35;
  return [mix3([70 * k, 98 * k, 40 * k], [112 * k, 120 * k, 56 * k], b), a + s * 0.3];
}, 3);

await save('bark', 512, (u, v) => {
  const r = fbm(u + fbm(u, v, 6, 3, 2, 9) * 0.06, v, 24, 5, 4, 3), k = 0.35 + step(0.3, 0.7, r) * 0.75 + (fbm(u, v, 96, 96, 2, 4) - 0.5) * 0.3;
  return [[104 * k, 88 * k, 72 * k], r];
}, 4);

// ---- old brick under many coats of white paint ----
await save('whitebrick', 1024, (u, v) => {
  const row = Math.floor(v * 18), wave = (fbm(u, v, 9, 9, 3, 90) - 0.5) * 0.16, vv = v * 18 + wave, r0 = Math.floor(vv), off = mod(r0, 2) ? 0.5 : 0, bx = u * 6 + off + wave * 0.35 + hash(mod(r0, 18), 2, 91) * 0.12, col = mod(Math.floor(bx), 6);
  const fx = bx - Math.floor(bx), fy = vv - r0, e = Math.min(Math.min(fx, 1 - fx) * 235, Math.min(fy, 1 - fy) * 78) + (fbm(u, v, 60, 60, 2, 92) - 0.5) * 14, edge = step(0, 15, e);
  const face = hash(col, mod(r0, 18), 93), lump = fbm(u, v, 30, 36, 4, 94), fine = fbm(u, v, 150, 150, 2, 95), k = 206 + edge * 24 + (lump - 0.5) * 18 + (face - 0.5) * 8 + (fine - 0.5) * 8 + row * 0;
  return [[k, k * 0.995, k * 0.982], edge * (0.5 + face * 0.4) + lump * 0.75 + fine * 0.1];
}, 4.2, 82);

// ---- washed, pale floorboards: 7 across ----
await save('ash', 1024, (u, v) => {
  const w = u * 7, b = Math.floor(w), fx = w - b, vv = v + hash(b, 0, 107), len = Math.floor(vv * 2), fy = vv * 2 - len, id = hash(b, mod(len, 2), 108);
  const e = Math.min(Math.min(fx, 1 - fx) * 150, Math.min(fy, 1 - fy) * 1000), edge = step(0.6, 2.4, e);
  const grain = fbm(u, v, 224, 7, 4, 110), long = fbm(u, v, 56, 3, 4, 111), worn = fbm(u, v, 7, 7, 4, 112), dark = step(0.56, 0.78, long) * 0.5 + step(0.6, 0.8, grain) * 0.4;
  const k = 0.91 + id * 0.08 + (worn - 0.5) * 0.08 - dark * 0.1; // quiet grain: seen from above, stronger streaks read as noise
  return [mix3([134, 127, 119], [216 * k, 211 * k, 203 * k], edge), edge + grain * 0.08 - dark * 0.08];
}, 2);

// ---- a sunlit garden, out of focus, for the windows ----
{
  let q = 3; const r = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; let far = '', near = '', lights = '';
  for (let i = 0; i < 260; i++) { const y = 360 + r() * 330, l = 62 + r() * 24 - (y - 360) * 0.03; far += `<circle cx="${r() * 1024}" cy="${y}" r="${26 + r() * 52}" fill="hsl(${74 + r() * 26} ${34 + r() * 24}% ${l}%)" opacity=".75"/>`; }
  for (let i = 0; i < 300; i++) { const x = r() * 1024, y = 470 + 60 * Math.sin(x / 90) + r() * 300; near += `<circle cx="${x}" cy="${y}" r="${12 + r() * 34}" fill="hsl(${78 + r() * 24} ${40 + r() * 22}% ${34 + r() * 34}%)" opacity=".7"/>`; }
  for (let i = 0; i < 150; i++) lights += `<circle cx="${r() * 1024}" cy="${430 + r() * 420}" r="${5 + r() * 13}" fill="hsl(${62 + r() * 24} 80% 88%)" opacity=".6"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#f7fbff"/><stop offset=".45" stop-color="#f6f9ee"/><stop offset=".75" stop-color="#cfe08f"/><stop offset="1" stop-color="#b9d377"/></linearGradient><filter id="b"><feGaussianBlur stdDeviation="13"/></filter><filter id="c"><feGaussianBlur stdDeviation="6"/></filter></defs><rect width="1024" height="1024" fill="url(#a)"/><g filter="url(#b)">${far}</g><g filter="url(#c)">${near}${lights}</g><rect width="1024" height="1024" fill="#fffde8" opacity=".16"/></svg>`;
  await sharp(Buffer.from(svg)).webp({ quality: 72 }).toFile(file('garden'));
}

// ---- dusk sky behind the building ----
{
  const W = 2048, H = 1024, buf = Buffer.alloc(W * H * 3);
  const stops = [[0, [24, 44, 98]], [0.35, [48, 78, 142]], [0.6, [104, 124, 172]], [0.78, [196, 158, 160]], [0.88, [244, 186, 140]], [1, [250, 206, 160]]];
  const sky = (t) => { for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) return mix3(stops[i - 1][1], stops[i][1], step(stops[i - 1][0], stops[i][0], t)); return stops.at(-1)[1]; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, t = y / H, persp = 1 / (1.12 - t * 0.92), n = fbm(u + 0.3 * t, t * persp * 0.5, 5, 9, 7, 70), n2 = fbm(u + 0.1, t * persp * 0.5 + 0.02, 5, 9, 7, 70);
    const cover = step(0.53, 0.74, n + 0.05 * Math.sin(u * 9)) * step(0.02, 0.3, t) * (1 - step(0.86, 0.98, t)), lit = clamp(0.55 + (n2 - n) * 5);
    const cloud = mix3(mix3([72, 84, 132], [150, 124, 146], t), mix3([222, 178, 172], [255, 206, 158], t), lit);
    const c = mix3(sky(t), cloud, cover * 0.78), g = (hash(x, y, 3) - 0.5) * 2.4, i = (y * W + x) * 3;
    for (let k = 0; k < 3; k++) buf[i + k] = clamp(c[k] + g, 0, 255);
  }
  await sharp(buf, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 78 }).toFile(file('sky'));
  // a small all-round version, for reflections
  const w = 512, h = 256, env = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const el = 1 - (y / h) * 2, u = x / w; let c = el > 0 ? sky(clamp(1 - el * 1.5)) : mix3([92, 82, 78], [52, 50, 52], clamp(-el * 2));
    const n = fbm(u, y / h, 6, 5, 5, 80); if (el > 0.05) c = mix3(c, [255, 222, 190], step(0.5, 0.7, n) * 0.5);
    const sun = Math.exp(-((u - 0.12) ** 2 * 300 + (el - 0.42) ** 2 * 60)); c = mix3(c, [255, 246, 226], clamp(sun * 1.4));
    if (el > 0 && el < 0.1 + 0.16 * hash(Math.floor(u * 34), 1, 9)) c = [70, 66, 74];                // rooftops across the road
    const i = (y * w + x) * 3; for (let k = 0; k < 3; k++) env[i + k] = clamp(c[k], 0, 255);
  }
  await sharp(env, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 85 }).toFile(file('sky-env'));
}

// ---- a leafy twig, with transparency ----
{
  let s = 7; const rnd = () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; };
  let leaves = '';
  for (let i = 0; i < 130; i++) {
    const t = i / 130, a = rnd() * 6.283, d = 14 + Math.sqrt(rnd()) * 196, x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d, rot = (a * 180) / Math.PI + 90 + (rnd() - 0.5) * 90, k = 0.75 + rnd() * 0.6;
    const l = 13 + t * 19 + rnd() * 6, hue = 84 + rnd() * 22;
    leaves += `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k})"><path d="M0 -44C22 -26 22 14 0 40C-22 14 -22 -26 0 -44Z" fill="hsl(${hue} ${38 + rnd() * 16}% ${l}%)"/><path d="M0 -44C22 -26 22 14 0 40Z" fill="hsl(${hue} 42% ${l + 5}%)"/><path d="M0 -38V50" stroke="hsl(${hue} 34% ${l + 9}%)" stroke-width="2.2" fill="none"/></g>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g stroke="#4a3a2a" stroke-width="5" fill="none"><path d="M256 256L120 130M256 256L400 150M256 256L380 400M256 256L130 380M256 256L256 60"/></g>${leaves}</svg>`;
  await sharp(Buffer.from(svg)).webp({ quality: 84, alphaQuality: 90 }).toFile(file('leaves'));
}

// ---- street fronts for the neighbours: 4 by 4 windows, some lit ----
{
  const W = 1024, cell = 256, cols = ['#2a3038', '#323a44', '#262b33'], lit = ['#f6c981', '#e9b566', '#ffdca0'];
  let a = '', e = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const x = c * cell + 62, y = r * cell + 46, on = hash(c, r, 5) > 0.6, f = on ? lit[(c + r) % 3] : cols[(c * 2 + r) % 3];
    a += `<rect x="${x - 12}" y="${y - 22}" width="156" height="20" fill="#b9b0a4"/><rect x="${x - 14}" y="${y + 172}" width="160" height="14" fill="#c2b9ac"/><rect x="${x}" y="${y}" width="132" height="172" fill="#1b1d22"/><rect x="${x + 7}" y="${y + 7}" width="118" height="158" fill="${f}"/><path d="M${x + 66} ${y}v172M${x} ${y + 84}h132" stroke="#1b1d22" stroke-width="7"/>${on ? '' : `<path d="M${x + 12} ${y + 150}L${x + 108} ${y + 12}h14L${x + 34} ${y + 160}z" fill="#6f87a8" opacity=".35"/>`}`;
    if (on) e += `<rect x="${x + 7}" y="${y + 7}" width="118" height="158" fill="${f}"/><path d="M${x + 66} ${y}v172M${x} ${y + 84}h132" stroke="#000" stroke-width="7"/>`;
  }
  const brick = await sharp(file('brick')).resize(512, 512).modulate({ saturation: 0.55, brightness: 1.15 }).toBuffer();
  await sharp({ create: { width: W, height: W, channels: 3, background: '#777' } }).composite([{ input: brick, tile: true }, { input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}">${a}</svg>`) }]).webp({ quality: 74 }).toFile(file('front'));
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}"><rect width="${W}" height="${W}" fill="#000"/>${e}</svg>`)).resize(512).webp({ quality: 60 }).toFile(file('front-glow'));
}

let total = 0;
for (const n of ['whitebrick', 'whitebrick-n', 'ash', 'ash-n', 'garden', 'brick', 'brick-n', 'paving', 'paving-n', 'asphalt', 'asphalt-n', 'concrete', 'concrete-n', 'plaster', 'plaster-n', 'oak', 'oak-n', 'grass', 'grass-n', 'bark', 'bark-n', 'sky', 'sky-env', 'leaves', 'front', 'front-glow']) { const k = statSync(file(n)).size / 1024; total += k; console.log(n.padEnd(12), k.toFixed(0), 'KB'); }
console.log('total', total.toFixed(0), 'KB');
