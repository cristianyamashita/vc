// Fixed stands keep shared links and saved vehicle indices stable. The first
// stand is also the map shortcut, on the south pavement by Ryogoku Station.
Tokyo.scooterStands = [
  [-814.13, 818.97, -1.489],
  [878.85, 255.06, 3.069],
  [790.29, -711.71, -1.676],
  [-384.49, 907.85, -0.071],
  [1148.7, 361.04, -0.06],
  [-671.82, 200.91, -2.673],
  [238.24, -129.99, 3.073],
].map(([x, z, angle]) => ({ x, z, angle }));

// A step-through scooter. Local +X faces forward. Keep the spinning wheels,
// fork, kickstand and helmeted rider separate from the deformable fairing.
Tokyo.scooters = () => {
  const { T, Batch, vec, PI } = Tokyo;
  const rubber = 0x14181e,
    black = 0x242932,
    chrome = 0xc2ccd1,
    steel = 0x667585,
    ivory = 0xf6f2e6,
    green = 0x16c680,
    amber = 0xff922c;
  const frame = new T.Group();
  function group(parent, name) {
    const obj = new T.Group();
    obj.name = name;
    parent.add(obj);
    return obj;
  }
  const body = group(frame, 'scooter');
  const fork = group(body, 'fork');
  fork.position.x = 0.634;
  const ball = new T.SphereGeometry(1, 16, 10);
  const identity = new T.Quaternion();
  const part = (batch, name, color, x = 0, y = 0, z = 0, scale = vec(1, 1, 1)) =>
    batch.add(Tokyo.vehiclePart(name), vec(x, y, z), scale, identity, color);
  const oval = (b, x, y, z, w, h, d, c) => b.add(ball, vec(x, y, z), vec(w, h, d), identity, c);
  const rod = (b, a, end, r, c, taper = 1) => b.rod(vec(...a), vec(...end), r, c, 12, taper);
  const paint = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 62,
    specular: 0x3a4146,
    side: T.DoubleSide,
  });
  function lamp(parent, name, x, y, z, w, h, d, color) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color }));
    m.position.set(x, y, z);
    m.name = name;
    parent.add(m);
  }
  function decal(w, h, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.textAlign = 'center';
    paint(ctx);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return new T.MeshBasicMaterial({ map, transparent: true });
  }
  function panel(parent, mat, w, h, x, y, z, yaw, pitch = 0) {
    const face = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    face.position.set(x, y, z);
    face.rotation.set(pitch, yaw, 0, 'YXZ');
    parent.add(face);
    return face;
  }
  const wheel = new Batch();
  wheel.add(new T.TorusGeometry(0.19, 0.056, 12, 32), vec(0, 0, 0), vec(1, 1, 1), identity, rubber);
  wheel.add(new T.TorusGeometry(0.147, 0.013, 8, 28), vec(0, 0, 0), vec(1, 1, 1), identity, chrome);
  rod(wheel, [0, 0, -0.055], [0, 0, 0.055], 0.051, steel);
  rod(wheel, [0, 0, -0.064], [0, 0, 0.064], 0.021, chrome);
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5;
    rod(wheel, [0, 0, 0], [0.145 * Math.sin(a), 0.145 * Math.cos(a), 0], 0.013, chrome, 0.64);
  }
  const front = wheel.mesh(paint);
  front.name = 'front tyre';
  front.position.y = 0.246;
  fork.add(front);
  const back = front.clone();
  back.position.x = -0.634;
  back.name = 'back tyre';
  body.add(back);

  const shell = new Batch(),
    handle = new Batch();
  part(shell, 'pod', ivory);
  part(shell, 'saddle', 0x332c29);
  part(shell, 'saddle', 0x6b5143, -0.004, 0.008, 0, vec(0.988, 1, 0.985));
  part(shell, 'deck', ivory, 0.139, 0.219);
  part(shell, 'deck', rubber, 0.14, 0.257, 0, vec(0.94, 0.26, 0.94));
  for (let i = -3; i <= 3; i++)
    shell.box(0.132, 0.269, i * 0.047, 0.385, 0.007, 0.009, steel);
  part(shell, 'shield', ivory);
  // Enamel horn cover, vents and matching fender stripe.
  rod(shell, [0.616, 0.584, 0], [0.648, 0.755, 0], 0.058, 0x176956, 1.2);
  for (let i = 0; i < 4; i++)
    shell.box(0.684 + i * 0.005, 0.652 + i * 0.021, 0, 0.012, 0.009, 0.077, chrome);
  rod(shell, [0.675, 0.756, 0], [0.697, 0.756, 0], 0.022, chrome);
  rod(shell, [0.695, 0.756, 0], [0.701, 0.756, 0], 0.015, green);
  for (const s of [-1, 1]) {
    // Chrome piping follows the step-through leg shield.
    const edge = [[0.307, 0.249, 0.19], [0.328, 0.549, 0.222], [0.388, 0.751, 0.213], [0.45, 0.895, 0.143]];
    for (let i = 1; i < edge.length; i++) {
      const [x, y, z] = edge[i - 1], [u, v, w] = edge[i];
      rod(shell, [x, y, s * z], [u, v, s * w], 0.009, chrome);
    }
    for (let i = 0; i < 4; i++)
      shell.box(-0.515 + 0.04 * i, 0.554, s * (0.257 - i * 0.004), 0.021, 0.071, 0.012, black, 0, -0.39);
    rod(shell, [-0.63, 0.253, s * 0.085], [-0.28, 0.411, s * 0.093], 0.044, steel);
    rod(shell, [-0.63, 0.26, s * 0.106], [-0.77, 0.595, s * 0.125], 0.022, chrome);
    rod(shell, [-0.78, 0.65, s * 0.125], [-0.68, 0.405, s * 0.109], 0.035, black);
    rod(shell, [-0.84, 0.572, s * 0.15], [-0.815, 0.852, s * 0.178], 0.015, chrome);
    rod(shell, [-0.48, 0.635, s * 0.14], [-0.54, 0.852, s * 0.178], 0.016, chrome);
    rod(handle, [0, 0.245, s * 0.077], [-0.098, 0.934, s * 0.071], 0.032, chrome);
    rod(handle, [0, 0.246, s * 0.078], [-0.036, 0.49, s * 0.077], 0.041, steel);
    rod(handle, [-0.107, 1.077, 0], [-0.245, 1.061, s * 0.337], 0.02, chrome);
    rod(handle, [-0.241, 1.061, s * 0.235], [-0.264, 1.061, s * 0.383], 0.027, rubber);
    rod(handle, [-0.184, 1.077, s * 0.224], [-0.191, 1.049, s * 0.365], 0.009, chrome);
    rod(handle, [-0.187, 1.08, s * 0.21], [-0.139, 1.318, s * 0.357], 0.011, chrome);
    oval(handle, -0.139, 1.317, s * 0.36, 0.037, 0.056, 0.093, black);
    oval(handle, -0.155, 1.318, s * 0.36, 0.026, 0.05, 0.084, 0x9cbcc8);
    oval(handle, -0.099, 0.981, s * 0.168, 0.047, 0.026, 0.041, amber);
    oval(shell, -0.884, 0.49, s * 0.14, 0.043, 0.026, 0.037, amber);
    lamp(fork, s < 0 ? 'left' : 'right', -0.053, 0.981, s * 0.168, 0.014, 0.04, 0.056, 0xffc328);
  }
  part(handle, 'fender', ivory, 0, 0.246);
  part(handle, 'fender', 0x117761, 0, 0.246, 0, vec(1.012, 1.012, 0.31));
  rod(shell, [-0.269, 0.275, 0.18], [-0.91, 0.317, 0.185], 0.071, steel);
  rod(shell, [-0.83, 0.312, 0.185], [-0.928, 0.321, 0.185], 0.06, black);
  rod(shell, [-0.922, 0.321, 0.185], [-0.95, 0.324, 0.185], 0.047, chrome);
  rod(shell, [-0.95, 0.324, 0.185], [-0.955, 0.325, 0.185], 0.035, rubber);
  for (const x of [-0.39, -0.802]) {
    const y = 0.275 - (x + 0.269) * 0.066;
    rod(shell, [x, y, 0.185], [x - 0.022, y + 0.0015, 0.185], 0.073, chrome);
  }
  shell.box(-0.905, 0.421, 0, 0.045, 0.23, 0.193, black, 0, 0.22);
  shell.box(-0.94, 0.604, 0, 0.068, 0.102, 0.26, 0x951e24);
  shell.box(-0.69, 0.857, 0, 0.628, 0.04, 0.476, steel);
  const fairing = shell.mesh(paint);
  fairing.name = 'fairing';
  body.add(fairing);
  lamp(body, 'brake', -0.98, 0.605, 0, 0.016, 0.071, 0.225, 0xff352c);
  const stand = new Batch();
  rod(stand, [0, 0.26, -0.145], [-0.16, 0.014, -0.32], 0.014, steel);
  stand.box(-0.16, 0.015, -0.32, 0.095, 0.024, 0.064, black);
  const kick = stand.mesh();
  kick.name = 'stand';
  body.add(kick);
  part(handle, 'cowl', ivory, -0.107, 1.059);
  part(handle, 'cowl', 0x176956, -0.106, 1.018, 0, vec(1.012, 0.104, 1.014));
  rod(handle, [-0.07, 1.073, 0], [0.03, 1.073, 0], 0.097, steel);
  handle.add(Tokyo.vehiclePart('projector'), vec(0.042, 1.073, 0), vec(1.42, 1.42, 1.5),
    new T.Quaternion().setFromAxisAngle(vec(0, 1, 0), PI / 2), chrome);
  rod(handle, [0.039, 1.073, 0], [0.046, 1.073, 0], 0.062, 0xfff9d9);
  const bars = handle.mesh(paint);
  bars.name = 'handlebars';
  fork.add(bars);
  const dash = decal(384, 192, (ctx) => {
    ctx.fillStyle = '#0f1921';
    ctx.fillRect(0, 0, 384, 192);
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#74ecc1';
    ctx.beginPath();
    ctx.arc(192, 180, 143, PI, 2 * PI);
    ctx.stroke();
    for (let i = 0; i <= 10; i++) {
      const a = i * 0.1 * PI;
      ctx.fillStyle = '#fcf8ee';
      ctx.fillRect(188 - 118 * Math.cos(a), 172 - 118 * Math.sin(a), 8, 12);
    }
    ctx.fillStyle = '#dcfff0';
    ctx.font = 'bold 35px sans-serif';
    ctx.fillText('km/h', 192, 140);
  });
  const dial = panel(fork, dash, 0.201, 0.1, -0.231, 1.105, 0, -PI / 2, -0.71);
  dash.transparent = false;
  const needle = group(dial, 'needle');
  needle.position.set(0, -0.042, 0.002);
  lamp(needle, 'pointer', -0.032, 0, 0, 0.066, 0.004, 0.002, 0xff7051);

  const bag = new Batch();
  part(bag, 'caseBody', 0x182428, -0.69, 1.136);
  part(bag, 'caseLid', 0x263939, -0.69, 1.413);
  part(bag, 'caseLid', green, -0.69, 1.381, 0, vec(1.003, 0.25, 1.003));
  for (const s of [-1, 1]) {
    bag.box(-0.692, 0.937, s * 0.298, 0.552, 0.021, 0.012, chrome);
    bag.box(-0.691, 1.32, s * 0.298, 0.552, 0.012, 0.012, green);
    for (const x of [-0.939, -0.439]) {
      bag.box(x, 1.134, s * 0.303, 0.033, 0.505, 0.018, 0x32383e);
      part(bag, 'clasp', steel, x, 1.321, s * 0.315);
      bag.box(x, 1.326, s * 0.326, 0.036, 0.043, 0.008, black);
      bag.box(x, 1.339, s * 0.332, 0.026, 0.009, 0.005, chrome);
    }
    bag.box(-0.972, 1.133, s * 0.265, 0.014, 0.51, 0.023, 0x42494d);
  }
  bag.box(-0.973, 0.938, 0, 0.015, 0.024, 0.493, chrome);
  bag.box(-0.973, 1.32, 0, 0.015, 0.012, 0.493, green);
  const box = group(body, 'insulated box');
  box.add(bag.mesh());
  const logo = decal(512, 384, (ctx) => {
    ctx.font = 'bold 193px Arial, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('Peko', 256, 163, 480);
    ctx.fillStyle = '#48e790';
    ctx.fillText('Eats', 256, 337, 480);
  });
  panel(box, logo, 0.428, 0.323, -0.984, 1.131, 0, -PI / 2);
  for (const s of [-1, 1]) panel(box, logo, 0.421, 0.315, -0.69, 1.129, s * 0.307, s > 0 ? 0 : PI);
  // The green strip lights up while there is an order inside.
  lamp(box, 'loaded', -0.988, 0.938, 0, 0.011, 0.027, 0.487, 0x36ff8b);
  const plate = decal(320, 160, (ctx) => {
    ctx.fillStyle = '#ffedf1';
    ctx.fillRect(0, 0, 320, 160);
    ctx.fillStyle = '#24363a';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText('墨 田 区', 160, 48);
    ctx.font = 'bold 96px sans-serif';
    ctx.fillText('17-31', 160, 139);
  });
  panel(body, plate, 0.211, 0.105, -0.955, 0.431, 0, -PI / 2, -0.22);

  const rider = group(body, 'courier');
  const suit = new Batch(),
    coat = 0x254049,
    jeans = 0x233046;
  oval(suit, -0.145, 0.892, 0, 0.156, 0.118, 0.185, jeans);
  rod(suit, [-0.152, 0.901, 0], [-0.045, 1.308, 0], 0.171, coat, 1.07);
  rod(suit, [-0.076, 1.199, 0], [-0.071, 1.22, 0], 0.187, green);
  oval(suit, -0.045, 1.303, 0, 0.17, 0.119, 0.23, coat);
  rod(suit, [-0.054, 1.363, 0], [-0.02, 1.484, 0], 0.088, black);
  // Helmet, visor, ear covers and reflective bands.
  const helmet = new Batch();
  oval(helmet, -0.005, 0, 0, 0.171, 0.182, 0.163, ivory);
  oval(helmet, 0.075, 0, 0, 0.127, 0.097, 0.158, 0x20343f);
  oval(helmet, 0.09, 0.104, 0, 0.126, 0.019, 0.151, black);
  helmet.box(-0.162, 0.003, 0, 0.027, 0.042, 0.108, green);
  for (const s of [-1, 1]) {
    oval(helmet, 0, -0.025, s * 0.157, 0.041, 0.052, 0.012, steel);
    const knee = [0.224, 0.745, 0.153 * s];
    rod(suit, [-0.145, 0.903, 0.096 * s], knee, 0.102, jeans, 0.84);
    oval(suit, ...knee, 0.086, 0.088, 0.089, jeans);
    rod(suit, knee, [0.147, 0.363, 0.147 * s], 0.084, jeans, 0.72);
    oval(suit, 0.199, 0.337, 0.153 * s, 0.132, 0.067, 0.068, rubber);
    suit.box(0.199, 0.294, 0.153 * s, 0.254, 0.019, 0.131, ivory);
    oval(suit, -0.035, 1.287, s * 0.216, 0.079, 0.085, 0.077, coat);
    rod(suit, [-0.032, 1.285, s * 0.205], [0.115, 1.069, s * 0.254], 0.076, coat, 0.86);
    rod(suit, [0.058, 1.177, s * 0.235], [0.071, 1.157, s * 0.238], 0.076, green);
    oval(suit, 0.115, 1.069, s * 0.254, 0.067, 0.069, 0.065, coat);
    const sleeve = new Batch();
    rod(sleeve, [0, 0, 0], [0, 1, 0], 0.061, coat, 0.72);
    const arm = sleeve.mesh();
    arm.name = s < 0 ? 'left sleeve' : 'right sleeve';
    arm.position.set(0.115, 1.069, s * 0.254);
    rider.add(arm);
  }
  const lid = helmet.mesh();
  lid.name = 'helmet';
  lid.position.y = 1.551;
  const playerLid = lid.material.clone();
  playerLid.color.setHex(0x4677bc);
  rider.add(suit.mesh(), lid);
  const hands = new Batch();
  for (const s of [-1, 1]) oval(hands, -0.25, 1.077, s * 0.299, 0.056, 0.045, 0.061, black);
  const gloves = hands.mesh();
  gloves.name = 'gloves';
  fork.add(gloves);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(2.72, 1.18),
    new T.MeshBasicMaterial({ map: Mercer.maps.shade.color, transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -PI / 2;
  shadow.position.y = 0.011;
  frame.add(shadow);

  // Cache only immutable parts. Each stand has its own deformable geometry.
  const models = new Map([['stock', {
    shell: fairing.geometry, handle: bars.geometry, wheel: front.geometry,
    wheelbase: 1.268, radius: 0.246,
  }]]);
  function equip(bike, spec) {
    if (bike.spec === spec) return;
    if (!models.has(spec.id)) models.set(spec.id, Tokyo.buildMotorcycle(spec, { oval, rod, decal, panel }));
    const kit = models.get(spec.id);
    const skin = bike.body.getObjectByName('fairing');
    skin.geometry.dispose();
    skin.geometry = kit.shell.clone();
    bike.fork.getObjectByName('handlebars').geometry = kit.handle;
    bike.badges?.removeFromParent();
    bike.badges = kit.badges?.clone();
    if (bike.badges) bike.body.add(bike.badges);
    bike.spec = spec;
    bike.radius = kit.radius;
    bike.wheelbase = kit.wheelbase;
    for (const [i, tyre] of bike.wheels.entries()) {
      tyre.geometry = kit.wheel;
      tyre.position.set(i ? kit.wheelbase / 2 - fork.position.x : -kit.wheelbase / 2, kit.radius, 0);
    }
    // Keep the order, lights, occupant, odometry and damage on the same vehicle.
    const lastHit = bike.lastHit;
    bike.panels = null;
    Tokyo.damage.reset(bike, bike.dents);
    bike.lastHit = lastHit;
  }
  return (parent = Mercer.street) => {
    const g = frame.clone(),
      find = (name) => g.getObjectByName(name);
    // Only this mesh is crumpled by the damage system.
    find('fairing').geometry = fairing.geometry.clone();
    parent.add(g);
    const bike = {
      type: 'scooter',
      spec: Tokyo.bikes[0],
      equip(spec) { equip(this, spec); },
      g,
      body: find('scooter'),
      wheels: [find('back tyre'), find('front tyre')],
      fork: find('fork'),
      needle: find('needle'),
      rider: find('courier'),
      helmet: find('helmet'),
      courierLid: lid.material,
      playerLid,
      stand: find('stand'),
      hands: find('gloves'),
      arms: [find('left sleeve'), find('right sleeve')],
      loaded: find('loaded'),
      stops: find('brake'),
      indicators: [find('left'), find('right')],
      wheelbase: 1.268,
      radius: 0.246,
      nose: 0.89,
      steer: 0,
      throttle: 0,
      shift: 0,
      pavement: 0,
      parked: true,
    };
    bike.loaded.visible = false;
    Tokyo.damage.reset(bike);
    return bike;
  };
};

Tokyo.rideScooter = (() => {
  const { clamp, vec } = Tokyo;
  const up = vec(0, 1, 0),
    arm = vec();
  return (bike, dt, speed, accel, brake, turn, t) => {
    const riding = !!dt || bike.hasDriver;
    bike.helmet.material = bike.hasDriver ? bike.courierLid : bike.playerLid;
    if (!dt) bike.steer = bike.throttle = bike.shift = 0;
    bike.rider.visible = bike.hands.visible = riding;
    bike.stand.visible = !riding;
    bike.stops.visible = brake;
    bike.fork.rotation.y = -bike.steer;
    bike.needle.rotation.z = -Math.min(1, Math.abs(speed) / bike.spec.speed) * Math.PI;
    for (let i = 0; i < 2; i++) {
      bike.indicators[i].visible = turn === 2 * i - 1 && t % 0.72 < 0.38;
      bike.wheels[i].rotation.z -= (speed * dt) / bike.radius;
      if (riding) {
        const sleeve = bike.arms[i];
        arm
          .set(-0.25, 1.077, (2 * i - 1) * 0.299)
          .applyQuaternion(bike.fork.quaternion)
          .add(bike.fork.position)
          .sub(sleeve.position);
        sleeve.scale.y = arm.length();
        sleeve.quaternion.setFromUnitVectors(up, arm.normalize());
      }
    }
    const lean = clamp(Math.atan((speed * speed * Math.tan(bike.steer)) / (9.81 * bike.wheelbase)), -0.48, 0.48);
    const ease = dt ? 1 - Math.exp(-dt * 7.6) : 1;
    bike.body.rotation.x += ((riding ? lean : -0.083) - bike.body.rotation.x) * ease;
    // Load transfer pivots the chassis about the tyre still touching the road.
    // Fade before stopping and as speed builds. An impact is not a brake input.
    const launch = clamp((accel - 2.7) / 5.5, 0, 1) * clamp(1 - speed / 11, 0, 1);
    const stop = brake ? clamp((-accel - 8) / 12, 0, 1) : 0;
    const lift = (launch * 0.31 - stop * 0.19) * clamp(speed / 2.6, 0, 1) * (1 - Math.abs(lean));
    const pitch = bike.body.rotation.z;
    bike.body.rotation.z += (lift - pitch) * (dt ? 1 - Math.exp(-dt * (lift ? 9 : 15)) : 1);
    const tilt = bike.body.rotation.z;
    bike.body.position.y = Math.abs(Math.sin(tilt)) * bike.wheelbase / 2 + bike.radius * (1 - Math.cos(tilt));
  };
})();
