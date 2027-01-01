import { bodyOf } from './character.js';

// Keep the order stable. Each style uses one digit in a room action, so ten is the most.
export const garments = {
  top: { tee: 60, tank: 45, polo: 95, shirt: 150, hoodie: 180, jacket: 300, blazer: 340, blouse: 110, knit: 130, dress: 220 },
  bottom: { jeans: 120, cargo: 160, slacks: 140, joggers: 110, bermuda: 70, shorts: 55, legging: 70, skirt: 95, pleats: 105 },
  backpack: { classic: 90, sport: 120, urban: 150, sling: 80, trek: 220, tactical: 260 },
  shoes: { casual: 75, runner: 140, high: 125, boots: 190, oxford: 160, loafer: 110, flats: 90, mary: 130, bare: 0 },
  // Worn in place of top and bottom, which wait below it.
  swim: { none: 0, trunks: 65, bikini: 80, onepiece: 95 },
};
// The shop shows a different selection to each body.
const racks = {
  m: {
    top: ['tee', 'tank', 'polo', 'shirt', 'hoodie', 'jacket', 'blazer'],
    bottom: ['jeans', 'cargo', 'slacks', 'joggers', 'bermuda', 'shorts'],
    shoes: ['casual', 'runner', 'high', 'boots', 'oxford', 'loafer', 'bare'],
    swim: ['none', 'trunks'],
  },
  f: {
    top: ['tee', 'tank', 'blouse', 'knit', 'hoodie', 'jacket', 'blazer', 'dress'],
    bottom: ['jeans', 'legging', 'skirt', 'pleats', 'slacks', 'joggers', 'shorts'],
    shoes: ['casual', 'runner', 'high', 'boots', 'loafer', 'flats', 'mary', 'bare'],
    swim: ['none', 'bikini', 'onepiece'],
  },
};
export const rack = (body, part) => racks[body][part] ?? Object.keys(garments[part]);
// Some pieces are only cut for the second body, which can wear all but the trunks.
const womens = ['blouse', 'knit', 'dress', 'legging', 'skirt', 'pleats', 'flats', 'mary', 'bikini', 'onepiece'];
export const fits = (body, style) => body === 'f' ? style !== 'trunks' : !womens.includes(style);
// Bare feet and no swimwear are free, always at hand and have no color of their own.
export const uncolored = (style) => style === 'bare' || style === 'none';
const plain = ({ style, color }) => ({ style, color: uncolored(style) ? '#ffffff' : color });
const barefoot = plain({ style: 'bare' });
export const dry = plain({ style: 'none' });
export const bathing = (clothes) => (clothes?.swim?.style ?? 'none') !== 'none';
export const fabrics = {
  white: '#ffffff', linen: '#c4c5b7', sand: '#cf9a62', yellow: '#ffc043',
  orange: '#ef622c', red: '#a93635', pink: '#f778ac', violet: '#9755eb',
  teal: '#009c95', green: '#376048', blue: '#2264d1', denim: '#334761',
  ash: '#8292a2', black: '#171a21',
};
export const accessoryColors = { ...fabrics, canvasBrown: '#806548', charcoal: '#333439' };
const starter = {
  top: { style: 'tee', color: fabrics.linen },
  bottom: { style: 'jeans', color: fabrics.denim },
  backpack: { style: 'classic', color: accessoryColors.canvasBrown },
  shoes: { style: 'casual', color: accessoryColors.charcoal },
  swim: dry,
};
export const redJacket = { style: 'jacket', color: fabrics.red };
const parts = Object.keys(garments);
// What can be left out of sight on the back. Everything stays at hand all the same.
const onBack = ['pack', 'board'];
export const hides = (clothes, item) => !!clothes?.hidden?.includes(item);
const hiding = (clothes) => onBack.map((item) => +hides(clothes, item)).join('');
const same = (a, b) => a.style === b.style && a.color === b.color;
function keep(p, part, piece) {
  if (!p.wardrobe[part].some((item) => same(item, piece))) p.wardrobe[part].push({ style: piece.style, color: piece.color });
  // Only the player has the offer of the garage, which this jacket closes.
  if (same(piece, redJacket) && p.owned && !p.owned.includes('outfit')) p.owned.push('outfit');
}

// `first` is what somebody wore before their first purchase.
export function restoreClothes(p, first = starter) {
  const wardrobe = p.wardrobe;
  const jacket = p.owned?.includes('outfit');
  p.wardrobe = {};
  const current = p.clothes;
  p.clothes = {};
  const hidden = Array.isArray(current?.hidden) ? current.hidden : first.hidden;
  if (hidden) p.clothes.hidden = onBack.filter((item) => hidden.includes(item));
  for (const part of parts) {
    p.wardrobe[part] = [];
    const known = (item) => typeof item?.style === 'string' && Object.hasOwn(garments[part], item.style)
      && typeof item.color === 'string' && /^#[a-f\d]{6}$/.test(item.color);
    const valid = (item) => known(item) && fits(bodyOf(p.hair), item.style);
    const basic = first[part] ?? starter[part];
    const initial = part === 'top' && jacket ? redJacket : basic;
    const { style, color } = plain(valid(current?.[part]) ? current[part] : initial);
    p.clothes[part] = { style, color };
    const saved = (Array.isArray(wardrobe?.[part]) ? wardrobe[part] : []).filter(known).map(plain);
    const always = (part === 'shoes' ? [barefoot, basic] : [basic]).filter((piece) => !saved.some((item) => same(item, piece)));
    for (const item of [...always, ...saved]) keep(p, part, item);
    if (part === 'top' && jacket) keep(p, part, redJacket);
    keep(p, part, p.clothes[part]);
  }
}

// A new body puts on the latest piece it owns that fits. Nothing leaves the wardrobe.
export function changeInto(p) {
  const body = bodyOf(p.hair);
  for (const part of parts)
    if (!fits(body, p.clothes[part].style)) p.clothes = { ...p.clothes, [part]: { ...p.wardrobe[part].findLast(({ style }) => fits(body, style)) } };
}

export function pieceCost(p, part, piece) {
  return p.wardrobe[part].some((item) => same(item, piece)) ? 0 : garments[part][piece.style];
}
// A room server from before swimwear sends none.
const worn = (clothes) => parts.filter((part) => clothes[part]);
export const clothingCost = (p, clothes) =>
  worn(clothes).reduce((sum, part) => sum + pieceCost(p, part, clothes[part]), 0);
// A single checkout covers every tab. Each piece uses a style digit and six RGB digits.
// The two digits at the end say what is hidden on the back. They only go along when
// `current` was different.
export const clothingOrder = (clothes, current = clothes) => 'kit:' + worn(clothes).map((part) => {
  const { style, color } = plain(clothes[part]);
  return Object.keys(garments[part]).indexOf(style) + color.slice(1);
}).join('') + (hiding(clothes) === hiding(current) ? '' : ':' + hiding(clothes));

// What somebody would wear after picking one piece. Swimwear takes the shoes off, and
// a shirt or trousers take the swimwear off. The shoes come back with the clothes.
export function tryOn(p, clothes, part, { style, color }) {
  const next = { ...clothes, [part]: { style, color } }, wet = bathing(clothes);
  if (part === 'swim' && !wet && style !== 'none') next.shoes = { ...barefoot };
  if (clothes.swim && (part === 'top' || part === 'bottom')) next.swim = { ...dry };
  if (wet && !bathing(next) && clothes.shoes.style === 'bare') {
    const shoes = [...p.wardrobe.shoes, p.clothes.shoes].findLast((item) => item.style !== 'bare' && fits(bodyOf(p.hair), item.style));
    next.shoes = { ...shoes ?? barefoot };
  }
  return next;
}

// Outside the shop the same order only puts on what is already paid for. `wearer` is
// who the clothes are for and `p` pays: the player, or somebody with them.
export function buyClothes(p, key, shop = true, wearer = p) {
  const back = /:([01]{2})$/.exec(key)?.[1];
  if (back) key = key.slice(0, -3);
  // Earlier clients sent tops and bottoms only, and later ones no swimwear. Keep the
  // other pieces as they are.
  if (![18, 32, 39].includes(key.length) || !/^kit:(?:\d[a-f\d]{6})+$/.test(key)) return 'busy';
  const next = { ...wearer.clothes };
  for (let i = 0, offset = 4; offset < key.length; i++, offset += 7) {
    const part = parts[i];
    const style = Object.keys(garments[part])[key[offset]];
    if (!style || !fits(bodyOf(wearer.hair), style)) return 'busy';
    next[part] = plain({ style, color: '#' + key.slice(offset + 1, offset + 7) });
  }
  if (back) next.hidden = onBack.filter((_, i) => back[i] === '1');
  if (shop) return dress(p, next, wearer);
  if (clothingCost(wearer, next)) return 'busy';
  const result = dress(p, next, wearer);
  return result === 'clothingDone' ? 'dressed' : result;
}

export function buyRedJacket(p) {
  return dress(p, { ...p.clothes, top: { ...redJacket } }, p);
}

function dress(p, next, wearer) {
  if (hiding(wearer.clothes) === hiding(next) && parts.every((part) => same(wearer.clothes[part], next[part]))) return 'ok';
  const cost = clothingCost(wearer, next);
  if (p.cash < cost) return 'poor';
  p.cash -= cost;
  for (const part of parts) keep(wearer, part, next[part]);
  // Whoever goes barefoot finds the last pair at the end of the shelf.
  const shelf = wearer.wardrobe.shoes, last = wearer.clothes.shoes;
  if (next.shoes.style === 'bare' && last.style !== 'bare')
    wearer.wardrobe.shoes = [...shelf.filter((item) => !same(item, last)), last];
  wearer.clothes = next;
  return 'clothingDone';
}
