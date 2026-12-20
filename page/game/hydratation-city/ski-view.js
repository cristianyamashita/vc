import * as T from 'three';
import { Batch, snowDeck } from './models.js';
import { groundOffset } from './ground.js';
import { height, dist } from './world.js';
import { summit, valley, snowGear, gates, lifts, cabinAt, hanger, runs, halfPiste, liftRide } from './yuki.js';

const steel = 0x283f54,
  red = 0xcf263d,
  white = 0xf4f8fc,
  amber = 0xffae32;
function gondola(scene) {
  const b = new Batch();
  b.box(0, -0.075, 0, 2.2, 0.15, 1.86, steel);
  b.box(0, 2.23, 0, 2.25, 0.2, 1.93, red);
  b.box(0, 2.36, 0, 2, 0.06, 1.72, white);
  b.cylinder(0, 2.78, 0, 0.075, 0.85, steel);
  b.box(0, hanger, 0, 0.66, 0.14, 0.18, steel);
  for (const s of [-1, 1]) {
    b.box(s * 1.04, 0.34, 0, 0.08, 0.68, 1.82, red);
    b.box(s * 1.04, 0.7, 0, 0.09, 0.08, 1.82, white);
    b.box(s * 1.04, 1.44, 0, 0.035, 1.4, 1.76, white, 0, 'tint');
    for (const k of [-1, 1]) {
      b.box(s * 1.03, 1.39, k * 0.88, 0.09, 1.55, 0.09, steel);
      b.box(k * 0.8, 0.35, s * 0.88, 0.5, 0.7, 0.07, red);
      b.box(k * 0.8, 1.44, s * 0.88, 0.5, 1.4, 0.035, white, 0, 'tint');
    }
    b.box(0, 0.8, s * 0.88, 2.08, 0.065, 0.075, steel);
  }
  return b.build(scene);
}

function terminal(scene, label, p, line, base) {
  const { rack } = p;
  const b = new Batch();
  // Cedar rental rack. The tips point up, bindings towards the skier.
  b.box(0, 0.13, 0, 3.6, 0.26, 0.8, steel);
  for (const x of [-1.7, 1.7]) b.box(x, 1, 0, 0.14, 2, 0.65, 0x955537);
  for (const y of [0.5, 1.22, 1.86]) b.box(0, y, -0.2, 3.6, 0.12, 0.16, 0xc28253);
  b.box(0, 2, 0, 3.7, 0.16, 0.9, white);
  const stand = b.build(scene, rack.x, rack.y, rack.z);
  for (const side of [-1, 1]) {
    const board = snowDeck(stand, side === 1);
    board.rotation.z = Math.PI / 2;
    board.rotation.y = Math.PI / 2;
    board.position.set(side * 0.86, 1.03, 0.12);
    const extra = board.clone();
    extra.position.x += side * 0.48;
    stand.add(extra);
  }
  const cap = new Batch();
  const h = p.y + hanger + 0.58;
  cap.box(0, 0, 0, 4.5, 0.65, 7.8, red);
  cap.box(0, 0.38, 0, 4.7, 0.14, 8, white);
  cap.box(0, -0.34, 0, 4.6, 0.1, 7.88, steel);
  for (const z of [-2, 2]) cap.box(0, -0.42, z, 3.4, 0.06, 0.22, 0xffedb2, 1);
  const canopy = cap.build(scene, p.x, h, p.z, -line.a);
  const name = (base ? '▲   YUKI   •   ' : 'YUKI   /   ') + summit + ' m';
  for (const k of [-1, 1]) {
    label(canopy, name, k * 2.26, 0, 0, 4, 0.63, '#ad1936', '#fff', (k * Math.PI) / 2);
    label(canopy, name, 0, 0, k * 3.91, 4, 0.63, '#ad1936', '#fff', k > 0 ? 0 : Math.PI);
  }
}

function flags(scene, label) {
  const b = new Batch();
  for (const [i, path] of runs.entries()) {
    const tint = i === 2 ? 0x225ccc : 0x008361;
    let next = 15;
    for (let j = 1; j < path.length; j++) {
      const a = path[j - 1],
        end = path[j],
        len = dist(a, end);
      const dx = (end.x - a.x) / len,
        dz = (end.z - a.z) / len;
      const angle = Math.atan2(dz, dx);
      for (; next <= len; next += 36) {
        const x = a.x + dx * next,
          z = a.z + dz * next;
        for (const s of [-1, 1]) {
          const X = x - s * dz * halfPiste,
            Z = z + s * dx * halfPiste;
          const y = height(X, Z);
          b.cylinder(X, y + 1.22, Z, 0.055, 2.55, steel);
          b.box(X, y + 1.85, Z, 0.075, 1.24, 0.67, tint, 0, '', null, 0, -angle);
          b.box(X, y + 2.28, Z, 0.08, 0.1, 0.69, white, 0, '', null, 0, -angle);
        }
        if (j === 1 && next === 15) {
          const gate = gates[i];
          const sign = i === 2 ? '03   ✈   YUKI' : '0' + (i + 1) + '    ▼    ' + valley + ' m';
          for (const post of gate.posts)
            b.cylinder(post.x, post.y + post.h / 2 - 0.2, post.z, 0.14, post.h + 0.4, steel);
          b.box(x, gate.y, z, 0.22, 1.6, 22.4, tint, 0, '', null, 0, -angle);
          label(
            scene,
            sign,
            x - 0.12 * dx,
            gate.y,
            z - 0.12 * dz,
            10,
            1.56,
            i === 2 ? '#225ccc' : '#008361',
            '#fff',
            -angle - Math.PI / 2,
          );
        }
      }
      next -= len;
    }
  }
  b.build(scene);
}

// Leave the last few metres of carved snow in world space, so the grooves
// trace the turn instead of rotating along with the skier.
function tracks(scene) {
  const marks = new T.InstancedMesh(
    new T.PlaneGeometry().rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x4d7696, transparent: true, opacity: 0.27, depthWrite: false }),
    128,
  );
  marks.frustumCulled = false;
  marks.count = 0;
  scene.add(marks);
  const segment = new T.Object3D();
  let last,
    index = 0;
  return (p, gear) => {
    marks.visible = snowGear(gear);
    if (!marks.visible || !last || last.gear !== gear || dist(last, p) > 4) {
      marks.count = index = 0;
      last = marks.visible ? { x: p.x, y: p.y, z: p.z, gear } : null;
      return;
    }
    const length = dist(p, last);
    if (length < 0.22) return;
    const a = Math.atan2(p.z - last.z, p.x - last.x);
    segment.rotation.set(0, -a, Math.atan2(p.y - last.y, length), 'YXZ');
    segment.scale.set(Math.hypot(length, p.y - last.y) + 0.015, 1, gear === 'skis' ? 0.075 : 0.245);
    for (const d of gear === 'skis' ? [-0.152, 0.152] : [0]) {
      const x = (p.x + last.x) / 2 - d * Math.sin(a);
      const z = (p.z + last.z) / 2 + d * Math.cos(a);
      segment.position.set(x, height(x, z) - groundOffset(x, z) + 0.015, z);
      segment.updateMatrix();
      marks.setMatrixAt(index, segment.matrix);
      marks.count = Math.max(marks.count, index + 1);
      index = (index + 1) % marks.instanceMatrix.count;
    }
    marks.instanceMatrix.needsUpdate = true;
    last = { x: p.x, y: p.y, z: p.z, gear };
  };
}

export function skiArea(scene, label) {
  const drawTracks = tracks(scene);
  flags(scene, label);
  const b = new Batch();
  const bays = lifts.map((line) => {
    for (const p of line.nodes) {
      const { x, y, z, h } = p.mast;
      b.cylinder(x, y + h / 2 - 0.3, z, 0.38, h + 0.6, steel, 0, 0.67);
      b.cylinder(x, y + 0.8, z, 0.45, 1.9, amber);
      b.cylinder(x, y + 1.37, z, 0.46, 0.17, steel);
      b.bar([x, y + h - 1.4, z], [p.x, y + h + 0.16, p.z], 0.095, steel);
      b.box((x + p.x) / 2, y + h + 0.19, (z + p.z) / 2, 0.52, 0.3, 4.3, steel, 0, '', null, 0, -line.a);
      for (const d of [-0.44, 0.44])
        b.ball(p.x + d * Math.cos(line.a), y + h + 0.06, p.z + d * Math.sin(line.a), 0.19, 0.19, 0.19, red);
      if (p.rack) terminal(scene, label, p, line, p === line.nodes[0]);
    }
    const cable = [];
    const count = 8 * (line.nodes.length - 1);
    for (let i = 0; i <= count; i++) {
      const p = cabinAt(line, (line.length * i) / count);
      cable.push([p.x, p.y + hanger, p.z]);
    }
    b.tube(cable, 0.06, steel);
    const car = gondola(scene);
    const p = line.nodes[0];
    car.position.set(p.x, p.y, p.z);
    car.rotation.y = -line.a;
    return car;
  });
  b.build(scene);
  const cars = new Map();
  return (w, player, q, motion) => {
    drawTracks(q, w.skating?.[player.lot]);
    for (const bay of bays) bay.visible = true;
    for (const car of cars.values()) car.visible = false;
    for (const p of Object.values(w.players)) {
      const ride = liftRide(w, p);
      if (!ride) continue;
      if (ride.s < 12) bays[ride.index].visible = false;
      if (!cars.has(p.lot)) cars.set(p.lot, gondola(scene));
      const cab = cars.get(p.lot);
      cab.visible = true;
      const item = p === player ? q : (motion?.pose(p) ?? p);
      cab.position.set(item.x, item.y, item.z);
      cab.rotation.y = -item.a;
    }
  };
}
