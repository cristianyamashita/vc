import * as T from 'three';
import { maverickStripe } from './classics.js';

// Metres from the midpoint between the axles, +X towards the grille.
export const maverickProfile = {
  belt: 0.872,
  roof: 1.342,
  radius: 0.326,
  rim: 'maverick',
  seat: -0.04,
  glass: [-1.735, -0.82, 0.172, 0.728, 0.611, 0.67],
  sections: [
    [-2.196, 0.798, 0.844, 0.886],
    [-2.151, 0.838, 0.88, 0.91],
    [-2.02, 0.864, 0.906, 0.917],
    [-1.735, 0.884, 0.931, 0.94],
    [-1.39, 0.892, 0.933, 0.94],
    [-1.12, 0.888, 0.905, 0.93],
    [-0.65, 0.857, 0.879, 0.902],
    [-0.1, 0.846, 0.869, 0.891],
    [0.48, 0.85, 0.868, 0.891],
    [0.728, 0.861, 0.872, 0.901],
    [1.14, 0.884, 0.877, 0.887],
    [1.39, 0.887, 0.869, 0.876],
    [1.84, 0.875, 0.838, 0.84],
    [2.058, 0.852, 0.819, 0.816],
    [2.14, 0.826, 0.803, 0.795],
  ],
};

const { PI, sin, cos, abs, sqrt, min, max } = Math;
const sides = [-1, 1],
  lit = 1,
  paint = 2,
  metal = 3;
const black = 0x090b0e,
  rubber = 0x1b1d20,
  steel = 0x888d92,
  chrome = 0xe9e9e6;
const mix = (a, b, t) => a + (b - a) * t;
const sat = (x) => max(0, min(1, x));
const smooth = (t) => sat(t) ** 2 * (3 - 2 * sat(t));
const sample = (n, at) => Array.from({ length: n + 1 }, (_, i) => at(i / n));
const curve = (t, e) => Math.sign(t) * abs(t) ** e;
const archWidth = 0.366,
  flare = 0.049;
const archHeight = (a) => (a > 0 ? 0.371 : 0.34);
const crease = (x) => 0.552 - 0.009 * x + 0.014 * smooth(-x - 0.78);

// Sweep one connected strip along each moulding. Carry the frame from the
// previous section so curved trim has continuous highlights and no end caps
// between samples.
function moulding(b, points, radius, color, mode = 0, sides = 5) {
  const path = points.map((p) => new T.Vector3(...p));
  const normal = new T.Vector3(0, 1, 0);
  const tangent = new T.Vector3(),
    binormal = new T.Vector3();
  b.surface(
    sides,
    path.length - 1,
    (u, v, i, j) => {
      if (!i) {
        tangent.subVectors(path[j + 1] ?? path[j], path[j - 1] ?? path[j]).normalize();
        if (abs(normal.dot(tangent)) > 0.99) {
          if (abs(tangent.x) < 0.9) normal.set(1, 0, 0);
          else normal.set(0, 1, 0);
        }
        binormal.crossVectors(tangent, normal).normalize();
        normal.crossVectors(binormal, tangent);
      }
      return path[j]
        .clone()
        .addScaledVector(normal, radius * cos(2 * PI * u))
        .addScaledVector(binormal, radius * sin(2 * PI * u))
        .toArray();
    },
    color,
    mode,
  );
}

// The apron rolls under the bumpers and the rocker rises at both ends.
// Trim and panel gaps use the same surfaces as the sheet metal.
export function maverickHull(p, section) {
  const tail = p.sections[0][0],
    nose = p.sections.at(-1)[0];
  const shoulder = 0.102;
  function wrap(x, y, z) {
    const f = x > 0;
    const turn = smooth((abs(x) - 1.76) / (f ? 0.38 : 0.436));
    const bow = (f ? 0.054 : 0.028) * (z / 0.84) ** 2;
    const tuck = (f ? 0.184 : 0.145) * sat((0.477 - y) / 0.218) ** 2;
    return x - Math.sign(x) * turn * (bow + tuck);
  }
  const sill = (x) => 0.212 + 0.067 * smooth((abs(x) - 1.32) / 0.85);
  const edge = (x, s) => {
    const [w, y] = section(x);
    return [x, y, s * (w - shoulder)];
  };
  const side = (x, y, s, d = 0) => {
    const [w, h] = section(x);
    const roll = shoulder * sat(1 - (h - y) / 0.163) ** 2.6;
    const below = sat((crease(x) - y) / 0.35);
    const waist = 0.016 * smooth(below * 6) + 0.061 * below ** 2.5;
    const z = w - roll - waist - 0.015 * sin(PI * sat((y - crease(x)) / (h - crease(x))));
    return [wrap(x, y, z), y, s * (z + d)];
  };
  const deck = (x, z, d = 0) => {
    const [w, h, c] = section(x);
    const t = sat(abs(z) / (w - shoulder));
    const flute = x > 0 ? 0.032 * smooth((x - 0.728) / 0.42) * (1 - smooth((x - 1.84) / 0.3)) : 0;
    const y = mix(c, h, smooth(t)) - flute * smooth((t - 0.32) / 0.13) * smooth((1 - t) / 0.44);
    return [wrap(x, y, z), y + d, z];
  };
  return { section, side, deck, edge, sill, wrap, tail, nose };
}

function shell(b, p, color, far) {
  const { side, section, deck, edge, wrap, sill, tail, nose } = p.hull;
  const axle = p.wheelbase / 2;
  const segments = far ? 8 : 30;
  const arch = (a, t, d = 0) => [
    a - (archWidth + d) * cos(PI * t),
    p.radius + (archHeight(a) + d) * sin(PI * t),
  ];
  const rows = [];
  let start = tail;
  for (const a of [-axle, axle]) {
    const end = a - archWidth;
    rows.push(
      ...sample(far ? 5 : 24, (t) => {
        const x = mix(start, end, t);
        return [x, sill(x)];
      }),
    );
    rows.push(...sample(segments, (t) => arch(a, t)));
    start = a + archWidth;
  }
  rows.push(
    ...sample(far ? 5 : 22, (t) => {
      const x = mix(start, nose, t);
      return [x, sill(x)];
    }),
  );
  // Keep the door crease level and share height samples at the corners
  // where the flanks meet the curved front and rear valances.
  const levels = far ? 5 : 16;
  const height = (x, bottom, top, v) => {
    const fold = max(bottom, crease(x));
    return v < 0.375 ? mix(bottom, fold, v / 0.375) : mix(fold, top, 1 - ((1 - v) / 0.625) ** 1.5);
  };
  for (const s of sides) {
    b.surface(
      rows.length - 1,
      levels,
      (u, v, i) => {
        const [x, bottom] = rows[i];
        return side(x, height(x, bottom, section(x)[1], v), s);
      },
      color,
      paint,
      '',
      s < 0,
    );
    const well = s * (p.track / 2 - p.tyre * 0.57);
    b.surface(
      rows.length - 1,
      1,
      (u, v, i) => {
        const [x, y, z] = side(...rows[i], s);
        return [x, y, mix(z, well, v)];
      },
      black,
      0,
      '',
      s > 0,
    );
    for (const a of [-axle, axle]) {
      b.surface(
        segments,
        1,
        (u, v) => {
          const [x, y] = arch(a, u);
          return [x, mix(0.195, y, v), well];
        },
        black,
        0,
        '',
        s < 0,
      );
      if (far) continue;
      // Stamped lip with a short vertical leg below either end of the arch.
      const lip = (u, v, i) => {
        const d = v * flare;
        const [x, y] = arch(a, sat((i - 1) / segments), d);
        return side(x, i === 0 || i === segments + 2 ? sill(x) : y, s, 0.003 + 0.013 * (1 - v ** 2));
      };
      b.surface(segments + 2, 4, lip, color, paint, '', s < 0);
      moulding(
        b,
        sample(segments + 2, (t) => lip(t, 0, t * (segments + 2))),
        0.004,
        chrome,
        metal,
      );
    }
  }
  for (const [a, end] of [
    [tail, p.glass[0]],
    [p.glass[3], nose],
  ]) {
    b.surface(
      far ? 10 : 44,
      far ? 5 : 30,
      (u, v) => {
        const x = mix(a, end, v);
        return deck(x, (2 * u - 1) * edge(x, 1)[2]);
      },
      color,
      paint,
    );
  }
  for (const x of [nose, tail]) {
    b.surface(
      far ? 10 : 44,
      levels,
      (u, v) => {
        const q = 2 * u - 1;
        const y = height(x, sill(x), deck(x, q * edge(x, 1)[2])[1], v);
        const z = q * side(x, y, 1)[2];
        return [wrap(x, y, z), y, z];
      },
      color,
      paint,
      '',
      x > 0,
    );
  }
  b.box(0, 0.223, 0, 3.498, 0.064, 1.21, black);
}

// Match each pillar to both adjoining panes. The broad sail panel carries
// the roof down past the small, independently framed rear quarter light.
function roof(b, p, color, inside, far) {
  const [back, rear, front, cowl, half] = p.glass;
  const { deck, edge } = p.hull;
  const canopy = (q, t) => {
    const bow = sin(t * PI);
    const y = mix(1.252, 1.294, t) + 0.067 * bow;
    return [mix(rear, front, t), y - 0.049 * q ** 4, q * (half + 0.026 * bow)];
  };
  const screen = (end, q, v) => {
    const x = end > 0 ? cowl : back;
    const low = deck(x, q * edge(x, 1)[2]);
    const high = canopy(q, end > 0 ? 1 : 0);
    const bend = sin(PI * v);
    return [
      mix(low[0], high[0], v) + end * bend * (0.04 - 0.023 * q * q),
      mix(low[1], high[1], v) + bend * (end > 0 ? 0.014 : 0.019),
      mix(low[2], high[2], v) + 0.012 * bend * q,
    ];
  };
  const pane = (fn, reverse) => {
    if (!inside)
      b.surface(far ? 7 : 22, far ? 4 : 12, fn, far ? 0x25313b : 0xffffff, 0, far ? '' : 'tint', reverse);
    if (far) return;
    for (const k of [0, 1]) {
      for (const path of [sample(20, (t) => fn(t, k)), sample(12, (t) => fn(k, t))]) {
        moulding(b, path, 0.013, rubber);
        moulding(
          b,
          path.map(([x, y, z]) => [x, y + 0.009, z * 1.011]),
          0.007,
          chrome,
          metal,
        );
      }
    }
  };
  b.surface(far ? 8 : 24, far ? 5 : 14, (u, v) => canopy(2 * u - 1, v), color, paint);
  if (!far)
    b.surface(
      12,
      8,
      (u, v) => {
        const [x, y, z] = canopy(2 * u - 1, v);
        return [x, y - 0.015, z];
      },
      rubber,
      0,
      '',
      true,
    );
  for (const s of sides) {
    const rearGlass = s < 0;
    const low = rearGlass ? 0.18 : 0.026,
      high = rearGlass ? 0.928 : 0.978;
    const width = (t) => (rearGlass ? 0.839 : 0.947) - 0.046 * (2 * t - 1) ** 10;
    const at = (q, t) => screen(s, q, mix(low, high, t));
    const glass = (u, t) => at((2 * u - 1) * width(t), t);
    const lining = ([x, y, z]) => [x - s * 0.009, y - 0.014, z * 0.99];
    pane(glass, s > 0);
    for (const k of sides) {
      b.surface(
        far ? 2 : 6,
        far ? 4 : 12,
        (u, v) => at(k * mix(width(v), 1, u), v),
        color,
        paint,
        '',
        s === k,
      );
      const a = k < 0 ? 0 : high,
        end = k < 0 ? low : 1;
      b.surface(far ? 6 : 24, 3, (u, v) => screen(s, 2 * u - 1, mix(a, end, v)), color, paint, '', s > 0);
      if (far) continue;
      b.surface(3, 12, (u, v) => lining(at(k * mix(width(v), 1, u), v)), rubber, 0, '', s !== k);
      b.surface(18, 2, (u, v) => lining(screen(s, 2 * u - 1, mix(a, end, v))), rubber, 0, '', s < 0);
      if (inside) {
        const corner = lining(screen(s, k, 1));
        b.ball(...corner, 0.031, 0.021, 0.032, rubber);
      }
      moulding(
        b,
        sample(14, (t) => screen(s, k, t)),
        rearGlass ? 0.009 : 0.018,
        color,
        paint,
      );
      if (inside)
        moulding(
          b,
          sample(12, (t) => {
            const [x, y, z] = screen(s, k, t);
            return [x - 0.012 * s, y - 0.009, z * 0.978];
          }),
          0.022,
          rubber,
        );
      if (!rearGlass) {
        const wiper = (q, t) => {
          const [x, y, z] = screen(s, q, t);
          return [x + 0.011, y + 0.012, z];
        };
        const pivot = 0.44 * k;
        b.ball(...wiper(pivot, 0.026), 0.016, 0.019, 0.016, steel, metal);
        b.bar(wiper(pivot, 0.03), wiper(pivot + 0.123, 0.088), 0.007, steel, metal);
        moulding(
          b,
          sample(7, (t) => wiper(pivot - 0.184 + 0.582 * t, 0.106 - 0.032 * t)),
          0.007,
          rubber,
        );
      }
    }
    const side = (u, v) => {
      const base = edge(mix(back, cowl, u), s),
        top = canopy(s, u);
      const bend = sin(PI * v);
      return [
        mix(base[0], top[0], v) + 0.017 * (2 * u - 1) * bend,
        mix(base[1], top[1], v) + mix(0.019, 0.014, u) * bend,
        mix(base[2], top[2], v) + s * 0.012 * bend,
      ];
    };
    const start = (v) => mix(p.glass[5] / (cowl - back), 0.151, v) + 0.044 * (2 * v - 1) ** 8;
    const end = (v) => 0.977 - 0.023 * v ** 8;
    pane((u, v) => side(mix(start(v), end(v), u), v), s < 0);
    for (const k of sides) {
      const pillar = (u, v) => side(k < 0 ? u * start(v) : mix(end(v), 1, u), v);
      b.surface(far ? 3 : 12, far ? 4 : 12, pillar, color, paint, '', s < 0);
      if (!far)
        b.surface(
          8,
          10,
          (u, v) => {
            const [x, y, z] = pillar(u, v);
            return [x, y, z * 0.982];
          },
          rubber,
          0,
          '',
          s > 0,
        );
    }
    if (far) continue;
    const post = (v, d) => {
      const x = -0.437 + d - 0.035 * v;
      const left = side(0, v)[0],
        right = side(1, v)[0];
      return side((x - left) / (right - left), v);
    };
    b.surface(2, 8, (u, v) => post(v, 0.052 * (u - 0.5)), black, 0, '', s < 0);
    b.surface(2, 8, (u, v) => post(v, 0.052 * (u - 0.5)), rubber, 0, '', s > 0);
    for (const k of sides)
      moulding(
        b,
        sample(8, (t) => post(t, k * 0.023)),
        0.008,
        chrome,
        metal,
      );
    moulding(
      b,
      sample(24, (t) => canopy(s, t)),
      0.015,
      color,
      paint,
    );
    moulding(
      b,
      sample(24, (t) => canopy(s * 1.015, t)),
      0.006,
      chrome,
      metal,
    );
  }
}

function bonnet(b, p, stripe, far) {
  const { deck, nose, tail } = p.hull;
  const cowl = p.glass[3],
    rear = p.glass[0];
  for (const s of sides) {
    if (stripe) {
      b.surface(
        far ? 5 : 15,
        far ? 9 : 28,
        (u, v) => deck(mix(cowl + 0.07, nose, v), s * (0.012 + u * (0.344 - v * 0.048)), 0.003),
        stripe,
        0,
        '',
        s < 0,
      );
    }
    if (far) continue;
    moulding(
      b,
      sample(28, (t) => deck(mix(cowl + 0.057, nose, t), s * (0.585 - 0.065 * t), 0.003)),
      0.003,
      rubber,
    );
    moulding(
      b,
      sample(12, (t) => deck(mix(tail, rear, t), s * (0.677 - 0.055 * t), 0.002)),
      0.003,
      rubber,
    );
  }
  if (far) return;
  moulding(
    b,
    sample(34, (t) => deck(cowl + 0.057, (t - 0.5) * 1.17, 0.004)),
    0.003,
    rubber,
  );
  for (let j = -25; j <= 25; j++) {
    const z = j * 0.018;
    b.bar(deck(cowl + 0.012, z, 0.002), deck(cowl + 0.041, z, 0.002), 0.003, rubber, 0, 4);
  }
  if (!stripe) return;
  const scoop = (q, t) =>
    deck(0.82 + 0.665 * t, q * (0.298 - 0.05 * t), 0.005 + 0.071 * smooth(t) * (1 - q ** 6));
  b.surface(22, 15, (u, v) => scoop(2 * u - 1, v), stripe);
  b.surface(
    22,
    3,
    (u, v) => {
      const [x, y, z] = scoop(2 * u - 1, 1);
      return [x - 0.019 * (1 - v), mix(deck(x, z)[1], y, v), z];
    },
    black,
    0,
    '',
    true,
  );
  moulding(
    b,
    sample(22, (u) => scoop(2 * u - 1, 1)),
    0.006,
    stripe,
  );
  for (const k of [0.021, 0.039])
    moulding(
      b,
      sample(12, (t) => deck(1.48, 0.403 * (t - 0.5), k)),
      0.003,
      0x45474c,
    );
}

function flanks(b, p, map, stripe, inside, far) {
  const { side, section } = p.hull;
  const axle = p.wheelbase / 2;
  for (const s of sides) {
    // Cut each tape end parallel to the flare, with a narrow paint gap.
    const cut = (end, direction, dy) => {
      const ry = archHeight(end) + flare;
      const h = (crease(end * axle + direction * 0.36) + dy - p.radius) / ry;
      return end * axle + direction * ((archWidth + flare) * sqrt(1 - h * h) + 0.01);
    };
    for (const span of [-1, 0, 1]) {
      const strip = (t, y, offset) => {
        const a = span < 0 ? -2.128 : cut(span || -1, 1, y);
        const end = span > 0 ? 2.063 : cut(span || 1, -1, y);
        const x = mix(a, end, t);
        return side(x, crease(x) + y, s, offset);
      };
      if (stripe) {
        b.surface(far ? 6 : 28, 3, (u, v) => strip(u, -0.048 + 0.057 * v, 0.005), stripe, 0, '', s < 0);
        if (!far)
          for (const y of [-0.06, 0.021])
            moulding(
              b,
              sample(24, (t) => strip(t, y, 0.005)),
              0.0032,
              stripe,
              0,
              4,
            );
      } else if (!far)
        moulding(
          b,
          sample(24, (t) => strip(t, 0, 0.003)),
          0.004,
          chrome,
          metal,
        );
    }
    if (far) continue;
    const seam = [-0.437, 0.667].map((x, i) =>
      sample(22, (t) => {
        const X = x + (i ? -0.019 : 0.071) * t ** 10;
        return side(X, mix(section(X)[1], 0.296, t), s, 0.006);
      }),
    );
    moulding(
      b,
      [...seam[0], ...sample(13, (t) => side(mix(-0.366, 0.648, t), 0.296, s, 0.005)), ...seam[1].reverse()],
      0.003,
      rubber,
    );
    moulding(
      b,
      sample(23, (t) => side(mix(-0.91, 0.91, t), 0.229, s, 0.006)),
      0.007,
      steel,
      metal,
    );
    b.ball(...side(-0.331, 0.771, s, 0.009), 0.082, 0.017, 0.012, rubber);
    b.ball(...side(-0.331, 0.778, s, 0.025), 0.087, 0.014, 0.019, chrome, metal);
    b.cylinder(...side(-0.37, 0.728, s, 0.01), 0.016, 0.013, chrome, metal, 1, 14, PI / 2);
    b.box(...side(-0.37, 0.728, s, 0.018), 0.002, 0.014, 0.003, black);
    const mx = p.seat + 0.561,
      my = p.belt + 0.103,
      mz = (p.width / 2 + 0.061) * s;
    b.ball(...side(mx, 0.81, s, 0.011), 0.064, 0.022, 0.02, chrome, metal);
    b.bar(side(mx, 0.809, s, 0.017), [mx, my - 0.031, mz], 0.015, chrome, metal);
    if (!inside) {
      b.ball(mx, my, mz, 0.073, 0.052, 0.084, stripe ? rubber : chrome, stripe ? 0 : metal);
      b.ball(mx - 0.047, my, mz, 0.025, 0.045, 0.073, steel, metal);
    }
    for (const x of [-1.925, 1.888]) {
      const y = crease(x) - 0.014;
      const pos = (d) => side(x, y, s, d);
      const angle = (-s * (side(x + 0.05, y, 1)[2] - side(x - 0.05, y, 1)[2])) / 0.1;
      b.box(...pos(0.01), 0.163, 0.063, 0.012, chrome, metal, '', null, 0, angle);
      b.box(...pos(0.018), 0.142, 0.042, 0.009, x > 0 ? 0xe37416 : 0xa30e19, lit, '', null, 0, angle);
    }
    const badge = map('unit-road-maverick-script', 512, 96, (ctx) => {
      ctx.font = 'italic bold 80px Georgia';
      ctx.textAlign = 'center';
      for (const k of [4, 0]) {
        ctx.fillStyle = k ? '#232529' : '#e4e4de';
        ctx.fillText('Maverick', 256 + k, 72 + k, 488);
      }
    });
    b.face(...side(0.832, 0.638, s, 0.008), 0.176, 0.04, badge, 0xffffff, 0, 0, (s < 0 ? PI : 0) - 0.067 * s);
  }
}

// Local depth increases outwards at both ends. Carry the crown of the
// fascia through the lamp bezels, grille, backing panels and inset lenses.
function fascia(b, h, end, far) {
  const x = end > 0 ? h.nose : h.tail;
  const at = (y, z, d) => [h.wrap(x, y, z) + end * d, y, z];
  function panel(y, z, w, r, d, color, mode = 0, exponent = 0.33, rim = 0, batch = b) {
    const n = far ? 12 : 40;
    const outline = sample(n, (t) =>
      at(y + r * curve(sin(2 * PI * t), exponent), z + w * curve(cos(2 * PI * t), exponent), d),
    );
    batch.surface(
      n,
      w > 0.4 ? 6 : 1,
      (u, v, i) => {
        const [, Y, Z] = outline[i];
        return at(mix(y, Y, v), mix(z, Z, v), d);
      },
      color,
      mode,
      '',
      end < 0,
    );
    if (rim && !far) moulding(b, outline, rim, chrome, metal);
  }
  const front = end > 0;
  const by = front ? 0.477 : 0.464;
  const bumper = (u, v) => {
    const q = 2 * u - 1;
    const z = (front ? 0.864 : 0.875) * sin((q * PI) / 2);
    const turn = 0.263 * q ** 8;
    const y = by + (front ? 0.044 : 0.063) * (2 * v - 1);
    return [x + end * (0.071 + 0.031 * sin(v * PI) - turn - 0.028 * q * q), y, z];
  };
  b.surface(far ? 14 : 46, far ? 2 : 8, bumper, chrome, metal, '', front);
  if (!far) {
    for (const k of [0, 1]) {
      b.surface(
        46,
        1,
        (u, v) => {
          const [x, y, z] = bumper(u, k);
          return [x - end * 0.089 * v * cos(PI * (u - 0.5)), y, z * (1 - v * 0.069)];
        },
        chrome,
        metal,
        '',
        front === !!k,
      );
      b.surface(
        1,
        8,
        (u, v) => {
          const [x, y, z] = bumper(k, v);
          return [x, y, z * (1 - 0.069 * u)];
        },
        chrome,
        metal,
        '',
        front === !!k,
      );
    }
    moulding(
      b,
      sample(44, (t) => bumper(t, 0.314)),
      0.006,
      steel,
      metal,
    );
    for (const s of sides) {
      const [X, Y, Z] = bumper(0.5 + s * 0.225, 0.54);
      b.ball(X, Y, Z, 0.006, 0.011, 0.011, chrome, metal);
    }
  }
  return { at, panel };
}

function grille(b, p, stripe, far) {
  const { at, panel } = fascia(b, p.hull, 1, far);
  const y = 0.653;
  panel(y, 0, 0.792, 0.137, 0.007, black, 0, 0.39, 0.008);
  if (!far) {
    const finish = stripe ? 0 : metal;
    // Separate horizontal slats and fine vertical ties in the recessed grille.
    for (let j = -5; j <= 5; j++) {
      const Y = y + j * 0.021;
      moulding(
        b,
        sample(10, (t) => at(Y, 1.126 * (t - 0.5), 0.017)),
        0.004,
        stripe ? 0x36383b : steel,
        finish,
        4,
      );
    }
    for (let j = -13; j <= 13; j++) {
      const z = j * 0.042;
      b.bar(at(y - 0.111, z, 0.014), at(y + 0.111, z, 0.014), 0.003, stripe ? rubber : steel, finish, 4);
    }
    panel(0.366, 0, 0.557, 0.042, 0.022, black);
    b.cylinder(...at(y, 0, 0.032), 0.059, 0.025, chrome, metal, 1, 28, 0, PI / 2);
    b.cylinder(...at(y, 0, 0.048), 0.046, 0.013, 0x292929, metal, 1, 28, 0, PI / 2);
    for (const s of sides)
      moulding(
        b,
        [
          at(y + 0.031, s * 0.033, 0.058),
          at(y, s * 0.021, 0.058),
          at(y - 0.004, s * 0.008, 0.058),
          at(y - 0.026, 0, 0.058),
        ],
        0.005,
        chrome,
        metal,
      );
  }
  for (const s of sides) {
    const z = s * 0.667;
    if (far) {
      b.cylinder(...at(y, z, 0.026), 0.094, 0.04, 0xffefd2, 0, 1, 14, 0, PI / 2);
      continue;
    }
    for (const [r, d, width, c, m] of [
      [0.136, 0.015, 0.041, stripe ? rubber : chrome, stripe ? 0 : metal],
      [0.119, 0.033, 0.022, black, 0],
      [0.103, 0.042, 0.018, chrome, metal],
      [0.093, 0.049, 0.012, steel, metal],
    ])
      b.cylinder(...at(y, z, d), r, width, c, m, 1, 36, 0, PI / 2);
    const [lensX] = at(y, z, 0.054);
    // Domed sealed beam with a bright reflector, darker perimeter and
    // vertical flutes. The lit material still responds to the city clock.
    const rings = [0xaca697, 0xd3d1c2, 0xe6dfc7, 0xcdc9bf, 0xb7b9b3, 0x898888];
    for (let i = 0; i < rings.length; i++) {
      b.surface(
        32,
        1,
        (u, v) => {
          const a = 2 * PI * u,
            r = (i + v) / rings.length;
          return [lensX + 0.022 * sqrt(1 - r * r), y + 0.088 * r * sin(a), z + 0.088 * r * cos(a)];
        },
        rings[i],
        lit,
      );
    }
    b.surface(
      28,
      6,
      (u, v) => {
        const a = 2 * PI * u,
          r = sin((PI * v) / 2);
        return [lensX + 0.003 + 0.022 * cos((PI * v) / 2), y + 0.089 * r * sin(a), z + 0.089 * r * cos(a)];
      },
      0xffffff,
      0,
      'tint',
    );
    for (let i = -5; i <= 5; i++) {
      const dz = i * 0.015,
        height = sqrt(0.085 ** 2 - dz ** 2);
      moulding(
        b,
        sample(6, (t) => {
          const dy = height * (2 * t - 1);
          return [lensX + 0.001 + 0.022 * sqrt(1 - (dy ** 2 + dz ** 2) / 0.088 ** 2), y + dy, z + dz];
        }),
        0.0014,
        steel,
        metal,
        4,
      );
    }
    if (stripe) {
      panel(0.592, s * 0.391, 0.089, 0.051, 0.038, chrome, metal, 0.46, 0.007);
      panel(0.592, s * 0.391, 0.077, 0.041, 0.046, 0xffedbc, lit, 0.44);
      for (let i = -3; i <= 3; i++) {
        const Z = s * 0.391 + i * 0.019;
        b.bar(at(0.558, Z, 0.049), at(0.626, Z, 0.049), 0.002, steel, metal, 4);
      }
    } else panel(0.367, s * 0.456, 0.066, 0.024, 0.028, 0xee7516, lit);
  }
}

function tailPanel(b, brake, p, map, far) {
  const { at, panel } = fascia(b, p.hull, -1, far);
  const y = 0.672;
  for (const s of sides) {
    const z = 0.541 * s;
    if (far) {
      panel(y, z, 0.151, 0.052, 0.017, 0xb21222);
      continue;
    }
    panel(y, z, 0.185, 0.068, 0.011, rubber, 0, 0.31, 0.008);
    panel(y, z, 0.172, 0.058, 0.019, steel, metal);
    const lens = z + s * 0.032;
    panel(y, lens, 0.132, 0.048, 0.027, 0x70111c);
    panel(y, lens, 0.123, 0.04, 0.031, 0xb40e25, lit);
    panel(y, lens, 0.121, 0.039, 0.034, 0xff1e0a, lit, 0.33, 0, brake);
    for (let i = -2; i <= 2; i++) {
      const Y = y + i * 0.013;
      b.bar(at(Y, lens - 0.114, 0.036), at(Y, lens + 0.114, 0.036), 0.002, 0x770918, 0, 4);
    }
    panel(y, z - s * 0.134, 0.025, 0.043, 0.024, 0xece6d5, 0, 0.3, 0.003);
    moulding(
      b,
      sample(16, (t) => at(0.535 + 0.321 * t, s * (0.772 - 0.061 * t ** 4), 0.007)),
      0.006,
      rubber,
    );
    moulding(
      b,
      sample(16, (t) => at(0.526 + 0.323 * t, s * (0.783 - 0.061 * t ** 4), 0.016)),
      0.012,
      chrome,
      metal,
    );
    b.cylinder(-1.965, 0.247, s * 0.542, 0.035, 0.452, chrome, metal, 1, 24, 0, PI / 2);
    b.cylinder(-2.193, 0.247, s * 0.542, 0.029, 0.006, black, 0, 1, 24, 0, PI / 2);
  }
  if (far) return;
  for (const y of [0.549, 0.783]) {
    moulding(
      b,
      sample(30, (t) => at(y, (t - 0.5) * 1.53, 0.005)),
      0.004,
      rubber,
    );
    moulding(
      b,
      sample(30, (t) => at(y + 0.006, (t - 0.5) * 1.53, 0.009)),
      0.005,
      chrome,
      metal,
    );
  }
  for (const [r, d, c] of [
    [0.073, 0.021, chrome],
    [0.063, 0.038, black],
    [0.055, 0.044, chrome],
    [0.033, 0.052, steel],
  ])
    b.cylinder(...at(y, 0, d), r, 0.014, c, metal, 1, 36, 0, PI / 2);
  b.box(...at(y, 0, 0.062), 0.006, 0.027, 0.005, black);
  const letters = map('unit-road-maverick-deck', 768, 96, (ctx) => {
    ctx.font = 'bold 82px Arial';
    ctx.textAlign = 'center';
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#15161a';
      ctx.fillText('FORD'[i], 99 + i * 192, 81);
      ctx.fillStyle = '#b6babf';
      ctx.fillText('FORD'[i], 96 + i * 192, 76);
    }
  });
  b.face(...at(0.832, 0, 0.006), 0.505, 0.049, letters, 0xffffff, 0, 0, -PI / 2);
}

export function maverickBody(b, brake, p, map, tag, color, inside, far) {
  const stripe = maverickStripe(color);
  shell(b, p, color, far);
  roof(b, p, color, inside, far);
  bonnet(b, p, stripe, far);
  flanks(b, p, map, stripe, inside, far);
  grille(b, p, stripe, far);
  tailPanel(b, brake, p, map, far);
  if (far) return;
  for (const s of sides) {
    const x = s > 0 ? p.hull.nose : p.hull.tail;
    const y = s > 0 ? 0.366 : 0.34;
    b.box(x + s * 0.051, y + 0.053, 0, 0.057, 0.075, 0.213, rubber);
    b.box(x + s * 0.073, y, 0, 0.036, 0.156, 0.36, steel, metal);
    b.face(x + s * 0.093, y, 0, 0.343, 0.144, tag, 0xffffff, 0, 0, (s * PI) / 2);
  }
}

// Unroll the sidewall and tread into one shared map for all four wheels.
const radial = 'unit-road-maverick-radial';
export function maverickDecals(map) {
  map(radial, 2048, 384, (ctx, w, h) => {
    ctx.fillStyle = '#232427';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#101113';
    for (let i = 0; i < w; i += 32) {
      for (const s of sides) {
        ctx.beginPath();
        ctx.moveTo(i, 219);
        ctx.lineTo(i + 11, 219 + s * 78);
        ctx.lineTo(i + 8, 219 + s * 118);
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#0e0f12';
        ctx.stroke();
      }
    }
    for (const y of [155, 193, 245, 283]) ctx.fillRect(0, y, w, 7);
    for (const y of [15, 28, 84]) ctx.fillRect(0, y, w, 5);
    ctx.fillStyle = '#dfd4af';
    ctx.fillRect(0, 89, w, 4);
    ctx.font = 'bold italic 35px Arial';
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(w / 4, 58);
    ctx.rotate(PI);
    ctx.fillText('RADIAL  G/T', 0, 14);
    ctx.restore();
    ctx.fillText('205/70 R14', (3 * w) / 4, 72);
  });
}

export function maverickWheel(b, p) {
  const r = p.radius,
    d = p.tyre / 2;
  // Equal UV steps put the lettering on the outward-facing shoulder.
  const rows = [
    [0.193, -d],
    [0.278, -d],
    [0.311, -0.087],
    [0.323, -0.072],
    [r, -0.048],
    [r, -0.024],
    [r, 0],
    [r, 0.024],
    [r, 0.048],
    [0.323, 0.072],
    [0.311, 0.087],
    [0.278, d],
    [0.247, d + 0.004],
    [0.218, d + 0.002],
    [0.189, d - 0.005],
  ];
  const lathe = (profile, color, mode = metal, key = '') =>
    b.surface(
      56,
      profile.length - 1,
      (u, v, i, j) => {
        const [radius, z] = profile[j];
        return [radius * cos(2 * PI * u), radius * sin(2 * PI * u), z];
      },
      color,
      mode,
      key,
    );
  lathe(rows, 0xffffff, 0, radial);
  b.cylinder(0, 0, -0.021, 0.193, 0.166, rubber, 0, 1, 36, PI / 2);
  lathe(
    [
      [0.19, 0.071],
      [0.197, 0.101],
      [0.193, 0.11],
      [0.185, 0.109],
      [0.179, 0.085],
    ],
    chrome,
  );
  lathe(
    [
      [0.18, 0.085],
      [0.161, 0.073],
      [0.14, 0.082],
      [0.132, 0.108],
    ],
    0x4e5357,
  );
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    b.surface(
      6,
      2,
      (u, v) => {
        const theta = a + (u - 0.5) * 0.39,
          radius = 0.149 + 0.02 * v;
        return [radius * cos(theta), radius * sin(theta), 0.084];
      },
      black,
      0,
      '',
      true,
    );
  }
  lathe(
    [
      [0.136, 0.105],
      [0.135, 0.115],
      [0.128, 0.121],
      [0.121, 0.116],
      [0.111, 0.126],
      [0.092, 0.136],
      [0.071, 0.14],
    ],
    chrome,
  );
  lathe(
    [
      [0.071, 0.14],
      [0.066, 0.138],
      [0.061, 0.14],
    ],
    steel,
  );
  lathe(
    [
      [0.061, 0.14],
      [0.052, 0.142],
      [0, 0.144],
    ],
    chrome,
  );
  const wheel = b.build(new T.Group());
  wheel.userData.radius = r;
  return wheel;
}
