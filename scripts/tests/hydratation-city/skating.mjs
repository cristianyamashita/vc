import assert from 'node:assert/strict';
import {
  action,
  command,
  join,
  leave,
  move,
  pose,
  restoreCrowd,
  step,
  world,
} from '../../../page/game/hydratation-city/core.js';
import { clearStep, walkers } from '../../../page/game/hydratation-city/contacts.js';
import { districtAt } from '../../../page/game/hydratation-city/districts.js';
import { dist, home } from '../../../page/game/hydratation-city/world.js';
import { equipment, hasBoard, homeBoard } from '../../../page/game/hydratation-city/skating.js';

const initial = world();
const districts = (list) => new Set(list.map(({ x, z }) => districtAt(x, z).id)).size;
assert.equal(districts(initial.boards), 9);
assert.equal(districts(initial.people.filter((n) => n.board)), 9);
for (const b of initial.boards) assert(clearStep(initial, pose(b.x, b.z), b.x, b.z, walkers(initial)));

function scene() {
  const w = structuredClone(initial);
  const p = join(w, 'local', 'Sol');
  return { w, p };
}

for (const [gear, top] of [
  ['roller', 9],
  ['skate', 12],
]) {
  for (const run of [false, true]) {
    const { w, p } = scene();
    p.owned.push('skate');
    command(w, p, gear);
    const start = pose(635, 787);
    const ride = () => {
      Object.assign(p, start);
      for (let i = 0; i < 100; i++) move(w, p, { go: 1, run });
      return dist(p, start);
    };
    const normal = ride();
    const expected = top * (run ? 1 : 0.78);
    assert(Math.abs(p.v - expected) < 1e-6);
    assert.equal(command(w, p, 'fast'), 'skateSpeed');
    assert(Math.abs(ride() - 2 * normal) < 1e-6);
    assert(Math.abs(p.v - 2 * expected) < 1e-6);
    assert.equal(equipment(w, p), gear);
    assert.equal(command(w, p, 'slow'), 'skateSpeed');
    assert(Math.abs(ride() - normal) < 1e-6);
    command(w, p, 'fast');
    command(w, p, gear);
    assert(!equipment(w, p) && !p.skateFast);
  }
}

{
  // A fast board travels 80 cm per tick. It cannot skip a closed door.
  const { w, p } = scene();
  const h = home(p.lot);
  p.owned.push('skate');
  command(w, p, 'skate');
  command(w, p, 'fast');
  Object.assign(p, pose(h.x + 4, h.z + 7.35, -Math.PI / 2), { v: 24 });
  move(w, p, { go: 1, run: true });
  assert.equal(p.floor, 'G');
  assert.equal(p.v, 0);
}

{
  const { w, p } = scene();
  delete w.skating;
  delete w.skatePark;
  delete w.boards;
  w.people = w.people.filter((n) => n.route !== 'skater');
  p.cash = 725;
  restoreCrowd(w);
  restoreCrowd(w);
  assert.equal(p.cash, 725);
  assert.deepEqual(w.boards, initial.boards);
  assert.equal(w.people.length, initial.people.length);
  assert.equal(command(w, p, 'skate'), 'findBoard');
  assert(!equipment(w, p));
  assert.equal(command(w, p, 'takeBoard'), 'busy');
  assert.equal(command(w, p, 'stealBoard'), 'busy');
  assert.equal(command(w, p, 'roller'), 'ok');
  const run = (n, input) => {
    for (let i = 0; i < n; i++) move(w, p, input);
  };
  run(70, { go: 1, run: true });
  assert.equal(Math.round(p.v), 9);
  run(5, {});
  assert(p.v > 7 && p.v < 9);
  run(8, { side: 1 });
  assert(p.a > 0 && p.lean > 0);
  run(32, { brake: 1 });
  assert.equal(p.v, 0);
  command(w, p, 'roller');
  assert(!equipment(w, p));
  // Only the lot owner on the ground floor can take this board.
  const other = join(w, 'visitor', 'Jin');
  const spot = homeBoard(p);
  Object.assign(other, spot, { x: spot.x + 1 });
  assert(!action(w, other));
  Object.assign(p, spot, { floor: 'H1' });
  assert.notEqual(action(w, p), 'takeBoard');
  p.floor = 'H0';
  assert.equal(action(w, p), 'takeBoard');
  assert.equal(command(w, p, 'use'), 'boardPacked');
  assert.equal(command(w, p, 'skate'), 'outsideOnly');
  assert(hasBoard(p) && p.homeBoardTaken);
  assert(!equipment(w, p));
  command(w, p, 'reset');
  assert.equal(command(w, p, 'skate'), 'ok');
  run(100, { go: 1, run: 1 });
  assert.equal(Math.round(p.v), 12);
  assert.equal(command(w, p, 'drone'), 'ok');
  assert(!equipment(w, p) && hasBoard(p));
  command(w, p, 'recall');
  command(w, p, 'skate');
  const car = w.cars.find((c) => c.id === 'nova-compact');
  Object.assign(p, pose(car.x, car.z - 2));
  command(w, p, 'ride');
  assert.equal(car.passenger, p.id);
  assert(!equipment(w, p) && hasBoard(p));
  command(w, p, 'exit');
  assert.equal(command(w, p, 'dropBoard'), 'ok');
  Object.assign(p, spot);
  assert.notEqual(action(w, p), 'takeBoard');
  const h = home(0);
  Object.assign(p, pose(h.x + 4, h.z + 10, -Math.PI / 2));
  command(w, p, 'roller');
  run(60, { go: 1 });
  assert(p.z > h.z + 7 && p.v < 0.01, 'closed door');
  assert.equal(command(w, p, 'use'), 'ok');
  run(20, { go: 1 });
  assert.equal(p.floor, 'H0');
  assert(!equipment(w, p), 'stowed indoors');
}

{
  const { w, p } = scene();
  const b = w.boards[0];
  const second = join(w, 'two', 'Kai');
  Object.assign(p, pose(b.x - 1, b.z));
  Object.assign(second, pose(b.x + 1, b.z));
  assert.equal(command(w, p, 'use'), 'ok');
  assert.equal(equipment(w, p), 'skate');
  assert(hasBoard(p) && !p.boardChase && !p.pursuit);
  assert.equal(command(w, second, 'takeBoard'), 'busy');
  restoreCrowd(w);
  assert(!w.boards.includes(b));
  assert.equal(w.boards.length, initial.boards.length - 1);
  command(w, p, 'roller');
  assert(hasBoard(p) && equipment(w, p) === 'roller');
  command(w, p, 'dropBoard');
  assert.equal(command(w, second, 'takeBoard'), 'busy', 'too far from dropped board');
  Object.assign(second, pose(p.x + 1, p.z));
  assert.equal(command(w, second, 'takeBoard'), 'ok');
  assert(hasBoard(second) && !hasBoard(p));
  assert.equal(equipment(w, second), 'skate');
}

function theft() {
  const { w, p } = scene();
  const npc = w.people.find((n) => n.id === 209);
  Object.assign(p, pose(npc.x - 1, npc.z));
  assert.equal(action(w, p), 'stealBoard');
  assert.equal(command(w, p, 'use'), 'ok');
  assert(!npc.board && p.boardChase && !p.pursuit && !hasBoard(p));
  assert.equal(equipment(w, p), 'skate');
  return { w, p, npc };
}
{
  const { w, p, npc } = theft();
  for (const key of ['roller', 'skate', 'stealBoard', 'ride', 'enter', 'drone', 'takeBoard', 'dropBoard'])
    assert.equal(command(w, p, key), 'finishEscape');
  for (let i = 0; i < 75; i++) step(w);
  assert(npc.board && !p.boardChase && !hasBoard(p) && !equipment(w, p));
  assert.equal(p.boardResult.key, 'boardLost');
}
for (const outcome of ['reset', 'leave', 'returnBoard', 'fall']) {
  const { w, p, npc } = theft();
  if (outcome === 'leave') leave(w, p);
  else if (outcome === 'fall') {
    p.fall = { tick: w.tick, a: p.a };
    step(w);
  } else command(w, p, outcome);
  assert(npc.board && !p.boardChase && !hasBoard(p) && !equipment(w, p), outcome);
}
{
  let { w, p, npc } = theft();
  const input = { local: { go: 1 } };
  for (let i = 0; i < 140; i++) step(w, input);
  assert(npc.x > 715 && p.x > 735 && p.boardChase && !hasBoard(p));
  w = JSON.parse(JSON.stringify(w));
  restoreCrowd(w);
  restoreCrowd(w);
  p = join(w, 'local', 'Sol');
  const origin = p.boardChase;
  assert(origin && !hasBoard(p));
  let before = 0;
  for (let i = 0; i < 300 && p.boardChase; i++) {
    before = dist(p, origin);
    assert(before < 100 && !hasBoard(p));
    step(w, input);
  }
  assert(before > 99 && dist(p, origin) >= 100 && hasBoard(p));
  assert.equal(equipment(w, p), 'skate');
  assert.equal(p.boardResult.key, 'boardWon');
  assert.equal(w.people.find((n) => n.id === npc.id).board, false);
  assert(!p.boardChase && !p.pursuit);
  leave(w, p);
  const rejoined = join(w, p.id, p.name);
  assert(hasBoard(rejoined) && !equipment(w, rejoined));
  assert.equal(command(w, rejoined, 'skate'), 'ok');
}
console.log(
  'PASS skating, all districts, legacy saves, pickups, stowing, home ownership, pursuit, failure and 100 m escape',
);
