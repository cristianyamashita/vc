// The ride in the elevator of a building. Pure and shared with the room server:
// addresses.js says where the cabin is, visit-view.js draws it.
import { rideSkyLift, skyLift } from './sky-tower.js';
import { atLift, floorY, liftPose, visit, visitAction, visitPose } from './addresses.js';

// Rides are kept in the world by lot, so that everybody in a room sees the doors.
export const elevatorRide = (w, p) => w.elevators?.[p.lot];
export const rideKey = /^elevator:(\d{1,2})$/;
// Doors shut, the way up or down and doors open, in ticks. Forty floors take
// less than two seconds more than one.
const shut = 20, open = 24;
const travel = (floors) => 26 + Math.min(60, Math.round(9 * Math.sqrt(floors)));
export const rideTime = (from, to) => shut + travel(Math.abs(to - from)) + open;

// Other people may already be in the cabin.
const spots = [[0, 0], [0.42, 0], [-0.42, 0], [0.71, 0], [-0.71, 0], [0.47, -0.52], [-0.47, -0.52], [0.47, 0.5], [-0.47, 0.5]];
function board(w, p, a, level, placeWalker) {
  return spots.some(([u, v]) => placeWalker(w, p, liftPose(a, level, u, v), 0));
}

// Down to the garage below the house: out through its door
export const garageKey = 'elevatorGarage';
export function rideToGarage(w, p, placeWalker) {
  const room = visit(p.floor);
  if (!room?.a.cellar || visitAction(room, p, true) !== 'elevator') return 'busy';
  p.v = 0;
  return placeWalker(w, p, visitPose(room.a.cellar, -1), 3) ? 'ok' : 'doorBlocked';
}

export function takeElevator(w, p, key, placeWalker) {
  const room = visit(p.floor), to = Number(rideKey.exec(key)?.[1] ?? NaN);
  if (!w.elevators || !room || visitAction(room, p, true) !== 'elevator') return 'busy';
  if (!(to >= 0 && to < room.a.levels) || to === room.level) return 'busy';
  if (!board(w, p, room.a, room.level, placeWalker)) return 'elevatorFull';
  p.v = 0;
  w.elevators[p.lot] = { from: room.level, to, at: w.tick, id: room.a.id };
  return 'ok';
}

// Called instead of walking. The floor changes while the doors are shut.
export function rideElevator(w, p, placeWalker) {
  if (elevatorRide(w, p).id === skyLift) return rideSkyLift(w, p);
  const ride = elevatorRide(w, p), { from, to, at } = ride, room = visit(p.floor), t = w.tick - at;
  p.v = 0;
  const total = rideTime(from, to);
  if (room?.a.id !== ride.id || t < 0 || (room.level !== from && room.level !== to) || (room.level === to && t >= total)) {
    delete w.elevators[p.lot];
    return;
  }
  if (room.level === to || t < total - open - 6) return;
  // Somebody may fill the cabin upstairs. Wait a little, then stop in front of the doors.
  const inside = board(w, p, room.a, to, placeWalker);
  if (inside || t < total + 90 || !placeWalker(w, p, liftPose(room.a, to, 0, 2.2), 3)) w.elevators[p.lot] = ride;
}

// What the doors and the display show: 0 shut to 1 open, the floor on the
// display and which way the cabin is going.
export function rideState({ from, to, at }, tick) {
  const t = tick - at, total = rideTime(from, to);
  const smooth = (k) => ((k = Math.max(0, Math.min(1, k))), k * k * (3 - 2 * k));
  const gone = smooth((t - shut) / (total - open - shut));
  return {
    doors: t < shut ? 1 - smooth(t / (shut - 4)) : smooth((t - total + open) / (open - 4)),
    floor: Math.round(from + (to - from) * gone),
    way: t >= total - open ? 0 : Math.sign(to - from),
  };
}
// The doors open by themselves for whoever stands in front of them or inside.
export const waiting = (w, room, people) =>
  people.some((q) => q.floor === `I:${room.a.id}:${room.level}` && Math.abs(q.y - floorY(room.level)) < 0.5 && !elevatorRide(w, q) && atLift(room, q));
