// A patrol car is on its beat, on the way home, left behind ('off') or after
// somebody, and then it carries their id.
export const chasing = (c) => !!c.police && c.police !== 'beat' && c.police !== 'home' && c.police !== 'off';
// The traffic drives around somebody who lies dead in the street, as around a
// bicycle that was left there.
export const bodies = (w) =>
  w.people
    .filter((n) => n.fall?.fatal)
    .map((n) => ({
      id: 'body' + n.id, type: 'bike', body: n, v: 0, a: n.fall.a, y: n.y, floor: n.floor,
      x: n.x + 0.74 * Math.cos(n.fall.a), z: n.z + 0.74 * Math.sin(n.fall.a),
    }));
// Vehicles outside w.cars that everybody else can see and hit.
export const dispatchTicks = 55;
export const departed = (w, u) => !u.waiting && (u.phase !== 'respond' || w.tick > (u.leave ?? u.at + dispatchTicks));
export const underway = (w, u) => departed(w, u) && (u.phase === 'respond' || u.phase === 'transport');
// Those of older saves have no type.
export const units = (w) => (w.ambulances ?? []).filter((u) => departed(w, u) && u.phase !== 'admit' && (u.type ??= 'suv'));
// The rivals of the night race and the crews that mend the city follow their own route as well.
export const vehicles = (w) =>
  w.ambulances?.length || w.rivals?.length || w.crews?.length
    ? [...w.cars, ...units(w), ...(w.rivals ?? []), ...(w.crews ?? [])]
    : w.cars;
