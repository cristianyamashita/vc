// The crews that mend the city: the flatbed truck with a crane behind the cab,
// two workers, their cones and beacons. The rules are in upkeep.js.
import * as T from 'three';
import { fallenPose } from './damage.js';
import { vehicleHash } from './drivetrain.js';
import { fuelPickup } from './fuel-view.js';
import { Batch, canvasMap, person } from './models.js';
import { strings } from './strings.js';
import { pieceTop } from './thrown.js';
import { truckModel } from './truck-model.js';
import { crane, doorOf, hoistPose, inFrame, lieOf, needsCrane, propOf, sideOf, steps, working } from './upkeep.js';
import { clamp, dist, height, mix, PI } from './world.js';

const { abs, acos, atan2, cos, hypot, max, min, sin } = Math;
const black = 0x17212c, steel = 0x899ba6, amber = 0xffac1d, orange = 0xff5a14, white = 0xf3f1e8;
const shortest = 3.1, longest = 12; // of the boom, in metres
const unit = new T.CylinderGeometry(1, 1, 1, 8);
const up = new T.Vector3(0, 1, 0), span = new T.Vector3();

let halo;
function lamp(parent, x, y, z) {
  if (!halo) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const c = canvas.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,240,200,1)');
    g.addColorStop(0.12, 'rgba(255,170,40,.9)');
    g.addColorStop(0.36, 'rgba(255,130,10,.32)');
    g.addColorStop(1, 'rgba(255,120,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    halo = new T.SpriteMaterial({ map, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.85 });
  }
  const sprite = new T.Sprite(halo);
  sprite.position.set(x, y, z);
  sprite.scale.setScalar(1.05);
  parent.add(sprite);
  return sprite;
}

function lettering(text) {
  return canvasMap('crew-' + text, 768, 160, (c, w, h) => {
    c.fillStyle = '#17212c';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffac1d';
    for (const x of [0, w - 74])
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.moveTo(x + i * 20, h);
        c.lineTo(x + i * 20 + 34, 0);
        c.lineTo(x + i * 20 + 44, 0);
        c.lineTo(x + i * 20 + 10, h);
        c.fill();
      }
    c.fillStyle = '#fff6df';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 92px Arial, "Hiragino Sans", "Noto Sans JP", sans-serif';
    c.fillText(text, w / 2, h / 2 + 5, w - 180);
  });
}

function cone(parent, x, z) {
  const b = new Batch();
  b.box(0, 0.02, 0, 0.42, 0.04, 0.42, orange);
  b.cylinder(0, 0.35, 0, 0.155, 0.64, orange, 0, 0.2, 14);
  b.cylinder(0, 0.37, 0, 0.115, 0.13, white, 0, 0.72, 14);
  b.shade(0, 0, 0, 0.5, 0.5, 0.6);
  return b.build(parent, x, 0.012, z);
}

// A bar between two points that move.
function rod(parent, radius, material) {
  const mesh = new T.Mesh(unit, material);
  mesh.castShadow = true;
  parent.add(mesh);
  return (a, b) => {
    span.subVectors(b, a);
    const length = max(0.001, span.length());
    mesh.position.addVectors(a, b).multiplyScalar(0.5);
    mesh.scale.set(radius, length, radius);
    mesh.quaternion.setFromUnitVectors(up, span.divideScalar(length));
    return mesh;
  };
}
let cableMaterial;

function craneTruck(scene, u, distant, staffed, name) {
  const body = truckModel(scene, { ...u, driver: staffed && 'crew', passenger: staffed && 'crew' }, distant, false);
  const b = new Batch();
  // The column stands in the gap between the cab and the headboard.
  b.box(crane.x, 1.06, 0, 0.21, 0.5, 1.5, black);
  b.cylinder(crane.x, 1.98, 0, 0.1, 2.1, amber, 0, 1, 14);
  b.cylinder(crane.x, 2.98, 0, 0.17, 0.13, black, 0, 1, 16);
  if (!distant)
    for (const s of [-1, 1]) {
      b.face(3.02, 1.225, s * 1.142, 1.66, 0.35, lettering(name), 0xffffff, undefined, 0, s > 0 ? 0 : PI);
      // Tool lockers under the platform.
      b.box(-0.95, 0.69, s * 1.02, 1.3, 0.42, 0.24, amber, 2);
      b.box(-0.95, 0.75, s * 1.145, 0.2, 0.05, 0.02, black);
    }
  b.build(body);
  const legs = new Batch();
  for (const s of [-1, 1]) {
    legs.box(crane.x - 0.05, 0.74, s * 1.36, 0.16, 0.16, 0.62, amber);
    legs.cylinder(crane.x - 0.05, 0.4, s * 1.6, 0.05, 0.72, steel, 3);
    legs.box(crane.x - 0.05, 0.05, s * 1.6, 0.34, 0.06, 0.34, black);
  }
  const state = body.userData;
  state.legs = legs.build(body);

  // The slewing head turns, the boom tilts on it and its sections slide out.
  const head = new T.Group();
  head.position.set(crane.x, crane.y, 0);
  body.add(head);
  const h = new Batch();
  h.box(-0.05, 0.02, 0, 0.42, 0.2, 0.34, black);
  for (const s of [-1, 1]) h.box(0, 0.14, s * 0.14, 0.24, 0.3, 0.035, amber);
  h.build(head);
  const boom = new T.Group();
  head.add(boom);
  const sections = [0, 1, 2, 3].map((i) => {
    const s = new Batch(), size = 0.23 - i * 0.038;
    s.box(1.5, 0.16, 0, 3, size, size * 0.86, i % 2 ? white : amber);
    s.box(2.95, 0.16, 0, 0.09, size + 0.03, size * 0.86 + 0.03, black);
    if (i === 3) s.cylinder(3.06, 0.13, 0, 0.075, 0.07, black, 0, 1, 14, PI / 2);
    return s.build(boom);
  });
  cableMaterial ??= new T.MeshStandardMaterial({ color: 0x20262c, roughness: 0.6, metalness: 0.5 });
  const strut = rod(head, 0.045, cableMaterial), cable = rod(scene, 0.017, cableMaterial);
  const slings = [0, 1, 2, 3].map(() => rod(scene, 0.013, cableMaterial));
  const hook = new Batch();
  hook.box(0, 0.12, 0, 0.13, 0.2, 0.11, amber);
  hook.tube([[0, 0.02, 0], [0, -0.07, 0], [0.05, -0.12, 0], [0.09, -0.08, 0]], 0.018, black);
  const block = hook.build(scene);
  block.name = 'crane-hook';
  const loose = [cable(up, new T.Vector3()), ...slings.map((s) => s(up, new T.Vector3())), block];
  // They hang in the world and go when the truck does.
  body.addEventListener('removed', () => {
    loose.forEach((o) => o.removeFromParent());
    block.children.forEach((o) => o.geometry.dispose());
  });

  const side = sideOf(u);
  state.cones = [[-5.3, -side * 1.35], [-6.9, -side * 0.55], [-8.5, side * 0.3], [5.4, -side * 1.35]].map(([x, z]) => cone(body, x, z));
  state.beacons = [-1, 1].map((s) => lamp(body, 2.48, 3.04, s * 0.61));

  const tip = new T.Vector3(), foot = new T.Vector3(), end = new T.Vector3(), a = new T.Vector3();
  state.aim = (arm, hold, corners) => {
    head.rotation.y = arm.a;
    boom.rotation.z = arm.e;
    const slide = (arm.l - shortest) / 3;
    sections.forEach((s, i) => (s.position.x = i * slide));
    strut(foot.set(0.16, -0.32, 0), end.set(1.15 * cos(arm.e), 1.15 * sin(arm.e), 0));
    body.updateMatrixWorld(true);
    boom.localToWorld(tip.set(arm.l - 0.02, 0.07, 0));
    if (hold) a.copy(hold);
    else a.copy(tip).setY(tip.y - 0.55);
    block.position.copy(a);
    block.rotation.y = arm.a;
    cable(tip, end.copy(a).setY(a.y + 0.2));
    slings.forEach((sling, i) => {
      const mesh = loose[i + 1];
      mesh.visible = !!corners;
      if (corners) sling(end.copy(a).setY(a.y - 0.1), corners[i]);
    });
  };
  return body;
}

// Where the hook has to be, in the world, or nothing when the boom is at rest.
const grip = new T.Vector3(), corners = [0, 1, 2, 3].map(() => new T.Vector3());
function hookFor(w, u, body, load, tick) {
  const { task } = u;
  if (u.phase !== 'work') return null;
  if (u.kind === 'tow') {
    const car = load?.car ?? w.cars.find((c) => c.id === u.car);
    if (!car) return null;
    const tall = car.type === 'moto' ? 1 : 1.62;
    if (!u.cargo) {
      if (!task) return null;
      grip.set(car.x, car.y + tall + 0.85, car.z);
      return { hold: grip, firm: task.step === 'strap' };
    }
    if (!load) return null;
    const { hung } = hoistPose(u, tick);
    if (hung <= 0) return null;
    const { g } = load;
    g.updateMatrixWorld(true);
    grip.set(0, tall + 0.85, 0).applyMatrix4(g.matrixWorld);
    // Straps around the wheels, or around the frame of a motorcycle.
    const l = car.type === 'moto' ? 0.4 : 1.3, b = car.type === 'moto' ? 0.2 : 0.9;
    corners.forEach((v, i) => v.set(i < 2 ? l : -l, car.type === 'moto' ? 0.55 : 0.42, i % 2 ? b : -b).applyMatrix4(g.matrixWorld));
    return { hold: grip, firm: true, corners };
  }
  const o = task && propOf(task.id), hit = task && w.broken?.[task.id];
  if (!o || !hit || !(needsCrane(o) || (hit.d > 2 && !task.far))) return null;
  // Just above the middle, so that the foot hangs down.
  grip.set(o.x, o.y + pieceTop(o) * (o.kind === 'tree' ? 0.42 : 0.66), o.z).applyMatrix4(fallenPose(o, hit, tick));
  return { hold: grip, firm: task.step !== 'walk' };
}

const turnTo = (from, to) => from + atan2(sin(to - from), cos(to - from));
function follow(arm, body, hook, delta) {
  let a = PI, e = 0.02, l = shortest;
  if (hook) {
    const q = body.worldToLocal(span.copy(hook.hold));
    const x = q.x - crane.x, r = max(0.6, hypot(x, q.z)), rise = max(q.y + 1.1 - crane.y, 0.9);
    a = atan2(-q.z, x);
    l = clamp(hypot(r, rise), shortest, longest);
    e = r < l ? acos(r / l) : atan2(rise, r);
    // Too far: point at it and let the cable run out.
    if (hypot(r, rise) > longest) e = 0.42;
  }
  if (!arm.ready) Object.assign(arm, { a, e, l, ready: true });
  const k = 1 - Math.exp(-delta * (hook?.corners ? 9 : 2.6));
  // Up and in before it turns, so that it never sweeps through the cab.
  arm.a = mix(arm.a, turnTo(arm.a, a), k);
  arm.e = mix(arm.e, max(e, abs(turnTo(arm.a, a) - arm.a) > 0.25 ? 0.5 : 0), k);
  arm.l = mix(arm.l, l, k);
}

// The worker who does the work follows the rules exactly.
function lead(w, u, tick) {
  const { task } = u;
  if (u.phase === 'pack') {
    const f = clamp((tick - u.since) / max(1, u.lasts - 24), 0, 1), to = doorOf(u);
    if (f >= 1 && tick - u.since > u.lasts - 14) return null;
    return { from: u.from, to, f };
  }
  if (!task) return { to: u.spot ?? doorOf(u), f: 1 };
  if (u.kind === 'tow' && task.step === 'raise')
    return { from: task.from, to: task.to, f: clamp((tick - task.at) / steps(task.from, task.to), 0, 1), look: u.site };
  const f = clamp((tick - task.at) / task.lasts, 0, 1);
  if (task.step === 'walk') return { from: task.from, to: task.to, f };
  if (task.step === 'bring' && task.far) return { from: task.from, to: task.to, f, toil: 'carry' };
  const kneel = task.step === (u.kind === 'tow' ? 'strap' : 'secure');
  const at = u.kind === 'mend' ? propOf(task.id) : w.cars.find((c) => c.id === u.car);
  return { to: u.spot, f: 1, look: at, toil: kneel ? 'kneel' : u.kind === 'tow' ? '' : 'reach' };
}
// The other one takes the opposite end of light pieces and works the crane for
// heavy ones, from beside the truck.
function mate(w, u, tick) {
  const side = sideOf(u);
  if (u.phase === 'pack') return tick - u.since > u.lasts - 14 ? null : { to: doorOf(u) };
  const levers = inFrame(u, 0.95, side * 1.72), { task } = u;
  const o = task?.id && propOf(task.id), hit = task?.id && w.broken?.[task.id];
  if (!o || !hit || needsCrane(o) || (hit.d > 2 && !task.far))
    return { to: levers, look: u.site, toil: task && task.step !== 'walk' ? 'levers' : '' };
  const [x, z] = lieOf(o, hit), C = cos(hit.a), S = sin(hit.a);
  const [near, away] = [task.near ?? task.to, 1.15];
  if (task.step === 'walk' && task.far) return { to: [x + C * away, z + S * away], look: { x, z } };
  if (task.step === 'bring') {
    const f = clamp((tick - task.at) / task.lasts, 0, 1);
    return { to: [mix(x, o.x, f) + C * away, mix(z, o.z, f) + S * away], look: { x: near[0], z: near[1] }, toil: 'carry', brisk: true };
  }
  // Out of the way of the piece that is coming up.
  return { to: [o.x + C * away - S * 0.4, o.z + S * away + C * 0.4], look: o, toil: task.step === 'raise' ? 'reach' : '' };
}

export function upkeepView() {
  const arms = new Map(), mates = new Map();
  function worker(place, u, i, scene, actor, delta) {
    const key = u.id + '-' + i;
    let at = mates.get(key);
    if (!place) return void mates.delete(key);
    const [X, Z] = place.from ? [mix(place.from[0], place.to[0], place.f), mix(place.from[1], place.to[1], place.f)] : place.to;
    if (!at || hypot(X - at.x, Z - at.z) > 14) mates.set(key, (at = { x: X, z: Z, a: u.a, v: 0 }));
    const dx = X - at.x, dz = Z - at.z, d = hypot(dx, dz);
    const walking = place.from ? place.f < 1 : d > 0.12;
    // The second worker walks there by themself.
    const step = place.from ? d : min(d, delta * (place.brisk ? 2.6 : 1.9));
    if (d > 1e-4) {
      at.x += (dx / d) * step;
      at.z += (dz / d) * step;
    }
    at.v = walking ? 1.5 : 0;
    let face = at.a;
    if (walking) face = place.from ? atan2(place.to[1] - place.from[1], place.to[0] - place.from[0]) : atan2(dz, dx);
    else if (place.look) face = atan2(place.look.z - at.z, place.look.x - at.x);
    at.a = turnTo(at.a, at.a + atan2(sin(face - at.a), cos(face - at.a)) * (1 - Math.exp(-delta * 7)));
    const y = u.floor === 'G' ? height(at.x, at.z) : u.y;
    const g = actor({ id: key, x: at.x, y, z: at.z, a: at.a, v: at.v, floor: u.floor }, key, () =>
      person(scene, 40 + (vehicleHash(u.id) % 60) * 2 + i, 0x27435e, null, false, false, 'worker'));
    if (g) g.userData.toil = walking && place.toil !== 'carry' ? '' : place.toil || '';
  }
  // One person with a can, out of a pickup
  function fuel(u, w, scene, actor, q, delta, tick, near) {
    const distant = dist(u, q) > near, out = working(u) && !(u.phase === 'pack' && w.tick - u.since > u.lasts - 14) && !(u.phase === 'open' && w.tick - u.since < 12);
    const g = actor(u, 'fuel:' + u.id + distant + out, () => fuelPickup(scene, u, distant, !out));
    if (!g) return;
    const { lamps, can, brake } = g.userData;
    if (u.floor === 'G') g.rotation.z += atan2(height(u.x + 1.6 * cos(u.a), u.z + 1.6 * sin(u.a)) - height(u.x - 1.6 * cos(u.a), u.z - 1.6 * sin(u.a)), 3.2);
    if (brake) brake.visible = working(u);
    lamps.forEach((o, i) => (o.visible = u.phase !== 'parked' && (w.tick % 24 < 12) === !i));
    const place = out ? (u.phase === 'open' ? { to: doorOf(u), f: 1 } : lead(w, u, tick)) : null;
    if (place && u.phase === 'work') place.toil = u.task?.step === 'pour' ? 'reach' : '';
    worker(place, u, 0, scene, actor, delta);
    const at = mates.get(u.id + '-0');
    can.visible = !!place && !!at;
    if (!can.visible) return;
    const pouring = u.task?.step === 'pour', [forward, side] = pouring ? [0.48, 0] : [0.05, 0.36];
    can.position.set(at.x + forward * cos(at.a) - side * sin(at.a), (u.floor === 'G' ? height(at.x, at.z) : u.y) + (pouring ? 0.72 : 0.32), at.z + forward * sin(at.a) + side * cos(at.a));
    can.rotation.set(0, -at.a, pouring ? -0.9 : 0, 'YXZ');
  }
  // `loads` holds the cars that were drawn on a carrier.
  return (w, { scene, actor, q, delta, fraction = 1, loads, near }) => {
    const seen = new Set();
    const lang = max(0, ['en', 'pt', 'ja'].indexOf(document.documentElement.lang.slice(0, 2)));
    const name = strings.cityUpkeep[lang], tick = w.tick - 1 + fraction;
    for (const u of w.crews ?? []) {
      if (u.kind === 'fuel') {
        fuel(u, w, scene, actor, q, delta, tick, near);
        continue;
      }
      const busy = working(u), out = busy && !(u.phase === 'open' && w.tick - u.since < 12);
      const distant = dist(u, q) > near;
      const back = u.phase === 'pack' && w.tick - u.since > u.lasts - 14;
      const g = actor(u, 'crew:' + u.id + distant + (out && !back) + name, () =>
        craneTruck(scene, u, distant, !out || back, name));
      if (!g) continue;
      seen.add(u.id);
      const state = g.userData;
      if (u.floor === 'G') {
        const dx = 2 * cos(u.a), dz = 2 * sin(u.a);
        g.rotation.z += atan2(height(u.x + dx, u.z + dz) - height(u.x - dx, u.z - dz), 4);
      }
      if (state.brake) state.brake.visible = u.phase !== 'drive' && u.phase !== 'leave';
      state.legs.visible = busy;
      state.beacons.forEach((lamp, i) => (lamp.visible = u.phase !== 'parked' && (w.tick % 24 < 12) === !i));
      const shown = u.phase === 'open' ? (w.tick - u.since) / 11 : u.phase === 'work' ? 9 : u.phase === 'pack' ? (u.lasts - (w.tick - u.since)) / 9 : 0;
      state.cones.forEach((o, i) => (o.visible = shown > i));
      const load = loads.get(u.cargo);
      if (load) {
        const p = hoistPose(u, tick);
        load.g.position.set(p.x, p.y, p.z).applyQuaternion(g.quaternion).add(g.position);
        load.g.rotation.set(0, -p.angle, 0, 'YXZ');
        load.g.quaternion.premultiply(g.quaternion);
        if (load.g.userData.contactShadow) load.g.userData.contactShadow.visible = false;
      }
      g.updateMatrixWorld(true);
      const hook = hookFor(w, u, g, load, w.tick);
      if (!arms.has(u.id)) arms.set(u.id, {});
      const arm = arms.get(u.id);
      follow(arm, g, hook, delta);
      state.aim(arm, hook?.firm && hook.hold, hook?.corners);
      worker(out && !back ? (u.phase === 'open' ? { to: doorOf(u), f: 1 } : lead(w, u, tick)) : null, u, 0, scene, actor, delta);
      worker(out && !back ? mate(w, u, tick) : null, u, 1, scene, actor, delta);
    }
    for (const id of arms.keys())
      if (!seen.has(id)) {
        arms.delete(id);
        for (const i of [0, 1]) mates.delete(id + '-' + i);
      }
  };
}
