// Exercises with Noa, in a city of their own: the saved game waits and nothing
// that happens here goes into it. In `guard` the player drives and Noa covers, in
// `escape` she drives and the player has the window.
import { join, pose, vehicle, world } from './core.js';
import { enlist, report } from './police.js';
import { dist } from './world.js';

export const drills = ['guard', 'escape'];
const { cos, sin } = Math;
// Long avenues, in the lane of whoever goes east: this city drives on the left.
const plans = {
  fight: { x: -1290, z: 197.1, a: 0 },
  guard: { x: -1290, z: 197.1, a: 0, car: 'mustang', gap: 34 },
  escape: { x: -1290, z: -402.9, a: 0, car: 'suv', gap: 26, goal: { x: 1200, z: 900, floor: 'G' } },
};
export const drillTicks = 240 * 30;

// `from` lends its looks, its trust in Noa and nothing else.
export function createDrill(kind, from) {
  const plan = plans[kind], w = world(), p = join(w, 'local', from?.name || 'Solo');
  for (const key of ['hair', 'clothes', 'wardrobe', 'noa', 'leo']) if (from?.[key]) p[key] = structuredClone(from[key]);
  Object.assign(w, { hour: 16.5, weather: 'clear', soloWeather: 'clear', rain: 0, drill: kind });
  Object.assign(p, pose(plan.x, plan.z, plan.a), { cash: 2000, owned: ['pistol', 'revolver', 'machineGun'], ammo: {} });
  if (kind === 'fight') {
    // The sparring space has no bystanders, traffic or weapons.
    w.cars = [];
    w.people = [];
    p.owned = [];
    return { kind, w, p, result: () => null };
  }
  const car = Object.assign(vehicle('drill-car', plan.car, plan.x, plan.z, plan.a), {
    driver: p.id, v: 8, fast: true, mods: { nitro: true, brakes: true, tires: true },
  });
  const behind = (metres, side = 0) => ({
    x: car.x - metres * cos(car.a) - side * sin(car.a), z: car.z - metres * sin(car.a) + side * cos(car.a),
  });
  w.cars = w.cars.filter((o) => dist(o, car) > 90 || o.police);
  w.people = w.people.filter((o) => dist(o, car) > 14);
  w.cars.push(car);
  // The two crews on duty that are nearest, already on the way.
  report(w, p, p);
  const crews = w.cars.filter((o) => o.police === 'beat' && o.cops > 0).sort((a, b) => dist(a, car) - dist(b, car)).slice(0, 2);
  for (const [i, unit] of crews.entries()) {
    for (const key of ['path', 'track', 'o', 'to', 'least', 'call', 'arc', 'shift', 'turnTo', 'next', 'held', 'jam']) delete unit[key];
    const spot = behind(plan.gap + 16 * i, i ? 3 : 0);
    // On the ground there: the avenue is not level, and off it they would not move.
    Object.assign(unit, pose(spot.x, spot.z, car.a), { v: 14 });
    enlist(w, unit, p);
  }
  p.pursuit.want = crews.length;
  let shots = 0, hits = 0, seen = w.tick;
  const start = w.tick;
  return {
    kind, w, p, car, goal: plan.goal,
    // How it ended, as soon as it did.
    result() {
      for (const shot of w.shots ?? [])
        if (shot.tick > seen && (shot.by === p.id || shot.companion)) {
          shots++;
          hits += +shot.hit;
        }
      seen = w.tick;
      const end = p.arrest ? 'drillCaught' : p.fall?.fatal || p.hospitalUntil || p.rescue || car.wreck || car.sinking ? 'drillWreck'
        : !p.pursuit ? 'drillEscaped' : w.tick - start > drillTicks ? 'drillTime' : '';
      return end && { end, seconds: Math.round((w.tick - start) / 30), shots, hits, damage: Math.round((car.damage || 0) * 100) };
    },
  };
}
