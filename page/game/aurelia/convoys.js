import * as T from 'three';
import { Model, metal, stone, timber, linen } from './forms.js';
import { bridgeHeight, banner } from './architecture.js';
import { relief, river, bank, TAU, clamp, smooth } from './world.js';
import { itinerary } from './journey.js';
import { living, seats, army, capital, fort, banners, campaignProgress } from './realms.js';

const steel = metal(0x92a6ae),
  brass = metal(0xeab550),
  wood = timber(0x804425),
  oak = timber(0x49281b);
const sides = [-1, 1];
export function trooper(m, dye, standard = false, blade = false) {
  const silk = linen(dye);
  m.cone(0, 0.57, 0, 0.242, 0.182, 0.47, silk, 8);
  m.cone(0, 0.764, 0, 0.186, 0.249, 0.28, steel, 9);
  m.cone(0, 0.61, 0, 0.224, 0.207, 0.085, oak, 8);
  m.box(0, 0.61, 0.218, 0.095, 0.076, 0.035, brass);
  m.orb(0, 1.017, 0, 0.185, 0.205, 0.189, 0xd69361);
  m.cone(0, 1.153, 0, 0.232, 0.124, 0.195, steel, 10);
  m.cone(0, 1.088, 0, 0.26, 0.226, 0.052, brass, 10);
  m.cone(0, 1.293, 0, 0.08, 0.003, 0.116, brass, 8);
  m.box(0, 1.024, 0.2, 0.039, 0.165, 0.036, steel);
  m.orb(0, 1.35, -0.114, 0.07, 0.075, 0.186, dye, 0, 0.12, -0.1);
  for (const s of sides) {
    m.orb(s * 0.068, 1.047, 0.172, 0.022, 0.022, 0.025, 0x301b12, -1);
    m.orb(s * 0.236, 0.838, 0, 0.112, 0.125, 0.121, steel);
    m.rod([s * 0.219, 0.84, 0], [s * 0.265, 0.64, 0.132], 0.085, silk);
    m.orb(s * 0.267, 0.674, 0.18, 0.077, 0.081, 0.085, oak, -1);
  }
  if (!blade) {
    m.cone(0.267, 1.049, 0.186, 0.023, 0.022, 2.05, oak, 6);
    if (!standard) m.cone(0.267, 2.178, 0.186, 0.077, 0.001, 0.25, steel, 5);
    else m.cone(0.267, 2.371, 0.186, 0.028, 0.027, 0.644, oak, 6);
  }
  m.cone(-0.25, 0.64, 0.261, 0.288, 0.288, 0.062, brass, 10, Math.PI * 0.5);
  m.cone(-0.25, 0.64, 0.303, 0.246, 0.246, 0.039, silk, 10, Math.PI * 0.5);
  m.box(-0.25, 0.64, 0.332, 0.149, 0.149, 0.056, brass, 0, 0, 0.7854);
}
export function boot(m, s) {
  m.box(s * 0.093, -0.168, 0, 0.125, 0.32, 0.134, 0x392623);
  m.box(s * 0.093, -0.328, 0.04, 0.145, 0.143, 0.223, oak);
}

function garrison(c, realm, guard, mat) {
  const m = new Model(),
    dye = banners[realm.id].silk;
  const n = Math.min(6, Math.ceil(realm.army / 2));
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1,
      x = side * (1.65 + 0.74 * Math.floor(i / 2)),
      z = 3.735 - Math.floor(i / 2) * 0.393;
    const y = relief(c.x + x, c.z + z);
    m.group(x, y - c.y, z, -0.24 * side, () => {
      trooper(m, dye);
      for (const s of sides) m.group(0, 0.407, 0, 0, () => boot(m, s));
    });
  }
  if (guard) {
    for (let i = 0; i < 40; i++) {
      const angle = (i * TAU) / 40;
      if (Math.cos(angle) > 0.88) continue;
      const x = 4.21 * Math.sin(angle),
        z = 4.21 * Math.cos(angle),
        h = relief(c.x + x, c.z + z) - c.y;
      m.group(x, h, z, angle, () => {
        m.box(0, 0.49, 0, 0.71, 1.86, 0.46, stone(0x807870));
        m.box(0, 1.42, 0, 0.73, 0.17, 0.56, stone(0xd7b987));
        m.box(0, 1.69, 0, 0.36, 0.42, 0.49, stone(0xc7b494));
        if (i % 4 === 0) {
          m.box(0, 1.03, 0.252, 0.51, 0.84, 0.07, dye);
          m.box(0, 1.04, 0.301, 0.23, 0.23, 0.062, brass, 0, 0, Math.PI * 0.25);
        }
      });
    }
  }
  const guards = m.mesh(mat);
  guards.position.set(c.x, c.y, c.z);
  return guards;
}

// The horse turns first at the drawbar. The axles follow on a shorter
// chord so the cart trails the bend and its wheels stay on the road.
function wagon(root, mat, dye) {
  const m = new Model(),
    silk = linen(dye),
    coat = 0x99542c;
  const wheels = [],
    feet = [];
  const harness = new T.Group(),
    draft = new T.Group(),
    animal = new Model();
  harness.position.z = 0.367;
  draft.position.z = -0.367;
  harness.add(draft);
  root.add(harness);
  m.box(0, 0.536, -0.433, 1.21, 0.18, 1.66, wood);
  for (const s of sides) {
    m.box(s * 0.553, 0.825, -0.423, 0.111, 0.555, 1.63, wood);
    m.box(0, 0.825, -0.423 + s * 0.771, 1.17, 0.55, 0.116, wood);
    animal.box(s * 0.433, 0.623, 0.976, 0.07, 0.075, 1.62, oak);
    for (const z of [-0.932, 0.03]) {
      const w = new Model();
      for (let i = 0; i < 14; i++) {
        const a = (i * TAU) / 14;
        w.box(0, Math.sin(a) * 0.397, Math.cos(a) * 0.397, 0.096, 0.199, 0.057, oak, -a);
      }
      for (let i = 0; i < 4; i++) w.box(0, 0, 0, 0.059, 0.051, 0.789, wood, (i * TAU) / 8);
      w.cone(0, 0, 0, 0.097, 0.1, 0.178, brass, 8, 0, 0, Math.PI / 2);
      const wheel = w.mesh(mat, false);
      wheel.position.set(s * 0.694, 0.432, z);
      root.add(wheel);
      wheels.push(wheel);
    }
    // Crossed pairs of legs for the trot.
    const legs = new Model();
    for (const z of [0.88, 1.648]) {
      const x = s * (z === 0.88 ? -1 : 1) * 0.157;
      legs.cone(x, -0.24, z - 1.272, 0.067, 0.092, 0.49, coat, 6);
      legs.box(x, -0.494, z - 1.272, 0.163, 0.127, 0.204, oak);
    }
    const pair = legs.mesh(mat, false);
    pair.position.set(0, 0.578, 1.272);
    draft.add(pair);
    feet.push(pair);
  }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * Math.PI) / 8;
    m.box(
      Math.cos(a) * 0.593,
      1.074 + 0.598 * Math.sin(a),
      -0.473,
      0.257,
      0.084,
      1.64,
      i % 2 ? silk : linen(0xffebbc),
      0,
      0,
      a - Math.PI / 2,
    );
  }
  m.orb(0, 0.863, -0.98, 0.48, 0.494, 0.362, 0xf6be4e);
  animal.orb(0, 0.827, 1.239, 0.331, 0.359, 0.719, coat, 1);
  animal.rod([0, 0.869, 1.628], [0, 1.385, 1.897], 0.272, coat, 8, 0.142);
  animal.orb(0, 1.325, 2.043, 0.175, 0.201, 0.296, coat);
  animal.orb(0, 1.236, 2.244, 0.131, 0.131, 0.136, 0xe0b678, -1);
  animal.rod([0, 1.419, 1.816], [0, 0.991, 1.554], 0.097, oak);
  animal.rod([0, 0.966, 0.651], [0, 0.466, 0.498], 0.084, oak);
  animal.box(0, 1.069, 1.271, 0.624, 0.163, 0.314, silk);
  for (const s of sides) {
    animal.cone(s * 0.092, 1.566, 1.915, 0.066, 0.013, 0.191, coat, 5);
    animal.orb(s * 0.16, 1.375, 2.078, 0.036, 0.036, 0.036, 0x21181a, -1);
    animal.rod([s * 0.16, 1.337, 2.162], [s * 0.46, 0.809, 0.373], 0.015, oak);
  }
  root.add(m.mesh(mat, false));
  draft.add(animal.mesh(mat, false));
  return (d, moving, t, wind, turn, grade) => {
    harness.rotation.y = turn;
    harness.rotation.x = grade;
    for (const wheel of wheels) wheel.rotation.x = d / 0.43;
    for (const [i, foot] of feet.entries()) {
      foot.position.z = 1.272 + (i ? -1 : 1) * moving * Math.cos(5 * d) * 0.119;
      foot.position.y = 0.578 + moving * Math.max(0, Math.sin(5 * d) * (i ? -1 : 1)) * 0.102;
    }
  };
}
function squad(root, mat, dye, size) {
  const party = [];
  const body = new Model();
  const slots = [
    [0, 0.43],
    [-0.69, -0.36],
    [0.69, -0.36],
    [-0.58, -1.16],
    [0.58, -1.16],
  ];
  for (const [i, [x, z]] of slots.slice(0, size).entries())
    body.group(x, 0, z, 0, () => trooper(body, dye, !i));
  root.add(body.mesh(mat, false));
  for (const s of sides) {
    const legs = new Model();
    for (const [x, z] of slots.slice(0, size)) legs.group(x, 0, z, 0, () => boot(legs, s));
    const foot = legs.mesh(mat, false);
    root.add(foot);
    party.push(foot);
  }
  const pennant = banner(dye);
  pennant.flag.position.set(0.267, 2.67, 0.63);
  pennant.flag.scale.setScalar(0.72);
  root.add(pennant.flag);
  return (d, moving, t, wind) => {
    for (const [i, legs] of party.entries()) {
      legs.position.z = (i ? -1 : 1) * moving * Math.sin(6 * d) * 0.145;
      legs.position.y = 0.419 + moving * Math.max(0, Math.cos(6 * d) * (i ? -1 : 1)) * 0.127;
    }
    pennant.update(t, wind);
  };
}

function height(x, z) {
  return Math.abs(z) < 1.2 && Math.abs(x - river(0)) < 5.9
    ? bridgeHeight(x - river(0)) + 0.1
    : Math.max(0.12, relief(x, z));
}
function convoy(road, mat, from, size) {
  const root = new T.Group(),
    colors = banners[from];
  const step = size ? squad(root, mat, colors.silk, size) : wagon(root, mat, colors.silk);
  const raft = new Model();
  for (let i = 0; i < 7; i++) raft.box((i - 3) * 0.342, -0.069, 0, 0.323, 0.18, 4.6, wood);
  for (const z of [-1.79, 1.79]) raft.box(0, -0.17, z, 2.48, 0.194, 0.19, oak);
  const ferry = raft.mesh(mat, false);
  root.add(ferry);
  let progress = 0,
    goal = 0;
  function animate(t, dt, wind) {
    let forward = true,
      moving = 1,
      pivot = 0;
    if (size) {
      const delta = goal - progress;
      progress += clamp(delta, 0, (dt * 3.8) / road.length);
      moving = clamp(delta * road.length * 1.3);
    } else {
      const length = road.length / 2.32,
        leg = length + 2.1;
      const phase = (t + 0.09 * from * length) % (2 * leg);
      forward = phase < leg;
      const travel = phase % leg;
      const ratio = clamp(travel / length);
      progress = forward ? ratio : 1 - ratio;
      pivot = smooth(length + 0.19, leg - 0.19, travel);
      moving = travel > length ? Math.sin(Math.PI * pivot) : 1;
    }
    const direction = forward ? 1 : -1;
    const sample = (d) => road.sample(progress + (direction * d) / road.length);
    const p = sample(0),
      lo = sample(-0.94),
      hi = sample(size ? 0.94 : 0.4);
    const yaw = Math.atan2(hi.x - lo.x, hi.z - lo.z);
    const pitch = (a, b) =>
      clamp(Math.atan2(height(a.x, a.z) - height(b.x, b.z), Math.hypot(b.x - a.x, b.z - a.z)), -0.45, 0.45);
    const h = height(p.x, p.z);
    ferry.visible = h <= 0.128 && bank(p.x, p.z) < 0.3;
    root.position.set(p.x, h + (ferry.visible ? 0.029 * Math.sin(2 * t) : 0.02), p.z);
    root.rotation.order = 'YXZ';
    root.rotation.y = yaw + pivot * Math.PI;
    root.rotation.x = ferry.visible ? 0.041 * Math.sin(2 * t) : pitch(lo, hi) * Math.cos(pivot * Math.PI);
    let turn = 0,
      grade = 0;
    if (!size && !ferry.visible) {
      const lead = sample(2.17);
      if (Math.hypot(lead.x - hi.x, lead.z - hi.z) > 0.1) {
        const delta = Math.atan2(lead.x - hi.x, lead.z - hi.z) - yaw;
        turn = clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -0.93, 0.93);
        grade = clamp(pitch(hi, lead) - root.rotation.x, -0.47, 0.47);
      }
    }
    step((forward ? progress : 2 - progress) * road.length, ferry.visible ? 0 : moving, t, wind, turn, grade);
    return moving > 0;
  }
  return {
    root,
    animate,
    advance(next) {
      if (!goal) progress = Math.max(0.024, next - 0.18);
      goal = next;
    },
  };
}
function trail(road, color) {
  const positions = [];
  const count = Math.ceil(road.length / 0.96);
  for (let i = 0; i < count; i++) {
    const a = road.sample(i / count),
      b = road.sample((i + 0.51) / count);
    const dx = (a.x - b.x) * 0.16,
      dz = (b.z - a.z) * 0.16;
    function vertex(p, side) {
      positions.push(p.x + dz * side, height(p.x, p.z) + 0.107, p.z + dx * side);
    }
    vertex(a, 1);
    vertex(a, -1);
    vertex(b, -1);
    vertex(a, 1);
    vertex(b, -1);
    vertex(b, 1);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  const line = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, side: T.DoubleSide }),
  );
  line.layers.set(1);
  line.renderOrder = 5;
  return line;
}

export function convoys(scene, overlay, material) {
  const carts = new Map();
  const actors = new Map(),
    columns = new Map();
  function clear(actor) {
    for (const obj of [actor.root, actor.line]) {
      if (!obj) continue;
      obj.removeFromParent();
      obj.traverse((m) => {
        m.geometry?.dispose();
        if (m.material && m.material !== material) m.material.dispose();
      });
    }
  }
  function sync(w, g, reset, grid) {
    const keep = new Set();
    columns.clear();
    carts.clear();
    if (reset) {
      actors.forEach(clear);
      actors.clear();
    }
    function get(id, create) {
      keep.add(id);
      if (!actors.has(id)) {
        const actor = create();
        scene.add(actor.root);
        if (actor.line) overlay.add(actor.line);
        actors.set(id, actor);
      }
      return actors.get(id);
    }
    for (const i of living(g)) {
      const r = army(g, i),
        guard = fort(g, i);
      if (!guard && !r.army) continue;
      for (const key of seats(g, i)) {
        const unit = key === r.capital ? r : { id: i, army: Math.min(3, r.army) };
        get('guard' + i + '-' + key + '-' + unit.army + '-' + guard, () => ({
          root: garrison(w.get(key), unit, guard, material),
        }));
      }
    }
    for (const m of g.politics.marches) {
      const id = 'troops' + m.from + '-' + m.origin + '-' + m.start + '-' + m.site + '-' + m.size;
      const party = get(id, () => {
        const road = itinerary(w, m.origin, m.site);
        return { ...convoy(road, material, m.from, m.size), army: true, line: trail(road, 0xff7353) };
      });
      party.advance(campaignProgress(g, m));
      columns.set(m.from, party.root.position);
    }
    for (const p of g.politics.pairs) {
      if (!p.route) continue;
      const pairKey = p.a + '-' + p.b;
      const caravan = get('cart' + pairKey + '@' + capital(g, p.a) + '@' + capital(g, p.b), () => {
        const road = itinerary(w, capital(g, p.a), capital(g, p.b));
        return { ...convoy(road, material, p.b, 0), line: trail(road, 0xffdb7a) };
      });
      carts.set(pairKey, caravan);
      caravan.line.visible = grid || !p.a;
    }
    for (const [id, actor] of actors)
      if (!keep.has(id)) {
        clear(actor);
        actors.delete(id);
      }
  }
  function locate(from, to, trade) {
    return trade ? carts.get(from + '-' + to)?.root.position : columns.get(from);
  }
  return {
    sync,
    columns,
    locate,
    visible(value) {
      for (const obj of actors.values()) obj.root.visible = value;
    },
    animate(t, dt, wind, controls) {
      let moving = false,
        shadows = false;
      for (const actor of actors.values()) {
        if (!actor.animate) continue;
        const walking = actor.animate(t, dt, wind);
        if (walking && actor.army) moving = true;
        const near =
          actor.root.visible &&
          controls.distance < 36 &&
          controls.look.distanceToSquared(actor.root.position) < 420;
        if (near !== actor.casts) {
          actor.root.traverse((m) => {
            if (m.isMesh) m.castShadow = near;
          });
          actor.casts = near;
          shadows = true;
        }
        if (near && walking) shadows = true;
      }
      return { moving, shadows };
    },
  };
}
