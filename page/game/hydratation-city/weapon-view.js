import { bulletMarks } from './bullet-marks.js';
import * as T from 'three';
import { holds, magazineBody, swapAt, weaponBody } from './arsenal.js';
import { sparring } from './blows.js';
import { gunDebris } from './gun-debris.js';
import { disposeActor } from './models.js';
import { hasPiece, ownArms, peopleReady } from './people.js';
import { resident } from './residents.js';
import { swapSounds, upTicks, weapons } from './weapons.js';
import { height } from './world.js';

const { abs, cos, exp, max, min, sin } = Math;
const ease = (rate, delta) => 1 - exp(-rate * delta);

function burst() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.translate(64, 64);
  x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const long = 34 + ((i * 37) % 28);
    x.rotate((Math.PI * 2) / 7);
    const g = x.createLinearGradient(0, 0, long, 0);
    g.addColorStop(0, '#ffe9b0');
    g.addColorStop(1, '#ff7a1800');
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(0, -9);
    x.lineTo(long, 0);
    x.lineTo(0, 9);
    x.fill();
  }
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 40);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.35, '#ffd98acc');
  g.addColorStop(1, '#ff8a2000');
  x.fillStyle = g;
  x.fillRect(-64, -64, 128, 128);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export function weaponView(scene, bind) {
  const rig = new T.Group(), sight = new T.Group();
  rig.add(sight);
  scene.add(rig);
  const toCamera = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2);
  const held = new Map(), stances = new Map(), carriers = new Map(), effects = [];
  const marks = bulletMarks(scene), debris = gunDebris(scene);
  let seen = -Infinity;
  const side = new T.Vector3(), rise = new T.Vector3(), along = new T.Vector3(), carried = new T.Vector3(), still = new T.Vector3();
  const spark = new T.IcosahedronGeometry(1, 1), ball = new T.IcosahedronGeometry(1, 4);
  let warm = 3;
  const spar = sparring();
  let flare, arms, worn = '', key = '', drawn = 0, zoom = 0, stride = 0, low = false;
  const swing = new T.Vector2(), last = new T.Vector2();
  const from = new T.Vector3(), to = new T.Vector3(), turn = new T.Quaternion(), euler = new T.Euler();

  const body = (weapon, own) => weaponBody(weapon, { low, bind, own });
  // How far a change of magazine is, from 0 to 1.
  function changing(w, weapon, change, fraction) {
    if (change?.item !== weapon) return;
    return min(1, max(0, (w.tick + fraction - change.from) / (change.until - change.from)));
  }
  // How somebody holds their weapon right now. A player carries it low and brings
  // it up to aim, as `aiming` tells. An officer who draws one points it, except
  // while running. A shot brings it up at once.
  function stance(w, who, aiming, delta, fraction) {
    let s = stances.get(who.id);
    if (!s) stances.set(who.id, (s = { raise: 0, last: -Infinity }));
    const shot = w.shots?.findLast((o) => (o.companion ? 'noa-cover' : o.by) === who.id);
    if (shot) s.last = shot.tick;
    const age = w.tick - s.last + fraction;
    const up = (aiming ?? abs(who.v || 0) < 3.6) || (age >= 0 && age < upTicks);
    s.raise += (up - s.raise) * ease(!up ? 6 : age < 4 ? 45 : 15, delta);
    s.kick = age >= 0 && age < 7 ? (1 - age / 7) ** 2 : 0;
    s.loaded = !(who.readyAt > w.tick);
    return s;
  }
  // Third person: put the weapon in the hands of a person about to be posed.
  function carry(actor, w, who, { pitch, own, aiming, far, delta, fraction, change }) {
    const weapon = actor.userData.armed;
    const hold = (actor.userData.hold ??= { weapon, spec: holds[weapon], object: actor.add(body(weapon)).children.at(-1) });
    const f = changing(w, weapon, change, fraction), busy = f !== undefined;
    if (busy) {
      hold.box ??= actor.add(magazineBody(weapon)).children.at(-1);
      hold.motion ??= swapAt(weapon, 0);
    }
    hold.swap = busy ? swapAt(weapon, f, hold.motion) : null;
    const s = stance(w, who, aiming, delta, fraction), { raise, kick } = s, loaded = s.loaded && !(f < 0.72);
    // Rooms report the aim of the others in steps.
    s.pitch = own ? pitch : (s.pitch ?? pitch) + (pitch - (s.pitch ?? pitch)) * ease(18, delta);
    // On a board or on skates the other arm keeps the balance.
    Object.assign(hold, { pitch: s.pitch, raise, kick, short: !weapons[weapon].long, high: who.leaning ? 0.17 : 0, single: !!actor.userData.skating });
    hold.object.userData.show(far, loaded);
    carriers.set(who.id, actor);
  }

  let box, boxed = '', motion;
  // The sleeves and hands of the player. Without a weapon the hands are closed.
  function dress(gun, outfit) {
    const id = gun + outfit.id;
    if (!peopleReady() || worn === id) return;
    worn = id;
    if (arms) {
      disposeActor(arms.mesh);
      sight.remove(arms.mesh);
    }
    arms = ownArms(resident({ ...outfit, index: 1, weapon: gun || 'pistol' }));
    sight.add(arms.mesh);
  }
  function emptyHands(camera, { outfit, pose, delta, t }) {
    for (const object of held.values()) object.visible = false;
    dress('', outfit);
    stride += delta * (4 + 1.6 * abs(pose.v || 0));
    arms?.pose(null, Object.assign(spar, { sway: 0.004 * sin(t * 1.8) + 0.012 * min(1, abs(pose.v || 0) / 3) * sin(stride) }));
    rig.position.copy(camera.position);
    rig.quaternion.copy(camera.quaternion).multiply(toCamera);
  }
  function firstPerson(w, p, camera, { gun, pose, delta, fraction, t, aimed, outfit, still, feel, change, single, out = 1 }) {
    if (gun !== key) {
      key = gun;
      drawn = 0;
      if (!held.has(gun)) {
        const object = body(gun, true);
        held.set(gun, object);
        sight.add(object);
      }
      for (const [name, object] of held) object.visible = name === gun;
    }
    const spec = holds[gun], object = held.get(gun);
    dress(gun, outfit);
    const { kick, loaded } = stance(w, p, true, delta, fraction);
    const f = changing(w, gun, change, fraction), busy = f !== undefined;
    if (busy && boxed !== gun) {
      if (box) sight.remove(box);
      sight.add((box = magazineBody(gun)));
      boxed = gun;
    }
    const swap = busy ? (motion = swapAt(gun, f, motion)) : null, share = swap?.share ?? 0;
    object.userData.show(false, loaded && !(f < 0.72));
    // A replay that stands still has no time to raise it.
    drawn = still ? 1 : out < 0.75 ? 0 : drawn + (1 - drawn) * ease(9, delta);
    // Both eyes on the magazine.
    zoom = aimed * (1 - share);
    // The weapon trails a turn of the head a little and moves with the steps.
    const yaw = Math.atan2(sin(pose.a - last.x), cos(pose.a - last.x)), rise = pose.pitch - last.y;
    last.set(pose.a, pose.pitch);
    const lag = ease(12, delta);
    swing.x += (max(-0.05, min(0.05, yaw * 0.6)) - swing.x) * lag;
    swing.y += (max(-0.04, min(0.04, rise * 0.6)) - swing.y) * lag;
    const pace = min(1, abs(pose.v || 0) / 4) * (1 - 0.85 * zoom);
    stride += delta * (4 + 1.6 * abs(pose.v || 0));
    const narrow = min(1, 0.42 + 0.5 * camera.aspect), free = 1 - zoom;
    const [x, y, z] = spec.hip, [near, low, side] = spec.zoom;
    object.position.set(
      x + (near - x) * zoom - kick * spec.kick[1] * 1.3,
      y * free + low * zoom + pace * 0.007 * abs(sin(stride)) + 0.0025 * sin(t * 1.4) * free - 0.24 * (1 - drawn) - swing.y * 0.4,
      z * narrow * free + side * zoom + pace * 0.006 * cos(stride) + swing.x * 0.5,
    );
    // Hanging out of a car, the arms feel every curve, brake and knock.
    let roll = 0, dive = 0;
    if (feel) {
      const loose = 1 - 0.7 * zoom;
      object.position.z -= 0.034 * feel.side * loose;
      object.position.y += (0.012 * feel.shake - 0.012 * feel.surge) * loose;
      object.position.x += 0.02 * feel.surge * loose;
      roll = -0.1 * feel.side * loose + 0.03 * feel.shake;
      dive = 0.035 * feel.surge * loose + 0.02 * feel.shake;
    }
    // The butt of it, instead of a shot.
    if (spar.kind === 'butt') {
      const { butt, back } = spar, long = weapons[gun].long;
      object.position.x += (long ? 0.13 : 0.045) * butt - 0.1 * back;
      object.position.y += (long ? 0.05 : 0.13) * back + (long ? 0.04 : 0) * butt;
      object.position.z -= 0.1 * narrow * butt;
      dive += (long ? 0.35 : 0.8) * back - (long ? -0.3 : 0.12) * butt;
    }
    // The heavier the weapon, the more a shot turns the wrists.
    roll += kick * spec.kick[0] * 0.35 * (1 - zoom);
    if (share) {
      object.position.x += 0.02 * share;
      object.position.y += (weapons[gun].long ? 0.045 : 0.075) * share;
      object.position.z -= 0.05 * share * narrow;
      roll += swap.tilt[0] * 0.8;
      dive += swap.tilt[1] * 0.9;
    }
    object.quaternion.setFromEuler(
      euler.set(-0.03 * free + roll, 0.045 * free + swing.x + 0.16 * share, kick * spec.kick[0] * (0.75 - 0.35 * zoom) + 0.012 * free + swing.y - 0.8 * (1 - drawn) + dive, 'YZX'),
    );
    const holding = { weapon: gun, spec, object, swap, single, box: boxed === gun ? box : null };
    arms?.pose(holding);
    rig.position.copy(camera.position);
    rig.quaternion.copy(camera.quaternion).multiply(toCamera);
  }

  // The end of the barrel as drawn, if anybody is drawn there.
  function muzzle(shot, p, sighted, out) {
    const spec = holds[shot.weapon];
    const id = shot.companion ? 'noa-cover' : shot.by;
    const own = id === p.id && sighted;
    const object = own ? key === shot.weapon && rig.visible && held.get(key) : carriers.get(id)?.userData.hold?.object;
    if (!object?.parent || !spec || (!own && !carriers.get(id).visible)) return false;
    object.updateWorldMatrix(true, false);
    object.localToWorld(out.set(...spec.muzzle, 0));
    return object;
  }
  // Once for every shot: the case flies out to the right, smoke stays at the barrel
  // and metal answers with sparks.
  const cased = { pistol: [0.045, 1], machineGun: [0.03, 1.25], sniper: [0.04, 1.8] };
  function scatter(w, p, shot, object, ride) {
    const { x, y, z } = shot.end;
    carried.set(ride ? cos(ride.a) * ride.v : 0, 0, ride ? sin(ride.a) * ride.v : 0);
    if (object) {
      along.set(1, 0, 0).transformDirection(object.matrixWorld);
      rise.set(0, 1, 0).transformDirection(object.matrixWorld);
      side.set(0, 0, 1).transformDirection(object.matrixWorld);
      const brass = cased[shot.weapon], ground = p.floor === 'G' || !p.floor ? height(from.x, from.z) : p.y || 0;
      if (brass) debris.eject(turnedAt.set(brass[0], 0.05, 0.01).applyMatrix4(object.matrixWorld), side, rise, carried, ground, brass[1]);
      if (!low) debris.smoke(from, along, carried, shot.weapon === 'launcher' ? 3 : shot.weapon === 'machineGun' ? 0.75 : 1);
    }
    if (shot.impact && !shot.body && !weapons[shot.weapon].blast) {
      const metal = shot.hit && shot.points === undefined;
      const target = metal && w.cars.find((c) => (c.x - x) ** 2 + (c.z - z) ** 2 < 16);
      still.set(target ? cos(target.a) * target.v : 0, 0, target ? sin(target.a) * target.v : 0);
      along.set(shot.origin.x - x, shot.origin.y - y, shot.origin.z - z).normalize();
      debris.strike(to.set(x, y, z), along, still, p.floor === 'G' || !p.floor ? height(x, z) : y - 2, metal ? 9 : 3);
    }
  }
  const turnedAt = new T.Vector3();
  function effect(i) {
    if (effects[i]) return effects[i];
    flare ??= burst();
    const line = new T.Line(
      new T.BufferGeometry().setFromPoints([from, to]),
      new T.LineBasicMaterial({ color: 0xffdf9c, transparent: true }),
    );
    const impact = new T.Mesh(spark, new T.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    const flash = new T.Sprite(
      new T.SpriteMaterial({ map: flare, transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
    );
    flash.material.color.setScalar(2.4);
    line.frustumCulled = false;
    scene.add(line, impact, flash);
    return (effects[i] = { line, impact, flash });
  }
  let dropped = -Infinity;

  function update(w, p, cam, camera, view) {
    const { gun, sighted, used } = view;
    low = view.low;
    const fight = spar.step(view.bout, view.delta), empty = view.fists && fight;
    rig.visible = empty || (!!sighted && !(gun === 'sniper' && cam.zoom));
    if (empty) emptyHands(camera, view);
    else if (rig.visible) firstPerson(w, p, camera, { ...view, still: cam.replay && !view.delta });
    if (!rig.visible || empty) key = '';
    for (const [id, actor] of carriers) if (!used(actor)) carriers.delete(id);
    marks.update(w, p, cam, (shot) => weapons[shot.weapon]?.blast);
    if (gun || carriers.size) debris.prepare();
    if (seen > w.tick) seen = w.tick;
    // The cylinder of a revolver lets go of all its cases at once.
    const own = gun && w.players[p.id]?.reload;
    if (own?.item === 'revolver' && own.from !== dropped && w.tick - own.from >= swapSounds.out * (own.until - own.from)) {
      dropped = own.from;
      const object = sighted ? held.get(gun) : carriers.get(p.id)?.userData.hold?.object;
      if (object?.parent && debris.ready) {
        object.updateWorldMatrix(true, false);
        carried.set(view.ride ? cos(view.ride.a) * view.ride.v : 0, 0, view.ride ? sin(view.ride.a) * view.ride.v : 0);
        side.set(0, -0.6, -0.25).transformDirection(object.matrixWorld);
        const [x, , z] = object.matrixWorld.elements.slice(12), ground = p.floor === 'G' || !p.floor ? height(x, z) : p.y || 0;
        for (let i = 0; i < 6; i++)
          debris.eject(turnedAt.set(0.04, 0.03, 0.012 * (i % 3)).applyMatrix4(object.matrixWorld), side, rise.set(0, -0.2, 0), carried, ground, 1.1);
      }
    }
    let i = 0;
    for (const shot of w.shots || []) {
      const age = w.tick - shot.tick + (cam.fraction || 0);
      const blast = shot.impact && (weapons[shot.weapon].blast || shot.destroyed);
      if (age > (blast ? 14 : 5)) continue;
      const { line, impact, flash } = effect(i++);
      const own = shot.by === p.id, shown = muzzle(shot, p, sighted, from);
      if (!shown) from.copy(shot.origin);
      if (shot.tick > seen && debris.ready && !cam.replay) scatter(w, p, shot, shown, shot.by === p.id ? view.ride : null);
      to.copy(shot.end);
      flash.visible = (shown || shot.companion) && age < 2.2;
      flash.position.copy(from);
      flash.material.rotation = shot.tick * 1.7;
      flash.scale.setScalar((shot.weapon === 'launcher' ? 0.8 : shot.weapon === 'pistol' ? 0.26 : 0.4) * (own && sighted ? 0.55 : 1) * (1 - age * 0.2));
      line.visible = age < 3;
      line.material.opacity = 0.8 * (1 - age / 3);
      const positions = line.geometry.attributes.position;
      positions.setXYZ(0, from.x, from.y, from.z);
      positions.setXYZ(1, to.x, to.y, to.z);
      positions.needsUpdate = true;
      impact.visible = shot.impact;
      impact.geometry = blast ? ball : spark;
      impact.position.copy(to);
      const f = age / (blast ? 15 : 6);
      impact.scale.setScalar(blast ? 0.4 + Math.sqrt(f) * 3.6 : 0.058 + 0.073 * f);
      impact.material.color.setHex(blast ? (f < 0.22 ? 0xffd46c : 0xff782c) : 0xffdc88);
      if (blast) impact.material.color.multiplyScalar(2.2);
      // A flash that is gone when the smoke comes.
      impact.material.opacity = blast ? 0.75 * (1 - f) ** 1.6 : 1 - f;
    }
    seen = w.tick;
    // Like the rest of what a shot needs, ready before the first one.
    const early = debris.ready && warm > 0 && warm--;
    if (early) effect(0);
    for (; i < effects.length; i++) for (const o of Object.values(effects[i])) {
      o.visible = !!early;
      if (early) o.isLine ? (o.material.opacity = 0) : o.scale.setScalar(1e-4);
    }
    debris.update(view.delta);
  }
  return { carry, update, marks };
}
