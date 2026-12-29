// The studio from the street at dusk: a converted brick warehouse with steel windows, lit signs and sliding doors.
// The room in scene.js sits inside it, so what shows through the glass is the real studio.
import {
  Group, Mesh, Shape, Path, ExtrudeGeometry, PlaneGeometry, CircleGeometry, SphereGeometry, TorusGeometry, BufferGeometry, BufferAttribute,
  MeshBasicMaterial, MeshStandardMaterial, CanvasTexture, SRGBColorSpace, DoubleSide, AdditiveBlending, Vector3, Quaternion, Euler,
} from 'three';

export const FRONT = 19;   // z of the front wall
export const HALF = 14;    // half the building's width
export const TALL = 9;     // height of the room
const DOOR = { w: 3.6, h: 4.5 };
const STEEL = '#1b1d21', LIME = '#cdff1a', LAMP = '#ffd9a0';

// the logo's eyes: two discs, then their rings, pupils and the cut between them
const EYES = [
  'M63.9161 127.221C46.6679 127.619 30.1008 120.622 18.325 108.061C-6.10834 83.2562 -6.10834 43.5445 18.325 18.7396C30.2189 6.41669 46.7466 -0.381006 63.9161 0.0165064C80.6014 -0.0630746 96.5701 6.69502 108.07 18.7396C132.862 43.0278 133.137 82.6995 108.787 107.385C96.7315 120.304 80.6801 127.261 63.9161 127.221Z',
  'M213.916 151.221C196.668 151.619 180.101 144.622 168.325 132.061C143.892 107.256 143.892 67.5445 168.325 42.7396C180.219 30.4167 196.747 23.619 213.916 24.0165C230.601 23.9369 246.57 30.695 258.07 42.7396C282.862 67.0278 283.137 106.7 258.787 131.385C246.732 144.304 230.68 151.261 213.916 151.221Z',
];
const RINGS = [[64.8, 73.9, 54.5], [218.2, 98.9, 54.5]], PUPILS = [[54, 92.8, 31.6], [214.1, 118.3, 31.6]];
const CUT = 'M121.256 68.3876C121.256 68.3876 146.766 55.826 165.369 78.365L169.601 74.907C169.601 74.907 154.311 50.6186 120.737 63.0212Z';

const toTex = (canvas) => { const t = new CanvasTexture(canvas); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; };
function canvasOf(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// Channel letters: metal sides with a glowing front, like a real shop sign
function raised(parent, map, w, h, x, y, z, face, layers, depth) {
  const geo = new PlaneGeometry(w, h), side = new MeshStandardMaterial({ map, color: '#5d6068', alphaTest: 0.5, roughness: 0.4, metalness: 0.6, side: DoubleSide });
  for (let i = 0; i < layers; i++) {
    const front = i === layers - 1;
    const m = new Mesh(geo, front ? new MeshBasicMaterial({ map, color: face, alphaTest: 0.02, transparent: true, toneMapped: false }) : side);
    m.position.set(x, y, z + (i / (layers - 1)) * depth); m.castShadow = i === 0; parent.add(m);
  }
}
function wordTexture(text) {
  const [cv, c] = canvasOf(1600, 600), font = (s) => { c.font = `900 ${s}px Figtree, Arial, sans-serif`; c.letterSpacing = `${-0.025 * s}px`; };
  font(400); const size = (400 * 1580) / c.measureText(text).width, tall = Math.ceil(size * 1.02);
  cv.height = tall; font(size); c.fillStyle = '#fff'; c.fillText(text, 8, size * 0.79);
  return { map: toTex(cv), ratio: tall / 1600 };
}

// Hundreds of leafy twigs. Their shading follows the whole crown, not each card, which is what makes foliage look soft.
function foliage(count, size, place) {
  const pos = [], nor = [], uv = [], col = [], idx = [], q = new Quaternion(), v = new Vector3();
  for (let i = 0; i < count; i++) {
    const { p, n, shade } = place(), s = size * (0.7 + rnd() * 0.6), tint = 0.86 + rnd() * 0.28;
    q.setFromEuler(new Euler(rnd() * 6.28, rnd() * 6.28, rnd() * 6.28));
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => {
      v.set(a * s / 2, b * s / 2, 0).applyQuaternion(q); pos.push(p.x + v.x, p.y + v.y, p.z + v.z); nor.push(n.x, n.y, n.z); uv.push((a + 1) / 2, (b + 1) / 2);
      col.push(shade * tint, shade, shade * 0.9);
    });
    const k = i * 4; idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3)); g.setIndex(idx);
  return g;
}

export function buildExterior(scene, { add, box, cyl, tube, bake, tex, surf, env, small }) {
  const out = new Group(); scene.add(out);
  const own = new Map(); // outdoor copies of materials, lit by the sky instead of the room
  const sky = (m) => { if (!own.has(m)) { const c = m.clone(); c.envMap = env; c.envMapIntensity = 1.05; c.userData = { ...m.userData }; own.set(m, c); } return own.get(m); };
  const paint = (color, rough = 0.5, metal = 0) => { const id = `${color}${rough}${metal}`; if (!own.has(id)) own.set(id, new MeshStandardMaterial({ color, roughness: rough, metalness: metal, envMap: env, envMapIntensity: 0.9 })); return own.get(id); };
  const brick = sky(surf('brick', { tile: 3.1, relief: 1.2 })), stone = sky(surf('concrete', { tile: 3, color: '#cfc7ba' })), steel = paint(STEEL, 0.42, 0.55);
  const paving = sky(surf('paving', { tile: 5, color: '#c9c2b8', rough: 0.82 })), road = sky(surf('asphalt', { tile: 3.5, color: '#c4c4cc', rough: 0.72, relief: 0.8 })), lamp = new MeshBasicMaterial({ color: '#fff0d2', toneMapped: false });
  const ground = (mat, x0, x1, z0, z1, y) => add(out, new PlaneGeometry(x1 - x0, z1 - z0), mat, (x0 + x1) / 2, y, (z0 + z1) / 2, false).rotation.x = -Math.PI / 2;

  // soft pools of light: cheap, and never cost a real light source
  const [gc, gx] = canvasOf(256, 256), gg = gx.createRadialGradient(128, 128, 0, 128, 128, 128);
  [[0, 1], [0.25, 0.5], [0.55, 0.14], [1, 0]].forEach(([s, a]) => gg.addColorStop(s, `rgba(255,255,255,${a})`)); gx.fillStyle = gg; gx.fillRect(0, 0, 256, 256);
  const glowMap = toTex(gc);
  const glow = (x, y, z, w, h, color, opacity, flat) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: glowMap, color, opacity, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.position.set(x, y, z); if (flat) m.rotation.x = -Math.PI / 2; m.renderOrder = 3; out.add(m);
  };
  // and soft shade where things meet the ground
  const shade = (x, z, w, d, opacity = 0.6, y = 0.035) => { const m = new Mesh(new PlaneGeometry(w, d), new MeshBasicMaterial({ map: glowMap, color: '#000', opacity, transparent: true, depthWrite: false })); m.material.alphaMap = glowMap; m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1; out.add(m); };

  // ---- sky and the city beyond ----
  const back = new Mesh(new PlaneGeometry(300, 116), new MeshBasicMaterial({ map: tex.sky, toneMapped: false })); back.position.set(0, 47, -70); out.add(back);
  for (let i = 0; i < 34; i++) {
    const x = -105 + i * 6.4 + rnd() * 3, side = Math.min(1, Math.abs(x) / 46), h = 8 + rnd() * 6 + side * rnd() * 5, far = rnd();
    const m = new Mesh(new PlaneGeometry(5 + rnd() * 6, h), new MeshBasicMaterial({ color: far > 0.5 ? '#7d7896' : '#5d6184', toneMapped: false })); m.position.set(x, h / 2, -50 - far * 12); out.add(m);
  }
  // neighbours across the alleys
  const block = (x0, x1, h, z, tint, deep) => {
    const w = x1 - x0, g = new PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 13, (uv.getY(i) * h) / 13);
    add(out, g, new MeshStandardMaterial({ map: tex.front, emissiveMap: tex['front-glow'], emissive: '#ffffff', emissiveIntensity: 0.75, color: tint, roughness: 0.9, envMap: env, envMapIntensity: 0.6 }), (x0 + x1) / 2, h / 2, z, false);
    add(out, box(w + 0.6, 0.5, 0.8, 0.04), stone, (x0 + x1) / 2, h + 0.2, z, false);
    add(out, new PlaneGeometry(deep, h), brick, x0 > 0 ? x0 : x1, h / 2, z - deep / 2, false).rotation.y = x0 > 0 ? -Math.PI / 2 : Math.PI / 2;
  };
  block(-40, -18.6, 9.75, FRONT - 1.4, '#cdb9ad', 22); block(19, 42, 13, FRONT - 2.2, '#b8b4b6', 22);

  // ---- pavement, kerb and road ----
  ground(paving, -90, 90, FRONT + 0.2, 31, 0.02); ground(road, -90, 90, 31, 45.4, -0.14); ground(paving, -90, 90, 45.4, 100, 0.02);
  for (const x of [-1, 1]) ground(road, x < 0 ? -90 : HALF + 0.3, x < 0 ? -HALF - 0.3 : 90, -60, FRONT + 0.2, 0.01);
  for (const z of [31, 45.4]) add(out, box(180, 0.22, 0.34, 0.04), stone, 0, -0.07, z, false);
  const white = sky(surf('concrete', { tile: 2, color: '#f4f1ea', rough: 0.8 }));
  for (let i = 0; i < 10; i++) ground(white, -2.9, 2.9, 31.9 + i * 1.34, 32.6 + i * 1.34, -0.128);
  for (let i = 0; i < 14; i++) if (Math.abs(-46 + i * 7) > 6) ground(white, -48 + i * 7, -44.6 + i * 7, 38.1, 38.28, -0.128);

  // ---- the front wall ----
  const wins = [[-12.4, -8.3], [-7.4, -3.3], [3.3, 7.4], [8.3, 12.4]], y0 = 1.1, y1 = 5.5, edge = HALF + 0.3;
  const face = new Shape(); face.moveTo(-edge, 0); face.lineTo(edge, 0); face.lineTo(edge, TALL + 0.6); face.lineTo(-edge, TALL + 0.6); face.closePath();
  const rect = (l, r, b, t) => { const p = new Path(); p.moveTo(l, b); p.lineTo(l, t); p.lineTo(r, t); p.lineTo(r, b); p.closePath(); face.holes.push(p); };
  rect(-DOOR.w / 2, DOOR.w / 2, 0, DOOR.h); wins.forEach(([l, r]) => rect(l, r, y0, y1));
  add(out, new ExtrudeGeometry(face, { depth: 0.5, bevelEnabled: false }), brick, 0, 0, FRONT - 0.15, false);
  const F = FRONT + 0.35; // the wall's outer face
  for (const x of [-1, 1]) add(out, new PlaneGeometry(21, TALL + 0.6), brick, x * edge, (TALL + 0.6) / 2, FRONT - 10.2, false).rotation.y = x * Math.PI / 2;
  for (const x of [2.72, 7.85, 13.6]) for (const k of [-1, 1]) { add(out, box(0.78, TALL - 0.35, 0.24, 0.015), brick, k * x, (TALL - 0.35) / 2, F + 0.1); add(out, box(0.96, 0.62, 0.36, 0.02), stone, k * x, 0.31, F + 0.12); }
  [[8.5, 0.12], [8.72, 0.2], [8.94, 0.28]].forEach(([y, d]) => add(out, box(edge * 2, 0.22, d, 0.01), brick, 0, y, F + d / 2 - 0.01));
  for (let i = 0; i < 56; i++) add(out, box(0.24, 0.2, 0.14, 0.01), brick, -edge + 0.28 + i * 0.508, 8.3, F + 0.06); // dentil course
  add(out, box(edge * 2 + 0.5, 0.24, 1.05, 0.04), stone, 0, TALL + 0.72, F - 0.15);
  for (const x of [-1, 1]) { const w = edge - DOOR.w / 2; add(out, box(w, 0.5, 0.1, 0.02), stone, x * (DOOR.w / 2 + w / 2), 0.25, F + 0.04, false); add(out, cyl(0.07, 0.07, TALL, 10), steel, x * (edge - 0.1), TALL / 2, F + 0.32); }

  // steel windows, set back into the brick
  const glass = new MeshStandardMaterial({ color: '#8fa3b5', transparent: true, opacity: 0.2, roughness: 0.04, metalness: 0.85, envMap: env, envMapIntensity: 1.3, depthWrite: false });
  wins.forEach(([l, r]) => {
    const w = r - l, cx = (l + r) / 2, h = y1 - y0, cy = (y0 + y1) / 2, z = FRONT + 0.06;
    add(out, box(w + 0.7, 0.46, 0.3, 0.02), stone, cx, y1 + 0.22, F + 0.03); add(out, box(w + 0.5, 0.18, 0.62, 0.02), stone, cx, y0 - 0.08, F + 0.02);
    for (let i = 0; i <= 5; i++) add(out, box(i % 5 ? 0.045 : 0.11, h, 0.1, 0.008), steel, l + 0.04 + ((w - 0.08) * i) / 5, cy, z);
    for (let i = 0; i <= 4; i++) add(out, box(w, i % 4 ? 0.045 : 0.11, 0.1, 0.008), steel, cx, y0 + 0.05 + ((h - 0.1) * i) / 4, z);
    const pane = new Mesh(new PlaneGeometry(w, h), glass); pane.position.set(cx, cy, FRONT + 0.02); pane.renderOrder = 2; out.add(pane);
    const warm = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: '#ffb566', opacity: 0.16, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false })); warm.position.set(cx, cy, FRONT - 0.1); out.add(warm);
    glow(cx, 0.06, F + 1.6, w * 1.5, 4.2, '#ffcf9a', 0.24, true); // light spilling onto the pavement
  });

  // ---- entrance ----
  for (const x of [-1, 1]) add(out, box(0.2, DOOR.h, 0.5, 0.015), steel, x * (DOOR.w / 2 + 0.06), DOOR.h / 2, FRONT + 0.14);
  add(out, box(DOOR.w + 0.4, 0.24, 0.5, 0.015), steel, 0, DOOR.h + 0.06, FRONT + 0.14);
  add(out, box(5.9, 0.2, 2.3, 0.02), steel, 0, DOOR.h + 0.5, F + 1.1); add(out, box(5.6, 0.05, 2.1, 0.01), sky(surf('oak', { tile: 1.6, color: '#c9a98a', rough: 0.6 })), 0, DOOR.h + 0.39, F + 1.1);
  for (const x of [-2.6, 2.6]) add(out, tube([[x, DOOR.h + 0.58, F + 2], [x, DOOR.h + 2.1, F]], 0.022, 2), steel);
  for (const x of [-1.9, 0, 1.9]) { add(out, new CircleGeometry(0.11, 20), lamp, x, DOOR.h + 0.355, F + 1.1, false).rotation.x = Math.PI / 2; glow(x * 0.8, 0.2, F + 1.2, 3.2, 2.8, LAMP, 0.4, true); }
  add(out, box(DOOR.w + 1.5, 0.14, 1.7, 0.03), stone, 0, 0.07, F + 0.75); add(out, box(2.7, 0.03, 0.95, 0.01), sky(surf('grass', { tile: 0.7, color: '#4c4844' })), 0, 0.152, F + 0.85, false);
  const lime = paint('#b9e812', 0.34, 0.05), pane = glass.clone(); pane.opacity = 0.2;
  const doors = [-1, 1].map((x) => {
    const d = new Group(), w = DOOR.w / 2, t = 0.1; d.position.set(x * w / 2, 0, FRONT + 0.08); out.add(d);
    for (const k of [-1, 1]) add(d, box(0.2, DOOR.h, t, 0.015), lime, k * (w / 2 - 0.1), DOOR.h / 2, 0);
    [[0.3, 0.6], [1.72, 0.14], [DOOR.h - 0.14, 0.28]].forEach(([y, h]) => add(d, box(w - 0.3, h, t, 0.012), lime, 0, y, 0));
    add(d, cyl(0.028, 0.028, 1.5, 14), paint('#c9ccd2', 0.22, 0.95), -x * (w / 2 - 0.1), 2, 0.16);
    for (const y of [1.4, 2.6]) add(d, cyl(0.018, 0.018, 0.12, 8), paint('#c9ccd2', 0.22, 0.95), -x * (w / 2 - 0.1), y, 0.1).rotation.x = Math.PI / 2;
    bake(d);
    const g = new Mesh(new PlaneGeometry(w - 0.36, DOOR.h - 0.8), pane); g.position.set(0, DOOR.h / 2 + 0.2, 0); g.renderOrder = 2; d.add(g);
    return d;
  });

  // ---- signs ----
  const dady = wordTexture('D.A.D.Y'), name = wordTexture('Creative');
  add(out, box(5.4, 1.5, 0.14, 0.02), steel, 0, 6.62, F + 0.12); raised(out, dady.map, 4.4, 4.4 * dady.ratio, 0, 6.56, F + 0.22, '#fffaf0', 4, 0.12); glow(0, 6.6, F + 0.36, 8, 3.6, '#ffe2b8', 0.16);
  const roof = TALL + 1.45, nh = 17.4 * name.ratio;
  raised(out, name.map, 17.4, nh, -2.9, roof + nh * 0.29, F - 0.35, '#fffdf8', 7, 0.5); glow(-2.9, roof + 1.5, F - 0.6, 26, 10, '#ffe6c4', 0.13);
  for (let i = 0; i < 9; i++) { const x = -11 + i * 2.02; add(out, box(0.07, 1.1, 0.07, 0.01), steel, x, TALL + 1.2, F - 0.4); add(out, tube([[x, roof + 1.2, F - 0.5], [x, TALL + 0.8, F - 1.9]], 0.035, 2), steel); }
  for (const y of [TALL + 1.36, TALL + 0.98]) add(out, box(17, 0.07, 0.07, 0.01), steel, -2.9, y, F - 0.4);
  const [ec, e] = canvasOf(1120, 628); e.scale(4, 4); e.translate(1, 2); e.fillStyle = '#fff';
  EYES.forEach((d) => e.fill(new Path2D(d)));
  e.globalCompositeOperation = 'destination-out'; e.lineWidth = 6.15;
  RINGS.forEach(([x, y, r]) => { e.beginPath(); e.arc(x, y, r, 0, 7); e.stroke(); }); PUPILS.forEach(([x, y, r]) => { e.beginPath(); e.arc(x, y, r, 0, 7); e.fill(); }); e.fill(new Path2D(CUT));
  const eyes = new Group(); eyes.position.set(9.6, roof + 1.55, F - 0.35); out.add(eyes); raised(eyes, toTex(ec), 5.4, 3.03, 0, 0, 0, LIME, 6, 0.42);
  glow(9.6, roof + 1.5, F - 0.6, 11, 8, LIME, 0.12);
  for (const x of [8.3, 11.1]) add(out, box(0.07, 1.5, 0.07, 0.01), steel, x, TALL + 1.4, F - 0.4);

  // ---- wall lamps ----
  for (const x of [-13.6, -7.85, -2.72, 2.72, 7.85, 13.6]) {
    add(out, cyl(0.1, 0.1, 0.5, 16), steel, x, 6.2, F + 0.4); add(out, new CircleGeometry(0.085, 16), lamp, x, 5.945, F + 0.4, false).rotation.x = Math.PI / 2;
    glow(x, 4.9, F + 0.24, 1.9, 3.4, LAMP, 0.55); glow(x, 7.1, F + 0.24, 1.6, 2.4, LAMP, 0.4);
  }

  // ---- trees, hedges and street furniture ----
  const leaf = new MeshStandardMaterial({ map: tex.leaves, alphaTest: 0.42, side: DoubleSide, vertexColors: true, color: '#e9efcf', roughness: 0.7, envMap: env, envMapIntensity: 0.9 });
  leaf.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);').replace('#include <normal_fragment_maps>', ''); };
  const bark = sky(surf('bark', { tile: 1.1, relief: 1.4 })), crown = (() => {
    const c = new Vector3(0, 5.5, 0), r = new Vector3(2.5, 2.3, 2.4), lumps = Array.from({ length: 9 }, () => new Vector3(rnd() - 0.5, (rnd() - 0.42) * 0.9, rnd() - 0.5).multiplyScalar(1.25));
    return foliage(small ? 420 : 760, 1.15, () => {
      const l = lumps[Math.floor(rnd() * lumps.length)], d = new Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(0.52 * Math.cbrt(0.25 + rnd() * 0.75)).add(l), depth = Math.min(1, d.length());
      return { p: d.clone().multiply(r).add(c), n: d.clone().normalize().lerp(new Vector3(0, 1, 0), 0.25).normalize(), shade: 0.3 + 0.45 * depth + 0.3 * Math.max(0, d.y) };
    });
  })();
  const sway = [];
  const tree = (x, z, k, turn) => {
    const t = new Group(); t.position.set(x, 0, z); t.scale.setScalar(k); t.rotation.y = turn; out.add(t);
    add(t, tube([[0, -0.1, 0], [0.06, 1.2, 0.03], [-0.05, 2.6, 0.05], [0.04, 4, 0]], 0.17, 10), bark); add(t, cyl(0.16, 0.3, 0.5, 10), bark, 0, 0.2, 0);
    for (let i = 0; i < 7; i++) { const a = i * 2.4, h = 2.4 + i * 0.24, l = 1.5 + rnd() * 0.5; add(t, tube([[0, h, 0], [Math.cos(a) * l * 0.5, h + 0.9, Math.sin(a) * l * 0.5], [Math.cos(a) * l, h + 2.1, Math.sin(a) * l]], 0.055, 5), bark); }
    const c = add(t, crown, leaf); sway.push(c);
    shade(x, z, 3 * k, 3 * k, 0.5); add(out, box(1.7, 0.05, 1.7, 0.01), steel, x, 0.03, z, false);
    return t;
  };
  const trees = [tree(-16.4, 25.4, 1.25, 0), tree(16.8, 25, 1.32, 2.1), tree(-24.5, 26, 1.35, 4), tree(25.5, 26.4, 1.3, 1)];
  const hedge = foliage(small ? 90 : 170, 0.62, () => { const p = new Vector3((rnd() - 0.5) * 3.3, 0.98 + rnd() * 0.62, (rnd() - 0.5) * 0.66); return { p, n: new Vector3(p.x * 0.12, (p.y - 0.9) * 1.3, p.z * 1.6 + 0.25).normalize(), shade: 0.3 + (p.y - 0.98) * 1.05 }; });
  wins.forEach(([l, r]) => { const x = (l + r) / 2; add(out, box(3.5, 0.95, 0.85, 0.02), steel, x, 0.48, F + 1.05); const h = add(out, hedge, leaf, x, 0, F + 1.05); h.rotation.y = l > 0 ? Math.PI : 0; sway.push(h); shade(x, F + 1.1, 5, 2.2, 0.6); });
  // clipped trees in pots either side of the door
  const ball = foliage(small ? 80 : 150, 0.5, () => { const d = new Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), k = 0.45 + rnd() * 0.2; return { p: d.clone().multiplyScalar(k).add(new Vector3(0, 2.15, 0)), n: d, shade: 0.45 + d.y * 0.28 + (k - 0.45) }; });
  for (const x of [-2.75, 2.75]) { add(out, cyl(0.44, 0.34, 0.85, 28), stone, x, 0.43, F + 1.35); add(out, cyl(0.05, 0.06, 1.3, 8), bark, x, 1.3, F + 1.35); sway.push(add(out, ball, leaf, x, 0, F + 1.35)); shade(x, F + 1.35, 1.9, 1.9, 0.6); }
  // street lamps
  for (const x of [-9.8, 9.8]) {
    add(out, cyl(0.055, 0.09, 6.4, 12), steel, x, 3.2, 30.1); add(out, cyl(0.15, 0.18, 0.6, 14), steel, x, 0.3, 30.1); add(out, tube([[x, 6.3, 30.1], [x, 6.75, 29.8], [x, 6.8, 29]], 0.045, 8), steel);
    add(out, box(0.32, 0.1, 0.9, 0.04), steel, x, 6.8, 28.8); add(out, box(0.24, 0.02, 0.7, 0.005), lamp, x, 6.74, 28.8, false); glow(x, 6.7, 28.9, 3, 3, LAMP, 0.4); glow(x, 0.05, 28.6, 8, 6, LAMP, 0.24, true);
  }
  // bench
  const oak = sky(surf('oak', { tile: 1.4, color: '#b98f6c', rough: 0.65 }));
  for (let i = 0; i < 5; i++) add(out, box(2.9, 0.05, 0.11, 0.01), oak, -6.2, 0.64, 27.7 + i * 0.135); for (let i = 0; i < 3; i++) add(out, box(2.9, 0.11, 0.04, 0.01), oak, -6.2, 0.84 + i * 0.15, 27.58 - i * 0.03);
  for (const x of [-7.4, -5]) { add(out, box(0.06, 0.62, 0.06, 0.01), steel, x, 0.31, 28.2); add(out, box(0.06, 1.22, 0.06, 0.01), steel, x, 0.61, 27.55); add(out, box(0.06, 0.05, 0.7, 0.01), steel, x, 0.6, 27.88); } shade(-6.2, 27.9, 4, 1.8);
  // bicycle on a stand
  const bike = new Group(); bike.position.set(6.6, 0.62, 27.4); bike.rotation.set(0, 0.12, 0); out.add(bike);
  const black = paint('#131417', 0.6), frame = paint('#e2512f', 0.28, 0.2);
  for (const x of [-0.92, 0.92]) { add(bike, new TorusGeometry(0.56, 0.028, 8, 48), black, x, 0, 0); add(bike, new TorusGeometry(0.52, 0.012, 6, 40), paint('#c9ccd2', 0.22, 0.95), x, 0, 0); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI; add(bike, cyl(0.004, 0.004, 1.04, 4), paint('#c9ccd2', 0.22, 0.95), x, 0, 0, false).rotation.z = a; } }
  [[[-0.92, 0], [-0.28, 0.72]], [[-0.92, 0], [0, -0.06]], [[0, -0.06], [-0.32, 0.86]], [[0, -0.06], [0.66, 0.62]], [[-0.28, 0.74], [0.64, 0.76]], [[0.92, 0], [0.62, 0.95]]].forEach(([p, q]) => add(bike, tube([[...p, 0], [...q, 0]], 0.026, 2), frame));
  add(bike, box(0.34, 0.06, 0.15, 0.03), black, -0.36, 0.9, 0); add(bike, tube([[0.7, 0.98, -0.28], [0.6, 1.02, 0], [0.7, 0.98, 0.28]], 0.018, 8), black); add(bike, new TorusGeometry(0.12, 0.012, 6, 20), black, 0, -0.06, 0.05); shade(6.6, 27.5, 3.4, 1.2, 0.45);
  add(out, tube([[6, 0, 27.2], [6, 0.85, 27.2], [7.2, 0.85, 27.2], [7.2, 0, 27.2]], 0.035, 24), paint('#c9ccd2', 0.22, 0.95));

  bake(out, [...doors, ...sway, ...trees, eyes]); trees.forEach((t) => bake(t, sway));

  // t: seconds, open: 0 to 1
  function update(t, open) {
    doors.forEach((d, i) => { d.position.x = (i ? 1 : -1) * (DOOR.w / 4 + open * (DOOR.w / 2 + 0.06)); });
    const b = t % 4.2; eyes.scale.y = b < 0.2 ? Math.max(0.06, Math.abs(b - 0.1) * 10) : 1;
    sway.forEach((l, i) => { l.rotation.z = Math.sin(t * 0.7 + i) * 0.006; });
  }
  return { group: out, update };
}
