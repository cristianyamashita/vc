// All the sky and light settings share one coordinate system. A horizontal
// camera turn changes the visible section of the skyline, not the sun direction.
function alpineLight(scene, fallback, sprite) {
  const T = THREE;
  const skyLight = new T.HemisphereLight(0xc0dbff, 0x9cbdeb, 1.52);
  const sun = new T.DirectionalLight();
  const bounce = new T.DirectionalLight(0xfff2e5, 0.63);
  bounce.position.set(-0.35, 0.24, 1);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 0.2, far: 147 });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00007;
  sun.shadow.normalBias = 0.017;
  scene.add(skyLight, sun, sun.target, bounce);
  const direction = new T.Vector3();
  const fog = new T.Fog(0xc5ddfb, 28, 178);
  scene.fog = fog;
  // The texture for the selected hour is loaded on demand. Local file pages
  // keep a CSS sky since WebGL forbids file-origin image uploads.
  const panoramas = ['hollow', 'summits', 'ember', 'moon'];
  const textures = new Map();
  const uniforms = {
    pano: { value: null },
    mist: { value: new T.Color() },
    zenith: { value: new T.Color() },
    cover: { value: 0 },
    tilt: { value: 0 },
    hour: { value: 0 },
  };
  const sky = new T.Mesh(
    new T.BoxGeometry(2, 2, 2),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      depthTest: false,
      uniforms,
      vertexShader: `
      varying vec3 ray;
      void main(){
        ray = position;
        gl_Position=projectionMatrix * vec4(mat3(viewMatrix)*position,1.0);
      }
    `,
      fragmentShader: `
      varying vec3 ray;
      uniform sampler2D pano;
      uniform vec3 zenith,mist;
      uniform float cover,tilt,hour;
      void main(){
        vec3 d=normalize(ray);
        float az=atan(d.x,-d.z);
        float elevation=asin(clamp(d.y,-1.,1.));
        // Project the forward photo onto a cylindrical arc. Continue into
        // the uphill valley using the ridges at the ends of the panorama.
        float offset=hour>1.5?.535:.45;
        float u=offset+az*.485;
        float side=1.-cos(az);
        float rear=smoothstep(.95,2.62,abs(az));
        // Join both sides at the same uphill summit, keeping a continuous
        // angular scale across the seam at -pi / +pi.
        if(u<0.) u=-.5*u/(3.141593*.485-offset);
        else if(u>1.) u=1.-.5*(u-1.)/(3.141593*.485+offset-1.);
        float v=.303-1.29*elevation-tilt+(.198+tilt)*side;
        float high=1.-smoothstep(-.29,.06,v);
        vec3 sky=texture2D(pano,vec2(u,1.-max(.001,v))).rgb;
        vec3 upper=texture2D(pano,vec2(u,.99-abs(v)*.19)).rgb;
        if(hour>2.5){
          // Extend the star field above the ridge without smearing points.
          vec2 cell=vec2(az,elevation)*211.;
          float seed=fract(sin(dot(floor(cell),vec2(87.3,23.6)))*147.3);
          float star=(1.-smoothstep(.0,.33,length(fract(cell)-.5)))*smoothstep(.959,1.,seed);
          upper=zenith+vec3(.66,.78,.96)*star;
        }
        sky=mix(sky,upper,1.-smoothstep(-.03,.06,v));
        // Light scattering in the opposite direction of the sun.
        sky=mix(sky,zenith, .44*rear*(1.-smoothstep(.18,.44,v)));
        sky=mix(sky,zenith,high*.69);
        sky=mix(sky,mist,smoothstep(.7,1.,v));
        if(hour<.5) sky*=vec3(1.06,.98,.99);
        float haze=clamp(cover*(.78+.44*smoothstep(-.03,.64,v)),0.,.985);
        vec3 cloud=mix(zenith,mist,clamp(.54+v*.94,0.,1.));
        gl_FragColor=vec4(mix(sky,cloud,haze),1.);
      }
    `,
    })
  );
  sky.frustumCulled = false;
  sky.renderOrder = -50;
  sky.visible = false;
  scene.add(sky);
  // Snowflakes wrap in a box around the viewer. The fall and wind are in
  // world space, so the rider can overtake flakes or look back through them.
  const count = 18000,
    seeds = new Float32Array(count * 3),
    random = Downhill.random(56);
  for (let i = 0; i < seeds.length; i++) seeds[i] = random();
  const flakeGeometry = new T.BufferGeometry();
  flakeGeometry.setAttribute('position', new T.BufferAttribute(seeds, 3));
  const flakes = new T.Points(
    flakeGeometry,
    new T.ShaderMaterial({
      uniforms: {
        sprite: { value: sprite },
        time: { value: 0 },
        wind: { value: 0 },
        pixelScale: { value: 1 },
        tint: { value: new T.Color() },
      },
      vertexShader: `
      uniform float time,wind,pixelScale;
      varying float a;
      void main(){
        float k=fract(position.x*177.+position.z*71.);
        vec3 size=vec3(38.,22.,38.);
        vec3 drift=vec3((.55+wind*4.7)*time+sin(time*1.7+position.y*43.)*.52,
          -time*(1.1+1.35*k+wind*1.02),time*.46+cos(time+position.z*14.)*.42);
        vec3 delta=mod(position*size+drift-cameraPosition+size*.5,size)-size*.5;
        vec4 p=viewMatrix*vec4(cameraPosition+delta,1.);
        float dist=length(delta);
        a=(.55+.45*k)*smoothstep(.28,1.53,dist)*(1.-smoothstep(9.,18.,dist));
        gl_PointSize=clamp(pixelScale*(.042+.099*k)/max(0.1,-p.z),1.,27.);
        gl_Position=projectionMatrix*p;
      }
    `,
      fragmentShader: `
      varying float a;
      uniform sampler2D sprite;
      uniform vec3 tint;
      void main(){gl_FragColor=vec4(tint,texture2D(sprite,gl_PointCoord).a*a);}
    `,
      transparent: true,
      depthWrite: false,
    })
  );
  flakes.frustumCulled = false;
  flakes.renderOrder = 5;
  scene.add(flakes);
  const moods = [
    // sky, bounce off the snow, sun, strength, sun vector, fog, zenith
    [0xb8d5ff, 0xa8bcdb, 0xffd39a, 3.63, [-0.8, 0.52, -0.92], 0xf7e0d3, 0x286c87],
    [0xbfdcff, 0xa2bfe0, 0xffeccb, 3.18, [-0.78, 0.77, -1], 0xc8e1fb, 0x09519c],
    [0xb1beff, 0xacaada, 0xffb27b, 3.98, [0.62, 0.37, -1], 0xf8c4bb, 0x4b386a],
    [0x789be9, 0x5368a5, 0x96caff, 1.08, [0.55, 0.84, -1], 0x244572, 0x04112b],
  ];
  let weather, period;
  function setConditions(climate, hour, course) {
    weather = climate;
    period = hour;
    const [top, ground, color, strength, dir, haze, high] = moods[hour];
    const night = hour === 3;
    const cloud = [0, 0.52, 0.94][weather];
    skyLight.color.set(top).lerp(new T.Color(night ? 0x778ab6 : 0xc6d9f2), cloud);
    skyLight.groundColor.set(ground);
    skyLight.intensity = night ? (course.relax ? 1.21 : 0.81) + cloud * 0.32 : 1.53 + cloud * 1.27;
    sun.color.set(color).lerp(new T.Color(0xe5f1ff), cloud);
    sun.intensity = strength * (1 - 0.9 * cloud);
    bounce.intensity = night ? 0.89 : 0.74 + cloud * 0.09;
    bounce.color.set(night ? 0x9bc4ff : 0xfff0e0);
    direction
      .set(...dir)
      .normalize()
      .multiplyScalar(65);
    sunBasis.setFromRotationMatrix(new T.Matrix4().lookAt(direction, new T.Vector3(), sun.up));
    inverseSun.copy(sunBasis).invert();
    fog.color.set(haze).lerp(new T.Color(night ? 0x31486a : 0xc4d5e4), cloud);
    fog.near = [19, 8, 4][weather];
    fog.far = [184, 115, 59][weather];
    uniforms.mist.value.copy(fog.color).convertLinearToSRGB();
    uniforms.zenith.value
      .set(high)
      .lerp(new T.Color(night ? 0x152744 : 0x9cb0ca), cloud)
      .convertLinearToSRGB();
    uniforms.cover.value = cloud;
    uniforms.tilt.value = (course.grade - 0.235) * 0.86;
    uniforms.hour.value = hour;
    flakes.visible = weather > 0;
    flakeGeometry.setDrawRange(0, weather === 2 ? count : 3500);
    flakes.material.uniforms.wind.value = weather === 2 ? 1 : 0;
    flakes.material.uniforms.tint.value.set(night ? 0xcce5ff : 0xffffff).convertLinearToSRGB();
    fallback.dataset.hour = hour;
    fallback.style.opacity = 1 - cloud * 0.84;
    fallback.parentElement.style.backgroundColor = '#' + fog.color.getHexString();
    if (location.protocol !== 'file:') {
      if (!textures.has(hour)) {
        const texture = new T.TextureLoader().load('assets/' + panoramas[hour] + '.webp', () => {
          if (period === hour) sky.visible = true;
        });
        textures.set(hour, texture);
      }
      uniforms.pano.value = textures.get(hour);
      sky.visible = !!uniforms.pano.value.image;
    }
  }
  function update(camera, r, time, pixels) {
    const target = sun.target.position;
    // Quantize the projection in light space to prevent crawling shadow edges.
    target.set(r.x, r.course.elevation(r.s + 6), -r.s - 6);
    const texel = 52 / 2048;
    target.applyQuaternion(inverseSun);
    target.x = Math.round(target.x / texel) * texel;
    target.y = Math.round(target.y / texel) * texel;
    target.applyQuaternion(sunBasis);
    sun.position.copy(target).add(direction);
    flakes.material.uniforms.time.value = time;
    flakes.material.uniforms.pixelScale.value = pixels * 0.54;
    if (!sky.visible) {
      const angle = camera.rotation.y;
      fallback.style.transform =
        'translate(' + Math.sin(angle) * 5 + '%, ' + Math.min(3, (0.322 + camera.rotation.x) * 77) + '%)';
    }
  }
  const sunBasis = new T.Quaternion(),
    inverseSun = new T.Quaternion();
  return { update, setConditions };
}
