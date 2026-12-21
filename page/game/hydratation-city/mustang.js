// Mustang GT fastback. +X faces forward and +Z is the right side.
// Keep the simulation's axle positions and let the shoulders flare over them.
import * as T from 'three';

const { PI, sin, cos, abs, sqrt, max, min } = Math;
const sides = [-1, 1],
  axle = 1.415,
  arch = 0.391,
  radius = 0.352;
const rear = -2.401,
  nose = 2.36,
  sill = 0.178;
const black = 0x090b0e,
  trim = 0x191c22,
  steel = 0xc7cdd4,
  rubber = 0x12141a,
  graphite = 0x393d46,
  red = 0xca0303,
  ice = 0xe1f4ff;
const paint = 2,
  metal = 3,
  lit = 1;
const mix = (a, b, t) => a + (b - a) * t;
const range = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
const clamp = (t) => max(0, min(1, t));
const body = [
  // x, half width, shoulder, deck
  [rear, 0.928, 1.01, 1.018],
  [-2.285, 0.962, 1.029, 1.032],
  [-1.992, 0.973, 1.039, 1.025],
  [-1.615, 0.982, 1.05, 1.013],
  [-1.415, 0.985, 1.048, 1],
  [-1.168, 0.977, 1.021, 0.979],
  [-0.973, 0.962, 0.983, 0.96],
  [-0.72, 0.946, 0.953, 0.948],
  [-0.2, 0.934, 0.935, 0.931],
  [0.47, 0.932, 0.921, 0.929],
  [0.88, 0.943, 0.916, 0.938],
  [1.24, 0.966, 0.915, 0.931],
  [1.415, 0.968, 0.91, 0.92],
  [1.7, 0.961, 0.893, 0.889],
  [1.972, 0.948, 0.856, 0.851],
  [2.214, 0.932, 0.807, 0.803],
  [nose, 0.912, 0.762, 0.772],
];
function section(x) {
  let i = 1;
  while (i < body.length - 1 && x > body[i][0]) i++;
  const a = body[i - 1],
    b = body[i],
    t = (x - a[0]) / (b[0] - a[0]);
  return [mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t)];
}
// Wrap the fascias around the corners. The crease between the rear lamps
// runs across the centre of the trunk, including the recess behind the GT.
function wrap(x, y, z) {
  const q = abs(z);
  if (x > 1.86)
    return x - clamp((x - 1.86) / 0.5) * (0.066 * q * q + 0.22 * q ** 6 + 0.035 * clamp((0.34 - y) / 0.16));
  const fold = 0.082 * clamp(1 - abs(y - 0.782) / 0.195);
  return x + clamp((-x - 1.9) / 0.501) * (0.066 * q * q + 0.16 * q ** 6 + fold + 0.049 * clamp((0.5 - y) / 0.31));
}
function flank(x, y, s, d = 0) {
  const [w, h] = section(x),
    line = h - 0.084,
    depth = clamp((line - y) / 0.49);
  const door = clamp(1.2 - abs(x)),
    top = clamp((y - line) / 0.084);
  const z = w - 0.043 * top ** 2 - 0.056 * clamp((0.45 - y) / 0.27) ** 1.5 - door * 0.04 * sin(depth * PI);
  return [wrap(x, y, z), y, s * (z + d)];
}
function deck(x, z, d = 0) {
  const [w, h, c] = section(x);
  const t = clamp(abs(z) / (w - 0.043));
  const hood = clamp((x - 0.84) / 0.18) * clamp((nose - x) / 0.32);
  const ridge = clamp(1 - abs(abs(z) - (0.412 - 0.061 * (x - 1))) / 0.146);
  const y =
    mix(c, h, t * t) -
    0.013 * sin(PI * t) +
    hood * (0.024 * ridge - 0.026 * clamp((t - 0.52) * 5) * clamp((1 - t) * 5));
  return [wrap(x, y, z), y + d, z];
}
function shell(b, color) {
  const xs = body.map(([x]) => x);
  for (const a of [-axle, axle]) xs.push(...range(28, (t) => a - arch * cos(PI * t)));
  const samples = [...new Set(xs)].sort((a, b) => a - b);
  const strip = [];
  for (const x of samples) {
    const dx = abs(x) - axle;
    const y = abs(dx) <= arch + 1e-6 ? radius + sqrt(max(0, arch * arch - dx * dx)) : sill;
    const edge = abs(abs(dx) - arch) < 1e-6;
    if (edge && dx * x < 0) strip.push([x, sill]);
    strip.push([x, y]);
    if (edge && dx * x > 0) strip.push([x, sill]);
  }
  for (const s of sides) {
    b.surface(
      strip.length - 1,
      12,
      (u, v, i) => {
        const [x, low] = strip[i],
          h = section(x)[1];
        return flank(x, mix(low, h, 1 - (1 - v) ** 1.64), s);
      },
      color,
      paint,
      '',
      s < 0,
    );
    for (const a of [-axle, axle]) {
      function archPoint(t, dr = 0, d = 0) {
        const r = arch + dr;
        return flank(a - r * cos(PI * t), radius + r * sin(PI * t), s, d);
      }
      // Form an actual return on the sheet metal and a dark, open wheel well.
      b.surface(32, 3, (u, v) => archPoint(u, v * 0.041, 0.012 * (1 - v)), color, paint, '', s < 0);
      b.surface(
        32,
        1,
        (u, v) => {
          const [x, y, z] = archPoint(u, 0, 0.012);
          return [x, y, mix(z, s * 0.608, v)];
        },
        black,
        0,
        '',
        s > 0,
      );
      b.surface(
        32,
        1,
        (u, v) => {
          const [x, y] = archPoint(u);
          return [x, mix(sill, y, v), s * 0.608];
        },
        black,
        0,
        '',
        s < 0,
      );
      for (const dx of sides) {
        const x = a + arch * dx;
        b.surface(
          1,
          1,
          (u, v) => [x, mix(sill, radius, u), mix(0.605 * s, flank(x, mix(sill, radius, u), s)[2], v)],
          black,
          0,
          '',
          s === dx,
        );
      }
    }
    for (const [a, c] of [
      [rear, -axle - arch],
      [-axle + arch, axle - arch],
      [axle + arch, nose],
    ]) {
      b.surface(
        16,
        1,
        (u, v) => {
          const x = mix(a, c, u),
            [px, y, z] = flank(x, sill, s);
          return [px, y, mix(0, z, v)];
        },
        black,
        0,
        '',
        s < 0,
      );
    }
  }
  b.box(0, 0.194, 0, 4.48, 0.036, 1.216, black);
  // Close the deck only outside the passenger compartment.
  for (const x1 of [rear, nose]) {
    b.surface(
      32,
      22,
      (u, v) => {
        const q = 2 * u - 1;
        const x =
          x1 === rear ? mix(rear, -1.752 - 0.084 * (1 - q * q), v) : mix(0.869 + 0.089 * (1 - q * q), nose, v);
        return deck(x, (2 * u - 1) * (section(x)[0] - 0.043));
      },
      color,
      paint,
    );
  }
  for (const x of [rear, nose]) {
    b.surface(
      48,
      18,
      (u, v) => {
        const z = 2 * u - 1,
          [w] = section(x);
        const top = deck(x, z * (w - 0.043))[1];
        const y = mix(sill, top, v),
          edge = flank(x, y, 1)[2];
        return [wrap(x, y, z * edge), y, z * edge];
      },
      color,
      paint,
      '',
      x > 0,
    );
  }
}

function graphics(canvasMap) {
  // Painted pony silhouette with separate highlight strokes for the mane and hooves.
  canvasMap('unit-gt-decal-pony', 512, 220, (g) => {
    const horse = new Path2D(
      'M9 93 L34 66 54 52 58 27 71 40 86 23 85 44 Q119 34 160 57 L201 62 172 70 Q218 87 270 65 Q307 49 352 68 C409 76 417 30 487 59 Q450 58 437 78 L506 76 Q474 111 412 94 L366 96 379 119 417 134 430 159 417 160 403 147 350 141 325 122 300 132 336 153 373 165 395 191 374 192 353 177 295 161 252 133 Q213 142 169 132 L120 170 48 186 30 199 15 191 36 173 98 157 125 130 87 136 48 155 19 152 40 138 75 115 116 103 121 80 85 79 60 99 34 99 20 110 8 106 Z',
    );
    const chrome = g.createLinearGradient(0, 27, 0, 201);
    for (const [t, c] of [
      [0, '#888e98'],
      [0.3, '#ffffff'],
      [0.58, '#a1adbc'],
      [1, '#ffffff'],
    ])
      chrome.addColorStop(t, c);
    g.fillStyle = chrome;
    g.fill(horse);
    g.strokeStyle = '#f4fbff';
    g.lineWidth = 3;
    g.stroke(horse);
    g.strokeStyle = '#68717a';
    g.stroke(new Path2D('M50 64 L64 59 M82 58 Q106 43 147 70 M179 96 Q212 112 269 86 M301 78 Q340 68 341 104'));
  });
  canvasMap('unit-gt-decal-gt', 384, 144, (g) => {
    g.font = 'italic 900 166px Arial';
    g.textAlign = 'center';
    g.lineWidth = 16;
    g.strokeStyle = '#14171e';
    g.strokeText('GT', 184, 132, 349);
    g.fillStyle = '#e3edf2';
    g.fillText('GT', 184, 132, 349);
  });
  canvasMap('unit-gt-decal-five', 320, 120, (g) => {
    g.font = 'italic 900 132px Arial';
    g.lineWidth = 8;
    g.strokeStyle = '#d4d7db';
    g.strokeText('5 0', 18, 107, 284);
    g.fillStyle = '#12151b';
    g.fillText('5 0', 18, 107, 284);
    g.fillStyle = '#b41d17';
    g.fillRect(94, 82, 25, 25);
  });
  return canvasMap('unit-gt-honeycomb', 1024, 240, (g) => {
    g.fillStyle = '#040508';
    g.fillRect(0, 0, 1024, 240);
    for (let i = 0; i < 27; i++)
      for (let j = -1; j < 7; j++) {
        const x = i * 39,
          y = j * 45 + (i % 2) * 22.5;
        g.beginPath();
        for (let k = 0; k < 7; k++) g.lineTo(x + 24 * cos((k * PI) / 3), y + 21 * sin((k * PI) / 3));
        g.lineWidth = 4;
        g.strokeStyle = '#303541';
        g.stroke();
      }
  });
}

// Rows across a fascia are [lateral distance, bottom, top]. Subdivide
// the gaps so even wide grilles follow the convex bumper and trunk fold.
function fascia(b, end, s, rows, d, color, finish = 0, key = '') {
  const across = [];
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1],
      c = rows[i],
      n = Math.ceil((c[0] - a[0]) / 0.042);
    for (let k = 0; k < n; k++) across.push(a.map((v, j) => mix(v, c[j], k / n)));
  }
  across.push(rows.at(-1));
  b.surface(
    across.length - 1,
    end === rear ? 10 : 3,
    (u, v, i) => {
      const [z, low, high] = across[i],
        y = mix(low, high, v);
      return [wrap(end, y, z) + Math.sign(end) * d, y, s * z];
    },
    color,
    finish,
    key,
    s === Math.sign(end),
  );
}

function front(b, mesh) {
  for (const s of sides) {
    const patch = (rows, d, c = black, m = 0, key = '') => fascia(b, nose, s, rows, d, c, m, key);
    const point = (z, y, d = 0.026) => [wrap(nose, y, z) + d, y, s * z];
    // Split grille, outer ducts, lower radiator and the air curtains.
    patch(
      [
        [0, 0.384, 0.732],
        [0.38, 0.379, 0.732],
        [0.466, 0.404, 0.726],
        [0.529, 0.572, 0.689],
        [0.536, 0.622, 0.678],
      ],
      0.011,
      black,
      paint,
    );
    patch(
      [
        [0, 0.409, 0.711],
        [0.37, 0.408, 0.711],
        [0.442, 0.427, 0.703],
        [0.489, 0.55, 0.675],
        [0.512, 0.63, 0.665],
      ],
      0.017,
      0xc4c8d2,
      0,
      mesh,
    );
    patch(
      [
        [0.327, 0.48, 0.626],
        [0.367, 0.47, 0.656],
        [0.466, 0.518, 0.662],
        [0.485, 0.604, 0.641],
      ],
      0.023,
      trim,
      paint,
    );
    patch(
      [
        [0.349, 0.499, 0.618],
        [0.38, 0.501, 0.636],
        [0.445, 0.531, 0.638],
        [0.463, 0.601, 0.62],
      ],
      0.029,
    );
    for (const y of [0.535, 0.571, 0.608])
      b.bar(point(0.369, y, 0.032), point(0.441, y, 0.032), 0.004, graphite, metal);
    patch(
      [
        [0, 0.184, 0.354],
        [0.416, 0.19, 0.357],
        [0.509, 0.194, 0.246],
        [0.525, 0.202, 0.214],
      ],
      0.015,
    );
    patch(
      [
        [0, 0.208, 0.334],
        [0.403, 0.215, 0.338],
        [0.485, 0.218, 0.235],
      ],
      0.022,
      0x999ca7,
      0,
      mesh,
    );
    patch(
      [
        [0.462, 0.344, 0.354],
        [0.551, 0.236, 0.477],
        [0.625, 0.205, 0.481],
        [0.789, 0.204, 0.515],
        [0.843, 0.207, 0.54],
        [0.864, 0.227, 0.39],
      ],
      0.014,
      trim,
      paint,
    );
    patch(
      [
        [0.523, 0.342, 0.352],
        [0.584, 0.264, 0.444],
        [0.739, 0.256, 0.47],
        [0.799, 0.296, 0.489],
        [0.819, 0.377, 0.489],
      ],
      0.022,
    );
    for (const y of [0.294, 0.344, 0.394, 0.442]) {
      patch(
        [
          [0.59, y - 0.005, y + 0.005],
          [0.768, y + 0.014, y + 0.025],
        ],
        0.025,
        graphite,
        paint,
      );
    }
    patch(
      [
        [0.809, 0.247, 0.282],
        [0.837, 0.254, 0.497],
        [0.852, 0.28, 0.484],
      ],
      0.027,
      black,
    );
    // Three horizontal daytime blades with individual recessed projectors.
    patch(
      [
        [0.514, 0.69, 0.696],
        [0.55, 0.586, 0.719],
        [0.743, 0.59, 0.742],
        [0.853, 0.644, 0.752],
        [0.876, 0.705, 0.743],
      ],
      0.016,
      black,
      paint,
    );
    patch(
      [
        [0.535, 0.689, 0.711],
        [0.762, 0.712, 0.736],
        [0.858, 0.717, 0.744],
      ],
      0.023,
      graphite,
      metal,
    );
    for (let k = 0; k < 3; k++) {
      const z = 0.549 + k * 0.096,
        y = 0.685 + k * 0.01,
        low = 0.603 + max(0, k - 1) * 0.013;
      patch(
        [
          [z, y - 0.011, y + 0.012],
          [z + 0.074, y - 0.004, y + 0.018],
          [z + 0.088, y + 0.002, y + 0.018],
        ],
        0.031,
        ice,
        lit,
      );
      patch(
        [
          [z + 0.005, low, y - 0.022],
          [z + 0.065, low + 0.006, y - 0.016],
          [z + 0.076, low + 0.018, y - 0.017],
        ],
        0.023,
        graphite,
        paint,
      );
      patch(
        [
          [z + 0.014, low + 0.008, y - 0.03],
          [z + 0.063, low + 0.013, y - 0.026],
        ],
        0.031,
        0x637887,
        lit,
      );
    }
    patch(
      [
        [0.829, 0.675, 0.704],
        [0.866, 0.701, 0.719],
      ],
      0.027,
      0xff8e19,
      lit,
    );
    b.tube(
      range(14, (u) => deck(0.787 + 1.56 * u, s * (0.67 - 0.139 * u), 0.002)),
      0.0045,
      trim,
    );
    // Hood extractor with raised sides and backward-facing louvers.
    b.surface(
      10,
      8,
      (u, v) => deck(1.501 + v * 0.354, s * u * (0.378 - 0.058 * v), 0.009),
      black,
      paint,
      '',
      s < 0,
    );
    for (let k = 0; k < 6; k++) {
      const x = 1.54 + 0.048 * k;
      b.surface(
        12,
        1,
        (u, v) => deck(x + 0.036 * v, s * u * (0.34 - k * 0.009), 0.012 + 0.021 * v),
        graphite,
        paint,
        '',
        s < 0,
      );
    }
    b.tube(
      range(7, (u) => deck(1.508 + u * 0.34, s * (0.369 - 0.058 * u), 0.018)),
      0.012,
      trim,
      paint,
    );
    b.tube(
      [...range(20, (u) => point(u * 0.858, 0.174, 0.043)), flank(nose, 0.174, s, 0.015)],
      0.026,
      black,
      paint,
    );
    b.tube(
      range(8, (u) => flank(nose - 0.54 * u, 0.173, s, 0.015)),
      0.026,
      black,
      paint,
    );
  }
  b.face(nose + 0.036, 0.563, 0, 0.317, 0.135, 'unit-gt-decal-pony', 0xffffff, 0, 0, PI / 2);

  b.surface(
    40,
    1,
    (u, v) => {
      const z = (u - 0.5) * 1.738;
      return [wrap(nose, 0.18, z) + 0.059 - 0.25 * v, 0.174, z];
    },
    black,
    0,
    '',
    true,
  );
}

function tail(b, brake, tag, tuned) {
  const darkRed = 0x730812;
  for (const s of sides) {
    const patch = (rows, d, c, m = 0) => fascia(b, rear, s, rows, d, c, m);
    patch(
      [
        [0, 0.16, 0.356],
        [0.341, 0.157, 0.37],
        [0.476, 0.141, 0.421],
        [0.81, 0.16, 0.441],
        [0.904, 0.184, 0.376],
      ],
      0.009,
      trim,
    );
    patch(
      [
        [0.453, 0.198, 0.239],
        [0.514, 0.16, 0.38],
        [0.748, 0.167, 0.386],
        [0.812, 0.206, 0.352],
      ],
      0.02,
      black,
    );
    patch(
      [
        [0.493, 0.447, 0.461],
        [0.764, 0.446, 0.49],
        [0.831, 0.46, 0.502],
      ],
      0.015,
      darkRed,
      paint,
    );
    patch(
      [
        [0.323, 0.711, 0.829],
        [0.377, 0.667, 0.871],
        [0.786, 0.65, 0.893],
        [0.886, 0.666, 0.896],
      ],
      0.016,
      black,
      paint,
    );
    // Each of the tri-bar lenses folds inward along the concave tail.
    for (let k = 0; k < 3; k++) {
      const z = 0.415 + 0.165 * k;
      function lens(batch, w, h, d, c, mode) {
        batch.surface(
          6,
          10,
          (u, v) => {
            const tip = abs(v - 0.5) * 2;
            const y = 0.782 + (v - 0.5) * h;
            const q = z + 0.06 * (v - 0.5) + 0.021 * tip + w * (u - 0.5) * (1 - 0.08 * tip);
            return [wrap(rear, y, q) - d - 0.007 * sin(u * PI), y, s * q];
          },
          c,
          mode,
          '',
          s < 0,
        );
      }
      // Solid returns on both edges keep the lens seated from oblique views.
      for (const side of sides) {
        b.surface(
          1,
          10,
          (u, v) => {
            const tip = abs(v - 0.5) * 2,
              y = 0.782 + (v - 0.5) * 0.232;
            const q = z + 0.06 * (v - 0.5) + 0.021 * tip + side * (0.079 - 0.025 * u) * (1 - 0.08 * tip);
            return [wrap(rear, y, q) - 0.011 - 0.024 * u, y, s * q];
          },
          darkRed,
          paint,
          '',
          side === s,
        );
      }
      lens(b, 0.142, 0.231, 0.019, darkRed, paint);
      lens(b, 0.111, 0.209, 0.025, 0x450910, paint);
      lens(b, 0.082, 0.197, 0.03, red, lit);
      lens(b, 0.035, 0.178, 0.035, 0x9e0104, lit);
      lens(brake, 0.097, 0.204, 0.041, 0x740003, lit);
    }
    b.tube(
      range(20, (t) => [wrap(rear, 0.935, 0.881 * t) - 0.004, 0.935 + 0.006 * t, s * 0.881 * t]),
      0.004,
      trim,
    );
    for (const q of [0.567, 0.693]) {
      const x = wrap(rear, 0.274, q);
      b.cylinder(x + 0.024, 0.274, s * q, 0.062, 0.168, steel, metal, 1, 28, 0, PI / 2);
      b.cylinder(x - 0.062, 0.274, s * q, 0.051, 0.007, black, 0, 1, 28, 0, PI / 2);
    }
    for (const q of [0.149, 0.283, 0.411])
      b.box(rear + 0.08, 0.216, s * q, 0.257, 0.137, 0.018, black, 0, '', null, 0, 0, -0.21);
    b.tube(
      range(12, (u) => flank(rear + 0.59 * u, 0.181, s, 0.009)),
      0.03,
      trim,
      paint,
    );
    b.tube(
      range(5, (t) => flank(-2.219 + 0.195 * t, 0.54 + 0.021 * t, s, 0.007)),
      0.013,
      darkRed,
      paint,
    );
  }
  b.box(rear + 0.009, 0.51, 0, 0.038, 0.231, 0.511, trim);
  b.face(rear - 0.012, 0.508, 0, 0.48, 0.203, tag, 0xffffff, lit, 0, -PI / 2);
  b.face(rear + 0.041, 0.787, 0, 0.215, 0.081, 'unit-gt-decal-gt', 0xffffff, 0, 0, -PI / 2);
  b.box(rear - 0.023, 0.259, 0, 0.014, 0.061, 0.231, black);
  b.box(rear - 0.034, 0.259, 0, 0.01, 0.038, 0.211, steel);
  b.box(rear - 0.004, 0.973, 0, 0.018, 0.027, 0.506, darkRed, paint);
  brake.box(rear - 0.016, 0.973, 0, 0.01, 0.022, 0.482, 0x740003, lit);
  // Replace the deck lip with a raised, swept wing on the tuned car.
  const w = tuned ? 0.976 : 0.853,
    y = tuned ? 1.241 : 1.057,
    chord = tuned ? 0.234 : 0.142;
  for (const s of sides) {
    if (!tuned) b.ball(-2.137, 1.032, s * 0.852, 0.072, 0.033, 0.013, black, paint, -0.24);
    else {
      for (const z of [0.365, 0.721])
        b.box(-2.202, 1.118, s * z, 0.094, 0.211, 0.042, trim, paint, '', null, 0, 0, 0.26);
      b.box(-2.142, 1.235, s * 0.967, 0.28, 0.125, 0.022, trim, paint, '', null, 0, 0, -0.11);
    }
  }
  b.surface(
    32,
    12,
    (u, v) => {
      const a = v * 2 * PI,
        z = (2 * u - 1) * w,
        curve = (z / w) ** 2;
      return [
        -2.307 + 0.17 * curve + 0.5 * chord * cos(a),
        y - 0.026 * curve + 0.032 * sin(a) - 0.019 * cos(a),
        z,
      ];
    },
    black,
    paint,
    '',
    true,
  );
}

function sideDetails(b, s, color, inside) {
  const seam = (points) =>
    b.tube(
      points.map(([x, y]) => flank(x, y, s, 0.005)),
      0.0035,
      trim,
    );
  seam([
    [-0.6, 0.949],
    [-0.6, 0.865],
    [-0.594, 0.811],
    [-0.594, 0.766],
    [-0.609, 0.422],
    [-0.567, 0.316],
    [-0.492, 0.282],
    [0.185, 0.273],
    [0.713, 0.267],
    [0.788, 0.321],
    [0.808, 0.566],
    [0.796, 0.779],
    [0.784, 0.842],
    [0.754, 0.913],
  ]);
  b.surface(
    24,
    3,
    (u, v) => {
      const x = -1.01 + u * 2.02;
      return flank(x, 0.18 + 0.132 * v - 0.061 * sin(PI * u) * v, s, 0.02 * (1 - v) + 0.023 * sin(v * PI));
    },
    color,
    paint,
    '',
    s < 0,
  );
  b.box(0, 0.174, s * 0.892, 2.049, 0.066, 0.131, trim, paint);
  b.bar([-0.993, 0.201, s * 0.952], [0.997, 0.18, s * 0.951], 0.014, black);
  b.ball(-0.416, 0.835, s * 0.949, 0.107, 0.033, 0.012, trim);
  b.ball(-0.414, 0.843, s * 0.956, 0.093, 0.019, 0.019, color, paint);
  b.surface(
    6,
    2,
    (u, v) => flank(0.926 + s * 0.155 * (u - 0.5), 0.698 + 0.058 * v, s, 0.007),
    0xffffff,
    0,
    'unit-gt-decal-five',
  );
  if (s < 0)
    b.tube(
      range(24, (t) => flank(-1.739 + 0.092 * cos(2 * PI * t), 0.825 + 0.092 * sin(2 * PI * t), s, 0.004)),
      0.004,
      trim,
    );
  b.bar([0.601, 0.931, s * 0.833], [0.582, 1.015, s * 0.967], 0.034, black);
  if (!inside) {
    b.ball(0.56, 1.046, s * 0.982, 0.091, 0.067, 0.136, black, paint);
    b.ball(0.562, 1.065, s * 0.982, 0.089, 0.056, 0.133, trim, paint);
    b.ball(0.496, 1.042, s * 0.982, 0.027, 0.049, 0.106, steel, metal);
    b.bar([0.574, 1.035, s * 1.114], [0.627, 1.041, s * 1.065], 0.007, steel);
  }
}

// Roof rails, frameless side glass, rear quarter windows and raked screens
// share the same stations. This keeps the A-pillars aligned in both views.
const profile = [
  [-1.753, 1.03, 0.803],
  [-1.44, 1.133, 0.752],
  [-1.116, 1.242, 0.706],
  [-0.84, 1.318, 0.682],
  [-0.627, 1.369, 0.66],
  [-0.397, 1.387, 0.656],
  [-0.083, 1.384, 0.658],
  [0.094, 1.35, 0.667],
  [0.276, 1.268, 0.707],
  [0.574, 1.094, 0.771],
  [0.87, 0.93, 0.825],
];
function greenhouse(b, color, inside) {
  const point = (i, s) => [profile[i][0], profile[i][1], s * profile[i][2]];
  function glass(i, q) {
    const [x, y, w] = profile[i],
      c = 1 - q * q;
    return [
      x + c * (i < 4 ? -0.084 : i > 7 ? 0.089 : 0),
      y + c * (i === 0 ? -0.007 : i === 10 ? 0.012 : 0.036),
      q * w,
    ];
  }
  function span(start, end, glassPane) {
    if (glassPane && inside) return;
    b.surface(
      18,
      end - start,
      (u, v, i, j) => glass(start + j, 2 * u - 1),
      glassPane ? ice : color,
      paint,
      glassPane ? 'tint' : '',
    );
  }
  span(0, 4, true);
  span(4, 7, false);
  span(7, 10, true);
  if (inside)
    b.surface(
      12,
      3,
      (u, v, i, j) => {
        const [x, y, z] = glass(j + 4, 2 * u - 1);
        return [x, y - 0.031, z];
      },
      trim,
      0,
      '',
      true,
    );
  for (const i of [0, 4, 7, 10])
    b.tube(
      range(12, (t) => glass(i, 2 * t - 1)),
      0.017,
      black,
    );
  for (const s of sides) {
    const rail = profile.map((_, i) => point(i, s));
    const base = profile.map(([x], i) => {
      const [w] = section(x);
      return deck(x, s * min(0.855, w - 0.061), 0.002);
    });
    // Wide painted C-pillars surrounding the tapered quarter-light.
    const ledge = base.map(([x, y, z], i) => [
      x,
      y + [0.004, 0.026, 0.072, 0.044, 0.023, 0.012, 0.009, 0.008, 0.01, 0.012, 0.007][i],
      z,
    ]);
    const upper = rail.map(([x, y, z], i) => [
      x,
      y - [0, 0, 0.128, 0.089, 0.048, 0.027, 0.025, 0.022, 0.014, 0.012, 0][i],
      z + s * (i === 2 ? 0.057 : 0.016),
    ]);
    upper[1] = ledge[1] = [-1.347, 1.094, s * 0.825];
    const skin = (lo, hi, from, to, c, m = paint, key = '') =>
      b.surface(to - from, 1, (u, v, i, j) => (j ? hi : lo)[i + from], c, m, key, s < 0);
    skin(base, ledge, 0, 10, color);
    skin(upper, rail, 0, 10, color);
    skin(rail, upper, 0, 10, trim, 0);
    if (!inside) skin(ledge, upper, 1, 10, ice, 0, 'tint');
    else {
      // Line the door reveal and close the inner return up to the belt line.
      const inner = ledge.map(([x, y]) => [x, y - 0.02, 0.78 * s]);
      const bottom = inner.map(([x]) => [x, 0.418, 0.779 * s]);
      skin(ledge, inner, 0, 10, trim, 0);
      skin(inner, bottom, 0, 10, trim, 0);
      skin(ledge, upper, 0, 1, trim, 0);
      b.bar(ledge[4], upper[4], 0.042, trim);
    }
    b.surface(
      10,
      1,
      (u, v, i) => {
        const x = profile[i][0];
        return deck(x, s * mix(abs(base[i][2]), section(x)[0] - 0.043, v));
      },
      color,
      paint,
      '',
      s > 0,
    );
    b.tube(rail, 0.023, color, paint, 9);
    b.tube(rail.slice(7), 0.033, color, paint, 10);
    b.tube(upper.slice(1), 0.014, black);
    b.bar(rail[0], upper[1], 0.041, color, paint, 8);
    b.tube(ledge.slice(1), 0.015, black);
    b.tube(
      upper.slice(7).map(([x, y, z]) => [x, y - 0.015, z - s * 0.023]),
      0.031,
      trim,
    );
    b.bar(ledge[4], upper[4], 0.026, black, paint, 8);
    b.bar(ledge[1], base[0], 0.029, color, paint);
    b.bar(base[0], rail[0], 0.025, color, paint);
    b.bar([0.645, 0.938, 0.838 * s], rail[9], 0.018, black);
    b.bar([0.873, 0.96, 0.71 * s], [0.912, 0.964, 0.101 * s], 0.01, rubber);
    b.bar([0.82, 0.949, 0.665 * s], [0.908, 0.964, 0.262 * s], 0.009, rubber);
  }
  if (inside) {
    b.surface(
      18,
      1,
      (u, v) => {
        const [x, y, z] = glass(10, 2 * u - 1);
        return [mix(0.722, x, v), mix(0.892, y, v), z];
      },
      trim,
    );
    b.surface(
      18,
      1,
      (u, v) => {
        const [x, y, z] = glass(0, 2 * u - 1);
        return [mix(x, -1.25, v), mix(y, 0.979, v), z];
      },
      trim,
    );
  }
  b.ball(-0.69, 1.402, 0, 0.119, 0.048, 0.041, black, paint, -0.26);
}

function seats(b, inside) {
  const seat = 0x292b31,
    accent = 0xbd4031;
  b.box(-0.19, 0.316, 0, 2.53, 0.058, 1.54, black);
  b.box(-1.447, 0.945, 0, 0.534, 0.074, 1.612, rubber);
  b.box(-1.126, 0.735, 0, 0.131, 0.502, 1.467, seat, 0, '', null, 0, 0, 0.235);
  for (const s of sides) {
    const z = s * 0.382;
    b.ball(-0.941, 0.531, z, 0.245, 0.071, 0.317, seat);
    b.ball(-1.22, 0.966, z, 0.077, 0.085, 0.161, trim);
    b.ball(-0.244, 0.799, z, 0.103, 0.342, 0.221, seat, 0, 0.196);
    b.ball(-0.307, 1.101, z, 0.095, 0.126, 0.145, trim, 0, 0.162);
    b.ball(-0.01, 0.504, z, 0.277, 0.079, 0.24, seat);
    for (const k of sides) {
      b.ball(-0.184, 0.78, z + 0.193 * k, 0.106, 0.303, 0.065, rubber, 0, 0.207);
      b.ball(0.013, 0.537, z + 0.206 * k, 0.286, 0.085, 0.055, rubber);
      b.tube(
        [
          [-0.04, 0.601, z + 0.19 * k],
          [-0.098, 0.817, z + 0.177 * k],
          [-0.18, 1, z + 0.152 * k],
        ],
        0.004,
        accent,
      );
    }
    if (!inside) continue;
    b.box(-0.135, 0.619, 0.825 * s, 1.851, 0.549, 0.06, trim);
    b.box(-0.153, 0.78, 0.784 * s, 1.781, 0.155, 0.03, rubber);
    b.bar([-0.54, 0.781, 0.759 * s], [0.812, 0.827, 0.759 * s], 0.008, steel, metal);
    b.bar([-0.54, 0.763, 0.759 * s], [0.812, 0.809, 0.759 * s], 0.003, 0xf55a27, lit);
    b.box(0.162, 0.71, 0.752 * s, 0.23, 0.076, 0.027, black);
    b.bar([0.122, 0.728, 0.722 * s], [0.24, 0.698, 0.72 * s], 0.013, steel, metal);
    b.box(0.042, 0.592, 0.744 * s, 0.75, 0.067, 0.147, seat);
    b.bar([0.214, 0.59, 0.703 * s], [0.413, 0.774, 0.734 * s], 0.03, rubber);
    b.cylinder(0.489, 0.601, 0.767 * s, 0.096, 0.042, black, 0, 1, 32, PI / 2);
  }
  if (!inside) {
    b.box(0.68, 0.769, 0, 0.463, 0.279, 1.623, trim);
    b.box(0.524, 0.91, 0.179, 0.045, 0.164, 0.803, black);
    b.shape(
      new T.TorusGeometry(0.18, 0.019, 6, 32),
      0.343,
      0.826,
      0.382,
      1,
      1,
      1,
      rubber,
      0,
      '',
      0,
      PI / 2,
      -0.23,
    );
  }
}
export function mustangBody(b, brake, canvasMap, tag, color, inside, tuned) {
  const mesh = graphics(canvasMap);
  shell(b, color);
  front(b, mesh);
  tail(b, brake, tag, tuned);
  for (const s of sides) sideDetails(b, s, color, inside);
  greenhouse(b, color, inside);
  seats(b, inside);
}

// Split spokes over a recessed brake rotor. One shared assembly for all
// four wheels. The two spoke branches diverge towards the outer lip.
export function mustangWheel(b) {
  const ring = (z, r, t, c, m = 0) => b.shape(new T.TorusGeometry(r, t, 6, 40), 0, 0, z, 1, 1, 1, c, m);
  const disc = (z, r, h, c, m = 0) => b.cylinder(0, 0, z, r, h, c, m, 1, 40, PI / 2);
  disc(-0.026, 0.313, 0.168, rubber);
  disc(-0.012, radius, 0.135, black);
  b.surface(
    1,
    40,
    (u, v) => {
      const r = 0.241 + u * 0.072;
      return [r * cos(2 * PI * v), r * sin(2 * PI * v), 0.118];
    },
    rubber,
  );
  for (const s of sides) {
    ring(0.078 * s, 0.311, 0.041, rubber);
    ring(0.119 * s, 0.28, 0.003, trim);
  }
  disc(0.061, 0.245, 0.006, black);
  disc(0.076, 0.193, 0.017, 0x77797b, metal);
  disc(0.086, 0.082, 0.022, trim);
  for (let i = 0; i < 18; i++) {
    const a = (2 * PI * i) / 18;
    b.cylinder(0.168 * cos(a), 0.168 * sin(a), 0.084, 0.006, 0.004, black, 0, 1, 6, PI / 2);
  }
  ring(0.119, 0.236, 0.014, trim, paint);
  ring(0.129, 0.24, 0.004, graphite, metal);
  for (let i = 0; i < 5; i++) {
    const a = (2 * PI * i) / 5;
    for (const s of sides) {
      const spoke = [
        [0.045, 0.016, 0.024, 0.136],
        [0.115, 0.019, 0.02, 0.147],
        [0.199, 0.057, 0.014, 0.136],
        [0.232, 0.082, 0.017, 0.123],
      ];
      b.surface(
        8,
        3,
        (u, v, k, j) => {
          const [r, d, w, z] = spoke[j],
            l = s * d + w * cos(2 * PI * u);
          return [r * cos(a) - l * sin(a), r * sin(a) + l * cos(a), z + 0.012 * sin(2 * PI * u)];
        },
        0x20242b,
        paint,
      );
    }
    const t = a + PI / 5;
    b.cylinder(0.045 * cos(t), 0.045 * sin(t), 0.155, 0.008, 0.014, steel, metal, 1, 6, PI / 2);
  }
  disc(0.143, 0.066, 0.022, trim, paint);
  disc(0.156, 0.031, 0.009, graphite, metal);
  disc(0.163, 0.026, 0.006, black);
  const wheel = b.build(new T.Group());
  // Steer the caliper with the wheel, without rotating it around the axle.
  b.box(-0.166, 0, 0.098, 0.058, 0.154, 0.024, 0xdc2f19, paint);
  b.ball(-0.178, 0, 0.098, 0.035, 0.092, 0.016, 0xeb361a, paint);
  b.box(-0.17, 0, 0.116, 0.007, 0.054, 0.002, steel);
  b.build(wheel).name = 'caliper';
  return wheel;
}

// Beyond the animated wheel range, retain the long nose, fastback roof
// and split taillights in a single opaque mesh, without interior or decals.
export function distantMustang(scene, b, color, tuned) {
  const points = [rear, -1.765, -0.627, 0.094, 0.87, 1.415, nose];
  const tops = [1.018, 1.038, 1.392, 1.37, 0.938, 0.92, 0.772];
  const half = [0.886, 0.825, 0.663, 0.673, 0.825, 0.884, 0.868];
  for (const s of sides) {
    const rail = (i, j) => {
      const x = points[i],
        [w, h] = section(x);
      return [x, [sill, h, tops[i]][j], s * [w - 0.056, w, half[i]][j]];
    };
    b.surface(6, 1, (u, v, i, j) => rail(i, j), color, 0, '', s < 0);
    b.surface(6, 1, (u, v, i, j) => rail(i, j + 1), trim, 0, '', s < 0);
    for (const a of [-axle, axle]) b.cylinder(a, radius, s * 0.903, radius, 0.19, black, 0, 1, 12, PI / 2);
    for (const z of [0.434, 0.602, 0.77]) b.box(rear - 0.011, 0.778, s * z, 0.02, 0.19, 0.095, red);
    b.box(nose, 0.648, s * 0.691, 0.028, 0.072, 0.336, ice);
    if (tuned) b.box(-2.246, 1.129, 0.62 * s, 0.12, 0.211, 0.047, trim);
  }
  for (let k = 0; k < 6; k++)
    b.surface(
      1,
      1,
      (u, v, i, j) => {
        const index = k + i;
        return [points[index], tops[index], (2 * j - 1) * half[index]];
      },
      k === 1 || k === 3 ? trim : color,
      0,
      '',
      true,
    );
  b.box(rear + 0.019, 0.595, 0, 0.039, 0.838, 1.81, color);
  b.box(nose - 0.02, 0.471, 0, 0.041, 0.58, 1.78, color);
  b.box(nose + 0.004, 0.533, 0, 0.032, 0.342, 1.04, black);
  b.box(-2.249, tuned ? 1.23 : 1.054, 0, 0.195, 0.06, 1.744, black);
  const car = b.build(scene);
  car.userData.disposeGeometry = true;
  return car;
}
