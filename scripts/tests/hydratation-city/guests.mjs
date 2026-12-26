// The other guests of the resorts: who is where, what they do, and what happens
// when somebody walks into their room.
import assert from 'node:assert/strict';

const root = '../../../page/game/hydratation-city/';
const { action, command, join, step, world } = await import(root + 'core.js');
const { addresses, blocked, floorY, local, visit } = await import(root + 'addresses.js');
const { bail } = await import(root + 'billing.js');
const { occupied, suiteOf } = await import(root + 'hotel.js');
const { dist } = await import(root + 'world.js');

const resorts = addresses.filter((a) => a.type === 'resort');
const place = (p, a, level, x, z, dx = 0, dz = 1) =>
  Object.assign(p, { x: a.cx + a.nz * x + a.nx * z, z: a.cz - a.nx * x + a.nz * z, y: floorY(level), floor: `I:${a.id}:${level}`, a: Math.atan2(a.nz * dz - a.nx * dx, a.nz * dx + a.nx * dz), v: 0 });
const scene = (police = false) => {
  const w = world(), p = join(w, 'p0', 'A');
  if (police) (w.cars = w.cars.filter((c) => c.police)), (w.people = w.people.filter((n) => n.officer));
  else Object.assign(w, { cars: [], people: [] });
  w.hour = 14;
  return { w, p, run: (seconds, input = {}) => { for (let i = 0; i < seconds * 30; i++) step(w, { p0: input }, 1 / 30); } };
};
const guests = (w) => w.people.filter((n) => n.guest);

// Lobbies, restaurants, the spa and the corridors have people, none of them in
// a wall, and they are gone once nobody is there to see them.
for (const a of resorts) {
  const { w, p, run } = scene();
  place(p, a, 0, 0, -3);
  run(0.4);
  const there = guests(w), room = visit(p.floor);
  assert(there.length >= 6 && there.length < 40, `${a.id}: ${there.length}`);
  assert.equal(new Set(there.map((n) => n.id)).size, there.length);
  for (const n of there) {
    assert.equal(n.floor, p.floor);
    if (!n.sits && n.guest.role !== 'staff') assert(!blocked(room, n.x, n.z, 0.2), `${a.id} ${n.guest.role}`);
    if (n.sits) assert(n.sits.seat > 0.2);
  }
  const before = new Map(there.map((n) => [n.id, { x: n.x, z: n.z }]));
  run(20);
  if (there.some((n) => n.guest.role === 'roam')) assert(guests(w).some((n) => before.has(n.id) && dist(n, before.get(n.id)) > 1.5), 'some walk about');
  if (a.levels > 1) {
    place(p, a, 1, 0, -10.7);
    run(3);
    assert(guests(w).some((n) => n.floor === p.floor), 'the corridor');
  }
  Object.assign(p, { x: 0, z: 300, y: 0, floor: 'G' });
  run(14);
  assert.equal(guests(w).length, 0);
}

// Talking to one: they answer, look at the player and go on.
{
  const { w, p, run } = scene();
  place(p, resorts[0], 0, 0, -3);
  run(0.4);
  const room = visit(p.floor), n = guests(w).find((q) => q.sits && [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].some(([u, v]) => !blocked(room, q.x + u, q.z + v, 0.35)));
  const [u, v] = [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].find(([u, v]) => !blocked(room, n.x + u, n.z + v, 0.35));
  Object.assign(p, { x: n.x + u, z: n.z + v, a: Math.atan2(-v, -u) });
  if (action(w, p) === 'greet') {
    command(w, p, 'greet');
    assert(guests(w).some((q) => q.says?.at === w.tick));
  } else assert(['sit', 'openDoor'].includes(action(w, p)), action(w, p));
}

const invade = (police) => {
  const s = scene(police), { w, p, run } = s, a = resorts[0], level = 2, room = visit(`I:${a.id}:${level}`);
  const suite = room.suites.find((o) => o.grade === 'suite' && occupied(w, `${a.id}:${o.number}`)), id = `${a.id}:${suite.number}`, inwards = Math.sign(suite.z - suite.door.z);
  place(p, a, level, suite.door.x, suite.door.z - inwards * 0.9, 0, inwards);
  run(0.3);
  return { ...s, a, level, room, suite, id, inwards, mine: () => guests(w).filter((n) => n.guest.suite === id), enter: (i = 0) => place(p, a, level, suite.spots[i].x, suite.spots[i].z, 0, inwards) };
};

// Walking into an occupied room: they complain, then they call the police.
{
  const { w, p, run, id, mine, enter } = invade();
  assert(mine().length >= 1);
  const { cash } = p;
  assert.equal(action(w, p), 'openDoor');
  command(w, p, 'openDoor');
  run(1);
  assert(!w.hotel.alarms[id], 'nothing yet from the corridor');
  enter();
  run(0.2);
  assert.equal(suiteOf(p).id, id);
  assert(w.hotel.alarms[id]);
  assert(mine().some((n) => n.says), 'somebody complains');
  assert(!p.pursuit);
  run(12);
  assert(p.pursuit, 'the police are on their way');
  assert.deepEqual(p.charges.trespass, { n: 1, sum: bail.trespass });
  assert.equal(bail.trespass, 400);
  assert.equal(p.cash, cash);
}
// Leaving at once is a mistake that anybody can make.
{
  const { w, p, run, a, level, suite, inwards, enter } = invade();
  enter();
  run(1);
  place(p, a, level, suite.door.x, suite.door.z - inwards * 0.9, 0, inwards);
  run(15);
  assert(!p.pursuit);
  assert(!p.charges?.trespass);
}
// Throwing them out: they leave through the door, and the room is empty.
{
  const { w, p, run, room, id, mine, enter } = invade();
  command(w, p, 'openDoor');
  enter();
  run(0.3);
  const n = mine()[0], spot = [[1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1], [0.9, 0.9], [-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9]].map(([u, v]) => ({ x: n.x + u, z: n.z + v })).find((q) => !blocked(room, q.x, q.z, 0.35) && suiteOf({ ...p, ...q })?.id === id);
  Object.assign(p, spot, { a: Math.atan2(n.z - spot.z, n.x - spot.x) });
  assert.equal(action(w, p), 'throwOut');
  assert.equal(command(w, p, 'throwOut'), 'thrownOut');
  assert(p.pursuit || w.hotel.alarms[id], 'it does not go unnoticed');
  for (let i = 0; i < 40 && mine().length; i++) run(1);
  assert.equal(mine().length, 0);
  assert(!occupied(w, id), 'the room is free for whoever stays');
  assert(w.hotel.away[id] > w.tick);
}
// The police find the way: over the promenade, through the lobby, up and into
// the suite. Nobody waits five minutes for that.
{
  const { w, p, run, id, enter } = invade(true);
  command(w, p, 'openDoor');
  enter(2);
  let seconds = 0;
  for (; seconds < 240 && !['cuff', 'cuffed', 'walk', 'drive'].includes(p.arrest?.stage); seconds++) run(1);
  assert(seconds < 200, `${seconds} s for the police to arrest in ${id}`);
}
const { x, z } = local(resorts[0], resorts[0].cx, resorts[0].cz);
assert(Math.hypot(x, z) < 0.001);
console.log('Guests ok: lobbies, corridors and suites with people, small talk, intruders, evictions and the police in the room.');
