import assert from 'node:assert/strict';
import {
  world,
  join,
  pose,
  action,
  command,
  driver,
  step,
  restoreCrowd,
  leave,
  move,
  fadeTicks,
} from '../../../page/game/hydratation-city/core.js';
import { missions, missionHours, remainingSeconds } from '../../../page/game/hydratation-city/missions.js';
import { fieldAt, fieldById } from '../../../page/game/hydratation-city/airfields.js';
import { dist } from '../../../page/game/hydratation-city/world.js';
import { aboard } from '../../../page/game/hydratation-city/aviation.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';

function scene() {
  const w = world(),
    p = join(w, 'local', 'Sol');
  return { w, p };
}
const at = (item, goal, dz = 0) => Object.assign(item, pose(goal.x, goal.z + dz, Math.PI));
function start(w, p, key) {
  assert.equal(command(w, p, 'mission:' + key), 'missionStarted');
  assert.equal(command(w, p, 'mission:transfer'), 'missionBusy');
  assert.equal(p.job.stage, 0);
  assert.equal(p.job.mission, key);
  assert.equal(p.cash, 0);
  return p.job;
}
function paid(w, p, job) {
  const { id, mission, reward } = job;
  assert.equal(p.job, null);
  assert.equal(p.cash, reward);
  assert.equal(p.receipts[id], reward);
  assert.equal(p.missionResult.reward, reward);
  assert.equal(remainingSeconds(p, mission), missionHours * 3600);
  assert.equal(command(w, p, 'mission:' + mission), 'missionWait');
  assert.equal(Object.keys(p.receipts).length, 1);
}
for (const spec of Object.values(missions)) {
  for (const key of [spec.title, ...spec.steps.map((s) => s.task)])
    assert.equal(strings[key].filter(Boolean).length, 3, key);
}
for (const key of ['transfer', 'haul', 'theft']) {
  const { w, p } = scene();
  const other = join(w, 'other', 'Lua');
  assert.equal(command(w, p, 'mission:constructor'), 'busy');
  const job = start(w, p, key);
  const car = w.cars.find((c) => c.id === job.car);
  assert.equal(car.type, missions[key].type);
  at(other, job.goal, 3);
  assert.equal(command(w, other, 'enter'), 'busy');
  at(other, { x: 0, z: 800 });
  // An owned or unrelated vehicle cannot advance or finish the mission.
  const wrong = w.cars.find((c) => c.type === 'model3' && !c.ai && c.id !== job.car);
  wrong.owner = p.id;
  at(p, wrong, -3);
  assert.equal(command(w, p, 'enter'), 'ok');
  assert.equal(job.stage, 0);
  assert.equal(command(w, p, 'leaveCar'), 'busy');
  assert.equal(command(w, p, 'exit'), 'ok');
  at(p, job.goal, -3);
  assert.equal(action(w, p), key === 'theft' ? 'steal' : 'enter');
  assert.equal(command(w, p, 'use'), 'ok');
  assert(!p.pursuit);
  if (key === 'theft') assert.equal(car.theft.knownAt, w.tick + 1800);
  assert.equal(driver(w, p), car);
  assert.equal(job.stage, 1);
  assert.equal(command(w, p, 'leaveCar'), 'busy');
  if (key === 'haul') {
    at(car, missions.haul.steps[2]);
    assert.equal(command(w, p, 'leaveTruck'), 'busy');
    at(car, job.goal);
    assert.equal(action(w, p), 'loadGoods');
    assert.equal(command(w, p, 'use'), 'goodsLoaded');
    assert.equal(job.stage, 2);
    assert.equal(p.cash, 0);
    assert.equal(command(w, p, 'loadGoods'), 'busy');
    assert.equal(command(w, p, 'exit'), 'ok');
    assert.equal(command(w, p, 'enter'), 'ok');
    assert.equal(job.stage, 2);
  }
  const handoff = job.goal.task;
  at(car, job.goal);
  car.v = 0.5;
  assert.equal(command(w, p, handoff), 'busy');
  car.v = 0;
  car.floor = 'R';
  assert.equal(command(w, p, handoff), 'busy');
  car.floor = 'G';
  assert.equal(command(w, p, 'finish'), 'busy');
  assert.equal(action(w, p), handoff);
  assert.equal(command(w, p, 'use'), 'ok');
  assert(!w.cars.includes(car) && !driver(w, p));
  assert.equal(command(w, p, handoff), 'busy');
  paid(w, p, job);
  const copy = JSON.parse(JSON.stringify(w));
  restoreCrowd(copy);
  restoreCrowd(copy);
  const player = copy.players.local;
  copy.hour = 2;
  assert.equal(command(copy, player, 'mission:' + key), 'missionWait');
  assert.equal(command(copy, player, 'mission:airlift'), 'missionStarted');
  assert.equal(command(copy, player, 'cancel'), 'ok');
  player.missionReady[key] = Date.now() - 1;
  assert.equal(command(copy, player, 'mission:' + key), 'missionStarted');
  assert.notEqual(player.job.id, job.id);
  leave(copy, player);
  assert(!copy.cars.some((c) => c.loan === player.id));
  console.log('PASS', key, 'pickup, ordered stops, exact vehicle, payout, cooldown and reload');
}
{
  const { w, p } = scene();
  assert.equal(command(w, p, 'mission:target'), 'needFirearm');
  p.owned.push('sniper');
  const job = start(w, p, 'target');
  at(p, job.goal, 8);
  p.a = -Math.PI / 2;
  assert.equal(command(w, p, 'draw-sniper'), 'armed');
  step(w, { local: { brake: -1 } });
  paid(w, p, job);
  // The body stays for a while.
  w.tick += 151;
  step(w);
  assert(w.people.some((n) => n.contract));
  w.tick += 151 * 30;
  step(w);
  w.tick += fadeTicks;
  step(w);
  assert(!w.people.some((n) => n.contract));
  assert(!w.replacements?.some(({ person }) => person.contract));
  console.log('PASS targeted shot and no civilian replacement');
}
for (const byOther of [false, true]) {
  const { w, p } = scene();
  const other = join(w, 'other', 'Lua');
  p.owned.push('pistol');
  const job = start(w, p, 'target');
  if (byOther) {
    other.owned.push('sniper');
    at(other, job.goal, 8);
    other.a = -Math.PI / 2;
    command(w, other, 'draw-sniper');
    step(w, { other: { brake: -1 } });
  } else {
    w.people.find((n) => n.contract === job.id).fall = { fatal: true, tick: 0, a: 0 };
    step(w);
  }
  assert(!p.job && !p.cash && !other.cash && !p.missionReady);
  start(w, p, 'target');
  command(w, p, 'cancel');
  assert(!w.people.some((n) => n.contract && !n.fall));
}
{
  let { w, p } = scene();
  const other = join(w, 'other', 'Lua');
  const job = start(w, p, 'airlift');
  assert.equal(command(w, other, 'mission:airlift'), 'planeBusy');
  assert.equal(command(w, p, 'collectPlane'), 'busy');
  Object.assign(p, pose(job.goal.x - 3, job.goal.z));
  assert.equal(command(w, p, 'use'), 'boardedAircraft');
  assert.equal(command(w, p, 'returnAircraft'), 'busy');
  for (const field of ['duna', 'vale', 'mira']) {
    // Exercise actual takeoffs and touchdown physics, skipping cruise.
    const c = aboard(w, p);
    for (let i = 0; i < 600 && !c.airborne; i++) move(w, p, { go: 1, lift: 1 });
    assert(c.airborne && !p.hospitalUntil, field);
    assert.equal(command(w, p, 'cancel'), 'stop');
    assert.equal(command(w, p, p.job.goal.task), 'busy');
    const f = fieldById(field);
    const bay = field === 'mira' ? f.stands.plane : f.visitor;
    Object.assign(c, fieldAt(f, field === 'mira' ? -9 : -21, 190), {
      a: bay.a + Math.PI,
      y: f.y + 1,
      v: 23,
      vy: -1.8,
      pitch: -0.08,
    });
    for (let i = 0; i < 250 && !c.landed; i++) move(w, p, { lift: -1 });
    assert(c.landed && !p.hospitalUntil, field);
    assert.equal(command(w, p, p.job.goal.task), 'busy');
    for (let i = 0; i < 1200 && dist(c, bay) > 1; i++)
      move(w, p, { go: dist(c, bay) > 24 ? 1 : c.v > 3 ? -1 : 1 });
    for (let i = 0; i < 30; i++) move(w, p, { brake: true });
    assert(!p.hospitalUntil && dist(c, bay) < 6.5, 'Taxi at ' + field);
    assert.equal(action(w, p), p.job.goal.task);
    assert.equal(p.cash, 0);
    assert.equal(command(w, p, 'use'), { duna: 'mailLoaded', vale: 'mailDelivered', mira: 'ok' }[field]);
    if (field === 'duna') {
      w = structuredClone(w);
      restoreCrowd(w);
      restoreCrowd(w);
      p = w.players.local;
      assert.equal(p.job.stage, 2);
    }
  }
  paid(w, p, job);
  assert(!aboard(w, p) && !w.aircraft.some((c) => c.mission || c.renter));
  console.log('PASS three flights, cargo stops, reload, return and payment');
}

{
  const { w, p } = scene();
  const job = start(w, p, 'airlift');
  Object.assign(p, pose(job.goal.x - 3, job.goal.z));
  command(w, p, 'use');
  const plane = aboard(w, p);
  Object.assign(plane, fieldById('vale').visitor, { landed: true });
  assert.equal(action(w, p), 'resumeFlight');
  assert.equal(command(w, p, 'unloadMail'), 'busy');
  assert.equal(command(w, p, 'loadMail'), 'busy');
  assert.equal(command(w, p, 'use'), 'ok');
  assert(!plane.landed && p.job.stage === 1);
  assert.equal(command(w, p, 'cancel'), 'ok');
  assert(!p.missionReady && !p.cash && !p.job && !aboard(w, p));
  start(w, p, 'airlift');
  assert.equal(command(w, p, 'use'), 'boardedAircraft');
  const craft = aboard(w, p);
  Object.assign(craft, { airborne: true, vy: -15, y: craft.y + 0.1 });
  step(w);
  assert(p.hospitalUntil && !p.job && !p.missionReady);
  assert(!w.aircraft.some((c) => c.mission || c.renter));
  console.log('PASS unplanned landing, no out-of-order service, cancellation and crash');
}
