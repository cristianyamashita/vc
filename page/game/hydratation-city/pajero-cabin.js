// Right-hand-drive cabin of the Pajero Wide Exceed: hooded pod with three round
// instruments over the centre, wide shelf rail, four-spoke wheel, automatic
// lever with the transfer lever beside it and velour captain's chairs.
import * as T from 'three';
import { gearText, instruments } from './drivetrain.js';
import { mix, line, pad, pleats, sheet, sweep, slab, tubeSection } from './skins.js';
import { sea } from './shore.js';
import { smooth, snowCover } from './world.js';

const { PI, sin, cos, abs, sign, min, max, atan2 } = Math;
const sides = [-1, 1], lit = 1, metal = 3;
const plastic = 0x7b746b, lower = 0x68625a, velour = 0x9c958b, insert = 0x8b847b, carpet = 0x33282a;
const black = 0x121316, dark = 0x24252a, silver = 0xc3c7c9, grip = 0x4b4742;
const driver = 0.4, belt = 1.135;
// Middle of each group of instruments, and how far its face leans back.
const cluster = [0.585, 1.092, driver, 0.32], pod = [0.565, 1.252, 0, 0.2], stack = [0.474, 1.02, 0, 0.17], column = [0.372, 1.036, driver, 0.32];
const round = (v, k = 0.4) => sign(v) * abs(v) ** k;

// Local frame facing the driver: u to the right, v up, d towards the seats.
// Without a position, it draws in the frame of its own group.
function frame(b, x, y, z, rake) {
  const free = x === undefined, q = new T.Quaternion();
  if (!free) q.setFromEuler(new T.Euler(-rake, -PI / 2, 0, 'YXZ'));
  const flat = q.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), PI / 2));
  const at = (u, v, d = 0) => (free ? [u, v, d] : [x + v * sin(rake) - d * cos(rake), y + v * cos(rake) + d * sin(rake), z + u]);
  return {
    b, at, turn: q,
    out: free ? [0, 0, 1] : [-cos(rake), sin(rake), 0],
    box: (u, v, d, w, h, t, c, m = 0) => b.box(...at(u, v, d), w, h, t, c, m, '', null, q),
    face: (u, v, d, w, h, key, c = 0xffffff) => b.face(...at(u, v, d), w, h, key, c, lit, q),
    disc: (u, v, d, r, t, c, m = 0, n = 32) => b.cylinder(...at(u, v, d), r, t, c, m, 1, n, flat),
    pad: (u, v, d, w, h, t, c, m = 0) => pad(b, ...at(u, v, d), w, h, t, c, q, 0, m),
    ring: (u, v, d, r, k, c, m = 0) => b.shape(new T.TorusGeometry(r, k, 8, 44), ...at(u, v, d), 1, 1, 1, c, m, '', q),
    dial: (u, v, d, r, key) => b.shape(new T.CircleGeometry(r, 44), ...at(u, v, d), 1, 1, 1, 0xffffff, lit, key, q),
    bar: (from, to, r, c, m = 0, n = 8) => b.bar(at(...from), at(...to), r, c, m, n),
    loop: (u, v, d, w, h, r, c, m = 0, k = 0.3) =>
      sweep(b, line(40, (t) => at(u + (w / 2) * round(cos(2 * PI * t), k), v + (h / 2) * round(sin(2 * PI * t), k), d)), tubeSection(r, 6), c, m),
  };
}

// ---- Painted faces ----
const write = (c, text, x, y, size, ink = '#eef0ea', font = 'bold') => {
  c.fillStyle = ink;
  c.font = `${font} ${size}px Arial`;
  c.fillText(text, x, y);
};
const face = (map, key, w, h, draw, back = '#0c0d10') =>
  map('pajero-' + key, w, h, (c) => {
    c.fillStyle = back;
    c.fillRect(0, 0, w, h);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    draw(c);
  });
const sweepAngle = PI * 1.5, topSpeed = 220, topRev = 8;
const scale = (map, key, top, step, minor, label, hot) =>
  face(map, key, 512, 512, (c) => {
    c.translate(256, 256);
    for (let i = 0; i <= (top / step) * minor; i++) {
      const value = (i * step) / minor, a = (value / top - 0.5) * sweepAngle, major = i % minor === 0;
      const ink = hot && value >= hot ? '#ff4a35' : '#f0f1ea';
      c.save();
      c.rotate(a);
      c.fillStyle = ink;
      c.fillRect(major ? -4 : -2, -244, major ? 8 : 4, major ? 36 : 22);
      c.restore();
      if (major) write(c, value, 176 * sin(a), -176 * cos(a), top > 20 ? 36 : 50, ink);
    }
    write(c, label, 0, 92, 28);
    c.fillStyle = '#1d1f22';
    c.fillRect(-76, 128, 152, 42);
    write(c, hot ? 'V6 24V' : '1 8 6 4 2 0', 0, 150, 27, '#d8dbd2');
  });
// ---- Altimeter, inclinometer, compass and clock ----
// Seven bars per digit, slanted like the segments of the real displays.
const bars = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
function digits(c, text, x, y, h, ink) {
  const w = h * 0.52, k = h * 0.075, gap = h * 0.022, step = h * 0.8;
  // One bar from (a, b), `long` to the right or down, with pointed ends.
  const bar = (a, b, long, down) => {
    c.beginPath();
    for (const [p, q] of [[gap, 0], [gap + k, -k], [long - gap - k, -k], [long - gap, 0], [long - gap - k, k], [gap + k, k]]) c.lineTo(a + (down ? q : p), b + (down ? p : q));
    c.fill();
  };
  c.save();
  c.translate(x, y);
  c.transform(1, 0, -0.1, 1, 0, 0);
  c.fillStyle = ink;
  [...text].forEach((n, i) => {
    const X = (i - (text.length - 1) / 2) * step - w / 2, m = h / 2;
    const where = { a: [X, -m, w], g: [X, 0, w], d: [X, m, w], f: [X, -m, m, 1], b: [X + w, -m, m, 1], e: [X, 0, m, 1], c: [X + w, 0, m, 1] };
    for (const name of n === '-' ? 'g' : bars[n] ?? '') bar(...where[name]);
  });
  c.restore();
}
const orange = '#ff8a1e', turned = (c, a, draw) => { c.save(); c.rotate(a); draw(); c.restore(); };
// One turn of the needle is 400 m, from zero on the left. The black ring counts
// tens of metres and the bright one metres.
const fullTurn = 400;
const altimeterFace = (map) =>
  face(map, 'altimeter', 640, 640, (c) => {
    c.translate(320, 320);
    const disc = (r, ink) => { c.fillStyle = ink; c.beginPath(); c.arc(0, 0, r, 0, 2 * PI); c.fill(); };
    const bright = c.createLinearGradient(-220, -260, 220, 260);
    bright.addColorStop(0, '#d9dcdd');
    bright.addColorStop(0.5, '#a3a7a9');
    bright.addColorStop(1, '#c9cdce');
    disc(318, bright);
    for (let i = 0; i < 80; i++) turned(c, (i * PI) / 40, () => { c.fillStyle = '#17191b'; c.fillRect(-1.6, -316, 3.2, i % 10 ? (i % 5 ? 20 : 28) : 36); });
    for (let i = 0; i < 8; i++) turned(c, (i * PI) / 4 - PI / 2 + 0.1, () => write(c, i * 50, 0, -258, 34, i ? '#2a2c2e' : '#e2571c'));
    disc(232, '#0c0d0f');
    for (let i = 0; i < 40; i++) turned(c, (i * PI) / 20 - PI / 2, () => { c.fillStyle = orange; c.fillRect(-2, -228, 4, i % 5 ? 16 : 0); });
    for (let i = 0; i < 8; i++) turned(c, (i * PI) / 4 - PI / 2, () => write(c, i * 5, 0, -190, 56, orange));
    disc(146, bright);
    c.lineWidth = 5;
    c.strokeStyle = '#3b3e40';
    c.beginPath();
    c.arc(0, 0, 146, 0, 2 * PI);
    c.stroke();
    write(c, 'ALTIMETER', 0, -64, 32, '#2b2d30');
    write(c, '×10m', 0, 72, 36, '#2b2d30');
  });
// The ring round the ball. Its numbers are the lean to either side: the line
// between white and black points at them.
const tiltRing = (map) =>
  face(map, 'tilt-ring', 640, 640, (c) => {
    c.translate(320, 320);
    c.fillStyle = '#a9adaf';
    c.fillRect(-320, 0, 640, 320);
    for (const s of sides) {
      c.fillStyle = orange;
      c.fillRect(s * 276 - 44, -4, 88, 8);
      for (let i = 1; i <= 8; i++) for (const up of sides) {
        const a = (i * PI) / 36;
        turned(c, s * (PI / 2 - up * a), () => {
          c.fillStyle = up > 0 ? orange : '#26282a';
          if (i % 2) return c.fillRect(-2, -258, 4, 18);
          c.fillRect(-2.5, -262, 5, 24);
          write(c, i * 5, 0, -288, 38, c.fillStyle);
        });
      }
    }
  });
// Half a ball that floats level: white above the horizon and black below, with
// the slope up to 40 degrees. 5.7 pixels are one degree.
const ballFace = (map) =>
  face(map, 'tilt-ball', 1024, 1024, (c) => {
    const degree = 1024 / 180;
    c.translate(512, 512);
    c.fillStyle = '#f1f2ee';
    c.fillRect(-512, -512, 1024, 512);
    c.fillStyle = '#e8892b';
    c.fillRect(-512, -4, 1024, 7);
    for (let i = 1; i <= 9; i++) for (const s of sides) {
      const y = -s * i * 5 * degree, ink = s > 0 ? '#1a1b1d' : '#ecdc4a', whole = i % 2 === 0;
      c.fillStyle = ink;
      c.fillRect(s > 0 ? -108 : 34, y - 2.5, whole ? 76 : 46, 5);
      if (whole) write(c, i * 5, s > 0 ? 72 : -74, y, 50, ink);
    }
    c.fillStyle = '#1a1b1d';
    c.fillRect(-10, -44 * degree, 20, 41 * degree);
  });
// Compass and outside temperature on one orange display.
const ink = '#241103';
function compassFace(c, { heading, degrees }) {
  const R = 256;
  c.save();
  c.fillStyle = '#0b0c0e';
  c.fillRect(0, 0, 2 * R, 2 * R);
  c.translate(R, R);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  write(c, 'COMPASS', 0, -184, 34, orange);
  write(c, 'THERMOMETER', 0, 203, 28, orange);
  c.beginPath();
  c.arc(0, 0, 236, 0, 2 * PI);
  c.clip();
  c.beginPath();
  c.rect(-R, -156, 2 * R, 332);
  c.clip();
  const back = c.createRadialGradient(0, 0, 30, 0, 0, 250);
  back.addColorStop(0, '#ff9a2e');
  back.addColorStop(1, '#e9740c');
  c.fillStyle = back;
  c.fillRect(-R, -R, 2 * R, 2 * R);
  // The card runs past the mark in the middle, a quarter turn to each side.
  const place = (to) => ((((to - heading + 180) % 360) + 360) % 360 - 180) * 1.92;
  for (let to = 0; to < 360; to += 15) {
    const x = place(to);
    if (abs(x) > 205) continue;
    c.fillStyle = ink;
    c.fillRect(x - 3, -52, 6, to % 45 ? 20 : 34);
    if (to % 90 === 0) write(c, 'NESW'[to / 90], x, -104, 62, ink);
    else if (to % 45 === 0) c.fillRect(x - 44, -108, 88, 6);
  }
  c.fillStyle = ink;
  c.fillRect(-9, -12, 18, 38);
  c.beginPath();
  for (const [x, y] of [[0, -24], [20, 0], [-20, 0]]) c.lineTo(x, y);
  c.fill();
  c.fillRect(-R, 46, 2 * R, 8);
  // A thermometer, the car and the temperature outside.
  c.lineWidth = 7;
  c.strokeStyle = ink;
  c.beginPath();
  c.moveTo(-178, 76);
  c.lineTo(-178, 112);
  c.stroke();
  c.beginPath();
  c.arc(-178, 122, 12, 0, 2 * PI);
  c.fill();
  c.lineWidth = 6;
  c.lineJoin = 'round';
  c.beginPath();
  for (const [x, y] of [[-142, 134], [-150, 112], [-120, 104], [-104, 80], [-58, 80], [-42, 106], [-26, 112], [-32, 134]]) c.lineTo(x, y);
  c.closePath();
  c.stroke();
  digits(c, String(degrees), 62, 112, 74, ink);
  write(c, '°C', 152, 112, 58, ink);
  c.restore();
}
const clockFace = (c, hour) => {
  const minutes = Math.floor(hour * 60 + 0.01) % 1440;
  c.fillStyle = '#0d0605';
  c.fillRect(0, 0, 256, 112);
  digits(c, String(Math.floor(minutes / 60)).padStart(2), 74, 56, 62, '#ffa62b');
  digits(c, String(minutes % 60).padStart(2, '0'), 184, 56, 62, '#ffa62b');
};
// What the sensor under the bumper reads: warmest in mid-afternoon, colder in
// the rain, in the hills and in the snow, and hot in the eastern desert.
export function outside(w, { x = 0, y = 0, z = 0 }) {
  const day = cos((((w?.hour ?? 14) - 15) * PI) / 12), desert = smooth((x - 1700) / 900) * (1 - snowCover(x, z));
  return 20 + 6 * day + desert * (10 + 5 * day) - 4 * (w?.rain ?? 0) - 0.0065 * y - 24 * snowCover(x, z);
}
// How far a car is nose up and right side down, in radians.
const world = new T.Vector3(), back = new T.Quaternion();
export function tilt(vehicle) {
  world.set(0, 1, 0).applyQuaternion(back.copy(vehicle.quaternion).invert());
  return { nose: atan2(world.x, world.y), side: atan2(-world.z, world.y) };
}

// ---- Dashboard ----
// Section of the dash from the windscreen down: in front of the passenger with
// the shelf, beside the instruments, and hollow behind them.
const shelf = [[0.8, 1.176], [0.72, 1.194], [0.6, 1.2], [0.535, 1.186], [0.512, 1.162], [0.518, 1.136], [0.56, 1.116], [0.566, 1.072], [0.532, 1.046], [0.487, 1.03], [0.472, 1], [0.472, 0.958], [0.482, 0.942]];
const plain = [[0.8, 1.176], [0.72, 1.194], [0.62, 1.199], [0.56, 1.186], [0.53, 1.166], [0.515, 1.14], [0.507, 1.11], [0.502, 1.08], [0.497, 1.05], [0.492, 1.03], [0.486, 1], [0.486, 0.958], [0.492, 0.942]];
const hollow = [[0.8, 1.176], [0.75, 1.188], [0.7, 1.184], [0.68, 1.17], [0.67, 1.15], [0.66, 1.12], [0.655, 1.08], [0.65, 1.03], [0.61, 1.012], [0.53, 1.006], [0.488, 0.998], [0.486, 0.958], [0.492, 0.942]];
const columns = [[-0.785, shelf], [-0.6, shelf], [-0.4, shelf], [-0.2, shelf], [-0.15, shelf], [-0.13, plain], [0.17, plain], [0.182, plain], [0.194, hollow], [0.4, hollow], [0.606, hollow], [0.618, plain], [0.7, plain], [0.785, plain]];
const knee = [[0.487, 0.936], [0.484, 0.87], [0.498, 0.8], [0.54, 0.764], [0.68, 0.75]];

function vent(f, u, v, w, h, count = 4) {
  f.box(u, v, -0.004, w, h, 0.012, black);
  f.loop(u, v, 0.003, w, h, 0.0035, lower);
  for (let i = 0; i < count; i++) f.box(u, v + h * ((i + 0.5) / count - 0.5), 0.004, w * 0.93, 0.0045, 0.012, 0x3a3835);
  f.box(u, v, 0.012, 0.02, 0.012, 0.008, grip);
}
// Hood around a group of instruments: an arch drawn out towards the windscreen.
function hood(f, half, low, high, near, away, color, thick = 0.012) {
  const arch = (t, grow = 0) => [-(half + grow) * round(cos(PI * t), 0.34), low + (high + grow - low) * round(sin(PI * t), 0.42)];
  sheet(f.b, 32, 5, (u, v) => { const [x, y] = arch(u, thick); return f.at(x, y - 0.012 * v * v, mix(near, away, v)); }, [0, 1, 0], color);
  sheet(f.b, 32, 1, (u, v) => { const [x, y] = arch(u); return f.at(x, y, mix(near, -0.02, v)); }, [0, -1, 0], black);
  sheet(f.b, 32, 1, (u, v) => { const [x, y] = arch(u); return f.at(x * v, mix(low, y, v), -0.004); }, f.out, black);
  sweep(f.b, line(32, (t) => f.at(...arch(t, thick / 2), near)), slab(thick + 0.002, thick, thick * 0.42), color);
}

function dashboard(b, map, inside) {
  const steps = columns.length - 1;
  sheet(b, steps, shelf.length - 1, (u, v, i, j) => [...columns[i][1][j], columns[i][0]], [-1, 0.6, 0], plastic);
  sheet(b, 12, knee.length - 1, (u, v, i, j) => [...knee[j], mix(-0.785, 0.785, u)], [-1, 0, 0], lower);
  b.box(0.488, 0.939, 0, 0.012, 0.006, 1.55, black);
  // Rail in front of the passenger, with the name of the car.
  const rail = [[0.545, 1.176, -0.735], [0.496, 1.17, -0.7], [0.478, 1.166, -0.64], [0.474, 1.165, -0.45], [0.478, 1.166, -0.25], [0.496, 1.17, -0.195], [0.545, 1.176, -0.165]];
  sweep(b, rail, line(11, (t) => [0.0175 * cos(2 * PI * t * (11 / 12)), 0.0135 * sin(2 * PI * t * (11 / 12))]), plastic);
  const wide = frame(b, 0.4575, 1.1665, -0.3, 0.3);
  wide.face(0, 0, 0, 0.1, 0.0125, map('unit-road-pajero-rail', 512, 64, (c) => { c.textAlign = 'center'; c.textBaseline = 'middle'; write(c, 'P A J E R O', 256, 35, 54, '#3b3733'); }));
  // Glovebox lid and its latch.
  const box = frame(b, 0.479, 0.862, -0.44, 0);
  box.loop(0, -0.008, 0.002, 0.53, 0.112, 0.0022, black, 0, 0.16);
  box.box(0, 0.03, 0.003, 0.1, 0.034, 0.012, black);
  box.box(0, 0.034, 0.01, 0.066, 0.014, 0.008, 0x35363a);
  // Outlets at both ends.
  for (const s of sides) {
    const end = frame(b, 0.5, 1.062, s * 0.705, 0.14);
    end.box(0, 0, -0.034, 0.128, 0.09, 0.055, plastic);
    vent(end, 0, 0, 0.1, 0.064);
    b.box(0.6, 1.208, s * 0.69, 0.05, 0.004, 0.1, black);
    for (let i = 0; i < 6; i++) frame(b, 0.486, 0.86, s * 0.725, 0).box(0, i * 0.013 - 0.04, 0.002, 0.075, 0.004, 0.006, 0x4a4540);
  }
  centre(b, map, inside);
  // Instruments and the switches beside them.
  const c = frame(b, ...cluster);
  hood(c, 0.205, -0.088, 0.108, 0.075, -0.1, plastic);
  c.dial(-0.11, 0.004, 0.002, 0.058, scale(map, 'speed', topSpeed, 20, 2, 'km/h'));
  c.dial(0.11, 0.004, 0.002, 0.058, scale(map, 'revs', topRev, 1, 2, '×1000 r/min', 6));
  for (const s of sides) c.ring(s * 0.11, 0.004, 0.003, 0.0595, 0.0018, 0x3f4145, metal);
  c.box(0, 0.004, 0, 0.07, 0.116, 0.004, 0x050607);
  const keys = frame(b, 0.498, 1.115, 0.176, 0.35);
  keys.box(0, 0, 0.002, 0.04, 0.075, 0.016, black);
  keys.box(0, 0.018, 0.012, 0.028, 0.017, 0.006, 0x2b2c30);
  keys.box(0, -0.012, 0.012, 0.028, 0.019, 0.007, 0xd83a22);
  for (const [u, v] of [[0.21, 0.92], [0.255, 0.92], [0.6, 0.92]]) {
    b.box(0.485, v, u, 0.008, 0.032, 0.026, black);
    b.box(0.48, v, u, 0.005, 0.016, 0.016, 0x3b3c40);
  }
  // Steering column with both stalks.
  sweep(b, [[0.4, 1.022, driver], [0.52, 0.985, driver], [0.64, 0.94, driver]], slab(0.1, 0.085, 0.028), lower);
  for (const s of sides) {
    b.bar([0.42, 1.03, driver + s * 0.045], [0.41, 1.055, driver + s * 0.15], 0.0058, black, 0, 8);
    b.bar([0.41, 1.055, driver + s * 0.148], [0.408, 1.059, driver + s * 0.182], 0.0095, black, 0, 10);
  }
  b.cylinder(0.43, 1.0, driver - 0.056, 0.012, 0.012, silver, metal, 1, 16, PI / 2);
  if (inside) return;
  steering(frame(b, ...column));
}

function centre(b, map, inside) {
  const f = frame(b, ...stack);
  sweep(b, [f.at(0, -0.3, -0.045), f.at(0, 0.165, -0.045)], slab(0.29, 0.09, 0.016), plastic);
  // Two outlets with the clock between them, then the air slides.
  for (const s of sides) {
    vent(f, s * 0.088, 0.117, 0.098, 0.058);
    f.box(s * 0.086, 0.071, 0.001, 0.07, 0.007, 0.006, black);
    f.box(s * 0.112, 0.071, 0.006, 0.011, 0.014, 0.01, grip);
  }
  // The clock sits in a sloping recess above its three buttons.
  f.box(0, 0.117, 0, 0.07, 0.06, 0.012, 0x4b4a49);
  f.box(0, 0.122, 0.0045, 0.054, 0.032, 0.004, 0x1a1b1d);
  f.loop(0, 0.122, 0.007, 0.054, 0.032, 0.0022, 0x5d5b59, 0, 0.24);
  f.box(0, 0.123, 0.006, 0.045, 0.021, 0.003, black);
  if (!inside) f.face(0, 0.123, 0.0082, 0.041, 0.018, face(map, 'clock', 256, 112, (c) => clockFace(c, 10.5)));
  for (const u of [-0.0235, -0.0035, 0.0165]) f.box(u - 0.002, 0.0965, 0.0065, 0.0085, 0.0035, 0.003, 0x232426);
  if (inside) f.face(0.002, 0.0965, 0.0066, 0.058, 0.0062, map('unit-road-pajero-clock', 512, 56, (c) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const [x, n] of [[112, 'H'], [288, 'M'], [462, 'SET']]) write(c, n, x, 30, 46, '#d9d8d3');
  }));
  f.loop(0, 0.099, 0.0015, 0.272, 0.104, 0.0024, lower);
  // Shared surround of the air conditioning and the radio.
  f.loop(0, -0.05, 0.002, 0.262, 0.178, 0.004, lower, 0, 0.22);
  f.box(0, -0.05, 0.0005, 0.256, 0.172, 0.004, lower);
  f.box(0, 0.003, 0.004, 0.232, 0.056, 0.012, black);
  f.face(-0.025, 0.004, 0.0105, 0.064, 0.038, face(map, 'climate', 256, 152, (c) => {
    write(c, 'AUTO', 58, 34, 26, '#14301f');
    write(c, '22.0°', 128, 88, 74, '#14301f');
  }, '#86b58d'));
  for (const [u, v, w, h] of [[-0.1, 0.018, 0.02, 0.012], [-0.1, 0.003, 0.02, 0.012], [-0.1, -0.013, 0.02, 0.012], [-0.075, 0.003, 0.016, 0.042], [0.022, 0.013, 0.018, 0.017], [0.022, -0.008, 0.018, 0.017], [0.045, 0.003, 0.018, 0.036]])
    f.box(u, v, 0.011, w, h, 0.004, 0x303237);
  f.disc(0.086, 0.002, 0.016, 0.0205, 0.018, 0x2b2c30);
  f.disc(0.086, 0.002, 0.026, 0.0165, 0.004, 0x3b3d42);
  f.box(0.086, 0.012, 0.0285, 0.0025, 0.01, 0.001, 0xf2f2ec, lit);
  // Radio, two units high.
  f.box(0, -0.083, 0.004, 0.2, 0.092, 0.012, black);
  f.box(0, -0.047, 0.011, 0.15, 0.007, 0.002, 0x000000);
  f.box(0.012, -0.071, 0.0105, 0.12, 0.024, 0.002, 0x07130f);
  if (!inside) f.face(0.012, -0.071, 0.012, 0.116, 0.022, radio(map, 0));
  for (let i = 0; i < 6; i++) f.box(-0.042 + i * 0.0215, -0.096, 0.012, 0.0185, 0.009, 0.005, 0x3a3c41);
  for (let i = 0; i < 4; i++) f.box(-0.042 + i * 0.0215, -0.113, 0.012, 0.0185, 0.009, 0.005, 0x2f3136);
  f.disc(0.076, -0.108, 0.017, 0.0145, 0.016, 0x3b3d42);
  f.ring(0.076, -0.108, 0.024, 0.0125, 0.0012, silver, metal);
  f.disc(-0.08, -0.076, 0.015, 0.0125, 0.013, 0x3b3d42);
  // Ribbed panel, socket and the open pocket at the foot.
  f.box(0, -0.185, 0.001, 0.24, 0.066, 0.006, lower);
  for (const s of sides) for (let i = 0; i < 5; i++) f.box(s * 0.055, -0.162 - i * 0.0115, 0.005, 0.096, 0.004, 0.004, 0x4f4a45);
  f.box(0, -0.25, 0.001, 0.22, 0.045, 0.006, black);
  f.disc(0.06, -0.25, 0.008, 0.013, 0.014, 0x33353a);
  // Pod with the three round instruments under a deep hood.
  const p = frame(b, ...pod);
  hood(p, 0.166, -0.052, 0.058, 0.055, -0.12, 0x37373a, 0.017);
  p.pad(0, -0.066, 0.012, 0.376, 0.03, 0.12, plastic);
  p.box(0, -0.055, -0.03, 0.34, 0.022, 0.11, plastic);
  // Altimeter, with its setting knob.
  p.dial(-spread, 0, 0.002, round3, altimeterFace(map));
  p.ring(-spread, 0, 0.003, round3 + 0.0012, 0.0024, 0x55585b, metal);
  p.bar([-spread + 0.037, -0.03, 0], [-spread + 0.037, -0.03, 0.01], 0.0032, black);
  b.ball(...p.at(-spread + 0.037, -0.03, 0.014), 0.0068, 0.0068, 0.0068, 0x08090a, metal);
  // Inclinometer: only the ring. The ball inside it moves.
  b.shape(new T.RingGeometry(window3, round3, 56, 1), ...p.at(0, 0, 0.002), 1, 1, 1, 0xffffff, lit, tiltRing(map), p.turn);
  p.ring(0, 0, 0.003, round3 + 0.0012, 0.0024, 0x2c2e31, metal);
  p.ring(0, 0, 0.0025, window3, 0.0011, 0x6f7376, metal);
  // Compass and thermometer in a bright bevel, and the two buttons.
  p.ring(spread, 0, 0.002, round3 - 0.0006, 0.0034, 0x9ea3a6, metal);
  p.disc(spread - 0.0515, -0.036, 0.002, 0.0048, 0.008, 0x0a0b0c, metal);
  p.disc(spread + 0.047, -0.036, 0.002, 0.0048, 0.008, 0x0a0b0c, metal);
  if (inside) p.face(spread + 0.047, -0.036, 0.0064, 0.0062, 0.0062, map('unit-road-pajero-reset', 64, 64, (c) => { c.textAlign = 'center'; c.textBaseline = 'middle'; write(c, 'S', 32, 35, 58, '#ffd36a'); }));
  if (inside) return;
  p.dial(spread, 0, 0.0025, round3 - 0.003, map('pajero-compass', 512, 512, (c) => compassFace(c, { heading: 0, degrees: 22 })));
  b.shape(tiltBall(16), ...p.at(0, 0, ballDepth), 1, 1, 1, 0xffffff, lit, ballFace(map), p.turn);
  needle(p, -spread, 0);
}
// Radius of the three instruments, the window over the ball and how far apart
// they are. The ball is larger than its window, so that it bulges out of it.
const round3 = 0.0405, window3 = 0.0295, spread = 0.104, ballSize = 0.0392, ballDepth = -0.0252;
const tiltBall = (n) => new T.SphereGeometry(ballSize, n, n, 0, PI);
// The needle: red towards the reading, with a short dark tail. It points to the
// left at sea level.
function needle(f, u, v) {
  const half = (tip, color) => {
    const corners = [[u, v + 0.0036], [u + tip, v], [u, v - 0.0036], [u + tip, v]];
    sheet(f.b, 1, 1, (s, t, i, j) => f.at(...corners[i + 2 * j], 0.0052), f.out, color, lit);
  };
  half(-0.0255, 0xff3d18);
  half(0.0135, 0x33363a);
  f.disc(u, v, 0.0045, 0.0026, 0.004, 0x1b1d1f, lit, 20);
}
const radio = (map, station) => {
  const text = ['CD', 'FM 89.7', 'FM 96.4', 'FM 103.2'][station] ?? 'CD';
  return face(map, 'radio-' + text, 512, 100, (c) => write(c, text, 256, 54, 72, '#ff9d3c'), '#120b06');
};

// Four spokes and the wide square boss of the early airbags.
function steering(f) {
  const { b, at } = f, r = 0.19;
  sweep(b, line(56, (t) => at(r * cos(2 * PI * t), r * sin(2 * PI * t), 0)), tubeSection(0.014, 10), grip);
  for (const [a, wide] of [[0.13, 0.044], [PI - 0.13, 0.044], [-PI * 0.32, 0.036], [-PI * 0.68, 0.036]])
    sweep(b, line(5, (t) => { const q = mix(0.05, r - 0.002, t); return at(q * cos(a), q * sin(a), 0.004 * (1 - t)); }), slab(0.018, wide, 0.007), grip);
  f.pad(0, -0.006, 0.012, 0.225, 0.152, 0.062, 0x6d665e);
  f.pad(0, -0.004, 0.02, 0.198, 0.126, 0.062, 0x787168);
  for (const s of sides) {
    f.pad(s * 0.134, 0.02, 0.012, 0.042, 0.024, 0.022, silver, 0);
    f.box(s * 0.134, 0.02, 0.024, 0.026, 0.009, 0.003, 0x5b5d60);
  }
  for (let i = 0; i < 3; i++) {
    const a = PI / 2 + (i * 2 * PI) / 3, side = (k) => [0.0104 * cos(a + (k * PI) / 6), 0.0104 * sin(a + (k * PI) / 6)];
    const pts = [[0, 0], side(-1), [0.018 * cos(a), 0.018 * sin(a)], side(1)];
    sheet(b, 1, 1, (u, v) => at(...(v ? (u ? pts[2] : pts[3]) : u ? pts[1] : pts[0]).map((n, k) => n + (k ? 0.012 : 0)), 0.0516), f.out, 0x534d47);
  }
}

// ---- Seats, doors and floor ----
function chair(b, x, z, y = 0.85) {
  const w = 0.5, lean = 0.22, h = 0.62;
  b.box(x, 0.7, z, 0.4, 0.16, 0.38, dark);
  pad(b, x, y, z, 0.52, 0.17, w, velour, 0.08);
  const foot = [x - 0.225, y + 0.05], up = [-sin(lean), cos(lean)];
  const back = (v, d) => [foot[0] + up[0] * v + cos(lean) * d, foot[1] + up[1] * v + sin(lean) * d];
  pad(b, ...back(h / 2, 0), z, 0.14, h * 1.04, w * 0.96, velour, lean);
  pad(b, ...back(h + 0.115, 0.01), z, 0.105, 0.17, 0.29, velour, lean);
  for (const s of sides) {
    pad(b, ...back(h * 0.42, 0.045), z + s * w * 0.42, 0.13, h * 0.74, 0.1, velour, lean);
    pad(b, x + 0.02, y + 0.035, z + s * w * 0.43, 0.46, 0.15, 0.09, velour, 0.08);
    b.bar([...back(h - 0.02, 0), z + s * 0.065], [...back(h + 0.07, 0), z + s * 0.065], 0.007, silver, metal);
  }
  const across = (u) => z + (u - 0.5) * w * 0.68, facing = [cos(lean), sin(lean), 0];
  pleats(b, 4, 6, (u, v) => [...back(mix(0.07, 0.56, v), 0.0715), across(u)], facing, 0.008, insert);
  pleats(b, 4, 6, (u, v) => [mix(x - 0.17, x + 0.21, v), y + 0.0815 + 0.034 * v, across(u)], [0, 1, 0], 0.009, insert);
  // Folding armrest on the inner side.
  pad(b, x - 0.08, 1.05, z - sign(z) * 0.285, 0.3, 0.055, 0.065, velour);
}

export function pajeroInterior(b, inside, map, nets) {
  // Carpet, tunnel, bulkhead and footwells.
  b.box(-0.72, 0.6, 0, 3, 0.016, 1.61, carpet);
  b.surface(8, 1, (u, v) => [mix(0.6, 0.84, v), mix(0.605, 0.86, v), (2 * u - 1) * 0.805], carpet);
  b.box(0.85, 0.9, 0, 0.012, 0.62, 1.52, black);
  for (const s of sides) {
    b.box(0.81, 0.86, s * 0.785, 0.14, 0.6, 0.014, dark);
    b.box(0.12, 0.612, s * 0.42, 0.5, 0.012, 0.44, 0x241c1d);
    // Lining over the rear wheels and the tail.
    b.box(-1.36, 0.73, s * 0.665, 1, 0.3, 0.23, lower);
  }
  dashboard(b, map, inside);
  // Console: shift gate, transfer lever, handbrake and the padded box.
  sweep(b, [[0.52, 0.7, 0], [0.12, 0.69, 0], [-0.36, 0.69, 0]], slab(0.27, 0.18, 0.03), lower);
  const plate = [0.24, 0.784, -0.045];
  b.box(...plate, 0.24, 0.012, 0.125, black);
  b.box(plate[0], 0.79, plate[2] - 0.012, 0.18, 0.006, 0.02, 0x050506);
  sweep(b, line(28, (t) => [plate[0] + 0.12 * round(cos(2 * PI * t), 0.3), 0.791, plate[2] + 0.063 * round(sin(2 * PI * t), 0.3)]), tubeSection(0.006, 6), plastic);
  b.shape(new T.PlaneGeometry(1, 1), plate[0], 0.7915, plate[2] + 0.034, 0.028, 0.17, 1, 0xffffff, lit, face(map, 'gate', 64, 400, (c) => 'PRND2L'.split('').forEach((n, i) => write(c, n, 32, 38 + i * 65, 44, n === 'D' ? '#5dff8f' : '#e9ebe6'))), -PI / 2, -PI / 2);
  const grab = [0.215, 0.985, plate[2] - 0.012];
  b.bar([0.235, 0.785, grab[2]], [0.217, 0.95, grab[2]], 0.0135, 0xaeb3b5, metal, 14);
  pad(b, grab[0], grab[1], grab[2] - 0.004, 0.062, 0.052, 0.112, grip, -0.12);
  pad(b, 0.222, 0.94, grab[2], 0.052, 0.07, 0.05, grip, -0.1);
  b.cylinder(grab[0], grab[1] + 0.004, grab[2] + 0.055, 0.0095, 0.014, silver, metal, 1, 16, PI / 2);
  // Transfer lever in its ribbed boot.
  for (let i = 0; i < 6; i++) b.cylinder(0.2 - i * 0.004, 0.785 + i * 0.013, 0.072, 0.052 - i * 0.0062, 0.0125, i % 2 ? 0x17181b : 0x232428, 0, 0.9, 24);
  b.bar([0.18, 0.84, 0.072], [0.158, 0.915, 0.072], 0.009, 0x26272b, 0, 10);
  pad(b, 0.155, 0.94, 0.072, 0.042, 0.066, 0.044, black, 0.2);
  b.box(0.147, 0.974, 0.072, 0.022, 0.003, 0.026, 0xdfe2de);
  b.bar([0.02, 0.78, 0.095], [-0.1, 0.845, 0.095], 0.013, black, 0, 10);
  b.bar([-0.1, 0.845, 0.095], [-0.2, 0.89, 0.095], 0.019, grip, 0, 12);
  pad(b, -0.17, 0.855, -0.03, 0.36, 0.17, 0.19, plastic);
  b.box(-0.17, 0.875, -0.03, 0.362, 0.004, 0.192, black);
  // Pedals.
  for (const [dz, w, h] of [[-0.06, 0.13, 0.06], [0.1, 0.055, 0.15]]) {
    b.bar([0.8, 0.93, driver + dz], [0.645, 0.79, driver + dz], 0.009, 0x4d5052, metal);
    b.box(0.635, 0.775, driver + dz, 0.014, h, w, black, 0, '', null, 0, 0, -0.55);
  }
  for (const s of sides) chair(b, -0.02, s * 0.4);
  // Second row and the load space.
  b.box(-0.98, 0.7, 0, 0.4, 0.16, 1.2, dark);
  pad(b, -0.96, 0.85, 0, 0.5, 0.18, 1.3, velour, 0.06);
  for (const s of sides) {
    pad(b, -1.225, 1.12, s * 0.33, 0.13, 0.6, 0.635, velour, 0.2);
    pad(b, -1.315, 1.46, s * 0.36, 0.095, 0.15, 0.27, velour, 0.2);
    pleats(b, 6, 5, (u, v) => [mix(-1.118, -1.201, v), mix(0.93, 1.34, v), s * 0.33 + (u - 0.5) * 0.52], [1, 0.2, 0], 0.008, insert);
  }
  pleats(b, 12, 5, (u, v) => [mix(-1.12, -0.76, v), 0.938 + 0.022 * v, (u - 0.5) * 1.18], [0, 1, 0], 0.008, insert);
  b.box(-1.75, 0.69, 0, 0.9, 0.02, 1.1, carpet);
  doors(b, nets);
  if (!inside) return;
  // Sun visors, lamp and the grips on the pillars.
  for (const s of sides) {
    b.box(0.24, 1.762, s * 0.36, 0.17, 0.012, 0.36, 0x9a948b, 0, '', null, 0, 0, -0.1);
    sweep(b, [[1.62, -0.022], [1.58, -0.055], [1.4, -0.062], [1.0, -0.062], [0.82, -0.055], [0.78, -0.022]].map(([u, d]) => nets.screen.at(u, s * 2.9, d)), tubeSection(0.0115, 8), plastic);
  }
  b.box(0.08, 1.8, 0, 0.13, 0.025, 0.16, 0x9a948b);
  b.box(0.08, 1.786, 0, 0.08, 0.004, 0.1, 0xf1ecd9, lit);
}

// Door trim on the panels of the body.
function doors(b, { cabin, tailgate }) {
  for (const s of sides) {
    const strip = (from, to, color, d = -0.03, rows = [0, 6]) => cabin.patch(b, 26, 4, [...rows, from * s, to * s], color, 0, { d, inside: true });
    strip(4.96, 5.6, plastic);
    strip(5.55, 6.5, insert);
    strip(6.45, 7.75, lower);
    // Loudspeaker low in the front door.
    cabin.panel(b, 28, 1, (t, k) => [0.34 + 0.08 * k * cos(2 * PI * t), s * (6.95 + 0.215 * k * sin(2 * PI * t))], black, 0, { d: -0.034, inside: true });
    const right = s > 0;
    for (const [x, long, front] of [[0.2, 0.52, true], [-0.82, 0.42, false]]) {
      const z = s * 0.755;
      pad(b, x, 0.985, z, long, 0.06, 0.09, plastic);
      b.box(x + long * 0.42, 1.085, s * 0.779, 0.09, 0.036, 0.014, black);
      b.bar([x + long * 0.35, 1.086, s * 0.768], [x + long * 0.49, 1.086, s * 0.768], 0.008, silver, metal, 8);
      b.box(x, 0.72, s * 0.783, long * 0.95, 0.12, 0.03, lower);
      // Window switches: a full set beside the driver.
      b.box(x + 0.08, 1.015, z, front && right ? 0.19 : 0.07, 0.008, 0.062, black);
      for (let i = 0; i < (front && right ? 4 : 1); i++) b.box(x + 0.02 + i * 0.042, 1.021, z, 0.026, 0.008, 0.036, 0x4c4e53);
    }
  }
  tailgate.patch(b, 8, 12, [2, 4.6, -3, 3], lower, 0, { d: -0.03, inside: true });
}
export function pajeroPanel(root, cabin, station, { Batch, map, display, readout, mount, wheelAngle }) {
  const place = ([x, y, z, rake]) => mount(root, x, y - belt, z, rake);
  const board = place(cluster), b = new Batch();
  const hands = [-0.11, 0.11].map((x) => {
    const f = frame(b);
    f.box(0, 0.018, 0.006, 0.0032, 0.062, 0.0014, 0xff5a2c, lit);
    f.disc(0, 0, 0.006, 0.0085, 0.006, 0x17181a);
    return b.build(board, x, 0.004, 0);
  });
  const readings = new T.Group();
  readings.rotation.y = PI / 2;
  board.add(readings);
  // Drive indicator: the four wheels, the transfer and the selected gear.
  const drive = display(readings, -0.0035, 0.004, 0, 0.064, 0.108, 192, 324, (g, { gear, warn }) => {
    g.fillStyle = '#07090a';
    g.fillRect(0, 0, 192, 324);
    g.fillStyle = '#5dff8f';
    for (const y of [40, 122]) {
      for (const x of [44, 126]) g.fillRect(x, y - 16, 22, 34);
      g.fillRect(66, y - 3, 60, 6);
    }
    g.fillRect(93, 40, 6, 82);
    readout(g, '4WD', 96, 172, 30, '#5dff8f');
    readout(g, gear, 96, 236, 84, '#ffb347');
    g.fillStyle = warn ? '#ff2a20' : '#4a1512';
    for (const x of [24, 130]) g.fillRect(x, 292, 38, 20);
  });
  const set = new Batch();
  frame(set).face(0.012, -0.071, 0.0125, 0.116, 0.022, radio(map, station));
  set.build(place(stack));
  const hoop = new Batch();
  steering(frame(hoop));
  const wheel = hoop.build(place(column));
  // The instruments of the pod: a needle, a ball and a display that follow the car.
  const vehicle = root.parent, upper = place(pod), pointer = new T.Group(), floating = new T.Group();
  pointer.position.set(-spread, 0, 0);
  floating.position.set(0, 0, ballDepth);
  upper.add(pointer, floating);
  pointer.name = 'altimeter';
  floating.name = 'inclinometer';
  const lozenge = new Batch(), ball = new Batch();
  needle(frame(lozenge), 0, 0);
  lozenge.build(pointer);
  ball.shape(tiltBall(40), 0, 0, 0, 1, 1, 1, 0xffffff, lit, ballFace(map));
  ball.build(floating);
  const glass = picture(256, 256, (c) => {
    // The fixed mark in front of the ball, and the light on the glass.
    c.translate(128, 128);
    c.fillStyle = '#ff6a1c';
    c.beginPath();
    for (const [x, y] of [[0, -13], [15, 0], [0, 13], [-15, 0]]) c.lineTo(x, y);
    c.fill();
    for (const s of sides) c.fillRect(s * 104 - 18, -3, 36, 6);
    const shine = c.createLinearGradient(-70, -90, 10, 20);
    shine.addColorStop(0, '#ffffff66');
    shine.addColorStop(1, '#ffffff00');
    c.fillStyle = shine;
    c.beginPath();
    c.ellipse(-34, -46, 66, 44, -0.6, 0, 2 * PI);
    c.fill();
  });
  glass.material.transparent = true;
  glass.material.depthWrite = false;
  upper.add(glass.mesh(new T.CircleGeometry(window3, 40), 0, 0, 0.0148));
  const compass = picture(512, 512), clock = picture(256, 112);
  upper.add(compass.mesh(new T.CircleGeometry(round3 - 0.003, 48), spread, 0, 0.0025, 'compass'));
  const middle = place(stack);
  middle.add(clock.mesh(new T.PlaneGeometry(0.041, 0.018), 0, 0.123, 0.0082, 'clock'));
  const sway = { nose: 0, side: 0, nose1: 0, side1: 0 }, push = { nose: 0, side: 0 };
  let climb, before, warmth, shown, minute;
  function surroundings(car, dt, w) {
    const step = min(0.05, max(0, dt || 0)), now = tilt(vehicle), v = car.v || 0;
    // The liquid also feels the engine, the brakes and the bends: speeding up
    // reads as a climb and a right-hand bend as a lean to the left.
    if (step > 0) {
      const turn = before ? atan2(sin(car.a - before.a), cos(car.a - before.a)) / dt : 0;
      const felt = { nose: before ? (v - before.v) / dt : 0, side: -v * turn };
      for (const k of ['nose', 'side']) push[k] += (max(-0.24, min(0.24, 0.045 * felt[k])) - push[k]) * (1 - Math.exp(-step * 6));
      before = { v, a: car.a };
    }
    for (const k of ['nose', 'side']) now[k] += push[k];
    // The ball floats in oil: it lags, swings past and settles.
    for (const k of ['nose', 'side']) for (let i = 0; i < 4; i++) {
      sway[k + '1'] += (150 * (now[k] - sway[k]) - 11 * sway[k + '1']) * (step / 4);
      sway[k] = max(-0.78, min(0.78, sway[k] + sway[k + '1'] * (step / 4)));
    }
    floating.rotation.set(-sway.nose, 0, sway.side);
    const above = (car.y ?? 0) - sea, air = outside(w, car);
    climb = climb === undefined ? above : climb + (above - climb) * (1 - Math.exp(-step * 5));
    warmth = warmth === undefined ? air : warmth + (air - warmth) * (1 - Math.exp(-step * 0.5));
    pointer.rotation.z = (-2 * PI * climb) / fullTurn;
    const heading = (((Math.round((car.a * 180) / PI) + 90) % 360) + 360) % 360, degrees = Math.round(warmth);
    if (shown !== heading + ':' + degrees) {
      shown = heading + ':' + degrees;
      compass.draw((c) => compassFace(c, { heading, degrees }));
    }
    const hour = w?.hour ?? 10.5, next = Math.floor(hour * 60 + 0.01);
    if (minute !== next) {
      minute = next;
      clock.draw((c) => clockFace(c, hour));
    }
  }
  let last, serial = 0;
  return {
    update(car, dt, day, w) {
      surroundings(car, dt, w);
      const { speed, rpm, gear } = instruments(car);
      hands[0].rotation.z = sweepAngle * (0.5 - min(1, speed / topSpeed));
      hands[1].rotation.z = sweepAngle * (0.5 - min(1, rpm / 1000 / topRev));
      wheel.rotation.z = wheelAngle(car);
      const label = gearText(gear), warn = abs(car.v) < 0.1 || (car.damage ?? 0) > 0.5, state = label + warn;
      if (state === last) return;
      last = state;
      drive.update({ gear: label, warn }, (serial += 2));
    },
    dispose() {
      for (const o of [drive, glass, compass, clock]) o.dispose();
    },
  };
}
// A small canvas that is drawn again when its reading changes.
function picture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = new T.CanvasTexture(canvas), material = new T.MeshBasicMaterial({ map: texture }), c = canvas.getContext('2d');
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  paint?.(c);
  return {
    material,
    draw(next) {
      next(c);
      texture.needsUpdate = true;
    },
    mesh(geometry, x, y, z, name = '') {
      const mesh = new T.Mesh(geometry, material);
      mesh.name = name;
      mesh.position.set(x, y, z);
      return mesh;
    },
    dispose() {
      texture.dispose();
      material.dispose();
    },
  };
}
