// The 3D "CD" glasses, drawn on a 2D canvas: a lime pixel C and D as the rims, violet sides and bridge,
// digital lenses with a scanning row and a stepped glint. Used by section 2 and by the header and footer logos.
export type P = [number, number];
type V = [number, number, number];
// Pixel glasses: a C and a D drawn on one grid, 30 cells wide and 11 tall, with slim rims 1.5 cells thick.
// Rings run clockwise around the material, so the D's counter is listed the other way round.
const cell = 0.132;
const grid = (pts: P[], dx = 0): P[] => pts.map(([x, y]) => [(x + dx - 15) * cell, (y - 5.5) * cell]);
const dx = 16; // where the D starts
const tip = 11; // where the C's two lines end
const inner: P[] = [[4.5, 1.5], [4.5, 2.5], [3.5, 2.5], [3.5, 3.5], [2.5, 3.5], [2.5, 4.5], [1.5, 4.5],
  [1.5, 6.5], [2.5, 6.5], [2.5, 7.5], [3.5, 7.5], [3.5, 8.5], [4.5, 8.5], [4.5, 9.5]];
const outer: P[] = [[3, 11], [3, 10], [2, 10], [2, 9], [1, 9], [1, 8], [0, 8],
  [0, 3], [1, 3], [1, 2], [2, 2], [2, 1], [3, 1], [3, 0]];
const flip = (pts: P[]): P[] => pts.map(([x, y]) => [14 - x, y]);
const counter: P[] = [[1.5, 1.5], ...flip(inner), [1.5, 9.5]];
const rings: P[][] = [
  grid([[tip, 0], [tip, 1.5], ...inner, [tip, 9.5], [tip, 11], ...outer]),
  grid([[0, 0], ...flip(outer).reverse(), [0, 11]], dx),
  grid([...counter].reverse(), dx),
];
const lenses: P[][] = [grid([[tip, 9.5], ...[...inner].reverse(), [tip, 1.5]]), grid(counter, dx)];
// Stepped highlights: [column, row, strength], counted from each letter's left edge
const shine = [[8, 3.5, 0.95], [7, 4.5, 0.95], [6, 5.5, 0.95], [5, 6.5, 0.95], [9, 4.5, 0.35], [8, 5.5, 0.35], [7, 6.5, 0.35]];
// The same outlines for the solid glasses on the studio wall
export const outline = { rings, lenses, glints: [0, 1].flatMap((n) => shine.map(([x, y, a]) => { const [[px, py]] = grid([[(n ? x : x - 1) + 0.5, y + 0.5]], n * dx); return [px, py, a]; })), cell };
// Arms: [x0, x1, y, z], front to back
const arms = [[-1.96, -1.86], [1.86, 1.96]].map(([a, b]) => [[a, b, -0.28, -0.1], [a, b, -0.28, -1.1], [a, b, 0.02, -1.45]]);
// Nose bridge: level with the top of the lenses, with a shallow angled cut underneath.
// Each column is [x, top, ridge, bottom, ridge height]
const cuts = [[-0.54, -0.71, -0.63, -0.53, 0.1], [-0.38, -0.71, -0.655, -0.59, 0.12], [-0.016, -0.71, -0.655, -0.59, 0.12], [0.145, -0.71, -0.63, -0.53, 0.1]];
const facets = cuts.slice(1).flatMap((b, i): V[][] => {
  const a = cuts[i];
  const [front, back] = [0.06, -0.09];
  return [
    [[a[0], a[1], back], [b[0], b[1], back], [b[0], b[1], front], [a[0], a[1], front]],
    [[a[0], a[3], front], [b[0], b[3], front], [b[0], b[3], back], [a[0], a[3], back]],
    [[a[0], a[1], front], [b[0], b[1], front], [b[0], b[2], b[4]], [a[0], a[2], a[4]]],
    [[a[0], a[2], a[4]], [b[0], b[2], b[4]], [b[0], b[3], front], [a[0], a[3], front]],
  ];
}).map((q) => {
  const [u, v] = [q[1], q[3]].map((c) => c.map((d, i) => d - q[0][i]));
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...n);
  return { q, n: n.map((d) => d / l) as V };
});
const depth = 0.1;
const bevel = 0.03;
const normals = rings.map((r) => r.map((a, i): P => {
  const b = r[(i + 1) % r.length];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
}));
// The front face sits slightly inside the outline; the strip between them is the bevel
const faces = rings.map((r, n) => r.map(([x, y], i): P => {
  const u = normals[n][(i + r.length - 1) % r.length];
  const v = normals[n][i];
  const m = bevel / (1 + u[0] * v[0] + u[1] * v[1]);
  return [x - (u[0] + v[0]) * m, y - (u[1] + v[1]) * m];
}));
const sun: V = [-0.42, -0.68, 0.6];
const tint = (c: V, b: number) => `rgb(${c.map((v) => Math.round(b < 1 ? v * b : v + (255 - v) * (b - 1))).join()})`;

// cx, cy: where the middle of the glasses lands; k: pixels per unit (the glasses are about 4 units wide).
// yaw and pitch turn them; t (seconds) drives the scanning row; calm holds it still.
export function drawGlasses(ctx: CanvasRenderingContext2D, cx: number, cy: number, k: number, yaw: number, pitch: number, t: number, calm: boolean) {
    const [sy, cyw, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
    const turn = ([x, y, z]: V): V => {
      const z1 = -x * sy + z * cyw;
      return [x * cyw + z * sy, y * cp - z1 * sp, y * sp + z1 * cp];
    };
    const project = ([x, y]: P, z: number): P => {
      const v = turn([x, y, z]);
      const f = 6 / (6 - v[2]);
      return [cx + v[0] * f * k, cy + v[1] * f * k];
    };
    const lit = (n: V) => { const v = turn(n); return Math.max(0, v[0] * sun[0] + v[1] * sun[1] + v[2] * sun[2]); };
    const trace = (pts: P[]) => { pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };
    const area = (q: P[]) => q.reduce((sum, [x, y], i) => { const [u, v] = q[(i + 1) % q.length]; return sum + x * v - u * y; }, 0);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 1;
    const paint = (q: P[], fill: string) => {
      if (area(q) <= 0) return; // turned away from the viewer
      ctx.fillStyle = ctx.strokeStyle = fill;
      ctx.beginPath(); trace(q); ctx.fill(); ctx.stroke();
    };
    const edges = rings.flatMap((r, n) => r.map((a, i) => {
      const j = (i + 1) % r.length;
      return { a, b: r[j], fa: faces[n][i], fb: faces[n][j], n: normals[n][i], z: turn([(a[0] + r[j][0]) / 2, (a[1] + r[j][1]) / 2, 0])[2] };
    })).sort((p, q) => p.z - q.z);
    // Arms sit behind the letters
    for (const arm of arms) for (let i = arm.length - 1; i > 0; i--) {
      const [near, far] = [arm[i - 1], arm[i]].map(([x0, x1, y, z]) => ([[x0, y], [x1, y], [x1, y + 0.18], [x0, y + 0.18]] as P[]).map((q) => project(q, z)));
      const side = (q: P[], n: V) => paint(q, tint([67, 56, 202], 0.5 + lit(n) * 0.7));
      side([far[1], far[0], far[3], far[2]], [0, 0, -1]);
      side([far[0], far[1], near[1], near[0]], [0, -1, 0]);
      side([near[3], near[2], far[2], far[3]], [0, 1, 0]);
      side([near[1], far[1], far[2], near[2]], [1, 0, 0]);
      side([far[0], near[0], near[3], far[3]], [-1, 0, 0]);
    }
    // Violet sides, far to near, then the bright bevel, then the lime face
    for (const e of edges) paint([project(e.a, depth), project(e.a, -depth), project(e.b, -depth), project(e.b, depth)], tint([67, 56, 202], 0.55 + lit([e.n[0], e.n[1], 0]) * 0.75));
    // The bridge's cut faces, each catching the light differently
    for (const f of facets) paint(f.q.map(([x, y, z]) => project([x, y], z)), tint([99, 102, 241], 0.56 + lit(f.n) * 0.85));
    // Digital lenses: tinted glass, a pixel row that scans down, stepped highlights
    const [g0, g1] = [project([-1.3, 0], 0), project([-0.53, 0], 0)];
    const fade = ctx.createLinearGradient(g0[0], g0[1], g1[0], g1[1]); // clears towards the C's opening
    fade.addColorStop(0, 'rgba(50,22,196,.9)');
    fade.addColorStop(1, 'rgba(50,22,196,0)');
    const row = calm ? 5.5 : 1.5 + (Math.floor(t * 4) % 16);
    lenses.forEach((lens, n) => {
      const flat = (q: P[], fill: string | CanvasGradient) => { ctx.fillStyle = fill; ctx.beginPath(); trace(q.map((p) => project(p, 0))); ctx.fill(); };
      const box = (x: number, y: number, w: number, fill: string) => flat(grid([[x, y], [x + w, y], [x + w, y + 1], [x, y + 1]], n * dx), fill);
      flat(lens, n ? 'rgba(50,22,196,.9)' : fade);
      if (row < 9) {
        ctx.save();
        ctx.beginPath(); trace(lens.map((p) => project(p, 0))); ctx.clip();
        box(1.5, row, n ? 11 : 8, 'rgba(143,123,255,.38)');
        ctx.restore();
      }
      shine.forEach(([x, y, a]) => box(n ? x : x - 1, y, 1, `rgba(255,255,255,${a})`));
    });
    for (const e of edges) paint([project(e.fa, depth + bevel), project(e.a, depth), project(e.b, depth), project(e.fb, depth + bevel)], tint([205, 255, 26], 0.62 + lit([e.n[0] * 0.7, e.n[1] * 0.7, 0.7]) * 0.85));
    const from = project([-1.6, -0.8], depth), to = project([1.4, 0.8], depth);
    const sheen = ctx.createLinearGradient(from[0], from[1], to[0], to[1]);
    sheen.addColorStop(0, '#dcff63');
    sheen.addColorStop(0.45, '#cdff1a');
    sheen.addColorStop(1, '#b9ea12');
    ctx.fillStyle = sheen;
    ctx.beginPath();
    faces.forEach((r) => trace(r.map((p) => project(p, depth + bevel))));
    ctx.fill('evenodd');
}
