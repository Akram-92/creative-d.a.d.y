// The studio's employees: Microsoft Rocketbox people (MIT licence, see public/3d/team/LICENSE.txt),
// posed and packed by tools/make-team.mjs. Returns a function that makes one person by name, facing -z.
import { BufferGeometry, BufferAttribute, Group, Mesh, MeshStandardMaterial, TextureLoader, SRGBColorSpace, NoColorSpace, DoubleSide, FrontSide } from 'three';

export async function loadPeople() {
  const loader = new TextureLoader(), [meta, bin] = await Promise.all([
    fetch('/3d/team.json').then((r) => r.json()),
    fetch('/3d/team.pack').then((r) => new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),
  ]);
  const image = async (name, colour) => { const t = await loader.loadAsync(`/3d/team/${name}.webp`); t.colorSpace = colour ? SRGBColorSpace : NoColorSpace; t.anisotropy = 4; return t; };
  const textures = [], looks = new Map();
  await Promise.all(meta.flatMap((m) => m.parts.map(async (p) => {
    const seeThrough = p.kind === 'opacity' || p.kind === 'glasses', [map, normalMap] = await Promise.all([image(`${m.name}-${p.kind === 'glasses' ? 'glasses_opacity' : p.kind}_color`, true), seeThrough ? null : image(`${m.name}-${p.kind}_normal`, false)]);
    textures.push(map); if (normalMap) textures.push(normalMap);
    looks.set(`${m.name}-${p.kind}`, new MeshStandardMaterial({ map, normalMap, roughness: p.kind === 'body' ? 0.82 : 0.6, alphaTest: seeThrough ? 0.38 : 0, side: seeThrough ? DoubleSide : FrontSide }));
  })));
  const people = new Map(meta.map((m) => [m.name, m])), read = (Type, at, n) => new Type(bin, at, n);

  const person = (name) => {
    const m = people.get(name), group = new Group(), faces = []; group.userData = { faces, hands: m.hands };
    for (const p of m.parts) {
      const g = new BufferGeometry(), cm = (at) => new BufferAttribute(Float32Array.from(read(Int16Array, at, p.v * 3), (c) => c / 12000), 3);
      g.setAttribute('position', cm(p.pos)); g.setAttribute('normal', new BufferAttribute(Float32Array.from(read(Int8Array, p.nor, p.v * 3), (c) => c / 127), 3)); g.setAttribute('uv', new BufferAttribute(read(Float32Array, p.uv, p.v * 2), 2)); g.setIndex(new BufferAttribute(read(Uint16Array, p.idx, p.n), 1));
      g.morphTargetsRelative = true; g.morphAttributes.position = [cm(p.yaw), cm(p.pitch)]; // how the points move when the head turns and nods
      const mesh = new Mesh(g, looks.get(`${name}-${p.kind}`)); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); faces.push(mesh);
    }
    return group;
  };
  return { person, textures };
}
