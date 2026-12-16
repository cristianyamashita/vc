// Positions in metres across the soffit, shared with the local light pool.
Tokyo.basudevSpots = [
  [-2.97, 0xc5e6ff],
  [0.36, 0xd3edff],
  [3.01, 0xffdbad],
];

// Static irradiance in district coordinates. A single lookup keeps the
// falloff on the road, paint and kerb continuous, even beyond the detail
// cells or when the camera is flying high above the local light pool.
Tokyo.streetLighting = (scene) => {
  const { T } = Tokyo;
  const span = 2 * Math.max(-district.west, district.east, -district.north, district.south);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.globalCompositeOperation = 'lighter';
  const scale = canvas.width / span;
  const map = new T.CanvasTexture(canvas);
  map.flipY = false;
  const power = { value: 0 };
  const positions = [],
    colors = [];
  function stamp(tint) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 64;
    const g = tile.getContext('2d');
    const glow = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [r, a] of [
      [0, 1],
      [0.24, 0.79],
      [0.5, 0.36],
      [0.76, 0.085],
      [1, 0],
    ])
      glow.addColorStop(r, 'rgba(' + tint + ',' + a + ')');
    g.fillStyle = glow;
    g.fillRect(0, 0, 64, 64);
    return tile;
  }
  const avenue = stamp('169,143,100'),
    lane = stamp('78,75,67'),
    lantern = stamp('176,121,61');
  function add(p, angle, main, boulevard) {
    const w = main ? 14 : 8.5,
      d = main ? 20 : 11;
    const c = Math.cos(angle) * scale,
      s = Math.sin(angle) * scale;
    ctx.setTransform(c, s, -s, c, canvas.width / 2 + scale * p.x, canvas.height / 2 + scale * p.z);
    ctx.drawImage(boulevard ? lantern : main ? avenue : lane, -w, -d, w * 2, d * 2);
    positions.push(p.x, p.y, p.z);
    colors.push(...(boulevard ? [1, 0.64, 0.28] : main ? [1, 0.87, 0.64] : [0.57, 0.56, 0.5]));
  }
  // The small luminous lenses become subpixel at street distances.
  // Batch their soft glare and let the depth buffer hide it behind walls.
  function finish() {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    const material = new T.ShaderMaterial({
      uniforms: { power },
      vertexColors: true,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
        uniform float power;
        varying vec3 tint;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          tint=color*power*(1.-smoothstep(95.,195.,-p.z));
          gl_PointSize=clamp(1450./max(1.,-p.z),4.,120.);
          p.xyz-=normalize(p.xyz)*.33;
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader: `
        varying vec3 tint;
        void main(){
          vec2 d=2.*gl_PointCoord-1.;
          float r=dot(d,d);
          gl_FragColor=vec4(tint, .24*exp(-5.*r)+1.6*exp(-65.*r));
        }`,
    });
    const glow = new T.Points(geometry, material);
    glow.name = 'Streetlights';
    scene.add(glow);
    positions.length = colors.length = 0;
    map.needsUpdate = true;
    return glow;
  }
  function shade(shader, point) {
    shader.uniforms.streetLightMap = { value: map };
    shader.uniforms.streetPower = power;
    shader.fragmentShader =
      'uniform sampler2D streetLightMap; uniform float streetPower;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 streetPos=${point};
        if(streetPower>0. && streetPos.y<8.){
          vec3 pool=texture2D(streetLightMap,.5+streetPos.xz/${span.toFixed(1)}).rgb;
          float up=dot(normal,viewMatrix[1].xyz);
          float falloff=(1.-smoothstep(3.5,8.,streetPos.y))*(.32+.68*max(up,0.));
          outgoingLight+=pool*streetPower*falloff*diffuseColor.rgb;
        }
        #include <opaque_fragment>`,
      );
  }
  return { add, finish, power, shade };
};

// Nearby lamps also light moving people and cars. Keep the same light
// count throughout the day to avoid recompilation while scrubbing.
Tokyo.lamps = (scene, camera, uniforms) => {
  const { T, offset, smoothstep, distance } = Tokyo;
  const sources = new Tokyo.Grid(24);
  const add = (p, y, tint, power, range, store) => {
    const { x, z } = p;
    const source = { x, z, y, tint, power, range, store };
    sources.add(source, { left: x, right: x, top: z, bottom: z }, 36);
  };
  for (const s of Tokyo.stores) {
    if (!s.front) continue;
    if (s.model === 'kojiro') {
      // The canopy lights the raised letters separately from the glass.
      add(offset(s.front, s.normal, 0.48, -1.4), 2.7, 0xffd499, 0.95, 5, s);
      add(offset(s.front, s.normal, 0.67, 0.25), 2.09, 0xffbd7a, 2.3, 7, s);
      continue;
    }
    if (s.model === 'basudev') {
      // Convert the annex's local +Z yaw to a street bearing facing out.
      for (const [u, tint] of Tokyo.basudevSpots)
        add(offset(s.front, Math.PI - s.normal, 0.64, -u), 2.96, tint, 1.55, 6, s);
      continue;
    }
    const cool = ['grocery', 'health', 'service'].includes(s.category);
    const count = s.span >= 7 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const p = offset(s.front, s.normal, 0.84, (i - 0.5 * (count - 1)) * s.span * 0.51);
      add(p, 2.05, cool ? 0xbce7ff : 0xffad64, Math.min(11, s.span * 2.2), 8, s);
    }
  }
  const street = Tokyo.streetLighting(scene);
  function pole(p) {
    const { main, boulevard, angle, side } = p;
    const arm = boulevard ? 0 : main ? 1.61 : 0.83;
    const head = p.ceiling ? { x: p.x, z: p.z } : offset(p, angle, 0, -side * arm);
    head.y = p.ceiling ? 5.45 : Tokyo.terrain.elevation(head) + (main ? 6.13 : 4.67);
    street.add(head, angle, main, boulevard);
    add(head, head.y, boulevard ? 0xffca82 : main ? 0xffedce : 0xfff9ec, main ? 62 : 21, main ? 15 : 10);
  }
  for (const { u, v, north, lamp } of Tokyo.stationStreet.posts) {
    if (!lamp) continue;
    const head = Tokyo.stationStreet.point(u, v + (north ? 0.42 : -0.42));
    head.y = 5.53;
    street.add(head, Math.PI / 2 - Tokyo.stationStreet.yaw, false, false);
    add(head, head.y, 0xfff6da, 35, 12);
  }
  // Warm light spilled by the lanterns and the continuous shop canopies.
  const precinct = Tokyo.asakusa;
  for (const { s, bays } of precinct.blocks)
    for (const { v } of bays) {
      const p = precinct.point(s * 3.34, v);
      street.add({ ...p, y: 2.76 }, -precinct.yaw, false, true);
    }
  for (const [u, v, y] of [
    [0, 0, 3.5],
    [0, -313, 4.3],
    [-5, -313, 4],
    [5, -313, 4],
    [-6, -339, 3],
    [6, -339, 3],
    [-6, -360, 3],
    [6, -360, 3],
    [0, -381, 6.9],
  ]) {
    const p = precinct.point(u, v);
    street.add({ ...p, y }, 0, true, true);
    add(p, y, 0xffb76a, 56, 14);
  }
  let glow;
  const lamp = new T.SpotLight(0xffcd86, 0, 15, 1.09, 0.69, 2);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.bias = -0.00026;
  lamp.shadow.normalBias = 0.015;
  lamp.shadow.camera.near = 0.62;
  lamp.shadow.camera.updateProjectionMatrix();
  scene.add(lamp, lamp.target);
  const fills = Array.from({ length: 5 }, () => {
    const s = new T.PointLight(0xffffff, 0, 14, 2);
    scene.add(s);
    return s;
  });
  const focus = Tokyo.vec();
  let primary;
  function update() {
    const { hour, night, sunset, overcast } = uniforms;
    const power = Math.min(1, night.value + sunset.value * 0.48 + overcast.value * 0.18);
    glow ??= street.finish();
    street.power.value = Math.min(1, night.value + sunset.value * 0.48);
    glow.visible = street.power.value > 0.01;
    lamp.shadow.autoUpdate = false;
    if (power < 0.01) {
      lamp.intensity = 0;
      for (const fill of fills) fill.intensity = 0;
      return;
    }
    camera.getWorldDirection(focus);
    focus.multiplyScalar(4.6).add(camera.position);
    const nearby = [];
    for (const s of sources.at(focus)) {
      if (s.store && (hour.value < s.store.open || hour.value >= s.store.close)) continue;
      const d = distance(focus, s);
      if (d > 29) continue;
      s.d = d;
      s.score = d / s.range;
      nearby.push(s);
    }
    nearby.sort((a, b) => a.score - b.score);
    const closest = nearby.find((s) => !s.store);
    if (!closest || !nearby.includes(primary) || closest.d + 2 < primary.d) primary = closest;
    lamp.intensity = 0;
    if (primary) {
      const { x, y, z, d, tint, power: amount } = primary;
      lamp.position.set(x, y, z);
      lamp.target.position.set(x, 0, z);
      lamp.color.set(tint);
      lamp.intensity = amount * power * 0.85 * (1 - smoothstep(d, 17, 29));
      lamp.shadow.autoUpdate = lamp.intensity > 0.02;
    }
    let j = 0;
    for (const source of nearby) {
      if (source === primary) continue;
      const light = fills[j++];
      const { x, y, z, d, range, tint, power: amount } = source;
      light.position.set(x, y, z);
      light.distance = range;
      light.color.set(tint);
      light.intensity = amount * power * (source.store ? 1 : 0.43) * (1 - smoothstep(d, range * 1.25, range * 2.5));
      if (j === fills.length) break;
    }
    for (; j < fills.length; j++) fills[j].intensity = 0;
  }
  // Two direct lights per nearby car. Keep the pool fixed so the materials
  // don't recompile as vehicles come and go. Distant beams share a draw call.
  const headlights = Array.from({ length: 8 }, () => {
    const light = new T.SpotLight(0xffedc4, 0, 37, 0.28, 0.74, 1.4);
    light.name = 'traffic headlight';
    scene.add(light, light.target);
    return light;
  });
  const traffic = [];
  function updateTraffic(life) {
    const power = uniforms.night.value * 245 + uniforms.rain.value * 52;
    traffic.length = 0;
    if (power) {
      // Look into the junction rather than picking cars behind the camera.
      camera.getWorldDirection(focus).multiplyScalar(14).add(camera.position);
      for (const fleet of [life.cars, life.motorists, life.pursuit.patrols]) {
        for (const car of fleet) {
          if (car === life.player.car || !car.g.visible || car.headlamps?.length !== 2) continue;
          if (car.parked && !car.hasDriver) continue;
          if (camera.position.distanceToSquared(car.g.position) < 125 ** 2) traffic.push(car);
        }
      }
      traffic.sort((a, b) => focus.distanceToSquared(b.g.position) - focus.distanceToSquared(a.g.position));
    }
    // Take the nearest cars from the end, leaving only the distant ones
    // for the lens pass. The reflection and main view use the same lights.
    for (let i = 0; i < headlights.length; i += 2) {
      const car = traffic.pop();
      for (let j = 0; j < 2; j++) {
        const light = headlights[i + j];
        light.intensity = car ? power : 0;
        if (!car) continue;
        const lens = car.headlamps[j];
        lens.getWorldPosition(light.position);
        car.body.localToWorld(light.target.position.copy(lens.aim));
      }
    }
    return traffic;
  }
  return { pole, add, update, updateTraffic, shade: street.shade };
};
