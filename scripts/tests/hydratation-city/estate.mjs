// The rules of the real estate office: prices, the showcase, buying, selling, renting, tenants,
// the main home, what older saves become and what the neighbours do with their cars.
import assert from 'node:assert/strict';
const page = '../../../page/game/hydratation-city/';
const { world, join, step, command, action, pose, restoreCrowd, garage, vehicle } = await import(page + 'core.js');
const E = await import(page + 'estate.js');
const { agency, agencyShop, agencyCounter, dist, height, home, solid } = await import(page + 'world.js');
const { addresses, visit, visitPose } = await import(page + 'addresses.js');
const { seatsIn } = await import(page + 'places.js');
// On a seat of a flat, or of the one of a neighbour on the same floor
const atHome = ({ a, level }, other = false) => {
  const floor = `I:${a.id}:${level}`, { x, y, z } = seatsIn(visit(floor)).find((q) => !!q.other === other);
  return { x, y, z, floor };
};
const { spots } = await import(page + 'home-parking.js');
const { crown, sheds } = await import(page + 'roofs.js');
const { strings } = await import(page + 'strings.js');
const { interiorKey, propertyAt } = await import(page + 'properties.js');
const { tasks } = await import(page + 'tutor-tasks.js');
const { sexOf } = await import(page + 'character.js');
const day = E.dayTicks;

function setup(cash = 1e6) {
  const w = world(), p = join(w, 'local', 'Sol');
  Object.assign(w, { cars: [], people: [], hour: 12, hourPaused: true });
  delete w.market;
  p.cash = cash;
  Object.assign(p, pose(agency.x, 26.8, Math.PI / 2));
  return { w, p };
}
// Whole days go by at once; the last second is played.
function later(w, days) {
  const until = w.tick + Math.round(days * day);
  w.tick = until - 45;
  while (w.tick < until + 40) step(w, {});
}
const one = (w, kind) => E.showcase(w).find((o) => o.kind === kind);

{ // The office is a shop of the avenue: level ground, a way in and a counter.
  for (const x of [-7, 0, 7]) for (const z of [21, 27, 32]) assert.equal(height(agency.x + x, z), 0);
  for (let z = 14; z < agencyCounter.z - 1; z += 0.5) assert(!solid(agency.x, z, 0.35), `way in ${z}`);
  assert(solid(agency.x, agencyCounter.z, 0.35) && solid(agency.x + 5, agencyShop.z - 6, 0.35));
  const { w, p } = setup();
  assert.equal(action(w, p), 'agency');
  assert.equal(command(w, p, 'use'), 'agency');
  w.hour = 21;
  assert.notEqual(action(w, p), 'agency');
  assert.equal(command(w, p, 're:buy:' + one(w, 'flat').id), 'busy');
  // The ladders of the other roofs keep their numbers.
  assert(!sheds.some((b) => dist(b, agencyShop) < 5));
  assert(crown);
}
{ // Prices: the table is the average of each kind, and no home is more than 20% away.
  const table = { trailer: 12000, compact: 30000, flat: 45000, town: 90000, beach: 220000, mansion: 400000, penthouse: 600000, lake: 1540000 };
  assert.deepEqual(Object.keys(E.kinds), Object.keys(table));
  for (const [kind, price] of Object.entries(table)) {
    const list = E.allHomes().filter((o) => o.kind === kind), sum = list.reduce((n, o) => n + o.price, 0) / list.length;
    assert((kind === 'lake' ? list.length === 5 : list.length > 25) && Math.abs(sum / price - 1) < 0.005, `${kind} ${sum}`);
    for (const o of list) {
      if (kind !== 'lake') assert(o.price >= price * 0.79 && o.price <= price * 1.21);
      assert(Math.abs(o.rent - o.price * 0.03) <= 5.01);
      const door = E.doorOf(o.id);
      assert(Number.isFinite(door.x + door.z + door.y) && strings[door.place], o.id);
      // An order fits in the longest key that a room accepts.
      assert(('re:rent:' + o.id).length <= 18 && ('re:live:' + o.id).length <= 18);
    }
  }
  assert.equal(new Set(E.allHomes().map((o) => o.id)).size, E.allHomes().length);
}
{ // The mansions at the lake: a price each, shown every day until somebody has them.
  const { w, p } = setup(5e6), lakes = () => E.showcase(w).filter((o) => o.kind === 'lake');
  const named = Object.fromEntries(lakes().map((o) => [o.b.mansion.id, o]));
  assert.deepEqual(Object.fromEntries(Object.entries(named).map(([id, o]) => [id, [o.price, o.rent]]).sort()), {
    aurora: [1500000, 45000], brisa: [1200000, 36000], coral: [2000000, 60000], duna: [1350000, 40500], estrela: [1650000, 49500],
  });
  for (const at of [3, 40, 400]) w.tick = at * day, assert.equal(lakes().length, 5);
  for (const o of Object.values(named)) {
    assert(o.pool && o.parking === 'garage' && E.bayOf(o.id).stall === 'garage');
    const q = { ...p, ...E.doorOf(o.id) };
    assert(!solid(q.x, q.z, 0.3) && E.offerAt(w, q) === o, o.b.mansion.id);
    // At the door one looks at the house.
    assert((o.b.z - q.z) * Math.sin(q.a) > 0);
  }
  const { coral, duna } = named;
  assert.equal(command(w, p, 're:buy:' + coral.id), 'estateBought');
  assert.equal(p.cash, 3e6);
  assert.deepEqual([lakes().length, lakes().includes(coral)], [4, false]);
  // Nobody else gets it, and the day changes nothing.
  const q = join(w, 'other', 'Lua');
  Object.assign(q, pose(agency.x + 1, 26.8), { cash: 5e6 });
  assert.equal(command(w, q, 're:buy:' + coral.id), 'estateGone');
  w.tick += day;
  assert.equal(lakes().length, 4);
  assert.equal(command(w, q, 're:rent:' + duna.id), 'estateRented');
  assert.equal(lakes().length, 3);
  // To live there: inside it is theirs, with its own colours and its garage.
  assert.equal(command(w, p, 're:live:' + coral.id), 'estateMain');
  assert(dist(garage(p), coral.b) < 40);
  Object.assign(p, pose(coral.b.x, coral.b.z), { floor: 'H0', y: coral.b.y });
  assert.deepEqual([E.homeAt(p), propertyAt(p), interiorKey(p)], [coral.id, 'lake', coral.id]);
  assert.equal(command(w, p, 'style.01'), 'delivered');
  assert(w.decor[coral.id]);
  // The save keeps it, and a sale brings it back to the showcase.
  E.restoreEstate(w);
  assert.equal(E.holder(w, coral.id), p.lot);
  Object.assign(p, pose(agency.x, 26.8, Math.PI / 2));
  assert.equal(command(w, p, 're:sell:' + coral.id), 'estateSold');
  assert(lakes().includes(coral));
}
{ // The showcase: 24 homes, the same all day and others on the next one.
  const { w, p } = setup();
  const { showcase } = E, drawn = (w) => showcase(w).filter((o) => o.kind !== 'lake'), list = drawn(w).map((o) => o.id);
  assert.equal(list.length, 24);
  w.tick = day - 2;
  assert.deepEqual(drawn(w).map((o) => o.id), list);
  w.tick = day;
  assert(drawn(w).filter((o) => list.includes(o.id)).length < 6);
  const other = E.allHomes().find((o) => o.kind === 'flat' && !E.showcase(w).includes(o));
  assert.equal(command(w, p, 're:buy:' + other.id), 'estateGone');
  assert.equal(command(w, p, 're:buy:nothing'), 'busy');
}
{ // Buying, what it is worth, and selling: a profit from the sixth day.
  const { w, p } = setup(100000), o = one(w, 'town');
  assert.equal(command(w, p, 're:buy:' + one(w, 'mansion').id), 'poor');
  assert.equal(command(w, p, 're:buy:' + o.id), 'estateBought');
  assert.equal(p.cash, 100000 - o.price);
  assert.deepEqual(p.deeds, [{ id: o.id, kind: 'town', paid: o.price, since: w.tick, level: 0, works: [] }]);
  assert.equal(p.primary, undefined);
  assert.equal(command(w, p, 're:buy:' + o.id), 'busy');
  assert(!E.showcase(w).includes(o));
  // Nobody else can have it.
  const q = join(w, 'other', 'Lua');
  Object.assign(q, pose(agency.x + 1, 26.8), { cash: 1e6 });
  assert.equal(command(w, q, 're:buy:' + o.id), 'estateGone');
  assert.equal(command(w, q, 're:sell:' + o.id), 'busy');
  assert.equal(command(w, q, 're:live:' + o.id), 'busy');
  const [deed] = p.deeds, start = w.tick;
  for (const [days, share] of [[0, 1], [0.99, 1], [1, 1.01], [5, 1.05], [6, 1.06], [50, 1.5], [90, 1.5]]) {
    w.tick = start + Math.round(days * day);
    assert.equal(E.worth(w, deed), Math.round(o.price * share), `day ${days}`);
  }
  w.tick = start + 5 * day;
  assert(E.saleOffer(w, deed) < o.price);
  w.tick = start + 6 * day;
  assert(E.saleOffer(w, deed) > o.price);
  // Works done on it one day count as money that was put in.
  assert.equal(E.worth(w, { ...deed, works: [{ cost: 10000 }] }), Math.round((o.price + 10000) * 1.06));
  const before = p.cash, sum = E.saleOffer(w, deed);
  assert.equal(command(w, p, 're:sell:' + o.id), 'estateSold');
  assert.equal(p.cash, before + sum);
  assert(!p.deeds.length && E.holder(w, o.id) === undefined);
}
{ // The main home: from the office, or from inside; the way home leads to it.
  const { w, p } = setup();
  const flat = one(w, 'flat'), beach = one(w, 'beach');
  for (const o of [flat, beach]) assert.equal(command(w, p, 're:buy:' + o.id), 'estateBought');
  assert.equal(command(w, p, 're:live:' + flat.id), 'estateMain');
  assert.equal(p.primary, flat.id);
  Object.assign(p, pose(0, -8));
  assert.equal(command(w, p, 're:live:' + beach.id), 'busy');
  assert.equal(command(w, p, 'reset'), 'ok');
  assert(dist(p, E.doorOf(flat.id)) < 3);
  // The landing and the apartment across it belong to others.
  Object.assign(p, visitPose(flat.a, flat.level));
  if (flat.level) assert.equal(E.homeAt(p), undefined);
  Object.assign(p, atHome(flat, true));
  assert.equal(E.homeAt(p), undefined);
  Object.assign(p, atHome(flat));
  assert.equal(E.homeAt(p), flat.id);
  assert.equal(propertyAt(p), 'flat');
  // Another floor of the same building is somebody else's.
  Object.assign(p, visitPose(flat.a, flat.level ? 0 : 1));
  assert.equal(E.homeAt(p), undefined);
  const { b } = beach;
  Object.assign(p, pose(b.x, b.z), { floor: 'H0', y: b.y });
  assert.equal(E.homeAt(p), beach.id);
  assert.equal(command(w, p, 're:live:' + beach.id), 'estateMain');
  assert.deepEqual([E.residence(p).x, E.residence(p).z], [E.doorOf(beach.id).x, E.doorOf(beach.id).z]);
  // Back to Nova, from inside that house
  const h = home(p.lot);
  Object.assign(p, pose(h.x, h.z), { floor: 'H0' });
  assert.equal(E.homeAt(p), 'home');
  assert.equal(command(w, p, 're:live:home'), 'estateMain');
  assert.equal(E.residence(p).place, 'home');
  // Selling the main home does the same.
  Object.assign(p, pose(agency.x, 26.8));
  command(w, p, 're:live:' + flat.id);
  assert.equal(command(w, p, 're:sell:' + flat.id), 'estateSold');
  assert.equal(p.primary, undefined);
}
{ // Renting: today is paid now, and every day after that while one plays.
  const { w, p } = setup(100000), o = one(w, 'compact');
  assert.equal(command(w, p, 're:rent:' + o.id), 'estateRented');
  assert.equal(p.cash, 100000 - o.rent);
  assert.equal(p.primary, o.id);
  assert(!E.showcase(w).includes(o));
  later(w, 1);
  assert.equal(p.cash, 100000 - 2 * o.rent);
  assert.equal(p.estateNote.key, 'rentPaid');
  // Not while the player is away, and only one day when they are back
  p.online = false;
  w.tick += 5 * day;
  for (let i = 0; i < 60; i++) step(w, {});
  assert.equal(p.cash, 100000 - 2 * o.rent);
  p.online = true;
  for (let i = 0; i < 60; i++) step(w, {});
  assert.equal(p.cash, 100000 - 3 * o.rent);
  // Another rental ends the first one, and the same home can be bought later on.
  const flat = one(w, 'flat');
  Object.assign(p, pose(agency.x, 26.8));
  assert.equal(command(w, p, 're:rent:' + flat.id), 'estateRented');
  assert.equal(E.holder(w, o.id), undefined);
  assert.equal(p.primary, flat.id);
  w.tick += 3 * day;
  assert.equal(command(w, p, 're:buy:' + flat.id), 'estateBought');
  assert(!p.lease && p.primary === flat.id && E.holder(w, flat.id) === p.lot);
}
{ // Tenants: one comes within a day, pays 3% of the price at the end of each day and leaves.
  const { w, p } = setup(), o = one(w, 'town');
  assert.equal(command(w, p, 're:let:' + o.id), 'busy');
  command(w, p, 're:buy:' + o.id);
  command(w, p, 're:live:' + o.id);
  const [deed] = p.deeds, cash = p.cash;
  assert.equal(command(w, p, 're:let:' + o.id), 'estateLet');
  assert.equal(p.primary, undefined);
  assert.equal(command(w, p, 're:let:' + o.id), 'busy');
  const wait = deed.let.next - w.tick;
  assert(wait >= day / 6 - 1 && wait <= day && !E.tenanted(deed));
  later(w, 1);
  assert(E.tenanted(deed) && deed.let.left >= 5 && deed.let.left <= 10);
  assert.equal(E.income(deed), o.rent);
  // Nobody pays on arrival, and the owner cannot live there now.
  assert.equal(p.cash, cash);
  assert.equal(command(w, p, 're:live:' + o.id), 'busy');
  const days = deed.let.left;
  for (let i = 1; i <= days; i++) {
    w.tick = deed.let.next - 5;
    for (let j = 0; j < 40; j++) step(w, {});
    assert.equal(p.cash, cash + i * o.rent, `day ${i}`);
    assert.equal(p.estateNote.key, i < days ? 'tenantPaid' : 'tenantLeft');
    assert.equal(p.estateNote.sum, o.rent);
  }
  // The office looks for another one without being asked.
  assert.equal(deed.earned, days * o.rent);
  assert(deed.let && !E.tenanted(deed));
  assert.equal(command(w, p, 're:free:' + o.id), 'estateFree');
  assert.equal(command(w, p, 're:free:' + o.id), 'busy');
  assert(!deed.let);
  later(w, 2);
  assert.equal(p.cash, cash + days * o.rent);
}
{ // The example of the proposal: let for nine days and sold on the tenth.
  const { w, p } = setup(), o = one(w, 'town'), cash = p.cash;
  command(w, p, 're:buy:' + o.id);
  const [deed] = p.deeds, start = w.tick;
  deed.let = { next: start + day, who: 3, left: 10 };
  for (let i = 1; i <= 9; i++) w.tick = start + i * day - 5, Array.from({ length: 40 }, () => step(w, {}));
  w.tick = start + 10 * day;
  assert.equal(command(w, p, 're:sell:' + o.id), 'estateSold');
  assert.equal(p.cash - cash, 9 * o.rent + Math.round(Math.round(o.price * 1.1) * 0.95) - o.price);
}
{ // Ending a contract never pays the day that has begun, and neither does an absence.
  const { w, p } = setup(), flat = one(w, 'flat'), trailer = one(w, 'trailer');
  for (const o of [flat, trailer]) command(w, p, 're:buy:' + o.id), command(w, p, 're:let:' + o.id);
  const [a, b] = p.deeds, cash = p.cash;
  a.let = { next: w.tick + day, who: 1, left: 5 }, b.let = { next: w.tick + day, who: 2, left: 5 };
  p.online = false;
  w.tick += 4 * day;
  for (let i = 0; i < 60; i++) step(w, {});
  assert.equal(p.cash, cash);
  p.online = true;
  for (let i = 0; i < 60; i++) step(w, {});
  // One day of both homes, in a single notice
  assert.equal(p.cash, cash + flat.rent + trailer.rent);
  assert.equal(p.estateNote.sum, flat.rent + trailer.rent);
  assert.deepEqual([a.let.left, b.let.left], [4, 4]);
  w.tick += day / 2;
  // From the street nothing can be arranged; from inside the home it can.
  Object.assign(p, pose(0, -8));
  assert.equal(command(w, p, 're:free:' + flat.id), 'busy');
  Object.assign(p, atHome(flat));
  assert.equal(command(w, p, 're:free:' + flat.id), 'estateFree');
  assert.equal(command(w, p, 're:free:' + trailer.id), 'busy');
  assert.equal(command(w, p, 're:let:' + flat.id), 'estateLet');
  // Moving in while nobody has come takes the offer back.
  assert.equal(command(w, p, 're:live:' + flat.id), 'estateMain');
  assert(!a.let && p.primary === flat.id);
  assert.equal(p.cash, cash + flat.rent + trailer.rent);
  // It is all in a saved game, and a rented home of somebody else cannot be let.
  const again = restoreCrowd(JSON.parse(JSON.stringify(w))) ?? w;
  assert.equal(E.tenanted(again.players[p.id].deeds[1]), true);
  const q = join(w, 'other', 'Lua'), home2 = one(w, 'compact');
  Object.assign(q, pose(agency.x, 26.8), { cash: 1e5 });
  command(w, q, 're:rent:' + home2.id);
  assert.equal(command(w, q, 're:let:' + home2.id), 'busy');
}
{ // A home of an older save pays by what it cost then.
  const { w, p } = setup();
  p.homes = ['mansion'];
  E.restoreEstate(w);
  assert.equal(E.income(p.deeds[0]), 380);
}
{ // Without money the contract lasts two more days.
  const { w, p } = setup(100000), o = one(w, 'trailer');
  command(w, p, 're:rent:' + o.id);
  p.cash = 10;
  later(w, 1);
  assert.equal(p.estateNote.key, 'rentLate');
  assert.equal(p.lease.owed, o.rent);
  later(w, 1);
  assert.equal(p.lease.owed, 2 * o.rent);
  // Paying in between saves it.
  p.cash = 5000;
  for (let i = 0; i < 40; i++) step(w, {});
  assert.equal(p.cash, 5000 - 2 * o.rent);
  assert(p.lease.owed === 0 && p.lease.late === 0);
  p.cash = 0;
  later(w, 1), later(w, 1);
  assert(p.lease);
  later(w, 1);
  assert(!p.lease && p.primary === undefined && E.holder(w, o.id) === undefined);
  assert.equal(p.estateNote.key, 'leaseLost');
  assert.equal(p.cash, 0);
}
{ // Older saves: the homes bought at home keep the price that was paid.
  const { w, p } = setup();
  Object.assign(p, { homes: ['flat', 'penthouse', 'sol'], primary: 'penthouse', owned: ['estate', 'shop'], found: ['sol'] });
  w.islandOwner = p.lot;
  delete w.estate;
  const old = JSON.parse(JSON.stringify(w));
  for (let i = 0; i < 2; i++) restoreCrowd(old);
  const q = old.players.local;
  assert.deepEqual(q.homes, ['sol']);
  assert.deepEqual(q.owned, ['shop']);
  assert.deepEqual(Object.fromEntries(q.deeds.map((d) => [d.kind, d.paid])), { flat: 6800, penthouse: 20500, mansion: 12500 });
  assert.equal(q.primary, E.firstId('penthouse', q.lot));
  assert.equal(old.islandOwner, q.lot);
  assert.equal(E.holder(old, q.primary), q.lot);
  Object.assign(q, pose(agency.x, 26.8));
  const cash = q.cash;
  assert.equal(command(old, q, 're:sell:' + E.firstId('mansion', q.lot)), 'estateSold');
  assert.equal(q.cash, cash + 11875);
  // The same again after saving
  const again = JSON.parse(JSON.stringify(old));
  restoreCrowd(again);
  assert.deepEqual(again.players.local.deeds, q.deeds);
  assert.deepEqual(again.estate, old.estate);
}
{ // Whoever has a home with a place for a car finds it empty.
  const { w, p } = setup();
  const pad = spots.find((s) => s.kind === 'town' && s.b);
  const o = E.allHomes().find((h) => h.b === pad.b);
  w.estate.held[o.id] = p.lot;
  assert(E.heldBuildings(w).has(pad.b));
  assert.equal(o.parking, 'pad');
  assert(spots.filter((s) => s.garage && !s.garage.b.mansion).every((s) => E.allHomes().some((h) => h.b === s.garage.b && h.parking === 'garage')));
}
// A deed, without the office
function own(w, p, o, more) {
  const deed = { id: o.id, kind: o.kind, paid: o.price, since: w.tick, level: 0, works: [], ...more };
  (p.deeds ??= []).push(deed);
  w.estate.held[o.id] = p.lot;
  return deed;
}
const run = (w, n) => { while (n--) step(w, {}); };
{ // The garage goes where the player lives, and the cars in it go along.
  const { w, p } = setup(), nova = garage(p);
  assert.deepEqual([nova.x, nova.z, nova.stall], [home(p.lot).x + 13, home(p.lot).z, 'garage']);
  const stalls = { trailer: 'kerb', compact: 'kerb', flat: 'garage', mansion: 'garage', beach: 'kerb', penthouse: 'garage' };
  for (const [kind, stall] of Object.entries(stalls)) assert.equal(E.bayOf(E.allHomes().find((o) => o.kind === kind).id).stall, stall, kind);
  assert.deepEqual([...new Set(E.allHomes().filter((o) => o.kind === 'town').map((o) => E.bayOf(o.id).stall))].sort(), ['kerb', 'pad']);
  for (const o of E.allHomes()) {
    const bay = E.bayOf(o.id);
    assert(bay && dist(bay, E.doorOf(o.id)) < 100, o.id);
  }
  const car = vehicle('mine', 'suv', nova.x, nova.z, nova.a);
  w.cars.push(Object.assign(car, { owner: p.id, stored: true }));
  for (const kind of ['mansion', 'compact', 'beach', 'town']) {
    const o = E.allHomes().find((h) => h.kind === kind);
    own(w, p, o);
    p.primary = o.id;
    const g = garage(p);
    run(w, 40);
    assert(dist(car, g) < 0.1 && car.stored, kind);
    // Out for a drive, and back again
    Object.assign(p, pose(g.x - Math.sin(g.a) * 2.4, g.z + Math.cos(g.a) * 2.4));
    Object.assign(car, { stored: false, driver: p.id }), Object.assign(p, { car: car.id });
    assert.equal(action(w, p), 'park', kind);
    assert.notEqual(command(w, p, 'park'), 'busy', kind);
    assert(car.stored && !car.driver && dist(car, g) < 0.1, kind);
    // On foot beside it: what one can buy in a garage
    Object.assign(p, pose(g.x - Math.sin(g.a) * 2.6, g.z + Math.cos(g.a) * 2.6));
    delete p.car;
    assert.equal(command(w, p, 'shop'), 'shop', kind);
  }
  // While something is in the way the car waits where it is.
  const from = garage(p), to = E.allHomes().find((h) => h.kind === 'trailer');
  own(w, p, to);
  const g = E.bayOf(to.id), block = vehicle('block', 'suv', g.x, g.z, g.a);
  w.cars.push(block);
  p.primary = to.id;
  run(w, 40);
  assert(dist(car, from) < 0.1);
  w.cars = [car];
  run(w, 40);
  assert(dist(car, g) < 0.1);
  // The home is sold: everything goes back to Nova.
  Object.assign(p, pose(agency.x, 26.8, Math.PI / 2));
  assert.equal(command(w, p, 're:sell:' + to.id), 'estateSold');
  run(w, 40);
  assert.equal(p.primary, undefined);
  assert(dist(car, nova) < 0.1);
}
{ // What is for sale says so at the door and inside.
  const { w, p } = setup();
  for (const kind of Object.keys(E.kinds)) {
    const o = one(w, kind), door = E.doorOf(o.id);
    Object.assign(p, pose(door.x, door.z));
    assert.equal(E.offerAt(w, p)?.kind, kind);
    Object.assign(p, !o.a || kind === 'mansion' ? { ...pose(o.b.x, o.b.z), floor: 'H0' } : visitPose(o.a, o.level ?? 0));
    assert.equal(E.offerAt(w, p)?.id, o.id);
    own(w, p, o);
    assert.notEqual(E.offerAt(w, p)?.id, o.id);
  }
  Object.assign(p, pose(agency.x, 8));
  assert.equal(E.offerAt(w, p), undefined);
}
{ // The tenant is at home: on a seat by day, in bed at night, and has something to say.
  const { w, p } = setup();
  const tenant = () => w.people.find((n) => n.guest?.role === 'tenant');
  const enter = (o) => Object.assign(p, !o.a || o.kind === 'mansion' ? { ...pose(o.b.x, o.b.z), floor: 'H0' } : visitPose(o.a, o.level ?? 0));
  const leave = () => Object.assign(p, pose(agency.x, 8));
  Object.keys(E.kinds).forEach((kind, i) => {
    const o = one(w, kind), deed = own(w, p, o, { let: { next: w.tick + day, who: i, left: 4 } });
    for (const hour of [23, 14]) {
      w.hour = hour;
      enter(o), run(w, 20);
      const n = tenant();
      assert(n, kind + hour);
      assert.equal(n.sits.pose === 'sleep', hour === 23, kind);
      assert.equal(sexOf(n.cast), E.tenantSex(i));
      if (hour === 23) leave(), run(w, 20), assert(!tenant(), 'nobody is kept while the home is empty');
    }
    const n = tenant();
    Object.assign(p, { x: n.x + Math.cos(n.a) * 1.3, y: n.y, z: n.z + Math.sin(n.a) * 1.3, floor: n.floor, a: n.a + Math.PI });
    assert.equal(action(w, p), 'greet', kind);
    assert.equal(command(w, p, 'greet'), 'ok');
    assert.match(n.says.line, /^tenant[1-4]$/);
    // They stay in their place.
    const at = [n.x, n.z];
    run(w, 200);
    assert.deepEqual([tenant().x, tenant().z], at);
    // Not saved, and there again after a reload
    const old = JSON.parse(JSON.stringify(w));
    restoreCrowd(old);
    assert(!old.people.some((q) => q.guest));
    run(old, 20);
    assert.equal(old.people.filter((q) => q.guest?.role === 'tenant').length, 1);
    // The end of the contract: a word, and they are gone.
    assert.equal(command(w, p, 're:free:' + o.id), 'estateFree');
    assert(!deed.let);
    run(w, 20);
    assert.equal(tenant().says.line, 'tenantBye');
    run(w, 120);
    assert(!tenant());
    leave(), run(w, 20);
  });
  // A tenant who dies: the office looks for somebody else.
  const o = p.deeds[1], home = E.property(o.id);
  o.let = { next: w.tick + day, who: 2, left: 4 };
  enter(home), run(w, 20);
  tenant().fall = { tick: w.tick, a: 0, fatal: true };
  run(w, 20);
  assert(o.let.who === undefined && o.let.next > w.tick);
  assert.equal(p.estateNote.key, 'tenantLeft');
}
{ // The colours of an apartment are its own.
  const { w, p } = setup();
  const [low, high] = [0, 1].map((level) => E.allHomes().find((o) => o.kind === 'flat' && o.level === level && o.a.id === E.catalogues.flat[3].id));
  p.deeds = [low, high].map((o) => ({ id: o.id, kind: 'flat', paid: 1, since: 0, level: 0, works: [] }));
  Object.assign(p, atHome(high));
  const key = interiorKey(p);
  assert.equal(command(w, p, 'style.01'), 'delivered');
  Object.assign(p, atHome(low));
  assert.notEqual(interiorKey(p), key);
  assert(!w.decor[interiorKey(p)] && w.decor[key].couch);
  assert(visit(p.floor) && addresses.length && garage);
}
{ // The tutor sends whoever has no home yet to the office.
  const task = tasks.find((o) => o.id === 'property');
  assert(task);
}
{ // Every text in three languages
  for (const [key, list] of Object.entries(strings)) if (/^(estate|agency|lease|rent[LP]|tenant|parkHome)/.test(key)) assert(list.length === 3 && list.every((s) => s.trim()), key);
}
console.log('PASS prices, showcase, purchase, sale, rental, tenants, main home, older saves, garage, signs and tenants at home');
