// Dōai Kinen Byōin. +Z faces the Sword Museum and -X the Sumida.
Tokyo.doai = ({ site, label, light }) => {
  const { PI, doaiSite: plan } = Tokyo;
  const { origin, center, yaw, range } = plan;
  const { side, finish, bulbs, rng } = site(
    'Doai Memorial Hospital',
    center.x,
    center.z,
    range,
    light.snowpack.details(51),
  );
  const f = side(origin.x, origin.z, yaw);
  const { box, beam } = f;
  const pearl = 0xe4e3da,
    white = 0xf5f4ea,
    stone = 0xbab8ae,
    aluminium = 0xb0b8bb,
    slate = 0x525c64,
    steel = 0x748087,
    dark = 0x38434a,
    green = 0x137657,
    blue = 0x7495a3;
  label('hospital', 920, 124, '#384447', (_, text) =>
    text('同 愛 記 念 病 院', 460, 63, 'bold 95px serif', '#fff9db', 880),
  );
  label('doors', 580, 100, '#f3f3eb', (c, text) => {
    c.fillStyle = '#218261';
    c.fillRect(0, 0, 101, 100);
    c.fillStyle = '#fff';
    c.fillRect(40, 13, 21, 74);
    c.fillRect(14, 39, 74, 21);
    text('同愛記念病院', 340, 34, 'bold 49px sans-serif', '#173c3a', 449);
    text('THE FRATERNITY MEMORIAL HOSPITAL', 340, 77, 'bold 21px Arial', '#304949', 440);
  });
  label('parking', 350, 176, '#0b7959', (c, text) => {
    text('同愛記念病院', 175, 36, 'bold 42px sans-serif', '#fff', 320);
    c.fillStyle = '#1b302b';
    c.fillRect(0, 77, 350, 99);
    text('P  専用駐車場', 128, 127, 'bold 34px sans-serif', '#fff', 218);
    text('→', 291, 124, 'bold 86px sans-serif', '#ffd544');
  });
  label('exit', 324, 96, '#872f36', (_, t) => t('出口  EXIT', 162, 50, 'bold 52px sans-serif', '#fff', 284));
  label('emergency', 500, 96, '#ab3947', (_, t) =>
    t('救急外来   Emergency', 250, 50, 'bold 42px sans-serif', '#fff', 465),
  );
  function block(u, v, w, d, h, col = pearl) {
    box(u, h / 2, v, w, h, d, col);
    box(u, h - 0.26, v, w + 0.09, 0.18, d + 0.09, stone);
    box(u, h - 0.012, v, w - 0.55, 0.04, d - 0.55, 0x939ea4);
    for (const sign of [-1, 1]) {
      box(u, h + 0.12, v + (sign * (d - 0.16)) / 2, w, 0.37, 0.16, white);
      box(u + (sign * (w - 0.16)) / 2, h + 0.12, v, 0.16, 0.37, d, white);
    }
  }
  // Deep sun screens project beyond the narrow white ward tower.
  block(70.2, -42.45, 23.72, 67.9, 47.3);
  block(60.22, -43.94, 18.2, 16.6, 49.9, white);
  block(57.12, -31.5, 2.45, 5.14, 20.7);
  block(57.5, -22.2, 1.48, 7, 8.7);
  const tower = f.face(70.2, -8.5),
    west = f.face(58.34, -42.45, -PI / 2),
    east = f.face(82.06, -42.45, PI / 2);
  const north = f.face(70.2, -76.4, PI);
  const core = f.face(51.12, -43.94, -PI / 2);
  for (let i = 0; i < 11; i++) {
    const y = 4.64 + 3.84 * i;
    for (const l of [tower, north]) {
      l.box(0, y + 2.46, 0.67, 25, 0.22, 2.18, white);
      l.window(0, y + 1.43, 0.06, 10.46, 1.89, 9, blue, aluminium);
      for (const a of [-11.86, -5.36, 0, 5.36, 11.86]) l.box(a, y + 0.62, 1.37, 0.22, 3.84, 0.58, white);
      l.box(0, y + 1.92, 0.135, 10.62, 0.073, 0.085, white);
    }
    for (const l of [east, west]) {
      l.box(0, y + 2.45, 0.59, 68, 0.22, 1.54, white);
      for (let j = 0; j < 14; j++) {
        const u = (j - 6.5) * 4.85;
        if (l === west && Math.abs(u + 1.48) < 8.4) continue;
        l.window(u, y + 1.34, 0.069, 3.05, 1.97, 3, blue, aluminium);
      }
    }
    for (const u of [-6, 5.9]) core.window(u, y + 1.32, 0.06, 1.65, 1.84, 2, slate, stone);
  }
  for (let j = 0; j <= 14; j++) {
    const u = (j - 7) * 4.85;
    for (const l of [east, west])
      if (l !== west || Math.abs(u + 1.48) > 8.4) l.box(u, 25.48, 1.14, 0.26, 43.7, 0.51, white);
  }
  for (const u of [58.3, 82.1]) {
    for (let j = 0; j < 7; j++) box(u, 47.55 + j * 0.33, -42.45, 0.135, 0.091, 68.6, steel);
    for (let j = 0; j < 17; j++) box(u, 48.47, -74.45 + j * 4, 0.16, 2.37, 0.17, slate);
    box(u, 49.84, -42.45, 1.82, 0.16, 68.52, white);
  }
  for (const l of [tower, north]) {
    l.box(0, 49.9, -0.56, 25.35, 0.19, 4.91, white);
    for (let i = 0; i < 8; i++) l.box(0, 47.4 + i * 0.31, 0.58, 24.35, 0.095, 0.184, slate);
    for (let i = -3; i <= 3; i++) l.box(i * 3.98, 48.52, 0.63, 0.14, 2.74, 0.16, dark);
    l.sign('hospital', 0, 48.59, 0.745, 13.27, 1.82);
    l.window(0, 2, 0.065, 16, 3.7, 12, 0x567174, slate, 'clear');
  }
  // Low outpatient wing and a separate emergency block along the river.
  block(28.35, -26.6, 55, 30.8, 22.5, 0xd8d7cd);
  block(0.34, -26.6, 1.06, 19.2, 22.5, stone);
  block(28.58, -61.6, 54.38, 18.8, 27.9, 0xd6d7d4);
  block(0.68, -61.88, 1.42, 7.86, 27.12);
  block(44.85, -47.08, 3.34, 10.23, 16.78, stone);
  block(48.06, -47.12, 3, 10.24, 5.2);
  const front = f.face(0, -11.2),
    river = f.face(-0.19, -26.6, -PI / 2);
  for (let level = 0; level < 5; level++) {
    const y = 2.63 + 4.17 * level;
    for (const u of [5.72, 14.92, 24.12, 51.24]) {
      if (level === 4 && u < 6) continue;
      front.window(u, y, 0.064, 8.02, 1.83, 8, 0x99b0b5, steel, true);
      front.box(u, y + 1, 0.14, 8.19, 0.094, 0.19, stone);
      front.box(u - 2.89, y + 0.38, 0.147, 0.14, 0.133, 0.035, 0xb4483b);
    }
    if (level > 0) {
      front.window(38.96, y, 0.087, 0.86, 1.69, 1, slate, stone);
      for (let j = 0; j < 9; j++) front.box(30.12, y - 0.78 + j * 0.181, 0.12, 1.36, 0.11, 0.13, steel);
    }
    for (const u of [-6.57, 0, 6.57]) river.window(u, y, 0.08, 5.63, 1.79, 5, 0x859ca7, stone, true);
    for (const u of [-13.33, 13.33]) river.window(u, y, -0.941, 4.58, 1.8, 4, blue, stone);
  }
  river.box(0, 17.35, 0.49, 19.64, 0.26, 1.29, pearl);
  front.box(45.38, 12.7, 0.32, 4.23, 16.2, 0.85, stone);
  for (const u of [31.72, 42.21, 42.63]) {
    const aboveDoor = u > 40;
    front.beam([u, aboveDoor ? 4.6 : 0.17, 0.29], [u, 23.04, 0.29], 0.11, aluminium, 8);
    for (let j = aboveDoor ? 2 : 0; j < 9; j++) front.box(u, 1.9 + j * 2.52, 0.22, 0.29, 0.072, 0.37, slate);
  }
  for (const dir of [-1, 1]) {
    const l = f.face(28.58, -61.6 + 9.4 * dir, dir > 0 ? 0 : PI);
    for (let i = 0; i < 7; i++)
      for (let j = -4; j <= 4; j++)
        l.window(j * 5.69, 2.58 + 3.77 * i, 0.066, 4.28, 1.37, 4, blue, aluminium);
  }
  const er = f.face(-0.03, -61.88, -PI / 2);
  er.box(0, 3.88, 1.18, 7.96, 0.25, 2.61, steel);
  er.sign('emergency', 0, 4.71, 0.11, 6.33, 1.19);
  er.window(0, 1.79, 0.063, 6.86, 3.28, 6, slate, steel, 'clear');
  for (let i = 1; i < 6; i++) er.window(0, 2.3 + 3.92 * i, 0.071, 4.89, 1.38, 4, blue, steel);
  // Drop-off canopy and automatic glass doors.
  block(53.38, -5.8, 5.26, 10.31, 8.63);
  block(13.15, -7.42, 5.5, 2.93, 3.36, steel);
  for (let j = 0; j < 15; j++) box(13.15, 0.49 + j * 0.166, -5.9, 4.91, 0.085, 0.13, slate);
  for (const y of [3.61, 3.93]) {
    beam([4, y, -9.63], [30, y, -9.63], 0.112, aluminium);
    beam([30, y, -9.63], [30, y, -11.2], 0.112, aluminium);
  }
  for (let j = 0; j < 6; j++) box(5 + 4.58 * j, 3.44, -10.4, 0.121, 0.15, 1.78, steel);
  const lobby = f.face(53.38, -0.645);
  lobby.window(0, 2.05, 0.098, 4.7, 3.5, 5, 0x405c61, slate, 'clear');
  lobby.window(0, 6.43, 0.098, 3.6, 1.64, 4, blue, aluminium, true);
  box(43, 4.41, -6.71, 14.4, 0.38, 8.98, white);
  box(43, 4.28, -2.2, 14.44, 0.16, 0.09, slate);
  for (const u of plan.piers) box(u, 2.14, -2.86, 0.42, 4.28, 0.5, aluminium);
  for (let i = 0; i < 5; i++)
    for (const v of [-4.06, -8.81])
      bulbs.rod(f.v3(38 + i * 2.5, 4.14, v), f.v3(38 + i * 2.5, 4.23, v), 0.15, 0xffecc7, 10);
  front.window(43, 1.93, 0.095, 12.9, 3.58, 10, 0x405c61, slate, 'clear');
  front.box(43, 1.23, 0.16, 12.91, 0.15, 0.05, green);
  for (const u of [36.6, 39.15, 41.72, 44.28, 46.85, 49.4])
    front.box(u, 1.92, 0.19, 0.095, 3.61, 0.13, aluminium);
  for (const u of [38, 48]) {
    front.box(u, 1.86, 0.23, 0.81, 1.09, 0.075, white);
    front.box(u, 2.25, 0.28, 0.78, 0.24, 0.045, green);
    for (let i = 0; i < 5; i++) front.box(u, 2.01 - i * 0.117, 0.28, 0.56, 0.038, 0.035, steel);
  }
  front.box(43, 3.5, 0.18, 8.1, 0.25, 0.12, steel);
  for (const u of [41.25, 44.75]) {
    front.box(u, 1.69, 0.21, 0.058, 3.18, 0.084, white);
    front.box(u, 1.8, 0.255, 0.46, 0.33, 0.042, green);
  }
  box(43, 4.89, -2.73, 5.63, 1.03, 0.16, white);
  f.sign('doors', 43, 4.89, -2.639, 5.54, 0.97);
  // The two-storey convenience store stands back from the sidewalk.
  block(75.45, 4.55, 13.1, 20.1, 10.8);
  block(75.85, -2.22, 8.16, 6.16, 15.75);
  const kiosk = f.face(75.45, 14.6);
  kiosk.window(0, 6.87, 0.09, 10.94, 3.45, 8, blue, white);
  kiosk.shop(0, 0.06, 11.25, 'grocery');
  for (let i = -4; i <= 4; i++) kiosk.box(i * 1.4, 1.47, 0.19, 0.075, 2.76, 0.074, dark);
  kiosk.box(0, 3.32, 0.68, 13.44, 0.91, 1.47, white);
  for (const [i, color] of [0xe78b32, 0x03895a, 0xd5392e].entries())
    kiosk.box(0, 3.6 - 0.26 * i, 1.433, 13.4, 0.18, 0.06, color);
  const end = kiosk.face(-6.55, -9.95, -PI / 2);
  end.window(0, 3.64, 0.065, 5.73, 6.89, 5, blue, aluminium);
  end.box(0, 7.69, 1.53, 6.18, 0.29, 3.28, 0x8eb1b8);
  // Screened plant, light wells, fans and paired service pipes.
  block(32.85, -14.6, 12.3, 6.8, 26.33);
  block(41.4, -13.1, 4.8, 3.8, 31.8);
  block(6.15, -26.6, 9.5, 7, 26);
  for (let j = 0; j < 9; j++) {
    front.box(34.48, 24.49 + j * 0.106, 0.056, 4.22, 0.065, 0.13, steel);
    front.box(41.44, 29.42 + j * 0.106, 0.056, 2.46, 0.065, 0.13, steel);
  }

  beam([28, 22.5, -28], [28, 26.33, -28], 2.38, stone, 24);
  beam([28, 26.33, -28], [28, 26.58, -28], 2.46, white, 24, 0.42);
  for (const z of [-20, -65]) {
    box(68, 47.94, z, 8, 1.12, 9.11, pearl);
    box(68, 48.53, z, 7.46, 0.12, 8.51, 0x538fa8);
    box(68, 48.61, z, 0.091, 0.063, 8.51, aluminium);
  }
  function plant(u, v, y, count, step) {
    for (let i = 0; i < count; i++) {
      const x = u + i * step;
      box(x, y + 0.62, v, 2.08, 1.24, 3.71, 0xd8dad9);
      for (const dz of [-0.84, 0.84]) {
        beam([x, y + 1.24, v + dz], [x, y + 1.31, v + dz], 0.737, slate, 10);
        box(x, y + 1.34, v + dz, 1.52, 0.056, 0.093, aluminium);
      }
    }
  }
  for (const v of [-69, -56, -30, -13]) plant(73.6, v, 47.3, 3, 2.38);
  for (const v of [-18, -62, -72]) plant(59.98, v, 47.3, 2, 2.28);
  for (const v of [-58, -65]) plant(6, v, 27.9, 11, 4.32);
  plant(4, -15.4, 22.5, 8, 2.61);
  plant(31.4, -22.9, 22.5, 5, 2.42);
  plant(42, -36.8, 22.5, 4, 2.58);
  for (const [u, v, y, d] of [
    [78.9, -42.52, 47.3, 62],
    [30, -61.51, 27.9, 49],
    [26, -27, 22.5, 44],
  ]) {
    for (let j = 0; j < 3; j++) {
      const r = j * 0.57;
      const along = y > 40;
      beam(
        [u - (along ? r : d / 2), y + 0.42, v - (along ? d / 2 : r)],
        [u + (along ? -r : d / 2), y + 0.42, v + (along ? d / 2 : -r)],
        0.17,
        aluminium,
        8,
      );
    }
  }
  for (const u of [4.21, 52.99]) box(u, 29.08, -61.61, 0.42, 2.62, 12.19, stone);
  for (const v of [-55.71, -67.49]) box(28.6, 29.08, v, 49.2, 2.62, 0.42, stone);
  for (let j = 0; j < 3; j++) box(27.9, 28.91, -61.93 + 0.42 * j, 45.8, 0.34, 0.33, steel);
  // Parallel parking rows leave a turning aisle and a clear pedestrian crossing.
  box(33.45, 0.131, 3.65, 69.36, 0.032, 27, 0x555b5c);
  box(30, 0.134, 20.07, 9, 0.033, 6.3, 0x555b5c);
  for (const [u, v, n] of [
    [4.65, 11.3, 7],
    [4.65, -1.6, 7],
    [51.74, 9.49, 5],
  ]) {
    for (let j = 0; j <= n; j++) box(u + 2.7 * j, 0.155, v, 0.094, 0.012, 5.16, white);
    const edge = v < 0 ? -1 : 1;
    box(u + 1.35 * n, 0.155, v + 2.58 * edge, n * 2.7, 0.012, 0.09, white);
    for (let i = 0; i < n; i++)
      for (const k of [-1, 1])
        box(u + 2.7 * i + 1.35 + k * 0.68, 0.226, v + 1.74 * edge, 0.64, 0.15, 0.26, stone);
  }
  box(42.5, 0.145, 14.87, 4, 0.048, 11.2, 0xaaa69c);
  box(42.5, 0.148, -5.69, 5, 0.048, 10.98, stone);
  for (let j = 0; j < 14; j++) {
    box(42.5, 0.17, 9.64 + j * 0.8, 4, 0.004, 0.018, steel);
    box(42.5, 0.173, -0.56 - j * 0.8, 5, 0.004, 0.018, steel);
  }
  for (let i = 0; i < 4; i++) box(41.3 + i * 0.8, 0.17, 14.87, 0.018, 0.004, 11.2, steel);
  for (let j = 0; j < 12; j++) box(42.5, 0.159, -0.02 + j * 0.822, 3.74, 0.014, 0.42, white);
  for (const x of [42.42, 42.53, 42.64]) {
    box(x, 0.177, 15.09, 0.086, 0.012, 11.54, 0xe8c254);
    box(x, 0.18, -5.56, 0.086, 0.012, 11.1, 0xe8c254);
  }
  box(30, 0.24, 14.56, 0.72, 0.21, 5, stone);
  box(30, 1.03, 14.55, 0.48, 1.51, 0.63, 0xe6a638);
  box(30, 1.47, 14.56, 0.51, 0.32, 0.68, dark);
  for (let i = 0; i < 5; i++) {
    const v = 10.3 + 1.7 * i;
    beam([30, 0.15, v], [30, 0.99, v], 0.091, 0xe86633, 8);
    beam([30, 0.71, v], [30, 0.83, v], 0.094, white, 8);
  }
  for (const u of [27.72, 32.28]) {
    const dir = u < 30 ? -1 : 1;
    box(u, 0.161, 17.25, 0.16, 0.015, 1.86, white);
    for (const k of [-1, 1])
      beam([u, 0.16, 17.25 + dir * 0.93], [u + 0.48 * k, 0.16, 17.25 + dir * 0.29], 0.07, white, 4);
  }
  // South fence with an opening for each approach. The west wall continues
  // past the corner toward the river, with a metal service gate inset.
  for (const [a, b] of plan.fence) {
    const span = b - a,
      mid = (a + b) / 2;
    box(mid, 0.326, 17, span, 0.47, 0.27, stone);
    const n = Math.ceil(span / 2.4);
    for (let j = 0; j <= n; j++) box(a + (j * span) / n, 0.94, 17, 0.095, 1.28, 0.092, dark);
    for (const y of [0.59, 1.41]) box(mid, y, 17, span, 0.073, 0.083, dark);
    for (let j = 0; j < n * 12; j++)
      box(a + ((j + 0.5) * span) / (12 * n), 0.998, 17, 0.032, 0.99, 0.036, slate);
  }
  box(59.95, 0.844, 16.96, 17.9, 1.44, 0.34, white);
  box(59.95, 1.61, 16.96, 17.92, 0.096, 0.37, stone);
  const flank = f.face(plan.wallX, 0, -PI / 2);
  for (const [start, end] of [
    [-71, -4.2],
    [1.2, 17],
  ]) {
    const n = Math.ceil((end - start) / 2.9);
    const w = (end - start) / n;
    for (let i = 0; i < n; i++) {
      const u = start + w * (i + 0.5);
      flank.box(u, 0.932, 0, w - 0.012, 1.72, 0.32, i % 2 ? 0xc2b8a4 : 0xc6bca7);
      flank.box(u, 1.97, 0, w - 0.015, 0.38, 0.238, 0xebeee7);
    }
    flank.box((start + end) / 2, 2.16, 0, end - start, 0.055, 0.31, aluminium);
  }
  for (const u of [-4.2, 1.2]) {
    flank.box(u, 1.06, 0, 0.44, 1.94, 0.56, pearl);
    flank.box(u, 2.01, 0, 0.45, 0.17, 0.58, 0xcd4338);
  }
  flank.box(-1.5, 0.97, 0, 5.38, 1.7, 0.077, steel);
  for (let i = 0; i < 38; i++) flank.box(-4.05 + i * 0.138, 1.01, 0.042, 0.076, 1.64, 0.116, aluminium);
  for (const u of [-5.9, -7.7, -9.5]) {
    flank.box(u, 1.17, 0.201, 1.65, 0.94, 0.087, steel);
    flank.box(u, 1.17, 0.258, 1.55, 0.85, 0.042, pearl);
    flank.box(u, 1.44, 0.289, 1.44, 0.12, 0.039, green);
    for (let j = 0; j < 4; j++) flank.box(u, 1.24 - j * 0.118, 0.289, 1.31, 0.035, 0.035, slate);
  }
  // Guardrails at the kerb follow the slight skew of the road.
  const curb = f.face(0, 24.8, Math.atan(0.04));
  curb.rail(1, 0, 22, dark);
  curb.rail(46, 0, 32, dark);
  for (const u of [-47, -21, 4]) flank.rail(u, 1.69, 12, white);
  for (const [u, v, w, d] of plan.beds) {
    box(u, 0.353, v, w, 0.476, d, 0xb5ada3);
    box(u, 0.593, v, w - 0.29, 0.076, d - 0.29, 0x566437);
    const count = Math.ceil(Math.max(w, d) / 1.65);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count - 0.5;
      f.bush(
        u + (w > d ? t * (w - 1) : 0),
        v + (w > d ? 0 : t * (d - 1)),
        0.53 + rng() * 0.58,
        0.67 + rng() * 0.39,
        0.62,
      );
    }
  }
  for (const [u, v, size] of [
    [3, 15.6, 1.42],
    [12, 15.62, 1.08],
    [37.42, 14.65, 1.52],
    [47.36, 15.4, 1.23],
    [56.58, 14.64, 1.65],
    [63.85, 14.16, 1.42],
    [1.29, 3.91, 1.14],
    [1.08, -8.03, 1.31],
  ])
    f.tree(u, v, size);
  for (const [u, id] of [
    [24.3, 'parking'],
    [35.67, 'exit'],
  ]) {
    box(u, 1.51, 17, 0.114, 2.93, 0.11, slate);
    box(u, 3.11, 17, 2.31, 1.21, 0.18, dark);
    f.sign(id, u, 3.11, 17.104, 2.25, id === 'exit' ? 0.66 : 1.15);
  }
  finish();
};
