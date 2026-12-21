// Japanese sports models. All sections are in metres, from tail to nose.
// Stations specify X, half-width, fender height and centreline height.
// Roof rails specify X, height and half-width at the window frame.
import * as T from 'three';
import { specs } from './handling.js';
import { bodyPanels } from './body-panels.js';
import { trim as pad } from './transport-detail.js';
import { detailing, headlampPods } from './sports-details.js';

const { PI, sin, cos, abs } = Math;
const sides = [-1, 1],
  black = 0x090b10,
  rubber = 0x181a20,
  steel = 0xcbd0d4,
  trim = 0x292c33,
  paint = 2,
  metal = 3;
const mix = (a, b, t) => a + (b - a) * t;
const blend = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
const line = (n, at) => Array.from({ length: n + 1 }, (_, i) => at(i / n));
const sat = (t) => Math.max(0, Math.min(1, t));

const styles = {
  lancer: {
    mirrorX: 0.665,
    wing: [-2.035, 1.257, 0.707, 0.208],
    belt: 0.924,
    roof: 1.45,
    radius: 0.318,
    shoulder: 0.061,
    badge: 'unit-road-mmc',
    accent: 0xca2830,
    stations: [
      [-2.197, 0.809, 0.934, 0.95],
      [-2.133, 0.841, 0.985, 0.992],
      [-1.93, 0.867, 1.001, 0.995],
      [-1.62, 0.885, 0.989, 0.991],
      [-1.32, 0.889, 0.98, 0.968],
      [-1.087, 0.876, 0.976, 0.952],
      [-0.855, 0.848, 0.962, 0.938],
      [-0.58, 0.839, 0.953, 0.938],
      [-0.152, 0.833, 0.939, 0.931],
      [0.354, 0.838, 0.923, 0.919],
      [0.882, 0.858, 0.908, 0.908],
      [1.04, 0.877, 0.895, 0.892],
      [1.3, 0.886, 0.863, 0.855],
      [1.593, 0.88, 0.837, 0.819],
      [1.87, 0.858, 0.799, 0.782],
      [2.051, 0.849, 0.775, 0.752],
      [2.174, 0.833, 0.739, 0.719],
      [2.276, 0.795, 0.673, 0.697],
    ],
    rails: [
      [-1.478, 0.987, 0.817],
      [-1.181, 1.236, 0.752],
      [-0.891, 1.366, 0.705],
      [-0.752, 1.395, 0.684],
      [-0.217, 1.406, 0.676],
      [0.178, 1.385, 0.683],
      [0.326, 1.352, 0.692],
      [0.655, 1.13, 0.733],
      [0.943, 0.903, 0.805],
    ],
    // Main window outlines (lower X/Y, upper X/Y). Split at the B-pillar.
    windows: [
      [-1.022, 0.993, -0.862, 1.273],
      [-0.936, 0.986, -0.814, 1.31],
      [-0.74, 0.98, -0.722, 1.334],
      [-0.226, 0.966, -0.25, 1.349],
      [-0.09, 0.962, -0.126, 1.345],
      [0.254, 0.947, 0.167, 1.322],
      [0.546, 0.934, 0.312, 1.283],
      [0.725, 0.94, 0.554, 1.112],
      [0.796, 0.962, 0.747, 0.995],
    ],
    post: 3,
    rim: 0.221,
    spokes: 6,
    rearBow: 0.095,
    bow: 0.142,
    corner: 0.345,
  },
  supra: {
    mirrorX: 0.57,
    wing: [-2.052, 1.152, 0.739, 0.225],
    belt: 0.86,
    roof: 1.275,
    radius: 0.329,
    shoulder: 0.105,
    badge: 'unit-road-tri',
    accent: 0xbc3232,
    stations: [
      [-2.269, 0.795, 0.751, 0.798],
      [-2.213, 0.844, 0.822, 0.867],
      [-2.132, 0.875, 0.873, 0.91],
      [-1.94, 0.893, 0.914, 0.931],
      [-1.67, 0.9, 0.947, 0.959],
      [-1.32, 0.905, 0.939, 0.935],
      [-1.101, 0.898, 0.91, 0.912],
      [-0.792, 0.867, 0.859, 0.865],
      [-0.432, 0.851, 0.835, 0.845],
      [-0.033, 0.851, 0.823, 0.818],
      [0.365, 0.854, 0.813, 0.811],
      [0.808, 0.875, 0.824, 0.806],
      [1.072, 0.888, 0.828, 0.78],
      [1.293, 0.891, 0.817, 0.745],
      [1.533, 0.884, 0.783, 0.71],
      [1.746, 0.87, 0.726, 0.67],
      [1.935, 0.851, 0.669, 0.621],
      [2.077, 0.832, 0.607, 0.577],
      [2.159, 0.803, 0.546, 0.531],
      [2.224, 0.759, 0.476, 0.493],
    ],
    rails: [
      [-1.69, 0.945, 0.69],
      [-1.258, 1.112, 0.634],
      [-0.797, 1.209, 0.594],
      [-0.579, 1.229, 0.589],
      [-0.258, 1.233, 0.595],
      [0.019, 1.21, 0.614],
      [0.17, 1.164, 0.628],
      [0.508, 0.998, 0.68],
      [0.854, 0.824, 0.765],
    ],
    windows: [
      [-1.177, 0.94, -1.147, 0.967],
      [-1.038, 0.921, -0.976, 1.085],
      [-0.739, 0.873, -0.76, 1.144],
      [-0.601, 0.858, -0.679, 1.159],
      [-0.519, 0.851, -0.592, 1.171],
      [-0.27, 0.843, -0.27, 1.178],
      [0.121, 0.832, 0.012, 1.154],
      [0.398, 0.837, 0.134, 1.112],
      [0.586, 0.85, 0.401, 0.973],
      [0.648, 0.865, 0.586, 0.881],
    ],
    post: 3,
    rim: 0.222,
    spokes: 5,
    rearBow: 0.135,
    bow: 0.235,
    corner: 0.447,
  },
  gtr: {
    mirrorX: 0.57,
    wing: [-2.177, 1.124, 0.809, 0.23],
    belt: 0.949,
    roof: 1.37,
    radius: 0.355,
    shoulder: 0.07,
    badge: 'unit-road-gt',
    accent: 0xd3202a,
    stations: [
      [-2.327, 0.846, 0.939, 0.981],
      [-2.27, 0.885, 0.997, 1.017],
      [-2.047, 0.916, 1.01, 1.026],
      [-1.84, 0.935, 1.005, 1.015],
      [-1.567, 0.95, 1, 0.998],
      [-1.32, 0.945, 0.988, 0.976],
      [-1.08, 0.921, 0.963, 0.945],
      [-0.773, 0.889, 0.939, 0.935],
      [-0.42, 0.882, 0.929, 0.925],
      [0.139, 0.882, 0.919, 0.931],
      [0.719, 0.896, 0.921, 0.93],
      [1.036, 0.936, 0.911, 0.904],
      [1.39, 0.944, 0.887, 0.858],
      [1.68, 0.935, 0.854, 0.806],
      [1.959, 0.919, 0.804, 0.759],
      [2.136, 0.897, 0.738, 0.713],
      [2.271, 0.881, 0.666, 0.686],
      [2.345, 0.852, 0.61, 0.642],
    ],
    rails: [
      [-1.746, 1.005, 0.754],
      [-1.294, 1.142, 0.695],
      [-0.788, 1.293, 0.613],
      [-0.601, 1.315, 0.615],
      [-0.236, 1.327, 0.621],
      [0.064, 1.301, 0.631],
      [0.227, 1.246, 0.65],
      [0.59, 1.077, 0.729],
      [0.984, 0.913, 0.858],
    ],
    windows: [
      [-1.22, 1.042, -1.192, 1.055],
      [-0.985, 1.021, -0.844, 1.194],
      [-0.752, 0.998, -0.753, 1.229],
      [-0.625, 0.977, -0.705, 1.242],
      [-0.538, 0.967, -0.598, 1.25],
      [-0.124, 0.939, -0.24, 1.257],
      [0.3, 0.929, 0.063, 1.237],
      [0.531, 0.937, 0.22, 1.185],
      [0.752, 0.951, 0.602, 1.011],
      [0.813, 0.957, 0.765, 0.966],
    ],
    post: 3,
    rim: 0.257,
    spokes: 10,
    rearBow: 0.084,
    bow: 0.151,
    corner: 0.424,
  },
  rx7: {
    mirrorX: 0.446,
    wing: [-1.971, 1.043, 0.719, 0.222],
    belt: 0.796,
    roof: 1.23,
    radius: 0.319,
    shoulder: 0.112,
    badge: 'unit-road-mazda',
    accent: 0xe6a925,
    stations: [
      [-2.171, 0.719, 0.672, 0.756],
      [-2.119, 0.801, 0.764, 0.818],
      [-2.044, 0.85, 0.818, 0.855],
      [-1.841, 0.873, 0.852, 0.888],
      [-1.562, 0.882, 0.883, 0.912],
      [-1.302, 0.885, 0.889, 0.888],
      [-1.11, 0.879, 0.864, 0.857],
      [-0.915, 0.853, 0.807, 0.817],
      [-0.602, 0.826, 0.768, 0.78],
      [-0.259, 0.817, 0.763, 0.762],
      [0.128, 0.824, 0.762, 0.768],
      [0.464, 0.841, 0.78, 0.78],
      [0.764, 0.864, 0.805, 0.785],
      [1.012, 0.876, 0.813, 0.751],
      [1.217, 0.88, 0.798, 0.717],
      [1.434, 0.87, 0.751, 0.674],
      [1.589, 0.856, 0.707, 0.644],
      [1.768, 0.847, 0.652, 0.593],
      [1.922, 0.817, 0.568, 0.544],
      [2.014, 0.793, 0.512, 0.5],
      [2.079, 0.771, 0.432, 0.471],
    ],
    rails: [
      [-1.654, 0.881, 0.742],
      [-1.211, 1.043, 0.667],
      [-0.824, 1.156, 0.588],
      [-0.639, 1.179, 0.568],
      [-0.354, 1.187, 0.576],
      [-0.129, 1.167, 0.595],
      [0.019, 1.125, 0.618],
      [0.418, 0.94, 0.669],
      [0.762, 0.805, 0.754],
    ],
    windows: [
      [-1.316, 0.929, -1.301, 0.952],
      [-1.099, 0.891, -1.002, 1.055],
      [-0.884, 0.84, -0.849, 1.095],
      [-0.731, 0.818, -0.787, 1.105],
      [-0.632, 0.803, -0.679, 1.116],
      [-0.314, 0.79, -0.372, 1.128],
      [0.038, 0.788, -0.13, 1.109],
      [0.299, 0.793, 0.021, 1.06],
      [0.486, 0.798, 0.298, 0.923],
      [0.6, 0.816, 0.537, 0.846],
    ],
    post: 3,
    rim: 0.222,
    spokes: 5,
    rearBow: 0.197,
    bow: 0.285,
    corner: 0.48,
  },
};

function decals(map) {
  map('unit-road-mmc', 192, 174, (g) => {
    g.translate(96, 112);
    g.fillStyle = '#f22333';
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(-31, -54);
      g.lineTo(0, -108);
      g.lineTo(31, -54);
      g.fill();
      g.rotate((2 * PI) / 3);
    }
  });
  map('unit-road-mazda', 256, 203, (g) => {
    g.strokeStyle = '#f3f6ff';
    g.lineWidth = 18;
    g.lineJoin = 'round';
    g.beginPath();
    g.ellipse(128, 102, 115, 88, 0, 0, 2 * PI);
    g.stroke();
    g.beginPath();
    g.moveTo(19, 64);
    g.quadraticCurveTo(98, 78, 128, 143);
    g.quadraticCurveTo(158, 78, 237, 64);
    g.stroke();
  });
  for (const [type, text] of Object.entries({
    lancer: 'EVOLUTION IX',
    supra: 'Supra',
    rx7: 'RX-7',
    gtr: 'NISSAN',
  }))
    map('unit-road-' + type, 512, 114, (g) => {
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      g.font =
        type === 'supra'
          ? 'bold italic 113px Georgia'
          : type === 'gtr'
            ? '900 101px Arial'
            : 'italic bold 91px Arial';
      g.fillText(text, 256, 93, 491);
    });
}

function wheel(b, type, spec, rear) {
  const { radius, rim, spokes, badge } = spec;
  const depth =
    (type === 'gtr' ? 0.129 : type === 'lancer' ? 0.115 : 0.119) + (rear && type !== 'lancer' ? 0.014 : 0);
  const face = type === 'rx7' ? 0xac8852 : type === 'gtr' ? 0x555b69 : type === 'supra' ? 0xd4d7df : 0x989faa;
  const polar = (r, a, z) => [r * cos(a), r * sin(a), z];
  function turned(points, c, m = 0) {
    b.surface(40, points.length - 1, (u, v, i, j) => polar(points[j][0], u * 2 * PI, points[j][1]), c, m);
  }
  turned(
    [
      [rim, -depth],
      [radius - 0.038, -depth],
      [radius - 0.009, -depth + 0.013],
      [radius, -depth + 0.034],
      [radius, depth - 0.034],
      [radius - 0.007, depth - 0.014],
      [radius - 0.032, depth],
      [radius - 0.058, depth + 0.004],
      [rim, depth],
    ],
    0x17191c,
  );
  turned(
    [
      [rim + 0.015, depth + 0.002],
      [rim + 0.011, depth + 0.005],
      [rim + 0.008, depth + 0.001],
    ],
    0x27282b,
  );
  turned(
    [
      [rim, depth],
      [rim - 0.005, depth + 0.009],
      [rim - 0.013, depth + 0.008],
      [rim - 0.021, depth - 0.006],
      [rim - 0.021, -depth],
    ],
    face,
    paint,
  );
  const disc = (z, r, w, c, m = 0) => b.cylinder(0, 0, z, r, w, c, m, 1, 32, PI / 2);
  disc(-0.012, rim - 0.014, 0.046, black);
  disc(depth - 0.064, rim - 0.046, 0.014, 0x646873, metal);
  disc(depth - 0.052, 0.084, 0.021, trim);
  const split = type === 'rx7';
  for (let j = 0; j < spokes; j++) {
    const a = (j * 2 * PI) / spokes;
    for (const s of split ? sides : [1]) {
      const blade = (u, v, d = 0) => {
        const bend = type === 'gtr' ? 0.102 * (j % 2 ? 1 : -1) * (1 - v) : split ? s * (0.11 + 0.18 * v) : 0;
        const width =
          type === 'supra'
            ? 0.59 - 0.32 * v
            : type === 'lancer'
              ? 0.472 - 0.245 * v
              : type === 'gtr'
                ? 0.255 - 0.135 * v
                : 0.214 - 0.104 * v;
        return polar(
          mix(0.047, rim - 0.012, v),
          a + bend + (u - 0.5) * width,
          depth + 0.006 + 0.012 * sin(PI * u) - 0.033 * (1 - v) ** 2 + d,
        );
      };
      b.surface(6, 6, (u, v) => blade(u, v), face, paint, '', true);
      for (const k of [0, 1]) b.surface(1, 6, (u, v) => blade(k, v, -0.035 * u), trim, paint, '', k === 0);
      if (type === 'lancer' || type === 'gtr')
        b.surface(
          2,
          4,
          (u, v) => blade(0.339 + 0.32 * u, 0.161 + v * 0.78, 0.003),
          type === 'gtr' ? 0x272c35 : 0x5c6069,
          paint,
          '',
          true,
        );
    }
  }
  disc(depth - 0.016, 0.073, 0.035, face, paint);
  for (let j = 0; j < 5; j++)
    b.cylinder(...polar(0.048, j * PI * 0.4, depth + 0.005), 0.009, 0.012, steel, metal, 1, 6, PI / 2);
  disc(depth + 0.008, 0.031, 0.017, black);
  b.face(0, 0, depth + 0.017, 0.043, 0.031, badge);
  const group = b.build(new T.Group());
  group.userData.radius = radius;
  pad(b, -rim + 0.071, 0, depth - 0.042, 0.057, 0.136, 0.041, type === 'gtr' ? 0xff8222 : 0xc81215, paint);
  b.build(group).name = 'caliper';
  return group;
}

function greenhouse(b, car, color, inside) {
  const { rails, windows, post, belt, roof, station, side, deck, shoulder, type } = car;
  const sedan = type === 'lancer',
    fd = type === 'rx7',
    gtr = type === 'gtr';
  const canopy = (j, q) => {
    const [x, h, w] = rails[j],
      k = 1 - q * q;
    const px = x + [-0.094, -0.065, -0.026, 0, 0, 0.029, 0.071, 0.118, 0.118][j] * k;
    const z = (j === 0 || j === 8 ? station(px)[0] - shoulder : w) * q;
    const y = j === 0 || j === 8 ? deck(px, z)[1] + 0.003 : h + (roof - rails[4][1]) * k;
    return [px, y, z];
  };
  const pane = (j, n, c, key = '') =>
    b.surface(32, n - j, (u, v, i, k) => canopy(j + k, 2 * u - 1), c, paint, key);
  pane(2, 6, color);
  if (!inside) {
    pane(0, 2, 0xffffff, fd ? 'panorama' : 'tint');
    pane(6, 8, 0xffffff, 'tint');
    b.box(0.62, belt - 0.082, 0, 0.529, 0.177, 1.461, black);
    b.shape(
      new T.TorusGeometry(0.152, 0.016, 6, 24),
      0.406,
      belt + 0.039,
      0.377,
      1,
      1,
      1,
      trim,
      0,
      '',
      0,
      1.38,
    );
    b.box(-0.16, belt - 0.205, 0, 1.865, 0.176, 1.423, trim);
    b.box(-0.286, roof - 0.087, 0, 0.899, 0.048, 1.126, black);
    pad(b, 0.288, roof - 0.157, 0, 0.036, 0.064, 0.232, rubber);
    for (const s of sides) {
      for (const x of sedan ? [-1, -0.274] : [-0.274]) {
        pad(b, x, belt - 0.015, 0.39 * s, 0.132, 0.391, 0.369, trim, 0, 0.201);
        pad(b, x - 0.034, belt + 0.185, 0.39 * s, 0.115, 0.117, 0.229, black);
        for (const d of sides)
          pad(b, x + 0.038, belt + 0.028, s * 0.39 + d * 0.167, 0.114, 0.235, 0.041, car.accent, 0, 0.21);
      }
    }
    b.box(-1.11, belt - 0.061, 0, 0.727, 0.075, 1.41, rubber);
  }
  // Seal the cowl in both external and first-person views.
  for (const i of [0, 2, 6, 8])
    b.tube(
      line(16, (t) => canopy(i, 2 * t - 1)),
      i === 8 ? 0.021 : 0.013,
      black,
    );
  for (const s of sides) {
    const topEdge = rails.map((_, j) => canopy(j, s));
    const bottom = (x) => side(x, station(x)[1], s);
    const railAt = (x) => {
      let i = 1;
      while (i < 8 && rails[i][0] < x) i++;
      return blend(topEdge[i - 1], topEdge[i], sat((x - rails[i - 1][0]) / (rails[i][0] - rails[i - 1][0])));
    };
    const onGlass = (x, y) => {
      const [, , z] = bottom(x);
      const t = sat((y - station(x)[1]) / (roof - belt));
      return [x, y, mix(z, s * rails[4][2], t * 0.82 + t * t * 0.18) + s * 0.014 * sin(t * PI)];
    };
    const low = windows.map(([x, y]) => onGlass(x, y));
    const high = windows.map(([, , x, y]) => onGlass(x, y));
    const rim = windows.map(([, , x]) => railAt(x));
    const base = windows.map(([x]) => bottom(x));
    const last = low.length - 1;
    function strip(a, d, start, end, c, key = '') {
      b.surface(
        end - start,
        4,
        (u, v, i) => {
          const [x, y, z] = blend(a[start + i], d[start + i], v);
          return [x, y, z + s * 0.006 * sin(v * PI)];
        },
        c,
        paint,
        key,
        s < 0,
      );
    }
    strip(base, low, 0, last, color);
    strip(high, rim, 0, last, fd ? black : color);
    if (!inside) {
      strip(low, high, 0, post, 0xffffff, 'panorama');
      strip(low, high, post + 1, last, 0xffffff, 'tint');
    }
    strip(low, high, post, post + 1, black);
    // Close the pillars with strips that follow the actual roof and shoulder.
    for (const j of [0, last]) {
      const end = j === 0 ? 0 : 8;
      const inner = [base[j], low[j], high[j], rim[j]];
      const outer = [bottom(rails[end][0]), topEdge[end], topEdge[end], topEdge[end]];
      if (!j) outer[2] = outer[3] = railAt(windows[j][2] - 0.054);
      const a = j ? inner : outer,
        d = j ? outer : inner;
      strip(a, d, 0, 3, j ? black : fd ? black : color);
      if (!j)
        b.surface(
          3,
          3,
          (u, v) => {
            const x = mix(rails[0][0], windows[0][2], u);
            return blend(bottom(x), railAt(x), v);
          },
          fd ? black : color,
          paint,
          '',
          s < 0,
        );
    }
    b.tube([...low, ...high.slice().reverse(), low[0]], 0.012, black, paint, 8);
    for (const j of [post, post + 1]) b.bar(low[j], high[j], 0.012, black);
    b.tube(topEdge.slice(0, 3), sedan ? 0.032 : 0.021, fd ? black : color, paint, 10);
    b.tube(topEdge.slice(2, 7), 0.017, color, paint, 10);
    b.tube(topEdge.slice(6), 0.027, gtr ? black : color, paint, 10);
    if (sedan) b.bar(low[1], high[1], 0.011, rubber);
    // The live mirrors have their own housings and sit closer to the driver.
    const x = car.mirrorX, y = belt + 0.099;
    const baseX = x + 0.064;
    b.bar(side(baseX, station(baseX)[1] - 0.009, s), [x - 0.021, y - 0.018, 0.931 * s], 0.024, black, paint);
    if (!inside) {
      b.ball(x, y, 0.953 * s, 0.092, 0.058, 0.122, gtr ? black : color, paint);
      b.ball(x - 0.062, y, 0.957 * s, 0.027, 0.044, 0.101, steel, metal);
      if (gtr) b.bar([x + 0.058, y, 0.99 * s], [x + 0.038, y, 1.057 * s], 0.008, steel, metal);
    }
    const a = canopy(8, 0.04 * s),
      d = canopy(8, 0.867 * s);
    b.bar([a[0] - 0.025, a[1] + 0.019, a[2]], [d[0], d[1] + 0.019, d[2]], 0.008, black);
  }
}

function build(type, shape, drawings) {
  const { wheelbase, track } = specs[type],
    axle = wheelbase * 0.5;
  const { stations, radius, rails, bow, rearBow, corner } = shape;
  const nose = stations.at(-1)[0],
    tail = stations[0][0],
    arch = radius + 0.029;
  const wrap = (x, y, z) => {
    const end = x > 0 ? nose : tail;
    const t = sat((abs(x) - axle - arch) / (abs(end) - axle - arch));
    const inset =
      (x > 0 ? bow : rearBow) * z * z +
      corner * z ** 8 +
      0.057 * sat((0.309 - y) / 0.153) ** 2 +
      (x > 0 ? 0.046 : 0.038) * sat((y - (x > 0 ? 0.429 : 0.69)) / 0.281) ** 2;
    return x - Math.sign(x) * t * inset;
  };
  const panels = bodyPanels({ ...shape, axle, wheelRadius: radius, arch, wrap });
  const car = { ...shape, ...panels, wrap, type, axle, arch, track, nose, tail };
  return {
    ...shape,
    axle,
    track,
    gaugeStyle: type,
    staggered: type !== 'lancer',
    customWing: true,
    decals(map) {
      drawings(map);
      decals(map);
    },
    wheel: (b, rear) => wheel(b, type, shape, rear),
    upholstery: 0x28282e,
    distant: (scene, b, color) => distant(scene, b, car, color),
    popUp: type === 'rx7' ? (root, Batch, color) => headlampPods(root, Batch, color, car) : null,
    body(b, brake, map, tag, color, inside, tuned) {
      panels.shell(b, color);
      greenhouse(b, car, color, inside);
      detailing(b, brake, car, color, tag, tuned);
    },
  };
}
export function sportsModels(drawings) {
  return Object.fromEntries(Object.entries(styles).map(([k, v]) => [k, build(k, v, drawings)]));
}

// One material at a distance. Retain the fender profiles, sloping hood,
// rakes of the windshield and rear window, and the height of the spoiler.
function distant(scene, b, car, color) {
  const { stations, rails, axle, track, radius, wing, side, deck, nose, tail, station, wrap } = car;
  const [x, h, span, chord] = wing;
  const xs = stations.map(([x]) => x);
  b.surface(
    xs.length - 1,
    4,
    (u, v, i) => {
      const x = xs[i];
      return deck(x, (2 * v - 1) * (stations[i][1] - car.shoulder));
    },
    color,
    0,
    '',
    true,
  );
  for (const end of [tail, nose]) {
    const [w, y] = station(end),
      front = end === nose;
    b.surface(
      8,
      2,
      (u, v) => {
        const z = (2 * u - 1) * (w - car.shoulder),
          h = mix(0.161, deck(end, z)[1], v);
        return [wrap(end, h, z), h, z];
      },
      color,
      0,
      '',
      front,
    );
    for (const s of sides) {
      const z = w * 0.66 * s;
      b.box(wrap(end, y - 0.083, z), y - 0.083, z, 0.106, 0.084, 0.377, front ? 0xf6f9fc : 0xe6151e);
    }
  }
  b.box(nose - 0.016, 0.317, 0, 0.066, 0.207, 0.73, black);
  for (const [from, to] of [
    [0, 2],
    [2, 6],
    [6, 8],
  ]) {
    b.surface(
      2,
      to - from,
      (u, v, i, j) => {
        const [x, h, w] = rails[from + j];
        return [x, h + 0.031 * (1 - abs(2 * u - 1)), (2 * u - 1) * w];
      },
      from === 2 ? color : 0x263443,
    );
  }
  for (const s of sides) {
    b.surface(
      xs.length - 1,
      2,
      (u, v, i) => side(xs[i], mix(0.155, stations[i][2], v), s),
      color,
      0,
      '',
      s < 0,
    );
    b.surface(
      8,
      1,
      (u, v, i) => {
        const [x, h, w] = rails[i];
        return blend(side(x, station(x)[1] - 0.018, s), [x, h, w * s], v);
      },
      0x263443,
      0,
      '',
      s < 0,
    );
    for (const a of [-axle, axle]) {
      b.cylinder(a, radius, (s * track) / 2, radius, 0.249, black, 0, 1, 14, PI / 2);
      b.cylinder(a, radius, s * (track / 2 + 0.125), car.rim, 0.015, 0x767d87, 0, 1, 12, PI / 2);
    }
    const y = station(x)[1] - 0.028;
    b.box(x, (h + y) / 2, 0.92 * span * s, 0.168, h - y, 0.066, color);
  }
  b.box(x, h, 0, chord, 0.056, span * 2, car.type === 'lancer' ? rubber : color);
  const group = b.build(scene);
  group.userData.disposeGeometry = true;
  return group;
}
