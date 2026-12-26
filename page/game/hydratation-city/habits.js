// Breaks residents take on their walks: reading the phone, making a call,
// leaning on a tree or a wall, watching the river and stopping to talk with
// someone who comes the other way. The simulation decides, so everybody in a
// room sees the same scene. Breaks only start with a player around.
import { clearStep, radius, walk } from './contacts.js';
import { blockProps, visitProps } from './roadside.js';
import { bank, dist } from './world.js';

const { abs, atan2, cos, floor, hypot, max, min, sign, sin, PI } = Math;
const tick = 1 / 30, second = 30, pace = 1.15, audience = 150;
const wrap = (a) => atan2(sin(a), cos(a));
const dice = (id, n) => {
  const x = sin(id * 91.7 + n * 47.3 + 5.1) * 43758.5453;
  return x - floor(x);
};
// Retaining walls along the shops, between the walkway and the tunnel.
const wall = { from: 281, to: 344 };

function turn(p, a, rate = 5) {
  const left = wrap(a - p.a);
  p.a += max(-rate * tick, min(rate * tick, left));
  return abs(left) <= rate * tick;
}
// Walk towards a point and report whether it has been reached.
function approach(w, p, x, z, people) {
  const dx = x - p.x, dz = z - p.z, left = hypot(dx, dz);
  p.v = 0;
  if (left < 0.02) return true;
  const a = atan2(dz, dx);
  if (left > 0.12) turn(p, a, 7);
  const stride = min(left, pace * tick * (left > 0.12 ? max(0, cos(wrap(a - p.a))) : 1));
  const { x: fromX, z: fromZ } = p;
  if (stride > 0) walk(w, p, (dx / left) * stride, (dz / left) * stride, people);
  p.v = hypot(p.x - fromX, p.z - fromZ) / tick;
  return false;
}
// Bushes do not stop anyone, but nobody picks one to stand in.
function planted(x, z) {
  const i = floor(x / 100), j = floor(z / 100);
  return blockProps(i, j).some((o) => o.kind === 'bush' && hypot(o.x - x, o.z - z) < 1.8);
}
const fits = (w, p, x, z, people) => !planted(x, z) && !!clearStep(w, p, x, z, people);

const available = (w, p) =>
  !p.habit && !p.officer && !p.fall && !p.panic && !p.contract && p.id !== 0 && p.route !== 'bar' && p.route !== 'skater' &&
  !(p.surrenderUntil > w.tick);

function start(w, p, kind, spot, seconds, extra) {
  p.habit = { kind, stage: 'go', home: p.a, ...spot, late: w.tick + 8 * second, until: w.tick + floor((3 + seconds) * second), ...extra };
}

// `path` describes the walkway: the axis it follows, the direction of this
// walker, the middle of the walkway and the side away from traffic or water.
function begin(w, p, people, path) {
  if ((w.tick + p.id * 13) % 15 || w.rain > 0.1 || !available(w, p)) return false;
  if (!Object.values(w.players).some((q) => q.online && dist(p, q) < audience)) return false;
  const { axis, lateral, direction, middle, out, ends } = path, quay = axis === 'z';
  const luck = dice(p.id, w.tick % 9973), along = p[axis];
  p.nextBreak ??= w.tick + floor(luck * 35 * second);
  if (w.tick < p.nextBreak || along < ends[0] + 6 || along > ends[1] - 6) return false;
  const place = (u, v) => (quay ? { x: v, z: u } : { x: u, z: v });
  const centre = middle(along);

  // Someone coming the other way, about to pass by.
  const friend = people.find((q) => {
    const gap = (q[axis] - along) * direction;
    return q !== p && gap > 0.9 && gap < 2.8 && w.people.includes(q) && q.route === p.route && available(w, q) &&
      abs(q[lateral] - p[lateral]) < 2 && abs(abs(wrap(q.a - p.a)) - PI) < 0.01;
  });
  if (friend) {
    const at = (along + friend[axis]) / 2, side = centre + out * 1.55, others = people.filter((q) => q !== friend);
    const mine = place(at - direction * 0.5, side), theirs = place(at + direction * 0.5, side);
    if (fits(w, p, mine.x, mine.z, others) && fits(w, friend, theirs.x, theirs.z, others.filter((q) => q !== p))) {
      const length = 14 + luck * 14;
      start(w, p, 'chat', { ...mine, a: friend.a + PI }, length, { with: friend.id });
      start(w, friend, 'chat', { ...theirs, a: friend.a }, length, { with: p.id });
      p.habit.a = p.a;
      return true;
    }
  }

  // Something to lean on, just after passing it and clear of both lanes.
  let rest;
  if (p.route === 'shops' && along > wall.from && along < wall.to && luck < 0.12) {
    for (let v = centre - out; abs(v - centre) < 2.4; v -= out * 0.02) {
      const q = place(along + direction * 0.4, v);
      if (!clearStep(w, p, q.x, q.z, people)) break;
      rest = { ...q, a: (out * PI) / 2 };
    }
  } else
    visitProps(p.x, p.z, (o) => {
      if (!['tree', 'quay', 'parkLamp'].includes(o.kind) || w.broken?.[o.id]) return false;
      const gap = (along - o[axis]) * direction, off = abs(o[lateral] - centre);
      if (gap < 0.1 || gap > 0.9 || off < 1.25 || off > 5) return false;
      const spot = place(o[axis] + direction * (o.r + radius + 0.015), o[lateral]);
      if (fits(w, p, spot.x, spot.z, people)) rest = { ...spot, a: p.a };
      return !!rest;
    });
  if (rest) {
    start(w, p, 'lean', rest, 18 + luck * 22);
    return true;
  }
  if (luck > 0.07) return false;
  const roll = luck / 0.07, water = p.route === 'quay' && roll < 0.5;
  const spot = water ? place(along + direction * 0.6, bank(along, p.x) + out * 1.45) : place(along + direction * 0.6, centre + out * 1.6);
  if (!fits(w, p, spot.x, spot.z, people)) return false;
  // Face the river, or the street at a slight angle. On the pier they stand
  // with their back to the rail.
  const across = quay ? (out > 0 ? PI : 0) : (-out * PI) / 2;
  start(w, p, water ? 'river' : dice(p.id, 3) < 0.35 ? 'call' : 'phone', { ...spot, a: across + (water ? 0 : (roll - 0.5) * 1.6) }, 12 + roll * 16);
  return true;
}

// Returns true while the walker is busy and must not follow the route.
export function habit(w, p, people, path) {
  const h = p.habit;
  if (!h) return begin(w, p, people, path);
  if (h.stage === 'go') {
    if (approach(w, p, h.x, h.z, people)) h.stage = 'stay';
    else if (w.tick > h.late) h.until = w.tick;
  }
  if (h.stage === 'stay') {
    p.v = 0;
    turn(p, h.a);
    const friend = h.with !== undefined && w.people.find((q) => q.id === h.with);
    if (h.with !== undefined && (friend?.habit?.with !== p.id || friend.fall)) h.until = min(h.until, w.tick + second);
  }
  if (h.stage !== 'back') {
    if (w.tick < h.until) return true;
    h.stage = 'back';
    h.late = w.tick + 8 * second;
  }
  // Curve back into the lane, then hand over to the usual route.
  const { axis, lateral, direction, lane } = path;
  const off = abs(lane(p[axis]) - p[lateral]);
  if ((off < 0.1 && turn(p, h.home)) || w.tick > h.late) {
    p.a = h.home;
    delete p.habit;
    p.nextBreak = w.tick + floor((20 + 45 * dice(p.id, w.tick % 9973)) * second);
    return false;
  }
  if (off >= 0.1) {
    const next = p[axis] + direction * 0.9;
    approach(w, p, axis === 'z' ? lane(next) : next, axis === 'z' ? next : lane(next), people);
  } else p.v = 0;
  return true;
}
export const homeward = (p) => p.habit?.home ?? p.a;
