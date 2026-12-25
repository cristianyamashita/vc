// Inside the Beetle: the pressed steel dash in the colour of the car with its
// one round instrument, black vinyl seats, door cards and the long gear lever.
import * as T from 'three';
import { cabin, hood } from './beetle.js';
import { instruments } from './drivetrain.js';
import { mix, line, pad, pleats, sweep, slab, tubeSection } from './skins.js';

const { PI, sin, cos, abs } = Math;
const sides = [-1, 1], lit = 1, paint = 2, metal = 3;
const vinyl = 0x232224, black = 0x111113, carpet = 0x1c1a19, chrome = 0xe6e8e8, ivory = 0xf0ead8;
const seatX = 0.02;

function seat(b, x, z, w, rear) {
  const y = rear ? 0.6 : 0.565, h = rear ? 0.45 : 0.56, lean = rear ? 0.3 : 0.24, long = rear ? 0.46 : 0.5;
  pad(b, x, y, z, long, 0.17, w, vinyl, 0.06);
  const bx = x - long * 0.45, up = [-sin(lean), cos(lean)];
  const back = (u, v, d) => [bx + up[0] * v * h + cos(lean) * d, y + 0.06 + up[1] * v * h + sin(lean) * d, z + (u - 0.5) * w];
  const [mx, my] = back(0.5, 0.5, 0);
  pad(b, mx, my, z, 0.145, h * 1.06, w * 0.98, vinyl, lean);
  const count = rear ? 18 : 9, side = rear ? 0.05 : 0.11;
  pleats(b, count, 8, (u, v) => back(mix(side, 1 - side, u), mix(0.13, 0.9, v), 0.062 + 0.006 * sin(PI * v)), [cos(lean), sin(lean), 0], 0.009, vinyl);
  pleats(b, count, 8, (u, v) => [mix(x - long * 0.3, x + long * 0.41, v), y + 0.0765 + 0.012 * v, z + (mix(side, 1 - side, u) - 0.5) * w], [0, 1, 0], 0.009, vinyl);
  // Bright moulding along the side of the frame, and the slides.
  if (rear) return;
  for (const s of sides) {
    b.bar([x - long * 0.42, y - 0.055, z + s * w * 0.5], [x + long * 0.42, y - 0.03, z + s * w * 0.5], 0.0055, chrome, metal);
    b.box(x, y - 0.11, z + s * w * 0.36, 0.42, 0.05, 0.022, black);
  }
}

function door(b, s) {
  const card = (u, v, d = 0) => cabin.at(u, s * v, -0.034 - d);
  cabin.patch(b, 26, 8, [0.02, 5.6, 4.96 * s, 7 * s], vinyl, 0, { d: -0.03, inside: true });
  // Stitched panel, chrome strip, pull strap, handle and window crank.
  pleats(b, 22, 6, (u, v) => card(mix(0.2, 1.78, u), mix(6.55, 5.62, v), 0.001), [0, 0, -s], 0.006, vinyl);
  sweep(b, line(20, (t) => card(mix(0.1, 1.9, t), 5.5, 0.004)), slab(0.008, 0.013, 0.003), chrome, metal);
  sweep(b, line(10, (t) => card(mix(0.75, 1.42, t), 5.42, 0.008 + 0.045 * sin(PI * t) ** 0.5)), slab(0.022, 0.03, 0.009), black);
  const [hx, hy, hz] = card(0.5, 5.3, 0.012);
  b.cylinder(hx, hy, hz, 0.019, 0.022, chrome, metal, 1, 18, PI / 2);
  b.bar([hx, hy, hz - s * 0.014], [hx - 0.095, hy - 0.004, hz - s * 0.03], 0.0065, chrome, metal, 8);
  const [cx, cy, cz] = card(0.72, 5.86, 0.014);
  b.cylinder(cx, cy, cz, 0.021, 0.026, chrome, metal, 1, 18, PI / 2);
  b.bar([cx, cy, cz - s * 0.018], [cx + 0.032, cy + 0.092, cz - s * 0.03], 0.0065, chrome, metal, 8);
  b.cylinder(cx + 0.032, cy + 0.092, cz - s * 0.044, 0.012, 0.03, black, 0, 1, 14, PI / 2);
  b.bar(card(0.45, 4.98, -0.004), card(0.45, 4.9, -0.004), 0.006, black);
}

const steering = { x: 0.318, y: 0.862, r: 0.196, rake: 0.42 };
function rim(b, at, live) {
  sweep(b, line(48, (t) => at(steering.r * cos(2 * PI * t), steering.r * sin(2 * PI * t), 0)), tubeSection(0.0105, 8), black);
  for (const s of sides) sweep(b, line(8, (t) => at(s * mix(0.03, steering.r - 0.004, t), -0.012 - 0.03 * sin(PI * t * 0.7), 0.014 * (1 - t))), slab(0.012, 0.03, 0.005), black);
  if (!live) return;
  for (const s of sides) sweep(b, line(8, (t) => at(s * mix(0.05, steering.r - 0.022, t), -0.012 - 0.03 * sin(PI * t * 0.7), 0.0085 + 0.014 * (1 - t))), slab(0.003, 0.0055, 0.001), chrome, metal);
}

export function beetleCabin(b, p, inside) {
  const { driverSide: z, color } = p;
  // Floor, tunnel, bulkhead and the shelf behind the rear seat.
  b.box(-0.25, 0.292, 0, 1.94, 0.02, 1.28, carpet);
  sweep(b, [[-1.0, 0.335, 0], [0.74, 0.335, 0]], [[-0.1, -0.06], [-0.07, 0.05], [0, 0.068], [0.07, 0.05], [0.1, -0.06]], carpet);
  for (const s of sides) b.box(0.24, 0.304, s * 0.36, 0.72, 0.008, 0.42, black);
  b.box(0.735, 0.6, 0, 0.02, 0.63, 1.2, black);
  for (const s of sides) b.box(0.71, 0.58, s * 0.6, 0.06, 0.55, 0.034, black);
  b.surface(20, 3, (u, v) => {
    const q = 2 * u - 1;
    return [mix(-1.0, -1.34, v), mix(0.99, 1.0, v), q * mix(0.62, 0.5, v)];
  }, carpet);
  b.box(-1.03, 0.66, 0, 0.05, 0.7, 1.2, carpet);
  for (const s of sides) {
    seat(b, seatX, s * 0.315, 0.5);
    door(b, s);
    hood.patch(b, 2, 5, [0, 0.4, 3 * s, 5 * s], black, 0, { d: -0.02, inside: true });
  }
  seat(b, -0.68, 0, 1.16, true);

  // Dash pressed from one sheet, rolled over at the top and the bottom.
  const outline = [[0.728, 1.006], [0.68, 1.004], [0.625, 0.997], [0.592, 0.982], [0.574, 0.956], [0.569, 0.92], [0.571, 0.84], [0.576, 0.79], [0.592, 0.768], [0.63, 0.76]];
  b.surface(24, outline.length - 1, (u, v, i, j) => {
    const q = 2 * u - 1, [x, y] = outline[j];
    return [x - 0.022 * q * q * (1 - v), y - 0.018 * q * q, q * mix(0.585, 0.637, Math.min(1, j / 4))];
  }, color, paint, '', true);
  sweep(b, line(20, (t) => [0.58 - 0.012 * (2 * t - 1) ** 2, 0.975 - 0.018 * (2 * t - 1) ** 2, (2 * t - 1) * 0.6]), slab(0.007, 0.007, 0.003), chrome, metal);
  b.box(0.65, 0.72, 0, 0.12, 0.09, 1.24, black);
  // Glovebox with its catch, grab handle and ashtray.
  const face = (dx, y, dz) => [0.569 - dx, y, dz];
  const edge = (cz, cy, w, h) => sweep(b, line(40, (t) => {
    const a = 2 * PI * t, k = (v) => Math.sign(v) * abs(v) ** 0.35;
    return face(0.001, cy + h * k(sin(a)), cz + w * k(cos(a)));
  }), tubeSection(0.0024, 5), black);
  edge(-z + 0.02, 0.868, 0.17, 0.062);
  b.cylinder(...face(0.006, 0.914, -z + 0.02), 0.011, 0.014, chrome, metal, 1, 18, 0, PI / 2);
  sweep(b, line(14, (t) => [0.567 - 0.05 * sin(PI * t) ** 0.4, 0.95, -z + 0.02 + (t - 0.5) * 0.26]), tubeSection(0.0085, 8), black);
  edge(0.005, 0.807, 0.056, 0.02);
  // Slotted speaker panels each side of the instrument.
  for (const s of sides)
    for (let i = 0; i < 9; i++) {
      const dz = z + s * (0.098 + i * 0.0105), q = dz / 0.637;
      b.box(0.5685 - 0.0105 * q * q, 0.878 - 0.018 * q * q, dz, 0.0045, 0.128 - 0.004 * abs(i - 4), 0.005, black, 0, '', null, 0, 0, 0.09 * q * q);
    }

  // Gear lever, handbrake, heater knobs and pedals.
  sweep(b, line(8, (t) => [0.2 - 0.07 * t, 0.39 + 0.42 * t, 0]), tubeSection(0.0065, 8), chrome, metal);
  b.cylinder(0.2, 0.405, 0, 0.044, 0.05, black, 0, 0.3, 18);
  b.ball(0.127, 0.826, 0, 0.0245, 0.0265, 0.0245, black);
  b.bar([-0.1, 0.4, 0], [0.09, 0.5, 0], 0.0095, chrome, metal, 8);
  b.bar([0.02, 0.463, 0], [0.09, 0.5, 0], 0.014, black, 0, 10);
  for (const [dz, w, h] of [[-0.13, 0.055, 0.06], [-0.02, 0.055, 0.06], [0.1, 0.045, 0.15]]) {
    b.bar([0.66, 0.31, z + dz], [0.6, 0.41, z + dz], 0.007, chrome, metal);
    b.box(0.592, 0.425, z + dz, 0.014, h, w, black, 0, '', null, 0, 0, -0.5);
  }
  b.bar([steering.x + 0.01, steering.y - 0.004, z], [0.64, 0.72, z], 0.02, black, 0, 14);
  if (inside) return;
  const { x, y, rake } = steering;
  rim(b, (u, v, d) => [x + v * sin(rake) - d * cos(rake), y + v * cos(rake) + d * sin(rake), z + u]);
  b.cylinder(x - 0.012, y + 0.004, z, 0.04, 0.03, black, 0, 1, 20, 0, PI / 2 - rake);
  b.cylinder(0.562, 0.878, z, 0.077, 0.014, chrome, metal, 1, 32, 0, PI / 2);
  b.cylinder(0.555, 0.878, z, 0.068, 0.008, black, 0, 1, 32, 0, PI / 2);
}

const sweepAngle = PI * 1.42;
function speedometer(map, top) {
  return map('unit-road-fusca-speed-' + top, 512, 512, (c) => {
    c.translate(256, 256);
    c.fillStyle = '#101112';
    c.fillRect(-256, -256, 512, 512);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const n = top / 10;
    for (let i = 0; i <= n; i++) {
      const a = (i / n - 0.5) * sweepAngle, major = i % 2 === 0;
      c.save();
      c.rotate(a);
      c.fillStyle = '#f4f1e6';
      c.fillRect(major ? -4 : -2, -240, major ? 8 : 4, major ? 34 : 20);
      c.restore();
      if (!major) continue;
      c.font = 'bold 36px Arial';
      c.fillText(i * 10, 176 * sin(a), -176 * cos(a));
    }
    c.font = 'bold 30px Arial';
    c.fillText('km/h', 0, -88);
    // Odometer window and the fuel gauge in the lower half.
    c.fillStyle = '#26282a';
    c.fillRect(-84, -64, 168, 38);
    c.fillStyle = '#f4f1e6';
    c.font = '30px monospace';
    c.fillText('0 4 7 1 9', 0, -44);
    c.strokeStyle = '#f4f1e6';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(0, 196, 108, PI * 1.28, PI * 1.72);
    c.stroke();
    c.font = 'bold 27px Arial';
    c.fillText('R', -92, 138);
    c.fillText('1/2', 0, 118);
    c.fillText('1/1', 92, 138);
    for (const [x, ink] of [[-46, '#1f7a3a'], [46, '#9a1d1a']]) {
      c.fillStyle = ink;
      c.beginPath();
      c.arc(x, 214, 11, 0, 2 * PI);
      c.fill();
    }
  });
}

export function beetlePanel(root, p, station, { Batch, map, mount, ring, disc, wheelAngle }) {
  const { driverSide: z, seat: origin, belt } = p, top = Math.ceil((p.fast * 1.2) / 20) * 20;
  const board = mount(root, 0.5685 - origin, 0.878 - belt, z, 0.02);
  const b = new Batch(), r = 0.066;
  disc(b, 0, 0, 0.004, r + 0.012, 0.016, 0x1b1c1d);
  ring(b, 0, 0, 0.012, r + 0.0075, 0.0055, chrome, metal);
  b.shape(new T.CircleGeometry(r + 0.003, 56), 0, 0, 0.0132, 1, 1, 1, 0xffffff, lit, speedometer(map, top));
  b.bar([0, -0.053, 0.0155], [0.0145, -0.0215, 0.0155], 0.0011, 0xff5a36, lit, 5);
  // Switches: lamps, wipers and the choke.
  for (const [x, y] of [[-0.115, -0.093], [0.115, -0.093], [0.17, -0.093]]) {
    disc(b, x, y, 0.01, 0.0105, 0.016, chrome, metal);
    disc(b, x, y, 0.025, 0.0125, 0.016, black);
  }
  // Radio in the middle of the dash.
  const cx = -z + 0.005, cy = -0.012;
  b.box(cx, cy, 0.006, 0.182, 0.052, 0.012, chrome, metal);
  b.box(cx, cy, 0.0095, 0.172, 0.044, 0.012, black);
  const frequency = ['—', '89,7', '96,4', '103,2'][station] ?? '—';
  const dialled = map('unit-road-fusca-radio-' + frequency, 512, 112, (c) => {
    c.fillStyle = '#2d2a20';
    c.fillRect(0, 0, 512, 112);
    c.fillStyle = '#ffe7a6';
    c.font = 'bold 26px Arial';
    c.textAlign = 'center';
    for (let i = 0; i < 6; i++) c.fillText(88 + 4 * i, 50 + i * 82, 38);
    c.fillRect(20, 50, 472, 3);
    c.font = 'bold 42px Arial';
    c.fillText('FM ' + frequency, 256, 98);
  });
  b.face(cx, cy + 0.006, 0.0162, 0.092, 0.022, dialled);
  for (const s of sides) {
    disc(b, cx + s * 0.068, cy, 0.022, 0.0135, 0.016, chrome, metal);
    disc(b, cx + s * 0.068, cy, 0.031, 0.0095, 0.004, black);
  }
  for (let i = -2; i <= 2; i++) b.box(cx + i * 0.018, cy - 0.013, 0.0175, 0.0145, 0.009, 0.006, ivory);
  b.build(board);
  const n = new Batch();
  n.box(0, 0.026, 0, 0.0028, 0.062, 0.0016, 0xff5a36, lit);
  disc(n, 0, 0, 0.0012, 0.0085, 0.004, 0x202123);
  const needle = n.build(board, 0, 0, 0.0165);

  const pivot = mount(root, steering.x - origin, steering.y - belt, z, steering.rake);
  const hoop = new Batch();
  rim(hoop, (u, v, d) => [u, v, d], true);
  disc(hoop, 0, -0.004, 0.012, 0.047, 0.032, black);
  ring(hoop, 0, -0.004, 0.0285, 0.0365, 0.0022, chrome, metal);
  disc(hoop, 0, -0.004, 0.03, 0.034, 0.006, 0x1c1d1f);
  for (const path of [[[-0.017, 0.018], [-0.006, -0.003], [0, 0.008], [0.006, -0.003], [0.017, 0.018]], [[-0.022, 0.007], [-0.01, -0.02], [0, 0.001], [0.01, -0.02], [0.022, 0.007]]])
    for (let i = 1; i < path.length; i++) hoop.bar([path[i - 1][0], path[i - 1][1] - 0.004, 0.0335], [path[i][0], path[i][1] - 0.004, 0.0335], 0.0016, chrome, metal, 5);
  // Turn lever on the column.
  const stalk = new Batch();
  stalk.bar([-0.02, 0.012, -0.05], [-0.155, 0.035, -0.045], 0.0042, chrome, metal, 8);
  stalk.ball(-0.16, 0.036, -0.045, 0.02, 0.0085, 0.0085, black);
  stalk.build(pivot);
  const wheel = hoop.build(pivot);
  return {
    update(car) {
      const { speed } = instruments(car);
      needle.rotation.z = sweepAngle * (0.5 - Math.min(1, speed / top));
      wheel.rotation.z = wheelAngle(car);
    },
    dispose() {},
  };
}
