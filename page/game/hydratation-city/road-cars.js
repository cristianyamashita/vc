// The street fleet uses common panel tooling. Each body has its own axles,
// overhangs, sill heights, roof sections and transverse hood profile.
import * as T from 'three';
import { sportsModels } from './sports-cars.js';
import { hilux, distantHilux } from './hilux.js';
import { bodyPanels } from './body-panels.js';
import { trim as pad } from './transport-detail.js';
const { PI, cos, sin, abs } = Math,
  sides = [-1, 1];
const black = 0x080b10,
  trim = 0x1c2027,
  gray = 0x424855,
  steel = 0xbac4cd,
  ice = 0xe9f6ff,
  red = 0xe0181d,
  lens = 0x670a16;
const lit = 1,
  paint = 2,
  metal = 3;
const mix = (a, b, t) => a + (b - a) * t,
  sat = (t) => Math.max(0, Math.min(1, t));
const line = (n, at) => Array.from({ length: n + 1 }, (_, i) => at(i / n));
// Sections run from the rear valance to the nose. x, half width, shoulder, centre.
const bodies = {
  car: {
    axle: 1.35,
    track: 1.565,
    radius: 0.323,
    belt: 0.96,
    roof: 1.462,
    shoulder: 0.066,
    stations: [
      [-2.328, 0.815, 0.862, 0.918],
      [-2.19, 0.859, 0.924, 0.981],
      [-1.85, 0.89, 0.974, 0.992],
      [-1.35, 0.909, 0.983, 0.997],
      [-0.83, 0.896, 0.965, 0.973],
      [-0.29, 0.894, 0.959, 0.938],
      [0.5, 0.89, 0.945, 0.928],
      [0.975, 0.894, 0.913, 0.905],
      [1.35, 0.907, 0.891, 0.865],
      [1.71, 0.893, 0.852, 0.822],
      [2.045, 0.875, 0.809, 0.77],
      [2.224, 0.844, 0.756, 0.73],
      [2.303, 0.813, 0.72, 0.717],
    ],
    rails: [
      [-1.802, 0.993, 0.791],
      [-1.47, 1.21, 0.73],
      [-1.152, 1.339, 0.697],
      [-0.919, 1.396, 0.671],
      [-0.504, 1.421, 0.657],
      [0.003, 1.411, 0.677],
      [0.264, 1.361, 0.694],
      [0.57, 1.177, 0.745],
      [0.964, 0.917, 0.828],
    ],
  },
  suv: {
    axle: 1.345,
    track: 1.61,
    radius: 0.367,
    belt: 1.046,
    roof: 1.695,
    shoulder: 0.072,
    stations: [
      [-2.29, 0.848, 1.026, 1.069],
      [-2.103, 0.895, 1.06, 1.101],
      [-1.745, 0.924, 1.083, 1.102],
      [-1.345, 0.945, 1.086, 1.078],
      [-0.784, 0.907, 1.068, 1.064],
      [0, 0.902, 1.044, 1.035],
      [0.88, 0.923, 1.014, 1.008],
      [1.345, 0.939, 1.013, 0.96],
      [1.764, 0.923, 0.98, 0.948],
      [1.968, 0.902, 0.937, 0.93],
      [2.133, 0.887, 0.904, 0.893],
      [2.277, 0.848, 0.847, 0.862],
    ],
    rails: [
      [-2.169, 1.079, 0.813],
      [-2.032, 1.307, 0.788],
      [-1.808, 1.577, 0.745],
      [-1.608, 1.64, 0.71],
      [-0.825, 1.655, 0.697],
      [0.067, 1.64, 0.706],
      [0.319, 1.585, 0.731],
      [0.561, 1.322, 0.788],
      [0.912, 1.014, 0.852],
    ],
  },
  sport: {
    axle: 1.39,
    track: 1.615,
    radius: 0.355,
    belt: 0.91,
    roof: 1.365,
    shoulder: 0.079,
    stations: [
      [-2.332, 0.881, 0.909, 0.953],
      [-2.198, 0.931, 0.947, 0.979],
      [-1.829, 0.958, 0.959, 0.973],
      [-1.39, 0.967, 0.979, 0.951],
      [-1.03, 0.948, 0.965, 0.958],
      [-0.587, 0.925, 0.941, 0.928],
      [0.354, 0.912, 0.904, 0.887],
      [0.96, 0.943, 0.882, 0.863],
      [1.39, 0.954, 0.856, 0.821],
      [1.707, 0.951, 0.827, 0.789],
      [2.048, 0.91, 0.762, 0.709],
      [2.265, 0.852, 0.693, 0.686],
      [2.352, 0.817, 0.667, 0.674],
    ],
    rails: [
      [-1.849, 0.976, 0.759],
      [-1.523, 1.135, 0.714],
      [-1.206, 1.247, 0.675],
      [-0.929, 1.296, 0.649],
      [-0.514, 1.326, 0.652],
      [-0.042, 1.312, 0.657],
      [0.211, 1.257, 0.683],
      [0.585, 1.055, 0.762],
      [0.997, 0.882, 0.863],
    ],
  },
  fordGT: {
    axle: 1.355,
    track: 1.686,
    radius: 0.354,
    belt: 0.826,
    roof: 1.171,
    shoulder: 0.085,
    stations: [
      [-2.356, 0.91, 0.791, 0.844],
      [-2.202, 0.986, 0.841, 0.863],
      [-1.85, 0.993, 0.874, 0.824],
      [-1.355, 1.002, 0.899, 0.775],
      [-1.01, 0.978, 0.851, 0.791],
      [-0.753, 0.94, 0.826, 0.781],
      [-0.389, 0.881, 0.826, 0.825],
      [0.256, 0.881, 0.795, 0.784],
      [0.928, 0.945, 0.797, 0.742],
      [1.355, 0.983, 0.84, 0.71],
      [1.603, 0.969, 0.796, 0.685],
      [1.871, 0.915, 0.72, 0.609],
      [2.11, 0.817, 0.587, 0.534],
      [2.264, 0.718, 0.519, 0.486],
      [2.362, 0.642, 0.454, 0.439],
    ],
    rails: [
      [-1.033, 0.804, 0.522],
      [-0.846, 0.98, 0.529],
      [-0.697, 1.084, 0.531],
      [-0.543, 1.122, 0.528],
      [-0.263, 1.132, 0.531],
      [0.049, 1.117, 0.54],
      [0.251, 1.081, 0.568],
      [0.614, 0.946, 0.666],
      [1.066, 0.784, 0.855],
    ],
  },
};
function drawings(map) {
  map('unit-road-oval', 320, 132, (g) => {
    g.beginPath();
    g.ellipse(160, 66, 156, 62, 0, 0, 2 * PI);
    g.fillStyle = '#104483';
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = '#e8f4ff';
    g.stroke();
    g.fillStyle = '#fff';
    g.font = 'bold italic 101px Georgia';
    g.textAlign = 'center';
    g.fillText('Ford', 160, 98);
  });
  map('unit-road-tri', 256, 174, (g) => {
    g.lineWidth = 14;
    g.strokeStyle = '#e1e6f2';
    for (const [y, w, h] of [
      [87, 118, 78],
      [55, 98, 34],
      [88, 38, 74],
    ]) {
      g.beginPath();
      g.ellipse(128, y, w, h, 0, 0, 2 * PI);
      g.stroke();
    }
  });
  map('unit-road-gt', 192, 175, (g) => {
    g.textAlign = 'center';
    g.lineWidth = 8;
    g.strokeStyle = '#eceff6';
    g.fillStyle = '#cf1024';
    g.font = 'italic 900 130px Arial';
    g.strokeText('R', 96, 164);
    g.fillText('R', 96, 164);
    g.fillStyle = '#f4f8fa';
    g.font = 'italic bold 70px Arial';
    g.fillText('GT', 96, 58);
  });
}
function alloy(b, type, radius, rear) {
  const gt = type === 'fordGT',
    sport = type === 'sport',
    tall = type === 'suv';
  const rim = gt || sport ? 0.246 : 0.218,
    depth = gt || sport ? (rear ? 0.143 : 0.125) : tall ? 0.121 : 0.103;
  const circle = (z, r, h, c, m = 0, n = 36) => b.cylinder(0, 0, z, r, h, c, m, 1, n, PI / 2);
  const ring = (z, r, w, c, m = 0) => b.shape(new T.TorusGeometry(r, w, 6, 36), 0, 0, z, 1, 1, 1, c, m);
  const polar = (r, a, z) => [r * cos(a), r * sin(a), z];
  const wall = tall ? 0.039 : 0.026;
  circle(0, radius - 0.002, depth * 2 - 2 * wall, 0x131519);
  for (const s of sides) {
    ring((depth - wall) * s, radius - wall, wall, 0x18191c);
    b.surface(
      1,
      36,
      (u, v) => polar(mix(rim, radius - wall, u), 2 * PI * v, s * depth),
      0x1c1e22,
      0,
      '',
      s < 0,
    );
  }
  ring(depth + 0.001, rim + 0.02, 0.002, gray);
  ring(depth, rim, 0.011, black, paint);
  ring(depth + 0.006, rim, 0.005, sport ? gray : steel, metal);
  circle(depth - 0.058, rim, 0.024, black);
  circle(depth - 0.038, rim * 0.782, 0.012, 0x75777e, metal);
  const count = gt ? 5 : sport ? 10 : type === 'suv' ? 5 : 8;
  for (let i = 0; i < count; i++) {
    const a = (i * 2 * PI) / count;
    for (const s of sides) {
      const blade = (u, v, d) => {
        const ang =
          a +
          (gt ? 0.125 : sport ? 0.148 * v : tall ? 0.2 + 0.08 * v : 0.144) * s +
          (u - 0.5) * (tall ? 0.37 - 0.14 * v : gt ? 0.55 - 0.149 * v : 0.25 - 0.132 * v);
        return polar(mix(0.043, rim, v), ang, depth + 0.013 - 0.014 * v + d);
      };
      if ((sport || gt) && s < 0) continue;
      b.surface(4, 5, (u, v) => blade(u, v, 0.012 * sin(PI * u)), gt ? 0x333846 : black, paint, '', true);
      b.surface(
        3,
        5,
        (u, v) => blade(0.06 + u * (gt ? 0.128 : tall ? 0.456 : 0.766), v, 0.014),
        sport ? 0x69707a : steel,
        metal,
        '',
        true,
      );
    }
  }
  circle(depth + 0.015, 0.065, 0.029, trim, paint);
  for (let j = 0; j < 5; j++)
    b.cylinder(...polar(0.045, (j * PI * 2) / 5, depth + 0.031), 0.007, 0.009, steel, metal, 1, 6, PI / 2);
  circle(depth + 0.029, 0.03, 0.012, black);
  b.face(
    0,
    0,
    depth + 0.036,
    0.045,
    gt ? 0.02 : 0.034,
    gt ? 'unit-road-oval' : sport ? 'unit-road-gt' : 'unit-road-tri',
  );
  const wheel = b.build(new T.Group());
  wheel.userData.radius = radius;
  if (gt || sport) {
    pad(b, -0.148, 0, depth - 0.018, 0.062, 0.143, 0.036, gt ? 0xffb21c : 0xe93c16, paint);
    b.build(wheel).name = 'caliper';
  }
  return wheel;
}

function buildBody(type, spec) {
  const gt = type === 'fordGT',
    sport = type === 'sport',
    suv = type === 'suv',
    coupe = gt || sport;
  const { axle, stations, rails, belt, roof, radius, shoulder } = spec;
  const tail = stations[0][0],
    nose = stations.at(-1)[0],
    arch = radius + 0.038;
  function wrap(x, y, z) {
    const front = x > 0,
      q = abs(z),
      t = sat((abs(x) - axle - arch) / (abs(front ? nose : tail) - axle - arch));
    const bow = suv ? 0.11 : gt ? 0.211 : 0.17;
    return (
      x -
      Math.sign(x) *
        t *
        (bow * q * q +
          (gt ? 0.14 : 0.329) * q ** 8 +
          0.069 * sat((0.407 - y) / 0.239) ** 2 +
          0.026 * sat((y - 0.56) / 0.332) ** 2)
    );
  }
  const { station, side, deck, band, shell } = bodyPanels({
    ...spec,
    arch,
    wrap,
    wheelRadius: radius,
    crossover: suv,
  });
  const at = (x, y, z, d = 0.012) => [wrap(x, y, z) + Math.sign(x) * d, y, z];
  const canopy = (i, t) => {
    const [x, y, w] = rails[i],
      k = 1 - t * t;
    return [
      x + (i < 2 ? -0.092 : i >= 6 ? 0.115 : 0) * k,
      y + (i === 8 ? -0.034 : i === 0 ? 0.009 : 0.04) * k,
      w * t,
    ];
  };
  function glass(b, color, inside) {
    const pane = (a, z, c, key = '') =>
      b.surface(18, z - a, (u, v, i, j) => canopy(j + a, 2 * u - 1), c, paint, key);
    pane(2, 6, color);
    if (!inside) {
      pane(0, 2, ice, 'panorama');
      pane(6, 8, ice, 'tint');
      b.box(0.718, belt - 0.043, 0, 0.459, 0.14, 1.535, black);
      b.shape(
        new T.TorusGeometry(0.151, 0.019, 6, 22),
        0.422,
        belt + 0.05,
        0.382,
        1,
        1,
        1,
        trim,
        0,
        '',
        0,
        1.32,
      );
      for (const s of sides)
        for (const x of gt ? [-0.284] : [-0.992, -0.284]) {
          const z = s * 0.389;
          b.ball(x, belt - 0.043, z, 0.132, 0.269, 0.225, trim, 0, 0.171);
          b.ball(x - 0.047, belt + (gt ? 0.156 : 0.238), z, 0.076, 0.099, 0.134, trim);
        }
    }
    for (const j of [0, 2, 6, 8])
      b.tube(
        line(14, (t) => canopy(j, 2 * t - 1)),
        0.015,
        black,
      );
    for (const s of sides) {
      const rail = rails.map((_, i) => canopy(i, s));
      const foot = rails.map(([x]) => deck(x, s * (station(x)[0] - shoulder)));
      const lo = foot.map(([x, y, z], j) => [
        x,
        y + [0, 0.045, 0.032, 0.026, 0.021, 0.017, 0.017, 0.01, 0][j],
        z,
      ]);
      const top = rail.map(([x, y, z], j) => [
        x,
        y - [0, 0.089, 0.081, 0.056, 0.041, 0.042, 0.045, 0.032, 0][j],
        z + s * 0.026,
      ]);
      const strip = (a, c, l, h, col, k = '') =>
        b.surface(
          h - l,
          3,
          (u, v, i) => a[l + i].map((value, j) => mix(value, c[l + i][j], v)),
          col,
          paint,
          k,
          s < 0,
        );
      const post = gt ? 2 : 1;
      strip(foot, lo, 0, 8, color);
      strip(top, rail, 0, 8, color);
      strip(lo, top, 0, post, color);
      if (!inside) {
        strip(lo, top, post, 4, ice, 'panorama');
        strip(lo, top, 4, 8, ice, 'tint');
      }
      b.tube(top.slice(post), 0.014, black);
      b.tube(lo.slice(post), 0.014, black);
      b.tube(rail.slice(0, 3), gt ? 0.024 : 0.038, color, paint);
      b.tube(rail.slice(6), 0.033, color, paint);
      b.tube(rail.slice(2, 7), 0.017, color, paint);
      if (!coupe) b.tube(foot.slice(post), 0.008, steel, metal);
      for (const j of gt ? [2] : suv ? [1, 2, 4] : [post, 4]) {
        const x = j === 4 && suv ? 0.401 : 0;
        for (const d of [-1, 1]) {
          const adjust = ([p, y, z]) => [p + x + d * 0.022, y, z + s * 0.005];
          b.bar(adjust(top[j]), adjust(lo[j]), 0.028, black, paint, 8);
        }
      }
      if (suv) {
        b.tube(
          [
            [-1.613, 1.635, 0.57 * s],
            [-1.413, 1.711, 0.594 * s],
            [0.029, 1.706, 0.596 * s],
            [0.239, 1.622, 0.578 * s],
          ],
          0.024,
          trim,
        );
        b.bar([-1.41, 1.725, 0.594 * s], [0.029, 1.72, 0.596 * s], 0.01, steel, metal);
      }
      if (gt) {
        // Flying buttresses span the air channels outside the engine cover.
        const spine = (u, a) => {
          const w = 0.116 - 0.064 * sin(PI * u);
          return [
            -0.508 - 1.452 * u,
            1.087 - 0.274 * u + 0.032 * sin(a) + 0.025 * sin(PI * u),
            s * (0.518 + 0.311 * u + w * cos(a)),
          ];
        };
        b.surface(24, 12, (u, v) => spine(u, 2 * PI * v), color, paint, '', s > 0);
        b.tube(
          line(18, (t) => spine(t, -PI / 2)),
          0.016,
          black,
        );
        b.surface(
          16,
          4,
          (u, v) =>
            deck(-1.019 - u * 0.964, s * (0.455 + 0.124 * u + (0.168 + 0.059 * sin(u * PI)) * v), 0.006),
          black,
          0,
          '',
          s < 0,
        );
      }
      const arm = gt ? 0.554 : 0.662;
      b.bar([arm + 0.056, belt + 0.025, 0.801 * s], [arm - 0.018, belt + 0.119, 0.981 * s], 0.026, black);
      const z = s * 1.011;
      if (!inside) {
        b.ball(arm - 0.044, belt + 0.123, z, 0.097, 0.068, 0.139, gt || suv ? black : color, paint);
        b.ball(arm - 0.107, belt + 0.12, z, 0.037, 0.057, 0.117, steel, metal);
        b.ball(arm + 0.036, belt + 0.118, z, 0.02, 0.007, 0.109, ice, metal);
      }
      b.tube(
        line(9, (t) => canopy(8, s * (0.02 + 0.854 * t))).map(([x, y, z]) => [x - 0.02, y + 0.023, z]),
        0.009,
        black,
      );
    }
  }
  function doors(b, color, s) {
    const seam = (path) => {
      const edge = [];
      for (let i = 1; i < path.length; i++) {
        const [x, y] = path[i - 1],
          [q, h] = path[i];
        const n = Math.ceil(Math.hypot(x - q, y - h) / 0.074);
        for (let j = 0; j < n; j++) edge.push(side(mix(x, q, j / n), mix(y, h, j / n), s, 0.005));
      }
      edge.push(side(...path.at(-1), s, 0.005));
      b.tube(edge, 0.0037, black);
    };
    const base = suv ? 0.349 : 0.292,
      post = suv ? -0.424 : rails[4][0];
    seam([
      [0.894, belt - 0.034],
      [0.92, belt - 0.154],
      [0.883, base + 0.05],
      [0.795, base],
      [-0.77, base],
      [-0.876, base + 0.095],
      [-0.965, 0.628],
      [-1.176, 0.772],
      [-1.279, belt + 0.02],
    ]);
    if (!coupe)
      seam([
        [post, belt],
        [post + 0.024, belt - 0.138],
        [post + 0.041, base],
      ]);
    for (const x of coupe ? [-0.65] : [post + 0.174, -1.021]) {
      const h = station(x)[1] - 0.128;
      b.ball(...side(x, h, s, 0.004), 0.126, 0.039, 0.009, trim, paint);
      b.tube(
        line(7, (t) => side(x + 0.19 * (t - 0.5), h + 0.004, s, 0.033 - 0.027 * (2 * t - 1) ** 4)),
        0.017,
        color,
        paint,
        8,
      );
    }
    const height = suv ? 0.316 : 0.248;
    for (const [x, q] of [
      [tail, -axle - arch],
      [-axle + arch, axle - arch],
      [axle + arch, nose],
    ]) {
      b.surface(
        12,
        2,
        (u, v) => side(mix(x, q, u), mix(0.177, height, v), s, 0.017 + 0.009 * sin(PI * v)),
        suv || gt ? trim : color,
        paint,
        '',
        s < 0,
      );
    }
    b.tube(
      line(14, (t) => side(mix(-0.934, 0.934, t), height - 0.026, s, 0.032)),
      0.012,
      coupe ? black : steel,
      coupe ? paint : metal,
    );
    if (suv) {
      // Black cladding returns under both ends of each arch.
      for (const centre of [-axle, axle]) {
        for (const k of sides)
          b.surface(
            1,
            6,
            (u, v) => side(centre + k * (arch + 0.047 * u), mix(0.179, radius, v), s, 0.014),
            trim,
            0,
            '',
            k !== s,
          );
        b.tube(
          line(22, (t) =>
            side(centre - (arch + 0.066) * cos(t * PI), radius + (arch + 0.066) * sin(t * PI), s, 0.002),
          ),
          0.005,
          color,
          paint,
        );
      }
      b.tube(
        line(12, (t) => side(mix(-0.786, 0.715, t), 0.394 + 0.046 * (1 - t), s, 0.007)),
        0.009,
        trim,
        paint,
      );
    }
    for (const x of [nose, tail]) {
      const z0 = x > 0 ? (gt ? 0.547 : 0.711) : 0.707;
      const top = x === tail ? (suv ? 0.398 : gt ? 0.389 : 0.323) : suv ? 0.317 : 0.217;
      b.surface(
        9,
        5,
        (u, v) => {
          const y = mix(0.176, mix(top, height, u), v);
          return at(x, y, s * mix(z0, side(x, y, 1)[2] + 0.015, u), 0.021 - 0.019 * u);
        },
        trim,
        0,
        '',
        s === Math.sign(x),
      );
    }
    if (gt || sport) {
      const intake = gt
        ? [
            [-1.012, 0.527, 0.76],
            [-0.864, 0.364, 0.794],
            [-0.543, 0.362, 0.527],
            [-0.417, 0.359, 0.371],
          ]
        : [
            [0.63, 0.436, 0.453],
            [0.812, 0.432, 0.773],
            [0.93, 0.53, 0.762],
          ];
      const patch = (offset, d, c) =>
        b.surface(
          12,
          4,
          (u, v, i) => {
            const q = Math.min(intake.length - 2, Math.floor(u * (intake.length - 1))),
              k = u * (intake.length - 1) - q;
            const [x, l, h] = intake[q].map((p, j) => mix(p, intake[q + 1][j], k));
            return side(x, mix(l, h, offset + (1 - offset * 2) * v), s, d);
          },
          c,
          paint,
          '',
          s < 0,
        );
      patch(0, 0.012, gt ? trim : steel);
      patch(0.105, 0.02, black);
      b.tube(
        intake.map(([x, , h]) => side(x, h, s, 0.024)),
        0.013,
        gt ? color : steel,
        gt ? paint : metal,
      );
    }
  }

  function front(b, color, s) {
    const patch = (rows, d, c = black, m = 0) => band(b, nose, s, rows, d, c, m);
    const point = (z, y, d) => at(nose, y, z * s, d);
    const l = suv ? 0.833 : sport ? 0.652 : 0.707;
    // The lower air opening, its surround and slats follow the bumper radius.
    const chin = gt ? 0.174 : suv ? 0.241 : 0.193;

    const lip = suv ? 0.791 : sport ? 0.653 : gt ? 0.384 : 0.546;
    const lower = suv ? 0.476 : sport ? 0.323 : gt ? 0.478 : 0.61;
    const upper = suv ? 0.596 : sport ? 0.459 : gt ? 0.329 : 0.394;
    const low = suv ? 0.381 : sport ? 0.257 : gt ? 0.202 : 0.252;
    const polygon = [
      [0, low, lip],
      [Math.min(lower, upper) * 0.84, low, lip],
      ...(upper > lower
        ? [
            [lower, low + 0.012, lip],
            [upper, lip - 0.067, lip],
          ]
        : [
            [upper, low, lip - 0.008],
            [lower, low, low + 0.048],
          ]),
    ];
    patch(polygon, 0.018, sport ? gray : trim, paint);
    const grille = polygon.map(([z, y, h]) => [z * 0.94, mix(y, h, 0.065), mix(y, h, 0.944)]);
    patch(grille, 0.027);
    const rows = suv ? 6 : gt ? 3 : 5;
    for (let j = 0; j < rows; j++) {
      const t = (j + 0.5) / rows,
        y = mix(low + 0.035, lip - 0.03, t),
        w = mix(lower, upper, t) * 0.9;
      patch(
        [
          [0, y, y + 0.012],
          [w, y, y + 0.012],
        ],
        0.035,
        0x303642,
        0,
      );
    }
    patch(
      [
        [0, 0.166, chin + 0.042],
        [0.482, 0.166, chin + 0.038],
        [gt ? 0.668 : 0.784, 0.181, chin + 0.057],
      ],
      0.017,
      black,
      paint,
    );
    if (gt) {
      // Twin cooling outlets cut into the blue clamshell.
      const inset = (x1, x2, z1, z2, hue, d = 0) => {
        b.surface(
          8,
          9,
          (u, v) => deck(mix(x1, x2, v), s * mix(z1(v), z2(v), u), 0.009 + d),
          hue,
          paint,
          '',
          s < 0,
        );
      };
      inset(
        1.175,
        1.862,
        (v) => 0.183 + 0.045 * v,
        (v) => 0.57 - 0.192 * v,
        trim,
      );
      inset(
        1.22,
        1.83,
        (v) => 0.211 + 0.047 * v,
        (v) => 0.54 - 0.183 * v,
        black,
        0.004,
      );
      for (let i = 0; i < 3; i++)
        b.tube(
          line(6, (t) => deck(1.245 + i * 0.066, s * (0.218 + t * (0.296 - i * 0.021)), 0.022)),
          0.009,
          gray,
        );
      inset(
        1.597,
        2.166,
        (v) => 0.778 - 0.311 * v,
        (v) => 0.866 - 0.208 * v,
        black,
        0.004,
      );
      for (let k = 0; k < 2; k++) {
        const path = line(12, (t) => deck(1.69 + t * 0.421, s * (0.822 - 0.199 * t - 0.058 * k), 0.026));
        b.tube(path, 0.012, ice, lit);
        const [x, y, z] = deck(2.016, s * (0.591 + k * 0.082), 0.025);
        b.ball(x, y, z, 0.057, 0.026, 0.038, steel, metal, -0.46);
        b.ball(x + 0.028, y + 0.016, z, 0.036, 0.012, 0.024, ice, lit, -0.46);
      }
      patch(
        [
          [0.439, 0.214, 0.235],
          [0.554, 0.193, 0.38],
          [0.651, 0.201, 0.402],
        ],
        0.032,
        black,
        paint,
      );
      patch(
        [
          [0.541, 0.223, 0.232],
          [0.639, 0.219, 0.249],
        ],
        0.04,
        ice,
        lit,
      );
      b.tube(
        line(12, (t) => point(0.654 * t, 0.174 + 0.024 * t ** 3, 0.038)),
        0.018,
        trim,
        paint,
      );
      return;
    }
    // The GT-R lamps climb the fenders. The other lenses wrap around the nose.
    if (sport) {
      const shape = (u, v, d) => deck(1.712 + 0.586 * v, s * mix(0.781 - 0.314 * v, 0.859 - 0.163 * v, u), d);
      b.surface(5, 12, (u, v) => shape(u, v, 0.014), black, paint, '', s < 0);
      b.tube(
        line(12, (t) => shape(0.1, t, 0.03)),
        0.011,
        ice,
        lit,
      );
      for (let i = 0; i < 3; i++)
        b.ball(...shape(0.57, 0.58 + 0.14 * i, 0.034), 0.034, 0.015, 0.051, ice, lit, -0.45);
      patch(
        [
          [0.535, 0.244, 0.272],
          [0.602, 0.255, 0.469],
          [0.76, 0.279, 0.502],
          [0.799, 0.332, 0.47],
        ],
        0.023,
        trim,
        paint,
      );
      patch(
        [
          [0.57, 0.282, 0.296],
          [0.76, 0.331, 0.35],
        ],
        0.036,
        ice,
        lit,
      );
      patch(
        [
          [0, 0.474, 0.632],
          [0.384, 0.47, 0.632],
          [0.446, 0.602, 0.644],
        ],
        0.037,
        black,
      );
    } else {
      const z = suv ? 0.466 : 0.332;
      patch(
        [
          [z - 0.063, l - 0.006, l + 0.004],
          [z + 0.046, l - 0.112, l + 0.009],
          [0.684, l - 0.127, l + 0.017],
          [0.792, l - 0.092, l + 0.012],
          [0.825, l - 0.032, l],
        ],
        0.025,
        black,
        paint,
      );
      patch(
        [
          [z + 0.004, l - 0.021, l - 0.004],
          [z + 0.101, l - 0.094, l - 0.015],
          [0.759, l - 0.074, l - 0.009],
          [0.821, l - 0.03, l],
        ],
        0.032,
        gray,
        metal,
      );
      const run = suv ? 0.303 : 0.392;
      for (let i = 0; i < 3; i++) {
        const q = z + 0.058 + (run * (i + 0.5)) / 3;
        if (q < 0.796) {
          b.ball(...point(q, l - 0.058, 0.04), 0.025, 0.033, 0.038, steel, metal);
          b.ball(...point(q, l - 0.057, 0.058), 0.016, 0.023, 0.027, ice, lit);
        }
      }
      b.tube(
        [
          point(z - 0.035, l - 0.009, 0.04),
          point(z + 0.086, l - 0.025, 0.043),
          point(0.674, l + 0.001, 0.046),
          point(0.787, l - 0.004, 0.046),
          point(0.803, l - 0.048, 0.041),
        ],
        0.011,
        ice,
        lit,
      );
      if (suv) {
        // Continue the horizontal shoulder into a swept corner lamp.
        b.tube(
          [
            point(0.697, l + 0.013, 0.046),
            point(0.791, l + 0.003, 0.049),
            side(nose - 0.037, l + 0.007, s, 0.011),
            side(nose - 0.278, l + 0.064, s, 0.005),
          ],
          0.018,
          trim,
        );
        b.tube(
          [
            point(0.731, l + 0.014, 0.051),
            point(0.799, l + 0.006, 0.053),
            side(nose - 0.136, l + 0.038, s, 0.018),
          ],
          0.007,
          ice,
          lit,
        );
      }
      patch(
        [
          [0.584, chin + 0.086, chin + 0.103],
          [0.665, chin + 0.091, l - 0.282],
          [0.758, chin + 0.1, l - 0.249],
          [0.811, chin + 0.166, l - 0.274],
        ],
        0.027,
        black,
        paint,
      );
      b.tube(
        line(6, (t) => point(0.666 + 0.101 * t, chin + 0.163 + 0.011 * t, 0.043)),
        0.012,
        ice,
        lit,
      );
      if (!suv) {
        patch(
          [
            [0, 0.597, 0.689],
            [0.318, 0.603, 0.703],
            [0.404, 0.649, 0.711],
          ],
          0.017,
          black,
          paint,
        );
        b.tube(
          [point(0, 0.612, 0.032), point(0.321, 0.63, 0.033), point(0.442, 0.681, 0.036)],
          0.009,
          steel,
          metal,
        );
      }
      if (suv) {
        const corner = 0.612;
        b.tube(
          [point(0.483, low + 0.032, 0.04), point(corner, l - 0.066, 0.045), point(0.811, l - 0.064, 0.046)],
          0.011,
          steel,
          metal,
        );
        patch(
          [
            [0, chin + 0.012, chin + 0.121],
            [0.383, chin + 0.012, chin + 0.12],
            [0.529, chin + 0.074, chin + 0.101],
          ],
          0.035,
          0x9099a2,
          metal,
        );
        for (let i = 0; i < 4; i++)
          patch(
            [
              [0.042 + 0.093 * i, chin + 0.045, chin + 0.099],
              [0.106 + 0.093 * i, chin + 0.045, chin + 0.099],
            ],
            0.041,
            trim,
          );
      }
    }
    b.tube(
      line(18, (t) => deck(mix(rails[8][0], nose - 0.014, t), s * mix(0.699, 0.352, t), 0.004)),
      0.004,
      trim,
    );
  }
  function badges(b, tag) {
    for (const x of [nose, tail]) {
      const end = x === nose ? 1 : -1;
      const y =
        x === nose ? (gt ? 0.238 : suv ? 0.432 : 0.369) : suv ? 0.713 : gt ? 0.454 : sport ? 0.505 : 0.626;
      const centre = wrap(x, y, 0) + end * (x === nose ? 0.058 : 0.042);
      pad(b, centre, y, 0, 0.043, 0.182, 0.385, black);
      b.face(centre + 0.024 * end, y, 0, 0.354, 0.157, tag, ice, lit, 0, (end * PI) / 2);
      if (gt || sport) {
        const h = gt ? (x === nose ? 0.411 : 0.718) : x === nose ? 0.56 : 0.831;
        b.face(
          ...at(x, h, 0, 0.054),
          gt ? 0.136 : 0.086,
          gt ? 0.057 : 0.078,
          gt ? 'unit-road-oval' : 'unit-road-gt',
          ice,
          lit,
          0,
          (end * PI) / 2,
        );
      } else {
        const h = x === nose ? (suv ? 0.753 : 0.664) : suv ? 0.936 : 0.833;
        b.ball(...at(x, h, 0, 0.04), 0.028, 0.067, 0.096, black, paint);
        b.face(...at(x, h, 0, 0.069), 0.168, 0.11, 'unit-road-tri', ice, lit, 0, (end * PI) / 2);
      }
    }
  }

  function rear(b, brake, color, s, wing) {
    const patch = (rows, d, c = black, m = 0) => band(b, tail, s, rows, d, c, m);
    const p = (z, y, d) => at(tail, y, s * z, d);
    const r = suv ? 0.352 : gt ? 0.354 : 0.283;
    patch(
      [
        [0, 0.17, r],
        [0.546, 0.174, r],
        [0.741, 0.198, r + 0.059],
        [station(tail)[0] - 0.042, 0.224, r + 0.067],
      ],
      0.015,
      trim,
      paint,
    );
    if (gt || sport) {
      patch(
        [
          [0, 0.198, r],
          [0.316, 0.184, r + 0.03],
          [0.68, 0.193, r + 0.094],
          [0.807, 0.202, r + 0.135],
        ],
        0.027,
        black,
      );
      if (gt) {
        patch(
          [
            [0, 0.364, 0.794],
            [0.479, 0.399, 0.78],
            [0.683, 0.478, 0.756],
            [0.864, 0.497, 0.763],
          ],
          0.021,
          black,
          paint,
        );
        for (let k = 0; k < 4; k++)
          patch(
            [
              [0.018, 0.521 + k * 0.042, 0.532 + k * 0.042],
              [0.553, 0.513 + k * 0.042, 0.524 + k * 0.042],
            ],
            0.028,
            gray,
          );
      }
      const hoop = (target, z, radius, tint, mode, a, d = 0.054) => {
        const point = p(z, gt ? 0.621 : 0.773, d);
        target.shape(
          new T.TorusGeometry(radius, a, 8, 32),
          ...point,
          1,
          1,
          1,
          tint,
          mode,
          '',
          0,
          -PI / 2 + s * (gt ? 0.26 : 0.198),
        );
      };
      for (const [z, R] of gt
        ? [[0.691, 0.128]]
        : [
            [0.504, 0.083],
            [0.725, 0.105],
          ]) {
        b.shape(
          new T.SphereGeometry(1, 20, 10),
          ...p(z, gt ? 0.621 : 0.773, 0.019),
          0.032,
          R + 0.026,
          R + 0.026,
          black,
          paint,
          '',
          0,
          s * (gt ? 0.26 : 0.198),
        );
        hoop(b, z, R + 0.004, lens, paint, 0.017, 0.056);
        hoop(b, z, R, red, lit, 0.014, 0.068);
        hoop(brake, z, R, 0xff180a, lit, 0.021, 0.072);
        hoop(b, z, R - 0.027, gray, metal, 0.006, 0.063);
      }
      for (const z of gt ? [0.19] : [0.497, 0.661]) {
        const h = gt ? 0.61 : 0.297,
          outlet = wrap(tail, h, z) - (gt ? 0.069 : 0.055);
        b.cylinder(outlet + 0.053, h, s * z, gt ? 0.085 : 0.059, 0.108, steel, metal, 1, 32, 0, PI / 2);
        b.cylinder(outlet - 0.004, h, s * z, gt ? 0.073 : 0.048, 0.012, black, 0, 1, 24, 0, PI / 2);
      }
      for (const z of gt ? [0.089, 0.261, 0.447, 0.594] : [0.113, 0.306, 0.437]) {
        const x = wrap(tail, 0.194, z);
        b.box(x + 0.057, 0.198, s * z, 0.199, 0.098, 0.016, trim, 0, '', null, 0, 0, 0.193);
      }
      patch(
        [
          [0, 0.189, r + 0.06],
          [0.461, 0.192, r + 0.065],
          [0.736, 0.226, r + 0.139],
          [0.817, 0.286, r + 0.142],
        ],
        0.019,
        trim,
      );
      if (sport)
        patch(
          [
            [0, 0.661, 0.915],
            [0.438, 0.647, 0.908],
            [0.703, 0.621, 0.897],
            [0.854, 0.657, 0.861],
          ],
          0.016,
          black,
          paint,
        );
      if (sport || wing) {
        const h = station(tail)[2] + (wing ? 0.23 : 0.153);
        b.bar([tail + 0.266, h - 0.232, s * 0.48], [tail + 0.143, h - 0.016, s * 0.466], 0.036, black, paint);
        if (s === 1)
          pad(
            b,
            tail + 0.161,
            h,
            0,
            wing ? 0.298 : 0.204,
            0.05,
            wing ? 1.921 : 1.651,
            wing ? black : color,
            paint,
            -0.061,
          );
      }
    } else {
      const h = suv ? 0.941 : 0.821;
      const inner = suv ? 0.298 : 0.198;
      patch(
        [
          [inner, h - 0.013, h + 0.031],
          [0.51, h - 0.093, h + 0.053],
          [0.702, h - 0.112, h + 0.045],
          [0.812, h - 0.058, h + 0.019],
        ],
        0.022,
        lens,
        paint,
      );
      patch(
        [
          [inner + 0.176, h - 0.027, h - 0.009],
          [0.739, h - 0.062, h - 0.026],
          [0.782, h - 0.047, h - 0.022],
        ],
        0.034,
        steel,
        metal,
      );
      const curve = [
        p(inner, h + 0.012, 0.039),
        p(0.592, h + 0.019, 0.039),
        p(0.78, h + 0.017, 0.039),
        p(0.791, h - 0.036, 0.039),
        p(0.673, h - 0.071, 0.039),
        p(0.531, h - 0.053, 0.038),
      ];
      b.tube(curve, 0.013, red, lit);
      brake.tube(
        curve.map(([x, y, z]) => [x - 0.009, y, z]),
        0.022,
        red,
        lit,
      );
      b.tube(
        [
          p(0.766, h + 0.018, 0.041),
          p(0.802, h + 0.019, 0.032),
          side(tail + 0.08, h + 0.022, s, 0.01),
          side(tail + 0.29, h + 0.051, s, 0.012),
        ],
        0.014,
        red,
        lit,
      );
      patch(
        [
          [0.561, r + 0.028, r + 0.043],
          [0.761, r + 0.061, r + 0.086],
        ],
        0.026,
        red,
        paint,
      );
      b.tube(
        [
          p(0.402, h - 0.055, 0.01),
          p(0.474, h - 0.162, 0.015),
          p(0.496, r + 0.183, 0.013),
          p(0.464, r + 0.144, 0.012),
          p(0, r + 0.143, 0.013),
        ],
        0.004,
        black,
      );
      const exhaust = wrap(tail, 0.235, 0.544) - 0.03;
      b.cylinder(exhaust + 0.046, 0.235, s * 0.544, 0.046, 0.097, steel, metal, 1, 20, 0, PI / 2);
      b.cylinder(exhaust - 0.004, 0.235, s * 0.544, 0.034, 0.01, black, 0, 1, 20, 0, PI / 2);
    }
  }
  function body(b, brake, map, tag, color, inside, wing) {
    shell(b, color);
    glass(b, color, inside);
    for (const s of sides) {
      doors(b, color, s);
      front(b, color, s);
      rear(b, brake, color, s, wing);
      if (gt) {
        for (const [x, z] of [
          [1.149, nose],
          [tail, -1.116],
        ])
          b.surface(
            4,
            24,
            (u, v) => deck(mix(x, z, v), s * (0.016 + 0.128 * u), 0.008),
            ice,
            paint,
            '',
            s < 0,
          );
        b.surface(
          3,
          4,
          (u, v, i, j) =>
            canopy(2 + j, (s * (0.016 + 0.128 * u)) / rails[2 + j][2]).map((p, i) =>
              i === 1 ? p + 0.004 : p,
            ),
          ice,
          paint,
          '',
          s < 0,
        );
        band(
          b,
          nose,
          s,
          [
            [0.016, 0.366, 0.444],
            [0.144, 0.363, 0.442],
          ],
          0.019,
          ice,
          paint,
        );
        band(
          b,
          tail,
          s,
          [
            [0.016, 0.786, 0.844],
            [0.144, 0.786, 0.844],
          ],
          0.033,
          ice,
          paint,
        );
        for (let i = 0; i < 6; i++) {
          const x = -1.194 - i * 0.103;
          b.tube(
            line(6, (t) => deck(x, s * (0.212 + 0.174 * t), 0.009)),
            0.021,
            black,
          );
        }
      }
    }
    badges(b, tag);
    if (suv) {
      pad(b, -1.919, 1.622, 0, 0.389, 0.061, 1.507, color, paint, 0.102);
      b.bar([-2.129, 1.122, -0.336], [-2.166, 1.124, 0.244], 0.015, black);
    }
    brake.box(rails[2][0] - 0.034, rails[2][1] - 0.015, 0, 0.037, 0.023, 0.374, red, lit);
  }
  return {
    ...spec,
    body,
    wheel: (b, rear) => alloy(b, type, radius, rear),
    staggered: coupe,
    decals: drawings,
    suv,
    upholstery: suv ? 0x654232 : 0x353842,
    customWing: coupe,
  };
}
export const roadModels = {
  ...sportsModels(drawings),
  ...Object.fromEntries(Object.entries(bodies).map(([type, spec]) => [type, buildBody(type, spec)])),
  hilux: {
    ...hilux,
    decals(map) {
      drawings(map);
      hilux.decals(map);
    },
  },
};

// One material per vehicle beyond the detailed traffic radius. Sample the
// production roof sections so the profiles survive the change in detail.
export function distantRoadCar(scene, b, type, color) {
  if (type === 'hilux') return distantHilux(scene, b, color);
  if (roadModels[type]?.distant) return roadModels[type].distant(scene, b, color);
  const cyber = type === 'cybertruck',
    taxi = type === 'taxi',
    gt = type === 'fordGT';
  // Brushed steel looks darker than flat paint of the same tone.
  if (cyber) color = new T.Color(color).multiplyScalar(0.62).getHex();
  const { axle, track, radius, belt, rails, stations } = cyber
    ? {
        axle: 1.72,
        track: 1.75,
        radius: 0.432,
        belt: 1.135,
        stations: [
          [-2.76, 0.984],
          [2.76, 0.984],
        ],
        rails: [
          [-2.76, 1.234, 0.98],
          [-1.22, 1.56, 0.863],
          [0.1, 1.845, 0.752],
          [1.83, 1.32, 0.914],
          [2.76, 1.04, 0.984],
        ],
      }
    : taxi
      ? {
          axle: 1.35,
          track: 1.526,
          radius: 0.322,
          belt: 0.975,
          stations: [
            [-2.21, 0.88],
            [2.21, 0.88],
          ],
          rails: [
            [-2.11, 1, 0.812],
            [-1.92, 1.722, 0.72],
            [0.24, 1.737, 0.715],
            [1.04, 1, 0.811],
          ],
        }
      : (roadModels[type] ?? roadModels.car);
  const tail = stations[0][0],
    nose = stations.at(-1)[0],
    w = track * 0.5 + 0.087;
  const h = gt ? 0.586 : cyber ? 1.045 : belt - 0.094;
  b.box((nose + tail) / 2, (h + 0.18) / 2, 0, nose - tail, h - 0.18, 2 * w, color);
  const sections = cyber ? rails : [[tail, h, w], ...rails, [nose, h, w]];
  for (let j = 1; j < sections.length; j++) {
    const glass = cyber ? j === 2 || j === 3 : j === 2 || j === sections.length - 2;
    b.surface(
      1,
      1,
      (u, v, i, k) => {
        const [x, y, z] = sections[j - 1 + k];
        return [x, y, (i ? 1 : -1) * z];
      },
      glass || (cyber && j === 1) ? trim : color,
    );
    for (const s of sides) {
      const sideGlass = cyber ? j === 2 || j === 3 : j > 1 && j < sections.length - 1;
      b.surface(
        1,
        1,
        (u, v, i, k) => {
          const [x, y, z] = sections[j - 1 + i];
          return [x, k ? y : h - 0.003, s * (k ? z : w)];
        },
        sideGlass ? 0x263443 : color,
        0,
        '',
        s < 0,
      );
    }
  }
  for (const s of sides) {
    for (const x of [-axle, axle])
      b.cylinder(x, radius, (s * track) / 2, radius, 0.233, black, 0, 1, 12, PI / 2);
    if (cyber) {
      // Steel along the edge of the roof and dark arches over the wheels.
      for (let j = 1; j < rails.length; j++)
        b.bar(...[rails[j - 1], rails[j]].map(([x, y, z]) => [x, y - 0.02, s * (z - 0.012)]), 0.052, color, 0, 4);
      for (const x of [-axle, axle]) b.box(x, 0.68, s * (w - 0.02), 0.86, 0.42, 0.07, black), b.box(x, 0.45, s * (w - 0.022), 1.24, 0.3, 0.07, black);
      continue;
    }
    b.box(nose + 0.002, h - 0.081, s * w * 0.729, 0.021, 0.078, 0.401, ice);
    b.box(tail - 0.003, h - 0.092, s * w * 0.764, 0.021, 0.082, 0.359, red);
  }
  if (cyber) {
    b.box(0, 0.33, 0, nose - tail + 0.03, 0.31, 2 * w + 0.03, black);
    b.box(nose + 0.004, 0.612, 0, 0.022, 0.034, 1.7, ice);
    b.box(nose + 0.004, 1.018, 0, 0.022, 0.046, 1.86, ice);
    b.box(tail - 0.004, 1.17, 0, 0.022, 0.05, 1.92, red);
  }
  if (!cyber) b.box(nose + 0.003, h * 0.615, 0, 0.019, h * 0.433, w * 1.011, black);
  if (taxi) b.box(-0.32, 1.863, 0, 0.219, 0.206, 0.558, 0xffde8c);
  if (type === 'sport') b.box(tail + 0.179, 1.041, 0, 0.237, 0.072, 1.623, color);
  if (gt) b.box(1.722, 0.686, 0, 1.127, 0.034, 0.263, ice, 0, '', null, 0, 0, -0.152);
  const g = b.build(scene);
  g.userData.disposeGeometry = true;
  return g;
}
