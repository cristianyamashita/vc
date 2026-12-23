import * as T from 'three';
import { approach, random, river, smooth } from './flight.js';

export const cycleLength = 96;
export function conditions(seconds, weather, hour) {
  const phase = seconds % cycleLength;
  const night =
    hour === 'auto' ? smooth((phase - 32) / 15) * (1 - smooth((phase - 75) / 15)) : Number(hour === 'night');
  const rain =
    weather === 'auto'
      ? smooth((phase - 15) / 6) * (1 - smooth((phase - 38) / 6))
      : Number(weather === 'rain');
  const snow =
    weather === 'auto'
      ? smooth((phase - 55) / 6) * (1 - smooth((phase - 77) / 6))
      : Number(weather === 'snow');
  return { night, rain, snow };
}
function noiseMap() {
  const n = 256,
    buf = new Uint8Array(n * n * 4),
    rng = random(457);
  for (let i = 0; i < buf.length; i++) buf[i] = rng() * 256;
  const tex = new T.DataTexture(buf, n, n);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.minFilter = T.LinearMipMapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
export function atmosphere(scene) {
  const tex = new T.TextureLoader();
  const climate = {
    night: { value: 0 },
    snow: { value: 0 },
    rain: { value: 0 },
    clock: { value: 0 },
    flash: { value: 0 },
    grain: { value: noiseMap() },
    mist: { value: new T.Color() },
    density: { value: 0.002 },
    dayMap: { value: tex.load('../alpine-rush/assets/summits.webp') },
    moonMap: { value: tex.load('../alpine-rush/assets/moon.webp') },
  };
  const sky = new T.Mesh(
    new T.SphereGeometry(1500, 48, 24),
    new T.ShaderMaterial({
      uniforms: climate,
      depthWrite: false,
      side: T.BackSide,
      vertexShader: `
      varying vec3 dir;
      void main(){
        dir=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec3 dir;
      uniform float night,rain,snow,clock,flash;
      uniform vec3 mist;
      uniform sampler2D dayMap,moonMap,grain;
      float cloud(vec2 uv){
        vec2 a=uv*.042;
        return dot(vec4(texture2D(grain,a).x,texture2D(grain,a*2.3).y,
          texture2D(grain,a*5.1).z,texture2D(grain,a*11.).w),vec4(.52,.27,.14,.07));
      }
      void main(){
        vec3 d=normalize(dir);
        vec2 uv=vec2(.54+atan(d.x,-d.z)*.572,.37+asin(d.y)*1.74);
        vec3 day=texture2D(dayMap,uv).rgb;
        vec3 moon=texture2D(moonMap,uv+vec2(.076,.027)).rgb;
        vec3 col=mix(day,moon,night);
        col=mix(col,mix(vec3(.081,.32,.62),vec3(.012,.025,.097),night),smoothstep(.96,1.38,uv.y));
        col=mix(col,mix(vec3(.84,.9,.96),vec3(.12,.21,.32),night),.14);
        float storm=max(rain,snow);
        float n=cloud(d.xz/(max(.0,d.y)+.081)*.41+clock*.005);
        vec3 vapor=mix(vec3(.24,.31,.38),vec3(.68,.75,.8),n+snow*.36);
        vapor*=1.-night*.68;
        col=mix(col,vapor,storm*(.73+.27*smoothstep(.31,.68,n)));
        vec3 linear=pow(col,vec3(2.2));
        linear=mix(linear,mist,1.-smoothstep(-.032,.12+storm*.23,d.y));
        gl_FragColor=vec4(linear+flash*.6,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = 100;
  const sun = new T.DirectionalLight(),
    hemi = new T.HemisphereLight();
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -123, right: 123, bottom: -130, top: 130, near: 0.5, far: 590 });
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.normalBias = 0.24;
  sun.shadow.bias = -0.0002;
  const rim = new T.DirectionalLight(0xb8e2ff, 0.62);
  rim.position.set(1, 0.5, 1);
  scene.fog = new T.FogExp2(0xadc5cd, 0.002);
  scene.add(sky, sun, hemi, sun.target, rim);
  const color = new T.Color();
  function update(game, prefs, dt, clock) {
    const target = conditions(game.t, prefs.weather, prefs.hour);
    for (const key in target) climate[key].value = approach(climate[key].value, target[key], 3, dt);
    const {
        night: { value: n },
        snow: { value: s },
        rain: { value: r },
      } = climate,
      cloud = r + s;
    climate.clock.value = clock;
    const f = clock % 11.3;
    const flash = r * (Math.exp(-f * 15) + 0.62 * Math.exp(-Math.abs(f - 0.27) * 19));
    climate.flash.value = flash;
    sun.target.position.set(game.x, 0, -game.s - 45);
    sun.position.copy(sun.target.position).add(new T.Vector3(-163, 166, -108));
    sun.color.set(0xffead0).lerp(color.set(0x91b8ff), n);
    sun.intensity = (3.11 - n * 2.51) * (1 - cloud * 0.82) + flash;
    hemi.color.set(0xc6e0ff).lerp(color.set(0x7aa3ee), n);
    hemi.groundColor.set(0xa2a6a4).lerp(color.set(0x5676ac), n);
    hemi.intensity = 1.34 + cloud * 0.64 - n * 0.81 + flash * 2;
    rim.intensity = 0.54 - n * 0.21;
    scene.fog.color
      .set(0xbad5e4)
      .lerp(color.set(r > s ? 0x8fabbc : 0xd6e5ea), cloud)
      .lerp(color.set(0x1c365d), n);
    const fog = 0.00213 + 0.00245 * r + 0.00272 * s + 0.00031 * n;
    scene.fog.density = fog * (prefs.view === 'top' ? 0.32 : prefs.view === 'high' ? 0.74 : 1);
    climate.density.value = scene.fog.density;
    climate.mist.value.copy(scene.fog.color);
  }
  return { climate, sky, update };
}

// The river is a ribbon in the same coordinate system as the collision course.
// Each fragment looks up a rippled projection from a camera below water level.
export function water(scene, climate) {
  const mirror = new T.PerspectiveCamera();
  const target = new T.WebGLRenderTarget(768, 432);
  const projection = new T.Matrix4();
  const banks = [],
    indices = [],
    pos = [];
  for (let i = 0; i <= 200; i++) {
    const k = 2 * i;
    pos.push(0, 0, 0, 0, 0, 0);
    banks.push(0, 0, 0, 0);
    if (i) indices.push(k - 2, k - 1, k, k - 1, k + 1, k);
  }
  const geo = new T.BufferGeometry();
  const positions = new T.Float32BufferAttribute(pos, 3);
  const distances = new T.Float32BufferAttribute(banks, 2);
  geo.setAttribute('position', positions);
  geo.setAttribute('uv', distances);
  geo.setIndex(indices);
  const surface = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { ...climate, reflections: { value: target.texture }, reflectionVP: { value: projection } },
      vertexShader: `
      varying vec3 world; varying vec4 refl; varying vec2 shore;
      uniform mat4 reflectionVP;
      void main(){
        world=position; shore=uv;
        refl=reflectionVP*vec4(position,1.);
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec3 world; varying vec4 refl; varying vec2 shore;
      uniform sampler2D grain,reflections;
      uniform float clock,night,rain,snow,density,flash;
      uniform vec3 mist;
      vec2 ripple(vec2 p){
        return texture2D(grain,p/256.).xy-.5;
      }
      void main(){
        vec2 p=world.xz;
        vec3 eye=normalize(cameraPosition-world);
        float d=length(cameraPosition-world);
        float edge=min(shore.x,shore.y);

        vec2 tide=vec2(clock*.32,clock*.87);
        vec2 wave=ripple(p*vec2(.41,1.52)+tide)*.42;
        wave+=ripple(p*vec2(1.21,4.3)-tide*1.4)*.26;
        wave+=ripple(p*vec2(3.41,8.52)+wave*.4+tide*2.1)*.18;
        wave+=ripple(p*vec2(12.,24.)-tide*3.8)*(.09+rain*.16);
        vec2 swell=ripple(p*.085+tide*.16);
        wave+=swell*.18;
        // Short cross-waves and rings left by raindrops on the open water.
        float detail=1.-smoothstep(30.,125.,d);
        wave+=vec2(sin(p.x*2.72+p.y*8.1+clock*4.+swell.x*7.),
                   cos(p.x*1.86-p.y*6.47+clock*3.+swell.y*7.))*.047*detail;
        if(rain>.02 && detail>0.){
          vec2 cell=p*1.46;
          vec2 seed=ripple(floor(cell)+.5);
          float age=fract(seed.x+clock*1.91);
          vec2 delta=fract(cell)-.5-seed*.71;
          float ring=1.-smoothstep(.0,.058,abs(length(delta)-age*.38));
          wave+=delta*ring*rain*detail*(1.-age)*1.2;
        }
        vec3 norm=normalize(vec3(wave.x*.34,1.,wave.y*.43));
        vec2 uv=refl.xy/refl.w*.5+.5;
        vec2 offset=wave*vec2(.029,.085)*(1.+rain*.68)*min(1.,116./d);
        vec3 reflected=texture2D(reflections,clamp(uv+offset,.002,.998)).rgb;
        float fresnel=pow(clamp(1.-dot(eye,norm),.0,1.),3.);
        vec3 deep=mix(vec3(.006,.102,.14),vec3(.015,.27,.25),.52+swell.x*.56+wave.x*.54);
        deep=mix(deep,vec3(.062,.38,.32),1.-smoothstep(1.,13.,edge+wave.y*3.));
        deep*=1.-.79*night-.21*rain;
        vec3 col=mix(deep,reflected,.24+.62*fresnel);
        vec3 sun=normalize(vec3(mix(-.45,.143,night),.25,-1.));
        float spec=max(.0,dot(reflect(-eye,norm),sun));
        float glitter=pow(spec,680.)*3.9+pow(spec,42.)*.148;
        col+=glitter*mix(vec3(1.,.89,.64),vec3(.063,.12,.19),night)*(1.-.97*(rain+snow));
        float foam=1.-smoothstep(.35,2.6,edge+wave.x*2.8+swell.y*.82);
        col*=.58+.42*smoothstep(.4,6.4,edge);
        col+=vec3(.65,.77,.76)*foam*(.31+wave.y)*(1.-.78*night);
        float fog=1.-exp(-density*d*density*d);
        gl_FragColor=vec4(mix(col,mist,fog)+flash*.16,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  surface.frustumCulled = false;
  scene.add(surface);
  let last = -Infinity;
  return function reflect(renderer, cam, game, sky, quality) {
    const base = Math.floor(game.s / 5) * 5 - 200;
    for (let i = 0; i <= 200; i++) {
      const s = base + 5 * i;
      const { left, right } = river(s, game.level);
      positions.setXYZ(2 * i, left - 1, 0, -s);
      positions.setXYZ(2 * i + 1, right + 1, 0, -s);
      distances.setXY(2 * i, -1, right - left + 1);
      distances.setXY(2 * i + 1, right - left + 1, -1);
    }
    positions.needsUpdate = distances.needsUpdate = true;
    const now = climate.clock.value;
    if (now >= last && now - last < (quality < 0.84 ? 0.055 : 0.026)) return;
    last = now;
    const width = Math.round((quality < 0.84 ? 480 : 880) * Math.min(1, cam.aspect));
    target.setSize(width, Math.round(width / cam.aspect));
    mirror.copy(cam);
    mirror.layers.set(0);
    mirror.position.y *= -1;
    mirror.rotation.x *= -1;
    mirror.rotation.z *= -1;
    mirror.updateMatrixWorld();
    projection.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
    const auto = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    surface.visible = false;
    sky.position.copy(mirror.position);
    renderer.setRenderTarget(target);
    renderer.render(scene, mirror);
    renderer.setRenderTarget(null);
    surface.visible = true;
    sky.position.copy(cam.position);
    renderer.shadowMap.autoUpdate = auto;
  };
}
