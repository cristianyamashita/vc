// Gestures on foot and sitting on the benches of the city.
import assert from 'node:assert/strict';
const root = '../../../page/game/hydratation-city/';
const { action, canGesture, command, join, leave, restoreCrowd, step, vehicle, world } = await import(root + 'core.js');
const { benches, gestureOf, gestures, onBench, seatNear } = await import(root + 'gestures.js');
const { dist, height } = await import(root + 'world.js');

// One street without residents or traffic, so only the players matter.
function scene(...names) {
  const w = world();
  w.people = [];
  w.cars = [];
  const players = names.map((name, i) => join(w, 'p' + i, name));
  return { w, players };
}
const put = (p, x, z, a = 0) => Object.assign(p, { x, z, y: height(x, z), a, v: 0, floor: 'G' });
const run = (w, seconds, inputs = {}) => {
  for (let i = 0; i < seconds * 30; i++) step(w, inputs);
};

{
  const { w, players: [p] } = scene('Kai');
  put(p, 640, 813);
  assert.equal(gestureOf(w, p), undefined);
  for (const key of ['wave', 'cheer']) {
    assert.equal(command(w, p, key), 'ok');
    assert.equal(gestureOf(w, p).kind, key);
    run(w, gestures[key].lasts - 0.2);
    assert.equal(gestureOf(w, p)?.kind, key);
    run(w, 0.4);
    assert.equal(gestureOf(w, p), undefined, key + ' ends by itself');
  }
  // A dance goes on until the player moves or asks for it again.
  command(w, p, 'dance');
  run(w, 20);
  assert.equal(gestureOf(w, p).kind, 'dance');
  command(w, p, 'dance');
  assert.equal(gestureOf(w, p), undefined);
  for (const input of [{ go: 1 }, { side: -1 }, { turn: 1 }]) {
    command(w, p, 'dance');
    step(w, { p0: input });
    assert.equal(gestureOf(w, p), undefined);
  }
  // Waving does not stop a walk.
  const x = p.x;
  command(w, p, 'wave');
  p.a = 0;
  run(w, 1, { p0: { go: 1 } });
  assert.ok(p.x > x + 2 && gestureOf(w, p).kind === 'wave');
  // One gesture replaces the other.
  command(w, p, 'cheer');
  assert.equal(gestureOf(w, p).kind, 'cheer');

  // Busy hands, skates and vehicles.
  p.owned.push('pistol');
  command(w, p, 'dance');
  assert.equal(command(w, p, 'draw-pistol'), 'armed');
  step(w);
  assert.equal(gestureOf(w, p), undefined);
  // The weapon waits in the pocket, and is back in the hand afterwards.
  assert.notEqual(command(w, p, 'cheer'), 'busy');
  step(w);
  assert.ok(gestureOf(w, p).kind === 'cheer' && !p.weapon);
  run(w, 4);
  assert.ok(!gestureOf(w, p) && p.weapon === 'pistol');
  command(w, p, 'holster');
  command(w, p, 'dance');
  command(w, p, 'roller');
  step(w);
  assert.equal(gestureOf(w, p), undefined);
  assert.equal(command(w, p, 'wave'), 'busy');
  command(w, p, 'roller');
  assert.ok(canGesture(w, p));
  command(w, p, 'dance');
  p.fall = { tick: w.tick, a: 0 };
  step(w);
  assert.equal(gestureOf(w, p), undefined);
  assert.equal(command(w, p, 'wave'), '');
  delete p.fall;
  const c = vehicle('mine', 'car', p.x + 2, p.z);
  c.driver = p.id;
  w.cars.push(c);
  assert.equal(command(w, p, 'dance'), 'busy');
}

{
  // Every bench can be reached on foot, used and left again.
  const { w, players: [p, q] } = scene('Kai', 'Bob');
  put(q, 640, 813);
  let seats = 0;
  for (const b of benches) {
    const at = JSON.stringify([Math.round(b.x), Math.round(b.z)]);
    // One bench stands before the door of a bar. Its end stays free for sitting.
    const place = b === benches[4] ? 0.8 : 0;
    put(p, b.x + 0.95 * Math.cos(b.a) - place * Math.sin(b.a), b.z + 0.95 * Math.sin(b.a) + place * Math.cos(b.a), 1);
    const from = { x: p.x, z: p.z };
    assert.equal(action(w, p), 'sit', 'sit at ' + at);
    assert.equal(command(w, p, 'use'), 'ok');
    assert.ok(onBench(w, p) && Math.abs(Math.sin(p.a - b.a)) < 1e-9);
    assert.ok(Math.abs(dist(p, b) - place) < 0.01, 'the nearest place is taken');
    const { x, z, a } = p;
    run(w, 0.5, { p0: { go: 1, turn: 1 } });
    assert.deepEqual([p.x, p.z, p.a], [x, z, a], 'nobody slides off the bench');
    assert.equal(action(w, p), 'standUp');
    assert.equal(command(w, p, 'use'), 'ok');
    assert.ok(!onBench(w, p) && dist(p, from) < 0.8, 'stands up in front of ' + at);
    step(w);
    assert.equal(p.floor, 'G');
    seats += b.places.length;
  }
  assert.ok(benches.length > 60 && seats > 200);
}

{
  // Several people share a bench without sharing a place.
  const { w, players } = scene('A', 'B', 'C', 'D');
  const b = benches[1];
  for (const p of players) {
    put(p, b.x + 0.95 * Math.cos(b.a), b.z + 0.95 * Math.sin(b.a));
    command(w, p, 'sit');
  }
  const [first, second, third, last] = players;
  assert.ok([first, second, third].every((p) => onBench(w, p)));
  assert.ok(!onBench(w, last), 'the bench is full');
  for (const p of players) for (const q of players) if (p !== q && p !== last && q !== last) assert.ok(dist(p, q) > 0.7);
  // Leaving the game frees the place.
  leave(w, second);
  step(w);
  assert.equal(gestureOf(w, second), undefined);
  assert.ok(seatNear(w, last));
  // Any other command starts by getting up.
  first.owned.push('pistol');
  assert.equal(command(w, first, 'draw-pistol'), 'armed');
  assert.ok(!onBench(w, first) && dist(first, b) > 0.6);
  assert.equal(command(w, third, 'drone'), 'ok');
  assert.ok(!onBench(w, third) && third.drone);
}

{
  // A saved game keeps somebody sitting and drops what no longer holds.
  const { w, players: [p] } = scene('Kai');
  const b = benches[1];
  put(p, b.x + 0.9 * Math.cos(b.a), b.z + 0.9 * Math.sin(b.a));
  command(w, p, 'sit');
  const copy = JSON.parse(JSON.stringify(w)), again = join(copy, p.id, 'Kai');
  step(copy);
  assert.ok(onBench(copy, again) && dist(again, b) < 0.05);
  Object.assign(again, { x: again.x + 30 });
  step(copy);
  assert.equal(gestureOf(copy, again), undefined, 'a teleport ends it');
  // Worlds saved before gestures existed.
  delete copy.gestures;
  assert.equal(canGesture(copy, again), false);
  restoreCrowd(copy);
  step(copy);
  put(again, 640, 813);
  assert.equal(command(copy, again, 'wave'), 'ok');
}
console.log('PASS gestures');
