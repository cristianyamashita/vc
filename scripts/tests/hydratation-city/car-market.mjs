// The cars of the residents, the two shops for used cars and what the scrapyards
// do with burnt ones: places, waiting times, colours, plates, prices and saves.
import assert from 'node:assert/strict';
const page = '../../../page/game/hydratation-city/';
const { action, command, join, nearest, restoreCrowd, step, vehicle, vehicleValue, world } = await import(page + 'core.js');
const { buildings, dist, height, route, solid, walls, yards } = await import(page + 'world.js');
const { garages, inner } = await import(page + 'garage-plan.js');
const { pads, spots } = await import(page + 'home-parking.js');
const { rebuildBays, usedLots, usedWalls } = await import(page + 'car-lots.js');
const { display, forSale, plateOf, repainted, usedPrice, waits } = await import(page + 'car-market.js');
const { catalogues, firstId } = await import(page + 'estate.js');
const { bodyType, paintOf } = await import(page + 'drivetrain.js');
const { blockedGround, roadsideHits, vehiclesTouch } = await import(page + 'contacts.js');
const minute = 1800;
const at = (p, x, z) => Object.assign(p, { x, z, y: height(x, z), floor: 'G', v: 0 });
const run = (w, n) => { for (let i = 0; i < n; i++) step(w, {}); };
const later = (w, minutes) => { w.tick += Math.round(minutes * minute); run(w, 32); };
const beside = (p, s, out = 2.2) => at(p, s.x - Math.sin(s.a) * out, s.z + Math.cos(s.a) * out);
const quiet = (p) => { p.wanted = 0; delete p.pursuit; };

// Where the residents park
{
  const villas = buildings.filter((b) => b.manor), town = buildings.filter((b) => b.kind === 'town'), poor = buildings.filter((b) => ['compact', 'trailer'].includes(b.kind));
  const of = (kind) => spots.filter((s) => s.kind === kind);
  assert.equal(garages.length, villas.length, 'every rich house has a garage');
  assert(villas.every((b) => b.garage) && of('villa').length === villas.length);
  assert(Math.abs(of('town').length - town.length / 3) < 1 && of('town').length === pads.length, 'one for three houses');
  assert(Math.abs(of('poor').length - poor.length / 5) < 1, 'one for five');
  assert.deepEqual(waits, { villa: 30, town: 60, poor: 120, block: 60 });
  for (const s of spots) {
    const c = { ...vehicle('t', 'suv', s.x, s.z), a: s.a, y: height(s.x, s.z) };
    assert(!blockedGround(c) && !roadsideHits({}, c).length, 'free ' + s.kind + ' ' + s.i);
  }
  for (const g of garages) {
    assert(g.high - g.low < 1 && g.top - g.high > 2.9);
    // Room to walk along both sides of the car and to drive out
    for (const u of [-2.4, 0, 2.4]) for (const v of [-2.6, 0, 2.6]) assert(!solid(g.x + u, g.z + v, 0.3), 'inside');
    assert(solid(g.x, g.z - (g.facing * inner.d) / 2 - g.facing * 0.1, 0.3) && solid(g.x + inner.w / 2 + 0.1, g.z, 0.3));
    for (let d = 0; d < g.drive.d; d += 2) assert(!solid(g.x, g.front + g.facing * d, 1), 'the drive');
  }
  console.log('PASS', spots.length, 'places:', garages.length, 'garages,', pads.length, 'in front of houses,', of('poor').length, 'at the kerb');
}
// A world of its own for the rest. Taking a car starts the wait of its owner.
const w = world(), p = join(w, 'local', 'Bia');
{
  const { x, z } = p;
  assert(JSON.stringify(w.market).length < 200 && w.cars.every((c) => c.home === undefined), 'nobody is near: no residents’ cars');
  for (const [kind, wait] of Object.entries(waits)) {
    const s = spots.filter((o) => o.kind === kind)[37];
    beside(p, s);
    run(w, 32);
    const car = w.cars.find((c) => c.home === s.i);
    assert(car && dist(car, s) < 0.1, kind);
    assert.equal(action(w, p), 'steal');
    assert.equal(command(w, p, 'steal'), 'ok');
    run(w, 31);
    assert(car.home === undefined && Math.abs(w.market.gone[s.i] * 30 - w.tick - wait * minute) < 90, kind + ' waits ' + wait);
    command(w, p, 'exit');
    quiet(p);
    Object.assign(car, { x: 700, z: -640 - s.i, y: height(700, -640 - s.i) });
    at(p, x, z);
    later(w, wait - 0.5);
    assert(w.market.gone[s.i] !== undefined, 'not yet');
    later(w, 0.6);
    assert(w.market.gone[s.i] === undefined);
    const next = w.market.kept[s.i];
    assert(next.id !== car.id && plateOf(next.id) !== plateOf(car.id));
    // A car in the garage of a building exists only for who is close to it.
    if (kind === 'block') beside(p, s, 6);
    else at(p, s.x + 70, s.z);
    run(w, 32);
    const back = w.cars.filter((c) => c.home === s.i);
    assert(back.length === 1 && back[0].id === next.id && dist(back[0], s) < 0.1);
    // Nobody saw it arrive, and only what is near exists.
    at(p, x, z);
    run(w, 32);
    assert(!w.cars.some((c) => c.home === s.i));
  }
  console.log('PASS stolen cars come back after 30, 60 and 120 minutes, as another car');
}
// A car that never left, or came back, belongs to its owner again.
{
  const s = spots.filter((o) => o.kind === 'town')[70];
  beside(p, s);
  run(w, 32);
  const car = w.cars.find((c) => c.home === s.i);
  command(w, p, 'steal');
  run(w, 31);
  command(w, p, 'exit');
  quiet(p);
  assert(car.stolen && car.home === undefined);
  at(p, -128, -5);
  later(w, 60.1);
  assert(car.home === s.i && !car.stolen && w.market.gone[s.i] === undefined);
}
// The garage of a rich house that a player bought is empty, for their own cars.
{
  const g = garages.find((o) => o.b === catalogues.mansion[p.lot].b), s = spots.find((o) => o.garage === g);
  at(p, g.x, g.front + g.facing * 8);
  run(w, 32);
  assert(w.cars.some((c) => c.home === s.i));
  w.estate.held[firstId('mansion', p.lot)] = p.lot;
  run(w, 32);
  assert(w.cars.some((c) => c.home === s.i), 'not while they look');
  at(p, g.x + 70, g.z);
  run(w, 32);
  assert(!w.cars.some((c) => c.home === s.i));
  delete w.estate.held[firstId('mansion', p.lot)];
}
// Whoever watches the empty place sees nobody arrive.
{
  const s = spots.find((o) => o.kind === 'poor');
  w.market.gone[s.i] = Math.floor(w.tick / 30);
  at(p, s.x + 20, s.z);
  run(w, 90);
  assert(w.market.gone[s.i] !== undefined && !w.cars.some((c) => c.home === s.i));
  at(p, -128, -5);
  run(w, 60);
  assert(w.market.gone[s.i] === undefined);
}
// Sold at a scrapyard, on sale in another colour with another plate
{
  const yard = yards[0], car = { ...vehicle('mine', 'lancer', yard.x, yard.z - 1), owner: p.id, paint: 'yellow' };
  at(p, yard.x, yard.z - 4);
  w.cars.push(car);
  car.driver = p.id;
  assert.equal(command(w, p, 'sell'), 'offer');
  command(w, p, 'yes');
  assert.equal(command(w, p, 'handoff'), 'paid');
  const [{ car: next }] = w.market.queue.slice(-1);
  assert(next.type === 'lancer' && plateOf(next.id) !== plateOf('mine') && paintOf(next) !== paintOf(car));
  quiet(p);
  at(p, -128, -5);
  later(w, 3.1);
  run(w, 90);
  const sold = w.cars.find((c) => c.id === next.id);
  assert(sold.sale && usedLots.some((l) => l.id === sold.sale.shop && dist(l.bays[sold.sale.bay], sold) < 0.1));
  assert(sold.sale.price > vehicleValue(car), 'a shop wants a profit');

  // During the day it is bought, on foot, and never taken.
  w.hour = 12;
  beside(p, sold, 1.5);
  run(w, 2);
  assert(nearest(w, p) !== sold && action(w, p) === 'usedCars');
  p.cash = sold.sale.price - 1;
  assert.equal(command(w, p, 'own-' + sold.id), 'poor');
  assert(sold.sale && !sold.owner);
  p.cash = sold.sale.price + 5;
  const { sale } = sold;
  assert.equal(command(w, p, 'own-' + sold.id), 'usedBought');
  assert(p.cash === 5 && sold.owner === p.id && !sold.sale && !p.wanted);
  assert(['busy', 'usedClosed'].includes(command(w, p, 'own-' + sold.id)), 'only once');
  assert.equal(action(w, p), 'enter');
  assert.equal(command(w, p, 'enter'), 'ok');
  command(w, p, 'exit');
  w.cars.splice(w.cars.indexOf(sold), 1);

  // The place is used again. At night there is nobody to pay.
  const other = forSale(w, sale.shop)[0];
  beside(p, other, 1.5);
  w.hour = 2;
  assert.equal(command(w, p, 'own-' + other.id), 'usedClosed');
  assert.equal(action(w, p), 'steal');
  assert.equal(command(w, p, 'steal'), 'ok');
  assert(!other.sale && other.stolen);
  command(w, p, 'exit');
  quiet(p);
  w.hour = 12;
  console.log('PASS a sold car returns painted, is bought by day and stolen by night');
}
// Every model gets another colour and another plate, and stays the same model.
{
  const types = ['car', 'suv', 'vezel', 'sport', 'tesla', 'model3', 'modely', 'cybertruck', 'lancer', 'supra', 'gtr', 'rx7', 'hilux', 'moto', 'beetleGreen', 'pajero', 'fordGT', 'ferrari', 'mustang', 'bentayga', 'cayenne'];
  for (const type of types)
    for (let i = 0; i < 12; i++) {
      const old = { id: type + i, type }, next = repainted(w, old);
      assert(next.type === type && bodyType(next) === bodyType(old), type);
      assert(paintOf(next) !== paintOf(old) && next.bodyColor !== undefined && plateOf(next.id) !== plateOf(old.id), type);
      assert(('own-' + next.id).length <= 18, 'short enough for a room');
    }
  assert(repainted(w, { id: 'cab', type: 'taxi' }).type === 'car', 'a cab retires');
  // Nobody gets rich by carrying cars from one place to the other.
  for (const type of types) assert(usedPrice({ value: vehicleValue }, { id: 'a', type }) > 1.3 * vehicleValue({ id: 'a', type }), type);
}
// Shot until it burns: towed, rebuilt at a scrapyard, painted and sold
{
  const bang = { ...vehicle('bang', 'supra', -300, -196.5), damage: 1, wreck: { tick: w.tick, sign: 1, speed: 0, dx: 0, dz: 0, shot: true } };
  w.cars.push(bang);
  at(p, 900, 900);
  later(w, 6);
  run(w, 90);
  assert(!w.cars.includes(bang) && w.market.rebuild.length === 1, 'towed');
  const [job] = w.market.rebuild, bay = rebuildBays(yards[job.yard])[job.bay];
  let hulk = w.cars.find((c) => c.rebuild);
  assert(hulk.wreck.shot && dist(hulk, bay) < 0.1 && hulk.rebuild === 1);
  later(w, 5.1);
  hulk = w.cars.find((c) => c.rebuild);
  assert(hulk.rebuild === 2 && !hulk.wreck && hulk.type === 'supra', 'grey primer');
  // It is work in progress: nobody drives off with it.
  beside(p, hulk);
  assert(nearest(w, p) !== hulk);
  at(p, 900, 900);
  later(w, 5.1);
  run(w, 60);
  assert(!w.cars.some((c) => c.rebuild) && !w.market.rebuild.length);
  later(w, 1.1);
  run(w, 90);
  const sold = w.cars.find((c) => c.sale && c.type === 'supra');
  assert(sold && plateOf(sold.id) !== plateOf('bang') && paintOf(sold) !== paintOf(bang) && !sold.damage);
  console.log('PASS a burnt car is towed, rebuilt and sold');
}
// The shops: reachable, never full to the last bay, nothing overlaps.
{
  for (const l of usedLots) {
    const way = route({ x: -128, z: -5, floor: 'G' }, l.desk);
    assert(way.length > 2 && dist(way.at(-1), l.desk) < 1);
    assert.equal(l.bays.length, display);
    assert(usedWalls(l).every((o) => walls.some((q) => q.x === o.x && q.z === o.z && q.w === o.w)));
    assert(!solid(l.desk.x, l.desk.z, 0.34) && solid(l.office.x, l.office.z + l.toStreet * 1.5, 0.34));
    for (let v = 0; v < 20; v += 1) assert(!solid(l.x, l.z + l.toStreet * v, 1.1), 'the way out');
  }
  at(p, -128, -5);
  for (let i = 0; i < 40; i++) later(w, 3);
  for (const l of usedLots) {
    const cars = forSale(w, l.id);
    assert(cars.length >= 5 && cars.length <= display, l.id + ' ' + cars.length);
    assert.equal(new Set(cars.map((c) => c.sale.bay)).size, cars.length);
    for (const [i, a] of cars.entries()) for (const b of cars.slice(i + 1)) assert(!vehiclesTouch(a, b));
  }
  assert(w.market.queue.length < 12);
}
// An older save has no market: what is missing comes back soon, once.
{
  const full = world(), count = (q, ai) => q.cars.filter((c) => !!c.ai === ai && !c.sale && c.home === undefined).length;
  let old = world();
  const me = join(old, 'local', 'Bia');
  old.cars = old.cars.filter((c, i) => !c.sale && (c.exhibit || c.type === 'bus' || c.ring !== undefined || c.police || i % 4 === 0));
  delete old.market;
  const before = count(old, false);
  old = JSON.parse(JSON.stringify(old));
  restoreCrowd(old);
  for (const [x, z] of [[1000, 900], [-1000, -1000]]) at(old.players[me.id], x, z), run(old, 700);
  // All but the bicycles, also the classics there is only one of
  assert(count(old, false) > before + 100 && count(old, false) >= count(full, false) - 4, `parked ${before} → ${count(old, false)} of ${count(full, false)}`);
  assert(count(old, true) >= count(full, true) - 8, 'traffic');
  assert(usedLots.every((l) => forSale(old, l.id).length === 8));
  const size = JSON.stringify(old.market).length;
  assert(size < 3000, 'small enough for a room: ' + size);
  const n = old.cars.length;
  restoreCrowd(old);
  assert.equal(old.cars.length, n, 'a second start adds nothing');
  console.log('PASS an older save fills up again:', before, '→', count(old, false), 'parked');
}
// Without it, as in a room whose server is older, nothing of this is offered.
{
  const bare = world(), me = join(bare, 'local', 'Bia');
  delete bare.market;
  bare.hour = 12;
  at(me, usedLots[0].desk.x, usedLots[0].desk.z);
  run(bare, 40);
  assert(action(bare, me) !== 'usedCars' && command(bare, me, 'own-u1') === 'busy');
}
console.log('PASS shops, prices, night and older rooms');
