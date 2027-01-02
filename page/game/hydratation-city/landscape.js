import * as T from 'three';
import { lakeDistance } from './lake.js';
import { lakeSurface } from './lake-view.js';
import { sea, shore } from './shore.js';
import { channel, bank, waterLevel, waterfalls, random, PI, TAU, snowCover } from './world.js';

// A crown is a set of overlapping branch sprays. A cutout also casts
// dappled shadows through the gaps, including in the reflected view.
export function nursery(add, canvas) {
  const rng = random(8572),
    plane = new T.PlaneGeometry(),
    branch = new T.CylinderGeometry(0.32, 0.54, 1, 8);
  const up = new T.Vector3(0, 1, 0);
  const bough = new T.ConeGeometry(1, 1, 14, 1, true);
  const vertices = bough.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    if (vertices.getY(i) > 0 || i % 2) continue;
    vertices.setXYZ(i, vertices.getX(i) * 0.76, -0.36, vertices.getZ(i) * 0.76);
  }
  bough.computeVertexNormals();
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
    if (distant && snowCover(x, z) > 0.45) {
      add(0x493b32, x, y + 1.6 * k, z, 0.44 * k, 5 * k, 0.44 * k, branch);
      for (let i = 0; i < 3; i++) {
        const h = y + (3.4 + i * 1.65) * k,
          r = (2.3 - 0.48 * i) * k;
        const angle = x + z + i * 1.7;
        add(0x173f3c, x, h, z, r, 3.8 * k, r, bough, angle);
        add(0xd7e6f2, x, h + 0.45 * k, z, r * 0.96, 3.4 * k, r * 0.96, bough, angle);
      }
      return;
    }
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

// Match the vertices on both sides of the mouth, even at shallow viewing angles.
const margin = 0.4;
const left = bank(shore, -1) - margin;
const right = bank(shore, 1) + margin;
function oceanGeometry() {
  const geometry = new T.PlaneGeometry(1, 1, 3, 1);
  const { position, uv } = geometry.attributes;
  const columns = [-11000, left, right, 11000];
  for (let i = 0; i < position.count; i++) {
    position.setXYZ(i, columns[i % 4], sea, i < 4 ? shore : shore + 14000);
    uv.setXY(i, -12.5, 0);
  }
  return geometry;
}

// Keep a continuous strip from bank to bank. Only the short arcs over
// the lips need extra rows. UVs measure metres from the lip and the run
// to impact, with a repeated row to end the foam without a texture seam.
function riverGeometry() {
  const rows = [];
  for (const { z } of channel) {
    const fall = waterfalls.find((f) => z >= f.z - 12.5 && z <= f.z + 50);
    rows.push({ z, fall });
    if (z === fall?.z) {
      for (let i = 1; i <= 16; i++) rows.push({ z: z + (fall.run * i) / 16, fall });
    }
    if (fall && z === fall.z + 50) rows.push({ z });
  }
  const geometry = new T.PlaneGeometry(1, 1, 1, rows.length - 1);
  const { position, uv } = geometry.attributes;
  rows.forEach(({ z, fall }, i) => {
    const y = waterLevel(0, z);
    for (const side of [-1, 1]) {
      const j = 2 * i + (side > 0 ? 1 : 0);
      position.setXYZ(j, bank(z, side) + side * margin, y, z);
      uv.setXY(j, fall ? z - fall.z : -12.5, fall?.run ?? 0);
    }
  });
  return geometry;
}

// Batch all the ledges and loose stones of each cascade into one draw.
function waterfallRocks(scene) {
  const stone = new T.DodecahedronGeometry(1);
  const material = new T.MeshStandardMaterial({ flatShading: true, roughness: 0.9 });
  const pose = new T.Object3D();
  for (const fall of waterfalls) {
    const rng = random(57821 - fall.z);
    const rocks = new T.InstancedMesh(stone, material, fall.rocks.length);
    fall.rocks.forEach(({ x, y, z, radius, rise }, i) => {
      pose.position.set(x, y, z);
      pose.scale.set(radius, rise, radius);
      pose.rotation.y = rng() * PI;
      pose.updateMatrix();
      const color = new T.Color(rng() > 0.6 ? 0x625f52 : 0x4b5150).multiplyScalar(0.6 + rng() * 0.66);
      rocks.setColorAt(i, color);
      rocks.setMatrixAt(i, pose.matrix);
    });
    rocks.receiveShadow = true;
    scene.add(rocks);
  }
}

// Short-lived, camera-facing wisps rise from the impact line. Animate
// them on the GPU, sharing the surface noise, daylight and fog.
function waterfallMist(scene, uniforms) {
  const quad = new T.PlaneGeometry();
  const mist = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float clock,density;
      varying vec2 coord;
      varying float opacity,age;
      void main(){
        vec3 base=instanceMatrix[3].xyz;
        age=fract(clock*.43+base.x*.73);
        base.y+=age*instanceMatrix[1].y*.6;
        base.z+=age*3.;
        vec4 center=viewMatrix*vec4(base,1.);
        center.xy+=position.xy*instanceMatrix[0].x*(.65+age);
        gl_Position=projectionMatrix*center;
        coord=uv-.5;
        float d=length(cameraPosition-base);
        opacity=sin(age*3.14159)*smoothstep(1.,8.,d)*exp(-density*density*d*d);
      }`,
    fragmentShader: `
      uniform sampler2D noiseMap;
      uniform float day,cloud;
      varying vec2 coord;
      varying float opacity,age;
      void main(){
        vec2 uv=coord-vec2(0.,age*.35);
        float n=texture2D(noiseMap,uv*.035).r+.48*texture2D(noiseMap,uv*.12).g;
        float alpha=opacity*(1.-smoothstep(.05,.5,length(coord)))*n;
        gl_FragColor=vec4(vec3(.8,.94,1.)*(.065+day*(1.-.32*cloud)),alpha*.57);
        #include <colorspace_fragment>
      }`,
  });
  const matrix = new T.Matrix4();
  const rng = random(7213);
  for (const fall of waterfalls) {
    const z = fall.z + fall.run;
    const left = bank(z, -1),
      right = bank(z, 1);
    const count = Math.round((right - left) / 1.6);
    const spray = new T.InstancedMesh(quad, mist, count);
    for (let i = 0; i < count; i++) {
      const size = fall.run * (0.75 + rng() * 1.25);
      matrix.makeScale(size, size, 1);
      matrix.setPosition(left + (right - left) * rng(), fall.bottom, z + rng() * 5);
      spray.setMatrixAt(i, matrix);
    }
    scene.add(spray);
  }
}

let sharedNoise;
export function waterNoise() {
  if (sharedNoise) return sharedNoise;
  const rng = random(3781);
  const data = Uint8Array.from({ length: 256 * 256 * 2 }, () => 256 * rng());
  const map = new T.DataTexture(data, 256, 256, T.RGFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = map.needsUpdate = true;
  sharedNoise = map;
  return map;
}

// Reflection coordinates come from the actual reflected camera, including
// its handedness. The waterline lies below the decks and the quay paths.
export function riverSurface(scene, gpu) {
  waterfallRocks(scene);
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
    noiseMap: { value: waterNoise() },
    outlet: { value: new T.Vector3((left + right) / 2, (right - left) / 2, shore) },
    clock: { value: 0 },
    strength: { value: 0 },
    cloud: { value: 0 },
    dusk: { value: 0 },
    day: { value: 1 },
    haze: { value: scene.fog.color },
    density: { value: 0 },
    sun: { value: new T.Vector3() },
  };
  const surface = new T.Mesh(
    riverGeometry(),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec3 world;varying vec4 projected;varying vec2 fall;uniform mat4 projection;
 void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;fall=uv;projected=projection*p;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `uniform vec3 impact;uniform sampler2D reflection,noiseMap;uniform float clock,strength,day,density,cloud,dusk;uniform vec3 haze,sun,outlet;
 varying vec3 world;varying vec4 projected;varying vec2 fall;
 vec2 noiseAt(vec2 p){return texture2D(noiseMap,p/256.).rg;}
 vec3 cascade(vec3 water){
   float along=fall.x, run=fall.y;
   float u=clamp(along/run,0.,1.);
   float x=world.x;
   float t=clock;
   vec3 white=vec3(.74,.94,1.)*(.065+day*(1.-.32*cloud));
   if(along<=run){
     // The same time interval covers more vertical distance near the foot.
     float travel=along-3.*t;
     float bend=noiseAt(vec2(x*.23,travel*.7)).x;
     float spray=noiseAt(vec2(x*.87+bend,travel*1.7)).x;
     float fine=noiseAt(vec2(x*4.1+spray,travel*4.7)).x;
     float stream=noiseAt(vec2(.104*x,run)).x*.45+noiseAt(vec2(x*.95,run)).y*.55;
     float froth=stream*.54+.25*spray+.21*fine+.13*u;
     vec3 sheet=mix(vec3(.028,.225,.295)*(.08+day),white,smoothstep(.35,.86,froth));
     sheet=mix(sheet,white,.87*smoothstep(.78,1.05,u+.12*(bend-.5)));
     return mix(water,sheet,smoothstep(-7.,.55,along+1.6*(spray+bend-1.)));
   }
   // Aerated water spreads into irregular patches across the plunge pool.
   float d=along-run;
   vec2 p=vec2(x,d);
   vec2 eddy=noiseAt(.16*p-vec2(.07,.35)*t);
   vec2 bubbles=noiseAt(p*.78+eddy*2.-vec2(.27,1.3)*t);
   float lace=noiseAt(3.7*p+2.*bubbles-vec2(0.,t*4.)).x;
   float foam=.46*eddy.x+.29*bubbles.y+.25*lace;
   float zone=1.-smoothstep(0.,run*(2.1+1.9*eddy.y),d);
   vec3 pool=mix(water,vec3(.032,.34,.37)*(.07+day),zone*(.65+.35*eddy.y));
   return mix(pool,white,zone*smoothstep(.62,.88,foam+zone*.56));
 }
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
 float coast=p.y-outlet.z;
 if(p.y < -1800. || coast > -460.){
   vec2 broad=noiseAt(p*vec2(.17,.34)+clock*vec2(.09,.12));
   vec2 ripple=noiseAt(p*vec2(.68,1.8)+broad-clock*vec2(.12,.54));
   vec2 chop=noiseAt(p*vec2(1.9,4.4)+ripple+clock*vec2(.23,.71));
   float textureMix=max(smoothstep(1800.,1950.,-p.y),.91*smoothstep(-460.,-185.,coast));
   w=mix(w,1.5*(broad-.5)+1.48*(ripple-.5)+1.2*(chop-.5),textureMix);
 }
 w*=1.+.26*cloud;
 vec3 n=normalize(vec3(w.x*.042,1.,w.y*.049));
 vec2 uv=projected.xy/projected.w*.5+.5+w*vec2(.0025,.0088);
 vec3 sky=mix(vec3(.037,.065,.14),mix(vec3(.21,.42,.63),vec3(1.25,.49,.18),dusk),day);
 vec3 reflected=mix(sky,textureLod(reflection,clamp(uv,.002,.998),.35+1.15*(1.-fine)).rgb,strength*smoothstep(-1950.,-1800.,p.y));
 float f=pow(1.-clamp(dot(view,n),0.,1.),4.);
 vec3 water=vec3(.008,.103,.105)*(.036+day)*(.83+.09*w.x);
 // The lake is clear and green, with turquoise shallows along its beaches.
 if(fall.y<0.){
   float deep=clamp((-12.5-fall.x)*.1,0.,1.);
   float drift=noiseAt(p*.03+vec2(.02,.013)*clock).x-.5;
   vec3 emerald=mix(vec3(.055,.50,.43),vec3(.006,.175,.145),smoothstep(0.,1.,deep+drift*.22));
   water=mix(water,emerald*(.05+day)*(.9+.07*w.x),-fall.y);
 }
 // One continuous surface. The darker river tongue bends seaward while
 // shallows wrap around the banks. Breakers fade out over the channel.
 float surf=0.;
 if(coast > -220.){
   vec2 flow=noiseAt(p*.022+vec2(.018,-.035)*clock)-.5;
   float lateral=p.x-outlet.x+.24*coast+flow.x*14.;
   float across=abs(lateral)/outlet.y;
   float edge=coast+min(across*across,2.)*146.+flow.y*24.;
   float salt=smoothstep(-120.,205.,edge)*smoothstep(-220.,-60.,coast);
   float depth=smoothstep(0.,300.,coast+flow.x*27.+(1.-smoothstep(.15,1.1,across))*82.);
   vec3 marine=mix(vec3(.022,.46,.39),vec3(.006,.085,.177),depth);
   marine*=(.075+day)*(.94+.055*w.x+.12*flow.y);
   water=mix(water,marine,salt);
   float beach=smoothstep(.74,1.18,across)*smoothstep(-14.,1.,coast);
   float run=coast+7.*(1.-smoothstep(.68,1.56,across));
   float phase=run*.54+clock*1.2+flow.x*3.+.31*sin(p.x*.19)+.12*swell.x;
   float crests=smoothstep(.73,1.,sin(phase)+.42*flow.y+.13*w.y);
   surf=beach*(1.-smoothstep(2.,34.,run))*(.10+.72*crests);
 }
 vec3 color=mix(water,reflected,.22+.64*f);
 color=mix(color,vec3(.75,.96,.94)*(.09+day),surf);
 if(impact.z>=0.){
   float edge=length(p-impact.xy)-1.1-impact.z*3.45+.23*swell.x+.13*w.y;
   float ring=exp(-abs(edge)*3.6)+.53*exp(-abs(edge+1.12)*5.);
   float foam=smoothstep(.02,1.,ring*(1.+.27*w.y+.18*w.x))*(1.-smoothstep(.3,2.4,impact.z));
   color=mix(color,vec3(.68,.89,.91)*(.12+day),foam*.82);
 }
 float glint=max(0.,dot(reflect(-view,n),sun));
 color+=mix(vec3(1.,.89,.69),vec3(1.,.45,.105),dusk)*day*(1.-cloud)*smoothstep(0.,.12,sun.y)
   *(.33*pow(glint,105.)+4.8*pow(glint,1180.));
 if(fall.x > -12.5 && fall.y > 0.) color=cascade(color);
 float hazeAmount=1.-exp(-density*density*d*d);
 gl_FragColor=vec4(mix(color,haze,hazeAmount),1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  const ocean = new T.Mesh(oceanGeometry(), surface.material);
  const lake = new T.Mesh(lakeSurface(), surface.material);
  scene.add(surface, ocean, lake);
  waterfallMist(scene, uniforms);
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
    // Fade the extra reflection pass out in open water.
    const out = Math.max(0, lakeDistance(camera.position.x, camera.position.z));
    const distance = Math.min(out, Math.hypot(offset, Math.max(0, camera.position.z - shore)));
    uniforms.strength.value = enabled ? 1 - T.MathUtils.smoothstep(distance, 210 * res, 330 * res) : 0;
    // No second scene pass when looking away from the river. Reuse the
    // last projection for intermediate frames on adaptive graphics.
    camera.getWorldDirection(direction);
    if (camera.position.z < -1775) uniforms.strength.value = 0;
    // Looking away from the channel can still mean looking out to sea.
    if (distance > 96 && distance < out && Math.sign(offset) * direction.x > 0.86)
      uniforms.strength.value *= T.MathUtils.smoothstep(camera.position.z, shore - 450, shore - 200);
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
    mirror.position.y = 2 * sea - camera.position.y;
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
      surface.visible = ocean.visible = lake.visible = false;
      gpu.shadowMap.autoUpdate = false;
      gpu.setRenderTarget(target);
      gpu.render(scene, mirror);
    } finally {
      gpu.shadowMap.autoUpdate = auto;
      gpu.setRenderTarget(saved);
      surface.visible = ocean.visible = lake.visible = true;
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
      [0, '#94a9c6'],
      [0.34, '#cad7e4'],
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
