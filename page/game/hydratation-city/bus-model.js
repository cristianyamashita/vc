import * as T from 'three';
import { Batch, canvasMap } from './models.js';
import { busStops, lines } from './transit.js';
import { display, readout, seatedPerson, trim } from './transport-detail.js';
import { rearMonitor } from './cockpit.js';
import { glide, wheelTurn } from './glide.js';
import { gearText, instruments } from './drivetrain.js';
import { height, PI } from './world.js';

const ink = 0x13232f,
  white = 0xf5f7ed,
  silver = 0xb7c7c9,
  rail = 0xffbd33;
function sign(route, stop) {
  const { number, color, stops } = route;
  return canvasMap('transit-' + number + (stop ? '-stop' : ''), 512, 96, (g) => {
    g.fillStyle = stop ? '#' + color.toString(16).padStart(6, '0') : '#081219';
    g.fillRect(0, 0, 512, 96);
    g.fillStyle = stop ? '#ffffff' : '#ffc056';
    g.font = 'bold 72px Arial';
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    if (stop) {
      // Front-view pictogram with tyres, windshield and two headlamps.
      g.beginPath();
      g.roundRect(23, 11, 65, 68, 10);
      g.fill();
      for (const x of [30, 68]) g.fillRect(x, 74, 13, 12);
      g.fillText(number, 196, 51);
      g.fillStyle = '#13232f';
      g.fillRect(29, 26, 53, 29);
      for (const x of [30, 70]) g.fillRect(x, 62, 11, 9);
      g.fillStyle = '#fff';
      g.fillRect(295, 0, 217, 96);
      g.fillStyle = '#112835';
      g.font = 'bold 44px Arial';
      g.fillText(route.hours || 'Central', 403, 51, 206);
    } else {
      g.fillStyle = '#ffad2d';
      g.fillText(number, 81, 53);
      g.fillStyle = '#ffe094';
      g.font = 'bold 49px Arial';
      const suburb = stops.find((s) => ['Nova', 'Delta', 'Nori', 'Porto'].includes(s.name));
      g.fillText(route.hours ? 'MARÉ • 4227' : suburb.name.toUpperCase() + ' • CENTRAL', 333, 52, 327);
      g.fillStyle = '#08121970';
      for (let i = 0; i < 512; i += 4) g.fillRect(i, 0, 1, 96);
      for (let i = 0; i < 96; i += 4) g.fillRect(0, i, 512, 1);
    }
  });
}

export function shelters(scene) {
  const group = new T.Group();
  scene.add(group);
  for (const platform of busStops) {
    // The waiting area sits alongside the front entrance. Leave the
    // central boarding point clear for people stepping off the bus.
    const x = platform.sign.x + 4.4 * Math.cos(platform.a);
    const z = platform.sign.z + 4.4 * Math.sin(platform.a);
    const route = lines.find((l) => l.number === platform.number);
    const b = new Batch();
    for (const side of [-1, 1]) {
      b.cylinder(1.9 * side, 1.45, -1.22, 0.066, 2.9, ink);
      b.box(1.9 * side, 2.83, -0.45, 0.1, 0.13, 1.95, ink);
      b.box(1.06 * side, 0.29, -0.89, 0.08, 0.58, 0.43, ink);
      b.face(0, 2.55, -0.32 + side * 0.07, 3.18, 0.59, sign(route, true), white, 1, 0, side > 0 ? 0 : PI);
    }
    b.box(0, 2.55, -0.32, 3.24, 0.65, 0.126, ink);
    b.box(0, 2.94, -0.45, 4.44, 0.16, 2.13, route.color);
    b.box(0, 2.84, 0.49, 3.55, 0.045, 0.08, 0xfff9dd, 1);
    b.box(0, 1.42, -1.23, 3.72, 2.38, 0.045, white, 0, 'tint');
    for (let i = 0; i < 4; i++) b.box(0, 0.55, -1.09 + i * 0.144, 2.88, 0.085, 0.13, 0xa97143);
    b.box(0, 0.91, -1.16, 2.88, 0.28, 0.085, 0xa97143);
    b.box(-4.4, 0.062, 1.43, 8.9, 0.025, 0.24, rail);
    b.shade(0, 0.05, -0.6, 3.8, 1.5);
    const shelter = b.build(group, x, height(x, z) + 0.035, z, -platform.a);
    shelter.userData.stop = platform;
  }
  return group;
}

export function heavyWheel(body, x, z) {
  const w = new Batch();
  const disc = (depth, r, h, color) => w.cylinder(0, 0, depth, r, h, color, 0, 1, 24, PI / 2);
  disc(0, 0.44, 0.36, 0x131922);
  disc(0.18, 0.295, 0.034, silver);
  disc(0.204, 0.215, 0.02, ink);
  disc(0.225, 0.123, 0.047, silver);
  for (let i = 0; i < 8; i++)
    w.cylinder(
      0.17 * Math.sin((i * PI) / 4),
      0.17 * Math.cos((i * PI) / 4),
      0.22,
      0.026,
      0.028,
      white,
      0,
      1,
      8,
      PI / 2,
    );
  const group = w.build(body, x, 0.44, z);
  group.userData.radius = 0.44;
  return group;
}

const sides = [-1, 1],
  graphite = 0x273744,
  rubber = 0x0a151f,
  panel = 0x344655,
  glow = 0xf2fcff;
const entrances = [
  [-0.86, 1.18],
  [3.395, 0.89],
];
const wheels = [-2.45, 2.45];

// The end caps wrap past the glass into the side pillars. Use the same
// sections for the lamps, bumpers and windshield so there are no seams.
function shell(b, route, distant, seated) {
  const { color } = route;
  const cap = (dir, lo, hi, paint, mode = 0, key = '') => {
    const rim = [
      [3.84, 1.19],
      [3.939, 1.17],
      [4.022, 1.113],
      [4.075, 1.035],
      [4.094, 0.931],
      [4.118, 0.49],
      [4.128, 0],
    ];
    b.surface(
      12,
      1,
      (u, v, i) => {
        const [x, z] = rim[6 - Math.abs(i - 6)];
        const y = lo + (hi - lo) * v;
        return [
          dir * (x - (dir > 0 ? (0.052 * Math.max(0, y - 1.24) * (x - 3.84)) / 0.288 : 0)),
          y,
          Math.sign(i - 6) * z,
        ];
      },
      paint,
      mode,
      key,
      dir > 0,
    );
  };
  const glazing = (fn) => {
    if (distant) fn(0x233e52, '');
    else if (!seated) fn(white, 'tint');
  };
  b.box(0, 0.486, 0.133, 7.78, 0.4, 1.32, rubber);
  b.box(0, 0.726, 0.246, 7.94, 0.16, 1.84, panel);
  b.box(0, 0.795, 0.237, 7.885, 0.035, 1.811, 0x515d69);
  trim(b, 0, 2.856, 0, 8.042, 0.481, 2.362, ink);
  b.box(0, 2.685, 0, 8.056, 0.149, 2.321, ink);
  b.box(0, 0.551, 0.39, 8.063, 0.46, 1.456, ink);
  trim(b, 0, 3.06, 0, 7.923, 0.165, 2.34, white, 2);
  for (const s of sides) {
    cap(s, 0.299, 0.446, rubber);
    cap(s, 0.446, 0.889, color);
    cap(s, 0.889, 1.12, white, 2);
    cap(s, 1.12, 1.271, ink);
    if (s < 0) cap(s, 1.271, 1.868, ink);
    glazing((c, key) => cap(s, s > 0 ? 1.271 : 1.868, 2.603, c, 0, key));
    cap(s, 2.603, 3.023, ink);
    cap(s, 3.023, 3.104, color);
    const signX = s > 0 ? 4.065 : -4.142;
    b.box(signX, 2.811, 0, 0.062, 0.388, 1.95, rubber);
    b.face(signX + 0.033 * s, 2.811, 0, 1.87, 0.342, sign(route, false), white, 1, 0, (s * PI) / 2);

    const z = 1.153 * s;
    b.box(0, 3.062, z, 7.69, 0.086, 0.08, color, 2);
    b.box(0, 2.835, z, 7.681, 0.378, 0.076, ink);
    for (const x of [-3.817, 3.817]) b.box(x, 1.982, z, 0.082, 1.64, 0.092, ink);
    // Open wheel arches. The actual tyres rotate independently underneath.
    for (const x of wheels) {
      const arch = (u, r) => [x - r * Math.cos(u * PI), 0.44 + r * Math.sin(u * PI), s * 1.195];
      b.surface(
        14,
        1,
        (u, v) => {
          const [X, Y] = arch(u, 0.496);
          return [X, v ? 1.04 : Y, s * 1.187];
        },
        color,
        0,
        '',
        s < 0,
      );
      const lip = Array.from({ length: 15 }, (_, i) => arch(i / 14, 0.493));
      b.tube(lip, 0.028, rubber);
      if (!distant) {
        trim(b, x, 0.898, 0.896 * s, 1.026, 0.234, 0.516, panel);
        b.box(x, 0.631, 0.748 * s, 0.964, 0.591, 0.072, rubber);
      } else b.cylinder(x, 0.44, s, 0.44, 0.356, ink, 0, 1, 14, PI / 2);
    }
    const runs =
      s > 0
        ? [[-3.84, 3.84]]
        : [
            [-3.84, -1.45],
            [-0.27, 2.95],
          ];
    for (const [l, r] of runs) {
      const w = r - l,
        x = (l + r) / 2;
      for (const [a, c] of [
        [-3.84, -2.946],
        [-1.954, 1.954],
        [2.946, 3.84],
      ]) {
        const start = Math.max(a, l),
          end = Math.min(r, c);
        if (end - start < 0.01) continue;
        const u = (start + end) / 2;
        b.box(u, 0.666, z, end - start, 0.748, 0.068, color);
        b.box(u, 0.323, z, end - start, 0.076, 0.079, ink);
        if (!distant) {
          b.box(u, 0.438, s * 1.191, end - start, 0.029, 0.011, silver, 3);
          b.box(u, 0.667, s * 1.194, 0.095, 0.037, 0.012, 0xff9624, 1);
          if (end - start > 1.2)
            for (const sign of sides)
              b.box(u + sign * (end - start) * 0.32, 0.717, s * 1.191, 0.008, 0.534, 0.009, ink);
        }
      }
      b.box(x, 1.184, z, w, 0.288, 0.07, white, 2);
      b.box(x, 1.371, z, w, 0.103, 0.082, rubber);
      glazing((c, key) => b.face(x, 2.032, z, w, 1.254, key || '', c, 0, 0, s > 0 ? 0 : PI));
      b.box(x, 2.449, z, w, 0.04, 0.067, ink);
      if (s < 0) b.box(x, 0.574, -0.914, w, 0.463, 0.504, panel);
      if (!distant) {
        b.box(x, 1.208, s * 1.193, w, 0.033, 0.01, color);
        b.box(x, 1.101, s * 1.096, w, 0.529, 0.082, 0xbccad0);
        b.box(x, 1.37, s * 1.073, w, 0.048, 0.114, panel);
      }
    }
    for (const x of s < 0
      ? [-2.783, -1.446, -0.257, 1.31, 2.937]
      : [-2.783, -1.446, -0.257, 1.31, 2.475, 3.216])
      b.box(x, 2.024, z, 0.091, 1.313, 0.087, ink);
    // Diagonal route-colour sweep across the rear quarter.
    for (const [l, r, c] of [
      [-3.84, -3.61, color],
      [-3.61, -3.473, white],
      [-3.473, -3.39, color],
    ]) {
      b.surface(1, 1, (u, v) => [l + u * (r - l) + v * 0.58, 1.04 + v * 1.627, s * 1.202], c, 2, '', s < 0);
    }
    if (!distant) {
      for (const x of [-3.45, -1.48, 0.54, 2.498, 3.576])
        trim(b, x, 2.983, s * 1.195, 0.128, 0.041, 0.021, 0xffb043, 1);
      for (let i = 0; i < 7; i++) b.box(-3.397, 0.564 + i * 0.062, s * 1.197, 0.662, 0.034, 0.019, rubber);
    }
  }
  b.face(0.43, 2.817, -1.198, 1.739, 0.309, sign(route, false), white, 1, 0, PI);
  trim(b, -0.673, 3.186, 0, 3.79, 0.269, 1.719, 0xc5d2d6);
  if (distant) {
    for (const [x, w] of entrances) b.box(x, 1.473, -1.162, w, 2.357, 0.085, ink);
    return;
  }
  // Roof-mounted condenser, fan guards and access hatch.
  for (const x of [-1.639, -0.587, 0.459]) {
    b.cylinder(x, 3.323, 0, 0.415, 0.021, ink, 0, 1, 24);
    b.cylinder(x, 3.34, 0, 0.071, 0.028, silver);
    for (let i = -4; i <= 4; i++) {
      const r = Math.sqrt(0.415 ** 2 - (0.088 * i) ** 2);
      b.bar([x - r, 3.348, 0.088 * i], [x + r, 3.348, 0.088 * i], 0.012, silver);
    }
  }
  trim(b, 2.338, 3.138, 0, 0.911, 0.087, 1.043, silver);
  trim(b, 2.338, 3.186, 0, 0.742, 0.03, 0.866, ink);
  b.shade(0, 0.032, 0, 8.285, 2.43);
}

function busTrim(b, brakes, route, distant) {
  const color = route.color;
  for (const s of sides) {
    trim(b, 4.111, 0.832, 0.834 * s, 0.089, 0.338, 0.405, rubber);
    trim(b, 4.153, 0.89, 0.831 * s, 0.037, 0.114, 0.346, glow, 1);
    trim(b, -4.097, 1.186, s * 0.99, 0.087, 0.916, 0.172, rubber);
    trim(b, -4.142, 1.225, s * 0.99, 0.031, 0.687, 0.127, 0xaf182c, 1);
    if (distant) continue;
    const z = s * 0.826;
    for (const offset of [-0.083, 0.083]) {
      b.cylinder(4.177, 0.878, z + offset, 0.066, 0.021, silver, 3, 1, 16, 0, PI / 2);
      b.cylinder(4.189, 0.878, z + offset, 0.048, 0.012, 0xfffbdb, 1, 1, 16, 0, PI / 2);
    }
    trim(b, 4.16, 0.743, z, 0.04, 0.038, 0.302, 0xffab2c, 1);
    trim(b, 4.161, 0.984, z, 0.039, 0.031, 0.366, glow, 1);
    trim(b, 4.136, 0.552, z, 0.022, 0.06, 0.148, glow, 1);
    trim(b, -4.165, 1.153, s * 0.99, 0.028, 0.107, 0.126, 0xffab2c, 1);
    trim(b, -4.165, 0.922, s * 0.99, 0.028, 0.085, 0.12, glow, 1);
    brakes.box(-4.17, 1.438, 0.99 * s, 0.017, 0.243, 0.104, 0xff3521, 1);
    trim(b, -4.094, 2.947, 0.991 * s, 0.035, 0.063, 0.133, 0xe21c1a, 1);

    b.tube(
      [
        [3.805, 2.747, s * 1.173],
        [4.139, 2.77, s * 1.233],
        [4.549, 2.661, s * 1.229],
        [4.549, 2.457, s * 1.229],
      ],
      0.033,
      rubber,
      0,
      8,
    );
    trim(b, 4.549, 2.309, s * 1.229, 0.144, 0.57, 0.278, ink);
    trim(b, 4.585, 2.315, s * 1.229, 0.102, 0.516, 0.244, color, 2);
    trim(b, 4.476, 2.36, s * 1.229, 0.023, 0.374, 0.224, silver, 3);
    trim(b, 4.469, 2.147, s * 1.229, 0.023, 0.103, 0.224, silver, 3, -0.113);
    trim(b, 4.643, 2.32, s * 1.229, 0.016, 0.038, 0.227, 0xffaf39, 1);
    // Paired parallel-arm wipers rest below the driver's sight line.
    for (const offset of [0, 0.061])
      b.bar([4.147, 1.226, s * 0.502 + offset], [4.152, 1.429, s * 0.502 + offset + 0.156], 0.014, ink);
    b.bar([4.15, 1.386, s * 0.502 - 0.342], [4.15, 1.447, s * 0.502 + 0.464], 0.022, rubber);
  }
  trim(b, 4.117, 0.805, 0, 0.069, 0.235, 1.279, ink);
  if (!distant) {
    // Line badges on the curb and traffic sides, clear of doors and axles.
    for (const side of sides) {
      const center = side < 0 ? 0.873 : -0.196;
      const badge = canvasMap('unit-line-' + route.number, 480, 90, (ctx) => {
        ctx.lineWidth = 7;
        ctx.strokeStyle = '#eefff8';
        ctx.beginPath();
        ctx.moveTo(18, 62);
        ctx.lineTo(105, 62);
        ctx.lineTo(148, 28);
        ctx.lineTo(207, 28);
        ctx.lineTo(247, 62);
        ctx.lineTo(303, 62);
        ctx.stroke();
        for (const [x, y] of [
          [42, 62],
          [149, 28],
          [207, 28],
          [286, 62],
        ]) {
          ctx.beginPath();
          ctx.arc(x, y, 9, 0, 2 * PI);
          ctx.fillStyle = '#ffcb46';
          ctx.fill();
          ctx.stroke();
        }
        ctx.font = 'italic bold 75px Arial';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(route.number, 321, 73);
      });
      b.face(center, 0.831, side * 1.197, 1.555, 0.282, badge, white, 0, 0, side > 0 ? 0 : PI);
    }
  }
  trim(b, 4.12, 0.487, 0, 0.063, 0.136, 1.414, rubber);
  if (distant) return;
  for (const y of [0.758, 0.806, 0.854]) trim(b, 4.153, y, 0, 0.019, 0.013, 1.206, 0x7c949d, 3);
  b.cylinder(4.172, 0.83, 0, 0.116, 0.024, silver, 3, 1, 20, 0, PI / 2);
  b.cylinder(4.189, 0.83, 0, 0.091, 0.025, color, 2, 1, 20, 0, PI / 2);
  for (const s of sides) b.bar([4.21, 0.874, -0.062 * s], [4.21, 0.811, 0], 0.018, white, 1);
  for (let i = 0; i < 10; i++) trim(b, -4.129, 1.31 + i * 0.052, 0, 0.041, 0.023, 1.672, 0x465665);
  trim(b, -4.133, 0.86, 0, 0.052, 0.455, 1.632, route.color, 2);
  for (let i = 0; i < 5; i++) trim(b, -4.161, 0.698 + 0.057 * i, 0, 0.022, 0.028, 1.377, ink);
  brakes.box(-4.15, 2.566, 0, 0.042, 0.061, 0.75, 0xff2927, 1);
  for (const s of sides) {
    const key = canvasMap('unit-bus-' + route.number, 256, 64, (g) => {
      g.fillStyle = '#ffc53e';
      g.fillRect(0, 0, 256, 64);
      g.fillStyle = '#152638';
      g.font = 'bold 57px Arial';
      g.textAlign = 'center';
      g.fillText('HC ' + route.number, 128, 52);
    });
    b.face(4.165 * s, 0.545, 0, 0.39, 0.096, key, white, 0, 0, (PI / 2) * s);
  }
}

function entrySteps(b, route) {
  for (const [x, w] of entrances) {
    b.box(x, 0.288, -0.904, w, 0.103, 0.566, rubber);
    for (let i = 0; i < 3; i++) {
      const y = 0.356 + 0.152 * i,
        z = -1.105 + 0.179 * i;
      b.box(x, y, z, w, 0.096, 0.193, panel);
      b.box(x, y + 0.052, z - 0.062, w, 0.017, 0.042, rail, 1);
      b.box(x, y + 0.111, z + 0.083, w, 0.143, 0.026, ink);
    }
    b.box(x, 0.81, -0.653, w, 0.03, 0.04, rail, 1);
    for (const s of sides) {
      const X = x + (s * w) / 2;
      b.box(X, 1.479, -1.145, 0.081, 2.366, 0.109, rubber);
      b.box(X, 0.555, -0.939, 0.043, 0.511, 0.499, ink);
      b.tube(
        [
          [X, 0.68, -1.022],
          [X, 1.243, -1.022],
          [X, 1.406, -0.85],
          [X, 2.628, -0.85],
        ],
        0.022,
        rail,
        0,
        8,
      );
    }
    trim(b, x, 2.667, -1.008, w + 0.113, 0.114, 0.272, route.color);
    trim(b, x, 2.606, -1.003, w * 0.72, 0.022, 0.066, glow, 1);
  }
}

function doors(body, route, seated) {
  const leaves = [];
  for (const [x, w] of entrances) {
    for (const side of sides) {
      const b = new Batch();
      const u = (-side * w) / 4;
      for (const x of [u - w / 4 + 0.026, u + w / 4 - 0.026]) b.box(x, 1.478, 0, 0.052, 2.291, 0.063, rubber);
      for (const [y, h] of [
        [0.491, 0.314],
        [1.241, 0.133],
        [2.555, 0.168],
      ])
        b.box(u, y, 0, w / 2, h, 0.062, ink);
      b.box(u, 0.477, -0.034, w / 2 - 0.021, 0.164, 0.016, route.color, 2);
      b.box(u, 0.603, -0.035, w / 2 - 0.052, 0.024, 0.014, rail, 1);
      if (!seated) b.face(u, 1.536, 0, w / 2 - 0.067, 1.882, 'tint');
      for (const s of sides) b.box(u, 1.243, s * 0.034, w / 2 - 0.04, 0.018, 0.012, rail, 1);
      b.bar([u, 0.768, 0.048], [u, 1.151, 0.048], 0.016, rail);
      leaves.push({ leaf: b.build(body, x + (side * w) / 2, 0, -1.188), side });
    }
  }
  let open;
  return (car, tick, delta) => {
    // Close before an AI departure (0.41 seconds at 30 ticks per second).
    const waiting = car.ai
      ? car.waitUntil > tick + 13
      : car.driver &&
        car.floor === 'G' &&
        route.stops.some((stop) => Math.hypot(car.x - stop.x, car.z - stop.z) < 9);
    const target = Math.abs(car.v) < 0.25 && waiting ? 1 : 0;
    if (open === target) return;
    open =
      open == null
        ? target
        : open + Math.sign(target - open) * Math.min(Math.abs(target - open), delta * 2.45);
    for (const { leaf, side } of leaves) leaf.rotation.y = side * 1.48 * (open * open * (3 - 2 * open));
  };
}

function seat(b, x, z, color, driver = false) {
  const fabric = driver ? 0x254257 : 0x256482;
  const width = driver ? 0.559 : 0.548;
  b.box(x, 0.991, z, 0.25, 0.369, 0.324, panel);
  trim(b, x, 1.163, z, 0.579, 0.082, width, panel);
  trim(b, x + 0.021, 1.231, z, 0.535, 0.129, width - 0.018, fabric);
  trim(b, x - 0.243, 1.577, z, 0.14, 0.793, width, ink, 0, 0.103);
  trim(b, x - 0.173, 1.581, z, 0.101, 0.661, width - 0.081, fabric, 0, 0.103);
  trim(b, x - 0.245, 1.848, z, 0.133, 0.151, width - 0.047, color, 0, 0.103);
  for (const s of sides)
    trim(b, x - 0.184, 1.501, z + s * (width / 2 - 0.047), 0.119, 0.497, 0.068, color, 0, 0.103);
  if (driver) {
    trim(b, x - 0.287, 2.005, z, 0.124, 0.209, 0.411, ink);
    return;
  }
  const weave = canvasMap('unit-transit-fabric', 128, 192, (g) => {
    g.fillStyle = '#225275';
    g.fillRect(0, 0, 128, 192);
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 14; j++) {
        g.fillStyle = ['#287599', '#408da2', '#1c4468', '#6bb7ba'][(i * 3 + j * 5) % 4];
        g.beginPath();
        const X = 14 * i + (j % 2) * 7,
          Y = j * 14;
        g.moveTo(X, Y);
        g.lineTo(X + 6, Y + 4);
        g.lineTo(X + 6, Y + 8);
        g.lineTo(X, Y + 4);
        g.fill();
      }
  });
  b.face(x - 0.118, 1.544, z, 0.328, 0.444, weave, white, 0, -0.103, PI / 2);
  // Recessed pocket, seat pull and aisle armrest.
  trim(b, x - 0.317, 1.445, z, 0.043, 0.254, 0.394, panel, 0, 0.106);
  trim(b, x - 0.343, 1.542, z, 0.022, 0.041, 0.359, silver);
  b.tube(
    [
      [x - 0.284, 1.914, z - 0.162],
      [x - 0.296, 2.034, z - 0.12],
      [x - 0.296, 2.034, z + 0.12],
      [x - 0.284, 1.914, z + 0.162],
    ],
    0.019,
    rail,
    0,
    8,
  );
  const arm = z - 0.289 * Math.sign(z);
  b.bar([x - 0.14, 1.231, arm], [x - 0.14, 1.476, arm], 0.019, silver);
  trim(b, x + 0.018, 1.465, arm, 0.407, 0.063, 0.063, ink);
}

function saloon(b, route, seated) {
  // Keep a continuous aisle past both stairwells and the front wheel hump.
  b.box(-0.934, 0.797, 0, 5.63, 0.039, 1.212, 0x45505a);
  for (const s of sides) {
    const z = 0.748 * s;
    for (const x of [-3.323, -2.351, -1.396, -0.434, 0.512, 1.44]) {
      if (s < 0 && x > -2 && x < 0) continue;
      seat(b, x, z, route.color);
    }
    b.box(-0.97, 0.824, s * 0.371, 5.626, 0.012, 0.026, rail);
    b.box(-0.18, 2.617, s * 0.732, 7.51, 0.112, 0.814, 0xdfe6e9);
    b.box(-0.12, 2.556, s * 0.782, 7.41, 0.025, 0.132, glow, 1);
    b.bar([-3.74, 2.472, s * 0.451], [2.176, 2.472, s * 0.451], 0.023, rail, 0, 8);
    for (const x of [-2.74, -1.646, 0.074, s > 0 ? 1.876 : 1.031]) {
      b.bar([x, 0.827, s * 0.451], [x, 2.617, s * 0.451], 0.024, rail, 0, 8);
      if (!seated) continue;
      for (const y of [0.896, 2.412]) b.cylinder(x, y, s * 0.451, 0.033, 0.065, ink);
      trim(b, x, 1.586, s * 0.451, 0.085, 0.145, 0.086, graphite);
      trim(b, x, 1.586, s * 0.409, 0.064, 0.071, 0.031, 0xf74429, 1);
    }
    for (const x of [-3.128, -2.331, -1.11, -0.516, 0.459, 1.159, 1.552]) {
      const Z = 0.451 * s;
      b.bar([x, 2.485, Z], [x, 2.326, Z], 0.017, ink);
      b.tube(
        [
          [x, 2.354, Z],
          [x - 0.076, 2.245, Z],
          [x + 0.076, 2.245, Z],
          [x, 2.354, Z],
        ],
        0.014,
        rail,
        0,
        7,
      );
    }
    if (seated) {
      for (let x = -3.501; x < 3.8; x += 0.404) b.box(x, 2.549, s * 0.559, 0.272, 0.016, 0.042, panel);
      for (let x = -3.62; x < 3.6; x += 1.357) b.box(x, 2.592, 0, 0.021, 0.048, 0.712, 0x8ea3b1);
    }
  }
  b.box(-0.08, 2.626, 0, 7.636, 0.085, 0.693, 0xb2c2ca);
  b.box(-3.833, 1.314, 0, 0.289, 1.094, 2.164, panel);
  b.box(-3.838, 1.86, 0, 0.274, 0.089, 2.167, ink);
  for (const x of [-3.832, 3.853]) for (const s of sides) b.box(x, 1.75, s * 1.138, 0.134, 1.864, 0.072, ink);
  // Passenger information and contactless fare reader.
  trim(b, 3.102, 2.434, -0.175, 0.165, 0.261, 1.354, rubber);
  b.face(3.017, 2.434, -0.175, 1.287, 0.227, sign(route, false), white, 1, 0, -PI / 2);
  b.bar([2.776, 0.819, -0.182], [2.776, 1.692, -0.182], 0.025, rail);
  b.tube(
    [
      [2.126, 0.831, -0.182],
      [2.126, 1.417, -0.182],
      [2.776, 1.417, -0.182],
    ],
    0.023,
    rail,
  );
  trim(b, 2.744, 1.626, -0.194, 0.167, 0.308, 0.189, rail);
  trim(b, 2.663, 1.636, -0.194, 0.042, 0.254, 0.168, ink);
  trim(b, 2.638, 1.699, -0.194, 0.02, 0.083, 0.126, 0x60f6bf, 1);
  for (let i = 0; i < 3; i++)
    trim(b, 2.639, 1.559 + 0.017 * i, -0.194, 0.027, 0.008, 0.036 + 0.019 * i, white, 1);
}

function dashboard(b) {
  seat(b, 2.721, 0.572, panel, true);
  trim(b, 3.831, 1.197, 0, 0.344, 0.694, 2.178, ink);
  trim(b, 3.634, 1.161, 0.519, 0.713, 0.646, 1.118, panel);
  trim(b, 3.654, 1.511, 0.478, 0.663, 0.116, 1.255, graphite);
  trim(b, 3.607, 1.679, 0.554, 0.376, 0.292, 0.859, ink);
  trim(b, 3.55, 1.814, 0.55, 0.369, 0.066, 0.829, rubber);
  trim(b, 3.429, 1.684, 0.557, 0.062, 0.228, 0.733, panel);
  trim(b, 3.391, 1.688, 0.557, 0.027, 0.207, 0.693, rubber);
  trim(b, 3.277, 1.52, 0.57, 0.275, 0.145, 0.244, ink);
  for (const s of sides) {
    b.bar([3.169, 1.543, 0.573], [3.185, 1.606, 0.57 + s * 0.275], 0.014, graphite);
    trim(b, 3.183, 1.607, 0.57 + s * 0.275, 0.057, 0.038, 0.102, rubber);
    trim(b, 3.408, 1.623, 0.569 + 0.404 * s, 0.098, 0.172, 0.083, ink);
    for (let i = 0; i < 3; i++)
      trim(b, 3.356, 1.58 + 0.042 * i, 0.569 + 0.404 * s, 0.022, 0.026, 0.053, i === 0 ? rail : 0x8cabb8, 1);
  }
  trim(b, 3.472, 1.53, -0.143, 0.281, 0.147, 0.476, ink);
  for (let i = 0; i < 8; i++) {
    const z = -0.317 + 0.051 * i;
    trim(b, 3.373, 1.617, z, 0.095, 0.039, 0.039, i === 2 ? 0xb72c24 : graphite, 0, -0.25);
    trim(b, 3.351, 1.644, z, 0.018, 0.012, 0.024, i === 2 ? 0xff5835 : i < 4 ? rail : 0x67e5dc, 1);
  }
  trim(b, 3.558, 1.736, -0.119, 0.123, 0.274, 0.416, ink);
  trim(b, 3.87, 1.477, -0.724, 0.275, 0.107, 0.614, graphite);
  for (let i = 0; i < 8; i++) b.box(3.846, 1.536, -0.981 + i * 0.071, 0.135, 0.012, 0.032, rubber);
}

function driverWheel(body) {
  const b = new Batch();
  b.shape(new T.TorusGeometry(0.241, 0.022, 8, 36), 0, 0, 0, 1, 1, 1, rubber, 0, '', 0, PI / 2);
  for (const s of sides) {
    b.bar([0, -0.019, 0.058 * s], [0, 0.019, 0.232 * s], 0.034, ink, 0, 10);
    b.bar([-0.022, -0.058, 0.039 * s], [-0.015, -0.224, 0.047 * s], 0.016, silver, 3);
    trim(b, -0.024, 0, 0.126 * s, 0.039, 0.069, 0.096, graphite);
    for (let i = 0; i < 3; i++) trim(b, -0.043, 0.017 * i - 0.017, 0.127 * s, 0.012, 0.01, 0.047, silver);
  }
  trim(b, 0, 0, 0, 0.111, 0.154, 0.202, ink);
  b.cylinder(-0.064, 0, 0, 0.044, 0.017, silver, 3, 1, 16, 0, PI / 2);
  b.cylinder(-0.076, 0, 0, 0.033, 0.017, 0x008c88, 2, 1, 16, 0, PI / 2);
  for (const s of sides) b.bar([-0.088, 0.017, -0.022 * s], [-0.088, -0.007, 0], 0.006, white, 1);
  const mount = new T.Group();
  body.add(mount);
  mount.position.set(3.112, 1.557, 0.572);
  mount.rotation.z = -1.214;
  return b.build(mount);
}

function cluster(ctx, car) {
  const { speed, rpm, gear } = instruments(car);
  const cyan = '#59efe4';
  for (const [x, reading, max, unit] of [
    [124, speed, 120, 'km/h'],
    [674, rpm / 1000, 8, '×1000'],
  ]) {
    ctx.save();
    ctx.translate(x, 124);
    for (let i = 0; i <= 40; i++) {
      const angle = -2.31 + (i * 4.62) / 40;
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = i > 33 ? '#ff6d38' : i / 40 <= reading / max ? cyan : '#476578';
      ctx.fillRect(-4, -109, 8, i % 5 ? 14 : 25);
      ctx.restore();
    }
    readout(ctx, unit, 0, 69, 21, cyan);
    readout(ctx, max === 8 ? reading.toFixed(1) : Math.round(reading), 0, 1, 60);
    ctx.rotate(-2.31 + (4.62 * reading) / max);
    ctx.fillStyle = '#ffb749';
    ctx.fillRect(-4, -113, 8, 46);
    ctx.restore();
  }
  readout(ctx, gearText(gear), 400, 81, 74, cyan);
  readout(ctx, lines[car.line].number, 400, 146, 35);
  for (const x of [279, 521]) {
    ctx.fillStyle = car.braking ? '#ff594b' : cyan;
    ctx.fillRect(x - 7, 73, 14, 94);
  }
}

function schedule(ctx, car) {
  const route = lines[car.line];
  const idx = car.stop;
  const next = route.stops[idx];
  ctx.fillStyle = '#' + route.color.toString(16).padStart(6, '0');
  ctx.fillRect(0, 0, 400, 77);
  readout(ctx, route.number, 200, 42, 52);
  readout(ctx, next.name === 'prison' ? '4227' : next.name.toUpperCase(), 200, 131, 46);
  readout(ctx, Math.round(Math.hypot(next.x - car.x, next.z - car.z)) + ' m', 200, 202, 43, '#69fff6');
}

export function cityBus(scene, car, distant, seated, passenger) {
  const route = lines[car.line];
  const b = new Batch(),
    brakes = new Batch();
  shell(b, route, distant, seated);
  busTrim(b, brakes, route, distant);
  if (distant) {
    const body = b.build(scene);
    body.userData.bus = true;
    return body;
  }
  entrySteps(b, route);
  saloon(b, route, seated);
  dashboard(b);
  const body = b.build(scene);
  body.userData.wheels = [];
  for (const side of sides) for (const x of wheels) body.userData.wheels.push(heavyWheel(body, x, side));
  body.userData.brake = brakes.build(body);
  const openDoors = doors(body, route, seated);
  const steering = driverWheel(body), turned = {};
  if ((car.ai || car.driver || car.slain !== undefined) && (!seated || passenger)) {
    const pilot = (body.userData.pilot = seatedPerson(body, 2.705, 1.344, 0.572, 0x386084));
    pilot.userData.hip = pilot.position.clone();
  }
  if (car.passenger && !passenger) seatedPerson(body, 1.442, 1.344, -0.748, 0xb83f31, true);
  let gauges, guide;
  body.userData.updateBus = (item, tick, delta) => {
    openDoors(item, tick, delta);
    steering.rotation.x = glide(turned, -(item.steer || 0) * 3, delta, wheelTurn);
    gauges?.update(item, tick);
    guide?.update(item, tick);
  };
  if (seated) {
    const head = new T.Euler();
    const mirror = rearMonitor(body, new T.Vector3(-4.18, 2.28, 0));
    for (const s of sides) {
      const shape = new T.PlaneGeometry(0.214, 0.349);
      const uv = shape.attributes.uv;
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, 0.5 - s * 0.213 - (uv.getX(i) - 0.5) * 0.188, 0.47 + (uv.getY(i) - 0.5) * 0.91);
      const pane = new T.Mesh(shape, mirror.glass);
      pane.rotation.y = -PI / 2;
      pane.position.set(4.461, 2.36, s * 1.229);
      body.add(pane);
    }
    gauges = display(body, 3.375, 1.688, 0.557, 0.664, 0.189, 800, 224, cluster);
    guide = display(body, 3.491, 1.736, -0.119, 0.372, 0.223, 400, 244, schedule);
    body.userData.cockpit = {
      update(camera, item, yaw, pitch) {
        // Lean into the aisle when looking back, clear of the headrest.
        const back = Math.max(0, -Math.cos(yaw));
        const z = (passenger ? -0.636 : 0.519) * (1 - back);
        body.localToWorld(
          camera.position.set(passenger ? 1.512 : 2.655, (passenger ? 2.073 : 2.119) + 0.096 * back, z),
        );
        head.set(
          pitch - (passenger ? 0.098 : 0.219),
          -PI / 2 - yaw - (passenger ? 0.171 : 0) * (1 - back),
          0,
          'YXZ',
        );
        camera.quaternion.setFromEuler(head).premultiply(body.quaternion);
      },
      reflect: mirror.render,
      dispose() {
        mirror.dispose();
        gauges.dispose();
        guide.dispose();
      },
    };
  }
  return body;
}

export function steeringWheel(body, x, y, z) {
  const rim = new Batch();
  for (let i = 0; i < 20; i++) {
    const pt = (n) => [0, 0.235 * Math.sin((n * PI) / 10), 0.235 * Math.cos((n * PI) / 10)];
    rim.bar(pt(i), pt(i + 1), 0.024, ink);
    if (i % 5 === 0) rim.bar([0, 0, 0], pt(i), 0.018, silver);
  }
  rim.cylinder(0, 0, 0, 0.077, 0.075, ink, 0, 1, 12, 0, PI / 2);
  const steering = rim.build(body, x, y, z);
  steering.rotation.z = -0.78;
  return steering;
}
