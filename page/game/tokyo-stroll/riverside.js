// East bank of the Sumida by Kuramaebashi. Each cross section gives
// distance along the riverside road, position of the low parapet, and
// position of the higher flood wall. The towpath runs behind the wall.
Tokyo.riverside = ({ site, light, PI }) => {
  const { T, Batch, bridge, vec, distance } = Tokyo;
  const { side, finish, rng } = site('Yokoami river wall', -697, 264, 587);
  const { point } = bridge;
  const concrete = new Batch();
  const blue = 0x468ac5,
    cap = 0x76b5dc,
    grey = 0xb2b2af;
  const north = [
    [-157, -13.83, -27.8],
    [-113, -5.24, -23.47],
    [-91, -4.33, -20.22],
    [-72, -4.76, -19.36],
    [-52, -5.49, -18.89],
    [-33, -5.71, -18.26],
    [-11.62, -5.83, -18.11],
  ];
  const south = [
    [11.62, -5.83, -18.12],
    [56, -5.43, -18.39],
    [105, -5.08, -18.73],
    [143, -4.91, -19.26],
  ];
  // The local x-axis runs along the panels, z points out to the street.
  function face(a, b) {
    return side(a.x, a.z, Math.atan2(a.z - b.z, b.x - a.x));
  }
  function panel(a, b, base, top, col) {
    const f = face(b, a),
      w = distance(a, b);
    f.box(w / 2, (base + top) / 2, 0, w + 0.04, top - base, 0.34, col, concrete);
    f.box(w / 2, top + 0.037, 0, w + 0.048, 0.081, 0.423, grey, concrete);
    const count = Math.ceil(w / 3.15),
      step = w / count;
    for (let j = 0; j < count; j++) f.box(j * step, (base + top) / 2, 0.173, 0.026, top - base, 0.018, 0x5d6365);
    f.footprint(w / 2, 0, w, 0.348, top);
    return { f, w, count, step };
  }
  const spans = [];
  function railing(a, b) {
    const { f, w, count, step } = panel(a, b, 0.038, 0.773, 0x666a67);
    spans.push([a, b]);
    f.box(w / 2, 0.194, 0.173, w, 0.165, 0.014, 0x444d49, concrete);
    for (const y of [0.946, 1.685]) f.box(w / 2, y, 0, w + 0.037, 0.057, 0.061, blue);
    for (let j = 0; j <= count; j++) {
      f.box(j * step, 1.272, 0, 0.064, 0.864, 0.077, blue);
      f.box(j * step, 0.859, 0, 0.127, 0.036, 0.159, 0x638491);
      if (j === count) break;
      for (let k = 1; k < 18; k++) f.box((j + k / 18) * step, 1.317, 0, 0.022, 0.755, 0.027, blue);
    }
  }
  const stones = [0x868786, 0xa8a6a2, 0x6d6e70, 0x898b8c, 0x535655];
  const attr = new T.IcosahedronGeometry(1, 0);
  attr.setIndex(Array.from({ length: attr.attributes.position.count }, (_, i) => i));
  const q = new T.Quaternion();
  // Bake low, irregular riprap along the top of the embankment.
  for (const sections of [north, south]) {
    for (let j = 1; j < sections.length; j++) {
      const [v0, a0, b0] = sections[j - 1],
        [v1, a1, b1] = sections[j];
      const a = point(a0, v0),
        b = point(a1, v1),
        c = point(b0, v0),
        d = point(b1, v1);
      railing(a, b);
      const { f, w } = panel(c, d, 0.08, 3.32, 0xc4c2bc);
      f.box(w / 2, 3.085, 0.183, w, 0.062, 0.042, 0x5b605d);
      f.box(w / 2, 1.14, 0.185, w, 0.43, 0.055, 0x92948b, concrete);
      // The service path and sloping bank meet the bridge abutments.
      const p = (a, y) => vec(a.x, y, a.z);
      concrete.quad(p(a, 0.171), p(b, 0.171), p(d, 0.171), p(c, 0.171), 0x81837d);
      const slope = (u, v) => f.v3(u, 1.53 - v * 0.225, v);
      concrete.quad(slope(0, 0), slope(w, 0), slope(w, 6), slope(0, 6), 0x999992);
      f.footprint(w / 2, 2.87, w, 5.84, 1.54);
      for (let i = 0.11; i < w; i += 0.349 + rng() * 0.29) {
        const v = 0.19 + rng() * 0.81;
        q.setFromEuler(new T.Euler(rng(), rng() * PI, rng()));
        const s = 0.139 + rng() * 0.171;
        concrete.add(attr, slope(i, v), vec(s, s * 0.727, s), q, stones[Math.floor(rng() * stones.length)]);
      }
      if (w > 15) {
        const u = w * 0.612;
        f.box(u, 1.977, 0.198, 0.491, 0.624, 0.067, 0x3a4043);
        for (let k = 0; k < 6; k++) f.box(u, 1.71 + 0.099 * k, 0.234, 0.498, 0.022, 0.025, 0x777d78);
      }
      // Pale turquoise guard pipe along the maintenance lane.
      for (const h of [0.32, 0.912]) f.box(w / 2, h, 6.2, w, 0.054, 0.059, cap);
      for (let u = 0; u < w; u += 1.69) f.box(u, 0.526, 6.2, 0.064, 0.827, 0.06, cap);
    }
  }
  attr.dispose();
  Tokyo.riverWalls = spans;
  // Crossheads support both expressway decks. Keep a clear span over
  // the 315 and leave the route on the upper deck independent.
  for (const [u, v] of [
    [-19.09, -142],
    [-14.33, -105],
    [-12.46, -70],
    [-11.56, -30],
    [-11.69, 31],
    [-11.83, 72],
    [-11.97, 111],
  ]) {
    const p = point(u, v),
      pier = side(p.x, p.z, -0.44);
    const { box, beam } = pier;
    box(0, 1.057, 0, 3.65, 1.941, 2.94, 0xaaa599, concrete);
    box(0, 4.879, 0, 2.732, 5.886, 2.214, 0xc2beb3, concrete);
    box(0, 8.854, 0, 15.918, 1.44, 2.364, 0xc6c2b7, concrete);
    pier.footprint(0, 0, 3.65, 2.94, 9.54);
    for (const s of [-1, 1]) {
      for (const z of [-1.17, 1.17]) {
        concrete.quad(
          pier.v3(0, 6.36, z),
          pier.v3(s * 1.36, 6.36, z),
          pier.v3(s * 7.96, 8.17, z),
          pier.v3(0, 8.17, z),
          0xc6c1b6,
        );
        beam([s * 0.94, 6.79, z * 1.069], [s * 7.08, 8.459, z * 1.069], 0.071, 0x777c79);
        beam([s * 7.08, 8.459, z * 1.069], [s * 7.08, 9.907, z * 1.069], 0.072, 0x757b7b);
      }
      concrete.quad(
        pier.v3(s * 1.36, 6.36, -1.17),
        pier.v3(s * 7.96, 8.17, -1.17),
        pier.v3(s * 7.96, 8.17, 1.17),
        pier.v3(s * 1.36, 6.36, 1.17),
        0x9c9a93,
      );
      for (const x of [1.49, 4.5, 6.9]) {
        box(x * s, 9.791, 0, 1.32, 0.498, 1.629, 0x656965);
        for (let k = 0; k < 6; k++) box(x * s - 0.55 + 0.212 * k, 9.586, -0.891, 0.051, 0.681, 0.081, 0x9d9e98);
      }
      beam([0, 2.06, s * 1.266], [0, 6.51, s * 1.266], 0.109, 0x737976);
      beam([0, 6.51, s * 1.266], [s * 0.94, 6.79, s * 1.266], 0.091, 0x737976);
      for (let h = 2.4; h < 6.64; h += 1.153) box(0, h, s * 1.27, 0.347, 0.035, 0.25, 0x535755);
    }
  }
  const anchor = point(0, 0),
    base = side(anchor.x, anchor.z, -0.44);
  // Stairs from the maintenance side to the west end of the bridge parapet.
  for (const s of [-1, 1]) {
    const stairs = base.face(-7.415, 11.6 * s, 0);
    for (let i = 0; i < 23; i++) {
      const h = ((3.956 - bridge.dip) * (23 - i)) / 23;
      stairs.box(0, h / 2, s * (0.19 + i * 0.294), 2.25, h, 0.305, 0xb5b2a6, concrete);
    }
    stairs.footprint(0, s * 3.49, 2.27, 6.81, 4);
    for (const x of [-1.16, 1.16]) {
      stairs.beam([x, 4.93, 0], [x, 1.16, s * 6.857], 0.05, 0x8c969a);
      for (let j = 0; j < 6; j++)
        stairs.box(x, 4.4 - j * 0.73, s * (0.17 + 1.29 * j), 0.079, 1.039, 0.071, 0x848d8f);
    }
  }
  // Continuous centre stripe between the two neighbouring junctions.
  const marks = [
    [-86, 2.017],
    [-12.43, -0.05],
    [86, 0.61],
  ];
  for (let j = 1; j < marks.length; j++) {
    const [v0, u0] = marks[j - 1],
      [v1, u1] = marks[j];
    const a = point(u0, v0),
      b = point(u1, v1),
      w = distance(a, b);
    const line = face(a, b);
    const n = Math.ceil(w / 2);
    for (let i = 0; i < n; i++)
      line.box((w * (i + 0.5)) / n, 0.016, 0, w / n + 0.004, 0.014, 0.116, 0xe6a344);
  }
  const stone = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true });
  stone.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, light.uniforms, { aggregate: { value: light.concrete.map } });
    s.vertexShader =
      'varying vec3 local; varying float vertical;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlocal=position;vertical=abs(normal.y);',
      );
    s.fragmentShader =
      'varying vec3 local; varying float vertical;uniform float rain;uniform sampler2D aggregate;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
     #include <color_fragment>
     vec2 wall=vec2(dot(local.xz,vec2(-.426,.905)),local.y);
     vec2 uv=vertical>.62 ? local.xz : wall;
     float grain=texture2D(aggregate,uv*.431).r;
     float runoff=texture2D(aggregate,uv*vec2(.82,.081)).g;
     float damp=1.-smoothstep(.14,.72,local.y);
     diffuseColor.rgb*=clamp(.412+1.49*grain+1.32*runoff,.5,1.27)*(1.-.39*damp-.16*rain);
   `,
      );
  };
  light.snowpack.cover(stone, 'vertical * (local.y < .06 ? .55 : 1.)');
  Tokyo.terrain.conform(finish(concrete.mesh(stone)));
};
