// The shape of each weapon and the way it is held. Meshes and textures come
// from models/weapons.glb (see models/CREDITS.md) the first time a weapon is
// in play. A host that lacks the file gets the plain shapes at the end.
//
// Weapon space: metres, muzzle along +X, up along +Y, right along +Z and the
// origin inside the grip.
import * as T from 'three';
import { closeUp, openPack } from './glb.js';
import { litIndoors } from './lighting.js';
import { Batch } from './models.js';

// `sight` is the height of the sights. `aim` is the grip seen from the eye once
// raised, `ready` the grip on the body while lowered. In first person the grip
// goes from `hip` to `zoom`. The hands on each weapon come from grips.js.
export const holds = {
  pistol: {
    muzzle: [0.176, 0.049], sight: 0.066, kick: [0.16, 0.03],
    twist: 0.24, lean: 0.03, aim: [0.45, 0.035, 0.012], ready: [0.27, 1.09, 0.01], dip: 0.72, yaw: 0.06,
    hip: [0.46, -0.15, 0.115], zoom: [0.46, -0.066, 0],
  },
  revolver: {
    muzzle: [0.17, 0.055], sight: 0.068, kick: [0.26, 0.045],
    twist: 0.24, lean: 0.03, aim: [0.45, 0.035, 0.012], ready: [0.27, 1.09, 0.01], dip: 0.72, yaw: 0.06,
    hip: [0.46, -0.15, 0.115], zoom: [0.46, -0.068, 0],
  },
  machineGun: {
    muzzle: [0.645, 0.072], sight: 0.12, kick: [0.035, 0.022],
    twist: 0.6, lean: 0.16, aim: [0.125, 0.05, 0.035], ready: [0.17, 1.16, 0.09], dip: 0.62, yaw: 0.42,
    hip: [0.2, -0.205, 0.12], zoom: [0.2, -0.12, 0],
  },
  sniper: {
    muzzle: [0.905, 0.038], sight: 0.072, kick: [0.1, 0.07],
    twist: 0.6, lean: 0.16, aim: [0.145, 0.04, 0.035], ready: [0.17, 1.2, 0.09], dip: 0.62, yaw: 0.42,
    hip: [0.2, -0.165, 0.12], zoom: [0.2, -0.072, 0],
  },
  launcher: {
    muzzle: [0.2, 0.12], sight: 0.172, kick: [0.05, 0.06],
    twist: 0.3, lean: 0, aim: [0.29, 0.1, 0.13], ready: [0.36, 1.4, 0.135], dip: 0.1, yaw: 0,
    hip: [0.33, -0.27, 0.15], zoom: [0.42, -0.215, 0.06],
  },
};

// A reload by the left hand: the time from 0 to 1, how far the hand is from its
// place on the weapon, in weapon space, and whether it holds the magazine. `seat` is
// where the magazine belongs, `size` its box and `tilt` how the weapon is turned for it.
export const swaps = {
  pistol: {
    seat: [-0.045, -0.075, 0], size: [0.032, 0.115, 0.024], slant: 0.22, tilt: [0.62, 0.34],
    path: [[0, 0, 0, 0, 0], [0.13, 0, -0.16, 0.05, 0], [0.32, -0.16, -0.42, -0.08, 0], [0.42, -0.16, -0.42, -0.08, 1], [0.6, 0.01, -0.24, 0.05, 1], [0.69, 0.01, -0.13, 0.05, 1], [0.71, 0.01, -0.13, 0.05, 0], [0.82, 0.05, 0.05, 0.005, 0], [0.89, -0.012, 0.05, 0.005, 0], [1, 0, 0, 0, 0]],
  },
  revolver: {
    seat: [0.045, 0.03, -0.01], size: [0.03, 0.036, 0.036], slant: 0, tilt: [0.7, 0.6],
    path: [[0, 0, 0, 0, 0], [0.13, 0.08, 0.01, -0.05, 0], [0.32, -0.12, -0.42, -0.1, 0], [0.42, -0.12, -0.42, -0.1, 1], [0.6, 0.05, 0.05, -0.09, 1], [0.7, 0.05, 0.03, -0.04, 1], [0.72, 0.05, 0.03, -0.04, 0], [0.85, 0.07, 0.03, -0.07, 0], [0.92, 0.05, 0.02, -0.02, 0], [1, 0, 0, 0, 0]],
  },
  machineGun: {
    seat: [0.12, -0.12, 0], size: [0.05, 0.2, 0.026], slant: -0.15, tilt: [0.6, 0.26],
    path: [[0, 0, 0, 0, 0], [0.13, -0.11, -0.16, 0.05, 0], [0.32, -0.3, -0.44, -0.06, 0], [0.42, -0.3, -0.44, -0.06, 1], [0.6, -0.11, -0.25, 0.05, 1], [0.69, -0.11, -0.13, 0.05, 1], [0.71, -0.11, -0.13, 0.05, 0], [0.82, -0.16, 0.035, -0.015, 0], [0.89, -0.24, 0.035, -0.015, 0], [1, 0, 0, 0, 0]],
  },
  sniper: {
    seat: [0.1, -0.075, 0], size: [0.075, 0.08, 0.03], slant: 0, tilt: [0.5, 0.2],
    path: [[0, 0, 0, 0, 0], [0.12, -0.13, -0.1, 0.05, 0], [0.32, -0.32, -0.42, -0.04, 0], [0.42, -0.32, -0.42, -0.04, 1], [0.6, -0.13, -0.2, 0.05, 1], [0.69, -0.13, -0.09, 0.05, 1], [0.71, -0.13, -0.09, 0.05, 0], [0.82, -0.19, 0.05, -0.01, 0], [0.89, -0.27, 0.05, -0.01, 0], [1, 0, 0, 0, 0]],
  },
  launcher: {
    seat: [0.3, 0.12, 0], size: null, slant: 0, tilt: [0, 0.12],
    path: [[0, 0, 0, 0, 0], [0.25, -0.1, -0.42, -0.1, 0], [0.4, -0.1, -0.42, -0.1, 0], [0.62, 0.34, 0.02, 0.03, 0], [0.76, 0.2, 0.04, 0.03, 0], [1, 0, 0, 0, 0]],
  },
};
const blend = (x) => (x = Math.max(0, Math.min(1, x))) * x * (3 - 2 * x);
export function swapAt(key, f, out = { shift: [0, 0, 0], tilt: [0, 0], magazine: null }) {
  const { path, seat, tilt } = swaps[key];
  let i = 1;
  while (i < path.length - 1 && path[i][0] < f) i++;
  const a = path[i - 1], b = path[i], k = blend((f - a[0]) / (b[0] - a[0]));
  for (let c = 0; c < 3; c++) out.shift[c] = a[c + 1] + (b[c + 1] - a[c + 1]) * k;
  out.share = blend(f / 0.13) * blend((1 - f) / 0.13);
  // A push into place and a pull at the slide are felt in the whole weapon.
  const knock = Math.exp(-(((f - 0.69) / 0.018) ** 2)) - 0.7 * Math.exp(-(((f - 0.88) / 0.02) ** 2));
  out.tilt[0] = tilt[0] * out.share;
  out.tilt[1] = tilt[1] * out.share + 0.05 * knock;
  const at = path.findIndex((p, j) => p[4] && !path[j + 1][4]);
  if (a[4] && at > 0) out.magazine = seat.map((v, c) => v + out.shift[c] - path[at][c + 1]);
  else out.magazine = null;
  return out;
}
let boxes;
export function magazineBody(key) {
  const { size, slant } = swaps[key], g = new T.Group();
  if (!size) return g;
  boxes ??= { shape: new T.BoxGeometry(1, 1, 1), dark: new T.MeshStandardMaterial({ color: 0x23282c, metalness: 0.55, roughness: 0.45 }), brown: new T.MeshStandardMaterial({ color: 0x4d2c1c, roughness: 0.6 }) };
  const mesh = new T.Mesh(boxes.shape, key === 'machineGun' ? boxes.brown : boxes.dark);
  mesh.scale.set(...size);
  mesh.rotation.z = slant;
  g.add(mesh);
  g.visible = false;
  return g;
}

let pack;
const kits = new Map();
const open = () => (pack ??= openPack('weapons.glb'));

function shapes({ json, read }, name) {
  const { primitives: [{ attributes: a, indices, material }] } = json.meshes.find((m) => m.name === name);
  const g = new T.BufferGeometry();
  for (const [key, id, size] of [['position', a.POSITION, 4], ['normal', a.NORMAL, 4], ['uv', a.TEXCOORD_0, 2]])
    g.setAttribute(key, new T.BufferAttribute(read(id), size, true));
  g.setIndex(new T.BufferAttribute(read(indices), 1));
  // Positions are stored as fractions of the span.
  g.boundingSphere = new T.Sphere(new T.Vector3(), 1);
  return { geometry: g, material };
}

async function dress(source, i, low, bind) {
  const { json, image } = source, m = json.materials[i], pbr = m.pbrMetallicRoughness;
  const load = async (slot, full) => {
    if (!slot) return null;
    const { source } = json.textures[slot.index].extensions.EXT_texture_webp;
    const texture = new T.Texture(await image(source, low && full ? { resizeHeight: 512, resizeQuality: 'high' } : {}));
    texture.flipY = false;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
  };
  const [map, normalMap, detail] = await Promise.all([
    load(pbr.baseColorTexture, true), load(m.normalTexture, true), load(pbr.metallicRoughnessTexture),
  ]);
  map.colorSpace = T.SRGBColorSpace;
  // Bare steel mirrors its surroundings, which the city probe only supplies on
  // higher settings. Part of its color stays diffuse for the others.
  return [false, true].map((own) => {
    const material = new T.MeshStandardMaterial({
      map, normalMap, roughnessMap: detail, metalnessMap: detail, aoMap: detail,
      metalness: detail ? 0.6 : 0.2, roughness: detail ? 1 : 0.6,
    });
    material.normalScale.set(1, -1);
    litIndoors(material);
    if (own) closeUp(material);
    bind?.(material, 'weapon');
    return material;
  });
}

function kit(key, low, bind) {
  if (!kits.has(key))
    kits.set(key, (async () => {
      const source = await open();
      const near = shapes(source, key), far = shapes(source, key + '.far');
      const parts = { near: near.geometry, far: far.geometry, span: source.json.asset.extras.span };
      if (key === 'launcher') parts.rocket = shapes(source, 'rocket').geometry;
      parts.materials = await dress(source, near.material, low, bind);
      return parts;
    })());
  return kits.get(key);
}

// Returns a group that fills itself when the model arrives. Several people
// may hold the same weapon, so its geometry and materials are shared.
export function weaponBody(key, { low, bind, own } = {}) {
  const g = new T.Group();
  const state = { far: false, loaded: true };
  let parts;
  const refresh = () => {
    if (!parts) return;
    parts.near.visible = !state.far || !parts.far;
    if (parts.far) parts.far.visible = state.far;
    if (parts.rocket) parts.rocket.visible = state.loaded;
  };
  kit(key, low, bind).then(
    ({ near, far, rocket, span, materials }) => {
      const add = (geometry) => {
        const mesh = new T.Mesh(geometry, materials[+!!own]);
        mesh.scale.setScalar(span);
        mesh.frustumCulled = !own;
        mesh.castShadow = !own;
        mesh.receiveShadow = true;
        g.add(mesh);
        return mesh;
      };
      parts = { near: add(near), far: add(far), rocket: rocket && add(rocket) };
      refresh();
    },
    (error) => {
      console.warn(error);
      const plain = plainWeapon(key);
      g.add(plain);
      parts = { near: plain };
      refresh();
    },
  );
  g.name = 'weapon';
  g.userData.show = (far, loaded) => {
    if (state.far === far && state.loaded === loaded) return;
    Object.assign(state, { far, loaded });
    refresh();
  };
  return g;
}

const plain = new Map();
function plainWeapon(key) {
  if (!plain.has(key)) plain.set(key, shape(key));
  return plain.get(key).clone();
}
function shape(key) {
  const b = new Batch();
  const steel = 0x48565f, black = 0x1f2931, brass = 0xe4a956;
  const long = key === 'sniper' || key === 'machineGun';
  const tube = (y, from, to, r, color) => b.bar([from, y, 0], [to, y, 0], r, color, 0, 16);
  if (key === 'launcher') {
    tube(0.12, -0.72, 0.19, 0.043, 0x626747);
    for (const x of [-0.71, -0.45, -0.1, 0.16]) tube(0.12, x, x + 0.025, 0.047, black);
    b.box(-0.05, 0.168, -0.03, 0.09, 0.05, 0.04, black);
    for (const x of [0, -0.159]) b.box(x, 0.02, 0, 0.036, 0.14, 0.03, black, 0, '', null, 0, -0.12);
  } else {
    const [end, y] = holds[key].muzzle;
    b.box(-0.005, -0.012, 0, 0.046, 0.115, 0.03, long ? 0x6b4a35 : black, 0, '', null, 0, -0.16);
    b.box(long ? 0.09 : 0.055, y, 0, long ? 0.3 : 0.18, long ? 0.062 : 0.036, 0.034, key === 'revolver' ? 0xadb5ba : steel);
    tube(y, 0.05, end, long ? 0.011 : 0.0095, black);
    if (key === 'revolver') tube(y - 0.013, 0.025, 0.075, 0.02, steel);
    if (long) {
      b.box(0.3, y - 0.008, 0, 0.21, 0.05, 0.045, 0x79604d);
      b.box(-0.16, y - 0.035, 0, 0.21, 0.075, 0.034, 0x79604d);
      b.box(0.12, y - 0.1, 0, 0.055, 0.12, 0.026, black);
    }
    if (key === 'sniper') tube(0.072, 0.08, 0.2, 0.013, black);
    else for (const x of [0, end - 0.03]) b.box(x, holds[key].sight - 0.008, 0, 0.012, 0.016, 0.006, x ? brass : black);
  }
  return b.build(new T.Group());
}
