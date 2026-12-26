// Street furniture that a vehicle knocks off its base: how heavy each kind is,
// how tall, and how far it flies. The simulation records where a piece goes in
// `w.broken` and damage.js draws the flight. No Three.js here.
import { vehicleHash } from './drivetrain.js';
import { clamp, solid } from './world.js';

// Tonnes, like bodyMass(). Metres from the ground to the top.
const pieces = {
  avenue: [0.11, 6.4], quay: [0.11, 6.8], lamp: [0.13, 6.5], parkLamp: [0.07, 5.2], highway: [0.16, 7.9],
  signal: [0.2, 5.9], crossing: [0.07, 5.9], limit: [0.03, 3.5], pedestrian: [0.035, 4.4], corner: [0.03, 4.4], parking: [0.03, 2.9],
  marker: [0.012, 2], destination: [0.05, 3], direction: [0.38, 8], exit: [0.42, 8], bollard: [0.02, 0.9],
  rail: [0.05, 0.98], timber: [0.06, 1.2], bridge: [0.07, 1.1], riverfront: [0.09, 1.1],
};
export const pieceMass = (o) => (o.kind === 'tree' ? 0.5 * o.k ** 2 : (pieces[o.kind]?.[0] ?? 0.1));
export const pieceTop = (o) => (o.kind === 'tree' ? 4.4 * o.k : (pieces[o.kind]?.[1] ?? 4));
// Young trees along the side streets and in gardens snap in a crash at top
// speed. The trunks of the avenue, the riverside and the forests stop a car.
export const snaps = (o) => o.kind === 'tree' && !o.distant && !o.park && o.k < 1.08;
export const rooted = (o) => !!o.rigid || (o.kind === 'tree' && !snaps(o));

// Seconds in the air and metres to where it stops sliding.
export const throwTime = (v) => 0.35 + Math.min(1.25, v * 0.021);
const throwRange = (o, v) => Math.min(o.kind === 'tree' ? 11 : 34, v * throwTime(v) * 0.42);

// `v` is how fast the piece leaves and `d` how far it gets before a wall.
export function fell(w, o, a, speed) {
  a += ((vehicleHash(o.id) % 100) / 100 - 0.5) * 0.5;
  const v = Math.round(speed * clamp(1.02 - 1.5 * pieceMass(o), 0.32, 0.98) * 10) / 10;
  let d = throwRange(o, v);
  for (let r = 1.5; r < d; r += 0.75)
    if (solid(o.x + r * Math.cos(a), o.z + r * Math.sin(a), 0.4, true)) {
      d = r - 0.75;
      break;
    }
  (w.broken ??= {})[o.id] = { tick: w.tick, a: Math.round(a * 1000) / 1000, v, d: Math.round(d * 10) / 10 };
}
