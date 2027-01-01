// Right-hand-drive cabin of the Vezel: a level dashboard with a long band of
// air outlets, the tablet over the hazard switch, three climate dials, a high
// console with the boot of the lever, and grey cloth seats with leather sides.
// Metres from the ground, +X forward and +Z right, like the body.
import * as T from 'three';
import { Batch, canvasMap } from './models.js';
import { display, readout } from './transport-detail.js';
import { gearText, instruments } from './drivetrain.js';
import { line, mix, pad, sat, sheet, slab, sweep, tubeSection } from './skins.js';

const { PI, abs, cos, hypot, max, min, sign, sin, sqrt } = Math;
const sides = [-1, 1], lit = 1, metal = 3,
  // Lacquer or metal would mirror the open sky indoors, so gloss black is plain.
  gloss = 0, belt = 1.039;
const black = 0x0a0c0f, piano = 0x0c0d10, leather = 0x30343a, soft = 0x3a3f46, lower = 0x22252a, carpet = 0x17191c,
  silver = 0xb9c0c7, satin = 0x777e86, thread = 0x8f959a;
const round = (v, k) => sign(v) * abs(v) ** k;
const ease = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// Value at t of a list of [t, value] pairs.
const along = (list, t) => {
  const i = max(1, list.findIndex(([k]) => k >= t)), [a, p] = list[i - 1], [b, q] = list[i];
  return mix(p, q, ease(a, b, t));
};

// ---- Painted surfaces ----
const noise = (i, k) => { const n = sin(i * k) * 43758.5453; return n - Math.floor(n); };
// Mottled grey cloth with the long diagonal seams of the seats.
const cloth = () => canvasMap('unit-vezel-cloth', 512, 512, (g) => {
  g.fillStyle = '#3b3e42';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40000; i++) {
    g.fillStyle = i % 2 ? `rgba(176,182,188,${0.05 + 0.2 * noise(i, 3.17)})` : `rgba(8,9,12,${0.1 + 0.35 * noise(i, 5.31)})`;
    g.fillRect(noise(i, 12.9898) * 512, noise(i, 78.233) * 512, 1.7, 1.2);
  }
  const seams = [[[0, 150], [512, 176]], [[0, 352], [512, 330]], [[120, 0], [236, 512]], [[418, 0], [300, 512]], [[236, 166], [512, 20]], [[0, 486], [300, 340]]];
  for (const [shift, ink, width] of [[3, '#7c828877', 2], [0, '#16181cdd', 4]]) {
    g.strokeStyle = ink;
    g.lineWidth = width;
    for (const [[a, b], [c, d]] of seams) { g.beginPath(); g.moveTo(a, b + shift); g.lineTo(c, d + shift); g.stroke(); }
  }
});
// One stitch. The gap is transparent, as in the badges.
const stitch = () => canvasMap('unit-rs-stitch', 64, 16, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(6, 2, 46, 12, 6); g.fill(); });
// Gloss black with the soft light of the windscreen drawn on it.
const lacquer = () => canvasMap('unit-vezel-lacquer', 128, 256, (g) => {
  const shine = g.createLinearGradient(0, 20, 128, 200);
  for (const [t, c] of [[0, '#3a3e44'], [0.2, '#24272b'], [0.42, '#0c0d0f'], [0.8, '#08090a'], [1, '#191b1e']]) shine.addColorStop(t, c);
  g.fillStyle = shine;
  g.fillRect(0, 0, 128, 256);
});
const mesh = () => canvasMap('unit-vezel-mesh', 64, 64, (g) => {
  g.fillStyle = '#4a4e54';
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#08090b';
  for (let i = 0; i < 32; i++) { g.beginPath(); g.arc((i % 4) * 16 + (Math.floor(i / 4) % 2 ? 12 : 4), Math.floor(i / 4) * 8 + 4, 2.6, 0, 2 * PI); g.fill(); }
});
const plate = (key, w, h, draw, back = '#0b0d10') => canvasMap('vezel-' + key, w, h, (g) => {
  g.fillStyle = back;
  g.fillRect(0, 0, w, h);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineCap = g.lineJoin = 'round';
  draw(g);
});
const text = (g, value, x, y, size, ink = '#dfe5ea', weight = '600') => {
  g.fillStyle = ink;
  g.font = `${weight} ${size}px Arial, sans-serif`;
  g.fillText(value, x, y);
};
const stroke = (g, path, x, y, size, ink = '#e9eef2', width = 2) => {
  g.save();
  g.translate(x - size / 2, y - size / 2);
  g.scale(size / 24, size / 24);
  g.strokeStyle = ink;
  g.lineWidth = width;
  g.stroke(new Path2D(path));
  g.restore();
};
const icons = {
  apps: 'M5 5h3v3H5zM11 5h3v3h-3zM17 5h3v3h-3zM5 11h3v3H5zM11 11h3v3h-3zM17 11h3v3h-3zM5 17h3v3H5zM11 17h3v3h-3zM17 17h3v3h-3z',
  route: 'M12 3L19 20L12 16L5 20Z',
  phone: 'M6 3l4 5-2 3q2 4 5 5l3-2 5 4q-2 4-6 3Q5 17 3 7q0-3 3-4',
  radio: 'M12 12v9M12 10.5a1.5 1.5 0 1 0 .1 0M7.5 15a6.5 6.5 0 1 1 9 0M5 18.5a11 11 0 1 1 14 0',
  music: 'M9 18V5l11-2v12M9 18a3 3 0 1 1-6 0a3 3 0 1 1 6 0M20 15a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
  link: 'M6 8l12 9-6 5V2l6 5-12 9',
  car: 'M3 17v-5l3-6h12l3 6v5zM3 12h18M7 17v3M17 17v3',
  fuel: 'M5 21V4h9v17M3 21h13M8 8h3M14 11h3v7a2 2 0 1 0 4 0V9l-4-4',
  home: 'M3 12l9-8 9 8M6 10v10h12V10',
  back: 'M9 5L4 10l5 5M4 10h11a5 5 0 1 1 0 9h-4',
  fan: 'M12 12q-7-2-5-8q7 0 5 8q7-3 8 3q-5 5-8-3q0 7-6 7q-3-6 6-7',
  seat: 'M7 3l3 11h8M8 18h10',
  window: 'M4 18V9l6-5h10v14zM4 11h16',
};

// ---- Upholstery ----
// A sheet with its texture repeated, turned to face the given direction.
function draped(b, nu, nv, at, facing, key, color = 0xffffff, repeat = [1, 1]) {
  const position = [], uv = [], index = [], edge = (p, q) => p.map((n, k) => n - q[k]);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { position.push(...at(i / nu, j / nv)); uv.push(i / nu, j / nv); }
  const m = at(0.5, 0.5), p = edge(at(0.5 + 1 / nu, 0.5), m), q = edge(at(0.5, 0.5 + 1 / nv), m);
  const back = (p[1] * q[2] - p[2] * q[1]) * facing[0] + (p[2] * q[0] - p[0] * q[2]) * facing[1] + (p[0] * q[1] - p[1] * q[0]) * facing[2] < 0;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, c = a + nu + 2;
    index.push(...(back ? [a, c, a + 1, a, c - 1, c] : [a, a + 1, c, a, c, c - 1]));
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  b.shape(g, 0, 0, 0, 1, 1, 1, color, 0, key, 0, 0, 0, [0, 0, ...repeat]);
}
// Light thread along `at(t)`, which gives a point; `over` is its width as a vector.
function seam(b, at, over, facing, n = 12) {
  const length = line(n, at).reduce((sum, p, i, all) => sum + (i ? hypot(...p.map((v, k) => v - all[i - 1][k])) : 0), 0);
  draped(b, n, 1, (u, v) => at(u).map((p, k) => p + over[k] * (v - 0.5)), facing, stitch(), thread, [Math.round(length / 0.0065), 1]);
}
// A stuffed part: a closed skin round an axis, flat in the middle of its front and
// raised at the sides. The axis runs in the side view from `from` at angle `turn`;
// the front lies to its `hand` side.
function stuffed(b, z, { from, turn, length, hand, width, core, side = [[0, 0], [1, 0]], rear, color = leather, insert, closed = 0.05 }) {
  const a = [cos(turn), sin(turn)], n = [-a[1] * hand, a[0] * hand];
  const end = (t) => { const k = sat(min(t, 1 - t) * length / closed); return sqrt(1 - (1 - k) ** 2); };
  const half = (t) => along(width, t) * (0.84 + 0.16 * end(t));
  const place = (t, w, d) => [from[0] + a[0] * length * t + n[0] * d, from[1] + a[1] * length * t + n[1] * d, z + w];
  const front = (t, q) => (along(core, t) + along(side, t) * ease(0.5, 0.82, abs(q))) * end(t) * (1 - min(1, abs(q)) ** 3.6) ** 0.25;
  const face = (t, q, d = 0) => place(t, q * half(t), front(t, q) + d);
  const skin = (u, v) => {
    const t = 0.5 - 0.5 * cos(PI * v), c = cos(2 * PI * u), s = sin(2 * PI * u), q = round(c, 0.55);
    return s >= 0 ? face(t, q) : place(t, q * half(t), -along(rear, t) * end(t) * abs(s) ** 0.5);
  };
  const reverse = hand > 0;
  b.surface(44, 20, skin, color, 0, '', reverse);
  const out = [...n, 0];
  if (insert) {
    const [lo, hi, q] = insert;
    draped(b, 12, 14, (u, v) => face(mix(lo, hi, v), (2 * u - 1) * q, 0.0022), out, cloth());
    for (const s of sides) seam(b, (t) => face(mix(lo, hi, t), s * (q + 0.035), 0.0028), [0, 0, 0.0023], out, 14);
    for (const t of [lo - 0.012, hi + 0.012]) seam(b, (u) => face(t, (2 * u - 1) * q, 0.0028), [a[0] * 0.0023, a[1] * 0.0023, 0], out, 10);
  }
  return face;
}

// The front seats stand this much lower than they are drawn.
const lowered = 0.045;
function chair(b, z, head) {
  const inner = -sign(z);
  // Runners, frame and the plastic shield beside the door.
  for (const s of sides) b.box(0.0, 0.392, z + s * 0.17, 0.66, 0.035, 0.035, 0x33373c);
  b.box(0.0, 0.5, z, 0.42, 0.18, 0.38, black);
  pad(b, -0.03, 0.535, z - inner * 0.222, 0.47, 0.12, 0.05, lower);
  pad(b, 0.04, 0.55, z - inner * 0.248, 0.15, 0.03, 0.018, black);
  stuffed(b, z, {
    from: [-0.25, 0.568], turn: 0.06, length: 0.55, hand: 1, closed: 0.07, insert: [0.17, 0.87, 0.6],
    width: [[0, 0.215], [0.35, 0.248], [0.8, 0.246], [1, 0.225]], core: [[0, 0.05], [0.3, 0.05], [0.85, 0.056], [1, 0.03]],
    side: [[0, 0.01], [0.3, 0.036], [0.75, 0.03], [1, 0.004]], rear: [[0, 0.07], [1, 0.05]],
  });
  const lean = PI / 2 + 0.215;
  stuffed(b, z, {
    from: [-0.185, 0.605], turn: lean, length: 0.595, hand: -1, closed: 0.05, insert: [0.1, 0.9, 0.58],
    width: [[0, 0.215], [0.3, 0.242], [0.62, 0.236], [0.86, 0.2], [1, 0.172]], core: [[0, 0.05], [0.35, 0.066], [0.7, 0.052], [1, 0.045]],
    side: [[0, 0.02], [0.3, 0.05], [0.62, 0.044], [0.9, 0.006], [1, 0]], rear: [[0, 0.07], [0.5, 0.075], [1, 0.045]],
  });
  if (head) headrest(b, z, [-0.322, 1.215], lean - 0.1, 0.18, 0.128);
  // Buckle with its red button.
  pad(b, -0.19, 0.685, z + inner * 0.262, 0.035, 0.11, 0.028, black, 0.2);
  b.box(-0.2, 0.739, z + inner * 0.262, 0.024, 0.006, 0.018, 0xe5352c);
}
function headrest(b, z, [x, y], turn, length, width) {
  for (const s of sides) b.bar([x + 0.014, y - 0.07, z + s * 0.046], [x - 0.004, y + 0.03, z + s * 0.046], 0.0065, silver, metal, 10);
  stuffed(b, z, {
    from: [x, y], turn, length, hand: -1, closed: 0.06,
    width: [[0, width * 0.9], [0.35, width], [0.75, width * 0.95], [1, width * 0.8]], core: [[0, 0.034], [0.5, 0.05], [1, 0.036]], rear: [[0, 0.03], [0.5, 0.046], [1, 0.03]],
  });
}
function bench(b) {
  b.box(-1.03, 0.47, 0, 0.44, 0.18, 1.34, black);
  const lean = PI / 2 + 0.26;
  for (const s of sides) {
    stuffed(b, s * 0.352, {
      from: [-1.26, 0.585], turn: 0.08, length: 0.5, hand: 1, closed: 0.06, insert: [0.2, 0.86, 0.66],
      width: [[0, 0.345], [1, 0.34]], core: [[0, 0.055], [0.85, 0.06], [1, 0.035]], side: [[0, 0], [0.5, 0.012], [1, 0.004]], rear: [[0, 0.08], [1, 0.06]],
    });
    stuffed(b, s * 0.43, {
      from: [-1.215, 0.62], turn: lean, length: 0.5, hand: -1, insert: [0.1, 0.9, 0.62],
      width: [[0, 0.268], [0.6, 0.266], [1, 0.235]], core: [[0, 0.045], [0.4, 0.055], [1, 0.035]], side: [[0, 0.01], [0.4, 0.024], [1, 0.004]], rear: [[0, 0.07], [1, 0.05]],
    });
    headrest(b, s * 0.43, [-1.358, 1.12], lean - 0.08, 0.14, 0.135);
    pad(b, -1.12, 0.69, s * 0.115, 0.03, 0.07, 0.026, black, 0.3);
    b.box(-1.13, 0.727, s * 0.115, 0.02, 0.006, 0.017, 0xe5352c);
    // Belt from the rear pillar to the cushion.
    strap(b, [[-1.47, 1.2, s * 0.69], [-1.33, 1.03, s * 0.655], [-1.16, 0.7, s * 0.665]]);
  }
  // Folding armrest in the middle.
  stuffed(b, 0, {
    from: [-1.215, 0.64], turn: lean, length: 0.48, hand: -1, closed: 0.03,
    width: [[0, 0.155], [1, 0.15]], core: [[0, 0.05], [1, 0.045]], rear: [[0, 0.07], [1, 0.05]],
  });
  headrest(b, 0, [-1.368, 1.105], lean - 0.08, 0.1, 0.115);
  b.box(-1.4, 0.8, 0, 0.05, 0.6, 1.44, black, 0, '', null, 0, 0, 0.26);
}
const strap = (b, path) => b.surface(1, path.length - 1, (u, v, i, j) => [path[j][0] + (i - 0.5) * 0.046, path[j][1], path[j][2]], 0x1b1d20, 0, '', path[0][2] > 0);

// ---- Dashboard ----
const wide = 0.752;
// The face of the dashboard curves away a little towards the doors.
const bow = (z) => 0.03 * (z / wide) ** 2;
const fascia = (b, points, color, from = -wide, to = wide, mode = 0) =>
  sheet(b, 24, points.length - 1, (u, v, i, j) => { const z = mix(from, to, u); return [points[j][0] - bow(z), points[j][1], z]; }, [-1, 0.5, 0], color, mode);
// A level strip along the face.
const strip = (b, x, y, from, to, w, h, color, mode = 0) =>
  sweep(b, line(16, (t) => { const z = mix(from, to, t); return [x - bow(z), y, z]; }), slab(w, h, min(w, h) * 0.45), color, mode);

function dashboard(b, driver) {
  // Grained top, with the lid of the loudspeaker in the middle.
  fascia(b, [[1.06, 1.012], [0.93, 1.02], [0.8, 1.027], [0.69, 1.029], [0.64, 1.026], [0.618, 1.018], [0.612, 1.006]], soft);
  // Dark band with the outlets, then the padded panel that swells towards the seats.
  fascia(b, [[0.612, 1.008], [0.64, 1.004], [0.64, 0.938], [0.6, 0.934]], black);
  const swell = [[0.612, 0.94], [0.592, 0.938], [0.577, 0.929], [0.568, 0.912], [0.566, 0.893], [0.571, 0.874], [0.584, 0.861]];
  fascia(b, swell, soft);
  draped(b, 30, 1, (u, v) => { const z = mix(-wide + 0.01, wide - 0.01, u); return [0.586 - bow(z) - 0.003 * (1 - v), 0.9375 - 0.003 * (1 - v), z]; }, [-0.7, 0.7, 0], stitch(), thread, [232, 1]);
  strip(b, 0.586, 0.856, -wide, wide, 0.022, 0.011, piano, gloss);
  strip(b, 0.577, 0.8495, -wide, wide, 0.008, 0.0035, silver, metal);
  const knee = [[0.59, 0.848], [0.606, 0.836], [0.604, 0.79], [0.606, 0.735], [0.622, 0.69], [0.66, 0.655], [0.8, 0.64]];
  for (const [from, to] of [[-wide, -0.145], [0.122, wide]]) fascia(b, knee, lower, from, to);

  // Outlets: slats across the passenger's side, open at both ends of each group.
  for (const [from, to, open] of [[-0.632, -0.155, true], [0.13, 0.172, false], [0.6, 0.64, false]]) {
    for (let i = 0; i < 4; i++) strip(b, 0.621, 0.9505 + i * 0.0145, from, to, 0.026, 0.0042, open ? 0x3a3e44 : 0x2a2d32);
    strip(b, 0.617, 0.9435, from, to, 0.008, 0.0022, silver, metal);
    if (!open) continue;
    // The closed part in the middle and the tabs that turn the outlets.
    strip(b, 0.6265, 0.972, from + 0.115, to - 0.095, 0.014, 0.05, 0x24272b);
    for (const z of [from + 0.055, to - 0.045]) b.box(0.605 - bow(z), 0.972, z, 0.018, 0.0085, 0.026, satin, metal);
    for (const z of [from + 0.112, to - 0.092]) b.box(0.613 - bow(z), 0.972, z, 0.02, 0.056, 0.005, black);
  }
  // Round air flow dials beside the doors.
  for (const s of sides) {
    const z = s * 0.694, x = 0.606 - bow(z);
    pad(b, x + 0.012, 0.972, z, 0.03, 0.078, 0.094, 0x1a1c20);
    dialKnob(b, x - 0.008, 0.972, z, 0.0205);
    for (const k of sides) for (let i = 0; i < 3; i++) b.box(x - 0.0035, 0.972 + k * (0.0265 + i * 0.0035), z, 0.002, 0.0014, 0.016 - i * 0.004, silver, lit);
  }
  // Hazard switch.
  pad(b, 0.569, 0.9, -0.012, 0.016, 0.033, 0.086, 0x15171a);
  pad(b, 0.564, 0.9, -0.012, 0.016, 0.023, 0.07, 0x2c3035);
  b.tube([[0.5552, 0.8925, -0.0205], [0.5552, 0.9075, -0.012], [0.5552, 0.8925, -0.0035], [0.5552, 0.8925, -0.0205]], 0.0011, 0xff3a30, lit, 5);

  // Glovebox with its recessed handle.
  const gap = [[-0.7, 0.8], [-0.2, 0.8], [-0.2, 0.672], [-0.7, 0.672], [-0.7, 0.8]];
  const at = ([z, y]) => [along([[0.655, 0.655], [0.69, 0.62], [0.735, 0.604], [0.85, 0.602]], y) - bow(z), y, z];
  b.tube(gap.flatMap((p, i) => (i ? line(6, (t) => at([mix(gap[i - 1][0], p[0], t), mix(gap[i - 1][1], p[1], t)])) : [])), 0.0018, 0x08090a, 0, 5);
  pad(b, 0.598, 0.754, -0.43, 0.02, 0.036, 0.118, 0x101214);
  pad(b, 0.588, 0.763, -0.43, 0.012, 0.014, 0.104, 0x3a3e44);

  // Right of the column: blank switches, and the key slot panel under it.
  pad(b, 0.584, 0.79, 0.655, 0.03, 0.05, 0.14, 0x191b1f);
  for (let i = 0; i < 4; i++) pad(b, 0.57, 0.79, 0.61 + i * 0.03, 0.01, 0.036, 0.026, 0x2b2e33);
  pad(b, 0.6, 0.7, driver, 0.05, 0.06, 0.3, 0x1c1f23);
}
// A dial seen from the seats, with a knurled bright edge.
function dialKnob(b, x, y, z, r) {
  b.cylinder(x + 0.004, y, z, r, 0.018, 0x24272c, 0, 1, 40, 0, PI / 2);
  for (let i = 0; i < 28; i++) { const a = (i * PI) / 14; b.box(x + 0.001, y + r * sin(a), z + r * cos(a), 0.012, 0.0012, 0.0012, 0x4b5057); }
  b.shape(new T.TorusGeometry(r - 0.0008, 0.0013, 8, 44), x - 0.0052, y, z, 1, 1, 1, silver, metal, '', 0, PI / 2);
  b.cylinder(x - 0.0052, y, z, r - 0.003, 0.002, 0x14161a, 0, 1, 32, 0, PI / 2);
}

function binnacle(b, driver) {
  // A low hood over the instruments, wider than the wheel.
  const arc = (t, w, h, x, y) => { const a = PI * t; return [x, y + h * max(0, sin(a)) ** 0.42, driver + w * round(cos(a), 0.5)]; };
  const outer = [[0.505, 0.212, 0.118], [0.5, 0.219, 0.126], [0.515, 0.225, 0.131], [0.58, 0.23, 0.128], [0.7, 0.236, 0.098], [0.82, 0.24, 0.05]];
  sheet(b, 36, 5, (u, v, i, j) => { const [x, w, h] = outer[j]; return arc(u, w, h, x, 0.944); }, [0, 1, 0], soft);
  sheet(b, 36, 2, (u, v) => arc(u, mix(0.212, 0.205, v), mix(0.118, 0.108, v), mix(0.505, 0.6, v), 0.944), [0, -1, 0], black);
  draped(b, 40, 1, (u, v) => arc(0.13 + 0.74 * u, 0.2235, 0.1315, 0.521 + v * 0.0022, 0.944), [0, 1, 0], stitch(), thread, [74, 1]);
  // Column shroud and stalks.
  b.surface(20, 3, (u, v) => { const a = 2 * PI * u; return [mix(0.415, 0.66, v), mix(0.94, 0.85, v) + 0.045 * round(sin(a), 0.7), driver + 0.06 * round(cos(a), 0.7)]; }, 0x1b1d21, 0, '', true);
  for (const s of sides) {
    b.bar([0.45, 0.945, driver + s * 0.05], [0.452, 0.962, driver + s * 0.17], 0.0075, 0x15171a, 0, 12);
    pad(b, 0.452, 0.965, driver + s * 0.196, 0.022, 0.02, 0.06, 0x1d2024);
    b.box(0.4408, 0.965, driver + s * 0.196, 0.001, 0.002, 0.03, silver, lit);
  }
  // Start button, glowing red, left of the column.
  b.cylinder(0.571, 0.9, 0.135 + 0.02, 0.0165, 0.02, silver, metal, 1, 32, 0, PI / 2);
  b.cylinder(0.564, 0.9, 0.155, 0.0145, 0.02, 0x131518, 0, 1, 32, 0, PI / 2);
  b.shape(new T.TorusGeometry(0.0125, 0.0008, 6, 36), 0.5536, 0.9, 0.155, 1, 1, 1, 0xff4b3c, lit, '', 0, PI / 2);
}

function centreStack(b) {
  // Cheeks with the sockets on both sides of an open shelf.
  const mid = -0.012;
  pad(b, 0.585, 0.825, mid, 0.07, 0.083, 0.3, 0x15171a);
  b.box(0.72, 0.735, mid, 0.02, 0.17, 0.27, 0x08090a);
  b.box(0.65, 0.786, mid, 0.14, 0.01, 0.27, black);
  pad(b, 0.615, 0.687, mid, 0.19, 0.03, 0.276, 0x1a1c20);
  b.box(0.6, 0.7035, mid, 0.13, 0.004, 0.19, 0x2b2e32);
  strip(b, 0.5185, 0.692, mid - 0.1, mid + 0.1, 0.006, 0.0035, silver, metal);
  for (const s of sides) {
    pad(b, 0.62, 0.737, mid + s * 0.118, 0.17, 0.118, 0.052, 0x1e2125);
    b.box(0.5335, 0.757, mid + s * 0.118, 0.004, 0.011, 0.024, black);
    b.box(0.5325, 0.757, mid + s * 0.118, 0.004, 0.004, 0.014, 0x8b9299, metal);
    b.box(0.5335, 0.735, mid + s * 0.118, 0.004, 0.009, 0.02, black);
    b.box(0.5325, 0.735, mid + s * 0.118, 0.004, 0.0028, 0.01, 0x8b9299, metal);
  }
  // Foot of the stack, which runs on into the console.
  b.box(0.64, 0.53, mid, 0.13, 0.31, 0.26, lower);
}

// Height of the black plate between the rails, by distance.
const deck = (x) => mix(0.632, 0.688, (x - 0.06) / 0.46);
function centreConsole(b) {
  const z = -0.012;
  // Flanks, leaning in towards the plate, under a stitched rail.
  const rail = [[0.575, 0.738], [0.5, 0.719], [0.36, 0.696], [0.2, 0.672], [0.06, 0.652], [-0.08, 0.644], [-0.2, 0.64]];
  for (const s of sides) {
    const w = (x) => mix(0.112, 0.13, sat((x + 0.2) / 0.77));
    sheet(b, rail.length - 1, 3, (u, v, i) => { const [x, y] = rail[i]; return [x, mix(0.38, y, v), z + s * (w(x) + 0.012 - 0.016 * v)]; }, [0, 0, s], lower);
    const path = line(24, (t) => { const k = t * (rail.length - 1), i = min(rail.length - 2, Math.floor(k)); const p = rail[i].map((n, q) => mix(n, rail[i + 1][q], k - i)); return [p[0], p[1], z + s * w(p[0])]; });
    sweep(b, path, slab(0.03, 0.034, 0.014), soft);
    draped(b, 24, 1, (u, v) => { const p = path[Math.round(u * 24)]; return [p[0], p[1] + 0.0178, p[2] + s * (v - 0.5) * 0.0022]; }, [0, 1, 0], stitch(), thread, [122, 1]);
    // Bright edge of the plate.
    b.tube([[0.06, deck(0.06) + 0.005, z + s * 0.098], [0.3, deck(0.3) + 0.005, z + s * 0.102], [0.52, deck(0.52) + 0.005, z + s * 0.106]], 0.0022, silver, metal, 8);
  }
  const over = (x, dz, h = 0) => [x, deck(x) + h, z + dz];
  draped(b, 1, 6, (u, v) => over(mix(0.055, 0.53, v), (u - 0.5) * 0.21), [0, 1, 0], lacquer());
  sweep(b, [over(0.056, -0.1, 0.004), over(0.056, 0.1, 0.004)], tubeSection(0.0024, 8), silver, metal);

  // Gate, leather boot and lever.
  const gate = [0.235, -0.012], tilt = 0.121;
  const oval = (t, w, h, k = 0.42) => [h * round(sin(2 * PI * t), k), w * round(cos(2 * PI * t), k)];
  sweep(b, line(44, (t) => { const [x, dz] = oval(t, 0.052, 0.088); return over(gate[0] + x, gate[1] + dz, 0.004); }), tubeSection(0.0035, 8), satin, metal);
  const knob = [0.258, 0.858, z + gate[1]];
  const boot = [[0, 0.049, 0.084], [0.018, 0.045, 0.074], [0.038, 0.036, 0.055], [0.062, 0.027, 0.038], [0.09, 0.021, 0.026], [0.122, 0.0175, 0.02]];
  sheet(b, 40, 30, (u, v) => {
    const k = v * 5, i = min(4, Math.floor(k)), [h, w, l] = boot[i].map((n, q) => mix(n, boot[i + 1][q], k - i));
    // Folds gather round the lever.
    const fold = 1 + 0.045 * sin(v * 34 + 1.4 * sin(4 * PI * u)) * sin(PI * v);
    const [x, dz] = oval(u, w * fold, l * fold, mix(0.45, 1, v));
    return [gate[0] + x + 0.2 * h, deck(gate[0]) + x * tilt * (1 - v) + h, z + gate[1] + dz];
  }, [-1, 0, 0], 0x25282c);
  for (const s of sides) seam(b, (t) => [gate[0] - mix(0.083, 0.02, t ** 0.55) + 0.2 * 0.12 * t, deck(gate[0]) - 0.008 * (1 - t) + 0.122 * t + 0.002, z + gate[1] + s * 0.004], [0, 0, 0.002], [-1, 0.4, 0], 12);
  b.bar([0.2565, 0.775, knob[2]], [0.264, 0.818, knob[2]], 0.0178, silver, metal, 24);
  b.surface(28, 12, (u, v) => {
    // Flattened grip that widens and leans towards the seats at the top.
    const a = 2 * PI * u, close = sqrt(max(0, 1 - max(0, (v - 0.72) / 0.28) ** 2));
    const r = along([[0, 0.0185], [0.45, 0.0215], [0.8, 0.0265], [1, 0.0255]], v) * close;
    return [0.264 + 0.012 * v - 0.016 * v * v + 1.28 * r * round(cos(a), 0.8), 0.816 + 0.088 * v, knob[2] + r * 0.98 * round(sin(a), 0.8)];
  }, 0x1b1d21, 0, '', true);
  b.box(0.2385, 0.868, knob[2], 0.004, 0.026, 0.014, satin, metal, '', null, 0, 0, 0.1);

  // Cup holders on the left, switches on the right, then the padded box.
  b.box(-0.05, 0.6, z, 0.22, 0.06, 0.2, 0x17191c);
  for (const x of [0.0, -0.096]) {
    b.cylinder(x, 0.632, z - 0.045, 0.045, 0.006, satin, metal, 1, 36);
    b.cylinder(x, 0.6335, z - 0.045, 0.0425, 0.006, 0x050607, 0, 1, 36);
  }
  const keys = plate('console-keys', 160, 512, (g) => {
    ['DRIVE\nMODE', 'EV', 'P', 'BRAKE\nHOLD'].forEach((label, i) => {
      g.fillStyle = '#1d2024';
      g.beginPath();
      g.roundRect(8, 8 + i * 126, 144, 114, 14);
      g.fill();
      label.split('\n').forEach((row, k, all) => text(g, row, 80, 62 + i * 126 + (k - (all.length - 1) / 2) * 32, all.length > 1 ? 27 : 46, i === 2 ? '#ff6a5c' : '#dfe5ea'));
    });
  });
  pad(b, -0.045, 0.634, z + 0.06, 0.2, 0.014, 0.072, 0x15171a);
  b.shape(new T.PlaneGeometry(1, 1), -0.045, 0.6418, z + 0.06, 0.058, 0.184, 1, 0xffffff, lit, keys, -PI / 2, -PI / 2);
  pad(b, -0.33, 0.55, z, 0.38, 0.36, 0.215, lower);
  pad(b, -0.325, 0.728, z, 0.41, 0.07, 0.232, leather);
  b.box(-0.325, 0.699, z, 0.38, 0.003, 0.222, black);
  for (const s of sides) seam(b, (t) => [mix(-0.5, -0.15, t), 0.7628 - 0.002 * (2 * t - 1) ** 8, z + s * 0.084], [0, 0, 0.0023], [0, 1, 0], 10);
}

// ---- Doors, pillars, floor ----
function doors(b, driver) {
  // Side view of the lining: height and distance from the middle of the car.
  const cap = [[1.032, 0.8], [1.043, 0.768], [1.036, 0.743], [1.01, 0.733], [0.96, 0.731], [0.9, 0.735], [0.878, 0.74]];
  const middle = [[0.868, 0.74], [0.845, 0.733], [0.79, 0.73], [0.72, 0.733]];
  const foot = [[0.72, 0.733], [0.66, 0.738], [0.52, 0.74], [0.375, 0.74]];
  for (const s of sides) for (const [from, to, front] of [[-0.262, 0.64, true], [-1.235, -0.292, false]]) {
    // The window sill rises towards the back.
    const rise = (x) => 0.045 * ease(-0.1, -1.2, x);
    const lining = (rows, color) => sheet(b, 10, rows.length - 1, (u, v, i, j) => { const x = mix(from, to, u), [y, z] = rows[j]; return [x, y + (y > 1 ? rise(x) : 0), s * z]; }, [0, 0, -s], color);
    lining(cap, soft);
    lining(middle, leather);
    lining(foot, lower);
    const level = (y, z, w, h, color, mode) => sweep(b, line(8, (t) => [mix(from, to, t), y, s * z]), slab(w, h, min(w, h) * 0.45), color, mode);
    level(0.8735, 0.737, 0.014, 0.012, piano, gloss);
    level(0.8665, 0.7325, 0.007, 0.0035, silver, metal);
    draped(b, 12, 1, (u, v) => [mix(from + 0.01, to - 0.02, u), 0.8935 + v * 0.0022, s * 0.7325], [0, 0, -s], stitch(), thread, [Math.round((to - from) / 0.0065), 1]);

    // Oval handle in a bright frame.
    const hx = front ? 0.455 : -0.44, loop = (t, w, h, k = 0.5) => [hx + w * round(cos(2 * PI * t), k) + 0.12 * h * round(sin(2 * PI * t), k), 0.957 + h * round(sin(2 * PI * t), k)];
    sheet(b, 36, 4, (u, v) => { const [x, y] = loop(u, 0.071 * (1 - v), 0.027 * (1 - v)); return [x, y, s * 0.7285]; }, [0, 0, -s], 0x0b0c0e);
    sweep(b, line(44, (t) => [...loop(t, 0.072, 0.028), s * 0.727]), tubeSection(0.0052, 10), silver, metal);
    pad(b, hx - 0.018, 0.957, s * 0.72, 0.074, 0.036, 0.014, 0x23262a);
    b.box(hx + 0.022, 0.957, s * 0.7155, 0.003, 0.03, 0.006, satin, metal);

    // Armrest that climbs into the pull handle at the front.
    const arm = front ? [[0.5, 0.818], [0.4, 0.806], [0.26, 0.778], [0.1, 0.757], [-0.08, 0.75], [-0.23, 0.747]] : [[-0.44, 0.806], [-0.53, 0.785], [-0.66, 0.764], [-0.82, 0.757], [-0.98, 0.753], [-1.08, 0.75]];
    const reach = [0.018, 0.05, 0.075, 0.08, 0.08, 0.055];
    const shelf = (k) => { const i = min(4, Math.floor(k)), t = ease(0, 1, k - i) * 0.35 + (k - i) * 0.65; return [mix(arm[i][0], arm[i + 1][0], k - i), mix(arm[i][1], arm[i + 1][1], t), mix(reach[i], reach[i + 1], t)]; };
    const edge = [[0, 1], [0.7, 1], [0.93, 0.95], [1, 0.72], [0.97, 0.4], [0.8, 0.12], [0.4, 0]];
    sheet(b, 25, 6, (u, v, i, j) => { const [x, y, w] = shelf(u * 5), [k, h] = edge[j]; return [x, y - 0.062 * (1 - h), s * (0.737 - w * k)]; }, [0, 0.4, -s], leather);
    draped(b, 25, 1, (u, v) => { const [x, y, w] = shelf(0.3 + u * 4.5); return [x, y + 0.0012, s * (0.737 - w * 0.72 - v * 0.0022)]; }, [0, 1, 0], stitch(), thread, [88, 1]);
    // Window switches: the full set beside the driver.
    const full = front && sign(driver) === s, n = full ? 4 : 1;
    const [ox, oy] = front ? [0.235, 0.7735] : [-0.66, 0.7645], rake = front ? 0.155 : 0.1;
    b.box(ox, oy + 0.001, s * 0.69, full ? 0.17 : 0.07, 0.007, 0.05, piano, gloss, '', null, 0, 0, rake);
    for (let i = 0; i < n; i++) {
      const x = ox + (full ? (i % 2) * 0.048 - 0.055 : 0), z = s * (full ? 0.679 + 0.022 * (i > 1) : 0.69), y = oy + (x - ox) * rake + 0.006;
      pad(b, x, y, z, 0.038, 0.009, 0.018, 0x33373d, rake);
      b.box(x, y + 0.0048, z, 0.02, 0.0008, 0.002, silver, lit, '', null, 0, 0, rake);
    }
    if (full) {
      b.cylinder(ox + 0.05, oy + 0.0125, s * 0.69, 0.0135, 0.009, 0x2a2d32, 0, 0.9, 28);
      b.shape(new T.TorusGeometry(0.0125, 0.0009, 6, 32), ox + 0.05, oy + 0.0168, s * 0.69, 1, 1, 1, silver, metal, '', PI / 2);
    }
    // Loudspeaker and pocket.
    const wx = front ? 0.47 : -0.5, r = front ? 0.085 : 0.07;
    b.shape(new T.CircleGeometry(r, 40), wx, 0.53, s * 0.7365, 1, 1, 1, 0xffffff, 0, mesh(), 0, s > 0 ? PI : 0, 0, [0, 0, 6, 6]);
    b.shape(new T.TorusGeometry(r, 0.004, 8, 44), wx, 0.53, s * 0.737, 1, 1, 1, 0x2e3237);
    pad(b, front ? 0.07 : -0.83, 0.5, s * 0.722, front ? 0.56 : 0.44, 0.15, 0.055, 0x1b1d21);
    b.box(front ? 0.07 : -0.83, 0.577, s * 0.722, front ? 0.5 : 0.38, 0.003, 0.034, 0x060708);
  }
  for (const s of sides) {
    // Centre pillar below the glass, belt with its guide, and the sill.
    pad(b, -0.277, 0.72, s * 0.752, 0.075, 0.74, 0.06, lower);
    sweep(b, line(6, (t) => [-0.277, mix(1.04, 1.475, t), s * (mix(0.768, 0.648, t) + 0.01 * sin(PI * t))]), slab(0.05, 0.135, 0.022, 4), vezelLining);
    pad(b, -0.277, 1.325, s * 0.67, 0.032, 0.07, 0.03, 0x1b1d21);
    strap(b, [[-0.277, 1.33, s * 0.654], [-0.295, 1.03, s * 0.69], [-0.315, 0.62, s * 0.69]]);
    b.box(-0.27, 0.392, s * 0.72, 2.0, 0.05, 0.05, 0x1c1f22);
    tweeter(b, s);
  }
}
// The foot of the windscreen pillar swells into the housing of a round tweeter that
// faces the seats. `foot` and `rise` follow the trim of the pillar in vezel.js.
function tweeter(b, s) {
  const foot = new T.Vector3(0.752, 1.113, s * 0.775), rise = new T.Vector3(-0.216, 0.142, -0.034 * s).normalize();
  const out = new T.Vector3(-0.66, 0.1, -0.74 * s).normalize();
  const up = rise.clone().addScaledVector(out, -rise.dot(out)).normalize(), across = new T.Vector3().crossVectors(up, out);
  const at = (a, r, h, d, slide = 0) => foot.clone().addScaledVector(up, r * cos(a) + slide).addScaledVector(across, h * sin(a)).addScaledVector(out, d).toArray();
  // Long along the pillar at its root, round at the grille.
  b.surface(40, 10, (u, v) => {
    const a = 2 * PI * u, k = ease(0, 1, v);
    return at(a, mix(0.105, 0.0345, k), mix(0.037, 0.0345, k), 0.07 * v ** 0.8, 0.02 * (1 - k));
  }, vezelLining, 0, '', true);
  const turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), out);
  const p = (d) => foot.clone().addScaledVector(out, d).toArray();
  b.shape(new T.TorusGeometry(0.0325, 0.0035, 10, 44), ...p(0.0695), 1, 1, 1, 0x15171a, 0, '', turn);
  b.shape(new T.TorusGeometry(0.0275, 0.0016, 8, 44), ...p(0.0715), 1, 1, 1, silver, metal, '', turn);
  b.shape(new T.CircleGeometry(0.031, 40), ...p(0.0702), 1, 1, 1, 0xffffff, 0, mesh(), turn, 0, 0, [0, 0, 2.6, 2.6]);
}
function floor(b, driver) {
  b.box(-0.32, 0.372, 0, 2.3, 0.012, 1.48, carpet);
  sheet(b, 1, 3, (u, v, i, j) => [[0.76, 0.84, 0.91, 0.93][j], [0.378, 0.42, 0.52, 1.0][j], (u - 0.5) * 1.49], [-1, 0.5, 0], carpet);
  for (const s of sides) {
    b.box(0.79, 0.68, s * 0.742, 0.32, 0.62, 0.014, lower);
    for (const [x, w] of [[0.5, 0.54], [-0.66, 0.32]]) {
      b.box(x, 0.383, s * 0.41, w, 0.01, 0.43, 0x24272b);
      for (let i = -6; i <= 6; i++) b.box(x, 0.389, s * 0.41 + i * 0.031, w - 0.04, 0.005, 0.008, 0x30343a);
    }
  }
  // Foot rest, brake and accelerator.
  for (const [dz, w, h, x, y, k] of [[-0.19, 0.075, 0.2, 0.83, 0.47, -0.75], [-0.045, 0.115, 0.062, 0.735, 0.53, -0.6], [0.11, 0.052, 0.17, 0.765, 0.49, -0.6]]) {
    const z = driver + dz;
    pad(b, x, y, z, 0.016, h, w, 0x25282c, k);
    for (let i = -2; i <= 2; i++) { const d = i * h * 0.17; b.box(x - 0.009 * cos(k) - sin(k) * d, y - 0.009 * sin(k) + cos(k) * d, z, 0.004, h * 0.07, w * 0.78, 0x4a4f55, 0, '', null, 0, 0, k); }
    if (dz > -0.1) b.bar([x + 0.012, y + 0.02, z], [0.9, 0.72, z], 0.008, 0x3b3f44, metal, 8);
  }
}
function ceiling(b) {
  // Visors and the lamp console follow the front of the headliner.
  const height = (x) => mix(1.452, 1.378, (x - 0.0) / 0.3);
  for (const s of sides) {
    pad(b, 0.215, height(0.215), s * 0.36, 0.15, 0.016, 0.34, 0xa9a69e, -0.245);
    b.bar([0.28, height(0.28) + 0.006, s * 0.17], [0.28, height(0.28) + 0.006, s * 0.55], 0.005, 0x8b8880, 0, 8);
  }
  pad(b, 0.17, height(0.17) + 0.006, 0, 0.13, 0.03, 0.17, 0x9a978f, -0.245);
  for (const s of sides) b.box(0.15, height(0.15) - 0.011, s * 0.042, 0.055, 0.004, 0.045, 0xe9e4d6, 0, '', null, 0, 0, -0.245);
}

// ---- Screens and instruments, in the frame of their own group ----
const words = {
  en: ['Apps', 'Navigation', 'Phone', 'FM', 'Music', 'Bluetooth', 'Vehicle', 'Energy', 'Audio off'],
  pt: ['Apps', 'Navegação', 'Telefone', 'FM', 'Música', 'Bluetooth', 'Veículo', 'Consumo', 'Áudio desligado'],
  ja: ['アプリ一覧', 'ナビ', '電話', 'FM', '音楽', 'Bluetooth', '車両', '燃費情報', 'オーディオはオフです'],
};
function tablet(g, station, mount) {
  const frame = mount(g, 0.556, 1.05, -0.014, 0.12), b = new Batch();
  // A flat slab with almost square corners, a little wider than the glass.
  const block = (w, h, z, depth, color) => {
    const edge = slab(w, h, 0.0055, 4).map(([x, y]) => new T.Vector2(x, y));
    const body = new T.ExtrudeGeometry(new T.Shape(edge), { depth, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 2 });
    body.setIndex(Array.from({ length: body.attributes.position.count }, (_, i) => i));
    b.shape(body, 0, 0, z, 1, 1, 1, color);
  };
  block(0.27, 0.147, -0.022, 0.018, 0x121417);
  block(0.267, 0.144, -0.004, 0.0068, piano);
  // Arm behind it, down into the dashboard.
  pad(b, 0, -0.05, -0.045, 0.17, 0.09, 0.06, 0x17191c);
  const lang = document.documentElement.lang.slice(0, 2), names = words[lang] ?? words.en;
  const fm = ['', 'FM 89.7', 'FM 96.4', 'FM 103.2'][station] || names[8];
  const screen = plate('tablet-' + lang + '-' + station, 1050, 700, (c) => {
    const back = c.createLinearGradient(0, 0, 0, 700);
    back.addColorStop(0, '#0b1a33');
    back.addColorStop(1, '#050a14');
    c.fillStyle = back;
    c.fillRect(0, 0, 1050, 700);
    c.fillStyle = '#04070d';
    c.fillRect(0, 0, 1050, 92);
    text(c, '♪  ' + fm, 590, 48, 38);
    const art = ['apps', 'route', 'phone', 'radio', 'music', 'link', 'car', 'fuel'], top = ['#3fc4ee', '#ef4a5c', '#57d68a', '#f0c24a', '#3fc4ee', '#3fc4ee', '#3fc4ee', '#f0c24a'];
    art.forEach((name, i) => {
      const x = 88 + (i % 4) * 214, y = 116 + Math.floor(i / 4) * 242;
      const fill = c.createLinearGradient(x, y, x, y + 224);
      const on = i === 3 && station;
      fill.addColorStop(0, on ? '#3b93d6' : '#2b6ea8');
      fill.addColorStop(1, on ? '#1a5a94' : '#123a66');
      c.fillStyle = fill;
      c.fillRect(x, y, 200, 224);
      c.fillStyle = top[i];
      c.fillRect(x, y, 200, 7);
      c.strokeStyle = '#eaf4fb';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(x + 100, y + 92, 58, 0, 2 * PI);
      c.stroke();
      stroke(c, icons[name], x + 100, y + 92, 66, '#f4faff', 1.9);
      c.fillStyle = '#f4faff';
      c.font = '600 32px Arial, sans-serif';
      c.fillText(names[i], x + 100, y + 190, 188);
    });
    c.strokeStyle = '#e8f1f8';
    c.lineWidth = 6;
    c.stroke(new Path2D('M985 300 l24 46 l-24 46'));
    c.fillStyle = '#04070d';
    c.fillRect(0, 612, 1050, 88);
    ['home', 'music', 'radio', 'phone', 'route', 'link'].forEach((name, i) => stroke(c, icons[name], 130 + i * 158, 656, 44, '#c9d6e2', 1.8));
  });
  b.face(-0.0165, 0, 0.0044, 0.222, 0.138, screen);
  // Keys beside the glass and the volume dial.
  const keys = plate('tablet-keys', 160, 680, (c) => {
    stroke(c, icons.home, 80, 70, 52);
    text(c, 'HOME', 80, 122, 27);
    stroke(c, icons.back, 80, 212, 50);
    text(c, 'BACK', 80, 262, 27);
    text(c, 'VOL', 80, 352, 29);
    stroke(c, 'M3 5v14l8-7zM12 5v14l8-7zM21 5v14', 80, 610, 52, '#e9eef2', 1.8);
  }, '#08090b');
  b.face(0.113, 0, 0.0044, 0.032, 0.138, keys);
  turnKnob(b, 0.113, -0.0275, 0.008, 0.0115);
  b.build(frame);
  // The clock is the only part that is drawn again.
  const clock = display(facing(frame), -0.0048, 0.0594, -0.1065, 0.036, 0.0165, 192, 88, (c, time) => { c.fillStyle = '#04070d'; c.fillRect(0, 0, 192, 88); text(c, time, 96, 47, 62, '#f4faff'); });
  return clock;
}
// `display` draws for a car that points along X; this turns it to the frame.
function facing(frame) {
  const g = new T.Group();
  g.rotation.y = PI / 2;
  frame.add(g);
  return g;
}
function turnKnob(b, x, y, z, r, label) {
  b.cylinder(x, y, z, r, 0.016, 0x202327, 0, 0.94, 40, PI / 2);
  for (let i = 0; i < 24; i++) { const a = (i * PI) / 12; b.box(x + r * 0.975 * cos(a), y + r * 0.975 * sin(a), z, 0.0011, 0.0011, 0.0145, 0x50565d); }
  b.shape(new T.TorusGeometry(r * 0.9, 0.0012, 8, 40), x, y, z + 0.008, 1, 1, 1, silver, metal);
  if (label) b.shape(new T.CircleGeometry(r * 0.84, 32), x, y, z + 0.0086, 1, 1, 1, 0xffffff, lit, label);
}
function climate(g, mount) {
  const frame = mount(g, 0.548, 0.822, -0.012, 0.16), b = new Batch();
  pad(b, 0, 0, -0.012, 0.288, 0.074, 0.03, 0x1d2024);
  const panel = plate('climate', 1400, 340, (c) => {
    for (const [x, t] of [[-1, '26.0'], [1, '24.0']]) text(c, t, 700 + x * 210, 52, 62, '#9fdcff', '500');
    stroke(c, icons.seat, 64, 62, 56);
    stroke(c, icons.seat, 1336, 62, 56);
    // Arcs over the dials: cold to warm, and the speed of the fan.
    for (const [x, from, to] of [[250, '#3b8cff', '#ff4b3f'], [700, '#8fd2ff', '#8fd2ff'], [1150, '#3b8cff', '#ff4b3f']]) {
      const shade = c.createLinearGradient(x - 110, 0, x + 110, 0);
      shade.addColorStop(0, from);
      shade.addColorStop(1, to);
      c.strokeStyle = shade;
      c.lineWidth = 6;
      c.beginPath();
      c.arc(x, 196, 136, PI * 1.22, PI * 1.78);
      c.stroke();
    }
    ['A/C', 'FRONT', 'REAR', 'MODE'].forEach((label, i) => {
      const x = [428, 522, 878, 972][i];
      c.fillStyle = '#1e2126';
      c.beginPath();
      c.roundRect(x - 43, 226, 86, 84, 10);
      c.fill();
      text(c, label, x, 268, i ? 21 : 34);
      c.fillStyle = i ? '#3a3f45' : '#58e08c';
      c.fillRect(x - 16, 236, 32, 5);
    });
  });
  b.face(0, 0, 0.0036, 0.27, 0.0656, panel);
  for (const [x, label, icon] of [[-0.0868, 'SYNC'], [0, '', 'fan'], [0.0868, 'AUTO']])
    turnKnob(b, x, -0.0055, 0.011, 0.0192, plate('climate-' + (label || icon), 128, 128, (c) => (icon ? stroke(c, icons[icon], 64, 64, 66) : text(c, label, 64, 66, 33)), '#15171b'));
  b.build(frame);
}

const low = 0.77, turnBy = 1.46, top = 180;
function cluster(g, driver, mount) {
  const frame = mount(g, 0.56, 0.99, driver, 0.285), b = new Batch();
  const glass = plate('instruments', 1280, 400, (c) => {
    for (const s of sides) {
      c.save();
      c.translate(640 + s * 390, 212);
      if (s > 0) {
        for (let i = 0; i <= 90; i++) {
          const a = (low + (turnBy * i) / 90) * PI, major = i % 10 === 0, r = major ? 146 : i % 5 ? 166 : 158;
          c.strokeStyle = '#eef3f6';
          c.lineWidth = major ? 5 : 2;
          c.beginPath();
          c.moveTo(r * cos(a), r * sin(a));
          c.lineTo(178 * cos(a), 178 * sin(a));
          c.stroke();
          if (major) text(c, i * 2, 114 * cos(a), 114 * sin(a), 34, '#f4f8fb');
        }
        text(c, 'km/h', 0, 92, 24, '#aab4bd');
      } else {
        // Charge, economy and power of the hybrid drive.
        for (const [from, to, ink] of [[0, 0.2, '#57e08c'], [0.215, 0.62, '#4f7dff'], [0.635, 1, '#9fb0ff']]) {
          c.strokeStyle = ink;
          c.lineWidth = 9;
          c.beginPath();
          c.arc(0, 0, 172, (low + turnBy * from) * PI, (low + turnBy * to) * PI);
          c.stroke();
        }
        c.strokeStyle = '#33407a';
        c.lineWidth = 2;
        for (let i = 0; i <= 40; i++) { const a = (low + (turnBy * i) / 40) * PI; c.beginPath(); c.moveTo(146 * cos(a), 146 * sin(a)); c.lineTo(160 * cos(a), 160 * sin(a)); c.stroke(); }
        text(c, 'CHARGE', -66, 104, 21, '#57e08c');
        text(c, 'POWER', 72, 104, 21, '#b9c4ff');
        text(c, 'e:HEV', 0, 52, 30, '#7fb2ff');
      }
      c.restore();
    }
  }, '#06080b');
  pad(b, 0, 0, -0.018, 0.418, 0.14, 0.036, 0x0e1013);
  b.face(0, 0, 0.001, 0.4, 0.125, glass);
  b.build(frame);
  const needles = sides.map((s) => {
    b.box(0.035, 0, 0, 0.034, 0.0019, 0.001, s > 0 ? 0xff5a3c : 0xdfe8ff, lit);
    return b.build(frame, s * 0.1219, -0.0038, 0.004);
  });
  const middle = display(facing(frame), -0.0024, 0.002, 0, 0.098, 0.108, 290, 320, (c, { kmh, gear }) => {
    c.fillStyle = '#06080b';
    c.fillRect(0, 0, 290, 320);
    text(c, 'READY', 145, 40, 24, '#57e08c');
    text(c, kmh, 145, 113, 108, '#f6fbff', '500');
    text(c, 'km/h', 145, 175, 25, '#aab4bd');
    text(c, gear, 145, 218, 42, '#7fc2ff');
  });
  return { needles, middle };
}

function steering(g, driver, mount) {
  const wheel = mount(g, 0.393, belt - 0.092, driver, 0.292), b = new Batch(), r = 0.177;
  b.shape(new T.TorusGeometry(r, 0.0165, 16, 88), 0, 0, 0, 1, 1, 1.1, leather);
  // Joints of the leather.
  for (const a of [0.24, 0.76, 1.3, 1.7].map((n) => n * PI))
    b.bar([r * cos(a - 0.006), r * sin(a - 0.006), 0], [r * cos(a + 0.006), r * sin(a + 0.006), 0], 0.0179, 0x101214, 0, 20);
  // Hub: a shallow dome with the badge.
  const dome = (k, d, color) => b.surface(40, 8, (u, v) => {
    const a = 2 * PI * u, q = sin((v * PI) / 2), side = 0.079 * (1 - 0.06 * sin(a));
    return [side * k * q * round(cos(a), 0.9), 0.074 * k * q * round(sin(a), 0.9) - 0.002, d + 0.03 * cos((v * PI) / 2)];
  }, color, 0, '', true);
  b.cylinder(0, -0.002, -0.004, 0.0775, 0.03, 0x16181b, 0, 1, 44, PI / 2);
  dome(1, 0.011, 0x2b2f34);
  b.face(0, 0.006, 0.0423, 0.05, 0.0415, 'unit-rs-h', 0xffffff, 0);
  for (const s of sides) {
    // Gloss spoke with its keys, and the bright line under it.
    sheet(b, 8, 4, (u, v) => { const x = mix(0.058, 0.166, u), h = mix(0.036, 0.021, u); return [s * x, mix(-h, h, v) - 0.004 * u + 0.002, 0.016 - 0.014 * u + 0.004 * sin(PI * v)]; }, [0, 0, 1], piano, gloss);
    sheet(b, 8, 1, (u, v) => { const x = mix(0.058, 0.166, u), h = mix(0.036, 0.021, u); return [s * x, -h - 0.004 * u + 0.002, mix(0.016 - 0.014 * u, -0.012, v)]; }, [0, -1, 0], piano, gloss);
    b.tube(line(6, (t) => [s * mix(0.066, 0.166, t), 0.002 - mix(0.0355, 0.021, t) - 0.004 * t, 0.018 - 0.014 * t]), 0.0016, silver, metal, 6);
    const keys = plate('wheel-keys-' + s, 384, 200, (c) => {
      const box = (x, y, w, h) => { c.fillStyle = '#23272c'; c.beginPath(); c.roundRect(x, y, w, h, 12); c.fill(); };
      const rows = s < 0 ? ['VOL+', '▲', '◀', '▶', 'VOL−', '▼'] : ['RES+', 'LKA', 'ACC', 'CANCEL', 'SET−', '⇌'];
      rows.forEach((label, i) => {
        const x = 16 + (i % 2) * 180, y = 10 + Math.floor(i / 2) * 62;
        box(x, y, 172, 54);
        text(c, label, x + 86, y + 29, label.length > 4 ? 29 : 32);
      });
    }, '#08090b');
    b.shape(new T.PlaneGeometry(1, 1), s * 0.117, -0.001, 0.0158, 0.074, 0.0385, 1, 0xffffff, lit, keys, 0, s * 0.13);
  }
  // Lower spoke: an open U in gloss black with a bright inner edge.
  const legs = [[-0.052, -0.055], [-0.045, -0.1], [-0.036, -0.152], [-0.026, -0.163], [0, -0.166], [0.026, -0.163], [0.036, -0.152], [0.045, -0.1], [0.052, -0.055]];
  sweep(b, legs.map(([x, y], i) => [x, y, 0.014 - 0.01 * sat((-y - 0.055) / 0.1)]), slab(0.02, 0.013, 0.005), piano, gloss);
  b.tube(legs.map(([x, y]) => [x * 0.79, y * 0.95 + 0.002, 0.018 - 0.01 * sat((-y - 0.055) / 0.1)]), 0.0023, silver, metal, 8);
  sheet(b, 4, 4, (u, v) => [(u - 0.5) * mix(0.09, 0.075, v), mix(-0.06, -0.108, v), 0.008], [0, 0, 1], 0x131518);
  b.build(wheel);
  return wheel;
}

// Letters beside the lever, with a light that follows the gear.
const gears = ['P', 'R', 'N', 'D'];
function selector(g) {
  const b = new Batch(), x = (i) => 0.302 - i * 0.03, z = 0.066;
  const key = plate('selector', 96, 384, (c) => gears.forEach((label, i) => text(c, label, 40, 48 + i * 96, 62)), '#07080a');
  const slope = Math.atan(0.056 / 0.46);
  const q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), slope).multiply(new T.Quaternion().setFromEuler(new T.Euler(-PI / 2, -PI / 2, 0, 'YXZ')));
  b.shape(new T.PlaneGeometry(1, 1), 0.257, deck(0.257) + 0.0018, z, 0.03, 0.12, 1, 0xffffff, lit, key, q);
  b.build(g);
  b.box(0, 0.003, 0, 0.012, 0.0014, 0.0035, 0xff4b3c, lit);
  const light = b.build(g, 0, 0, z + 0.0105);
  return (gear) => { const i = max(0, gears.indexOf(gear[0])); light.position.set(x(i), deck(x(i)), z + 0.0105); };
}

export const vezelLining = 0xb9b9b4;
export function vezelPanel(root, { driverSide }, station, mount, side = 1) {
  const g = new T.Group();
  g.position.y = -belt;
  root.add(g);
  const b = new Batch();
  floor(b, driverSide);
  dashboard(b, driverSide);
  binnacle(b, driverSide);
  centreStack(b);
  centreConsole(b);
  doors(b, driverSide);
  ceiling(b);
  // The player's own head restraint would fill the view over the shoulder.
  bench(b);
  b.build(g);
  for (const s of sides) chair(b, s * driverSide, s !== side);
  b.build(g, 0, -lowered, 0);
  const clock = tablet(g, station, mount);
  climate(g, mount);
  const { needles, middle } = cluster(g, driverSide, mount), wheel = steering(g, driverSide, mount), select = selector(g);
  let last, minute, serial = 0;
  return {
    update(car, dt, day, w) {
      const { speed, gear } = instruments(car), kmh = Math.round(speed), label = gearText(gear);
      const power = car.braking ? 0.06 : speed < 1 ? 0.2 : 0.24 + 0.7 * min(1, speed / top);
      needles[0].rotation.z = -PI * (low + turnBy * power);
      needles[1].rotation.z = -PI * (low + turnBy * min(1, speed / top));
      wheel.rotation.z = -(car.steer || 0) * 2.35;
      const now = Math.floor((w?.hour ?? 10) * 60 + 0.01);
      serial += 2; // The shared display draws once per pair of simulation ticks.
      if (minute !== now) {
        minute = now;
        clock.update(`${Math.floor(now / 60) % 24}:${String(now % 60).padStart(2, '0')}`, serial);
      }
      if (last === label + kmh) return;
      last = label + kmh;
      select(label);
      middle.update({ kmh, gear: label }, serial);
    },
    dispose() {
      clock.dispose();
      middle.dispose();
    },
  };
}
