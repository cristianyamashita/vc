import { classics } from './classics.js';
import { classicWheel, details, willysBody } from './classic-trim.js';

// Axle midpoint is the origin, +X towards the grille. Each section records
// longitudinal position, half breadth, shoulder and crown. The last two can
// cross, e.g. the 911's wings sit above the luggage compartment.
// Glasshouse: rear sill, rear header, front header, cowl, header half-width,
// rear quarter-window inset. Seat and column positions follow the same offset.
const profiles = {
  boss429: {
    belt: 0.86,
    roof: 1.305,
    radius: 0.335,
    rim: 'magnum',
    seat: -0.08,
    glass: [-1.85, -0.64, 0.11, 0.78, 0.61, 0.8],
    sections: [
      [-2.3, 0.795, 0.844, 0.885],
      [-2.18, 0.877, 0.91, 0.91],
      [-1.54, 0.915, 0.94, 0.907],
      [-1.04, 0.91, 0.93, 0.91],
      [-0.58, 0.881, 0.87, 0.876],
      [0.5, 0.876, 0.853, 0.887],
      [1.4, 0.91, 0.868, 0.84],
      [2.14, 0.899, 0.82, 0.795],
      [2.3, 0.865, 0.796, 0.79],
    ],
  },
  singer: {
    belt: 0.831,
    roof: 1.306,
    radius: 0.321,
    rim: 'fuchs',
    seat: 0.025,
    glass: [-1.64, -0.479, 0.133, 0.804, 0.581, 0.34],
    sections: [
      [-2.066, 0.587, 0.499, 0.58],
      [-1.91, 0.79, 0.65, 0.681],
      [-1.395, 0.904, 0.826, 0.82],
      [-1.13, 0.91, 0.861, 0.84],
      [-0.56, 0.803, 0.836, 0.844],
      [0.42, 0.793, 0.827, 0.845],
      [0.85, 0.836, 0.831, 0.819],
      [1.38, 0.862, 0.838, 0.653],
      [1.75, 0.798, 0.796, 0.566],
      [1.961, 0.708, 0.655, 0.509],
      [2.07, 0.52, 0.463, 0.465],
    ],
  },
  atlantic: {
    belt: 0.935,
    roof: 1.376,
    radius: 0.37,
    rim: 'wire',
    seat: -0.355,
    right: true,
    pods: true,
    split: true,
    glass: [-1.971, -1.052, -0.114, 0.319, 0.49, 0.71],
    sections: [
      [-2.288, 0.276, 0.43, 0.562],
      [-2.05, 0.509, 0.58, 0.79],
      [-1.4, 0.665, 0.824, 0.947],
      [-0.87, 0.701, 0.907, 0.977],
      [-0.25, 0.692, 0.946, 0.999],
      [0.31, 0.64, 0.93, 1.012],
      [0.847, 0.463, 0.893, 1.012],
      [1.76, 0.322, 0.878, 0.989],
      [2.208, 0.283, 0.805, 0.95],
    ],
  },
  bmw507: {
    belt: 0.813,
    roof: 1.236,
    radius: 0.335,
    rim: 'hub',
    seat: -0.232,
    open: true,
    glass: [-1.027, -0.69, 0.188, 0.593, 0.649, 0],
    sections: [
      [-2.111, 0.605, 0.585, 0.66],
      [-1.94, 0.78, 0.765, 0.792],
      [-1.404, 0.809, 0.85, 0.832],
      [-0.89, 0.792, 0.826, 0.819],
      [-0.31, 0.766, 0.781, 0.81],
      [0.289, 0.774, 0.792, 0.809],
      [0.685, 0.796, 0.826, 0.824],
      [1.42, 0.825, 0.871, 0.751],
      [1.85, 0.807, 0.789, 0.67],
      [2.101, 0.659, 0.589, 0.59],
    ],
  },
  zagato: {
    belt: 0.822,
    roof: 1.278,
    radius: 0.335,
    rim: 'wire',
    seat: -0.157,
    right: true,
    glass: [-1.64, -0.807, 0.02, 0.661, 0.582, 0.456],
    sections: [
      [-2.087, 0.673, 0.713, 0.76],
      [-1.904, 0.793, 0.826, 0.848],
      [-1.294, 0.838, 0.906, 0.862],
      [-0.62, 0.796, 0.824, 0.839],
      [0.385, 0.804, 0.806, 0.837],
      [1.194, 0.839, 0.882, 0.834],
      [1.675, 0.809, 0.832, 0.758],
      [1.935, 0.751, 0.712, 0.691],
      [2.084, 0.62, 0.57, 0.636],
    ],
  },
  dawn: {
    belt: 1.034,
    roof: 1.596,
    radius: 0.387,
    rim: 'whitewall',
    seat: 0.018,
    open: true,
    right: true,
    pods: true,
    split: true,
    glass: [-1.574, -1.107, 0.51, 0.813, 0.714, 0],
    sections: [
      [-2.406, 0.612, 0.687, 0.764],
      [-2.16, 0.755, 0.938, 0.995],
      [-1.689, 0.807, 1.019, 1.039],
      [-0.635, 0.824, 1.025, 1.052],
      [0.813, 0.788, 1.029, 1.079],
      [1.057, 0.567, 0.986, 1.12],
      [1.844, 0.38, 0.984, 1.12],
      [2.236, 0.347, 0.979, 1.11],
    ],
  },
  eType: {
    belt: 0.798,
    roof: 1.22,
    radius: 0.332,
    rim: 'wire',
    seat: -0.337,
    right: true,
    glass: [-1.861, -1.017, -0.126, 0.418, 0.567, 0.467],
    sections: [
      [-2.155, 0.52, 0.562, 0.645],
      [-1.959, 0.727, 0.713, 0.753],
      [-1.359, 0.829, 0.832, 0.824],
      [-1.022, 0.814, 0.822, 0.816],
      [-0.58, 0.768, 0.771, 0.789],
      [0.313, 0.765, 0.776, 0.816],
      [1.19, 0.82, 0.819, 0.755],
      [1.583, 0.827, 0.798, 0.693],
      [1.952, 0.745, 0.669, 0.606],
      [2.173, 0.477, 0.489, 0.566],
    ],
  },
  deluxe: {
    belt: 1.04,
    roof: 1.674,
    radius: 0.371,
    rim: 'whitewall',
    seat: -0.056,
    pods: true,
    split: true,
    bench: true,
    glass: [-1.703, -0.951, 0.259, 0.703, 0.632, 0.391],
    sections: [
      [-2.378, 0.564, 0.645, 0.724],
      [-2.154, 0.747, 0.827, 0.907],
      [-1.686, 0.775, 1.008, 1.059],
      [-0.949, 0.788, 1.046, 1.076],
      [0.689, 0.731, 1.03, 1.106],
      [1.122, 0.519, 1, 1.135],
      [1.692, 0.408, 0.944, 1.107],
      [2.108, 0.333, 0.829, 0.985],
      [2.339, 0.228, 0.657, 0.745],
    ],
  },
  willys: {
    belt: 1.053,
    roof: 1.692,
    radius: 0.367,
    rim: 'jeep',
    seat: -0.177,
    open: true,
    glass: [-1.379, -1, 0.382, 0.496, 0.71, 0],
  },
  opala: {
    belt: 0.881,
    roof: 1.354,
    radius: 0.322,
    rim: 'rally',
    seat: -0.037,
    glass: [-1.744, -0.775, 0.112, 0.77, 0.625, 0.46],
    sections: [
      [-2.204, 0.786, 0.863, 0.89],
      [-2.038, 0.85, 0.927, 0.942],
      [-1.442, 0.88, 0.956, 0.948],
      [-0.836, 0.864, 0.933, 0.911],
      [-0.486, 0.849, 0.873, 0.888],
      [0.584, 0.842, 0.871, 0.901],
      [1.376, 0.874, 0.88, 0.861],
      [2.079, 0.843, 0.84, 0.846],
      [2.213, 0.79, 0.799, 0.831],
    ],
  },
  maverick: {
    belt: 0.868,
    roof: 1.338,
    radius: 0.33,
    rim: 'magnum',
    seat: -0.04,
    glass: [-1.697, -0.649, 0.151, 0.797, 0.604, 0.558],
    sections: [
      [-2.21, 0.765, 0.858, 0.921],
      [-2.028, 0.852, 0.924, 0.929],
      [-1.424, 0.892, 0.956, 0.923],
      [-1.053, 0.88, 0.947, 0.913],
      [-0.51, 0.84, 0.866, 0.88],
      [0.716, 0.84, 0.866, 0.895],
      [1.33, 0.879, 0.884, 0.883],
      [1.996, 0.856, 0.823, 0.85],
      [2.191, 0.817, 0.82, 0.809],
    ],
  },
  beetle: {
    belt: 0.945,
    roof: 1.499,
    radius: 0.315,
    rim: 'steel',
    seat: -0.021,
    pods: true,
    glass: [-1.395, -0.702, 0.205, 0.719, 0.548, 0.362],
    sections: [
      [-1.974, 0.342, 0.421, 0.472],
      [-1.836, 0.502, 0.592, 0.714],
      [-1.387, 0.644, 0.848, 1.039],
      [-1.036, 0.683, 0.941, 1.002],
      [-0.372, 0.69, 0.953, 0.98],
      [0.697, 0.685, 0.948, 0.989],
      [0.928, 0.568, 0.879, 0.956],
      [1.353, 0.43, 0.726, 0.868],
      [1.737, 0.371, 0.583, 0.678],
      [1.97, 0.301, 0.399, 0.437],
    ],
  },
};

const { PI, sin, cos, abs, sqrt, max, min } = Math;
const sides = [-1, 1];
const paint = 2,
  metal = 3,
  silver = 0xd6d8d4,
  rubber = 0x181a1c;
const mix = (a, b, u) => a + u * (b - a);
const sample = (n, at) => Array.from({ length: n + 1 }, (_, i) => at(i / n));

// Cubic Hermite interpolation, flattening the tangent at a local extremum
// so the reflected skyline rolls smoothly across a fender.
function sectionAt(rows) {
  const slopes = rows.map((b, i) => {
    const a = rows[i - 1] ?? b,
      c = rows[i + 1] ?? b;
    return b.map((v, j) => ((v - a[j]) * (c[j] - v) < 0 ? 0 : (c[j] - a[j]) / (c[0] - a[0])));
  });
  return (x) => {
    let i = 1;
    while (i < rows.length - 1 && x > rows[i][0]) i++;
    const a = rows[i - 1],
      b = rows[i],
      dx = b[0] - a[0],
      t = min(1, max(0, (x - a[0]) / dx));
    return [1, 2, 3].map(
      (j) =>
        mix(a[j], b[j], t * t * (3 - 2 * t)) + dx * t * (1 - t) * mix(slopes[i - 1][j], -slopes[i][j], t),
    );
  };
}

function contours(p) {
  const { sections, glass, pods, radius, wheelbase } = p;
  const section = sectionAt(sections),
    tail = sections[0][0],
    nose = sections.at(-1)[0];
  const shoulder = p.muscle ? 0.063 : pods ? 0.083 : 0.106;
  const side = (x, y, s, d = 0) => {
    const [w, h] = section(x);
    const top = max(0, 1 - max(0, h - y) / (p.muscle ? 0.093 : 0.144));
    const lower = max(0, 1 - (y - 0.19) / 0.31);
    return [x, y, s * (w - shoulder * top ** 2 - 0.071 * lower ** 2 + d)];
  };
  const deck = (x, z, d = 0) => {
    const [w, h, c] = section(x),
      u = min(1, abs(z) / (w - shoulder));
    return [x, mix(c, h, u * u * (3 - 2 * u)) + d, z];
  };
  const edge = (x, s) => [x, section(x)[1], s * (section(x)[0] - shoulder)];
  const axle = wheelbase / 2,
    arch = radius + 0.044;
  const lower = (x) => {
    const dx = abs(x) - axle;
    return abs(dx) > arch + 0.00001 ? 0.181 : radius + sqrt(max(0, arch ** 2 - dx ** 2));
  };
  function shell(b, color, far) {
    const xs = sample(far ? 14 : 48, (u) => mix(tail, nose, u));
    for (const s of sides) xs.push(...sample(far ? 6 : 22, (t) => s * axle - arch * cos(PI * t)));
    const rows = [];
    for (const x of [...new Set(xs)].sort((a, b) => a - b)) {
      const dx = x - Math.sign(x) * axle;
      if (abs(dx + arch) < 0.00001) rows.push([x, 0.181]);
      rows.push([x, lower(x)]);
      if (abs(dx - arch) < 0.00001) rows.push([x, 0.181]);
    }
    for (const s of sides) {
      b.surface(
        rows.length - 1,
        far ? 2 : 11,
        (u, v, i) => {
          const [x, y] = rows[i];
          return side(x, mix(y, section(x)[1], 1 - (1 - v) ** 1.45), s);
        },
        color,
        paint,
        '',
        s < 0,
      );
      for (const a of [-axle, axle]) {
        const at = (u, r = arch) => [a - r * cos(PI * u), radius + r * sin(PI * u)];
        const well = s * (p.track / 2 - p.tyre * 0.56);
        b.surface(
          far ? 6 : 24,
          1,
          (u, v) => {
            const [x, y] = at(u);
            return [x, mix(0.185, y, v), well];
          },
          rubber,
          0,
          '',
          s < 0,
        );
        if (!pods && !far) {
          b.surface(
            24,
            1,
            (u, v) => {
              const [x, y] = at(u);
              return [x, y, mix(side(x, y, s)[2], well, v)];
            },
            rubber,
            0,
            '',
            s > 0,
          );
          b.surface(
            24,
            2,
            (u, v) => side(...at(u, arch + v * 0.023), s, 0.009 - 0.006 * v),
            color,
            paint,
            '',
            s < 0,
          );
        }
      }
    }
    // Keep the passenger compartment hollow, including on the roadsters.
    for (const [a, c] of [
      [tail, glass[0]],
      [glass[3], nose],
    ]) {
      b.surface(
        far ? 6 : 26,
        far ? 6 : 26,
        (u, v) => {
          const x = mix(a, c, v);
          return deck(x, (2 * u - 1) * edge(x, 1)[2]);
        },
        color,
        paint,
      );
    }
    for (const x of [nose, tail]) {
      b.surface(
        far ? 6 : 30,
        far ? 2 : 12,
        (u, v) => {
          const f = 2 * u - 1,
            top = deck(x, f * edge(x, 1)[2])[1];
          const y = mix(0.181, top, v);
          return [x, y, f * side(x, y, 1)[2]];
        },
        color,
        paint,
        '',
        x > 0,
      );
    }
    b.box(0, 0.209, 0, 2 * (axle + 0.3), 0.064, p.track - p.tyre - 0.025, rubber);
  }
  return { section, side, deck, edge, tail, nose, axle, arch, shell };
}

// The pre-war fenders and Beetle wings project out from the narrower
// centre shell. The return lip follows the wheel opening, not the bonnet.
function fenders(b, p, h, color, far) {
  const { axle, arch } = h,
    { radius: r, kind } = p;
  const beetle = kind === 'beetle',
    bug = kind === 'atlantic',
    royce = kind === 'dawn';
  for (const s of sides) {
    for (const end of sides) {
      const a = end * axle,
        front = end > 0;
      const left = front ? (bug ? 1.47 : beetle ? 0.69 : 1.23) : -h.tail - axle - 0.025;
      const right = front ? (bug ? 0.8 : h.nose - axle - 0.026) : beetle ? 0.615 : 0.895;
      const cap = 2 * r + (beetle ? 0.186 : bug ? 0.201 : 0.21);
      const top = (t) => {
        const dx = t * (t < 0 ? left : right);
        const x = a + dx;
        const y = cap - (cap - 0.272) * (1 - sqrt(max(0, 1 - t * t)));
        return [x, y, s * (p.track * 0.5 - 0.03 * abs(t))];
      };
      const cross = (t, v) => {
        const [x, y, z] = top(t);
        const dx = x - a,
          under = abs(dx) < arch ? r + sqrt(arch ** 2 - dx ** 2) : 0.226;
        const w = p.width / 2 - 0.014 - 0.089 * abs(t) ** 3;
        if (v < 0) {
          const inner = Math.min(p.track / 2 - 0.235, h.section(x)[0] - 0.097);
          return [x, y - (y - 0.226) * v ** 4, mix(z, s * inner, -v)];
        }
        return [x, mix(y, under, 1 - cos(v * PI * 0.5)), mix(z, s * w, sin(v * PI * 0.5))];
      };
      const ts = [
        ...sample(12, (u) => -1 + u * (1 - arch / left)),
        ...sample(far ? 8 : 26, (u) => {
          const dx = -arch * cos(PI * u);
          return dx / (dx < 0 ? left : right);
        }),
        ...sample(12, (u) => mix(arch / right, 1, u)),
      ];
      b.surface(ts.length - 1, far ? 4 : 16, (u, v, i) => cross(ts[i], 2 * v - 1), color, paint, '', s > 0);
      b.surface(
        ts.length - 1,
        1,
        (u, v, i) => {
          const [x, y, z] = cross(ts[i], 1);
          return [x, y, mix(z, s * (p.track / 2 - p.tyre * 0.56), v)];
        },
        rubber,
        0,
        '',
        s > 0,
      );
      for (const k of sides) {
        b.surface(
          14,
          1,
          (u, v) => {
            const [x, y, z] = cross(k, 2 * u - 1);
            return [x, mix(0.226, y, v), z];
          },
          color,
          paint,
          '',
          s === k,
        );
      }
      if (far) continue;
      if (bug) {
        b.tube(
          sample(36, (t) => top(2 * t - 1)),
          0.01,
          0x484c56,
          metal,
        );
        for (let j = -14; j <= 14; j++) {
          const [x, y, z] = top(j / 15);
          b.ball(x, y + 0.009, z, 0.008, 0.008, 0.009, silver, metal);
        }
      }
      const lip = sample(26, (t) => {
        const dx = -arch * cos(t * PI);
        const [x, , z] = cross(dx / (dx < 0 ? left : right), 1);
        return [x, r + arch * sin(PI * t), z];
      });
      b.tube(lip, 0.009, royce ? silver : color, royce ? metal : paint);
    }
    const step = beetle ? 0.727 : p.width * 0.458;
    b.box(0, 0.223, s * step, 2 * (axle - arch), 0.056, 0.168, rubber);
    b.box(0, 0.23, s * (step + 0.081), 2 * (axle - arch), 0.026, 0.012, silver, metal);
  }
}

function greenhouse(b, p, h, color, inside, far) {
  const {
    glass: [start, rear, front, end, half, inset],
    roof,
    kind,
  } = p;
  const bug = kind === 'atlantic',
    vw = kind === 'beetle',
    round = bug || vw || kind === 'deluxe';
  const bow = round ? 0.104 : p.muscle ? 0.046 : 0.075;
  const frame = p.muscle ? color : silver;
  const mode = p.muscle ? paint : metal;
  const rail = (t, s) => {
    const hump = sin(t * PI);
    return [mix(rear, front, t), roof - bow - 0.057 * (1 - hump), s * (half + 0.023 * hump)];
  };
  const canopy = (q, t) => {
    const [x, y, w] = rail(t, 1);
    return [x, y + bow * (1 - q ** 4) + 0.057 * (1 - sin(PI * t)) * 0.35 * (1 - q * q), q * w];
  };
  const glass = (cols, rows, fn) =>
    b.surface(cols, rows, fn, far ? 0x263744 : 0xffffff, 0, far ? '' : 'tint');
  if (!p.open) {
    for (const rev of [false, true]) {
      if (!inside && rev) continue;
      b.surface(
        far ? 6 : 22,
        far ? 4 : 14,
        (u, t) => {
          const [x, y, z] = canopy(2 * u - 1, t);
          return [x, y - (rev ? 0.015 : 0), z];
        },
        rev ? 0x544d44 : color,
        rev ? 0 : paint,
        '',
        rev,
      );
    }
    if (bug) {
      b.tube(
        sample(30, (t) => canopy(0, t)),
        0.022,
        0x404755,
        metal,
      );
      for (let j = 0; j < 18; j++) {
        const [x, y] = canopy(0, j / 18);
        b.ball(x, y + 0.02, 0, 0.01, 0.01, 0.012, silver, metal);
      }
    }
  }
  for (const s of sides) {
    if (p.open && s < 0) continue;
    const x = s > 0 ? end : start;
    const at = (q, v) => {
      const base = h.deck(x, q * h.edge(x, 1)[2]);
      const top = canopy(q, s > 0 ? 1 : 0);
      const bend = (s > 0 ? 0.041 : round ? 0.115 : 0.063) * sin(v * PI);
      return [
        mix(base[0], top[0], v) + s * bend,
        mix(base[1], top[1], v) + 0.4 * bend,
        mix(base[2], top[2], v),
      ];
    };
    const back = s < 0;
    const surround = back ? (bug ? 0.3 : round ? 0.214 : 0.124) : 0.045;
    const bottom = back ? (bug ? 0.194 : round ? 0.153 : 0.048) : 0.012;
    const top = back && round ? 0.858 : 0.977;
    const pane = (u, v) => at((2 * u - 1) * (1 - surround), mix(bottom, top, v));
    if (far || !inside) glass(far ? 4 : 16, far ? 3 : 9, pane);
    for (const [q1, q2, v1, v2] of [
      [-1, -1 + surround, 0, 1],
      [1 - surround, 1, 0, 1],
      [-1 + surround, 1 - surround, 0, bottom],
      [-1 + surround, 1 - surround, top, 1],
    ]) {
      b.surface(
        16,
        8,
        (u, v) => at(mix(q1, q2, u), mix(v1, v2, v)),
        p.open ? frame : color,
        p.open ? mode : paint,
        '',
        s > 0,
      );
    }
    if (far) continue;
    const border = (fn, r, c = silver, m = metal) => b.tube(sample(15, fn), r, c, m);
    for (const k of [0, 1]) {
      border((t) => pane(t, k), 0.009);
      border((t) => pane(k, t), 0.01);
      border((t) => at(2 * k - 1, t), p.open ? 0.019 : 0.024, frame, mode);
      if (inside && !back && !p.open) {
        border(
          (t) => {
            const [X, Y, Z] = at(2 * k - 1, t);
            return [X - 0.019, Y - 0.006, Z * 0.973];
          },
          0.025,
          rubber,
          0,
        );
      }
    }
    if (p.open) border((t) => at(2 * t - 1, 1), 0.018);
    if (p.split) border((t) => at(0, t), bug ? 0.019 : 0.012, bug ? 0x363d49 : silver);
    if (back && bug) {
      for (let i = 0; i < 11; i++) {
        const [x, y] = at(0, i / 11);
        b.ball(x - 0.012, y + 0.011, 0, 0.009, 0.009, 0.01, silver, metal);
      }
    }
    if (!back)
      for (const k of [-1, 1]) {
        const wiper = (u, v) => {
          const [x, y, z] = at(u, v);
          return [x + 0.012, y + 0.009, z];
        };
        b.bar(wiper(k * 0.56, 0.034), wiper(k * 0.328, 0.112), 0.008, rubber);
        b.bar(wiper(k * 0.088, 0.127), wiper(k * 0.65, 0.109), 0.009, rubber);
      }
  }
  if (p.open) {
    const [x, y, w] = h.edge(start, 1);
    for (let j = 0; j < 3; j++)
      b.ball(
        x - j * 0.094,
        y + 0.035 + j * 0.024,
        0,
        0.161,
        0.069,
        w + 0.04 - j * 0.022,
        kind === 'dawn' ? 0x35252c : 0x292633,
      );
    return;
  }
  for (const s of sides) {
    const at = (u, v) => {
      const base = h.edge(mix(start, end, u), s);
      const top = rail(u, s);
      return [
        mix(base[0], top[0], v) + sin(v * PI) * mix(round ? -0.115 : -0.063, 0.041, u),
        mix(base[1], top[1], v) + 0.02 * sin(v * PI),
        mix(base[2], top[2], v) + s * 0.019 * sin(PI * v),
      ];
    };
    // C-pillar narrows towards the gutter. Round the trailing corner of
    // the rear quarter light independently from the windscreen rake.
    const boundary = (v) => mix(inset / (end - start), 0.058, v) + 0.055 * abs(2 * v - 1) ** 5;
    const pane = (u, v) => at(mix(boundary(v), 0.983, u), v);
    glass(far ? 5 : 18, far ? 3 : 10, pane);
    b.surface(10, 14, (u, v) => at(boundary(v) * u, v), color, paint, '', s < 0);
    b.surface(2, 9, (u, v) => at(0.983 + 0.017 * u, v), color, paint, '', s < 0);
    if (far) continue;
    for (const k of [0, 1]) {
      b.tube(
        sample(16, (t) => pane(k, t)),
        0.011,
        silver,
        metal,
      );
      b.tube(
        sample(20, (t) => pane(t, k)),
        0.012,
        silver,
        metal,
      );
    }
    const post = p.seat - 0.445;
    const division = (v) => (post - mix(start, rear, v)) / (mix(end, front, v) - mix(start, rear, v));
    if (!bug)
      b.tube(
        sample(8, (t) => at(max(division(t), boundary(t)), t)),
        vw ? 0.041 : 0.014,
        vw ? color : silver,
        vw ? paint : metal,
      );
    if (vw || p.kind === 'deluxe' || kind === 'opala')
      b.tube(
        sample(8, (t) => at(0.874 + 0.092 * t, t)),
        0.012,
        silver,
        metal,
      );
    b.tube(
      sample(18, (t) => rail(t, s)),
      0.016,
      frame,
      mode,
    );
  }
}

function build(p, b, brake, map, tag, color, inside, wing, far = false) {
  const h = p.hull;
  if (p.kind === 'willys') willysBody(b, brake, p, map, tag, color, inside, far);
  else {
    h.shell(b, color, far);
    if (p.pods) fenders(b, p, h, color, far);
    greenhouse(b, p, h, color, inside, far);
    if (!far) details(b, brake, p, map, tag, color, inside);
  }
  if (wing) {
    const x = -p.length * 0.397;
    const y = h ? h.deck(x, 0)[1] : 1.04;
    for (const s of sides) b.box(x, y + 0.159, s * 0.37, 0.12, 0.34, 0.036, rubber);
    b.box(x, y + 0.328, 0, 0.307, 0.05, p.width * 0.92, rubber, 0, '', null, 0, 0, -0.104);
  }
}

export const classicModels = Object.fromEntries(
  Object.entries(classics).map(([type, spec]) => {
    const kind = type.startsWith('beetle') ? 'beetle' : type;
    const p = { ...spec, ...profiles[kind], kind };
    p.tyre = kind === 'singer' ? 0.238 : p.rim === 'wire' ? 0.165 : p.pods ? 0.172 : 0.204;
    p.muscle = ['boss429', 'opala', 'maverick'].includes(kind);
    p.driverSide = (p.right ? 1 : -1) * (kind === 'atlantic' ? 0.304 : min(0.382, p.width * 0.211));
    if (p.sections) p.hull = contours(p);
    return [
      type,
      {
        classic: p,
        belt: p.belt,
        roof: p.roof,
        axle: p.wheelbase / 2,
        track: p.track,
        body: (b, brake, map, tag, color, inside, wing) => build(p, b, brake, map, tag, color, inside, wing),
        wheel: (b) => classicWheel(b, p),
      },
    ];
  }),
);

export function distantClassic(scene, b, type, color, wing) {
  const p = classicModels[type].classic;
  build(p, b, null, null, null, color, false, wing, true);
  for (const s of sides)
    for (const a of sides) {
      const x = (a * p.wheelbase) / 2;
      b.cylinder(x, p.radius, (s * p.track) / 2, p.radius, p.tyre, rubber, 0, 1, 14, PI / 2);
      b.cylinder(
        x,
        p.radius,
        (s * (p.track + p.tyre + 0.01)) / 2,
        p.radius * 0.56,
        0.022,
        silver,
        metal,
        1,
        12,
        PI / 2,
      );
    }
  if (p.hull) {
    const { nose, tail } = p.hull;
    for (const s of sides) {
      b.ball(nose, 0.58, s * 0.53, 0.056, 0.083, 0.092, 0xffedc1);
      b.ball(tail, 0.567, s * 0.496, 0.041, 0.049, 0.104, 0xcc2022);
    }
  }
  const g = b.build(scene);
  g.userData.disposeGeometry = true;
  return g;
}
