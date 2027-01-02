// Gestures of the players on foot and the benches where they can sit. The
// entries live in the world next to the skates, so everybody in a room sees
// them without anything else being sent.
import { walkers } from './contacts.js';
import { placeNear } from './places.js';
import { dist } from './world.js';

export { benches } from './places.js';

// Seconds each one lasts. A dance goes on until the player moves.
export const gestures = { wave: { lasts: 2.4, walking: true }, dance: { lasts: Infinity }, cheer: { lasts: 2.7 } };

// Rooms on an older server have no gestures.
export const gestureOf = (w, p) => w.gestures?.[p.lot];
export const onBench = (w, p) => gestureOf(w, p)?.kind === 'bench';
// The bed somebody lies on, if it has a quilt: `covered` says whether they are under it.
// Rooms on an older server know nothing of quilts in the beds outside the houses.
export const bedding = (w, p) => (p.rest?.kind === 'sleep' ? p.rest : onBench(w, p) && gestureOf(w, p).quilt ? gestureOf(w, p) : undefined);
// The player stays in place, so the camera is free to go around.
export const posing = (w, p) => !p.drone && !!gestureOf(w, p) && !gestures[gestureOf(w, p).kind]?.walking;
export const stopGesture = (w, p) => {
  if (w.gestures) delete w.gestures[p.lot];
};
export function startGesture(w, p, kind, extra) {
  p.v = 0;
  w.gestures[p.lot] = { kind, at: w.tick, ...extra };
}

// The nearest free place within reach, to sit or to lie down. `pose` is
// missing on an ordinary seat.
export function seatNear(w, p, reach = 1.55) {
  let people;
  return placeNear(p, reach, (seat) => {
    people ??= walkers(w).filter((q) => q !== p);
    return people.some((q) => dist(q, seat) < 0.6 && Math.abs(q.y - p.y) < 1.5);
  }, w.roomDoors, w.houseDoors);
}

// Whatever takes the player away from the gesture ends it: a fall, a car, a
// weapon, a teleport, the hospital or leaving the game.
export function updateGestures(w, able) {
  for (const lot in w.gestures) {
    const p = Object.values(w.players).find((q) => q.lot === +lot), g = w.gestures[lot];
    const over =
      !p?.online || !able(p) ||
      (g.kind === 'bench' ? dist(p, g) > 0.05 : w.tick - g.at > gestures[g.kind].lasts * 30);
    if (!over) continue;
    delete w.gestures[lot];
    // Hit while seated: they end up beside the furniture, not inside it.
    if (g.from && p?.fall && dist(p, g) < 0.05) Object.assign(p, { x: g.from.x, z: g.from.z, y: g.from.y, floor: g.from.floor });
  }
}
