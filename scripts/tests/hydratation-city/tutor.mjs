import assert from 'node:assert/strict';
import { world, join, command, action, move, step, dt, driver, occupiedCar } from '../../../page/game/hydratation-city/core.js';
import { addresses, atLift, liftPose, visit, visitPose } from '../../../page/game/hydratation-city/addresses.js';
import { clearStep, walkers } from '../../../page/game/hydratation-city/contacts.js';
import { elevatorRide } from '../../../page/game/hydratation-city/elevators.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';
import { beach, marinas } from '../../../page/game/hydratation-city/harbor.js';
import { companion, tutors, wayOf } from '../../../page/game/hydratation-city/tutor.js';
import { alreadyDone, available, costOf, groups, phaseOf, targetOf, taskById, tasks, watcher, working } from '../../../page/game/hydratation-city/tutor-tasks.js';
import { fits } from '../../../page/game/hydratation-city/clothing.js';
import { wearsCut } from '../../../page/game/hydratation-city/barber.js';
import { bodyOf, validCharacter } from '../../../page/game/hydratation-city/character.js';
import { cafe, dist, height, home, random, truckCompany } from '../../../page/game/hydratation-city/world.js';
import { lifts } from '../../../page/game/hydratation-city/yuki.js';

// The list: every activity has a name, an explanation and a group in the three
// languages, and every menu entry that a sentence mentions exists.
assert.equal(new Set(tasks.map((task) => task.id)).size, tasks.length);
assert(tasks.length > 60);
const controls = ['move', 'run', 'use', 'seat', 'jump', 'up', 'down', 'map', 'bag', 'menu', 'city', 'jobs', 'drone', 'parking', 'pilot', 'radio', 'rooms', 'chat', 'photo', 'replay', 'place', 'n', 'cost', 'cash', 'name'];
for (const key of [...groups.map((g) => 'tour_' + g), ...tasks.flatMap(({ id }) => ['do_' + id, 'how_' + id])])
  assert(strings[key]?.length === 3 && strings[key].every(Boolean), key);
for (const [key, texts] of Object.entries(strings).filter(([key]) => /^(do_|how_|tour|tutor)/.test(key))) {
  assert.equal(texts.length, 3, key);
  const parts = texts.map((text) => [...text.matchAll(/\{(=?)(\w+)\}/g)].map(([, own, name]) => {
    assert(own ? strings[name] : controls.includes(name), `${key}: ${name}`);
    return own + name;
  }));
  assert(texts.every((text) => text.length < (key === 'tutorHelp' ? 500 : 150)), key + ' is short enough for the card');
  assert.deepEqual([...parts[1]].sort(), [...parts[0]].sort(), key);
}
for (const group of groups) assert(tasks.filter((task) => task.group === group).length <= 17, group + ' fits the keys');
assert(!available(false).some((task) => task.room) && !available(true).some((task) => task.solo));
for (const { hair, clothes } of Object.values(tutors)) {
  assert(validCharacter(hair.me) && wearsCut(bodyOf(hair), hair.style));
  for (const part of Object.values(clothes)) if (!Array.isArray(part)) assert(fits(bodyOf(hair), part.style) && /^#[\da-f]{6}$/.test(part.color));
}

const fresh = () => {
  const w = world();
  return { w, p: join(w, 'local', 'Solo') };
};
{
  const { w, p } = fresh();
  for (const task of tasks) {
    const at = targetOf(task, w, p);
    assert(at === null || (Number.isFinite(at.x) && Number.isFinite(at.z) && strings[at.label]), task.id);
    assert(costOf(task, p) >= 0 && ['', 1, 2, 'Job'].includes(phaseOf(task, w, p)));
    const phase = phaseOf(task, w, p);
    assert(!phase || strings['how_' + task.id + phase], task.id + phase);
  }
  assert.deepEqual(alreadyDone(p), []);
}
console.log('PASS', tasks.length, 'activities with texts, places and prices');

// Going along on foot. Whatever the player does, the tutor stays close, on the
// ground and out of walls, cars and people, and does not shake.
function together(w, p, tutor, ticks, control, { whole = false, name } = {}) {
  let far = 0, jumps = 0, shakes = 0, worst = 0, away = 0, touching = 0;
  let last = { ...tutor }, turn = 0;
  for (let i = 0; i < ticks; i++) {
    const input = control(i) ?? {};
    if (whole) step(w, { local: input });
    else {
      w.tick++;
      move(w, p, input);
    }
    tutor.step(w, p, dt);
    if (tutor.way !== 'foot') {
      away++;
      last = { ...tutor };
      continue;
    }
    const d = dist(p, tutor);
    worst = Math.max(worst, d);
    if (d > 5) far++;
    if (d < 0.6) touching++;
    const moved = dist(last, tutor);
    if (last.way === 'foot' && moved > 1.2 && !elevatorRide(w, p)) jumps++;
    const heading = moved > 0.02 ? Math.atan2(tutor.z - last.z, tutor.x - last.x) : null;
    if (heading !== null && turn !== null && Math.cos(heading - turn) < -0.5) shakes++;
    turn = heading;
    assert([tutor.x, tutor.y, tutor.z, tutor.a, tutor.v].every(Number.isFinite));
    if (tutor.floor === 'G') assert(Math.abs(tutor.y - height(tutor.x, tutor.z)) < 0.3, name + ' stands on the ground');
    last = { ...tutor };
  }
  return { far: far / ticks, jumps, shakes, worst, away, touching: touching / ticks };
}
const show = (name, r) => console.log('PASS', name, Object.entries(r).map(([k, v]) => k + ' ' + (Number.isInteger(v) ? v : v.toFixed(3))).join(' · '));
{
  const { w, p } = fresh(), tutor = companion();
  const rng = random(5);
  let turn = 0;
  const r = together(w, p, tutor, 2700, (i) => {
    if (i % 45 === 0) turn = rng() < 0.45 ? rng() * 2 - 1 : 0;
    const phase = Math.floor(i / 300) % 6;
    return { go: phase === 5 ? 0 : 1, run: phase % 2 === 1, turn: turn * (phase === 5 ? 0 : 0.6), jump: i % 200 === 0 ? 1 : 0 };
  }, { whole: true, name: 'street' });
  assert(r.far < 0.06 && r.jumps <= 4 && r.shakes < 30 && r.touching < 0.02, JSON.stringify(r));
  show('a minute and a half in the street with traffic', r);
}
for (const [gear, input] of [['roller', { go: 1, run: true }], ['roller', { go: 1 }]]) {
  const { w, p } = fresh(), tutor = companion();
  Object.assign(p, { x: 400, z: 806.4 - 13, a: 0 });
  assert.equal(command(w, p, gear), 'ok');
  const r = together(w, p, tutor, 1500, (i) => ({ ...input, turn: i % 200 < 20 ? 0.4 : i % 200 < 40 ? -0.4 : 0 }), { name: gear });
  assert.equal(tutor.gear, gear);
  assert(r.far < 0.12 && r.touching < 0.03, JSON.stringify(r));
  show('on ' + gear, r);
}
// Standing still: no movement at all, and nobody between the camera and the player
{
  const { w, p } = fresh(), tutor = companion();
  together(w, p, tutor, 200, () => ({}));
  const spot = { x: tutor.x, z: tutor.z };
  together(w, p, tutor, 200, (i) => ({ turn: i < 100 ? 1 : 0 }));
  const angle = Math.atan2(tutor.z - p.z, tutor.x - p.x) - p.a - Math.PI;
  assert(Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle))) > 0.4, 'not behind the player');
  const rest = { x: tutor.x, z: tutor.z };
  together(w, p, tutor, 300, () => ({}));
  assert.deepEqual({ x: tutor.x, z: tutor.z }, rest);
  assert(dist(spot, p) < 3);
  const facing = Math.atan2(p.z - tutor.z, p.x - tutor.x) - tutor.a;
  assert(Math.cos(facing) > 0.9, 'looks at the player');
}
console.log('PASS standing and turning');

// Buildings: through the door, up the stairs' floor by the elevator and out again
for (const a of [addresses.find((o) => o.levels === 41), addresses.find((o) => o.brand != null && o.levels >= 4)]) {
  const { w, p } = fresh(), tutor = companion();
  Object.assign(p, { x: a.x + a.nx * 1.2, z: a.z + a.nz * 1.2, a: 0, floor: 'G', y: height(a.x + a.nx, a.z + a.nz) });
  tutor.step(w, p, dt);
  assert.equal(action(w, p), 'enterBuilding');
  assert.equal(command(w, p, 'use'), 'ok');
  for (let i = 0; i < 30; i++) (w.tick++, tutor.step(w, p, dt));
  assert.equal(tutor.floor, p.floor);
  assert(dist(tutor, p) < 4);
  Object.assign(p, liftPose(a, 0), { v: 0 });
  for (let i = 0; i < 40; i++) (w.tick++, tutor.step(w, p, dt));
  assert.equal(command(w, p, 'elevator:' + (a.levels - 1)), 'ok');
  for (let i = 0; i < 260 && elevatorRide(w, p); i++) {
    w.tick++;
    move(w, p, {});
    tutor.step(w, p, dt);
    if (!elevatorRide(w, p)) break;
    assert.equal(atLift(visit(tutor.floor), tutor), 'cabin');
    assert.equal(tutor.floor, p.floor);
    assert(dist(tutor, p) > 0.35 && dist(tutor, p) < 1.2);
  }
  assert.equal(visit(p.floor).level, a.levels - 1);
  const r = together(w, p, tutor, 160, () => ({ go: 1 }), { name: 'top floor' });
  assert.equal(tutor.floor, p.floor);
  assert(r.worst < 6);
  Object.assign(p, visitPose(a, 0), { v: 0 });
  for (let i = 0; i < 5; i++) (w.tick++, tutor.step(w, p, dt));
  assert.equal(command(w, p, 'leaveBuilding'), 'ok');
  for (let i = 0; i < 40; i++) (w.tick++, tutor.step(w, p, dt));
  assert.equal(tutor.floor, 'G');
  assert(dist(tutor, p) < 4);
}
console.log('PASS inside buildings and elevators');

// Every way of getting around
{
  const { w, p } = fresh(), tutor = companion();
  const drive = (type) => {
    const c = w.cars.find((o) => o.type === type && !o.driver && !o.police && !o.exhibit && !o.carrier && (!o.ai || type === 'bus'));
    assert(c, type);
    Object.assign(c, { ai: false, driver: p.id, v: 0 });
    Object.assign(p, { x: c.x, z: c.z, y: c.y, floor: c.floor });
    const way = wayOf(w, p);
    tutor.step(w, p, dt);
    delete c.driver;
    return way;
  };
  assert.equal(drive('car'), 'car');
  assert.equal(drive('moto'), 'pillion');
  assert.equal(drive('flatbed'), 'away');
  Object.assign(p, { x: marinas[0].x, z: marinas[0].z, floor: 'G', cash: 1000, wanted: 0 });
  p.y = height(p.x, p.z);
  tutor.step(w, p, dt);
  assert.equal(tutor.way, 'foot');
  assert.equal(command(w, p, 'jet'), 'ok');
  assert.equal(wayOf(w, p), 'boat');
}
{
  const { w, p } = fresh(), tutor = companion(), { base } = lifts[0];
  Object.assign(p, { x: base.x, z: base.z, y: height(base.x, base.z), floor: 'G' });
  for (let i = 0; i < 20; i++) (w.tick++, tutor.step(w, p, dt));
  assert.equal(command(w, p, 'takeLift'), 'ok');
  let rode = 0;
  for (let i = 0; i < 4000 && w.liftRides[p.lot]; i++) {
    w.tick++;
    move(w, p, {});
    tutor.step(w, p, dt);
    if (tutor.way === 'lift') {
      rode++;
      assert(Math.abs(tutor.y - p.y) < 1e-9 && Math.abs(dist(tutor, p) - 0.55) < 1e-9);
    }
  }
  assert(rode > 100);
  for (let i = 0; i < 30; i++) (w.tick++, tutor.step(w, p, dt));
  assert.equal(tutor.way, 'foot');
  assert.equal(command(w, p, 'skis'), 'chooseRun');
  assert.equal(command(w, p, 'run1'), 'ok');
  const r = together(w, p, tutor, 900, () => ({ go: 1 }), { name: 'skis' });
  assert.equal(tutor.gear, 'skis');
  assert(r.far < 0.3, JSON.stringify(r));
  show('down the piste', r);
}
console.log('PASS car, motorcycle, boat, lift and skis');

// Ticks. The world is played with its own commands.
{
  const { w, p } = fresh(), watch = watcher(), done = new Set();
  const seen = new Set();
  const look = () => {
    const ids = watch(w, p, seen, false);
    seen.clear();
    for (const id of ids) done.add(id);
    return ids;
  };
  const say = (key) => {
    const result = command(w, p, key);
    seen.add(result);
    return result;
  };
  const go = (x, z, floor = 'G') => Object.assign(p, { x, z, floor, y: height(x, z), v: 0 });
  const run = (ticks, input = {}) => {
    for (let i = 0; i < ticks; i++) {
      step(w, { local: input });
      if (i % 3 === 0) look();
    }
    look();
  };
  assert.deepEqual(look(), []);
  run(60);
  assert.equal(done.size, 0, 'nothing is done by standing still');
  run(330, { go: 1 });
  assert(done.has('walk') && done.size === 1, [...done]);
  run(3, { jump: 1 });
  run(40);
  assert(done.has('jump'));
  assert.equal(say('wave'), 'ok');
  look();
  assert(done.has('gesture'));
  run(90);
  assert.equal(say('roller'), 'ok');
  run(240, { go: 1 });
  assert(done.has('roller'));
  assert.equal(say('roller'), 'ok');
  // The café lends a car: the delivery is the first money.
  go(cafe.x, cafe.z);
  w.doors = true;
  assert.equal(action(w, p), 'order');
  assert.equal(say('car'), 'pickup');
  look();
  assert(working(taskById('delivery'), p) && !done.has('delivery'));
  const loan = w.cars.find((c) => c.id === p.job.car);
  go(loan.x, loan.z + 2.4);
  assert.equal(say('use'), 'ok');
  look();
  assert(done.has('drive'));
  for (let i = 0; i < 4 && p.job; i++) {
    Object.assign(loan, { x: p.job.goal.x, z: p.job.goal.z, y: height(p.job.goal.x, p.job.goal.z), floor: 'G', v: 0 });
    Object.assign(p, { x: loan.x, z: loan.z });
    if (action(w, p) === 'loadFood' || action(w, p) === 'finish') say('use');
    run(2);
  }
  assert(done.has('delivery'), 'paid for the food');
  assert(p.cash >= 600);
  p.cash = 40000;
  // Shops
  const { barber, clothingStore, dealer } = await import('../../../page/game/hydratation-city/world.js');
  go(barber.x, barber.z);
  assert.equal(action(w, p), 'barber');
  assert.equal(say('hair:fringe:251c1a'), 'hairDone');
  look();
  assert(done.has('barber'));
  go(clothingStore.x, clothingStore.z);
  const { clothingOrder } = await import('../../../page/game/hydratation-city/clothing.js');
  assert.equal(say(clothingOrder({ ...p.clothes, top: { style: 'polo', color: '#a93635' } })), 'clothingDone');
  look();
  assert(done.has('clothes'));
  w.hour = 12;
  go(dealer.x, dealer.z);
  assert.equal(say('buy-car'), 'purchased');
  look();
  assert(done.has('dealer'));
  // Into a building and up the elevator
  const a = addresses.find((o) => o.levels > 5 && o.brand != null);
  go(a.x + a.nx * 1.2, a.z + a.nz * 1.2);
  assert.equal(say('use'), 'ok');
  look();
  assert(done.has('building') && !done.has('elevator'));
  assert.equal(phaseOf(taskById('elevator'), w, p), 1);
  assert.equal(targetOf(taskById('elevator'), w, p), null);
  Object.assign(p, liftPose(a, 0), { v: 0 });
  assert.equal(say('elevator:2'), 'ok');
  look();
  assert(done.has('elevator'));
  run(200);
  // The sea
  go(beach.x, beach.z);
  look();
  assert(done.has('beach'));
  assert.equal(say('jet'), 'ok');
  run(150, { go: 1 });
  assert(done.has('jet') && !done.has('speedboat'));
  say('reset');
  look();
  // The rest stays open.
  for (const id of ['speedboat', 'island', 'treasure', 'taxi', 'mission', 'medic', 'lap', 'fly', 'land', 'ticket', 'escape', 'gun', 'property'])
    assert(!done.has(id), id);
  show('ticks while playing', { done: done.size });
}
// A saved game that already has a house and a board starts with their ticks.
{
  const { p } = fresh();
  Object.assign(p, { deeds: [{ id: 'a9.2' }], owned: ['skate', 'pistol'], loot: ['farol'], found: ['farol'] });
  assert.deepEqual(alreadyDone(p).sort(), ['gun', 'island', 'property', 'skate', 'treasure']);
}
console.log('PASS checklist');
