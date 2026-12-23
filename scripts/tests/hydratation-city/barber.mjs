import assert from 'node:assert/strict';
import { action, command, join, pose, restoreCrowd, world } from '../../../page/game/hydratation-city/core.js';
import { cutOn, cutsFor, hairColors, hairOrder, hairSettings, hairStyles, lookOrder, wearsCut } from '../../../page/game/hydratation-city/barber.js';
import { barber, route, solid } from '../../../page/game/hydratation-city/world.js';
import { canSkate } from '../../../page/game/hydratation-city/skating.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';

const w = world(), p = join(w, 'local', 'Sol'), friend = join(w, 'friend', 'Lua');
const initial = { style: 'crop', color: '#251c1a' };
assert.equal(new Set(hairStyles).size, 20);
// Each body has its own list. The first twelve keep their place in saved orders.
assert.deepEqual(cutsFor.m, hairStyles.slice(0, 12));
assert(cutsFor.f.length === 12 && cutsFor.f.every((style) => hairStyles.includes(style)));
assert(cutsFor.f.filter((style) => cutsFor.m.includes(style)).length < 5);
for (const body of ['m', 'f'])
  for (const style of [...hairStyles, 'hawk']) assert(cutsFor[body].includes(cutOn(body, style)), body + style);
for (const [style, replacement] of Object.entries({ hawk: 'fade', bob: 'fringe', bun: 'slick', pony: 'long', braids: 'curls' })) {
  assert(!wearsCut('m', style));
  assert(cutsFor.m.includes(replacement));
  const old = { style, color: '#27c291' };
  assert.deepEqual(hairSettings(old), { ...old, style: replacement });
  const woman = { ...old, me: 'f2000' };
  assert.deepEqual(hairSettings(woman), style === 'hawk' ? { ...woman, style: 'pixie' } : woman);
}
const long = { style: 'long', color: hairColors.espresso };
const custom = { style: 'long', color: '#23ef17' };
assert.deepEqual(p.hair, initial);
p.cash = 260;
assert.equal(command(w, p, hairOrder(custom)), 'busy');
assert.equal(p.cash, 260);
const path = route(p, barber, false);
assert.equal(path.at(-2).x, barber.x);
for (let z = 13; z <= barber.z; z += 0.25) assert(!solid(barber.x, z, 0.34));
assert(solid(barber.x, barber.z, 0.34, true));
assert(solid(barber.x + 3, 21, 0.34));
Object.assign(p, pose(barber.x, barber.z));
assert(!canSkate(p));
assert.equal(action(w, p), 'barber');
assert.equal(command(w, p, 'use'), 'barber');
for (const bad of ['hair:pony:000000', 'hair:bad:00ff00', 'hair:crop:abcdefg', 'hair:long:#fff', 'hair:bob:xxxxxx', 'hair:long:123456:0'])
  assert.equal(command(w, p, bad), 'busy');
assert.deepEqual(p.hair, initial);
assert.equal(p.cash, 260);
assert.equal(command(w, p, hairOrder(long)), 'hairDone');
assert.equal(p.cash, 210);
assert.deepEqual(p.hair, long);
assert.equal(command(w, p, hairOrder(custom)), 'hairDone');
assert.equal(p.cash, 130);
assert.deepEqual(p.hair, custom);
assert.equal(command(w, p, hairOrder(custom)), 'ok');
assert.equal(p.cash, 130);
p.cash--;
assert.equal(command(w, p, hairOrder(initial)), 'poor');
assert.deepEqual(p.hair, custom);
assert.equal(p.cash, 129);
p.cash++;
assert.equal(command(w, p, hairOrder(initial)), 'hairDone');
assert.equal(p.cash, 0);
assert.deepEqual(p.hair, initial);
assert.deepEqual(friend.hair, initial);

p.cash = 10000;
for (const style of cutsFor.m) {
  for (const [name, color] of Object.entries(hairColors)) {
    const key = hairOrder({ style, color });
    assert(key.length <= 18);
    assert.equal(strings['hair-' + style].filter(Boolean).length, 3);
    assert.equal(strings[name].filter(Boolean).length, 3);
    assert(['hairDone', 'ok'].includes(command(w, p, key)));
    assert.deepEqual(p.hair, { style, color });
    p.cash = 10000;
  }
}
assert.deepEqual(friend.hair, initial);
// The other body: its own cuts, and nothing cut for it alone on the first one.
for (const style of hairStyles.slice(12)) {
  assert.equal(strings['hair-' + style].filter(Boolean).length, 3);
  assert.equal(command(w, p, hairOrder({ style, color: '#ffffff' })), 'busy', style);
}
const woman = join(w, 'woman', 'Mar');
assert.equal(command(w, woman, lookOrder({ me: 'f2000', style: 'braids', color: '#73402e' })), 'lookDone');
Object.assign(woman, pose(barber.x, barber.z), { cash: 50 });
assert.equal(command(w, woman, hairOrder({ style: 'pony', color: '#73402e' })), 'hairDone');
assert.equal(woman.cash, 0);
assert.deepEqual(woman.hair, { me: 'f2000', style: 'pony', color: '#73402e' });
for (const style of cutsFor.f) {
  woman.cash = 50;
  assert(['hairDone', 'ok'].includes(command(w, woman, hairOrder({ style, color: '#73402e' }))));
  assert.equal(woman.hair.style, style);
}
// A new body takes the nearest cut along at no charge, there and back.
woman.cash = 0;
for (const [style, there] of [['pony', 'long'], ['bob', 'fringe'], ['wavy', 'waves'], ['curls', 'curls']]) {
  woman.hair = { me: 'f2000', style, color: '#73402e' };
  assert.equal(command(w, woman, lookOrder({ me: 'm2000' }, false)), 'lookDone');
  assert.deepEqual(woman.hair, { me: 'm2000', style: there, color: '#73402e' });
  assert.equal(command(w, woman, lookOrder({ me: 'f2000', style: cutOn('f', there), color: '#73402e' })), 'lookDone');
  assert(cutsFor.f.includes(woman.hair.style));
}
assert.equal(command(w, woman, lookOrder({ me: 'm2000', style: 'afro', color: '#73402e' })), 'poor');
assert.equal(command(w, woman, lookOrder({ me: 'm2000', style: 'pony', color: '#73402e' })), 'busy');
delete friend.hair;
const previous = join(w, 'previous', 'Sky');
previous.hair = { style: 'bun', color: '#ffb233' };
previous.cash = 215;
const saved = structuredClone(w);
restoreCrowd(saved);
restoreCrowd(saved);
assert.deepEqual(join(saved, 'local', 'Sol').hair, p.hair);
assert.deepEqual(saved.players.friend.hair, initial);
assert.deepEqual(saved.players.previous.hair, { style: 'slick', color: '#ffb233' });
assert.equal(saved.players.previous.cash, 215);
assert.deepEqual(hairSettings({ style: '???', color: 'invalid' }), initial);
console.log('PASS barbershop access, prices, input validation, styles, colors and existing saves');
