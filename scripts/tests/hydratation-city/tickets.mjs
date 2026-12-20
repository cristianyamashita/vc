import { strip } from '../../../page/game/hydratation-city/shore.js';
import { discover } from '../../../page/game/hydratation-city/harbor.js';
import assert from 'node:assert/strict';
import { airfields, fieldsFor } from '../../../page/game/hydratation-city/airfields.js';
import {
  aboard,
  availableAircraft,
  nearOffice,
  parked,
  reserved,
  ticketPrice,
} from '../../../page/game/hydratation-city/aviation.js';
import {
  action,
  command,
  join,
  leave,
  pose,
  restoreCrowd,
  step,
  world,
} from '../../../page/game/hydratation-city/core.js';

const w = world();
const p = join(w, 'passenger', 'Ana');
const q = join(w, 'other', 'Beto');
const [mira, kiri] = airfields;
const walk = (player, point) => Object.assign(player, pose(point.x, point.z));
p.cash = ticketPrice - 1;
assert.equal(command(w, p, 'ticket:kiri'), 'busy');
walk(p, mira.office);
assert.equal(command(w, p, 'ticket:kiri'), 'poor');
assert.equal(p.cash, ticketPrice - 1);
p.cash = q.cash = 1000;
assert(!fieldsFor(p).includes(strip));
assert.equal(command(w, p, 'ticket:bruma'), 'busy');
walk(q, strip.office);
discover(q);
assert(fieldsFor(q).includes(strip));
assert.equal(command(w, q, 'plane'), 'busy');
assert.equal(command(w, q, 'ticket:bruma'), 'busy');
assert.equal(command(w, p, 'ticket:bruma'), 'busy', 'Discovery must be personal');
assert(!aboard(w, p));
assert.equal(q.cash, 1000);
for (const key of ['ticket:', 'ticket:mira', 'ticket:unknown', 'ticket:kiri:0'])
  assert.equal(command(w, p, key), 'busy');
assert.equal(p.cash, 1000);
assert.equal(command(w, p, 'ticket:kiri'), 'ticketBought');
const plane = aboard(w, p);
assert(!reserved(w, p));
assert.equal(action(w, p), '');
for (const key of ['ticket:vale', 'ap-off', 'ap-home', 'exit', 'returnAircraft'])
  assert.equal(command(w, p, key), 'busy');
assert.equal(p.cash, 1000 - ticketPrice);
walk(q, plane);
assert.equal(command(w, q, 'flightSeat'), 'busy');
walk(q, mira.office);
assert.equal(command(w, q, 'ticket:yuki'), 'busy');
assert.equal(command(w, q, 'plane'), 'busy');
assert.equal(command(w, q, 'mission:airlift'), 'planeBusy');
assert.equal(q.cash, 1000);
assert.equal(command(w, q, 'trike'), 'rentedAircraft');
leave(w, q);
assert.equal(command(w, p, 't:0:0:0'), 'busy');

function checkSave() {
  const copy = structuredClone(w);
  restoreCrowd(copy);
  restoreCrowd(copy);
  const player = join(copy, p.id, p.name);
  assert.deepEqual(copy.aircraft, w.aircraft);
  assert.deepEqual(fieldsFor(player), fieldsFor(p));
  assert.equal(player.cash, p.cash);
  assert.deepEqual(aboard(copy, player), aboard(w, p));
}
// Keep the full city through takeoff. Isolate the runways for the route matrix.
for (let i = 0; i < 360; i++) step(w, { passenger: { brake: true, lift: -1, turn: 1 } });
assert(plane.airborne && !p.hospitalUntil);
checkSave();
w.cars = [];
w.people = [];
w.hourPaused = true;
function until(done) {
  for (let i = 0; i < 16000 && !done(); i++) step(w);
  assert(done());
  assert.equal(p.airCrash, undefined);
}
until(() => !aboard(w, p));
assert.equal(nearOffice(p), kiri);
assert.equal(command(w, p, 'ticket:mira'), 'ticketBought');
assert(aboard(w, p).ticket.departAt > w.tick);
until(() => !w.aircraft.some((c) => c.ticket));
assert.equal(nearOffice(p), mira);
console.log('PASS ticket validation, passenger controls, save, exclusive plane and immediate connection');

walk(p, strip.visitor);
discover(p);
assert(fieldsFor(p).includes(strip));
checkSave();
for (const from of fieldsFor(p))
  for (const to of fieldsFor(p)) {
    if (from === to) continue;
    walk(p, from.office);
    p.cash = ticketPrice;
    const c = availableAircraft(w, from.id, 'plane');
    assert.equal(command(w, p, 'ticket:' + to.id), 'ticketBought');
    until(() => c.airborne);
    assert.equal(aboard(w, p), c);
    assert.equal(p.y, c.y);
    until(() => !aboard(w, p));
    assert.equal(nearOffice(p), to);
    assert.equal(p.cash, 0);
    assert.equal(c.ticket.to, from.id);
    assert(!availableAircraft(w, from.id, 'plane'));
    assert(availableAircraft(w, to.id, 'plane'));
    until(() => c.airborne);
    assert.deepEqual(c.crew, []);
    if (from === mira && (to === kiri || to === strip)) checkSave();
    until(() => !w.aircraft.includes(c));
    assert.equal(nearOffice(p), to);
    assert.equal(p.cash, 0);
    assert(c.landed && !c.v);
    assert.deepEqual(availableAircraft(w, from.id, 'plane'), parked(from, 'plane'));
  }
console.log('PASS all 30 passenger routes including Bruma, automatic disembarkation, empty return flights and parking');
