import * as T from 'three';
import { channel, bank, waterLevel, random, PI, TAU } from './world.js';

// A crown is a set of overlapping branch sprays. A cutout also casts
// dappled shadows through the gaps, including in the reflected view.
export function nursery(add, canvas) {
  const rng = random(8572),
    plane = new T.PlaneGeometry(),
    branch = new T.CylinderGeometry(0.32, 0.54, 1, 8);
  const up = new T.Vector3(0, 1, 0);
  const foliage = [
    ['#21381a', '#426323', '#548229', '#739931', '#a8bb4d'],
    ['#152b22', '#254b2b', '#376930', '#6b9030', '#a6b64c'],
    ['#311830', '#973e55', '#df7985', '#f5a9b4', '#ffe3df'],
  ].map((palette) => {
    const map = canvas(384, 384, (c) => {
      for (let j = 0; j < 110; j++) {
        let a = j * 2.4,
          r = 141 * Math.sqrt(rng()),
          cx = 192 + r * Math.cos(a),
          cy = 192 + r * Math.sin(a);
        let value = 1.8 + (190 - cy) / 115 + rng() * 1.7 - 1;
        for (let k = 0; k < 85; k++) {
          let t = rng() * TAU,
            d = 41 * Math.sqrt(rng()),
            x = cx + Math.cos(t) * d,
            y = cy + Math.sin(t) * d;
          c.fillStyle = palette[Math.max(0, Math.min(4, Math.floor(value + (cy - y) / 32 + rng() * 0.95)))];
          c.beginPath();
          c.ellipse(x, y, 3 + rng() * 5, 2 + rng() * 2.4, t + 1, 0, TAU);
          c.fill();
        }
      }
    });
    return new T.MeshStandardMaterial({
      map,
      alphaTest: 0.45,
      side: T.DoubleSide,
      roughness: 0.94,
      emissiveMap: map,
      emissive: 0x626861,
    });
  });
  const nurseryRandom = rng;
  function spray(x, y, z, w, h, type, count, rng = nurseryRandom) {
    let a = rng() * PI;
    for (let i = 0; i < count; i++) {
      let rotation = new T.Quaternion().setFromEuler(
        new T.Euler((rng() - 0.5) * 1.2, a + (i * PI) / count, (rng() - 0.5) * 0.8, 'YXZ'),
      );
      add(foliage[type], x, y, z, w, h, 1, plane, rotation, 'leaf');
    }
  }
  function tree(x, z, y, k = 1, flower = false, distant = false, rng = nurseryRandom) {
    let type = flower ? 2 : rng() > 0.52 ? 0 : 1;
    add(0x48342a, x, y + 2 * k - 0.13, z, 0.41 * k, 4.5 * k, 0.41 * k, branch);
    if (distant) {
      spray(x, y + 5 * k, z, 6 * k, 6 * k, type, 2, rng);
      return;
    }
    for (let i = 0; i < 7; i++) {
      let a = i * 2.39,
        x1 = k * Math.cos(a) * (1.05 + rng() * 0.85),
        z1 = k * Math.sin(a) * 1.57;
      let h = (2.16 + rng() * 0.7) * k,
        l = k * (1.55 + rng() * 1.24);
      let v = new T.Vector3(x1, l, z1);
      add(
        0x49362a,
        x + x1 / 2,
        y + h + l / 2,
        z + z1 / 2,
        0.183 * k,
        v.length(),
        0.183 * k,
        branch,
        new T.Quaternion().setFromUnitVectors(up, v.normalize()),
      );
      spray(x + x1, y + h + l + 0.53 * k, z + z1, (3 + rng()) * k, (3.45 + rng()) * k, type, 3, rng);
    }
    spray(x, y + 6.3 * k, z, 4.1 * k, 4.2 * k, type, 4, rng);
  }
  return { tree, spray };
}

// Reflection coordinates come from the actual reflected camera, including
// its handedness. The waterline lies below the decks and the quay paths.
export function riverSurface(scene, gpu) {
  const target = new T.WebGLRenderTarget(640, 360, {
    type: gpu.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
  });
  const mirror = new T.PerspectiveCamera(),
    direction = new T.Vector3();
  const uniforms = {
    impact: { value: new T.Vector3(0, 0, -1) },
    projection: { value: new T.Matrix4() },
    reflection: { value: target.texture },
    clock: { value: 0 },
    strength: { value: 0 },
    cloud: { value: 0 },
    dusk: { value: 0 },
    day: { value: 1 },
    haze: { value: scene.fog.color },
    density: { value: 0 },
    sun: { value: new T.Vector3() },
  };
  const geometry = new T.PlaneGeometry(1, 1, 1, channel.length - 1);
  const vertices = geometry.attributes.position;
  channel.forEach(({ z, left, right }, i) => {
    vertices.setXYZ(2 * i, left - 0.4, waterLevel(left, z), z);
    vertices.setXYZ(2 * i + 1, right + 0.4, waterLevel(right, z), z);
  });
  const surface = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec3 world;varying vec4 projected;uniform mat4 projection;
 void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;projected=projection*p;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `uniform vec3 impact;uniform sampler2D reflection;uniform float clock,strength,day,density,cloud,dusk;uniform vec3 haze,sun;
 varying vec3 world;varying vec4 projected;
 vec2 waves(vec2 p){
 float t=clock;
 return vec2(sin(dot(p,vec2(.72,1.4))+t)+.5*cos(dot(p,vec2(3.7,-2.3))+t*1.3),
 sin(dot(p,vec2(1.3,-.9))-t)+.55*sin(dot(p,vec2(1.,2.7))-t*1.5));}
 void main(){
 vec3 view=normalize(cameraPosition-world);
 float d=distance(cameraPosition,world);
 vec2 p=world.xz;
 // Suppress wavelengths smaller than the pixel footprint in the distance.
 vec2 footprint=fwidth(p);
 float fine=1.-smoothstep(.035,.28,max(footprint.x,footprint.y));
 vec2 swell=waves(p*.62+waves(p*.24)*.38);
 vec2 w=swell+.61*waves(p*2.8+waves(p*.6))+.32*fine*waves(p*10.+swell);
 w*=1.+.26*cloud;
 vec3 n=normalize(vec3(w.x*.042,1.,w.y*.049));
 vec2 uv=projected.xy/projected.w*.5+.5+w*vec2(.0025,.0088);
 vec3 sky=mix(vec3(.037,.065,.14),mix(vec3(.21,.42,.63),vec3(1.25,.49,.18),dusk),day);
 vec3 reflected=mix(sky,textureLod(reflection,clamp(uv,.002,.998),.35+1.15*(1.-fine)).rgb,strength);
 float f=pow(1.-clamp(dot(view,n),0.,1.),4.);
 vec3 water=vec3(.008,.103,.105)*(.036+day)*(.83+.09*w.x);
 vec3 color=mix(water,reflected,.22+.64*f);
 if(impact.z>=0.){
   float edge=length(p-impact.xy)-1.1-impact.z*3.45+.23*swell.x+.13*w.y;
   float ring=exp(-abs(edge)*3.6)+.53*exp(-abs(edge+1.12)*5.);
   float foam=smoothstep(.02,1.,ring*(1.+.27*w.y+.18*w.x))*(1.-smoothstep(.3,2.4,impact.z));
   color=mix(color,vec3(.68,.89,.91)*(.12+day),foam*.82);
 }
 float glint=max(0.,dot(reflect(-view,n),sun));
 color+=mix(vec3(1.,.89,.69),vec3(1.,.45,.105),dusk)*day*(1.-cloud)*smoothstep(0.,.12,sun.y)
   *(.33*pow(glint,105.)+4.8*pow(glint,1180.));
 float hazeAmount=1.-exp(-density*density*d*d);
 gl_FragColor=vec4(mix(color,haze,hazeAmount),1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  scene.add(surface);
  let previous = -Infinity;
  // One pooled spray for the nearest impact, with ballistic droplets.
  const rng = random(614);
  const drops = Array.from({ length: 170 }, () => ({
    a: rng() * TAU,
    v: 1.2 + rng() * 3.6,
    h: 1 + rng() * 5,
    r: 0.014 + rng() ** 2 * 0.065,
    delay: rng() * 0.17,
  }));
  const spray = new T.InstancedMesh(
    new T.IcosahedronGeometry(1),
    new T.MeshStandardMaterial({
      color: 0xddffff,
      roughness: 0.24,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
    drops.length,
  );
  spray.frustumCulled = false;
  scene.add(spray);
  const matrix = new T.Matrix4();
  function splash(cars, eye) {
    let hit,
      nearest = 160;
    for (const c of cars) {
      if (!c.sinking || c.sinking.time < 0.7) continue;
      const d = Math.hypot(c.x - eye.x, c.z - eye.z);
      if (d < nearest) {
        nearest = d;
        hit = c;
      }
    }
    spray.visible = false;
    const impact = uniforms.impact.value;
    impact.z = -1;
    if (!hit) return;
    const { time } = hit.sinking;
    const age = time - 0.7;
    const { x, z } = hit.sinking.entry ?? hit;
    impact.set(x, z, age);
    if (age > 1.45) return;
    spray.position.set(x, waterLevel(x, z), z);
    let n = 0;
    for (const drop of drops) {
      const t = age - drop.delay;
      const y = drop.h * t - 4.905 * t * t;
      if (t < 0 || y < 0) continue;
      const d = 1 + drop.v * t;
      const r = drop.r * (1 - 0.44 * t);
      matrix.makeScale(r, 1.6 * r, r);
      matrix.setPosition(d * Math.cos(drop.a), y, d * Math.sin(drop.a));
      spray.setMatrixAt(n++, matrix);
    }
    spray.visible = !!n;
    spray.count = n;
    spray.instanceMatrix.needsUpdate = true;
  }
  return (camera, sky, enabled, res, high, cars) => {
    splash(cars, camera.position);
    uniforms.clock.value = sky.time.value;
    uniforms.day.value = sky.day.value;
    uniforms.sun.value.copy(sky.sun.value);
    uniforms.dusk.value = sky.dusk.value;
    uniforms.cloud.value = sky.cloud.value;
    uniforms.density.value = scene.fog.density;
    const offset = camera.position.x - (bank(camera.position.z, -1) + bank(camera.position.z, 1)) / 2;
    const distance = Math.abs(offset);
    uniforms.strength.value = enabled ? 1 - T.MathUtils.smoothstep(distance, 210 * res, 330 * res) : 0;
    // No second scene pass when looking away from the river. Reuse the
    // last projection for intermediate frames on adaptive graphics.
    camera.getWorldDirection(direction);
    if (camera.position.z < -1775 || (distance > 96 && Math.sign(offset) * direction.x > 0.86))
      uniforms.strength.value = 0;
    if (!uniforms.strength.value) {
      previous = -Infinity;
      return;
    }
    if (sky.time.value > previous && sky.time.value - previous < (high ? 0.024 : res < 0.8 ? 0.1 : 0.048))
      return;
    previous = sky.time.value;
    const width = high ? 1280 : res > 0.8 ? 768 : 448;
    target.setSize(width, Math.min(960, Math.round(width / camera.aspect)));
    mirror.position.copy(camera.position);
    mirror.position.y = -5.8 - camera.position.y;
    direction.y *= -1;
    mirror.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    mirror.up.y *= -1;
    mirror.lookAt(direction.add(mirror.position));
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    mirror.updateMatrixWorld();
    uniforms.projection.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
    const auto = gpu.shadowMap.autoUpdate,
      saved = gpu.getRenderTarget();
    try {
      surface.visible = false;
      gpu.shadowMap.autoUpdate = false;
      gpu.setRenderTarget(target);
      gpu.render(scene, mirror);
    } finally {
      gpu.shadowMap.autoUpdate = auto;
      gpu.setRenderTarget(saved);
      surface.visible = true;
    }
  };
}

// Environment lighting for the clear coat, chrome and glazing. The city
// panorama is baked once, unlike the live planar reflection on the river.
export function skyline(gpu, canvas) {
  const rng = random(483);
  const map = canvas(2048, 1024, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 1024);
    for (let [x, color] of [
      [0, '#6c9ede'],
      [0.34, '#aad1fa'],
      [0.5, '#fff6db'],
      [0.501, '#b0aaa0'],
      [0.7, '#7a7874'],
      [1, '#363942'],
    ])
      sky.addColorStop(x, color);
    c.fillStyle = sky;
    c.fillRect(0, 0, 2048, 1024);
    for (let x = 0; x < 2048;) {
      const width = 56 + rng() * 152,
        top = 164 + rng() * 230;
      c.fillStyle = rng() > 0.5 ? '#3a4755' : '#6f7c85';
      c.fillRect(x, top, width, 520 - top);
      for (let i = top + 6; i < 494; i += 19) {
        c.fillStyle = '#bbc5c8';
        c.fillRect(x, i, width, 2);
        for (let j = x + 3; j < x + width - 10; j += 13) {
          c.fillStyle = rng() > 0.8 ? '#cddce2' : '#253440';
          c.fillRect(j, i + 3, 11, 14);
        }
      }
      x += width + rng() * 49;
    }
  });
  map.mapping = T.EquirectangularReflectionMapping;
  const baker = new T.PMREMGenerator(gpu),
    result = baker.fromEquirectangular(map);
  baker.dispose();
  map.dispose();
  return result.texture;
}
