import * as T from 'three';

const { PI, sin, cos, abs, sqrt } = Math;
const dark = 0x0a0c10,
  rubber = 0x1c1d21,
  steel = 0x949a9d,
  silver = 0xe4e5e1;
const lamp = 0xfff1ce,
  stop = 0xbf1020,
  amber = 0xff8917;
const lit = 1,
  paint = 2,
  metal = 3,
  sides = [-1, 1];
const mix = (a, b, t) => a + (b - a) * t;
const arc = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
const ring = (b, x, y, z, r, t, c, m = metal) =>
  b.shape(new T.TorusGeometry(r, t, 8, 44), x, y, z, 1, 1, 1, c, m);

export function classicWheel(b, p) {
  const { radius: r, rim, tyre, kind } = p,
    d = tyre / 2;
  const R = r * (rim === 'fuchs' ? 0.698 : rim === 'jeep' ? 0.57 : 0.61);
  const disc = (radius, z, w, c, m = metal) => b.cylinder(0, 0, z, radius, w, c, m, 1, 44, PI / 2);
  const polar = (a, r, z) => [r * cos(a), r * sin(a), z];
  // Rounded tyre shoulders around a flat tread, with a recessed barrel.
  const rows = [
    [R, -d],
    [r - 0.051, -d],
    [r - 0.014, -d + 0.017],
    [r, -d + 0.039],
    [r, d - 0.039],
    [r - 0.013, d - 0.017],
    [r - 0.042, d],
    [R + 0.026, d + 0.005],
    [R, d - 0.005],
  ];
  b.surface(48, rows.length - 1, (u, v, i, j) => polar(2 * PI * u, ...rows[j]), rubber);
  disc(R, -0.018, tyre - 0.023, dark, 0);
  ring(b, 0, 0, d - 0.005, R, 0.012, silver);
  ring(b, 0, 0, d - 0.012, R - 0.018, 0.008, steel);
  if (rim === 'whitewall') {
    disc(r - 0.035, d + 0.002, 0.009, 0xf8edcf, 0);
    disc(R + 0.018, d + 0.009, 0.01, rubber, 0);
  }
  if (rim === 'wire') {
    disc(0.145, 0.018, 0.032, 0x373638);
    for (const s of sides)
      for (let i = 0; i < 28; i++) {
        const a = (i * PI) / 14;
        b.bar(
          polar(a, 0.046, d + 0.01 * s),
          polar(a + s * 0.54, R - 0.009, d - 0.032),
          0.0038,
          silver,
          metal,
          4,
        );
      }
    disc(0.048, d, 0.059, steel);
    disc(0.038, d + 0.037, 0.032, silver);
    for (const s of sides)
      b.bar([0.025 * s, 0, d + 0.041], [0.084 * s, 0.029 * s, d + 0.032], 0.011, silver, metal);
  } else if (['magnum', 'fuchs', 'rally'].includes(rim)) {
    const fuchs = rim === 'fuchs',
      rally = rim === 'rally';
    disc(R - 0.022, d - 0.035, 0.018, rally ? 0x43474a : dark, 0);
    for (let i = 0; i < 5; i++) {
      const a = (2 * PI * i) / 5 + PI / 2;
      if (rally) b.ball(...polar(a, 0.14, d - 0.024), 0.042, 0.023, 0.008, dark, 0, a + PI / 2);
      else {
        const width = fuchs ? 0.052 : 0.034;
        b.surface(
          10,
          6,
          (u, v) => {
            const t = 2 * v - 1;
            const x = mix(0.036, R - 0.018, u);
            const y = t * width * (fuchs ? 1 - 0.46 * u + 0.124 * sin(PI * u) : 1 - 0.43 * sin(PI * u));
            return [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), d + 0.017 * (1 - t * t) - u * 0.017];
          },
          silver,
          metal,
        );
      }
      b.ball(...polar(a + 0.628, 0.061, d + 0.013), 0.011, 0.011, 0.012, steel, metal);
    }
    disc(0.073, d, 0.029, steel);
    disc(0.051, d + 0.021, 0.022, silver);
    disc(0.034, d + 0.035, 0.009, dark);
    disc(0.017, d + 0.041, 0.004, fuchs ? 0xd5a350 : 0x9d1822);
  } else {
    const jeep = rim === 'jeep';
    disc(
      R - 0.009,
      d + 0.013,
      0.018,
      jeep ? p.color : rim === 'steel' ? steel : 0x424347,
      jeep ? paint : metal,
    );
    for (let i = 0; i < (jeep ? 5 : 10); i++) {
      const a = (i * 2 * PI) / (jeep ? 5 : 10);
      b.ball(...polar(a, R * 0.797, d + 0.022), 0.018, jeep ? 0.035 : 0.022, 0.004, dark, 0, a);
    }
    if (jeep) {
      disc(0.089, d + 0.036, 0.04, p.color, paint);
      disc(0.052, d + 0.063, 0.048, dark);
      for (let i = 0; i < 32; i++) {
        const a = (i * PI) / 16;
        b.box(...polar(a, r - 0.002, 0), 0.026, 0.047, tyre * 0.93, rubber, 0, '', null, 0, 0, a);
      }
    } else {
      b.ball(0, 0, d + 0.025, R * 0.664, R * 0.664, 0.049, silver, metal);
      ring(b, 0, 0, d + 0.054, R * 0.506, 0.004, steel);
      disc(0.027, d + 0.075, 0.008, kind === 'dawn' ? 0x551422 : dark);
    }
  }
  const wheel = b.build(new T.Group());
  wheel.userData.radius = r;
  return wheel;
}

function inscription(map, text, ink = '#f5eee2', italic = false) {
  return map('unit-road-classic-' + text + ink + italic, 512, 96, (ctx) => {
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = italic ? 'italic bold 78px Georgia' : 'bold 80px Arial';
    ctx.fillText(text, 256, 50, 500);
  });
}

function roundLamp(b, x, y, z, r, angle = 0) {
  const place = (d) => [x + d * cos(angle), y + d * sin(angle), z];
  const disc = (k, d, h, c, m) => b.cylinder(...place(d), r * k, h, c, m, 1, 32, 0, angle - PI / 2);
  disc(1.13, -0.017, 0.056, dark, 0);
  disc(1.058, 0.01, 0.041, silver, metal);
  disc(0.927, 0.029, 0.014, steel, metal);
  disc(0.856, 0.037, 0.009, lamp, lit);
  b.ball(...place(0.041), r * 0.125, r * 0.807, r * 0.807, 0xfff7e1, lit, angle);
  for (let i = -2; i <= 2; i++) {
    const [X, Y] = place(0.052);
    const h = r * sqrt(1 - (i * 0.32) ** 2) * 0.74;
    b.bar(
      [X - h * sin(angle), Y + h * cos(angle), z + i * r * 0.28],
      [X + h * sin(angle), Y - h * cos(angle), z + i * r * 0.28],
      0.0018,
      0xc0b69b,
      metal,
      4,
    );
  }
}
function tailLight(b, brake, x, y, z, ry, rz) {
  b.ball(x + 0.014, y, z, 0.046, ry + 0.013, rz + 0.012, silver, metal);
  b.ball(x - 0.006, y, z, 0.044, ry, rz, stop, lit);
  brake.ball(x - 0.013, y, z, 0.045, ry * 0.89, rz * 0.91, 0xff2012, lit);
}
function bumper(b, x, y, width, guards = false) {
  const s = Math.sign(x);
  b.box(x, y, 0, 0.079, 0.08, 2 * width, silver, metal);
  b.box(x + s * 0.042, y - 0.009, 0, 0.008, 0.021, 2 * width - 0.01, steel, metal);
  for (const k of sides) {
    b.ball(x - s * 0.068, y, k * width, 0.114, 0.042, 0.046, silver, metal);
    if (guards) b.ball(x + s * 0.038, y + 0.019, k * width * 0.644, 0.057, 0.12, 0.033, silver, metal);
  }
}

// A grille perimeter and slats sampled from the same superellipse.
// Positive taper opens the top of the grille, as on the Aston.
function grille(b, x, y, z, w, h, n, vertical = false, exponent = 0.43, taper = 0) {
  const power = (a) => Math.sign(a) * abs(a) ** exponent;
  const edge = (t) => {
    const q = power(sin(t * PI * 2));
    return [x + 0.01, y + h * q, z + w * power(cos(t * 2 * PI)) * (1 + taper * q)];
  };
  const rim = arc(48, edge);
  b.surface(48, 1, (u, v, i) => [x + 0.004, mix(y, rim[i][1], v), mix(z, rim[i][2], v)], dark);
  b.tube(rim, 0.014, silver, metal);
  for (let i = 1; i <= n; i++) {
    const q = (2 * i) / (n + 1) - 1;
    const k = (1 - abs(q) ** (2 / exponent)) ** (exponent / 2);
    if (vertical)
      b.bar([x + 0.009, y - h * k, z + w * q], [x + 0.009, y + h * k, z + w * q], 0.006, steel, metal);
    else
      b.bar(
        [x + 0.009, y + h * q, z - w * k * (1 + taper * q)],
        [x + 0.009, y + h * q, z + w * k * (1 + taper * q)],
        0.006,
        steel,
        metal,
      );
  }
}

function exhaust(b, x, z) {
  b.cylinder(x + 0.079, 0.222, z, 0.037, 0.196, silver, metal, 1, 16, 0, PI / 2);
  b.cylinder(x - 0.021, 0.222, z, 0.03, 0.006, dark, 0, 1, 16, 0, PI / 2);
}

function muscle(b, brake, p, map, color) {
  const { kind, hull: h } = p,
    { nose: x, tail: r } = h;
  const ford = kind === 'boss429',
    ss = kind === 'opala';
  const logo = ford ? 'BOSS 429' : ss ? 'SS' : 'GT';
  const panel = ss ? 0.685 : ford ? 0.63 : 0.654;
  b.box(x + 0.003, panel, 0, 0.023, 0.257, 1.548, dark);
  grille(
    b,
    x + 0.018,
    panel,
    0,
    ford ? 0.552 : ss ? 0.528 : 0.519,
    0.117,
    ford ? 0 : ss ? 6 : 8,
    false,
    0.285,
    0.12,
  );
  if (ford) {
    for (let j = -4; j <= 4; j++)
      b.box(x + 0.026, panel + j * 0.023, 0, 0.007, 0.003, 1.048, 0x47484a, metal);
    for (let j = -18; j <= 18; j++) b.box(x + 0.027, panel, j * 0.026, 0.007, 0.191, 0.003, 0x56585a, metal);
    b.box(x - 0.021, 0.229, 0, 0.141, 0.129, 1.77, dark, 0, '', null, 0, 0, -0.38);
    b.box(x + 0.045, 0.174, 0, 0.203, 0.032, 1.82, rubber);
    // Ram Air scoop, with a lip and recessed mouth.
    b.surface(
      24,
      16,
      (u, v) => {
        const z = (2 * u - 1) * 0.328;
        return h.deck(0.934 + 0.778 * v, z, 0.005 + 0.118 * (1 - (2 * u - 1) ** 8) * v ** 0.51);
      },
      color,
      paint,
    );
    b.box(1.713, 0.889, 0, 0.029, 0.114, 0.586, color, paint);
    b.box(1.732, 0.895, 0, 0.013, 0.077, 0.542, dark);
    b.box(1.744, 0.941, 0, 0.036, 0.017, 0.586, color, paint);
    b.box(r - 0.009, 0.724, 0, 0.031, 0.291, 1.567, 0x18181b);
    b.cylinder(r - 0.048, 0.724, 0, 0.094, 0.064, silver, metal, 1, 28, 0, PI / 2);
    b.cylinder(r - 0.084, 0.724, 0, 0.068, 0.019, dark, 0, 1, 28, 0, PI / 2);
    b.face(x + 0.046, panel, 0.214, 0.155, 0.063, inscription(map, '429'), 0xffffff, 0, 0, PI / 2);
  } else {
    b.box(r - 0.011, 0.714, 0, 0.028, 0.27, 1.49, rubber);
    b.face(x + 0.051, panel, ss ? 0.37 : 0, 0.262, 0.067, inscription(map, logo), 0xffffff, 0, 0, PI / 2);
    b.face(r - 0.033, 0.715, 0, 0.236, 0.064, inscription(map, logo), 0xffffff, 0, 0, -PI / 2);
    if (!ss) {
      b.surface(
        28,
        26,
        (u, v) => h.deck(0.805 + 1.37 * v, (2 * u - 1) * (0.614 - 0.095 * v), 0.009),
        0x191a1b,
      );
      for (const s of sides) b.ball(1.966, 0.869, s * 0.529, 0.035, 0.016, 0.033, silver, metal);
    }
  }
  bumper(b, x + 0.047, 0.415, 0.823);
  bumper(b, r - 0.055, 0.441, 0.812);
  for (const s of sides) {
    roundLamp(b, x + 0.024, panel, s * (ss ? 0.669 : 0.672), 0.103);
    if (ford) {
      roundLamp(b, x + 0.032, panel, s * 0.439, 0.088);
      for (let i = -1; i <= 1; i++) {
        const z = s * (0.524 + i * 0.118);
        b.box(r - 0.043, 0.723, z, 0.051, 0.229, 0.097, silver, metal);
        b.box(r - 0.07, 0.723, z, 0.03, 0.203, 0.075, stop, lit);
        brake.box(r - 0.087, 0.723, z, 0.009, 0.193, 0.062, 0xff2116, lit);
      }
      for (let j = 0; j < 3; j++) {
        const x = -0.891 - j * 0.049;
        b.bar(h.side(x, 0.705, s, 0.012), h.side(x + 0.085, 0.832, s, 0.012), 0.014, dark);
      }
    } else if (ss) {
      for (const z of [0.428, 0.629]) tailLight(b, brake, r - 0.048, 0.717, s * z, 0.081, 0.081);
      for (const [offset, width, c] of [
        [0.061, 0.449, 0x45464a],
        [0.074, 0.423, 0x191a1b],
      ]) {
        b.surface(
          12,
          25,
          (u, v) => h.deck(0.806 + 1.393 * v, s * (offset + width * u), c === 0x191a1b ? 0.011 : 0.007),
          c,
          0,
          '',
          s < 0,
        );
      }
    } else {
      b.box(r - 0.029, 0.715, s * 0.537, 0.046, 0.136, 0.342, silver, metal);
      b.box(r - 0.056, 0.715, s * 0.537, 0.024, 0.107, 0.309, stop, lit);
      brake.box(r - 0.071, 0.715, s * 0.537, 0.011, 0.09, 0.305, 0xff2314, lit);
      b.box(r - 0.082, 0.715, s * 0.537, 0.016, 0.098, 0.051, 0xf3e7d2);
    }
    if (!ford) {
      const stripe = (u, v) => {
        const x = mix(r + 0.056, xEnd, u);
        const y = h.section(x)[1] - 0.126 + 0.084 * v;
        return h.side(x, y, s, 0.006);
      };
      const xEnd = x - 0.11;
      b.surface(65, 6, stripe, ss ? 0x414347 : dark, 0, '', s < 0);
      b.tube(
        arc(58, (t) => stripe(t, 1.13)),
        0.005,
        ss ? 0xbab8b0 : dark,
      );
    }
    const [X, Y, Z] = h.side(0.815, ford ? 0.711 : 0.782, s, 0.022);
    b.face(X, Y, Z, ford ? 0.292 : 0.257, 0.064, inscription(map, logo), 0xffffff, 0, 0, s < 0 ? PI : 0);
    b.box(x + 0.016, 0.319, s * 0.646, 0.041, 0.065, 0.165, amber, lit);
    exhaust(b, r - 0.022, s * 0.534);
  }
}

function european(b, brake, p, map, color) {
  const { kind, hull: h } = p,
    { nose: x, tail: r, deck } = h;
  const bmw = kind === 'bmw507',
    jag = kind === 'eType',
    singer = kind === 'singer';
  if (singer) {
    bumper(b, x + 0.006, 0.347, 0.651);
    bumper(b, r - 0.021, 0.366, 0.687);
    b.box(x + 0.055, 0.314, 0, 0.034, 0.137, 0.62, dark);
    for (let i = -2; i <= 2; i++) b.box(x + 0.075, 0.312 + 0.026 * i, 0, 0.01, 0.009, 0.596, steel, metal);
    b.face(r - 0.043, 0.528, 0, 0.497, 0.069, inscription(map, 'P O R S C H E'), 0xffffff, 0, 0, -PI / 2);
    for (let i = 0; i < 9; i++) {
      const x = -1.949 + i * 0.035;
      b.tube(
        arc(16, (t) => deck(x, (t - 0.5) * 0.81, 0.012)),
        0.013,
        dark,
      );
    }
    b.ball(1.721, deck(1.721, 0)[1] + 0.009, 0, 0.05, 0.019, 0.042, 0xcd9b47, metal, -0.29);
    for (const s of sides) {
      b.ball(1.771, 0.666, s * 0.641, 0.199, 0.154, 0.142, color, paint);
      roundLamp(b, 1.918, 0.718, s * 0.642, 0.117, 0.384);
      b.box(2.019, 0.472, s * 0.56, 0.092, 0.06, 0.217, amber, lit);
      // Wraparound rear lenses follow the curve of the engine lid.
      const lens = (u, v, d) => [
        -2.083 + 0.121 * u * u - d,
        0.548 + 0.048 * v - 0.005 * u,
        s * (0.301 + 0.44 * u),
      ];
      b.surface(24, 2, (u, v) => lens(u, 2.42 * v - 1.21, 0), rubber, 0, '', s < 0);
      for (const [from, to, c] of [
        [0, 0.18, lamp],
        [0.19, 0.782, stop],
        [0.795, 1, amber],
      ])
        b.surface(12, 2, (u, v) => lens(mix(from, to, u), 2 * v - 1, 0.006), c, lit, '', s < 0);
      brake.surface(14, 1, (u, v) => lens(0.19 + 0.592 * u, 1.81 * v - 0.9, 0.012), 0xff2616, lit, '', s < 0);
      b.tube(
        arc(27, (t) => h.side(mix(-0.778, 0.776, t), 0.323, s, 0.008)),
        0.026,
        0x374948,
      );
      b.face(
        0.004,
        0.37,
        s * 0.792,
        0.811,
        0.079,
        inscription(map, 'P O R S C H E', '#263938'),
        0xffffff,
        0,
        0,
        s < 0 ? PI : 0,
      );
      exhaust(b, r, s * 0.057);
    }
    return;
  }
  if (bmw) {
    for (const s of sides) grille(b, x + 0.008, 0.49, s * 0.239, 0.21, 0.093, 12, true, 0.677);
    b.ball(x + 0.012, 0.607, 0, 0.024, 0.031, 0.031, 0x2253a4, metal);
    bumper(b, x + 0.037, 0.332, 0.684, true);
    bumper(b, r - 0.025, 0.381, 0.707, true);
    for (const s of sides) {
      b.ball(1.939, 0.636, s * 0.602, 0.175, 0.154, 0.151, color, paint);
      roundLamp(b, 2.067, 0.655, s * 0.602, 0.106, 0.112);
      b.ball(x + 0.018, 0.479, s * 0.61, 0.037, 0.037, 0.053, amber, lit);
      const [X, Y, Z] = h.side(0.656, 0.673, s, 0.007);
      b.ball(X, Y, Z, 0.209, 0.069, 0.013, dark);
      for (let i = -1; i <= 1; i++)
        b.tube(
          arc(8, (t) => h.side(0.449 + t * (i === 0 ? 0.406 : 0.35), 0.671 + i * 0.038, s, 0.021)),
          0.009,
          silver,
          metal,
        );
      b.ball(0.591, Y, Z + s * 0.021, 0.045, 0.045, 0.01, silver, metal);
      b.ball(0.591, Y, Z + s * 0.032, 0.034, 0.034, 0.007, 0x2364ac);
      tailLight(b, brake, r + 0.018, 0.583, s * 0.589, 0.093, 0.057);
      exhaust(b, r, s * 0.426);
    }
    return;
  }
  if (jag) {
    grille(b, x + 0.011, 0.411, 0, 0.354, 0.122, 0, false, 1);
    b.box(x + 0.031, 0.411, 0, 0.019, 0.018, 0.681, silver, metal);
    b.ball(x + 0.059, 0.411, 0, 0.017, 0.049, 0.049, 0x9e2326, metal);
    for (const s of sides) {
      const trim = arc(18, (t) => [mix(2.192, 1.804, t * t), 0.389 + 0.024 * t, s * mix(0.387, 0.754, t)]);
      b.tube(trim, 0.032, silver, metal);
      b.bar([2.197, 0.303, s * 0.396], [2.218, 0.486, s * 0.396], 0.027, silver, metal);
      for (const [a, c] of [
        [0.42, 0.864],
        [1.574, 1.941],
      ])
        b.tube(
          arc(9, (t) => h.side(mix(a, c, t), 0.482, s, 0.009)),
          0.008,
          silver,
          metal,
        );
      for (let i = 0; i < 14; i++) {
        const x = 0.677 + i * 0.032;
        b.tube(
          arc(5, (t) => deck(x, s * (0.244 + t * 0.178), 0.012)),
          0.008,
          dark,
        );
      }
      exhaust(b, r, s * 0.056);
    }
    b.surface(
      24,
      36,
      (u, v) => deck(0.446 + 1.453 * v, (u - 0.5) * 0.363, 0.005 + 0.103 * sin(PI * v) ** 0.72 * sin(PI * u)),
      color,
      paint,
    );
    bumper(b, r - 0.008, 0.384, 0.65, true);
    b.face(r - 0.049, 0.552, 0, 0.312, 0.058, inscription(map, 'J A G U A R'), 0xffffff, 0, 0, -PI / 2);
  } else {
    grille(b, x + 0.016, 0.478, 0, 0.437, 0.144, 6, false, 0.57, 0.186);
    b.ball(x + 0.012, 0.632, 0, 0.021, 0.022, 0.103, silver, metal);
    b.surface(
      22,
      24,
      (u, v) =>
        deck(0.837 + 0.783 * v, (u - 0.5) * 0.428, 0.006 + 0.064 * (1 - (u * 2 - 1) ** 6) * v ** 0.58),
      color,
      paint,
    );
    b.ball(1.619, 0.804, 0, 0.019, 0.036, 0.182, dark);
    for (const s of sides) {
      b.ball(2.065, 0.296, s * 0.437, 0.066, 0.051, 0.081, dark);
      b.ball(0.609, 0.643, s * 0.807, 0.187, 0.045, 0.017, dark);
      b.box(0.576, 0.644, s * 0.827, 0.465, 0.021, 0.015, silver, metal);
      b.face(
        0.354,
        0.552,
        s * 0.82,
        0.051,
        0.054,
        inscription(map, 'Z', '#d22822', true),
        0xffffff,
        0,
        0,
        s < 0 ? PI : 0,
      );
      tailLight(b, brake, r - 0.018, 0.487, s * 0.604, 0.05, 0.05);
    }
    b.face(
      r - 0.031,
      0.657,
      0,
      0.393,
      0.052,
      inscription(map, 'Aston Martin', '#e2dfcd', true),
      0xffffff,
      0,
      0,
      -PI / 2,
    );
    for (const z of [-0.429, -0.509]) exhaust(b, r, z);
  }
  for (const s of sides) {
    const cx = jag ? 1.944 : 1.936,
      cy = jag ? 0.61 : 0.674,
      z = s * (jag ? 0.573 : 0.602);
    // Fit both the recess and the clear cover to the same ellipse.
    const lens = (u, t, depth) => {
      const a = t * 0.186 * cos(2 * PI * u);
      return [
        cx + 0.047 + 0.724 * a + 0.69 * depth,
        cy + 0.039 - 0.69 * a + 0.724 * depth,
        z + t * 0.123 * sin(2 * PI * u),
      ];
    };
    b.ball(cx - 0.02, cy - 0.027, z, 0.226, 0.123, 0.14, color, paint, -0.51);
    b.surface(36, 6, (u, v) => lens(u, v, 0.041 * v * v), dark);
    roundLamp(b, cx + 0.045, cy + 0.04, z, 0.085, 0.789);
    b.tube(
      arc(36, (t) => lens(t, 1, 0.041)),
      0.009,
      silver,
      metal,
    );
    b.surface(36, 7, (u, v) => lens(u, v, 0.041 + 0.041 * (1 - v * v)), 0xffffff, 0, 'tint');
    b.ball(cx + 0.098, cy - 0.119, z, 0.069, 0.028, 0.075, amber, lit);
    tailLight(
      b,
      brake,
      r - 0.012,
      jag ? 0.506 : 0.624,
      s * (jag ? 0.489 : 0.604),
      jag ? 0.043 : 0.057,
      jag ? 0.174 : 0.057,
    );
  }
}

function vintage(b, brake, p, map, color) {
  const { kind, hull: h } = p,
    { nose: x, tail: r } = h;
  const bug = kind === 'atlantic',
    royce = kind === 'dawn',
    vw = kind === 'beetle';
  if (vw) {
    bumper(b, x + 0.031, 0.367, 0.674);
    bumper(b, r - 0.032, 0.354, 0.659);
    for (const s of sides) {
      b.ball(1.621, 0.612, s * 0.589, 0.169, 0.133, 0.129, color, paint);
      roundLamp(b, 1.758, 0.639, s * 0.59, 0.099, 0.265);
      b.ball(1.367, 0.799, s * 0.621, 0.121, 0.036, 0.053, silver, metal);
      b.ball(1.398, 0.809, s * 0.621, 0.081, 0.036, 0.047, amber, lit);
      tailLight(b, brake, -1.759, 0.569, s * 0.603, 0.114, 0.076);
      b.box(-1.803, 0.513, s * 0.603, 0.015, 0.035, 0.116, 0xf6efdf, lit);
      b.tube(
        arc(35, (t) => {
          const x = mix(0.748, 1.93, t);
          return h.deck(x, s * (0.383 - 0.177 * t), 0.008);
        }),
        0.008,
        silver,
        metal,
      );
      b.tube(
        arc(35, (t) => h.side(mix(-1.356, 1.206, t), 0.835, s, 0.007)),
        0.011,
        silver,
        metal,
      );
      exhaust(b, r, s * 0.233);
      for (let i = 0; i < 11; i++) {
        const z = s * (0.04 + i * 0.032);
        b.tube(
          arc(5, (t) => h.deck(-1.56 + t * 0.134, z, 0.013)),
          0.009,
          dark,
        );
      }
    }
    b.tube(
      arc(26, (t) => h.deck(0.753 + 1.095 * t, 0, 0.009)),
      0.009,
      silver,
      metal,
    );
    b.ball(1.777, 0.659, 0, 0.039, 0.025, 0.039, steel, metal, -0.715);
    b.ball(1.872, 0.584, 0, 0.046, 0.029, 0.02, silver, metal, -0.685);
    b.ball(-1.87, 0.66, 0, 0.051, 0.047, 0.156, color, paint);
    return;
  }
  if (bug) {
    // Horseshoe radiator, exposed centre joint and six small outlets.
    grille(b, x + 0.022, 0.602, 0, 0.235, 0.34, 17, true, 0.71);
    b.box(x + 0.028, 0.368, 0, 0.035, 0.194, 0.468, dark);
    b.box(x + 0.057, 0.273, 0, 0.026, 0.027, 0.474, silver, metal);
    b.ball(x + 0.058, 0.864, 0, 0.016, 0.033, 0.068, 0xb00f17, paint);
    b.face(x + 0.077, 0.864, 0, 0.114, 0.02, inscription(map, 'BUGATTI'), 0xffffff, 0, 0, PI / 2);
    for (const [from, to] of [
      [0.32, x],
      [r, -1.969],
    ]) {
      b.tube(
        arc(36, (t) => h.deck(mix(from, to, t), 0, 0.012)),
        0.014,
        0x535762,
        metal,
      );
      for (let i = from; i < to; i += 0.076)
        b.ball(...h.deck(i, 0, 0.024), 0.008, 0.01, 0.011, silver, metal);
    }
    for (let i = 0; i < 6; i++) exhaust(b, r, (i - 2.5) * 0.081);
  } else if (royce) {
    b.box(x + 0.039, 0.752, 0, 0.134, 0.745, 0.644, silver, metal);
    b.box(x + 0.114, 0.731, 0, 0.02, 0.637, 0.571, dark);
    for (let j = -13; j <= 13; j++) b.box(x + 0.13, 0.732, j * 0.02, 0.005, 0.635, 0.008, silver, metal);
    for (const s of sides) {
      b.bar([x + 0.103, 1.172, 0], [x + 0.103, 1.112, s * 0.311], 0.029, silver, metal);
      b.bar([x + 0.051, 1.221, 0], [x - 0.018, 1.252, s * 0.045], 0.013, silver, metal);
    }
    b.ball(x + 0.051, 1.205, 0, 0.025, 0.077, 0.018, silver, metal, -0.475);
    b.face(x + 0.141, 1.091, 0, 0.153, 0.059, inscription(map, 'RR', '#232020'), 0xffffff, 0, 0, PI / 2);
    bumper(b, x + 0.179, 0.407, 0.857, true);
    bumper(b, r - 0.034, 0.417, 0.801, true);
  } else {
    grille(b, x + 0.011, 0.547, 0, 0.376, 0.261, 14, false, 0.43, -0.202);
    b.box(x + 0.038, 0.56, 0, 0.039, 0.521, 0.027, silver, metal);
    b.ball(x + 0.01, 0.799, 0, 0.037, 0.022, 0.093, 0xe3af52, metal);
    b.tube(
      arc(31, (t) => h.deck(0.708 + 1.599 * t, 0, 0.012)),
      0.011,
      silver,
      metal,
    );
    bumper(b, x + 0.041, 0.315, 0.828, true);
    bumper(b, r - 0.016, 0.399, 0.765, true);
  }
  for (const s of sides) {
    const X = bug ? 2.026 : royce ? 2.074 : 2.063;
    const Y = bug ? 0.726 : royce ? 0.788 : 0.716,
      Z = s * (bug ? 0.573 : royce ? 0.585 : 0.613);
    b.ball(X - 0.098, Y - 0.04, Z, 0.268, 0.177, 0.171, color, paint, -0.226);
    roundLamp(b, X + 0.129, Y + 0.046, Z, royce ? 0.142 : 0.125, 0.113);
    if (royce) roundLamp(b, X + 0.137, 0.54, s * 0.398, 0.066);
    tailLight(
      b,
      brake,
      bug ? -2.228 : royce ? -2.341 : -2.287,
      royce ? 0.671 : 0.562,
      s * (bug ? 0.537 : 0.671),
      royce ? 0.107 : 0.067,
      0.051,
    );
    if (bug) {
      for (let i = 0; i < 28; i++) {
        const x = 0.853 + i * 0.037;
        b.bar(h.side(x, 0.547, s, 0.014), h.side(x - 0.049, 0.857, s, 0.014), 0.008, dark);
      }
    } else {
      b.tube(
        arc(48, (t) => {
          const x = mix(-1.72, 1.89, t);
          return h.side(x, h.section(x)[1] - 0.096, s, 0.006);
        }),
        0.011,
        silver,
        metal,
      );
      if (!royce)
        for (let j = 0; j < 3; j++)
          b.tube(
            arc(12, (t) => h.side(1.032 + t * 0.844, 0.812 + j * 0.032, s, 0.012)),
            0.01,
            silver,
            metal,
          );
    }
  }
  if (!bug) exhaust(b, r, -0.51);
}

export function details(b, brake, p, map, tag, color, inside) {
  const { hull: h, kind, seat, belt } = p;
  if (p.muscle) muscle(b, brake, p, map, color);
  else if (p.pods) vintage(b, brake, p, map, color);
  else european(b, brake, p, map, color);
  const plates = { dawn: 0.704, deluxe: 0.613, atlantic: 0.437, beetle: 0.517, singer: 0.255, eType: 0.497 };
  const plateY = p.muscle ? 0.321 : plates[kind] ?? 0.463;
  b.box(h.tail - 0.048, plateY, 0, 0.033, 0.155, 0.353, steel, metal);
  b.face(h.tail - 0.066, plateY, 0, 0.336, 0.143, tag, 0xffffff, 0, 0, -PI / 2);
  for (const s of sides) {
    const rear = seat - 0.479,
      front = seat + 0.701;
    if (kind === 'singer') {
      b.tube(
        arc(24, (t) => h.deck(0.89 + t * 0.999, s * (0.47 - 0.048 * t), 0.009)),
        0.005,
        dark,
      );
    }
    if (kind === 'bmw507' || kind === 'zagato') {
      b.tube(
        arc(30, (t) => h.deck(0.687 + 1.217 * t, s * (0.524 - 0.082 * t), 0.008)),
        0.004,
        steel,
        metal,
      );
    }
    const seam = [rear, front].map((x) =>
      arc(14, (t) => {
        const y = mix(h.section(x)[1], 0.316, t);
        return h.side(x + (x === rear ? 0.127 : -0.031) * t ** 5, y, s, 0.005);
      }),
    );
    b.tube([...seam[0], ...seam[1].reverse()], 0.005, dark);
    const handle = kind === 'atlantic' ? front - 0.256 : rear + 0.095;
    b.bar(
      h.side(handle, belt - 0.118, s, 0.024),
      h.side(handle + 0.152, belt - 0.118, s, 0.024),
      0.016,
      silver,
      metal,
    );
    b.ball(...h.side(handle + 0.129, belt - 0.117, s, 0.011), 0.028, 0.019, 0.033, silver, metal);
    const mx = seat + 0.585;
    b.bar(
      h.side(mx, belt - 0.066, s, 0.011),
      [mx, belt + 0.096, s * (p.width / 2 + 0.061)],
      0.014,
      silver,
      metal,
    );
    if (!inside) {
      b.ball(mx, belt + 0.103, s * (p.width / 2 + 0.061), 0.049, 0.067, 0.089, silver, metal);
      b.ball(mx - 0.029, belt + 0.103, s * (p.width / 2 + 0.061), 0.022, 0.056, 0.081, 0x586877, metal);
    }
  }
}

// CJ-3A body tub, separate flat wings, exposed hinges, fender steps and
// fold-down windscreen. Leave both door apertures open to the footwell.
export function willysBody(b, brake, p, map, tag, color, inside, far) {
  b.box(0, 0.354, 0, 2.931, 0.134, 0.908, rubber);
  b.box(-0.448, 0.487, 0, 1.989, 0.108, 1.372, color, paint);
  b.box(-1.437, 0.748, 0, 0.089, 0.557, 1.391, color, paint);
  b.box(0.946, 0.766, 0, 0.944, 0.544, 0.883, color, paint);
  b.box(0.954, 1.047, 0, 1.062, 0.067, 0.926, color, paint);
  b.box(0.491, 0.796, 0, 0.085, 0.497, 1.345, color, paint);
  b.box(1.432, 0.753, 0, 0.101, 0.586, 1.133, color, paint);
  b.box(1.576, 0.396, 0, 0.128, 0.121, 1.487, 0x383b3a, metal);
  b.box(-1.491, 0.405, 0, 0.106, 0.107, 1.44, rubber);
  b.box(0.484, 1.106, 0, 0.061, 0.18, 1.427, color, paint);
  b.box(-0.866, 0.594, 0, 0.769, 0.187, 0.892, color, paint);
  b.box(0.396, 1.669, 0, 0.053, 0.055, 1.438, color, paint);
  if (!inside) b.box(0.441, 1.417, 0, 0.007, 0.454, 1.363, 0xffffff, 0, far ? '' : 'tint', null, 0, 0, 0.174);
  for (let i = -3; i <= 3; i++) {
    b.box(1.491, 0.752, i * 0.09, 0.024, 0.386, 0.056, dark);
    for (const s of sides) b.ball(1.492, 0.752 + s * 0.193, i * 0.09, 0.012, 0.032, 0.028, dark);
  }
  for (const s of sides) {
    b.box(0.443, 1.412, s * 0.698, 0.059, 0.527, 0.045, color, paint, '', null, 0, 0, 0.174);
    b.box(-0.941, 0.914, s * 0.577, 1.071, 0.211, 0.242, color, paint);
    b.box(-1.089, 0.603, s * 0.446, 0.696, 0.271, 0.048, color, paint);
    b.box(-1.411, 0.672, s * 0.575, 0.08, 0.321, 0.262, color, paint);
    b.box(-0.941, 1.026, s * 0.694, 1.065, 0.027, 0.034, color, paint);
    b.box(-0.484, 0.752, s * 0.655, 0.243, 0.435, 0.082, color, paint);
    b.box(1.034, 0.861, s * 0.577, 0.963, 0.064, 0.332, color, paint);
    b.box(0.465, 0.675, s * 0.61, 0.453, 0.051, 0.279, color, paint, '', null, 0, 0, 1.015);
    b.box(0, 0.442, s * 0.656, 0.564, 0.047, 0.206, rubber);
    if (far) continue;
    roundLamp(b, 1.494, 0.901, s * 0.422, 0.099);
    b.ball(1.506, 0.717, s * 0.433, 0.027, 0.038, 0.039, amber, lit);
    b.bar([0.471, 1.175, s * 0.696], [0.439, 1.296, s * 0.835], 0.016, steel, metal);
    if (!inside) b.ball(0.439, 1.322, s * 0.835, 0.03, 0.075, 0.065, steel, metal);
    b.bar([0.492, 1.201, s * 0.346], [0.467, 1.324, s * 0.187], 0.009, rubber);
    b.bar([0.474, 1.35, s * 0.091], [0.471, 1.289, s * 0.484], 0.011, rubber);
    b.bar([1.209, 0.908, s * 0.475], [1.209, 1.043, s * 0.475], 0.012, steel, metal);
    b.box(1.205, 1.029, s * 0.476, 0.067, 0.029, 0.027, dark);
    b.box(-0.71, 0.952, s * 0.704, 0.137, 0.021, 0.032, silver, metal);
    tailLight(b, brake, -1.489, 0.647, s * 0.592, 0.058, 0.058);
  }
  if (far) return;
  b.box(0.517, 1.114, 0, 0.026, 0.105, 0.447, rubber);
  b.box(0.531, 1.132, 0, 0.012, 0.06, 0.424, color, paint);
  b.face(-1.492, 0.793, 0.23, 0.329, 0.074, inscription(map, 'WILLYS'), 0xffffff, 0, 0, -PI / 2);
  b.face(-1.496, 0.581, 0.266, 0.349, 0.15, tag, 0xffffff, 0, 0, -PI / 2);
  // Spare and clamp on the tailgate.
  b.cylinder(-1.558, 0.889, -0.242, 0.339, 0.182, rubber, 0, 1, 32, 0, PI / 2);
  b.cylinder(-1.658, 0.889, -0.242, 0.208, 0.049, color, paint, 1, 28, 0, PI / 2);
  b.cylinder(-1.695, 0.889, -0.242, 0.054, 0.058, dark, 0, 1, 16, 0, PI / 2);
  for (let i = 0; i < 32; i++) {
    const a = (i * PI) / 16;
    b.box(
      -1.559,
      0.889 + 0.338 * cos(a),
      -0.242 + 0.338 * sin(a),
      0.172,
      0.032,
      0.043,
      rubber,
      0,
      '',
      null,
      a,
    );
  }
  exhaust(b, -1.479, 0.463);
}
