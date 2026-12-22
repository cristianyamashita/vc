// Keep the order stable. Each style uses one digit in a room action.
export const garments = {
  top: { tee: 60, tank: 45, polo: 95, shirt: 150, hoodie: 180, jacket: 300 },
  bottom: { jeans: 120, cargo: 160, slacks: 140, joggers: 110, bermuda: 70, shorts: 55 },
  backpack: { classic: 90, sport: 120, urban: 150, sling: 80, trek: 220, tactical: 260 },
  shoes: { casual: 75, runner: 140, high: 125, boots: 190, oxford: 160, loafer: 110 },
};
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
    const valid = (item) => typeof item?.style === 'string' && Object.hasOwn(garments[part], item.style)
      && typeof item.color === 'string' && /^#[a-f\d]{6}$/.test(item.color);
    const initial = part === 'top' && jacket ? redJacket : starter[part];
    const { style, color } = valid(current?.[part]) ? current[part] : initial;
    p.clothes[part] = { style, color };
    keep(p, part, starter[part]);
    if (Array.isArray(wardrobe?.[part]))
      for (const item of wardrobe[part]) if (valid(item)) keep(p, part, item);
    if (part === 'top' && jacket) keep(p, part, redJacket);
    keep(p, part, p.clothes[part]);
  }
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
    if (!style) return 'busy';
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
