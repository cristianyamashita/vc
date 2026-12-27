// The stone around the villas and the pools behind them: a deck around the
// water, wide enough for the sun loungers, with steps where the land falls
// away. The feet, the cars, the shots, the camera and the drawing use the same
// measures. No Three.js here, the room server runs it too.
const { abs, floor, max, min } = Math;

// Metres, all of them with the same middle
const deck = { w: 20.8, d: 10 }, water = { w: 14, d: 8 };
// The water is a little below the stone and reaches the chest.
const above = 0.14, rim = 0.07, deep = 1.25;
const flight = { w: 1.3, first: 1, tread: 0.32, riser: 0.17 };
// Whoever walks gets up this high without a jump. Beyond it there are steps.
export const hop = 0.62;

export const yardPools = [];
const size = 50;
const cells = new Map();
const key = (x, z) => floor(x / size) * 1000 + floor(z / size);
const within = (o, x, z, r = 0) => abs(x - o.x) < o.w / 2 + r && abs(z - o.z) < o.d / 2 + r;

// `ground`: how high the land is. `facing`: the way from the pool to its house.
// `level`: how high the floor of that house is.
export function digPool(x, z, facing, ground, level = -Infinity) {
  let high = -Infinity, low = Infinity;
  for (let i = 0; i <= 10; i++)
    for (let j = 0; j <= 5; j++) {
      const y = ground(x + (i / 10 - 0.5) * deck.w, z + (j / 5 - 0.5) * deck.d);
      high = max(high, y);
      low = min(low, y);
    }
  const top = max(high + above, level), steps = [];
  for (const s of [-1, 1]) {
    // Down along the short side, towards the house
    const X = x + s * (deck.w / 2 + flight.w / 2), land = (v) => min(ground(X - flight.w / 2, v), ground(X + flight.w / 2, v));
    if (top - land(z) <= hop - 0.07) continue;
    let v = z - facing * (deck.d / 2 - 0.4), y = top;
    for (let i = 0; i < 24 && (i === 0 || y - land(v + facing * 0.3) > 0.28); i++) {
      const long = i ? flight.tread : flight.first;
      y -= flight.riser;
      const o = { x: X, z: v + (facing * long) / 2, w: flight.w, d: long, top: y };
      low = min(low, land(o.z));
      steps.push(o);
      v += facing * long;
    }
  }
  const pool = {
    // What the trees keep clear of
    x, z, w: 16, d: 10,
    facing, top, level: top - rim, floor: top - deep, bottom: low - 0.4,
    deck: { x, z, ...deck }, water: { x, z, ...water }, steps,
    // The stone around the water
    sides: [
      ...[-1, 1].map((s) => ({ x, z: z + (s * (deck.d + water.d)) / 4, w: deck.w, d: (deck.d - water.d) / 2 })),
      ...[-1, 1].map((s) => ({ x: x + (s * (deck.w + water.w)) / 4, z, w: (deck.w - water.w) / 2, d: water.d })),
    ],
    loungers: [-1, 1].map((s) => ({ x: x + s * 9, z, w: 0.9, d: 2, h: 0.42 })),
  };
  yardPools.push(pool);
  const W = deck.w / 2 + flight.w + 6, D = deck.d / 2 + 6;
  for (let i = floor((x - W) / size); i <= floor((x + W) / size); i++)
    for (let j = floor((z - D) / size); j <= floor((z + D) / size); j++) {
      const k = i * 1000 + j;
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(pool);
    }
  return pool;
}
// The pool whose stone or steps are within `r` of a point, up to 6 m.
export function poolBy(x, z, r = 0) {
  return cells.get(key(x, z))?.find((o) => within(o.deck, x, z, r) || o.steps.some((q) => within(q, x, z, r)));
}
export function poolOver(x, z) {
  return cells.get(key(x, z))?.find((o) => within(o.water, x, z));
}
// Steps down from `level` at the place `from` along a line until they meet the
// land. `way` is 1 or -1, and `land` how high it is there.
export function descend(from, way, level, land, tread = flight.tread) {
  const steps = [];
  let v = from, y = level;
  for (let i = 0; i < 26 && y - land(v + way * 0.3) > 0.28; i++) {
    y -= flight.riser;
    steps.push({ v: v + (way * tread) / 2, top: y });
    v += way * tread;
  }
  return { steps, end: v };
}
// The base of a villa, its veranda and its steps, and the steps of a trailer:
// { x, z, w, d, top }
const stones = new Map(), beside = 4;
let land;
export function layStones(list, ground) {
  land = ground;
  for (const o of list)
    for (let i = floor((o.x - o.w / 2 - beside) / size); i <= floor((o.x + o.w / 2 + beside) / size); i++)
      for (let j = floor((o.z - o.d / 2 - beside) / size); j <= floor((o.z + o.d / 2 + beside) / size); j++) {
        const k = i * 1000 + j;
        if (!stones.has(k)) stones.set(k, []);
        stones.get(k).push(o);
      }
}
// Two of them meet without a gap for a point right on the edge.
const on = (o, x, z, r = 0) => abs(x - o.x) < o.w / 2 + r + 1e-6 && abs(z - o.z) < o.d / 2 + r + 1e-6;
// Any of that stone, with the pool, within `r` of a point, up to 4 m.
export const stoneBy = (x, z, r = 0) => stones.get(key(x, z))?.some((o) => on(o, x, z, r)) || !!poolBy(x, z, r);
// What is seen from above: the stone, a step or the surface of the water.
export function yardHeight(x, z) {
  const k = key(x, z), list = cells.get(k);
  for (const o of stones.get(k) ?? none) if (on(o, x, z)) return o.top;
  if (!list) return;
  for (const o of list) {
    if (within(o.deck, x, z)) return within(o.water, x, z) ? o.level : o.top;
    for (const q of o.steps) if (within(q, x, z)) return q.top;
  }
}
const none = [];
// The land or the stone beside a villa
export const outdoor = (x, z) => yardHeight(x, z) ?? land(x, z);
