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
