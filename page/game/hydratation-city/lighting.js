import * as T from 'three';
import { TAU, clamp, smooth } from './world.js';

// One continuous sky for the main camera, damp streets, river and vehicles.
export function atmosphere() {
  return new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      sun: { value: new T.Vector3() },
      day: { value: 1 },
      dusk: { value: 0 },
      drift: { value: 0 },
      time: { value: 0 },
      cloud: { value: 0 },
    },
    vertexShader:
      'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `
      varying vec3 dir;
      uniform vec3 sun;
      uniform float day,dusk,drift,cloud;
      float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      float clouds(vec2 p){
        mat2 spin=mat2(1.58,1.25,-1.25,1.58);
        float n=.51*noise(p);
        p=spin*p;n+=.25*noise(p);
        p=spin*p;n+=.14*noise(p);
        p=spin*p;n+=.07*noise(p);
        return n+.03*noise(spin*p);
      }
      void main(){
        vec3 d=normalize(dir);float y=max(.0,d.y),f=max(0.,dot(d,sun));
        vec3 horizon=mix(vec3(1.2,1.23,1.29),vec3(1.82,.65,.16),dusk*(.34+.66*f));
        vec3 zenith=mix(vec3(.025,.195,.585),vec3(.044,.122,.28),dusk);
        vec3 col=mix(horizon,zenith,1.-exp(-4.5*y));
        vec3 night=mix(vec3(.036,.059,.142),vec3(.002,.006,.024),1.-exp(-6.*y));
        col=mix(night,col,day);
        vec3 rays=mix(vec3(1.,.87,.63),vec3(1.,.46,.12),dusk);
        col+=rays*day*(pow(f,6.)*.34+pow(f,95.)*.68+pow(f,800.)*2.+smoothstep(.99981,.99994,f)*13.);
        vec2 p=(d.xz/(y+.062))*vec2(1.34,2.32)+drift*vec2(.006,.002);
        float n=clouds(p);
        float density=smoothstep(.52-cloud*.31,.705-cloud*.29,n)*smoothstep(.016,.15,y);
        vec3 vapor=mix(vec3(.013,.025,.063),mix(vec3(1.68,1.63,1.59),vec3(.50,.58,.75),smoothstep(.48,.79,n)),day);
        vapor=mix(vapor,rays*1.8,day*dusk*(.18+.65*f));
        col=mix(col,vapor,density*.95);
        col=mix(col,mix(vec3(.019,.032,.063),vec3(.48,.60,.76),day),cloud*.78);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
}

// The lamps of a room, for whoever is in it. The walls and the furniture have a soft
// light of their own (see softLight in resort-view.js), and people and what they
// hold get the same one between two corners of the world, whatever the hour outside.
const roomLamp = { value: 0 }, roomFrom = { value: new T.Vector3() }, roomTo = { value: new T.Vector3() };
export function litIndoors(material) {
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    Object.assign(shader.uniforms, { roomLamp, roomFrom, roomTo });
    shader.vertexShader = 'varying vec3 vRoom;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      vec4 stands = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        stands = instanceMatrix * stands;
      #endif
      vRoom = (modelMatrix * stands).xyz;`,
    );
    shader.fragmentShader = 'varying vec3 vRoom; uniform float roomLamp; uniform vec3 roomFrom, roomTo;\n' + shader.fragmentShader.replace(
      '#include <lights_physical_fragment>',
      `if (roomLamp > 0.) {
        // It fades in the doorway.
        vec3 deep = smoothstep(-.3, .3, min(vRoom - roomFrom, roomTo - vRoom));
        totalEmissiveRadiance += diffuseColor.rgb * roomLamp * deep.x * deep.y * deep.z * vec3(1., .93, .83) * (.82 + .18 * inverseTransformDirection(normal, viewMatrix).y);
      }
      #include <lights_physical_fragment>`,
    );
  };
  material.customProgramCacheKey = () => key + '::room';
  return material;
}
// `box` is [x0, y0, z0, x1, y1, z1].
export function lightRoom(box, level) {
  roomLamp.value = box ? level : 0;
  if (!box) return;
  roomFrom.value.fromArray(box);
  roomTo.value.fromArray(box, 3);
}

const tint = new T.Color(),
  sunsetHaze = new T.Color(0xffb484);
export function lightCycle(scene, sky, sun, ambient, q, w, t, settings, res) {
  const h = TAU * (w.hour / 24 - 0.25),
    elevation = Math.sin(h);
  const day = smooth((elevation + 0.215) / 0.49);
  const dusk = 1 - smooth((Math.abs(elevation) - 0.045) / 0.55);
  const direct = smooth((elevation + 0.016) / 0.24) * (1 - 0.94 * w.cloud);
  const m = sky.uniforms;
  m.sun.value.set(Math.cos(h), elevation * 1.28, 0.3).normalize();
  m.day.value = day;
  m.dusk.value = dusk;
  m.cloud.value = w.cloud;
  m.time.value = t;
  m.drift.value = settings.sky ? t : 0;
  sun.target.position.set(q.x, q.y, q.z);
  sun.position.copy(sun.target.position).addScaledVector(m.sun.value, 157);
  sun.color.set(0xfff3e2).lerp(tint.set(0xffa261), clamp(dusk + 0.36 * (1 - elevation), 0, 1));
  sun.intensity = 4.1 * direct;
  // Keep the shade close to neutral. The sky already tints what it reflects in.
  ambient.color.set(0x8faeea).lerp(tint.set(0xd6e1ee), day);
  ambient.groundColor.set(0x665376).lerp(tint.set(0xae8a78), day);
  ambient.intensity = 0.35 + day * ((settings.reflections ? 0.56 : 0.71) + 0.62 * w.cloud);
  scene.environmentIntensity = settings.reflections ? 0.115 + day * 0.52 : 0;
  scene.fog.color
    .set(0x263969)
    .lerp(tint.set(0xc3d6ea).lerp(sunsetHaze, dusk * 0.84), day)
    .lerp(tint.set(0x9ab0c6).multiplyScalar(0.09 + 0.91 * day), w.cloud * 0.75);
  scene.fog.density = (0.00165 + 0.00051 * dusk) / res + w.fog * 0.007 + w.rain * 0.00145;
  return day;
}

// Cars batch the lenses, indicators and tail lights in a single mesh. Measure
// one front lens in body space and mirror it across the centreline.
function headlightMount(body, car) {
  if (body.userData.frame) return [2, 0.8, 0];
  if (car.service === 0) return [2.85, 0.96, 0.79];
  if (car.type === 'bus') return [4.2, 0.88, 0.83];
  if (body.userData.truck) return [4.11, 0.76, 0.87];
  // The raised lights are on separate hinges, outside the fixed bulb mesh.
  if (car.type === 'rx7') return [1.81, 0.67, 0.538];
  if (car.type === 'ferrari') return [2.12, 0.65, 0.646];
  // The light bar runs across the whole nose, above the lamps.
  if (car.type === 'cybertruck') return [2.79, 0.612, 0.62];
  const { position, color } = body.userData.bulbs?.geometry.attributes ?? {};
  const front = [];
  for (let i = 0; position && i < position.count; i++) {
    // Exclude low fog lamps and amber markers.
    if (position.getX(i) > 1.15 && position.getY(i) > 0.5 && position.getZ(i) > 0.3 && color.getZ(i) > 0.2)
      front.push(i);
  }
  if (!front.length) return [2.3, 0.7, 0.65];
  // Work inwards from the outer lens, stopping before separate grille lamps.
  front.sort((a, b) => position.getZ(b) - position.getZ(a));
  const lens = new T.Box3(), point = new T.Vector3();
  for (const i of front) {
    point.fromBufferAttribute(position, i);
    if (!lens.isEmpty() && point.z < lens.min.z - 0.06) break;
    lens.expandByPoint(point);
  }
  const { y, z } = lens.getCenter(point);
  return [lens.max.x + 0.02, y, z];
}

// Who decides about the lights of a vehicle. 'driven' while anybody is at the wheel,
// Noa included: she gives the seat back after every step, so the car has no driver
// when it is drawn. 'left' for an empty one that the player owns, stole or just got
// out of, which follows the settings. Nothing for any other parked vehicle.
export function lightsOf(car, p, mate) {
  if (car.ai || car.driver || car.slain !== undefined || (mate?.soloDriver && mate.car === car.id)) return 'driven';
  if (car.wreck || car.sinking || car.carrier) return;
  if (car.owner === p.id || car.stolen === p.id || car.id === p.drove) return 'left';
}

// Move one pair of lights and their targets with the occupied body, including
// suspension, bank and pitch. Traffic uses the cheaper instanced road texture.
export function vehicleHeadlights(scene) {
  const rig = new T.Group();
  const lamps = Array.from({ length: 2 }, () => {
    const lamp = new T.SpotLight(0xfff1d0, 0, 62);
    lamp.decay = 1.55;
    lamp.target.position.x = 1;
    rig.add(lamp, lamp.target);
    return lamp;
  });
  // Three includes the number of spotlights in every lit program key.
  // Keep both slots even on foot, in sunshine or on a single-beam bike.
  let paired = false;
  return (body, car, power) => {
    if (!body || !power) {
      if (rig.parent !== scene) scene.add(rig);
      lamps[0].intensity = lamps[1].intensity = 0;
      return;
    }
    if (rig.parent !== body) {
      const [x, y, offset] = headlightMount(body, car);
      body.add(rig);
      paired = offset > 0;
      lamps.forEach((lamp, i) => {
        const z = i ? offset : -offset;
        // Keep the single beam on two-wheelers. Paired beams fan out slightly
        // so the pools remain distinct near the bumper and blend farther out.
        lamp.angle = offset ? 0.39 : 0.49;
        lamp.penumbra = offset ? 0.83 : 0.72;
        lamp.position.set(x, y, z);
        lamp.target.position.set(x + 17, 0, z * 2);
      });
    }
    lamps[1].intensity = paired ? power / 2 : 0;
    lamps[0].intensity = power - lamps[1].intensity;
  };
}

// Street lamps are instanced with the rest of their block. Select a small
// fixed pool of nearby light sources, fading the last slot before reuse.
export function localLights(scene) {
  const sources = new Map();
  const slots = Array.from({ length: 5 }, () => {
    const light = new T.PointLight(0xffda9d, 0, 16, 2);
    scene.add(light);
    return light;
  });
  function register(x, y, z, id, intensity) {
    sources.set(x + ',' + z + ',' + y, { x, y: y - 0.21, z, id, d: 0, intensity });
  }
  // Reuse the street light slots inside, including in daylight under a roof.
  const homeLights = [
    [-4.85, 2.43, 2.46],
    [-4.7, 2.46, -2.64],
    [5.6, 2.6, -4],
    [3.55, 2.6, 2.6],
    [0, 5.93, -3.46],
    [-4, 6, 1.58],
    [4, 6, 1.58],
  ];
  function update(q, day, res, settings, broken, house, indoors) {
    if (house && indoors) {
      const sources = homeLights.map(([x, y, z]) => ({ x: house.x + x, y: house.y + y, z: house.z + z }));
      const distance = (s) => Math.hypot(q.x - s.x, q.z - s.z, 2 * (q.y + 2.4 - s.y));
      sources.sort((a, b) => distance(a) - distance(b));
      for (const [i, light] of slots.entries()) {
        const s = sources[i];
        light.visible = i < (settings.quality === 'low' ? 2 : 5);
        light.position.set(s.x, s.y, s.z);
        light.intensity = 30 * (1 - smooth((distance(s) - 6) / 6));
      }
      return;
    }
    const most = settings.quality === 'low' ? 0 : settings.quality === 'balanced' ? 2 : 5;
    const count = res < 0.8 ? 0 : most;
    const power = 1 - smooth((day - 0.12) / 0.8);
    const near = [];
    if (power > 0 && count) {
      for (const s of sources.values()) {
        if (broken?.[s.id]) continue;
        if (Math.abs(s.x - q.x) > 43 || Math.abs(s.z - q.z) > 43) continue;
        s.d = Math.hypot(s.x - q.x, s.z - q.z, s.y - q.y - 4);
        if (s.d < 43) near.push(s);
      }
      // Keep the real rooms lit through the glazing when seen from the street.
      // Share the outdoor light budget and fade before the furniture unloads.
      if (house) {
        const fade =
          smooth((23 - Math.abs(house.z - q.z)) / 5) * smooth((12.9 - Math.abs(house.x - q.x)) / 4);
        for (const [x, y, z] of homeLights) {
          if (z <= 0) continue;
          const d = Math.hypot(house.x + x - q.x, house.z + z - q.z, house.y + y - q.y - 4);
          near.push({ x: house.x + x, y: house.y + y, z: house.z + z, d, intensity: 30 * fade });
        }
      }
      near.sort((a, b) => a.d - b.d);
    }
    const edge = near[count]?.d ?? 43;
    for (let i = 0; i < slots.length; i++) {
      const light = slots[i],
        s = near[i];
      // Automatic resolution crosses the 0.8 threshold while driving.
      // Zero unused slots without changing the shader's light count.
      light.visible = i < most;
      light.intensity = s && i < count ? power * (s.intensity ?? 88) * smooth((edge - s.d) / 7) : 0;
      if (s && i < count) light.position.set(s.x, s.y, s.z);
    }
  }
  return { register, update };
}
