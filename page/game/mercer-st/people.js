// Local +X is forward. The pivot for each limb is the joint, in metres.
Mercer.pedestrians = function (seats, independent = false) {
  const { T, Batch, street, subway, chrome, glow, PI, tokyo } = Mercer;
  const tau = 2 * PI,
    ink = 0x211e23,
    brass = 0xdeab56,
    cream = 0xffe3b9;
  const people = [];
  const faces = [0xf1bc92, 0xa36443, 0xce875b, 0x8b513a, 0xe2a47d, 0xc88966, 0xeda87f];
  const hairColors = [0x302329, 0x221a1b, 0x553129, 0x211c21, 0xc08a56, 0x554036, 0x928582];
  const outfits = [
    [0x963b31, 0x262335, 0xeab675],
    [0x34445e, 0x373141, 0xee9053],
    [0x314b41, 0x3a4057, 0xab4534],
    [0xab7654, 0x443139, 0xf1d4a1],
    [0x4c4160, 0x282936, 0xc29871],
    [0xd69736, 0x283147, 0x81403b],
    [0x343443, 0x2b3140, 0xaf9381],
    [0xc3ab8e, 0x2e3f54, 0x974232],
    [0x4f6175, 0x363141, 0xbacacd],
    [0x822e32, 0x3b3548, 0xedad63],
    [0x294755, 0x6c5344, 0xb08a57],
    [0x3b3b49, 0x2c2a32, 0x697882],
  ];
  // Closed rings give the clothes and hair continuous shoulders, hems and folds.
  function form(b, profile, color, n = 14) {
    b.surface(
      n,
      profile.length - 1,
      (u, v, i, j) => {
        const [y, rx, rz, x = 0, z = 0] = profile[j],
          a = tau * u;
        return [x + rx * Math.sin(a), y, z + rz * Math.cos(a)];
      },
      color,
    );
    for (const j of [0, profile.length - 1]) {
      const [y, rx, rz, x = 0, z = 0] = profile[j];
      b.surface(n, 1, (u, v) => [x + rx * Math.sin(tau * u) * v, y, z + rz * Math.cos(tau * u) * v], color, 0, '', j !== 0);
    }
  }
  function head(parent, id, skin, hair, hatColor) {
    const b = new Batch(),
      cut = id % 7;
    form(
      b,
      [
        [-0.126, 0.039, 0.048, 0.046],
        [-0.104, 0.075, 0.077, 0.021],
        [-0.055, 0.099, 0.098, 0.016],
        [0.008, 0.108, 0.105, 0.011],
        [0.063, 0.104, 0.101, 0.006],
        [0.105, 0.081, 0.08],
        [0.126, 0.028, 0.052],
      ],
      skin,
      18,
    );
    const eyes = 0x211d25;
    for (const s of [-1, 1]) {
      b.ball(-0.004, -0.014, 0.105 * s, 0.024, 0.036, 0.018, skin);
      b.ball(0.108, 0.005, 0.045 * s, 0.009, 0.011, 0.007, eyes);
      b.ball(0.115, 0.008, 0.046 * s, 0.002, 0.002, 0.002, cream, glow);
      b.bar([0.113, 0.031, 0.023 * s], [0.098, 0.033, 0.068 * s], 0.0045, hair);
      if (cut === 3 || id % 8 === 1) {
        b.ball(0.114, 0.007, s * 0.05, 0.009, 0.032, 0.04, 0x27252a, chrome);
        b.bar([0.119, 0.009, 0], [0.119, 0.009, s * 0.03], 0.004, brass, chrome);
        b.bar([0.113, 0.016, s * 0.08], [0.005, 0.016, s * 0.115], 0.004, ink);
      }
    }
    b.ball(0.119, -0.019, 0, 0.019, 0.027, 0.016, skin);
    b.tube(
      [
        [0.109, -0.058, -0.024],
        [0.115, -0.061, 0],
        [0.109, -0.058, 0.024],
      ],
      0.0035,
      0x854839,
    );
    // Cap the scalp with a shaped hairline. Bangs, ears and nape stay distinct.
    b.surface(
      22,
      8,
      (u, v) => {
        const a = u * tau,
          fringe = 0.041 * Math.sin(3 * a + cut);
        const limit = 0.98 + 1.49 * (1 - Math.pow((1 + Math.sin(a)) * 0.5, 2)) + fringe;
        const t = (0.001 + 0.999 * v) * limit;
        return [-0.009 + 0.128 * Math.sin(t) * Math.sin(a), 0.014 + 0.156 * Math.cos(t), 0.12 * Math.sin(t) * Math.cos(a)];
      },
      hair,
      0,
      '',
      true,
    );
    if (cut === 0 || cut === 5) {
      b.ball(-0.089, -0.067, 0, 0.073, 0.182, 0.122, hair, 0, -0.08);
      for (const s of [-1, 1]) b.ball(-0.04, -0.034, s * 0.092, 0.063, 0.146, 0.035, hair, 0, -0.13);
    } else if (cut === 2) {
      b.ball(-0.118, 0.067, 0, 0.067, 0.057, 0.058, hair);
      b.ball(-0.16, -0.037, 0, 0.052, 0.137, 0.054, hair, 0, -0.24);
    } else if (cut === 1 || cut === 6) {
      const hat = hatColor ?? (cut === 1 ? 0x773735 : 0x243853);
      b.ball(-0.007, 0.094, 0, 0.128, 0.105, 0.127, hat);
      b.cylinder(-0.007, 0.066, 0, 0.134, 0.045, hat, 0, 0.966, 20);
      if (cut === 6) b.ball(0.105, 0.056, 0, 0.114, 0.017, 0.108, hat);
    } else {
      b.ball(0.043, 0.102, 0, 0.092, 0.068, 0.108, hair, 0, 0.23);
      b.ball(0.082, 0.081, -0.046, 0.053, 0.053, 0.045, hair);
    }
    if (cut === 4) {
      b.ball(0.042, -0.104, 0, 0.073, 0.04, 0.079, hair);
      for (const s of [-1, 1]) b.bar([0.017, -0.022, s * 0.093], [0.055, -0.102, s * 0.056], 0.017, hair);
    }
    return b.build(parent, 0.024, 0.71, 0);
  }
  function umbrella(parent, shade) {
    const b = new Batch();
    b.cylinder(0.203, 0.593, 0.226, 0.009, 0.975, ink);
    b.tube(
      [
        [0.203, 0.119, 0.226],
        [0.203, 0.066, 0.226],
        [0.183, 0.047, 0.226],
        [0.148, 0.053, 0.226],
        [0.144, 0.089, 0.226],
      ],
      0.011,
      0x6b442a,
    );
    // Radial seam and scalloped edge on each gores' fabric.
    for (let j = 0; j < 10; j++) {
      const at = (u, v) => {
        const a = (tau * (j + u)) / 10,
          r = 0.665 * v;
        return [0.203 + Math.cos(a) * r, 1.18 - 0.227 * v * v + 0.035 * Math.sin(u * PI) * v, 0.226 + r * Math.sin(a)];
      };
      b.surface(6, 6, at, shade);
      b.surface(6, 6, at, shade, 0, '', true);
      b.tube(
        [0, 0.25, 0.5, 0.75, 1].map((t) => at(0, t)),
        0.006,
        ink,
      );
      b.bar([0.203, 0.979, 0.226], at(0, 0.63), 0.006, 0x67524d);
      b.ball(...at(0, 1), 0.013, 0.013, 0.013, brass);
    }
    b.cylinder(0.203, 1.153, 0.226, 0.014, 0.14, ink);
    return b.build(parent);
  }
  function person(parent, x, y, z, speed, angle, id, seated = false, outfit) {
    const root = new T.Group();
    root.name = seated ? 'passenger' : 'pedestrian';
    parent.add(root);
    const scale = [0.956, 1.047, 0.972, 1.021, 0.91, 1.009, 0.977][id % 7];
    root.scale.setScalar(scale);
    root.position.set(x, y, z);
    root.rotation.y = angle;
    const [coat, pants, accent, shoes = ink] = outfit ?? outfits[id % outfits.length],
      skin = faces[(id * 3) % 7],
      hair = hairColors[(id * 5) % 7];
    const hasUmbrella = parent === street && id % 4 === 0,
      hasBag = id % 4 === 2;
    const long = !seated && id % 3 === 0,
      scarf = id % 3 === 1,
      pack = !seated && id % 5 === 3;
    const b = new Batch();
    const hem = long ? -0.128 : -0.051;
    const flare = long ? 0.18 : 0.145;

    form(
      b,
      [
        [hem, flare, 0.208],
        [hem + 0.024, flare + 0.002, 0.204],
        [0.037, 0.133, 0.193],
        [0.117, 0.112, 0.159],
        [0.191, 0.113, 0.167],
        [0.325, 0.138, 0.195],
        [0.444, 0.142, 0.211],
        [0.507, 0.123, 0.191],
        [0.552, 0.086, 0.117, 0.016],
      ],
      coat,
      20,
    );
    b.cylinder(0.02, 0.574, 0, 0.062, 0.184, skin);
    b.cylinder(0.019, 0.561, 0, 0.103, 0.064, coat, 0, 1.04, 15);
    b.tube(
      [
        [flare + 0.005, hem + 0.015, 0],
        [0.137, 0.037, 0],
        [0.115, 0.127, 0],
        [0.143, 0.327, 0],
        [0.145, 0.453, 0],
      ],
      0.006,
      ink,
    );
    for (let j = 0; j < 4; j++)
      b.ball(0.13 + 0.018 * Math.cos(j * 1.7), 0.388 - j * 0.094, 0.021, 0.008, 0.011, 0.011, brass, chrome);
    for (const s of [-1, 1]) {
      b.tube(
        [
          [0.131, 0.507, 0.078 * s],
          [0.15, 0.439, 0.05 * s],
          [0.141, 0.356, 0],
        ],
        0.022,
        coat,
      );
      b.bar([0.104, 0.162, 0.105 * s], [0.12, 0.085, 0.074 * s], 0.008, ink);
    }
    if (pack) {
      for (const s of [-1, 1]) {
        b.tube(
          [
            [-0.169, 0.312, 0.152 * s],
            [-0.077, 0.529, 0.137 * s],
            [0.043, 0.522, 0.14 * s],
            [0.108, 0.401, 0.148 * s],
            [0.078, 0.24, 0.152 * s],
            [-0.18, 0.147, 0.136 * s],
          ],
          0.021,
          ink,
        );
      }
      b.ball(-0.154, 0.283, 0, 0.113, 0.225, 0.18, 0x392d2a);
      b.box(-0.23, 0.218, 0, 0.093, 0.168, 0.263, outfit ? accent : 0x86513c);
      b.box(-0.277, 0.275, 0, 0.012, 0.014, 0.253, brass);
    }
    if (scarf) {
      b.cylinder(0.014, 0.547, 0, 0.132, 0.081, accent, 0, 0.87, 17);
      b.box(0.147, 0.406, 0.041, 0.028, 0.225, 0.073, accent);
    }
    if (seated) {
      // Build the resting limbs into the coat mesh for passengers with a fixed pose.
      for (const side of [-1, 1]) {
        const k = side * 0.104,
          knee = [0.419, -0.016, k],
          elbow = [0.058, 0.168, side * 0.216];
        b.bar([0, 0, k], knee, 0.091, pants, 12);
        b.ball(...knee, 0.086, 0.084, 0.085, pants);
        b.bar(knee, [0.426, -0.535, k], 0.072, pants, 12);
        b.ball(0.485, -0.533, k, 0.139, 0.067, 0.074, independent ? shoes : ink);
        b.ball(0, 0.414, side * 0.202, 0.079, 0.089, 0.079, coat);
        b.bar([0, 0.424, side * 0.202], elbow, 0.075, coat, 12);
        b.ball(...elbow, 0.074, 0.069, 0.072, coat);
        b.bar(elbow, [0.286, 0.115, side * 0.128], 0.061, coat, 12);
        b.ball(0.329, 0.113, k, 0.073, 0.044, 0.046, skin);
      }
      const torso = b.build(root, 0, 0.093, 0);
      const face = head(torso, id, skin, hair, independent && outfit ? accent : undefined);
      face.rotation.y = 0.38 * Math.sin(id * 5.7);
      face.rotation.z = -0.06 - 0.19 * (id % 3);
      return { root };
    }
    const torso = b.build(root, 0, 0.91, 0);
    const face = head(torso, id, skin, hair, outfit ? accent : undefined);
    const parasol = hasUmbrella ? umbrella(torso, outfit ? accent : [0xa22825, 0x263356, 0xcd924c][(id / 4) % 3]) : null;
    const shadow = new Batch();
    shadow.shade(0, 0, 0, 1.1, 0.61, 0.83);
    if (parent === street) shadow.shade(0, 0.002, 0.43 * Math.cos(angle), 0.6, 1.89, 0.38);
    shadow.build(root);
    const limbs = [];
    for (const s of [-1, 1]) {
      const thigh = new Batch(),
        calf = new Batch(),
        foot = new Batch();
      form(
        thigh,
        [
          [-0.45, 0.067, 0.063],
          [-0.397, 0.075, 0.069],
          [-0.25, 0.091, 0.079],
          [-0.104, 0.088, 0.077],
          [-0.044, 0.077, 0.068],
          [0.011, 0.059, 0.052],
        ],
        pants,
        10,
      );
      thigh.ball(0, -0.431, 0, 0.069, 0.069, 0.066, pants);
      form(
        calf,
        [
          [-0.414, 0.066, 0.057],
          [-0.381, 0.061, 0.056],
          [-0.182, 0.077, 0.064, -0.012],
          [-0.099, 0.076, 0.067, -0.011],
          [0, 0.069, 0.063],
        ],
        pants,
        10,
      );
      form(
        foot,
        [
          [-0.083, 0.135, 0.061, 0.056],
          [-0.066, 0.144, 0.066, 0.057],
          [-0.039, 0.136, 0.067, 0.052],
          [0.007, 0.082, 0.062],
          [0.039, 0.064, 0.053],
        ],
        shoes,
      );
      foot.box(0.049, -0.082, 0, 0.225, 0.024, 0.108, id % 3 === 1 ? 0xb59d85 : 0x19151b);
      foot.bar([0.064, 0.007, -0.041], [0.064, 0.007, 0.041], 0.007, 0x897363);
      const hip = thigh.build(root, 0, 0.9, 0.084 * s),
        knee = calf.build(hip, 0, -0.43, 0),
        ankle = foot.build(knee, 0, -0.43, 0);
      const upper = new Batch(),
        lower = new Batch();
      form(
        upper,
        [
          [-0.35, 0.018, 0.019],
          [-0.337, 0.043, 0.044],
          [-0.313, 0.056, 0.059],
          [-0.291, 0.062, 0.064],
          [-0.236, 0.065, 0.067],
          [-0.091, 0.071, 0.074],
          [-0.015, 0.076, 0.072],
          [0.017, 0.072, 0.067],
          [0.047, 0.051, 0.05],
          [0.064, 0.019, 0.018],
        ],
        coat,
        10,
      );
      form(
        lower,
        [
          [-0.263, 0.043, 0.048],
          [-0.232, 0.054, 0.055],
          [-0.079, 0.064, 0.061],
          [-0.021, 0.059, 0.058],
          [0.011, 0.051, 0.052],
        ],
        coat,
        10,
      );
      lower.cylinder(0, -0.247, 0, 0.055, 0.047, coat, 0, 1.04);
      lower.ball(0.005, -0.304, 0, 0.043, 0.075, 0.037, skin);
      lower.ball(0.037, -0.288, -0.018 * s, 0.021, 0.037, 0.019, skin);
      const shoulder = upper.build(torso, 0, 0.441, 0.21 * s),
        elbow = lower.build(shoulder, 0, -0.291, 0);
      let bag;
      if (hasBag && s === 1) {
        const tote = new Batch();
        for (const side of [-1, 1])
          tote.tube(
            [
              [-0.083, -0.124, 0.062 * side],
              [0, 0.002, 0],
              [0.083, -0.124, 0.062 * side],
            ],
            0.009,
            ink,
          );
        tote.box(0, -0.267, 0, 0.313, 0.31, 0.145, accent);
        tote.box(0, -0.127, 0, 0.316, 0.022, 0.152, 0x745038);
        bag = tote.build(elbow, 0, -0.314, 0.043);
      }
      limbs.push({ s, hip, knee, ankle, shoulder, elbow, bag });
    }
    const stride = 1.24 * scale;
    function animate(t, weather, travel = t * Math.abs(speed), walking = !!speed) {
      const time = t * 0.91 + id * 2.2;
      const phase = travel / stride + id * 0.149;
      const sway = Math.sin(phase * tau);
      const hipHeight = walking ? 0.911 - 0.032 * Math.cos((phase - 0.023) * tau * 2) : 0.947;
      if (walking && !independent) {
        if (parent === street) walkBlock(root, x, speed * t, z, speed > 0);
        else root.position.x = T.MathUtils.euclideanModulo(x + speed * t + 23.45, 46.9) - 23.45;
      }
      torso.position.y = hipHeight + 0.006 * Math.sin(time * 2);
      torso.rotation.z = walking ? -0.065 : -0.009 + 0.012 * Math.cos(time);
      torso.rotation.y = walking ? 0.089 * sway : 0.04 * Math.sin(time);
      face.rotation.y = 0.17 * Math.sin(time * 0.71);
      face.rotation.z = 0.038 * Math.sin(time * 1.1) + 0.03;
      const open = hasUmbrella && weather !== 2;
      if (parasol) parasol.visible = open;
      for (const { s, hip, knee, ankle, shoulder, elbow, bag } of limbs) {
        // In stance the planted shoe travels backwards in local space
        // at ground speed. Solve the two links from that foot position.
        const f = (phase + (s > 0 ? 0 : 0.5)) % 1;
        const swing = Math.max(0, (f - 0.56) / 0.44);
        const dx = walking ? 1.24 * (0.28 - f + swing * swing * (3 - 2 * swing)) : s * 0.046;
        const lift = walking ? 0.09 * Math.sin(PI * swing) ** 2 : 0;
        const dy = hipHeight - 0.094 - lift;
        const half = Math.acos(Math.min(1, Math.hypot(dx, dy) / 0.86));
        hip.position.y = hipHeight;
        hip.rotation.z = Math.atan2(dx, dy) + half;
        knee.rotation.z = -2 * half;
        ankle.rotation.z = -hip.rotation.z - knee.rotation.z - 0.28 * Math.sin(2 * PI * swing);
        const arm = walking ? Math.cos(phase * tau - 0.25) * s : 0.052 * Math.cos(time);
        shoulder.rotation.z = -0.14 - arm * (bag ? 0.13 : 0.33);
        elbow.rotation.z = bag ? 0.11 : 0.25 + 0.12 * arm;
        if (bag) bag.rotation.z = -shoulder.rotation.z - elbow.rotation.z + 0.09 * arm;
        if (open && s === 1) {
          shoulder.rotation.z = -0.34;
          elbow.rotation.z = 1.86;
        }
      }
    }
    if (independent) return { root, animate, torso, face, limbs };
    people.push(animate);
  }
  function walkBlock(g, start, travel, z, east) {
    // Continue around the actual corner, along the far pavement.
    if (tokyo) {
      // Two walking lines run along the shutters and round the tiled end wall.
      const r = z + 0.52,
        length = 29.55 + (r * PI) / 2 + 16.15;
      const x = T.MathUtils.euclideanModulo(start + travel + 23.6, length) - 23.6;
      const a = T.MathUtils.clamp((x - 5.95) / r, 0, PI / 2);
      g.position.x = Math.min(5.95, x) + r * Math.sin(a);
      g.position.z = -0.52 + r * Math.cos(a) - Math.max(0, x - 5.95 - (r * PI) / 2);
      g.rotation.y = (east ? 0 : PI) + a;
      return;
    }
    const r = z + 0.19,
      end = 12.07,
      length = end + 23.77 + (r * PI) / 2 + 12.45;
    const x = T.MathUtils.euclideanModulo(start + travel + 23.77, length) - 23.77;
    const a = T.MathUtils.clamp((x - end) / r, 0, PI / 2);
    const bend = 1 - T.MathUtils.smoothstep(Math.abs(x + 11.1), 1.58, 2.41);
    g.position.x = Math.min(x, end) + r * Math.sin(a);
    g.position.z = -0.19 + r * Math.cos(a) - Math.max(x - end - (r * PI) / 2, 0) + bend * (east ? 0.478 : 0.985);
    // Let both lanes slip past the corner cat and the outer streetlamp.
    if (!east) g.position.z += 0.36 * Math.exp(-((x - 8.8) ** 2));
    if (east) g.position.x -= 0.228 * T.MathUtils.smoothstep(a, 0, PI / 2);
    const slope = Math.sign(x + 11.1) * Math.sin(PI * T.MathUtils.clamp((Math.abs(x + 11.1) - 1.58) / 0.83, 0, 1));
    g.rotation.y = (east ? 0 : PI) + a + slope * (east ? 0.46 : 0.79);
  }
  // A free-roaming scene supplies its own positions and stride distances.
  if (independent) return (id, outfit, seated = false) => person(street, 0, 0, 0, 1, 0, id, seated, outfit);
  if (tokyo) {
    for (let j = 0; j < 9; j++) person(street, -20.8 + j * 4.82, 0.153, j % 2 ? 1.62 : 0.92, j % 2 ? 1.08 : -1.17, 0, j + 1);
    return (t, weather) => people.forEach((move) => move(t, weather));
  }
  for (let j = 0; j < 12; j++) {
    const east = j % 2 === 1;
    person(street, -20.41 + j * 3.35, 0.153, east ? 1.527 : 0.59, east ? 1.17 : -1.025, 0, j);
  }
  for (const [j, x] of [-19, -14, -7.36, -1.52, 3.6, 7.47, 12.51, 18.06].entries())
    person(subway, x, -5.56, 6.97, 0, -PI * 0.5 + Math.sin(j * 3.4) * 0.46, j + 12);
  for (let j = 0; j < 6; j++)
    person(subway, j * 6.8 - 19, -5.56, j % 2 ? 4.37 : 3.53, j % 2 ? 1.13 : -0.97, j % 2 ? 0 : PI, j + 20);
  seats.forEach(([parent, x, y, z], i) => person(parent, x, y, z, 0, -PI * 0.5, i + 26, true));
  return (t, weather) => people.forEach((move) => move(t, weather));
};
