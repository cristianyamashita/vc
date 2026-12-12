// Midori 1-18-3. The print is recessed behind a tiled lip. Use the same
// atlas as the smaller window decal, but give the fascia its own lighting.
Tokyo.basudevSign = (f, food, bulbs, light) => {
  const { T, Batch } = Tokyo;
  const { box, beam, v3 } = f;
  const panel = new Batch();
  const uv = [],
    surface = [];
  const width = 6.18,
    height = 1.47,
    bottom = 3.783,
    front = 0.532;
  const trim = 0x77777b,
    black = 0x232427;
  box(0, bottom + height / 2, 0.279, width + 0.057, height + 0.06, 0.493, 0x93938f);
  for (const s of [-1, 1]) {
    box(s * (width / 2 + 0.012), bottom + height / 2, front, 0.024, height, 0.059, trim);
    box(s * (width / 2 + 0.004), bottom + height / 2, front + 0.029, 0.009, height, 0.007, 0xe3e4dc);
  }
  box(0, bottom + height + 0.008, front, width + 0.053, 0.021, 0.068, trim);

  // Register the lines of print independently. Keep the flag and triangle
  // intact while fitting the tall, narrower wordmark between the two rules.
  // [atlas x, print x, print x through BASUDEV], in the 1536px artwork.
  const columns = [
    [4, 0, 0],
    [392, 392, 392],
    [428, 426, 459],
    [821, 803, 793],
    [860, 841, 841],
    [1531, 1500, 1500],
  ];
  // [atlas y, print y] measured down from the upper edge.
  const rows = [
    [5, 0],
    [85, 83],
    [88, 86],
    [186, 179],
    [189, 182],
    [258, 249],
    [334, 325],
    [343, 346],
  ];
  function vertex(i, j) {
    const [x, regular, condensed] = columns[i];
    const [y, line] = rows[j];
    const u = (j === 2 || j === 3 ? condensed : regular) / 1536;
    const v = line / 346;
    const end = i === columns.length - 1 ? u - v * 0.03 : u;
    uv.push(x / 1536, 1 - y / 1024);
    surface.push(end, v, 0);
    return v3((end - 0.5) * width, bottom + (1 - v) * height, front);
  }
  for (let j = 1; j < rows.length; j++)
    for (let i = 1; i < columns.length; i++)
      panel.quad(vertex(i - 1, j), vertex(i, j), vertex(i, j - 1), vertex(i - 1, j - 1), 0xffffff);

  // The diagonal ivory keyline stops short of the right-hand aluminium trim.
  function strip(corners, kind) {
    panel.quad(...corners, 0xffffff);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    surface.push(0, 0, kind, 1, 0, kind, 1, 1, kind, 0, 1, kind);
  }
  const rim = (x, y) => v3((x - 0.5) * width, bottom + y * height, front);
  box(0, 3.765, 0.412, 6.229, 0.03, 0.254, black);
  const end = 1500 / 1536;
  strip([rim(end - 0.03, 0), rim(1, 0), rim(1, 1), rim(end, 1)], 1);

  // Five courses of porcelain tiles wrap the projecting canopy. A narrow
  // fluted metal soffit runs back from the leading edge to the transoms.
  box(0, 3.62, -4.95, 6.56, 0.26, 11.1, 0xbdbab1);
  strip([v3(-3.28, 3.49, 0.605), v3(3.28, 3.49, 0.605), v3(3.28, 3.75, 0.605), v3(-3.28, 3.75, 0.605)], 2);
  strip([v3(-3.28, 3.486, 0.08), v3(3.28, 3.486, 0.08), v3(3.28, 3.486, 0.6), v3(-3.28, 3.486, 0.6)], 3);
  box(0, 3.49, 0.59, 6.56, 0.015, 0.04, trim);
  for (const s of [-1, 1]) {
    const edge = f.face(s * 3.285, 0.075, (s * Math.PI) / 2);
    strip([edge.v3(-0.53, 3.49, 0), edge.v3(0.53, 3.49, 0), edge.v3(0.53, 3.75, 0), edge.v3(-0.53, 3.75, 0)], 4);
  }
  // Pivot, socket, ivory reflector and a small luminous lens at each end
  // of the rail and over the sliding door.
  for (const [u, tint] of Tokyo.basudevSpots) {
    const x = u - Math.sign(u) * 0.055;
    box(u, 3.475, 0.43, 0.116, 0.034, 0.144, black);
    beam([u, 3.47, 0.43], [u, 3.383, 0.43], 0.021, trim);
    beam([u, 3.41, 0.44], [x, 3.279, 0.383], 0.041, 0xbfbfba, 12, 1.19);
    beam([x, 3.279, 0.383], [x, 3.234, 0.368], 0.05, 0xece6d6, 12, 1.46);
    bulbs.rod(v3(x, 3.234, 0.368), v3(x, 3.226, 0.366), 0.064, tint, 12);
  }
  // Brushed steel just below the transom catches the three downlights.
  strip([v3(-3.11, 2.383, 0.196), v3(3.11, 2.383, 0.196), v3(3.11, 2.61, 0.196), v3(-3.11, 2.61, 0.196)], 5);
  box(0.07, 2.418, 0.219, 0.275, 0.066, 0.062, 0x232528);
  box(0.07, 2.443, 0.232, 0.29, 0.026, 0.077, 0xb8bcbc);

  const material = new T.MeshLambertMaterial({ map: food, side: T.DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, light.uniforms);
    shader.vertexShader =
      'attribute vec3 surface; varying vec3 finishPoint;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfinishPoint=surface;');
    shader.fragmentShader =
      `
      varying vec3 finishPoint;
      uniform float night, sunset;
      float joints(vec2 grid){
        vec2 rate=max(fwidth(grid),vec2(.001));
        vec2 dist=abs(fract(grid+.5)-.5);
        vec2 lines=1.-smoothstep(vec2(.03,.054)-.55*rate,vec2(.03,.054)+.55*rate,dist);
        lines*=1.-smoothstep(.25,.84,rate);
        return max(lines.x,lines.y);
      }
    ` +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 p=finishPoint.xy;
      float kind=finishPoint.z;
      vec3 ink=texture2D(map,vMapUv).rgb;
      vec3 lamp;
      float evening=clamp(night+.55*sunset,0.,1.);
      if(kind<1.5){
        if(kind>.5) ink=mix(vec3(.59,.002,.006),vec3(.97,.93,.86),1.-smoothstep(.0,.008,p.x*mix(.054,.024,p.y)-.007));
        ink=mix(ink,vec3(dot(ink,vec3(.22,.68,.10))),.16);
        ink.g+=max(0.,ink.r-ink.g)*.069*evening;
        // Warm reflected tungsten, gradually fading towards the top corners.
        float wash=kind<.5 ? .77+.15*p.y+.10*sin(3.14159*p.x) : .83;
        lamp=mix(vec3(.195),vec3(.535,.294,.128)*wash,evening);
      } else if(kind>4.5){
        float view=normalize(vViewPosition).z;
        float x=6.22*(p.x-.5)+view*.34;
        float glint=pow(abs(sin(2.44*x+.51*sin(x*3.4))),26.);
        float striation=fract(sin(floor(p.y*133.)*14.32)*815.);
        ink=vec3(.41,.43,.44)*(.67+.16*striation+.48*glint+.34*p.y);
        lamp=vec3(.145,.168,.18)+.31*evening*glint;
      } else if(abs(kind-3.)<.5){
        float rib=joints(vec2(.5,p.x*217.));
        ink=vec3(.33,.36,.37)*(.35+.6*p.y)*(1.-.96*rib);
        lamp=vec3(.07,.09,.10)+vec3(.27,.38,.51)*evening*(1.-p.x);
      } else {
        vec2 grid=p*vec2(kind>3.5 ? 10. : 64.,5.);
        float variation=fract(sin(dot(floor(grid),vec2(12.7,78.2)))*431.5);
        ink=vec3(.91,.90,.87)*(.89+.11*variation)*(1.-.87*joints(grid));
        lamp=mix(vec3(.13),vec3(.58,.322,.153),evening);
      }
      diffuseColor.rgb=ink*(1.-.65*evening);
      totalEmissiveRadiance+=ink*lamp;
    `,
      );
  };
  const mesh = panel.mesh(material);
  mesh.name = 'BasuDev fascia';
  mesh.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  mesh.geometry.setAttribute('surface', new T.Float32BufferAttribute(surface, 3));
  mesh.castShadow = false;
  return mesh;
};

// Midori 1-18-3. The restaurant is the five-metre annex of the taller block.
Tokyo.basudev = ({ site, label, PI, light, image }) => {
  const { side, tile, bulbs, finish } = site('BasuDev', -382, 898);
  const f = side(-382.96, 897.84, -PI / 2 + 0.075);
  const { box, beam, sign, print } = f;
  const alloy = 0x9c9f9a,
    dark = 0x30373d;
  label('welcome', 240, 272, '#c42c27', (c, t) => {
    t('Namaste Welcome', 120, 24, 'bold 23px Georgia', 'white', 224);
    t('ナマステ ようこそ', 120, 49, '16px sans-serif', '#ffe9c2');
    c.fillStyle = '#f9edca';
    c.beginPath();
    c.ellipse(120, 139, 64, 78, 0, 0, PI * 2);
    c.fill();
    c.strokeStyle = '#b16534';
    c.lineWidth = 2;
    for (const s of [-1, 1]) {
      c.save();
      c.translate(120, 119);
      c.scale(s, 1);
      for (let k = 0; k < 4; k++) {
        c.beginPath();
        c.moveTo(k * 5 + 2, 50);
        c.lineTo(k * 5 + 1, -29 + 7 * k);
        c.quadraticCurveTo(k * 5 + 6, -31 + 7 * k, k * 5 + 7, -7 + 7 * k);
        c.stroke();
      }
      c.beginPath();
      c.moveTo(0, 50);
      c.lineTo(25, 75);
      c.lineTo(42, 45);
      c.lineTo(22, 25);
      c.lineTo(20, -4);
      c.stroke();
      c.restore();
    }
    t('営業時間 11:00 – 23:00', 120, 245, 'bold 18px sans-serif', '#fff');
  });
  label('open', 240, 95, '#ffd96e', (_, t) => t('O·P·E·N', 120, 49, 'bold 46px Georgia', '#241717'));
  label('take', 180, 486, '#b9210d', (_, t) => {
    t('TAKE OUT', 90, 36, 'bold 31px Arial', '#ffed81');
    t('BASUDEV', 90, 460, 'bold 30px Arial', 'white');
  });
  label('will', 175, 496, '#112567', (_, t) => t('WILLCOM', 87, 289, 'italic bold 25px Arial', 'white'));
  const tower = f.face(-3.74, -10.68);
  tower.box(0, 18, -10.17, 13.88, 36, 20.38, 0xc6c7c4, tile);
  for (let i = 0; i < 11; i++) {
    const y = 4.05 + i * 2.85;
    tower.window(-4.97, y, 0, 2.41, 1.62);
    tower.box(3.95, y, 0.1, 3.76, 2.75, 0.34, 0xbdbec1, tile);
    tower.face(6.94, -10.2, PI / 2).window(0, y, 0.013, 14.9, 1.66, 8);
  }
  box(0, 1.93, -5.81, 6.23, 3.84, 9.4, dark);
  box(0, 4.455, -5.23, 6.29, 1.43, 10.57, 0xa2a4a1, tile);
  const fascia = Tokyo.basudevSign(f, image, bulbs, light);
  f.shop(0.11, -0.06, 5.95, 'dining', 'カレー');
  const g = f.face(3.12, -5.35, PI / 2);
  g.box(0, 2, -0.18, 10.68, 3.48, 0.34, 0x565749);
  g.window(0, 1.97, 0.025, 10.59, 3.05, 7, 0x384a4a);
  g.box(0, 1, 0.109, 10.62, 1.34, 0.033, 0x718180);
  g.box(0, 2.58, 0.109, 10.62, 1.08, 0.033, 0x708081);
  for (let k = 0; k <= 7; k++) g.box(-5.3 + k * 1.515, 1.96, 0.14, 0.063, 3.14, 0.07, alloy);
  box(0, 0.206, -0.11, 6.55, 0.16, 2, 0xb2aaa0);
  box(0, 0.304, 0.35, 1.41, 0.052, 0.99, 0xd3ccc4);
  box(0, 0.344, 0.45, 1.02, 0.025, 0.59, 0x282634);
  for (const s of [-1, 1]) box(s * 1.91, 0.296, 0.445, 2.27, 0.057, 0.86, 0x50632e);
  for (const u of [-3.12, -2.73, -0.56, 0.69, 3.1]) {
    box(u, 1.86, 0.023, 0.075, 3.27, 0.154, alloy);
    box(u, 2.91, 0.12, 0.06, 0.84, 0.051, 0xced0cc);
  }
  box(0.14, 2.91, -0.054, 5.98, 0.99, 0.105, 0x374443);
  f.window(0.18, 2.99, 0.04, 5.72, 0.85, 4, 0x637278, alloy, true);
  box(0, 2.503, 0.093, 6.22, 0.24, 0.2, alloy);
  box(0, 2.62, 0.182, 6.21, 0.035, 0.04, 0xf8f4e7);
  box(0, 0.414, 0.047, 6.16, 0.18, 0.133, alloy);
  for (const [u, w] of [
    [-1.65, 2.08],
    [0.066, 1.19],
    [1.88, 2.27],
  ]) {
    f.pane(u, 0.834, 0.063, w, 0.818, 0x829594, true);
    box(u, 1.25, 0.077, w, 0.028, 0.037, alloy);
  }
  box(-3, 1.84, 0.068, 0.397, 3.22, 0.193, 0x11205e);
  sign('will', -3, 1.88, 0.168, 0.39, 2.14);
  box(-0.62, 1.29, 0.112, 0.046, 0.54, 0.078, 0xced3d4);
  sign('open', 0.17, 2.11, 0.112, 0.366, 0.154);
  sign('welcome', 0.17, 1.644, 0.114, 0.585, 0.676);
  print(false, 1.9, 1.77, 0.129, 2.24, 1.23);
  print(false, -1.92, 1.59, 0.112, 0.63, 0.47);
  print(true, -1.37, 1.54, 0.112, 0.363, 0.24);
  for (let i = 0; i < 6; i++)
    box(
      -0.94 + (i % 3) * 0.108,
      1.49 + Math.floor(i / 3) * 0.117,
      0.123,
      0.093,
      0.091,
      0.015,
      i % 2 ? 0xe4dfc2 : 0x83afc4,
    );
  // Freestanding A-board, illuminated takeout sign and terracotta planters.
  for (const d of [-1, 1])
    for (const s of [-1, 1])
      beam([1.34 + s * 0.29, 0.31, 0.52 + d * 0.26], [1.34 + s * 0.27, 1.43, 0.52], 0.022, 0x66371b);
  box(1.34, 1.017, 0.662, 0.671, 0.86, 0.065, 0x613e2d);
  print(false, 1.34, 1.04, 0.702, 0.624, 0.741);
  box(2.31, 0.884, 0.589, 0.378, 1.19, 0.422, 0xbdb9a7);
  sign('take', 2.31, 0.884, 0.807, 0.333, 1.13);
  print(false, 2.31, 0.884, 0.819, 0.318, 0.72);
  for (const u of [1.34, 2.31]) Tokyo.obstacle(f.at(u, 0.62), 0.32);
  for (const u of [1.91, 2.83, 3.21]) {
    beam([u, 0.29, 0.513], [u, 0.62, 0.513], 0.141, 0x95513a, 9, 1.38);
    f.bush(u, 0.513, u > 2.5 ? 1.33 : 0.41, 0.228, 0.613);
  }
  f.rail(-6, 4.66, 4);
  f.rail(2, 4.66, 2);
  for (const u of [-3.45, 3.33]) f.bush(u, 3.52, 2.35, 0.515);
  finish(fascia, [fascia]);
};
