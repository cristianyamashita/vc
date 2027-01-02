// What stands inside the resorts, floor by floor: the lobby, the spa and the
// restaurant on the ground, and corridors with suites above. The origin is the
// middle of the front wall, -z runs into the building, as in addresses.js. Each
// piece faces (fx, fz). Those with `air` are not in anybody's way. No Three.js
// here, the room server runs it too.
const { abs } = Math;

export const plan = {
  width: 59, depth: 22,
  // Balcony and suites with the view, then the corridor, then the quiet side
  balcony: 2, front: 9.4, hall: 12, core: 7.5,
};
const { width: W, depth: D, balcony, front, hall, core } = plan;
export const suiteWidth = W / 7;
// Upstairs the corridor of the main building runs on into the wings. It opens
// at its end into a short passage, and that into a sitting room of the wing.
export const passage = { half: 1.1, deep: 0.5, high: 2.4 };

// A list of pieces whose coordinates can be mirrored and turned around, and the
// suites they furnish: { number, grade, x, z, w, d } with the middle of the door
// and a few places to stand, `spots`. The first is in the entrance.
function collector() {
  const items = [], suites = [];
  // `cx` is the middle of the room, `s` mirrors it and `out` tells which outer
  // wall it is at: 1 for the front one. `v` is the distance from that wall.
  const at = (cx, s, out) => {
    const point = ([u, v]) => ({ x: cx + s * u, z: out > 0 ? -v : v - D });
    return (kind, u, v, w, d, h, face = [0, 1], more) => {
      if (kind === 'suite') return suites.push({ ...point([u, v]), w, d, number: more.number, grade: more.grade, door: point(more.door), spots: more.spots.map(point) });
      items.push({
        kind, ...point([u, v]), w, d, h, fx: s * face[0], fz: -out * face[1], ...more,
        // The leaf of a door: towards its hinges and to where it opens
        ...(more?.hinge && { hinge: [s * more.hinge[0], -out * more.hinge[1]], swing: [s * more.swing[0], -out * more.swing[1]] }),
      });
    };
  };
  const put = (kind, x, z, w, d, h, face = [0, 1], more) => items.push({ kind, x, z, w, d, h, fx: face[0], fz: face[1], ...more });
  return { items, suites, at, put };
}
const wallHeight = 3.1;

// One suite, `w` metres wide. `deep` is the distance from the outer wall to the
// corridor. The bathroom and the wardrobe are beside the entrance.
function suite(at, w, deep, outside, number) {
  const h = w / 2, inner = deep - 2.8, side = -h;
  // Towards the corridor, with the door of the room
  at('wall', (side + 1.9) / 2, deep, 1.9 - side, 0.16, wallHeight);
  at('wall', (3.3 + h) / 2, deep, h - 3.3, 0.16, wallHeight);
  at('lintel', 2.6, deep, 1.4, 0.16, wallHeight, [0, 1], { air: true, number });
  at('leaf', 2.6, deep, 1.4, 0.12, 2.16, [0, 1], { air: true, hinge: [1, 0], swing: [0, -1] });
  // The bathroom
  at('bathfloor', (side + 1.4) / 2, (inner + deep) / 2, 1.4 - side, deep - inner, 0, [0, 1], { air: true });
  at('wall', (side + 1.4) / 2, inner, 1.4 - side, 0.12, wallHeight);
  at('wall', 1.4, inner + 0.35, 0.12, 0.7, wallHeight);
  at('wall', 1.4, deep - 0.45, 0.12, 0.9, wallHeight);
  at('leaf', 1.4, (inner + deep) / 2 - 0.1, 0.12, 1.2, 2.16, [1, 0], { air: true, frame: true, hinge: [0, -1], swing: [-1, 0] });
  at('tub', side + 1.1, deep - 0.55, 1.8, 0.85, 0.6);
  at('shower', side + 0.62, inner + 0.62, 1.05, 1.05, 2.1);
  at('toilet', -0.75, deep - 0.5, 0.45, 0.75, 0.8, [0, -1]);
  at('vanity', -0.6, inner + 0.36, 1.7, 0.56, 0.9, [0, 1]);
  at('wardrobe', h - 0.4, inner + 1.3, 0.6, 1.9, 2.3, [-1, 0]);
  // The bed and what looks at it
  const bed = outside ? (balcony + inner) / 2 + 0.25 : inner - 2.1;
  at('kingbed', side + 1.475, bed, 2.6, 2.1, 0.75, [1, 0]);
  for (const k of [-1, 1]) at('nightstand', side + 0.42, bed + k * 1.42, 0.5, 0.5, 0.6, [1, 0]);
  at('tv', h - 0.34, bed, 0.5, 2.2, 0.6, [-1, 0]);
  at('rug', side + 2.4, bed, 3, 2.9, 0, [0, 1], { air: true });
  if (outside) {
    at('glass', (side - 1) / 2, balcony, -1 - side, 0.1, 2.9);
    at('glass', (1 + h) / 2, balcony, h - 1, 0.1, 2.9);
    at('leaf', 0, balcony, 2, 0.1, 2.9, [0, -1], { air: true, glass: true, hinge: [1, 0], swing: [0, 1] });
    at('armchair', h - 0.95, balcony + 0.62, 0.86, 0.84, 0.9, [-1, 0]);
    at('deckchair', side + 1.1, 1, 0.72, 1.5, 0.5, [0, -1]);
    at('deckchair', side + 2.9, 1, 0.72, 1.5, 0.5, [0, -1]);
    at('sidetable', side + 2, 1.25, 0.5, 0.5, 0.5);
    at('potplant', h - 0.55, 0.6, 0.6, 0.6, 1.3);
    at('suite', 0, deep / 2, w, deep, 0, [0, 1], { number, grade: 'suite', door: [2.6, deep], spots: [[2.6, deep - 1.7], [0.9, bed], [-0.6, balcony + 0.8], [1.2, inner - 0.7]] });
  } else {
    at('suite', 0, deep / 2, w, deep, 0, [0, 1], { number, grade: 'room', door: [2.6, deep], spots: [[2.6, deep - 1.7], [0.9, bed], [-2.6, 2.1], [2.4, 4.2]] });
    // More room and no balcony: a sitting area under the window
    at('sofa3', 1.2, 0.75, 2.5, 0.95, 0.9, [0, 1]);
    at('coffee', 1.2, 2.45, 1.3, 0.75, 0.42);
    at('armchair', 3.6, 2.45, 0.86, 0.84, 0.9, [-1, 0]);
    at('desk', -h + 1.4, 0.55, 1.8, 0.65, 0.78, [0, 1]);
    at('potplant', h - 0.6, 0.6, 0.6, 0.6, 1.3);
  }
}
// The best suites, on the top floor: a sitting room beside the bedroom, and a
// hot tub on the balcony.
function penthouse(at, w, number) {
  const h = w / 2, rest = suiteWidth, m = h - rest, aside = rest / 2 - h;
  suite((kind, u, ...more) => kind !== 'suite' && at(kind, u + aside, ...more), rest, front, true, number);
  at('wall', (-h + rest + h) / 2, front, m * 1 + h, 0.16, wallHeight);
  // The bedroom opens to the sitting room beside the wardrobe.
  at('wall', -h + rest, front - 1.225, 0.12, 2.45, wallHeight);
  at('wall', -h + rest, balcony + 1.85, 0.12, 3.7, wallHeight);
  at('leaf', -h + rest, 6.325, 0.12, 1.25, 2.16, [1, 0], { air: true, frame: true, hinge: [0, 1], swing: [1, 0] });
  const c = (-h + rest + h) / 2;
  at('suite', 0, front / 2, w, front, 0, [0, 1], { number, grade: 'penthouse', door: [2.6 + aside, front], spots: [[2.6 + aside, front - 1.7], [c + 0.6, 5.4], [c, balcony + 0.9], [aside + 0.9, 4.6]] });
  at('glass', (-h + rest + c - 1) / 2, balcony, c - 1 + h - rest, 0.1, 2.9);
  at('glass', (c + 1 + h) / 2, balcony, h - c - 1, 0.1, 2.9);
  at('leaf', c, balcony, 2, 0.1, 2.9, [0, -1], { air: true, glass: true, hinge: [1, 0], swing: [0, 1] });
  at('rug', c - 1.9, 4.9, 4.4, 3.4, 0, [0, 1], { air: true });
  at('sofa3', c - 1.9, 6.7, 3, 1, 0.9, [0, -1]);
  at('armchair', c - 4, 4.4, 0.86, 0.84, 0.9, [1, 0]);
  at('coffee', c - 1.9, 4.9, 1.6, 0.9, 0.42);
  at('dining6', h - 2.2, 4.7, 2.2, 2.6, 0.76);
  at('minibar', h - 2.2, front - 0.5, 3, 0.62, 1.1, [0, -1]);
  at('jacuzzi', h - 1.8, 0.95, 2.2, 1.6, 0.6);
  at('potplant', c + 1.6, 0.5, 0.6, 0.6, 1.3);
}

// Where the passage from the main building arrives, `x` along the front: seats
// on one side of the way and the corridor of the wing at the other end. `from`
// and `to` are its walls, counted from the middle of the wing.
function lounge(put, x, from, to) {
  const s = Math.sign(x), way = abs(x), { half } = passage;
  put('lounge', (s * (from + to)) / 2, -front / 2, to - from, front, 0, [0, 1], { air: true });
  for (const [a, b] of [[from, way - half], [way + half, to]]) put('wall', (s * (a + b)) / 2, -0.1, b - a, 0.2, wallHeight);
  put('header', x, -0.1, 2 * half, 0.2, wallHeight, [0, 1], { air: true, low: passage.high });
  put('header', (s * (from + to)) / 2, -front, to - from, 0.16, wallHeight, [0, 1], { air: true, low: 2.7 });
  put('rug', s * (from + 2.3), -4.8, 3.8, 6.6, 0, [0, 1], { air: true });
  for (const z of [-2.7, -6.9]) {
    put('sofa3', s * (from + 0.75), z, 1, 3, 0.9, [s, 0]);
    put('coffee', s * (from + 2.65), z, 0.8, 1.4, 0.42, [s, 0]);
    for (const k of [-0.75, 0.75]) put('armchair', s * (from + 3.9), z + k, 0.84, 0.86, 0.9, [-s, 0]);
    put('painting', s * (from + 0.1), z, 0.06, 1.9, 0, [s, 0], { air: true });
    if (way - from > 8) put('table4', s * (from + 6.3), z, 2.1, 2.1, 0.76);
  }
  for (const z of [-0.65, -4.8, -8.9]) put('potplant', s * (from + 0.5), z, 0.6, 0.6, 1.4);
  put('console', s * (to - 0.33), -4.7, 0.5, 1.8, 0.85, [-s, 0]);
  put('painting', s * (to - 0.1), -4.7, 0.06, 1.9, 0, [-s, 0], { air: true });
  for (const z of [-1.2, -8.4]) put('potplant', s * (to - 0.4), z, 0.6, 0.6, 1.5);
}

function upper({ at, put }, level, levels, gates, row) {
  // The panel of the elevator calls the ground 1. No two buildings of a resort
  // have the same number.
  const first = (level + 1) * 100 + 20 * row, best = level === levels - 1, n = best ? 3 : 7, span = W / n;
  const link = gates.find((g) => !g.end), taken = link ? Math.floor((link.at + W / 2) / span) : -1;
  let number = first;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * span, s = Math.sign(x);
    if (i !== taken) {
      if (best) penthouse(at(x, i === 2 ? -1 : 1, 1), span, ++number);
      else suite(at(x, i % 2 ? -1 : 1, 1), span, front, true, ++number);
    } else if (best) {
      // Only the sitting room of the last one makes way.
      suite(at(s * (W - suiteWidth) / 2, s, 1), suiteWidth, front, true, ++number);
      put('wall', s * (W / 2 - suiteWidth), -front / 2, 0.16, front, wallHeight);
      lounge(put, link.at, W / 2 - span, W / 2 - suiteWidth);
    } else lounge(put, link.at, abs(x) - span / 2, abs(x) + span / 2);
    if (i) put('wall', x - span / 2, -front / 2, 0.16, front, wallHeight);
  }
  // The quiet side, on both sides of the stairs
  const wide = (W / 2 - core) / 2;
  for (const s of [-1, 1]) {
    for (const i of [0, 1]) suite(at(s * (core + wide * (i + 0.5)), s * (i ? -1 : 1), -1), wide, D - hall, false, ++number);
    put('wall', s * core, (-hall - D) / 2, 0.16, D - hall, wallHeight);
    put('wall', s * (core + wide), (-hall - D) / 2, 0.16, D - hall, wallHeight);
    put('hallsofa', s * (core - 0.75), -15.6, 1, 2.4, 0.85, [-s, 0]);
    put('potplant', s * (core - 0.6), -13, 0.7, 0.7, 1.5);
    if (!gates.some((g) => g.end === s)) put('console', s * (W / 2 - 0.35), -(front + hall) / 2, 0.5, 1.5, 0.85, [-s, 0]);
  }
}

const pillars = ({ put }, list) => { for (const x of list) for (const z of [-6.5, -13.5]) put('column', x, z, 0.8, 0.8, 3.2); };
const diner = ({ put }, x, z) => put('table4', x, z, 2.1, 2.1, 0.76);
const uses = {
  lobby(c) {
    const { put } = c;
    pillars(c, [-21, -9.5, 9.5, 21]);
    put('fountain', 0, -8.6, 3, 3, 0.9);
    put('rug', 0, -3.4, 5, 3.4, 0, [0, 1], { air: true, round: true });
    // Reception
    put('frontdesk', -19, -17.2, 9, 1, 1.15);
    put('backdrop', -19, -20.4, 11, 0.3, 3, [0, 1], { logo: true });
    put('trolley', -12.4, -16.6, 0.8, 1.3, 1.8);
    for (const x of [-13.2, -25.6]) put('potplant', x, -20.6, 0.9, 0.9, 1.9);
    // Lounges
    for (const x of [-15.3, -25.2]) {
      put('rug', x, -6.4, 5.6, 5.2, 0, [0, 1], { air: true });
      put('sofa3', x, -3.4, 3, 1, 0.9, [0, -1]);
      put('sofa3', x, -9.4, 3, 1, 0.9, [0, 1]);
      put('armchair', x - 2.5, -6.4, 0.9, 0.9, 0.9, [1, 0]);
      put('armchair', x + 2.5, -6.4, 0.9, 0.9, 0.9, [-1, 0]);
      put('coffee', x, -6.4, 1.7, 1, 0.42);
    }
    // The bar with its piano
    put('bar', 25.2, -11, 1, 10, 1.15, [-1, 0]);
    put('backbar', 28.9, -11, 0.7, 10, 2.7, [-1, 0]);
    for (let i = 0; i < 6; i++) put('stool', 24, -7.2 - i * 1.55, 0.46, 0.46, 0.8);
    for (const [x, z] of [[14.8, -4.2], [19.4, -4.2], [24.4, -3.4], [14.8, -10.2], [19.2, -10.2]]) diner(c, x, z);
    put('piano', 14.4, -17.6, 2.3, 1.9, 1.1, [1, 0]);
    for (const [x, z] of [[4.4, -1], [-4.4, -1], [8.6, -20.8], [21.6, -20.8]]) put('potplant', x, z, 0.9, 0.9, 1.9);
  },
  dining(c) {
    const { put } = c;
    pillars(c, [-21, -9.5, 9.5, 21]);
    put('frontdesk', -4.8, -4.4, 1.8, 0.7, 1.15);
    // The buffet, and the open kitchen behind it
    put('buffet', 0, -10.8, 7, 1.6, 1.05);
    put('frontdesk', -20, -17.4, 14, 1, 1.15);
    put('kitchenline', -20, -20.9, 14, 0.9, 2.2);
    for (const s of [-1, 1]) for (const x of [6.4, 13.6, 17.4, 24.6, 27.6]) for (const z of [-3.6, -10]) if (!(x === 6.4 && z === -10) && !(s < 0 && x === 6.4)) diner(c, s * x, z);
    for (const x of [13.6, 18, 24.6]) diner(c, x, -17);
    for (const x of [-28.4, 28.4, -11.5, 9.4]) put('potplant', x, -20.6, 0.9, 0.9, 1.9);
  },
  spa(c) {
    const { put } = c;
    pillars(c, [-21, -9.5, 9.5, 21]);
    put('frontdesk', -4.8, -7, 3, 0.8, 1.15);
    // Warm water on the left, with places to lie down
    put('jacuzzi', -15.4, -10, 6, 4.4, 0.6);
    put('jacuzzi', -25.4, -10, 4, 4.4, 0.6);
    for (let i = 0; i < 6; i++) put('deckchair', -26.6 + i * 2.6, -2.2, 0.8, 1.8, 0.5, [0, -1]);
    // Rooms for massages
    for (let i = 0; i < 4; i++) {
      const x = -27.4 + i * 5;
      put('wall', x + 2.4, -19.2, 0.14, 5.6, wallHeight);
      put('massage', x, -19.275, 0.9, 2.35, 0.8, [0, 1]);
      put('potplant', x - 1.5, -21.4, 0.6, 0.6, 1.4);
    }
    // The gym on the right
    put('mat', 18.6, -11, 19, 18, 0, [0, 1], { air: true });
    for (let i = 0; i < 5; i++) put('treadmill', 12.4 + i * 3.4, -2.6, 0.95, 2, 1.45, [0, 1]);
    for (const x of [13.6, 18, 24.4]) put('bench', x, -9.6, 0.8, 1.9, 1.2, [0, 1]);
    put('dumbbells', 28.8, -10, 0.7, 5, 1.2, [-1, 0]);
    for (const x of [13, 16.4, 19.8]) put('bike', x, -16.4, 0.7, 1.4, 1.3, [0, 1]);
    put('mirror', 20, -21.8, 16, 0.12, 2.6, [0, 1]);
  },
};

// `row` is the place of the building among those of its resort.
export function resortFloor(use, level, levels, gates = [], row = 0) {
  const c = collector();
  if (level) upper(c, level, levels, gates, row);
  else uses[use](c);
  return { items: c.items, suites: c.suites };
}
// The suite around a point of an upper floor, or nothing in the corridor
export const suiteAt = (suites, x, z) => suites.find((o) => abs(x - o.x) < o.w / 2 && abs(z - o.z) < o.d / 2 - 0.08);
// The room somebody is in: a suite, the corridor or the ground floor
export function zoneAt(level, x, z) {
  if (!level) return 'ground';
  if (z > -front) return z > -balcony ? 'balcony' : 'suite';
  return z > -hall || abs(x) < core ? 'hall' : 'suite';
}
