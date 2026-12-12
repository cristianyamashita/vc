// Only the renderer needs Three.js. All geometry and surface detail is local.
function createOcean(canvas, T, surfaces) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(46, 1, 0.08, 120);
  const clock = { value: 0 };
  const { materials, sky, floor, paint } = oceanMaterials(T, scene, renderer, surfaces, clock);
  const fx = oceanEffects(T, scene);
  const light = new T.DirectionalLight(0xe0f8ff, 2.85);
  light.position.set(-11, 15, -9);
  light.castShadow = true;
  Object.assign(light.shadow.camera, { left: -17, right: 17, top: 16, bottom: -16, near: 0.5, far: 53 });
  const shadowSize = matchMedia('(pointer:coarse)').matches ? 1024 : 2048;
  light.shadow.mapSize.set(shadowSize, shadowSize);
  light.shadow.bias = -0.00045;
  light.shadow.normalBias = 0.026;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const rim = new T.DirectionalLight(0x80dbff, 0.64);
  rim.position.set(5, 5, 15);
  scene.add(light, rim, new T.HemisphereLight(0x98ccef, 0x516980, 0.58));
  const torch = new T.PointLight(0x62faff, 4, 3);
  scene.add(torch);
  const flare = new T.PointLight(0xff5f2d, 0, 5);
  scene.add(flare);
  const lamps = [
    [-8, -5.8],
    [8, -5.8],
    [-9, 5.5],
    [9, 5.5],
  ].map(([x, z], i) => {
    const lamp = new T.PointLight(i % 2 ? 0xff9851 : 0x6cdeff, 42, 8);
    lamp.position.set(x, 2.7, z);
    scene.add(lamp);
    return lamp;
  });
  const pi = Math.PI,
    tau = pi * 2;
  const vec = new T.Vector3(),
    dummy = new T.Object3D(),
    color = new T.Color();
  const shapes = {
    ...oceanShapes(T),
    box: new T.BoxGeometry(),
    orb: new T.SphereGeometry(0.5, 16, 10),
    tube: new T.CylinderGeometry(0.5, 0.5, 1, 16),
    tip: new T.ConeGeometry(0.5, 1, 8),
    hoop: new T.TorusGeometry(0.5, 0.03, 6, 32),
  };
  // Batch mechanical parts by primitive and material, including moving parts.
  function batch(permanent, remote = false) {
    const pool = new Map();
    function add(shape, paint, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, glow = false) {
      const finish = glow === true ? 'glow' : glow || (remote ? 'distant' : 'metal');
      const key = shape + finish;
      let mesh = pool.get(key);
      if (!mesh) {
        mesh = new T.InstancedMesh(shapes[shape], materials[finish], remote ? 1200 : permanent ? 720 : 512);
        mesh.count = 0;
        mesh.frustumCulled = false;
        mesh.castShadow = !remote && finish !== 'glow' && finish !== 'label';
        mesh.receiveShadow = mesh.castShadow;
        if (!permanent) mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        scene.add(mesh);
        pool.set(key, mesh);
      }
      if (mesh.count >= mesh.instanceMatrix.count) return;
      dummy.position.set(x, y, z);
      dummy.rotation.set(rx, ry, rz, 'YXZ');
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      mesh.setMatrixAt(mesh.count, dummy.matrix);
      mesh.setColorAt(mesh.count++, color.set(paint));
    }
    function reset() {
      for (const m of pool.values()) m.count = 0;
    }
    function finish() {
      for (const m of pool.values()) {
        if (!m.count) continue;
        // Update the used part of each instance buffer on active frames.
        m.instanceMatrix.addUpdateRange(0, 16 * m.count);
        m.instanceColor.addUpdateRange(0, 3 * m.count);
        m.instanceMatrix.needsUpdate = true;
        m.instanceColor.needsUpdate = true;
      }
    }
    function beam(paint, x, y, z, X, Y, Z, width, glow = false) {
      const dx = X - x,
        dy = Y - y,
        dz = Z - z;
      const len = Math.hypot(dx, dy, dz);
      add(
        'box',
        paint,
        (x + X) / 2,
        (y + Y) / 2,
        (z + Z) / 2,
        width,
        width,
        len,
        -Math.atan2(dy, Math.hypot(dx, dz)),
        Math.atan2(dx, dz),
        0,
        glow
      );
    }
    // Local frame for an articulated model facing towards -Z.
    function rig(x, y, z, yaw, scale = 1) {
      const c = Math.cos(yaw),
        s = Math.sin(yaw);
      return (shape, paint, u, v, w, a, b, d, rx = 0, ry = 0, rz = 0, glow = false) => {
        add(
          shape,
          paint,
          x + (u * c - w * s) * scale,
          y + v * scale,
          z + (u * s + w * c) * scale,
          a * scale,
          b * scale,
          d * scale,
          rx,
          ry - yaw,
          rz,
          glow
        );
      };
    }
    return { add, beam, rig, reset, finish };
  }
  const station = batch(true),
    dynamic = batch(false),
    seaLife = batch(false, true),
    horizon = batch(true, true);
  const actors = oceanModels(dynamic, fx);
  const navy = 0x102334,
    iron = 0x314454,
    silver = 0xacc3c5,
    white = 0xfffbee,
    yellow = 0xffb916,
    aqua = 0x36fff6,
    red = 0xff3348,
    coral = 0xf4512a;
  const palette = [
    ['#087890', '#013750', '#60d7ee', '#245568', '#65edef'],
    ['#13607b', '#031f3f', '#35b9d0', '#28526e', '#82dcff'],
    ['#065964', '#002c42', '#60c0ab', '#226267', '#78ffc9'],
    ['#295269', '#10213c', '#87bfd1', '#60464b', '#ff9961'],
    ['#2a416a', '#071632', '#749dd4', '#353f69', '#b8abff'],
    ['#393667', '#110f32', '#9784c3', '#423e60', '#ff83d3'],
    ['#1d3950', '#061425', '#7994ab', '#573f46', '#ff6454'],
  ];
  function randomizer(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  const deck = new T.Mesh(new T.PlaneGeometry(24, 16), floor);
  deck.rotation.x = -pi / 2;
  deck.receiveShadow = true;
  scene.add(deck);

  // Soft sun shafts and refracted highlights, anchored in world space.
  const ocean = new T.Mesh(
    new T.SphereGeometry(96, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        city: { value: sky },
        tint: { value: new T.Color() },
        time: clock,
        deep: { value: new T.Color() },
        surface: { value: new T.Color() },
      },
      vertexShader:
        'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform vec3 deep,surface,tint;uniform float time; uniform sampler2D city;
      void main(){
        vec3 d=normalize(v);
        float u=atan(d.x,-d.z)/3.14159265;
        float vSky=.44+asin(clamp(d.y,-1.,1.))*.79;
        vec2 coord=vec2(.5+1.3*u,vSky);
        vec3 backdrop=texture2D(city,coord).rgb;
        backdrop=mix(backdrop,deep,smoothstep(.86,1.,abs(u)));
        float beam=.5+.5*cos(36.*d.x-18.*d.y+sin(9.*d.z+time*.21));
        vec3 c=mix(deep,backdrop*tint,smoothstep(-.24,.18,vSky));
        c=mix(c,surface,smoothstep(.91,1.18,vSky));
        c+=surface*.05*beam*beam*smoothstep(.45,.9,vSky);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    })
  );
  ocean.renderOrder = -2;
  scene.add(ocean);
  const random = randomizer(1928);
  const dust = new T.BufferGeometry();
  const motes = [];
  for (let i = 0; i < 900; i++) motes.push(random() * 58 - 29, random() * 42 - 19, random() * 50 - 25);
  dust.setAttribute('position', new T.Float32BufferAttribute(motes, 3));
  const air = new T.Points(
    dust,
    new T.PointsMaterial({ color: 0x9dfffc, size: 0.055, transparent: true, opacity: 0.62, depthWrite: false })
  );
  scene.add(air);

  function cargo(g, accent) {
    for (const [i, { x, z, w, d }] of g.boxes.entries()) {
      const m = station.rig(x, 0, z, 0);
      const consoleBox = i % 3 === 0;
      const casing = consoleBox ? 0x566470 : 0xc4692e;
      m('plate', navy, 0, 0.78, 0, w, 1.54, d);
      m('plate', casing, 0, 0.823, 0, w - 0.105, 1.506, d + 0.011, 0, 0, 0, 'enamel');
      for (const y of [0.13, 1.463]) {
        m('plate', iron, 0, y, 0, w + 0.018, 0.172, d + 0.044);
        m('plate', 0x101821, 0, y + 0.064, 0, w + 0.052, 0.058, d + 0.049);
      }
      m('plate', navy, 0, 1.546, 0, w - 0.13, 0.096, d - 0.152);
      m('plate', casing, 0, 1.602, 0, w - 0.23, 0.077, d - 0.28, 0, 0, 0, 'enamel');
      for (const s of [-1, 1]) {
        const u = s * (w / 2 - 0.159);
        m('plate', iron, u, 0.838, 0, 0.176, 1.683, d + 0.068);
        m('plate', navy, u, 0.82, 0, 0.078, 1.716, d + 0.091);
        for (const k of [-1, 1]) {
          m('plate', 0x697179, u, 1.597, k * (d / 2 - 0.112), 0.225, 0.192, 0.337);
          m('joint', navy, u, 1.699, k * (d / 2 - 0.112), 0.091, 0.023, 0.091);
          m('plate', 0x18232c, u, 0.89, k * (d / 2 + 0.05), 0.217, 0.484, 0.084);
          m('plate', 0x838b93, u, 0.88, k * (d / 2 + 0.097), 0.14, 0.199, 0.044, 0, 0, 0, 'nickel');
        }
        const front = station.rig(x, 0, z, s < 0 ? Math.PI : 0);
        const edge = d / 2 + 0.028;
        if (consoleBox) {
          front('plate', navy, 0, 0.804, edge, w - 0.62, 0.979, 0.053);
          for (let j = 0; j < 7; j++)
            front('plate', iron, 0, 0.444 + j * 0.102, edge + 0.037, w - 0.783, 0.073, 0.087, 0.28);
          front('box', accent, 0, 1.209, edge + 0.119, w - 0.8, 0.063, 0.071, 0, 0, 0, true);
          front('box', white, 0, 1.209, edge + 0.159, w - 0.84, 0.028, 0.014, 0, 0, 0, true);
          for (let j = -3; j <= 3; j++)
            front('box', yellow, j * 0.122, 0.219, edge + 0.008, 0.067, 0.129, 0.025, 0, 0, -0.55);
        } else {
          front('plate', 0x562d21, 0, 0.784, edge, w - 0.656, 0.14, 0.033);
          front('box', 0xf8f0d1, 0, 1.015, edge + 0.011, 0.769, 0.37, 0.042, 0, 0, 0, 'label');
          for (let j = 0; j < 4; j++) front('plate', 0x6f4030, 0, 0.341 + 0.079 * j, edge, 0.74, 0.034, 0.02);
        }
        const side = station.rig(x, 0, z, (-s * pi) / 2);
        side('plate', casing, 0, 0.794, w / 2, 0.816, 0.972, 0.033, 0, 0, 0, 'enamel');
        for (let j = -2; j <= 2; j++) side('plate', navy, j * 0.119, 0.812, w / 2 + 0.033, 0.044, 0.594, 0.064);
      }
      m('plate', navy, 0, 1.667, 0, w - 0.744, 0.085, d * 0.406);
      if (consoleBox) {
        m('plate', 0x1d2c36, 0, 1.729, 0, w - 0.828, 0.154, 0.874, 0.26);
        m('box', white, 0, 1.823, 0.026, w - 1.031, 0.029, 0.696, 0.26, 0, 0, 'label');
        m('box', accent, 0, 1.66, d * 0.339, w - 1, 0.041, 0.072, 0, 0, 0, true);
        for (const side of [-1, 1])
          for (let j = 0; j < 5; j++)
            m('plate', navy, j * 0.121 + side * (w * 0.5 - 0.85) - 0.254, 1.643, -d * 0.336, 0.077, 0.037, 0.207);
      } else {
        for (let j = -3; j <= 3; j++) m('box', 0xf4b841, j * 0.133, 1.715, -0.167, 0.074, 0.026, 0.269, 0, -0.45);
        m('box', white, 0, 1.715, 0.183, 0.866, 0.016, 0.296, 0, 0, 0, 'label');
      }
    }
  }
  function fittings(frame, edge, accent) {
    frame('tube', 0x334450, 0, 0.387, -1.279, 0.354, edge * 2, 0.354, 0, 0, pi / 2);
    for (let i = -edge + 2; i < edge; i += 4) {
      const spot = Math.abs(i) === edge - 2;
      frame('plate', 0x111e29, i, 0.53, -0.718, 2.922, 1.402, 0.663);
      frame('plate', 0x495662, i, 0.602, -0.413, 2.665, 1.12, 0.227);
      frame('plate', 0x10202e, i, 0.719, -0.274, 2.389, 0.705, 0.087);
      for (let j = -6; j <= 6; j++)
        frame('box', iron, i + j * 0.163, 0.717, -0.214, 0.086, 0.505, 0.087, 0, 0, -0.18);
      for (const s of [-1, 1]) {
        frame('plate', navy, i + s * 1.248, 0.666, -0.361, 0.201, 1.495, 0.406);
        frame('box', coral, i + s * 1.248, 0.985, -0.148, 0.107, 0.13, 0.041);
      }
      frame('plate', navy, i, 1.223, -0.5, 2.68, 0.182, 0.731);
      frame('plate', 0x405160, i, 1.342, -0.5, 2.359, 0.099, 0.574);
      for (let j = 0; j < 3; j++) frame('box', navy, i, 1.396, -0.335 - 0.13 * j, 1.811, 0.017, 0.076);
      frame('box', accent, i, 0.255, -0.108, 1.728, 0.061, 0.091, 0, 0, 0, true);
      if (!spot) continue;
      frame('plate', iron, i, 1.381, -1.02, 0.349, 2.841, 0.37);
      frame('plate', navy, i, 2.688, -0.829, 1.522, 0.407, 0.825);
      frame('box', white, i, 2.596, -0.397, 1.35, 0.134, 0.063, 0, 0, 0, true);
    }
  }

  function buildStation(g) {
    station.reset();
    horizon.reset();
    const [fog, deep, top, , accent] = palette[g.index];
    scene.fog = new T.FogExp2(fog, 0.017);
    ocean.material.uniforms.deep.value.set(deep);
    ocean.material.uniforms.tint.value.set(top).multiplyScalar(0.68).addScalar(0.32);
    lamps.forEach((lamp, i) => lamp.color.set(i % 2 ? 0xffa059 : accent));
    ocean.material.uniforms.surface.value.set(top);
    const { add, rig } = station;
    const rand = randomizer(g.index + 46);
    add('box', iron, 0, -0.6, 0, 24, 1.16, 16);
    for (let side = 0; side < 4; side++) {
      const edge = side % 2 ? 8 : 12;
      const frame = rig([0, 12, 0, -12][side], 0, [-8, 0, 8, 0][side], (side * pi) / 2);
      fittings(frame, edge, accent);
      frame('box', navy, 0, -0.08, -0.26, edge * 2 + 0.15, 0.6, 0.55);
      frame('box', silver, 0, 0.07, -0.07, edge * 2, 0.13, 0.08);
      frame('tube', iron, 0, -0.08, -0.85, 0.62, edge * 2, 0.62, 0, 0, pi / 2);
      frame('tube', 0x99614d, 0, 0.09, -1.3, 0.23, edge * 2, 0.23, 0, 0, pi / 2);
      for (let i = -edge; i <= edge; i += 2) {
        frame('box', navy, i, 0.32, -0.25, 0.16, 0.94, 0.19);
        frame('box', yellow, i, 0.75, -0.25, 0.18, 0.16, 0.22);
        frame('tube', navy, i, -0.08, -0.85, 0.72, 0.14, 0.72, 0, 0, pi / 2);
        if (i === edge) continue;
        for (const y of [0.42, 0.78]) frame('box', iron, i + 1, y, -0.25, 2, 0.065, 0.08);
        frame('box', accent, i + 1, 0.24, -0.26, 1.25, 0.04, 0.12, 0, 0, 0, true);
      }
      for (const i of [-edge + 1, edge - 1]) {
        frame('box', iron, i, 0.58, -0.85, 1.1, 1.65, 1);
        frame('box', navy, i, 1.46, -0.85, 1.23, 0.18, 1.15);
        frame('box', yellow, i, 1.59, -0.85, 1.03, 0.14, 0.9);
        frame('box', aqua, i, 1.26, -0.31, 0.8, 0.12, 0.1, 0, 0, 0, true);
        for (let n = 0; n < 5; n++) frame('box', navy, i, 0.23 + 0.15 * n, -0.32, 0.72, 0.07, 0.08);
      }
    }
    {
      const { add, beam } = horizon;
      // Remote pressure columns, bridges and suspended cables beyond the deck.
      for (let i = 0; i < 13; i++) {
        const angle = i * 2.4,
          r = 17 + rand() * 24;
        const x = Math.cos(angle) * r,
          z = Math.sin(angle) * r * 0.86;
        const size = 1.5 + rand() * 4,
          cap = rand() * 8 - 9;
        add('tube', iron, x, cap - 18, z, size, 36, size);
        for (let j = 0; j < 5; j++) {
          const y = cap - 5 * j;
          add('tube', navy, x, y, z, size * 1.21, 0.55, size * 1.21);
          add('tube', 0x244359, x, y + 0.32, z, size * 1.19, 0.09, size * 1.19);
          if (j < 2)
            for (let k = 0; k < 14; k++) {
              const a = (k * pi) / 7;
              add(
                'box',
                k % 4 ? 0x75abb8 : 0xef8746,
                x + Math.sin(a) * size * 0.515,
                y + 0.92,
                z + Math.cos(a) * size * 0.515,
                size * 0.14,
                0.25,
                0.06,
                0,
                a,
                0,
                true
              );
            }
        }
        add('tube', iron, x, cap + 0.82, z, size * 0.84, 1.44, size * 0.84);
        add('tube', navy, x, cap + 1.58, z, size * 0.9, 0.24, size * 0.9);
        add('orb', iron, x, cap + 1.68, z, size * 0.67, size * 0.46, size * 0.67);
        for (let j = 0; j < 3; j++) {
          const a = (j * pi * 2) / 3;
          add(
            'tube',
            navy,
            x + Math.sin(a) * size * 0.54,
            cap - 11,
            z + Math.cos(a) * size * 0.54,
            0.31,
            22,
            0.31
          );
        }
        add('tube', navy, x, cap + 1.65, z, 0.13, 2, 0.13);
        add('orb', coral, x, cap + 2.7, z, 0.23, 0.23, 0.23, 0, 0, 0, true);
        const u = x - 6,
          v = z + 4;
        beam(iron, x, cap - 4, z, u, cap - 4, v, 1);
        for (let j = 0; j < 8; j++)
          beam(
            navy,
            x - j * 0.75,
            cap - 4 - Math.sin((j * pi) / 8) * 3,
            z + j * 0.5,
            x - (j + 1) * 0.75,
            cap - 4 - Math.sin(((j + 1) * pi) / 8) * 3,
            z + (j + 1) * 0.5,
            0.1
          );
      }
    }
    cargo(g, accent);
    const { x, z } = g.pad;
    for (let i = 0; i < 20; i++) {
      const a = i * pi * 0.1;
      add(
        'plate',
        i % 5 === 0 ? yellow : 0x61757d,
        x + 1.32 * Math.sin(a),
        0.107,
        z + 1.32 * Math.cos(a),
        0.342,
        0.032,
        0.123,
        0,
        a
      );
      add('joint', silver, x + 1.448 * Math.sin(a), 0.115, z + 1.448 * Math.cos(a), 0.069, 0.019, 0.069);
    }
    add('tube', navy, x, 0.025, z, 3.36, 0.05, 3.36);
    add('tube', iron, x, 0.065, z, 3.14, 0.05, 3.14);
    for (const r of [1.8, 2.4, 3.1]) add('hoop', navy, x, 0.105, z, r, r, 0.94, pi / 2);
    horizon.finish();
    station.finish();
    paint(g, palette[g.index], randomizer(g.index + 446));
  }
  function wildlife(time) {
    seaLife.reset();
    const { add, beam } = seaLife;
    for (let i = 0; i < 28; i++) {
      const x = 12 * Math.sin(time * 0.12) + Math.sin(i * 43) * 5;
      const y = 5.1 + Math.sin(i * 26) * 1.38 + 0.18 * Math.cos(time * 2 + i);
      const z = -19 + Math.sin(i * 31) * 2;
      const turn = Math.sign(Math.cos(time * 0.12));
      add('orb', navy, x, y, z, 0.57, 0.173, 0.119, 0, 0.19 * Math.sin(time * 4 + i));
      add(
        'tip',
        navy,
        x - turn * 0.31,
        y,
        z + 0.1 * Math.sin(time * 5 + i),
        0.185,
        0.196,
        0.09,
        0,
        0,
        (-turn * pi) / 2
      );
    }
    for (let i = 0; i < 7; i++) {
      const a = i * 2.42,
        x = i === 0 ? 12 : Math.sin(a) * 16;
      const z = i === 0 ? -15 : Math.cos(a) * 15;
      const y = i === 0 ? 3.5 + Math.sin(time * 0.71) : Math.sin(time * 0.55 + i) * 2 - 2;
      const size = (i === 0 ? 1.2 : 0.81) + 0.1 * Math.sin(time * 2.3 + i);
      add('orb', 0x9be8fc, x, y, z, size, size * 0.74, size, 0, 0, 0, true);
      add('hoop', 0xe5c9ff, x, y - 0.14, z, size, size, 0.95, pi / 2, 0, 0, true);
      for (let j = 0; j < 5; j++) {
        const X = x + Math.sin(j * 1.26) * 0.34,
          Z = z + Math.cos(j * 1.26) * 0.34;
        const sway = 0.23 * Math.sin(j + time * 2);
        beam(0x87cef7, X, y - 0.17, Z, X + sway, y - 0.76, Z, 0.046, true);
        beam(0x82cff6, X + sway, y - 0.76, Z, X + sway * 0.66 + 0.19, y - 1.5 + 0.3 * Math.cos(j), Z, 0.027, true);
      }
    }
    seaLife.finish();
  }

  function particles(g, first) {
    const { add, beam } = dynamic;
    flare.intensity = 0;
    const tint = palette[g.index][4];
    for (const [i, b] of g.boxes.entries()) {
      if (i % 3 !== 0) continue;
      for (const side of [-1, 1]) {
        fx.glow(b.x, 1.21, b.z + side * (b.d / 2 + 0.24), b.w * 1.71, 0.53, tint, 0.48);
        fx.spill(b.x, b.z + side * (b.d / 2 + 0.08), b.w * 1.8, 2.7, tint, 0.32);
      }
      fx.glow(b.x, 1.74, b.z + b.d * 0.34, b.w, 0.35, tint, 0.41);
    }
    for (const side of [-1, 1]) {
      for (const x of [-10, 10]) fx.glow(x, 2.62, side * 8.23, 4.9, 1.57, x < 0 ? tint : 0xffaf70, 0.79);
      for (const z of [-6, 6]) fx.glow(side * 12.23, 2.62, z, 2.32, 1.49, tint, 0.68);
    }
    for (const effect of g.effects) {
      const t = effect.age / effect.duration;
      const { x, z, color } = effect;
      if (effect.kind === 'beam') {
        let lastX = x,
          lastZ = z,
          lastY = 1.07;
        const endY = effect.targetType === 'c' ? 0.62 : effect.targetType === 'b' ? 1.81 : 1.19;
        if (effect.fromPilot) {
          // Trace the light from the wrist, keeping the simulated hit point fixed.
          const p = g.pilot;
          const ahead = first ? 1.19 : 1.08;
          const across = first ? 0.14 - actors.wristInset(camera.aspect) : 0.35;
          lastX = p.x + Math.sin(p.angle) * ahead + Math.cos(p.angle) * across;
          lastZ = p.z - Math.cos(p.angle) * ahead + Math.sin(p.angle) * across;
          lastY = first ? 1.035 : 1.67;
          fx.glow(lastX, lastY, lastZ, 0.72, 0.58, color, 1 - t);
        }
        const startX = lastX,
          startY = lastY,
          startZ = lastZ;
        const n = effect.chain ? 8 : 1;
        for (let j = 1; j <= n; j++) {
          const jitter = j === n ? 0 : 0.16 * Math.sin(j * 25 + g.time * 75);
          const X = startX + ((effect.toX - startX) * j) / n + jitter,
            Y = startY + ((endY - startY) * j) / n + jitter * 0.7,
            Z = startZ + ((effect.toZ - startZ) * j) / n - jitter;
          beam(color, lastX, lastY, lastZ, X, Y, Z, 0.061 * (1 - t * 0.9), true);
          lastY = Y;
          lastX = X;
          lastZ = Z;
        }
        fx.glow(lastX, lastY, lastZ, 1.41, 0.97, color, 1 - t);
        fx.spill(lastX, lastZ, 2, 2, color, 0.61 * (1 - t));
        add('orb', white, lastX, lastY, lastZ, 0.26 * (1 - t), 0.18, 0.19, 0, 0, 0, true);
      } else if (effect.kind === 'ring') {
        const diameter = effect.size * 2 * Math.sqrt(t + 0.01);
        add('hoop', color, x, 0.42, z, diameter, diameter, 1 - t, pi / 2, 0, 0, true);
      } else {
        flare.position.set(x, 1.36, z);
        flare.intensity = 22 * (1 - t);
        fx.glow(x, 1, z, 4.75, 3.49, 0xff7521, 1 - t);
        const spread = effect.size * Math.sqrt(t);
        const fade = 1 - t;
        for (let i = 0; i < 23; i++) {
          const a = i * 2.4;
          const r = spread * (0.75 + 0.33 * Math.sin(i * 6.7));
          const dx = r * Math.cos(a),
            dz = r * Math.sin(a);
          const y = 0.58 + t * (1 - t) * ((i % 7) + 1);
          // Keep near-camera debris small enough to preserve the first-person view.
          const near = Math.min(1, Math.hypot(x + dx - camera.position.x, z + dz - camera.position.z) * 0.7);
          if (near < 0.24) continue;
          const w = (0.014 + 0.014 * (i % 3)) * fade * near;
          if (i % 4 === 0) {
            add('plate', iron, x + dx, y, z + dz, w * 3.8, w * 1.4, w * 4.5, a, g.time * 6);
          } else {
            const sx = x + dx,
              sz = z + dz;
            beam(i % 2 ? color : coral, sx, y, sz, sx - dx * 0.18, y - 0.19 * fade, sz - dz * 0.18, w, true);
            fx.glow(sx, y, sz, 0.55 * near, 0.59 * near, 0xff883b, fade * 0.89);
          }
        }
      }
    }
    for (const s of g.shots) {
      const c = s.friendly ? aqua : 0xff2639;
      fx.glow(s.x, 1.01, s.z, 1.73, 1.43, c, 0.85);
      fx.spill(s.x, s.z, 2.48, 2.48, c, 0.39);
      add('orb', c, s.x, 1, s.z, 0.43, 0.43, 0.43, 0, 0, 0, true);
      add('orb', 0xffec99, s.x, 1.1, s.z, 0.26, 0.26, 0.26, 0, 0, 0, true);
      beam(c, s.x, 1, s.z, s.x - 0.71 * s.dir.x, 1, s.z - 0.71 * s.dir.z, 0.12, true);
      add('hoop', c, s.x, 0.05, s.z, 0.36, 0.36, 0.5, pi / 2, 0, 0, true);
    }
    for (const p of g.pickups) {
      const frame = dynamic.rig(p.x, 0.63 + Math.sin(g.time * 4) * 0.13, p.z, 0.36 * Math.sin(g.time));
      frame('box', 0x54ffa1, 0, 0, 0, 0.76, 0.25, 0.26, -0.7, 0, 0, true);
      frame('box', 0x54ffa1, 0, 0, 0, 0.25, 0.76, 0.26, -0.7, 0, 0, true);
      frame('hoop', 0x54ffa1, 0, -0.33, 0, 0.86, 0.86, 0.5, pi / 2, 0, 0, true);
    }
    if (g.vent) {
      const v = g.vent;
      const r = Math.max(0.1, (3.8 * v.wait) / 1.65);
      add('hoop', red, v.x, 0.13, v.z, 3.8, 3.8, 1, pi / 2, 0, 0, true);
      add('hoop', 0xff9d37, v.x, 0.14, v.z, r, r, 0.8, pi / 2, 0, 0, true);
      for (let i = 0; i < 12; i++) {
        const a = (i * pi) / 6;
        add(
          'box',
          red,
          v.x + 1.83 * Math.sin(a),
          0.27,
          v.z + 1.83 * Math.cos(a),
          0.085,
          0.44,
          0.085,
          0,
          0,
          0,
          true
        );
      }
    }
    for (const e of g.incoming) {
      const size = 1.2 + Math.sin(g.time * 12) * 0.38;
      add('hoop', red, e.x, 0.06, e.z, size, size, 0.5, pi / 2, 0, 0, true);
      add('hoop', red, e.x, g.countdown * 2, e.z, 1, 1, 1, pi / 2, 0, 0, true);
    }
    const active = !g.enemies.length && !g.countdown;
    const pad = dynamic.rig(g.pad.x, 0, g.pad.z, 0);
    const tone = active ? 0xffdf33 : 0x668691;
    pad('hoop', tone, 0, 0.15, 0, 3.05, 3.05, 1.1, pi / 2, 0, 0, true);
    for (const z of [-0.3, 0.35])
      for (const s of [-1, 1]) {
        pad('box', tone, 0.32 * s, 0.1, z, 0.84, 0.09, 0.19, 0, s * 0.56, 0, true);
      }
    if (active) {
      fx.glow(g.pad.x, 0.39, g.pad.z, 3.92, 1.73, tone, 0.33);
      fx.spill(g.pad.x, g.pad.z, 7, 7, tone, 0.36);
      const d = 3.25 + Math.sin(g.time * 5) * 0.42;
      pad('hoop', tone, 0, 0.19, 0, d, d, 0.8, pi / 2, 0, 0, true);
      for (let j = 0; j < 16; j++) {
        const a = (tau * j) / 16 + g.time;
        const h = 0.12 + g.charge * 2.4;
        pad('box', tone, Math.sin(a) * 1.42, h / 2 + 0.08, Math.cos(a) * 1.42, 0.064, h, 0.064, 0, a, 0, true);
      }
    }
  }
  const mouse = new T.Vector2(),
    ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), -1);
  function aim(x, y, p) {
    mouse.set(x * 2 - 1, 1 - y * 2);
    ray.setFromCamera(mouse, camera);
    if (ray.ray.intersectPlane(plane, vec)) return Dive.heading(p, vec);
  }
  function position(g, first) {
    const p = g.pilot,
      ratio = camera.aspect;
    if (first) {
      const bob = p.walking ? Math.abs(Math.sin(p.stride)) * 0.07 : 0;
      camera.fov = ratio < 1 ? 88 : 70;
      camera.position.set(p.x, 1.25 + bob, p.z);
      camera.rotation.set(-0.053, -p.angle, 0, 'YXZ');
      scene.fog.density = 0.033;
    } else {
      // Fit the two axes separately and follow on portrait screens.
      const h = Math.max(16.7, Math.min(22.5, 27.7 / ratio));
      const followX = Math.max(0, 1 - ratio * 0.49);
      const x = p.x * followX;
      const z = p.z * 0.32;
      camera.fov = 45;
      camera.position.set(x, h, z + h * 0.71);
      camera.lookAt(x, 0, z + 0.62);
      scene.fog.density = 0.008;
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    ocean.position.copy(camera.position);
  }
  function beacon(g, first) {
    vec.set(g.pad.x, 1.05, g.pad.z).project(camera);
    const angle = Dive.delta(Dive.heading(g.pilot, g.pad) - g.pilot.angle);
    return {
      x: first && vec.z > 1 ? (angle > 0 ? 0.91 : 0.09) : Dive.clamp(0.5 + vec.x / 2, 0.09, 0.91),
      y: Dive.clamp(0.5 - vec.y / 2, 0.23, 0.78),
      angle,
    };
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6, Math.sqrt(2300000 / (w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
  }
  function draw(g, first) {
    position(g, first);
    clock.value = g.time;
    air.position.y = (g.time * 0.26) % 6;
    dynamic.reset();
    wildlife(g.time);
    fx.begin();
    actors.pilot(g.pilot, g.time, first, camera.aspect);
    for (const e of g.enemies) actors.machine(e, g.time);
    particles(g, first);
    fx.finish();
    dynamic.finish();
    const p = g.pilot;
    torch.position.set(p.x + Math.sin(p.angle) * 0.88, 2.41, p.z - Math.cos(p.angle) * 0.88);
    torch.intensity = p.delay > 0.08 ? 12 : 4;
    torch.color.set(p.mode ? 0xc684ff : 0x8eedff);
    renderer.render(scene, camera);
  }
  return { buildStation, resize, draw, aim, beacon };
}
