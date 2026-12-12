Mercer.rail = function () {
  const { T, PI, Batch, glow, chrome, steel, glass, rand, pick, subway, street, halo, canvasMap, label } = Mercer;
  const b = new Batch(),
    wall = new Batch(),
    iron = 0x363139,
    green = 0x155249,
    aluminum = 0xbcbfc8,
    white = 0xffffff;
  const rock = 0xd3bac3,
    concrete = 0xb3b2b7;
  const tile = canvasMap('tile', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#77746f';
    ctx.fillRect(0, 0, w, h);
    for (let j = 0; j < 10; j++)
      for (let i = -1; i < 5; i++) {
        const x = (i + (j % 2) * 0.5) * 102.4;
        ctx.fillStyle = pick(['#efe9d9', '#e2e3db', '#d5d5cb', '#ebe7db']);
        ctx.fillRect(x, j * 51.2, 100.4, 49.2);
        ctx.fillStyle = '#ffffff86';
        ctx.fillRect(x, j * 51.2, 100.4, 2);
      }
  });
  const sign = canvasMap('station', 768, 176, (ctx, w, h) => {
    ctx.fillStyle = '#11151c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fefaf4';
    ctx.fillRect(0, 8, w, 5);
    ctx.font = 'bold 113px Arial';
    ctx.fillText('Mercer St', 21, 134, 553);
    ctx.fillStyle = '#fa6130';
    ctx.beginPath();
    ctx.arc(677, 93, 66, 0, PI * 2);
    ctx.fill();
    ctx.fillStyle = 'white';
    ctx.fillText('M', 631, 134);
  });
  const circle = canvasMap('route', 128, 128, (ctx) => {
    ctx.fillStyle = '#141724';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#fa6329';
    ctx.beginPath();
    ctx.arc(64, 64, 62, 0, 2 * PI);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 92px Arial';
    ctx.fillText('M', 25, 97);
  });
  const map = canvasMap('lines', 256, 368, (ctx, w, h) => {
    ctx.fillStyle = '#f0e6d2';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#84c5d1';
    ctx.beginPath();
    ctx.moveTo(0, 54);
    ctx.lineTo(220, 368);
    ctx.lineTo(181, 368);
    ctx.lineTo(0, 130);
    ctx.fill();
    for (let j = 0; j < 13; j++) {
      ctx.strokeStyle = pick(['#ff5d2e', '#3363ab', '#287b50', '#e9ac35']);
      ctx.lineWidth = 3;
      let x = rand() * w;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      for (let k = 1; k < 16; k++) {
        if (rand() < 0.38) x += pick([-24, 24]);
        ctx.lineTo(x, k * 25);
        ctx.fillStyle = '#222';
        ctx.fillRect(x - 2, k * 25 - 2, 4, 4);
      }
      ctx.stroke();
    }
    ctx.fillStyle = '#14161d';
    ctx.fillRect(0, 0, w, 32);
    ctx.font = 'bold 22px Arial';
    ctx.fillStyle = 'white';
    ctx.fillText('Subway', 8, 24);
  });
  // Rock, road deck and conduit across the front of the cutaway.
  b.box(0, -7.51, 0, 46, 1.24, 24, rock, 0, 'rock', 3.8);
  wall.box(-1.315, -3.445, -5.41, 43.37, 6.89, 13.18, rock, 0, 'rock', 3.8);
  b.box(21.685, -3.445, -11.5, 2.63, 6.89, 1, rock, 0, 'rock', 3.8);
  b.box(22.81, -3.445, -4.12, 0.38, 6.89, 13.76, rock, 0, 'rock', 3.8);
  b.box(-1.315, -0.26, 6.59, 43.37, 0.51, 10.82, 0x776a64, 0, 'concrete', 3.4);
  b.box(21.685, -0.26, 7.38, 2.63, 0.51, 9.24, 0x776a64, 0, 'concrete', 3.4);
  for (const y of [-0.21, -0.43]) b.bar([-23, y, 12.04], [23, y, 12.04], 0.065, y === -0.21 ? 0xba4530 : iron);
  for (let i = -22; i < 23; i += 2.2) {
    b.box(i, -0.3, 12.11, 0.087, 0.55, 0.054, iron);
    b.box(i, -0.61, 6.58, 0.21, 0.27, 10.79, iron);
  }
  // Track bed, ties, fasteners and platform edge.
  b.box(-0.2, -6.254, 4.605, 45.6, 1.33, 6.85, 0x857b7b, 0, 'concrete', 2.2);
  wall.box(-1.34, -3.04, 1.24, 43.32, 5.12, 0.13, white, 0, tile, 3.1);
  for (const y of [-5.38, -1.4, -1.16]) wall.box(-1.34, y, 1.33, 43.32, y === -5.38 ? 0.41 : 0.128, 0.08, green);
  b.box(-0.2, -5.603, 4.59, 45.6, 0.066, 6.88, 0xddd7d5, 0, 'concrete', 2);
  b.box(-0.2, -5.547, 7.76, 45.6, 0.04, 0.54, 0xffcc3f);
  b.box(-0.2, -5.585, 8.021, 45.6, 0.053, 0.027, 0xffe8b0, glow);
  for (let x = -22.9; x < 22.5; x += 1.12) {
    b.box(x, -6.27, 8.039, 0.018, 1.18, 0.025, 0x352e30);
    for (let j = 0; j < 6; j++) b.box(x + j * 0.185, -5.523, 7.76, 0.056, 0.012, 0.38, 0xffd571);
  }
  b.box(-0.2, -6.22, 8.032, 45.6, 0.021, 0.044, 0x423837);
  for (let x = -22.9; x < 22.7; x += 0.51) {
    b.box(x, -6.79, 10.04, 0.21, 0.17, 3.49, 0x694934);
    for (const z of [9.21, 10.85]) {
      b.box(x, -6.68, z, 0.221, 0.078, 0.36, iron);
      for (const s of [-1, 1]) b.cylinder(x, -6.62, z + s * 0.119, 0.036, 0.068, aluminum, steel, 1, 6);
    }
  }
  for (const z of [9.21, 10.85, 11.62]) {
    b.box(0, -6.56, z, 46, 0.18, 0.101, 0xa76441);
    b.box(0, -6.445, z, 46, 0.062, 0.15, aluminum, steel);
  }
  for (let x = -22; x < 20.4; x += 5.5) {
    const z = 6.17;
    b.box(x, -3.18, z, 0.213, 4.85, 0.36, green);
    b.shade(x, -5.565, z, 2.1, 1.42);
    for (const dz of [-0.17, 0.17]) b.box(x, -3.18, z + dz, 0.35, 4.85, 0.064, green);
    b.box(x, -5.42, z, 0.52, 0.29, 0.53, green);
    b.box(x, -1.03, z, 0.62, 0.37, 0.56, green);
    for (const s of [-1, 1]) {
      b.bar([x, -1.76, z], [x + s * 0.64, -1.08, z], 0.08, green);
      for (const y of [-4.99, -4.62, -2.07, -1.69]) b.ball(x + s * 0.11, y, z + 0.21, 0.026, 0.026, 0.026, aluminum);
    }
    b.box(x, -2.54, z + 0.21, 0.43, 0.7, 0.05, iron);
    b.face(x, -2.51, z + 0.241, 0.32, 0.32, circle);
    if (x < 16.5) {
      wall.box(x + 2.6, -3.48, 1.44, 1.49, 2.17, 0.11, iron);
      wall.face(x + 2.6, -3.48, 1.506, 1.38, 2.04, map, 0xd1cabc, glow);
    }
    for (const vz of [2.2, 6.4]) {
      b.box(x, -1, vz, 5.5, 0.28, 0.4, iron);
      b.box(x, -1.19, vz, 4.36, 0.13, 0.25, white, glow);
      halo(subway, x, -1.33, vz, 3.19, 0xffde9d, 0.41).scale.set(7.5, 1.39, 1);
    }
  }
  for (const x of [-16, -5, 6, 16]) {
    b.box(x - 3.04, -1.84, 4.21, 3.98, 0.91, 0.16, iron);
    b.face(x - 3.04, -1.84, 4.302, 3.92, 0.88, sign);
    for (const s of [-1, 1]) b.box(x - 3.04 + s * 1.55, -1.09, 4.22, 0.044, 0.79, 0.054, iron);
    for (let k = 0; k < 4; k++) {
      b.box(x, -5.02, 2.36 + k * 0.162, 3.4, 0.106, 0.142, 0xbe6732);
      b.box(x, -4.84 + k * 0.166, 2.28, 3.4, 0.134, 0.09, 0xb55e30);
    }
    for (const dx of [-1.36, 1.36]) {
      b.box(x + dx, -5.26, 2.62, 0.1, 0.61, 0.48, iron);
      b.box(x + dx, -4.77, 2.23, 0.08, 0.73, 0.08, iron);
    }
    b.shade(x, -5.566, 2.62, 5.1, 1.33);
  }
  // Steps meet a real opening in the street deck.
  for (let k = 0; k < 31; k++) {
    const h = (5.71 * (31 - k)) / 31;
    b.box(21.5, -5.57 + h / 2, -10.78 + k * 0.44, 2.24, h, 0.44, 0x969294, 0, 'concrete', 2);
    b.box(21.5, -5.565 + h, -10.58 + k * 0.44, 2.23, 0.02, 0.04, 0xffd7a1, glow);
  }
  b.build(subway);
  wall.build(Mercer.stationWall);
  const entry = new Batch();
  for (const x of [20.25, 22.73]) {
    for (const z of [-6.03, 0.87, 7.65]) entry.cylinder(x, 0.67, z, 0.086, 1.32, green);
    entry.bar([x, 1.24, -6], [x, 1.24, 7.65], 0.074, green);
    entry.bar([x, 0.28, -6], [x, 0.28, 7.65], 0.059, green);
    for (let j = 0; j < 55; j++) entry.box(x, 0.74, -5.94 + j * 0.25, 0.034, 0.94, 0.036, green);
    entry.bar([x, 0.94, -5.94], [x, -4.67, 7.57], 0.065, aluminum, chrome);
    entry.cylinder(x, 1.38, -6, 0.103, 2.58, green);
    entry.ball(x, 2.8, -6, 0.24, 0.26, 0.24, 0x6affa3, glow);
    halo(street, x, 2.8, -11, 1.63, 0x55ffab);
  }
  entry.box(21.5, 2.21, -5.99, 2.52, 0.57, 0.132, iron);
  entry.face(21.5, 2.21, -5.91, 2.41, 0.53, sign);
  entry.face(21.5, 2.21, -6.07, 2.41, 0.53, sign, white, glow, 0, PI);
  entry.build(street, 0, 0, -5);
  const train = new T.Group();
  const seats = [-15.25, -4.5, 6.3, 16.8].map((x) => [subway, x, -4.967, 2.61]);
  subway.add(train);
  const destination = label('train', 'M    FOREST HILLS', '#0e111b', '#ffb444', 'bold 74px monospace', 770);
  for (let car = 0; car < 2; car++) {
    const t = new Batch();
    t.box(0, -5.61, 0, 14.82, 0.39, 2.8, iron);
    t.box(0, -5.39, 0, 14.82, 0.12, 2.81, 0xbfa394);
    t.box(0, -2.64, 0, 14.84, 0.28, 2.88, aluminum, steel);
    t.box(0, -2.445, 0, 14.57, 0.2, 2.46, aluminum, steel);
    for (const x of [-4.85, 0, 4.85]) {
      t.box(x, -2.28, 0, 2.4, 0.18, 1.47, iron);
      for (let j = 0; j < 10; j++) t.box(x - 0.99 + j * 0.22, -2.16, 0, 0.09, 0.074, 1.31, aluminum, steel);
    }
    for (const side of [-1, 1]) {
      const z = side * 1.42;
      t.box(0, -4.96, z, 14.84, 0.91, 0.089, aluminum, steel);
      t.box(0, -2.96, z, 14.84, 0.51, 0.09, aluminum, steel);
      t.box(0, -3.14, z * 1.04, 14.87, 0.119, 0.06, 0x215682);
      t.box(0, -2.85, side * 1.13, 14.32, 0.062, 0.086, 0xffefca, glow);
      t.box(0, -4.83, side * 0.98, 14.47, 0.35, 0.54, 0x596789);
      for (let j = 0; j < 6; j++) t.box(0, -5.32 + j * 0.134, z * 1.037, 14.81, 0.04, 0.051, 0x71727b, steel);
      for (let j = 0; j < 6; j++) {
        const x = j * 2.45 - 6.125;
        if (j % 2 === 0) {
          t.box(x, -4.12, z * 1.04, 2.13, 2.59, 0.109, iron);
          for (const s of [-1, 1]) {
            const u = x + s * 0.492;
            t.box(u, -4.12, z * 1.082, 0.935, 2.51, 0.074, aluminum, steel);
            t.box(u, -3.88, z * 1.113, 0.757, 1.33, 0.061, iron);
            t.box(u, -3.88, z * 1.143, 0.68, 1.24, 0.04, 0x3d3b3a, glass);
            t.box(u, -4.73, z * 1.12, 0.102, 0.08, 0.03, 0xe52f16);
          }
        } else {
          for (const s of [-1, 1]) t.box(x + 1.18 * s, -3.84, z, 0.518, 1.43, 0.08, aluminum, steel);
          for (const y of [-3.25, -4.48]) t.box(x, y, z * 1.04, 1.93, 0.11, 0.085, iron);
          for (const dx of [-0.94, 0, 0.94]) t.box(x + dx, -3.854, z * 1.04, 0.073, 1.26, 0.073, iron);
          t.box(x, -3.48, z * 1.04, 1.95, 0.052, 0.071, iron);
          t.face(x, -3.86, z * 1.036, 1.88, 1.215, 'tint', white, 0, 0, side === 1 ? 0 : PI);
          if (side === 1 && j === 3) t.face(x, -2.952, 1.482, 1.78, 0.244, destination);
        }
        t.cylinder(x, -4.05, 0.31, 0.032, 2.71, 0xf2c798, chrome);
      }
      if (side === 1) {
        t.face(
          6.838,
          -2.93,
          1.497,
          0.54,
          0.218,
          label('number' + car, String(4812 + car), '#141a20', '#eeeeee', 'bold 96px Arial', 260),
        );
        t.face(-5.05, -4.87, 1.505, 0.267, 0.267, circle);
      }
      for (const x of [-3.14, -1.04, 1.04, 3.14]) {
        t.box(x, -5.91, z * 0.84, 1.98, 0.48, 0.38, 0x353a46);
        for (let j = 0; j < 5; j++) t.box(x, -6.06 + j * 0.067, z * 0.988, 1.66, 0.027, 0.033, aluminum, steel);
      }
      for (const x of [-5.9, -4.47, 4.47, 5.9]) {
        t.box(x, -5.95, 0, 1.54, 0.4, 2.51, iron);
        t.cylinder(x, -6.061, 1.25 * side, 0.358, 0.16, 0x39333b, steel, 1, 20, PI / 2);
        t.cylinder(x, -6.061, 1.36 * side, 0.205, 0.121, iron, 0, 1, 12, PI / 2);
        t.cylinder(x, -6.061, 1.448 * side, 0.126, 0.073, aluminum, steel, 1, 8, PI / 2);
        for (let j = 0; j < 4; j++) t.cylinder(x + 0.328, -6.13 + j * 0.08, 1.329 * side, 0.119, 0.045, aluminum, steel);
      }
      const nose = side * 7.4;
      t.box(nose, -4.06, 0, 0.13, 2.83, 2.88, aluminum, steel);
      t.box(nose * 1.012, -3.76, 0, 0.133, 1.97, 2.68, iron);
      t.box(nose * 1.014, -5.44, 0, 0.16, 0.108, 2.92, iron);
      for (const dz of [-0.45, 0.45]) t.box(nose * 1.022, -4.15, dz, 0.056, 2.48, 0.044, aluminum, steel);
      for (const dz of [-0.91, 0, 0.91]) {
        t.box(nose * 1.023, -3.952, dz, 0.05, 1.34, 0.758, 0x172631, glass);
        t.bar([nose * 1.028, -4.53, dz - 0.28], [nose * 1.028, -3.9, dz + 0.12], 0.017, iron);
      }
      if (side === 1) t.face(7.605, -3.028, 0, 0.511, 0.511, circle, white, glow, 0, PI / 2);
      for (const s of [-1, 1]) {
        t.cylinder(nose * 1.02, -4.97, s * 1.06, 0.18, 0.22, iron, 0, 1, 16, 0, PI / 2);
        t.cylinder(
          nose * 1.034,
          -4.97,
          s * 1.06,
          0.133,
          0.05,
          car === 0 && side === 1 ? 0xfff7cc : 0xff3022,
          glow,
          1,
          16,
          0,
          PI / 2,
        );
      }
    }
    const coach = t.build(train, -7.57 - car * 15.36, 0, 10.03);
    for (const x of [-4.12, -3.24, 0.79, 1.66, 5.66, 6.56]) seats.push([coach, x, -4.655, -0.941]);
  }
  const lights = [8.97, 11.09].map((z) => halo(train, 0.13, -4.97, z, 1.65, 0xffecae, 0.92));
  function move(t) {
    const u = (t + 3.12) % 24;
    train.position.x = u < 8 ? 13 - 40 * (1 - u / 8) ** 2 : u < 13 ? 13 : 13 + 45 * ((u - 13) / 11) ** 2;
    lights.forEach((lamp) => (lamp.visible = Math.abs(train.position.x) < 23));
  }
  return { move, seats };
};
