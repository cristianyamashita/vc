// Traffic offences: a red light, speeding and running into another car. Only a patrol
// car that is close and sees it does anything about it. It goes after the driver, who
// pulls over and pays the fine or gets away, 500 m as always. The chase is a pursuit
// like any other with `traffic` set, and `fines` has what is due. A real crime in the
// meantime takes `traffic` away, see startPursuit() in police.js. Nothing here needs
// Three.js, the room server runs it too.
import { charge } from './billing.js';
import { roadWidth } from './districts.js';
import { halfLength } from './contacts.js';
import { flagDown } from './police.js';
import { dist, junctions, signalColor, stopLine, street } from './world.js';

const { abs, cos, max, min, round } = Math;
const second = 30;

export const witness = 60, // metres at which a patrol notices how somebody drives
  tolerance = 15, // km/h over the sign
  fineOf = { red: 200, speeding: 150, crash: 250 },
  racing = 300; // for half as much again over the limit
const city = 1700, // the streets with signs and patrols
  bump = 3, // m/s. Less than this is a touch of bumpers
  past = 14, // metres from the middle of a crossing: the whole car is over the line
  grace = 10 * second; // after paying or getting away, to slow down or get going again

// How every driver moved a tick ago. Not worth a place in a save.
const tracks = new WeakMap();

// What the signs say on the street where the car is, in km/h. None off the streets.
export function limitAt({ x, z, a, floor }) {
  if (floor !== 'G' || max(abs(x), abs(z)) > city) return;
  const row = round(z / 200) * 200, column = round(x / 200) * 200;
  const along = street(z) <= roadWidth(true, row, x), across = street(x) <= roadWidth(false, column, z);
  if (!along && !across) return;
  const east = along && across ? abs(cos(a)) > 0.7 : along;
  return (east ? row : column) % 600 === 0 ? 60 : 40;
}

// The whole car went over the line, and the light was red when its nose did and
// still is. Whoever waits a little too far ahead may go on with the green.
export function ranRed(w, c, was) {
  if (c.floor !== 'G') return false;
  const mx = c.x - was.x, mz = c.z - was.z, moved = Math.hypot(mx, mz);
  if (moved < 0.005 || moved > 8) return false;
  const east = abs(mx) > abs(mz), way = Math.sign(east ? mx : mz);
  if (max(abs(mx), abs(mz)) < moved * 0.9) return false;
  return junctions.some(({ x, z, group }) => {
    if (abs(east ? z - c.z : x - c.x) >= 10) return false;
    const before = (east ? x - was.x : z - was.z) * way, now = (east ? x - c.x : z - c.z) * way;
    if (!(before > past && now <= past)) return false;
    const since = min(2 * second, round((stopLine + halfLength(c) - past) / moved));
    return signalColor(w.tick, group, east) === 'red' && signalColor(max(0, w.tick - since), group, east) === 'red';
  });
}

function offences(w, c) {
  const was = tracks.get(c), now = { x: c.x, z: c.z, tick: w.tick, over: 0 }, found = {};
  tracks.set(c, now);
  if (c.impact?.tick === w.tick && c.impact.car && c.impact.speed >= bump) found.crash = { sum: fineOf.crash };
  if (was?.tick !== w.tick - 1) return found;
  if (ranRed(w, c, was)) found.red = { sum: fineOf.red };
  const limit = limitAt(c), kmh = abs(c.v) * 3.6;
  if (limit && kmh > limit + tolerance) {
    now.over = was.over + 1;
    if (now.over >= second && now.over % 5 === 0)
      found.speeding = { sum: kmh > limit * 1.5 ? racing : fineOf.speeding, kmh: round(kmh), limit };
  }
  return found;
}

// Once per tick for whoever is at the wheel.
export function watchDriver(w, p, c, inSight) {
  if (!c || c.type === 'bike' || c.police || c.wreck || c.sinking || p.hospitalUntil || p.rescue) return;
  const found = offences(w, c), chase = p.pursuit;
  if (!w.force || !Object.keys(found).length || (chase && !chase.traffic) || p.arrest?.stage) return;
  if (!chase && (w.tick - p.fined?.at < grace || w.tick - p.escapedAt < grace)) return;
  const [unit] = w.cars.filter((u) =>
    (u.police === 'beat' || u.police === 'home' || u.police === p.id) && u.cops > 0 && !u.out && !u.down && !u.wreck && u.slain === undefined &&
    u.floor === c.floor && abs(u.y - c.y) < 4 && dist(u, c) < witness && inSight(w, u, c, witness),
  ).sort((a, b) => dist(a, c) - dist(b, c));
  if (!unit) return;
  if (!chase) flagDown(w, p, c, unit);
  const fines = (p.pursuit.fines ??= {});
  // One fine of each kind, and the worst of them counts.
  for (const [kind, fine] of Object.entries(found)) if (!(fines[kind]?.sum >= fine.sum)) fines[kind] = fine;
}

export const dueFor = (chase) => Object.values(chase?.fines ?? {}).reduce((total, { sum }) => total + sum, 0);

// The officer is at the window. Only the fine is due: other debts wait for the station.
export function writeFine(w, p) {
  const items = Object.entries(p.pursuit.fines).map(([kind, fine]) => ({ kind, n: 1, ...fine })), total = dueFor(p.pursuit);
  p.fined = { at: w.tick, sum: total };
  if (p.bill) Object.assign(p.bill, { items: [...p.bill.items, ...items], total: p.bill.total + total });
  else p.bill = { at: w.tick, place: 'fine', items, total };
}
// It ended in an arrest after all, so the station collects the fines as well.
export function bookFines(p) {
  for (const [kind, { sum }] of Object.entries(p.pursuit?.fines ?? {})) charge(p, kind, sum);
}
