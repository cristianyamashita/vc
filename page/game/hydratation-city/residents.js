// Who a person is and what they wear, from a stable id. Every choice repeats
// on each visit, on every client and in both levels of detail.
import { dyed, eyeShift, hasPiece } from './people.js';
import { bathing, fits } from './clothing.js';
import { faceShapes, readCharacter, sexOf, skinTones } from './character.js';

const { floor, sin } = Math;
const dice = (id, n) => {
  const x = sin(id * 127.1 + n * 311.7 + 17.3) * 43758.5453;
  return x - floor(x);
};
const pick = (list, id, n) => list[floor(dice(id, n) * list.length)];

const tones = [0xe9bb99, 0xd9a17b, 0xe3ae89, 0xc18760, 0x9c6643, 0x784a30, 0x573525];
const coats = [0x963b31, 0x34445e, 0x314b41, 0xab7654, 0x4c4160, 0xc58a2f, 0x343443, 0xc3ab8e, 0x4f6175, 0x822e32,
  0x294755, 0x3b3b49, 0xdcd7c8, 0xe8e6df, 0x6e7f62, 0xb9654a, 0x87a5b8, 0x1f2430];
const suits = [0x2b3040, 0x3a3a40, 0x4a4038, 0x1f2530, 0x56606b, 0x6b5a47];
const denims = [0x334761, 0x25344c, 0x4d6784, 0x1f2632, 0x6b7f94];
const chinos = [0x8a7656, 0x4a4b3a, 0x2c2f38, 0x6d6a62, 0x3b3128, 0xa8926d];
const leathers = [0x2a211d, 0x4b3324, 0x1c1c20, 0x7a4f30];
const sneakers = [0xe9e6de, 0x2b2e36, 0x8f2f2c, 0x2f4a6b, 0xb9b4a6];
const natural = [0x1b1513, 0x2c1e18, 0x3a261b, 0x5a3a26, 0x14131a, 0x7d5431, 0xa87a45, 0x6b2f1c];
const cuts = {
  m: ['crop', 'crop', 'buzz', 'crew', 'fade', 'part', 'part', 'quiff', 'slick', 'waves', 'curls', 'afro'],
  f: ['long', 'long', 'pony', 'pony', 'bob', 'bob', 'wavy', 'wavy', 'bangs', 'bun', 'buns', 'braids', 'braids', 'pixie', 'curls', 'afro'],
};
const each = (counts) => Object.entries(counts).flatMap(([style, n]) => Array(n).fill(style));
const tops = {
  m: each({ tee: 3, polo: 2, shirt: 4, hoodie: 3, jacket: 3, blazer: 3, tank: 1 }),
  f: each({ tee: 3, tank: 1, polo: 1, blouse: 3, shirt: 2, knit: 3, hoodie: 2, jacket: 2, blazer: 3, dress: 4 }),
};
const lowers = each({ jeans: 6, legging: 3, skirt: 4, pleats: 3, slacks: 3, joggers: 2 });
// A saved copy of the pack may be older than these pieces.
const spares = {
  pony: 'long', bob: 'waves', wavy: 'long', bangs: 'long', bun: 'buns', braids: 'curls', pixie: 'crop',
  blouse: 'shirt', knit: 'hoodie', dress: 'polo', legging: 'joggers', skirt: 'bermuda', pleats: 'bermuda',
};
const worn = (sex, part, style) => spares[style] && !hasPiece(sex + '.' + part + '.' + style) ? spares[style] : style;

export const longSleeved = (style) => ['shirt', 'hoodie', 'jacket', 'blazer', 'knit'].includes(style);
export const bareLegged = (top, bottom) => top === 'dress' ? bottom !== 'legging' : ['bermuda', 'shorts', 'skirt', 'pleats'].includes(bottom);

function feminine(id) {
  const top = pick(tops.f, id, 3), roll = dice(id, 4);
  const light = ['tee', 'tank', 'polo'].includes(top);
  const bottom = top === 'dress' ? (roll < 0.25 ? 'legging' : 'jeans')
    : top === 'blazer' ? (roll < 0.4 ? 'slacks' : roll < 0.7 ? 'skirt' : 'jeans')
    : light && roll > 0.82 ? 'shorts' : pick(lowers, id, 25);
  const formal = top === 'blazer', bare = bareLegged(top, bottom);
  return {
    top: { style: top, color: formal ? pick(suits, id, 5) : pick(coats, id, 5) },
    bottom: { style: bottom, color: bottom === 'jeans' ? pick(denims, id, 6) : ['slacks', 'legging'].includes(bottom) ? pick(suits, id, 6) : pick(bare ? coats : chinos, id, 6) },
    shoes: formal || (bare && bottom !== 'shorts') ? { style: pick(['flats', 'flats', 'mary', formal ? 'loafer' : 'casual', 'boots'], id, 7), color: pick(leathers, id, 8) }
      : { style: pick(['casual', 'runner', 'high', 'casual', 'flats'], id, 7), color: pick(sneakers, id, 8) },
  };
}

function casual(id, sex) {
  if (sex === 'f') return feminine(id);
  const top = pick(tops.m, id, 3), roll = dice(id, 4);
  const light = ['tee', 'tank', 'polo'].includes(top);
  const bottom = top === 'blazer' ? (roll < 0.7 ? 'slacks' : 'jeans')
    : light && roll > 0.68 ? (roll > 0.86 ? 'shorts' : 'bermuda')
    : roll < 0.36 ? 'jeans' : roll < 0.5 ? 'slacks' : roll < 0.62 ? 'cargo' : 'joggers';
  const formal = top === 'blazer' || (top === 'shirt' && bottom === 'slacks');
  return {
    top: { style: top, color: top === 'blazer' ? pick(suits, id, 5) : pick(coats, id, 5) },
    bottom: { style: bottom, color: bottom === 'jeans' ? pick(denims, id, 6) : bottom === 'slacks' ? pick(suits, id, 6) : pick(chinos, id, 6) },
    shoes: formal ? { style: dice(id, 7) < 0.6 ? 'oxford' : 'loafer', color: pick(leathers, id, 8) }
      : { style: pick(['casual', 'runner', 'high', 'casual', 'boots'], id, 7), color: pick(sneakers, id, 8) },
  };
}

const rescue = ['responder', 'attendant', 'medic', 'worker'];
export function resident({ index, shirtColor, officer, pose, look, clothes, weapon }) {
  const player = !!clothes, id = player ? 13 : index;
  const uniform = !!shirtColor && !player;
  const self = player && look?.me ? readCharacter(look.me) : null;
  const sex = self ? self.body : player ? 'm' : sexOf(id);
  const wear = player ? clothes : casual(id, sex);
  let { top, bottom, shoes } = wear;
  if (uniform) {
    const crew = rescue.includes(pose);
    top = { style: officer || pose === 'unpacked' || pose === 'operator' ? 'shirt' : pose === 'aviator' ? 'jacket' : pose === 'suspect' ? 'hoodie' : crew || !pose ? 'polo' : 'tee', color: shirtColor };
    bottom = officer || crew ? { style: crew ? 'cargo' : 'slacks', color: 0x1f2938 } : { style: 'jeans', color: 0x334761 };
    shoes = { style: officer || crew ? 'boots' : 'casual', color: officer || crew ? 0x1c1d22 : 0x333439 };
  }
  shoes ??= { style: 'casual', color: 0x333439 };
  // Nobody goes to bed with shoes on.
  if (pose === 'sleep') shoes = { style: 'bare' };
  // Swimwear takes the place of the other clothes. An older pack does not have it.
  const swim = player && bathing(clothes) && fits(sex, clothes.swim.style) && hasPiece(sex + '.swim.' + clothes.swim.style) ? clothes.swim : null;
  const barefoot = shoes.style === 'bare' && hasPiece(sex + '.skin.feet');
  if (shoes.style === 'bare' && !barefoot) shoes = { style: 'flats', color: 0xc4a07c };
  top = { ...top, style: worn(sex, 'top', top.style) };
  bottom = { ...bottom, style: worn(sex, 'bottom', bottom.style) };
  const helmet = pose === 'helmet' || pose === 'aviator', marine = ['helm', 'crew', 'jet'].includes(pose);
  const skin = self ? skinTones[self.tone] : player ? 0xe2a47d : pick(tones, id, 2);
  const tone = dyed(skin);
  const dark = tone[0] < 0.4;
  const grey = !shirtColor && dice(id, 9) > 0.86;
  const shade = look?.color ?? (grey ? 0x9a9691 : pick(dark ? natural.slice(0, 5) : natural, id, 10));
  const hat = officer ? 'cap' : !shirtColor && sex === 'm' && dice(id, 11) < 0.2 ? pick(['beanie', 'cap'], id, 12) : '';
  const cut = hat || pose === 'worker' ? 'buzz' : worn(sex, 'hair', look?.style ?? pick(cuts[sex].filter((style) => dark || style !== 'afro'), id, 13));
  // Dye covers the scalp only. Eyebrows and beard keep a natural color.
  const brow = dyed(player || look ? 0x251c1a : shade, 0.7);
  const eye = self ? self.eyes : player ? 'brown' : dark ? 'brown' : pick(['brown', 'brown', 'hazel', 'green', 'blue'], id, 14);
  const bare = !!swim || bareLegged(top.style, bottom.style);
  const seated = ['bench', 'recline', 'sit'].includes(pose), hand = weapon || (seated && 'open');
  const parts = [
    { name: 'skin.head', dye: tone },
    { name: hand && hasPiece(sex + '.skin.hold.' + hand) ? 'skin.hold.' + hand : 'skin.hands', dye: tone },
    { name: 'face.eyes', dye: pose === 'sleep' ? tone : [1, 1, 1], shift: eyeShift(eye), lid: pose === 'sleep' },
    { name: 'face.brows', dye: brow },
  ];
  const cloth = swim ? ['swim.' + swim.style, 'skin.swim.' + swim.style] : ['top.' + top.style];
  if (swim) {
    // Its skin goes from the neck to the ankles.
    parts.push({ name: cloth[0], dye: dyed(swim.color) }, { name: cloth[1], dye: tone }, { name: 'skin.arms', dye: tone });
  } else {
    parts.push({ name: cloth[0], dye: dyed(top.color) });
    // Only leggings show under a dress.
    if (top.style !== 'dress' || !bare) parts.push({ name: 'bottom.' + bottom.style, dye: dyed(bottom.color) });
    if (!longSleeved(top.style)) parts.push({ name: 'skin.arms', dye: tone });
    if (top.style === 'tank') parts.push({ name: 'skin.shoulders', dye: tone });
    if (bare) parts.push({ name: 'skin.legs', dye: tone });
  }
  if (barefoot) parts.push({ name: 'skin.feet', dye: tone });
  if (barefoot && !bare) parts.push({ name: 'skin.ankles', dye: tone });
  if (!helmet) parts.push({ name: 'hair.' + cut, dye: dyed(shade, 1.15) });
  if (self ? self.beard : !shirtColor && sex === 'm' && dice(id, 15) < 0.3)
    parts.push({ name: 'hair.beard', dye: self ? brow : dyed(shade) });
  if (hat) parts.push({ name: 'hat.' + hat, dye: dyed(officer ? shirtColor : pick(coats, id, 16)) });
  if (marine) parts.push({ name: 'layer.float', dye: dyed(0xff6822) });
  else if (uniform && rescue.includes(pose)) parts.push({ name: 'layer.rescue', dye: dyed(pose === 'worker' ? 0xff6a1c : 0xf0c52a) });
  const vary = (n, amount) => (dice(id, n) - 0.5) * 2 * amount;
  return {
    // Players and those who go along with them have a face that moves.
    alive: player && pose !== 'fitting',
    sex, parts, shoes, bare, seated, skin, cloth, formal: !swim && top.style === 'blazer',
    glasses: pose === 'jet' || (!helmet && pose !== 'sleep' && (self ? self.glasses : !player && dice(id, 17) < 0.2)),
    pack: !shirtColor && dice(id, 18) < 0.24
      ? { style: pick(['classic', 'sport', 'urban', 'sling'], id, 19), color: pick(coats, id, 20) } : null,
    build: self ? { girth: 1, physique: self.physique, bust: look.bust, ...faceShapes[self.face] } : player ? {} : {
      girth: 1.02 + vary(21, 0.075), belly: Math.max(0, vary(22, 1) - 0.35) * (sex === 'm' ? 1.3 : 0.7),
      face: 1 + vary(23, 0.05), jaw: 1 + vary(24, 0.07),
    },
  };
}
