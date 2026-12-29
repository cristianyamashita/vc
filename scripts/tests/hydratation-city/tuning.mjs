import assert from 'node:assert/strict';
import { repeatOptions } from '../../../page/game/hydratation-city/workshop.js';
import { world, join, vehicle, move, command, restoreCrowd } from '../../../page/game/hydratation-city/core.js';
import { gearLimits, paintOf } from '../../../page/game/hydratation-city/drivetrain.js';
import { drivingSpecs } from '../../../page/game/hydratation-city/handling.js';
import {
  workshopParts, rentalExtras, services, tuning, wrapOrder, parseWrap,
} from '../../../page/game/hydratation-city/speedway.js';

const w = world(), p = join(w, 'driver', 'Test');
const run = key => command(w, p, key);
function car(x, z, v = 0, mods) {
  const c = vehicle('test', 'sport', x, z);
  Object.assign(c, { driver: p.id, owner: p.id, fast: true, v, mods });
  w.cars = [c];
  w.people = [];
  return c;
}
const c = car(tuning.x, tuning.z);
p.cash = 6000;
const design = { bodyColor: 0, pattern: 3, ink: '#00aaff' };
const order = wrapOrder(design);
assert.equal(order.length, 18);
assert.deepEqual(parseWrap(order), design);
for (const invalid of [order + '0', order.slice(0, -1), 'fit-v0000009ffffff', 'fit-vzzzzzz1ffffff']) {
  assert.equal(run(invalid), 'busy');
}
for (const state of [{ v: 12 }, { x: tuning.x + 20 }, { loan: p.id }, { police: true }]) {
  const before = { ...c };
  Object.assign(c, state);
  assert.equal(run('fit-tires'), 'busy');
  assert.equal(run(order), 'busy');
  for (const k of Object.keys(state)) delete c[k];
  Object.assign(c, before);
}
assert.equal(run('fit-turbo2'), 'busy');
assert.equal(p.cash, 6000);
assert.equal(run('fit-turbo'), 'installed');
assert.equal(gearLimits(c).fast, 300);
for (const [part, price] of Object.entries(workshopParts)) {
  assert(!rentalExtras.some(extra => extra.part === part));
  const balance = p.cash;
  p.cash = price - 1;
  assert.equal(run('fit-' + part), 'poor');
  p.cash = balance;
  assert.equal(run('fit-' + part), 'installed');
  assert.equal(run('fit-' + part), 'busy');
  assert.equal(p.cash, balance - price);
}
assert.equal(gearLimits(c).fast, 330);
assert.equal(p.cash, 6000 - services.turbo - 1800 - 850 - 650);
assert.equal(run(order), 'repainted');
const saved = structuredClone(w);
restoreCrowd(saved);
const restored = saved.cars.find(item => item.id === c.id);
assert.deepEqual(restored.mods, c.mods);
assert.equal(paintOf(restored), 0);
assert.equal(run(wrapOrder({ ...design, pattern: 0 })), 'repainted');
assert(!c.mods.vinyl && c.mods.turbo2);
for (const type of ['taxi', 'cybertruck']) {
  c.type = type;
  assert.equal(run(order), 'busy');
}
console.log('PASS workshop access, prices, prerequisites, legacy turbo, vinyl limits, removal and persistence');

// Only successful work counts. A failed repeat must preserve the source and the target.
const source = car(tuning.x, tuning.z);
source.id = 'source';
p.cash = 5000;
assert.equal(run('fit-turbo'), 'installed');
assert.equal(run('fit-turbo2'), 'installed');
assert.equal(run('fit-led:0:1:112233'), 'installed');
assert.equal(run('led:0:0:abcdef'), 'neonSaved');
assert.equal(run(order), 'repainted');
assert.deepEqual(repeatOptions(p, source), []);
const target = car(tuning.x, tuning.z);
target.id = 'target';
const rows = repeatOptions(p, target);
const all = rows.reduce((bits, row) => bits | row.bit, 0);
const copy = mask => run('fit-copy-' + mask);
assert.equal(copy(all), 'poor');
assert.equal(copy(all | 4096), 'busy');
assert.equal(copy(all ^ rows.find(row => row.part === 'turbo').bit), 'busy');
assert.equal(copy(0), 'busy');
assert.equal(target.mods, undefined);
assert.equal(target.bodyColor, undefined);
assert.equal(p.lastTuning.id, source.id);
assert.equal(p.cash, 1650);
p.cash = 3350;
assert.equal(copy(all), 'tuningApplied');
assert.equal(p.cash, 0);
assert.deepEqual(target.mods, source.mods);
assert.equal(target.bodyColor, 0);
assert.equal(copy(all), 'busy');
const third = car(tuning.x, tuning.z, 0, { turbo: true, neon: true });
third.id = 'third';
const choices = repeatOptions(p, third);
assert.equal(choices.find(row => row.part === 'turbo').blocked, 'installed');
const free = choices.filter(row => ['neon', 'vinyl'].includes(row.part));
assert.equal(copy(free[0].bit | free[1].bit), 'tuningApplied');
assert.deepEqual(third.mods.neon, source.mods.neon);
assert.deepEqual(third.mods.vinyl, source.mods.vinyl);
assert.equal(third.bodyColor, undefined);
assert.equal(p.cash, 0);
assert.deepEqual(Object.keys(p.lastTuning.work), ['neon', 'vinyl']);
console.log('PASS last workshop order, atomic checkout, prerequisites, neon and independent vinyl');

function drive(speed, mods, frames, turn, go = 1) {
  const test = car(-3200, 0, speed / 3.6, mods);
  for (let i = 0; i < frames; ++i) move(w, p, { steering: 3, turn, go });
  return { speed: test.v * 3.6, course: (test.a - test.slip) * 180 / Math.PI, distance: test.x + 3200 };
}
const stage1 = { turbo: true };
const stage2 = { ...stage1, turbo2: true };
assert(drive(100, stage2, 30, 0).speed > drive(100, stage1, 30, 0).speed);
assert(drive(299, stage2, 30, 0).speed > 305);
assert.equal(drive(299, stage1, 30, 0).speed, 300);
assert(drive(120, { tires: true }, 15, 1).course > drive(120, {}, 15, 1).course);
assert.equal(drivingSpecs({ type: 'sport', mods: { brakes: true } }).brake, 20);
assert(drive(120, { brakes: true }, 49, 0, -1).distance < drive(120, {}, 49, 0, -1).distance);
for (const [speed, min, maxTap] of [[120, 17.5, 1.5], [180, 11, 0.5]]) {
  for (const sign of [-1, 1]) {
    assert(drive(speed, {}, 15, sign).course * sign > min);
    assert(Math.abs(drive(speed, {}, 3, sign).course) < maxTap);
  }
}
console.log('PASS rolling acceleration, D2 speed limit, stopping distance, grip and high-speed steering');
