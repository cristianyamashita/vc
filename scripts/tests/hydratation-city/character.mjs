import assert from 'node:assert/strict';
import { command, join, pose, restoreCrowd, world } from '../../../page/game/hydratation-city/core.js';
import { firstVisit, hairOrder, hairStyles, lookOrder } from '../../../page/game/hydratation-city/barber.js';
import {
  bodies, eyeColors, faceShapes, firstLook, readCharacter, skinTones, validCharacter, writeCharacter,
} from '../../../page/game/hydratation-city/character.js';
import { barber } from '../../../page/game/hydratation-city/world.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';

// Every combination survives a round trip through its short code.
const codes = new Set();
for (const body of bodies)
  for (const tone of skinTones.keys())
    for (const face of Object.keys(faceShapes))
      for (const eyes of Object.keys(eyeColors))
        for (const beard of [false, true])
          for (const glasses of [false, true]) {
            const code = writeCharacter({ body, tone, face, eyes, beard, glasses });
            assert(validCharacter(code), code);
            assert.deepEqual(readCharacter(code), { body, tone, face, eyes, beard: beard && body === 'm', glasses });
            // Rooms drop an action key longer than 18 characters.
            assert(lookOrder({ me: code, style: hairStyles.at(-1), color: '#ffffff' }).length <= 18);
            codes.add(code);
          }
assert.equal(codes.size, 8 * 4 * 4 * (4 + 2));
assert(validCharacter(firstLook));
for (let i = 0; i < 1024; i++) {
  const physique = { hips: i >> 8, torso: (i >> 6) & 3, arms: (i >> 4) & 3, legs: (i >> 2) & 3, glutes: i & 3 };
  const me = writeCharacter({ ...readCharacter(firstLook), physique });
  assert(validCharacter(me));
  if (i === 0x155) assert.equal(me, firstLook);
  else assert.deepEqual(readCharacter(me).physique, physique);
  assert(lookOrder({ me, style: 'buzz', color: '#ffffff' }).length <= 18);
}
for (const bad of [undefined, null, 7, {}, '', 'm', 'x2000', 'm9000', 'm2900', 'm2090', 'm2009', 'f2001', 'm20000', 'M2000', 'm2000 '])
  assert(!validCharacter(bad), String(bad));
const labels = [
  ...bodies.map((id) => 'body-' + id), ...Object.keys(faceShapes).map((id) => 'face-' + id),
  ...Object.keys(eyeColors).map((id) => 'eye-' + id), 'character', 'createCharacter', 'characterTab', 'hairTab',
  'physiqueTab', 'build-hips', 'build-torso', 'build-arms', 'build-legs', 'build-glutes',
  'buildLevel-0', 'buildLevel-1', 'buildLevel-2', 'buildLevel-3',
  'lookBody', 'lookSkin', 'lookFace', 'lookEyes', 'lookExtras', 'lookBeard', 'lookGlasses', 'lookUse', 'lookDone',
  'lookLater', 'lookBarber', 'characterHelp',
];
for (const key of labels) assert.equal(strings[key]?.filter(Boolean).length, 3, key);

const w = world(), p = join(w, 'local', 'Sol'), friend = join(w, 'friend', 'Lua');
const start = structuredClone(p.hair);
assert(w.characters && firstVisit(p));
for (const bad of ['me:', 'me:m2', 'me:x2000', 'me:m2900', 'me:f2001', 'me:m2000z000000', 'me:m20000', 'me:m20000zzzzzz', 'me:m2000:', 'me:m200000000000'])
  assert.equal(command(w, p, bad), 'busy', bad);
assert.deepEqual(p.hair, start);

// The first look is free anywhere and includes the haircut.
const first = { me: 'f4120', style: 'long', color: '#73402e' };
assert.equal(command(w, p, lookOrder(first)), 'lookDone');
assert.deepEqual(p.hair, first);
assert.equal(p.cash, 0);
assert.deepEqual(friend.hair, start);
// It is free inside the barbershop as well.
Object.assign(friend, pose(barber.x, barber.z), { cash: 500 });
assert.equal(command(w, friend, lookOrder(first)), 'lookDone');
assert.equal(friend.cash, 500);
// Later the body stays free, but the hair needs a barber.
assert.equal(command(w, p, lookOrder({ ...first, me: 'm3201' }, false)), 'lookDone');
assert.deepEqual(p.hair, { ...first, me: 'm3201' });
p.cash = 1000;
assert.equal(command(w, p, lookOrder({ ...first, style: 'buzz' })), 'busy');
assert.deepEqual(p.hair, { ...first, me: 'm3201' });
assert.equal(p.cash, 1000);
Object.assign(p, pose(barber.x, barber.z), { cash: 49 });
const cut = { me: 'm3203ba2', style: 'buzz', color: first.color };
assert.equal(command(w, p, lookOrder(cut)), 'poor');
assert.deepEqual(p.hair, { ...first, me: 'm3201' });
p.cash = 200;
assert.equal(command(w, p, lookOrder(cut)), 'lookDone');
assert.deepEqual(p.hair, cut);
assert.equal(p.cash, 150);
// A plain haircut keeps the body.
assert.equal(command(w, p, hairOrder({ style: 'crew', color: first.color })), 'hairDone');
assert.deepEqual(p.hair, { ...cut, style: 'crew' });
assert.equal(p.cash, 100);

friend.hair = { ...start, me: 'q9999' };
const saved = structuredClone(w);
delete saved.characters;
restoreCrowd(saved);
assert(saved.characters);
assert.deepEqual(saved.players.local.hair, p.hair);
assert.deepEqual(saved.players.friend.hair, start);
console.log('PASS character codes, labels, first look, barber prices, invalid orders and existing saves');
