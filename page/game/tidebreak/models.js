// Shared unit meshes. Rounded edges give plates and cuffs a narrow specular highlight.
function oceanShapes(T) {
  const plate = new T.BoxGeometry(1, 1, 1, 3, 3, 3);
  const { position, normal } = plate.attributes;
  const v = new T.Vector3(),
    n = new T.Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    n.set(
      Math.abs(v.x) > 0.4 ? Math.sign(v.x) : 0,
      Math.abs(v.y) > 0.4 ? Math.sign(v.y) : 0,
      Math.abs(v.z) > 0.4 ? Math.sign(v.z) : 0
    ).normalize();
    v.set(Math.sign(v.x) * 0.406, Math.sign(v.y) * 0.406, Math.sign(v.z) * 0.406).addScaledVector(n, 0.094);
    position.setXYZ(i, v.x, v.y, v.z);
    normal.setXYZ(i, n.x, n.y, n.z);
  }
  function revolve(profile, segments = 16) {
    return new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      segments
    );
  }
  const lock = new T.SphereGeometry(0.5, 8, 7);
  for (let i = 0; i < lock.attributes.position.count; i++) {
    v.fromBufferAttribute(lock.attributes.position, i);
    const t = 0.5 - v.y;
    lock.attributes.position.setXYZ(i, v.x * (1.2 - t), v.y, v.z * (1.35 - t) + 0.34 * t * t);
  }
  lock.computeVertexNormals();
  return {
    plate,
    lock,
    joint: new T.CylinderGeometry(0.46, 0.5, 1, 8),
    cuff: revolve(
      [
        [0, -0.5],
        [0.43, -0.5],
        [0.5, -0.39],
        [0.5, 0.34],
        [0.475, 0.42],
        [0.41, 0.5],
        [0, 0.5],
      ],
      20
    ),
    shell: revolve(
      [
        [0, -0.5],
        [0.39, -0.5],
        [0.48, -0.42],
        [0.5, -0.32],
        [0.49, -0.1],
        [0.43, 0.17],
        [0.33, 0.37],
        [0.17, 0.48],
        [0, 0.5],
      ],
      24
    ),
    taper: new T.CylinderGeometry(0.48, 0.28, 1, 10),
    arc: new T.TorusGeometry(0.5, 0.026, 6, 20, Math.PI * 0.69),
  };
}

function oceanModels(batch, fx) {
  const { rig, add } = batch;
  const pi = Math.PI;
  const ink = 0x111923,
    slate = 0x3b4d60,
    steel = 0xb0bac6,
    ivory = 0xf7f4de,
    gold = 0xffbc11,
    orange = 0xf4691c,
    cyan = 0x46faff;
  // Segments connect the moving leg joints, so the feet meet the deck at mid-stride.
  function segment(m, from, to, w, d, color, finish = 'metal', shape = 'plate') {
    const [x, y, z] = from,
      [u, v, t] = to;
    const dx = u - x,
      dy = v - y,
      dz = t - z;
    m(
      shape,
      color,
      (x + u) / 2,
      (y + v) / 2,
      (z + t) / 2,
      w,
      d,
      Math.hypot(dx, dy, dz),
      -Math.atan2(dy, Math.hypot(dx, dz)),
      Math.atan2(dx, dz),
      0,
      finish
    );
  }
  function between(a, b, t) {
    return a.map((v, i) => v + (b[i] - v) * t);
  }
  function joint(m, point, r, color) {
    m('joint', ink, ...point, r, r * 0.88, r, 0, 0, pi / 2);
    m('tube', color, ...point, r * 0.64, r * 0.95, r * 0.64, 0, 0, pi / 2, 'nickel');
    m('tube', ink, ...point, r * 0.28, r, r * 0.28, 0, 0, pi / 2);
  }

  // An articulated gauntlet with a glass instrument, a luminous dial and a gloved hand.
  function wristInset(aspect) {
    return Math.max(0, 0.83 - aspect) * 0.32;
  }
  function gauntlet(p, time, bob, aspect) {
    const energy = p.mode ? 0xea8cff : cyan;
    const pulse = Math.min(1, p.delay * 6);
    const lift = 0.007 * Math.sin(time * 2.6);
    const inset = wristInset(aspect);
    const m = rig(
      p.x - inset * Math.cos(p.angle),
      1.25 + bob + lift,
      p.z - inset * Math.sin(p.angle),
      p.angle + 0.027 * Math.sin(time * 2.3),
      1
    );
    const yaw = 0.37;
    const pitch = 0.388;
    const along = (z) => [
      0.19 + (0.92 + z) * 0.37,
      -0.289 - (0.92 + z) * 0.398 + pulse * 0.022,
      z + pulse * 0.038,
    ];
    function band(z, width, length, paint, finish = 'rubber') {
      m('cuff', paint, ...along(z), width, length, width * 0.9, pi / 2 + pitch, yaw, 0, finish);
    }
    band(-0.43, 0.323, 0.48, gold, 'cloth');
    for (const z of [-0.31, -0.355, -0.462]) band(z, 0.338, 0.025, 0xf2a317, 'cloth');
    band(-0.52, 0.339, 0.088, ink);
    band(-0.53, 0.342, 0.026, steel, 'nickel');
    band(-0.63, 0.28, 0.24, slate, 'metal');
    band(-0.705, 0.273, 0.05, ink);
    band(-0.732, 0.239, 0.015, energy, 'glow');
    band(-0.765, 0.237, 0.065, slate, 'nickel');
    band(-0.797, 0.198, 0.046, ink);
    const [x, y, z] = along(-0.637);
    const u = [Math.cos(yaw), 0, -Math.sin(yaw)];
    const v = [Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), Math.cos(yaw) * Math.sin(pitch)];
    const w = [Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    const local = (a, b, c) => [x, y, z].map((p, i) => p + a * u[i] + b * v[i] + c * w[i]);
    function part(shape, paint, a, b, c, W, H, D, finish) {
      m(shape, paint, ...local(a, b, c), W, H, D, pitch, yaw, 0, finish);
    }
    part('plate', ink, 0, 0.096, 0, 0.222, 0.079, 0.252, 'rubber');
    part('plate', ivory, 0, 0.132, 0, 0.202, 0.043, 0.237, 'enamel');
    for (const side of [-1, 1]) {
      part('plate', orange, side * 0.102, 0.142, 0, 0.019, 0.02, 0.171, 'enamel');
      part('plate', ink, side * 0.113, 0.113, 0, 0.015, 0.045, 0.086, 'metal');
      for (const end of [-1, 1]) {
        part('joint', ink, side * 0.085, 0.155, end * 0.091, 0.015, 0.009, 0.015, 'metal');
        part('plate', steel, side * 0.085, 0.16, end * 0.091, 0.009, 0.002, 0.002, 'nickel');
      }
      for (let j = 0; j < 3; j++)
        part('box', j === 2 ? orange : cyan, 0.025 * (j - 1), 0.155, side * 0.098, 0.018, 0.006, 0.008, true);
    }
    part('cuff', ink, 0, 0.149, 0, 0.172, 0.028, 0.172, 'metal');
    part('cuff', steel, 0, 0.164, 0, 0.156, 0.014, 0.156, 'nickel');
    part('cuff', 0x031525, 0, 0.171, 0, 0.147, 0.009, 0.147, 'rubber');
    m('hoop', energy, ...local(0, 0.178, 0), 0.126, 0.126, 0.064, pi / 2 + pitch, yaw, 0, true);
    for (let i = 0; i < 24; i++) {
      const a = (i * pi) / 12,
        r = 0.051;
      part(
        'box',
        i % 6 ? ivory : orange,
        r * Math.sin(a),
        0.178,
        -r * Math.cos(a),
        0.0025,
        0.003,
        i % 6 ? 0.003 : 0.008,
        true
      );
    }
    m('arc', energy, ...local(0, 0.178, 0), 0.072, 0.072, 0.113, pi / 2 + pitch, yaw, time * 2, true);
    m('tip', ivory, ...local(0, 0.178, 0), 0.024, 0.044, 0.007, pitch - pi / 2, yaw, 0, true);
    const [gx, gy, gz] = along(-0.875);
    m('orb', ink, gx, gy, gz, 0.213, 0.132, 0.242, pitch, yaw, 0.2, 'rubber');
    m('plate', slate, gx, gy + 0.04, gz, 0.172, 0.057, 0.147, pitch, yaw, 0.13);
    for (let i = 0; i < 4; i++) {
      const x1 = gx + (i - 1.5) * 0.046 - 0.032,
        z1 = gz - 0.088 - i * 0.016;
      const reach = 0.1 - 0.012 * Math.abs(i - 1);
      const knuckle = [x1, gy + 0.051, z1],
        middle = [x1 - 0.04, gy + 0.062, z1 - reach],
        end = [x1 - 0.062, gy + 0.031, z1 - reach - 0.06];
      segment(m, knuckle, middle, 0.047, 0.054, ink, 'rubber');
      segment(m, middle, end, 0.042, 0.047, slate, 'rubber');
      m('plate', steel, x1, gy + 0.078, z1, 0.036, 0.032, 0.044, pitch, yaw, 0, 'nickel');
      m('joint', ink, ...middle, 0.052, 0.042, 0.052, 0, 0, pi / 2, 'rubber');
    }
    segment(m, [gx - 0.065, gy, gz + 0.051], [gx - 0.157, gy + 0.054, gz - 0.05], 0.064, 0.066, ink, 'rubber');
    m('orb', slate, gx - 0.153, gy + 0.055, gz - 0.064, 0.055, 0.064, 0.086, -0.23, 0.15, 0, 'rubber');
    const ringY = gy + 0.08;
    for (let i = 0; i < 3; i++) {
      m('arc', energy, 0.14, ringY, -1.19, 0.163, 0.163, 0.088, 0, 0.21, time * 1.5 + i * 2.095, true);
    }
  }
  function pilot(p, time, first, aspect) {
    const step = p.walking ? Math.sin(p.stride) : 0;
    const bob = p.walking ? Math.abs(step) * 0.066 : Math.sin(time * 3) * 0.014;
    if (first) {
      gauntlet(p, time, bob, aspect);
      return;
    }
    const coat = p.guard > 0.15 && Math.cos(p.guard * 29) > 0 ? ivory : gold;
    const m = rig(p.x, 0, p.z, p.angle, 1.19);
    const power = p.mode ? 0xda97ff : cyan;
    const rise = 1.2 + bob - (p.boost ? 0.133 : 0);
    const lean = p.boost ? -0.28 : p.walking ? -0.139 : -0.065;
    const forward = (p.moveX || 0) * Math.sin(p.angle) - (p.moveZ || 0) * Math.cos(p.angle);
    const side = (p.moveX || 0) * Math.cos(p.angle) + (p.moveZ || 0) * Math.sin(p.angle);
    fx.shadow(p.x, p.z, 1.8, 1.56, 0.74);
    fx.spill(p.x, p.z, 3.6, 3.6, power, 0.15);
    for (const s of [-1, 1]) {
      const lift = Math.max(0, Math.cos(p.stride) * s) * (p.walking ? 0.24 : 0);
      const foot = [s * (0.178 + side * step * 0.138), 0.126 + lift, 0.052 + s * (forward * step * 0.381 + 0.107)];
      const [x, y, z] = foot;
      const knee = [0.184 * s, 0.508 + lift * 0.59 + bob * 0.5, z * 0.51 - 0.132];
      const hip = [s * 0.129, rise - 0.263, 0];
      segment(m, foot, knee, 0.174, 0.163, slate, 'rubber');
      segment(m, knee, hip, 0.208, 0.226, ink, 'cloth');
      m('orb', ink, x, y, z - 0.052, 0.211, 0.215, 0.363, 0.09, -s * 0.14, 0, 'rubber');
      m('plate', ink, x, y - 0.069, z - 0.056, 0.205, 0.08, 0.357, 0, -s * 0.14, 0, 'rubber');
      m('plate', steel, x, y - 0.021, z - 0.163, 0.19, 0.062, 0.153, 0, -s * 0.14, 0, 'nickel');
      m('cuff', ink, x, y + 0.132, z, 0.209, 0.142, 0.213, 0, 0, 0, 'rubber');
      m('cuff', orange, x, y + 0.154, z, 0.212, 0.045, 0.217, 0, 0, 0, 'enamel');
      m('orb', slate, ...knee, 0.216, 0.269, 0.262, 0, 0, 0, 'rubber');
      m('plate', steel, knee[0], knee[1], knee[2] - 0.105, 0.164, 0.182, 0.096, 0.243, 0, 0, 'nickel');
      m('box', gold, knee[0], knee[1], knee[2] + 0.118, 0.128, 0.038, 0.035);
      m('plate', slate, s * 0.223, rise - 0.421, 0.018, 0.129, 0.223, 0.175, 0.07);
      m('plate', ink, s * 0.241, rise - 0.383, 0.032, 0.141, 0.081, 0.188);
    }
    m('orb', ink, 0, rise - 0.261, 0.019, 0.502, 0.436, 0.364, 0, 0, 0, 'cloth');
    m('cuff', ink, 0, rise - 0.175, 0.004, 0.517, 0.16, 0.418, 0, 0, 0, 'rubber');
    m('taper', coat, 0, rise + 0.07, lean * 0.52, 0.602, 0.534, 0.468, -0.164, 0, 0, 'cloth');
    m('cuff', coat, 0, rise + 0.274, lean + 0.06, 0.66, 0.191, 0.614, -0.362, 0, 0, 'cloth');
    m('cuff', ink, 0, rise + 0.292, lean + 0.06, 0.546, 0.207, 0.502, -0.362, 0, 0, 'rubber');
    m('plate', slate, 0, rise + 0.022, lean + 0.298, 0.358, 0.541, 0.178, 0.095, 0, 0, 'metal');
    m('plate', ink, 0, rise + 0.044, lean + 0.399, 0.289, 0.412, 0.086, 0.111);
    m('plate', steel, 0, rise + 0.179, lean + 0.445, 0.28, 0.072, 0.034, 0, 0, 0, 'nickel');
    for (let i = 0; i < 4; i++)
      m('box', power, 0, rise + 0.037 * i - 0.032, lean + 0.445, 0.125, 0.018, 0.021, 0, 0, 0, true);
    for (const s of [-1, 1]) {
      const shoulder = [s * 0.303, rise + 0.164, lean - 0.022];
      const elbow = s < 0 ? [-0.444, rise - 0.123, lean - 0.161] : [0.402, rise + 0.038, lean - 0.361];
      const hand = s < 0 ? [-0.076, rise + 0.092, lean - 0.448] : [0.288, rise + 0.181, lean - 0.697];
      m('orb', coat, ...shoulder, 0.291, 0.349, 0.352, -0.6, 0, 0, 'cloth');
      segment(m, shoulder, elbow, 0.231, 0.259, coat, 'cloth');
      segment(m, between(shoulder, elbow, 0.43), between(shoulder, elbow, 0.636), 0.254, 0.278, ivory, 'cloth');
      m('orb', slate, ...elbow, 0.217, 0.211, 0.231, 0, 0, 0, 'rubber');
      segment(m, elbow, hand, 0.156, 0.179, ink, 'rubber');
      segment(m, between(elbow, hand, 0.21), between(elbow, hand, 0.7), 0.191, 0.187, ivory, 'enamel');
      m('orb', ink, ...hand, 0.179, 0.169, 0.218, 0, 0, 0, 'rubber');
      m('plate', ink, s * 0.185, rise + 0.053, lean - 0.195, 0.071, 0.429, 0.072, -0.31, 0.12, 0, 'rubber');
      m('cuff', steel, s * 0.211, rise + 0.016, lean + 0.317, 0.151, 0.581, 0.165, -0.121, 0, 0, 'nickel');
      m('cuff', gold, s * 0.211, rise + 0.233, lean + 0.303, 0.161, 0.111, 0.173, -0.121, 0, 0, 'enamel');
      for (const k of [-1, 1])
        m('cuff', ink, s * 0.211, rise + 0.012 + 0.127 * k, lean + 0.317, 0.172, 0.056, 0.183, 0, 0, 0, 'rubber');
      m('plate', ink, s * 0.205, rise + 0.326, lean + 0.139, 0.076, 0.081, 0.381, -0.35);
      m('plate', orange, s * 0.205, rise + 0.338, lean + 0.261, 0.079, 0.052, 0.1, -0.35, 0, 0, 'enamel');
    }
    m('cuff', slate, 0.295, rise + 0.193, lean - 0.727, 0.216, 0.335, 0.215, pi / 2);
    m('hoop', power, 0.295, rise + 0.201, lean - 0.911, 0.243, 0.243, 0.311, 0, 0, 0, true);
    m('box', power, 0.295, rise + 0.31, lean - 0.712, 0.085, 0.032, 0.189, 0, 0, 0, true);
    fx.glow(
      p.x + 0.34 * Math.cos(p.angle) + 1.06 * Math.sin(p.angle),
      1.702,
      p.z + 0.34 * Math.sin(p.angle) - 1.06 * Math.cos(p.angle),
      0.831,
      0.73,
      power,
      0.81
    );
    const y = rise + 0.537,
      z = lean - 0.115;
    m('orb', 0xd18a60, 0, y, z, 0.421, 0.496, 0.466, 0.04, 0, 0, 'cloth');
    m('orb', 0x18263b, 0, y + 0.05, z + 0.051, 0.499, 0.506, 0.548, -0.119, 0, 0, 'cloth');
    m('orb', ink, 0, y - 0.021, z - 0.153, 0.493, 0.232, 0.304, 0, 0, 0, 'rubber');
    m('orb', 0x125681, 0, y - 0.023, z - 0.19, 0.468, 0.183, 0.277, 0, 0, 0, 'glass');
    m('plate', cyan, 0, y + 0.012, z - 0.317, 0.19, 0.009, 0.015, 0, 0, 0, true);
    m('cuff', slate, 0, y - 0.144, z - 0.219, 0.136, 0.179, 0.129, pi / 2);
    for (let j = -7; j <= 7; j++) {
      const a = j * 0.299;
      const length = 0.57 + 0.063 * Math.cos(j * 1.74);
      m(
        'lock',
        j % 3 ? 0x23364c : 0x3e5268,
        0.206 * Math.sin(a),
        y + 0.011,
        z + 0.188 * Math.cos(a) + 0.041,
        0.149,
        length,
        0.187,
        -0.38 - 0.041 * Math.sin(time * 3 + j),
        a,
        -0.12,
        'cloth'
      );
      m(
        'lock',
        j % 3 ? 0x2b4059 : 0x374e6e,
        0.144 * Math.sin(a),
        y + 0.188,
        z + 0.145 * Math.cos(a) + 0.037,
        0.141,
        0.411,
        0.118,
        -0.78,
        a,
        -0.14,
        'cloth'
      );
    }
    for (let j = -2; j <= 2; j++) {
      m('lock', 0x263653, j * 0.073, y + 0.181, z - 0.12, 0.138, 0.358, 0.151, 0.882, 0.329, 0.56, 'cloth');
    }
    for (const s of [-1, 1]) {
      m('cuff', ink, 0.276 * s, y, z, 0.25, 0.104, 0.245, 0, 0, pi / 2, 'rubber');
      m('hoop', power, 0.331 * s, y, z, 0.211, 0.211, 0.231, 0, pi / 2, 0, true);
      m('cuff', slate, 0.334 * s, y, z, 0.154, 0.027, 0.159, 0, 0, pi / 2, 'nickel');
    }
    for (const x of [0.123, 0.184])
      m(
        'plate',
        gold,
        x,
        y + 0.314 - (x - 0.14) * 0.5,
        z - 0.042,
        0.039,
        0.047,
        0.215,
        0.246,
        -0.419,
        0,
        'enamel'
      );
    // A folded strap trails from the left shoulder, with the buckle under the collar.
    let strap = [-0.21, rise + 0.135, lean + 0.372];
    for (let j = 1; j <= 8; j++) {
      const b = [
        -0.205 - j * 0.045 + 0.069 * Math.sin(time * 4 - j * 0.69),
        rise + 0.135 - j * (p.walking ? 0.049 : 0.11),
        lean + 0.37 + j * (p.walking ? 0.117 : 0.069) + 0.046 * Math.sin(time * 4 - j * 0.6),
      ];
      segment(m, strap, b, j < 7 ? 0.119 : 0.096, 0.04, j === 6 ? ivory : orange, 'cloth');
      strap = b;
    }
    m('arc', power, 0, 0.063, 0, 1.29, 1.29, 0.34, pi / 2, 0, 0.48, true);
    m('tip', power, 0, 0.076, -0.895, 0.236, 0.302, 0.04, -pi / 2, 0, 0, true);
  }

  function crawlerLeg(m, side, j, t) {
    // Opposite tripods take alternating steps, with the support feet planted.
    const a = t * 9 + j * pi + (side < 0 ? pi : 0);
    const root = [side * 0.32, -0.01, j * 0.252];
    const joint1 = [side * (0.57 - 0.105 * Math.abs(j)), 0.105, j * 0.412];
    const knee = [
      side * (0.852 - 0.118 * Math.abs(j)),
      0.042 + Math.max(0, Math.sin(a)) * 0.09,
      j * 0.548 + 0.048 * Math.cos(a),
    ];
    const foot = [
      side * (0.999 - 0.124 * Math.abs(j)),
      -0.581 + 0.172 * Math.max(0, Math.sin(a)),
      j * 0.73 + 0.176 * Math.cos(a),
    ];
    segment(m, root, joint1, 0.147, 0.139, slate);
    segment(m, joint1, knee, 0.156, 0.155, ink);
    segment(
      m,
      between(joint1, knee, 0.05),
      between(joint1, knee, 0.81),
      0.18,
      0.181,
      j ? ivory : orange,
      'enamel'
    );
    joint(m, knee, 0.191, steel);
    const ankle = between(knee, foot, 0.79);
    segment(m, knee, ankle, 0.12, 0.132, slate);
    segment(m, between(knee, foot, 0.13), between(knee, foot, 0.55), 0.15, 0.145, ink);
    segment(m, ankle, foot, 0.071, 0.077, steel, 'nickel');
    m('tip', ink, ...foot, 0.127, 0.19, 0.122, pi, 0, side * 0.29);
    m('orb', 0xff6826, knee[0], knee[1] + 0.094, knee[2], 0.085, 0.045, 0.087, 0, 0, 0, true);
  }
  function turbine(m, s, t, heavy) {
    const u = s * 0.719;
    m('plate', slate, 0.511 * s, 0.036, 0.04, 0.46, 0.136, 0.208);
    m('cuff', ink, u, 0, 0, 0.477, 0.419, 0.525, 0.09, 0, s * 0.18);
    m('cuff', heavy ? orange : ivory, u, 0.064, 0, 0.501, 0.255, 0.553, 0.09, 0, s * 0.18, 'enamel');
    m('cuff', steel, u, 0.201, 0.02, 0.451, 0.108, 0.501, 0, 0, 0, 'nickel');
    m('tube', ink, u, 0.266, 0.02, 0.393, 0.018, 0.442);
    m('hoop', 0xff613b, u, 0.269, 0.02, 0.373, 0.408, 0.139, pi / 2, 0, 0, true);
    for (let j = 0; j < 4; j++) m('plate', slate, u, 0.284, 0.02, 0.318, 0.022, 0.044, 0, t * 6 + (j * pi) / 4);
    m('orb', ivory, u, 0.295, 0.02, 0.123, 0.089, 0.13, 0, 0, 0, 'nickel');
    m('cuff', 0xff334d, u, -0.181, 0, 0.413, 0.06, 0.47, 0, 0, 0, true);
    m('cuff', slate, u, -0.254, 0, 0.434, 0.086, 0.475);
  }
  function machine(e, time) {
    const walking = e.type === 'c',
      boss = e.type === 'b',
      heavy = e.type === 'f' || boss;
    const size = e.radius / 0.62;
    const y = walking
      ? 0.619 + 0.025 * Math.cos(18 * time)
      : (boss ? 1.81 : 1.26) + Math.sin(time * 2 + e.id) * 0.131;
    const m = rig(e.x, y, e.z, e.angle, size);
    const flash = e.flash > 0;
    const paint = flash ? 0xffffff : boss ? 0xb93154 : heavy ? 0xe3631e : ivory;
    const lens = e.wait < 0.4 && !walking ? 0xffda65 : 0xff1843;
    const radius = walking ? 2.04 : 1.87;
    fx.shadow(e.x, e.z, radius * size, radius * size, walking ? 0.84 : 0.61);
    fx.spill(e.x, e.z, 2 * size, 1.87 * size, lens, walking ? 0.13 : 0.32);
    if (!walking) {
      for (const s of [-1, 1]) {
        m('plate', slate, s * 0.745, 0.363, 0.084, 0.122, 0.591, 0.355, 0.26, 0, -s * 0.38);
        m('plate', paint, s * 0.782, 0.421, 0.092, 0.108, 0.433, 0.339, 0.26, 0, -s * 0.38, 'enamel');
        m('orb', lens, s * 0.874, 0.662, 0.154, 0.108, 0.077, 0.095, 0, 0, 0, true);
      }
    }
    if (walking) {
      for (const s of [-1, 1]) for (let j = -1; j <= 1; j++) crawlerLeg(m, s, j, time + e.id);
    } else {
      for (const s of [-1, 1]) turbine(m, s, time, heavy);
    }
    m('cuff', ink, 0, -0.07, 0, 1.02, 0.579, 0.991);
    m('hoop', steel, 0, -0.198, 0, 1, 1, 0.698, pi / 2, 0, 0, 'nickel');
    m('shell', slate, 0, 0.096, 0.076, 1.132, 0.696, 1.046);
    // Separate enamel cheek panels and dorsal spine.
    for (const s of [-1, 1]) {
      m('shell', paint, s * 0.195, 0.184, 0.052, 0.747, 0.613, 1.14, 0.104, 0, -s * 0.162, 'enamel');
      m(
        'plate',
        heavy ? slate : orange,
        s * 0.391,
        0.358,
        0.074,
        0.112,
        0.073,
        0.74,
        0.084,
        0.063 * s,
        -s * 0.55,
        'enamel'
      );
      for (const k of [-1, 1])
        m('tube', steel, s * 0.324, 0.436, 0.071 + 0.28 * k, 0.066, 0.048, 0.064, 0.062, 0, -s * 0.31, 'nickel');
      for (let j = 0; j < 3; j++)
        m('plate', ink, s * 0.258, 0.486 - j * 0.009, 0.061 + j * 0.069, 0.139, 0.037, 0.033, 0.13, 0, -s * 0.139);
      m('plate', ink, s * 0.434, 0.011, -0.328, 0.144, 0.194, 0.199, -0.11, 0.45 * s);
      m('box', lens, s * 0.422, 0.044, -0.421, 0.127, 0.038, 0.064, 0, 0.45 * s, 0, true);
    }
    m('plate', ink, 0, 0.446, 0.044, 0.209, 0.136, 0.847, 0.088);
    m('plate', lens, 0, 0.521, 0.025, 0.072, 0.027, 0.594, 0.088, 0, 0, true);
    for (const s of [-1, 1])
      m('plate', steel, s * 0.105, 0.492, 0.028, 0.029, 0.064, 0.702, 0.091, 0, 0, 'nickel');
    // Recessed multi-layer glass optic with an illuminated iris.
    const eye = (shape, paint, z, width, depth, finish = 'metal') =>
      m(shape, paint, 0, 0.013, z, width, depth, width, pi / 2, 0, 0, finish);
    eye('cuff', ink, -0.381, 0.726, 0.405);
    eye('cuff', steel, -0.513, 0.699, 0.118, 'nickel');
    eye('cuff', ink, -0.572, 0.641, 0.121);
    eye('cuff', orange, -0.63, 0.578, 0.032, 'enamel');
    eye('cuff', 0x191e2b, -0.654, 0.541, 0.047, 'glass');
    m('hoop', lens, 0, 0.013, -0.684, 0.441, 0.441, 0.414, 0, 0, 0, true);
    eye('orb', 0x520b20, -0.669, 0.352, 0.19, 'glass');
    eye('orb', lens, -0.753, 0.208, 0.079, true);
    eye('orb', 0xfff6e1, -0.793, 0.099, 0.032, true);
    for (let n = 0; n < 8; n++) {
      const a = (n * pi) / 4;
      m(
        'joint',
        steel,
        Math.cos(a) * 0.291,
        0.013 + Math.sin(a) * 0.291,
        -0.634,
        0.04,
        0.022,
        0.04,
        pi / 2,
        0,
        0,
        'nickel'
      );
    }
    const sin = Math.sin(e.angle),
      cos = Math.cos(e.angle);
    fx.glow(e.x + sin * 0.858 * size, y + 0.016, e.z - cos * 0.858 * size, 1.32 * size, 1.04 * size, lens, 0.86);
    fx.glow(e.x, y + 0.592 * size, e.z, 0.98 * size, 0.73 * size, lens, 0.31);
    if (!walking)
      for (const side of [-1, 1]) {
        fx.glow(
          e.x + side * cos * 0.72 * size,
          y - 0.32 * size,
          e.z + side * sin * 0.72 * size,
          0.61 * size,
          0.67 * size,
          lens,
          0.68
        );
      }
    if (heavy) {
      for (const s of [-1, 1]) {
        m('plate', ink, s * 0.524, 0.406, 0.334, 0.124, 0.879, 0.561, 0.47, 0, -s * 0.46);
        m('plate', paint, s * 0.557, 0.442, 0.301, 0.136, 0.727, 0.492, 0.47, 0, -s * 0.46, 'enamel');
        m('plate', lens, s * 0.699, 0.695, 0.417, 0.152, 0.055, 0.474, 0.47, 0, -s * 0.46, true);
      }
    }
    if (boss) {
      const orbit = rig(e.x, y, e.z, time * (e.phase ? 1.2 : 0.59), size);
      for (let i = 0; i < 12; i++) {
        const a = (i * pi) / 6;
        const r = 1.086 + 0.066 * Math.cos(time * 4 + i);
        const u = r * Math.sin(a),
          v = r * Math.cos(a);
        orbit('plate', ink, u, -0.241, v, 0.493, 0.151, 0.211, 0, a);
        orbit('cuff', steel, u, -0.128, v, 0.184, 0.058, 0.184);
        orbit('plate', i % 2 ? paint : slate, u, -0.168, v, 0.427, 0.141, 0.249, 0.21, a, 0, 'enamel');
        orbit('orb', lens, u, -0.078, v, 0.104, 0.059, 0.104, 0, 0, 0, true);
        orbit('plate', steel, u * 1.114, -0.225, v * 1.114, 0.14, 0.162, 0.096, 0, a, 0, 'nickel');
      }
      m('hoop', lens, 0, -0.215, 0, 2.19, 2.19, 0.463, pi / 2, 0, 0, true);
    }
    if (e.hp < e.max && !boss) {
      const f = e.hp / e.max;
      add('box', ink, e.x, y + size * 0.928, e.z, 1.2, 0.072, 0.081);
      add('box', 0xff5137, e.x - 0.6 * (1 - f), y + size * 0.928, e.z, 1.2 * f, 0.087, 0.09, 0, 0, 0, true);
    }
  }
  return { pilot, machine, wristInset };
}
