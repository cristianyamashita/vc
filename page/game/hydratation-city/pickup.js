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
  disc(0.279, 0.143, 0.023, 0x393e42, 14);
  disc(0.245, 0.151, 0.02, black, 14);
  for (let i = 0; i < 42; i++) {
    const a = (i * PI) / 21;
    const block = (r, z, w, h, d, color) =>
      wheel.box(r * Math.cos(a), r * Math.sin(a), z, w, h, d, color, 0, '', null, 0, 0, a);
    block(0.411, 0, 0.042, 0.051, 0.265, 0x222428);
    if (i % 6 === 0) block(0.178, 0.164, 0.28, 0.094, 0.025, 0x30353b);
  }
  disc(0.105, 0.173, 0.022, trim, 7);
  disc(0.065, 0.185, 0.009, black, 7);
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
  const steel = 0xb9bdc0;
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
  b.bar([1.8, 1.341, -0.784], [1.74, 1.357, 0.825], 0.014, trim);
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
    b.box(2.792, 0.55, 0.756 * s, 0.014, 0.038, 0.244, led, glow);
    b.box(-2.793, 0.54, 0.747 * s, 0.012, 0.044, 0.225, 0x951b15);
    b.box(-2.77, 1.07, 0.924 * s, 0.024, 0.151, 0.04, 0xcd1814, glow);
    if (!interior) b.box(-0.294, 1.139, s * 0.41, 0.18, 0.55, 0.509, trim);
    if (!interior) b.box(-0.294, 1.462, s * 0.41, 0.176, 0.19, 0.278, black);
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

// Double cab, open load bed and a shorter wheelbase than the electric pickup.
export function hilux(b, driver, brake, plate, interior, color) {
  const nose = 2.61,
    belt = 1.135,
    silver = 0xb9c1c9;
  const profile = [
    [-1.2, belt, 0.928],
    [-1.17, 1.62, 0.845],
    [-1.095, 1.784, 0.804],
    [-0.98, 1.84, 0.799],
    [-0.32, 1.855, 0.794],
    [0.282, 1.838, 0.796],
    [0.41, 1.786, 0.81],
    [1.075, belt, 0.928],
  ];
  const span = ([x, y, w], [X, Y, W], tint, mode, key) => {
    b.surface(1, 1, (u, v) => (v ? [X, Y, (2 * u - 1) * W] : [x, y, (2 * u - 1) * w]), tint, mode, key);
  };
  const hood = [2.38, 1.109, 0.96];
  span(profile.at(-1), hood, color, paint);
  span(hood, [nose, 1.028, 0.962], color, paint);
  for (let i = 1; i < profile.length; i++) {
    const glass = i < 3 || i === profile.length - 1;
    if (!glass || !interior) span(profile[i - 1], profile[i], color, paint, glass ? 'tint' : '');
  }
  b.box(0, 0.59, 0, 5.2, 0.49, 1.38, black);
  b.box(1.82, 0.89, 0, 1.55, 0.31, 1.9, color, paint);
  if (!interior) b.box(-0.06, 0.93, 0, 2.26, 0.44, 1.824, trim);
  b.box(-1.915, 0.85, 0, 1.368, 0.061, 1.832, trim);
  for (let i = -7; i <= 7; i++) b.box(-1.912, 0.887, i * 0.108, 1.32, 0.016, 0.04, black);
  b.box(-1.214, 0.978, 0, 0.086, 0.328, 1.916, color, paint);
  b.box(-2.55, 0.835, 0, 0.12, 0.601, 1.946, color, paint);
  b.box(-2.618, 1.022, 0, 0.028, 0.069, 0.352, trim);
  b.box(2.587, 0.765, 0, 0.054, 0.55, 1.946, color, paint);
  b.box(2.623, 0.79, 0, 0.05, 0.468, 1.058, black);
  for (let i = 0; i < 5; i++)
    b.box(2.654, 0.611 + i * 0.088, 0, 0.02, 0.027, 0.773 + i * 0.058, silver, chrome);
  b.ball(2.67, 0.82, 0, 0.021, 0.077, 0.119, trim);
  for (const s of [-1, 1]) {
    const side = (a, p, q, r, tint, mode, key) =>
      b.surface(1, 1, (u, v) => (v ? (u ? q : r) : u ? p : a), tint, mode, key, s < 0);
    const edge = (x) => [x, belt, s * 0.99];
    fenders(b, side, edge, s, nose, 1.54, color);
    const frame = profile.map(([x, y, w]) => [x, y, w * s]);
    if (!interior) {
      for (let j = 1; j < frame.length; j++)
        side(edge(frame[j - 1][0]), edge(frame[j][0]), frame[j], frame[j - 1], black, 0, 'tint');
      for (const x of [-0.34, -1.01]) {
        b.box(x, 1.17, s * 0.396, 0.167, 0.55, 0.516, trim);
        b.box(x, 1.5, s * 0.396, 0.172, 0.18, 0.267, black);
      }
    }
    b.tube(frame, 0.048, color, paint);
    b.bar(frame[0], frame[2], 0.076, color, paint);
    b.bar(edge(-0.456), [-0.45, 1.838, 0.8 * s], 0.049, black);
    b.bar(edge(-1.2), edge(1.075), 0.027, trim);
    b.box(-1.923, 1.004, 0.935 * s, 1.36, 0.271, 0.103, color, paint);
    b.box(-1.923, 1.142, 0.939 * s, 1.36, 0.026, 0.116, black);
    b.box(1.82, 1.085, 0.94 * s, 1.54, 0.111, 0.097, color, paint);
    b.box(0, 0.315, 1.014 * s, 1.869, 0.077, 0.17, trim);
    for (const x of [-1.207, -0.456, 0.943])
      b.bar(edge(x), [x, Math.abs(x) > 0.9 ? 0.81 : 0.43, 0.979 * s], 0.009, trim);
    for (const x of [-1.001, -0.26]) b.box(x, 1.036, s * 0.995, 0.186, 0.039, 0.032, silver, chrome);
    b.bar(edge(0.847), [0.73, 1.258, 1.073 * s], 0.031, black);
    b.box(0.726, 1.274, 1.112 * s, 0.136, 0.128, 0.232, trim);
    b.box(0.654, 1.274, 1.112 * s, 0.009, 0.106, 0.208, silver, chrome);
    b.box(2.626, 0.922, 0.736 * s, 0.055, 0.169, 0.42, trim);
    b.box(2.663, 0.949, 0.739 * s, 0.026, 0.034, 0.391, 0xe2f6ff, glow);
    b.cylinder(2.657, 0.895, 0.705 * s, 0.058, 0.036, 0xf1faff, glow, 1, 20, 0, PI / 2);
    b.box(-2.593, 0.872, s * 0.885, 0.098, 0.421, 0.19, 0x8e1720, paint);
    b.box(-2.648, 0.873, s * 0.885, 0.017, 0.069, 0.173, 0xf6ece5, glow);
    brake.box(-2.651, 0.998, s * 0.885, 0.016, 0.111, 0.174, 0xff4334, glow);
    b.box(2.574 * s, 0.49, 0, 0.189, 0.218, 1.96, trim);
    b.box(2.673 * s, 0.437, 0, 0.02, 0.068, 1.44, silver, chrome);
    b.face(2.687 * s, 0.521, 0, 0.351, 0.155, plate, 0xffffff, glow, 0, (s * PI) / 2);
  }
  pickupDriver(driver);
  return profile;
}
