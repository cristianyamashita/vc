// Fights with people in the street: the blows, the guard, who runs, who hits back, who
// calls the police, and that nobody dies of it.
import assert from 'node:assert/strict';
import { command, join, pose, roomInput, step, world } from '../../../page/game/hydratation-city/core.js';
import { blows, daze, guarding, outTicks, ownOutTicks } from '../../../page/game/hydratation-city/blows.js';
import { hitsBack } from '../../../page/game/hydratation-city/brawl.js';
import { bail } from '../../../page/game/hydratation-city/billing.js';
import { magazine } from '../../../page/game/hydratation-city/weapons.js';
import { dist, height } from '../../../page/game/hydratation-city/world.js';

const spot = { x: -262, z: -14.6 };
function scene({ id = 'local', people = 0, fights } = {}) {
  const w = world(), p = join(w, id, 'Kai');
  Object.assign(w, { hour: 11, hourPaused: true });
  for (let i = 0; i < 10; i++) step(w);
  Object.assign(p, { ...spot, a: 0, y: height(spot.x, spot.z), floor: 'G', v: 0 });
  p.owned.push('pistol', 'skate');
  w.cars = [];
  delete w.market;
  const all = w.people.filter((n) => n.id && !n.route && !n.officer && !n.contract);
  const first = all.find((n) => fights === undefined || hitsBack(n) === fights);
  const others = all.filter((n) => n !== first).slice(0, people);
  w.people = [first, ...others];
  for (const [i, n] of w.people.entries()) {
    delete n.habit;
    const at = i ? { x: p.x + 5 + i, z: p.z + (i % 2 ? 2 : -2) } : { x: p.x + 1, z: p.z };
    Object.assign(n, at, { y: height(at.x, at.z), a: Math.PI, v: 0, nextBreak: 1e9 });
  }
  return { w, p, o: first, others };
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Looks at somebody and does what `input` says.
function face(w, p, o, input = {}) {
  p.a = Math.atan2(o.z - p.z, o.x - p.x);
  step(w, { [p.id]: input });
}
function blow(w, p, o, hit = 1) {
  face(w, p, o, { hit });
  for (let i = 0; i < 30; i++) face(w, p, o, {});
}

// A punch lands a moment after the key and not again while the key repeats.
{
  const { w, p, o } = scene({ fights: false });
  face(w, p, o, { hit: 1 });
  assert.equal(o.hitAt, undefined);
  for (let i = 0; i < blows.punch.at; i++) face(w, p, o, { hit: 1 });
  assert.equal(o.hitAt, w.tick);
  assert.equal(daze(w, o), blows.punch.force);
  assert(!o.fall && !o.damage, 'a fist leaves no wound');
  // One case on the bill, however many blows, and below a robbery.
  assert.deepEqual(p.charges, { assault: { n: 1, sum: bail.assault } });
  assert(bail.assault < bail.robbery);
  assert.equal(o.panic.stage === 'run' || o.panic.stage === 'duck', true, 'they do not stay');
}
// Out of reach, behind the back, with a person on the ground: nothing.
{
  const { w, p, o } = scene({ fights: false });
  p.x -= 1.2;
  blow(w, p, o);
  assert.equal(o.hitAt, undefined, 'out of reach');
  const other = scene({ fights: false });
  other.p.a = Math.PI;
  for (let i = 0; i < 20; i++) step(other.w, { local: { hit: i ? 0 : 1 } });
  assert.equal(other.o.hitAt, undefined, 'behind the back');
  const down = scene({ fights: false });
  down.o.fall = { tick: down.w.tick, a: 0 };
  for (const hit of [1, 2]) blow(down.w, down.p, down.o, hit);
  assert.equal(down.o.hitAt, undefined, 'nobody kicks a person who is down');
}
// Whoever has enough faints for eight seconds, gets up and goes back to the walk.
for (const [hit, most] of [[1, 4], [2, 3]]) {
  const { w, p, o } = scene({ fights: false });
  let n = 0;
  while (!o.fall && n < 9) {
    delete o.panic;
    Object.assign(o, { x: p.x + 1, z: p.z });
    blow(w, p, o, hit);
    n++;
  }
  assert(o.fall && n === most, [hit, n].join());
  assert(!o.fall.fatal && o.fall.out === outTicks && o.fall.by === p.id);
  const at = o.fall.tick;
  while (o.fall) step(w, {});
  assert.equal(w.tick - at, outTicks);
  assert(w.people.includes(o) && !o.damage);
  for (let i = 0; i < 3000 && (o.panic || o.fight || o.brawl); i++) step(w, {});
  assert(!o.panic && !o.fight && !o.brawl && !o.fear, 'back to the walk');
  assert(!p.charges.people, 'nobody died');
}
// Somebody who hits back comes closer, lands blows and can be beaten or can win.
{
  const { w, p, o } = scene({ fights: true });
  blow(w, p, o);
  assert(o.brawl?.with === p.id, 'a fight');
  let hits = 0, before;
  const from = w.tick;
  while (!p.fall && w.tick - from < 1500) {
    before = p.hitAt;
    face(w, p, o, {});
    hits += p.hitAt !== before;
  }
  assert(p.fall && hits >= 6, 'whoever does nothing loses: ' + hits);
  assert(w.tick - from > 180, 'but not at once');
  assert(!p.fall.fatal && p.fall.out === ownOutTicks && !p.damage && !p.hospitalUntil);
  const cash = p.cash, own = [...p.owned];
  while (p.fall) step(w, {});
  for (let i = 0; i < 1800; i++) step(w, {});
  assert.deepEqual([p.cash, p.owned, p.hospitalUntil], [cash, own, undefined]);
  assert(!o.brawl && !o.panic, 'they walk on');
  assert.equal(daze(w, p), 0);
}
{
  const { w, p, o } = scene({ fights: true });
  let n = 0;
  while (!o.fall && !o.beaten && n < 12) blow(w, p, o), n++;
  assert(o.fall || o.beaten, 'they lose or give up');
  assert(n >= 3 && !p.fall, String(n));
}
// The guard keeps most of it out, wears out, and does nothing from behind.
{
  const { w, p, o } = scene({ fights: true });
  blow(w, p, o);
  const from = w.tick;
  let taken = 0;
  while (w.tick - from < 400 && o.brawl) {
    face(w, p, o, { guard: 1 });
    taken = Math.max(taken, daze(w, p));
  }
  assert(!p.fall && taken < 0.35, 'behind the guard: ' + taken);
  const back = scene({ fights: true });
  blow(back.w, back.p, back.o);
  back.p.a = 0;
  let felt = 0;
  for (let i = 0; i < 400; i++) {
    back.p.a = Math.atan2(back.p.z - back.o.z, back.p.x - back.o.x);
    step(back.w, { local: { guard: 1 } });
    felt = Math.max(felt, daze(back.w, back.p));
  }
  assert(felt > taken * 1.5, [felt, taken].join());
  // Two kicks open a guard.
  const open = scene({ fights: true });
  blow(open.w, open.p, open.o);
  open.o.brawl.guard = open.w.tick + 500;
  open.o.brawl.next = open.w.tick + 500;
  face(open.w, open.p, open.o);
  assert(guarding(open.w, open.o));
  const was = daze(open.w, open.o);
  blow(open.w, open.p, open.o, 2);
  assert(daze(open.w, open.o) < was + 0.1);
  blow(open.w, open.p, open.o, 2);
  blow(open.w, open.p, open.o, 2);
  assert(daze(open.w, open.o) > was + 0.15 || open.o.fall, 'open');
}
// With a weapon in the hand it is the butt: two are enough, and nothing is fired.
{
  const { w, p, o } = scene({ fights: true });
  assert.equal(command(w, p, 'draw-pistol'), 'armed');
  const { clip } = magazine(w, p);
  face(w, p, o, { hit: 1 });
  assert.equal(w.fights[p.lot].kind, 'butt');
  for (let i = 0; i < 30; i++) face(w, p, o, i < 12 ? { brake: -1 } : {});
  assert(!o.brawl && o.panic, 'nobody boxes against a weapon');
  assert(o.hitAt && !w.shots?.length && magazine(w, p).clip === clip, 'no shot');
  delete o.panic;
  Object.assign(o, { x: p.x + 1, z: p.z });
  face(w, p, o, { hit: 1 });
  for (let i = 0; i < 25 && !o.fall; i++) face(w, p, o, {});
  assert(o.fall && !o.fall.fatal);
  assert.equal(p.weapon, 'pistol');
}
// Those who saw it step back. One of them may call the police, and reaching them first
// ends the call.
{
  let called = 0, quiet = 0, stopped = 0;
  for (let round = 0; round < 14; round++) {
    const { w, p, o, others } = scene({ people: 5, fights: false });
    for (let i = 0; i < round * 47; i++) step(w, {});
    Object.assign(p, spot, { y: height(spot.x, spot.z), a: 0 });
    Object.assign(o, { x: p.x + 1, z: p.z, v: 0 });
    others.forEach((n, i) => Object.assign(n, { x: p.x + 5 + i, z: p.z + (i % 2 ? 2 : -2) }));
    delete o.dials;
    blow(w, p, o);
    delete o.dials;
    assert(!p.pursuit, 'the police need a moment');
    assert(others.some((n) => n.panic?.far), 'they noticed');
    const caller = others.find((n) => n.dials !== undefined);
    let phone = false;
    for (let i = 0; i < 700 && !p.pursuit; i++) {
      step(w, {});
      for (const n of others) if (n.phoning !== undefined) {
        phone = true;
        if (round % 2) {
          n.fall = { tick: w.tick, a: 0, out: 240 };
          stopped++;
        }
      }
    }
    assert.equal(!!caller, phone);
    if (p.pursuit) {
      called++;
      assert(phone && w.tick - p.calledAt < 2 && p.pursuit.want === 1 && !p.pursuit.fatalAt);
    } else quiet++;
    assert(!(phone && round % 2 && p.pursuit), 'the call was cut off');
  }
  assert(called > 1 && quiet > 1 && stopped > 0, [called, quiet, stopped].join());
}
// The same rules in a room, from what the network lets through.
{
  assert.deepEqual(roomInput({ hit: 2, guard: 1 }).hit, 2);
  assert.equal(roomInput({ guard: 1 }).guard, 1);
  assert.equal(roomInput({ hit: 7, guard: 'x' }).hit, undefined);
  const { w, p, o } = scene({ id: 'ana' });
  const q = join(w, 'rui', 'Rui');
  w.people = [];
  Object.assign(q, { x: p.x + 1, z: p.z, y: p.y, floor: p.floor });
  p.a = 0;
  for (let i = 0; i < 8; i++) step(w, { ana: roomInput({ hit: i ? 0 : 1 }) });
  assert(q.hitAt && !p.charges && w.fights[p.lot].kind === 'punch');
  for (let i = 0; i < 60; i++) step(w, {});
  assert.deepEqual(w.fights, {}, 'nothing is left behind');
  assert(o);
}
// Only with both feet on the ground and the hands free.
{
  const { w, p, o } = scene();
  p.owned.push('skate');
  w.skating = { [p.lot]: 'skate' };
  face(w, p, o, { hit: 1, guard: 1 });
  assert(!w.fights?.[p.lot], 'not on a board');
  delete w.skating[p.lot];
  p.fall = { tick: w.tick, a: 0 };
  face(w, p, o, { hit: 1 });
  assert(!w.fights?.[p.lot], 'not from the ground');
  delete p.fall;
  // A guard slows the steps down.
  w.people = [];
  p.a = 0;
  const walkOf = (input) => {
    const { x, z } = p;
    for (let i = 0; i < 15; i++) step(w, { local: input });
    return dist(p, { x, z });
  };
  const plain = walkOf({ go: 1, run: 1 }), slow = walkOf({ go: 1, run: 1, guard: 1 });
  assert(slow < plain * 0.4 && slow > 0.4, [plain, slow].join());
}
assert(wrap(0) === 0 && pose);
console.log('brawl ok');
