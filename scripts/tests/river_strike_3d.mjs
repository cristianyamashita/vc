// Run with node scripts/tests/river_strike_3d.mjs. The simulation has no browser dependencies.
import assert from 'node:assert/strict';
import {
  Flight,
  river,
  random,
  unit,
  step,
  targets,
  firstBridge,
  obstacles,
  terrainHit,
} from '../../page/game/river-raid-3d/flight.js';
import { translate } from '../../page/game/river-raid-3d/strings.js';
import { readFile } from 'node:fs/promises';

const idle = { fire: false, steer: 0, power: 0 };
function run(g, seconds, input = idle) {
  for (let i = 0; i < Math.round(seconds / step); i++) g.tick(step, input);
}
function emptyFlight(emit) {
  const g = new Flight(emit, random(403));
  g.contacts = [];
  for (const type of Object.keys(g.timers)) g.timers[type] = Infinity;
  return g;
}
function near(a, b) {
  assert.ok(Math.abs(a - b) < 0.00001, `${a} should equal ${b}`);
}

// Compare the actual starting row, bends and pinch points to the 2D profile.
for (const level of [0, 4.5, 10]) {
  for (let y = 556; y > -60000; y -= 39) {
    const r = river((556 - y) * unit, level);
    const c =
      320 + 92 * Math.sin(y * 0.0022) + 42 * Math.sin(y * 0.0051 + 1.7) + 24 * Math.sin(y * 0.0011 + 3.9);
    const w = Math.max(
      220,
      Math.min(390, 300 + 56 * Math.sin(y * 0.0017 + 0.6) + 28 * Math.sin(y * 0.0039 + 2.1) - 5 * level),
    );
    near(r.left / unit + 320, Math.max(26, c - w / 2));
    near(r.right / unit + 320, Math.min(614, c + w / 2));
  }
}
{
  const g = emptyFlight();
  near(g.speed, 90 * unit);
  for (let i = 0; i < 28 / step; i++) {
    g.x = river(g.s, g.level).center;
    g.tick(step, idle);
    near(g.speed / unit, (150 + g.level * 15) * (0.6 + 0.4 * Math.min(1, g.t / 28)));
  }
  assert.equal(g.lives, 3);
  assert.equal(g.bridges, 3);
  near(g.score, (g.run * 0.6) / unit + 250 * g.bridges);
  while (!g.over && g.t < 45) {
    g.x = river(g.s, g.level).center;
    g.tick(step, idle);
  }
  assert.equal(g.cause, 'empty');
  assert.equal(g.fuel, 0);
  const saved = g.score;
  run(g, 1);
  assert.equal(g.score, saved);
  g.reset();
  assert.equal(g.lives, 3);
  assert.equal(g.fuel, 200);
  assert.equal(g.score, 0);
  assert.equal(g.over, false);
}
{
  const fast = emptyFlight(),
    slow = emptyFlight();
  run(fast, 0.55, { ...idle, steer: 1, power: 1 });
  run(slow, 0.55, { ...idle, steer: -1, power: -1 });
  assert.ok(fast.s > slow.s && fast.speed > slow.speed);
  near(fast.advance, 74 * unit);
  near(slow.advance, -24 * unit);
  assert.ok(fast.x > 0 && slow.x < 0 && fast.bank < 0 && slow.bank > 0);
  run(fast, 0.6);
  assert.ok(Math.abs(fast.bank) < 0.04);
}
for (const level of [0, 10]) {
  const features = obstacles(0, 800, level);
  const [b, i] = features;
  assert.equal(terrainHit(b.x, firstBridge, level, features), '');
  assert.equal(terrainHit(b.x + b.pier, b.s, level, features), 'bridge');
  assert.equal(terrainHit(b.x - b.pier, b.s, level, features), 'bridge');
  assert.equal(terrainHit(i.x, i.s, level, features), 'island');
  assert.equal(terrainHit(river(i.s, level).right, i.s, level, features), 'bank');
}
{
  const g = emptyFlight();
  run(g, 2.2);
  g.x = river(g.s, g.level).right;
  run(g, 0.1);
  assert.equal(g.lives, 2);
  assert.equal(g.cause, 'bank');
  run(g, 1.09);
  assert.ok(g.respawn <= 0 && g.shield > 2);
  g.spawn('boat', g.s, g.x, 0);
  g.tick(step, idle);
  assert.equal(g.lives, 2);
  for (const lives of [1, 0]) {
    g.shield = 0;
    g.spawn('boat', g.s, g.x, 0);
    g.tick(step, idle);
    assert.equal(g.lives, lives);
    run(g, 1.2);
  }
  assert.equal(g.over, true);
  assert.equal(g.cause, 'boat');
}
for (const [type, spec] of Object.entries(targets)) {
  const hits = [];
  const g = emptyFlight((event, e) => {
    if (event === 'hit') hits.push(e.type);
  });
  g.fuel = 105;
  g.spawn(type, 46, 0, 0);
  run(g, 0.3, { ...idle, fire: true });
  assert.deepEqual(hits, [type]);
  near(g.score - (g.run * 0.6) / unit, spec.value);
  assert.equal(g.kills, 1);
  assert.equal(g.shots.length, 1);
  assert.equal(g.fuel > 150, type === 'fuel');
}
{
  const g = new Flight(undefined, random(123));
  g.contacts = [];
  const seen = new Set();
  for (let i = 0; i < 26 / step; i++) {
    g.x = river(g.s, g.level).center;
    g.tick(step, idle);
    for (const e of g.contacts) {
      assert.ok(g.t >= targets[e.type].unlock);
      seen.add(e.type);
    }
    g.contacts = [];
  }
  assert.deepEqual([...seen].sort(), Object.keys(targets).sort());
}
const html = await readFile(new URL('../../page/game/river-raid-3d/index.html', import.meta.url), 'utf8');
for (const [, key] of html.matchAll(/data-(?:i|hint)="([^"]+)"/g)) {
  for (const language of ['en', 'pt', 'ja']) assert.notEqual(translate(language, key), key);
}
console.log(
  'River Strike 3D passed course, throttle, collision, scoring, fuel, spawn and translation checks.',
);
