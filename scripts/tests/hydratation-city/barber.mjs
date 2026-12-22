import assert from 'node:assert/strict';
import { action, command, join, pose, restoreCrowd, world } from '../../../page/game/hydratation-city/core.js';
import { hairColors, hairOrder, hairSettings, hairStyles } from '../../../page/game/hydratation-city/barber.js';
import { barber, route, solid } from '../../../page/game/hydratation-city/world.js';
import { canSkate } from '../../../page/game/hydratation-city/skating.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';

const w = world(), p = join(w, 'local', 'Sol'), friend = join(w, 'friend', 'Lua');
const initial = { style: 'crop', color: '#251c1a' };
assert.equal(new Set(hairStyles).size, 12);
for (const [style, replacement] of Object.entries({ hawk: 'fade', bob: 'fringe', bun: 'slick', pony: 'long', braids: 'curls' })) {
  assert(!hairStyles.includes(style));
  assert(hairStyles.includes(replacement));
  const old = { style, color: '#27c291' };
  assert.deepEqual(hairSettings(old), { ...old, style: replacement });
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
for (const style of hairStyles) {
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
