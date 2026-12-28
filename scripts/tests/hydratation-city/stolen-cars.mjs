import assert from 'node:assert/strict';
import { world, join, pose, vehicle, command, step, restoreCrowd } from '../../../page/game/hydratation-city/core.js';
import { spotStolenCars } from '../../../page/game/hydratation-city/police.js';
import { inSight } from '../../../page/game/hydratation-city/weapons.js';
import { spots } from '../../../page/game/hydratation-city/home-parking.js';

function scene(ai = false) {
  const w = world(), p = join(w, 'local', 'Kai'), c = { ...vehicle('test', 'sport', -900, 0), ai };
  Object.assign(p, pose(-900, 3));
  w.cars = [c, ...w.cars.filter((o) => o.police)];
  w.people = [];
  assert.equal(command(w, p, 'steal'), 'ok');
  assert(!p.pursuit);
  return { w, p, c };
}

{
  const initial = scene();
  assert(!initial.w.cars.some((o) => o.police === 'incident'));
  const w = JSON.parse(JSON.stringify(initial.w));
  restoreCrowd(w);
  const p = w.players.local, c = w.cars.find((o) => o.id === 'test'), [first, next] = w.cars.filter((o) => o.police);
  Object.assign(first, pose(-920, 0), { police: 'home' });
  w.tick = 1798;
  step(w);
  assert(!p.pursuit);
  step(w);
  assert.equal(p.pursuit.limit, 500);
  assert.equal(first.police, p.id);
  Object.assign(c, pose(-300, 0));
  step(w);
  assert(!p.pursuit && c.stolen);
  Object.assign(next, pose(-320, 0), { police: 'home' });
  step(w);
  assert(p.pursuit && next.police === p.id);
  assert.equal(p.charges.theft.n, 1);
  console.log('PASS save, 60 seconds, 500 m escape and another patrol');
}
{
  const { w, p, c } = scene(true);
  const unit = w.cars.find((o) => o.police === 'incident');
  assert.deepEqual(unit.call, { x: -900, z: 0 });
  Object.assign(c, pose(-300, 0));
  step(w);
  assert(!p.pursuit && unit.call.x === -900);
  Object.assign(unit, pose(-320, 0));
  step(w);
  assert(p.pursuit && unit.police === p.id && !unit.path);
  console.log('PASS immediate report, fixed destination, spotted on the way');
}
{
  const { w, p, c } = scene(true);
  const unit = w.cars.find((o) => o.police === 'incident');
  Object.assign(c, pose(-300, 0));
  unit.path = [];
  step(w);
  assert(!p.pursuit && unit.police !== 'incident');
  console.log('PASS reaching the scene reveals no driver');
}
{
  const w = world(), p = join(w, 'local', 'Kai'), s = spots.filter((o) => o.kind === 'villa')[37];
  Object.assign(p, pose(s.x - Math.sin(s.a) * 2.2, s.z + Math.cos(s.a) * 2.2));
  for (let i = 0; i < 12; i++) step(w);
  const c = w.cars.find((o) => o.home === s.i);
  assert.equal(command(w, p, 'steal'), 'ok');
  assert(!p.pursuit && c.theft.knownAt === w.tick + 1800);
  assert.equal(command(w, p, 'exit'), 'ok');
  Object.assign(c, pose(-900, 0));
  for (let i = 0; i < 12; i++) step(w);
  w.tick = 1829;
  const unit = w.cars.find((o) => o.police === 'beat');
  Object.assign(unit, pose(-920, 0), { floor: 'II' });
  spotStolenCars(w, inSight);
  assert(!c.recover);
  unit.floor = 'G';
  spotStolenCars(w, inSight);
  assert(c.recover);
  step(w);
  assert.equal(w.market.kept[s.i].id, c.id);
  assert.equal(w.market.gone[s.i], undefined);
  for (let i = 0; i < 10; i++) step(w);
  const back = w.cars.find((o) => o.id === c.id);
  assert(back.home === s.i && !back.stolen && !p.pursuit);
  console.log('PASS garage theft, separate decks and tow back to the owner');
}
{
  const { w, p, c } = scene();
  assert.equal(command(w, p, 'exit'), 'ok');
  const unit = w.cars.find((o) => o.police === 'beat');
  Object.assign(unit, pose(-920, 0));
  w.tick = 1799;
  spotStolenCars(w, inSight);
  assert(!c.recover);
  w.tick = 1800;
  spotStolenCars(w, inSight);
  assert(c.recover && !p.pursuit);
  w.tick = 1829;
  step(w);
  assert(w.crews.some((u) => u.kind === 'tow' && u.car === c.id));
  assert.equal(command(w, p, 'enter'), 'ok');
  assert(!c.recover && c.theft.knownAt === 1800);
  step(w);
  assert(!w.crews.some((u) => u.car === c.id && u.phase === 'drive'));
  console.log('PASS visible tow dispatch and cancellation on re-entry');
}
for (const occupied of [false, true]) {
  const { w, p, c } = scene(occupied);
  assert.equal(command(w, p, 'exit'), 'ok');
  Object.assign(c, pose(-300, 0));
  Object.assign(p, pose(950, 0));
  const unit = w.cars.find((o) => o.police === 'beat');
  Object.assign(unit, pose(-320, 0));
  w.tick = 1829;
  spotStolenCars(w, inSight);
  step(w);
  assert(!w.cars.includes(c));
  for (let i = 0; i < 11; i++) step(w);
  const back = w.cars.find((o) => o.id === c.id);
  assert(back && !back.stolen && !back.driver && !!back.ai === occupied);
  assert(Math.abs(back.x + 900) < 1);
  console.log('PASS tow returns car to', occupied ? 'traffic' : 'original parking space');
}
