// Distances in metres, speeds in m/s. Rendering and steering use the actual
// axle spacing of each model, including the taxi's smaller wheels.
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
    c.steer = c.throttle = c.shift = 0;
    c.body = new T.Group();
    c.body.name = cab ? 'Tokyo taxi' : c.type;
    // Body roll must not tip the tyres or the contact shadow off the road.
    for (const child of [...c.g.children]) if (child.isMesh || child.isSprite) c.body.add(child);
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
    stop.box(
      cab ? -2.08 : suv ? -2.081 : -1.801,
      cab ? 1.657 : suv ? 1.161 : c.type === 'sport' ? 1.026 : 1.075,
      0,
      0.035,
      0.031,
      0.458,
      0xffffff,
    );
    c.indicators = [];
    for (const s of [-1, 1]) {
      for (const y of cab ? [0.907, 0.951] : [0.626, 0.692])
        stop.box(tail, y, z * s, 0.024, 0.034, cab ? 0.166 : 0.289, 0xffffff);
      reverse.box(tail, cab ? 0.826 : 0.566, z * s, 0.021, 0.043, 0.111, 0xffffff);
      const blink = new Batch();
      blink.box(tail, cab ? 0.77 : 0.666, (z + 0.072) * s, 0.032, 0.05, 0.092, 0xffffff);
      blink.box(c.nose + 0.047, cab ? 0.677 : 0.636, 0.77 * s, 0.039, 0.051, 0.067, 0xffffff);
      c.indicators.push(lamp(blink, amber, s < 0 ? 'left indicator' : 'right indicator'));
    }
    c.stops = lamp(stop, red, 'brake lights');
    c.reverse = lamp(reverse, white, 'reverse lights');
    Tokyo.damage.reset(c);
  }
  // A tyre starts rolling up a kerb before its centre reaches the edge.
  // Sample a small contact patch, keeping the bridge and the street below
  // on separate levels. Steps and elevated plazas are not drivable.
  function surface(p, upper) {
    return Tokyo.bridge.level(p, upper) || Math.min(0.125, Tokyo.floor(p));
  }
  function settleWheels(c) {
    const h = c.heights;
    let pavement = 0;
    for (let i = 0; i < 4; i++) {
      const { x, z } = c.wheels[i].position;
      const p = offset(c, c.angle, x, z);
      const level = surface(p, c.upper);
      let height = level;
      if (c.parked) {
        for (const side of [-0.16, 0.16]) {
          height += (surface(offset(p, c.angle, side), c.upper) - level) * 0.18;
          height += (surface(offset(p, c.angle, 0, side), c.upper) - level) * 0.12;
        }
      }
      if (!c.upper && level > 0) pavement++;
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
    if (c.damage > 0.7) Tokyo.damage.smoke(c, uniforms.clock.value, Math.abs(speed));
    const steer = dt ? c.steer : 0,
      k = Math.tan(steer) / c.wheelbase;
    if (!dt) c.steer = c.throttle = c.shift = 0;
    for (const wheel of c.wheels) {
      // The inside wheel traces a shorter arc and turns more sharply.
      const z = wheel.position.z,
        side = Math.sign(z);
      const angle = wheel.position.x > 0 ? Math.atan2(Math.tan(steer), 1 - z * k) : 0;
      wheel.rotation.y = (side > 0 ? 0 : PI) - angle;
      wheel.rotation.z -= (side * speed * dt * (1 - z * k)) / (c.radius * cos(angle));
    }
    const settle = dt ? 1 - Math.exp(-dt * 10) : 1;
    const roll = -clamp(k * speed * speed, -8, 8) * (c.type === 'sport' ? 0.0029 : 0.0052);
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
  function drive(p, dt, { drive, turn, brake, look, looking }, clear) {
    const c = p.car,
      traction = grip(),
      old = p.speed,
      v = Math.abs(old);
    const braking = brake || drive * old < 0;
    const power = Tokyo.damage.power(c);
    const misfire = c.damage > 0.7 && uniforms.clock.value % 3.4 < 0.65;
    const torque = (c.type === 'sport' ? 6.35 : c.type === 'taxi' ? 4.18 : 4.85) * power;
    const limit = drive < 0 ? 6.5 * Math.sqrt(power) : (c.type === 'sport' ? 27 : 23) * power;
    // Stop before selecting reverse. Releasing the accelerator gives a much
    // gentler deceleration than pressing the service brake.
    if (drive * old < 0) c.shift = drive < 0 ? 0.34 : 0.12;
    else c.shift = Math.max(0, c.shift - dt);
    c.throttle = approach(c.throttle, braking || c.shift ? 0 : drive, dt * (drive ? 4.6 : 8));
    if (braking) {
      c.throttle = 0;
      p.speed = approach(old, 0, dt * (brake ? 17 : 14.4) * traction);
    } else if (drive && !c.shift && !misfire) {
      const push = drive < 0 ? 3.75 * power : torque;
      p.speed = old + dt * c.throttle * push * (1 - 0.75 * (v / limit) ** 2) * Math.sqrt(traction);
      p.speed = clamp(p.speed, -6.5, limit);
    } else p.speed = approach(old, 0, dt * (1.36 + 0.004 * v * v));
    // More rolling resistance as successive wheels climb onto the pavement.
    if (c.pavement && !braking) {
      p.speed = approach(p.speed, 0, dt * c.pavement * Math.min(7, 0.42 + 0.082 * v * v));
    }
    // Settle completely when the speedometer reaches zero, even after
    // releasing the brake or switching directions.
    if ((braking || !drive) && Math.abs(p.speed) * 3.6 < 0.5) p.speed = 0;
    // Bicycle model, with a lateral acceleration limit at speed. The rear
    // axle follows the heading; the cabin pivots midway between the axles.
    const maxSteer = Math.min(0.7, Math.atan2(c.wheelbase * 13.6 * traction, v * v));
    // Quicker lock in tight streets, with enough ramp at speed to allow
    // small corrections. Reversing direction should not feel like a delay.
    const steeringRate = Math.min(3.6, 10 * maxSteer);
    c.steer = approach(c.steer, turn * maxSteer, dt * (turn * c.steer < 0 || !turn ? 4.5 : steeringRate));
    let yaw = (p.speed * dt * Math.tan(c.steer)) / c.wheelbase;
    if (!turn && !c.steer && !c.pavement && v > 2) {
      const road = Tokyo.nearest(p, p.upper).road;
      if (road) {
        const error = delta(p.angle, road.angle + (cos(road.angle - p.angle) < 0 ? PI : 0));
        if (Math.abs(error) < 0.108) yaw = error * dt * 2.8;
      }
    }
    const q = offset(p, p.angle + yaw * 0.5, p.speed * dt, yaw * c.wheelbase * 0.5);
    const angle = p.angle + yaw;
    if (clear(q, angle)) {
      Object.assign(p, q, { angle });
      p.view += yaw * (looking || look ? 1 : 0.72);
    } else {
      p.speed = c.throttle = 0;
    }
    // Keep a shared view steady while stopped. Recenter once the car moves.
    if (p.speed && !looking && !look) p.view += delta(p.view, p.angle) * (1 - Math.exp(-dt * 6.2));
    animate(c, dt, p.speed, (p.speed - old) / dt, braking, turn);
  }
  return { install, animate, settleWheels, drive, grip };
};

// Traffic follows the left lane of the surveyed streets. Find the outgoing
// lanes only at a route end, including T junctions partway along a polyline.
Tokyo.drivers = (driving, cars, player, sameLevel, random, patrols = []) => {
  const { PI, clamp, sin, cos, along, offset, distance, bearing, delta, bridge } = Tokyo;
  const routes = new Map();
  for (const path of Tokyo.routes) if (path.w >= 5) for (const seg of path.segs) routes.set(seg, path);
  const lane = (path, dir) => (path.one ? (path.w >= 7 ? -1.52 : 0) : -dir * path.w * 0.224);
  const remaining = (c) => (c.dir > 0 ? c.path.length - c.s : c.s);
  function connection(c) {
    const end = along(c.path, c.dir > 0 ? c.path.length : 0);
    const heading = end.angle + (c.dir < 0 ? PI : 0);
    let best,
      score = Infinity;
    for (const road of Tokyo.roads.at(end)) {
      const path = routes.get(road);
      if (!path || path === c.path) continue;
      const u = clamp((end.x - road.a.x) * sin(road.angle) - (end.z - road.a.z) * cos(road.angle), 0, road.len);
      const entry = offset(road.a, road.angle, u);
      if (distance(entry, end) > 1.3 || bridge.elevated(entry, road.angle) !== bridge.elevated(end, heading))
        continue;
      for (const dir of [1, -1]) {
        if (dir < 0 && path.one) continue;
        const turn = delta(heading, road.angle + (dir < 0 ? PI : 0));
        const next = { path, dir, s: road.start + u, lateral: lane(path, dir) };
        if (Math.abs(turn) > 1.91 || remaining(next) < 12) continue;
        const cost = Math.abs(turn) * 0.68 + Math.abs(c.path.w - path.w) * 0.09 + random() * 1.58;
        if (cost < score) {
          best = next;
          score = cost;
        }
      }
    }
    return best || null;
  }
  function preview(c, d) {
    if (d > remaining(c) && c.next) {
      d -= remaining(c);
      c = c.next;
    }
    return along(c.path, c.s + d * c.dir, c.lateral);
  }
  function advance(c, dt, t) {
    const grip = driving.grip(),
      old = c.velocity ?? c.pace * grip;
    if (remaining(c) < 23 && c.next === undefined) c.next = connection(c);
    // Aim ahead instead of snapping the car from one lateral offset to
    // another at a bend. Use a longer preview to slow down before turning.
    const target = preview(c, 3.55 + old * 0.16);
    const ahead = preview(c, 11 + old * 0.46);
    const bend = delta(c.angle, bearing(c, ahead));
    const curve = 1 / Math.sqrt(1 + Math.abs(bend) * 2.8);
    // Brake early on slippery roads. The same remaining gap also caps
    // this step's displacement, including the final centimetres at red.
    let gap = Tokyo.signals.stopDistance(c, t, old, grip);
    const reaction = (2.7 * grip) / 3.8;
    let limit = Math.min(
      c.pace * curve * Math.sqrt(grip) * Tokyo.damage.power(c),
      Math.sqrt(reaction * reaction + 5.4 * grip * gap) - reaction,
    );
    const sa = sin(c.angle),
      ca = cos(c.angle);
    function yieldTo(other, speed, walking) {
      const dx = other.x - c.x,
        dz = other.z - c.z;
      const forward = dx * sa - dz * ca;
      if (
        forward <= 0 ||
        forward > 30 ||
        Math.abs(dx * ca + dz * sa) > (walking ? 1.24 : 1.93) ||
        !sameLevel(c, other)
      )
        return;
      const clear = forward - (walking ? 2.85 : 4.94);
      gap = Math.min(gap, clear);
      const lead = Math.max(0, speed * cos(other.angle - c.angle));
      const space = Math.max(0, clear - (walking ? 0.55 : 0.92));
      // Braking distance and a time headway keep queues from pulsing.
      limit = Math.min(limit, Math.sqrt(lead * lead + 5.9 * grip * space), Math.max(0, lead + space - 0.88 * old));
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
    const accel = clamp((limit - old) * 3.8, -5.3 * grip, 2.57 * grip);
    let speed = Math.min(Math.max(0, old + accel * dt), Math.max(0, gap) / dt);
    // Leave a little more space before restarting than when stopping, so
    // the cars behind a red light stay still while queued.
    if (speed < 0.07 && limit < (old === 0 ? 0.16 : 0.08)) speed = 0;
    const travel = speed * dt;
    const err = delta(c.angle, bearing(c, target));
    const k = clamp((2 * sin(err)) / Math.max(2.9, distance(c, target)), -0.256, 0.256);
    const yaw = k * travel;
    const q = offset(c, c.angle + yaw * 0.5, travel);
    const angle = c.angle + yaw;
    if (!bridge.allowed(c, q, 0.94) || Tokyo.blocked(q, 0.85) || Tokyo.floor(q)) return;
    c.s += travel * c.dir;
    if (remaining(c) < 0) {
      if (!c.next) return;
      const overshoot = -remaining(c);
      Object.assign(c, c.next);
      c.next = undefined;
      c.s += overshoot * c.dir;
    }
    c.velocity = speed;
    c.steer = Math.atan(k * c.wheelbase);
    driving.animate(
      c,
      dt,
      speed,
      (speed - old) / dt,
      accel < -0.86 || speed < 0.12,
      Math.abs(bend) > 0.29 ? Math.sign(bend) : 0,
    );
    return { ...q, angle };
  }
  return { lane, advance };
};
