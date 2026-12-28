// How Noa drives: calmly on an ordinary trip, and for her life in a pursuit.
import assert from 'node:assert/strict';
import { world, join, vehicle, step, command, pose } from '../../../page/game/hydratation-city/core.js';
import { createPilot } from '../../../page/game/hydratation-city/pilot.js';
import { createPair } from '../../../page/game/hydratation-city/duo.js';
import { report } from '../../../page/game/hydratation-city/police.js';
import { pilotRoute, haven } from '../../../page/game/hydratation-city/pilot-route.js';
import { dist } from '../../../page/game/hydratation-city/world.js';

const rate = 30;
function trip(type, [x, z, a], goal, mods) {
  const w = world(), p = join(w, 'local', 'Solo'), said = [], cam = {}, used = [];
  w.hour = 12;
  const c = Object.assign(vehicle('mine', type, x, z, a), { driver: p.id, mods });
  w.cars = w.cars.filter((o) => dist(o, c) > 12);
  w.cars.push(c);
  Object.assign(p, pose(x, z, a));
  let pair;
  const pilot = createPilot((key) => {
    said.push(key);
    if (key === 'arrived') pair.arrived();
  }, (key) => {
    used.push(key);
    return command(w, p, key);
  });
  pair = createPair(pilot, cam, (key) => said.push(key));
  for (let i = 0; i < rate; i++) step(w, { local: {} });
  assert(pair.start(w, p, goal));
  const log = { top: 0, hits: 0, still: 0, jump: 0 };
  let last;
  function run(seconds, until) {
    let run = 0;
    for (let i = 0; i < seconds * rate; i++) {
      const before = { x: c.x, z: c.z, v: c.v };
      step(w, { local: pilot.controls(w, c, {}, 1 / rate) });
      pair.tick(w, p, true, false);
      log.top = Math.max(log.top, c.v * 3.6);
      // Never further than its own speed takes it.
      log.jump = Math.max(log.jump, dist(before, c) - (Math.max(Math.abs(before.v), Math.abs(c.v)) / rate) * 1.2);
      run = Math.abs(c.v) < 1 ? run + 1 : 0;
      log.still = Math.max(log.still, run / rate);
      if (c.impact && c.impact.tick !== last) (last = c.impact.tick), log.hits++, process.env.TRACE && console.log(type, i / rate, JSON.stringify(c.impact), c.floor, Math.round(c.x), Math.round(c.z), Math.round(c.v * 3.6));
      if (until()) return i / rate;
    }
  }
  return { w, p, c, pilot, pair, cam, said, used, log, run };
}
const spots = { west: [-1597, -907, 0], bank: [-1080, 797, Math.PI], north: [300, -1003, 0] };
{
  // Red lights, city speeds, and no more than 110 km/h on an expressway.
  const t = trip('ferrari', [-1003, 540, -Math.PI / 2], { x: 600, z: -390, floor: 'I' });
  let city = 0, highway = 0;
  t.run(240, () => {
    if (t.c.floor === 'G') city = Math.max(city, t.c.v * 3.6);
    else if (t.c.floor === 'I' || t.c.floor === 'II') highway = Math.max(highway, t.c.v * 3.6);
    return !t.pilot.active;
  });
  assert(!t.pilot.fleeing && !t.log.hits, JSON.stringify(t.log));
  assert(city < 60 && highway > 90 && highway < 118, 'city ' + city + ' expressway ' + highway);
  console.log('PASS an ordinary trip: city at most', Math.round(city), 'km/h, expressway', Math.round(highway));
}
{
  // Anywhere without police, then the nearest kerb, where the player takes the wheel.
  const lost = [];
  for (const [type, start, streets] of [['suv', 'west', false], ['car', 'west', true]]) {
    const t = trip(type, spots[start], { x: 1200, z: 900, floor: 'G' }), { w, p, c, pilot, pair, said } = t;
    pilot.prefer(streets, c);
    assert(!pair.start(w, p, 'away') && !pair.active, 'nobody follows them');
    report(w, p, p);
    assert(pair.start(w, p, 'away') && pilot.fleeing && pilot.aimless && t.cam.ride && !t.cam.gunner);
    let up = 0;
    const seconds = t.run(120, () => ((up += c.floor !== 'G'), !p.pursuit || p.arrest));
    assert(seconds && !p.arrest && !c.wreck && pilot.active && !pilot.fleeing, type + JSON.stringify([seconds, said]));
    if (streets) assert.equal(up, 0, 'up on an expressway');
    assert.deepEqual([p.noa.escapes, p.noa.trips], [1, 0]);
    // She looks for a kerb while she drives on, also if the player changes their mind.
    if (!streets) {
      assert(!pilot.parking);
      pilot.prefer(true, c);
      assert(t.run(4, () => pilot.parking) !== undefined && pilot.route.at(-1).floor === 'G');
    }
    // Chased again before she stops, she is off once more.
    if (streets) {
      report(w, p, p);
      t.run(1, () => pilot.fleeing);
      assert(pilot.fleeing && pilot.aimless);
      assert(t.run(120, () => !p.pursuit || p.arrest) && !p.arrest);
    }
    assert(t.run(150, () => !pilot.active), type + ' never stopped');
    t.run(0.1, () => false);
    assert(Math.abs(c.v) < 0.2 && c.floor === 'G' && !pair.active && !t.cam.ride && !pilot.aimless);
    assert(said.at(-1) === 'duoParked' && !said.includes('arrived') && p.noa.trips === 0, said.join());
    lost.push(type + ' ' + Math.round(seconds) + ' s');
  }
  console.log('PASS away with no destination, then the kerb:', lost.join(', '));
}
for (const [type, start, mods] of [['car', 'west'], ['suv', 'north'], ['ferrari', 'bank', { nitro: true }], ['gtr', 'west', { turbo: true, nitro: true }]]) {
  const t = trip(type, spots[start], { x: 1200, z: 900, floor: 'G' }, mods), { w, p, c, pilot } = t;
  report(w, p, p);
  const seconds = t.run(200, () => !p.pursuit || p.arrest);
  assert(seconds && !p.arrest && !c.wreck, type + ' did not get away: ' + JSON.stringify([seconds, p.pursuit?.nearest, t.log]));
  assert(t.log.top > 120 && t.log.still < 4 && t.log.jump < 0.6, JSON.stringify(t.log));
  assert(t.said.includes('duoFlee') && t.said.includes('duoEscaped') && t.used.includes('fast'));
  if (mods?.nitro) assert(t.used.includes('boost'), 'the nitro was never used');
  assert.equal(p.noa.escapes, 1);
  // Nobody follows any more: the destination again, at an ordinary pace.
  t.run(4, () => false);
  assert(!pilot.fleeing && pilot.active && pilot.target.x === 1200 && !p.pursuit);
  t.run(12, () => c.v * 3.6 < 118);
  assert(c.v * 3.6 < 118);
  assert(!c.mods?.autopilot);
  console.log('PASS escape in a', type, 'from', start, 'in', Math.round(seconds), 's, top', Math.round(t.log.top), 'km/h, scrapes', t.log.hits);
}
{
  // The street ahead is closed from wall to wall by lorries.
  const t = trip('car', [-240, 3, 0], { x: 700, z: 3, floor: 'G' }), { w, p, c, pilot } = t;
  report(w, p, p);
  w.cars = w.cars.filter((o) => o === c || dist(o, c) > 160 || o.police);
  for (let i = 0; i < 9; i++) w.cars.push(Object.assign(vehicle('wall' + i, 'boxTruck', -150, -16 + 4 * i, 0), { v: 0 }));
  const from = { x: c.x, z: c.z };
  t.run(45, () => p.arrest);
  assert(!p.arrest && pilot.active && dist(from, c) > 250, 'stuck behind the lorries: ' + JSON.stringify([c.x, c.z, t.log]));
  console.log('PASS another way around a closed street,', Math.round(dist(from, c)), 'm further');
}
{
  // Planning keeps away from the patrols and fits into a frame.
  const c = { x: -240, z: 3, a: 0, floor: 'G' }, patrol = { x: -100, y: 0, z: 0, r: 110, cost: 900 };
  const goal = { x: 700, z: 3, floor: 'G' }, near = (line) => Math.min(...line.flatMap((q, i) => {
    const n = line[i + 1];
    return n ? Array.from({ length: 9 }, (_, k) => dist(patrol, { x: q.x + ((n.x - q.x) * k) / 8, z: q.z + ((n.z - q.z) * k) / 8 })) : [];
  }));
  assert(near(pilotRoute(c, goal, true)) < 20);
  assert(near(pilotRoute(c, goal, true, { avoid: [patrol] })) > 70);
  const h = haven(c, [{ x: 400, z: 0 }]);
  assert(h.floor !== 'G' && pilotRoute(c, h, true, { avoid: [] }).at(-1).floor === h.floor);
  let slowest = 0;
  for (let i = 0; i < 12; i++) {
    const start = performance.now();
    pilotRoute(c, haven(c, [patrol], true, i), true, { avoid: [patrol] });
    if (i > 2) slowest = Math.max(slowest, performance.now() - start);
  }
  assert(slowest < 60, slowest + ' ms');
  console.log('PASS routes away from the patrols, slowest', slowest.toFixed(1), 'ms');
}
