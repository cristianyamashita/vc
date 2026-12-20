// Honda Vezel e:HEV RS. X points towards the grille, Z to the driver's side.
// The origin is halfway between axles. Dimensions and overhangs are metres.
import * as T from 'three';
import { bodyPanels } from './body-panels.js';

const { PI, abs, sin, cos } = Math;
const sides = [-1, 1],
  nose = 2.16,
  tail = -2.225,
  axle = 1.305,
  radius = 0.349,
  arch = 0.387,
  shoulder = 0.058;
const black = 0x080a0f,
  trim = 0x1c2027,
  ink = 0x0d1117,
  steel = 0xb4bdc9,
  graphite = 0x454d58;
const red = 0xe71526,
  ice = 0xeaf8ff,
  lit = 1,
  paint = 2,
  metal = 3;
const sat = (t) => Math.min(1, Math.max(t, 0));
const mix = (a, b, t) => a + (b - a) * t;
const line = (n, at) => Array.from({ length: n + 1 }, (_, i) => at(i / n));

// The straight swage line stays high over both wheels. The short upright
// nose turns down sharply at the outboard ends of the headlamps.
const stations = [
  [tail, 0.84, 1.023, 1.079],
  [-2.157, 0.866, 1.049, 1.095],
  [-2.008, 0.881, 1.075, 1.103],
  [-1.852, 0.884, 1.085, 1.114],
  [-1.575, 0.892, 1.081, 1.1],
  [-axle, 0.895, 1.074, 1.09],
  [-1.032, 0.889, 1.069, 1.076],
  [-0.714, 0.878, 1.06, 1.052],
  [-0.276, 0.872, 1.049, 1.039],
  [0.125, 0.871, 1.045, 1.037],
  [0.577, 0.877, 1.038, 1.028],
  [0.897, 0.884, 1.03, 0.996],
  [1.096, 0.888, 1.02, 0.989],
  [axle, 0.895, 1.002, 0.972],
  [1.524, 0.89, 0.986, 0.953],
  [1.71, 0.885, 0.967, 0.938],
  [1.91, 0.877, 0.938, 0.918],
  [2.034, 0.868, 0.903, 0.894],
  [2.129, 0.856, 0.868, 0.868],
  [nose, 0.852, 0.844, 0.851],
];
const rails = [
  [-1.949, 1.082, 0.789],
  [-1.72, 1.222, 0.746],
  [-1.506, 1.343, 0.706],
  [-1.298, 1.438, 0.671],
  [-1.08, 1.474, 0.659],
  [-0.76, 1.493, 0.658],
  [-0.469, 1.502, 0.657],
  [-0.276, 1.501, 0.66],
  [-0.041, 1.491, 0.666],
  [0.163, 1.464, 0.678],
  [0.327, 1.405, 0.701],
  [0.512, 1.293, 0.735],
  [0.728, 1.151, 0.769],
  [0.898, 1.03, 0.823],
];
function wrap(x, y, z) {
  const q = abs(z);
  if (x > 1.695) {
    const roll = 0.075 * sat((0.38 - y) / 0.23) ** 2 + 0.021 * sat((y - 0.646) / 0.218) ** 2;
    return x - sat((x - 1.695) / 0.465) * (0.107 * q * q + 0.56 * q ** 8 + roll);
  }
  const roll = 0.095 * sat((0.495 - y) / 0.319) ** 2 + 0.063 * sat((y - 0.61) / 0.208) ** 2;
  return x + sat((-x - 1.705) / 0.52) * (0.09 * q * q + 0.49 * q ** 8 + roll);
}
const { station, shell, side, deck, band } = bodyPanels({
  stations,
  rails,
  wrap,
  axle,
  wheelRadius: radius,
  arch,
  crossover: true,
  shoulder,
});
const end = (x, y, z, d = 0.01) => [wrap(x, y, z) + Math.sign(x) * d, y, z];

// Each badge is drawn once, then shared by the body, steering wheel and hubs.
export function vezelBadges(canvasMap) {
  canvasMap('unit-rs-h', 384, 320, (g) => {
    const shine = g.createLinearGradient(0, 0, 0, 320);
    for (const [t, c] of [
      [0, '#ffffff'],
      [0.36, '#becbdc'],
      [0.5, '#747e8a'],
      [0.72, '#e1e7ec'],
      [1, '#afb8c6'],
    ])
      shine.addColorStop(t, c);
    g.beginPath();
    g.roundRect(13, 13, 358, 294, 81);
    g.fillStyle = '#080b12';
    g.fill();
    g.lineWidth = 17;
    g.strokeStyle = shine;
    g.stroke();
    g.fillStyle = shine;
    g.fill(
      new Path2D(
        'M66 34 L104 31 Q126 106 149 123 Q192 133 235 123 Q258 106 280 31 L318 34 L302 284 L263 289 Q250 185 218 181 Q192 176 166 181 Q134 185 121 289 L82 284 Z',
      ),
    );
  });
  canvasMap('unit-rs-script', 384, 144, (g) => {
    g.translate(46, 0);
    g.transform(1, 0, -0.26, 1, 0, 0);
    g.font = 'italic 900 146px Arial';
    g.lineJoin = 'round';
    g.lineWidth = 11;
    g.strokeStyle = '#e4e5e5';
    g.scale(1.45, 1);
    g.strokeText('RS', 6, 124);
    g.fillStyle = '#ea1425';
    g.fillText('RS', 6, 124);
  });
  canvasMap('unit-rs-vezel', 768, 120, (g) => {
    g.fillStyle = '#d4dbe3';
    g.font = 'italic bold 108px Arial';
    g.textAlign = 'center';
    g.fillText('V E Z E L', 384, 101);
  });
  canvasMap('unit-rs-hybrid', 388, 100, (g) => {
    g.fillStyle = '#65c5ff';
    g.fillRect(6, 10, 84, 80);
    g.fillStyle = '#ffffff';
    g.font = 'italic bold 96px Arial';
    g.fillText('e:HEV', 16, 82, 361);
  });
}

function plate(b, x, y, tag) {
  const s = Math.sign(x);
  b.box(x, y, 0, 0.036, 0.211, 0.412, black);
  b.face(x + 0.019 * s, y, 0, 0.393, 0.186, tag, ice, lit, 0, (s * PI) / 2);
}

function grille(b) {
  // Rolled dark-chrome perimeter and clamshell-shaped upper corners.
  for (const s of sides) {
    const outline = [
      [0, 0.509, 0.843],
      [0.404, 0.513, 0.839],
      [0.46, 0.522, 0.801],
      [0.506, 0.53, 0.765],
      [0.524, 0.549, 0.731],
      [0.531, 0.717, 0.746],
    ];
    band(b, nose, s, outline, 0.015, graphite, metal);
    band(
      b,
      nose,
      s,
      [
        [0, 0.529, 0.828],
        [0.401, 0.529, 0.825],
        [0.491, 0.543, 0.758],
        [0.506, 0.555, 0.738],
        [0.516, 0.724, 0.735],
      ],
      0.021,
      black,
    );
    const edge = [
      [0, 0.515],
      [0.425, 0.519],
      [0.482, 0.522],
      [0.507, 0.538],
      [0.523, 0.742],
      [0.405, 0.832],
      [0, 0.837],
    ];
    b.tube(
      edge.map(([z, y]) => end(nose, y, s * z, 0.023)),
      0.008,
      0x868f99,
      metal,
    );
  }
  // Open hexagons with a stepped inner wall, tapering towards the top.
  // Each cell follows the bumper curvature, including its bevel.
  for (let row = 0; row < 5; row++) {
    const y = 0.568 + row * 0.054;
    for (let j = -5; j <= 5; j++) {
      const z = 0.123 * (j + (row % 2) * 0.5);
      if (abs(z) > (row === 4 ? 0.382 : 0.437)) continue;
      const corners = [
        [-1, 0],
        [-0.61, 0.93],
        [0.61, 0.93],
        [1, 0],
        [0.61, -0.93],
        [-0.61, -0.93],
        [-1, 0],
      ];
      b.surface(
        6,
        3,
        (u, v, i, k) => {
          const r = [0.62, 0.7, 0.9, 1][k];
          const [x, h] = corners[i];
          return end(nose, y + 0.037 * h * r, z + 0.061 * x * r, [0.022, 0.034, 0.039, 0.03][k]);
        },
        0x222834,
        paint,
        '',
        true,
      );
      // The gloss-black fins break up reflections across the mesh.
      b.surface(
        4,
        2,
        (u, v) => end(nose, y + 0.009 + 0.008 * sin(PI * u) + 0.013 * v, z + 0.074 * (u - 0.5), 0.04 - 0.01 * v),
        0x1b222b,
        paint,
        '',
        true,
      );
      b.tube(
        [end(nose, y + 0.031, z - 0.031, 0.039), end(nose, y + 0.031, z + 0.031, 0.039)],
        0.0028,
        0x68707c,
        metal,
      );
    }
  }
  b.ball(nose + 0.036, 0.687, 0, 0.031, 0.096, 0.112, black, paint);
  b.face(nose + 0.069, 0.687, 0, 0.172, 0.148, 'unit-rs-h', 0xffffff, 0, 0, PI / 2);
  b.face(nose + 0.034, 0.68, -0.342, 0.14, 0.053, 'unit-rs-script', 0xffffff, 0, 0, PI / 2 + 0.09);
  b.ball(nose + 0.041, 0.575, 0, 0.012, 0.016, 0.016, graphite, metal);
}

function front(b, tag) {
  grille(b);
  for (const s of sides) {
    const patch = (p, d, c = black, m = 0) => band(b, nose, s, p, d, c, m);
    // Faceted headlamp pockets wrap into the fender. The DRL follows
    // the bonnet seam and rises at the outer corner.
    patch(
      [
        [0.412, 0.831, 0.842],
        [0.533, 0.736, 0.849],
        [0.712, 0.731, 0.85],
        [0.784, 0.738, 0.848],
        [0.823, 0.795, 0.832],
      ],
      0.012,
      ink,
      paint,
    );
    patch(
      [
        [0.49, 0.815, 0.821],
        [0.548, 0.755, 0.819],
        [0.747, 0.753, 0.82],
        [0.802, 0.79, 0.82],
      ],
      0.018,
      0x2b3742,
      metal,
    );
    for (let i = 0; i < 4; i++) {
      const z = 0.547 + 0.057 * i;
      patch(
        [
          [z, 0.767, 0.805],
          [z + 0.041, 0.765, 0.809],
        ],
        0.022,
        0x93a2b4,
        metal,
      );
      patch(
        [
          [z + 0.004, 0.783, 0.804],
          [z + 0.036, 0.781, 0.803],
        ],
        0.025,
        0xb3cee0,
        lit,
      );
    }
    patch(
      [
        [0.443, 0.829, 0.836],
        [0.571, 0.811, 0.833],
        [0.748, 0.812, 0.842],
        [0.801, 0.808, 0.84],
        [0.818, 0.825, 0.831],
      ],
      0.024,
      ice,
      lit,
    );
    b.tube(
      line(7, (t) => end(nose, 0.818 - 0.061 * t, s * (0.803 - 0.028 * t * t), 0.027)),
      0.008,
      ice,
      lit,
    );
    b.tube(
      line(20, (t) => deck(0.955 + t * 1.2, s * (0.692 - 0.271 * t), 0.004)),
      0.0034,
      trim,
    );
    // Low air intake, fog lamps and a thin lip under the bumper.
    patch(
      [
        [0, 0.176, 0.417],
        [0.413, 0.177, 0.413],
        [0.497, 0.178, 0.396],
        [0.597, 0.178, 0.329],
        [0.79, 0.187, 0.351],
        [0.825, 0.218, 0.294],
      ],
      0.013,
      black,
      paint,
    );
    patch(
      [
        [0, 0.211, 0.409],
        [0.425, 0.214, 0.404],
        [0.502, 0.248, 0.37],
        [0.599, 0.285, 0.323],
      ],
      0.017,
    );
    for (let j = 0; j < 5; j++) {
      const h = 0.228 + j * 0.036;
      patch(
        [
          [0, h, h + 0.009],
          [0.438, h, h + 0.009],
          [0.492 + 0.055 * sin((j * PI) / 4), h + 0.004, h + 0.012],
        ],
        0.021,
        0x343941,
      );
    }
    patch(
      [
        [0, 0.231, 0.246],
        [0.423, 0.23, 0.245],
        [0.61, 0.247, 0.264],
        [0.771, 0.254, 0.272],
        [0.815, 0.309, 0.318],
      ],
      0.025,
      steel,
      metal,
    );
    patch(
      [
        [0.597, 0.294, 0.307],
        [0.746, 0.301, 0.334],
        [0.781, 0.308, 0.331],
      ],
      0.024,
      0x747f89,
      metal,
    );
    for (let j = 0; j < 4; j++) {
      const z = 0.637 + j * 0.032;
      patch(
        [
          [z, 0.304, 0.319],
          [z + 0.026, 0.305, 0.32],
        ],
        0.028,
        ice,
        lit,
      );
    }
    b.ball(...end(nose, 0.39, 0.359 * s, 0.023), 0.007, 0.022, 0.022, graphite, metal);
    b.tube(
      line(20, (t) => end(nose, 0.181 + 0.021 * t ** 4, s * 0.809 * t, 0.018)),
      0.012,
      trim,
      paint,
    );
  }
  plate(b, nose + 0.026, 0.425, tag);
}

function rear(b, brake, tag, color, tuned) {
  for (const s of sides) {
    const patch = (p, d, c = black, m = 0) => band(b, tail, s, p, d, c, m);
    const at = (z, y, d) => end(tail, y, s * z, d);
    patch(
      [
        [0, 0.895, 1.02],
        [0.421, 0.892, 1.017],
        [0.514, 0.852, 1.013],
        [0.683, 0.85, 1.012],
        [0.811, 0.899, 0.995],
        [0.848, 0.957, 0.981],
      ],
      0.008,
      0x360816,
      paint,
    );
    patch(
      [
        [0, 0.93, 0.985],
        [0.418, 0.924, 0.979],
        [0.521, 0.899, 0.972],
        [0.76, 0.906, 0.965],
        [0.828, 0.932, 0.959],
      ],
      0.014,
      0x120f1c,
      paint,
    );
    patch(
      [
        [0.467, 0.886, 0.896],
        [0.533, 0.862, 0.898],
        [0.728, 0.881, 0.898],
        [0.807, 0.914, 0.925],
      ],
      0.016,
      0x7c7e86,
      metal,
    );
    // Outer ends wrap towards the hidden rear door pulls.
    const tip = (u, v) => {
      const y = mix(0.893 + 0.053 * u, 1.001 - 0.014 * u, v);
      if (u < 0.5) return at(mix(0.797, side(tail, y, 1, 0.004)[2], u * 2), y, 0.018);
      const [x, , z] = side(tail + 0.233 * (2 * u - 1), y, s, 0.005);
      return [x - 0.018 * (2 - 2 * u), y, z];
    };
    b.surface(10, 3, tip, 0x450917, paint, '', s < 0);
    for (const lamp of [b, brake]) {
      const on = lamp === brake,
        d = on ? 0.037 : 0.026,
        c = on ? 0xa40102 : 0xf91822;
      const p = line(22, (t) => at(0.078 + 0.73 * t, 0.992 - 0.025 * t ** 3, d));
      p.push(
        ...line(10, (t) => {
          const [x, y, z] = tip(t, 0.676);
          return [x - (on ? 0.017 : 0.009), y, z + s * (on ? 0.015 : 0.008)];
        }),
      );
      lamp.tube(p, on ? 0.015 : 0.01, c, lit);
      lamp.tube(
        line(11, (t) => at(0.456 + 0.341 * t, 0.921 - 0.003 * t - 0.009 * sin(t * PI), d)),
        on ? 0.016 : 0.01,
        c,
        lit,
      );
    }
    b.tube(
      line(8, (t) => at(0.632 + 0.012 * t, 1.04 - 0.191 * t, 0.03)),
      0.0045,
      ink,
    );
    const seam = line(12, (t) => at(0.644 - 0.041 * t, 0.853 - 0.254 * t, 0.007));
    seam.push(at(0.561, 0.512, 0.007), ...line(12, (t) => at(0.511 * (1 - t), 0.489 - 0.003 * t, 0.007)));
    b.tube(seam, 0.0038, trim);
    // Pressed registration recess, body-colour return and rear reflectors.
    patch(
      [
        [0, 0.73, 0.771],
        [0.239, 0.73, 0.767],
        [0.278, 0.692, 0.725],
        [0.365, 0.568, 0.578],
      ],
      0.009,
      0x29242a,
      paint,
    );
    patch(
      [
        [0, 0.173, 0.448],
        [0.545, 0.184, 0.451],
        [0.719, 0.205, 0.424],
        [0.844, 0.222, 0.364],
      ],
      0.011,
      black,
      paint,
    );
    patch(
      [
        [0, 0.183, 0.287],
        [0.563, 0.18, 0.287],
        [0.71, 0.211, 0.268],
        [0.807, 0.243, 0.284],
      ],
      0.017,
      trim,
    );
    patch(
      [
        [0.53, 0.314, 0.33],
        [0.69, 0.317, 0.358],
        [0.791, 0.341, 0.358],
      ],
      0.02,
      0xb6071a,
      paint,
    );
    patch(
      [
        [0, 0.283, 0.295],
        [0.655, 0.283, 0.295],
        [0.795, 0.313, 0.33],
      ],
      0.022,
      steel,
      metal,
    );
  }
  plate(b, tail - 0.01, 0.62, tag);
  b.ball(tail + 0.046, 0.958, 0, 0.022, 0.057, 0.071, black, paint);
  b.face(tail + 0.023, 0.958, 0, 0.133, 0.111, 'unit-rs-h', 0xffffff, 0, 0, -PI / 2);
  b.face(tail + 0.021, 0.721, -0.451, 0.208, 0.047, 'unit-rs-vezel', ice, 0, 0, -PI / 2 - 0.098);
  b.face(tail + 0.008, 0.64, 0.458, 0.141, 0.055, 'unit-rs-script', ice, 0, 0, -PI / 2 + 0.095);
  b.face(tail + 0.009, 0.587, 0.456, 0.133, 0.032, 'unit-rs-hybrid', ice, 0, 0, -PI / 2 + 0.095);
  // The roof continues beyond the hatch glass, with the third stop lamp under the lip.
  const w = tuned ? 0.768 : 0.699;
  const spoiler = (t, a) => {
    const z = w * t;
    return [
      -1.414 + 0.086 * t * t + (tuned ? 0.246 : 0.162) * cos(a),
      1.464 - 0.036 * t * t + 0.024 * sin(a) - 0.012 * cos(a) + (tuned ? 0.077 : 0),
      z,
    ];
  };
  b.surface(22, 10, (u, v) => spoiler(2 * u - 1, 2 * PI * v), tuned ? trim : color, paint, '', true);
  for (const s of sides) {
    const [x, y, z] = spoiler(s, PI / 2);
    b.ball(x, y - 0.024, z, tuned ? 0.247 : 0.164, 0.025, 0.022, tuned ? trim : color, paint, -0.08);
    b.bar([-1.273, 1.417, s * 0.623], [-1.512, 1.407 + (tuned ? 0.09 : 0), s * 0.642], 0.032, ink);
  }
  b.box(-1.519, 1.43, 0, 0.042, 0.024, 0.417, 0x7b0811, paint);
  brake.box(-1.546, 1.43, 0, 0.024, 0.019, 0.408, 0xa9050b, lit);
}
function roofPoint(i, q) {
  const [x, y, w] = rails[i],
    k = 1 - q * q;
  return [
    x + k * (i < 3 ? -0.092 : i >= 10 ? 0.115 : 0),
    y + k * (i === 0 ? 0.016 : i === 13 ? -0.034 : 0.043),
    w * q,
  ];
}

function canopy(b, color, inside) {
  const pane = (i, j, c, key = '') =>
    b.surface(20, j - i, (u, v, k, l) => roofPoint(i + l, 2 * u - 1), c, key ? 0 : paint, key);
  pane(3, 10, color);
  if (!inside) {
    pane(0, 3, ice, 'panorama');
    pane(10, 13, ice, 'tint');
  } else {
    b.surface(
      12,
      7,
      (u, v, i, j) => {
        const [x, y, z] = roofPoint(j + 3, 2 * u - 1);
        return [x, y - (j === 7 ? 0.012 : 0.028), z];
      },
      trim,
      0,
      '',
      true,
    );
  }
  for (const i of [0, 3, 10, 13])
    b.tube(
      line(16, (t) => roofPoint(i, 2 * t - 1)),
      i === 13 ? 0.023 : 0.016,
      black,
    );
  b.tube(
    line(12, (t) => roofPoint(0, -0.03 + 0.68 * t)).map(([x, y, z]) => [x - 0.033, y + 0.028, z]),
    0.011,
    ink,
  );
  b.bar([-1.995, 1.122, -0.079], [-1.994, 1.139, 0.322], 0.014, black);
  b.box(-1.678, 1.013, 0, 0.559, 0.064, 1.52, trim);
  b.ball(-1.062, 1.529, 0, 0.107, 0.048, 0.03, color, paint, -0.14);
  for (const s of sides) {
    const roof = rails.map((_, i) => roofPoint(i, s));
    const base = rails.map(([x]) => deck(x, s * (station(x)[0] - shoulder), 0.001));
    const bottom = base.map(([x, y, z], i) => [
      x,
      y + [0, 0.014, 0.04, 0.047, 0.039, 0.033, 0.03, 0.028, 0.026, 0.021, 0.017, 0.016, 0.01, 0.003][i],
      z,
    ]);
    const top = roof.map(([x, y, z], i) => [
      x,
      y - [0.006, 0.012, 0.157, 0.119, 0.082, 0.059, 0.054, 0.056, 0.054, 0.053, 0.044, 0.042, 0.031, 0.003][i],
      z + 0.027 * s,
    ]);
    top[2] = bottom[2] = [-1.494, 1.171, 0.799 * s];
    const fill = (a, c, lo, hi, m, key = '') =>
      b.surface(
        hi - lo,
        2,
        (u, v, i) => a[lo + i].map((val, j) => mix(val, c[lo + i][j], v)),
        m,
        key ? 0 : paint,
        key,
        s < 0,
      );
    fill(base, bottom, 0, 13, color);
    fill(top, roof, 0, 13, color);
    fill(bottom, top, 0, 2, color);
    if (!inside) {
      fill(bottom, top, 2, 7, ice, 'panorama');
      fill(bottom, top, 7, 13, ice, 'tint');
    } else {
      fill(roof, top, 0, 13, trim);
      fill(top, bottom, 0, 2, trim);
      const inner = bottom.map(([x, y]) => [x, y - 0.035, 0.743 * s]);
      fill(bottom, inner, 1, 13, trim);
      fill(
        inner,
        inner.map(([x]) => [x, 0.382, s * 0.743]),
        1,
        13,
        black,
      );
      b.tube(top.slice(10), 0.034, trim);
    }
    b.tube(roof, 0.019, inside ? trim : color, paint, 8);
    b.tube(roof.slice(10), 0.026, inside ? trim : color, paint);
    b.tube(top.slice(2), 0.015, black, paint);
    b.tube(bottom.slice(2), 0.014, black, paint);
    for (const i of [3, 7]) {
      const w = i === 3 ? 0.027 : 0.054;
      for (const d of [-1, 1]) {
        const adjust = ([x, y, z]) => [x + w * d * 0.64, y, z + 0.005 * s];
        b.bar(adjust(bottom[i]), adjust(top[i]), w * 0.78, black, paint, 8);
      }
    }
    // Rear door latch recessed in the black upright, not in the door skin.
    b.bar([-1.315, 1.129, s * 0.828], [-1.305, 1.296, s * 0.709], 0.035, black, paint);
    b.bar([-1.308, 1.148, s * 0.833], [-1.304, 1.257, s * 0.763], 0.012, graphite, metal);
    b.tube(
      line(9, (t) => roofPoint(13, s * (0.07 + 0.819 * t))).map(([x, y, z]) => [x - 0.03, y + 0.023, z]),
      0.009,
      black,
    );
  }
}
function flank(b, s, color, inside) {
  const seam = (points) => {
    const edge = [];
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1],
        [q, h] = points[i],
        n = Math.ceil(Math.hypot(x - q, y - h) / 0.077);
      for (let j = 0; j < n; j++) edge.push(side(mix(x, q, j / n), mix(y, h, j / n), s, 0.004));
    }
    edge.push(side(...points.at(-1), s, 0.004));
    b.tube(edge, 0.0033, ink);
  };
  seam([
    [0.841, 1.032],
    [0.882, 0.843],
    [0.889, 0.435],
    [0.855, 0.326],
    [-0.844, 0.337],
    [-0.877, 0.47],
    [-0.934, 0.638],
    [-1.112, 0.8],
    [-1.306, 0.892],
    [-1.329, 1.074],
  ]);
  seam([
    [-0.244, 1.049],
    [-0.208, 0.93],
    [-0.198, 0.336],
  ]);
  seam([
    [-1.743, 1.083],
    [-1.812, 0.928],
    [-1.891, 0.833],
  ]);
  const pull = (t, d) => side(-0.041 + 0.218 * (t - 0.5), 0.947 + 0.005 * t, s, d);
  b.ball(...pull(0.5, 0.001), 0.137, 0.049, 0.009, trim, paint);
  b.tube(
    line(6, (t) => pull(t, 0.027 - 0.021 * (2 * t - 1) ** 4)),
    0.018,
    color,
    paint,
    9,
  );
  b.tube(
    line(5, (t) => side(-0.117 + 0.16 * t, 0.957, s, 0.043)),
    0.0035,
    steel,
    metal,
  );
  for (const a of [-axle, axle]) {
    b.tube(
      line(22, (t) => side(a - 0.461 * cos(PI * t), radius + 0.461 * sin(PI * t), s, 0.0025)),
      0.0037,
      color,
      paint,
    );
    for (const k of sides)
      b.surface(
        1,
        4,
        (u, v) => side(a + k * (arch + 0.044 * u), mix(0.178, radius, v), s, 0.011),
        trim,
        0,
        '',
        s !== k,
      );
  }
  for (const [x, q, l, h] of [
    [tail, -axle - arch, 0.36, 0.281],
    [-axle + arch, axle - arch, 0.299, 0.296],
    [axle + arch, nose, 0.268, 0.301],
  ]) {
    b.surface(
      16,
      3,
      (u, v) => side(mix(x, q, u), mix(0.175, mix(l, h, u), v), s, 0.014 + 0.012 * sin(v * PI)),
      ink,
      paint,
      '',
      s < 0,
    );
    b.tube(
      line(15, (t) => side(mix(x, q, t), mix(l, h, t) - 0.039, s, 0.029)),
      0.009,
      steel,
      metal,
    );
  }
  // Blend the black lower lip into the skirt at each bumper corner.
  for (const [x, start, low, high] of [
    [nose, 0.76, 0.343, 0.301],
    [tail, 0.765, 0.406, 0.36],
  ]) {
    b.surface(
      8,
      5,
      (u, v) => {
        const y = mix(0.177, mix(low, high, u), v);
        const z = mix(start, side(x, y, 1)[2] + 0.014, u);
        return end(x, y, s * z, 0.016 - 0.014 * u);
      },
      ink,
      paint,
      '',
      s === Math.sign(x),
    );
  }
  b.bar([0.697, 1.024, 0.803 * s], [0.574, 1.122, 0.942 * s], 0.035, black, paint);
  if (!inside) {
    b.ball(0.56, 1.143, 0.943 * s, 0.091, 0.071, 0.128, black, paint);
    b.ball(0.501, 1.138, 0.95 * s, 0.034, 0.052, 0.111, steel, metal);
    b.ball(0.624, 1.134, 0.962 * s, 0.026, 0.008, 0.103, ice, metal);
  }
}

function seats(b, inside) {
  const leather = 0x171a20,
    cloth = 0x30353e;
  b.box(-0.312, 0.326, 0, 2.55, 0.088, 1.553, black);
  b.box(-1.308, 0.837, 0, 0.221, 0.532, 1.476, leather, 0, '', null, 0, 0, 0.245);
  b.box(-1.027, 0.546, 0, 0.496, 0.128, 1.397, leather);
  if (inside) {
    b.ball(-1.026, 0.596, 0, 0.247, 0.056, 0.243, leather);
    for (const s of sides) {
      b.ball(-1.017, 0.583, s * 0.399, 0.287, 0.092, 0.287, leather);
      b.ball(-1.017, 0.613, s * 0.399, 0.257, 0.069, 0.185, cloth);
      b.ball(-1.208, 0.846, s * 0.399, 0.064, 0.262, 0.198, cloth, 0, 0.245);
      b.bar([-1.416, 1.029, s * 0.608], [-0.911, 0.582, s * 0.639], 0.028, black);
      for (const k of sides) {
        const z = s * 0.399 + k * 0.194;
        b.ball(-1.183, 0.839, z, 0.079, 0.255, 0.062, leather, 0, 0.245);
        b.bar([-1.154, 0.675, z], [-1.246, 1.037, z], 0.0032, red);
        b.bar([-0.849, 0.637, z], [-1.155, 0.642, z], 0.0032, red);
      }
    }
  }
  b.ball(-1.366, 1.131, 0, 0.083, 0.091, 0.128, trim);
  for (const s of sides) {
    const z = s * 0.382;
    b.ball(-1.38, 1.144, z, 0.089, 0.116, 0.145, trim);
    b.ball(0.016, 0.573, z, 0.289, 0.105, 0.226, leather);
    b.ball(0.042, 0.608, z, 0.249, 0.079, 0.164, cloth);
    b.ball(-0.252, 0.858, z, 0.11, 0.313, 0.231, leather, 0, 0.211);
    b.ball(-0.201, 0.867, z, 0.084, 0.245, 0.166, cloth, 0, 0.21);
    for (const k of sides) {
      b.ball(-0.171, 0.862, z + 0.161 * k, 0.103, 0.251, 0.057, leather, 0, 0.229);
      b.ball(0.02, 0.612, z + 0.174 * k, 0.249, 0.076, 0.071, leather);
      b.cylinder(-0.305, 1.151, z + 0.081 * k, 0.009, 0.126, steel, metal);
      if (inside)
        b.tube(
          [
            [0.253, 0.648, z + 0.141 * k],
            [0.102, 0.68, z + 0.144 * k],
            [-0.088, 0.673, z + 0.133 * k],
            [-0.079, 0.84, z + 0.146 * k],
            [-0.111, 0.964, z + 0.146 * k],
            [-0.172, 1.078, z + 0.141 * k],
          ],
          0.0028,
          0xbb141e,
        );
    }
    b.ball(-0.318, 1.258, z, 0.093, 0.134, 0.145, leather, 0, 0.08);
    if (!inside) continue;
    b.box(-0.339, 0.748, s * 0.78, 2.35, 0.57, 0.078, trim);
    b.box(-0.37, 0.886, s * 0.736, 2.27, 0.13, 0.047, black);
    b.bar([-0.995, 0.876, s * 0.706], [0.721, 0.876, s * 0.706], 0.006, 0xb91120, paint);
    b.box(0.427, 0.957, s * 0.724, 0.192, 0.057, 0.018, steel, metal);
    b.box(0.427, 0.955, s * 0.71, 0.172, 0.041, 0.012, black);
    b.bar([0.368, 0.948, s * 0.699], [0.496, 0.961, s * 0.699], 0.009, steel, metal);
    b.box(0.054, 0.723, s * 0.689, 0.613, 0.059, 0.114, leather);
    b.bar([0.216, 0.729, s * 0.662], [0.437, 0.828, s * 0.721], 0.036, black);
    b.bar([-0.171, 0.746, s * 0.631], [0.253, 0.746, s * 0.631], 0.0025, red);
    for (let j = 0; j < 4; j++) b.box(0.086 + j * 0.038, 0.755, s * 0.676, 0.03, 0.012, 0.035, graphite);
    b.cylinder(0.533, 0.568, s * 0.723, 0.095, 0.031, ink, 0, 1, 20, PI / 2);
  }
  if (inside) return;
  b.box(0.755, 0.921, 0, 0.424, 0.194, 1.532, trim);
  b.box(0.545, 1.066, 0, 0.038, 0.161, 0.261, ink);
  b.shape(new T.TorusGeometry(0.173, 0.018, 7, 32), 0.39, 0.972, 0.382, 1, 1, 1, black, 0, '', 0, PI / 2, -0.302);
}

export function vezelBody(b, brake, canvasMap, tag, color, inside, tuned) {
  shell(b, color);
  canopy(b, color, inside);
  for (const s of sides) flank(b, s, color, inside);
  front(b, tag);
  rear(b, brake, tag, color, tuned);
  seats(b, inside);
}

// Five split machined spokes on black 18-inch alloys.
export function vezelWheel(b) {
  const depth = 0.109,
    rim = 0.229;
  const polar = (r, t, d) => [r * cos(t), r * sin(t), depth + d];
  const disc = (d, r, h, c, m = 0) => b.cylinder(0, 0, depth + d, r, h, c, m, 1, 36, PI / 2);
  const ring = (d, r, w, c, m = 0) => b.shape(new T.TorusGeometry(r, w, 6, 36), 0, 0, depth + d, 1, 1, 1, c, m);
  disc(-depth, radius, 0.154, black);
  for (const s of sides) {
    ring((depth - 0.032) * s - depth, radius - 0.032, 0.032, trim);
    b.surface(1, 36, (u, v) => polar(mix(rim, 0.317, u), v * PI * 2, depth * (s - 1)), trim, 0, '', s < 0);
  }
  ring(0.001, 0.277, 0.002, graphite);
  ring(0.002, rim, 0.012, black, paint);
  ring(0.01, rim + 0.002, 0.004, steel, metal);
  disc(-0.039, rim, 0.014, ink);
  disc(-0.023, 0.17, 0.013, 0x747b84, metal);
  disc(-0.012, 0.082, 0.008, black);
  for (let i = 0; i < 5; i++) {
    const a = (2 * PI * i) / 5;
    for (const s of sides) {
      const blade = (u, v, d) => {
        const r = 0.043 + 0.19 * v;
        const angle = a + s * (0.225 + 0.123 * v + (0.49 - 0.32 * v) * (u - 0.5));
        return polar(r, angle, 0.026 - 0.019 * v + d);
      };
      b.surface(5, 5, (u, v) => blade(u, v, 0.005 * sin(PI * u)), black, paint, '', s > 0);
      b.surface(
        3,
        5,
        (u, v) => blade(0.083 + u * (0.66 - 0.22 * v), 0.093 + 0.902 * v, 0.009),
        0xb4bdc9,
        metal,
        '',
        s > 0,
      );
      b.bar(blade(0.12, 0.44, -0.011), polar(0.227, a + s * 0.077, 0.006), 0.011, trim, paint);
    }
    b.cylinder(...polar(0.046, a, 0.035), 0.009, 0.009, steel, metal, 1, 6, PI / 2);
  }
  disc(0.017, 0.062, 0.032, trim, paint);
  disc(0.033, 0.034, 0.008, black);
  b.face(0, 0, depth + 0.038, 0.043, 0.036, 'unit-rs-h', ice, 0);
  const wheel = b.build(new T.Group());
  wheel.userData.radius = radius;
  return wheel;
}

export function distantVezel(scene, b, color, tuned) {
  // Preserve the shallow roof, bright window line and dark hexagonal grille
  // when traffic swaps to the low-detail mesh.
  const xs = [tail, -1.94, -1.32, -0.7, 0.155, 0.898, 1.49, nose];
  const heights = [1.07, 1.098, 1.455, 1.529, 1.492, 1.034, 0.967, 0.85];
  const widths = [0.773, 0.792, 0.669, 0.674, 0.696, 0.827, 0.827, 0.778];
  for (const s of sides) {
    const at = (i, k) => {
      const x = xs[i],
        [w, h] = station(x);
      return [x, [0.188, h, heights[i]][k], s * [w - 0.052, w - 0.034, widths[i]][k]];
    };
    b.surface(7, 1, (u, v, i, j) => at(i, j), color, 0, '', s < 0);
    b.surface(4, 1, (u, v, i, j) => at(i + 1, j + 1), trim, 0, '', s < 0);
    for (const x of [-axle, axle]) b.cylinder(x, radius, s * 0.791, radius, 0.21, black, 0, 1, 12, PI / 2);
    b.box(nose + 0.004, 0.794, s * 0.632, 0.034, 0.074, 0.41, ice);
  }
  for (let i = 0; i < 7; i++) {
    b.surface(
      1,
      1,
      (u, v, k, j) => [xs[i + j], heights[i + j], widths[i + j] * (2 * k - 1)],
      i === 1 || i === 4 ? ink : color,
    );
  }
  b.box(nose - 0.02, 0.508, 0, 0.049, 0.675, 1.576, color);
  b.box(nose + 0.01, 0.665, 0, 0.032, 0.304, 0.967, black);
  b.box(nose + 0.017, 0.268, 0, 0.024, 0.172, 1.55, trim);
  b.box(tail + 0.013, 0.618, 0, 0.045, 0.896, 1.627, color);
  b.box(tail - 0.009, 0.938, 0, 0.031, 0.099, 1.591, red);
  b.box(tail - 0.007, 0.293, 0, 0.037, 0.219, 1.564, black);
  b.box(-1.398, 1.431, 0, tuned ? 0.478 : 0.307, 0.057, 1.355, tuned ? trim : color);
  const car = b.build(scene);
  car.userData.disposeGeometry = true;
  return car;
}
