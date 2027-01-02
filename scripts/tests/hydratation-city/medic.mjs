// The paramedic shift: calls from the city, treatment on foot, stretcher,
// the ride to the hospital and the pay.
import assert from 'node:assert/strict';
const root = '../../../page/game/hydratation-city/';
const { action, command, join, occupiedCar, restoreCrowd, step, world } = await import(root + 'core.js');
const { abandon, bases } = await import(root + 'events.js');
const { caring, choosing, complaints, kneeling, stretcherReach, treated, treatments, unitOf } = await import(root + 'medic.js');
const { pavement } = await import(root + 'handling.js');
const { dist, height, solid } = await import(root + 'world.js');
const { roadsideHits } = await import(root + 'contacts.js');

const run = (w, ticks, until) => {
  for (let i = 0; i < ticks; i++) {
    step(w, {});
    if (until?.()) return i;
  }
};
const at = (o, q, a = o.a) => Object.assign(o, { x: q.x, z: q.z, y: height(q.x, q.z), a, v: 0, floor: 'G' });
function shift(seed = 0) {
  const w = world(), p = join(w, 'local', 'Sol');
  w.tick += seed;
  w.soloWeather = 'clear';
  // Nobody else drives, so the tests only see what the shift does.
  w.cars = [];
  delete w.market;
  at(p, bases[0]);
  assert.equal(command(w, p, 'shift0'), 'ok');
  const j = p.activity;
  return { w, p, j, unit: unitOf(w, j) };
}
// Next to the patient, with the ambulance on the street.
function arrive({ w, p, j, unit }, metres = 11) {
  const s = j.patient;
  // On the side without a pavement or a building, with room to get out
  const roomy = (z) => !pavement(s.x, z) && !solid(s.x, z, 1.2) && [2.4, -2.4].some((d) => !solid(s.x, z + d, 0.34));
  const side = [metres, -metres].find((d) => roomy(s.z + d));
  assert.ok(side, 'the street is next to the patient');
  at(unit, { x: s.x, z: s.z + side });
  Object.assign(p, { x: unit.x, z: unit.z });
  assert.equal(command(w, p, 'exit'), 'ok');
  at(p, { x: s.x + 0.4, z: s.z + 1 });
}
function treat({ w, p, j }) {
  assert.equal(action(w, p), 'aid');
  assert.equal(command(w, p, 'use'), 'ok');
  assert.ok(caring(p) && !j.patient.known);
  run(w, 70);
  assert.ok(j.patient.known && !caring(p));
  for (const [i, kind] of treatments.entries())
    if (j.patient.needs.includes(kind)) {
      assert.ok(choosing(p, occupiedCar(w, p)));
      assert.equal(command(w, p, 'care' + i), 'ok');
      run(w, 80);
    }
  assert.ok(treated(j.patient) && !choosing(p) && !kneeling(p));
}
function deliver({ w, p, j, unit }) {
  assert.equal(action(w, p), 'loadPatient');
  assert.equal(command(w, p, 'use'), 'ok');
  assert.ok(run(w, 500, () => j.stage) > 140);
  assert.equal(j.goal.place, 'deliverPatient');
  at(p, { x: unit.x, z: unit.z + 2 });
  assert.equal(command(w, p, 'enter'), 'ok');
  at(unit, bases[0]);
  Object.assign(p, { x: unit.x, z: unit.z, y: unit.y });
  assert.equal(action(w, p), 'deliverPatient');
  assert.equal(command(w, p, 'use'), 'paid');
}

// A whole shift with three patients, each one with pay and a new call.
{
  const s = shift(), { w, p, j, unit } = s;
  assert.equal(treatments.length, complaints.length);
  assert.equal(unit.service, 0);
  let cash = p.cash;
  const seen = new Set();
  for (let n = 1; n <= 3; n++) {
    seen.add(j.call);
    assert.equal(j.goal.place, 'aid');
    assert.ok(dist(j.patient, p) > 90, 'a call is never next door');
    assert.equal(action(w, p) === 'aid', false);
    arrive(s);
    treat(s);
    deliver(s);
    assert.ok(p.cash >= cash + 1000 && p.cash < cash + 2600, 'pay ' + (p.cash - cash));
    assert.equal(p.missionResult.reward, p.cash - cash);
    cash = p.cash;
    assert.equal(j.done, n);
    assert.equal(j.stage, 0);
  }
  assert.equal(seen.size, 3);
  assert.equal(p.activity, j, 'the shift goes on');
  // Ending it keeps the money, sums it up and takes the ambulance back.
  assert.equal(command(w, p, 'abortEvent'), 'ok');
  assert.ok(!p.activity && !w.cars.includes(unit));
  assert.deepEqual([p.missionResult.medic, p.missionResult.done, p.cash], ['shiftOver', 3, cash]);
}
// Where the calls are: on the pavement, reachable, some of them residents.
{
  let residents = 0;
  const spots = new Set();
  for (let seed = 0; seed < 60; seed++) {
    const { w, j } = shift(seed * 31);
    const s = j.patient;
    assert.ok(pavement(s.x, s.z), `on the pavement ${s.x} ${s.z}`);
    for (const side of [-0.8, 0.8]) {
      const q = { x: s.x - side * Math.sin(s.a), z: s.z + side * Math.cos(s.a), a: s.a };
      assert.equal(roadsideHits(w, { type: 'car', ...q, floor: 'G' }).length, 0, 'clear of trees and posts');
    }
    spots.add(Math.round(s.x / 20) + ':' + Math.round(s.z / 20));
    assert.ok(s.needs.length >= 1 && s.needs.length <= 2);
    if (s.id < 300) {
      residents++;
      assert.ok(!w.people.some((n) => n.id === s.id), 'the resident is the patient');
      assert.ok(w.replacements.some((r) => r.person.id === s.id), 'and somebody will take that walk');
    }
  }
  assert.ok(residents > 15 && residents < 55, 'residents ' + residents);
  assert.ok(spots.size > 14, 'places ' + spots.size);
}
// The wrong treatment costs points, moving is not possible while kneeling.
{
  const s = shift(), { w, p, j } = s;
  arrive(s);
  command(w, p, 'aid');
  const before = { x: p.x, z: p.z };
  step(w, { local: { go: 1, side: 1 } });
  assert.deepEqual({ x: p.x, z: p.z }, before);
  assert.ok(dist(p, j.patient) < 1.2, 'beside the patient');
  assert.equal(command(w, p, 'care0'), 'busy');
  run(w, 70);
  const wrong = treatments.findIndex((k) => !j.patient.needs.includes(k)), state = j.patient.state;
  assert.equal(command(w, p, 'care' + wrong), 'ok');
  run(w, 80);
  assert.ok(j.patient.state < state - 8 && j.wrong && !treated(j.patient));
  // Still on one knee between two treatments, until walking away.
  assert.ok(kneeling(p) && !caring(p));
  run(w, 30);
  assert.ok(kneeling(p));
  for (let i = 0; i < 5; i++) step(w, { local: { go: -1 } });
  assert.ok(!kneeling(p) && dist(p, before) > 0.2);
  // Not from far away, and not from inside the ambulance.
  at(p, { x: j.patient.x + 6, z: j.patient.z });
  assert.equal(command(w, p, 'care' + wrong), 'busy');
}
// The stretcher needs the ambulance nearby, and the ambulance waits for it.
{
  const s = shift(), { w, p, j, unit } = s;
  arrive(s);
  treat(s);
  const there = { x: unit.x, z: unit.z };
  at(unit, { x: unit.x + stretcherReach + 5, z: unit.z });
  assert.notEqual(action(w, p), 'loadPatient');
  assert.equal(command(w, p, 'loadPatient'), 'busy');
  at(unit, there);
  assert.equal(command(w, p, 'loadPatient'), 'ok');
  at(p, { x: unit.x, z: unit.z + 2 });
  assert.equal(command(w, p, 'enter'), 'ok');
  for (let i = 0; i < 60; i++) step(w, { local: { go: 1 } });
  assert.ok(dist(unit, there) < 1, 'it does not leave without the patient');
  run(w, 400, () => j.stage);
  assert.equal(j.stage, 1);
  // Bumps on the way are felt.
  const state = j.patient.state;
  unit.impact = { tick: w.tick, speed: 12 };
  step(w, {});
  assert.ok(j.patient.state < state - 10 && j.patient.state > state - 12);
  step(w, {});
  assert.ok(j.patient.state > state - 12, 'only once');
}
// The time is enough for an ordinary drive and does run out.
{
  const { w, p, j } = shift(), metres = dist(j.patient, p), call = j.call;
  const state = j.patient.state;
  run(w, Math.round(30 * (45 + (metres * 1.3) / 11)));
  assert.equal(j.call, call);
  assert.ok(Math.abs(state - 30 - j.patient.state) < 1);
  const cash = p.cash;
  run(w, 20000, () => j.call !== call);
  assert.deepEqual([p.missionResult.medic, p.cash, j.stage], ['medicLost', cash, 0]);
  assert.ok(p.activity, 'the next call follows');
}
// Somebody knocked down nearby comes first, unless the medic did it.
for (const by of ['other', 'local']) {
  const { w, p, j } = shift(), call = j.call;
  const n = w.people.find((n) => n.route === 'shops' && !n.officer);
  at(n, { x: 240, z: 14 });
  n.fall = { tick: w.tick, a: 0.4, fatal: true, by };
  if (dist(j.patient, p) < 100) at(p, { x: 240, z: -60 });
  run(w, 100);
  if (by === 'other') {
    assert.notEqual(j.call, call);
    assert.deepEqual([j.patient.id, j.patient.x, j.patient.z], [n.id, 240, 14]);
    assert.ok(!w.people.includes(n) && w.replacements.filter((r) => r.person.id === n.id).length === 1);
  } else assert.equal(j.call, call);
}
// A lost ambulance or an older shift saved without a patient.
{
  const { w, p } = shift();
  w.cars.length = 0;
  step(w, {});
  assert.ok(!p.activity && p.missionResult.medic === 'shiftOver');
  const old = shift();
  delete old.j.patient;
  old.j.goal = { x: 1, z: 1, y: 0, floor: 'G', place: 'aid' };
  step(old.w, {});
  assert.ok(old.j.patient && old.j.goal.x === old.j.patient.x);
  const saved = JSON.parse(JSON.stringify(old.w));
  restoreCrowd(saved);
  step(saved, {});
  assert.equal(saved.players.local.activity.call, old.j.call);
  abandon(old.w, old.p, () => {});
  assert.ok(!old.p.activity);
}
console.log('medic ok');
