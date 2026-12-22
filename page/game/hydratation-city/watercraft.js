// Local coordinates in metres. X runs from stern to bow, +Z is starboard.
import * as T from 'three';
import { Batch, person, canvasMap } from './models.js';
import { sea } from './shore.js';
import { waterNoise } from './landscape.js';

const paint = 2,
  chrome = 3,
  sides = [-1, 1],
  pi = Math.PI;
const white = 0xfaf9ef,
  dark = 0x151c26,
  graphite = 0x323d49,
  steel = 0xdfe7eb,
  navy = 0x082748,
  aqua = 0x00d6c5,
  orange = 0xff5a09,
  honey = 0xd28b52;
const { sin, cos, pow, abs } = Math;
const { lerp, clamp } = T.MathUtils;

// A non-metallic, clear-coated resin keeps the colour of the hull even
// when the whole side reflects bright water.
const gelcoat = new T.MeshPhysicalMaterial({
  vertexColors: true,
  roughness: 0.27,
  metalness: 0.064,
  clearcoat: 0.38,
  clearcoatRoughness: 0.16,
  envMapIntensity: 0.31,
});
const windscreen = new T.MeshStandardMaterial({
  color: 0x133a51,
  roughness: 0.17,
  metalness: 0.16,
  side: T.DoubleSide,
  depthWrite: false,
  transparent: true,
  opacity: 0.46,
  envMapIntensity: 0.44,
});

function rail(b, points, r, color = steel, mode = chrome) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  b.shape(new T.TubeGeometry(curve, points.length * 3, r, 8), 0, 0, 0, 1, 1, 1, color, mode);
}

// Loft a closed part through [x, bottom, top, half-beam, lateral offset]
// stations. The exponent controls the roundness of each cross-section.
function pod(b, stations, color, mode = paint, power = 0.56) {
  const radius = (a) => Math.sign(a) * pow(abs(a), power);
  const point = (i, v, r = 1) => {
    const [x, lo, hi, w, z = 0] = stations[i],
      a = 2 * pi * v;
    return [x, (lo + hi - (hi - lo) * r * radius(cos(a))) / 2, z + w * r * radius(sin(a))];
  };
  const end = stations.length - 1;
  b.surface(end, 20, (u, v, i) => point(i, v), color, mode);
  for (const i of [0, end]) b.surface(1, 20, (u, v) => point(i, v, u), color, mode, '', i === end);
}

// Each band follows the same transverse sections, so that the gelcoat,
// waterline, rub rail and inside of the cockpit meet along exact edges.
function hull(b, section, bands) {
  const steps = 40;
  const sections = Array.from({ length: steps + 1 }, (_, i) => section(i / steps));
  for (const side of sides) {
    bands.forEach(([color, mode = paint], j) => {
      const edge = (i, k) => {
        const [x, y, z] = sections[i][j + k];
        return [x, y, side * z];
      };
      b.surface(steps, 1, (u, v, i, k) => edge(i, k), color, mode, '', side < 0);
      // Close the transom back to the centreline.
      b.surface(
        1,
        1,
        (u, v, i, k) => {
          const [x, y, z] = edge(0, k);
          return [x, y, z * (1 - u)];
        },
        color,
        mode,
        '',
        side > 0,
      );
    });
  }
}

function cruiserSection(t) {
  const x = -2.51 + 5.8 * t;
  const w = 1.2 * (1 - 0.095 * pow(1 - t, 6) - pow(t, 4.65));
  const rim = 0.72 + 0.25 * t * t - 0.19 * pow(1 - t, 7);
  const chine = 0.04 + 0.52 * pow(t, 5);
  const rake = 0.19 + 0.53 * pow(t, 5);
  const stripe = 0.141 + 0.111 * sin(pi * t) + 0.522 * pow(t, 4);
  const inner = w * 0.844;
  const floorX = Math.min(x, 0.97);
  return [
    [x - rake * 1.46 * t, -0.51 + 0.91 * pow(t, 4), 0],
    [x - rake * t, chine - 0.06, w * 0.88],
    [x - rake * t, chine, w * 0.93],
    [x - rake * t * 0.89, chine + 0.062, w * 0.935],
    [x - rake * t * 0.6, stripe, w * 0.955],
    [x - rake * t * 0.5, stripe + 0.046, w * 0.96],
    [x - rake * t * 0.28, stripe + 0.146 + 0.108 * pow(1 - t, 3), w * 0.978],
    [x - 0.109 * t, rim - 0.103, w * 0.998],
    [x - 0.044 * t, rim - 0.042, w],
    [x, rim, w * 1.012],
    [x, rim + 0.041, w * 1.006],
    [x, rim + 0.071, w * 0.986],
    [x, rim + 0.095, inner],
    [floorX, t > 0.6 ? 0.83 : rim + 0.028, inner * 0.98],
    [floorX, 0.19, inner * 0.92],
    [floorX, 0.18, 0],
  ];
}

function foredeck(b) {
  const at = (t, f) => {
    const [x, y, z] = cruiserSection(t)[12];
    return [x, y + z * 0.059 * (1 - f * f), z * f];
  };
  for (const s of sides) {
    const bands = [[1, white], [0.63, aqua], [0.55, white], [0.51, navy], [0.06, white], [0]];
    for (let i = 0; i < bands.length - 1; i++)
      b.surface(
        16,
        3,
        (u, v) => at(0.6 + 0.4 * u, s * lerp(bands[i][0], bands[i + 1][0], v)),
        bands[i][1],
        paint,
        '',
        s < 0,
      );
    const tops = [];
    for (const t of [0.56, 0.63, 0.72, 0.8, 0.88, 0.934, 0.961]) {
      const [x, y, z] = cruiserSection(t)[11];
      const base = [x, y, s * z * 0.947],
        top = [x - 0.065, y + 0.154, s * z * 0.957];
      if (t === 0.56 || t === 0.961) tops.push(base);
      else {
        tops.push(top);
        if (t !== 0.63 && t !== 0.88) {
          b.bar(base, top, 0.014, steel, chrome);
          b.cylinder(...base, 0.033, 0.027, steel, chrome);
        }
      }
    }
    rail(b, tops, 0.016);
    for (const t of [0.086, 0.48, 0.84]) {
      const [x, y, z] = cruiserSection(t)[11],
        pos = s * (z - 0.066);
      for (const d of [-0.045, 0.045]) b.cylinder(x + d, y + 0.046, pos, 0.018, 0.061, steel, chrome);
      b.bar([x - 0.102, y + 0.076, pos], [x + 0.102, y + 0.076, pos], 0.017, steel, chrome);
    }
    const [x, y, z] = cruiserSection(0.91)[11];
    b.ball(x, y + 0.031, s * z, 0.088, 0.038, 0.045, dark);
    b.ball(x, y + 0.04, s * (z + 0.014), 0.069, 0.032, 0.039, s < 0 ? 0xff2b16 : 0x21ff9c, 1);
  }
  // The windscreen curves around the helm and runs down into the gunwales.
  const glass = (u, v) => {
    const a = (u - 0.5) * pi * 1.19,
      h = cos(a * 0.8);
    return [
      0.115 + (1.179 - 0.41 * v) * cos(a) - v * 0.175,
      0.868 + 0.105 * cos(a) + v * (0.134 + 0.265 * h),
      (1.017 - 0.065 * v) * sin(a),
    ];
  };
  b.surface(42, 4, glass, white, 0, 'tint');
  for (const v of [0, 1]) {
    const path = Array.from({ length: 22 }, (_, i) => glass(i / 21, v));
    rail(b, path, v ? 0.023 : 0.038, dark, paint);
    if (v)
      rail(
        b,
        path.map(([x, y, z]) => [x, y + 0.016, z]),
        0.012,
      );
  }
  for (const u of [0, 0.25, 0.5, 0.75, 1]) b.bar(glass(u, 0), glass(u, 1), 0.019, steel, chrome);
}

// Same 0–120 km/h dial for both craft. Only the pointer rotates.
const sweep = 2.38;
function speedometer(b, jet) {
  const face = canvasMap('marineDial', 256, 256, (ctx) => {
    ctx.fillStyle = '#101d2b';
    ctx.fillRect(0, 0, 256, 256);
    ctx.translate(128, 128);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 21px sans-serif';
    for (let j = 0; j <= 24; j++) {
      const a = sweep * (j / 12 - 1);
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = j > 20 ? '#ff6337' : '#69efe2';
      ctx.fillRect(-2, -120, 4, j % 4 ? 10 : 21);
      ctx.restore();
      ctx.fillStyle = '#fff';
      if (!(j % 4)) ctx.fillText(j * 5, 78 * sin(a), -78 * cos(a));
    }
    ctx.font = '16px sans-serif';
    ctx.fillText('km/h', 0, 51);
  });
  const center = jet ? [0.538, 1.119, 0] : [0.604, 1.187, 0.48];
  const r = 0.081;
  const tilt = 0.51;
  const mount = new T.Group();
  mount.position.set(...center);
  mount.rotation.set(-tilt, -pi / 2, 0, 'YXZ');
  b.cylinder(
    center[0] + 0.037,
    center[1] - 0.025,
    center[2],
    r * 1.125,
    0.085,
    steel,
    chrome,
    1,
    32,
    0,
    pi / 2 - tilt,
  );
  b.shape(new T.CircleGeometry(r, 32), ...center, 1, 1, 1, white, 1, face, mount.quaternion);
  const pointer = new Batch();
  pointer.bar([0, -0.017, 0.005], [0, 0.068, 0.005], 0.0035, 0xff5927, 1);
  pointer.ball(0, 0, 0.008, 0.011, 0.011, 0.005, 0xd0e6da, 1);
  const needle = pointer.build(mount);
  return { mount, needle };
}

function helm(b) {
  // Moulded dash, glove compartment, instruments and the wheel tilted up
  // towards the driver, with the grip at the height of the palms.
  pod(
    b,
    [
      [0.52, 0.7, 0.84, 0.84],
      [0.62, 0.48, 0.985, 0.95],
      [0.85, 0.21, 1.012, 0.983],
      [1.09, 0.19, 1, 0.955],
      [1.33, 0.2, 0.93, 0.887],
    ],
    white,
  );
  pod(
    b,
    [
      [0.493, 0.855, 0.892, 0.77],
      [0.546, 0.79, 0.957, 0.9],
      [0.69, 0.79, 1.018, 0.935],
      [1.08, 0.945, 1.019, 0.81],
    ],
    navy,
    0,
  );
  b.bar([0.46, 0.891, -0.735], [0.46, 0.891, -0.265], 0.025, steel, chrome);
  b.ball(0.686, 0.99, 0.486, 0.216, 0.136, 0.384, graphite);
  pod(
    b,
    [
      [0.562, 0.948, 1.098, 0.13, 0.48],
      [0.642, 0.937, 1.184, 0.158, 0.48],
      [0.7, 0.91, 1.252, 0.154, 0.48],
      [0.824, 0.914, 1.107, 0.12, 0.48],
    ],
    graphite,
    0,
  );
  for (const d of [-0.211, 0.211]) {
    const z = 0.48 + d,
      r = 0.068;
    b.cylinder(0.481, 1.012, z, r, 0.08, steel, chrome, 1, 20, 0, pi / 2);
    b.cylinder(0.438, 1.012, z, r * 0.86, 0.009, 0x0d2031, 0, 1, 20, 0, pi / 2);
    b.bar([0.427, 1.012, z], [0.427, 1.012 + r * 0.56, z - r * 0.32], 0.006, orange, 1);
    for (let j = 0; j < 9; j++) {
      const a = 2.35 - j * 0.59;
      b.ball(0.426, 1.012 + r * 0.7 * cos(a), z + r * 0.7 * sin(a), 0.004, 0.005, 0.005, white, 1);
    }
  }
  const hub = [0.394, 0.95, 0.48];
  b.bar([0.58, 0.882, 0.48], hub, 0.062, dark);
  b.shape(new T.TorusGeometry(0.183, 0.021, 8, 36), ...hub, 1, 1, 1, dark, 0, '', 0, pi / 2, -0.41);
  for (const a of [0, pi, 1.5 * pi])
    b.bar(
      hub,
      [hub[0] + 0.072 * sin(a), hub[1] + 0.168 * sin(a), 0.48 + 0.183 * cos(a)],
      0.017,
      steel,
      chrome,
    );
  b.ball(...hub, 0.047, 0.061, 0.061, steel, chrome);
  b.ball(0.364, 0.982, 0.48, 0.03, 0.043, 0.043, dark);
  b.bar([0.35, 0.71, 0.867], [0.293, 0.88, 0.867], 0.018, steel, chrome);
  b.ball(0.293, 0.88, 0.867, 0.05, 0.039, 0.033, dark);
}

function cabin(b) {
  for (let i = -8; i <= 8; i++)
    b.box(-0.667, 0.218, i * 0.102, 3.34, 0.032, 0.097, i % 2 ? 0xc99363 : 0xba7950);
  for (const s of sides) {
    const z = 0.48 * s;
    b.cylinder(-0.16, 0.408, z, 0.082, 0.35, steel, chrome);
    b.cylinder(-0.16, 0.252, z, 0.195, 0.038, graphite);
    // Wrap-around buckets with two-tone bolsters and a piped back.
    pod(
      b,
      [
        [-0.433, 0.52, 0.602, 0.274],
        [-0.365, 0.491, 0.669, 0.34],
        [0.062, 0.5, 0.701, 0.337],
        [0.193, 0.559, 0.695, 0.31],
        [0.22, 0.61, 0.664, 0.26],
      ].map((a) => [...a, z]),
      white,
      0,
    );
    pod(
      b,
      [
        [-0.356, 0.64, 0.679, 0.2],
        [0.066, 0.64, 0.717, 0.23],
        [0.201, 0.623, 0.71, 0.202],
      ].map((a) => [...a, z]),
      honey,
      0,
    );
    const back = (a, v, offset = 0) => [
      -0.158 - (0.26 + offset + 0.072 * v) * cos(a),
      0.57 + v * (0.442 + 0.146 * cos(a)),
      z + (0.318 + offset - 0.064 * v) * sin(a),
    ];
    for (const [lo, hi, color] of [
      [0, 0.18, navy],
      [0.18, 0.23, aqua],
      [0.23, 0.87, white],
      [0.87, 1, honey],
    ]) {
      b.surface(20, 3, (u, v) => back((u - 0.5) * pi * 0.94, lerp(lo, hi, v)), color);
    }
    b.surface(20, 4, (u, v) => back((u - 0.5) * pi * 0.94, v, -0.084), honey, 0, '', true);
    const edge = (v) => Array.from({ length: 11 }, (_, i) => back((i / 10 - 0.5) * pi * 0.94, v, -0.04));
    rail(b, edge(1), 0.051, white, 0);
    for (const a of [-1.477, 1.477]) b.bar(back(a, 0, -0.04), back(a, 1, -0.04), 0.045, white);
    b.bar([-0.45, 0.935, z - 0.132], [-0.45, 0.935, z + 0.132], 0.016, steel, chrome);
    // Padded side panels, rear lounge, and recessed cup holders.
    pod(
      b,
      [
        [-2.1, 0.46, 0.64, 0.075],
        [-1.68, 0.46, 0.735, 0.123],
        [-0.62, 0.56, 0.775, 0.13],
        [0.8, 0.535, 0.824, 0.12],
      ].map((a) => [...a, s * 0.967]),
      white,
      0,
    );
    for (const x of [-1.22, -0.02]) {
      b.cylinder(x, 0.84, s * 1.075, 0.061, 0.021, steel, chrome, 1, 18);
      b.cylinder(x, 0.852, s * 1.075, 0.047, 0.01, dark);
    }
    pod(
      b,
      [
        [-1.89, 0.49, 0.607, 0.394],
        [-1.745, 0.49, 0.691, 0.444],
        [-1.183, 0.51, 0.688, 0.445],
        [-1.111, 0.553, 0.648, 0.418],
      ].map((a) => [...a, s * 0.45]),
      honey,
      0,
    );
    pod(
      b,
      [
        [-2.049, 0.53, 0.93, 0.406],
        [-1.931, 0.523, 1.004, 0.46],
        [-1.758, 0.526, 0.996, 0.454],
        [-1.672, 0.595, 0.844, 0.409],
      ].map((a) => [...a, s * 0.45]),
      white,
      0,
    );
    b.ball(-1.706, 0.822, s * 0.45, 0.074, 0.148, 0.374, honey, 0, -0.23);
  }
  pod(
    b,
    [
      [-2.36, 0.2, 0.714, 1.01],
      [-2.096, 0.216, 0.726, 1.063],
      [-1.831, 0.22, 0.854, 0.964],
      [-1.153, 0.22, 0.542, 0.904],
    ],
    white,
  );
  helm(b);
}

function stern(b) {
  // Split swim step, planked pads, handles and a folding ladder.
  for (const s of sides) {
    const z = s * 0.719;
    for (let i = 0; i < 6; i++) {
      const x = -2.358 + 0.052 * i;
      b.box(x, 0.721 + i * 0.003, s * 0.545, 0.049, 0.024, 0.798, i % 2 ? 0xc78d55 : 0xda9f63);
    }
    pod(
      b,
      [
        [-3.049, 0.245, 0.325, 0.19],
        [-3, 0.182, 0.375, 0.31],
        [-2.869, 0.149, 0.395, 0.365],
        [-2.31, 0.147, 0.398, 0.37],
      ].map((a) => [...a, z]),
      white,
    );
    for (let j = -3; j <= 3; j++) {
      const x = -2.983 + 0.01 * j * j;
      b.box((x - 2.514) / 2, 0.396, z + j * 0.085, -2.514 - x, 0.016, 0.079, j % 2 ? 0xc58951 : 0xd49860);
    }
    rail(
      b,
      [
        [-2.541, 0.426, z - 0.16],
        [-2.608, 0.465, z - 0.12],
        [-2.608, 0.465, z + 0.12],
        [-2.541, 0.426, z + 0.16],
      ],
      0.017,
    );
    b.ball(-2.51, 0.364, z, 0.041, 0.057, 0.168, steel, chrome);
    b.ball(-2.539, 0.366, z, 0.02, 0.036, 0.126, 0xff4125, 1);
    for (let i = 0; i < 3; i++)
      b.bar([-2.284 + 0.078 * i, 0.352, s * 1.112], [-2.15 + 0.078 * i, 0.469, s * 1.137], 0.018, dark);
  }
  for (const z of [-0.888, -0.557])
    rail(
      b,
      [
        [-2.732, 0.412, z],
        [-2.812, 0.448, z],
        [-3.017, 0.428, z],
        [-3.077, 0.368, z],
        [-3.077, 0.136, z],
      ],
      0.016,
    );
  for (const y of [0.19, 0.304]) b.bar([-3.077, y, -0.888], [-3.077, y, -0.557], 0.024, graphite);
  // Lower unit, tilt struts and the cowling with a recessed ventilation grille.
  pod(
    b,
    [
      [-3.211, -0.38, 0.36, 0.079],
      [-3.074, -0.39, 0.614, 0.203],
      [-2.84, -0.39, 0.604, 0.186],
      [-2.644, 0.145, 0.496, 0.142],
    ],
    graphite,
  );
  for (const s of sides) b.bar([-2.473, 0.26, 0.229 * s], [-2.854, 0.513, 0.171 * s], 0.071, steel, chrome);
  pod(
    b,
    [
      [-3.306, 0.554, 0.89, 0.165],
      [-3.257, 0.446, 1.026, 0.265],
      [-3.132, 0.421, 1.118, 0.32],
      [-2.864, 0.433, 1.106, 0.343],
      [-2.664, 0.457, 1.028, 0.32],
      [-2.607, 0.54, 0.893, 0.223],
    ],
    dark,
  );
  pod(
    b,
    [
      [-3.321, 0.582, 0.707, 0.183],
      [-3.268, 0.547, 0.72, 0.278],
      [-3.145, 0.524, 0.679, 0.334],
      [-2.82, 0.555, 0.681, 0.354],
      [-2.617, 0.641, 0.783, 0.281],
    ],
    aqua,
    paint,
    0.35,
  );
  for (let i = 0; i < 4; i++)
    b.bar([-3.32, 0.751 + 0.037 * i, -0.157], [-3.32, 0.751 + 0.037 * i, 0.157], 0.011, graphite);
  for (const s of sides) {
    b.bar([-3.342, 0.673, s * 0.127], [-3.342, 0.602, 0], 0.014, steel, chrome);
    b.bar([-3.191, 1.082, s * 0.147], [-2.708, 1.054, s * 0.142], 0.013, graphite);
  }
}

function cruiser(b) {
  hull(b, cruiserSection, [
    [navy],
    [white],
    [aqua],
    [navy],
    [white],
    [aqua],
    [navy],
    [white],
    [dark, 0],
    [steel, chrome],
    [white],
    [white],
    [white],
    [white],
    [graphite, 0],
  ]);
  foredeck(b);
  cabin(b);
  stern(b);
}

function skiSection(t) {
  const x = -1.523 + 3.24 * t;
  const w = 0.612 * (1 - 0.2 * pow(1 - t, 9) - pow(t, 5.3));
  const lift = pow(t, 3.8);
  const rim = 0.214 + 0.358 * lift;
  const rake = 0.391 * lift;
  return [
    [x - rake, -0.338 + 0.625 * lift, 0],
    [x - rake, -0.032 + 0.326 * lift, w * 0.813],
    [x - rake * 0.811, 0.039 + 0.315 * lift, w * 0.895],
    [x - rake * 0.45, rim - 0.107, w * 0.962],
    [x - 0.043 * t, rim - 0.064, w],
    [x, rim - 0.014, w * 1.009],
    [x, rim + 0.023, w * 1.008],
    [x, rim + 0.054, w * 0.97],
    [x, rim + 0.058 + 0.074 * lift, w * 0.863],
    [x, rim + 0.026 + 0.07 * lift, w * 0.786],
    [x, rim + 0.023 + 0.074 * lift, 0],
  ];
}

function jetSki(b) {
  hull(b, skiSection, [
    [dark],
    [graphite],
    [dark],
    [white],
    [orange],
    [dark, 0],
    [graphite, 0],
    [orange],
    [orange],
    [dark, 0],
  ]);
  // Pump tunnel, nozzle, aft boarding mat, EVA footwells and tow ring.
  for (const [x, r, c] of [
    [-1.529, 0.135, graphite],
    [-1.57, 0.102, steel],
    [-1.582, 0.085, dark],
  ])
    b.cylinder(x, 0.099, 0, r, 0.08, c, c === steel ? chrome : 0, 0.96, 22, 0, pi / 2);
  b.shape(new T.TorusGeometry(0.056, 0.013, 7, 18), -1.516, 0.233, 0, 1, 1, 1, steel, chrome);
  for (let i = 0; i < 5; i++)
    b.bar([-1.49 + i * 0.068, 0.25, -0.356], [-1.49 + i * 0.068, 0.25, 0.356], 0.015, graphite);
  for (const s of sides) {
    for (let i = 0; i < 15; i++) {
      const x = -1.125 + i * 0.093;
      b.bar(
        [x, 0.249 + 0.016 * pow(x + 1.13, 3), s * 0.22],
        [x - 0.051, 0.254 + 0.017 * pow(x + 1.13, 3), s * 0.441],
        0.014,
        graphite,
      );
    }
    rail(
      b,
      [
        [-1.25, 0.24, s * 0.427],
        [-0.95, 0.27, s * 0.482],
        [0.21, 0.33, s * 0.49],
        [0.55, 0.442, s * 0.476],
      ],
      0.035,
      dark,
      0,
    );
  }
  // Seat pedestal and stepped saddle with a contrasting welt.
  pod(
    b,
    [
      [-1.188, 0.227, 0.34, 0.181],
      [-1.039, 0.198, 0.536, 0.292],
      [-0.853, 0.22, 0.62, 0.301],
      [-0.473, 0.225, 0.598, 0.214],
      [0.148, 0.222, 0.612, 0.161],
      [0.63, 0.293, 0.778, 0.294],
    ],
    orange,
  );
  pod(
    b,
    [
      [-1.181, 0.402, 0.487, 0.173],
      [-1.074, 0.428, 0.621, 0.25],
      [-0.866, 0.487, 0.704, 0.278],
      [-0.561, 0.517, 0.69, 0.219],
      [-0.333, 0.484, 0.62, 0.189],
      [0.094, 0.527, 0.633, 0.16],
      [0.37, 0.524, 0.785, 0.192],
    ],
    graphite,
    0,
  );
  pod(
    b,
    [
      [-1.117, 0.532, 0.613, 0.179],
      [-1.027, 0.539, 0.725, 0.266],
      [-0.844, 0.57, 0.793, 0.283],
      [-0.62, 0.598, 0.773, 0.257],
      [-0.482, 0.569, 0.711, 0.221],
      [-0.318, 0.574, 0.687, 0.184],
      [-0.057, 0.582, 0.701, 0.159],
      [0.167, 0.594, 0.758, 0.175],
      [0.341, 0.618, 0.881, 0.166],
    ],
    dark,
    0,
  );
  for (const s of sides) {
    rail(
      b,
      [
        [-1.1, 0.572, s * 0.2],
        [-0.842, 0.641, s * 0.285],
        [-0.626, 0.656, s * 0.261],
        [-0.33, 0.605, s * 0.188],
        [0.038, 0.63, s * 0.165],
        [0.228, 0.682, s * 0.177],
      ],
      0.011,
      orange,
      0,
    );
    rail(
      b,
      [
        [-0.689, 0.503, s * 0.241],
        [-0.752, 0.568, s * 0.315],
        [-0.964, 0.571, s * 0.337],
        [-1.213, 0.515, s * 0.218],
        [-1.232, 0.509, 0],
      ],
      0.027,
      dark,
    );
  }
  // Double topstitch and a textured passenger pad on the saddle.
  for (const s of sides) {
    rail(
      b,
      [
        [-1.064, 0.702, s * 0.141],
        [-0.855, 0.789, s * 0.179],
        [-0.633, 0.766, s * 0.16],
        [-0.47, 0.707, s * 0.133],
        [-0.281, 0.687, s * 0.11],
        [0.028, 0.719, s * 0.1],
      ],
      0.005,
      0xbba899,
      0,
    );
  }
  for (let j = 0; j < 5; j++) {
    const x = -0.942 + j * 0.059;
    const y = j < 2 ? 0.794 + 0.39 * (x + 0.844) : 0.794 - 0.09 * (x + 0.844);
    b.bar([x, y, -0.134], [x, y, 0.134], 0.008, 0x262f3b);
  }
  // A high centre hood between two swept, flared sponsons.
  pod(
    b,
    [
      [0.126, 0.308, 0.689, 0.143],
      [0.3, 0.269, 0.874, 0.248],
      [0.527, 0.313, 0.955, 0.341],
      [0.746, 0.358, 0.939, 0.414],
      [1.019, 0.441, 0.869, 0.411],
      [1.463, 0.564, 0.755, 0.237],
      [1.661, 0.611, 0.695, 0.081],
      [1.716, 0.623, 0.67, 0.004],
    ],
    orange,
  );
  pod(
    b,
    [
      [0.309, 0.737, 0.878, 0.205],
      [0.491, 0.78, 0.974, 0.264],
      [0.75, 0.837, 0.987, 0.245],
      [1.07, 0.79, 0.896, 0.214],
      [1.48, 0.694, 0.766, 0.06],
    ],
    graphite,
  );
  for (const s of sides) {
    const flank = (sections, color) =>
      pod(
        b,
        sections.map(([x, lo, hi, inset, width]) => [x, lo, hi, width, s * inset]),
        color,
      );
    flank(
      [
        [-0.023, 0.268, 0.325, 0.216, 0.036],
        [0.248, 0.275, 0.537, 0.294, 0.094],
        [0.61, 0.309, 0.814, 0.369, 0.143],
        [0.832, 0.352, 0.842, 0.377, 0.144],
        [1.273, 0.482, 0.749, 0.299, 0.091],
        [1.594, 0.644, 0.7, 0.086, 0.044],
      ],
      dark,
    );
    // Swept slash below the air intake.
    const accent = [
      [0.124, 0.299, 0.358, 0.353],
      [0.377, 0.334, 0.409, 0.48],
      [0.64, 0.39, 0.461, 0.532],
      [0.83, 0.433, 0.516, 0.539],
      [1.06, 0.512, 0.59, 0.478],
      [1.27, 0.613, 0.65, 0.404],
      [1.421, 0.68, 0.694, 0.295],
    ];
    b.surface(
      accent.length - 1,
      1,
      (u, v, i) => {
        const [x, lo, hi, z] = accent[i];
        return [x, lerp(lo, hi, v), s * (z + 0.004 * v)];
      },
      white,
      0,
      '',
      s < 0,
    );
    flank(
      [
        [0.097, 0.349, 0.388, 0.27, 0.036],
        [0.397, 0.525, 0.626, 0.411, 0.071],
        [0.638, 0.685, 0.815, 0.449, 0.076],
        [0.777, 0.706, 0.871, 0.429, 0.096],
        [1.09, 0.644, 0.823, 0.348, 0.101],
        [1.468, 0.647, 0.756, 0.205, 0.06],
        [1.662, 0.623, 0.704, 0.054, 0.028],
      ],
      orange,
    );
    for (let i = 0; i < 3; i++)
      b.bar(
        [0.531 + i * 0.089, 0.502 + 0.027 * i, s * 0.526],
        [0.625 + i * 0.089, 0.655 + 0.026 * i, s * 0.526],
        0.019,
        graphite,
      );
    rail(
      b,
      [
        [0.876, 0.974, s * 0.127],
        [1.071, 0.894, s * 0.113],
        [1.329, 0.816, s * 0.056],
      ],
      0.009,
      orange,
      0,
    );
    // Mirrors and swept-back rubber grips.
    b.bar([0.634, 0.826, s * 0.292], [0.513, 0.92, s * 0.425], 0.028, dark);
    b.ball(0.502, 0.924, s * 0.43, 0.061, 0.056, 0.104, dark, paint);
    b.ball(0.462, 0.93, s * 0.434, 0.042, 0.044, 0.085, steel, chrome);
    rail(
      b,
      [
        [0.398, 1.024, 0],
        [0.395, 1.039, s * 0.151],
        [0.315, 1.059, s * 0.277],
        [0.256, 1.057, s * 0.384],
      ],
      0.02,
    );
    b.bar([0.327, 1.055, s * 0.248], [0.254, 1.055, s * 0.387], 0.034, dark, 0, 12);
    b.bar([0.322, 1.055, s * 0.251], [0.337, 1.055, s * 0.23], 0.044, orange);
    b.bar([0.251, 1.055, s * 0.389], [0.258, 1.055, s * 0.377], 0.038, steel, chrome);
  }
  b.bar([0.536, 0.735, 0], [0.396, 1.025, 0], 0.077, dark);
  b.ball(0.391, 1.019, 0, 0.069, 0.05, 0.155, graphite);
  pod(
    b,
    [
      [0.514, 0.921, 1.04, 0.141],
      [0.654, 0.921, 1.188, 0.19],
      [0.821, 0.938, 1.012, 0.142],
    ],
    dark,
  );
  b.surface(
    16,
    3,
    (u, v) => [
      0.714 + 0.182 * sin(u * pi) - 0.182 * v,
      0.96 + v * (0.202 + 0.104 * sin(u * pi)),
      (0.5 - u) * (0.568 - 0.111 * v),
    ],
    white,
    0,
    'tint',
  );
}

// A single tapered strip at water level. Bend the older part of the trail
// independently of the banking hull. Reuse the river's filtered noise.
function wakeSheet() {
  const geometry = new T.PlaneGeometry(18, 2, 24, 1).rotateX(-pi / 2).translate(-7.25, 0, 0);
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      noiseMap: { value: waterNoise() },
      clock: { value: 0 },
      power: { value: 0 },
      daylight: { value: 1 },
      turn: { value: 0 },
    },
    vertexShader: `
      uniform float turn;
      varying vec2 trail;
      void main(){
        float d=1.75-position.x;
        float side=position.z*(1.22+.51*d);
        trail=vec2(d,side);
        vec3 p=vec3(position.x,0.,side+turn*.032*d*d);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform sampler2D noiseMap;
      uniform float clock,power,daylight;
      varying vec2 trail;
      void main(){
        float d=trail.x;
        vec2 uv=vec2(d-clock*(3.+power*5.),trail.y);
        vec2 flow=texture2D(noiseMap,uv*vec2(.009,.019)).rg-.5;
        vec2 spots=texture2D(noiseMap,(uv+.55*flow)*vec2(.044,.076)).rg;
        float foam=texture2D(noiseMap,(uv+.11*spots)*.16).r;
        float z=abs(trail.y+.24*flow.x+.09*(spots.x-.5));
        float crest=z-(.37+.295*d);
        float edge=exp(-abs(crest)/(.077+.046*d));
        float wash=exp(-abs(crest+.12+.122*d)/(.21+.085*d));
        float jet=smoothstep(3.45,4.96,d)*exp(-z/max(.17,.183*d-.48));
        float grain=clamp(.21+.57*spots.y+.55*foam+.42*flow.y,0.,1.);
        float coverage=(1.58*edge+.54*wash+1.67*jet)*grain;
        float fade=smoothstep(.09,1.46,d)*(1.-smoothstep(.28,1.,d/(5.+13.*power)));
        float alpha=fade*smoothstep(.0,.21,power)*min(.94,coverage);
        vec3 color=mix(vec3(.24,.72,.74),vec3(.99,1.,1.),grain)*(.105+.967*daylight);
        gl_FragColor=vec4(color,alpha);
        #include <colorspace_fragment>
      }`,
  });
  return new T.Mesh(geometry, material);
}

export function watercraft(scene, boat, players) {
  const { jet, crew } = boat;
  const root = new T.Group();
  scene.add(root);
  const b = new Batch();
  if (jet) jetSki(b);
  else cruiser(b);
  const { mount, needle } = speedometer(b, jet);
  const body = b.build(root);
  for (const mesh of body.children) {
    const finish = mesh.material.userData.cityFinish;
    if (finish === 'paint') mesh.material = gelcoat;
    if (finish === 'tint') mesh.material = windscreen;
  }
  body.add(mount);
  const riders = crew.map((id, i) => {
    const rider = person(
      body,
      i + 2,
      [navy, 0x44726c, 0x557b98, 0x805468][i],
      null,
      false,
      false,
      jet ? 'jet' : i ? 'crew' : 'helm',
      players?.[id]?.hair,
      players?.[id]?.clothes,
    );
    if (jet) rider.position.set(-0.26, 0.765, 0);
    else rider.position.set(i < 2 ? -0.128 : -1.463, i < 2 ? 0.786 : 0.764, (i % 2 ? -1 : 1) * 0.48);
    return rider;
  });
  const wake = wakeSheet();
  wake.scale.setScalar(jet ? 0.53 : 1);
  root.add(wake);
  Object.assign(root.userData, {
    coastal: true,
    jet,
    body,
    riders,
    wake,
    needle,
    turn: 0,
    localMaterials: [wake.material],
  });
  return root;
}

export function updateCraft(root, boat, time, dt, day, eye) {
  const state = root.userData;
  const { body, jet, riders, wake } = state;
  for (let i = 0; i < riders.length; i++) riders[i].visible = i !== eye;
  const speed = clamp(boat.v / (jet ? 24 : 32), -1, 1);
  state.needle.rotation.z = sweep * (1 - (abs(boat.v) * 3.6) / 60);
  const yaw = -root.rotation.y;
  const rate = (yaw - (state.heading ?? yaw)) / Math.max(0.001, dt);
  state.heading = yaw;
  state.turn = lerp(state.turn, clamp(rate / (jet ? 1.65 : 1.04), -1, 1), 1 - Math.exp(-dt * 6));
  body.rotation.x = state.turn * speed * (jet ? 0.38 : 0.157) + 0.012 * sin(time * 1.72);
  body.rotation.z = 0.013 * sin(time * 2.16) + speed * (jet ? 0.101 : 0.063);
  // Planing lift keeps the aft deck above the foam as the bow rises.
  body.position.y = Math.max(0, speed) * ((jet ? 0.074 : 0.046) + 0.061 * abs(state.turn));
  wake.visible = abs(boat.v) > 0.45;
  if (wake.visible) {
    wake.position.y = sea + 0.028 - root.position.y;
    wake.rotation.y = boat.v < 0 ? pi : 0;
    const { clock, power, daylight, turn } = wake.material.uniforms;
    clock.value = time;
    power.value = abs(speed);
    daylight.value = day;
    turn.value = state.turn;
  }
}
