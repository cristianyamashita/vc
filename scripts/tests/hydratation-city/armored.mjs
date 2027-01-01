// The armoured trucks: their round, the robbery on your own, the mission and the
// ways to lose the money.
import assert from 'node:assert/strict';
import { action, command, join, leave, pose, restoreCrowd, step, teleportKey, world } from '../../../page/game/hydratation-city/core.js';
import { armoredTrucks, backOf, breaking, hideout, loads, richest } from '../../../page/game/hydratation-city/armored.js';
import { missions } from '../../../page/game/hydratation-city/missions.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';
import { dist, height } from '../../../page/game/hydratation-city/world.js';

const trucks = (w) => w.cars.filter((c) => c.armored);
const guards = (w) => w.people.filter((n) => n.guard);
function scene(hour = 10) {
  const w = world(), p = join(w, 'local', 'Sol');
  Object.assign(w, { hour, hourPaused: true });
  Object.assign(p, pose(0, 900));
  for (let i = 0; i < 400; i++) step(w);
  return { w, p };
}
const put = (p, o, dx = 0, dz = 0) => Object.assign(p, pose(o.x + dx, o.z + dz), { y: height(o.x + dx, o.z + dz), floor: 'G' });
// What a bullet of the player leaves behind, see weapons.js.
function shoot(w, c, p, damage) {
  c.damage = Math.min(0.9, (c.damage || 0) + damage);
  Object.assign(c.armored, { by: p.id, hitAt: w.tick + 1 });
  step(w);
}
// The player is kept alive and out of the way while the truck stops.
function stop(w, p, c) {
  put(p, c, 0, 30);
  shoot(w, c, p, breaking);
  for (let i = 0; i < 600 && c.armored.broken === undefined; i++) {
    put(p, c, 0, 30);
    step(w);
  }
  assert(c.armored.broken !== undefined && !c.v && !c.ai, 'the truck stops');
}
function take(w, p, c) {
  w.people = w.people.filter((n) => !n.guard);
  put(p, backOf(c));
  assert.equal(action(w, p), 'grabCash');
  assert.equal(command(w, p, 'use'), 'cashTaken');
  assert.equal(p.haul.value, c.armored.load);
  assert.notEqual(action(w, p), 'grabCash', 'only once');
}

// Four by day, a load each, stops at the kerb and none at night.
{
  const { w } = scene();
  assert.equal(trucks(w).length, armoredTrucks);
  for (const c of trucks(w)) assert(loads.includes(c.armored.load));
  const stops = new Set();
  for (let i = 0; i < 4500; i++) {
    step(w);
    for (const c of trucks(w)) if (c.armored.until) stops.add(c.id + c.armored.stop);
  }
  assert(stops.size >= 6, 'they call at the shops: ' + stops.size);
  assert(trucks(w).every((c) => !c.damage), 'no accidents');
  w.hour = 21;
  for (let i = 0; i < 30; i++) step(w);
  assert.equal(trucks(w).length, 0);
  const seen = new Set();
  for (let i = 0; i < 12; i++) {
    w.hour = 10;
    for (let k = 0; k < 250; k++) step(w);
    for (const c of trucks(w)) seen.add(c.armored.load);
    w.hour = 21;
    step(w);
  }
  assert.deepEqual([...seen].sort((a, b) => a - b), loads, 'every load comes up');
}
// On your own: the police at the first shot, the guards, and the money once they lose you.
{
  const { w, p } = scene(), c = trucks(w)[0], cash = p.cash;
  assert(!p.pursuit);
  put(p, c, 0, 30);
  shoot(w, c, p, 0.02);
  assert(p.pursuit && p.pursuit.want >= 3, 'the police come at once');
  stop(w, p, c);
  assert.equal(guards(w).length, 2);
  put(p, c, 0, 14);
  // Nobody else shoots in this scene.
  w.cars = w.cars.filter((o) => !o.police);
  let drawn = 0;
  for (let i = 0; i < 300 && !p.damage && !p.fall; i++) {
    step(w);
    drawn = Math.max(drawn, guards(w).filter((n) => n.weapon).length);
  }
  assert.equal(drawn, 2, 'the guards draw');
  assert(p.damage || p.fall, 'and they hit');
  for (const key of ['fall', 'rescue', 'damage', 'hospitalUntil']) delete p[key];
  take(w, p, c);
  assert.equal(command(w, p, teleportKey({ x: 0, z: 0, floor: 'G' })), 'busy');
  step(w);
  assert(p.haul && p.cash === cash, 'not theirs yet');
  delete p.pursuit;
  put(p, { x: 0, z: 900 });
  step(w);
  assert(!p.haul);
  assert.equal(p.cash, cash + c.armored.load);
  assert.equal(p.heist.reward, c.armored.load);
}
// Two guards wherever it stops, next to a planted median too.
for (const [x, z, a, next] of [[-603.5, 60, -Math.PI / 2, 0], [200, -1.7, 0, 1], [-250, -1.7, 0, 1], [603.5, 90, Math.PI / 2, 2]]) {
  const { w, p } = scene(), c = trucks(w).find((o) => !o.north);
  for (const key of ['shift', 'due', 'arc', 'turnTo']) delete c[key];
  w.cars = w.cars.filter((o) => o === c || dist(o, { x, z }) > 40);
  Object.assign(c, { x, z, y: height(x, z), a, next, v: 0 });
  stop(w, p, c);
  assert.equal(guards(w).length, 2, [x, z].join());
}
// Arrested, in hospital or gone: the money is lost.
for (const how of ['arrest', 'hospital', 'leave']) {
  const { w, p } = scene(), c = trucks(w)[1], cash = p.cash;
  stop(w, p, c);
  take(w, p, c);
  if (how === 'arrest') p.arrest = { stage: 'ride', at: w.tick };
  if (how === 'hospital') p.hospitalUntil = w.tick + 300;
  if (how === 'leave') leave(w, p);
  else step(w);
  assert(!p.haul, how);
  assert(p.cash <= cash, how);
}
// The mission: the richest truck, the mark that follows it, the hideout and the pay.
{
  const { w, p } = scene();
  assert.equal(command(w, p, 'mission:armored'), 'needFirearm');
  p.owned.push('pistol');
  w.hour = 23;
  for (let i = 0; i < 30; i++) step(w);
  assert.equal(command(w, p, 'mission:armored'), 'armoredNight');
  w.hour = 10;
  for (let i = 0; i < 400; i++) step(w);
  const c = richest(w);
  assert.equal(command(w, p, 'mission:armored'), 'missionStarted');
  const job = p.job;
  assert.equal(job.target, c.id);
  for (let i = 0; i < 90; i++) step(w);
  assert(dist(job.goal, c) < 1, 'the mark follows the truck');
  stop(w, p, c);
  step(w);
  assert.equal(job.stage, 1);
  take(w, p, c);
  step(w);
  assert.equal(job.stage, 2);
  assert(dist(job.goal, hideout) < 1);
  put(p, hideout);
  step(w);
  assert(p.haul && p.job, 'not with the police behind');
  const cash = p.cash;
  delete p.pursuit;
  step(w);
  const pay = Math.round(c.armored.load * 1.1);
  assert.equal(p.job, null);
  assert.equal(p.cash, cash + pay);
  assert.equal(p.missionResult.reward, pay);
  assert.equal(command(w, p, 'mission:armored'), 'missionWait');
}
// It survives a save, and the truck of somebody else's robbery fails the mission.
{
  const { w, p } = scene();
  p.owned.push('pistol');
  assert.equal(command(w, p, 'mission:armored'), 'missionStarted');
  const saved = JSON.parse(JSON.stringify(w)), q = saved.players[p.id];
  restoreCrowd(saved);
  for (let i = 0; i < 60; i++) step(saved);
  assert(q.job && trucks(saved).length === armoredTrucks);
  const c = w.cars.find((o) => o.id === p.job.target);
  w.cars = w.cars.filter((o) => o !== c);
  step(w);
  assert.equal(p.job, null);
  assert.equal(p.missionResult.reward, 0);
}
for (const key of [missions.armored.title, ...missions.armored.steps.map((s) => s.task), 'grabCash', 'cashTaken', 'armoredNone', 'armoredNight', 'haulHeld', 'heistDone', 'armoredTruck'])
  assert.equal(strings[key]?.filter(Boolean).length, 3, key);
console.log('armored ok');
