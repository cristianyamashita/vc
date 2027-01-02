import { bank, dist, clamp, height, river, piers, street } from './world.js';
import { islands, sea, shore, isleAt, outside, passages } from './shore.js';
import { lakeDistance, mansions, sails } from './lake.js';
import { mooring, pierBlocks } from './pier.js';
import { marinaPlan, resorts } from './seafront.js';
import { pocket } from './weapons.js';
const middle = (z) => (bank(z, 1) + bank(z, -1)) / 2;
export const marinas = [
  ['centralPier', -100],
  ['soraPier', -1100],
  ['lagunaPier', 1100],
].map(([place, z]) => ({
  x: bank(z, -1) - 5,
  z,
  place,
  floor: 'G',
  river: true,
  berth: { x: bank(z, -1) + 18, z },
}));
export const beach = { x: -560, z: 4977, place: 'beach', floor: 'G', berth: { x: -560, z: 5017 } };
marinas.push(beach);
export const docks = [
  ...marinas,
  ...islands.map((i) => ({ ...i, z: i.z - i.r + 9, berth: { x: i.x, z: i.z - i.r - 15 } })),
];
// The marina of the river resort. It comes after the islands, because a boat
// left at one of them is saved with the number of its dock.
export const resortPier = marinaPlan(bank(resorts[1].marina, -1));
{
  const z = resortPier.z, x = bank(z, -1);
  const pier = { x: x - 5, z, place: 'serenoPier', floor: 'G', river: true, resort: true, berth: { x: resortPier.x + 19, z } };
  marinas.push(pier);
  docks.push(pier);
}
// At the pier the boat stays where it was tied up, until its driver comes back.
export const pierDock = { ...mooring, place: 'pierMarina', floor: 'G', resort: true, moors: true };
marinas.push(pierDock);
docks.push(pierDock);
// The piers of the mansions at the lake, each with room for two boats
export const lakePiers = mansions.map((h) => ({ ...h.dock, place: 'pier_' + h.id, floor: 'G', resort: true, moors: true, private: true }));
marinas.push(...lakePiers);
docks.push(...lakePiers);
export const secrets = [...islands, ...passages];
export const cup = Array.from({ length: 8 }, (_, j) => {
  const z = -900 + j * 280;
  return { x: middle(z), z, y: sea, place: 'buoy' };
});
export const marinaAt = (p) => p.floor === 'G' && docks.find((m) => dist(m, p) < 12);
export const boatOf = (w, p) => p.boat && w.boats?.find((b) => b.id === p.boat);
export const treasure = (p) =>
  p.floor === 'G' && secrets.find((i) => dist(i, p) < 4 && !p.loot?.includes(i.place));
export function discover(p) {
  if (p.floor !== 'G' || p.drone || p.boat || p.rescue) return;
  const spot = secrets.find((i) => dist(i, p) < i.r - 1);
  if (!spot) {
    delete p.skipSpot;
    return;
  }
  if (p.skipSpot || p.found?.includes(spot.place)) return;
  (p.found ??= []).push(spot.place);
}
function afloat(x, z, r) {
  if (outside(x, z, r + 10) || z < -2030) return false;
  if (pierBlocks(x, z, r)) return false;
  if (z >= shore) return !isleAt(x, z, r);
  if (x < -50 && lakeDistance(x, z) < 0 && sails(x, z, r)) return true;
  if (!river(x, z) || x < bank(z, -1) + r || x > bank(z, 1) - r) return false;
  if (Math.abs(z) < 1620 && street(z) < 13 + r) {
    const row = Math.round(z / 200) * 200;
    if (Math.abs(Math.abs(x - middle(row)) - (bank(row, 1) - bank(row, -1)) * 0.31) < r + 3.3) return false;
  }
  // The pontoons of the resort and the boats of its guests
  const { arm, moored } = resortPier;
  if (Math.abs(z - arm.z) < 40 && [arm, ...moored].some((o) => Math.abs(x - o.x) < o.w / 2 + r && Math.abs(z - o.z) < o.d / 2 + r)) return false;
  return !piers.some((q) => Math.abs(q.z - z) < r + 2 && Math.hypot(x - q.x, z - q.z) < r + 2);
}
// Side by side at the pontoon, in the nearest free place.
export const berths = (d) => (d.private ? [0, -7] : [0, 7, -7, 14, -14]).map((u) => ({ x: d.berth.x + u, z: d.berth.z }));
function moor(w, b, d) {
  const free = berths(d).filter((q) => w.boats.every((o) => o === b || dist(o, q) > 5)).sort((q, o) => dist(q, b) - dist(o, b))[0];
  if (free) Object.assign(b, free, { a: Math.PI / 2, v: 0 });
}
export function detachBoat(w, p, exit = false) {
  const b = boatOf(w, p);
  if (!b) return;
  b.crew = b.crew.filter((id) => id !== p.id);
  delete p.boat;
  if (!b.crew.length) {
    if (exit || (marinas.includes(docks[b.dock]) && !docks[b.dock].moors)) w.boats.splice(w.boats.indexOf(b), 1);
    else b.owner = p.id;
  } else b.owner = b.crew[0];
  b.v = 0;
  delete b.trial;
}
export function boatAction(w, p) {
  const b = boatOf(w, p);
  if (b) return Math.abs(b.v) < 2 && docks.some((m) => dist(m.berth, b) < 24) ? 'landBoat' : '';
  if (treasure(p) && p.found?.includes(treasure(p).place)) return 'salvage';
  if (marinaAt(p)) return 'portMenu';
}
export function boatCommand(w, p, k, placeWalker, credit) {
  const m = marinaAt(p),
    b = boatOf(w, p);
  const boats = (w.boats ??= []);
  if (k === 'salvage') {
    const s = treasure(p);
    if (!s || !p.found?.includes(s.place)) return 'busy';
    (p.loot ??= []).push(s.place);
    credit(p, 'loot-' + s.place, 750);
    return 'salvaged';
  }
  if (b) {
    if (k === 'cup' && b.crew[0] === p.id && dist(b, marinas[1].berth) < 35 && !b.trial) {
      b.trial = { at: w.tick, index: 0, id: 'cup' + ++w.serial };
      return 'ok';
    }
    if (k !== 'landBoat' || Math.abs(b.v) >= 2) return 'stop';
    const dock = docks.findIndex((m) => dist(m.berth, b) < 24);
    if (dock < 0) return 'busy';
    const d = docks[dock];
    if (!placeWalker(w, p, { ...d, y: height(d.x, d.z), a: d.a ?? (d.river ? Math.PI : Math.PI / 2) }, 14))
      return 'unsafe';
    b.dock = dock;
    detachBoat(w, p);
    if (d.moors && !b.crew.length) moor(w, b, d);
    discover(p);
    return 'ok';
  }
  if (!m) return 'busy';
  if (k === 'portMenu') return k;
  let vessel;
  if (k === 'boardBoat') {
    vessel = boats.find(
      (o) =>
        dist(m.berth, o) < 23 &&
        Math.abs(o.v) < 1 &&
        (!o.crew.length ? o.owner === p.id : o.crew.length < (o.jet ? 1 : 4)),
    );
    if (!vessel) return 'busy';
  } else {
    if (!['speedboat', 'jet'].includes(k)) return 'busy';
    const rescue = !marinas.includes(m),
      jet = k === 'jet',
      price = rescue ? 0 : jet ? 150 : 350;
    if (p.cash < price) return 'poor';
    const offset = [0, 7, -7, 14, -14].find(
      (d) =>
        boats.every((o) => dist(o, { x: m.berth.x + d, z: m.berth.z }) > 5) &&
        afloat(m.berth.x + d, m.berth.z, 3),
    );
    if (offset == null) return 'busy';
    w.boats = boats.filter((o) => o.owner !== p.id || o.crew.length);
    vessel = {
      id: 'b' + ++w.serial,
      jet,
      x: m.berth.x + offset,
      z: m.berth.z,
      y: sea,
      a: rescue ? -Math.PI / 2 : Math.PI / 2,
      v: 0,
      crew: [],
      owner: p.id,
    };
    w.boats.push(vessel);
    p.cash -= price;
  }
  vessel.crew.push(p.id);
  p.boat = vessel.id;
  pocket(p);
  syncCraft(p, vessel);
  return 'ok';
}
function syncCraft(p, b) {
  for (const k of ['x', 'y', 'z', 'a', 'v']) p[k] = b[k];
  p.floor = 'water';
}
export function steerBoat(w, p, input, step, credit) {
  const b = boatOf(w, p);
  if (!b) return;
  if (p.id === b.crew[0]) {
    const speed = b.jet ? 24 : 32;
    b.a += (input.turn || input.side || 0) * (b.jet ? 1.65 : 1.04) * step;
    const go = input.go || 0;
    b.v += clamp(
      (input.brake ? 0 : go < 0 ? -6 : go * speed) - b.v,
      -step * (input.brake ? 24 : 13),
      step * (b.jet ? 11 : 8),
    );
    const x = b.x + Math.cos(b.a) * b.v * step,
      z = b.z + Math.sin(b.a) * b.v * step;
    const r = b.jet ? 1.4 : 2.9;
    if (
      afloat(x, z, r) &&
      w.boats.every((o) => o === b || Math.hypot(x - o.x, z - o.z) > r + (o.jet ? 1.4 : 2.9))
    ) {
      const trial = b.trial;
      if (trial) {
        const g = cup[trial.index];
        if (b.z < g.z && z >= g.z && Math.abs(x - g.x) <= 14 && ++trial.index === cup.length) {
          const ticks = w.tick - trial.at,
            key = b.jet ? 'jet' : 'speedboat';
          (p.records ??= {})[key] = Math.min(ticks, p.records[key] ?? Infinity);
          credit(p, trial.id, 1200);
          p.cupResult = { at: w.tick, ticks };
          delete b.trial;
        }
      }
      b.x = x;
      b.z = z;
    } else b.v *= -0.15;
    b.y = sea + Math.sin(w.tick * 0.095 + b.x * 0.12) * 0.09;
  }
  syncCraft(p, b);
}
