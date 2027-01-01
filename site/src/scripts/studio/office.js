// The studio as a cutaway office: two walls and a floor seen from above, a complete room once the camera is inside.
// The near walls and ceiling are one-sided, so they vanish from outside and appear from within.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Group, Mesh, Object3D, Vector3, Matrix4, Vector2, Shape, Path, CatmullRomCurve3,
  MeshStandardMaterial, MeshBasicMaterial, PlaneGeometry, CylinderGeometry, SphereGeometry, CircleGeometry, TorusGeometry, LatheGeometry, TubeGeometry, ExtrudeGeometry, ShapeGeometry, RingGeometry, BufferGeometry, BufferAttribute,
  HemisphereLight, DirectionalLight, CanvasTexture, SRGBColorSpace, NeutralToneMapping, PCFShadowMap, PMREMGenerator, DoubleSide, WebGLRenderTarget, HalfFloatType, NoToneMapping,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { makeScreen } from './screens.js';
import { wrapUV } from './surfaces.js';
import { breathe, gently, atOnce } from './gently.js';
import { outline } from '../cd-glasses.ts';

const LIME = '#cdff1a', VIOLET = '#4338ca', WHITE = '#ffffff', CORAL = '#ff6246', YELLOW = '#f2b90f', INK = '#15161a', NAVY = '#222222', GREEN = '#1f7a5a';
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
// Every new mix of material features is one more program for the graphics card to compile, up to half a second each on a first visit.
// So materials share a mix where it looks the same: a plain white picture lets a plain material use the program of a pictured one.
let whitePic; const plainWhite = () => { if (!whitePic) { const [c, x] = canvasOf(1, 1); x.fillStyle = '#fff'; x.fillRect(0, 0, 1, 1); whitePic = toTex(c); } return whitePic; };
const toTex = (c) => { const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; };

// Join still parts that share a material, so the office takes dozens of draw calls instead of a thousand
const bake = (root, keep) => atOnce(baking(root, keep)), bakeGently = (root, keep) => gently(baking(root, keep));
function* baking(root, keep = []) {
  const sets = new Map(), old = [], inv = new Matrix4();
  root.updateWorldMatrix(true, true); inv.copy(root.matrixWorld).invert();
  yield* (function* walk(o) {
    if (keep.includes(o)) return;
    if (o.isMesh && !o.isInstancedMesh && !o.material.transparent && (!o.material.map || o.material.userData.tile)) {
      const id = o.material.uuid + o.castShadow, geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const n of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', ...(o.material.vertexColors ? ['color'] : [])].includes(n)) geo.deleteAttribute(n);
      geo.applyMatrix4(new Matrix4().multiplyMatrices(inv, o.matrixWorld)); geo.clearGroups();
      if (!sets.has(id)) sets.set(id, { material: o.material, cast: o.castShadow, geos: [] });
      sets.get(id).geos.push(geo); old.push(o); yield;
    }
    for (const child of o.children) yield* walk(child);
  })(root);
  old.forEach((o) => o.removeFromParent());
  for (const { material, cast, geos } of sets.values()) { const all = mergeGeometries(geos); if (material.userData.tile) wrapUV(all, material.userData.tile); add(root, all, material, 0, 0, 0, cast); yield; }
}

// ---- furniture ----
function meshChair() {
  const g = new Group(), k = black(), c0 = chrome(), fabric = mat('#1f1f22', 0.9);
  add(g, box(0.5, 0.075, 0.48, 0.035), fabric, 0, 0.475, 0); add(g, box(0.42, 0.04, 0.4, 0.015), k, 0, 0.425, 0);
  add(g, cyl(0.026, 0.026, 0.2), chrome(), 0, 0.34, 0); add(g, cyl(0.036, 0.042, 0.17), c0, 0, 0.2, 0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3, c = Math.cos(a), s = Math.sin(a);
    add(g, tube([[c * 0.03, 0.14, s * 0.03], [c * 0.17, 0.115, s * 0.17], [c * 0.31, 0.085, s * 0.31]], 0.02, 5), c0); add(g, cyl(0.032, 0.032, 0.045, 14), k, c * 0.31, 0.033, s * 0.31).rotation.set(Math.PI / 2, 0, a);
  }
  // the back: a curved frame with see-through mesh
  const at = (u, v) => [u * (0.235 - 0.03 * v * v), 0.86 + v * 0.27, 0.285 + 0.03 * Math.sin(v * 2.4) + v * 0.035 - 0.1 * u * u];
  const rim = []; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = 1 / Math.pow(Math.abs(c) ** 5 + Math.abs(s) ** 5, 0.2); rim.push(at(c * q, s * q)); }
  add(g, tube(rim, 0.016, 70, true), k); add(g, tube([at(-0.95, -0.45), at(0, -0.42), at(0.95, -0.45)], 0.022, 14), k);
  add(g, tube([[0, 0.42, 0.14], [0, 0.46, 0.33], [0, 0.66, 0.36], [0, 0.78, 0.31]], 0.026, 12), k);
  for (const x of [-1, 1]) { add(g, tube([[x * 0.2, 0.44, 0.06], [x * 0.3, 0.5, 0.06], [x * 0.3, 0.64, 0.05]], 0.015, 8), c0); add(g, box(0.075, 0.034, 0.28, 0.016), k, x * 0.3, 0.66, 0); }
  bake(g);
  const [c, x] = canvasOf(64, 64); x.fillStyle = 'rgba(22,23,27,.74)'; x.fillRect(0, 0, 64, 64); x.fillStyle = 'rgba(12,13,16,.95)'; for (let i = 0; i < 8; i++) x.fillRect(0, i * 8, 64, 3.5);
  const net = new PlaneGeometry(2, 2, 12, 10), p = net.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at(p.getX(i) * 0.98, p.getY(i) * 0.98)); net.computeVertexNormals();
  const weave = toTex(c); weave.wrapS = weave.wrapT = 1000; weave.repeat.set(1, 5);
  const m = new Mesh(net, new MeshStandardMaterial({ map: weave, transparent: true, side: DoubleSide, forceSinglePass: true, roughness: 0.9 })); m.castShadow = true; g.add(m);
  return g;
}
function desk(w, d) { // white top on splayed chrome legs
  const g = new Group(), c = chrome();
  add(g, box(w, 0.032, d, 0.008), mat('#fbfbfa', 0.2), 0, 0.747, 0);
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) { add(g, tube([[x * (w / 2 - 0.3), 0.72, z * 0.07], [x * (w / 2 - 0.2), 0.36, z * (d / 4)], [x * (w / 2 - 0.1), 0.02, z * (d / 2 - 0.05)]], 0.017, 10), c); add(g, cyl(0.03, 0.034, 0.02, 16), black(), x * (w / 2 - 0.1), 0.01, z * (d / 2 - 0.05)); }
    add(g, box(0.06, 0.04, d - 0.14, 0.01), c, x * (w / 2 - 0.3), 0.712, 0);
  }
  add(g, box(w - 0.6, 0.035, 0.045, 0.01), c, 0, 0.71, 0);
  return g;
}
function mug(g, x, z, color) { add(g, cyl(0.038, 0.034, 0.095), mat(color, 0.35), x, 0.81, z); add(g, new TorusGeometry(0.026, 0.007, 8, 20), mat(color, 0.35), x + 0.043, 0.81, z); add(g, new CircleGeometry(0.033, 20), mat('#2c150d', 0.2), x, 0.859, z, false).rotation.x = -Math.PI / 2; }
function keyboard(g, x, z, base, key, accent) {
  add(g, box(0.46, 0.018, 0.16, 0.008), mat(base, 0.4, 0.2), x, 0.772, z);
  const cap = box(0.028, 0.012, 0.028, 0.004); // the keys are joined into one mesh later, by bake
  for (let i = 0; i < 52; i++) add(g, cap, mat([0, 51].includes(i) ? accent : key), x - 0.204 + (i % 13) * 0.034, 0.786, z - 0.052 + Math.floor(i / 13) * 0.034, false);
  add(g, box(0.06, 0.028, 0.1, 0.014), mat(key, 0.35), x + 0.34, 0.778, z);
}
// Blank monitor: w and h are the panel's size
// All-in-one computer: w and h are the panel's size, y its centre
function display(g, w, h, y, frame) {
  add(g, box(w, h, 0.016, 0.006), mat('#0d0e11', 0.2, 0.2), 0, y, -0.213); add(g, box(w, h + 0.085, 0.014, 0.008), frame, 0, y - 0.042, -0.226); add(g, box(w, 0.08, 0.018, 0.005), frame, 0, y - h / 2 - 0.042, -0.212);
  add(g, box(0.2, 0.3, 0.012, 0.004), frame, 0, 0.9, -0.262).rotation.x = -0.22; add(g, box(0.22, 0.01, 0.2, 0.004), frame, 0, 0.768, -0.2);
}
function deskPad(g, w, d, z) { add(g, box(w, 0.004, d, 0.002), mat('#1d1c1d', 0.75), 0, 0.765, z); }

// Long leaves, each one a ribbon that rises, arches and tapers
const leafMat = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.55 });
function blades(n, { len, wide, lift, droop, dark = '#2c5a24', light = '#7fae4e', base = 0.02, edge = 0 }) {
  const pos = [], col = [], idx = [], a0 = new Color(dark), b0 = new Color(light), seg = 8;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + rnd() * 0.5, l = len * (0.65 + rnd() * 0.45), up = lift * (0.75 + rnd() * 0.5), dr = droop * (0.7 + rnd() * 0.6), c = Math.cos(a), s = Math.sin(a), k = pos.length / 3, tone = 0.8 + rnd() * 0.35;
    for (let j = 0; j <= seg; j++) {
      const t = j / seg, r = base + l * Math.cos(up) * t * (1 + 0.15 * t), y = l * Math.sin(up) * t - dr * l * t * t, w = wide * Math.pow(Math.max(0, Math.sin(Math.PI * (0.16 + 0.84 * t))), 0.7) * (1 - t * 0.35);
      for (const e of [-1, 0, 1]) { pos.push(c * r - s * w * e, y + Math.abs(e) * w * 0.35, s * r + c * w * e); const q = a0.clone().lerp(b0, Math.min(1, t * 0.6 + (e ? edge : 0))).multiplyScalar(tone); col.push(q.r, q.g, q.b); }
      if (j < seg) for (const e of [0, 1]) { const u = k + j * 3 + e; idx.push(u, u + 1, u + 3, u + 1, u + 4, u + 3); }
    }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// Fiddle-leaf fig: a branching stem with broad, cupped, glossy leaves
const figMat = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.32 });
function figLeaves(tips) {
  const pos = [], col = [], idx = [], dark = new Color('#1f5a22'), light = new Color('#6fae3c'), rib = new Color('#b7d68a'), m = new Matrix4(), v = new Vector3(), o = new Object3D();
  tips.forEach(([x, y, z, size, tone]) => {
    const a = Math.atan2(z, x) + (rnd() - 0.5) * 1.1, k = pos.length / 3; o.position.set(x, y, z); o.rotation.set(0, -a, 0.75 - rnd() * 1.15, 'YZX'); o.scale.setScalar(size); o.updateMatrix(); m.copy(o.matrix);
    for (let i = 0; i <= 10; i++) { const t = i / 10, w = 0.3 * Math.pow(Math.sin(Math.PI * Math.pow(t * 0.97 + 0.015, 1.25)), 0.75) * (0.82 + t * 0.35);
      for (let j = -2; j <= 2; j++) { const u = j / 2; v.set(t, -0.42 * t * t + 0.16 * t + Math.abs(u) * w * 0.34 + Math.sin(t * 16 + u * 2) * 0.012 * Math.abs(u), u * w).applyMatrix4(m); pos.push(v.x, v.y, v.z); const c = (j === 0 ? rib.clone().lerp(dark, 0.35) : dark.clone().lerp(light, tone * 0.9 + Math.abs(u) * 0.1)).multiplyScalar(0.85 + t * 0.2); col.push(c.r, c.g, c.b); }
      if (i < 10) for (let j = 0; j < 4; j++) { const q = k + i * 5 + j; idx.push(q, q + 1, q + 5, q + 1, q + 6, q + 5); } }
  });
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function potted(parent, x, y, z, k, geo, pot = '#f6f5f2') { // y: the surface it stands on
  const g = new Group(); g.position.set(x, y, z); g.scale.setScalar(k); parent.add(g);
  const p = [[0.001, 0], [0.072, 0], [0.078, 0.008], [0.1, 0.17], [0.1, 0.178], [0.09, 0.178], [0.086, 0.15], [0.001, 0.15]].map(([a, b]) => new Vector2(a, b));
  add(g, new LatheGeometry(p, 28), mat(pot, 0.35)); add(g, new CircleGeometry(0.088, 20), mat('#3a2417', 1), 0, 0.155, 0, false).rotation.x = -Math.PI / 2; add(g, geo, leafMat, 0, 0.15, 0);
  return g;
}

export async function createStudio(canvas, { small = false, surfaces }) { // surfaces: a promise, so the first steps need not wait for the downloads
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.debug.checkShaderErrors = import.meta.env.DEV; // the check holds everything up while the graphics card compiles
  renderer.toneMapping = NeutralToneMapping; renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new Scene(); // no background: the page's shapes and bands show behind the cutaway
  const reflections = () => { const pm = new PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture; pm.dispose(); };
  // While the graphics card compiles, every question to it waits in line and freezes the page. So whatever asks or uploads goes before the big batch of compiling.
  renderer.capabilities.getMaxAnisotropy();
  { // the little room the reflections come from, compiled in the background the way PMREMGenerator will draw it
    const little = new RoomEnvironment(), target = new WebGLRenderTarget(1, 1, { type: HalfFloatType }), tone = renderer.toneMapping;
    renderer.toneMapping = NoToneMapping; renderer.setRenderTarget(target); renderer.compile(little, new PerspectiveCamera()); renderer.setRenderTarget(null); renderer.toneMapping = tone;
    while (!renderer.info.programs.every((p) => p.isReady())) await breathe();
    reflections(); target.dispose(); little.dispose();
  }
  scene.environmentIntensity = 0.5;
  const { tex, surf, person } = await surfaces;
  await gently((function* () { for (const t of Object.values(tex)) { renderer.initTexture(t); yield; } })(), 10);
  await breathe();
  const camera = new PerspectiveCamera(34, 1, 0.1, 400);
  scene.add(new HemisphereLight('#eef4ff', '#cfc9bd', 0.72));
  // daylight through the left-hand windows
  const { l: L, r: R, b: B, f: F, h: H } = ROOM, midX = (L + R) / 2, midZ = (B + F) / 2, deep = F - B, broad = R - L;
  const sun = new DirectionalLight('#ffecc9', 3.1); sun.position.set(-17, 18, 13.5); sun.target.position.set(0, 0, 4.6); sun.castShadow = true;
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

  // ---- shell: white-painted brick on two sides, washed boards underfoot ----
  const brick = surf('whitebrick', { tile: 2.5, color: '#fbfaf7', rough: 0.82, relief: 0.4 }), timber = surf('plaster', { tile: 1.2, color: '#f4f2ed', rough: 0.75, relief: 0.5 });
  add(scene, box(broad + T * 2, 0.4, deep + T * 2, 0.02), rim, midX, -0.21, midZ, false);
  inner(broad, deep, midX, 0.002, midZ, 0, surf('ash', { tile: 2.7, color: '#efece6', rough: 0.5, relief: 0.2 }), -Math.PI / 2);
  const wy = [1.2, 4.3], leftWins = [[2, 4.7], [6.5, 9.2]], backWin = [5.3, 7.35];
  const hole = (a, b) => { const p = new Path(); p.moveTo(a, wy[0]); p.lineTo(a, wy[1]); p.lineTo(b, wy[1]); p.lineTo(b, wy[0]); p.closePath(); return p; };
  const slab = (a, b, y0, holes) => { const f = new Shape(); f.moveTo(a, y0); f.lineTo(b, y0); f.lineTo(b, H); f.lineTo(a, H); f.closePath(); f.holes = holes; return f; };
  const wallOf = (a, b, holes, place) => { // a thick white wall with a thin brick skin on the inside
    place(add(scene, new ExtrudeGeometry(slab(a - T, b + T, -0.2, holes), { depth: T, bevelEnabled: false }), rim), -0.01);
    place(add(scene, new ExtrudeGeometry(slab(a, b, 0, holes), { depth: 0.02, bevelEnabled: false }), brick, 0, 0, 0, false), 0.012);
  };
  wallOf(B, F, leftWins.map(([a, b]) => hole(a, b)), (m, o) => { m.rotation.y = -Math.PI / 2; m.position.x = L + o; });
  wallOf(L, R, [hole(...backWin)], (m, o) => { m.position.z = B + o - (m.material === rim ? T : 0); });
  // only seen from inside
  inner(deep, H, R, H / 2, midZ, -Math.PI / 2, brick); inner(broad, H, midX, H / 2, F, Math.PI, brick); inner(broad, deep, midX, H, midZ, 0, paint('#f6f5f1'), Math.PI / 2);
  add(scene, box(broad, 0.18, 0.04, 0.006), timber, midX, 0.09, B + 0.05, false); add(scene, box(0.04, 0.18, deep, 0.006), timber, L + 0.05, 0.09, midZ, false);
  // timber frame: posts with braces, tied by a beam along the top of each wall
  add(scene, box(broad, 0.24, 0.2, 0.012), timber, midX, H - 0.14, B + 0.12); add(scene, box(0.2, 0.24, deep, 0.012), timber, L + 0.12, H - 0.14, midZ);
  const brace = (x0, y0, z0, x1, y1, z1) => { const a = new Vector3(x0, y0, z0), b = new Vector3(x1, y1, z1), m = add(scene, box(0.15, a.distanceTo(b), 0.13, 0.01), timber); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize()); };
  for (const x of [L + 0.14, 4.82]) { add(scene, box(0.22, H, 0.2, 0.012), timber, x, H / 2, B + 0.12); brace(x, 3.95, B + 0.14, x + (x < 0 ? 0.95 : -0.75), H - 0.2, B + 0.14); } brace(4.82, 3.95, B + 0.14, 5.6, H - 0.2, B + 0.14);
  for (const z of [1.45, 5.6, 9.75]) { add(scene, box(0.2, H, 0.22, 0.012), timber, L + 0.12, H / 2, z); for (const d of [-1, 1]) brace(L + 0.14, 4.1, z, L + 0.14, H - 0.2, z + d * 0.75); }
  dim(edgeTex, broad, 0.9, midX, 0.45, B + 0.075, 0, 0, 0.16); dim(edgeTex, deep, 0.9, L + 0.075, 0.45, midZ, 0, Math.PI / 2, 0.18);
  dim(edgeTex, broad, 1.3, midX, 0.008, B + 0.65, -Math.PI / 2, 0, 0.26, Math.PI); dim(edgeTex, deep, 1.3, L + 0.65, 0.009, midZ, -Math.PI / 2, 0, 0.3, -Math.PI / 2);

  // The graphics card compiles in the background: it is handed each batch of materials as soon as they exist, and works on them while the building goes on.
  const compileSoFar = () => renderer.compile(scene, camera);
  compileSoFar(); await breathe();
  // ---- black steel windows, deep set, onto the garden ----
  const garden = new MeshBasicMaterial({ map: tex.garden, color: new Color(1.32, 1.3, 1.26), toneMapped: false }), iron = mat('#1c1d1f', 0.5, 0.5);
  const windowIn = (w, cx, cz, turn, shift) => {
    const g = new Group(), h = wy[1] - wy[0]; g.position.set(cx, (wy[0] + wy[1]) / 2, cz); g.rotation.y = turn; scene.add(g);
    const view = new PlaneGeometry(w, h), uv = view.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, shift + uv.getX(i) * 0.48 * (w / h), 0.24 + uv.getY(i) * 0.66);
    const pane = new Mesh(view, garden); pane.position.z = -T + 0.02; g.add(pane);
    const bar = (bw, bh, x, y, d = 0.035) => add(g, box(bw, bh, d, 0.004), iron, x, y, -0.22);
    for (const x of [-1, 1]) bar(0.08, h, x * (w / 2 - 0.04), 0, 0.09); for (const y of [-1, 1]) bar(w, 0.08, 0, y * (h / 2 - 0.04), 0.09);
    for (let i = 1; i < 4; i++) bar(0.02, h, -w / 2 + (w * i) / 4, 0); for (let i = 1; i < 5; i++) bar(w, 0.02, 0, -h / 2 + (h * i) / 5);
    for (const x of [-1, 1]) bar(0.038, h * 0.4, (x * w) / 4, 0, 0.05); for (const y of [-0.2, 0.2]) bar(w / 2, 0.038, 0, y * h, 0.05); // the part that opens, with finer bars
    for (const x of [-1, 1]) bar(0.015, h * 0.4, (x * w) / 8, 0); bar(w / 2, 0.02, 0, 0);
    for (const x of [-1, 1]) add(g, box(0.16, h + 0.3, 0.06, 0.008), timber, x * (w / 2 + 0.08), 0, 0.05); add(g, box(w + 0.32, 0.18, 0.06, 0.008), timber, 0, h / 2 + 0.09, 0.05);
    add(g, box(w + 0.5, 0.08, 0.62, 0.012), timber, 0, -h / 2 - 0.03, 0.02);
    // radiator underneath
    const n = Math.floor((w - 0.5) / 0.105); for (let i = 0; i < n; i++) add(g, box(0.078, 0.72, 0.15, 0.03), mat('#eeedea', 0.4), (i - (n - 1) / 2) * 0.105, -h / 2 - 0.62, 0.16); for (const y of [-0.34, -0.9]) add(g, cyl(0.03, 0.03, n * 0.105, 12), mat('#eeedea', 0.4), 0, -h / 2 - y * -1, 0.16).rotation.z = Math.PI / 2;
    return g;
  };
  const winA = windowIn(2.7, L, 3.35, Math.PI / 2, 0.05), winB = windowIn(2.7, L, 7.85, Math.PI / 2, 0.5), winC = windowIn(backWin[1] - backWin[0], (backWin[0] + backWin[1]) / 2, B, 0, 0.32);

  await breathe();
  // ---- the logo's CD glasses on the wall, as solid letters: lime faces, violet sides ----
  const specs = new Group(), glints = new Group();
  {
    specs.position.set(-0.35, 3.3, B + 0.05); specs.scale.setScalar(1.3); scene.add(specs);
    const shape = (pts, Kind = Shape) => new Kind(pts.map(([x, y]) => new Vector2(x, -y))), [c, d, hole] = outline.rings, rimD = shape(d); rimD.holes = [shape(hole, Path)];
    const face = new MeshStandardMaterial({ color: LIME, roughness: 0.45 }), side = mat(VIOLET, 0.5);
    for (const s of [shape(c), rimD]) add(specs, new ExtrudeGeometry(s, { depth: 0.17, bevelEnabled: false }), [face, side]);
    add(specs, box(0.7, 0.18, 0.1, 0.02), mat('#6366f1', 0.45), -0.2, 0.62, 0.07);
    // the C's glass clears towards its opening
    const [gc, gx] = canvasOf(64, 4), fade = gx.createLinearGradient(0, 0, 64, 0); fade.addColorStop(0.35, 'rgba(50,22,196,1)'); fade.addColorStop(1, 'rgba(50,22,196,0)'); gx.fillStyle = fade; gx.fillRect(0, 0, 64, 4);
    const glass = [new MeshStandardMaterial({ map: toTex(gc), transparent: true, side: DoubleSide, forceSinglePass: true, roughness: 0.2 }), new MeshStandardMaterial({ color: '#3216c4', roughness: 0.2 })];
    outline.lenses.forEach((pts, n) => {
      const g = new ShapeGeometry(shape(pts)), xs = pts.map((q) => q[0]), from = Math.min(...xs), wide = Math.max(...xs) - from, { position, uv } = g.attributes;
      for (let k = 0; k < position.count; k++) uv.setXY(k, (position.getX(k) - from) / wide, 0.5);
      add(specs, g, glass[n], 0, 0, 0.06, false);
    });
    for (const [x, y, a] of outline.glints) add(glints, new PlaneGeometry(outline.cell, outline.cell), new MeshBasicMaterial({ map: plainWhite(), transparent: true, opacity: a }), x, -y, 0.075, false);
    specs.add(glints);
  }

  await breathe();
  // ---- the three desks the walk visits ----
  const q = small ? 0.8 : 1.25, stations = [], chair = meshChair(), spider = blades(30, { len: 0.34, wide: 0.011, lift: 1.05, droop: 0.95, dark: '#4f8a35', light: '#c6dc8d', edge: 0.5 }), snake = blades(15, { len: 0.36, wide: 0.026, lift: 1.36, droop: 0.06, dark: '#24502c', light: '#6f9a4c', edge: 0.6 });
  const screenMesh = (parent, name, w, h, x, y, z, quality) => {
    const s = makeScreen(name, quality), t = new CanvasTexture(s.canvas); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: t, toneMapped: false })); m.position.set(x, y, z); parent.add(m);
    return { mesh: m, w: w * S, h: h * S, draw(p) { if (s.draw(p)) t.needsUpdate = true; } };
  };
  const staff = []; // everyone in the room, for their small movements
  const station = (i, name, frame) => {
    const g = new Group(), byWindow = i === 2; g.position.set(byWindow ? L + 1.16 : (i - 1) * GAP, 0, byWindow ? 8.1 : -0.1); g.rotation.y = byWindow ? Math.PI / 2 : 0; g.scale.setScalar(S); scene.add(g); g.add(desk(1.9, 0.82));
    display(g, 1.0, 0.636, 1.205, frame); const seat = new Group(); seat.position.z = 0.62; const who = person(['designer', 'developer', 'social'][i]); seat.add(chair.clone(), who); g.add(seat); staff.push(who);
    const s = { g, seat, screen: screenMesh(g, name, 0.976, 0.61, 0, 1.205, -0.2035, q) }; stations.push(s); under(byWindow ? L + 1.6 : (i - 1) * GAP, byWindow ? 8.1 : 0.35, byWindow ? 2.6 : 4, byWindow ? 4 : 2.6, 0.5);
    return s;
  };
  const silver = mat('#dfe1e5', 0.28, 0.75), dark = mat('#17181c', 0.4, 0.4);
  await breathe();
  { // designer
    const { g } = station(0, 'design', silver); deskPad(g, 0.95, 0.42, 0.14);
    add(g, box(0.42, 0.012, 0.27, 0.006), dark, 0.03, 0.77, 0.17).rotation.y = -0.06; add(g, box(0.33, 0.003, 0.2, 0.001), mat('#2a2c33', 0.25), 0.03, 0.777, 0.17).rotation.y = -0.06;
    add(g, cyl(0.005, 0.003, 0.17, 10), dark, 0.2, 0.782, 0.15).rotation.set(Math.PI / 2, 0, 0.5);
    [VIOLET, LIME, CORAL, YELLOW, '#8c8c8c', '#2aa7a0'].forEach((c, i) => { const a = -0.55 + i * 0.22; add(g, box(0.07, 0.003, 0.25, 0.001), mat(c), -0.58 + Math.sin(a) * 0.1, 0.766 + i * 0.0035, 0.16 - Math.cos(a) * 0.1).rotation.y = -a; });
    add(g, cyl(0.042, 0.038, 0.11), mat('#f3f1ec', 0.5), 0.64, 0.82, -0.12); [CORAL, INK, YELLOW, VIOLET].forEach((c, i) => add(g, cyl(0.0045, 0.0045, 0.2, 8), mat(c), 0.625 + i * 0.011, 0.89, -0.13 + (i % 2) * 0.025).rotation.set((i % 2 ? 1 : -1) * 0.14, 0, (i - 1.5) * -0.14));
    mug(g, 0.78, 0.1, '#f3f1ec');
    add(g, cyl(0.08, 0.085, 0.02), dark, -0.84, 0.773, -0.22); add(g, tube([[-0.84, 0.78, -0.22], [-0.96, 1.08, -0.24]], 0.009, 2), dark); add(g, tube([[-0.96, 1.08, -0.24], [-0.74, 1.36, -0.14]], 0.009, 2), dark);
    add(g, new CylinderGeometry(0.035, 0.1, 0.13, 28, 1, true), new MeshStandardMaterial({ map: plainWhite(), color: LIME, roughness: 0.4, side: DoubleSide }), -0.71, 1.33, -0.12).rotation.z = 0.35;
    [[-0.94, 1.38, YELLOW], [-0.9, 1.04, WHITE], [0.86, 1.36, WHITE], [0.94, 1.02, CORAL]].forEach(([x, y, c], i) => { // pinned sketches
      const p = add(g, box(0.22, 0.28, 0.004, 0.001), mat(c, 0.9), x, y, -0.952), ink = mat(c === WHITE ? VIOLET : INK, 0.8); p.rotation.z = (i % 2 ? 1 : -1) * 0.03;
      add(p, [new CircleGeometry(0.055, 28), new RingGeometry(0.03, 0.055, 28), new CircleGeometry(0.06, 28, 0, Math.PI)][i % 3], ink, 0, 0.03, 0.004, false); for (const k of [0, 1]) add(p, box(0.14 - k * 0.05, 0.01, 0.002, 0.0005), ink, -k * 0.025, -0.07 - k * 0.025, 0.003, false);
    });
  }
  compileSoFar(); await breathe();
  { // developer
    const { g } = station(1, 'code', silver); deskPad(g, 0.95, 0.42, 0.14); keyboard(g, 0, 0.17, '#1d1e23', '#33353d', LIME);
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
  await breathe();
  { // social
    const s = station(2, 'social', silver), { g } = s; deskPad(g, 0.95, 0.42, 0.14); keyboard(g, -0.02, 0.17, '#dfe1e6', '#f7f7f8', CORAL); mug(g, -0.8, 0.14, CORAL);
    add(g, box(0.16, 0.1, 0.07, 0.012), dark, -0.68, 0.815, -0.14); add(g, box(0.06, 0.03, 0.05, 0.006), dark, -0.68, 0.875, -0.14); add(g, cyl(0.036, 0.038, 0.085), dark, -0.68, 0.812, -0.07).rotation.x = Math.PI / 2; add(g, new CircleGeometry(0.029, 24), mat('#2a2a2a', 0.05, 0.6), -0.68, 0.812, -0.026, false);
    const r = new Group(); r.position.set(1.32, 0, 0.2); g.add(r);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; add(r, tube([[0, 0.45, 0], [Math.cos(a) * 0.3, 0.01, Math.sin(a) * 0.3]], 0.009, 3), dark); }
    add(r, cyl(0.011, 0.011, 0.75, 12), dark, 0, 0.72, 0); add(r, new TorusGeometry(0.33, 0.03, 16, 64), dark, 0, 1.32, -0.02); add(r, new TorusGeometry(0.33, 0.023, 16, 64), glowing('#fffaf0'), 0, 1.32, 0.002, false);
    add(r, box(0.206, 0.415, 0.016, 0.012), dark, 0, 1.32, 0.02); s.phone = screenMesh(r, 'phone', 0.194, 0.395, 0, 1.32, 0.0295, small ? 1 : 1.4);
    const hs = new Shape(); hs.moveTo(0, -0.06); hs.bezierCurveTo(-0.13, 0.03, -0.07, 0.12, 0, 0.055); hs.bezierCurveTo(0.07, 0.12, 0.13, 0.03, 0, -0.06);
    const hg = new ExtrudeGeometry(hs, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 4, curveSegments: 16 });
    s.hearts = Array.from({ length: 7 }, (_, i) => { const h = add(r, hg, mat([CORAL, VIOLET, WHITE][i % 3], 0.35)); h.visible = false; return h; });
  }

  await breathe();
  // ---- drawings, used on the big tables ----
  const planTex = (() => {
    const [c, x] = canvasOf(1024, 720); x.fillStyle = '#f7f6f2'; x.fillRect(0, 0, 1024, 720); x.strokeStyle = '#3a3d44'; x.lineWidth = 3; x.strokeRect(24, 24, 976, 672);
    for (let i = 0; i < 46; i++) { const a = 60 + rnd() * 780, b = 60 + rnd() * 500, w = 40 + rnd() * 170, h = 30 + rnd() * 120; x.lineWidth = rnd() > 0.6 ? 6 : 1.6; x.strokeRect(a, b, w, h); if (rnd() > 0.6) { x.beginPath(); x.arc(a, b, 34, 0, 1.57); x.stroke(); } }
    x.lineWidth = 1; for (let i = 0; i < 30; i++) { const y = 60 + rnd() * 600; x.beginPath(); x.moveTo(50, y); x.lineTo(50 + rnd() * 900, y); x.stroke(); } return toTex(c);
  })(), planMat = new MeshStandardMaterial({ map: planTex, roughness: 0.9, side: DoubleSide });
  const sheetOn = (g, x, z, turn, w = 0.84, d = 0.59) => { const m = new Mesh(new PlaneGeometry(w, d), planMat); m.rotation.set(-Math.PI / 2, 0, turn); m.position.set(x, 0.767 + rnd() * 0.003, z); m.receiveShadow = true; g.add(m); };
  const rollOn = (g, x, z, turn, l = 0.8) => { const m = new Mesh(new CylinderGeometry(0.035, 0.035, l, 20, 1, true), planMat); m.rotation.set(0, turn, Math.PI / 2); m.position.set(x, 0.8, z); m.castShadow = true; g.add(m); };
  const books = (g, x, z, set) => set.forEach(([w, h, c], i) => { add(g, box(w, h, 0.24, 0.003), mat(c, 0.85), x, 0.765 + h / 2 + set.slice(0, i).reduce((a, b) => a + b[1], 0), z).rotation.y = i * 0.14 - 0.1; });
  const cabinet = (g, x, z, turn = 0) => { const c = new Group(); c.position.set(x, 0, z); c.rotation.y = turn; g.add(c); add(c, box(0.42, 0.56, 0.56, 0.01), mat('#f5f5f3', 0.4), 0, 0.34, 0); for (let i = 0; i < 3; i++) { add(c, box(0.4, 0.004, 0.004, 0.001), mat('#b9b9b6'), 0, 0.2 + i * 0.17, 0.281, false); } for (const a of [-0.16, 0.16]) for (const b of [-0.22, 0.22]) add(c, cyl(0.025, 0.025, 0.06, 12), black(), a, 0.03, b); };

  await breathe();
  // ---- shared bench: four desks back to back ----
  const bench = new Group(); bench.position.set(1.5, 0, 7.3); bench.scale.setScalar(S); scene.add(bench); under(1.5, 7.3, 7.2, 5, 0.42);
  for (const x of [-0.98, 0.98]) for (const z of [-1, 1]) {
    const w = new Group(); w.position.set(x, 0, z * 0.45); w.rotation.y = z > 0 ? 0 : Math.PI; bench.add(w); w.add(desk(1.9, 0.86)); deskPad(w, 0.8, 0.4, 0.12); display(w, 0.72, 0.42, 1.12, silver);
    add(w, new PlaneGeometry(0.69, 0.39), mat('#0b0c0f', 0.08, 0.4), 0, 1.12, -0.2035, false); add(w, box(0.36, 0.012, 0.12, 0.005), mat('#f1f1f0', 0.4), 0, 0.773, 0.17); add(w, box(0.055, 0.022, 0.095, 0.011), mat('#f1f1f0', 0.4), 0.28, 0.776, 0.17); cabinet(w, -0.58, 0.05);
    const at = { '-0.98,-1': 'bench1', '0.98,1': 'bench2' }[`${x},${z}`], c = chair.clone(); c.position.set(0.08 * z, 0, at ? 0.64 : 0.82 + rnd() * 0.14); c.rotation.y = at ? 0.05 : (rnd() - 0.5) * 0.9; w.add(c);
    if (at) { const p = person(at); p.position.copy(c.position); p.rotation.y = c.rotation.y; w.add(p); staff.push(p); }
  }
  potted(bench, 0, 0.765, 0.02, 0.95, spider); mug(bench, -1.55, 0.62, WHITE); mug(bench, 1.6, -0.55, VIOLET);

  await breathe();
  // ---- project table with plans ----
  const table = new Group(); table.position.set(4.75, 0, 1.55); table.scale.setScalar(S); scene.add(table); table.add(desk(2.5, 1.15)); under(4.75, 1.55, 5.4, 4, 0.42);
  sheetOn(table, -0.35, 0.05, 0.15); sheetOn(table, -0.2, -0.12, -0.08); sheetOn(table, 0.62, 0.2, -0.3, 0.6, 0.42); rollOn(table, 0.3, -0.36, 0.12); rollOn(table, 0.1, 0.42, -0.2, 0.9); rollOn(table, 0.34, -0.43, 0.05, 0.7);
  books(table, 0.95, -0.2, [[0.34, 0.06, '#d9d7d0'], [0.32, 0.035, '#55585e'], [0.28, 0.04, '#efeeea']]); books(table, -1, 0.3, [[0.32, 0.05, '#efeeea'], [0.3, 0.04, VIOLET]]);
  [[-0.62, -1, Math.PI + 0.25], [1.5, 0.5, 1.9]].forEach(([x, z, r]) => { const c = chair.clone(); c.position.set(x, 0, z); c.rotation.y = r; table.add(c); });
  const planner = (name, x, z, r, look) => { const p = person(name); p.position.set(x, 0, z); p.rotation.y = r; p.userData.look = look; table.add(p); staff.push(p); return p; };
  planner('planner1', -0.25, 0.86, 0.08, [0.5]); const p2 = planner('planner2', 0.62, -0.92, Math.PI - 0.15, [0.2]);
  { const t = new Group(); t.position.set(0, 1.07, -0.29); t.rotation.x = 0.7; p2.add(t); add(t, box(0.25, 0.012, 0.18, 0.006), mat('#17181c', 0.4, 0.4), 0, 0, 0); add(t, new PlaneGeometry(0.23, 0.16), mat('#e8ecff', 0.2), 0, 0.0065, 0, false).rotation.x = -Math.PI / 2; } // tablet

  await breathe();
  // ---- binder shelf by the window wall ----
  const shelf = new Group(); shelf.position.set(L + 0.45, 0, 0.35); shelf.rotation.y = Math.PI / 2; scene.add(shelf); under(L + 0.5, 0.35, 1.7, 2.8, 0.42); const white = mat('#f8f8f6', 0.35);
  for (const y of [0.05, 0.62, 1.22]) add(shelf, box(1.9, 0.045, 0.5), white, 0, y, 0); for (let i = 0; i < 4; i++) add(shelf, box(0.045, 1.2, 0.5), white, -0.93 + i * 0.62, 0.62, 0); add(shelf, box(1.86, 1.15, 0.02), white, 0, 0.62, -0.23);
  for (let i = 0; i < 3; i++) { add(shelf, box(0.57, 0.51, 0.02, 0.004), white, -0.62 + i * 0.62, 0.335, 0.235); add(shelf, box(0.1, 0.012, 0.02, 0.003), chrome(), -0.62 + i * 0.62, 0.53, 0.252); }
  [['#2d7fc1', '#1d1e22', '#b3262d', '#1d1e22', '#b3262d'], [VIOLET, '#1d1e22', '#2d7fc1', '#b3262d', VIOLET], ['#7ac51f', '#7ac51f', '#b3262d', '#7ac51f', '#1d1e22']].forEach((row, i) => row.forEach((c, j) => { const x = -0.84 + i * 0.62 + j * 0.108; add(shelf, box(0.095, 0.47, 0.34, 0.006), mat(c, 0.45), x, 0.88, 0.03); add(shelf, box(0.06, 0.17, 0.004, 0.001), mat('#f4f3ef', 0.8), x, 0.95, 0.202, false); add(shelf, new TorusGeometry(0.016, 0.004, 6, 16), chrome(), x, 0.73, 0.203, false); }));
  potted(shelf, -0.6, 1.245, 0, 1.5, spider); potted(shelf, 0.65, 1.245, 0.02, 1.25, snake, '#2b2c30'); add(shelf, box(0.3, 0.06, 0.24, 0.004), mat('#d9d7d0', 0.8), 0.05, 1.275, 0); add(shelf, box(0.27, 0.04, 0.22, 0.004), mat('#55585e', 0.8), 0.05, 1.325, 0).rotation.y = 0.15;
  potted(winA, -0.95, -1.54, 0.12, 1.2, snake, '#1f2023'); potted(winA, -0.6, -1.54, 0.14, 0.95, spider, '#1f2023'); potted(winC, 0.72, -1.54, 0.12, 1.1, snake, '#1f2023'); potted(winB, 0.9, -1.54, 0.1, 1.2, spider);

  // ---- copier ----
  const copy = new Group(); copy.position.set(7, 0, 3.4); copy.rotation.y = -Math.PI / 2; copy.scale.setScalar(S); scene.add(copy); under(7, 3.4, 2, 2.4, 0.5); const pale = mat('#eceded', 0.45), grey = mat('#6d7177', 0.45);
  add(copy, box(0.66, 0.56, 0.62, 0.015), pale, 0, 0.34, 0); for (let i = 0; i < 3; i++) { add(copy, box(0.6, 0.006, 0.01, 0.002), grey, 0, 0.2 + i * 0.16, 0.311, false); add(copy, box(0.18, 0.022, 0.015, 0.005), grey, 0, 0.28 + i * 0.16, 0.315, false); } add(copy, box(0.6, 0.16, 0.5, 0.01), mat('#2a2c30', 0.5), 0, 0.7, -0.04); add(copy, box(0.68, 0.18, 0.62, 0.02), grey, 0, 0.86, 0); add(copy, box(0.6, 0.07, 0.52, 0.02), pale, 0, 0.985, -0.03); add(copy, box(0.3, 0.02, 0.16, 0.006), mat('#17181c', 0.15, 0.3), -0.12, 0.965, 0.3).rotation.x = 0.5;
  for (let i = 0; i < 3; i++) add(copy, box(0.3, 0.012, 0.4, 0.004), grey, 0.46, 0.5 + i * 0.13, 0).rotation.z = 0.35; for (const x of [-0.25, 0.25]) for (const z of [-0.22, 0.22]) add(copy, cyl(0.03, 0.03, 0.06, 12), black(), x, 0.03, z);

  await breathe();
  // ---- fig plants ----
  const sway = [], fig = (x, z, k2, tallness, n) => {
    const g = new Group(); g.position.set(x, 0, z); g.scale.setScalar(k2); scene.add(g); under(x, z, 1.6 * k2, 1.6 * k2, 0.45);
    const p = [[0.001, 0], [0.2, 0], [0.22, 0.03], [0.27, 0.42], [0.29, 0.43], [0.29, 0.5], [0.26, 0.5], [0.25, 0.46], [0.001, 0.46]].map(([a, b]) => new Vector2(a, b)); add(g, new LatheGeometry(p, 36), mat('#f3f2ee', 0.45), 0, 0, 0); add(g, new CircleGeometry(0.25, 28), mat('#3a2a1c', 1), 0, 0.465, 0, false).rotation.x = -Math.PI / 2;
    const top = new Group(); top.position.y = 0.46; g.add(top); sway.push(top); const tips = [], wood = mat('#6e5a44', 0.9);
    for (let b = 0; b < 4; b++) { const a = b * 1.75 + 0.4, hgt = tallness * (1 - b * 0.16), r = 0.1 + b * 0.09, at = (t) => [Math.cos(a) * r * t * t * 1.6, hgt * t, Math.sin(a) * r * t * t * 1.6]; add(top, tube([[0, 0, 0], at(0.35), at(0.7), at(1)], 0.02 - b * 0.002, 12), wood);
      const m = Math.round(n * (1 - b * 0.14)); for (let i = 0; i < m; i++) { const t = 0.3 + (0.7 * i) / (m - 1), [px, py, pz] = at(t), c = i * 2.4 + b; tips.push([px + Math.cos(c) * 0.03, py, pz + Math.sin(c) * 0.03, 0.26 + rnd() * 0.16, Math.max(0, t - 0.45) * (0.5 + rnd())]); } }
    const l = add(top, figLeaves(tips), figMat); l.name = 'leaves'; return g;
  };
  const tall = [fig(-2.28, -0.72, 1.15, 1.15, 8), fig(2.22, -0.72, 1.05, 1.05, 8), fig(7.1, 5.5, 1.45, 1.35, 10), fig(-6.7, 4.9, 1.2, 1.25, 10)];

  compileSoFar(); await breathe();
  // ---- ceiling beams: only there once you are under them ----
  const over = new Group(); scene.add(over);
  for (const x of [-4.9, 0, 4.82]) add(over, box(0.22, 0.22, deep, 0.012), timber, x, H - 0.12, midZ, false); for (const z of [1.45, 5.6, 9.75]) add(over, box(broad, 0.24, 0.22, 0.012), timber, midX, H - 0.13, z, false);
  bake(over);

  for (const s of stations) await bakeGently(s.g, [s.seat, ...(s.hearts || [])]); for (const t of tall) await bakeGently(t, sway);
  await bakeGently(scene, [...stations.map((s) => s.g), over, specs, ...tall, ...staff]);

  // ---- driven by scroll ----
  // p*: camera position, t*: camera target, sx/sy: shift of the picture, r*: how far each chair has rolled aside
  const state = { px: 0, py: 0, pz: 10, tx: 0, ty: 1, tz: 0, fov: 34, sx: 0, sy: 0, design: 0, code: 0, social: 0, phone: 0, r0: 0, r1: 0, r2: 0, back: 0 };
  const size = { w: 1, h: 1 }, ptr = { x: 0, y: 0 }, look = new Vector3(), roll = [1, 1, -1];
  let shadowKey = '', detail = 1, ratio = 0, stale = true, weak = false, follow = 1, pose = '', movedAt = 0, drawnAt = -1;
  // Setting the canvas size wipes it, so that only ever happens in render(), right before the new picture is drawn.
  function resize(w, h) { size.w = w; size.h = h; camera.aspect = w / h; shadowKey = ''; stale = true; }
  // Pixels per CSS pixel. Phones get a full HD picture; ordinary desktop screens are drawn finer than they are, which smooths thin lines.
  function sharp() {
    const d = devicePixelRatio || 1, upTo = (pixels) => Math.sqrt(pixels / (size.w * size.h));
    return small ? Math.min(d, Math.max(1.5, upTo(1920 * 1080))) : Math.max(Math.min(d, 2), Math.min(1.5, upTo(4.7e6)));
  }
  const floor = () => Math.min(sharp(), small ? 1.25 : 1); // never softer than this, even mid-walk
  // The near and far limits hug the room. With loose ones, thin parts such as a screen on its monitor flicker through each other from afar.
  const bounds = [L - 0.6, R + 0.6].flatMap((x) => [-0.6, H + 0.2].flatMap((y) => [B - 0.6, F + 0.6].map((z) => new Vector3(x, y, z)))), ahead = new Vector3(), to = new Vector3();
  function hug() {
    ahead.copy(look).sub(camera.position).normalize(); const d = bounds.map((p) => to.copy(p).sub(camera.position).dot(ahead));
    camera.near = Math.max(0.1, Math.min(...d) * 0.95); camera.far = Math.max(...d) * 1.05 + 1;
  }
  canvas.addEventListener('webglcontextrestored', () => { reflections(); shadowKey = ''; stale = true; }); // phones may drop the picture while the tab is away

  // Draws one frame; returns 'moving', 'still', or '' when there was nothing to draw
  function render(t = 0) {
    const s = state, away = Math.max(0, s.py - 5), calm = (1 - Math.max(s.r0, s.r1, s.r2) * 0.8) * (1 + away * 0.45) * follow;
    if (weak && follow) follow = Math.max(0, follow - 0.04); // slow graphics: the camera stops following the mouse, so the picture can stay sharp
    camera.fov = s.fov; camera.position.set(s.px + ptr.x * 0.22 * calm, s.py - ptr.y * 0.1 * calm, s.pz); look.set(s.tx, s.ty, s.tz);
    if (s.back) camera.position.lerp(look, s.back); camera.lookAt(look);
    const now = [...camera.position.toArray(), ...look.toArray(), s.fov, s.sx, s.sy, s.design, s.code, s.social, s.phone, s.r0, s.r1, s.r2].map((v) => v.toFixed(4)).join();
    if (now !== pose) { pose = now; movedAt = t; }
    const moving = t - movedAt < 0.25;
    if (!moving && !stale && weak && t - drawnAt < 0.08) return ''; // at rest, slow graphics draw fewer frames instead of coarser ones
    drawnAt = t; hug();
    const want = moving ? Math.max(floor(), sharp() * detail) : sharp();
    if (stale || Math.abs(want - ratio) > 0.01) { ratio = want; stale = false; renderer.setDrawingBufferSize(size.w, size.h, ratio); }
    camera.setViewOffset(size.w, size.h, -s.sx * size.w, s.sy * size.h, size.w, size.h); over.visible = camera.position.y < H;
    stations[0].screen.draw(s.design); stations[1].screen.draw(s.code); stations[2].screen.draw(s.social); stations[2].phone.draw(s.phone);
    stations.forEach((st, i) => { const r = s[`r${i}`]; st.seat.position.set(roll[i] * (0.04 + r * 1.2), 0, 0.62 + r * 0.3); st.seat.rotation.y = roll[i] * (0.12 + r * 0.6); });
    stations[2].hearts.forEach((h, i) => {
      const v = s.phone * 2.4 - i * 0.24, a = v % 1; h.visible = v > 0 && s.phone < 0.999; if (!h.visible) return;
      h.position.set(0.2 + Math.sin(a * 5 + i) * 0.1 + (i % 2) * 0.1, 1.2 + a * 0.75, 0.1 + a * 0.12); h.scale.setScalar(Math.sin(a * Math.PI) * 0.75 + 0.001); h.rotation.set(0, Math.sin(a * 7 + i) * 0.7, Math.sin(a * 6 + i) * 0.3);
    });
    // people breathe, and look around a little
    staff.forEach((p, i) => { const turn = (p.userData.look?.[0] || 0) + Math.sin(t * 0.43 + i * 1.7) * 0.45 + Math.sin(t * 0.17 + i * 3) * 0.3, nod = Math.sin(t * 0.7 + i * 2.1) * 0.22; for (const m of p.userData.faces) { m.morphTargetInfluences[0] = turn; m.morphTargetInfluences[1] = nod; } p.scale.y = 1 + Math.sin(t * 1.5 + i * 1.3) * 0.0016; });
    glints.scale.y = weak ? 1 : Math.max(0.06, Math.min(1, Math.abs((t % 4.2) - 2) / 0.09)); // the glasses blink now and then
    sway.forEach((l, i) => { l.rotation.z = Math.sin(t * 0.7 + i) * 0.012; });
    const key = [s.r0, s.r1, s.r2].map((v) => v.toFixed(3)) + s.phone.toFixed(2); if (key !== shadowKey) { shadowKey = key; renderer.shadowMap.needsUpdate = true; } // only when something moved
    renderer.render(scene, camera);
    return moving ? 'moving' : 'still';
  }
  // Frames take too long: draw the moving camera one step coarser. The resting picture always keeps its full sharpness.
  function ease() { weak = true; detail = Math.max(floor() / sharp(), detail * 0.8); }
  // Get everything onto the graphics card in small steps, so the opening animation never freezes
  async function prepare() {
    await renderer.compileAsync(scene, camera);
    for (const p of renderer.info.programs) { p.getUniforms(); await breathe(); } // the first look at each one takes a moment
  }
  // Camera pose that fits a screen into the free part of the stage (fw, fh: shares of width and height)
  function frame(obj, fw, fh, fov = 34) {
    obj.mesh.updateWorldMatrix(true, false);
    const c = new Vector3().setFromMatrixPosition(obj.mesh.matrixWorld), t = Math.tan((fov * Math.PI) / 360), d = Math.max(obj.h / (2 * t * fh), obj.w / (2 * t * (size.w / size.h) * fw));
    const n = new Vector3(0, 0, 1).transformDirection(obj.mesh.matrixWorld).multiplyScalar(d); // straight out from the screen, whichever way it faces
    return { px: c.x + n.x, py: c.y, pz: c.z + n.z, tx: c.x, ty: c.y, tz: c.z, fov };
  }
  return { state, resize, render, prepare, ease, frame, ptr, stations };
}
