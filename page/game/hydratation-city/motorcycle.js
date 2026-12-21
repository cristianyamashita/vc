import * as T from 'three';
import { trim as pad, display, readout } from './transport-detail.js';

const { PI, cos, sin } = Math,
  sides = [-1, 1],
  black = 0x0d1015,
  rubber = 0x1a1a1e,
  steel = 0xb9c4cf,
  iron = 0x444a54,
  gold = 0xc08c4a,
  light = 1,
  paint = 2,
  metal = 3,
  ice = 0xe1f4ff;
const blend = (a, b, t) => a + (b - a) * t;
// Sections are [longitudinal position, underside, top, half-width]. The
// crown can sit off centre so the tank tapers inwards at the rider's knees.
function shell(b, rows, c, m = paint) {
  b.surface(
    16,
    rows.length - 1,
    (u, v, i, j) => {
      const [x, l, h, w] = rows[j],
        a = u * 2 * PI,
        t = cos(a);
      return [x, blend(l, h, 0.5 + 0.5 * t), sin(a) * w * (1 + 0.16 * t)];
    },
    c,
    m,
  );
}
const disc = (b, x, y, z, r, d, c, m = 0, n = 20) => b.cylinder(x, y, z, r, d, c, m, 1, n, PI / 2);
function rim(b, rear, cargo) {
  const width = cargo ? 0.72 : rear ? 1.26 : 0.98;
  const lip = cargo ? 0.232 : 0.217;
  b.shape(new T.TorusGeometry(0.27, 0.07, 12, 42), 0, 0, 0, 1, 1, width, rubber);
  b.shape(new T.TorusGeometry(lip, 0.018, 6, 36), 0, 0, 0, 1, 1, 2.46 * width, black, paint);
  disc(b, 0, 0, 0, 0.05, 0.16, iron, metal);
  for (const s of sides) {
    const z = s * width * 0.044;
    b.shape(new T.TorusGeometry(lip, 0.004, 5, 36), 0, 0, z, 1, 1, 1, cargo ? steel : 0x415cd9, metal);
    if ((!rear && (!cargo || s === 1)) || (rear && !cargo && s === 1)) {
      const r = rear ? 0.12 : 0.149;
      disc(b, 0, 0, s * 0.071, r, 0.007, steel, metal, 32);
      disc(b, 0, 0, s * 0.075, r * 0.67, 0.006, iron, metal);
      for (let k = 0; k < 16; k++) {
        const t = (PI * k) / 8;
        disc(b, cos(t) * r * 0.867, sin(t) * r * 0.867, s * 0.075, 0.007, 0.003, black, 0, 6);
      }
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = i * PI * 0.4;
    for (const k of sides) {
      const t = a + k * 0.25;
      b.bar(
        [0.027 * cos(a), 0.027 * sin(a), k * 0.017],
        [lip * cos(t), lip * sin(t), 0],
        cargo ? 0.009 : 0.013,
        cargo ? iron : 0x282d39,
        paint,
      );
    }
    disc(b, 0.067 * cos(a), 0.067 * sin(a), 0.08, 0.006, 0.008, steel, metal, 6);
  }
  if (rear) {
    disc(b, 0, 0, -0.098, 0.107, 0.017, iron, metal, 22);
    disc(b, 0, 0, -0.109, 0.086, 0.009, black);
  }
}
function mudguard(b, x, r, from, to, width, color) {
  b.surface(
    20,
    8,
    (u, v) => {
      const a = blend(from, to, u),
        z = 2 * v - 1,
        d = r - 0.045 * z * z;
      return [x + d * cos(a), 0.34 + d * sin(a), z * width];
    },
    color,
    paint,
  );
}
function cargoBox(b, label) {
  const orange = 0xe74d13;
  for (const s of sides) {
    b.bar([-0.26, 0.538, 0.119 * s], [-0.852, 0.918, 0.164 * s], 0.014, steel, metal);
    b.bar([-0.462, 0.893, 0.17 * s], [-0.99, 0.913, 0.17 * s], 0.019, iron, metal);
  }
  pad(b, -0.759, 0.928, 0, 0.521, 0.035, 0.487, black);
  pad(b, -0.763, 1.166, 0, 0.488, 0.456, 0.517, orange, paint);
  pad(b, -0.763, 1.337, 0, 0.505, 0.05, 0.527, black);
  pad(b, -0.763, 1.383, 0, 0.524, 0.072, 0.545, 0xff6b1a, paint);
  const icon = label('delivery-box', 'MARÉ', '#e54c1f', '#ffffff', 'bold 97px Arial');
  for (const s of sides) {
    pad(b, -0.765, 1.266, 0.259 * s, 0.43, 0.026, 0.007, 0xffefda, 1);
    pad(b, -0.766, 1.004, 0.252 * s, 0.449, 0.025, 0.019, iron);
    b.face(-0.763, 1.15, 0.26 * s, 0.358, 0.118, icon, 0xffffff, 1, 0, s > 0 ? 0 : PI);
    for (const x of [-0.975, -0.55]) pad(b, x, 1.016, s * 0.228, 0.064, 0.136, 0.068, black);
  }
  b.face(-1.009, 1.15, 0, 0.397, 0.122, icon, 0xffffff, 1, 0, -PI / 2);
  pad(b, -1.018, 1.313, 0, 0.025, 0.084, 0.084, iron, metal);
  for (const s of sides) pad(b, -1.006, 1.266, 0.144 * s, 0.012, 0.031, 0.162, 0xfff6dc, 1);
}
function powertrain(b, cargo) {
  // Single upright air-cooled cylinder on the courier, inclined twin with
  // a radiator and a pair of curved headers on the road bike.
  pad(b, -0.01, 0.446, 0, 0.357, 0.267, cargo ? 0.245 : 0.298, iron, metal);
  pad(b, 0.118, 0.629, 0, 0.231, 0.321, cargo ? 0.183 : 0.297, cargo ? iron : black, 0, -0.263);
  if (cargo) {
    for (let i = 0; i < 8; i++)
      pad(b, 0.092 + i * 0.008, 0.544 + i * 0.028, 0, 0.215, 0.012, 0.238, steel, metal, -0.262);
  } else {
    pad(b, 0.369, 0.681, 0, 0.076, 0.276, 0.424, iron, metal, -0.28);
    for (let i = 0; i < 10; i++) b.box(0.376 + i * 0.006, 0.582 + 0.023 * i, 0, 0.024, 0.012, 0.397, black);
  }
  for (const s of sides) {
    const z = s * (cargo ? 0.138 : 0.166);
    disc(b, -0.051, 0.439, z, 0.125, 0.064, black, paint);
    disc(b, -0.051, 0.439, z * 1.2, 0.105, 0.027, cargo ? iron : 0x79604e, metal);
    disc(b, -0.051, 0.439, z * 1.28, 0.073, 0.014, iron, metal);
    disc(b, 0.092, 0.505, z, 0.052, 0.051, steel, metal);
    for (let j = 0; j < 8; j++) {
      const a = (PI * j) / 4;
      disc(b, -0.051 + 0.093 * cos(a), 0.439 + 0.093 * sin(a), z * 1.31, 0.007, 0.008, steel, metal, 6);
    }
    if (!cargo || s > 0)
      b.tube(
        [
          [0.206, 0.653, s * 0.072],
          [0.307, 0.542, s * 0.072],
          [0.336, 0.311, s * 0.07],
          [0.25, 0.238, s * 0.058],
          [-0.136, 0.221, 0.093],
          [-0.313, 0.267, 0.154],
        ],
        0.028,
        cargo ? steel : 0xb29671,
        metal,
        10,
      );
    b.bar([-0.032, 0.302, 0.09 * s], [-0.032, 0.302, 0.274 * s], 0.024, black);
    b.bar([-0.303, 0.74, 0.13 * s], [-0.18, 0.375, 0.172 * s], 0.032, iron, metal);
    b.bar([-0.19, 0.417, 0.152 * s], [0.387, 0.884, 0.096 * s], 0.034, black, paint);
    b.bar([-0.708, 0.34, 0.126 * s], [-0.177, 0.415, 0.126 * s], 0.046, iron, metal);
    b.bar([-0.72, 0.34, 0.13 * s], [-0.69, 0.341, 0.149 * s], 0.024, steel, metal);
    if (cargo) {
      b.bar([-0.658, 0.356, 0.158 * s], [-0.467, 0.79, 0.158 * s], 0.022, steel, metal);
      for (let j = 0; j < 10; j++) discSpring(b, s, j);
    }
  }
  for (const k of [-1, 1])
    b.bar([-0.707, 0.341 + k * 0.106, -0.122], [-0.136, 0.426 + k * 0.047, -0.122], 0.011, 0x847054, metal);
  const tip = cargo ? [-0.923, 0.45, 0.198] : [-0.476, 0.316, 0.171];
  b.bar([-0.219, 0.237, 0.144], tip, 0.068, black, 0, 16);
  b.bar([-0.269, 0.275, 0.19], [tip[0] + 0.05, tip[1] + 0.014, tip[2] + 0.018], 0.042, steel, metal, 14);
  for (const [d, r, c] of [
    [0, 0.061, steel],
    [-0.013, 0.041, black],
  ])
    b.cylinder(tip[0] + d, tip[1], tip[2], r, 0.021, c, c === steel ? metal : 0, 1, 18, 0, PI / 2 - 0.26);
}
function discSpring(b, s, j) {
  b.cylinder(-0.574 + 0.009 * j, 0.545 + 0.021 * j, 0.158 * s, 0.036, 0.009, steel, metal, 1, 10, 0, -0.41);
}
export function motorcycle(b, brake, color, cargo, label) {
  const body = cargo ? 0xe9edf1 : color;
  powertrain(b, cargo);
  shell(
    b,
    [
      [-0.116, 0.766, 0.788, 0.012],
      [-0.074, 0.734, 0.943, 0.114],
      [0.05, 0.733, 1.027, 0.188],
      [0.172, 0.714, 1.064, 0.219],
      [0.29, 0.776, 1.053, 0.201],
      [0.403, 0.863, 0.983, 0.102],
      [0.415, 0.907, 0.918, 0.01],
    ],
    body,
  );
  b.cylinder(0.151, 1.061, 0, 0.063, 0.008, steel, metal, 1, 24);
  b.cylinder(0.151, 1.067, 0, 0.043, 0.009, black, 0, 1, 20);
  // Upswept tail and a separate pillion pad.
  shell(
    b,
    [
      [-0.849, 0.888, 0.9, 0.01],
      [-0.776, 0.812, 0.92, 0.112],
      [-0.534, 0.743, 0.917, 0.175],
      [-0.297, 0.678, 0.872, 0.161],
      [-0.009, 0.725, 0.861, 0.132],
      [0.086, 0.761, 0.787, 0.018],
    ],
    body,
  );
  shell(
    b,
    [
      [-0.727, 0.91, 0.921, 0.015],
      [-0.62, 0.873, 0.961, 0.128],
      [-0.476, 0.847, 0.962, 0.166],
      [-0.397, 0.807, 0.927, 0.17],
      [-0.24, 0.798, 0.901, 0.16],
      [-0.09, 0.82, 0.914, 0.131],
      [0.02, 0.885, 0.907, 0.009],
    ],
    rubber,
    0,
  );
  b.bar([-0.628, 0.817, 0], [-0.974, 0.61, 0], 0.032, black);
  pad(b, -0.946, 0.615, 0, 0.034, 0.135, 0.211, black, 0, 0.29);
  pad(b, -0.97, 0.621, 0, 0.01, 0.097, 0.18, 0xe0dfd2, 0, 0.29);
  pad(b, -0.817, 0.865, 0, 0.041, 0.039, 0.207, 0xeb1226, light);
  pad(brake, -0.84, 0.865, 0, 0.012, 0.034, 0.204, 0xd61816, light);
  mudguard(b, 0.71, 0.384, 0.983, 2.65, cargo ? 0.085 : 0.115, body);
  mudguard(b, -0.71, 0.412, 0.188, 1.58, cargo ? 0.092 : 0.129, black);
  if (cargo) cargoBox(b, label);
  for (const s of sides) {
    const z = s * 0.109;
    b.bar([0.71, 0.34, z], [0.389, 1.032, z], 0.026, steel, metal, 12);
    b.bar([0.577, 0.62, z], [0.396, 1.016, z], 0.036, cargo ? black : gold, cargo ? 0 : metal, 12);
    b.bar([0.711, 0.333, z], [0.65, 0.473, z], 0.036, iron, metal, 12);
    pad(b, 0.596, 0.387, z, 0.079, 0.141, 0.048, cargo ? iron : 0x994032, 0, 0.38);
    b.bar([0.69, 0.45, z], [0.552, 0.881, z], 0.008, black);
    b.tube(
      [
        [0.408, 1.001, 0],
        [0.397, 1.095, s * 0.136],
        [0.36, 1.103, s * 0.277],
        [0.349, 1.108, s * 0.366],
      ],
      0.015,
      steel,
      metal,
    );
    b.bar([0.366, 1.103, 0.216 * s], [0.345, 1.108, 0.373 * s], 0.025, rubber, 0, 12);
    b.bar([0.408, 1.107, 0.192 * s], [0.455, 1.081, 0.341 * s], 0.009, steel, metal);
    pad(b, 0.377, 1.104, 0.203 * s, 0.079, 0.063, 0.055, black);
    pad(b, 0.354, 1.129, 0.203 * s, 0.019, 0.011, 0.026, s === 1 ? 0xe52424 : steel);
    b.tube(
      [
        [0.407, 1.127, 0.186 * s],
        [0.45, 1.239, 0.263 * s],
        [0.418, 1.278, 0.388 * s],
      ],
      0.011,
      black,
    );
    b.ball(0.419, 1.282, s * 0.393, 0.041, 0.054, 0.097, black, paint, 0.12);
    b.ball(0.394, 1.285, s * 0.393, 0.019, 0.044, 0.087, steel, metal, 0.13);
    for (const [x, y] of [
      [-0.915, 0.728],
      [0.511, 0.943],
    ]) {
      b.bar([x, y, 0.061 * s], [x, y, 0.192 * s], 0.012, black);
      b.ball(x, y, 0.19 * s, 0.023, 0.024, 0.046, 0xfe7d0c, paint);
    }
    if (!cargo) {
      // Projecting tank shrouds and intake slots above the radiator.
      b.surface(
        6,
        3,
        (u, v) => [
          0.01 + 0.322 * u + 0.054 * v,
          0.87 + 0.142 * u - 0.156 * v,
          (0.167 + 0.062 * sin(PI * u) + 0.007 * v) * s,
        ],
        body,
        paint,
        '',
        s > 0,
      );
      for (let i = 0; i < 3; i++)
        b.bar(
          [0.188 + 0.016 * i, 0.886 - 0.023 * i, s * 0.235],
          [0.273 + 0.014 * i, 0.934 - 0.023 * i, s * 0.214],
          0.009,
          black,
        );
      b.bar([-0.483, 0.805, s * 0.133], [-0.241, 0.49, s * 0.155], 0.022, iron, metal);
    } else {
      b.bar([0.012, 0.863, s * 0.188], [0.241, 0.929, s * 0.2], 0.024, 0xc32223, paint);
      b.bar([0.071, 0.841, s * 0.188], [0.213, 0.877, s * 0.205], 0.009, black);
    }
  }
  pad(b, 0.431, 0.913, 0, 0.106, 0.087, 0.287, black);
  pad(b, 0.489, 1.159, 0, 0.039, 0.109, 0.208, black, 0, -0.608);
  if (cargo) {
    pad(b, 0.537, 0.975, 0, 0.167, 0.213, 0.249, body, paint, -0.26);
    pad(b, 0.61, 0.969, 0, 0.044, 0.152, 0.218, black, 0, -0.26);
    pad(b, 0.627, 0.969, 0, 0.034, 0.119, 0.182, ice, light, -0.26);
  } else {
    shell(
      b,
      [
        [0.422, 0.914, 1.027, 0.092],
        [0.506, 0.825, 1.083, 0.138],
        [0.616, 0.85, 1.024, 0.092],
        [0.636, 0.919, 0.933, 0.01],
      ],
      black,
    );
    b.cylinder(0.617, 0.909, 0, 0.071, 0.051, iron, metal, 1, 24, 0, PI / 2);
    b.cylinder(0.646, 0.909, 0, 0.048, 0.02, ice, light, 1, 24, 0, PI / 2);
    for (const s of sides)
      b.tube(
        [
          [0.603, 1.037, 0.131 * s],
          [0.637, 1.008, 0.072 * s],
          [0.647, 0.97, 0.053 * s],
        ],
        0.009,
        ice,
        light,
      );
  }
}
export function bikeRims(Batch, cargo) {
  return [true, false].map((rear) => {
    const w = new Batch();
    rim(w, rear, cargo);
    return w.build(new T.Group());
  });
}
export function helmet(b, parent) {
  b.ball(0, 0.021, 0, 0.148, 0.161, 0.148, 0x242938, paint);
  b.ball(0.072, 0.016, 0, 0.112, 0.086, 0.143, 0x142437, metal);
  pad(b, 0.077, -0.078, 0, 0.17, 0.078, 0.231, 0x262934, paint, -0.146);
  for (const s of sides) {
    disc(b, 0.046, 0.018, s * 0.139, 0.025, 0.01, black);
    b.bar([-0.116, -0.048, 0.086 * s], [0.087, -0.082, 0.114 * s], 0.007, 0xe6e9f4, paint);
  }
  return b.build(parent, 0.024, 0.71, 0);
}

// Only the player in first person needs an updating instrument screen.
export function riderPanel(frame, cargo) {
  const support = new T.Group();
  support.position.set(0.489, 1.159, 0);
  support.rotation.z = -0.608;
  frame.add(support);
  return display(support, -0.021, 0, 0, 0.183, 0.087, 420, 200, (g, car) => {
    const speed = Math.round(Math.abs(car.v) * 3.6);
    g.fillStyle = cargo ? '#c6dbbf' : '#07121b';
    g.fillRect(0, 0, 420, 200);
    const ink = cargo ? '#121d20' : '#eefaff';
    readout(g, speed, 201, 116, 115, ink);
    readout(g, 'km/h', 354, 144, 29, ink);
    readout(g, car.v < -0.05 ? 'R' : car.fast ? 2 : 1, 47, 111, 54, cargo ? ink : '#54cafa');
    for (let j = 0; j < 26; j++) {
      const active = j < (26 * speed) / (car.fast ? 172.8 : 80);
      g.fillStyle = active ? (cargo ? ink : j > 21 ? '#ff5123' : '#4bccef') : cargo ? '#a0b59a' : '#223446';
      g.fillRect(16 + 15 * j, 27 - j * 0.64, 12, 12 + j * 0.64);
    }
  });
}

// Keep a single mesh for remote couriers and passing bikes.
export function distantMotorcycle(scene, b, color, cargo, shirt) {
  for (const s of sides) {
    b.cylinder(s * 0.71, 0.34, 0, 0.34, 0.136, black, 0, 1, 14, PI / 2);
    b.cylinder(s * 0.71, 0.34, 0, 0.207, 0.149, iron, 0, 1, 12, PI / 2);
  }
  b.bar([-0.71, 0.34, 0], [0.39, 0.92, 0], 0.08, iron);
  b.bar([0.71, 0.34, 0], [0.386, 1.068, 0], 0.036, iron);
  b.box(0.031, 0.516, 0, 0.399, 0.412, 0.294, black);
  b.box(0.177, 0.902, 0, 0.436, 0.243, 0.368, cargo ? ice : color);
  b.box(-0.422, 0.832, 0, 0.769, 0.124, 0.318, black);
  b.box(0.536, 0.933, 0, 0.109, 0.121, 0.177, ice);
  b.box(-0.823, 0.822, 0, 0.042, 0.053, 0.226, 0xe81221);
  if (cargo) b.box(-0.77, 1.172, 0, 0.487, 0.505, 0.527, 0xff591a);
  if (shirt) {
    b.bar([-0.186, 1, 0], [0.019, 1.508, 0], 0.188, shirt);
    b.cylinder(0.067, 1.661, 0, 0.154, 0.301, black, 0, 1, 8);
    for (const s of sides) {
      b.bar([-0.159, 0.99, 0.161 * s], [-0.047, 0.339, 0.212 * s], 0.081, 0x283252);
      b.bar([0.012, 1.432, 0.164 * s], [0.371, 1.089, 0.269 * s], 0.058, shirt);
    }
  }
  const group = b.build(scene);
  group.userData.disposeGeometry = true;
  return group;
}
