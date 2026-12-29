// The extra services of the shops for used cars: a stolen car becomes legal for a
// tenth of its resale value, a GPS tells the player where a car is, the stripes of
// Laguna Tuning are free, and one order does all of it.
import assert from 'node:assert/strict';
const page = '../../../page/game/hydratation-city/';
const { action, command, garage, join, restoreCrowd, salePrice, step, vehicle, world } = await import(page + 'core.js');
const { dist, height } = await import(page + 'world.js');
const { usedLots } = await import(page + 'car-lots.js');
const { numberPlate, plateOf } = await import(page + 'car-market.js');
const { ownedModels, updateGps, fullOffer, gpsOffer, gpsPrice, legalOffer, paintOffer, trackedCars } = await import(page + 'car-services.js');
const { wrapOrder } = await import(page + 'speedway.js');
const at = (p, x, z) => Object.assign(p, { x, z, y: height(x, z), floor: 'G', v: 0 });
const run = (w, n = 20) => { for (let i = 0; i < n; i++) step(w, {}); };
const quiet = (p) => { p.wanted = 0; delete p.pursuit; };
const [shop, other] = usedLots;

function city() {
  const w = world(), p = join(w, 'local', 'Bia');
  Object.assign(w, { hour: 12, hourPaused: true });
  p.cash = 5000;
  return { w, p };
}
// Somebody's car at the kerb, taken and driven to the middle of the yard
function bring(w, p, id, type = 'sport', extra = {}, lot = shop) {
  const c = { ...vehicle(id, type, p.x + 40, p.z), ...extra }, spot = lot.at(0, 2);
  Object.assign(c, { x: spot.x, z: spot.z, y: height(spot.x, spot.z), a: Math.PI / 2 });
  w.cars.push(c);
  at(p, c.x + 2.2, c.z);
  const key = action(w, p);
  assert.equal(command(w, p, key), 'ok', key);
  quiet(p);
  assert.equal(command(w, p, 'exit'), 'ok');
  assert.equal(p.drove, id);
  return c;
}
const counter = (p, lot = shop) => at(p, lot.desk.x, lot.desk.z);

{
  const { w, p } = city(), c = bring(w, p, 'theirs', 'sport', { damage: 0.2 }), before = numberPlate(c);
  assert.equal(c.stolen, p.id);
  assert(!c.owner);
  // Not from the middle of the yard, away from the counter and from every car on sale
  w.cars = w.cars.filter((o) => !o.sale);
  assert.equal(command(w, p, 'legalize'), 'busy');
  counter(p);
  assert.equal(action(w, p), 'usedCars');
  const offer = legalOffer(w, p, salePrice), price = Math.round(salePrice(c) * 0.1);
  assert.equal(offer.car, c);
  assert.equal(offer.price, price);
  p.cash = price - 1;
  assert.equal(command(w, p, 'legalize'), 'poor');
  assert(!c.owner && c.stolen && p.cash === price - 1);
  p.cash = price + 7;
  w.hour = 22;
  assert.equal(command(w, p, 'legalize'), 'usedClosed');
  w.hour = 12;
  assert.equal(command(w, p, 'legalize'), 'legalized');
  assert.equal(p.cash, 7);
  assert(c.owner === p.id && c.stolen === undefined && !c.theft && !c.recover);
  assert(/^HC \d{4}$/.test(c.plate) && c.plate !== before && numberPlate(c) === c.plate);
  assert.equal(w.cars.filter((o) => numberPlate(o) === c.plate).length, 1, 'nobody else has this plate');
  assert.equal(command(w, p, 'legalize'), 'serviceOwned');
  assert.equal(p.cash, 7);
  // It is the player's from now on: no theft, and nobody else may take it.
  at(p, c.x + 2.2, c.z);
  assert.equal(action(w, p), 'enter');
  const q = join(w, 'other', 'Leo');
  at(q, c.x - 2.2, c.z);
  assert.notEqual(action(w, q), 'enter');
  const copy = JSON.parse(JSON.stringify(w));
  restoreCrowd(copy);
  const saved = copy.cars.find((o) => o.id === c.id);
  assert(saved.owner === p.id && saved.plate === c.plate, 'after a reload too');
  console.log('PASS a stolen car becomes legal for a tenth of', '$' + salePrice(c), before, '→', c.plate);
}
{
  // What they do not touch
  const { w, p } = city();
  counter(p);
  assert.equal(command(w, p, 'legalize'), 'serviceNoCar');
  assert.equal(command(w, p, 'installGps'), 'serviceNoCar');
  const c = bring(w, p, 'mission', 'sport');
  counter(p);
  p.job = { id: 'x', kind: 'heist', car: c.id, goal: { x: 0, z: 0 } };
  assert.equal(command(w, p, 'legalize'), 'serviceJob');
  assert.equal(command(w, p, 'installGps'), 'serviceJob');
  p.job = null;
  c.loan = p.id;
  assert.equal(command(w, p, 'legalize'), 'serviceRefused');
  assert.equal(command(w, p, 'installGps'), 'serviceRefused');
  delete c.loan;
  Object.assign(c, { x: c.x + 300 });
  assert.equal(command(w, p, 'legalize'), 'serviceNoCar', 'left outside');
  const lorry = bring(w, p, 'lorry', 'boxTruck');
  counter(p);
  assert.equal(command(w, p, 'legalize'), 'serviceRefused', lorry.type);
  assert.equal(p.cash, 5000);
  delete w.market;
  assert.equal(command(w, p, 'legalize'), 'busy', 'rooms without a market');
  console.log('PASS no car, a job, a loan, a lorry and an older room');
}
{
  // GPS: a stolen car, then one that was bought right there
  const { w, p } = city(), c = bring(w, p, 'left', 'gtr');
  counter(p);
  assert.equal(command(w, p, 'installGps'), 'gpsInstalled');
  assert.equal(p.cash, 5000 - gpsPrice);
  assert.equal(command(w, p, 'installGps'), 'gpsFitted');
  const sale = w.cars.filter((o) => o.sale?.shop === shop.id).sort((a, b) => a.sale.price - b.sale.price)[0];
  p.cash = sale.sale.price + gpsPrice;
  assert.equal(command(w, p, 'own-' + sale.id), 'usedBought');
  assert.equal(gpsOffer(w, p).car, sale);
  assert.equal(command(w, p, 'installGps'), 'gpsInstalled');
  assert.equal(p.cash, 0);
  assert.deepEqual(trackedCars(p).map((o) => o.id).sort(), [c.id, sale.id].sort());
  // Left far away
  Object.assign(c, { x: 900, z: -700, y: height(900, -700) });
  run(w);
  assert(dist(p.gps[c.id], c) < 0.2 && p.gps[c.id].plate === plateOf(c.id));
  assert(!p.gps[c.id].taken);
  // Taken by somebody else
  const q = join(w, 'other', 'Leo');
  at(q, c.x + 2.2, c.z);
  assert.equal(command(w, q, 'enter'), 'ok');
  c.x += 60;
  run(w);
  assert(p.gps[c.id].taken && dist(p.gps[c.id], c) < 1.5);
  delete c.driver;
  // Many other cars left behind do not make this one disappear.
  for (let i = 0; i < 30; i++) w.cars.push({ ...vehicle('old' + i, 'car', -1500 + i * 8, 1500), stolen: p.id, left: 0 });
  Object.assign(q, { online: false });
  w.tick += 40 * 1800;
  run(w, 900);
  assert(w.cars.includes(c), 'the car with a GPS stays');
  assert(w.cars.filter((o) => /^old/.test(o.id)).length < 30, 'the others go');
  // In the garage it is still on the map, sold it is gone.
  w.cars.splice(w.cars.indexOf(sale), 1);
  const g = garage(p);
  p.storage = [{ ...sale, ...g, y: height(g.x, g.z), stored: true }];
  run(w);
  assert(dist(p.gps[sale.id], g) < 0.2);
  p.storage = [];
  w.cars.splice(w.cars.indexOf(c), 1);
  run(w);
  assert.equal(p.gps, undefined);
  console.log('PASS a GPS follows a car that was left, taken, stored and sold');
}
const red = { bodyColor: 0xe01528, pattern: 1, ink: '#ffffff' }, blue = { bodyColor: 0x0000ff, pattern: 3, ink: '#ffcf08' };
const looks = (c, { bodyColor, pattern, ink }) => {
  assert.equal(c.bodyColor, bodyColor);
  assert.deepEqual(c.mods?.vinyl, pattern ? { pattern, ink } : undefined);
};
{
  // Paint and stripes, for free, on a stolen car too
  const { w, p } = city(), dye = wrapOrder(red, 'dye');
  assert(dye.length <= 18 && wrapOrder(red, 'all').length <= 18, 'fits in a room');
  counter(p);
  assert.equal(command(w, p, dye), 'serviceNoCar');
  const c = bring(w, p, 'dull', 'sport', { paint: 'red' });
  w.cars = w.cars.filter((o) => !o.sale);
  assert.equal(command(w, p, dye), 'busy', 'only at the counter');
  counter(p);
  w.hour = 22;
  assert.equal(command(w, p, dye), 'usedClosed');
  w.hour = 12;
  for (const wrong of ['dye-v', 'dye-vzzzzzz1ffffff', 'dye-ve015289ffffff', 'all-v', wrapOrder(red)]) assert.equal(command(w, p, wrong), 'busy', wrong);
  assert.equal(c.bodyColor, undefined);
  assert.equal(command(w, p, dye), 'repainted');
  looks(c, red);
  assert(!c.paint && !c.owner && c.stolen === p.id && p.cash === 5000);
  assert.equal(command(w, p, wrapOrder({ ...blue, pattern: 0 }, 'dye')), 'repainted');
  looks(c, { ...blue, pattern: 0 });
  // A taxi keeps its colours.
  c.x += 300;
  const cab = bring(w, p, 'cab', 'taxi');
  counter(p);
  assert.equal(paintOffer(w, p).car, cab);
  assert.equal(command(w, p, dye), 'paintRefused');
  console.log('PASS paint and stripes at the counter');
}
{
  // Everything at once
  const { w, p } = city(), c = bring(w, p, 'whole', 'sport'), before = numberPlate(c), all = wrapOrder(red, 'all');
  counter(p);
  const legal = Math.round(salePrice(c) * 0.1), offer = fullOffer(w, p, salePrice);
  assert.deepEqual([offer.car, offer.legal, offer.gps, offer.paint, offer.price], [c, legal, gpsPrice, true, legal + gpsPrice]);
  p.cash = offer.price - 1;
  assert.equal(command(w, p, all), 'poor');
  assert(!c.owner && !p.gps && c.bodyColor === undefined && p.cash === offer.price - 1, 'all or nothing');
  p.cash = offer.price + 5;
  assert.equal(command(w, p, 'fullService'), 'busy', 'it needs the colours');
  assert.equal(command(w, p, all), 'fullReady');
  assert(p.cash === 5 && c.owner === p.id && !c.stolen && numberPlate(c) !== before);
  assert(p.gps[c.id].plate === c.plate && p.gps[c.id].bodyColor === red.bodyColor);
  looks(c, red);
  assert.equal(command(w, p, all), 'fullDone');
  assert.equal(p.cash, 5);
  // What was done before is not charged again.
  c.x += 300;
  const half = bring(w, p, 'half', 'gtr');
  counter(p);
  p.cash = 9000;
  assert.equal(command(w, p, 'installGps'), 'gpsInstalled');
  p.cash = Math.round(salePrice(half) * 0.1);
  assert.equal(fullOffer(w, p, salePrice).gps, 0);
  assert.equal(command(w, p, wrapOrder(blue, 'all')), 'fullReady');
  assert(p.cash === 0 && half.owner === p.id);
  looks(half, blue);
  half.x += 300;
  const mine = bring(w, p, 'mine', 'mustang', { owner: p.id });
  counter(p);
  p.cash = gpsPrice;
  const plate = numberPlate(mine);
  assert.equal(fullOffer(w, p, salePrice).legal, 0);
  assert.equal(command(w, p, wrapOrder(blue, 'all')), 'fullReady');
  assert(p.cash === 0 && numberPlate(mine) === plate && p.gps.mine);
  // Papers and a GPS for a taxi, without the paint
  mine.x += 300;
  const cab = bring(w, p, 'cab', 'taxi');
  counter(p);
  p.cash = 9000;
  assert.equal(fullOffer(w, p, salePrice).paint, false);
  assert.equal(command(w, p, 'fullService'), 'fullReady');
  assert(cab.owner === p.id && p.gps.cab && cab.bodyColor === undefined);
  // The same refusals
  cab.x += 300;
  const lorry = bring(w, p, 'lorry', 'boxTruck');
  counter(p);
  assert.equal(command(w, p, all), 'serviceRefused', lorry.type);
  delete w.market;
  assert.equal(command(w, p, all), 'busy', 'rooms without a market');
  console.log('PASS everything at once for', '$' + offer.price + ', and only what is missing');
}
{
  // Right by the counter the seller comes first, beside the car the car does.
  const { w, p } = city(), c = bring(w, p, 'close', 'car', {}, other), front = other.at(0, -14 + 12);
  Object.assign(c, { x: front.x, z: front.z });
  counter(p, other);
  assert.equal(action(w, p), 'usedCars');
  at(p, c.x + 2.1, c.z + 0.5);
  assert.equal(action(w, p), 'enter');
  console.log('PASS the counter and a car parked in front of it');
}

{
  const p = { id: 'driver', online: true, storage: [{ type: 'rx7' }] };
  const w = { tick: 4, players: { driver: p }, cars: [
    { type: 'suv', owner: p.id }, { type: 'suv', owner: p.id },
    { type: 'gtr', owner: 'other' }, { type: 'mustang', loan: p.id },
  ], towed: [{ type: 'hilux', owner: p.id }] };
  updateGps(w);
  assert.deepEqual(new Set(p.ownedModels), new Set(['suv', 'rx7', 'hilux']));
  w.cars.splice(0, 2);
  updateGps(w);
  assert.deepEqual(ownedModels(w, p), new Set(['rx7', 'hilux']));
  assert(!p.ownedModels.includes('suv'));
  console.log('PASS owned models in storage, on tow and outside room view, excluding loans and other owners');
}
