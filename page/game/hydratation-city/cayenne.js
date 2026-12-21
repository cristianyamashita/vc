// Cayenne GTS Coupé. Metres from the axle midpoint, +X towards the nose.
import * as T from 'three';
import { bodyPanels } from './body-panels.js';
import { neighborhoodModels } from './drivetrain.js';

const { PI, cos, sin, abs, sqrt } = Math;
const spec = neighborhoodModels.cayenne;
const axle = spec.wheelbase / 2,
  nose = 2.397,
  tail = nose - spec.length + 0.05;
const radius = 0.394,
  arch = 0.436,
  shoulder = 0.093;
const black = 0x07090d,
  shadow = 0x12141a,
  graphite = 0x292c32,
  alloy = 0x89939e;
const steel = 0xc3c9d0,
  white = 0xeeffff,
  ruby = 0xe71019,
  lit = 1,
  paint = 2,
  metal = 3;
const sides = [-1, 1],
  mix = (a, b, t) => a + (b - a) * t;
const sat = (t) => Math.max(0, Math.min(1, t));
const blend = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
const line = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
// Half width, shoulder height and central height. The wings rise higher
// than the centre of the bonnet, then drop steeply into the lamp pods.
const stations = [
  [tail, 0.912, 1.099, 1.121],
  [-2.431, 0.938, 1.145, 1.157],
  [-2.35, 0.958, 1.17, 1.173],
  [-2.211, 0.972, 1.187, 1.198],
  [-2.065, 0.978, 1.192, 1.203],
  [-1.821, 0.989, 1.186, 1.19],
  [-axle, 0.9945, 1.165, 1.166],
  [-1.192, 0.985, 1.156, 1.157],
  [-1.043, 0.974, 1.145, 1.15],
  [-0.842, 0.955, 1.134, 1.142],
  [-0.474, 0.945, 1.114, 1.12],
  [-0.144, 0.94, 1.098, 1.106],
  [0.25, 0.942, 1.084, 1.095],
  [0.63, 0.946, 1.075, 1.084],
  [0.917, 0.952, 1.069, 1.082],
  [1.064, 0.967, 1.077, 1.079],
  [1.256, 0.979, 1.094, 1.07],
  [axle, 0.984, 1.097, 1.057],
  [1.629, 0.985, 1.085, 1.033],
  [1.773, 0.981, 1.069, 1.008],
  [1.905, 0.976, 1.044, 0.98],
  [2.035, 0.969, 1.006, 0.947],
  [2.154, 0.963, 0.951, 0.912],
  [2.256, 0.952, 0.884, 0.871],
  [2.328, 0.937, 0.829, 0.829],
  [2.373, 0.91, 0.792, 0.794],
  [nose, 0.884, 0.75, 0.77],
];
// Side view of the coupé roof, with offsets for the window seals.
const rails = [
  [-2.318, 1.18, 0.878, 0, 0],
  [-2.021, 1.29, 0.812, 0.06, 0.013],
  [-1.848, 1.398, 0.746, 0.126, 0.029],
  [-1.658, 1.478, 0.703, 0.187, 0.047],
  [-1.523, 1.521, 0.69, 0.226, 0.083],
  [-1.481, 1.532, 0.687, 0.192, 0.049],
  [-1.39, 1.556, 0.685, 0.134, 0.034],
  [-1.274, 1.581, 0.684, 0.094, 0.025],
  [-1.122, 1.602, 0.685, 0.065, 0.018],
  [-0.933, 1.614, 0.688, 0.046, 0.016],
  [-0.662, 1.619, 0.694, 0.044, 0.015],
  [-0.353, 1.617, 0.699, 0.044, 0.013],
  [-0.14, 1.612, 0.704, 0.044, 0.013],
  [0.042, 1.598, 0.709, 0.045, 0.011],
  [0.149, 1.574, 0.715, 0.048, 0.012],
  [0.266, 1.528, 0.734, 0.05, 0.012],
  [0.419, 1.439, 0.763, 0.048, 0.013],
  [0.627, 1.303, 0.807, 0.045, 0.012],
  [0.793, 1.184, 0.838, 0.041, 0.01],
  [0.943, 1.07, 0.86, 0, 0],
];
const frontGlass = 14,
  rearGlass = 7,
  base = rails.length - 1;
function wrap(x, y, z) {
  const q = abs(z);
  if (x > 0)
    return (
      x -
      sat((x - 1.78) / (nose - 1.78)) *
        (0.101 * q * q +
          0.406 * q ** 7 +
          0.128 * sat((0.442 - y) / 0.26) ** 2 +
          0.025 * sat((y - 0.676) / 0.1) ** 2)
    );
  return (
    x +
    sat((-x - 1.882) / (-tail - 1.882)) *
      (0.099 * q * q +
        0.373 * q ** 8 +
        0.103 * sat((0.456 - y) / 0.277) ** 2 +
        0.05 * sat((y - 0.951) / 0.198) ** 2 +
        0.049 * Math.exp(-(((y - 0.714) / 0.106) ** 2)))
  );
}
const { station, side, deck, shell, band } = bodyPanels({
  stations,
  rails,
  wrap,
  axle,
  wheelRadius: radius,
  arch,
  shoulder,
});
const end = (x, y, z, d = 0) => [wrap(x, y, z) + Math.sign(x) * d, y, z];

function decals(map) {
  map('unit-road-cayenne-embroidery', 384, 128, (g) => {
    g.font = 'bold italic 142px Arial';
    g.fillStyle = '#d03239';
    g.fillText('GTS', 32, 113);
  });
  map('unit-road-cayenne-crest', 320, 400, (g) => {
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(11, 35);
    g.quadraticCurveTo(160, -9, 309, 35);
    g.bezierCurveTo(304, 258, 279, 345, 160, 392);
    g.bezierCurveTo(41, 345, 16, 258, 11, 35);
    g.closePath();
    g.fillStyle = '#e6ab53';
    g.fill();
    g.strokeStyle = '#2e1b12';
    g.lineWidth = 9;
    g.stroke();
    g.clip();
    g.fillStyle = '#17100f';
    g.textAlign = 'center';
    g.font = 'bold 47px Arial';
    g.fillText('PORSCHE', 160, 72, 255);
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 4; j++) {
        g.fillStyle = j % 2 ? '#ab1810' : '#100c0d';
        g.fillRect(i === 0 ? 161 : 17, 88 + 137 * i + 34 * j, 141, 33);
      }
      for (let j = 0; j < 3; j++) {
        const x = i === 0 ? 44 : 181,
          y = 120 + 132 * i + 37 * j;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + 68, y + 18, x + 92, y - 18);
        for (let k = 1; k < 4; k++) {
          g.moveTo(x + 18 * k, y + 2);
          g.lineTo(x + 18 * k - 9, y - 16);
        }
        g.lineWidth = 7;
        g.stroke();
      }
    }
    g.fillStyle = '#e3ad65';
    g.beginPath();
    g.moveTo(102, 158);
    g.lineTo(218, 158);
    g.lineTo(211, 268);
    g.lineTo(160, 302);
    g.lineTo(109, 268);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#17100c';
    g.beginPath();
    g.moveTo(130, 256);
    g.lineTo(145, 225);
    g.lineTo(132, 207);
    g.lineTo(116, 212);
    g.lineTo(138, 180);
    g.lineTo(155, 185);
    g.lineTo(169, 224);
    g.lineTo(193, 216);
    g.lineTo(201, 191);
    g.lineTo(201, 231);
    g.lineTo(188, 241);
    g.lineTo(192, 275);
    g.lineTo(168, 253);
    g.lineTo(154, 241);
    g.fill();
  });
  map('unit-road-cayenne-bar', 1440, 104, (g) => {
    g.textAlign = 'center';
    g.font = 'bold 97px Arial';
    for (let i = 0; i < 7; i++)
      for (const [d, c] of [
        [3, '#020204'],
        [0, '#85868b'],
      ]) {
        g.fillStyle = c;
        g.fillText('PORSCHE'[i], 102 + 206 * i, 87 + d);
      }
  });
  for (const [key, name, width] of [
    ['gts', 'GTS', 456],
    ['script', 'Cayenne GTS', 1450],
  ]) {
    map('unit-road-cayenne-' + key, width, 192, (g) => {
      g.translate(25, 144);
      g.transform(1, 0, -0.28, 1, 0, 0);
      g.font = key === 'gts' ? 'italic 900 172px Arial' : 'bold italic 169px Georgia';
      g.scale((width - 68) / g.measureText(name).width, 1);
      g.fillStyle = '#505058';
      g.fillText(name, 1, 4);
      g.fillStyle = '#090a0e';
      g.fillText(name, 0, 0);
    });
  }
}
function roof(i, q) {
  const [x, y, w] = rails[i],
    k = 1 - q * q;
  if (i === 0 || i === base) {
    const a = x + k * (i === 0 ? -0.094 : 0.118);
    return deck(a, q * (station(a)[0] - shoulder));
  }
  return [
    x + k * (i === 1 ? -0.14 : i <= rearGlass ? -0.094 : i >= frontGlass ? 0.118 : 0),
    y + 0.035 * k,
    w * q,
  ];
}
function glasshouse(b, color, inside, far = false) {
  // The central panoramic panel sits flush between the painted roof bows.
  const patch = (lo, hi, start, stop, c, key = '', reverse = false, dy = 0) => {
    b.surface(
      far ? 6 : 24,
      hi - lo,
      (u, v, i, j) => {
        const [x, y, z] = roof(lo + j, mix(start, stop, u));
        return [x, y + dy, z];
      },
      c,
      key || reverse ? 0 : paint,
      far ? '' : key,
      reverse,
    );
  };
  patch(rearGlass, frontGlass, -0.94, 0.94, shadow);
  if (!inside) {
    patch(0, rearGlass, -1, 1, far ? shadow : white, 'panorama');
    patch(frontGlass, base, -1, 1, far ? graphite : white, 'tint');
  } else {
    patch(rearGlass, frontGlass, -1, 1, shadow, '', true, -0.032);
    b.surface(24, 3, (u, v) => blend([0.55, 1.014, (2 * u - 1) * 0.846], roof(base, 2 * u - 1), v), graphite);
  }
  for (const s of sides) {
    patch(rearGlass, frontGlass, Math.min(s, s * 0.94), Math.max(s, s * 0.94), color);
    const rail = rails.map((_, i) => roof(i, s));
    const sill = rails.map(([x]) => deck(x, s * (station(x)[0] - shoulder)));
    const top = rail.map(([x, y, z], i) => [x, y - rails[i][3], z + s * rails[i][3] * 0.434]);
    const bottom = sill.map(([x, y, z], i) => [x, y + rails[i][4], z - s * rails[i][4] * 0.21]);
    // Rounded tip of the small fixed quarter light.
    top[4] = bottom[4] = [-1.541, 1.265, s * 0.876];
    top[5] = [-1.506, 1.315, s * 0.837];
    const strip = (low, high, a, j, c, key = '', inverse = false) =>
      b.surface(
        j - a,
        2,
        (u, v, i) => blend(low[i + a], high[i + a], v),
        c,
        key || inverse ? 0 : paint,
        far ? '' : key,
        s < 0 !== inverse,
      );
    strip(sill, bottom, 0, base, color);
    strip(top, rail, 0, base, color);
    strip(bottom, top, 0, 4, color);
    if (!inside) {
      strip(bottom, top, 4, 11, far ? shadow : white, 'panorama');
      strip(bottom, top, 11, base, far ? graphite : white, 'tint');
    } else {
      strip(top, rail, 0, base, shadow, '', true);
      strip(bottom, top, 0, 4, shadow, '', true);
      const lining = bottom.map(([x, y]) => [x, y - 0.04, s * 0.823]);
      strip(lining, bottom, 0, base, graphite, '', true);
      strip(
        lining.map(([x]) => [x, 0.36, s * 0.823]),
        lining,
        0,
        base,
        black,
        '',
        true,
      );
      b.tube(rail.slice(frontGlass), 0.046, shadow, 0, 12);
    }
    if (far) continue;
    b.tube(rail, 0.014, color, paint, 10);
    b.tube(rail.slice(frontGlass), 0.031, color, paint, 10);
    b.tube(top.slice(4), 0.012, black, metal);
    b.tube(bottom.slice(4), 0.012, black, metal);
    for (const [i, w, rake] of [
      [8, 0.021, 0.105],
      [11, 0.057, -0.082],
      [18, 0.009, -0.046],
    ]) {
      // Follow the actual glass normals so pillars remain flush even on the
      // strongly curved rear quarter window.
      const pillar = (u, v) => {
        const offset = w * (2 * u - 1) + rake * v,
          k = offset < 0 ? i - 1 : i + 1;
        const a = blend(bottom[i], top[i], v),
          c = blend(bottom[k], top[k], v);
        const [x, y, z] = blend(a, c, Math.min(1, abs(offset / (c[0] - a[0]))));
        return [x, y, z + s * 0.007];
      };
      b.surface(6, 5, pillar, black, metal, '', s < 0);
      if (inside) b.surface(6, 5, pillar, shadow, 0, '', s > 0);
    }
    b.tube(
      line(14, (t) => {
        const [x, y, z] = roof(base, s * (0.056 + 0.81 * t));
        return [x - 0.043 + t * 0.045, y + 0.018, z];
      }),
      0.009,
      black,
    );
  }
  // Fixed spoiler above the rear window.
  const foil = (u, v) => {
    const q = u * 2 - 1,
      [x, y, z] = roof(rearGlass, q);
    const a = 2 * PI * v;
    return [x - 0.109 - 0.169 * cos(a), y + 0.035 + 0.024 * sin(a) - 0.014 * (1 + cos(a)), z];
  };
  b.surface(far ? 8 : 24, far ? 4 : 12, foil, black, paint);
  if (far) return;
  for (const s of sides) {
    const [x, y, z] = roof(rearGlass, s);
    b.tube(
      [
        [x + 0.043, y + 0.027, z],
        [x - 0.255, y + 0.008, z],
        [x - 0.21, y - 0.051, z + s * 0.01],
      ],
      0.019,
      black,
      paint,
    );
    b.bar([x - 0.164, y + 0.016, s * 0.507], [x - 0.166, y - 0.055, s * 0.507], 0.023, black);
  }
  for (const i of [0, rearGlass, frontGlass, base])
    b.tube(
      line(24, (t) => roof(i, t * 2 - 1)),
      0.012,
      black,
    );
  b.ball(-1.043, 1.633, 0, 0.109, 0.037, 0.026, black, paint, -0.176);
}

// Project each layer of the smoked Matrix lamp onto the slope of the wing.
// The outer corner turns down over the shoulder instead of ending on the bonnet.
function headlight(b, s) {
  const lens = (u, v, d) => {
    const r = 2 * v - 1,
      trim = 0.036 * (1 - sqrt(1 - sat((abs(r) - 0.47) / 0.53) ** 2));
    const x = 2.363 - 0.323 * v - 0.08 * u + 0.011 * r * r - 0.018;
    const z = mix(0.47 + 0.139 * v + trim, 0.854 + 0.085 * v - trim, u);
    const limit = station(x)[0] - shoulder;
    if (z <= limit) return deck(x, z * s, d);
    const t = (z - limit) / shoulder;
    return side(x, station(x)[1] - 0.143 * (1 - (1 - sat(t)) ** (1 / 2.3)) + d, s, d * t);
  };
  const pane = (a, c, j, k, d, tint, m = 0) =>
    b.surface(16, 10, (u, v) => lens(mix(a, c, u), mix(j, k, v), d), tint, m, '', s > 0);
  pane(0, 1, 0, 1, 0.005, black, metal);
  pane(0.027, 0.976, 0.046, 0.949, 0.008, 0x28303c, metal);
  pane(0.049, 0.946, 0.09, 0.881, 0.011, shadow, paint);
  pane(0.091, 0.909, 0.104, 0.166, 0.014, 0x899db1, metal);
  for (const y of [0.315, 0.672])
    for (const z of [0.405, 0.724]) {
      const tile = (w, h, d, tint, m) =>
        b.surface(
          6,
          3,
          (u, v) => lens(z + w * (u * 2 - 1) * (0.86 + 0.14 * sin(PI * v)), y + h * (v * 2 - 1), d),
          tint,
          m,
          '',
          s > 0,
        );
      tile(0.127, 0.136, 0.015, alloy, metal);
      tile(0.11, 0.114, 0.018, 0x384555, metal);
      tile(0.064, 0.076, 0.021, 0xa2b8d1, metal);
      tile(0.052, 0.052, 0.024, white, lit);
      b.tube(
        line(6, (t) => lens(z + (t - 0.5) * 0.208, y + 0.103, 0.022)),
        0.0045,
        white,
        lit,
      );
    }
  for (const k of [0, 1]) {
    b.tube(
      line(16, (t) => lens(t, k, 0.006)),
      0.005,
      black,
      metal,
    );
    b.tube(
      line(16, (t) => lens(k, t, 0.006)),
      0.005,
      black,
      metal,
    );
  }
}
function front(b, color, tag) {
  for (const s of sides) {
    headlight(b, s);
    b.tube(
      line(22, (t) => deck(mix(1.003, 2.015, t), s * mix(0.803, 0.756, t), 0.0015)),
      0.0026,
      shadow,
    );
    b.tube(
      line(14, (t) => deck(2.361, s * t * 0.518, 0.003)),
      0.0027,
      shadow,
    );
    b.surface(
      22,
      6,
      (u, v) => {
        const x = mix(1.063, 2.357, u);
        const z = mix(0.43, 0.178, u) + (0.106 + 0.081 * u) * (v - 0.5);
        return deck(x, s * z, 0.001 + 0.014 * sin(PI * v) * sin(PI * u));
      },
      color,
      paint,
      '',
      s > 0,
    );
    // Three intakes with black aero blades and body-coloured dividers.
    const vent = (rows, d, c, m = 0) => band(b, nose, s, rows, d, c, m);
    vent(
      [
        [0, 0.41, 0.693],
        [0.427, 0.423, 0.701],
        [0.805, 0.396, 0.724],
        [0.841, 0.441, 0.688],
      ],
      0.012,
      black,
    );
    vent(
      [
        [0.509, 0.428, 0.468],
        [0.609, 0.328, 0.46],
        [0.789, 0.327, 0.447],
        [0.84, 0.402, 0.436],
      ],
      0.012,
      black,
    );
    vent(
      [
        [0, 0.294, 0.35],
        [0.313, 0.29, 0.347],
        [0.531, 0.283, 0.336],
        [0.617, 0.262, 0.285],
      ],
      0.017,
      shadow,
      metal,
    );
    vent(
      [
        [0.429, 0.413, 0.684],
        [0.469, 0.419, 0.688],
        [0.497, 0.424, 0.689],
        [0.513, 0.436, 0.688],
      ],
      0.022,
      color,
      paint,
    );
    vent(
      [
        [0.47, 0.421, 0.445],
        [0.713, 0.418, 0.446],
        [0.811, 0.431, 0.444],
      ],
      0.024,
      color,
      paint,
    );
    vent(
      [
        [0.498, 0.592, 0.622],
        [0.547, 0.592, 0.622],
        [0.802, 0.596, 0.616],
      ],
      0.026,
      graphite,
      metal,
    );
    vent(
      [
        [0.519, 0.605, 0.613],
        [0.772, 0.607, 0.614],
      ],
      0.031,
      steel,
      metal,
    );
    for (const z of [0.173, 0.401, 0.618, 0.692, 0.772]) {
      const top = z < 0.5 ? 0.692 : 0.421,
        bottom = z < 0.5 ? 0.415 : 0.336;
      vent(
        [
          [z - 0.011, bottom, top],
          [z + 0.011, bottom, top],
        ],
        0.019,
        graphite,
        metal,
      );
    }
    for (const y of [0.497, 0.593]) {
      vent(
        [
          [0, y, y + 0.022],
          [0.432, y + 0.006, y + 0.029],
        ],
        0.026,
        graphite,
        metal,
      );
      vent(
        [
          [0, y + 0.014, y + 0.019],
          [0.43, y + 0.021, y + 0.027],
        ],
        0.029,
        alloy,
        metal,
      );
    }
    vent(
      [
        [0, 0.178, 0.237],
        [0.357, 0.178, 0.217],
        [0.809, 0.178, 0.212],
      ],
      0.014,
      black,
      metal,
    );
    // Rounded body-coloured returns cast a shadow onto the intake blades.
    b.tube(
      line(15, (t) => end(nose, 0.41 + 0.267 * t, s * 0.488, 0.027)),
      0.02,
      color,
      paint,
      10,
    );
    b.tube(
      line(12, (t) => end(nose, 0.432 + 0.01 * t, s * (0.465 + 0.331 * t), 0.021)),
      0.014,
      color,
      paint,
      10,
    );
    b.tube(
      line(14, (t) => end(nose, 0.699 + 0.019 * t, s * (0.456 + 0.346 * t), 0.012)),
      0.011,
      shadow,
      metal,
    );
    b.tube(
      line(11, (t) => end(nose, 0.657 - 0.239 * t, s * 0.825, 0.018)),
      0.012,
      graphite,
      metal,
    );
    const marker = (u, v) => side(2.049 + 0.151 * u, 0.64 + 0.009 * u + 0.023 * v, s, 0.008);
    b.surface(7, 2, marker, 0xfb6724, lit, '', s < 0);
    b.ball(...end(nose, 0.375, s * 0.488, 0.005), 0.011, 0.013, 0.013, shadow);
  }
  b.surface(
    8,
    6,
    (u, v) => deck(2.316 - 0.098 * v, (0.5 - u) * 0.066, 0.004),
    white,
    0,
    'unit-road-cayenne-crest',
  );
  b.box(nose + 0.026, 0.363, 0, 0.022, 0.123, 0.479, black);
  b.face(nose + 0.038, 0.363, 0, 0.464, 0.109, tag, white, 0, 0, PI / 2);
  b.box(nose + 0.027, 0.645, 0, 0.013, 0.046, 0.069, graphite);
  b.ball(nose + 0.035, 0.645, 0, 0.013, 0.016, 0.016, black, metal);
}

function rear(b, brake, tag) {
  for (const s of sides) {
    const layer = (rows, d, c, m = 0, batch = b) => band(batch, tail, s, rows, d, c, m);
    layer(
      [
        [0, 0.899, 1.028],
        [0.648, 0.913, 1.043],
        [0.831, 0.948, 1.043],
        [0.868, 1.014, 1.038],
      ],
      0.008,
      black,
      metal,
    );
    layer(
      [
        [0.552, 0.923, 0.979],
        [0.805, 0.951, 1.025],
        [0.84, 1.019, 1.031],
      ],
      0.011,
      alloy,
      metal,
    );
    layer(
      [
        [0.47, 0.934, 1.003],
        [0.803, 0.963, 1.023],
      ],
      0.014,
      shadow,
      metal,
    );
    layer(
      [
        [0, 0.974, 0.998],
        [0.534, 0.981, 1.006],
        [0.762, 0.995, 1.012],
        [0.796, 1.004, 1.012],
      ],
      0.019,
      0xff1820,
      lit,
    );
    layer(
      [
        [0.391, 0.946, 0.963],
        [0.769, 0.972, 0.99],
      ],
      0.021,
      ruby,
      lit,
      brake,
    );
    layer(
      [
        [0.438, 0.381, 0.415],
        [0.739, 0.394, 0.423],
        [0.807, 0.421, 0.43],
      ],
      0.012,
      black,
      metal,
    );
    layer(
      [
        [0.503, 0.396, 0.411],
        [0.761, 0.404, 0.419],
      ],
      0.016,
      0xab0012,
    );
    layer(
      [
        [0, 0.18, 0.316],
        [0.433, 0.18, 0.312],
        [0.52, 0.18, 0.248],
        [0.589, 0.18, 0.184],
      ],
      0.016,
      black,
    );
    layer(
      [
        [0, 0.36, 0.567],
        [0.285, 0.36, 0.552],
        [0.404, 0.365, 0.399],
      ],
      0.014,
      shadow,
      metal,
    );
    layer(
      [
        [0.478, 0.18, 0.218],
        [0.532, 0.18, 0.324],
        [0.734, 0.18, 0.317],
        [0.789, 0.18, 0.206],
      ],
      0.02,
      black,
      metal,
    );
    for (const z of [0.122, 0.25, 0.374])
      b.tube(
        line(6, (t) => end(tail, 0.187 + t * 0.127, s * (z + 0.024 * t), 0.031)),
        0.009,
        graphite,
        metal,
      );
    for (const z of [0.575, 0.698]) {
      const point = end(tail, 0.25, s * z, 0.002);
      b.cylinder(...point, 0.056, 0.117, black, metal, 1, 28, 0, PI / 2);
      b.shape(
        new T.TorusGeometry(0.052, 0.005, 8, 32),
        point[0] - 0.058,
        point[1],
        point[2],
        1,
        1,
        1,
        0x62646c,
        metal,
        '',
        0,
        -PI / 2,
      );
      b.cylinder(point[0] - 0.059, 0.25, s * z, 0.047, 0.002, 0x030305, 0, 1, 28, 0, PI / 2);
    }
    b.tube(
      line(22, (t) => end(tail, mix(0.704, 1.078, t), s * (0.547 + 0.017 * t), 0.006)),
      0.003,
      shadow,
    );
    b.tube(
      line(14, (t) =>
        end(tail, 0.704 - 0.127 * sin((t * PI) / 2), s * (0.385 + 0.162 * cos((PI * t) / 2)), 0.004),
      ),
      0.003,
      shadow,
    );
    b.bar(end(tail, 0.577, s * 0.385, 0.004), end(tail, 0.577, 0, 0.004), 0.003, shadow);
    b.ball(...end(tail, 0.363, 0.46 * s, 0.007), 0.007, 0.014, 0.014, graphite);
  }
  b.surface(
    18,
    2,
    (u, v) => end(tail, 0.915 + 0.038 * v, (u - 0.5) * 0.535, 0.023),
    white,
    0,
    'unit-road-cayenne-bar',
  );
  b.surface(
    14,
    3,
    (u, v) => end(tail, 0.798 + 0.045 * v, (u - 0.5) * 0.33, 0.007),
    white,
    0,
    'unit-road-cayenne-script',
  );
  b.box(tail - 0.014, 0.462, 0, 0.028, 0.144, 0.493, black);
  b.face(tail - 0.029, 0.462, 0, 0.463, 0.109, tag, white, 0, 0, -PI / 2);
  brake.bar([-1.649, 1.586, -0.291], [-1.649, 1.586, 0.291], 0.009, ruby, lit);
}
// The tailgate blade is separate from the fixed spoiler on the roof.
// The struts slide into sockets in the deck as the blade retracts.
function spoiler(root, Batch, color, tuned) {
  const b = new Batch('lacquer');
  const edge = (u, v) => {
    const q = u * 2 - 1,
      a = 2 * PI * v;
    const x = mix(-2.38, -2.464, 0.5 + 0.5 * cos(a)) + 0.106 * q * q;
    return [x, 1.157 + 0.017 * sin(a) + 0.014 * cos(a) + 0.008 * q * q, (tuned ? 0.787 : 0.687) * q];
  };
  b.surface(32, 12, edge, black, paint);
  b.tube(
    line(20, (t) => edge(t, 0.189)),
    0.008,
    color,
    paint,
  );
  for (const s of sides) {
    b.tube(
      line(12, (t) => edge(s > 0 ? 1 : 0, t)),
      0.006,
      black,
      metal,
    );
    b.surface(
      1,
      12,
      (u, v) => blend(edge(s > 0 ? 1 : 0, v), [-2.319, 1.165, s * (tuned ? 0.787 : 0.687)], u),
      black,
      metal,
      '',
      s < 0,
    );
    b.bar([-2.394, 1.16, s * 0.446], [-2.348, 0.991, s * 0.446], 0.018, graphite, metal);
  }
  const blade = b.build(root);
  root.userData.spoilerBlade = blade;
  blade.name = 'cayenne-spoiler';
  let raised = 0;
  return (v, dt) => {
    const target = v * 3.6 >= 90 || tuned ? 1 : 0;
    raised += Math.sign(target - raised) * Math.min(abs(target - raised), dt * 1.6);
    const extension = raised * raised * (3 - 2 * raised);
    blade.position.set(-0.036 * extension, 0.135 * extension, 0);
  };
}
function flanks(b, s, color, inside) {
  const gap = (points) => {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1],
        [a, h] = points[i];
      b.tube(
        line(Math.ceil(Math.hypot(a - x, h - y) / 0.043), (t) => side(mix(x, a, t), mix(y, h, t), s, 0.003)),
        0.0025,
        black,
      );
    }
  };
  gap([
    [-1.317, 1.166],
    [-1.383, 1.075],
    [-1.368, 0.87],
    [-1.349, 0.828],
  ]);
  gap([
    [-0.999, 0.409],
    [-0.981, 0.251],
    [0.926, 0.251],
    [0.971, 0.41],
    [0.985, 0.805],
    [0.959, 0.98],
    [0.928, 1.069],
  ]);
  gap([
    [-0.331, 1.103],
    [-0.289, 0.91],
    [-0.267, 0.629],
    [-0.296, 0.25],
  ]);
  gap([
    [1.752, 0.708],
    [2.015, 0.836],
    [2.198, 0.891],
    [2.223, 0.909],
  ]);
  gap([
    [-1.753, 0.701],
    [-1.984, 0.896],
    [-2.267, 1.029],
  ]);
  // The light bar turns into a tapered lens on the rear fender.
  const corner = (u, v, d = 0.008) => {
    const y = mix(0.943 + 0.083 * u, 1.042 - 0.009 * u, v);
    return side(mix(tail, -2.263, u), y, s, d);
  };
  b.surface(12, 3, (u, v) => corner(u, v), shadow, metal, '', s < 0);
  b.surface(10, 3, (u, v) => corner(0.23 + u * 0.519, 0.115 + 0.72 * v, 0.012), alloy, metal, '', s < 0);
  b.surface(8, 2, (u, v) => corner(0.445 * u, 0.573 + 0.181 * v, 0.016), ruby, lit, '', s < 0);
  b.surface(
    7,
    5,
    (u, v) => {
      const y = mix(0.944, 1.041, v);
      return end(tail, y, s * mix(0.806, abs(side(tail, y, s)[2]) + 0.007, u), 0.011);
    },
    black,
    metal,
    '',
    s < 0,
  );
  b.surface(
    7,
    2,
    (u, v) => {
      const y = mix(0.993, 1.01, v);
      return end(tail, y, s * mix(0.76, abs(side(tail, y, s)[2]) + 0.007, u), 0.017);
    },
    ruby,
    lit,
    '',
    s < 0,
  );
  // Tension line above the sill is strongest just aft of the front wheel.
  b.surface(
    24,
    9,
    (u, v) => {
      const x = mix(-1.016, 1.013, u),
        y = 0.449 + 0.176 * v + 0.036 * u;
      return side(x, y, s, 0.001 + 0.015 * sin(PI * u) * sin(PI * v) ** 2);
    },
    color,
    paint,
    '',
    s < 0,
  );
  for (const x of [-1.116, -0.072]) {
    const [a, y, z] = side(x, 0.95 - 0.046 * x, s, 0.004);
    b.ball(a, y - 0.013, z, 0.107, 0.044, 0.01, 0x520116, paint);
    b.ball(a, y + 0.006, z + 0.018 * s, 0.119, 0.025, 0.024, black, paint);
    b.bar([a - 0.077, y - 0.002, z + 0.04 * s], [a + 0.049, y - 0.002, z + 0.04 * s], 0.003, graphite, metal);
  }
  if (s > 0)
    gap(
      line(28, (t) => {
        const p = (a) => Math.sign(a) * abs(a) ** 0.54;
        return [-1.657 + 0.121 * p(cos(2 * PI * t)), 1.024 + 0.078 * p(sin(2 * PI * t))];
      }),
    );
  b.tube(
    line(15, (v) => side(-0.276 - 0.02 * v, 0.462 + v * 0.19, s, 0.005 + 0.015 * sin(PI * v) ** 2)),
    0.0026,
    black,
  );
  for (const a of [-axle, axle]) {
    b.surface(
      36,
      5,
      (u, v) => {
        const r = arch + 0.091 * v;
        return side(a - r * cos(PI * u), radius + r * sin(PI * u), s, 0.007 * (1 - v) + 0.018 * sin(PI * v));
      },
      color,
      paint,
      '',
      s < 0,
    );
  }
  const sill = (u, v) => side(mix(-0.999, 0.999, u), 0.189 + v * 0.105, s, 0.012 + 0.015 * sin(v * PI));
  b.surface(24, 7, sill, color, paint, '', s < 0);
  b.tube(
    line(20, (t) => sill(t, 0.012)),
    0.012,
    black,
    metal,
  );
  b.tube(
    line(22, (t) => sill(t, 0.97)),
    0.003,
    shadow,
  );
  b.surface(
    8,
    4,
    (u, v) => side(0.781 - 0.197 * (s > 0 ? 1 - u : u), 0.347 + v * 0.042, s, 0.008),
    white,
    0,
    'unit-road-cayenne-gts',
  );
  // Piano-black mirrors with a narrow turn signal integrated in the casing.
  b.bar([0.666, 1.02, 0.898 * s], [inside ? 0.593 : 0.605, 1.14, 0.978 * s], 0.036, black, paint, 12);
  if (inside) b.ball(0.6, 1.144, 0.997 * s, 0.032, 0.04, 0.079, black, paint);
  else {
    b.ball(0.588, 1.158, 0.993 * s, 0.091, 0.069, 0.111, black, paint);
    b.ball(0.529, 1.154, 0.993 * s, 0.038, 0.051, 0.093, alloy, metal);
    b.tube(
      line(11, (t) => [0.584 + 0.096 * cos(PI * t * 0.55), 1.156, s * (0.985 + 0.12 * sin(PI * t * 0.55))]),
      0.004,
      steel,
      metal,
    );
  }
}

// Wide rear tyres and different brake rotors share the same black five-spoke wheel.
function wheel(b, rear) {
  const depth = rear ? 0.151 : 0.137,
    rim = 0.279,
    rotor = rear ? 0.1825 : 0.205;
  const polar = (r, a, d) => [r * cos(a), r * sin(a), depth + d];
  const disc = (r, d, h, c, m = 0) => b.cylinder(0, 0, depth + d, r, h, c, m, 1, 44, PI / 2);
  const ring = (r, d, t, c, m = 0) =>
    b.shape(new T.TorusGeometry(r, t, 6, 48), 0, 0, depth + d, 1, 1, 1, c, m);
  disc(radius, -depth, 2 * depth - 0.064, black);
  for (const s of sides) {
    ring(radius - 0.032, s * (depth - 0.032) - depth, 0.032, shadow);
    b.surface(
      5,
      44,
      (u, v) => polar(mix(rim, radius - 0.031, u), v * PI * 2, depth * (s - 1) + 0.004 * sin(u * PI)),
      shadow,
      0,
      '',
      s < 0,
    );
  }
  ring(0.326, 0.005, 0.0025, black);
  ring(rim, 0.006, 0.012, black, paint);
  ring(rim - 0.003, 0.016, 0.003, graphite, metal);
  disc(rim, -0.068, 0.012, black);
  disc(rotor, -0.046, 0.016, 0x737476, metal);
  for (const r of [0.67, 0.79, 0.95]) ring(r * rotor, -0.038, 0.001, graphite, metal);
  disc(0.081, -0.023, 0.028, graphite, metal);
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * PI) / 5 + 0.02;
    const spoke = (u, v, d = 0) => {
      const angle = a + (u - 0.5) * (0.99 - 0.558 * sin(PI * 0.774 * v)) + 0.027 * v;
      return polar(0.051 + v * 0.227, angle, 0.028 - 0.021 * v + 0.014 * sin(u * PI) + d);
    };
    b.surface(8, 8, (u, v) => spoke(u, v), 0x151619, paint, '', true);
    b.surface(2, 8, (u, v) => spoke(0.18 + 0.054 * u, v, 0.001), graphite, metal, '', true);
    for (const k of [0, 1]) {
      b.surface(1, 8, (u, v) => spoke(k, v, -0.023 * u), black, metal, '', !k);
      b.tube(
        line(7, (t) => spoke(k, t)),
        0.003,
        graphite,
        metal,
      );
    }
    b.cylinder(...polar(0.051, a + PI / 5, 0.025), 0.01, 0.013, black, metal, 1, 6, PI / 2);
  }
  disc(0.07, 0.016, 0.025, black, paint);
  disc(0.039, 0.031, 0.008, shadow);
  b.face(0, 0, depth + 0.036, 0.05, 0.063, 'unit-road-cayenne-crest', white, 0);
  const g = b.build(new T.Group());
  g.userData.radius = radius;
  b.box(-rotor + 0.017, 0.014, depth - 0.015, 0.071, 0.151, 0.031, ruby, paint, '', null, 0, 0, -0.095);
  b.ball(-rotor + 0.016, 0.013, depth - 0.007, 0.045, 0.099, 0.021, ruby, paint);
  for (const s of sides)
    b.cylinder(-rotor + 0.016, 0.013 + s * 0.061, depth + 0.011, 0.006, 0.004, steel, metal, 1, 10, PI / 2);
  b.bar([-rotor + 0.007, -0.024, depth + 0.015], [-rotor + 0.015, 0.053, depth + 0.015], 0.0026, steel);
  b.build(g).name = 'caliper';
  return g;
}

function seats(b, inside) {
  b.box(-0.282, 0.398, 0, 2.59, 0.116, 1.634, black);
  b.box(-1.756, 0.719, 0, 0.744, 0.71, 1.602, shadow);
  b.box(-1.755, 1.093, 0, 0.97, 0.059, 1.638, black);
  if (!inside) for (const s of sides) b.box(-0.367, 0.888, 0.815 * s, 2.589, 0.338, 0.045, shadow);
  b.box(0.779, 0.699, 0, 0.29, 0.673, 1.643, shadow);
  for (const x of [-1.122, -0.158])
    for (const s of sides) {
      const z = 0.399 * s;
      b.ball(x + 0.199, 0.62, z, 0.336, 0.108, 0.251, shadow);
      b.ball(x, 0.906, z, 0.106, 0.346, 0.228, graphite, 0, 0.168);
      b.ball(x - 0.057, 1.248, z, 0.106, 0.142, 0.152, shadow);
      for (const k of sides) {
        b.ball(x + 0.19, 0.654, z + 0.194 * k, 0.288, 0.092, 0.069, black);
        b.ball(x + 0.049, 0.92, z + 0.185 * k, 0.124, 0.309, 0.081, shadow, 0, 0.185);
        b.bar([x - 0.041, 1.095, z + k * 0.073], [x - 0.065, 1.213, z + k * 0.073], 0.009, alloy, metal);
        if (inside) {
          b.bar([x + 0.155, 0.702, z + k * 0.149], [x + 0.062, 1.112, z + k * 0.149], 0.002, 0x991321);
          b.bar([x + 0.142, 0.719, z + k * 0.154], [x + 0.424, 0.719, z + k * 0.154], 0.002, 0x991321);
        }
      }
      if (inside) {
        b.surface(
          8,
          4,
          (u, v) => {
            const h = 0.023 + v * 0.029,
              w = (0.5 - u) * 0.109;
            return [x - 0.057 + 0.107 * sqrt(1 - (h / 0.142) ** 2 - (w / 0.152) ** 2), 1.248 + h, z + w];
          },
          white,
          0,
          'unit-road-cayenne-embroidery',
        );
        for (let i = 0; i < 5; i++)
          b.ball(x + 0.118 - 0.011 * i, 0.773 + 0.063 * i, z, 0.029, 0.037, 0.151, 0x29292d);
      }
    }
  b.box(-1.091, 0.777, 0, 0.271, 0.338, 0.369, shadow);
  if (!inside) {
    b.box(0.767, 0.933, 0, 0.37, 0.246, 1.632, shadow);
    b.shape(
      new T.TorusGeometry(0.174, 0.02, 6, 32),
      0.389,
      0.981,
      -0.399,
      1,
      1,
      1,
      black,
      0,
      '',
      -0.284,
      -PI / 2,
    );
  }
}
function body(b, brake, map, tag, color, inside) {
  shell(b, color);
  glasshouse(b, color, inside);
  front(b, color, tag);
  rear(b, brake, tag);
  for (const s of sides) flanks(b, s, color, inside);
  seats(b, inside);
}
export const cayenneModel = {
  body,
  wheel,
  decals,
  spoiler,
  staggered: true,
  axle,
  track: spec.track,
  driverSide: -0.399,
  belt: 1.065,
  roof: spec.height,
  mirrorX: 0.588,
  suv: true,
};

export function distantCayenne(scene, b, color) {
  glasshouse(b, color, false, true);
  const xs = [tail, -2.213, -axle, -0.92, 0.04, 0.944, axle, 1.913, 2.254, nose];
  for (const s of sides) {
    b.surface(
      xs.length - 1,
      2,
      (u, v, i) => side(xs[i], mix(0.184, station(xs[i])[1], v), s),
      color,
      paint,
      '',
      s < 0,
    );
    for (const a of [-axle, axle]) {
      b.cylinder(a, radius, 0.879 * s, radius, 0.25, black, 0, 1, 16, PI / 2);
      b.cylinder(a, radius, 1.009 * s, 0.27, 0.016, graphite, metal, 1, 12, PI / 2);
    }
    b.ball(...deck(2.222, 0.714 * s, 0.02), 0.159, 0.035, 0.152, alloy, metal, -0.607);
    b.ball(...deck(2.212, 0.701 * s, 0.047), 0.037, 0.028, 0.066, white, lit);
    band(
      b,
      tail,
      s,
      [
        [0, 0.904, 1.022],
        [0.81, 0.949, 1.035],
      ],
      0.015,
      black,
    );
    band(
      b,
      tail,
      s,
      [
        [0, 0.974, 1],
        [0.779, 0.992, 1.024],
      ],
      0.021,
      ruby,
      lit,
    );
    band(
      b,
      nose,
      s,
      [
        [0, 0.421, 0.692],
        [0.809, 0.401, 0.702],
      ],
      0.021,
      black,
    );
  }
  b.surface(
    xs.length - 1,
    6,
    (u, v, i) => deck(xs[i], (v * 2 - 1) * (station(xs[i])[0] - shoulder)),
    color,
    paint,
    '',
    true,
  );
  for (const x of [nose, tail])
    b.surface(
      14,
      4,
      (u, v) => {
        const y = mix(0.184, station(x)[1], v);
        return end(x, y, (u * 2 - 1) * side(x, y, 1)[2]);
      },
      color,
      paint,
      '',
      x > 0,
    );
  const g = b.build(scene);
  g.userData.disposeGeometry = true;
  return g;
}
