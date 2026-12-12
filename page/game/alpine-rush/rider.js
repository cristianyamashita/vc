// The boots stay on the bindings. Knees, hips, elbows and pole tips move with the turn.
function buildRider(root, guest = false) {
  const T = THREE,
    v = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  const colors = new Map();
  const dark = 0x101c34,
    navy = 0x233652,
    rubber = 0x0e1728,
    white = 0xfffcf1,
    band = 0xffb51c,
    metal = 0xa8c0d0;
  const shell = new T.MeshPhongMaterial({ color: 0xff540e, shininess: 9, specular: 0x272221 });
  const trim = new T.MeshPhongMaterial({ color: 0xbd330c, shininess: 6 });
  // Raised seams and a fine ripstop weave on close views of the shell.
  if (!guest) {
    const data = new Uint8Array(128 * 128 * 4);
    const random = Downhill.random(962);
    for (let i = 0; i < 128 * 128; i++) {
      const seam = i % 16 === 0 || Math.floor(i / 128) % 16 === 0;
      const shade = 247 - random() * 18 - (seam ? 29 : 0);
      data.set([shade, shade, shade, 255], 4 * i);
    }
    const cloth = new T.DataTexture(data, 128, 128);
    cloth.wrapS = cloth.wrapT = T.RepeatWrapping;
    cloth.minFilter = T.LinearMipmapLinearFilter;
    cloth.magFilter = T.LinearFilter;
    cloth.generateMipmaps = true;
    cloth.needsUpdate = true;
    shell.map = cloth;
    shell.bumpMap = cloth;
    shell.bumpScale = 0.001;
  }
  function group(parent) {
    const g = new T.Group();
    parent.add(g);
    return g;
  }
  function part(parent, geometry, color, x = 0, y = 0, z = 0) {
    if (!colors.has(color))
      colors.set(
        color,
        typeof color === 'number' ? new T.MeshPhongMaterial({ color, shininess: 16, specular: 0x252525 }) : color
      );
    const mesh = new T.Mesh(geometry, colors.get(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const cube = new T.BoxGeometry();
  function box(parent, c, x, y, z, w, h, d) {
    const obj = part(parent, cube, c, x, y, z);
    obj.scale.set(w, h, d);
    return obj;
  }
  const sphere = new T.SphereGeometry(1, guest ? 9 : 24, guest ? 6 : 16);
  function oval(parent, c, x, y, z, w, h, d) {
    const obj = part(parent, sphere, c, x, y, z);
    obj.scale.set(w, h, d);
    return obj;
  }
  // Elliptical sections for the padded jacket, helmet, trousers and pack.
  function loft(parent, c, rows, x = 0, y = 0, z = 0) {
    const uv = [],
      pos = [],
      idx = [],
      n = guest ? 9 : 28;
    rows.forEach(([dy, rx, rz = rx, dz = 0], j) => {
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n;
        const fabric = !guest && (c === shell || c === navy || c === trim);
        const fold = fabric ? 1 + 0.034 * Math.sin(7 * a + 10 * dy) + 0.021 * Math.cos(12 * a - 11 * dy) : 1;
        pos.push(rx * fold * Math.sin(a), dy, dz + rz * fold * Math.cos(a));
        uv.push((2 * i) / n, dy * 2);
        if (!j) continue;
        const b = j * n + i,
          k = j * n + ((i + 1) % n);
        idx.push(b - n, k - n, b, k - n, k, b);
      }
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return part(parent, geo, c, x, y, z);
  }
  function span(obj, a, b) {
    v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    obj.position.set(...a);
    obj.scale.y = v.length();
    obj.quaternion.setFromUnitVectors(up, v.normalize());
  }
  function bar(parent, c, a, b, r) {
    const obj = part(parent, new T.CylinderGeometry(r, r, 1, 9), c);
    span(obj, a, b);
    return obj;
  }
  function deck(parent, w, h) {
    const rows = [
      [-1, -0.01, 0.02],
      [-0.966, 0.003, 0.72],
      [-0.91, 0.02, 1.05],
      [-0.77, 0.055, 1.08],
      [0, 0.055, 0.9],
      [0.62, 0.055, 1.02],
      [0.81, 0.036, 1.1],
      [0.9, -0.01, 1],
      [0.965, -0.064, 0.74],
      [1, -0.08, 0.08],
    ];
    const p = [],
      ix = [];
    rows.forEach(([z, y, k], i) => {
      for (const side of [-1, 1]) p.push(side * w * k, 0.1 - y, z * h);
      const a = 2 * i;
      if (i) ix.push(a - 2, a, a + 1, a - 2, a + 1, a - 1);
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    geo.setIndex(ix);
    geo.computeVertexNormals();
    const top = part(parent, geo, new T.MeshPhongMaterial({ color: 0x143454, side: T.DoubleSide }));
    const base = part(parent, geo, new T.MeshBasicMaterial({ color: 0xfe481b, side: T.DoubleSide }));
    base.position.y = -0.019;
    for (const side of [-1, 1]) {
      const rail = box(parent, 0xff5824, side * w * 0.83, 0.05, 0, w * 0.23, 0.018, h * 1.42);
      rail.rotation.y = side * 0.001;
      for (let i = 0; i < 3; i++)
        box(parent, i === 0 ? white : band, 0, 0.056, side * (0.51 + i * 0.079) * h, w * 1.5, 0.012, 0.039).rotation.y =
          -0.2;
    }
    return top;
  }
  const body = group(root),
    torso = group(body),
    head = group(torso);
  const snowboard = group(body);
  deck(snowboard, 0.168, 0.9);
  oval(torso, navy, 0, 0.01, 0, 0.25, 0.16, 0.168);
  loft(torso, shell, [
    [-0.025, 0.01],
    [-0.02, 0.25, 0.164],
    [0.01, 0.276, 0.193],
    [0.055, 0.277, 0.19],
    [0.067, 0.258, 0.18],
    [0.12, 0.268, 0.186],
    [0.19, 0.244, 0.169],
    [0.38, 0.284, 0.19],
    [0.47, 0.275, 0.18],
    [0.55, 0.192, 0.15],
    [0.57, 0.05],
  ]);
  loft(torso, trim, [
    [-0.03, 0.238, 0.16],
    [-0.012, 0.274, 0.195],
    [0.015, 0.278, 0.196],
  ]);
  loft(torso, dark, [
    [0.095, 0.27, 0.19],
    [0.138, 0.273, 0.186],
  ]);
  oval(torso, trim, 0, 0.508, 0.08, 0.246, 0.128, 0.166);
  oval(torso, shell, 0, 0.536, 0.066, 0.251, 0.128, 0.168);
  oval(torso, dark, 0, 0.57, 0, 0.146, 0.15, 0.14);
  // Touring pack with compression webbing, zipper and a small reflective mountain.
  loft(
    torso,
    0x102238,
    [
      [0.085, 0.01],
      [0.098, 0.125, 0.066],
      [0.16, 0.18, 0.095],
      [0.44, 0.173, 0.101],
      [0.514, 0.117, 0.084],
      [0.525, 0.02],
    ],
    0,
    0,
    0.194
  );
  loft(
    torso,
    0x195069,
    [
      [0.14, 0.03],
      [0.158, 0.13, 0.072],
      [0.24, 0.14, 0.088],
      [0.42, 0.14, 0.081],
      [0.47, 0.108, 0.08],
      [0.49, 0.02],
    ],
    0,
    0,
    0.237
  );
  for (const d of [-1, 1]) {
    bar(torso, navy, [0.175 * d, 0.31, 0.2], [d * 0.196, 0.54, 0.04], 0.035);
    box(torso, rubber, d * 0.105, 0.306, 0.291, 0.028, 0.255, 0.02).rotation.z = -0.085 * d;
    box(torso, metal, d * 0.105, 0.265, 0.306, 0.031, 0.025, 0.012);
    box(torso, band, d * 0.105, 0.231, 0.306, 0.01, 0.05, 0.013);
    bar(torso, white, [0, 0.406, 0.32], [0.037 * d, 0.356, 0.326], 0.007);
    box(torso, 0x326178, d * 0.159, 0.255, 0.233, 0.045, 0.1, 0.068);
  }
  box(torso, navy, 0, 0.322, 0.322, 0.2, 0.014, 0.01);
  box(torso, band, 0, 0.2, 0.324, 0.072, 0.017, 0.012);
  if (!guest) {
    // Shoulder harness, chest buckle, waterproof front zip and side pockets.
    for (const d of [-1, 1]) {
      bar(torso, dark, [d * 0.185, 0.54, -0.07], [d * 0.149, 0.38, -0.166], 0.029);
      bar(torso, dark, [d * 0.149, 0.38, -0.166], [d * 0.172, 0.13, -0.14], 0.022);
      bar(torso, navy, [d * 0.154, 0.331, -0.16], [0, 0.331, -0.19], 0.014);
      bar(torso, trim, [d * 0.102, 0.153, -0.167], [d * 0.158, 0.245, -0.135], 0.01);
      bar(torso, white, [d * 0.102, 0.153, -0.17], [d * 0.115, 0.171, -0.163], 0.006);
    }
    box(torso, navy, 0, 0.32, -0.193, 0.014, 0.438, 0.013);
    box(torso, rubber, 0.025, 0.332, -0.198, 0.048, 0.035, 0.021);
    box(torso, metal, 0.005, 0.47, -0.204, 0.016, 0.04, 0.014);
    box(torso, band, 0, 0.257, 0.328, 0.018, 0.087, 0.012);
    for (const d of [-1, 1]) {
      bar(torso, 0x286078, [d * 0.143, 0.44, 0.263], [d * 0.075, 0.49, 0.266], 0.011);
      bar(torso, navy, [d * 0.135, 0.205, 0.261], [d * 0.14, 0.446, 0.266], 0.012);
    }
  }
  head.position.y = 0.59;
  const helmet = new T.MeshPhongMaterial({ color: 0x182741, specular: 0x7286a2, shininess: 40 });
  loft(head, helmet, [
    [-0.01, 0.112, 0.13],
    [0.014, 0.153, 0.169],
    [0.108, 0.173, 0.2],
    [0.164, 0.168, 0.194],
    [0.215, 0.145, 0.169],
    [0.25, 0.104, 0.124],
    [0.27, 0.056, 0.061],
    [0.274, 0.001],
  ]);
  loft(head, rubber, [
    [0.044, 0.164, 0.188],
    [0.102, 0.178, 0.205],
  ]);
  loft(head, 0x50617a, [
    [0.059, 0.172, 0.198],
    [0.07, 0.174, 0.199],
  ]);
  box(head, rubber, 0, 0.078, 0.201, 0.045, 0.082, 0.016);
  oval(head, rubber, 0, 0.079, -0.121, 0.18, 0.104, 0.112);
  const visor = new T.MeshPhongMaterial({ color: 0xff7622, specular: 0xffead6, shininess: 30 });
  if (!guest) {
    const lens = document.createElement('canvas');
    lens.width = 128;
    lens.height = 64;
    const context = lens.getContext('2d');
    const gradient = context.createLinearGradient(0, 0, 0, 64);
    for (const [y, color] of [
      [0, '#063258'],
      [0.24, '#11a8cd'],
      [0.49, '#fffca6'],
      [0.52, '#eb6126'],
      [0.86, '#76203d'],
      [1, '#2f193e'],
    ])
      gradient.addColorStop(y, color);
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 64);
    visor.map = new T.CanvasTexture(lens);
    visor.map.colorSpace = T.SRGBColorSpace;
    visor.color.set(0xffffff);
  }
  oval(head, visor, 0, 0.085, -0.139, 0.169, 0.08, 0.102);
  const sides = [];
  const legRows = [
    [-0.08, 0.067],
    [0.03, 0.112],
    [0.16, 0.121],
    [0.28, 0.116],
    [0.34, 0.103],
    [0.44, 0.113],
    [0.85, 0.102],
    [1, 0.095],
    [1.04, 0.06],
  ];
  const armRows = [
    [-0.1, 0.04],
    [0.01, 0.103],
    [0.22, 0.111],
    [0.6, 0.097],
    [0.68, 0.088],
    [0.78, 0.096],
    [1.08, 0.079],
    [1.14, 0.024],
  ];
  for (const d of [-1, 1]) {
    oval(head, navy, d * 0.15, 0.015, 0, 0.037, 0.086, 0.068);
    for (let j = 0; j < 2; j++)
      oval(head, rubber, d * (0.04 + j * 0.049), 0.245 - j * 0.019, 0.106, 0.013, 0.009, 0.036).rotation.x = 0.66;
    const ski = group(body);
    deck(ski, 0.068, 0.99);
    const foot = group(body);
    box(foot, rubber, 0, 0.085, 0, 0.153, 0.062, 0.374);
    box(foot, metal, 0, 0.098, 0.158, 0.155, 0.078, 0.066);
    box(foot, navy, 0, 0.147, -0.043, 0.139, 0.099, 0.305);
    loft(foot, 0x14304a, [
      [0.123, 0.077, 0.112],
      [0.19, 0.086, 0.117],
      [0.31, 0.095, 0.11],
    ]);
    for (let j = 0; j < 2; j++)
      loft(foot, j ? band : white, [
        [0.183 + j * 0.067, 0.092, 0.121],
        [0.206 + j * 0.067, 0.093, 0.121],
      ]);
    box(foot, dark, 0, 0.225, 0.119, 0.032, 0.12, 0.022);
    const shin = loft(body, navy, legRows);
    loft(shin, dark, [
      [-0.04, 0.115],
      [0.14, 0.119],
      [0.18, 0.12],
    ]);
    const thigh = loft(body, navy, legRows);
    oval(thigh, navy, 0, 0.03, 0, 0.104, 0.2, 0.107);
    box(thigh, dark, d * 0.102, 0.6, 0, 0.017, 0.35, 0.145);
    const upper = loft(torso, shell, armRows),
      lower = loft(torso, shell, armRows);
    loft(upper, dark, [
      [0.31, 0.114],
      [0.56, 0.109],
    ]);
    loft(upper, white, [
      [0.37, 0.116],
      [0.47, 0.113],
    ]);
    loft(lower, trim, [
      [0.44, 0.112],
      [0.7, 0.103],
    ]);
    loft(lower, dark, [
      [0.8, 0.103],
      [1.05, 0.091],
    ]);
    const hand = group(torso);
    oval(hand, rubber, 0, 0, 0, 0.079, 0.095, 0.095);
    oval(hand, navy, -d * 0.056, 0.023, -0.047, 0.043, 0.058, 0.056);
    const pole = group(hand);
    part(pole, new T.CylinderGeometry(0.011, 0.008, 1.19, 8), navy, 0, -0.55, 0);
    bar(pole, band, [0, -0.1, 0], [0, -0.53, 0], 0.013);
    bar(pole, dark, [0, -0.12, 0], [0, 0.14, 0], 0.022);
    oval(pole, dark, 0, -1.067, 0, 0.061, 0.015, 0.061);
    sides.push({ d, ski, foot, shin, thigh, upper, lower, hand, pole });
  }
  function pose(r, time, jacket) {
    shell.color.set(jacket);
    trim.color.copy(shell.color).multiplyScalar(0.54);
    // After a collision, counterbalance with the arms until the skis straighten.
    const recovery = r.stagger || 0;
    const wobble = recovery ? Math.sin((1 - recovery) * 11) * recovery * r.impact : 0;
    const brace = Math.sin(Math.PI * recovery) ** 0.6;
    const b = r.board,
      lean = r.turn * (1 - 0.6 * brace) + wobble * 1.25,
      air = Math.min(1, r.height * 1.4);
    const crouch = Math.max(r.tuck * 0.82, r.charge, r.brake ? 0.7 : 0, air * 0.82, r.fallen ? 0.95 : 0);
    const hip = 0.953 - 0.236 * crouch + 0.008 * Math.cos(time * 2.7);
    const ang = b ? -0.91 : 0;
    snowboard.visible = b;
    const yaw = r.brake ? 0.82 : 0.23 + lean * 0.11;
    snowboard.rotation.y = yaw;
    torso.position.set(0.205 * lean, hip, 0.055 + 0.135 * crouch);
    torso.rotation.set(-0.19 - 0.48 * crouch + brace * 0.22, ang * 0.59 + 0.13 * lean, -lean * 0.24 - 0.47 * wobble);
    head.rotation.x = 0.12 + 0.35 * crouch;
    head.rotation.y = 0.33 * Math.sin(time * 0.86) + 0.4 * ang + 0.29 * lean;
    for (const { d, ski, foot, shin, thigh, upper, lower, hand, pole } of sides) {
      const x = b ? d * 0.299 * Math.sin(yaw) : d * (0.184 + 0.09 * Math.abs(lean) + 0.04 * crouch);
      const z = b ? d * 0.299 * Math.cos(yaw) : d * lean * 0.18;
      ski.visible = pole.visible = !b;
      ski.position.set(x, 0, z);
      ski.rotation.y = d * (r.brake ? 0.27 : 0.009 + air * 0.1 + 0.21 * brace);
      foot.position.copy(ski.position);
      foot.rotation.y = b ? yaw - 1.27 + d * 0.22 : ski.rotation.y;
      const knee = [
        x + 0.125 * lean + (b ? 0.136 : 0),
        0.552 - 0.107 * crouch,
        z - (b ? 0.053 : 0.108) - 0.19 * crouch,
      ];
      span(shin, [x, 0.293, z], knee);
      span(thigh, knee, [torso.position.x + d * (b ? 0.05 : 0.135), hip, torso.position.z + d * (b ? 0.127 : 0)]);
      const elbow = [d * (0.391 + air * 0.14 + brace * 0.155), 0.226 + air * 0.167 + brace * 0.27, 0.088];
      const wrist = [
        d * (0.471 + air * 0.253 - 0.084 * crouch + brace * 0.32),
        0.09 + 0.32 * air + 0.075 * Math.sin(time * 2 + d) * r.tuck + brace * 0.48 + d * wobble * 0.15,
        -0.156 - 0.13 * crouch,
      ];
      span(upper, [0.254 * d, 0.442, 0], elbow);
      span(lower, elbow, wrist);
      hand.position.set(...wrist);
      pole.rotation.set(-0.32 - 0.42 * crouch + 0.06 * Math.sin(time * 2 + d), 0, d * 0.178);
    }
    const move = r.trick;

    // Rotate around the rider's centre of mass while airborne.
    const angle = move ? Math.PI * 2 * move.t : 0;
    const fall = r.fallen ? Math.sin((Math.PI * r.fallen) / 1.25) ** 0.45 : 0;
    root.rotation.set(
      move?.kind === 'back' ? angle : move?.kind === 'front' ? -angle : 0,
      move?.kind === 'spin' ? angle : 0,
      -fall * 1.38
    );
    body.position.y = -hip;
    root.position.y = hip - fall * 0.43;
  }
  return pose;
}
