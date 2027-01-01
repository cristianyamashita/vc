// The police force of the city: ten patrol cars with two officers each, which
// go around like the rest of the traffic, and ten more officers who belong to the
// station, two of them walking a beat. Nobody appears out of nowhere: whoever
// answers a call drives there through the streets, and whoever dies is missed
// until the next shift. No Three.js here, the room server runs it too.
import { contact, roadsideHits, vehicleHitsBase, vehiclesTouch } from './contacts.js';
import { vehicles } from './dispatch.js';
import { circuits, northStops, southStops } from './lanes.js';
import { drive, metresLeft, skipAhead } from './right-of-way.js';
import { advance, journey } from './rescue.js';
import { dist, height, policeStation, solid } from './world.js';

const { cos, max, min, sin, PI } = Math;
const second = 30, tick = 1 / second;

export const seats = 2, // officers in a patrol car
  deskOfficers = 8,
  footOfficers = [7, 25], // these residents walk a beat for the station
  shiftTicks = 5 * 60 * second, // from the last loss until the others are replaced
  urgent = 80 / 3.6; // m/s on the way to a call
// One circuit for each car: the eight districts and both halves of the centre.
const rounds = [
  ...[...circuits].map(([district, corners]) => ({ district, corners })),
  { north: true, corners: northStops },
  { corners: southStops },
];
export const patrolCars = rounds.length;
export const forceSize = patrolCars * seats + deskOfficers + footOfficers.length;
// Somebody on the other side of the city, or at the beach, does not wait five
// minutes: the stretch that nobody sees is covered faster.
const lastLeg = 45, rush = 5; // seconds at the usual speed and how many times faster before them
const unseen = 160, // metres from a player at which things may simply happen
  far = 330; // and at which a car needs no steering around others

const players = (w) => Object.values(w.players).filter((q) => q.online);
export const seenFrom = (w, o, metres) => players(w).some((q) => dist(q, o) < metres);
const living = (n) => n.officer && !n.fall?.fatal;
export const onFoot = (w, c) => w.people.filter((n) => n.unit === c.id && living(n));
// Everybody who can still answer a call or is already on one.
export const officersLeft = (w) =>
  (w.force?.desk ?? 0) + w.people.filter(living).length + w.cars.reduce((n, c) => n + (c.police && !c.wreck ? c.cops ?? 0 : 0), 0);

const fits = (w, c, people) =>
  !solid(c.x, c.z, 1, true) && !vehicleHitsBase(c) && !roadsideHits(w, c).length && !contact(c, people) &&
  !vehicles(w).some((o) => o !== c && o.id !== c.id && vehiclesTouch(c, o));

const driving = [
  'path', 'track', 'o', 'to', 'least', 'waited', 'backed', 'reversing', 'late', 'steer', 'aim', 'arc', 'shift', 'turnTo', 'next',
  'held', 'wary', 'backing', 'yielding', 'jam', 'slot', 'call', 'out', 'moved', 'bound', 'near', 'slain', 'drop', 'tail', 'probe',
];
const forget = (c) => {
  for (const key of driving) delete c[key];
};

// Back into the traffic of its circuit, away from the eyes of the players.
function takeRound(w, c, people, clear = unseen) {
  const { corners, district, north } = rounds[c.round];
  for (let i = 0; i < 24; i++) {
    const n = i * 7 + c.round * 5 + Math.floor(w.tick / 90), next = n % 4, share = 0.2 + 0.6 * ((n * 0.31) % 1);
    const [x0, z0] = corners[(next + 3) % 4], [x1, z1] = corners[next];
    const q = { ...c, x: x0 + (x1 - x0) * share, z: z0 + (z1 - z0) * share, a: (((next + 3) % 4) * PI) / 2, floor: 'G' };
    if (seenFrom(w, q, clear) || !fits(w, q, people)) continue;
    forget(c);
    Object.assign(c, { x: q.x, z: q.z, y: height(q.x, q.z), a: q.a, floor: 'G', next, police: 'beat', ai: true, v: 6, fast: false, braking: false });
    if (district !== undefined) c.district = district;
    if (north) c.north = true;
    return true;
  }
  return false;
}
function patrolCar(w, round) {
  return { id: 'patrol' + round + '-' + (w.force.shift || 0), type: 'car', police: 'beat', round, cops: seats, damage: 0, fast: false, v: 0, ai: true, floor: 'G' };
}
// Put every car that should be on its round there. `lost` ones wait for the
// next shift.
function muster(w, people, clear) {
  for (let i = 0; i < patrolCars; i++) {
    if (w.force.lost?.includes(i) || w.cars.some((c) => c.round === i)) continue;
    const c = patrolCar(w, i);
    if (takeRound(w, c, people, clear)) w.cars.push(c);
  }
}
export function createForce(w) {
  // Cars and officers of older saves came from nowhere and go back there.
  if (!w.force) {
    const kept = new Set(Object.values(w.players).map((p) => p.arrest?.stage && p.arrest.unit));
    w.cars = w.cars.filter((c) => !c.police || kept.has(c.id));
    for (const c of w.cars) if (c.police) Object.assign(c, { reserve: true, cops: c.out ? 0 : 1 });
    w.people = w.people.filter((n) => !n.unit || kept.has(n.unit));
    w.force = { desk: deskOfficers };
  }
  for (const p of Object.values(w.players))
    if (p.pursuit) {
      p.pursuit.want ??= max(1, min(4, (p.pursuit.active || 0) + (p.pursuit.calls?.reduce((n, o) => n + o.count, 0) || 0)));
      delete p.pursuit.calls;
    }
  muster(w, [...w.people, ...players(w)], 0);
}

// Somebody died or a car was lost. Nobody is replaced before the next shift.
export function mourn(w, c) {
  w.force.lostAt = w.tick;
  if (c?.round !== undefined) {
    (w.force.lost ??= []).push(c.round);
    delete c.round;
  }
}

const free = (c) => (c.police === 'beat' || c.police === 'home') && c.cops > 0 && c.slain === undefined && !c.wreck && !c.skid && !c.recoil && !onBoard(c);
const onBoard = (c) => c.driver || c.passenger;
export const canSend = (w) =>
  w.force.desk > 0 || w.cars.some(free) || w.people.some((n) => footOfficers.includes(n.id) && living(n) && !n.duty);

// The last stretch of a route leaves the road. A car stops before a wall.
export function wayThere(from, to) {
  const path = journey(from, to, true);
  if (path.length > 1) {
    const end = path.at(-1), last = path.at(-2), gap = dist(last, end);
    let open = gap < 14;
    for (let d = 2; open && d < gap; d += 2)
      open = !solid(last.x + ((end.x - last.x) * d) / gap, last.z + ((end.z - last.z) * d) / gap, 1.3, true);
    if (!open) path.pop();
  }
  return path;
}

export function intercept(c, p) {
  forget(c);
  Object.assign(c, { police: p.id, fast: true, slot: 0, braking: true });
}

function send(w, c, p, to, slot) {
  const v = min(c.v || 0, urgent);
  forget(c);
  Object.assign(c, { police: p?.id ?? 'incident', ai: true, fast: true, v, slot, path: wayThere(c, to), call: { x: to.x, z: to.z } });
  return c;
}
// An officer who walks a beat is back on it with the next shift.
export const nextShift = 1e12;
export function offDuty(w, n) {
  const { x, y, z, a, floor, id, route } = n;
  (w.replacements ??= []).push({ at: nextShift, person: { x, y, z, a, floor, v: 0, id, route, officer: true } });
}
// Two more officers leave the station.
function fromStation(w, people) {
  const { force } = w;
  // The two on the beat are the last ones, unless a player is watching them.
  if (force.desk < seats)
    for (const n of w.people.filter((n) => footOfficers.includes(n.id) && living(n) && !n.duty && !n.fall && !seenFrom(w, n, 70))) {
      w.people.splice(w.people.indexOf(n), 1);
      offDuty(w, n);
      force.desk++;
    }
  if (!force.desk) return;
  const id = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => 'reserve' + i).find((name) => !w.cars.some((c) => c.id === name));
  for (let i = 0; id && i < 14; i++) {
    const c = {
      id, type: 'car', reserve: true, cops: min(seats, force.desk), damage: 0, v: 0, ai: true, floor: 'G',
      x: policeStation.x + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 6, z: i < 7 ? -8.4 : -5.2, a: 0,
    };
    c.y = height(c.x, c.z);
    if (!fits(w, c, people)) continue;
    force.desk -= c.cops;
    w.cars.push(c);
    return c;
  }
}
// Whoever is nearest goes. Returns the car, or nothing while nobody can.
export function assign(w, p, to, people, slot) {
  muster(w, people);
  const [near] = w.cars.filter(free).sort((a, b) => dist(a, to) - dist(b, to));
  const c = near && (dist(near, to) < dist(policeStation, to) || !w.force.desk) ? near : fromStation(w, people) ?? near;
  if (c) return send(w, c, p, to, slot);
  if (!p) return; // A report of a stolen car has no identified suspect.
  // Only the officers on the beat are left, and somebody is looking at them.
  for (const n of w.people) if (footOfficers.includes(n.id) && living(n)) n.duty ??= p.id;
}

// Along the streets, giving way to nobody. Returns true on arrival.
export function travel(w, c, top, people) {
  if (c.skid || c.recoil || c.wreck) return false;
  if (!c.path?.length) return true;
  // Something knocked it off its way.
  if (c.track && Math.hypot(c.track.x - sin(c.track.a) * c.o - c.x, c.track.z + cos(c.track.a) * c.o - c.z) > 1.5) delete c.track;
  if (!seenFrom(w, c, far)) {
    // Nobody can tell how it gets past the others.
    delete c.track;
    Object.assign(c, { o: 0, to: 0, v: top });
    const there = advance(c, top * tick * (c.call && left(c) > lastLeg ? rush : 1));
    if (c.floor === 'G') c.y = height(c.x, c.z);
    c.hidden = true;
    return there;
  }
  if (c.hidden) {
    delete c.hidden;
    skipAhead(w, c, 0);
  }
  c.braking = c.v < top * 0.5;
  return drive(w, c, top, people);
}
const left = (c) => (c.path?.length ? metresLeft({ ...c, track: c.track ?? c }) / urgent : 0);
export const secondsAway = (c) => { const n = left(c); return n > lastLeg ? lastLeg + (n - lastLeg) / rush : n; };

// The end of a call: the crew gets in and the car goes back to its round, or to
// the station. `goTo` walks an officer there and says when they are at the door.
function goHome(w, c, people, goTo) {
  const crew = onFoot(w, c), wait = (c.wait = (c.wait || 0) + 1);
  const board = (n) => {
    w.people = w.people.filter((o) => o !== n);
    c.cops = (c.cops || 0) + 1;
  };
  const hidden = !seenFrom(w, c, unseen);
  for (const n of crew) {
    if (n.fall || n.escort) continue;
    if ((hidden && !seenFrom(w, n, 60)) || (wait > 25 * second && !seenFrom(w, n, 30)) || goTo(w, n, c, people)) board(n);
  }
  if (onFoot(w, c).length) return void Object.assign(c, { v: 0, braking: true });
  delete c.wait;
  if (!c.cops) {
    mourn(w, c);
    c.police = 'off';
    return;
  }
  // The other one of the crew takes the wheel.
  delete c.slain;
  if (hidden) {
    if (c.reserve) {
      w.force.desk += c.cops;
      w.cars = w.cars.filter((o) => o !== c);
    } else takeRound(w, c, people);
    return;
  }
  if (!c.bound) {
    const { corners } = rounds[c.round] ?? { corners: [[policeStation.x, -5.2]] };
    // To the side of the circuit that is furthest from whoever is watching.
    const [x, z] = corners.map((o, i) => { const q = corners[(i + 1) % corners.length]; return [(o[0] + q[0]) / 2, (o[1] + q[1]) / 2]; })
      .sort((a, b) => dist({ x: b[0], z: b[1] }, c) - dist({ x: a[0], z: a[1] }, c))[0];
    forget(c);
    Object.assign(c, { bound: true, path: journey(c, { x, z, y: height(x, z), floor: 'G' }, true), v: 0, fast: false });
  }
  if (travel(w, c, 13, people)) c.bound = false;
}

// Called once per tick.
export function updateForce(w, people, goTo) {
  if (!w.force) return;
  for (const n of w.people)
    if (n.officer && n.fall?.fatal && !n.missed) {
      n.missed = true;
      mourn(w);
    }
  // An eyewitness gave a location, not the driver's live position.
  for (const c of w.cars) {
    // Those of an inquiry are led by inquiry.js.
    if (c.police !== 'incident' || c.probe !== undefined) continue;
    if (!c.cops || c.wreck || c.slain !== undefined || travel(w, c, urgent, people)) {
      Object.assign(c, { police: 'home', v: 0, braking: true });
      delete c.path;
      delete c.call;
    }
  }
  for (const c of w.cars.filter((o) => o.police === 'home')) goHome(w, c, people, goTo);
  if (w.tick % second) return;
  const { force } = w;
  if (w.tick % (10 * second) === 0) muster(w, people);
  if (force.lostAt === undefined || w.tick - force.lostAt < shiftTicks) return;
  if (Object.values(w.players).some((p) => p.pursuit || p.arrest?.stage)) return;
  // The next shift. Whoever survived stays.
  delete force.lostAt;
  delete force.lost;
  force.shift = (force.shift || 0) + 1;
  force.desk = deskOfficers;
  for (const c of w.cars) if (c.round !== undefined) c.cops = seats;
  for (const o of w.replacements ?? []) if (o.at === nextShift) o.at = w.tick;
}
// Seconds until the city has police again, for whoever got rid of all of them.
export const shiftIn = (w) => (w.force?.lostAt === undefined ? 0 : max(0, (shiftTicks - (w.tick - w.force.lostAt)) * tick));
