// Taihei 4-1-2. PLATEAU roof edges combine the residential tower and
// street-level retail block. Use the upper roof planes for the two towers.
Tokyo.olinas = ({ site, label, PI, put }) => {
  const { side, tile, bulbs, finish } = site('Olinas', 1230, 300, 700);
  const yaw = 0.067,
    ivory = 0xedeadd,
    gold = 0xd5ad65,
    metal = 0xadafa9,
    coal = 0x4c5659;
  label('olinas', 942, 274, null, (c, t) => {
    c.lineJoin = 'round';
    c.lineWidth = 11;
    c.strokeStyle = '#fff';
    c.fillStyle = '#1186bd';
    c.font = 'bold 239px Arial';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.strokeText('olinas', 471, 127, 909);
    c.fillText('olinas', 471, 127, 909);
    for (const [x, y, r] of [
      [188, 152, 37],
      [613, 149, 28],
    ]) {
      c.beginPath();
      c.arc(x, y, r, 0, PI * 2);
      c.fillStyle = '#ffd367';
      c.fill();
    }
  });
  label('hm', 494, 286, null, (_, t) => t('H&M', 246, 151, 'italic bold 228px cursive', '#e8002b', 488));
  label('toys', 885, 205, '#1452b5', (c, t) => {
    for (let k = 0; k < 20; k++)
      t('★', 10 + ((k * 143) % 856), 20 + (k % 2) * 164, '33px Arial', ['#f7b247', 'white', '#f37650'][k % 3]);
    [...'ToysЯUs'].forEach((l, i) =>
      t(
        l,
        175 + i * 91,
        105,
        '900 123px Arial',
        ['#ff9474', '#efce42', '#b9ec5f', '#ffa3a3', '#fff', '#f16899', '#fff678'][i],
      ),
    );
  });
  label('stores', 730, 441, '#fff9dc', (c, t) => {
    const names = ['YAMADA', 'ニトリ', 'KASUMI', 'Super Sports', 'JINS', 'TOHO CINEMAS'];
    for (let i = 0; i < 6; i++) {
      const x = (i % 2) * 365,
        y = Math.floor(i / 2) * 147;
      c.fillStyle = ['#177fc0', '#00a8a9', '#dc2232', '#004590', '#ed3140', '#1b2130'][i];
      c.fillRect(x + 4, y + 4, 357, 139);
      t(names[i], x + 182, y + 80, 'bold 76px Arial', 'white', 330);
    }
  });
  label('food', 693, 117, '#454337', (_, t) =>
    t('FOOD  SQUARE   フードスクエア', 346, 61, 'bold 43px Arial', '#ffeeca', 658),
  );
  label('park', 672, 144, '#285446', (_, t) =>
    t('錦糸公園   KINSHI PARK', 336, 77, 'bold 56px sans-serif', '#eeeedd', 624),
  );
  // Office tower. Alternating spandrels and an uninterrupted southwest glass corner.
  const office = side(1199.3, 247.4, yaw);
  office.box(0, 68, 0, 46, 136, 51, ivory, tile);
  for (let k = 0; k < 4; k++) {
    const w = k % 2 ? 51 : 46;
    const a = office.face(0, 0, (k * PI) / 2).face(0, k % 2 ? 23 : 25.5);
    for (let j = 0; j < 30; j++) {
      const y = 8.7 + j * 4.12;
      const n = k === 0 ? 7 : 11;
      const span = k === 0 ? 28.5 : w - 1;
      for (let i = 0; i < n; i++) {
        const u = w / 2 - 0.5 - ((i + 0.5) * span) / n;
        a.pane(u, y, 0.06, span / n - 0.83, 2.7, 0x7893a2);
        a.box(u, y - 1.38, 0.157, span / n - 0.71, 0.12, 0.32, metal);
      }
      if (k === 0) {
        a.pane(-14.1, y, 0.11, 17.3, 3.38, 0x8caebe);
        a.box(-14.1, y + 1.59, 0.19, 17.42, 0.87, 0.4, 0xcbd5d8);
      }
    }
    for (let i = 0; i <= 12; i++) {
      const u = w * (i / 12 - 0.5);
      a.box(u, 71, 0.155, 0.193, 132, 0.35, ivory);
      a.box(u, 135.12, 0.62, 0.17, 4.51, 1.43, ivory);
    }
    a.box(0, 137.31, 0.68, w + 0.82, 0.23, 2.78, metal);
    a.box(0, 10, 1, w + 7.6, 0.61, 6.74, ivory);
    for (let u = -w / 2 + 1; u < w / 2; u += 6.5) a.box(u, 5, 1.88, 0.75, 10, 0.79, ivory);
  }
  // Brillia Tower. Deep stacked balconies, white ribs and glazed corner bays.
  const tower = side(1277.6, 285.7, yaw);
  tower.box(0, 77.5, 0, 50.8, 155, 43.7, 0x777a7a);
  tower.box(0, 156.9, 0, 41, 4.5, 34, 0x959895);
  for (let k = 0; k < 4; k++) {
    const w = k % 2 ? 43.7 : 50.8;
    const a = tower.face(0, 0, (k * PI) / 2).face(0, k % 2 ? 25.4 : 21.85);
    for (let i = 0; i < 40; i++) {
      const y = 20.8 + 3.35 * i;
      a.pane(0, y + 1.42, 0.08, w - 0.26, 2.78, 0x475462);
      a.box(0, y, 1.19, w + 0.9, 0.23, 2.55, ivory);
      a.box(0, y + 0.47, 2.36, w + 0.68, 0.72, 0.189, 0xa5a9aa);
      a.box(0, y + 0.94, 2.36, w + 0.74, 0.073, 0.24, coal);
      for (let j = 0; j < 11; j++) {
        const u = ((j - 5) * w) / 11;
        a.pane(u, y + 1.76, 0.2, 2.98, 1.79, 0x405063);
      }
      for (const s of [-1, 1]) {
        a.pane(s * (w / 2 - 1.85), y + 1.82, 2.54, 4.1, 2.64, 0x8a9ea7);
        a.box(s * (w / 2 - 1.85), y + 0.32, 2.54, 4.36, 0.73, 0.48, ivory);
      }
    }
    for (let j = 0; j <= 10; j++) a.box((j / 10 - 0.5) * (w - 7.4), 87.74, 1.71, 0.49, 134.9, 2.08, ivory);
    a.box(0, 154.71, 1.09, w + 0.55, 0.94, 3.21, ivory);
  }
  function curtain(f, w, h, cols, rows, shops = false) {
    f.box(0, h / 2, -0.36, w, h, 0.61, 0x4f5e68);
    for (let j = 0; j < rows; j++) {
      const y = (h / rows) * (j + 0.5);
      for (let i = 0; i < cols; i++) {
        f.pane(
          w * ((i + 0.5) / cols - 0.5),
          y,
          0.006,
          w / cols - 0.08,
          h / rows - 0.09,
          j === 0 ? 0xadc6c8 : 0x79939e,
        );
      }
      f.box(0, y - (0.5 * h) / rows, 0.092, w, 0.169, 0.245, ivory);
      f.box(0, y + (0.31 * h) / rows, 0.05, w, 0.085, 0.161, metal);
    }
    for (let i = 0; i <= cols; i++) f.box(w * (i / cols - 0.5), h / 2, 0.116, 0.121, h, 0.286, metal);
    if (shops)
      for (let i = 0; i < 4; i++) f.shop(((i - 1.5) * w) / 4, 0.04, w / 4 - 0.16, i === 0 ? 'coffee' : 'shop');
  }
  const m = side(1214, 306.45, yaw);
  const { box, sign } = m;
  box(0, 12, -15.77, 64.1, 24, 30.28, ivory, tile);
  curtain(m, 64, 23.78, 32, 5, true);
  curtain(m.face(-32.1, -15.7, -PI / 2), 31.4, 23.92, 16, 5, true);
  box(-13, 6.44, 0.29, 38.1, 2.5, 0.36, 0xdce2dd);
  box(-15.2, 17.15, 0.68, 33.5, 0.65, 1.39, gold);
  box(-15.2, 23.94, 1.01, 33.5, 0.74, 2.64, gold);
  for (const x of [-31.82, 0.89]) box(x, 20.27, 1.2, 0.82, 7.42, 2.57, gold);
  box(-7, 13.28, 0.61, 19.65, 1.82, 0.38, coal);
  sign('food', -7, 13.28, 0.818, 18.98, 1.53);
  sign('toys', -16, 9.34, 0.228, 30.81, 3.49);
  m.face(-32.1, -15.7, -PI / 2).sign('toys', 0, 9.34, 0.27, 29.1, 3.4);
  // Projecting, angled golden frame around the glass atrium.
  const door = m.face(5.42, 3.33, -0.32);
  curtain(door, 18.4, 26.83, 9, 6, true);
  for (const s of [-1, 1]) door.box(s * 9.2, 13.43, 0.46, 0.71, 26.88, 1.28, gold);
  door.box(0, 26.67, 0.46, 19.05, 0.81, 1.28, gold);
  door.box(0, 5.06, 1, 18.4, 0.38, 2.74, ivory);
  door.sign('hm', 0, 22.17, 0.44, 7.36, 4.12);
  door.sign('olinas', 0, 28.45, 0.47, 14.32, 4.39);
  door.sign('stores', 0, 12.52, 0.45, 13.42, 7.3);
  for (const u of [-7, -4, 0, 4, 7]) door.box(u, 2.49, 0.47, 0.39, 5, 0.51, ivory);
  for (let i = 0; i < 12; i++) door.box(i * 1.46 - 8, 4.84, 1.76, 0.74, 0.05, 0.23, 0xffecd1, bulbs);
  box(16.08, 17.9, 1.51, 9.9, 4.68, 3.8, gold);
  box(20.56, 9.15, 2.66, 0.94, 18.1, 1.63, gold);
  box(26.5, 8.29, 3.4, 6.61, 10.19, 0.84, ivory);
  sign('olinas', 26.5, 12.1, 3.84, 6, 1.81);
  sign('stores', 26.5, 8.71, 3.84, 6.22, 4.9);
  // East and north wings.
  for (const [x, z, w, d, h] of [
    [1368, 273, 92, 66, 45.6],
    [1261, 236, 70, 39, 37.7],
    [1278, 286, 56, 52, 23],
  ]) {
    const wing = side(x, z, yaw);
    wing.box(0, h / 2, 0, w, h, d, 0xb5b3af, tile);
    for (let j = 0; j < 4; j++) {
      const width = j % 2 ? d : w;
      const facade = wing.face(0, 0, (j * PI) / 2).face(0, j % 2 ? w / 2 : d / 2);
      curtain(facade, width, 13.1, Math.ceil(width / 3.6), 3, true);
      for (const y of [13.1, h - 2, h]) facade.box(0, y, 0.26, width, 0.6, 0.78, ivory);
      if (j === 0 || j === 2) facade.sign('olinas', 0, h - 8, 0.12, 22, 6.5);
    }
  }
  // Continuous plaza along the south frontage, then the north end of Kinshi Park.
  const p = side(1184, 352, yaw);
  for (let i = 0; i < 7; i++) m.tree(-37.3, -27 + i * 5.6, 1.48);
  for (let i = 0; i < 8; i++) {
    const u = i * 11 - 26;
    if (Math.abs(u) < 14) continue;
    m.tree(u, 20, 1.41);
    box(u, 0.402, 20, 3.74, 0.49, 1.42, 0xc7b3a3, tile);
    for (let j = -1; j <= 1; j++) m.bush(u + j * 1.08, 20, 0.64, 0.68, 0.62);
  }
  for (let j = 0; j < 3; j++) m.rail(-34 + j * 25, 23, 16);
  for (let i = 0; i < 4; i++) {
    const u = i * 10 - 5;
    p.tree(u, 5, 1.56);
    p.box(u, 0.31, 5, 6.87, 0.33, 1.76, 0x9d9283);
    for (let j = 0; j < 7; j++) p.bush(u - 3 + j, 5, 0.76, 0.72, 0.48);
    p.rail(u - 3, 1.8, 6);
    for (let k = -2; k <= 2; k++) p.box(u, 0.58, 8 + k * 0.117, 2.8, 0.064, 0.101, 0x935d37);
    for (const s of [-1, 1]) p.box(u + s, 0.32, 8, 0.18, 0.48, 0.53, coal);
  }
  p.box(0, 1, 1.86, 4, 1.36, 0.41, 0x999487, tile);
  p.face(0, 1.86, PI).sign('park', 0, 1.03, 0.219, 3.81, 0.85);
  for (const u of [-10, 11, 33]) {
    p.beam([u, 0.12, 1], [u, 7, 1], 0.085, coal);
    p.box(u, 7, 1, 0.79, 0.15, 0.79, coal);
    p.box(u, 6.89, 1, 0.68, 0.076, 0.68, 0xffe1a4, bulbs);
    const point = p.at(u, 1);
    put(point, 'trees', { ...p.at(u, 13), size: 1.55 });
    Tokyo.obstacle(point, 0.11);
  }
  finish();
};

// Kinshi Park. Orient the courts along the mapped paths. Keep the open lawn
// and the plaza at the circular pool clear of the generated woodland.
Tokyo.kinshi = ({ site, PI }, light) => {
  const { vec, T, sin, cos, random } = Tokyo;
  const { side, finish } = site('Kinshi Park', 1274.55, 497.35, 434);
  const courts = [
    [1295, 371],
    [1310, 370],
    [1297, 409],
    [1313, 408],
  ];
  for (const [x, z] of courts) {
    const f = side(x, z, 0.067);
    f.box(0, 0.157, 0, 14, 0.036, 33, 0x558e77);
    f.box(0, 0.18, 0, 10.97, 0.019, 23.78, 0x508b9a);
    for (const s of [-1, 1]) {
      for (const u of [4.12, 5.48]) f.box(u * s, 0.194, 0, 0.064, 0.012, 23.78, 0xfff9dc);
      f.box(0, 0.194, 11.87 * s, 11, 0.012, 0.075, 0xfff9dc);
      f.box(0, 0.194, 6.4 * s, 8.22, 0.012, 0.067, 0xfff9dc);
      f.beam([s * 5.78, 0.18, 0], [s * 5.78, 1.27, 0], 0.046, 0xededeb);
    }
    f.box(0, 0.194, 0, 0.064, 0.012, 12.8, 0xfff9dc);
    for (let k = 0; k <= 14; k++) f.box(0, 0.22 + 0.069 * k, 0, 11.6, 0.021, 0.024, 0x324341);
    for (let k = -37; k <= 37; k++) f.box(k * 0.15, 0.706, 0, 0.019, 0.95, 0.023, 0x304542);
    f.box(0, 1.228, 0, 11.6, 0.074, 0.047, 0xffffff);
    for (let j = -5; j <= 5; j++) Tokyo.obstacle(f.at(j, 0), 0.34);
  }
  const park = side(1274.55, 497.35, 0);
  const circle = (r, t, y) => [r * cos(t), y, r * sin(t)];
  const rand = random(9391);
  for (let i = 0; i < 21; i++) {
    const u = (i * PI) / 10.5;
    const r = 34 + rand() * 7;
    park.tree(r * cos(u), r * sin(u), 1.34 + rand() * 0.5);
  }
  for (let i = 0; i < 10; i++) park.tree(24 + i * 10, -59, 1.58 + rand() * 0.42);
  // Low perimeter around the ball field east of the fountain.
  const field = side(1363.6, 477.9, 0.067);
  field.box(0, 0.16, 0, 111, 0.046, 81, 0x799957);
  for (let i = 0; i < 4; i++) {
    const face = field.face(0, 0, (i * PI) / 2);
    const w = i % 2 ? 81 : 111,
      v = i % 2 ? 55.5 : 40.5;
    for (let j = 0; j <= 12; j++) {
      const u = w * (j / 12 - 0.5);
      face.beam([u, 0.18, v], [u, 6.2, v], 0.067, 0x42624a);
    }
    for (let j = 0; j < 6; j++) face.box(0, 1.2 * j + 0.17, v, w, 0.015, 0.024, 0x596655);
  }
  for (let j = 0; j < 72; j++) {
    const a = (PI * j) / 36;
    park.face(0, 0, a).box(0, 0.255, 5.36, 0.48, 0.32, 0.38, 0xb8a694);
    if (j % 9 === 0) {
      const bed = park.face(0, 0, a);
      bed.box(0, 0.27, 11.2, 3, 0.294, 1.35, 0x8e836e);
      for (let k = 0; k < 50; k++) {
        const u = rand() * 2.9 - 1.45,
          v = rand() * 1.16 + 10.62,
          h = 0.6 + rand() * 0.2;
        bed.beam([u, 0.4, v], [u, h, v], 0.025, 0x398339, 4);
        bed.beam([u, h, v], [u, h + 0.06, v], 0.111, [0xffca52, 0xeb604f, 0xfff6dd][k % 3], 5);
      }
    }
    if (j % 12 === 0) {
      const f = park.face(0, 0, a + 0.21);
      f.box(0, 0.358, 8.6, 2.45, 0.38, 0.7, 0xa69f93);
      for (let j = 0; j < 6; j++) f.box(0, 0.6, 8.345 + 0.112 * j, 2.6, 0.082, 0.09, 0x895836);
      for (const s of [-1, 1]) Tokyo.obstacle(f.at(0.66 * s, 8.6), 0.57);
    }
  }
  for (let i = 0; i < 7; i++) {
    const u = (i * 2 * PI) / 7;
    park.beam(circle(0.93, u, 0.055), circle(0.93, u, 0.29), 0.134, 0x67686a);
  }
  // Water droplets follow parabolic arcs. Their phases use the game clock.
  const geometry = new T.BufferGeometry(),
    seeds = [];
  for (let i = 0; i < 2300; i++) {
    const a = ((i % 7) * PI * 2) / 7;
    seeds.push(a + (rand() - 0.5) * 0.14, rand(), rand());
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(seeds, 3));
  const water = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: light.uniforms,
    vertexShader: `
      uniform float clock,night,snow;
      varying float alpha;
      void main(){
        float t=fract(position.y+clock*.71);
        float h=(2.3+.52*sin(clock*1.7+position.x)+.56*position.z);
        float r=.93+t*(2.78+.36*position.z);
        vec3 p=vec3(cos(position.x)*r,.26+h*4.*t*(1.-t),sin(position.x)*r);
        vec4 q=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*q;
        gl_PointSize=clamp(43./max(1.,-q.z),1.,6.);
        alpha=(.55-.42*night)*(1.-snow)*(1.-smoothstep(38.,88.,-q.z));
      }`,
    fragmentShader: `
      varying float alpha;
      void main(){
        gl_FragColor=vec4(.58,.84,.98,alpha*(1.-smoothstep(.22,.51,length(gl_PointCoord-.5))));
        #include <colorspace_fragment>
      }`,
  });
  const jets = new T.Points(geometry, water);
  jets.position.set(1274.55, 0, 497.35);
  finish(jets);
};
