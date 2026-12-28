import assert from 'node:assert/strict';
import { action, command, garage, join, pose, restoreCrowd, world } from '../../../page/game/hydratation-city/core.js';
import { bathing, clothingOrder, accessoryColors, fits, garments, rack, redJacket, tryOn, uncolored } from '../../../page/game/hydratation-city/clothing.js';
import { lookOrder } from '../../../page/game/hydratation-city/barber.js';
import { barber, clothingStore, route, solid } from '../../../page/game/hydratation-city/world.js';
import { canSkate } from '../../../page/game/hydratation-city/skating.js';
import { strings } from '../../../page/game/hydratation-city/strings.js';

const w = world(), p = join(w, 'local', 'Lua'), friend = join(w, 'guest', 'Sol');
const initial = structuredClone(p.clothes);
const look = { ...initial, top: { style: 'tank', color: '#000000' }, bottom: { style: 'cargo', color: '#a3ff10' } };
const enter = (player, { x, z }) => Object.assign(player, pose(x, z));
p.cash = 204;
p.hair = { style: 'long', color: '#4488bb' };
assert.equal(command(w, p, clothingOrder(look)), 'busy');
assert.equal(route(p, clothingStore, false).at(-2).x, clothingStore.x);
assert(Math.abs(clothingStore.x - barber.x) < 25);
for (let z = 13; z <= clothingStore.z; z += 0.25) assert(!solid(clothingStore.x, z, 0.34));
assert(solid(clothingStore.x, clothingStore.z, 0.34, true));
assert(solid(clothingStore.x + 3, 21, 0.34));
enter(p, clothingStore);
assert(!canSkate(p));
assert.equal(action(w, p), 'clothingStore');
assert.equal(command(w, p, 'use'), 'clothingStore');
command(w, p, 'drone');
assert(!p.drone);
for (const bad of ['kit:0', 'kit:7abcdef0abcdef', 'kit:9abcdef0abcdef', 'kit:1abcdef7abcdef', 'kit:1abcdef9abcdef', 'kit:0xxxxxx0aaaaaa', 'kit:0abcdef0abcdef0'])
  assert.equal(command(w, p, bad), 'busy');
assert.equal(command(w, p, clothingOrder(look)), 'poor');
assert.equal(p.cash, 204);
assert.deepEqual(p.clothes, initial);
assert.deepEqual(p.wardrobe, {
  top: [initial.top], bottom: [initial.bottom], backpack: [initial.backpack],
  shoes: [{ style: 'bare', color: '#ffffff' }, initial.shoes], swim: [initial.swim],
});
p.cash++;
assert.equal(command(w, p, clothingOrder(look)), 'clothingDone');
assert.equal(p.cash, 0);
assert.deepEqual(p.clothes, look);
assert.deepEqual(p.hair, { style: 'long', color: '#4488bb' });
assert.equal(command(w, p, clothingOrder(look)), 'ok');
for (const choice of [initial, { ...initial, top: look.top }, look]) {
  assert.equal(command(w, p, clothingOrder(choice)), 'clothingDone');
  assert.deepEqual(p.clothes, choice);
  assert.equal(p.cash, 0);
}
assert.equal(p.wardrobe.top.length, 2);
assert.equal(p.wardrobe.bottom.length, 2);
assert.deepEqual(friend.clothes, initial);

const accessories = { backpack: { style: 'urban', color: '#903090' }, shoes: { style: 'runner', color: '#00ff88' } };
const outfit = { ...look, ...accessories };
const order = clothingOrder(outfit);
p.owned.push('pistol');
p.cash = 289;
for (const bad of [order + '0', order.slice(0, -1), order.slice(0, -14), order.slice(0, 18) + '9' + order.slice(19),
  order.slice(0, 25) + '6cccccc', order.slice(0, 26) + 'ffffff!', order.slice(0, 32) + '4ffffff', order.slice(0, 32) + '2ffffff']) assert.equal(command(w, p, bad), 'busy');
assert.equal(command(w, p, order), 'poor');
assert.equal(p.cash, 289);
assert.deepEqual(p.clothes, look);
assert.equal(p.wardrobe.backpack.length, 1);
p.cash++;
assert.equal(command(w, p, order), 'clothingDone');
assert.deepEqual(p.clothes, outfit);
assert.equal(p.cash, 0);
assert.deepEqual(p.owned, ['pistol']);
assert.equal(command(w, p, order), 'ok');
assert.equal(command(w, p, clothingOrder(initial).slice(0, 18)), 'clothingDone');
assert.deepEqual(p.clothes, { ...initial, ...accessories });
assert.equal(command(w, p, clothingOrder(look)), 'clothingDone');
assert.equal(command(w, p, order), 'clothingDone');
assert.equal(p.cash, 0);

// The old garage offer and the shop share a single purchase in either direction.
enter(p, garage(p));
p.cash = 300;
assert.equal(command(w, p, 'outfit'), 'ok');
assert.equal(p.cash, 0);
assert.deepEqual(p.clothes, { ...outfit, top: redJacket });
enter(p, clothingStore);
assert.equal(command(w, p, clothingOrder(look)), 'clothingDone');
assert.equal(command(w, p, clothingOrder({ ...initial, top: redJacket })), 'clothingDone');
assert.equal(p.cash, 0);
enter(friend, clothingStore);
friend.cash = 600;
assert.equal(command(w, friend, clothingOrder({ ...initial, top: redJacket })), 'clothingDone');
assert(friend.owned.includes('outfit'));
enter(friend, garage(friend));
assert.equal(command(w, friend, 'outfit'), 'busy');
assert.equal(friend.cash, 300);
delete friend.clothes;
delete friend.wardrobe;
const old = join(w, 'old', 'Leo');
delete old.clothes.backpack;
delete old.clothes.shoes;
delete old.wardrobe.backpack;
delete old.wardrobe.shoes;

for (const [part, catalog] of Object.entries(garments)) {
  assert(Object.keys(catalog).length <= 10);
  for (const body of ['m', 'f']) assert(rack(body, part).every((style) => style in catalog && fits(body, style)));
  for (const [style, price] of Object.entries(catalog)) {
    assert.equal(strings['garment-' + style].filter(Boolean).length, 3);
    // Some pieces are cut for one body only.
    p.hair = { ...p.hair, me: fits('m', style) ? 'm2000' : 'f2000' };
    p.clothes = structuredClone(initial);
    for (const [key, color] of Object.entries(accessoryColors)) {
      assert.equal(strings[key].filter(Boolean).length, 3);
      const choice = { ...initial, [part]: { style, color: uncolored(style) ? '#ffffff' : color } };
      const owned = p.wardrobe[part].some((piece) => piece.style === style && piece.color === choice[part].color);
      const order = clothingOrder(choice);
      assert.equal(order.length, 39);
      p.cash = 1000;
      assert(['clothingDone', 'ok'].includes(command(w, p, order)));
      assert.deepEqual(p.clothes, choice);
      assert.equal(p.cash, 1000 - (owned ? 0 : price));
    }
  }
}
// A dress stays in the wardrobe when the body changes, and is not worn by the other one.
enter(friend, clothingStore);
friend.cash = 1000;
friend.owned = [];
friend.clothes = { ...structuredClone(initial) };
friend.wardrobe = Object.fromEntries(Object.entries(initial).map(([part, piece]) => [part, [{ ...piece }]]));
const gown = { ...initial, top: { style: 'dress', color: '#a93635' }, shoes: { style: 'flats', color: '#171a21' } };
friend.hair = { ...friend.hair, me: 'm2000' };
assert.equal(command(w, friend, clothingOrder(gown)), 'busy');
assert.equal(friend.cash, 1000);
assert.equal(command(w, friend, lookOrder({ me: 'f2000' }, false)), 'lookDone');
assert.equal(command(w, friend, clothingOrder(gown)), 'clothingDone');
assert.equal(friend.cash, 1000 - garments.top.dress - garments.shoes.flats);
assert.equal(command(w, friend, lookOrder({ me: 'm2000' }, false)), 'lookDone');
assert.deepEqual(friend.clothes, initial);
assert.equal(friend.wardrobe.top.length, 2);
assert.equal(command(w, friend, clothingOrder(gown)), 'busy');
// A save edited to wear it anyway falls back as well.
friend.clothes = structuredClone(gown);
const mixed = structuredClone(w);
restoreCrowd(mixed);
assert.deepEqual(mixed.players.guest.clothes, initial);
assert(mixed.players.guest.wardrobe.top.some(({ style }) => style === 'dress'));
assert.equal(command(w, friend, lookOrder({ me: 'f2000' }, false)), 'lookDone');
assert.equal(command(w, friend, clothingOrder(gown)), 'ok');
friend.clothes = { ...structuredClone(initial), top: { ...redJacket } };
friend.owned = ['outfit'];
friend.wardrobe.top = [{ ...initial.top }, { ...redJacket }];
delete friend.clothes;
delete friend.wardrobe;
const saved = structuredClone(w);
restoreCrowd(saved);
restoreCrowd(saved);
assert.deepEqual(join(saved, 'local', 'Lua').clothes, p.clothes);
assert.deepEqual(saved.players.local.wardrobe, p.wardrobe);
assert.deepEqual(saved.players.guest.clothes, { ...initial, top: redJacket });
assert.deepEqual(saved.players.old.clothes, initial);

// Swimwear and bare feet
{
  const swimmer = join(w, 'swimmer', 'Rio');
  enter(swimmer, clothingStore);
  swimmer.cash = 1000;
  swimmer.hair = { ...swimmer.hair, me: 'm2000' };
  const dressed = structuredClone(swimmer.clothes);
  const boots = { style: 'boots', color: '#171a21' };
  assert.equal(command(w, swimmer, clothingOrder({ ...dressed, shoes: boots })), 'clothingDone');
  // Going barefoot costs nothing, anywhere, with any clothes.
  const cash = swimmer.cash;
  enter(swimmer, { x: clothingStore.x, z: 12 });
  assert.equal(command(w, swimmer, clothingOrder(tryOn(swimmer, swimmer.clothes, 'shoes', { style: 'bare', color: '#a93635' }))), 'dressed');
  assert.deepEqual(swimmer.clothes.shoes, { style: 'bare', color: '#ffffff' });
  assert.equal(swimmer.wardrobe.shoes.filter(({ style }) => style === 'bare').length, 1);
  assert.equal(command(w, swimmer, clothingOrder(tryOn(swimmer, swimmer.clothes, 'shoes', boots))), 'dressed');
  assert.equal(swimmer.cash, cash);
  // Trunks have to be bought first, and one body cannot wear what is cut for the other.
  const trunks = tryOn(swimmer, swimmer.clothes, 'swim', { style: 'trunks', color: '#2264d1' });
  assert.equal(trunks.shoes.style, 'bare');
  assert.deepEqual(trunks.top, swimmer.clothes.top);
  assert.equal(command(w, swimmer, clothingOrder(trunks)), 'busy');
  enter(swimmer, clothingStore);
  assert.equal(command(w, swimmer, clothingOrder({ ...trunks, swim: { style: 'bikini', color: '#2264d1' } })), 'busy');
  assert.equal(command(w, swimmer, clothingOrder(trunks)), 'clothingDone');
  assert.equal(swimmer.cash, cash - garments.swim.trunks);
  assert(bathing(swimmer.clothes));
  // Back in the clothes and the boots, and to the beach again, out in the street
  enter(swimmer, { x: clothingStore.x, z: 12 });
  const land = tryOn(swimmer, swimmer.clothes, 'swim', { style: 'none', color: '#ffffff' });
  assert.deepEqual(land, { ...dressed, shoes: boots });
  assert.deepEqual(tryOn(swimmer, swimmer.clothes, 'top', swimmer.clothes.top), land);
  assert.equal(command(w, swimmer, clothingOrder(land)), 'dressed');
  assert.equal(command(w, swimmer, clothingOrder(trunks)), 'dressed');
  // Shoes and a backpack go with swimwear.
  assert(bathing(tryOn(swimmer, swimmer.clothes, 'shoes', boots)));
  // An order from before swimwear leaves it on.
  assert.equal(command(w, swimmer, clothingOrder({ ...trunks, shoes: boots }).slice(0, 32)), 'dressed');
  assert(bathing(swimmer.clothes));
  // Nobody is left in trunks that do not fit the new body.
  enter(swimmer, barber);
  swimmer.cash = 1000;
  assert.equal(command(w, swimmer, lookOrder({ me: 'f2000' }, false)), 'lookDone');
  assert(!bathing(swimmer.clothes));
  enter(swimmer, clothingStore);
  assert.equal(command(w, swimmer, clothingOrder(trunks)), 'busy');
  for (const style of ['bikini', 'onepiece'])
    assert.equal(command(w, swimmer, clothingOrder(tryOn(swimmer, swimmer.clothes, 'swim', { style, color: '#ef622c' }))), 'clothingDone');
  // A save edited to wear trunks anyway, and one from before any of this
  swimmer.clothes = { ...swimmer.clothes, swim: { style: 'trunks', color: '#2264d1' } };
  const edited = structuredClone(w);
  restoreCrowd(edited);
  assert(!bathing(edited.players.swimmer.clothes));
  assert.equal(edited.players.swimmer.wardrobe.swim.length, 4);
  delete swimmer.clothes.swim;
  delete swimmer.wardrobe.swim;
  swimmer.wardrobe.shoes = [boots];
  const older = structuredClone(w);
  restoreCrowd(older);
  assert.deepEqual(older.players.swimmer.clothes.swim, { style: 'none', color: '#ffffff' });
  assert(older.players.swimmer.wardrobe.shoes.some(({ style }) => style === 'bare'));
  // A room server from before them gets the orders it knows.
  assert.equal(clothingOrder(tryOn(swimmer, swimmer.clothes, 'top', redJacket)).length, 32);
}
console.log('PASS clothing store, all clothing, backpacks, footwear and colors, transactional pricing, wardrobe and legacy jacket');
