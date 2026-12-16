// Patrol cars use the street graph for long turns and steer locally for the
// last few metres. Keep them outside the pool of cars available to drive.
Tokyo.pursuit = ({
  player,
  hero,
  occupants,
  makeCar,
  makePerson,
  driving,
  placeCar,
  freeCar,
  sameLevel,
  curbside,
  touches,
  canWalk,
}) => {
  const { T, Batch, PI, distance, offset, bearing, delta, clamp, bridge } = Tokyo;
  const patrols = [];
  const arrestTime = 4;
  const arrestRadius = 10;
  const { smoothstep, lerp } = Tokyo;
  const { ground } = Tokyo.terrain;
  let arrest, cuffs;
  function showCuffs() {
    if (!cuffs) {
      const metal = new T.MeshPhongMaterial({ color: 0xc8d2df, shininess: 95 });
      const ring = new T.TorusGeometry(0.061, 0.011, 6, 16);
      cuffs = hero.limbs.map(({ elbow }) => {
        const band = new T.Mesh(ring, metal);
        band.rotation.x = PI / 2;
        band.position.y = -0.25;
        elbow.add(band);
        return band;
      });
    }
    for (const band of cuffs) band.visible = true;
  }
  let wanted = 0,
    captured = 0,
    away = 0,
    nextRoute = 0;
  let nav, badge;
  function patrol(i) {
    const car = makeCar(2, true);
    car.g.userData.patrol = true;
    car.g.name = 'patrol';
    const trim = new Batch();
    trim.box(-0.28, 1.514, 0, 0.42, 0.077, 1.31, 0x171e29);
    trim.box(-0.28, 1.59, 0, 0.31, 0.09, 1.2, 0xb61b23);
    for (const s of [-1, 1]) {
      trim.box(0, 0.458, 0.921 * s, 1.98, 0.365, 0.027, 0x0b1017);
      trim.box(s * 2.361, 0.384, 0, 0.073, 0.162, 1.63, 0x101721);
    }
    car.body.add(trim.mesh());
    if (!badge) {
      const print = document.createElement('canvas');
      print.width = 512;
      print.height = 112;
      const ctx = print.getContext('2d');
      ctx.fillStyle = '#101724';
      ctx.fillRect(0, 0, 512, 112);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 64px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('警視庁  POLICE', 256, 79, 477);
      const map = new T.CanvasTexture(print);
      map.colorSpace = T.SRGBColorSpace;
      badge = new T.MeshBasicMaterial({ map });
    }
    car.beacons = [];
    for (const side of [-1, 1]) {
      const panel = new T.Mesh(new T.PlaneGeometry(1.61, 0.327), badge);
      panel.position.set(0, 0.458, side * 0.939);
      panel.rotation.y = side < 0 ? PI : 0;
      car.body.add(panel);
      const light = new T.Mesh(new T.BoxGeometry(0.38, 0.16, 0.44), new T.MeshBasicMaterial());
      light.position.set(-0.28, 1.62, side * 0.454);
      car.body.add(light);
      car.beacons.push(light);
    }
    car.index = i;
    const officer = makePerson(41 + i * 14, [0x203c69, 0x162642, 0x162d57, 0x171a20]);
    officer.root.name = 'officer';
    officer.root.visible = false;
    const uniform = new Batch();
    uniform.box(0.16, 1.31, 0.085, 0.023, 0.056, 0.051, 0xf4c769);
    uniform.box(-0.14, 1.33, 0, 0.025, 0.048, 0.3, 0xbcd1db);
    uniform.box(0.16, 1.21, 0, 0.018, 0.035, 0.305, 0xbcd1db);
    for (const s of [-1, 1]) uniform.box(0, 1.43, 0.175 * s, 0.14, 0.028, 0.111, 0xc5cce1);
    uniform.box(0, 1.04, 0, 0.286, 0.06, 0.38, 0x0a1527);
    officer.root.add(uniform.mesh());
    const cap = new Batch();
    cap.box(0, 0.118, 0, 0.254, 0.085, 0.251, 0x142640);
    cap.box(0.138, 0.082, 0, 0.132, 0.014, 0.21, 0x101a25);
    cap.box(0.13, 0.125, 0, 0.012, 0.044, 0.037, 0xe5bc62);
    officer.face.add(cap.mesh());
    // A non-interactive silhouette for the arrest cutaway only.
    const prop = new Batch();
    prop.box(0.06, -0.36, 0, 0.062, 0.215, 0.045, 0x202633);
    prop.box(0, -0.3, 0, 0.115, 0.05, 0.046, 0x191f28);
    officer.prop = prop.mesh();
    officer.prop.visible = false;
    officer.limbs[1].elbow.add(officer.prop);
    car.officer = officer;
    car.g.visible = false;
    return car;
  }
  function spawn(c) {
    const aim = offset(player, player.angle + [PI, 0, PI / 2][c.index], 38 + c.index * 12);
    // Choose a reachable approach in the direction of travel. If the
    // first spot is occupied, try farther along the same block before
    // sending a patrol around the block on a different one-way street.
    const points = [];
    for (const edge of Tokyo.network.edges) {
      if (edge.len < 16 || Tokyo.segmentDistance(aim, edge.a, edge.b) > 85) continue;
      const s = clamp(
        ((aim.x - edge.a.x) * edge.dx + (aim.z - edge.a.z) * edge.dz) / edge.len,
        7,
        edge.len - 7,
      );
      for (const shift of [0, 10, -10]) {
        const u = s + shift;
        if (u < 7 || u > edge.len - 7) continue;
        const center = offset(edge.a, edge.angle, u);
        const d = distance(center, player);
        if (d < 26 || d > 100 || !Tokyo.signals.canSpawn(center)) continue;
        const route = nav.from(center);
        if (!route) continue;
        const dir = Math.cos(bearing(center, route.points[1]) - edge.angle) > 0 ? 1 : -1;
        if (edge.one && dir < 0) continue;
        const p = offset(edge.a, edge.angle, u, Tokyo.trafficLane(edge, dir));
        const angle = edge.angle + (dir < 0 ? PI : 0);
        points.push({ ...p, angle, cost: distance(p, aim) + route.length });
      }
    }
    for (const p of points.sort((a, b) => a.cost - b.cost)) {
      if (
        !freeCar(p, p.angle) ||
        [...curbside, ...patrols].some((o) => o !== c && o.g.visible && distance(o, p) < 6)
      )
        continue;
      Tokyo.damage.reset(c);
      placeCar(c, p, p.angle);
      c.g.visible = true;
      c.velocity = 6;
      c.stuck = 0;
      c.aim = null;
      return;
    }
  }
  function setLevel(level) {
    wanted = level;
    away = nextRoute = 0;
    nav ??= Tokyo.navigation();
    while (patrols.length < wanted) patrols.push(patrol(patrols.length));
  }
  function report() {
    if (arrest) return;
    setLevel(Math.min(3, wanted + 1));
    UI.toast('pedestrianHit');
  }
  function clear() {
    arrest = null;
    if (cuffs) for (const band of cuffs) band.visible = false;
    for (const car of patrols) {
      car.g.visible = car.officer.root.visible = car.officer.prop.visible = false;
      car.driver.visible = true;
      for (const { shoulder } of car.officer.limbs) shoulder.rotation.y = 0;
    }
    for (const { shoulder } of hero.limbs) shoulder.rotation.x = 0;
    wanted = captured = away = 0;
  }
  function dismount(car, target = player) {
    const officer = car.officer;
    const exits = [1.58, -1.58].flatMap((s) => [0.45, -1, 1.65].map((d) => offset(car, car.angle, d, s)));
    const door = exits.filter((p) => canWalk(car, p)).sort((a, b) => distance(a, target) - distance(b, target))[0];
    if (!door) return;
    // When traffic forces an early stop, give the officer a chance to
    // close the initial gap before counting down an escape.
    const range = Math.max(17, distance(door, player) - 6);
    Object.assign(officer, { ...door, upper: !!door.upper, travel: 0, door, path: [], replan: 0, range });
    officer.root.visible = true;
    car.driver.visible = false;
    officer.root.position.set(door.x, ground(door) + 0.01, door.z);
    officer.root.rotation.y = PI / 2 - bearing(door, player);
    car.velocity = 0;
    driving.animate(car);
  }
  // Plan just the next few strides on a small local grid. This lets an
  // officer round a parked car or a corner that the road graph can't see.
  function detour(from, target) {
    const start = { x: from.x, z: from.z, upper: from.upper, length: 0, cost: 0, i: 0, j: 0 };
    const open = [start],
      visited = new Set([0]);
    let best = start;
    for (let n = 0; n < 160 && open.length; n++) {
      let k = 0;
      for (let m = 1; m < open.length; m++) if (open[m].cost < open[k].cost) k = m;
      const node = open.splice(k, 1)[0];
      if (distance(node, target) < distance(best, target)) best = node;
      if (distance(best, target) < 0.5) break;
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const key = (node.i + i) * 1000 + node.j + j;
          if (visited.has(key)) continue;
          const q = { x: node.x + 0.5 * i, z: node.z + 0.5 * j, i: node.i + i, j: node.j + j };
          if (!canWalk(node, q)) continue;
          // The first step starts right against the obstruction. Check
          // its direction before committing to a diagonal across a corner.
          if (node === start && !canWalk(node, { x: node.x + i * 0.04, z: node.z + j * 0.04 })) continue;
          if (!canWalk(node, { x: node.x + i * 0.25, z: node.z + j * 0.25 })) continue;
          visited.add(key);
          q.length = node.length + (i && j ? 0.707 : 0.5);
          q.cost = q.length + distance(q, target) * 1.2;
          q.prev = node;
          open.push(q);
        }
    }
    const path = [];
    for (let q = best; q.prev; q = q.prev) if (q.length <= 4) path.push(q);
    return path;
  }
  function onFoot(car, dt, t) {
    const o = car.officer;
    const returning = !!player.car && !arrest;
    const goal = arrest?.exit || (returning ? o.door : player);
    const d = distance(o, goal);
    if (returning && (d < 0.48 || distance(o, car) < 1.45)) {
      o.root.visible = false;
      car.driver.visible = true;
      car.aim = null;
      return;
    }
    if (o.returning !== returning) o.path.length = 0;
    o.returning = returning;
    const pace = 3.45 + car.index * 0.12;
    let heading, q;
    function tryStep() {
      const aim = o.path.at(-1) || goal;
      heading = bearing(o, aim);
      q = offset(o, heading, Math.min(pace * dt, distance(o, aim)));
      return canWalk(o, q);
    }
    let clear = tryStep();
    if (!clear && t >= o.replan) {
      o.path = detour(o, goal);
      o.replan = t + 0.22;
      clear = tryStep();
    }
    const stop = arrest ? (arrest.age < arrest.out + 0.5 ? 2.35 : 0.76) : returning ? 0.35 : 0.8;
    const moving = d > stop && clear;
    if (!moving) heading = bearing(o, goal);
    o.angle = heading;
    o.speed = moving ? pace : 0;
    if (moving) {
      o.travel += distance(o, q);
      Object.assign(o, q);
      if (o.path.length && distance(o, o.path.at(-1)) < 0.01) o.path.pop();
    }
    o.root.position.set(o.x, Tokyo.terrain.ground(o) + 0.01, o.z);
    o.root.rotation.y = PI / 2 - heading;
    o.animate(t, 2, o.travel, moving);
  }
  function advance(c, dt, route) {
    const d = distance(c, player);
    const close = d < 17 && sameLevel(c, player);
    if (route || !c.aim) {
      const guide = nav.from(c);
      c.aim = guide ? guide.points.find((p) => distance(c, p) > 7) || guide.end : player;
    }
    const aim = close ? player : c.aim;
    const turn = delta(c.angle, bearing(c, aim));
    const targetSpeed = clamp((d - 4.4) * 1.12, 0, (14 + wanted * 2.2) / (1 + Math.abs(turn) * 1.7));
    const old = c.velocity;
    const speed = old + clamp(targetSpeed * Tokyo.damage.power(c) - old, -dt * 10, dt * 5.4);
    let next;
    for (const nudge of [0, 0.72, -0.72]) {
      const angle = c.angle + clamp(turn + nudge, -1, 1) * dt * (0.72 + speed * 0.14);
      const p = offset(c, angle, speed * dt);
      if (!bridge.allowed(c, p, 0.9) || !freeCar(p, angle, true)) continue;
      const nose = { ...offset(p, angle, 1.48), upper: p.upper };
      if (curbside.some((o) => (o.g.visible || o === player.car) && touches(nose, o, 0.85))) continue;
      if (patrols.some((o) => o !== c && o.g.visible && touches(nose, o, 0.86))) continue;
      next = { ...p, angle };
      break;
    }
    c.velocity = next ? speed : 0;
    c.stuck = next ? 0 : c.stuck + dt;
    c.steer = clamp(turn, -0.55, 0.55);
    driving.animate(c, dt, c.velocity, (c.velocity - old) / dt, c.velocity < 0.3);
    if (next) placeCar(c, next, next.angle, true);
    // Never respawn in front of someone who already pulled clear.
    if (c.stuck > 4 && d > 12 && d <= 68) c.g.visible = false;
  }
  function beginArrest(unit) {
    const car = player.car;
    player.speed = 0;
    const officer = unit.officer;
    const seated = !officer.root.visible;
    unit.velocity = 0;
    let exit, side;
    if (car) {
      car.g.visible = true;
      car.auto = false;
      car.throttle = 0;
      // Prefer the driver's door. Leave room for the officer and check
      // the opposite side when a railing or another vehicle blocks it.
      for (const sign of [1, -1]) {
        for (const width of Tokyo.twoWheels(car) ? [1.24, 0.92] : [1.94, 1.52]) {
          const q = offset(car, car.angle, 0.1, sign * width);
          if (!canWalk(car, q)) continue;
          exit = q;
          side = sign;
          break;
        }
        if (exit) break;
      }
    }
    const target = exit || player;
    if (seated) dismount(unit, target);
    const gap = distance(officer.root.visible ? officer : unit, target);
    const out = clamp((gap - 2) / 3.4 + (seated ? 0.85 : 0.3), 0.65, 3.15);
    const axis = car && exit ? car.angle + side * PI / 2 : bearing(player, officer.root.visible ? officer : unit) + PI / 2;
    arrest = { unit, car, exit, side, axis, seated, out, age: 0, duration: out + 3.15 };
    officer.path = [];
    officer.replan = 0;
  }
  function scene(dt, t) {
    const a = arrest;
    const { unit, car, exit, side, out } = a;
    const o = unit.officer;
    const age = (a.age += dt);
    const since = age - out;
    for (const c of patrols) if (c.g.visible) flash(c, t);
    if (o.root.visible) {
      if (a.seated && age < 0.48) {
        const u = smoothstep(age, 0, 0.48);
        o.root.position.set(lerp(unit.x, o.x, 0.55 + u * 0.45), ground(o) + 0.01, lerp(unit.z, o.z, 0.55 + u * 0.45));
        o.animate(t, 2, u, true);
        o.torso.rotation.z = -0.4 * (1 - u);
      } else onFoot(unit, dt, t);
      // Hold the approach pose, then lower the arms to escort the player.
      const raise = smoothstep(age, 0.3, 0.67) * (1 - smoothstep(since, 0.4, 1.05));
      const reach = smoothstep(since, 1, 1.75);
      o.prop.visible = raise > 0.45;
      for (const { shoulder, elbow, s } of o.limbs) {
        shoulder.rotation.y = s * (0.31 * raise + 0.14 * reach);
        shoulder.rotation.z = lerp(lerp(shoulder.rotation.z, 1.36, raise), 0.82, reach);
        elbow.rotation.z = lerp(elbow.rotation.z, 0.23, raise + reach);
      }
    }
    if (since >= 0 && (!car || exit)) {
      if (player.car) {
        occupants.leave();
        driving.animate(car);
        Object.assign(player, exit, { car: null, speed: 0 });
      }
      const u = car ? smoothstep(since, 0, 0.68) : 1;
      const start = car ? offset(car, car.angle, 0.1, side * (Tokyo.twoWheels(car) ? 0.35 : 0.96)) : player;
      const x = lerp(start.x, player.x, u), z = lerp(start.z, player.z, u);
      const face = o.root.visible ? bearing(player, o) : a.axis;
      const turn = smoothstep(since, 0.7, 1.48);
      hero.root.visible = true;
      hero.root.position.set(x, ground(player) + 0.01, z);
      hero.root.rotation.y = PI / 2 - face - PI * turn;
      hero.animate(t, 2, u + turn, u < 1 || (turn > 0 && turn < 1));
      hero.torso.rotation.z -= 0.42 * (1 - u) + 0.18 * turn;
      hero.face.rotation.z -= 0.25 * turn;
      if (since > 1.64) showCuffs();
      const hands = smoothstep(since, 0, 0.45);
      for (const { shoulder, elbow, s } of hero.limbs) {
        shoulder.rotation.x = s * lerp(-0.38, 0.3, turn);
        shoulder.rotation.z = lerp(1.76 * hands, -0.83, turn);
        elbow.rotation.z = lerp(1.13, 0.72, turn);
      }
    }
    if (age >= a.duration) {
      clear();
      return true;
    }
  }
  function follow(camera) {
    const { unit, exit, axis, age, out } = arrest;
    const o = unit.officer.root.visible ? unit.officer.root.position : unit;
    const target = exit || player;
    const zoom = smoothstep(age, 0.2, out + 1.55);
    const focus = { x: lerp(target.x, o.x, 0.42), z: lerp(target.z, o.z, 0.42) };
    const distanceToScene = Math.max(lerp(5.35, 3.12, zoom), distance(o, target) * (camera.aspect < 1 ? 1.14 : 0.73));
    const height = ground(player);
    // Keep a consistent screen direction and shorten the boom near walls.
    const angle = axis + (Math.sin(bearing(target, unit) - axis) > 0 ? -0.64 : 0.64);
    let reach = distanceToScene;
    for (let d = 1; d < reach; d += 0.3) {
      if (Tokyo.blocked(offset(focus, angle, d), 0.55)) {
        reach = d - 0.25;
        break;
      }
    }
    const eye = offset(focus, angle, reach);
    camera.position.set(eye.x, bridge.ceiling(player, eye, height + lerp(2.83, 1.78, zoom)), eye.z);
    camera.lookAt(focus.x, height + 0.94, focus.z);
  }
  function flash(c, t) {
    c.beacons.forEach((m, i) => m.material.color.setRGB(Math.floor(t * 7) % 2 === i ? 7 : 0.29, 0.015, 0.01));
  }
  function step(dt, t) {
    if (!wanted) return;
    if (arrest) return scene(dt, t);
    const route = t >= nextRoute;
    if (route) {
      nav.target(player);
      nextRoute = t + 0.68;
    }
    let nearest,
      nearestDistance = arrestRadius,
      clearOfPolice = true;
    for (let i = 0; i < wanted; i++) {
      const c = patrols[i];
      if (!c.g.visible && route) spawn(c);
      if (!c.g.visible) continue;
      flash(c, t);
      const officer = c.officer;
      if (
        !player.car &&
        !officer.root.visible &&
        sameLevel(c, player) &&
        distance(c, player) < (c.stuck > 1 ? 44 : 12)
      )
        dismount(c);
      if (officer.root.visible) onFoot(c, dt, t);
      else advance(c, dt, route);
      const walking = officer.root.visible;
      const unit = walking ? officer : c;
      if (!sameLevel(unit, player)) continue;
      const d = distance(unit, player);
      if (d <= (walking && !player.car ? officer.range : 68)) clearOfPolice = false;
      if (d < nearestDistance) {
        nearestDistance = d;
        nearest = c;
      }
    }
    // One shared timer, even when several units are in range.
    captured = nearest ? captured + dt : 0;
    away = clearOfPolice ? away + dt : 0;
    if (captured >= arrestTime - 1e-8) {
      beginArrest(nearest);
      return;
    }
    if (away > 8) {
      clear();
      UI.toast('escaped');
    }
  }
  function resume(level) {
    clear();
    if (Number.isInteger(level) && level > 0 && level <= 3) setLevel(level);
  }
  return {
    patrols,
    get units() {
      return patrols.filter((c) => c.g.visible).map((c) => (c.officer.root.visible ? c.officer : c));
    },
    report,
    resume,
    step,
    follow,
    get arrest() {
      return arrest;
    },
    get wanted() {
      return wanted;
    },
    get hint() {
      if (arrest) return UI.t('detained');
      if (captured) return UI.t('arrest') + ' ' + Math.ceil(arrestTime - captured) + ' s';
      if (away) return UI.t('escape') + ' ' + Math.ceil(8 - away) + ' s';
      if (!player.car) return UI.t('runAway');
      return UI.t(wanted ? 'chased' : 'watch');
    },
  };
};
