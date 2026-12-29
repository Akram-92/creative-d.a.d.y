// Poses Microsoft Rocketbox people (MIT licence) at their places in the office and packs them for the web.
// Run: node tools/make-team.mjs <folder with the Rocketbox downloads>
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { Vector3, Quaternion, Matrix4, Matrix3 } from 'three';
globalThis.document ??= { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, set src(v) {} }) }; globalThis.window ??= globalThis; globalThis.self ??= globalThis;
const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
const SRC = process.argv[2], V = (...a) => new Vector3(...a);

// ---- who sits (or stands) where. Centimetres; people face +z; left is +x ----
const desk = { L: [13.5, 82.5, 31], R: [-13.5, 82.5, 31] }, mouse = { L: [13.5, 82.5, 31], R: [-27, 82, 29] };
const team = [
  { name: 'designer', from: 'Business_Male_06', sit: true, lean: 7, hands: { L: [15, 82.5, 30], R: [-9, 83.5, 32] }, nod: 9, wide: 3 },
  { name: 'developer', from: 'Male_Adult_02', sit: true, lean: 5, hands: desk, nod: 6, wide: 4 },
  { name: 'social', from: 'Female_Adult_03', sit: true, lean: 5, hands: mouse, nod: 6 },
  { name: 'bench1', from: 'Female_Adult_05', sit: true, lean: 6, hands: mouse, nod: 8 },
  { name: 'bench2', from: 'Female_Adult_07', sit: true, lean: 4, hands: desk, nod: 8 },
  { name: 'planner1', from: 'Business_Male_07', lean: 22, hands: { L: [19, 93, 33], R: [-9, 92, 41] }, nod: 20, step: 6, flat: true },
  { name: 'planner2', from: 'Business_Female_02', lean: 0, hands: { L: [12, 106, 24], R: [-12, 106, 24] }, nod: 22, step: 3, hold: true },
];

const wq = (o) => o.getWorldQuaternion(new Quaternion()), wp = (o) => o.getWorldPosition(V());
function turn(bone, q) { const w = q.clone().multiply(wq(bone)); bone.quaternion.copy(wq(bone.parent).invert().multiply(w)); bone.updateMatrixWorld(true); } // rotate in world space
const aim = (bone, child, dir) => turn(bone, new Quaternion().setFromUnitVectors(wp(child).sub(wp(bone)).normalize(), dir.clone().normalize()));
function reach(upper, lower, end, target, pole) { // bend two bones so the end lands on the target
  const a = wp(upper), l1 = a.distanceTo(wp(lower)), l2 = wp(lower).distanceTo(wp(end)), to = target.clone().sub(a), d = Math.min(to.length(), (l1 + l2) * 0.995), dir = to.normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), side = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
  const mid = a.clone().addScaledVector(dir, x).addScaledVector(side, h); aim(upper, lower, mid.sub(a)); aim(lower, end, a.clone().addScaledVector(dir, d).sub(wp(lower)));
}

const meta = [], chunks = []; let offset = 0;
const put = (arr) => { let b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); if (b.length % 4) b = Buffer.concat([b, Buffer.alloc(4 - (b.length % 4))]); const at = offset; chunks.push(b); offset += b.length; return at; };

for (const who of team) {
  const buf = readFileSync(`${SRC}/${who.from}/${who.from}.fbx`), root = new FBXLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), ''); root.updateMatrixWorld(true);
  let mesh; const B = {}; root.traverse((o) => { if (o.isSkinnedMesh) mesh = o; if (o.isBone) B[o.name.replace('Bip01_', '').replace('Bip01', 'Root')] ??= o; });
  const rest = { L: wq(B.L_Foot), R: wq(B.R_Foot) }, ankle = wp(B.L_Foot).y, X = V(1, 0, 0), rad = Math.PI / 180;
  // palms: worked out from the finger roots, so the hand can be rolled to face down
  const palm = (s) => { const w = wp(B[`${s}_Hand`]), i = wp(B[`${s}_Finger1`]).sub(w), p = wp(B[`${s}_Finger4`]).sub(w); return i.cross(p).normalize().multiplyScalar(s === 'L' ? 1 : -1); };
  const start = { L: palm('L'), R: palm('R') }, flip = { L: start.L.y > 0 ? -1 : 1, R: start.R.y > 0 ? -1 : 1 };

  const hips = who.sit ? V(0, 59.5, -7) : V(0, wp(B.Root).y - 1.2, 0); B.Root.position.copy(B.Root.parent ? B.Root.parent.worldToLocal(hips.clone()) : hips); B.Root.updateMatrixWorld(true);
  for (const b of [B.Spine1, B.Spine2]) turn(b, new Quaternion().setFromAxisAngle(X, (who.lean * rad) / 2));
  for (const s of ['L', 'R']) {
    const k = s === 'L' ? 1 : -1;
    // legs, with the feet flat on the floor
    const hip = wp(B[`${s}_Thigh`]), foot = who.sit ? V(k * (12 + (who.wide || 0)), ankle, hip.z + (k > 0 ? 36 : 43)) : V(k * 11, ankle, hip.z - 2 + k * (who.step || 0));
    reach(B[`${s}_Thigh`], B[`${s}_Calf`], B[`${s}_Foot`], foot, V(k * 0.12, who.sit ? 1 : 0.1, 1)); B[`${s}_Foot`].quaternion.copy(wq(B[`${s}_Foot`].parent).invert().multiply(rest[s])); B[`${s}_Foot`].updateMatrixWorld(true);
    // arms
    reach(B[`${s}_UpperArm`], B[`${s}_Forearm`], B[`${s}_Hand`], V(...who.hands[s]), V(k * (who.hold ? 0.5 : 0.75), -1, -0.45));
    const hand = B[`${s}_Hand`], fingers = who.hold ? V(-k * 0.45, 0.35, 0.8) : who.sit ? V(-k * 0.16, -0.16, 1) : V(-k * 0.2, -0.42, 1); aim(hand, B[`${s}_Finger2`], fingers);
    // roll the palm down, sharing the twist with the forearm the way a real arm does
    const f = fingers.clone().normalize(), want = (who.hold ? V(-k * 0.75, 0.55, -0.2) : V(0, -1, 0)), now = palm(s).multiplyScalar(flip[s]), flatten = (v) => v.clone().addScaledVector(f, -v.dot(f)).normalize(), a = flatten(now), b = flatten(want); let ang = Math.atan2(a.clone().cross(b).dot(f), a.dot(b));
    const fore = wp(hand).sub(wp(B[`${s}_Forearm`])).normalize(); turn(B[`${s}_Forearm`], new Quaternion().setFromAxisAngle(fore, ang * 0.5)); aim(hand, B[`${s}_Finger2`], fingers);
    const c = flatten(palm(s).multiplyScalar(flip[s])); ang = Math.atan2(c.clone().cross(b).dot(f), c.dot(b)); turn(hand, new Quaternion().setFromAxisAngle(f, ang));
    // a natural curl in the fingers
    for (let i = 1; i <= 4; i++) for (const [j, deg] of [['', 16], ['1', 22], ['2', 14]]) { const bone = B[`${s}_Finger${i}${j}`]; if (!bone) continue; const n = palm(s).multiplyScalar(flip[s]), axis = f.clone().cross(n).normalize(); turn(bone, new Quaternion().setFromAxisAngle(axis, deg * rad * (who.hold ? 1.5 : who.flat ? 0.35 : 1))); }
  }
  const look = (yaw, pitch) => { turn(B.Neck, new Quaternion().setFromAxisAngle(X, pitch * 0.35 * rad).premultiply(new Quaternion().setFromAxisAngle(V(0, 1, 0), yaw * 0.35 * rad))); turn(B.Head, new Quaternion().setFromAxisAngle(X, pitch * 0.65 * rad).premultiply(new Quaternion().setFromAxisAngle(V(0, 1, 0), yaw * 0.65 * rad))); };
  look(0, who.nod - who.lean * 0.6);
  // Rocketbox clavicles hang off the neck: keep the arms where they were when the head moves
  const armsHold = () => Object.fromEntries(['L_Clavicle', 'R_Clavicle'].map((n) => [n, { p: wp(B[n]), q: wq(B[n]) }])), restore = (h) => { for (const n in h) { const b = B[n]; b.position.copy(b.parent.worldToLocal(h[n].p.clone())); b.quaternion.copy(wq(b.parent).invert().multiply(h[n].q)); b.updateMatrixWorld(true); } };

  const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, v = V();
  const skin = () => { // where every point lands for the current pose
    root.updateMatrixWorld(true); const ms = mesh.skeleton.bones.map((b, i) => new Matrix4().multiplyMatrices(b.matrixWorld, mesh.skeleton.boneInverses[i]).multiply(mesh.bindMatrix)), pos = new Float32Array(P.count * 3), nor = new Float32Array(P.count * 3), m3 = ms.map((m) => new Matrix3().setFromMatrix4(m)), n = V();
    for (let i = 0; i < P.count; i++) { const a = V(), b = V(); for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (!w) continue; const j = SI.getComponent(i, k); a.addScaledVector(v.fromBufferAttribute(P, i).applyMatrix4(ms[j]), w); b.addScaledVector(n.fromBufferAttribute(N, i).applyMatrix3(m3[j]), w); } a.toArray(pos, i * 3); b.normalize().toArray(nor, i * 3); }
    return { pos, nor };
  };
  const base = skin(), h = armsHold(); look(14, 0); restore(h); const yaw = skin(); look(-14, 0); look(0, 10); restore(h); const pitch = skin();

  // one part per material, sharing points that are identical
  const mats = [].concat(mesh.material).map((m) => m.name), parts = [];
  mats.forEach((mat, mi) => {
    const seen = new Map(), pos = [], nor = [], uv = [], y = [], p = [], idx = [];
    for (const gr of g.groups) if (gr.materialIndex === mi) for (let i = gr.start; i < gr.start + gr.count; i++) {
      const q = [0, 1, 2].map((k) => Math.round(base.pos[i * 3 + k] * 120)), key = [...q, Math.round(U.getX(i) * 4096), Math.round(U.getY(i) * 4096), ...[0, 1, 2].map((k) => Math.round(base.nor[i * 3 + k] * 12))].join();
      let at = seen.get(key); if (at === undefined) { at = seen.size; seen.set(key, at); const t = (src) => [-src[i * 3], src[i * 3 + 1], -src[i * 3 + 2]]; pos.push(...t(base.pos)); nor.push(...t(base.nor)); uv.push(U.getX(i), U.getY(i)); const b = t(base.pos); y.push(...t(yaw.pos).map((c, k) => c - b[k])); p.push(...t(pitch.pos).map((c, k) => c - b[k])); } // turned to face -z like the rest of the office
      idx.push(at);
    }
    if (idx.length) parts.push({ kind: mat.split('_').slice(1).join('_'), v: seen.size, n: idx.length, pos: put(Int16Array.from(pos, (c) => Math.round(c * 120))), nor: put(Int8Array.from(nor, (c) => Math.round(c * 127))), uv: put(Float32Array.from(uv)), yaw: put(Int16Array.from(y, (c) => Math.round(c * 120))), pitch: put(Int16Array.from(p, (c) => Math.round(c * 120))), idx: put(Uint16Array.from(idx)) });
  });
  const at = (b) => { const q = wp(b); return [-q.x, q.y, -q.z].map((c) => +(c / 100).toFixed(3)); };
  meta.push({ name: who.name, parts, hands: [at(B.L_Hand), at(B.R_Hand)] }); console.log(who.name.padEnd(10), parts.map((q) => `${q.kind}:${q.v}/${q.n / 3}`).join(' '), 'hands', JSON.stringify(meta.at(-1).hands), 'palm', flip.L, flip.R);
}
const out = (n) => decodeURIComponent(new URL(`../public/3d/${n}`, import.meta.url).pathname).replace(/^\/([A-Z]:)/i, '$1'), packed = gzipSync(Buffer.concat(chunks), { level: 9 });
writeFileSync(out('team.pack'), packed); writeFileSync(out('team.json'), JSON.stringify(meta)); console.log(Math.round(packed.length / 1024), 'KB');
