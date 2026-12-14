// The seat, the walking driver and the player have independent lifetimes.
// Parking alone says nothing about who is still in a vehicle.
Tokyo.occupants = ({ hero, player, makePerson, canWalk, ground, hitPedestrian, sound }) => {
  const { PI, clamp, lerp, smoothstep, offset, bearing, distance, delta, sin, floor, blocked } = Tokyo;
  const drivers = [];
  let cutaway;

  // Reuse the player's actual clothes and face in the front seat. The
  // passenger in the back of a taxi is managed separately by fares.
  for (const { shoulder, elbow } of hero.limbs) {
    shoulder.rotation.z = 1.1;
    elbow.rotation.z = 1.08;
  }
  const seated = hero.torso.clone();
  seated.name = 'player at wheel';
  seated.scale.setScalar(0.87);
  const seatHeight = { tesla: 0.56, cybertruck: 0.83, sport: 0.56, sedan: 0.61, suv: 0.7, taxi: 0.77 };

  function setDriver(car, occupied) {
    car.hasDriver = occupied;
    if (car.driver) car.driver.visible = occupied;
  }
  function leave() {
    seated.removeFromParent();
    cutaway = null;
  }
  function reset() {
    leave();
    for (const actor of drivers) actor.root.visible = false;
  }

  // Build an articulated model only when its driver first gets out.
  function pedestrian(car) {
    const role = car.type === 'scooter' ? 'courier' : car.type === 'taxi' ? 'taxi' : 'driver';
    let actor = drivers.find((a) => a.role === role && !a.root.visible);
    if (!actor) {
      const courier = role === 'courier',
        taxi = role === 'taxi';
      actor = makePerson(taxi ? 41 : 17, [
        courier ? 0x254049 : taxi ? 0x223048 : 0x394961,
        courier ? 0x233046 : 0x222534,
        courier ? 0x16c680 : 0x19273e,
        0x24262a,
      ]);
      actor.role = role;
      actor.root.name = 'displaced driver';
      if (courier) {
        const helmet = car.helmet.clone();
        helmet.position.set(0, 0, 0);
        actor.face.clear();
        actor.face.add(helmet);
      }
      drivers.push(actor);
    }
    actor.recovery = null;
    actor.travel = 0;
    actor.root.visible = true;
    actor.root.rotation.set(0, 0, 0, 'YXZ');
    return actor;
  }

  function eject(car) {
    const bike = car.type === 'scooter';
    // Right-hand drive. Check the way out and the landing, including the
    // height of the street under Route 315. Use the other side if boxed in.
    let end, side;
    for (const sign of [1, -1]) {
      for (const forward of [0.48, -0.57, 0]) {
        const edge = offset(car, car.angle, forward * 0.4, sign * (bike ? 0.66 : 1.25));
        if (!canWalk(car, edge)) continue;
        const far = offset(car, car.angle, forward, sign * (bike ? 1.87 : 2.54));
        end = canWalk(edge, far) && canWalk(edge, offset(edge, bearing(edge, far), 0.65)) ? far : edge;
        side = sign;
        break;
      }
      if (end) break;
    }
    if (!end) {
      end = { x: player.x, z: player.z, upper: player.upper };
      side = Math.sign(sin(bearing(car, end) - car.angle)) || 1;
    }
    const begin = offset(car, car.angle, bike ? -0.1 : 0.08, side * (bike ? 0.1 : 0.81));
    const actor = pedestrian(car);
    actor.angle = bearing(begin, end);
    actor.upper = end.upper;
    actor.fall = {
      begin,
      end,
      elapsed: 0,
      side,
      startY: ground(car),
      endY: ground(end),
      street: car.angle,
      height: bike ? 0.84 : seatHeight[car.type],
    };
    tumble(actor, 0, 0);
    cutaway = actor.fall;
  }

  // The hips leave the seat in an arc. Fold the knees and brace with the
  // hands at contact, then straighten the legs with both feet planted.
  function tumble(actor, dt, t) {
    const { root, limbs, torso, face, fall } = actor;
    const age = (fall.elapsed += dt);
    const flight = clamp(age / 0.53, 0, 1);
    const reach = smoothstep(age, 0.08, 0.54);
    const rise = smoothstep(age, 0.92, 1.84);
    const brace = reach * (1 - rise);
    const { begin, end, side, startY, endY, height } = fall;
    const drift = 1 - (1 - flight) ** 1.55;
    root.position.set(
      lerp(begin.x, end.x, drift),
      lerp(startY, endY, drift) + 0.012,
      lerp(begin.z, end.z, drift),
    );
    root.rotation.y = PI / 2 - actor.angle;
    actor.animate(t, 2, 0, false);
    const lift = 1.35 * flight * (1 - flight);
    const hips = lerp(lerp(height, 0.38, reach), 0.947, rise);
    torso.position.y = hips + lift;
    torso.rotation.z = -0.08 * (1 - rise) - 1.02 * brace;
    torso.rotation.x = side * 0.18 * brace;
    face.rotation.z = 0.27 * brace;
    for (const { s, hip, knee, ankle, shoulder, elbow } of limbs) {
      const stride = s * (0.046 + 0.1 * (1 - rise));
      const bend = Math.acos(clamp(Math.hypot(hips - 0.094, stride) / 0.86, 0, 1));
      hip.position.y = hips + lift;
      hip.rotation.z = Math.atan2(stride, hips - 0.094) + bend;
      knee.rotation.z = -2 * bend;
      ankle.rotation.z = -hip.rotation.z - knee.rotation.z;
      shoulder.rotation.z = lerp(1.22 + side * s * 0.21, -0.14, rise);
      elbow.rotation.z = 0.25 + 0.51 * (1 - reach);
    }
    if (age < 1.84) return;
    torso.rotation.x = 0;
    actor.street = fall.street + (side < 0 ? PI : 0);
    actor.heading = floor(end) ? actor.street : actor.angle;
    actor.fall = null;
  }

  function step(dt, t, input) {
    if (cutaway && (cutaway.elapsed > 1.1 || input.drive || input.turn || input.look || input.looking))
      cutaway = null;
    for (const a of drivers) {
      const { root } = a;
      if (!root.visible) continue;
      if (distance(root.position, player) > 75) {
        root.visible = false;
        continue;
      }
      if (a.fall) {
        const before = a.fall.elapsed;
        tumble(a, dt, t);
        if (before < 0.53 && before + dt >= 0.53) sound?.impact(4, true);
        continue;
      }
      if (hitPedestrian(a, t)) continue;
      // Walk clear of the vehicle, preferring the pavement at the kerb.
      const p = { x: root.position.x, z: root.position.z, upper: a.upper };
      const onKerb = floor(p) > 0;
      const angle = a.angle + clamp(delta(a.angle, a.heading), -3.7 * dt, 3.7 * dt);
      const q = offset(p, angle, 1.55 * dt);
      const clear = canWalk(p, q) && (!onKerb || floor(q) > 0);
      if (clear) {
        if (!onKerb && floor(q)) a.heading = a.street;
        root.position.set(q.x, ground(q) + 0.012, q.z);
        a.upper = q.upper;
        a.travel += dt * 1.55;
      } else if (Math.abs(delta(angle, a.heading)) < 0.1) a.heading += PI / 2;
      a.angle = angle;
      root.rotation.y = PI / 2 - angle;
      a.animate(t, 2, a.travel, clear);
    }
  }
  function board(car, restoring = false) {
    if (car.hasDriver && !restoring) eject(car);
    setDriver(car, false);
    if (Tokyo.twoWheels(car)) return;
    seated.position.set(car.type === 'taxi' ? 0.14 : -0.02, seatHeight[car.type], 0.382);
    car.body.add(seated);
  }

  // In first person the door is behind the camera. Briefly frame that
  // side from outside while stationary. Input always takes priority.
  function frameExit(camera, car) {
    const target = offset(car, car.angle, 0, cutaway.side);
    for (const forward of [-4.1, 4.1]) {
      const eye = offset(car, car.angle, forward, cutaway.side * 3);
      if (blocked(eye, 0.2) || blocked(offset(target, bearing(target, eye), 2), 0.2)) continue;
      const y = ground(car);
      car.g.visible = true;
      camera.position.set(eye.x, y + 2.22, eye.z);
      camera.lookAt(target.x, y + 0.89, target.z);
      return true;
    }
    return false;
  }
  function follow(camera, first) {
    const car = player.car;
    if (!car) return false;
    const showExit = first && !!cutaway && frameExit(camera, car);
    if (!showExit) cutaway = null;
    const driver = Tokyo.twoWheels(car) ? car.rider : seated;
    driver.visible = !first || showExit;
    return showExit;
  }
  return { setDriver, board, leave, reset, step, follow, drivers };
};
