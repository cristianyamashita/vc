// At home: weapons without the backpack, shots through doors, windows and from
// the balcony, the way down over its rail, and what the fridge has to offer.
import assert from 'node:assert/strict';
import { world, join, action, command, step, roomInput, vehicle, restoreCrowd } from '../../../page/game/hydratation-city/core.js';
import { home, houseAt, height, shotBlocked } from '../../../page/game/hydratation-city/world.js';
import { housePlan, houseStops, upperLevel, railTop, stair } from '../../../page/game/hydratation-city/house-plan.js';
import { weapons, inSight } from '../../../page/game/hydratation-city/weapons.js';
import { addresses } from '../../../page/game/hydratation-city/addresses.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';

for (const key of ['fridgeTitle', 'fridge', 'fridgeBeer', 'sandwich', 'ateSandwich', 'drinkBeer', 'carryBeer', 'putBeer', 'beerInHand', 'jumpOff'])
  assert.equal(strings[key]?.filter(Boolean).length, 3, key);
const near = (a, b, slack = 0.01) => assert(Math.abs(a - b) <= slack, a + ' is not ' + b);
function start(lot = 0) {
  const w = world(), p = join(w, 'p', 'Kai');
  p.owned.push(...Object.keys(weapons));
  w.people = [];
  w.cars = [];
  const h = home(lot), house = houseAt(h.x, h.z);
  const put = (floor, x, z, a = Math.PI / 2, q = p) => {
    const y = house.y + { H0: 0.16, H1: upperLevel }[floor];
    Object.assign(q, { floor, x: house.x + x, z: house.z + z, y, a, v: 0 });
    delete q.fall;
    delete w.jumps[q.lot];
  };
  const run = (n, input = {}) => {
    for (let i = 0; i < n; i++) step(w, { p: roomInput(typeof input === 'function' ? input(i) : input) });
  };
  return { w, p, house, put, run };
}
const shoot = { brake: -1 };

{
  const { w, p, put, run } = start();
  put('H0', 5, 4);
  assert.equal(command(w, p, 'removePack'), 'ok');
  for (const [floor, x, z] of [['H0', 5, 4], ['H1', -2, 1.5], ['H1', 0, 7]]) {
    put(floor, x, z);
    for (const gun of Object.keys(weapons)) {
      assert.equal(command(w, p, 'draw-' + gun), 'armed', gun + ' on ' + floor);
      run(3);
      assert.equal(p.weapon, gun, 'stays in hand on ' + floor);
      assert(p.packOff, 'without putting the backpack on');
    }
    p.weapon = 'pistol';
    run(20);
    w.shots = [];
    run(1, shoot);
    assert.equal(w.shots.length, 1, 'fires on ' + floor);
  }
  // It is put away to sit down. The other buildings of the city allow it too.
  put('H0', -3.58, 2.46);
  assert.equal(command(w, p, 'sit'), 'ok');
  assert(!p.weapon);
  assert.equal(command(w, p, 'draw-pistol'), 'busy');
  delete p.rest;
  const shop = addresses.find((a) => a.kind !== 'house');
  Object.assign(p, { floor: 'I:' + shop.id + ':0', weapon: undefined });
  assert.equal(command(w, p, 'draw-pistol'), 'armed');
  console.log('PASS every weapon at home without the backpack, in other buildings, but not on the sofa');
}
{
  // Walls, slabs, doors, glass and rails.
  const { w, p, house, put } = start();
  const at = (x, y, z, blast, open = 0) => houseStops(house, house.x + x, house.y + y, house.z + z, open, blast);
  const { offset, glazing, doors } = housePlan(house);
  assert(at(-6, 1.6, 6.88) === false && at(-6, 1.6, 6.88, true), 'glass stops a rocket only');
  assert(at(4, 1.6, 6.88) && !at(4, 1.6, 6.88, false, doors[0].bit), 'front door');
  assert(at(4, 3.1, 6.88, false, doors[0].bit), 'above the open door');
  assert(at(-8.38, 1.6, 5) && !at(-8.38, 1.9, -1.87), 'side wall and its window');
  assert(at(0, 3.5, 3) && at(0, 3.5, 8.6), 'slab and balcony');
  assert(!at(0, 3.5, stair.z), 'the stairwell is open');
  assert(at(0, 6.8, 0) && !at(0, 7.2, 0), 'roof');
  assert(at(offset, 5, 3) && at(offset, 5, 5.76), 'upper walls');
  assert(!at(glazing[0].x, 5, 5.76) && at(glazing[0].x, 5, 5.76, true), 'sliding glass');
  assert(!at(glazing[0].x, 5, 5.76, true, glazing[0].bit), 'a rocket through the open door');
  for (const x of [-6, 0, 6]) for (const y of [4, 4.5, 5.3]) assert(!at(x, y, 8.48), 'over and between the rails');
  // The walls of a house are the same for a bullet from the street.
  put('H1', 0, 1.5);
  const cop = { x: house.x, y: house.y, z: house.z + 16 };
  assert(!inSight(w, cop, p, 60));
  put('H1', 0, 7.6);
  assert(inSight(w, cop, p, 60));
  // Rooms on an older server keep their solid houses.
  assert(shotBlocked({ ...w, houseInteriors: false }, { x: house.x, y: house.y + 5, z: house.z + 3 }));
  console.log('PASS bullets and walls, slabs, windows, doors and rails');
}
{
  // From the balcony to the street, and from the living room out of the window.
  for (const [floor, x, z, gun] of [['H1', 0, 8, 'pistol'], ['H1', -4, 7, 'sniper'], ['H0', -3.4, 4.6, 'revolver']]) {
    const { w, p, house, put, run } = start();
    put(floor, x, z);
    const target = { id: 900, x: p.x, z: house.z + 19, a: 0, v: 0, floor: 'G' };
    target.y = height(target.x, target.z);
    w.people.push(target);
    assert.equal(command(w, p, 'draw-' + gun), 'armed');
    const aim = Math.atan2(target.y + 1.1 - p.y - 1.58, target.z - p.z) / 1.48;
    run(1, { ...shoot, lift: aim });
    const shot = w.shots.at(-1);
    assert(shot.hit, gun + ' from ' + floor + ' ended at ' + JSON.stringify(shot.end));
    // Nobody saw who fired, so the police looks into it where the bullet hit.
    assert(p.inquiry && !p.pursuit, 'the police hears about it');
    assert.equal(p.inquiry.site.floor, 'G', 'and comes by the street');
  }
  // Nothing passes through the wall of the bedroom.
  const { w, p, house, put, run } = start();
  put('H1', 0.6, 1.6);
  command(w, p, 'draw-sniper');
  run(1, shoot);
  assert(w.shots.at(-1).end.z < house.z + 6);
  console.log('PASS shots into the street');
}
{
  // Patrols arrive, get out in front of the house and answer the fire.
  const { w, p, put, run } = start();
  put('H1', 0, 8);
  command(w, p, 'draw-machineGun');
  let hurt = 0, cops = 0;
  for (let i = 0; i < 40 * 30 && !hurt; i++) {
    run(1, i % 30 ? { lift: -0.1 } : { ...shoot, lift: -0.1 });
    if (p.weapon !== 'machineGun') break;
    cops = Math.max(cops, w.people.filter((n) => n.duty === p.id).length);
    hurt = p.damage || 0;
  }
  assert(cops > 0, 'officers on foot');
  assert(hurt > 0, 'who reach the balcony');
  assert(p.pursuit.trail.length < 20, 'standing still leaves no trail');
  console.log('PASS the police in front of the house');
}
// Down in the garden. On the way there may be a stop on the rail or its ledge.
const land = ({ w, p, house, run }, input, label) => {
  let top = -Infinity, rail = false;
  for (let i = 0; i < 120; i++) {
    run(1, typeof input === 'function' ? input(i) : input);
    top = Math.max(top, p.y);
    rail ||= p.floor === 'G' && w.jumps[p.lot] !== undefined;
    if (p.floor === 'G' && !w.jumps[p.lot] && p.y - house.y < 1.9) return { top, ticks: i + 1, rail };
  }
  assert.fail(label + ' never landed: ' + JSON.stringify([p.floor, p.x, p.y, p.z, w.jumps]));
};
{
  for (let lot = 0; lot < 42; lot++) {
    const s = start(lot), { w, p, house, put, run } = s;
    p.packOff = true;
    // With F at the rail, also with a weapon in hand.
    for (const [x, z] of [[0, 8.09], [-3.4, 7.5], [3.2, 7.8]]) {
      put('H1', x, z, 1.2);
      assert.equal(action(w, p), 'jumpOff', 'lot ' + lot);
      command(w, p, 'draw-pistol');
      assert.equal(command(w, p, 'use'), 'ok');
      assert.equal(action(w, p), '', 'only once');
      assert.equal(command(w, p, 'jumpOff'), 'busy');
      const { rail } = land(s, {}, 'F, lot ' + lot);
      assert(rail);
      assert(p.z > house.z + 9 && p.z < house.z + 14, 'clear of the balcony ' + (p.z - house.z));
      near(p.y, height(p.x, p.z), 0.6);
      assert(!p.damage && !p.fall, 'unhurt');
      assert.equal(p.weapon, 'pistol');
      run(2);
      assert(!p.packOff, 'the backpack is back on');
    }
    delete p.weapon;
    // With the jump key, walking or running.
    for (const fast of [0, 1]) {
      put('H1', 1, 7.2);
      land(s, (i) => ({ go: 1, run: fast, jump: +(i % 26 < 3) }), 'jump, lot ' + lot);
      assert(p.z > house.z + 8.8);
      near(p.y, height(p.x, p.z), 0.6);
      assert(!p.damage && !p.fall, 'unhurt');
    }
    // Without a jump the rail holds.
    put('H1', 1, 7);
    run(60, { go: 1, run: 1 });
    assert.equal(p.floor, 'H1');
    near(p.z - house.z, 8.1, 0.25);
    // Looking at the house, F is for the door.
    const { glazing } = housePlan(house);
    put('H1', glazing[0].x, 7.5, -Math.PI / 2);
    assert.equal(action(w, p), 'openDoor');
  }
  console.log('PASS over the rail of 42 balconies with F and with a jump');
}
{
  // Wander over the balcony, its rails and the roof beside it at random.
  let seed = 7, seen = new Set();
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 160; n++) {
    const s = start(n % 42), { w, p, house, put, run } = s;
    const { offset } = housePlan(house);
    put('H1', offset + (dice() - 0.5) * 9, 6.9, dice() * 6.28);
    let a = p.a, keys = {};
    for (let i = 0; i < 260; i++) {
      if (i % 18 === 0) keys = { go: dice() < 0.85 ? 1 : -1, side: Math.round(dice() * 2 - 1), run: +(dice() < 0.6), yaw: (dice() - 0.5) * 2 };
      const before = { x: p.x, y: p.y, z: p.z };
      run(1, { ...keys, yaw: i % 18 ? 0 : keys.yaw, jump: +(dice() < 0.35) });
      assert(Math.hypot(p.x - before.x, p.z - before.z) < 0.35 && Math.abs(p.y - before.y) < 0.7, 'no leaps: ' + JSON.stringify([before, p.x, p.y, p.z]));
      const x = p.x - house.x, z = p.z - house.z, y = p.y - house.y;
      if (p.floor === 'H1') assert(y > upperLevel - 0.01 && Math.abs(x - offset) < 6.82 && z < 8.11, 'on the deck');
      else {
        assert.equal(p.floor, 'G');
        assert(p.y >= height(p.x, p.z) - 0.02);
        if (y > 3.75) seen.add('rail');
        else if (y > 3.6 && !w.jumps[p.lot]) seen.add('ledge');
        assert(!(Math.abs(x) < 8.5 && z > -7 && z < 8.6 && y > 1.9 && y < 3.3), 'not through the slab ' + [x, y, z]);
      }
      if (p.floor === 'G' && y < 0.7) {
        seen.add('ground');
        break;
      }
    }
    // Whoever is still up there can always get down.
    if (p.y - house.y > 2) {
      let i = 0;
      for (; i < 260 && p.y - house.y > 1; i++) {
        // Around the planters at both ends, and off the ledge to the side. The
        // next house and its carport may be there, so on to the street then.
        const x = p.x - house.x - offset, aside = p.floor === 'H1' && Math.abs(x) > 4.4;
        p.a = aside ? Math.atan2(house.z + 6.8 - p.z, -x) : p.floor === 'G' && p.z < house.z + 5.5 && Math.abs(x) < 10 ? (x < 0 ? Math.PI : 0) : Math.PI / 2;
        run(1, { go: 1, jump: +(!aside && i % 24 < 3) });
      }
      assert(p.y - house.y < 1, 'stuck at ' + JSON.stringify([p.floor, p.x - house.x, p.y - house.y, p.z - house.z]));
    }
  }
  for (const place of ['rail', 'ledge', 'ground']) assert(seen.has(place), place);
  // On the way back over the rail, the feet are on the balcony again.
  const { w, p, house, put, run } = start();
  put('H1', 0, 7);
  Object.assign(p, { floor: 'G', y: house.y + railTop, z: house.z + 8.48 });
  run(1);
  run(30, (i) => ({ go: -1, jump: +(i < 3) }));
  assert.equal(p.floor, 'H1');
  near(p.y - house.y, upperLevel);
  // A game saved up there starts again in the same place.
  Object.assign(p, { floor: 'G', y: house.y + upperLevel, z: house.z + 8.66 });
  const saved = structuredClone(w);
  restoreCrowd(saved);
  near(saved.players.p.y - house.y, upperLevel);
  // On the garden path, the balcony is only a roof.
  Object.assign(p, { floor: 'G', x: house.x - 6, z: house.z + 8.1, y: height(house.x - 6, house.z + 8.1), a: 0 });
  delete w.jumps[p.lot];
  run(60, (i) => ({ go: 1, jump: +(i % 26 < 3) }));
  assert(p.x > house.x - 3 && p.y - house.y < 1.8);
  // Somebody driving by is not in the way, and neither is a car below.
  put('H1', 0, 8);
  w.cars.push(vehicle('below', 'car', house.x, house.z + 11.5, 0));
  command(w, p, 'use');
  land({ w, p, house, run }, {}, 'over a car');
  console.log('PASS random walks on the balcony, the way back and what is below');
}
{
  const { w, p, house, put, run } = start();
  put('H0', -6.4, -4.9);
  assert.equal(action(w, p), 'fridge');
  assert.equal(command(w, p, 'use'), 'fridge');
  p.damage = 0.4;
  p.healAt = w.tick + 900;
  assert.equal(command(w, p, 'sandwich'), 'ateSandwich');
  assert.equal(p.barItem, 'sandwich');
  assert(!p.damage && !p.healAt && p.toastUntil > w.tick);
  assert.equal(command(w, p, 'drinkBeer'), 'cheers');
  assert.equal(p.barItem, 'bottle');
  const cash = p.cash;
  p.weapon = 'pistol';
  assert.equal(command(w, p, 'carryBeer'), 'beerInHand');
  assert(!p.weapon);
  assert.equal(p.cash, cash, 'for free');
  put('H0', 5, 3, 0);
  run(40, { go: 0.4 });
  assert(p.barItem === 'carriedBeer' && p.toastUntil > w.tick, 'around the house');
  assert.equal(action(w, p), 'drinkBeer');
  assert.equal(command(w, p, 'carryBeer'), 'busy', 'only from the fridge');
  assert.equal(command(w, p, 'sandwich'), 'busy');
  run(1);
  assert.equal(command(w, p, 'use'), 'cheers');
  assert.equal(p.barItem, 'bottle');
  assert.equal(command(w, p, 'putBeer'), 'busy');
  // Put down, or left behind for something that needs the hand.
  for (const end of [
    () => assert.equal(command(w, p, 'putBeer'), 'ok'),
    () => assert.equal(command(w, p, 'draw-pistol'), 'armed'),
    () => {
      Object.assign(p, { floor: 'G', x: house.x, z: house.z + 13, y: height(house.x, house.z + 13) });
      w.skating[p.lot] = 'roller';
    },
  ]) {
    delete p.weapon;
    delete w.skating[p.lot];
    put('H0', -6.4, -4.9);
    command(w, p, 'carryBeer');
    run(2);
    assert(p.toastUntil > w.tick);
    end();
    run(1);
    assert(!(p.toastUntil > w.tick));
  }
  delete w.skating[p.lot];
  delete p.weapon;
  // The balcony with a beer. Down in the street it is still there.
  put('H0', -6.4, -4.9);
  command(w, p, 'carryBeer');
  put('H1', 0, 8);
  command(w, p, 'use');
  land({ w, p, house, run }, {}, 'with a beer');
  assert(p.barItem === 'carriedBeer' && p.toastUntil > w.tick);
  assert.equal(command(w, p, 'drinkBeer'), 'cheers', 'and can be finished there');
  // The kitchen of somebody else stays closed.
  const other = home(3), theirs = houseAt(other.x, other.z);
  Object.assign(p, { floor: 'H0', x: theirs.x - 6.4, z: theirs.z - 4.9, y: theirs.y + 0.16 });
  assert.equal(command(w, p, 'fridge'), 'busy');
  assert.equal(command(w, p, 'carryBeer'), 'busy');
  console.log('PASS sandwich, beer and a beer to walk around with');
}
