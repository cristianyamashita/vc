import { bodyOf } from './character.js';

// Keep the order stable. Each style uses one digit in a room action, so ten is the most.
export const garments = {
  top: { tee: 60, tank: 45, polo: 95, shirt: 150, hoodie: 180, jacket: 300, blazer: 340, blouse: 110, knit: 130, dress: 220 },
  bottom: { jeans: 120, cargo: 160, slacks: 140, joggers: 110, bermuda: 70, shorts: 55, legging: 70, skirt: 95, pleats: 105 },
  backpack: { classic: 90, sport: 120, urban: 150, sling: 80, trek: 220, tactical: 260 },
  shoes: { casual: 75, runner: 140, high: 125, boots: 190, oxford: 160, loafer: 110, flats: 90, mary: 130 },
};
// The shop shows a different selection to each body.
const racks = {
  m: {
    top: ['tee', 'tank', 'polo', 'shirt', 'hoodie', 'jacket', 'blazer'],
    bottom: ['jeans', 'cargo', 'slacks', 'joggers', 'bermuda', 'shorts'],
    shoes: ['casual', 'runner', 'high', 'boots', 'oxford', 'loafer'],
  },
  f: {
    top: ['tee', 'tank', 'blouse', 'knit', 'hoodie', 'jacket', 'blazer', 'dress'],
    bottom: ['jeans', 'legging', 'skirt', 'pleats', 'slacks', 'joggers', 'shorts'],
    shoes: ['casual', 'runner', 'high', 'boots', 'loafer', 'flats', 'mary'],
  },
};
export const rack = (body, part) => racks[body][part] ?? Object.keys(garments[part]);
// Some pieces are only cut for the second body, which can wear all of them.
const womens = ['blouse', 'knit', 'dress', 'legging', 'skirt', 'pleats', 'flats', 'mary'];
export const fits = (body, style) => body === 'f' || !womens.includes(style);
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
};
export const redJacket = { style: 'jacket', color: fabrics.red };
const parts = Object.keys(garments);
const same = (a, b) => a.style === b.style && a.color === b.color;
function keep(p, part, piece) {
  if (!p.wardrobe[part].some((item) => same(item, piece))) p.wardrobe[part].push({ style: piece.style, color: piece.color });
  if (same(piece, redJacket) && !p.owned.includes('outfit')) p.owned.push('outfit');
}

export function restoreClothes(p) {
  const wardrobe = p.wardrobe;
  const jacket = p.owned.includes('outfit');
  p.wardrobe = {};
  const current = p.clothes;
  p.clothes = {};
  for (const part of parts) {
    p.wardrobe[part] = [];
    const known = (item) => typeof item?.style === 'string' && Object.hasOwn(garments[part], item.style)
      && typeof item.color === 'string' && /^#[a-f\d]{6}$/.test(item.color);
    const valid = (item) => known(item) && fits(bodyOf(p.hair), item.style);
    const initial = part === 'top' && jacket ? redJacket : starter[part];
    const { style, color } = valid(current?.[part]) ? current[part] : initial;
    p.clothes[part] = { style, color };
    keep(p, part, starter[part]);
    if (Array.isArray(wardrobe?.[part]))
      for (const item of wardrobe[part]) if (known(item)) keep(p, part, item);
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
export const clothingCost = (p, clothes) =>
  parts.reduce((sum, part) => sum + pieceCost(p, part, clothes[part]), 0);
// A single checkout covers every tab. Each piece uses a style digit and six RGB digits.
export const clothingOrder = (clothes) => 'kit:' + parts.map((part) => {
  const { style, color } = clothes[part];
  return Object.keys(garments[part]).indexOf(style) + color.slice(1);
}).join('');

export function buyClothes(p, key) {
  // Earlier clients sent tops and bottoms only. Keep their other pieces equipped.
  if ((key.length !== 18 && key.length !== 32) || !/^kit:(?:\d[a-f\d]{6})+$/.test(key)) return 'busy';
  const next = { ...p.clothes };
  for (let i = 0, offset = 4; offset < key.length; i++, offset += 7) {
    const part = parts[i];
    const style = Object.keys(garments[part])[key[offset]];
    if (!style || !fits(bodyOf(p.hair), style)) return 'busy';
    next[part] = { style, color: '#' + key.slice(offset + 1, offset + 7) };
  }
  return dress(p, next);
}

export function buyRedJacket(p) {
  return dress(p, { ...p.clothes, top: { ...redJacket } });
}

function dress(p, next) {
  if (parts.every((part) => same(p.clothes[part], next[part]))) return 'ok';
  const cost = clothingCost(p, next);
  if (p.cash < cost) return 'poor';
  p.cash -= cost;
  for (const part of parts) keep(p, part, next[part]);
  p.clothes = next;
  return 'clothingDone';
}
