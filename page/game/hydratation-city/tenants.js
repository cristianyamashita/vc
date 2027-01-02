// The tenant of a home that a player lets: at home whenever somebody comes in, on a seat
// during the day and in bed at night. They only exist while a player is in the home, or
// near one that is a real house on the map, whose windows show its rooms. guests.js runs
// the step of everybody indoors and what F does. No Three.js here, the room server runs
// it too.
import { floorY, visit } from './addresses.js';
import { dice, halt } from './alarm.js';
import { sexOf } from './character.js';
import { property, seek, tenantSex, tenanted } from './estate.js';
import { floorOf } from './house-plan.js';
import { comfort, dry, seatsIn } from './places.js';
import { dist } from './world.js';

const { abs, floor } = Math;
const near = 60, goodbye = 100; // metres from a house, ticks
const isHouse = (o) => ['mansion', 'beach', 'lake'].includes(o.kind);
const number = (o) => (o.a ? 5e6 + o.a.id * 60 + (o.level ?? 0) : 5.9e6 + o.b.lot);

// Every seat and bed of a home, with the floor it is on
function seatsOf(o) {
  if (isHouse(o)) return [0, 1].flatMap((level) => seatsIn(floorOf(o.b, level)).map((q) => ({ ...q, floor: 'H' + level })));
  const levels = o.level === undefined ? Array.from({ length: o.a.levels }, (_, i) => i) : [o.level];
  return levels.flatMap((level) => {
    const room = visit(`I:${o.a.id}:${level}`);
    return room ? seatsIn(room).filter((q) => !q.other).map((q) => ({ ...q, y: q.y ?? floorY(level), floor: room.floor })) : [];
  });
}
function visited(w, o) {
  return Object.values(w.players).some((p) => {
    if (!p.online || p.hospitalUntil) return false;
    if (isHouse(o)) return dist(p, o.b) < near && !p.floor?.startsWith('I:');
    const room = visit(p.floor);
    return room?.a === o.a && (o.level === undefined || o.level === room.level);
  });
}
function castOf(who) {
  let cast = 300 + ((who * 37) % 420);
  while (sexOf(cast) !== tenantSex(who)) cast++;
  return cast;
}
function settle(w, o, { who }) {
  const id = number(o), night = w.hour < 7 || w.hour >= 22, seats = seatsOf(o).filter(dry);
  const free = seats.filter((q) => !(w.people.some((n) => dist(n, q) < 0.7 && abs(n.y - q.y) < 1.5) || Object.values(w.players).some((p) => p.online && dist(p, q) < 0.7 && abs(p.y - q.y) < 1.5)));
  const list = free.filter((q) => (night ? q.pose === 'sleep' : !q.pose && q.lean)), rest = list.length ? list : free.filter((q) => !q.pose);
  const at = rest[floor(dice(id % 9973, floor(w.tick / 9000) + 3) * rest.length)];
  if (!at) return;
  const sits = { seat: at.seat, ...(at.lean && { lean: at.lean }), ...(at.pose && { pose: at.pose }), ...(at.quilt && { covered: true }), ...comfort(at) }, place = { x: at.x, y: at.y, z: at.z, a: at.a, floor: at.floor };
  w.people.push({ id, cast: castOf(who), once: true, inn: true, v: 0, ...place, sits, guest: { role: 'tenant', job: 'tenant', home: o.id, who, place, sits } });
}

export function updateTenants(w) {
  if (w.tick % 15 !== 4 || !w.estate) return;
  const wanted = new Map();
  for (const p of Object.values(w.players))
    for (const deed of p.deeds ?? []) if (tenanted(deed)) wanted.set(deed.id, { p, deed });
  const here = new Set();
  w.people = w.people.filter((n) => {
    if (n.guest?.role !== 'tenant') return true;
    const g = n.guest, o = property(g.home), found = wanted.get(g.home), same = found?.deed.let.who === g.who;
    if (!o || !visited(w, o)) return false;
    here.add(g.home);
    if (n.fall?.fatal) {
      // The contract ends with them, and the office looks for somebody else.
      if (same) {
        seek(w, found.deed);
        found.p.estateNote = { at: w.tick, key: 'tenantLeft', id: g.home, who: g.who };
      }
      return true;
    }
    if (same) return true;
    // A word before they go
    if (g.until === undefined) {
      g.until = w.tick + goodbye;
      n.says = { at: w.tick, line: 'tenantBye' };
    }
    return w.tick < g.until;
  });
  for (const [id, { deed }] of wanted) if (!here.has(id) && visited(w, property(id))) settle(w, property(id), deed.let);
}
// They stay where they are, and sit down again after a fall.
export function tenantStep(w, n) {
  halt(n);
  n.v = 0;
  if (n.panic && w.tick >= n.panic.until) delete n.panic;
  delete n.fear;
  if (!n.sits) Object.assign(n, n.guest.place, { sits: n.guest.sits });
}
