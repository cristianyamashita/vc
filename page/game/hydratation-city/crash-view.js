// Draws the vehicles that tumble.js throws about: their orientation between two
// steps of the simulation, and the sparks, dust, splinters and steam around them.
import * as T from 'three';
import { bridge, clamp, height, river, waterLevel } from './world.js';
import { massHeight, moving } from './tumble.js';
import { blend } from './motion.js';

const { random, max, min, hypot, exp, cos, sin, PI } = Math;
const turned = new T.Quaternion(), base = new T.Vector3();

// Solo has no buffer of snapshots, so remember the step before the last one.
export function wreckPoses() {
  const known = new Map();
  return (c, tick, fraction) => {
    let k = known.get(c.id);
    if (!k || k.car !== c || k.now.tick > tick) known.set(c.id, (k = { car: c, now: state(c, tick) }));
    else if (k.now.tick !== tick) {
      k.before = k.now;
      k.now = state(c, tick);
    }
    if (known.size > 60) for (const id of known.keys()) if (known.get(id).now.tick < tick - 60) known.delete(id);
    const { before, now } = k;
    if (!before || now.tick - before.tick > 6 || hypot(now.x - before.x, now.z - before.z) > 14) return now;
    return blend(before, now, clamp((tick - 1 + fraction - before.tick) / (now.tick - before.tick), 0, 1));
  };
}
const state = (c, tick) => ({ tick, x: c.x, y: c.y, z: c.z, q: c.wreck.q });

// The model stands on its wheels. The simulation follows the centre of mass.
export function orient(g, car, pose, delta) {
  const H = massHeight(car);
  g.quaternion.copy(turned.fromArray(pose.q));
  base.set(0, -H, 0).applyQuaternion(turned);
  g.position.set(pose.x + base.x, pose.y + H + base.y, pose.z + base.z);
  g.userData.lift = 0;
  // The wheels keep turning for a while in the air.
  const spin = moving(car) ? 26 : (g.userData.spin ?? 0) * exp(-delta * 1.4);
  g.userData.spin = spin;
  if (spin > 0.2 && g.userData.wheels)
    for (const wheel of g.userData.wheels) wheel.rotation.z -= spin * delta * (wheel.position.z < 0 ? -1 : 1);
}

const puffs = 44, bits = 220;
export function crashView(scene, canvas) {
  const cloud = canvas(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,255,255,.95)');
    g.addColorStop(0.45, 'rgba(255,255,255,.42)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  const smoke = Array.from({ length: puffs }, () => {
    const o = new T.Sprite(new T.SpriteMaterial({ map: cloud, transparent: true, depthWrite: false, opacity: 0 }));
    o.visible = false;
    scene.add(o);
    return { o, age: 1, life: 0 };
  });
  // Sparks and splinters share one batch of small boxes.
  const chips = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), bits);
  chips.frustumCulled = false;
  chips.castShadow = false;
  chips.visible = false;
  chips.instanceColor = new T.InstancedBufferAttribute(new Float32Array(bits * 3), 3);
  scene.add(chips);
  const pieces = Array.from({ length: bits }, () => ({ life: 0, age: 1, p: [0, 0, 0], v: [0, 0, 0] }));
  const matrix = new T.Matrix4(), rotation = new T.Quaternion(), place = new T.Vector3(), size = new T.Vector3(),
    along = new T.Vector3(), ahead = new T.Vector3(1, 0, 0), color = new T.Color();
  let nextPuff = 0, nextBit = 0, alive = 0, last = 0;
  const seen = new Map();

  function puff(x, y, z, { grow, life, tint, opacity, rise = 0.5, from = 0.5, drift = 0.6 }) {
    const s = smoke[nextPuff++ % puffs];
    Object.assign(s, { x, y, z, grow, life, opacity, rise, from, age: 0, dx: (random() - 0.5) * drift, dz: (random() - 0.5) * drift });
    s.o.material.color.setHex(tint);
    s.o.material.rotation = random() * 6.28;
  }
  function chip(x, y, z, v, { life, tint, glow = 1, w, long = 1, bounce = 0.35 }) {
    const i = nextBit++ % bits, s = pieces[i];
    Object.assign(s, { p: [x, y, z], v, life, age: 0, w, long, bounce, turn: random() * 6.28, rate: (random() - 0.5) * 24 });
    s.rgb = color.setHex(tint).multiplyScalar(glow).toArray();
  }
  function sparks(at, v, force, share) {
    const n = Math.round(min(22, 4 + force * 1.3) * share);
    for (let i = 0; i < n; i++) {
      const a = random() * 6.28, fan = 1.5 + random() * 4.5;
      chip(at[0], at[1] + 0.06, at[2], [v[0] * (0.25 + random() * 0.55) + cos(a) * fan, 1 + random() * (2 + force * 0.35), v[2] * (0.25 + random() * 0.55) + sin(a) * fan], {
        life: 0.3 + random() * 0.55, tint: random() < 0.5 ? 0xffb347 : 0xffe2a0, glow: 4, w: 0.018 + random() * 0.018, long: 9,
      });
    }
  }
  // The first contact: glass, plastic and paint of the car.
  function splinters(c, paint, share) {
    const k = c.wreck, dir = [cos(k.heading), sin(k.heading)];
    const n = Math.round(46 * share);
    for (let i = 0; i < n; i++) {
      const a = random() * 6.28, out = random() * 7, on = 4 + random() * 15, kind = random();
      chip(c.x + dir[0] * 1.6, c.y + 0.5 + random() * 0.6, c.z + dir[1] * 1.6, [dir[0] * on + cos(a) * out, 2 + random() * 6.5, dir[1] * on + sin(a) * out], {
        life: 2.2 + random() * 2.6, tint: kind < 0.4 ? paint : kind < 0.75 ? 0x1b1d21 : 0xbfdde2, w: 0.05 + random() * 0.12, long: 1.6 + random(), bounce: 0.3,
      });
    }
    for (let i = 0; i < 6 * share; i++)
      puff(c.x + dir[0] * 2 + random() - 0.5, c.y + 0.7, c.z + dir[1] * 2 + random() - 0.5, { grow: 4.6, life: 1.1, tint: 0xb9b2a8, opacity: 0.4, rise: 1 });
  }
  const floor = (x, z) => (river(x, z) && !bridge(x, z) ? waterLevel(x, z) : height(x, z));

  // Called once per frame, after the vehicles have been placed.
  function update(w, near, delta, low, paintOf) {
    const share = low ? 0.45 : 1;
    // A replay may go back to before the crash, and show it again.
    if (w.tick < last - 1 || w.tick > last + 90) {
      seen.clear();
      for (const s of smoke) s.life = 0;
      for (const s of pieces) if (s.life) s.age = s.life;
    }
    last = w.tick;
    for (const c of w.cars) {
      const k = c.wreck;
      if (!(k?.q || k?.shot) || hypot(c.x - near.x, c.z - near.z) > 170) continue;
      let s = seen.get(c.id);
      if (!s || s.wreck !== k.tick) {
        seen.set(c.id, (s = { wreck: k.tick, hit: -1, steam: 0 }));
        if (w.tick - k.tick < 6) splinters(k.q ? c : { ...c, wreck: { heading: c.a + PI * random() } }, paintOf(c), share * (k.back ? 0.5 : 1));
      }
      // The fire is in burnt.js.
      if (!k.q) continue;
      const { hit } = k;
      if (hit && hit.tick !== s.hit && w.tick - hit.tick < 6) {
        s.hit = hit.tick;
        const wetted = river(hit.at[0], hit.at[2]) && !bridge(hit.at[0], hit.at[2]);
        if (!wetted) {
          sparks(hit.at, k.v, hit.force, share);
          const n = Math.ceil(min(4, hit.force / 3) * share);
          for (let i = 0; i < n; i++)
            puff(hit.at[0] + random() - 0.5, hit.at[1] + 0.25, hit.at[2] + random() - 0.5, {
              grow: 2 + min(3, hit.force * 0.3), life: 0.7 + random() * 0.6, tint: 0xa89d8d, opacity: 0.3, rise: 0.8,
            });
        }
      }
      if (k.splash && !s.splash && w.tick - k.splash < 12) {
        s.splash = true;
        const y = waterLevel(c.x, c.z);
        for (let i = 0; i < 46 * share; i++) {
          const a = random() * 6.28, out = 2 + random() * 6;
          chip(c.x + cos(a), y + 0.1, c.z + sin(a), [cos(a) * out, 5 + random() * 7, sin(a) * out], { life: 1.1 + random() * 0.6, tint: 0xdcecf2, w: 0.05 + random() * 0.07, bounce: 0 });
        }
        for (let i = 0; i < 9 * share; i++)
          puff(c.x + (random() - 0.5) * 4, y + 0.6, c.z + (random() - 0.5) * 4, { grow: 6, life: 1.2, tint: 0xe6f1f5, opacity: 0.5, rise: 2.4 });
      }
      // Steam from the crushed front until the car is taken away.
      if (k.rest !== undefined && !k.sunk && !k.back && (s.steam -= delta) < 0) {
        s.steam = low ? 0.5 : 0.24;
        puff(c.x + cos(c.a) * 1.7 + (random() - 0.5) * 0.6, c.y + 0.75, c.z + sin(c.a) * 1.7 + (random() - 0.5) * 0.6, {
          grow: 2.1, life: 2.2, tint: random() < 0.35 ? 0x5a5a5c : 0xc9ccce, opacity: 0.2, rise: 1.25, from: 0.3,
        });
      }
    }
    if (seen.size > 40) for (const id of seen.keys()) if (!w.cars.some((c) => c.id === id && c.wreck)) seen.delete(id);
    for (const s of smoke) {
      s.age += delta / (s.life || 1);
      s.o.visible = s.life > 0 && s.age < 1;
      if (!s.o.visible) continue;
      const t = s.age;
      s.o.position.set(s.x + s.dx * t * s.life, s.y + s.rise * t * s.life, s.z + s.dz * t * s.life);
      s.o.scale.setScalar(s.from + s.grow * Math.sqrt(t));
      s.o.material.opacity = s.opacity * min(1, t * 9) * (1 - t) ** 1.3;
    }
    let live = 0;
    for (let i = 0; i < bits; i++) {
      const s = pieces[i];
      if (!s.life) continue;
      s.age += delta;
      if (s.age >= s.life) {
        s.life = 0;
        chips.setMatrixAt(i, matrix.makeScale(0, 0, 0));
        continue;
      }
      live++;
      s.v[1] -= 9.81 * delta;
      for (let j = 0; j < 3; j++) s.p[j] += s.v[j] * delta;
      const ground = floor(s.p[0], s.p[2]);
      if (s.p[1] < ground + s.w / 2 && s.v[1] < 0 && s.p[1] > ground - 1.5) {
        if (!s.bounce) s.life = 0.001;
        s.p[1] = ground + s.w / 2;
        s.v = [s.v[0] * 0.55, -s.v[1] * s.bounce, s.v[2] * 0.55];
        s.rate *= 0.5;
      }
      s.turn += s.rate * delta;
      const fade = min(1, (s.life - s.age) * 4);
      if (s.long > 5) {
        // A spark is a streak along its own path.
        along.fromArray(s.v);
        const speed = along.length() || 1;
        rotation.setFromUnitVectors(ahead, along.divideScalar(speed));
        size.set(s.w * min(s.long, 1 + speed), s.w, s.w).multiplyScalar(fade);
      } else {
        rotation.setFromAxisAngle(along.set(sin(i), cos(i * 1.7), sin(i * 2.3)).normalize(), s.turn);
        size.set(s.w * s.long, s.w * 0.24, s.w).multiplyScalar(max(0.01, fade));
      }
      chips.setMatrixAt(i, matrix.compose(place.fromArray(s.p), rotation, size));
      chips.instanceColor.setXYZ(i, ...s.rgb);
    }
    chips.visible = live > 0;
    if (live || alive) {
      chips.instanceMatrix.needsUpdate = true;
      chips.instanceColor.needsUpdate = true;
    }
    alive = live;
  }
  return { update };
}
