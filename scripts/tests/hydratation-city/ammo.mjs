// Magazines, reloading and ammunition: on foot, out of a car, in old saves and in rooms.
import assert from 'node:assert/strict';
import { world, join, vehicle, step, command, pose, passengerShot } from '../../../page/game/hydratation-city/core.js';
import { weapons, magazine, reload, windowWeapon, mostSpare } from '../../../page/game/hydratation-city/weapons.js';
import { armory, blackMarket } from '../../../page/game/hydratation-city/world.js';
import { blackDen, visitPose } from '../../../page/game/hydratation-city/addresses.js';

const far = { x: -1003, z: 400 };
function setup(id = 'local') {
  const w = world(), p = join(w, id, 'Solo');
  w.people = [];
  w.cars = [];
  w.force = null;
  Object.assign(p, pose(far.x, far.z, 0));
  return { w, p };
}
const shots = (w, p) => (w.shots ?? []).filter((s) => s.by === p.id && s.tick === w.tick).length;
function hold(w, p, ticks, input = { brake: -1, aim: 1 }) {
  let n = 0;
  for (let i = 0; i < ticks; i++) {
    step(w, { [p.id]: input });
    n += shots(w, p);
  }
  return n;
}
// The table of the request: size of the magazine and seconds to change it.
for (const [item, clip, seconds] of [['pistol', 15, 1.5], ['revolver', 6, 2.3], ['machineGun', 30, 2], ['sniper', 5, 2.8]]) {
  const { w, p } = setup();
  p.owned = [item];
  p.cash = 5000;
  assert.equal(command(w, p, 'draw-' + item), 'armed');
  const spare = magazine(w, p).spare;
  assert.deepEqual([magazine(w, p).clip, weapons[item].reload / 30], [clip, seconds]);
  // It fires until the magazine is empty, clicks once and changes it by itself.
  const last = clip * weapons[item].delay;
  assert.equal(hold(w, p, last), clip, item);
  assert.equal(magazine(w, p).clip, 0);
  hold(w, p, weapons[item].delay + 1);
  assert(p.dryAt && p.reload && !shots(w, p), item + ' does not click');
  // Not a shot while it lasts, and it takes as long as it should.
  const from = p.reload.from;
  let fired = 0;
  while (p.reload) fired += hold(w, p, 1);
  assert(fired <= 1 && w.tick - from === weapons[item].reload, [item, fired, w.tick - from].join());
  assert.equal(magazine(w, p).spare, spare - clip);
  // Early: only what is missing comes out of the bag.
  hold(w, p, 40, {});
  const missing = clip - magazine(w, p).clip;
  if (!missing) hold(w, p, 1), hold(w, p, 40, {});
  const left = clip - magazine(w, p).clip, before = magazine(w, p).spare;
  assert(left > 0 && left < clip);
  assert.equal(command(w, p, 'reload'), 'ok');
  assert.equal(command(w, p, 'reload'), 'busy');
  hold(w, p, weapons[item].reload, {});
  assert.deepEqual([magazine(w, p).clip, magazine(w, p).spare], [clip, before - left]);
  assert.equal(command(w, p, 'reload'), 'fullClip');
}
console.log('PASS magazines of all four weapons, empty click, early reload');
{
  const { w, p } = setup();
  p.owned = ['pistol', 'revolver'];
  command(w, p, 'draw-pistol');
  hold(w, p, 60);
  const pistol = magazine(w, p).clip;
  // Each weapon keeps its own magazine, and putting it away interrupts a reload.
  assert.equal(command(w, p, 'reload'), 'ok');
  command(w, p, 'draw-revolver');
  hold(w, p, 60, {});
  assert(!p.reload && magazine(w, p).clip === 6);
  command(w, p, 'draw-pistol');
  assert.equal(magazine(w, p).clip, pistol);
  // Nothing left at all: only the click.
  p.ammo.pistol = { clip: 0, spare: 0 };
  delete p.dryAt;
  assert.equal(hold(w, p, 60), 0);
  assert(p.dryAt && !p.reload);
  assert.equal(command(w, p, 'reload'), 'noRounds');
  // A few rounds left fill a part of the magazine.
  p.ammo.pistol = { clip: 0, spare: 4 };
  command(w, p, 'reload');
  hold(w, p, weapons.pistol.reload, {});
  assert.deepEqual(p.ammo.pistol, { clip: 4, spare: 0 });
  console.log('PASS separate magazines, interrupted reload, last rounds');
}
{
  const { w, p } = setup();
  p.owned = ['pistol'];
  p.cash = 100;
  assert.equal(command(w, p, 'ammo-pistol'), 'busy');
  Object.assign(p, pose(armory.x, armory.z, 0));
  assert.equal(command(w, p, 'ammo-revolver'), 'busy');
  assert.equal(command(w, p, 'ammo-sniper'), 'busy');
  const spare = weapons.pistol.clip * 6;
  assert.equal(command(w, p, 'ammo-pistol'), 'rounds');
  assert.deepEqual([p.cash, p.ammo.pistol.spare], [55, spare + 30]);
  assert.equal(command(w, p, 'ammo-pistol'), 'rounds');
  assert.equal(command(w, p, 'ammo-pistol'), 'poor');
  p.cash = 5000;
  p.ammo.pistol.spare = mostSpare('pistol') - 1;
  assert.equal(command(w, p, 'ammo-pistol'), 'rounds');
  assert.equal(command(w, p, 'ammo-pistol'), 'fullBag');
  assert.equal(p.ammo.pistol.spare, mostSpare('pistol'));
  // The black market sells inside, at the workbench, and not in front of its door.
  p.owned.push('machineGun');
  Object.assign(p, pose(blackMarket.x, blackMarket.z, 0));
  assert.equal(command(w, p, 'ammo-machineGun'), 'busy');
  p.z += 1.2;
  assert.equal(command(w, p, 'use'), 'ok');
  assert.equal(p.floor, visitPose(blackDen, 0).floor);
  p.z += 0.6;
  assert.equal(command(w, p, 'use'), 'blackMarket');
  assert.equal(command(w, p, 'ammo-machineGun'), 'rounds');
  assert.equal(command(w, p, 'ammo-pistol'), 'busy');
  console.log('PASS ammunition in both shops');
}
{
  // Out of the car: the weapon that was in the hand, or the pistol of the car.
  const { w, p } = setup();
  const c = Object.assign(vehicle('car', 'car', far.x, far.z, 0), { driver: p.id });
  w.cars = [c];
  p.owned = ['revolver', 'sniper'];
  p.pocket = 'sniper';
  assert.deepEqual(windowWeapon(p), { item: 'pistol', shared: true });
  let n = 0;
  for (let i = 0; i < 15 * weapons.pistol.delay; i++) {
    step(w, { local: {} });
    n += passengerShot(w, p, c, Math.PI / 2, 0.2);
  }
  assert.equal(n, 15);
  assert.equal(magazine(w, p, true).clip, 0);
  while (p.readyAt > w.tick) step(w, { local: {} });
  assert.equal(passengerShot(w, p, c, 0, 0.2), false);
  assert(p.dryAt && p.reload?.inCar);
  for (let i = 0; i <= weapons.pistol.reload; i++) step(w, { local: {} });
  assert.deepEqual([magazine(w, p, true).clip, magazine(w, p, true).spare], [15, Infinity]);
  assert.equal(command(w, p, 'window-revolver'), 'ok');
  assert.equal(command(w, p, 'window-sniper'), 'busy');
  assert(passengerShot(w, p, c, 0, 0.2));
  assert.equal(w.shots.at(-1).weapon, 'revolver');
  assert.equal(magazine(w, p, true).clip, 5);
  assert.equal(command(w, p, 'reload'), 'ok');
  for (let i = 0; i <= weapons.revolver.reload; i++) step(w, { local: {} });
  assert.deepEqual(p.ammo.revolver, { clip: 6, spare: 35 });
  assert.equal(p.pocket, 'revolver');
  console.log('PASS magazines out of the window');
}
{
  // An old save knows nothing of ammunition. A room does not count.
  const { w, p } = setup();
  p.owned = ['pistol'];
  p.weapon = 'pistol';
  delete p.ammo;
  assert.equal(reload(w, p), 'busy');
  const back = join(structuredClone(w), 'local', 'Solo');
  assert.deepEqual(back.ammo, {});
  const guest = setup('guest');
  guest.p.owned = ['pistol'];
  command(guest.w, guest.p, 'draw-pistol');
  assert.equal(hold(guest.w, guest.p, 40 * weapons.pistol.delay), 40);
  assert(!guest.p.ammo && !guest.p.reload && !magazine(guest.w, guest.p));
  assert.equal(command(guest.w, guest.p, 'reload'), 'busy');
  console.log('PASS old saves get full magazines, rooms do not count');
}
