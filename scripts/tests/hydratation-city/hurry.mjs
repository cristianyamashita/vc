// "Go faster" and "drive calmly": what Noa changes, what she still respects, and how
// long it lasts.
import assert from 'node:assert/strict';
import { world, join, vehicle, step, command, pose } from '../../../page/game/hydratation-city/core.js';
import { createPilot } from '../../../page/game/hydratation-city/pilot.js';
import { createPair } from '../../../page/game/hydratation-city/duo.js';
import { cues } from '../../../page/game/hydratation-city/cues.js';
import { report, endPursuit } from '../../../page/game/hydratation-city/police.js';
import { dist, junctions, signalColor } from '../../../page/game/hydratation-city/world.js';

const rate = 30;
function ride(type, [x, z, a], goal, crowd = true) {
  const w = world(), p = join(w, 'local', 'Solo'), said = [], used = [], cam = {};
  w.hour = 12;
  const c = Object.assign(vehicle('mine', type, x, z, a), { driver: p.id });
  w.cars = crowd ? w.cars.filter((o) => dist(o, c) > 12) : [];
  if (!crowd) w.people = [];
  w.cars.push(c);
  Object.assign(p, pose(x, z, a));
  let pair;
  const pilot = createPilot((key) => {
    said.push(key);
    if (key === 'arrived') pair.arrived();
  }, (key) => (used.push(key), command(w, p, key)));
  pair = createPair(pilot, cam, (key) => said.push(key));
  assert(pair.start(w, p, goal));
  const log = { city: 0, deck: 0, red: 0, hits: 0 };
  let last;
  function run(seconds, until = () => false) {
    for (let i = 0; i < seconds * rate; i++) {
      const from = { x: c.x, z: c.z };
      step(w, { local: pilot.controls(w, c, {}, 1 / rate) });
      pair.tick(w, p, true, false);
      if (c.floor === 'G') log.city = Math.max(log.city, c.v * 3.6);
      else log.deck = Math.max(log.deck, c.v * 3.6);
      if (c.impact && c.impact.tick !== last) (last = c.impact.tick), log.hits++;
      const east = Math.abs(Math.cos(c.a)) > 0.92;
      if (c.floor === 'G' && c.v > 2 && (east || Math.abs(Math.sin(c.a)) > 0.92))
        for (const j of junctions) {
          const ahead = (q) => (j.x - q.x) * Math.cos(c.a) + (j.z - q.z) * Math.sin(c.a);
          if (Math.abs(east ? j.z - c.z : j.x - c.x) < 12 && ahead(from) > 7 && ahead(c) <= 7 && signalColor(w.tick, j.group, east) === 'red') log.red++;
        }
      if (until()) return (i + 1) / rate;
    }
  }
  return { w, p, c, pilot, pair, cam, said, used, log, run };
}
{
  // Asked on the way, faster at once, and calm again when asked.
  const t = ride('car', [-1540, 3, 0], { x: 1540, z: 3, floor: 'G' }, false), { c, pilot, pair, said, used } = t;
  pilot.prefer(true, c);
  t.run(12);
  assert(t.log.city > 38 && t.log.city < 48, 'calm ' + t.log.city);
  assert(pair.hurry(true) && pair.brisk && pilot.brisk && c.fast);
  assert(said.at(-1) === 'duoHurry' && used.at(-1) === 'fast');
  assert(t.run(25, () => c.v * 3.6 > 68), 'never faster than ' + t.log.city);
  t.run(20);
  assert(t.log.city < 76, 'still a city ' + t.log.city);
  assert(pair.hurry(false) && !pair.brisk && !pilot.brisk && !c.fast && said.at(-1) === 'duoEasy');
  t.run(5);
  assert(c.v * 3.6 < 48, 'calm again ' + c.v * 3.6);
  // Another destination keeps the pace, the end of the ride does not.
  pair.hurry(true);
  assert(pair.start(t.w, t.p, { x: 900, z: 197, floor: 'G' }) && pair.brisk && pilot.brisk);
  pilot.cancel();
  assert(pair.start(t.w, t.p, { x: 1100, z: 3, floor: 'G' }) && pilot.brisk, 'also through the map');
  pair.stop();
  assert(!pair.brisk && !pilot.brisk && !pair.hurry(true));
  assert(pair.start(t.w, t.p, { x: 900, z: 3, floor: 'G' }) && !pilot.brisk);
  pair.stop();
  assert(pair.start(t.w, t.p) && !pair.hurry(true), 'nothing to hurry while the player drives');
  console.log('PASS faster and calm on the way, another destination, and a new ride');
}
{
  // In a chase there is nothing to add. Afterwards she is as fast as she was asked to be.
  const t = ride('suv', [-1597, -907, 0], { x: 1200, z: 900, floor: 'G' }, false), { w, p, c, pilot, pair, said } = t;
  t.run(3);
  pair.hurry(true);
  report(w, p, p);
  t.run(1);
  assert(pilot.fleeing && !pair.hurry(false) && said.at(-1) === 'duoFlatOut' && pair.brisk);
  endPursuit(w, p);
  t.run(1);
  assert(!pilot.fleeing && pilot.active && pilot.brisk && c.fast);
  console.log('PASS a chase in the middle of it');
}
{
  // Her own warning about the speed is for the player at the wheel.
  const { w, p, c } = ride('ferrari', [-240, 3, 0], { x: 700, z: 3, floor: 'G' }, false);
  for (const steers of [false, true]) {
    const listen = cues(), env = { steers, guide: { way: 'car', who: 'noa' }, tour: { met: true, done: [] }, welcomed: true, events: [] };
    c.v = 30;
    listen(w, p, env);
    w.tick++;
    c.v = 40;
    assert.equal(listen(w, p, env).some((o) => o.key === 'slow'), !steers);
  }
  console.log('PASS she does not tell herself to slow down');
}
{
  // Up on an expressway, around whoever is slower.
  const t = ride('ferrari', [-1003, 540, -Math.PI / 2], { x: 600, z: -390, floor: 'I' });
  t.pair.hurry(true);
  assert(t.run(120, () => t.log.deck > 160), 'expressway ' + t.log.deck);
  t.run(6);
  assert(t.log.deck < 178 && !t.log.hits && t.pilot.active, JSON.stringify(t.log));
  console.log('PASS expressway at', Math.round(t.log.deck), 'km/h');
}
{
  // In the traffic of the city: there earlier, no red lights, no scrapes.
  const [calm, fast] = [false, true].map((brisk) => {
    const t = ride('mustang', [1292, -1002.9, 0], { x: 1397.1, z: -440.2, floor: 'G' });
    if (brisk) t.pair.hurry(true);
    const seconds = t.run(300, () => !t.pilot.active);
    assert(seconds && t.said.includes('arrived') && !t.p.pursuit && !t.c.wreck, brisk + JSON.stringify([seconds, t.said, t.log]));
    return { seconds, ...t.log };
  });
  assert(fast.seconds < calm.seconds * 0.8, JSON.stringify([calm, fast]));
  assert(!fast.red && !fast.hits && fast.city < 76, JSON.stringify(fast));
  console.log('PASS there in', Math.round(fast.seconds), 's instead of', Math.round(calm.seconds), 's, city at most', Math.round(fast.city), 'km/h');
}
{
  // One car left in her lane and another one beside it, further on.
  const t = ride('opala', [-560, 197.1, 0], { x: 300, z: 197.1, floor: 'G' }, false), { w, c, pilot, pair, log } = t;
  pair.hurry(true);
  for (const [id, x, z] of [['lane', -440, 197.1], ['kerb', -390, 193.6]]) w.cars.push(Object.assign(vehicle(id, 'car', x, z, 0), { v: 0 }));
  assert(t.run(60, () => c.x > -340), 'stuck at ' + [c.x, c.z, log.hits]);
  assert(!log.hits && pilot.active);
  console.log('PASS past two cars that were left on the street');
}
