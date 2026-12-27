// One or two officers against somebody with empty hands: they grab instead of
// shooting, and the suspect can keep them out, get loose, knock them out or be
// arrested. With a third one there, the weapons are back.
import assert from 'node:assert/strict';
import { command, join, restoreCrowd, step, world } from '../../../page/game/hydratation-city/core.js';
import { daze, stanceOf } from '../../../page/game/hydratation-city/blows.js';
import { holdTicks } from '../../../page/game/hydratation-city/grapple.js';
import { inCustody, orderTicks } from '../../../page/game/hydratation-city/officers.js';
import { dist, height } from '../../../page/game/hydratation-city/world.js';
import { callPolice } from './on-call.mjs';

const spots = [[-150, -14.5], [-262, -14.6], [-600, 14.5]];
function scene(cops = 2, [x, z] = spots[0]) {
  const w = world(), p = join(w, 'local', 'Kai');
  Object.assign(w, { hour: 11, hourPaused: true });
  Object.assign(p, { x, z, a: 0, y: height(x, z), floor: 'G', v: 0, cash: 400 });
  w.cars = w.cars.filter((c) => dist(c, p) < 90);
  delete w.market;
  w.people = w.people.filter((n) => dist(n, p) < 70);
  const c = callPolice(w, p, { cops });
  for (let i = 0; i < 900 && !p.pursuit.order; i++) step(w);
  assert.equal(p.pursuit.order, 'stop');
  return { w, p, c };
}
const crew = (w, p) => w.people.filter((n) => n.duty === p.id);
const nearest = (w, p) => crew(w, p).filter((n) => !n.fall).sort((a, b) => dist(a, p) - dist(b, p))[0];
function look(w, p) {
  const n = nearest(w, p);
  if (n) p.a = Math.atan2(n.z - p.z, n.x - p.x);
  return n ? dist(n, p) : Infinity;
}
// Hits whoever is close, and `late` ticks after somebody gets hold of them.
const fights = (late, hit = 1) => (w, p) => {
  const gap = look(w, p);
  return (p.grip ? w.tick - p.grip.at > late : gap < 1.5) ? { hit } : {};
};
// Plays on until the arrest, or for `limit` ticks.
function play(w, p, input, limit = 1500) {
  const out = { orders: [], shots: 0, drawn: 0, grips: 0, loose: 0, down: 0, most: 0, want: 0 }, from = w.tick, fallen = new Set();
  let grip;
  while (w.tick - from < limit && !inCustody(p) && !p.rescue && p.pursuit) {
    step(w, { local: input(w, p, w.tick - from) });
    out.shots += (w.shots ?? []).filter((s) => s.tick === w.tick).length;
    if (p.grip && !grip) out.grips++;
    if (!p.grip && grip && !inCustody(p)) out.loose++;
    grip = p.grip;
    const mine = crew(w, p), order = p.pursuit?.order;
    if (p.pursuit?.hands && mine.some((n) => n.weapon)) out.drawn++;
    out.most = Math.max(out.most, mine.length);
    out.want = Math.max(out.want, p.pursuit?.want ?? 0);
    if (order && out.orders.at(-1) !== order) out.orders.push(order);
    for (const n of w.people) if (n.officer && n.fall?.out) fallen.add(n.id + ' ' + n.fall.tick);
    assert(!w.people.some((n) => n.officer && n.fall?.fatal), 'nobody dies of a fist');
  }
  return { ...out, down: fallen.size, took: w.tick - from };
}

// Whoever stands still is arrested as always, without being touched.
for (const cops of [1, 2]) {
  const { w, p } = scene(cops), { took, grips, shots } = play(w, p, () => ({}));
  assert(p.arrest.stage === 'hands' && !grips && !shots && took < 150);
}
// Whoever walks on or runs is grabbed. No weapon leaves its holster.
for (const at of spots)
  for (const run of [0, 1]) {
    const { w, p } = scene(2, at), { orders, grips, drawn, shots, took } = play(w, p, () => ({ go: 1, run }));
    assert.equal(p.arrest?.stage, 'hands', 'on their feet');
    assert.deepEqual(orders, ['stop', 'grab']);
    assert(grips === 1 && !drawn && !shots && !p.damage && took > orderTicks && took < 800, JSON.stringify({ grips, drawn, shots, took }));
  }
console.log('PASS whoever walks on is held and not shot at');

// In the grip nobody goes anywhere, and the arrest comes after holdTicks, sooner
// with a colleague at the other arm.
{
  const long = {};
  for (const cops of [1, 2]) {
    const { w, p } = scene(cops);
    while (!p.grip) step(w, { local: { go: 1 } });
    const { x, z } = p, at = w.tick, owned = p.owned.push('pistol');
    assert(owned && command(w, p, 'draw-pistol') === 'busy' && !p.weapon);
    while (p.grip) {
      step(w, { local: { go: 1, run: 1, jump: 1 } });
      assert(Math.hypot(p.x - x, p.z - z) < 0.3 && !w.jumps?.[p.lot], 'held');
    }
    assert(inCustody(p));
    long[cops] = w.tick - at;
  }
  assert(Math.abs(long[1] - holdTicks) < 3 && long[2] < long[1] - 5 && long[2] > 50, JSON.stringify(long));
  // A save in the middle of it goes on.
  const { w, p } = scene(1);
  while (!p.grip) step(w, { local: { go: 1 } });
  const again = JSON.parse(JSON.stringify(w)), q = again.players.local;
  restoreCrowd(again);
  for (let i = 0; i < 200 && !inCustody(q); i++) step(again);
  assert(inCustody(q));
  console.log('PASS held for', (long[1] / 30).toFixed(1), 's by one and', (long[2] / 30).toFixed(1), 's by two');
}
// Three quick punches open the grip, and the officer needs a moment.
{
  const { w, p } = scene(1);
  while (!p.grip) step(w, { local: { go: 1 } });
  const cop = w.people.find((n) => n.id === p.grip.by);
  // Even with the back to them.
  p.a += 2.4;
  let hits = 0, was = 0;
  while (p.grip) {
    step(w, { local: { hit: 1 } });
    if (cop.hitAt === w.tick) hits++;
  }
  assert(!inCustody(p) && hits === 3, 'hits ' + hits);
  assert(cop.again > w.tick + 30 && daze(w, cop) > 0.4);
  was = dist(cop, p);
  for (let i = 0; i < 20; i++) step(w);
  assert(dist(cop, p) > was + 0.4 && !p.grip, 'pushed away');
  assert.equal(p.charges.assault.n, 1);
  assert(p.charges.assault.sum > 200, 'an officer costs more');
  console.log('PASS out of the grip with three punches');
}
// The guard keeps the hands out until it is worn, and does not count as giving up.
{
  const { w, p } = scene(1);
  let tries = 0, last;
  const { grips, took, orders } = play(w, p, () => {
    look(w, p);
    const f = nearest(w, p)?.fight;
    if (f?.kind === 'grab' && f.at !== last) (tries++), (last = f.at);
    return { guard: 1 };
  });
  assert(p.arrest && grips === 1 && tries >= 3 && took > 240, JSON.stringify({ grips, tries, took }));
  assert.deepEqual(orders, ['stop', 'grab'], 'fists up is not hands up');
  assert(stanceOf(w, p) === undefined && !p.grip);
  console.log('PASS the guard holds for', tries - 1, 'attempts');
}
// Fighting back works for a while. Every officer who faints brings others, and with
// three of them there it is over. Without moving, nobody shoots at them.
{
  const all = [];
  for (const at of spots)
    for (const cops of [1, 2])
      for (const hit of [1, 2]) {
        const { w, p } = scene(cops, at), r = play(w, p, fights(9, hit));
        all.push(r);
        assert(r.down >= 1 && r.took > 200, 'one of them at least: ' + JSON.stringify(r));
        assert(p.arrest && !r.shots, 'and arrested in the end ' + JSON.stringify(r));
        assert(!r.drawn);
        assert(r.want > 1, 'others are called');
      }
  const mean = (key) => (all.reduce((n, r) => n + r[key], 0) / all.length).toFixed(1);
  assert(all.some((r) => r.orders.includes('tackle')), 'the third one brings the old rules back');
  console.log('PASS a fight takes', (mean('took') / 30).toFixed(0), 's, with', mean('down'), 'officers down and', mean('loose'), 'times loose');
}
// The time to run: both on the ground, and nobody around for some seconds.
{
  const { w, p } = scene(1);
  while (!w.people.some((n) => n.officer && n.fall)) step(w, { local: fights(6)(w, p) });
  const from = w.tick, cop = w.people.find((n) => n.officer && n.fall);
  let free = 0;
  // Away from the body, which is in the way like anybody else.
  p.a = Math.atan2(p.z - cop.z, p.x - cop.x);
  while (cop.fall) step(w, { local: { go: 1, run: 1 } }), free++;
  assert(free > 200 && dist(cop, p) > 30 && !inCustody(p), JSON.stringify({ free, far: dist(cop, p), arrest: p.arrest?.stage }));
  assert(p.pursuit.want >= 2 && w.tick > from);
  console.log('PASS a head start of', dist(cop, p).toFixed(0), 'm');
}
// A shot is a different matter: from then on they draw, also at empty hands.
{
  const { w, p } = scene(2);
  p.pursuit.attackAt = w.tick;
  const { drawn, orders } = play(w, p, () => ({ go: 1 }), 200);
  assert(orders.includes('tackle') && !orders.includes('grab') && !drawn);
  const three = scene(3), r = play(three.w, three.p, () => ({ go: 1 }), 300);
  assert(!r.orders.includes('grab') && three.p.arrest?.stage === 'floor');
  console.log('PASS the hands only for one or two, and for nobody who shot');
}
