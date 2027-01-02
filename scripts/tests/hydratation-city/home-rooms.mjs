// Every floor of every residential building: what a home needs is there, and one can walk
// to all of it.
import assert from 'node:assert/strict';
import { isMainThread, Worker, workerData, parentPort } from 'node:worker_threads';
const game = '../../../page/game/hydratation-city/';
await import(game + 'towers.js');
const { addresses, blocked, floorY, homeKind, local, visit, visitPose } = await import(game + 'addresses.js');
const { placeNear, seatsIn } = await import(game + 'places.js');
const { unitAt } = await import(game + 'home-rooms.js');

const body = 0.34, step = 0.11, parts = 6;
function check(a, level) {
  const id = `I:${a.id}:${level}`, kind = homeKind(a, level), room = visit(id), { width: W, depth: D } = room;
  assert.equal(room.home, kind, id);
  const nx = Math.ceil(W / step), nz = Math.ceil(D / step), y = floorY(level), open = { [id]: room.doors.map((_, i) => i) };
  const at = (x, z) => ({ x: a.cx + a.nz * x + a.nx * z, z: a.cz - a.nx * x + a.nz * z });
  const free = (i, j) => { const p = at(-W / 2 + (i + 0.5) * step, -(j + 0.5) * step); return !blocked(room, p.x, p.z, body, false, y, open); };
  const from = visitPose(a, level), start = local(a, from.x, from.z), been = new Uint8Array(nx * nz);
  const queue = [[Math.floor((start.x + W / 2) / step), Math.floor(-start.z / step)]];
  assert(free(...queue[0]), id + ' arrival');
  been[queue[0][0] + queue[0][1] * nx] = 1;
  while (queue.length) {
    const [i, j] = queue.pop();
    for (const [u, v] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
      if (u < 0 || v < 0 || u >= nx || v >= nz || been[u + v * nx] || !free(u, v)) continue;
      been[u + v * nx] = 1;
      queue.push([u, v]);
    }
  }
  const reached = (x, z) => {
    const i = Math.floor((x + W / 2) / step), j = Math.floor(-z / step);
    for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) if (i + u >= 0 && i + u < nx && been[i + u + (j + v) * nx]) return true;
    return false;
  };
  for (const o of room.doors) for (const s of [-1, 1]) assert(reached(o.x + s * o.swing[0] * 0.75, o.z + s * o.swing[1] * 0.75), `${id} door at ${o.x}, ${o.z}`);
  for (const q of seatsIn(room)) {
    let ok = false;
    for (let r = 0.4; r < 1.55 * (q.far ?? 1) && !ok; r += 0.15) for (let i = 0; i < 24 && !ok; i++) {
      const t = (i * Math.PI) / 12, x = q.x + r * Math.cos(t), z = q.z + r * Math.sin(t), p = local(a, x, z);
      if (!reached(p.x, p.z) || blocked(room, x, z, body, false, q.y, open)) continue;
      const near = placeNear({ x, z, y: q.y, floor: id, a: t + Math.PI }, 1.55, (o) => !!q.bath && (o.x !== q.x || o.z !== q.z)); // in the water the far places fill up last
      ok = !!near && Math.hypot(near.x - q.x, near.z - q.z) < 0.01;
    }
    assert(ok, `${id} seat at ${JSON.stringify(local(a, q.x, q.z))}`);
  }
  const has = (unit, name) => room.items.some((o) => o.kind === name && (unit === undefined || o.unit === unit));
  for (const u of kind === 'town' || kind === 'lobby' ? [] : room.units) for (const name of ['kingbed', 'sofa3', 'counter', 'fridge', 'toilet', 'vanity']) assert(has(u.index, name), `${id} ${u.number ?? ''}: no ${name}`);
  if (kind === 'town' && level < 2) for (const name of level ? ['kingbed', 'toilet'] : ['sofa3', 'counter', 'fridge', 'toilet']) assert(has(undefined, name), `${id}: no ${name}`);
  if (kind === 'flats') assert.equal(room.units.filter((u) => u.own).length, 1, id);
  for (const u of room.units) if (u.door) assert.equal(unitAt(room.units, u.door.x, u.door.z + 0.3 * Math.sign((u.z0 + u.z1) / 2 - u.door.z)), u);
  // In the home one can buy there is a wall for the furniture of the shop.
  if (kind !== 'tower' && kind !== 'lobby' && !(kind === 'town' && level)) assert(room.items.some((o) => o.kind === 'hanging' && !o.other), id + ' wall unit');
}
const list = addresses.flatMap((a) => Array.from({ length: a.levels }, (_, level) => [a, level])).filter(([a, level]) => homeKind(a, level));
if (isMainThread) {
  // A plan depends on the address only, and the same kind of floor is not the same everywhere.
  const plan = (id) => JSON.stringify(visit(id).items);
  const towerBlock = addresses.find((a) => homeKind(a, 2) === 'tower' && a.levels > 4);
  assert.notEqual(plan(`I:${towerBlock.id}:1`), plan(`I:${towerBlock.id}:2`));
  await Promise.all(Array.from({ length: parts }, (_, part) => new Promise((done, fail) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: part });
    worker.on('message', done);
    worker.on('error', fail);
  })));
  console.log('PASS', list.length, 'floors of homes');
} else {
  for (const [i, [a, level]] of list.entries()) if (i % parts === workerData) check(a, level);
  parentPort.postMessage('done');
}
