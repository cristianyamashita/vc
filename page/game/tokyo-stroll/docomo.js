// NTT DoCoMo Sumida. Metres from the centre of the long west sun screen.
Tokyo.docomo = ({ site, label, light }) => {
  const { T, Batch, PI, sin, cos, docomoSite } = Tokyo;
  const { x, z, yaw, oval, segments, deck, height, range } = docomoSite;
  const { side, solid, bulbs, finish } = site(
    'NTT DoCoMo Sumida',
    x,
    z,
    range,
    light.snowpack.details(height + 1),
  );
  const f = side(x, z, yaw);
  const { box, beam, v3 } = f;
  const silver = 0xc9d1d6,
    white = 0xe1e5e6,
    steel = 0x828e99,
    graphite = 0x354049;
  // A repeating profile for fine aluminium slats. Mipmaps blend the narrow
  // slots in distant views without modelling hundreds of individual blades.
  const ribs = new Batch();
  const uv = [];
  function screen(a, b, bottom, top, tint, columns, rows) {
    ribs.quad(a(bottom), b(bottom), b(top), a(top), tint);
    uv.push(0, 0, columns, 0, columns, rows, 0, rows);
  }
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d');
  for (let y = 0; y < 128; y += 16) {
    const shade = c.createLinearGradient(0, y, 0, y + 16);
    shade.addColorStop(0, '#313a46');
    shade.addColorStop(0.24, '#68727a');
    shade.addColorStop(0.28, '#ffffff');
    shade.addColorStop(0.52, '#e8ebee');
    shade.addColorStop(1, '#aab3bf');
    c.fillStyle = shade;
    c.fillRect(0, y, 128, 16);
  }
  c.fillStyle = '#36455299';
  c.fillRect(0, 0, 2, 128);
  const slats = new T.CanvasTexture(canvas);
  slats.colorSpace = T.SRGBColorSpace;
  slats.wrapS = slats.wrapT = T.RepeatWrapping;
  slats.anisotropy = 4;

  // The light service block steps out twice on the east elevation.
  const plan = [
    [-26.4, -1.2],
    [22.8, -1.2],
    [22.8, -21.8],
    [11, -26],
    [5.7, -32.55],
    [-4.92, -32.55],
    [-4.92, -29.34],
    [-24.18, -29.34],
    [-24.18, -25.5],
    [-26.4, -25.5],
  ];
  const roof = deck - 0.85;
  const atRoof = plan.map(([u, v]) => v3(u, roof, v));
  for (const [i, j, k] of T.ShapeUtils.triangulateShape(
    plan.map(([u, v]) => new T.Vector2(u, v)),
    [],
  ))
    solid.quad(atRoof[i], atRoof[k], atRoof[j], atRoof[i], 0x636c75);
  plan.forEach(([u, v], i) => {
    const [s, t] = plan[(i + 1) % plan.length];
    const w = Math.hypot(s - u, t - v);
    const l = f.face(u, v, Math.atan2(v - t, s - u));
    solid.quad(l.v3(0, 0, 0), l.v3(w, 0, 0), l.v3(w, deck, 0), l.v3(0, deck, 0), i === 0 ? 0x657586 : white);
    l.box(w / 2, deck - 0.46, 0, w, 0.92, 0.24, 0xacb5bf);
    l.box(w / 2, deck, 0, w + 0.14, 0.12, 0.36, white);
    if (i > 3)
      for (let j = 1; j < w / 2.75; j++) l.box(j * 2.75, deck / 2, 0.015, 0.038, deck, 0.04, 0xadb6bf);
  });
  // Broad perforated screen on the north end, held off the service wall.
  const end = f.face(-26.39, -13.35, -PI / 2);
  const east = f.face(-14.55, -29.34, PI);
  const shaft = f.face(0.39, -32.55, PI);
  const base = 5.86,
    step = (deck - base) / 26;
  for (let i = 0; i < 26; i++) {
    const y = base + i * step;
    const top = y + step;
    // Western ribbons of smoke-blue glass above pale spandrel panels.
    const gap = i >= 24 ? 0.14 : 0.82;
    box(-1.84, y + (step - gap) / 2, -1.09, 49, step - gap, 0.21, i % 3 === 0 ? 0xadbed4 : 0xb7c7d9);
    if (i < 24) {
      // Leave enough depth between the glass and backing for distant views.
      box(-1.84, top - 0.46, -1.14, 49, 0.8, 0.06, graphite);
      for (let j = 0; j < 15; j++)
        f.pane(-1.84 + ((j - 7) * 49) / 15, top - 0.46, -1.02, 49 / 15 - 0.063, 0.7, 0x7398b3, 'clear');
    }
    box(-0.04, top - 0.08, -0.62, 54.95, 0.16, 1.34, steel);
    box(-0.04, top, 0.01, 55.07, 0.092, 0.16, 0xb7c6d1);
    // Open triangular fins wrap the glazed service stair at the south end.
    beam([27.49, top - 0.05, 0], [23.8, top - 0.05, -7.58], 0.123, steel);
    for (const d of [0, 2.1, 4.2, 6.3])
      box(24.96 - 0.24 * d, top - 0.08, -d, 4.9 - 0.49 * d, 0.14, 0.15, steel);
    end.box(0, top - 0.16, 0.44, 25, 0.27, 1.14, graphite);
    screen(
      (h) => end.v3(-12.4, h, 0.97),
      (h) => end.v3(12.4, h, 0.97),
      y + 0.26,
      top - 0.32,
      0xafbbc3,
      12,
      2,
    );
    east.box(0, y, 0.026, 19.25, 0.05, 0.055, steel);
    shaft.box(0, y, 0.027, 10.5, 0.045, 0.05, 0xadb3b8);
    if (i < 24) {
      east.box(0, y + 2.56, 0.035, 16, 0.31, 0.07, 0x939da6);
      for (const u of [-6, -3, 0, 3, 6]) east.box(u, y + 2.56, 0.077, 0.11, 0.32, 0.055, white);
      for (const u of [1.72, 2.52]) shaft.pane(u, y + 2.4, 0.034, 0.46, 1.36, 0x576875);
    }
  }
  for (let i = 0; i <= 15; i++)
    box(-26.34 + (49 * i) / 15, (base + deck) / 2, -0.977, 0.055, deck - base, 0.035, 0x94a2b2);
  for (const u of [-12.4, -11.95, 0, 11.95, 12.4]) end.box(u, deck / 2, 1, 0.135, deck, 0.16, steel);
  const stair = f.face(24.95, -14.98, PI / 2);
  stair.box(0, 63.88, -1.11, 14.8, 127.76, 2.32, silver);
  stair.box(0, 127.78, -1.06, 14.9, 0.13, 2.55, white);
  const corner = f.face(22.76, -4.37, PI / 2);
  corner.window(0, 65, 0.126, 6.28, 128, 4, 0x7392a1, graphite, 'clear');
  for (let i = 0; i < 26; i++) corner.box(0, base + i * step, 0.16, 6.8, 0.37, 0.5, steel);
  label('docomo', 500, 112, null, (ctx, write) => {
    write('NTT', 83, 19, 'bold 32px Arial', '#951032');
    write('docomo', 250, 62, 'bold 123px Arial', '#b00938', 468);
  });
  f.sign('docomo', -21.2, deck - 2.43, -0.92, 5.35, 1.28);
  f.window(-3, 2.42, -0.99, 33.6, 4.34, 16, 0x3a596c, graphite, 'clear');
  for (const u of [-20, -10, 4, 14]) box(u, 2.89, -0.72, 0.62, 5.78, 1.12, white);
  box(-3, 5.16, -0.44, 35, 0.48, 1.26, steel);
  for (const u of [-7, -3, 1]) box(u, 4.9, -0.18, 2.55, 0.05, 0.19, 0xffefd8, bulbs);
  // Elliptical drum. Leave two open bands beneath the roof,
  // with inset galleries and radial beams visible from the park.
  const rim = (i, h, r = 1) => {
    const a = (i * 2 * PI) / segments;
    const [u, v] = oval(r * cos(a), r * sin(a));
    return v3(u, h, v);
  };
  function disk(h, r, tint) {
    const centre = rim(0, h, 0);
    for (let i = 0; i < segments; i++) solid.quad(centre, rim(i + 1, h, r), rim(i, h, r), centre, tint);
  }
  function band(low, high, r, tint, rows = 0) {
    for (let i = 0; i < segments; i++) {
      const a = (h) => rim(i + 1, h, r),
        b = (h) => rim(i, h, r);
      if (rows) screen(a, b, low, high, tint, 1, rows);
      else solid.quad(a(low), b(low), b(high), a(high), tint);
    }
  }
  band(0, 140.5, 1, white, 41);
  band(129.74, 130.02, 1.002, graphite);
  band(140.5, 147.1, 0.966, graphite);
  band(141, 143.55, 1, white, 2);
  band(144.08, 146.93, 1, white, 2);
  band(147, 154, 0.29, 0x455665);
  for (const [lo, hi] of [
    [147, 149.23],
    [150.95, 154.03],
  ]) {
    disk(lo, 0.99, graphite);
    for (let i = 0; i < segments; i += 4) {
      const brace = (a, b, r = 0.13) => solid.rod(a, b, r, graphite, 5);
      brace(rim(i, lo, 0.96), rim(i, hi, 0.96), 0.19);
      brace(rim(i, lo, 0.96), rim(i + 4, hi, 0.96));
      brace(rim(i, hi, 0.96), rim(i + 4, lo, 0.96));
      brace(rim(i, hi - 0.16, 0.29), rim(i, hi - 0.16, 0.99), 0.23);
      if (i % 16 === 4) {
        brace(rim(i, lo + 0.94, 0.85), rim(i, lo + 0.94, 1), 0.39);
        solid.rod(rim(i, lo + 0.94, 0.997), rim(i, lo + 0.94, 1.027), 0.63, white, 12);
      }
    }
    if (lo === 147) disk(hi, 1, graphite);
  }
  band(149.23, 150.95, 1, white, 1.5);
  band(154.03, height, 1, white, 2);
  // Grating over the open truss. Its parallel bars follow the same skew as the rim.
  for (let i = 0; i < segments; i++) solid.rod(rim(i, height), rim(i + 1, height), 0.109, white, 5);
  for (let j = -30; j <= 30; j++) {
    const u = j / 31,
      v = Math.sqrt(0.98 ** 2 - u * u);
    const [a, b] = oval(u, -v),
      [d, e] = oval(u, v);
    beam([a, height - 0.22, b], [d, height - 0.22, e], 0.156, steel, 4);
    if (j % 4 === 0) {
      const [a, b] = oval(-v, u),
        [d, e] = oval(v, u);
      beam([a, height - 0.44, b], [d, height - 0.44, e], 0.153, graphite, 4);
    }
  }
  // The west roof is a working deck with stepped plant rooms, ducting and walkways.
  for (const [start, end, h] of docomoSite.plant) {
    const v = (start + end) / 2,
      d = end - start;
    box(-21.18, (roof + h) / 2, v, 3.16, h - roof, d, silver);
    box(-21.18, h, v, 3.22, 0.1, d, white);
  }
  for (let i = 0; i < 8; i++) {
    const u = -15.98 + i * 4.76;
    const depth = i < 3 ? 20 : 10.7;
    for (const du of [-1.74, 1.74]) box(u + du, 129.43, -depth / 2 - 3.02, 0.21, 0.41, depth, steel);
    for (let j = 0; j < depth / 3.3; j++) box(u, 129.57, -3.66 - 3.2 * j, 3.7, 0.12, 0.15, silver);
    for (const v of [-6.7, -11.1]) {
      box(u, 129.53, v, 2.87, 0.88, 3.1, 0xaeb6be);
      box(u, 130, v, 2.51, 0.1, 2.75, graphite);
      for (let j = -3; j <= 3; j++) box(u + 0.33 * j, 130.07, v, 0.1, 0.1, 2.74, steel);
    }
  }
  for (const v of [-2.32, -3.04]) beam([-19, 129.65, v], [21.8, 129.65, v], 0.24, silver, 8);
  const mesh = ribs.mesh(new T.MeshLambertMaterial({ vertexColors: true, map: slats, side: T.DoubleSide }));
  mesh.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  finish(mesh);
};
