import * as T from 'three';
import { random, TAU, relief, smooth, river, slope } from './world.js';
import { Model, timber } from './forms.js';
import { riverTraffic } from './river.js';
import { bridgeHeight } from './architecture.js';

function glowTexture() {
  const map = document.createElement('canvas');
  map.width = map.height = 96;
  const c = map.getContext('2d'),
    rad = c.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [at, a] of [
    [0, 1],
    [0.18, 0.68],
    [0.46, 0.27],
    [0.79, 0.046],
    [1, 0],
  ])
    rad.addColorStop(at, 'rgba(255,255,255,' + a + ')');
  c.fillStyle = rad;
  c.fillRect(0, 0, 96, 96);
  return new T.CanvasTexture(map);
}

function citizen(mat, i, age) {
  const m = new Model(),
    hood = i % 3 === 2,
    coat = [0xc83723, 0x28769c, 0xffb739, 0x97396a, 0x076956, 0x7654a5][i % 6];
  const skin = [0xf5c791, 0xbd7a4f, 0xe6a36c, 0x834c35][i % 4];
  m.orb(0, 0.919, 0, 0.169, 0.195, 0.177, skin, 0);
  m.orb(0, 1.006, -0.037, 0.181, 0.16, 0.185, i % 2 ? 0x532c19 : 0x39271f, -1);
  for (const s of [-1, 1]) m.orb(0.062 * s, 0.936, 0.161, 0.018, 0.024, 0.014, 0x31221a, -1);
  m.cone(0, 0.614, 0, hood ? 0.235 : 0.164, 0.203, 0.45, coat, 7);
  m.cone(0, 0.54, 0, 0.195, 0.194, 0.061, timber(0x482b1b), 8);
  m.cone(0, 0.809, 0, 0.182, 0.138, 0.077, 0xffecc9, 9);
  if (hood) m.cone(0, 0.366, 0, 0.279, 0.173, 0.362, coat, 9);
  if (i % 3 === 0 || age >= 2) {
    const c = age >= 2 ? 0x3e4b54 : 0xc58b34;
    m.cone(0, 1.074, 0, 0.281, 0.282, 0.04, c, 10);
    m.cone(0, 1.16, 0, 0.157, age >= 2 ? 0.159 : 0.069, 0.162, c, 10);
  } else if (hood) m.orb(0, 1.075, -0.075, 0.206, 0.149, 0.202, 0xf7e7c4, -1);
  const body = m.mesh(mat, false),
    legs = [],
    arms = [];
  const stage = new T.Group();
  stage.add(body);
  for (const s of [-1, 1]) {
    const a = new Model(),
      b = new Model();
    a.box(0, -0.169, 0, 0.117, 0.334, 0.128, 0x49352b);
    a.box(0, -0.343, 0.031, 0.127, 0.129, 0.202, 0x321f17);
    b.cone(0, -0.16, 0, 0.067, 0.096, 0.338, coat, 6);
    b.orb(0, -0.349, 0, 0.071, 0.078, 0.071, skin, -1);
    const leg = a.mesh(mat, false),
      arm = b.mesh(mat, false);
    leg.position.set(0.084 * s, 0.428, 0);
    arm.position.set(0.214 * s, 0.748, 0);
    stage.add(leg, arm);
    legs.push(leg);
    arms.push(arm);
  }
  return {
    stage,
    walk(phase) {
      const step = Math.sin(phase) * 0.489;
      body.position.y = 0.024 * Math.cos(phase * 2);
      legs[0].rotation.x = arms[1].rotation.x = step;
      legs[1].rotation.x = arms[0].rotation.x = -step;
    },
  };
}

function sheep(mat) {
  const m = new Model(),
    wool = 0xeee6d2;
  m.orb(0, 0.55, 0, 0.398, 0.422, 0.564, wool, 0);
  for (let j = 0; j < 6; j++)
    m.orb(0.23 * Math.cos(j * 1.047), 0.64, 0.348 * Math.sin(j * 1.047), 0.247, 0.293, 0.272, wool, -1);
  for (const s of [-1, 1]) {
    m.orb(0.164 * s, 0.714, 0.456, 0.123, 0.061, 0.113, 0x574339, -1);
    for (const j of [-1, 1]) m.cone(0.185 * s, 0.231, j * 0.341, 0.073, 0.082, 0.463, 0x43342a, 5);
  }
  m.orb(0, 0.589, 0.516, 0.207, 0.216, 0.25, 0x43342a, -1);
  m.orb(0, 0.817, 0.452, 0.209, 0.123, 0.19, wool, -1);
  return m.mesh(mat, false);
}

function duck(mat, i) {
  const m = new Model();
  m.orb(0, 0.124, 0, 0.163, 0.129, 0.289, i ? 0xf0d69c : 0xe7e3d7, 0);
  m.orb(0, 0.298, 0.19, 0.116, 0.139, 0.121, i ? 0xf5cc75 : 0x266951, 0);
  m.box(0, 0.274, 0.324, 0.153, 0.061, 0.143, 0xe59228);
  return m.mesh(mat, false);
}
function swift(mat) {
  const root = new T.Group(),
    m = new Model();
  m.orb(0, 0, 0, 0.052, 0.059, 0.268, 0x2e353d, -1);
  m.face(
    [
      [0, 0, -0.123],
      [-0.119, 0, -0.336],
      [0.119, 0, -0.336],
    ],
    0x263238,
  );
  const wings = [];
  for (const s of [-1, 1]) {
    const wing = new Model();
    wing.face(
      [
        [0, 0, 0.139],
        [s * 0.337, 0.068, 0.21],
        [s * 0.596, 0.06, -0.016],
        [s * 0.27, 0, 0.03],
        [0, 0, -0.087],
      ],
      0x202837,
    );
    const mesh = wing.mesh(mat, false);
    root.add(mesh);
    wings.push(mesh);
  }
  root.add(m.mesh(mat, false));
  return { root, wings };
}

function motes(max, map, color, additive = false) {
  const geometry = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(max * 3), 3).setUsage(T.DynamicDrawUsage);
  const size = new T.BufferAttribute(new Float32Array(max), 1).setUsage(T.DynamicDrawUsage);
  const opacity = new T.BufferAttribute(new Float32Array(max), 1).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position', pos);
  geometry.setAttribute('size', size);
  geometry.setAttribute('alpha', opacity);
  const uniforms = { puff: { value: map }, tint: { value: new T.Color(color) }, pixels: { value: 1000 } };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: additive ? T.AdditiveBlending : T.NormalBlending,
    vertexShader: `attribute float size,alpha;uniform float pixels;varying float strength;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(size*pixels/max(.1,-p.z),1.,174.);
        strength=alpha;
      }`,
    fragmentShader: `uniform sampler2D puff;uniform vec3 tint;varying float strength;
      void main(){
        float a=texture2D(puff,gl_PointCoord).a;
        gl_FragColor=vec4(tint,a*strength);
      }`,
  });
  const points = new T.Points(geometry, material);
  points.frustumCulled = false;
  points.layers.set(1);
  points.renderOrder = 5;
  let n = 0;
  return {
    points,
    uniforms,
    add(x, y, z, s, a) {
      if (n >= max) return;
      pos.setXYZ(n, x, y, z);
      size.setX(n, s);
      opacity.setX(n, a);
      n++;
    },
    finish(pixels) {
      uniforms.pixels.value = pixels;
      points.visible = n > 0;
      geometry.setDrawRange(0, n);
      if (n) pos.needsUpdate = size.needsUpdate = opacity.needsUpdate = true;
      n = 0;
    },
  };
}

export function life(scene, mat, u) {
  const sail = riverTraffic(scene, mat, u);
  let trading = false;
  const actors = new T.Group(),
    rng = random(87331),
    map = glowTexture();
  const mist = motes(260, map, 0xedeade);
  const lamps = motes(240, map, 0xffad47, true);
  const particles = motes(420, map, 0xffecb7, true),
    bursts = [];
  const lights = Array.from({ length: 4 }, () => new T.PointLight(0xff933c, 0, 7.9, 2));
  scene.add(actors, mist.points, lamps.points, particles.points, ...lights);
  const shade = new T.MeshBasicMaterial({
    map,
    color: 0x241f12,
    transparent: true,
    opacity: 0.69,
    depthWrite: false,
  });
  function shadow(size) {
    const blob = new T.Mesh(new T.PlaneGeometry(size, size), shade);
    blob.rotation.x = -Math.PI / 2;
    actors.add(blob);
    blob.layers.set(1);
    return blob;
  }
  const walkers = [],
    birds = [],
    ducks = [],
    lambs = [];
  let sources = [],
    chimneys = [],
    streets = [],
    era = -1;
  const drops = new Float32Array(3 * 2 * 510);
  const rainGeo = new T.BufferGeometry();
  rainGeo.setAttribute('position', new T.BufferAttribute(drops, 3).setUsage(T.DynamicDrawUsage));
  const rain = new T.LineSegments(
    rainGeo,
    new T.LineBasicMaterial({ color: 0xcbeafc, opacity: 0.39, transparent: true, depthWrite: false }),
  );
  rain.frustumCulled = false;
  rain.layers.set(1);
  scene.add(rain);
  const glimmers = Array.from({ length: 510 }, () => [rng(), rng(), rng(), rng()]);
  for (let i = 0; i < 5; i++) {
    const b = swift(mat);
    birds.push(b);
    actors.add(b.root);
  }
  for (let i = 0; i < 4; i++) {
    const d = duck(mat, i);
    if (i) d.scale.setScalar(0.71);
    ducks.push(d);
    actors.add(d);
  }
  for (let i = 0; i < 3; i++) {
    const mesh = sheep(mat);
    actors.add(mesh);
    lambs.push({ mesh, blob: shadow(1.64) });
  }
  function refresh(g, world, parcels, paths, streetLights) {
    trading = Object.values(g.buildings).some((b) => b.kind === 'dock');
    const people = paths.length;
    if (era !== g.age) {
      for (const w of walkers) {
        w.stage.removeFromParent();
        w.stage.traverse((o) => o.geometry?.dispose());
        w.blob.removeFromParent();
        w.blob.geometry.dispose();
      }
      walkers.length = 0;
      era = g.age;
    }
    while (walkers.length < people) {
      const w = citizen(mat, walkers.length, g.age);
      w.stage.scale.setScalar(0.95);
      actors.add(w.stage);
      walkers.push({ ...w, blob: shadow(1.319) });
    }
    for (let i = 0; i < walkers.length; i++) walkers[i].stage.visible = walkers[i].blob.visible = i < people;
    const meadow = [...world.values()]
      .filter((c) => c.type === 'meadow' && g.owned.includes(c.key) && !g.buildings[c.key])
      .sort((a, b) => Math.hypot(a.x - 4, a.z - 7) - Math.hypot(b.x - 4, b.z - 7))[0];
    for (const l of lambs) {
      l.field = meadow;
      l.mesh.visible = l.blob.visible = !!meadow;
    }
    sources = [...parcels.values()].flatMap((p) => p.lights).concat(streetLights);
    chimneys = [...parcels.values()].flatMap((p) => p.smoke);
    streets = paths;
    for (const p of streets) p.length = p.line.getLength();
  }
  function burst(point, major = false) {
    for (let i = 0; i < (major ? 95 : 32); i++) {
      const t = TAU * rng(),
        v = (major ? 6.3 : 3.15) * rng();
      bursts.push({
        x: point.x + Math.sin(t) * 1.9,
        y: point.y + 0.27 + rng() * 0.54,
        z: point.z + Math.cos(t) * 1.9,
        vx: Math.sin(t) * v,
        vy: 3.15 + rng() * (major ? 9.73 : 4.14),
        vz: Math.cos(t) * v,
        age: 0,
      });
    }
  }
  const dir = new T.Vector3(),
    p = new T.Vector3();
  function animate(t, dt, camera, focus, pixels, settings) {
    const night = u.night.value,
      rainOn = settings.weather === 'rain',
      snowing = u.snow.value > 0.6;
    const reduced = settings.quality === 'eco';
    sail(t, dt, trading);
    const count = streets.length;
    for (const [i, w] of walkers.entries()) {
      if (!w.stage.visible || !count) continue;
      const path = streets[i % count];
      const k = ((t * (0.98 + (i % 4) * 0.19)) / path.length + i * 0.693 + 0.17) % 2;
      const forward = k < 1,
        dist = 0.049 + 0.892 * (forward ? k : 2 - k);
      path.line.getPointAt(dist, p);
      path.line.getTangentAt(dist, dir);
      const offset = 0.168 * (forward ? 1 : -1);
      const x = p.x + dir.z * offset;
      let z = p.z - dir.x * offset;
      if (path.bridge) {
        // Pedestrians use the raised walkways, leaving the lane for carts.
        const fade = smooth(6.29, 4.47, Math.abs(x - river(0)));
        z += ((i % 2 ? -1.12 : 1.12) - z) * fade;
      }
      const h =
        path.bridge && Math.abs(x - river(0)) < 5.86
          ? bridgeHeight(x - river(0)) + 0.158
          : relief(x, z) + 0.025;
      w.stage.position.set(x, h, z);
      w.stage.rotation.y = Math.atan2(dir.x, dir.z) + (forward ? 0 : Math.PI);
      w.walk(t * (6.55 + (i % 4) * 0.45) + i);
      w.blob.position.set(x + 0.092, h + 0.021, z - 0.04);
    }
    for (const [i, { mesh, field, blob }] of lambs.entries()) {
      if (!field) continue;
      const a = t * 0.119 + i * 2.23;
      const x = field.x + 1.491 * Math.cos(a),
        z = field.z + 1.26 * Math.sin(a);
      const y = relief(x, z);
      mesh.position.set(x, y + 0.044 + 0.019 * Math.sin(8 * a), z);
      mesh.rotation.y = -a + 0.3 * Math.sin(0.63 * t + i);
      mesh.rotation.x = 0.211 * Math.sin(t * 1.46 + i) + 0.078;
      blob.position.set(x + 0.11, y + 0.069, z);
    }
    for (const [i, b] of birds.entries()) {
      const a = t * 0.159 + i * 0.079,
        x = Math.cos(a) * (16 + i * 0.87),
        z = Math.sin(a) * (11 + i * 0.32);
      b.root.position.set(x, 11.12 + i * 0.369 + 0.72 * Math.sin(0.55 * t + i), z);
      b.root.rotation.y = -a;
      b.root.rotation.z = 0.22;
      b.wings[0].rotation.z = 0.49 * Math.sin(t * 7.55 + i) - 0.134;
      b.wings[1].rotation.z = -b.wings[0].rotation.z;
      b.root.visible = night < 0.7 && !rainOn;
    }
    for (const [i, d] of ducks.entries()) {
      const z = 12.97 + Math.sin(t * 0.106) * 3.33 - i * 0.658;
      const near = Math.min(...u.wakes.value.map((boat) => Math.abs(boat.y - z)));
      const escape = 1 - smooth(1.5, 5.4, near);
      const x = river(z) + Math.sin(i + t * 0.711) * 0.53 + escape * 1.522 * Math.hypot(1, slope(z));
      d.position.set(x, 0.032 + 0.021 * Math.cos(t * 3 + i), z);
      d.rotation.y =
        Math.atan(slope(z)) + Math.sin(t * 0.43 + i) * 0.61 + (Math.cos(t * 0.106) < 0 ? Math.PI : 0);
    }
    if (!reduced)
      for (const [i, v] of chimneys.entries())
        for (let j = 0; j < 12; j++) {
          const f = (t * 0.291 + j / 12 + i * 0.615) % 1;
          const x = v.x + f * f * 2.14 + f * 0.23 * Math.sin(1.93 * t + i + j * 0.33);
          mist.add(
            x,
            v.y + f * 3.18,
            v.z + 0.28 * Math.sin(t * 0.716 + i) * f,
            0.644 + 2.03 * f,
            (1 - f) * 0.54,
          );
        }
    if (night > 0) {
      sources.sort((a, b) => a.distanceToSquared(focus) - b.distanceToSquared(focus));
      for (const v of sources) {
        lamps.add(v.x, v.y + 0.026, v.z, 2.33, night * 0.931);
        lamps.add(v.x, v.y + 0.026, v.z, 0.72, night);
      }
      for (const [i, l] of lights.entries()) {
        if (sources[i]) l.position.copy(sources[i]);
        l.intensity = sources[i] ? night * (8.5 + 0.47 * Math.sin(t * 5.173 + i)) : 0;
      }
    } else for (const l of lights) l.intensity = 0;
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.age += dt;
      b.vy -= dt * 9.81;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      if (b.y < relief(b.x, b.z) || b.age > 2.15) {
        bursts.splice(i, 1);
        continue;
      }
      particles.add(b.x, b.y, b.z, 0.286, 1.29 - b.age * 0.54);
    }
    rain.visible = rainOn && !snowing;
    if (!reduced || rainOn)
      for (let i = 0; i < (rainOn ? 510 : snowing ? 260 : 42); i++) {
        const [a, b, c, k] = glimmers[i],
          x = focus.x + (a - 0.5) * 63,
          z = focus.z + (b - 0.5) * 51;
        if (rainOn && !snowing) {
          const y = (1 - ((c + t * 0.936) % 1)) * 26;
          drops.set([x - 0.12 * y, y, z, x - 0.12 * y - 0.094, y + 0.833, z], 6 * i);
        } else if (snowing) {
          const y = (1 - ((c + t * (0.063 + 0.047 * k)) % 1)) * 21;
          particles.add(x + 0.72 * Math.sin(t + c * 6), y, z, 0.15 + 0.113 * k, 0.79);
        } else if (night > 0.2)
          particles.add(
            x + Math.sin(0.76 * t + c),
            1.68 + 2.93 * k + Math.sin(t + k * 11),
            z,
            0.19 + 0.15 * k,
            night * (0.73 + 0.5 * Math.sin(3 * t + c * 20)),
          );
      }
    if (rain.visible) rainGeo.attributes.position.needsUpdate = true;
    mist.finish(pixels);
    lamps.finish(pixels);
    particles.finish(pixels);
  }
  return {
    refresh,
    animate,
    burst,
    visible(show) {
      actors.visible = show;
    },
  };
}
