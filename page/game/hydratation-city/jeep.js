// Jeep CJ-5 with the oversize tyres, black flares and roll bar most of them wear
// today. Metres from the middle of the wheelbase, +X towards the grille.
import * as T from 'three';
import { mix, line, skin, sweep, slab, tubeSection, sheet } from './skins.js';

const { PI, sin, cos, sqrt, abs, max } = Math;
const sides = [-1, 1], lit = 1, paint = 2, metal = 3;
const black = 0x0d0e10, rubber = 0x1a1b1c, plastic = 0x1e1f21, chrome = 0xe6e8e8, steel = 0xa3a8ab, amber = 0xff8a1c, ruby = 0xb30f16;

export const jeepProfile = {
  belt: 1.14,
  roof: 1.79,
  radius: 0.392,
  seat: -0.56,
  open: true,
  glass: [-1.4, -1, 0.06, 0.06, 0.66, 0],
};
const axle = 1.065, wheelY = 0.392;
const arch = { y: 0.47, r: 0.45 };

const hood = skin([
  [[0.05, 1.262, 0], [0.05, 1.26, 0.3], [0.05, 1.248, 0.55], [0.05, 1.215, 0.675], [0.05, 1.14, 0.718], [0.05, 0.98, 0.722], [0.05, 0.58, 0.722]],
  [[0.38, 1.258, 0], [0.38, 1.255, 0.28], [0.38, 1.243, 0.515], [0.38, 1.208, 0.638], [0.38, 1.13, 0.688], [0.38, 0.98, 0.705], [0.38, 0.58, 0.718]],
  [[0.6, 1.253, 0], [0.6, 1.25, 0.265], [0.6, 1.234, 0.475], [0.6, 1.198, 0.585], [0.6, 1.12, 0.622], [0.6, 0.97, 0.63], [0.6, 0.58, 0.64]],
  [[0.95, 1.239, 0], [0.95, 1.236, 0.24], [0.95, 1.217, 0.43], [0.95, 1.178, 0.53], [0.95, 1.1, 0.56], [0.95, 0.95, 0.564], [0.95, 0.6, 0.55]],
  [[1.22, 1.217, 0], [1.22, 1.213, 0.225], [1.22, 1.192, 0.4], [1.22, 1.152, 0.49], [1.22, 1.078, 0.515], [1.22, 0.93, 0.518], [1.22, 0.62, 0.5]],
  [[1.315, 1.193, 0], [1.313, 1.188, 0.218], [1.305, 1.167, 0.388], [1.298, 1.128, 0.473], [1.29, 1.06, 0.497], [1.285, 0.92, 0.5], [1.28, 0.62, 0.48]],
  [[1.352, 1.15, 0], [1.35, 1.146, 0.215], [1.342, 1.126, 0.38], [1.332, 1.09, 0.462], [1.322, 1.035, 0.485], [1.312, 0.91, 0.488], [1.305, 0.62, 0.47]],
  [[1.358, 1.118, 0], [1.356, 1.114, 0.214], [1.348, 1.098, 0.376], [1.338, 1.068, 0.456], [1.328, 1.02, 0.478], [1.318, 0.9, 0.48], [1.31, 0.62, 0.465]],
], true);

// Front wing: from the sill over the wheel and down in front of it.
const wingNet = [
  [[0.47, 0.58, 0.6], [0.47, 0.58, 0.68], [0.475, 0.58, 0.725], [0.495, 0.58, 0.748], [0.545, 0.58, 0.75]],
  [[0.525, 0.8, 0.6], [0.525, 0.8, 0.68], [0.532, 0.8, 0.735], [0.555, 0.795, 0.766], [0.605, 0.77, 0.772]],
  [[0.63, 0.965, 0.58], [0.63, 0.968, 0.68], [0.643, 0.955, 0.75], [0.668, 0.932, 0.782], [0.715, 0.892, 0.787]],
  [[0.85, 1.036, 0.54], [0.85, 1.036, 0.67], [0.858, 1.016, 0.755], [0.875, 0.985, 0.79], [0.9, 0.938, 0.795]],
  [[1.1, 1.03, 0.5], [1.1, 1.028, 0.66], [1.1, 1.008, 0.755], [1.1, 0.972, 0.79], [1.1, 0.924, 0.795]],
  [[1.32, 0.986, 0.488], [1.32, 0.981, 0.645], [1.316, 0.96, 0.745], [1.305, 0.927, 0.783], [1.285, 0.882, 0.788]],
  [[1.45, 0.905, 0.503], [1.455, 0.898, 0.635], [1.45, 0.88, 0.73], [1.43, 0.855, 0.772], [1.4, 0.822, 0.778]],
  [[1.508, 0.795, 0.508], [1.513, 0.79, 0.625], [1.507, 0.78, 0.72], [1.487, 0.768, 0.765], [1.45, 0.755, 0.771]],
];
const wings = { [1]: skin(wingNet), [-1]: skin(wingNet.map((row) => row.map(([x, y, z]) => [x, y, -z]))) };

// The tub in plan, from the front of the door round the back, with the height of
// its edge: low at the step, then the curve up behind the seat.
const door = [[0.05, 0.8], [-0.34, 0.8], [-0.41, 0.806], [-0.475, 0.83], [-0.525, 0.878], [-0.56, 0.945], [-0.592, 1.012], [-0.635, 1.068], [-0.695, 1.1]];
const tailX = -1.7, corner = 0.075;
const plan = [
  ...door.map(([x, y]) => [x, 0.722, y]),
  ...line(22, (t) => [mix(-0.72, tailX + corner, t), 0.722, 1.108]),
  ...line(6, (t) => [tailX + corner - corner * sin((PI / 2) * t), 0.722 - corner + corner * cos((PI / 2) * t), 1.108]),
  ...line(5, (t) => [tailX, mix(0.722 - corner, 0, t), 1.108]),
].filter(([x, z], i, all) => !i || abs(x - all[i - 1][0]) + abs(z - all[i - 1][1]) > 1e-6);
const underside = (x, z) => {
  const dx = x + axle;
  return z > 0.7 && abs(dx) < arch.r ? max(0.58, arch.y + sqrt(arch.r ** 2 - dx * dx)) : 0.58;
};

export function jeepBody(b, brake, p, map, tag, color, inside, far) {
  const n = (k) => (far ? Math.max(2, Math.round(k / 4)) : k);
  hood.patch(b, n(40), n(44), [0, 7, -6, 6], color, paint);
  for (const s of sides) {
    const wing = wings[s];
    wing.patch(b, n(48), n(16), [0, 7, 0, 4], color, paint);
    wing.patch(b, n(28), n(8), [0, 7, 0, 4], black, 0, { d: -0.01, inside: true });
    // Both faces of the tub, and the rolled edge.
    const strip = (d, c, mode) => sheet(b, plan.length - 1, 5, (u, v, i) => {
      const [x, z, top] = plan[i], bottom = underside(x, z);
      const nx = z < 0.722 - 1e-6 ? -1 : 0;
      return [x - nx * d, mix(bottom, top, v), s * (z - (nx && z < 0.72 - corner ? 0 : d))];
    }, d ? [0.2, 0, -s] : [-0.2, 0, s], c, mode);
    strip(0, color, paint);
    if (!far) strip(0.016, color, paint);
    if (far) sweep(b, plan.map(([x, z, y]) => [x, y, s * z]).filter((_, i) => i % 3 === 0), tubeSection(0.014, 4), color, paint);
    else sweep(b, plan.map(([x, z, y]) => [x, y, s * (z - 0.008)]), tubeSection(0.0155, 8), color, paint);
    flare(b, s, axle, far);
    flare(b, s, -axle, far);
    wells(b, s, color, far);
  }
  // Floor, chassis and axles under the open tub.
  b.box(-0.82, 0.612, 0, 1.76, 0.03, 1.42, far ? black : 0x1b1b1b);
  if (far) {
    b.box(0, 0.5, 0, 3.1, 0.12, 0.6, black);
    grille(b, map, tag, color, true);
    b.box(1.562, 0.632, 0, 0.07, 0.125, 1.44, black);
    for (const s of sides) {
      b.box(-1.712, 0.905, s * 0.6, 0.03, 0.17, 0.085, ruby, lit);
      b.box(-0.77, 1.12, s * 0.33, 0.13, 0.62, 0.42, black, 0, '', null, 0, 0, 0.16);
      b.bar([0.055, 1.27, s * 0.655], [-0.105, 1.755, s * 0.615], 0.024, color, paint, 4);
      b.bar([-1.02, 1.08, s * 0.585], [-1.02, 1.8, s * 0.53], 0.03, black, 0, 5);
      b.bar([-1.02, 1.74, s * 0.55], [-1.47, 1.08, s * 0.6], 0.025, black, 0, 5);
    }
    b.bar([-0.105, 1.755, -0.615], [-0.105, 1.755, 0.615], 0.024, color, paint, 4);
    b.bar([-1.02, 1.8, -0.53], [-1.02, 1.8, 0.53], 0.03, black, 0, 5);
    b.surface(1, 1, (u, v) => [mix(0.05, -0.1, v), mix(1.28, 1.75, v), mix(-0.64, 0.64, u) * (1 - 0.05 * v)], 0x2c3b47);
    b.surface(1, 1, (u, v) => [mix(0.05, -0.1, v), mix(1.28, 1.75, v), mix(-0.64, 0.64, u) * (1 - 0.05 * v)], 0x2c3b47, 0, '', true);
    b.cylinder(-1.89, 1.02, 0, 0.385, 0.25, rubber, 0, 1, 14, 0, PI / 2);
    b.cylinder(-2.02, 1.02, 0, 0.21, 0.02, steel, metal, 1, 12, 0, PI / 2);
    return;
  }
  chassis(b);
  grille(b, map, tag, color, false);
  windscreen(b, color, inside);
  rollBar(b);
  rear(b, brake, map, tag, color);
  for (const s of sides) flank(b, s, map, color, inside);
}

// Rubber extension round each wheel opening: it stands on the panel, curves out
// over the tread and folds under.
function flare(b, s, a, far) {
  const front = a > 0, steps = far ? 7 : 30;
  const path = front
    ? line(steps, (t) => wings[1].at(0.75 + 6.2 * t, 3.72))
    : line(steps, (t) => {
      const w = mix(-0.24, PI + 0.24, t), r = arch.r + 0.012;
      return [a + r * cos(w), arch.y + r * sin(w), 0.72];
    });
  const ribs = [[0.052, 0], [0.056, 0.012], [0.046, 0.045], [0.022, 0.08], [-0.006, 0.098], [-0.014, 0.094], [0.012, 0.074]];
  const at = (u, v, i, j) => {
    const [x, y, z] = path[i], c = path[Math.max(0, i - 1)], d = path[Math.min(steps, i + 1)], l = Math.hypot(d[0] - c[0], d[1] - c[1]) || 1;
    const up = front ? 1 : -1, nx = (-(d[1] - c[1]) / l) * up, ny = ((d[0] - c[0]) / l) * up;
    const [r, w] = ribs[j], fade = 0.45 + 0.55 * sin(PI * mix(0.12, 0.88, u));
    return [x + nx * r, y + ny * r, s * (z - (front ? 0.012 : 0) + w * fade)];
  };
  for (const side of sides) sheet(b, steps, ribs.length - 1, at, [0, 0.4 * side, s * side], plastic);
}

function wells(b, s, color, far) {
  // Dark housings under the front wing; painted boxes over the rear wheels.
  const n = far ? 6 : 26, side = [[0.38, 0.722], [0.6, 0.645], [0.95, 0.568], [1.22, 0.522], [1.31, 0.487], [1.5, 0.47]];
  const wall = (x) => {
    const i = Math.max(1, side.findIndex(([at]) => at >= x)), [a, w] = side[i - 1], [c, z] = side[i];
    return s * (mix(w, z, (x - a) / (c - a)) + 0.012);
  };
  const brim = wings[1].trace(n, (t) => [7 * t, 0]);
  b.surface(n, 1, (u, v, i) => [brim[i][0], mix(0.58, brim[i][1] - 0.03, v), wall(brim[i][0])], black, 0, '', s < 0);
  const ring = line(far ? 4 : 14, (t) => [-axle - arch.r * cos(PI * t), arch.y + arch.r * sin(PI * t) * 0.985]);
  for (const [w, up, c, mode] of [[0.47, -1, black, 0], [0.455, 1, color, paint]]) {
    const top = (i) => max(0.6, ring[i][1]) + (up > 0 ? 0.012 : 0);
    sheet(b, ring.length - 1, 1, (u, v, i) => [ring[i][0], top(i), s * mix(0.718, w, v)], [0, up, 0], c, mode);
    sheet(b, ring.length - 1, 1, (u, v, i) => [ring[i][0], mix(0.6, top(i), v), s * w], [0, 0, -s * up], c, mode);
  }
}

function chassis(b) {
  for (const s of sides) {
    b.box(-0.05, 0.52, s * 0.345, 3.24, 0.095, 0.06, black);
    b.box(1.32, 0.57, s * 0.345, 0.46, 0.075, 0.056, black);
    for (const a of [-axle, axle]) {
      // Leaf springs, their shackles and the dampers.
      for (let i = 0; i < 4; i++) sweep(b, line(8, (t) => [a + (t - 0.5) * (0.98 - 0.2 * i), 0.468 - 0.05 * sin(PI * t) - 0.013 * i + 0.01 * i * cos(PI * (t - 0.5)), s * 0.42]), slab(0.05, 0.009, 0.003, 1), 0x232426);
      b.bar([a + 0.12, 0.42, s * 0.4], [a + 0.05, 0.72, s * 0.37], 0.022, 0x35373a, 0, 10);
      b.box(a, 0.4, s * 0.42, 0.1, 0.05, 0.07, black);
    }
  }
  for (const a of [-axle, axle]) {
    b.bar([a, wheelY, -0.6], [a, wheelY, 0.6], 0.036, black, 0, 12);
    b.ball(a, wheelY, 0.12 * Math.sign(a), 0.115, 0.115, 0.1, 0x202224);
  }
  b.bar([-axle, 0.42, -0.1], [0.02, 0.5, -0.04], 0.026, 0x2a2c2e, 0, 10);
  b.bar([axle, 0.42, 0.1], [0.02, 0.5, 0.04], 0.024, 0x2a2c2e, 0, 10);
  b.box(0.05, 0.53, 0, 0.5, 0.13, 0.3, 0x222427);
  b.box(0.86, 0.72, 0, 0.8, 0.34, 0.5, black);
  b.bar([axle + 0.15, 0.4, -0.52], [axle + 0.15, 0.4, 0.52], 0.0125, 0x55585b, metal, 8);
}

function lamp(b, x, y, z, r, ring) {
  const disc = (d, q, h, c, m) => b.cylinder(x + d, y, z, q, h, c, m, 1, 36, 0, PI / 2);
  disc(0, r + 0.016, 0.026, ring, metal);
  b.shape(new T.TorusGeometry(r + 0.008, 0.008, 8, 40), x + 0.016, y, z, 1, 1, 1, ring, metal, '', 0, PI / 2, 0);
  disc(0.0085, r, 0.018, 0x74797c, metal);
  disc(0.0145, r * 0.95, 0.012, 0xfaf6e6, lit);
  for (let i = -3; i <= 3; i++) {
    const h = r * 0.93 * sqrt(1 - (i / 3.8) ** 2);
    b.bar([x + 0.022, y - h, z + i * r * 0.25], [x + 0.022, y + h, z + i * r * 0.25], 0.0013, 0xb7b9ae, metal, 4);
  }
}

function grille(b, map, tag, color, far) {
  // Pressed panel: broad round shoulders for the headlamps, narrow at the foot.
  const edge = [[0.6, 0.43], [0.7, 0.432], [0.78, 0.445], [0.85, 0.472], [0.93, 0.492], [1.0, 0.494], [1.05, 0.478], [1.088, 0.44], [1.112, 0.385], [1.122, 0.32]];
  const x = 1.362, rows = edge.length - 1;
  const point = (q, j) => {
    const [y, w] = edge[j], k = Math.min(1, abs(q));
    return [x - 0.05 * max(0, k - 0.93) / 0.07 * 0.55 - 0.012 * k * k, y, q * w];
  };
  const cols = far ? 4 : 28;
  b.surface(cols, rows, (u, v, i, j) => point(2 * u - 1, j), color, paint, '', true);
  for (const s of sides) b.surface(1, rows, (u, v, i, j) => { const [X, y, z] = point(s, j); return [mix(X, X - 0.09, u), y, z]; }, color, paint, '', s < 0);
  b.surface(cols, 1, (u, v) => { const [X, y, z] = point(2 * u - 1, rows); return [mix(X, X - 0.09, v), y, z]; }, color, paint, '', true);
  for (let i = -3; i <= 3; i++) {
    const z = i * 0.0655, h = 0.355;
    b.box(x + 0.001, 0.868, z, 0.006, h, 0.034, black);
    if (far) continue;
    for (const k of sides) {
      b.cylinder(x + 0.001, 0.868 + k * h / 2, z, 0.017, 0.006, black, 0, 1, 16, 0, PI / 2);
      b.box(x + 0.0025, 0.868, z + k * 0.0185, 0.007, h, 0.0042, color, paint);
    }
  }
  if (far) {
    for (const s of sides) b.cylinder(x + 0.012, 0.968, s * 0.352, 0.098, 0.03, 0xfff3d6, lit, 1, 12, 0, PI / 2);
    return;
  }
  for (const s of sides) {
    lamp(b, x + 0.006, 0.968, s * 0.352, 0.09, chrome);
    b.cylinder(x + 0.004, 0.79, s * 0.352, 0.045, 0.02, chrome, metal, 1, 24, 0, PI / 2);
    b.cylinder(x + 0.014, 0.79, s * 0.352, 0.039, 0.014, 0xe9e2cf, 0, 1, 24, 0, PI / 2);
    b.ball(x + 0.019, 0.79, s * 0.352, 0.01, 0.036, 0.036, 0xf0e9d8);
    // Bonnet catches.
    const [cx, cy, cz] = hood.at(4.55, s * 4.1, 0.012);
    b.bar([cx, cy - 0.07, cz + s * 0.006], [cx, cy + 0.035, cz], 0.0055, chrome, metal, 8);
    b.bar([cx - 0.026, cy + 0.035, cz], [cx + 0.026, cy + 0.035, cz], 0.006, chrome, metal, 8);
    b.box(cx, cy - 0.075, cz + s * 0.002, 0.045, 0.024, 0.012, black);
    // Rubber rests for the folded windscreen.
    b.box(0.92, 1.249, s * 0.3, 0.07, 0.02, 0.03, black);
  }
  // Channel bumper with its hooks, and the plate.
  sweep(b, [[1.562, 0.632, -0.735], [1.562, 0.632, 0.735]], slab(0.076, 0.13, 0.012), 0x141517);
  for (const s of sides) {
    b.box(1.45, 0.61, s * 0.345, 0.2, 0.07, 0.05, black);
    b.cylinder(1.6, 0.632, s * 0.345, 0.014, 0.012, steel, metal, 1, 8, 0, PI / 2);
    sweep(b, line(9, (t) => [1.6 + 0.05 * sin(PI * t), 0.56 + 0.045 * cos(PI * t), s * 0.42]), tubeSection(0.0085, 6), chrome, metal);
  }
  b.face(1.603, 0.633, 0, 0.36, 0.1, tag, 0xffffff, 0, 0, PI / 2);
  const cut = (at, count) => sweep(b, hood.trace(count, at, 0.0005), tubeSection(0.003, 5), black);
  cut((t) => [1.03, mix(-4.6, 4.6, t)], 40);
  for (const s of sides) cut((t) => [mix(1.03, 5.4, t), s * mix(4.6, 4.75, t)], 26);
}

function windscreen(b, color, inside) {
  const foot = [0.058, 1.272], head = [-0.105, 1.758];
  const at = (q, v, d = 0) => [mix(foot[0], head[0], v) + d, mix(foot[1], head[1], v) + d * 0.33, q * mix(0.668, 0.625, v)];
  const soft = (t, k = 1) => {
    const a = 2 * PI * t, pow = (v) => Math.sign(v) * abs(v) ** 0.24;
    return [pow(cos(a)) * k, 0.5 + 0.5 * k * pow(sin(a))];
  };
  sweep(b, line(56, (t) => at(...soft(t, 0.965))), slab(0.052, 0.044, 0.014), color, paint);
  sweep(b, line(56, (t) => at(...soft(t, 0.925), 0.002)), slab(0.012, 0.03, 0.005), black);
  if (!inside) b.surface(1, 1, (u, v) => at((2 * u - 1) * 0.93, mix(0.055, 0.945, v)), 0xffffff, 0, 'tint');
  for (const s of sides) {
    // Hinges at the foot, wiper motors and arms.
    b.box(0.075, 1.262, s * 0.47, 0.085, 0.024, 0.05, color, paint);
    b.cylinder(0.062, 1.285, s * 0.47, 0.013, 0.06, steel, metal, 1, 12, PI / 2);
    const wiper = at(s > 0 ? 0.2 : -0.62, 0.035, 0.03);
    b.ball(...wiper, 0.021, 0.019, 0.026, black);
    b.bar(wiper, at(s > 0 ? 0.38 : -0.44, 0.2, 0.03), 0.0045, steel, metal);
    b.bar(at(s > 0 ? 0.16 : -0.66, 0.15, 0.022), at(s > 0 ? 0.6 : -0.22, 0.245, 0.022), 0.005, black);
    // Bracket that locks the frame upright.
    b.bar(at(s * 0.985, 0.16), [0.02, 1.2, s * 0.665], 0.009, black);
  }
}

function rollBar(b) {
  const hoop = [[-1.02, 0.66, 0.6], [-1.02, 1.0, 0.592], [-1.02, 1.56, 0.572], [-1.02, 1.675, 0.558], [-1.02, 1.752, 0.52], [-1.02, 1.79, 0.452], [-1.02, 1.8, 0.37]];
  sweep(b, [...hoop, ...line(4, (t) => [-1.02, 1.8, mix(0.25, -0.25, t)]), ...hoop.map(([x, y, z]) => [x, y, -z]).reverse()], tubeSection(0.031, 12), black);
  for (const s of sides) {
    sweep(b, [[-1.02, 1.72, s * 0.545], [-1.1, 1.6, s * 0.556], [-1.38, 1.18, s * 0.588], [-1.5, 1.0, s * 0.6]], tubeSection(0.027, 10), black);
    for (const [x, y] of [[-1.02, 0.63], [-1.5, 0.99]]) b.box(x, y, s * 0.6, 0.13, 0.016, 0.11, black);
    // Padding where a head could reach the bar.
    sweep(b, [[-1.02, 1.42, s * 0.577], [-1.02, 1.6, s * 0.57]], tubeSection(0.042, 12), 0x242527);
  }
  sweep(b, [[-1.02, 1.8, -0.3], [-1.02, 1.8, 0.3]], tubeSection(0.042, 12), 0x242527);
}

function rear(b, brake, map, tag, color) {
  // Tailgate with the pressed name, and lamps in the corners.
  for (const z of [-0.43, 0.43]) b.box(tailX - 0.003, 0.85, z, 0.008, 0.46, 0.007, black);
  b.box(tailX - 0.003, 0.625, 0, 0.008, 0.007, 0.866, black);
  const name = map('unit-road-jeep-tail', 512, 128, (c) => {
    c.fillStyle = '#17181a';
    c.font = 'bold 118px Arial';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('Jeep', 256, 66, 480);
  });
  b.face(tailX - 0.006, 0.7, 0.56, 0.17, 0.045, name, 0xffffff, 0, 0, -PI / 2);
  for (const s of sides) {
    const z = s * 0.6;
    b.box(tailX - 0.012, 0.905, z, 0.03, 0.19, 0.1, black);
    b.box(tailX - 0.027, 0.938, z, 0.016, 0.104, 0.083, ruby, lit);
    b.box(tailX - 0.027, 0.85, z, 0.016, 0.052, 0.083, amber, lit);
    brake.box(tailX - 0.034, 0.938, z, 0.008, 0.09, 0.07, 0xff2416, lit);
    b.box(-1.755, 0.6, s * 0.56, 0.085, 0.11, 0.3, 0x141517);
  }
  b.box(-1.74, 0.565, 0, 0.05, 0.075, 0.84, black);
  b.box(tailX - 0.014, 0.765, -0.585, 0.012, 0.1, 0.23, black);
  b.shape(new T.PlaneGeometry(1, 1), tailX - 0.021, 0.765, -0.585, 0.215, 0.088, 1, 0xffffff, 0, tag, 0, -PI / 2);
  // Spare wheel on the tailgate carrier.
  b.box(tailX - 0.03, 0.98, 0, 0.05, 0.36, 0.3, black);
  const turned = (a, q, z) => [-1.885 - z, 1.02 + q * sin(a), q * cos(a)];
  tyreAndRim(b, turned);
  b.cylinder(-2.022, 1.02, 0, 0.036, 0.03, black, 0, 1, 16, 0, PI / 2);
  b.bar([-1.62, 0.5, 0.46], [-1.83, 0.47, 0.5], 0.026, 0x6d7174, metal, 12);
}

function flank(b, s, map, color, inside) {
  const badge = map('unit-road-jeep-side', 512, 160, (c) => {
    c.fillStyle = '#111214';
    c.font = 'bold 104px Arial';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('Jeep', 170, 84, 300);
    c.font = 'bold 58px Arial';
    c.fillText('CJ-5', 406, 92, 180);
  });
  b.face(0.262, 0.9, s * 0.7265, 0.31, 0.097, badge, 0xffffff, 0, 0, s > 0 ? 0 : PI);
  // Marker lamps, step bar, body bolts and the filler.
  const [mx, my, mz] = wings[s].at(4.55, 2.55, 0.004);
  b.box(mx, my, mz, 0.105, 0.03, 0.024, amber, lit, '', null, s * 0.35);
  b.box(-1.52, 0.82, s * 0.729, 0.09, 0.026, 0.014, ruby, lit);
  sweep(b, [[0.42, 0.55, s * 0.6], [0.4, 0.5, s * 0.74], [0.32, 0.485, s * 0.8], [-0.3, 0.485, s * 0.8], [-0.42, 0.5, s * 0.74], [-0.44, 0.55, s * 0.6]], tubeSection(0.026, 10), black);
  for (const x of [-0.18, 0, 0.18]) b.box(x, 0.5125, s * 0.8, 0.12, 0.004, 0.036, 0x3a3c3e);
  for (let i = 0; i < 5; i++) b.ball(0.1 + 0.08 * i, 0.625, s * 0.724, 0.006, 0.006, 0.004, color, paint);
  if (s > 0) {
    b.cylinder(-1.52, 0.98, 0.727, 0.036, 0.014, chrome, metal, 1, 24, PI / 2);
    b.cylinder(-1.52, 0.98, 0.735, 0.012, 0.012, black, 0, 1, 14, PI / 2);
  }
  // Mirror arm from the windscreen hinge.
  const [x, y, z] = [0.03, 1.405, s * 0.925];
  b.bar([0.05, 1.255, s * 0.69], [x + 0.03, y - 0.07, z - s * 0.015], 0.0065, chrome, metal, 8);
  b.bar([x + 0.03, y - 0.07, z - s * 0.015], [x + 0.02, y, z], 0.0065, chrome, metal, 8);
  if (inside) return;
  sweep(b, [[x + 0.024, y, z], [x - 0.006, y, z]], slab(0.15, 0.19, 0.03), chrome, metal);
  b.box(x - 0.009, y, z, 0.006, 0.165, 0.128, 0x93a7b5, metal);
}

const lettering = (map) =>
  map('unit-road-jeep-tyre', 2048, 96, (c) => {
    c.fillStyle = '#eceae2';
    c.font = 'bold 82px Arial';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('ALL-TERRAIN', 512, 50, 620);
    c.fillText('RADIAL 4×4', 1536, 50, 560);
  });
export const jeepDecals = lettering;

// One wheel: `polar` turns angle, radius and depth into a place, so the spare
// on the tailgate is the same wheel as the four on the road.
function tyreAndRim(b, polar) {
  const r = 0.392, d = 0.132, R = 0.206;
  const lathe = (rows, color, mode = 0, n = 48) => b.surface(n, rows.length - 1, (u, v, i, j) => polar(2 * PI * u, ...rows[j]), color, mode);
  lathe([[R, -d], [r - 0.07, -d - 0.006], [r - 0.02, -d + 0.012], [r - 0.008, -d + 0.034], [r - 0.01, d - 0.034], [r - 0.022, d - 0.012], [r - 0.07, d + 0.006], [R + 0.018, d + 0.002], [R, d - 0.012]], rubber);
  // Chunky tread: two rows in the middle, blocks over the shoulders.
  const blocks = 34;
  for (let i = 0; i < blocks; i++) {
    const a = (2 * PI * i) / blocks;
    const block = (a0, a1, z0, z1, h) => {
      const [p, q, s, t] = [polar(a0, h, z0), polar(a1, h, z0), polar(a1, h, z1), polar(a0, h, z1)];
      b.surface(1, 1, (u, v) => (v ? (u ? s : t) : u ? q : p), 0x242526);
      for (const [e, f, k] of [[a0, a1, z0], [a1, a0, z1]]) b.surface(1, 1, (u, v) => polar(u ? f : e, v ? h : h - 0.016, k), 0x101112, 0, '', true);
      for (const [k, m, e] of [[z1, z0, a0], [z0, z1, a1]]) b.surface(1, 1, (u, v) => polar(e, v ? h : h - 0.016, u ? m : k), 0x101112, 0, '', true);
    };
    block(a, a + 0.125, 0.008, 0.062, r + 0.003);
    block(a + 0.09, a + 0.215, -0.062, -0.008, r + 0.003);
    block(a + 0.03, a + 0.15, 0.076, 0.121, r - 0.001);
    block(a + 0.06, a + 0.18, -0.121, -0.076, r - 0.001);
    // Lugs on the side wall.
    const lug = (u, v) => polar(a + 0.03 + 0.12 * u, mix(r - 0.012, r - 0.05, v), d + mix(-0.011, 0.0065, v));
    b.surface(1, 1, lug, 0x262729);
  }
  // White letters on the wall.
  b.surface(56, 1, (u, v) => polar(-2 * PI * u, mix(R + 0.045, R + 0.108, v), d + 0.0085), 0xffffff, 0, 'unit-road-jeep-tyre');
  // Polished rim with eight round holes.
  lathe([[R + 0.004, d - 0.01], [R + 0.002, d + 0.004], [R - 0.01, d + 0.004], [R - 0.016, d - 0.012], [R - 0.024, d - 0.055], [R - 0.05, d - 0.066], [0.088, d - 0.05], [0.07, d - 0.03], [0.056, d - 0.018], [0, d - 0.018]], 0xd3d7d9, metal);
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4 + PI / 8, m = 0.139, depth = d - 0.0595;
    const hole = (t, k, h) => {
      const x = m * cos(a) + 0.026 * k * cos(t), y = m * sin(a) + 0.026 * k * sin(t);
      return polar(Math.atan2(y, x), Math.hypot(x, y), depth + h - (Math.hypot(x, y) - m) * 0.17);
    };
    b.surface(18, 1, (u, v) => hole(2 * PI * u, v, 0.003), black, 0, '', true);
    b.surface(18, 1, (u, v) => hole(2 * PI * u, 1 + 0.13 * v, 0.0045 - 0.001 * v), 0xf1f3f4, metal, '', true);
  }
  lathe([[0.05, d - 0.02], [0.05, d + 0.012], [0.043, d + 0.02], [0, d + 0.02]], black, 0, 24);
  lathe([[0.03, d + 0.021], [0.028, d + 0.024], [0, d + 0.024]], 0xb3151c, paint, 20);
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * PI) / 5;
    b.bar(polar(a, 0.071, d - 0.034), polar(a, 0.071, d - 0.012), 0.0085, chrome, metal, 6);
  }
}

export function jeepWheel(b, p) {
  tyreAndRim(b, (a, q, z) => [q * cos(a), q * sin(a), z]);
  b.cylinder(0, 0, -0.04, 0.2, 0.03, black, 0, 1, 24, PI / 2);
  const wheel = b.build(new T.Group());
  wheel.userData.radius = p.radius;
  return wheel;
}
