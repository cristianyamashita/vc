// "Avoid expressways": the GPS, the autopilot and Noa stay on the streets, except for
// what no street reaches, and somebody who is already up there leaves at the next exit.
import assert from 'node:assert/strict';
import { createPilot } from '../../../page/game/hydratation-city/pilot.js';
import { createDrill } from '../../../page/game/hydratation-city/drill.js';
import { createPair } from '../../../page/game/hydratation-city/duo.js';
import { haven, pilotRoute } from '../../../page/game/hydratation-city/pilot-route.js';
import { airfields } from '../../../page/game/hydratation-city/airfields.js';
import { clubs } from '../../../page/game/hydratation-city/clubs.js';
import { command, join, move, pose, step, vehicle, world } from '../../../page/game/hydratation-city/core.js';
import { accesses, dist, height, paths, point, route, streets } from '../../../page/game/hydratation-city/world.js';

const raised = (line) => line.reduce((sum, q, i) => sum + (i && q.floor !== 'G' && line[i - 1].floor !== 'G' ? dist(q, line[i - 1]) : 0), 0);
const length = (line) => line.reduce((sum, q, i) => sum + (i ? dist(q, line[i - 1]) : 0), 0);
let seed = 7;
const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// Anywhere along a street of the city. The two avenues that leave it have no side
// street to turn back.
const city = streets.filter(([a, b]) => Math.max(Math.abs(a.x), Math.abs(b.x)) <= 1600);
const corner = () => {
  const [a, b] = city[Math.floor(dice() * city.length)], k = 0.2 + 0.6 * dice();
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, y: 0, a: Math.atan2(b.z - a.z, b.x - a.x), floor: 'G' };
};

{
  let used = 0, longer = 0, n = 0;
  for (let i = 0; i < 60; i++) {
    const a = corner(), b = corner();
    if (dist(a, b) < 900) continue;
    const usual = pilotRoute(a, b), low = pilotRoute(a, b, false, undefined, true);
    assert(!!usual === !!low, 'a way there ' + i);
    if (!low) continue;
    n++;
    used += raised(usual) > 0;
    assert.equal(raised(low), 0, `on the streets ${i}: ${raised(low)} m`);
    longer = Math.max(longer, length(low) / Math.max(1, dist(a, b)));
  }
  assert(n > 40 && used > 12, `${n} trips, ${used} of them by expressway`);
  assert(longer < 2.4, 'no big detours ' + longer);
  console.log(`PASS ${n} trips by street, ${used} of them usually by expressway`);
}
{
  // Places outside the city and the entrances themselves can still be asked for.
  const from = { x: -240, z: 3, y: 0, a: 0, floor: 'G' };
  const far = [...airfields.map((f) => f.driveway ?? f), ...clubs.map((c) => c.door), accesses[0], accesses.at(-1)];
  for (const d of far) {
    const usual = pilotRoute(from, { floor: 'G', ...d }), low = pilotRoute(from, { floor: 'G', ...d }, false, undefined, true);
    assert(!!usual === !!low, 'reachable ' + (d.place ?? d.code));
    if (low) assert(raised(low) <= raised(usual) + 1, 'not more of it than usual ' + (d.place ?? d.code));
  }
  console.log(`PASS ${far.length} places outside the city and entrances`);
}
{
  // The line of the GPS.
  const deck = (line) => line.some((q) => q.y !== undefined && q.y - height(q.x, q.z) > 2.5);
  let used = 0;
  for (let i = 0; i < 25; i++) {
    const a = corner(), b = corner(), low = route(a, b, true, true);
    used += deck(route(a, b));
    assert(!deck(low), 'GPS on the streets ' + i);
    assert.equal(low.at(-1), b);
  }
  assert(used > 3, used + ' by expressway');
  console.log('PASS the line of the GPS');
}
{
  // Changed on the way, up on the ring: off it at the next exit, and by street from there.
  const w = world(), p = join(w, 'local', 'Solo'), ring = paths.find((r) => r.id === 'I' || (r.loop && r.id === 'II'));
  const q = point(ring, 300), c = Object.assign(vehicle('car', 'car', q.x, q.z, q.a), { driver: p.id, y: q.y, floor: ring.id, v: 16, fast: true });
  w.people = [];
  w.cars = [c];
  Object.assign(p, pose(c.x, c.z, c.a), { y: c.y, floor: c.floor });
  const pilot = createPilot(() => {}, () => {}), s = ring.len * 0.55, b = point(ring, s);
  const goal = { x: Math.round(b.x / 200) * 200 + 60, z: Math.round(b.z / 200) * 200 + 3, floor: 'G' };
  assert(pilot.start(c, goal, true));
  const before = raised(pilot.route);
  pilot.prefer(true, c);
  assert(pilot.active && pilot.companion && pilot.target === goal);
  const after = raised(pilot.route);
  assert(after < before / 2, `${after} m up there instead of ${before}`);
  let down = false;
  for (let i = 0; i < 30 * 240 && pilot.active && !down; i++) {
    w.tick++;
    move(w, p, pilot.controls(w, c, {}, 1 / 30));
    down = c.floor === 'G';
  }
  assert(down && pilot.active, 'down on the street, still on the way');
  pilot.prefer(false, c);
  assert(pilot.active);
  console.log(`PASS off the ring at the next exit, ${Math.round(after)} m instead of ${Math.round(before)}`);
}
{
  // In a chase as well: two patrols right behind, and never up on an expressway.
  for (const type of ['mustang', 'opala', 'suv']) {
    const d = createDrill('escape'), { w, p, goal } = d, c = w.cars.find((o) => o.id === 'drill-car'), cam = {}, said = [];
    c.type = type;
    let pair, t = 0, up = 0;
    const pilot = createPilot((key) => said.push(key), (key) => command(w, p, key));
    pair = createPair(pilot, cam, (key) => said.push(key));
    pilot.prefer(true);
    assert(pair.start(w, p, goal, true));
    for (; t < 30 * 235 && p.pursuit && !p.arrest && !c.wreck && pilot.active; t++) {
      step(w, { local: pilot.controls(w, c, {}, 1 / 30) });
      pair.tick(w, p, true, false);
      up += c.floor !== 'G';
    }
    assert.equal(up, 0, type + ' was up there for ' + up / 30 + ' s');
    // Reaching a hiding place is not the end of the trip.
    assert(!p.pursuit && !p.arrest && !c.wreck && pilot.active && !said.includes('arrived'), type + ' ' + JSON.stringify([t / 30, said]));
    console.log('PASS away by street in a', type, 'in', Math.round(t / 30), 's');
  }
}
{
  // Switched on in the middle of a chase, up on the ring: she takes the next exit.
  const w = world(), p = join(w, 'local', 'Solo'), ring = paths.find((r) => r.loop && r.id === 'II');
  const q = point(ring, 300), c = Object.assign(vehicle('car', 'car', q.x, q.z, q.a), { driver: p.id, y: q.y, floor: ring.id, v: 30, fast: true });
  w.people = [];
  w.cars = [c, Object.assign(vehicle('unit', 'car', point(ring, 240).x, point(ring, 240).z, q.a), { y: point(ring, 240).y, floor: ring.id, police: p.id, cops: 2 })];
  Object.assign(p, pose(c.x, c.z, c.a), { y: c.y, floor: c.floor, pursuit: { limit: 500, trail: [], want: 1, active: 1 } });
  const pilot = createPilot(() => {}, () => {});
  assert(pilot.start(c, { ...corner(), a: undefined }, true));
  pilot.flee(w, c, true);
  assert(pilot.fleeing && raised(pilot.route) > 900);
  w.tick += 90;
  pilot.prefer(true, c);
  pilot.controls(w, c, {}, 1 / 30);
  assert(pilot.fleeing && pilot.route.at(-1).floor === 'G', 'the way ends on a street');
  const h = haven(c, [], true, 0, true);
  assert(h.floor === 'G' && dist(h, c) > 700 && haven(c, [], true).floor !== 'G');
  console.log('PASS switched on in the middle of a chase,', Math.round(raised(pilot.route)), 'm to the exit');
}
