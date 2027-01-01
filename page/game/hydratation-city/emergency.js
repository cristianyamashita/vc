// Rescue vehicles and incident props. All lengths are metres, +X points forward.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch, canvasMap, disposeActor, person } from './models.js';
import { steeringWheel } from './bus-model.js';
import { strings } from './strings.js';
import { height } from './world.js';
import { waterNoise } from './landscape.js';
import { glide, wheelTurn } from './glide.js';

const sides = [-1, 1],
  pi = Math.PI,
  { sin, cos } = Math;
const white = 0xf6f7f5,
  red = 0xd81e27,
  yellow = 0xffd849,
  ink = 0x162331,
  rubber = 0x131a20,
  steel = 0xb2bdc5,
  silver = 0xe7f0f5,
  blue = 0x1464bd,
  glass = 0x173348,
  amber = 0xff9819;
const round = mergeVertices(new RoundedBoxGeometry(1, 1, 1, 2, 0.14));
function trim(b, x, y, z, w, h, d, color, mode = 0, rz = 0) {
  b.shape(round, x, y, z, w, h, d, color, mode, '', 0, 0, rz);
}
const language = () => Math.max(0, ['en', 'pt', 'ja'].indexOf(document.documentElement.lang.slice(0, 2)));
export const serviceName = (role) =>
  [strings.ambulanceUnit, strings.fireUnit, strings.police][role][language()];

// The side transfer follows the straight middle panel. Lettering is baked
// once per language. The pulse line and Star of Life stay legible at distance.
function transfer(text, kind) {
  return canvasMap('unit-' + kind + '-' + text, 1024, kind === 'side' ? 334 : 152, (c, w, h) => {
    const side = kind === 'side';
    c.fillStyle = side ? '#f6f8f6' : kind === 'fire' ? '#ae181e' : '#cf1927';
    c.fillRect(0, 0, w, h);
    if (side) {
      c.save();
      c.translate(174, 165);
      c.fillStyle = '#005ca2';
      for (let j = 0; j < 3; j++) {
        c.fillRect(-41, -135, 82, 270);
        c.rotate(pi / 3);
      }
      c.strokeStyle = 'white';
      c.lineWidth = 12;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, -99);
      c.lineTo(0, 101);
      c.stroke();
      c.beginPath();
      c.moveTo(-24, -71);
      c.bezierCurveTo(80, -95, -68, -5, -6, 7);
      c.bezierCurveTo(60, 19, -46, 38, -4, 68);
      c.stroke();
      c.restore();
      c.strokeStyle = '#d91b2b';
      c.lineWidth = 12;
      c.beginPath();
      for (const [x, y] of [
        [328, 247],
        [484, 247],
        [504, 220],
        [534, 263],
        [571, 171],
        [604, 293],
        [638, 232],
        [669, 247],
        [991, 247],
      ])
        c.lineTo(x, y);
      c.stroke();
    }
    c.fillStyle = side ? '#112d50' : '#ffffff';
    c.font = '900 italic ' + (side ? 126 : 113) + 'px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, side ? 666 : w / 2, side ? 113 : h * 0.53, side ? 659 : 946);
  });
}
function hazard() {
  return canvasMap('rescue-chevrons', 512, 256, (c, w, h) => {
    c.fillStyle = '#e12526';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#ffdc45';
    c.lineWidth = 38;
    for (let y = -320; y < 370; y += 86) {
      c.beginPath();
      c.moveTo(0, y + 160);
      c.lineTo(256, y);
      c.lineTo(w, y + 160);
      c.stroke();
    }
  });
}
function beacon(b, flash, x, y, z, w, h, d, onSide) {
  trim(b, x, y, z, w, h, d, ink);
  const w1 = w * (onSide ? 0.89 : 1.055),
    d1 = d * (onSide ? 1.055 : 0.89);
  trim(b, x, y, z, w1, h * 0.77, d1, 0x90202c);
  const along = onSide ? 0 : 1;
  for (let i = -2; i <= 2; i++) {
    const dx = onSide ? i * w * 0.155 : 0,
      dz = along * i * d * 0.155;
    flash.box(
      x + dx,
      y,
      z + dz,
      onSide ? w * 0.123 : w * 1.12,
      h * 0.6,
      onSide ? d * 1.12 : d * 0.123,
      i === 0 ? 0xffebce : 0xff212e,
      1,
    );
  }
}
let halo;
function strobe(parent, x, y, z, size) {
  if (!halo) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const c = canvas.getContext('2d'),
      g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,214,182,1)');
    g.addColorStop(0.1, 'rgba(255,55,37,.93)');
    g.addColorStop(0.32, 'rgba(255,20,13,.36)');
    g.addColorStop(1, 'rgba(255,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    halo = new T.SpriteMaterial({ map, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.83 });
  }
  const sprite = new T.Sprite(halo);
  sprite.position.set(x, y, z);
  sprite.scale.setScalar(size);
  parent.add(sprite);
}
// Separate lamp batches let the lightbar, grille repeaters and corner
// strobes alternate without allocating lights or materials every frame.
function lights(body, lamps) {
  const banks = lamps.map((b) => b.build(body));
  body.userData.flash = (on) => {
    banks[0].visible = on;
    banks[1].visible = !on;
  };
  return banks;
}
function lightbar(b, lamps, x, y, length) {
  for (const s of sides) b.box(x, y + 0.043, s * length * 0.31, 0.194, 0.095, 0.135, ink);
  trim(b, x, y + 0.121, 0, 0.332, 0.089, length, ink);
  trim(b, x, y + 0.265, 0, 0.335, 0.047, length, silver, 3);
  trim(b, x, y + 0.202, 0, 0.296, 0.113, length * 0.99, 0x9b171f);
  for (const [i, s] of sides.entries()) {
    for (let k = 0; k < 7; k++) {
      const z = s * length * (0.096 + 0.059 * k);
      lamps[i].box(x, y + 0.202, z, 0.311, 0.091, length * 0.05, k === 4 ? 0xfff5ec : 0xff1722, 1);
    }
  }
  trim(b, x, y + 0.211, 0, 0.307, 0.104, 0.201, silver);
  return (body) => {
    const banks = lights(body, lamps);
    for (const [i, s] of sides.entries())
      for (const end of sides) strobe(banks[i], x + end * 0.177, y + 0.202, s * length * 0.386, 0.97);
    return banks;
  };
}
function wheel(body, x, s) {
  const b = new Batch();
  const disc = (z, r, d, c, m = 0) => b.cylinder(0, 0, z, r, d, c, m, 1, 32, pi / 2);
  disc(0, 0.34, 0.26, rubber);
  b.shape(new T.TorusGeometry(0.318, 0.064, 10, 32), 0, 0, 0.084, 1, 1, 1, rubber);
  disc(0.142, 0.238, 0.023, steel);
  disc(0.156, 0.201, 0.019, ink);
  disc(0.17, 0.139, 0.018, silver, 3);
  disc(0.182, 0.066, 0.034, ink);
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6;
    b.bar(
      [0.111 * cos(a), 0.111 * sin(a), 0.162],
      [0.222 * cos(a), 0.222 * sin(a), 0.162],
      0.023,
      steel,
      0,
      8,
    );
    if (i % 2 === 0) b.cylinder(0.098 * cos(a), 0.098 * sin(a), 0.187, 0.016, 0.038, ink, 0, 1, 8, pi / 2);
  }
  const g = b.build(body, x, 0.382, s * 0.865, s < 0 ? pi : 0);
  g.userData.radius = 0.382;
  return g;
}
const axles = [-1.711, 1.711];
// Lower flank with genuine wheel openings. Each arch has a return lip,
// dark liner, and a break in the rocker sill.
function fenders(b, s) {
  const outline = [[-2.65, 0.31]];
  for (const x of axles) {
    const rail = [];
    for (let i = 0; i <= 20; i++) {
      const a = pi - (i * pi) / 20;
      const u = x + 0.471 * cos(a),
        v = 0.389 + 0.486 * sin(a);
      outline.push([u, v]);
      rail.push([u, v, s * 1.013]);
    }
    b.tube(rail, 0.036, ink, 0, 8);
    b.surface(20, 1, (u, v, i) => [rail[i][0], rail[i][1], s * (1.026 - v * 0.285)], rubber, 0, '', s < 0);
  }
  outline.push([2.65, 0.33]);
  b.surface(
    outline.length - 1,
    2,
    (u, v, i) => [outline[i][0], T.MathUtils.lerp(outline[i][1], 0.942, v), s * (0.995 + 0.017 * v)],
    white,
    0,
    '',
    s < 0,
  );
  for (const [x, length] of [
    [-2.425, 0.462],
    [0, 2.391],
    [2.424, 0.467],
  ]) {
    trim(b, x, 0.412, s * 1.005, length, 0.205, 0.077, ink);
    b.box(x, 0.565, s * 1.01, length, 0.08, 0.022, red);
    b.box(x, 0.826, s * 1.01, length, 0.062, 0.022, yellow);
    for (let i = 0; i < Math.floor(length / 0.158); i += 2)
      b.box(x - length / 2 + 0.099 + i * 0.158, 0.694, s * 1.012, 0.143, 0.134, 0.024, red);
  }
  for (const x of axles) b.box(x - 0.469, 0.318, s * 0.848, 0.052, 0.35, 0.299, rubber);
}
function chassis(b, lamps, brake) {
  b.box(0, 0.574, 0, 5.29, 0.511, 1.48, rubber);
  b.box(0, 0.922, 0, 5.292, 0.164, 1.982, white);
  for (const [i, s] of sides.entries()) {
    fenders(b, s);
    // Sliding side doors, emergency markings and the equipment hatches.
    b.box(-1.116, 1.657, s * 0.969, 3.058, 1.455, 0.083, white);
    b.box(-0.35, 1.057, s * 1.016, 4.61, 0.235, 0.022, red);
    b.box(-0.35, 1.206, s * 1.016, 4.61, 0.032, 0.022, yellow);
    b.face(
      -1.083,
      1.766,
      s * 1.017,
      2.795,
      0.916,
      transfer(serviceName(0), 'side'),
      white,
      1,
      0,
      s < 0 ? pi : 0,
    );
    for (const x of [-2.551, 0.292]) {
      b.box(x, 1.661, s * 1.024, 0.016, 1.396, 0.012, 0x54636a);
      trim(b, x + (x < 0 ? 0.108 : -0.121), 1.289, s * 1.043, 0.169, 0.062, 0.047, ink);
    }
    b.box(-1.125, 2.308, s * 1.018, 2.878, 0.025, 0.024, steel);
    b.box(-1.07, 2.403, s * 1.014, 3.031, 0.082, 0.034, red);
    for (const x of [-2.29, -0.08]) beacon(b, lamps[i], x, 2.4, s * 1.034, 0.33, 0.126, 0.062, true);
    b.box(0.369, 1.628, s * 0.975, 0.125, 1.423, 0.074, white);
    b.box(1.196, 1.111, s * 0.982, 1.548, 0.337, 0.056, white);
    // A tapered quarter window, lower rubber moulding, pillar and wing mirror.
    const pts = [
      [0.434, 1.28],
      [0.434, 2.236],
      [1.274, 2.236],
      [1.983, 1.316],
      [1.983, 1.28],
    ];
    const panel = pts.map(([x, y]) => [x, y, s * (1.006 - 0.075 * (y - 1.28))]);
    b.surface(1, 1, (u, v) => panel[v ? (u ? 2 : 1) : u ? 3 : 0], glass, 0, 'tint', s < 0);
    b.tube([...panel, panel[0]], 0.044, ink);
    b.bar([1.47, 1.328, s * 0.999], [1.47, 1.96, s * 0.958], 0.019, ink);
    b.bar([1.286, 2.29, s * 0.949], [2.068, 1.302, s * 0.995], 0.064, white);
    b.bar([1.704, 1.329, s * 0.986], [1.74, 1.459, s * 1.218], 0.04, ink);
    trim(b, 1.708, 1.582, s * 1.231, 0.163, 0.386, 0.24, ink);
    trim(b, 1.622, 1.59, s * 1.235, 0.032, 0.317, 0.195, steel, 3);
    b.box(1.793, 1.56, s * 1.24, 0.012, 0.037, 0.182, amber, 1);
    for (const x of [0.378, 1.51]) b.box(x, 1.06, s * 1.033, 0.016, 0.374, 0.009, ink);
    trim(b, 0.596, 1.242, s * 1.045, 0.205, 0.055, 0.06, ink);
    b.box(0.855, 0.306, s * 1.058, 0.776, 0.074, 0.143, steel);
    // Tail pillars keep the brake lights fixed when the barn doors open.
    trim(b, -2.615, 1.389, s * 0.926, 0.201, 1.995, 0.181, white);
    trim(b, -2.721, 1.194, s * 0.927, 0.065, 0.921, 0.16, ink);
    for (const [y, h, c] of [
      [0.917, 0.23, red],
      [1.111, 0.11, silver],
      [1.292, 0.167, amber],
      [1.526, 0.264, red],
    ])
      trim(b, -2.751, y, s * 0.927, 0.051, h, 0.129, c);
    brake.box(-2.78, 1.526, s * 0.927, 0.016, 0.191, 0.101, 0xff2918, 1);
    beacon(b, lamps[1 - i], -2.711, 2.373, s * 0.757, 0.083, 0.152, 0.394, false);
    b.cylinder(-2.25, 0.275, s * 0.598, 0.052, 0.824, ink, 0, 1, 12, 0, pi / 2);
  }
  trim(b, -2.648, 0.44, 0, 0.298, 0.255, 2.047, ink);
  trim(b, -2.826, 0.362, 0, 0.245, 0.102, 1.676, steel);
  for (let i = -7; i <= 7; i++) b.box(-2.837, 0.422, 0.106 * i, 0.17, 0.019, 0.056, rubber);
  // Internal aisle, storage cabinet and oxygen cylinders visible during loading.
  b.box(-1.181, 0.647, 0, 2.992, 0.149, 1.727, 0x53656b);
  b.box(0.249, 1.522, 0, 0.074, 1.719, 1.931, 0xbcc9ce);
  for (const s of sides) {
    b.box(-1.18, 1.125, s * 0.789, 2.36, 0.763, 0.25, 0xe5ebee);
    for (let j = 0; j < 3; j++) {
      b.box(-1.999 + 0.731 * j, 1.299, s * 0.641, 0.697, 0.294, 0.057, steel);
      b.box(-1.999 + 0.731 * j, 1.34, s * 0.608, 0.18, 0.03, 0.04, ink);
    }
    b.cylinder(-2.27, 1.854, s * 0.791, 0.106, 0.655, 0x53a880);
    b.ball(-2.27, 2.18, s * 0.791, 0.104, 0.083, 0.104, white);
  }
}

function cab(b, lamps, seated) {
  // Continuous curved windscreen and cowl, with the A-pillars following the rake.
  const wind = (u, v) => [
    2.085 - v * 0.781 + 0.114 * sin(pi * u),
    1.325 + v * 0.939,
    (u - 0.5) * (1.94 - 0.111 * v),
  ];
  if (!seated) b.surface(20, 4, wind, white, 0, 'tint', true);
  for (const v of [0, 1])
    b.tube(
      Array.from({ length: 17 }, (_, i) => wind(i / 16, v)),
      0.045,
      ink,
    );
  for (const s of sides) {
    b.bar(wind(s < 0 ? 0.063 : 0.54, 0.027), wind(s < 0 ? 0.435 : 0.918, 0.074), 0.014, ink);
    trim(b, 0.789, 0.904, s * 0.494, 0.576, 0.185, 0.515, ink);
    trim(b, 0.507, 1.215, s * 0.494, 0.189, 0.753, 0.517, ink);
    trim(b, 0.457, 1.666, s * 0.494, 0.195, 0.259, 0.341, ink);
  }
  trim(b, 1.856, 1.195, 0, 0.628, 0.306, 1.925, ink);
  trim(b, 1.67, 1.329, 0.49, 0.375, 0.171, 0.636, 0x26323c);
  const screen = canvasMap('radio-unit', 256, 128, (c) => {
    c.fillStyle = '#102832';
    c.fillRect(0, 0, 256, 128);
    c.fillStyle = '#73dce0';
    for (let i = 0; i < 4; i++) c.fillRect(20, 26 + 21 * i, 70 + 27 * i, 6);
    c.fillStyle = '#eda332';
    c.fillRect(193, 25, 37, 35);
  });
  b.face(1.527, 1.247, -0.016, 0.326, 0.152, screen, white, 1, 0, -pi / 2);
  for (const z of [0.354, 0.628]) {
    b.cylinder(1.473, 1.339, z, 0.096, 0.044, steel, 0, 1, 24, 0, pi / 2);
    b.cylinder(1.445, 1.339, z, 0.085, 0.018, rubber, 0, 1, 24, 0, pi / 2);
    for (let j = -5; j <= 5; j++)
      b.ball(1.433, 1.339 + 0.072 * cos(0.45 * j), z + 0.072 * sin(0.45 * j), 0.005, 0.005, 0.005, white, 1);
    b.bar([1.43, 1.339, z], [1.43, 1.381, z - 0.034], 0.005, red, 1);
  }
  trim(b, 1.87, 1.337, 0, 0.385, 0.066, 1.9, ink);
  // Sculpted bonnet, wraparound lamp housings, grille and lower intakes.
  const hood = (u, v) => [
    2.69 - 0.613 * v + 0.094 * sin(u * pi),
    1.07 + 0.291 * v + 0.061 * sin(u * pi),
    (0.5 - u) * (1.914 + 0.062 * v),
  ];
  b.surface(22, 5, hood, white, 0, '', false);
  b.surface(
    22,
    1,
    (u, v) => {
      const [x, y, z] = hood(u, 0);
      return [x, v ? y : 1.026, z];
    },
    white,
  );
  for (const x of [2.715, 2.73]) b.box(x, 1.073, 0, 0.05, 0.055, 1.18, ink);
  trim(b, 2.557, 0.801, 0, 0.359, 0.686, 1.991, white);
  trim(b, 2.613, 0.46, 0, 0.404, 0.365, 2.013, ink);
  trim(b, 2.764, 0.782, 0, 0.122, 0.628, 1.211, ink);
  for (let j = 0; j < 6; j++)
    b.box(2.836, 0.57 + j * 0.089, 0, 0.041, 0.023, 1.021 + j * 0.023, j > 2 ? steel : 0x414e56, 3);
  b.cylinder(2.858, 0.841, 0, 0.111, 0.046, silver, 3, 1, 16, 0, pi / 2);
  b.cylinder(2.889, 0.841, 0, 0.086, 0.034, blue, 0, 1, 16, 0, pi / 2);
  for (const k of [0, 1]) b.box(2.913, 0.841, 0, 0.018, k ? 0.122 : 0.04, k ? 0.04 : 0.122, white, 1);
  trim(b, 2.821, 0.406, 0, 0.058, 0.143, 0.96, rubber);
  const plate = canvasMap('unit-license', 256, 64, (c) => {
    c.fillStyle = '#edf2e8';
    c.fillRect(0, 0, 256, 64);
    c.fillStyle = '#14233d';
    c.font = 'bold 54px monospace';
    c.textAlign = 'center';
    c.fillText('HC  07', 128, 52);
  });
  trim(b, 2.867, 0.512, 0, 0.032, 0.143, 0.512, ink);
  b.face(2.886, 0.512, 0, 0.476, 0.12, plate, white, 1, 0, pi / 2);
  b.face(-2.804, 0.526, 0, 0.476, 0.12, plate, white, 1, 0, -pi / 2);
  for (const [i, s] of sides.entries()) {
    b.surface(
      4,
      1,
      (u, v) => [2.69 - u * 0.613, 0.919 + (0.151 + 0.291 * u) * v, s * (0.991 + (0.031 * u - 0.034) * v)],
      white,
      0,
      '',
      s > 0,
    );
    b.box(2.006, 1.113, s * 0.978, 0.171, 0.382, 0.045, white);
    b.bar(hood(i ? 0.159 : 0.841, 0.113), hood(i ? 0.159 : 0.841, 0.973), 0.013, steel);
    trim(b, 2.681, 0.947, s * 0.777, 0.243, 0.261, 0.434, ink, 0, -0.17);
    b.box(2.803, 0.968, s * 0.76, 0.034, 0.134, 0.353, steel, 3);
    for (const z of [0.716, 0.861])
      b.cylinder(2.831, 0.963, s * z, 0.056, 0.019, 0xfffbe4, 1, 1, 18, 0, pi / 2);
    b.bar([2.825, 0.87, s * 0.611], [2.823, 0.878, s * 0.936], 0.017, white, 1);
    b.bar([2.822, 0.878, s * 0.936], [2.809, 1.043, s * 0.954], 0.017, white, 1);
    b.box(2.623, 0.931, s * 1.006, 0.201, 0.058, 0.026, amber, 1);
    b.cylinder(2.815, 0.469, s * 0.783, 0.067, 0.041, silver, 3, 1, 18, 0, pi / 2);
    b.cylinder(2.841, 0.469, s * 0.783, 0.043, 0.022, white, 1, 1, 18, 0, pi / 2);
    beacon(b, lamps[i], 2.851, 0.751, s * 0.365, 0.035, 0.093, 0.222, false);
  }
  // The fairing rises above the windscreen and rolls into the high roof.
  const roof = [
    [-2.686, 2.394, 0.951],
    [-2.62, 2.546, 0.971],
    [-2.486, 2.609, 0.974],
    [0.841, 2.609, 0.973],
    [1.172, 2.564, 0.97],
    [1.382, 2.417, 0.944],
    [1.41, 2.257, 0.919],
  ];
  b.surface(
    roof.length - 1,
    16,
    (u, v, i) => {
      const [x, y, w] = roof[i];
      const a = pi * (v - 0.5);
      return [x, y - 0.139 * (1 - cos(a)), w * sin(a)];
    },
    white,
    0,
    '',
    true,
  );
  for (const s of sides) {
    b.surface(
      roof.length - 1,
      1,
      (u, v, i) => [roof[i][0], v ? roof[i][1] - 0.139 : 2.245, s * (v ? roof[i][2] : 0.975)],
      white,
      0,
      '',
      s < 0,
    );
    b.bar([0.354, 2.278, s * 0.955], [1.322, 2.277, s * 0.948], 0.065, white);
  }
  trim(b, -0.641, 2.342, 0, 4.052, 0.185, 1.912, white);
  trim(b, -2.581, 2.393, 0, 0.221, 0.272, 1.812, white);
  trim(b, -1.21, 2.629, 0, 1.174, 0.162, 1.124, white);
  for (let j = 0; j < 10; j++) b.box(-1.593 + 0.083 * j, 2.713, 0, 0.037, 0.016, 0.821, ink);
  for (const x of [0.039, -2.179]) b.cylinder(x, 2.633, 0, 0.155, 0.086, steel);
  b.bar([-0.48, 2.58, 0.51], [-0.673, 3.013, 0.51], 0.012, ink);
  return lightbar(b, lamps, 0.901, 2.589, 1.661);
}

function rearDoor(body, s) {
  const b = new Batch(),
    z = -s * 0.406;
  trim(b, 0, 1.419, z, 0.114, 1.731, 0.816, white);
  trim(b, -0.059, 1.843, z, 0.051, 0.688, 0.724, ink);
  trim(b, -0.084, 1.846, z, 0.032, 0.597, 0.661, glass, 2);
  b.face(-0.063, 0.909, z, 0.799, 0.585, hazard(), white, 1, 0, -pi / 2, [s > 0 ? 0.5 : 0, 0, 0.5, 1]);
  b.box(-0.067, 1.28, z, 0.029, 0.124, 0.818, red);
  b.box(-0.07, 1.387, z, 0.025, 0.032, 0.813, yellow);
  for (const y of [0.884, 1.997]) trim(b, -0.07, y, -s * 0.054, 0.094, 0.108, 0.154, steel, 3);
  if (s > 0) trim(b, -0.097, 1.437, -0.658, 0.071, 0.075, 0.201, ink);
  for (const k of [0, 1]) b.box(-0.107, 1.842, z, 0.017, k ? 0.34 : 0.115, k ? 0.115 : 0.34, white, 1);
  trim(b, 0.052, 1.838, z, 0.045, 0.683, 0.716, ink);
  trim(b, 0.074, 1.838, z, 0.025, 0.602, 0.641, glass, 2);
  trim(b, 0.066, 1.003, z, 0.042, 0.692, 0.734, 0xcbd3d5);
  trim(b, 0.089, 1.061, z, 0.034, 0.427, 0.592, 0x99aeb2);
  b.tube(
    [
      [0.079, 1.414, z - 0.255],
      [0.146, 1.414, z - 0.255],
      [0.146, 1.414, z + 0.255],
      [0.079, 1.414, z + 0.255],
    ],
    0.024,
    red,
  );
  return b.build(body, -2.677, 0, 0.819 * s);
}

export function ambulance(scene, unit, seated = false, passenger = false) {
  const b = new Batch(),
    lamps = [new Batch(), new Batch()],
    brake = new Batch();
  chassis(b, lamps, brake);
  const installLights = cab(b, lamps, seated);
  b.face(-2.732, 2.394, 0, 1.063, 0.163, transfer(serviceName(0), 'tail'), white, 1, 0, -pi / 2);
  b.shade(0, 0.063, 0, 6.88, 2.89);
  const body = b.build(scene),
    state = body.userData;
  state.coastal = true;
  state.doors = sides.map((s) => rearDoor(body, s));
  state.wheels = sides.flatMap((s) => axles.map((x) => wheel(body, x, s)));
  state.brake = brake.build(body);
  const banks = installLights(body);
  for (const [i, s] of sides.entries()) strobe(banks[1 - i], -2.769, 2.373, s * 0.757, 0.762);
  const steering = steeringWheel(body, 1.316, 1.309, 0.487), turned = {};
  steering.scale.setScalar(0.81);
  if (seated) {
    const head = new T.Euler();
    state.cockpit = {
      update(camera, item, yaw, pitch, delta) {
        steering.rotation.x = glide(turned, -(item.steer || 0) * 3, delta, wheelTurn);
        body.localToWorld(camera.position.set(0.875, 1.778, passenger ? -0.494 : 0.494));
        head.set(pitch - 0.157, -pi / 2 - yaw, 0, 'YXZ');
        camera.quaternion.setFromEuler(head).premultiply(body.quaternion);
      },
    };
  }
  for (const s of sides) {
    if (
      (s < 0 && !unit.passenger) ||
      (s > 0 && !unit.driver && !unit.phase) ||
      (seated && s < 0 === passenger)
    )
      continue;
    const rider = person(body, 1, 0x083e54, null, false, false, s > 0 ? 'responder' : 'attendant');
    rider.position.set(0.751, 1.062, s * 0.494);
    if (s > 0) state.driver = rider;
  }
  return body;
}

function gurney(van, unit) {
  const b = new Batch(),
    frame = new Batch();
  const group = new T.Group();
  van.add(group);
  trim(b, 0, 0.762, 0, 2.091, 0.078, 0.691, ink);
  trim(b, 0, 0.843, 0, 2.046, 0.132, 0.672, 0x328793);
  trim(b, -0.755, 0.925, 0, 0.426, 0.112, 0.517, white);
  for (const s of sides) {
    b.bar([-1.068, 0.79, s * 0.347], [1.068, 0.79, s * 0.347], 0.037, yellow);
    b.bar([-0.684, 1.017, s * 0.354], [0.621, 1.017, s * 0.354], 0.026, steel, 3);
    for (const j of [-0.684, -0.18, 0.28, 0.621])
      b.bar([j, 0.8, s * 0.354], [j, 1.017, s * 0.354], 0.018, steel, 3);
    for (const end of sides) {
      frame.bar([end * 0.811, 0.235, s * 0.253], [-end * 0.747, 0.76, s * 0.253], 0.037, yellow);
      frame.bar([end * 0.811, 0.235, s * 0.253], [end * 0.811, 0.115, s * 0.253], 0.025, steel, 3);
      frame.cylinder(end * 0.811, 0.098, s * 0.253, 0.099, 0.072, ink, 0, 1, 16, pi / 2);
      frame.cylinder(end * 0.811, 0.098, s * 0.253, 0.053, 0.079, steel, 0, 1, 16, pi / 2);
    }
    frame.cylinder(0, 0.504, s * 0.257, 0.061, 0.112, ink, 0, 1, 12, pi / 2);
    frame.bar([-0.822, 0.226, s * 0.253], [0.822, 0.226, s * 0.253], 0.029, steel, 3);
    b.bar([s * 1.046, 0.789, -0.343], [s * 1.046, 0.789, 0.343], 0.031, ink);
  }
  b.build(group);
  const legs = frame.build(group);
  const patient = unit.patient
    ? person(group, unit.patient.id, null, null, false, false, 'patient')
    : person(group, 3, 0x883c32, null, false, false, 'patient');
  patient.rotation.z = pi / 2;
  patient.position.set(0.858, 1.061, 0);
  const cover = new Batch();
  cover.surface(
    10,
    18,
    (u, v) => [
      u * 1.282 - 0.392,
      1.017 + 0.221 * sin(pi * v) + 0.013 * cos(19 * u) - 0.097 * u,
      0.306 * cos(pi * v),
    ],
    0xd2e6ec,
  );
  for (const x of [-0.235, 0.452]) {
    cover.surface(
      1,
      18,
      (u, v) => [
        x + 0.072 * u,
        1.024 +
          0.221 * sin(pi * v) +
          0.013 * cos((19 * (x + 0.392 + 0.072 * u)) / 1.282) -
          (0.097 * (x + 0.392 + 0.072 * u)) / 1.282,
        0.307 * cos(pi * v),
      ],
      0x164059,
    );
  }
  const blanket = cover.build(group);
  const team = sides.map((s, i) => {
    const doc = person(group, i + 1, 0x064d60, null, false, false, 'medic');
    doc.position.set(-0.172 * s, 0, s * 0.716);
    return doc;
  });
  // Plan in van space so a final turn on the approach never sends the
  // stretcher through the cab. Leave a clear lane for both attendants.
  const dx = unit.site.x - unit.x,
    dz = unit.site.z - unit.z;
  const x = cos(unit.a) * dx + sin(unit.a) * dz,
    z = cos(unit.a) * dz - sin(unit.a) * dx;
  const side = z < 0 ? -1 : 1;
  const pts = [
    [-1.475, 0],
    [-3.928, 0],
  ];
  if (x < -4.5) pts.push([x + 0.87, z + side * 1.92]);
  else {
    pts.push([-4.853, side * 1.751], [-3.617, side * 2.986]);
    pts.push([x, side * Math.max(2.9, Math.abs(z) - 2.08)]);
  }
  const route = new T.CatmullRomCurve3(pts.map(([x, z]) => new T.Vector3(x, 0, z)));
  return (age, t, dt) => {
    const f = T.MathUtils.clamp(Math.min(age - 11, 144 - age) / 54, 0, 1);
    const pos = route.getPointAt(f);
    group.position.copy(pos);
    if (unit.floor === 'G') {
      const p = van.localToWorld(pos.clone());
      group.position.y = (height(p.x, p.z) + 0.041 - p.y) * T.MathUtils.smoothstep(f, 0, 0.37);
    }
    const tangent = route.getTangentAt(f);
    group.rotation.y = Math.atan2(tangent.z, -tangent.x);
    const unfold = T.MathUtils.smoothstep(f * route.getLength(), 1.36, 2.46);
    legs.position.y = 0.752 * (1 - unfold);
    legs.scale.y = unfold;
    legs.visible = unfold > 0.035;
    patient.visible = blanket.visible = age >= 75;
    for (const [i, doc] of team.entries()) {
      doc.visible = unfold > 0.46;
      doc.position.z = sides[i] * (0.671 + 0.54 * (1 - unfold));
      doc.rotation.y = sides[i] * 0.9;
      doc.userData.pose(f < 1 ? 2 : 0, t, false, dt, 0, true);
    }
    return group;
  };
}

export function attend(van, unit, tick, time, dt) {
  const state = van.userData;
  if (unit.floor === 'G') {
    const dx = 1.711 * cos(unit.a),
      dz = 1.711 * sin(unit.a);
    van.rotation.z += Math.atan2(height(unit.x + dx, unit.z + dz) - height(unit.x - dx, unit.z - dz), 3.422);
  }
  state.flash(tick % 12 < 6);
  state.brake.visible = unit.phase === 'stretcher' || unit.phase === 'admit';
  return stretcher(van, unit, unit.phase === 'stretcher' ? tick - unit.load : null, time, dt);
}

// The rear doors and the team with the stretcher, from 0 to 155. `unit.call`
// tells one patient from the next in the same ambulance.
export function stretcher(van, unit, age, time, dt) {
  const state = van.userData;
  const open = age === null ? 0 : T.MathUtils.smoothstep(Math.min(age, 155 - age), 0, 14);
  state.doors.forEach((door, i) => (door.rotation.y = sides[i] * open * 1.87));
  if (age === null) {
    if (state.team) state.team.visible = false;
    return;
  }
  if (state.team && state.call !== unit.call) {
    disposeActor(state.team);
    state.team.removeFromParent();
    state.load = null;
  }
  state.call = unit.call;
  state.load ??= gurney(van, unit);
  state.team = state.load(age, time, dt);
  state.team.visible = true;
  return state.team;
}

// The patient of a paramedic shift, on the back with the head at -x, and
// what was already done for them.
export function casualty(scene, { id }) {
  const root = new T.Group(), kit = new Batch(), bandage = new Batch(), splint = new Batch(), oxygen = new Batch();
  root.userData.coastal = true;
  scene.add(root);
  const patient = person(root, id, null, null, false, false, 'patient');
  patient.rotation.z = pi / 2;
  patient.position.set(0.84, 0.126, 0);
  trim(kit, 0.42, 0.175, -0.78, 0.45, 0.35, 0.292, red);
  kit.tube([[0.3, 0.337, -0.78], [0.3, 0.448, -0.78], [0.54, 0.448, -0.78], [0.54, 0.337, -0.78]], 0.025, ink);
  for (const k of [0, 1])
    for (const z of [-0.622, -0.938]) kit.box(0.42, 0.184, z, k ? 0.17 : 0.059, k ? 0.059 : 0.17, 0.021, white);
  kit.shade(0.42, 0.012, -0.78, 0.7, 0.5);
  for (const [i, x] of [-0.24, -0.17, -0.1].entries())
    bandage.cylinder(x, 0.155, 0.3, 0.058 - 0.003 * i, 0.074, white, 0, 1, 14, 0, pi / 2);
  for (const z of [0.005, 0.195]) trim(splint, 0.5, 0.15, z, 0.62, 0.085, 0.024, amber);
  for (const x of [0.28, 0.5, 0.72]) trim(splint, x, 0.176, 0.1, 0.05, 0.13, 0.226, ink);
  oxygen.cylinder(-0.7, 0.09, -0.52, 0.085, 0.46, 0x53a880, 0, 1, 18, 0, pi / 2);
  oxygen.cylinder(-0.44, 0.09, -0.52, 0.036, 0.08, silver, 3, 1, 12, 0, pi / 2);
  oxygen.ball(-0.735, 0.262, 0, 0.062, 0.05, 0.052, 0xd9f1ee);
  oxygen.tube([[-0.4, 0.09, -0.52], [-0.3, 0.05, -0.38], [-0.46, 0.05, -0.27], [-0.62, 0.2, -0.13], [-0.72, 0.285, -0.02]], 0.011, 0xbfe6df);
  const parts = { kit: kit.build(root), bandage: bandage.build(root), splint: splint.build(root), oxygen: oxygen.build(root) };
  root.userData.show = ({ known, given }, care) => {
    parts.kit.visible = !!known || !!care;
    for (const k of ['bandage', 'splint', 'oxygen']) parts[k].visible = given.includes(k) || care?.kind === k;
  };
  return root;
}

// Retain the heavy chassis, suspension and cab controls from the box truck.
export function fireBody(b, near) {
  const lamps = [new Batch(), new Batch()];
  const word = transfer(serviceName(1), 'fire');
  trim(b, -1.062, 1.787, 0, 5.79, 1.705, 2.297, red);
  trim(b, -1.062, 2.633, 0, 5.817, 0.113, 2.334, steel);
  b.box(-1.072, 1.081, 0, 5.821, 0.105, 2.348, yellow);
  trim(b, 1.214, 1.934, 0, 1.438, 1.746, 2.289, red);
  trim(b, 2.167, 2.742, 0, 3.271, 0.208, 2.33, red);
  trim(b, 4.065, 0.644, 0, 0.195, 0.226, 2.386, silver, 3);
  b.face(4.102, 1.429, 0, 1.416, 0.207, word, white, 1, 0, pi / 2);
  for (const s of sides) {
    trim(b, 4.087, 0.888, s * 0.917, 0.133, 0.265, 0.384, ink);
    for (const z of [0.835, 1.006]) b.cylinder(4.158, 0.898, s * z, 0.064, 0.033, white, 1, 1, 16, 0, pi / 2);
    b.bar([2.161, 2.499, s * 1.166], [2.161, 1.311, s * 1.166], 0.028, silver, 3);
    b.box(2.747, 1.144, s * 1.168, 0.154, 0.06, 0.036, amber, 1);
  }
  const installLights = lightbar(b, lamps, 3.522, 2.841, 1.91);
  for (const [i, s] of sides.entries()) {
    b.box(2.215, 1.145, s * 1.16, 3.524, 0.115, 0.03, white);
    b.box(2.215, 1.029, s * 1.16, 3.524, 0.044, 0.032, yellow);
    trim(b, 1.219, 2.058, s * 1.141, 1.152, 0.904, 0.056, ink);
    trim(b, 1.219, 2.058, s * 1.174, 1.054, 0.809, 0.032, glass, 2);
    b.face(2.94, 1.325, s * 1.157, 1.64, 0.237, word, white, 1, 0, s > 0 ? 0 : pi);
    b.box(0.606, 1.307, s * 1.162, 0.137, 0.054, 0.055, ink);
    b.bar([1.921, 1.361, s * 1.161], [1.921, 2.506, s * 1.161], 0.027, silver, 3);
    for (const x of [-3.155, -1.719, -0.274]) {
      b.box(x, 1.875, s * 1.148, 1.376, 1.371, 0.052, ink);
      b.box(x, 1.875, s * 1.175, 1.29, 1.295, 0.041, steel);
      if (near) {
        for (let k = 0; k < 14; k++) b.box(x, 1.266 + 0.091 * k, s * 1.198, 1.284, 0.015, 0.026, 0x626f76);
        b.box(x, 1.393, s * 1.238, 0.416, 0.071, 0.084, ink);
      }
      b.box(x, 1.825, s * 1.217, 1.293, 0.098, 0.024, red);
    }
    for (const x of [-3.719, 0.167]) {
      b.cylinder(x, 2.812, s * 0.976, 0.116, 0.234, ink);
      lamps[i].cylinder(x, 2.84, s * 0.976, 0.123, 0.179, 0xff2621, 1);
    }
    beacon(b, lamps[1 - i], 4.101, 1.219, s * 0.421, 0.046, 0.108, 0.291, false);
    beacon(b, lamps[i], -3.989, 2.496, s * 0.917, 0.073, 0.136, 0.349, false);
    b.box(-1.664, 2.762, s * 0.835, 4.21, 0.128, 0.067, steel);
    if (!near) continue;
    for (const x of [-3.511, -2.046, 0.181]) {
      b.cylinder(x, 2.772, s * 0.835, 0.032, 0.219, ink);
      b.box(x, 2.718, 0, 0.176, 0.148, 1.495, ink);
    }
    for (const y of [2.856, 3.004]) b.bar([-4.154, y, s * 0.405], [2.712, y, s * 0.405], 0.047, silver, 3);
    b.cylinder(-1.912, 2.865, s * 1.011, 0.117, 3.155, rubber, 0, 1, 12, 0, pi / 2);
    for (const x of [-3.453, -1.777, -0.411])
      b.cylinder(x, 2.865, s * 1.011, 0.132, 0.136, steel, 0, 1, 14, 0, pi / 2);
    b.box(4.123, 0.662, s * 0.86, 0.063, 0.099, 0.391, white, 1);
    b.box(4.086, 1.174, s * 0.863, 0.071, 0.144, 0.426, red);
  }
  for (let j = 0; j < 19; j++) {
    const x = -4.041 + j * 0.36;
    b.bar([x, 2.934, -0.405], [x, 2.934, 0.405], 0.032, steel);
  }
  // Rear pump console with pressure dials, hose couplings and reel.
  b.box(-3.996, 1.689, 0, 0.146, 1.086, 1.801, ink);
  b.face(-4.075, 1.995, 0, 1.251, 0.186, word, white, 1, 0, -pi / 2);
  b.face(-4.076, 0.982, 0, 2.195, 0.33, hazard(), white, 1, 0, -pi / 2, [0, 0, 1, 0.48]);
  for (const z of [-0.636, -0.219, 0.219, 0.636]) {
    for (const [x, r, c] of [
      [-4.093, 0.147, steel],
      [-4.15, 0.103, red],
      [-4.18, 0.074, ink],
    ])
      b.cylinder(x, 1.397, z, r, 0.077, c, 0, 1, 16, 0, pi / 2);
    b.cylinder(-4.085, 1.729, z, 0.082, 0.041, white, 0, 1, 16, 0, pi / 2);
    b.bar([-4.119, 1.729, z], [-4.119, 1.776, z - 0.039], 0.009, ink);
  }
  for (const s of sides) b.cylinder(-4.038, 2.428, s * 0.539, 0.291, 0.072, red, 0, 1, 20, pi / 2);
  for (let j = -5; j <= 5; j++) b.cylinder(-4.036, 2.428, j * 0.094, 0.228, 0.089, yellow, 0, 1, 19, pi / 2);
  for (const z of [0.874, 1.127]) b.bar([-4.137, 0.683, z], [-4.137, 2.763, z], 0.024, silver, 3);
  for (let j = 0; j < 8; j++)
    b.bar([-4.137, 0.785 + j * 0.273, 0.874], [-4.137, 0.785 + j * 0.273, 1.128], 0.022, steel);
  return installLights;
}

// Offset plumes share one shader and noise texture. Keep each plume upright
// and facing the camera so there are no sharp intersections across the road.
function blaze(root, b) {
  const fire = new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    uniforms: { clock: { value: 0 }, grain: { value: waterNoise() } },
    vertexShader: `
      varying vec2 st;
      varying float seed;
      void main(){
        st=uv;
        vec3 center=modelMatrix[3].xyz;
        seed=dot(center.xz,vec2(1.27,3.91));
        vec3 right=vec3(viewMatrix[0].x,0.,viewMatrix[2].x);
        vec3 offset=right*position.x*length(modelMatrix[0].xyz)+modelMatrix[1].xyz*position.y;
        gl_Position=projectionMatrix*viewMatrix*vec4(center+offset,1.);
      }`,
    fragmentShader: `
      varying vec2 st;
      varying float seed;
      uniform sampler2D grain;
      uniform float clock;
      void main(){
        float h=st.y;
        vec2 flow=st*vec2(5.,9.)-vec2(.24,4.5)*clock+seed;
        vec2 n=texture2D(grain,flow/256.).rg-.5;
        vec2 r=texture2D(grain,(flow*3.4+n*1.62)/256.).rg-.5;
        float x=abs(st.x-.48-.16*h*h+n.x*.19+r.y*.061);
        float energy=1.-h*1.97-x*2.63+n.y*.58+r.x*.36;
        float flame=smoothstep(.02,.36,energy);
        float smoke=(1.-smoothstep(.04,.276,x))*smoothstep(.1,.37,h)*(1.-smoothstep(.43,1.,h));
        vec3 hot=mix(vec3(1.,.036,.001),vec3(1.72,.56,.009),smoothstep(.09,.56,energy));
        hot=mix(hot,vec3(2.12,1.65,.52),smoothstep(.49,1.,energy));
        float edge=smoothstep(0.,.087,min(st.x,1.-st.x));
        float alpha=edge*smoothstep(0.,.047,h)*(.88*flame+.27*smoke*(.71+n.y+r.y));
        gl_FragColor=vec4(mix(vec3(.064+.075*n.x),hot,flame),clamp(alpha,0.,1.));
        #include <colorspace_fragment>
      }`,
  });
  fire.forceSinglePass = true;
  const plane = new T.PlaneGeometry();
  for (const [x, z, w, h] of [
    [0, 0, 3.54, 7.6],
    [-0.65, -0.17, 1.84, 4.71],
    [0.46, 0.28, 2.22, 4.6],
    [0.27, -0.54, 1.72, 5.6],
    [-0.27, 0.54, 1.45, 3.06],
  ]) {
    const face = new T.Mesh(plane, fire);
    face.scale.set(w, h, 1);
    face.position.set(x, h / 2, z);
    root.add(face);
  }
  for (let i = 0; i < 8; i++)
    b.box(
      0.612 * cos(i),
      0.176 + 0.051 * i,
      0.614 * sin(i),
      1.17,
      0.196,
      0.235,
      i % 2 ? 0x382721 : ink,
      0,
      '',
      null,
      0,
      i,
      0.29 * sin(i),
    );
  const lamp = new T.PointLight(0xff5c13, 13, 7);
  lamp.position.y = 1.34;
  root.add(lamp);
  root.userData.localMaterials = [fire];
  root.userData.update = (t) => {
    fire.uniforms.clock.value = t;
    lamp.intensity = 17 + 4 * sin(13 * t) + 3 * sin(23 * t);
  };
}
export function incident(scene, role) {
  const root = new T.Group(),
    b = new Batch();
  root.userData.coastal = true;
  scene.add(root);
  for (const [x, z] of [
    [-1.63, 0.91],
    [1.47, 1.18],
    [1.59, -0.94],
  ]) {
    trim(b, x, 0.052, z, 0.398, 0.071, 0.398, rubber);
    b.cylinder(x, 0.316, z, 0.167, 0.505, 0xff5318, 0, 0.16);
    for (const y of [0.294, 0.424]) b.cylinder(x, y, z, 0.192 - 0.267 * y, 0.067, white, 1, 0.84);
  }
  if (role === 1) blaze(root, b);
  else {
    const npc = person(root, 2, 0x342b4d, null, false, false, 'suspect');
    root.userData.update = (t, dt) => npc.userData.pose(0, t, false, dt, 0, true, 0, null, 0, true);
    trim(b, -0.595, 0.217, 0.609, 0.571, 0.353, 0.357, 0x855334);
    for (const x of [-0.74, -0.45]) b.box(x, 0.222, 0.609, 0.055, 0.368, 0.375, ink);
  }
  b.shade(0, 0.034, 0, 3.16, 2.4);
  b.build(root);
  return root;
}
