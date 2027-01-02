// The bill of the hospital and the police station: every crime and everything
// somebody breaks is added up, listed on the way out and taken from the balance.
import assert from 'node:assert/strict';
import { command, join, leave, pose, restoreCrowd, step, vehicle, vehicleValue, world } from '../../../page/game/hydratation-city/core.js';
import { bail, billOrder, debtLimit, hospitalFee, mendCost, payBill, policeCar, settlement, stationFee } from '../../../page/game/hydratation-city/billing.js';
import { inCustody } from '../../../page/game/hydratation-city/officers.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';
import { rob, weapons } from '../../../page/game/hydratation-city/weapons.js';
import { dist, height } from '../../../page/game/hydratation-city/world.js';
import { landmarks } from '../../../page/game/hydratation-city/roadside.js';
import { callPolice } from './on-call.mjs';

const amounts = (o) => Object.fromEntries((o ?? []).map(({ kind, n, sum }) => [kind, [n, sum]]));
const owed = (p) => Object.fromEntries(Object.entries(p.charges ?? {}).map(([kind, { n, sum }]) => [kind, [n, Math.round(sum)]]));
// On the straight of the speedway, with nothing else around.
function scene(v, type = 'sport', extra = {}) {
  const w = world(), p = join(w, 'local', 'Kai');
  const c = Object.assign(vehicle('mine', type, -3200, 0), { driver: p.id, owner: p.id, v, fast: true }, extra);
  w.cars = [c];
  w.people = [];
  return { w, p, c };
}
function toHospital(w, p) {
  for (let i = 0; i < 1500 && !p.bill; i++) step(w);
  assert(p.bill && !p.hospitalUntil && !p.rescue, 'out of the hospital');
  assert.equal(p.bill.place, 'hospital');
}
const npc = (id, x, z, extra) => ({ id, x, z, a: 0, y: height(x, z), v: 0, floor: 'G', ...extra });

// The own car is free, the car it hits is not: $1 of damage for $1 of value.
{
  const { w, p, c } = scene(20), other = vehicle('other', 'gtr', -3194, 0);
  w.cars.push(other);
  for (let i = 0; i < 30; i++) step(w);
  assert(c.damage > 0 && other.damage > 0 && other.damage < 1);
  assert.deepEqual(owed(p), { dents: [1, Math.round(vehicleValue(other) * other.damage)] });
  assert(p.cash === 0 && !p.bill, 'nothing is asked for on the street');
}
// A stolen car, a friend's or a company's: whoever wrecks it pays for it.
for (const extra of [{ owner: undefined, stolen: 'local' }, { owner: undefined, loan: 'local' }]) {
  const { w, p, c } = scene(66, 'lancer', extra);
  Object.assign(c, pose(-128, -16, -Math.PI / 2), { v: 62 });
  step(w);
  assert(c.wreck && p.hospitalDue === hospitalFee && p.cash === 0);
  toHospital(w, p);
  assert.deepEqual(amounts(p.bill.items).cars, [1, vehicleValue({ type: 'lancer' })]);
  assert.deepEqual(amounts(p.bill.items).hospital, [1, 1000]);
}
// Run over at 60 km/h or more, an officer costs more than anybody else.
for (const [officer, kind] of [[false, 'people'], [true, 'officers']])
  for (const [v, killed] of [[25, true], [10, false]]) {
    const { w, p } = scene(v);
    w.people = [npc(7, -3194, 0, { officer })];
    for (let i = 0; i < 20; i++) step(w);
    assert.equal(!!w.people.find((n) => n.id === 7).fall?.fatal, killed);
    assert.deepEqual(owed(p), killed ? { [kind]: [1, bail[kind]] } : {});
  }
// Weapons: people, cars, police cars, and nothing for the same thing twice.
{
  const { w, p } = scene(0);
  w.cars = [vehicle('a', 'supra', -3170, 0), Object.assign(vehicle('b', 'car', -3170, 30), { police: 'beat', cops: 0 })];
  Object.assign(p, { x: -3200, z: 0, a: 0, y: height(-3200, 0), floor: 'G' });
  p.owned.push(...Object.keys(weapons));
  assert.equal(command(w, p, 'draw-launcher'), 'armed');
  const shoot = (z) => {
    for (let i = 0; i < 60; i++) step(w);
    Object.assign(p, { z, a: 0 });
    step(w, { local: { brake: -1, lift: -0.01 } });
  };
  shoot(0);
  assert(w.cars[0].wreck, 'burnt out');
  shoot(0);
  shoot(30);
  assert(w.cars[1].wreck);
  const { cars, policeCars, ...rest } = owed(p);
  assert.deepEqual([cars, policeCars], [[1, vehicleValue({ type: 'supra' })], [1, policeCar]]);
  assert(!rest.people && !rest.officers, JSON.stringify(rest));
  assert.equal(command(w, p, 'draw-pistol'), 'armed');
  const n = npc(9, -3190, 30);
  w.people = [n];
  for (let i = 0; i < 200 && !n.fall; i++) {
    Object.assign(n, { x: p.x + 8, z: p.z, a: 0, v: 0 });
    step(w, { local: { brake: i % 10 ? 0 : -1, lift: 0 } });
  }
  assert(n.fall?.fatal && n.fall.by === p.id);
  assert.deepEqual(owed(p).people, [1, bail.people]);
  // A robbery is a crime too, and so is a car that belongs to somebody else.
  rob(w, p, npc(11, -3198, 30));
  assert.deepEqual(owed(p).robbery, [1, bail.robbery]);
  delete p.weapon;
  w.people = [];
  w.cars.push(vehicle('c', 'suv', p.x + 2, p.z + 2));
  assert.equal(command(w, p, 'steal'), 'ok');
  assert.deepEqual(owed(p).theft, [1, bail.theft]);
}
// A post on the way: what the maintenance crew asks for it.
{
  const pole = landmarks.find((o) => o.kind === 'avenue' && o.x === -256 && o.z > 0);
  const { w, p } = scene(0);
  Object.assign(w.cars[0], pose(pole.x, pole.z - 6, Math.PI / 2), { v: 24, y: height(pole.x, pole.z - 6) });
  for (let i = 0; i < 20 && !w.broken[pole.id]; i++) step(w);
  assert(w.broken[pole.id]);
  const { city } = owed(p);
  assert(city[0] === Object.keys(w.broken).length && city[1] >= mendCost(pole) && mendCost(pole) === 500);
}
// Escaping does not pay the bill. It comes with the next arrest, is saved with
// the game, waits for whoever leaves and is charged once.
{
  const w = world(), p = join(w, 'local', 'Kai');
  Object.assign(w, { hour: 11, hourPaused: true });
  Object.assign(p, { x: -150, z: -14.5, y: height(-150, -14.5), a: 0, floor: 'G', cash: 5000 });
  w.cars = w.cars.filter((c) => dist(c, p) < 90);
  w.people = w.people.filter((n) => dist(n, p) < 70);
  p.charges = { people: { n: 2, sum: 3000 }, dents: { n: 3, sum: 412.6, ids: ['x', 'y', 'z'] } };
  p.escapedAt = w.tick;
  callPolice(w, p);
  for (let i = 0; i < 1500 && !inCustody(p); i++) step(w);
  assert(inCustody(p) && p.cash === 5000 && !p.bill);
  p.arrest.skip = true;
  for (let i = 0; i < 100 && !p.bill; i++) step(w);
  const { bill } = p;
  assert.deepEqual(amounts(bill.items), { station: [1, stationFee], people: [2, 3000], dents: [3, 413] });
  assert.deepEqual(bill.items.map(({ kind }) => kind), ['station', 'people', 'dents'], 'the same order every time');
  assert(bill.total === 3563 && p.cash === 5000 && !p.charges && bill.place === 'station');
  const saved = JSON.parse(JSON.stringify(w));
  restoreCrowd(saved);
  const q = saved.players.local;
  leave(saved, q);
  for (let i = 0; i < 40; i++) step(saved);
  join(saved, 'local', 'Kai');
  assert.deepEqual(q.bill, bill);
  assert.equal(command(saved, q, 'payBill'), 'billPaid');
  assert.equal(command(saved, q, 'payBill'), '');
  assert.equal(q.cash, 1437);
  // Not enough: the rest is a debt, and the next pay reduces it.
  p.cash = 1000;
  assert.equal(command(w, p, 'payBill'), 'billOwed');
  assert.equal(p.cash, -2563);
}
// The debt stops at the limit, whatever the bill and the balance before it.
for (const [cash, total, left, forgiven] of [
  [0, 8000, -8000, 0], [0, 10000, -10000, 0], [0, 10001, -10000, 1], [0, 25000, -10000, 15000],
  [5000, 8000, -3000, 0], [5000, 25000, -10000, 10000], [30000, 25000, 5000, 0],
  [-8000, 5000, -10000, 3000], [-10000, 1000, -10000, 1000],
]) {
  assert.deepEqual(settlement(cash, total), { left, forgiven });
  for (const place of ['hospital', 'station']) {
    const p = { cash, bill: { place, items: [], total } };
    assert.equal(payBill(p), left < 0 ? 'billOwed' : 'billPaid');
    assert(p.cash === left && p.cash >= -debtLimit && !p.bill);
  }
}
// Two visits before anybody presses OK make one bill.
{
  const { w, p, c } = scene(62);
  Object.assign(c, pose(-128, -16, -Math.PI / 2), { v: 62 });
  step(w);
  toHospital(w, p);
  const first = p.bill.total;
  p.fall = { tick: w.tick, a: 0, fatal: true, own: true };
  for (let i = 0; i < 400 && !p.hospitalUntil; i++) step(w);
  assert(p.hospitalUntil && p.bill, 'still unpaid');
  const { at } = p.bill;
  for (let i = 0; i < 1500 && p.bill.at === at; i++) step(w);
  assert.deepEqual(amounts(p.bill.items).hospital, [2, 2000]);
  assert.equal(p.bill.total, first + 1000);
}
// Somebody else's fault: no hospital fee, and without anything else no bill at all.
for (const crime of [false, true]) {
  const w = world(), p = join(w, 'local', 'Kai');
  w.cars = [];
  w.people = [];
  if (crime) p.charges = { theft: { n: 1, sum: 500 } };
  p.fall = { tick: w.tick, a: 0, fatal: true, by: 'other' };
  for (let i = 0; i < 1500 && !p.dischargedAt; i++) step(w);
  assert(p.dischargedAt && p.cash === 0);
  assert.deepEqual(p.bill && amounts(p.bill.items), crime ? { hospital: [1, 0], theft: [1, 500] } : undefined);
}
// Too close to their own rocket: their fault, and no bail for themselves.
{
  const { w, p } = scene(0);
  w.cars = [vehicle('wall', 'boxTruck', -3196.5, 0, Math.PI / 2)];
  Object.assign(p, { x: -3200, z: 0, a: 0, y: height(-3200, 0), floor: 'G', damage: 0.9 });
  p.owned.push('launcher');
  assert.equal(command(w, p, 'draw-launcher'), 'armed');
  step(w, { local: { brake: -1, lift: 0 } });
  assert(p.fall?.fatal && p.fall.by === p.id);
  assert(!owed(p).people);
  toHospital(w, p);
  assert.deepEqual(amounts(p.bill.items).hospital, [1, hospitalFee]);
}
// Going after another player: the one who did it pays, not the victim.
{
  const { w, p } = scene(25), q = join(w, 'friend', 'Sol');
  Object.assign(q, npc('friend', -3194, 0));
  for (let i = 0; i < 10 && !q.fall; i++) step(w);
  assert(q.fall.fatal);
  assert.deepEqual(owed(p), { people: [1, bail.people] });
  assert.deepEqual(owed(q), {});
}
for (const key of [...billOrder.map((kind) => 'bill_' + kind), 'billHospital', 'billStation', 'billTotal', 'billForgiven', 'billBalance', 'billDebt', 'billPaid', 'billOwed', 'billHelp'])
  assert(strings[key]?.length === 3 && strings[key].every(Boolean), key);
console.log('PASS bill of the hospital and the police station: vehicles, people, robbery, theft, street furniture, debt, saves, two visits and somebody else’s fault');
