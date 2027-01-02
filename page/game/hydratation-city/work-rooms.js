// What stands inside the buildings where people work, floor by floor: offices, the
// hospital, the police station, the counters of the airports and the garages. They are
// as wide and as deep as the building outside, and their windows are where its glass is.
// Coordinates and pieces as in home-rooms.js. A floor is only worked out when somebody
// asks for it, see visit(). No Three.js here, the room server runs it too.
import { dice, sheet, shrink } from './home-rooms.js';
const { abs, floor, max, min, round } = Math;

// The landing takes `core` metres at the back, between the two rooms at the corners.
const core = 7, left = -4.5, right = 6.6, aisle = 1.5;
const rect = (x0, x1, z0, z1) => shrink({ x0: min(x0, x1), x1: max(x0, x1), z0: min(z0, z1), z1: max(z0, z1) });

// Windows in the outer sides of a room: from wall to wall in a front of glass,
// one beside the other in a front of stone
function lit(c, r, sides, glass) {
  for (const side of sides) {
    const long = side === 'f' || side === 'b', [from, to] = long ? [r.x0, r.x1] : [r.z0, r.z1], span = to - from;
    if (span < 1.3) continue;
    const n = glass ? 1 : max(1, floor(span / 2.6));
    for (let i = 0; i < n; i++) c.pane(side, from + (span * (i + 0.5)) / n, glass ? span - 0.3 : min(1.7, span / n - 0.7), glass ? 0.35 : 0.85, glass ? 2.85 : 2.6, r);
  }
}
// The same piece again and again, with equal space between them
function rows(c, r, kind, w, d, h, { gx = 1.15, gz = 1.15, face, most = 99, ...more } = {}) {
  const wide = r.x1 - r.x0, deep = r.z1 - r.z0, nx = floor((wide - gx) / (w + gx)), nz = floor((deep - gz) / (d + gz));
  let n = 0;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx && n < most; i++) {
    const sx = (wide - nx * w) / (nx + 1), sz = (deep - nz * d) / (nz + 1);
    if (c.stand(r, kind, r.x0 + sx + w / 2 + i * (w + sx), r.z1 - sz - d / 2 - j * (d + sz), w, d, h, face, more)) n++;
  }
  return n;
}
// Two sofas that look at each other
function sitting(c, r, x, z) {
  if (!c.stand(r, 'coffee', x, z, 1.3, 0.75, 0.42)) return;
  c.put('rug', x, z, 4, 3.8, 0, [0, 1], { air: true });
  for (const s of [-1, 1]) c.stand(r, 'sofa3', x, z + s * 1.82, 2.4, 0.95, 0.9, [0, -s]);
  c.stand(r, 'armchair', x + 1.95, z, 0.86, 0.86, 0.9, [-1, 0]);
}

// ------------------------------------------------------------------- The rooms
// What a room has on the side of the corridor, and its floor
const sorts = {
  meeting: { wall: 'glass' }, boss: { wall: 'glass' }, pair: { wall: 'glass' }, interview: { wall: 'glass' }, class: { wall: 'glass' }, scan: { wall: 'glass', ground: 'stone' },
  cell: { wall: 'bars', ground: 'stone' }, nurse: { wall: null, ground: 'stone' }, toilets: { ground: 'bath' }, pantry: { ground: 'stone' }, surgery: { ground: 'bath' },
  lab: { ground: 'bath' }, patient: { ground: 'wood' }, exam: { ground: 'stone' }, pharmacy: { ground: 'stone' }, server: { ground: 'stone' }, gym: {},
};
const all = ['b', 'l', 'r', 'f'];
const fills = {
  meeting(c, r) {
    for (const w of [6, 5.2, 4.4, 3.6, 2.8, 2.1]) if (c.centre(r, 'meeting', w, 2.6, 0.75, { ring: 0.88 })) break;
    c.fit(r, 'screen', all, 1.8, 0.1, 2, { reach: 0, where: 'middle' });
    c.fit(r, 'whiteboard', all, 1.8, 0.1, 2, { reach: 0, where: 'middle' });
    c.plants(r, 1);
  },
  boss(c, r) {
    c.study(r);
    if ((r.x1 - r.x0) * (r.z1 - r.z0) > 26) sitting(c, r, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2), c.fit(r, 'minibar', all, 1.8, 0.6, 1.1, { reach: 0.8 });
    c.fit(r, 'cabinet', all, 0.9, 0.45, 1.1, { reach: 0.6 });
  },
  pair(c, r) {
    for (let i = 0; i < 3; i++) c.fit(r, 'desk', i % 2 ? ['r', 'l', 'f', 'b'] : ['l', 'r', 'f', 'b'], 1.6, 0.65, 0.76, { reach: 0.95, where: 'middle' });
    c.fit(r, 'cabinet', all, 0.9, 0.45, 1.1, { reach: 0.6 }), c.fit(r, 'shelf', all, 1.6, 0.36, 2.1, { reach: 0.55 });
    c.picture(r, ['l', 'r', 'b'], 1.2), c.plants(r, 1);
  },
  class(c, r) {
    c.fit(r, 'screen', ['l', 'r', 'b'], 2.6, 0.1, 2, { reach: 1.6, where: 'middle' });
    rows(c, r, 'meeting', 3.6, 2.6, 0.75, { gx: 1.05, gz: 1.05 });
    c.fit(r, 'whiteboard', all, 1.8, 0.1, 2, { reach: 0, where: 'middle' }), c.plants(r, 2);
  },
  toilets(c, r) {
    c.fit(r, 'vanity', all, 1.4, 0.52, 0.88, { reach: 0.7 }) ?? c.fit(r, 'vanity', all, 0.7, 0.42, 0.88, { reach: 0.5 });
    for (let i = 0; i < 4; i++) c.fit(r, 'stall', i ? all : ['b', 'f', 'l', 'r'], 0.96, 1.4, 2.1, { reach: 0.66 });
  },
  pantry(c, r) {
    c.kitchen(r, all, true);
    for (let i = 0; i < 2; i++) c.centre(r, 'table4', 2.1, 2.1, 0.76, { ring: 0.85 });
    c.fit(r, 'vending', all, 1, 0.8, 1.9, { reach: 0.7 }), c.plants(r, 1);
  },
  copy(c, r) {
    c.fit(r, 'copier', all, 1.1, 0.7, 1.15, { reach: 0.8 });
    for (let i = 0; i < 4; i++) c.fit(r, i % 2 ? 'stock' : 'cabinet', all, i % 2 ? 1.6 : 0.9, 0.45, i % 2 ? 2.1 : 1.1, { reach: 0.6 });
  },
  store(c, r) {
    for (let i = 0; i < 6; i++) c.fit(r, 'stock', all, 1.8, 0.5, 2.1, { reach: 0.7 }) ?? c.fit(r, 'stock', all, 1.1, 0.45, 2.1, { reach: 0.6 });
  },
  server(c, r) {
    rows(c, r, 'rack', 0.7, 0.95, 2.1, { gx: 0.02, gz: 1.1, most: 12 }) || c.fit(r, 'rack', all, 0.7, 0.95, 2.1);
    c.fit(r, 'desk', all, 1.3, 0.62, 0.76, { reach: 0.95 });
  },
  lounge(c, r) {
    sitting(c, r, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2);
    c.fit(r, 'cooler', all, 0.4, 0.4, 1.3, { reach: 0.5 }), c.fit(r, 'shelf', all, 1.6, 0.36, 2.1, { reach: 0.55 }), c.picture(r, all, 1.5), c.plants(r, 2);
  },
  gym: (c, r) => c.gym(r),
  // Hospital
  patient(c, r) {
    for (let i = 0; i < 2; i++) if (c.fit(r, 'wardbed', ['l', 'r', 'b', 'f'], 1.05, 2.15, 0.9, { reach: 0.75, where: 'middle' })) c.fit(r, 'cart', all, 0.5, 0.45, 1.5, { reach: 0.3 });
    c.fit(r, 'armchair', all, 0.86, 0.84, 0.9, { reach: 0.7 }), c.fit(r, 'wardrobe', all, 1.2, 0.46, 2.1, { reach: 0.6 }), c.picture(r, ['l', 'r', 'b'], 1.1);
  },
  exam(c, r) {
    c.fit(r, 'wardbed', ['l', 'r', 'b'], 1.05, 2.15, 0.9, { reach: 0.75, where: 'middle' });
    c.fit(r, 'desk', all, 1.3, 0.62, 0.76, { reach: 0.95 }), c.fit(r, 'medicine', all, 1.1, 0.42, 1.9, { reach: 0.6 }), c.fit(r, 'cart', all, 0.5, 0.45, 1.5, { reach: 0.3 }), c.fit(r, 'armchair', all, 0.86, 0.84, 0.9, { reach: 0.7 });
  },
  scan(c, r) {
    c.centre(r, 'scanner', 2.2, 3.6, 2, { ring: 0.75 }) ?? c.centre(r, 'optable', 0.9, 2.1, 1, { ring: 0.7 });
    c.fit(r, 'desk', all, 1.3, 0.62, 0.76, { reach: 0.95 }), c.fit(r, 'medicine', all, 1.1, 0.42, 1.9, { reach: 0.6 });
  },
  surgery(c, r) {
    c.centre(r, 'optable', 0.9, 2.1, 1, { ring: 1.1 });
    for (let i = 0; i < 2; i++) c.fit(r, 'cart', all, 0.5, 0.45, 1.5, { reach: 0.3 });
    c.fit(r, 'medicine', all, 1.6, 0.42, 1.9, { reach: 0.6 }), c.fit(r, 'labbench', all, 2.4, 0.7, 0.92, { reach: 0.8 }), c.fit(r, 'screen', all, 1.4, 0.1, 2, { reach: 0, where: 'middle' });
  },
  lab(c, r) {
    for (let i = 0; i < 3; i++) c.fit(r, 'labbench', all, 2.4, 0.7, 0.92, { reach: 0.85 }) ?? c.fit(r, 'labbench', all, 1.5, 0.7, 0.92, { reach: 0.8 });
    c.fit(r, 'medicine', all, 1.1, 0.42, 1.9, { reach: 0.6 }), c.fit(r, 'fridge', all, 0.74, 0.7, 1.92, { reach: 0.7 });
  },
  pharmacy(c, r) {
    for (let i = 0; i < 5; i++) c.fit(r, 'medicine', all, 1.5, 0.42, 1.9, { reach: 0.65 });
    c.fit(r, 'desk', all, 1.3, 0.62, 0.76, { reach: 0.95 });
  },
  nurse(c, r, side) {
    const s = side === 'l' ? 1 : -1, x = s > 0 ? r.x0 + 0.5 : r.x1 - 0.5, z = (r.z0 + r.z1) / 2;
    c.stand(r, 'frontdesk', x, z, 0.8, min(3, r.z1 - r.z0 - 1.8), 1.1, [-s, 0]);
    c.fit(r, 'medicine', [side === 'l' ? 'r' : 'l', 'b', 'f'], 1.5, 0.42, 1.9, { reach: 0.6 }), c.fit(r, 'cart', ['b', 'f'], 0.5, 0.45, 1.5, { reach: 0.3 });
  },
  // Police
  interview(c, r) {
    c.centre(r, 'meeting', 2.1, 2.6, 0.75, { ring: 0.85 }), c.fit(r, 'screen', all, 1.4, 0.1, 2, { reach: 0, where: 'middle' });
  },
  cell(c, r) {
    c.fit(r, 'bunk', all, 2, 0.85, 1.7, { reach: 0.7 }), c.fit(r, 'toilet', ['b', 'f', 'l', 'r'], 0.45, 0.66, 0.8, { reach: 0.5 }), c.fit(r, 'vanity', all, 0.55, 0.4, 0.88, { reach: 0.45 });
  },
  lockers(c, r) {
    for (let i = 0; i < 5; i++) c.fit(r, 'locker', all, 1.6, 0.5, 2, { reach: 0.8 });
    c.centre(r, 'waitrow', 1.8, 0.6, 0.5, { ring: 0.75 });
  },
  armoury(c, r) {
    for (let i = 0; i < 4; i++) c.fit(r, i % 2 ? 'locker' : 'guns', all, 1.6, 0.5, 2, { reach: 0.7 });
    c.centre(r, 'labbench', 1.5, 0.7, 0.92, { ring: 0.8 });
  },
  evidence: (c, r) => fills.store(c, r),
};

// A floor around its landing: rooms or one open hall at the front, rooms along both
// sides, a corridor in front of them, and more rooms in the middle without daylight.
// `hall` is how deep the open part at the front is.
function ring(c, { W, D, glass, ground = 'carpet', hall, deep = 5, front = ['pair'], side = ['pair'], inner = ['toilets'], corner = ['meeting', 'boss'], turn = 0 }) {
  const L = W / 2, slim = L < 12.5, S = slim ? 3.8 : 4.6, way = slim ? 1.7 : 2.2, z1 = -D + core, R = hall ?? deep;
  const pick = (list, i) => list[(i + turn) % list.length];
  c.floors.push({ what: ground, x0: -L, x1: L, z0: -D, z1: 0 });
  c.clear(-3.9, 6.3, -D + 2.2, -D + 3.6), c.clear(-1.1, 1.1, -D + 2.2, -R);
  const todo = [];
  const room = (kind, r, lights, back) => {
    const what = sorts[kind]?.ground;
    if (what && what !== ground) c.floors.push({ what, ...r, x0: r.x0 - 0.06, x1: r.x1 + 0.06, z0: r.z0 - 0.06, z1: r.z1 + 0.06, over: true });
    if (kind !== 'toilets') lit(c, r, lights, glass);
    todo.push(() => fills[kind](c, r, back));
  };
  const screen = (kind, along, line, a, b, openings) => {
    const w = sorts[kind]?.wall;
    if (w !== null) c.wall(along, line, a, b, openings, w ? 0.1 : undefined, w ?? 'wall');
  };
  // At the corners behind, with doors on the landing
  for (const [i, s] of [-1, 1].entries()) {
    const from = s < 0 ? left : right;
    if (abs(s * L - from) < 2.6) continue;
    screen(corner[i], false, from, -D, z1, [{ at: z1 - 1.1, leaf: s }]);
    c.wall(true, z1, from, s * L);
    room(corner[i], rect(from, s * L, -D, z1), ['b', s < 0 ? 'l' : 'r'], s < 0 ? 'r' : 'l');
  }
  if (!hall) {
    const n = max(2, floor(W / (deep > 6 ? 8.6 : S + 1.75))), span = W / n;
    for (let i = 0; i < n; i++) {
      const kind = pick(front, i), x0 = -L + i * span;
      const at = i < n / 2 ? x0 + span - 0.85 : x0 + 0.85;
      screen(kind, true, -R, x0, x0 + span, [{ at, leaf: 1, hinge: i < n / 2 ? 1 : -1 }]);
      if (i) c.wall(false, x0, -R, 0);
      room(kind, rect(x0, x0 + span, -R, 0), ['f', !i && 'l', i === n - 1 && 'r'].filter(Boolean), 'b');
    }
  }
  const long = -R - z1, m = max(1, round(long / 4.6)), step = long / m;
  for (const s of [-1, 1]) {
    for (let i = 0; i < m; i++) {
      const kind = pick(side, i * 2 + (s > 0 ? 1 : 0)), z0 = z1 + i * step;
      screen(kind, false, s * (L - S), z0, z0 + step, [{ at: z0 + 0.95, leaf: s }]);
      if (i) c.wall(true, z0, s * (L - S), s * L);
      room(kind, rect(s * (L - S), s * L, z0, z0 + step), [s < 0 ? 'l' : 'r'], s < 0 ? 'r' : 'l');
    }
    if (hall) c.wall(true, -R, s * (L - S), s * L);
  }
  const a = z1 + 1.9, b = hall ? -R : -R - way, q = L - S - way - aisle, k = max(1, round((b - a) / 4.5));
  let n = 0;
  if (q > 2.6 && b - a > 2.6) for (const s of [-1, 1]) {
    const cut = q > 8.4 ? 2 : 1, edge = s * (aisle + q);
    for (let i = 0; i < k; i++) for (let j = 0; j < cut; j++) {
      // The first ones are beside the landing.
      const kind = i || j ? pick(inner.slice(2), n++) : inner[s < 0 ? 0 : 1], z0 = a + ((b - a) * i) / k, z2 = a + ((b - a) * (i + 1)) / k;
      const x0 = s * (aisle + (q * j) / cut), x1 = s * (aisle + (q * (j + 1)) / cut), out = j ? edge : x0;
      screen(kind, false, out, z0, z2, [{ at: z0 + 0.95, leaf: j ? -s : s }]);
      if (cut > 1 && j) c.wall(false, x0, z0, z2);
      room(kind, rect(x0, x1, z0, z2), [], (j ? -s : s) > 0 ? 'l' : 'r');
    }
    if (cut < 2) c.wall(false, edge, a, b);
    for (let i = 0; i <= k; i++) c.wall(true, a + ((b - a) * i) / k, s * aisle, edge);
  }
  // The landing
  const land = { x0: left + 0.1, x1: right - 0.1, z0: -D + 2.2, z1 };
  c.fit(land, 'potplant', ['l', 'r'], 0.6, 0.6, 1.5, { reach: 0, where: 'ends' });
  return () => todo.forEach((work) => work());
}

// ------------------------------------------------------------- The front halls
const sides = (L, P, glass, door, bank) => (c) => {
  const gap = door ? 1.75 : 0;
  for (const s of [-1, 1]) {
    const r = rect(s * gap, s * L, -P, 0);
    // The vault of the bank stands at a wall.
    if (s > 0 && bank) lit(c, r, ['f'], glass), lit(c, { ...r, z1: -7.1 }, ['r'], glass);
    else lit(c, r, ['f', s < 0 ? 'l' : 'r'], glass);
  }
};
function desks(c, L, P, seed, level) {
  const s = dice(seed, level, 3) < 0.5 ? -1 : 1, deep = 5.4, wide = min(6.4, L - 3);
  // A meeting room of glass in one corner
  const r = rect(s * (L - wide), s * L, -deep, 0);
  c.wall(false, s * (L - wide), -deep, 0, [{ at: -deep + 1, leaf: s }], 0.1, 'glass'), c.wall(true, -deep, s * (L - wide), s * L, [], 0.1, 'glass');
  fills.meeting(c, r);
  const far = rect(-s * 1.2, -s * L, -P, 0), near = rect(s * 1.2, s * L, -P, -deep - 1);
  const rest = P > 13 ? 5.2 : 0;
  if (rest) sitting(c, far, -s * (L / 2 + 0.6), -P + 2.9);
  rows(c, { ...far, z0: -P + rest }, 'pod', 3.2, 2.6, 0.76, { gx: 1.15, gz: 1.1 });
  rows(c, near, 'pod', 3.2, 2.6, 0.76, { gx: 1.15, gz: 1.1 });
  for (const q of [far, near]) c.fit(q, 'cabinet', ['b', 'l', 'r'], 1.8, 0.45, 1.1, { reach: 0.5 }), c.fit(q, 'cooler', ['b'], 0.4, 0.4, 1.3, { reach: 0.5 }), c.plants(q, 3);
}
function studio(c, L, P) {
  for (const s of [-1, 1]) {
    const r = rect(s * 1.2, s * L, -P, 0);
    if (s > 0) sitting(c, r, L / 2 + 0.6, -3.2);
    rows(c, { ...r, z1: s > 0 ? -6.2 : 0 }, 'meeting', min(5.2, L - 3.8), 2.6, 0.75, { gx: 1.1, gz: 1.6 });
    for (let i = 0; i < 2; i++) c.fit(r, 'whiteboard', ['b', 'l', 'r'], 1.8, 0.1, 2, { reach: 0, where: 'middle' });
    c.fit(r, 'shelf', ['b', 'l', 'r'], 2, 0.38, 2.1, { reach: 0.6 }), c.plants(r, 4);
  }
}
function canteen(c, L, P) {
  for (const s of [-1, 1]) {
    const r = rect(s * 1.2, s * L, -P, 0);
    if (s < 0) c.stand(r, 'frontdesk', -L / 2 - 0.4, -P + 1.9, min(6, L - 3.6), 0.8, 1.1), c.fit(r, 'labbench', ['b'], min(5, L - 4), 0.7, 0.92, { reach: 0 }), c.clear(-L, -1.2, -P, -P + 3.4);
    else for (let i = 0; i < 2; i++) c.fit(r, 'vending', ['b', 'r'], 1, 0.8, 1.9, { reach: 0.8 });
    rows(c, r, 'table4', 2.1, 2.1, 0.76, { gx: 0.95, gz: 0.95 });
    c.plants(r, 4);
  }
}
function foyer(c, L, P, kind, bank) {
  const l = rect(-1.3, -L, -P, 0), r = rect(1.3, L, -P, 0), x = -max(4.4, L * 0.48);
  c.clear(-1.7, 1.7, -2.6, 0);
  c.stand(l, 'frontdesk', x, -P + 3.4, min(4.4, L - 3), 0.9, 1.15), c.clear(x - 3, x + 3, -P, -P + 2.9), c.clear(x - 2, x + 2, -P + 3.9, -P + 5.1);
  c.put('backdrop', x, -P + 0.24, min(5.4, L - 2.4), 0.2, 2.9, [0, 1], { air: true });
  if (kind === 'office') {
    for (const s of [-1, 1]) for (let z = -3.6; z > -P + 1; z -= 5.4) c.stand(s < 0 ? l : r, 'column', s * 2.4, z, 0.6, 0.6, 3.1);
    for (const s of [-1, 1]) c.put('turnstile', s * 1.32, -P - 0.7, 0.24, 1.2, 1);
    sitting(c, l, x, -3.1);
    if (bank) {
      // The vault, drawn by visit-view.js, and the counter in front of it
      c.clear(L - 2.6, L, -7, -2.6), c.put('vault', L - 0.3, -4.8, 0.6, 3.8, 2.8, [-1, 0]);
      c.stand(r, 'frontdesk', L / 2 + 0.6, -P + 1.9, min(5, L - 4), 0.8, 1.15), c.clear(1.5, L, -P + 2.3, -P + 3.4);
    } else {
      sitting(c, r, L / 2 + 0.8, -3.1);
      if (P > 9) rows(c, { ...r, z1: -5.9 }, 'table4', 2.1, 2.1, 0.76, { gx: 0.9, gz: 0.9, most: 4 });
    }
    c.picture(r, ['b'], 2);
  } else {
    rows(c, { ...r, x0: 1.6, z0: -P + 1.6 }, 'waitrow', 2.4, 0.66, 0.9, { gx: 0.95, gz: 1.3, face: [0, -1] });
    rows(c, { ...l, z0: -P + 5.2 }, 'waitrow', 2.4, 0.66, 0.9, { gx: 0.95, gz: 1.3, face: [0, -1] });
    c.put('emblem', (L + 1.5) / 2, -P + 0.14, 1.9, 0.1, 0, [0, 1], { air: true, what: kind });
    c.fit(r, 'vending', ['b', 'r'], 1, 0.8, 1.9, { reach: 0.8 });
    c.fit(r, kind === 'clinic' ? 'wardbed' : 'cabinet', ['b'], 1.05, kind === 'clinic' ? 2.15 : 0.45, 1, { reach: 0.6 });
  }
  c.fit(r, 'cooler', ['b', 'r'], 0.4, 0.4, 1.3, { reach: 0.5 });
  for (const q of [l, r]) c.plants(q, 3);
}

const officeKind = (seed, level, levels) => (!level ? 'foyer' : level === levels - 1 ? 'board' : level === 1 && levels > 5 ? 'canteen' : ['desks', 'cells', 'desks', 'studio', 'class', 'cells'][(floor(dice(seed, 7) * 6) + level) % 6]);
function tall(c, kind, o) {
  const { W, D, level, levels, seed, glass, bank } = o, L = W / 2, turn = level + floor(dice(seed, level) * 7);
  const inner = ['toilets', 'toilets', 'copy', 'meeting', 'pantry', 'server', 'store', 'lounge'];
  const room = D - core, open = min(D - core - 6.2, 24);
  const plan = (more) => ring(c, { W, D, glass, turn, inner, ...more });
  const hall = (P, door, draw, more) => { const work = plan({ hall: P, ...more }); sides(L, P, glass, door, bank && !level)(c), draw(P), work(); };
  const use = kind === 'office' ? officeKind(seed, level, levels) : kind === 'clinic' ? ['foyer', 'scan', 'surgery'][level] ?? (level === levels - 1 ? 'cells' : 'ward') : ['foyer', 'desks', 'jail', 'gear'][level] ?? (level === levels - 1 ? 'board' : 'cells');
  const ground = kind === 'office' ? 'carpet' : 'stone', corner = [['meeting', 'boss'], ['lounge', 'meeting'], ['boss', 'pair']][turn % 3];
  if (use === 'foyer') {
    if (!level && kind === 'office') c.entry = { half: 1.3, glass: true };
    const more = { office: { side: ['meeting', 'pair'], inner: ['toilets', 'toilets', 'store', 'copy', 'server', 'pantry'], corner: ['store', 'pair'] }, clinic: { side: ['exam'], inner: ['toilets', 'toilets', 'pharmacy', 'exam', 'store', 'lab'], corner: ['exam', 'store'] }, precinct: { side: ['interview', 'pair'], inner: ['toilets', 'toilets', 'cell', 'cell', 'copy', 'store'], corner: ['pair', 'store'] } }[kind];
    hall(min(room - 6.2, 12), true, (P) => foyer(c, L, P, kind, bank), { ground: 'stone', turn: 0, ...more });
  } else if (use === 'desks') hall(open, false, (P) => desks(c, L, P, seed, level), { ground: 'carpet', side: kind === 'precinct' ? ['interview', 'boss'] : ['meeting', 'boss', 'pair'], corner });
  else if (use === 'studio') hall(open, false, (P) => studio(c, L, P), { ground: 'wood', side: ['meeting', 'pair'], corner });
  else if (use === 'canteen') hall(open, false, (P) => canteen(c, L, P), { ground: 'wood', side: ['store', 'lounge'], inner: ['toilets', 'toilets', 'store', 'pantry'], corner: ['lounge', 'store'] });
  else if (use === 'class') plan({ deep: 8.6, front: ['class'], side: ['pair', 'meeting'], corner })();
  else if (use === 'board') plan({ deep: 7.4, ground: kind === 'office' ? 'wood' : ground, front: ['boss', 'meeting'], side: ['boss', 'meeting', 'lounge'], corner: ['boss', 'lounge'], turn: 0 })();
  else if (use === 'cells') plan({ ground, front: ['pair', 'boss', 'meeting'], side: ['pair', 'boss'], corner })();
  else if (use === 'scan') plan({ ground, deep: 6.6, front: ['scan', 'lab'], side: ['exam', 'lab'], inner: ['toilets', 'toilets', 'nurse', 'store', 'lab'], corner: ['lab', 'pair'] })();
  else if (use === 'surgery') plan({ ground, deep: 7, front: ['surgery'], side: ['patient'], inner: ['toilets', 'toilets', 'nurse', 'store', 'lab', 'pharmacy'], corner: ['lounge', 'store'] })();
  else if (use === 'ward') plan({ ground, front: ['patient'], side: ['patient'], inner: ['toilets', 'nurse', 'pantry', 'store', 'nurse', 'pharmacy'], corner: ['lounge', 'exam'] })();
  else if (use === 'jail') plan({ ground, front: ['interview', 'pair'], side: ['cell'], inner: ['toilets', 'cell', 'cell'], corner: ['pair', 'interview'], turn: 0 })();
  else plan({ ground, front: ['evidence', 'pair'], side: ['lockers', 'armoury'], inner: ['toilets', 'toilets', 'evidence', 'lockers'], corner: ['gym', 'armoury'] })();
}

// ------------------------------------------------------------- The low buildings
function low(c, kind, { W, D, shift }) {
  const L = W / 2, r = { x0: -L, x1: L, z0: -D, z1: 0 };
  c.ground(['terminal', 'rental'].includes(kind) ? 'stone' : 'concrete', r);
  c.clear(shift - 1.2, shift + 1.2, -2.3, 0);
  // The gates seen from the street, with a band of glass
  const gate = (x, w, band = true) => {
    c.put('shutter', x, -0.03, w, 0.06, 0, [0, -1], { air: true, band, ...(abs(shift - x) < w / 2 && { door: shift - x }) });
    if (band) for (const s of [-1, 1]) if (abs(x - shift) > 1 || w > 5) c.pane('f', x + s * (w / 4 + 0.35), w / 2 - 1.1, 1.95, 2.3, r);
  };
  const office = (x, z, s) => (c.stand(r, 'frontdesk', x, z, 2.4, 0.8, 1.1, [0, s]), c.clear(x - 1.3, x + 1.3, z - s * 1.3, z));
  if (kind === 'terminal') {
    c.entry = { half: 0.95, glass: true };
    for (const s of [-1, 1]) c.pane('f', s * (L / 2 + 0.55), L - 1.9, 0.9, 2.7, r);
    for (const s of [-1, 1]) c.stand(r, 'checkin', s * 4.6, -D + 2.1, 3, 0.9, 1.15), c.clear(s * 4.6 - 1.6, s * 4.6 + 1.6, -D, -D + 1.6);
    c.put('flights', 0, -D + 0.1, 4.4, 0.12, 0, [0, 1], { air: true });
    for (const [i, text] of ['A1', 'A2', 'V1'].entries()) c.put('sign', (i - 1) * 1.45, -D + 0.24, 1.25, 0.58, 0, [0, 1], { air: true, text, y: 1.15 });
    for (const s of [-1, 1]) for (const z of [-1.5, -3.6]) c.stand(r, 'waitrow', s * 4.6, z, 3, 0.66, 0.9, [0, 1]);
    c.fit(r, 'vending', ['l'], 1, 0.8, 1.9, { reach: 0.7 }), c.fit(r, 'cooler', ['r'], 0.4, 0.4, 1.3, { reach: 0.5 }), c.plants(r, 4);
  } else if (kind === 'rental') {
    c.entry = { half: 0.9, glass: true };
    for (const s of [-1, 1]) c.pane('f', s * 2.75, 3.1, 1.1, 2.75, r);
    office(-1.9, -D + 2.2, 1), office(1.9, -D + 2.2, 1);
    c.put('keys', 0, -D + 0.06, 3.4, 0.08, 0, [0, 1], { air: true });
    c.fit(r, 'hallsofa', ['l'], 1.9, 0.85, 0.85, { reach: 0.7 }), c.fit(r, 'rackcards', ['r'], 1.1, 0.4, 1.6, { reach: 0.6 }), c.picture(r, ['r', 'l'], 1.6), c.plants(r, 3);
  } else if (kind === 'racing') {
    c.entry = { half: 1.1, glass: true };
    for (const s of [-1, 1]) c.pane('f', s * 8.3, 7.2, 0.1, 2.95, r), c.pane('f', s * 2.6, 2.2, 0.1, 2.95, r), c.stand(r, 'racecar', s * 7.6, -3.9, 2.1, 4.6, 1.1, [s * 0.0001, 1], { tone: s > 0 ? 0xc62f2a : 0x2a6fc6 });
    office(0, -D + 2.4, 1);
    c.fit(r, 'trophies', ['b'], 2.6, 0.45, 2.1, { reach: 0.7, where: 'middle' });
    for (const s of ['l', 'r']) c.fit(r, 'tyres', [s], 2.2, 0.75, 1.7, { reach: 0.6, where: 'low' }), c.fit(r, 'toolbox', [s, 'b'], 1.5, 0.6, 1.1, { reach: 0.6 });
    for (let i = 0; i < 3; i++) c.fit(r, 'simulator', ['b'], 0.9, 1.7, 1.4, { reach: 0.7 });
    c.fit(r, 'hallsofa', ['b', 'l'], 1.9, 0.85, 0.85, { reach: 0.7 }), c.picture(r, ['l', 'r'], 2), c.plants(r, 2);
  } else if (kind === 'mechanic') {
    const at = W > 20 ? [-8, 0, 8] : [-4, 4];
    for (const x of at) gate(x, W > 20 ? 7 : 5.8);
    c.entry = { half: 0.5, wicket: true };
    for (const x of at) if (abs(x - shift) > 1) c.stand(r, 'hoist', x, -D * 0.5 - 0.1, 3.1, 4.6, 2.6, [0, 1], { tone: x < 0 ? 0xd9902f : 0x3f7fb5 });
    if (W > 20) office(0, -D + 2.4, 1);
    else office(shift - 2.2, -D + 1.9, 1);
    for (let i = 0; i < 2; i++) for (const s of ['l', 'r', 'b']) c.fit(r, ['tyres', 'toolbox'][i], [s], i ? 1.5 : 2.2, i ? 0.6 : 0.75, i ? 1.1 : 1.7, { reach: 0.6 });
    c.fit(r, 'workbench', ['b', 'l', 'r'], 2.4, 0.75, 0.95, { reach: 0.8 }), c.fit(r, 'hallsofa', ['b', 'l', 'r'], 1.9, 0.85, 0.85, { reach: 0.7 }), c.fit(r, 'cooler', ['b', 'l', 'r'], 0.4, 0.4, 1.3, { reach: 0.5 });
  } else if (kind === 'cargo') {
    gate(-4, 5.4);
    c.entry = { half: 0.95, glass: true };
    for (const s of [-1, 1]) c.pane('f', shift + s * 1.85, 1.5, 0.1, 2.6, r);
    // The office of the dispatcher behind glass
    c.wall(false, 1.1, -D, -3.4, [], 0.1, 'glass'), c.clear(1.1, 2.4, -3.4, 0);
    office(5.2, -D + 2.3, 1), c.fit({ ...r, x0: 1.2 }, 'cabinet', ['b', 'r'], 0.9, 0.45, 1.1, { reach: 0.5 }), c.fit({ ...r, x0: 1.2 }, 'hallsofa', ['r'], 1.9, 0.85, 0.85, { reach: 0.7 }), c.picture({ ...r, x0: 1.2 }, ['r', 'b'], 1.6);
    const hall = { ...r, x1: 1 };
    for (let i = 0; i < 3; i++) c.fit(hall, 'racking', ['b', 'l'], 2.6, 0.95, 2.7, { reach: 0.95 });
    c.stand(hall, 'forklift', -4.2, -3, 1.3, 2.5, 2.1, [0, -1]), c.fit(hall, 'crates', ['l', 'b'], 1.1, 1.1, 1.2, { reach: 0.3 });
    c.plants({ ...r, x0: 1.2 }, 2);
  } else {
    for (const s of [-1, 1]) gate(s * 4.9, 3.6, false);
    c.pane('f', -2.05, 1.9, 1, 2.3, r), c.pane('f', 2.05, 1.9, 1, 2.3, r);
    c.entry = { half: 0.5 };
    for (const s of ['l', 'r']) c.fit(r, 'racking', [s], 2.6, 0.95, 2.7, { reach: 0.9 }), c.fit(r, 'crates', [s, 'b'], 1.1, 1.1, 1.2, { reach: 0.3 });
    c.stand(r, 'workbench', 0, -4.2, 2.4, 0.9, 0.95);
    // Whoever sells stands behind it, see `smuggler` in addresses.js.
    c.stand(r, 'seller', 0, -5.15, 0.55, 0.48, 1.45), c.fit(r, 'safe', ['b'], 0.9, 0.75, 1.3, { reach: 0.7 }), c.fit(r, 'hallsofa', ['b', 'l', 'r'], 1.9, 0.85, 0.85, { reach: 0.7 }), c.fit(r, 'crates', ['b'], 1.1, 1.1, 1.2, { reach: 0.3 });
  }
}

// What may go when it stands in the way, after the pieces that homes have
const spare = ['cooler', 'copier', 'cabinet', 'locker', 'stock', 'cart', 'sofa3', 'medicine', 'tyres', 'vending', 'labbench', 'waitrow', 'meeting', 'pod', 'wardbed'];
// The plan of one floor: { work, width, depth, items, floors, windows, units, entry }.
// `plate` is what towers.js says of this floor.
export function workFloor(kind, { width, depth, level, levels, seed, shift = 0, bank, plate }) {
  const c = sheet(), W = plate?.width ?? width, high = ['office', 'clinic', 'precinct'].includes(kind);
  if (high) tall(c, kind, { W, D: depth, level, levels, seed, bank, glass: plate?.glass }), !level && (c.entry ??= { half: 1.3, glass: true });
  else low(c, kind, { W, D: depth, shift });
  if (levels > 1) c.stairs(depth), c.tidy(W, depth, 0, -depth + 3.1, spare), c.items.pop();
  else c.tidy(W, depth, shift, -0.9, spare);
  return { work: kind, width: W, depth, items: c.items, floors: c.floors, windows: c.windows, units: [], entry: c.entry && { at: shift, ...c.entry } };
}
