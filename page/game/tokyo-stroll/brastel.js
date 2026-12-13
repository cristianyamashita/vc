// Yokoami 2-6-2. The garage fronts the lane. Entry coordinates run south
// along the river with zero at the middle of the 13.2 m street elevation.
Tokyo.brastel = ({ site, label, PI, light, image, put }) => {
  const { T, Batch } = Tokyo;
  const { side, solid, tile, bulbs, finish } = site('Brastel', -663, 237);
  const { a, front, entry, returnWall } = Tokyo.yokoami(side);
  const pearl = 0xddd4cd,
    steel = 0x595858,
    dark = 0x322e2b;
  const { box, beam } = front;
  const detail = new T.Group(),
    alloy = new Batch(),
    granite = new Batch();

  // Draw the same slanted, wide lettering on the rooftop panels, the doors
  // and the individually raised metal letters. Coordinates in the sign plane.
  function outlines() {
    const shape = (x, y) => new T.Shape().moveTo(x, y);
    const b = shape(0, 0)
      .lineTo(6, 0)
      .lineTo(6, 2)
      .bezierCurveTo(13, -3, 28, -1, 28, 10)
      .bezierCurveTo(28, 20, 13, 23, 6, 17)
      .lineTo(6, 28)
      .lineTo(0, 28);
    b.holes.push(new T.Path().absellipse(13.8, 9.9, 7.8, 5.16, 0, 2 * PI, true));
    const r = shape(29, 0)
      .lineTo(35, 0)
      .lineTo(35, 10)
      .quadraticCurveTo(35, 15, 45.5, 14.3)
      .lineTo(45.5, 19.7)
      .quadraticCurveTo(29, 20, 29, 10);
    const a = shape(47, 14)
      .bezierCurveTo(48, 22, 71, 22, 71, 13)
      .lineTo(71, 0)
      .lineTo(64.8, 0)
      .lineTo(64.8, 1.5)
      .bezierCurveTo(60, -1.8, 44, -1.6, 44, 5.9)
      .bezierCurveTo(44, 12.7, 54, 11.6, 64.6, 12.4)
      .bezierCurveTo(64.7, 16.8, 54, 16.6, 53, 14);
    a.holes.push(
      new T.Path()
        .moveTo(64.8, 8.9)
        .bezierCurveTo(60, 8.1, 50, 9.3, 50, 6)
        .bezierCurveTo(50, 2.8, 64.8, 3.2, 64.8, 8.9),
    );
    const s = shape(72, 6.3)
      .lineTo(78, 6.3)
      .bezierCurveTo(79, 3, 91, 3.6, 91, 6)
      .bezierCurveTo(91, 9.6, 73, 5.2, 73, 13.6)
      .bezierCurveTo(73, 22.2, 96, 22, 96.5, 13.6)
      .lineTo(90.2, 13.6)
      .bezierCurveTo(89, 16.5, 79, 16.1, 79, 13.9)
      .bezierCurveTo(79, 10.8, 97, 14.5, 97, 6.3)
      .bezierCurveTo(97, -2.6, 72, -2.6, 72, 6.3);
    const t = shape(99, 26)
      .lineTo(105, 26)
      .lineTo(105, 19.5)
      .lineTo(112.5, 19.5)
      .lineTo(112.5, 14.7)
      .lineTo(105, 14.7)
      .lineTo(105, 9)
      .quadraticCurveTo(105, 4, 113, 5)
      .lineTo(113, 0)
      .quadraticCurveTo(99, -1.5, 99, 8);
    const e = shape(140.2, 8.4)
      .lineTo(119.5, 8.4)
      .bezierCurveTo(120, 3.2, 130, 3.2, 133.4, 6.2)
      .lineTo(139.7, 6.2)
      .bezierCurveTo(137, -3.3, 113, -2.4, 113, 10)
      .bezierCurveTo(113, 22.5, 141, 24, 140.2, 8.4);
    e.holes.push(
      new T.Path().moveTo(119.6, 12).lineTo(133.4, 12).bezierCurveTo(132.2, 16.7, 121, 16.7, 119.6, 12),
    );
    return [b, r, a, s, t, e, shape(142, 0).lineTo(148.5, 0).lineTo(148.5, 28).lineTo(142, 28)];
  }
  const letters = outlines();
  function wordmark(c, x, y, w, h, colour) {
    c.save();
    c.translate(x, y);
    c.scale(w / 156, -h / 28);
    c.transform(1, 0, 0.28, 1, 0, 0);
    c.fillStyle = colour;
    for (const shape of letters) {
      c.beginPath();
      for (const path of [shape, ...shape.holes]) {
        path.getPoints(16).forEach(({ x, y }, i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.closePath();
      }
      c.fill('evenodd');
    }
    c.restore();
  }
  label('brastel', 1000, 232, '#0c46e2', (c) => {
    c.shadowOffsetY = 6;
    c.shadowBlur = 6;
    c.shadowColor = '#001977';
    wordmark(c, 48, 162, 906, 95, 'white');
  });
  label('yokoami', 64, 322, '#0a408d', (_, t) =>
    [...'横網二丁目6'].forEach((s, i) => t(s, 32, 33 + 51 * i, 'bold 40px sans-serif', 'white')),
  );
  label('lobby', 368, 86, '#c3c8c9', (c) => wordmark(c, 21, 73, 326, 61, '#294680'));
  label('calls', 492, 58, null, (_, t) =>
    t('International Call Service', 246, 29, 'bold 35px Arial', '#a9a8a2', 468),
  );
  label('address', 108, 69, '#155894', (_, t) => t('6-2', 54, 37, 'bold 51px Arial', '#f4efe1'));
  const extrusion = new T.ExtrudeGeometry(letters, {
    depth: 2.3,
    curveSegments: 9,
    bevelEnabled: true,
    bevelThickness: 0.28,
    bevelSize: 0.21,
    bevelSegments: 1,
  });
  const points = extrusion.getAttribute('position');
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      y = points.getY(i),
      z = points.getZ(i);
    const p = entry.v3(-3.94 + 0.0176 * (x + 0.28 * y), 1.917 + y * 0.0195, 0.156 + z * 0.023);
    alloy.indices.push(alloy.vertices.length / 3);
    alloy.vertices.push(p.x, p.y, p.z);
    alloy.colors.push(0.74, 0.75, 0.79);
  }
  extrusion.dispose();

  // Granite spandrels and seams, bronze window reveals, blinds and red
  // triangular emergency access decals on the outer panes.
  function windows(f, x, y, w, n, k) {
    f.box(x, y, 0.016, w + 0.168, 1.696, 0.123, 0x726860);
    f.box(x, y, 0.09, w + 0.086, 1.642, 0.072, dark);
    for (let i = 0; i < n; i++) {
      const u = x + w * ((i + 0.5) / n - 0.5),
        ww = w / n - 0.065;
      f.pane(u, y, 0.13, ww, 1.515, k < 3 ? 0x809696 : 0x66839d);
      if (i) f.box(u - w / (2 * n), y, 0.139, 0.051, 1.578, 0.071, 0x493d35);
      if ((k > 1 || n === 2) && i === (x > 0 ? n - 1 : 0)) {
        const left = f.v3(u - 0.083, y + 0.602, 0.137),
          tip = f.v3(u, y + 0.443, 0.137),
          right = f.v3(u + 0.083, y + 0.602, 0.137);
        solid.quad(left, tip, right, left, 0xac3732);
      }
    }
    f.box(x, y - 0.825, 0.137, w + 0.21, 0.048, 0.182, 0x473b34);
    f.box(x, y + 0.801, 0.155, w + 0.13, 0.063, 0.09, 0x39322f);
  }
  // Keep the ground floor clear behind the portico. The partly open
  // stairwell is set back at the south end of the river elevation.
  box(-1.1, 1.94, -6.6, 19.8, 3.88, 13.2, pearl, tile);
  box(9.9, 1.94, -3.71, 2.2, 3.88, 7.42, pearl, tile);
  box(9.9, 1.94, -12.08, 2.2, 3.88, 2.24, pearl, tile);
  // The lobby is floor 1. Only the central bay continues above floor 8.
  const pitch = 3.22,
    lobby = 3.88,
    half = 4.05;
  const garden = lobby + 7 * pitch,
    balcony = garden + pitch,
    roof = balcony + pitch;
  const mid = (lobby + garden) / 2;
  box(-1.1, mid, -6.6, 19.8, garden - lobby, 13.2, pearl, tile);
  box(9.9, mid, -5.66, 2.2, garden - lobby, 11.32, pearl, tile);
  box(0, balcony, -6.6, half * 2, 2 * pitch, 13.2, pearl, tile);
  box(0, roof + 0.09, -6.6, 8.35, 0.18, 13.4, 0xded8d3);
  // Capped parapet and service hatch behind the illuminated sign.
  box(0, roof + 0.19, -10.46, 7.93, 0.03, 5.03, 0x8c8a86);
  box(0, roof + 0.37, -13.14, 8.18, 0.4, 0.16, pearl);
  for (const s of [-1, 1]) box(s * 4, roof + 0.37, -10.56, 0.16, 0.4, 5.23, pearl);
  box(-1.8, roof + 0.38, -10.88, 1.88, 0.36, 2.32, steel);
  box(-1.8, roof + 0.58, -10.88, 2, 0.08, 2.4, 0xbdbcb8);
  // The four blue panels stand on a steel frame with an open, braced top.
  const signBase = roof + 0.36,
    signTop = signBase + 3.98;
  const sign = front.face(0, -3.85);
  box(0, signBase + 0.03, -3.85, 7.98, 0.08, 7.38, 0x555962);
  for (let i = 0; i < 4; i++) {
    const depth = i % 2 ? 4 : 3.7,
      w = i % 2 ? 7.4 : 8;
    const wall = sign.face(0, 0, (i * PI) / 2);
    wall.box(0, signBase + 1.99, depth - 0.045, w, 3.98, 0.09, 0x173971);
    wall.sign('brastel', 0, signBase + 1.99, depth + 0.006, w, 3.98);
    wall.box(0, signTop, depth, w + 0.08, 0.09, 0.13, 0xbcbfc0);
    for (const x of [-w / 2 + 0.08, 0, w / 2 - 0.08])
      wall.box(x, (roof + signTop) / 2, depth - 0.14, 0.11, signTop - roof, 0.11, steel);
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * w * 0.238;
      wall.beam([x, signBase, depth], [x, signBase - 0.06, depth + 0.6], 0.042, dark);
      wall.beam([x, signBase - 0.09, depth + 0.62], [x, signBase + 0.17, depth + 0.47], 0.123, 0xe4e6e6, 8);
    }
  }
  for (const s of [-1, 1]) {
    sign.beam([-4, signTop, s * 3.7], [4, signTop, -s * 3.7], 0.062, 0xbbc0c1);
    sign.beam([s * 4, signTop, 0], [0, signTop, 3.7], 0.046, 0x949ba2);
    sign.beam([s * 4, signTop, 0], [0, signTop, -3.7], 0.046, 0x949ba2);
  }
  for (const wall of [front, front.face(0, -13.2, PI)]) {
    for (let k = 1; k <= 9; k++) {
      const y = lobby + (k - 0.5) * pitch;
      for (let j = -1; j <= 1; j++) {
        if (k > 7 && j) continue;
        windows(wall, j * 7.15, y, 6.05, 4, k);
        wall.box(j * 7.15, y + 1.153, 0.077, 0.176, 0.161, 0.151, 0xe8e4e0);
      }
      wall.box(0, y - pitch / 2 + 0.07, 0.008, k > 7 ? 8 : 22, 0.162, 0.033, 0xbbaea8);
    }
  }
  const rear = front.face(-11, -6.6, -PI / 2);
  for (let k = 1; k <= 7; k++) {
    const y = lobby + (k - 0.5) * pitch;
    for (const wall of [entry, rear]) {
      windows(wall, -2.81, y, 5.53, 4, k);
      windows(wall, 2.11, y, 2.34, 2, k);
      wall.box(-0.934, y - pitch / 2 + 0.07, 0.021, 11.31, 0.163, 0.061, 0xbbaea8);
      for (const u of [0.07, 1.12]) wall.box(u, y + 1.126, 0.082, 0.156, 0.153, 0.132, 0xf1ebe8);
    }
    entry.box(5.62, y, -2.21, 1.84, pitch + 0.01, 0.12, 0x403c39);
    if (k > 1) {
      entry.box(5.63, y - 1.36, -0.985, 1.94, 0.25, 2.45, pearl, tile);
      entry.box(5.64, y - 0.76, 0.151, 1.94, 1.11, 0.18, pearl, tile);
      entry.box(6.528, y - 0.76, -0.986, 0.14, 1.11, 2.41, pearl, tile);
    }
    entry.box(5.6, y + 1.32, -1.11, 0.62, 0.08, 0.16, 0xddd9ce);
  }
  entry.box(5.645, 4.62, -0.99, 1.911, 1.5, 2.012, pearl, tile);
  entry.box(6.633, mid, -1.872, 0.29, garden - lobby, 0.66, 0x54443f);

  // Side windows and recessed doors face the two planted terraces.
  for (const s of [-1, 1]) {
    const wall = front.face(s * half, -6.6, (s * PI) / 2);
    for (const h of [garden, balcony]) {
      const door = h === garden || s === 1;
      if (door) {
        wall.window(-3.26 * s, h + 1.19, 0.055, 3.97, 2.18, 3, 0x547482, dark);
        wall.box(-3.26 * s, h + 0.09, 0.18, 4.15, 0.12, 0.36, 0xb5aea4);
      } else windows(wall, -3.26 * s, h + pitch / 2, 4.8, 4, 9);
      windows(wall, 2.89 * s, h + pitch / 2, 5.47, 4, 9);
      wall.box(0, h + 0.045, 0.01, 13.2, 0.12, 0.05, 0xb6aba5);
    }
  }
  // Shallow bow on the river side, with a solid apron below the handrail.
  const rim = [[half, -1.03]];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    rim.push([half + 1.14 + 0.41 * Math.sin(t * PI), -1.03 - 4.68 * t]);
  }
  rim.push([half, -5.71]);
  for (let i = 1; i < rim.length; i++) {
    const [x, z] = rim[i - 1],
      [u, v] = rim[i];
    const at = (x, z, y) => front.v3(x, balcony + y, z);
    solid.quad(at(x, z, -0.09), at(u, v, -0.09), at(u, v, 0.64), at(x, z, 0.64), pearl);
    for (const y of [0.64, 1.1]) beam([x, balcony + y, z], [u, balcony + y, v], 0.04, steel);
    beam([x, balcony + 0.57, z], [x, balcony + 1.1, z], 0.024, steel);
    if (z !== v)
      for (const y of [-0.09, 0.09])
        solid.quad(at(half, z, y), at(x, z, y), at(u, v, y), at(half, v, y), 0xaca9a4);
  }

  // Keep the garden in the building batch and add fine leaves with the nearby street cells.
  const random = Tokyo.random(262);
  const crown = new T.IcosahedronGeometry(1, 0);
  crown.setIndex(Array.from({ length: crown.attributes.position.count }, (_, i) => i));
  const turn = new T.Quaternion();
  const trees = [];
  function shrub(x, z, h, r, colour) {
    turn.setFromAxisAngle(Tokyo.vec(0, 1, 0), random() * PI);
    const p = front.at(x, z);
    put(p, 'shrubs', { ...p, base: garden + h - r, h: 1.5 * r, r, rooftop: true });
    solid.add(crown, front.v3(x, garden + h, z), Tokyo.vec(r * 0.74, r * 0.7, r * 0.74), turn, colour);
  }
  const greens = [0x425c30, 0x607b35, 0x2c5537, 0x789145, 0x4e763d];
  for (const s of [-1, 1]) {
    const end = s > 0 ? -11.32 : -13.2;
    const depth = -end;
    box(s * 7.52, garden + 0.03, end / 2, 6.94, 0.06, depth, 0x8f908b);
    // Paving along the office windows, grass beyond, and a low tiled parapet.
    box(s * 8.04, garden + 0.08, end / 2, 4.97, 0.08, depth - 0.54, 0x658444);
    for (let j = 0; j < Math.floor(depth); j++)
      box(s * 4.91, garden + 0.092, -0.51 - j, 1.43, 0.08, 0.965, j % 3 ? 0xb9b6ac : 0xb0ada3);
    for (const z of [-0.105, end + 0.105]) {
      box(s * 7.52, garden + 0.33, z, 6.96, 0.66, 0.21, pearl, tile);
      box(s * 7.52, garden + 0.69, z, 6.99, 0.07, 0.25, steel);
    }
    box(s * 10.9, garden + 0.33, end / 2, 0.2, 0.66, depth, pearl, tile);
    box(s * 10.9, garden + 0.69, end / 2, 0.24, 0.07, depth, steel);
    for (const z of [-0.78, end + 0.78]) {
      box(s * 8.06, garden + 0.22, z, 5.18, 0.34, 0.91, 0x968576);
      box(s * 8.06, garden + 0.4, z, 5.06, 0.05, 0.81, 0x483f30);
      for (let j = 0; j < 11; j++) shrub(s * (5.8 + 0.45 * j), z, 0.6, 0.33 + 0.18 * random(), greens[j % 5]);
    }
    for (let j = 0; j < depth - 3; j++) {
      const z = -1.57 - j;
      shrub(s * 10.03, z, 0.48, 0.57 + random() * 0.17, greens[j % 5]);
      shrub(s * 10.21, z - 0.42, 0.38, 0.43, greens[(j + 2) % 5]);
    }
    // Small ornamental trees, staggered so each wing has a different silhouette.
    for (const z of s > 0 ? [-2.65, -8.74] : [-4.35, -10.1]) {
      const x = s * 8.98;
      trees.push({ x, z });
      beam([x, garden + 0.1, z], [x, garden + 1.92, z], 0.094, 0x634738, 7, 0.62);
      for (let i = 0; i < 5; i++) {
        const u = x + 0.56 * Math.cos(1.26 * i),
          v = z + 0.56 * Math.sin(1.26 * i);
        beam([x, garden + 0.94, z], [u, garden + 1.58, v], 0.048, 0x624632);
        shrub(u, v, 1.63 + random() * 0.31, 0.7, greens[i]);
      }
      shrub(x, z, 2.24, 0.71, 0x6b893f);
    }
    for (let j = 0; j < 7; j++)
      box(s * (6.36 + 0.21 * (j % 2)), garden + 0.133, -2.3 - j * 1.04, 0.86, 0.048, 0.87, 0xbbb6a7);
    for (const z of [-5.9, -7.28]) box(s * 8.45, garden + 0.33, z, 0.56, 0.41, 0.12, steel);
    for (let j = 0; j < 4; j++)
      box(s * (8.18 + 0.17 * j), garden + 0.56, -6.59, 0.154, 0.072, 1.93, 0x966947);
  }
  crown.dispose();

  // A drone can descend over the planted wings and approach the balcony.
  // Keep the surveyed box as the fallback until this model loads.
  const origin = front.at(0, 0);
  const co = Math.cos(a),
    si = Math.sin(a);
  Tokyo.houses.find((h) => h.model === 'brastel').roofAt = (p) => {
    const dx = p.x - origin.x,
      dz = p.z - origin.z;
    const x = dx * co - dz * si,
      z = dx * si + dz * co;
    if (Math.abs(x) < half + 0.22) return z > -7.87 ? signTop + 0.07 : roof + 0.65;
    if (x > 0 && x < half + 1.72 && z > -5.9 && z < -0.88) return balcony + 1.14;
    if (trees.some((t) => (x - t.x) ** 2 + (z - t.z) ** 2 < 2.1)) return garden + 3.05;
    return garden + 1.18;
  };

  // Facing the river, the left seven bays are stone. Only the rightmost
  // bay opens into the lobby, with an angled advertisement on its return.
  const e = entry;
  for (const [x1, x2, n] of [
    [-6.6, 0.84, 8],
    [4.27, 4.74, 1],
    [0.84, 4.27, 4],
  ]) {
    const w = (x2 - x1) / n,
      low = x1 === 0.84 ? 2.74 : 0.13;
    e.box((x1 + x2) / 2, (3.89 + low) / 2, 0.032, x2 - x1, 3.89 - low, 0.073, 0x3e3937);
    for (let i = 0; i < n; i++) {
      const x = x1 + w * (i + 0.5);
      for (const [y, h] of [
        [0.58, 0.9],
        [1.47, 0.88],
        [2.325, 0.83],
        [3.055, 0.63],
        [3.63, 0.52],
      ]) {
        if (y < low) continue;
        e.box(x, y, 0.094, w - 0.019, h - 0.017, 0.058, i % 3 === 0 ? 0x85817b : 0x797974, granite);
      }
    }
  }
  e.box(-0.93, 3.83, 0.169, 11.4, 0.09, 0.264, 0xb2aaa5);
  e.box(-0.93, 3.755, 0.191, 11.37, 0.057, 0.247, 0x615b56);
  e.beam([-6.59, 3.948, 0.136], [4.75, 3.948, 0.136], 0.036, 0xb5b1aa, 8);
  for (const x of [-3.94, -0.02, 3.99]) {
    e.beam([x, 3.94, 0.166], [x, 4.046, 0.44], 0.029, dark);
    e.beam([x, 4, 0.448], [x, 4.22, 0.367], 0.064, 0x323742, 10, 1.61);
    e.beam([x, 4.22, 0.367], [x, 4.23, 0.362], 0.089, 0xffefd5, 10);
  }
  // The steel mirror band wraps around the sides and projects over the plants.
  e.box(-0.825, 2.968, 0.49, 10.41, 0.47, 0.95, 0x454241);
  e.box(-0.825, 2.99, 0.526, 10.43, 0.419, 0.993, 0xe6e5de, alloy);
  for (const h of [2.774, 3.207]) e.box(-0.825, h, 1.015, 10.45, 0.025, 0.053, 0xbbbbbb);
  for (let j = 0; j < 5; j++) e.box(-5.02 + j * 2.12, 2.99, 1.024, 0.012, 0.41, 0.008, 0x757370);
  e.sign('calls', -2.55, 1.741, 0.147, 2.34, 0.217);
  e.sign('address', 0.552, 1.676, 0.144, 0.191, 0.119);
  e.sign('yokoami', -6.416, 1.53, 0.133, 0.137, 0.849);
  e.box(2.54, 2.876, -1.096, 3.7, 0.32, 2.23, 0x67635c);
  e.box(2.55, 0.144, -0.45, 3.52, 0.046, 3.7, 0x918b85);
  for (const u of [1.24, 2.55, 3.88])
    for (const v of [0.673, -0.255, -1.42]) {
      e.beam([u, 2.72, v], [u, 2.736, v], 0.09, 0x27282a, 12);
      e.box(u, 2.708, v, 0.106, 0.021, 0.094, 0xffedbc, bulbs);
    }
  e.box(0.802, 1.443, -1.02, 0.18, 2.6, 2.34, 0x615d58, granite);
  e.box(2.55, 1.45, -1.961, 3.42, 2.57, 0.14, 0x24282b);
  e.shop(2.154, -1.864, 2.58, 'service');
  // Tinted outer sliding doors in front of the illuminated reception area.
  const tint = new Batch();
  e.rect(tint, 2.2, 1.362, -1.796, 2.48, 2.31, 0xffffff);
  const glass = tint.mesh(
    new T.MeshBasicMaterial({ color: 0x101a21, transparent: true, opacity: 0.59, depthWrite: false }),
  );
  glass.castShadow = false;
  detail.add(glass);
  for (const x of [0.94, 1.574, 2.203, 2.832, 3.46]) {
    e.box(x, 1.397, -1.764, 0.056, 2.457, 0.109, 0xc4c0ae, alloy);
    if (x > 1.5 && x < 2.9) e.box(x, 1.28, -1.641, 0.04, 0.421, 0.041, 0xd1c8ac);
  }
  for (const y of [0.226, 1.055, 2.532])
    e.box(2.2, y, -1.733, 2.55, y === 1.055 ? 0.033 : 0.106, 0.06, 0x959492);
  e.sign('lobby', 1.52, 0.847, -1.691, 0.917, 0.208);
  for (const x of [2.39, 2.63]) {
    e.box(x, 1.54, -1.708, 0.202, 0.29, 0.012, x < 2.55 ? 0xe7e8e6 : 0xf8ecba);
    for (let i = 0; i < 6; i++) e.box(x, 1.61 - i * 0.029, -1.7, 0.151, 0.007, 0.006, 0x6a7072);
  }
  returnWall.box(0, 1.432, 0, 2.16, 2.594, 0.092, 0x4d4947);
  const print = new Batch();
  returnWall.rect(print, 0, 1.435, 0.06, 2.027, 2.326, 0xffffff);
  const poster = image;
  poster.colorSpace = T.SRGBColorSpace;
  poster.anisotropy = 8;
  const ad = print.mesh(new T.MeshLambertMaterial({ map: poster, emissiveMap: poster, emissive: 0x585858 }));
  ad.geometry.setAttribute('uv', new T.Float32BufferAttribute(print.uv, 2));
  ad.castShadow = false;
  detail.add(ad);
  e.box(5.67, 4.14, 0.043, 1.786, 1.912, 0.084, 0x222429);
  for (const [x, w] of [
    [5.137, 0.591],
    [5.624, 0.22],
    [6.164, 0.716],
  ]) {
    for (const s of [-1, 1]) {
      e.box(x + (s * w) / 2, 4.137, 0.146, 0.036, 1.792, 0.087, 0xcecdc9);
      e.box(x, 4.137 + s * 0.891, 0.146, w, 0.043, 0.078, 0xcecdc9);
    }
    for (let y = 3.339; y < 5.014; y += 0.107) e.box(x, y, 0.127, w, 0.009, 0.018, 0xaaa9a4);
    for (let u = x - w / 2 + 0.092; u < x + w / 2; u += 0.097)
      e.box(u, 4.14, 0.125, 0.009, 1.76, 0.018, 0xbab9b6);
  }
  // Granular polished granite with darker recesses beneath the canopy.
  const rock = new T.MeshLambertMaterial({ vertexColors: true });
  rock.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { textureStone: { value: light.concrete.map } }, light.uniforms);
    s.vertexShader =
      'varying vec3 loc;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nloc=position;');
    s.fragmentShader =
      'varying vec3 loc;uniform sampler2D textureStone;uniform float rain,night;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
   #include <color_fragment>
   vec2 uv=vec2(dot(loc.xz,vec2(-.441,.897)),loc.y);
   float fleck=texture2D(textureStone,uv*1.07).g;
   float dust=texture2D(textureStone,uv*.174).r;
   float shade=.72+.28*smoothstep(0.,.49,abs(loc.y-2.73));
   float grain=fract(52.982*fract(dot(floor(uv*199.),vec2(.06711,.00584))));
   diffuseColor.rgb*=shade*clamp(.34+fleck*1.84+dust*.81+grain*.45,.54,1.72)*(1.-rain*.21);
   totalEmissiveRadiance+=night*vec3(.095,.077,.05)*smoothstep(.6,1.85,loc.y)*(1.-smoothstep(1.99,2.7,loc.y));
   `,
      );
  };
  detail.add(granite.mesh(rock));
  // Warped specular reflection of the river skyline and the expressway soffit.
  // The band and bevelled letters share one draw call and follow the camera.
  const mirror = new T.ShaderMaterial({
    fog: true,
    vertexColors: true,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), ...light.uniforms },
    vertexShader: `
   #include <fog_pars_vertex>
   varying vec3 pos,axis,tint;
   void main(){
     pos=position;axis=normal;tint=color;
     vec4 mvPosition=modelViewMatrix*vec4(pos,1.);
     gl_Position=projectionMatrix*mvPosition;
     #include <fog_vertex>
   }`,
    fragmentShader: `
   #include <fog_pars_fragment>
   ${light.surfaces.city}
   varying vec3 pos,axis,tint;
   uniform float night;
   uniform vec3 horizon,zenith;
   void main(){
     float u=dot(pos.xz,vec2(-.441,.897));
     vec3 n=normalize(axis+vec3(.008*sin(u*16.),.019*cos(u*5.2)+.007*sin(pos.y*24.+u*13.),0.));
     vec3 r=reflect(normalize(pos-cameraPosition),n);
     vec3 sky=mix(horizon,zenith,smoothstep(.06,.77,r.y));
     vec3 city=skyline(pos+n*.21,r,sky,night);
     float horizonLine=.156+.096*sin(16.*r.x+5.*r.z);
     float skyBand=smoothstep(horizonLine-.014,horizonLine+.006,r.y);
     vec3 rail=mix(vec3(.069,.077,.087),vec3(.285,.258,.224),smoothstep(.08,.17,r.y));
     rail*=.58+.42*smoothstep(.0,.051,abs(fract(r.z*11.)-.5));
     vec3 chrome=mix(rail*(1.-.71*night),city*1.06,skyBand);
     float bearing=dot(r.xz,vec2(-.441,.897));
     float column=smoothstep(.017,.05,abs(fract(bearing*3.6+.06)-.5));
     float roof=smoothstep(.264,.272,r.y+.02*sin(u*1.6));
     chrome*=mix(.24,1.,column)*mix(1.,.56,roof);
     chrome+=vec3(.49,.44,.32)*exp(-abs(r.y-horizonLine)*88.)*(1.-night*.65);
     chrome+=pow(abs(sin(6.4*r.z+7.3*r.x)),38.)*vec3(.52,.5,.42)*(.13+.84*skyBand);
     gl_FragColor=vec4((chrome+.048)*tint,1.);
     #include <colorspace_fragment>
     #include <fog_fragment>
   }`,
  });
  detail.add(alloy.mesh(mirror));
  // White tile beds, a low trimmed hedge and three topiary bushes.
  for (const [x1, x2] of Tokyo.brastelBeds) {
    const w = x2 - x1,
      x = (x1 + x2) / 2;
    e.box(x, 0.322, 0.529, w, 0.372, 1.18, pearl, tile);
    e.box(x, 0.52, 0.53, w - 0.12, 0.041, 1.016, 0x382d1e);
    for (let u = x1 + 0.24; u < x2; u += 0.383) e.bush(u, 0.82, 0.615, 0.345, 0.496);
  }
  for (const u of [-5.69, -0.24, 5.63]) {
    e.bush(u, 0.491, 2.31, 0.592, 0.515);
    e.bush(u, 0.484, 1.59, 0.59, 0.764);
  }
  for (const u of [-6.39, -4.88, -2.79, -0.853, 4.99]) {
    e.beam([u, 0.545, 0.722], [u, 1.222, 0.722], 0.031, steel);
    e.box(u, 1.267, 0.722, 0.126, 0.139, 0.109, 0xfff2cb, bulbs);
    e.box(u, 1.348, 0.722, 0.145, 0.027, 0.128, steel);
  }
  e.box(0.12, 0.081, 1.644, 13.59, 0.154, 3.29, 0x706f6c);
  for (let j = 0; j < 11; j++) {
    const x = -6.06 + j * 1.244;
    e.box(x, 0.106, 3.28, 1.232, 0.147, 0.184, 0xb1aea6);
    if (j % 2) e.box(x, 0.186, 3.28, 0.874, 0.014, 0.146, 0xf3ab4a);
  }
  // Sumida's two interlocking arcs per panel.
  for (let i = 0; i < 4; i++) {
    const x = -5 + i * 3.14,
      c = 0xeaf1ee;
    e.beam([x, 0.135, 3.055], [x, 1.038, 3.055], 0.037, c, 8);
    if (i === 3) break;
    for (const y of [0.417, 1.013]) e.beam([x, y, 3.055], [x + 3.14, y, 3.055], 0.022, c, 6);
    for (const s of [-1, 1])
      for (let k = 0; k < 14; k++) {
        const wave = (j) => [
          x + 1.57 + (j / 7 - 1) * (s === 1 ? 1.254 : 0.627),
          0.715 + s * (0.29 - 0.58 * (j / 7 - 1) ** 2),
          3.055,
        ];
        e.beam(wave(k), wave(k + 1), 0.016, c, 5);
      }
  }
  // Tie the stone curb into the next doorway and back to the underpass.
  e.box(16.885, 0.079, 2.312, 19.94, 0.156, 1.954, 0x777774);
  for (let j = 0; j < 16; j++) e.box(7.55 + j * 1.244, 0.106, 3.28, 1.232, 0.147, 0.184, 0xb1aea6);
  e.box(-2.78, 0.171, 2.837, 1.78, 0.041, 0.718, 0x5f653b);
  // Higher, pruned crown and the paired stakes of the plane tree.
  e.tree(-2.78, 2.794, 1.16, { trunk: 0.108, raise: 0.73, bark: 0x897f6c });
  for (const s of [-1, 1]) e.beam([-2.68 + s * 0.4, 0.17, 2.892], [-2.78, 1.48, 2.795], 0.035, 0x937050);
  for (let i = 0; i < 8; i++) e.box(-4.276 + i * 0.054, 0.025, 3.599, 0.033, 0.044, 0.352, 0x343535);
  e.box(-5.65, 0.176, 1.611, 0.62, 0.024, 0.45, 0xe5bb58);
  // Crosswalk over the lane and orange centre line approach.
  for (let i = 0; i < 8; i++) e.box(-7.44 - i * 0.91, 0.019, 1.98, 0.454, 0.014, 3.21, 0xece9e1);
  for (let j = -1; j <= 1; j++) {
    const x = j * 7.15;
    box(x, 1.74, 0.012, 5.95, 3.15, 0.065, dark);
    for (let i = 0; i < 40; i++) box(x, 0.24 + i * 0.077, 0.058, 5.94, 0.019, 0.043, steel);
    box(x - 0.49, 1.62, 0.095, 0.28, 0.16, 0.02, 0xeaeadd);
    box(x - 0.49, 1.62, 0.112, 0.11, 0.12, 0.02, 0xca3020);
    box(x, 3.43, 0.065, 6.46, 0.16, 0.17, 0x99918e);
  }
  // Utility pole, junction boxes and service drops.
  beam([10.77, 0.14, 0.96], [10.77, 13.2, 0.96], 0.141, 0x90939a, 10, 0.73);
  Tokyo.obstacle(front.at(10.77, 0.96), 0.17);
  for (let k = 0; k < 4; k++) {
    box(10.77, 6.27 + k * 1.32, 0.96, 0.34, 0.072, 0.36, steel);
    beam([10.77, 6.3 + k * 1.32, 0.96], [-19, 6.62 + k * 1.21, 2.4], 0.019, 0x232831, 4);
  }
  box(10.54, 5.67, 1, 0.34, 0.75, 0.29, 0xc1c8c8);
  // A bicycle against the roller shutters and a small parking restriction sign.
  const bike = front.face(5.18, 0.36);
  for (const x of [-0.56, 0.56]) {
    for (let j = 0; j < 20; j++) {
      const onWheel = (i) => [x + 0.327 * Math.cos((i * PI) / 10), 0.49 + 0.327 * Math.sin((i * PI) / 10), 0];
      bike.beam(onWheel(j), onWheel(j + 1), 0.027, 0x23292d, 5);
      if (j % 2 === 0) bike.beam([x, 0.49, 0], onWheel(j), 0.009, 0xa3a5ac, 4);
    }
    bike.beam([x, 0.49, 0], [x * 0.65, 1.05, 0], 0.024, 0x423531);
    bike.beam([x, 0.49, 0], [0, 0.413, 0], 0.021, 0xb98b32);
  }
  bike.beam([-0.36, 0.91, 0], [0.37, 0.91, 0], 0.029, 0xb98b32);
  bike.beam([-0.36, 0.91, 0], [0, 0.413, 0], 0.027, 0x433931);
  bike.box(-0.36, 1.046, 0, 0.231, 0.08, 0.136, 0x292522);
  bike.box(0.36, 1.088, 0, 0.035, 0.048, 0.42, 0x423531);
  Tokyo.obstacle(bike.at(0, 0), 0.427);
  beam([4.31, 0.16, 1.27], [4.31, 3.71, 1.27], 0.046, 0xced0cd);
  beam([4.31, 3.46, 1.27], [4.31, 3.46, 1.333], 0.334, 0xe5ecee, 22);
  beam([4.31, 3.46, 1.34], [4.31, 3.46, 1.35], 0.302, 0xb73627, 22);
  beam([4.31, 3.46, 1.36], [4.31, 3.46, 1.37], 0.251, 0x2658a6, 22);
  beam([4.11, 3.66, 1.38], [4.51, 3.26, 1.38], 0.035, 0xc93432);
  // Brown office block between Brastel and the bridge.
  const adjacent = side(-680, 246, a + PI / 2);
  for (let k = 0; k < 8; k++) {
    adjacent.box(0, 2.1 + k * 4.14, 0.22, 15.84, 4.08, 0.45, 0x886358, tile);
    if (k) {
      adjacent.window(0, 2.12 + k * 4.14, 0.46, 13.67, 2.08, 8, 0x758993);
      continue;
    }
    for (const x of [-4.7, 0, 4.7]) {
      adjacent.box(x, 1.79, 0.474, 4.36, 3.31, 0.086, 0xa39b89);
      for (let j = 0; j < 37; j++) adjacent.box(x, 0.244 + 0.087 * j, 0.522, 4.36, 0.018, 0.028, 0x676454);
    }
  }
  Tokyo.terrain.conform(finish(detail, [ad, glass]));
};
