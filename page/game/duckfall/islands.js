import * as T from 'three';

const { sin, cos, PI } = Math;
const cream = 0xfff4da,
  coral = 0xf23c32,
  navy = 0x193954,
  wood = 0x9d5531;

// Bake vertex colours and flat normals together. Only the boats and gulls move.
export function islands(scene) {
  let seed = 7921;
  const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const tint = new T.Color();
  const positions = [],
    colors = [];
  function tri(color, a, b, c) {
    tint.set(color);
    positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colors.push(tint.r, tint.g, tint.b);
  }
  function quad(color, a, b, c, d) {
    tri(color, a, b, c);
    tri(color, a, c, d);
  }
  function bake() {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, material);
    scene.add(mesh);
    positions.length = colors.length = 0;
    return mesh;
  }
  function ring(x, y, z, w, d, n, jitter = 0) {
    return Array.from({ length: n }, (_, i) => {
      const a = ((i + 0.5) * PI * 2) / n,
        f = jitter ? 1 + jitter * (random() - 0.5) : 1;
      return [x + w * cos(a) * f, y, z + d * sin(a) * f];
    });
  }
  function join(lo, hi, color) {
    lo.forEach((p, i) => {
      const j = (i + 1) % lo.length;
      const c = typeof color === 'function' ? color(i) : color;
      if (hi.length > 1) quad(c, p, hi[i], hi[j], lo[j]);
      else tri(c, p, hi[0], lo[j]);
    });
  }
  function post(x, y, z, r, h, color, r2 = r, n = 10) {
    const top = ring(x, y + h, z, r2, r2, n);
    join(ring(x, y, z, r, r, n), top, color);
    if (r2) join(top, [[x, y + h, z]], color);
  }
  const stone = new T.IcosahedronGeometry(1).attributes.position;
  function rock(x, y, z, w, h, d, color) {
    const pt = (i) => [x + w * stone.getX(i), y + h * stone.getY(i), z + d * stone.getZ(i)];
    for (let i = 0; i < stone.count; i += 3) tri(color, pt(i), pt(i + 1), pt(i + 2));
  }

  function cliffs(x, z, w, h, far) {
    const lean = random() * 0.56 - 0.28;
    let lo = ring(x, -1, z, w, w, 10, 0.4);
    const profile = far
      ? [
          [0.46, 0.62, 0x2a73a5],
          [0.85, 0.25, 0x217183],
          [1, 0.08, 0x357f99],
        ]
      : [
          [0.11, 0.84, 0x675561],
          [0.27, 0.79, 0x8d716c],
          [0.63, 0.64, 0x987253],
          [0.78, 0.6, 0x167d4c],
          [0.98, 0.4, 0x51a337],
          [1, 0.08, 0x99cb48],
        ];
    for (const [height, radius, color] of profile) {
      const hi = ring(x + lean * w * height, h * height, z, w * radius, w * radius, 10, 0.21);
      for (const p of hi) p[1] += (random() - 0.5) * h * 0.13;
      join(lo, hi, color);
      lo = hi;
    }
    join(lo, [[x + lean * w, h, z]], far ? 0x4796a0 : 0x78b337);
    if (far) return;
    // Scatter rocks at sea level and trees above. Skip the hidden backs of cliffs.
    for (let i = 0; i < 32; i++) {
      const a = i * 2.4,
        r = w * (0.065 + random() * 0.11);
      const height = i < 8 ? random() * 0.005 : (i < 14 ? 0.58 : 0.83) + random() * 0.13;
      const reach = i < 8 ? 0.92 : i < 14 ? 0.63 : 0.46;
      if (x * cos(a) + z * sin(a) > 21) continue;
      rock(
        x + w * (lean * height + reach * cos(a)),
        h * height,
        z + w * reach * sin(a),
        r,
        r * (i < 8 ? 0.55 : 1.23),
        r,
        i < 8 ? 0x74625b : [0x02774c, 0x3e953c, 0x68bd30][i % 3],
      );
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 15; i++) {
      const a = 0.365 + i * 0.092;
      cliffs(side * 155 * sin(a), -155 * cos(a), 22 + random() * 12, 13 + random() * (i < 2 ? 11 : 32), true);
    }
    for (let i = 0; i < 11; i++) {
      const a = 0.426 + i * 0.095,
        radius = 78 + random() * 19;
      const height = i < 3 ? (side === 1 ? 9 + i * 4 : 6 + i * 3.5) : 9 + random() * 13;
      cliffs(side * radius * sin(a), -radius * cos(a), 11 + random() * 6, height, false);
    }
  }

  function palm(x, y, z, h, lean) {
    rock(x + 1.3, 1.16, z - 0.2, 2.4, 0.075, 1.2, 0xdaa05c);
    let trunk = ring(x, y, z, 0.034 * h, 0.034 * h, 7);
    for (let i = 1; i <= 9; i++) {
      const t = i / 9,
        r = h * (0.032 - 0.015 * t);
      const next = ring(x + lean * t * (2 - t), y + h * t, z, r, r, 7);
      join(trunk, next, i % 2 ? 0x9a5623 : 0xb77538);
      trunk = next;
    }
    x += lean;
    y += h;
    // Tapered, folded fronds with small cutouts along the sides.
    const angle = random() * PI;
    for (let i = 0; i < 12; i++) {
      const a = angle + i * 2.4,
        length = h * (0.4 + random() * 0.23),
        lift = (i / 12) * 0.8;
      function leaf(t, s = 0) {
        const u = length * t,
          v = length * sin(t * PI) * 0.17 * s;
        return [
          x + u * cos(a) - v * sin(a),
          y + length * t * (0.81 + lift - 1.29 * t) - Math.abs(v) * 0.62,
          z + u * sin(a) + v * cos(a),
        ];
      }
      const green = [0x007c49, 0x198b34, 0x5db22c, 0x97ca25][Math.floor(i / 3)];
      for (const s of [-1, 1])
        for (let j = 0; j < 7; j++) {
          const t = j / 7,
            tip = (j + 1) / 7;
          quad(green, leaf(t), leaf(tip), leaf(tip, s), leaf(t + 0.018, s));
        }
    }
    for (let i = 0; i < 3; i++)
      rock(x + 0.27 * cos(2 * i), y - 0.22, z + 0.27 * sin(2 * i), 0.22, 0.26, 0.22, 0x71451d);
  }

  function beach(x, z) {
    let lo = ring(x, -0.5, z, 17, 9, 30, 0.095);
    for (const [y, w, d, c] of [
      [0.24, 16, 8.5, 0xe9b057],
      [0.83, 14.8, 7, 0xffdd91],
      [1.16, 13.5, 6, 0xffe5a4],
      [1.2, 1, 1, 0xffe09c],
    ]) {
      const hi = ring(x, y, z, w, d, 30, 0.07);
      join(lo, hi, c);
      lo = hi;
    }
    join(lo, [[x, 1.2, z]], 0xffe09c);
    for (let i = 0; i < 41; i++) {
      const u = random() * 25 - 12.5,
        r = 0.85 + random() * 1.6;
      rock(
        x + u,
        1.18,
        z - 0.74 - random() * 2.5,
        r,
        r * (0.65 + random()),
        r,
        [0x07804a, 0x54ac33, 0x94c734][i % 3],
      );
    }
    for (let i = 0; i < 24; i++) {
      const a = random() * PI,
        r = 0.4 + random();
      if (Math.abs(cos(a)) < 0.64) continue;
      rock(x + 16 * cos(a), 0, z + 8 * sin(a), r, r * (0.6 + random()), r * 0.9, 0x886b51);
    }
  }
  beach(-30, -36);
  beach(31, -37);
  for (const [x, z] of [
    [-27, -33],
    [-21.3, -34],
    [20.2, -34],
    [30, -33],
  ]) {
    for (let i = 0; i < 6; i++) {
      const u = x + random() * 3 - 1.5;
      rock(u, 1.23, z, 0.82, 0.43 + random() * 0.62, 0.69, i % 2 ? 0x62b528 : 0x2e9621);
      rock(u, 1.47 + random() * 0.26, z + 0.56, 0.15, 0.15, 0.18, i % 2 ? 0xff353e : 0xffb712);
    }
  }
  const deck = (y) => [
    [-26, y, -30.2],
    [-24.2, y, -30.2],
    [-24.2, y, -24],
    [-26, y, -24],
  ];
  join(deck(0.67), deck(0.93), wood);
  quad(0xf0a24e, ...deck(0.93));
  for (const x of [-26, -24.2])
    for (let i = 0; i < 4; i++) {
      const z = -24.08 - i * 2;
      post(x, -0.3, z, 0.123, 1.65, wood, 0.123, 6);
      post(x, 1.19, z, 0.138, 0.17, cream, 0.138, 6);
    }
  for (const [x, z, height, bend] of [
    [-25, -33, 6.1, -1.6],
    [-30, -35, 8, 0.66],
    [-19.5, -35, 4.55, 1.74],
    [19.9, -35, 6.65, -1.9],
    [21, -35, 4.9, 0.8],
    [26, -38, 8.7, 1.6],
    [32, -36, 6.1, -0.07],
    [39, -37, 8, 1.8],
    [-39, -36, 7, -2.5],
  ])
    palm(x, 1, z, height, bend);

  function lighthouse(x, z) {
    rock(x + 1.78, 1.17, z - 0.3, 3.74, 0.09, 2.8, 0xdaa05c);
    post(x, 1, z, 2.6, 0.6, 0x9e7062, 2.5, 18);
    for (let i = 0; i < 5; i++)
      post(x, 1.6 + i * 1.58, z, 1.85 - i * 0.15, 1.58, i % 2 ? coral : cream, 1.7 - i * 0.15, 18);
    for (let i = 0; i < 3; i++) {
      const y = 2 + i * 3.16;
      post(x + 0.29, y, z + 1.7 - i * 0.29, 0.235, 0.72, navy);
      post(x + 1.54 - i * 0.26, y, z + 0.62, 0.2, 0.72, navy);
    }
    post(x + 1.25, 1.6, z + 1.2, 0.56, 1.17, navy);
    post(x, 9.5, z, 1.12, 0.46, navy, 1.85, 18);
    post(x, 9.96, z, 1.86, 0.19, coral, 1.86, 18);
    post(x, 10.15, z, 1.02, 0.94, 0xffcc3c);
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6;
      post(x + 1.7 * sin(a), 10.15, z + 1.7 * cos(a), 0.045, 0.67, navy, 0.045, 4);
      if (i % 2 === 0) post(x + sin(a), 10.15, z + cos(a), 0.07, 0.99, navy, 0.07, 5);
    }
    join(ring(x, 10.8, z, 1.72, 1.72, 12), ring(x, 10.9, z, 1.72, 1.72, 12), navy);
    post(x, 11.09, z, 1.36, 0.18, navy);
    post(x, 11.27, z, 1.38, 1.02, coral, 0.18, 16);
    post(x, 12.29, z, 0.07, 1.34, navy);
    tri(coral, [x, 13.6, z], [x + 0.98, 13.31, z + 0.15], [x, 13.06, z]);
  }
  const start = positions.length;
  lighthouse(-22, -36);
  for (let i = start + 1; i < positions.length; i += 3) positions[i] = 1 + (positions[i] - 1) * 0.74;

  function umbrella(x, z, color) {
    post(x, 0.7, z, 0.055, 2.25, wood);
    const rim = ring(x, 2.56, z, 1.34, 1.34, 12);
    join(rim, [[x, 3.19, z]], (i) => (i % 2 ? color : cream));
    join(ring(x, 2.36, z, 1.36, 1.36, 12), rim, (i) => (i % 2 ? color : cream));
  }
  umbrella(22.8, -31.6, coral);
  umbrella(29, -31, 0x0396d8);
  umbrella(33.4, -31.4, 0xffb725);
  for (const x of [25.4, 35.8]) {
    post(x, 1.1, -35, 3, 2.33, wood, 3, 4);
    post(x, 1.29, -35, 3.09, 1.59, navy, 3.09, 4);
    for (let j = -1; j <= 1; j++) post(x + j * 1.8, 1.2, -32.43, 0.097, 2.46, 0xe49341);
    post(x, 3.17, -35, 4.25, 0.25, 0x945322, 4.69, 4);
    for (let i = 0; i < 3; i++)
      post(
        x,
        3.41 + i * 0.6,
        -35,
        4.75 - i * 0.85,
        0.66,
        [0xdb8323, 0xed9b28, 0xffba3d][i],
        3.68 - i * 0.85,
        4,
      );
    post(x, 5.26, -35, 2.04, 0.56, 0xffce63, 0.03, 4);
  }
  bake();

  function boat(color) {
    const hull = ring(0, 0.31, 0, 1.81, 0.6, 12);
    const rim = ring(0, 0.51, 0, 1.83, 0.6, 12);
    join(ring(0, -0.26, 0, 1.4, 0.47, 12), hull, navy);
    join(hull, rim, cream);
    join(rim, [[0, 0.49, 0]], wood);
    post(0, 0.45, 0, 0.037, 3.99, navy, 0.03, 5);
    tri(color, [0, 4.42, 0], [0.86, 4.3, 0.03], [0, 4.09, 0]);
    tri(0xffffff, [-0.12, 3.73, 0], [-1.61, 0.7, 0], [-0.12, 0.7, 0.12]);
    const sail = (t) => [0.1 + 1.42 * t, 0.78 + (1 - t) * 3.23, 0.14 * sin(t * PI)];
    for (let i = 0; i < 5; i++) {
      const a = sail(i / 5),
        b = sail((i + 1) / 5);
      quad(i === 3 ? 0xffffff : color, a, b, [0.08, b[1], 0], [0.08, a[1], 0]);
    }
    return bake();
  }
  const boats = [boat(0xff5e22), boat(0x17a0dc)];
  boats[0].scale.setScalar(0.78);
  boats[1].scale.setScalar(0.69);
  for (const s of [-1, 1]) {
    const wing = [0.49 * s, 0.26, 0],
      edge = [0.45 * s, 0.19, -0.27],
      tip = [1.01 * s, 0.11, -0.21];
    quad(0xffffff, [0, 0, 0], wing, edge, [0, 0, -0.3]);
    tri(0xffffff, wing, edge, tip);
    tri(navy, [0.81 * s, 0.17, -0.15], tip, [1.2 * s, -0.02, -0.29]);
  }
  const gull = bake();
  gull.material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const flock = [gull, gull.clone(), gull.clone()];
  scene.add(flock[1], flock[2]);
  function update(t) {
    boats.forEach((boat, i) => {
      const a = t * 0.11 + i * 1.8;
      boat.position.set(
        i ? -11.4 + 0.78 * sin(a) : 8.46 + 1.27 * sin(a),
        0.04 + 0.065 * sin(t * 2 + i),
        i ? -25 : -10,
      );
      boat.rotation.set(0.04 * sin(1.9 * t), i ? -0.31 : -0.29, 0.044 * cos(t * 1.65 + i));
    });
    flock.forEach((bird, i) => {
      const a = t * 0.14 + i * 0.31;
      bird.position.set(20 + 5 * cos(a) - i * 3, 16 + 0.82 * sin(a * 4) + i, -50 + 7 * sin(a));
      bird.rotation.set(-0.31, 0.54 * sin(a), 0.29 * cos(a));
      bird.scale.y = 0.95 + 0.53 * sin(4.6 * t + i);
    });
  }
  update(0);
  return update;
}
