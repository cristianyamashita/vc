import * as T from 'three';
import { halfLength, halfWidth } from './contacts.js';
import { height, nearby, point, random, snowCover } from './world.js';

// What is above the drops around the camera: the scene itself, seen from high up
// along the way the rain falls. A drop behind something in that depth picture is
// dry, whether it is a roof, a bridge, an awning or a tree.
const fall = new T.Vector3(2, -16, 0.73).normalize();
function shelter(scene, gpu) {
  const reach = 32, above = 400, size = 512, lens = new T.OrthographicCamera(-reach, reach, reach, -reach, 1, above + 60);
  const target = new T.WebGLRenderTarget(size, size, { depthTexture: new T.DepthTexture(size, size, T.UnsignedIntType) });
  const centre = new T.Vector3(), cover = { value: target.depthTexture }, coverView = { value: new T.Matrix4() };
  let last = -Infinity;
  // Cars and doors move, so it is taken again now and then, and sooner on the way.
  function update({ position }, t) {
    const gone = position.distanceTo(centre), age = t - last;
    if (age >= 0 && age < 1 && gone < 9) return;
    last = t;
    centre.copy(position);
    lens.position.copy(centre).addScaledVector(fall, -above);
    lens.up.set(0, 0, 1);
    lens.lookAt(centre);
    lens.updateMatrixWorld();
    coverView.value.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse);
    const previous = gpu.getRenderTarget(), auto = gpu.shadowMap.autoUpdate;
    try {
      gpu.shadowMap.autoUpdate = false;
      gpu.setRenderTarget(target);
      gpu.render(scene, lens);
    } finally {
      gpu.setRenderTarget(previous);
      gpu.shadowMap.autoUpdate = auto;
    }
  }
  const glsl = `
      uniform highp sampler2D cover;
      uniform mat4 coverView;
      float open(vec3 p){
        vec3 q=(coverView*vec4(p,1.)).xyz*.5+.5;
        if(min(q.x,q.y)<0. || max(q.x,q.y)>1.)return 1.;
        return step(q.z,texture2D(cover,q.xy).r+.0002);
      }`;
  return { update, glsl, uniforms: { cover, coverView } };
}

// Reflect about the local road tangent. Beyond a crest, fade back to
// the rough material instead of projecting an image across multiple levels.
export function weather(scene, gpu, asphalt) {
  const mirror = new T.PerspectiveCamera(),
    direction = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  const clip = new T.Plane(),
    plane = new T.Vector4(),
    corner = new T.Vector4();
  const wet = { value: 0 },
    live = { value: 0 },
    roadPlane = { value: new T.Vector4() },
    puddles = { value: null },
    roadProjection = { value: new T.Matrix4() },
    clock = { value: 0 };
  let target,
    last = -Infinity;
  const prepare = asphalt.onBeforeCompile;
  asphalt.onBeforeCompile = (shader) => {
    prepare(shader);
    Object.assign(shader.uniforms, { wet, live, roadPlane, puddles, roadProjection, clock });
    shader.vertexShader =
      'varying vec3 roadPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      roadPoint=(modelMatrix*vec4(position,1.)).xyz;
    `,
      );
    shader.fragmentShader =
      `
      varying vec3 roadPoint;
      uniform mat4 roadProjection;
      uniform sampler2D puddles;
      uniform float live,wet,clock;
      uniform vec4 roadPlane;
      float gritHash(vec2 p){
        vec3 v=fract(p.xyx*vec3(.103,.109,.097));
        v+=dot(v,v.yxz+33.33);
        return fract((v.x+v.y)*v.z);
      }
      float coverage(vec2 p){
        vec2 f=fract(p),i=floor(p);
        f=f*f*(3.-2.*f);
        return mix(mix(gritHash(i),gritHash(i+vec2(1,0)),f.x),mix(gritHash(i+vec2(0,1)),gritHash(i+1.),f.x),f.y);
      }
    ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      if(wet>.01){
        vec3 delta=cameraPosition-roadPoint;
        float range=length(delta);
        vec2 coord=roadPoint.xz;
        float poolMask=coverage(coord*.49)*.59+coverage(coord*1.83)*.28+coverage(coord*6.)*.13;
        float water=wet*smoothstep(.35,.64,poolMask+.68*(base-.084));
        outgoingLight*=1.-wet*.2-water*.26;
        if(live>.001 && range<115.){
          vec4 clipPos=roadProjection*vec4(roadPoint,1.);
          vec2 uv=.5+.5*clipPos.xy/max(.001,clipPos.w);
          float valid=smoothstep(0.,.028,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
          float onLevel=1.-smoothstep(.09,1.,abs(dot(roadPlane,vec4(roadPoint,1.))));
          vec2 noise=texture2D(normalMap,coord*.57).rg-.5;
          vec2 ripples=sin(coord.yx*17.+clock*5.5+noise*3.);
          uv+=vec2(.031,.154)*noise*(1.2-.64*water)+vec2(.0007,.0018)*ripples;
          float lod=.13+1.85*(1.-water)+min(1.1,range*.017);
          vec2 stretch=vec2(0.,.003+.011*(1.-water));
          vec3 image=.43*textureLod(puddles,uv,lod).rgb;
          image+=.20*(textureLod(puddles,uv+stretch,lod+.45).rgb+textureLod(puddles,uv-stretch,lod+.45).rgb);
          image+=.085*(textureLod(puddles,uv+stretch*2.6,lod+1.).rgb+textureLod(puddles,uv-stretch*2.6,lod+1.).rgb);
          float graze=pow(1.-clamp(delta.y/max(range,.01),0.,1.),2.);
          float cover=(.11*wet+.65*water)*(.31+.68*graze);
          outgoingLight=mix(outgoingLight,image,cover*live*valid*onLevel*(1.-smoothstep(55.,115.,range)));
        }
      }
      #include <opaque_fragment>
    `,
      );
  };
  function reflect(camera, scale, ultra, t) {
    const width = ultra ? 1024 : scale < 0.92 ? 384 : 640;
    if (!target)
      target = new T.WebGLRenderTarget(width, 320, {
        type: gpu.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
        generateMipmaps: true,
        minFilter: T.LinearMipmapLinearFilter,
      });
    target.setSize(width, Math.min(720, Math.round(width / camera.aspect)));
    puddles.value = target.texture;
    last = t;
    camera.getWorldDirection(direction);
    mirror.position.copy(camera.position);
    mirror.position.addScaledVector(up, -2 * clip.distanceToPoint(camera.position));
    direction.reflect(up);
    mirror.up.set(0, 1, 0).applyQuaternion(camera.quaternion).reflect(up);
    mirror.lookAt(direction.add(mirror.position));
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    mirror.updateMatrixWorld();
    roadProjection.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
    // Tilt the near clipping plane up to the road so its underside and
    // the foundations below it cannot obscure reflected vehicles.
    roadPlane.value.set(up.x, up.y, up.z, clip.constant);
    clip.constant -= 0.055;
    clip.applyMatrix4(mirror.matrixWorldInverse);
    plane.set(clip.normal.x, clip.normal.y, clip.normal.z, clip.constant);
    const m = mirror.projectionMatrix.elements;
    corner.set(Math.sign(plane.x) / m[0], Math.sign(plane.y) / m[5], -1, (1 + m[10]) / m[14]);
    plane.multiplyScalar(2 / plane.dot(corner));
    m[2] = plane.x;
    m[6] = plane.y;
    m[10] = plane.z + 1;
    m[14] = plane.w;
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
    const previous = gpu.getRenderTarget(),
      auto = gpu.shadowMap.autoUpdate;
    try {
      asphalt.visible = false;
      gpu.shadowMap.autoUpdate = false;
      gpu.setRenderTarget(target);
      gpu.render(scene, mirror);
    } finally {
      gpu.setRenderTarget(previous);
      gpu.shadowMap.autoUpdate = auto;
      asphalt.visible = true;
    }
  }

  // Rain falls in world space. Wrap around the observer instead of dragging
  // the drops with the camera. Fade nearby streaks out of the cabin.
  const rng = random(892),
    positions = [];
  for (let i = 0; i < 3400; i++) {
    const x = rng() * 36,
      y = rng() * 22,
      z = rng() * 36;
    positions.push(x, y, z, x, y, z);
  }
  const dry = shelter(scene, gpu);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  const mist = { value: 1 },
    near = { value: 1 };
  const drops = new T.LineSegments(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { clock, mist, near, ...dry.uniforms },
      vertexShader: `${dry.glsl}
      uniform float clock,mist,near;
      varying float strength;
      void main(){
        vec3 size=vec3(36.,22.,36.);
        vec3 p=position+clock*vec3(2.,-16.,.73);
        vec3 offset=mod(p-cameraPosition+size*.5,size)-size*.5;
        float d=length(offset);
        float tip=float(gl_VertexID%2);
        vec3 world=cameraPosition+offset;
        strength=mist*(.035+.32*tip)*smoothstep(near,near+1.5,d)*(1.-smoothstep(9.,18.,d));
        strength*=open(world);
        world+=tip*vec3(.035,-.28,.012);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
      fragmentShader: `varying float strength;void main(){
      gl_FragColor=vec4(.64,.79,.91,strength);
      #include <colorspace_fragment>
    }`,
    }),
  );
  drops.frustumCulled = false;
  scene.add(drops);
  // Use the same precipitation intensity, with slower drifting flakes
  // replacing rain progressively across the northern snow line.
  const flakes = new T.BufferGeometry();
  flakes.setAttribute(
    'position',
    new T.InterleavedBufferAttribute(new T.InterleavedBuffer(geometry.attributes.position.array, 6), 3, 0),
  );
  const snow = new T.Points(
    flakes,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { clock, mist, near, ...dry.uniforms },
      vertexShader: `${dry.glsl}
      uniform float clock,mist,near;
      varying float strength;
      void main(){
        vec3 size=vec3(26.,18.,26.);
        vec3 p=position*size/vec3(36.,22.,36.)+clock*vec3(.65,-1.35-.04*position.y,.23);
        p.xz+=.35*sin(position.zx+clock*1.4);
        vec3 offset=mod(p-cameraPosition+size*.5,size)-size*.5;
        float d=length(offset);
        strength=mist*smoothstep(near,near+1.5,d)*(1.-smoothstep(8.,13.,d))*open(cameraPosition+offset);
        gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+offset,1.);
        gl_PointSize=clamp((20.+position.x*.8)/d,2.,8.);
      }`,
      fragmentShader: `
      varying float strength;
      void main(){
        float fade=1.-smoothstep(.18,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(.89,.95,1.,fade*strength);
        #include <colorspace_fragment>
      }`,
    }),
  );
  snow.frustumCulled = false;
  scene.add(snow);
  return (camera, w, t, settings, res, ultra, seated, day, floor) => {
    clock.value = t;
    const { x, y, z } = camera.position;
    const cover = snowCover(x, z);
    wet.value = settings.wet ? w.rain * (1 - cover) : 0;
    let strength = 0;
    if (settings.reflections && wet.value > 0.07 && res >= 0.8) {
      const deck = floor && floor !== 'G' ? nearby(x, z).find((h) => h.id === floor) : null;
      const surface = deck ? deck.y + 0.066 : height(x, z) - 0.032;
      if (deck) {
        const a = point(deck.p, deck.s - 2),
          b = point(deck.p, deck.s + 2);
        const slope = (a.y - b.y) / 4;
        up.set(slope * Math.cos(b.a), 1, slope * Math.sin(b.a)).normalize();
      } else {
        up.set(height(x - 2, z) - height(x + 2, z), 4, height(x, z - 2) - height(x, z + 2)).normalize();
      }
      clip.set(up, -(up.x * x + up.y * surface + up.z * z));
      if (y > surface + 0.1 && y < surface + 14) strength = 1;
    }
    drops.visible = snow.visible = false;
    if (strength > 0 && (!live.value || t <= last || t - last >= (ultra ? 0.024 : 0.047)))
      reflect(camera, res, ultra, t);
    live.value = strength;
    // The rooms of `addresses.js` are far below the ground, and the picture behind
    // their windows is of the real street.
    if (w.rain > 0.04 && y > -100) {
      dry.update(camera, t);
      const count = (res < 0.8 ? 1320 : 3400) * w.rain;
      drops.visible = cover < 1;
      snow.visible = cover > 0;
      geometry.setDrawRange(0, 2 * Math.floor(count * (1 - cover)));
      flakes.setDrawRange(0, Math.floor(count * cover));
      mist.value = 0.55 + 0.45 * day;
      near.value = seated ? 2.2 : 0.55;
    }
  };
}

// Soft headlight and tail-light spill for traffic, in one instanced draw.
// The occupied vehicle's spotlights are handled separately by the renderer.
export function trafficLights(scene, canvas) {
  const map = canvas(512, 192, (c) => {
    for (let x = 0; x < 512; x++) {
      const u = x / 512;
      const fade = Math.sin(Math.PI * Math.pow(u, 0.55)) * (1 - u) * 0.92;
      for (const s of [-1, 1]) {
        const y = 96 + s * 13;
        const w = 12 + 83 * u;
        const g = c.createLinearGradient(x, y - w, x, y + w);
        g.addColorStop(0, 'rgba(255,235,195,0)');
        g.addColorStop(0.5, 'rgba(255,242,211,' + fade + ')');
        g.addColorStop(1, 'rgba(255,235,195,0)');
        c.fillStyle = g;
        c.fillRect(x, 0, 1, 192);
      }
    }
  });
  const material = new T.MeshBasicMaterial({
    map,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const lights = new T.InstancedMesh(new T.PlaneGeometry().rotateX(-Math.PI / 2), material, 96);
  lights.name = 'vehicleLightSpill';
  lights.frustumCulled = false;
  const pose = new T.Object3D(),
    color = new T.Color();
  scene.add(lights);
  return (world, observer, own, day) => {
    let n = 0;
    const dark = Math.max(1 - day, world.rain * 0.45);
    if (dark > 0.01)
      for (const car of world.cars) {
        if (
          (!car.ai && !car.driver) ||
          car.type === 'bike' ||
          Math.hypot(observer.x - car.x, observer.z - car.z) > 130
        )
          continue;
        if (car.floor !== 'G' || n + 2 > lights.instanceMatrix.count) continue;
        const dx = Math.cos(car.a),
          dz = Math.sin(car.a);
        // Fit the light to the slope of the road beneath the vehicle.
        function pool(offset, len, width, r, g, b) {
          const x = car.x + dx * offset,
            z = car.z + dz * offset;
          const slope = Math.atan2(height(x + 1, z) - height(x - 1, z), 2);
          pose.position.set(x, height(x, z) + 0.051, z);
          // The bright end of the texture must face the bumper at either end of the car.
          const yaw = (offset < 0 ? Math.PI : 0) - car.a;
          pose.rotation.set(-Math.atan2(height(x, z + 1) - height(x, z - 1), 2), yaw, slope, 'ZXY');
          pose.scale.set(len, 1, width);
          pose.updateMatrix();
          lights.setMatrixAt(n, pose.matrix);
          lights.setColorAt(n++, color.setRGB(r, g, b).multiplyScalar(dark));
        }
        if (car !== own) pool(8, 12, 7, 0.34, 0.37, 0.39);
        // Start the shorter, diffuse red spill at the rear bumper.
        const reach = 2.6;
        pool(-halfLength(car) - reach / 2, reach, 6 * halfWidth(car), car.braking ? 0.41 : 0.14, 0.007, 0.006);
      }
    lights.visible = n > 0;
    lights.count = n;
    if (n) {
      lights.instanceMatrix.needsUpdate = true;
      lights.instanceColor.needsUpdate = true;
    }
  };
}
