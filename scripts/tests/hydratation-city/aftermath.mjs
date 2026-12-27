// What is left after a shooting: the dead stay where they fell, and a vehicle
// that exploded stays the same vehicle, burnt out, until it is towed.
import assert from 'node:assert/strict';
const root = '../../../page/game/hydratation-city/';
const { bodyTicks, command, fadeTicks, join, restoreCrowd, step, vehicle, world } = await import(root + 'core.js');
const { bodyType, vehicleHash } = await import(root + 'drivetrain.js');
const { touchesCar } = await import(root + 'contacts.js');
const { abandoned, burnt, towAt } = await import(root + 'upkeep.js');
const { officersLeft, forceSize } = await import(root + 'precinct.js');
const { maxPitch, weapons } = await import(root + 'weapons.js');
const { dist, height } = await import(root + 'world.js');

const fresh = world();
function scene({ x = -422, z = 197.4, people = [], cars = [] } = {}) {
  const w = structuredClone(fresh), p = join(w, 'local', 'Sol');
  delete w.force;
  Object.assign(w, { people: [...people], cars: [...cars], hour: 11, hourPaused: true });
  w.boats = [];
  step(w);
  Object.assign(p, { x, z, y: height(x, z), floor: 'G', a: 0, v: 0 });
  p.owned.push(...Object.keys(weapons));
  delete p.ammo; // Reloads have a test of their own.
  return { w, p };
}
const resident = (id, x, z, rest) => ({ id, x, z, y: height(x, z), a: 0, v: 0, floor: 'G', ...rest });
const run = (w, ticks, input = {}, stop) => {
  for (let i = 1; i <= ticks; i++) {
    step(w, { local: input });
    if (stop?.()) return i;
  }
  return stop ? 0 : ticks;
};
const kill = (w, n) => Object.assign(n, { fall: { tick: w.tick, a: 0, fatal: true, by: 'local' }, v: 0 });
const shoot = (w, p, gun, at) => {
  if (p.weapon !== gun) assert.equal(command(w, p, 'draw-' + gun), 'armed');
  p.a = Math.atan2(at.z - p.z, at.x - p.x);
  w.tick = Math.max(w.tick, p.readyAt || 0);
  // At half the height of a motorcycle, so that it hits those as well.
  step(w, { local: { brake: -1, lift: Math.atan2(at.y + 0.7 - p.y - 1.58, dist(p, at)) / maxPitch } });
};

// How long a body stays, with somebody there and with nobody around.
{
  const n = resident(3, -416, 211), { w, p } = scene({ z: 211, people: [n] });
  kill(w, n);
  const { x } = n;
  assert(!run(w, bodyTicks + 300, {}, () => n.fall?.gone !== undefined || !w.people.includes(n)), 'more than a minute while somebody is near');
  assert(n.fall.fatal && n.x === x);
  // Then it fades away, and somebody else moves in.
  const left = run(w, 3000, {}, () => n.fall.gone !== undefined);
  assert(left && w.people.includes(n), 'it fades away first');
  assert.equal(run(w, 200, {}, () => !w.people.includes(n)), fadeTicks);
  assert(w.replacements.some(({ person }) => person.id === 3));
  assert(run(w, 400, {}, () => w.people.some((q) => q.id === 3 && !q.fall)));

  const other = resident(5, -416, 211), away = scene({ x: -300, z: 211, people: [other] });
  kill(away.w, other);
  assert(!run(away.w, bodyTicks - 5, {}, () => !away.w.people.includes(other)));
  assert(run(away.w, 10, {}, () => !away.w.people.includes(other)), 'nobody sees it go');
  // No more than the city can draw.
  const crowd = Array.from({ length: 24 }, (_, i) => resident(100 + i, -300 - (i % 6) * 3, 206 + Math.floor(i / 6) * 2.4)), many = scene({ x: -308, z: 204, people: crowd });
  crowd.forEach((q, i) => (kill(many.w, q), (q.fall.tick -= 24 - i)));
  run(many.w, 300);
  assert.equal(many.w.people.filter((q) => q.fall).length, 16);
  assert(!many.w.people.includes(crowd[0]) && many.w.people.includes(crowd[23]), 'the oldest first');
  console.log('PASS the dead stay for a minute and up to', ((bodyTicks + 300 + left) / 30).toFixed(0), 's, and fade away');
}
// Others walk over them, and the traffic drives around them.
{
  const n = resident(3, -418.6, 211), { w, p } = scene({ z: 211, people: [n] });
  kill(w, n);
  const from = p.x;
  run(w, 90, { go: 1 });
  assert(p.x - from > 7, 'not a wall ' + (p.x - from));

  const body = resident(4, -440, 197.4), car = { ...vehicle('t', 'car', -480, 197.4, 0), ai: true, v: 10 };
  const road = scene({ x: -440, z: 214, people: [body], cars: [car] });
  kill(road.w, body);
  let touched = false;
  const passed = run(road.w, 900, {}, () => {
    for (let s = 0; s <= 1.48; s += 0.37) touched ||= touchesCar(car, body.x + s, body.y, body.z);
    return car.x > -428;
  });
  assert(passed && passed < 600 && !touched, 'around it ' + JSON.stringify([passed, touched, car.x, car.z]));

  // Nobody can drive around it: it does not stay for the whole minute.
  const blocked = resident(8, -440, 197.4), held = scene({ x: -440, z: 214, people: [blocked] });
  kill(held.w, blocked);
  blocked.held = 12 * 30;
  run(held.w, 2);
  assert(blocked.fall.gone !== undefined, 'the traffic goes on');

  // The player's own car is not stopped by it, but feels it.
  const lying = resident(6, -400, 197.4), drive = scene({ people: [lying] });
  const mine = { ...vehicle('mine', 'car', -420, 197.4, 0), owner: 'local', driver: 'local' };
  drive.w.cars.push(mine);
  kill(drive.w, lying);
  let lifted = 0;
  run(drive.w, 150, { go: 1 }, () => ((lifted = Math.max(lifted, Math.abs(mine.heave || 0))), mine.x > -390));
  assert(mine.x > -395 && mine.v > 6 && lifted > 0.01, JSON.stringify([mine.x, mine.v, lifted]));
  console.log('PASS walkers step over the dead and the traffic drives around them, in', (passed / 30).toFixed(1), 's');
}
// A police car stays a police car.
{
  let suvs = 0;
  for (let i = 0; i < 40; i++) {
    const c = { ...vehicle('patrol' + i + '-0', 'car', 0, 0, 0), police: 'beat' }, before = bodyType(c);
    if (vehicleHash(c.id) % 3 === 0) suvs++;
    assert.equal(bodyType({ ...c, police: 'off' }), before);
  }
  assert(suvs > 5, 'some would look like something else');

  const w = structuredClone(fresh), p = join(w, 'local', 'Sol');
  w.hour = 11;
  w.hourPaused = true;
  step(w);
  p.owned.push(...Object.keys(weapons));
  const c = w.cars.find((o) => o.police === 'beat' && Math.abs(Math.cos(o.a)) > 0.9 && o.floor === 'G'), { round, id } = c, look = bodyType(c), before = officersLeft(w);
  Object.assign(p, { x: c.x + 25, z: c.z, y: height(c.x + 25, c.z), floor: 'G' });
  w.cars = w.cars.filter((o) => o === c || o.police === 'beat' && dist(o, c) > 150);
  delete w.market;
  Object.assign(c, { v: 0, damage: 0.9 });
  shoot(w, p, 'launcher', c);
  assert(burnt(c) && c.police === 'off' && !c.ai && !c.cops && bodyType(c) === look, 'the same car, burnt out');
  assert(c.round === undefined && w.force.lost.includes(round));
  assert.equal(officersLeft(w), before - 2);
  assert(before <= forceSize);
  command(w, p, 'holster');
  Object.assign(p, { x: c.x, z: c.z + 2.2 });
  assert.notEqual(command(w, p, 'use'), 'driving');
  assert(!c.driver);
  delete p.pursuit;
  // Nobody cleans it up before the crane comes.
  Object.assign(p, { x: c.x + 12, z: c.z + 13 });
  for (const o of w.cars) if (o !== c) o.police = 'off';
  w.cars = [c];
  delete w.market;
  delete w.force;
  assert(!run(w, 170 * 30, {}, () => !w.cars.includes(c) || c.police !== 'off' || !burnt(c)), 'it stays');
  assert(abandoned(w, c));
  const due = towAt(w, c) - c.wreck.tick;
  assert(due >= 3 * 1800 && due <= 5 * 1800, 'three to five minutes');
  w.tick = Math.max(w.tick, Math.floor(towAt(w, c) / 30) * 30 - 2);
  assert(run(w, 5 * 1800, {}, () => c.carrier), 'the crane takes it');
  assert(run(w, 5 * 1800, {}, () => !w.cars.includes(c)));
  assert(!w.dealerReturns?.some(({ car }) => car.id === id), 'and it is not for sale');
  console.log('PASS a police car that explodes is the same car, burnt out, and is towed');
}
// Other vehicles. With nobody around they are gone when their time is up.
{
  const { w, p } = scene();
  const list = [['car', {}], ['mustang', { owner: 'local' }], ['boxTruck', {}], ['moto', {}], ['bike', {}]].map(([type, rest], i) =>
    Object.assign(vehicle('v' + i, type, -400 + i * 14, 197.4, 0), { damage: 0.98 }, rest));
  for (const c of list) {
    w.cars = [c];
    delete w.market;
    Object.assign(p, { x: c.x - 14, z: c.z, y: height(c.x - 14, c.z), floor: 'G' });
    delete p.fall;
    p.damage = 0;
    shoot(w, p, 'launcher', c);
    assert(burnt(c) && c.type === list[list.indexOf(c)].type, c.type);
  }
  w.cars = [...list];
  delete w.market;
  restoreCrowd(w);
  assert(list.every((c) => w.cars.includes(c) && burnt(c)), 'a save keeps them');
  Object.assign(p, { x: 700, z: 814, y: height(700, 814) });
  delete p.pursuit;
  w.tick += 5 * 1800 + 60;
  run(w, 61);
  assert(!list.some((c) => w.cars.includes(c)) && !w.towed?.length && !w.dealerReturns?.length);
  // A dozen at the most, unless somebody is right there.
  const row = Array.from({ length: 20 }, (_, i) => ({ ...vehicle('r' + i, 'car', -700 + i * 7, 197.4, 0), damage: 1, wreck: { tick: w.tick - 60 + i, shot: true } }));
  w.cars = [...row];
  delete w.market;
  run(w, 31);
  assert.equal(w.cars.length, 12);
  assert(!w.cars.includes(row[0]) && w.cars.includes(row[19]));
  console.log('PASS burnt cars, trucks and motorcycles stay, and then the street is cleared');
}
