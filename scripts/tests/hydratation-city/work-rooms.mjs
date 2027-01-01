// Floors of every office building, of the hospital, the police station, the airport
// counters and the garages: as wide as the building, and one can walk to everything.
import assert from 'node:assert/strict';
import { isMainThread, Worker, workerData, parentPort } from 'node:worker_threads';
const game = '../../../page/game/hydratation-city/';
await import(game + 'towers.js');
const { addresses, agency, blocked, floorY, local, visit, visitPose, workKind } = await import(game + 'addresses.js');
const { placeNear, seatsIn } = await import(game + 'places.js');

const body = 0.34, step = 0.12, parts = 6;
function check(a, level) {
  const id = `I:${a.id}:${level}`, room = visit(id), { width: W, depth: D } = room;
  assert.equal(room.work, a.type, id);
  assert(W <= a.width + 0.01 && W >= a.width * 0.7 && Math.abs(D - a.depth) < 0.01, id + ' size');
  for (const o of room.windows) assert((o.side === 'front' || o.side === 'back' ? Math.abs(o.at) + o.w / 2 < W / 2 + 0.01 : o.at - o.w / 2 > -D - 0.01 && o.at + o.w / 2 < 0.01), id + ' window');
  for (const side of a.levels > 1 ? ['front', 'back', 'left', 'right'] : ['front']) assert(room.windows.some((o) => o.side === side), `${id}: no window ${side}`);
  const nx = Math.ceil(W / step), nz = Math.ceil(D / step), y = floorY(level), open = { [id]: room.doors.map((_, i) => i) };
  // Everything that is solid, painted onto the floor: blocked() once per cell takes too long here.
  const wall = new Uint8Array(nx * nz);
  for (const o of room.items) if (!o.air) {
    const i0 = Math.max(0, Math.ceil((o.x - o.w / 2 - body + W / 2) / step - 0.5)), i1 = Math.min(nx - 1, Math.floor((o.x + o.w / 2 + body + W / 2) / step - 0.5));
    const j0 = Math.max(0, Math.ceil((-o.z - o.d / 2 - body) / step - 0.5)), j1 = Math.min(nz - 1, Math.floor((-o.z + o.d / 2 + body) / step - 0.5));
    for (let j = j0; j <= j1; j++) wall.fill(1, j * nx + i0, j * nx + i1 + 1);
  }
  const from = visitPose(a, level), start = local(a, from.x, from.z), been = new Uint8Array(nx * nz);
  assert(!blocked(room, from.x, from.z, body, false, y, open), id + ' arrival');
  const first = Math.floor((start.x + W / 2) / step) + Math.floor(-start.z / step) * nx, queue = [first], edge = Math.ceil(body / step);
  been[first] = 1;
  while (queue.length) {
    const n = queue.pop(), i = n % nx, j = (n - i) / nx;
    for (const [u, v] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
      if (u < edge || v < edge || u >= nx - edge || v >= nz - edge || been[u + v * nx] || wall[u + v * nx]) continue;
      been[u + v * nx] = 1;
      queue.push(u + v * nx);
    }
  }
  const reached = (x, z) => {
    const i = Math.floor((x + W / 2) / step), j = Math.floor(-z / step);
    for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) if (i + u >= 0 && i + u < nx && been[i + u + (j + v) * nx]) return true;
    return false;
  };
  for (const o of room.doors) for (const s of [-1, 1]) assert(reached(o.x + s * o.swing[0] * 0.75, o.z + s * o.swing[1] * 0.75), `${id} door at ${o.x}, ${o.z}`);
  if (room.lift) assert(reached(room.lift.x, room.lift.z + 0.8), id + ' elevator');
  for (const q of seatsIn(room)) {
    let ok = false;
    for (let r = 0.4; r < 1.55 * (q.far ?? 1) && !ok; r += 0.15) for (let i = 0; i < 24 && !ok; i++) {
      const t = (i * Math.PI) / 12, x = q.x + r * Math.cos(t), z = q.z + r * Math.sin(t), p = local(a, x, z);
      if (!reached(p.x, p.z) || blocked(room, x, z, body, false, q.y, open)) continue;
      const near = placeNear({ x, z, y: q.y, floor: id, a: t + Math.PI }, 1.55, () => false);
      ok = !!near && Math.hypot(near.x - q.x, near.z - q.z) < 0.01;
    }
    assert(ok, `${id} seat ${q.kind} at ${JSON.stringify(local(a, q.x, q.z))}, ${nearest(room, local(a, q.x, q.z))}`);
  }
  const has = (name) => room.items.some((o) => o.kind === name);
  if (a.levels > 1) for (const name of ['stall', 'vanity']) assert(has(name), `${id}: no ${name}`);
  if (!level && a.levels > 1) assert(has('frontdesk'), id + ' front desk');
  if (a === agency && !level) assert(has('vault'), id + ' vault');
  return room.items.length;
}
const nearest = (room, p) => room.items.filter((o) => !o.air).sort((m, n) => Math.hypot(m.x - p.x, m.z - p.z) - Math.hypot(n.x - p.x, n.z - p.z)).slice(0, 2).map((o) => `${o.kind} ${o.w.toFixed(1)}x${o.d.toFixed(1)}`).join(', ');
const list = addresses.flatMap((a) => Array.from({ length: a.levels }, (_, level) => [a, level])).filter(([a, level]) => workKind(a, level));
if (isMainThread) {
  const plan = (id) => JSON.stringify(visit(id).items), block = addresses.find((a) => workKind(a, 3) === 'office' && a.levels > 8);
  assert.notEqual(plan(`I:${block.id}:3`), plan(`I:${block.id}:4`));
  await Promise.all(Array.from({ length: parts }, (_, part) => new Promise((done, fail) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: part });
    worker.on('message', done);
    worker.on('error', fail);
  }))).then((lists) => assert.deepEqual(lists.flat(), []));
  console.log('PASS', list.length, 'floors where people work');
} else {
  const wrong = [];
  for (const [i, [a, level]] of list.entries()) if (i % parts === workerData) try { check(a, level); } catch (e) { wrong.push(e.message); }
  parentPort.postMessage(wrong);
}
