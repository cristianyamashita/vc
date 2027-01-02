// The inside of the beach houses, all with the same plan: living room, kitchen
// and bathroom below, bedroom and a small lounge above, a deck towards the sea
// and a terrace beside the upper floor. Local metres from the middle of the
// house, the sea is on the +z side. The drawing, the feet, the camera and the
// shots use the same list, through house-plan.js. No Three.js here, the room
// server runs it too.
const { abs, cos, hypot, max, min, sin } = Math;

export const low = 0.41, high = 4.017;
export const ground = { x: 7.5, z: 4.5, top: 3.7 }, upper = { x0: -7.206, x1: 3.374, z: 3.89, top: 7.41 };
// Above this it is the roof, which belongs to roofs.js.
export const eaves = 7.3;
export const stair = { z: -2.97, half: 0.75, foot: -5.6, top: 0.2, steps: 20 };
export const deck = { x: 7.45, from: 4.5, to: 7.3, back: -5.75, step: 0.34, rise: 0.17 };
export const terrace = { x0: -6.8, x1: 6.8, z: 4.79, rail: 1.05, edge: { x: 7.96, z: 5.28 } };
const thick = 0.2;

// ------------------------------------------------------------- Outer walls
// Each one runs along x or z at `at`. Its holes are [from, to, low, high, what].
const wall = (level, axis, at, from, to, holes) => ({ level, axis, at, from, to, holes });
const g = ground.x - thick / 2, f = ground.z - thick / 2, u = upper.z - thick / 2;
export const outer = [
  wall(0, 'x', f, -7.5, 7.5, [[-7.2, -2, 0.04, 2.75, 'glass'], [-2, 0, 0, 2.75, 'door'], [0, 7.2, 0.04, 2.75, 'glass']]),
  wall(0, 'x', -f, -7.5, 7.5, [[1.6, 2.8, 0, 2.2, 'door']]),
  wall(0, 'z', -g, -4.3, 4.3, [[-1.5, 1, 0.85, 2.6, 'glass']]),
  wall(0, 'z', g, -4.3, 4.3, [[-2.9, -2.2, 1.6, 2.4, 'glass'], [-1.1, 0.7, 1.15, 2.5, 'glass'], [1.7, 3.9, 0.85, 2.6, 'glass']]),
  wall(1, 'x', u, upper.x0, upper.x1, [[-6.9, -4.6, 0.04, 2.75, 'glass'], [-4.6, -2.6, 0, 2.75, 'door'], [-2.6, 0, 0.04, 2.75, 'glass'], [0.45, 3.05, 0.04, 2.75, 'glass']]),
  wall(1, 'x', -u, upper.x0, upper.x1, [[-4.8, -1.2, 1.5, 2.6, 'glass'], [0.9, 2.9, 0.85, 2.6, 'glass']]),
  wall(1, 'z', upper.x0 + thick / 2, 0.2 - upper.z, upper.z - 0.2, [[0.9, 3.2, 0.85, 2.6, 'glass']]),
  wall(1, 'z', upper.x1 - thick / 2, 0.2 - upper.z, upper.z - 0.2, [[-1.8, 0, 0, 2.75, 'door']]),
];

// ------------------------------------------------------- Rooms and furniture
// Like the pieces of the resorts: the middle, the size and the way they face.
const floors = [[], []];
const put = (level) => (kind, x, z, w, d, h, face = [0, 1], more) => floors[level].push({ kind, x, z, w, d, h, fx: face[0], fz: face[1], ...more });
const down = put(0), up = put(1), air = { air: true }, full = [ground.top - low, upper.top - high];
// The flight is open to the living room, with a low side that climbs with it.
down('wall', -2.65, -4.01, 5.9, 0.58, full[0]);
down('flank', -2.7, -2.16, 5.8, 0.12, 0.9);
down('wall', 0.26, -2.97, 0.12, 1.5, full[0]);
// Bathroom
down('wall', 4.5, -3.95, 0.14, 0.7, full[0]);
down('wall', 4.5, -2.22, 0.14, 0.56, full[0]);
down('header', 4.5, -3.05, 0.14, 1.1, full[0], [1, 0], { ...air, low: 2.2 });
down('wall', 5.93, -1.94, 3, 0.14, full[0]);
down('bathfloor', 5.93, -3.2, 2.8, 2.5, 0, [0, 1], air);
down('shower', 6.85, -3.8, 1, 1, 2.1, [-1, 0]);
down('toilet', 6.55, -2.4, 0.45, 0.75, 0.8, [0, -1]);
down('vanity', 5.4, -4.01, 1.3, 0.56, 0.9);
// Entrance
down('console', 0.56, -3.3, 0.4, 1.3, 0.85, [1, 0]);
down('potplant', 3.95, -3.95, 0.6, 0.6, 1.4);
down('rug', 2.2, -3.3, 1.5, 1.7, 0, [0, 1], air);
// Living room: the sofa looks through the glass at the sea.
down('rug', -3.6, 0.6, 5.2, 3.6, 0, [0, 1], air);
down('sofa3', -3.6, -1.55, 3, 1, 0.9);
down('coffee', -3.6, 0.45, 1.5, 0.8, 0.42);
down('armchair', -5.6, 0.6, 0.86, 0.84, 0.9, [1, 0]);
down('armchair', -1.4, 0.6, 0.86, 0.84, 0.9, [-1, 0]);
down('tv', -7.18, 2.55, 0.4, 2.2, 0.6, [1, 0]);
down('potplant', -6.95, 3.95, 0.6, 0.6, 1.5);
down('potplant', 1.4, 3.95, 0.6, 0.6, 1.3);
// Kitchen and the table
down('fridge', 4.85, -1.49, 0.78, 0.74, 1.95);
down('counter', 6.32, -1.55, 2.16, 0.64, 0.92, [0, 1], { sink: true });
down('counter', 7.08, 0.02, 0.64, 2.5, 0.92, [-1, 0], { stove: true });
down('table4', 4.5, 2.6, 2.1, 2.1, 0.76);
// Bedroom, with its foot towards the sea
up('wall', -3.45, -2.16, 7.3, 0.12, full[1]);
up('wall', 0.26, -1.98, 0.12, 0.3, full[1]);
up('wall', 0.26, 1.52, 0.12, 4.54, full[1]);
up('header', 0.26, -1.29, 0.12, 1.08, full[1], [1, 0], { ...air, low: 2.2 });
up('rug', -3.9, 0.2, 3.6, 3, 0, [0, 1], air);
up('kingbed', -3.9, -0.825, 2.1, 2.45, 0.75);
for (const s of [-1, 1]) up('nightstand', -3.9 + s * 1.36, -1.8, 0.5, 0.5, 0.6);
up('wardrobe', -6.7, -1, 0.6, 1.9, 2.3, [1, 0]);
up('armchair', -0.75, 2.75, 0.86, 0.84, 0.9, [-1, 0]);
up('potplant', -6.65, 3.3, 0.6, 0.6, 1.4);
// Upstairs lounge and the way to the terrace
up('rug', 1.75, 1.9, 2.4, 2.6, 0, [0, 1], air);
up('hallsofa', 1.75, 0.95, 2, 0.9, 0.9);
up('coffee', 1.75, 2.35, 1.1, 0.6, 0.42);
up('painting', 0.35, 1.4, 0.06, 1.6, 0, [1, 0], air);
up('potplant', 2.85, -3.3, 0.6, 0.6, 1.3);
// Terrace
for (const x of [4.55, 6]) up('deckchair', x, 3, 0.72, 1.5, 0.5);
up('sidetable', 5.28, 2.75, 0.46, 0.46, 0.5);
up('table4', 5.2, -2.3, 2.1, 2.1, 0.76);
for (const s of [-1, 1]) for (const x of [3.935, 6.819]) up('post', x, s * 3.807, 0.18, 0.18, 2.95);
// On the deck, for those who stay outside
export const outdoors = [
  ...[-3.6, -2.3, 2.6, 3.9].map((x) => ({ kind: 'deckchair', x, z: 6.15, w: 0.72, d: 1.5, h: 0.5, fx: 0, fz: 1 })),
  ...[-2.95, 3.25].map((x) => ({ kind: 'sidetable', x, z: 5.95, w: 0.46, d: 0.46, h: 0.5, fx: 0, fz: 1 })),
  ...[-1, 1].map((s) => ({ kind: 'flowerbed', x: s * 6.2, z: 5.1, w: 2.2, d: 0.8, h: 0.58, fx: 0, fz: 1 })),
  ...[-5.2, -1.2, 5.6].map((x) => ({ kind: 'flowerbed', x, z: -5.15, w: 2.4, d: 0.7, h: 0.58, fx: 0, fz: 1 })),
];
export const items = floors;

// Hinges and where each leaf opens, see leaf-view.js. The order is the bit of
// the door in the world, below first.
const leaf = (level, x, z, along, width, h, hinge, swing, glass) => ({
  level, kind: 'leaf', x, z, w: along ? width : 0.12, d: along ? 0.12 : width, h, glass, frame: !glass,
  hinge: along ? [hinge, 0] : [0, hinge], swing: along ? [0, swing] : [swing, 0],
});
export const doors = [
  leaf(0, 2.2, -f, true, 1.2, 2.2, -1, 1),
  leaf(0, -1, f, true, 2, 2.75, 1, -1, true),
  leaf(0, 4.5, -3.05, false, 1.1, 2.2, -1, 1),
  leaf(1, 0.26, -1.29, false, 1.08, 2.2, 1, -1),
  leaf(1, -3.6, u, true, 2, 2.75, 1, -1, true),
  leaf(1, upper.x1 - thick / 2, -0.9, false, 1.8, 2.75, -1, -1, true),
].map((o, i) => ({ ...o, bit: 1 << i }));
export const entry = { x: 2.2, z: -6.9 };

// ---------------------------------------------------------------- Collisions
const rect = (x, z, w, d) => ({ x, z, w, d });
// An outer wall without its doors
const parts = ({ axis, at, from, to, holes }) => {
  const list = [], add = (a, b) => b > a && list.push(axis === 'x' ? rect((a + b) / 2, at, b - a, thick) : rect(at, (a + b) / 2, thick, b - a));
  let a = from;
  for (const [x0, x1, , , what] of holes) if (what === 'door') add(a, x0), (a = x1);
  add(a, to);
  return list;
};
const solid = [0, 1].map((level) => [...outer.filter((o) => o.level === level).flatMap(parts), ...floors[level].filter((o) => !o.air)]);
const hit = (o, x, z, r) => abs(o.x - x) < o.w / 2 + r && abs(o.z - z) < o.d / 2 + r;
const onStair = (x, z) => abs(z - stair.z) <= stair.half && x >= stair.foot && x <= stair.top;
const underFlight = (x, z, r) => abs(z - stair.z) <= stair.half + r && x >= stair.foot && x <= stair.top;
export const rise = (x) => low + ((high - low) * (x - stair.foot)) / (stair.top - stair.foot);
const shut = (level, open, x, z, r) => doors.some((o) => o.level === level && !(open & o.bit) && hit(o, x, z, r));
const inUpper = (x, z, r = 0) => x > upper.x0 - r && x < upper.x1 + r && abs(z) < upper.z + r;
const onTerrace = (x, z, r) => x > terrace.x0 + r && x < terrace.x1 - r && abs(z) < terrace.z - r - 0.03;
export const onDeck = (x, z, r = 0) => abs(x) < deck.x + r && ((z > 0 && z < deck.to + r) || (z < 0 && z > deck.back - r));

export function step(b, p, X, Z, r, open = 0) {
  const x = X - b.x, z = Z - b.z, above = p.floor === 'H1' || (p.floor === 'HS' && x > stair.top);
  if (above) {
    if (!inUpper(x, z) && !onTerrace(x, z, r)) return;
    if (shut(1, open, x, z, r)) return;
  } else if (shut(0, open, x, z, r)) return;
  if (onStair(x, z)) {
    const y = b.y + rise(x);
    // The walls on both sides belong to one floor or the other, not to the flight.
    if (abs(z - stair.z) > stair.half - r || abs(y - p.y) > 0.45) return;
    return { id: 'HS', y };
  }
  if (solid[+above].some((o) => hit(o, x, z, r))) return;
  if (above) return { id: 'H1', y: b.y + high };
  if ((abs(x) < ground.x && abs(z) < ground.z) || onDeck(x, z)) return { id: 'H0', y: b.y + low };
  return { id: 'G', y: z > 0 ? b.shore : b.land };
}
// The deck and its steps, for those who walk outside: { x, z, w, d, top }
export const porches = (b) => {
  const box = (x, z, w, d, top) => ({ x: b.x + x, z: b.z + z, w, d, top, y: b.y });
  return [
    box(0, (deck.from + deck.to) / 2, 2 * deck.x, deck.to - deck.from, low),
    box(0, (deck.back - deck.from) / 2, 2 * deck.x, -deck.from - deck.back, low),
    box(0, deck.to + deck.step / 2, 2 * deck.x, deck.step, deck.rise),
    box(0, deck.back - deck.step / 2, 2 * deck.x, deck.step, deck.rise),
    ...outdoors.map((o) => box(o.x, o.z, o.w, o.d, low + o.h)),
  ];
};
// Over the rail of the terrace, or back over it, for whoever is in the air
export const outsideRoom = (b, x, z) => !inUpper(x - b.x, z - b.z, 0.12);
export const pastRail = (b, x, z, r) => outsideRoom(b, x, z) && !onTerrace(x - b.x, z - b.z, r);
export const atRail = (b, p) => p.floor === 'H1' && p.z - b.z > terrace.z - 1.15 && sin(p.a) > 0.35;
export function ledges(b) {
  const box = (x, z, w, d, top) => ({ x: b.x + x, z: b.z + z, w, d, top: b.y + top }), { edge, x0, x1, z, rail } = terrace;
  return [
    box(0, 0, edge.x, edge.z, high),
    ...[-1, 1].map((s) => box((x0 + x1) / 2, s * z, (x1 - x0) / 2, 0.04, high + rail)),
    box(x1, 0, 0.04, z, high + rail),
    ...[-1, 1].map((s) => box(x0, (s * (z + upper.z)) / 2, 0.04, (z - upper.z) / 2, high + rail)),
  ];
}

// The camera looks through the glazing towards the sea, or it would be stuck
// between that and the rail.
const seaside = (level, x, y, z) => abs(z - (level ? u : f)) < thick / 2 + 0.17 && y > 0.05 && y < 2.7 && (level ? (x > -6.9 && x < 0) || (x > 0.45 && x < 3.05) : abs(x) < 7.2);
export function cameraBlocked(b, X, Y, Z, open = 0) {
  const x = X - b.x, y = Y - b.y, z = Z - b.z;
  // The slab with its overhang, and the roof
  if (y > ground.top - 0.12 && y < high + 0.1) return abs(x) < terrace.edge.x && abs(z) < terrace.edge.z && !onStair(x, z);
  const level = +(y >= high);
  if (level ? !inUpper(x, z, 0.16) : abs(x) > ground.x + 0.16 || abs(z) > ground.z + 0.16) return false;
  if (level && y > upper.top - 0.12) return y < upper.top + 0.6;
  if (underFlight(x, z, 0.12) && y < rise(x) + 0.15) return true;
  if (seaside(level, x, y - (level ? high : low), z)) return false;
  return shut(level, open, x, z, 0.16) || solid[level].some((o) => (o.h ?? 9) > 1.5 && hit(o, x, z, 0.16));
}

// What stops a bullet. It goes through glass and open doors, a rocket only
// through open doors.
export function stops(b, X, Y, Z, open = 0, blast = false) {
  const x = X - b.x, y = Y - b.y, z = Z - b.z;
  if (y < low) return (abs(x) < ground.x && abs(z) < ground.z) || onDeck(x, z);
  if (y >= ground.top && y <= high) return abs(x) < terrace.edge.x && abs(z) < terrace.edge.z && !onStair(x, z);
  const level = +(y > high), up = y - (level ? high : low);
  if (y >= upper.top) return y < upper.top + 0.5 && inUpper(x, z);
  if (underFlight(x, z, 0.12) && y < rise(x)) return true;
  for (const o of outer) {
    if (o.level !== level) continue;
    const [along, across] = o.axis === 'x' ? [x, z] : [z, x];
    if (abs(across - o.at) > thick / 2 || along < o.from || along > o.to) continue;
    const hole = o.holes.find(([from, to, y0, y1]) => along > from && along < to && up > y0 && up < y1);
    if (!hole) return true;
    if (hole[4] === 'glass') return blast;
  }
  const door = doors.find((o) => o.level === level && !(open & o.bit) && hit(o, x, z, 0) && up < o.h);
  if (door) return !door.glass || blast;
  return floors[level].some((o) => (o.kind === 'header' ? up > o.low : !o.air && up < o.h) && hit(o, x, z, 0));
}

// ------------------------------------------------------------------ Actions
// The door that somebody could open or close, with the score that places.js
// gives to a seat.
export function nearbyDoor(b, p) {
  const x = p.x - b.x, z = p.z - b.z;
  let best;
  for (const o of doors) {
    if (abs(p.y - b.y - (o.level ? high : low)) > 0.6) continue;
    const along = o.w > o.d, u = along ? x - o.x : z - o.z, v = along ? z - o.z : x - o.x, reach = max(o.w, o.d) / 2;
    if (abs(u) > reach + 0.45 || abs(v) > 1.35) continue;
    const dx = o.x - x, dz = o.z - z, gap = hypot(dx, dz) || 1;
    const score = hypot(max(0, abs(u) - reach), v) - (0.3 * (dx * cos(p.a ?? 0) + dz * sin(p.a ?? 0))) / gap;
    if (!best || score < best.score) best = { ...o, score };
  }
  return best;
}
export const inDoorway = (b, door, p, r) => abs(p.y - b.y - (door.level ? high : low)) < 1 && hit(door, p.x - b.x, p.z - b.z, r);
// Something as high as a wall between two places on the same floor
export function hidden(b, level, p, o, open) {
  const n = Math.ceil(hypot(o.x - p.x, o.z - p.z) / 0.12);
  for (let i = 1; i < n; i++) {
    const x = p.x + ((o.x - p.x) * i) / n - b.x, z = p.z + ((o.z - p.z) * i) / n - b.z;
    if (shut(level, open, x, z, 0) || solid[level].some((q) => (q.h ?? 9) > 1.5 && hit(q, x, z, 0))) return true;
  }
  return false;
}
// One floor as places.js knows the rooms of the other buildings
const rooms = new WeakMap();
export function roomOf(b, level) {
  if (!rooms.has(b)) {
    const a = { id: 'V' + b.lot, cx: b.x, cz: b.z, nx: 0, nz: 1 };
    rooms.set(b, [0, 1].map((i) => ({ a, level: i, y: b.y + (i ? high : low), villa: b, items: i ? floors[1] : [...floors[0], ...outdoors] })));
  }
  return rooms.get(b)[level];
}
export function roomName(p, b) {
  const x = p.x - b.x, z = p.z - b.z;
  if (p.floor === 'HS') return 'stairs';
  if (p.floor === 'H1') return !inUpper(x, z) ? 'balcony' : x < 0.26 ? 'bedroom' : 'landing';
  if (abs(z) > ground.z) return z < 0 ? 'porch' : 'veranda';
  if (x > 4.5 && z < -1.94) return 'bathroom';
  if (z < -2.1 && x > 0) return 'hall';
  return x > 2.3 ? 'kitchen' : 'livingRoom';
}
