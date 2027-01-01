// Noa brings the cars of the player: from streets, garages and expressways, through the
// traffic, to a free kerb near the player or into the garden of the home.
// `node valet.mjs <scene>` runs only one of them, so that they can run side by side.
import assert from 'node:assert/strict';
import { blockedGround, roadsideHits, vehiclesTouch } from '../../../page/game/hydratation-city/contacts.js';
import { garage, join, pose, step, vehicle, world } from '../../../page/game/hydratation-city/core.js';
import { noaOrders } from '../../../page/game/hydratation-city/noa-orders.js';
import { companion } from '../../../page/game/hydratation-city/tutor.js';
import { away } from '../../../page/game/hydratation-city/valet.js';
import { dist } from '../../../page/game/hydratation-city/world.js';

function scene(x, z) {
  const w = world(), p = join(w, 'local', 'Solo'), n = companion(), log = [];
  Object.assign(p, pose(x, z, 0));
  const orders = noaOrders(n, { say: (key, car, i, total) => log.push({ key, id: car?.id, i, total, at: w.tick }) });
  const own = (id, type, q) => {
    const c = { ...vehicle(id, type, 0, 0), ...q, owner: p.id };
    w.cars = w.cars.filter((o) => o.ai || !vehiclesTouch(c, o));
    w.cars.push(c);
    return c;
  };
  const go = (seconds, until = () => !orders.active) => {
    const end = w.tick + seconds * 30;
    while (w.tick < end && !until()) {
      step(w, { local: {} });
      orders.tick(w, p);
      assert(!w.cars.some((c) => c.driver === n.id), 'the seat is free between two steps');
    }
  };
  return { w, p, n, log, orders, own, go };
}
function parked({ w, p, log }, c, far, label) {
  const near = dist(c, p);
  assert(near < far, `${label}: ${c.id} is ${near.toFixed(0)} m away ${JSON.stringify(log.at(-1))}`);
  assert(c.floor === 'G' && !c.v && !c.driver && !c.errand && !c.wreck, label + ': stands ' + c.id);
  assert(!blockedGround(c) && !roadsideHits(w, c).length, label + ': clear ' + c.id);
  assert((c.damage || 0) < 0.05, `${label}: ${c.id} came whole ${c.damage}`);
  for (const o of w.cars) if (o !== c) assert(!vehiclesTouch(c, o), `${label}: ${c.id} touches ${o.id}`);
}
const kerb = (x, z, a) => pose(x, z, a);

function bring(label, x, z, far, cars) {
  const s = scene(x, z), list = cars.map(([id, type, q]) => s.own(id, type, q));
  assert(s.orders.start('fetch', null, null, s.w, s.p));
  s.go(900);
  assert.equal(s.log.at(-1).key, 'valetDone', label + ' ' + JSON.stringify(s.log));
  for (const c of list) parked(s, c, far, label);
  assert(s.w.tick / 30 < 25 * list.length, `${label}: too slow, ${s.w.tick / 30} s`);
  console.log(`PASS ${label}: ${list.length} cars in ${(s.w.tick / 30).toFixed(0)} s, ${list.map((c) => dist(c, s.p).toFixed(0) + ' m').join(', ')}`);
}

const scenes = {
  downtown: () => bring('downtown', -300, 14, 90, [['a', 'car', kerb(-560, -8.5, 0)], ['b', 'supra', kerb(300, 193.6, 0)], ['c', 'hilux', kerb(-300, -406.4, Math.PI)]]),
  north: () => bring('district in the north', -800, -790, 90, [['a', 'ferrari', kerb(-340, -206.4, 0)], ['b', 'tesla', kerb(146, -1206.4, 0)]]),
  south: () => bring('district in the south', 900, 1010, 90, [['a', 'maverick', kerb(500, 393.6, 0)], ['b', 'bentayga', kerb(-300, 793.6, 0)]]),
  home() {
    const s = scene(0, 0), g = garage(s.p);
    Object.assign(s.p, pose(g.x - 6, g.z + 9, 0));
    const list = [['a', -170, -8.5], ['b', 300, 193.6], ['c', 500, 393.6]].map(([id, x, z]) => s.own(id, 'car', kerb(x, z, 0)));
    assert(s.orders.start('fetch', null, null, s.w, s.p));
    s.go(900);
    assert.equal(s.log.at(-1).key, 'valetDone', JSON.stringify(s.log));
    for (const c of list) parked(s, c, 45, 'home');
    assert(list.some((c) => dist(c, g) < 2.5), 'the bay is used first');
    console.log('PASS home: the garage and then the garden');
  },
  garage() {
    const s = scene(500, 590), g = garage(s.p);
    const bay = s.own('bay', 'car', { ...pose(g.x, g.z, g.a), stored: true });
    s.p.storage = [{ ...vehicle('deep', 'gtr', g.x, g.z, g.a), stored: true, owner: s.p.id, stolen: s.p.id }];
    assert.equal(away(s.w, s.p).length, 2);
    assert(s.orders.start('fetch', null, null, s.w, s.p));
    s.go(600);
    assert.equal(s.log.at(-1).key, 'valetDone', JSON.stringify(s.log));
    const deep = s.w.cars.find((c) => c.id === 'deep');
    assert(deep && !s.p.storage.length && !bay.stored && !deep.stored);
    assert(deep.stolen && !deep.owner, 'the garage does not legalize a stolen car');
    for (const c of [bay, deep]) parked(s, c, 130, 'garage');
    assert(!s.orders.start('fetch', null, null, s.w, s.p), 'nothing left to bring');
    console.log('PASS garage: the car in the bay and the one in storage');
  },
  orders() {
    const s = scene(-300, 14), c = s.own('a', 'car', kerb(500, 393.6, 0)), other = s.own('b', 'car', kerb(900, 793.6, 0));
    s.w.cars.push({ ...vehicle('sold', 'car', 0, 0), ...kerb(300, -206.4, 0), owner: 'somebody' });
    assert.deepEqual(away(s.w, s.p).map((o) => o.id), ['a', 'b'], 'nobody else’s');
    const near = s.own('near', 'car', kerb(-170, -8.5, 0));
    assert(dist(near, s.p) > 100 && !away(s.w, s.p).includes(near), 'nothing within 200 m');
    Object.assign(s.p, { floor: 'R' });
    assert.equal(away(s.w, s.p).length, 0, 'not from an expressway');
    s.p.floor = 'G';
    // Called back on the way: the car waits at a kerb, out of the traffic.
    s.orders.start('fetch', null, null, s.w, s.p);
    s.go(5, () => s.orders.fetching.phase === 'run' && dist(s.orders.fetching.spot, c) > 50);
    assert(dist(s.orders.fetching.spot, s.p) > 50 && dist(s.orders.fetching.spot, c) > 50, 'on the map on the way');
    s.go(120, () => s.orders.fetching.car && Math.abs(s.orders.fetching.car.v) > 10);
    assert(c.errand && s.n.soloDriver && s.n.car === c.id && s.orders.driving);
    s.orders.stop();
    assert(!s.orders.active && !c.errand && !c.v && !c.driver && !s.n.car && !s.n.soloDriver);
    assert(!blockedGround(c) && !roadsideHits(s.w, c).length);
    assert(dist(c, s.p) > 60 && other.x === 900);
    // The page was closed on the way: the next session clears the road.
    Object.assign(c, pose(500, 402.9, Math.PI), { v: 12, errand: true });
    const again = noaOrders(companion());
    again.tick(s.w, s.p);
    assert(!c.errand && !c.v && Math.abs(c.z - 402.9) > 1);
    // The player gets in first.
    s.orders.start('fetch', null, null, s.w, s.p);
    s.go(120, () => s.orders.fetching.car);
    c.driver = s.p.id;
    s.orders.tick(s.w, s.p);
    assert(!c.errand && c.driver === s.p.id && s.orders.active && !s.orders.fetching.car);
    delete c.driver;
    s.orders.stop();
    console.log('PASS orders: whose cars, calling her back, a closed page and a car the player takes');
  },
};
const only = process.argv[2];
for (const [name, run] of Object.entries(scenes)) if (!only || name === only) run();
