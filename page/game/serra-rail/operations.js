// Model-railway simulation. Distances along a line are measured on its main
// loop, including the intervals where a passing track runs beside that loop.
(() => {
  const { wrap, fleet, clamp } = Serra;
  // Normal keeps the original model. Grace is measured in simulation seconds
  // near the limit and runs out faster as the train exceeds it.
  const levels = {
    easy: { speed: 1.85, floor: 105, grace: 0.65, shock: 0.9, brakeMin: 78, brakeRatio: 0.68 },
    normal: { speed: 1, floor: 57, grace: 0.16, shock: 0.62, brakeMin: 32, brakeRatio: 0.36 },
    hard: { speed: 0.8, floor: 52, grace: 0.09, shock: 0.45, brakeMin: 24, brakeRatio: 0.31 },
    off: null,
  };
  function offset(tr, i) {
    if (!i) return 0;
    return (tr.model === 2 ? 18.05 : 16.6) + (i - 1) * 18.05 - (tr.model === 4 && i === tr.cars.length - 1 ? 1.25 : 0);
  }
  const nose = (tr) => (tr.model === 2 ? 9.6 : 8);
  const tail = (tr) => offset(tr, tr.cars.length - 1) + 9.6;
  function place(tr, route) {
    Object.assign(tr, {
      distance: route.start,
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
    return d >= length - nose(tr) || d <= b.length + tail(tr);
  }
  function nextFork(tr, route) {
    let next;
    for (const b of route.branches) {
      // A dead-end siding has no entrance from the buffer end.
      if (tr.direction < 0 && b.config.spur) continue;
      const d = b.along(tr.distance);
      const distance = wrap(tr.direction > 0 ? -d - nose(tr) : d - b.length - tail(tr), route.length);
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
    const a = route.travel(d - 8),
      b = route.travel(d),
      c = route.travel(d + 8);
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
    return tr.distance - (tr.direction < 0 ? route.sign * offset(tr, tr.cars.length - 1) : 0);
  }
  function advisory(tr, route, physics) {
    const start = leading(tr, route);
    const span = Math.max(30, (tr.speed / 3.6) * 2.6);
    let safe = fleet[tr.model].max;
    for (let i = 0; i <= 12; i++)
      safe = Math.min(safe, limit(tr, bend(route, start + (route.sign * tr.direction * span * i) / 12), physics));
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
    const { max, accel } = fleet[tr.model];
    tr.shock = Math.max(0, tr.shock - dt * 1.25);
    const old = tr.speed;
    tr.speed = clamp(old + dt * (accel * (tr.power / 100 - old / max) - tr.brake * 0.36), 0, max);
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
    let travel = ((dt * (old + tr.speed)) / 7.2) * tr.direction;
    if (travel > 0)
      for (const b of route.branches) {
        if (!b.active || !b.config.spur) continue;
        const d = b.along(tr.distance);
        const remaining = b.length - d - nose(tr);
        if (remaining >= -0.01 && travel > remaining + 0.00001) {
          travel = Math.max(0, remaining);
          tr.speed = tr.power = 0;
          tr.brake = 100;
          events.buffer(tr);
        }
      }
    const time = timeLap(tr, route, travel, dt);
    if (time) events.lap(tr, time);
    tr.angle -= travel / 0.815;
    tr.distance = wrap(tr.distance + travel * route.sign, route.length);
  }
  function pose(tr, route) {
    tr.cars[0].userData.turn?.(tr.angle);
    tr.cars.forEach((car, i) => {
      const d = tr.distance - route.sign * offset(tr, i);
      const front = route.travel(d + route.sign * 5.5),
        rear = route.travel(d - route.sign * 5.5);
      const dir = front.clone().sub(rear).normalize();
      car.position.copy(front).lerp(rear, 0.5);
      car.rotation.set(0, -Math.atan2(dir.z, dir.x), Math.asin(dir.y), 'YXZ');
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
