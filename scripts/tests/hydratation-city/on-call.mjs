// Shared by the tests that need the police at once instead of after a drive
// through the whole city: a crew of the station that is already around the corner.
import { vehicle } from '../../../page/game/hydratation-city/core.js';
import { doorstep } from '../../../page/game/hydratation-city/manhunt.js';
import { report } from '../../../page/game/hydratation-city/police.js';
import { wayThere } from '../../../page/game/hydratation-city/precinct.js';
import { height } from '../../../page/game/hydratation-city/world.js';

export function callPolice(w, p, { x = (doorstep(p) ?? p).x - 55, z = 0, a = 0, cops = 2, again = false } = {}) {
  if (!again) report(w, p, p);
  const c = { ...vehicle('crew' + w.tick, 'car', x, z, a), y: height(x, z), floor: 'G', police: p.id, reserve: true, cops, ai: true, fast: true, damage: 0, slot: w.cars.filter((o) => o.police === p.id).length };
  const to = doorstep(p) ?? p;
  Object.assign(c, { path: wayThere(c, to), call: { x: to.x, z: to.z } });
  w.cars.push(c);
  return c;
}
// Without the armoured trucks, for the tests that count or follow every vehicle.
export function noTrucks(w) {
  w.convoy = { ready: [1e9, 1e9, 1e9, 1e9] };
  w.cars = w.cars.filter((c) => !c.armored);
  return w;
}
// A street without the patrols and the trucks that would come around by themselves.
export function noPatrols(w) {
  noTrucks(w);
  delete w.force;
  w.cars = w.cars.filter((c) => !c.police);
  return w;
}
// The same on an open page that has window.game: `page.evaluate(callOnPage, {})`.
export async function callOnPage({ away = 55, cops = 2 }) {
  const { w, p } = game(), [{ vehicle }, { doorstep }, { report }, { wayThere }, { height }] = await Promise.all(
    ['core', 'manhunt', 'police', 'precinct', 'world'].map((name) => import(`./${name}.js`)));
  const to = doorstep(p) ?? p, x = to.x - away, z = Math.round(to.z / 200) * 200;
  report(w, p, p);
  const c = { ...vehicle('crew', 'car', x, z, 0), y: height(x, z), floor: 'G', police: p.id, reserve: true, cops, ai: true, fast: true, damage: 0, slot: 0 };
  Object.assign(c, { path: wayThere(c, to), call: { x: to.x, z: to.z } });
  w.cars.push(c);
}
// The officers who can still answer a call.
export { officersLeft as policeTotal } from '../../../page/game/hydratation-city/precinct.js';
