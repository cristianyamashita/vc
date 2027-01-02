// Garages of the buildings: a cellar with a ramp under the large ones, covered places
// in front of the small ones. Driving down, the door to the lobby, the homes upstairs.
import assert from 'node:assert/strict';
import { addresses, entranceAt, visitPose } from '../../../page/game/hydratation-city/addresses.js';
import { carports, large, onGarageDrive, small, stalls, stallsOf, wayTo } from '../../../page/game/hydratation-city/building-parking.js';
import { blockedGround, roadsideHits } from '../../../page/game/hydratation-city/contacts.js';
import { command, join, step, vehicle, world } from '../../../page/game/hydratation-city/core.js';
import { allHomes, bayOf } from '../../../page/game/hydratation-city/estate.js';
import { headroom, pits } from '../../../page/game/hydratation-city/garage-pits.js';
import { spots } from '../../../page/game/hydratation-city/home-parking.js';
import { laddersOf } from '../../../page/game/hydratation-city/roofs.js';
import { buildings, dist, height, solid, terrain } from '../../../page/game/hydratation-city/world.js';

const { abs, atan2, cos, hypot, max, min, sin } = Math;
{ // Most buildings have one. The others stand on steep land or have no way in.
  const big = buildings.filter(large), little = buildings.filter(small), ports = new Set(carports.map((c) => c.b));
  assert(pits.length > big.length * 0.85 && pits.every((p) => large(p.b)), pits.length + ' of ' + big.length);
  assert(ports.size > little.length * 0.85 && [...ports].every(small), ports.size + ' of ' + little.length);
  for (const p of pits) {
    assert(stallsOf(p.b).length >= 6, 'bays');
    assert(terrain(p.room.x, p.room.z) - p.floor > 0.5 && abs(height(p.room.x, p.room.z) - p.floor) < 0.01, 'below the street');
  }
  for (const b of buildings) for (const l of laddersOf(b)) assert(l.stage || !onGarageDrive(l.x, l.z, 0.4), 'a ladder on a drive');
  // Saved games keep the number of a place, so the older kinds come first.
  const first = spots.findIndex((s) => s.kind === 'block');
  assert(first > 0 && spots.slice(first).every((s) => s.kind === 'block') && spots.every((s, i) => s.i === i));
  console.log('PASS', pits.length, 'of', big.length, 'large buildings,', ports.size, 'of', little.length, 'small ones,', stalls.length, 'places');
}
{ // A car fits all along the way to each place, and the ramp is not too steep.
  let steep = 0;
  for (const s of stalls) {
    const way = [...wayTo(s), s], car = { ...vehicle('t', 'suv', s.x, s.z), a: s.a, y: height(s.x, s.z) };
    assert(!blockedGround(car) && !roadsideHits({}, car).length, 'a free place');
    for (let i = 1; i < way.length - 1; i++) {
      const a = way[i - 1], b = way[i], d = dist(a, b), h = atan2(b.z - a.z, b.x - a.x), u = cos(h) / 2, v = sin(h) / 2;
      for (let k = 0; k <= d; k += 0.5) {
        const x = a.x + u * 2 * k, z = a.z + v * 2 * k;
        assert(!blockedGround({ type: 'suv', a: h, x, z, v: 0 }, x, z), 'the way at ' + x + ',' + z);
        if (s.pit) steep = max(steep, abs(height(x + u, z + v) - height(x - u, z - v)));
      }
    }
  }
  assert(steep < 0.27, 'steep ' + steep);
  console.log('PASS a car fits on every way, and the steepest ramp has', Math.round(steep * 100) + '%');
}
{ // With the keys, down every ramp to the bays
  for (const p of pits) {
    const w = world(), me = join(w, 'me', 'Ana'), way = wayTo(stallsOf(p.b).at(-1)), a = atan2(p.tz, p.tx);
    const c = vehicle('mine', 'suv', way[1].x - p.tx * 3, way[1].z - p.tz * 3, a);
    w.people = [];
    w.cars = [c];
    delete w.market;
    c.driver = me.id;
    let i = 2;
    for (let t = 0; t < 1500 && i < 5; t++) {
      const q = way[i], dx = q.x - c.x, dz = q.z - c.z;
      if (hypot(dx, dz) < (i === 3 ? 5 : i === 2 ? 6 : 3)) { i++; continue; }
      const e = atan2(dz, dx) - c.a;
      step(w, { [me.id]: { turn: max(-1, min(1, atan2(sin(e), cos(e)) * 3)), go: c.v < 2.8 ? 1 : 0, brake: c.v > 3.6 } });
    }
    assert(i === 5 && abs(c.y - p.floor) < 0.15, 'down at ' + p.b.x + ',' + p.b.z);
  }
  console.log('PASS', pits.length, 'ramps driven down');
}
{ // Out of the car, also with other cars on both sides
  const w = world(), me = join(w, 'me', 'Ana');
  w.people = [];
  for (const [i, s] of stalls.entries()) {
    if (i % 5) continue;
    for (const turned of [0, Math.PI]) {
      const parked = (id, o, a) => ({ ...vehicle(id, 'suv', o.x, o.z, a), y: height(o.x, o.z) });
      const c = parked('mine', s, s.a + turned), beside = stallsOf(s.b).filter((o) => o !== s && dist(o, s) < 5);
      w.cars = [c, ...beside.map((o, k) => parked('n' + k, o, o.a))];
      Object.assign(me, { x: s.x, z: s.z, y: c.y, floor: 'G', v: 0 });
      c.driver = me.id;
      assert.equal(command(w, me, 'exit'), 'ok', 'out at ' + s.x + ',' + s.z);
      assert(!c.driver && !solid(me.x, me.z, 0.25) && abs(me.y - c.y) < 0.3);
    }
  }
  console.log('PASS out of the car between two others');
}
{ // The door leads to the lobby, and the walls hold.
  for (const p of pits) {
    const door = addresses.find((a) => a.b === p.b && a.cellar)?.cellar, pose = visitPose(door, -1);
    assert(!solid(pose.x, pose.z, 0.25) && entranceAt(pose) === door && abs(pose.y - p.floor) < 0.01);
    assert(headroom > 2.5 && solid(door.x - p.nx * 0.5, door.z - p.nz * 0.5, 0.2), 'the wall behind the door');
  }
  console.log('PASS the door to the lobby');
}
{ // A flat or a penthouse there keeps its car below.
  const homes = allHomes().filter((o) => o.parking === 'garage' && !['mansion', 'lake'].includes(o.kind));
  assert(homes.length > 100);
  for (const o of homes) {
    const bay = bayOf(o.id);
    assert(bay.stall === 'garage' && bay.way?.length && stalls.some((s) => dist(s, bay) < 0.1), o.id);
  }
  console.log('PASS', homes.length, 'homes with a place in the garage');
}
