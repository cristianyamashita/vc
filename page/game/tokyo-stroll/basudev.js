// Positions in metres across the soffit, shared with the local light pool.
Tokyo.basudevSpots = [
  [-2.97, 0xc5e6ff],
  [0.36, 0xd3edff],
  [3.01, 0xffdbad],
];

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
