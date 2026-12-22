import * as T from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { trim } from './transport-detail.js';

const { PI, sin, cos } = Math;
const black = 0x101114,
  leather = 0x202329,
  vinyl = 0x333842;
const chrome = 0xe2e3df,
  steel = 0x8c9197,
  metal = 3;
const sides = [-1, 1];

export function maverickSeat(b, x, y, z, width, rear, inside) {
  const height = rear ? 0.344 : 0.549,
    rake = 0.184;
  const back = (t) => x - 0.177 - t * sin(rake);
  trim(b, x, y, z, 0.502, 0.13, width, leather);
  trim(b, back(height / 2) - 0.053, y + height / 2, z, 0.127, height, width, leather, 0, rake);
  if (!rear) trim(b, back(height) - 0.053, y + height, z, 0.128, 0.116, 0.327, leather, 0, rake);
  for (const s of sides) {
    const dz = z + s * (width / 2 - 0.054);
    trim(b, x + 0.014, y + 0.06, dz, 0.463, 0.092, 0.112, leather);
    trim(b, back(height / 2) - 0.012, y + height / 2, dz, 0.153, height * 0.962, 0.112, leather, 0, rake);
    if (!inside) continue;
    const seam = z + s * (width / 2 - 0.105);
    b.bar([x - 0.117, y + 0.088, seam], [x + 0.207, y + 0.088, seam], 0.003, vinyl);
    b.bar(
      [back(0.088) + 0.029, y + 0.088, seam],
      [back(height) + 0.024, y + height - 0.028, seam],
      0.003,
      vinyl,
    );
  }
  // The padded flutes run across both the cushion and the inclined backrest.
  const pleat = (u, t, count) => 0.011 * sin(t * count * PI) ** 2 + 0.008 * sin(PI * u);
  const lateral = (u) => z + (width - 0.17) * (u - 0.5);
  const tuck = (u, t) => 0.022 * ((2 * u - 1) ** 10 + (2 * t - 1) ** 24);
  if (inside)
    b.surface(
      6,
      32,
      (u, t) => [x - 0.145 + 0.369 * t, y + 0.072 + pleat(u, t, 8) - tuck(u, t), lateral(u)],
      vinyl,
      0,
      'satin',
    );
  const n = rear ? 6 : 9;
  b.surface(
    inside ? 6 : 3,
    n * (inside ? 4 : 2),
    (u, t) => {
      const h = 0.074 + (height - 0.107) * t;
      return [back(h) + 0.017 + pleat(u, t, n) - tuck(u, t), y + h, lateral(u)];
    },
    vinyl,
    0,
    'satin',
    true,
  );
}

export function maverickDoor(b, x, belt, z, s, inside) {
  trim(b, x - 0.047, belt - 0.269, z, 1.298, 0.451, 0.053, leather);
  b.box(x, belt - 0.064, z - s * 0.034, 1.264, 0.008, 0.012, chrome, metal);
  if (!inside) return;
  const face = z - s * 0.031;
  for (const [inset, c] of [
    [0, steel],
    [0.016, black],
    [0.034, vinyl],
  ]) {
    const points = [];
    for (let i = 0; i <= 36; i++) {
      const a = (i * PI) / 18;
      const round = (n) => Math.sign(n) * Math.abs(n) ** 0.26;
      points.push([
        x + 0.118 + (0.483 - inset) * round(cos(a)),
        belt - 0.241 + (0.158 - inset) * round(sin(a)),
        face,
      ]);
    }
    b.tube(points, 0.003, c, c === steel ? metal : 0, 4);
  }
  for (let i = -8; i <= 8; i++) {
    const X = x + i * 0.031;
    b.bar([X, belt - 0.34, face], [X, belt - 0.136, face], 0.002, black, 0, 4);
  }
  trim(b, x + 0.042, belt - 0.26, z - s * 0.068, 0.373, 0.065, 0.085, black);
  trim(b, x + 0.042, belt - 0.235, z - s * 0.07, 0.38, 0.031, 0.088, vinyl);
  trim(b, x + 0.12, belt - 0.157, face, 0.157, 0.052, 0.022, black);
  trim(b, x + 0.135, belt - 0.153, face - s * 0.022, 0.118, 0.022, 0.029, chrome, metal);
  const crank = [x + 0.387, belt - 0.202, face - s * 0.028];
  b.cylinder(...crank, 0.027, 0.05, chrome, metal, 1, 20, PI / 2);
  b.bar(crank, [x + 0.309, belt - 0.281, face - s * 0.055], 0.009, chrome, metal);
  b.cylinder(x + 0.309, belt - 0.281, face - s * 0.069, 0.019, 0.045, black, 0, 1, 16, PI / 2);
}

export function maverickShifter(b, x, floor) {
  trim(b, x + 0.089, floor + 0.042, 0, 0.95, 0.108, 0.182, black);
  const X = x + 0.2,
    y = floor + 0.096;
  trim(b, X, y, 0, 0.264, 0.043, 0.145, chrome, metal);
  trim(b, X, y + 0.02, 0, 0.231, 0.011, 0.104, black);
  trim(b, X, y + 0.025, 0, 0.221, 0.009, 0.066, steel, metal);
  b.box(X, y + 0.03, 0, 0.182, 0.006, 0.024, black);
  for (let i = -2; i <= 2; i++) b.box(X + i * 0.034, y + 0.027, 0.042, 0.005, 0.005, 0.013, 0xeee5d2);
  b.bar([X + 0.034, y + 0.021, 0], [X - 0.017, y + 0.214, 0], 0.009, chrome, metal);
  trim(b, X - 0.017, y + 0.218, 0, 0.048, 0.031, 0.117, chrome, metal);
  trim(b, X - 0.017, y + 0.226, 0, 0.05, 0.03, 0.11, black);
}

export function maverickDash(b, z, { ring, disc, gauge, lettering }) {
  // Twin recessed instruments with a separate tach on the column.
  trim(b, z, 0, 0.022, 0.447, 0.192, 0.044, black);
  for (const s of sides) {
    const x = z + 0.117 * s;
    disc(b, x, 0, 0.038, 0.092, 0.038, 0x222428);
    ring(b, x, 0, 0.061, 0.087, 0.006, black);
    gauge(x, 0, 0.074, s < 0 ? 'km/h' : 'L', 0.056);
    const vent = s * 0.609;
    disc(b, vent, -0.16, 0.022, 0.046, 0.034, black);
    ring(b, vent, -0.16, 0.041, 0.042, 0.004, chrome, metal);
    for (let i = -2; i <= 2; i++)
      b.box(vent, -0.16 + i * 0.012, 0.043, 0.072 - 0.007 * Math.abs(i), 0.004, 0.009, steel, metal);
  }
  disc(b, z, 0.051, 0.093, 0.046, 0.097, black);
  gauge(z, 0.051, 0.039, '×1000', 0.144);
  for (let i = 0; i < 3; i++) {
    const y = -0.092 + 0.058 * i;
    disc(b, -0.626, y, 0.018, 0.018, 0.026, chrome, metal);
    disc(b, -0.626, y, 0.037, 0.014, 0.02, black);
    disc(b, -0.626, y, 0.05, 0.008, 0.01, steel, metal);
  }
  b.box(0.251, -0.108, 0.029, 0.797, 0.021, 0.011, chrome, metal);
  b.box(0.251, -0.106, 0.036, 0.794, 0.004, 0.004, steel, metal);
  for (let i = -2; i <= 2; i++) b.box(0, 0.046 + i * 0.009, 0.014, 0.224, 0.004, 0.018, black);
  b.face(0.512, -0.053, 0.02, 0.173, 0.034, lettering);
}

// A single drilled stamping, instanced at three angles in the moving wheel.
let spoke;
export function maverickSteering(b, radius, ring, disc) {
  if (!spoke) {
    const shape = new T.Shape();
    shape.moveTo(0.025, -0.021);
    shape.lineTo(radius, -0.012);
    shape.lineTo(radius, 0.012);
    shape.lineTo(0.025, 0.021);
    shape.closePath();
    for (let i = 0; i < 3; i++) {
      const hole = new T.Path();
      hole.absarc(0.076 + i * 0.035, 0, 0.01 - i * 0.0015, 0, PI * 2, true);
      shape.holes.push(hole);
    }
    spoke = mergeVertices(
      new T.ExtrudeGeometry(shape, {
        depth: 0.005,
        bevelThickness: 0.001,
        bevelSize: 0.001,
        bevelSegments: 1,
        curveSegments: 8,
      }),
    );
    spoke.rotateY(0.137);
  }
  for (const a of [0.065, PI - 0.065, 1.5 * PI])
    b.shape(spoke, 0, 0, 0.024, 1, 1, 1, chrome, metal, '', 0, 0, a);
  ring(b, 0, 0, 0.029, 0.05, 0.004, chrome, metal);
  disc(b, 0, 0, 0.025, 0.052, 0.015, steel, metal);
  disc(b, 0, 0, 0.04, 0.043, 0.027, black);
  disc(b, 0, 0, 0.055, 0.027, 0.004, chrome, metal);
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3;
    b.cylinder(0.036 * cos(a), 0.036 * sin(a), 0.054, 0.0027, 0.004, steel, metal, 1, 6, PI / 2);
  }
  for (const s of sides)
    b.tube(
      [
        [0.018 * s, 0.017, 0.058],
        [0.011 * s, 0, 0.058],
        [0.004 * s, -0.003, 0.058],
        [0, -0.014, 0.058],
      ],
      0.002,
      0x842226,
    );
}
