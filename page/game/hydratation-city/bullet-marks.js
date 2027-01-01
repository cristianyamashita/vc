// The holes that shots leave in walls, doors, furniture, windows and vehicles.
// Each one is laid on the surface as it is drawn, stays for a few minutes and is
// then forgotten. Everybody draws their own from the shots of the world, so
// nothing is saved or sent.
import * as T from 'three';
import { together, visit } from './addresses.js';
import { bank, height, random, waterLevel, waterOver } from './world.js';

const { PI, abs, cos, hypot, max, min, sin } = Math;
export const most = 140;
// In ticks: three minutes, the last fifteen seconds fading away
export const lasts = 5400, fades = 450;
const kinds = { plaster: 0, wood: 1, metal: 2, glass: 3, scorch: 4 };
const sizes = { pistol: 1, revolver: 1.25, machineGun: 1.1, sniper: 1.5 };
const across = { plaster: 0.2, wood: 0.19, metal: 0.13, glass: 0.46 };

// Five kinds side by side, two of each
const cell = 256;
function drawings() {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d'), rng = random(411);
  canvas.width = cell * 5;
  canvas.height = cell * 2;
  const ragged = (r, rough, points = 26) => {
    c.beginPath();
    for (let i = 0; i < points; i++) {
      const a = (i / points) * 2 * PI, d = r * (1 - rough / 2 + rough * rng());
      c.lineTo(cos(a) * d, sin(a) * d);
    }
    c.closePath();
    c.fill();
  };
  const soft = (r, stops) => {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    for (const [at, color] of stops) g.addColorStop(at, color);
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, r, 0, 2 * PI);
    c.fill();
  };
  const crack = (a, from, to, wide, color) => {
    c.strokeStyle = color;
    c.lineWidth = wide;
    c.beginPath();
    c.moveTo(cos(a) * from, sin(a) * from);
    for (let r = from; r < to; r += 10) c.lineTo(cos((a += (rng() - 0.5) * 0.16)) * r, sin(a) * r);
    c.stroke();
  };
  const hole = (r) => {
    soft(r * 1.9, [[0, '#000'], [0.5, '#0b0a09'], [1, '#0b0a0900']]);
    c.fillStyle = '#050505';
    ragged(r, 0.2);
  };
  const paint = [
    () => {
      soft(118, [[0, '#4a453e88'], [0.45, '#6b645a40'], [1, '#6b645a00']]);
      c.fillStyle = '#d9d3c6';
      ragged(56, 0.5);
      c.fillStyle = '#a49c8e';
      ragged(42, 0.5);
      for (let i = 0; i < 5; i++) crack(rng() * 7, 30, 62 + rng() * 44, 2, '#3f3a34aa');
      hole(22);
    },
    () => {
      soft(80, [[0, '#2a1a0faa'], [1, '#2a1a0f00']]);
      // Splinters along the grain
      for (let i = 0; i < 26; i++) {
        c.fillStyle = ['#e2bd8a', '#c99a63', '#f0d3a6', '#7a4d2a'][i % 4];
        const x = (rng() - 0.5) * 52, long = 26 + rng() * 74;
        c.beginPath();
        c.moveTo(x - 3 - rng() * 3, 0);
        c.lineTo(x + (rng() - 0.5) * 12, (i % 2 ? 1 : -1) * long);
        c.lineTo(x + 3 + rng() * 3, 0);
        c.fill();
      }
      hole(25);
    },
    () => {
      soft(110, [[0, '#17181a99'], [0.5, '#17181a44'], [1, '#17181a00']]);
      c.fillStyle = '#c9ced1';
      ragged(62, 0.35);
      c.fillStyle = '#80888d';
      ragged(50, 0.25);
      hole(32);
    },
    () => {
      soft(46, [[0, '#f4fbffee'], [0.6, '#eaf6fbaa'], [1, '#eaf6fb00']]);
      for (let i = 0; i < 17; i++) crack((i / 17) * 2 * PI + rng() * 0.25, 10, 60 + rng() * 64, 1 + rng() * 1.6, '#f6fcffdd');
      for (const r of [30, 52, 78]) for (let i = 0; i < 9; i++) {
        const a = rng() * 7;
        c.strokeStyle = '#eef9ff99';
        c.lineWidth = 1.2;
        c.beginPath();
        c.arc(0, 0, r + rng() * 9, a, a + 0.25 + rng() * 0.45);
        c.stroke();
      }
      hole(9);
    },
    () => {
      soft(112, [[0, '#0a0908f0'], [0.3, '#12100ed0'], [0.65, '#1d1a1766'], [1, '#1d1a1700']]);
      // Soot, thrown outwards
      for (let i = 0; i < 60; i++) {
        const a = rng() * 2 * PI, r = 22 + rng() * 66;
        c.save();
        c.rotate(a);
        c.translate(r, 0);
        c.scale(1.5 + rng(), 0.55);
        soft(9 + rng() * 11, [[0, '#0d0b0a48'], [1, '#0d0b0a00']]);
        c.restore();
      }
      // The broken middle
      c.fillStyle = '#5b554c';
      ragged(27, 0.6);
      c.fillStyle = '#26221e';
      ragged(21, 0.6);
      for (let i = 0; i < 11; i++) crack((i / 11) * 2 * PI + rng() * 0.4, 16, 44 + rng() * 46, 1.6, '#050403cc');
    },
  ];
  paint.forEach((draw, i) => {
    for (const j of [0, 1]) {
      c.save();
      c.beginPath();
      c.rect(i * cell, j * cell, cell, cell);
      c.clip();
      c.translate((i + 0.5) * cell, (j + 0.5) * cell);
      draw();
      c.restore();
    }
  });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// ------------------------------------------------------------ The surface hit
const ray = new T.Raycaster(), dummy = new T.Mesh(), whole = new T.Matrix4(), one = new T.Matrix4(), ball = new T.Sphere();
const isGlass = (m) => m.isMeshStandardMaterial && m.transparent && m.opacity <= 0.6;
// Shadows, glows, smoke and signs of light are not things.
const thing = (m) => m.visible && (!(m.transparent && !m.depthWrite) || isGlass(m)) && (!m.isShaderMaterial || !m.transparent);
const passes = (center, r2, from, to) => {
  const { origin: o, direction: d } = ray.ray, x = center.x - o.x, y = center.y - o.y, z = center.z - o.z;
  const along = max(from, min(to, x * d.x + y * d.y + z * d.z));
  return (x - d.x * along) ** 2 + (y - d.y * along) ** 2 + (z - d.z * along) ** 2 <= r2;
};
// Whether that stretch of the line, once in the space of a shape, goes through a box
const near3 = new T.Vector3(), along3 = new T.Vector3(), back = new T.Matrix4();
function enter(matrix, from, to) {
  const { origin, direction } = ray.ray;
  back.copy(matrix).invert();
  near3.copy(origin).addScaledVector(direction, from).applyMatrix4(back);
  along3.copy(origin).addScaledVector(direction, to).applyMatrix4(back).sub(near3);
}
function slab(start, along, low, high, span) {
  if (abs(along) < 1e-9) return start >= low - 1e-4 && start <= high + 1e-4;
  const a = (low - 1e-4 - start) / along, b = (high + 1e-4 - start) / along;
  span[0] = max(span[0], min(a, b));
  span[1] = min(span[1], max(a, b));
  return span[0] <= span[1];
}
const span = [0, 1];
function crosses(x0, y0, z0, x1, y1, z1) {
  span[0] = 0;
  span[1] = 1;
  return slab(near3.x, along3.x, x0, x1, span) && slab(near3.y, along3.y, y0, y1, span) && slab(near3.z, along3.z, z0, z1, span);
}
// The boxes around every few triangles of a large shape
const portion = 96 * 3, boxesOf = new WeakMap();
const cornersOf = (geometry) => (geometry.index ?? geometry.attributes.position).count;
function boxes(geometry) {
  const { index, attributes: { position } } = geometry, count = cornersOf(geometry), known = boxesOf.get(geometry);
  if (known?.position === position && known.version === position.version && known.count === count) return known.list;
  const list = new Float32Array(Math.ceil(count / portion) * 6);
  for (let n = 0, k = 0; n < count; n += portion, k += 6) {
    list.fill(Infinity, k, k + 3);
    list.fill(-Infinity, k + 3, k + 6);
    for (let i = n; i < min(count, n + portion); i++) {
      const v = index ? index.getX(i) : i;
      for (let j = 0; j < 3; j++) {
        const value = j ? (j === 1 ? position.getY(v) : position.getZ(v)) : position.getX(v);
        if (value < list[k + j]) list[k + j] = value;
        if (value > list[k + 3 + j]) list[k + 3 + j] = value;
      }
    }
  }
  boxesOf.set(geometry, { position, version: position.version, count, list });
  return list;
}
// Where each piece of a group is and how large, [x, y, z, radius] one after the
// other, for as long as none of them moves.
const layouts = new WeakMap();
function layoutOf(o) {
  const { array, version } = o.instanceMatrix, known = layouts.get(o);
  if (known?.version === version && known.count === o.count) return known.list;
  const list = known?.list.length === o.count * 4 ? known.list : new Float32Array(o.count * 4);
  const { center, radius } = o.geometry.boundingSphere, e = o.matrixWorld.elements;
  const reach = (radius + center.length()) * Math.sqrt(max(e[0] ** 2 + e[1] ** 2 + e[2] ** 2, e[8] ** 2 + e[9] ** 2 + e[10] ** 2));
  for (let i = 0, k = 0, n = 0; i < o.count; i++, k += 16) {
    const x = array[k + 12], y = array[k + 13], z = array[k + 14];
    let size = 0;
    for (let j = 0; j < 11; j++) size += array[k + j] * array[k + j];
    list[n++] = e[0] * x + e[4] * y + e[8] * z + e[12];
    list[n++] = e[1] * x + e[5] * y + e[9] * z + e[13];
    list[n++] = e[2] * x + e[6] * y + e[10] * z + e[14];
    list[n++] = Math.sqrt(size) * reach;
  }
  layouts.set(o, { version, count: o.count, list });
  return list;
}
// The land of a whole district is not searched, see `ground`.
const isLand = (geometry) => cornersOf(geometry) >= 240000;
const isLarge = (geometry) => !!geometry.attributes.position && cornersOf(geometry) > portion * 8 && !isLand(geometry);
// Measures them beforehand, a little in every frame while a weapon is out, so
// that the first shot does not have to.
let ahead = [], rest = 0;
function prepare(scene) {
  if (!ahead.length) {
    if (--rest > 0) return;
    rest = 60;
    const visit = (o) => {
      if (!o.visible) return;
      if (o.isMesh && !o.userData.bullets && !o.userData.pose && (o.isInstancedMesh ? o.count : isLarge(o.geometry))) ahead.push(o);
      for (const child of o.children) visit(child);
    };
    visit(scene);
  }
  for (const end = performance.now() + 0.8; ahead.length && performance.now() < end; ) {
    const o = ahead.pop(), { geometry } = o;
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    if (!o.isInstancedMesh) {
      boxes(geometry);
      continue;
    }
    if (!o.boundingSphere) o.computeBoundingSphere();
    layoutOf(o);
  }
}
// All that the line meets between `from` and `to`, closest first, and glass on
// the way there. Each group of equal pieces is searched piece by piece, with
// little more than a distance for those that are elsewhere.
function meets(scene, from, to) {
  const hits = [], found = [];
  const test = (o, geometry, matrix, start, instance) => {
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const { min: low, max: high } = geometry.boundingBox;
    enter(matrix, start, to);
    if (!crosses(low.x, low.y, low.z, high.x, high.y, high.z)) return;
    dummy.geometry = geometry;
    dummy.material = o.material;
    dummy.matrixWorld.copy(matrix);
    found.length = 0;
    if (isLarge(geometry)) {
      const { start: first, count } = geometry.drawRange, list = boxes(geometry), drawn = first + count;
      for (let k = 0; k < list.length; k += 6) {
        if (!crosses(list[k], list[k + 1], list[k + 2], list[k + 3], list[k + 4], list[k + 5])) continue;
        const n = (k / 6) * portion;
        if (n >= drawn) break;
        geometry.setDrawRange(n, min(portion, drawn - n));
        dummy.raycast(ray, found);
      }
      geometry.setDrawRange(first, count);
    } else dummy.raycast(ray, found);
    for (const { distance, point, face } of found) {
      const material = Array.isArray(o.material) ? o.material[face.materialIndex] : o.material, glass = isGlass(material);
      if (!thing(material) || (!glass && distance < from)) continue;
      hits.push({ distance, point, material, glass, object: o, instance, normal: face.normal.clone().transformDirection(matrix) });
    }
  };
  const search = (o) => {
    if (!o.visible || o.userData.pose || o.userData.bullets || o.userData.foliage) return;
    if (o.isMesh && !o.isSkinnedMesh && o.geometry.attributes.position && (Array.isArray(o.material) || thing(o.material))) {
      const { geometry } = o, start = !Array.isArray(o.material) && isGlass(o.material) ? 0.3 : from;
      if (!geometry.boundingSphere) geometry.computeBoundingSphere();
      if (o.isInstancedMesh) {
        if (!o.boundingSphere) o.computeBoundingSphere();
        ball.copy(o.boundingSphere).applyMatrix4(o.matrixWorld);
        // Pieces that move do not renew the sphere around all of them.
        if (o.userData.moves || passes(ball.center, (ball.radius + 1) ** 2, start, to)) {
          const list = layoutOf(o), { origin: s, direction: d } = ray.ray;
          for (let i = 0, k = 0; i < o.count; i++, k += 4) {
            const x = list[k] - s.x, y = list[k + 1] - s.y, z = list[k + 2] - s.z, r = list[k + 3];
            let t = x * d.x + y * d.y + z * d.z;
            t = t < start ? start : t > to ? to : t;
            const u = x - d.x * t, v = y - d.y * t, f = z - d.z * t;
            if (u * u + v * v + f * f > r * r) continue;
            o.getMatrixAt(i, one);
            test(o, geometry, whole.multiplyMatrices(o.matrixWorld, one), start, i);
          }
        }
      } else if (!isLand(geometry)) {
        ball.copy(geometry.boundingSphere).applyMatrix4(o.matrixWorld);
        if (passes(ball.center, ball.radius ** 2, start, to)) test(o, geometry, o.matrixWorld, start);
      }
    }
    for (const child of o.children) search(child);
  };
  ray.near = 0.3;
  ray.far = to;
  for (const o of scene.children) search(o);
  return hits.sort((a, b) => a.distance - b.distance);
}

const tone = new T.Color(), own = new T.Color(), hsl = {};
// What it is made of, from how it is drawn
function made({ object, instance, material, glass, normal }, vehicle) {
  if (!material) return 'plaster';
  if (glass) return 'glass';
  // Shop windows and glass fronts are drawn solid. Water closes again.
  if (!vehicle && material.roughness <= 0.2) return normal.y > 0.7 ? '' : 'glass';
  if (vehicle || material.metalness > 0.45) return 'metal';
  if (object.userData.made) return object.userData.made;
  tone.copy(material.color ?? tone.set(0x888888));
  if (instance !== undefined && object.instanceColor) tone.multiply(own.fromArray(object.instanceColor.array, instance * 3));
  tone.getHSL(hsl, T.SRGBColorSpace);
  return hsl.h > 0.035 && hsl.h < 0.125 && hsl.s > 0.2 && hsl.l < 0.66 && hsl.l > 0.1 ? 'wood' : 'plaster';
}

// ----------------------------------------------------------------- The marks
export function bulletMarks(scene) {
  let mesh, material, warm = 3;
  const live = [], replayed = [], queue = [];
  let marks = live, seen = new Set(), before = -Infinity;
  const world = new T.Matrix4(), inverse = new T.Matrix4(), place = new T.Matrix4(), turn = new T.Quaternion(), spin = new T.Quaternion();
  const forward = new T.Vector3(0, 0, 1), up = new T.Vector3(0, 1, 0), size = new T.Vector3(), at = new T.Vector3(), aside = new T.Vector3();

  function make() {
    const geometry = new T.PlaneGeometry();
    geometry.setAttribute('cell', new T.InstancedBufferAttribute(new Float32Array(most * 3), 3).setUsage(T.DynamicDrawUsage));
    material = new T.MeshStandardMaterial({ map: drawings(), roughness: 0.9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = 'attribute vec3 cell;\nvarying float age;\n' + shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = (uv + cell.xy) / vec2(5., 2.);\nage = cell.z;');
      shader.fragmentShader = 'varying float age;\n' + shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= age;');
    };
    mesh = new T.InstancedMesh(geometry, material, most);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    mesh.userData.bullets = true;
    scene.add(mesh);
  }

  function lay(shot, hit, kind, floor) {
    const { distance, object, instance } = hit, normal = hit.normal.clone();
    if (normal.dot(ray.ray.direction) > 0) normal.negate();
    const wide = kind === 'scorch' ? (shot.destroyed ? 4.4 : 3.2) : across[kind] * (sizes[shot.weapon] ?? 1);
    // Wood splits along its grain, upright on a wall. The rest is turned at random.
    turn.setFromUnitVectors(forward, normal);
    if (abs(normal.y) < 0.9) turn.setFromRotationMatrix(world.lookAt(normal, aside.set(0, 0, 0), up));
    if (kind !== 'wood') turn.multiply(spin.setFromAxisAngle(forward, (shot.tick * 2.4 + distance) % 6.28));
    world.compose(at.copy(hit.point).addScaledVector(normal, 0.004), turn, size.setScalar(wide));
    const mark = { at: shot.tick, kind, pick: shot.tick % 2, floor, matrix: world.clone() };
    // On a vehicle, a door or anything else that moves it goes along.
    let root = object;
    while (root.parent && root.parent !== scene) root = root.parent;
    if (root.userData.id !== undefined) Object.assign(mark, { on: root, matrix: inverse.copy(root.matrixWorld).invert().multiply(world).clone() });
    else if (instance !== undefined) {
      object.getMatrixAt(instance, one);
      mark.piece = { object, instance, was: one.clone(), moves: !!object.userData.moves };
      if (mark.piece.moves) mark.matrix = inverse.multiplyMatrices(object.matrixWorld, one).invert().multiply(world).clone();
    }
    marks.push(mark);
    if (marks.length > most) marks.shift();
  }

  // The land itself has one large mesh. Its shape is known without it.
  function ground(end, floor) {
    // Over the river there is only water, some metres lower.
    if (floor || end.y > height(end.x, end.z) + 0.25 || (end.x > bank(end.z, -1) && end.x < bank(end.z, 1))) return;
    const slope = (dx, dz) => height(end.x - dx, end.z - dz) - height(end.x + dx, end.z + dz);
    const point = new T.Vector3(end.x, height(end.x, end.z) + 0.02, end.z);
    return { distance: point.distanceTo(ray.ray.origin), point, object: scene, material: null, normal: new T.Vector3(slope(0.5, 0), 1, slope(0, 0.5)).normalize() };
  }
  function strike({ shot, floor, blast }) {
    const { origin: o, end } = shot, gap = hypot(end.x - o.x, end.y - o.y, end.z - o.z);
    if (gap < 0.05) return;
    ray.ray.origin.copy(o);
    ray.ray.direction.set(end.x - o.x, end.y - o.y, end.z - o.z).divideScalar(gap);
    // A bullet stops at the box around a piece of furniture. What is drawn may
    // be a little behind it, or be the wall behind its legs.
    const hits = meets(scene, max(0.3, gap - 1.6), gap + (shot.hit ? 1.2 : 3.5)), solid = hits.find((h) => !h.glass) ?? ground(end, floor);
    // The bed of the river, of the sea and of a pool is under water.
    if (solid && !floor && solid.point.y < Math.max(waterLevel(solid.point.x, solid.point.z), (waterOver(solid.point.x, solid.point.z) ?? -Infinity) + 0.05)) return;
    const reach = solid ? solid.distance : gap + 0.3;
    const mine = (h) => { let r = h.object; while (r.parent && r.parent !== scene) r = r.parent; return r.userData.id !== undefined; };
    if (blast) return void (solid && made(solid) && lay(shot, solid, 'scorch', floor));
    // Both faces of a pane are one crack.
    let last = -1;
    for (const h of hits) if (h.glass && h.distance < reach && abs(h.normal.y) < 0.9 && h.distance > last + 0.12) (last = h.distance), lay(shot, h, 'glass', floor);
    const kind = solid && (!shot.hit || mine(solid)) && made(solid, shot.hit && mine(solid));
    if (kind) lay(shot, solid, kind, floor);
  }

  // `blasts` tells the weapons that explode.
  function update(w, p, cam, blasts) {
    const list = cam.replay ? replayed : live;
    if (list !== marks || w.tick < before) {
      if (list !== marks) replayed.length = queue.length = 0;
      marks = list;
      seen = new Set();
      // Going back in a replay, or into another game
      for (let i = marks.length; i--; ) if (marks[i].at > w.tick) marks.splice(i, 1);
    }
    before = w.tick;
    for (const shot of w.shots ?? []) {
      const id = shot.tick + ':' + shot.by + ':' + shot.end.x;
      if (seen.has(id)) continue;
      seen.add(id);
      // Targets keep their own holes, and people have none.
      if (!shot.impact || shot.body || shot.points !== undefined || w.tick - shot.tick > 30) continue;
      const by = w.players?.[shot.by] ?? w.people?.find((o) => o.id === shot.by);
      if (dist2(shot.end, p) < 160 ** 2) queue.push({ shot, floor: by?.floor?.startsWith('I:') ? by.floor : '', blast: blasts(shot) });
    }
    if (p.weapon || cam.gunner || cam.cover) {
      if (!mesh) make();
      prepare(scene);
    }
    if (seen.size > 400) seen = new Set([...seen].slice(-100));
    if (queue.length) {
      if (!mesh) make();
      if (queue.length > 12) queue.splice(0, queue.length - 12);
      strike(queue.shift());
    }
    if (mesh) draw(w, p);
  }
  const dist2 = (q, p) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2;

  function draw(w, p) {
    const cells = mesh.geometry.attributes.cell, building = p.floor?.startsWith('I:') ? p.floor : '';
    // In a building only what is on this floor, next door in a hotel included
    const here = visit(building), shown = new Map([[building, true]]);
    const seenFrom = (floor) => {
      if (!shown.has(floor)) shown.set(floor, !!here && !!floor && !!together(here, visit(floor)));
      return shown.get(floor);
    };
    let n = 0;
    for (let i = marks.length; i--; ) {
      const m = marks[i], left = m.at + lasts - w.tick;
      const gone = left <= 0 || (m.on && m.on.parent !== scene) || (m.piece?.moves && !m.piece.object.parent);
      if (!gone && m.piece && !m.piece.moves && m.piece.object.parent && (w.tick + i) % 20 === 0) {
        // What it was on has been knocked over or taken away.
        m.piece.object.getMatrixAt(m.piece.instance, one);
        if (!one.equals(m.piece.was)) m.at = -Infinity;
      }
      if (gone) {
        marks.splice(i, 1);
        continue;
      }
      if (!seenFrom(m.floor)) continue;
      if (m.on) {
        if (!m.on.visible || (m.kind === 'glass' && m.on.userData.windows?.some((o) => o.missing(m.matrix)))) continue;
        place.multiplyMatrices(m.on.matrixWorld, m.matrix);
      } else if (m.piece?.moves) {
        m.piece.object.getMatrixAt(m.piece.instance, one);
        place.multiplyMatrices(m.piece.object.matrixWorld, one).multiply(m.matrix);
      } else place.copy(m.matrix);
      mesh.setMatrixAt(n, place);
      cells.setXYZ(n++, kinds[m.kind], m.pick, min(1, left / fades));
    }
    mesh.count = n;
    // Seen for a moment when empty, so that the first shot finds it ready.
    mesh.visible = n > 0 || warm-- > 0;
    if (!n) return;
    mesh.instanceMatrix.needsUpdate = true;
    cells.needsUpdate = true;
  }
  return { update, marks: () => marks };
}
