// Honjo 3-7-11. Recess the glazing behind the projecting balcony slabs.
Tokyo.castalia = ({ site, label, PI }) => {
  const { side, tile, bulbs, finish } = site('Castalia', 230, 35);
  const f = side(236.2, 34.85, PI / 2 + 0.064),
    { box } = f;
  const white = 0xf8f3e4,
    ivory = 0xe3dcc9,
    celadon = 0xbdc6ab;
  label('castalia', 540, 100, '#3e5149', (_, t) => t('CASTALIA', 270, 52, '48px Georgia', '#f1db9d'));
  label('mori', 276, 133, '#e4dfd0', (_, t) => t('森  福', 138, 68, 'bold 100px serif', '#494f50'));
  box(0, 17.61, -16.93, 11.15, 35.2, 29.72, ivory, tile);
  box(0, 36.65, -12.24, 10.98, 3, 20.34, ivory, tile);
  box(0, 39.68, -10.2, 10.86, 3.08, 16.13, ivory, tile);
  box(0, 1.74, -1.1, 11.16, 3.5, 2.18, 0x6e7e74, tile);
  f.shop(1.79, 0.014, 5.7, 'service');
  box(1.74, 2.74, 0.14, 6.9, 0.35, 0.43, 0x414c4a);
  box(1.74, 2.55, 0.22, 4, 0.053, 0.13, 0xffe2ad, bulbs);
  f.sign('castalia', 1.74, 2.74, 0.364, 2.09, 0.33);
  box(-3.93, 1.29, 0.012, 1.96, 2.45, 0.09, 0x373d38);
  for (const u of [-4.9, -2.9, -1.22, 4.96]) {
    box(u, 0.36, 0.51, 1.18, 0.41, 0.96, 0x696c5c, tile);
    f.bush(u, 0.52, u === -1.22 ? 2.24 : 1.36, 0.55, 0.52);
  }
  for (let k = 0; k < 13; k++) {
    const y = 3.39 + k * 2.893,
      c = k < 9 ? celadon : white;
    const v = k === 12 ? -0.35 : 0;
    box(0, y, v - 1.01, 11.15, 0.33, 2.12, c, tile);
    for (const u of [-5.32, -0.45, 5.32])
      box(u, y + 1.42, v - 0.98, u === -0.45 ? 0.88 : 0.52, 2.94, 2.04, u === -0.45 ? white : c, tile);
    for (const u of [-3, 2.43]) {
      f.window(u, y + 1.31, -2.03, 3.32, 2.12, 3, 0xb0ac9c, 0xe5ddc9);
      box(u + 1.21, y + 0.57, -1.45, 0.73, 0.74, 0.5, 0xd1d0bf);
      for (let j = 0; j < 5; j++) box(u + 1.21, y + 0.4 + 0.088 * j, -1.18, 0.59, 0.032, 0.03, 0x69695f);
    }
    if (k > 10) box(1.05, y + 1.42, v - 0.25, 0.47, 2.92, 0.51, white);
    for (let j = 0; j < 5; j++) box(0, y + 0.26 + j * 0.177, v - 0.036, 10.63, 0.042, 0.061, white);
    for (const u of [-4, -1.54, 1.54, 4]) box(u, y + 0.54, v - 0.045, 0.043, 0.98, 0.063, 0xdcded9);
    box(0, y + 0.997, v - 0.045, 10.6, 0.062, 0.098, 0x989b96);
  }
  box(0, 41.17, -1.39, 11.15, 0.61, 2.28, white, tile);
  const pole = 4.55;
  f.beam([pole, 0.13, 3.45], [pole, 11.24, 3.45], 0.147, 0x666865, 9, 0.73);
  Tokyo.obstacle(f.at(pole, 3.45), 0.15);
  for (let k = 0; k < 3; k++) {
    box(pole, 7.18 + 1.09 * k, 3.45, 2.35, 0.097, 0.117, 0x424446);
    box(pole + 0.41, 7.63 + k * 0.94, 3.42, 0.34, 0.48, 0.39, 0x949e99);
    for (let j = -1; j <= 1; j++) {
      const y = 7.36 + k * 1.09 + j * 0.1;
      f.beam([pole + j, y, 3.45], [pole + j, y + 0.22, 3.45], 0.076, 0x373732);
      for (const s of [-1, 1])
        for (let i = 0; i < 6; i++) {
          const p = (i) => [pole + s * i * 4, y + 0.22 - 0.57 * Math.sin((i * PI) / 6), 3.45 + j * 0.21];
          f.beam(p(i), p(i + 1), 0.013, 0x252936, 4);
        }
    }
  }
  const neighbor = f.face(11.35, 9.08);
  neighbor.box(0, 15.18, -0.35, 8.46, 19.6, 0.93, 0xe0dbcf, tile);
  neighbor.sign('mori', 0, 22.35, 0.148, 4.5, 2);
  for (let k = 1; k < 5; k++) neighbor.window(1.8, 2.52 + k * 3.52, 0.16, 2.44, 1.45, 2);
  finish();
};

// Midori 1-18-3. The restaurant is the five-metre annex of the taller block.
Tokyo.basudev = ({ site, label, PI, light, food }) => {
  const { side, tile, bulbs, finish } = site('BasuDev', -382, 898);
  const f = side(-382.96, 897.84, -PI / 2 + 0.075);
  const { box, beam, sign, print } = f;
  const alloy = 0x9c9f9a,
    dark = 0x30373d;
  label('welcome', 240, 272, '#c42c27', (c, t) => {
    t('Namaste Welcome', 120, 24, 'bold 23px Georgia', 'white', 224);
    t('ナマステ ようこそ', 120, 49, '16px sans-serif', '#ffe9c2');
    c.fillStyle = '#f9edca';
    c.beginPath();
    c.ellipse(120, 139, 64, 78, 0, 0, PI * 2);
    c.fill();
    c.strokeStyle = '#b16534';
    c.lineWidth = 2;
    for (const s of [-1, 1]) {
      c.save();
      c.translate(120, 119);
      c.scale(s, 1);
      for (let k = 0; k < 4; k++) {
        c.beginPath();
        c.moveTo(k * 5 + 2, 50);
        c.lineTo(k * 5 + 1, -29 + 7 * k);
        c.quadraticCurveTo(k * 5 + 6, -31 + 7 * k, k * 5 + 7, -7 + 7 * k);
        c.stroke();
      }
      c.beginPath();
      c.moveTo(0, 50);
      c.lineTo(25, 75);
      c.lineTo(42, 45);
      c.lineTo(22, 25);
      c.lineTo(20, -4);
      c.stroke();
      c.restore();
    }
    t('営業時間 11:00 – 23:00', 120, 245, 'bold 18px sans-serif', '#fff');
  });
  label('open', 240, 95, '#ffd96e', (_, t) => t('O·P·E·N', 120, 49, 'bold 46px Georgia', '#241717'));
  label('take', 180, 486, '#b9210d', (_, t) => {
    t('TAKE OUT', 90, 36, 'bold 31px Arial', '#ffed81');
    t('BASUDEV', 90, 460, 'bold 30px Arial', 'white');
  });
  label('will', 175, 496, '#112567', (_, t) => t('WILLCOM', 87, 289, 'italic bold 25px Arial', 'white'));
  const tower = f.face(-3.74, -10.68);
  tower.box(0, 18, -10.17, 13.88, 36, 20.38, 0xc6c7c4, tile);
  for (let i = 0; i < 11; i++) {
    const y = 4.05 + i * 2.85;
    tower.window(-4.97, y, 0, 2.41, 1.62);
    tower.box(3.95, y, 0.1, 3.76, 2.75, 0.34, 0xbdbec1, tile);
    tower.face(6.94, -10.2, PI / 2).window(0, y, 0.013, 14.9, 1.66, 8);
  }
  box(0, 1.93, -5.81, 6.23, 3.84, 9.4, dark);
  box(0, 4.455, -5.23, 6.29, 1.43, 10.57, 0xa2a4a1, tile);
  const fascia = Tokyo.basudevSign(f, food, bulbs, light);
  f.shop(0.11, -0.06, 5.95, 'dining', 'カレー');
  const g = f.face(3.12, -5.35, PI / 2);
  g.box(0, 2, -0.18, 10.68, 3.48, 0.34, 0x565749);
  g.window(0, 1.97, 0.025, 10.59, 3.05, 7, 0x384a4a);
  g.box(0, 1, 0.109, 10.62, 1.34, 0.033, 0x718180);
  g.box(0, 2.58, 0.109, 10.62, 1.08, 0.033, 0x708081);
  for (let k = 0; k <= 7; k++) g.box(-5.3 + k * 1.515, 1.96, 0.14, 0.063, 3.14, 0.07, alloy);
  box(0, 0.206, -0.11, 6.55, 0.16, 2, 0xb2aaa0);
  box(0, 0.304, 0.35, 1.41, 0.052, 0.99, 0xd3ccc4);
  box(0, 0.344, 0.45, 1.02, 0.025, 0.59, 0x282634);
  for (const s of [-1, 1]) box(s * 1.91, 0.296, 0.445, 2.27, 0.057, 0.86, 0x50632e);
  for (const u of [-3.12, -2.73, -0.56, 0.69, 3.1]) {
    box(u, 1.86, 0.023, 0.075, 3.27, 0.154, alloy);
    box(u, 2.91, 0.12, 0.06, 0.84, 0.051, 0xced0cc);
  }
  box(0.14, 2.91, -0.054, 5.98, 0.99, 0.105, 0x374443);
  f.window(0.18, 2.99, 0.04, 5.72, 0.85, 4, 0x637278, alloy, true);
  box(0, 2.503, 0.093, 6.22, 0.24, 0.2, alloy);
  box(0, 2.62, 0.182, 6.21, 0.035, 0.04, 0xf8f4e7);
  box(0, 0.414, 0.047, 6.16, 0.18, 0.133, alloy);
  for (const [u, w] of [
    [-1.65, 2.08],
    [0.066, 1.19],
    [1.88, 2.27],
  ]) {
    f.pane(u, 0.834, 0.063, w, 0.818, 0x829594, true);
    box(u, 1.25, 0.077, w, 0.028, 0.037, alloy);
  }
  box(-3, 1.84, 0.068, 0.397, 3.22, 0.193, 0x11205e);
  sign('will', -3, 1.88, 0.168, 0.39, 2.14);
  box(-0.62, 1.29, 0.112, 0.046, 0.54, 0.078, 0xced3d4);
  sign('open', 0.17, 2.11, 0.112, 0.366, 0.154);
  sign('welcome', 0.17, 1.644, 0.114, 0.585, 0.676);
  print(false, 1.9, 1.77, 0.129, 2.24, 1.23);
  print(false, -1.92, 1.59, 0.112, 0.63, 0.47);
  print(true, -1.37, 1.54, 0.112, 0.363, 0.24);
  for (let i = 0; i < 6; i++)
    box(
      -0.94 + (i % 3) * 0.108,
      1.49 + Math.floor(i / 3) * 0.117,
      0.123,
      0.093,
      0.091,
      0.015,
      i % 2 ? 0xe4dfc2 : 0x83afc4,
    );
  // Freestanding A-board, illuminated takeout sign and terracotta planters.
  for (const d of [-1, 1])
    for (const s of [-1, 1])
      beam([1.34 + s * 0.29, 0.31, 0.52 + d * 0.26], [1.34 + s * 0.27, 1.43, 0.52], 0.022, 0x66371b);
  box(1.34, 1.017, 0.662, 0.671, 0.86, 0.065, 0x613e2d);
  print(false, 1.34, 1.04, 0.702, 0.624, 0.741);
  box(2.31, 0.884, 0.589, 0.378, 1.19, 0.422, 0xbdb9a7);
  sign('take', 2.31, 0.884, 0.807, 0.333, 1.13);
  print(false, 2.31, 0.884, 0.819, 0.318, 0.72);
  for (const u of [1.34, 2.31]) Tokyo.obstacle(f.at(u, 0.62), 0.32);
  for (const u of [1.91, 2.83, 3.21]) {
    beam([u, 0.29, 0.513], [u, 0.62, 0.513], 0.141, 0x95513a, 9, 1.38);
    f.bush(u, 0.513, u > 2.5 ? 1.33 : 0.41, 0.228, 0.613);
  }
  f.rail(-6, 4.66, 4);
  f.rail(2, 4.66, 2);
  for (const u of [-3.45, 3.33]) f.bush(u, 3.52, 2.35, 0.515);
  finish(fascia, [fascia]);
};
