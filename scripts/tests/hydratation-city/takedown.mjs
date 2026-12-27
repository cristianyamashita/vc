// Somebody without a weapon who walks away from the police: the order to stop,
// then an officer brings them down, and shots at whoever still gets away. These are
// the rules with three officers. One or two use their hands, see grapple.mjs.
import assert from 'node:assert/strict';
import { command, join, recovering, restoreCrowd, step, vehicle, world } from '../../../page/game/hydratation-city/core.js';
import { besideBody, inCustody, orderTicks, tackleTicks } from '../../../page/game/hydratation-city/officers.js';
import { dist, height } from '../../../page/game/hydratation-city/world.js';
import { callPolice } from './on-call.mjs';

function scene(x = -150, z = -14.5, cops = 3) {
  const w = world(), p = join(w, 'local', 'Kai');
  w.hour = 11;
  w.hourPaused = true;
  Object.assign(p, { x, z, a: 0, y: height(x, z), floor: 'G', v: 0, cash: 400 });
  // Only what is around, so that a tick takes little time.
  w.cars = w.cars.filter((c) => dist(c, p) < 90);
  delete w.market;
  w.people = w.people.filter((n) => dist(n, p) < 70);
  callPolice(w, p, { cops });
  for (let i = 0; i < 900 && !p.pursuit.order; i++) step(w);
  assert.equal(p.pursuit.order, 'stop', 'the first thing is an order');
  assert(!p.pursuit.defied);
  return { w, p };
}
const crew = (w, p) => w.people.filter((n) => n.duty === p.id);
const shotsOf = (w) => (w.shots ?? []).filter((s) => s.tick === w.tick).length;
// Until the handcuffs, or as long as `limit` ticks. What happened on the way.
function resist(w, p, input, limit = 1500) {
  const from = w.tick, seen = [], when = {};
  let shots = 0, drawn = 0;
  while (w.tick - from < limit && !inCustody(p) && !p.rescue) {
    step(w, { local: input(w.tick - from) });
    shots += shotsOf(w);
    if (crew(w, p).some((n) => n.weapon)) drawn++;
    const order = p.fall ? 'down' : p.pursuit?.order;
    if (order && seen.at(-1) !== order) {
      seen.push(order);
      when[order] ??= w.tick - from;
    }
  }
  return { seen, when, shots, drawn, took: w.tick - from };
}

// Whoever stands still is arrested on their feet, without a scratch.
{
  const { w, p } = scene(), { seen, shots, took } = resist(w, p, () => ({}));
  assert.equal(p.arrest.stage, 'hands');
  assert(!shots && !p.damage && seen.join() === 'stop' && took < 300);
  console.log('PASS standing still is enough, in', (took / 30).toFixed(1), 's');
}
// Walking up and down, in circles or away: down within a few seconds. This is
// what used to go on forever.
for (const [name, input] of Object.entries({
  away: () => ({ go: 1 }),
  'to and fro': (i) => ({ go: Math.floor(i / 90) % 2 ? 1 : -1 }),
  'in circles': () => ({ go: 1, turn: 0.5 }),
  'stop and go': (i) => ({ go: i % 60 < 30 ? 1 : 0 }),
}))
  for (const [x, z] of [[-150, -14.5], [-262, -14.6], [-600, 14.5]]) {
    const { w, p } = scene(x, z), { seen, shots, drawn, took } = resist(w, p, input);
    assert.equal(p.arrest?.stage, 'floor', name);
    assert(took > orderTicks && took < 330, name + ' took ' + took);
    assert(drawn > 40 && !shots && !p.damage, 'a weapon in sight and no shot');
    assert(['stop,tackle,down', 'stop,down'].includes(seen.join()), seen.join());
  }
console.log('PASS whoever walks on is brought to the ground');
// The hold, then hands up, handcuffs and the ride as always.
{
  const { w, p } = scene();
  resist(w, p, () => ({ go: 1 }));
  const cop = w.people.find((n) => n.escort === p.id), stages = [], long = {};
  assert(p.fall && !p.fall.fatal && cop.lunge && cop.task === 'floor' && recovering(w, p));
  const saved = JSON.stringify(w);
  let beside = 0;
  for (let i = 0; i < 1400 && inCustody(p); i++) {
    const { stage } = p.arrest;
    if (stages.at(-1) !== stage) stages.push(stage);
    long[stage] = (long[stage] || 0) + 1;
    if (stage === 'floor') {
      assert(p.fall, 'on the ground until they may get up');
      if (besideBody(cop, p) < 0.9) beside++;
    } else assert(!p.fall);
    step(w, { local: { go: 1, side: 1 } });
  }
  assert.deepEqual(stages, ['floor', 'hands', 'cuff', 'walk', 'board', 'drive']);
  assert(long.floor > 45 && long.floor < 90 && beside > 25, JSON.stringify({ ...long, beside }));
  assert.equal(p.bill.items[0].kind, 'station');
  // A save from the ground goes on.
  const again = JSON.parse(saved);
  restoreCrowd(again);
  const q = again.players.local;
  for (let i = 0; i < 1400 && inCustody(q); i++) step(again);
  assert(!inCustody(q) && q.bill && !again.people.some((n) => n.escort || n.unit));
  console.log('PASS held on the ground for', (long.floor / 30).toFixed(1), 's, and then the arrest as always');
}
// A runner may slip away from an officer, who falls. In the end they shoot, and
// one hit brings the runner down instead of killing them.
{
  let dodged = 0, shot = 0, hospital = 0;
  const times = [];
  for (const [x, z] of [[-150, -14.5], [-262, -14.6], [200, -14.5], [-600, 14.5]])
    for (const turn of [0, 0.4, -0.25]) {
      const { w, p } = scene(x, z);
      let floored = false;
      const { when, shots, took } = resist(w, p, () => {
        floored ||= w.people.some((n) => n.lunge && n.fall && !n.fall.fatal);
        return { go: 1, run: 1, turn };
      }, 2400);
      times.push(took);
      if (floored) dodged++;
      if (shots) {
        shot++;
        assert(when.fire >= orderTicks, 'after the order');
        assert(floored || when.fire >= orderTicks + tackleTicks - 2, 'and after trying to hold them');
      }
      if (p.rescue) hospital++;
      assert(p.arrest || p.pursuit, 'arrested or still running');
      if (p.arrest) assert(p.damage === undefined || p.damage < 0.5, 'shot in the leg');
    }
  assert(dodged && shot && !hospital, JSON.stringify({ dodged, shot, hospital }));
  assert(times.filter((t) => t < 1200).length >= 9, times.join());
  console.log('PASS running: officers who miss', dodged, 'times shot at', shot, 'of 12, median', (times.sort((a, b) => a - b)[6] / 30).toFixed(0), 's');
}
// Giving up in the middle is always possible, and moving on again is not free.
{
  const { w, p } = scene();
  resist(w, p, () => ({ go: 1 }), 50);
  const { defied } = p.pursuit;
  assert(defied > 30 && defied < orderTicks);
  for (let i = 0; i < 40; i++) step(w);
  assert(p.pursuit.defied <= defied + 3 && !p.fall, 'the clock stops with them');
  const covering = crew(w, p).filter((n) => n.weapon).length;
  assert(covering && crew(w, p).some((n) => !n.weapon), 'one goes there, the others cover them');
  const { seen, shots } = resist(w, p, () => ({}));
  assert(p.arrest.stage === 'hands' && !shots && !seen.includes('down'));
  const second = scene();
  resist(second.w, second.p, () => ({ go: 1 }), 50);
  for (let i = 0; i < 20; i++) step(second.w);
  const { took } = resist(second.w, second.p, () => ({ go: 1 }));
  assert(took < 170 && second.p.arrest.stage === 'floor', 'the order is not repeated, it took ' + took);
  console.log('PASS giving up in time');
}
// Out of sight for a while, the next officers start with the order again.
{
  const { w, p } = scene();
  resist(w, p, () => ({ go: 1 }), 50);
  Object.assign(p, { x: p.x + 380 });
  p.y = height(p.x, p.z);
  for (let i = 0; i < 620 && p.pursuit?.defied; i++) (p.x = 230), (p.v = 0), step(w);
  assert(p.pursuit && p.pursuit.defied === undefined && p.pursuit.order === undefined);
  console.log('PASS a new order after losing sight of them');
}
// Behind a runner the car stops and the crew goes on by foot.
{
  const { w, p } = scene();
  let out = 0;
  Object.assign(p, { x: -150, z: 0 });
  for (const n of crew(w, p)) w.people.splice(w.people.indexOf(n), 1);
  const [c] = w.cars.filter((o) => o.police === p.id);
  Object.assign(c, { x: -162, z: 0, a: 0, v: 6, cops: 2, y: height(-162, 0) });
  delete c.out;
  for (let i = 0; i < 240 && !out && !p.fall; i++) step(w, { local: { go: 1, run: 1 } }), (out = crew(w, p).length);
  assert(out && c.v < 1.3, 'they get out');
  console.log('PASS nobody drives behind a runner forever');
}
// In a car, with a weapon or in the hands of a doctor there is no such order.
{
  const { w, p } = scene();
  p.owned.push('pistol');
  assert.equal(command(w, p, 'draw-pistol'), 'armed');
  for (let i = 0; i < 20; i++) step(w);
  assert.equal(p.pursuit.order, undefined);
  command(w, p, 'holster');
  for (let i = 0; i < 40; i++) step(w);
  assert.equal(p.pursuit?.order ?? 'stop', 'stop');
  const other = scene(), c = vehicle('mine', 'sport', other.p.x + 3, -8);
  other.w.cars.push(c);
  c.driver = other.p.id;
  Object.assign(other.p, { x: c.x, z: c.z, y: c.y });
  step(other.w);
  assert.equal(other.p.pursuit.order, undefined);
  console.log('PASS only for somebody on foot without a weapon');
}
