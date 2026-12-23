import * as T from 'three';
import { Batch, canvasMap } from '../hydratation-city/models.js';
import { roadModels } from '../hydratation-city/road-cars.js';
import { nursery } from '../hydratation-city/landscape.js';
import { random } from '../hydratation-city/world.js';
import { light, offset } from './course.js';
import { drawSign } from './signs.js';
import { texture, pavement } from './pavement.js';

const PI = Math.PI,
  white = 0xeeeae0,
  steel = 0x92979c,
  ink = 0x272c33,
  blue = 0x136492,
  yellow = 0xffac16;
const label = (text, bg = '#136b8b', color = '#fff', wide = 512) => {
  return canvasMap('ds' + text + bg, wide, 128, (c, w, h) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.lineWidth = 4;
    c.strokeStyle = color;
    c.strokeRect(4, 4, w - 8, h - 8);
    c.fillStyle = color;
    c.font = 'bold 92px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, w / 2, 68, w * 0.9);
  });
};

function surroundings(b, group, course, rng, trees) {
  const { W, E, H } = course;
  // Long ribbons of classroom windows under a rooftop school sign.
  function block(x, z, w, floors, school = false) {
    const h = floors * 3.42,
      color = school ? 0xece8dd : [0xc7b9a3, 0xe1dbcf, 0x9c9c9e, 0xd6d2ce, 0xbea597][Math.floor(rng() * 5)];
    b.box(x, h / 2, z, w, h, 11, color);
    b.box(x, h, z, w + 0.44, 0.28, 11.5, white);
    b.box(x + w * 0.23, h + 1.02, z, 5, 2.1, 4.5, color);
    for (let i = 0; i < floors; i++) {
      const y = 1.7 + i * 3.42;
      for (const s of [-1, 1]) {
        b.box(x, y, z + s * 5.51, w - 0.95, 1.82, 0.08, 0x394854);
        b.box(x, y - 0.98, z + s * 5.62, w - 0.5, 0.17, 0.48, 0xb4b6b5);
        b.box(x, y + 0.99, z + s * 5.66, w - 0.6, 0.14, 0.52, school ? blue : 0xc7c6c1);
        for (let j = 0.69; j < w - 1.5; j += 1.64) {
          b.box(
            x - w / 2 + j + 0.65,
            y,
            z + s * 5.58,
            1.45,
            1.66,
            0.07,
            [0x5b7283, 0x2e4252, 0x435966, 0x7d929f][Math.floor(rng() * 4)],
            3,
          );
          if (school) b.box(x - w / 2 + j + 0.65, y + 0.37, z + s * 5.63, 1.5, 0.045, 0.05, steel);
        }
        b.box(x + s * (w / 2 + 0.02), y, z, 0.1, 1.7, 8.8, 0x425568);
        for (let j = -4; j <= 4; j += 1.6) b.box(x + s * (w / 2 + 0.09), y, z + j, 0.14, 1.72, 0.15, color);
        if (!school && floors > 3) b.box(x, y - 0.57, z + s * 6.24, w + 0.18, 1, 0.19, color);
      }
    }
    if (school) {
      b.box(x, h + 1.75, z + 4, 27, 3.55, 0.45, white);
      b.face(x, h + 1.75, z + 4.26, 26.8, 3.34, label('あおば自動車学校', '#fafbf8', '#135282', 1024));
      b.box(x, 3.16, z + 6.8, w + 0.52, 0.33, 2.8, blue);
      b.box(x, 2.89, z + 6.8, w + 0.52, 0.2, 2.8, white);
      for (let j = -w / 2 + 1; j < w / 2; j += 4) b.box(x + j, 1.52, z + 7.6, 0.25, 3, 0.25, white);
      b.box(x, 1.33, z + 5.88, 6, 2.66, 0.52, 0x304253);
      b.face(x, 2.51, z + 6.17, 5, 0.63, label('受付   ENTRANCE'));
      for (const side of [-1, 1]) b.box(x + side * 2.85, h / 2, z + 5.7, 0.55, h, 0.45, white);
      for (let j = 0; j < 5; j++) b.box(x - 10 + j * 2, h + 0.7, z, 1.7, 1.5, 2, 0xb9bbb6);
    }
  }
  block(-29, -38, 38, 3, true);
  // One shared parked sedan for the practice fleet.
  const parked = new Batch();
  roadModels.car.body(
    parked,
    new Batch(),
    canvasMap,
    label('練習中', '#fff', '#14232e'),
    0xf1f4f7,
    false,
    false,
  );
  for (const x of [-1.35, 1.35])
    for (const s of [-1, 1]) {
      parked.cylinder(x, 0.323, s * 0.78, 0.323, 0.21, 0x121419, 0, 1, 22, PI / 2);
      parked.cylinder(x, 0.323, s * 0.886, 0.208, 0.017, 0x9ba3a7, 3, 1, 18, PI / 2);
      parked.cylinder(x, 0.323, s * 0.895, 0.127, 0.023, 0x283441, 3, 1, 18, PI / 2);
    }
  const first = parked.build(group);
  for (let i = 0; i < 7; i++) {
    const car = i ? first.clone() : first;
    if (i) group.add(car);
    car.position.set(-32.25 + i * 3.5, 0, -12.3);
    car.rotation.y = -PI / 2;
    b.shade(car.position.x, 0, -12.3, 3, 6);
  }
  // Observation tower and an outside staircase.
  const tx = 23;
  b.box(tx, 4, -15, 4.1, 8, 4.1, white);
  for (let i = 0; i < 4; i++) {
    b.box(tx, 3.8 + i * 0.94, -12.92, 1, 0.55, 0.1, 0x314762);
    b.box(tx, 8.45 + i * 0.89, -15, 6, 0.14, 6, i === 3 ? blue : white);
  }
  b.box(tx, 9.77, -15, 5.65, 2.61, 5.65, 0x456380, 3);
  b.box(tx, 8, -15, 6, 1.1, 6, white);
  b.box(tx, 11.21, -15, 6.43, 0.4, 6.43, blue);
  b.face(tx, 7.96, -11.96, 3.6, 0.81, label('管 制 塔'));
  for (let j = 0; j < 8; j++) b.cylinder(tx, 11.5 + j * 0.31, -15, 0.062, 0.39, j % 2 ? white : 0xe75b39);
  for (let x = W - 25; x <= E + 24; x += 24) {
    block(x, H + 34 + rng() * 23, 14 + rng() * 9, 2 + Math.floor(rng() * 5));
    if (x < -60 || x > 10) block(x, -48 - rng() * 23, 16 + rng() * 6, 2 + Math.floor(rng() * 5));
  }
  for (let z = -30; z < H + 28; z += 19) {
    block(W - 34 - rng() * 14, z, 17, 2 + Math.floor(rng() * 6));
    block(E + 32 + rng() * 18, z, 18, 2 + Math.floor(rng() * 4));
  }
  // Layered ridgelines with a snow cap behind the urban skyline.
  for (let layer = 0; layer < 2; layer++) {
    const hills = Array.from(
      { length: 257 },
      (_, i) => 41 + layer * 25 + Math.sin(i * 0.57) * 8 + Math.cos(i * 0.22) * 14 + rng() * 9,
    );
    hills[256] = hills[0];
    b.surface(
      256,
      1,
      (u, v, i) => [
        70 + (355 + layer * 78) * Math.cos(u * PI * 2),
        -9 + (hills[i] + 9) * v,
        55 + (355 + layer * 78) * Math.sin(u * PI * 2),
      ],
      layer ? 0x53657c : 0x334c51,
    );
  }
  // Roadside utility poles, insulators and sagging service cables.
  function poles(x, z, dx, dz, count) {
    for (let j = 0; j < count; j++) {
      const X = x + dx * j,
        Z = z + dz * j;
      b.cylinder(X, 5.6, Z, 0.169, 11.2, steel, 0, 0.65);
      b.box(X, 10.54, Z, dx ? 0.14 : 3.3, 0.14, dx ? 3.3 : 0.14, ink);
      b.cylinder(X + 0.36, 8.58, Z, 0.28, 0.88, 0x5e686f);
      b.cylinder(X, 1.15, Z, 0.18, 1.12, ink);
      for (let i = 0; i < 4; i++) b.cylinder(X, 1 + i * 0.23, Z, 0.181, 0.088, yellow);
      for (let k = -1; k < 3; k++) {
        const xx = X + (dx ? 0 : k * 0.68),
          zz = Z + (dx ? k * 0.68 : 0),
          y = k === 2 ? 8.8 : 10.83;
        b.cylinder(xx, y - 0.05, zz, 0.082, 0.33, white);
        if (j < count - 1)
          b.tube(
            Array.from({ length: 10 }, (_, i) => [
              xx + (dx * i) / 9,
              y - 0.74 * Math.sin((i * PI) / 9),
              zz + (dz * i) / 9,
            ]),
            0.022,
            0x202933,
            0,
            4,
          );
      }
    }
  }
  poles(W - 8, -8, 25, 0, Math.ceil((E - W) / 25) + 2);
  poles(W - 10, -14, 0, 26, Math.ceil(H / 26) + 2);
  poles(E + 10, -18, 0, 27, Math.ceil(H / 27) + 2);
  for (let x = W - 6; x < E + 9; x += 4.5) {
    if (x < -40 || x > 6)
      trees.tree(x, -10 - rng() * 2, 0, 0.66 + rng() * 0.62, Math.abs(x) < 17, Math.abs(x) > 55);
    trees.tree(x, H + 9 + rng() * 5, 0, 0.68 + rng() * 0.7, false, true);
  }
  for (let z = 0; z < H; z += 4.6)
    for (const x of [W - 8, E + 10]) trees.tree(x, z, 0, 0.76 + rng() * 0.68, false, true);
  for (const [x, z] of [
    [-39, -6],
    [6, -6.4],
    [16, -7.1],
    [-19, -6.3],
    [-27, -6.5],
    [33, -6.9],
  ]) {
    trees.tree(x, z, 0, 1.29, course.id !== 1, false);
    b.shade(x, 0, z, 8, 6);
  }
  for (let i = 0; i < 130; i++) {
    const x = W + 7 + rng() * (E - W - 14),
      z = 8 + rng() * (H - 16);
    if (course.paved(x, z, 2.15)) continue;
    const s = 0.5 + rng() * 0.7;
    if (i % 9 === 1 && !course.paved(x, z, 4)) trees.tree(x, z, 0, s * 0.65, false, true);
    else trees.spray(x, 0.36, z, 2 * s, 0.87 * s, 1, 4);
    b.shade(x, 0, z, 3.2 * s, 2.1 * s);
  }
  for (const x of [W - 5, E + 6]) {
    b.box(x, 0.64, H / 2, 0.08, 0.33, H + 6, white);
    for (let z = -2; z < H + 3; z += 2.9) b.cylinder(x, 0.4, z, 0.061, 0.86, steel);
  }
  for (const z of [H + 5, -4.1]) {
    b.box((W + E) / 2, 0.6, z, E - W + 11, 0.32, 0.085, white);
    b.box((W + E) / 2, 0.72, z, E - W + 11, 0.038, 0.12, 0xc1c5c8);
    for (let x = W - 5; x < E + 6; x += 2.75) {
      b.cylinder(x, 0.4, z, 0.069, 0.85, white);
      b.cylinder(x, 0.86, z, 0.073, 0.058, yellow);
    }
  }
}

function fixtures(b, group, course) {
  const { H, M, E, rail, notes, height, route } = course;
  const signals = [];
  function post(p, side, h = 2.45) {
    const q = offset(p, side),
      y = height(q.x, q.z);
    b.cylinder(q.x, y + h / 2, q.z, 0.048, h, white);
    return { ...q, y };
  }
  function plate(p, side, sign, w = 0.9, h = 0.75) {
    const q = post(p, side),
      rot = -PI / 2 - p.a;
    b.box(q.x, q.y + 2.19, q.z, w + 0.03, h + 0.03, 0.087, steel, 0, '', null, 0, rot);
    const face = offset(q, 0, -0.05);
    b.face(face.x, q.y + 2.19, face.z, w, h, sign, 0xffffff, 1, 0, rot);
    const back = offset(q, 0, 0.05);
    b.face(back.x, q.y + 2.19, back.z, w, h, sign, 0xffffff, 1, 0, rot + PI);
  }
  function roadSign(p, id, size = 1.03) {
    const q = post(p, -2.64);
    const key = canvasMap('unit-road-aoba-' + id, 384, 384, (c) => drawSign(c, id));
    const face = offset(q, 0, -0.06);
    b.face(face.x, q.y + 2.34, face.z, size, size, key, 0xffffff, 1, 0, -PI / 2 - q.a);
  }
  roadSign(route.at(17), 'limit' + course.target, 0.89);
  roadSign({ x: 49, z: 0, a: 0 }, 'zebra');
  roadSign({ x: 53, z: 3.7, a: PI }, 'zebra');
  const chevron = canvasMap('ds-chevron', 192, 128, (c) => {
    c.fillStyle = '#fff7ed';
    c.fillRect(0, 0, 192, 128);
    c.strokeStyle = '#eb5422';
    c.lineWidth = 25;
    for (const x of [24, 102]) {
      c.beginPath();
      c.moveTo(x, 7);
      c.lineTo(x + 55, 64);
      c.lineTo(x, 121);
      c.stroke();
    }
  });
  for (const n of notes.filter((n) => n.key === 'bend')) {
    for (const d of [4, 11, 18]) {
      const p = offset(route.at(n.s + d), -2.57);
      const a = -PI / 2 - p.a - 0.62;
      b.cylinder(p.x, 0.58, p.z, 0.038, 1.16, steel);
      b.box(p.x, 1.16, p.z, 0.96, 0.65, 0.04, steel, 0, '', null, 0, a);
      b.face(
        p.x + Math.sin(a) * 0.023,
        1.16,
        p.z + Math.cos(a) * 0.023,
        0.95,
        0.62,
        chevron,
        0xffffff,
        1,
        0,
        a,
      );
    }
  }
  for (const [i, n] of notes.entries()) {
    const p = route.at(n.s);
    if (n.key === 'finish') {
      plate(offset(p, 0, 2), -2.5, label('発着点'), 1.34, 0.55);
      continue;
    }
    const q = post(p, -(n.key === 'sCurve' || n.key === 'crank' ? 3.5 : 2.76), 1);
    b.box(q.x, q.y + 1, q.z, 0.6, 0.54, 0.07, white, 0, '', null, 0, -PI / 2 - q.a);
    const face = offset(q, 0, -0.04);
    b.face(
      face.x,
      q.y + 1,
      face.z,
      0.6,
      0.55,
      label(String(i + 1), '#fff', '#144075', 128),
      0xffffff,
      1,
      0,
      -PI / 2 - q.a,
    );
    if (n.key === 'stop') roadSign(offset(p, 0, 2.18), 'halt', 1.14);
    if (n.key === 'rail') roadSign(route.at(n.s - 24), 'railAhead');
    if (n.key === 'signal') roadSign(route.at(n.s - 18), 'signalsAhead');
    if (n.key === 'bend') roadSign(route.at(n.s - 16), 'bendRight');
    if (n.key === 'hill') plate(offset(p, 0, -10), -2.6, label('坂道発進'), 1.65, 0.51);
  }
  for (const [i, p] of course.bays.entries()) {
    plate(offset(p, 0, 1.28), 0, label('方向変換 ' + (i + 1), '#267568'), 1.74, 0.46);
    b.bar([p.x - 2.1, 0.9, p.z + 0.84], [p.x + 2.1, 0.9, p.z + 0.84], 0.055, steel);
  }
  for (const [i, section] of course.sections.entries()) {
    const p = section.sign;
    const name = { crank: 'クランク', sCurve: 'Ｓ字', angles: '鋭角', bay: 'ポール間停止' }[section.key];
    const side = section.turn === 1 ? 6.4 : -3.1;
    for (let d = 0; d < 12; d++) {
      const base = offset(p, 0, -d);
      const q = offset(base, side);
      if (course.paved(q.x, q.z, 0.21)) continue;
      plate(base, side, label(i + 1 + '  ' + name), 2.02, 0.59);
      break;
    }
  }
  plate(route.at(-2), -2.8, label('発車位置'), 1.64, 0.59);
  for (const [x, z, a] of [
    [53, M, 0],
    [41, M, PI],
    [47, M + 6, PI / 2],
    [47, M - 6, -PI / 2],
  ]) {
    const q = { x, z, a };
    const side = offset(q, -5.6);
    b.cylinder(side.x, 2.8, side.z, 0.087, 5.65, steel);
    b.bar([x, 5.1, z], [side.x, 5.1, side.z], 0.062, steel);
    const s = new Batch();
    s.box(0, 4.78, 0, 0.29, 0.62, 1.79, ink);
    for (let j = -1; j <= 1; j++) {
      s.cylinder(-0.16, 4.79, j * 0.53, 0.218, 0.055, 0x080d14, 0, 1, 20, 0, PI / 2);
      s.box(-0.27, 5.01, j * 0.53, 0.34, 0.04, 0.4, ink);
      const lens = new T.Mesh(new T.CircleGeometry(0.181, 24), new T.MeshBasicMaterial());
      const where = offset(q, j * 0.53, -0.202);
      lens.position.set(where.x, 4.79, where.z);
      lens.rotation.y = -PI / 2 - a;
      group.add(lens);
      signals.push({ lens, axis: x === 47, j });
    }
    s.build(group, x, 0, z, -a);
  }
  for (const x of [rail - 0.64, rail + 0.64]) {
    b.box(x, 0.012, H - 1.8, 0.17, 0.028, 14, ink);
    b.box(x, 0.033, H - 1.8, 0.08, 0.02, 14, steel);
  }
  for (const z of [H + 2.84, H - 6.3]) {
    const x = rail + 1.25;
    for (let i = 0; i < 14; i++) b.cylinder(x, 0.14 + i * 0.27, z, 0.08, 0.272, i % 2 ? ink : yellow);
    for (const s of [-1, 1]) {
      for (let i = -4; i <= 4; i++)
        b.box(
          x + 0.04 * s,
          3.33 + i * 0.108,
          z + s * i * 0.108,
          0.1,
          0.24,
          0.153,
          i % 2 ? ink : yellow,
          0,
          '',
          null,
          (s * PI) / 4,
        );
      b.cylinder(x, 2.48, z + s * 0.21, 0.18, 0.175, ink, 0, 1, 16, 0, PI / 2);
      b.cylinder(x + 0.092, 2.48, z + s * 0.21, 0.137, 0.02, 0x721420, 0, 1, 16, 0, PI / 2);
    }
  }
  if (course.id === 2)
    for (const x of [E + 2.08, E - 5.8])
      for (let z = 27; z < 110; z += 1) {
        const y = height(x, z);
        b.bar([x, y + 0.74, z], [x, height(x, z + 1) + 0.74, z + 1], 0.085, white);
        if (z % 2) b.cylinder(x, y + 0.39, z, 0.07, 0.78, steel);
      }
  for (const { x, z, r } of course.solids) {
    if (r > 0.1) {
      b.box(x, 0.04, z, 0.48, 0.079, 0.48, ink);
      b.cylinder(x, 0.41, z, 0.2, 0.73, 0xff5015, 0, 0.16, 18);
      b.cylinder(x, 0.5, z, 0.113, 0.12, white, 0, 0.73, 18);
      b.cylinder(x, 0.26, z, 0.167, 0.085, white, 0, 0.88, 18);
    } else for (let i = 0; i < 7; i++) b.cylinder(x, 0.14 + i * 0.28, z, 0.047, 0.28, i % 2 ? ink : yellow);
  }
  return (t) => {
    const phase = light(t);
    for (const { lens, axis, j } of signals) {
      const state = axis ? (phase === 'red' ? 'green' : 'red') : phase;
      lens.material.color.set(
        state === ['green', 'amber', 'red'][j + 1] ? [0x12ffbd, 0xffc225, 0xff291c][j + 1] : 0x232631,
      );
    }
  };
}

export function campus(scene, course) {
  const b = new Batch(),
    rng = random(872 + course.id),
    group = new T.Group();
  scene.add(group);
  const leaves = new Map();
  const trees = nursery((m, x, y, z, w, h, d, g, a = 0) => {
    if (typeof m === 'number')
      b.shape(g, x, y, z, w, h, d, m, 0, '', a?.isQuaternion ? a : 0, a?.isQuaternion ? 0 : a);
    else {
      if (!leaves.has(m)) leaves.set(m, { g, matrices: [] });
      leaves.get(m).matrices.push(new T.Matrix4().compose(new T.Vector3(x, y, z), a, new T.Vector3(w, h, d)));
    }
  }, texture);
  const disposeGround = pavement(group, course);
  b.box(0, -0.29, 0, 940, 0.52, 940, 0x858779);
  surroundings(b, group, course, rng, trees);
  const update = fixtures(b, group, course);
  b.build(group);
  for (const [m, { g, matrices }] of leaves) {
    const mesh = new T.InstancedMesh(g, m, matrices.length);
    matrices.forEach((mat, i) => mesh.setMatrixAt(i, mat));
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  group.traverse((obj) => obj.layers.enable(1));
  return {
    update,
    dispose() {
      group.removeFromParent();
      const geometries = new Set();
      group.traverse((o) => {
        if (o.geometry) geometries.add(o.geometry);
        if (o.isInstancedMesh) o.dispose();
        if (o.geometry?.type === 'CircleGeometry') o.material.dispose();
      });
      for (const g of geometries) g.dispose();
      disposeGround();
      for (const [mat] of leaves) {
        mat.map.dispose();
        mat.dispose();
      }
    },
  };
}
