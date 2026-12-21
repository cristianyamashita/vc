// The F40 keeps the game's wheel contact points and collision envelope.
// Local +X is the nose, +Z the driver's side. All dimensions are metres.
import * as T from 'three';

const { PI, cos, sin, sqrt, abs } = Math;
const sides = [-1, 1];
const paint = 2,
  metal = 3,
  lit = 1;
const black = 0x090c10,
  rubber = 0x16171a,
  grey = 0x323638,
  alloy = 0xced2d6,
  white = 0xfdf8eb,
  amber = 0xff770e,
  red = 0xf32116;
const mix = (a, b, t) => a + (b - a) * t;
const axle = 1.415,
  arch = 0.391,
  rear = -2.309,
  nose = 2.359;
const stations = [
  // x, half-width, fender, bonnet centre, black rubbing strip
  [rear, 0.92, 0.789, 0.798, 0.451],
  [-2.272, 0.973, 0.798, 0.81, 0.454],
  [-2.185, 0.993, 0.804, 0.819, 0.456],
  [-1.97, 1.005, 0.816, 0.825, 0.461],
  [-1.7, 1.012, 0.833, 0.829, 0.465],
  [-1.415, 1.014, 0.851, 0.826, 0.47],
  [-1.12, 1.003, 0.841, 0.814, 0.475],
  [-0.916, 0.977, 0.823, 0.803, 0.481],
  [-0.592, 0.942, 0.799, 0.795, 0.485],
  [-0.23, 0.93, 0.783, 0.784, 0.489],
  [0.27, 0.927, 0.771, 0.766, 0.49],
  [0.74, 0.94, 0.768, 0.738, 0.488],
  [0.99, 0.959, 0.777, 0.716, 0.485],
  [1.213, 0.981, 0.79, 0.694, 0.483],
  [1.415, 0.986, 0.796, 0.666, 0.481],
  [1.565, 0.983, 0.78, 0.636, 0.477],
  [1.72, 0.976, 0.74, 0.606, 0.473],
  [1.855, 0.965, 0.681, 0.573, 0.466],
  [2.036, 0.951, 0.602, 0.526, 0.454],
  [2.17, 0.922, 0.537, 0.488, 0.439],
  [2.28, 0.878, 0.48, 0.453, 0.424],
  [2.332, 0.837, 0.448, 0.439, 0.413],
  [nose, 0.781, 0.419, 0.424, 0.395],
];
function section(x) {
  let i = 1;
  while (i < stations.length - 1 && stations[i][0] < x) i++;
  const a = stations[i - 1],
    b = stations[i];
  const u = (x - a[0]) / (b[0] - a[0]);
  return [mix(a[1], b[1], u), mix(a[2], b[2], u), mix(a[3], b[3], u), mix(a[4], b[4], u)];
}
function sidePoint(x, y, s, depth = 0) {
  const [width, h, , line] = section(x);
  const bottom = Math.max(0, (line - y) / 0.36);
  const roll = Math.max(0, (y - h + 0.115) / 0.115);
  return [x, y, s * (width - 0.052 * bottom ** 2 - 0.055 * roll ** 3 + depth)];
}
function deck(x, z, offset = 0) {
  const [w, h, c] = section(x);
  const u = Math.min(1, abs(z) / (w - 0.055));
  const t = Math.max(0, Math.min(1, (u - 0.478) / 0.522));
  const shoulder = t * t * (3 - 2 * t);
  return [x, mix(c - 0.012 * u * u, h, shoulder) + offset, z];
}
function path(n, at) {
  return Array.from({ length: n + 1 }, (_, i) => at(i / n));
}
function bodywork(b, color) {
  // The lower silhouette follows the open arch. Split the waist trim at
  // each wheel instead of running it across the tyres.
  const xs = stations.map(([x]) => x);
  for (const a of [-axle, axle]) for (let i = 0; i <= 28; i++) xs.push(a - arch * cos((PI * i) / 28));
  xs.sort((a, b) => a - b);
  const points = [...new Set(xs)];
  for (const s of sides) {
    const ring = [];
    for (const x of points) {
      const d = abs(abs(x) - axle);
      const radius = x < 0 ? 0.362 : 0.348;
      const y = d <= arch + 1e-6 ? radius + sqrt(Math.max(0, arch ** 2 - d ** 2)) : 0.136;
      if (abs(d - arch) < 1e-6 && x < Math.sign(x) * axle) ring.push([x, 0.136]);
      ring.push([x, y]);
      if (abs(d - arch) < 1e-6 && x > Math.sign(x) * axle) ring.push([x, 0.136]);
    }
    b.surface(
      ring.length - 1,
      14,
      (u, v, i) => {
        const [x, under] = ring[i];
        const h = section(x)[1];
        return sidePoint(x, mix(under, h, 1 - (1 - v) ** 1.68), s);
      },
      color,
      paint,
      '',
      s < 0,
    );
    for (const [start, end] of [
      [rear, -axle - arch],
      [-axle + arch, axle - arch],
      [axle + arch, nose],
    ]) {
      b.surface(
        30,
        1,
        (u, v) => {
          const x = mix(start, end, u);
          return sidePoint(x, section(x)[3] + (v - 0.5) * 0.024, s, 0.004);
        },
        black,
        0,
        '',
        s < 0,
      );
      b.surface(
        24,
        1,
        (u, v) => sidePoint(mix(start, end, u), 0.122 + 0.044 * v, s, 0.018),
        black,
        0,
        '',
        s < 0,
      );
    }
    // Rolled-in edges of the wheel wells and recessed liners.
    for (const a of [-axle, axle]) {
      const r = a < 0 ? 0.362 : 0.348;
      const lip = (u, dr = 0) =>
        sidePoint(a - (arch + dr) * cos(PI * u), r + (arch + dr) * sin(PI * u), s, 0.004);
      b.tube(
        path(32, (u) => lip(u)),
        0.011,
        color,
        paint,
        7,
      );
      b.surface(
        32,
        1,
        (u, v) => {
          const [x, y, z] = lip(u);
          const inner = mix(z, s * 0.61, v);
          return [x, Math.min(y, deck(x, inner)[1] - 0.018), inner];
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
          const [x, y] = lip(u);
          return [x, mix(0.18, Math.min(y, deck(x, 0.61)[1] - 0.025), v), s * 0.61];
        },
        black,
        0,
        '',
        s < 0,
      );
    }
    for (const [from, to, boundary] of [
      [rear, -1.97, 0],
      [-1.97, -0.592, 0.562],
      [-0.592, 0.99, 0.801],
      [0.99, nose, 0],
    ]) {
      const samples = points.filter((x) => x >= from && x <= to);
      b.surface(
        samples.length - 1,
        16,
        (u, v, i) => {
          const x = samples[i],
            z = section(x)[0] - 0.055;
          return deck(x, s * mix(boundary, z, v));
        },
        color,
        paint,
        '',
        s > 0,
      );
    }
    // Rocker extensions between the arches, with an inset carbon lip.
    b.surface(
      18,
      5,
      (u, v, i, j) => {
        const x = mix(-1.019, 1.019, u);
        const [y, d] = [
          [0.115, 0.028],
          [0.132, 0.046],
          [0.157, 0.046],
          [0.188, 0.038],
          [0.208, 0.021],
          [0.221, 0],
        ][j];
        return sidePoint(x, y, s, d);
      },
      color,
      paint,
      '',
      s < 0,
    );
    b.tube(
      path(24, (u) => sidePoint(mix(-1.021, 1.021, u), 0.125, s, 0.043)),
      0.016,
      black,
    );
  }
  b.box(0, 0.166, 0, 4.532, 0.084, 1.308, black);
  for (const [from, to] of [
    [rear, -1.81],
    [-1.02, 1.02],
    [1.81, nose],
  ]) {
    b.surface(
      20,
      1,
      (u, v) => {
        const x = mix(from, to, u);
        return sidePoint(x, 0.137, 2 * v - 1);
      },
      black,
    );
  }
}

// Recessed NACA inlets. The lip, ramp and throat all follow the panel.
function duct(b, point, reverse) {
  const widths = [0.085, 0.115, 0.18, 0.3, 0.53, 0.83, 1, 0.95];
  const pos = [0, 0.22, 0.41, 0.57, 0.71, 0.84, 0.94, 1];
  function patch(first, last, c) {
    b.surface(
      last - first,
      2,
      (u, v, i) => {
        const k = first + i;
        return point(pos[k], (v * 2 - 1) * widths[k]);
      },
      c,
      0,
      '',
      reverse,
    );
  }
  patch(0, 5, 0x24272a);
  patch(5, 7, black);
  for (const s of sides)
    b.tube(
      pos.map((u, i) => point(u, s * widths[i])),
      0.006,
      0x400d0a,
    );
  b.bar(point(1, -0.94), point(1, 0.94), 0.009, rubber);
}

function markings(b, canvasMap) {
  // Hand-drawn enamel badge, also used by the wheel and rear grille.
  const horse = new Path2D(
    'M 36 139 L 60 109 Q 41 93 46 75 L 27 68 L 18 85 L 14 81 L 22 58 L 49 63 L 56 50 L 47 41 L 29 44 L 28 39 L 45 26 L 46 20 L 56 27 L 68 30 L 64 33 L 78 42 L 69 42 Q 82 52 69 73 L 80 84 Q 95 92 99 68 Q 103 55 113 58 Q 103 64 106 73 Q 107 97 87 98 L 82 116 L 97 137 L 87 137 L 68 116 L 75 103 L 63 122 L 46 140 Z',
  );
  canvasMap('unit-f40-decal-emblem', 128, 144, (ctx) => {
    ctx.fillStyle = '#e9eaee';
    ctx.fill(horse);
  });
  const badge = canvasMap('unit-f40-badge', 128, 186, (g) => {
    g.fillStyle = '#151619';
    g.fillRect(0, 0, 128, 186);
    g.fillStyle = '#ffcb17';
    g.fillRect(5, 5, 118, 176);
    for (const [i, c] of ['#008f48', '#fff', '#cb151f'].entries()) {
      g.fillStyle = c;
      g.fillRect(5 + i * 39.33, 5, 39.33, 14);
    }
    g.fillStyle = '#171514';
    g.fill(horse);
    g.font = 'bold 25px Georgia';
    g.textAlign = 'center';
    g.fillText('Ferrari', 64, 168);
  });
  b.surface(8, 1, (u, v) => deck(2.273 - 0.092 * v, (u - 0.5) * 0.064, 0.007), white, 0, badge, true);
}

function nosePanel(b, color, canvasMap) {
  const mesh = canvasMap('unit-f40-mesh', 256, 128, (g) => {
    g.fillStyle = '#373b41';
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#080a0d';
    for (let y = 0; y <= 16; y++)
      for (let x = -1; x < 32; x++) {
        g.beginPath();
        g.arc(8 * x + 4 * (y % 2), y * 8, 3.38, 0, PI * 2);
        g.fill();
      }
  });
  const grille = (x, y, z, w, h, dir) => {
    b.face(x, y, z, w, h, mesh, white, 0, 0, (dir * PI) / 2, [0, 0, w * 2.6, h * 5.2]);
  };
  // Loft the bumper between the arch panels, with three actual openings.
  // Each aperture has a rolled edge and a recessed perforated backing.
  const edge = (y) => sidePoint(nose, y, 1)[2];
  const front = (z, y) => {
    const u = z / edge(y);
    return [nose + (0.013 + 0.017 * cos((y - 0.149) * 6)) * (1 - u ** 6), y, z];
  };
  for (const [lo, hi] of [
    [0.136, 0.168],
    [0.345, 0.383],
    [0.383, 0.406],
    [0.406, 0.419],
  ]) {
    b.surface(
      28,
      3,
      (u, v) => {
        const y = mix(lo, hi, v);
        return front((2 * u - 1) * edge(y), y);
      },
      lo === 0.383 ? black : color,
      lo === 0.383 ? 0 : paint,
      '',
      true,
    );
  }
  const low = 0.168,
    high = 0.345;
  for (const s of sides) {
    for (const [from, to] of [
      [0.466, 0.526],
      [0.705, null],
    ]) {
      b.surface(
        4,
        5,
        (u, v) => {
          const y = mix(low, high, v);
          return front(s * mix(from, to ?? edge(y), u), y);
        },
        color,
        paint,
        '',
        s > 0,
      );
    }
  }
  for (const [z, w, h] of [
    [0, 0.932, 0.177],
    [-0.6155, 0.179, 0.127],
    [0.6155, 0.179, 0.127],
  ]) {
    const y = 0.2565;
    if (z)
      for (const s of sides) {
        b.surface(
          6,
          1,
          (u, v) => front(z + (u - 0.5) * w, y + (s * mix(h, 0.177, v)) / 2),
          color,
          paint,
          '',
          s > 0,
        );
      }
    const rim = (u, v) => front(z + w * (u - 0.5), y + h * (v - 0.5));
    for (const a of [0, 1]) {
      const inset = ([x, y, z], v) => [mix(x, 2.332, v), y, z];
      b.surface(10, 1, (u, v) => inset(rim(u, a), v), rubber, 0, '', a === 1);
      b.surface(1, 1, (u, v) => inset(rim(a, u), v), rubber, 0, '', a === 0);
      b.tube(
        path(10, (u) => rim(u, a)),
        0.005,
        black,
      );
      b.bar(rim(a, 0), rim(a, 1), 0.005, black);
    }
    grille(2.333, y, z, w, h, 1);
  }
  for (const s of sides) {
    // Clear rectangular indicator / driving light covers on the sloping nose.
    const lens = (u, v, raise = 0) =>
      deck(2.237 - 0.191 * v - 0.02 * u, s * (0.479 + 0.326 * u + 0.029 * v), 0.014 + raise);
    const patch = (l, r, low, hi, h, c, mode = 0, key = '') =>
      b.surface(9, 5, (u, v) => lens(mix(l, r, u), mix(low, hi, v), h), c, mode, key, s > 0);
    patch(0, 1, 0, 1, 0, black);
    patch(0.054, 0.945, 0.078, 0.918, 0.002, 0x7c8585, metal);
    patch(0.67, 0.943, 0.078, 0.918, 0.009, amber, lit);
    patch(0.074, 0.658, 0.113, 0.826, 0.005, 0xf1f5ed, lit);
    for (let j = 0; j < 13; j++) {
      const u = 0.088 + j * 0.066;
      b.bar(lens(u, 0.09, 0.007), lens(u, 0.88, 0.006), 0.0023, j > 9 ? 0xe05908 : alloy, metal);
    }
    patch(0.036, 0.661, 0.063, 0.933, 0.009, white, 0, 'tint');
    for (const u of [0, 1])
      b.tube(
        path(9, (v) => lens(u, v, 0.006)),
        0.008,
        black,
      );
    for (const v of [0, 1])
      b.tube(
        path(9, (u) => lens(u, v, 0.006)),
        0.008,
        black,
      );
    duct(b, (u, v) => deck(1.849 - u * 0.55, s * (0.295 + 0.07 * u + 0.094 * v), 0.006), s < 0);
    b.tube(
      path(27, (u) => deck(mix(0.993, 2.266, u), s * mix(0.547, 0.453, u), 0.003)),
      0.004,
      0x410c09,
    );
    b.tube(
      path(16, (u) => deck(1.007 + u * 0.21, s * (0.837 - 0.073 * u), 0.005)),
      0.008,
      rubber,
    );
    b.ball(1.978, 0.529, s * 0.955, 0.044, 0.017, 0.011, amber, lit);
  }
  b.surface(
    36,
    1,
    (u, v) => {
      const z = (u - 0.5) * 1.782;
      return [2.404 - 0.129 * (z / 0.891) ** 6 - 0.355 * v, 0.125 + 0.017 * v, z];
    },
    black,
    0,
    '',
    true,
  );
  b.tube(
    path(36, (u) => [2.392 - 0.129 * (2 * u - 1) ** 6, 0.123, (u - 0.5) * 1.782]),
    0.018,
    black,
  );
  return grille;
}

// The hinge is at the back of each cover. In the closed position the top
// skin is sampled on the fender itself, including the transverse curvature.
export function popUpLamps(body, Batch, color) {
  const b = new Batch('lacquer');
  const hinge = 1.717,
    y = 0.719,
    angle = 0.611;
  for (const s of sides) {
    const lid = (u, v) => {
      const [x, h, z] = deck(hinge + 0.306 * u, s * (0.491 + 0.34 * v - 0.014 * u), 0.009);
      return [x - hinge, h - y, z];
    };
    b.surface(8, 12, lid, color, paint, '', s > 0);
    for (const v of [0, 1]) {
      b.tube(
        path(10, (u) => lid(u, v)),
        0.005,
        black,
      );
      b.surface(
        8,
        1,
        (u, t) => {
          const [x, h, z] = lid(u, v);
          return [x - 0.078 * t * u, h - t * 0.192 * u, z];
        },
        rubber,
        0,
        '',
        (v === 1) === s > 0,
      );
    }
    for (const u of [0, 1])
      b.tube(
        path(9, (v) => lid(u, v)),
        0.0045,
        black,
      );
    b.box(0.242, -0.252, s * 0.646, 0.052, 0.165, 0.331, black, 0, '', null, 0, 0, -angle);
    b.box(0.272, -0.273, s * 0.646, 0.025, 0.128, 0.282, alloy, metal, '', null, 0, 0, -angle);
    b.box(0.288, -0.284, s * 0.646, 0.015, 0.097, 0.251, 0xfffcdf, lit, '', null, 0, 0, -angle);
  }
  const lights = b.build(body, hinge, y, 0);
  body.userData.lampHinge = lights;
  let t;
  return (on, dt) => {
    // On a camera switch, start in the current lighting state.
    t = t == null ? Number(!!on) : T.MathUtils.clamp(t + (on ? 1 : -1) * dt * 2.75, 0, 1);
    lights.rotation.z = angle * t * t * (3 - 2 * t);
  };
}

function sideDetails(b, s, color) {
  const line = (a, c, r = 0.004, col = 0x430d0b) =>
    b.tube(
      path(12, (u) => sidePoint(mix(a[0], c[0], u), mix(a[1], c[1], u), s, 0.005)),
      r,
      col,
    );
  // NACA duct in the door, lower intercooler scoop and extractor slots.
  duct(b, (u, v) => sidePoint(-0.089 - 0.769 * u, 0.61 + 0.028 * u + 0.101 * v, s, 0.007), s > 0);
  const scoop = (u, v) =>
    sidePoint(-0.201 - 0.691 * u + 0.107 * v, 0.224 + 0.188 * v * (0.148 + 0.852 * u), s, 0.008);
  b.surface(12, 3, scoop, black, 0, '', s > 0);
  b.tube(
    path(16, (u) => scoop(u, 1)),
    0.013,
    color,
    paint,
  );
  b.bar(scoop(1, 0), scoop(1, 1), 0.015, rubber);
  for (let i = 0; i < 5; i++) {
    const slot = (u, v) =>
      sidePoint(-1.925 - 0.059 * i - 0.039 * u + 0.044 * v, 0.527 + v * (0.219 - 0.006 * i), s, 0.006);
    b.surface(1, 5, slot, black, 0, '', s > 0);
    b.tube(
      path(5, (v) => slot(1, v)),
      0.007,
      color,
      paint,
    );
  }
  line([-0.96, 0.764], [-0.978, 0.206]);
  line([-0.978, 0.206], [0.852, 0.206]);
  line([0.852, 0.206], [0.899, 0.746]);
  line([-0.971, 0.749], [0.864, 0.719], 0.005);
  line([-1.065, 0.776], [-0.952, 0.482]);
  line([0.933, 0.483], [0.961, 0.742]);
  b.tube(
    path(5, (u) => sidePoint(-0.934 + u * 0.109, 0.57, s, 0.009)),
    0.012,
    black,
    0,
    10,
  );
  b.ball(-0.926, 0.537, s * 0.977, 0.009, 0.009, 0.009, alloy, metal);
  b.cylinder(-1.131, 0.682, s * 0.999, 0.073, 0.019, black, 0, 1, 24, PI / 2);
  b.cylinder(-1.131, 0.682, s * 1.01, 0.064, 0.008, color, paint, 1, 24, PI / 2);
  b.ball(-1.099, 0.688, s * 1.016, 0.008, 0.008, 0.005, alloy, metal);
}

function tail(b, brake, tag, grille, color) {
  b.box(-2.278, 0.476, 0, 0.067, 0.607, 1.794, color, paint);
  b.box(-2.31, 0.618, 0, 0.04, 0.263, 1.794, black);
  grille(-2.332, 0.618, 0, 1.758, 0.247, -1);
  b.box(-2.312, 0.453, 0, 0.042, 0.027, 1.826, rubber);
  b.box(-2.284, 0.345, 0, 0.085, 0.178, 1.791, color, paint);
  b.box(-2.306, 0.19, 0, 0.082, 0.135, 1.676, black);
  b.box(-2.28, 0.13, 0, 0.196, 0.035, 1.774, rubber);
  for (const s of sides) b.box(-2.305, 0.394, s * 0.884, 0.054, 0.453, 0.089, color, paint);
  b.box(-2.337, 0.359, 0, 0.021, 0.154, 0.351, black);
  b.face(-2.35, 0.36, 0, 0.329, 0.14, tag, white, lit, 0, -PI / 2);
  // Centre wastegate flanked by the two main exhaust pipes.
  for (const s of [-1, 0, 1]) {
    const r = s ? 0.056 : 0.044;
    b.cylinder(-2.34, 0.208, s * 0.113, r, 0.119, alloy, metal, 1, 32, 0, PI / 2);
    b.cylinder(-2.402, 0.208, s * 0.113, r - 0.008, 0.01, black, 0, 1, 32, 0, PI / 2);
  }
  for (const s of sides) {
    for (const z of [0.554, 0.765]) {
      const col = z > 0.6 ? 0xff6009 : 0xed1011;
      b.cylinder(-2.344, 0.617, s * z, 0.103, 0.044, black, 0, 1, 36, 0, PI / 2);
      b.cylinder(-2.37, 0.617, s * z, 0.089, 0.024, col, paint, 1, 36, 0, PI / 2);
      b.shape(
        new T.TorusGeometry(0.069, 0.014, 6, 32),
        -2.383,
        0.617,
        s * z,
        1,
        1,
        1,
        col,
        lit,
        '',
        0,
        PI / 2,
      );
      b.cylinder(-2.385, 0.617, s * z, 0.046, 0.014, z > 0.6 ? 0xec681e : 0xc0090b, lit, 1, 28, 0, PI / 2);
      if (z < 0.6) brake.cylinder(-2.396, 0.617, s * z, 0.081, 0.01, 0xff2014, lit, 1, 36, 0, PI / 2);
    }
    for (let j = 0; j < 5; j++) b.box(-2.355, 0.19, s * (0.287 + j * 0.118), 0.055, 0.092, 0.019, grey);
    b.box(-2.335, 0.334, s * 0.714, 0.022, 0.062, 0.158, 0xaa0c13, paint);
    b.tube(
      [
        [-2.315, 0.755, s * 0.894],
        [-2.295, 0.764, s * 0.912],
        [-2.24, 0.791, s * 0.933],
      ],
      0.012,
      color,
      paint,
    );
  }
  // Mesh centre emblem and deck script.
  b.face(-2.342, 0.622, 0, 0.168, 0.183, 'unit-f40-decal-emblem', white, 0, 0, -PI / 2);
}

function spoiler(b, color, canvasMap, tuned) {
  const foil = tuned ? 0x1d2226 : color;
  const label = canvasMap('unit-f40-decal-wing', 384, 152, (g) => {
    g.textAlign = 'center';
    g.font = 'italic 900 132px Arial';
    g.fillStyle = '#e38a70';
    g.fillText('F40', 194, 126, 352);
    g.fillStyle = '#611610';
    g.fillText('F40', 190, 121, 352);
  });
  for (const s of sides) {
    // Broad swept endplates grow directly out of the rear haunches.
    const at = (u, v, w) => [
      mix(-2.28 - 0.018 * v, -1.864 - 0.156 * v, u),
      0.743 + v * (0.45 - 0.037 * u),
      s * (0.948 - 0.026 * v - 0.049 * w + 0.009 * sin(u * PI)),
    ];
    for (const w of [0, 1]) b.surface(6, 4, (u, v) => at(u, v, w), color, paint, '', s < 0 !== !!w);
    for (const u of [0, 1]) {
      b.surface(1, 4, (w, v) => at(u, v, w), color, paint, '', s < 0 !== !u);
      for (const w of [0, 1]) b.bar(at(u, 0, w), at(u, 1, w), 0.013, color, paint);
    }
    b.surface(6, 1, (u, v) => at(u, 1, v), color, paint, '', s < 0);
    b.tube(
      path(10, (u) => at(u, 1, 0)),
      0.012,
      color,
      paint,
    );
    b.surface(
      6,
      1,
      (u, v) => {
        const [x, y, z] = at(0.117 + 0.664 * (s > 0 ? u : 1 - u), 0.559 + 0.209 * v, 0);
        return [x, y, z + s * 0.004];
      },
      white,
      0,
      label,
    );
  }
  const airfoil = (u, v, side) => [
    -2.303 + u * 0.31,
    1.17 - 0.048 * u + side * (0.008 + 0.024 * sin(PI * u) ** 0.66) + 0.009 * v * v,
    v * 0.907,
  ];
  for (const side of sides)
    b.surface(14, 8, (u, v) => airfoil(u, 2 * v - 1, side), foil, paint, '', side > 0);
  for (const u of [0, 1])
    b.surface(1, 8, (t, v) => airfoil(u, v * 2 - 1, 2 * t - 1), foil, paint, '', u === 0);
  if (tuned) b.bar([-2.304, 1.195, -0.908], [-2.304, 1.195, 0.908], 0.027, black, paint, 10);
}

function engineBay(b, color, canvasMap) {
  b.box(-1.311, 0.585, 0, 1.418, 0.178, 1.152, black);
  const panel = (u, v) => [
    -1.976 + 1.384 * v,
    0.827 + 0.36 * v + 0.018 * sin(v * PI) - 0.026 * u * u,
    0.567 * u,
  ];
  for (const s of sides) {
    b.box(-1.223, 0.744, s * 0.346, 0.583, 0.114, 0.318, grey);
    for (let j = 0; j < 16; j++)
      b.box(-1.494 + 0.035 * j, 0.812, s * 0.346, 0.014, 0.016, 0.306, 0x7e8483, metal);
    b.box(-1.353, 0.788, s * 0.117, 0.538, 0.102, 0.155, red, paint);
    for (let j = 0; j < 4; j++)
      b.box(-1.35, 0.841, s * (0.082 + 0.024 * j), 0.493, 0.009, 0.008, alloy, metal);
    b.tube(
      [
        [-1.052, 0.805, s * 0.128],
        [-0.904, 0.852, s * 0.138],
        [-0.804, 0.862, s * 0.373],
        [-0.812, 0.756, s * 0.409],
      ],
      0.041,
      alloy,
      metal,
      10,
    );
    b.tube(
      [
        [-1.719, 0.759, s * 0.331],
        [-1.644, 0.779, s * 0.22],
        [-1.463, 0.802, s * 0.222],
      ],
      0.039,
      rubber,
      0,
      10,
    );
    b.tube(
      path(16, (v) => panel(s, v)),
      0.024,
      black,
    );
    b.surface(
      16,
      3,
      (u, v) => {
        const [x, y, z] = panel(s, u);
        return [x, mix(y, deck(x, s * 0.818)[1], v), mix(z, s * 0.818, v)];
      },
      color,
      paint,
      '',
      s > 0,
    );
    for (let j = 0; j < 5; j++) {
      const x = -1.742 + j * 0.097;
      const airSlot = (u, v) => {
        const X = x + 0.065 * u,
          t = (X + 1.976) / 1.384;
        const [a, y, z] = panel(s, t);
        const k = 0.142 + 0.513 * v;
        return [a, mix(y, deck(a, s * 0.818)[1], k) + 0.006, mix(z, s * 0.818, k)];
      };
      b.surface(1, 1, airSlot, black, 0, '', s > 0);
      b.bar(airSlot(0.08, 0.04), airSlot(0.08, 0.94), 0.009, color, paint);
    }
  }
  b.surface(16, 14, (u, v) => panel(2 * u - 1, v), white, 0, 'tint');
  for (let j = 0; j < 11; j++) {
    const t = 0.078 + j * 0.08;
    b.surface(
      12,
      1,
      (u, v) => {
        const [x, y, z] = panel((u * 2 - 1) * 0.894, t + 0.032 * v);
        return [x, y + 0.012 + v * 0.005, z];
      },
      rubber,
    );
    b.tube(
      path(12, (u) => panel((u * 2 - 1) * 0.89, t + 0.04)),
      0.01,
      0x778085,
      metal,
    );
  }
  b.tube(
    path(16, (v) => panel(0, v)),
    0.014,
    grey,
  );
  const script = canvasMap('unit-f40-script', 512, 106, (g) => {
    g.fillStyle = '#121418';
    g.fillRect(0, 0, 512, 106);
    g.font = 'bold 110px Georgia';
    g.fillStyle = '#f7f7ed';
    g.textAlign = 'center';
    g.fillText('Ferrari', 256, 94, 497);
    g.fillRect(108, 15, 280, 6);
  });
  b.surface(1, 1, (u, v) => [-2.151 + 0.068 * v, 0.819 + 0.003 * v, (u - 0.5) * 0.35], white, 0, script);
}

function greenhouse(b, color, inside) {
  const roof = (u, v) => [
    -0.634 + v * 0.761 - 0.057 * u * u * v,
    1.196 + 0.037 * sin(PI * v) - 0.018 * v - 0.043 * u ** 4,
    u * (0.628 + 0.028 * v),
  ];
  const bottom = (u) => deck(0.99, 0.801 * u, 0.004);
  const screen = (u, v) => {
    const top = roof(u, 1),
      foot = bottom(u);
    return [
      mix(foot[0], top[0], v) + 0.071 * (1 - u * u) * sin(PI * v),
      mix(foot[1], top[1], v) + 0.014 * sin(PI * v),
      mix(foot[2], top[2], v),
    ];
  };
  b.surface(16, 9, (u, v) => roof(u * 2 - 1, v), color, paint);
  b.surface(
    12,
    8,
    (u, v) => {
      const [x, y, z] = roof(u * 2 - 1, v);
      return [x, y - 0.028, z];
    },
    rubber,
    0,
    '',
    true,
  );
  if (!inside) b.surface(20, 7, (u, v) => screen(u * 2 - 1, v), white, 0, 'tint', true);
  for (const v of [0, 1])
    b.tube(
      path(20, (u) => screen(u * 2 - 1, v)),
      0.021,
      black,
    );
  // Single central wiper pivot and blade.
  b.bar(screen(-0.08, 0.02), screen(0.344, 0.093), 0.011, black);
  b.tube(
    path(12, (u) => screen(-0.136 + 1.02 * u, 0.08 + 0.052 * u)),
    0.014,
    rubber,
  );
  for (const s of sides) {
    const edge = path(10, (v) => roof(s, v));
    b.tube(edge, 0.026, color, paint, 8);
    b.tube(
      path(9, (v) => screen(s, v)),
      0.032,
      color,
      paint,
      9,
    );
    b.tube(
      path(9, (v) => {
        const [x, y, z] = screen(s, v);
        return [x, y - 0.012, z - 0.019 * s];
      }),
      0.028,
      black,
      0,
      9,
    );
    const a = [-0.59, 0.795, s * 0.804],
      c = roof(s, 0),
      d = roof(s, 1),
      foot = screen(s, 0);
    const pillarTop = [-0.469, 1.169, s * 0.648];
    const front = [0.664, 0.757, 0.799 * s],
      pillar = screen(s, 0.289);
    if (!inside) {
      b.surface(
        1,
        1,
        (u, v, i, j) =>
          [
            [a, foot],
            [c, d],
          ][j][i],
        white,
        0,
        'tint',
        s < 0,
      );
    }
    b.bar(a, pillarTop, 0.026, black);
    b.bar(front, pillar, 0.012, black);
    b.bar(a, foot, 0.02, black);
    b.bar([-0.596, 0.778, s * 0.821], [0.98, 0.738, s * 0.821], 0.018, color, paint);
    b.tube([a, c, d], 0.018, black);
    // Painted rear sail, cut back for the triangular intake behind the door.
    const aft = [-1.866, 0.81, s * 0.814],
      vent = [-1.354, 0.824, s * 0.805];
    const top = [-0.616, 1.152, s * 0.646];
    b.surface(
      1,
      1,
      (u, v, i, j) =>
        [
          [aft, a],
          [top, c],
        ][j][i],
      color,
      paint,
      '',
      s < 0,
    );
    b.tube([aft, top, c, a], 0.026, color, paint);
    if (inside)
      b.surface(
        1,
        1,
        (u, v, i, j) =>
          [
            [aft, a],
            [top, c],
          ][j][i],
        rubber,
        0,
        '',
        s > 0,
      );
    b.surface(
      1,
      1,
      (u, v, i, j) =>
        [
          [vent, [-0.644, 0.833, s * 0.818]],
          [
            [-0.816, 1.074, s * 0.715],
            [-0.645, 1.108, s * 0.698],
          ],
        ][j][i],
      black,
      0,
      '',
      s < 0,
    );
    b.tube(
      [vent, [-0.816, 1.074, s * 0.715], [-0.645, 1.108, s * 0.698], [-0.644, 0.833, s * 0.818], vent],
      0.009,
      rubber,
    );
    for (let i = 0; i < 3; i++)
      b.bar([-0.743 - 0.039 * i, 0.852, s * 0.819], [-0.709 - 0.039 * i, 1.058, s * 0.739], 0.012, grey);
    if (!inside) {
      b.bar([0.512, 0.76, s * 0.81], [0.513, 0.85, s * 1.003], 0.029, black);
      b.ball(0.515, 0.871, 1.041 * s, 0.107, 0.054, 0.122, color, paint);
      b.ball(0.443, 0.873, 1.046 * s, 0.047, 0.049, 0.103, rubber);
      b.ball(0.423, 0.877, 1.046 * s, 0.034, 0.04, 0.091, alloy, metal);
    }
  }
  b.tube(
    path(16, (u) => roof(u * 2 - 1, 0)),
    0.024,
    color,
    paint,
  );
  // Firewall with a separate window into the engine compartment.
  b.box(-0.62, 0.625, 0, 0.049, 0.424, 1.58, black);
  b.box(-0.625, 1.132, 0, 0.049, 0.077, 1.236, rubber);
  if (!inside) b.face(-0.614, 0.958, 0, 1.296, 0.29, 'tint', white, 0, 0, PI / 2);
}

function bucketSeats(b, inside) {
  const cloth = 0xcd1018;
  b.box(0.057, 0.284, 0, 1.53, 0.041, 1.548, black);
  for (const s of sides) {
    const z = 0.382 * s;
    b.ball(-0.281, 0.708, z, 0.099, 0.416, 0.241, black, 0, 0.186);
    b.ball(-0.258, 0.709, z, 0.102, 0.407, 0.232, cloth, 0, 0.186);
    b.ball(-0.043, 0.411, z, 0.297, 0.084, 0.229, cloth);
    b.ball(-0.32, 1.004, z, 0.069, 0.123, 0.151, cloth, 0, 0.15);
    for (const d of sides) {
      b.ball(-0.172, 0.642, z + 0.186 * d, 0.103, 0.257, 0.071, cloth, 0, 0.222);
      b.ball(-0.051, 0.465, z + 0.196 * d, 0.295, 0.078, 0.067, cloth, 0, -0.112);
      b.ball(-0.218, 0.902, z + 0.088 * d, 0.029, 0.027, 0.059, black);
      b.bar([-0.235, 0.879, z + 0.076 * d], [-0.152, 0.504, z + 0.156 * d], 0.019, black, 0, 8);
    }
    if (inside) {
      b.box(0.13, 0.521, s * 0.792, 1.504, 0.467, 0.073, grey);
      b.box(0.067, 0.69, s * 0.749, 1.352, 0.081, 0.061, black);
      b.box(0.061, 0.506, s * 0.744, 0.737, 0.059, 0.084, black);
      b.tube(
        [
          [0.036, 0.61, s * 0.735],
          [0.113, 0.545, s * 0.698],
          [0.186, 0.61, s * 0.735],
        ],
        0.012,
        red,
      );
      for (const x of [-0.469, 0.554])
        for (const y of [0.358, 0.647]) b.ball(x, y, 0.753 * s, 0.009, 0.009, 0.009, alloy, metal);
    }
  }
  if (!inside) {
    b.box(0.672, 0.626, 0, 0.638, 0.246, 1.59, rubber);
    b.box(0.628, 0.738, 0.382, 0.326, 0.14, 0.56, black);
    b.shape(
      new T.TorusGeometry(0.175, 0.018, 7, 30),
      0.354,
      0.7,
      0.382,
      1,
      1,
      1,
      black,
      0,
      '',
      0,
      PI / 2,
      -0.22,
    );
  }
}

export function f40Body(b, brake, canvasMap, tag, color, inside, tuned) {
  bodywork(b, color);
  const grille = nosePanel(b, color, canvasMap);
  markings(b, canvasMap);
  for (const side of sides) sideDetails(b, side, color);
  tail(b, brake, tag, grille, color);
  engineBay(b, color, canvasMap);
  greenhouse(b, color, inside);
  bucketSeats(b, inside);
  spoiler(b, color, canvasMap, tuned);
}

export function f40Wheel(b, back) {
  const r = back ? 0.362 : 0.348,
    width = back ? 0.329 : 0.252;
  const front = width * 0.5,
    depth = back ? 0.066 : 0.032;
  const disc = (z, r, h, c, m = 0, n = 36) => b.cylinder(0, 0, z, r, h, c, m, 1, n, PI / 2);
  const ring = (z, r, d, c, m = 0) => b.shape(new T.TorusGeometry(r, d, 7, 40), 0, 0, z, 1, 1, 1, c, m);
  b.surface(
    48,
    1,
    (u, v) => [r * cos(2 * PI * u), r * sin(2 * PI * u), (front - 0.034) * (2 * v - 1)],
    black,
  );
  disc(-0.034, 0.301, 0.064, rubber, 0, 48);
  for (const s of sides) {
    b.surface(
      1,
      48,
      (u, v) => [
        mix(0.228, r - 0.034, u) * cos(2 * PI * v),
        mix(0.228, r - 0.034, u) * sin(2 * PI * v),
        s * front,
      ],
      rubber,
      0,
      '',
      s < 0,
    );
    ring(s * (front - 0.034), r - 0.034, 0.035, rubber);
    ring(s * front, r - 0.05, 0.003, grey);
    ring(s * front, 0.246, 0.004, black);
  }
  for (const k of [-1, 0, 1]) ring(0.043 * k, r - 0.002, 0.003, rubber);
  const face = front - depth;
  disc(face - 0.036, 0.24, 0.01, black);
  disc(face - 0.015, 0.194, 0.023, 0x828487, metal);
  ring(face, 0.203, 0.013, alloy, metal);
  ring(front, 0.231, 0.011, alloy, metal);
  ring(front + 0.004, 0.219, 0.004, white);
  b.surface(
    40,
    1,
    (u, v) => [0.216 * cos(2 * PI * u), 0.216 * sin(2 * PI * u), front - v * (depth + 0.019)],
    alloy,
    metal,
  );

  for (let i = 0; i < 20; i++) {
    const a = (i * PI) / 10;
    b.cylinder(0.202 * cos(a), 0.202 * sin(a), face + 0.012, 0.007, 0.012, black, 0, 1, 6, PI / 2);
    b.cylinder(0.166 * cos(a), 0.166 * sin(a), face + 0.001, 0.005, 0.009, rubber, 0, 1, 6, PI / 2);
  }
  // Five tapered cast spokes, polished stepped lip and centre lock.
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * PI) / 5 + PI / 2;
    const cross = [
      [0.037, 0.048, 0.038],
      [0.074, 0.042, 0.031],
      [0.174, 0.024, 0.014],
      [0.215, 0.038, 0.016],
    ];
    b.surface(
      8,
      3,
      (u, v, k, j) => {
        const [rad, w, d] = cross[j],
          lateral = w * cos(u * 2 * PI);
        return [
          rad * cos(a) - lateral * sin(a),
          rad * sin(a) + lateral * cos(a),
          face + d + sin(u * 2 * PI) * 0.016,
        ];
      },
      alloy,
    );
  }
  disc(face + 0.028, 0.076, 0.038, alloy);
  disc(face + 0.049, 0.052, 0.017, grey, metal, 6);
  disc(face + 0.061, 0.039, 0.014, alloy, metal, 6);
  disc(face + 0.071, 0.022, 0.006, 0xffbd14);
  disc(face + 0.076, 0.011, 0.006, black, 0, 10);
  const wheel = b.build(new T.Group());
  wheel.userData.radius = r;
  return wheel;
}

// Retain the wedge, the dark engine cover and the wing when the car is
// beyond the wheel animation range. No glass, decals or lights to animate.
export function distantF40(scene, b, color) {
  const shape = [
    [rear, 0.918, 0.785, 0.79],
    [-1.91, 0.991, 0.81, 0.827],
    [-0.62, 0.949, 0.79, 1.181],
    [0.106, 0.927, 0.771, 1.178],
    [0.99, 0.962, 0.775, 0.72],
    [1.58, 0.98, 0.768, 0.646],
    [nose, 0.79, 0.412, 0.43],
  ];
  for (const s of sides) {
    const flank = (i, j) => {
      const [x, w, y, h] = shape[i];
      return [x, [0.142, y, h][j], s * [w - 0.035, w, i > 1 && i < 4 ? 0.641 : 0.781][j]];
    };
    b.surface(shape.length - 1, 1, (u, v, i, j) => flank(i, j), color, 0, '', s < 0);
    b.surface(shape.length - 1, 1, (u, v, i, j) => flank(i, j + 1), black, 0, '', s < 0);
    for (const x of [-axle, axle]) b.cylinder(x, 0.35, s * 0.907, 0.35, 0.221, rubber, 0, 1, 12, PI / 2);
    b.box(-2.126, 0.966, 0.906 * s, 0.316, 0.429, 0.073, color);
    b.box(nose, 0.326, 0.628 * s, 0.026, 0.094, 0.218, white, lit);
    b.box(rear - 0.026, 0.61, 0.67 * s, 0.018, 0.137, 0.314, red, lit);
  }
  for (let i = 0; i < shape.length - 1; i++)
    b.surface(
      1,
      1,
      (u, v, a, j) => {
        const [x, , , h] = shape[i + a];
        return [x, h, (j * 2 - 1) * (i + a > 1 && i + a < 4 ? 0.641 : 0.781)];
      },
      i === 1 || i === 3 ? black : color,
      0,
      '',
      true,
    );
  b.box(-2.13, 1.169, 0, 0.337, 0.061, 1.89, color);
  b.box(rear, 0.604, 0, 0.047, 0.283, 1.811, black);
  b.box(rear, 0.329, 0, 0.043, 0.256, 1.807, color);
  b.box(nose - 0.019, 0.275, 0, 0.044, 0.262, 1.579, color);
  const body = b.build(scene);
  body.userData.disposeGeometry = true;
  return body;
}
