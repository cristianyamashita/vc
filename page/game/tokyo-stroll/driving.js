// Distances in metres, speeds in m/s. Rendering and steering use the actual
// axle spacing of each model, including the taxi's smaller wheels.
// Forward speed (m/s), engine thrust, lateral grip, service brake and sound.
Tokyo.carTune = {
  sedan: { speed: 220 / 3.6, thrust: 5, corner: 12.6, brake: 15, pitch: 0.97, bass: 0.07 },
  sport: { speed: 240 / 3.6, thrust: 7.5, corner: 14.2, brake: 17.5, pitch: 1.18, bass: 0.19 },
  suv: { speed: 200 / 3.6, thrust: 4.7, corner: 10.9, brake: 14.4, pitch: 0.73, bass: 0.17 },
  taxi: { speed: 180 / 3.6, thrust: 4.25, corner: 11.8, brake: 14.8, pitch: 0.87, bass: 0.04 },
  cybertruck: { name: 'Cybertruck', speed: 210 / 3.6, thrust: 8.1, corner: 11.7, brake: 16, pitch: 1, bass: 0 },
  tesla: { name: 'Tesla', speed: 250 / 3.6, thrust: 9.3, corner: 13.8, brake: 18, pitch: 1, bass: 0 },
};
// Mode 1 is a governor. Keep the same gearing and drag curve in both modes.
Tokyo.carLimit = (car, slow) => (slow ? 80 / 3.6 : Tokyo.carTune[car.type].speed);
Tokyo.isTesla = (c) => c?.type === 'tesla' || c?.type === 'cybertruck';
Tokyo.twoWheels = (c) => c?.type === 'scooter' || c?.type === 'bicycle';
Tokyo.driving = (uniforms) => {
  const { T, Batch, clamp, delta, PI, offset, cos } = Tokyo;
  const approach = (a, b, step) => a + clamp(b - a, -step, step);
  const grip = () => 1 - 0.23 * uniforms.rain.value - 0.43 * uniforms.snow.value;
  const red = new T.MeshBasicMaterial({ color: new T.Color(4.8, 0.086, 0.022) });
  const white = new T.MeshBasicMaterial({ color: new T.Color(2.7, 2.63, 2.4) });
  const amber = new T.MeshBasicMaterial({ color: new T.Color(4, 0.85, 0.018) });
  function install(c) {
    const cab = c.type === 'taxi',
      suv = c.type === 'suv';
    c.wheelbase = c.wheels[1].position.x - c.wheels[0].position.x;
    c.radius = c.wheels[0].position.y;
    c.track = c.wheels[2].position.z - c.wheels[0].position.z;
    c.heights = new Float32Array(4);
    c.pavement = 0;
    c.steer = c.throttle = c.shift = c.slip = 0;
    c.body = new T.Group();
    c.body.name = cab ? 'Tokyo taxi' : c.type;
    // Body roll must not tip the tyres or the contact shadow off the road.
    for (const child of [...c.g.children]) if (child.isMesh || child.isSprite) c.body.add(child);
    c.driver.name = 'driver';
    c.body.add(c.driver);
    c.g.add(c.body);
    const tail = cab ? -2.27 : suv ? -2.368 : -2.413;
    const z = cab ? 0.686 : 0.606;
    const stop = new Batch(),
      reverse = new Batch();
    function lamp(b, mat, name) {
      const m = b.mesh(mat);
      m.name = name;
      m.castShadow = m.receiveShadow = m.visible = false;
      c.body.add(m);
      return m;
    }
    const truck = c.type === 'cybertruck';
    if (truck) stop.box(-2.8, 1.152, 0, 0.022, 0.046, 1.57, 0xffffff);
    else stop.box(
      cab ? -2.08 : suv ? -2.081 : -1.801,
      cab ? 1.657 : suv ? 1.161 : c.type === 'sport' || c.type === 'tesla' ? 1.026 : 1.075,
      0,
      0.035,
      0.031,
      0.458,
      0xffffff,
    );
    c.indicators = [];
    for (const s of [-1, 1]) {
      const blink = new Batch();
      if (truck) {
        reverse.box(-2.801, 0.538, 0.72 * s, 0.022, 0.041, 0.17, 0xffffff);
        blink.box(-2.8, 1.152, 0.878 * s, 0.025, 0.049, 0.158, 0xffffff);
        blink.box(2.8, 0.977, 0.859 * s, 0.025, 0.042, 0.18, 0xffffff);
      } else {
        for (const y of cab ? [0.907, 0.951] : [0.626, 0.692])
          stop.box(tail, y, z * s, 0.024, 0.034, cab ? 0.166 : 0.289, 0xffffff);
        reverse.box(tail, cab ? 0.826 : 0.566, z * s, 0.021, 0.043, 0.111, 0xffffff);
        blink.box(tail, cab ? 0.77 : 0.666, (z + 0.072) * s, 0.032, 0.05, 0.092, 0xffffff);
        if (c.type === 'sport' || c.type === 'tesla')
          blink.box(c.nose - 0.114, 0.633, 0.731 * s, 0.012, 0.023, 0.083, 0xffffff, -s * 0.49);
        else blink.box(c.nose + 0.047, cab ? 0.677 : 0.636, 0.77 * s, 0.039, 0.051, 0.067, 0xffffff);
      }
      c.indicators.push(lamp(blink, amber, s < 0 ? 'left indicator' : 'right indicator'));
    }
    c.stops = lamp(stop, red, 'brake lights');
    c.reverse = lamp(reverse, white, 'reverse lights');
    Tokyo.damage.reset(c);
  }
  // A tyre starts rolling up a kerb before its centre reaches the edge.
  // Sample a small contact patch, keeping the bridge and the street below
  // on separate levels. Steps and elevated plazas are not drivable.
  function surface(p, upper, curb = Tokyo.floor(p)) {
    return Tokyo.terrain.ground(p, upper, Math.min(0.125, curb));
  }
  function settleWheels(c) {
    if (c.express) {
      const { id, s, y } = c.express;
      const r = Tokyo.express.tracks[id];
      const slope = (Tokyo.express.sample(r, s + 1).y - Tokyo.express.sample(r, s - 1).y) / 2;
      c.pavement = 0;
      c.g.position.set(c.x, y + 0.016, c.z);
      c.g.rotation.set(0, PI / 2 - c.angle, Math.atan(slope), 'YXZ');
      if (c.type !== 'scooter') for (const w of c.wheels) w.position.y = c.radius;
      return;
    }
    if (Tokyo.twoWheels(c)) {
      const a = offset(c, c.angle, -c.wheelbase / 2),
        b = offset(c, c.angle, c.wheelbase / 2);
      const backCurb = Tokyo.floor(a),
        frontCurb = Tokyo.floor(b);
      const rear = surface(a, c.upper, backCurb),
        front = surface(b, c.upper, frontCurb);
      c.pavement = c.upper ? 0 : (Number(backCurb > 0) + Number(frontCurb > 0)) / 2;
      c.g.position.set(c.x, (front + rear) / 2 + 0.008, c.z);
      c.g.rotation.set(0, PI / 2 - c.angle, Math.atan2(front - rear, c.wheelbase), 'YXZ');
      return;
    }
    const h = c.heights;
    let pavement = 0;
    for (let i = 0; i < 4; i++) {
      const { x, z } = c.wheels[i].position;
      const p = offset(c, c.angle, x, z);
      const curb = Tokyo.floor(p);
      const level = surface(p, c.upper, curb);
      let height = level;
      if (c.parked) {
        for (const side of [-0.16, 0.16]) {
          height += (surface(offset(p, c.angle, side), c.upper) - level) * 0.18;
          height += (surface(offset(p, c.angle, 0, side), c.upper) - level) * 0.12;
        }
      }
      if (!c.upper && curb) pavement++;
      h[i] = height;
    }
    c.pavement = pavement / 4;
    // Left rear/front, then right rear/front. Fit the chassis plane and
    // absorb the remaining height at each wheel with its own suspension.
    const y = (h[0] + h[1] + h[2] + h[3]) / 4;
    const pitch = (h[1] + h[3] - h[0] - h[2]) / (2 * c.wheelbase);
    const roll = (h[0] + h[1] - h[2] - h[3]) / (2 * c.track);
    c.g.position.set(c.x, y + 0.013, c.z);
    c.g.rotation.set(Math.atan(roll), PI / 2 - c.angle, Math.atan(pitch), 'YXZ');
    for (let i = 0; i < 4; i++) {
      const pos = c.wheels[i].position;
      pos.y = c.radius + h[i] - y - pos.x * pitch + pos.z * roll;
    }
  }
  function animate(c, dt = 0, speed = 0, accel = 0, brake = false, signal = 0) {
    if (c.type === 'bicycle') {
      c.steer = 0;
      c.body.rotation.x = -0.065;
      c.pose(c, false);
      return;
    }
    if (c.damage > 0.7) Tokyo.damage.smoke(c, uniforms.clock.value, Math.abs(speed));
    if (c.type === 'scooter')
      return Tokyo.rideScooter(c, dt, speed, accel, brake, signal, uniforms.clock.value);
    const steer = dt ? c.steer : 0,
      k = Math.tan(steer) / c.wheelbase;
    if (!dt) {
      c.steer = c.throttle = c.shift = c.slip = 0;
      c.impact = null;
      c.brakeSlide = false;
    }
    for (const wheel of c.wheels) {
      // The inside wheel traces a shorter arc and turns more sharply.
      const z = wheel.position.z,
        side = Math.sign(z);
      const angle = wheel.position.x > 0 ? Math.atan2(Math.tan(steer), 1 - z * k) : 0;
      wheel.rotation.y = (side > 0 ? 0 : PI) - angle;
      wheel.rotation.z -= (side * speed * dt * (1 - z * k)) / (c.radius * cos(angle));
    }
    const settle = dt ? 1 - Math.exp(-dt * 10) : 1;
    const roll =
      -clamp(k * speed * speed + c.slip * 9, -9, 9) *
      (c.type === 'suv' ? 0.007 : c.type === 'sport' || c.type === 'tesla' ? 0.003 : 0.0052);
    const pitch = clamp(accel, -10, 7) * 0.0034;
    c.body.rotation.x += (roll - c.body.rotation.x) * settle;
    c.body.rotation.z += (pitch - c.body.rotation.z) * settle;
    c.stops.visible = brake;
    c.reverse.visible = speed < -0.05;
    for (let i = 0; i < 2; i++)
      c.indicators[i].visible = signal === 2 * i - 1 && uniforms.clock.value % 0.72 < 0.38;
    const night = uniforms.night.value,
      rain = uniforms.rain.value;
    for (const halo of c.halos) {
      const rear = halo.position.x < 0;
      halo.material.opacity = rear && brake ? 0.65 : 0.44 * night + 0.13 * rain;
      halo.visible = halo.material.opacity > 0.02;
    }
  }
  // A contact impulse changes both linear velocity and yaw. The normal
  // faces away from the obstacle. A central hit has no moment arm.
  function impact(c, speed, point, normal, incoming, otherSpeed) {
    if (c.type === 'scooter') return;
    const heading = c.angle - (c.slip || 0);
    const closing = otherSpeed * cos(incoming - normal) - speed * cos(heading - normal);
    if (closing < 2) return;
    const nx = Math.sin(normal),
      nz = -cos(normal);
    const arm = (point.x - c.x) * nz - (point.z - c.z) * nx;
    const inertia = c.type === 'suv' || c.type === 'taxi' ? 2.4 : 2.05;
    const impulse = (1.23 * closing) / (1 + (arm * arm) / inertia);
    const spin = clamp((arm * impulse) / inertia, -5.6, 5.6);
    if (Math.abs(spin) < 0.55) return;
    // Keep part of the momentum along the surface and rebound away from it.
    const tangent = speed * Math.sin(heading - normal) * 0.56;
    const rebound = Math.min(5, impulse * 0.26);
    c.impact = {
      x: nx * rebound - nz * tangent,
      z: nz * rebound + nx * tangent,
      spin,
      nx,
      nz,
    };
  }

  function slideAfterImpact(p, c, dt, clear) {
    const hit = c.impact;
    const yaw = hit.spin * dt;
    const angle = p.angle + yaw;
    // A rotating corner can still be touching the object. Try separating
    // along the normal before giving up the turn. Probes never deal damage.
    let moved = false;
    for (const push of [0, Math.abs(yaw) * 1.65]) {
      const q = { x: p.x + hit.x * dt + hit.nx * push, z: p.z + hit.z * dt + hit.nz * push };
      if (p.express) Tokyo.express.move(p, q, angle, dt);
      if (!clear(q, angle, true)) continue;
      Object.assign(p, q, { angle });
      moved = true;
      break;
    }
    const gripNow = grip();
    const v = Math.hypot(hit.x, hit.z);
    const drag = Math.max(0, 1 - (9 * gripNow * dt) / Math.max(v, 0.001));
    hit.x *= drag;
    hit.z *= drag;
    hit.spin = approach(hit.spin, 0, dt * 5.3 * gripNow);
    c.steer = c.throttle = 0;
    c.slip = hit.spin * 0.12;
    const speed = moved ? v * drag : 0;
    if (!moved || (!hit.spin && speed < 0.1)) {
      c.impact = null;
      c.slip = 0;
    }
    animate(c, dt, speed, -9 * gripNow, true);
    return speed;
  }

  function drive(
    p,
    dt,
    { drive, turn, brake, brakeTurn = drive < 0, look, looking, drift = 0, steering, lane },
    clear,
    preview = false,
  ) {
    const c = p.car,
      traction = grip(),
      old = p.speed,
      v = Math.abs(old);
    if (c.impact) {
      const start = p.angle;
      p.speed = slideAfterImpact(p, c, dt, clear);
      p.view += delta(start, p.angle);
      return;
    }
    const braking = brake || drive * old < 0;
    const power = Tokyo.damage.power(c);
    const misfire = c.damage > 0.7 && uniforms.clock.value % 3.4 < 0.65;
    const bike = c.type === 'scooter';
    // Enter at 36 km/h, then let the slide unwind as the car slows.
    // Keep Q/E available independently of the brake.
    const brakeDrift = !bike && brakeTurn && turn && old >= (c.brakeSlide ? 5 : 10);
    c.brakeSlide = !!brakeDrift;
    if (brakeDrift && !drift) drift = Math.sign(turn);
    const reverse = bike ? 1.45 : 6.5;
    const tune = bike ? c.spec : Tokyo.carTune[c.type];
    const slow = !bike && p.slow;
    const torque = (bike ? tune.torque : tune.thrust * (slow ? 0.65 : 1)) * power;
    const limit = drive < 0 ? reverse * Math.sqrt(power) : (bike ? tune.speed : Tokyo.carLimit(c, slow)) * power;
    const reducing = old > limit && drive >= 0;
    // Stop before selecting reverse. Releasing the accelerator gives a much
    // gentler deceleration than pressing the service brake.
    if (drive * old < 0) c.shift = drive < 0 ? 0.34 : 0.12;
    else c.shift = Math.max(0, c.shift - dt);
    c.throttle = approach(c.throttle, braking || reducing || c.shift ? 0 : drive, dt * (drive ? 4.6 : 8));
    if (braking) {
      c.throttle = 0;
      p.speed = approach(old, 0, dt * tune.brake * (brakeDrift ? 0.55 : brake ? 1.16 : 1) * traction);
    } else if (reducing) {
      // Ease down to a lower mode or a damaged engine's new speed limit.
      p.speed = approach(old, limit, dt * 5.4 * traction);
    } else if (drive && !c.shift && !misfire) {
      const push = drive < 0 ? 3.75 * power : torque;
      const top = slow && drive > 0 ? tune.speed * power : limit;
      p.speed = old + dt * c.throttle * push * (1 - 0.75 * (v / top) ** 2) * Math.sqrt(traction);
      p.speed = clamp(p.speed, -reverse, limit);
    } else {
      const coast = Tokyo.isTesla(c) ? 2.95 : slow ? 1.82 : 1.36;
      // Coasting at motorway speeds should remain gentler than braking.
      const drag = (bike ? 0.004 : 0.0008) * v * v;
      p.speed = approach(old, 0, dt * (coast + drag));
    }
    // Gravity along the wheelbase. Keep parked vehicles still and do not
    // let a kerb step act as a hill or override the service brake.
    if (!braking && v > 0.15 && !c.pavement) {
      const downhill = -9.81 * Math.sin(c.g.rotation.z);
      p.speed = clamp(p.speed + dt * downhill, -reverse, Math.max(v, limit));
    }
    // More rolling resistance as successive wheels climb onto the pavement.
    if (c.pavement && !braking) {
      p.speed = approach(p.speed, 0, dt * c.pavement * Math.min(7, 0.42 + 0.082 * v * v));
    }
    // Settle completely when the speedometer reaches zero, even after
    // releasing the brake or switching directions.
    if ((braking || !drive) && Math.abs(p.speed) * 3.6 < 0.5) p.speed = 0;
    // Bicycle model, with a lateral acceleration limit at speed. The rear
    // axle follows the heading; the cabin pivots midway between the axles.
    // The tyres share grip between braking, acceleration and cornering.
    const load = braking ? 0.78 : 1 - 0.08 * Math.abs(c.throttle);
    const lateral = (bike ? 9.1 : tune.corner) * traction * load;
    const maxSteer = Math.min(bike ? 0.55 : 0.7, Math.atan2(c.wheelbase * lateral, v * v));
    // A drift kicks the rear out. The velocity vector lags the nose, so
    // counter-steering and regaining grip change the actual trajectory.
    const slide = bike ? 0 : clamp((old - 3.5) / 6, 0, 1);
    const targetSlip = drift * slide * (0.51 + (1 - traction) * 0.39);
    if (!bike) {
      c.slip = approach(c.slip, targetSlip, dt * (targetSlip ? 2.25 : 1.65 * traction + (1 - slide)));
      if (Math.abs(c.slip) > 0.001) {
        p.speed = approach(p.speed, 0, dt * Math.abs(c.slip) * (3 + 0.12 * v));
      }
    }
    const slip = c.slip || 0;
    if (drift && slide) turn = clamp(turn * 0.72 + drift * 0.85, -1, 1);
    // Quicker lock in tight streets, with enough ramp at speed to allow
    // small corrections. Reversing direction should not feel like a delay.
    const steeringRate = Math.min(3.6, 10 * maxSteer);
    const desired = steering == null ? turn * maxSteer : clamp(steering, -maxSteer, maxSteer);
    c.steer = approach(c.steer, desired, dt * (desired * c.steer < 0 || !desired ? 4.5 : steeringRate));
    let yaw = (p.speed * dt * Math.tan(c.steer)) / c.wheelbase;
    yaw += dt * slip * slide * 1.27;
    if (!p.express && steering == null && !turn && !slip && !c.steer && !c.pavement && v > 2) {
      const road = Tokyo.nearest(p, p.upper).road;
      if (road) {
        const error = delta(p.angle, road.angle + (cos(road.angle - p.angle) < 0 ? PI : 0));
        if (Math.abs(error) < 0.108) yaw = error * dt * 2.8;
      }
    }
    const q = offset(p, p.angle + yaw * 0.5 - slip, p.speed * dt, yaw * c.wheelbase * 0.5);
    let angle = p.angle + yaw;
    if (p.express) angle = Tokyo.express.move(p, q, angle, dt, lane);
    else if (p.speed > 0 && !p.upper) angle = Tokyo.express.enter(q, angle, bike);
    if (clear(q, angle)) {
      Object.assign(p, q, { angle });
      p.view += yaw * (looking || look ? 1 : 0.72);
    } else {
      p.speed = c.throttle = c.slip = 0;
    }
    // Keep a shared view steady while stopped. Recenter once the car moves.
    if (p.speed && !looking && !look) p.view += delta(p.view, p.angle) * (1 - Math.exp(-dt * 6.2));
    if (!preview) animate(c, dt, p.speed, (p.speed - old) / dt, braking, turn);
  }
  return { install, animate, settleWheels, drive, grip, impact, slideAfterImpact };
};

// Ambient traffic follows the same directed blocks as the GPS and signs.
// A road in the survey can span several junctions, including a divided avenue.
Tokyo.trafficLane = (path, dir) => (path.one ? (path.w >= 7 ? -1.52 : 0) : -dir * path.w * 0.224);
Tokyo.drivers = (driving, cars, player, sameLevel, random, patrols = []) => {
  const { PI, clamp, sin, cos, along, offset, distance, bearing, delta, bridge, network } = Tokyo;
  const lane = Tokyo.trafficLane;
  const remaining = (c) => (c.dir > 0 ? c.path.length - c.s : c.s);
  const heading = (c) => c.path.edge.angle + (c.dir < 0 ? PI : 0);
  const blocks = new Map();
  function pathFor(edge) {
    if (!blocks.has(edge)) {
      const { a, b, angle, len, one, w } = edge;
      blocks.set(edge, { edge, length: len, one, w, segs: [{ a, b, angle, start: 0, len }] });
    }
    return blocks.get(edge);
  }
  function block(edge, dir, s) {
    if (edge.one && dir < 0) return;
    const path = pathFor(edge);
    return { path, dir, s, lateral: lane(path, dir), next: undefined };
  }
  // Match the centreline once at spawn. Snapping the vehicle itself near
  // a corner can select the crossing road or the other carriageway.
  function start(path, s, dir) {
    const p = along(path, s);
    p.upper = bridge.elevated(p, p.angle);
    const { edge, f } = network.snap(p);
    const alignment = cos(edge.angle - p.angle) * dir;
    if (Math.abs(alignment) < 0.9) return;
    const initial = block(edge, alignment > 0 ? 1 : -1, f * edge.len);
    if (!initial || !exits(edge, initial.dir > 0 ? edge.b : edge.a).length) return;
    return initial;
  }
  function exits(edge, node) {
    const incoming = edge.angle + (edge.a === node ? PI : 0);
    return node.edges.filter((e) => {
      if (e === edge || (e.one && e.a !== node)) return false;
      if (bridge.elevated(node, e.angle) !== bridge.elevated(node, edge.angle)) return false;
      const turn = Math.abs(delta(incoming, e.angle + (e.a === node ? 0 : PI)));
      // A short connector between two junctions can carry through traffic
      // but lacks the turning space for a car coming in from the side.
      return turn <= 1.91 && (turn < 0.55 || Math.min(edge.len, e.len) >= 5);
    });
  }
  function obstructed(c, length) {
    const p = along(c.path, c.s, c.lateral),
      a = heading(c);
    p.upper = bridge.elevated(p, a);
    for (const other of cars) {
      // The player's vehicle stays reserved in the fleet while driving.
      // Treat it as moving traffic instead of weaving into an overtaking lane.
      if (other === player.car || !other.parked || !other.g.visible || !sameLevel(p, other)) continue;
      const dx = other.x - p.x,
        dz = other.z - p.z;
      const forward = dx * sin(a) - dz * cos(a);
      if (forward > 0 && forward < length && Math.abs(dx * cos(a) + dz * sin(a)) < 1.95) return true;
    }
    return false;
  }
  function canStart(c) {
    if (!c || (c.path.one && c.dir < 0) || Math.min(c.s, c.path.length - c.s) < 8) return false;
    const edge = c.path.edge;
    return exits(edge, c.dir > 0 ? edge.b : edge.a).length > 0 && !obstructed(c, remaining(c) + 3);
  }
  // Select a clear lane before entering the block. On divided avenues
  // both lanes run the same way. On two-way roads stay left of centre.
  function chooseLane(next, current, turn) {
    const { path, dir, lateral } = next;
    const multi = path.w >= (path.one ? 7 : 12);
    const inner = path.one ? 1.52 : -dir * 1.45;
    // Hold the inner lane across junctions until the road actually narrows.
    if (multi && Math.abs(turn) < 0.25 && current.path.one === path.one &&
        current.lateral !== lane(current.path, current.dir)) next.lateral = inner;
    if (!obstructed(next, path.length + 3)) return true;
    // A single broad lane has space to ease around a taxi at the kerb.
    // Resume the centre line on the next block.
    if (path.one && path.w === 5.8) {
      for (const shift of [1.22, -1.22]) {
        next.lateral = shift;
        if (!obstructed(next, path.length + 3)) return true;
      }
      return false;
    }
    if (!multi) return false;
    next.lateral = next.lateral === inner ? lateral : inner;
    if (!obstructed(next, path.length + 3)) return true;
    next.lateral = lateral;
    return false;
  }

  // Join the offset lanes with a cubic Bézier on the two lane tangents.
  // Use a shorter lead-in at the inside kerb and sample by arc length
  // so the wheels travel the same distance as the vehicle.
  function curve(node, c, next, turn) {
    const a = heading(c),
      b = heading(next);
    const incoming = c.lateral * c.dir,
      outgoing = next.lateral * next.dir;
    const lead = turn < -0.55 ? 3.65 : 4;
    const enter = Math.min(c.path.length * 0.47, lead - outgoing);
    const leave = Math.min(next.path.length * 0.47, lead - incoming);
    const p = offset(node, a, -enter, incoming),
      q = offset(node, b, leave, outgoing);
    const span = distance(p, q);
    let u = span / 3,
      v = u;
    if (Math.abs(turn) > 0.55) {
      // Distance to the intersection of the two lane tangents.
      u = 0.55 * (enter + (incoming * cos(turn) - outgoing) / sin(turn));
      v = 0.55 * (leave + (outgoing * cos(turn) - incoming) / sin(turn));
      if (Math.min(u, v) < 0.68) return;
    }
    const i = offset(p, a, u),
      j = offset(q, b, -v);
    const points = [{ ...p, angle: a, s: 0 }];
    const steps = Math.abs(turn) < 0.05 && incoming === outgoing ? 1 : 14;
    let length = 0;
    for (let n = 1; n <= steps; n++) {
      const t = n / steps,
        r = 1 - t;
      const mix = (k) => r * r * r * p[k] + 3 * t * r * (r * i[k] + t * j[k]) + t * t * t * q[k];
      const tangent = (k) => r * r * (i[k] - p[k]) + 2 * t * r * (j[k] - i[k]) + t * t * (q[k] - j[k]);
      const point = { x: mix('x'), z: mix('z'), angle: Math.atan2(tangent('x'), -tangent('z')) };
      length += distance(points[n - 1], point);
      points.push({ ...point, s: length });
    }
    // Leave the entire mouth of a skew or multi-arm junction clear.
    let stop = enter + 3.5;
    for (const edge of node.edges) {
      if (edge === c.path.edge) continue;
      const skew = edge.angle + (edge.a === node ? 0 : PI) - a;
      const mouth = cos(skew) < -0.5 ? (edge.w / 2 + Math.abs(incoming)) / Math.abs(sin(skew)) : edge.w / 2;
      stop = Math.max(stop, Math.min(13, mouth) + 3.1);
    }
    return { node, next, points, enter, leave, length, turn, stop };
  }
  function connection(c) {
    const edge = c.path.edge,
      node = c.dir > 0 ? edge.b : edge.a;
    let best = null,
      score = Infinity;
    for (const e of exits(edge, node)) {
      const forward = e.a === node;
      const next = block(e, forward ? 1 : -1, forward ? 0 : e.len);
      const turn = delta(heading(c), heading(next));
      const deadEnd = !exits(e, forward ? e.b : e.a).length;
      const clear = chooseLane(next, c, turn);
      const cost =
        Math.abs(turn) * 0.68 +
        Math.abs(edge.w - e.w) * 0.09 +
        random() * 1.58 +
        (deadEnd ? 6 : 0) +
        (clear ? 0 : 12);
      if (cost >= score) continue;
      const join = curve(node, c, next, turn);
      if (!join) continue;
      best = join;
      score = cost;
    }
    return best;
  }
  function preview(c, d) {
    const join = c.next;
    if (join) {
      const s = d + join.enter - remaining(c);
      if (s >= join.length) {
        c = join.next;
        d = s - join.length + join.leave;
      } else if (s > 0) {
        const points = join.points;
        let i = 1;
        while (points[i].s < s) i++;
        const p = points[i - 1],
          q = points[i],
          t = (s - p.s) / (q.s - p.s);
        return {
          x: p.x + t * (q.x - p.x),
          z: p.z + t * (q.z - p.z),
          angle: p.angle + t * delta(p.angle, q.angle),
        };
      }
    }
    return { ...along(c.path, c.s + d * c.dir, c.lateral), angle: heading(c) };
  }
  function conflict(c, join) {
    for (const other of cars) {
      if (other === c || other === player.car || other.parked || !other.g.visible) continue;
      const approach = other.next;
      if (!approach?.granted || approach.node !== join.node) continue;
      // A convoy making the same turn and opposing through lanes can
      // proceed together. Following distance is handled separately.
      if (other.path === c.path && approach.next.path === join.next.path) continue;
      if (
        Math.abs(join.turn) < 0.28 &&
        Math.abs(approach.turn) < 0.28 &&
        cos(heading(c) - heading(other)) < -0.96
      )
        continue;
      return true;
    }
    return false;
  }
  function advance(c, dt, t) {
    if (!c.path.edge) {
      const initial = start(c.path, c.s, c.dir);
      if (!initial) return;
      Object.assign(c, initial);
    }
    if (c.path.one && c.dir < 0) return;
    const grip = driving.grip(),
      old = c.velocity ?? c.pace * grip;
    const left = remaining(c);
    if (left < 32 && c.next === undefined) c.next = connection(c);
    const join = c.next;
    const ahead = preview(c, 11 + old * 0.46);
    const bend = delta(c.angle, bearing(c, ahead));
    const curveSpeed = 1 / Math.sqrt(1 + Math.abs(bend) * 2.8);
    // Brake early on slippery roads. The same remaining gap also caps
    // this step's displacement, including the final centimetres at red.
    let stop = Math.min(Tokyo.signals.stopDistance(c, t, old, grip), Tokyo.signals.mandatory(c, t, old));
    let gap = Infinity;
    let limit = c.pace * curveSpeed * Math.sqrt(grip) * Tokyo.damage.power(c);
    let queue = Infinity;
    // Test the intended lane, including the exit of a bend. A straight
    // ray along the bonnet would see oncoming traffic across the corner.
    const sa = sin(c.angle),
      ca = cos(c.angle);
    function yieldTo(other, speed, walking) {
      const dx = other.x - c.x,
        dz = other.z - c.z;
      if (dx * dx + dz * dz > 31 * 31 || !sameLevel(c, other)) return;
      if (
        join?.granted &&
        !other.parked &&
        other.next?.node === join.node &&
        other.path !== c.path &&
        !other.next.granted &&
        remaining(other) >= other.next.stop - 0.1
      )
        return;
      let forward = dx * sa - dz * ca,
        side = dx * ca + dz * sa;
      const vehicle = other === player ? player.car : other;
      const extraLength = (c.halfLength ?? 2.26) + (vehicle?.halfLength ?? 2.26) - 4.52;
      const extraWidth = (c.halfWidth ?? 0.93) + (vehicle?.halfWidth ?? 0.93) - 1.86;
      // When merging behind the player the curve preview can already be
      // past the player's bumper. Check the nearer sweep before looking ahead.
      if (other === player && player.car && forward > -2 && forward < 8 && Math.abs(side) < 5) {
        const near = preview(c, clamp(forward, 0.8, 4));
        const skew = player.angle - near.angle;
        const lateral = (player.x - near.x) * cos(near.angle) + (player.z - near.z) * sin(near.angle);
        const clearance = Math.abs(lateral) - 1.4 * Math.abs(sin(skew));
        if (clearance < 1.95 + extraWidth && cos(skew) > 0.35) {
          const space = Math.max(0, forward - 5 - extraLength);
          limit = Math.min(limit, Math.sqrt(6 * grip * space));
          gap = Math.min(gap, space);
        }
      }
      let angle = c.angle;
      if (join && Math.abs(join.turn) > 0.15 && forward > left - join.enter - 3) {
        const d = distance(c, other);
        const p = preview(c, d);
        angle = p.angle;
        forward = d + (other.x - p.x) * sin(angle) - (other.z - p.z) * cos(angle);
        side = (other.x - p.x) * cos(angle) + (other.z - p.z) * sin(angle);
        if (forward < d - 2) return;
      }
      if (forward <= 0 || forward > 30 || Math.abs(side) > (walking ? 1.24 : 1.93) + extraWidth) return;
      const clear = forward - (walking ? 2.85 : 4.94) - extraLength;
      gap = Math.min(gap, clear);
      const lead = Math.max(0, speed * cos(other.angle - angle));
      if (lead < 0.6) queue = Math.min(queue, clear);
      const space = Math.max(0, clear - (walking ? 0.55 : 0.92));
      // Braking distance and a time headway keep queues from pulsing.
      limit = Math.min(
        limit,
        Math.sqrt(lead * lead + 5.9 * grip * space),
        Math.max(0, lead + space - 0.88 * old),
      );
    }
    yieldTo(player, player.speed, !player.car);
    for (const patrol of patrols) {
      if (!patrol.g.visible) continue;
      yieldTo(patrol, patrol.velocity, false);
      if (patrol.officer.root.visible) yieldTo(patrol.officer, patrol.officer.speed, true);
    }
    for (const other of cars) {
      if (other === c || other === player.car || !other.g.visible) continue;
      yieldTo(other, other.parked ? 0 : (other.velocity ?? other.pace), false);
    }
    // Reserve the junction only while able to cross. A red light or a
    // blocked exit must not lock out traffic on the other approaches.
    if (join && join.node.edges.length > 2 && left < join.stop + 14 && left > join.enter) {
      const exit = left - join.enter + join.length;
      join.granted = stop >= left && queue >= exit && (join.granted || !conflict(c, join));
      if (!join.granted && stop >= left) stop = Math.max(0, left - join.stop);
    }
    gap = Math.min(gap, stop);
    const reaction = (2.7 * grip) / 3.8;
    limit = Math.min(limit, Math.sqrt(reaction * reaction + 5.4 * grip * stop) - reaction);
    const accel = clamp((limit - old) * 3.8, -5.3 * grip, 2.57 * grip);
    let speed = Math.min(Math.max(0, old + accel * dt), Math.max(0, gap) / dt);
    // Leave a little more space before restarting than when stopping, so
    // the cars behind a red light stay still while queued.
    if (speed < 0.07 && limit < (old === 0 ? 0.16 : 0.08)) speed = 0;
    const travel = speed * dt;
    if (!join && travel > left) return;
    const q = preview(c, travel);
    if (!bridge.allowed(c, q, 0.94) || Tokyo.blocked(q, 0.85) || Tokyo.floor(q)) return;
    c.s += travel * c.dir;
    if (join && join.enter - remaining(c) >= join.length) {
      const overshoot = join.enter - remaining(c) - join.length;
      Object.assign(c, join.next);
      c.s += (join.leave + overshoot) * c.dir;
    }
    c.velocity = speed;
    const k = travel > 0 ? clamp(delta(c.angle, q.angle) / travel, -0.32, 0.32) : 0;
    c.steer = Math.atan(k * c.wheelbase);
    driving.animate(
      c,
      dt,
      speed,
      (speed - old) / dt,
      accel < -0.86 || speed < 0.12,
      Math.abs(bend) > 0.29 ? Math.sign(bend) : 0,
    );
    return q;
  }
  const traffic = network.edges.filter((edge) => edge.len > 20).map(pathFor);
  return { lane, traffic, block, canStart, advance };
};
