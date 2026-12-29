// The studio from the street: a white building with big windows, a roof sign and lime sliding doors.
// The room in scene.js sits inside it, so what shows through the windows is the real studio.
import {
  Group, Mesh, Shape, Path, ExtrudeGeometry, ShapeGeometry, PlaneGeometry, CircleGeometry, SphereGeometry, TorusGeometry, RingGeometry,
  MeshBasicMaterial, MeshStandardMaterial, CanvasTexture, SRGBColorSpace, DoubleSide,
} from 'three';

export const FRONT = 19;   // z of the front wall
export const HALF = 14;    // half the building's width
export const TALL = 9;     // height of the room
const DOOR = { w: 3.6, h: 4.5 };
const NAVY = '#0b0b0b', LIME = '#cdff1a', VIOLET = '#1e1e1e', CORAL = '#ff6246', WHITE = '#ffffff', WALL = '#f3efff', BUTTER = '#ffc95c';

// the logo's eyes: [disc, ring, pupil] for each eye, then the cut between them
const EYES = [
  'M63.9161 127.221C46.6679 127.619 30.1008 120.622 18.325 108.061C-6.10834 83.2562 -6.10834 43.5445 18.325 18.7396C30.2189 6.41669 46.7466 -0.381006 63.9161 0.0165064C80.6014 -0.0630746 96.5701 6.69502 108.07 18.7396C132.862 43.0278 133.137 82.6995 108.787 107.385C96.7315 120.304 80.6801 127.261 63.9161 127.221Z',
  'M213.916 151.221C196.668 151.619 180.101 144.622 168.325 132.061C143.892 107.256 143.892 67.5445 168.325 42.7396C180.219 30.4167 196.747 23.619 213.916 24.0165C230.601 23.9369 246.57 30.695 258.07 42.7396C282.862 67.0278 283.137 106.7 258.787 131.385C246.732 144.304 230.68 151.261 213.916 151.221Z',
];
const RINGS = [[64.8, 73.9, 54.5], [218.2, 98.9, 54.5]], PUPILS = [[54, 92.8, 31.6], [214.1, 118.3, 31.6]];
const CUT = 'M121.256 68.3876C121.256 68.3876 146.766 55.826 165.369 78.365L169.601 74.907C169.601 74.907 154.311 50.6186 120.737 63.0212Z';

const tex = (canvas) => { const t = new CanvasTexture(canvas); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; };
function canvasOf(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

// Lettering with some thickness: a few stacked copies, lit on the front
function letters(parent, text, width, color, side, x, y, z, layers = 6, step = 0.05) {
  const px = 1500 / width, [cv, c] = canvasOf(1500, 600), size = 400;
  c.font = `900 ${size}px Figtree, Arial, sans-serif`; c.letterSpacing = `${-0.03 * size}px`;
  const k = 1480 / c.measureText(text).width, tall = Math.ceil(size * k * 1.02);
  cv.height = tall; c.font = `900 ${size * k}px Figtree, Arial, sans-serif`; c.letterSpacing = `${-0.03 * size * k}px`;
  c.fillStyle = '#fff'; c.fillText(text, 8, size * k * 0.79);
  const t = tex(cv), geo = new PlaneGeometry(width, tall / px);
  for (let i = 0; i < layers; i++) {
    const front = i === layers - 1;
    const m = new Mesh(geo, new MeshBasicMaterial({ map: t, color: front ? color : side, alphaTest: front ? 0.02 : 0.5, transparent: front, toneMapped: false, side: DoubleSide }));
    m.position.set(x, y + tall / px * 0.29, z + i * step); parent.add(m); // y is the baseline
  }
}

export function buildExterior(scene, { add, mat, box, cyl, tube, plant, bake }) {
  const out = new Group(); scene.add(out);

  // ---- sky, sun, hills, ground ----
  const [sc, s] = canvasOf(16, 512), g = s.createLinearGradient(0, 0, 0, 512);
  [[0, '#3a1fd6'], [0.42, '#5b3fff'], [0.72, '#9a7bff'], [0.9, '#ffb3a1'], [1, '#ffd2b0']].forEach(([a, c]) => g.addColorStop(a, c));
  s.fillStyle = g; s.fillRect(0, 0, 16, 512);
  const sky = new Mesh(new PlaneGeometry(420, 110), new MeshBasicMaterial({ map: tex(sc), toneMapped: false })); sky.position.set(0, 43, -70); out.add(sky);
  const flat = (geo, color, x, y, z) => { const m = new Mesh(geo, new MeshBasicMaterial({ color, toneMapped: false })); m.position.set(x, y, z); out.add(m); return m; };
  flat(new CircleGeometry(13, 72), '#ff7a5c', 47, 17, -66);
  [[-58, -13, 34, '#6a48e8'], [-18, -19, 34, '#5a39d8'], [34, -17, 36, '#6040dc'], [80, -14, 36, '#6a48e8']].forEach(([x, y, r, c], i) => flat(new CircleGeometry(r, 64), c, x, y, -60 + i * 0.5));
  const cloud = new MeshBasicMaterial({ color: '#c9b9ff', toneMapped: false }), clouds = [];
  [[-50, 27, 1.5], [62, 34, 1.5], [-70, 17, 1.1]].forEach(([x, y, k]) => {
    const c = new Group(); c.position.set(x, y, -55); c.scale.setScalar(k); out.add(c); clouds.push(c);
    [[-3, 0, 1.6], [-0.6, 0.8, 2.3], [2.2, 0.2, 1.8], [4.2, -0.2, 1.2]].forEach(([a, b, r]) => { const m = new Mesh(new CircleGeometry(r, 32), cloud); m.position.set(a, b, 0); c.add(m); });
  });
  const land = new Shape([[-160, -120], [160, -120], [160, 80], [-160, 80]].map(([x, y]) => ({ x, y })));
  const hole = new Path([[-HALF, -FRONT - 0.3], [-HALF, 1.4], [HALF, 1.4], [HALF, -FRONT - 0.3]].map(([x, y]) => ({ x, y }))); land.holes.push(hole);
  add(out, new ShapeGeometry(land), mat('#2a1f7a', 0.95), 0, 0.02, 0, false).rotation.x = -Math.PI / 2;
  // path to the door, and a kerb-side lawn either side
  add(out, new PlaneGeometry(5.4, 70), mat('#b9a8ff', 0.95), 0, 0.03, FRONT + 35.3, false).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 16; i++) add(out, new PlaneGeometry(5.4, 0.1), mat('#8c8c8c', 0.95), 0, 0.04, FRONT + 2.4 + i * 2.4, false).rotation.x = -Math.PI / 2;
  for (const x of [-1, 1]) add(out, new PlaneGeometry(12, 5.5), mat('#2f9e68', 0.95), x * 9.6, 0.035, FRONT + 4.2, false).rotation.x = -Math.PI / 2;

  // ---- the front wall, with holes for the door and windows ----
  const wins = [[-12.4, -8.3], [-7.4, -3.3], [3.3, 7.4], [8.3, 12.4]], y0 = 1.1, y1 = 5.5;
  const face = new Shape([[-HALF - 0.3, 0], [HALF + 0.3, 0], [HALF + 0.3, TALL + 0.6], [-HALF - 0.3, TALL + 0.6]].map(([x, y]) => ({ x, y })));
  const rect = (l, r, b, t) => { const p = new Path(); p.moveTo(l, b); p.lineTo(l, t); p.lineTo(r, t); p.lineTo(r, b); p.closePath(); face.holes.push(p); };
  rect(-DOOR.w / 2, DOOR.w / 2, 0, DOOR.h); wins.forEach(([l, r]) => rect(l, r, y0, y1));
  add(out, new ExtrudeGeometry(face, { depth: 0.35, bevelEnabled: false }), mat(WALL, 0.8), 0, 0, FRONT, false);
  for (const x of [-1, 1]) add(out, box(HALF - DOOR.w / 2 + 0.3, 0.7, 0.14, 0.02), mat(VIOLET, 0.6), x * (HALF + 0.3 + DOOR.w / 2) / 2, 0.35, FRONT + 0.4, false);
  add(out, box(HALF * 2 + 1.2, 0.42, 0.9, 0.05), mat(NAVY, 0.5), 0, TALL + 0.75, FRONT + 0.2);
  for (const x of [-1, 1]) add(out, new PlaneGeometry(22, TALL + 0.6), mat(WALL, 0.8), x * (HALF + 0.29), (TALL + 0.6) / 2, FRONT - 10.8, false).rotation.y = x * Math.PI / 2;

  const glass = new MeshStandardMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.16, roughness: 0.1, metalness: 0.2 });
  wins.forEach(([l, r], i) => {
    const w = r - l, cx = (l + r) / 2, cy = (y0 + y1) / 2, h = y1 - y0, fr = mat(NAVY, 0.45), z = FRONT + 0.3;
    add(out, box(w + 0.3, 0.16, 0.34), fr, cx, y1, z); add(out, box(w + 0.5, 0.2, 0.6), mat(i % 2 ? CORAL : LIME, 0.5), cx, y0 - 0.04, z + 0.12);
    for (const k of [0, 1 / 3, 2 / 3, 1]) add(out, box(k % 1 ? 0.08 : 0.16, h, 0.26), fr, l + w * k, cy, z);
    add(out, box(w, 0.08, 0.2), fr, cx, y0 + h * 0.68, z);
    const pane = new Mesh(new PlaneGeometry(w, h), glass); pane.position.set(cx, cy, FRONT + 0.2); pane.renderOrder = 2; out.add(pane);
  });

  // ---- entrance ----
  const fr = mat(NAVY, 0.45);
  for (const x of [-1, 1]) add(out, box(0.26, DOOR.h + 0.2, 0.6), fr, x * (DOOR.w / 2 + 0.1), DOOR.h / 2, FRONT + 0.3);
  add(out, box(DOOR.w + 0.46, 0.28, 0.6), fr, 0, DOOR.h + 0.1, FRONT + 0.3);
  add(out, box(DOOR.w + 2, 0.24, 2.1, 0.08), mat(VIOLET, 0.5), 0, DOOR.h + 0.5, FRONT + 1.35);              // canopy
  add(out, box(DOOR.w + 2.04, 0.08, 2.14, 0.03), mat(LIME, 0.5), 0, DOOR.h + 0.36, FRONT + 1.35);
  for (const x of [-1, 1]) add(out, tube([[x * 2.5, DOOR.h + 0.6, FRONT + 2.2], [x * 2.5, DOOR.h + 1.9, FRONT + 0.3]], 0.035, 4), fr);
  add(out, box(DOOR.w + 1.2, 0.16, 1.5, 0.03), mat(WHITE, 0.7), 0, 0.08, FRONT + 1, false);                   // step
  add(out, box(2.6, 0.03, 0.9, 0.01), mat(CORAL, 0.95), 0, 0.18, FRONT + 1.1, false);                         // mat
  const doors = [-1, 1].map((x) => {
    const d = new Group(), w = DOOR.w / 2; d.position.set(x * w / 2, 0, FRONT + 0.1); out.add(d);
    add(d, box(w, DOOR.h, 0.12, 0.02), mat(LIME, 0.5), 0, DOOR.h / 2, 0);
    add(d, new RingGeometry(0.5, 0.62, 48), mat(NAVY, 0.45), 0, DOOR.h * 0.68, 0.07, false);
    add(d, new CircleGeometry(0.5, 48), mat('#2b2f9a', 0.25), 0, DOOR.h * 0.68, 0.065, false);
    add(d, box(0.09, 1.2, 0.12, 0.04), mat(NAVY, 0.35), -x * 0.62, DOOR.h * 0.36, 0.13);
    bake(d);
    return d;
  });

  // ---- signs ----
  letters(out, 'D.A.D.Y', 5.2, VIOLET, '#2b1690', 0, 6.35, FRONT + 0.4, 5, 0.04);
  const roof = TALL + 1.5;
  letters(out, 'Creative', 17.4, WHITE, '#b7a8ff', -2.9, roof, FRONT + 0.1, 7, 0.07);
  for (let i = 0; i < 8; i++) { const x = -10.6 + i * 2.2; add(out, cyl(0.05, 0.05, 1.5, 8), fr, x, TALL + 1.2, FRONT); add(out, tube([[x, TALL + 1.6, FRONT], [x, TALL + 0.9, FRONT - 1.2]], 0.04, 3), fr); }
  add(out, box(17.6, 0.12, 0.2), fr, -2.9, TALL + 1.5, FRONT - 0.02);
  // the logo's eyes keep a lookout from the end of the roof
  const [ec, e] = canvasOf(1120, 628); e.scale(4, 4); e.translate(1, 2); e.fillStyle = '#fff';
  EYES.forEach((d) => e.fill(new Path2D(d)));
  e.globalCompositeOperation = 'destination-out'; e.lineWidth = 6.15;
  RINGS.forEach(([x, y, r]) => { e.beginPath(); e.arc(x, y, r, 0, 7); e.stroke(); }); PUPILS.forEach(([x, y, r]) => { e.beginPath(); e.arc(x, y, r, 0, 7); e.fill(); }); e.fill(new Path2D(CUT));
  const eyes = new Group(), et = tex(ec); eyes.position.set(9.6, roof + 1.55, FRONT + 0.2); out.add(eyes);
  const eg = new PlaneGeometry(5.6, 3.14);
  for (let i = 0; i < 5; i++) { const m = new Mesh(eg, new MeshBasicMaterial({ map: et, alphaTest: i === 4 ? 0.02 : 0.5, transparent: i === 4, color: i === 4 ? LIME : '#86ac00', toneMapped: false })); m.position.z = i * 0.07; eyes.add(m); }
  for (const x of [8.3, 11.1]) add(out, cyl(0.06, 0.06, 1.2, 8), fr, x, TALL + 1.3, FRONT + 0.05);

  // ---- street life ----
  const tree = (x, z, k, a, b) => {
    const t = new Group(); t.position.set(x, 0, z); t.scale.setScalar(k); out.add(t);
    add(t, cyl(0.16, 0.24, 2.6, 12), mat('#5b3626', 0.9), 0, 1.3, 0);
    [[0, 3.9, 0, 1.6], [-0.95, 3.2, 0.3, 1.1], [1, 3.3, 0.2, 1.15], [0.2, 4.9, 0.1, 1.05]].forEach(([u, v, w, r], i) => add(t, new SphereGeometry(r, 28, 20), mat(i % 2 ? b : a, 0.85), u, v, w));
  };
  tree(-17.6, FRONT + 1, 1.35, '#2fb573', '#46cd86'); tree(17.8, FRONT + 0.6, 1.5, '#2fb573', '#1e8a55'); tree(-22.5, FRONT - 4, 1.7, '#1e8a55', '#2fb573'); tree(23.5, FRONT - 5, 1.6, '#1e8a55', '#2fb573');
  for (const [x, r, c] of [[-13, 0.75, 0], [-11.9, 0.55, 1], [-5.4, 0.6, 1], [-4.5, 0.45, 0], [4.6, 0.5, 0], [5.6, 0.68, 1], [12, 0.6, 0], [13.1, 0.8, 1]]) add(out, new SphereGeometry(r, 24, 16), mat(c ? '#46cd86' : '#2fb573', 0.85), x, r * 0.6, FRONT + 1.4);
  const sway = [plant(out, -3.1, FRONT + 1.5, 2.2, CORAL), plant(out, 3.1, FRONT + 1.5, 2.2, VIOLET)];
  // lamp posts
  for (const x of [-1, 1]) { add(out, cyl(0.06, 0.09, 4.4, 12), fr, x * 4.2, 2.2, FRONT + 8); add(out, new SphereGeometry(0.34, 24, 18), new MeshBasicMaterial({ color: '#fff3c4', toneMapped: false }), x * 4.2, 4.6, FRONT + 8, false); }
  // bench
  for (const y of [0.62, 1.05]) add(out, box(2.6, 0.1, y < 1 ? 0.6 : 0.09, 0.03), mat(CORAL, 0.6), -8.6, y, FRONT + (y < 1 ? 5.6 : 5.3));
  for (const x of [-9.6, -7.6]) add(out, box(0.1, 0.62, 0.5, 0.02), fr, x, 0.31, FRONT + 5.6);
  // bicycle
  const bike = new Group(); bike.position.set(8.4, 0.62, FRONT + 5.4); bike.rotation.y = 0.18; out.add(bike);
  for (const x of [-0.95, 0.95]) { add(bike, new TorusGeometry(0.56, 0.05, 10, 40), fr, x, 0, 0); add(bike, new CircleGeometry(0.07, 14), mat(BUTTER), x, 0, 0.06, false); }
  [[[-0.95, 0], [-0.3, 0.85]], [[-0.95, 0], [0.05, 0]], [[0.05, 0], [-0.3, 0.85]], [[0.05, 0], [0.72, 0.8]], [[-0.3, 0.8], [0.72, 0.8]], [[0.95, 0], [0.66, 1.1]]].forEach(([p, q]) => add(bike, tube([[...p, 0], [...q, 0]], 0.045, 3), mat(LIME, 0.4)));
  add(bike, box(0.42, 0.09, 0.2, 0.04), fr, -0.34, 0.95, 0); add(bike, tube([[0.66, 1.1, -0.3], [0.62, 1.16, 0], [0.66, 1.1, 0.3]], 0.035, 8), fr);

  bake(out, [...doors, ...sway, eyes, ...clouds]);

  // t: seconds, open: 0 to 1
  function update(t, open) {
    doors.forEach((d, i) => { d.position.x = (i ? 1 : -1) * (DOOR.w / 4 + open * (DOOR.w / 2 + 0.06)); });
    const b = t % 4.2; eyes.scale.y = b < 0.2 ? Math.max(0.06, Math.abs(b - 0.1) * 10) : 1;
    clouds.forEach((c, i) => { c.position.x += Math.sin(t * 0.1 + i) * 0.002; });
    sway.forEach((l, i) => { l.rotation.z = Math.sin(t * 0.8 + i) * 0.02; });
  }
  return { group: out, update };
}
