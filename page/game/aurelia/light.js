import * as T from 'three';
import { clamp } from './world.js';

// The opaque colour and its depth remain available to the water. Project a
// second, lower resolution camera into the river, then grade both together.
const screen = `
  varying vec2 vUv;
  void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
const riverShader = `
  varying vec2 vUv;
  uniform sampler2D baseMap, zMap, mirrorMap, skyNoise;
  uniform vec3 eye, sunDir, sunHue, mist;
  uniform vec4 wakes[3];
  uniform float waveTime, snow, night, reflected, hi, focus, overcast;
  uniform vec2 texel;
  uniform mat4 fromScreen, toMirror;
  uniform vec2 depthAB;
  float viewZ(vec2 uv){
    return depthAB.y/(depthAB.x-texture2D(zMap,uv).r);
  }
  vec3 unproject(vec2 uv,float depth) {
    vec4 p=fromScreen*vec4(uv*2.-1.,depth*2.-1.,1.);
    return p.xyz/p.w;
  }
  vec3 water(vec3 bed, vec3 pixel) {
    vec3 viewRay=bed-eye;
    vec3 p=eye-viewRay*(eye.y/viewRay.y);
    vec3 V=normalize(-viewRay);
    float thickness=length(p-bed);
    vec2 flow=p.xz*vec2(1.,1.66);
    float t=waveTime;
    vec4 a=texture2D(skyNoise,flow*.053-vec2(.007,.037)*t);
    vec4 b=texture2D(skyNoise,flow*vec2(.11,.23)+vec2(.009,-.045)*t+a.rb*.019);
    vec4 c=texture2D(skyNoise,(p.xz+vec2(.25*t,-t*.34))*.31);
    vec2 ripples=(a.rg-.5)*.64+(b.gb-.5)*.57+(c.br-.5)*.25;
    float foam=0.;
    for(int i=0;i<3;i++){
      vec2 relative=p.xz-wakes[i].xy;
      vec2 heading=wakes[i].zw;
      float tail=1.32-dot(relative,heading);
      if(tail<0. || tail>10.)continue;
      vec2 sideways=vec2(heading.y,-heading.x);
      float across=dot(relative,sideways);
      float ridge=abs(across)-tail*.231-(a.b-.5)*.17;
      float decay=1.-smoothstep(.31,9.89,tail);
      float band=(1.-smoothstep(.02,.31,abs(ridge)))*decay;
      ripples+=sign(across)*sideways*band*.82;
      foam+=band*(.21+.52*b.r);
      foam+=decay*.27*c.r*(1.-smoothstep(.12,.691,abs(across)));
    }
    if(overcast>.5&&snow<.58){
      vec2 drop=p.xz*1.31;
      float phase=fract(t*1.31+texture2D(skyNoise,(floor(drop)+.5)/256.).a);
      vec2 radial=fract(drop)-.5;
      float front=length(radial)-phase*.433;
      float ring=(1.-smoothstep(.001,.054,abs(front)))*(1.-phase);
      ripples+=radial*ring*1.89;
      foam+=ring*.144;
    }
    vec3 N=normalize(vec3(ripples.x*.54,1.,ripples.y*.70));
    float f=pow(1.-max(dot(N,V),0.),3.);
    float fresnel=.26+.66*f;
    vec4 mirror=toMirror*vec4(p,1.);
    vec2 uv=mirror.xy*.5/mirror.w+.5;
    vec3 sky=mix(mist,vec3(.15,.45,.78),.45);
    vec3 m=texture2D(mirrorMap,clamp(uv+ripples*vec2(.031,.071),.001,.999)).rgb;
    float weight=smoothstep(.0,.07,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
    m=mix(sky,m,weight*reflected);
    // Snell's law. Offset according to submerged distance and reject a
    // displaced sample if it would drag an above-water object into the river.
    vec3 ray=refract(-V,N,.7502);
    vec2 d=(ray.xz+V.xz)*.017*min(2.,thickness)+ripples*.012;
    vec2 bent=clamp(vUv+d,.001,.999);
    vec3 source=unproject(bent,texture2D(zMap,bent).r);
    vec3 sand=source.y<.0?texture2D(baseMap,bent).rgb:pixel;
    vec3 light=mix(vec3(1.),vec3(.17,.24,.42),night);
    vec3 deep=vec3(.008,.134,.182)*light;
    vec3 tint=mix(vec3(.018,.4,.356)*light,deep,smoothstep(.36,2.57,thickness));
    vec3 color=mix(sand*vec3(.63,.985,.935),tint,1.-exp(-thickness*.94));
    color=mix(color,m,fresnel);
    float shallow=1.-smoothstep(.04,.45,thickness+.11*sin(t*2.+p.x*2.6)+.32*(a.b-.5));
    float froth=smoothstep(.48,.7,b.b*.73+c.g*.27);
    float crest=smoothstep(.978,.9995,dot(normalize(V+sunDir),N));
    float sparkling=smoothstep(.74,.91,b.b*.65+c.g*.35)*.21;
    color+=light*(vec3(.53,.74,.78)*shallow*(.2+.86*froth)+sparkling);
    color+=light*vec3(.55,.88,.94)*foam;
    color+=sunHue*(crest*1.52+.18*pow(max(dot(reflect(-V,N),sunDir),0.),55.))*(1.-.75*overcast);
    color+=vec3(.031,.056,.066)*smoothstep(.16,.78,a.b)*(1.-night);
    return mix(pixel,color,smoothstep(.0,.09,thickness));
  }
  float occlusion(vec2 uv,float z) {
    vec2 duv=texel*clamp(420./z,2.2,15.);
    // Opposite samples remove a continuous slope while keeping contact shadows.
    float sum=0.;
    for(int j=0;j<4;j++){
      float a=float(j)*.7854;
      vec2 d=duv*vec2(cos(a),sin(a))*(j==0||j==2?.68:1.);
      float h0=z-viewZ(uv+d),h1=z-viewZ(uv-d);
      sum+=clamp((h0+h1-.065)*2.2,0.,1.)*(1.-smoothstep(.54,2.8,max(abs(h0),abs(h1))));
    }
    return 1.-.073*sum;
  }
  void main(){
    float z=texture2D(zMap,vUv).x;
    vec3 p=unproject(vUv,z);
    vec3 color=texture2D(baseMap,vUv).rgb;
    if(p.y<0.&&z<.99999)color=water(p,color);
    else if(hi>.5&&z<.99999)color*=occlusion(vUv,depthAB.y/(depthAB.x-z));
    if(hi>.5){
      vec3 halo=vec3(.0);
      float defocus=smoothstep(.45,1.9,abs(viewZ(vUv)/focus-1.));
      for(int i=0;i<6;i++){
        float a=float(i)*1.0472;
        halo+=texture2D(baseMap,vUv+texel*vec2(cos(a),sin(a))*(1.65+defocus*1.97)).rgb;
      }
      halo/=6.;
      if(p.y>.0)color=mix(color,halo,defocus*.77);
      color+=max(halo-vec3(.64),vec3(0.))*.16;
    }
    // A gentle shoulder retains the warm brick colour even in direct sun.
    color*=vec3(.97,1.01,1.055);
    color=mix(vec3(dot(color,vec3(.2126,.7152,.0722))),color,1.02);
    color=max(vec3(.0),color);
    color=(color*(2.01*color+.099))/(color*(1.66*color+.74)+.103);
    vec2 edge=(vUv-.5)*1.42;
    color*=1.-.20*pow(dot(edge,edge),1.32);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }
`;

const sunSettings = {
  day: [[-0.82, 0.81, 0.13], 0xffe8c4, 3.68, 0xb9d7ff, 0xd9b991, 1.26, 0xc7deee],
  dusk: [[-0.92, 0.37, -0.28], 0xffa25a, 3.47, 0xe4c3c5, 0xbf7d62, 1.31, 0xffbd91],
  night: [[0.35, 0.73, -0.68], 0x79aeff, 1.09, 0x859ade, 0x826393, 0.84, 0x24365d],
};
function sunRig(scene, u) {
  const sun = new T.DirectionalLight(0xfff4d8);
  const hemi = new T.HemisphereLight(0xc4ddff, 0xd2b894);
  sun.castShadow = true;
  sun.shadow.bias = -0.00026;
  sun.shadow.normalBias = 0.034;
  sun.shadow.radius = 2;
  Object.assign(sun.shadow.camera, { near: 5, far: 250 });
  scene.fog = new T.Fog(0xd8e1fa, 30, 155);
  scene.background = scene.fog.color;
  scene.add(sun, hemi, sun.target);
  const sky = new T.Mesh(
    new T.SphereGeometry(331, 28, 14),
    new T.ShaderMaterial({
      uniforms: u,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 direction;void main(){direction=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 direction;uniform vec3 mist,sunDir,sunHue;uniform sampler2D skyNoise;
      uniform float waveTime,night,overcast;
      void main(){
        vec3 V=normalize(direction);float h=max(0.,V.y);
        vec2 uv=V.xz/(h+.082)*.063+waveTime*vec2(.0012,.0006);
        vec3 zenith=mix(vec3(.025,.193,.57),vec3(.003,.006,.034),night);
        vec3 sky=mix(mist,zenith,1.-exp(-h*4.2));
        float cloud=smoothstep(.51-overcast*.28,.79-overcast*.23,texture2D(skyNoise,uv).g);
        sky=mix(sky,mist*1.47,cloud*smoothstep(.05,.18,h));
        float sun=max(.0,dot(V,sunDir));
        sky+=sunHue*(pow(sun,75.)*.4+pow(sun,520.)+smoothstep(.9994,.9998,sun)*3.);
        gl_FragColor=vec4(sky,1.);
      }`,
    }),
  );
  sky.renderOrder = -100;
  sky.frustumCulled = false;
  scene.add(sky);
  let last = '',
    size = 0;
  const focus = new T.Vector3(999, 0, 999);
  function lighting(settings, look, dist) {
    const { light, weather, quality } = settings;
    const wet = weather === 'rain',
      night = light === 'night';
    // Fog follows the lens, including between cached sun/shadow updates.
    scene.fog.near = dist * (wet ? 0.78 : 0.93);
    scene.fog.far = dist + (wet ? 94 : night ? 125 : 144);
    u.gaze.value.copy(look);
    const extent = dist > 72 ? 66 : dist > 39 ? 42 : 27;
    const config = [light, weather, quality, extent].join('/');
    if (last === config && focus.distanceTo(look) < extent * 0.23) return false;
    last = config;
    focus.copy(look);
    const [dir, tint, power, hue, ground, ambient, fog] = sunSettings[light];
    u.night.value = night ? 1 : light === 'dusk' ? 0.41 : 0;
    u.wind.value = wet ? 1.54 : 0.83;
    u.overcast.value = wet ? 1 : 0;
    u.sunDir.value.set(...dir).normalize();
    u.sunHue.value.set(tint).multiplyScalar(night ? 0.18 : 1);
    sun.color.set(tint);
    sun.intensity = power * (wet ? 0.37 : 1);
    hemi.color.set(hue);
    hemi.groundColor.set(ground);
    hemi.intensity = ambient * (wet ? 1.17 : 1);
    scene.fog.color.set(fog).lerp(new T.Color(night ? 0x425175 : 0xb1c0ce), wet ? 0.78 : 0);
    u.mist.value.copy(scene.fog.color);
    const shadowSize = quality === 'high' ? 3072 : quality === 'eco' ? 1024 : 2048;
    if (size !== shadowSize) {
      size = shadowSize;
      sun.shadow.mapSize.set(size, size);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    Object.assign(sun.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent });
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.copy(look);
    sun.position.copy(look).addScaledVector(u.sunDir.value, 128);
    return true;
  }
  return { sky, lighting, sun };
}

export function compositor(canvas, scene, camera, u) {
  const gpu = new T.WebGLRenderer({
    canvas,
    alpha: false,
    powerPreference: 'high-performance',
    antialias: false,
  });
  gpu.shadowMap.enabled = true;
  gpu.shadowMap.type = T.PCFSoftShadowMap;
  gpu.shadowMap.autoUpdate = false;
  gpu.shadowMap.needsUpdate = true;
  const { lighting, sky, sun } = sunRig(scene, u);
  const clip = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const mirror = camera.clone(),
    target = new T.Vector3(),
    last = new T.Matrix4();
  const floating = gpu.extensions.has('EXT_color_buffer_float');
  const image = new T.WebGLRenderTarget(1, 1, {
    type: floating ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  });
  const reflection = new T.WebGLRenderTarget(1, 1);
  const m = {
    ...u,
    baseMap: { value: image.texture },
    zMap: { value: image.depthTexture },
    mirrorMap: { value: reflection.texture },
    eye: { value: camera.position },
    fromScreen: { value: new T.Matrix4() },
    toMirror: { value: new T.Matrix4() },
    depthAB: { value: new T.Vector2() },
    texel: { value: new T.Vector2() },
    reflected: { value: 1 },
    focus: { value: 50 },
    hi: { value: 1 },
  };
  const post = new T.ShaderMaterial({
    uniforms: m,
    vertexShader: screen,
    fragmentShader: riverShader,
    depthTest: false,
    depthWrite: false,
  });
  const full = new T.Mesh(new T.PlaneGeometry(2, 2), post);
  const postScene = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  full.frustumCulled = false;
  postScene.add(full);
  let dirty = true,
    stamp = -9;
  function resize(w, h, settings, scale = 1) {
    const high = settings.quality === 'high',
      eco = settings.quality === 'eco';
    const ratio = clamp(devicePixelRatio, 1, high ? 2 : eco ? 1 : 1.56) * scale;
    const a = Math.max(2, Math.round(w * ratio)),
      b = Math.max(2, Math.round(h * ratio));
    gpu.setSize(a, b, false);
    const samples = eco ? 0 : Math.min(gpu.capabilities.maxSamples, high || ratio < 1.35 ? 4 : 2);
    if (image.samples !== samples) {
      image.samples = samples;
      image.dispose();
    }
    image.setSize(a, b);
    m.texel.value.set(1 / a, 1 / b);
    reflection.setSize(
      Math.max(2, Math.ceil(a * (high ? 0.64 : 0.39))),
      Math.max(2, Math.ceil(b * (high ? 0.64 : 0.39))),
    );
    m.hi.value = eco ? 0 : 1;
    m.reflected.value = eco ? 0 : 1;
    dirty = true;
  }
  function draw(t, settings, look, dist, prepare) {
    const refresh = lighting(settings, look, dist);
    u.waveTime.value = t;
    camera.updateMatrixWorld();
    sky.position.copy(camera.position);
    m.fromScreen.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    m.depthAB.value.set(
      camera.far / (camera.far - camera.near),
      (camera.near * camera.far) / (camera.far - camera.near),
    );
    m.focus.value = dist;
    gpu.shadowMap.needsUpdate = refresh || dirty;
    prepare(camera, gpu.shadowMap.needsUpdate);
    gpu.setRenderTarget(image);
    gpu.render(scene, camera);
    if (m.reflected.value && (refresh || dirty || !last.equals(camera.matrixWorld) || t - stamp > 0.21)) {
      stamp = t;
      last.copy(camera.matrixWorld);
      mirror.position.copy(camera.position);
      mirror.position.y *= -1;
      target.copy(look);
      target.y *= -1;
      mirror.up.set(0, -1, 0);
      mirror.lookAt(target);
      mirror.projectionMatrix.copy(camera.projectionMatrix);
      mirror.updateMatrixWorld();
      m.toMirror.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
      sky.position.copy(mirror.position);
      gpu.clippingPlanes = [clip];
      gpu.setRenderTarget(reflection);
      gpu.render(scene, mirror);
      gpu.clippingPlanes = [];
    }
    dirty = false;
    gpu.setRenderTarget(null);
    gpu.render(postScene, ortho);
  }
  return {
    resize,
    draw,
    gpu,
    mark() {
      dirty = true;
    },
    dispose() {
      image.dispose();
      reflection.dispose();
      full.geometry.dispose();
      post.dispose();
      sky.geometry.dispose();
      sky.material.dispose();
      sun.shadow.dispose();
      gpu.dispose();
      gpu.forceContextLoss();
    },
  };
}
