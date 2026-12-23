// Coordinates are local to the head. The face points along +X.
import { Color } from 'three';

const { cos, sin, PI, abs, max, min } = Math;
const tau = 2 * PI;

// Hairline height from the forehead to the nape, including a short sideburn
// just in front of each ear. The last ring turns back into the head.
const outline = [
  [0, 0.083], [0.45, 0.087], [0.69, 0.082], [0.84, 0.05],
  [1.08, 0.044], [1.19, 0.009], [1.28, -0.009], [1.38, 0.014], [1.57, 0.024],
  [1.8, 0.012], [2.04, -0.044], [2.6, -0.067], [PI, -0.071],
];
function hairline(a) {
  const i = outline.findIndex(([angle]) => angle >= a);
  if (!i) return outline[0][1];
  const [x, y] = outline[i - 1], [end, h] = outline[i];
  return y + (h - y) * (a - x) / (end - x);
}

// Sweep flattened locks along the direction of the comb. Depth and width
// taper independently, so a fringe can end in a point or roll off the brow.
function lock(b, path, color) {
  // Round the bends without changing either tip.
  const smooth = [path[0]];
  for (let i = 1; i < path.length; i++)
    for (const t of [0.25, 0.75])
      smooth.push(path[i].map((n, k) => n * t + (1 - t) * path[i - 1][k]));
  smooth.push(path.at(-1));
  b.surface(10, smooth.length - 1, (u, v, i, j) => {
    const [x, y, z, depth, width] = smooth[j];
    const prev = smooth[max(0, j - 1)], next = smooth[min(smooth.length - 1, j + 1)];
    const a = Math.atan2(next[0] - prev[0], next[1] - prev[1]);
    const r = depth * sin(u * tau);
    return [x + r * cos(a), y - r * sin(a), z + width * cos(u * tau)];
  }, color);
}

function scalp(b, style, base, skin) {
  const buzz = style === 'buzz', crew = style === 'crew', fade = style === 'fade';
  const close = buzz || crew || fade || style === 'afro';
  const side = close ? 0.114 : 0.117;
  const height = buzz ? 0.122 : crew ? 0.139 : 0.14;
  const stubble = new Color(skin);
  const rows = 18, columns = 64;
  const blend = fade ? 0.93 : crew ? 0.53 : buzz ? 0.2 : style === 'afro' ? 0.65 : 0.09;
  const contour = Array.from({ length: columns + 1 }, (_, i) => {
    const a = (i / columns - 0.5) * tau;
    const edge = hairline(abs(a)) + (close ? 0.012 * (1 - cos(a)) : 0);
    return Math.acos((edge - 0.024) / height);
  });
  const tint = new Color();
  b.surface(columns, rows + 1, (u, v, i, j) => {
    const a = (u - 0.5) * tau, front = cos(a);
    const t = min(1, j / rows) * contour[i];
    const r = sin(t) * (j > rows ? 0.76 : 1);
    const lift = crew ? 0.05 * max(0, front + 0.3) * r * max(0, cos(t)) * max(0, min(1, (rows - j) / 5)) : 0;
    const bristle = crew ? 0.002 * sin(a * 21) * sin(t * 16) : 0;
    const taper = max(0, (j - rows + 3) / 3);
    return [
      0.003 + (0.121 - (0.009 + 0.006 * max(0, front)) * taper) * r * front,
      0.024 + min(crew ? 0.145 : height, height * cos(t) + lift) + bristle,
      (side - 0.007 * taper) * r * sin(a),
    ];
  }, (u, v) => {
    const a = (u - 0.5) * tau, temple = min(1, max(0, (abs(a) - 0.65) * 2.1));
    const amount = blend * temple * min(1, max(0, (v - (fade ? 0.46 : 0.64)) / (fade ? 0.44 : 0.25)));
    const shade = 0.86 + 0.08 * cos(19 * a + v * 3) - 0.18 * v;
    return tint.copy(base).multiplyScalar(shade).lerp(stubble, amount + (buzz ? 0.085 : 0));
  });
}

function brushed(b, style, tone) {
  const quiff = style === 'quiff', part = style === 'part';
  // The comb runs from the brow down the back of the head. Raise the
  // front for the quiff or sweep it away from a recessed side part.
  b.surface(64, 24, (u, v) => {
    const f = u * 2 - 1, a = f * 1.39;
    const t = 1.25 - v * 3.26;
    const wave = sin(PI * v) ** 0.55;
    const ridge = 0.0025 * cos(a * 31 + 0.9 * sin(v * 6));
    const split = part ? Math.exp(-((f - 0.36) ** 2) * 490) : 0;
    const peak = Math.exp(-((v - 0.23) ** 2) * 25);
    const crest = quiff ? 0.061 * peak : part ? (f < 0.36 ? 0.008 : -0.012) : 0.002;
    const sweep = part ? (f < 0.36 ? -0.036 : 0.006) : quiff ? -0.018 : 0;
    const arch = cos(a), volume = wave * arch;
    const radius = (0.136 + ridge - 0.012 * split) * arch;
    // Sink the roots and tips into the base instead of leaving a visor.
    const taper = 1 - 0.34 * ((1 - v) ** 27 + v ** 10) - 0.13 * f ** 8;
    return [
      ((radius + (quiff ? 0.05 : 0.004) * peak * volume) * sin(t) - 0.004) * taper,
      0.033 + (radius * cos(t) + crest * volume) * taper,
      (0.112 * sin(a) + sweep * volume) * taper,
    ];
  }, (u) => tone(0.98 + 0.12 * cos((u - 0.5) * 86)), 0, '', true);
}

function forward(b, style, tone) {
  const fringe = style === 'fringe', fade = style === 'fade';
  for (let i = -5; i <= 5; i++) {
    const f = i / 5, z = f * (fade ? 0.064 : 0.081);
    const y = (fringe ? 0.153 : 0.146) - f * f * (fade ? 0.032 : 0.048) + 0.005 * sin(2.3 * i);
    const x = 0.112 - (fade ? 0.033 : 0.046) * f * f;
    const tip = fringe ? 0.048 + 0.008 * sin(i * 2.1) : (fade ? 0.086 : 0.077) - 0.028 * f * f + 0.007 * cos(i * 2.2);
    const sweep = (fade ? 0.008 : -0.014 + 0.012 * sin(i * 1.9)) * (1 - 0.8 * f * f);
    lock(b, [
      [x + (fringe ? 0.007 : -0.02), tip, z, 0, 0],
      [x, tip + 0.022, z - sweep * 0.26, 0.015, 0.016],
      [x * 0.84, y - 0.022, z - sweep * 0.7, 0.022, 0.019],
      [x * 0.48, y + (fade ? 0.008 : 0), z - sweep, 0.023, 0.022],
      [-0.004, y + 0.005, z - sweep * 0.64, 0.023, 0.022],
      [-0.065, y - 0.011, z * 0.84, 0.019, 0.022],
      [-0.091, 0.079, z * 0.59, 0, 0],
    ], tone(0.96 + 0.12 * sin(2.7 * i)));
  }
}

function textured(b, tight, tone) {
  // Short coils follow the scalp, with more height and density at the front.
  b.surface(72, 24, (u, v) => {
    const a = u * tau, t = v * ((tight ? 1.84 : 2) - 0.31 * cos(a));
    const ripple = sin(t * 35 + 2 * sin(a * 8)) * sin(a * 19) + 0.5 * cos(t * 27 - a * 11);
    const r = sin(t) * (1 + (tight ? 0.034 : 0.053) * ripple) * (1 - v ** 9);
    return [
      -0.005 + (tight ? 0.136 : 0.148) * r * cos(a),
      0.034 + (tight ? 0.157 : 0.161) * cos(t) + 0.016 * r * cos(a) + 0.004 * ripple * sin(t),
      (tight ? 0.131 : 0.149) * r * sin(a),
    ];
  }, (u, v) => tone(0.94 + 0.2 * sin(99 * u) * cos(33 * v)));
  if (!tight)
    for (let j = 0; j < 51; j++) {
      const a = j * 2.4, h = j / 52, r = Math.sqrt(1 - h * h);
      const s = 0.021 + 0.005 * cos(1.8 * j);
      b.ball(-0.006 + 0.122 * r * cos(a), 0.071 + 0.12 * h + 0.023 * r * cos(a),
        0.114 * r * sin(a), s, s * 1.13, s, tone(1 + 0.17 * sin(j)));
    }
}

function flowing(b, longer, tone) {
  for (let i = -6; i <= 6; i++) {
    const f = i / 6, z = f * 0.094, s = i < 0 ? -1 : 1;
    const x = 0.123 - 0.059 * f * f, y = 0.169 - 0.061 * f * f;
    const bend = (longer ? 0.027 * s : 0.018 * cos(1.3 * i) - 0.026) * (1 - 0.67 * f * f);
    const wave = longer ? 0.005 * cos(i) : 0.013 * sin(1.6 * i);
    const end = longer ? -0.124 + 0.02 * sin(i * 2.5) : -0.042 + 0.019 * cos(i * 1.9);
    lock(b, [
      [x - 0.011, 0.071 - 0.022 * abs(f) + wave, z + bend * (longer ? 0.4 : 1), 0, 0],
      [x + 0.006, 0.091 - 0.021 * abs(f) + wave, z + bend, 0.014, 0.018],
      [x * 0.9, y - 0.021 + wave, z * 0.88 + bend * 0.86, 0.029, 0.026],
      [x * 0.45, y - 0.005 - wave, z + bend * 0.2, 0.027, 0.028],
      [0.008, y + 0.007 + wave, z + bend * 0.81, 0.028, 0.029],
      [-0.057, y - 0.004, z + bend * 0.45, 0.031, 0.028],
      [-0.111 + f * f * 0.057, 0.125 - f * f * 0.04, z * 1.08, 0.034, 0.03],
      [-0.137 + f * f * 0.068, 0.052, z * 1.12, 0.027, 0.031],
      [-0.118 + f * f * 0.062, end * 0.52, z * 1.02, 0.02, 0.026],
      [(longer ? -0.122 : -0.074) + f * f * 0.056, end, z * (longer ? 1.14 : 0.9), 0, 0],
    ], tone(0.97 + 0.16 * cos(2 * i)));
  }
}

// Only the character pack has these cuts. Until it loads, the closest drawn one stands in.
const drawn = { buns: 'slick', pony: 'slick', bun: 'slick', braids: 'slick', bob: 'waves', wavy: 'long', bangs: 'long', pixie: 'crop' };
export function hairstyle(b, style, color, skin) {
  style = drawn[style] ?? style;
  const base = new Color(color);
  const tint = new Color();
  const tone = (scale) => tint.copy(base).multiplyScalar(scale);
  scalp(b, style, base, skin);
  if (style === 'buzz' || style === 'crew') return;
  if (style === 'part' || style === 'quiff' || style === 'slick') brushed(b, style, tone);
  else if (style === 'afro' || style === 'curls') textured(b, style === 'afro', tone);
  else if (style === 'waves' || style === 'long') flowing(b, style === 'long', tone);
  else forward(b, style, tone);
}
