// Tokyo Stroll pickup geometry from this workspace, with a cutaway cabin for HC.
import * as T from 'three';
const { PI } = Math,
  paint = 2,
  glow = 1,
  chrome = 3,
  black = 0x11151a,
  trim = 0x292e33;
export function truckWheel(Batch) {
  const wheel = new Batch();
  const disc = (r, z, width, color, n = 32) => wheel.cylinder(0, 0, z, r, width, color, 0, 1, n, PI / 2);
  disc(0.412, 0, 0.272, 0x18191c);
  disc(0.339, 0.127, 0.03, black);
  disc(0.302, 0.143, 0.023, 0x282c32, 14);
  disc(0.245, 0.151, 0.02, black, 14);
  for (let i = 0; i < 42; i++) {
    const a = (i * PI) / 21;
    const block = (r, z, w, h, d, color) =>
      wheel.box(r * Math.cos(a), r * Math.sin(a), z, w, h, d, color, 0, '', null, 0, 0, a);
    block(0.411, 0, 0.042, 0.051, 0.265, 0x222428);
    if (i % 6 !== 0) continue;
    // Folded seven-point wheel cover, with two planes on each blade.
    for (const s of [-1, 1]) {
      wheel.surface(
        1,
        3,
        (u, v, _, j) => {
          const r = [0.067, 0.227, 0.311, 0.366][j];
          const t = a + u * s * [0.438, 0.263, 0.172, 0.092][j];
          return [r * Math.cos(t), r * Math.sin(t), 0.19 - 0.027 * u - 0.009 * v];
        },
        s > 0 ? 0x42474c : 0x22262d,
        paint,
        '',
        s > 0,
      );
    }
    block(0.286, 0.187, 0.061, 0.016, 0.008, 0x11141a);
  }
  disc(0.105, 0.173, 0.022, trim, 7);
  disc(0.066, 0.192, 0.013, black, 7);
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3;
    wheel.cylinder(0.046 * Math.cos(a), 0.046 * Math.sin(a), 0.201, 0.008, 0.011, 0x9198a3, chrome, 1, 6, PI / 2);
  }
  return wheel.build(new T.Group());
}
function fenders(b, side, edge, s, nose, axle, color) {
  // Polygonal cutouts leave room for the tyres to turn and climb a kerb.
  const lower = [[-nose, 0.42]];
  for (const x of [-axle, axle]) {
    const arch = [
      [-0.55, 0.34],
      [-0.51, 0.68],
      [-0.296, 0.93],
      [0.296, 0.93],
      [0.51, 0.68],
      [0.55, 0.34],
    ];
    const inner = arch.map(([u, y]) => [x + u, y, s * 1.067]);
    const outer = arch.map(([u, y]) => [x + u * 1.175, y + (y - 0.34) * 0.161, s * 0.997]);
    for (let j = 1; j < arch.length; j++) {
      const behind = ([u, y]) => [u, y, s * 0.688];
      side(inner[j - 1], inner[j], outer[j], outer[j - 1], trim);
      side(inner[j], inner[j - 1], behind(inner[j - 1]), behind(inner[j]), black);
    }
    lower.push(...inner);
  }
  lower.push([nose, 0.42]);
  for (let j = 1; j < lower.length; j++) {
    const [x, y] = lower[j - 1],
      [u, h] = lower[j];
    side([x, y, s * 0.975], [u, h, s * 0.975], edge(u), edge(x), color, paint);
  }
  b.box(0, 0.36, s * 0.948, 2 * axle - 1.23, 0.145, 0.139, trim);
}

function pickupDriver(driver) {
  driver.ball(0, 1.268, 0.41, 0.15, 0.224, 0.201, 0x344055);
  driver.ball(0, 1.53, 0.41, 0.111, 0.141, 0.111, 0xaf7955);
  driver.ball(0, 1.61, 0.41, 0.119, 0.089, 0.119, 0x292326);
}

export function pickup(b, driver, brake, plate, interior) {
  const steel = 0xa8aeb4;
  const led = 0xe4faff;
  const nose = 2.76,
    axle = 1.72;
  const quad = (a, p, q, r, color, mode = 0, key = '', reverse = false) =>
    b.surface(1, 1, (u, v) => (v ? (u ? q : r) : u ? p : a), color, mode, key, reverse);
  const span = ([x, y, w], [u, h, d], color, mode = 0, key = '') =>
    quad([x, y, -w], [x, y, w], [u, h, d], [u, h, -d], color, mode, key);
  const belt = (x) => 1.135 - x * 0.035;
  const ridge = [0.1, 1.845, 0.752],
    windshield = [1.83, 1.32, 0.914];
  const bed = [-1.22, 1.561, 0.863],
    tail = [-nose, belt(-nose), 0.99];
  span(tail, bed, trim);
  for (let i = 1; i < 23; i++) {
    const f = i / 23,
      x = tail[0] + 1.54 * f,
      h = tail[1] + (bed[1] - tail[1]) * f;
    b.box(x, h, 0, 0.016, 0.011, 1.86 - 0.25 * f, black);
  }
  span(bed, ridge, 0x202932, paint);
  if (!interior) span(ridge, windshield, black, 0, 'tint');
  span(windshield, [nose, belt(nose), 0.99], steel, paint);
  b.box(0, 0.62, 0, 5.5, 0.55, 1.4, black);
  if (!interior) b.box(0, 0.872, 0, 2.2, 0.6, 1.79, trim);
  b.box(1.29, 1.166, 0, 0.82, 0.12, 1.81, black);
  b.box(1.789, 1.103, 0, 0.081, 0.417, 1.827, trim);
  b.bar([1.826, 1.325, -0.914], [1.826, 1.325, 0.914], 0.022, black);
  // Single long blade along the right edge of the windscreen.
  b.bar([1.811, 1.346, 0.855], [0.307, 1.797, 0.724], 0.019, black);
  b.bar([1.791, 1.334, 0.817], [1.083, 1.564, 0.765], 0.018, trim);
  b.box(-1.18, 1.35, 0, 0.09, 0.4, 1.73, black);
  for (const s of [-1, 1]) {
    const edge = (x) => [x, belt(x), s * 0.99];
    const corner = ([x, y, w]) => [x, y, w * s];
    const side = (a, p, q, r, color, mode, key) => quad(a, p, q, r, color, mode, key, s < 0);
    fenders(b, side, edge, s, nose, axle, steel);
    const top = corner(ridge),
      front = corner(windshield),
      rear = corner(bed);
    side(edge(-nose), edge(bed[0]), rear, corner(tail), steel, paint);
    if (!interior) side(edge(bed[0]), edge(ridge[0]), top, rear, black, 0, 'tint');
    if (!interior) side(edge(ridge[0]), edge(windshield[0]), front, top, black, 0, 'tint');
    side(edge(windshield[0]), edge(nose), edge(nose), front, steel, paint);
    b.tube([corner(tail), rear, top, front, edge(nose)], 0.033, steel, paint);
    b.tube([edge(-1.22), edge(1.83)], 0.024, black);
    b.bar(edge(-0.212), [-0.212, 1.772, s * 0.784], 0.051, black);
    b.bar(rear, edge(-1.22), 0.051, black);
    b.bar(front, edge(1.83), 0.024, black);
    b.bar([0.114, 1.844, s * 0.763], [1.825, 1.319, s * 0.925], 0.018, black);
    b.bar([-1.217, 1.543, 0.878 * s], [0.09, 1.826, 0.758 * s], 0.024, black);
    b.bar([-2.747, 1.236, s * 0.998], [-1.226, 1.565, s * 0.878], 0.016, trim);
    b.bar([-1.155, 0.448, 0.998 * s], [1.165, 0.448, 0.998 * s], 0.017, black);
    // Side camera, sail applique and the marker lamps in the overfenders.
    b.box(1.139, 1.014, s * 0.994, 0.16, 0.044, 0.029, trim);
    b.ball(1.075, 1.011, s * 1.011, 0.013, 0.014, 0.011, 0x3c5875, chrome);
    for (const k of [-1, 1]) {
      const x = k * 2.183;
      b.box(
        x,
        0.74,
        s * 1.048,
        0.104,
        0.022,
        0.022,
        k > 0 ? 0xff8c22 : 0xd41823,
        glow,
        '',
        null,
        0,
        0,
        -k * 0.762,
      );
    }
    for (const x of [-1.17, -0.212, 1.18]) {
      const y = Math.abs(x) < 1 ? 0.43 : 0.825;
      b.bar([x, y, s * 0.989], edge(x), 0.009, trim);
      if (y > 0.5) b.bar([x, y, s * 0.989], [x * 0.912, 0.43, s * 0.98], 0.009, trim);
    }
    b.bar([1.085, 1.12, s * 0.969], [1.04, 1.215, s * 1.074], 0.031, black);
    b.box(1.03, 1.226, s * 1.098, 0.153, 0.089, 0.226, trim);
    b.box(0.949, 1.23, s * 1.098, 0.013, 0.064, 0.189, 0xaac5d4, chrome);
    // Front and rear fascias, armoured lower bumpers and city plates.
    const h = belt(s * nose);
    b.box(2.736 * s, (h + 0.52) / 2, 0, 0.05, h - 0.52, 1.974, steel, paint);
    b.box(2.627 * s, 0.487, 0, 0.322, 0.272, 1.98, trim);
    b.box(2.791 * s, 0.45, 0, 0.016, 0.147, 1.23, black);
    b.box(2.765 * s, 0.365, 0, 0.1, 0.05, 1.34, 0x737980, chrome);
    b.face(2.806 * s, 0.48, 0, 0.339, 0.157, plate, 0xffffff, glow, 0, (s * PI) / 2);
    b.box(2.768 * s, h - 0.065, 0, 0.028, 0.088, 1.973, black);
    b.box(2.786 * s, s > 0 ? 0.977 : 1.152, 0, 0.012, 0.037, 1.918, s > 0 ? led : 0xe21e18, glow);
    // Marker bar sits above the separate recessed driving lamps.
    b.box(2.785, 0.858, 0.889 * s, 0.017, 0.211, 0.033, 0xbfc4c8, chrome);
    b.box(2.789, 0.563, 0.773 * s, 0.019, 0.097, 0.336, black);
    for (let i = 0; i < 5; i++) b.box(2.803, 0.567, (0.649 + 0.058 * i) * s, 0.014, 0.035, 0.047, led, glow);
    b.box(2.794, 0.513, 0.771 * s, 0.018, 0.008, 0.321, 0x656972, chrome);
    b.box(2.773, 0.981, 0.974 * s, 0.042, 0.031, 0.021, led, glow);
    b.box(2.683, 0.98, 0.991 * s, 0.177, 0.033, 0.01, led, glow);
    b.box(-2.746, 1.19, 0.974 * s, 0.133, 0.016, 0.018, black);
    b.box(-2.771, 0.977, 0.938 * s, 0.017, 0.106, 0.058, 0x941012, paint);
    for (const k of [-1, 1]) {
      const x = k * 2.799;
      quad(
        [x, 0.376, 0.603 * s],
        [x, 0.463, 0.569 * s],
        [x, 0.492, 0.975 * s],
        [x, 0.414, 0.975 * s],
        0x42474d,
        paint,
        '',
        s === k,
      );
      b.box(x, 0.413, 0.805 * s, 0.014, 0.037, 0.197, black);
      b.ball(2.767 * k, 0.784, 0.678 * s, 0.009, 0.016, 0.016, 0x727782, chrome);
    }
    b.box(-2.793, 0.54, 0.747 * s, 0.012, 0.044, 0.225, 0x951b15);
    b.box(-2.77, 1.07, 0.924 * s, 0.024, 0.151, 0.04, 0xcd1814, glow);
    if (!interior) b.box(-0.294, 1.139, s * 0.41, 0.18, 0.55, 0.509, trim);
    if (!interior) b.box(-0.294, 1.462, s * 0.41, 0.176, 0.19, 0.278, black);
  }

  b.box(2.783, 0.626, 0, 0.043, 0.047, 1.982, black);
  b.box(2.787, 0.957, 0, 0.026, 0.012, 1.943, 0xbfcad1, chrome);
  b.box(-2.771, 0.596, 0, 0.039, 0.025, 1.956, black);
  for (const k of [-1, 1]) {
    b.box(2.772 * k, 0.786, 0, 0.021, 0.056, 0.088, black);
    b.ball(2.785 * k, 0.788, 0, 0.013, 0.015, 0.015, 0x405d72, chrome);
    for (let i = 0; i < 5; i++) b.box(k * 2.798, 0.397 + i * 0.037, 0, 0.012, 0.008, 1.112, 0x30333b);
  }
  pickupDriver(driver);
  brake.box(-2.797, 1.153, 0, 0.014, 0.067, 1.935, 0xff4334, glow);
  return [
    tail,
    bed,
    ...[0, 0.25, 0.5, 0.75, 1].map((t) => bed.map((v, i) => v + t * (ridge[i] - v))),
    windshield,
    [nose, belt(nose), 0.99],
  ];
}
