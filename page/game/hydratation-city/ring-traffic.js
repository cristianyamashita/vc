// The lorries and the cars that go round the ring road C, half of them each way.
// Whoever is taken or wrecked is followed by another one, out of sight of the
// players. No Three.js here, the room server runs it too.
import { isTruck } from './drivetrain.js';
import { ringLane } from './lanes.js';
import { dist, regional } from './world.js';

const lorries = ['boxTruck', 'flatbed', 'boxTruck', 'boxTruck', 'flatbed'], small = ['vezel', 'beetleGreen'];
// Metres from the middle of the road: lorries keep to the outer lane.
const outerRow = 10.9, innerRow = 3.7;
const unseen = 500;

export const ringFleet = [1, -1].flatMap((way, side) => [
  ...lorries.map((type, i) => ({ type, way, row: outerRow, at: (i + side / 2) / lorries.length })),
  { type: small[side], way, row: innerRow, at: 0.3 + side / 2 },
]).map((slot, i) => ({ ...slot, i }));
// m/s
export const cruise = (c) => (c.ring === undefined ? 24 : isTruck(c) ? 22 : 27);

const place = ({ type, way, row, i }, s, id, vehicle) => ({
  ...vehicle(id, type, 0, 0), ...ringLane(regional, s, 0, way, row), s, way, row, loop: 'R', floor: 'R', ai: true, ring: i, v: 20,
});

// Once in every world, also in one that was saved before.
export function openRing(w, vehicle, clear) {
  if (w.ringRoad) return;
  w.ringRoad = { lost: [] };
  for (const slot of ringFleet) {
    const c = place(slot, slot.at * regional.len, 'ring' + slot.i, vehicle);
    if (clear(c)) w.cars.push(c);
    else w.ringRoad.lost.push(slot.i);
  }
}

// A vehicle whose driver was shot stays until nobody is near, or for two minutes.
function clearDead(w) {
  const seen = (c, far) => Object.values(w.players).some((p) => p.online && dist(p.drone ?? p, c) < far);
  const over = (c) => {
    const waited = w.tick - (c.moved?.rest ?? w.tick);
    return waited > 12 * 30 && (!seen(c, 220) || (waited > 120 * 30 && !seen(c, 40)) || waited > 300 * 30);
  };
  if (w.cars.some((c) => c.slain !== undefined && c.loop === 'R' && !c.passenger && over(c)))
    w.cars = w.cars.filter((c) => !(c.slain !== undefined && c.loop === 'R' && !c.passenger && over(c)));
}

export function keepRing(w, vehicle, clear) {
  if (!w.ringRoad || w.tick % 60 !== 7) return;
  const { lost } = w.ringRoad;
  clearDead(w);
  for (const c of w.cars)
    // Whoever was only pushed aside drives on by themselves.
    if (c.ring !== undefined && !c.ai && !(c.moved?.back.ai && c.slain === undefined)) {
      lost.push(c.ring);
      for (const key of ['ring', 'way', 'row']) delete c[key];
    }
  if (!lost.length) return;
  const slot = ringFleet[lost[0]], eyes = Object.values(w.players).filter((p) => p.online).map((p) => p.drone ?? p);
  const others = w.cars.filter((c) => c.ring !== undefined && c.way === slot.way);
  let best, widest = 0;
  for (let k = 0; k < 24; k++) {
    const c = place(slot, (k / 24) * regional.len, 'ring' + slot.i + '-' + (w.serial + 1), vehicle);
    if (eyes.some((p) => dist(p, c) < unseen)) continue;
    const gap = Math.min(unseen * 9, ...others.map((o) => dist(o, c)));
    if (gap > widest && clear(c)) (widest = gap), (best = c);
  }
  if (!best) return;
  w.serial++;
  lost.shift();
  w.cars.push(best);
}
