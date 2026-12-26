// Mitsubishi Pajero Wide Exceed, the five-door of the nineties: two-tone paint
// with a gold line, blistered wings, chrome guard with driving lamps and the
// covered spare wheel. Metres from the middle of the wheelbase, +X to the front.
import * as T from 'three';
import { pajeroInterior } from './pajero-cabin.js';
import { coachwork, mix, line, skin, opening, sweep, slab, tubeSection, sheet } from './skins.js';

const { PI, sin, cos, sqrt, abs, max } = Math;
const sides = [-1, 1], lit = 1, paint = 2, metal = 3;
const black = 0x0c0d0f, rubber = 0x1a1b1d, plastic = 0x202226, chrome = 0xe9ebec, steel = 0xa9aeb1;
const amber = 0xff8d1f, ruby = 0xb01019, gold = 0xc9a24a, navy = 0x10131b, white = 0xffffff;
const axle = 1.3625, wheelY = 0.385, track = 1.48;
const arch = { y: 0.4, r: 0.452 };

// Roof, pillars and sides. From the centre line over the roof edge (3) and the
// bottom of the windows (5) to the gold line (6), the cladding (7) and the sill.
export const cabin = skin([
  [[0.3, 1.792, 0], [0.295, 1.788, 0.3], [0.27, 1.776, 0.52], [0.225, 1.742, 0.655], [0.48, 1.485, 0.735], [0.765, 1.2, 0.8], [0.785, 1.065, 0.825], [0.785, 0.76, 0.83], [0.785, 0.47, 0.8]],
  [[-0.02, 1.836, 0], [-0.023, 1.832, 0.3], [-0.035, 1.814, 0.54], [-0.055, 1.756, 0.672], [-0.045, 1.485, 0.749], [-0.035, 1.2, 0.808], [-0.035, 1.065, 0.832], [-0.035, 0.76, 0.836], [-0.035, 0.47, 0.806]],
  [[-0.38, 1.858, 0], [-0.38, 1.854, 0.3], [-0.38, 1.835, 0.55], [-0.38, 1.768, 0.679], [-0.38, 1.487, 0.753], [-0.38, 1.2, 0.811], [-0.38, 1.065, 0.834], [-0.38, 0.76, 0.838], [-0.38, 0.47, 0.808]],
  [[-1.2, 1.872, 0], [-1.2, 1.868, 0.3], [-1.2, 1.848, 0.552], [-1.2, 1.777, 0.682], [-1.215, 1.49, 0.755], [-1.235, 1.2, 0.812], [-1.245, 1.065, 0.834], [-1.25, 0.76, 0.838], [-1.25, 0.47, 0.808]],
  [[-1.76, 1.868, 0], [-1.76, 1.864, 0.3], [-1.76, 1.844, 0.548], [-1.76, 1.772, 0.676], [-1.81, 1.49, 0.75], [-1.86, 1.2, 0.808], [-1.88, 1.065, 0.83], [-1.89, 0.76, 0.834], [-1.89, 0.47, 0.806]],
  [[-1.965, 1.855, 0], [-1.965, 1.851, 0.3], [-1.96, 1.831, 0.54], [-1.945, 1.76, 0.662], [-2.03, 1.49, 0.735], [-2.115, 1.2, 0.795], [-2.145, 1.065, 0.818], [-2.165, 0.76, 0.824], [-2.165, 0.47, 0.8]],
  [[-2.018, 1.828, 0], [-2.018, 1.824, 0.3], [-2.013, 1.803, 0.53], [-1.998, 1.742, 0.632], [-2.088, 1.485, 0.702], [-2.178, 1.2, 0.76], [-2.21, 1.065, 0.782], [-2.23, 0.76, 0.79], [-2.23, 0.47, 0.77]],
  [[-2.044, 1.775, 0], [-2.044, 1.772, 0.3], [-2.04, 1.757, 0.5], [-2.03, 1.715, 0.588], [-2.12, 1.48, 0.65], [-2.215, 1.2, 0.7], [-2.247, 1.065, 0.716], [-2.267, 0.76, 0.725], [-2.267, 0.47, 0.72]],
], true);

const screen = skin([
  [[0.3, 1.792, 0], [0.295, 1.788, 0.3], [0.27, 1.776, 0.52], [0.225, 1.742, 0.655]],
  [[0.566, 1.503, 0], [0.558, 1.5, 0.33], [0.53, 1.494, 0.59], [0.48, 1.485, 0.735]],
  [[0.825, 1.212, 0], [0.818, 1.211, 0.35], [0.8, 1.208, 0.62], [0.765, 1.2, 0.8]],
], true);

const hood = skin([
  [[0.825, 1.212, 0], [0.818, 1.211, 0.35], [0.8, 1.208, 0.62], [0.765, 1.2, 0.8], [0.785, 1.065, 0.825]],
  [[1.17, 1.186, 0], [1.167, 1.184, 0.345], [1.16, 1.174, 0.605], [1.15, 1.137, 0.768], [1.15, 1.05, 0.813]],
  [[1.56, 1.143, 0], [1.557, 1.141, 0.33], [1.55, 1.13, 0.58], [1.54, 1.092, 0.737], [1.535, 1.02, 0.79]],
  [[1.82, 1.093, 0], [1.815, 1.091, 0.32], [1.795, 1.08, 0.56], [1.77, 1.05, 0.705], [1.755, 0.994, 0.768]],
  [[1.905, 1.052, 0], [1.898, 1.05, 0.31], [1.872, 1.04, 0.545], [1.835, 1.01, 0.682], [1.79, 0.984, 0.752]],
], true);

const tailgate = skin([
  [[-2.044, 1.775, 0], [-2.044, 1.772, 0.3], [-2.04, 1.757, 0.5], [-2.03, 1.715, 0.588]],
  [[-2.135, 1.482, 0], [-2.134, 1.482, 0.33], [-2.128, 1.481, 0.55], [-2.12, 1.48, 0.65]],
  [[-2.232, 1.2, 0], [-2.231, 1.2, 0.36], [-2.225, 1.2, 0.59], [-2.215, 1.2, 0.7]],
  [[-2.264, 1.065, 0], [-2.263, 1.065, 0.37], [-2.257, 1.065, 0.6], [-2.247, 1.065, 0.716]],
  [[-2.284, 0.76, 0], [-2.283, 0.76, 0.37], [-2.277, 0.76, 0.61], [-2.267, 0.76, 0.725]],
  [[-2.284, 0.47, 0], [-2.283, 0.47, 0.37], [-2.277, 0.47, 0.61], [-2.267, 0.47, 0.72]],
], true);

// Nose between the bumper and the bonnet; columns run round to the wing.
const nose = skin([
  [[1.94, 0.73, 0], [1.936, 0.73, 0.2], [1.922, 0.73, 0.4], [1.895, 0.73, 0.56], [1.853, 0.73, 0.685], [1.795, 0.73, 0.762], [1.71, 0.73, 0.797]],
  [[1.932, 0.9, 0], [1.928, 0.9, 0.2], [1.913, 0.9, 0.4], [1.884, 0.9, 0.56], [1.842, 0.895, 0.683], [1.785, 0.885, 0.76], [1.71, 0.875, 0.796]],
  [[1.905, 1.052, 0], [1.901, 1.0505, 0.2], [1.888, 1.046, 0.4], [1.868, 1.038, 0.555], [1.835, 1.01, 0.682], [1.79, 0.984, 0.752], [1.71, 1, 0.777]],
], true);

const bumperPlan = [[2.05, 0], [2.045, 0.25], [2.025, 0.46], [1.98, 0.64], [1.9, 0.78], [1.79, 0.862], [1.655, 0.888]];
const bumper = skin([[0.772, -0.13], [0.774, -0.03], [0.755, 0], [0.7, 0.014], [0.6, 0.018], [0.52, 0.006], [0.478, -0.03], [0.462, -0.13]].map(([y, d]) =>
  bumperPlan.map(([x, z], i) => {
    const t = i / 6, a = t ** 2.4 * (PI / 2);
    return [x + d * cos(a), y, z + d * sin(a) * (z ? 1 : 0)];
  })), true);
const rearPlan = [[-2.4, 0], [-2.396, 0.3], [-2.38, 0.55], [-2.34, 0.72], [-2.26, 0.82], [-2.12, 0.872], [-1.84, 0.888]];
const rearBumper = skin([[0.772, -0.16], [0.774, -0.03], [0.755, 0], [0.7, 0.012], [0.6, 0.014], [0.52, 0.004], [0.478, -0.03], [0.465, -0.13]].map(([y, d]) =>
  rearPlan.map(([x, z], i) => {
    const a = (i / 6) ** 1.8 * (PI / 2);
    return [x - d * cos(a), y, z + d * sin(a) * (z ? 1 : 0)];
  })), true);

const windows = {
  screen: opening([[0.13, -2.78], [1.87, -2.86], [1.87, 2.86], [0.13, 2.78]], 0.12),
  front: opening([[0.13, 3.15], [1.93, 3.13], [1.93, 4.96], [0.07, 4.96]], [0.05, 0.05, 0.04, 0.03]),
  rear: opening([[2.07, 3.13], [2.965, 3.13], [2.965, 4.96], [2.07, 4.96]], 0.05),
  quarter: opening([[3.05, 3.13], [4.62, 3.16], [4.68, 4.96], [3.05, 4.96]], [0.04, 0.16, 0.26, 0.04]),
  back: opening([[0.16, -2.72], [1.86, -2.78], [1.86, 2.78], [0.16, 2.72]], 0.16),
};

// Height and width of the body along the gold line, from the two nets above.
const waist = [...line(48, (t) => hood.at(4 * (1 - t), 4)), ...line(80, (t) => cabin.at(5 * t, 6)).slice(1)];
function goldLine(x) {
  let i = 1;
  while (i < waist.length - 1 && waist[i][0] > x) i++;
  const a = waist[i - 1], c = waist[i], t = Math.min(1, max(0, (x - a[0]) / (c[0] - a[0] || 1)));
  return [mix(a[1], c[1], t), mix(a[2], c[2], t)];
}
const opened = (x) => {
  const dx = abs(x) - axle;
  return abs(dx) < arch.r ? arch.y + sqrt(arch.r ** 2 - dx * dx) : 0.47;
};
// Lower side: the same section everywhere, hung from the gold line.
const flank = (x, y, s, d = 0) => {
  const [top, z] = goldLine(x), k = max(0, top - y);
  return [x, y, s * (z + 0.006 * sin((Math.min(1, k / 0.3) * PI) / 2) - 0.03 * max(0, (0.76 - y) / 0.29) ** 2 + d)];
};
const stations = [...new Set([
  ...line(56, (t) => mix(-1.86, 1.79, t)),
  ...[-axle, axle].flatMap((a) => line(28, (t) => a - arch.r * cos(PI * t))),
])].filter((x) => x <= 1.79 && x >= -1.86).sort((a, b) => a - b);

export function pajeroBody(b, brake, map, tag, color, inside, wing, far = false) {
  const { n, cover, around, glass, joint } = coachwork(b, { color, lining: 0xa39d95, far, inside, seal: rubber });
  const bare = { lined: false };
  // Roof and corner pillars, then the windows on each side in their black frames.
  cover(cabin, 44, 30, [0, 7, -3, 3]);
  around(screen, windows.screen, [0, 2, -3, 3]);
  glass(screen, windows.screen, 1, { trim: false });
  joint(cabin, (t) => [0.02, mix(-4.9, 4.9, t)]);
  around(tailgate, windows.back, [0, 2, -3, 3]);
  glass(tailgate, windows.back, 1, { trim: false, key: 'panorama' });
  tailgate.patch(b, n(6), n(16), [2, 3, -3, 3], color, paint);
  tailgate.patch(b, n(8), n(16), [3, 4, -3, 3], navy, paint, { key: 'satin' });
  tailgate.patch(b, n(4), n(16), [4, 5, -3, 3], color, paint);
  for (const s of sides) {
    around(cabin, windows.front, [0, 2, 3, 5], s, 0x121418);
    around(cabin, windows.rear, [2, 3, 3, 5], s, 0x121418);
    around(cabin, windows.quarter, [3, 5, 3, 5], s);
    cover(cabin, 10, 14, [5, 7, 3 * s, 5 * s]);
    glass(cabin, windows.front, s, { trim: false });
    glass(cabin, windows.rear, s, { trim: false });
    glass(cabin, windows.quarter, s, { trim: false, key: 'panorama' });
    cover(cabin, 48, 4, [0, 7, 5 * s, 6 * s], bare);
    // Dark band and light cladding, cut out round the wheels.
    const steps = far ? stations.filter((_, i) => i % 5 === 0) : stations;
    for (const [low, high, c] of [[0.76, 9, navy], [0.47, 0.76, color]]) {
      b.surface(steps.length - 1, far ? 1 : 4, (u, v, i) => {
        const x = steps[i], top = Math.min(high, goldLine(x)[0]), bottom = Math.min(top, max(low, opened(x)));
        return flank(x, mix(bottom, top, v), s);
      }, c, paint, c === navy ? 'satin' : '', s < 0);
    }
    cabin.patch(b, n(10), n(4), [4, 7, 6 * s, 7 * s], navy, paint, { key: 'satin' });
    cabin.patch(b, n(10), n(3), [4, 7, 7 * s, 8 * s], color, paint);
    // Silver side of the A-pillar over the black frame.
    cabin.panel(b, n(20), 1, (u, v) => [mix(0, 0.055, v), s * mix(3.02, 5, u)], color, paint, { d: 0.0015 });
    blister(b, s, axle, color, far);
    blister(b, s, -axle, color, far);
    housing(b, s, far);
  }
  cover(hood, 40, 40, [0, 4, -4, 4], bare);
  nose.patch(b, 2, n(36), [0, 2, -6, 6], 0x0f1114, paint);
  bumper.patch(b, n(20), n(60), [0, 7, -6, 6], color, paint);
  rearBumper.patch(b, n(18), n(60), [0, 7, -6, 6], color, paint);
  // Workshop wing over the back window.
  if (wing) {
    for (const s of sides) b.box(-1.86, 1.9, s * 0.42, 0.18, 0.11, 0.03, black);
    b.box(-1.92, 1.957, 0, 0.32, 0.034, 1.24, black, 0, '', null, 0, 0, -0.1);
  }
  b.box(-0.05, 0.42, 0, 4.1, 0.09, 1.1, black);
  b.box(0, 0.45, 0, 1.76, 0.05, 1.56, black);
  if (far) return distantTrim(b, color);
  frontEnd(b, map, tag, color);
  rearEnd(b, brake, map, tag, color);
  for (const s of sides) trimSide(b, s, map, color, inside);
  details(b, color);
  pajeroInterior(b, inside, map, { cabin, tailgate, screen });
}

// Wide wing extension, swelling out of the panel round each wheel.
function blister(b, s, a, color, far) {
  const steps = far ? 10 : 40, from = -0.2, to = PI + 0.2;
  const profile = [[0.118, -0.004], [0.108, 0.01], [0.09, 0.03], [0.06, 0.05], [0.026, 0.06], [0.004, 0.061], [-0.008, 0.052], [-0.008, -0.06]];
  const at = (u, v, i, j) => {
    const w = mix(from, to, u), [d, h] = profile[j], r = arch.r + d, x = a + r * cos(w), y = max(0.455, arch.y + r * sin(w));
    const front = a > 0, limit = front ? 1.79 : -1.86, X = front ? Math.min(x, 1.86) : max(x, -1.95);
    const base = flank(front ? Math.min(X, limit) : max(X, limit), Math.min(y, goldLine(X)[0]), 1);
    return [X, y, s * (base[2] + h)];
  };
  sheet(b, steps, profile.length - 1, at, [0, 0.5, s], color, paint);
}
function housing(b, s, far) {
  const steps = far ? 6 : 22;
  for (const a of [-axle, axle]) {
    const ring = line(steps, (t) => [a - arch.r * cos(PI * t), arch.y + arch.r * sin(PI * t)]);
    sheet(b, steps, 1, (u, v, i) => [...ring[i], s * mix(0.86, 0.56, v)], [0, -1, 0], black);
    sheet(b, steps, 1, (u, v, i) => [ring[i][0], mix(0.42, ring[i][1], v), s * 0.56], [0, 0, s], black);
  }
}

function distantTrim(b, color) {
  hood.panel(b, 4, 1, (u, v) => [mix(1.15, 1.5, u), mix(-0.46, 0.46, v)], 0x0b0c0d, 0, { d: 0.02 });
  for (const s of sides) {
    nose.patch(b, 1, 4, [0.55, 1.75, 2.15 * s, 5.2 * s], 0xfff2d8, lit, { d: 0.01 });
    cabin.patch(b, 2, 3, [5.9, 7, 5.9 * s, 6.95 * s], ruby, lit, { d: 0.012 });
    b.bar([2.11, 0.55, s * 0.36], [2.1, 1, s * 0.35], 0.026, chrome, metal, 5);
    b.cylinder(2.13, 0.87, s * 0.17, 0.09, 0.07, 0xf2c630, lit, 1, 10, 0, PI / 2);
    b.box(0, 0.4, s * 0.86, 1.66, 0.045, 0.1, steel, metal);
    b.box(0.56, 1.29, s * 0.93, 0.09, 0.15, 0.17, chrome, metal);
  }
  b.bar([2.08, 1.06, -0.35], [2.08, 1.06, 0.35], 0.026, chrome, metal, 5);
  b.cylinder(-2.42, 1, 0, 0.39, 0.25, 0x5e6165, paint, 1, 18, 0, PI / 2);
}

// Three red lozenges meeting in the middle; `place` puts them on any face.
function emblem(b, place, r, c, flip) {
  for (let i = 0; i < 3; i++) {
    const a = PI / 2 + (i * 2 * PI) / 3;
    const pts = [[0, 0], [r * 0.577 * cos(a - PI / 6), r * 0.577 * sin(a - PI / 6)], [r * cos(a), r * sin(a)], [r * 0.577 * cos(a + PI / 6), r * 0.577 * sin(a + PI / 6)]];
    const at = (u, v) => place(...(v ? (u ? pts[2] : pts[3]) : u ? pts[1] : pts[0]));
    b.surface(1, 1, at, c, paint, '', flip);
  }
}

const words = (map, key, text, ink, font, w = 512, h = 96) =>
  map('unit-road-pajero-' + key, w, h, (c) => {
    c.fillStyle = ink;
    c.font = font;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, w / 2, h * 0.53, w * 0.97);
  });

function frontEnd(b, map, tag, color) {
  // Grille: bright frame, five slats and the badge.
  nose.patch(b, 2, 24, [0.42, 1.86, -2.02, 2.02], black, 0, { d: 0.004 });
  const bar = (u, r, c, h = 0.01) => sweep(b, nose.trace(28, (t) => [u, mix(-2.02, 2.02, t)], h), slab(0.012, r, 0.004), c, metal);
  for (let i = 0; i < 5; i++) bar(0.62 + i * 0.255, 0.017, 0x9aa0a3, 0.012);
  bar(1.88, 0.026, chrome, 0.013);
  bar(0.4, 0.018, chrome, 0.012);
  for (const s of sides) sweep(b, nose.trace(6, (t) => [mix(0.4, 1.88, t), s * 2.03], 0.012), slab(0.016, 0.014, 0.004), chrome, metal);
  const [bx, by] = nose.at(1.1, 0, 0.026);
  emblem(b, (z, y) => [bx - y * 0.09, by + 0.004 + y, -z], 0.062, 0xd0141c, false);
  for (const s of sides) {
    // Lamps: bright bowl with a round reflector, then the turn lamp at the corner.
    const lens = (v0, v1, c, mode, d, u0 = 0.5, u1 = 1.72) => nose.patch(b, 4, 10, [u0, u1, v0 * s, v1 * s], c, mode, { d });
    lens(2.12, 5.42, 0x2a2d30, metal, 0.004, 0.42, 1.8);
    lens(2.17, 3.98, 0xb9c2c6, 0, 0.008);
    lens(4.05, 5.36, 0xe9e2d5, metal, 0.008);
    lens(4.1, 5.3, 0xffa84a, lit, 0.0105, 0.98, 1.66);
    const [x, y, z] = nose.at(1.1, 3.05 * s, 0.012), [nx, , nz] = nose.normal(1.1, 3.05 * s), turn = Math.atan2(-nz, nx);
    const disc = (r, d, h, c, m) => b.shape(new T.CylinderGeometry(r, r, h, 36).rotateZ(-PI / 2), x + nx * d, y, z + nz * d, 1, 1, 1, c, m, '', 0, turn, 0);
    disc(0.097, 0, 0.008, 0x8d9497, metal);
    disc(0.093, 0.003, 0.008, 0xe3e9ea, 0);
    disc(0.068, 0.006, 0.006, 0xfff3da, lit);
    for (const u of [0.46, 1.77]) sweep(b, nose.trace(16, (t) => [u, s * mix(2.12, 5.4, t)], 0.009), tubeSection(0.006, 6), 0x15171a);
    for (const v of [2.13, 4.015, 5.4]) sweep(b, nose.trace(6, (t) => [mix(0.46, 1.77, t), s * v], 0.009), tubeSection(0.006, 6), 0x15171a);
    for (let i = 1; i < 9; i++) sweep(b, nose.trace(4, (t) => [mix(0.52, 1.7, t), s * mix(2.2, 3.95, i / 9)], 0.0135), tubeSection(0.0011, 4), 0xaeb6b8, metal);
    // Moulded steps in the corner of the bumper.
    for (const u of [2.55, 2.95, 3.35]) sweep(b, bumper.trace(18, (t) => [u, s * mix(3.05, 5.95, t)], 0.0005), tubeSection(0.0035, 5), 0x4e4f50);
    bumper.patch(b, 3, 4, [3.4, 4.7, 2.18 * s, 2.62 * s], black, 0, { d: 0.003 });
    // Chrome guard: the hoop's leg and the loop round the lamp.
    const leg = [[2.07, 0.47, 0.36], [2.112, 0.56, 0.362], [2.122, 0.75, 0.362], [2.115, 0.95, 0.356], [2.095, 1.03, 0.335], [2.08, 1.072, 0.28], [2.073, 1.085, 0.2], [2.071, 1.088, 0]];
    sweep(b, leg.map(([X, Y, Z]) => [X, Y, s * Z]), tubeSection(0.0245, 12), chrome, metal);
    const loop = [[2.112, 0.985, 0.36], [2.06, 1.035, 0.47], [1.985, 1.048, 0.63], [1.885, 1.035, 0.79], [1.815, 1.005, 0.862], [1.785, 0.95, 0.887], [1.79, 0.88, 0.89], [1.83, 0.832, 0.875], [1.92, 0.812, 0.82], [2.02, 0.806, 0.68], [2.09, 0.805, 0.5], [2.118, 0.805, 0.37]];
    sweep(b, loop.map(([X, Y, Z]) => [X, Y, s * Z]), tubeSection(0.0165, 10), chrome, metal);
    // Yellow driving lamp in its chrome shell.
    const lx = 2.095, ly = 0.905, lz = s * 0.168;
    b.ball(lx - 0.012, ly, lz, 0.075, 0.094, 0.094, chrome, metal);
    b.cylinder(lx + 0.024, ly, lz, 0.096, 0.052, chrome, metal, 1, 36, 0, PI / 2);
    b.cylinder(lx + 0.0465, ly, lz, 0.088, 0.012, 0x8d7413, metal, 1, 36, 0, PI / 2);
    b.ball(lx + 0.05, ly, lz, 0.013, 0.083, 0.083, 0xf6c21c, lit);
    for (let i = -3; i <= 3; i++) {
      const h = 0.078 * sqrt(1 - (i / 3.7) ** 2);
      b.bar([lx + 0.0605, ly - h, lz + i * 0.0215], [lx + 0.0605, ly + h, lz + i * 0.0215], 0.0012, 0xb98c10, 0, 4);
    }
    b.box(lx + 0.062, ly, lz, 0.004, 0.015, 0.13, 0x1a1b1d);
    b.bar([lx, ly - 0.085, lz], [2.1, 0.775, lz], 0.011, steel, metal, 8);
  }
  // Plate of the guard with the name, the air intake and the number.
  sweep(b, [[2.113, 0.742, -0.345], [2.113, 0.742, 0.345]], slab(0.02, 0.092, 0.008), 0xc9cdcf, metal);
  b.face(2.1245, 0.743, 0, 0.44, 0.062, words(map, 'guard', 'PAJERO', '#3d4144', 'bold 86px Arial'), white, 0, 0, PI / 2);
  bumper.patch(b, 6, 14, [4.35, 6.05, -1.62, 1.62], black, 0, { d: 0.004 });
  for (let i = 0; i < 3; i++) sweep(b, bumper.trace(18, (t) => [4.7 + i * 0.42, mix(-1.55, 1.55, t)], 0.008), slab(0.008, 0.008, 0.002), 0x2d3033);
  b.box(2.083, 0.632, 0, 0.012, 0.125, 0.37, black);
  b.face(2.0905, 0.632, 0, 0.345, 0.112, tag, white, 0, 0, PI / 2);
}

function rearEnd(b, brake, map, tag, color) {
  for (const s of sides) {
    // Tall corner lamps in three parts behind black guards.
    const part = (v0, v1, c, mode, d, target = b) => {
      cabin.patch(target, 8, 3, [5.72, 7, v0 * s, v1 * s], c, mode, { d });
      tailgate.patch(target, 3, 3, [v0 - 3, v1 - 3, 2.6 * s, 3 * s], c, mode, { d });
    };
    part(5.8, 6.985, 0x17181a, 0, 0.006);
    part(5.86, 6.2, ruby, lit, 0.013);
    part(6.24, 6.58, amber, lit, 0.013);
    part(6.62, 6.94, ruby, lit, 0.013);
    const glow = (v0, v1) => {
      cabin.patch(brake, 6, 2, [5.85, 7, v0 * s, v1 * s], 0xff2416, lit, { d: 0.0155 });
      tailgate.patch(brake, 2, 2, [v0 - 3, v1 - 3, 2.66 * s, 3 * s], 0xff2416, lit, { d: 0.0155 });
    };
    glow(5.9, 6.16);
    glow(6.66, 6.9);
    for (const u of [2.55, 2.95, 3.35]) sweep(b, rearBumper.trace(18, (t) => [u, s * mix(2.9, 5.95, t)], 0.0005), tubeSection(0.0035, 5), 0x4e4f50);
    rearBumper.patch(b, 3, 6, [4.05, 4.75, 2.2 * s, 2.75 * s], ruby, 0, { d: 0.004 });
    sweep(b, tailgate.trace(20, (t) => [mix(0.08, 4.6, t), s * mix(2.86, 2.55, Math.min(1, t * 1.6))], 0.0005), tubeSection(0.0032, 5), black);
  }
  // Lip over the back window, with the high lamp.
  sweep(b, cabin.trace(24, (t) => [6.55, mix(-2.6, 2.6, t)], 0.004).map(([x, y, z]) => [x - 0.03, y + 0.002, z]), slab(0.09, 0.022, 0.009), color, paint);
  b.box(-2.058, 1.752, 0, 0.012, 0.02, 0.2, ruby, lit);
  brake.box(-2.065, 1.752, 0, 0.006, 0.016, 0.19, 0xff2416, lit);
  sweep(b, rearBumper.trace(20, (t) => [1.45, mix(-2.2, 2.2, t)], 0.004), slab(0.09, 0.006, 0.002), 0x232528);
  // Spare wheel: tyre and the two-part shell round it.
  const x = -2.3, y = 1.0, z = -0.02, ring = (rows, c, mode, k = 44) => b.surface(k, rows.length - 1, (u, v, i, j) => [x - rows[j][1], y + rows[j][0] * sin(2 * PI * u), z + rows[j][0] * cos(2 * PI * u)], c, mode);
  ring([[0.2, 0], [0.372, 0.01], [0.388, 0.035], [0.388, 0.13], [0.392, 0.132]], rubber, 0);
  ring([[0.392, 0.128], [0.398, 0.14], [0.398, 0.2], [0.386, 0.226], [0.352, 0.241], [0.33, 0.243], [0.322, 0.235], [0.29, 0.236], [0, 0.247]], 0x64676b, paint);
  ring([[0.4, 0.13], [0.404, 0.139], [0.4, 0.148]], 0x1b1c1e, 0);
  b.face(x - 0.2475, y + 0.02, z, 0.4, 0.085, words(map, 'spare', 'PAJERO', '#dfe3e4', 'italic bold 84px Arial'), white, 0, 0, -PI / 2);
  emblem(b, (h, v) => [x - 0.248, y + 0.155 + v, z + h], 0.045, 0xd0141c, false);
  b.box(-2.285, 0.93, 0.47, 0.02, 0.03, 0.14, black);
  b.bar([-2.302, 0.945, 0.41], [-2.302, 0.945, 0.53], 0.011, chrome, metal, 8);
  b.box(-2.425, 0.61, -0.33, 0.012, 0.125, 0.37, black);
  b.shape(new T.PlaneGeometry(1, 1), -2.4325, 0.61, -0.33, 0.345, 0.112, 1, white, 0, tag, 0, -PI / 2);
  for (const dz of [-0.13, 0.13]) b.box(-2.43, 0.683, -0.33 + dz, 0.02, 0.014, 0.05, 0xf4edd8, lit);
  // Wiper, washer, exhaust.
  b.bar(tailgate.at(1.93, 0.5, 0.014), tailgate.at(1.6, -1.6, 0.02), 0.006, black, 0, 6);
  b.cylinder(-2.3, 0.4, -0.52, 0.03, 0.22, steel, metal, 1, 18, 0, PI / 2);
  b.cylinder(-2.411, 0.4, -0.52, 0.025, 0.004, black, 0, 1, 18, 0, PI / 2);
}

function trimSide(b, s, map, color, inside) {
  const cut = (net, count, at) => sweep(b, net.trace(count, at, 0.0005), tubeSection(0.0032, 5), 0x0b0c0d);
  const lower = (x, y, d) => flank(x, y, s, d);
  // Gold line with a dark shadow under it, from the lamp to the tail.
  sweep(b, hood.trace(30, (t) => [mix(3.98, 0, t), s * 3.99], 0.0015), slab(0.004, 0.0075, 0.001), gold, metal);
  sweep(b, cabin.trace(60, (t) => [mix(0, 5.7, t), s * 5.985], 0.0015), slab(0.004, 0.0075, 0.001), gold, metal);
  // Door gaps.
  cut(cabin, 6, (t) => [0.03, s * mix(5, 6, t)]);
  sweep(b, line(8, (t) => lower(0.762, mix(1.065, 0.5, t), 0.0005)), tubeSection(0.0032, 5), 0x0b0c0d);
  cut(cabin, 18, (t) => [2, s * mix(3.06, 6, t)]);
  sweep(b, line(8, (t) => lower(-0.38, mix(1.065, 0.5, t), 0.0005)), tubeSection(0.0032, 5), 0x0b0c0d);
  cut(cabin, 18, (t) => [3.005, s * mix(3.06, 6, t)]);
  sweep(b, line(18, (t) => lower(mix(-0.86, 0.762, t), 0.497, 0.0005)), tubeSection(0.0032, 5), 0x0b0c0d);
  // Rain gutter, and smoked visors over the door windows.
  sweep(b, cabin.trace(48, (t) => [mix(0.03, 5.6, t), s * 3.02], 0.004), slab(0.02, 0.012, 0.004), 0x33363a);
  for (const [u0, u1] of [[0.12, 1.92], [2.08, 2.96]])
    cabin.panel(b, 20, 3, (u, v) => {
      const k = mix(u0, u1, u), drop = u0 < 1 ? 0.52 * Math.min(1, 0.45 + u * 1.6) : 0.52;
      return [k + (u0 < 1 ? 0.02 * v * (1 - u) : 0), s * (3.1 + drop * v)];
    }, white, 0, { key: 'panorama', d: 0.02 });
  // Fixed pane and bar in the rear door.
  sweep(b, cabin.trace(10, (t) => [2.66, s * mix(3.12, 4.98, t)], 0.004), slab(0.01, 0.026, 0.003), 0x121418);
  // Grooves in the cladding, handles, lamps, badges and the filler flap.
  for (const y of [0.735, 0.708, 0.681]) sweep(b, line(30, (t) => lower(mix(-0.83, 0.83, t), y, 0.0005)), tubeSection(0.0034, 5), 0x55585a);
  sweep(b, line(30, (t) => lower(mix(-0.86, 0.86, t), 0.763, 0.002)), slab(0.007, 0.009, 0.002), 0x1a1c20);
  for (const x of [-0.2, -1.07]) {
    b.box(x, 0.995, lower(x, 0.995, -0.001)[2], 0.15, 0.056, 0.01, 0x08090a);
    sweep(b, line(8, (t) => lower(x + mix(-0.082, 0.082, t), 1.007, 0.01 + 0.014 * sin(PI * t) ** 0.6)), slab(0.012, 0.034, 0.005), chrome, metal);
    if (x > -1) b.cylinder(...lower(x + 0.02, 0.945, 0.002), 0.011, 0.006, chrome, metal, 1, 14, PI / 2);
  }
  b.ball(...lower(0.885, 0.93, 0.004), 0.028, 0.024, 0.012, amber, lit);
  const badge = (x, y, w, h, key) => { const [X, Y, Z] = lower(x, y, 0.004); b.face(X, Y, Z, w, h, key, white, 0, 0, s > 0 ? 0 : PI); };
  badge(0.885, 0.998, 0.16, 0.03, words(map, 'wide', 'WIDE EXCEED', '#e0bd6a', 'bold 74px Arial'));
  const [qx, qy, qz] = cabin.at(4.05, s * 5.72, 0.004);
  b.shape(new T.PlaneGeometry(1, 1), qx, qy, qz, 0.52, 0.068, 1, white, 0, words(map, 'v6', 'DOHC 24V  V6 3500', '#b98a3a', 'bold 58px Arial', 640, 84), s > 0 ? -0.15 : 0.15, s > 0 ? 0 : PI);
  if (s < 0) {
    const flap = line(28, (t) => {
      const a = 2 * PI * t, k = (v) => Math.sign(v) * abs(v) ** 0.3;
      return cabin.at(4.55 + 0.2 * k(cos(a)), s * (6.46 + 0.2 * k(sin(a))), 0.001);
    });
    sweep(b, flap, tubeSection(0.003, 5), 0x3c414a);
  }
  // Step below the doors and mud flaps behind the wheels.
  sweep(b, [[-0.87, 0.395, s * 0.845], [0.87, 0.395, s * 0.845]], slab(0.13, 0.036, 0.012), 0xb9bdbf, metal);
  for (let i = 0; i < 4; i++) b.box(0, 0.4145, s * (0.805 + i * 0.027), 1.68, 0.004, 0.012, 0x222427);
  for (const x of [-0.6, 0, 0.6]) b.box(x, 0.415, s * 0.76, 0.05, 0.02, 0.14, black);
  for (const x of [0.875, -1.855]) b.box(x, 0.35, s * 0.755, 0.012, 0.26, 0.24, plastic);
  // Chrome door mirror. The one in the cockpit reflects the street.
  const [x, y, z] = [0.56, 1.29, s * 0.955];
  b.box(0.62, 1.245, s * 0.815, 0.13, 0.05, 0.05, black);
  b.bar([0.61, 1.25, s * 0.82], [x + 0.03, y - 0.03, z - s * 0.06], 0.022, black, 0, 10);
  if (inside) return;
  sweep(b, [[x + 0.055, y, z], [x + 0.02, y, z], [x - 0.036, y, z]], slab(0.2, 0.145, 0.04), chrome, metal);
  b.box(x - 0.039, y, z, 0.006, 0.118, 0.17, 0x94a6b3, metal);
}

// Air intake of the intercooler in the middle of the bonnet: a cowl that rises
// from a low lip, opens towards the front in three cells and fades out before the
// windscreen. `t` runs from the lip (0) to the back of the cowl (1).
const intake = { front: 1.455, back: 0.945, half: 0.215, mouth: [0.075, 0.32], wide: 0.158, lip: 0.014, crown: 0.05 };
const ease = (t) => { const k = Math.min(1, max(0, t)); return k * k * (3 - 2 * k); };
function bonnet(x, z, h = 0) {
  let low = 0, high = 4, v = z / 0.335;
  for (let i = 0; i < 18; i++) {
    const u = (low + high) / 2, p = hood.at(u, v);
    v *= abs(p[2]) > 1e-4 ? z / p[2] : 1;
    if (p[0] < x) low = u; else high = u;
  }
  return hood.at((low + high) / 2, v, h);
}
function scoop(b, color) {
  const { front, back, half, mouth, wide, lip, crown } = intake, long = front - back;
  const rise = (t, z) => {
    const [a, c] = mouth, k = ease((1 - abs(z) / (half + 0.075 * t)) / 0.3);
    const top = t < a ? lip * ease(t / a) : t < c ? mix(lip, crown, (t - a) / (c - a)) : crown * (1 - ease((t - c) / (1 - c)));
    return top * k;
  };
  const at = (t, z, h = 0) => bonnet(front - long * t, z, h);
  // Rounded outlines of the mouth and of the whole cowl, point by point.
  const outline = (a, w0, w1, t0, t1, k) => {
    const c = cos(a), s = sin(a), r = (n) => Math.sign(n) * abs(n) ** k, t = mix(t0, t1, (1 - r(c)) / 2);
    return [t, r(s) * mix(w0, w1, (t - t0) / (t1 - t0))];
  };
  const hole = (a) => outline(a, wide, wide * 0.9, ...mouth, 0.24), edge = (a) => outline(a, half, half + 0.075, 0, 1, 0.42);
  sheet(b, 56, 12, (u, v) => {
    const a = 2 * PI * u, [t0, z0] = hole(a), [t1, z1] = edge(a), k = v ** 1.15, t = mix(t0, t1, k), z = mix(z0, z1, k);
    return at(t, z, rise(t, z) + (v === 1 ? -0.003 : 0.0015));
  }, [0, 1, 0], color, paint);
  // Dark duct: down to the bonnet, with the walls and two fins between the cells.
  sheet(b, 56, 1, (u, v) => { const [t, z] = hole(2 * PI * u); return at(mix((mouth[0] + mouth[1]) / 2, t, v), z * v, 0.0018); }, [0, 1, 0], 0x050506);
  sheet(b, 56, 1, (u, v) => { const [t, z] = hole(2 * PI * u); return at(t, z, mix(0.001, rise(t, z) + 0.0015, v)); }, [0, 0, 1], 0x0b0c0d);
  sheet(b, 56, 1, (u, v) => { const [t, z] = hole(-2 * PI * u); return at(t, z, mix(0.001, rise(t, z) + 0.0015, v)); }, [0, 0, 1], 0x0b0c0d);
  sweep(b, line(56, (t) => { const [k, z] = hole(2 * PI * t); return at(k, z, rise(k, z) + 0.0005); }), tubeSection(0.0042, 6), color, paint);
  for (const z of [-0.054, 0.054])
    for (const s of sides)
      sheet(b, 5, 1, (u, v) => { const t = mix(mouth[0] + 0.01, mouth[1], u); return at(t, z + s * 0.0028, mix(0.001, rise(t, z) * 0.86, v)); }, [0, 0, s], color, paint);
  for (const z of [-0.054, 0.054]) sweep(b, line(5, (u) => { const t = mix(mouth[0] + 0.01, mouth[1], u); return at(t, z, rise(t, z) * 0.86); }), slab(0.0056, 0.003, 0.001), color, paint);
}

function details(b, color) {
  const cut = (at, count) => sweep(b, hood.trace(count, at, 0.0005), tubeSection(0.0032, 5), 0x0b0c0d);
  for (const s of sides) cut((t) => [mix(0.12, 3.93, t), s * mix(2.62, 2.5, t)], 34);
  cut((t) => [0.12, mix(-2.62, 2.62, t)], 30);
  sweep(b, screen.trace(28, (t) => [1.965, mix(-2.8, 2.8, t)], 0.006), slab(0.075, 0.014, 0.005), 0x17191b);
  for (const z of [-1.05, 0.75]) {
    const foot = screen.at(1.93, z, 0.02);
    b.cylinder(...foot, 0.014, 0.026, black, 0, 0.8, 12, 0, -0.7);
    b.bar(foot, screen.at(1.8, z + 0.75, 0.026), 0.0055, black);
    b.bar(screen.at(1.86, z + 0.05, 0.016), screen.at(1.72, z + 1.5, 0.016), 0.0055, black);
  }
  scoop(b, color);
  // The aerial by the pillar.
  b.bar([0.86, 1.18, -0.748], [0.79, 1.92, -0.71], 0.0026, chrome, metal, 5);
  b.cylinder(0.861, 1.185, -0.748, 0.013, 0.03, black, 0, 0.6, 12);
}

export const pajeroDecals = (map) =>
  map('unit-road-pajero-tyre', 2048, 96, (c) => {
    c.fillStyle = '#e9e7df';
    c.font = 'bold 74px Arial';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('GRAND TRAIL A/T', 512, 50, 720);
    c.fillText('265/70 R15', 1536, 50, 520);
  });

export function pajeroWheel(b) {
  const r = wheelY, d = 0.13, R = 0.204;
  const polar = (a, q, z) => [q * cos(a), q * sin(a), z];
  const lathe = (rows, c, mode = 0, k = 52) => b.surface(k, rows.length - 1, (u, v, i, j) => polar(2 * PI * u, ...rows[j]), c, mode);
  lathe([[R, -d], [r - 0.06, -d - 0.004], [r - 0.015, -d + 0.014], [r - 0.004, -d + 0.034], [r - 0.004, d - 0.034], [r - 0.016, d - 0.012], [r - 0.06, d + 0.005], [R + 0.016, d + 0.001], [R - 0.002, d - 0.012]], rubber);
  for (let i = 0; i < 46; i++) {
    const a = (i * PI) / 23;
    for (const [z, w, o] of [[-0.098, 0.05, 0.03], [-0.036, 0.056, 0], [0.036, 0.056, 0.05], [0.098, 0.05, 0.02]])
      b.box(...polar(a + o, r - 0.0045, z), 0.013, 0.037, w, 0x242528, 0, '', null, 0, 0, a + o);
  }
  b.surface(60, 1, (u, v) => polar(-2 * PI * u, mix(R + 0.05, R + 0.096, v), d + 0.0065), white, 0, 'unit-road-pajero-tyre');
  lathe([[R + 0.003, d - 0.008], [R + 0.001, d + 0.005], [R - 0.012, d + 0.004], [R - 0.018, d - 0.014], [R - 0.022, d - 0.07]], 0xd9dcde, metal);
  b.cylinder(0, 0, d - 0.075, R - 0.016, 0.01, 0x1d1f21, 0, 1, 44, PI / 2);
  // Six pairs of spokes, opening from the hub to the rim.
  for (let i = 0; i < 6; i++)
    for (const k of sides) {
      const a = (i * PI) / 3 + PI / 2, from = a + k * 0.16, to = a + k * 0.445;
      const mid = (v) => { const q = mix(0.058, R - 0.014, v); return [q, mix(from, to, v ** 0.75)]; };
      const spoke = (u, v, drop = 0) => {
        const [q, w] = mid(v), half = mix(0.0185, 0.0125, v), t = 2 * u - 1;
        return polar(w + (t * half) / q, q, d - 0.006 - 0.012 * v + 0.007 * (1 - t * t) - drop);
      };
      b.surface(6, 8, (u, v) => spoke(u, v), 0xdcdfe1, metal, '', true);
      for (const e of [0, 1]) b.surface(1, 8, (u, v) => spoke(e, v, 0.03 * u), 0x74797c, metal, '', !e);
    }
  lathe([[0.078, d - 0.03], [0.076, d - 0.004], [0.062, d + 0.003], [0.046, d + 0.003]], 0xd4d7d9, metal, 32);
  lathe([[0.046, d - 0.002], [0.044, d + 0.026], [0.036, d + 0.033], [0, d + 0.035]], chrome, metal, 28);
  emblem(b, (x, y) => [x, y, d + 0.0362], 0.024, 0x74797c, false);
  for (let i = 0; i < 6; i++) b.cylinder(...polar((i * PI) / 3, 0.061, d + 0.006), 0.0085, 0.018, 0x9fa4a7, metal, 1, 6, PI / 2);
  const wheel = b.build(new T.Group());
  wheel.userData.radius = r;
  return wheel;
}

export const pajeroModel = {
  body: (b, brake, map, tag, color, inside, wing) => pajeroBody(b, brake, map, tag, color, inside, wing),
  wheel: pajeroWheel,
  decals: pajeroDecals,
  axle,
  track,
  finish: 'paint',
  driverSide: 0.4,
  belt: 1.135,
  roof: 1.86,
  suv: true,
};

export function distantPajero(scene, b, color, wing) {
  pajeroBody(b, null, null, null, color, false, wing, true);
  for (const s of sides)
    for (const a of [-axle, axle]) {
      b.cylinder(a, wheelY, (s * track) / 2, wheelY, 0.26, rubber, 0, 1, 16, PI / 2);
      b.cylinder(a, wheelY, s * (track / 2 + 0.128), 0.205, 0.014, 0xc7cbce, metal, 1, 12, PI / 2);
    }
  const g = b.build(scene);
  g.userData.disposeGeometry = true;
  return g;
}
