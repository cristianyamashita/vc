import { join, world, vehicle, move, dt } from '../../../page/game/hydratation-city/core.js';
import {
  accesses,
  inner,
  outer,
  height,
  route,
  paths,
  point,
  clamp,
  dist,
  nearby,
  PI,
} from '../../../page/game/hydratation-city/world.js';
import assert from 'node:assert/strict';
import { pilotRoute } from '../../../page/game/hydratation-city/pilot-route.js';
// Use the driver's normal acceleration and steering commands, no pose changes after launch.
for (let path of paths)
  for (let sign of [1, -1]) {
    const w = world(),
      p = join(w, 'driver', 'Test');
    const start = sign === 1 ? 0 : path.len;
    const origin = point(path, start);
    const car = { ...vehicle('test', 'sport', 0, 0), ...origin, driver: p.id, floor: path.id, fast: true };
    w.cars = [car];
    if (sign < 0) car.a += PI;
    let s = start;
    let top = 0,
      maxError = 0;
    const limit = path.id === 'R' ? 250 / 3.6 : path.loop ? 33 : 18;
    for (let i = 0; i < 150000; i++) {
      let hit = nearby(car.x, car.z).find((h) => h.p === path);
      assert.ok(hit, path.id + ' left path at ' + s);
      maxError = Math.max(maxError, hit.d);
      if (i > 10 && path.loop && Math.abs(hit.s - s) > path.len / 2) break;
      if (!path.loop && Math.abs(hit.s - (sign > 0 ? path.len : 0)) < 1) break;
      s = hit.s;
      let target = point(path, s + sign * Math.max(5, car.v * 0.53));
      let delta = Math.atan2(target.z - car.z, target.x - car.x) - car.a;
      const error = Math.atan2(Math.sin(delta), Math.cos(delta));
      move(w, p, { go: car.v < limit ? 1 : 0, turn: clamp(error * Math.max(2, car.v * 0.2), -1, 1) });
      top = Math.max(top, car.v);
      // The longest road is more than one tank.
      car.fuel = 1;
      assert.ok(i < 149999, 'driver stuck ' + path.id + ' ' + s);
    }
    assert.ok(Math.abs(car.y - nearby(car.x, car.z).find((h) => h.p === path).y) < 0.6);
    if (path.loop)
      console.log(path.id, sign, 'speed', Math.round(top * 3.6), 'deviation', maxError.toFixed(2));
  }
console.log('PASS 6 laps and', paths.filter((p) => !p.loop).length * 2, 'connector drives');
assert.equal(accesses.length, 10);

// Start on the actual street/deck, rather than preselecting the ramp floor.
// Turn through the entrance or exit and cross the far seam in the same car.
for (const access of accesses) {
  assert.equal(access.ramps.length, 2);
  const along = access.east ? 'x' : 'z',
    across = access.east ? 'z' : 'x';
  const street = (u, v) => ({ [along]: access[along] + u, [across]: access[across] + v });
  const side = Math.sign(access[along]);
  const block = side * Math.ceil(Math.abs(access[along]) / 200) * 200;
  const turn = route({ [along]: block, [across]: access[across] + 200, floor: 'G' }, access);
  assert.ok(
    turn.every((p) => Math.abs(p[along]) >= Math.abs(access[along])),
    'route overshot entrance ' + access.code,
  );
  for (const ramp of access.ramps) {
    const end = ramp.pts.at(-1);
    const ring = access.ring === 'I' ? inner : outer;
    const station = nearby(end.x, end.z).find((h) => h.p === ring).s;
    const dir = Math.sign(Math.cos(point(ramp, ramp.len).a - point(ring, station).a));
    const exit = route(point(ring, station + dir * 20), access);
    assert.ok(exit.includes(ramp.pts[45]), 'missed exit ' + ramp.id);
    const approach = point(ring, station + dir * 140);
    approach.floor = ring.id;
    if (dir > 0) approach.a += PI;
    const gps = route(approach, access);
    assert(gps.includes(ramp.pts[45]) && gps.length < 180, 'GPS missed ' + ramp.id);
    const automatic = pilotRoute(approach, access);
    assert(automatic.some((q) => q.floor === ramp.id) && automatic.length < 160, 'Pilot missed ' + ramp.id);
    const sign = Math.sign(ramp.pts[1][across] - access[across]);
    const waypoints = [];
    for (let i = 32; i >= 8; i--)
      waypoints.push(street(-side * i, (access.east ? 1 : -1) * side * 4.6 * clamp((i - 8) / 18, 0, 1)));
    for (let i = 1; i <= 16; i++) {
      const angle = (PI * i) / 32;
      waypoints.push(street(-side * 8 * (1 - Math.sin(angle)), sign * 8 * (1 - Math.cos(angle))));
    }
    for (let s = 9; s < ramp.len; s++) waypoints.push(point(ramp, s));
    for (let j = 0; j <= 20; j++) waypoints.push(point(ring, station + dir * j));
    for (const up of [true, false]) {
      const line = up ? waypoints : waypoints.slice().reverse();
      const w = world(),
        p = join(w, 'driver', 'Test');
      const car = vehicle('test', 'sport', line[0].x, line[0].z);
      Object.assign(car, {
        driver: p.id,
        floor: up ? 'G' : access.ring,
        y: up ? height(line[0].x, line[0].z) : line[0].y,
        a: Math.atan2(line[1].z - line[0].z, line[1].x - line[0].x),
      });
      w.cars = [car];
      let climbed = false,
        index = 0;
      const label = ramp.id + (up ? ' up' : ' down');
      for (let i = 0; i < 3200 && index < line.length - 1; i++) {
        while (index < line.length - 1 && dist(car, line[index]) < 4) index++;
        const target = line[index];
        const delta = Math.atan2(target.z - car.z, target.x - car.x) - car.a;
        const turn = clamp(Math.atan2(Math.sin(delta), Math.cos(delta)) * 3, -1, 1);
        const limit = dist(car, access) < 45 ? 5 : 16;
        move(w, p, { go: car.v < limit ? 1 : 0, brake: car.v > limit + 1, turn });
        climbed ||= car.floor === ramp.id;
        assert.equal(car.damage, 0, label + ' collision at ' + car.x + ',' + car.z);
      }
      assert.ok(climbed && dist(car, line.at(-1)) < 6, label + ' failed at ' + car.x + ',' + car.z);
      assert.equal(car.floor, up ? access.ring : 'G', label);
      assert.equal(p.floor, car.floor);
    }
  }
}
console.log('PASS 20 entrances from street to deck and 20 exits back to street');
