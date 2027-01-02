// Residents and players share one skinned mesh per person. The bodies, hair,
// clothes and motion come from models/people.glb (see models/CREDITS.md).
// The joint groups in models.js still describe every special pose, such as
// riding or lying down. Here they steer the skeleton through two-bone IK.
import * as T from 'three';
import { closeUp, openPack } from './glb.js';
import { defaultLevel } from './character.js';
import { litIndoors } from './lighting.js';
import { mould, movable, shaded, teeth, visage } from './face.js';
import { grips } from './grips.js';
import { flows, folds, hang, sway, weave } from './skirt.js';

const { PI, abs, acos, exp, floor, hypot, max, min, sin, sqrt } = Math;
const V = T.Vector3, Q = T.Quaternion;
const span = 2; // quantized positions cover two metres either way
const root = 22; // extra bone for anything that stays on the ground
let pack;

export const peopleReady = () => !!pack;
// A saved copy of the pack may predate a piece.
export const hasPiece = (name) => !!pack?.pieces[name];

export async function loadPeople(low = false) {
  let source = await openPack('people.glb');
  // The saved copy may predate the latest pieces. Ask the host past the offline worker.
  if (!source.json.meshes.some(({ name }) => name === 'f.swim.bikini'))
    source = await openPack('people.glb?swim').catch(() => source);
  const { json, read, image } = source;
  const pieces = {};
  for (const { name, primitives: [{ attributes: a, indices }] } of json.meshes)
    pieces[name] = {
      position: read(a.POSITION), normal: read(a.NORMAL), uv: read(a.TEXCOORD_0), color: read(a.COLOR_0),
      skinIndex: read(a.JOINTS_0), skinWeight: read(a.WEIGHTS_0), index: read(indices),
    };
  const { joints, parents, eyes, gait } = json.asset.extras;
  const first = json.nodes.findIndex((n) => n.mesh === undefined);
  const clips = {};
  for (const { name, channels, samplers } of json.animations) {
    const clip = { ...gait[name], turn: [] };
    for (const { sampler, target } of channels) {
      const { input, output } = samplers[sampler];
      const times = read(input);
      clip.length = times.at(-1);
      clip.frames = times.length - 1;
      if (target.path === 'rotation') clip.turn[target.node - first] = read(output);
      else clip.move = read(output);
    }
    clips[name] = clip;
  }
  for (const sex of ['m', 'f']) for (const level of ['', '.far']) {
    const wave = pieces[sex + '.skin.hold.wave' + level];
    if (wave) pieces[sex + '.skin.hold.open' + level] = openHands(wave, joints[sex]);
  }
  const images = await Promise.all(json.images.map((_, i) =>
    image(i, low ? { resizeWidth: 1024, resizeHeight: 1024, resizeQuality: 'high' } : {})));
  const [map, normalMap] = images.map((image, i) => {
    const texture = new T.Texture(image);
    texture.flipY = false;
    texture.anisotropy = 4;
    if (!i) texture.colorSpace = T.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  });
  const rest = {};
  for (const sex of ['m', 'f']) rest[sex] = [...joints[sex].map((p) => new V(...p)), new V()];
  pack = { pieces, parents, eyes, clips, rest, lid: {}, draped: {}, moulds: {}, teeth: {}, material: surface(map, normalMap), still: surface(map, normalMap), own: closeUp(surface(map, normalMap, 0.1)) };
  for (const sex of ['m', 'f']) pack.lid[sex] = eyelid(sex);
}

// Both hands open and at rest, for somebody who sits: the right one of the wave with
// the fingers a little bent, and its mirror image on the left.
function openHands({ position: p, normal, uv, color, skinIndex, skinWeight, index }, rest) {
  const n = p.length / 4, k = span / 32767, knuckles = rest[13][2] + 0.07;
  const faces = [], twin = (from) => { const to = new from.constructor(from.length * 2); to.set(from); to.set(from, from.length); return to; };
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = index.subarray(i, i + 3);
    if (p[a * 4 + 2] > 0) faces.push(a, b, c, a + n, c + n, b + n);
  }
  const out = { position: twin(p), normal: twin(normal), uv: twin(uv), color: twin(color), skinIndex: twin(skinIndex), skinWeight: twin(skinWeight), index: Uint16Array.from(faces) };
  for (let i = 0; i < n; i++) {
    const past = max(0, p[i * 4 + 2] * k - knuckles);
    const y = p[i * 4 + 1] - (0.9 * past * past) / k;
    out.position[i * 4 + 1] = out.position[(i + n) * 4 + 1] = y;
    out.position[(i + n) * 4 + 2] *= -1;
    out.normal[(i + n) * 4 + 2] *= -1;
    for (let j = (i + n) * 4; j < (i + n) * 4 + 4; j++) if (skinIndex[j - n * 4] > 9 && skinIndex[j - n * 4] < 14) out.skinIndex[j] -= 4;
  }
  return out;
}

// --- shading ---------------------------------------------------------------
export const finishes = { skin: 0, jersey: 1, denim: 2, nylon: 3, woven: 4, trim: 5, hair: 6, eye: 7, plain: 8, metal: 9, gloss: 10, lit: 11 };

// A single material covers skin, hair, cloth and fittings. The vertex color
// holds the dye and its alpha says which finish the triangle uses.
function surface(map, normalMap, weaving = 1) {
  const m = new T.MeshStandardMaterial({ map, normalMap, vertexColors: true, roughness: 0.8 });
  m.normalScale.set(1, -1);
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRest; varying vec3 vFacing;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position * ' + span.toFixed(1) + '; vFacing = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vRest; varying vec3 vFacing;
        float grain(vec3 p) {
          vec3 i = floor(p), f = fract(p);
          f = f * f * (3. - 2. * f);
          vec4 a = vec4(0., 57., 113., 170.) + dot(i, vec3(1., 57., 113.));
          vec4 lo = fract(sin(a) * 43758.5453), hi = fract(sin(a + 1.) * 43758.5453);
          vec4 x = mix(lo, hi, f.x);
          vec2 y = mix(x.xz, x.yw, f.y);
          return mix(y.x, y.y, f.z);
        }
        float thread(vec2 p, float kind) {
          if (kind < 1.5) return .5 + .5 * sin(p.x * 2100. + 1.4 * sin(p.y * 2100.));
          if (kind < 2.5) return .5 + .5 * sin((p.x + p.y) * 2300.);
          if (kind < 3.5) return .5 + .25 * sin(p.x * 1500.) + .25 * sin(p.y * 1500.);
          return .5 + .5 * sin(p.x * 2400.) * sin(p.y * 2400.);
        }`)
      .replace('#include <map_fragment>', `
        float finish = floor(mod(vColor.a * 255. + .5, 128.));
        bool painted = finish < .5 || (finish > 5.5 && finish < 7.5);
        bool fabric = finish > .5 && finish < 4.5;
        vec4 texel = texture2D(map, vMapUv);
        // The skin map gives the shading, and the vertex color the complexion.
        if (finish < .5) diffuseColor.rgb *= pow(texel.rgb / vec3(.376, .165, .078), vec3(.72));
        else if (painted) diffuseColor.rgb *= texel.rgb;`)
      .replace('#include <color_fragment>', `
        diffuseColor.rgb *= vColor.rgb * vColor.rgb * 4.;
        float near = 1. - smoothstep(.0005, .0014, max(fwidth(vRest.y), max(fwidth(vRest.x), fwidth(vRest.z))))${weaving < 1 ? ' * ' + weaving : ''};
        float weave = .5;
        if (fabric) {
          vec3 side = pow(abs(normalize(vFacing)), vec3(4.));
          side /= side.x + side.y + side.z;
          weave = mix(.5, thread(vRest.zy, finish) * side.x + thread(vRest.xz, finish) * side.y + thread(vRest.xy, finish) * side.z, near);
          float wash = grain(vRest * 34.) * .6 + grain(vRest * 90.) * .4;
          float depth = finish > 1.5 && finish < 2.5 ? .34 : .055;
          diffuseColor.rgb *= 1. + depth * (wash - .5) + .16 * (weave - .5);
          // Jeans fade where the thigh and the knee rub.
          if (finish > 1.5 && finish < 2.5) {
            float worn = smoothstep(.25, .95, normalize(vFacing).x) * smoothstep(.33, .52, vRest.y) * (1. - smoothstep(.76, .92, vRest.y));
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.5 + .012, worn * (.5 + wash * .5));
          }
        }`)
      .replace('#include <roughnessmap_fragment>', `
        float roughnessFactor = finish < .5 ? .56 : finish < 2.5 ? .92 : finish < 3.5 ? .5 : finish < 4.5 ? .84
          : finish < 5.5 ? .45 : finish < 6.5 ? .5 : finish < 7.5 ? .1 : finish < 8.5 ? .74 : finish < 9.5 ? .26 : .3;`)
      .replace('#include <metalnessmap_fragment>', `
        float metalnessFactor = finish > 8.5 && finish < 9.5 ? .8 : 0.;`)
      .replace('#include <normal_fragment_maps>', `
        if (painted) {
          vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2. - 1.;
          mapN.xy *= normalScale;
          normal = normalize(tbn * mapN);
        }
        if (fabric && near > 0.) {
          vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
          vec3 r1 = cross(dy, normal), r2 = cross(normal, dx);
          float det = dot(dx, r1) * faceDirection;
          vec2 slope = vec2(dFdx(weave), dFdy(weave)) * .00055;
          normal = normalize(abs(det) * normal - sign(det) * (slope.x * r1 + slope.y * r2));
        }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        // Fibres and skin catch a little light at grazing angles.
        float graze = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.);
        reflectedLight.indirectDiffuse *= 1. + graze * (fabric ? .9 : finish < .5 ? .5 : 0.);`)
      .replace('#include <emissivemap_fragment>', 'if (finish > 10.5) totalEmissiveRadiance += diffuseColor.rgb;');
  };
  m.customProgramCacheKey = () => 'people' + weaving;
  return litIndoors(m);
}

// --- building one person ---------------------------------------------------
const linear = new T.Color();
const dyed = (color, k = 1) => (linear.set(color), [linear.r * k, linear.g * k, linear.b * k]);
const byteOf = (v) => Math.round(255 * sqrt(min(1, max(0, v) / 4)));

function eyelid(sex) {
  const eye = pack.pieces[sex + '.face.eyes'].position, skin = pack.pieces[sex + '.skin.head'];
  let best = Infinity, at = 0;
  for (let i = 0; i < skin.position.length; i += 4) {
    const d = hypot(skin.position[i] - eye[0], skin.position[i + 1] - eye[1] - 260, skin.position[i + 2] - eye[2]);
    if (d < best) [best, at] = [d, i / 4];
  }
  return [skin.uv[at * 2], skin.uv[at * 2 + 1]];
}

// Everybody has their own build. The same field moves skin and clothes, so
// neither shows through the other.
// Local displacement in metres.
function bustOffset(level, x, y, z) {
  if (x <= 0.025 || y < 1.1 || y > 1.5 || abs(z) > 0.21) return 0;
  const front = min(1, (x - 0.025) / 0.09);
  return (level - defaultLevel) * 0.023 * front * exp(-(((y - 1.302) / 0.071) ** 2 + ((abs(z) - 0.068) / 0.077) ** 2));
}
function figure(sex, { bust = defaultLevel, girth = 1, hand = girth, belly = 0, face = 1, jaw = 1, physique = {} }) {
  const rest = pack.rest[sex], scale = 32767 / span;
  const centre = rest.map((p) => [p.x * scale, p.y * scale, p.z * scale]);
  const waist = (rest[1].y + 0.02) * scale, chin = (rest[5].y + 0.05) * scale;
  // In the bind pose X points forward and the arms run along Z.
  // Taper towards joints so wrists, shoes and hand grips stay in place.
  const volume = (field) => [0, 1, 1.45, 1.9][physique[field] ?? defaultLevel];
  const torso = volume('torso'), arms = volume('arms'), legs = volume('legs'), glutes = volume('glutes');
  const hips = volume('hips') * (sex === 'm' ? 0.17 : 0.115);
  const hip = rest[0].y, shoulder = abs(rest[7].z);
  const peak = (d, width) => exp(-((d / width) ** 2));
  return (p, i, bones, weights) => {
    let dx = 0, dy = 0, dz = 0;
    const x = p[i], y = p[i + 1], z = p[i + 2];
    const height = y / scale;
    if (bust !== defaultLevel) dx += scale * bustOffset(bust, x / scale, height, z / scale);
    if (height > hip - 0.33 && height < hip + 0.28 && abs(z) < 0.35 * scale) {
      const seat = glutes * peak(height - hip + 0.045, 0.115);
      dx += min(0, x - centre[0][0]) * 0.27 * seat;
      dz += z * (hips * peak(height - hip, 0.135) + 0.035 * seat);
    }
    for (let k = 0; k < 4; k++) {
      const w = weights[i + k] / 255, b = bones[i + k];
      if (!w || b === root) continue;
      const c = centre[b];
      if (b === 5) {
        dz += w * z * (face * (y < chin ? jaw : 1) - 1);
      } else if (b < 5) {
        const chest = torso * (b === 4 ? 0.04 : 0.105) * peak(height - rest[3].y, 0.27);
        dx += w * (x + 0.02 * scale) * chest;
        dz += w * z * chest * 0.67;
        const h = (y - waist) / (0.16 * scale);
        dx += w * ((x + 0.02 * scale) * (girth - 1) + (x > 0 ? belly * exp(-h * h) * 0.055 * scale : 0));
        dz += w * z * (girth - 1) * (b === 4 ? 0.5 : 0.8);
      } else if (b < 14) {
        const reach = abs(z) / scale - shoulder;
        // Limit the expansion of loose sleeves to that of the arm inside.
        const radius = max(abs(x - c[0]), abs(y - c[1]));
        const muscle = min(1, 0.043 * scale / max(1, radius)) * arms * (0.37 * peak(reach - 0.09, 0.15) + 0.24 * peak(reach - 0.31, 0.1));
        const wide = b === 9 || b === 13 ? hand - 1 : girth - 1 + (b === 6 || b === 10 ? 0 : muscle);
        dx += w * (x - c[0]) * wide;
        dy += w * (y - c[1]) * wide;
      } else {
        const thigh = b === 14 || b === 17, shin = b === 15 || b === 18;
        if (thigh || shin) {
          const bulk = legs * (thigh ? 0.21 * peak(height - hip + 0.19, 0.21) : 0.29 * peak(height - 0.36, 0.15));
          const axis = thigh ? c[0] : c[0] - 0.045 * scale * (c[1] / scale - height) / 0.45;
          const radius = max(abs(x - axis), abs(z - c[2]));
          const stretch = bulk * min(1, (thigh ? 0.07 : 0.045) * scale / max(1, radius));
          dx += w * (x - axis) * stretch;
          dz += w * (z - c[2]) * stretch;
        }
        dx += w * (x - c[0]) * (girth - 1) * 0.8;
        dz += w * (z - c[2]) * (girth - 1) * 0.8;
      }
    }
    p[i] = x + dx;
    p[i + 1] = y + dy;
    p[i + 2] = z + dz;
  };
}

// A skirt sits at the waist. Shirts are tucked into it and coats fall over it,
// so nothing of the layer below shows through. The result is kept per pair.
const coated = ['top.hoodie', 'top.jacket', 'top.blazer'], ringed = 48;
function drape(name, skirt) {
  const key = name + '|' + skirt;
  if (pack.draped[key]) return pack.draped[key];
  const cloth = pack.pieces[name], below = pack.pieces[skirt], k = 32767 / span;
  const turnOf = (x, z) => (Math.atan2(z, x + 0.012 * k) / (2 * PI) + 1) * ringed % ringed;
  const levelOf = (y) => y / k / 0.02;
  // Radius of the skirt by angle and height
  const size = [];
  let line = 0;
  const p = below.position;
  for (let i = 0; i < p.length; i += 4) line = max(line, p[i + 1]);
  for (let i = 0; i < below.index.length; i += 3) {
    const corner = [0, 1, 2].map((j) => below.index[i + j] * 4);
    for (let u = 0; u <= 6; u++)
      for (let v = 0; v <= 6 - u; v++) {
        const [x, y, z] = [0, 1, 2].map((c) => (p[corner[0] + c] * u + p[corner[1] + c] * v + p[corner[2] + c] * (6 - u - v)) / 6);
        const at = floor(levelOf(y)) * ringed + floor(turnOf(x, z));
        size[at] = max(size[at] ?? 0, hypot(x + 0.012 * k, z));
      }
  }
  const radius = (x, y, z) => {
    const row = floor(levelOf(min(y, line - 0.004 * k))) * ringed, a = turnOf(x, z), i = floor(a), f = a - i;
    const [here, next] = [size[row + i], size[row + ((i + 1) % ringed)]];
    return here && next ? here * (1 - f) + next * f : here ?? next ?? 0;
  };
  const coat = coated.some((style) => name.includes(style));
  const position = cloth.position.slice(), q = position;
  let hem = Infinity;
  for (let i = 0; i < q.length; i += 4) hem = min(hem, q[i + 1]);
  for (let i = 0; i < q.length; i += 4) {
    const [x, y, z] = [q[i], q[i + 1], q[i + 2]], r = hypot(x + 0.012 * k, z);
    if (y > (coat ? hem + 0.13 * k : line + 0.05 * k) || r > 0.3 * k) continue;
    const around = radius(x, y, z);
    if (!around) continue;
    const want = coat ? max(r, r + (around + 0.009 * k - r) * smooth((hem + 0.13 * k - y) / (0.06 * k)))
      : min(r, around - 0.011 * k + max(0, y - line) * 1.1);
    q[i] = (x + 0.012 * k) * want / r - 0.012 * k;
    q[i + 2] = z * want / r;
  }
  const above = (piece, points, y) => {
    const index = [];
    for (let i = 0; i < piece.index.length; i += 3) {
      const [a, b, c] = piece.index.subarray(i, i + 3);
      if ((points[a * 4 + 1] < y && points[b * 4 + 1] < y && points[c * 4 + 1] < y) === coat) index.push(a, b, c);
    }
    return piece.index.constructor.from(index);
  };
  return pack.draped[key] = {
    cloth: { ...cloth, position, index: coat ? cloth.index : above(cloth, position, line - 0.034 * k) },
    skirt: coat ? { ...below, index: above(below, p, hem + 0.1 * k) } : below,
  };
}

// Tailor the flared shorts in bind space before applying the wearer's build.
// Keep the waistband and drawstring fixed, lower the inseam at the centre
// and taper the outside of each leg towards the hem.
function fitShorts(p, start, end, swim) {
  const scale = 32767 / span;
  for (let i = start; i < end; i += 4) {
    const y = p[i + 1] / scale, z = abs(p[i + 2]) / scale;
    if (y >= 0.94) continue;
    const taper = min(1, (0.94 - y) / (swim ? 0.27 : 0.18));
    const outside = max(0, (z - 0.095) / 0.12);
    p[i] -= (p[i] + 0.04 * scale) * 0.17 * taper;
    p[i + 2] -= Math.sign(p[i + 2]) * scale * 0.039 * taper * outside;
    const seam = max(0, 1 - z / 0.085) * max(0, 1 - abs(y - 0.89) / 0.075);
    p[i + 1] -= scale * (swim ? 0.055 : 0.03) * seam;
  }
}

// The wide legs of shorts stand around the thighs like hoops once somebody sits. Here
// they come down on the leg, more and more towards the hem, with a little room at the sides.
function settleShorts({ position: p, skinIndex, skinWeight }, pieces, rest) {
  const k = span / 32767, legs = pieces.find(({ name }) => name === 'skin.legs'), hip = rest[17].y;
  if (!legs) return;
  const rows = new Map();
  const around = (y) => {
    const key = Math.round(min(y, 0.72) * 50);
    if (!rows.has(key)) {
      const r = { x0: 9, x1: -9, z0: 9, z1: -9 };
      for (let i = legs.base * 4; i < (legs.base + legs.count) * 4; i += 4) {
        if (abs(p[i + 1] * k - key / 50) > 0.045) continue;
        const x = p[i] * k, z = abs(p[i + 2] * k);
        r.x0 = min(r.x0, x), r.x1 = max(r.x1, x), r.z0 = min(r.z0, z), r.z1 = max(r.z1, z);
      }
      rows.set(key, r);
    }
    return rows.get(key);
  };
  for (const { name, base, count } of pieces) {
    if (!['bottom.shorts', 'bottom.bermuda', 'swim.trunks'].includes(name)) continue;
    for (let i = base * 4; i < (base + count) * 4; i += 4) {
      const y = p[i + 1] * k, share = smooth((hip - 0.05 - y) / 0.13);
      if (share <= 0) continue;
      const side = Math.sign(p[i + 2]) || 1, r = around(y);
      // Below the crotch the cloth goes with its own leg only.
      const own = side < 0 ? 14 : 17, loose = smooth((hip - 0.085 - y) / 0.05);
      let slot = -1, moved = 0;
      for (let j = i; j < i + 4; j++) {
        if (skinIndex[j] === own && skinWeight[j]) slot = j;
        else if (skinWeight[j]) {
          const w = Math.round(skinWeight[j] * loose);
          skinWeight[j] -= w, moved += w;
        }
      }
      for (let j = i; slot < 0 && j < i + 4; j++) if (!skinWeight[j]) skinIndex[slot = j] = own;
      if (slot < 0) skinWeight[i] += moved;
      else skinWeight[slot] += moved;
      if (r.x1 < r.x0) continue;
      const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, dx = p[i] * k - cx, dz = abs(p[i + 2] * k) - cz;
      const far = Math.hypot(dx, dz) || 1, c = dx / far, s = dz / far;
      const leg = 1 / Math.hypot(c / ((r.x1 - r.x0) / 2), s / ((r.z1 - r.z0) / 2)) + 0.01;
      if (far <= leg) continue;
      const to = far + (leg + (far - leg) * (0.06 + 0.16 * max(0, s)) - far) * share;
      p[i] = (cx + c * to) / k;
      p[i + 2] = (side * (cz + s * to)) / k;
    }
  }
}

// `alive` adds what a moving face needs, and tells where its pieces are.
// `flowing` gives a skirt the nodes of skirt.js.
function merge(sex, list, extra, shape, far, alive, flowing, seated) {
  const parts = [], level = far ? '.far' : '';
  const skirt = list.find(({ name }) => name === 'bottom.skirt' || name === 'bottom.pleats');
  const folded = skirt && drape(sex + '.' + list.find(({ name }) => name.startsWith('top.')).name + level, sex + '.' + skirt.name + level);
  let count = 0, faces = 0;
  for (const part of list) {
    const piece = part === skirt ? folded.skirt : folded && part.name.startsWith('top.') ? folded.cloth : pack.pieces[sex + '.' + part.name + level];
    if (!piece) continue;
    parts.push({ ...part, piece, base: count, first: faces });
    count += piece.position.length / 4;
    faces += piece.index.length;
  }
  if (alive) {
    const piece = pack.teeth[sex] ??= teeth(sex, [0.5, 0.465, 0.41].map(byteOf), finishes.plain);
    parts.push({ name: 'teeth', dye: [1, 1, 1], piece, base: count, first: faces });
    count += piece.position.length / 4;
    faces += piece.index.length;
  }
  const own = count;
  for (const e of extra) {
    count += e.position.length / 4;
    faces += e.index.length;
  }
  let out = {
    position: new Int16Array(count * 4), normal: new Int8Array(count * 4), uv: new Uint16Array(count * 2),
    color: new Uint8Array(count * 4), skinIndex: new Uint8Array(count * 4), skinWeight: new Uint8Array(count * 4),
  };
  let index = new (count > 65535 ? Uint32Array : Uint16Array)(faces);
  for (const { name, piece, base, first, dye, shift, lid } of parts) {
    for (const key of ['position', 'normal', 'color', 'skinIndex', 'skinWeight']) out[key].set(piece[key], base * 4);
    out.uv.set(piece.uv, base * 2);
    const n = piece.position.length / 4;
    if (sex === 'm' && (name === 'swim.trunks' || name === 'bottom.shorts'))
      fitShorts(out.position, base * 4, (base + n) * 4, name === 'swim.trunks');
    const [r, g, b] = dye.map(sqrt);
    for (let i = base * 4; i < (base + n) * 4; i += 4)
      if (out.color[i + 3] < 128) {
        out.color[i] = min(255, out.color[i] * r);
        out.color[i + 1] = min(255, out.color[i + 1] * g);
        out.color[i + 2] = min(255, out.color[i + 2] * b);
      }
    if (alive && name === 'skin.head')
      for (let i = 0; i < n; i++) {
        const left = shaded(sex, ...piece.position.subarray(i * 4, i * 4 + 3));
        if (left < 1) [1, sqrt(0.5), sqrt(0.45)].forEach((k, c) => (out.color[(base + i) * 4 + c] *= sqrt(left) * (1 - (1 - k) * (1 - left))));
      }
    if (shift) for (let i = base * 2; i < (base + n) * 2; i += 2) out.uv[i] += shift;
    if (lid)
      for (let i = base; i < base + n; i++) {
        out.uv.set(pack.lid[sex], i * 2);
        out.color[i * 4 + 3] = finishes.skin;
      }
    for (let i = 0; i < piece.index.length; i++) index[first + i] = piece.index[i] + base;
  }
  if (shape) for (let i = 0; i < own * 4; i += 4) shape(out.position, i, out.skinIndex, out.skinWeight);
  let base = own, first = faces - extra.reduce((sum, e) => sum + e.index.length, 0);
  for (const e of extra) {
    for (const key of ['position', 'normal', 'color', 'skinIndex', 'skinWeight']) out[key].set(e[key], base * 4);
    for (let i = 0; i < e.index.length; i++) index[first + i] = e.index[i] + base;
    base += e.position.length / 4;
    first += e.index.length;
  }
  const pieces = parts.map(({ name, piece, base }) => ({ name, base, count: piece.position.length / 4 }));
  if (seated) settleShorts(out, pieces, pack.rest[sex]);
  const lap = lapOf(out, pieces, pack.rest[sex]);
  let net;
  if (flowing && !far) ({ out, index, net } = weave(out, index, pieces, pack.rest[sex], root + 1, span));
  const g = new T.BufferGeometry();
  Object.assign(g.userData, { lap, net });
  for (const [key, array] of Object.entries(out))
    g.setAttribute(key, new T.BufferAttribute(array, key === 'uv' ? 2 : 4, key !== 'skinIndex'));
  g.setIndex(new T.BufferAttribute(index, 1));
  if (alive) g.userData.face = parts.filter(({ name }) => movable.includes(name)).map(({ name, piece, base }) => ({
    mould: pack.moulds[sex + name] ??= mould(sex, name, piece), base,
  }));
  return g;
}

// How high the top of a thigh lies above its bone with what is worn, for the hands of
// somebody who sits.
function lapOf({ position: p, color }, pieces, rest) {
  let front = 0.06;
  const k = span / 32767, knee = rest[18], hip = rest[17], skirt = flows(pieces);
  for (const { name, base, count } of pieces) {
    if (!/^(bottom\.|skin\.legs|swim\.)/.test(name) || (skirt && name !== 'skin.legs' && name !== 'bottom.legging')) continue;
    for (let i = base * 4; i < (base + count) * 4; i += 4) {
      const y = p[i + 1] * k, t = (hip.y - y) / (hip.y - knee.y);
      if (t > 0.42 && t < 0.8 && abs(abs(p[i + 2] * k) - hip.z) < 0.06) front = max(front, p[i] * k - hip.x - (knee.x - hip.x) * t);
    }
  }
  return min(0.13, front + (skirt ? 0.012 : 0));
}

// First hit on the pieces of `cloth`, from outside towards the body.
function cast(sex, cloth, from, towards) {
  const k = span / 32767;
  const ray = new T.Ray(from, towards.normalize()), corner = [new V(), new V(), new V()], hit = new V();
  let best = null, distance = Infinity;
  for (const name of cloth) {
    const { position: p, index } = pack.pieces[sex + '.' + name];
    for (let i = 0; i < index.length; i += 3) {
      corner.forEach((c, j) => c.set(p[index[i + j] * 4], p[index[i + j] * 4 + 1], p[index[i + j] * 4 + 2]).multiplyScalar(k));
      if (!ray.intersectTriangle(...corner, false, hit)) continue;
      const d = hit.distanceTo(from);
      if (d < distance) [best, distance] = [hit.clone(), d];
    }
  }
  return best;
}
export const wornOffset = (sex) => pack.rest[sex][7].y - 0.441;
export function chestAt({ sex, cloth }, y, z) {
  const lift = wornOffset(sex);
  return cast(sex, cloth, new V(0.6, y + lift, z), new V(-1, 0, 0))?.x ?? 0.1;
}

// The clothes and the bare shoulders as this person fills them, with the bones that
// move each point. `hit` gives the first point that a ray meets on the way in.
function worn({ sex, parts, cloth, build }) {
  const k = span / 32767, shape = figure(sex, build ?? {});
  const pieces = parts.filter(({ name }) => cloth.includes(name) || name === 'skin.shoulders').map(({ name }) => {
    const piece = pack.pieces[sex + '.' + name], p = Int16Array.from(piece.position);
    for (let i = 0; i < p.length; i += 4) shape(p, i, piece.skinIndex, piece.skinWeight);
    return { ...piece, p };
  });
  const a = new V(), b = new V(), c = new V(), ray = new T.Ray(), point = new V(), bary = new V();
  const read = (v, p, i) => v.set(p[i * 4] * k, p[i * 4 + 1] * k, p[i * 4 + 2] * k);
  return (from, way) => {
    ray.set(from, way);
    let best = null, distance = Infinity;
    for (const piece of pieces) {
      const { p, index } = piece;
      for (let i = 0; i < index.length; i += 3) {
        // Most triangles are far from the ray.
        const j = index[i] * 4, x = p[j] * k - from.x, y = p[j + 1] * k - from.y, z = p[j + 2] * k - from.z;
        const on = x * way.x + y * way.y + z * way.z;
        if (x * x + y * y + z * z - on * on > 0.01) continue;
        if (!ray.intersectTriangle(read(a, p, index[i]), read(b, p, index[i + 1]), read(c, p, index[i + 2]), false, point)) continue;
        const d = point.distanceTo(from);
        if (d < distance) [best, distance] = [{ piece, i, p: point.clone() }, d];
      }
    }
    if (!best) return null;
    const { piece, i } = best, pull = new Float32Array(root + 1);
    T.Triangle.getBarycoord(best.p, read(a, piece.p, piece.index[i]), read(b, piece.p, piece.index[i + 1]), read(c, piece.p, piece.index[i + 2]), bary);
    for (let n = 0; n < 3; n++)
      for (let j = piece.index[i + n] * 4, m = 0; m < 4; m++) pull[piece.skinIndex[j + m]] += max(0, bary.getComponent(n)) * piece.skinWeight[j + m];
    return { p: best.p, pull };
  };
}

// How far back the clothes go where a skateboard would lie against them.
export function backAt(person) {
  const touch = worn(person), lift = wornOffset(person.sex), way = new V(1, 0, 0);
  let back = -0.1;
  for (let y = 0; y < 0.5; y += 0.06)
    for (const z of [-0.09, 0, 0.09]) back = min(back, touch(new V(-0.6, lift + y, z), way)?.p.x ?? 0);
  return back;
}

// Straps are laid over the garment being worn, across their whole width, and move
// with the same bones as the cloth below. So they fit every build and every gesture.
export function straps(person, style, color) {
  const { sex } = person, touch = worn(person), lift = wornOffset(sex);
  const middle = new V(-0.02, lift + 0.27, 0);
  const wide = style === 'trek' || style === 'tactical' ? 0.029 : 0.022, across = [-1, -0.5, 0, 0.5, 1];
  const out = { position: [], normal: [], color: [], skinIndex: [], skinWeight: [], index: [] };
  const dye = [...dyed(color).map(byteOf), 128 + finishes.plain];
  // Loose cloth has folds. A strap spans them.
  const level = (line, rounds) => {
    for (const q of line) q.least = q.p.dot(q.out);
    for (let round = 0; round < rounds; round++)
      for (let i = 1; i < line.length - 1; i++) {
        const { p, out, least } = line[i];
        p.multiplyScalar(0.5).addScaledVector(line[i - 1].p, 0.25).addScaledVector(line[i + 1].p, 0.25);
        p.addScaledVector(out, max(0, least - p.dot(out)));
      }
  };
  const lay = (rays) => {
    const path = [];
    for (const [from, way] of rays) {
      const inward = way.clone().normalize(), hit = touch(from, inward);
      if (hit) path.push({ ...hit, out: inward.negate() });
    }
    const last = path.length - 1;
    level(path, 5);
    const lines = across.map(() => []);
    path.forEach(({ p, out, pull }, i) => {
      const side = new V().subVectors(path[min(last, i + 1)].p, path[max(0, i - 1)].p).cross(out).normalize();
      const row = across.map((a) => {
        const edge = p.clone().addScaledVector(side, a * wide);
        const hit = a && touch(edge.clone().addScaledVector(out, 0.2), out.clone().negate());
        // Past the edge of the cloth, or on something else, the strap stays flat.
        const high = hit ? hit.p.clone().sub(edge).dot(out) : 0, near = hit && abs(high) < wide * 1.5;
        return { edge, high: near ? high : 0, pull: near ? hit.pull : pull };
      });
      row.forEach(({ edge, pull }, j) => {
        // A strap is stiff, so it goes over a narrow fold and not into it.
        const high = max(...row.map((other, m) => other.high - abs(across[j] - across[m]) * wide * 0.7));
        lines[j].push({ p: edge.addScaledVector(out, high), pull, out });
      });
    });
    for (const line of lines) level(line, 3);
    const first = out.position.length / 4, ring = 9, along = new V(), up = new V(), v = new V(), n = new V();
    for (let i = 0; i <= last; i++) {
      along.subVectors(lines[2][min(last, i + 1)].p, lines[2][max(0, i - 1)].p);
      const side = new V().subVectors(lines[4][i].p, lines[0][i].p).normalize();
      up.crossVectors(side, along).normalize();
      if (up.dot(path[i].out) < 0) up.negate();
      // Over the top from one edge to the other, and back below. The corners are double.
      for (const [j, h, rise, turn] of [[0, 0.011, 1, 0], [1, 0.013, 1, 0], [2, 0.013, 1, 0], [3, 0.013, 1, 0], [4, 0.011, 1, 0], [4, 0.011, 0, 1], [4, -0.006, 0, 1], [0, -0.006, 0, -1], [0, 0.011, 0, -1]]) {
        const { p, pull } = lines[j][i];
        v.copy(p).addScaledVector(up, h);
        n.copy(up).multiplyScalar(rise).addScaledVector(side, turn);
        for (const c of ['x', 'y', 'z']) {
          out.position.push(max(-32767, min(32767, (v[c] / span) * 32767)));
          out.normal.push(n[c] * 127);
        }
        out.position.push(0);
        out.normal.push(0);
        out.color.push(...dye);
        const bones = [...pull.keys()].sort((a, b) => pull[b] - pull[a]).slice(0, 4);
        const sum = bones.reduce((all, bone) => all + pull[bone], 0);
        const shares = bones.map((bone) => Math.round((255 * pull[bone]) / sum));
        shares[0] += 255 - shares.reduce((all, share) => all + share, 0);
        out.skinIndex.push(...bones);
        out.skinWeight.push(...shares);
      }
      if (i) for (const j of [0, 1, 2, 3, 5, 7]) {
        const a = first + (i - 1) * ring + j, b = a + ring;
        const [p, q, r, n] = [[out.position, a], [out.position, a + 1], [out.position, b], [out.normal, a]].map(([list, k]) => new V().fromArray(list, k * 4));
        const inside = q.sub(p).cross(r.sub(p)).dot(n) < 0;
        out.index.push(...(inside ? [a, b + 1, a + 1, a, b, b + 1] : [a, a + 1, b + 1, a, b + 1, b]));
      }
    }
  };
  const circle = (count, start, end, at) => Array.from({ length: count }, (_, i) => at(start + ((end - start) * i) / (count - 1)));
  if (style === 'sling') {
    // Near the neck on one side, and at the waist on the other.
    const rise = new V(0, 0.87, 0.49), drop = new V(0, 0.72, 0.69);
    // The two ends meet under the bag.
    lay(circle(48, -PI, PI, (a) => {
      const way = new V(Math.cos(a), 0, 0).addScaledVector(sin(a) > 0 ? rise : drop, sin(a));
      return [middle.clone().addScaledVector(way, 0.7), way.negate()];
    }));
  } else for (const s of [-1, 1]) {
    const z = s * (sex === 'm' ? 0.107 : 0.092);
    lay([
      ...circle(24, PI * 0.93, 0.12, (a) => {
        const way = new V(Math.cos(a), sin(a), 0);
        return [middle.clone().setZ(z).addScaledVector(way, 0.7), way.negate()];
      }),
      // From the ribs under the arm to the foot of the bag.
      ...circle(18, 0.62, PI - 0.55, (a) => {
        const way = new V(Math.cos(a), 0, s * sin(a));
        return [new V(-0.02, lift + 0.19 - 0.03 * a + 0.09 * exp((0.7 - a) / 0.25), 0).addScaledVector(way, 0.6), way.negate()];
      }),
    ]);
  }
  return {
    position: Int16Array.from(out.position), normal: Int8Array.from(out.normal), color: Uint8Array.from(out.color),
    skinIndex: Uint8Array.from(out.skinIndex), skinWeight: Uint8Array.from(out.skinWeight), index: out.index,
  };
}

// Fittings built from primitives join the skinned mesh as rigid parts.
const place = new T.Matrix4(), turnN = new T.Matrix3(), at = new V(), dir = new V();
function rigid(group, frame, weigh) {
  const list = [];
  group.updateMatrixWorld(true);
  const back = new T.Matrix4().copy(group.matrixWorld).invert();
  group.traverse((o) => {
    if (!o.isMesh || o.material.transparent) return;
    const { position, normal, color } = o.geometry.attributes, m = o.material;
    const finish = m.isMeshBasicMaterial ? finishes.lit : m.clearcoat ? finishes.gloss : m.metalness > 0.4 ? finishes.metal : finishes.plain;
    place.multiplyMatrices(back, o.matrixWorld).premultiply(frame);
    turnN.getNormalMatrix(place);
    const n = position.count;
    const e = {
      position: new Int16Array(n * 4), normal: new Int8Array(n * 4), color: new Uint8Array(n * 4),
      skinIndex: new Uint8Array(n * 4), skinWeight: new Uint8Array(n * 4), index: o.geometry.index.array,
    };
    for (let i = 0; i < n; i++) {
      at.fromBufferAttribute(position, i).applyMatrix4(place);
      dir.fromBufferAttribute(normal, i).applyMatrix3(turnN).normalize();
      for (let k = 0; k < 3; k++) {
        e.position[i * 4 + k] = max(-32767, min(32767, (at.getComponent(k) / span) * 32767));
        e.normal[i * 4 + k] = dir.getComponent(k) * 127;
        e.color[i * 4 + k] = byteOf(color.array[i * 3 + k]);
      }
      e.color[i * 4 + 3] = 128 + finish;
      weigh(at, e.skinIndex, e.skinWeight, i * 4);
    }
    list.push(e);
  });
  return list;
}
const fixed = (bone) => (p, bones, weights, i) => {
  bones[i] = bone;
  weights[i] = 255;
};
// Above the shoe a sock goes with the shin, or a tilted leg comes out of it.
const cuffed = (foot) => (p, bones, weights, i) => {
  bones[i] = foot;
  bones[i + 1] = foot - 1;
  weights[i + 1] = Math.round(255 * smooth((p.y - 0.115) / 0.045));
  weights[i] = 255 - weights[i + 1];
};
// Straps and belts follow the bend of the spine.
const along = (rest) => (p, bones, weights, i) => {
  let k = 0;
  while (k < 3 && p.y > rest[k + 1].y) k++;
  const f = k === 3 ? 0 : max(0, min(1, (p.y - rest[k].y) / (rest[k + 1].y - rest[k].y)));
  bones[i] = k;
  bones[i + 1] = min(3, k + 1);
  weights[i] = Math.round(255 * (1 - f));
  weights[i + 1] = 255 - weights[i];
};

const dummies = Array.from({ length: root + 1 }, () => new T.Bone());
class Rig extends T.Skeleton {
  constructor(more = 0) {
    const bones = more ? [...dummies, ...Array.from({ length: more }, () => dummies[0])] : dummies;
    super(bones, bones.map(() => new T.Matrix4()));
    this.dirty = true;
  }
  // Matrices are written by the solver below, so no bone objects are walked.
  update() {
    if (!this.dirty || !this.boneTexture) return;
    this.boneTexture.needsUpdate = true;
    this.dirty = false;
  }
}

// `parts` lists the pieces to wear. `joints` holds the driver groups with any
// primitive fittings still attached. Returns the function that poses it all.
export function embody(host, { sex, parts, joints, fittings = [], build = {}, close = false, shoes, bare, alive, seated }) {
  const { torso, face, limbs } = joints;
  const rest = pack.rest[sex];
  const extra = [...fittings];
  const shift = (x, y, z) => new T.Matrix4().makeTranslation(x, y, z);
  const strip = (group, frame, weigh) => {
    const meshes = group.children.filter((o) => o.isMesh);
    if (!meshes.length) return;
    const box = new T.Group();
    box.add(...meshes);
    extra.push(...rigid(box, frame, weigh));
    for (const o of meshes) o.geometry.dispose();
  };
  const top = rest[7].y - 0.441;
  for (const o of joints.worn ?? []) {
    const box = new T.Group();
    box.add(o);
    extra.push(...rigid(box, shift(joints.wornShift ?? 0, top, 0), along(rest)));
    o.traverse((part) => part.geometry?.dispose());
  }
  strip(torso, shift(joints.wornShift ?? 0, top, 0), along(rest));
  const eye = eyeLevel(sex);
  strip(face, shift(eye.x - 0.112, eye.y - 0.005, 0), fixed(5));
  for (const { s, ankle } of limbs) {
    const foot = s < 0 ? 16 : 19;
    // Trousers hang over the collar of the shoe.
    for (const { geometry } of ankle.children) {
      const p = geometry?.attributes.position;
      for (let i = 0; i < (p?.count ?? 0); i++) {
        const k = 1 - (shoes?.style === 'high' ? 0.38 : 0.29) * smooth((p.getY(i) + 0.05) / 0.08);
        // The laces of a high-top go under the trousers too.
        const front = shoes?.style === 'high' && !bare ? 1 - (sex === 'm' ? 0.5 : 0.74) * smooth(p.getY(i) / 0.035) : 1;
        p.setXYZ(i, (p.getX(i) + 0.01) * (p.getX(i) < 0.05 ? k : front) - 0.01, p.getY(i), p.getZ(i) * k);
      }
    }
    strip(ankle, shift(rest[foot].x + 0.024, 0.092, rest[foot].z), bare ? cuffed(foot) : fixed(foot));
  }
  const varied = figure(sex, build);
  const flowing = flows(parts), make = (far) => merge(sex, parts, extra, varied, far, alive && close, flowing, seated);
  const levels = [null, make(!close)];
  const mesh = new T.SkinnedMesh(levels[1], pack.material);
  if (close) levels[0] = levels[1];
  const rig = new Rig(flowing ? folds : 0);
  // The solver already works in the space of the mesh.
  mesh.bindMode = T.DetachedBindMode;
  mesh.bind(rig, new T.Matrix4());
  mesh.boundingSphere = new T.Sphere(new V(0, 0.92, 0), 1.7);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = 'person';
  let distance = close ? 0 : 99, seen = 0;
  mesh.onBeforeRender = (gpu, scene, camera) => {
    at.setFromMatrixPosition(mesh.matrixWorld);
    dir.setFromMatrixPosition(camera.matrixWorld);
    distance = at.distanceTo(dir);
    seen = 0;
  };
  host.add(mesh);
  const gown = { lap: levels[1].userData.lap }, pushed = flowing && sway();
  const pose = solver(sex, rig, joints, gown);
  let waiting = 0, skipped = Infinity;
  return {
    mesh,
    face: levels[1].userData.face && visage(levels[1], levels[1].userData.face),
    pose(state, dt = 0) {
      // Nearby people get the detailed mesh the first time they come close.
      if (!close) {
        const near = distance < (mesh.geometry === levels[0] ? 27 : 22);
        if (near && !levels[0]) levels[0] = make(false);
        mesh.geometry = levels[near ? 0 : 1];
        mesh.userData.spare = levels[near ? 1 : 0];
      }
      waiting += dt;
      seen++;
      const every = seen > 4 ? 8 : distance > 90 ? 4 : distance > 42 ? 2 : 1;
      if (++skipped < every && !state.still) return;
      skipped = 0;
      if (flowing) {
        const { net } = mesh.geometry.userData;
        if (net) gown.cloth ??= hang(net);
        if (!net) gown.cloth?.forget();
        gown.push = pushed(host.matrixWorld.elements, waiting);
        gown.on = !!net;
      }
      pose(state, waiting);
      waiting = 0;
    },
  };
}
// What somebody sees of themselves while holding a weapon: sleeves, arms and
// hands. The eyes are at the origin and +X is straight ahead.
export function ownArms({ sex, parts, build = {} }) {
  const seen = parts.filter(({ name }) => /^(top|swim|layer)\.|^skin\.(arms|shoulders|hands|(hold|swim)\..+)$/.test(name));
  // A sleeve this close would hide the weapon, so it is drawn a little tighter.
  const sleeved = !seen.some(({ name }) => name === 'skin.arms');
  const varied = figure(sex, { ...build, girth: (build.girth ?? 1) * (sleeved ? 0.8 : 1), hand: 1 });
  const mesh = new T.SkinnedMesh(merge(sex, seen, [], varied, false), pack.own);
  const rig = new Rig();
  mesh.bindMode = T.DetachedBindMode;
  mesh.bind(rig, new T.Matrix4());
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  mesh.name = 'arms';
  const pose = solver(sex, rig, { limbs: [{ s: -1 }, { s: 1 }] });
  return { mesh, pose: (hold, fight) => pose({ mode: 'sighted', hold, fight }, 0) };
}
// People inside a vehicle never change pose, so theirs is baked into a plain
// mesh. The dashboard of a car hides everything from the knees down.
export function occupant({ sex, parts, build, alive }, { eyes, hands, lean = 0.2, close = false, shins = false }) {
  const worn = parts.filter(({ name }) => name !== 'skin.legs');
  const raw = merge(sex, worn, [], figure(sex, build), !close, alive && close, flows(worn)), { net } = raw.userData;
  const rig = { boneMatrices: new Float32Array((root + 1 + (net ? folds : 0)) * 16) };
  solver(sex, rig, { limbs: [{ s: -1 }, { s: 1 }] }, { cloth: net && hang(net), on: !!net })({ mode: 'aboard', eyes, hands, lean }, 0);
  const { position: p, normal: n, uv, color, skinIndex, skinWeight } = raw.attributes, index = raw.index.array;
  const shin = (i) => {
    let w = 0;
    for (let j = i * 4; j < i * 4 + 4; j++) if ([15, 16, 18, 19, 20, 21].includes(skinIndex.array[j])) w += skinWeight.array[j];
    return w > 150;
  };
  const order = new Int32Array(p.count).fill(-1), kept = [], faces = [];
  for (let f = 0; f < index.length; f += 3) {
    if (!shins && shin(index[f]) && shin(index[f + 1]) && shin(index[f + 2])) continue;
    for (let j = f; j < f + 3; j++) {
      const i = index[j];
      if (order[i] < 0) order[i] = kept.push(i) - 1;
      faces.push(order[i]);
    }
  }
  const out = {
    position: new Int16Array(kept.length * 4), normal: new Int8Array(kept.length * 4),
    uv: new Uint16Array(kept.length * 2), color: new Uint8Array(kept.length * 4),
  };
  const e = new Float32Array(16), turned = raw.userData.face && [];
  kept.forEach((i, o) => {
    e.fill(0);
    for (let j = i * 4; j < i * 4 + 4; j++) {
      const w = skinWeight.array[j] / 255, b = skinIndex.array[j] * 16;
      if (w) for (let c = 0; c < 16; c++) e[c] += rig.boneMatrices[b + c] * w;
    }
    if (turned) turned[o] = [0, 1, 2, 4, 5, 6, 8, 9, 10].map((c) => e[c] / span);
    const at = (a, c, move) => (e[c] * a.array[i * 4] + e[c + 4] * a.array[i * 4 + 1] + e[c + 8] * a.array[i * 4 + 2] + move) / span;
    for (let c = 0; c < 3; c++) {
      out.position[o * 4 + c] = at(p, c, (e[c + 12] - eyes[c]) * 32767);
      out.normal[o * 4 + c] = max(-127, min(127, at(n, c, 0)));
    }
    out.uv.set(uv.array.subarray(i * 2, i * 2 + 2), o * 2);
    out.color.set(color.array.subarray(i * 4, i * 4 + 4), o * 4);
  });
  const g = new T.BufferGeometry();
  for (const [key, array] of Object.entries(out)) g.setAttribute(key, new T.BufferAttribute(array, key === 'uv' ? 2 : 4, true));
  g.setIndex(faces);
  const mesh = new T.Mesh(g, pack.still);
  mesh.position.set(...eyes);
  mesh.scale.setScalar(span);
  mesh.receiveShadow = true;
  mesh.name = 'occupant';
  if (turned) mesh.userData.face = visage(g, raw.userData.face, order, turned);
  return mesh;
}
const eyeLevel = (sex) => (sex === 'm' ? { x: 0.088, y: 1.705 } : { x: 0.081, y: 1.6635 });

// --- motion ----------------------------------------------------------------
const local = Array.from({ length: root }, () => new Q()), turn = Array.from({ length: root + 1 }, () => new Q()),
  spot = Array.from({ length: root + 1 }, () => new V()), second = Array.from({ length: root }, () => new Q());
const a4 = new Q(), b4 = new Q(), u = new V(), v = new V(), k = new V(), g = new V(), aim = new V(), basis = new T.Matrix4(), other = new T.Matrix4();
const down = new V(0, -1, 0), ahead = new V(1, 0, 0), axisX = new V(1, 0, 0), axisY = new V(0, 1, 0), axisZ = new V(0, 0, 1);
// How close each joint may come to the ground.
const contacts = [[16, 0], [19, 0], [15, 0.065], [18, 0.065], [20, 0.012], [21, 0.012], [0, 0.12], [9, 0.035], [13, 0.035], [5, 0.02]];
const smooth = (x) => (x = max(0, min(1, x))) * x * (3 - 2 * x);

function sample(clip, phase, weight, total, move) {
  const f = (((phase % 1) + 1) % 1) * clip.frames, i = min(clip.frames - 1, floor(f)), t = f - i;
  const blend = weight / total;
  for (let b = 0; b < root; b++) {
    const q = clip.turn[b], j = i * 4, out = local[b];
    let x = q[j] + (q[j + 4] - q[j]) * t, y = q[j + 1] + (q[j + 5] - q[j + 1]) * t,
      z = q[j + 2] + (q[j + 6] - q[j + 2]) * t, w = q[j + 3] + (q[j + 7] - q[j + 3]) * t;
    const n = blend / 32767;
    const s = x * out.x + y * out.y + z * out.z + w * out.w < 0 ? -n : n;
    out.set(out.x * (1 - blend) + x * s, out.y * (1 - blend) + y * s, out.z * (1 - blend) + z * s, out.w * (1 - blend) + w * s);
  }
  for (let c = 0; c < 3; c++) {
    const j = i * 3 + c;
    move.setComponent(c, move.getComponent(c) * (1 - blend) + (clip.move[j] + (clip.move[j + 3] - clip.move[j]) * t) * blend);
  }
}

const frameOf = (d, hinge, m) => m.makeBasis(d, hinge, aim.crossVectors(d, hinge));
function orient(out, from, hingeFrom, to, hingeTo) {
  frameOf(from, hingeFrom, basis).transpose();
  frameOf(to, hingeTo, other).multiply(basis);
  return out.setFromRotationMatrix(other);
}

function solver(sex, rig, { torso, face, limbs }, gown) {
  const rest = pack.rest[sex], parents = pack.parents, clips = pack.clips;
  const bones = limbs.map(({ s }) => ({
    s, clavicle: s < 0 ? 6 : 10, arm: s < 0 ? 7 : 11, thigh: s < 0 ? 14 : 17, ball: s < 0 ? 20 : 21,
  }));
  const between = (a, b) => {
    const d = new V().subVectors(rest[b], rest[a]);
    return { length: d.length(), dir: d.normalize() };
  };
  for (const b of bones) {
    b.upper = between(b.arm, b.arm + 1);
    b.fore = between(b.arm + 1, b.arm + 2);
    b.femur = between(b.thigh, b.thigh + 1);
    b.shin = between(b.thigh + 1, b.thigh + 2);
    b.elbow = new V(0, -b.s, 0);
    b.elbow.addScaledVector(b.upper.dir, -b.elbow.dot(b.upper.dir)).normalize();
  }
  const hips = new V().addVectors(rest[14], rest[17]).multiplyScalar(0.5).sub(rest[0]);
  const step = new V(), pelvis = new V(), lead = new Q(), look = new Q(), hipQ = new Q(), kneeQ = new Q(), ankleQ = new Q(),
    target = new V(), pole = new V(), hold = new V(), mid = new V(), m = new T.Matrix4();

  const chain = (from = 0) => {
    for (let b = from; b < root; b++) {
      const p = parents[b];
      if (p >= 0) spot[b].subVectors(rest[b], rest[p]).applyQuaternion(turn[p]).add(spot[p]);
    }
  };
  // Point a two-bone limb at `target`, with the joint towards `pole`.
  function reach(b, first, second, hinge) {
    const start = spot[b], A = first.length, B = second.length;
    u.subVectors(target, start);
    const d = max(abs(A - B) + 0.01, min(A + B - 0.0015, u.length()));
    u.normalize();
    g.copy(pole).addScaledVector(u, -pole.dot(u));
    if (g.lengthSq() < 1e-6) g.copy(ahead).addScaledVector(u, -u.x);
    g.normalize();
    k.crossVectors(u, g);
    const c = (A * A + d * d - B * B) / (2 * A * d), s = sqrt(max(0, 1 - c * c));
    v.copy(u).multiplyScalar(d);
    u.multiplyScalar(c).addScaledVector(g, s);
    v.addScaledVector(u, -A).normalize();
    orient(turn[b], first.dir, hinge, u, k);
    spot[b + 1].copy(start).addScaledVector(u, A);
    g.copy(hinge).addScaledVector(second.dir, -hinge.dot(second.dir)).normalize();
    orient(turn[b + 1], second.dir, g, v, k);
    spot[b + 2].copy(spot[b + 1]).addScaledVector(v, B);
  }
  // Arms take the hand of the driver rig. On foot it is relative to the
  // shoulder, so the clip can still sway the chest.
  function arm(i, absolute, grip) {
    const { shoulder, elbow } = limbs[i], bone = bones[i], { s } = bone;
    a4.copy(torso.quaternion).multiply(shoulder.quaternion);
    b4.copy(a4).multiply(elbow.quaternion);
    hold.set(0, -0.291, 0).applyQuaternion(a4);
    target.set(0, -0.222, 0).applyQuaternion(b4);
    const raise = max(0, 0.3 - hold.y / 0.291 - 0.9) * 0.24;
    pole.copy(ahead).applyQuaternion(a4).negate().add(v.copy(ahead).applyQuaternion(b4).negate());
    target.add(hold);
    if (absolute) target.add(hold.set(0, 0.441, 0.21 * s).applyQuaternion(torso.quaternion)).add(torso.position);
    turn[bone.clavicle].copy(turn[3]).multiply(a4.setFromAxisAngle(axisX, -s * raise));
    const relate = (p) => p.applyQuaternion(b4.copy(torso.quaternion).invert()).applyQuaternion(turn[3]);
    spot[bone.clavicle].subVectors(rest[bone.clavicle], rest[3]).applyQuaternion(turn[3]).add(spot[3]);
    spot[bone.arm].subVectors(rest[bone.arm], rest[bone.clavicle]).applyQuaternion(turn[bone.clavicle]).add(spot[bone.clavicle]);
    if (!absolute) {
      relate(target).add(spot[bone.arm]);
      relate(pole);
    }
    reach(bone.arm, bone.upper, bone.fore, bone.elbow);
    a4.setFromAxisAngle(axisZ, grip * 0.45);
    turn[bone.arm + 1].multiply(a4);
    turn[bone.arm + 2].copy(turn[bone.arm + 1]).multiply(b4.setFromAxisAngle(axisZ, grip * 0.75));
    if (!absolute || !grip) return;
    // Turn the palms towards the lap, the handlebar or the wheel.
    a4.setFromAxisAngle(bone.fore.dir, -bone.s * grip * 1.2);
    turn[bone.arm + 1].multiply(b4.identity().slerp(a4, 0.45));
    turn[bone.arm + 2].multiply(a4);
  }
  function driven(grip, seated, taller = 0) {
    lead.copy(torso.quaternion);
    // Sitting tips the pelvis back and rounds the spine a little.
    turn[0].copy(lead).multiply(a4.setFromAxisAngle(axisZ, seated * 0.16));
    mid.addVectors(limbs[0].hip.position, limbs[1].hip.position).multiplyScalar(0.5);
    mid.y += taller;
    spot[0].copy(mid).sub(v.copy(hips).applyQuaternion(turn[0]));
    turn[1].copy(lead).multiply(a4.setFromAxisAngle(axisZ, seated * 0.09));
    turn[2].copy(lead);
    turn[3].copy(lead).multiply(a4.setFromAxisAngle(axisZ, -seated * 0.07));
    look.copy(lead).multiply(face.quaternion);
    turn[4].copy(turn[3]).slerp(look, 0.45);
    turn[5].copy(look);
    chain(1);
    for (const i of [0, 1]) {
      const { hip, knee, ankle } = limbs[i], bone = bones[i];
      hipQ.copy(hip.quaternion);
      kneeQ.copy(hipQ).multiply(knee.quaternion);
      ankleQ.copy(kneeQ).multiply(ankle.quaternion);
      target.set(0, -0.43, 0).applyQuaternion(hipQ).add(v.set(0, -0.43, 0).applyQuaternion(kneeQ)).add(hip.position);
      target.add(v.set(-0.024, rest[bone.thigh + 2].y - 0.092, 0).applyQuaternion(ankleQ));
      pole.copy(ahead).applyQuaternion(hipQ).add(v.copy(ahead).applyQuaternion(kneeQ));
      reach(bone.thigh, bone.femur, bone.shin, axisZ);
      turn[bone.thigh + 2].copy(ankleQ);
      turn[bone.ball].copy(ankleQ);
      arm(i, true, grip);
    }
  }

  // Inside a vehicle the eyes set the height of the seat and the hands hold
  // the rim or rest on the lap.
  function aboard({ eyes, hands, lean }) {
    [1.35, 1.15, 0.95, 0.75, 0.3, 0].forEach((share, b) => turn[b].setFromAxisAngle(axisZ, lean * share));
    spot[0].set(0, 0, 0);
    chain(1);
    const sight = eyeLevel(sex);
    mid.set(sight.x, sight.y, 0).sub(rest[5]).applyQuaternion(turn[5]).add(spot[5]);
    mid.x -= eyes[0];
    mid.y -= eyes[1];
    mid.z -= eyes[2];
    spot[0].sub(mid);
    for (const b of bones) turn[b.clavicle].copy(turn[3]);
    chain(1);
    bones.forEach((bone, i) => {
      target.copy(spot[bone.thigh]).add(v.set(0.66, -0.34, bone.s * 0.05));
      pole.copy(axisY);
      reach(bone.thigh, bone.femur, bone.shin, axisZ);
      turn[bone.thigh + 2].identity();
      turn[bone.ball].identity();
      target.set(...hands[i]);
      pole.set(-0.45, -1, bone.s * 0.6);
      reach(bone.arm, bone.upper, bone.fore, bone.elbow);
      turn[bone.arm + 2].copy(turn[bone.arm + 1]).multiply(a4.setFromAxisAngle(axisZ, 0.3));
    });
  }

  // Out of the window on the left. The figure stands in the middle of the car and is
  // turned by `course` towards its target, so everything about the car is turned back
  // here. The hips go from the seat to the sill and the feet stay inside.
  const nose = new V(), inward = new V(), roll = new Q();
  const ofCar = (out, x, y, z) => out.copy(nose).multiplyScalar(x).addScaledVector(inward, z).setY(y);
  function leaning({ through, up, course, eye, floor, feel, scale }) {
    nose.set(Math.cos(course), 0, -Math.sin(course));
    inward.set(Math.sin(course), 0, Math.cos(course));
    // Bend over the sill on the way, then sit up on it.
    const over = 1.02 * through * (1 - up) + 0.14 * up + 0.13 * feel.side + 0.05 * feel.shake;
    roll.setFromAxisAngle(nose, -over).multiply(a4.setFromAxisAngle(inward, 0.16 * feel.surge + 0.05 * feel.shake));
    // The hips stay turned towards the inside of the car as far as the back allows.
    const twist = 0.85 * Math.cos(course) * up;
    [1, 0.75, 0.4, 0.1, 0, 0].forEach((share, b) =>
      turn[b].setFromAxisAngle(axisY, -twist * share).premultiply(b4.identity().slerp(roll, b > 3 ? 0.45 : 1)));
    const sill = eye.y - 0.79;
    ofCar(spot[0], -0.1 + 0.06 * through, 0.5 + 0.2 * through + (sill - 0.7) * up, -0.37 - 0.2 * through - 0.19 * up).divideScalar(scale);
    chain(1);
    for (const b of bones) turn[b.clavicle].copy(turn[3]);
    chain(1);
    for (const bone of bones) {
      ofCar(target, 0.5 - 0.3 * up, floor, -0.33 + bone.s * 0.09).divideScalar(scale);
      ofCar(pole, 1 - 0.6 * up, 1, 0.7 * up);
      reach(bone.thigh, bone.femur, bone.shin, axisZ);
      turn[bone.thigh + 2].setFromAxisAngle(axisY, course);
      turn[bone.ball].copy(turn[bone.thigh + 2]);
      // At rest the left hand holds on to the door and the right one the weapon.
      if (bone.s < 0) ofCar(target, 0.24, 1.02 + 0.06 * up, -0.52 - 0.32 * through).divideScalar(scale);
      else target.set(0.3, 1.13, 0.1).sub(rest[3]).applyQuaternion(turn[3]).add(spot[3]);
      pole.set(-0.45, -1, bone.s * 0.6).applyQuaternion(turn[3]);
      reach(bone.arm, bone.upper, bone.fore, bone.elbow);
      turn[bone.arm + 2].copy(turn[bone.arm + 1]).multiply(a4.setFromAxisAngle(axisZ, 0.3));
    }
  }

  // At the wheel with one arm out of the window beside it, or across the cabin and out
  // of the other one. The other hand keeps the rim. `yaw` and `pitch` are the aim in
  // the frame of the car, `side` the one of the window and `own` that of the driver.
  const shift = new V();
  function reaching({ eyes, hands: rim, lean, base, out, yaw, pitch, side, own, sill, hold, scale }) {
    const at = (x, y, z) => v.set(x, y, z).divideScalar(scale);
    const inFrame = ([x, y, z]) => [x / scale, y / scale, z / scale];
    aboard({ eyes: inFrame(eyes), hands: rim.map(inFrame), lean });
    const k = smooth(out), near = side === own, i = own > 0 ? 1 : 0;
    // The shoulders turn after the weapon and lean towards the window.
    const twist = 0.52 * max(-1.55, min(1.55, yaw)) * k;
    shift.copy(spot[5]);
    [0.12, 0.45, 0.8, 1].forEach((share, b) =>
      turn[b].premultiply(a4.setFromAxisAngle(axisY, -twist * share)).premultiply(a4.setFromAxisAngle(axisX, (near ? 0.13 : 0.06) * side * share * k)));
    level.setFromAxisAngle(axisY, -max(-1.75, min(1.75, yaw))).multiply(a4.setFromAxisAngle(axisZ, pitch * 0.8));
    turn[5].slerp(level, 0.9 * k);
    turn[4].copy(turn[3]).slerp(turn[5], 0.45);
    chain(1);
    for (const b of bones) turn[b.clavicle].copy(turn[3]);
    chain(1);
    for (const j of [0, 1]) {
      const bone = bones[j];
      target.fromArray(rim[j]).divideScalar(scale);
      pole.set(-0.45, -1, bone.s * 0.6);
      reach(bone.arm, bone.upper, bone.fore, bone.elbow);
      turn[bone.arm + 2].copy(turn[bone.arm + 1]).multiply(a4.setFromAxisAngle(axisZ, 0.3));
    }
    chain(1);
    if (!hold) return;
    const { spec, object, kick, swap } = hold, busy = swap?.share ?? 0, aside = abs(Math.sin(yaw)), ahead = Math.cos(yaw);
    level.setFromAxisAngle(axisY, -yaw).multiply(a4.setFromAxisAngle(axisZ, pitch + kick * spec.kick[0]));
    if (near) from.copy(at(base.x + 0.16 + 0.3 * ahead, sill + 0.1, side * (0.93 + 0.13 * aside)));
    else from.copy(at(base.x + 0.32 + 0.1 * ahead, sill + 0.07, eyes[2] + side * (0.16 + 0.26 * aside)));
    from.add(v.set(-kick * spec.kick[1], 0, 0).applyQuaternion(level));
    // From the lap to the window, and back in front of the chest to change the magazine.
    object.position.copy(at(base.x + 0.24, sill - 0.26, eyes[2] + own * 0.12)).lerp(from, k);
    carried.setFromAxisAngle(axisY, -own * 0.4).multiply(a4.setFromAxisAngle(axisZ, -0.25));
    object.quaternion.slerpQuaternions(carried, level, k);
    if (busy) {
      object.position.lerp(at(base.x + 0.3, sill - 0.12, eyes[2] + 0.03), busy);
      level.setFromAxisAngle(axisY, 0.35).multiply(a4.setFromAxisAngle(axisZ, swap.tilt[1])).multiply(b4.setFromAxisAngle(axisX, swap.tilt[0]));
      object.quaternion.slerp(level, busy);
    }
    fit(hold);
    if (i) grasp(1, hold, 1);
    else {
      // The left hand holds it like the right one does, seen in a mirror.
      const grip = grips[sex][hold.weapon][1], share = 1 - busy;
      if (share > 0.01) {
        palm.set(-grip[0], -grip[1], grip[2], grip[3]).normalize().premultiply(object.quaternion);
        clasp.set(grip[4], grip[5], -grip[6]).applyQuaternion(object.quaternion).add(object.position);
        hand(0);
      }
      if (busy) grasp(1, hold, busy);
    }
    if (busy) grasp(0, hold, busy);
  }

  // Put a hand on the weapon and let the arm follow.
  const palm = new Q(), clasp = new V();
  function hand(i) {
    const bone = bones[i], { s } = bone, wrist = bone.arm + 2;
    // The shoulder follows the hand forward.
    turn[bone.clavicle].copy(turn[3]).multiply(a4.setFromAxisAngle(axisY, s * 0.24)).multiply(a4.setFromAxisAngle(axisX, -s * 0.05));
    spot[bone.clavicle].subVectors(rest[bone.clavicle], rest[3]).applyQuaternion(turn[3]).add(spot[3]);
    spot[bone.arm].subVectors(rest[bone.arm], rest[bone.clavicle]).applyQuaternion(turn[bone.clavicle]).add(spot[bone.clavicle]);
    target.copy(clasp);
    pole.set(-0.3, -1, s * 0.5).applyQuaternion(turn[3]);
    reach(bone.arm, bone.upper, bone.fore, bone.elbow);
    // The forearm takes half of the twist, so the wrist does not pinch.
    const d = bone.fore.dir;
    a4.copy(turn[bone.arm + 1]).invert().multiply(palm);
    const along = (a4.x * d.x + a4.y * d.y + a4.z * d.z) * (a4.w < 0 ? -1 : 1);
    a4.set(d.x * along, d.y * along, d.z * along, abs(a4.w)).normalize();
    turn[bone.arm + 1].multiply(b4.identity().slerp(a4, 0.5));
    turn[wrist].copy(palm);
  }
  // During a reload the left hand is somewhere else than on the weapon.
  function place(i, { weapon, swap, object: { position, quaternion } }) {
    const grip = grips[sex][weapon][i];
    palm.fromArray(grip).normalize().premultiply(quaternion);
    clasp.fromArray(grip, 4);
    if (swap && !i) for (let c = 0; c < 3; c++) clasp.setComponent(c, clasp.getComponent(c) + swap.shift[c]);
    clasp.applyQuaternion(quaternion).add(position);
  }
  function hands(hold) {
    for (const i of [0, 1]) {
      place(i, hold);
      hand(i);
    }
  }
  // Bring a wrist to `target` with the elbow towards `pole`, over the clip.
  function gesture(i, share, wrap = 0) {
    const bone = bones[i], joints = [bone.arm, bone.arm + 1, bone.arm + 2];
    for (const b of joints) second[b].copy(turn[b]);
    reach(bone.arm, bone.upper, bone.fore, bone.elbow);
    turn[bone.arm + 2].copy(turn[bone.arm + 1]).premultiply(a4.setFromAxisAngle(axisY, wrap));
    for (const b of joints) turn[b].slerpQuaternions(second[b], a4.copy(turn[b]), share);
    chain(bone.arm + 1);
  }
  const onChest = (x, y, z) => target.set(x, (y * rest[5].y) / 1.6, z).sub(rest[3]).applyQuaternion(turn[3]).add(spot[3]);
  function folded(share) {
    for (const i of [0, 1]) {
      const { s } = bones[i];
      onChest(s < 0 ? 0.225 : 0.175, s < 0 ? 1.225 : 1.185, -s * 0.105);
      pole.set(0.75, -1, s * 0.75).applyQuaternion(turn[3]);
      gesture(i, share, s * 1.05);
    }
  }
  function listening(share) {
    target.set(0.065, -0.015, -0.125).applyQuaternion(turn[5]).add(spot[5]);
    pole.set(0.7, -0.8, -0.35).applyQuaternion(turn[3]);
    gesture(0, share);
  }
  // A hand that lies on something: `point` is where the fingers go, `palm` what the
  // palm looks at. The forearm takes half of the turn.
  const fingers = new V(), flat = new V(), knuckles = new V();
  function lay(i, point, palm) {
    const bone = bones[i], wrist = bone.arm + 2, { dir: d } = bone.fore;
    reach(bone.arm, bone.upper, bone.fore, bone.elbow);
    fingers.set(...point).normalize();
    flat.set(...palm);
    flat.addScaledVector(fingers, -flat.dot(fingers)).normalize();
    knuckles.copy(down).addScaledVector(d, -down.dot(d)).normalize();
    orient(turn[wrist], d, knuckles, fingers, flat);
    a4.copy(turn[bone.arm + 1]).invert().multiply(turn[wrist]);
    const along = (a4.x * d.x + a4.y * d.y + a4.z * d.z) * (a4.w < 0 ? -1 : 1);
    a4.set(d.x * along, d.y * along, d.z * along, abs(a4.w)).normalize();
    turn[bone.arm + 1].multiply(b4.identity().slerp(a4, 0.5));
  }
  // At ease on a seat, as sitting.js decides. Everything is measured from the middle
  // of the seat below the hips, in the size of this figure.
  const eased = [0, 1].map(() => ({ target: new V(), pole: new V(), point: new V(), palm: new V(), set: false }));
  function seatedAs({ base, legs, arms, aside = 0 }, dt) {
    const on = ([x, y, z]) => target.set(x, y + base, z + aside);
    legs?.forEach(({ ankle, knee, foot }, i) => {
      if (!ankle) return;
      const { thigh, femur, shin, ball } = bones[i], sole = thigh + 2;
      on(ankle);
      pole.set(...knee);
      reach(thigh, femur, shin, axisZ);
      // On the ground a foot is level, in the air it goes with the shin.
      if (foot.free) turn[sole].copy(turn[thigh + 1]).multiply(a4.setFromAxisAngle(axisZ, foot.free));
      else turn[sole].setFromAxisAngle(axisY, foot.turn ?? 0).multiply(a4.setFromAxisAngle(axisZ, foot.tip ?? 0));
      turn[ball].copy(turn[sole]);
    });
    arms.forEach((o, i) => {
      const bone = bones[i], { s } = bone;
      turn[bone.clavicle].copy(turn[3]).multiply(a4.setFromAxisAngle(axisX, -s * (o.raise ?? 0)));
      spot[bone.clavicle].subVectors(rest[bone.clavicle], rest[3]).applyQuaternion(turn[3]).add(spot[3]);
      spot[bone.arm].subVectors(rest[bone.arm], rest[bone.clavicle]).applyQuaternion(turn[bone.clavicle]).add(spot[bone.clavicle]);
      if (o.thigh !== undefined) {
        // On top of the cloth of the leg
        const { thigh } = bone;
        target.lerpVectors(spot[thigh], spot[thigh + 1], o.thigh);
        k.subVectors(spot[thigh + 1], spot[thigh]).normalize();
        g.copy(axisY).addScaledVector(k, -k.y).normalize();
        target.addScaledVector(g, (gown?.lap ?? 0.09) + (o.lift ?? 0.03));
        target.z += o.shift ?? 0;
      } else if (o.head) target.set(...o.head).applyQuaternion(turn[5]).add(spot[5]);
      else on(o.at);
      pole.set(...o.elbow);
      // Another pose, as when somebody sits down beside them, is reached little by little.
      const to = eased[i], share = to.set ? 1 - exp(-dt * 4) : 1;
      to.set = true;
      target.copy(to.target.lerp(target, share));
      pole.copy(to.pole.lerp(pole, share));
      to.point.lerp(v.set(...o.point), share);
      to.palm.lerp(v.set(...(o.palm ?? [0, -1, 0])), share);
      lay(i, to.point, to.palm);
    });
  }
  // Sitting with a hand on each thigh, palms down.
  function onLap() {
    for (const i of [0, 1]) {
      const bone = bones[i], { s } = bone;
      target.lerpVectors(spot[bone.thigh], spot[bone.thigh + 1], 0.58);
      target.y += 0.108;
      pole.set(-0.6, -0.7, s * 0.7);
      gesture(i, 1);
      a4.setFromAxisAngle(bone.fore.dir, -s * 1.3);
      turn[bone.arm + 1].multiply(b4.identity().slerp(a4, 0.5));
      turn[bone.arm + 2].multiply(a4);
    }
  }
  // Wave with the right hand, or throw both arms up. `beat` is in seconds.
  function waving(share, beat) {
    const { s } = bones[1];
    onChest(0.14, 1.72, s * (0.41 + 0.085 * Math.sin(beat * 9.5)));
    pole.set(-0.15, -0.8, s).applyQuaternion(turn[3]);
    gesture(1, share);
  }
  function raised(share, pump) {
    for (const i of [0, 1]) {
      const { s } = bones[i];
      onChest(0.13 - 0.05 * pump, 1.74 + 0.15 * pump, s * (0.36 - 0.05 * pump));
      pole.set(0.25, -0.75, s).applyQuaternion(turn[3]);
      gesture(i, share);
    }
  }
  // Knocked back by a hit, bent over a wound, or dragging a leg: `bend` leans the
  // upper body, more at the top, about an axis on the ground.
  function bend(x, z, angle, from = 1) {
    if (Math.abs(angle) < 1e-4) return;
    for (let b = from; b < 14; b++) {
      const share = b === 1 ? 0.35 : b === 2 ? 0.7 : 1;
      turn[b].premultiply(a4.setFromAxisAngle(v.set(x, 0, z), angle * share));
    }
    chain(1);
  }
  // The leg on the hurt side stays stiff and takes a shorter step.
  function drag(share, phase, i) {
    const bone = bones[i], sway = Math.sin(phase * PI * 2);
    a4.copy(turn[0]);
    turn[bone.thigh].slerp(a4, 0.42 * share);
    turn[bone.thigh + 1].slerp(turn[bone.thigh], 0.7 * share);
    turn[bone.thigh + 2].slerp(a4, 0.5 * share);
    chain(1);
    bend(0, 1, -0.17 * share);
    bend(bone.s, 0, (0.07 + 0.1 * sway) * share);
    // Press a hand on the side.
    onChest(0.135, 1.13, bone.s * 0.135);
    pole.set(-0.45, -0.35, bone.s).applyQuaternion(turn[3]);
    gesture(i, share);
  }
  // A hand that carries something keeps it.
  function overHead(share, busy) {
    for (const i of [0, 1]) {
      if (busy & (1 << i)) continue;
      const { s } = bones[i];
      target.set(-0.035, 0.155, s * 0.088).applyQuaternion(turn[5]).add(spot[5]);
      pole.set(0.75, -0.35, s * 0.9).applyQuaternion(turn[3]);
      gesture(i, share, s * 0.6);
    }
  }
  function behindBack(share) {
    for (const i of [0, 1]) {
      const { s } = bones[i];
      target.set(-0.185, 0.045, s * 0.052).applyQuaternion(turn[0]).add(spot[0]);
      pole.set(-0.7, 0.1, s * 0.75).applyQuaternion(turn[3]);
      gesture(i, share);
    }
  }
  // The stance of a fight and the blows that come from it. `ready` puts the fists up,
  // `guard` hides the face behind them, and `punch`, `kick`, `butt` and `grab` go from
  // 0 to 1 at the impact and back. `back` is the moment before, when the arm or the
  // knee is drawn. The weapon in the right hand goes along.
  function boxing({ kind, ready, guard, punch, kick, butt, grab, back, side }, busy, long) {
    const free = (i) => !(busy & (1 << i));
    let i = side > 0 ? 1 : 0;
    if (!free(i) && free(1 - i)) i = 1 - i;
    const hits = punch + butt, s = bones[i].s, foot = kind === 'kick', drawn = foot ? 0 : back;
    const twist = s * (0.62 * hits - 0.32 * drawn - 0.35 * kick);
    if (abs(twist) > 0.002) {
      [0.2, 0.5, 0.8, 1].forEach((share, b) => turn[b].premultiply(a4.setFromAxisAngle(axisY, twist * share)));
      // The eyes stay on the other one.
      turn[4].premultiply(a4.setFromAxisAngle(axisY, twist * 0.4));
      for (let b = 6; b < 14; b++) turn[b].premultiply(a4.setFromAxisAngle(axisY, twist));
      chain(1);
    }
    bend(0, 1, -0.05 * guard - 0.12 * hits - 0.2 * grab + 0.3 * kick);
    turn[5].multiply(a4.setFromAxisAngle(axisZ, 0.14 * ready - 0.12 * guard));
    if (foot) {
      const bone = bones[i], sole = bone.thigh + 2;
      // From the ground to the raised knee and then straight ahead.
      v.set(0.12, 0.62, bone.s * 0.09);
      target.copy(spot[sole]).lerp(v, max(back, smooth(kick * 2.2)));
      target.lerp(v.set(0.86, 0.94, bone.s * 0.02), smooth(kick * 1.6 - 0.6));
      pole.set(1, 0.9, bone.s * 0.15);
      reach(bone.thigh, bone.femur, bone.shin, axisZ);
      turn[sole].setFromAxisAngle(axisZ, 0.75 * kick + 0.1);
      turn[bone.ball].copy(turn[sole]);
      chain(1);
    }
    for (const j of [0, 1]) {
      if (!free(j) || (long && j)) continue;
      const own = bones[j].s, own1 = j === i;
      // In front of the chin, a little lower on the side that waits.
      target.copy(before(0.33 - 0.09 * guard, (own1 ? 1.45 : 1.5) + 0.2 * guard, own * (0.14 - 0.055 * guard)));
      if (own1) {
        if (drawn) target.lerp(kind === 'butt' ? before(0.03, 1.86, own * 0.26) : before(0.1, 1.36, own * 0.25), drawn);
        if (punch) target.lerp(before(0.78, 1.5, own * 0.03), punch);
        if (butt) target.lerp(before(0.6, 1.5, own * 0.02), butt);
      }
      if (grab) target.lerp(before(0.6, 1.42, own * 0.17), grab);
      pole.set(-0.25, -1, own * (0.42 - 0.22 * guard + 0.5 * punch * +own1)).applyQuaternion(turn[3]);
      gesture(j, smooth(max(ready, guard, own1 ? max(hits, drawn) : 0, grab)));
    }
  }
  const spare = new V();
  // Straight ahead of the chest, however it is bent or turned.
  const before = (x, y, z) => spare.set(x, (y * rest[5].y) / 1.6, z).sub(rest[3]).add(spot[3]);
  // Both hands on the wrists of whoever stands in front, or one on their arm.
  function holding(both, one) {
    for (const i of [0, 1]) {
      const { s } = bones[i], share = i ? max(both, one) : both;
      if (share < 0.01) continue;
      const k = i ? one / max(0.01, both + one) : 0;
      onChest(0.36 + 0.03 * k, 0.99 + 0.16 * k, s * (0.09 - 0.02 * k));
      pole.set(-0.35, -1, s * 0.55).applyQuaternion(turn[3]);
      gesture(i, share);
    }
  }
  const middle = new V(), along = new V();
  function shackle({ children: [left, right, chainLink] }) {
    [left, right].forEach((o, i) => {
      const bone = bones[i], wrist = bone.arm + 2;
      o.position.copy(spot[wrist]).addScaledVector(along.copy(bone.fore.dir).applyQuaternion(turn[bone.arm + 1]), -0.012);
      o.quaternion.setFromUnitVectors(axisZ, along);
    });
    along.subVectors(right.position, left.position);
    const gap = along.length() || 1;
    chainLink.position.copy(middle.addVectors(left.position, right.position).multiplyScalar(0.5));
    chainLink.quaternion.setFromUnitVectors(axisY, along.divideScalar(gap));
    chainLink.scale.y = max(0.01, gap - 0.05);
  }
  // One hand on the weapon, from the pose of the clip at 0 to the grip at 1.
  function grasp(i, hold, share) {
    if (share < 0.01) return;
    const { clavicle, arm: upper } = bones[i], joints = [clavicle, upper, upper + 1, upper + 2];
    for (const b of joints) second[b].copy(turn[b]);
    place(i, hold);
    hand(i);
    if (share > 0.99) return;
    for (const b of joints) turn[b].slerpQuaternions(second[b], a4.copy(turn[b]), share);
    chain(clavicle);
  }
  // Raise the weapon to the eye, or carry it low, over the walking clip or over
  // the pose on a board. Low, a short one hangs from the right hand, which keeps
  // swinging with the steps, and a long one lies across the chest.
  const level = new Q(), carried = new Q(), from = new V();
  function armed(hold, share, riding, fight) {
    const { spec, object, kick, short, single } = hold, up = smooth(hold.raise), pitch = hold.pitch * up;
    const twist = spec.twist * (0.4 + 0.6 * up), firm = short ? up : 0.35 + 0.65 * up;
    [0, 0.35, 0.7, 1].forEach((k, b) => {
      if (b) turn[b].slerp(a4.setFromAxisAngle(axisY, -twist * k).multiply(b4.setFromAxisAngle(axisZ, (pitch * 0.5 - 0.05) * k)), 0.86 * share * firm * (riding ? k : 1));
    });
    level.setFromAxisAngle(axisY, -0.06 * up).multiply(a4.setFromAxisAngle(axisZ, pitch * 0.82 - 0.07 * (1 - up)));
    turn[5].slerp(level.multiply(a4.setFromAxisAngle(axisX, spec.lean * up)), share * up);
    turn[4].copy(turn[3]).slerp(turn[5], 0.5);
    chain(1);
    const sight = eyeLevel(sex);
    from.set(sight.x, sight.y, 0).sub(rest[5]).applyQuaternion(turn[5]).add(spot[5]);
    level.setFromAxisAngle(axisZ, pitch + kick * spec.kick[0]);
    from.add(v.set(spec.aim[0] - kick * spec.kick[1], -spec.sight - spec.aim[1], spec.aim[2]).applyQuaternion(level));
    if (short) {
      const grip = grips[sex][hold.weapon][1], wrist = bones[1].arm + 2;
      carried.copy(turn[wrist]).multiply(a4.fromArray(grip).normalize().invert());
      v.fromArray(grip, 4).applyQuaternion(carried).negate().add(spot[wrist]);
    } else {
      v.fromArray(spec.ready);
      v.y *= rest[5].y / 1.6;
      v.sub(rest[3]).applyQuaternion(turn[3]).add(spot[3]);
      carried.setFromAxisAngle(axisY, spec.yaw).multiply(a4.setFromAxisAngle(axisZ, -spec.dip));
      if (riding) carried.premultiply(turn[3]);
    }
    object.position.lerpVectors(v, from, up);
    object.quaternion.slerpQuaternions(carried, level, up);
    const thrust = (fight?.butt ?? 0) + 0.35 * (fight?.kind === 'butt' ? fight.back : 0) + 0.3 * (fight?.guard ?? 0);
    if (thrust && !short) {
      // Across the chest and away from it, with both hands.
      v.set(0.14 + 0.34 * (fight.butt + 0.3 * fight.guard) - 0.1 * fight.back, 1.3 + 0.12 * thrust, 0.12);
      v.y *= rest[5].y / 1.6;
      v.sub(rest[3]).add(spot[3]);
      level.setFromAxisAngle(axisY, 1.15).multiply(a4.setFromAxisAngle(axisZ, 0.75));
      object.position.lerp(v, min(1, thrust));
      object.quaternion.slerp(level, min(1, thrust));
    }
    const { swap } = hold, busy = swap?.share ?? 0;
    if (busy) {
      // In front of the chest, turned so that the left hand gets at the magazine.
      v.set(short ? 0.33 : 0.2, (short ? 1.33 : 1.2) + (hold.high ?? 0), short ? 0.03 : 0.1);
      v.y *= rest[5].y / 1.6;
      v.sub(rest[3]).applyQuaternion(turn[3]).add(spot[3]);
      object.position.lerp(v, busy);
      level.setFromAxisAngle(axisY, short ? 0.35 : 0.5).multiply(a4.setFromAxisAngle(axisZ, swap.tilt[1])).multiply(b4.setFromAxisAngle(axisX, swap.tilt[0]));
      if (riding) level.premultiply(turn[3]);
      object.quaternion.slerp(level, busy);
    }
    fit(hold);
    if (!short) return hands(hold);
    grasp(1, hold, min(1, (busy + up) * 4));
    grasp(0, hold, max(busy, single ? 0 : smooth((up - 0.3) / 0.7)));
  }
  // The magazine goes with the hand that brings it.
  function fit({ swap, box, object }) {
    if (!box) return;
    box.visible = !!swap?.magazine;
    if (!box.visible) return;
    box.position.fromArray(swap.magazine).applyQuaternion(object.quaternion).add(object.position);
    box.quaternion.copy(object.quaternion);
  }
  // First person: the weapon is already in place in front of the eyes.
  function sighted(hold) {
    const sight = eyeLevel(sex), { spec } = hold;
    turn[0].setFromAxisAngle(axisY, -spec.twist);
    for (let b = 1; b < root; b++) turn[b].copy(turn[0]);
    spot[0].set(0, 0, 0);
    chain(1);
    mid.set(sight.x, sight.y, 0).sub(rest[5]).applyQuaternion(turn[5]).add(spot[5]);
    for (const p of spot) p.sub(mid);
    fit(hold);
    if (!hold.single || hold.swap?.share > 0.02) return hands(hold);
    // The left hand is on the wheel of the car, out of sight.
    grasp(1, hold, 1);
    const { arm: upper, upper: long, fore, elbow, clavicle } = bones[0];
    turn[clavicle].copy(turn[3]);
    chain(clavicle);
    target.set(-0.1, -0.75, -0.3);
    pole.set(-1, -0.4, -0.4);
    reach(upper, long, fore, elbow);
    turn[upper + 2].copy(turn[upper + 1]);
  }

  // Turn a hand about the forearm, half of it in the forearm itself, and bend the wrist.
  function clench(i, roll, bent) {
    const bone = bones[i], { s, fore } = bone;
    a4.setFromAxisAngle(fore.dir, -s * roll);
    turn[bone.arm + 1].multiply(b4.identity().slerp(a4, 0.5));
    turn[bone.arm + 2].multiply(a4).multiply(b4.setFromAxisAngle(axisX, s * bent));
  }
  // First person with empty hands: the same fists, seen from the eyes.
  function fists({ ready, guard, punch, back, kind, side, grab, sway = 0 }) {
    const i = side > 0 ? 1 : 0, own = bones[i].s, drawn = kind === 'punch' ? back : 0;
    const twist = own * (0.5 * punch - 0.2 * drawn);
    turn[0].identity();
    for (let b = 1; b < root; b++) turn[b].setFromAxisAngle(axisY, b < 4 || b > 5 && b < 14 ? twist : 0);
    spot[0].set(0, 0, 0);
    chain(1);
    const sight = eyeLevel(sex);
    mid.set(sight.x, sight.y, 0).sub(rest[5]).applyQuaternion(turn[5]).add(spot[5]);
    for (const p of spot) p.sub(mid);
    for (const j of [0, 1]) {
      const s = bones[j].s, mine = j === i, up = max(ready, guard);
      target.set(0.37 - 0.05 * guard, -0.6 + 0.43 * up + 0.07 * guard + sway * (mine ? 1 : -1), s * (0.17 - 0.05 * guard));
      if (mine) {
        target.lerp(spare.set(0.24, -0.25, s * 0.22), drawn);
        target.lerp(spare.set(0.66, -0.1, s * 0.05), punch);
      }
      target.lerp(spare.set(0.58, -0.2, s * 0.17), grab);
      pole.set(-0.3, -1, s * 0.6);
      gesture(j, 1);
      clench(j, 1.6, -0.62 + 0.25 * punch * +mine);
    }
  }

  // Hand over hand on a ladder or a downpipe, `high` metres above its foot. The
  // hands and the opposite feet take turns, and each one stays on its rung, one
  // every 0.3 m, while the body goes past it.
  function rungs({ high, scale, pipe, away }) {
    [0.03, 0, -0.03, -0.05, 0.16, 0.34].forEach((angle, b) => turn[b].setFromAxisAngle(axisZ, angle));
    const sway = Math.sin((high / 0.6) * 2 * PI);
    spot[0].copy(rest[0]);
    spot[0].x += away / scale - 0.36;
    spot[0].y -= 0.12;
    spot[0].z += 0.025 * sway;
    chain(1);
    const hold = (i) => {
      const f = (((high / 0.6 + i / 2) % 1) + 1) % 1, swing = f < 0.5 ? 0 : (f - 0.5) * 2;
      return { rise: f < 0.5 ? 0.15 - 0.6 * f : 0.3 * smooth(swing) - 0.15, back: 0.09 * Math.sin(swing * PI) };
    };
    bones.forEach((bone, i) => {
      const { s } = bone, up = hold(i), low = hold(1 - i);
      turn[bone.clavicle].copy(turn[3]).multiply(a4.setFromAxisAngle(axisX, -s * 0.3));
      spot[bone.clavicle].subVectors(rest[bone.clavicle], rest[3]).applyQuaternion(turn[3]).add(spot[3]);
      spot[bone.arm].subVectors(rest[bone.arm], rest[bone.clavicle]).applyQuaternion(turn[bone.clavicle]).add(spot[bone.clavicle]);
      target.set(away - 0.075 - up.back, 1.47 + up.rise, s * (pipe ? 0.045 : 0.16)).divideScalar(scale);
      pole.set(-0.35, -1, s * 0.75);
      reach(bone.arm, bone.upper, bone.fore, bone.elbow);
      turn[bone.arm + 2].copy(turn[bone.arm + 1]).multiply(a4.setFromAxisAngle(axisZ, -0.35));
      target.set(away - 0.12 - low.back, max(low.rise + 0.1, 0.09 - high), s * (pipe ? 0.12 : 0.13)).divideScalar(scale);
      pole.set(1, 0.25, s * 0.55);
      reach(bone.thigh, bone.femur, bone.shin, axisZ);
      turn[bone.thigh + 2].setFromAxisAngle(axisZ, 0.12);
      turn[bone.ball].copy(turn[bone.thigh + 2]);
    });
  }

  let phase = 0, pace = 0, clock = 0;
  return (state, dt) => {
    const { mode = 'walk', v: speed = 0, t = 0, scale = 1, seed = 0, item, down: fallen = 0, arms = 0, grip = 0, seated = 0, still, talk = 0, formal, gaze = 0, tilt = 0, lean = 0, call = 0, fold = 0, wave = 0, cheer = 0, dance = 0, pump = 0, hop = 0, beat = 0, air = 0, dip = 0 } = state;
    if (mode === 'aboard') aboard(state);
    else if (mode === 'wheel') reaching(state);
    else if (mode === 'sighted') state.hold ? sighted(state.hold) : fists(state.fight);
    else if (mode === 'window') {
      leaning(state);
      if (state.hold) armed(state.hold, state.up, true);
    }
    else if (mode === 'rungs') rungs(state);
    else if (mode === 'driver') {
      driven(grip, seated);
      if (state.sit) seatedAs(state.sit, dt);
      else if (state.lap) onLap();
      if (state.hold) armed(state.hold, 1, true);
    } else {
      const groove = item === 'dance' ? 1 : smooth(dance);
      const rate = still ? 0 : abs(speed) / scale;
      pace += (rate - pace) * (still ? 1 : 1 - exp(-dt * 9));
      const go = smooth((pace - 0.05) / 0.75), jog = smooth((pace - 1.5) / 5.2) , sprint = smooth((pace - 5.6) / 3.2);
      const walk = clips[formal ? 'Walk_Formal_Loop' : 'Walk_Loop'], run = clips.Jog_Fwd_Loop, dash = clips.Sprint_Loop;
      const stride = (walk.stride * (1 - jog) + run.stride * jog) * (1 - sprint) + dash.stride * sprint;
      phase += ((speed / scale) * dt) / stride;
      clock = still ? 0 : t;
      step.set(0, 0, 0);
      for (const q of local) q.set(0, 0, 0, 0);
      const idle = clips.Idle_Loop, chat = clips.Idle_Talking_Loop, song = clips.Dance_Loop;
      if (groove < 1) sample(idle, clock / idle.length + seed * 0.381, 1, 1, step);
      // Players who dance together keep the same beat.
      if (groove > 0) sample(song, clock / song.length + (dance ? 0 : seed * 0.381), groove, 1, step);
      if (talk > 0 && !groove) sample(chat, clock / chat.length + seed * 0.381, talk, 1, step);
      if (go > 0) {
        const at = phase + seed * 0.149;
        sample(walk, at + walk.lead, go, 1, step);
        if (jog > 0) sample(run, at + run.lead, go * jog, 1, step);
        if (sprint > 0) sample(dash, at + dash.lead, go * sprint, 1, step);
      }
      // The clips were made for broader shoulders.
      for (const b of bones) local[b.arm].normalize().premultiply(a4.setFromAxisAngle(axisX, b.s * 0.11));
      for (let b = 0; b < root; b++) {
        local[b].normalize();
        if (parents[b] < 0) turn[b].copy(local[b]);
        else turn[b].multiplyQuaternions(turn[parents[b]], local[b]);
      }
      // Look ahead rather than at the ground.
      const lift = go * (1 - 0.35 * jog);
      turn[4].multiply(a4.setFromAxisAngle(axisZ, 0.08 * lift));
      turn[5].multiply(a4.setFromAxisAngle(axisZ, 0.2 * lift));
      spot[0].copy(rest[0]).add(step);
      chain(1);
      if (state.nod) {
        turn[4].multiply(a4.setFromAxisAngle(axisZ, state.nod * 0.4));
        turn[5].multiply(a4.setFromAxisAngle(axisZ, state.nod));
        spot[5].subVectors(rest[5], rest[4]).applyQuaternion(turn[4]).add(spot[4]);
      }
      // The idle clips stand ready for a fight. Keep their breathing, but let
      // the arms hang and bring the feet together. A fall leaves the clip.
      const { fight } = state, calm = (1 - groove) * (1 - go) * (1 - 0.85 * smooth(fight?.ready ?? 0));
      if (fallen || calm > 0.01) {
        for (let b = 0; b < root; b++) second[b].copy(turn[b]);
        pelvis.copy(spot[0]);
        driven(0, 0, 0.03 * (1 - fallen));
        const w = max(calm, smooth(fallen * 2.6));
        for (let b = 0; b < root; b++) {
          let share = fallen ? 1 : b > 13 ? 1 : b > 5 ? 0.88 - 0.33 * talk : 0.72;
          share += (1 - share) * lean;
          turn[b].slerpQuaternions(second[b], a4.copy(turn[b]), w * share);
        }
        spot[0].lerpVectors(pelvis, target.copy(spot[0]), w);
        chain(1);
      }
      // A jump leaves the walking clip, and the landing bends the knees.
      const bound = fallen ? 0 : max(smooth(air), dip * (1 - 0.55 * go));
      if (bound > 0.005) {
        for (let b = 0; b < root; b++) second[b].copy(turn[b]);
        pelvis.copy(spot[0]);
        driven(0, 0);
        for (let b = 0; b < root; b++)
          turn[b].slerpQuaternions(second[b], a4.copy(turn[b]), bound * (b > 13 ? 1 : b > 5 ? 0.85 : 0.7));
        spot[0].lerpVectors(pelvis, target.copy(spot[0]), bound);
        chain(1);
      }
      // Turn the head towards someone, or down at a screen.
      if ((gaze || tilt) && !fallen) {
        turn[4].premultiply(a4.setFromAxisAngle(axisY, gaze * 0.42)).multiply(b4.setFromAxisAngle(axisZ, tilt * 0.4));
        turn[5].premultiply(a4.setFromAxisAngle(axisY, gaze)).multiply(b4.setFromAxisAngle(axisZ, tilt));
        spot[5].subVectors(rest[5], rest[4]).applyQuaternion(turn[4]).add(spot[4]);
      }
      const { woe } = state;
      if (woe?.jolt) bend(-Math.sin(woe.from), Math.cos(woe.from), 0.42 * woe.jolt);
      const limp = woe ? woe.limp * (1 - woe.duck) * (1 - woe.cuffs) * (1 - smooth(state.hold?.raise ?? 0)) : 0;
      if (limp > 0.01) drag(limp, go > 0.05 ? phase + seed * 0.149 : 0.5, arms & 2 || state.hold ? 0 : 1);
      if (woe?.cuffs > 0.01) bend(0, 1, -0.09 * woe.cuffs);
      if (arms & 1) arm(0, false, grip);
      if (arms & 2) arm(1, false, grip);
      if (woe) {
        const over = smooth(max(woe.duck, woe.cover));
        if (over > 0.01) overHead(over, arms);
        if (woe.cuffs > 0.01) behindBack(smooth(woe.cuffs));
        if (woe.clasp > 0.01 || woe.lead > 0.01) holding(woe.clasp, woe.lead);
      }
      if (call && !fallen) listening(smooth(call));
      if (fold && !fallen) folded(smooth(fold));
      if (cheer && !fallen) raised(smooth(cheer), pump);
      if (wave && !fallen) waving(smooth(wave), beat);
      if (fight && !fallen) boxing(fight, arms, state.hold ? !state.hold.short : undefined);
      if (state.hold) armed(state.hold, 1 - smooth(fallen * 3), false, fallen ? null : fight);
      if (go < 1 || dip || fallen || limp) {
        let low = Infinity;
        for (const [b, clear] of contacts) low = min(low, spot[b].y - (b === 16 || b === 19 ? rest[b].y : clear));
        if (low < 0 || !fallen) for (const p of spot) p.y -= low * (fallen ? 1 : max(1 - go, dip, limp) * (1 - smooth(air)));
      }
      if (hop) for (const p of spot) p.y += hop;
      if (state.irons) shackle(state.irons);
    }
    // Not every pose moves the toes along with the foot, and bare feet show it.
    for (const { ball, thigh } of bones)
      spot[ball].subVectors(rest[ball], rest[thigh + 2]).applyQuaternion(turn[thigh + 2]).add(spot[thigh + 2]);
    const out = rig.boneMatrices;
    for (let b = 0; b < root; b++) {
      m.makeRotationFromQuaternion(turn[b]);
      const e = m.elements, r = rest[b], p = spot[b];
      e[12] = p.x - e[0] * r.x - e[4] * r.y - e[8] * r.z;
      e[13] = p.y - e[1] * r.x - e[5] * r.y - e[9] * r.z;
      e[14] = p.z - e[2] * r.x - e[6] * r.y - e[10] * r.z;
      for (let i = 0; i < 12; i++) e[i] *= span;
      m.toArray(out, b * 16);
    }
    m.makeScale(span, span, span).toArray(out, root * 16);
    if (gown?.on) {
      // Whoever sits has something below, as wide as a saddle or a whole seat.
      const sits = state.sit || mode === 'aboard' || mode === 'wheel' || (mode === 'driver' && seated > 0.3), { y, x } = spot[0];
      const under = state.cushion ?? (sits ? { y: y - 0.1, front: x + 0.36, wide: seated === 0.5 ? 0.13 : 9 } : null);
      gown.cloth.move(out, under, dt, gown.push);
    }
    rig.dirty = true;
    // Anything carried stays upright in the hand.
    for (const { object, s, x = 0, y = 0, z = 0 } of state.carry ?? []) {
      const hand = s < 0 ? 9 : 13;
      object.position.set(0.004, -0.045, s * 0.085).applyQuaternion(turn[hand]).add(spot[hand]);
      object.position.x += x;
      object.position.y += y;
      object.position.z += z;
    }
  };
}
export { dyed };
export const eyeShift = (color) => Math.round((pack?.eyes[color]?.[0] ?? 0) * 65535);
