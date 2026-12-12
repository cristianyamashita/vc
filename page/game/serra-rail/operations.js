// Model-railway simulation. Distances along a line are measured on its main
// loop, including the intervals where a passing track runs beside that loop.
(() => {
  const { wrap, fleet, clamp } = Serra;
  // Normal keeps the original model. Grace is measured in simulation seconds
  // near the limit and runs out faster as the train exceeds it.
  // On the compressed layout a 20% model ramp represents an 8% grade.
  const gravity = 9.81 * 3.6 * 0.4;
  const levels = {
    easy: { speed: 1.85, floor: 105, grace: 0.65, shock: 0.9, brakeMin: 78, brakeRatio: 0.68 },
    normal: { speed: 1, floor: 57, grace: 0.16, shock: 0.62, brakeMin: 32, brakeRatio: 0.36 },
    hard: { speed: 0.8, floor: 52, grace: 0.09, shock: 0.45, brakeMin: 24, brakeRatio: 0.31 },
    off: null,
  };
  // Half the length of each body, excluding flexible gangways and drawbars.
  const engines = [7.5, 7.4, 8.78, 7.6, 7.5];
  function half(tr, i) {
    if (!i) return engines[tr.model];
    if (tr.model === 2) return 8.78;
    return tr.model === 4 && i === tr.cars.length - 1 ? 7.5 : 8.75;
  }
  function offset(tr, i) {
    let length = 0;
    for (let j = 1; j <= i; j++) length += half(tr, j - 1) + half(tr, j) + 0.55;
    return length;
  }
  const move = (route, d, m) => (route.advance ? route.advance(d, m) : d + m);
  const nose = (tr) => (tr.model === 2 ? 9.6 : 8);
  const tail = (tr) => tr.tailSpan ?? offset(tr, tr.cars.length - 1) + 9.6;
  function place(tr, route) {
    Object.assign(tr, {
      track: route.index,
      transfer: null,
      grade: 0,
      grip: 1,
      passengers: 0,
      mass: fleet[tr.model].mass,
      distance: route.start,
      rearSpan: null,
      tailSpan: null,
      angle: 0,
      direction: 1,
      speed: 0,
      power: tr.model === 2 ? 16 : tr.id ? 43 : 34,
      brake: 0,
      derail: null,
      load: 0,
      shock: 0,
    });
    tr.lap = newLap(true);
  }
  const newLap = (armed) => ({ armed, clock: 0, progress: 0 });
  function timeLap(tr, route, travel, dt) {
    const lap = tr.lap;
    if (!travel) {
      if (lap.clock) lap.clock += dt;
      return;
    }
    const delta = route.sign * Math.sign(travel);
    const toPost = wrap((route.start - tr.distance) * delta, route.length) || route.length;
    lap.clock += dt;
    lap.progress += travel;
    if (toPost > Math.abs(travel)) return;
    // Split this time step exactly at the post. A reversal back across
    // the post starts a new attempt, but cannot score a partial lap.
    const remainder = Math.sign(travel) * (Math.abs(travel) - toPost);
    const after = (dt * remainder) / travel;
    const valid = lap.armed && Math.abs(lap.progress - remainder) >= route.length - 0.001;
    tr.lap = { armed: true, clock: after, progress: remainder };
    if (valid) return lap.clock - after;
  }
  function occupied(tr, b, length) {
    if (!tr) return false;
    const d = b.along(tr.distance);
    // At high simulation rates several physics steps share the last pose.
    // Allow for the train unfolding again as it leaves a shorter siding.
    const span = Math.max(tail(tr), offset(tr, tr.cars.length - 1) + 9.6);
    return d >= length - nose(tr) || d <= b.length + span;
  }
  function nextFork(tr, route) {
    let next;
    for (const b of route.branches) {
      // A dead-end siding has no entrance from the buffer end.
      if (tr.direction < 0 && b.config.spur) continue;
      const d = b.along(tr.distance);
      const span = wrap(tr.direction > 0 ? -d - nose(tr) : d - b.length - tail(tr), route.length);
      const distance = Math.abs(route.metres(tr.distance, route.sign * tr.direction * span));
      if (!next || distance < next.distance) {
        const side = b.config.side * tr.direction;
        next = { b, distance, side, chosen: b.config.enabled ? side : -side };
      }
    }
    return next;
  }
  // Signed curvature of a circle through three samples of the selected rail.
  // Ignore vertical slope so gradients alone cannot trigger a derailment.
  function bend(route, d) {
    const a = route.travel(move(route, d, -8)),
      b = route.travel(d),
      c = route.travel(move(route, d, 8));
    const x = b.x - a.x,
      z = b.z - a.z,
      u = c.x - b.x,
      v = c.z - b.z;
    return (2 * (x * v - z * u)) / Math.max(0.01, Math.hypot(x, z) * Math.hypot(u, v) * Math.hypot(x + u, z + v));
  }
  function limit(tr, k, physics) {
    // The tabletop curves are compressed relative to the rolling stock.
    const grip = [11, 9, 14, 9.5, 11][tr.model];
    // Even the tightest turns allow the starting speeds of the preset trains.
    return Math.max(physics.floor, physics.speed * 3.6 * Math.sqrt(grip / Math.max(0.00001, Math.abs(k))));
  }
  function leading(tr, route) {
    return tr.distance - (tr.direction < 0 ? route.sign * (tr.rearSpan ?? offset(tr, tr.cars.length - 1)) : 0);
  }
  function advisory(tr, route, physics) {
    const start = leading(tr, route);
    const span = Math.max(30, (tr.speed / 3.6) * 2.6);
    let safe = fleet[tr.model].max;
    for (let i = 0; i <= 12; i++)
      safe = Math.min(
        safe,
        limit(tr, bend(route, move(route, start, (route.sign * tr.direction * span * i) / 12)), physics)
      );
    return Math.floor(safe);
  }
  function derail(tr, route, k, cause) {
    tr.derail = { side: -Math.sign(k) * route.sign, elapsed: 0, cause, impact: tr.speed };
    tr.speed = tr.power = tr.load = tr.shock = 0;
    tr.brake = 100;
    tr.lap = newLap(false);
  }
  function brake(tr, route, physics, value, emergency = false) {
    // Compare against a recent brake level, so dragging the slider quickly
    // behaves the same way as a single large change from the keyboard.
    const increase = Math.max(0, (value - tr.brake) / 100);
    tr.shock = value < tr.brake ? 0 : Math.min(1, tr.shock + increase);
    tr.brake = value;
    if (physics && !tr.derail && tr.shock >= physics.shock && tr.speed >= physics.brakeMin) {
      const k = bend(route, leading(tr, route));
      if (Math.abs(k) > 0.007 && tr.speed > limit(tr, k, physics) * physics.brakeRatio)
        derail(tr, route, k, 'hardBrake');
    }
    if (emergency) tr.speed = tr.power = 0;
  }
  function step(tr, route, dt, physics, events) {
    if (tr.derail) {
      tr.derail.elapsed += dt;
      return;
    }
    const { max, accel, mass } = fleet[tr.model];
    tr.shock = Math.max(0, tr.shock - dt * 1.25);
    const old = tr.speed;
    // In model metres, gravity acts on the whole consist. Sample each axle
    // group so a long train changes effort gradually over a summit.
    const load = (tr.passengers || 0) * 0.075;
    tr.mass = mass + load;
    const grip = tr.grip ?? 1;
    let slope = 0;
    if (route.graded || tr.transfer) {
      for (let i = 0; i < tr.cars.length; i++) {
        const d = move(route, tr.distance, -route.sign * offset(tr, i));
        slope += (route.travel(move(route, d, 5)).y - route.travel(move(route, d, -5)).y) / 10;
      }
      slope *= (route.sign * tr.direction) / tr.cars.length;
    }
    tr.grade = slope;
    const effort = accel * (tr.power / 100 - old / max);
    const traction = effort > 0 ? effort * grip : effort;
    const braking = tr.brake * 0.36 * grip * Math.sqrt(260 / mass);
    const force = ((traction - braking) * mass) / tr.mass - gravity * slope;
    tr.speed = tr.hold || tr.doors > 0 || tr.open ? 0 : clamp(old + dt * force, 0, max);
    if (!tr.power && tr.speed < 0.2) tr.speed = 0;
    if (physics && tr.speed > physics.floor) {
      const k = bend(route, leading(tr, route));
      const ratio = tr.speed / limit(tr, k, physics);
      tr.load = Math.max(0, tr.load + dt * (ratio > 1 ? ratio * ratio : -2));
      if (tr.load >= physics.grace) {
        derail(tr, route, k, 'tooFast');
        events.derailed(tr);
        return;
      }
    } else tr.load = 0;
    const metres = ((dt * (old + tr.speed)) / 7.2) * tr.direction;
    let travel = metres ? (move(route, tr.distance, metres * route.sign) - tr.distance) * route.sign : 0;
    if (travel > 0)
      for (const b of route.branches) {
        if (!b.active || !b.config.spur) continue;
        const d = b.along(tr.distance);
        const end = tr.distance + (b.length - d) * route.sign;
        const remaining = (move(route, end, -nose(tr) * route.sign) - tr.distance) * route.sign;
        if (remaining >= -0.01 && travel > remaining + 0.00001) {
          travel = Math.max(0, remaining);
          tr.speed = tr.power = 0;
          tr.brake = 100;
          events.buffer(tr);
        }
      }
    const time = !tr.transfer && timeLap(tr, route, travel, dt);
    if (time) events.lap(tr, time);
    tr.angle -= metres / 0.815;
    tr.distance = wrap(tr.distance + travel * route.sign, route.length);
    return travel;
  }
  // Fit a rigid body between its bogies. Then slide each following car along
  // the selected rail until the facing ends have just enough swing clearance.
  function frame(route, d, size) {
    const bogie = route.sign * (size - 2.85);
    const front = route.travel(move(route, d, bogie));
    const rear = route.travel(move(route, d, -bogie));
    const dir = front.clone().sub(rear).normalize();
    return { d, size, dir, center: front.lerp(rear, 0.5) };
  }
  function gapError(prev, next, axis) {
    const gap = prev.center.clone().sub(next.center).dot(axis) - (prev.size + next.size) * axis.dot(next.dir);
    const swing = 1.5 * Math.hypot(prev.dir.x - next.dir.x, prev.dir.z - next.dir.z);
    const pitch = Math.max(0, prev.dir.y - next.dir.y) * 4.1;
    return Math.max(0.55, swing + 0.09) + pitch - gap;
  }
  function following(route, prev, size) {
    let span = prev.size + size + 0.55,
      next;
    for (let i = 0; i < 8; i++) {
      next = frame(route, move(route, prev.d, -route.sign * span), size);
      const axis = prev.dir.clone().add(next.dir).normalize();
      const error = gapError(prev, next, axis);
      if (Math.abs(error) < 0.001) break;
      span += clamp(error, -2, 2);
    }
    return next;
  }
  // When just one coach is in a tight curve its overhang swings out. Share
  // the lateral correction at the joint, pivoting about the two far ends.
  function align(prev, next) {
    const side = prev.dir
      .clone()
      .add(next.dir)
      .cross(Serra.vec(0, 1, 0))
      .normalize();
    const lateral = prev.center
      .clone()
      .sub(next.center)
      .addScaledVector(prev.dir, -prev.size)
      .addScaledVector(next.dir, -next.size)
      .dot(side);
    if (Math.abs(lateral) < 0.18) return;
    const shift = clamp((lateral - Math.sign(lateral) * 0.18) * 0.22, -0.38, 0.38);
    prev.center.addScaledVector(side, -shift);
    next.center.addScaledVector(side, shift);
    prev.dir.addScaledVector(side, shift / prev.size).normalize();
    next.dir.addScaledVector(side, shift / next.size).normalize();
  }
  function pose(tr, route) {
    tr.cars[0].userData.turn?.(tr.angle);
    const frames = [frame(route, tr.distance, half(tr, 0))];
    for (let i = 1; i < tr.cars.length; i++) {
      frames.push(following(route, frames[i - 1], half(tr, i)));
    }
    for (let i = 1; i < frames.length; i++) align(frames[i - 1], frames[i]);
    // A lateral pivot changes the space the two inside corners need.
    for (let i = 1; i < frames.length; i++) {
      const a = frames[i - 1],
        b = frames[i],
        axis = a.dir.clone().add(b.dir).normalize();
      b.center.addScaledVector(axis, -gapError(a, b, axis));
    }
    const last = frames.at(-1);
    tr.rearSpan = (tr.distance - last.d) * route.sign;
    tr.tailSpan = (tr.distance - move(route, last.d, -route.sign * (last.size + 0.8))) * route.sign;
    tr.cars.forEach((car, i) => {
      const { dir, center } = frames[i];
      car.position.copy(center);
      car.rotation.set(0, -Math.atan2(dir.z, dir.x), Math.asin(dir.y), 'YXZ');
      if (i) tr.connect?.(i, frames[i - 1], frames[i], !!tr.derail);
      if (tr.derail) {
        const { side, elapsed, impact } = tr.derail;
        const order = tr.direction > 0 ? i : tr.cars.length - 1 - i;
        const t = clamp((elapsed - order * 0.105) / 0.84, 0, 1);
        const slip = 1 - (1 - t) ** 2;
        const lateral = side * slip * Math.min(4.5, 1.6 + impact * 0.02) * Math.exp(-order * 0.42);
        car.position.addScaledVector(dir, tr.direction * slip * Math.min(6, impact * 0.055));
        car.position.x -= dir.z * lateral;
        car.position.z += dir.x * lateral;
        car.position.y += Math.sin(Math.PI * t) * 0.29 - 0.12 * Math.abs(lateral);
        car.rotateY(-tr.direction * lateral * 0.085);
        car.rotateX(lateral * 0.15);
      }
      if (!i) tr.dir = dir;
    });
  }
  function formatTime(t) {
    if (t == null) return '–:––.––';
    const n = Math.floor(t * 100);
    return (
      Math.floor(n / 6000) +
      ':' +
      String(Math.floor(n / 100) % 60).padStart(2, '0') +
      '.' +
      String(n % 100).padStart(2, '0')
    );
  }
  Serra.ops = {
    levels,
    gravity,
    place,
    offset,
    nose,
    tail,
    newLap,
    occupied,
    nextFork,
    bend,
    limit,
    advisory,
    brake,
    step,
    pose,
    formatTime,
  };
})();
