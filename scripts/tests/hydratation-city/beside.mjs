// Noa does what the player does: on the free half of the bed, the next cushion, the
// other lounger. She gets up with them, and stands where there is nothing beside them.
import assert from 'node:assert/strict';

const root = '../../../page/game/hydratation-city/';
const { action, command, join, step, world: newWorld } = await import(root + 'core.js');
const { addresses, blocked, visit } = await import(root + 'addresses.js');
const { gestureOf, onBench } = await import(root + 'gestures.js');
const { benches, placeNear, seatsIn, sunshades } = await import(root + 'places.js');
const { clearStep, radius, walkers } = await import(root + 'contacts.js');
const { resorts } = await import(root + 'seafront.js');
const { companion } = await import(root + 'tutor.js');
const { upperLevel } = await import(root + 'house-plan.js');
const { yardPools } = await import(root + 'yard-pools.js');
const { dist, height, home, houseAt, solid } = await import(root + 'world.js');

const world = (...names) => {
  const w = newWorld();
  w.cars = [];
  w.people = [];
  return { w, players: names.map((name, i) => join(w, 'p' + i, name)) };
};
const { w, players: [p, q] } = world('Kai', 'Bo');
q.online = false;
const run = (tutor, ticks, until) => {
  for (let i = 0; i < ticks; i++) {
    w.tick++;
    tutor.step(w, p, 1 / 30);
    if (until?.()) return i;
  }
};
const resting = () => p.rest?.kind ?? (onBench(w, p) ? gestureOf(w, p).pose ?? 'seat' : '');
// Sits or lies down at `at`, with Noa beside, and up again. Returns what she did.
function visitPlace(at, what) {
  delete w.gestures[p.lot];
  delete p.rest;
  Object.assign(p, at, { v: 0 });
  const key = action(w, p);
  if (key !== 'sit' && key !== 'sleep') return;
  const tutor = companion('noa');
  run(tutor, 30);
  // Out of sight where there is no room to stand for two.
  const cramped = tutor.way !== 'foot';
  assert.equal(command(w, p, 'use'), 'ok', what);
  const own = resting(), seat = { x: p.x, z: p.z };
  const ticks = run(tutor, 130, () => tutor.sits);
  if (!tutor.sits) {
    assert(tutor.way !== 'foot' || dist(tutor, p) < 6, what + ': stands near');
    assert.equal(command(w, p, 'use'), 'ok', what);
    return { own, did: '' };
  }
  const place = { x: tutor.x, z: tutor.z, a: tutor.a };
  run(tutor, 40);
  assert(tutor.sits && dist(tutor, place) < 1e-9 && tutor.a === place.a && tutor.v === 0, what + ': stays there');
  assert(dist(tutor, seat) > 0.6 && dist(tutor, seat) < (what === 'yard' ? 19 : 4.7) && Math.abs(tutor.y - p.y) < 0.8 && tutor.floor === p.floor, what);
  assert.equal(command(w, p, 'use'), 'ok', what);
  run(tutor, 25);
  if (cramped && tutor.way === 'away') return { own, apart: dist(place, seat), ticks };
  assert(!tutor.sits && tutor.way === 'foot' && dist(tutor, p) < 6, what + ': up again ' + JSON.stringify([tutor.sits, tutor.way, dist(tutor, p), seat, place, [p.x, p.z]]));
  assert(clearStep(w, tutor, tutor.x, tutor.z, walkers(w)), what + ': stands on free ground');
  return { own, apart: dist(place, seat), ticks };
}
const tally = {};
function note(kind, r, did) {
  const o = (tally[kind] ??= { n: 0, beside: 0, slow: 0 });
  o.n++;
  if (!did) return;
  o.beside++;
  o.late = (o.late ?? 0) + (r.ticks > 60);
  o.slow = Math.max(o.slow, r.ticks);
}

// In the buildings, one of each different plan.
{
  const seen = new Set();
  for (const a of addresses) for (let level = 0; level < a.levels; level++) {
    const kinds = a.type + level + '/' + Math.round(a.width);
    if (seen.has(kinds)) continue;
    seen.add(kinds);
    const room = visit(`I:${a.id}:${level}`), done = new Set();
    for (const seat of seatsIn(room)) {
      const sort = [seat.pose, seat.lean, seat.seat].join();
      if (done.has(sort)) continue;
      let at;
      for (let r = 0.4; r < 1.55 * (seat.far ?? 1) && !at; r += 0.2) for (let i = 0; i < 24 && !at; i++) {
        const t = (i * Math.PI) / 12, x = seat.x + r * Math.cos(t), z = seat.z + r * Math.sin(t);
        if (blocked(room, x, z, radius, false, seat.y)) continue;
        const o = { x, z, y: seat.y, floor: room.floor, a: t + Math.PI }, near = placeNear(o, 1.55, () => false);
        if (near && dist(near, seat) < 0.01) at = o;
      }
      if (!at) continue;
      const r = visitPlace(at, `${a.type} ${a.id}:${level} ${sort}`);
      if (!r) continue;
      done.add(sort);
      note('inside ' + (seat.pose ?? 'seat'), r, r.apart);
      // Whoever has a second bed or lounger next to them is not left with a chair.
      if (seat.pose === 'sleep' && r.apart) assert(r.apart < 4.7);
    }
  }
}
// Outside, on the first free side of each one.
const around = (what, o, y = height(o.x, o.z)) => {
  for (let r = 0.75; r < 2; r += 0.2) for (let i = 0; i < 24; i++) {
    const t = (i * Math.PI) / 12, x = o.x + r * Math.cos(t), z = o.z + r * Math.sin(t);
    if (solid(x, z, radius, false)) continue;
    const res = visitPlace({ x, z, y, floor: 'G', a: t + Math.PI }, what);
    if (res) return note(what, res, res.apart), res;
  }
};
for (const o of sunshades.filter((_, i) => i % 24 === 0)) assert(around('beach', { x: o.x + 0.986 * Math.cos(o.turn), z: o.z - 0.986 * Math.sin(o.turn) }).apart < 2.1);
for (const r of resorts) for (const o of r.loungers.filter((_, i) => i % 5 === 0)) assert(around('pool', o).apart < 2.1);
for (const o of benches.filter((_, i) => i % 17 === 0)) assert(around('bench', o)?.apart < 1);
for (const o of yardPools.filter((_, i) => i % 9 === 0)) for (const l of o.loungers.slice(0, 1)) assert(around('yard', l, o.top)?.apart < 19);
for (const [kind, o] of Object.entries(tally)) console.log('PASS', kind + ':', o.beside, 'of', o.n, 'beside the player, at most', (o.slow / 30).toFixed(1), 's' + (o.late ? `, ${o.late} after 2 s` : ''));

// At home: the cushions of the sofa and the halves of the double bed.
{
  const h = home(p.lot), house = houseAt(h.x, h.z), tutor = companion('noa');
  Object.assign(p, { x: house.x - 3.58, z: house.z + 2.46, y: house.y + 0.16, floor: 'H0', a: 0, v: 0 });
  run(tutor, 30);
  assert.equal(command(w, p, 'sit'), 'ok');
  run(tutor, 130, () => tutor.sits);
  assert(tutor.sits.pose === 'sit' && dist(tutor, p) > 0.9 && dist(tutor, p) < 1.3 && tutor.a === p.a, 'on the next cushion');
  // Somebody else wants that place: she takes the third one.
  const was = { x: tutor.x, z: tutor.z };
  Object.assign(q, { ...was, y: tutor.y, floor: 'H0', online: true });
  run(tutor, 130);
  assert(tutor.sits && dist(tutor, was) > 0.9, 'another cushion');
  q.online = false;
  assert.equal(command(w, p, 'use'), 'ok');
  run(tutor, 10);
  assert(!tutor.sits && tutor.way === 'foot');
  // Both bedrooms, also the one with the narrow bed.
  for (const side of [-1, 1]) {
    Object.assign(p, { x: house.x + side * 3.4, z: house.z - 0.7, y: house.y + upperLevel, floor: 'H1', a: side < 0 ? Math.PI : 0, v: 0 });
    run(tutor, 40);
    assert.equal(command(w, p, 'sleep'), 'ok', 'bed ' + side);
    run(tutor, 130, () => tutor.sits);
    assert(tutor.sits?.pose === 'sleep' && dist(tutor, p) > 0.8 && dist(tutor, p) < 1.3, 'on the other side of bed ' + side);
    assert.equal(command(w, p, 'use'), 'ok');
    run(tutor, 20);
    assert(!tutor.sits && tutor.way === 'foot');
  }
  console.log('PASS the sofa and the beds at home, also with a visitor');
}
// Told to wait she stays where she is, and she waves back.
{
  const tutor = companion('noa');
  Object.assign(p, { x: -240, z: 14, y: height(-240, 14), floor: 'G', a: 0, v: 0 });
  delete p.rest;
  run(tutor, 40);
  assert.equal(command(w, p, 'cheer'), 'ok');
  run(tutor, 25);
  assert.equal(tutor.act?.kind, 'cheer');
  console.log('PASS celebrates along');
}
