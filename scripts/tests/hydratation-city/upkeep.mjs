// The crews that mend the city and tow abandoned cars, without a browser.
import assert from 'node:assert/strict';
const root = '../../../page/game/hydratation-city/';
const { command, join, restoreCrowd, step, vehicle, world } = await import(root + 'core.js');
const { abandoned, depot, mendAt, propOf, sight, towAt, wayTo, yard } = await import(root + 'upkeep.js');
const { blockedGround, propsTouching, roadsideHits, vehiclesTouch } = await import(root + 'contacts.js');
const { visitProps } = await import(root + 'roadside.js');
const { createRecorder, createTape, fromFile, toFile } = await import(root + 'tape.js');
const { dist, height, inner, point } = await import(root + 'world.js');

const minute = 1800, fresh = world();
// An almost empty city is quick to simulate.
function city({ x, z, floor = 'G', y } = {}, quiet = true) {
  const w = structuredClone(fresh), me = join(w, 'local', 'Sol');
  if (quiet) w.cars = [];
  if (quiet) w.people = [];
  step(w, {});
  if (x !== undefined) Object.assign(me, { x, z, floor, y: y ?? height(x, z) });
  return { w, me };
}
const run = (w, ticks, stop) => {
  for (let i = 0; i < ticks; i++) {
    step(w, {});
    if (stop?.()) return i + 1;
  }
  return stop ? 0 : ticks;
};
// Goes to a moment without playing everything before it.
const skip = (w, tick) => (w.tick = Math.max(w.tick, Math.floor(tick / 30) * 30 - 2));
const find = (kind, near = { x: -424, z: -11 }) => {
  let best;
  for (let x = near.x - 200; x <= near.x + 200; x += 5)
    for (let z = near.z - 200; z <= near.z + 200; z += 5)
      visitProps(x, z, (o) => o.kind === kind && (!best || dist(o, near) < dist(best, near)) && (best = o) && false);
  assert(best, kind);
  return best;
};

{
  // The delay: 10 to 30 minutes for the street, 10 to 15 for a car.
  const { w } = city();
  const due = [], cars = [];
  for (let i = 0; i < 400; i++) {
    due.push(mendAt(w, 'rail:' + i, { tick: 500 }) - 500);
    cars.push(towAt(w, { id: 'c' + i, failed: 500 }) - 500);
  }
  assert(Math.min(...due) >= 10 * minute && Math.max(...due) <= 30 * minute);
  assert(Math.max(...due) - Math.min(...due) > 15 * minute, 'the visits are spread out');
  assert(Math.min(...cars) >= 10 * minute && Math.max(...cars) <= 15 * minute);
  w.soloRepairs = 'quick';
  assert(mendAt(w, 'rail:1', { tick: 0 }) <= 3 * minute, 'ten times faster on request');
}
{
  // Nobody around: nothing before the time, and simply repaired after it.
  const { w } = city({ x: 700, z: 380 }), o = find('avenue');
  w.broken[o.id] = { tick: w.tick, a: 1 };
  assert.equal(propOf(o.id).id, o.id);
  const due = mendAt(w, o.id, w.broken[o.id]);
  w.tick = due - 90;
  run(w, 60);
  assert(w.broken[o.id], 'still on the ground a moment before');
  assert(run(w, 90, () => !w.broken[o.id]), 'repaired out of sight');
  assert.equal(w.crews.length, 0, 'without a truck');
  // Not while a car stands on the base.
  w.broken[o.id] = { tick: w.tick, a: 1 };
  const blocker = vehicle('blocker', 'car', o.x, o.z, 0);
  w.cars.push(blocker);
  skip(w, mendAt(w, o.id, w.broken[o.id]) + 60);
  run(w, 90);
  assert(w.broken[o.id], 'never raised through a car');
  w.cars.length = 0;
  assert(run(w, 90, () => !w.broken[o.id]));
  // An object that no longer exists does not stay in the save for ever.
  w.broken['lamp:123:456'] = { tick: 0, a: 0 };
  run(w, 31);
  assert(!w.broken['lamp:123:456']);
}
const watch = (kinds, hit, near) => {
  const list = kinds.map((k) => (typeof k === 'string' ? find(k, near) : k)), [o] = list;
  const { w, me } = city({ x: o.x + 24, z: o.z + 16 });
  for (const q of list) w.broken[q.id] = { tick: w.tick, a: 0.7, ...hit };
  skip(w, Math.min(...list.map((q) => mendAt(w, q.id, w.broken[q.id]))));
  assert(run(w, 120, () => w.crews.length), 'a crew is sent: ' + o.id);
  return { w, me, o, list };
};
{
  // With the player close by, a crew drives up and does the work.
  const { w, me, o, list } = watch(['avenue', 'rail'], {});
  const [u] = w.crews, seen = new Set(), steps = new Set();
  assert(dist(u, me) > 140, 'it comes from far away');
  assert(!('ai' in u) && !('driver' in u), 'and is not a car of the traffic');
  let last = { x: u.x, z: u.z }, raised = 0;
  const ticks = run(w, 4 * minute, () => {
    if (!w.crews.length) return true;
    const [c] = w.crews;
    seen.add(c.phase);
    if (c.task) steps.add(c.task.step);
    assert(Math.hypot(c.x - last.x, c.z - last.z) < 1.2, 'it never jumps');
    assert(c.path.length < 40, 'only a short route travels in a snapshot');
    assert(!blockedGround(c), 'and stays on the road');
    if (c.phase === 'leave' && last.a !== undefined) assert(Math.cos(c.a - last.a) > 0.995, 'it does not turn on the spot');
    last = { x: c.x, z: c.z, a: c.a };
    const hit = w.broken[o.id];
    if (hit?.up !== undefined) {
      raised++;
      assert.equal(c.phase, 'work');
      assert(dist(c, o) < 20);
    }
  });
  assert(ticks > 30 * 30, 'it takes a while');
  for (const phase of ['drive', 'open', 'work', 'pack', 'leave']) assert(seen.has(phase), phase);
  for (const step of ['walk', 'raise', 'secure']) assert(steps.has(step), step);
  assert(raised > 100, 'the post goes up slowly');
  for (const q of list) assert(!w.broken[q.id], 'both pieces of the crash in one visit');
}
{
  // A piece that flew away is carried back first; a crane drags a heavy one.
  for (const [kind, step] of [['rail', 'bring'], ['tree', 'bring']]) {
    const { w, o } = watch([kind], { v: 24, d: 7, a: 0.2 });
    const steps = [];
    assert(run(w, 3 * minute, () => {
      const s = w.crews[0]?.task?.step;
      if (s && s !== steps.at(-1)) steps.push(s);
      return !w.broken[o.id];
    }), kind);
    assert.deepEqual(steps, ['walk', step, 'raise', 'secure'], kind);
  }
}
{
  // Everybody leaves half way: the work is finished without them.
  const { w, me, o } = watch(['avenue'], {});
  assert(run(w, 2 * minute, () => w.broken[o.id]?.up !== undefined));
  Object.assign(me, { x: 700, z: 380, y: height(700, 380) });
  run(w, 3);
  assert(!w.broken[o.id] && !w.crews.length);
  // A save in the middle of the work continues, also when the crew got lost.
  const again = watch(['avenue'], {});
  run(again.w, 2 * minute, () => again.w.broken[again.o.id]?.up !== undefined);
  const saved = JSON.parse(JSON.stringify(again.w)), lost = structuredClone(saved);
  restoreCrowd(saved);
  assert(run(saved, 2 * minute, () => !saved.broken[again.o.id]), 'the same crew goes on');
  lost.crews = [];
  restoreCrowd(lost);
  assert(lost.broken[again.o.id].up === undefined);
  const old = structuredClone(saved);
  delete old.crews;
  old.cars.push(Object.assign(vehicle('adrift', 'car', -300, 197.4, 0), { carrier: 'crew99' }));
  restoreCrowd(old);
  assert(Array.isArray(old.crews) && !old.cars.at(-1).carrier, 'older saves');
}

const at = { x: -422, z: 197.4, a: 0 };
const wreck = (over = {}, near = 24, place = at) => {
  const { w, me } = city({ x: place.x + near, z: place.z + 14, floor: place.floor, y: place.y });
  const c = Object.assign(vehicle('hulk', 'mustang', place.x, place.z, place.a), { damage: 0.95 }, place, over);
  c.y = place.y ?? height(c.x, c.z);
  w.cars.push(c);
  run(w, 31);
  return { w, me, c };
};
{
  // Which cars count: 10% left or less, standing, and with nobody in it.
  const { w, me, c } = wreck();
  assert(abandoned(w, c) && c.failed !== undefined);
  for (const [change, why] of [
    [{ damage: 0.89 }, 'more than 10%'], [{ driver: 'local' }, 'somebody drives it'], [{ passenger: 'local' }, 'somebody sits in it'], [{ ai: true }, 'traffic'],
    [{ police: true }, 'police'], [{ v: 3 }, 'still rolling'], [{ exhibit: true }, 'on show'], [{ stored: true }, 'in a garage'],
    [{ wreck: { tick: 0 } }, 'upside down'], [{ sinking: { tick: 0 } }, 'in the river'], [{ breakdown: 1 }, 'part of a job'], [{ type: 'bike' }, 'a bicycle'],
  ]) assert(!abandoned(w, { ...c, ...change }), why);
  assert(abandoned(w, { ...c, type: 'moto', damage: 0.9 }), 'the most a crash does to a motorcycle');
  me.job = { car: c.id };
  assert(!abandoned(w, c), 'part of a mission');
  delete me.job;
  // Repairing it stops the clock.
  c.damage = 0.2;
  run(w, 31);
  assert.equal(c.failed, undefined);
}
{
  // Picked up in front of the player and gone for good, then for sale again.
  const { w, c } = wreck();
  skip(w, towAt(w, c));
  assert(run(w, 120, () => w.crews.length));
  const phases = new Set();
  let highest = 0, before = c.y, moved = { x: c.x, z: c.z };
  assert(run(w, 4 * minute, () => {
    const u = w.crews[0];
    if (!w.cars.includes(c)) return true;
    if (u?.task) phases.add(u.task.step);
    if (c.carrier) {
      assert.equal(c.carrier, u.id);
      assert.equal(u.cargo, c.id);
      assert(Math.abs(c.y - before) < 0.2 && Math.hypot(c.x - moved.x, c.z - moved.z) < 1.4, 'lifted without a jump');
      highest = Math.max(highest, c.y - u.y);
      if (u.phase === 'leave') assert(Math.abs(c.y - u.y - 1.02) < 1e-6 && dist(c, u) < 1.2, 'it rides on the platform');
    }
    before = c.y;
    moved = { x: c.x, z: c.z };
  }));
  for (const s of ['walk', 'strap', 'raise', 'secure']) assert(phases.has(s), s);
  assert(highest > 2, 'over the edge of the platform');
  assert.equal(w.dealerReturns.length, 1);
  assert.equal(w.dealerReturns[0].car.type, 'mustang');
  assert(!w.dealerReturns[0].car.damage, 'returned in one piece');
}
{
  // Bought cars are kept: they wait at the workshop as damaged as they were.
  const { w, me, c } = wreck({ owner: 'local' }, 900);
  skip(w, towAt(w, c));
  assert(run(w, 120, () => me.towed));
  const kept = w.cars.find((o) => o.id === 'hulk');
  assert(kept && dist(kept, depot) < 45 && kept.damage === 0.95 && kept.owner === 'local');
  assert.equal(me.towed.type, 'mustang');
  assert(!abandoned(w, kept), 'and it is not towed again');
  assert.equal(w.crews.length, 0, 'nobody saw it');
  // The yard has room for several, on free ground.
  const cars = yard.map((s, i) => vehicle('yard' + i, 'mustang', s.x, s.z, s.a));
  for (const [i, q] of cars.entries()) {
    assert(!blockedGround(q) && !roadsideHits(w, q).length, 'yard ' + i);
    assert(!cars.some((o, j) => j > i && vehiclesTouch(q, o)), 'yard ' + i + ' apart');
  }
}
{
  // Somebody gets in while the crew is there: it leaves without the car.
  const { w, me, c } = wreck();
  skip(w, towAt(w, c));
  assert(run(w, 3 * minute, () => w.crews[0]?.phase === 'open'));
  c.driver = 'local';
  Object.assign(me, { x: c.x, z: c.z });
  run(w, 200);
  assert(!c.carrier && w.cars.includes(c) && ['pack', 'leave'].includes(w.crews[0]?.phase));
}
{
  // Up on the expressway, and heavy vehicles.
  const q = point(inner, 900), side = -3.6;
  const place = { x: q.x - Math.sin(q.a) * side, z: q.z + Math.cos(q.a) * side, y: q.y, a: q.a, floor: inner.id };
  const { w, me, c } = wreck({}, 0, place);
  Object.assign(me, { x: place.x + 20 * Math.cos(q.a), z: place.z + 20 * Math.sin(q.a) });
  const way = wayTo(w, c);
  assert(way.length > 1 && way.every((s) => s.floor === inner.id), 'it stays up there');
  const truck = wreck({ type: 'boxTruck' }, 900);
  skip(truck.w, towAt(truck.w, truck.c));
  run(truck.w, 90);
  assert(truck.w.cars.includes(truck.c) && !truck.c.damage, 'a lorry is repaired on the spot');
  const bike = wreck({ type: 'moto', courier: true }, 900);
  skip(bike.w, towAt(bike.w, bike.c));
  run(bike.w, 90);
  assert(bike.w.cars.includes(bike.c) && bike.c.courier && !bike.c.damage, 'and so is a delivery bike');
}
{
  // The choice of speed belongs to somebody who plays alone.
  const { w, me } = city();
  assert.equal(command(w, me, 'sky:-:0:clear:q'), 'environmentSet');
  assert.equal(w.soloRepairs, 'quick');
  assert.equal(command(w, me, 'sky:-:0:clear'), 'environmentSet');
  assert.equal(w.soloRepairs, 'quick', 'an older page leaves it alone');
  assert.equal(command(w, me, 'sky:-:0:clear:n'), 'environmentSet');
  assert.equal(w.soloRepairs, undefined);
}
{
  // A replay shows the crew at work, and its file stays small.
  const { w, me, o } = watch(['avenue'], {});
  const recorder = createRecorder(), truth = [];
  for (let i = 0; i < 1500; i++) {
    step(w, {});
    recorder.sample(w, 'local', null);
    const u = w.crews[0];
    truth.push(u && { x: u.x, z: u.z, phase: u.phase, up: w.broken[o.id]?.up, step: u.task?.step });
  }
  recorder.cut();
  assert(me.online && truth.some((q) => q?.step === 'raise'));
  const file = toFile({ name: 'x', when: 1, from: 0, to: recorder.ticks, reels: recorder.reels });
  const tape = createTape(fromFile(file).reels);
  for (let i = 5; i < 1490; i += 45) {
    const { w: then } = tape.at(i + 0.01), u = then.crews[0], q = truth[i];
    assert.equal(!!u, !!q, 'moment ' + i);
    if (!q) continue;
    assert(Math.hypot(u.x - q.x, u.z - q.z) < 0.6 && u.phase === q.phase && u.type === 'flatbed', 'moment ' + i);
    assert.equal(then.broken?.[o.id]?.up, q.up);
    assert.equal(u.task?.step, q.step);
    assert(!('path' in u), 'without the route');
  }
  const size = JSON.stringify(JSON.parse(recorder.reels[0].text).crews).length;
  assert(size < 6000, 'small: ' + size);
  // A recording from before the crews opens as well.
  const old = recorder.reels.map((q) => ({ ...q, text: JSON.stringify({ ...JSON.parse(q.text), crews: undefined }) }));
  assert.deepEqual(createTape(old).at(100).w.crews, []);
}
console.log('upkeep ok');
