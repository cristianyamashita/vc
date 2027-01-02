import { skiClearing, onPiste } from './yuki.js';
import { trackOffset, inWorkshop } from './speedway.js';
import { airfields, clearForFlight } from './airfields.js';
import { prison } from './prison.js';
import { clubs } from './clubs.js';
import { stoneBy } from './yard-pools.js';
import { homeDrivesIn, onHomeDrive } from './home-parking.js';
import { onUsedDrive } from './car-lots.js';
import { onStation, onStationWay } from './fuel-stations.js';
import { onGarageDrive } from './building-parking.js';
import { exit, lamps as lakeLamps, mansions, trees as lakeTrees } from './lake.js';
import { accessRoads, gardens, lamps as shoreLamps, palms } from './seafront.js';
import { fireStation } from './shore.js';
import { districtAt, roadWidth } from './districts.js';
import { plazas, plazaLamps, plazaTrees } from './plazas.js';
import { areas, paved, trees as quarterTrees } from './bar-quarter.js';
import { inPark } from './skatepark.js';
// Shared by the renderer and the headless simulation. Coordinates in metres,
// independent of draw distance, quality and the order blocks are visited.
import {
  approach,
  bank,
  bankShop,
  bridgeEdge,
  inner,
  outer,
  regional,
  paths,
  point,
  drop,
  yards,
  novaParking,
  onLocalStreet,
  office,
  accesses,
  onAccess,
  mergeGap,
  buildings,
  height,
  hills,
  junctions,
  nearby,
  PI,
  random,
  snowCover,
  street,
} from './world.js';

export { approach };
function prop(kind, x, z, r, extra) {
  return {
    kind,
    x,
    z,
    y: height(x, z),
    r,
    id: kind + ':' + Math.round(x * 100) + ':' + Math.round(z * 100),
    ...extra,
  };
}
function trunk(x, z, k, flower = false, extra) {
  return prop('tree', x, z, 0.214 * k, { k, flower, ...extra });
}
function panel(kind, x, z, east, length) {
  return prop(kind, x, z, kind === 'timber' ? 0.09 : 0.055, {
    dx: east ? length / 2 : 0,
    dz: east ? 0 : length / 2,
  });
}
export function yard(x, z) {
  return [
    trunk(x - 5, z - 14.1, 0.88, (Math.abs(x) + Math.abs(z)) % 3 === 0),
    trunk(x + 7, z - 14, 1.1, (Math.abs(x) + Math.abs(z)) % 3 === 2),
    ...[-7, -5, -3, -1, 1, 3, 5, 7].map((i) => panel('timber', x + i, z - 18, true, 2)),
  ];
}

export const landmarks = [];
const rng = random(758);
for (let x = -550; x < 540; x += 14)
  for (const s of [-1, 1]) {
    if (Math.abs(x) < 86 || street(x) < 18 || (x > -188 && x < -80) || hills(x, 0)) continue;
    if (x % 28 === -18 || x % 28 === 10)
      landmarks.push(trunk(x, 13.16 * s, 1.1 + rng() * 0.38, false, { pit: true }));
    else landmarks.push(prop('avenue', x, 10.65 * s, 0.08));
  }
for (const x of [-165, -139, -113, -59, -21, 21, 59])
  for (const s of [-1, 1]) {
    const z = Math.abs(x) < 80 ? 11.81 : s > 0 ? 16.84 : 14.84;
    landmarks.push(prop('quay', x, s * z, 0.08));
  }
for (let i = 0; i < 1100; i++) {
  const x = -1750 - rng() * 2770,
    z = rng() * 7800 - 3900;
  if (Math.abs(z) > 34 && !nearby(x, z).length) {
    const size = 1 + rng() * 1.55;
    if (!clearForFlight(x, z) && Math.abs(trackOffset(x, z)) > 110 && !(x < -4000 && Math.abs(z) < 140))
      landmarks.push(trunk(x, z, size, false, { distant: true }));
  }
}
// Keep the mountain groves out of the river, roads and runway approaches.
const frost = random(5369);
for (let i = 0; i < 210; i++) {
  const cx = frost() * 9600 - 4800,
    cz = -3190 - frost() * 1670;
  for (let j = 0; j < 10; j++) {
    const x = cx + 140 * (frost() - frost()),
      z = cz + 140 * (frost() - frost());
    const size = 0.85 + frost() * 1.3;
    if (snowCover(x, z) < 0.5 || Math.abs(x) < 195 || nearby(x, z, 11).length || clearForFlight(x, z) || skiClearing(x, z))
      continue;
    // Leave a clear climb corridor beyond the graded ends of the mountain strips.
    if (airfields.some((f) => (x - f.end.x) * f.dx > 0 && Math.abs(z - f.z) < 50)) continue;
    landmarks.push(trunk(x, z, size, false, { distant: true }));
  }
}
// Fir fringes frame the runs, with open sightlines around the lifts.
for (let i = 0; i < 3800; i++) {
  const x = 1000 + frost() * 1200, z = -4920 + frost() * 1150;
  if (onPiste(x, z, 37) && !skiClearing(x, z) && !clearForFlight(x, z))
    landmarks.push(trunk(x, z, 0.8 + frost() * 0.85, false, { distant: true }));
}
for (let z = -390; z < 380; z += 14)
  if (street(z) > 17)
    for (const s of [-1, 1]) landmarks.push(trunk(s * (85 + rng() * 4), z, 0.92 + rng() * 0.45, z % 5 === 0));
for (const x of [-146, -110, -174, -90]) landmarks.push(trunk(x, -23, 1.1));
for (let x = -288; x < -218; x += 12) landmarks.push(trunk(x, -25, 1.3));
for (const { x, z, k, flower } of plazaTrees) landmarks.push(trunk(x, z, k, flower, { pit: true }));
for (const { x, z } of plazaLamps) landmarks.push(prop('parkLamp', x, z, 0.08, { lit: true }));
landmarks.push(trunk(-298, -25, 1.07, true), prop('parking', -177, 16.8, 0.065));
for (const side of [-1, 1]) {
  const { x, z, w, d } = novaParking.aisle;
  landmarks.push(prop('parking', x + side * (w / 2 - 5), z + side * (d / 2 + 1), 0.065, { yaw: (side * PI) / 2 }));
}
for (const [i, { x }] of novaParking.drives.entries()) {
  const z = novaParking.aisle.z - novaParking.aisle.d / 2;
  landmarks.push(trunk(x, z - 5, 0.95, i % 3 === 1));
  landmarks.push(prop('lamp', x, z - 0.8, 0.12, { east: true, ax: x, az: z, lx: x, lz: z + 0.73 }));
}
for (const { x, z, group } of junctions)
  for (const east of [true, false])
    for (const s of [-1, 1]) {
      landmarks.push(
        prop(
          'signal',
          x + s * (east ? 14.1 : roadWidth(false, x, z) + 0.63),
          z + s * (east ? -roadWidth(true, z, x) - 0.63 : 14.1),
          0.16,
          { east, s, group },
        ),
      );
    }
for (const s of [-1, 1]) {
  for (let z = -1500; z <= 1500; z += 200)
    for (let t = -80; t < 85; t += 10) {
      const Z = z + t;
      if (z === -100 && t > 45 && s < 0) continue;
      if (t % 20 === 0)
        landmarks.push(
          trunk(bank(Z, s) + s * (10 + rng() * 3), Z, 0.98 + rng() * 0.56, (t + 60) % 60 === 0, {
            park: true,
          }),
        );
      if (Math.abs(Z) > 190 && t % 20 !== 0) continue;
      landmarks.push(prop('bollard', bank(Z, s) + s, Z, 0.09));
      if (t % 30 === 0) landmarks.push(prop('parkLamp', bank(Z, s) + 6.4 * s, Z, 0.08));
    }
  for (let z = -1600; z <= 1600; z += 200) {
    for (let x = bridgeEdge(z, -1) + 2; x < bridgeEdge(z, 1); x += 4)
      landmarks.push(panel(z ? 'bridge' : 'riverfront', x, z + s * 12.4, true, 4));
  }
}

// The streets of the bars replace the trees of the lawn. Those at the river stay.
for (let i = landmarks.length - 1; i >= 0; i--) {
  const { kind, x, z } = landmarks[i];
  if (kind === 'tree' && ((z > 15 && paved(x, z, 0.6)) || inPark(x, z, 0.6))) landmarks.splice(i, 1);
}
landmarks.push(...quarterTrees.map(({ x, z, k, flower }) => trunk(x, z, k, flower, { pit: true })));

// Posts that only carry the names of the streets, see street-names.js. They
// stand where nothing else is near enough: three pairs of short streets that
// start face to face, and the two ends of the avenue at the regional circuit.
export const namePosts = [
  ...[[800, 664.5], [1000, 664.5], [1000, 1068.5]].map(([x, z]) => prop('corner', x + 8.64, z, 0.065, { east: false, yaw: 0 })),
  ...[-1, 1].map((s) => prop('corner', s * 3879.5, -s * 12.4, 0.08, { east: true, yaw: (-s * PI) / 2, circuit: true })),
];
landmarks.push(...namePosts);
// Along the beach: palms in the middle of the avenue and in the gardens of the
// resorts, and the lamps of the promenade. seafront-view.js draws them.
landmarks.push(
  ...palms.map(({ x, z }, i) => trunk(x, z, 0.98, false, { seafront: true, shore: true, palm: 0.82 + ((i * 37) % 10) / 40 })),
  ...gardens.map(({ x, z }, i) => trunk(x, z, 0.98, false, { seafront: true, garden: true, palm: 0.74 + ((i * 53) % 10) / 34 })),
  ...shoreLamps.map(({ x, z }) => prop('quay', x, z, 0.08, { seafront: true, shore: true })),
  // Around the lake, drawn by lake-view.js
  ...lakeTrees.map(({ x, z, k, flower }) => trunk(x, z, k, flower, { seafront: true, lake: true })),
  ...lakeLamps.map(({ x, z }) => prop('quay', x, z, 0.08, { seafront: true, lake: true })),
  ...mansions.flatMap((h) => h.palms.map(({ x, z }, i) => trunk(x, z, 0.98, false, { seafront: true, lake: true, palm: 0.72 + ((i * 41) % 10) / 32 }))),
);

const lots = [...plazas, ...buildings.map((b) => b.plot ?? b), ...yards.map((y) => ({ x: y.x, z: y.z, w: 48, d: 46 }))];
for (const b of buildings) if (b.pool) lots.push(b.pool);
for (const b of buildings) {
  if (b.style === 'house') {
    const { x, z } = b;
    lots.push({ x: x + 13, z: z + 7, w: 7.2, d: 25 }, { x: x + 4, z: z + 13.5, w: 2.4, d: 13 });
  } else if (b.manor) {
    // The way to the door, with its steps
    const from = b.plot.d / 2, to = Math.abs(b.walk.z - b.z) + b.walk.d / 2;
    lots.push({ ...b.walk, z: b.z + (b.facing * (from + to)) / 2, d: to - from });
  } else if (b.walk) lots.push(b.walk);
  else if (Math.abs(b.z) > 85 || Math.abs(b.x) >= 565) lots.push(approach(b));
}
function plant(list, i, j) {
  const near = lots.filter(
    (b) => Math.abs(b.x - i * 100 - 50) < b.w / 2 + 54 && Math.abs(b.z - j * 100 - 50) < b.d / 2 + 54,
  );
  const drives = homeDrivesIn(i, j);
  const r = random(Math.imul(i, 142339) ^ Math.imul(j, 94291) ^ 82355);
  const zone = districtAt(i * 100 + 50, j * 100 + 50)?.zone;
  const count = zone === 'villa' ? 35 : zone === 'compact' ? 8 : 16;
  for (let k = 0; k < count; k++) {
    const x = i * 100 + r() * 100,
      z = j * 100 + r() * 100;
    const overlaps = (b) => Math.abs(x - b.x) < b.w / 2 + 3.4 && Math.abs(z - b.z) < b.d / 2 + 3.4;
    if (
      Math.abs(x) < 105 ||
      onLocalStreet(x, z, 7) ||
      street(x) < 19 ||
      street(z) < 19 ||
      (Math.abs(z) < 70 && x > -550 && x < 540) ||
      near.some(overlaps) ||
      nearby(x, z).length
    )
      continue;
    // Keep the seeded planting sequence outside the new paving unchanged.
    const flower = r() < 0.13,
      scale = k % 3 === 1 ? 0 : 0.79 + r() * 0.61;
    if (novaParking.surfaces.some(overlaps) || overlaps(bankShop) || areas.some((b) => Math.abs(x - b.x) < b.w / 2 + 2.6 && Math.abs(z - b.z) < b.d / 2 + 2.6) || drives.some((b) => Math.abs(x - b.x) < b.w / 2 + 2.7 && Math.abs(z - b.z) < b.d / 2 + 2.7) || onGarageDrive(x, z, 2.7)) continue;
    if (scale && !stoneBy(x, z, 1.4)) list.push(trunk(x, z, scale, flower, { garden: true }));
    // Leaves spread up to 2.6 m around the middle of a bush.
    if (k % 3 !== 0 && !stoneBy(x, z, 2.6)) list.push({ kind: 'bush', x, z, flower });
  }
}

const cells = new Map();
export function blockProps(i, j) {
  const key = i * 1000 + j;
  if (cells.has(key)) return cells.get(key);
  const list = [];
  cells.set(key, list);
  plant(list, i, j);
  const x = Math.round((i + 0.5) / 2) * 200,
    z = Math.round((j + 0.5) / 2) * 200;
  const sx = i * 100 >= x ? 1 : -1,
    sz = j * 100 >= z ? 1 : -1;
  if (!x) {
    if (Math.abs(z) < 1600) list.push(prop('crossing', bank(z, sx) + sx * 1.63, z + sz * 11.17, 0.08));
    return list;
  }
  const r = random(1831 + i * 1027 + j * 5963);
  for (const east of [true, false]) {
    const dir = east ? sx : sz,
      side = east ? sz : sx;
    if ((east ? x : z) * dir === 1600) continue;
    const main = east && z === 0 && Math.abs(x + dir * 50) < 600;
    const width = roadWidth(east, east ? z : x, (east ? x : z) + dir * 50);
    const at = (u, v) => {
      if (v >= 7) v += width - 8;
      return east ? [x + dir * u, z + side * v] : [x + side * v, z + dir * u];
    };
    const approaching = east ? side === dir : side === -dir;
    const parkingSide = main && side > 0 && x === -200 && dir === 1;
    if (approaching) {
      list.push(
        prop('pedestrian', ...at(19.7, 8.58), 0.065, {
          main,
          east,
          yaw: east ? (dir * PI) / 2 : dir === 1 ? 0 : PI,
        }),
      );
      const [X] = at(19.7, 8.58);
      if (X < 176 || X > 462) list.push(prop('lid', ...at(32, 2.87), 0));
    }
    if (!parkingSide) for (const u of [21, 23, 25, 27]) list.push(panel('rail', ...at(u, 8.55), east, 2));
    for (const u of [19, 47, 77]) {
      const [X, Z] = at(u, 7.84);
      if ((X > 176 && X < 462) || (parkingSide && u === 19)) continue;
      list.push(prop('grating', X, Z, 0, { east, bay: main && side > 0 }));
    }
    const arterial = (east ? z : x) % 600 === 0;
    const slot = Math.abs(x / 200 + (3 * z) / 200 + dir + (east ? 0 : 2));
    if (!approaching && !parkingSide && (arterial || slot % 3 === 0)) {
      const [X, Z] = at(39, 8.92);
      if (
        Math.abs(X) > 90 &&
        !(east && z === 0 && ((X > 270 && X < 382) || accesses.some((a) => Math.abs(a.x - X) < 12)))
      )
        list.push(
          prop('limit', X, Z, 0.095, { yaw: east ? (-dir * PI) / 2 : dir > 0 ? PI : 0, slot, arterial }),
        );
    }
    if (main) continue;
    for (const u of [31, 71]) {
      const [X, Z] = at(u, 8.64);
      if (east && z === 0 && accesses.some((a) => Math.abs(X - a.x) < 9)) continue;
      const [ax, az] = at(u, 7.84),
        [lx, lz] = at(u, 7.11);
      list.push(prop('lamp', X, Z, 0.12, { east, ax, az, lx, lz }));
    }
    for (const u of [24, 51, 87]) {
      const [X, Z] = at(u, 11.2);
      if ((X > 175 && X < 465) || (!east && Math.abs(Z) < 25) || Math.abs(X) < 85) continue;
      list.push(trunk(X, Z, 0.79 + r() * 0.28, r() < 0.08, { pit: true }));
    }
  }
  // Reserve the full cut through the pavement for both branches.
  for (let k = list.length - 1; k >= 0; k--) {
    const { x, z } = list[k];
    if (
      inWorkshop({ x, z }) ||
      (Math.abs(x - fireStation.x) < 6.6 && z > fireStation.z && z < fireStation.z + 13) ||
      clearForFlight(x, z) ||
      onAccess(x, z, 9) ||
      onLocalStreet(x, z, 6) ||
      yards.some((y) => Math.abs(x - y.x) < 7 && z > y.streetZ && z < y.z + 22) ||
      onUsedDrive(x, z) ||
      onStationWay(x, z, 0.9) ||
      onHomeDrive(x, z, 0.5) ||
      onGarageDrive(x, z, 0.5) ||
      (x > 600 &&
        z > 600 &&
        buildings.some((b) => b.style === 'house' && Math.abs(x - b.x - 13) < 4 && z > b.z && z < b.z + 34))
    )
      list.splice(k, 1);
  }
  return list;
}

// Only poles on the current road can stop a car. The regional loop
// shares the ground, including at its connections to the city.
export const roadPosts = [];
export const destinations = [{ ...drop, z: -8 }, office].map((pt) =>
  prop('destination', pt.x, pt.z + Math.sign(pt.z) * 4, 0.11),
);
export const approaches = [];
for (const { x, z, east, name, ring, ramps } of accesses) {
  for (const side of [-1, 1])
    for (const advance of [true, false]) {
      const u = (advance ? 100 : -10) * side;
      const offset = roadWidth(east, east ? z : x, (east ? x : z) + u) + 1.17;
      const X = x + (east ? u : -side * offset),
        Z = z + (east ? side * offset : u);
      approaches.push(prop('direction', X, Z, 0.12, { ring, side, advance, east, name }));
    }
  for (const ramp of ramps) {
    const p = point(ramp, 30);
    const loop = ring === inner.id ? inner : outer;
    const tip = point(ramp, ramp.len);
    const join = nearby(tip.x, tip.z).find((h) => h.p === loop);
    const dir = Math.sign(Math.cos(tip.a - point(loop, join.s).a));
    const end = point(loop, join.s + dir * 20);
    if (dir < 0) end.a += PI;
    const yaw = PI / 2 - end.a;
    roadPosts.push(
      prop('exit', end.x + Math.sin(end.a) * 10.94, end.z - Math.cos(end.a) * 10.94, 0.14, {
        floor: ring,
        y: end.y,
        yaw,
        name,
        right: ramp.merge ? ramp.merge.dir < 0 : end.x * Math.sin(end.a) > 0,
      }),
    );
    for (const s of [-1, 1])
      roadPosts.push(
        prop('arch', p.x - s * Math.sin(p.a) * 6.53, p.z + s * Math.cos(p.a) * 6.53, 0.125, {
          floor: ramp.id,
          y: p.y,
          rigid: true,
        }),
      );
  }
}
// Before each split, place a sign facing the lane that can turn onto it.
for (const { radial, fork } of paths) {
  if (!fork) continue;
  const { ring, join, dir, side } = fork;
  const loop = paths.find((p) => p.id === ring);
  const q = point(loop, join + dir * 74);
  const a = q.a + (dir > 0 ? PI : 0);
  const lateral = loop.width / 2 - 0.06;
  roadPosts.push(
    prop('exit', q.x + Math.sin(a) * lateral, q.z - Math.cos(a) * lateral, 0.14, {
      floor: loop === regional ? 'G' : ring,
      ...(radial === exit.id ? { beach: 'lakeDrive', lake: true } : { radial }),
      y: q.y,
      yaw: PI / 2 - a,
      right: side === -dir,
      name: radial === exit.id ? 'lakeDrive' : loop === regional ? 'backToII' : 'regionalRoad',
    }),
  );
}
// Sign both approaches to each airfield, club and road to the beach, on the driver's right shoulder.
for (const field of [...airfields, ...clubs, ...accessRoads, prison]) {
  if (!field.station) continue;
  for (const dir of [-1, 1]) {
    const p = point(regional, field.station - dir * 78);
    const a = p.a + (dir < 0 ? PI : 0),
      offset = regional.width / 2 - 0.06;
    roadPosts.push(
      prop('exit', p.x - Math.sin(a) * offset, p.z + Math.cos(a) * offset, 0.14, {
        floor: 'G',
        y: p.y,
        yaw: -PI / 2 - a,
        right: field.exitSide * dir > 0,
        ...(field === prison ? { name: 'prison', radial: 'link' } : field.lanes ? { club: field.name } : field.lake ? { beach: 'lakeDrive', lake: true } : field.name === 'seafront' ? { beach: field.name } : { airfield: field.id }),
      }),
    );
  }
}
export const markings = [];
for (const path of paths.filter((p) => p.loop || p.radial)) {
  const rural = path === regional;
  const interval = rural ? 18 : 12;
  const count = Math.round(path.len / interval);
  for (let i = 0; i < count; i++) {
    const s = (i * path.len) / count;
    const p = point(path, s),
      ahead = point(path, s + 10),
      behind = point(path, s - 10);
    const turn = Math.sin(ahead.a - behind.a);
    const a = Math.atan2(ahead.z - behind.z, ahead.x - behind.x);
    const at = (d) => [p.x - Math.sin(a) * d, p.z + Math.cos(a) * d];
    const gap =
      mergeGap(path, p, 0, 20) ||
      (path.radial
        ? path.fork && (s < 152 || s > path.len - 112)
        : !rural &&
          ((Math.abs(p.z) > 228 && Math.abs(p.z) < 394 && Math.abs(p.x) > 540) ||
            (Math.abs(p.x) > 205 && Math.abs(p.x) < 332 && Math.abs(p.z) > 455)));
    for (const side of [-1, 1]) {
      const [x, z] = at(side * (rural ? 7.4 : path.radial ? 4.5 : 5.35));

      if (gap && path.radial) continue;
      markings.push({ x, z, a, s, p, path, rural });
      if (gap) continue;
      const [X, Z] = at(side * (path.width / 2 - 0.08));
      const y = p.y;
      const board = i % 2 === 0 && turn * side < -(rural ? 0.018 : 0.078);
      if (rural && i % 2) continue;
      roadPosts.push(
        prop('marker', X, Z, rural ? 0.09 : board ? 0.06 : 0, {
          a,
          y,
          turn,
          board,
          rural,
          floor: rural ? 'G' : path.id,
        }),
      );
    }
    if (!rural && !gap && !path.radial && i % 5 === 0) {
      const side = i % 2 ? 1 : -1;
      const [ax, az] = at(side * 9.93),
        [lx, lz] = at(side * 9.25);
      roadPosts.push(prop('highway', ...at(side * 11), 0.09, { a, y: p.y, ax, az, lx, lz, floor: path.id }));
    }
  }
}

// Nothing in front of the gas stations at the ring
for (let i = roadPosts.length - 1; i >= 0; i--) if (onStation(roadPosts[i].x, roadPosts[i].z, 0.6)) roadPosts.splice(i, 1);

// Static and streamed objects share the same broad phase. A vehicle's
// half diagonal plus the longest panel fits in a five metre margin.
const fixed = new Map();
for (const o of [
  ...roadPosts,
  ...approaches,
  ...destinations,
  ...landmarks,
  ...buildings.filter((b) => b.style === 'house').flatMap((b) => yard(b.x, b.z)),
]) {
  const key = Math.floor(o.x / 100) * 1000 + Math.floor(o.z / 100);
  if (!fixed.has(key)) fixed.set(key, []);
  fixed.get(key).push(o);
}
export function visitProps(x, z, visit) {
  for (let i = Math.floor((x - 5) / 100); i <= Math.floor((x + 5) / 100); i++)
    for (let j = Math.floor((z - 5) / 100); j <= Math.floor((z + 5) / 100); j++) {
      const check = (list) => {
        for (const o of list)
          if (o.r && Math.abs(o.x - x) < 5 && Math.abs(o.z - z) < 5 && visit(o)) return true;
        return false;
      };
      const permanent = fixed.get(i * 1000 + j);
      if (permanent && check(permanent)) return true;
      if (i >= -17 && i < 17 && j >= -17 && j < 17 && check(blockProps(i, j))) return true;
    }
  return false;
}
