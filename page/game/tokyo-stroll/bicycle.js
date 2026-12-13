// A step-through city bicycle. +X is forward, the front fork turns about
// the headset, and both wheels spin independently of the freewheel.
Tokyo.bicycles = (makePerson) => {
  const { T, Batch, vec, PI, sin, cos, clamp } = Tokyo;
  const tyre = 0x202329, chrome = 0xc4cbd0, steel = 0x626f79, leather = 0x532e21;
  const radius = 0.335, axle = 0.545, crank = 0.166;
  const rod = (b, a, end, r, c) => b.rod(vec(...a), vec(...end), r, c, 8);
  const mesh = (b) => {
    const m = b.mesh();
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  const rim = new Batch();
  for (const [r, width, color] of [[0.309, 0.026, tyre], [0.286, 0.012, chrome]]) {
    rim.add(new T.TorusGeometry(r, width, 8, 40), vec(0, 0, 0), vec(1, 1, 1), new T.Quaternion(), color);
  }
  rod(rim, [0, 0, -0.06], [0, 0, 0.06], 0.031, steel);
  for (let i = 0; i < 24; i++) {
    const a = i * PI / 12;
    rod(rim, [0, 0, i % 2 ? 0.035 : -0.035], [0.28 * cos(a), 0.28 * sin(a), 0], 0.0036, chrome);
  }
  rim.box(0.21, 0, 0, 0.036, 0.075, 0.014, 0xffab26);
  const wheel = mesh(rim);
  const bars = new Batch(), frame = new Batch(), chain = new Batch(), stand = new Batch();
  const tubes = (b, points, width, color) => {
    for (let i = 1; i < points.length; i++) rod(b, points[i - 1], points[i], width, color);
  };
  // Swept bars, bell and wire shopping basket.
  rod(bars, [0, 0.73, 0], [0, 1.115, 0], 0.019, chrome);
  for (const s of [-1, 1]) {
    rod(bars, [0, 0.73, s * 0.047], [0.135, radius, s * 0.047], 0.019, steel);
    tubes(bars, [[0, 1.115, 0], [0, 1.115, s * 0.16], [-0.075, 1.12, s * 0.235]], 0.014, chrome);
    rod(bars, [-0.045, 1.12, s * 0.21], [-0.14, 1.12, s * 0.29], 0.022, leather);
    rod(bars, [0.14, radius, s * 0.056], [0.22, 0.74, s * 0.125], 0.007, steel);
    rod(frame, [-axle, radius, s * 0.052], [-0.164, 0.793, s * 0.033], 0.013, steel);
    rod(frame, [-axle, radius, s * 0.052], [-0.04, 0.31, s * 0.034], 0.016, steel);
    rod(frame, [-axle, radius, s * 0.057], [-0.68, 0.726, s * 0.074], 0.009, steel);
    rod(frame, [-0.74, 0.73, s * 0.073], [-0.2, 0.73, s * 0.073], 0.011, chrome);
    rod(chain, [0, 0, s * 0.067], [s * crank, 0, s * 0.093], 0.012, chrome);
  }
  for (let i = 0; i <= 8; i++) {
    const k = i / 8;
    for (const s of [-1, 1]) {
      const x = 0.07 + k * 0.27;
      rod(bars, [x, 0.74, s * 0.15], [x, 0.977, s * 0.175], 0.0045, steel);
      rod(bars, [0.205 + s * 0.135, 0.74, 0.3 * k - 0.15],
        [0.205 + s * 0.135, 0.977, 0.35 * k - 0.175], 0.0045, steel);
    }
  }
  for (const y of [0.74, 0.865, 0.977]) {
    const z = 0.15 + (y - 0.74) * 0.105;
    tubes(bars, [[0.07,y,z],[0.34,y,z],[0.34,y,-z],[0.07,y,-z],[0.07,y,z]], 0.008, tyre);
  }
  rod(bars, [-0.02, 1.126, 0.18], [-0.02, 1.168, 0.18], 0.032, chrome);
  bars.box(0.34, 0.75, 0, 0.045, 0.065, 0.09, 0xfff0af);
  for (let i = 0; i < 5; i++) frame.box(-0.725 + i * 0.105, 0.73, 0, 0.015, 0.015, 0.15, chrome);
  frame.box(-0.742, 0.695, 0, 0.027, 0.056, 0.116, 0xfa2824);
  rod(frame, [-0.04, 0.31, 0], [-0.2, 0.94, 0], 0.019, chrome);
  frame.add(new T.SphereGeometry(1, 16, 8), vec(-0.19, 0.93, 0), vec(0.143, 0.048, 0.104), new T.Quaternion(), leather);
  rod(frame, [-0.04, 0.31, -0.079], [-0.04, 0.31, 0.079], 0.065, steel);
  frame.box(-0.295, 0.34, 0.066, 0.59, 0.092, 0.028, chrome);
  rod(stand, [-0.36, 0.32, -0.03], [-0.45, 0.018, -0.19], 0.011, steel);
  const models = new Map();
  function model(paint) {
    const g = new T.Group(), body = new T.Group(), fork = new T.Group();
    g.add(body);
    fork.name = 'fork';
    fork.position.x = 0.41;
    const enamel = new Batch();
    rod(enamel, [-0.04, 0.31, 0], [-0.176, 0.838, 0], 0.027, paint);
    tubes(enamel, [[-0.04, 0.31, 0], [0.2, 0.43, 0], [0.41, 0.82, 0]], 0.034, paint);
    rod(enamel, [-0.11, 0.57, 0], [0.41, 0.842, 0], 0.016, paint);
    rod(enamel, [0.41, 0.718, 0], [0.41, 0.914, 0], 0.034, paint);
    body.add(mesh(frame), mesh(enamel), fork);
    const feet = mesh(stand), spindle = mesh(chain);
    feet.name = 'stand';
    spindle.name = 'crank';
    spindle.position.set(-0.04, 0.31, 0);
    body.add(feet, spindle);
    for (const s of [-1, 1]) {
      const b = new Batch();
      b.box(0, 0, 0, 0.107, 0.02, 0.09, tyre);
      b.box(-0.054, 0, 0, 0.004, 0.012, 0.066, 0xffa22b);
      const pedal = mesh(b);
      pedal.name = 'pedal' + s;
      body.add(pedal);
    }
    const front = wheel.clone(), rear = wheel.clone();
    front.name = 'front';
    rear.name = 'rear';
    front.position.set(axle - fork.position.x, radius, 0);
    rear.position.set(-axle, radius, 0);
    fork.add(mesh(bars), front);
    body.add(rear);
    const shade = new T.Mesh(new T.PlaneGeometry(2.35, 0.87),
      new T.MeshBasicMaterial({ map: Mercer.maps.shade.color, transparent: true, depthWrite: false }));
    shade.rotation.x = -PI / 2;
    shade.position.y = 0.01;
    g.add(shade);
    return g;
  }

  // Share a single articulated copy of the player across all the stands.
  const { root, torso, face, limbs } = makePerson(13);
  root.removeFromParent();
  root.visible = false;
  root.scale.setScalar(1);
  root.position.set(-0.194, 0.995, 0);
  torso.position.y = 0;
  torso.rotation.z = -0.33;
  face.rotation.z = 0.29;
  for (const part of root.children) if (part !== torso && !limbs.some((l) => l.hip === part)) part.visible = false;
  const hand = vec(), down = vec(0, -1, 0), axis = vec(0, 0, 1);
  function pose(c, mounted) {
    c.stand.visible = !mounted;
    if (!mounted && root.parent === c.body) {
      root.removeFromParent();
      root.visible = false;
    }
    if (mounted && root.parent !== c.body) {
      c.body.add(root);
      root.visible = true;
    }
    c.fork.rotation.y = -c.steer;
    c.spindle.rotation.z = -c.phase;
    for (const { s, hip, knee, ankle, shoulder, elbow } of limbs) {
      const pedal = c.pedals[s];
      pedal.position.set(-0.04 + s * crank * cos(c.phase), 0.31 - s * crank * sin(c.phase), s * 0.129);
      if (!mounted) continue;
      // Solve the two 43 cm leg segments, keeping each sole flat on its pedal.
      hip.position.set(0, 0, pedal.position.z);
      const dx = pedal.position.x - 0.066 - root.position.x;
      const dy = root.position.y - pedal.position.y - 0.104;
      const bend = Math.acos(clamp(Math.hypot(dx, dy) / 0.86, 0, 1));
      hip.rotation.z = Math.atan2(dx, dy) + bend;
      knee.rotation.z = -2 * bend;
      ankle.rotation.z = -hip.rotation.z - knee.rotation.z;
      // Follow the grips even when steering at walking speed.
      shoulder.rotation.z = 0.95;
      hand.set(-0.09, 1.12, s * 0.245).applyQuaternion(c.fork.quaternion).add(c.fork.position)
        .sub(root.position).applyAxisAngle(axis, -torso.rotation.z)
        .sub(shoulder.position).applyAxisAngle(axis, -shoulder.rotation.z).sub(elbow.position);
      elbow.scale.y = hand.length() / 0.304;
      elbow.quaternion.setFromUnitVectors(down, hand.normalize());
    }
  }
  return [...Tokyo.bicycleStands, ...Tokyo.stationStreet.racks].map((home) => {
    const paint = home.kind === 'bicycle_rental' ? 0xd74135 : 0x118c88;
    if (!models.has(paint)) models.set(paint, model(paint));
    const g = models.get(paint).clone();
    const find = (name) => g.getObjectByName(name);
    Mercer.street.add(g);
    return {
      g, home, pose, type: 'bicycle', parked: true, hasDriver: false, rider: root,
      body: g.children[0], fork: find('fork'), wheels: [find('rear'), find('front')],
      spindle: find('crank'), pedals: { '-1': find('pedal-1'), 1: find('pedal1') }, stand: find('stand'),
      radius, wheelbase: 2 * axle, nose: axle + radius, steer: 0, phase: 0, damage: 0,
    };
  });
};

Tokyo.pedal = (p, dt, input, clear, grip) => {
  const { clamp, offset } = Tokyo;
  const c = p.car, old = p.speed;
  const braking = input.brake || input.drive < 0;
  const limit = input.run ? 10.5 : 6.4;
  const pedalling = !braking && input.drive > 0 && old <= limit;
  const slope = old > 0.1 && !c.pavement ? 9.81 * Math.sin(c.g.rotation.z) : 0;
  const drag = 0.27 + old * old * 0.012 + (c.pavement ? 0.1 : 0);
  const power = pedalling ? (input.run ? 3.6 : 2.65) * (1 - 0.42 * old / limit) : 0;
  p.speed = clamp(old + dt * (braking ? -6.7 * grip : power * grip - drag - slope), 0, 13);
  if (pedalling) p.speed = Math.min(p.speed, limit);
  const max = Math.min(0.6, Math.atan2(6.2 * grip * c.wheelbase, old * old));
  c.steer += (input.turn * max - c.steer) * (1 - Math.exp(-dt * 11));
  // At a standstill the rider can put a foot down and turn the bike.
  const turn = p.speed > 0 ? p.speed * dt * Math.tan(c.steer) / c.wheelbase : input.turn * dt * 1.65;
  const q = offset(p, p.angle + turn / 2, p.speed * dt);
  if ((p.speed || turn) && clear(q, p.angle + turn)) {
    Object.assign(p, q);
    p.angle += turn;
    if (!input.looking && !input.look) {
      p.view += turn;
      if (p.speed) p.view += Tokyo.delta(p.view, p.angle) * (1 - Math.exp(-dt * 5));
    }
  } else p.speed = 0;
  const travel = p.speed * dt;
  if (pedalling) c.phase = (c.phase + travel / 0.95) % (2 * Math.PI);
  for (const w of c.wheels) w.rotation.z -= travel / c.radius;
  const lean = Math.atan2(p.speed * p.speed * Math.tan(c.steer), 9.81 * c.wheelbase);
  c.body.rotation.x += (lean - c.body.rotation.x) * (1 - Math.exp(-dt * 6));
  c.pose(c, true);
};
