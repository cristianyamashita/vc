// The day, twilight and moonlight colours follow Serra Rail. The sky and
// glass share the same horizon, so changing the clock also changes reflections.
Tokyo.lighting = (gpu, scene, camera) => {
  const { T, vec, sin, cos, PI, smoothstep, lerp } = Tokyo;
  const color = (c) => new T.Color(c);
  const env = document.createElement('canvas');
  env.width = 512;
  env.height = 256;
  const ctx = env.getContext('2d');
  const wash = ctx.createLinearGradient(0, 0, 0, 256);
  ['#4778ac', '#aed6ef', '#fff5d4', '#394858', '#a5a19b'].forEach((c, i) =>
    wash.addColorStop([0, 0.39, 0.5, 0.52, 1][i], c),
  );
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 512, 256);
  const skyMap = new T.CanvasTexture(env);
  skyMap.mapping = T.EquirectangularReflectionMapping;
  skyMap.colorSpace = T.SRGBColorSpace;
  const uniforms = {
    night: { value: 0 },
    hour: { value: 0 },
    rain: { value: 0 },
    snow: { value: 0 },
    clock: { value: 0 },
    sunlight: { value: vec() },
    horizon: { value: color(0) },
    zenith: { value: color(0) },
    overcast: { value: 0 },
    sunset: { value: 0 },
  };
  const lamps = Tokyo.lamps(scene, camera, uniforms);
  const lens = Tokyo.lens(gpu, scene, camera, skyMap, uniforms);
  const sky = new T.Mesh(
    new T.SphereGeometry(3400, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `
      varying vec3 viewRay;
      void main(){
        viewRay=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec3 viewRay;
      uniform vec3 sunlight, horizon, zenith;
      uniform float night,clock,overcast,sunset;
      float hash(vec2 p) {
        vec3 p3=fract(vec3(p.xyx)*.1031);
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      float noise(vec2 p) {
        vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec3 d=normalize(viewRay);
        float h=max(0.,d.y);
        vec3 col=mix(horizon,zenith,1.-exp(-4.1*h));
        float dotSun=max(0.,dot(sunlight,d));
        col+=mix(vec3(1.,.72,.39),vec3(.62,.81,1.),night)*(1.-overcast)*(1.-night*.72)*(pow(dotSun,22.)*.34+pow(dotSun,900.)*.92+smoothstep(.9998,.99994,dotSun)*4.);
        vec2 p=d.xz/(h+.06)*2.3+vec2(.009*clock,0.);
        float n=noise(p)*.53+noise(p*2.13)*.26+noise(p*4.47)*.135+noise(p*9.2)*.07+noise(p*19.)*.035;
        float cloud=smoothstep(.55-.39*overcast,.76,n)*smoothstep(.005,.16,h);
        vec3 white=mix(vec3(1.,.97,.9),vec3(1.,.53,.28),sunset);
        white=mix(white,vec3(.047,.067,.126),night);
        col=mix(col,white*(1.-overcast*.47)*(.65+.5*n),cloud);
        float star=hash(floor(d.xy*650.));
        col+=vec3(smoothstep(.9991,1.,star)*night*h*(1.-cloud));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  sky.renderOrder = 100;
  sky.frustumCulled = false;
  const sun = new T.DirectionalLight(),
    hemi = new T.HemisphereLight();
  sun.castShadow = true;
  const shadowSize = Math.min(
    gpu.capabilities.maxTextureSize,
    matchMedia('(pointer:coarse)').matches ? 1536 : 3072,
  );
  let span = 88;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sun.shadow.camera, {
    left: -span / 2,
    right: span / 2,
    top: span / 2,
    bottom: -span / 2,
    near: 1,
    far: 400,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.000046;
  sun.shadow.normalBias = 0.03;
  scene.add(hemi, sun, sun.target, sky);
  scene.fog = new T.Fog(0xf8e1c0, 80, 510);
  const light = new T.MeshBasicMaterial({ vertexColors: true });
  const beacon = new T.MeshBasicMaterial({ color: 0x58dafa, fog: false });
  // Wet paving, roads and canals share the same reflected view.
  const reflection = new T.WebGLRenderTarget(640, 400);
  const mirror = new T.PerspectiveCamera(),
    mirrorVP = new T.Matrix4();
  const surfaces = Tokyo.cityMaterials(uniforms, reflection, mirrorVP);
  const { concrete, pavement, asphalt } = surfaces;
  const road = Tokyo.terrain.asphalt(asphalt);
  road.name = 'Streets';
  scene.add(road);
  const grass = new T.MeshLambertMaterial({ color: 0x80aa51, map: Serra.turf.map, side: T.DoubleSide });
  const snowpack = Tokyo.snowpack(uniforms, lamps);
  for (const material of [asphalt, pavement, concrete, grass]) snowpack.cover(material);
  const water = new T.MeshPhongMaterial({
    color: 0x326974,
    shininess: 54,
    envMap: skyMap,
    reflectivity: 0.42,
    side: T.DoubleSide,
  });
  const riverside = { value: 0 };
  water.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, {
      mirrorVP: { value: mirrorVP },
      reflections: { value: reflection.texture },
      riverside,
    });
    s.vertexShader =
      'varying vec3 riverPoint;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nriverPoint=position;');
    s.fragmentShader =
      `
      varying vec3 riverPoint;
      uniform float clock,rain,riverside,night;
      uniform vec3 sunlight;
      uniform mat4 mirrorVP;
      uniform sampler2D reflections;
      ` +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec2 p=riverPoint.xz;
        vec3 eye=normalize(cameraPosition-riverPoint);
        float swell=sin(p.y*2.0+sin(p.x*.89)-clock*1.46);
        float chop=sin(dot(p,vec2(1.8,6.4))+clock*2.2+swell);
        float wave=sin(dot(p,vec2(5.5,-2.3))-clock*2.7+chop);
        float ripple=sin(p.y*16.+wave+clock*3.4);
        vec2 slope=vec2(swell+.35*wave+.38*ripple,wave+.63*chop+.35*ripple);
        float shine=.19+.59*pow(1.-abs(eye.y),3.);
        vec4 proj=mirrorVP*vec4(riverPoint,1.);
        vec2 uv=proj.xy/proj.w*.5+.5;
        uv+=slope*vec2(.005,.009)*(1.+rain*.7);
        vec3 skyline=texture2D(reflections,clamp(uv,.003,.997)).rgb;
        outgoingLight=mix(outgoingLight,skyline,shine*riverside);
        vec3 n=normalize(vec3(slope.x*.054,1.,slope.y*.072));
        float sparkle=pow(max(dot(reflect(-eye,n),sunlight),0.),198.);
        outgoingLight+=vec3(1.,.85,.56)*sparkle*(1.-rain)*(1.-night)*.82;
        outgoingLight*=1.+.082*chop+.044*ripple;
        #include <opaque_fragment>
      `,
      );
  };
  const tower = new T.MeshLambertMaterial({ vertexColors: true, fog: false, side: T.DoubleSide });
  let weather;
  function update(hour, condition) {
    weather = condition;
    const theta = ((hour - 6) * PI) / 12;
    const elevation = sin(theta);
    const night = 1 - smoothstep(elevation, -0.21, 0.105);
    const sunset = 1 - smoothstep(Math.abs(elevation - 0.06), 0, 0.47);
    const wet = condition === 'rain' ? 0.72 : condition === 'heavy' ? 1 : 0;
    const snow = condition === 'snowing' ? 1 : 0;
    const overcast = wet || snow * 0.73;
    const tint = (a, b, c) => color(a).lerp(color(b), sunset).lerp(color(c), night);
    const power = 1 - overcast * 0.88;
    uniforms.night.value = night;
    uniforms.hour.value = hour;
    uniforms.sunset.value = sunset;
    uniforms.overcast.value = overcast;
    uniforms.rain.value = wet;
    uniforms.snow.value = snow;
    const direction = uniforms.sunlight.value;
    direction.set(cos(theta), Math.max(0.14, Math.abs(elevation) * 1.41), 0.42).normalize();
    sun.color.copy(tint(0xffe7be, 0xff9c4d, 0x99beff));
    sun.intensity = power * lerp(3.04, 0.42, night);
    hemi.color.copy(tint(0xc6deff, 0xb4c4ff, 0x93b4f3)).lerp(color(0xc6d8f4), overcast * 0.45);
    hemi.groundColor.copy(tint(0xd4baa6, 0xc28279, 0xa18aab));
    hemi.intensity = lerp(1.49 - sunset * 0.32 + 0.16 * overcast, 0.59, night);
    uniforms.horizon.value
      .copy(tint(0xffebcc, 0xff9957, 0x274573))
      .lerp(color(snow ? 0xe7edf3 : 0x9caaba).lerp(color(0x29334a), night), overcast);
    uniforms.zenith.value
      .copy(tint(0x398adb, 0x4a569d, 0x081531))
      .lerp(color(snow ? 0xc8d9e0 : 0x667588).lerp(color(0x0b182b), night), overcast);
    scene.fog.color.copy(uniforms.horizon.value);
    tower.emissive.set(0x318fd1).multiplyScalar(0.19 * night);
    tower.color.set(0xffffff).lerp(scene.fog.color, 0.55 * overcast);
    beacon.color.set(0xc0d6da).lerp(color(0x47ccff), night);
    light.color.set(0xfff0d5).multiplyScalar(0.59 + sunset * 1.7 + night * 3.6);
    surfaces.weather(wet, night);
    if (!snow) snowpack.clear();
    water.reflectivity = 0.41 - 0.34 * night;
  }
  const gaze = vec(),
    horizontal = vec(),
    vertical = vec();
  // Round the projection in light space, not in world coordinates. This
  // keeps each texel on the same patch of road as the player moves.
  function sunlight(altitude) {
    const direction = uniforms.sunlight.value,
      aim = sun.target.position;
    horizontal.set(direction.z, 0, -direction.x).normalize();
    vertical.crossVectors(direction, horizontal);
    camera.getWorldDirection(gaze);
    // From the elevated plaza, keep both the projecting roof and the
    // ground underneath in the shadow map. Reuse the same render target.
    const plaza = Tokyo.museum.onDeck(camera.position);
    const width = Math.max(plaza ? 188 : 88, Math.min(320, Math.ceil(altitude / 24) * 48));
    if (span !== width) {
      span = width;
      const r = width / 2;
      Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r });
      sun.shadow.camera.updateProjectionMatrix();
    }
    aim.copy(camera.position).addScaledVector(gaze, plaza ? 43 : 15);
    aim.y = plaza ? 18 : 4;
    const step = span / shadowSize;
    for (const axis of [horizontal, vertical]) {
      const d = aim.dot(axis);
      aim.addScaledVector(axis, Math.round(d / step) * step - d);
    }
    sun.position.copy(aim).addScaledVector(direction, 185);
  }
  function render(t, life) {
    if (uniforms.snow.value) snowpack.advance(t - uniforms.clock.value, life);
    uniforms.clock.value = t;
    sky.position.copy(camera.position);
    const altitude = life.drone.active ? Math.max(0, camera.position.y - 8) : 0;
    // Keep the ground in view even when the drone climbs above the original sky dome.
    const far = 4100 + Math.floor(altitude / 1000) * 1000;
    const near = altitude > 120 ? 0.48 : 0.095;
    if (camera.far !== far || camera.near !== near) {
      camera.far = far;
      camera.near = near;
      camera.updateProjectionMatrix();
      sky.scale.setScalar((far - 700) / 3400);
    }
    const clouds = uniforms.overcast.value;
    scene.fog.near = lerp(52, 14, clouds) + altitude;
    scene.fog.far = lerp(432, 145, clouds) + altitude + smoothstep(altitude, 8, 110) * lerp(920, 230, clouds);
    Tokyo.terrain.update(camera.position, scene.fog.far);
    sunlight(altitude);
    lamps.update();
    const distantCars = lamps.updateTraffic(life);
    const shadow = gpu.shadowMap;
    let bank = Infinity;
    for (const b of Tokyo.water) {
      const { x, z } = camera.position;
      const d = Math.max(0, b.left - x, x - b.right, b.top - z, z - b.bottom);
      bank = Math.min(bank, d);
    }
    riverside.value = 1 - smoothstep(bank, 45, 85);
    if (uniforms.rain.value || riverside.value) {
      pavement.visible = grass.visible = concrete.visible = asphalt.visible = road.visible = false;
      water.visible = false;
      mirror.copy(camera);
      mirror.position.y *= -1;
      camera.getWorldDirection(gaze);
      gaze.y *= -1;
      mirror.up.set(0, -1, 0);
      mirror.lookAt(gaze.add(mirror.position));
      mirror.updateMatrixWorld();
      mirrorVP.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
      shadow.autoUpdate = false;
      gpu.setRenderTarget(reflection);
      gpu.render(scene, mirror);
      gpu.setRenderTarget(null);
      shadow.autoUpdate = true;
      pavement.visible = grass.visible = concrete.visible = asphalt.visible = road.visible = true;
      water.visible = true;
    }
    lens(weather, distantCars);
  }
  return {
    update,
    render,
    lamps,
    surfaces,
    snowpack,
    uniforms,
    concrete,
    pavement,
    grass,
    water,
    tower,
    beacon,
    light,
  };
};
