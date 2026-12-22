import assert from 'node:assert/strict';
import { dt, pose, restoreCrowd, step, world } from '../../../page/game/hydratation-city/core.js';
import { radius } from '../../../page/game/hydratation-city/contacts.js';
import { visitProps } from '../../../page/game/hydratation-city/roadside.js';
import { bank, dist } from '../../../page/game/hydratation-city/world.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function town(x, z) {
  const w = world();
  w.cars = [];
  if (x !== undefined)
    w.players.me = { ...pose(x, z), id: 'me', name: 'Ren', online: true, owned: [], cash: 0, y: 0, floor: 'G' };
  return w;
}
function hold(w) {
  // Weather and hour stay out of the way of the measurement.
  w.rain = 0;
  if (w.players.me) w.players.me.v = 0;
}

{
  // Nobody around: the walkers keep to their routes.
  const w = town();
  for (let i = 0; i < 60 / dt; i++) {
    hold(w);
    step(w);
    assert(!w.people.some((p) => p.habit), 'breaks need an audience');
  }
}

const seen = new Set();
for (const [x, z, minutes] of [[-190, 0, 4], [310, 4, 3], [bank(100, 1) + 9, 100, 3], [700, 800, 3]]) {
  const w = town(x, z);
  const last = new Map();
  for (let i = 0; i < (minutes * 60) / dt; i++) {
    hold(w);
    const before = new Map(w.people.map((p) => [p.id, { x: p.x, z: p.z }]));
    step(w);
    for (const p of w.people) {
      const h = p.habit, old = last.get(p.id);
      if (h) {
        // Someone called over may still take a normal step in that tick.
        assert(dist(p, before.get(p.id)) <= (old ? 1.2 : 2.6) * dt + 1e-6, 'walk to the spot, no jumps');
        for (const q of w.people) if (q !== p && Math.abs(q.y - p.y) < 1.5) assert(dist(p, q) >= 2 * radius - 1e-9, 'no overlap');
      }
      if (h?.stage === 'stay' && w.tick % 30 === 0 && Math.abs(wrap(p.a - h.a)) < 0.01) {
        seen.add(h.kind);
        assert.equal(p.v, 0);
        if (h.kind === 'chat') {
          const q = w.people.find((o) => o.id === h.with);
          if (q.habit?.with === p.id && q.habit.stage === 'stay') {
            assert(dist(p, q) > 0.8 && dist(p, q) < 1.3, 'within talking distance');
            assert(Math.abs(wrap(Math.atan2(q.z - p.z, q.x - p.x) - h.a)) < 0.12, 'face to face');
          }
        }
        if (h.kind === 'lean' && p.route !== 'shops')
          assert(visitProps(p.x, p.z, (o) => o.r && Math.hypot(o.x - p.x, o.z - p.z) < o.r + radius + 0.06), 'something to lean on');
        if (h.kind === 'river') assert(Math.abs(p.x - bank(p.z, p.x)) < 1.8, 'by the water');
      }
      if (old && !h && !p.fall) assert.equal(p.a, old.home, 'back on the same heading');
      if (h) last.set(p.id, { home: h.home });
      else last.delete(p.id);
    }
  }
  // Nobody is left behind once the street is empty again.
  delete w.players.me;
  for (let i = 0; i < 60 / dt; i++) {
    hold(w);
    step(w);
  }
  assert(!w.people.some((p) => p.habit), 'every break ends');
}
assert.deepEqual([...seen].sort(), ['call', 'chat', 'lean', 'phone', 'river']);

{
  // Nova's residents join older saves once, keep to the paving and come back
  // to the same street after an accident.
  const nova = (w) => w.people.filter((p) => p.route === 'nova');
  const w = town(700, 800);
  assert.equal(nova(w).length, 14);
  w.people = w.people.filter((p) => p.route !== 'nova');
  restoreCrowd(w);
  restoreCrowd(w);
  assert.equal(nova(w).length, 14);
  assert.equal(new Set(w.people.map((p) => p.id)).size, w.people.length);
  w.cars = [];
  const victim = nova(w)[0];
  victim.fall = { tick: w.tick, a: 0, fatal: true };
  const covered = new Map();
  for (let i = 0; i < 120 / dt; i++) {
    hold(w);
    step(w);
    for (const p of nova(w)) {
      const off = Math.abs(p.z - 800);
      if (!p.habit) assert(off > 8.4 && off < 14.7, 'on the sidewalk: ' + off);
      const [low, high] = covered.get(p.id) ?? [p.x, p.x];
      covered.set(p.id, [Math.min(low, p.x), Math.max(high, p.x)]);
      assert((p.x > 617 && p.x < 787) || (p.x > 813 && p.x < 987), 'stays off the crossings');
    }
  }
  assert.equal(nova(w).length, 14, 'a neighbor returns');
  assert(!w.people.includes(victim) && nova(w).some((p) => p.id === victim.id));
  for (const [low, high] of covered.values()) assert(high - low > 25, 'nobody gets stuck');
}

{
  // Rain keeps everyone moving, and a fall ends the conversation.
  const w = town(-190, 0);
  w.weather = 'rain';
  for (let i = 0; i < 90 / dt; i++) {
    w.rain = 1;
    step(w);
    assert(!w.people.some((p) => p.habit));
  }
  const dry = town(-190, 0);
  let pair;
  for (let i = 0; i < 240 / dt && !pair; i++) {
    hold(dry);
    step(dry);
    pair = dry.people.find((p) => p.habit?.kind === 'chat' && p.habit.stage === 'stay');
  }
  const friend = dry.people.find((p) => p.id === pair.habit.with);
  friend.fall = { tick: dry.tick, a: 0 };
  for (let i = 0; i < 1.5 / dt; i++) {
    hold(dry);
    step(dry);
  }
  assert(pair.habit?.stage !== 'stay', 'nobody keeps talking to someone on the ground');
}
console.log('PASS breaks on the walk: phone, call, lean, river and pairs talking, with an audience and dry weather');
