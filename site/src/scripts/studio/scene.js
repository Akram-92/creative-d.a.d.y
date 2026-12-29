// The studio itself: one room, three desks, built from code (no model files to download).
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Group, Mesh, InstancedMesh, Object3D, Vector3,
  MeshStandardMaterial, MeshBasicMaterial, PlaneGeometry, CylinderGeometry, SphereGeometry, CircleGeometry,
  TorusGeometry, LatheGeometry, TubeGeometry, ExtrudeGeometry, RingGeometry, Shape, Vector2, CatmullRomCurve3,
  HemisphereLight, DirectionalLight, PointLight, CanvasTexture, SRGBColorSpace, NeutralToneMapping, PCFShadowMap,
  PMREMGenerator, DoubleSide, Matrix4,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { makeScreen } from './screens.js';
import { buildExterior, FRONT, HALF, TALL } from './exterior-real.js';
import { wrapUV } from './surfaces.js';

const NAVY = '#0b0b0b', NAVY2 = '#1b1f57', LIME = '#cdff1a', VIOLET = '#4338ca', SOFT = '#818cf8', WHITE = '#ffffff', CORAL = '#ff6246', BUTTER = '#ffc95c', INK = '#0a0b20';
export const GAP = 4.5; // distance between desks
const S = 1.3;          // furniture scale
const WALL = -1.35;

const cache = new Map();
const mat = (color, rough = 0.62, metal = 0) => {
  const id = `${color}|${rough}|${metal}`;
  if (!cache.has(id)) cache.set(id, new MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
  return cache.get(id);
};
function add(parent, geo, material, x = 0, y = 0, z = 0, cast = true) {
  const m = new Mesh(geo, material);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m);
  return m;
}
const box = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const cyl = (a, b, h, n = 28) => new CylinderGeometry(a, b, h, n);
const tube = (pts, r, n = 22) => new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p))), n, r, 10);

// Join every still part under root that shares a material into one mesh, so the room takes
// dozens of draw calls instead of hundreds. Anything inside keep stays separate and can move.
function bake(root, keep = []) {
  const sets = new Map(), old = [], inv = new Matrix4();
  root.updateWorldMatrix(true, true); inv.copy(root.matrixWorld).invert();
  (function walk(o) {
    if (keep.includes(o)) return;
    if (o.isMesh && !o.isInstancedMesh && !o.material.transparent && (!o.material.map || o.material.userData.tile)) {
      const id = o.material.uuid + o.castShadow, geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      geo.applyMatrix4(new Matrix4().multiplyMatrices(inv, o.matrixWorld)); geo.clearGroups();
      if (!sets.has(id)) sets.set(id, { material: o.material, cast: o.castShadow, geos: [] });
      sets.get(id).geos.push(geo); old.push(o);
    }
    o.children.forEach(walk);
  })(root);
  old.forEach((o) => { o.removeFromParent(); });
  sets.forEach(({ material, cast, geos }) => {
    const all = mergeGeometries(geos); if (material.userData.tile) wrapUV(all, material.userData.tile);
    add(root, all, material, 0, 0, 0, cast);
  });
}

function chair(color) {
  const g = new Group();
  add(g, box(0.5, 0.09, 0.48, 0.045), mat(color), 0, 0.47, 0);
  add(g, box(0.44, 0.36, 0.07, 0.035), mat(color), 0, 0.82, 0.27).rotation.x = -0.1;
  add(g, box(0.06, 0.3, 0.03, 0.012), mat(NAVY, 0.4), 0, 0.58, 0.27);
  add(g, cyl(0.03, 0.03, 0.36), mat('#c9cbe6', 0.3, 0.7), 0, 0.27, 0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    add(g, box(0.28, 0.03, 0.045, 0.012), mat(NAVY, 0.4), Math.cos(a) * 0.14, 0.09, Math.sin(a) * 0.14).rotation.y = -a;
    add(g, new SphereGeometry(0.035, 12, 10), mat(NAVY, 0.4), Math.cos(a) * 0.27, 0.035, Math.sin(a) * 0.27);
  }
  return g;
}

// Seated figure facing the monitor (away from the camera)
function person({ skin, top, hair, trousers, style }) {
  const g = new Group(), sk = mat(skin, 0.7), tp = mat(top, 0.85), hr = mat(hair, 0.8);
  const prof = [[0.001, 0], [0.16, 0.01], [0.185, 0.08], [0.165, 0.24], [0.185, 0.4], [0.175, 0.5], [0.11, 0.565], [0.06, 0.6], [0.001, 0.605]].map(([x, y]) => new Vector2(x, y));
  const torso = add(g, new LatheGeometry(prof, 32), tp, 0, 0.5, 0.02);
  torso.scale.set(1.18, 1, 0.82); torso.rotation.x = -0.06;
  add(g, cyl(0.05, 0.055, 0.12), sk, 0, 1.12, -0.02);

  const head = new Group(); head.position.set(0, 1.28, -0.04); g.add(head);
  add(head, new SphereGeometry(0.128, 32, 24), sk).scale.set(0.94, 1.1, 1);
  for (const x of [-1, 1]) add(head, new SphereGeometry(0.03, 14, 12), sk, x * 0.122, -0.005, 0.01).scale.set(0.5, 1, 0.8);
  add(head, new SphereGeometry(0.022, 12, 10), sk, 0, -0.015, -0.13);
  const cap = add(head, new SphereGeometry(0.142, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.6), hr, 0, 0.012, 0.012);
  cap.rotation.x = 0.55; cap.scale.set(0.97, 1.06, 1);
  if (style === 'bun') {
    add(head, new SphereGeometry(0.068, 24, 18), hr, 0, 0.16, 0.07);
    add(head, new TorusGeometry(0.036, 0.013, 10, 24), mat(LIME), 0, 0.117, 0.052).rotation.x = 1;
  }
  if (style === 'phones') {
    add(head, new TorusGeometry(0.152, 0.016, 12, 40, Math.PI), mat(LIME, 0.4), 0, 0.012, 0);
    for (const x of [-1, 1]) add(head, cyl(0.052, 0.052, 0.045), mat(LIME, 0.4), x * 0.143, 0, 0.005).rotation.z = Math.PI / 2;
  }
  if (style === 'long') add(head, box(0.25, 0.3, 0.1, 0.05), hr, 0, -0.12, 0.085).rotation.x = 0.08;

  const arms = [];
  for (const x of [-1, 1]) {
    const arm = new Group(); g.add(arm); arms.push(arm);
    add(arm, new SphereGeometry(0.068, 18, 14), tp, x * 0.195, 1.0, 0.01);
    add(arm, tube([[x * 0.195, 1.0, 0.01], [x * 0.255, 0.86, -0.02], [x * 0.265, 0.79, -0.1], [x * 0.22, 0.81, -0.26]], 0.056), tp);
    add(arm, tube([[x * 0.22, 0.81, -0.25], [x * 0.16, 0.81, -0.4]], 0.037, 6), sk);
    add(arm, new SphereGeometry(0.045, 16, 12), sk, x * 0.155, 0.805, -0.42).scale.set(1, 0.65, 1.3);
    add(g, tube([[x * 0.09, 0.56, 0.02], [x * 0.11, 0.565, -0.22], [x * 0.115, 0.53, -0.38], [x * 0.115, 0.3, -0.4], [x * 0.115, 0.1, -0.38]], 0.07), mat(trousers, 0.85));
    add(g, box(0.1, 0.08, 0.24, 0.038), mat(WHITE, 0.6), x * 0.115, 0.05, -0.43);
  }
  g.userData = { head, arms };
  bake(head); arms.forEach((a) => bake(a));
  return g;
}

function screenMesh(parent, name, w, h, x, y, z, quality) {
  const s = makeScreen(name, quality), t = new CanvasTexture(s.canvas);
  t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: t, toneMapped: false }));
  m.position.set(x, y, z); parent.add(m);
  return { mesh: m, w: w * S, h: h * S, draw(p) { if (s.draw(p)) t.needsUpdate = true; } };
}

function monitor(g, name, frame, quality) {
  add(g, box(1.02, 0.665, 0.045, 0.022), mat(frame, 0.4), 0, 1.2, -0.22);
  const s = screenMesh(g, name, 0.976, 0.61, 0, 1.205, -0.1955, quality);
  add(g, box(0.07, 0.3, 0.03, 0.012), mat(frame, 0.4), 0, 0.9, -0.26);
  add(g, box(0.3, 0.018, 0.2, 0.008), mat(frame, 0.4), 0, 0.77, -0.25);
  return s;
}
function keyboard(g, x, z, base, key, accent) {
  add(g, box(0.46, 0.022, 0.16, 0.01), mat(base, 0.5), x, 0.772, z);
  const n = 13 * 4, keys = new InstancedMesh(box(0.027, 0.016, 0.027, 0.005), new MeshStandardMaterial({ roughness: 0.55 }), n), o = new Object3D();
  for (let i = 0; i < n; i++) {
    o.position.set(x - 0.204 + (i % 13) * 0.034, 0.789, z - 0.052 + Math.floor(i / 13) * 0.034); o.updateMatrix();
    keys.setMatrixAt(i, o.matrix); keys.setColorAt(i, new Color([0, 12, 25, 39, 51].includes(i) ? accent : key));
  }
  keys.receiveShadow = true; g.add(keys);
}
function mug(g, x, z, color) {
  add(g, cyl(0.04, 0.036, 0.095), mat(color, 0.4), x, 0.81, z);
  add(g, new TorusGeometry(0.026, 0.008, 8, 20), mat(color, 0.4), x + 0.045, 0.81, z);
  add(g, new CircleGeometry(0.035, 20), mat('#3a1d12', 0.3), x, 0.859, z, false).rotation.x = -Math.PI / 2;
}
function desk(top, leg) {
  const g = new Group();
  add(g, box(1.9, 0.045, 0.82, 0.02), top, 0, 0.74, 0);
  for (const x of [-1, 1]) for (const z of [-1, 1]) add(g, box(0.05, 0.72, 0.05, 0.015), mat(leg, 0.45), x * 0.86, 0.36, z * 0.32);
  return g;
}
function plant(parent, x, z, scale, pot) {
  const g = new Group(); g.position.set(x, 0, z); g.scale.setScalar(scale); parent.add(g);
  add(g, cyl(0.19, 0.14, 0.34), mat(pot, 0.6), 0, 0.17, 0);
  add(g, cyl(0.17, 0.17, 0.02), mat('#2a1a14', 0.9), 0, 0.335, 0);
  const sh = new Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(0.14, 0.14, 0.13, 0.42, 0, 0.62); sh.bezierCurveTo(-0.13, 0.42, -0.14, 0.14, 0, 0);
  const geo = new ExtrudeGeometry(sh, { depth: 0.006, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 14 });
  const leaves = new Group(); g.add(leaves);
  for (let i = 0; i < 11; i++) {
    const turn = new Group(); turn.position.y = 0.32; turn.rotation.y = i * 2.4; leaves.add(turn);
    const a = new Group(), tall = 0.42 - (i / 11) * 0.24; a.rotation.x = 0.12 + (i / 11) * 0.95; turn.add(a);
    add(a, cyl(0.009, 0.011, tall, 8), mat('#1e8a55'), 0, tall / 2, 0);
    add(a, geo, mat(i % 3 ? '#2fb573' : '#1e8a55', 0.55), 0, tall, 0).rotation.x = 0.18;
  }
  bake(leaves);
  return leaves;
}

// The big word on the wall, changing colour as it crosses each zone
function wallWord(scene, width) {
  const full = GAP * 3, H = 3.05, px = 400, size = 2.9 * px;
  [LIME, VIOLET, NAVY].forEach((color, i) => {
    const cv = document.createElement('canvas'); cv.width = GAP * px; cv.height = H * px;
    const c = cv.getContext('2d');
    c.font = `900 ${size}px Figtree, Arial, sans-serif`; c.letterSpacing = `${-0.03 * size}px`;
    const k = (width * px) / c.measureText('creative').width;
    c.setTransform(k, 0, 0, 1.08, -i * GAP * px + ((full - width) / 2) * px, 0);
    c.fillStyle = color; c.fillText('creative', 0, (H - 0.42) * px);
    const t = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
    const geo = new PlaneGeometry(GAP, H);
    for (let l = 0; l < 5; l++) {
      const face = l === 4;
      const p = new Mesh(geo, face ? new MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.6 }) : new MeshBasicMaterial({ map: t, alphaTest: 0.5, color: '#8c8c9a' }));
      p.position.set((i - 1) * GAP, 1.98 + H / 2, WALL + 0.03 + l * 0.024); p.castShadow = face; p.receiveShadow = face; scene.add(p);
    }
  });
}

export function createStudio(canvas, { small = false, tex, surf }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new Scene(); scene.background = new Color(NAVY);
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.42;
  const env = pm.fromEquirectangular(tex['sky-env']).texture; pm.dispose(); // what the street reflects
  const camera = new PerspectiveCamera(34, 1, 0.1, 400);

  const fill = new HemisphereLight('#ffffff', '#6b6b6b', 0.85); scene.add(fill);
  const sun = new DirectionalLight('#fff4e0', 2.5); sun.position.set(-18, 29, 37); sun.target.position.set(0, 0.6, 10); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 19, bottom: -15, near: 5, far: 90 });
  scene.add(sun, sun.target);

  // ---- room: one colour per desk ----
  add(scene, new PlaneGeometry(HALF * 2, 40), surf('oak', { tile: 2.6, color: '#d6c3ad', rough: 0.5, relief: 0.5 }), 0, 0, 12, false).rotation.x = -Math.PI / 2;
  const wall = (x0, x1, color) => add(scene, new PlaneGeometry(x1 - x0, TALL), surf('plaster', { tile: 3, color, rough: 0.85 }), (x0 + x1) / 2, TALL / 2, WALL, false);
  wall(-HALF, -GAP / 2, VIOLET); wall(-GAP / 2, GAP / 2, NAVY2); wall(GAP / 2, HALF, LIME);
  // side walls and ceiling close the room, so it reads as a real interior from the doorway
  [[-1, VIOLET], [1, LIME]].forEach(([x, c]) => { add(scene, new PlaneGeometry(FRONT - WALL, TALL), surf('plaster', { tile: 3, color: c, rough: 0.85 }), x * HALF, TALL / 2, (FRONT + WALL) / 2, false).rotation.y = -x * Math.PI / 2; });
  add(scene, new PlaneGeometry(HALF * 2, FRONT - WALL), surf('concrete', { tile: 4, color: '#4a4d63' }), 0, TALL, (FRONT + WALL) / 2, false).rotation.x = Math.PI / 2;
  add(scene, box(HALF * 2, 0.14, 0.05, 0.01), mat(NAVY, 0.5), 0, 0.07, WALL + 0.02, false);
  wallWord(scene, 11.9);
  // steel beams and light strips overhead
  for (let i = 0; i < 4; i++) add(scene, box(HALF * 2, 0.5, 0.22, 0.02), mat('#1b1d21', 0.5, 0.5), 0, TALL - 0.28, 1.2 + i * 4.8, false);
  for (const x of [-GAP, 0, GAP]) { add(scene, box(0.16, 0.1, 13, 0.02), mat('#1b1d21', 0.5, 0.5), x, TALL - 1.1, 7, false); add(scene, box(0.11, 0.02, 12.8, 0.005), new MeshBasicMaterial({ color: '#fff4de', toneMapped: false }), x, TALL - 1.16, 7, false); }

  const rug = (x, geo, color, rot = 0) => add(scene, geo, surf('plaster', { tile: 0.45, color, rough: 1, relief: 2.5 }), x, 0.012, 0.75, false).rotation.set(-Math.PI / 2, 0, rot);
  rug(-GAP, new CircleGeometry(1.75, 64), LIME);
  rug(0, new RingGeometry(1.15, 1.75, 64), VIOLET); rug(0, new CircleGeometry(1.15, 48), '#232872');
  rug(GAP, new CircleGeometry(1.75, 64, 0, Math.PI), CORAL, Math.PI); rug(GAP, new CircleGeometry(1.75, 64, 0, Math.PI), WHITE);

  const q = small ? 0.8 : 1.25, stations = [];
  const station = (i, top, leg, chairColor, look) => {
    const g = new Group(); g.position.set((i - 1) * GAP, 0, -0.1); g.scale.setScalar(S); scene.add(g);
    g.add(desk(i === 1 ? mat(top, 0.5) : surf('oak', { tile: 1.5, color: '#e8cdb0', rough: 0.5, relief: 0.4 }), leg));
    const seat = new Group(), who = person(look); seat.position.z = 0.62; seat.add(chair(chairColor), who); g.add(seat);
    const s = { g, seat, who }; stations.push(s);
    return s;
  };

  // ---- 1. designer ----
  {
    const s = station(0, WHITE, NAVY, CORAL, { skin: '#c98a62', top: LIME, hair: '#2a1410', trousers: NAVY, style: 'bun' }), g = s.g;
    s.screen = monitor(g, 'design', WHITE, q);
    // drawing tablet and pen
    add(g, box(0.42, 0.018, 0.27, 0.009), mat('#22264f', 0.35), 0.05, 0.772, 0.16).rotation.y = -0.08;
    add(g, box(0.33, 0.004, 0.2, 0.002), mat('#3a40a0', 0.3), 0.05, 0.783, 0.16).rotation.y = -0.08;
    add(g, cyl(0.006, 0.004, 0.2, 10), mat(LIME), 0.17, 0.87, 0.16).rotation.set(0.3, 0, -0.5);
    // swatch fan
    [VIOLET, LIME, CORAL, BUTTER, SOFT, '#3fd0d4'].forEach((c, i) => {
      const a = -0.55 + i * 0.22;
      add(g, box(0.07, 0.004, 0.25, 0.002), mat(c), -0.62 + Math.sin(a) * 0.1, 0.766 + i * 0.004, 0.16 - Math.cos(a) * 0.1).rotation.y = -a;
    });
    // pencil cup
    add(g, cyl(0.045, 0.04, 0.11), mat(VIOLET, 0.5), 0.66, 0.82, -0.12);
    [CORAL, LIME, NAVY, BUTTER].forEach((c, i) => add(g, cyl(0.007, 0.007, 0.2, 8), mat(c), 0.645 + i * 0.011, 0.9, -0.13 + (i % 2) * 0.025).rotation.set((i % 2 ? 1 : -1) * 0.14, 0, (i - 1.5) * -0.14));
    mug(g, 0.8, 0.12, CORAL);
    // lamp
    add(g, cyl(0.09, 0.1, 0.025), mat(LIME, 0.4), -0.86, 0.775, -0.2);
    add(g, tube([[-0.86, 0.78, -0.2], [-0.96, 1.1, -0.22], [-0.86, 1.4, -0.16], [-0.74, 1.42, -0.1]], 0.012), mat(LIME, 0.4));
    add(g, new CylinderGeometry(0.04, 0.12, 0.13, 28, 1, true), new MeshStandardMaterial({ color: LIME, roughness: 0.4, side: DoubleSide }), -0.72, 1.37, -0.08).rotation.z = 0.25;
    add(g, new SphereGeometry(0.04, 16, 12), new MeshBasicMaterial({ color: '#fff6d0' }), -0.71, 1.34, -0.08, false);
    // pinned sketches
    [[-1.42, 1.28, WHITE, 0.05], [-1.12, 1.42, BUTTER, -0.04], [-1.18, 1.06, LIME, 0.03], [-1.5, 0.92, CORAL, -0.06], [1.12, 1.3, WHITE, -0.05], [1.4, 1.12, '#3fd0d4', 0.06]].forEach(([x, y, c, r], i) => {
      const p = add(g, box(0.25, 0.3, 0.006, 0.003), mat(c, 0.8), x, y, -0.945), ink = mat(c === WHITE ? VIOLET : NAVY); p.rotation.z = r;
      add(p, [new CircleGeometry(0.06, 28), new RingGeometry(0.035, 0.065, 28), new CircleGeometry(0.075, 28, 0, Math.PI)][i % 3], ink, 0, 0.03, 0.006, false);
      add(p, box(0.15, 0.014, 0.004, 0.002), ink, 0, -0.09, 0.005, false);
    });
  }

  // ---- 2. developer ----
  {
    const s = station(1, '#2b2f78', LIME, VIOLET, { skin: '#f0c19c', top: WHITE, hair: '#5b2d16', trousers: '#3a40a0', style: 'phones' }), g = s.g;
    s.screen = monitor(g, 'code', INK, q);
    keyboard(g, 0, 0.17, INK, '#eeecff', LIME);
    add(g, box(0.065, 0.03, 0.1, 0.015), mat(WHITE, 0.4), 0.34, 0.778, 0.17);
    // second screen, turned on its side
    const v = new Group(); v.position.set(0.74, 0, -0.16); v.rotation.y = -0.42; g.add(v);
    add(v, box(0.38, 0.62, 0.035, 0.016), mat(INK, 0.4), 0, 1.13, 0);
    add(v, box(0.05, 0.2, 0.03, 0.01), mat(INK), 0, 0.84, -0.02);
    add(v, box(0.2, 0.016, 0.16, 0.008), mat(INK), 0, 0.77, -0.01);
    const lc = document.createElement('canvas'); lc.width = 360; lc.height = 590;
    const c = lc.getContext('2d'); c.fillStyle = NAVY; c.fillRect(0, 0, 360, 590);
    [0, 1, 2, 2, 1, 2, 3, 3, 2, 1, 0, 0, 1, 2, 2, 3, 2, 1, 0].forEach((indent, i) => {
      let x = 24 + indent * 22;
      [60, 90, 46].slice(0, 1 + ((i * 7) % 3)).forEach((w, j) => { c.fillStyle = [SOFT, LIME, '#ff8f7d', '#e8e6ff'][(i + j * 2) % 4]; c.beginPath(); c.roundRect(x, 24 + i * 29, w, 11, 5); c.fill(); x += w + 12; });
    });
    const lt = new CanvasTexture(lc); lt.colorSpace = SRGBColorSpace;
    const ls = new Mesh(new PlaneGeometry(0.35, 0.585), new MeshBasicMaterial({ map: lt, toneMapped: false })); ls.position.set(0, 1.13, 0.019); v.add(ls);
    // computer tower under the desk
    add(g, box(0.22, 0.5, 0.46, 0.03), mat(INK, 0.35), 0.66, 0.26, -0.02);
    [LIME, SOFT, LIME].forEach((col, i) => add(g, new TorusGeometry(0.052, 0.009, 10, 32), new MeshBasicMaterial({ color: col }), 0.66, 0.13 + i * 0.135, 0.215, false));
    mug(g, -0.66, 0.1, LIME);
    // rubber duck, for debugging
    const duck = new Group(), y = mat('#ffcf33', 0.35); duck.position.set(-0.46, 0.765, -0.02); duck.rotation.y = 0.5; g.add(duck);
    add(duck, new SphereGeometry(0.052, 22, 16), y, 0, 0.042, 0).scale.set(0.9, 0.8, 1.2);
    add(duck, new SphereGeometry(0.036, 20, 16), y, 0, 0.102, 0.03);
    add(duck, new SphereGeometry(0.015, 12, 10), mat(CORAL), 0, 0.097, 0.068).scale.set(1.2, 0.5, 1);
    for (const x of [-1, 1]) add(duck, new SphereGeometry(0.0055, 8, 8), mat(NAVY), x * 0.016, 0.112, 0.06, false);
    // books
    [LIME, CORAL, WHITE].forEach((col, i) => { add(g, box(0.3 - i * 0.03, 0.03, 0.2, 0.005), mat(col), -0.72, 0.778 + i * 0.031, -0.24).rotation.y = i * 0.12; });
    const glow = new PointLight('#7b6bff', 3, 3.5); glow.position.set(0, 1.3, 0.25); g.add(glow);
  }

  // ---- 3. social ----
  {
    const s = station(2, WHITE, CORAL, NAVY, { skin: '#8a5638', top: VIOLET, hair: '#140b14', trousers: '#e9e6ff', style: 'long' }), g = s.g;
    s.screen = monitor(g, 'social', NAVY, q);
    keyboard(g, -0.02, 0.17, WHITE, '#e6e2ff', CORAL); mug(g, -0.74, 0.14, VIOLET);
    // camera on the desk
    add(g, box(0.17, 0.11, 0.08, 0.018), mat(NAVY, 0.45), -0.7, 0.82, -0.16);
    add(g, cyl(0.04, 0.042, 0.08), mat('#22264f', 0.3), -0.7, 0.82, -0.09).rotation.x = Math.PI / 2;
    add(g, box(0.05, 0.025, 0.04, 0.008), mat(CORAL), -0.66, 0.885, -0.16);
    // ring light and phone
    const r = new Group(); r.position.set(1.32, 0, 0.2); g.add(r);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; add(r, tube([[0, 0.45, 0], [Math.cos(a) * 0.3, 0.01, Math.sin(a) * 0.3]], 0.012, 4), mat(NAVY, 0.4)); }
    add(r, cyl(0.014, 0.014, 0.75, 12), mat(NAVY, 0.4), 0, 0.72, 0);
    add(r, new TorusGeometry(0.33, 0.034, 18, 64), mat(NAVY, 0.4), 0, 1.32, -0.02);
    add(r, new TorusGeometry(0.33, 0.026, 18, 64), new MeshBasicMaterial({ color: '#fffaf0', toneMapped: false }), 0, 1.32, 0.004, false);
    add(r, box(0.212, 0.425, 0.022, 0.011), mat('#05061a', 0.3), 0, 1.32, 0.02);
    s.phone = screenMesh(r, 'phone', 0.196, 0.4, 0, 1.32, 0.0325, small ? 1 : 1.4);
    // hearts leaving the phone
    const hs = new Shape(); hs.moveTo(0, -0.06); hs.bezierCurveTo(-0.13, 0.03, -0.07, 0.12, 0, 0.055); hs.bezierCurveTo(0.07, 0.12, 0.13, 0.03, 0, -0.06);
    const hg = new ExtrudeGeometry(hs, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 4, curveSegments: 16 });
    s.hearts = Array.from({ length: 7 }, (_, i) => { const h = add(r, hg, mat([CORAL, VIOLET, WHITE][i % 3], 0.35)); h.visible = false; return h; });
  }
  const leaves = [
    plant(scene, -GAP * 1.5 - 0.55, 0.1, 1.9, CORAL), plant(scene, -GAP / 2, -0.55, 1.45, LIME),
    plant(scene, GAP / 2, -0.55, 1.3, WHITE), plant(scene, GAP * 1.5 + 0.85, -0.2, 2.1, VIOLET),
  ];
  stations.forEach((s) => { bake(s.seat, [s.who.userData.head, ...s.who.userData.arms]); bake(s.g, [s.seat, ...(s.hearts || [])]); });
  const outside = buildExterior(scene, { add, box, cyl, tube, bake, tex, surf, env, small });
  const day = new Color('#fff4e0'), dusk = new Color('#ffc48a'), roomSky = new Color('#ffffff'), duskSky = new Color('#8fa8dc'), roomFloor = new Color('#6b6b6b'), street = new Color('#5a4c40');
  bake(scene, [...stations.map((s) => s.g), ...leaves, outside.group]);

  // ---- driven by scroll ----
  // door: how far the entrance is open, inside: 1 once the camera is through it
  // p*: camera position, t*: camera target, sx/sy: shift of the picture, r*: how far each chair has rolled aside
  const state = { px: 0, py: 0, pz: 10, tx: 0, ty: 1, tz: 0, fov: 34, sx: 0, sy: 0, design: 0, code: 0, social: 0, phone: 0, r0: 0, r1: 0, r2: 0, back: 0, door: 0, inside: 0 };
  const size = { w: 1, h: 1 }, ptr = { x: 0, y: 0 }, look = new Vector3(), side = [1, 1, -1];
  let shadowKey = '', detail = 1;

  function resize(w, h) {
    size.w = w; size.h = h; camera.aspect = w / h; shadowKey = '';
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.75 : 2) * detail); renderer.setSize(w, h, false);
  }
  function render(t = 0) {
    const s = state, calm = (1 - Math.max(s.r0, s.r1, s.r2) * 0.8) * (1 + Math.max(0, s.pz - FRONT) * 0.12);
    outside.group.visible = s.inside < 0.5; if (outside.group.visible) outside.update(t, s.door);
    // low warm sun and blue sky in the street, easing to the studio's own light at the doorway
    const k = Math.min(1, Math.max(0, s.pz - FRONT) / 8.5) * (outside.group.visible ? 1 : 0);
    sun.color.lerpColors(day, dusk, k); sun.intensity = 2.5 + k * 0.5; renderer.toneMappingExposure = 1 + k * 0.6; fill.color.lerpColors(roomSky, duskSky, k); fill.groundColor.lerpColors(roomFloor, street, k); fill.intensity = 0.85;
    camera.fov = s.fov;
    camera.position.set(s.px + ptr.x * 0.22 * calm, s.py - ptr.y * 0.1 * calm, s.pz + s.back); camera.lookAt(look.set(s.tx, s.ty, s.tz));
    camera.setViewOffset(size.w, size.h, -s.sx * size.w, s.sy * size.h, size.w, size.h);
    stations[0].screen.draw(s.design); stations[1].screen.draw(s.code); stations[2].screen.draw(s.social); stations[2].phone.draw(s.phone);
    stations.forEach((st, i) => {
      const r = s[`r${i}`], { head, arms } = st.who.userData;
      st.seat.position.set(side[i] * r * 1.22, 0, 0.62 + r * 0.3); st.seat.rotation.y = side[i] * r * 0.5;
      head.rotation.set(Math.sin(t * 0.9 + i * 2) * 0.035, Math.sin(t * 0.5 + i * 1.7) * 0.09, 0);
      arms.forEach((a, j) => { a.position.y = (1 - r) * Math.max(0, Math.sin(t * (i === 1 ? 11 : 4) + j * 2.4 + i)) * 0.007; });
    });
    stations[2].hearts.forEach((h, i) => {
      const v = s.phone * 2.4 - i * 0.24, a = v % 1; h.visible = v > 0 && s.phone < 0.999;
      if (!h.visible) return;
      h.position.set(0.2 + Math.sin(a * 5 + i) * 0.1 + (i % 2) * 0.1, 1.2 + a * 0.75, 0.1 + a * 0.12);
      h.scale.setScalar(Math.sin(a * Math.PI) * 0.75 + 0.001); h.rotation.set(0, Math.sin(a * 7 + i) * 0.7, Math.sin(a * 6 + i) * 0.3);
    });
    leaves.forEach((l, i) => { l.rotation.z = Math.sin(t * 0.8 + i * 0.7) * 0.015; });
    // shadows are only redrawn when something that casts one has moved
    const key = [s.r0, s.r1, s.r2].map((v) => v.toFixed(3)) + s.phone.toFixed(2) + s.door.toFixed(2) + (s.inside < 0.5);
    if (key !== shadowKey) { shadowKey = key; renderer.shadowMap.needsUpdate = true; }
    renderer.render(scene, camera);
  }
  // Lower the resolution one step for slow graphics; false once at the floor
  function ease() {
    const px = Math.min(devicePixelRatio || 1, small ? 1.75 : 2) * detail;
    if (px <= 0.75) return false;
    detail *= Math.max(0.8, 0.75 / px); resize(size.w, size.h);
    return true;
  }
  // Get everything onto the graphics card in small steps, so the opening animation never freezes
  async function prepare() {
    const pause = () => new Promise((done) => setTimeout(done, 0));
    await renderer.compileAsync(scene, camera);
    for (const t of Object.values(tex)) { if (t !== tex['sky-env']) { renderer.initTexture(t); await pause(); } }
  }
  // Camera pose that fits a screen into the free part of the stage (fw, fh: shares of width and height)
  function frame(obj, fw, fh, fov = 34) {
    obj.mesh.updateWorldMatrix(true, false);
    const c = new Vector3().setFromMatrixPosition(obj.mesh.matrixWorld), t = Math.tan((fov * Math.PI) / 360);
    const d = Math.max(obj.h / (2 * t * fh), obj.w / (2 * t * (size.w / size.h) * fw));
    return { px: c.x, py: c.y, pz: c.z + d, tx: c.x, ty: c.y, tz: c.z, fov };
  }
  return { state, resize, render, prepare, ease, frame, ptr, stations };
}
