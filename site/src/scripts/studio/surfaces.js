// Real-looking materials, built from the textures in public/3d (made by tools/make-textures.mjs).
import { loadPeople } from './people.js';
import { Texture, ImageBitmapLoader, RepeatWrapping, SRGBColorSpace, NoColorSpace, MeshStandardMaterial, Vector2, BufferAttribute } from 'three';

const TILED = ['concrete', 'plaster', 'oak', 'whitebrick', 'ash']; // the street version also used brick, paving, asphalt, grass and bark

// A picture as a texture, decoded in the background: decoding on upload would freeze the page
const bitmaps = new ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none' });
export async function loadTexture(url) { const t = new Texture(await bitmaps.loadAsync(url)); t.flipY = false; t.needsUpdate = true; return t; } // already flipped above

export async function loadSurfaces() {
  const tex = {};
  const get = async (name, colour) => {
    const t = await loadTexture(`/3d/${name}.webp`);
    t.colorSpace = colour ? SRGBColorSpace : NoColorSpace; t.anisotropy = 8; tex[name] = t;
    return t;
  };
  const [people] = await Promise.all([
    loadPeople(loadTexture),
    ...TILED.flatMap((n) => [get(n, true), get(`${n}-n`, false)]),
    get('garden', true),
  ]);
  TILED.forEach((n) => { for (const t of [tex[n], tex[`${n}-n`]]) t.wrapS = t.wrapT = RepeatWrapping; });

  // tile: how many metres of the scene one copy of the texture covers
  const cache = new Map();
  const surf = (name, { tile = 3, color = '#ffffff', rough = 0.9, relief = 1, metal = 0 } = {}) => {
    const id = [name, tile, color, rough, relief, metal].join();
    if (!cache.has(id)) {
      const m = new MeshStandardMaterial({ map: tex[name], normalMap: tex[`${name}-n`], normalScale: new Vector2(relief, relief), color, roughness: rough, metalness: metal });
      m.userData.tile = tile; cache.set(id, m);
    }
    return cache.get(id);
  };
  people.textures.forEach((t, i) => { tex[`person${i}`] = t; }); // so they are sent to the graphics card early too
  return { tex, surf, person: people.person };
}

// Wrap a texture around any shape at a constant size, choosing the side each face points to
export function wrapUV(geo, tile) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i));
    const [u, v] = y > x && y > z ? [p.getX(i), -p.getZ(i)] : x > z ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv[i * 2] = u / tile; uv[i * 2 + 1] = v / tile;
  }
  geo.setAttribute('uv', new BufferAttribute(uv, 2));
  return geo;
}
