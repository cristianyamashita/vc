// The lanes of the city traffic: the clockwise circuits of each district and
// the ring roads. A car that leaves its lane, to let an ambulance through, to
// pass a wreck or after a knock, keeps in `c.shift` how far it is from it:
// o and yaw are the distance to the right and the angle, `to` is where it is
// heading and a the direction of the lane.
import { districts } from './districts.js';
import { clamp, height, inner, outer, PI, point } from './world.js';

// Clockwise circuits use the OUTSIDE half of each road in left-hand
// traffic. The larger radius clears the opposite lanes at right turns.
function circuit(left, top, right, bottom) {
  const lateral = (x) => (Math.abs(x) === 600 ? 3.5 : Math.abs(x) === 1200 ? 2 : 2.6);
  const offset = (z) => (!z || Math.abs(z) === 1200 ? 1.7 : 2.6);
  const west = left - lateral(left),
    east = right + lateral(right),
    north = top - offset(top),
    south = bottom + offset(bottom);
  return [
    [west, north],
    [east, north],
    [east, south],
    [west, south],
  ];
}
export const southStops = circuit(-600, 0, 600, 200),
  northStops = circuit(-600, -200, 600, 0);
export const circuits = new Map();
for (const { id, x, z, zone } of districts) {
  if (zone === 'center') continue;
  const cx = Math.sign(x) * 1000,
    cz = Math.sign(z) * 1000;
  circuits.set(
    id,
    circuit(cx - (x ? 200 : 400), cz - (z ? 200 : 400), cx + (x ? 200 : 400), cz + (z ? 200 : 400)),
  );
}
export const bendRadius = 12;
export const cornersOf = (c) => circuits.get(c.district) ?? (c.north ? northStops : southStops);
export const streetCorner = (c) => cornersOf(c)[c.next ?? 1];
const ringOffset = -3.6;
export function ringLane(deck, s, o = 0) {
  const q = point(deck, s), side = ringOffset + o;
  return { ...q, x: q.x - Math.sin(q.a) * side, z: q.z + Math.cos(q.a) * side };
}
export const deckOf = (c) => (c.loop === 'I' ? inner : outer);
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// The direction of the lane, whichever way the car is pointing.
export const laneAngle = (c) => (c.ai && c.shift ? c.shift.a : c.a);

// The straight ahead of a car: at(d, o) is the pose after d metres, o metres to
// the right of the lane. `left` is what remains before the next bend.
export function laneOf(c) {
  if (c.loop) {
    const deck = deckOf(c);
    return {
      a: point(deck, c.s).a,
      left: Infinity,
      at(d, o) {
        const s = c.s + d, q = ringLane(deck, s, o);
        return { x: q.x, z: q.z, y: q.y, a: q.a, s, pitch: Math.atan2(point(deck, s + 2).y - point(deck, s - 2).y, 4) };
      },
    };
  }
  if (c.arc || c.type === 'bus' || c.turnTo !== undefined || c.floor !== 'G') return;
  const a = laneAngle(c), dx = Math.round(Math.cos(a)), dz = Math.round(Math.sin(a)), [tx, tz] = streetCorner(c);
  if (Math.abs(dx) + Math.abs(dz) !== 1) return;
  return {
    a,
    left: Math.max(0, (tx - c.x) * dx + (tz - c.z) * dz - bendRadius),
    at(d, o) {
      const x = dx ? c.x + dx * d : tx - dz * o, z = dz ? c.z + dz * d : tz + dx * o;
      return { x, z, y: height(x, z), a };
    },
  };
}

// Drive `metres` steering towards shift.to. Returns the distance along the lane.
const sharpest = 0.17; // rad/m, a turning circle of 12 m
export function steerShift(s, metres) {
  const aim = clamp((s.to - s.o) * 0.24, -0.44, 0.44), most = sharpest * Math.abs(metres);
  s.yaw += clamp(aim - s.yaw, -most, most);
  s.o += Math.sin(s.yaw) * metres;
  return Math.cos(s.yaw) * metres;
}
export const settled = (s) => !s.to && Math.abs(s.o) < 0.03 && Math.abs(s.yaw) < 0.02;

// The nearest lane of its own circuit for a car that was pushed out of it.
export function nearestLane(c, reach = 7) {
  let best, least = Infinity;
  const consider = (o, yaw, rest) => {
    const cost = Math.abs(o) + 2 * Math.abs(yaw);
    if (Math.abs(o) > reach || Math.abs(yaw) > 1.9 || cost >= least) return;
    least = cost;
    best = { shift: { o, to: 0, yaw, a: rest.a }, ...rest };
  };
  if (c.loop) {
    const deck = deckOf(c);
    let s = c.s ?? 0;
    // The projection onto the deck, refined from a coarse search around s.
    let near = Infinity;
    for (let span = 60, step = 2; step > 0.01; span = step * 2, step /= 5) {
      const from = s;
      for (let d = -span; d <= span; d += step) {
        const q = point(deck, from + d), gap = Math.hypot(q.x - c.x, q.z - c.z);
        if (gap < near) {
          near = gap;
          s = from + d;
        }
      }
    }
    const q = point(deck, s);
    consider((c.z - q.z) * Math.cos(q.a) - (c.x - q.x) * Math.sin(q.a) - ringOffset, wrap(c.a - q.a), { a: q.a, s });
    return best;
  }
  if (c.floor !== 'G' || c.type === 'bus') return;
  for (const [k, [tx, tz]] of cornersOf(c).entries()) {
    const [px, pz] = cornersOf(c)[(k + 3) % 4], a = (((k + 3) % 4) * PI) / 2;
    const dx = Math.round(Math.cos(a)), dz = Math.round(Math.sin(a));
    const ahead = (tx - c.x) * dx + (tz - c.z) * dz, behind = (c.x - px) * dx + (c.z - pz) * dz;
    if (ahead < bendRadius + 14 || behind < bendRadius) continue;
    consider((c.z - tz) * dx - (c.x - tx) * dz, wrap(c.a - a), { a, next: k });
  }
  return best;
}
// Where a car in traffic belongs, for when something throws it off the road.
export function lanePose(c) {
  const lane = c.ai && c.shift && laneOf(c);
  return lane ? lane.at(0, 0) : c;
}
