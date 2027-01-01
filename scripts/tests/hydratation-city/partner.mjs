// Clothes and hair for whoever goes along with the player, and the wardrobe that
// both open anywhere.
import assert from 'node:assert/strict';
import { command, join, pose, restoreCrowd, world } from '../../../page/game/hydratation-city/core.js';
import { clothingOrder, garments, redJacket, tryOn } from '../../../page/game/hydratation-city/clothing.js';
import { hairOrder, hairPrices } from '../../../page/game/hydratation-city/barber.js';
import { createDrill } from '../../../page/game/hydratation-city/drill.js';
import { partnerLook, partnerOf, tutors } from '../../../page/game/hydratation-city/partner.js';
import { trust } from '../../../page/game/hydratation-city/duo.js';
import { barber, clothingStore } from '../../../page/game/hydratation-city/world.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';

const w = world(), p = join(w, 'local', 'Lua');
const enter = ({ x, z }) => Object.assign(p, pose(x, z));
const street = { x: clothingStore.x, z: 12 };
const own = structuredClone({ clothes: p.clothes, wardrobe: p.wardrobe, hair: p.hair });
const mine = () => ({ clothes: p.clothes, wardrobe: p.wardrobe, hair: p.hair });
const noa = () => partnerLook(p, 'noa');

// Before anything is bought she looks as always and the save knows nothing of her.
assert.deepEqual(noa().clothes, tutors.noa.clothes);
assert.deepEqual(noa().hair, tutors.noa.hair);
assert.equal(p.noa, undefined);

// The shop serves her, the player pays and only she changes.
const dress = { ...tutors.noa.clothes, top: { style: 'dress', color: '#a93635' }, shoes: { style: 'flats', color: '#171a21' } };
const price = garments.top.dress + garments.shoes.flats;
p.cash = 1000;
enter(street);
assert.equal(command(w, p, 'noa.' + clothingOrder(dress)), 'busy');
enter(barber);
assert.equal(command(w, p, 'noa.' + clothingOrder(dress)), 'busy');
enter(clothingStore);
p.cash = price - 1;
assert.equal(command(w, p, 'noa.' + clothingOrder(dress)), 'poor');
assert.equal(p.noa, undefined);
p.cash = 1000;
assert.equal(command(w, p, 'noa.' + clothingOrder(dress)), 'clothingDone');
assert.equal(p.cash, 1000 - price);
assert.deepEqual(noa().clothes, dress);
assert.deepEqual(noa().wardrobe.top, [tutors.noa.clothes.top, dress.top]);
assert.deepEqual(mine(), own);
assert.equal(command(w, p, 'noa.' + clothingOrder(dress)), 'ok');

// Two people, two wardrobes: her sweater is not the player's.
enter(street);
assert.equal(command(w, p, clothingOrder({ ...own.clothes, top: tutors.noa.clothes.top })), 'busy');
// What she has goes on and off in the street at no charge, also on a bench.
assert.equal(command(w, p, 'noa.' + clothingOrder(tutors.noa.clothes)), 'dressed');
assert.deepEqual(noa().clothes, tutors.noa.clothes);
w.gestures[p.lot] = { kind: 'bench', pose: 'sit', at: w.tick };
assert.equal(command(w, p, 'noa.' + clothingOrder(dress)), 'dressed');
assert.equal(command(w, p, clothingOrder(own.clothes)), 'ok');
assert.equal(w.gestures[p.lot]?.kind, 'bench');
delete w.gestures[p.lot];
assert.equal(p.cash, 1000 - price);
// The jacket of the garage is an offer to the player alone.
enter(clothingStore);
assert.equal(command(w, p, 'noa.' + clothingOrder({ ...dress, top: redJacket })), 'clothingDone');
assert(!p.owned.includes('outfit'));

// The same for the player.
const hoodie = { ...own.clothes, top: { style: 'hoodie', color: '#ffc043' } };
assert.equal(command(w, p, clothingOrder(hoodie)), 'clothingDone');
const cash = p.cash;
enter(street);
assert.equal(command(w, p, clothingOrder(own.clothes)), 'dressed');
assert.deepEqual(p.clothes, own.clothes);
assert.equal(command(w, p, clothingOrder(hoodie)), 'dressed');
assert.equal(command(w, p, clothingOrder({ ...hoodie, shoes: { style: 'boots', color: '#ffffff' } })), 'busy');
assert.deepEqual(p.clothes, hoodie);
assert.equal(p.cash, cash);

// Swimwear for her, bought once and worn whenever she likes
{
  enter(clothingStore);
  p.cash = 500;
  const beach = tryOn(noa(), noa().clothes, 'swim', { style: 'bikini', color: '#ef622c' });
  assert.equal(command(w, p, 'noa.' + clothingOrder({ ...beach, swim: { style: 'trunks', color: '#ef622c' } })), 'busy');
  assert.equal(command(w, p, 'noa.' + clothingOrder(beach)), 'clothingDone');
  assert.equal(p.cash, 500 - garments.swim.bikini);
  enter(street);
  const land = tryOn(noa(), noa().clothes, 'swim', { style: 'none', color: '#ffffff' });
  assert.equal(command(w, p, 'noa.' + clothingOrder(land)), 'dressed');
  assert.notEqual(noa().clothes.shoes.style, 'bare');
  assert.equal(command(w, p, 'noa.' + clothingOrder(beach)), 'dressed');
  assert.deepEqual(noa().clothes.swim, { style: 'bikini', color: '#ef622c' });
  assert.equal(command(w, p, 'noa.' + clothingOrder(land)), 'dressed');
}

// The barber.
const cut = { style: 'bob', color: '#ff70af' };
assert.equal(command(w, p, 'noa.' + hairOrder(cut)), 'busy');
enter(barber);
p.cash = 200;
assert.equal(command(w, p, 'noa.' + hairOrder(cut)), 'hairDone');
assert.equal(p.cash, 200 - hairPrices.style - hairPrices.color);
assert.deepEqual(noa().hair, { ...cut, me: tutors.noa.hair.me });
assert.deepEqual(p.hair, own.hair);
// Leo keeps his own list of cuts and clothes.
p.cash = 1000;
assert.equal(command(w, p, 'leo.' + hairOrder({ style: 'bob', color: '#ff70af' })), 'busy');
assert.equal(command(w, p, 'leo.' + hairOrder({ style: 'fade', color: '#251c1a' })), 'hairDone');
enter(clothingStore);
assert.equal(command(w, p, 'leo.' + clothingOrder(dress)), 'busy');
assert.equal(command(w, p, 'leo.' + clothingOrder({ ...tutors.leo.clothes, top: { style: 'polo', color: '#ffffff' } })), 'clothingDone');
assert.deepEqual(noa().hair.style, 'bob');
for (const bad of ['noa.me:f2000', 'noa.kit:0', 'ana.' + clothingOrder(dress), 'noa.', 'noa.hair:'])
  assert.notEqual(command(w, p, bad), 'clothingDone', bad);
assert.deepEqual(noa().hair.me, tutors.noa.hair.me);

// Trust and clothes share a record, and neither resets the other.
assert.equal(trust(p), 1);
p.noa = { ...p.noa, trips: 3 };
enter(street);
assert.equal(command(w, p, 'noa.' + clothingOrder(tutors.noa.clothes)), 'dressed');
assert.equal(p.noa.trips, 3);
assert.equal(trust(p), 2);
// The full editor also changes skin, eyes and face without changing the player or haircut.
const prior = structuredClone(noa().hair);
assert.equal(command(w, p, 'noa.me:f2000hvv'), 'busy');
assert.equal(command(w, p, 'noa.me:f3000hvv'), 'lookDone');
assert.deepEqual(noa().hair, { ...prior, me: 'f3000hvv' });
assert.equal(command(w, p, 'noa.me:f3000hvv:4'), 'busy');
assert.equal(command(w, p, 'noa.me:m2000:1'), 'busy');
assert.equal(command(w, p, 'noa.me:f2232hvv:2'), 'lookDone');
const custom = JSON.parse(JSON.stringify(w));
restoreCrowd(custom);
assert.deepEqual(partnerLook(custom.players.local, 'noa').hair, { ...prior, me: 'f2232hvv', bust: 2 });
assert.equal(command(w, p, 'leo.me:m5010:2'), 'busy');
for (const bust of [0, 1, 2, 3]) {
  assert.equal(command(w, p, 'noa.me:f3000hvv:' + bust), 'lookDone');
  assert.deepEqual(noa().hair, { ...prior, me: 'f3000hvv', bust });
}
assert.equal(p.noa.trips, 3);
assert.deepEqual(p.hair, own.hair);
// The exercises borrow her look.
assert.deepEqual(partnerLook(createDrill('guard', p).p, 'noa').hair, noa().hair);

// Saved and loaded, also with a record that somebody has damaged.
const saved = JSON.parse(JSON.stringify(w));
restoreCrowd(saved);
assert.deepEqual(saved.players.local.noa, p.noa);
assert.deepEqual(saved.players.local.leo, p.leo);
saved.players.local.noa.clothes = { top: { style: 'cape', color: 'red' } };
saved.players.local.noa.hair = { style: 'none', color: 'x', me: 'm2000' };
restoreCrowd(saved);
const mended = partnerLook(saved.players.local, 'noa');
assert.deepEqual(mended.clothes, tutors.noa.clothes);
assert.equal(mended.hair.me, tutors.noa.hair.me);
assert.equal(saved.players.local.noa.trips, 3);
// A save from before, with her trust only.
const old = JSON.parse(JSON.stringify(w));
old.players.local.noa = { trips: 1, escapes: 2 };
restoreCrowd(old);
assert.deepEqual(old.players.local.noa, { trips: 1, escapes: 2 });
assert.deepEqual(partnerLook(old.players.local, 'noa').clothes, tutors.noa.clothes);

// Changing the player also changes the guide, without overwriting either wardrobe or trust.
const female = JSON.parse(JSON.stringify(w));
const player = female.players.local;
assert.equal(command(female, player, 'me:f2000'), 'lookDone');
assert.equal(partnerOf(player), 'leo');
assert.equal(trust(player), 1);
assert.equal(command(female, player, 'leo.me:m1221hvv'), 'lookDone');
restoreCrowd(female);
assert.equal(partnerLook(player, 'leo').hair.me, 'm1221hvv');
assert.equal(partnerLook(createDrill('escape', player).p, 'leo').hair.me, 'm1221hvv');
assert.equal(command(female, player, 'me:m2000'), 'lookDone');
assert.equal(partnerOf(player), 'noa');
assert.equal(trust(player), 2);
assert.deepEqual(player.noa, p.noa);

// With somebody else in the room there is no partner to dress.
join(w, 'guest', 'Sol');
assert.equal(command(w, p, 'noa.' + clothingOrder(dress)), 'soloOnly');
for (const key of ['outfits', 'outfitsMore', 'dressed', 'wearer', 'wearerYou', 'duoClothes', 'duoBuild', 'build-bust', 'bustLevel-0', 'bustLevel-1', 'bustLevel-2', 'bustLevel-3'])
  assert.equal(strings[key].filter(Boolean).length, 3, key);
// The backpack and the skateboard can stay out of sight, for each one on their own.
{
  const w = world(), p = join(w, 'local', 'Lua');
  Object.assign(p, pose(street.x, street.z));
  const look = (clothes, ...hidden) => clothingOrder({ ...clothes, hidden }, clothes);
  assert.equal(clothingOrder(p.clothes).length, 39);
  const before = structuredClone(p.clothes), money = p.cash;
  assert.equal(look(p.clothes, 'pack').slice(-3), ':10');
  assert.equal(command(w, p, look(p.clothes, 'pack')), 'dressed');
  assert.deepEqual(p.clothes, { ...before, hidden: ['pack'] });
  assert.equal(p.cash, money);
  // Her board only shows on request, and then it stays that way in the save.
  assert.deepEqual(partnerLook(p, 'noa').clothes.hidden, ['board']);
  assert.equal(command(w, p, 'noa.' + look(partnerLook(p, 'noa').clothes)), 'dressed');
  assert.deepEqual(p.noa.clothes.hidden, []);
  assert.deepEqual(p.clothes.hidden, ['pack']);
  restoreCrowd(w);
  assert.deepEqual([p.clothes.hidden, p.noa.clothes.hidden], [['pack'], []]);
  // Another shirt changes nothing on the back.
  assert.equal(command(w, p, clothingOrder(p.clothes)), 'ok');
  for (const wrong of [':1', ':12', ':100', '10']) assert.equal(command(w, p, clothingOrder(p.clothes) + wrong), 'busy');
  assert.equal(command(w, p, look(p.clothes)), 'dressed');
  assert.deepEqual(p.clothes.hidden, []);
}
console.log('PASS clothes and hair for the partner, separate wardrobes, changing anywhere, saves and drills');
