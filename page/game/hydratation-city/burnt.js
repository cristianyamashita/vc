// What is left of a vehicle that was shot until it exploded: the same car, burnt
// out. No glass, no lamps, flat tyres, buckled panels under soot, ash and rust,
// with flames at first and then smoke.
import * as T from 'three';
import { dist } from './world.js';
import { vehicleHash } from './drivetrain.js';

const { cos, exp, max, min, random, sin, PI } = Math;
export const flat = 0.075; // metres the car sinks onto its rims
export const flames = 45 * 30, // ticks
  smoking = 170 * 30;

// One material for everything, and one more for each picture on the bodywork, so
// that the word on a police car can still be read under the soot.
const coats = new Map();
function soot(map) {
  if (coats.has(map)) return coats.get(map);
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0.12, envMapIntensity: 0.55, side: T.DoubleSide });
  if (map) m.map = map;
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 burnt;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nburnt = position;');
    shader.fragmentShader = `varying vec3 burnt;
      float grain(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float cloudy(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3. - 2. * f);
        return mix(mix(mix(grain(i), grain(i + vec3(1., 0., 0.)), f.x), mix(grain(i + vec3(0., 1., 0.)), grain(i + vec3(1., 1., 0.)), f.x), f.y),
          mix(mix(grain(i + vec3(0., 0., 1.)), grain(i + vec3(1., 0., 1.)), f.x), mix(grain(i + vec3(0., 1., 1.)), grain(i + vec3(1.)), f.x), f.y), f.z);
      }
      ` + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        float broad = .62 * cloudy(burnt * 2.3 + 4.) + .38 * cloudy(burnt * 7.1);
        float fine = .6 * cloudy(burnt * 17.) + .4 * cloudy(burnt * 41.);
        vec3 coat = mix(vec3(.011, .010, .010), vec3(.036, .033, .031), fine);
        // Ash on what looks up, rust where the paint is gone.
        coat = mix(coat, vec3(.15, .143, .135) * (.6 + .5 * fine), .55 * smoothstep(.52, .78, broad) * smoothstep(.45, 1.1, burnt.y));
        coat = mix(coat, vec3(.105, .036, .014) * (.55 + .8 * fine), .8 * smoothstep(.5, .3, broad));
        // A little of the paint survives near the ground.
        coat = mix(coat, diffuseColor.rgb * .2, ${map ? '.62' : '.5 * smoothstep(.72, .3, burnt.y) * smoothstep(.42, .6, broad)'});
        diffuseColor.rgb = coat;`);
  };
  m.customProgramCacheKey = () => 'burnt' + !!map;
  coats.set(map, m);
  return m;
}

const inverse = new T.Matrix4(), matrix = new T.Matrix4(), v = new T.Vector3(), box = new T.Box3();
// The heat pulls the roof down and warps the panels.
function warp(g, parts, seed) {
  g.updateMatrixWorld(true);
  inverse.copy(g.matrixWorld).invert();
  box.makeEmpty();
  const local = parts.map((mesh) => {
    const to = new T.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld);
    mesh.geometry.computeBoundingBox();
    box.union(mesh.geometry.boundingBox.clone().applyMatrix4(to));
    return to;
  });
  const top = box.max.y, long = max(0.5, (box.max.x - box.min.x) / 2), middle = (box.max.x + box.min.x) / 2;
  parts.forEach((mesh, i) => {
    const { position } = mesh.geometry.attributes, back = matrix.copy(local[i]).invert();
    for (let j = 0; j < position.count; j++) {
      v.fromBufferAttribute(position, j).applyMatrix4(local[i]);
      const { x, y, z } = v, high = min(1, max(0, (y / top - 0.66) / 0.3)), end = min(1, max(0, (Math.abs(x - middle) / long - 0.45) / 0.5));
      const sag = 0.115 * top * high * high * (0.75 + 0.25 * sin(x * 2.1 + seed)) * (1 - 0.6 * end);
      const wave = min(1, y / 0.5) * 0.022;
      v.set(
        x + wave * sin(y * 7 + z * 3 + seed) - Math.sign(x - middle) * 0.07 * end * (0.5 + 0.5 * sin(z * 3.1 + seed)),
        y - sag + wave * sin(x * 5.3 + z * 4.1 + seed) + 0.05 * end * high,
        z * (1 - 0.035 * high) + wave * sin(x * 6.1 + y * 5 + seed * 2),
      );
      v.applyMatrix4(back);
      position.setXYZ(j, v.x, v.y, v.z);
    }
    position.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
    mesh.geometry.computeBoundingSphere();
    mesh.geometry.computeBoundingBox();
  });
}

// Turns a model that was just built into its wreck. Everything that would move,
// light up or change on it is taken off.
export function burn(g, car) {
  const { userData: u } = g, wheels = new Set(), hidden = new Set(), parts = [];
  for (const wheel of u.wheels ?? []) wheel.traverse((o) => wheels.add(o));
  for (const o of [u.driver, u.contactShadow]) o?.traverse((q) => hidden.add(q));
  g.traverse((o) => {
    if (!o.isMesh || hidden.has(o)) return;
    const { material } = o, one = Array.isArray(material) ? material[0] : material;
    // No windows any more.
    if (one.transparent) return void (o.visible = false);
    // Several vehicles can be made of the same parts, and only this one bends.
    if (!wheels.has(o)) o.geometry = o.geometry.clone();
    o.material = soot(one.map && !wheels.has(o) ? one.map : null);
    if (!o.geometry.attributes.color) {
      const { count } = o.geometry.attributes.position;
      if (!wheels.has(o)) o.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(count * 3).fill(0.4), 3));
      else o.material = soot(null);
    }
    if (!wheels.has(o) && !o.isSkinnedMesh && !o.isInstancedMesh) parts.push(o);
  });
  warp(g, parts, (vehicleHash(car.id) % 628) / 100);
  if (u.driver) u.driver.visible = false;
  if (u.brake) u.brake.visible = false;
  for (const key of ['driver', 'brake', 'bulbs', 'popUp', 'flash', 'deform', 'redress', 'spoiler', 'underglow', 'crew']) delete u[key];
  u.burnt = { roll: 0.022 * sin(vehicleHash(car.id)), pitch: 0.012 * cos(vehicleHash(car.id) * 1.7) };
  return g;
}

const tongues = 110, puffs = 100;
export function fires(scene, canvas) {
  const dot = (stops) => canvas(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 1, 32, 32, 31);
    for (const [at, a] of stops) g.addColorStop(at, `rgba(255,255,255,${a})`);
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  const soft = dot([[0, 1], [0.35, 0.86], [0.7, 0.34], [1, 0]]);
  // A flame: wide and bright below, drawn out into a few tips.
  const hot = canvas(96, 128, (c) => {
    c.globalCompositeOperation = 'lighter';
    for (const [x, top, width, base, a] of [[48, 8, 21, 96, 0.55], [32, 42, 15, 100, 0.5], [66, 34, 15, 100, 0.5], [48, 52, 13, 104, 0.8]]) {
      for (let i = 0; i <= 26; i++) {
        const f = i / 26, y = base + (top - base) * f, r = width * (1 - f) ** 0.75 + 1.5, sway = 5 * sin(f * 5 + x);
        const g = c.createRadialGradient(x + sway, y, 0, x + sway, y, r);
        g.addColorStop(0, `rgba(255,255,255,${0.34 * a * (1 - 0.55 * f)})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, 96, 128);
      }
    }
  });
  const pool = (n, material) => Array.from({ length: n }, () => {
    const o = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false, opacity: 0, ...material }));
    o.visible = false;
    scene.add(o);
    return { o, age: 1, life: 0 };
  });
  const flame = pool(tongues, { map: hot, blending: T.AdditiveBlending }), smoke = pool(puffs, { map: soft });
  const known = new Map();
  let nextFlame = 0, nextPuff = 0, last = 0;
  const near = (a, b) => dist(a, b);

  function lick(x, y, z, size, life, rise, drift = 0.35) {
    Object.assign(flame[nextFlame++ % tongues], { x, y, z, size, life, rise, age: 0, dx: (random() - 0.5) * drift, dz: (random() - 0.5) * drift });
  }
  function puff(x, y, z, { from, grow, life, rise, shade, opacity }) {
    const s = smoke[nextPuff++ % puffs];
    Object.assign(s, { x, y, z, from, grow, life, rise, opacity, age: 0, dx: 0.45 + (random() - 0.5) * 0.7, dz: (random() - 0.5) * 0.7 });
    s.o.material.color.setScalar(shade);
    s.o.material.rotation = random() * 2 * PI;
  }
  // Somewhere on the car: mostly over the engine and out of the windows.
  function spot(c, size) {
    const place = random(), along = size.l * (place < 0.45 ? 0.62 : place < 0.85 ? -0.05 + (random() - 0.5) * 0.5 : -0.75), across = (random() - 0.5) * size.w;
    const y = size.h * (place < 0.45 ? 0.56 : place < 0.85 ? 0.68 : 0.55);
    return [c.x + along * cos(c.a) - across * sin(c.a), c.y + y, c.z + along * sin(c.a) + across * cos(c.a)];
  }

  function update(w, eye, delta, low, sizeOf) {
    if (w.tick < last - 1 || w.tick > last + 90) for (const s of [...flame, ...smoke]) s.life = 0;
    last = w.tick;
    const share = low ? 0.45 : 1;
    // The nearest ones are enough.
    const burning = w.cars
      .filter((c) => c.wreck?.shot && !c.carrier && !c.sinking && w.tick - c.wreck.tick < smoking && near(c, eye) < 220)
      .sort((a, b) => near(a, eye) - near(b, eye)).slice(0, 4);
    for (const c of burning) {
      const age = w.tick - c.wreck.tick, size = sizeOf(c);
      let k = known.get(c.id);
      if (k?.at !== c.wreck.tick) {
        known.set(c.id, (k = { at: c.wreck.tick, fire: 0, smoke: 0 }));
        if (age < 6) {
          // The explosion itself.
          for (let i = 0; i < 26 * share; i++) {
            const [x, y, z] = spot(c, size);
            lick(x, y, z, 1.5 + random() * 1.7, 0.45 + random() * 0.5, 2.5 + random() * 3.5, 7);
          }
          for (let i = 0; i < 10 * share; i++) {
            const [x, y, z] = spot(c, size);
            puff(x, y + 0.5, z, { from: 1.4, grow: 5, life: 2.4 + random() * 1.4, rise: 2.6 + random(), shade: 0.035, opacity: 0.62 });
          }
        }
      }
      if (!delta) continue;
      const heat = age > flames ? 0 : min(1, (flames - age) / (18 * 30)), crowd = burning.length > 2 ? 0.55 : 1;
      // As many on a slow computer as on a fast one.
      k.fire = max(-0.12, k.fire - delta);
      while (heat > 0.02 && k.fire < 0) {
        k.fire += 0.024 / (share * crowd * (0.35 + 0.65 * heat));
        const [x, y, z] = spot(c, size);
        lick(x, y, z, (0.7 + random() * 0.9) * (0.45 + 0.55 * heat), 0.4 + random() * 0.4, 1.1 + random() * 1.1);
      }
      k.smoke = max(-0.3, k.smoke - delta);
      while (k.smoke < 0) {
        const left = 1 - max(0, age - flames) / (smoking - flames);
        k.smoke += (0.13 + 0.25 * (1 - left)) / (share * crowd);
        const [x, y, z] = spot(c, size);
        puff(x, y + 0.45 + 0.5 * heat, z, {
          from: 0.6 + 0.5 * heat, grow: 2 + 1.6 * left, life: 2.8 + 1.6 * heat, rise: 1.5 + 1.3 * heat,
          shade: heat ? 0.012 + 0.05 * (1 - heat) : 0.07 + 0.2 * (1 - left), opacity: (0.34 + 0.44 * heat) * (0.35 + 0.65 * left),
        });
      }
    }
    if (known.size > 30) for (const id of known.keys()) if (!w.cars.some((c) => c.id === id && c.wreck?.shot)) known.delete(id);
    for (const s of flame) {
      s.age += delta / (s.life || 1);
      if (!(s.o.visible = s.life > 0 && s.age < 1)) continue;
      const t = s.age, { material: m } = s.o;
      s.o.position.set(s.x + s.dx * t * s.life, s.y + s.rise * t * s.life, s.z + s.dz * t * s.life);
      s.o.scale.set(s.size * (0.95 - 0.5 * t), s.size * (1.25 - 0.3 * t), 1);
      // Yellow at first, then orange and red.
      m.color.setRGB(3.4 * (1 - 0.4 * t), 1.7 * exp(-2 * t), 0.5 * exp(-5 * t));
      m.opacity = min(1, t * 9) * (1 - t) ** 0.7;
    }
    for (const s of smoke) {
      s.age += delta / (s.life || 1);
      if (!(s.o.visible = s.life > 0 && s.age < 1)) continue;
      const t = s.age;
      s.o.position.set(s.x + s.dx * t * s.life, s.y + s.rise * t * s.life, s.z + s.dz * t * s.life);
      s.o.scale.setScalar(s.from + s.grow * Math.sqrt(t));
      s.o.material.opacity = s.opacity * min(1, t * 7) * (1 - t) ** 0.9;
    }
  }
  return { update };
}
