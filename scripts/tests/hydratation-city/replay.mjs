// The recording of the last minutes: exact enough, small, readable from any
// instant, cut into pieces, and refused when a file is not a replay.
import assert from 'node:assert/strict';
import { dist, height } from '../../../page/game/hydratation-city/world.js';
import { join, occupiedCar, step, world } from '../../../page/game/hydratation-city/core.js';
import { alongside, sharedRide } from '../../../page/game/hydratation-city/duo.js';
import { angles, replayCamera } from '../../../page/game/hydratation-city/replay-camera.js';
import { createRecorder, createTape, fromFile, rate, toFile } from '../../../page/game/hydratation-city/tape.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';

let seed = 5;
Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const turnOf = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

// A drive through Nova with traffic, people and collisions.
const w = world(), p = join(w, 'local', 'Solo');
const car = w.cars
  .filter((c) => c.type === 'gtr' || c.type === 'ferrari')
  .sort((a, b) => dist(a, { x: 600, z: 824 }) - dist(b, { x: 600, z: 824 }))[0];
Object.assign(p, { x: car.x, z: car.z, y: car.y, floor: car.floor });
car.driver = car.owner = p.id;
const kept = [], recorder = createRecorder({ keep: (r) => kept.push(r) });
const truth = [];
let turn = 0, cost = 0;
for (let i = 0; i < 1500; i++) {
  if (i % 40 === 0) turn = Math.random() < 0.6 ? (Math.random() - 0.5) * 1.1 : 0;
  // A wall in the way is part of the recording too.
  if (i === 700) {
    car.wreck = undefined;
    w.shots = [{ by: 'local', tick: w.tick, weapon: 'pistol', origin: { x: p.x, y: p.y, z: p.z }, end: { x: p.x + 9, y: p.y, z: p.z } }];
  }
  step(w, { local: { go: i % 700 < 520 ? 1 : -1, turn, steering: 1 } });
  const before = performance.now();
  recorder.sample(w, 'local', occupiedCar(w, p));
  cost += performance.now() - before;
  const c = occupiedCar(w, p);
  truth.push({
    t: recorder.ticks, tick: w.tick, p: [p.x, p.y, p.z, p.a], hour: w.hour, broken: Object.keys(w.broken ?? {}).length,
    c: c && [c.x, c.y, c.z, c.a, c.v, !!c.wreck], q: c?.wreck?.q && [...c.wreck.q],
    cars: w.cars.filter((o) => dist(o, p) < 400).map((o) => [o.id, o.x, o.y, o.z, o.a, o.driver ?? null, o.type]),
    people: w.people.filter((o) => dist(o, p) < 180).map((o) => [o.id, o.x, o.z]),
  });
}
assert(cost / 1500 < 1, 'recording must not slow the game down');
recorder.cut();
const { reels } = recorder, tape = createTape(reels);
assert.equal(kept.length, reels.length);
assert.equal(tape.ticks, 1499, 'the pieces join without a gap');
const bytes = reels.reduce((sum, r) => sum + r.text.length, 0);
// Half an hour of this drive has to fit in a few megabytes.
assert(bytes * (54000 / 1500) < 12e6, `${bytes} bytes for 50 s`);
function check(o) {
  const { w: seen, p: who } = tape.at(o.t);
  assert.equal(seen.tick, o.tick);
  assert(Math.hypot(who.x - o.p[0], who.y - o.p[1], who.z - o.p[2]) < 0.05, 'player at ' + o.t);
  assert(turnOf(who.a, o.p[3]) < 0.01);
  assert(Math.abs(seen.hour - o.hour) < 0.01);
  assert(Math.abs(Object.keys(seen.broken ?? {}).length - o.broken) <= 1);
  const own = occupiedCar(seen, who);
  assert.equal(!!own, !!o.c);
  if (own) {
    assert(Math.hypot(own.x - o.c[0], own.y - o.c[1], own.z - o.c[2]) < 0.05);
    assert(turnOf(own.a, o.c[3]) < 0.01 && Math.abs(own.v - o.c[4]) < 0.15);
    assert.equal(!!own.wreck, o.c[5]);
    if (o.q) assert(Math.abs(own.wreck.q.reduce((sum, n, i) => sum + n * o.q[i], 0)) > 0.999);
  }
  const all = new Map(seen.cars.map((c) => [c.id, c]));
  for (const [id, x, y, z, a, driver, type] of o.cars) {
    const c = all.get(id);
    assert(c && c.type === type && (c.driver ?? null) === driver, id);
    assert(Math.hypot(c.x - x, c.y - y, c.z - z) < 0.08 && turnOf(c.a, a) < 0.02, id + ' at ' + o.t);
  }
  const crowd = new Map(seen.people.map((n) => [n.id, n]));
  for (const [id, x, z] of o.people) assert(Math.hypot(crowd.get(id).x - x, crowd.get(id).z - z) < 0.08);
}
for (let i = 0; i < truth.length; i += 5) check(truth[i]);
// Any order gives the same picture: backwards, and at random.
for (let i = truth.length - 1; i >= 0; i -= 41) check(truth[i]);
for (let i = 0; i < 60; i++) check(truth[Math.floor(Math.random() * truth.length)]);
// Between two steps everything moves in between.
const a = tape.at(200).p.x, b = tape.at(201).p.x, half = tape.at(200.5);
assert(Math.abs(half.p.x - (a + b) / 2) < 0.02 && half.fraction === 0.5);
assert(Math.abs(tape.where(200.5).x - half.p.x) < 0.001);
assert(tape.marks.some((m) => m.kind === 'crash') && tape.marks.some((m) => m.kind === 'shot'));

// Nothing private or useless goes into the recording.
for (const { text } of reels) for (const word of ['cash', 'receipts', 'wardrobe', 'missionReady']) assert(!text.includes(`"${word}"`), word);

// The file: names, a cut and no permanent identity of anybody.
const id = 'k9f3a1c0d2e4b5a69788', other = reels[1].text.replaceAll('"local"', `"${id}"`);
const text = toFile({ name: 'São Paulo 日本', when: 5, from: 100, to: 900, reels: [reels[0], { ...reels[1], text: other }] });
assert(!text.includes(id));
const back = fromFile(text);
assert.deepEqual([back.name, back.when, back.from, back.to, back.reels.length], ['São Paulo 日本', 5, 100, 900, 2]);
const piece = createTape(back.reels, back);
assert.equal(piece.ticks, 800);
assert(Math.abs(piece.at(0).p.x - tape.at(100).p.x) < 1e-9);
assert(piece.at(piece.ticks).p);
const refuse = (change) => {
  const data = JSON.parse(text);
  assert.throws(() => fromFile(JSON.stringify(change(data) ?? data)), undefined, String(change));
};
refuse(() => []);
refuse((d) => void (d.format = 'other'));
refuse((d) => void (d.version = 9));
refuse((d) => void (d.reels = []));
refuse((d) => void (d.reels[0].players = []));
refuse((d) => void (d.reels[0].cars[0][4].x = [1, 0, 5]));
refuse((d) => void (d.reels[0].cars[0][4].x = [1, 'a', 5]));
refuse((d) => void (d.reels[0].cars[0][4] = { size: 4 }));
refuse((d) => void (d.reels[0].ticks = 1e9));
refuse((d) => void (d.reels[0].world[0][1].weather = 'x'.repeat(5000)));
assert.throws(() => fromFile(text.replace('"me":', '"__proto__":{"a":1},"me":')));
assert.throws(() => fromFile(text.slice(0, -40)));

// The oldest pieces go away, and turning a page back is not a new minute.
const short = createRecorder({ minutes: 1 }), dropped = [];
const fake = { tick: 0, players: { local: { ...p, id: 'local', online: true } }, cars: [], people: [] };
const long = createRecorder({ minutes: 1, drop: (r) => dropped.push(r) });
for (let i = 0; i < 4500; i++) {
  fake.tick++;
  long.sample(fake, 'local');
}
assert(long.ticks >= 1800 && long.ticks < 1800 + 2 * 600, String(long.ticks));
assert(dropped.length > 0);
short.minutes = 0;
fake.tick++;
short.sample(fake, 'local');
assert.equal(short.ticks, 0, 'nothing while it is off');
// Another world starts a new take, and the picture does not glide between them.
const takes = createRecorder();
for (const start of [0, 90000]) {
  Object.assign(fake.players.local, { x: start / 100 });
  for (let i = 1; i < 60; i++) takes.sample({ ...fake, tick: start + i }, 'local');
}
takes.cut();
assert.deepEqual(takes.reels.length, 2);
assert.notEqual(takes.reels[0].take, takes.reels[1].take);
// Going somewhere else at once is a jump and not a fast trip.
const jump = createRecorder();
for (let i = 1; i < 40; i++) {
  fake.players.local.x = i < 20 ? 0 : 700;
  jump.sample({ ...fake, tick: i }, 'local');
}
jump.cut();
const leap = createTape(jump.reels);
for (let t = 0; t < leap.ticks; t += 0.25) assert([0, 700].includes(leap.at(t).p.x));

// Whoever goes along is not in the world, so they come apart: on foot, beside the player
// in a car, out of its window and away, with the look they had.
{
  const pairCar = { id: 'c1', type: 'car', x: 0, y: 0, z: 0, a: 3, v: 5, damage: 0 }, step = alongside(1 / rate), along = createRecorder(), seen = [];
  const tutor = { id: 'tutor', who: 'noa', way: 'foot', gear: '', act: null, sits: null, car: null, x: 0, y: 0, z: 0, a: 0, v: 2, floor: 'G', hair: { style: 'pony' }, clothes: { top: { style: 'hoodie' } }, before: {}, step() {} };
  const live = { hour: 12, cars: [pairCar], people: [], players: { local: { ...p, id: 'local', online: true, x: 0, y: 0, z: 0 } } };
  for (let i = 0; i < 700; i++) {
    const cam = {}, inCar = i >= 100;
    Object.assign(tutor, { way: i >= 680 ? 'away' : inCar ? 'car' : 'foot', car: inCar ? 'c1' : null, x: i * 0.07, a: Math.sin(i / 20), act: i === 50 ? { kind: 'wave', at: 50 } : null });
    pairCar.a = 3 + i * 0.004;
    if (i >= 200 && i < 400) Object.assign(cam, { guard: true, cover: i >= 230 && i < 350 ? { a: 1.2, aim: -0.1, out: i < 320, reload: i > 300 ? { item: 'pistol', from: 300, until: 340 } : null } : null });
    if (i >= 400) Object.assign(cam, { ride: true, gunner: i >= 450 && i < 600, yaw: 0.8, pitch: 0.2 });
    const mate = step(tutor, cam, inCar ? pairCar : null);
    seen.push(mate && structuredClone(mate));
    along.sample({ ...live, tick: 1000 + i }, 'local', null, mate);
  }
  along.cut();
  const kept = createTape(along.reels);
  assert.ok(along.reels.length > 1, 'over the end of a reel');
  for (let i = 0; i < 699; i++) {
    const { w: scene, mate } = kept.at(i), want = seen[i];
    assert.ok(!('mates' in scene), 'never in the world');
    // The step at which they leave still belongs to them.
    if (!want) {
      assert.ok(!mate || i === 680, 'gone at ' + i);
      continue;
    }
    for (const key of ['who', 'way', 'gear', 'floor', 'role', 'leaning']) assert.equal(mate[key] ?? null, want[key] ?? null, key + ' at ' + i);
    for (const key of ['act', 'sits', 'hair', 'clothes', 'reload']) assert.deepEqual(mate[key] ?? null, want[key] ?? null, key + ' at ' + i);
    assert.ok(Math.abs(mate.x - want.x) < 0.02 && turnOf(mate.a, want.a) < 0.01 && Math.abs((mate.lean || 0) - (want.lean || 0)) < 0.01, 'place at ' + i);
  }
  const ride = (i) => sharedRide(kept.at(i).mate, inPlace(i));
  const inPlace = (i) => (i >= 100 ? { id: 'c1' } : null);
  assert.deepEqual([ride(50).ride, ride(50).guard, ride(50).outside, ride(150).guard], [false, false, null, false]);
  assert.ok(ride(210).guard && !ride(210).cover, 'she sits until somebody comes');
  assert.ok(ride(300).cover && ride(300).outside.out === 1 && turnOf(ride(300).outside.a, 1.2) < 0.02 && Math.abs(ride(300).outside.aim + 0.1) < 0.01);
  assert.ok(ride(325).outside.out < 1 && ride(325).outside.out > 0 && !ride(380).cover, 'and sits down again');
  assert.ok(ride(420).ride && !ride(420).gunner && ride(420).outside.out === 0);
  assert.ok(ride(550).gunner && ride(550).outside.out === 1 && turnOf(ride(550).outside.a, 3 + 550 * 0.004 + 0.8) < 0.03);
  // From a file, and nobody in one from before.
  const text = toFile({ name: 'Noa', when: 1, from: 0, to: 699, reels: along.reels });
  assert.equal(createTape(fromFile(text).reels).at(300).mate.who, 'noa');
  assert.deepEqual([tape.at(5).mate, sharedRide(undefined, { id: 'c1' }).ride], [undefined, false]);
  assert.throws(() => fromFile(text.replace('"mates":[[', '"mates":[[{},')));
}

// Cameras: always outside the ground and looking at the player.
const subject = { x: 10, y: height(10, 5), z: 5, a: 0.4, v: 12, slip: 0 };
const lens = replayCamera(), pose = {};
const camera = { position: { x: 0, y: 5, z: 0, set: (x, y, z) => Object.assign(camera.position, { x, y, z }) }, lookAt: (x, y, z) => Object.assign(pose, { x, y, z }) };
lens.ahead = (s) => ({ ...subject, x: subject.x + 12 * s });
for (const angle of angles.filter((o) => o !== 'inside')) {
  lens.angle = angle;
  lens.delta = lens.still = 1 / 30;
  if (angle === 'free') lens.face();
  for (let i = 0; i < 20; i++) lens.place(camera, { x: 1, y: 0, z: 0 }, subject, (x, y, z) => y > height(x, z) + 0.2);
  const { position: c } = camera, d = [subject.x - c.x, subject.y + 1 - c.y, subject.z - c.z], far = Math.hypot(...d);
  const look = [pose.x - c.x, pose.y - c.y, pose.z - c.z], size = Math.hypot(...look);
  assert(c.y > height(c.x, c.z) + 0.15, angle);
  assert(far > 3 && far < 75, angle + ' ' + far);
  assert(d.reduce((sum, n, i) => sum + (n * look[i]) / far / size, 0) > 0.995, angle + ' looks at the player');
}
// A wall brings the camera closer.
lens.angle = 'behind';
lens.place(camera, { x: 1, y: 0, z: 0 }, subject, (x, y, z) => Math.hypot(x - subject.x, z - subject.z) < 3);
assert(Math.hypot(camera.position.x - subject.x, camera.position.z - subject.z) < 3.2);
for (const key of ['replay', 'replayHelp', 'replaySaveInfo', ...angles.map((k) => 'angle-' + k)]) assert.equal(strings[key].filter(Boolean).length, 3, key);
console.log(`replay ok · ${(bytes / 1024 / (1500 / rate / 60)).toFixed(0)} KB per minute · ${(cost / 1500).toFixed(3)} ms per step`);
