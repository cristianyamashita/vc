// The reception of a resort: the kinds of rooms, what they cost, how long a
// stay lasts and what becomes of it.
import assert from 'node:assert/strict';

const root = '../../../page/game/hydratation-city/';
const { action, command, join, restoreCrowd, step, world } = await import(root + 'core.js');
const { addresses, floorY, visit } = await import(root + 'addresses.js');
const { mostNights, nightly, noon, occupied, resortOf, statusOf, suiteOf, suitesOf, vacancies } = await import(root + 'hotel.js');
const { resorts } = await import(root + 'seafront.js');

const lobby = (resort) => addresses.find((a) => a.type === 'resort' && a.b.resort === resort && a.b.use === 'lobby');
const put = (p, a, level, x, z) =>
  Object.assign(p, { x: a.cx + a.nz * x + a.nx * z, z: a.cz - a.nx * x + a.nz * z, y: floorY(level), floor: `I:${a.id}:${level}`, a: 0, v: 0 });
const guest = (resort = resorts[0], cash = 50000) => {
  const w = world(), p = join(w, 'p0', 'A');
  Object.assign(w, { cars: [], people: [] });
  p.cash = cash;
  put(p, lobby(resort), 0, -19, -15);
  return { w, p };
};

// Every room of a resort has a number of its own, a kind and a way in.
for (const r of resorts) {
  const list = suitesOf(r), numbers = list.map((o) => o.number);
  assert.equal(new Set(numbers).size, list.length, r.id);
  for (const grade of Object.keys(nightly)) assert(list.some((o) => o.grade === grade), r.id + ' ' + grade);
  for (const o of list) {
    const { suites, doors } = visit(`I:${o.at}:${o.level}`), s = suites.find((q) => q.number === o.number);
    assert(doors.some((d) => Math.hypot(d.x - s.door.x, d.z - s.door.z) < 0.01), o.id);
    assert.equal(Math.floor(o.number / 100), o.level + 1, 'the number begins with the floor');
  }
}

// Some of them are taken, some are free, and that changes at noon.
{
  const { w } = guest(), all = resorts.flatMap(suitesOf), taken = () => all.filter((o) => occupied(w, o.id)).map((o) => o.id);
  const before = taken();
  assert(before.length > all.length * 0.45 && before.length < all.length * 0.75, String(before.length));
  noon(w);
  assert.notDeepEqual(taken(), before);
}

// Booking each kind, in both resorts
for (const r of resorts) for (const [grade, price] of Object.entries(nightly)) {
  const { w, p } = guest(r);
  assert.equal(action(w, p), 'hotelDesk');
  assert.equal(command(w, p, 'hotelDesk'), 'hotelDesk');
  const free = vacancies(w, r, grade).map((o) => o.id);
  assert.equal(command(w, p, `stay:${grade}:3`), 'checkedIn');
  assert.equal(p.cash, 50000 - 3 * price);
  assert(free.includes(p.stay.id), 'it was free');
  assert.equal(p.stay.nights, 3);
  assert.equal(resortOf(p.stay), r);
  assert(!occupied(w, p.stay.id));
  assert.equal(statusOf(w, p, p.stay.id), 'yours');
  assert.equal(statusOf(w, {}, p.stay.id), 'busy', 'not for anybody else');
  // It is really there
  const s = visit(`I:${p.stay.at}:${p.stay.level}`).suites.find((o) => o.number === p.stay.number);
  const inside = { ...p };
  put(inside, addresses[p.stay.at], p.stay.level, s.spots[0].x, s.spots[0].z);
  assert.equal(suiteOf(inside).id, p.stay.id);
  // More nights, but not another kind nor for ever
  assert.equal(command(w, p, `stay:${grade}:2`), 'stayLonger');
  assert.equal(p.stay.nights, 5);
  assert.equal(p.cash, 50000 - 5 * price);
  assert.equal(command(w, p, `stay:${grade === 'room' ? 'suite' : 'room'}:1`), 'stayElsewhere');
  assert.equal(command(w, p, `stay:${grade}:${mostNights - 4}`), 'stayLimit');
  // Leaving early gives back all the nights that have not begun.
  assert.equal(command(w, p, 'stay:out'), 'checkedOut');
  assert.equal(p.stay, undefined);
  assert.equal(p.cash, 50000 - price);
}

// Two players do not get the same room, and nobody books from elsewhere.
{
  const { w, p } = guest(), q = join(w, 'p1', 'B');
  Object.assign(q, { x: p.x, z: p.z, y: p.y, floor: p.floor, cash: 9000 });
  command(w, p, 'stay:suite:1');
  assert.equal(command(w, q, 'stay:suite:1'), 'checkedIn');
  assert.notEqual(p.stay.id, q.stay.id);
  delete q.stay;
  q.cash = nightly.penthouse - 1;
  assert.equal(command(w, q, 'stay:penthouse:1'), 'poor');
  for (const bad of ['stay:suite:0', 'stay:suite:-3', 'stay:suite:1.5', 'stay:suite:99', 'stay:suite', 'stay:palace:1', 'stay:constructor:1', 'stay:'])
    assert.equal(command(w, q, bad), 'busy', bad);
  assert.equal(q.cash, nightly.penthouse - 1);
  q.cash = 5000;
  q.pursuit = { want: 2, seen: w.tick };
  assert.equal(command(w, q, 'stay:room:1'), 'stayWanted');
  delete q.pursuit;
  put(q, lobby(resorts[0]), 0, 0, -5);
  assert.equal(command(w, q, 'stay:room:1'), 'busy');
  // The other resort does not know about this stay.
  put(p, lobby(resorts[1]), 0, -19, -15);
  assert.equal(command(w, p, 'stay:out'), 'busy');
  assert(p.stay);
}

// The nights go by at noon, by themselves, and a saved game remembers them.
{
  const { w, p } = guest();
  command(w, p, 'stay:room:2');
  w.hour = 11.99;
  const pass = () => { const day = w.hotel.day; for (let i = 0; i < 600 && w.hotel.day === day; i++) step(w, { p0: {} }, 1 / 30); };
  pass();
  assert.equal(p.stay.nights, 1);
  const saved = JSON.parse(JSON.stringify(w));
  restoreCrowd?.(saved);
  assert.deepEqual(saved.players.p0.stay, p.stay);
  w.hour = 11.99;
  pass();
  assert.equal(p.stay, undefined);
  assert.equal(p.stayOver.key, 'stayEnded');
}
console.log('Hotel ok: the kinds of rooms, prices, dedicated suites, longer stays, refunds and the end of a stay.');
