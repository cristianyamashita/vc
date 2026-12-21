// Double cab Hilux. Dimensions in metres, +X points towards the grille.
import * as T from 'three';
import { trim as pad } from './transport-detail.js';

const { PI, abs, sin, cos, max, min, sign } = Math;
const sides = [-1, 1],
  axle = 1.54,
  radius = 0.403,
  track = 1.67,
  tail = -2.613,
  nose = 2.553;
const black = 0x080a0e,
  rubber = 0x17191e,
  trim = 0x292c32,
  gunmetal = 0x454950,
  alloy = 0xb9c1c9,
  ice = 0xe9f7ff,
  red = 0xea1116;
const lit = 1,
  paint = 2,
  metal = 3;
const mix = (a, b, t) => a + (b - a) * t;
const sat = (t) => min(1, max(0, t));
const smooth = (t) => sat(t) ** 2 * (3 - 2 * sat(t));
const line = (n, at) => Array.from({ length: n + 1 }, (_, i) => at(i / n));
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
function section(rows, x) {
  let i = 1;
  while (i < rows.length - 1 && rows[i][0] < x) i++;
  const a = rows[i - 1],
    b = rows[i];
  return blend(a, b, sat((x - a[0]) / (b[0] - a[0])));
}

// Rear window, roof crown and windscreen. The cockpit uses the same rails.
const rails = [
  [-1.036, 1.248, 0.852],
  [-1.005, 1.62, 0.796],
  [-0.937, 1.768, 0.746],
  [-0.811, 1.804, 0.726],
  [-0.09, 1.816, 0.721],
  [0.311, 1.794, 0.73],
  [0.495, 1.735, 0.752],
  [0.874, 1.467, 0.809],
  [1.203, 1.195, 0.862],
];
const sill = (x) => 0.338 + 0.101 * smooth((abs(x) - 1.98) / 0.68);
const shoulder = (x) =>
  1.248 -
  0.053 * sat((x + 1.036) / 2.239) -
  0.029 * sat((x - 1.203) / 0.96) -
  0.055 * smooth((x - 2.115) / 0.438);
function wrap(x, y, z) {
  const f = x > 0,
    q = abs(z);
  const t = sat((abs(x) - 2.04) / (abs(f ? nose : tail) - 2.04));
  const setback = f
    ? 0.069 * q * q +
      0.481 * q ** 10 +
      0.084 * sat((0.52 - y) / 0.19) ** 2 +
      0.027 * smooth((y - 0.934) / 0.184)
    : 0.025 * q * q + 0.232 * q ** 10;
  return x - sign(x) * t * setback;
}
function side(x, y, s, d = 0) {
  const drop = shoulder(x) - y;
  const door = smooth((1.156 - abs(x)) / 0.356);
  const edge = 0.064 * sat(1 - drop / 0.165) ** 2;
  const flare = 0.041 * smooth((0.742 - abs(abs(x) - axle)) / 0.268) * smooth(drop / 0.231);
  const indent = door * (0.032 * smooth((0.72 - y) / 0.176) - 0.013 * smooth((0.524 - y) / 0.063));
  const w =
    0.921 -
    edge +
    flare -
    indent -
    0.042 * sat((0.498 - y) / 0.154) ** 1.6 +
    0.008 * smooth((0.148 - drop) / 0.04) -
    0.017 * smooth((abs(x) - 2.15) / 0.49);
  return [wrap(x, y, w), y, s * (w + d)];
}
const rimEdge = (x, s) => side(x, shoulder(x), s);
const archWidth = 0.488;
function arch(a, u, f = 0) {
  // Rounded trapezoidal arch, with the moulding following the cutout.
  const q = 2 * u - 1;
  const x = a + q * (archWidth + 0.079 * f);
  const rise = (1 - abs(q) ** 3.42) ** 0.431;
  return [x, mix(sill(x), 0.888 + 0.089 * f, rise)];
}
function flank(b, s, color) {
  const xs = [];
  for (const [a, c] of [
    [tail, -axle - archWidth],
    [-axle + archWidth, axle - archWidth],
    [axle + archWidth, nose],
  ])
    xs.push(
      ...line(26, (t) => mix(a, c, t))
        .slice(0, -1)
        .map((x) => [x, sill(x)]),
    );
  xs.push([nose, sill(nose)]);
  for (const a of [-axle, axle]) {
    xs.push(...line(40, (u) => arch(a, u)).slice(0, -1));
    const edge = (u, v, d = 0) => side(...arch(a, u, v), s, d);
    // Inner liner, its back wall and the contrasting two-step fender lip.
    b.surface(
      40,
      1,
      (u, v) => {
        const [x, y, z] = edge(u, 0, 0.023);
        return [x, y, mix(z, 0.626 * s, v)];
      },
      black,
      0,
      '',
      s > 0,
    );
    b.surface(
      40,
      1,
      (u, v) => {
        const [x, y] = arch(a, u);
        return [x, mix(0.304, y, v), 0.626 * s];
      },
      black,
      0,
      '',
      s < 0,
    );
    for (const [lo, hi, start, end, c, m] of [
      [0, 0.16, 0.022, 0.035, black, 0],
      [0.16, 0.69, 0.035, 0.032, 0x1d1e22, 0],
      [0.69, 0.77, 0.032, 0.029, rubber, 0],
      [0.77, 1, 0.029, 0.004, color, paint],
    ])
      b.surface(40, 2, (u, v) => edge(u, mix(lo, hi, v), mix(start, end, v)), c, m, '', s < 0);
    pad(b, a - 0.478, 0.292, s * 0.838, 0.045, 0.236, 0.241, rubber, 0, -0.083);
  }
  xs.sort((a, b) => a[0] - b[0]);
  // Sample the horizontal creases at the same heights above both wheel wells.
  const levels = [
    0, 0.026, 0.058, 0.112, 0.137, 0.166, 0.196, 0.245, 0.332, 0.442, 0.541, 0.62, 0.681, 0.714, 0.75, 0.802,
    0.84, 0.91,
  ];
  b.surface(
    xs.length - 1,
    levels.length - 1,
    (u, v, i, j) => {
      const [x, bottom] = xs[i];
      return side(x, max(bottom, shoulder(x) - levels[levels.length - 1 - j]), s);
    },
    color,
    paint,
    '',
    s < 0,
  );
  for (const [a, c] of [
    [tail, -axle - archWidth],
    [-axle + archWidth, axle - archWidth],
    [axle + archWidth, nose],
  ]) {
    b.surface(
      20,
      1,
      (u, v) => {
        const x = mix(a, c, u);
        const [px, y, z] = side(x, sill(x), s);
        return [px, y, z * v];
      },
      rubber,
      0,
      '',
      s < 0,
    );
  }
}

function hood(x, q) {
  const w = rimEdge(x, 1)[2],
    t = abs(q);
  const ridges = smooth((x - 1.205) / 0.29) * smooth((nose - x) / 0.205);
  const crease = 0.041 * smooth((t - 0.471) / 0.195) - 0.041 * smooth((t - 0.783) / 0.217);
  const y = shoulder(x) + 0.018 * (1 - t * t) + ridges * (crease - 0.008 * (1 - t * t));
  return [wrap(x, y, q * w), y, q * w];
}
function shell(b, color) {
  for (const s of sides) flank(b, s, color);
  b.surface(44, 30, (u, v) => hood(mix(1.203, nose, v), 2 * u - 1), color, paint);
  for (const s of sides) {
    b.tube(
      line(20, (t) => {
        const [x, y, z] = hood(mix(1.227, nose, t), s * (0.925 - 0.214 * t));
        return [x, y + 0.002, z];
      }),
      0.0038,
      rubber,
    );
  }
  for (const end of [nose, tail]) {
    b.surface(
      64,
      22,
      (u, v) => {
        const q = 2 * u - 1;
        const y = mix(sill(end), end === nose ? hood(end, q)[1] : shoulder(end), v);
        const z = q * side(end, y, 1)[2];
        return [wrap(end, y, z), y, z];
      },
      color,
      paint,
      '',
      end === nose,
    );
  }
  b.box(0, 0.367, 0, 4.16, 0.147, 1.382, black);
  for (const x of [-axle, axle]) {
    b.cylinder(x, 0.367, 0, 0.091, 1.584, rubber, 0, 1, 12, PI / 2);
    b.ball(x, 0.358, 0, 0.131, 0.135, 0.173, black);
  }
  b.cylinder(-2.113, 0.337, 0, 0.332, 0.162, black, 0, 1, 28);
  b.bar([-1.961, 0.354, -0.541], [-2.557, 0.299, -0.681], 0.041, gunmetal, metal);
  b.cylinder(-2.561, 0.3, -0.681, 0.038, 0.014, black, 0, 1, 14, 0, PI / 2);
}

// Curved windscreen and roof share their outside edges with the door frames.
function canopy(i, q) {
  const [x, y, w] = rails[i],
    k = 1 - q * q;
  const dx = [-0.028, -0.024, -0.011, 0, 0, 0.019, 0.084, 0.106, 0.108][i];
  const dy = [0, 0.018, 0.032, 0.041, 0.042, 0.04, 0.034, 0.019, 0.018][i];
  return [x + dx * k, y + dy * k, w * q];
}
function cab(b, color, inside) {
  const pane = (i, j, c, key = '') =>
    b.surface(32, j - i, (u, v, k, row) => canopy(i + row, 2 * u - 1), c, paint, key);
  pane(2, 6, color);
  if (!inside) {
    pane(0, 2, ice, 'panorama');
    pane(6, 8, ice, 'tint');
    b.box(0.691, 1.114, 0, 0.638, 0.162, 1.614, rubber);
    b.shape(new T.TorusGeometry(0.172, 0.021, 6, 24), 0.422, 1.201, 0.382, 1, 1, 1, black, 0, '', 0, 1.32);
    for (const s of sides)
      for (const x of [-0.894, -0.247]) {
        const z = s * 0.389;
        pad(b, x, 1.129, z, 0.169, 0.478, 0.471, trim, 0, 0.148);
        pad(b, x - 0.049, 1.463, z, 0.125, 0.206, 0.267, rubber);
      }
    b.box(0, 0.932, 0, 2.09, 0.114, 1.734, black);
    b.box(-0.214, 1.767, 0, 1.253, 0.045, 1.423, rubber);
    b.box(-0.991, 1.139, 0, 0.059, 0.225, 1.679, rubber);
    b.box(0.422, 1.658, 0, 0.039, 0.088, 0.269, black);
  }
  for (const i of [0, 2, 6, 8]) {
    const pts = line(22, (t) => canopy(i, 2 * t - 1));
    b.tube(pts, i === 8 ? 0.022 : 0.016, black);
  }
  for (const s of sides) {
    // The rear quarter curves up into the C-pillar. The front and rear
    // doors have different glass outlines and share a recessed black post.
    const outline = [
      [-1.036, 1.248, -0.937, 1.768],
      [-0.896, 1.245, -0.866, 1.74],
      [-0.802, 1.264, -0.814, 1.715],
      [-0.739, 1.258, -0.744, 1.739],
      [-0.147, 1.239, -0.161, 1.747],
      [0.012, 1.232, -0.022, 1.745],
      [0.317, 1.218, 0.276, 1.731],
      [0.49, 1.215, 0.386, 1.703],
      [0.657, 1.213, 0.498, 1.653],
      [0.82, 1.214, 0.672, 1.539],
      [0.96, 1.239, 0.859, 1.403],
      [1.125, 1.195, 1.126, 1.226],
      [1.203, 1.195, 1.203, 1.195],
    ];
    const point = (x, y) => {
      const t = sat((y - shoulder(x)) / 0.569);
      return [x, y, s * (0.863 - 0.073 * t - 0.051 * t * t)];
    };
    const lo = outline.map(([x, y]) => point(x, y));
    const hi = outline.map(([, , x, y]) => point(x, y));
    const foot = outline.map(([x]) => rimEdge(x, s));
    const roof = outline.map(([, , x]) => section(rails.slice(2), x).map((v, i) => (i === 2 ? s * v : v)));
    const strip = (low, high, a, e, c, key = '') => {
      b.surface(
        e - a,
        5,
        (u, v, i) => {
          const [x, y, z] = blend(low[a + i], high[a + i], v);
          return [x, y, z + s * 0.009 * sin(v * PI)];
        },
        c,
        paint,
        key,
        s < 0,
      );
    };
    strip(foot, lo, 0, 12, color);
    strip(hi, roof, 0, 12, color);
    strip(lo, hi, 0, 2, color);
    strip(lo, hi, 4, 5, black);
    strip(lo, hi, 10, 12, black);
    if (!inside) {
      strip(lo, hi, 2, 4, ice, 'panorama');
      strip(lo, hi, 5, 10, ice, 'tint');
    }
    const frame = rails.map((_, i) => canopy(i, s));
    b.tube(frame.slice(2, 7), 0.021, color, paint, 10);
    b.tube(frame.slice(6), 0.032, color, paint, 10);
    b.tube(frame.slice(0, 3), 0.049, color, paint, 10);
    b.tube([...lo.slice(2, 11), ...hi.slice(2, 11).reverse(), lo[2]], 0.014, black, paint, 8);
    b.bar(lo[4], hi[4], 0.016, black);
    b.bar(lo[5], hi[5], 0.016, black);
    b.bar(point(-0.673, 1.261), point(-0.69, 1.737), 0.012, black);
    b.tube([lo[0], ...frame.slice(1, 3)], 0.036, color, paint);
    b.tube([point(-0.057, 1.234), point(-0.09, 1.75), frame[4]], 0.005, trim);
    b.tube(
      line(10, (t) => {
        const [x, y, w] = section(rails.slice(2), -0.836 + 1.24 * t);
        return [x, y + 0.021, s * 0.514];
      }),
      0.006,
      trim,
    );
    b.bar([0.89, 1.209, s * 0.824], [0.816, 1.274, s * 1.038], 0.039, black);
    const mirror = (u, v) => {
      const t = 2 * PI * u,
        k = 2 * v - 1;
      const r = Math.sqrt(max(0, 1 - k * k));
      return [0.825 + 0.108 * r * cos(t) - 0.034 * k, 1.306 + 0.085 * r * sin(t), s * (1.034 + 0.144 * k)];
    };
    b.surface(24, 12, mirror, black, paint, '', s < 0);
    if (!inside) b.ball(0.749, 1.308, s * 1.038, 0.035, 0.068, 0.117, alloy, metal);
    b.tube(
      line(9, (t) => mirror(0.999, 0.281 + 0.632 * t)),
      0.008,
      ice,
      metal,
    );
  }
  // Close the strip below the curved cowl at the foot of the windscreen.
  b.surface(32, 2, (u, v) => blend(hood(1.203, 2 * u - 1), canopy(8, 2 * u - 1), v), black);
  for (const s of sides) b.bar([1.283, 1.222, s * 0.09], [1.237, 1.222, s * 0.673], 0.009, rubber);
  b.bar([-0.66, 1.839, 0], [-0.749, 1.944, 0], 0.014, rubber);
  pad(b, -0.676, 1.853, 0, 0.149, 0.039, 0.063, black, paint);
}
function doors(b, s) {
  const cut = (points, r = 0.004, c = black) =>
    b.tube(
      points.flatMap(([x, y], i) => {
        if (!i) return [side(x, y, s, 0.002)];
        const [px, py] = points[i - 1];
        const n = Math.ceil(Math.hypot(x - px, y - py) / 0.065);
        return line(n, (t) => side(mix(px, x, t), mix(py, y, t), s, 0.002)).slice(1);
      }),
      r,
      c,
    );
  cut([
    [-0.894, 1.246],
    [-0.918, 1.05],
    [-0.902, 0.674],
    [-0.872, 0.472],
    [-0.817, 0.418],
    [-0.744, 0.399],
    [0.816, 0.399],
    [0.898, 0.43],
    [0.935, 0.482],
    [0.962, 0.721],
    [0.977, 1.057],
    [0.96, 1.2],
  ]);
  cut([
    [-0.057, 1.226],
    [-0.038, 1.017],
    [-0.05, 0.4],
  ]);
  cut(
    [
      [-1.053, 1.245],
      [-1.036, 1.052],
      [-1.01, 0.784],
      [-0.953, 0.43],
      [-0.897, 0.348],
    ],
    0.011,
  );
  cut(
    [
      [1.22, 1.191],
      [1.341, 1.137],
      [1.638, 1.122],
      [2.266, 1.103],
    ],
    0.003,
    trim,
  );
  for (const x of [0.063, -0.752]) {
    const y = shoulder(x) - 0.166;
    b.ball(...side(x, y, s, 0.004), 0.106, 0.039, 0.012, rubber, paint);
    b.tube(
      line(7, (t) => side(x + 0.207 * (t - 0.5), y + 0.004, s, 0.039 - 0.027 * (2 * t - 1) ** 4)),
      0.017,
      black,
      paint,
      8,
    );
    b.bar(side(x - 0.082, y + 0.012, s, 0.032), side(x + 0.067, y + 0.012, s, 0.045), 0.004, gunmetal, metal);
  }
  b.face(...side(0.723, 1.042, s, 0.008), 0.19, 0.043, 'unit-road-pickup', ice, 0, 0, s > 0 ? 0 : PI);
  b.surface(
    18,
    3,
    (u, v) => {
      const x = mix(-0.876, 0.888, u),
        y = mix(0.358, 0.421 + 0.054 * abs(2 * u - 1) ** 6, v);
      return side(x, y, s, 0.011);
    },
    rubber,
    0,
    '',
    s < 0,
  );
  pad(b, 0, 0.315, 0.946 * s, 1.975, 0.069, 0.205, black);
  for (let j = 0; j < 5; j++) b.box(0, 0.351, s * (0.915 + j * 0.026), 1.827, 0.012, 0.014, trim);
  b.bar([-0.927, 0.309, s * 1.046], [0.927, 0.309, s * 1.046], 0.011, gunmetal, metal);
  if (s === 1) {
    // Fuel filler on the left bed side, clear of the rear arch flare.
    const loop = line(28, (t) => {
      const sc = (v) => sign(v) * abs(v) ** 0.46;
      return side(-1.272 + 0.091 * sc(cos(2 * PI * t)), 1.068 + 0.084 * sc(sin(2 * PI * t)), s, 0.002);
    });
    b.tube(loop, 0.004, black);
  }
}

// Strips follow the curved face, including both corners of the bumper.
// Each control point specifies half-width, lower/upper heights and offsets.
function fascia(b, end, s) {
  const at = (z, y, d = 0.01) => [wrap(end, y, z) + sign(end) * d, y, z * s];
  function band(rows, c, m = 0) {
    const pts = [];
    for (let j = 1; j < rows.length; j++) {
      const a = rows[j - 1],
        e = rows[j];
      const n = max(1, Math.ceil((e[0] - a[0]) / 0.026));
      pts.push(...line(n, (t) => blend(a, e, t)).slice(0, -1));
    }
    pts.push(rows.at(-1));
    b.surface(
      pts.length - 1,
      3,
      (u, v, i) => {
        const [z, lo, hi, d, k] = pts[i];
        return at(z, mix(lo, hi, v), mix(d, k, v));
      },
      c,
      m,
      '',
      s === sign(end),
    );
  }
  const patch = (rows, d, c = black, m = 0) =>
    band(
      rows.map(([z, l, h]) => [z, l, h, d, d]),
      c,
      m,
    );
  return { at, band, patch };
}
function decals(map) {
  for (const [key, name] of [
    ['bed', 'TOYOTA'],
    ['pickup', 'HILUX'],
  ]) {
    map('unit-road-' + key, 640, 110, (g, w, h) => {
      g.font = (key === 'pickup' ? 'italic ' : '') + '900 103px Arial';
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      for (let i = 0; i < name.length; i++) g.fillText(name[i], (w * (i + 0.5)) / name.length, h - 18);
    });
  }
  map('unit-road-mesh', 1024, 256, (g, w, h) => {
    g.fillStyle = '#090b0f';
    g.fillRect(0, 0, w, h);
    g.lineJoin = 'round';
    for (let j = -1; j < 7; j++)
      for (let i = -1; i <= 12; i++) {
        const cx = ((i + 0.5 * (j & 1)) * w) / 12,
          cy = j * 44;
        g.beginPath();
        for (const [x, y] of [
          [-41, 0],
          [-21, -22],
          [21, -22],
          [41, 0],
          [21, 22],
          [-21, 22],
        ])
          g.lineTo(cx + x, cy + y);
        g.closePath();
        g.lineWidth = 9;
        g.strokeStyle = '#363941';
        g.stroke();
        g.beginPath();
        g.moveTo(cx - 36, cy + 2);
        g.lineTo(cx - 18, cy + 18);
        g.lineTo(cx + 18, cy + 18);
        g.lineTo(cx + 36, cy + 2);
        g.lineWidth = 3;
        g.strokeStyle = '#757880';
        g.stroke();
      }
  });
}
function plate(b, tag, x, y) {
  pad(b, x, y, 0, 0.046, 0.182, 0.391, black);
  b.face(x + sign(x) * 0.024, y, 0, 0.361, 0.156, tag, ice, lit, 0, (sign(x) * PI) / 2);
}
function front(b, color, tag) {
  for (const s of sides) {
    const { at, band, patch } = fascia(b, nose, s);
    // Upper crossbar and the smoked projector housings.
    patch(
      [
        [0, 0.988, 1.099],
        [0.464, 0.992, 1.096],
        [0.578, 1.02, 1.099],
      ],
      0.012,
      black,
      paint,
    );
    patch(
      [
        [0.429, 0.998, 1.094],
        [0.56, 0.985, 1.096],
        [0.759, 0.997, 1.105],
        [0.842, 1.02, 1.108],
        [0.872, 1.079, 1.098],
      ],
      0.018,
      black,
      paint,
    );
    patch(
      [
        [0.459, 1.006, 1.089],
        [0.616, 0.999, 1.091],
        [0.761, 1.014, 1.094],
        [0.835, 1.052, 1.1],
      ],
      0.021,
      0x222c39,
      paint,
    );
    patch(
      [
        [0.475, 1.063, 1.078],
        [0.706, 1.072, 1.091],
        [0.813, 1.089, 1.102],
      ],
      0.029,
      ice,
      lit,
    );
    patch(
      [
        [0.62, 1.009, 1.017],
        [0.718, 1.012, 1.036],
        [0.749, 1.017, 1.081],
        [0.778, 1.054, 1.091],
      ],
      0.032,
      ice,
      lit,
    );
    for (let j = 0; j < 3; j++) {
      const z = 0.789 + j * 0.016;
      patch(
        [
          [z, 1.036 + 0.008 * j, 1.084],
          [z + 0.011, 1.044 + 0.008 * j, 1.087],
        ],
        0.027,
        alloy,
        metal,
      );
    }
    const lens = at(0.587, 1.035, 0.029);
    b.ball(...lens, 0.018, 0.034, 0.043, black, paint);
    b.ball(lens[0] + 0.012, lens[1], lens[2], 0.014, 0.022, 0.024, 0x9fb4c6, metal);
    b.ball(lens[0] + 0.025, lens[1] + 0.003, lens[2], 0.005, 0.011, 0.012, ice, lit);
    b.surface(
      12,
      4,
      (u, v) => {
        const x = mix(2.221, nose, u),
          y = mix(1.105 - 0.048 * u, 1.111, v);
        return side(x, y, s, 0.004);
      },
      black,
      paint,
      '',
      s < 0,
    );
    // Recessed mesh and separate lower cooling aperture.
    patch(
      [
        [0, 0.774, 0.997],
        [0.455, 0.777, 0.998],
        [0.505, 0.871, 0.991],
      ],
      0.012,
      trim,
    );
    patch(
      [
        [0, 0.749, 0.79],
        [0.468, 0.75, 0.79],
        [0.54, 0.766, 0.78],
      ],
      0.017,
      black,
    );
    patch(
      [
        [0, 0.414, 0.754],
        [0.398, 0.419, 0.753],
        [0.468, 0.466, 0.729],
        [0.634, 0.51, 0.563],
      ],
      0.018,
      black,
    );
    for (let i = 0; i < 3; i++) {
      const y = 0.543 + 0.058 * i;
      patch(
        [
          [0, y, y + 0.012],
          [0.473 - i * 0.026, y, y + 0.012],
        ],
        0.024,
        trim,
      );
    }
    for (const z of [0.114, 0.304, 0.381])
      patch(
        [
          [z, 0.533, 0.712],
          [z + 0.01, 0.533, 0.712],
        ],
        0.023,
        rubber,
      );
    // The crease runs from the grille down to the fog-light pods.
    band(
      [
        [0, 0.705, 0.785, 0.074, 0.017],
        [0.412, 0.704, 0.784, 0.073, 0.021],
        [0.473, 0.682, 0.758, 0.072, 0.03],
        [0.688, 0.511, 0.592, 0.041, 0.021],
        [0.823, 0.486, 0.524, 0.008, 0.009],
      ],
      0x363a42,
      paint,
    );
    band(
      [
        [0, 0.685, 0.705, 0.019, 0.074],
        [0.411, 0.688, 0.704, 0.021, 0.073],
        [0.473, 0.655, 0.682, 0.021, 0.072],
        [0.645, 0.496, 0.546, 0.018, 0.047],
      ],
      rubber,
    );
    band(
      [
        [0.48, 0.758, 0.788, 0.033, 0.009],
        [0.615, 0.647, 0.803, 0.048, 0.022],
        [0.795, 0.537, 0.722, 0.058, 0.015],
        [0.878, 0.534, 0.654, 0.002, 0.002],
      ],
      color,
      paint,
    );
    patch(
      [
        [0.567, 0.788, 0.793],
        [0.684, 0.735, 0.945],
        [0.796, 0.667, 0.943],
        [0.838, 0.634, 0.641],
      ],
      0.026,
      black,
      paint,
    );
    patch(
      [
        [0.622, 0.794, 0.805],
        [0.705, 0.758, 0.909],
        [0.779, 0.706, 0.917],
        [0.805, 0.691, 0.696],
      ],
      0.03,
      rubber,
    );
    for (let j = 0; j < 3; j++) {
      const y = 0.786 + j * 0.045;
      patch(
        [
          [0.678 + 0.019 * j, y, y + 0.007],
          [0.786 - 0.01 * j, y - 0.027, y - 0.015],
        ],
        0.035,
        black,
      );
    }
    b.tube(
      [
        at(0.602, 0.973, 0.011),
        at(0.796, 0.966, 0.014),
        at(0.83, 0.916, 0.009),
        at(0.858, 0.685, 0.006),
        at(0.827, 0.566, 0.006),
      ],
      0.004,
      trim,
    );
    // Lower bumper returns under the engine and around the fog lights.
    b.surface(
      32,
      2,
      (u, v) => {
        const z = 0.874 * u,
          y = 0.318 + 0.113 * u ** 4;
        return [mix(2.042, wrap(nose, y, z) + 0.003, v), y - 0.048 * sin(PI * v), s * z];
      },
      black,
      0,
      '',
      s > 0,
    );
    b.surface(
      1,
      5,
      (u, v) => {
        const y = mix(0.363, 0.496, v);
        return at(0.604, y, mix(-0.012, 0.057 + 0.014 * v, u));
      },
      rubber,
      0,
      '',
      s < 0,
    );
    // The black surround meets the side cladding behind the silver insert.
    band(
      [
        [0.422, 0.347, 0.526, 0.004, 0.012],
        [0.552, 0.344, 0.499, 0.021, 0.071],
        [0.68, 0.361, 0.539, 0.039, 0.074],
        [0.763, 0.388, 0.528, 0.03, 0.041],
        [0.87, 0.426, 0.52, 0.001, 0.006],
      ],
      rubber,
    );
    band(
      [
        [0.425, 0.332, 0.347, -0.054, 0.004],
        [0.552, 0.325, 0.344, -0.022, 0.021],
        [0.68, 0.345, 0.361, -0.004, 0.039],
        [0.763, 0.363, 0.388, -0.011, 0.03],
        [0.87, 0.419, 0.426, -0.032, 0.001],
      ],
      black,
    );
    band(
      [
        [0, 0.318, 0.48, -0.027, 0.041],
        [0.414, 0.321, 0.487, -0.027, 0.055],
        [0.702, 0.346, 0.559, -0.023, 0.04],
        [0.884, 0.421, 0.526, 0.003, 0.012],
      ],
      rubber,
    );
    band(
      [
        [0, 0.366, 0.474, 0.085, 0.096],
        [0.319, 0.369, 0.477, 0.085, 0.095],
        [0.392, 0.371, 0.554, 0.078, 0.094],
        [0.49, 0.373, 0.553, 0.068, 0.078],
        [0.605, 0.364, 0.49, 0.056, 0.071],
      ],
      0xc1c6cf,
      paint,
    );
    band(
      [
        [0, 0.324, 0.366, 0.003, 0.085],
        [0.319, 0.323, 0.369, 0.003, 0.085],
        [0.492, 0.337, 0.373, 0.003, 0.068],
        [0.605, 0.362, 0.364, 0.012, 0.056],
      ],
      gunmetal,
    );
    band(
      [
        [0, 0.474, 0.5, 0.096, 0.021],
        [0.319, 0.477, 0.496, 0.095, 0.021],
        [0.392, 0.554, 0.577, 0.094, 0.02],
        [0.49, 0.553, 0.569, 0.078, 0.026],
        [0.605, 0.49, 0.498, 0.071, 0.024],
      ],
      trim,
    );
    patch(
      [
        [0.481, 0.414, 0.429],
        [0.593, 0.376, 0.489],
        [0.678, 0.374, 0.515],
        [0.706, 0.421, 0.49],
      ],
      0.078,
      black,
    );
    patch(
      [
        [0.599, 0.421, 0.469],
        [0.657, 0.418, 0.478],
        [0.669, 0.428, 0.472],
      ],
      0.092,
      gunmetal,
      paint,
    );
    b.ball(...at(0.636, 0.449, 0.095), 0.012, 0.018, 0.021, ice, lit);
    b.surface(
      14,
      2,
      (u, v) => {
        const x = mix(2.046, nose, u);
        return side(x, mix(sill(x), 0.355 + 0.184 * u, v), s, 0.007);
      },
      rubber,
      0,
      '',
      s < 0,
    );
  }
  b.surface(
    28,
    6,
    (u, v) => {
      const z = (1 - 2 * u) * mix(0.434, 0.494, v),
        y = mix(0.794, 0.98, v);
      return [wrap(nose, y, z) + 0.017, y, z];
    },
    0xffffff,
    0,
    'unit-road-mesh',
  );
  b.face(nose - 0.001, 1.045, 0, 0.437, 0.081, 'unit-road-bed', ice, 0, 0, PI / 2);
  pad(b, nose + 0.058, 0.486, 0, 0.103, 0.17, 0.368, rubber);
  pad(b, 2.194, 0.311, 0, 0.593, 0.124, 1.074, black);
  for (let i = -3; i <= 3; i++)
    b.box(2.457, 0.284, 0.116 * i, 0.195, 0.04, 0.045, rubber, 0, '', null, 0, 0, 0.37);
  plate(b, tag, nose + 0.122, 0.499);
}

function bed(b, color) {
  // Corrugated liner, wheel tubs and rolled-over edges on the box sides.
  const length = -1.168 - tail,
    mid = tail + 0.083 + length / 2;
  b.box(mid, 0.706, 0, length, 0.085, 1.674, black);
  for (let j = -8; j <= 8; j++) b.box(mid, 0.754, j * 0.086, length, 0.017, 0.046, rubber);
  b.box(-1.045, 0.958, 0, 0.07, 0.577, 1.732, trim);
  b.box(tail + 0.083, 0.983, 0, 0.07, 0.501, 1.639, rubber);
  for (const s of sides) {
    pad(b, -1.568, 0.813, 0.712 * s, 0.939, 0.229, 0.283, trim);
    b.box(mid, 0.988, 0.803 * s, length, 0.499, 0.089, rubber);
    pad(b, mid, 1.251, 0.806 * s, length + 0.052, 0.039, 0.12, black);
    b.bar([tail + 0.102, 1.27, s * 0.816], [-1.158, 1.27, s * 0.816], 0.011, gunmetal, metal);
    // Sculpted sail behind the pillar, with a recessed triangular insert.
    const spine = [
      [-1.07, 1.25, 0.824, 0.099],
      [-1.063, 1.65, 0.767, 0.069],
      [-1.127, 1.721, 0.757, 0.065],
      [-1.22, 1.705, 0.761, 0.068],
      [-1.588, 1.36, 0.802, 0.084],
      [-1.601, 1.255, 0.816, 0.092],
    ].map(([x, y, z, w]) => [x, y, z * s, w]);
    const center = [-1.287, 1.413, s * 0.812];
    for (let j = 0; j < spine.length; j++) {
      const a = spine[j],
        e = spine[(j + 1) % spine.length];
      const edge = (u, v) => {
        const [x, y, z, w] = blend(a, e, u);
        return [x, y, z + s * w * (v - 0.5)];
      };
      b.surface(1, 1, edge, black, paint, '', s < 0);
      for (const k of [0, 1]) {
        const point = (u, v) => blend(edge(u, k), center, v);
        b.surface(1, 1, (u, v) => point(u, 0.37 * v), rubber, paint, '', k === 1 ? s > 0 : s < 0);
        b.surface(1, 1, (u, v) => point(u, 0.37 + 0.63 * v), 0x767b83, paint, '', k === 1 ? s > 0 : s < 0);
      }
    }
  }
  b.bar([-1.151, 1.667, -0.776], [-1.151, 1.667, 0.776], 0.039, black, paint, 10);
  b.surface(
    32,
    1,
    (u, v) => {
      const z = (2 * u - 1) * 0.845;
      return [mix(wrap(tail, 1.248, z), tail + 0.132, v), 1.248, z];
    },
    rubber,
  );
  pad(b, tail + 0.052, 1.256, 0, 0.117, 0.035, 1.591, black);
}
function rear(b, brake, tag, color) {
  for (const s of sides) {
    const { at, band, patch } = fascia(b, tail, s);
    // Recess the taillight housing into the corner. Its upper and lower
    // returns connect the outboard light guides to the bedside.
    pad(b, tail - 0.003, 0.884, 0.687 * s, 0.082, 0.617, 0.078, 0x4f0b12, paint);
    pad(b, tail + 0.016, 0.585, 0.721 * s, 0.07, 0.084, 0.14, rubber);
    const lampFrame = [
      [0.658, 0.651, 1.196],
      [0.68, 0.571, 1.216],
      [0.832, 0.56, 1.215],
      [0.896, 0.629, 1.098],
    ];
    for (const upper of [false, true]) {
      b.surface(
        16,
        1,
        (u, v) => {
          const [z, lo, hi] = section(lampFrame, mix(0.658, 0.896, u));
          return at(z, upper ? hi : lo, mix(-0.008, 0.057, v));
        },
        rubber,
        0,
        '',
        upper ? s > 0 : s < 0,
      );
    }
    b.surface(1, 8, (u, v) => at(0.658, mix(0.651, 1.196, v), 0.057 * u), rubber, 0, '', s < 0);
    b.surface(1, 8, (u, v) => at(0.896, mix(0.629, 1.098, v), 0.058 * u), 0x480710, paint, '', s > 0);
    b.surface(4, 4, (u, v) => at(mix(0.626, 0.822, u), mix(0.501, 0.583, v), 0.01), color, paint, '', s < 0);
    b.surface(
      20,
      4,
      (u, v) => {
        const y = mix(0.627, 1.185, u),
          z = mix(0.894, 0.848, smooth((u - 0.78) / 0.22));
        return blend(at(z, y, 0.067), side(tail, y, s, 0.014), v);
      },
      0x520616,
      paint,
      '',
      s > 0,
    );
    patch(lampFrame, 0.057, black, paint);
    patch(
      [
        [0.678, 0.623, 1.173],
        [0.732, 0.596, 1.191],
        [0.82, 0.606, 1.197],
        [0.883, 0.646, 1.114],
      ],
      0.061,
      0x610414,
      paint,
    );
    patch(
      [
        [0.711, 0.805, 0.879],
        [0.84, 0.809, 0.884],
      ],
      0.067,
      alloy,
      metal,
    );
    for (const h of [0.661, 0.955]) {
      const path = [
        [0.85, h + 0.19],
        [0.786, h + 0.19],
        [0.731, h + 0.176],
        [0.708, h + 0.133],
        [0.712, h + 0.025],
        [0.775, h + 0.009],
        [0.856, h],
      ];
      b.tube(
        path.map(([z, y]) => at(z, y, 0.068)),
        0.015,
        red,
        lit,
      );
      brake.tube(
        path.map(([z, y]) => at(z, y, 0.076)),
        0.022,
        red,
        lit,
      );
    }
    b.surface(
      9,
      4,
      (u, v) => {
        const x = mix(tail, -2.313, u);
        return side(x, mix(0.632 + 0.487 * u ** 0.69, 1.195, v), s, 0.014);
      },
      0x600a19,
      paint,
      '',
      s < 0,
    );
    b.surface(
      12,
      2,
      (u, v) => {
        const x = mix(tail, -2.322, u);
        return side(x, mix(0.697 + 0.446 * u ** 0.53, 1.19, v), s, 0.02);
      },
      0x3d030e,
      paint,
      '',
      s < 0,
    );
    b.tube(
      [at(0.85, 1.145, 0.071), ...line(12, (t) => side(mix(tail, -2.329, t), 1.16, s, 0.026))],
      0.013,
      red,
      lit,
    );
    b.tube(
      line(12, (t) => side(mix(tail, -2.405, t), 0.721 + 0.369 * t ** 0.56, s, 0.021)),
      0.009,
      red,
      lit,
    );
    b.tube([at(0.648, 1.238), at(0.648, 0.63), at(0.596, 0.566), at(0, 0.566)], 0.005, black);
    band(
      [
        [0, 0.356, 0.54, 0.089, 0.088],
        [0.338, 0.353, 0.542, 0.091, 0.093],
        [0.723, 0.376, 0.539, 0.099, 0.108],
        [0.88, 0.413, 0.534, 0.034, 0.052],
      ],
      trim,
    );
    patch(
      [
        [0.331, 0.397, 0.51],
        [0.744, 0.402, 0.502],
        [0.812, 0.451, 0.484],
      ],
      0.117,
      gunmetal,
      metal,
    );
    pad(b, tail + 0.006, 0.434, 0.703 * s, 0.188, 0.173, 0.344, rubber);
    pad(b, tail - 0.013, 0.531, 0.515 * s, 0.212, 0.053, 0.639, black);
    pad(b, tail + 0.146, 0.462, 0.844 * s, 0.321, 0.174, 0.141, rubber);
    b.surface(
      16,
      3,
      (u, v) => {
        const x = mix(tail, -2.039, u);
        return side(x, mix(sill(x), 0.365 + 0.189 * (1 - u) ** 1.34, v), s, 0.006);
      },
      rubber,
      0,
      '',
      s < 0,
    );
    pad(b, tail - 0.098, 0.447, 0.701 * s, 0.046, 0.031, 0.144, red, paint);
  }
  pad(b, tail, 0.433, 0, 0.175, 0.179, 1.492, rubber);
  b.face(tail - 0.009, 0.914, 0, 0.917, 0.143, 'unit-road-bed', 0x090b10, 0, 0, -PI / 2);
  b.face(tail - 0.005, 0.694, -0.45, 0.244, 0.049, 'unit-road-pickup', ice, 0, 0, -PI / 2);
  pad(b, tail - 0.018, 1.135, 0, 0.046, 0.078, 0.361, black, paint);
  pad(b, tail - 0.042, 1.151, 0, 0.021, 0.029, 0.258, gunmetal, metal);
  b.ball(tail - 0.051, 1.104, 0, 0.016, 0.016, 0.016, black);
  pad(b, -0.985, 1.766, 0, 0.052, 0.037, 0.389, 0x960c20, paint);
  brake.box(-1.014, 1.767, 0, 0.018, 0.025, 0.362, red, lit);
  plate(b, tag, tail - 0.103, 0.463);
}

// Profile of the tyre and turned lip, then six machined, split-face spokes.
// The assembled wheel is shared by all four corners.
function wheel(b) {
  const polar = (r, a, z) => [r * cos(a), r * sin(a), z];
  const profile = (rows, c, m = 0) => {
    b.surface(48, rows.length - 1, (u, v, i, j) => polar(rows[j][0], 2 * PI * u, rows[j][1]), c, m);
  };
  profile(
    [
      [0.213, -0.118],
      [0.304, -0.137],
      [0.36, -0.121],
      [0.391, -0.095],
      [0.399, -0.067],
      [0.399, 0.067],
      [0.391, 0.095],
      [0.36, 0.124],
      [0.304, 0.137],
      [0.237, 0.13],
      [0.218, 0.125],
    ],
    0x18191c,
  );
  profile(
    [
      [0.318, 0.136],
      [0.313, 0.139],
      [0.309, 0.138],
    ],
    rubber,
  );
  profile(
    [
      [0.275, 0.135],
      [0.273, 0.138],
      [0.271, 0.136],
    ],
    0x212227,
  );
  const grooves = [
    [-0.118, 0.365],
    [-0.087, 0.399],
    [-0.044, radius],
    [-0.038, 0.396],
    [0.038, 0.396],
    [0.044, radius],
    [0.087, 0.399],
    [0.118, 0.365],
  ];
  for (let i = 0; i < 56; i++) {
    b.surface(
      2,
      grooves.length - 1,
      (u, v, k, j) => {
        const [z, r] = grooves[j];
        return polar(r, (2 * PI * (i + 0.84 * u + (0.34 * abs(z)) / 0.118)) / 56, z);
      },
      0x202125,
    );
  }
  const disc = (z, r, h, c, m = 0) => b.cylinder(0, 0, z, r, h, c, m, 1, 32, PI / 2);
  profile(
    [
      [0.226, 0.126],
      [0.22, 0.141],
      [0.211, 0.145],
      [0.196, 0.132],
      [0.193, -0.116],
    ],
    0x15181e,
  );
  profile(
    [
      [0.22, 0.142],
      [0.217, 0.145],
      [0.214, 0.146],
    ],
    gunmetal,
  );
  disc(-0.012, 0.212, 0.048, black);
  disc(0.051, 0.165, 0.013, 0x35373d);
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3;
    for (const s of sides) {
      const spoke = (u, v, d) => {
        const angle = a + s * (0.042 + v * 0.187 + (u - 0.5) * (0.366 - 0.176 * v));
        return polar(0.049 + 0.16 * v, angle, 0.144 - 0.041 * sin(PI * v) + d);
      };
      b.surface(4, 5, (u, v) => spoke(u, v, 0.012 * sin(PI * u)), 0x171a21, 0, '', s > 0);
      b.surface(
        2,
        5,
        (u, v) => spoke(0.601 + 0.297 * u, v, 0.014),
        s > 0 ? 0x686c77 : 0x292c31,
        0,
        '',
        s > 0,
      );
    }
    b.cylinder(...polar(0.051, a + 0.5, 0.151), 0.01, 0.016, alloy, metal, 1, 6, PI / 2);
    for (let j = 0; j < 4; j++)
      b.cylinder(...polar(0.208, a + (j * PI) / 12, 0.142), 0.004, 0.006, gunmetal, 0, 1, 6, PI / 2);
  }
  disc(0.128, 0.076, 0.044, trim, paint);
  disc(0.15, 0.035, 0.013, black);
  b.face(0, 0, 0.158, 0.053, 0.036, 'unit-road-tri');
  const group = b.build(new T.Group());
  group.userData.radius = radius;
  return group;
}

function body(b, brake, map, tag, color, inside) {
  shell(b, color);
  cab(b, color, inside);
  for (const s of sides) doors(b, s);
  front(b, color, tag);
  bed(b, color);
  rear(b, brake, tag, color);
}
export const hilux = {
  body,
  wheel,
  decals,
  rails,
  axle,
  track,
  radius,
  belt: 1.183,
  roof: 1.858,
  suv: true,
  upholstery: 0x292d32,
  finish: 'paint',
  customWing: false,
};

// One material in traffic. Reuse the arch cutouts and the cabin sections
// to keep tyres and windows in place when the detailed body streams in.
export function distantHilux(scene, b, color) {
  const glass = 0x1e2732;
  b.box(-0.045, 0.756, 0, 5.222, 0.784, 1.633, color);
  b.box(-0.02, 1.169, 0, 2.56, 0.063, 1.693, color);
  b.box(-1.826, 1.192, 0, 1.555, 0.109, 1.713, black);
  b.box(2.572, 0.815, 0, 0.04, 0.548, 1.037, black);
  b.box(2.594, 0.757, 0, 0.009, 0.071, 1.132, color);
  b.box(2.594, 0.899, 0, 0.009, 0.161, 0.948, trim);
  b.box(2.589, 0.467, 0, 0.103, 0.159, 1.123, alloy);
  b.surface(6, 2, (u, v) => hood(mix(1.203, nose, v), 2 * u - 1), color);
  b.box(-2.627, 0.462, 0, 0.121, 0.163, 1.788, rubber);
  for (const s of sides) {
    const xs = [[tail, 0.445]];
    for (const a of [-axle, axle]) {
      xs.push(...line(10, (u) => arch(a, u)));
      b.cylinder(a, radius, s * track * 0.5, radius, 0.268, black, 0, 1, 12, PI / 2);
      b.cylinder(a, radius, s * 0.972, 0.224, 0.018, gunmetal, 0, 1, 12, PI / 2);
      b.surface(10, 1, (u, v) => side(...arch(a, u, v), s, 0.029), trim, 0, '', s < 0);
    }
    xs.push([nose, 0.424]);
    b.surface(
      xs.length - 1,
      2,
      (u, v, i) => {
        const [x, y] = xs[i];
        return side(x, mix(y, shoulder(x), v), s);
      },
      color,
      0,
      '',
      s < 0,
    );
    b.box(0, 0.333, s * 0.928, 1.952, 0.067, 0.182, black);
    b.box(2.567, 1.043, s * 0.639, 0.056, 0.078, 0.387, ice);
    b.box(-2.621, 0.912, s * 0.758, 0.073, 0.511, 0.215, red);
    b.bar([-1.155, 1.688, 0.753 * s], [-1.525, 1.263, 0.812 * s], 0.047, black, 0, 5);
    b.bar([-0.041, 1.221, 0.862 * s], [-0.083, 1.763, 0.741 * s], 0.046, black, 0, 5);
    b.bar([0.511, 1.74, s * 0.759], [1.204, 1.187, s * 0.863], 0.039, color, 0, 5);
  }
  for (let j = 1; j < rails.length; j++) {
    b.surface(4, 1, (u, v, i, k) => canopy(j - 1 + k, 2 * u - 1), j <= 2 || j > 6 ? glass : color);
    for (const s of sides)
      b.surface(
        1,
        1,
        (u, v, i) => {
          const [x, y, z] = canopy(j - 1 + i, s);
          return [x, mix(1.197, y, v), mix(s * 0.871, z, v)];
        },
        j <= 2 ? color : glass,
        0,
        '',
        s < 0,
      );
  }
  const g = b.build(scene);
  g.userData.disposeGeometry = true;
  return g;
}
