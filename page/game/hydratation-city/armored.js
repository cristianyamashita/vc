// The armoured trucks that collect the money of the shops and take it to the bank.
// They go around the centre in the usual traffic from eight to eight and stop at the
// kerb. Whoever shoots at one has the police on the way at once. With enough damage it
// stops, two guards get out and shoot back, and the money can be taken from the back.
// It belongs to the robber once the police have lost them, or, for the mission, once it
// is at the hideout. No Three.js here, the room server runs it too.
//
// c.armored = { slot, load, stop, until, done, by, hitAt, alarm, failing, broken, taken }
import { dice, halt, run, turn } from './alarm.js';
import { clearStep, halfLength, halfWidth } from './contacts.js';
import { investigate, unseen as hiding } from './inquiry.js';
import { cornersOf, laneOf } from './lanes.js';
import { report } from './police.js';
import { kerb } from './right-of-way.js';
import { bankOffice, dist, height, PI } from './world.js';

const { abs, atan2, cos, max, min, sin } = Math;
const second = 30, minute = 60 * second;

export const armoredTrucks = 4,
  armoredHours = [8, 20],
  loads = [500000, 1000000, 2000000],
  bonus = 0.1, // what the client of the mission adds
  hideout = { x: -600, z: 1200, floor: 'G' },
  breaking = 0.5; // the damage that stops one and opens its back
const unseen = 230, // metres from a player at which one comes or goes
  waiting = 12 * second, // at a shop
  calm = 90 * second, // after the last shot, until the crew goes on with its round
  lasting = 3 * minute, // a robbed truck in the street
  absence = 10 * minute, // and then until there is another one
  sight = 42;

// Where they stop on the avenue. The bank is on the north side, and those who come
// from the other way stop in front of it.
const collections = [bankOffice.x + 12, -460, -310, -140, 130, 320, 470];

export const onDutyNow = (w) => w.hour >= armoredHours[0] && w.hour < armoredHours[1];
const players = (w) => Object.values(w.players).filter((p) => p.online);
const near = (w, o, metres) => players(w).some((p) => dist(p.drone ?? p, o) < metres || dist(p, o) < metres);
export const carrying = (c) => !!c?.armored && !c.armored.taken && !c.wreck;
export const trucksAround = (w) => w.cars.filter((c) => carrying(c) && c.armored.broken === undefined);
const pending = (w, c) => Object.values(w.players).some((p) => p.job?.mission === 'armored' && p.job.target === c.id);

// ------------------------------------------------------------------ The round
function send(w, slot, { vehicle, clear }) {
  const serial = w.serial + 1, north = slot % 2 === 1;
  const c = { ...vehicle('armored' + slot + '-' + serial, 'boxTruck', 0, 0), ai: true, ...(north && { north }) };
  const corners = cornersOf(c);
  for (let i = 0; i < 12; i++) {
    const next = (slot + i) % 4, share = 0.2 + 0.6 * dice(serial, i);
    const [x0, z0] = corners[(next + 3) % 4], [x1, z1] = corners[next], x = x0 + (x1 - x0) * share, z = z0 + (z1 - z0) * share;
    Object.assign(c, { x, z, y: height(x, z), a: (((next + 3) % 4) * PI) / 2, next, v: 6 });
    if (near(w, c, unseen) || !clear(w, c)) continue;
    w.serial = serial;
    c.armored = { slot, load: loads[Math.floor(dice(serial, slot + 31) * loads.length)] };
    w.cars.push(c);
    return true;
  }
  return false;
}
function collect(w, c) {
  const a = c.armored, lane = laneOf(c);
  const drop = () => {
    a.done = a.stop;
    for (const key of ['stop', 'until', 'since']) delete a[key];
    delete c.due;
  };
  if (!lane || abs(c.z) > 12 || a.alarm !== undefined || abs(cos(lane.a)) < 0.99) return a.stop === undefined ? undefined : drop();
  const way = cos(lane.a) > 0 ? 1 : -1;
  if (a.stop === undefined) {
    const at = collections.findIndex((x, i) => i !== a.done && (x - c.x) * way > 22 && (x - c.x) * way < 34);
    if (at < 0 || w.tick % 6 || c.shift) return;
    const to = kerb(w, c, lane);
    if (to > -2) return;
    Object.assign(a, { stop: at, since: w.tick });
    c.shift = { o: 0, yaw: 0, a: lane.a, to, why: 'stop' };
  }
  // Pushed out of the way, for example by an ambulance.
  if (c.shift?.why !== 'stop' || w.tick - a.since > 45 * second) return drop();
  const left = (collections[a.stop] - c.x) * way;
  c.due = max(0, left);
  // Or behind whoever is parked there already.
  const docked = abs(c.shift.o - c.shift.to) < 0.4 && left < 20;
  if (!c.v && (left < 0.5 || docked)) a.until ??= w.tick + waiting;
  if (left < -2 || w.tick >= a.until) drop();
}

// ------------------------------------------------------------------ The attack
// A car that rams it counts like a shot.
function rammed(w, c) {
  const a = c.armored, was = a.seen ?? c.damage ?? 0;
  a.seen = c.damage || 0;
  if (a.hitAt === w.tick || a.seen - was < 0.05) return;
  const p = players(w).find((q) => w.cars.some((o) => o.driver === q.id && dist(o, c) < halfLength(o) + halfLength(c) + 2));
  if (p) Object.assign(a, { by: p.id, hitAt: w.tick });
}
function callForHelp(w, c, p, cars) {
  // Shot at from a hiding place. They only know where the truck is.
  if (hiding(w, p, w.people, c)) return investigate(w, p, c, { severe: true, cars });
  report(w, p, c, false, true);
  const chase = p.pursuit;
  if (!chase) return;
  chase.want = max(chase.want, cars);
  // The crew has a radio of its own.
  chase.radioAt = min(chase.radioAt ?? Infinity, w.tick + 15);
}
function breakOpen(w, c, people) {
  const a = c.armored;
  a.broken = w.tick;
  for (const key of ['stop', 'until', 'since']) delete a[key];
  for (const key of ['due', 'shift', 'arc', 'moved', 'held', 'backing']) delete c[key];
  Object.assign(c, { ai: false, v: 0, braking: true });
  // One on each side, or both on the same one next to a planted median.
  for (const own of [1, -1])
    for (const [side, along] of [own, -own].flatMap((v) => [-0.6, 0.8, -2.2, 2].map((u) => [v, u]))) {
      const across = side * (halfWidth(c) + 0.55);
      const x = c.x + cos(c.a) * along - sin(c.a) * across, z = c.z + sin(c.a) * along + cos(c.a) * across;
      const f = clearStep(w, c, x, z, people);
      if (!f) continue;
      const guard = { id: 60000 + ++w.serial, guard: c.id, once: true, shirt: 0x58602f, x, z, y: f.y, floor: f.id, a: c.a, v: 0, readyAt: w.tick + 35 + 20 * (own + 1) };
      w.people.push(guard);
      if (people !== w.people) people.push(guard);
      break;
    }
}

// One tick of a guard, called instead of the usual walk.
export function standGuard(w, n, people, { inSight, returnFire, destroy }) {
  const c = w.cars.find((o) => o.id === n.guard), p = c && w.players[c.armored?.by];
  const lower = () => {
    delete n.weapon;
    delete n.aim;
    halt(n);
  };
  if (n.fall || !p?.online || p.fall || p.rescue || p.hospitalUntil || p.arrest?.stage || dist(p, n) > 70) return lower();
  n.weapon = 'pistol';
  n.aim ??= 0;
  const heading = atan2(p.z - n.z, p.x - n.x), sees = inSight(w, n, p, sight);
  // Never far from the money.
  if (!sees && dist(n, c) < 9 && dist(n, p) > 3) return run(w, n, heading, 3.4, people, 3);
  halt(n);
  if (!turn(n, heading, 7) || !sees || w.tick < (n.readyAt ?? 0)) return;
  const fired = returnFire(w, n, p, people, destroy);
  n.readyAt = w.tick + (fired ? 34 + Math.floor(26 * dice(n.id, w.tick % 1013)) : 9);
}

// ------------------------------------------------------------------- The money
export const backOf = (c) => ({ x: c.x - cos(c.a) * (halfLength(c) + 0.7), z: c.z - sin(c.a) * (halfLength(c) + 0.7), y: c.y, floor: c.floor });
export const openTruck = (w, p) =>
  p.activity || p.drone || p.boat ? undefined
    : w.cars.find((c) => carrying(c) && c.armored.broken !== undefined && p.floor === c.floor && abs(p.y - c.y) < 1.5 && dist(p, backOf(c)) < 2.6);
export function grabCash(w, p) {
  const c = openTruck(w, p);
  if (!c) return 'busy';
  const a = c.armored;
  a.taken = p.id;
  a.by ??= p.id;
  p.haul = { id: 'haul-' + c.id, value: (p.haul?.value || 0) + a.load };
  // Any of them will do for the client. What happens to the truck now is no matter.
  if (p.job?.mission === 'armored') {
    p.haul.job = p.job.id;
    delete p.job.target;
  }
  callForHelp(w, c, p, 4);
  return 'cashTaken';
}
// The richest one that is still on its round.
export const richest = (w) => trucksAround(w).filter((c) => !pending(w, c)).sort((a, b) => b.armored.load - a.armored.load)[0];

function settle(w, p, { credit, advance, complete, fail }) {
  const job = p.job?.mission === 'armored' ? p.job : undefined, { haul } = p;
  if (haul && (p.rescue || p.hospitalUntil || p.arrest?.stage)) {
    // Back to the bank.
    delete p.haul;
    if (job && haul.job === job.id) fail(w, p);
    return;
  }
  if (job) {
    const c = w.cars.find((o) => o.id === job.target);
    if (haul?.job === job.id) {
      while (job.stage < 2) advance(job);
      if (p.pursuit || p.floor !== 'G' || dist(p, hideout) > 20) return;
      delete p.haul;
      job.reward = Math.round(haul.value * (1 + bonus));
      if (complete(w, p) === 'ok') p.heist = { at: w.tick, reward: 0 };
      return;
    }
    // Burnt, gone or emptied by somebody else.
    if (!carrying(c)) return fail(w, p);
    if (c.armored.broken !== undefined && !job.stage) advance(job);
    const { x, z, floor } = job.stage ? backOf(c) : c;
    job.goal = { ...job.goal, x, z, floor };
    return;
  }
  if (!haul || p.pursuit) return;
  delete p.haul;
  if (credit(p, haul.id, haul.value)) p.heist = { at: w.tick, reward: haul.value };
}

// Called once per tick, after the traffic and before the police.
export function updateArmored(w, people, tools) {
  const { ready } = (w.convoy ??= { ready: [] });
  for (const c of [...w.cars]) {
    const a = c.armored;
    if (!a) continue;
    if (!c.wreck && a.broken === undefined) {
      rammed(w, c);
      const p = w.players[a.by];
      if (a.hitAt === w.tick && p?.online) {
        if (a.alarm === undefined || !p.pursuit) callForHelp(w, c, p, 3);
        a.alarm = w.tick;
      }
      // The engine gives up, and it rolls to a stop.
      if ((c.damage || 0) >= breaking) a.failing = true;
      if (a.failing && !(c.ai && c.v > 0.1) && !c.skid && !c.recoil && !c.sinking) breakOpen(w, c, people);
      else if (a.alarm !== undefined && w.tick - a.alarm > calm) delete a.alarm;
      if (c.ai && !a.failing) collect(w, c);
    }
    // It does not go back to its lane any more.
    if (a.broken !== undefined) delete c.moved;
    const over = a.broken !== undefined ? w.tick - a.broken > lasting : !c.wreck && !onDutyNow(w) && a.alarm === undefined;
    if (c.wreck) ready[a.slot] = max(ready[a.slot] ?? 0, w.tick + absence);
    else if (over && !c.driver && !near(w, c, unseen) && (a.broken !== undefined || !pending(w, c))) {
      if (a.broken !== undefined) ready[a.slot] = w.tick + absence;
      tools.remove(w, c);
    }
  }
  w.people = w.people.filter((n) => !n.guard || n.fall || w.cars.some((c) => c.id === n.guard && !c.wreck));
  for (const p of players(w)) settle(w, p, tools);
  if (w.tick % 60 !== 11 || !onDutyNow(w)) return;
  for (let slot = 0; slot < armoredTrucks; slot++)
    if (w.tick >= (ready[slot] ?? 0) && !w.cars.some((c) => c.armored?.slot === slot)) return void send(w, slot, tools);
}
