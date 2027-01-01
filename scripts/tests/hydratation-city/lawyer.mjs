// The lawyer: the office next door to the police station, the fee, and that an arrest
// after the visit only counts what came after it.
import assert from 'node:assert/strict';
const page = '../../../page/game/hydratation-city/';
const { world, join, step, command, action, pose, restoreCrowd } = await import(page + 'core.js');
const B = await import(page + 'billing.js');
const { inCustody } = await import(page + 'officers.js');
const { dist, height, lawDesk, lawShop, lawyer, policeStation, route, solid } = await import(page + 'world.js');
const { strings } = await import(page + 'strings.js');
const { callPolice } = await import('./on-call.mjs');

function setup(cash = 10000, charges) {
  const w = world(), p = join(w, 'local', 'Sol');
  Object.assign(w, { hour: 3, hourPaused: true });
  Object.assign(p, pose(lawyer.x, -26.4, -Math.PI / 2), { floor: 'G', cash });
  if (charges) p.charges = charges;
  return { w, p };
}
const crimes = () => ({ people: { n: 2, sum: 3000 }, theft: { n: 1, sum: 500 }, dents: { n: 3, sum: 412.6, ids: ['x', 'y', 'z'] } });
{ // Level ground, a way in from the avenue, and the police next door
  for (const x of [-7, 0, 7]) for (const z of [-21, -27, -32]) assert.equal(height(lawyer.x + x, z), 0);
  for (let z = -14; z > lawDesk.z + 1.2; z -= 0.5) assert(!solid(lawyer.x, z, 0.35), `way in ${z}`);
  assert(solid(lawyer.x, lawDesk.z, 0.35) && solid(lawyer.x + 5, lawShop.z + 6, 0.35) && solid(lawyer.x, lawShop.z - 6, 0.35));
  assert(dist(lawyer, policeStation) < 60);
  assert.equal(route({ x: -400, z: 0, y: 0, floor: 'G' }, lawyer, false).at(-1), lawyer);
}
{ // Nothing to do for somebody without charges
  const { w, p } = setup();
  assert.equal(action(w, p), 'lawyer');
  assert.equal(command(w, p, 'use'), 'lawyer');
  assert.deepEqual(B.defence(p), { items: [], total: 0, fee: 0 });
  assert.equal(command(w, p, 'acquit'), 'lawyerClean');
  assert.equal(p.cash, 10000);
}
{ // The fee, and who is turned away
  const { w, p } = setup(1473, crimes());
  const { items, total, fee } = B.defence(p);
  assert.deepEqual(items, [{ kind: 'people', n: 2, sum: 3000 }, { kind: 'theft', n: 1, sum: 500 }, { kind: 'dents', n: 3, sum: 413 }]);
  assert(total === 3913 && fee === 300 + 1174);
  assert.equal(command(w, p, 'acquit'), 'poor');
  p.cash = 5000;
  p.pursuit = {};
  assert.equal(command(w, p, 'acquit'), 'lawyerChased');
  delete p.pursuit;
  const inside = { x: p.x, y: p.y, z: p.z };
  Object.assign(p, pose(0, -8, 0));
  assert.equal(command(w, p, 'acquit'), 'busy');
  Object.assign(p, inside);
  assert(p.cash === 5000 && p.charges.people.n === 2);
  assert.equal(command(w, p, 'acquit'), 'acquitted');
  assert(p.cash === 5000 - fee && !p.charges && p.acquittal.fee === fee);
  assert.equal(command(w, p, 'acquit'), 'lawyerClean');
  const saved = JSON.parse(JSON.stringify(w));
  restoreCrowd(saved);
  assert(!saved.players.local.charges && saved.players.local.cash === p.cash);
}
// A real arrest later: the same one with and without the visit
for (const visit of [false, true]) {
  const { w, p } = setup(10000, crimes());
  if (visit) assert.equal(command(w, p, 'acquit'), 'acquitted');
  const { cash } = p;
  Object.assign(p, { x: -150, z: -14.5, y: height(-150, -14.5), a: 0 });
  w.cars = w.cars.filter((c) => dist(c, p) < 90);
  w.people = w.people.filter((n) => dist(n, p) < 70);
  B.sentence(p, 'robbery');
  callPolice(w, p);
  for (let i = 0; i < 1500 && !inCustody(p); i++) step(w);
  assert(inCustody(p));
  p.arrest.skip = true;
  for (let i = 0; i < 100 && !p.bill; i++) step(w);
  assert.deepEqual(p.bill.items.map(({ kind }) => kind), visit ? ['station', 'robbery'] : ['station', 'people', 'robbery', 'theft', 'dents']);
  assert.equal(p.bill.total, visit ? 450 : 4363);
  command(w, p, 'payBill');
  assert.equal(p.cash, cash - (visit ? 450 : 4363));
}
for (const [key, line] of Object.entries(strings)) if (/^(lawyer|acquitted)/.test(key)) assert(line.length === 3 && line.every(Boolean), key);
console.log('PASS lawyer: office, fee, refusals, and an arrest before and after the visit');
