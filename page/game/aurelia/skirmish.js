import * as T from 'three';
import { bank, relief, smooth, clamp, mix, TAU, random } from './world.js';
import { Model, metal, timber } from './forms.js';
import { trooper, boot } from './convoys.js';
import { banner, parcel } from './architecture.js';
import { banners } from './realms.js';

// Stage a short reenactment at the recorded hex. The immutable result in
// the dispatch drives the scene. The playback never resolves a second battle.
function staging(c, parcels) {
  const occupied = parcels.has(c.key);
  let best,
    lowest = Infinity;
  // Prefer the front gate, but do not march through water or into a house.
  for (let k = 0; k < 12; k++) {
    const angle = (k * TAU) / 12,
      cos = Math.cos(angle),
      sin = Math.sin(angle);
    for (const offset of occupied || c.type.endsWith('Vein') || c.type === 'ruin' ? [4.24] : [0, 3.8]) {
      const x = c.x + offset * sin,
        z = c.z + offset * cos;
      const at = (u, v) => ({ x: x + u * cos + v * sin, z: z - u * sin + v * cos });
      const local = (px, pz) => ({ u: (px - x) * cos - (pz - z) * sin, v: (px - x) * sin + (pz - z) * cos });
      const y = relief(x, z);
      let penalty = (1 - cos) * 2 + Math.abs(sin) + (offset > 0 ? 1 : 0);
      for (const distance of [-3.6, -2, 0, 2, 3.6])
        for (const side of [-1, 0, 1]) {
          const p = at(distance, side);
          penalty += Math.abs(relief(p.x, p.z) - y) * 0.9 + Math.max(0, 1.3 - bank(p.x, p.z)) * 7;
        }
      for (const [key, plot] of parcels) {
        if (key === c.key) continue;
        const { u, v } = local(plot.group.position.x, plot.group.position.z);
        if (v >= -2 && v < 12 && Math.abs(u) < 5)
          penalty += Math.max(0, 10 - v) + Math.max(0, 4 - Math.abs(u)) * 4;
      }
      if (penalty < lowest) {
        lowest = penalty;
        best = { x, z, y, angle, at, local };
      }
    }
  }
  return best;
}
function fighter(material, dye, carrier) {
  const group = new T.Group(),
    m = new Model(),
    parts = [];
  trooper(m, dye, carrier, !carrier);
  group.add(m.mesh(material));
  let motion, sword;
  if (carrier) {
    const cloth = banner(dye);
    cloth.flag.position.set(0.265, 2.68, 0.185);
    cloth.flag.scale.setScalar(0.89);
    cloth.flag.rotation.y = Math.PI * 0.5;
    group.add(cloth.flag);
    motion = cloth.update;
  } else {
    const blade = new Model();
    blade.box(0, 0.022, 0, 0.065, 0.32, 0.07, timber(0x5a281a));
    blade.box(0, 0.177, 0, 0.292, 0.059, 0.1, metal(0xffc342));
    blade.box(0, 0.549, 0, 0.095, 0.72, 0.052, metal(0xd3e6ea));
    blade.cone(0, 0.975, 0, 0.068, 0.001, 0.157, metal(0xe9f6fb), 4);
    sword = blade.mesh(material);
    sword.position.set(0.275, 0.68, 0.21);
    group.add(sword);
  }
  for (const s of [-1, 1]) {
    const foot = new Model();
    boot(foot, s);
    const leg = foot.mesh(material);
    leg.position.y = 0.422;
    group.add(leg);
    parts.push(leg);
  }
  return {
    group,
    pose(t, wind, run, strike, phase) {
      const step = run * Math.cos(t * 13 + phase) * 0.55;
      parts[0].rotation.x = step;
      parts[1].rotation.x = -step;
      group.rotation.x = 0.079 * run + strike * 0.205;
      if (sword) {
        sword.rotation.x = 0.19 + 0.12 * Math.sin(t * 5 + phase) + 0.99 * strike;
        sword.rotation.z = 0.09 + 0.37 * strike;
      }
      motion?.(t, wind);
    },
  };
}
// Two temporary versions of the same landmark tell the story of this
// particular siege, even if the city has since changed hands again.
function takeover(root, material, cell, plot, event, hoist) {
  const landmark = { kind: 'hall', level: event.tier || 1 };
  const [before, after] = [event.b, event.a].map((id) => parcel(cell, landmark, material, id, event.founder));
  plot.group.visible = false;
  root.add(before.group, after.group);
  after.group.visible = false;
  let sounded = false;
  return {
    top: before.flagTop,
    animate(t, wind) {
      const handedOver = t >= 6.32;
      if (handedOver && !sounded) {
        hoist?.();
        sounded = true;
      }
      before.group.visible = !handedOver;
      after.group.visible = handedOver;
      const city = handedOver ? after : before;
      city.raiseFlag(handedOver ? smooth(6.32, 7.75, t) : 1 - smooth(5.57, 6.32, t));
      for (const update of city.animations) update(t, wind);
    },
    restore() {
      plot.group.visible = true;
    },
  };
}
export function skirmish(scene, material, cell, parcels, e, signal, hoist) {
  const stage = staging(cell, parcels);
  const root = new T.Group(),
    fighters = [];
  const ceremony =
    e.key === 'cityTaken' ? takeover(root, material, cell, parcels.get(cell.key), e, hoist) : null;
  const rng = random(cell.seed + e.turn);
  const attackWon = e.key !== 'repelled';
  const opposed = e.strength > 0;
  for (const side of [-1, 1]) {
    const attacking = side < 0;
    const id = attacking ? e.a : e.b,
      power = attacking ? e.attack : e.strength;
    if (!power) continue;
    // Each miniature represents part of a formation. Reserve a standard
    // for the defending nation and show the colors of its actual allies.
    const allies = attacking ? [] : e.allies;
    const line = [allies[0], allies[2], allies[1]];
    for (const [n, depth] of [-0.89, 0, 0.89, -0.43, 0.43].entries()) {
      if ((power < 4 && n === 4) || (power < 3 && n === 2) || (power < 2 && n === 0)) continue;
      const contingent = line[n] ?? id;
      const unit = fighter(material, banners[contingent].silk, n === 3);
      const front = n < 3,
        phase = rng() * 2.2;
      const winner = attacking === attackWon;
      unit.group.rotation.order = 'YXZ';
      root.add(unit.group);
      fighters.push((t, wind) => {
        const approach = smooth(0.31 + 0.05 * n, 2.04 + 0.033 * n, t);
        const finish = smooth(4.66 + 0.1 * n, 6.71 + 0.07 * n, t);
        const rush = smooth(0.28, 0.7, t) * (1 - smooth(1.79, 2.19, t));
        const run = rush * 0.93 + smooth(4.71, 5.28, t) * (1 - smooth(6.38, 6.99, t));
        const fight = opposed ? smooth(1.83, 2.12, t) * (1 - smooth(4.56, 4.95, t)) : 0;
        const strike =
          Math.pow(0.5 + 0.5 * Math.cos((t - 2.25) * 7.25 + phase * 0.41 + (side > 0 ? Math.PI : 0)), 2) *
          fight;
        const distance = mix(3.82, 0.78, approach) + (front ? 0 : 0.993) - strike * 0.221;
        const u = side * (distance + finish * (winner ? -1.3 : 4.72));
        const v = depth + 0.11 * Math.sin(phase + t * 4) * fight;
        const pos = stage.at(u, v);
        const h = relief(pos.x, pos.z);
        unit.group.position.set(
          pos.x,
          Math.max(h, 0.04) + run * 0.049 * Math.abs(Math.sin(t * 13 + phase)),
          pos.z,
        );
        unit.group.rotation.y =
          stage.angle - (side * Math.PI) / 2 + (winner ? 0 : smooth(4.78, 5.29, t) * Math.PI);
        unit.group.visible = winner || finish < 0.99;
        unit.pose(t, wind, run, strike, phase);
      });
    }
  }
  const shards = new Model();
  shards.box(0, 0, 0, 0.044, 0.116, 0.033, 0xffdd86);
  const sparks = new T.InstancedMesh(shards.geometry(), new T.MeshBasicMaterial({ color: 0xffdd79 }), 45);
  sparks.frustumCulled = false;
  root.add(sparks);
  const lanes = Math.min(e.attack, e.strength, 3);
  const flecks = Array.from({ length: 45 }, (_, i) => ({
    side: lanes < 2 ? 0 : (i % lanes) - 1,
    a: rng() * TAU,
    v: rng() * 2.8 + 0.4,
    y: rng() * 3 + 1.5,
    delay: rng() * 0.128,
  }));
  const f = new T.Object3D();
  const strikes = opposed ? [2.16, 2.62, 3.04, 3.48, 3.94, 4.37] : [];
  let clock = 0,
    last = -1;
  scene.add(root);
  return {
    get ceremony() {
      return ceremony && clock >= 4.02;
    },
    frame(width, height) {
      if (ceremony && clock >= 4.02) {
        const lift = smooth(4.02, 5.83, clock),
          retreat = smooth(7.48, 9.6, clock);
        const tower = ceremony.top;
        const goal = new T.Vector3(stage.x, stage.y + 0.86, stage.z);
        goal.lerp(new T.Vector3(tower.x + 0.88, tower.y - 1.92, tower.z), lift);
        goal.lerp(new T.Vector3(cell.x, cell.y + 5.48, cell.z), retreat);
        return {
          position: goal,
          yaw: stage.angle - 0.31 * lift + 0.48 * smooth(5.03, 9.65, clock),
          pitch: 0.475 - 0.31 * lift + 0.22 * retreat,
          distance:
            mix(clamp((15 * height) / width, 15.5, 33), clamp((10.2 * height) / width, 11, 20), lift) +
            retreat * 17,
        };
      }
      return {
        position: new T.Vector3(stage.x, stage.y + 0.86, stage.z),
        yaw: stage.angle,
        pitch: 0.475,
        distance: clamp((15 * height) / width, 15.5, 33),
      };
    },
    omit(x, z) {
      if (Math.abs(x - stage.x) > 18 || Math.abs(z - stage.z) > 18) return false;
      const { u, v } = stage.local(x, z);
      return Math.abs(u) < 6.05 && v > -2.45 && v < 15.6;
    },

    animate(dt, wind) {
      clock += dt;
      // March straight into an empty post instead of striking at empty air.
      const t = opposed || clock < 2.22 ? clock : clock + 2.42;
      fighters.forEach((move) => move(t, wind));
      ceremony?.animate(t, wind);
      const index = strikes.findLastIndex((at) => at <= t);
      if (index !== last) {
        last = index;
        signal(index);
      }
      const age = t - strikes[index];
      sparks.visible = index >= 0 && age < 0.52;
      if (sparks.visible) {
        flecks.forEach(({ side, a, v, y, delay }, i) => {
          const r = Math.max(0, age - delay),
            u = Math.cos(a) * v * r;
          const pos = stage.at(u, side * 0.885 + v * Math.sin(a) * r * 0.78);
          const lift = 0.916 + y * r - 5.3 * r * r;
          f.position.set(pos.x, relief(pos.x, pos.z) + lift, pos.z);
          f.scale.setScalar(age < delay ? 0 : 1 - smooth(0.137, 0.39, r));
          f.rotation.set(r * 10, a, r * 4 + a);
          f.updateMatrix();
          sparks.setMatrixAt(i, f.matrix);
        });
        sparks.instanceMatrix.needsUpdate = true;
      }
      return Math.min(1, t / (ceremony ? 9.6 : 7));
    },
    dispose() {
      ceremony?.restore();
      root.traverse((m) => {
        if (m.geometry) m.geometry.dispose();
        if (m.material && m.material !== material) m.material.dispose();
        if (m.isInstancedMesh) m.dispose();
      });
      root.removeFromParent();
    },
  };
}
