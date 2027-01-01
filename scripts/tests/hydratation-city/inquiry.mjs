// Shots from a roof: the police comes to look, and only goes after whoever they
// can tell is the one who fired.
import assert from 'node:assert/strict';
import { command, join, restoreCrowd, step, world } from '../../../page/game/hydratation-city/core.js';
import { crown, upHigh } from '../../../page/game/hydratation-city/roofs.js';
import { placeOf } from '../../../page/game/hydratation-city/manhunt.js';
import { weapons } from '../../../page/game/hydratation-city/weapons.js';
import { towerOf } from '../../../page/game/hydratation-city/towers.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';
import { buildings, dist, height } from '../../../page/game/hydratation-city/world.js';
import { noTrucks } from './on-call.mjs';

const near = (list) => list.toSorted((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
const [block] = near(buildings.filter((o) => towerOf.get(o)?.kind === 'flats'));
const ladder = crown(block).ladders.at(-1);
const roof = { x: ladder.land.x - ladder.nx * 1.2, z: ladder.land.z - ladder.nz * 1.2, y: ladder.top, floor: 'G', a: 0, v: 0 };
// The victim in the street, where the building does not stop the shot.
function scene({ street = false } = {}) {
  const w = noTrucks(world()), p = join(w, 'local', 'Kai');
  w.hour = 11;
  w.hourPaused = true;
  p.owned.push(...Object.keys(weapons));
  for (let i = 0; i < 5; i++) step(w);
  const victim = w.people.find((n) => n.id && !n.route && !n.officer && !n.contract);
  delete victim.habit;
  w.people = [victim];
  w.cars = w.cars.filter((c) => c.police && dist(c, roof) > 150);
  const x = ladder.x + ladder.nx * 14, z = ladder.z + ladder.nz * 14;
  Object.assign(victim, { x, z, y: height(x, z), floor: 'G', v: 0 });
  Object.assign(p, street ? { ...roof, x: x + 8, z, y: height(x + 8, z) } : { ...roof, x: ladder.land.x, z: ladder.land.z });
  assert.equal(upHigh(p), !street);
  assert.equal(command(w, p, 'draw-sniper'), 'armed');
  return { w, p, victim };
}
function fire(w, p, at) {
  p.a = Math.atan2(at.z - p.z, at.x - p.x);
  const pitch = Math.atan2(at.y + 1 - p.y - 1.58, dist(p, at));
  w.tick = Math.max(w.tick, p.readyAt || 0);
  step(w, { local: { brake: -1, lift: pitch / 1.48 } });
}
const crew = (w) => w.people.filter((n) => n.probe === 'local');
const until = (w, most, done) => {
  for (let i = 0; i < most; i++) {
    step(w);
    if (done()) return i + 1;
  }
};
for (const key of ['inquiryCalled', 'inquiryThere', 'inquiryUnknown', 'inquiryHide', 'inquiryOver', 'inquirySpotted'])
  assert.equal(strings[key]?.filter(Boolean).length, 3, key);
{
  const { w, p, victim } = scene({ street: true });
  fire(w, p, victim);
  assert(p.pursuit && !p.inquiry);
  console.log('PASS in the street they are after you at once');
}
{
  const { w, p, victim } = scene();
  w.people.push({ ...victim, id: 901, x: p.x + ladder.nx * -3, z: p.z + ladder.nz * -3, y: p.y });
  fire(w, p, victim);
  assert(p.pursuit, 'somebody on the same roof');
  console.log('PASS a witness on the roof');
}
// Away in time, with the weapon in the pocket, and past the officers.
{
  let { w, p, victim } = scene();
  fire(w, p, victim);
  assert(victim.fall?.fatal || victim.hitAt === w.tick, 'hit');
  assert(!p.pursuit && p.inquiry && dist(p.inquiry.site, victim) < 3, 'they know the victim only');
  command(w, p, 'holster');
  const { x, z } = victim;
  Object.assign(p, { x: x + 25, z, y: height(x + 25, z) });
  const came = until(w, 6000, () => crew(w).length);
  assert(came, 'officers get out');
  assert(w.cars.some((c) => c.probe === p.id && dist(c, { x, z }) < 60), 'beside the victim');
  w = JSON.parse(JSON.stringify(w));
  restoreCrowd(w);
  p = w.players.local;
  // In the middle of them
  let climbed = false, closest = Infinity;
  const gone = until(w, 9000, () => {
    climbed ||= crew(w).some((n) => upHigh(n) && placeOf(n).roof === block);
    closest = Math.min(closest, ...crew(w).map((n) => dist(n, p)));
    assert(!p.pursuit && !p.arrest, 'nobody suspects them');
    return !p.inquiry;
  });
  assert(gone && climbed && p.clearedAt === w.tick, JSON.stringify({ gone, climbed }));
  until(w, 6000, () => !w.people.some((n) => n.unit) && !w.cars.some((c) => c.probe || c.police === 'incident'));
  assert(!w.people.some((n) => n.unit) && !w.cars.some((c) => c.probe || c.police === 'incident'), 'and everybody goes home');
  console.log('PASS officers after', (came / 30).toFixed(0), 's, on the roof, gone', (gone / 30).toFixed(0), 's later,', closest.toFixed(0), 'm from the shooter');
}
const arrive = (w, p) => assert(until(w, 6000, () => crew(w).length > 1));
{
  const { w, p, victim } = scene();
  fire(w, p, victim);
  command(w, p, 'holster');
  arrive(w, p);
  const [cop] = crew(w);
  Object.assign(p, { x: cop.x + 6, z: cop.z, y: cop.y });
  for (let i = 0; i < 30; i++) step(w);
  assert(!p.pursuit);
  command(w, p, 'draw-pistol');
  assert(until(w, 90, () => p.pursuit), 'a weapon in sight');
  assert(p.spottedAt && !p.inquiry && !crew(w).length && w.people.some((n) => n.duty === p.id));
  assert(w.cars.some((c) => c.police === p.id && !c.probe));
  console.log('PASS a weapon in front of the officers');
}
{
  const { w, p, victim } = scene();
  fire(w, p, victim);
  command(w, p, 'holster');
  assert(until(w, 9000, () => p.pursuit || !p.inquiry) && p.pursuit, 'found on the roof');
  const arrested = until(w, 3000, () => p.arrest);
  assert(arrested, 'and arrested');
  console.log('PASS whoever stays up there is found');
}
{
  const { w, p, victim } = scene();
  fire(w, p, victim);
  Object.assign(p, { x: roof.x - ladder.nx * 2, z: roof.z - ladder.nz * 2 });
  arrive(w, p);
  Object.assign(p, { x: ladder.land.x, z: ladder.land.z });
  let shots = 0;
  for (; shots < 6 && !p.pursuit; shots++) {
    const [cop] = crew(w).filter((n) => !n.fall);
    if (cop) fire(w, p, cop);
    for (let i = 0; i < 20; i++) step(w);
  }
  assert(p.pursuit, 'they see where it comes from');
  console.log('PASS another shot before their eyes, after', shots);
}
