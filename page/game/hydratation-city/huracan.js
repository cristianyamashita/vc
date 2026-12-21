// Huracán EVO coupé. The reference points for the axles stay at the
// simulation's wheelbase. +X points forwards, +Z to the driver's right.
import * as T from 'three';
const { PI, cos, sin, abs, max, min, sqrt } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const sat = (t) => min(1, max(0, t));
const sample = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const sides = [-1, 1],
  axle = 1.415,
  tail = -2.303,
  nose = 2.343;
const black = 0x07090c,
  carbon = 0x16181c,
  grey = 0x393e45,
  alloy = 0xbbc3ca,
  white = 0xf5faff;
const lit = 1,
  paint = 2,
  metal = 3,
  orange = 0xff7208;

// x, shoulder width, shoulder height, centreline. The swage rises sharply
// over the rear wheels. The front arches peak above the luggage cover.
const sections = [
  [tail, 0.918, 0.839, 0.849],
  [-2.235, 0.969, 0.853, 0.863],
  [-2.04, 0.993, 0.873, 0.862],
  [-1.746, 1.007, 0.902, 0.873],
  [-axle, 1.01, 0.918, 0.888],
  [-1.179, 1, 0.9, 0.875],
  [-0.934, 0.982, 0.858, 0.853],
  [-0.69, 0.95, 0.817, 0.826],
  [-0.25, 0.925, 0.796, 0.792],
  [0.414, 0.921, 0.77, 0.771],
  [0.847, 0.943, 0.758, 0.746],
  [1.067, 0.963, 0.767, 0.74],
  [1.26, 0.978, 0.782, 0.724],
  [axle, 0.987, 0.786, 0.696],
  [1.59, 0.984, 0.779, 0.662],
  [1.78, 0.978, 0.725, 0.615],
  [1.966, 0.958, 0.637, 0.569],
  [2.14, 0.933, 0.561, 0.516],
  [2.27, 0.902, 0.498, 0.47],
  [nose, 0.872, 0.451, 0.428],
];
function section(x) {
  let i = 1;
  while (i < sections.length - 1 && x > sections[i][0]) i++;
  const a = sections[i - 1],
    b = sections[i],
    u = (x - a[0]) / (b[0] - a[0]);
  return [mix(a[1], b[1], u), mix(a[2], b[2], u), mix(a[3], b[3], u)];
}
// Bend both ends around the fenders. All lens, intake and bumper meshes
// use this same projection so the reveals stay shallow at the corners.
function wrap(x, y, z) {
  const q = abs(z);
  if (x > 1.85)
    return x - sat((x - 1.85) / 0.493) * (0.104 * q + 0.239 * q ** 5 + 0.065 * sat((0.375 - y) / 0.225));
  return (
    x +
    sat((-x - 1.85) / 0.453) *
      (0.063 * q * q + 0.125 * q ** 6 + 0.09 * sat((0.65 - y) / 0.29) - 0.035 * sat((y - 0.76) / 0.084))
  );
}
function edge(x, y, s, d = 0) {
  const [w, h] = section(x);
  const roll = 0.047 * sat(1 - (h - y) / 0.068) ** 2;
  const inset = sat((1.25 - abs(x)) / 0.39);
  const tuck = 0.05 * sat((0.42 - y) / 0.26) + inset * 0.047 * sat((0.69 - y) / 0.29);
  const z = w - tuck - roll;
  return [wrap(x, y, z), y, (z + d) * s];
}
function deck(x, z, d = 0) {
  const [w, h, c] = section(x);
  const u = sat(abs(z) / (w - 0.047));
  const hood = sat((x - 1) / 0.23) * sat((nose - x) / 0.23);
  const y = mix(c, h, u * u * (3 - 2 * u)) - 0.012 * sin(PI * u) - hood * 0.037 * sat(1 - abs(u - 0.534) / 0.25);
  return [wrap(x, y, z), y + d, z];
}
function shell(b, color) {
  const xs = sections.map((r) => r[0]);
  for (const a of [-axle, axle]) xs.push(...sample(28, (t) => a - 0.389 * cos(PI * t)));
  const rows = [];
  for (const x of [...new Set(xs)].sort((a, b) => a - b)) {
    const dx = x - Math.sign(x) * axle,
      r = x < 0 ? 0.36 : 0.346;
    const y = abs(dx) > 0.389001 ? 0.145 : r + sqrt(max(0, 0.389 ** 2 - dx ** 2));
    const end = abs(abs(dx) - 0.389) < 0.00001;
    if (end && dx < 0) rows.push([x, 0.145]);
    rows.push([x, y]);
    if (end && dx > 0) rows.push([x, 0.145]);
  }
  for (const s of sides) {
    b.surface(
      rows.length - 1,
      10,
      (u, v, i) => {
        const [x, y] = rows[i];
        return edge(x, mix(y, section(x)[1], 1 - (1 - v) ** 1.65), s);
      },
      color,
      paint,
      '',
      s < 0,
    );
    for (const a of [-axle, axle]) {
      const arch = (u, v = 0) => {
        const r = 0.389 + 0.022 * v;
        const x = a - r * cos(PI * u),
          y = (a < 0 ? 0.36 : 0.346) + r * sin(PI * u);
        return edge(x, min(y, section(x)[1] - 0.005), s, 0.009 * (1 - v));
      };
      b.surface(32, 2, arch, color, paint, '', s < 0);
      b.surface(
        32,
        1,
        (u, v) => {
          const [x, y, z] = arch(u);
          const q = mix(z, 0.621 * s, v);
          return [x, min(y, deck(x, q)[1] - 0.012), q];
        },
        carbon,
        0,
        '',
        s > 0,
      );
      b.surface(
        32,
        1,
        (u, v) => {
          const [x, y] = arch(u);
          return [x, mix(0.15, min(y, deck(x, 0.621)[1] - 0.018), v), 0.621 * s];
        },
        black,
        0,
        '',
        s < 0,
      );
      for (const k of sides) {
        const x = a + k * 0.389;
        b.surface(
          1,
          1,
          (u, v) => {
            const y = mix(0.143, a < 0 ? 0.36 : 0.346, u);
            return [x, y, mix(0.61 * s, edge(x, y, s)[2], v)];
          },
          black,
          0,
          '',
          s === k,
        );
      }
    }
    for (const [start, end] of [
      [tail, -1.804],
      [-1.026, 1.026],
      [1.804, nose],
    ]) {
      b.surface(
        14,
        1,
        (u, v) => {
          const x = mix(start, end, u),
            [p, y, z] = edge(x, 0.145, s);
          return [p, y, z * v];
        },
        carbon,
        0,
        '',
        s < 0,
      );
    }
  }
  b.box(0, 0.163, 0, 4.38, 0.038, 1.244, black);
  // Leave the cockpit open, including the lower edge of the windscreen.
  for (const front of [false, true]) {
    b.surface(
      40,
      24,
      (u, v) => {
        const q = 2 * u - 1;
        const x = front ? mix(1.078 + 0.123 * (1 - q * q), nose, v) : mix(tail, -0.616, v);
        return deck(x, q * (section(x)[0] - 0.047));
      },
      color,
      paint,
    );
  }
  for (const x of [tail, nose]) {
    b.surface(
      42,
      16,
      (u, v) => {
        const q = 2 * u - 1,
          [w] = section(x),
          top = deck(x, q * (w - 0.047))[1];
        const y = mix(0.145, top, v),
          z = q * edge(x, y, 1)[2];
        return [wrap(x, y, z), y, z];
      },
      color,
      paint,
      '',
      x > 0,
    );
  }
}

function decals(canvasMap) {
  // Small enamel shield for the hood and horn pad.
  canvasMap('unit-evo-decal-shield', 256, 296, (g) => {
    const shield = new Path2D('M12 34 Q128 -8 244 34 Q245 208 128 283 Q11 208 12 34Z');
    g.fillStyle = '#0d0c0c';
    g.fill(shield);
    const gold = g.createLinearGradient(0, 10, 168, 260);
    gold.addColorStop(0, '#d98a19');
    gold.addColorStop(0.5, '#ffdd74');
    gold.addColorStop(1, '#c3811c');
    g.strokeStyle = gold;
    g.lineWidth = 11;
    g.stroke(shield);
    g.fillStyle = gold;
    g.textAlign = 'center';
    g.font = 'bold 24px Arial';
    g.fillText('LAMBORGHINI', 128, 65, 202);
    g.fill(
      new Path2D(
        'M57 138 Q105 87 160 129 C186 113 201 139 198 161 L174 190 183 223 170 223 155 190 165 165 140 177 117 173 106 211 93 217 91 205 100 180 77 189 54 179 52 163 41 143 25 137 34 125 50 132Z',
      ),
    );
    g.lineWidth = 7;
    g.lineCap = 'round';
    g.stroke(
      new Path2D('M58 152 Q36 157 36 177 M62 155 Q79 166 71 180 M185 132 C174 104 129 122 147 90 Q155 78 173 93'),
    );
  });
  canvasMap('unit-evo-decal-script', 512, 102, (g) => {
    g.fillStyle = '#ededed';
    g.textAlign = 'center';
    g.font = 'italic bold 83px "Brush Script MT", cursive';
    g.fillText('Lamborghini', 256, 73, 485);
  });
  return canvasMap('unit-evo-grille', 768, 192, (g) => {
    g.fillStyle = '#040509';
    g.fillRect(0, 0, 768, 192);
    g.strokeStyle = '#40454a';
    g.lineWidth = 3;
    for (let i = 0; i < 26; i++)
      for (let j = -1; j < 7; j++) {
        g.beginPath();
        for (let k = 0; k <= 6; k++)
          g.lineTo(31 * i + 19 * cos((k * PI) / 3), 34 * j + 17 * (i % 2) + 18 * sin((k * PI) / 3));
        g.stroke();
      }
  });
}

// Sample a faceted inlet along its top and bottom contours. Follow the
// bumper curvature between corners instead of drawing a flat decal.
function band(b, x, s, rows, d, color, mode = 0, key = '') {
  const knots = [];
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1],
      c = rows[i],
      n = Math.ceil((c[0] - a[0]) / 0.04);
    for (let j = 0; j < n; j++) knots.push(a.map((v, k) => mix(v, c[k], j / n)));
  }
  knots.push(rows.at(-1));
  b.surface(
    knots.length - 1,
    4,
    (u, v, i) => {
      const [z, lo, hi] = knots[i],
        y = mix(lo, hi, v);
      return [wrap(x, y, z) + Math.sign(x) * d, y, s * z];
    },
    color,
    mode,
    key,
    s === Math.sign(x),
  );
}

function front(b, color, mesh) {
  for (const s of sides) {
    const patch = (rows, d, c = black, m = 0, key = '') => band(b, nose, s, rows, d, c, m, key);
    // The air flows around a body-coloured Y with a separate dark splitter.
    patch(
      [
        [0, 0.142, 0.274],
        [0.23, 0.143, 0.276],
        [0.395, 0.142, 0.33],
        [0.544, 0.157, 0.398],
        [0.814, 0.162, 0.403],
        [0.853, 0.224, 0.368],
      ],
      0.009,
    );
    patch(
      [
        [0, 0.161, 0.259],
        [0.211, 0.161, 0.26],
        [0.344, 0.173, 0.289],
        [0.422, 0.214, 0.298],
      ],
      0.014,
      0x797d82,
      0,
      mesh,
    );
    patch(
      [
        [0.374, 0.203, 0.212],
        [0.572, 0.183, 0.369],
        [0.75, 0.191, 0.371],
        [0.812, 0.227, 0.347],
      ],
      0.016,
      0x999ca7,
      0,
      mesh,
    );
    patch(
      [
        [0.26, 0.142, 0.165],
        [0.419, 0.153, 0.197],
        [0.555, 0.202, 0.25],
        [0.789, 0.217, 0.249],
        [0.835, 0.226, 0.251],
      ],
      0.027,
      carbon,
      paint,
    );
    patch(
      [
        [0.274, 0.289, 0.315],
        [0.382, 0.253, 0.341],
        [0.543, 0.175, 0.207],
        [0.585, 0.175, 0.187],
      ],
      0.028,
      color,
      paint,
    );
    patch(
      [
        [0.369, 0.259, 0.281],
        [0.457, 0.295, 0.341],
        [0.576, 0.398, 0.41],
      ],
      0.028,
      carbon,
      paint,
    );
    patch(
      [
        [0.496, 0.21, 0.217],
        [0.572, 0.185, 0.207],
        [0.738, 0.328, 0.367],
        [0.808, 0.389, 0.402],
      ],
      0.029,
      carbon,
      paint,
    );
    patch(
      [
        [0.674, 0.155, 0.168],
        [0.746, 0.159, 0.19],
        [0.832, 0.234, 0.341],
        [0.853, 0.28, 0.34],
      ],
      0.024,
      carbon,
      paint,
    );
    patch(
      [
        [0.537, 0.166, 0.173],
        [0.657, 0.173, 0.179],
        [0.696, 0.178, 0.19],
      ],
      0.033,
      grey,
    );
    b.surface(
      20,
      1,
      (u, v) => {
        const z = 0.866 * u;
        return [wrap(nose, 0.146, z) + 0.057 - 0.24 * v, 0.152 - 0.017 * v, s * z];
      },
      carbon,
      paint,
      '',
      s > 0,
    );
    b.tube(
      [
        ...sample(18, (u) => [wrap(nose, 0.142, 0.849 * u) + 0.051, 0.139, s * 0.849 * u]),
        edge(nose, 0.146, s, 0.019),
        edge(2.14, 0.146, s, 0.016),
        edge(1.807, 0.146, s, 0.008),
      ],
      0.016,
      black,
      paint,
    );
    // Split Y daytime light guides following the rake of the lens.
    const lens = (u, v, h = 0.009) => {
      const z = mix(0.405 + 0.084 * v, 0.863 - 0.032 * v, u);
      const x = mix(2.242 - 0.159 * u, 2.323 - 0.093 * u, v) - 0.246 * u * (1 - v);
      return deck(x, s * z, h);
    };
    b.surface(15, 6, (u, v) => lens(u, v), black, paint, '', s < 0);
    b.surface(12, 4, (u, v) => lens(0.046 + 0.905 * u, 0.08 + 0.811 * v, 0.013), 0x18212b, paint, '', s < 0);
    const led = (a, c, r = 0.011) => {
      b.tube(
        sample(7, (t) => lens(mix(a[0], c[0], t), mix(a[1], c[1], t), 0.026)),
        r,
        white,
        lit,
        7,
      );
    };
    led([0.065, 0.61], [0.644, 0.73]);
    led([0.644, 0.73], [0.896, 0.173]);
    led([0.644, 0.73], [0.936, 0.821]);
    led([0.32, 0.66], [0.49, 0.194], 0.01);
    const p = lens(0.667, 0.326, 0.019);
    b.ball(...p, 0.057, 0.021, 0.048, 0x3a4759, metal, -0.34);
    b.ball(p[0] + 0.014, p[1] + 0.014, p[2], 0.035, 0.012, 0.031, 0x8eb3c7, lit, -0.38);
    b.tube(
      sample(5, (t) => lens(0.969, 0.237 + t * 0.528, 0.022)),
      0.008,
      0xff6904,
      lit,
    );
    // Bonnet seams taper to the nose. The wings run high over the tyres.
    b.tube(
      sample(20, (u) => deck(1.158 + 1.136 * u, s * (0.625 - 0.271 * u), 0.003)),
      0.0036,
      carbon,
    );
    b.tube(
      sample(12, (u) => deck(2.294 + 0.024 * (1 - u), 0.354 * s * u, 0.002)),
      0.003,
      carbon,
    );
    b.tube(
      sample(6, (u) => edge(1.878 + 0.157 * u, 0.469 - 0.045 * u, s, 0.006)),
      0.009,
      0xe66d11,
      lit,
    );
  }
  b.surface(8, 6, (u, v) => deck(2.26 - 0.111 * v, (0.5 - u) * 0.093, 0.008), white, 0, 'unit-evo-decal-shield');
}

function rear(b, brake, color, mesh, tag, tuned) {
  for (const s of sides) {
    const patch = (rows, d, c = black, m = 0, key = '') => band(b, tail, s, rows, d, c, m, key);
    // Full-width upper light panel, three branches per side.
    patch(
      [
        [0, 0.66, 0.771],
        [0.347, 0.656, 0.784],
        [0.749, 0.665, 0.798],
        [0.875, 0.729, 0.801],
        [0.907, 0.792, 0.797],
      ],
      0.009,
      carbon,
      paint,
    );
    patch(
      [
        [0.279, 0.723, 0.74],
        [0.374, 0.682, 0.769],
        [0.74, 0.686, 0.781],
        [0.874, 0.759, 0.786],
      ],
      0.018,
      0x380409,
      paint,
    );
    const point = (z, y, d) => [wrap(tail, y, z) - d, y, s * z];
    for (const lamps of [b, brake]) {
      const stopping = lamps === brake,
        c = stopping ? 0x810002 : 0xe80906,
        d = stopping ? 0.047 : 0.033;
      const light = (a, h, z, y, r) =>
        lamps.tube(
          sample(5, (t) => point(mix(a, z, t), mix(h, y, t), d)),
          r,
          c,
          lit,
        );
      light(0.337, 0.715, 0.768, 0.73, stopping ? 0.014 : 0.009);
      for (const z of [0.425, 0.585]) {
        light(z, 0.719, z + 0.094, 0.761, stopping ? 0.014 : 0.01);
        light(z, 0.719, z + 0.073, 0.694, stopping ? 0.012 : 0.008);
      }
      light(0.754, 0.729, 0.843, 0.772, stopping ? 0.014 : 0.01);
    }
    // Recessed honeycomb outlets and exhaust tips, above the diffuser.
    patch(
      [
        [0, 0.463, 0.635],
        [0.312, 0.427, 0.632],
        [0.672, 0.439, 0.641],
        [0.881, 0.54, 0.701],
        [0.902, 0.608, 0.697],
      ],
      0.012,
    );
    patch(
      [
        [0, 0.488, 0.611],
        [0.286, 0.463, 0.608],
        [0.663, 0.47, 0.619],
        [0.851, 0.546, 0.665],
        [0.879, 0.598, 0.671],
      ],
      0.019,
      0xcdd1d8,
      0,
      mesh,
    );
    const q = 0.426,
      x = wrap(tail, 0.546, q);
    const tip = (offset, r, length, c, m = 0) =>
      b.cylinder(x - offset, 0.546, s * q, r, length, c, m, 1, 36, 0, PI / 2);
    tip(0.014, 0.111, 0.081, black);
    tip(0.029, 0.089, 0.073, grey, metal);
    tip(0.056, 0.081, 0.031, alloy, metal);
    tip(0.068, 0.071, 0.009, black);
    tip(0.072, 0.063, 0.005, 0x252527, metal);
    tip(0.076, 0.055, 0.006, black);
    patch(
      [
        [0, 0.119, 0.449],
        [0.225, 0.133, 0.445],
        [0.379, 0.131, 0.386],
        [0.568, 0.126, 0.382],
        [0.735, 0.15, 0.414],
        [0.882, 0.196, 0.361],
      ],
      0.017,
      black,
    );
    patch(
      [
        [0.208, 0.163, 0.179],
        [0.302, 0.223, 0.358],
        [0.551, 0.217, 0.356],
        [0.829, 0.236, 0.32],
      ],
      0.021,
      carbon,
      paint,
    );
    patch(
      [
        [0.623, 0.428, 0.438],
        [0.747, 0.438, 0.47],
        [0.851, 0.47, 0.497],
      ],
      0.023,
      0xa5090b,
      paint,
    );
    for (const z of [0.162, 0.295, 0.528, 0.736]) {
      const x = wrap(tail, 0.21, z);
      b.box(x + 0.074, 0.212, s * z, 0.209, 0.175, 0.021, carbon, 0, '', null, 0, 0, 0.27);
      b.box(x - 0.024, 0.186, s * z, 0.017, 0.167, 0.022, carbon, paint, '', null, 0, 0, 0.27);
    }
    b.tube(
      sample(16, (t) => point(0.852 * t, 0.14 + 0.057 * t ** 4, 0.033)),
      0.022,
      carbon,
    );
    b.surface(
      16,
      1,
      (u, v) => {
        const [x, y, z] = point(0.852 * u, 0.14 + 0.057 * u ** 4, 0.038);
        return [x + v * 0.145, y + 0.018, z];
      },
      carbon,
      0,
      '',
      s < 0,
    );
    b.tube(
      sample(8, (u) => edge(-2.241 + 0.289 * u, 0.37 - 0.051 * u, s, 0.005)),
      0.012,
      0x971719,
      paint,
    );
    // The original lip bridges the rear slot and flows into the fenders.
    patch(
      [
        [0, 0.785, 0.854],
        [0.423, 0.797, 0.857],
        [0.681, 0.826, 0.857],
        [0.756, 0.84, 0.851],
      ],
      0.011,
    );
    b.surface(
      16,
      8,
      (u, v) => {
        const a = 2 * PI * v;
        return [
          -2.258 + 0.137 * u * u + 0.086 * cos(a),
          0.872 - 0.019 * u + 0.024 * sin(a) - 0.016 * cos(a),
          0.818 * s * u,
        ];
      },
      color,
      paint,
      '',
      s > 0,
    );
    if (tuned) {
      b.box(-2.057, 0.998, s * 0.523, 0.072, 0.272, 0.043, black, paint, '', null, 0, 0, 0.312);
      b.box(-2.099, 1.132, s * 0.924, 0.276, 0.132, 0.021, carbon, paint, '', null, 0, 0, -0.161);
    }
  }
  if (tuned)
    b.surface(
      26,
      10,
      (u, v) => {
        const a = 2 * PI * v;
        return [
          -2.125 + 0.093 * (2 * u - 1) ** 2 + 0.127 * cos(a),
          1.131 + 0.019 * sin(a) - 0.027 * cos(a),
          1.848 * (u - 0.5),
        ];
      },
      carbon,
      paint,
      '',
      true,
    );
  b.face(tail - 0.029, 0.72, 0, 0.472, 0.086, 'unit-evo-decal-script', 0xffffff, 0, 0, -PI / 2);
  b.box(tail - 0.046, 0.858, 0, 0.019, 0.019, 0.472, 0x990609, paint);
  brake.box(tail - 0.057, 0.858, 0, 0.011, 0.016, 0.455, 0x850006, lit);
  b.box(tail + 0.048, 0.331, 0, 0.052, 0.234, 0.515, black);
  b.face(tail + 0.019, 0.332, 0, 0.461, 0.193, tag, white, lit, 0, -PI / 2);
  b.box(tail + 0.028, 0.177, 0, 0.043, 0.046, 0.184, 0x840007);
}

function flank(b, s, color, inside) {
  const line = (points, d = 0.005) => points.map(([x, y]) => edge(x, y, s, d));
  // Lower, hexagonal side intake. The painted blade curls out from the
  // door along the sill and back in at the trailing edge of the opening.
  const scoop = [
    [-1.012, 0.292, 0.445],
    [-0.921, 0.23, 0.591],
    [-0.773, 0.214, 0.563],
    [-0.408, 0.212, 0.373],
    [-0.194, 0.239, 0.269],
  ];
  function strip(points, d, c, m = 0) {
    b.surface(
      points.length - 1,
      5,
      (u, v, i) => {
        const [x, y, h] = points[i];
        return edge(x, mix(y, h, v), s, d);
      },
      c,
      m,
      '',
      s < 0,
    );
  }
  strip(scoop, 0.011, black);
  strip(
    [
      [-0.98, 0.301, 0.432],
      [-0.912, 0.265, 0.543],
      [-0.803, 0.254, 0.506],
      [-0.478, 0.249, 0.365],
      [-0.309, 0.255, 0.274],
    ],
    0.017,
    carbon,
    paint,
  );
  strip(
    [
      [-0.989, 0.262, 0.445],
      [-0.887, 0.265, 0.518],
      [-0.813, 0.284, 0.446],
      [-0.471, 0.279, 0.318],
    ],
    0.024,
    black,
  );
  for (const x of [-0.933, -0.882, -0.831])
    b.bar(
      ...line(
        [
          [x, 0.305],
          [x, 0.465 - (x + 0.933) * 0.62],
        ],
        0.028,
      ),
      0.006,
      grey,
    );
  strip(
    [
      [-1.01, 0.156, 0.242],
      [-0.89, 0.146, 0.223],
      [-0.69, 0.144, 0.212],
      [-0.173, 0.153, 0.253],
      [0.421, 0.16, 0.306],
      [0.971, 0.167, 0.252],
    ],
    0.03,
    color,
    paint,
  );
  strip(
    [
      [-1, 0.114, 0.177],
      [-0.812, 0.118, 0.168],
      [-0.194, 0.12, 0.16],
      [0.64, 0.126, 0.178],
      [1.009, 0.145, 0.18],
    ],
    0.042,
    carbon,
    paint,
  );
  b.surface(
    16,
    1,
    (u, v) => {
      const x = -1.018 + u * 2.03;
      return [x, 0.152, s * mix(0.77, abs(edge(x, 0.16, s, 0.04)[2]), v)];
    },
    black,
    0,
    '',
    s > 0,
  );
  b.tube(
    line(
      [
        [-0.885, 0.574],
        [-0.664, 0.502],
        [-0.407, 0.376],
        [-0.194, 0.269],
        [0.421, 0.307],
        [0.965, 0.247],
      ],
      0.026,
    ),
    0.011,
    color,
    paint,
  );
  b.tube(
    line(
      [
        [-0.649, 0.826],
        [-0.649, 0.796],
        [-0.659, 0.752],
        [-0.658, 0.701],
        [-0.69, 0.553],
        [-0.205, 0.273],
        [0.27, 0.297],
        [0.688, 0.311],
        [0.837, 0.493],
        [0.942, 0.714],
        [0.964, 0.753],
        [0.986, 0.765],
      ],
      0.008,
    ),
    0.0037,
    carbon,
  );
  b.tube(
    line(
      [
        [-0.534, 0.703],
        [-0.352, 0.695],
      ],
      0.007,
    ),
    0.012,
    black,
    paint,
  );
  b.tube(
    line(
      [
        [-0.516, 0.704],
        [-0.357, 0.698],
      ],
      0.017,
    ),
    0.008,
    color,
    paint,
  );
  if (s === 1)
    b.tube(
      sample(24, (u) => edge(-1.057 + 0.072 * cos(2 * PI * u), 0.749 + 0.072 * sin(2 * PI * u), s, 0.005)),
      0.0034,
      carbon,
    );
  b.bar([0.687, 0.764, 0.831 * s], [0.578, 0.888, 0.975 * s], 0.027, carbon, paint);
  if (!inside) {
    b.ball(0.553, 0.917, 0.987 * s, 0.082, 0.055, 0.129, black, paint);
    b.ball(0.56, 0.935, 0.984 * s, 0.079, 0.042, 0.128, color, paint);
    b.ball(0.494, 0.912, 0.992 * s, 0.023, 0.04, 0.1, alloy, metal);
  }
}

// The engine sits under the sloping glass aft of the two seats. The
// painted buttresses run continuously from the roof to the engine lid.
const rail = [
  [-2.128, 0.867, 0.753],
  [-1.853, 0.943, 0.708],
  [-1.349, 1.052, 0.652],
  [-1.038, 1.117, 0.632],
  [-0.695, 1.184, 0.621],
  [-0.37, 1.203, 0.627],
  [-0.067, 1.19, 0.637],
  [0.137, 1.143, 0.66],
  [0.427, 1.039, 0.71],
  [0.804, 0.892, 0.78],
  [1.089, 0.749, 0.834],
];
function canopy(i, u) {
  const [x, y, w] = rail[i];
  const arch = 1 - u * u;
  return [x + (i > 6 ? 0.115 * arch : 0), y + arch * (i === 10 ? -0.014 : i < 2 ? 0.008 : 0.028), w * u];
}
function cabin(b, color, inside) {
  const top = (from, to, c, key = '') =>
    b.surface(16, to - from, (u, v, i, j) => canopy(j + from, 2 * u - 1), c, paint, key);
  top(4, 7, color);
  if (!inside) top(7, 10, white, 'tint');
  else {
    b.surface(
      12,
      3,
      (u, v, i, j) => {
        const [x, y, z] = canopy(4 + j, 2 * u - 1);
        return [x, y - 0.025, z];
      },
      carbon,
      0,
      '',
      true,
    );
    b.surface(
      16,
      1,
      (u, v) => {
        const [x, y, z] = canopy(10, 2 * u - 1);
        return [mix(0.739, x, v), mix(0.757, y, v), z];
      },
      black,
    );
  }
  for (const i of [7, 10])
    b.tube(
      sample(18, (t) => canopy(i, 2 * t - 1)),
      0.015,
      black,
    );
  for (const s of sides) {
    const roof = rail.map((_, i) => canopy(i, s));
    const base = rail.map(([x], i) => deck(x, s * min(0.853, section(x)[0] - 0.062), 0.003));
    const panel = (lo, hi, start, end, c, m = paint, key = '') =>
      b.surface(end - start, 1, (u, v, i, j) => (j ? hi : lo)[i + start], c, m, key, s < 0);
    const rim = rail.map(([x, y, z], i) => [
      x,
      y - [0, 0.006, 0.016, 0.018, 0.033, 0.025, 0.024, 0.019, 0.017, 0.008, 0.002][i],
      s * (z + 0.019),
    ]);
    const belt = base.map(([x, y, z], i) => [
      x,
      y + [0, 0.008, 0.011, 0.087, 0.029, 0.009, 0.012, 0.01, 0.013, 0.011, 0.007][i],
      z,
    ]);
    panel(base, belt, 0, 10, color);
    panel(rim, roof, 0, 10, color);
    panel(roof, rim, 3, 10, black, 0);
    panel(belt, rim, 0, 3, color);
    // A small upper intake sits in the blade behind the side window.
    const blade = [belt[3], belt[4], rim[4], rim[3]];
    panel(belt, rim, 3, 4, black, paint);
    for (let k = 0; k < 3; k++) {
      const v = 0.22 + 0.2 * k;
      const lerp = (a, c, t) => a.map((x, i) => mix(x, c[i], t));
      b.bar(lerp(blade[0], blade[3], v), lerp(blade[1], blade[2], v + 0.05), 0.01, grey, metal);
    }
    if (!inside) panel(belt, rim, 4, 10, white, 0, 'tint');
    else {
      const inner = belt.map(([x, y]) => [x, y - 0.025, s * 0.778]);
      panel(belt, inner, 3, 10, carbon, 0);
      panel(
        inner,
        inner.map(([x]) => [x, 0.355, s * 0.778]),
        3,
        10,
        black,
        0,
      );
      panel(rim, belt, 3, 4, carbon, 0);
    }
    b.surface(
      6,
      1,
      (u, v, i) => {
        const j = i + 4,
          x = rail[j][0];
        return deck(x, s * mix(abs(base[j][2]), section(x)[0] - 0.047, v));
      },
      color,
      paint,
      '',
      s > 0,
    );
    b.tube(roof, 0.024, color, paint, 9);
    b.tube(roof.slice(7), 0.029, color, paint, 10);
    b.tube(rim.slice(4), 0.014, black);
    b.tube(
      rim.slice(7).map(([x, y, z]) => [x, y - 0.012, z - s * 0.028]),
      0.024,
      carbon,
    );
    b.tube(belt.slice(3), 0.016, black);
    b.bar(belt[3], rim[3], 0.029, color, paint);
    b.bar(belt[4], rim[4], 0.043, carbon);
    b.bar([0.773, 0.773, 0.847 * s], roof[9], 0.012, black);
    const wiper = sample(8, (t) => canopy(10, s * (0.054 + 0.814 * t)));
    b.tube(
      wiper.map(([x, y, z]) => [x - 0.051, y + 0.03, z]),
      0.01,
      black,
    );
    b.bar(wiper.at(-1), [1.14, 0.775, 0.36 * s], 0.008, carbon);
  }
  b.box(-0.678, 0.614, 0, 0.069, 0.477, 1.621, carbon);
  b.box(-0.678, 1.138, 0, 0.069, 0.128, 1.293, black);
  for (const s of sides) b.bar([-0.678, 0.83, s * 0.759], [-0.678, 1.118, s * 0.623], 0.059, carbon);
  b.bar([-0.66, 0.848, -0.81], [-0.66, 0.848, 0.81], 0.022, carbon);
  b.face(-0.667, 0.952, 0, 1.348, 0.25, 'tint', white, 0, 0, PI / 2);
}
function engine(b) {
  b.box(-1.399, 0.879, 0, 1.306, 0.043, 1.312, black);
  b.box(-1.201, 0.937, 0, 0.878, 0.062, 0.613, grey, paint);
  b.box(-1.189, 0.982, 0, 0.769, 0.069, 0.327, black, paint);
  for (const s of sides) {
    b.box(-1.238, 1.019, 0.129 * s, 0.711, 0.012, 0.019, alloy, metal);
    for (let i = 0; i < 5; i++) {
      const x = -1.532 + 0.146 * i;
      b.bar([x, 0.941, 0.399 * s], [x + 0.016, 0.997, 0.183 * s], 0.043, alloy, metal, 9);
    }
    b.tube(
      [
        [-1.719, 0.942, 0.376 * s],
        [-1.64, 0.975, 0.312 * s],
        [-1.548, 0.975, 0.312 * s],
      ],
      0.042,
      carbon,
    );
    b.bar([-1.973, 0.886, 0.58 * s], [-0.759, 1.1, 0.572 * s], 0.042, black, paint);
    b.bar([-1.852, 0.953, 0.482 * s], [-0.754, 1.096, -0.385 * s], 0.019, alloy, metal);
    b.surface(
      4,
      4,
      (u, v, i, j) => {
        const [x, y, z] = canopy(j, s * (0.67 + 0.33 * u));
        return [x, y + 0.005, z];
      },
      carbon,
      paint,
      '',
      s < 0,
    );
    for (let i = 0; i < 9; i++) {
      const x = -1.943 + i * 0.128;
      const y = 0.934 + (x + 1.943) * 0.204;
      b.box(x, y, s * (0.592 - 0.062 * (x + 1.943)), 0.081, 0.027, 0.164, black, 0, '', null, 0, 0, 0.16);
    }
  }
  b.surface(12, 4, (u, v, i, j) => canopy(j, (2 * u - 1) * 0.685), white, 0, 'tint');
  b.tube(
    sample(12, (t) => canopy(0, 2 * t - 1)),
    0.023,
    black,
  );
  b.tube(
    sample(12, (t) => canopy(4, 2 * t - 1)),
    0.027,
    black,
  );
}

function seats(b, inside) {
  const seat = 0x26282c;
  b.box(0.048, 0.259, 0, 1.54, 0.047, 1.57, black);
  for (const s of sides) {
    const z = 0.382 * s;
    b.ball(-0.273, 0.71, z, 0.118, 0.396, 0.236, black, 0, 0.196);
    b.ball(-0.22, 0.694, z, 0.097, 0.322, 0.203, seat, 0, 0.192);
    b.ball(-0.315, 1.001, z, 0.091, 0.128, 0.128, carbon, 0, 0.161);
    b.ball(-0.033, 0.421, z, 0.291, 0.083, 0.241, seat);
    for (const k of sides) {
      b.ball(-0.162, 0.722, z + 0.189 * k, 0.1, 0.301, 0.062, carbon, 0, 0.207);
      b.ball(0.023, 0.468, z + 0.184 * k, 0.256, 0.063, 0.058, black);
      b.tube(
        [
          [-0.047, 0.484, z + 0.166 * k],
          [-0.066, 0.713, z + 0.166 * k],
          [-0.107, 0.91, z + 0.159 * k],
          [-0.195, 0.969, z + 0.087 * k],
        ],
        0.009,
        orange,
      );
      b.tube(
        [
          [-0.024, 0.508, z + 0.134 * k],
          [0.2, 0.504, z + 0.142 * k],
        ],
        0.007,
        orange,
      );
    }
    if (!inside) continue;
    b.box(0.109, 0.515, 0.802 * s, 1.588, 0.482, 0.053, carbon);
    b.box(0.11, 0.747, 0.767 * s, 1.53, 0.044, 0.087, black);
    b.box(0.003, 0.641, 0.757 * s, 1.384, 0.111, 0.044, black);
    b.tube(
      [
        [-0.469, 0.61, 0.729 * s],
        [0.175, 0.605, 0.729 * s],
        [0.469, 0.72, 0.729 * s],
        [0.76, 0.715, 0.729 * s],
      ],
      0.009,
      orange,
    );
    b.tube(
      [
        [-0.4, 0.48, 0.705 * s],
        [0.254, 0.469, 0.705 * s],
        [0.452, 0.603, 0.722 * s],
      ],
      0.031,
      grey,
    );
    b.bar([0.124, 0.65, 0.724 * s], [0.261, 0.654, 0.724 * s], 0.013, alloy, metal);
    b.cylinder(0.524, 0.471, 0.774 * s, 0.099, 0.047, black, 0, 1, 10, PI / 2);
  }
  if (!inside) {
    b.box(0.751, 0.64, 0, 0.654, 0.241, 1.617, carbon);
    b.box(0.614, 0.766, 0.382, 0.307, 0.096, 0.549, black);
    b.shape(
      new T.TorusGeometry(0.166, 0.018, 6, 32),
      0.368,
      0.71,
      0.382,
      1,
      1,
      1,
      black,
      0,
      '',
      0,
      PI / 2,
      -0.24,
    );
  }
}

export function evoBody(b, brake, canvasMap, tag, color, inside, tuned) {
  const mesh = decals(canvasMap);
  shell(b, color);
  front(b, color, mesh);
  rear(b, brake, color, mesh, tag, tuned);
  for (const s of sides) flank(b, s, color, inside);
  cabin(b, color, inside);
  engine(b);
  seats(b, inside);
}

// Staggered tyres with five split spokes, drilled rotors and a caliper
// on its own pivot so that it steers but doesn't spin with the rim.
export function evoWheel(b, back) {
  const r = back ? 0.36 : 0.346,
    d = back ? 0.151 : 0.124;
  const disc = (z, r, w, c, m = 0, n = 36) => b.cylinder(0, 0, z, r, w, c, m, 1, n, PI / 2);
  const ring = (z, r, w, c, m = 0) => b.shape(new T.TorusGeometry(r, w, 6, 44), 0, 0, z, 1, 1, 1, c, m);
  const polar = (a, r, z, t = 0) => [r * cos(a) - t * sin(a), r * sin(a) + t * cos(a), z];
  disc(0, r, 2 * d - 0.066, black, 0, 48);
  for (const s of sides) {
    ring(s * (d - 0.033), r - 0.033, 0.033, carbon);
    ring(s * d, r - 0.048, 0.003, grey);
    b.surface(1, 44, (u, v) => polar(2 * PI * v, mix(0.245, r - 0.033, u), d * s), carbon, 0, '', s < 0);
  }
  // Open the centre of the outboard tyre so the recessed rotor can show.
  disc(d - 0.029, 0.25, 0.01, black);
  disc(d - 0.02, 0.193, 0.009, 0x50525a);
  disc(d - 0.01, 0.083, 0.017, carbon);
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 12;
    b.cylinder(...polar(a, 0.162, d - 0.015), 0.005, 0.004, black, 0, 1, 6, PI / 2);
  }
  ring(d, 0.242, 0.012, 0x26272c, paint);
  ring(d + 0.01, 0.248, 0.003, grey, metal);
  for (let k = 0; k < 5; k++) {
    const a = (2 * k * PI) / 5 + PI / 2;
    for (const s of sides) {
      // Radial length, lateral offset, half-width and rim depth.
      const blade = [
        [0.039, 0.021, 0.022, 0.012],
        [0.101, 0.016, 0.021, 0.023],
        [0.137, 0.036, 0.016, 0.027],
        [0.206, 0.092, 0.016, 0.019],
        [0.221, 0.096, 0.02, 0.011],
      ];
      b.surface(
        8,
        4,
        (u, v, i, j) => {
          const [r, t, w, h] = blade[j];
          return polar(a, r, d + h + 0.011 * sin(2 * PI * u), t * s + w * cos(2 * PI * u));
        },
        0x121418,
        paint,
      );
      b.tube(
        blade.map(([r, t, w, h]) => polar(a, r, d + h + 0.01, (t - w * 0.23) * s)),
        0.0025,
        0x66696e,
        metal,
      );
      b.bar(polar(a, 0.184, d + 0.011, s * 0.079), polar(a, 0.235, d + 0.007, s * 0.044), 0.009, grey, metal);
    }
    b.cylinder(...polar(a + PI / 5, 0.043, d + 0.026), 0.007, 0.007, alloy, metal, 1, 6, PI / 2);
  }
  disc(d + 0.012, 0.065, 0.023, carbon, paint);
  disc(d + 0.026, 0.031, 0.012, 0x947640, metal, 6);
  disc(d + 0.034, 0.024, 0.006, black);
  const wheel = b.build(new T.Group());
  b.ball(-0.163, 0, d, 0.04, 0.098, 0.012, orange, paint);
  b.box(-0.156, 0, d + 0.002, 0.059, 0.154, 0.015, orange, paint);
  b.box(-0.166, 0, d + 0.014, 0.009, 0.068, 0.003, black);
  b.build(wheel).name = 'caliper';
  wheel.userData.radius = r;
  return wheel;
}

// At traffic distances only the silhouette, glass, lights and diffuser
// survive. This is one opaque draw with no wheel or cockpit updates.
export function distantEvo(scene, b, color, tuned) {
  const xs = [tail, -2, -0.695, 0.137, 1.089, axle, 1.78, nose];
  const h = [0.851, 0.903, 1.196, 1.156, 0.762, 0.712, 0.637, 0.453];
  const w = [0.877, 0.859, 0.636, 0.663, 0.833, 0.89, 0.883, 0.819];
  for (const s of sides) {
    const flank = (i, j) => {
      const x = xs[i],
        [width, y] = section(x);
      return [x, [0.142, y, h[i]][j], s * [width - 0.062, width, w[i]][j]];
    };
    b.surface(7, 1, (u, v, i, j) => flank(i, j), color, 0, '', s < 0);
    b.surface(7, 1, (u, v, i, j) => flank(i, j + 1), carbon, 0, '', s < 0);
    for (const x of [-axle, axle]) b.cylinder(x, 0.35, 0.899 * s, 0.35, 0.22, black, 0, 1, 12, PI / 2);
    b.box(tail - 0.024, 0.707, s * 0.575, 0.026, 0.057, 0.531, 0xf81200);
    b.box(nose - 0.042, 0.481, s * 0.645, 0.091, 0.05, 0.369, white);
    if (tuned) b.box(-2.07, 0.99, s * 0.57, 0.094, 0.236, 0.043, carbon);
  }
  for (let k = 0; k < 7; k++)
    b.surface(
      1,
      1,
      (u, v, i, j) => {
        const n = k + i;
        return [xs[n], h[n], (2 * j - 1) * w[n]];
      },
      k === 1 || k === 3 ? carbon : color,
      0,
      '',
      true,
    );
  b.box(tail + 0.015, 0.459, 0, 0.051, 0.59, 1.828, black);
  b.box(tail + 0.029, 0.792, 0, 0.081, 0.109, 1.815, color);
  b.box(nose - 0.02, 0.308, 0, 0.05, 0.283, 1.755, color);
  b.box(nose + 0.011, 0.216, 0, 0.016, 0.142, 1.43, black);
  if (tuned) b.box(-2.07, 1.133, 0, 0.234, 0.04, 1.848, carbon);
  const car = b.build(scene);
  car.userData.disposeGeometry = true;
  return car;
}
