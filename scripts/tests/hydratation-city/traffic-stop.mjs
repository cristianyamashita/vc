// Traffic fines: only what a patrol sees counts, and the driver pays or gets away.
import assert from 'node:assert/strict';
import { world, join, pose, vehicle, command, step, restoreCrowd } from '../../../page/game/hydratation-city/core.js';
import { fineOf, limitAt, racing, witness } from '../../../page/game/hydratation-city/traffic-stop.js';
import { report } from '../../../page/game/hydratation-city/police.js';
import { signalColor, junctions, stopLine } from '../../../page/game/hydratation-city/world.js';

// On the avenue at z = 0, with one patrol `away` metres behind, or none.
function scene({ x = -900, v = 0, away = 30, tick = 0 } = {}) {
  const w = world(), p = join(w, 'local', 'Kai'), c = vehicle('test', 'sport', x, 2.9), unit = w.cars.find((o) => o.police === 'beat');
  Object.assign(c, { owner: p.id, driver: p.id, v, fast: true });
  Object.assign(p, pose(x, 2.9), { cash: 5000 });
  w.cars = away === null ? [c] : [c, unit];
  if (away !== null) Object.assign(unit, pose(x - away, 2.9), { v: 0, police: 'home', out: false });
  w.people = [];
  w.tick = tick;
  return { w, p, c, unit };
}
const ticks = (w, n, input = {}, until = () => false) => {
  for (let i = 0; i < n && !until(); i++) step(w, { local: input });
};
// A tick at which the light for the avenue at this crossing has just turned to `color`.
const when = (x, color) => {
  const { group } = junctions.find((j) => j.x === x && j.z === 0);
  for (let t = 700; ; t++) if (signalColor(t, group, true) === color && signalColor(t - 1, group, true) !== color) return t;
};

assert.equal(limitAt({ x: -900, z: 3, a: 0, floor: 'G' }), 60);
assert.equal(limitAt({ x: -900, z: 203, a: 0, floor: 'G' }), 40);
assert.equal(limitAt({ x: -900, z: 3, a: 0, floor: 'ring' }), undefined);

// Red lights. The next crossing with lights from here is at x = -800.
for (const [color, away, fined] of [['red', 30, true], ['red', null, false], ['red', witness + 60, false], ['green', 30, false]]) {
  const { w, p } = scene({ x: -800 - stopLine - 12, v: 12, away, tick: when(-800, color) + 20 });
  ticks(w, 45, { go: 0.3 }, () => p.pursuit);
  assert.equal(!!p.pursuit?.fines?.red, fined, color + ' ' + away);
  if (fined) assert(p.pursuit.traffic && p.pursuit.limit === 500);
}
console.log('PASS red light: only in front of a patrol, never on green');

// Speed.
for (const [kmh, away, sum] of [[70, 30, 0], [85, 30, fineOf.speeding], [130, 12, racing], [130, null, 0]]) {
  const { w, p, c } = scene({ v: kmh / 3.6, away, tick: when(-800, 'green') });
  ticks(w, 50, {}, () => ((c.v = kmh / 3.6), p.pursuit));
  assert.equal(p.pursuit?.fines.speeding?.sum ?? 0, sum, kmh + ' km/h');
}
console.log('PASS speeding');

// Into another car.
for (const away of [30, null]) {
  const { w, p, c } = scene({ v: 9, away });
  w.cars.push(vehicle('parked', 'car', c.x + 7, 2.9));
  ticks(w, 30, {}, () => p.pursuit);
  assert(c.impact?.car);
  assert.equal(!!p.pursuit?.fines.crash, away !== null);
}
console.log('PASS collision');

const stopped = () => {
  const s = scene({ v: 9 });
  s.w.cars.push(vehicle('parked', 'car', s.c.x + 7, 2.9));
  ticks(s.w, 30, {}, () => s.p.pursuit);
  return s;
};
{
  // Pull over: an officer comes to the window, and only the fine is due.
  const { w, p, unit } = stopped(), cash = p.cash;
  p.charges = { ...p.charges, robbery: { n: 1, sum: 300 } };
  let out = false;
  ticks(w, 600, { brake: 1 }, () => ((out ||= w.people.some((n) => n.unit === unit.id)), p.bill));
  assert(out && p.bill, 'an officer and a fine');
  assert(!p.pursuit && !p.arrest && p.escapedAt === undefined);
  assert.deepEqual([p.bill.place, p.bill.total], ['fine', fineOf.crash]);
  assert.equal(p.charges.robbery.sum, 300);
  const saved = JSON.parse(JSON.stringify(w));
  restoreCrowd(saved);
  assert.equal(saved.players.local.bill.total, fineOf.crash);
  assert.equal(command(w, p, 'payBill'), 'billPaid');
  assert.equal(p.cash, cash - fineOf.crash);
  ticks(w, 900);
  assert(!p.pursuit && !w.people.some((n) => n.unit === unit.id), 'the officer is back in the car');
  console.log('PASS pulled over, fined and free to go');
}
{
  const { w, p, c, unit } = stopped();
  Object.assign(c, pose(unit.x + 520, 2.9));
  Object.assign(p, pose(unit.x + 520, 2.9));
  step(w);
  assert(!p.pursuit && p.escapedAt === w.tick && !p.bill && !p.charges?.crash);
  console.log('PASS escape at 500 m, nothing to pay');
}
{
  // A crime turns it into a real pursuit, and the station collects the fine.
  const { w, p } = stopped();
  report(w, p, p);
  assert(!p.pursuit.traffic && p.pursuit.fines.crash);
  ticks(w, 900, { brake: 1 }, () => p.arrest);
  assert(p.arrest && p.charges.crash.sum === fineOf.crash);
  const armed = stopped();
  delete armed.c.driver;
  armed.p.weapon = 'pistol';
  step(armed.w);
  assert(!armed.p.pursuit?.traffic);
  console.log('PASS a crime on top of it');
}
{
  // On foot nobody is brought down or shot at over a fine.
  const { w, p, c } = stopped();
  c.v = 0;
  assert.equal(command(w, p, 'use'), 'ok');
  ticks(w, 500, { go: 1 }, () => p.bill);
  assert(!p.fall && !p.pursuit?.order && !w.people.some((n) => n.weapon));
  console.log('PASS on foot');
}
