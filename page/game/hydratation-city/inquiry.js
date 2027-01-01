// Shots that nobody can pin on anybody. Whoever fires from a roof or from inside a
// building, with nobody around who sees it, is not wanted: the police only knows
// where the bullet hit. A crew drives there, gets out, looks around and goes up to
// where the shots came from. With an empty hand the shooter is one of many, and after
// a while the officers leave. A weapon in sight of them, another shot before their
// eyes or being found up there turns it into a pursuit.
//
// The state is `p.inquiry`, and `probe` (the id of the player) on the cars and the
// officers who work on it. No Three.js here, the room server runs it too.
import { dice, halt, turn } from './alarm.js';
import { doorstep, goTo, placeOf } from './manhunt.js';
import { getOut } from './officers.js';
import { report } from './police.js';
import { assign, canSend, onFoot, travel, urgent } from './precinct.js';
import { inSight } from './weapons.js';
import { dist, height, solid } from './world.js';

const { abs, atan2, cos, hypot, max, min, sin, PI } = Math;
const second = 30;
const callAfter = 5 * second, // nobody knows at first where it came from
  lookFor = 60 * second, // at the scene
  climbAfter = 20 * second, // at the scene, before one of them goes up
  longest = 200 * second,
  hopeless = 90 * second, // without a free car
  mostCars = 4,
  bystander = 18, // metres at which people notice who fired
  storey = 6, // nobody looks further up or down than this
  armedAt = 34, // an officer notices a weapon
  flashAt = 130, // and where a shot comes from
  foundAt = 15, // and somebody in the place of the shots
  traceable = 150; // from the victim to the building, or nobody thinks of it

const away = (a, b) => hypot(a.x - b.x, a.z - b.z, a.y - b.y);
const able = (n) => !n.fall && n.sits?.pose !== 'sleep';
const ridden = (w, p) => w.cars.some((c) => c.driver === p.id || c.passenger === p.id);
const samePlace = (a, b) => {
  const one = placeOf(a), other = placeOf(b);
  if (one.room) return one.room === other.room && one.level === other.level;
  return !!(one.roof && one.roof === other.roof) || !!(one.house && one.house === other.house);
};

// Whether a shot of `p` right now leaves everybody guessing.
export function unseen(w, p, people, target) {
  if (p.pursuit || p.arrest?.stage || p.drone || p.boat || ridden(w, p)) return false;
  const { roof, room, house } = placeOf(p);
  if (!roof && !room && !house) return false;
  const noticed = (n) => away(n, p) < bystander && abs(n.y - p.y) < storey && inSight(w, n, p, bystander);
  if (people.some((n) => n !== p && n !== target && w.players[n.id] !== n && able(n) && noticed(n))) return false;
  if (w.cars.some((c) => (c.ai || c.cops > 0) && c !== target && !c.wreck && noticed(c))) return false;
  // Officers who are already looking for the shooter watch the windows and the roofs.
  // From far away it takes them more than one shot.
  const q = p.inquiry, near = q ? watchers(w, p).filter((n) => inSight(w, n, { ...p, y: p.y + 0.3 }, flashAt * 3, 1.3)) : [];
  if (!near.length) return true;
  if (near.some((n) => away(n, p) < flashAt)) return false;
  q.flashes = (q.flashes || 0) + 1;
  return q.flashes < 3;
}
// The officers on foot and the cars that are there with somebody in them.
const watchers = (w, p) => [
  ...w.people.filter((n) => n.probe === p.id && !n.fall),
  ...w.cars.filter((c) => c.probe === p.id && !c.path && c.cops > 0 && !c.wreck && c.slain === undefined),
];

// `site` is where it hit, or nothing for a shot into the air.
export function investigate(w, p, site, { fatal = false, severe = fatal, cars = 1 } = {}) {
  if (!w.force || (!p.inquiry && !canSend(w))) return;
  const spot = { x: p.x, y: p.y, z: p.z, floor: p.floor };
  const at = (site && doorstep(site)) ?? site ?? doorstep(p) ?? spot;
  const q = (p.inquiry ??= { at: w.tick, radioAt: w.tick + callAfter, want: 0, sent: 0, site: { x: at.x, y: at.y, z: at.z, floor: at.floor || 'G' } });
  q.spot = spot;
  q.heardAt = w.tick;
  if (severe) q.severe = true;
  q.want = min(mostCars, max(cars, severe ? 2 : 1, q.want + (fatal && q.want ? 1 : 0)));
}

const release = (c) => {
  delete c.probe;
  Object.assign(c, { police: 'home', v: 0, braking: true, path: undefined, wait: 0 });
};
// The crews walk back to their cars and return to their rounds.
function close(w, id) {
  for (const c of w.cars) if (c.probe === id) release(c);
  for (const n of w.people) if (n.probe === id) {
    for (const key of ['probe', 'scan', 'up']) delete n[key];
    halt(n);
  }
}
// From here on it is a pursuit, with everybody who is close enough.
function handOverTo(w, p) {
  const used = new Set(w.cars.filter((c) => c.police === p.id).map((c) => c.slot));
  let slot = 0, there = false;
  for (const c of w.cars) {
    if (c.probe !== p.id || dist(c, p) > 300 || c.wreck) continue;
    while (used.has(slot)) slot++;
    used.add(slot);
    delete c.probe;
    Object.assign(c, { police: p.id, slot, braking: true });
    if (!c.path) there = true;
    for (const n of onFoot(w, c)) {
      for (const key of ['probe', 'scan', 'up']) delete n[key];
      n.duty = p.id;
    }
  }
  if (there) p.pursuit.came = true;
  p.pursuit.want = max(p.pursuit.want, used.size);
  delete p.inquiry;
  close(w, p.id);
}

// Somewhere around the scene, or in front of the building, where one can stand.
function nextPlace(w, q, n) {
  const turnNo = (n.scan?.n ?? -1) + 1, door = doorstep(q.spot);
  const there = door && turnNo % 3 === 2 && dist(door, q.site) < traceable ? door : q.site;
  for (let i = 0; i < 8; i++) {
    const a = 2 * PI * dice(n.id, turnNo * 11 + i), r = 3 + 9 * dice(n.id, turnNo * 7 + i + 3);
    const x = there.x + r * cos(a), z = there.z + r * sin(a);
    if (there.floor === 'G' && solid(x, z, 0.5, false)) continue;
    return { n: turnNo, x, z, y: there.floor === 'G' ? height(x, z) : there.y, floor: there.floor, from: w.tick };
  }
  return { n: turnNo, x: there.x, z: there.z, y: there.y, floor: there.floor, from: w.tick };
}
function lookAround(w, q, n, people) {
  if (n.fall) return halt(n);
  if (n.up) {
    // Up to where the shots came from, a look around, and down again at the end.
    if (n.up === true && (away(n, q.spot) > 2.5 || n.climb)) return goTo(w, n, q.spot, people, 3.4);
    if (n.up === true) n.up = w.tick;
    halt(n);
    turn(n, n.a + 1, 1.4);
    if (w.tick - n.up > 7 * second) q.searched = true;
    return;
  }
  const s = n.scan;
  if (!s || w.tick >= s.until) return void (n.scan = nextPlace(w, q, n));
  if (!s.until && dist(n, s) > 1.2 && w.tick - s.from < 9 * second) return goTo(w, n, s, people, 2.4);
  s.until ??= w.tick + 2 * second + 60 * dice(n.id, s.n);
  halt(n);
  // One side and then the other
  turn(n, atan2(q.spot.z - n.z, q.spot.x - n.x) + 1.1 * sin((w.tick - s.from) / 22), 2);
}

function recognised(w, p, q) {
  if (!p.online || p.fall || p.rescue || p.hospitalUntil) return false;
  const armed = !!(p.weapon || p.window);
  if (armed || samePlace(p, q.spot))
    for (const n of watchers(w, p)) {
      const gap = away(n, p);
      if (gap < (armed ? armedAt : foundAt) && (armed || samePlace(p, q.spot)) && inSight(w, n, p, armedAt)) return true;
    }
  // The guards of an armoured truck call out whom they are shooting at.
  return w.people.some((n) => n.guard && n.weapon && !n.fall && w.cars.some((c) => c.id === n.guard && c.armored?.by === p.id) && inSight(w, n, p, 70));
}

// Called once per tick, after the pursuits and before the rest of the force.
export function updateInquiries(w, people) {
  for (const p of Object.values(w.players)) {
    const q = p.inquiry;
    if (!q) continue;
    if (p.pursuit) {
      handOverTo(w, p);
      continue;
    }
    if (!p.online || !w.force || p.arrest?.stage) {
      delete p.inquiry;
      continue;
    }
    if (w.tick % 5 === 0 && recognised(w, p, q)) {
      report(w, p, p, false, !!q.severe);
      if (p.pursuit) {
        p.spottedAt = w.tick;
        handOverTo(w, p);
        continue;
      }
    }
    if (q.sent < q.want && w.tick >= q.radioAt) {
      const c = canSend(w) && assign(w, null, q.site, people, q.sent);
      q.radioAt = w.tick + (c ? 2 * second : 3 * second);
      if (c) {
        c.probe = p.id;
        q.sent++;
      }
    }
    const cars = w.cars.filter((c) => c.probe === p.id);
    for (const c of cars) {
      if (c.wreck || (!(c.cops > 0) && !onFoot(w, c).length)) {
        release(c);
        continue;
      }
      if (c.path && c.slain === undefined) {
        if (!travel(w, c, urgent, people)) continue;
        for (const key of ['path', 'call', 'track']) delete c[key];
      }
      delete c.path;
      if (c.skid || c.recoil) continue;
      Object.assign(c, { v: 0, braking: true });
      q.there ??= w.tick;
      if (c.cops > 0 && w.tick % 20 === 0) {
        const n = getOut(w, c, people);
        if (n) n.probe = p.id;
      }
    }
    const crew = w.people.filter((n) => n.probe === p.id);
    const door = doorstep(q.spot), near = door && dist(door, q.site) < traceable;
    if (near && !q.searched && w.tick - q.there > climbAfter && !crew.some((n) => n.up && !n.fall)) {
      const [first] = crew.filter((n) => !n.fall).sort((a, b) => dist(a, door) - dist(b, door));
      if (first) first.up = true;
    }
    for (const n of crew) lookAround(w, q, n, people);
    const since = w.tick - max(q.there ?? Infinity, q.heardAt);
    const done = since > lookFor && (!near || q.searched || !crew.some((n) => n.up));
    if (done || w.tick - max(q.there ?? 0, q.heardAt) > longest || (!q.sent && w.tick - q.heardAt > hopeless) || (q.sent && !cars.length)) {
      delete p.inquiry;
      if (q.there) p.clearedAt = w.tick;
    }
  }
  // Whatever is left of one that ended, also after a game was saved.
  const open = new Set(Object.values(w.players).filter((p) => p.inquiry).map((p) => p.id));
  const left = new Set([...w.cars, ...w.people].filter((o) => o.probe !== undefined && !open.has(o.probe)).map((o) => o.probe));
  for (const id of left) close(w, id);
}
