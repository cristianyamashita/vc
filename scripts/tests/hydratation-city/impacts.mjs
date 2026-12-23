import assert from 'node:assert/strict';
import {
  world,
  join,
  vehicle,
  move,
  command,
  restoreCrowd,
  step,
} from '../../../page/game/hydratation-city/core.js';
import { roadsideHits, clearStep } from '../../../page/game/hydratation-city/contacts.js';
import { blockProps, landmarks, roadPosts } from '../../../page/game/hydratation-city/roadside.js';
import { PI, home } from '../../../page/game/hydratation-city/world.js';

function drive(x, z, speed, a = PI / 2, offset = 0) {
  const w = world(),
    p = join(w, 'p', 'Ana');
  w.people = [];
  const d = Math.sign(speed) * 3.2;
  const c = vehicle(
    'test',
    'sport',
    x - d * Math.cos(a) - offset * Math.sin(a),
    z - d * Math.sin(a) + offset * Math.cos(a),
    a,
  );
  w.cars = [c];
  Object.assign(c, { driver: p.id, v: speed, fast: true });
  // A hard hit throws the car back or lets it through. A slow one stops it.
  for (let i = 0; i < 36 && !(speed < 5 && speed > 0 ? !c.v : c.impact); i++) step(w);
  if (speed < 5 && speed > 0) assert.equal(c.v, 0, 'failed to stop near ' + [x, z]);
  else assert(c.impact, 'no impact near ' + [x, z]);
  const hard = c.impact?.speed;
  for (let i = 0; i < 8; i++) {
    step(w);
    assert.ok(!roadsideHits(w, c).length, [x, z].join(','));
  }
  // Whatever happens, the crash costs speed.
  assert(Math.abs(c.v) < Math.abs(speed) * 0.96 + 0.1, [x, z, c.v].join(' '));
  assert.equal(p.z, c.z);
  return { c, w, p, hard };
}
const pole = landmarks.find((o) => o.kind === 'avenue' && o.x === -256 && o.z > 0);
for (const [x, z] of [
  [pole.x, pole.z],
  [-270, 13.16],
  [-224, 10.55],
  [home(0).x, home(0).z - 18],
  [-208.64, 71],
]) {
  const { w, p, c } = drive(x, z, 3);
  assert.equal(c.damage, 0);
  assert.equal(c.dents, undefined);
  const contact = c.z;
  for (let i = 0; i < 50; i++) move(w, p, { go: 1 });
  assert.equal(c.damage, 0);
  assert.deepEqual(w.broken, {});
  assert.ok(Math.abs(contact - c.z) < 0.003);
  for (let i = 0; i < 20; i++) move(w, p, { go: -1 });
  assert(c.z < contact - 1);
}
const { w, c, p } = drive(pole.x, pole.z, 24, PI / 2, 0.62);
assert.ok(c.damage > 0.09 && c.damage < 0.1 && c.dents.front.offset < -0.5);
assert.ok(w.broken[pole.id]);
const saved = JSON.parse(JSON.stringify(w));
restoreCrowd(saved);
assert.deepEqual(saved.broken, w.broken);
assert.deepEqual(saved.cars[0].dents, c.dents);
for (let i = 0; i < 40; i++) move(saved, saved.players.p, { go: 1 });
assert(saved.cars[0].z > pole.z + 2);
p.cash = 100;
for (let i = 0; i < 200 && c.v; i++) step(w, { p: { brake: true } });
assert.equal(c.v, 0);
assert.equal(command(w, p, 'repair'), 'ok');
assert.equal(c.damage, 0);
assert.equal(c.dents, undefined);
assert.ok(w.broken[pole.id]);
const tree = drive(-270, 13.16, 54);
// The trunk stands and throws the car back.
assert.ok(tree.c.damage >= 0.95 / 3 && tree.c.damage < 0.6 && tree.c.dents.front);
assert.deepEqual(tree.w.broken, {});
assert(tree.c.z < 11);
const rear = drive(-270, 13.16, -9);
assert(rear.c.dents.rear && !rear.c.dents.front);
assert(rear.c.z > 13);
for (const [x, z, a, kind] of [
  [-224, 10.55, PI / 2, 'rail'],
  [-208.55, 24, 0, 'rail'],
  [home(0).x, home(0).z - 18, PI / 2, 'timber'],
  [-256, 10.65, PI / 2, 'avenue'],
  [-208.64, 71, PI / 2, 'lamp'],
  [-185.9, -10.63, -PI / 2, 'signal'],
  [4, 12.4, PI / 2, 'riverfront'],
]) {
  const { w, p, c } = drive(x, z, 29, a);
  assert(c.dents.front);
  const ids = Object.keys(w.broken);
  assert(ids.length && ids.every((id) => id.startsWith(kind + ':')), kind + ' ' + ids);
  if (kind === 'rail' || kind === 'timber') {
    assert.equal(ids.length, 2);
    for (let i = 0; i < 39; i++) move(w, p, { go: 1 });
    assert((c.x - x) * Math.cos(a) + (c.z - z) * Math.sin(a) > 2);
  }
}
const h = home(0),
  gate = drive(h.x, h.z - 18, 22);
gate.w.cars = [];
assert(clearStep(gate.w, gate.p, h.x, h.z - 18, []));
assert(!clearStep(gate.w, gate.p, h.x + 6, h.z - 18, []));
const lamp = roadPosts.find((o) => o.kind === 'highway');
const deck = vehicle('deck', 'car', lamp.x, lamp.z);
assert(!roadsideHits(w, deck).includes(lamp));
deck.floor = lamp.floor;
assert(roadsideHits(w, deck).includes(lamp));
deck.x = pole.x;
deck.z = pole.z;
assert.equal(roadsideHits(world(), deck).length, 0);
const shoulder = drive(3900.95, 253.13, 94);
assert.ok(Object.keys(shoulder.w.broken).some((id) => id.startsWith('marker:')));
const old = world();
delete old.broken;
old.cars = [vehicle('old', 'car', pole.x, pole.z)];
restoreCrowd(old);
assert.equal(roadsideHits(old, old.cars[0]).length, 0);
const streamed = blockProps(-3, 0).find((o) => o.garden);
const parked = vehicle('garden', 'car', streamed.x, streamed.z);
assert(roadsideHits(old, parked).includes(streamed));
console.log(
  'PASS light and heavy crashes, reversing, urban and garden trees, signals, streetlights, fence openings, bridge, separate decks, saves and repair',
);

// The contact normal must come from the actual surface, not the line
// between the two centres. A scrape should carry us past the obstacle.
for (const type of ['sport', 'moto']) {
  const b = type === 'moto' ? 0.4 : 1.01;
  for (const [name, x, z, a, away, other] of [
    ['pole', -260, pole.z - b - 0.075, 0, -1],
    ['fence', -228, 10.55 - b - 0.75, 0.14, -1],
    ['wall', -131, -15.95, -0.18, 1],
    ['car', -3200, 0, 0.12, -1, vehicle('parked', 'car', -3193, b + 1.73)],
    ['bumper corner', -3200, 0, 0, -1, vehicle('parked', 'car', -3193, b + 0.97)],
  ]) {
    const w = world(),
      p = join(w, 'driver', 'Sol');
    const c = Object.assign(vehicle('test', type, x, z, a), { driver: p.id, v: 24, fast: true });
    w.cars = other ? [c, other] : [c];
    w.people = [];
    for (let i = 0; i < 18; i++) step(w);
    const label = type + ' ' + name;
    assert(c.impact && !c.wreck && c.v > 15 && c.x > x + 9, label);
    assert(c.a * away > 0 && !roadsideHits(w, c).length, label);
    assert.equal(p.cash, 0);
  }
}
console.log('PASS glancing car and motorcycle contacts with posts, fences, walls, doors and bumper corners');
