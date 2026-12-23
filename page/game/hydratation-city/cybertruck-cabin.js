// The Cybertruck from the driver's seat: a one-piece dashboard whose pale band
// runs on into the doors, a squared wheel, one large screen, angular seats and a
// glass roof. The real cabin has no gauges, no stalks and no badge.
// Metres from the belt line, +X forward, +Z right.
import * as T from 'three';
import { Batch, canvasMap } from './models.js';
import { trim } from './transport-detail.js';
import { selectedGear } from './drivetrain.js';
import { navigation } from './tesla-cabin.js';
import { mirror, mirrorPoint } from './pickup.js';

const { PI, abs, cos, max, min, round, sign, sin } = Math,
  sides = [-1, 1],
  lit = 1,
  metal = 3;
const black = 0x08090b,
  carbon = 0x15171a,
  suede = 0x2a2c31,
  hide = 0x2e3136,
  lid = 0x4a4d52,
  pale = 0xd4d5d1,
  seam = 0x787c82,
  satin = 0x9aa0a6,
  ember = 0xff7a3a;

// Fine speckles for cloth and paper, and the pierced leather of the seats.
const speckled = (key, base, spread) =>
  canvasMap(key, 256, 256, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9000; i++) {
      const n = sin(i * 12.9898) * 43758.5453, m = sin(i * 78.233) * 24634.6345, a = n - Math.floor(n), c = m - Math.floor(m);
      g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},${spread * (0.4 + 0.6 * a)})`;
      g.fillRect(a * 256, c * 256, 1 + (i % 3 === 0), 1);
    }
  });
const pierced = () =>
  canvasMap('unit-truck-pierced', 64, 64, (g) => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#4c4c4c';
    for (let i = 0; i < 32; i++) {
      g.beginPath();
      g.arc((i % 4) * 16 + (Math.floor(i / 4) % 2 ? 12 : 4), Math.floor(i / 4) * 8 + 4, 2.1, 0, 2 * PI);
      g.fill();
    }
  });

// Like Batch.surface, with a texture repeated over the sheet.
function sheet(b, cols, rows, at, color, key = '', repeat = null, mode = 0) {
  const position = [], uv = [], index = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      position.push(...at(i / cols, j / rows, i, j));
      uv.push(i / cols, j / rows);
      const c = j * (cols + 1) + i;
      if (i && j) index.push(c - cols - 2, c - cols - 1, c, c - cols - 2, c, c - 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  b.shape(g, 0, 0, 0, 1, 1, 1, color, mode, key, 0, 0, 0, repeat && [0, 0, ...repeat]);
}
// A side view, counterclockwise from the right, given a width.
function prism(b, points, from, to, color, mode = 0) {
  const n = points.length;
  points.forEach(([x, y], i) => {
    const [u, h] = points[(i + 1) % n];
    b.surface(1, 1, (a, v) => (v ? [u, h, a ? from : to] : [x, y, a ? from : to]), color, mode);
    if (i && i < n - 1)
      for (const [z, back] of [[to, false], [from, true]])
        b.surface(1, 1, (a, v) => [...(v ? points[i + 1] : a ? points[i] : points[0]), z], color, mode, '', back);
  });
}

// The dashboard in side view. The pale face leans towards the seats.
const band = (f) => [0.632 + 0.058 * f, -0.192 + 0.13 * f];
const halfWidth = (x) => (x < 1.2 ? 0.9 + 0.035 * max(0, (x - 0.7) / 0.5) : 0.935 - 0.04 * ((x - 1.2) / 0.6));
function dashboard(b, wheelZ) {
  const across = (points, color, key, repeat) =>
    sheet(b, 1, points.length - 1, (u, v, i, j) => [...points[j], (i ? 1 : -1) * halfWidth(points[j][0])], color, key, repeat);
  across([[1.1, -0.56], [1.02, -0.47], [0.78, -0.4], [0.715, -0.37], [0.662, -0.226]], carbon);
  across([[0.662, -0.226], [0.65, -0.218], [0.638, -0.207], band(0)], pale);
  across([band(0), band(1)], 0xffffff, speckled('unit-truck-paper', '#dadbd7', 0.05), [7, 0.6]);
  across([band(1), [0.7, -0.058], [0.706, -0.052], [0.706, -0.02]], black);
  across([[0.706, -0.02], [0.664, -0.019], [0.65, -0.012], [0.648, -0.002], [0.658, 0.008], [0.69, 0.016]], suede);
  across([[0.69, 0.016], [0.86, 0.034], [1.2, 0.086], [1.8, 0.168]], 0xffffff, speckled('unit-truck-suede', '#212327', 0.055), [14, 9]);
  // Stitching along the lip and the thin lamp below it.
  for (let i = 0; i < 120; i++) b.box(0.672, 0.0125, -0.885 + i * 0.01487, 0.0016, 0.0016, 0.008, seam, 0, '', null, 0, 0, 0.24);
  b.box(0.699, -0.0475, 0, 0.006, 0.0055, 1.79, ember, lit);
  // Slot of the air outlets, behind the lamp.
  for (const s of sides) b.box(0.704, -0.033, s * 0.47, 0.004, 0.012, 0.62, 0x2c2f33);
  // Dark cut-out around the steering column.
  const on = (dz, f) => {
    const [x, y] = band(f);
    return [x - 0.003, y, wheelZ + dz];
  };
  for (const [low, high, l, r, l2, r2] of [[-0.14, 0.72, -0.145, 0.17, -0.1, 0.115]])
    b.surface(1, 1, (u, v) => on(v ? (u ? r2 : l2) : u ? r : l, v ? high : low), black);
  b.bar([0.412, -0.098, wheelZ], [0.72, -0.176, wheelZ], 0.042, black, 0, 20);
  prism(b, [[0.47, -0.156], [0.74, -0.232], [0.74, -0.116], [0.47, -0.066]], wheelZ - 0.062, wheelZ + 0.062, carbon);
  // Glovebox seam, footwell wall and pedals.
  for (const [x, y] of [[0.672, -0.262], [0.706, -0.352]]) b.bar([x, y, -sign(wheelZ) * 0.2], [x, y, -sign(wheelZ) * 0.8], 0.0025, black, 0, 4);
  b.box(1.14, -0.3, 0, 0.05, 0.62, 1.76, black);
  for (const s of sides) b.box(0.9, -0.385, s * 0.885, 0.58, 0.4, 0.04, black);
  for (const [z, w, h] of [[0.13, 0.062, 0.17], [-0.04, 0.12, 0.085]]) {
    const at = wheelZ + z;
    b.box(0.98, -0.41, at, 0.014, h, w, satin, metal, '', null, 0, 0, -0.5);
    for (let i = -2; i <= 2; i++) b.box(0.972 + i * 0.4 * h * 0.12, -0.41 + i * h * 0.17, at, 0.012, h * 0.06, w * 0.8, black, 0, '', null, 0, 0, -0.5);
    b.bar([0.99, -0.39, at], [1.1, -0.28, at], 0.012, black);
  }
}

function doors(b) {
  const lean = -0.035;
  for (const s of sides) {
    // Dark cap along the glass, then the band of the dashboard carried on.
    b.box(0.3, -0.004, s * 0.923, 2.9, 0.034, 0.142, suede, 0, '', null, 0, 0, lean);
    for (const [from, to] of [[-0.15, 0.66], [-1.12, -0.29]]) {
      const x = (from + to) / 2, w = to - from, front = to > 0;
      sheet(b, 1, 1, (u, v) => [s * (u - 0.5) * w * -1 + x, -0.196 + v * 0.17 - (s * (u - 0.5) * w * -1 + x) * 0.02, s * (0.862 - 0.012 * v)], 0xffffff,
        speckled('unit-truck-paper'), [w * 4, 0.7]);
      // Arm rest with the window switches, over a dark lower half.
      prism(b, [[from + 0.02, -0.255], [to - 0.1, -0.268], [to - 0.02, -0.215], [to - 0.09, -0.2], [from + 0.02, -0.19]],
        ...(s < 0 ? [-0.88, -0.742] : [0.742, 0.88]), carbon);
      b.box(x - 0.1, -0.193, s * 0.802, w * 0.55, 0.012, 0.1, suede);
      for (let i = 0; i < (front ? 4 : 1); i++) {
        b.box(to - 0.27 + (i % 2) * 0.058, -0.192, s * (0.785 + 0.036 * (i > 1)), 0.045, 0.012, 0.026, black);
        b.box(to - 0.27 + (i % 2) * 0.058, -0.185, s * (0.785 + 0.036 * (i > 1)), 0.03, 0.002, 0.004, seam);
      }
      b.box(x, -0.395, s * 0.872, w, 0.3, 0.026, carbon);
      prism(b, [[from + 0.04, -0.53], [to - 0.16, -0.53], [to - 0.06, -0.4], [from + 0.04, -0.4]], ...(s < 0 ? [-0.86, -0.8] : [0.8, 0.86]), black);
      if (front) {
        prism(b, [[to - 0.24, -0.39], [to - 0.03, -0.39], [to - 0.05, -0.275], [to - 0.15, -0.275]], ...(s < 0 ? [-0.86, -0.847] : [0.847, 0.86]), 0x2f3237);
        for (let i = 0; i < 6; i++) b.box(to - 0.115, -0.375 + i * 0.017, s * 0.845, 0.13 - i * 0.011, 0.003, 0.004, black);
      }
    }
    // Pillars, belt anchors and the lining along the edge of the roof.
    b.bar([-0.205, -0.03, s * 0.915], [-0.215, 0.575, s * 0.772], 0.05, suede, 0, 10);
    b.box(-0.18, 0.41, s * 0.785, 0.03, 0.13, 0.045, black, 0, '', null, -s * 0.23);
    b.bar([-0.2, 0.37, s * 0.775], [-0.3, -0.36, s * 0.72], 0.008, black, 0, 4);
    b.box(-0.22, -0.3, s * 0.872, 0.16, 0.62, 0.05, carbon);
    b.bar([-1.16, -0.03, s * 0.93], [-1.2, 0.35, s * 0.8], 0.06, suede, 0, 10);
    const eaves = [[-1.24, 0.385, 0.815], [0.1, 0.667, 0.71], [1.79, 0.158, 0.87]].map(([x, y, z]) => [x, y, s * z]);
    b.tube(eaves, 0.04, suede, 0, 10);
    b.bar([1.075, -0.03, s * 0.925], [1.075, 0.345, s * 0.79], 0.03, suede, 0, 8);
    b.ball(1.05, 0.05, s * 0.89, 0.012, 0.03, 0.03, black);
  }
}

// Suede lining around the glass roof, visors, lamps and the drive selector.
function ceiling(b) {
  const slope = (x) => (x > 0.1 ? 0.71 - (x - 0.1) * 0.3035 : 0.71 + (x - 0.1) * 0.2152);
  const lining = (points) =>
    sheet(b, 1, points.length - 1, (u, v, i, j) => [points[j], slope(points[j]) - 0.034, (i ? 1 : -1) * 0.73], 0xffffff, speckled('unit-truck-suede'), [6, 3]);
  lining([0.36, 0.1, -0.17]);
  lining([-1.08, -1.24]);
  for (const x of [0.36, -0.17, -1.08]) b.bar([x, slope(x) - 0.03, -0.74], [x, slope(x) - 0.03, 0.74], 0.013, suede, 0, 8);
  const tilt = -0.295;
  for (const s of sides) {
    b.box(0.445, slope(0.445) - 0.026, s * 0.4, 0.15, 0.014, 0.46, suede, 0, '', null, 0, 0, tilt);
    b.box(0.38, slope(0.38) - 0.045, s * 0.4, 0.014, 0.004, 0.09, seam, 0, '', null, 0, 0, tilt);
    b.box(-0.03, slope(-0.03) - 0.041, s * 0.33, 0.2, 0.008, 0.014, 0xd9d4c5, 0, '', null, 0, 0, 0.212);
  }
  trim(b, 0.27, slope(0.27) - 0.05, 0, 0.17, 0.034, 0.2, black, 0, tilt);
  const selector = canvasMap('truck-selector', 384, 96, (g) => {
    g.fillStyle = '#08090b';
    g.fillRect(0, 0, 384, 96);
    g.fillStyle = '#d7dbe0';
    g.font = 'bold 46px Arial';
    g.textAlign = 'center';
    ['P', 'R', 'N', 'D'].forEach((c, i) => g.fillText(c, 60 + i * 88, 64));
  });
  b.face(0.182, slope(0.27) - 0.044, 0, 0.15, 0.036, selector, 0xffffff, lit, 0.55, -PI / 2);
}

// A closed skin over rings of points: [depth, height] and half a width each.
function skin(b, rings, color) {
  const n = rings[0].length;
  sheet(b, n, rings.length - 1, (u, v, i, j) => rings[j][i % n], color);
  for (const [ring, back] of [[rings[0], true], [rings.at(-1), false]])
    for (let i = 1; i < n - 1; i++) b.surface(1, 1, (u, v) => (v ? ring[i + 1] : u ? ring[i] : ring[0]), color, 0, '', back);
}
function seat(b, z, withHead) {
  // Up the back: t runs from the hips to the shoulders, d towards the wheel.
  const back = (t, d, w) => [-0.185 - 0.205 * t + 0.934 * d, -0.35 + 0.555 * t + 0.357 * d, z + w];
  const ring = (t, w, bolster, core, rear) =>
    [[-0.5, -rear], [-0.9, -rear * 0.72], [-1, 0], [-0.97, bolster * 0.8], [-0.84, bolster], [-0.62, core], [0, core - 0.008],
      [0.62, core], [0.84, bolster], [0.97, bolster * 0.8], [1, 0], [0.9, -rear * 0.72], [0.5, -rear]].map(([k, d]) => back(t, d, k * w));
  skin(b, [
    ring(0, 0.236, 0.08, 0.04, 0.075), ring(0.12, 0.252, 0.095, 0.042, 0.08), ring(0.36, 0.264, 0.098, 0.044, 0.08), ring(0.6, 0.264, 0.09, 0.044, 0.078),
    ring(0.8, 0.25, 0.066, 0.046, 0.068), ring(0.93, 0.212, 0.052, 0.046, 0.056), ring(1, 0.168, 0.046, 0.044, 0.044),
  ], hide);
  // The head restraint grows out of the shoulders as one folded wedge.
  if (withHead)
    skin(b, [ring(0.95, 0.15, 0.03, 0.03, 0.03), ring(1.04, 0.158, 0.07, 0.05, 0.046), ring(1.16, 0.148, 0.09, 0.062, 0.044), ring(1.3, 0.108, 0.082, 0.07, 0.036), ring(1.37, 0.082, 0.07, 0.064, 0.02)], suede);
  // Pierced panel above a pointed seam, smooth leather below it.
  const point = (u, t) => back(t, 0.0475 - 0.006 * (1 - abs(u)), u * 0.158);
  sheet(b, 6, 6, (u, v) => {
    const k = 1 - 2 * u;
    return point(k, 0.42 + 0.17 * abs(k) + (0.9 - 0.42 - 0.17 * abs(k)) * v);
  }, 0x50555c, pierced(), [9, 11]);
  for (const s of sides) {
    b.bar(point(0, 0.42), point(s, 0.59), 0.003, seam, 0, 5);
    b.tube([0.06, 0.2, 0.42, 0.64, 0.82, 0.94].map((t) => back(t, [0.089, 0.1, 0.1, 0.09, 0.066, 0.053][round(t * 6) > 5 ? 5 : round(t * 5.6)], s * 0.84 * (t > 0.9 ? 0.212 : t > 0.75 ? 0.249 : 0.262))), 0.0028, seam, 0, 5);
  }
  // Cushion with a rolled front edge on a dark frame.
  const slab = (x, w, core, bolster, low) =>
    [[-0.5, low], [-0.94, low + 0.01], [-1, core], [-0.95, core + bolster], [-0.8, core + bolster], [-0.62, core], [0, core - 0.006], [0.62, core], [0.8, core + bolster], [0.95, core + bolster], [1, core], [0.94, low + 0.01], [0.5, low]]
      .map(([k, y]) => [x, y, z - k * w]);
  skin(b, [
    slab(-0.22, 0.24, -0.335, 0.03, -0.43), slab(-0.1, 0.258, -0.336, 0.05, -0.44), slab(0.08, 0.262, -0.33, 0.052, -0.44), slab(0.22, 0.258, -0.322, 0.04, -0.435),
    slab(0.29, 0.248, -0.333, 0.022, -0.42), slab(0.325, 0.232, -0.365, 0.004, -0.4),
  ], hide);
  b.bar([0.02, -0.328, z - 0.16], [0.02, -0.328, z + 0.16], 0.003, seam, 0, 5);
  b.box(0.02, -0.485, z, 0.44, 0.1, 0.38, black);
  for (const s of sides) b.box(0.02, -0.52, z + s * 0.17, 0.62, 0.03, 0.03, 0x33363b);
}

function centreConsole(b) {
  // Padded lid, a sloping tray and an open front above the flat floor.
  prism(b, [[-0.44, -0.54], [0.16, -0.54], [0.47, -0.43], [0.56, -0.335], [0.545, -0.295], [0.17, -0.232], [-0.44, -0.205]], -0.165, 0.165, carbon);
  trim(b, -0.13, -0.186, 0, 0.58, 0.054, 0.338, lid, 0, 0.015);
  b.box(0.163, -0.206, 0, 0.012, 0.03, 0.3, black);
  const deck = (x) => -0.232 - (x - 0.17) * 0.168;
  for (const s of sides) {
    b.bar([0.17, deck(0.17) + 0.004, s * 0.16], [0.548, deck(0.548) + 0.004, s * 0.16], 0.005, 0x3a3d42, 0, 6);
    // Six-sided cup holders and two sloping phone rests.
    b.cylinder(0.245, deck(0.245) + 0.001, s * 0.073, 0.056, 0.01, 0x3a3d42, 0, 1, 6);
    b.cylinder(0.245, deck(0.245) + 0.004, s * 0.073, 0.047, 0.01, black, 0, 0.9, 6);
    b.box(0.43, deck(0.43) + 0.006, s * 0.075, 0.18, 0.01, 0.134, 0x24262a, 0, '', null, 0, 0, -0.167);
    b.box(0.43, deck(0.43) + 0.012, s * 0.075, 0.155, 0.003, 0.104, black, 0, '', null, 0, 0, -0.167);
  }
  b.box(0.43, deck(0.43) + 0.012, 0, 0.19, 0.018, 0.01, carbon, 0, '', null, 0, 0, -0.167);
  // Screen for the back seats.
  b.box(-0.446, -0.315, 0, 0.014, 0.14, 0.224, black);
  const rear = canvasMap('truck-rear-screen', 320, 200, (g) => {
    g.fillStyle = '#0d0f12';
    g.fillRect(0, 0, 320, 200);
    silhouette(g, 160, 128, 0.62, '#a9adb1');
    g.fillStyle = '#2b2f35';
    for (let i = 0; i < 4; i++) g.fillRect(28 + i * 70, 158, 54, 24);
  });
  b.face(-0.454, -0.315, 0, 0.206, 0.128, rear, 0xffffff, lit, 0, -PI / 2);
}

function backSeats(b) {
  b.box(-0.88, -0.45, 0, 0.42, 0.13, 1.5, black);
  for (const z of [-0.5, 0, 0.5]) {
    trim(b, -0.86, -0.345, z, 0.47, 0.1, 0.492, hide);
    trim(b, -1.09, -0.08, z, 0.11, 0.52, 0.492, hide, 0, 0.16);
    b.bar([-0.9, -0.292, z - 0.17], [-0.9, -0.292, z + 0.17], 0.003, seam, 0, 5);
    if (z) {
      trim(b, -1.145, 0.215, z, 0.075, 0.12, 0.26, suede, 0, 0.14);
      for (const s of sides) b.bar([-1.026, -0.02, z], [-1.045, 0.09, z + s * 0.17], 0.003, seam, 0, 5);
    }
  }
  b.box(-1.25, -0.2, 0, 0.05, 0.72, 1.72, carbon);
}

export function truckInterior(root, { driverSide }, side) {
  const b = new Batch();
  dashboard(b, driverSide);
  doors(b);
  ceiling(b);
  // The player's own head restraint would fill the view over the shoulder.
  for (const s of sides) seat(b, driverSide * s, s !== side);
  centreConsole(b);
  backSeats(b);
  // Flat floor and ribbed mats.
  b.box(-0.1, -0.565, 0, 2.5, 0.03, 1.74, black);
  for (const s of sides)
    for (const [x, w] of [[0.7, 0.72], [-0.6, 0.4]]) {
      b.box(x, -0.546, s * 0.5, w, 0.012, 0.6, carbon);
      for (let i = -4; i <= 4; i++) b.box(x, -0.538, s * 0.5 + i * 0.062, w - 0.05, 0.008, 0.024, 0x34373c);
    }
  b.build(root);
}

// The squared rim is a flattened oval with a thick, soft section.
function steering(root, driverSide, mount) {
  const wheel = mount(root, 0.392, -0.092, driverSide, 0.34);
  const b = new Batch();
  const outline = (a, r, k = 3.3) => {
    const c = cos(a), s = sin(a), d = (abs(c) ** k + abs(s) ** k) ** (-1 / k);
    return new T.Vector3(r * 0.187 * d * c, r * 0.158 * d * s, 0);
  };
  const path = new T.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => outline((i * PI) / 24, 1)), true);
  const rim = new T.TubeGeometry(path, 120, 0.0185, 12, true);
  b.shape(rim, 0, 0, 0, 1, 1, 1.12, 0x25282c);
  // Thumb rests in the upper corners.
  for (const s of sides) b.ball(s * 0.162, 0.05, 0.002, 0.02, 0.046, 0.02, 0x25282c);
  // A tapered pad, wider at the top, with no more than the truck's outline.
  const pad = (z, k, color) => {
    const p = [[-0.055, -0.067], [0.055, -0.067], [0.068, -0.055], [0.083, 0.048], [0.072, 0.062], [-0.072, 0.062], [-0.083, 0.048], [-0.068, -0.055]].map(([x, y]) => [x * k, y * k - 0.004]);
    return { p, z, color };
  };
  const layers = [pad(-0.03, 1, carbon), pad(0.016, 1, 0x25282c), pad(0.03, 0.93, 0x25282c)];
  b.surface(8, 2, (u, v, i, j) => [...layers[j].p[i % 8], layers[j].z], 0x25282c);
  for (let i = 1; i < 7; i++) b.surface(1, 1, (u, v) => [...(v ? layers[2].p[i + 1] : u ? layers[2].p[i] : layers[2].p[0]), 0.03], 0x2b2e33);
  const emblem = canvasMap('unit-truck-emblem', 192, 64, (g) => {
    g.fillStyle = '#2b2e33';
    g.fillRect(0, 0, 192, 64);
    g.strokeStyle = '#6a6f76';
    g.lineWidth = 4;
    g.beginPath();
    for (const [x, y] of [[16, 42], [22, 30], [92, 12], [176, 26], [172, 42]]) g.lineTo(x, y);
    g.stroke();
  });
  b.face(0, 0.036, 0.0308, 0.058, 0.0193, emblem, 0xffffff, 0);
  for (const s of sides) {
    // Satin spokes with a scroll wheel and touch keys.
    b.surface(1, 1, (u, v) => [s * (0.076 + (s < 0 ? 1 - u : u) * 0.1), v ? 0.05 - (s < 0 ? 1 - u : u) * 0.012 : -0.022 + (s < 0 ? 1 - u : u) * 0.02, 0.012 - (s < 0 ? 1 - u : u) * 0.01], 0x6d7278, metal);
    b.box(s * 0.12, 0.012, -0.004, 0.1, 0.05, 0.022, black);
    b.cylinder(s * 0.106, 0.018, 0.012, 0.012, 0.016, black, 0, 1, 20, 0, PI / 2);
    for (let i = -2; i <= 2; i++) b.cylinder(s * 0.106 + i * 0.003, 0.018, 0.012, 0.0126, 0.001, 0x44484d, 0, 1, 16, 0, PI / 2);
  }
  const keys = (key, draw) =>
    canvasMap(key, 96, 160, (g) => {
      g.fillStyle = '#101215';
      g.fillRect(0, 0, 96, 160);
      g.fillStyle = g.strokeStyle = '#d5d9de';
      g.lineWidth = 7;
      draw(g);
    });
  // Both turn signals sit on the left, one above the other.
  const signals = keys('truck-keys-left', (g) => {
    g.fill(new Path2D('M18 44 L52 16 V34 H78 V54 H52 V72Z'));
    g.fill(new Path2D('M78 116 L44 88 V106 H18 V126 H44 V144Z'));
  });
  const others = keys('truck-keys-right', (g) => {
    g.beginPath();
    g.arc(48, 74, 32, PI * 1.2, PI * 1.8);
    g.moveTo(48, 74);
    g.lineTo(66, 40);
    g.stroke();
    g.beginPath();
    g.roundRect(38, 92, 20, 34, 10);
    g.fill();
    g.fillRect(45, 130, 6, 16);
  });
  b.face(-0.138, 0.02, 0.0115, 0.024, 0.04, signals);
  b.face(0.138, 0.02, 0.0115, 0.024, 0.04, others);
  // The lower spoke splits around an opening.
  for (const s of sides) {
    b.bar([s * 0.043, -0.066, 0.004], [s * 0.052, -0.148, 0], 0.0105, 0x25282c, 0, 8);
    b.surface(1, 1, (u, v) => {
      const near = s < 0 ? 1 - u : u;
      return [s * (0.028 + near * 0.019 + v * 0.002), v ? -0.069 : -0.139, 0.0145 - 0.004 * (1 - v)];
    }, satin, metal);
  }
  b.surface(1, 1, (u, v) => [(u - 0.5) * (0.062 + 0.024 * v), v ? -0.069 : -0.088, 0.014], satin, metal);
  b.build(wheel);
  return wheel;
}

// Side view of the truck, about 330 units long before scaling.
function silhouette(g, x, y, scale, body) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  g.fillStyle = body;
  g.fill(new Path2D('M-168 -58 L10 -104 L160 -44 L164 -8 L124 -8 L112 -36 L76 -36 L58 0 L-66 0 L-80 -36 L-118 -36 L-132 -6 L-168 -8Z'));
  g.fillStyle = '#15181c';
  g.fill(new Path2D('M-74 -56 L-78 -76 L8 -96 L104 -52Z'));
  g.fillRect(-168, -10, 330, 10);
  for (const wheel of [-99, 94]) {
    g.beginPath();
    g.arc(wheel, -2, 26, 0, 2 * PI);
    g.fillStyle = '#0b0c0e';
    g.fill();
    g.beginPath();
    g.arc(wheel, -2, 17, 0, 2 * PI);
    g.fillStyle = '#3a3e44';
    g.fill();
  }
  g.fillStyle = '#e9f7ff';
  g.fillRect(150, -46, 12, 4);
  g.fillStyle = '#e2352b';
  g.fillRect(-168, -57, 5, 8);
  g.restore();
}

const W = 1152, H = 720, drive = 452, dock = 76;
const ink = { land: '#15171b', water: '#1b2f41', local: '#33383f', main: '#4c535c', highway: '#707882' };
function paintScreen(g, car, state, station) {
  const { speed, gear, parked } = state, floor = H - dock, middle = drive / 2, horizon = 296;
  const sky = g.createLinearGradient(0, 0, 0, floor);
  sky.addColorStop(0, '#2b2e33');
  sky.addColorStop(horizon / floor, '#1a1c20');
  sky.addColorStop(1, '#0c0d10');
  g.fillStyle = sky;
  g.fillRect(0, 0, drive, floor);
  g.save();
  g.beginPath();
  g.rect(0, horizon, drive, floor - horizon);
  g.clip();
  // The truck stands on an endless grid.
  g.strokeStyle = '#2c3036';
  g.lineWidth = 2;
  g.beginPath();
  for (let i = -14; i <= 14; i++) {
    g.moveTo(middle + i * 12, horizon);
    g.lineTo(middle + i * 118, floor);
  }
  for (let i = 0; i < 9; i++) {
    const y = horizon + (floor - horizon) / (1 + i * 0.72);
    g.moveTo(0, y);
    g.lineTo(drive, y);
  }
  g.stroke();
  if (!parked)
    for (const s of sides) {
      g.strokeStyle = car.auto ? '#3f9bff' : '#aab2bb';
      g.lineWidth = car.auto ? 9 : 5;
      g.beginPath();
      g.moveTo(middle + s * 26, horizon);
      g.lineTo(middle + s * 212, floor);
      g.stroke();
    }
  g.restore();
  if (parked) silhouette(g, middle, 520, 1.18, '#b4b8bc');
  else {
    // From behind, with the lamps answering the brake.
    g.save();
    g.translate(middle, 566);
    g.fillStyle = '#0a0b0d';
    for (const s of sides) g.fillRect(s * 82 - 17, -34, 34, 46);
    g.fillStyle = '#15181c';
    g.fill(new Path2D('M-96 -24 H96 L90 4 H-90Z'));
    g.fillStyle = '#b4b8bc';
    g.fill(new Path2D('M-94 -26 L-94 -92 L94 -92 L94 -26Z M-94 -92 L-68 -150 L68 -150 L94 -92Z'));
    g.fillStyle = '#1b1e23';
    g.fill(new Path2D('M-86 -97 L-62 -146 L62 -146 L86 -97Z'));
    g.fillStyle = '#0a0b0d';
    g.fillRect(-94, -94, 188, 12);
    g.fillStyle = car.braking ? '#ff5b46' : '#a3221c';
    g.fillRect(-92, -91, 184, car.braking ? 7 : 4);
    g.restore();
  }
  g.textAlign = 'center';
  g.fillStyle = '#f3f5f7';
  g.font = 'bold 150px Arial';
  g.fillText(speed, middle, 158);
  g.font = '34px Arial';
  g.fillStyle = '#9ea6af';
  g.fillText('km/h', middle, 204);
  g.font = 'bold 34px Arial';
  ['P', 'R', 'N', 'D'].forEach((c, i) => {
    g.fillStyle = c === gear ? '#ffffff' : '#5b626b';
    g.fillText(c, 40, 60 + i * 44);
  });
  if (car.auto) {
    g.fillStyle = '#3f9bff';
    g.fillText('AUTO', drive - 58, 60);
  }

  g.save();
  g.translate(drive, 0);
  navigation(g, car, true, W - drive, floor, ink);
  g.restore();
  g.fillStyle = '#0a0b0d';
  g.fillRect(drive - 2, 0, 3, floor);
  g.fillRect(0, floor, W, dock);
  // Dock: a car, a snowflake, music with the station, a camera and a phone.
  g.save();
  g.strokeStyle = g.fillStyle = '#c3c9d0';
  g.lineWidth = 5;
  g.lineCap = g.lineJoin = 'round';
  g.translate(0, floor + dock / 2);
  g.stroke(new Path2D('M42 12 V0 L54 -14 H86 L98 0 V12Z M42 0 H98'));
  for (let i = 0; i < 3; i++) {
    const a = (i * PI) / 3;
    g.beginPath();
    g.moveTo(170 - 18 * cos(a), -18 * sin(a));
    g.lineTo(170 + 18 * cos(a), 18 * sin(a));
    g.stroke();
  }
  g.stroke(new Path2D('M470 12 V-14 L490 -18 V8'));
  for (const [x, y] of [[463, 13], [483, 9]]) {
    g.beginPath();
    g.arc(x, y, 7, 0, 2 * PI);
    g.fill();
  }
  g.font = 'bold 34px Arial';
  g.textAlign = 'left';
  g.fillText('FM ' + (['—', '89.7', '96.4', '103.2'][station] ?? '—'), 512, 12);
  g.stroke(new Path2D('M968 -12 H1006 V14 H968Z M1006 -2 L1020 -10 V12 L1006 4'));
  g.stroke(new Path2D('M1078 -16 H1100 V16 H1078Z M1086 10 H1092'));
  g.restore();
}

export function truckPanel(root, { driverSide }, station, { mount, wheelAngle }) {
  const wheel = steering(root, driverSide, mount);
  // 18.5 inches across, in a thin dark frame just ahead of the band.
  const tablet = mount(root, 0.535, -0.052, 0.02, 0.2);
  const b = new Batch();
  trim(b, 0, 0, -0.008, 0.424, 0.272, 0.018, black);
  b.box(0, 0, 0.0005, 0.426, 0.274, 0.004, 0x3c4046);
  b.box(0, 0, 0.0018, 0.422, 0.27, 0.004, black);
  b.box(0, -0.03, -0.06, 0.13, 0.1, 0.1, carbon);
  b.build(tablet);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d'), map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const wide = 0.4, tall = (wide * H) / W;
  const face = new T.Mesh(new T.PlaneGeometry(wide, tall), new T.MeshBasicMaterial({ map }));
  face.position.z = 0.0045;
  tablet.add(face);
  const guides = document.createElement('canvas');
  guides.width = 448;
  guides.height = 224;
  const lines = guides.getContext('2d');
  [['#e23c30', 0.72, 0.98], ['#f0b62f', 0.5, 0.72], ['#49c46a', 0.32, 0.5]].forEach(([color, high, low]) => {
    const half = (f) => 40 + 170 * f;
    lines.strokeStyle = color;
    lines.lineWidth = 6;
    for (const s of sides) {
      lines.beginPath();
      lines.moveTo(224 + s * half(low), low * 224);
      lines.lineTo(224 + s * half(high), high * 224);
      lines.lineTo(224 + s * (half(high) - 34), high * 224);
      lines.stroke();
    }
  });
  const overlay = new T.CanvasTexture(guides);
  overlay.colorSpace = T.SRGBColorSpace;
  // In reverse, the rear camera takes the place of the map.
  const reversing = new T.Group();
  reversing.visible = false;
  const w = (wide * (W - drive)) / W, across = new T.PlaneGeometry(w, w / 2);
  reversing.position.set((wide * drive) / W / 2, tall / 2 - w / 4 - 0.02, 0.0052);
  tablet.add(reversing);
  let camera, last, elapsed = 0, rest = 0;
  return {
    // The mirrors already draw the road behind: show the middle of it.
    camera(glass) {
      camera = glass;
      const view = across.clone(), uv = view.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 - (uv.getX(i) - 0.5) * 0.667, uv.getY(i));
      const grid = new T.Mesh(across, new T.MeshBasicMaterial({ map: overlay, transparent: true, depthWrite: false }));
      grid.position.z = 0.0006;
      reversing.add(new T.Mesh(view, glass), grid);
    },
    update(car, dt) {
      wheel.rotation.z = wheelAngle(car);
      elapsed += dt;
      const still = abs(car.v) < 0.05;
      rest = still ? rest + dt : 0;
      // The screen repaints at most ten times a second, and not while parked.
      if (last && elapsed < 0.1) return;
      elapsed = 0;
      const gear = selectedGear(car) === 'R' ? 'R' : rest > 1.2 && !car.auto ? 'P' : 'D';
      const view = { speed: round(abs(car.v) * 3.6), gear, parked: gear === 'P' };
      reversing.visible = gear === 'R' && !!camera?.map;
      const state = [car.auto, view.speed, gear, !!car.braking, round(car.x), round(car.z), round(car.a * 500), car.pilotRoute?.length].join();
      if (last === state) return;
      last = state;
      paintScreen(g, car, view, station);
      map.needsUpdate = true;
    },
    dispose() {
      map.dispose();
      overlay.dispose();
      face.material.dispose();
      reversing.children[1]?.material.dispose();
    },
  };
}

// An angular centre mirror and glass inside the two outer housings.
export function truckMirrors(root, rearMonitor) {
  const monitor = rearMonitor(root.parent, new T.Vector3(-1.53, root.position.y + 0.268, 0));
  function glass(points, side, turn, at) {
    const shape = new T.ShapeGeometry(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))));
    shape.computeBoundingBox();
    const { min: low, max: high } = shape.boundingBox, { position, uv } = shape.attributes;
    for (let i = 0; i < position.count; i++) {
      const u = (position.getX(i) - low.x) / (high.x - low.x) - 0.5, v = (position.getY(i) - low.y) / (high.y - low.y) - 0.5;
      uv.setXY(i, 0.5 - side * 0.295 - u * (side ? 0.35 : 0.65), 0.48 + v * (side ? 0.61 : 0.52));
    }
    const pane = new T.Mesh(shape, monitor.glass);
    pane.rotation.y = turn;
    pane.position.set(...at);
    root.add(pane);
    return pane;
  }
  const outline = [[-0.128, -0.018], [-0.106, -0.036], [0.106, -0.036], [0.128, -0.018], [0.114, 0.035], [-0.114, 0.035]];
  const angle = -PI / 2 - 0.3, at = [0.45, 0.492, 0];
  const b = new Batch();
  b.shape(new T.ShapeGeometry(new T.Shape(outline.map(([x, y]) => new T.Vector2(x * 1.07, y * 1.17)))), ...at, 1, 1, 1, black, 0, '', 0, angle);
  b.box(at[0] - 0.02 * sin(angle), at[1], -0.02 * cos(angle), 0.19, 0.05, 0.03, black, 0, '', null, 0, angle);
  b.bar([0.57, 0.56, 0.01], [0.48, 0.5, 0.01], 0.014, black);
  trim(b, 0.57, 0.555, 0, 0.12, 0.034, 0.12, black, 0, -0.295);
  b.build(root);
  const lift = 0.0015;
  glass(outline, 0, angle, [at[0] + lift * sin(angle), at[1], at[2] + lift * cos(angle)]);
  for (const s of sides) {
    const [x, y, z] = mirrorPoint(s, 0, 0, 0.008);
    const pane = mirror.outline.map(([out, up]) => [s * (0.07 + (out - 0.07) * 0.9), 0.05 + (up - 0.05) * 0.9]);
    glass(pane, s, -PI / 2 - s * mirror.angle, [x, y - root.position.y, z]);
  }
  return monitor;
}
