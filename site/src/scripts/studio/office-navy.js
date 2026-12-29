// The studio as a cutaway office: two walls and a floor seen from above, a complete room once the camera is inside.
// The near walls and ceiling are one-sided, so they vanish from outside and appear from within.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Group, Mesh, InstancedMesh, Object3D, Vector3, Matrix4, Vector2, Shape, Path, CatmullRomCurve3,
  MeshStandardMaterial, MeshBasicMaterial, PlaneGeometry, CylinderGeometry, SphereGeometry, CircleGeometry, TorusGeometry, LatheGeometry, TubeGeometry, ExtrudeGeometry, RingGeometry, BufferGeometry, BufferAttribute,
  HemisphereLight, DirectionalLight, CanvasTexture, SRGBColorSpace, NeutralToneMapping, PCFShadowMap, PMREMGenerator, DoubleSide,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { makeScreen } from './screens.js';
import { wrapUV } from './surfaces.js';

const LIME = '#cdff1a', VIOLET = '#4338ca', WHITE = '#ffffff', CORAL = '#ff6246', YELLOW = '#f2b90f', INK = '#15161a', NAVY = '#1c2f66', GREEN = '#1f7a5a';
export const GAP = 4.5;                                       // distance between desks
export const ROOM = { l: -7.6, r: 7.8, b: -1.35, f: 10.6, h: 5.2 }; // left, right, back, front, height
const S = 1.3;                                                // furniture scale

let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const cache = new Map();
const mat = (color, rough = 0.6, metal = 0) => { const id = `${color}|${rough}|${metal}`; if (!cache.has(id)) cache.set(id, new MeshStandardMaterial({ color, roughness: rough, metalness: metal })); return cache.get(id); };
const black = () => mat(INK, 0.45, 0.4), chrome = () => mat('#c9ccd2', 0.22, 0.95), glowing = (c) => new MeshBasicMaterial({ color: c, toneMapped: false });
function add(parent, geo, material, x = 0, y = 0, z = 0, cast = true) { const m = new Mesh(geo, material); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; }
const box = (w, h, d, r = 0.01) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const cyl = (a, b, h, n = 24) => new CylinderGeometry(a, b, h, n);
const tube = (pts, r, n = 20, closed = false) => new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p)), closed), n, r, 8, closed);
const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const toTex = (c) => { const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; };

// Join still parts that share a material, so the office takes dozens of draw calls instead of a thousand
function bake(root, keep = []) {
  const sets = new Map(), old = [], inv = new Matrix4();
  root.updateWorldMatrix(true, true); inv.copy(root.matrixWorld).invert();
  (function walk(o) {
    if (keep.includes(o)) return;
    if (o.isMesh && !o.isInstancedMesh && !o.material.transparent && (!o.material.map || o.material.userData.tile)) {
      const id = o.material.uuid + o.castShadow, geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const n of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', ...(o.material.vertexColors ? ['color'] : [])].includes(n)) geo.deleteAttribute(n);
      geo.applyMatrix4(new Matrix4().multiplyMatrices(inv, o.matrixWorld)); geo.clearGroups();
      if (!sets.has(id)) sets.set(id, { material: o.material, cast: o.castShadow, geos: [] });
      sets.get(id).geos.push(geo); old.push(o);
    }
    o.children.forEach(walk);
  })(root);
  old.forEach((o) => o.removeFromParent());
  sets.forEach(({ material, cast, geos }) => { const all = mergeGeometries(geos); if (material.userData.tile) wrapUV(all, material.userData.tile); add(root, all, material, 0, 0, 0, cast); });
}

// ---- furniture ----
function meshChair() {
  const g = new Group(), k = black(), fabric = mat('#1b1c21', 0.95);
  add(g, box(0.5, 0.075, 0.48, 0.035), fabric, 0, 0.475, 0); add(g, box(0.42, 0.04, 0.4, 0.015), k, 0, 0.425, 0);
  add(g, cyl(0.026, 0.026, 0.2), chrome(), 0, 0.34, 0); add(g, cyl(0.036, 0.04, 0.17), k, 0, 0.2, 0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3, c = Math.cos(a), s = Math.sin(a);
    add(g, tube([[c * 0.03, 0.14, s * 0.03], [c * 0.17, 0.115, s * 0.17], [c * 0.31, 0.085, s * 0.31]], 0.021, 5), k); add(g, cyl(0.032, 0.032, 0.045, 14), k, c * 0.31, 0.033, s * 0.31).rotation.set(Math.PI / 2, 0, a);
  }
  // the back: a curved frame with see-through mesh
  const at = (u, v) => [u * (0.235 - 0.03 * v * v), 0.86 + v * 0.27, 0.285 + 0.03 * Math.sin(v * 2.4) + v * 0.035 - 0.1 * u * u];
  const rim = []; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = 1 / Math.pow(Math.abs(c) ** 5 + Math.abs(s) ** 5, 0.2); rim.push(at(c * q, s * q)); }
  add(g, tube(rim, 0.016, 70, true), k); add(g, tube([at(-0.95, -0.45), at(0, -0.42), at(0.95, -0.45)], 0.022, 14), k);
  add(g, tube([[0, 0.42, 0.14], [0, 0.46, 0.33], [0, 0.66, 0.36], [0, 0.78, 0.31]], 0.026, 12), k);
  for (const x of [-1, 1]) { add(g, tube([[x * 0.2, 0.44, 0.06], [x * 0.3, 0.5, 0.06], [x * 0.3, 0.64, 0.05]], 0.016, 8), k); add(g, box(0.07, 0.03, 0.25, 0.014), k, x * 0.3, 0.66, 0); }
  bake(g);
  const [c, x] = canvasOf(64, 64); x.fillStyle = 'rgba(22,23,27,.74)'; x.fillRect(0, 0, 64, 64); x.fillStyle = 'rgba(12,13,16,.95)'; for (let i = 0; i < 8; i++) x.fillRect(0, i * 8, 64, 3.5);
  const net = new PlaneGeometry(2, 2, 12, 10), p = net.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at(p.getX(i) * 0.98, p.getY(i) * 0.98)); net.computeVertexNormals();
  const weave = toTex(c); weave.wrapS = weave.wrapT = 1000; weave.repeat.set(1, 5);
  const m = new Mesh(net, new MeshStandardMaterial({ map: weave, transparent: true, side: DoubleSide, roughness: 0.9 })); m.castShadow = true; g.add(m);
  return g;
}
function desk(w, d) {
  const g = new Group(), k = black();
  add(g, box(w, 0.035, d, 0.006), mat('#f7f7f5', 0.22), 0, 0.745, 0);
  for (const x of [-1, 1]) { for (const z of [-1, 1]) add(g, box(0.05, 0.73, 0.05, 0.004), k, x * (w / 2 - 0.06), 0.365, z * (d / 2 - 0.06)); add(g, box(0.04, 0.05, d - 0.1, 0.004), k, x * (w / 2 - 0.06), 0.7, 0); }
  for (const z of [-1, 1]) add(g, box(w - 0.12, 0.05, 0.03, 0.004), k, 0, 0.7, z * (d / 2 - 0.06));
  return g;
}
function mug(g, x, z, color) { add(g, cyl(0.038, 0.034, 0.095), mat(color, 0.35), x, 0.81, z); add(g, new TorusGeometry(0.026, 0.007, 8, 20), mat(color, 0.35), x + 0.043, 0.81, z); add(g, new CircleGeometry(0.033, 20), mat('#2c150d', 0.2), x, 0.859, z, false).rotation.x = -Math.PI / 2; }
function keyboard(g, x, z, base, key, accent) {
  add(g, box(0.46, 0.018, 0.16, 0.008), mat(base, 0.4, 0.2), x, 0.772, z);
  const n = 52, keys = new InstancedMesh(box(0.028, 0.012, 0.028, 0.004), new MeshStandardMaterial({ roughness: 0.6 }), n), o = new Object3D();
  for (let i = 0; i < n; i++) { o.position.set(x - 0.204 + (i % 13) * 0.034, 0.786, z - 0.052 + Math.floor(i / 13) * 0.034); o.updateMatrix(); keys.setMatrixAt(i, o.matrix); keys.setColorAt(i, new Color([0, 51].includes(i) ? accent : key)); }
  keys.receiveShadow = true; g.add(keys); add(g, box(0.06, 0.028, 0.1, 0.014), mat(key, 0.35), x + 0.34, 0.778, z);
}
// Blank monitor: w and h are the panel's size
function display(g, w, h, y, frame) { add(g, box(w, h, 0.028, 0.008), frame, 0, y, -0.22); add(g, box(0.06, y - 0.78, 0.02, 0.004), frame, 0, (y + 0.76) / 2, -0.25); add(g, box(0.28, 0.012, 0.19, 0.004), frame, 0, 0.77, -0.24); }

// Long leaves, each one a ribbon that rises, arches and tapers
const leafMat = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.55 });
function blades(n, { len, wide, lift, droop, dark = '#2c5a24', light = '#7fae4e', base = 0.02, edge = 0 }) {
  const pos = [], col = [], idx = [], a0 = new Color(dark), b0 = new Color(light), seg = 8;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + rnd() * 0.5, l = len * (0.65 + rnd() * 0.45), up = lift * (0.75 + rnd() * 0.5), dr = droop * (0.7 + rnd() * 0.6), c = Math.cos(a), s = Math.sin(a), k = pos.length / 3, tone = 0.8 + rnd() * 0.35;
    for (let j = 0; j <= seg; j++) {
      const t = j / seg, r = base + l * Math.cos(up) * t * (1 + 0.15 * t), y = l * Math.sin(up) * t - dr * l * t * t, w = wide * Math.pow(Math.sin(Math.PI * (0.16 + 0.84 * t)), 0.7) * (1 - t * 0.35);
      for (const e of [-1, 0, 1]) { pos.push(c * r - s * w * e, y + Math.abs(e) * w * 0.35, s * r + c * w * e); const q = a0.clone().lerp(b0, Math.min(1, t * 0.6 + (e ? edge : 0))).multiplyScalar(tone); col.push(q.r, q.g, q.b); }
      if (j < seg) for (const e of [0, 1]) { const u = k + j * 3 + e; idx.push(u, u + 1, u + 3, u + 1, u + 4, u + 3); }
    }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function potted(parent, x, y, z, k, geo, pot = '#f6f5f2') { // y: the surface it stands on
  const g = new Group(); g.position.set(x, y, z); g.scale.setScalar(k); parent.add(g);
  const p = [[0.001, 0], [0.072, 0], [0.078, 0.008], [0.1, 0.17], [0.1, 0.178], [0.09, 0.178], [0.086, 0.15], [0.001, 0.15]].map(([a, b]) => new Vector2(a, b));
  add(g, new LatheGeometry(p, 28), mat(pot, 0.35)); add(g, new CircleGeometry(0.088, 20), mat('#3a2417', 1), 0, 0.155, 0, false).rotation.x = -Math.PI / 2; add(g, geo, leafMat, 0, 0.15, 0);
  return g;
}

export function createStudio(canvas, { small = false, tex, surf }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping; renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new Scene(); scene.background = new Color(VIOLET);
  const pm = new PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.4; pm.dispose();
  const camera = new PerspectiveCamera(34, 1, 0.1, 400);
  scene.add(new HemisphereLight('#e6edff', '#a8876a', 0.62));
  // daylight through the left-hand windows
  const { l: L, r: R, b: B, f: F, h: H } = ROOM, midX = (L + R) / 2, midZ = (B + F) / 2, deep = F - B, broad = R - L;
  const sun = new DirectionalLight('#ffe9c4', 3.5); sun.position.set(-17, 18, 13.5); sun.target.position.set(0, 0, 4.6); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 10, bottom: -9, near: 2, far: 45 }); scene.add(sun, sun.target);

  const paint = (color, rough = 0.9) => surf('plaster', { tile: 3, color, rough, relief: 0.13 }), oak = (color = '#e8d3b8', tile = 7) => surf('oak', { tile, color, rough: 0.5, relief: 0.15 });
  const rim = mat('#ffffff', 0.7), T = 0.34;
  const inner = (w, h, x, y, z, ry, m, rx = 0) => { const p = add(scene, new PlaneGeometry(w, h), m, x, y, z, false); p.rotation.set(rx, ry, 0); return p; };

  // ---- soft shade where things meet: painted, so it costs nothing ----
  const [ac, ax] = canvasOf(128, 128), ag = ax.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 1], [0.45, 0.62], [0.75, 0.2], [1, 0]].forEach(([s, a]) => ag.addColorStop(s, `rgba(0,0,0,${a})`)); ax.fillStyle = ag; ax.fillRect(0, 0, 128, 128);
  const blob = toTex(ac), [ec, ex] = canvasOf(4, 64), eg = ex.createLinearGradient(0, 0, 0, 64); eg.addColorStop(0, 'rgba(0,0,0,0)'); eg.addColorStop(0.6, 'rgba(0,0,0,.25)'); eg.addColorStop(1, 'rgba(0,0,0,1)'); ex.fillStyle = eg; ex.fillRect(0, 0, 4, 64);
  const edgeTex = toTex(ec), dim = (map, w, h, x, y, z, rx, ry, opacity, rz = 0) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false })); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.renderOrder = 1; scene.add(m); };
  const under = (x, z, w, d, o = 0.42) => dim(blob, w, d, x, 0.012, z, -Math.PI / 2, 0, o);

  // ---- shell ----
  add(scene, box(broad + T * 2, 0.4, deep + T * 2, 0.02), rim, midX, -0.21, midZ, false);
  inner(broad, deep, midX, 0.002, midZ, 0, surf('oak', { tile: 2.6, color: '#e6dccd', rough: 0.4, relief: 0.4 }), -Math.PI / 2);
  add(scene, box(broad + T * 2, H + 0.2, T, 0.02), rim, midX, H / 2 - 0.1, B - T / 2 - 0.01);
  inner(broad, H, midX, H / 2, B, 0, paint('#fbfaf7'));
  const wins = [[2.1, 4.9], [6.3, 9.5]], wy = [1.25, 4.35], side = new Shape(); // left wall, drawn flat then turned
  side.moveTo(B - T, -0.2); side.lineTo(F + T, -0.2); side.lineTo(F + T, H); side.lineTo(B - T, H); side.closePath();
  wins.forEach(([a, b]) => { const p = new Path(); p.moveTo(a, wy[0]); p.lineTo(a, wy[1]); p.lineTo(b, wy[1]); p.lineTo(b, wy[0]); p.closePath(); side.holes.push(p); });
  const wallGeo = new ExtrudeGeometry(side, { depth: T, bevelEnabled: false }); add(scene, wallGeo, rim, L - 0.01, 0, 0).rotation.y = -Math.PI / 2;
  const skin = new Shape(); skin.moveTo(B, 0); skin.lineTo(F, 0); skin.lineTo(F, H); skin.lineTo(B, H); skin.closePath(); skin.holes = side.holes;
  add(scene, new ExtrudeGeometry(skin, { depth: 0.02, bevelEnabled: false }), paint(NAVY), L + 0.012, 0, 0, false).rotation.y = -Math.PI / 2;
  // only seen from inside
  inner(deep, H, R, H / 2, midZ, -Math.PI / 2, paint('#f4f2ee')); inner(broad, H, midX, H / 2, F, Math.PI, paint('#f4f2ee')); inner(broad, deep, midX, H, midZ, 0, surf('concrete', { tile: 4, color: '#3b3f48' }), Math.PI / 2);
  // skirting, stripes and corner shade
  add(scene, box(broad, 0.16, 0.03, 0.004), rim, midX, 0.08, B + 0.015, false); add(scene, box(0.03, 0.16, deep, 0.004), rim, L + 0.045, 0.08, midZ, false);
  inner(broad, 0.26, midX, 4.86, B + 0.004, 0, paint(VIOLET)); inner(broad, 0.09, midX, 5.08, B + 0.004, 0, paint(LIME));
  dim(edgeTex, broad, 0.9, midX, 0.45, B + 0.02, 0, 0, 0.2); dim(edgeTex, deep, 0.9, L + 0.05, 0.45, midZ, 0, Math.PI / 2, 0.3);
  dim(edgeTex, broad, 1.3, midX, 0.008, B + 0.65, -Math.PI / 2, 0, 0.32, Math.PI); dim(edgeTex, deep, 1.3, L + 0.65, 0.009, midZ, -Math.PI / 2, 0, 0.4, -Math.PI / 2);
  dim(edgeTex, H, 1, B ? L + 0.5 : 0, H / 2, B + 0.006, 0, 0, 0.22, -Math.PI / 2);

  // ---- windows ----
  const white = mat('#f3f3f1', 0.45), daylight = glowing('#f6fbff');
  wins.forEach(([a, b]) => {
    const w = b - a, cz = (a + b) / 2, cy = (wy[0] + wy[1]) / 2, h = wy[1] - wy[0], x = L - 0.1;
    const pane = new Mesh(new PlaneGeometry(w, h), daylight); pane.position.set(L - T + 0.03, cy, cz); pane.rotation.y = Math.PI / 2; scene.add(pane);
    for (let i = 0; i <= 3; i++) add(scene, box(0.09, h, i % 3 ? 0.05 : 0.1), white, x, cy, a + 0.05 + ((w - 0.1) * i) / 3);
    for (let i = 0; i <= 2; i++) add(scene, box(0.09, i % 2 ? 0.05 : 0.1, w), white, x, wy[0] + 0.05 + ((h - 0.1) * i) / 2, cz);
    add(scene, box(0.42, 0.07, w + 0.2, 0.01), white, L + 0.1, wy[0] - 0.03, cz);
    for (const [y, t] of [[wy[0], 0.1], [wy[1], 0.1]]) add(scene, box(0.05, t, w + 0.2, 0.006), white, L + 0.05, y + (y > 3 ? 0.05 : 0), cz, false);
    for (const z of [a - 0.05, b + 0.05]) add(scene, box(0.05, h + 0.2, 0.1, 0.006), white, L + 0.05, cy, z, false);
  });

  // ---- the name on the wall ----
  {
    const px = 200, w = 8.6, [cv, c] = canvasOf(w * px, 2.6 * px), font = (s) => { c.font = `900 ${s}px Figtree, Arial, sans-serif`; c.letterSpacing = `${-0.03 * s}px`; };
    font(400); const size = (400 * (w * px - 20)) / c.measureText('creative').width, base = 2.05 * px; font(size);
    c.fillStyle = VIOLET; c.fillText('creative', 10, base);
    const from = 10 + c.measureText('creat').width, to = 10 + c.measureText('creati').width;
    c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = LIME; c.fillRect(from - 4, 0, to - from + 2, base - size * 0.56); c.restore();
    const t = toTex(cv), geo = new PlaneGeometry(w, 2.6);
    for (let i = 0; i < 5; i++) { const top = i === 4, m = new Mesh(geo, new MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.5, color: top ? WHITE : '#8d8d99' })); m.position.set(0, 3.32, B + 0.02 + i * 0.022); m.castShadow = top; m.receiveShadow = top; scene.add(m); }
  }

  // ---- the three desks the walk visits ----
  const q = small ? 0.8 : 1.25, stations = [], chair = meshChair(), spider = blades(30, { len: 0.34, wide: 0.011, lift: 1.05, droop: 0.95, dark: '#4f8a35', light: '#c6dc8d', edge: 0.5 }), snake = blades(15, { len: 0.36, wide: 0.026, lift: 1.36, droop: 0.06, dark: '#24502c', light: '#6f9a4c', edge: 0.6 });
  const screenMesh = (parent, name, w, h, x, y, z, quality) => {
    const s = makeScreen(name, quality), t = new CanvasTexture(s.canvas); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: t, toneMapped: false })); m.position.set(x, y, z); parent.add(m);
    return { mesh: m, w: w * S, h: h * S, draw(p) { if (s.draw(p)) t.needsUpdate = true; } };
  };
  const station = (i, name, frame) => {
    const g = new Group(); g.position.set((i - 1) * GAP, 0, -0.1); g.scale.setScalar(S); scene.add(g); g.add(desk(1.9, 0.82));
    display(g, 1.0, 0.636, 1.205, frame); const seat = new Group(); seat.position.z = 0.62; seat.add(chair.clone()); g.add(seat);
    const s = { g, seat, screen: screenMesh(g, name, 0.976, 0.61, 0, 1.205, -0.2045, q) }; stations.push(s); under((i - 1) * GAP, 0.35, 4, 2.6, 0.5);
    return s;
  };
  const silver = mat('#d5d7dc', 0.3, 0.8), dark = mat('#17181c', 0.4, 0.4);
  { // designer
    const { g } = station(0, 'design', silver);
    add(g, box(0.42, 0.012, 0.27, 0.006), dark, 0.03, 0.77, 0.17).rotation.y = -0.06; add(g, box(0.33, 0.003, 0.2, 0.001), mat('#2a2c33', 0.25), 0.03, 0.777, 0.17).rotation.y = -0.06;
    add(g, cyl(0.005, 0.003, 0.17, 10), dark, 0.2, 0.782, 0.15).rotation.set(Math.PI / 2, 0, 0.5);
    [VIOLET, LIME, CORAL, YELLOW, '#8c8c8c', '#2aa7a0'].forEach((c, i) => { const a = -0.55 + i * 0.22; add(g, box(0.07, 0.003, 0.25, 0.001), mat(c), -0.58 + Math.sin(a) * 0.1, 0.766 + i * 0.0035, 0.16 - Math.cos(a) * 0.1).rotation.y = -a; });
    add(g, cyl(0.042, 0.038, 0.11), mat('#f3f1ec', 0.5), 0.64, 0.82, -0.12); [CORAL, INK, YELLOW, VIOLET].forEach((c, i) => add(g, cyl(0.0045, 0.0045, 0.2, 8), mat(c), 0.625 + i * 0.011, 0.89, -0.13 + (i % 2) * 0.025).rotation.set((i % 2 ? 1 : -1) * 0.14, 0, (i - 1.5) * -0.14));
    mug(g, 0.78, 0.1, '#f3f1ec');
    add(g, cyl(0.08, 0.085, 0.02), dark, -0.84, 0.773, -0.22); add(g, tube([[-0.84, 0.78, -0.22], [-0.96, 1.08, -0.24]], 0.009, 2), dark); add(g, tube([[-0.96, 1.08, -0.24], [-0.74, 1.36, -0.14]], 0.009, 2), dark);
    add(g, new CylinderGeometry(0.035, 0.1, 0.13, 28, 1, true), new MeshStandardMaterial({ color: LIME, roughness: 0.4, side: DoubleSide }), -0.71, 1.33, -0.12).rotation.z = 0.35;
    [[-0.94, 1.38, YELLOW], [-0.9, 1.04, WHITE], [0.86, 1.36, WHITE], [0.94, 1.02, CORAL]].forEach(([x, y, c], i) => { // pinned sketches
      const p = add(g, box(0.22, 0.28, 0.004, 0.001), mat(c, 0.9), x, y, -0.952), ink = mat(c === WHITE ? VIOLET : INK, 0.8); p.rotation.z = (i % 2 ? 1 : -1) * 0.03;
      add(p, [new CircleGeometry(0.055, 28), new RingGeometry(0.03, 0.055, 28), new CircleGeometry(0.06, 28, 0, Math.PI)][i % 3], ink, 0, 0.03, 0.004, false); for (const k of [0, 1]) add(p, box(0.14 - k * 0.05, 0.01, 0.002, 0.0005), ink, -k * 0.025, -0.07 - k * 0.025, 0.003, false);
    });
  }
  { // developer
    const { g } = station(1, 'code', dark); keyboard(g, 0, 0.17, '#1d1e23', '#33353d', LIME);
    const v = new Group(); v.position.set(0.74, 0, -0.16); v.rotation.y = -0.42; g.add(v);
    add(v, box(0.375, 0.61, 0.026, 0.007), dark, 0, 1.13, 0); add(v, box(0.05, 0.2, 0.02, 0.004), dark, 0, 0.84, -0.02); add(v, box(0.2, 0.012, 0.16, 0.004), dark, 0, 0.77, -0.01);
    const [lc, c] = canvasOf(360, 590); c.fillStyle = '#14162e'; c.fillRect(0, 0, 360, 590);
    [0, 1, 2, 2, 1, 2, 3, 3, 2, 1, 0, 0, 1, 2, 2, 3, 2, 1, 0].forEach((n, i) => { let x = 24 + n * 22; [60, 90, 46].slice(0, 1 + ((i * 7) % 3)).forEach((w, j) => { c.fillStyle = ['#8c8c8c', LIME, '#ff8f7d', '#e8e6ff'][(i + j * 2) % 4]; c.beginPath(); c.roundRect(x, 24 + i * 29, w, 9, 4); c.fill(); x += w + 12; }); });
    const ls = new Mesh(new PlaneGeometry(0.355, 0.588), new MeshBasicMaterial({ map: toTex(lc), toneMapped: false })); ls.position.set(0, 1.13, 0.0145); v.add(ls);
    add(g, box(0.2, 0.46, 0.44, 0.012), dark, 0.66, 0.25, -0.04); add(g, box(0.004, 0.36, 0.004, 0.001), glowing(LIME), 0.6, 0.26, 0.182, false);
    mug(g, -0.66, 0.12, INK);
    const duck = new Group(), y = mat('#f5c518', 0.4); duck.position.set(-0.48, 0.763, -0.02); duck.rotation.y = 0.5; duck.scale.setScalar(0.85); g.add(duck); // for debugging
    add(duck, new SphereGeometry(0.052, 22, 16), y, 0, 0.042, 0).scale.set(0.9, 0.8, 1.2); add(duck, new SphereGeometry(0.036, 20, 16), y, 0, 0.102, 0.03); add(duck, new SphereGeometry(0.015, 12, 10), mat(CORAL), 0, 0.097, 0.068).scale.set(1.2, 0.5, 1); for (const x of [-1, 1]) add(duck, new SphereGeometry(0.0055, 8, 8), mat('#111'), x * 0.016, 0.112, 0.06, false);
    ['#e9e4da', VIOLET, '#2b2d34'].forEach((col, i) => { add(g, box(0.29 - i * 0.03, 0.028, 0.2, 0.003), mat(col, 0.8), -0.74, 0.777 + i * 0.029, -0.24).rotation.y = i * 0.12; });
    // headphones resting on the books
    add(g, new TorusGeometry(0.085, 0.009, 10, 30, Math.PI), dark, -0.74, 0.885, -0.24); for (const x of [-1, 1]) add(g, cyl(0.036, 0.036, 0.03), dark, -0.74 + x * 0.085, 0.882, -0.24).rotation.z = Math.PI / 2;
  }
  { // social
    const s = station(2, 'social', silver), { g } = s; keyboard(g, -0.02, 0.17, '#dfe1e6', '#f7f7f8', CORAL); mug(g, -0.8, 0.14, CORAL);
    add(g, box(0.16, 0.1, 0.07, 0.012), dark, -0.68, 0.815, -0.14); add(g, box(0.06, 0.03, 0.05, 0.006), dark, -0.68, 0.875, -0.14); add(g, cyl(0.036, 0.038, 0.085), dark, -0.68, 0.812, -0.07).rotation.x = Math.PI / 2; add(g, new CircleGeometry(0.029, 24), mat('#26305c', 0.05, 0.6), -0.68, 0.812, -0.026, false);
    const r = new Group(); r.position.set(1.32, 0, 0.2); g.add(r);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; add(r, tube([[0, 0.45, 0], [Math.cos(a) * 0.3, 0.01, Math.sin(a) * 0.3]], 0.009, 3), dark); }
    add(r, cyl(0.011, 0.011, 0.75, 12), dark, 0, 0.72, 0); add(r, new TorusGeometry(0.33, 0.03, 16, 64), dark, 0, 1.32, -0.02); add(r, new TorusGeometry(0.33, 0.023, 16, 64), glowing('#fffaf0'), 0, 1.32, 0.002, false);
    add(r, box(0.206, 0.415, 0.016, 0.012), dark, 0, 1.32, 0.02); s.phone = screenMesh(r, 'phone', 0.194, 0.395, 0, 1.32, 0.0295, small ? 1 : 1.4);
    const hs = new Shape(); hs.moveTo(0, -0.06); hs.bezierCurveTo(-0.13, 0.03, -0.07, 0.12, 0, 0.055); hs.bezierCurveTo(0.07, 0.12, 0.13, 0.03, 0, -0.06);
    const hg = new ExtrudeGeometry(hs, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 4, curveSegments: 16 });
    s.hearts = Array.from({ length: 7 }, (_, i) => { const h = add(r, hg, mat([CORAL, VIOLET, WHITE][i % 3], 0.35)); h.visible = false; return h; });
  }

  // ---- the shared bench: six more workstations ----
  const bench = new Group(); bench.position.set(1.3, 0, 7.5); bench.scale.setScalar(S); scene.add(bench); bench.add(desk(5, 1.5)); under(1.3, 7.5, 8.6, 4.6, 0.5);
  add(bench, box(0.05, 0.73, 1.38, 0.004), black(), 0, 0.365, 0); add(bench, box(4.7, 0.3, 0.025, 0.006), surf('plaster', { tile: 0.4, color: '#8f95a3', rough: 1, relief: 2 }), 0, 0.92, 0);
  for (const x of [-1.65, 0, 1.65]) for (const z of [-1, 1]) {
    const w = new Group(); w.position.set(x, 0, z * 0.36); w.rotation.y = z > 0 ? 0 : Math.PI; bench.add(w);
    if (x === 0 && z > 0) { add(w, box(0.34, 0.012, 0.24, 0.005), silver, 0, 0.77, 0); const lid = add(w, box(0.34, 0.23, 0.008, 0.005), silver, 0, 0.88, -0.15); lid.rotation.x = -0.25; add(w, new PlaneGeometry(0.32, 0.205), mat('#101116', 0.15, 0.3), 0, 0.88, -0.145, false).rotation.x = -0.25; }
    else { display(w, 0.62, 0.37, 1.1, dark); add(w, new PlaneGeometry(0.6, 0.35), mat('#0f1015', 0.12, 0.3), 0, 1.1, -0.205, false); add(w, box(0.4, 0.014, 0.13, 0.005), mat('#e9eaec', 0.5), 0, 0.772, 0.14); add(w, box(0.055, 0.024, 0.095, 0.012), mat('#e9eaec', 0.5), 0.3, 0.775, 0.14); }
    const c = chair.clone(); c.position.set(0.05 * z, 0, 0.78 + rnd() * 0.12); c.rotation.y = (rnd() - 0.5) * 0.7; w.add(c);
  }
  potted(bench, -0.82, 0.765, 0.3, 0.95, spider); potted(bench, 0.85, 0.765, -0.32, 0.8, snake); potted(bench, 2.3, 0.765, 0.25, 0.9, spider);
  mug(bench, -1.2, 0.52, VIOLET); add(bench, box(0.22, 0.02, 0.3, 0.003), mat(CORAL, 0.8), 1.15, 0.773, 0.5).rotation.y = 0.3;

  // ---- glass meeting room ----
  const gx = -3.55, gz = 5.55, gh = 3.4, k = black(), glass = new MeshStandardMaterial({ color: '#dfeaf2', transparent: true, opacity: 0.14, roughness: 0.05, metalness: 0.3, side: DoubleSide, depthWrite: false });
  const sheet = (w, h, x, y, z, ry) => { const m = new Mesh(new PlaneGeometry(w, h), glass); m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 2; scene.add(m); };
  for (let i = 0; i <= 4; i++) add(scene, box(0.07, gh, 0.07), k, gx, gh / 2, gz + ((F - gz - 0.05) * i) / 4); for (let i = 0; i < 4; i++) add(scene, box(0.07, gh, 0.07), k, L + 0.1 + ((gx - L - 0.1) * i) / 3, gh / 2, gz);
  for (const y of [0.04, 2.6, gh]) { add(scene, box(0.07, 0.07, F - gz), k, gx, y, (F + gz) / 2); add(scene, box(gx - L, 0.07, 0.07), k, (gx + L) / 2, y, gz); }
  sheet(F - gz, gh, gx, gh / 2, (F + gz) / 2, Math.PI / 2); sheet(gx - L, gh, (gx + L) / 2, gh / 2, gz, 0); add(scene, box(0.05, 0.5, 0.04), chrome(), gx + 0.07, 1.4, gz + 1.45);
  const meet = new Group(); meet.position.set(-5.6, 0, 8.1); meet.scale.setScalar(S); scene.add(meet); meet.add(desk(0.95, 2)); under(-5.6, 8.1, 3.6, 5, 0.45);
  for (const z of [-0.5, 0.5]) for (const x of [-1, 1]) { const c = chair.clone(); c.position.set(x * 0.78, 0, z); c.rotation.y = (x * Math.PI) / 2 + (rnd() - 0.5) * 0.3; meet.add(c); } potted(meet, 0, 0.765, -0.1, 0.85, snake);

  // ---- bookshelf, sideboard and lamp along the windows ----
  const shelf = new Group(); shelf.position.set(L + 0.32, 0, 0.35); shelf.rotation.y = Math.PI / 2; scene.add(shelf); under(L + 0.4, 0.35, 1.6, 2.6, 0.5);
  for (const x of [-0.86, 0.86]) add(shelf, box(0.06, 3.1, 0.5), oak(), x, 1.55, 0); for (let i = 0; i < 6; i++) add(shelf, box(1.7, 0.05, 0.48), oak(), 0, 0.08 + i * 0.6, 0); add(shelf, box(1.7, 3.05, 0.02), oak('#cdb08d'), 0, 1.55, -0.23);
  const spines = ['#22315f', CORAL, '#e9e4da', YELLOW, '#2b2d34', GREEN, '#7a3b2e', '#b9c2cf', VIOLET, '#f3f1ec'];
  for (let r = 0; r < 5; r++) { let x = -0.78; const stop = [0.5, 0.1, 0.7, -0.05, 0.4][r]; while (x < stop) { const w = 0.035 + rnd() * 0.05, h = 0.32 + rnd() * 0.14; add(shelf, box(w, h, 0.28 + rnd() * 0.06, 0.004), mat(spines[Math.floor(rnd() * 10)], 0.8), x + w / 2, 0.11 + r * 0.6 + h / 2, 0.02); x += w + 0.004; } }
  potted(shelf, 0.5, 0.71, 0, 1.5, spider); add(shelf, new SphereGeometry(0.12, 24, 18), mat('#c9a24a', 0.25, 0.9), 0.35, 2.03, 0); add(shelf, box(0.3, 0.22, 0.2), mat('#e9e4da', 0.8), 0.6, 0.22, 0);
  const side2 = new Group(); side2.position.set(L + 0.42, 0, 3.5); side2.rotation.y = Math.PI / 2; scene.add(side2); under(L + 0.5, 3.5, 1.8, 3.4, 0.5);
  add(side2, box(2.5, 0.8, 0.62, 0.012), surf('plaster', { tile: 2, color: GREEN, rough: 0.45, relief: 0.2 }), 0, 0.56, 0); for (const x of [-0.42, 0.42]) add(side2, box(0.008, 0.74, 0.01, 0.001), mat('#0f4231'), x, 0.56, 0.31, false); for (const x of [-0.6, 0.2, 1]) add(side2, box(0.2, 0.02, 0.03, 0.004), mat('#c9a24a', 0.25, 0.9), x - 0.1, 0.8, 0.325); for (const x of [-1.1, 1.1]) for (const z of [-0.2, 0.2]) add(side2, cyl(0.03, 0.02, 0.18, 10), mat('#c9a24a', 0.25, 0.9), x, 0.09, z);
  const vase = [[0.001, 0], [0.09, 0], [0.15, 0.12], [0.13, 0.26], [0.05, 0.38], [0.06, 0.44], [0.045, 0.44], [0.001, 0.4]].map(([a, b]) => new Vector2(a, b)); add(side2, new LatheGeometry(vase, 32), mat('#f4f2ee', 0.4), -0.7, 0.96, 0);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, l = 0.16 + rnd() * 0.22; add(side2, tube([[-0.7, 1.36, 0], [-0.7 + Math.cos(a) * l * 0.3, 1.7, Math.sin(a) * l * 0.3], [-0.7 + Math.cos(a) * l, 2 + rnd() * 0.25, Math.sin(a) * l]], 0.006, 6), mat('#5b4030', 0.9)); }
  [['#2b2d34', 0.42], [CORAL, 0.36]].forEach(([c, w], i) => add(side2, box(w, 0.05, 0.28, 0.004), mat(c, 0.8), 0.15, 0.985 + i * 0.05, 0).rotation.y = i * 0.15); potted(side2, 0.85, 0.96, 0, 1.2, snake);

  // ---- soft seating ----
  const tub = (x, z, ry, color) => {
    const g = new Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(1.12); scene.add(g); const cloth = surf('plaster', { tile: 0.5, color, rough: 0.95, relief: 1.4 }), wood = mat('#5a3626', 0.5);
    const a0 = -0.25, a1 = Math.PI + 0.25, sh = new Shape(); sh.absarc(0, 0, 0.62, a0, a1, false); sh.absarc(0, 0, 0.45, a1, a0, true); sh.closePath();
    const back = add(g, new ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: true, bevelSize: 0.045, bevelThickness: 0.05, bevelSegments: 5, curveSegments: 36 }), cloth, 0, 0.3, 0); back.rotation.x = -Math.PI / 2;
    add(g, cyl(0.47, 0.47, 0.2, 40), cloth, 0, 0.42, 0.02); add(g, cyl(0.6, 0.57, 0.07, 40), wood, 0, 0.26, 0); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; add(g, cyl(0.032, 0.018, 0.25, 10), wood, Math.cos(a) * 0.45, 0.12, Math.sin(a) * 0.45); } under(x, z, 2, 2, 0.5);
  };
  const [rc, rx] = canvasOf(512, 512); rx.fillStyle = '#c9c7c3'; rx.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { rx.fillStyle = `rgba(${rnd() > 0.5 ? '70,70,76' : '250,248,244'},.16)`; rx.fillRect(rnd() * 512, rnd() * 512, 6, 1.5); } rx.strokeStyle = 'rgba(58,60,70,.6)'; rx.lineWidth = 4; for (let i = -4; i < 9; i++) for (const d of [-1, 1]) { rx.beginPath(); rx.moveTo(i * 128, 0); rx.lineTo(i * 128 + d * 512, 512); rx.stroke(); }
  const rugM = add(scene, box(2.7, 0.025, 2.9, 0.008), new MeshStandardMaterial({ color: '#d6d4cf', roughness: 1 }), 6.2, 0.014, 4.35, false); rugM.receiveShadow = true; const rugT = new Mesh(new PlaneGeometry(2.66, 2.86), new MeshStandardMaterial({ map: toTex(rc), roughness: 1 })); rugT.rotation.x = -Math.PI / 2; rugT.position.set(6.2, 0.029, 4.35); rugT.receiveShadow = true; scene.add(rugT);
  tub(6.75, 3.6, -0.75, '#ee6a3c'); tub(6.75, 5.2, -2.3, '#efb70c');
  add(scene, cyl(0.3, 0.3, 0.03, 36), oak(), 5.65, 0.62, 4.4); for (let i = 0; i < 3; i++) { const a = i * 2.094; add(scene, cyl(0.014, 0.014, 0.6, 8), k, 5.65 + Math.cos(a) * 0.24, 0.31, 4.4 + Math.sin(a) * 0.24); } add(scene, box(0.3, 0.015, 0.22, 0.002), mat('#f3f1ec', 0.8), 5.65, 0.645, 4.4).rotation.y = 0.4;

  // ---- tall plants ----
  const head = blades(44, { len: 0.75, wide: 0.02, lift: 0.75, droop: 0.42, dark: '#1f4a22', light: '#5d8f3f', base: 0.02 }), sway = [];
  const dracaena = (x, z, k2) => {
    const g = new Group(); g.position.set(x, 0, z); g.scale.setScalar(k2); scene.add(g); under(x, z, 1.5 * k2, 1.5 * k2, 0.5);
    add(g, cyl(0.25, 0.22, 0.5, 32), surf('concrete', { tile: 0.8, color: '#f1efe9', rough: 0.6 }), 0, 0.25, 0); add(g, cyl(0.23, 0.23, 0.02), mat('#3a2417', 1), 0, 0.49, 0);
    [[0.05, 1.75, 0.02, 1], [-0.1, 1.25, 0.06, 0.82], [0.08, 0.95, -0.08, 0.66]].forEach(([dx, h, dz, s]) => { add(g, tube([[dx * 0.3, 0.45, dz * 0.3], [dx * 1.4, h * 0.6, dz], [dx, h, dz]], 0.032 * s + 0.008, 8), mat('#8a6f52', 0.95)); const c = add(g, head, leafMat, dx, h - 0.02, dz); c.scale.setScalar(s); c.rotation.y = dx * 20; sway.push(c); });
    return g;
  };
  const tall = [dracaena(7.1, -0.55, 1.25), dracaena(-2.25, -0.75, 0.95), dracaena(2.25, -0.75, 0.82)];

  // ---- overhead: only there once you are under it ----
  const over = new Group(); scene.add(over); const matt = mat('#2a2d34', 0.8);
  add(over, box(broad, 0.55, 0.75, 0.01), matt, midX, H - 0.4, 3.2, false); add(over, cyl(0.16, 0.16, broad, 20), mat('#9aa0a8', 0.4, 0.7), midX, H - 0.35, 5, false).rotation.z = Math.PI / 2; add(over, cyl(0.035, 0.035, broad, 10), mat('#a8321f', 0.5), midX, H - 0.2, 2.2, false).rotation.z = Math.PI / 2;
  for (const x of [-GAP, 0, GAP]) { add(over, box(2.9, 0.1, 0.12, 0.006), k, x, 3.95, 1.5, false); add(over, box(2.84, 0.012, 0.085, 0.002), glowing('#ffffff'), x, 3.895, 1.5, false); for (const d of [-1.2, 1.2]) add(over, cyl(0.006, 0.006, 1.2, 6), k, x + d, 4.6, 1.5, false); }
  bake(over);

  stations.forEach((s) => bake(s.g, [s.seat, ...(s.hearts || [])])); tall.forEach((t) => bake(t, sway));
  bake(scene, [...stations.map((s) => s.g), over, ...tall]);

  // ---- driven by scroll ----
  // p*: camera position, t*: camera target, sx/sy: shift of the picture, r*: how far each chair has rolled aside
  const state = { px: 0, py: 0, pz: 10, tx: 0, ty: 1, tz: 0, fov: 34, sx: 0, sy: 0, design: 0, code: 0, social: 0, phone: 0, r0: 0, r1: 0, r2: 0, back: 0 };
  const size = { w: 1, h: 1 }, ptr = { x: 0, y: 0 }, look = new Vector3(), roll = [1, 1, -1];
  let shadowKey = '', detail = 1;
  function resize(w, h) {
    size.w = w; size.h = h; camera.aspect = w / h; shadowKey = '';
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.75 : 2) * detail); renderer.setSize(w, h, false);
  }
  function render(t = 0) {
    const s = state, away = Math.max(0, s.py - 5), calm = (1 - Math.max(s.r0, s.r1, s.r2) * 0.8) * (1 + away * 0.45);
    camera.fov = s.fov; camera.position.set(s.px + ptr.x * 0.22 * calm, s.py - ptr.y * 0.1 * calm, s.pz); look.set(s.tx, s.ty, s.tz);
    if (s.back) camera.position.lerp(look, s.back); camera.lookAt(look);
    camera.setViewOffset(size.w, size.h, -s.sx * size.w, s.sy * size.h, size.w, size.h); over.visible = camera.position.y < H;
    stations[0].screen.draw(s.design); stations[1].screen.draw(s.code); stations[2].screen.draw(s.social); stations[2].phone.draw(s.phone);
    stations.forEach((st, i) => { const r = s[`r${i}`]; st.seat.position.set(roll[i] * (0.04 + r * 1.2), 0, 0.62 + r * 0.3); st.seat.rotation.y = roll[i] * (0.12 + r * 0.6); });
    stations[2].hearts.forEach((h, i) => {
      const v = s.phone * 2.4 - i * 0.24, a = v % 1; h.visible = v > 0 && s.phone < 0.999; if (!h.visible) return;
      h.position.set(0.2 + Math.sin(a * 5 + i) * 0.1 + (i % 2) * 0.1, 1.2 + a * 0.75, 0.1 + a * 0.12); h.scale.setScalar(Math.sin(a * Math.PI) * 0.75 + 0.001); h.rotation.set(0, Math.sin(a * 7 + i) * 0.7, Math.sin(a * 6 + i) * 0.3);
    });
    sway.forEach((l, i) => { l.rotation.z = Math.sin(t * 0.7 + i) * 0.012; });
    const key = [s.r0, s.r1, s.r2].map((v) => v.toFixed(3)) + s.phone.toFixed(2); if (key !== shadowKey) { shadowKey = key; renderer.shadowMap.needsUpdate = true; } // only when something moved
    renderer.render(scene, camera);
  }
  // Lower the resolution one step for slow graphics; false once at the floor
  function ease() {
    const px = Math.min(devicePixelRatio || 1, small ? 1.75 : 2) * detail; if (px <= 0.75) return false;
    detail *= Math.max(0.8, 0.75 / px); resize(size.w, size.h); return true;
  }
  // Get everything onto the graphics card in small steps, so the opening animation never freezes
  async function prepare() {
    await renderer.compileAsync(scene, camera);
    for (const t of Object.values(tex)) { renderer.initTexture(t); await new Promise((done) => setTimeout(done, 0)); }
  }
  // Camera pose that fits a screen into the free part of the stage (fw, fh: shares of width and height)
  function frame(obj, fw, fh, fov = 34) {
    obj.mesh.updateWorldMatrix(true, false);
    const c = new Vector3().setFromMatrixPosition(obj.mesh.matrixWorld), t = Math.tan((fov * Math.PI) / 360), d = Math.max(obj.h / (2 * t * fh), obj.w / (2 * t * (size.w / size.h) * fw));
    return { px: c.x, py: c.y, pz: c.z + d, tx: c.x, ty: c.y, tz: c.z, fov };
  }
  return { state, resize, render, prepare, ease, frame, ptr, stations };
}
