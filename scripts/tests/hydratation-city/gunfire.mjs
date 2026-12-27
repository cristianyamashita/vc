// What a shot does to people: the one who is hit, those who hear it, the police.
import assert from 'node:assert/strict';
import { command, join, step, world } from '../../../page/game/hydratation-city/core.js';
import { hurt } from '../../../page/game/hydratation-city/alarm.js';
import { weapons } from '../../../page/game/hydratation-city/weapons.js';
import { dist, height } from '../../../page/game/hydratation-city/world.js';
import { replaceTicks } from '../../../page/game/hydratation-city/police.js';
import { callPolice } from './on-call.mjs';

function scene(gun, x = -262, z = -14.6) {
  const w = world(), p = join(w, 'local', 'Kai');
  w.hour = 11;
  w.hourPaused = true;
  for (let i = 0; i < 10; i++) step(w);
  Object.assign(p, { x, z, a: 0, y: height(x, z), floor: 'G', v: 0 });
  p.owned.push(...Object.keys(weapons));
  // Only what is around, so that a tick takes little time.
  w.cars = w.cars.filter((c) => dist(c, p) < 90);
  delete w.market;
  assert.equal(command(w, p, 'draw-' + gun), 'armed');
  return { w, p };
}
const fire = (w, p, at) => {
  p.a = Math.atan2(at.z - p.z, at.x - p.x);
  step(w, { local: { brake: -1, lift: 0 } });
};
const walkers = (w) => w.people.filter((n) => n.id && !n.route && !n.officer && !n.contract);
function around(w, p, n) {
  const near = walkers(w).slice(0, n);
  near.forEach((q, i) => {
    delete q.habit;
    const x = p.x + 6 + i * 2.2, z = p.z + [0, 1.2, -1.1, 0.7, -0.6, 1.4][i % 6];
    Object.assign(q, { x, z, y: height(x, z), v: 0 });
  });
  return near;
}
// One shot at different people: most fall and stay down, the others limp away.
// Whoever only heard it runs or ducks, and comes back to their walk.
{
  let fell = 0, limped = 0, ran = 0, ducked = 0;
  for (let round = 0; round < 8 && (round < 4 || !limped); round++) {
    const { w, p } = scene('pistol'), total = w.people.length;
    for (let i = 0; i < round * 5; i++) step(w);
    const [target, ...others] = around(w, p, 6);
    fire(w, p, target);
    const down = target.fall, spot = [target.x, target.z], safe = new Set();
    assert(down ? down.fatal && down.by === p.id : target.damage > 0.2 && target.hitAt === w.tick, 'hit');
    if (down) fell++;
    for (let i = 0; i < 300; i++) {
      step(w);
      if (down) assert(target.fall === down && w.people.includes(target) && !target.v && target.x === spot[0] && target.z === spot[1], 'nobody gets up again');
      if (hurt(target) && target.v > 0.3) {
        limped = Math.max(limped, target.v);
        assert(target.v < 2.2, 'a wounded person does not sprint');
      }
      for (const n of others) {
        if (n.fear === 'run') ran = Math.max(ran, n.v);
        if (n.fear === 'duck') ducked++;
        if (n.fear === 'duck' || dist(n, p) > 18) safe.add(n);
      }
    }
    assert(others.every((n) => safe.has(n)), 'everybody got away or down');
    if (round) continue;
    command(w, p, 'holster');
    delete p.pursuit;
    for (let i = 0; i < 2400; i++) step(w);
    assert(!w.people.some((n) => n.panic || n.fear), 'calm again');
    assert.equal(w.people.length, total);
    assert(down ? target.fall === down : !target.damage, 'healed, or still there');
  }
  assert(fell >= 2 && ran > 4 && ran < 6.5 && ducked > 0, JSON.stringify({ fell, limped, ran, ducked }));
  console.log('PASS whoever falls stays down, the wounded limp, bystanders run or duck and return', JSON.stringify({ fell, limped: +limped.toFixed(1), ran: +ran.toFixed(1) }));
}
// Loud weapons are heard farther away.
{
  const heard = (gun) => {
    const { w, p } = scene(gun), [n] = walkers(w);
    delete n.habit;
    w.people = [n];
    Object.assign(n, { x: p.x + 57, z: p.z, y: height(p.x + 57, p.z) });
    step(w, { local: { brake: -1, lift: 1 } });
    return !!n.panic;
  };
  assert(!heard('pistol') && heard('machineGun') && heard('sniper'));
  console.log('PASS the noise reaches as far as the weapon is loud');
}
function encounter(gun) {
  const { w, p } = scene(gun, -150, -14.5);
  callPolice(w, p);
  for (let i = 0; i < 600 && !w.people.some((n) => n.unit && n.weapon); i++) step(w);
  const cop = w.people.find((n) => n.unit);
  assert(cop?.weapon === 'pistol' && !p.arrest, 'no arrest with a weapon in the hand');
  return { w, p, cop };
}
// The officers warn, and then fire until the suspect falls.
{
  const { w, p, cop } = encounter('pistol'), from = w.tick;
  let first, shots = 0;
  for (let i = 0; i < 900 && !p.fall; i++) {
    step(w);
    for (const s of w.shots ?? []) if (s.tick === w.tick && s.by === cop.id) shots++;
    if (shots) first ??= w.tick - from;
  }
  assert(first > 60 && first < 240, 'a warning first ' + first);
  assert(p.fall?.own && shots >= 6, 'seven hits, not one');
  for (let i = 0; i < 200 && !p.rescue; i++) step(w);
  assert(p.rescue && !p.pursuit && !w.people.some((n) => n.duty === p.id), 'the ambulance, and the case is closed');
  console.log('PASS warning after', first, 'ticks and', shots, 'shots');
}
// Putting the weapon away ends it with handcuffs.
{
  const { w, p } = encounter('pistol');
  command(w, p, 'holster');
  for (let i = 0; i < 600 && !p.arrest; i++) step(w);
  assert.equal(p.arrest.stage, 'hands');
  assert(!p.damage && !w.people.some((n) => n.weapon));
  console.log('PASS surrender without a shot');
}
// Officers who are hit are hurt, take cover or die, and more of them come.
{
  const { w, p, cop } = encounter('pistol');
  let lowest = 0, limp = false, hits = 0;
  for (let i = 0; i < 700 && !cop.fall; i++) {
    p.damage = 0;
    fire(w, p, cop);
    if (cop.hitAt === w.tick) hits++;
    lowest = Math.max(lowest, cop.damage || 0);
    limp ||= hurt(cop);
  }
  assert(cop.fall?.fatal && limp && lowest > 0.2 && hits <= 3, JSON.stringify({ lowest, hits }));
  const { x, z } = cop, { fall } = cop;
  assert(p.pursuit.limit === 1000 && p.pursuit.want > 1, 'more units are on their way');
  // The other one of the crew goes on alone. Without both the car is lost.
  const unit = w.cars.find((c) => c.id === cop.unit);
  step(w);
  assert(unit.police === p.id && unit.cops + w.people.filter((n) => n.unit === unit.id && !n.fall?.fatal).length === 1, 'two in a car');
  for (let i = 0; i < 400 && !w.people.some((n) => n !== cop && n.unit === unit.id); i++) (p.damage = 0), step(w);
  const second = w.people.find((n) => n !== cop && n.unit === unit.id);
  second.fall = { tick: w.tick, a: 0, fatal: true };
  step(w);
  assert(unit.down && unit.police === 'off');
  assert(p.pursuit.radioAt >= w.tick + replaceTicks - 2, 'nobody else is sent at once');
  for (let i = 0; i < 600; i++) (p.damage = 0), step(w);
  assert(cop.fall === fall && cop.x === x && cop.z === z && !cop.weapon, 'and stays there');
  console.log('PASS officers are hurt and go down for good, and others come later');
}
