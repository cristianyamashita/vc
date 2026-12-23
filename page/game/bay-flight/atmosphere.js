import * as T from 'three';
import { random } from './landscape.js';
import { at, runway } from './geography.js';
import { canvasTexture } from './aircraft.js';

const noise = `
float hash(vec2 v) {
 vec3 p=fract(v.xyx*vec3(.1031,.103,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float noise(vec2 x){
 vec2 i=floor(x),f=fract(x);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 x){
 float n=0.;
 float amp=.53;
 for(int i=0;i<5;i++){n+=noise(x)*amp;x=mat2(1.6,1.2,-1.2,1.6)*x+5.12;amp*=.5;}
 return n;
}`;
// Use Three's depth transform in every shader, including the mirror camera.
// Linear depth loses metres of precision across the 62 km viewing range.
const depthVertex = `
#include <common>
#include <logdepthbuf_pars_vertex>
`;
const vertex =
  depthVertex +
  `
varying vec3 world;
void main(){
 world=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
 #include <logdepthbuf_vertex>
}`;
const uniforms = `
#include <logdepthbuf_pars_fragment>
varying vec3 world;
uniform float clock,cloud,night,dusk,haze;
uniform vec3 sun,horizon;
`;
const skyShader =
  uniforms +
  noise +
  `
void main(){
 vec3 d=normalize(world-cameraPosition);
 float a=max(0.,dot(d,sun));
 float y=max(0.,d.y);
 vec3 zenith=mix(vec3(.055,.295,.69),vec3(.028,.065,.19),dusk);
 zenith=mix(zenith,vec3(.003,.006,.023),night);
 vec3 col=mix(horizon,zenith,1.-exp(-y*4.4));
 vec3 ray=mix(vec3(1.,.9,.69),vec3(1.,.38,.083),dusk)*(1.-night);
 col+=ray*(.38*pow(a,7.)+.44*pow(a,50.)+2.8*pow(a,680.)+12.*smoothstep(.99982,.99993,a));
 vec2 uv=d.xz*1.43/max(.027,y+.016)+vec2(clock*.005,2.);
 float value=fbm(uv);
 float f=smoothstep(.623-.42*cloud,.76-.4*cloud,value+.1*fbm(uv*4.));
 float bright=clamp(1.1-2.3*(value-.45)+.42*pow(a,6.),.16,1.18);
 vec3 cover=mix(vec3(.48,.61,.78),vec3(1.14,1.13,1.09),bright);
 cover=mix(cover,vec3(.98,.36,.14)*bright+.03,dusk*.78);
 cover*=1.-cloud*.56;
 cover*=1.-.927*night;
 col=mix(col,cover,f*smoothstep(.014,.12,y));
 col=mix(col,horizon,cloud*.44);
 col+=step(.99945,hash(floor(d.xy*900.+d.z*28.)))*night*(1.-cloud)*smoothstep(.08,.3,y);
 gl_FragColor=vec4(col,1.);
 #include <logdepthbuf_fragment>
 #include <colorspace_fragment>
}`;
const seaShader =
  uniforms +
  noise +
  `
uniform sampler2D mirrorMap;
uniform mat4 mirrorMatrix;
uniform float breeze;
void main(){
 vec3 view=normalize(world-cameraPosition);
 float dist=length(world-cameraPosition);
 vec2 p=world.xz;
 float t=clock*(.7+breeze);
 vec2 drift=vec2(t*1.43,-t*.4);
 // Fade wavelengths below the pixel footprint, especially at grazing angles.
 float span=max(length(dFdx(p)),length(dFdy(p)));
 float fine=1.-smoothstep(.9,4.,span);
 float coarse=1.-smoothstep(3.,19.,span);
 float n=coarse*(noise((p+drift)*vec2(.073,.14))-.5)+fine*.52*(noise((p-drift)*.31)-.5);
 float n2=coarse*(noise((p+drift)*vec2(.035,.09)+4.)-.5)+fine*.43*(noise((p-drift)*.23)-.5);
 vec3 norm=normalize(vec3(n,1./(.14+breeze*.18),n2));
 norm=normalize(mix(norm,vec3(0.,1.,0.),.93*smoothstep(1800.,7300.,dist)));vec3 ray=refract(view,norm,.751);
 vec2 bottom=p+ray.xz*27./max(.03,-ray.y);
 float depth=fbm(bottom*.001);
 vec3 water=mix(vec3(.009,.092,.183),vec3(.017,.34,.376),smoothstep(.31,.88,depth));
 water*=1.-night*.93-cloud*.34;
 vec4 project=mirrorMatrix*vec4(world,1.);
 vec2 uv=project.xy/project.w*.5+.5;
 vec3 reflected=texture2D(mirrorMap,clamp(uv+norm.xz*vec2(.053,.22),.002,.998)).rgb;
 float fresnel=.075+.69*pow(1.-max(0.,dot(-view,norm)),4.);
 vec3 result=mix(water,reflected,clamp(fresnel,.06,.9));
 float shine=pow(max(dot(reflect(view,norm),sun),0.),630.);
 result+=vec3(1.,.82,.48)*shine*(1.-cloud)*(1.-night)*5.;
 result=mix(result,horizon,1.-exp(-haze*haze*dist*dist));
 gl_FragColor=vec4(result,1.);
 #include <logdepthbuf_fragment>
 #include <colorspace_fragment>
}`;
function precipitation(scene) {
  const geo = new T.BufferGeometry(),
    rand = random(58);
  const points = new Float32Array(2400 * 3);
  for (let i = 0; i < points.length; i++) points[i] = (rand() - 0.5) * 70;
  geo.setAttribute('position', new T.BufferAttribute(points, 3));
  const mat = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 }, snow: { value: 0 }, wind: { value: new T.Vector3() } },
    transparent: true,
    depthWrite: false,
    vertexShader:
      depthVertex +
      `
   uniform float clock,snow;
   uniform vec3 wind;
   void main(){
     vec3 offset=position+(wind-vec3(0.,mix(23.,3.,snow),0.))*clock;
     vec3 p=mod(offset-cameraPosition+35.,70.)-35.;
     p.x+=snow*sin(position.y+clock);
     vec4 v=viewMatrix*vec4(cameraPosition+p,1.);
     gl_Position=projectionMatrix*v;
     #include <logdepthbuf_vertex>
     gl_PointSize=clamp(290./max(1.,-v.z),3.,mix(42.,7.,snow));
   }`,
    fragmentShader: `
    #include <logdepthbuf_pars_fragment>
    uniform float snow;
    void main(){
     #include <logdepthbuf_fragment>
     vec2 p=gl_PointCoord-.5;
     p.x+=p.y*.21;
     float alpha=1.-smoothstep(.15,.46,length(p*vec2(mix(11.,1.,snow),1.)));
     gl_FragColor=vec4(.93,.97,1.,alpha*mix(.48,.85,snow));
    }`,
  });
  const set = new T.Points(geo, mat);
  set.frustumCulled = false;
  scene.add(set);
  return (s, t, above) => {
    set.visible = !above && ['snow', 'rain', 'storm'].includes(s.weather.kind);
    mat.uniforms.clock.value = t;
    mat.uniforms.wind.value.set(s.wind.x, 0, s.wind.z);
    mat.uniforms.snow.value = Number(s.weather.kind === 'snow');
  };
}
// A soft contact shadow preserves the silhouette at runway scale even
// when distant building shadows are disabled on slower devices.
function contactShadow(scene) {
  const map = canvasTexture(512, 512, (c) => {
    c.filter = 'blur(5px)';
    c.fillStyle = '#060e1a';
    c.beginPath();
    c.ellipse(256, 256, 26, 237, 0, 0, Math.PI * 2);
    c.fill();
    for (const side of [-1, 1]) {
      c.save();
      c.translate(256, 0);
      c.scale(side, 1);
      c.beginPath();
      c.moveTo(0, 185);
      c.lineTo(498 / 2, 305);
      c.lineTo(243, 337);
      c.lineTo(0, 292);
      c.fill();
      c.beginPath();
      c.moveTo(0, 399);
      c.lineTo(98, 456);
      c.lineTo(98, 478);
      c.lineTo(0, 454);
      c.fill();
      c.fillRect(74, 210, 29, 61);
      c.restore();
    }
  });
  const m = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  scene.add(m);
  return (s, sun, cloud, night) => {
    const r = s.agl < 67 && runway(s, 32);
    m.visible = !!r;
    if (!r) return;
    m.scale.set(s.a.span * 1.07, s.a.length * 1.08, 1);
    const k = ((s.y - r.y) * 0.77) / Math.max(0.34, sun.y);
    m.position.set(s.x - k * sun.x, r.y + 0.38, s.z - k * sun.z);
    m.rotation.set(-Math.PI / 2, -s.h, 0, 'YXZ');
    m.material.opacity = (1 - Math.max(0, s.agl) / 67) * (0.56 - cloud * 0.28 - night * 0.23);
  };
}

// Low cloud banks drift with the air mass. The same altitude band sets
// visibility from inside the layer and cuts precipitation above it.
function cloudLayer(scene) {
  const rand = random(110);
  const map = canvasTexture(256, 128, (c) => {
    for (let i = 0; i < 180; i++) {
      const x = 37 + rand() * 182,
        y = 77 + rand() * 7 - Math.sin(((x - 37) / 182) * Math.PI) * rand() * 44;
      const radius = 13 + rand() * 23;
      const g = c.createRadialGradient(x, y, 1, x, y, radius);
      const l = Math.round(255 - (y - 33) * 1.1);
      g.addColorStop(0, 'rgba(' + l + ',' + l + ',255,.48)');
      g.addColorStop(1, 'rgba(240,250,255,0)');
      c.fillStyle = g;
      c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
  });
  const clouds = Array.from({ length: 92 }, () => {
    const m = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: true }));
    const w = 1850 + rand() * 3900;
    m.scale.set(w, 0.29 * w, 1);
    scene.add(m);
    return { m, x: rand() * 35000, z: rand() * 35000, dy: rand() * 400 };
  });
  let dxWind = 0,
    dzWind = 0,
    previous = 0;
  return (s, t, night, dusk) => {
    dxWind += (t - previous) * s.wind.x;
    dzWind += (t - previous) * s.wind.z;
    previous = t;
    const density = s.weather.cloud;
    const base = 2100 - density * 1450;
    const inside = Math.max(0, 1 - Math.abs(s.y - base - 230) / 485);
    const above = s.y > base + 760;
    for (let i = 0; i < clouds.length; i++) {
      const { m, x, z, dy } = clouds[i];
      m.visible = i < clouds.length * Math.max(0, (density - 0.12) / 0.88);
      if (!m.visible) continue;
      const wrap = (d) => d - 35000 * Math.floor(d / 35000 + 0.5);
      const dx = wrap(x + dxWind - s.x),
        dz = wrap(z + dzWind - s.z);
      m.position.set(s.x + dx, base + dy, s.z + dz);
      m.material.color.set(night ? 0x42496a : dusk ? 0xffddbf : 0xf5fafc);
      m.material.opacity = Math.min(1, Math.hypot(dx, dz) / 1400) * (0.51 + density * 0.46);
    }
    return { inside: inside * density * density, above };
  };
}
export function environment(scene, gpu) {
  scene.fog = new T.FogExp2(0xbddbf5, 0.000068);
  const hemi = new T.HemisphereLight(0xe1f2ff, 0xa7b5ce, 1.62);
  const key = new T.DirectionalLight(0xffedd2, 2.1);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {
    left: -2450,
    right: 2450,
    top: 2450,
    bottom: -2450,
    near: 200,
    far: 11900,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -0.00023;
  key.shadow.normalBias = 1.3;
  scene.add(hemi, key, key.target);
  const lamp = new T.SpotLight(0xffefcc, 0, 360, 0.26, 0.84, 1.3);
  scene.add(lamp, lamp.target);
  const rt = new T.WebGLRenderTarget(512, 288, { depthBuffer: true });
  const V = (value) => ({ value });
  const env = {
    clock: V(0),
    cloud: V(0.2),
    night: V(0),
    snow: V(0),
    wet: V(0),
    dusk: V(0),
    sun: V(new T.Vector3()),
    horizon: V(scene.fog.color),
    mirrorMap: V(rt.texture),
    mirrorMatrix: V(new T.Matrix4()),
    haze: V(0.000068),
    breeze: V(0.1),
  };
  const sky = new T.Mesh(
    new T.SphereGeometry(54000, 36, 18),
    new T.ShaderMaterial({
      uniforms: env,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: vertex,
      fragmentShader: skyShader,
    }),
  );
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  const sea = new T.Mesh(
    new T.PlaneGeometry(100000, 100000, 64, 64),
    new T.ShaderMaterial({ uniforms: env, vertexShader: vertex, fragmentShader: seaShader }),
  );
  sea.rotation.x = -Math.PI / 2;
  scene.add(sky, sea);
  const precip = precipitation(scene),
    shadow = contactShadow(scene),
    banks = cloudLayer(scene);
  const virtual = new T.PerspectiveCamera(),
    dir = new T.Vector3();
  let lastShadow = '',
    lastMirror = -10;
  function paint(cam, s, t, light, plane, cheap) {
    const night = +(light === 'night'),
      dusk = +(light === 'sunset'),
      cloud = s.weather.cloud;
    const lightning =
      s.weather.kind === 'storm' && Math.sin(s.time * 1.6) > 0.978 && Math.sin(s.time * 32) > 0.1;
    const sun = env.sun.value.set(dusk ? -0.99 : -0.38, dusk ? 0.12 : 0.62, dusk ? -0.14 : 0.67).normalize();
    const { inside, above } = banks(s, t, night, dusk);
    shadow(s, sun, cloud, night);
    env.clock.value = t;
    env.cloud.value = above ? 0.11 : cloud;
    env.night.value = night;
    env.dusk.value = dusk;
    env.wet.value = Number(['rain', 'storm'].includes(s.weather.kind));
    env.snow.value = Number(s.weather.kind === 'snow');
    env.breeze.value = s.weather.wind / 35;
    scene.fog.color
      .set(night ? 0x152640 : dusk ? 0xffb078 : 0xc1e2f9)
      .lerp(new T.Color(0x8a9da8), cloud * 0.78 * (1 - night));
    scene.fog.density = env.haze.value =
      (0.000061 + (above ? 0 : 0.00032 * cloud ** 4) + inside * 0.0034) *
      (s.weather.kind === 'snow' ? 1.5 : 1);
    hemi.intensity = night ? 0.36 : lightning ? 4 : dusk ? 1.21 : 1.77;
    hemi.color.set(dusk ? 0xffd8ca : 0xe0f0ff);
    key.color.set(night ? 0x85b2fe : dusk ? 0xffaf65 : 0xffefda);
    key.intensity = (night ? 0.7 : 2.35) * (1 - cloud * 0.88);
    const ahead = at(s, 79);
    lamp.position.set(s.x, s.y, s.z);
    lamp.target.position.set(ahead.x, s.y + Math.sin(s.pitch - 0.093) * 79, ahead.z);
    lamp.intensity = s.lights && s.agl < 140 ? (night ? 4200 : 1200) : 0;
    const x = Math.round(s.x / 340) * 340,
      z = Math.round(s.z / 340) * 340;
    key.target.position.set(x, 70, z);
    key.position.copy(sun).multiplyScalar(6000).add(key.target.position);
    const cache = [x, z, light, plane.uuid].join();
    gpu.shadowMap.enabled = !cheap;
    gpu.shadowMap.needsUpdate = cache !== lastShadow;
    lastShadow = cache;
    sea.position.set(cam.position.x, 0.34, cam.position.z);
    cam.updateMatrixWorld();
    precip(s, t, above);
    if (t - lastMirror > (cheap ? 0.38 : 0.092) || t < lastMirror || gpu.shadowMap.needsUpdate) {
      lastMirror = t;
      virtual.copy(cam);
      virtual.position.y *= -1;
      virtual.up.set(0, 1, 0).applyQuaternion(cam.quaternion);
      virtual.up.y *= -1;
      cam.getWorldDirection(dir);
      dir.y *= -1;
      virtual.lookAt(dir.add(virtual.position));
      virtual.updateMatrixWorld();
      env.mirrorMatrix.value.multiplyMatrices(virtual.projectionMatrix, virtual.matrixWorldInverse);
      const visible = plane.visible;
      plane.visible = false;
      sea.visible = false;
      sky.position.copy(virtual.position);
      gpu.setRenderTarget(rt);
      gpu.render(scene, virtual);
      gpu.setRenderTarget(null);
      sea.visible = true;
      plane.visible = visible;
    }
    sky.position.copy(cam.position);
    gpu.render(scene, cam);
  }
  return { env, paint };
}
