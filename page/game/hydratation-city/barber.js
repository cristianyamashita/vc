import { bodyOf, validCharacter } from './character.js';
import { changeInto } from './clothing.js';

// Keep style IDs within six letters so even a custom dye fits in a room action.
// The order is part of a saved look order. New styles go to the end.
export const hairStyles = [
  'crop', 'buzz', 'crew', 'fade', 'part', 'quiff',
  'fringe', 'slick', 'waves', 'curls', 'afro', 'long',
  'buns', 'pony', 'bob', 'wavy', 'bangs', 'bun', 'braids', 'pixie',
];
// What the barber offers to each body.
export const cutsFor = {
  m: hairStyles.slice(0, 12),
  f: ['long', 'pony', 'bob', 'wavy', 'bangs', 'bun', 'buns', 'braids', 'pixie', 'curls', 'afro', 'buzz'],
};
// The second body also keeps a cut chosen before it had its own.
export const wearsCut = (body, style) => (body === 'f' ? hairStyles : cutsFor.m).includes(style);
export const hairPrices = { style: 50, color: 80 };
export const hairColors = {
  espresso: '#251c1a', black: '#10131c', chestnut: '#73402e', copper: '#c45a2d',
  honey: '#edb965', platinum: '#f2e9d1', ash: '#9da6b6',
  red: '#dc2441', pink: '#ff70af', violet: '#9755eb', blue: '#3271ea',
  teal: '#00aca2', mint: '#72e8ac', white: '#ffffff',
};
// The nearest cut on the other body. Old saves, from before there were two
// bodies, also keep their dye and get theirs at no charge.
const nearest = {
  m: { hawk: 'fade', bob: 'fringe', bun: 'slick', pony: 'long', braids: 'curls', buns: 'curls', wavy: 'waves', bangs: 'long', pixie: 'crop' },
  f: { hawk: 'pixie', crop: 'pixie', crew: 'pixie', fade: 'pixie', part: 'bob', quiff: 'pixie', fringe: 'bob', slick: 'bun', waves: 'wavy' },
};
const matching = (body, style) => Object.hasOwn(nearest[body], style) ? nearest[body][style] : 'crop';
export const cutOn = (body, style) => cutsFor[body].includes(style) ? style : matching(body, style);
export function hairSettings(hair) {
  const style = typeof hair?.style === 'string' ? hair.style : 'crop';
  const body = bodyOf(hair);
  return {
    style: wearsCut(body, style) ? style : matching(body, style),
    color: typeof hair?.color === 'string' && /^#[a-f\d]{6}$/i.test(hair.color)
      ? hair.color.toLowerCase() : hairColors.espresso,
    ...(validCharacter(hair?.me) && { me: hair.me }),
  };
}
export const hairCost = (current, next) =>
  (current.style === next.style ? 0 : hairPrices.style) + (current.color === next.color ? 0 : hairPrices.color);
// A new body brings the nearest cut along for free.
export const lookCost = (current, next) => hairCost(
  next.me && bodyOf(next) !== bodyOf(current) ? { ...current, style: cutOn(bodyOf(next), current.style) } : current, next);
export const hairOrder = ({ style, color }) => 'hair:' + style + ':' + color.slice(1);

// `wearer` sits in the chair and `p` pays: the player, or somebody with them.
export function styleHair(p, key, wearer = p) {
  const match = /^hair:([a-z]{1,6}):([a-f\d]{6})$/.exec(key);
  if (!match || !wearsCut(bodyOf(wearer.hair), match[1])) return 'busy';
  const hair = { style: match[1], color: '#' + match[2] };
  const cost = hairCost(wearer.hair, hair);
  if (!cost) return 'ok';
  if (p.cash < cost) return 'poor';
  p.cash -= cost;
  wearer.hair = { ...wearer.hair, ...hair };
  return 'hairDone';
}

// Body and hair share one order, so a checkout is paid once or not at all.
export const lookOrder = ({ me, style, color }, hair = true) =>
  'me:' + me + (hair ? hairStyles.indexOf(style).toString(36) + color.slice(1) : '');
// Changing the body is free. So is the first hairstyle, which belongs to
// creating the character. Later cuts are paid for inside the barbershop.
export const firstVisit = (p) => !p.hair.me;
export function shapeLook(p, key, atBarber) {
  const match = /^me:([mf]\d{4}(?:[bh][0-9a-v]{2})?)(?:([\da-z])([\da-f]{6}))?$/.exec(key);
  if (!match || !validCharacter(match[1])) return 'busy';
  const [, me, cut, dye] = match;
  const body = me[0];
  const hair = cut ? { me, style: hairStyles[parseInt(cut, 36)], color: '#' + dye }
    : { ...p.hair, me, style: body === bodyOf(p.hair) ? p.hair.style : cutOn(body, p.hair.style) };
  if (!wearsCut(body, hair.style)) return 'busy';
  const cost = lookCost(p.hair, hair);
  if (cost && !firstVisit(p)) {
    if (!atBarber) return 'busy';
    if (p.cash < cost) return 'poor';
    p.cash -= cost;
  }
  p.hair = { style: hair.style, color: hair.color, me };
  changeInto(p);
  return 'lookDone';
}
