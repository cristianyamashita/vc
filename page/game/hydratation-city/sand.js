// The sand of the beaches: wheels sink into it. Small ones stop at once, cars
// lose most of their speed, and those made for soft ground hardly notice. No
// Three.js here, the room server runs it too.
import { bodyType, isHeavy, isSport } from './drivetrain.js';
import { onPier } from './pier.js';
import { promenade } from './seafront.js';
import { islands, radial, shore } from './shore.js';
import { smooth } from './world.js';

export function onSand(x, z) {
  if (z < promenade.to || onPier(x, z)) return false;
  if (z < shore) return (x > promenade.west - 24 && x < promenade.east + 24) || z > 4842 + 125 * smooth(x / 200);
  return islands.some((i) => { const r = radial(i, x, z); return r < i.r && r > i.r - 18; });
}

// For each kind of vehicle: the speed it can hold (km/h), how much of its pull
// and of its grip is left, and how hard the sand holds it above that speed (m/s²).
const grades = {
  offRoad: { top: 95, pull: 0.85, grip: 0.86, hold: 4 },
  tall: { top: 52, pull: 0.55, grip: 0.68, hold: 8 },
  usual: { top: 34, pull: 0.42, grip: 0.58, hold: 10 },
  low: { top: 20, pull: 0.3, grip: 0.46, hold: 13 },
  heavy: { top: 22, pull: 0.4, grip: 0.6, hold: 9 },
  moto: { top: 30, pull: 0.45, grip: 0.62, hold: 9 },
  bike: { top: 6, pull: 0.5, grip: 0.7, hold: 5 },
};
const offRoad = new Set(['pajero', 'willys', 'hilux']),
  tall = new Set(['suv', 'bentayga', 'cayenne', 'vezel', 'modely', 'cybertruck']),
  classicSport = new Set(['singer', 'atlantic', 'bmw507', 'zagato', 'eType', 'boss429']);
export function sandGrade(c) {
  if (c.type === 'bike' || c.type === 'moto') return grades[c.type];
  if (isHeavy(c)) return grades.heavy;
  const type = bodyType(c);
  if (offRoad.has(type)) return grades.offRoad;
  if (tall.has(type)) return grades.tall;
  return grades[isSport(type) || classicSport.has(type) ? 'low' : 'usual'];
}
// The grade of the ground under a vehicle, or nothing on firm ground
export const sandUnder = (c) => (c.floor === 'G' && onSand(c.x, c.z) ? sandGrade(c) : undefined);
// What is left of a speed after one step: `old` before it and `v` without sand
export function sink(sand, old, v, step) {
  const gain = Math.abs(v) > Math.abs(old) ? (v - old) * sand.pull : v - old, now = old + gain, top = sand.top / 3.6;
  if (Math.abs(now) <= top) return now;
  return Math.sign(now) * Math.max(top, Math.min(Math.abs(now), Math.abs(old) - sand.hold * step));
}
