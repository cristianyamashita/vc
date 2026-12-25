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
  step,
  vehicle,
  world,
  respawnTicks,
} from '../../../page/game/hydratation-city/core.js';
import { armory, blackMarket, solid } from '../../../page/game/hydratation-city/world.js';
import { dice } from '../../../page/game/hydratation-city/alarm.js';
import { sightline, weapons, maxPitch } from '../../../page/game/hydratation-city/weapons.js';
import { districtAt } from '../../../page/game/hydratation-city/districts.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';

const at = (p, q) => Object.assign(p, pose(q.x, q.z));
const shoot = (w, lift = 0) => step(w, { local: { brake: -1, lift } });
function scene(gun = 'pistol') {
  const w = world(),
    p = join(w, 'local', 'Sol');
  w.cars = [];
  w.people = [];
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
    at(p, local ? blackMarket : armory);
    p.cash = spec.price;
    assert.equal(command(w, p, 'gun-' + key), 'busy');
    at(p, local ? armory : blackMarket);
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
  'PASS weapon inventory, robberies, range, cover, cooldown, police, blasts, cars, aircraft and save recovery',
);
