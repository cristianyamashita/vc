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
