// Who goes along with a player, and what they wear. `tutor.js` moves them, on one
// screen only. What was bought for them belongs to the player who paid, in `p.noa`
// and `p.leo`, so it is saved with the solo game. No DOM and no Three.js here.
import { bodyOf, validCharacter } from './character.js';
import { hairSettings, styleHair } from './barber.js';
import { buyClothes, dry, restoreClothes } from './clothing.js';

// Two people to choose from. The names appear only here, with their reading in
// Japanese. The look follows the same format as a player's.
const outfit = (top, bottom, shoes) => ({
  top: { style: top, color: '#009c95' },
  bottom: { style: bottom, color: '#334761' },
  backpack: { style: 'sling', color: '#ffc043' },
  shoes: { style: shoes, color: '#ffffff' },
  swim: dry,
  // Theirs is the board they ride beside the player. It shows on the back on request.
  hidden: ['board'],
});
export const tutors = {
  noa: { name: 'Noa', ja: 'ノア', hair: { me: 'f3000', style: 'pony', color: '#73402e' }, clothes: outfit('hoodie', 'jeans', 'runner') },
  leo: { name: 'Leo', pt: 'Léo', ja: 'レオ', hair: { me: 'm5010', style: 'curls', color: '#251c1a' }, clothes: outfit('hoodie', 'cargo', 'runner') },
};

// Old saves without a character code use the default male player.
export const partnerOf = (player) => bodyOf(player?.hair) === 'f' ? 'leo' : 'noa';

// The outfit they came in is always in the wardrobe.
function repaired(who, record) {
  const { hair, clothes } = tutors[who], look = structuredClone({ clothes, ...record });
  const me = look.hair?.me;
  look.hair = hairSettings({ ...hair, ...look.hair, me: validCharacter(me) && me[0] === hair.me[0] ? me : hair.me });
  if (who === 'noa' && [0, 1, 2, 3].includes(record?.hair?.bust)) look.hair.bust = record.hair.bust;
  restoreClothes(look, clothes);
  return look;
}
const untouched = Object.fromEntries(Object.keys(tutors).map((who) => [who, repaired(who)]));

// What somebody has: `hair`, `clothes` and `wardrobe`, as in a player. Only to be read.
export const partnerLook = (p, who) => (p?.[who]?.wardrobe ? p[who] : untouched[who]);
export function restorePartners(p) {
  for (const who of Object.keys(tutors)) if (p[who]?.wardrobe) p[who] = repaired(who, p[who]);
}

// An order for them is the one of the player with a name in front: `noa.kit:…`,
// `noa.hair:…`. The player pays, and the same counters serve it.
const orders = RegExp(`^(${Object.keys(tutors).join('|')})\\.((?:kit|hair|me):.+)$`);
export const partnerOrder = (key) => orders.exec(key)?.slice(1);
export function servePartner(p, [who, key], place) {
  const { hair, clothes, wardrobe } = structuredClone(partnerLook(p, who)), look = { hair, clothes, wardrobe };
  if (key.startsWith('me:')) {
    const match = /^me:([^:]+)(?::([0-3]))?$/.exec(key);
    if (!match || (match[2] !== undefined && who !== 'noa')) return 'busy';
    const [, me, bust] = match;
    if (!validCharacter(me) || me[0] !== tutors[who].hair.me[0]) return 'busy';
    // Older physique-only orders for Noa cannot change her face.
    if (who === 'noa' && bust === undefined && me.slice(0, 5) !== hair.me.slice(0, 5)) return 'busy';
    hair.me = me;
    if (bust !== undefined) hair.bust = +bust;
    p[who] = { ...p[who], ...look };
    return 'lookDone';
  }
  const result = key.startsWith('kit:') ? buyClothes(p, key, place === 'clothingStore', look)
    : place === 'barber' ? styleHair(p, key, look) : 'busy';
  if (['clothingDone', 'dressed', 'hairDone'].includes(result)) p[who] = { ...p[who], ...look };
  return result;
}
