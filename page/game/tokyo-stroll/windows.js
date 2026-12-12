// Recessed retail glazing. Keep each window exactly within its tenant's
// frontage, independent of the number of windows on the floors above.
Tokyo.windows = function (lighting) {
  const { T, vec, offset } = Tokyo;
  const atlas = new T.TextureLoader().load('./assets/interiors.webp');
  atlas.colorSpace = T.SRGBColorSpace;
  atlas.anisotropy = 6;
  const glazing = new T.ShaderMaterial({
    side: T.DoubleSide,
    fog: true,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), ...lighting.uniforms, atlas: { value: atlas } },
    vertexShader: `
      #include <fog_pars_vertex>
      attribute vec4 cell;
      uniform float hour;
      varying float openNow;
      varying vec2 panel, tile;
      varying vec3 eye, facing;
      void main(){
        panel=uv;
        tile=cell.xy;
        openNow=step(cell.z,hour)*(1.-step(cell.w,hour));
        eye=cameraPosition-position;
        facing=normal;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      varying vec2 panel, tile;
      varying vec3 eye,facing;
      varying float openNow;
      ${lighting.surfaces.city}
      uniform sampler2D atlas;
      uniform vec3 horizon,zenith;
      uniform float night, rain, sunset;
      void main(){
        vec3 ray=normalize(eye);
        vec3 side=normalize(cross(facing,vec3(0,1,0)));
        vec2 view=vec2(dot(ray,side),ray.y);
        float fresnel=pow(1.-abs(dot(ray,facing)),2.);
        vec2 inside=panel*vec2(.78,.83)+vec2(.11,.105)-view*vec2(.10,.09);
        vec3 room=texture2D(atlas,(tile+inside)*vec2(.5,.25)).rgb;
        vec3 reflected=reflect(-ray,facing);

        vec3 sky=mix(horizon,zenith,smoothstep(.03,.68,reflected.y));
        vec3 street=skyline(cameraPosition-eye+ray*.18,reflected,sky,night);
        street=mix(street,zenith,smoothstep(.3,1.,reflected.y))*(1.-night*.55);
        float lighting=.64+.87*night+.23*sunset;
        vec3 col=mix(room*lighting,street,(.18+.46*fresnel+.05*rain)*(1.-night*.62));
        if(openNow<.5){
          float slat=fract(panel.y*28.);
          float profile=.53+.32*smoothstep(.02,.45,slat)-.35*step(.87,slat);
          vec3 shutter=vec3(.3,.33,.35)*profile*(1.-.85*night);
          col=mix(shutter,street,.23*fresnel);
        }
        col*=.77+.23*smoothstep(0.,.27,panel.y);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const glow = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: lighting.uniforms,
    vertexColors: true,
    vertexShader: `
      varying vec2 local;
      varying vec3 tint;
      uniform float hour;
      attribute vec2 schedule;
      void main(){
        local=uv;
        tint=color*step(schedule.x,hour)*(1.-step(schedule.y,hour));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float rain, night, sunset, overcast;
      varying vec2 local;
      varying vec3 tint;
      void main(){
        float fade=pow(max(0.,1.-dot(local,local)),2.5);
        gl_FragColor=vec4(tint,fade*(night*(.82+.26*rain)+.22*sunset+.06*overcast));
        #include <colorspace_fragment>
      }`,
  });
  function pool(batch, origin, angle, w, d, colour, power = 1, store) {
    const at = (u, v) => {
      const p = offset(origin, angle, v * d, u * w);
      return vec(p.x, 0.183, p.z);
    };
    batch.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), colour);
    (batch.uv ??= []).push(-1, -1, 1, -1, 1, 1, -1, 1);
    for (let i = 0; i < 4; i++) (batch.schedule ??= []).push(store?.open ?? 0, store?.close ?? 24);
    for (let i = batch.colors.length - 12; i < batch.colors.length; i++) batch.colors[i] *= power;
  }
  function windowPane(batch, pools, store) {
    const { front, normal, span, category, name } = store;
    const kind = {
      grocery: 0,
      health: 1,
      dining: /麺|うどん|そば/.test(name) ? 2 : 7,
      drinks: 3,
      coffee: 4,
      shop: 5,
      service: 6,
      stay: 6,
    }[category];
    const at = (x, y) => {
      const p = offset(front, normal, 0.046, x);
      return vec(p.x, y, p.z);
    };
    // Wider stores have two window displays seen between the metal mullions.
    const n = span > 8.4 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const left = (0.5 - i / n) * span,
        right = left - span / n;
      batch.quad(at(left, 0.275), at(right, 0.275), at(right, 2.47), at(left, 2.47), 0xffffff);
      (batch.uv ??= []).push(0, 0, 1, 0, 1, 1, 0, 1);
      for (let k = 0; k < 4; k++)
        (batch.cell ??= []).push(kind % 2, 3 - Math.floor(kind / 2), store.open ?? 0, store.close ?? 24);
    }
    pool(
      pools,
      offset(front, normal, 0.68),
      normal,
      span * 0.77,
      3.8,
      kind === 0 || kind === 1 ? 0x9dc8ea : 0xffa953,
      0.26,
      store,
    );
  }
  function add(group, batch, material) {
    if (!batch.uv?.length) return;
    const mesh = batch.mesh(material);
    mesh.castShadow = mesh.receiveShadow = false;
    mesh.geometry.setAttribute('uv', new T.Float32BufferAttribute(batch.uv, 2));
    if (batch.cell) mesh.geometry.setAttribute('cell', new T.Float32BufferAttribute(batch.cell, 4));
    if (batch.schedule) mesh.geometry.setAttribute('schedule', new T.Float32BufferAttribute(batch.schedule, 2));
    group.add(mesh);
  }
  function finish(group, panes, pools) {
    add(group, panes, glazing);
    add(group, pools, glow);
  }
  return { windowPane, pool, finish };
};
