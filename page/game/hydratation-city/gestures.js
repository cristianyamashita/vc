// Gestures of the players on foot and the benches where they can sit. The
// entries live in the world next to the skates, so everybody in a room sees
// them without anything else being sent.
import { walkers } from './contacts.js';
import { pierSeats } from './pier.js';
import { plazaSeats } from './plazas.js';
import { seats as shoreSeats } from './seafront.js';
import { seats } from './shops.js';
import { bank, dist } from './world.js';
import { busStops } from './transit.js';

const { abs, cos, sin, PI } = Math;

// Seconds each one lasts. A dance goes on until the player moves.
export const gestures = { wave: { lasts: 2.4, walking: true }, dance: { lasts: Infinity }, cheer: { lasts: 2.7 } };

// Middle of each seat, the way it faces, how high it is above the ground and
// how far from the middle people can sit.
const three = [-0.8, 0, 0.8];
export const benches = [
  ...seats.map(({ x, z }) => ({ x, z, a: -Math.sign(z) * (PI / 2), seat: 0.52, places: three })),
  ...busStops.map(({ sign, a }) => {
    const along = 4.4, back = -0.8;
    return {
      x: sign.x + along * cos(a) - back * sin(a),
      z: sign.z + along * sin(a) + back * cos(a),
      a: a + PI / 2, seat: 0.63, places: three,
    };
  }),
  ...plazaSeats.map(({ x, z, a }) => ({ x, z, a, seat: 0.52, places: three })),
  ...[...shoreSeats, ...pierSeats].map(({ x, z, a }) => ({ x, z, a, seat: 0.52, places: three })),
];
for (let z = -1500; z <= 1500; z += 200)
  for (const side of [-1, 1]) {
    if (z === -100 && side > 0) continue;
    for (const k of [-1, 1])
      benches.push({
        x: bank(z, side) + side * 15, z: z + 7.54 * k, a: -k * (PI / 2), seat: 0.51, places: [-1.6, ...three, 1.6],
      });
  }

// Rooms on an older server have no gestures.
export const gestureOf = (w, p) => w.gestures?.[p.lot];
export const onBench = (w, p) => gestureOf(w, p)?.kind === 'bench';
// The player stays in place, so the camera is free to go around.
export const posing = (w, p) => !p.drone && !!gestureOf(w, p) && !gestures[gestureOf(w, p).kind]?.walking;
export const stopGesture = (w, p) => {
  if (w.gestures) delete w.gestures[p.lot];
};
export function startGesture(w, p, kind, extra) {
  p.v = 0;
  w.gestures[p.lot] = { kind, at: w.tick, ...extra };
}

// The nearest free place within reach.
export function seatNear(w, p, reach = 1.55) {
  let best, people;
  for (const b of benches) {
    if (abs(b.x - p.x) > 4 || abs(b.z - p.z) > 4) continue;
    for (const at of b.places) {
      const seat = { x: b.x - at * sin(b.a), z: b.z + at * cos(b.a), a: b.a, seat: b.seat };
      const d = dist(seat, p);
      if (d >= reach) continue;
      people ??= walkers(w).filter((q) => q !== p);
      if (people.some((q) => dist(q, seat) < 0.66)) continue;
      best = seat;
      reach = d;
    }
  }
  return best;
}

// Whatever takes the player away from the gesture ends it: a fall, a car, a
// weapon, a teleport, the hospital or leaving the game.
export function updateGestures(w, able) {
  for (const lot in w.gestures) {
    const p = Object.values(w.players).find((q) => q.lot === +lot), g = w.gestures[lot];
    const over =
      !p?.online || !able(p) ||
      (g.kind === 'bench' ? dist(p, g) > 0.05 : w.tick - g.at > gestures[g.kind].lasts * 30);
    if (over) delete w.gestures[lot];
  }
}
