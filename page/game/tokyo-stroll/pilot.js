// The Tesla uses the same directed streets, traffic lanes and signals as the
// other cars. Route by incoming edge so the first turn never needs a U-turn.
Tokyo.pilot = (p, cars, people, sameLevel, driving, motorists) => {
  const { distance, bearing, offset, cos, sin, delta, clamp, network, bridge, PI } = Tokyo;
  let path,
    destination,
    index,
    idle,
    hacked = false,
    active = false;
  function route(goal) {
    const start = network.snap(p),
      end = network.snap(goal);
    const queue = new Set(),
      costs = [new Map(), new Map()];
    let finish;
    function visit(previous, edge, dir, f) {
      if (dir < 0 && edge.one) return;
      const angle = edge.angle + (dir < 0 ? PI : 0);
      const a = dir > 0 ? edge.a : edge.b,
        b = dir > 0 ? edge.b : edge.a;
      const turn = Math.abs(delta(previous?.angle ?? p.angle, angle));
      if (turn > (previous ? 1.98 : 1.64)) return;
      if (previous && bridge.elevated(a, angle) !== bridge.elevated(a, previous.angle)) return;
      // Prefer through roads over tight turns into single-lane alleys.
      const cost = (previous?.cost || 0) + turn * 9;
      const weight = edge.w < 7 ? 2.4 : edge.w < 10 ? 1.35 : 1;
      const leg = { previous, edge, dir, angle, a, b };
      if (edge === end.edge && dir * (end.f - f) >= 0) {
        const total = cost + Math.abs(end.f - f) * edge.len * weight;
        if (!finish || total < finish.cost) finish = { ...leg, b: end, cost: total };
      }
      leg.cost = cost + weight * edge.len * (dir > 0 ? 1 - f : f);
      // Keep the first partial block separate. Going around the block may
      // be necessary to reach a pin behind us on a one-way street.
      const best = costs[dir > 0 ? 0 : 1];
      if (previous) {
        const old = best.get(edge);
        if (old && old.cost <= leg.cost) return;
        if (old) queue.delete(old);
        best.set(edge, leg);
      }
      queue.add(leg);
    }
    for (const dir of [1, -1]) visit(null, start.edge, dir, start.f);
    while (queue.size) {
      let leg;
      for (const next of queue) if (!leg || next.cost < leg.cost) leg = next;
      if (finish && finish.cost <= leg.cost) break;
      queue.delete(leg);
      for (const edge of leg.b.edges) {
        if (edge === leg.edge) continue;
        const dir = edge.a === leg.b ? 1 : -1;
        visit(leg, edge, dir, dir > 0 ? 0 : 1);
      }
    }
    if (!finish) return;
    const legs = [];
    for (let link = finish; link; link = link.previous) legs.push(link);
    legs.reverse();
    const points = [{ x: p.x, z: p.z }];
    // Intersect adjacent lane offsets rather than steering toward the
    // centre of every intersection. The driver looks through the corner.
    for (let i = 0; i < legs.length; i++) {
      const { edge, angle, b } = legs[i],
        next = legs[i + 1];
      const side = Tokyo.trafficLane(edge, 1);
      let advance = 0;
      if (next) {
        const turn = delta(angle, next.angle);
        if (Math.abs(turn) > 0.25)
          advance = clamp((side * cos(turn) - Tokyo.trafficLane(next.edge, 1)) / sin(turn), -5, 5);
      }
      const point = offset(b, angle, advance, side);
      if (next && distance(points.at(-1), point) < 0.6) continue;
      points.push(point);
    }
    // Pull in on the customer's side for the marked vehicle handoff.
    if (destination.key === 'deliver' && distance(end, goal) < 9)
      points[points.length - 1] = { x: goal.x, z: goal.z };
    let left = 0;
    for (let i = points.length - 1; i > 0; i--) {
      const q = points[i],
        prev = points[i - 1];
      q.left = left;
      q.len = distance(prev, q);
      q.angle = bearing(prev, q);
      left += q.len;
    }
    return points;
  }
  function cancel(message) {
    if (active && message) UI.toast(message);
    path = destination = null;
    active = false;
  }
  function start(place) {
    if (p.car?.type !== 'tesla' || !place?.parking) return false;
    destination = place;
    if (p.express) {
      const exit = Tokyo.express.exitFor(p.express);
      if (!exit.extra)
        p.express.take = distance(place.parking, exit.mouth) < distance(place.parking, exit.road.last.mouth);
      path = null;
      active = true;
      return true;
    }
    path = route(place.parking);
    if (!path) {
      cancel();
      UI.toast('noRoute');
      return false;
    }
    index = 1;
    idle = 0;
    active = true;
    return true;
  }
  function remaining(q) {
    return (q.x - p.x) * sin(q.angle) - (q.z - p.z) * cos(q.angle);
  }
  function guide() {
    if (!active) return;
    if (p.express) return Tokyo.express.itinerary(p.express);
    if (!path) return;
    const points = [p, ...path.slice(index)];
    return {
      points,
      end: path.at(-1),
      length: distance(p, points[1]) + points[1].left,
      aim: points.find((v) => distance(v, p) > 10) || path.at(-1),
    };
  }
  function controls(input, dt, t) {
    if (!active) return input;
    if (p.car?.type !== 'tesla' || input.drive || input.turn || input.drift || input.brake) {
      cancel('manual');
      return input;
    }
    const v = Math.max(0, p.speed),
      grip = driving.grip();
    if (p.express) {
      if (path) start(destination); // Entered a ramp from a surface route.
      const { id, s } = p.express;
      const track = Tokyo.express.tracks[id];
      let limit = (p.slow ? 11 : hacked ? 32 : 23) * Math.sqrt(grip);
      if (track.ramp) {
        limit = Math.min(limit, track.entry ? 18 : 13);
        if (!track.entry) limit = Math.min(limit, Math.sqrt(8 * grip * (track.length - s) + 10));
      }
      for (const c of motorists) {
        if (!c.g.visible || c.express.id !== id || c.express.s <= s || c.express.side < 0) continue;
        const gap = c.express.s - s;
        limit = Math.min(
          limit,
          Math.max(0, c.velocity + (gap - 15) * 0.52),
          Math.sqrt(18 * Math.max(0, gap - 6) + c.velocity ** 2),
        );
      }
      return { ...input, steering: 0, drive: v < limit - 0.2 ? 1 : 0, brake: v > limit + 0.5 };
    }
    // Replan on the surface network at the actual exit.
    if (!path && !start(destination)) return { ...input, drive: 0, brake: true };
    while (index < path.length - 1 && remaining(path[index]) < 0.9) index++;
    const q = path[index];
    const remainingTrip = q.left + distance(p, q);
    const stop = { ...input, brake: true, drive: 0, steering: 0 };
    if (index === path.length - 1 && (remainingTrip < 1.45 || remaining(q) <= 0)) {
      if (v < 0.12) cancel(remainingTrip < 5 ? 'arrived' : 'takeOver');
      return stop;
    }
    const rear = offset(p, p.angle, -p.car.wheelbase / 2);
    const look = 4.6 + v * 0.31;
    const toEnd = clamp((q.x - rear.x) * sin(q.angle) - (q.z - rear.z) * cos(q.angle), 0, q.len);
    let budget = look - toEnd;
    let aim = offset(q, q.angle, Math.min(0, budget));
    for (let j = index + 1; budget > 0 && j < path.length; j++) {
      const next = path[j];
      aim = offset(path[j - 1], next.angle, Math.min(budget, next.len));
      budget -= next.len;
    }
    const error = delta(p.angle, bearing(rear, aim));
    const steering = Math.atan2(2 * p.car.wheelbase * sin(error), Math.max(1, distance(rear, aim)));
    let speed = (hacked ? 29 : p.slow ? 8 : 13.5) * Math.sqrt(grip);
    let ahead = Math.max(0, remaining(q));
    for (let i = index; i < path.length - 1 && ahead < 90; i++) {
      const turn = Math.abs(delta(path[i].angle, path[i + 1].angle));
      if (turn > 0.29) speed = Math.min(speed, Math.sqrt((18 / turn + 9 * Math.max(0, ahead - 6)) * grip));
      ahead += path[i + 1].len;
    }
    speed = Math.min(speed, Math.sqrt((7 * grip) / Math.max(0.01, Math.abs((2 * sin(error)) / look))));
    if (Math.abs(error) > 0.38) speed = Math.min(speed, 4.3 * Math.sqrt(grip));
    let gap = remainingTrip - 0.9;
    if (!hacked)
      gap = Math.min(gap, Tokyo.signals.stopDistance(p.car, t, v, grip), Tokyo.signals.mandatory(p.car, t, v));
    function obstacle(o, width, margin) {
      if (!sameLevel(p, o)) return;
      const x = o.x - p.x,
        z = o.z - p.z;
      const d = x * sin(p.angle) - z * cos(p.angle);
      const side = Math.abs(x * cos(p.angle) + z * sin(p.angle));
      if (d < 0 || d > (hacked ? 90 : 32) || side > width) return;
      // A car alongside must be able to yield to us at a merge.
      if (d < 1.5 && side > 2.15 && cos(o.angle - p.angle) > 0.75) return;
      gap = Math.min(gap, d - margin);
    }
    for (const c of cars) {
      if (c === p.car || !c.g.visible) continue;
      const cross = Math.abs(sin(c.angle - p.angle));
      obstacle(c, c.type === 'scooter' ? 1.4 : 1.94 + 1.65 * cross, c.type === 'scooter' ? 3.8 : 5.4);
    }
    for (const a of people) if (a.root.visible) obstacle(a.root.position, 1.48, 3.2);
    speed = Math.min(speed, Math.sqrt((hacked ? 14 : 8) * grip * Math.max(0, gap)));
    idle = v < 0.15 ? idle + dt : 0;
    if (idle > 34 || Math.abs(error) > 1.65 || distance(p, q) - remaining(q) > 9) {
      cancel('takeOver');
      return stop;
    }
    return { ...input, steering, drive: v < speed - 0.14 ? 1 : 0, brake: v > speed + 0.23 || gap < 0.16 };
  }
  return {
    start,
    cancel,
    controls,
    guide,
    get hacked() {
      return hacked;
    },
    set hacked(value) {
      hacked = !!value;
      if (hacked) p.slow = false;
    },
    get destination() {
      return destination;
    },
    get active() {
      return active;
    },
  };
};
