// Volkswagen Beetle built in Brazil in the seventies. The body, bonnet and the
// four separate wings are smooth panels through hand-placed points, in metres
// from the middle of the wheelbase, +X towards the bonnet.
import * as T from 'three';
import { coachwork, mix, line, skin, opening, sweep, slab, tubeSection } from './skins.js';

const { PI, sin, cos, sqrt } = Math;
const sides = [-1, 1], lit = 1, paint = 2, metal = 3;
const black = 0x0b0c0e, rubber = 0x191a1c, chrome = 0xeceeec, steel = 0xb4b9bb, amber = 0xff8a1c, ruby = 0xa80f1a;

export const beetleProfile = {
  belt: 0.955,
  roof: 1.5,
  radius: 0.316,
  seat: -0.071,
  pods: true,
  deck: 0.845,
  glass: [-1.3, -0.93, 0.385, 0.74, 0.54, 0.36],
};
const axle = 1.2, wheelY = 0.316;

// Roof, sides and tail. From the centre line down over the gutter (3) and the
// belt (5) to the sill; the first row is the header and the windscreen pillar.
export const cabin = skin([
  [[0.385, 1.392, 0], [0.375, 1.388, 0.22], [0.345, 1.372, 0.4], [0.29, 1.335, 0.525], [0.46, 1.165, 0.592], [0.655, 0.972, 0.655], [0.66, 0.65, 0.675], [0.66, 0.29, 0.645]],
  [[0.06, 1.478, 0], [0.055, 1.472, 0.22], [0.04, 1.442, 0.405], [0.02, 1.366, 0.545], [0.03, 1.175, 0.629], [0.05, 0.955, 0.692], [0.05, 0.65, 0.712], [0.05, 0.29, 0.67]],
  [[-0.36, 1.5, 0], [-0.365, 1.493, 0.22], [-0.38, 1.462, 0.41], [-0.39, 1.376, 0.552], [-0.395, 1.175, 0.635], [-0.4, 0.95, 0.698], [-0.4, 0.65, 0.715], [-0.4, 0.29, 0.675]],
  [[-0.72, 1.452, 0], [-0.725, 1.445, 0.215], [-0.74, 1.41, 0.4], [-0.76, 1.315, 0.54], [-0.78, 1.135, 0.622], [-0.8, 0.94, 0.682], [-0.8, 0.65, 0.69], [-0.8, 0.29, 0.65]],
  [[-0.94, 1.365, 0], [-0.947, 1.358, 0.21], [-0.97, 1.32, 0.385], [-1.01, 1.215, 0.52], [-1.06, 1.065, 0.597], [-1.1, 0.915, 0.64], [-1.12, 0.65, 0.62], [-1.12, 0.29, 0.58]],
  [[-1.3, 1.115, 0], [-1.305, 1.106, 0.21], [-1.312, 1.072, 0.375], [-1.322, 1, 0.49], [-1.333, 0.91, 0.553], [-1.35, 0.8, 0.575], [-1.37, 0.6, 0.53], [-1.38, 0.29, 0.5]],
  [[-1.555, 0.905, 0], [-1.558, 0.897, 0.19], [-1.558, 0.867, 0.34], [-1.55, 0.812, 0.43], [-1.54, 0.73, 0.475], [-1.53, 0.63, 0.48], [-1.53, 0.5, 0.46], [-1.53, 0.29, 0.44]],
  [[-1.755, 0.66, 0], [-1.752, 0.655, 0.17], [-1.74, 0.637, 0.29], [-1.72, 0.6, 0.36], [-1.7, 0.55, 0.395], [-1.68, 0.49, 0.4], [-1.67, 0.41, 0.395], [-1.66, 0.29, 0.385]],
  [[-1.842, 0.43, 0], [-1.838, 0.43, 0.17], [-1.825, 0.425, 0.28], [-1.8, 0.41, 0.35], [-1.77, 0.39, 0.38], [-1.74, 0.365, 0.39], [-1.72, 0.33, 0.385], [-1.7, 0.285, 0.38]],
  [[-1.83, 0.262, 0], [-1.826, 0.262, 0.17], [-1.81, 0.262, 0.28], [-1.79, 0.262, 0.35], [-1.76, 0.262, 0.375], [-1.735, 0.262, 0.385], [-1.715, 0.262, 0.383], [-1.7, 0.262, 0.38]],
], true);

const screen = skin([
  [[0.385, 1.392, 0], [0.375, 1.388, 0.22], [0.345, 1.372, 0.4], [0.29, 1.335, 0.525]],
  [[0.578, 1.217, 0], [0.567, 1.212, 0.24], [0.53, 1.196, 0.44], [0.46, 1.165, 0.592]],
  [[0.74, 1.026, 0], [0.73, 1.02, 0.25], [0.7, 1.002, 0.47], [0.655, 0.972, 0.655]],
], true);

export const hood = skin([
  [[0.74, 1.026, 0], [0.73, 1.02, 0.25], [0.7, 1.002, 0.47], [0.655, 0.972, 0.655], [0.66, 0.65, 0.675], [0.66, 0.29, 0.645]],
  [[1.02, 0.992, 0], [1.015, 0.98, 0.21], [1, 0.942, 0.39], [0.98, 0.865, 0.535], [0.97, 0.62, 0.59], [0.97, 0.29, 0.56]],
  [[1.33, 0.917, 0], [1.325, 0.902, 0.19], [1.305, 0.858, 0.345], [1.28, 0.778, 0.455], [1.27, 0.57, 0.5], [1.27, 0.29, 0.48]],
  [[1.61, 0.79, 0], [1.605, 0.776, 0.165], [1.58, 0.73, 0.29], [1.545, 0.65, 0.375], [1.53, 0.49, 0.41], [1.52, 0.29, 0.4]],
  [[1.785, 0.625, 0], [1.78, 0.614, 0.135], [1.755, 0.578, 0.24], [1.71, 0.52, 0.315], [1.67, 0.41, 0.355], [1.65, 0.29, 0.36]],
  [[1.845, 0.46, 0], [1.84, 0.455, 0.125], [1.81, 0.435, 0.225], [1.765, 0.4, 0.3], [1.72, 0.345, 0.345], [1.7, 0.285, 0.355]],
  [[1.835, 0.265, 0], [1.83, 0.265, 0.125], [1.8, 0.265, 0.22], [1.76, 0.265, 0.295], [1.72, 0.265, 0.34], [1.7, 0.265, 0.355]],
], true);

// Wings, from the bumper round the wheel to the running board. Columns go from
// the crown to the lip of the wheel opening.
const frontWing = [
  [[1.8, 0.305, 0.44], [1.838, 0.31, 0.55], [1.812, 0.31, 0.67], [1.72, 0.31, 0.745], [1.585, 0.31, 0.757]],
  [[1.84, 0.5, 0.44], [1.872, 0.5, 0.55], [1.84, 0.49, 0.68], [1.745, 0.465, 0.758], [1.564, 0.44, 0.766]],
  [[1.785, 0.685, 0.445], [1.838, 0.69, 0.55], [1.79, 0.66, 0.68], [1.66, 0.612, 0.764], [1.46, 0.598, 0.77]],
  [[1.585, 0.806, 0.49], [1.61, 0.813, 0.575], [1.57, 0.773, 0.685], [1.46, 0.722, 0.763], [1.32, 0.681, 0.772]],
  [[1.235, 0.846, 0.56], [1.235, 0.85, 0.635], [1.215, 0.813, 0.72], [1.185, 0.76, 0.768], [1.17, 0.699, 0.774]],
  [[0.935, 0.788, 0.61], [0.925, 0.785, 0.665], [0.93, 0.742, 0.733], [0.95, 0.69, 0.768], [0.985, 0.634, 0.772]],
  [[0.755, 0.622, 0.655], [0.762, 0.62, 0.692], [0.785, 0.588, 0.742], [0.82, 0.55, 0.766], [0.866, 0.5, 0.769]],
  [[0.648, 0.3, 0.675], [0.658, 0.3, 0.706], [0.69, 0.3, 0.744], [0.75, 0.3, 0.763], [0.816, 0.3, 0.765]],
];
const rearWing = [
  [[-0.648, 0.3, 0.69], [-0.658, 0.3, 0.72], [-0.69, 0.3, 0.75], [-0.75, 0.3, 0.766], [-0.828, 0.3, 0.768]],
  [[-0.725, 0.622, 0.688], [-0.745, 0.625, 0.718], [-0.78, 0.6, 0.754], [-0.82, 0.55, 0.774], [-0.872, 0.492, 0.776]],
  [[-0.905, 0.795, 0.682], [-0.925, 0.797, 0.717], [-0.95, 0.752, 0.76], [-0.97, 0.69, 0.778], [-1.002, 0.63, 0.78]],
  [[-1.195, 0.864, 0.64], [-1.21, 0.86, 0.695], [-1.22, 0.806, 0.75], [-1.22, 0.75, 0.777], [-1.22, 0.687, 0.78]],
  [[-1.52, 0.836, 0.56], [-1.54, 0.83, 0.64], [-1.52, 0.775, 0.722], [-1.46, 0.712, 0.768], [-1.39, 0.635, 0.775]],
  [[-1.76, 0.706, 0.485], [-1.795, 0.704, 0.58], [-1.75, 0.66, 0.69], [-1.64, 0.6, 0.757], [-1.505, 0.53, 0.768]],
  [[-1.86, 0.49, 0.46], [-1.89, 0.49, 0.56], [-1.845, 0.48, 0.69], [-1.72, 0.452, 0.757], [-1.563, 0.4, 0.765]],
  [[-1.845, 0.305, 0.45], [-1.872, 0.31, 0.55], [-1.82, 0.31, 0.68], [-1.7, 0.31, 0.747], [-1.572, 0.3, 0.757]],
];
// Where each of those rows meets the bonnet side or the body, as places on it.
const joints = [
  [hood, [[4.9, 4.9], [4.0, 3.3], [3.3, 2.85], [2.75, 3.0], [1.85, 3.25], [0.93, 3.3], [0.28, 4.1], [0, 4.95]]],
  [cabin, [[2.65, 6.95], [2.8, 6.15], [3.3, 5.6], [4.25, 5.15], [5.55, 4.1], [6.6, 3.7], [7.4, 4.4], [8.6, 5.5]]],
];
[frontWing, rearWing].forEach((net, i) => net.forEach((row, j) => row.unshift(joints[i][0].at(...joints[i][1][j], -0.012))));
const flip = (net) => net.map((row) => row.map(([x, y, z]) => [x, y, -z]));
const wings = [frontWing, rearWing].map((net) => ({ [1]: skin(net), [-1]: skin(flip(net)) }));

const windows = {
  screen: opening([[0.15, -2.68], [1.84, -2.76], [1.84, 2.76], [0.15, 2.68]], 0.34),
  door: opening([[0.2, 3.16], [1.84, 3.12], [1.84, 4.86], [0.115, 4.88]], [0.16, 0.13, 0.13, 0.08]),
  quarter: opening([[2.13, 3.12], [3.75, 3.2], [4.12, 4.82], [2.13, 4.86]], [0.13, 0.62, 0.42, 0.13]),
  rear: opening([[4.02, -2.05], [4.9, -2.52], [4.9, 2.52], [4.02, 2.05]], 0.5),
};

// Half width of the body between the wheels, for the dark wheel housings.
const waist = [[-1.67, 0.4], [-1.53, 0.47], [-1.37, 0.54], [-1.12, 0.63], [-0.8, 0.692], [0.66, 0.677], [0.97, 0.595], [1.27, 0.505], [1.53, 0.415], [1.67, 0.36]];
function bodyWidth(x) {
  let i = 1;
  while (i < waist.length - 1 && waist[i][0] < x) i++;
  const [a, w] = waist[i - 1], [c, z] = waist[i];
  return mix(w, z, (x - a) / (c - a));
}

export function beetleBody(b, brake, p, map, tag, color, inside, far) {
  const lining = 0xa8a297;
  const { n, cover, around, glass, joint } = coachwork(b, { color, lining, far, inside, seal: rubber, bright: chrome });

  // Roof with the rear window, then the engine cover and the sides.
  cover(cabin, 36, 32, [0, 3.8, -3, 3]);
  around(cabin, windows.rear, [3.8, 5.04, -3, 3]);
  cover(cabin, 34, 30, [5.04, 9, -3, 3], { lined: false });
  if (!far) cabin.patch(b, 4, 18, [5, 5.75, -3.05, 3.05], lining, 0, { d: -0.024, inside: true });
  for (const s of sides) {
    around(cabin, windows.door, [0, 1.985, 3, 5], s);
    around(cabin, windows.quarter, [1.985, 4.3, 3, 5], s);
    cover(cabin, 22, 8, [4.3, 9, 3 * s, 5 * s], { lined: false });
    cover(cabin, 40, 10, [0, 9, 5 * s, 7 * s], { lined: false });
    if (!far) cabin.patch(b, 6, 5, [4.2, 5.75, 2.95 * s, 5.05 * s], lining, 0, { d: -0.024, inside: true });
    glass(cabin, windows.door, s);
    glass(cabin, windows.quarter, s);
  }
  glass(cabin, windows.rear);
  around(screen, windows.screen, [0, 2, -3, 3]);
  glass(screen, windows.screen);
  joint(cabin, (t) => [0.02, mix(-4.9, 4.9, t)]);
  cover(hood, 44, 44, [0, 6, -5, 5], { lined: false });

  // Wings, their dark inside and the running boards.
  for (const s of sides) {
    for (const [i, pair] of wings.entries()) {
      const wing = pair[s], a = i ? -axle : axle;
      wing.patch(b, n(52), n(20), [0, 7, 0, 5], color, paint);
      const lip = wing.trace(n(40), (t) => [7 * t, 5]), deep = (x) => s * (bodyWidth(x) + 0.012);
      b.surface(lip.length - 1, 1, (u, v, j) => [lip[j][0], lip[j][1], mix(lip[j][2], deep(lip[j][0]), v)], black, 0, '', (s > 0) !== !!i);
      b.surface(n(24), 1, (u, v) => {
        const x = a - 0.4 * cos(PI * u);
        return [x, mix(0.2, wheelY + sqrt(Math.max(0, 0.16 - (x - a) ** 2)), v), deep(x)];
      }, black, 0, '', s < 0);
      if (far) continue;
      sweep(b, lip.map(([x, y, z]) => [x, y, z - s * 0.004]), tubeSection(0.0075, 6), color, paint);
      // The seam where the wing is bolted to the body.
      const [net, places] = joints[i];
      sweep(b, line(42, (t) => {
        const k = Math.min(6, ~~(7 * t)), f = 7 * t - k, [u, v] = [0, 1].map((j) => mix(places[k][j], places[k + 1][j], f));
        return net.at(u, s * v, 0.002);
      }), tubeSection(0.0055, 5), black);
    }
    sweep(b, line(8, (t) => [mix(-0.66, 0.66, t), 0.276, s * 0.703]), slab(0.148, 0.03, 0.008), rubber);
    if (far) continue;
    for (let i = 0; i < 7; i++) b.box(0, 0.2925, s * (0.65 + i * 0.0155), 1.28, 0.004, 0.0065, 0x2b2c2f);
    sweep(b, line(8, (t) => [mix(-0.665, 0.665, t), 0.279, s * 0.781]), slab(0.012, 0.03, 0.005), chrome, metal);
  }
  b.box(0, 0.235, 0, 3.3, 0.06, 0.96, black);
  b.box(0, 0.255, 0, 1.28, 0.05, 1.3, black);
  if (far) {
    lampsFar(b);
    return;
  }
  seams(b, color);
  front(b, map, tag, color);
  tail(b, brake, map, tag, color);
  for (const s of sides) flank(b, s, color, inside);
}

function lampsFar(b) {
  for (const s of sides) {
    b.cylinder(1.87, 0.655, s * 0.553, 0.098, 0.05, chrome, metal, 1, 12, 0, PI / 2);
    b.cylinder(1.892, 0.655, s * 0.553, 0.082, 0.02, 0xfff1ce, lit, 1, 12, 0, PI / 2);
    b.ball(-1.845, 0.636, s * 0.585, 0.05, 0.095, 0.062, ruby, lit, -0.36);
    for (const [x, y] of [[1.95, 0.405], [-1.95, 0.405]]) {
      b.box(x, y, s * 0.3, 0.05, 0.075, 0.6, chrome, metal);
      b.bar([x, y, s * 0.59], [x * 0.905, y, s * 0.75], 0.036, chrome, metal, 5);
    }
  }
}

function seams(b, color) {
  const dark = 0x0d0f10;
  const cut = (net, n, at, r = 0.0032) => sweep(b, net.trace(n, at, 0.0005), tubeSection(r, 5), dark);
  // Bonnet: down both edges and round the bottom lip.
  for (const s of sides) cut(hood, 40, (t) => [mix(0.09, 4.72, t), s * (2.12 - 0.2 * t)]);
  cut(hood, 20, (t) => [4.72 + 0.09 * (1 - (2 * t - 1) ** 2), mix(-1.92, 1.92, t)]);
  cut(hood, 22, (t) => [0.09, mix(-2.12, 2.12, t)]);
  // Engine cover.
  for (const s of sides) cut(cabin, 30, (t) => [mix(5.44, 8.05, t), s * (1.78 - 0.32 * t * t)]);
  cut(cabin, 24, (t) => [5.44 - 0.05 * (1 - (2 * t - 1) ** 2), mix(-1.78, 1.78, t)]);
  cut(cabin, 18, (t) => [8.05 + 0.1 * (1 - (2 * t - 1) ** 2), mix(-1.46, 1.46, t)]);
  for (const s of sides) {
    // Doors: the front edge, the bottom and the pillar behind the window.
    cut(cabin, 14, (t) => [0.055, s * mix(5, 6.82, t)]);
    cut(cabin, 22, (t) => [mix(0.055, 1.93, t), s * 6.82]);
    cut(cabin, 20, (t) => [1.93, s * mix(3.05, 6.82, t)]);
    // Rain gutter.
    sweep(b, cabin.trace(44, (t) => [mix(0.02, 4.33, t), s * (3.02 + 1.25 * t ** 9)], 0.006), slab(0.015, 0.009, 0.004), color, paint);
  }
}

function plateAt(b, net, u, d, w, tag) {
  const [x, y] = net.at(u, 0, d), [nx, ny] = net.normal(u, 0), tilt = Math.atan2(ny, Math.abs(nx));
  return { x, y, tilt, nx, ny, w, tag };
}

function bumper(b, x, y, front) {
  const s = Math.sign(x), end = front ? 0.69 : 0.7;
  const path = line(44, (t) => {
    const q = 2 * t - 1, bend = Math.abs(q) ** 4.2;
    return [s * (Math.abs(x) - 0.028 * q * q - 0.17 * bend), y + 0.006 * q * q, q * end * (1 + 0.075 * (1 - bend * 0.2))];
  });
  const out = (points, d) => points.map(([X, Y, Z], i) => {
    const a = points[Math.max(0, i - 1)], c = points[Math.min(points.length - 1, i + 1)], dx = c[0] - a[0], dz = c[2] - a[2], l = Math.hypot(dx, dz);
    return [X + (s * Math.abs(dz) * d) / l, Y, Z - (s * dx * d * Math.sign(dz)) / l];
  });
  sweep(b, path, slab(0.04, 0.094, 0.0145), chrome, metal);
  sweep(b, out(path, 0.0205), slab(0.007, 0.026, 0.003), black);
  for (const k of sides) sweep(b, out(path, 0.0195).map(([X, Y, Z]) => [X, Y + k * 0.0165, Z]), slab(0.006, 0.005, 0.002), 0x8d9294, metal);
  for (const k of sides) {
    const z = k * (front ? 0.365 : 0.39), X = x + s * 0.02;
    // Over-riders with a black face.
    sweep(b, line(12, (t) => [X + s * 0.031 * sin(PI * t), y - 0.092 + 0.2 * t, z]), slab(0.058, 0.05, 0.016), chrome, metal);
    sweep(b, line(12, (t) => [X + s * (0.022 + 0.031 * sin(PI * t)), y - 0.083 + 0.182 * t, z]), slab(0.036, 0.024, 0.009), black);
    b.bar([x, y - 0.012, k * 0.3], [x - s * 0.17, y - 0.03, k * 0.27], 0.017, black);
  }
}

function headlamp(b, s) {
  const x = 1.852, y = 0.653, z = s * 0.553, tilt = 0.09;
  const disc = (d, r, h, c, m, n = 36) => b.cylinder(x + d, y + d * tilt * 0.4, z, r, h, c, m, 1, n, 0, tilt - PI / 2);
  disc(-0.012, 0.107, 0.08, chrome, metal);
  disc(0.029, 0.103, 0.02, chrome, metal);
  disc(0.04, 0.094, 0.008, 0x575d61, metal);
  disc(0.043, 0.089, 0.008, 0xcfd6d6, metal);
  disc(0.046, 0.084, 0.006, 0xf6f3df, lit);
  b.shape(new T.TorusGeometry(0.1, 0.0095, 10, 40), x + 0.036, y + 0.001, z, 1, 1, 1, chrome, metal, '', 0, PI / 2, 0);
  for (let i = -4; i <= 4; i++) {
    const h = 0.083 * sqrt(1 - (i / 4.7) ** 2);
    b.bar([x + 0.0505 - tilt * h, y - h, z + i * 0.0177], [x + 0.0505 + tilt * h * -1, y + h, z + i * 0.0177], 0.0013, 0xb9bcae, metal, 4);
  }
}

function front(b, map, tag, color) {
  for (const s of sides) {
    headlamp(b, s);
    // Turn lamp on the crown of the wing.
    const [x, y, z] = wings[0][s].at(3.62, 2.25, 0.01);
    b.ball(x - 0.018, y + 0.004, z, 0.074, 0.021, 0.035, chrome, metal, -0.13);
    b.ball(x + 0.026, y + 0.012, z, 0.045, 0.021, 0.029, amber, lit, -0.3);
    b.cylinder(x - 0.012, y + 0.014, z, 0.0265, 0.028, chrome, metal, 1, 18, 0, PI / 2 - 0.2);
  }
  // Moulding down the middle, ending in the handle.
  sweep(b, hood.trace(40, (t) => [mix(0.12, 4.02, t), 0], 0.003), slab(0.012, 0.007, 0.003), chrome, metal);
  const lip = hood.at(4.4, 0, 0.018), up = hood.at(4.02, 0, 0.012);
  b.ball(...lip, 0.017, 0.043, 0.021, chrome, metal, 0.5);
  b.bar(up, lip, 0.009, chrome, metal, 8);
  b.ball(...hood.at(4.62, 0, 0.011), 0.014, 0.018, 0.034, chrome, metal, 0.4);
  // Round badge above the handle.
  const [bx, by] = hood.at(3.62, 0, 0.003);
  b.cylinder(bx, by, 0, 0.034, 0.012, chrome, metal, 1, 30, 0, -0.76);
  bumper(b, 1.985, 0.405, true);
  b.box(2.006, 0.327, 0, 0.012, 0.12, 0.42, black);
  b.face(2.014, 0.327, 0, 0.4, 0.108, tag, 0xffffff, 0, 0, PI / 2);
  // Wipers resting on the glass, washers and the aerial.
  for (const z of [-0.36, 0.1]) {
    const foot = screen.at(1.93, z * 5.2, 0.012), knee = screen.at(1.73, (z + 0.17) * 5, 0.02);
    b.cylinder(...foot, 0.013, 0.022, steel, metal, 0.8, 12, 0, -0.7);
    b.bar(foot, knee, 0.0045, steel, metal);
    b.bar(screen.at(1.77, (z - 0.02) * 5, 0.014), screen.at(1.66, (z + 0.35) * 4.6, 0.014), 0.0045, black);
  }
  b.bar([0.79, 0.985, -0.53], [0.6, 1.55, -0.6], 0.0028, steel, metal);
  b.ball(0.79, 0.985, -0.53, 0.014, 0.012, 0.014, black);
}

function tail(b, brake, map, tag, color) {
  for (const s of sides) {
    // Tall lamps on their own body-coloured housing: red over a clear lens.
    const x = -1.822, y = 0.626, z = s * 0.585, lean = -0.36;
    const at = (d, h) => [x - d * cos(lean) - h * sin(lean), y - d * sin(lean) + h * cos(lean), z];
    b.ball(...at(-0.012, 0), 0.062, 0.121, 0.083, color, paint, lean);
    b.ball(...at(0.012, 0), 0.052, 0.106, 0.069, chrome, metal, lean);
    b.ball(...at(0.024, 0.019), 0.06, 0.082, 0.064, ruby, lit, lean);
    b.ball(...at(0.02, -0.054), 0.047, 0.042, 0.053, 0xe9ded3, 0, lean);
    brake.ball(...at(0.031, 0.02), 0.057, 0.071, 0.053, 0xff2416, lit, lean);
    b.cylinder(...at(0.084, -0.004), 0.012, 0.007, 0xff6a55, metal, 1, 14, 0, PI / 2 + lean);
    // Two exhaust tips below the bumper.
    b.cylinder(-1.95, 0.262, s * 0.215, 0.0215, 0.2, chrome, metal, 1, 18, 0, PI / 2 + 0.06);
    b.cylinder(-2.051, 0.268, s * 0.215, 0.017, 0.004, black, 0, 1, 18, 0, PI / 2 + 0.06);
    // Crescent air outlets behind the side windows.
    const slot = (t) => [4.47 + 0.17 * sin(PI * t), s * mix(3.5, 4.66, t)];
    const wide = (t) => 0.018 + 0.052 * sin(PI * t) ** 0.8;
    cabin.panel(b, 18, 2, (t, v) => { const [u, w] = slot(t); return [u + (v - 0.5) * 2 * wide(t), w]; }, black, 0, { d: 0.003 });
    for (let i = 1; i < 10; i++) {
      const [u, w] = slot(i / 10), h = wide(i / 10) * 0.86;
      b.bar(cabin.at(u - h, w - s * 0.03, 0.006), cabin.at(u + h, w + s * 0.03, 0.006), 0.0035, 0x34373a);
    }
    // Louvres in the engine cover, two groups on each side.
    for (const [from, to] of [[0.42, 0.98], [1.1, 1.6]])
      for (let i = 0; i < 6; i++) {
        const u = 5.72 + i * 0.072, e = 0.03 * i * (to > 1.2 ? 1 : 0.4);
        const at = (d, k) => cabin.trace(8, (t) => [u + k, s * mix(from, to + 0.02 - e * 0.4, t)], d);
        sweep(b, at(0.001, 0.012), slab(0.008, 0.014, 0.003), black);
        sweep(b, at(0.004, -0.014), slab(0.008, 0.012, 0.004), color, paint);
      }
  }
  // Fresh-air louvres below the rear window.
  cabin.panel(b, 30, 2, (u, v) => [mix(5.13, 5.345, v) - 0.03 * (2 * u - 1) ** 2, mix(-1.86, 1.86, u)], 0x131516, 0, { d: 0.002 });
  for (let i = 0; i <= 34; i++) {
    const v = mix(-1.86, 1.86, i / 34), c = 0.03 * (v / 1.86) ** 2;
    b.bar(cabin.at(5.12 - c, v, 0.004), cabin.at(5.355 - c, v, 0.004), 0.0072, color, paint, 5);
  }
  // Lamp housing over the number plate, badge and handle.
  const [lx, ly] = cabin.at(6.42, 0, 0.012);
  b.ball(lx - 0.004, ly, 0, 0.056, 0.021, 0.125, color, paint, 0.3);
  b.box(lx - 0.024, ly - 0.022, 0, 0.034, 0.007, 0.13, 0xf5efda, lit, '', null, 0, 0, 0.3);
  const { x, y, tilt } = plateAt(b, cabin, 7.1, 0.022);
  b.shape(new T.BoxGeometry(1, 1, 1), x + 0.006, y, 0, 0.012, 0.142, 0.375, black, 0, '', 0, 0, -tilt);
  b.shape(new T.PlaneGeometry(1, 1), x - 0.003, y + 0.002, 0, 0.35, 0.118, 1, 0xffffff, 0, tag, -tilt, -PI / 2);
  b.ball(...cabin.at(7.83, 0, 0.014), 0.012, 0.024, 0.017, chrome, metal, -0.2);
  const word = map('unit-road-fusca-script', 512, 128, (c) => {
    c.fillStyle = '#eef0ee';
    c.font = 'italic bold 92px Georgia';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('1300 L', 256, 66, 480);
  });
  const [wx, wy, wz] = cabin.at(6.3, -1.12, 0.006);
  b.shape(new T.PlaneGeometry(1, 1), wx, wy, wz, 0.19, 0.046, 1, 0xffffff, 0, word, -0.83, -PI / 2 - 0.1);
  bumper(b, -1.99, 0.405, false);
}

function flank(b, s, color, inside) {
  // Bright strip along the belt, from the bonnet to the rear wing.
  const strip = slab(0.009, 0.013, 0.003);
  sweep(b, cabin.trace(48, (t) => [mix(0, 4.35, t), s * (5.16 + 0.02 * t)], 0.003), strip, chrome, metal);
  sweep(b, hood.trace(26, (t) => [mix(0, 1.86, t), s * (3.13 + 0.05 * t)], 0.003), strip, chrome, metal);
  // Pull handle, lock and the bar of the vent window.
  const grip = cabin.at(1.68, s * 5.36, 0.026), lever = cabin.at(1.42, s * 5.36, 0.026);
  sweep(b, [cabin.at(1.72, s * 5.36, 0.004), grip, lever, cabin.at(1.38, s * 5.36, 0.012)], slab(0.012, 0.02, 0.005), chrome, metal);
  b.ball(...cabin.at(1.72, s * 5.36, 0.006), 0.021, 0.02, 0.012, chrome, metal);
  const bar = cabin.trace(8, (t) => [mix(0.62, 0.66, t), s * mix(3.16, 4.86, t)], 0.002);
  sweep(b, bar, slab(0.007, 0.009, 0.002), chrome, metal);
  if (inside) return;
  // Round mirror on a thin arm.
  const [x, y, z] = [0.5, 1.045, s * 0.795];
  b.bar(cabin.at(0.32, s * 4.98, 0.004), [x, y - 0.012, z], 0.0055, chrome, metal, 8);
  b.ball(x + 0.006, y, z, 0.031, 0.056, 0.063, chrome, metal);
  b.cylinder(x - 0.019, y, z, 0.053, 0.006, 0xa7bccb, metal, 1, 28, 0, PI / 2);
}

export function beetleWheel(b, p) {
  const { radius: r, tyre } = p, d = tyre / 2, R = 0.203;
  const polar = (a, q, z) => [q * cos(a), q * sin(a), z];
  const lathe = (rows, color, mode = 0, n = 56) => b.surface(n, rows.length - 1, (u, v, i, j) => polar(2 * PI * u, ...rows[j]), color, mode);
  lathe([[R, -d], [r - 0.05, -d], [r - 0.014, -d + 0.014], [r, -d + 0.034], [r, d - 0.034], [r - 0.012, d - 0.013], [r - 0.045, d + 0.002], [R + 0.016, d - 0.003], [R - 0.003, d - 0.013]], rubber);
  for (const q of [-0.36, -0.12, 0.12, 0.36]) lathe([[r + 0.0012, tyre * q - 0.004], [r + 0.0012, tyre * q + 0.004]], black);
  for (const q of [R + 0.026, r - 0.056]) lathe([[q, d + 0.0005], [q + 0.004, d + 0.0032], [q + 0.008, d + 0.0005]], 0x26272a);
  // Rolled edge, the ring with the slots and the raised centre of the disc.
  lathe([[R + 0.003, d - 0.006], [R - 0.004, d + 0.004], [R - 0.012, d + 0.001], [R - 0.018, d - 0.02], [R - 0.024, d - 0.031], [R - 0.046, d - 0.016], [R - 0.068, d + 0.004], [0.108, d + 0.009], [0.05, d + 0.009]], steel, metal);
  lathe([[R - 0.004, -d + 0.01], [R - 0.02, 0], [R - 0.022, d - 0.028]], 0x5e6366, metal);
  for (let i = 0; i < 20; i++) {
    const a = (i * PI) / 10;
    const slot = (u, v) => {
      const q = mix(R - 0.063, R - 0.027, v);
      return polar(a + (u - 0.5) * (0.0165 / q) * 1.2, q, mix(d + 0.0008, d - 0.0275, v) + 0.0028);
    };
    b.surface(2, 3, slot, black, 0, '', true);
  }
  // Domed cap with the round badge.
  const cap = line(9, (t) => [0.113 * cos((t * PI) / 2) + 0.0001, d + 0.011 + 0.043 * sin((t * PI) / 2) ** 0.8]);
  lathe([[0.121, d + 0.006], [0.119, d + 0.014], ...cap], chrome, metal);
  const ring = (q, t, z, c) => b.shape(new T.TorusGeometry(q, t, 6, 40), 0, 0, z, 1, 1, 1, c, metal);
  ring(0.034, 0.0022, d + 0.0525, 0x6d7275);
  const mark = [[-0.02, 0.022], [-0.007, -0.004], [0, 0.009], [0.007, -0.004], [0.02, 0.022]], low = [[-0.026, 0.008], [-0.012, -0.024], [0, 0.002], [0.012, -0.024], [0.026, 0.008]];
  for (const path of [mark, low]) for (let i = 1; i < path.length; i++) b.bar([...path[i - 1], d + 0.0545], [...path[i], d + 0.0545], 0.0019, 0x6d7275, metal, 4);
  b.cylinder(R * 0.86, -0.012, d + 0.003, 0.004, 0.02, black, 0, 1, 8, PI / 2);
  const wheel = b.build(new T.Group());
  wheel.userData.radius = r;
  return wheel;
}
