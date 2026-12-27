// The pools behind the villas: the deck carries whoever walks on it and the sun
// loungers, the water lets people in and out, and wheels stay outside.
import assert from 'node:assert/strict';

const root = '../../../page/game/hydratation-city/';
const { join, restoreCrowd, step, vehicle, world } = await import(root + 'core.js');
const { buildings, depthOf, height, shotBlocked, solid, terrain, waterOver } = await import(root + 'world.js');
const { hop, poolBy, poolOver, yardHeight, yardPools } = await import(root + 'yard-pools.js');
const { blockProps } = await import(root + 'roadside.js');
const { placeNear } = await import(root + 'places.js');
const { PI, abs, floor, max } = Math;

const scene = () => {
  const w = world(), p = join(w, 'p0', 'A');
  Object.assign(w, { cars: [], people: [] });
  return { w, p, run: (seconds, input = {}) => { for (let i = 0; i < seconds * 30; i++) step(w, { p0: input }, 1 / 30); } };
};
const stand = (p, x, z, a) => Object.assign(p, { x, z, y: height(x, z), a, floor: 'G', v: 0 });
const inside = (o, q, r = 0) => abs(o.x - q.x) + o.w / 2 <= q.w / 2 - r && abs(o.z - q.z) + o.d / 2 <= q.d / 2 - r;

// ------------------------------------------------------------------ The deck
assert.equal(yardPools.length, buildings.filter((b) => b.pool).length);
assert(yardPools.length > 60 && yardPools.filter((q) => q.steps.length).length > 15);
for (const q of yardPools) {
  // The loungers rest on the stone, with room to walk between them and the water.
  for (const o of q.loungers) {
    assert(inside(o, q.deck, 0.5), 'a lounger beyond the edge');
    for (const [i, k] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) assert.equal(height(o.x + (i * o.w) / 2, o.z + (k * o.d) / 2), q.top);
    assert(abs(o.x - q.x) - o.w / 2 - q.water.w / 2 > 1, 'no way past it');
  }
  // The land never comes through the stone or the water, and nothing floats.
  for (let i = 0; i <= 20; i++) for (let j = 0; j <= 10; j++) {
    const y = terrain(q.x + (i / 20 - 0.5) * q.deck.w, q.z + (j / 10 - 0.5) * q.deck.d);
    assert(y < q.level - 0.02 && y > q.bottom + 0.2, `${q.x.toFixed()},${q.z.toFixed()}: ${y - q.level}`);
  }
  assert.equal(waterOver(q.x, q.z), q.level);
  assert(q.level < q.top && q.top - q.floor < 1.4);
  // Each step in reach of the next one, from the lawn up to the stone
  for (const [i, o] of q.steps.entries()) {
    const above = i && q.steps[i - 1].x === o.x ? q.steps[i - 1].top : q.top, last = q.steps[i + 1]?.x !== o.x;
    assert(above - o.top < 0.2 && above > o.top);
    if (last) assert(o.top - height(o.x, o.z + q.facing * (o.d / 2 + 0.3)) < 0.32, 'the lowest step');
  }
  // No tree or bush on it
  for (let i = floor(q.x / 100) - 1; i <= floor(q.x / 100) + 1; i++) for (let j = floor(q.z / 100) - 1; j <= floor(q.z / 100) + 1; j++)
    for (const o of blockProps(i, j)) if (o.kind === 'tree' || o.kind === 'bush') assert(!poolBy(o.x, o.z, 0.6), `${o.kind} at ${o.x},${o.z}`);
}
assert.equal(yardHeight(0, 0), undefined);
assert.equal(poolOver(-128, -26), undefined);
console.log(`PASS ${yardPools.length} pools with their loungers on the stone`);

// ------------------------------------------------------------- On foot, by all
let jumped = 0, climbed = 0, tall = 0;
for (const q of yardPools) {
  const { w, p, run } = scene();
  // The stone goes on up to the veranda of the house, all at one level.
  for (let v = 0; v < 6; v += 0.2) assert.equal(height(q.x + 1, q.z + q.facing * (4 + v)), q.top);
  // From the lawn. A high edge is for a jump or for the steps.
  stand(p, q.x + 1, q.z - q.facing * 6.4, (q.facing * PI) / 2);
  if (q.top - p.y > 1.65) {
    assert(q.steps.length > 12, 'neither a jump nor steps');
    tall++;
    continue;
  }
  const high = q.top - p.y > hop - 0.03;
  let deck = 0, deepest = 0;
  for (let i = 0; i < 75 && !(depthOf(p) > 1.1); i++) {
    const { y } = p;
    run(1 / 30, { go: 1, jump: high && i > 8 ? 1 : 0 });
    if (p.y === q.top) deck++;
    // On the stone and never inside it
    if (!poolOver(p.x, p.z) && abs(p.z - q.z) < 4.6) assert(p.y >= q.top - 0.01, `feet ${(q.top - p.y).toFixed(2)} in the stone`);
    assert(p.y - y < 0.36, `a sudden lift of ${(p.y - y).toFixed(2)}`);
  }
  high ? jumped++ : climbed++;
  // A jump may well end in the water.
  assert(high || deck > 5, `on the deck at ${q.x.toFixed()},${q.z.toFixed()}: ${(q.top - p.y).toFixed(2)}`);
  run(0.5);
  deepest = depthOf(p);
  assert(deepest > 1.1 && deepest < 1.3 && p.y === q.floor && !p.damage, `up to the chest: ${deepest}`);
  // Across and out over the edge without a jump, then along the stone
  for (let i = 0; i < 420 && poolOver(p.x, p.z); i++) run(1 / 30, { go: 1 });
  run(0.3, { go: 1 });
  assert(p.y === q.top && depthOf(p) === 0, 'out of the water');
  run(1, { go: 1 });
  assert(!poolOver(p.x, p.z) && p.y === q.top && !p.damage && !w.jumps[p.lot], 'on the way to the veranda');
}
assert(jumped > 15 && climbed > 30 && tall < 8, `${jumped}, ${climbed}, ${tall}`);
console.log(`PASS into ${yardPools.length} pools and out of them, ${jumped} of them with a jump from the lawn`);

// Up the steps without a jump
for (const q of yardPools) for (const side of [-1, 1]) {
  const steps = q.steps.filter((o) => (o.x > q.x ? 1 : -1) === side);
  if (!steps.length) continue;
  const { p, run } = scene(), last = steps.at(-1);
  stand(p, last.x, last.z + q.facing * 1.2, (-q.facing * PI) / 2);
  for (let i = 0; i < 200 && (p.z - steps[0].z) * q.facing > 0.1; i++) run(1 / 30, { go: 1 });
  assert(abs(p.y - steps[0].top) < 0.02, `up the steps: ${(q.top - p.y).toFixed(2)} below`);
  p.a = side > 0 ? PI : 0;
  run(0.5, { go: 1 });
  assert.equal(p.y, q.top);
}
console.log('PASS up the steps where the land falls away');

const q = yardPools.find((o) => !o.steps.length), steep = yardPools.reduce((a, b) => (b.steps.length > a.steps.length ? b : a));
{
  // The water slows people down and is no place to jump. It breaks a long fall.
  const { w, p, run } = scene();
  stand(p, q.x - 5, q.z + 4.5, 0);
  run(1, { go: 1 });
  const dry = p.v;
  Object.assign(p, { x: q.x - 5, z: q.z, y: q.floor });
  run(1, { go: 1 });
  assert(p.v < dry * 0.6 && p.v > 0.5, `${p.v} in the water, ${dry} beside it`);
  run(0.5, { jump: 1 });
  assert.equal(p.y, q.floor);
  Object.assign(p, { x: q.x, z: q.z, y: q.level + 7 });
  w.jumps[p.lot] = { vy: 0, at: w.tick, base: q.floor };
  run(2.5);
  assert(p.y === q.floor && !p.damage && !p.fall, 'a dive');
  // Down from the highest edge, where one just walks off
  stand(p, steep.x, steep.z + 4.5, 0);
  const lowest = steep.steps[0].x > steep.x ? 0 : PI;
  p.a = lowest;
  run(5, { go: 1 });
  assert(!poolBy(p.x, p.z) && !p.fall, 'not kept in');
}
{
  // On the lounger, facing the way it is drawn, and up again onto the stone
  const { w, p, run } = scene();
  for (const o of q.loungers) {
    stand(p, o.x + (o.x > q.x ? -1 : 1), o.z, 0);
    run(0.1);
    const seat = placeNear(p, 1.4, () => false);
    assert(seat?.pose === 'recline' && seat.y === q.top && abs(seat.x - o.x) < 0.1, JSON.stringify(seat));
    assert(Math.sin(seat.a) * q.facing > 0.9);
  }
}
{
  // Wheels go around on the stone and fall into the water: the board is put away.
  const { w, p, run } = scene();
  p.owned.push('skate');
  stand(p, q.x, q.z + q.facing * 4.5, 0);
  w.skating[p.lot] = 'skate';
  run(1, { go: 1 });
  assert(w.skating[p.lot] === 'skate' && p.y === q.top && p.v > 1);
  stand(p, q.x + 2, q.z + q.facing * 4.6, (-q.facing * PI) / 2);
  run(3, { go: 1 });
  assert(!w.skating[p.lot] && p.owned.includes('skate') && depthOf(p) > 1.1, 'in the water without it');
  run(8, { go: 1 });
  assert.equal(depthOf(p), 0, 'and out again');
}
console.log('PASS slow in the water, a soft landing, the loungers and the skateboard');

// ------------------------------------------------------- Cars, shots, officers
{
  for (const r of [0.5, 1]) assert(solid(q.x + 10.3 + r, q.z, r, true) && solid(q.x, q.z, r, true) && !solid(q.x + 10.5 + r, q.z, r, true));
  assert(!solid(q.x + 8, q.z + 4.4, 0.3, false), 'people pass');
  // A save from before with a car in the middle of the water
  const w = world(), p = join(w, 'p0', 'A'), c = vehicle('wet', 'car', q.x, q.z);
  w.cars = [c];
  w.people = [];
  p.x = q.x + 40;
  const saved = JSON.parse(JSON.stringify(w));
  restoreCrowd(saved);
  const car = saved.cars.find((o) => o.id === 'wet');
  assert(car && !poolBy(car.x, car.z, 0.5), `still in the pool: ${car?.x - q.x},${car?.z - q.z}`);
  // The stone and the water stop a shot, the air above them does not.
  const at = (dy, x = q.x) => shotBlocked(w, { x, y: q.top + dy, z: q.z });
  assert(at(-0.3) && at(-0.3, q.x + 7.8) && !at(0.4) && !at(0.6, q.x + 9));
}
{
  // Officers follow into the water and come out of it.
  const { walk } = await import(root + 'contacts.js');
  const { w } = scene(), o = { id: 'o', officer: true, floor: 'G', x: q.x, z: q.z + q.facing * 6.5, a: 0, v: 0 };
  o.y = height(o.x, o.z);
  let deep = 0;
  for (let i = 0; i < 300; i++) walk(w, o, 0, -q.facing * 0.06, []), (deep = max(deep, depthOf(o)));
  assert(deep > 1.1 && !poolBy(o.x, o.z), `${deep}, ${(o.z - q.z).toFixed(1)}`);
}
console.log('PASS cars stay out, shots stop at the stone and officers wade in');
