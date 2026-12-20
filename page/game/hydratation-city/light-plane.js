// High-wing three-seater. The wing span and wheel contact patches match the
// flight model. Sections run tail to nose in local coordinates (+X forward).
import * as T from 'three';
import { Batch, canvasMap } from './models.js';
import { fieldById, flightFields } from './airfields.js';
import { height } from './world.js';
import { display, readout, seatedPerson, trim } from './transport-detail.js';

const { PI, sin, cos, sqrt } = Math,
  sides = [-1, 1];
const white = 0xfffcf2,
  navy = 0x0c324b,
  orange = 0xf45321,
  gold = 0xffbf32,
  ink = 0x111b24,
  graphite = 0x2d3a46,
  silver = 0xc9d9e0,
  leather = 0x905236;
const mix = (a, b, t) => a + (b - a) * t;

// x, window sill, half breadth, keel depth, crown height, stripe sweep.
const sections = [
  [-4.51, 1.52, 0.015, 0.024, 0.035, 0.03],
  [-4.32, 1.53, 0.115, 0.14, 0.15, 0.13],
  [-3.65, 1.53, 0.222, 0.235, 0.26, 0.28],
  [-2.58, 1.47, 0.405, 0.395, 0.42, 0.48],
  [-1.87, 1.42, 0.556, 0.53, 0.57, 0.64],
  [-1.38, 1.39, 0.657, 0.64, 0.79, 0.7],
  [-0.8, 1.39, 0.728, 0.725, 0, 0.726],
  [0.26, 1.39, 0.75, 0.749, 0, 0.75],
  [0.92, 1.39, 0.72, 0.715, 0, 0.72],
  [1.28, 1.39, 0.674, 0.668, 0.19, 0.68],
  [1.7, 1.37, 0.626, 0.616, 0.185, 0.61],
  [2.21, 1.335, 0.54, 0.522, 0.18, 0.54],
  [2.4, 1.31, 0.474, 0.459, 0.169, 0.49],
  [2.51, 1.28, 0.362, 0.372, 0.16, 0.44],
  [2.545, 1.26, 0.05, 0.05, 0.075, 0.44],
];

function fuselage(b, glass, near, field) {
  for (const s of sides) {
    // The pinstripes share their edges with the skin, even along the tapered tail.
    const point = (i, t) => {
      const [x, y, w, d] = sections[i];
      return [x, y - d * cos(t), s * w * sin(t)];
    };
    const edge = (i, k) => {
      const sweep = sections[i][5];
      return [
        0,
        0.92 + 0.32 * (1 - sweep),
        0.96 + 0.32 * (1 - sweep),
        1.15 + 0.26 * (1 - sweep),
        1.19 + 0.26 * (1 - sweep),
        1.27 + 0.22 * (1 - sweep),
        PI / 2,
      ][k];
    };
    for (const [k, color] of [navy, white, orange, white, gold, white].entries())
      b.surface(
        k === 0 ? (near ? 9 : 4) : 2,
        sections.length - 1,
        (u, v, i, j) => point(j, mix(edge(j, k), edge(j, k + 1), u)),
        color,
        2,
        '',
        s > 0,
      );

    function upper(j, u) {
      const [x, y, w, , h] = sections[j];
      const t = (u * PI) / 2;
      return [x, y + h * sin(t) ** 0.72, s * w * cos(t) ** 0.62];
    }
    for (const [start, end] of [
      [0, 5],
      [9, 14],
    ]) {
      b.surface(near ? 12 : 5, end - start, (u, v, i, j) => upper(j + start, u), white, 2, '', s > 0);
    }
    if (near) {
      for (const i of [5, 7, 9, 11, 12]) {
        const arc = Array.from({ length: 13 }, (_, k) => point(i, (PI * k) / 24));
        b.tube(arc, 0.005, graphite);
      }
      // Registration follows the taper on both sides.
      const id = 101 + flightFields.findIndex((f) => f.id === field);
      const label = canvasMap('unit-air-' + id, 512, 116, (ctx) => {
        ctx.fillStyle = '#0b3250';
        ctx.font = 'bold italic 113px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('HC-' + id, 256, 98, 494);
      });
      b.surface(
        1,
        6,
        (u, v) => {
          const t = s > 0 ? u : 1 - u;
          const a = upper(2, v / 2),
            c = upper(3, v / 2);
          return [mix(a[0], c[0], t), mix(a[1], c[1], t), mix(a[2], c[2], t) + s * 0.004];
        },
        white,
        0,
        label,
      );
    }
  }
  // Side lights, quarter panes and raked wraparound windscreen.
  const rim = [
    [-1.38, 0.657, -1.24, 0.486],
    [-0.54, 0.746, -0.56, 0.63],
    [0.26, 0.75, 0.23, 0.64],
    [1.28, 0.674, 0.665, 0.562],
  ];
  const pane = near ? glass : b;
  const glazing = (cols, rows, at, reverse = false) =>
    pane.surface(cols, rows, at, 0x213a50, 0, near ? 'tint' : '', reverse);
  for (const s of sides) {
    const at = (j, v) => {
      const [x, w, X, W] = rim[j];
      return [mix(x, X, v), 1.39 + 0.845 * v, s * mix(w, W, v)];
    };
    glazing(3, 1, (u, v, i) => at(i, v), s < 0);
    for (const i of [0, 1, 3]) {
      b.bar(at(i, 0), at(i, 1), i === 1 ? 0.041 : 0.054, white, 2, 10);
      if (near)
        b.bar(
          ...[0, 1].map((v) => {
            const [x, y, z] = at(i, v);
            return [x, y, z - s * 0.034];
          }),
          0.038,
          graphite,
        );
    }
    for (const v of [0, 1]) {
      const pts = rim.map((_, i) => at(i, v));
      b.tube(pts, 0.046, white, 2);
      if (near)
        b.tube(
          pts.map(([x, y, z]) => [x, y, z - s * 0.03]),
          0.035,
          graphite,
        );
    }
    if (near) {
      trim(b, -0.24, 1.31, s * 0.747, 0.205, 0.062, 0.031, ink);
      trim(b, -0.24, 1.322, s * 0.762, 0.18, 0.025, 0.03, silver, 3);
      b.tube(
        [
          [-0.8, 0.787, s * 0.62],
          [-0.78, 0.548, s * 0.92],
          [0.1, 0.548, s * 0.92],
          [0.13, 0.79, s * 0.62],
        ],
        0.025,
        silver,
        3,
      );
      trim(b, -0.34, 0.566, s * 0.92, 0.58, 0.04, 0.13, ink);
    }
  }
  const windscreen = (u, v) => {
    const z = 2 * u - 1;
    return [
      mix(1.28, 0.665, v) + 0.076 * (1 - z * z) * sin(v * PI),
      mix(1.39 + 0.19 * (1 - z ** 4) ** 0.5, 2.235, v),
      mix(0.674, 0.562, v) * z,
    ];
  };
  glazing(16, 4, windscreen, true);
  for (const v of [0, 1])
    b.tube(
      Array.from({ length: 17 }, (_, i) => windscreen(i / 16, v)),
      0.026,
      graphite,
    );
  trim(b, -0.27, 2.248, 0, 2.06, 0.113, 1.266, white, 2);
  // Close the cabin at the taper and under the glare shield.
  if (near) {
    trim(b, -1.313, 1.762, 0, 0.136, 0.866, 1.122, white, 2);
    trim(b, -1.235, 1.47, 0, 0.13, 0.67, 1.09, navy);
    trim(b, -0.14, 0.832, 0, 2.42, 0.097, 1.04, graphite);
    b.box(0, 0.925, 0, 2.12, 0.14, 1.06, graphite);
    trim(b, 0.98, 1.014, 0, 0.215, 0.313, 1.191, graphite);
    for (const s of sides) {
      // The interior window ledge bridges the bowed outer skin and flat door liner.
      b.surface(3, 1, (u, v, i) => {
        const [x, w] = rim[i];
        return [x, 1.394, s * mix(w, 0.59, v)];
      }, graphite, 0, '', s < 0);
      trim(b, -0.166, 1.197, s * 0.604, 2.157, 0.42, 0.093, 0x354553);
      trim(b, -0.164, 1.222, s * 0.558, 2.117, 0.039, 0.025, leather);
      trim(b, 0.06, 1.35, s * 0.567, 0.56, 0.074, 0.115, leather);
      b.bar([-0.12, 1.333, s * 0.595], [0.122, 1.238, s * 0.595], 0.024, silver, 3);
      trim(b, -0.23, 2.18, s * 0.42, 1.75, 0.067, 0.16, graphite);
      trim(b, -0.11, 2.144, s * 0.42, 0.39, 0.012, 0.042, 0xffedcf, 1);
    }
  }
}

function wings(b, near) {
  for (const s of sides) {
    // Cambered sections with a swept leading edge, dihedral, rounded tips
    // and a separate trailing edge seam for the flaps and ailerons.
    for (const tail of [false, true]) {
      const span = tail ? 1.97 : 5.5;
      const foil = (u, t, side) => {
        const tip = Math.max(0, (t - 0.941) / 0.059);
        const chord = (tail ? 1.2 - 0.46 * t : 1.96 - 0.52 * t * t) * (1 - 0.39 * tip * tip);
        const x = (tail ? -3.714 - 0.196 * t : 0.086 - 0.164 * t * t) + (u - 0.5) * chord;
        const height = tail ? 1.55 + 0.084 * t : 2.317 + 0.273 * t * t;
        const camber = sqrt(1 - u) * u * (1 - 0.82 * tip * tip);
        return [x, height + chord * camber * (0.04 + side * 0.142), s * span * t];
      };
      const stops = tail ? [0, 0.83, 0.885, 0.967, 0.99, 1] : [0, 0.81, 0.86, 0.941, 0.977, 1];
      for (const side of sides) {
        for (const [i, color] of [white, navy, orange, orange, navy].entries()) {
          b.surface(
            near ? 16 : 7,
            i === 0 ? 5 : 2,
            (u, v) => foil(1 - (1 - u) ** 2, mix(stops[i], stops[i + 1], v), side),
            color,
            2,
            '',
            side === s,
          );
        }
        if (near) {
          const seam = (a, c) =>
            b.tube(
              Array.from({ length: 11 }, (_, i) =>
                foil(mix(a[0], c[0], i / 10), mix(a[1], c[1], i / 10), side),
              ),
              0.006,
              graphite,
            );
          seam([0.225, 0.118], [0.225, 0.941]);
          for (const t of tail ? [0.118, 0.941] : [0.119, 0.53, 0.941]) seam([0, t], [0.225, t]);
        }
      }
      b.surface(10, 1, (u, v) => foil(u, 1, 2 * v - 1), navy, 2, '', s < 0);
    }
    b.bar([0.39, 0.81, s * 0.526], [0.39, 2.318, s * 3.442], 0.049, white, 2, 10);
    if (near) {
      b.bar([0.39, 2.29, s * 3.29], [0.39, 2.32, s * 3.46], 0.087, navy);
      b.bar([-0.53, 0.722, s * 0.46], [0.39, 1.45, s * 1.776], 0.026, white, 2);
      b.ball(0.084, 2.622, s * 5.48, 0.136, 0.055, 0.055, s < 0 ? 0xff3021 : 0x24ffc1, 1);
      trim(b, 0.604, 2.508, s * 3.38, 0.085, 0.076, 0.307, ink);
      trim(b, 0.646, 2.508, s * 3.38, 0.032, 0.056, 0.267, 0xfffae6, 1);
    }
  }
  // Swept vertical fin with a two-tone rudder and sunrise emblem.
  const fin = (u, v, s) => [
    -4.37 - 0.073 * v + u * (1.93 - 1.21 * v),
    1.568 + 1.55 * v,
    s * (0.019 + 0.073 * sin(u * PI) * (1 - 0.58 * v)),
  ];
  for (const s of sides) {
    for (const [lo, hi, color] of [
      [0, 0.25, white],
      [0.25, 0.318, gold],
      [0.318, 0.402, orange],
      [0.402, 0.924, navy],
      [0.924, 1, orange],
    ])
      b.surface(8, 2, (u, v) => fin(u, mix(lo, hi, v), s), color, 2, '', s < 0);
    if (near) {
      b.bar(fin(0.237, 0, s), fin(0.237, 1, s), 0.009, graphite);
      b.cylinder(-3.94, 2.66, s * 0.061, 0.166, 0.014, gold, 1, 1, 24, PI / 2);
      for (const d of [-1, 1])
        b.bar([-3.94, 2.602, s * 0.077], [-3.94 + d * 0.255, 2.708, s * 0.077], 0.035, white);
    }
  }
  for (const u of [0, 1]) b.surface(1, 1, (a, v) => fin(u, v, 2 * a - 1), navy, 2, '', u === 1);
  b.surface(8, 1, (u, v) => fin(u, 1, 2 * v - 1), orange, 2, '', true);
  b.ball(-4.255, 3.14, 0, 0.066, 0.046, 0.042, 0xff3025, 1);
}

function gearAndEngine(b, near) {
  for (const s of [-1, 0, 1]) {
    const x = s ? -0.56 : 1.86,
      z = s * 1.32,
      y = s ? 0.243 : 0.212;
    const start = [s ? -0.205 : 1.735, 0.905, s * 0.336],
      end = [x, y, z];
    b.bar(start, end, 0.059, white, 2);
    b.cylinder(x, y, z, y, 0.152, ink, 0, 1, near ? 24 : 10, PI / 2);
    if (!near) continue;
    b.bar(start, [x + 0.053, y + 0.1, z * 0.91], 0.051, silver, 3);
    for (const d of sides) {
      for (const [r, depth, col] of [
        [0.132, 0.077, silver],
        [0.1, 0.084, graphite],
        [0.077, 0.09, silver],
        [0.028, 0.098, ink],
      ])
        b.cylinder(x, y, z + d * depth, r, 0.013, col, 0, 1, 14, PI / 2);
    }
    b.ball(x - 0.055, y + 0.141, z, 0.409, 0.145, 0.154, white, 2, 0.095);
    b.ball(x - 0.059, y + 0.114, z, 0.388, 0.056, 0.158, orange, 2, 0.093);
  }
  for (const s of sides) {
    b.ball(2.452, 1.321, s * 0.302, 0.082, 0.127, 0.149, navy);
    if (!near) continue;
    for (let i = -1; i <= 1; i++)
      trim(b, 2.534, 1.321 + i * 0.046, s * 0.302, 0.021, 0.012, 0.195, silver, 3);
    b.bar([2.179, 0.961, s * 0.3], [2.075, 0.67, s * 0.363], 0.064, graphite);
    for (let i = 0; i < 4; i++)
      trim(b, 1.625 + 0.081 * i, 1.248, s * (0.629 - 0.012 * i), 0.048, 0.14, 0.022, ink, 0, -0.28);
  }
  b.ball(2.513, 1.053, 0, 0.058, 0.104, 0.19, ink);
  b.cylinder(2.552, 1.268, 0, 0.207, 0.129, graphite, 3, 1, 22, 0, PI / 2);
  b.ball(2.666, 1.268, 0, 0.301, 0.188, 0.188, orange, 2);
  b.cylinder(2.708, 1.268, 0, 0.19, 0.041, white, 2, 1, 24, 0, PI / 2);
}

function propeller(body, near) {
  const b = new Batch();
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * PI) / 3;
    const pt = (r, d) => [0, r * cos(a) - d * sin(a), r * sin(a) + d * cos(a)];
    b.bar(pt(0.124, 0), pt(near ? 0.23 : 0.979, 0.03), 0.055, graphite);
    if (!near) continue;
    for (const [r, R, w, W, c] of [
      [0.164, 0.55, 0.057, 0.109, ink],
      [0.55, 0.9, 0.109, 0.072, ink],
      [0.9, 0.946, 0.072, 0.069, white],
      [0.946, 1.042, 0.069, 0.057, gold],
      [1.042, 1.073, 0.057, 0.01, gold],
    ]) {
      b.surface(
        10,
        1,
        (u, v) => [
          0.027 * sin(2 * PI * u),
          ...pt(mix(r, R, v), 0.13 * mix(r, R, v) ** 2 + cos(2 * PI * u) * mix(w, W, v)).slice(1),
        ],
        c,
      );
    }
  }
  const prop = b.build(body, 2.607, 1.268, 0);
  if (!near) return { prop };
  // Integrate the blades into translucent arcs at engine speed. Avoid
  // aliasing/strobing when the frame rate is lower than the shaft speed.
  const blur = new T.Group();
  blur.position.copy(prop.position);
  body.add(blur);
  for (const [inner, outer, color, opacity] of [
    [0.185, 0.94, ink, 0.106],
    [0.94, 1.041, gold, 0.064],
    [1.041, 1.068, white, 0.092],
  ]) {
    const m = new T.Mesh(
      new T.RingGeometry(inner, outer, 72),
      new T.MeshBasicMaterial({ color, transparent: true, opacity, side: T.DoubleSide, depthWrite: false }),
    );
    m.rotation.y = PI / 2;
    blur.add(m);
  }
  return { prop, blur };
}

function cabin(b) {
  // Recessed instrument panel, glare hood and avionics stack.
  trim(b, 1.123, 1.313, 0, 0.34, 0.459, 1.251, graphite);
  trim(b, 1.108, 1.554, 0, 0.422, 0.068, 1.27, ink);
  trim(b, 0.941, 1.364, -0.232, 0.057, 0.315, 0.777, ink);
  trim(b, 0.914, 1.366, -0.232, 0.015, 0.282, 0.738, 0x445364);
  trim(b, 0.942, 1.364, 0.398, 0.065, 0.313, 0.439, ink);
  trim(b, 0.899, 1.408, 0.4, 0.026, 0.166, 0.394, graphite);
  for (let i = 0; i < 6; i++) {
    const z = 0.24 + 0.062 * i;
    trim(b, 0.891, 1.27, z, 0.03, 0.057, 0.044, 0x4b5866);
    trim(b, 0.87, 1.28, z, 0.032, 0.027, 0.035, i === 5 ? orange : silver, 0, 0.22);
    trim(b, 0.872, 1.309, z, 0.01, 0.008, 0.022, i === 5 ? orange : 0x5ff4c2, 1);
  }
  for (const z of [-0.606, 0.14, 0.206, 0.594]) {
    for (const y of [1.234, 1.496]) b.cylinder(0.898, y, z, 0.009, 0.011, silver, 3, 1, 10, 0, PI / 2);
  }
  for (const z of [-0.096, 0.008, 0.112]) {
    b.bar([0.971, 1.154, z], [0.741, 1.154, z], 0.014, silver, 3);
    b.cylinder(0.751, 1.154, z, 0.039, 0.067, z < 0 ? ink : z < 0.1 ? 0x378cdc : orange, 0, 1, 16, 0, PI / 2);
  }
  for (const s of sides) {
    b.cylinder(0.956, 1.153, 0.527 * s, 0.059, 0.066, ink, 0, 1, 16, 0, PI / 2);
    for (let i = -2; i <= 2; i++) trim(b, 0.917, 1.153 + 0.016 * i, 0.527 * s, 0.012, 0.007, 0.079, silver);
    trim(b, 0.532, 2.151, 0.319 * s, 0.142, 0.046, 0.406, ink, 0, -0.16);
  }
  trim(b, 0.315, 0.988, 0, 1.03, 0.24, 0.114, graphite);
  for (const z of [-0.431, -0.217]) {
    b.bar([1, 0.88, z], [0.884, 1.09, z], 0.026, graphite);
    trim(b, 0.88, 1.052, z, 0.035, 0.159, 0.135, ink, 0, -0.25);
  }
  trim(b, 0.207, 2.154, 0, 0.563, 0.12, 0.286, graphite);
  for (const z of [-0.07, 0.07]) b.cylinder(0.099, 2.092, z, 0.042, 0.01, 0xffefca, 1);
}

function controlWheel(body) {
  const b = new Batch();
  b.bar([0, 0, 0], [0.445, 0, 0], 0.027, silver, 3);
  trim(b, 0, 0, 0, 0.092, 0.081, 0.118, ink);
  trim(b, -0.048, 0, 0, 0.012, 0.028, 0.057, silver, 3);
  for (const s of sides) {
    const edge = [
      [0, 0, 0],
      [-0.016, -0.037, s * 0.105],
      [-0.04, -0.016, s * 0.159],
      [-0.047, 0.09, s * 0.172],
    ];
    b.tube(edge, 0.019, graphite, 0, 10);
    b.bar(edge[2], edge[3], 0.029, ink, 0, 12);
    b.ball(-0.044, 0.094, s * 0.172, 0.03, 0.024, 0.03, ink);
    trim(b, -0.068, 0.097, s * 0.164, 0.016, 0.021, 0.031, s < 0 ? orange : gold, 1);
  }
  return b.build(body, 0.749, 1.236, -0.323);
}

const compass = (angle) => {
  const degrees = ((Math.round((angle * 180) / PI + 90) % 360) + 360) % 360;
  return String(degrees).padStart(3, '0') + '°';
};

function instruments(ctx, craft) {
  const cyan = '#69eef4',
    amber = '#ffbf4c';
  const speed = Math.round(3.6 * Math.abs(craft.v)),
    alt = Math.round(craft.y - height(craft.x, craft.z));
  // Attitude indicator. Roll the horizon against the aircraft and keep
  // the fixed reference wings level with the panel.
  ctx.save();
  ctx.beginPath();
  ctx.rect(139, 4, 328, 221);
  ctx.clip();
  ctx.translate(303, 118);
  ctx.rotate(-craft.lean);
  ctx.translate(0, craft.pitch * 386);
  ctx.fillStyle = '#1965ae';
  ctx.fillRect(-490, -490, 980, 490);
  ctx.fillStyle = '#985826';
  ctx.fillRect(-490, 0, 980, 490);
  ctx.fillStyle = 'white';
  ctx.fillRect(-410, -2, 820, 4);
  for (let n = -7; n <= 7; n++) {
    if (!n) continue;
    const w = n % 2 ? 26 : 57;
    ctx.fillRect(-w, n * 34, 2 * w, 2);
    if (!(n % 2)) readout(ctx, Math.abs(n * 5), w + 19, n * 34, 15);
  }
  ctx.restore();
  ctx.fillStyle = amber;
  for (const x of [194, 343]) ctx.fillRect(x, 116, 69, 7);
  ctx.fillRect(297, 114, 12, 11);
  ctx.fillStyle = '#0a1624';
  ctx.fillRect(252, 4, 102, 41);
  readout(ctx, compass(craft.a), 303, 25, 31);
  for (const [x, n, unit] of [
    [64, speed, 'km/h'],
    [537, alt, 'm'],
  ]) {
    ctx.fillStyle = '#24354a';
    ctx.fillRect(x - 58, 5, 116, 216);
    for (let i = 1; i <= 9; i++) ctx.fillRect(x - 49, 10 + i * 20, i % 2 ? 13 : 7, 3);
    ctx.fillStyle = '#0a1624';
    ctx.fillRect(x - 63, 90, 126, 58);
    readout(ctx, unit, x + 8, 53, 23, cyan);
    readout(ctx, n, x, 121, 50);
    readout(ctx, Math.max(0, n - 20), x + 12, 189, 20);
  }
  readout(ctx, craft.autopilot ? 'AP' : '◆', 63, 255, 24, '#58f4aa');
  readout(ctx, (craft.vy > 0 ? '+' : '') + (craft.vy || 0).toFixed(1) + ' m/s', 502, 255, 26, cyan);
  ctx.fillStyle = '#f3d16a';
  for (let i = 0; i < 13; i++) ctx.fillRect(145 + i * 20, 234, 3, i % 3 ? 12 : 22);
  ctx.fillRect(264, 230, 6, 39);
  // Backup analog airspeed and altitude gauges.
  for (const [x, n, max, unit] of [
    [670, speed, 260, 'km/h'],
    [832, alt, 600, 'm'],
  ]) {
    ctx.save();
    ctx.translate(x, 130);
    for (const [r, color] of [
      [77, '#57677a'],
      [72, '#0e1b29'],
    ]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, 2 * PI);
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.save();
    ctx.rotate(-2.34);
    for (let i = 0; i <= 32; i++) {
      ctx.fillStyle = i > 27 ? '#ff6934' : cyan;
      ctx.fillRect(-1.5, -67, 3, i % 4 ? 6 : 15);
      ctx.rotate(4.68 / 32);
    }
    ctx.restore();
    readout(ctx, unit, 0, 42, 21);
    ctx.rotate(-2.34 + (4.68 * n) / max);
    ctx.fillStyle = amber;
    ctx.fillRect(-3, -57, 6, 69);
    ctx.restore();
  }
}

function navigation(ctx, craft) {
  const cyan = '#78efff';
  // Track-up compass and distance to the destination or home airfield.
  const field = fieldById(craft.ticket?.to || craft.field);
  const dx = field.x - craft.x,
    dz = field.z - craft.z;
  const bearing = Math.atan2(dz, dx);
  ctx.save();
  ctx.translate(90, 87);
  for (let i = 0; i < 36; i++) {
    ctx.fillStyle = i % 9 ? cyan : 'white';
    ctx.fillRect(-2, -77, i % 9 ? 2 : 5, i % 9 ? 8 : 16);
    ctx.rotate(PI / 18);
  }
  ctx.rotate(bearing - craft.a);
  ctx.fillStyle = '#ffb742';
  ctx.fillRect(-3, -66, 6, 102);
  ctx.beginPath();
  ctx.moveTo(0, -71);
  ctx.lineTo(14, -43);
  ctx.lineTo(-14, -43);
  ctx.fill();
  ctx.restore();
  readout(ctx, field.id.toUpperCase(), 279, 36, 33, cyan);
  readout(ctx, (Math.hypot(dx, dz) / 1000).toFixed(1) + ' km', 279, 91, 36);
  readout(ctx, compass(bearing), 279, 141, 27, cyan);
}

export function lightPlane(scene, field, near) {
  const b = new Batch(),
    glass = new Batch();
  fuselage(b, glass, near, field);
  wings(b, near);
  gearAndEngine(b, near);
  const seats = [
    [0.119, -0.322],
    [0.119, 0.322],
    [-0.736, 0],
  ];
  if (near) {
    cabin(b);
    for (const [x, z] of seats) {
      trim(b, x + 0.036, 0.979, z, 0.552, 0.176, 0.492, leather);
      trim(b, x - 0.204, 1.317, z, 0.152, 0.718, 0.522, navy, 0, 0.116);
      trim(b, x - 0.144, 1.355, z, 0.1, 0.584, 0.418, leather, 0, 0.116);
      trim(b, x - 0.242, 1.772, z, 0.133, 0.23, 0.325, leather, 0, 0.072);
      for (const s of sides) trim(b, x - 0.15, 1.391, z + s * 0.219, 0.097, 0.598, 0.066, ink, 0, 0.119);
    }
  }
  const body = b.build(scene);
  const { prop, blur } = propeller(body, near);
  if (!near) return { body, prop, occupants: [] };
  const panes = glass.build(body);
  const yoke = controlWheel(body);
  const occupants = seats.map(([x, z], i) => {
    const person = seatedPerson(body, x, 1.106, z, [0xadc7d8, 0xc6532d, 0x579878][i], i !== 0);
    if (!i) {
      for (const s of sides) {
        b.ball(0.1, 0.698, s * 0.145, 0.081, 0.087, 0.039, ink);
        b.ball(0.1, 0.698, s * 0.166, 0.057, 0.064, 0.027, navy);
        b.tube(
          [
            [0.1, 0.698, s * 0.153],
            [0.094, 0.829, s * 0.136],
            [0.094, 0.881, s * 0.084],
            [0.094, 0.894, 0],
          ],
          0.017,
          graphite,
        );
      }
      b.bar([0.1, 0.698, 0.16], [0.253, 0.634, 0.066], 0.008, ink);
      b.ball(0.253, 0.634, 0.066, 0.019, 0.016, 0.029, ink);
      b.build(person);
    }
    return person;
  });
  let primary, secondary;
  return {
    body,
    prop,
    occupants,
    update(pose, tick, inside, running) {
      panes.visible = !inside;
      prop.visible = !running;
      blur.visible = running;
      yoke.rotation.x = pose.lean * 0.72;
      yoke.position.x = 0.749 - 0.144 * pose.pitch;
      if (!inside) return;
      primary ??= display(body, 0.902, 1.366, -0.232, 0.708, 0.255, 912, 280, instruments);
      secondary ??= display(body, 0.884, 1.408, 0.4, 0.362, 0.143, 380, 174, navigation);
      primary.update(pose, tick);
      secondary.update(pose, tick);
    },
  };
}
