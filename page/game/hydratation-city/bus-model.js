import * as T from 'three';
import { Batch, canvasMap } from './models.js';
import { busStops, lines } from './transit.js';
import { height, PI } from './world.js';

const ink = 0x13232f,
  white = 0xf5f7ed,
  silver = 0xb7c7c9,
  rail = 0xffbd33;
function sign(route, stop) {
  const { number, color, stops } = route;
  return canvasMap('transit-' + number + (stop ? '-stop' : ''), 512, 96, (g) => {
    g.fillStyle = stop ? '#' + color.toString(16).padStart(6, '0') : '#081219';
    g.fillRect(0, 0, 512, 96);
    g.fillStyle = stop ? '#ffffff' : '#ffc056';
    g.font = 'bold 72px Arial';
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    if (stop) {
      // Front-view pictogram with tyres, windshield and two headlamps.
      g.beginPath();
      g.roundRect(23, 11, 65, 68, 10);
      g.fill();
      for (const x of [30, 68]) g.fillRect(x, 74, 13, 12);
      g.fillText(number, 196, 51);
      g.fillStyle = '#13232f';
      g.fillRect(29, 26, 53, 29);
      for (const x of [30, 70]) g.fillRect(x, 62, 11, 9);
      g.fillStyle = '#fff';
      g.fillRect(295, 0, 217, 96);
      g.fillStyle = '#112835';
      g.font = 'bold 44px Arial';
      g.fillText('Central', 403, 51);
    } else {
      g.fillText(number, 85, 52);
      g.font = 'bold 49px Arial';
      const suburb = stops.find((s) => ['Nova', 'Delta', 'Nori', 'Porto'].includes(s.name));
      g.fillText(suburb.name.toUpperCase() + ' • CENTRAL', 333, 52, 327);
    }
  });
}

export function shelters(scene) {
  const group = new T.Group();
  scene.add(group);
  for (const platform of busStops) {
    // The waiting area sits alongside the front entrance. Leave the
    // central boarding point clear for people stepping off the bus.
    const x = platform.sign.x + 4.4 * Math.cos(platform.a);
    const z = platform.sign.z + 4.4 * Math.sin(platform.a);
    const route = lines.find((l) => l.number === platform.number);
    const b = new Batch();
    for (const side of [-1, 1]) {
      b.cylinder(1.9 * side, 1.45, -1.22, 0.066, 2.9, ink);
      b.box(1.9 * side, 2.83, -0.45, 0.1, 0.13, 1.95, ink);
      b.box(1.06 * side, 0.29, -0.89, 0.08, 0.58, 0.43, ink);
      b.face(0, 2.55, -0.32 + side * 0.07, 3.18, 0.59, sign(route, true), white, 1, 0, side > 0 ? 0 : PI);
    }
    b.box(0, 2.55, -0.32, 3.24, 0.65, 0.126, ink);
    b.box(0, 2.94, -0.45, 4.44, 0.16, 2.13, route.color);
    b.box(0, 2.84, 0.49, 3.55, 0.045, 0.08, 0xfff9dd, 1);
    b.box(0, 1.42, -1.23, 3.72, 2.38, 0.045, white, 0, 'tint');
    for (let i = 0; i < 4; i++) b.box(0, 0.55, -1.09 + i * 0.144, 2.88, 0.085, 0.13, 0xa97143);
    b.box(0, 0.91, -1.16, 2.88, 0.28, 0.085, 0xa97143);
    b.box(-4.4, 0.062, 1.43, 8.9, 0.025, 0.24, rail);
    b.shade(0, 0.05, -0.6, 3.8, 1.5);
    const shelter = b.build(group, x, height(x, z) + 0.035, z, -platform.a);
    shelter.userData.stop = platform;
  }
  return group;
}

export function heavyWheel(body, x, z) {
  const w = new Batch();
  const disc = (depth, r, h, color) => w.cylinder(0, 0, depth, r, h, color, 0, 1, 24, PI / 2);
  disc(0, 0.44, 0.36, 0x131922);
  disc(0.18, 0.295, 0.034, silver);
  disc(0.204, 0.215, 0.02, ink);
  disc(0.225, 0.123, 0.047, silver);
  for (let i = 0; i < 8; i++)
    w.cylinder(
      0.17 * Math.sin((i * PI) / 4),
      0.17 * Math.cos((i * PI) / 4),
      0.22,
      0.026,
      0.028,
      white,
      0,
      1,
      8,
      PI / 2,
    );
  const group = w.build(body, x, 0.44, z);
  group.userData.radius = 0.44;
  return group;
}

export function cityBus(scene, car, distant, seated, passenger) {
  const route = lines[car.line],
    color = route.color;
  const b = new Batch(),
    brakes = new Batch();
  const glass = (x, y, z, w, h, d) => {
    if (!seated || distant) b.box(x, y, z, w, h, d, 0x274052, 0, distant ? '' : 'tint');
  };
  // Low floor and a continuous window band, with the wheel wells left open.
  b.box(0, 0.54, 0, 8.1, 0.49, 1.61, ink);
  b.box(0, 0.86, 0, 8.12, 0.17, 2.31, ink);
  b.box(0, 1.12, 0, 8.16, 0.45, 2.36, white);
  b.box(0, 2.83, 0, 8.15, 0.35, 2.35, ink);
  b.box(0, 3.06, 0, 8.05, 0.14, 2.34, white);
  b.box(-0.6, 3.2, 0, 3.7, 0.18, 1.62, silver);
  for (const side of [-1, 1]) {
    const z = side * 1.165;
    b.box(0, 0.62, z, 3.78, 0.6, 0.068, color);
    for (const dir of [-1, 1]) b.box(dir * 3.54, 0.62, z, 1.04, 0.6, 0.068, color);
    b.box(0, 0.98, z, 8.16, 0.15, 0.07, color);
    b.box(0, 1.29, z, 8.16, 0.11, 0.07, ink);
    b.box(0, 2.95, z, 8.13, 0.1, 0.07, color);
    glass(0, 2, z, 8.05, 1.35, 0.034);
    for (const x of [-4, -2.8, -1.5, -0.15, 1.2, 2.62, 4]) b.box(x, 2, z, 0.105, 1.5, 0.07, ink);
    const end = 4.045 * side;
    glass(end, 2, 0, 0.045, 1.36, 2.28);
    b.box(end, 0.8, 0, 0.09, 0.83, 2.32, color);
    b.box(end, 0.44, 0, 0.11, 0.21, 2.34, ink);
    b.box(end, 2.8, 0, 0.08, 0.44, 2.34, ink);
    b.face(side * 4.093, 2.795, 0, 2.14, 0.39, sign(route, false), white, 1, 0, (side * PI) / 2);
    b.box(4.097, 0.88, 0.88 * side, 0.038, 0.165, 0.44, 0xfff7c9, 1);
    b.box(-4.097, 0.98, 0.98 * side, 0.038, 0.48, 0.2, 0x9c1617, 1);
    brakes.box(-4.12, 1, 0.98 * side, 0.02, 0.24, 0.19, 0xff3830, 1);
    if (distant) {
      for (const x of [-2.45, 2.45]) b.cylinder(x, 0.44, side, 0.44, 0.35, ink, 0, 1, 14, PI / 2);
      continue;
    }
    b.bar([3.87, 2.54, z], [4.2, 2.52, z * 1.23], 0.033, ink);
    b.box(4.2, 2.28, z * 1.23, 0.105, 0.48, 0.235, ink);
    b.box(4.14, 2.28, z * 1.23, 0.025, 0.439, 0.2, silver, 3);
    for (const x of [-3.35, -2.4, -0.88, 0.08, 1.07]) {
      b.box(x, 1.14, side * 0.75, 0.53, 0.14, 0.68, 0x214157);
      b.box(x - 0.26, 1.49, side * 0.75, 0.115, 0.75, 0.68, color);
      b.box(x - 0.26, 1.9, side * 0.75, 0.09, 0.07, 0.53, rail);
    }
    b.bar([-3.86, 2.54, side * 0.48], [2.05, 2.54, side * 0.48], 0.032, rail);
    for (const x of [-2.8, -0.2, 1.55]) b.cylinder(x, 1.72, side * 0.48, 0.028, 1.65, rail);
  }
  for (const x of [-0.83, 3.31]) {
    b.box(x, 1.49, -1.201, 1.33, 2.29, 0.037, ink);
    for (const side of [-1, 1]) {
      b.box(x + side * 0.317, 1.68, -1.226, 0.561, 1.79, 0.022, 0x355263);
      b.box(x + side * 0.317, 0.68, -1.226, 0.56, 0.063, 0.022, rail);
    }
  }
  if (distant) {
    const body = b.build(scene);
    body.userData.bus = true;
    return body;
  }
  b.shade(0, 0, 0, 8.2, 2.34);
  // The driver and passengers see the same line code as the curbside sign.
  if (seated) {
    b.box(3.58, 2.51, -0.32, 0.13, 0.3, 1.43, ink);
    b.face(3.51, 2.51, -0.32, 1.36, 0.255, sign(route, false), white, 1, 0, -PI / 2);
    b.box(3.12, 0.963, -0.95, 1.29, 0.034, 0.072, rail);
    b.cylinder(2.5, 1.76, -1.03, 0.032, 1.64, rail);
    b.box(2.5, 1.51, -1.01, 0.112, 0.2, 0.112, ink);
    b.box(2.437, 1.51, -1.01, 0.022, 0.075, 0.08, 0xf54837, 1);
    for (let i = 0; i < 7; i++)
      b.box(3.41, 1.57, -0.16 + i * 0.04, 0.15, 0.04, 0.034, i === 1 ? rail : 0x425362);
  }
  b.box(0, 2.78, -1.204, 2.09, 0.31, 0.055, ink);
  b.face(0, 2.78, -1.24, 1.6, 0.294, sign(route, false), white, 1, 0, PI);
  for (let i = 0; i < 6; i++) b.box(-4.088, 1.42 + i * 0.068, 0, 0.042, 0.038, 1.66, ink);
  for (const x of [-2.45, 2.45]) b.box(x, 1.02, 0, 0.99, 0.17, 2.19, 0x2d3b45);
  b.box(3.9, 1.24, 0, 0.26, 0.37, 2.29, ink);
  b.box(3.71, 1.23, 0.53, 0.73, 0.64, 1.21, ink);
  b.box(3.48, 1.57, 0.55, 0.36, 0.17, 0.74, 0x293844);
  b.box(3.29, 1.57, 0.55, 0.025, 0.095, 0.53, 0x6bd6dc, 1);
  b.box(2.73, 1.28, 0.55, 0.57, 0.18, 0.64, ink);
  b.box(2.43, 1.61, 0.55, 0.16, 0.83, 0.64, ink);
  if ((car.driver || car.ai) && (!seated || passenger)) {
    b.ball(2.73, 1.64, 0.55, 0.21, 0.34, 0.255, 0x325277);
    b.ball(2.77, 2.06, 0.55, 0.135, 0.17, 0.13, 0xc88f6d);
    b.ball(2.75, 2.16, 0.55, 0.147, 0.085, 0.145, ink);
    for (const side of [-1, 1])
      b.bar([2.77, 1.82, 0.55 + 0.212 * side], [3.15, 1.7, 0.55 + 0.2 * side], 0.065, 0xc88f6d);
  }
  const body = b.build(scene);
  body.userData.wheels = [];
  for (const side of [-1, 1])
    for (const x of [-2.45, 2.45]) body.userData.wheels.push(heavyWheel(body, x, side));
  body.userData.brake = brakes.build(body);
  const steering = steeringWheel(body, 3.15, 1.66, 0.55);
  if (seated) {
    const head = new T.Euler();
    body.userData.cockpit = {
      update(camera, item, yaw, pitch) {
        steering.rotation.x = -(item.steer || 0) * 3;
        body.localToWorld(camera.position.set(passenger ? 1.43 : 2.61, 2.09, passenger ? -0.68 : 0.55));
        head.set(pitch - 0.15, -PI / 2 - yaw, 0, 'YXZ');
        camera.quaternion.setFromEuler(head).premultiply(body.quaternion);
      },
    };
  }
  return body;
}

export function steeringWheel(body, x, y, z) {
  const rim = new Batch();
  for (let i = 0; i < 20; i++) {
    const pt = (n) => [0, 0.235 * Math.sin((n * PI) / 10), 0.235 * Math.cos((n * PI) / 10)];
    rim.bar(pt(i), pt(i + 1), 0.024, ink);
    if (i % 5 === 0) rim.bar([0, 0, 0], pt(i), 0.018, silver);
  }
  rim.cylinder(0, 0, 0, 0.077, 0.075, ink, 0, 1, 12, 0, PI / 2);
  const steering = rim.build(body, x, y, z);
  steering.rotation.z = -0.78;
  return steering;
}
