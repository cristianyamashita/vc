import assert from 'node:assert/strict';
import { world, join, move, dt } from '../../../page/game/hydratation-city/core.js';
import {
  paths,
  point,
  regional,
  outer,
  dist,
  route,
  height,
} from '../../../page/game/hydratation-city/world.js';
import { createPilot } from '../../../page/game/hydratation-city/pilot.js';

const links = paths.filter((p) => p.radial);
const trunks = links.filter((p) => p.to);
assert.equal(trunks.length, 4);
for (const link of links) {
  let min = Infinity,
    bad;
  for (let s = 0; s < link.len; s += 1) {
    const q = point(link, s);
    for (let k = -9; k <= 9; k += 1.5) {
      const x = q.x - k * Math.sin(q.a),
        z = q.z + k * Math.cos(q.a);
      const a = Math.floor(x / 25) * 25,
        b = Math.floor(z / 25) * 25;
      const u = (x - a) / 25,
        v = (z - b) / 25;
      const mesh =
        u + v <= 1
          ? height(a, b) * (1 - u - v) + height(a + 25, b) * u + height(a, b + 25) * v
          : height(a + 25, b + 25) * (u + v - 1) + height(a + 25, b) * (1 - v) + height(a, b + 25) * (1 - u);
      if (q.y - mesh + 0.35 < min) {
        min = q.y - mesh + 0.35;
        bad = { s, k, x, z };
      }
    }
  }
  assert(min > 0, link.id + ' through terrain ' + JSON.stringify(bad));
}
// The regional selector must follow a real approach even when starting
// from the central avenue, where shop destinations have a special turn.
for (const trunk of trunks) {
  const target = { ...point(trunk, trunk.len / 2), place: trunk.id, floor: trunk.id };
  const guidance = route({ x: -310, z: -15, y: 0, floor: 'G' }, target);
  assert(
    guidance.some((p) => dist(p, trunk.from) < 1),
    'Missing fork for ' + trunk.id,
  );
}
const landing = (arm, start) => {
  const { join, dir, ring } = arm.fork;
  const q = point(ring === 'II' ? outer : regional, join + dir * 95);
  if (start ? dir > 0 : dir < 0) q.a += Math.PI;
  return { ...q, floor: ring };
};
let runs = 0;
for (const trunk of trunks)
  for (const ring of ['II', 'R'])
    for (const sign of [1, -1])
      for (const exit of [1, -1]) {
        const arms = links.filter((a) => a.radial === trunk.id && a.fork);
        const from = arms.find((a) => a.fork.ring === ring && a.fork.dir === sign);
        const to = arms.find((a) => a.fork.ring !== ring && a.fork.dir === exit);
        const q = landing(from, true),
          d = landing(to, false);
        const gps = route(q, d);
        assert(
          gps.some((p) => dist(p, point(trunk, trunk.len / 2)) < 10),
          'GPS ' + from.id,
        );
        const w = world(),
          p = join(w, 'local', 'Driver'),
          c = w.cars.find((c) => c.type === 'tesla');
        w.cars = [c];
        w.people = [];
        Object.assign(c, q, { driver: p.id, fast: true });
        let result;
        const pilot = createPilot((message) => {
          result = message;
        });
        assert(pilot.start(c, d));
        const via = [...new Set(pilot.route.map((n) => n.floor))];
        assert(via.includes(trunk.id), via.join());
        const actual = new Set();
        let impact;
        for (let i = 0; pilot.active && i < 12500; i++) {
          const input = pilot.controls(w, c, {}, dt);
          move(w, p, input);
          w.tick++;
          actual.add(c.floor);
          if (!impact && (c.recovery || c.damage)) impact = [c.floor, c.x, c.z];
        }
        const label = from.id + ' → ' + to.id;
        assert.equal(result, 'arrived', label);
        assert(!impact, label + ' hit a barrier at ' + impact);
        assert(actual.has(trunk.id) && actual.has(from.id) && actual.has(to.id), label);
        assert(c.floor === d.floor && dist(c, d) < 6, label);
        runs++;
      }
console.log('PASS terrain clearance, GPS and', runs, 'autopilot trips between both rings');
