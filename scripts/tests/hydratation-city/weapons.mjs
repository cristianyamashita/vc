import { endPursuit } from '../../../page/game/hydratation-city/police.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { grips } from '../../../page/game/hydratation-city/grips.js';
import {
  action,
  command,
  join,
  pose,
  restoreCrowd,
  roomInput,
  step,
  vehicle,
  world,
  respawnTicks,
} from '../../../page/game/hydratation-city/core.js';
import { armory, blackMarket, solid } from '../../../page/game/hydratation-city/world.js';
import { blackDen, visitPose } from '../../../page/game/hydratation-city/addresses.js';
import { dice } from '../../../page/game/hydratation-city/alarm.js';
import { sightline, upTicks, weapons, maxPitch } from '../../../page/game/hydratation-city/weapons.js';
import { airborne } from '../../../page/game/hydratation-city/footing.js';
import { equipment } from '../../../page/game/hydratation-city/skating.js';
import { districtAt } from '../../../page/game/hydratation-city/districts.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';

const at = (p, q) => Object.assign(p, pose(q.x, q.z));
const shoot = (w, lift = 0) => step(w, { local: { brake: -1, lift } });
function scene(gun = 'pistol') {
  const w = world(),
    p = join(w, 'local', 'Sol');
  w.cars = [];
  w.people = [];
  // What a shot does. The magazines are tested in ammo.mjs.
  delete p.ammo;
  p.owned.push(gun);
  Object.assign(p, pose(-3200, 0));
  assert.equal(command(w, p, 'draw-' + gun), 'armed');
  return { w, p };
}
{
  const w = world(),
    p = join(w, 'local', 'Sol');
  assert.equal(districtAt(blackMarket.x, blackMarket.z).name, 'Delta');
  assert(!solid(blackMarket.x, blackMarket.z, 0.34));
  assert.equal(command(w, p, 'draw-pistol'), 'busy');
  assert.equal(command(w, p, 'gun-pistol'), 'busy');
  assert.equal(command(w, p, 'gun-constructor'), 'busy');
  assert(w.people.some((n) => n.officer));
  for (const [key, spec] of Object.entries(weapons)) {
    assert.equal(strings[key].filter(Boolean).length, 3);
    const local = spec.shop === 'armory';
    const shops = { armory: () => at(p, armory), blackMarket: () => (Object.assign(p, visitPose(blackDen, 0)), (p.z += 0.6)) };
    shops[local ? 'blackMarket' : 'armory']();
    p.cash = spec.price;
    assert.equal(command(w, p, 'gun-' + key), 'busy');
    shops[spec.shop]();
    assert.equal(command(w, p, 'use'), spec.shop);
    p.cash--;
    assert.equal(command(w, p, 'gun-' + key), 'poor');
    p.cash++;
    assert.equal(command(w, p, 'gun-' + key), 'armed');
    assert.equal(p.cash, 0);
    assert.equal(command(w, p, 'gun-' + key), 'busy');
    assert.equal(p.weapon, key);
    assert.equal(command(w, p, 'holster'), 'ok');
  }
  const saved = structuredClone(w);
  restoreCrowd(saved);
  restoreCrowd(saved);
  assert.deepEqual(saved.players.local.owned, Object.keys(weapons));
}
{
  const { w, p } = scene();
  const npc = { ...pose(-3197, 0), id: 99, route: 'bar' };
  w.people.push(npc);
  assert.equal(action(w, p), 'rob');
  assert.equal(command(w, p, 'use'), 'robbed');
  assert(p.pursuit && p.cash > 0);
  const cash = p.cash;
  assert.equal(command(w, p, 'rob'), 'busy');
  assert.equal(p.cash, cash);
  // This one takes the first hit standing.
  while (dice(npc.id, (w.tick + 1) % 1013) < 0.714 || w.tick < (p.readyAt ?? 0)) w.tick++;
  shoot(w);
  assert(npc.damage > 0 && !npc.fall && npc.hitAt === w.tick);
  const { damage } = npc;
  for (let i = 1; i < weapons.pistol.delay; i++) shoot(w);
  assert.equal(npc.damage, damage);
  // Three hits are fatal at the latest.
  let hits = 1;
  for (let i = 0, last = damage; i < 900 && !npc.fall; i++) {
    Object.assign(npc, { x: -3197, z: 0 });
    shoot(w);
    if (npc.damage !== last) hits++;
    last = npc.damage;
  }
  assert(npc.fall.fatal && hits <= 3, 'hits ' + hits);
  assert.equal(p.pursuit.limit, 1000);
}
{
  const { w, p } = scene('sniper');
  const cop = { ...pose(-3197, 0), id: 7, officer: true };
  w.people.push(cop);
  assert.notEqual(action(w, p), 'rob');
  shoot(w);
  assert(cop.fall.fatal && p.pursuit.want === 2);
}
{
  const { w, p } = scene('sniper');
  const other = join(w, 'other', 'Kai');
  Object.assign(other, pose(-3120, 0));
  const car = vehicle('blocker', 'car', -3180, 0);
  w.cars.push(car);
  shoot(w);
  assert(!other.fall && car.damage > 0 && !car.wreck);
  w.cars = [];
  w.tick = p.readyAt;
  shoot(w);
  assert(other.fall.fatal);
}
{
  const { w, p } = scene('launcher');
  const car = vehicle('victim', 'car', -3180, 0);
  const police = vehicle('patrol', 'car', -3160, 0);
  police.police = p.id;
  const truck = vehicle('big', 'boxTruck', -3140, 0);
  const npc = { ...pose(-3182, 2), id: 12 };
  const driver = join(w, 'rider', 'Rui');
  car.driver = driver.id;
  at(driver, car);
  w.cars.push(car, police, truck);
  w.people.push(npc);
  shoot(w);
  assert(npc.fall.fatal && car.wreck && driver.hospitalUntil);
  // Run the transport separately so the next two targets stay in position.
  endPursuit(w, p);
  w.cars = [car];
  driver.hurry = true;
  for (let i = 0; i < 6000 && driver.rescue; i++) step(w);
  assert(w.cars.includes(car) && car.wreck.shot && !car.driver && !driver.hospitalUntil);
  w.cars = [police, truck];
  shoot(w);
  assert(police.wreck.shot && police.police === 'off' && !police.cops);
  w.cars = [truck];
  w.tick += respawnTicks;
  shoot(w);
  assert(!truck.wreck && truck.damage > 0.5);
}
{
  const { w, p } = scene('launcher');
  const plane = w.aircraft.find((c) => c.type === 'plane');
  Object.assign(plane, pose(-3140, 0), { airborne: true, y: 25 });
  shoot(w);
  assert(!plane.damage);
  w.tick = p.readyAt;
  shoot(w, Math.atan2(25, 60) / maxPitch);
  assert(!w.aircraft.includes(plane));
  assert.equal(w.airRepairs.length, 1);
  restoreCrowd(w);
  restoreCrowd(w);
  const match = (c) => c.field === plane.field && c.type === plane.type;
  assert(!w.aircraft.some(match));
  w.tick = w.airRepairs[0].at;
  step(w);
  assert.equal(w.aircraft.filter(match).length, 1);
}
{
  const { w, p } = scene('revolver');
  Object.assign(p, pose(armory.x + 6, 20, Math.PI / 2));
  const npc = { ...pose(armory.x + 6, 23), id: 102, route: 'bar' };
  w.people.push(npc);
  assert.notEqual(action(w, p), 'rob');
  shoot(w);
  assert(!npc.damage && !w.shots[0].hit);
  assert.equal(command(w, p, 'holster'), 'ok');
  w.tick += 30;
  shoot(w);
  assert.equal(w.shots.length, 0);
}
// A weapon in the hand is carried low. Only aiming and shooting raise it.
{
  const { w, p } = scene();
  step(w);
  assert(!p.raised && p.aim === undefined);
  step(w, { local: { aim: 1, lift: 0.5 } });
  assert(p.raised && Math.abs(p.aim - 0.5 * maxPitch) < 1e-9 && !w.shots?.length);
  step(w);
  assert(!p.raised && p.aim === undefined);
  // After a shot it stays up for a moment.
  shoot(w);
  for (let i = 1; i < upTicks; i++) step(w);
  assert(p.raised);
  step(w);
  assert(!p.raised && p.weapon === 'pistol');
  assert.equal(roomInput({ aim: 1 }).aim, 1);
  assert.equal(roomInput({ aim: 7 }).aim, undefined);
}
// Running, jumping, skating and shooting at the same time.
{
  const { w, p } = scene();
  const speed = (input) => {
    Object.assign(p, pose(-3200, 0), { v: 0 });
    for (let i = 0; i < 40; i++) step(w, { local: input });
    return p.v;
  };
  const armed = speed({ go: 1, run: 1 });
  p.owned.push('skate');
  step(w, { local: { jump: 1 } });
  assert(airborne(w, p) && p.weapon);
  for (let i = 0; i < 60; i++) step(w);
  for (const gear of ['skate', 'roller']) {
    assert.equal(command(w, p, gear), 'ok');
    const rolling = speed({ go: 1, run: 1 });
    assert(p.weapon === 'pistol' && equipment(w, p) === gear);
    // The trigger is not the brake.
    const { shots } = w;
    assert(Math.abs(speed({ go: 1, run: 1, brake: -1 }) - rolling) < 1e-6);
    assert(w.shots !== shots && w.shots.length);
  }
  // Drawing another one does not put the skates away. A long one stays low there.
  p.owned.push('machineGun');
  assert.equal(command(w, p, 'draw-machineGun'), 'armed');
  assert.equal(equipment(w, p), 'roller');
  for (let i = 0; i < 60; i++) step(w);
  shoot(w);
  assert(!w.shots.length && !p.raised);
  command(w, p, 'roller');
  shoot(w);
  assert(w.shots.length && p.raised);
  command(w, p, 'holster');
  assert(Math.abs(speed({ go: 1, run: 1 }) - armed) < 1e-6);
}
// Both hands needed: it waits in the pocket and comes back by itself.
{
  const { w, p } = scene();
  const car = vehicle('own', 'car', p.x, p.z + 2);
  w.cars.push(car);
  car.driver = p.id;
  step(w);
  assert(!p.weapon && p.pocket === 'pistol');
  // Nobody shoots from the wheel, and negative brake is no trigger there.
  shoot(w);
  assert(!w.shots?.length);
  delete car.driver;
  step(w);
  assert(p.weapon === 'pistol' && !p.pocket);
  p.fall = { tick: w.tick, a: 0 };
  step(w);
  assert(!p.weapon);
  for (let i = 0; i < 90; i++) step(w);
  assert(!p.fall && p.weapon === 'pistol');
  // Put away on purpose, it does not come back.
  car.driver = p.id;
  step(w);
  assert.equal(command(w, p, 'holster'), 'ok');
  delete car.driver;
  step(w);
  assert(!p.weapon && !p.pocket);
  // Nor after the way home.
  command(w, p, 'draw-pistol');
  car.driver = p.id;
  step(w);
  assert.equal(command(w, p, 'reset'), 'ok');
  step(w);
  assert(!p.weapon && !p.pocket);
}
// A weapon that waits in the pocket is no threat: whoever drives gets arrested,
// and leaves the police station without it.
{
  const { w, p } = scene();
  const car = vehicle('own', 'car', p.x, p.z);
  const patrol = vehicle('patrol', 'car', p.x + 5.5, p.z);
  Object.assign(patrol, { police: p.id, cops: 2, slot: 0, v: 0 });
  w.cars.push(car, patrol);
  car.driver = p.id;
  p.pursuit = { limit: 500, want: 1, active: 1, trail: [{ x: p.x, y: p.y, z: p.z, floor: 'G' }], came: true };
  let i = 0;
  for (; i < 400 && !p.arrest?.stage; i++) step(w);
  assert(p.arrest?.stage, 'arrested at the wheel');
  assert(!p.weapon && !p.pocket);
}
// With the weapon low, a car within reach comes before the robbery.
{
  const { w, p } = scene();
  w.people.push({ ...pose(p.x + 3, p.z, Math.PI), id: 104, route: 'bar' });
  assert.equal(action(w, p), 'rob');
  w.cars.push(vehicle('near', 'car', p.x, p.z + 1.9));
  assert(['steal', 'enter'].includes(action(w, p)));
  step(w, { local: { aim: 1 } });
  assert.equal(action(w, p), 'rob');
}
// Both bodies have a pair of hands made for each weapon, and its wrists.
{
  const pack = readFileSync(new URL('../../../page/game/hydratation-city/models/people.glb', import.meta.url));
  const names = new Set(JSON.parse(pack.subarray(20, 20 + pack.readUInt32LE(12))).meshes.map((m) => m.name));
  for (const sex of ['m', 'f'])
    for (const key of Object.keys(weapons)) {
      for (const level of ['', '.far']) assert(names.has(`${sex}.skin.hold.${key}${level}`), key);
      const [left, right] = grips[sex][key];
      for (const wrist of [left, right]) assert(Math.abs(Math.hypot(...wrist.slice(0, 4)) - 1) < 0.001);
      // The trigger hand is behind the grip. The other one is on the left of the weapon.
      assert(right[4] < 0 && left[4] > right[4] && left[6] < 0 && right[6] > 0, key);
    }
}
// The reticle seen over the shoulder marks the point that a shot then hits.
for (const [gap, lift] of [[3, 0], [40, 0], [null, -0.3]]) {
  const { w, p } = scene('machineGun');
  if (gap) w.people.push({ ...pose(p.x + gap, p.z, Math.PI), id: 103, route: 'bar' });
  const { x, y, z, a } = p;
  const mark = sightline(w, p, { x, y, z, a, pitch: lift * maxPitch });
  shoot(w, lift);
  const { end, hit } = w.shots[0];
  assert.equal(hit, !!gap);
  assert(Math.hypot(mark.x - end.x, mark.y - end.y, mark.z - end.z) < 0.3, JSON.stringify([mark, end]));
}
console.log(
  'PASS weapon inventory, low and raised, skates, pocket, arrest at the wheel, robberies, range, cover, cooldown, police, blasts, cars, aircraft and save recovery',
);
