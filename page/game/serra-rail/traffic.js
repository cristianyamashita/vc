// Cars use the same graded street sections and stop lines as the pavement.
(() => {
  const T = THREE;
  const { Batch, vec, clamp, random, wrap } = Serra;
  const halfLength = 2.1,
    spacing = 6.25;
  const minimumSpeed = 8.6,
    acceleration = 3.6;
  const paints = [0xc33227, 0x28789d, 0xf8ecd4, 0xe1a028, 0x335d54, 0x93bcca, 0x732727, 0xeee5cc, 0x2a405d];

  // All three body styles have the same wheelbase and bumper positions.
  function body(style) {
    const b = new Batch(),
      color = paints[style];
    const van = style === 2,
      wagon = !van && style % 3 === 1;
    const tire = 0x191d21,
      trim = 0x303941,
      chrome = 0xbcc1bd,
      glass = 0x233947;
    const roof = van ? 1.99 : wagon ? 1.65 : 1.48;
    const back = van ? -1.98 : wagon ? -1.88 : -1.36;
    const rear = van ? -1.94 : wagon ? -1.6 : -0.82;
    const windshield = van ? 1.54 : 1.17,
      front = van ? 1.1 : 0.52;
    const panel = (a, c, d, e, tint) => b.quad(vec(...a), vec(...c), vec(...d), vec(...e), tint);
    b.box(0, 0.42, 0, 3.98, 0.28, 1.65, trim);
    b.box(0, 0.68, 0, 4.04, 0.54, 1.78, color);
    b.box(-0.03, 0.96, 0, 3.89, 0.08, 1.72, color);
    b.box((front + rear) / 2, roof, 0, front - rear + 0.1, 0.094, 1.51, color);
    for (const s of [-1, 1]) {
      const x = s * 2.04;
      b.box(x, 0.45, 0, 0.12, 0.14, 1.82, chrome);
      b.box(x, 0.567, 0, 0.13, 0.073, 1.76, tire);
      b.box(x, 0.684, 0, 0.05, 0.131, 0.44, 0xf7ecd0);
      b.box(x, 0.48, 0, 0.058, 0.1, 1.8, trim);
      b.box(2.03, 0.796, s * 0.636, 0.09, 0.19, 0.39, 0xfff7cc);
      b.box(2.04, 0.77, s * 0.84, 0.08, 0.136, 0.084, 0xf0981e);
      b.box(-2.03, 0.79, s * 0.65, 0.085, 0.24, 0.422, 0x571519);
      b.box(-2.074, 0.73, s * 0.646, 0.024, 0.05, 0.33, 0xffaf42);
      b.box(0, 0.71, s * 0.893, 3.92, 0.05, 0.024, trim);
      b.box(0, 0.977, s * 0.87, 3.89, 0.039, 0.05, chrome);
      const a = [back, 1, s * 0.858],
        c = [windshield, 1, s * 0.858],
        d = [front, roof, s * 0.74],
        e = [rear, roof, s * 0.74];
      panel(a, c, d, e, glass);
      panel(
        [back, 1, s * 0.86],
        [back + 0.16, 1, s * 0.86],
        [rear + 0.13, roof, s * 0.744],
        [rear, roof, s * 0.744],
        color
      );
      panel(
        [windshield - 0.084, 1, s * 0.86],
        [windshield, 1, s * 0.86],
        [front, roof, s * 0.744],
        [front - 0.084, roof, s * 0.744],
        color
      );
      const post = van ? 0.32 : -0.26;
      panel(
        [van ? back : post - 0.11, 1, s * 0.862],
        [post, 1, s * 0.862],
        [post, roof, s * 0.746],
        [van ? rear : post - 0.11, roof, s * 0.746],
        van ? color : trim
      );
      b.box(post + 0.23, 0.87, s * 0.9, 0.2, 0.036, 0.032, chrome);
      b.box(windshield - 0.21, 1.05, s * 0.953, 0.13, 0.112, 0.23, trim);
      if (wagon) b.box(-0.54, roof + 0.068, s * 0.61, 1.8, 0.046, 0.065, trim);
      for (const axle of [-1.3, 1.3]) {
        const wheel = (z, w, r, tint) => b.rod(vec(axle, 0.328, s * z), vec(axle, 0.328, s * (z + w)), r, tint, 14);
        wheel(0.704, 0.217, 0.327, tire);
        wheel(0.921, 0.011, 0.197, chrome);
        wheel(0.932, 0.014, 0.091, trim);
      }
    }
    b.box(2.034, 0.823, 0, 0.028, 0.176, 0.81, trim);
    for (const y of [0.79, 0.86]) b.box(2.052, y, 0, 0.016, 0.022, 0.77, chrome);
    for (const [base, top] of [
      [windshield, front],
      [back, rear],
    ]) {
      panel([base, 1, -0.858], [base, 1, 0.858], [top, roof, 0.74], [top, roof, -0.74], glass);
      const x = base * 0.21 + top * 0.79,
        y = 1 + (roof - 1) * 0.79;
      b.rod(vec(x, y, -0.75), vec(x, y, 0.75), 0.019, 0x5c7682, 4);
    }
    return b.mesh(Serra.paint).geometry;
  }

  function visuals(group, cars) {
    const models = new Map();
    function instances(geometry, material, n) {
      const m = new T.InstancedMesh(geometry, material, n);
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = true;
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      group.add(m);
      return m;
    }
    for (const car of cars) {
      if (!models.has(car.style))
        models.set(
          car.style,
          instances(body(car.style), Serra.paint, cars.filter((c) => c.style === car.style).length)
        );
      car.model = models.get(car.style);
    }
    const lamps = new Batch();
    for (const s of [-1, 1]) lamps.box(-2.079, 0.83, s * 0.646, 0.025, 0.113, 0.33, 0xffffff);
    const lights = instances(lamps.mesh().geometry, new T.MeshBasicMaterial(), cars.length);
    lights.castShadow = false;
    const on = new T.Color(0xff3420),
      off = new T.Color(0x801915);
    const obj = new T.Object3D();
    return () => {
      for (const m of group.children) m.count = 0;
      for (const car of cars) {
        const { road, sign, s, model } = car;
        if (s < halfLength) continue;
        const d = sign === 1 ? s : road.length - s;
        const offset = -sign * 1.67;
        const front = road.at(d + sign * 1.3, offset),
          rear = road.at(d - sign * 1.3, offset);
        obj.position.copy(front).lerp(rear, 0.5);
        obj.position.y += 0.026;
        const dir = front.sub(rear).normalize();
        obj.rotation.set(0, -Math.atan2(dir.z, dir.x), Math.asin(dir.y), 'YXZ');
        obj.updateMatrix();
        model.setMatrixAt(model.count++, obj.matrix);
        lights.setColorAt(lights.count, car.braking ? on : off);
        lights.setMatrixAt(lights.count++, obj.matrix);
      }
      for (const m of group.children) m.instanceMatrix.needsUpdate = true;
      if (lights.instanceColor) lights.instanceColor.needsUpdate = true;
    };
  }

  // Distances increase in the driver's direction on both lanes. Treat
  // crossings too close to fit a waiting vehicle as a single clear zone.
  function zones(road, sign, signals) {
    const result = [];
    const groups = sign === 1 ? road.groups : road.groups.slice().reverse();
    for (const g of groups) {
      const stop = (sign === 1 ? g.a : road.length - g.b) - 1.78 - halfLength - 0.26;
      const exit = (sign === 1 ? g.b : road.length - g.a) + halfLength + 0.7;
      const prev = result.at(-1);
      if (prev && stop < prev.exit + 0.5) {
        prev.exit = exit;
        prev.signals.push(signals.get(g));
      } else result.push({ stop, exit, signals: [signals.get(g)] });
    }
    return result;
  }

  function create(network, gates) {
    const group = new T.Group(),
      lanes = [],
      cars = [];
    const signals = new Map(gates.children.map((item) => [item.userData.r, item.userData]));
    const rng = random(192);
    for (const road of network.roads) {
      if (road.length < halfLength * 2 + 0.6) continue;
      for (const sign of [1, -1]) {
        const crossings = zones(road, sign, signals);
        const lane = { crossings, vehicles: [], end: road.length - halfLength };
        const count = Math.max(1, Math.round(road.length / 58));
        for (let i = 0; i < count; i++) {
          let style = Math.floor(rng() * paints.length);
          if (style === cars.at(-1)?.style) style = (style + 4) % paints.length;
          const car = { road, sign, style, cruise: minimumSpeed + rng() * 2.3 };
          lane.vehicles.push(car);
          cars.push(car);
        }
        lanes.push(lane);
        for (const zone of crossings) {
          // Time to clear from a standing start, lower the arms and leave
          // a small margin for one simulation update.
          const seconds = (zone.exit - zone.stop) / minimumSpeed + minimumSpeed / (2 * acceleration) + 1.72 + 0.5;
          for (const signal of zone.signals) signal.clearTime = seconds;
        }
      }
    }
    const draw = cars.length ? visuals(group, cars) : () => {};
    const order = (a, b) => b.s - a.s;
    function reset() {
      for (const { vehicles, end, crossings } of lanes) {
        const first = crossings[0]?.stop;
        const start =
          first === undefined
            ? halfLength + (end - halfLength) * 0.42
            : Math.min(first, Math.max(halfLength + 0.1, first - 9));
        vehicles.forEach((car, i) => {
          car.s = wrap(start + (i * end) / vehicles.length, end);
          for (const c of crossings) if (car.s > c.stop && car.s < c.exit) car.s = c.stop;
          car.speed = 0;
          car.braking = false;
        });
        vehicles.sort(order);
        for (let i = 1; i < vehicles.length; i++) vehicles[i].s = Math.min(vehicles[i].s, vehicles[i - 1].s - spacing);
      }
      draw();
    }
    function step(dt) {
      for (const { vehicles, end, crossings } of lanes) {
        let limit = Infinity;
        for (const car of vehicles) {
          let stop = limit;
          for (const c of crossings) {
            if (car.s > c.stop + 1e-6) continue;
            // Reserve space beyond the tracks before committing to cross.
            if (limit < c.exit || c.signals.some((g) => g.warning || g.closed > 0)) {
              stop = Math.min(stop, c.stop);
              break;
            }
          }
          const free = Math.max(0, stop - car.s);
          const target = Math.min(car.cruise, Math.sqrt(8 * free));
          const speed = clamp(target, car.speed - 5 * dt, car.speed + acceleration * dt);
          const advance = Math.min(free, dt * speed);
          car.braking = target < car.speed - 0.1 || free < 0.1;
          car.speed = advance / dt;
          car.s += advance;
          limit = car.s - spacing;
        }
        // Open streets have an inlet and outlet. Queue the next arrival
        // off the map if traffic is backed up all the way to the inlet.
        if (vehicles[0].s >= end) {
          const car = vehicles.shift();
          car.s = Math.min(-7, limit);
          vehicles.push(car);
        }
      }
    }
    function update(dt) {
      if (dt > 0) {
        const n = Math.ceil(dt * 24);
        for (let i = 0; i < n; i++) step(dt / n);
        draw();
      }
      for (const signal of signals.values()) signal.busy = false;
      for (const { vehicles, crossings } of lanes) {
        for (const c of crossings) {
          if (vehicles.some((car) => car.s > c.stop + 1e-6 && car.s < c.exit)) for (const g of c.signals) g.busy = true;
        }
      }
    }
    return { group, cars, lanes, reset, update };
  }
  Serra.traffic = { create };
})();
