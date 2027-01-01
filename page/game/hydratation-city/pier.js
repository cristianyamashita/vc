// The pier east of the beach resort: a deck out to the sea with an amusement
// park on one side, moorings for boats on the other and a lookout at the end.
// Metres on the map. The position of every ride follows from the tick alone, so
// that a room, a save and a replay agree on it. No Three.js and no DOM here.
import { courtStall } from './sky-tower.js';
import { sea } from './shore.js';
import { liftRide } from './yuki.js';

const { PI, abs, atan, atan2, cos, floor, hypot, max, min, round, sin, sqrt } = Math;
const TAU = 2 * PI, second = 30, g = 9.8;

export const X = -1272, top = 1.4, low = sea + 0.55;
const half = 8, foot = -0.174;
// Pieces of deck. A slope runs along its `axis` from the first height to the second.
const slab = (x0, x1, z0, z1, y, more) => ({ x0, x1, z0, z1, y, ...more });
export const walkway = slab(X - half, X + half, 4873, 5196, top);
export const park = slab(X + half, X + 92, 4968, 5088, top);
export const head = slab(X - 34, X + 34, 5196, 5228, top);
export const access = slab(X - half, X + half, 4849, 4873, foot, { axis: 'z', to: top });
export const gangway = slab(X - 24, X - half, 5138.5, 5141.5, low, { axis: 'x', to: top });
export const pontoon = slab(X - 72, X - 24, 5136, 5146, low);
export const surfaces = [walkway, park, head, access, gangway, pontoon];
const box = { x0: X - 72, x1: X + 92, z0: 4849, z1: 5228 };
const on = (s, x, z, r = 0) => x >= s.x0 - r && x <= s.x1 + r && z >= s.z0 - r && z <= s.z1 + r;
const level = (s, x, z) => (s.axis ? s.y + (s.to - s.y) * (s.axis === 'z' ? (z - s.z0) / (s.z1 - s.z0) : (x - s.x0) / (s.x1 - s.x0)) : s.y);

// The deck at a point, or nothing beside it.
export function pierHeight(x, z) {
  if (!on(box, x, z)) return;
  for (const s of surfaces) if (on(s, x, z)) return level(s, x, z);
}
export const onPier = (x, z) => pierHeight(x, z) !== undefined;
// A boat does not fit between the piles.
export const pierBlocks = (x, z, r) => on(box, x, z, r) && surfaces.some((s) => on(s, x, z, r));
export const pierNear = (p, far = 0) => p.floor === 'G' && on(box, p.x, p.z, far) && (far > 0 || onPier(p.x, p.z));

// Where the GPS leads to, and the crossing in front of it
export const pier = {
  name: 'mareAlta',
  arrival: { x: X - 17, z: 4834, floor: 'G', place: 'mareAlta' },
  gate: { x: X, z: 4852 },
  parkGate: { x: X + half, z: 5028 },
};
// Boats lie side by side with the bow to the open sea.
export const mooring = { x: X - 50, z: 5141, berth: { x: X - 50, z: 5152 } };

// ------------------------------------------------------------------ Coaster
// Points of the track: metres east of X, above the deck and on the map.
const course = [
  [42, 0.4, 5018], [42, 0.4, 5004], [42.6, 1.1, 4990], [47, 2.6, 4979.4], [56, 4.7, 4976.4], [67, 10.4, 4976], [77, 15.8, 4976.4], [85, 17.6, 4980.6],
  [88, 14.4, 4990], [88.4, 6.4, 5001], [88.2, 3.9, 5012], [88.2, 6.6, 5024], [87.4, 10.2, 5036], [82.6, 11.2, 5047], [74, 8.4, 5048.4],
  [69.4, 5.2, 5038], [69.4, 4, 5024], [71, 6.2, 5009], [67.6, 8.2, 4995], [59, 7.2, 4990.6], [53.4, 4.8, 4998], [52.6, 4, 5011], [53, 5, 5026],
  [54.6, 6.2, 5039], [53.6, 5.2, 5050.6], [47.6, 2.9, 5055], [43, 1.2, 5049.6], [42, 0.45, 5036],
].map(([u, h, z]) => [X + u, top + h, z]);
function spline(points, parts = 24) {
  const n = points.length, list = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => points[(i + k + n) % n]);
    for (let k = 0; k < parts; k++) {
      const t = k / parts;
      list.push([0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
    }
  }
  return list;
}
const rail = spline(course), at = [0];
for (let i = 1; i <= rail.length; i++) {
  const p = rail[i - 1], q = rail[i % rail.length];
  at.push(at[i - 1] + hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]));
}
export const trackLength = at.at(-1);
const wrap = (a) => atan2(sin(a), cos(a));
function onRail(s) {
  s = ((s % trackLength) + trackLength) % trackLength;
  let lo = 0, hi = rail.length;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (at[mid] > s) hi = mid;
    else lo = mid;
  }
  const p = rail[lo], q = rail[(lo + 1) % rail.length], t = (s - at[lo]) / (at[lo + 1] - at[lo]);
  return [0, 1, 2].map((j) => p[j] + (q[j] - p[j]) * t);
}
const lead = 1.1;
function heading(s) {
  const p = onRail(s - lead), q = onRail(s + lead);
  return { a: atan2(q[2] - p[2], q[0] - p[0]), pitch: atan2(q[1] - p[1], hypot(q[0] - p[0], q[2] - p[2])) };
}
// One lap, second by second: a chain up the first hill, then gravity, and the
// brakes in front of the station. `lap[i]` is the way done i ticks after the start.
const crest = at[7 * 24 - 8], brakes = trackLength - 30;
const lap = [0], speeds = [0];
for (let s = 0, v = 0; s < trackLength - 0.02 && lap.length < 6000; ) {
  const pull = s < crest ? min(v + 2.2 / second, 5.2) : max(3.4, v - (g * sin(heading(s).pitch) + 0.0036 * v * v + 0.12) / second);
  v = s > brakes ? min(pull, sqrt(2 * 3.1 * (trackLength - s)) + 0.06) : pull;
  s = min(trackLength, s + v / second);
  lap.push(s);
  speeds.push(v);
}
export const lapTicks = lap.length - 1;
// The track leans into its bends as the train needs it: the right side is up
// where the angle is positive.
const cells = 400, lean = Array.from({ length: cells }, (_, i) => {
  const s = (i * trackLength) / cells, turn = wrap(heading(s + 2).a - heading(s - 2).a) / 4;
  let k = 0;
  while (k < lap.length - 1 && lap[k] < s) k++;
  return -max(-1, min(1, atan((turn * speeds[k] ** 2) / g))) * (s < 24 || s > trackLength - 20 ? 0 : 1);
});
const soft = lean.map((_, i) => [-4, -3, -2, -1, 0, 1, 2, 3, 4].reduce((sum, k) => sum + lean[(i + k + cells) % cells], 0) / 9);
export function track(s) {
  const [x, y, z] = onRail(s), u = ((((s / trackLength) % 1) + 1) % 1) * cells, i = floor(u);
  return { x, y, z, ...heading(s), roll: soft[i] + (soft[(i + 1) % cells] - soft[i]) * (u - i) };
}
export const train = { cars: 4, gap: 2.25 };

// -------------------------------------------------------------------- Rides
// `gate` is where people get on and off, `price` one ride. `rest` is the time
// it stands still between two rides, `run` how long one takes, in ticks.
export const rides = {
  wheel: { x: X + 62, z: 5072, r: 17, gate: { x: X + 62, z: 5064.6, a: -PI / 2 }, price: 10, cabins: 16, seats: 16, run: 64 * second, rest: 0 },
  coaster: { x: X + 42, z: 5014, gate: { x: X + 38.6, z: 5012, a: PI }, price: 15, seats: 8, run: lapTicks, rest: 10 * second },
  tower: { x: X + 23, z: 5074, h: 31, gate: { x: X + 23, z: 5067.6, a: -PI / 2 }, price: 12, seats: 12, run: 25 * second, rest: 8 * second },
  ship: { x: X + 27, z: 5038, h: 10.6, arm: 8.9, gate: { x: X + 21.6, z: 5038, a: PI }, price: 12, seats: 12, run: 37 * second, rest: 8 * second },
  carousel: { x: X + 24, z: 5005, r: 6.6, gate: { x: X + 15.2, z: 5005, a: PI }, price: 8, seats: 12, run: 40 * second, rest: 8 * second },
};
export const rideKinds = Object.keys(rides);
// Seconds into the ride, or into the pause before the next one
export function rideClock(kind, tick) {
  const { run, rest } = rides[kind], t = ((tick % (run + rest)) + run + rest) % (run + rest);
  return t < rest ? { waiting: true, left: rest - t, t: 0 } : { waiting: false, left: run + rest - t, t: t - rest };
}
const wheelAngle = (tick) => ((tick / rides.wheel.run) % 1) * TAU;
const smooth = (k) => ((k = max(0, min(1, k))), k * k * (3 - 2 * k));
export function shipAngle(tick) {
  const { t } = rideClock('ship', tick), s = t / second, long = rides.ship.run / second;
  return 1.16 * smooth(s / 15) * smooth((long - s) / 9) * sin((s * TAU) / 5.3);
}
// Height of the seats of the tower above the lowest place
export function towerHeight(tick) {
  const { t } = rideClock('tower', tick), s = t / second, high = rides.tower.h - 6.5;
  const drop = (from, to, age) => max(to, from - 0.5 * g * age * age);
  if (s < 9) return high * smooth(s / 9);
  if (s < 11.6) return high;
  if (s < 14.2) return max(3.4 + 2.2 * sin(max(0, s - 13.2) * 3) * smooth(14.2 - s), drop(high, 3.4, s - 11.6));
  if (s < 17) return 3.4 + 12 * smooth((s - 14.2) / 2.8);
  if (s < 17.8) return 15.4;
  if (s < 19.6) return drop(15.4, 2.6, s - 17.8);
  return 2.6 * (1 - smooth((s - 19.6) / 4));
}
export function carouselAngle(tick) {
  const { t } = rideClock('carousel', tick), long = rides.carousel.run / second, s = t / second, up = 5, w = TAU / 11;
  // The turn is a whole number of rounds, so it stands still where it began.
  const way = s < up ? (s * s) / (2 * up) : s < long - up ? s - up / 2 : long - up - (long - s) ** 2 / (2 * up);
  const whole = round(((long - up) * w) / TAU) * TAU;
  return (way / (long - up)) * whole;
}
export const horse = (seat) => ({ r: seat % 2 ? 4.1 : 5.5, turn: (floor(seat / 2) + (seat % 2) / 2) * (TAU / 6) });
export const coasterAt = (tick) => {
  const { waiting, t } = rideClock('coaster', tick), i = min(lapTicks, max(0, t)), k = floor(i);
  return waiting ? 0 : lap[k] + ((lap[k + 1] ?? lap[k]) - lap[k]) * (i - k);
};
export const coasterSpeed = (tick) => {
  const { waiting, t } = rideClock('coaster', tick);
  return waiting ? 0 : speeds[min(lapTicks, floor(t))];
};
// Middle of a cabin of the wheel, at the axle it hangs from
export function cabin(k, tick) {
  const { x, z, r, cabins } = rides.wheel, a = wheelAngle(tick) + (k * TAU) / cabins;
  return { x: x + r * sin(a), y: top + r + 3 - r * cos(a), z, a };
}
export { wheelAngle };

// Where somebody on a ride is. `y` is the soles of somebody who sits there.
export function seatPose(kind, seat, tick) {
  const ride = rides[kind];
  if (kind === 'wheel') {
    const c = cabin(seat, tick);
    return { x: c.x, y: c.y - 2.32, z: c.z + 0.42, a: -PI / 2, pitch: 0, roll: 0 };
  }
  if (kind === 'coaster') {
    const s = coasterAt(tick) - (floor(seat / 2) - (train.cars - 1) / 2) * train.gap, q = track(s), side = seat % 2 ? 0.38 : -0.38;
    const up = 0.12, C = cos(q.roll), S = sin(q.roll);
    const across = side * C - up * S, rise = side * S + up * C;
    return { x: q.x - sin(q.a) * across, y: q.y + rise, z: q.z + cos(q.a) * across, a: q.a, pitch: q.pitch, roll: q.roll };
  }
  if (kind === 'tower') {
    const a = ((seat + 0.5) * TAU) / ride.seats;
    return { x: ride.x + 2.15 * cos(a), y: top + 0.55 + towerHeight(tick), z: ride.z + 2.15 * sin(a), a, pitch: 0, roll: 0 };
  }
  if (kind === 'ship') {
    const w = shipAngle(tick), row = floor(seat / 3), d = [-4.2, -2.7, 2.7, 4.2][row], h = ride.arm - 0.55 - 0.05 * d * d;
    const back = d < 0 ? 1 : -1;
    return { x: ride.x + ((seat % 3) - 1) * 0.72, y: top + ride.h - h * cos(w) + d * sin(w), z: ride.z + d * cos(w) + h * sin(w), a: (back * PI) / 2, pitch: back * w, roll: 0 };
  }
  const { r, turn } = horse(seat), a = carouselAngle(tick) + turn;
  const bob = 0.2 * sin(carouselAngle(tick) * 4 + seat * 1.9);
  return { x: ride.x + r * cos(a), y: top + 0.98 + bob, z: ride.z + r * sin(a), a: wrap(a + PI / 2), pitch: 0, roll: 0 };
}

// Players at the rides, by lot: { kind, wait } in front of the gate until it stops,
// { kind, seat, until } on it. `funRide` is only the latter.
export const funTurn = (w, p) => w.funRides?.[p.lot];
export const funRide = (w, p) => (funTurn(w, p)?.wait ? undefined : funTurn(w, p));
// On something that carries the player along: a cabin of the ski lift or a ride
export const carried = (w, p) => liftRide(w, p) || funRide(w, p);
export const rideAt = (p) => p.floor === 'G' && p.z > 4960 && rideKinds.find((k) => hypot(p.x - rides[k].gate.x, p.z - rides[k].gate.z) < 3.4 && abs(p.y - top) < 1.6);
// The first free seat that can be reached, or nothing.
export function freeSeat(w, kind) {
  const taken = new Set(Object.values(w.funRides ?? {}).filter((r) => r.kind === kind).map((r) => r.seat));
  if (kind === 'wheel') {
    // The cabin that comes to the lowest point now
    const { cabins } = rides.wheel, k = round(-wheelAngle(w.tick) / (TAU / cabins));
    return [k, k - 1, k + 1].map((n) => ((n % cabins) + cabins) % cabins).find((n) => !taken.has(n));
  }
  for (let n = 0; n < rides[kind].seats; n++) if (!taken.has(n)) return n;
}

const still = (w, { kind, seat }) => (kind === 'wheel' ? abs(wrap(cabin(seat, w.tick).a)) < 0.3 : rideClock(kind, w.tick).waiting);
export function rideAction(w, p) {
  const turn = funTurn(w, p);
  if (turn) return turn.wait ? 'leaveQueue' : still(w, turn) ? 'leaveRide' : '';
  return rideAt(p) ? 'funRide' : '';
}
// Ticks until the next one starts, or until this one is over
export function rideWait(w, turn) {
  if (!turn.wait) return max(0, turn.until - w.tick);
  const { waiting, left } = rideClock(turn.kind, w.tick);
  return waiting ? 0 : left;
}
export function rideCommand(w, p, key) {
  if (rideAction(w, p) !== key) return 'busy';
  if (key !== 'funRide') {
    if (key === 'leaveQueue') delete w.funRides[p.lot];
    else funTurn(w, p).until = w.tick;
    return 'ok';
  }
  const kind = rideAt(p);
  if (p.cash < rides[kind].price) return 'poor';
  (w.funRides ??= {})[p.lot] = { kind, wait: true };
  return 'ok';
}
export function leaveRide(w, p, place) {
  const ride = funRide(w, p);
  if (w.funRides) delete w.funRides[p.lot];
  if (!ride) return;
  const { gate } = rides[ride.kind], at = { ...gate, y: top, floor: 'G', v: 0 };
  if (!place(w, p, at, 14)) Object.assign(p, at);
}
// Once per tick. `free` says whether somebody is on foot with nothing else to
// do, `board` puts away what they carry.
export function updateRides(w, { place, free, board }) {
  if (!w.funRides) return;
  for (const lot of Object.keys(w.funRides)) {
    const p = Object.values(w.players).find((q) => String(q.lot) === lot), turn = w.funRides[lot];
    if (!p || !rides[turn.kind]) delete w.funRides[lot];
    else if (!turn.wait) {
      if (!p.online || w.tick >= turn.until) leaveRide(w, p, place);
      else {
        const { x, y, z, a } = seatPose(turn.kind, turn.seat, w.tick);
        Object.assign(p, { x, y, z, a, v: 0, floor: 'G' });
      }
    } else if (!p.online || rideAt(p) !== turn.kind || !free(p) || p.cash < rides[turn.kind].price) delete w.funRides[lot];
    else {
      const { kind } = turn, { waiting, left } = rideClock(kind, w.tick), { run, price } = rides[kind];
      if (kind !== 'wheel' && (!waiting || left < 12)) continue;
      const seat = freeSeat(w, kind);
      if (seat === undefined) continue;
      p.cash -= price;
      board(p);
      const round_ = kind === 'wheel' ? run - (wrap(cabin(seat, w.tick).a) / TAU) * run : left + run;
      w.funRides[lot] = { kind, seat, until: w.tick + round(round_) };
      const { x, y, z, a } = seatPose(kind, seat, w.tick);
      Object.assign(p, { x, y, z, a, v: 0, floor: 'G' });
    }
  }
}

// ------------------------------------------------------------------- Stalls
// What they sell, in the order of the drawing. `a` is the way the counter looks.
const stall = (u, z, a, kind) => ({ x: X + u, z, a, kind, w: abs(cos(a)) > 0.5 ? 3 : 4.4, d: abs(cos(a)) > 0.5 ? 4.4 : 3, h: 3.1 });
export const stalls = [
  stall(14.5, 4973, PI / 2, 'hotdog'), stall(21, 4973, PI / 2, 'candy'), stall(27.5, 4973, PI / 2, 'soda'), stall(34, 4973, PI / 2, 'toss'),
  stall(-5.9, 4903, 0, 'soda'), stall(-5.9, 5066, 0, 'candy'),
  stall(76, 5061, -PI / 2, 'hotdog'), stall(84, 5061, -PI / 2, 'darts'),
  stall(20, 5222, -PI / 2, 'hotdog'), stall(27, 5222, -PI / 2, 'soda'),
];
// What is in the hand afterwards
export const snacks = { hotdog: 'sandwich', candy: 'apple', soda: 'bottle' };
export const snackPrice = 8;
export const stallAt = (p) => (p.floor === 'G' && p.z > 4880 && onPier(p.x, p.z)
  ? stalls.find((s) => snacks[s.kind] && hypot(p.x - s.x - cos(s.a) * 2.4, p.z - s.z - sin(s.a) * 2.4) < 1.9)
  : courtStall(p));

// ---------------------------------------------------------------- Furniture
const strung = (from, to, step, draw) => Array.from({ length: floor((to - from) / step) + 1 }, (_, i) => draw(from + i * step, i));
const clearOf = (z) => !stalls.some((s) => abs(s.x - X) < 8 && abs(s.z - z) < 5);
export const pierSeats = [
  ...strung(4888, 5128, 24, (z) => ({ x: X - 6.9, z, a: 0 })).filter((o) => clearOf(o.z)),
  ...strung(4900, 4960, 24, (z) => ({ x: X + 6.9, z, a: PI })), ...strung(5100, 5190, 24, (z) => ({ x: X + 6.9, z, a: PI })),
  ...[-26, -16, -6, 6].map((u) => ({ x: X + u, z: 5226.4, a: PI / 2 })),
];
export const pierLamps = [
  ...strung(4876, 5192, 26, (z, i) => ({ x: X + (i % 2 ? 7.5 : -7.5), z })).filter((o) => abs(o.z - 5140) > 3 && (o.x < X || o.z < 4966 || o.z > 5090)),
  ...[[-33, 5197], [33, 5197], [-33, 5227], [33, 5227], [0, 5227]].map(([u, z]) => ({ x: X + u, z })),
  ...[[14, 5088 - 0.7], [44, 5088 - 0.7], [80, 5088 - 0.7], [91.3, 5060], [36, 4992], [36, 5024], [36, 5052]].map(([u, z]) => ({ x: X + u, z })),
];
export const tables = [[60, 5008], [61, 5018], [60.5, 5028], [79, 5010], [79.5, 5020], [79, 5030]].map(([u, z]) => ({ x: X + u, z }));
export const lookout = { x: X + 4, z: 5212, r: 3 };
export const telescopes = [-30, -21, 13].map((u) => ({ x: X + u, z: 5227.2 }));

// Pillars of the track, where it is high enough to walk below
export const pillars = [];
for (let s = 26; s < trackLength - 16; s += 7.4) {
  const q = track(s);
  if (q.y - top < 2) continue;
  // Another part of the track may be in between.
  let blocked = false;
  for (let k = 0; k < trackLength; k += 1) {
    const o = track(k);
    if (o.y < q.y - 1.6 && hypot(o.x - q.x, o.z - q.z) < 1.7) blocked = true;
  }
  if (!blocked) pillars.push({ x: q.x, z: q.z, y: q.y, a: q.a });
}

// The arches with the names: at the promenade and at the park
export const arches = [
  { posts: [-7.3, 7.3].map((u) => ({ x: X + u, z: 4854 })), h: 6.6 },
  { posts: [5020.5, 5035.5].map((z) => ({ x: X + 9, z })), h: 5 },
];

// -------------------------------------------------------------------- Solid
const railing = 1.05;
export const rails = [];
// Along x or z, cut into pieces that follow a slope.
function fence(x0, z0, x1, z1) {
  const long = hypot(x1 - x0, z1 - z0), n = max(1, round(long / 4));
  for (let i = 0; i < n; i++) {
    const [a, b] = [i / n, (i + 1) / n], x = x0 + ((x1 - x0) * (a + b)) / 2, z = z0 + ((z1 - z0) * (a + b)) / 2;
    const ends = [a, b].map((t) => pierHeight(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t) ?? top);
    rails.push({ x, z, w: abs(x1 - x0) / n || 0.14, d: abs(z1 - z0) / n || 0.14, y: min(...ends), ends, along: x1 !== x0 ? 'x' : 'z', h: railing + abs(ends[0] - ends[1]) });
  }
}
const edge = 0.12;
for (const [z0, z1] of [[4853, 5138.4], [5141.6, 5196 + edge]]) fence(X - half + edge, z0, X - half + edge, z1);
for (const [z0, z1] of [[4853, 4968 + edge], [5088 - edge, 5196 + edge]]) fence(X + half - edge, z0, X + half - edge, z1);
fence(park.x0 - edge, park.z0 + edge, park.x1 - edge, park.z0 + edge);
fence(park.x1 - edge, park.z0 + edge, park.x1 - edge, park.z1 - edge);
fence(park.x0 - edge, park.z1 - edge, park.x1 - edge, park.z1 - edge);
for (const s of [-1, 1]) {
  fence(X + s * (half - edge), head.z0 + edge, X + s * (34 - edge), head.z0 + edge);
  fence(X + s * (34 - edge), head.z0 + edge, X + s * (34 - edge), head.z1 - edge);
}
fence(head.x0 + edge, head.z1 - edge, head.x1 - edge, head.z1 - edge);
for (const z of [gangway.z0 + 0.08, gangway.z1 - 0.08]) fence(gangway.x0, z, gangway.x1, z);
export const bollards = strung(-7.2, 7.2, 1.8, (u) => ({ x: X + u, z: 4851.6 }));

// Low parts of the track and the fences around the rides
export const enclosures = [
  { x: X + 42, z: 5020, w: 2.6, d: 62, h: 1.6 },
  { x: X + 47, z: 4980, w: 12.6, d: 8.6, h: 2 },
  { x: X + 46.5, z: 5053.6, w: 8.6, d: 5.4, h: 2 },
  { x: rides.wheel.x, z: rides.wheel.z, w: 25, d: 10, h: 1.6 },
  { x: rides.tower.x, z: rides.tower.z, w: 8.4, d: 8.4, h: 1.6 },
  { x: rides.ship.x, z: rides.ship.z, w: 6.8, d: 28, h: 1.6 },
];
export function pierWalls() {
  const c = rides.carousel;
  return [
    ...rails.map(({ x, z, w, d, y, h }) => ({ x, z, w, d, y, low: h })),
    ...bollards.map(({ x, z }) => ({ x, z, w: 0.34, d: 0.34, y: pierHeight(x, z), low: 0.95 })),
    ...stalls.map(({ x, z, w, d, h }) => ({ x, z, w, d, y: top, h })),
    ...arches.flatMap((o) => o.posts.map(({ x, z }) => ({ x, z, w: 0.7, d: 0.7, y: pierHeight(x, z), h: o.h }))),
    ...enclosures.map((o) => ({ ...o, y: top })),
    // A round floor, as boxes
    ...[[1, 0.38], [0.92, 0.7], [0.7, 0.92], [0.38, 1]].map(([u, v]) => ({ x: c.x, z: c.z, w: 2 * 7.1 * u, d: 2 * 7.1 * v, y: top, h: 4.6 })),
    ...pillars.map(({ x, z, y }) => ({ x, z, w: 0.36, d: 0.36, y: top, h: y - top })),
    ...tables.map(({ x, z }) => ({ x, z, w: 1.1, d: 1.1, y: top, low: 0.78 })),
    { x: lookout.x, z: lookout.z, w: 2 * lookout.r, d: 2 * lookout.r, y: top, h: 11 },
    ...telescopes.map(({ x, z }) => ({ x, z, w: 0.4, d: 0.4, y: top, low: 1.2 })),
  ];
}
// Up in the air: the disc of the wheel, the mast and the arms of the ship. `h` is
// the height above the deck.
export function pierAloft(x, z, r, h) {
  if (h > 40 || h < 1.2 || !on(park, x, z, 12 + r)) return false;
  const { wheel, tower, ship } = rides;
  if (abs(z - wheel.z) < 2 + r && hypot(x - wheel.x, h - wheel.r - 3) < wheel.r + 1.2 + r) return true;
  if (h < tower.h + 2 + r && hypot(x - tower.x, z - tower.z) < 2.9 + r) return true;
  return h < ship.h + 1 + r && abs(x - ship.x) < 2.6 + r && abs(z - ship.z) < 13 + r;
}
// People who stroll along the pier and through the park: where they start, the
// line they follow and the side it is on. `line` is the number of a line.
export const strolls = [
  { axis: 'z', start: 4880, end: 5190, middle: X - 2.6, out: -1 },
  { axis: 'z', start: 4880, end: 5190, middle: X + 2.8, out: 1 },
  { axis: 'x', start: X + 10, end: X + 37, middle: 4981.5, out: 1 },
  { axis: 'x', start: X + 54, end: X + 86, middle: 5054.5, out: -1 },
];
export const visitors = [
  [0, 0.06, 1], [0, 0.3, -1], [0, 0.52, 1], [0, 0.78, -1], [0, 0.94, 1], [1, 0.12, -1], [1, 0.36, 1], [1, 0.6, -1], [1, 0.84, 1],
  [2, 0.2, 1], [2, 0.75, -1], [3, 0.25, 1], [3, 0.8, -1],
];

// Neither palms nor parasols of the beach below it
export const underPier = (x, z, r = 3) => on(box, x, z, r) && surfaces.some((s) => on(s, x, z, r));
