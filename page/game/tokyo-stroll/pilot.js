// Only Hacked Bad Boy treats surface streets as bidirectional. Both pilots
// use the same physical limits and collision checks.
Tokyo.pilot = (
  p,
  cars,
  people,
  sameLevel,
  driving,
  motorists,
  pedestrians = () => people,
  patrols = [],
  safePose,
) => {
  const { distance, bearing, offset, cos, sin, delta, clamp, network, bridge, PI } = Tokyo;
  let path,
    destination,
    index,
    idle,
    hacked = false,
    active = false;
  // Sample alternative lines in metres from the GPS lane. Keep the GPS
  // route intact so the next turn and the delivery point stay the same.
  let shift = 0,
    scanIn = 0,
    clearAhead = 0,
    lane,
    escape,
    anchor,
    retry = 0,
    slide;
  function resetPass() {
    shift = scanIn = clearAhead = 0;
    lane = escape = slide = undefined;
    anchor = { x: p.x, z: p.z };
    idle = retry = 0;
  }
  function passingLine(q, v, grip, dt, turnIn) {
    const brake = 13 * grip;
    const nose = p.car.halfLength ?? 2.35;
    const extraWidth = (p.car.halfWidth ?? 0.93) - 0.93;
    scanIn -= dt;
    clearAhead -= v * dt;
    if (scanIn <= 0) {
      scanIn = 0.08;
      const reach = Math.min(turnIn, Math.max(40, (v * v) / (2 * brake) + v * 1.35 + 12));
      const side = (p.x - q.x) * cos(q.angle) + (p.z - q.z) * sin(q.angle);
      const objects = [];
      function watch(pos, angle, speed, width, length) {
        if (distance(p, pos) > reach + 46 || !sameLevel(p, pos)) return;
        objects.push({ pos, angle, vx: speed * sin(angle), vz: -speed * cos(angle), width, length });
      }
      for (const c of [...cars, ...patrols]) {
        if (c === p.car || !c.g.visible) continue;
        const bike = Tokyo.twoWheels(c);
        watch(c, c.angle, c.parked ? 0 : c.velocity || 0, bike ? 0.4 : c.halfWidth ?? 0.98, bike ? 1.25 : c.halfLength ?? 2.35);
      }
      for (const a of pedestrians()) {
        if (!a.root.visible) continue;
        const angle = PI / 2 - (a.root.rotation?.y || 0);
        watch(a.root.position, angle, a.recovery ? 0 : a.pace || 0, 0.63, 0.63);
      }

      // Predict crossing traffic at the time the Tesla would get there.
      // Restrict extrapolation because vehicles can turn or stop at junctions.
      const samples = [];
      let j = index,
        end = remaining(q);
      for (let d = 0.8; d < reach; d += 1.15) {
        while (d > end && j + 1 < path.length) end += path[++j].len;
        const angle = path[j].angle;
        const center = offset(path[j], angle, d - end);
        const time = Math.min(2.5, (2 * d) / (v + Math.sqrt(v * v + 15 * grip * d)));
        const nearby = [];
        for (const o of objects) {
          const x = o.pos.x + o.vx * time - center.x,
            z = o.pos.z + o.vz * time - center.z;
          const cross = Math.abs(sin(o.angle - angle)),
            dot = Math.abs(cos(o.angle - angle));
          const forward = x * sin(angle) - z * cos(angle);
          if (Math.abs(forward) > nose + 0.4 + dot * o.length + cross * o.width) continue;
          // Let the rear of a completed pass pull away from a stopped queue.
          const oncoming = o.vx * sin(angle) - o.vz * cos(angle) < -1;
          const margin = oncoming ? 1.8 : forward < -2 && v < 4 ? 0.88 : 1.16;
          nearby.push({
            lateral: x * cos(angle) + z * sin(angle),
            width: margin + extraWidth + dot * o.width + cross * o.length,
          });
        }
        samples.push({ center, angle, d, nearby });
      }

      // On long straights take the opposing lane, even without a slower
      // car ahead. Leave space to merge back before a turn or the drop-off.
      const across = q.across || 0;
      const merge = Math.max(18, (v + 2) * Math.sqrt((0.51 * across) / grip));
      const attack = across && turnIn > merge + (shift === across ? 9 : 32) &&
        Math.abs(delta(p.angle, q.angle)) < 0.35;
      let best = -Infinity,
        target = 0;
      const lines = [0, 2.85, -2.85, 1.55, -1.55, 4.15, -4.15];
      if (attack) lines.unshift(across);
      for (const candidate of lines) {
        const change = candidate - side;
        const span = Math.max(6, (v + 2) * Math.sqrt((0.51 * Math.abs(change)) / grip));
        let free = reach,
          curb = 0,
          prev = p;
        for (const { center, angle, d, nearby } of samples) {
          const t = Math.min(1, d / span);
          const u = side + change * t * t * (3 - 2 * t) + sin(p.angle - q.angle) * d * (1 - t) ** 2;
          const point = offset(center, angle, 0, u);
          const height = Tokyo.floor(point);
          // The traffic envelope already includes both bumpers. For a wall
          // or kerb, measure clearance from the nose instead of the centre.
          if (nearby.some((o) => Math.abs(u - o.lateral) < o.width)) {
            free = Math.max(0, d - 0.95);
            break;
          }
          if (
            height > 0.15 ||
            !Tokyo.walkable(point, (v < 4 ? 0.9 : 0.98) + extraWidth) ||
            !bridge.allowed(prev, point, 0.97 + extraWidth)
          ) {
            free = Math.max(0, d - nose - 0.15);
            break;
          }
          if (height > 0) curb++;
          prev = point;
        }
        // If the preferred line is blocked, favour a full return to our
        // lane over squeezing alongside an oncoming vehicle.
        const cost =
          Math.abs(candidate) * 1.25 +
          Math.min(4, curb * 0.23) +
          (candidate === shift ? 0 : 1.7) +
          (turnIn < span + 9 ? Math.abs(candidate) * 3 : 0);
        const score = free - Math.min(cost, free * 0.45);
        if (score > best) {
          best = score;
          target = candidate;
          clearAhead = free === reach ? Infinity : free;
        }
        if (candidate === lines[0] && free === reach && !curb) break;
      }
      shift = target;
    }
    return Math.sqrt(2 * brake * Math.max(0, clearAhead - v * 0.1));
  }

  // Keep graph references out of the coordinates returned to the minimap.
  const junctions = new WeakMap();

  // At walking speed the tyre model follows a bicycle arc. Search both
  // steering locks, including a short angled retreat before pulling out.
  function manoeuvre(aim, walkers, detour = false) {
    const wheelbase = p.car.wheelbase;
    const step = 0.32;
    function advance(at, steer, sign) {
      const yaw = sign * step * Math.tan(steer) / wheelbase;
      const q = offset(at, at.angle + yaw / 2, sign * step, yaw * wheelbase / 2);
      q.angle = at.angle + yaw;
      q.upper = p.upper;
      if ((!hacked && !p.upper && Tokyo.floor(q) > 0.1) || !safePose(q, q.angle, walkers)) return;
      return q;
    }
    let best, score = Infinity;
    function forward(origin, reverse) {
      for (const angle of [0, -0.18, 0.18, -0.35, 0.35, -0.69, 0.69]) {
        let at = origin;
        for (let i = 1; i <= 20; i++) {
          at = advance(at, angle, 1);
          if (!at) break;
          const travel = i * step;
          if (travel < (detour ? 3.8 : 1.25)) continue;
          const error = Math.abs(delta(at.angle, bearing(at, aim)));
          const gap = distance(at, aim);
          if (gap > 1 && error > (detour ? 0.85 : 1.3)) continue;
          const cost = gap + Math.min(gap, 2) * error + (reverse?.travel || 0) * 0.45;
          if (cost >= score || (!detour && cost > distance(p, aim) - 0.4)) continue;
          score = cost;
          const pull = { angle, travel: travel - step, direction: 1 };
          best = reverse ? { ...reverse, next: pull } : pull;
        }
      }
    }
    forward(p);
    if (!best && (detour || idle > 2.8)) {
      for (const angle of [0, -0.18, 0.18, -0.62, 0.62]) {
        let at = p;
        for (let i = 1; i <= 9; i++) {
          at = advance(at, angle, -1);
          if (!at) break;
          if (i % 3 === 0) forward(at, { angle, travel: i * step, direction: -1 });
        }
      }
    }
    return best;
  }

  function recover(aim) {
    const walkers = pedestrians();
    // The waypoint may already have advanced while the car is still
    // straddling the junction. Try the opposite turn before going straight.
    for (const point of [path[index - 1], path[index]]) {
      const junction = junctions.get(point);
      if (!junction || distance(p, point) > 9) continue;
      const { node, incoming, outgoing, heading, turn } = junction;
      // A short queue on a through street rarely warrants a trip around
      // the block. Give it time to move before changing the itinerary.
      if (Math.abs(turn) < 0.45 && idle < (hacked ? 4 : 10)) continue;
      const exits = [];
      for (const edge of node.edges) {
        if (edge === incoming || edge === outgoing || (!hacked && edge.one && node !== edge.a)) continue;
        const dir = node === edge.a ? 1 : -1;
        const angle = edge.angle + (dir < 0 ? PI : 0);
        const bend = delta(heading, angle);
        if (Math.abs(bend) > 1.98 || bridge.elevated(node, angle) !== bridge.elevated(node, heading)) continue;
        exits.push({ edge, dir, angle, bend });
      }
      exits.sort((a, b) => Math.abs(a.bend + turn) - Math.abs(b.bend + turn));
      for (const exit of exits) {
        const target = offset(node, exit.angle, Math.min(8, exit.edge.len), Tokyo.trafficLane(exit.edge, 1));
        const plan = manoeuvre(target, walkers, true);
        if (!plan) continue;
        const alternative = route(destination.parking, p, exit);
        if (!alternative) continue;
        // Keep the old junction available if moving traffic interrupts
        // the retreat or blocks the new exit before we can turn.
        const pull = plan.next || plan;
        pull.route = alternative;
        return plan;
      }
    }
    // A dead end or one-way street can still allow a wider approach.
    if (hacked || idle > 6 || Math.abs(delta(p.angle, bearing(p, aim))) > 0.45)
      return manoeuvre(aim, walkers);
  }

  function manoeuvreControls(input, dt, stop) {
    const move = escape;
    move.travel -= p.speed * move.direction * dt;
    move.time = (move.time || 0) + dt;
    if (move.travel <= 0 || move.time > 4 || (move.time > 0.65 && !p.speed)) {
      if (move.travel <= 0 && move.route) {
        path = move.route;
        index = 1;
        shift = 0;
      }
      escape = move.travel <= 0 ? move.next : undefined;
      scanIn = 0;
      return stop;
    }
    // Set the wheels before applying power, especially when changing gear.
    const hold = p.speed * move.direction < 0 || Math.abs(p.car.steer - move.angle) > 0.08;
    const drive = !hold && Math.abs(p.speed) < 2.25 ? move.direction : 0;
    return { ...input, drive, steering: move.angle, brake: hold };
  }

  function expressPass(track, v, grip) {
    const { s, side, take } = p.express;
    const left = Tokyo.express.leftLane;
    const exit = take && track.exit && s < track.exit.join ? track.exit : track.last;
    const remaining = exit.join - s;
    const top = Tokyo.carLimit(p.car, false) * Math.sqrt(grip);
    const brake = 14 * grip;
    function check(target) {
      let limit = top,
        open = true;
      for (const c of motorists) {
        if (!c.g.visible || c.express.id !== track.id || Math.abs(c.express.side - target) > 1.95) continue;
        const gap = c.express.s - s;
        const closing = v - c.velocity;
        if (gap < 8 + Math.max(0, closing) * 1.15 && gap > -8 + Math.min(0, closing) * 1.5) open = false;
        if (gap > 0)
          limit = Math.min(
            limit,
            Math.sqrt(c.velocity ** 2 + 2 * brake * Math.max(0, gap - 7)),
            Math.max(0, c.velocity + (gap - 7) * 1.2),
          );
      }
      return { limit, open };
    }
    const slow = check(left),
      fast = check(-left);
    lane ??= side > 0 ? -left : left;
    const exiting = remaining < Math.max(95, v * 2.5);
    const current = lane === left ? slow : fast;
    const other = lane === left ? fast : slow;
    if (
      other.open &&
      (exiting
        ? lane !== left
        : other.limit > current.limit + 3 || (lane !== left && slow.limit >= fast.limit - 0.5))
    ) {
      lane = -lane;
    }
    let limit = lane === left ? slow.limit : fast.limit;
    // Until the rear clears the old lane, respect traffic in both.
    if (Math.abs(side - lane) > 1.4) limit = Math.min(limit, slow.limit, fast.limit);
    if (exiting && lane !== left) limit = Math.min(limit, slow.limit, Math.max(0, remaining - 63));
    return Math.min(limit, Math.sqrt(13 ** 2 + 2 * brake * Math.max(0, remaining - 7)));
  }

  // Feed the existing tyre model the same steering and drift inputs in
  // rehearsal and in play. Release early so the rear settles on the exit.
  function slideInput(pose, manoeuvre) {
    const { target, sign, runUp } = manoeuvre;
    const left = (target - pose.angle) * sign;
    if (left <= 0.16) return;
    // A tighter radius keeps the U-turn inside the opposing lane.
    const speed = runUp ? 6.65 : 7.6;
    const launch = runUp && pose.speed < speed - 0.6 && left > PI - 0.05;
    return {
      drive: pose.speed < speed ? 1 : 0,
      brake: pose.speed > speed + 1,
      steering: launch ? 0 : sign * 0.7,
      turn: launch ? 0 : sign,
      drift: launch || left < 0.36 ? 0 : sign,
    };
  }
  function steerSlide(input, dt) {
    const cmd = slideInput(p, slide);
    if (cmd && slide.time < 3.75 && (!slide.time || p.speed > 0)) {
      slide.time += dt;
      return { ...input, ...cmd };
    }
    slide = undefined;
    scanIn = 0;
    if (cmd) {
      // A car can enter the rehearsal path mid-slide. Stay engaged and
      // let the stopped-car planner look for another exit.
      return { ...input, drive: 0, brake: true };
    }
  }
  function trySlide(angle, runUp = false) {
    if (!safePose || p.upper || p.car.pavement || p.car.impact || p.car.damage > 0.7 ||
        driving.grip() < 0.9 || p.speed < 0 || p.speed > 11) return;
    const trial = { ...p, car: { ...p.car } };
    const move = { target: p.angle + angle, sign: Math.sign(angle), runUp, time: 0 };
    const walkers = pedestrians();
    const clear = (at, yaw) => !at.express && !Tokyo.floor(at) && safePose(at, yaw, walkers) &&
      !walkers.some((a) => distance(at, a.root.position) < 4);
    for (let i = 0; i < 90; i++) {
      const cmd = slideInput(trial, move);
      if (!cmd) return { move, exit: trial };
      driving.drive(trial, 1 / 24, cmd, clear, true);
      if (trial.speed <= 0) return;
    }
  }
  function route(goal, origin = p, exit) {
    const end = network.snap(goal);
    const queue = new Set(),
      costs = [new Map(), new Map()];
    let finish;
    function visit(previous, edge, dir, f) {
      if (!hacked && dir < 0 && edge.one) return;
      const angle = edge.angle + (dir < 0 ? PI : 0);
      const a = dir > 0 ? edge.a : edge.b,
        b = dir > 0 ? edge.b : edge.a;
      const turn = Math.abs(delta(previous?.angle ?? origin.angle, angle));
      // For a forced exit the manoeuvre already verified the first turn.
      if (turn > (previous ? 1.98 : exit ? PI : 1.64)) return;
      if (previous && bridge.elevated(a, angle) !== bridge.elevated(a, previous.angle)) return;
      // Prefer through roads over tight turns into single-lane alleys.
      const cost = (previous?.cost || 0) + turn * 9;
      const weight = edge.w < 7 ? (hacked ? 1.5 : 2.4) : edge.w < 10 ? (hacked ? 1.1 : 1.35) : 1;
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
    if (exit) visit(null, exit.edge, exit.dir, exit.dir > 0 ? 0 : 1);
    else {
      const start = network.snap(origin);
      for (const dir of [1, -1]) visit(null, start.edge, dir, start.f);
    }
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
    const points = [{ x: origin.x, z: origin.z }];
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
      if (hacked && !edge.one && edge.w >= 7 && edge.w <= 14)
        point.across = -2 * side;
      if (next) {
        // Starting inside a junction can collapse the first two GPS
        // points. Keep the exit options even when the segment disappears.
        const merge = distance(points.at(-1), point) < 0.6;
        junctions.set(merge ? points.at(-1) : point, {
          node: b, incoming: edge, outgoing: next.edge, heading: angle, turn: delta(angle, next.angle),
        });
        if (merge) continue;
      }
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
    slide = path = destination = null;
    active = false;
  }
  function start(place) {
    if (!Tokyo.isTesla(p.car) || !place?.parking) return false;
    resetPass();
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
    // Only reverse direction on a wide surface street, with a clear
    // approach and an onward route shorter than going around the block.
    if (hacked && cos(bearing(p, place.parking) - p.angle) < -0.75 && distance(p, place.parking) > 18) {
      const start = network.snap(p);
      if (start.edge.w >= 12 && Math.abs(sin(start.edge.angle - p.angle)) < 0.2) {
        const side = (start.x - p.x) * cos(p.angle) + (start.z - p.z) * sin(p.angle);
        const turn = trySlide(side < 0 ? -PI : PI, true);
        if (turn && network.snap(turn.exit).edge === start.edge) {
          const back = route(place.parking, turn.exit);
          if (back && (!path || back[0].left + 15 < path[0].left)) {
            path = back;
            slide = turn.move;
          }
        }
      }
    }
    if (!path) {
      cancel();
      UI.toast('noRoute');
      return false;
    }
    index = 1;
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
  function normalSpeed(error, look, remainingTrip, q, v, grip, signal) {
    let speed = (p.slow ? 8 : 13.5) * Math.sqrt(grip);
    let ahead = Math.max(0, remaining(q));
    for (let i = index; i < path.length - 1 && ahead < 90; i++) {
      const turn = Math.abs(delta(path[i].angle, path[i + 1].angle));
      if (turn > 0.29) speed = Math.min(speed, Math.sqrt((18 / turn + 9 * Math.max(0, ahead - 6)) * grip));
      ahead += path[i + 1].len;
    }
    speed = Math.min(speed, Math.sqrt((7 * grip) / Math.max(0.01, Math.abs((2 * sin(error)) / look))));
    if (Math.abs(error) > 0.38) speed = Math.min(speed, 4.3 * Math.sqrt(grip));
    let gap = Math.min(remainingTrip - 0.9, signal);
    function obstacle(o, width, margin) {
      if (!sameLevel(p, o)) return;
      const x = o.x - p.x,
        z = o.z - p.z;
      const d = x * sin(p.angle) - z * cos(p.angle);
      const side = Math.abs(x * cos(p.angle) + z * sin(p.angle));
      const extraWidth = (p.car.halfWidth ?? 0.93) + (o.halfWidth ?? 0.93) - 1.86;
      const extraLength = (p.car.halfLength ?? 2.26) + (o.halfLength ?? 2.26) - 4.52;
      if (d < 0 || d > 32 || side > width + extraWidth) return;
      // A car alongside must be able to yield to us at a merge.
      if (d < 1.5 && side > 2.15 && cos(o.angle - p.angle) > 0.75) return;
      gap = Math.min(gap, d - margin - extraLength);
    }
    for (const c of cars) {
      if (c === p.car || !c.g.visible) continue;
      const cross = Math.abs(sin(c.angle - p.angle));
      obstacle(c, Tokyo.twoWheels(c) ? 1.4 : 1.94 + 1.65 * cross, Tokyo.twoWheels(c) ? 3.8 : 5.4);
    }
    for (const a of people) if (a.root.visible) obstacle(a.root.position, 1.48, 3.2);
    return gap < 0.16 ? 0 : Math.min(speed, Math.sqrt(8 * grip * gap));
  }
  function controls(input, dt, t) {
    if (!active) return input;
    if (!Tokyo.isTesla(p.car) || input.drive || input.turn || input.drift || input.brake) {
      cancel('manual');
      return input;
    }
    if (slide && hacked && !p.express) {
      const cmd = steerSlide(input, dt);
      if (cmd) return cmd;
    }
    const v = Math.max(0, p.speed),
      grip = driving.grip();
    if (p.express) {
      if (path) start(destination); // Entered a ramp from a surface route.
      const { id, s } = p.express;
      const track = Tokyo.express.tracks[id];
      if (hacked && !track.ramp) {
        const limit = expressPass(track, v, grip);
        return { ...input, lane, steering: 0, drive: v < limit - 0.2 ? 1 : 0, brake: v > limit + 0.5 };
      }
      lane = undefined;
      let limit = (p.slow ? 11 : 23) * Math.sqrt(grip);
      if (track.ramp) {
        limit = Math.min(limit, track.entry ? 18 : 13);
        if (!track.entry) limit = Math.min(limit, Math.sqrt(8 * grip * (track.length - s) + 10));
      }
      for (const c of motorists) {
        if (!c.g.visible || c.express.id !== id || c.express.s <= s || c.express.side > 0) continue;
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
    const stop = { ...input, brake: true, drive: 0, steering: 0 };
    const signal = hacked ? Infinity : Math.min(
      Tokyo.signals.stopDistance(p.car, t, v, grip),
      Tokyo.signals.mandatory(p.car, t, v),
    );
    if (signal < 7) escape = undefined;
    if (escape) return manoeuvreControls(input, dt, stop);
    while (index < path.length - 1 && remaining(path[index]) < 0.9) index++;
    const q = path[index];
    const remainingTrip = q.left + distance(p, q);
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
    const rescan = scanIn <= dt;
    let speed, changingLanes = false;
    if (hacked) {
      // Reserve enough road to brake into the first bend or the final stop.
      let turnIn = Math.max(0, remaining(q));
      let j = index;
      while (j < path.length - 1 && turnIn < 270 && Math.abs(delta(path[j].angle, path[j + 1].angle)) <= 0.29)
        turnIn += path[++j].len;
      speed = Math.min(
        Tokyo.carLimit(p.car, false) * Math.sqrt(grip),
        passingLine(q, v, grip, dt, turnIn),
        Math.sqrt(28 * grip * Math.max(0, remainingTrip - 1)),
      );
      const next = path[index + 1];
      if (rescan && j === index && next && !shift && !escape && v >= 4 && turnIn > 4 && turnIn < 6.2 &&
          clearAhead > turnIn && next.len > 10 && Math.abs(delta(p.angle, q.angle)) < 0.2) {
        const bend = delta(p.angle, next.angle);
        if (Math.abs(bend) > 1.08 && Math.abs(bend) < 2) {
          const plan = trySlide(bend);
          if (plan) {
            const lateral = (plan.exit.x - q.x) * cos(next.angle) + (plan.exit.z - q.z) * sin(next.angle);
            if (Math.abs(lateral) < 2.1) {
              slide = plan.move;
              index++;
              return steerSlide(input, dt);
            }
          }
        }
      }
      if (j < path.length - 1) speed = Math.min(speed, Math.sqrt(grip * (20 + 28 * Math.max(0, turnIn - 6))));
      // Finish the merge before steering around a corner. In a bend the
      // next GPS segment can be behind the front axle for a few frames.
      const aligned = Math.abs(delta(p.angle, q.angle)) < 0.48;
      // A lane change is not a tight bend. Let tyre grip limit the
      // steering while the traffic scan controls braking on a straight.
      changingLanes = q.across && aligned && turnIn > look + 12 &&
        (shift || (p.x - q.x) * cos(q.angle) + (p.z - q.z) * sin(q.angle) > 0.5);
      if (aligned && turnIn > look)
        aim = offset(aim, q.angle, 0, shift * Tokyo.smoothstep(turnIn, look, look + 7));
      if (!aligned) speed = Math.min(speed, 4.25 * Math.sqrt(grip));
    }
    const error = delta(p.angle, bearing(rear, aim));
    const curve = (2 * sin(error)) / Math.max(1, distance(rear, aim));
    const steering = Math.atan(p.car.wheelbase * curve);
    if (!hacked) speed = normalSpeed(error, look, remainingTrip, q, v, grip, signal);
    else if (!changingLanes) speed = Math.min(speed, Math.sqrt((10 * grip) / Math.max(0.001, Math.abs(curve))));
    // A blocked wheel can creep a few centimetres on each attempt. Count
    // actual displacement rather than resetting the clock with every twitch.
    if (distance(p, anchor) > 1 || signal < 7) {
      anchor = { x: p.x, z: p.z };
      idle = 0;
    } else idle += dt;
    retry -= dt;
    if (safePose && idle > (hacked ? 1.1 : 2.5) && retry <= 0 && Math.abs(p.speed) < 0.5 &&
        remainingTrip > 5 && !p.car.impact) {
      retry = 1;
      escape = recover(aim);
      if (escape) {
        return manoeuvreControls(input, dt, stop);
      }
    }
    if (idle > 34 || Math.abs(error) > 1.65 || distance(p, q) - remaining(q) > 9) {
      // A partially completed turn can put the original waypoint behind
      // us. Stop and allow recovery before asking for manual control.
      if (safePose && idle < 6 && remainingTrip > 5) return stop;
      cancel('takeOver');
      return stop;
    }
    return { ...input, steering, drive: v < speed - 0.14 ? 1 : 0, brake: v > speed + 0.23 || speed < 0.15 };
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
      if (hacked === !!value) return;
      if (!value && slide && active) cancel('takeOver');
      hacked = !!value;
      if (hacked) p.slow = false;
      // Rebuild from our current position so normal mode can't inherit
      // a shortcut against traffic. Leave motorway exit choices alone.
      if (active && !p.express) start(destination);
      else resetPass();
    },
    get destination() {
      return destination;
    },
    get active() {
      return active;
    },
  };
};
