// The shops of the central avenue: what they are called, what they sell, how the
// front is built, where each one goes and how the room behind it is furnished.
// Only data and geometry, no Three.js: the room server uses the same plans.
// shopfronts.js draws the outside and shop-rooms.js the inside.

// front: glass, timber, brick, recess, hatch, shutter, tile (see shopfronts.js)
// sign: band (letters on a painted board), letters (on the wall), neon, light (lit box)
// awning: stripes, plain, metal, noren or nothing
const table = `
SŌLA COFFEE|coffee|#793226|#ffe9c4|timber|band|serif|stripes
GRÃO & CIA|coffee|#27443c|#f1c877|glass|letters|slab|plain
HANA 花|flowers|#215e50|#fff4db|timber|band|sans|stripes
JARDIM NOVE|flowers|#a8506c|#fff0e6|tile|letters|script|plain
NORTH 24|grocer|#115884|#ffffff|glass|light|wide|metal
KOMOREBI 24h|grocer|#d9662b|#ffffff|tile|light|sans|metal
VETRO|gallery|#23252d|#f4efe4|recess|letters|thin|
SALA BRANCA|gallery|#d8d3c6|#23272b|tile|letters|thin|
FARO MARKET|market|#b94722|#fff1cf|shutter|band|slab|stripes
VILA FEIRA|market|#3f7a3a|#fff6d2|hatch|band|slab|stripes
QUAI 08|design|#1d494c|#f3dcae|recess|letters|wide|
MORA CASA|design|#8a6a4c|#fff4e2|glass|band|thin|
PÃO • PAN|bakery|#894823|#ffe8bd|timber|band|script|stripes
FORNO CINCO|bakery|#35302c|#f0a75a|brick|letters|slab|plain
ao / 青|studio|#314469|#f3efe4|recess|band|thin|
LINHA RETA|studio|#1f1f22|#f7f3ea|glass|letters|wide|
PÁGINA|books|#2f4a34|#f1d9a0|timber|band|serif|plain
TSUKI BOOKS 月|books|#2b2f4d|#f5e3b5|brick|letters|serif|
FARMÁCIA SOL|pharmacy|#0f8a5f|#ffffff|glass|light|sans|metal
KUSURI 薬|pharmacy|#c23a3a|#ffffff|tile|light|wide|
VOLT|electronics|#15171c|#6fe3ff|recess|neon|wide|
CIRCUITO|electronics|#5b3fa0|#ffffff|glass|light|mono|metal
MENYA 麺|ramen|#8f1f1f|#ffe7b0|hatch|band|slab|noren
TOKO LÁMEN|ramen|#1f2c3d|#ff8b5a|timber|neon|slab|noren
PATA & CIA|pets|#2f8f8f|#fff8e6|tile|band|round|stripes
NEKO E CÃO|pets|#e0a42e|#3a2a1c|brick|band|round|plain
LADO B|records|#c2402d|#fff1da|brick|neon|slab|
GROOVE 33|records|#26213a|#ff9ad1|shutter|neon|script|
BOLHA|laundry|#2a7fb8|#ffffff|tile|light|round|
AWA 泡|laundry|#e6e2d6|#2a5f86|glass|band|round|metal
FICHA!|arcade|#241b46|#7dffcf|recess|neon|mono|
ゲーム CENTRO|arcade|#b3245a|#fff36b|shutter|neon|wide|metal`;
export const shops = table.trim().split('\n').map((row, id) => {
  const [name, type, tint, ink, front, sign, font, awning] = row.split('|');
  // The second shop of each kind is the first one seen in a mirror.
  return { id, name, type, tint, ink, front, sign, font, awning, flip: id % 2 ? -1 : 1 };
});
export const kinds = [...new Set(shops.map((s) => s.type))];
// Shops whose door is beside the window instead of in the middle.
const aside = new Set(['grocer', 'gallery', 'bakery', 'pharmacy', 'electronics', 'ramen', 'pets', 'records', 'laundry']);
// Distance from the middle of the shop to its door, to the right from the street.
export const doorAt = (shop, width) => (aside.has(shop.type) ? shop.flip * (width / 2 - 1.75) : 0);

// The benches of the avenue, with their backs to the shops.
export const seats = [-302, -248, -157, -102, 112, 166].map((x) => ({ x, z: x < -200 ? -18.96 : 18.96 }));

// Gives a shop to each bay of the avenue. The same name never comes back within
// 150 m on the avenue, neighbours sell different things and have different fronts,
// and the shop on a corner keeps its second front around it. On the walls to the
// side, every third door belongs to the building itself.
export function allot(bays) {
  const plan = new Map(), placed = [];
  const far = (bay, test) =>
    placed.reduce((best, [o, s]) => (test(s) ? Math.min(best, Math.hypot(o.x - bay.x, o.z - bay.z)) : best), 400);
  const choose = (bay) => {
    const near = placed.filter(([o]) => Math.hypot(o.x - bay.x, o.z - bay.z) < 12.5).map(([, s]) => s);
    let best, score = -Infinity;
    for (const s of shops) {
      let n = Math.min(260, far(bay, (o) => o === s)) + 0.45 * Math.min(120, far(bay, (o) => o.type === s.type));
      for (const o of near) n -= (o.front === s.front ? 70 : 0) + (o.sign === s.sign ? 14 : 0) + (o.awning === s.awning ? 9 : 0);
      // `seat` is where a bench stands. A door behind it would be in the way.
      if (bay.seat != null) n -= 160 * Math.max(0, 1 - Math.abs(doorAt(s, bay.width) - bay.seat) / 3);
      // Ties go to a different shop in each part of the avenue.
      n += ((s.id * 37 + Math.round(Math.abs(bay.x) + Math.abs(bay.z) * 3)) % 32) * 0.4;
      if (n > score) [best, score] = [s, n];
    }
    return best;
  };
  const put = (bay, shop) => {
    plan.set(bay, shop);
    if (typeof shop === 'object') placed.push([bay, shop]);
  };
  for (const bay of bays) if (!bay.side) put(bay, choose(bay));
  for (const bay of bays) {
    if (!bay.side) continue;
    // `row` counts from the avenue.
    if (!bay.row) put(bay, plan.get(bay.corner));
    else if (bay.alley) put(bay, bay.row % 2 ? 'depot' : 'lobby');
    else if (bay.row % 3 === 1) put(bay, 'lobby');
    else put(bay, choose(bay));
  }
  return plan;
}

// The furniture of a room, seen from the street: x to the right, z negative
// inwards, both from the middle of the front wall. `turn` counts quarter turns:
// 0 faces the window, 1 the right, 3 the left. What hangs from the ceiling or
// lies flat on the floor is `air` and nobody bumps into it.
export function furnish(type, W, D, flip = 1) {
  const L = W / 2, door = L - 1.75, items = [];
  const put = (kind, x, z, w, d, h, turn = 0, more) => items.push({ kind, x, z, w, d, h, turn, ...more });
  const air = (kind, x, z, w, d, turn = 0, more) => put(kind, x, z, w, d, 0, turn, { air: true, ...more });
  const both = (draw) => [-1, 1].forEach((s) => draw(s, s < 0 ? 1 : 3));
  // What stands to the left of a door on the right: from the wall to the way in.
  const free = door - 0.95 + L - 0.35, mid = -L + 0.35 + free / 2;
  switch (type) {
    case 'coffee':
      put('backbar', -L + 0.3, -5.2, 0.55, 4.8, 2.3, 1);
      put('coffeebar', -L + 1.7, -5.2, 0.75, 4.8, 1.15, 1);
      for (const z of [-3.6, -5.2, -6.8]) put('bar-stool', -L + 2.4, z, 0.42, 0.42, 0.8, 1);
      put('ledge', -L + 1.6, -0.5, 2.3, 0.4, 1.05);
      for (const x of [-L + 0.95, -L + 1.75]) put('bar-stool', x, -1.05, 0.42, 0.42, 0.8);
      put('banquette', L - 0.4, -4.8, 0.7, 6, 1, 3);
      for (const z of [-2.6, -4.8, -7]) put('cafetable', L - 1.2, z, 0.72, 0.72, 0.75), put('chair', L - 1.95, z, 0.45, 0.45, 0.9, 1);
      put('houseplant', L - 0.6, -0.8, 0.65, 0.65, 1.3);
      put('bookshelf', L - 1.5, -10.6, 1.5, 0.45, 2, 0);
      for (const [i, z] of [-3.4, -6.2].entries()) air('picture', L - 0.05, z, 0.1, 1.3, 3, { art: i + 2 });
      for (const z of [-3.2, -5.2, -7.2]) air('pendant', -L + 1.7, z, 0.45, 0.45), air('pendant', L - 1.2, z + 0.4, 0.45, 0.45);
      break;
    case 'flowers':
      both((s, turn) => {
        put('flowersteps', s * (L - 0.8), -3.3, 1.4, 4.4, 1.35, turn);
        put('bucket', s * (L - 1.9), -0.75, 0.5, 0.5, 0.9);
        put('bucket', s * (L - 1.2), -0.65, 0.5, 0.5, 0.9);
        for (const z of [-2.4, -4.6]) air('hangingplant', s * (L - 1.2), z, 0.7, 0.7);
      });
      air('picture', L - 0.05, -7.4, 0.1, 1.5, 3, { art: 4 });
      put('worktable', -L + 1.7, -8, 2.6, 0.95, 0.95);
      put('vases', -L + 1.7, -10.6, 2.8, 0.55, 2.2);
      put('houseplant', L - 0.8, -7, 0.8, 0.8, 1.6);
      put('fern', L - 1, -8.6, 1, 1, 1);
      put('vases', L - 1.7, -10.6, 2.6, 0.55, 2.2);
      break;
    case 'grocer':
      for (const [i, z] of [-2.1, -4.3, -6.5].entries()) put('gondola', mid, z, free, 0.85, 1.45, 0, { goods: i });
      put('cooler', mid, -10.5, free, 0.8, 2.15);
      put('till', mid + free / 2 - 1.2, -8.6, 2.2, 0.8, 1.15, 0);
      put('snacks', L - 0.28, -5.5, 0.5, 6.4, 1.9, 3);
      break;
    case 'gallery':
      put('artwall', mid, -6.4, free - 0.6, 0.3, 2.9, 0, { art: 0 });
      put('sculpture', -L + 1.4, -2.4, 0.8, 0.8, 2.1, 0, { art: 0 });
      put('sculpture', mid + free / 2 - 0.9, -3, 0.7, 0.7, 1.8, 0, { art: 1 });
      put('museumbench', mid, -4.5, 1.9, 0.55, 0.45);
      put('sculpture', -L + 1.3, -9.3, 0.8, 0.8, 1.9, 0, { art: 2 });
      for (const [i, z] of [-3.2, -8.8].entries()) air('picture', -L + 0.05, z, 0.1, 1.9, 1, { art: 1 + i });
      for (const [i, z] of [-3, -6, -9].entries()) air('picture', L - 0.05, z, 0.1, 1.5, 3, { art: 3 + i });
      air('spots', mid, -4.4, free - 1, 0.1);
      break;
    case 'market':
      both((s, turn) => {
        put('fruitstand', s * (L - 0.95), -3.3, 1.6, 4.8, 1.25, turn, { goods: s < 0 ? 0 : 1 });
        for (const z of [-2, -3.6, -5.2]) air('pendant', s * (L - 1.1), z, 0.45, 0.45, 0, { green: true });
      });
      put('sacks', -L + 0.9, -7.1, 1.4, 1, 0.9);
      put('cooler', -L + 0.2 + Math.min(3.5, L - 0.9) / 2, -10.5, Math.min(3.5, L - 0.9), 0.8, 2.15);
      put('till', L - 1.6, -8, 2, 0.8, 1.15);
      put('gondola', L - 1.7, -10.5, 2.6, 0.6, 1.9, 0, { goods: 1 });
      break;
    case 'design':
      air('rug', -L + 1.85, -3.6, 2.7, 3, 0);
      put('sofa-two-seat', -L + 1.85, -4.9, 1.8, 0.95, 0.9);
      put('coffee-table', -L + 1.85, -3.3, 1.15, 0.75, 0.45);
      put('armchair-lounge', -L + 1.9, -1.4, 0.9, 0.9, 0.9, 2);
      put('floor-lamp', -L + 0.5, -4.9, 0.4, 0.4, 1.6);
      put('round-table', L - 1.8, -3, 1.1, 1.1, 0.76);
      for (const [x, z, turn] of [[-0.75, 0, 1], [0.75, 0, 3], [0, -0.85, 0]]) put('dining-chair', L - 1.8 + x, -3 + z, 0.48, 0.48, 0.9, turn);
      air('bigpendant', L - 1.8, -3, 0.9, 0.9);
      put('plinthset', L - 0.7, -6.6, 1, 2.8, 1.7, 3);
      put('vases', -L + 1.8, -10.6, 3, 0.5, 2.2);
      put('sideboard', L - 1.7, -10.6, 1.62, 0.44, 0.8);
      put('worktable', -L + 1.6, -8, 2, 0.8, 0.8);
      air('picture', -L + 0.05, -7, 0.1, 1.6, 1, { art: 2 });
      break;
    case 'bakery':
      put('breadledge', mid, -0.55, free - 0.3, 0.5, 0.95);
      put('breadcase', mid, -3.2, free, 0.85, 1.3);
      put('breadwall', mid, -5.6, free, 0.5, 2.5);
      put('oven', -L + 1.4, -10.3, 2.1, 1.1, 2.1);
      put('flour', mid + 0.8, -10.3, 1.5, 0.9, 1);
      put('worktable', mid, -8.1, 2.2, 1, 0.9);
      for (const x of [-1.6, 0, 1.6]) air('pendant', mid + x, -3.2, 0.45, 0.45);
      break;
    case 'studio':
      both((s, turn) => {
        put('podium', s * (L / 2 + 0.55), -0.95, L - 1.6, 1, 0.2, 0, { side: s });
        for (const z of [-3.4, -6.1]) put('clothesrail', s * (L - 0.45), z, 0.6, 2.2, 1.75, turn, { goods: z < -5 ? 1 : 0 });
        air('shelf', s * (L - 0.2), -4.75, 0.35, 5, turn);
      });
      put('foldtable', -L + 2.2, -4.7, 1, 2.2, 0.85, 1);
      put('foldtable', L - 2.2, -4.7, 1, 2.2, 0.85, 3);
      put('fitting', -L + 1.7, -9.9, 2.8, 1.6, 2.4);
      put('till', L - 1.7, -8.4, 1.8, 0.7, 1.15);
      put('standing-mirror', L - 0.8, -10.4, 0.6, 0.5, 1.8);
      break;
    case 'books':
      both((s, turn) => {
        put('bookwall', s * (L - 0.24), -5.4, 0.46, 9, 2.7, turn);
        put('booktable', s * (L - 2.1), -2.3, 1.2, 1.3, 0.95, 0);
        put('booktable', s * (L - 2.1), -5, 1.2, 1.3, 0.95, 0);
        for (const z of [-2.3, -5, -7.7]) air('pendant', s * (L - 2.1), z, 0.45, 0.45, 0, { green: true });
      });
      put('till', -L + 1.9, -8.4, 1.6, 0.75, 1.15);
      put('armchair-lounge', L - 1.75, -7.6, 0.9, 0.9, 0.9);
      put('bookwall', -L + 1.9, -10.75, 2.6, 0.4, 2.7, 0);
      put('bookwall', L - 1.9, -10.75, 2.6, 0.4, 2.7, 0);
      break;
    case 'pharmacy':
      for (const [i, z] of [-2.4, -4.9].entries()) put('pharmashelf', mid - 0.2, z, free - 0.5, 0.8, 1.45, 0, { goods: i });
      put('pharmabar', mid, -7.8, free, 0.8, 1.15);
      put('pharmawall', mid, -10.6, free, 0.5, 2.6);
      put('pharmashelf', L - 0.28, -5.4, 0.48, 6, 1.9, 3, { goods: 2 });
      put('scale', -L + 0.6, -0.9, 0.5, 0.6, 1.4);
      air('cross', mid, -7.6, 0.9, 0.12);
      break;
    case 'electronics':
      put('gadgettable', mid, -2.3, free - 0.8, 1.05, 0.95, 0, { goods: 0 });
      put('gadgettable', mid, -4.9, free - 0.8, 1.05, 0.95, 0, { goods: 1 });
      put('screenwall', mid, -7.6, free, 0.35, 2.7);
      put('speakers', L - 0.35, -4.5, 0.6, 3.6, 1.7, 3);
      put('till', mid, -10, 2.2, 0.75, 1.15);
      air('lightlines', mid, -3.6, free, 4.4);
      break;
    case 'ramen':
      put('ramenbar', mid, -3.9, free, 0.75, 1.1);
      for (let i = 0; i < 5; i++) put('bar-stool', mid - free / 2 + (free * (i + 0.5)) / 5, -3.1, 0.42, 0.42, 0.8);
      put('ramenkitchen', mid, -6.3, free, 0.85, 2.5);
      put('cafetable', -L + 1.2, -1.3, 0.8, 0.8, 0.75, 0, { bowls: true });
      put('cafetable', mid + free / 2 - 1.2, -1.3, 0.8, 0.8, 0.75, 0, { bowls: true });
      for (const x of [-L + 0.5, -L + 1.9, mid + free / 2 - 1.9, mid + free / 2 - 0.5]) put('stool', x, -1.3, 0.36, 0.36, 0.48);
      put('ticket', L - 0.4, -3, 0.5, 0.7, 1.7, 3);
      for (const x of [-1.9, 0, 1.9]) air('lantern', mid + x, -3.9, 0.5, 0.5);
      air('wallmenu', L - 0.04, -6, 0.08, 3.2, 3);
      put('sacks', mid, -10.1, 1.8, 1, 0.9);
      break;
    case 'pets':
      put('tanks', -L + 0.42, -5.2, 0.7, 5.4, 2.1, 1);
      put('cat-tree', -L + 1, -0.85, 0.6, 0.6, 1.3);
      put('cat-sitting', -L + 2, -0.8, 0.4, 0.4, 0.5);
      put('pen', mid + 0.7, -2.6, 2.4, 1.6, 0.7);
      put('kibble', mid + 0.8, -5.6, 2.8, 0.85, 1.45, 0);
      put('dog-house', mid + 0.9, -8.2, 1, 0.95, 1);
      put('till', -L + 1.9, -9.4, 2, 0.75, 1.15);
      put('petshelf', L - 0.28, -5.4, 0.48, 6, 1.9, 3);
      break;
    case 'records':
      put('bins', mid, -2.2, free - 0.7, 0.8, 1.05, 0, { goods: 0 });
      put('bins', mid, -4.5, free - 0.7, 0.8, 1.05, 0, { goods: 1 });
      put('coverwall', mid, -7, free, 0.3, 2.7);
      put('listening', -L + 0.42, -0.95, 0.7, 0.9, 1.3, 1);
      air('covers', L - 0.05, -5, 0.08, 5.6, 3);
      put('upright-piano', -L + 1.2, -10.4, 1.45, 0.65, 1.25);
      put('till', mid + 0.7, -9.6, 2, 0.75, 1.15);
      air('neonnote', mid, -6.8, 1.4, 0.1);
      break;
    case 'laundry':
      put('washers', mid, -5.4, free, 0.75, 2.05, 0);
      put('washers', -L + 0.42, -2.7, 0.7, 3.2, 2.05, 1);
      put('laundrytable', mid + 0.9, -2.9, 2.4, 0.95, 0.9);
      put('museumbench', mid + 0.9, -0.9, 2.2, 0.5, 0.45);
      put('laundry-basket', mid + 2.4, -2.9, 0.45, 0.45, 0.6);
      put('vending', L - 0.45, -5, 0.8, 1, 1.95, 3);
      put('washers', mid, -10.5, free, 0.75, 2.05, 0);
      break;
    default:
      // arcade
      both((s, turn) => {
        for (let i = 0; i < 6; i++) put('cabinet', s * (L - 0.55), -2.6 - i * 1.15, 0.85, 0.8, 1.85, turn, { goods: i + (s > 0 ? 3 : 0) });
        put('claw', s * (L - 1.2), -0.9, 1, 0.95, 2.05, 0, { goods: s });
      });
      put('prizes', -L + 1.9, -10.5, 2.9, 0.6, 2.3);
      put('till', L - 1.8, -10, 2.2, 0.75, 1.15);
      air('neonlines', 0, -4.8, W, 7);
  }
  if (flip < 0) for (const o of items) (o.x = -o.x), (o.turn = [0, 3, 2, 1][o.turn]);
  return items;
}

// The storeys above a shop, a lobby and a stockroom.
export const upperUse = (id, level) => (level === 1 ? 0 : (id * 7 + level * 5) % 3);
export function upstairs(id, level, W) {
  const L = W / 2, items = [], put = (kind, x, z, w, d, h, turn = 0, more) => items.push({ kind, x, z, w, d, h, turn, ...more });
  const use = upperUse(id, level);
  if (!use) {
    // Stock
    for (const s of [-1, 1]) {
      for (const z of [-3, -7]) put('stockshelf', s * (L - 0.5), z, 0.7, 2.6, 2.1, s < 0 ? 1 : 3);
      put('cardboard-boxes', s * (L - 1.6), -9.9, 1.1, 0.7, 1.1);
    }
    put('ladder', -L + 0.6, -5, 0.6, 0.6, 2, 1);
    put('worktable', L - 2, -5, 1.6, 0.8, 0.9, 0);
  } else if (use === 1) {
    // Office
    for (const s of [-1, 1]) {
      for (const z of [-3, -6.4]) {
        put('study-desk', s * (L - 1.5), z, 1.4, 0.72, 0.95);
        put('office-chair', s * (L - 1.5), z - 0.8, 0.55, 0.55, 1);
      }
      put('filing-cabinet', s * (L - 0.7), -10.5, 0.95, 0.55, 1.3);
      put('houseplant', s * (L - 0.6), -0.8, 0.65, 0.65, 1.3);
    }
    put('bookshelf', -L + 2, -10.7, 1.35, 0.4, 2);
    put('round-table', -L + 1.5, -8.7, 1.1, 1.1, 0.76);
    put('sofa-two-seat', L - 0.65, -8.6, 0.95, 1.8, 0.9, 3);
    for (const s of [-1, 1]) put('picture', s * (L - 0.05), -5, 0.1, 1.6, 0, s < 0 ? 1 : 3, { art: id + s, air: true });
  } else {
    // A flat
    put('sofa-two-seat', -L + 1.5, -3.6, 1.8, 0.95, 0.9);
    put('coffee-table', -L + 1.5, -2.2, 1.15, 0.75, 0.45);
    put('kitchen-counter', L - 0.5, -3, 0.76, 1.46, 0.95, 3);
    put('kitchen-stove', L - 0.5, -4.6, 0.78, 1.1, 0.95, 3);
    put('kitchen-fridge', L - 0.5, -6, 0.84, 0.94, 1.85, 3);
    put('round-table', L - 2, -7.8, 1.1, 1.1, 0.76);
    put('double-bed', -L + 1.4, -8.675, 1.7, 2.45, 0.95);
    put('floor-lamp', -L + 0.5, -5, 0.4, 0.4, 1.6);
    put('houseplant', L - 0.6, -0.8, 0.65, 0.65, 1.3);
    put('rug', -L + 1.6, -2.4, 2.6, 2.6, 0, 0, { air: true });
    put('bookshelf', L - 0.35, -10, 0.5, 1.5, 2, 3);
    for (const [x, turn] of [[-0.75, 1], [0.75, 3]]) put('dining-chair', L - 2 + x, -7.8, 0.48, 0.48, 0.9, turn);
    for (const s of [-1, 1]) put('picture', s * (L - 0.05), s < 0 ? -3.6 : -8.2, 0.1, 1.5, 0, s < 0 ? 1 : 3, { art: id + s + 1, air: true });
  }
  return items;
}
export function groundRoom(type, W) {
  const L = W / 2, items = [], put = (kind, x, z, w, d, h, turn = 0, more) => items.push({ kind, x, z, w, d, h, turn, ...more });
  if (type === 'depot') {
    for (const s of [-1, 1]) {
      for (const z of [-3, -6.2]) put('stockshelf', s * (L - 0.5), z, 0.7, 2.6, 2.1, s < 0 ? 1 : 3);
      put('crates', s * (L - 1.3), -9.7, 1.9, 1.6, 1.8);
      put('cardboard-boxes', s * (L - 1.9), -1, 1.1, 0.6, 1.1);
    }
    return items;
  }
  put('porter', -L + 1.9, -5, 0.8, 2.4, 1.15, 1);
  put('mailboxes', -L + 0.2, -2.2, 0.35, 2.4, 1.9, 1);
  put('sofa-two-seat', L - 0.65, -4, 0.95, 1.8, 0.9, 3);
  put('coffee-table', L - 1.9, -4, 0.75, 1.15, 0.45, 1);
  put('houseplant', L - 0.6, -2, 0.65, 0.65, 1.3);
  put('houseplant', L - 0.6, -6, 0.65, 0.65, 1.3);
  put('bicycle', -L + 0.5, -8.7, 0.5, 1.8, 1, 1);
  put('picture', L - 0.05, -8.6, 0.1, 1.9, 0, 3, { art: 4, air: true });
  return items;
}

// What a shop puts on the pavement, `u` along its front from the middle and `f`
// away from the wall. Never in front of the door or more than 1.4 m out.
export function pavement(shop, width) {
  const L = width / 2, d = doorAt(shop, width), list = [];
  const put = (kind, u, f, w, deep, h) => {
    if (Math.abs(u - d) > w / 2 + 1.05 && Math.abs(u) + w / 2 < L - 0.15) list.push({ kind, u, f, w, d: deep, h });
  };
  // The wider side of the window
  const s = d > 0 ? -1 : 1;
  switch (shop.type) {
    case 'coffee':
      for (const k of [-1, 1]) put('cafeset', k * (L - 1.4), 0.85, 1.7, 0.8, 0.75);
      put('board', 1.45, 0.75, 0.55, 0.5, 0.95);
      break;
    case 'flowers':
      for (const k of [-1, 1]) put('flowerstall', k * (L - 1.5), 0.72, 2.3, 0.85, 0.8);
      break;
    case 'market':
      for (const k of [-1, 1]) put('fruitcrates', k * (L - 1.55), 0.75, 2.5, 0.95, 0.85);
      break;
    case 'grocer':
      put('vendingpair', s * (L - 1.2), 0.62, 1.9, 0.8, 1.9);
      put('icebox', s * (L - 3.2), 0.6, 1.2, 0.7, 0.95);
      break;
    case 'bakery':
      put('cafeset', s * (L - 1.4), 0.85, 1.7, 0.8, 0.75);
      put('board', d - s * -1.45, 0.75, 0.55, 0.5, 0.95);
      break;
    case 'books':
      put('bookcart', L - 1.6, 0.68, 1.7, 0.6, 1.1);
      put('bookcart', -L + 1.6, 0.68, 1.7, 0.6, 1.1);
      break;
    case 'ramen':
      for (const k of [1.1, 2, 2.9, 3.8]) put('hatchstool', s * (L - k), 0.62, 0.42, 0.42, 0.75);
      break;
    case 'pets':
      put('bench', s * (L - 1.6), 0.6, 1.6, 0.55, 0.48);
      break;
    case 'laundry':
      put('bench', s * (L - 1.8), 0.6, 1.6, 0.55, 0.48);
      put('bush', s * (L - 0.75), 0.6, 0.6, 0.6, 0.6);
      break;
    case 'arcade':
      for (const k of [-1, 1]) put('capsules', k * (L - 1.4), 0.55, 1.6, 0.6, 1.3);
      break;
    case 'records':
      put('crate', s * (L - 1.5), 0.6, 1.6, 0.6, 0.85);
      break;
    case 'design':
    case 'gallery':
    case 'studio':
      for (const k of [-1, 1]) put('bush', k * (L - 0.75), 0.6, 0.62, 0.62, 0.6);
      break;
    case 'electronics':
      put('bikes', s * (L - 1.7), 0.85, 1.9, 0.9, 1);
      break;
    default:
      put('bush', s * (L - 0.75), 0.6, 0.62, 0.62, 0.6);
      put('bench', s * (L - 2.3), 0.6, 1.6, 0.55, 0.48);
  }
  return list;
}

// Holes of each kind of front, in metres from the middle of the bay and from the
// floor. The same ones are seen from inside the shop. [sill, head, door height]
const holes = {
  glass: [0.18, 2.95, 2.45],
  timber: [0.72, 2.82, 2.4],
  brick: [0.9, 2.7, 2.35],
  recess: [0.12, 2.75, 2.5],
  hatch: [1.06, 2.62, 2.3],
  shutter: [0.5, 2.9, 2.35],
  tile: [0.82, 2.62, 2.35],
};
export function openings(shop, width, level = 0) {
  const L = width / 2;
  if (level) return { windows: [-1, 1].map((s) => ({ from: s * L * 0.52 - L * 0.3, to: s * L * 0.52 + L * 0.3, low: 0.85, high: 2.6 })) };
  if (!shop) return { door: { u: 0, w: 1.8, h: 2.45 }, windows: [-1, 1].map((s) => ({ from: s * L * 0.6 - 0.7, to: s * L * 0.6 + 0.7, low: 1, high: 2.6 })) };
  const u = doorAt(shop, width), [low, high, tall] = holes[shop.front];
  const w = u ? 1.3 : 1.8, windows = [];
  for (const [a, b] of [[-L + 0.45, u - w / 2 - 0.22], [u + w / 2 + 0.22, L - 0.45]])
    if (b - a > 0.8) windows.push({ from: a, to: b, low, high });
  return { door: { u, w, h: tall }, windows };
}
