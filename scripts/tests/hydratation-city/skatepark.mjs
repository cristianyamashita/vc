// The skate park: down one side of the ditch and up the other, a jump off its lip, the
// ramp, and those who ride there all day.
import assert from 'node:assert/strict';
import { command, join, move, pose, step, world } from '../../../page/game/hydratation-city/core.js';
import { boardSpot, edges, heights, inPark, middle, pieces, riders, skatepark } from '../../../page/game/hydratation-city/skatepark.js';
import { equipment } from '../../../page/game/hydratation-city/skating.js';
import { height, solid } from '../../../page/game/hydratation-city/world.js';
const { PI, abs, max, min } = Math;
const scene = (gear = 'skate') => {
  const w = world(), p = join(w, 'a', 'Sol');
  Object.assign(w, { people: [], cars: [], weather: 'clear' });
  p.owned.push('skate');
  const on = (x, z, a) => {
    Object.assign(p, pose(x, z, a), { y: height(x, z), floor: 'G', v: 0 });
    if (!equipment(w, p)) assert.equal(command(w, p, gear), 'ok');
  };
  return { w, p, on };
};
assert(min(...heights) < -1.8 && max(...heights) > 1.2 && edges.length === heights.length);
assert(inPark(boardSpot.x, boardSpot.z) && !inPark(40, -90));
for (const o of pieces) assert(solid(o.x, o.z, 0.34), o.kind);
for (const gear of ['skate', 'roller']) {
  const { w, p, on } = scene(gear), z = -128, m = middle(z);
  on(m + 7.5, z, PI);
  let low = 0, high = 0, air = 0, crossed = 0;
  for (let i = 0; i < 300; i++) {
    move(w, p, { go: 1, run: true });
    low = min(low, p.y);
    if (p.x < m - 4.9 && !crossed) crossed = i;
    if (w.jumps?.[p.lot]) { air++; high = max(high, p.y - height(p.x, p.z)); }
    if (crossed && i > crossed + 20) break;
  }
  assert(low < -1.6, `${gear} reaches the bottom, ${low}`);
  assert(crossed, `${gear} comes up on the other side, x ${p.x - m}`);
  assert(equipment(w, p), 'still on ' + gear);
  assert(air && high > 0.1, `${gear} leaves the lip with a jump, ${air} ${high}`);
  console.log('PASS', gear, 'down to', low.toFixed(2), 'and', high.toFixed(2), 'm over the lip');
}
{ // On foot one gets out again everywhere.
  const { w, p } = scene();
  for (const z of [-172, -150, -128, -102]) for (const a of [0, PI]) {
    Object.assign(p, pose(middle(z), z, a), { y: height(middle(z), z), floor: 'G', v: 0 });
    for (let i = 0; i < 200; i++) move(w, p, { go: 1 });
    assert(p.y > -0.3, `walks out at ${z}, ${p.y}`);
  }
}
{
  const w = world();
  join(w, 'a', 'Sol');
  const all = () => w.people.filter((p) => p.route === 'skater' && inPark(p.x, p.z));
  assert.equal(all().length, riders);
  let low = 0;
  const way = new Map(all().map((p) => [p.id, [p.x, p.z, 0]]));
  for (let i = 0; i < 1800; i++) {
    step(w, {});
    for (const p of all()) { const o = way.get(p.id); o[2] += Math.hypot(p.x - o[0], p.z - o[1]); o[0] = p.x; o[1] = p.z; low = min(low, p.y); }
  }
  assert.equal(all().length, riders, 'they stay in the park');
  for (const [id, o] of way) assert(o[2] > 90, `rider ${id}: ${o[2]}`);
  assert(low < -1);
  assert(abs(skatepark.x - 71) < 1);
  console.log('PASS', riders, 'riders');
}
