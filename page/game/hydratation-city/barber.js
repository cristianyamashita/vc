import { validCharacter } from './character.js';

// Keep style IDs within six letters so even a custom dye fits in a room action.
export const hairStyles = [
  'crop', 'buzz', 'crew', 'fade', 'part', 'quiff',
  'fringe', 'slick', 'waves', 'curls', 'afro', 'long',
];
export const hairPrices = { style: 50, color: 80 };
export const hairColors = {
  espresso: '#251c1a', black: '#10131c', chestnut: '#73402e', copper: '#c45a2d',
  honey: '#edb965', platinum: '#f2e9d1', ash: '#9da6b6',
  red: '#dc2441', pink: '#ff70af', violet: '#9755eb', blue: '#3271ea',
  teal: '#00aca2', mint: '#72e8ac', white: '#ffffff',
};
// Old saves keep their dye and get the nearest current cut at no charge.
const priorCuts = { hawk: 'fade', bob: 'fringe', bun: 'slick', pony: 'long', braids: 'curls' };
export function hairSettings(hair) {
  const style = typeof hair?.style === 'string' ? hair.style : 'crop';
  return {
    style: hairStyles.includes(style) ? style : Object.hasOwn(priorCuts, style) ? priorCuts[style] : 'crop',
    color: typeof hair?.color === 'string' && /^#[a-f\d]{6}$/i.test(hair.color)
      ? hair.color.toLowerCase() : hairColors.espresso,
    ...(validCharacter(hair?.me) && { me: hair.me }),
  };
}
export const hairCost = (current, next) =>
  (current.style === next.style ? 0 : hairPrices.style) + (current.color === next.color ? 0 : hairPrices.color);
export const hairOrder = ({ style, color }) => 'hair:' + style + ':' + color.slice(1);

export function styleHair(p, key) {
  const match = /^hair:([a-z]{1,6}):([a-f\d]{6})$/.exec(key);
  if (!match || !hairStyles.includes(match[1])) return 'busy';
  const hair = { style: match[1], color: '#' + match[2] };
  const cost = hairCost(p.hair, hair);
  if (!cost) return 'ok';
  if (p.cash < cost) return 'poor';
  p.cash -= cost;
  p.hair = { ...p.hair, ...hair };
  return 'hairDone';
}

// Body and hair share one order, so a checkout is paid once or not at all.
export const lookOrder = ({ me, style, color }, hair = true) =>
  'me:' + me + (hair ? hairStyles.indexOf(style).toString(36) + color.slice(1) : '');
// Changing the body is free. So is the first hairstyle, which belongs to
// creating the character. Later cuts are paid for inside the barbershop.
export const firstVisit = (p) => !p.hair.me;
export function shapeLook(p, key, atBarber) {
  const match = /^me:([mf]\d{4})(?:([\da-z])([\da-f]{6}))?$/.exec(key);
  if (!match || !validCharacter(match[1])) return 'busy';
  const [, me, cut, dye] = match;
  const hair = cut ? { style: hairStyles[parseInt(cut, 36)], color: '#' + dye } : p.hair;
  if (!hair.style) return 'busy';
  const cost = hairCost(p.hair, hair);
  if (cost && !firstVisit(p)) {
    if (!atBarber) return 'busy';
    if (p.cash < cost) return 'poor';
    p.cash -= cost;
  }
  p.hair = { style: hair.style, color: hair.color, me };
  return 'lookDone';
}
