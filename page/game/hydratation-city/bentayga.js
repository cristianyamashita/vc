// Bentayga S Black Edition. Axle midpoint at the origin, nose along +X.
// The glazing, door lines, mesh and lights share the body sections.
import * as T from 'three';
import { neighborhoodModels } from './drivetrain.js';
import { bodyPanels } from './body-panels.js';

const { sin, cos, abs, PI, sqrt } = Math;
const spec = neighborhoodModels.bentayga;
const axle = spec.wheelbase / 2,
  nose = spec.length / 2 - 0.028,
  tail = -nose;
const shoulder = 0.081,
  radius = 0.39,
  arch = 0.436;
const paint = 2,
  metal = 3,
  lit = 1,
  black = 0x08090e,
  piano = 0x16171d,
  gunmetal = 0x46474e;
const steel = 0xacb0bb,
  white = 0xf5faff,
  orange = 0xff750c,
  red = 0xf22512;
const sides = [-1, 1],
  mix = (a, b, t) => a + (b - a) * t;
const sat = (t) => Math.max(0, Math.min(1, t));
const line = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const section = [
  [tail, 0.902, 1.067, 1.098],
  [-2.465, 0.966, 1.103, 1.13],
  [-2.3, 0.978, 1.14, 1.156],
  [-2.08, 0.991, 1.157, 1.164],
  [-1.816, 1.002, 1.165, 1.161],
  [-axle, 1.005, 1.166, 1.158],
  [-1.245, 1, 1.158, 1.154],
  [-1.047, 0.988, 1.142, 1.137],
  [-0.837, 0.968, 1.119, 1.128],
  [-0.572, 0.962, 1.11, 1.116],
  [-0.16, 0.961, 1.107, 1.107],
  [0.34, 0.961, 1.103, 1.105],
  [0.799, 0.967, 1.098, 1.11],
  [1.018, 0.977, 1.095, 1.105],
  [1.26, 0.991, 1.09, 1.104],
  [axle, 1.001, 1.08, 1.097],
  [1.686, 1.002, 1.066, 1.08],
  [1.892, 0.996, 1.039, 1.06],
  [2.068, 0.983, 1.015, 1.039],
  [2.269, 0.97, 0.99, 1.005],
  [2.436, 0.949, 0.963, 0.98],
  [nose, 0.93, 0.932, 0.957],
];
// X, gutter height and half-width, offsets to the upper and lower window edges.
const rails = [
  [-2.391, 1.131, 0.893, 0, 0],
  [-2.169, 1.35, 0.831, 0.096, 0.024],
  [-2.036, 1.511, 0.779, 0.144, 0.043],
  [-1.909, 1.61, 0.737, 0.18, 0.056],
  [-1.782, 1.647, 0.724, 0.26, 0.059],
  [-1.689, 1.66, 0.724, 0.178, 0.043],
  [-1.56, 1.671, 0.723, 0.1, 0.03],
  [-1.425, 1.679, 0.724, 0.063, 0.023],
  [-1.221, 1.686, 0.726, 0.05, 0.021],
  [-0.977, 1.69, 0.727, 0.047, 0.02],
  [-0.65, 1.691, 0.731, 0.046, 0.02],
  [-0.339, 1.686, 0.733, 0.046, 0.021],
  [-0.031, 1.676, 0.737, 0.046, 0.021],
  [0.135, 1.655, 0.74, 0.05, 0.019],
  [0.247, 1.618, 0.75, 0.052, 0.016],
  [0.353, 1.561, 0.763, 0.05, 0.014],
  [0.589, 1.396, 0.814, 0.04, 0.013],
  [0.835, 1.201, 0.873, 0.031, 0.009],
  [0.944, 1.097, 0.897, 0, 0],
];
function wrap(x, y, z) {
  const q = abs(z);
  if (x > 0)
    return (
      x -
      sat((x - 1.97) / (nose - 1.97)) *
        (0.064 * q * q +
          0.434 * q ** 7 +
          0.079 * sat((0.438 - y) / 0.26) ** 2 +
          0.046 * sat((y - 0.79) / 0.17) ** 2)
    );
  return (
    x +
    sat((-x - 2.01) / (-tail - 2.01)) *
      (0.052 * q * q +
        0.411 * q ** 8 +
        0.084 * sat((0.453 - y) / 0.275) ** 2 +
        0.061 * sat((y - 0.943) / 0.19) ** 2)
  );
}
const { station, deck, side, shell, band } = bodyPanels({
  stations: section,
  rails,
  wrap,
  axle,
  wheelRadius: radius,
  arch,
  shoulder,
});
function end(x, y, z, d = 0) {
  return [wrap(x, y, z) + Math.sign(x) * d, y, z];
}

function decals(map) {
  for (const winged of [true, false]) {
    const w = winged ? 768 : 224;
    map(winged ? 'unit-road-bentley' : 'unit-road-bentley-hub', w, 224, (g) => {
      g.translate(w / 2, 112);
      if (winged)
        for (const s of sides) {
          g.save();
          g.scale(s, 1);
          g.fillStyle = '#0c0d10';
          g.beginPath();
          g.moveTo(40, -66);
          g.bezierCurveTo(158, -71, 254, -63, 373, -99);
          g.bezierCurveTo(338, -8, 290, 30, 181, 38);
          g.lineTo(58, 78);
          g.fill();
          for (let i = 0; i < 13; i++) {
            g.strokeStyle = i % 2 ? '#51525a' : '#73767b';
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(69 + i * 4, 45 - i * 9);
            g.quadraticCurveTo(135 + i * 8, 30 - i * 8, 151 + i * 17, 36 - i * 10);
            g.stroke();
          }
          g.restore();
        }
      const r = winged ? 81 : 107;
      for (const [k, c] of [
        [1, '#151619'],
        [0.92, '#878787'],
        [0.889, '#08090d'],
      ]) {
        g.fillStyle = c;
        g.beginPath();
        g.arc(0, 0, r * k, 0, 2 * PI);
        g.fill();
      }
      g.fillStyle = '#fff8e8';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = 'bold ' + r * 1.79 + 'px Georgia';
      g.fillText('B', 0, 6);
    });
  }
  map('unit-road-bentley-name', 1024, 112, (g) => {
    g.font = 'bold 105px Arial';
    g.textAlign = 'center';
    for (let j = 0; j < 7; j++)
      for (const [dy, c] of [
        [3, '#77787e'],
        [0, '#08090d'],
      ]) {
        g.fillStyle = c;
        g.fillText('BENTLEY'[j], 73 + j * 146, 93 + dy);
      }
  });
  map('unit-road-bentley-s', 256, 160, (g) => {
    g.font = 'italic 900 154px Arial';
    g.fillStyle = '#868489';
    g.fillText('S', 62, 135);
  });
  // Woven wire highlights cross alternately over and under each other.
  map('unit-road-bentley-mesh', 1024, 512, (g) => {
    g.fillStyle = '#050609';
    g.fillRect(0, 0, 1024, 512);
    for (const s of sides)
      for (let j = -12; j < 33; j++) {
        g.beginPath();
        g.moveTo(j * 48, 0);
        g.lineTo(j * 48 + 432 * s, 512);
        for (const [w, c] of [
          [6, '#191a1e'],
          [3, s > 0 ? '#4d5059' : '#33373e'],
          [0.9, s > 0 ? '#b8bfcb' : '#888c99'],
        ]) {
          g.strokeStyle = c;
          g.lineWidth = w;
          g.stroke();
        }
      }
  });
}
function roof(i, q) {
  const [x, y, w] = rails[i],
    f = 1 - q * q;
  const offset = i <= 3 ? -0.094 : i >= 14 ? 0.118 : 0;
  if (i === 0 || i === 18) {
    const sill = x + f * offset;
    return deck(sill, q * (station(sill)[0] - shoulder));
  }
  return [x + f * offset, y + 0.037 * f, w * q];
}
function glasshouse(b, color, inside, tuned, far = false) {
  const skin = (lo, hi, key = '') =>
    b.surface(
      far ? 6 : 24,
      hi - lo,
      (u, v, i, j) => roof(lo + j, 2 * u - 1),
      key ? (far ? 0x20242b : white) : color,
      key ? 0 : paint,
      far ? '' : key,
    );
  skin(3, 14);
  if (!inside) {
    skin(0, 3, 'panorama');
    skin(14, 18, 'panorama');
  } else {
    b.surface(
      16,
      11,
      (u, v, i, j) => {
        const [x, y, z] = roof(j + 3, 2 * u - 1);
        return [x, y - 0.036, z];
      },
      piano,
      0,
      '',
      true,
    );
  }
  for (const s of sides) {
    const gutter = rails.map((_, i) => roof(i, s));
    const base = rails.map(([x]) => deck(x, s * (station(x)[0] - shoulder), 0.001));
    const top = gutter.map(([x, y, z], i) => [x, y - rails[i][3], z + s * rails[i][3] * 0.38]);
    const bottom = base.map(([x, y, z], i) => [x, y + rails[i][4], z - s * 0.005]);
    top[4] = bottom[4] = [-1.774, 1.287, s * 0.895];
    top[5] = [-1.697, 1.394, s * 0.833];
    const strip = (a, c, lo, hi, tint, key = '') =>
      b.surface(
        hi - lo,
        3,
        (u, v, i) => blend(a[i + lo], c[i + lo], v),
        tint,
        key ? 0 : paint,
        far ? '' : key,
        s < 0,
      );
    strip(base, bottom, 0, 18, color);
    strip(top, gutter, 0, 18, color);
    strip(bottom, top, 0, 4, color);
    if (!inside) {
      strip(bottom, top, 4, 11, far ? black : white, 'panorama');
      strip(bottom, top, 11, 18, far ? black : white, 'panorama');
    } else {
      strip(gutter, top, 0, 18, piano);
      strip(top, bottom, 0, 4, piano);
      const trim = bottom.map(([x, y]) => [x, y - 0.034, s * 0.839]);
      strip(bottom, trim, 0, 18, black);
      strip(
        trim,
        trim.map(([x, y, z]) => [x, 0.351, z]),
        0,
        18,
        piano,
      );
      b.tube(top.slice(14), 0.038, piano, 0, 10);
    }
    if (far) continue;
    b.tube(gutter, 0.018, color, paint, 8);
    b.tube(gutter.slice(14), 0.032, color, paint, 10);
    b.tube(top.slice(4), 0.014, black, metal);
    b.tube(bottom.slice(4), 0.014, black, metal);
    for (const i of [8, 11]) {
      const w = i === 8 ? 0.019 : 0.051;
      const pillar = (u, v) => {
        const [x, y, z] = blend(bottom[i], top[i], v);
        return [x + (u * 2 - 1) * w + v * 0.046, y, z + s * (0.009 + 0.005 * sin(u * PI))];
      };
      b.surface(4, 4, pillar, black, metal, '', s < 0);
      if (inside) b.surface(2, 1, pillar, piano, 0, '', s > 0);
      b.tube(
        line(6, (t) => pillar(0, t)),
        0.009,
        black,
      );
    }
    const rack = gutter.slice(3, 14).map(([x, y, z], i) => [x, y + 0.044 * sin((PI * i) / 10), z * 0.888]);
    b.tube(rack, 0.021, black, metal, 10);
    b.tube(
      line(12, (t) => roof(18, s * (0.041 + 0.846 * t))).map(([x, y, z]) => [x - 0.031, y + 0.017, z]),
      0.009,
      black,
    );
    if (!inside)
      b.box(-1.879, 1.389, s * 0.858, 0.104, 0.026, 0.014, gunmetal, metal, '', null, -s * 0.29, -s * 0.19);
  }
  // The stock spoiler overlaps the rear screen. Extend it for a workshop wing.
  const overhang = tuned ? 0.36 : 0.198;
  b.surface(
    22,
    5,
    (u, v) => {
      const q = u * 2 - 1,
        [x, y, z] = roof(3, q);
      return [x - overhang * v, y + 0.012 + v * 0.015 - 0.025 * q ** 4, z * (1 + 0.023 * v)];
    },
    black,
    metal,
    '',
    true,
  );
  if (far) return;
  for (const i of [0, 3, 14, 18])
    b.tube(
      line(23, (t) => roof(i, 2 * t - 1)),
      0.016,
      black,
    );
  for (const s of sides) {
    const [x, y, z] = roof(3, s);
    b.surface(
      3,
      3,
      (u, v) => [
        x - mix(overhang * u - 0.028 * (1 - u), 0.106, v),
        y + 0.012 - 0.144 * v,
        z + s * (0.016 + 0.03 * v),
      ],
      black,
      metal,
      '',
      s < 0,
    );
    b.tube(
      [
        [x + 0.063, y - 0.006, z],
        [x - overhang, y, z],
        [x - 0.106, y - 0.132, z + s * 0.046],
      ],
      0.014,
      black,
      metal,
    );
    b.bar([x + 0.02, y + 0.009, z + s * 0.012], [x - overhang, y + 0.009, z + s * 0.012], 0.005, orange);
  }
  b.tube(
    line(22, (t) => {
      const [x, y, z] = roof(3, t * 2 - 1);
      return [x - overhang, y + 0.011, z * 1.023];
    }),
    0.022,
    black,
    metal,
  );
  b.bar([-2.419, 1.21, -0.14], [-2.395, 1.225, 0.352], 0.012, black);
  b.ball(-1.55, 1.735, 0, 0.118, 0.058, 0.03, piano, metal, -0.161);
}

// Elliptical lamp bezels and lenses follow the curvature of the fascia.
function oval(b, x, y, z, w, h, inner, outer, d, c, m = 0) {
  b.surface(
    36,
    2,
    (u, v) => {
      const a = u * 2 * PI,
        r = mix(inner, outer, v);
      return end(x, y + r * h * sin(a), z + r * w * cos(a), d + 0.002 * sin(PI * v));
    },
    c,
    m,
    '',
    x < 0,
  );
}
function grille(b, y, z, w, h, slope, bright) {
  const shape = (u, v, d) => {
    const a = 2 * v - 1;
    const round = 1 - 0.126 * (1 - sqrt(1 - sat((abs(a) - 0.68) / 0.32) ** 2));
    return end(nose, y + h * a, z + w * (u * 2 - 1) * round * (1 + slope * a), d);
  };
  b.surface(
    26,
    20,
    (u, v) => shape(u, v, 0.016),
    bright ? white : 0x94949b,
    0,
    'unit-road-bentley-mesh',
    true,
  );
  for (const k of [0, 1]) {
    b.tube(
      line(16, (t) => shape(k, t, 0.017)),
      bright ? 0.014 : 0.01,
      black,
      metal,
    );
    b.tube(
      line(12, (t) => shape(t, k, 0.017)),
      bright ? 0.014 : 0.01,
      black,
      metal,
    );
  }
}
function fascia(b, tag, color) {
  grille(b, 0.764, 0, 0.427, 0.162, 0.055, true);
  grille(b, 0.381, 0, 0.455, 0.084, -0.191, false);
  for (const s of sides) {
    grille(b, 0.437, s * 0.707, 0.147, 0.128, 0.007, false);
    for (const [z, y, w, h] of [
      [0.602, 0.81, 0.124, 0.09],
      [0.809, 0.844, 0.074, 0.065],
    ]) {
      const lamp = (a, c, d, tint, m) => oval(b, nose, y, z * s, w, h, a, c, d, tint, m);
      lamp(0, 1.062, 0.009, black, metal);
      lamp(0.88, 0.986, 0.014, steel, metal);
      lamp(0, 0.886, 0.016, 0x8791a3, metal);
      lamp(0.717, 0.841, 0.021, white, lit);
      for (let i = 0; i < 18; i++) {
        const a = (2 * PI * i) / 18;
        const pos = end(nose, y + 0.575 * h * sin(a), s * z + 0.575 * w * cos(a), 0.021);
        b.ball(...pos, 0.006, 0.009, 0.008, i % 3 ? steel : white, i % 3 ? metal : lit);
      }
      lamp(0.194, 0.481, 0.023, 0xc2d9f4, metal);
      lamp(0, 0.236, 0.025, white, lit);
    }
    b.tube(
      line(20, (t) => deck(mix(0.96, nose, t), s * mix(0.781, 0.453, t), 0.002)),
      0.0024,
      black,
    );
    b.surface(
      14,
      5,
      (u, v) => {
        const x = mix(0.976, 2.48, u),
          z = s * mix(0.533, 0.39, u);
        return deck(x, z + s * (v - 0.5) * 0.103, 0.001 + 0.009 * sin(PI * u) * sin(PI * v));
      },
      color,
      paint,
      '',
      s > 0,
    );

    band(
      b,
      nose,
      s,
      [
        [0.409, 0.56, 0.606],
        [0.53, 0.561, 0.602],
        [0.827, 0.591, 0.612],
        [0.886, 0.575, 0.59],
      ],
      0.011,
      piano,
      metal,
    );
  }
  b.surface(8, 3, (u, v) => deck(2.423 - 0.053 * v, (0.5 - u) * 0.173, 0.004), white, 0, 'unit-road-bentley');
  b.box(nose + 0.018, 0.537, 0, 0.023, 0.133, 0.505, black);
  b.face(nose + 0.031, 0.537, 0, 0.466, 0.107, tag, white, 0, 0, PI / 2);
  b.box(nose + 0.024, 0.375, 0, 0.013, 0.083, 0.108, black, metal);
  b.ball(nose + 0.031, 0.375, 0, 0.007, 0.026, 0.026, gunmetal, metal);
}

function liftgate(b, brake, tag) {
  for (const s of sides) {
    const lamp = (a, c, d, tint, m, batch = b) =>
      oval(batch, tail, 0.869, 0.621 * s, 0.195, 0.078, a, c, d, tint, m);
    lamp(0, 1.161, 0.01, black, metal);
    lamp(0.56, 1, 0.017, 0x940512, metal);
    lamp(0.638, 0.898, 0.022, red, lit);
    lamp(0.439, 1, 0.026, 0xff4531, lit, brake);
    for (let i = 0; i < 26; i++) {
      const a = (2 * PI * i) / 26;
      b.ball(
        ...end(tail, 0.869 + 0.059 * sin(a), s * 0.621 + 0.15 * cos(a), 0.024),
        0.003,
        0.005,
        0.008,
        0xff6944,
        lit,
      );
    }
    band(
      b,
      tail,
      s,
      [
        [0, 0.925, 0.956],
        [0.397, 0.917, 0.954],
        [0.766, 0.935, 0.951],
      ],
      0.007,
      piano,
      metal,
    );
    band(
      b,
      tail,
      s,
      [
        [0.321, 0.442, 0.465],
        [0.708, 0.441, 0.478],
        [0.841, 0.457, 0.477],
      ],
      0.011,
      black,
      metal,
    );
    band(
      b,
      tail,
      s,
      [
        [0.416, 0.449, 0.458],
        [0.75, 0.451, 0.47],
      ],
      0.016,
      0x960d11,
    );
    const seam = [
      [0, 0.606],
      [0.45, 0.601],
      [0.677, 0.61],
      [0.768, 0.632],
      [0.791, 0.695],
      [0.795, 0.817],
      [0.816, 0.935],
      [0.772, 1.047],
    ];
    b.tube(
      seam.map(([z, y]) => end(tail, y, s * z, 0.006)),
      0.004,
      black,
    );
    for (const [r, c] of [
      [1, piano],
      [0.85, gunmetal],
      [0.76, black],
    ]) {
      oval(b, tail, 0.259, 0.639 * s, 0.152, 0.059, 0, r, 0.066 - r * 0.016, c, c === black ? 0 : metal);
    }
    b.tube(
      line(4, (t) => end(tail, 0.217 + t * 0.084, s * 0.639, 0.059)),
      0.006,
      piano,
      metal,
    );
  }
  b.face(tail - 0.019, 0.9, 0, 0.21, 0.061, 'unit-road-bentley', white, 0, 0, -PI / 2);
  b.face(tail - 0.009, 0.784, 0, 0.428, 0.047, 'unit-road-bentley-name', white, 0, 0, -PI / 2);
  b.box(tail - 0.002, 0.419, 0, 0.047, 0.154, 0.543, piano);
  b.face(tail - 0.027, 0.419, 0, 0.46, 0.109, tag, 0xffbd55, 0, 0, -PI / 2);
  brake.bar([-2.199, 1.603, -0.319], [-2.199, 1.603, 0.319], 0.011, red, lit);
}
function lowerTrim(b, x, s) {
  const front = x === nose;
  const edge = front
    ? [
        [0, 0.263],
        [0.386, 0.258],
        [0.516, 0.218],
        [0.806, 0.205],
        [0.861, 0.226],
      ]
    : [
        [0, 0.327],
        [0.355, 0.332],
        [0.481, 0.353],
        [0.792, 0.354],
        [0.846, 0.339],
      ];
  band(
    b,
    x,
    s,
    edge.map(([z, y]) => [z, 0.178, y + 0.026]),
    0.018,
    black,
    metal,
  );
  band(
    b,
    x,
    s,
    edge.map(([z, y]) => [z, y, y + 0.011]),
    0.025,
    orange,
  );
  const [lastZ, lastY] = edge.at(-1);
  const corner = (u, v) => {
    const y = mix(0.178, lastY + 0.026, v);
    return blend(end(x, y, s * lastZ, 0.018), side(x, y, s, 0.011), u);
  };
  b.surface(3, 5, corner, black, metal, '', s === Math.sign(x));
  b.bar(end(x, lastY + 0.005, s * lastZ, 0.025), side(x, lastY + 0.005, s, 0.014), 0.005, orange);
}
function flanks(b, s, inside) {
  const seam = (path) => {
    const points = [];
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i - 1],
        [a, h] = path[i];
      const n = Math.ceil(Math.hypot(a - x, h - y) / 0.036);
      for (let k = 0; k < n; k++) points.push(side(mix(x, a, k / n), mix(y, h, k / n), s, 0.003));
    }
    b.tube(points, 0.0032, black);
  };
  seam([
    [-1.249, 1.151],
    [-1.267, 1.042],
    [-1.225, 0.888],
    [-1.123, 0.665],
    [-1.014, 0.504],
    [-0.961, 0.321],
    [-0.892, 0.305],
    [0.805, 0.305],
    [0.866, 0.341],
    [0.923, 0.787],
    [0.879, 1.01],
    [0.804, 1.09],
  ]);
  seam([
    [-0.352, 1.106],
    [-0.372, 0.973],
    [-0.401, 0.608],
    [-0.339, 0.302],
  ]);
  for (const x of [-1.087, -0.203]) {
    const [a, y, z] = side(x, 0.992, s, 0.009);
    b.ball(a, y, z, 0.108, 0.037, 0.009, black);
    b.ball(a, y + 0.004, z + s * 0.017, 0.094, 0.022, 0.024, piano, metal);
    b.bar(
      [a - 0.054, y + 0.009, z + s * 0.041],
      [a + 0.048, y + 0.009, z + s * 0.041],
      0.002,
      gunmetal,
      metal,
    );
  }
  if (s > 0)
    seam(
      line(28, (t) => {
        const p = (q) => Math.sign(q) * abs(q) ** 0.42;
        return [-1.754 + 0.115 * p(cos(2 * PI * t)), 0.976 + 0.082 * p(sin(2 * PI * t))];
      }),
    );
  for (const [a, c, y, h, d, tint, finish] of [
    [-0.995, 0.996, 0.383, 0.033, 0.008, black, metal],
    [-1.039, 1.039, 0.209, 0.03, 0.021, black, metal],
    [-1.039, 1.039, 0.196, 0.006, 0.025, orange, 0],
  ]) {
    b.surface(23, 3, (u, v) => side(mix(a, c, u), y + (v - 0.5) * h * 2, s, d), tint, finish, '', s < 0);
  }
  // Continue the painted pinstripe around both bumper corners.
  for (const x of [tail, nose]) {
    const front = x === nose,
      y = front ? 0.229 : 0.342;
    const tip = front ? axle + arch : -axle - arch;
    const low = (t) => mix(y, front ? 0.216 : 0.208, t * t);
    const at = (u, v) => side(mix(x, tip, u), mix(0.178, low(u) + 0.021, v), s, 0.011);
    b.surface(16, 3, at, black, metal, '', front === s > 0);
    b.tube(
      line(16, (t) => side(mix(x, tip, t), low(t), s, 0.014)),
      0.005,
      orange,
    );
  }
  b.surface(
    8,
    3,
    (u, v) => side(0.575 + 0.276 * u + 0.062 * (1 - v), 0.871 + 0.058 * v + 0.023 * u, s, 0.008),
    black,
    metal,
    '',
    s < 0,
  );
  for (const i of [0, 1])
    b.bar(
      side(0.584 + i * 0.039, 0.927 - i * 0.033, s, 0.014),
      side(0.844, 0.95 - i * 0.032, s, 0.014),
      0.005,
      gunmetal,
      metal,
    );
  b.face(0.769, 0.38, s * 0.953, 0.061, 0.038, 'unit-road-bentley-s', white, 0, 0, s < 0 ? PI : 0);
  b.bar([0.702, 1.083, 0.889 * s], [0.628, 1.164, 1.003 * s], 0.025, piano, metal);
  if (!inside) {
    b.ball(0.643, 1.199, s * 1.011, 0.088, 0.063, 0.113, black, metal);
    b.ball(0.584, 1.199, s * 1.011, 0.032, 0.05, 0.094, steel, metal);
    b.bar([0.72, 1.186, s * 0.996], [0.686, 1.185, s * 1.101], 0.004, gunmetal, metal);
  }
}

function wheel(b) {
  const rim = 0.279,
    depth = 0.135;
  const polar = (r, a, d) => [r * cos(a), r * sin(a), d + depth];
  const disk = (r, d, h, c, m = 0) => b.cylinder(0, 0, depth + d, r, h, c, m, 1, 40, PI / 2);
  const ring = (r, d, t, c, m = 0) =>
    b.shape(new T.TorusGeometry(r, t, 6, 44), 0, 0, depth + d, 1, 1, 1, c, m);
  disk(radius, -depth, 0.206, black);
  for (const s of sides) {
    ring(radius - 0.031, s * 0.103 - depth, 0.031, piano);
    b.surface(
      4,
      44,
      (u, v) => polar(mix(rim, 0.36, u), v * PI * 2, s * depth - depth + 0.005 * sin(PI * u)),
      piano,
      0,
      '',
      s < 0,
    );
  }
  ring(0.332, 0.005, 0.002, black);
  ring(rim, 0.002, 0.013, black, paint);
  ring(rim - 0.001, 0.015, 0.003, gunmetal, metal);
  disk(rim, -0.045, 0.004, black);
  disk(0.206, -0.029, 0.008, 0x414247, metal);
  disk(0.086, -0.021, 0.012, piano);
  for (let i = 0; i < 5; i++) {
    const a = (PI * 2 * i) / 5;
    const blade = (u, v, d = 0) => {
      const w = 0.883 - 0.42 * sin(PI * v) - 0.102 * v;
      return polar(
        0.046 + v * 0.232,
        a + 0.14 * v + 0.335 * sin(v * PI) + w * (u - 0.5),
        0.017 + 0.017 * cos(v * PI) + 0.013 * sin(u * PI) + d,
      );
    };
    b.surface(6, 10, (u, v) => blade(u, v), 0x23232a, paint, '', true);
    b.surface(1, 10, (u, v) => blade(0.073 + u * 0.064, v, 0.002), gunmetal, metal, '', true);
    for (const k of [0, 1]) b.surface(1, 10, (u, v) => blade(k, v, -0.031 * u), black, metal, '', k === 0);
    b.cylinder(...polar(0.052, a - 0.54, 0.035), 0.011, 0.009, steel, metal, 1, 6, PI / 2);
  }
  disk(0.066, 0.022, 0.018, piano, paint);
  disk(0.039, 0.036, 0.012, black);
  b.face(0, 0, depth + 0.043, 0.071, 0.071, 'unit-road-bentley-hub', white, 0);
  const g = b.build(new T.Group());
  g.userData.radius = radius;
  b.box(-0.167, 0.019, depth - 0.011, 0.066, 0.157, 0.025, orange, paint, '', null, 0, 0, -0.117);
  b.ball(-0.171, 0.017, depth - 0.009, 0.042, 0.098, 0.017, orange);
  b.build(g).name = 'caliper';
  return g;
}
function seats(b, inside) {
  b.box(-0.37, 0.399, 0, 2.742, 0.145, 1.607, black);
  b.box(-1.773, 0.708, 0, 0.69, 0.692, 1.66, piano);
  for (const x of [-1.128, -0.154])
    for (const s of sides) {
      const z = s * 0.405;
      b.ball(x + 0.188, 0.688, z, 0.337, 0.109, 0.256, piano);
      b.ball(x, 0.965, z, 0.124, 0.354, 0.241, piano, 0, 0.164);
      b.ball(x - 0.063, 1.336, z, 0.098, 0.148, 0.161, black);
      if (inside)
        b.tube(
          line(36, (t) => [x - 0.062, 1.336 + 0.148 * sin(2 * PI * t), z + 0.161 * cos(2 * PI * t)]),
          0.0027,
          orange,
        );
      for (const k of sides) {
        b.ball(x + 0.045, 0.963, z + 0.19 * k, 0.113, 0.321, 0.076, black, 0, 0.173);
        b.bar([x - 0.045, 1.159, z + k * 0.074], [x - 0.051, 1.265, z + k * 0.074], 0.009, gunmetal, metal);
        if (inside) {
          b.bar([x + 0.155, 0.764, z + k * 0.139], [x + 0.063, 1.184, z + k * 0.138], 0.003, orange);
        }
      }
    }
  b.ball(-1.148, 0.94, 0, 0.121, 0.341, 0.228, piano, 0, 0.164);
  b.ball(-1.234, 1.292, 0, 0.092, 0.099, 0.126, piano);
  if (inside) {
    // Bridge the curved lower windscreen and dashboard on the cabin side.
    b.surface(
      32,
      3,
      (u, v) => {
        const [x, y, z] = roof(18, 2 * u - 1);
        return [mix(0.56, x, v), mix(1.059, y, v), mix((2 * u - 1) * 0.848, z, v)];
      },
      piano,
    );
    b.box(0.813, 0.648, 0, 0.194, 0.491, 1.645, piano);
  } else {
    b.box(0.799, 0.974, 0, 0.402, 0.228, 1.648, piano);
    b.shape(
      new T.TorusGeometry(0.17, 0.02, 6, 32),
      0.397,
      1.006,
      -0.405,
      1,
      1,
      1,
      black,
      0,
      '',
      -0.29,
      -PI / 2,
    );
  }
}
function body(b, brake, map, tag, color, inside, tuned) {
  shell(b, color);
  glasshouse(b, color, inside, tuned);
  fascia(b, tag, color);
  liftgate(b, brake, tag);
  for (const s of sides) {
    flanks(b, s, inside);
    for (const x of [nose, tail]) lowerTrim(b, x, s);
  }
  seats(b, inside);
}

export const bentaygaModel = {
  body,
  decals,
  wheel,
  belt: 1.096,
  roof: spec.height,
  suv: true,
  axle,
  track: spec.track,
  driverSide: -0.405,
  mirrorX: 0.64,
  finish: 'satin',
};

export function distantBentayga(scene, b, color, tuned) {
  glasshouse(b, color, false, tuned, true);
  const xs = [tail, -2.298, -axle, -0.97, 0, 0.936, axle, 2.091, nose];
  for (const s of sides) {
    b.surface(
      xs.length - 1,
      2,
      (u, v, i) => side(xs[i], mix(0.189, station(xs[i])[1], v), s),
      color,
      paint,
      '',
      s < 0,
    );
    b.box(0, 0.225, 0.914 * s, 2.081, 0.036, 0.033, orange);
    for (const a of [-axle, axle]) {
      b.cylinder(a, radius, s * 0.899, radius, 0.24, black, 0, 1, 14, PI / 2);
      b.cylinder(a, radius, s * 1.024, 0.27, 0.014, gunmetal, metal, 1, 12, PI / 2);
    }
    b.ball(...end(tail, 0.867, s * 0.609, 0.017), 0.067, 0.076, 0.212, red, lit);
    b.ball(...end(nose, 0.819, s * 0.606, 0.014), 0.061, 0.094, 0.122, white, lit);
    b.ball(...end(nose, 0.848, s * 0.801, 0.014), 0.06, 0.062, 0.079, white, lit);
    b.ball(...end(nose, 0.423, s * 0.688, 0.014), 0.074, 0.123, 0.17, black);
  }
  b.surface(
    8,
    3,
    (u, v, i) => deck(xs[i], (v * 2 - 1) * (station(xs[i])[0] - shoulder)),
    color,
    paint,
    '',
    true,
  );
  for (const x of [tail, nose]) {
    b.surface(
      12,
      3,
      (u, v) => {
        const y = mix(0.183, station(x)[1], v);
        return end(x, y, (u * 2 - 1) * side(x, y, 1)[2]);
      },
      color,
      paint,
      '',
      x > 0,
    );
  }
  b.box(nose, 0.765, 0, 0.021, 0.341, 0.868, black);
  b.box(nose, 0.366, 0, 0.032, 0.164, 0.877, piano);
  const g = b.build(scene);
  g.userData.disposeGeometry = true;
  return g;
}
