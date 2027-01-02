import assert from 'node:assert/strict';
import {
  bank,
  channel,
  lake,
  river,
  bridge,
  waterLevel,
  waterfalls,
  riverEnd,
  height,
  flightBlocked,
  floor,
  PI,
  dealer,
  drop,
} from '../../../page/game/hydratation-city/world.js';
import {
  world,
  join,
  leave,
  restoreCrowd,
  vehicle,
  step,
  pose,
  command,
  dt,
  move,
  catalog,
} from '../../../page/game/hydratation-city/core.js';
import { createPilot } from '../../../page/game/hydratation-city/pilot.js';
import { isTesla, gearLimits } from '../../../page/game/hydratation-city/drivetrain.js';
import { blockedGround, roadsideHits } from '../../../page/game/hydratation-city/contacts.js';
import { landmarks } from '../../../page/game/hydratation-city/roadside.js';

const downtown = channel.filter((row) => Math.abs(row.z) <= 1600);
const widths = downtown.map((row) => row.right - row.left);
assert(Math.min(...widths) < 95 && Math.max(...widths) > 140);

// Sample between mesh rows too. The old surface tilted across the river
// and even climbed uphill as it approached the northern bridge.
let previous = waterLevel(0, -riverEnd);
assert(previous > 0 && waterfalls.length > 1);
for (let z = -riverEnd + 0.5; z <= -1800; z += 0.5) {
  const level = waterLevel(0, z);
  assert(level <= previous, 'Uphill water at ' + z);
  if (level !== previous) assert(waterfalls.some((f) => z > f.z && z - 0.5 < f.z + f.run));
  for (const side of [-1, 1]) {
    const x = bank(z, side);
    assert.equal(waterLevel(x, z), level);
    assert(height(x, z) > level + 0.35, 'Flooded bank at ' + z);
  }
  previous = level;
}
assert.equal(previous, -2.9);
for (const { z, run, top, bottom, rocks } of waterfalls) {
  assert(top > bottom && run > 0 && run < 12.5 && z % 25 === 0);
  assert.equal(waterLevel(0, z), top);
  assert.equal(waterLevel(0, z + run), bottom);
  assert(Math.abs(waterLevel(0, z + run / 2) - (top - (top - bottom) / 4)) < 1e-8);
  const x = (bank(z, -1) + bank(z, 1)) / 2;
  assert(flightBlocked(x, bottom + 2, z + run / 2, 0.55));
  assert(!flightBlocked(x, top + 12, z, 0.55));
  const ledge = rocks.find((r) => r.y > height(r.x, r.z) + 2);
  assert(ledge && flightBlocked(ledge.x, ledge.y, ledge.z, 0.55));
}
console.log('PASS level northern pools, downhill falls, dry banks and flight clearance');

for (const side of [1, -1]) {
  assert(downtown.some((r) => (r.left + r.right) * side > 36));
  for (let z = -4849; z < 4850; z += 3.5) {
    const x = bank(z, side);
    assert(river(x - side * 0.01, z));
    // Open to the lake where its arm arrives
    if (lake(x - 0.01, z)) continue;
    assert(!river(x + side * 0.01, z));
    assert(!river(x, z));
    if (Math.abs(z) < 1600) {
      assert(Math.abs(x) < 80);
      assert.equal(waterLevel(x, z), -2.9);
    }
  }
}
for (const o of landmarks) if (o.park || ['bollard', 'parkLamp'].includes(o.kind)) assert(!river(o.x, o.z));
for (let z = -1600; z <= 1600; z += 200)
  for (let x = -90; x <= 90; x += 2) {
    assert.equal(floor(pose(x, z), x, z + 3, true)?.id, 'G');
    assert.equal(floor(pose(x, z), x, z - 3, true)?.id, 'G');
  }
function setup(x, z, a, v) {
  const w = world(),
    p = join(w, 'd', 'Ana'),
    q = join(w, 'r', 'Ren');
  const c = Object.assign(vehicle('my-car', 'model3', x, z, a), {
    v,
    paint: 'black',
    driver: p.id,
    owner: p.id,
    passenger: q.id,
    fast: true,
  });
  w.cars = [c];
  w.people = [];
  return { w, p, q, c };
}
{
  const { w, c } = setup(4, 7, PI / 2, 4);
  for (let n = 0; n < 60; n++) step(w);
  assert(!c.sinking && !c.v && !Object.keys(w.broken).length);
}
for (const from of ['bridge', 'east', 'west', 'reverse']) {
  const z = from === 'bridge' ? 4 : 735;
  const side = from === 'west' ? -1 : 1;
  const { w, c, p, q } =
    from === 'bridge'
      ? setup(4, z, PI / 2, 20)
      : setup(bank(z, side) + side * 3, z, from === 'east' ? PI : 0, from === 'reverse' ? -8 : 12);
  let lowest = Infinity;
  for (let n = 0; n < 95; n++) {
    step(w);
    assert.equal(p.y, c.y);
    assert.equal(q.y, c.y);
    lowest = Math.min(lowest, c.y);
  }
  assert(lowest < -4, from);
  if (from === 'bridge') assert(Object.keys(w.broken).some((k) => k.startsWith('riverfront:')));
  assert.equal(command(w, p, 'exit'), '');
  assert.equal(command(w, q, 'exit'), '');
  const saved = structuredClone(w);
  restoreCrowd(saved);
  assert(saved.cars[0].sinking);
  leave(saved, saved.players.d);
  assert(!saved.cars[0].sinking && !river(saved.cars[0].x, saved.cars[0].z));
  for (let n = 0; n < 40; n++) step(w);
  assert(!c.sinking && !river(c.x, c.z) && !bridge(c.x, c.z));
  assert(!blockedGround(c) && !roadsideHits(w, c).length);
  assert(c.damage >= 0.15 && c.v === 0 && c.owner === p.id && c.driver === p.id && c.passenger === q.id);
  assert.equal(c.x, q.x);
  step(w, { d: { go: 1 } });
  assert(c.v > 0);
}
console.log(
  'PASS both banks, 17 bridge decks, light and heavy rail impacts, immersion, reverse, passengers, saves and recovery',
);
const colors = ['white', 'red', 'black'];
const old = world();
delete old.sedanParking;
old.cars = old.cars.filter((c) => c.type !== 'model3');
restoreCrowd(old);
restoreCrowd(old);
assert.deepEqual(
  old.cars.filter((c) => c.type === 'model3').map((c) => c.paint),
  colors,
);
old.cars = old.cars.filter((c) => c.paint !== 'white');
restoreCrowd(old);
assert(!old.cars.some((c) => c.paint === 'white'));
for (const paint of colors) {
  const w = world(),
    p = join(w, 'buyer', 'Ren');
  Object.assign(p, pose(dealer.x, dealer.z), { cash: catalog.model3 });
  assert.equal(command(w, p, 'buy-model3-orange'), 'busy');
  assert.equal(command(w, p, 'buy-model3-' + paint), 'purchased');
  const bought = w.cars.find((c) => c.id === p.purchase);
  assert(bought.owner === p.id && bought.paint === paint && p.cash === 0);
  assert(isTesla(bought) && gearLimits(bought).fast === 230);
  for (const quick of [true, false]) {
    const w = world(),
      p = join(w, 'a', 'A'),
      c = w.cars.find((v) => v.paint === paint);
    const pilot = createPilot();
    pilot.quick = quick;
    c.driver = p.id;
    c.fast = true;
    w.people = [];
    w.cars = w.cars.filter((o) => o.paint);
    assert(pilot.start(c, drop));
    for (let n = 0; n < 200 && pilot.active; n++) {
      move(w, p, pilot.controls(w, c, {}, dt));
      w.tick++;
    }
    assert(c.z < 7 && c.x > dealer.x && !c.damage, paint + ' ' + quick + ' ' + [c.x, c.z, c.damage]);
  }
}
console.log('PASS three paint choices, migration, sales, showroom pickup and departure in both pilot modes');
