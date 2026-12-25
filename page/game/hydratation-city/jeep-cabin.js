// Open cabin of the CJ-5: flat steel dash in the colour of the car, one large
// instrument near the driver, black high-back seats and three floor levers.
import * as T from 'three';
import { instruments } from './drivetrain.js';
import { mix, line, pad, pleats, sweep, slab, tubeSection } from './skins.js';

const { PI, sin, cos, abs } = Math;
const sides = [-1, 1], lit = 1, paint = 2, metal = 3;
const vinyl = 0x202123, black = 0x0f1011, mat = 0x1a1a1b, chrome = 0xe4e6e6;
const dash = { x: 0.012, y: 1.145 };
const steering = { x: -0.205, y: 1.2, r: 0.2, rake: 0.5 };

function seat(b, x, z) {
  const y = 0.89, w = 0.46, lean = 0.2, h = 0.6;
  b.box(x, 0.71, z, 0.4, 0.2, 0.36, black);
  pad(b, x, y, z, 0.5, 0.17, w, vinyl, 0.07);
  const foot = [x - 0.225, y + 0.05], up = [-sin(lean), cos(lean)];
  const back = (v, d) => [foot[0] + up[0] * v + cos(lean) * d, foot[1] + up[1] * v + sin(lean) * d];
  const block = (v, d, long, thick, wide, color = vinyl) => pad(b, ...back(v, d), z, thick, long, wide, color, lean);
  block(h / 2, 0, h * 1.04, 0.13, w * 0.93);
  block(h + 0.09, 0, 0.23, 0.115, 0.3);
  for (const s of sides) {
    pad(b, ...back(h * 0.44, 0.03), z + s * w * 0.43, 0.15, h * 0.78, 0.095, vinyl, lean);
    pad(b, x + 0.02, y + 0.03, z + s * w * 0.44, 0.44, 0.15, 0.09, vinyl, 0.07);
    b.bar([...back(h - 0.02, 0), z + s * 0.07], [...back(h + 0.06, 0), z + s * 0.07], 0.008, chrome, metal);
  }
  const face = [cos(lean), sin(lean), 0], q = (u) => z + (u - 0.5) * w * 0.72;
  pleats(b, 5, 6, (u, v) => [...back(mix(0.09, 0.55, v), 0.062), q(u)], face, 0.012, vinyl);
  pleats(b, 5, 6, (u, v) => [mix(x - 0.17, x + 0.21, v), y + 0.077 + 0.027 * v, q(u)], [0, 1, 0], 0.012, vinyl);
}

export function jeepCabin(b, p, inside) {
  const { driverSide: z, color } = p;
  // Rubber mats, gearbox tunnel, bulkhead and toe board.
  b.box(-0.14, 0.632, 0, 0.5, 0.014, 1.38, mat);
  b.box(-0.84, 0.634, 0, 1.6, 0.012, 0.9, mat);
  for (let i = 0; i < 9; i++) b.box(-1.36, 0.642, -0.36 + i * 0.09, 0.56, 0.008, 0.02, black);
  sweep(b, [[-0.5, 0.66, 0], [-0.1, 0.69, 0], [0.3, 0.78, 0]], [[-0.17, -0.08], [-0.13, 0.03], [0, 0.055], [0.13, 0.03], [0.17, -0.08]], mat);
  b.surface(8, 1, (u, v) => [mix(0.12, 0.3, v), mix(0.632, 0.85, v), (2 * u - 1) * 0.7], black);
  b.box(0.3, 0.86, 0, 0.012, 0.5, 1.36, black);
  b.box(0.3, 1.16, 0, 0.012, 0.13, 1.2, black);
  for (const s of sides) {
    // Inner face of the cowl in front of the open door.
    b.box(0.17, 0.85, s * 0.692, 0.26, 0.5, 0.014, black);
    seat(b, -0.61, s * 0.33);
  }
  // Rear bench against the tailgate.
  pad(b, -1.34, 0.86, 0, 0.36, 0.14, 0.84, vinyl);
  pad(b, -1.52, 1.07, 0, 0.12, 0.42, 0.84, vinyl, 0.16);
  pleats(b, 11, 5, (u, v) => [mix(-1.45, -1.2, v), 0.932, (u - 0.5) * 0.76], [0, 1, 0], 0.01, vinyl);
  pleats(b, 11, 5, (u, v) => [-1.443 - 0.06 * v, mix(0.95, 1.22, v), (u - 0.5) * 0.76], [1, 0, 0], 0.01, vinyl);

  // The dash is one plate with a rolled edge under the windscreen.
  const { x, y } = dash;
  sweep(b, line(8, (t) => [x + 0.012, y, mix(-0.698, 0.698, t)]), slab(0.024, 0.2, 0.01), color, paint);
  b.box(x + 0.035, 1.248, 0, 0.07, 0.016, 1.39, color, paint);
  sweep(b, line(8, (t) => [x - 0.012, 1.252, mix(-0.655, 0.655, t)]), slab(0.05, 0.026, 0.012), black);
  // Grab bar, glovebox lid and the plate in front of the passenger.
  const g = -z;
  sweep(b, [[x, 1.2, g - 0.17], [x - 0.05, 1.2, g - 0.155], [x - 0.055, 1.2, g], [x - 0.05, 1.2, g + 0.155], [x, 1.2, g + 0.17]], tubeSection(0.011, 10), black);
  sweep(b, line(36, (t) => {
    const a = 2 * PI * t, k = (v) => Math.sign(v) * abs(v) ** 0.3;
    return [x - 0.001, 1.118 + 0.048 * k(sin(a)), g + 0.155 * k(cos(a))];
  }), tubeSection(0.003, 5), black);
  b.cylinder(x - 0.006, 1.15, g, 0.012, 0.014, chrome, metal, 1, 18, 0, PI / 2);
  // Gear lever, transfer lever and its low-range twin, handbrake.
  for (const [dx, dz, h, r] of [[0, 0, 0.42, 0.027], [-0.1, 0.075, 0.27, 0.021], [-0.1, 0.13, 0.25, 0.021]]) {
    const top = [-0.13 + dx - 0.05, 0.7 + h, dz * 1.1];
    b.cylinder(-0.08 + dx, 0.735, dz, 0.05, 0.07, black, 0, 0.36, 18);
    b.bar([-0.08 + dx, 0.74, dz], top, 0.0075, chrome, metal, 8);
    b.ball(...top, r, r * 1.08, r, black);
  }
  b.bar([0.12, 0.98, z - 0.3], [-0.06, 1.0, z - 0.3], 0.009, chrome, metal, 8);
  b.bar([-0.06, 1.0, z - 0.33], [-0.06, 1.0, z - 0.27], 0.01, black, 0, 8);
  for (const [dz, w, h] of [[-0.15, 0.07, 0.065], [-0.03, 0.07, 0.065], [0.1, 0.055, 0.16]]) {
    b.bar([0.24, 1.0, z + dz], [0.12, 0.8, z + dz], 0.008, 0x4d5052, metal);
    b.box(0.112, 0.785, z + dz, 0.014, h, w, black, 0, '', null, 0, 0, -0.55);
  }
  b.bar([steering.x + 0.01, steering.y - 0.004, z], [0.26, 0.9, z], 0.02, black, 0, 14);
  b.box(0.03, 1.035, z, 0.07, 0.04, 0.08, black);
  if (inside) return;
  const { rake } = steering;
  rim(b, (u, v, d) => [steering.x + v * sin(rake) - d * cos(rake), steering.y + v * cos(rake) + d * sin(rake), z + u]);
  b.cylinder(x - 0.004, y + 0.005, z + 0.2, 0.09, 0.012, chrome, metal, 1, 30, 0, PI / 2);
  b.cylinder(x - 0.011, y + 0.005, z + 0.2, 0.082, 0.006, black, 0, 1, 30, 0, PI / 2);
}

function rim(b, at) {
  const { r } = steering;
  sweep(b, line(48, (t) => at(r * cos(2 * PI * t), r * sin(2 * PI * t), 0)), tubeSection(0.0125, 8), black);
  for (const a of [0, PI, PI * 1.5])
    sweep(b, line(5, (t) => { const q = mix(0.03, r - 0.004, t); return at(q * cos(a), q * sin(a), 0.014 * (1 - t) - 0.018 * sin(PI * t)); }), slab(0.0075, 0.021, 0.003), 0x8c9092, metal);
  sweep(b, [at(0, 0, -0.012), at(0, 0, 0.03)], tubeSection(0.043, 20), black);
}

const arc = PI * 1.4;
function dialFace(map, top) {
  return map('unit-road-jeep-speed-' + top, 512, 512, (c) => {
    c.translate(256, 256);
    c.fillStyle = '#0e0f10';
    c.fillRect(-256, -256, 512, 512);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const ink = '#f3f4ee', n = top / 10;
    for (let i = 0; i <= n; i++) {
      const a = (i / n - 0.5) * arc, major = i % 2 === 0;
      c.save();
      c.rotate(a);
      c.fillStyle = ink;
      c.fillRect(major ? -4 : -2, -242, major ? 8 : 4, major ? 34 : 20);
      c.restore();
      if (!major) continue;
      c.font = 'bold 36px Arial';
      c.fillText(i * 10, 178 * sin(a), -178 * cos(a));
    }
    c.font = 'bold 28px Arial';
    c.fillText('km/h', 0, 70);
    c.fillStyle = '#292b2c';
    c.fillRect(-82, -92, 164, 40);
    c.fillStyle = ink;
    c.font = '31px monospace';
    c.fillText('6 2 0 4 8', 0, -71);
    // Fuel and temperature inside the same dial.
    c.lineWidth = 6;
    for (const [x, from, to, low, high] of [[-92, 0.72, 1.28, 'E', 'F'], [92, 1.72, 2.28, 'H', 'C']]) {
      c.strokeStyle = ink;
      c.beginPath();
      c.arc(x * 0.5, 150, 74, PI * from, PI * to);
      c.stroke();
      c.font = 'bold 24px Arial';
      c.fillText(low, x * 1.02, 212);
      c.fillText(high, x * 1.02, 100);
    }
  });
}
function smallFace(map, name, low, high) {
  return map('unit-road-jeep-' + name, 256, 256, (c) => {
    c.translate(128, 128);
    c.fillStyle = '#0e0f10';
    c.fillRect(-128, -128, 256, 256);
    c.textAlign = 'center';
    c.fillStyle = c.strokeStyle = '#f3f4ee';
    c.lineWidth = 6;
    c.beginPath();
    c.arc(0, 20, 88, PI * 1.18, PI * 1.82);
    c.stroke();
    c.font = 'bold 30px Arial';
    c.fillText(low, -68, 30);
    c.fillText(high, 68, 30);
    c.font = 'bold 34px Arial';
    c.fillText(name.toUpperCase(), 0, 86);
  });
}

export function jeepPanel(root, p, station, { Batch, map, mount, ring, disc, wheelAngle }) {
  const { driverSide: z, seat: origin, belt } = p, top = Math.ceil((p.fast * 1.2) / 20) * 20;
  const board = mount(root, dash.x - origin, dash.y - belt, 0, 0);
  const b = new Batch(), needles = [];
  const at = z + 0.215;
  const gauge = (x, y, r, texture) => {
    disc(b, x, y, 0.006, r + 0.009, 0.014, 0x17181a);
    ring(b, x, y, 0.013, r + 0.004, 0.005, chrome, metal);
    b.shape(new T.CircleGeometry(r, 48), x, y, 0.0142, 1, 1, 1, 0xffffff, lit, texture);
  };
  const hand = (x, y, r, a) => b.bar([x, y - r * 0.12, 0.0165], [x + r * 0.62 * sin(a), y - r * 0.12 + r * 0.62 * cos(a), 0.0165], 0.0013, 0xff4b2b, lit, 5);
  gauge(at, 0.005, 0.082, dialFace(map, top));
  hand(at - 0.026, -0.04, 0.034, 0.35);
  hand(at + 0.026, -0.04, 0.034, -0.3);
  const n = new Batch();
  n.box(0, 0.032, 0, 0.0034, 0.077, 0.0018, 0xff4b2b, lit);
  disc(n, 0, 0, 0.0012, 0.0095, 0.004, 0x232526);
  const needle = n.build(board, at, 0.005, 0.0175);
  needles.push((speed) => { needle.rotation.z = arc * (0.5 - Math.min(1, speed / top)); });
  for (const [x, name, low, high, a] of [[z - 0.05, 'oil', '0', '80', 0.15], [z + 0.045, 'volts', '8', '18', 0.28]]) {
    gauge(x, 0.03, 0.032, smallFace(map, name, low, high));
    hand(x, 0.03, 0.03, a);
  }
  // Pull switches, ignition, heater slides and the radio under the middle.
  for (const x of [z - 0.075, z - 0.03, z + 0.015, z + 0.06]) {
    disc(b, x, -0.062, 0.012, 0.0085, 0.024, chrome, metal);
    disc(b, x, -0.062, 0.026, 0.0125, 0.012, black);
  }
  for (const x of [at + 0.125, at + 0.165]) {
    b.box(x, -0.005, 0.003, 0.024, 0.13, 0.006, black);
    b.box(x, 0.02, 0.012, 0.018, 0.014, 0.018, chrome, metal);
  }
  const frequency = ['—', '89.7', '96.4', '103.2'][station] ?? '—';
  const text = map('unit-road-jeep-radio-' + frequency, 512, 112, (c) => {
    c.fillStyle = '#101a16';
    c.fillRect(0, 0, 512, 112);
    c.fillStyle = '#8dffc0';
    c.font = 'bold 66px monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('FM ' + frequency, 256, 60);
  });
  b.box(0.07, -0.135, -0.03, 0.2, 0.062, 0.1, 0x161719);
  b.face(0.07, -0.127, 0.0205, 0.1, 0.024, text);
  for (const s of sides) disc(b, 0.07 + s * 0.077, -0.135, 0.028, 0.0145, 0.018, chrome, metal);
  for (let i = -2; i <= 2; i++) b.box(0.07 + i * 0.021, -0.153, 0.022, 0.017, 0.009, 0.006, 0x44484a);
  const word = map('unit-road-jeep-dash', 512, 128, (c) => {
    c.fillStyle = '#f1f2ee';
    c.font = 'bold 112px Arial';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('Jeep', 256, 66, 480);
  });
  b.face(-z, -0.03, 0.004, 0.13, 0.033, word);
  b.build(board);

  const pivot = mount(root, steering.x - origin, steering.y - belt, z, steering.rake);
  const hoop = new Batch();
  rim(hoop, (u, v, d) => [u, v, d]);
  ring(hoop, 0, 0, 0.03, 0.035, 0.002, chrome, metal);
  hoop.face(0, 0, 0.0315, 0.05, 0.0125, word);
  const wheel = hoop.build(pivot);
  const stalk = new Batch();
  stalk.bar([-0.02, 0.01, -0.05], [-0.15, 0.03, -0.045], 0.0045, chrome, metal, 8);
  stalk.ball(-0.155, 0.031, -0.045, 0.018, 0.0085, 0.0085, black);
  stalk.build(pivot);
  return {
    update(car) {
      const { speed } = instruments(car);
      for (const move of needles) move(speed);
      wheel.rotation.z = wheelAngle(car);
    },
    dispose() {},
  };
}
