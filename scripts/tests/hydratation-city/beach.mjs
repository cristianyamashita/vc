// The beach on foot and on wheels: the sea gets deeper little by little, the
// sand stops small wheels and slows cars down, each kind in its own way.
import assert from 'node:assert/strict';

const root = '../../../page/game/hydratation-city/';
const { join, step, world } = await import(root + 'core.js');
const { depthOf, height } = await import(root + 'world.js');
const { onSand, sandGrade, sandUnder } = await import(root + 'sand.js');
const { islands, sea } = await import(root + 'shore.js');

const scene = () => {
  const w = world(), p = join(w, 'p0', 'A');
  Object.assign(w, { cars: [], people: [] });
  return { w, p, run: (seconds, input = {}) => { for (let i = 0; i < seconds * 30; i++) step(w, { p0: input }, 1 / 30); } };
};
const stand = (p, x, z, a = Math.PI / 2) => Object.assign(p, { x, z, y: height(x, z), a, floor: 'G', v: 0 });

// ----------------------------------------------------------------- The sea
{
  const { w, p, run } = scene();
  stand(p, -1000, 4985);
  let deep = 0, last = p.z, speed;
  const steps = [];
  for (let i = 0; i < 300 && deep < 1.4; i++) {
    run(0.5, { go: 1 });
    const now = depthOf(p);
    assert(now >= deep - 0.02, 'never shallower on the way out');
    assert(now - deep < 0.12, `no edge: ${deep.toFixed(2)} to ${now.toFixed(2)}`);
    if (now > 0) steps.push(now);
    if (now > 0 && speed === undefined) speed = p.v;
    deep = now;
    assert(p.z > last, 'nothing in the way');
    last = p.z;
  }
  assert(deep >= 1.4 && steps.length > 15, `${deep} in ${steps.length}`);
  assert(p.v < speed * 0.65, 'the water slows down');
  // From the chest on they float, and further out there is a limit.
  run(90, { go: 1 });
  assert(depthOf(p) < 1.5 && p.y < sea - 1.3);
  assert(p.z < 5150, 'not as far as the horizon');
  // No jumping out there, and the way back is open.
  const { y } = p;
  run(1, { go: 0, jump: 1 });
  assert(Math.abs(p.y - y) < 0.1);
  p.a = -Math.PI / 2;
  run(120, { go: 1, run: 1 });
  assert(p.z < 4990 && depthOf(p) === 0, String(p.z));
}
// From the islands as well
for (const i of islands.filter((o) => ['palma', 'sol'].includes(o.place))) {
  const { p, run } = scene();
  stand(p, i.x + i.r - 6, i.z, 0);
  run(20, { go: 1 });
  assert(depthOf(p) > 0.8, i.place);
  p.a = Math.PI;
  run(40, { go: 1, run: 1 });
  assert.equal(depthOf(p), 0, i.place);
}

// ---------------------------------------------------------------- The sand
assert(onSand(-1000, 4900) && onSand(-3000, 4990));
assert(!onSand(-1000, 4843) && !onSand(-1000, 4820) && !onSand(0, 0) && !onSand(-1272, 4900), 'promenade, avenue, city and pier');
{
  const isle = islands.find((o) => o.place === 'palma');
  assert(onSand(isle.x + isle.r - 5, isle.z) && !onSand(isle.x, isle.z));
}
// Boards and skates stop at once and stay there. On foot it goes on.
for (const gear of ['skate', 'roller']) {
  const { w, p, run } = scene();
  p.owned.push('skate');
  stand(p, -1000, 4838.5);
  w.skating[p.lot] = gear;
  let fast = 0;
  for (let i = 0; i < 90; i++) run(1 / 30, { go: 1, run: 1 }), (fast = Math.max(fast, p.v));
  assert(fast > 4, gear + ' on the promenade');
  assert(p.v < 0.3 && p.z > 4849 && p.z < 4853, `${gear}: ${p.z.toFixed(1)} at ${p.v.toFixed(2)}`);
  const { z } = p;
  run(4, { go: 1, run: 1 });
  assert(p.z - z < 0.4, gear + ' stuck');
  delete w.skating[p.lot];
  run(3, { go: 1 });
  assert(p.z - z > 3, 'on foot');
}
const drive = (type, more) => {
  const { w, p, run } = scene();
  const c = { id: 't' + type, type, x: -4200, z: 4895, y: height(-4200, 4895), a: 0, v: 0, floor: 'G', damage: 0, fast: true, driver: p.id, ...more };
  w.cars = [c];
  Object.assign(p, { x: c.x, z: c.z, y: c.y, floor: 'G' });
  assert(sandUnder(c));
  run(9, { go: 1 });
  return { top: c.v * 3.6, moved: c.x + 4200 };
};
const speeds = Object.fromEntries(['pajero', 'willys', 'hilux', 'bentayga', 'suv', 'taxi', 'mustang', 'ferrari', 'supra', 'moto', 'bus'].map((type) => [type, drive(type).top]));
for (const type of ['pajero', 'willys', 'hilux']) assert(speeds[type] > 75, `${type} ${speeds[type]}`);
for (const type of ['bentayga', 'suv']) assert(speeds[type] > 45 && speeds[type] < 60, `${type} ${speeds[type]}`);
assert(speeds.taxi > 28 && speeds.taxi < 40, String(speeds.taxi));
for (const type of ['mustang', 'ferrari', 'supra']) assert(speeds[type] > 12 && speeds[type] < speeds.taxi - 8, `${type} ${speeds[type]}: slow, but it moves`);
// Coming fast from the avenue they lose it within seconds, without a wall.
{
  const fast = (type) => {
    const { w, p, run } = scene(), c = { id: 'a', type, x: -4200, z: 4895, y: height(-4200, 4895), a: 0, v: 140 / 3.6, floor: 'G', damage: 0, fast: true, driver: p.id };
    w.cars = [c];
    Object.assign(p, { x: c.x, z: c.z, y: c.y });
    run(1 / 30, { go: 1 });
    assert(c.v > 130 / 3.6, 'no jolt');
    run(3, { go: 1 });
    return c.v * 3.6;
  };
  assert(fast('ferrari') < 40);
  assert(fast('pajero') > 85);
}
// The same car on the road beside it does not notice any of this.
{
  const { w, p, run } = scene(), c = { id: 'r', type: 'ferrari', x: -4200, z: 4832, y: height(-4200, 4832), a: 0, v: 0, floor: 'G', damage: 0, fast: true, driver: p.id };
  w.cars = [c];
  Object.assign(p, { x: c.x, z: c.z, y: c.y });
  assert(!sandUnder(c));
  run(4, { go: 1 });
  assert(c.v * 3.6 > 90, String(c.v * 3.6));
}
assert(sandGrade({ type: 'car', police: 'p0' }).top < 40, 'the patrol car as well');
console.log('Beach ok: walking into the sea and back, stuck boards and skates, and what each kind of car can do on the sand.');
