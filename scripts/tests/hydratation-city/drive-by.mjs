// Shooting out of the window while driving: the arm, both sides, the spread at speed,
// the rounds, what the police makes of it, and that a weapon in the pocket is nothing.
import assert from 'node:assert/strict';
import { command, join, roomInput, step, vehicle, world } from '../../../page/game/hydratation-city/core.js';
import { armTicks, canLean, menacing, ownSide, sideFor, sillOf, spreadAt, steepest, wheelPose } from '../../../page/game/hydratation-city/drive-by.js';
import { sightHeight, wheelGun, weapons } from '../../../page/game/hydratation-city/weapons.js';
import { createDrill, drills } from '../../../page/game/hydratation-city/drill.js';
import { report } from '../../../page/game/hydratation-city/police.js';
import { dist, height } from '../../../page/game/hydratation-city/world.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const at = (x, z, a = 0) => ({ x, z, a, y: height(x, z), floor: 'G' });
function scene({ guns = ['pistol'], type = 'sport', x = -900, v = 0 } = {}) {
  const w = world(), p = join(w, 'local', 'Kai');
  Object.assign(w, { hour: 11, hourPaused: true, people: [] });
  delete w.market;
  const c = { ...vehicle('mine', type, x, 3.4, 0), ...at(x, 3.4), driver: p.id, owner: p.id, v, damage: 0 };
  w.cars = [c];
  p.owned.push(...guns);
  if (guns.length) p.pocket = guns[0];
  Object.assign(p, at(x, 3.4), { v });
  return { w, p, c };
}
// The input of somebody who aims at a point and stays in the lane.
function aimAt(c, gun, q, more) {
  let a = Math.atan2(q.z - c.z, q.x - c.x), tilt = 0;
  for (let i = 0; i < 3; i++) {
    const yaw = wrap(a - c.a), o = wheelPose(c, sideFor(c, yaw), yaw, 0, gun);
    a = Math.atan2(q.z - o.z, q.x - o.x);
    tilt = Math.atan2(q.y + 0.95 - o.y - sightHeight, Math.hypot(q.z - o.z, q.x - o.x));
  }
  return { window: 1, at: wrap(a) / Math.PI, tilt: tilt / steepest, ...more };
}
const drive = (c, speed) => ({ go: Math.abs(c.v) < speed ? 1 : 0, turn: Math.max(-1, Math.min(1, (3.4 - c.z) * 0.08 - wrap(c.a) * 1.5)) });
const parked = (id, x, z, more) => ({ ...vehicle(id, 'suv', x, z, 0), ...at(x, z), damage: 0, ...more });

// The arm goes out first, and then a click is a shot. The car goes on as before.
{
  const { w, p, c } = scene({ v: 12 }), plain = scene({ v: 12 });
  for (let i = 0; i < 60; i++) {
    step(w, { local: { ...drive(c, 12), window: 1, at: 0.4, shoot: i < 1 ? 1 : 0 } });
    step(plain.w, { local: drive(plain.c, 12) });
    if (i < armTicks) assert(!w.shots?.length, 'the arm is not out yet');
  }
  assert.equal(p.ammo.pistol.clip, weapons.pistol.clip - 1, 'an early click counts once');
  assert(Math.abs(c.x - plain.c.x) < 1e-9 && c.x > -880, 'the wheel stays in the hand');
  assert(!p.weapon && p.pocket === 'pistol');
  for (let i = 0; i < 40; i++) step(w, { local: drive(c, 12) });
  assert(!p.window, 'and back in');
  console.log('PASS the arm goes out, and the car drives on');
}
// All around the car: the near window, and the other one across the cabin.
for (const type of ['sport', 'boss429']) {
  let near = 0, far = 0;
  for (let k = 0; k < 16; k++) {
    const { w, p, c } = scene({ type }), turn = (k * Math.PI) / 8 + 0.05;
    const q = parked('target', c.x + 14 * Math.cos(turn), c.z + 14 * Math.sin(turn));
    w.cars.push(q);
    for (let i = 0; i < 12; i++) step(w, { local: aimAt(c, 'pistol', q, { shoot: 1 }) });
    const shot = w.shots.find((s) => s.by === p.id);
    assert(q.damage > 0 && !c.damage, type + ' ' + turn.toFixed(2) + ' ' + JSON.stringify(shot));
    p.window.side === ownSide(c) ? near++ : far++;
  }
  assert(near >= 9 && far >= 4, near + ' ' + far);
  assert.equal(ownSide({ type }), type === 'sport' ? 1 : -1);
}
// A press fires once, however many steps it lasts, and holding it down goes on firing.
for (const steps of [1, 2, 3, 4]) {
  const { w, p } = scene();
  for (let k = 0; k < 5; k++) for (let i = 0; i < 25; i++) step(w, { local: { window: 1, at: 0.5, shoot: i < steps ? 1 : 0 } });
  assert.equal(p.ammo.pistol.clip, weapons.pistol.clip - 5, steps + ' steps');
}
{
  const { w, p } = scene();
  for (let i = 0; i < 90; i++) step(w, { local: { window: 1, at: 0.5, shoot: 1 } });
  assert(p.ammo.pistol.clip <= weapons.pistol.clip - 5, 'held down');
}
// Nobody is shot across.
for (const who of ['passenger', 'beside']) {
  const { w, p, c } = scene();
  if (who === 'passenger') Object.assign(join(w, 'other', 'Mio'), at(c.x, c.z)), (c.passenger = 'other');
  for (let i = 0; i < 30; i++) step(w, { local: { window: 1, at: -0.5, shoot: 1, ...(who === 'beside' && { beside: 1 }) } });
  assert(p.window.blocked && p.window.side === 1 && !w.shots?.length, who);
}
console.log('PASS every direction from either side of the car, but not across a passenger');

// The faster, the wider.
{
  const wide = [0, 14, 28].map((v) => spreadAt({ v }, 'pistol'));
  assert(wide[0] < 0.006 && wide[1] > 0.025 && wide[1] < 0.04 && wide[2] > 0.065 && wide[2] < 0.09, wide.join());
  const off = (v) => {
    const { w, p, c } = scene({ guns: ['machineGun'], v });
    let n = 0, sum = 0;
    for (let i = 0; i < 200; i++) {
      step(w, { local: { ...drive(c, v), window: 1, at: 0.5, shoot: 1 } });
      const s = w.shots?.at(-1);
      if (s?.tick === w.tick) (n++, (sum += Math.abs(wrap(Math.atan2(s.end.z - s.origin.z, s.end.x - s.origin.x) - Math.PI / 2))));
    }
    assert(n > 30, 'shots ' + n);
    return sum / n;
  };
  const [slow, fast] = [off(0), off(24)];
  assert(slow < 0.007 && fast > 3 * slow, slow + ' ' + fast);
  console.log('PASS shots', (slow * 57.3).toFixed(1), 'degrees off in a parked car and', (fast * 57.3).toFixed(1), 'at 86 km/h');
}
// Which weapon, and the rounds in it.
{
  const { w, p, c } = scene({ guns: ['sniper', 'revolver', 'machineGun'] });
  assert.equal(wheelGun(p), 'revolver', 'a long rifle stays inside');
  assert.equal(command(w, p, 'window-machineGun'), 'ok');
  assert(wheelGun(p) === 'machineGun' && command(w, p, 'window-sniper') === 'busy');
  for (let i = 0; i < 140; i++) step(w, { local: { window: 1, at: 0.5, shoot: 1 } });
  assert(p.reload?.item === 'machineGun' && p.ammo.machineGun.clip === 0, 'an empty one is changed by itself');
  for (let i = 0; i < 70; i++) step(w, { local: { window: 1, at: 0.5 } });
  assert(p.ammo.machineGun.clip === 30 && p.ammo.machineGun.spare === 150);
  step(w, { local: { window: 1, at: 0.5, shoot: 1 } });
  assert.equal(command(w, p, 'reloadWheel'), 'ok');
  for (const [change, back] of [[{ wreck: {} }, {}], [{ carrier: 'x' }, {}], [{ type: 'bus' }, { type: 'sport' }], [{ type: 'moto' }, { type: 'sport' }]]) {
    assert(!canLean(w, p, { ...c, ...change }) && canLean(w, p, { ...c, ...back }), JSON.stringify(change));
  }
  assert(!canLean(w, { ...p, owned: ['sniper'], pocket: 'sniper' }, c));
  // Out of the car it is in the hand again.
  p.reload = undefined;
  assert.equal(command(w, p, 'use'), 'ok');
  for (let i = 0; i < 60; i++) step(w);
  assert(p.weapon === 'machineGun' && !p.window);
  console.log('PASS weapons, rounds and the way out');
}
// Only what the page may send gets through in a room.
assert.deepEqual(roomInput({ window: 1, at: 7, tilt: 'x', shoot: 1, beside: 1 }).at, 1);
assert(!('at' in roomInput({ at: 0.5, shoot: 1 })) && !('shoot' in roomInput({ shoot: 1 })));

// The police. `plan` gives the input, with the nearest patrol car.
function chase({ v = 14, plan, guns = ['pistol'], limit = 900, units = 2 }) {
  const { w, p, c } = scene({ v, guns });
  report(w, p, p, false, false);
  Object.assign(p.pursuit, { want: units, came: true });
  for (let i = 0; i < units; i++) w.cars.push({ ...vehicle('u' + i, 'car', c.x - 30 - 9 * i, 3.4, 0), ...at(c.x - 30 - 9 * i, 3.4), police: p.id, service: 2, cops: 2, slot: i, v, reserve: true });
  const out = { theirs: 0, own: 0, hurt: 0, foot: 0, most: 0 }, from = w.tick;
  let damage = 0;
  while (w.tick - from < limit && !c.wreck && !p.fall && !p.arrest && p.pursuit) {
    const u = w.cars.filter((o) => o.police === p.id && !o.wreck && o.slain === undefined).sort((a, b) => dist(a, c) - dist(b, c))[0];
    step(w, { local: { ...drive(c, v), ...(u && plan?.(w, p, c, u, w.tick - from)) } });
    for (const s of w.shots ?? []) if (s.tick === w.tick) s.by === p.id ? out.own++ : (out.theirs++, (out.foot += typeof s.by === 'number'));
    if ((p.damage ?? 0) > damage) out.hurt++;
    damage = p.damage ?? 0;
    out.most = Math.max(out.most, w.cars.filter((o) => o.gunner).length);
  }
  return Object.assign(out, { took: w.tick - from, w, p, c });
}
{
  const quiet = chase({});
  assert(!quiet.theirs && !quiet.c.damage && !menacing(quiet.w, quiet.p), 'a weapon in the pocket is no reason to shoot');
  const stopped = chase({ v: 0 });
  assert(stopped.p.arrest && !stopped.theirs, 'and no reason against an arrest');
  const aims = chase({ plan: (w, p, c, u) => aimAt(c, 'pistol', u) });
  assert(aims.theirs >= 8 && aims.most === 2, JSON.stringify({ theirs: aims.theirs, most: aims.most }));
  assert(aims.took > 450 && (aims.c.damage > 0.4 || aims.c.wreck), 'time to get away: ' + aims.took);
  const still = chase({ v: 0, limit: 200, plan: (w, p, c, u) => aimAt(c, 'pistol', u) });
  assert(!still.p.arrest && still.theirs, 'no arrest as long as it is out');
  const away = chase({ limit: 700, plan: (w, p, c, u, t) => (t < 200 ? aimAt(c, 'pistol', u) : {}) });
  const before = away.theirs;
  for (let i = 0; i < 200; i++) step(away.w, { local: drive(away.c, 14) }), assert(!away.w.shots?.some((s) => s.tick === away.w.tick));
  assert(before > 0 && !menacing(away.w, away.p), 'they stop when it is away');
  console.log('PASS they shoot back', aims.theirs, 'times in', (aims.took / 30).toFixed(0), 's, never at a weapon in the pocket');
}
{
  // Whoever shoots well gets rid of them, and pays for it.
  const { w, p, own, took } = chase({ guns: ['machineGun'], limit: 400, plan: (w, p, c, u) => aimAt(c, 'machineGun', u, { shoot: dist(u, c) < 45 ? 1 : 0 }) });
  assert(own > 0 && w.cars.some((o) => /^u/.test(o.id) && (o.slain !== undefined || o.wreck)), 'one of them is out of it');
  assert(p.pursuit.want > 2 && p.pursuit.limit === 1000 && Object.keys(p.charges).length);
  console.log('PASS', own, 'shots in', (took / 30).toFixed(0), 's stopped a patrol car, and more were called');
}
{
  // Officers on foot around a car that stands: they shoot as well, once warned.
  const { foot, hurt, c, p } = chase({ v: 0, limit: 420, plan: (w, p, c, u) => aimAt(c, 'pistol', u) });
  assert(foot > 0 && !p.arrest && (c.damage || c.wreck || hurt), JSON.stringify({ foot, hurt }));
}
console.log('PASS officers on foot too');
// In the exercises with Noa both patrol cars stand on the road, and come after them.
for (const kind of drills) {
  const { w, p, car } = createDrill(kind), units = w.cars.filter((c) => c.police === p.id);
  assert.equal(units.length, 2);
  for (const u of units) assert(Math.abs(u.y - height(u.x, u.z)) < 0.01, kind);
  for (let i = 0; i < 240; i++) step(w, { local: { go: car.v < 12 ? 1 : 0 } });
  assert(units.every((u) => dist(u, car) < 30), kind + ' ' + units.map((u) => dist(u, car).toFixed()));
}
console.log('PASS both patrol cars follow in the exercises');
assert(sillOf({ type: 'willys' }) > sillOf({ type: 'ferrari' }));
