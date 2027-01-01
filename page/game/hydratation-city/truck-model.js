import * as T from 'three';
import { Batch, staffed } from './models.js';
import { occupant, peopleReady } from './people.js';
import { resident } from './residents.js';
import { fireBody } from './emergency.js';
import { heavyWheel, steeringWheel } from './bus-model.js';
import { deckHeight, loadPose, rampLength, tail } from './trucks.js';
import { glide, wheelTurn } from './glide.js';

const black = 0x17212c,
  steel = 0x899ba6,
  silver = 0xcad5d8,
  white = 0xecefe9;
const amber = 0xffac1d,
  red = 0xba221b,
  teal = 0x007e88;

function closedBox(b, near) {
  b.box(-1.1, 2.26, 0, 5.74, 2.5, 2.34, white);
  for (const s of [-1, 1]) {
    const z = s * 1.175;
    for (const y of [1.06, 3.5]) b.box(-1.1, y, z, 5.82, 0.09, 0.05, steel);
    for (const x of [-3.96, 1.76]) b.box(x, 2.28, z, 0.075, 2.4, 0.06, silver);
    b.box(-1.1, 1.41, z, 5.72, 0.32, 0.04, teal, 2);
    b.box(-1.1, 1.68, z, 5.72, 0.075, 0.04, amber);
    if (!near) continue;
    for (let x = -3.8; x < 1.7; x += 0.22) b.box(x, 2.59, z, 0.032, 1.65, 0.022, silver);
    // Parcel outline and the two diagonal bands are visible from either side.
    b.box(-0.7, 2.57, z * 1.016, 1.78, 1.29, 0.035, teal);
    for (const k of [-1, 1]) {
      b.bar([-0.7, 3.04, z * 1.04], [-0.7 + k * 0.45, 2.79, z * 1.04], 0.032, white);
      b.bar([-0.7, 2.55, z * 1.04], [-0.7 + k * 0.45, 2.79, z * 1.04], 0.032, white);
      b.bar([-0.7, 2.08, z * 1.04], [-0.7 + k * 0.45, 2.33, z * 1.04], 0.032, white);
      b.box(-0.7 + k * 0.45, 2.56, z * 1.04, 0.055, 0.49, 0.045, white);
    }
    b.box(-0.7, 2.33, z * 1.04, 0.06, 0.51, 0.04, white);
    b.box(-3.985, 2.25, s * 0.575, 0.055, 2.42, 1.11, silver);
    b.box(-4.02, 2.25, s * 0.575, 0.025, 2.27, 1.03, white);
    for (const u of [0.32, 0.86]) {
      b.cylinder(-4.055, 2.28, s * u, 0.023, 2.29, steel, 3);
      for (const y of [1.22, 1.91, 2.76, 3.31]) b.box(-4.063, y, s * u, 0.056, 0.084, 0.088, black);
      b.box(-4.081, 1.87, s * (u + 0.087), 0.046, 0.052, 0.22, steel);
    }
    for (const y of [1.4, 2.24, 3.15]) b.box(-4.04, y, s * 1.04, 0.05, 0.1, 0.21, steel);
    b.box(-4.028, 3.47, s * 1.02, 0.044, 0.065, 0.21, red, 1);
  }
}

// An armoured truck: steel plates, slits for windows, and doors at the back that
// stay open once it is broken into, with the bags inside until somebody takes them.
const plate = 0x3d474d, gold = 0xf2b624;
function strongBox(b, near, { broken, taken }) {
  b.box(-1.1, 3.46, 0, 5.74, 0.14, 2.34, plate);
  b.box(-1.1, 1.05, 0, 5.74, 0.14, 2.34, plate);
  b.box(1.72, 2.26, 0, 0.1, 2.5, 2.34, plate);
  for (const s of [-1, 1]) {
    const z = s * 1.175;
    b.box(-1.1, 2.26, s * 1.12, 5.74, 2.5, 0.1, plate);
    b.box(-1.1, 1.55, z, 5.76, 0.34, 0.04, gold);
    b.box(-1.1, 1.3, z, 5.76, 0.07, 0.04, white);
    // The coin.
    b.cylinder(-1.1, 2.56, s * 1.2, 0.5, 0.05, gold, 0, 1, 24, Math.PI / 2);
    b.cylinder(-1.1, 2.56, s * 1.222, 0.41, 0.03, black, 0, 1, 24, Math.PI / 2);
    const sign = [[0.17, 0.17], [0.06, 0.24], [-0.09, 0.23], [-0.17, 0.13], [-0.09, 0.02], [0.09, -0.03], [0.17, -0.13], [0.09, -0.23], [-0.06, -0.24], [-0.17, -0.17]];
    b.tube(sign.map(([x, y]) => [-1.1 + s * x, 2.56 + y, s * 1.245]), 0.032, gold);
    b.bar([-1.1, 2.24, s * 1.245], [-1.1, 2.88, s * 1.245], 0.022, gold);
    // The doors hinge on the corners.
    const open = broken !== undefined;
    b.box(open ? -4.5 : -3.97, 2.26, s * (open ? 1.24 : 0.575), open ? 1.1 : 0.08, 2.3, open ? 0.08 : 1.12, plate);
    if (!open) {
      b.box(-4.02, 1.55, s * 0.575, 0.03, 0.34, 1.1, gold);
      b.box(-4.03, 2.35, s * 0.16, 0.05, 0.42, 0.07, silver);
    }
    b.box(-4.0, 3.44, s * 0.95, 0.06, 0.09, 0.22, red, 1);
    if (!near) continue;
    for (const x of [-3.6, 1.35]) b.box(x, 2.72, s * 1.185, 0.44, 0.16, 0.03, black);
    for (const x of [-3.9, -2.45, 0.25, 1.68]) for (const y of [1.9, 2.3, 2.7, 3.1, 3.35]) b.box(x, y, s * 1.178, 0.045, 0.045, 0.03, steel);
  }
  for (const s of [-1, 1]) b.box(1.3, 3.6, s * 0.8, 0.22, 0.14, 0.22, amber, 1);
  if (broken === undefined) return;
  b.box(-1.1, 1.14, 0, 5.5, 0.03, 2.1, 0x596066);
  if (taken) return;
  for (const [x, z, h] of [[-3.3, -0.55, 0.5], [-3.35, 0.2, 0.56], [-3.2, 0.75, 0.46], [-2.6, -0.3, 0.6], [-2.55, 0.5, 0.52]]) {
    b.ball(x, 1.16 + h / 2, z, 0.3, h * 0.55, 0.29, 0xb7a274);
    b.cylinder(x, 1.2 + h, z, 0.08, 0.16, 0x8c7750);
  }
}

function platform(b, near) {
  for (const s of [-1, 1]) {
    const z = s * 0.83;
    b.box(-1.1, deckHeight - 0.035, z, 5.89, 0.07, 0.57, steel);
    b.box(-1.1, deckHeight + 0.03, s * 1.15, 5.93, 0.105, 0.07, amber, 2);
    b.box(1.81, 1.62, s * 1.08, 0.095, 1.4, 0.1, amber, 2);
    b.bar([1.78, 1.89, s * 1.09], [1.06, 1.04, s * 1.09], 0.045, black);
    if (!near) continue;
    for (let i = 0; i < 33; i++) b.box(-3.96 + i * 0.175, deckHeight + 0.005, z, 0.055, 0.012, 0.38, black);
    for (let i = 0; i < 12; i++)
      b.box(-3.88 + i * 0.49, 0.91, s * 1.186, 0.25, 0.054, 0.015, i % 2 ? white : red, 1);
    b.box(2.48, 2.929, s * 0.61, 0.28, 0.15, 0.44, amber, 1);
  }
  b.box(1.81, 2.29, 0, 0.1, 0.12, 2.23, amber, 2);
  b.box(2.48, 2.825, 0, 0.29, 0.077, 1.8, black);
  for (let i = 0; i < 6; i++) b.box(1.82, 1.23 + i * 0.175, 0, 0.057, 0.045, 2.14, black);
}

function ramps(body) {
  const b = new Batch(),
    length = Math.hypot(rampLength, deckHeight);
  for (const s of [-1, 1]) {
    b.box(-length / 2, -0.04, s * 0.83, length, 0.08, 0.6, steel);
    b.box(-length / 2, 0, s * 1.115, length, 0.06, 0.06, amber, 1);
    for (let i = 0; i < 20; i++) b.box(-0.1 - i * 0.193, 0, s * 0.83, 0.044, 0.025, 0.44, black);
  }
  const rail = b.build(body, tail, deckHeight, 0);
  rail.rotation.z = Math.atan2(deckHeight, rampLength);
  rail.visible = false;
  return rail;
}

// Both trucks share a cab-over chassis. Local +X is the front bumper.
export function truckModel(scene, car, distant, seated, passenger) {
  const closed = car.type === 'boxTruck',
    fire = car.service === 1,
    strong = closed && car.armored,
    color = fire ? 0xd81e27 : strong ? plate : closed ? teal : amber;
  const b = new Batch(),
    stops = new Batch();
  b.box(0, 0.58, 0, 7.96, 0.37, 1.53, black);
  b.box(-1.075, 0.89, 0, 5.95, 0.19, 2.35, black);
  b.box(3, 1.205, 0, 2.11, 0.59, 2.27, color, 2);
  b.box(2.01, 2, 0, 0.11, 1.55, 2.23, color, 2);
  b.box(2.93, 2.7, 0, 1.98, 0.2, 2.29, color, 2);
  b.box(3.98, 0.61, 0, 0.22, 0.48, 2.32, black);
  b.box(4.054, 1.12, 0, 0.056, 0.68, 1.32, black);
  b.box(-3.99, 0.64, 0, 0.185, 0.32, 2.34, black);
  if (!seated) b.box(3.953, 2.05, 0, 0.037, 1.16, 2.18, 0x274052, 0, distant ? '' : 'tint', null, 0, 0, 0.13);
  for (const s of [-1, 1]) {
    const z = s * 1.103;
    b.box(2.18, 2, z, 0.26, 1.36, 0.08, color, 2);
    b.bar([4.03, 1.41, z], [3.86, 2.66, z], 0.078, black);
    if (!seated) b.box(3.08, 2.03, z, 1.7, 1.15, 0.036, 0x274052, 0, distant ? '' : 'tint');
    b.box(3.62, 0.7, s * 0.99, 0.93, 0.53, 0.3, color, 2);
    b.box(4.092, 0.756, s * 0.87, 0.031, 0.15, 0.41, 0xfff3cd, 1);
    b.box(-4.088, 0.66, s * 0.85, 0.025, 0.145, 0.44, red, 1);
    stops.box(-4.105, 0.66, s * 0.85, 0.019, 0.13, 0.41, 0xff4940, 1);
    if (distant) {
      for (const x of [-2.55, 2.55]) b.cylinder(x, 0.44, s, 0.44, 0.36, black, 0, 1, 14, Math.PI / 2);
      continue;
    }
    // Recessed fuel tank, steps, mud guards, mirror and marker lights.
    b.box(-0.15, 0.59, s * 0.88, 2.72, 0.38, 0.41, steel);
    for (let i = 0; i < 3; i++) b.box(-1.09 + i * 0.94, 0.59, s * 0.88, 0.08, 0.4, 0.43, black);
    for (const y of [0.4, 0.63]) b.box(3.44, y, s * 1.13, 0.58, 0.07, 0.22, silver);
    for (const x of [-3.11, 1.98]) b.box(x, 0.47, s * 0.968, 0.09, 0.64, 0.43, black);
    b.box(2.56, 1.43, s * 1.145, 0.25, 0.065, 0.055, black);
    b.bar([3.85, 2.56, z], [4.07, 2.43, s * 1.375], 0.035, black);
    b.box(4.075, 2.15, s * 1.375, 0.106, 0.57, 0.248, black);
    b.box(4.01, 2.16, s * 1.375, 0.026, 0.49, 0.204, silver, 3);
    b.box(4.098, 0.75, 1.09 * s, 0.033, 0.16, 0.064, amber, 1);
    b.box(3.931, 2.71, s * 0.915, 0.035, 0.064, 0.21, white, 1);
    b.box(2.72, 1.385, s * 0.56, 0.66, 0.19, 0.68, black);
    b.box(2.39, 1.775, s * 0.56, 0.18, 0.92, 0.64, black);
    if (!peopleReady() && (s === 1 ? car.driver : car.passenger) && (!seated || (s === 1) === passenger)) {
      b.ball(2.74, 1.76, s * 0.56, 0.2, 0.35, 0.25, 0x284665);
      b.ball(2.79, 2.17, s * 0.56, 0.133, 0.172, 0.134, 0xc48361);
      b.ball(2.75, 2.27, s * 0.56, 0.134, 0.102, 0.145, black);
      for (const a of [-1, 1])
        b.bar([2.77, 1.92, s * 0.56 + a * 0.21], [3.15, 1.87, s * 0.56 + a * 0.18], 0.061, 0xc48361);
    }
  }
  const rig = fire && fireBody(b, !distant);
  if (!closed) platform(b, !distant);
  else if (strong) strongBox(b, !distant, strong);
  else if (!fire) closedBox(b, !distant);
  if (!distant) {
    b.shade(0, 0, 0, 8.6, 2.65);
    for (let i = 0; i < 5; i++) b.box(4.09, 0.9 + i * 0.11, 0, 0.029, 0.037, 1.27, steel, 3);
    for (const x of [-4.09, 4.093]) b.box(x, 0.53, 0, 0.028, 0.157, 0.5, white);
    b.box(3.695, 1.57, 0, 0.5, 0.24, 2.19, black);
    b.box(3.48, 1.73, 0.56, 0.24, 0.177, 0.74, black);
    b.box(3.351, 1.73, 0.56, 0.021, 0.12, 0.62, 0x77cac3, 1);
    b.box(3.422, 1.58, -0.08, 0.064, 0.162, 0.27, 0x455965);
    for (const s of [-1, 1]) b.bar([3.966, 1.57, s * 0.93], [3.964, 1.64, s * 0.22], 0.019, black);
  }
  const body = b.build(scene);
  body.userData.truck = true;
  if (rig) rig(body);
  if (distant) return body;
  if (peopleReady()) {
    staffed(body, car.id, [2.8, 2.19, 0.56], [3.13, 1.86, 0.19], true);
    if (car.passenger && !passenger)
      body.add(occupant(resident({ index: 17 }), {
        eyes: [2.76, 2.19, -0.56], hands: [[3, 1.65, -0.66], [3, 1.65, -0.46]], close: seated, shins: true,
      }));
  }
  body.userData.wheels = [];
  for (const s of [-1, 1]) for (const x of [-2.55, 2.55]) body.userData.wheels.push(heavyWheel(body, x, s));
  body.userData.brake = stops.build(body);
  if (!closed) body.userData.ramp = ramps(body);
  const steering = steeringWheel(body, 3.176, 1.835, 0.56), turned = {};
  if (seated) {
    const head = new T.Euler();
    body.userData.cockpit = {
      update(camera, item, yaw, pitch, delta) {
        steering.rotation.x = glide(turned, -(item.steer || 0) * 3, delta, wheelTurn);
        body.localToWorld(camera.position.set(2.718, 2.19, passenger ? -0.56 : 0.56));
        head.set(pitch - 0.16, -Math.PI / 2 - yaw, 0, 'YXZ');
        camera.quaternion.setFromEuler(head).premultiply(body.quaternion);
      },
    };
  }
  return body;
}

// Place the load relative to the rendered chassis, including suspension and
// network interpolation. Both vehicles keep their own normal mesh lifetime.
export function drawLoad(truck, body, car, load, fraction) {
  const q = loadPose(truck, car, fraction);
  const ramp = body.userData.ramp;
  if (ramp) {
    ramp.visible = q.extension > 0;
    ramp.scale.x = q.extension;
  }
  load.position.set(q.x, q.y, q.z).applyQuaternion(body.quaternion).add(body.position);
  load.rotation.set(0, -q.angle, q.pitch, 'YXZ');
  load.quaternion.premultiply(body.quaternion);
  if (load.userData.contactShadow) load.userData.contactShadow.visible = false;
  for (const wheel of load.userData.wheels || []) {
    wheel.position.y = wheel.userData.radius;
    wheel.rotation.z = (-q.x / wheel.userData.radius) * Math.sign(wheel.position.z);
  }
}
