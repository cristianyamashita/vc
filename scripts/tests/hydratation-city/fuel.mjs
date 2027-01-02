// Fuel without a page: the places of the stations, tanks and use, paying at a pump and at a
// charger, the empty tank and the pickup, stolen cars, and stations that pay their owner.
import assert from 'node:assert/strict';
const game = new URL('../../../page/game/hydratation-city/', import.meta.url);
const load = (f) => import(new URL(f, game));
const C = await load('core.js'), F = await load('fuel.js'), W = await load('world.js'), D = await load('drivetrain.js');
const { stations, stationById, islands, pumpAt } = await load('fuel-stations.js');
const { dayTicks } = await load('estate.js');
const { hypot, PI, abs } = Math;

// A car with the player in it and nothing else around
function scene(x, z, a = 0, { type = 'car', floor = 'G', y, fuel = 0.5 } = {}) {
  const w = C.world(), p = C.join(w, 'me', 'Me');
  w.traffic = [];
  w.cars = w.cars.filter((o) => hypot(o.x - x, o.z - z) > 25);
  const c = { id: 't1', type, x, z, a, floor, y: y ?? W.height(x, z), v: 0, damage: 0, driver: p.id, fuel };
  w.cars.push(c);
  Object.assign(p, { x, z, a, floor, y: c.y, cash: 1000 });
  return { w, p, c };
}
const run = (w, p, n, input = {}, stop) => { for (let i = 0; i < n; i++) { C.step(w, { [p.id]: input }); if (stop?.()) return i; } return n; };
const pump = (s, i = 0) => { const o = s.pumps[i]; return s.at(o.u, o.v + 2.05); };

// ------------------------------------------------------------------ Where they are
assert.equal(stations.length, 14);
assert.equal(stations.filter((s) => s.ring).length, 4);
const central = stations.filter((s) => s.area === 'Central' || /^central/.test(s.id));
assert.equal(central.length, 2);
assert(central.some((s) => s.x < 0) && central.some((s) => s.x > 0), 'One on each side of the river');
for (const s of stations) {
  for (let i = 0; i < 4; i++) {
    const q = pump(s, i);
    assert(!W.solid(q.x, q.z, 1, true), s.id + ' pump ' + i);
    const { w, p } = scene(q.x, q.z, s.a + PI / 2);
    assert.equal(C.action(w, p), 'refuel', s.id);
  }
  for (const c of s.chargers) assert(!W.solid(c.x, c.z, 1, true), s.id + ' charger');
}
for (const kind of ['station', 'building', 'home']) assert(F.chargers.some((c) => c.kind === kind), kind);

// ------------------------------------------------------------------ Tanks and use
for (const type of D.vehicleTypes ?? []) if (F.usesFuel({ type })) assert(F.tankOf({ type }).size > 20, type);
const km = (type) => F.range({ id: 'a', type, fuel: 1 }) / 1000, tank = (type) => F.tankOf({ type });
assert.equal(tank('vezel').distance, 25);
assert(km('vezel') > km('car') * 1.3, 'The hybrid goes much farther');
assert(tank('ferrari').distance < tank('car').distance && tank('ferrari').size > tank('car').size);
assert(F.isElectric({ type: 'model3' }) && !F.isElectric({ type: 'vezel' }));
assert.equal(km('car'), 700, 'The range is the tank times the average');
// 3 km take what the average says, at any speed and with nitro too.
for (const type of ['fordGT', 'car', 'vezel', 'model3'])
  for (const v of [10, 30, 80]) {
    const c = { id: 'a', type, fuel: 1, v, nitroUntil: 1e9 }, { size, distance } = tank(type);
    for (let i = 0; i < 600; i++) F.burn(c, 5);
    assert(abs((1 - c.fuel) * size - 3 / distance) < 1e-6, type + ' at ' + v);
  }
{
  const { w, p, c } = scene(560, -4.5), x = c.x;
  run(w, p, 300, { go: 1 });
  assert(c.x - x > 50);
  const used = (0.5 - c.fuel) * F.tankOf(c).size, due = (c.x - x) / 1000 / F.tankOf(c).distance;
  assert(abs(used / due - 1) < 0.02, used + ' instead of ' + due);
}
// Parked cars have between half a tank and 90%, always the same for the same car.
for (let i = 0; i < 400; i++) { const v = F.fuelOf({ id: 'n' + i, type: 'car' }); assert(v >= 0.5 && v <= 0.9); assert.equal(v, F.fuelOf({ id: 'n' + i, type: 'car' })); }
assert.equal(F.fuelOf({ id: 'x', type: 'car', loan: true }), 1);

// ------------------------------------------------------------------ At the pump
{
  const s = stationById('nova'), q = pump(s, 2), { w, p, c } = scene(q.x, q.z, s.a + PI / 2, { fuel: 0.2 });
  const { full, missing } = F.quote(w, p, c);
  assert(abs(full - missing * F.prices.petrol) <= 1);
  C.command(w, p, 'fuel:20');
  assert.equal(p.cash, 980);
  assert(abs(c.fuel - (0.2 + 20 / 1.6 / F.tankOf(c).size)) < 0.01);
  p.cash = 0;
  assert.equal(C.command(w, p, 'fuel:full'), 'poor');
  p.cash = 1000;
  assert.equal(C.command(w, p, 'fuel:full'), 'refuelled');
  assert(c.fuel > 0.99 && p.cash < 1000 && p.cash > 900);
  assert.notEqual(C.action(w, p), 'refuel');
  assert.notEqual(C.command(w, p, 'fuel:full'), 'refuelled');
  // A car that moves is not served, and neither is a Tesla at a pump.
  c.fuel = 0.3, c.v = 6;
  assert.notEqual(C.action(w, p), 'refuel');
  c.v = 0, c.type = 'model3';
  assert.notEqual(C.action(w, p), 'refuel');
}
{
  const o = stationById('sora').chargers[0], { w, p, c } = scene(o.x, o.z, o.a, { type: 'model3', fuel: 0.3 });
  assert.equal(C.action(w, p), 'refuel');
  assert.equal(C.command(w, p, 'fuel:full'), 'charged');
  assert(c.fuel > 0.99);
}

// ------------------------------------------------------------------ The empty tank
{
  const { w, p, c } = scene(560, -4.5, 0, { fuel: 0.0008 });
  run(w, p, 1800, { go: 1 }, () => c.fuel <= 0 && c.v === 0);
  assert.equal(c.fuel, 0);
  assert.equal(c.v, 0);
  assert.equal(C.action(w, p), 'noFuel');
  run(w, p, 60, { go: 1 });
  assert.equal(c.v, 0, 'It does not start again');
  p.cash = 10;
  assert.equal(C.command(w, p, 'fuel:help'), 'poor');
  p.cash = 1000;
  assert.equal(C.command(w, p, 'fuel:help'), 'fuelComing');
  assert.equal(p.cash, 1000 - F.helpCost(c));
  assert(F.helpCost(c) > 8 * F.prices.petrol * 5, 'Help costs more than a pump');
  const phases = new Set();
  run(w, p, 90 * 30, {}, () => { const u = w.crews.find((o) => o.kind === 'fuel'); if (u) phases.add(u.phase); return c.fuel > 0; });
  for (const phase of ['drive', 'open', 'work']) assert(phases.has(phase), phase);
  assert(c.fuel > 0.05 && c.fuel < 0.4 && !c.help);
  const x = c.x;
  run(w, p, 90, { go: 1 });
  assert(c.x > x + 1, 'It drives again');
  // The next station is within reach of what they brought.
  const near = Math.min(...stations.map((s) => hypot(s.x - c.x, s.z - c.z)));
  assert(F.range(c) > near * 2);
}

// ------------------------------------------------------------------ For sale
{
  const { w, p } = scene(0, 0), agency = { x: W.agencyCounter.x, z: 26.8 };
  w.cars = w.cars.filter((c) => c.id !== 't1');
  const s = stationById('delta');
  p.cash = s.price + 100;
  assert.notEqual(C.command(w, p, 'st:buy:delta'), 'stationBought', 'Only at the counter');
  Object.assign(p, { x: agency.x, z: agency.z, floor: 'G', y: W.height(agency.x, agency.z) });
  w.hour = 12;
  p.cash = 100;
  assert.equal(C.command(w, p, 'st:buy:delta'), 'poor');
  p.cash = s.price + 100;
  assert.equal(C.command(w, p, 'st:buy:delta'), 'stationBought');
  assert.equal(p.cash, 100);
  assert.equal(F.ownerOf(w, 'delta') !== undefined, true);
  const other = C.join(w, 'you', 'You');
  Object.assign(other, { x: p.x, z: p.z, y: p.y, floor: 'G', cash: 9e6 });
  assert.notEqual(C.command(w, other, 'st:buy:delta'), 'stationBought', 'One owner');
  // One payment per day, by what was sold on that day
  const deed = F.stationDeed(p, 'delta'), gains = [];
  for (let day = 0; day < 12; day++) {
    w.tick = deed.next + 1;
    const cash = p.cash;
    C.step(w, {}); run(w, p, 31);
    gains.push(p.cash - cash);
  }
  const mean = gains.reduce((a, b) => a + b) / gains.length;
  assert(gains.every((g) => g > 0), gains.join());
  assert(new Set(gains).size > 6, 'The days differ');
  assert(mean > s.price * 0.02 && mean < s.price * 0.04, String(mean));
  // A save and back
  const saved = JSON.parse(JSON.stringify(p.stations));
  C.restoreCrowd?.(w);
  assert.deepEqual(JSON.parse(JSON.stringify(p.stations)), saved);
  const cash = p.cash, offer = F.stationOffer(w, deed, dayTicks);
  Object.assign(p, { x: agency.x, z: agency.z, floor: 'G' });
  assert.equal(C.command(w, p, 'st:sell:delta'), 'stationSold');
  assert.equal(p.cash, cash + offer);
  assert.equal(F.ownerOf(w, 'delta'), undefined);
}
assert(islands.length * pumpAt.length === 4);
console.log('Fuel passed: 14 stations, ' + F.chargers.length + ' chargers, tanks, pumps, help and sales');
