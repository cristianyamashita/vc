import { inBoutique, towerAloft, towerWalls } from './sky-tower.js';
import { prison, prisonDoorBlocks, prisonGrade, prisonRoof, prisonWalls } from './prison.js';
import { connectRoad } from './spurs.js';
import { sportsPaints } from './drivetrain.js';
import { houseStops } from './house-plan.js';
import { buildLifts, hitsCable, skiGrade, skiSurface } from './yuki.js';
import {
  oval,
  bankHeight,
  onOvalGround,
  displayCars,
  grandstand,
  shops,
  speedway,
  tuning,
} from './speedway.js';
import { airfields, branches, cityBranches, connectFields, urbanGrade, airfieldGrade } from './airfields.js';
import { clubGrade, clubGround, clubs, clubWalls, connectClubs } from './clubs.js';
import { accessRoads, avenue as beachAvenue, beds, connectSeafront, poolDepth, poolside, resorts, seafrontWalls } from './seafront.js';
import {
  bridge as lakeBridge, bridgeLine, clearChannel, exit as lakeExit, exitHub, lakeBed, lakeDistance, lakeLand, lakeRoads, lakeWalls, mansions, planks, plankAt,
} from './lake.js';
import { districtAt, subdivision, nearStreet, roadWidth } from './districts.js';
import { mountainCuts, regionalRoadbed, station } from './roadbed.js';
import { alignment, radials } from './alignments.js';
// World coordinates in metres. +X east, +Z south, heading 0 east.
import { onPier, pierAloft, pierHeight, pierWalls, top as pierTop } from './pier.js';
import { outside, shore, isleAt, islandHeight, radial, strand, sea, coastalShot, coastalWall, villas } from './shore.js';
import { onDeck } from './villa-plan.js';
import { park } from './trailers.js';
import { digPool, layStones, poolOver, stoneBy, yardHeight } from './yard-pools.js';
import { floorLevel, found, manorAt, roof, half as manorHalf, settle } from './manor-plan.js';
import { planGarage } from './garage-plan.js';
import { below, dug, headroom, pitAt } from './garage-pits.js';
import { usedLots, usedWalls } from './car-lots.js';
export const VERSION = 'hc-1',
  PI = Math.PI,
  TAU = 2 * PI,
  clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};
export function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
export const truckCompany = { x: 744, z: 816, floor: 'G', place: 'truckCompany' },
  workshop = { x: 720, z: 406.4, floor: 'G', place: 'workshop' },
  truckingSites = [
    { x: 748, z: 822, w: 18, d: 8, h: 6, entrance: truckCompany },
    { x: 720, z: 422, w: 18, d: 8, h: 6, entrance: workshop },
  ];
// Westbound curb stops, starting one district over from the depot.
export const truckingStops = [
  [490, 806.4],
  [365, 406.4],
  [-740, 406.4],
  [-880, 806.4],
  [-885, -793.6],
  [-480, -793.6],
  [885, -793.6],
  [920, 406.4],
  [906, 806.4],
].map(([x, z]) => ({ x, z, floor: 'G', name: districtAt(x, z).name }));
export const yards = [
  [-1100, -1000],
  [1100, -1000],
  [-1100, 1000],
  [1100, 1000],
].map(([x, streetZ]) => ({
  x,
  z: streetZ + 39,
  streetZ,
  yard: true,
  place: 'yard',
  floor: 'G',
  name: districtAt(x, streetZ).name,
}));
export const closestYard = (p) => yards.reduce((a, b) => (dist(p, a) <= dist(p, b) ? a : b));
export const cafe = { x: -128, z: -26 },
  drop = { x: 488, z: -5.6 },
  buyer = yards[0],
  dealer = { x: -336, z: 29, place: 'dealer', floor: 'G' },
  bars = { x: 142, z: 22, place: 'bars', floor: 'G' },
  blackMarket = { x: -830, z: 814, place: 'blackMarket', floor: 'G' },
  armory = { x: -235, z: 26, place: 'armory', floor: 'G' },
  clothingStore = { x: -471, z: 25, place: 'clothingStore', floor: 'G' },
  barber = { x: -490, z: 25, place: 'barber', floor: 'G' },
  // The real estate office, west of the barber
  agency = { x: -566, z: 25, place: 'agency', floor: 'G' },
  // The bank, across the avenue from it
  bankOffice = { x: -566, z: -25, place: 'bankOffice', floor: 'G' },
  // The lawyer, next door to the police station
  lawyer = { x: -487, z: -25, place: 'lawyer', floor: 'G' },
  takeaway = { x: -127, z: -5.5, floor: 'G' },
  office = { x: 268, z: -12 },
  hospital = { x: 126, z: -14, floor: 'G' },
  policeStation = { x: -531, z: -19.2, floor: 'G' },
  start = { x: 3900, z: 0 };
// Stable lot numbers are part of multiplayer and solo saves.
const lots = [766, 966, 1166].flatMap((z) =>
  [636, 662, 688, 714, 740, 766, 836, 862, 888, 914, 940, 966, 1040, 1069].map((x) => ({ x, z })),
);

export const home = (i) => ({ ...lots[i] });

// The common green behind Nova's first six houses runs between two streets.
// Leave room for the 2.4 m dismount step even between two parked pickups.
function residentialParking() {
  const z = lots[0].z - 31;
  const access = [{ x: 600, z }, { x: 800, z }];
  const west = access[0].x + roadWidth(false, access[0].x, z);
  const east = access[1].x - roadWidth(false, access[1].x, z);
  const aisle = { x: (west + east) / 2, z, w: east - west, d: 9 };
  const bayWidth = 4.2,
    bayDepth = 6.8,
    count = 4;
  const w = count * bayWidth + 2,
    d = bayDepth + 0.7;
  const rows = [],
    drives = [];
  const start = z + aisle.d / 2;
  for (const house of lots.slice(0, 6)) {
    for (const side of [-1, 1])
      rows.push({ x: house.x, z: z + (side * (aisle.d + d)) / 2, w, d, side });
    // Meet the back edge of the existing drive-through garage slab.
    const end = house.z - 5.5;
    drives.push({ x: house.x + 13, z: (start + end) / 2, w: 7.2, d: end - start });
  }
  return { access, aisle, rows, drives, bayWidth, bayDepth, count, surfaces: [aisle, ...rows, ...drives] };
}
export const novaParking = residentialParking();

export const street = (x) => Math.abs(x - Math.round(x / 200) * 200);
// Set the footway back behind the twelve parallel bays on the south side.
export const bayOffset = (x) => 6.2 * clamp(Math.min((x + 184) / 8, (-81 - x) / 6), 0, 1);
export const stopLine = 18.6;
// Stagger the lights on the avenues. Both the driver AI and the lenses
// use these 30 Hz phases, including an all-red clearance on each change.
export const signals = [-200, 200];
export const junctions = [
  signals.map((x) => [x, 0]),
  [
    [-400, 0],
    [800, 0],
    [-1200, 0],
    [200, 200],
    [-200, -200],
    [-800, 400],
    [400, 600],
    [-400, -600],
    [1000, -600],
    [-1200, -1000],
    [800, 1200],
    [-400, 1200],
    [1400, 800],
  ],
  [
    [400, 0],
    [-800, 0],
    [1200, 0],
    [-200, 200],
    [200, -200],
    [800, -400],
    [-400, 600],
    [400, -600],
    [-1000, 800],
    [1200, -1000],
    [-800, -1200],
    [400, -1200],
    [-1400, -800],
  ],
].flatMap((points, group) => points.map(([x, z]) => ({ x, z, group })));
export function signalColor(tick, group, east) {
  const cycle = (tick + group * 210) % 630;
  if (east) return cycle < 336 ? 'green' : cycle < 396 ? 'amber' : 'red';
  return cycle < 408 || cycle >= 618 ? 'red' : cycle < 558 ? 'green' : 'amber';
}
// Sample the banks on the terrain rows. The map, ground, water and collision
// tests interpolate the very same edges. Keep straight abutments at crossings.
export const riverEnd = 4850;
const spacing = 12.5;
export const channel = Array.from({ length: (riverEnd + shore) / spacing + 1 }, (_, i) => {
  const z = i * spacing - riverEnd;
  const rural = smooth((Math.abs(z) - 1650) / 620);
  const crossing = Math.round(z / 200) * 200;
  const u = Math.abs(z) <= 1650 ? mix(crossing, z, smooth((street(z) - 12.5) / 42)) : z;
  const bend = 19 * Math.sin(u / 164) + 9 * Math.sin(u / 55);
  const span = 60 + 10 * Math.cos(u / 103) - 9 * Math.sin(u / 76);
  const center = mix(bend, 65 * Math.sin(z / 295) + 27 * Math.sin(z / 121), rural);
  // Ease into the setback instead of clipping long sections into straight walls.
  const spare = 79 - Math.abs(bend) - span;
  const urban = span - (spare > 8 ? 0 : spare < -8 ? -spare : (8 - spare) ** 2 / 32);
  // Round off the source, leaving room for the two bed vertices at its tip.
  const head = Math.max(0, 1 - (z + riverEnd) / 100);
  const radius = mix(urban, 72 + 22 * Math.cos(z / 146), rural) * Math.sqrt(1 - 0.99 * head * head);
  // Ease the last bend into a flared estuary, tangent to the coastline.
  const outlet = Math.max(0, (z - riverEnd) / (shore - riverEnd));
  const mouth = 72 * (1 - Math.sqrt(1 - outlet * outlet));
  return { z, left: center - radius - mouth, right: center + radius + mouth };
});
// The coarse terrain uses 25 m rows. Keep the finer samples at the estuary.
for (let i = 1; i < channel.length - 1; i += 2) {
  const row = channel[i];
  if (Math.abs(row.z) > 1700 && row.z < riverEnd) {
    row.left = (channel[i - 1].left + channel[i + 1].left) / 2;
    row.right = (channel[i - 1].right + channel[i + 1].right) / 2;
  }
}
export function bank(z, side) {
  const k = clamp(z, -riverEnd, shore) / spacing + riverEnd / spacing;
  const i = Math.min(Math.floor(k), channel.length - 2);
  const key = side < 0 ? 'left' : 'right';
  return mix(channel[i][key], channel[i + 1][key], k - i);
}
// The lake ends where the river begins. Its piers are not water.
const inLake = (x, z) => z > 2860 && z < 3950 && x < -50 && x > -1725;
export const lake = (x, z) => inLake(x, z) && lakeDistance(x, z) < 0 && x <= bank(z, -1);
export const river = (x, z) =>
  (z > -riverEnd && z <= shore && Math.abs(x) < 240 && x > bank(z, -1) && x < bank(z, 1)) || (lake(x, z) && !plankAt(x, z));
export function bridgeEdge(z, side) {
  return z === 0 ? side * 86 : side * 4 * Math.ceil((side * bank(z, side) + 2) / 4);
}
export const bridge = (x, z) =>
  Math.abs(z) <= 12.6 ||
  (Math.abs(z) > 3800 && Math.abs(Math.abs(z) - 3900) < 17) ||
  (Math.abs(z) < 1700 && street(z) < 12.6);

// North to south, with each lip on a 25 m terrain row. A sheet leaving
// the lip at 3 m/s follows a parabola until it meets the next pool.
export const waterfalls = [
  [-4650, 208, 0.37],
  [-3375, 181],
  [-3075, 155],
  [-2850, 104, 0.64],
  [-2725, 66],
  [-2375, 32],
  [-2125, 14],
].map(([z, top, split], i, rows) => {
  const bottom = rows[i + 1]?.[1] ?? sea;
  return { z, top, bottom, split, run: 3 * Math.sqrt((2 * (top - bottom)) / 9.81) };
});

export function waterLevel(_x, z) {
  if (z >= -1800) return sea;
  for (const fall of waterfalls) {
    if (z <= fall.z) return fall.top;
    if (z < fall.z + fall.run) return mix(fall.top, fall.bottom, ((z - fall.z) / fall.run) ** 2);
  }
  return sea;
}

// Shape the valley around the pools. The sides descend more gradually
// than the water, leaving rock faces beside each fall. The regional
// roadbed is applied afterwards to preserve the bridge and its approaches.
function valleyHeight(x, z, land) {
  if (Math.abs(x) > 650 || z >= -1800) return land;
  const distance = Math.max(bank(z, -1) - x, x - bank(z, 1));
  const blend = (1 - smooth(distance / 450)) * smooth((-z - 1800) / 180);
  if (!blend) return land;
  if (distance < 0 && z > -riverEnd) return mix(land, waterLevel(x, z), blend);
  const length = 85 + 0.6 * Math.max(0, distance);
  let shore = 0;
  for (const fall of waterfalls) {
    const slope = smooth((z - fall.z) / length);
    shore += (fall.top - fall.bottom) * (1 - slope);
  }
  return mix(land, shore + clamp((land - shore) * 0.16, 0, 10), blend);
}

// Heights at 200 m junctions. The flat shelves leave space for a
// crossing, and on the north side of each block for the row of garages.
const west = [0, 0, 0, 0, 5.8, 1.2, -2.4, 3, 0, 0];
const east = [0, 0, 0, 0, -4.6, -1, 3.8, -1.6, 0, 0];
const north = [0, 3.4, 1, -2.3, 1.5, 4.5, 0, -1.7, 0, 0];
const south = [0, -2.6, 1.7, 3.8, -1.7, 0, 2.7, 1, 0, 0];
function grade(profile, u, lo = 25, hi = 175) {
  const i = Math.floor(u / 200);
  return mix(profile[i], profile[i + 1], smooth((u - 200 * i - lo) / (hi - lo)));
}
const baseHeight = (x) => 18 * smooth((x - 180) / 280);
function naturalHeight(x, z) {
  const X = Math.abs(x),
    Z = Math.abs(z);
  if (X < 1800 && Z < 1800) {
    const cross = grade(x < 0 ? west : east, X) * smooth((1800 - Z) / 200);
    const hill = grade(z < 0 ? north : south, Z, Z < 200 ? 70 : z < 0 ? 55 : 25, z < 0 ? 145 : 175);
    // Level the residential terrace and each salvage lot, blending
    // back to the original hill profiles before the next intersection.
    const terrace =
      smooth((x - 500) / 100) * smooth((z - 500) / 100) * smooth((1450 - x) / 120) * smooth((1340 - z) / 140);
    const terrain =
      baseHeight(x) + (1 - terrace) * (cross + hill * smooth((X - 100) / 80) * smooth((1800 - X) / 200));
    if (Math.abs(X - 1100) > 85 || Math.abs(Z - 1000) > 130) return terrain;
    const lot = smooth((85 - Math.abs(X - 1100)) / 55) * smooth((130 - Math.abs(Z - 1000)) / 65);
    return mix(terrain, baseHeight(x), lot);
  }
  return (
    baseHeight(x) +
    smooth((-z - 1800) / 1750) * (180 + 75 * Math.sin(x / 315) + 56 * Math.cos(z / 280)) +
    smooth((x - 1900) / 1750) * (26 + 18 * Math.sin(z / 340) * smooth((Z - 48) / 112))
  );
}
// The same irregular snow line drives the terrain, maps and local weather.
export const snowLine = (x) => -3260 - 145 * Math.sin(x / 390) - 65 * Math.cos(x / 117);
export function snowCover(x, z) {
  if (z >= -2800) return 0;
  return smooth(0.5 + (snowLine(x) - z) / 440);
}

// Level the two east-west approach roads too. The eastern desert
// undulation fades out at the junction with the regional circuit.
export function bridgeRise(x, z) {
  const line = Math.round(z / 200) * 200;
  if (Math.abs(line) > 1600 || Math.abs(z - line) > 15 || Math.abs(x) > 92) return 0;
  const mid = (bank(line, -1) + bank(line, 1)) / 2;
  const length = Math.min(54, 77 - Math.abs(mid));
  return 2.7 * (1 - smooth((Math.abs(x - mid) - 12) / length)) * smooth((15 - Math.abs(z - line)) / 2);
}
// What people walk on. Below a pier the beach goes on: see `terrain`.
// The stone of a villa and its pool covers the land as well: see yard-pools.js.
// The garages below the buildings are the floor there: see garage-pits.js.
export const height = (x, z = 0) => (z >= 4849 ? pierHeight(x, z) : yardHeight(x, z)) ?? dug(x, z, terrain(x, z));
export function terrain(x, z = 0) {
  if (z >= shore) {
    const i = isleAt(x, z);
    return i ? islandHeight(i, radial(i, x, z)) : sea;
  }
  if (z > 4800) return strand(x, z, terrainHeight(x, z));
  if (Math.abs(x) < 95 && Math.abs(z) < 1620) return terrainHeight(x, z) + bridgeRise(x, z);
  if (z < -3700 && x > 900 && x < 2300) return skiSurface(x, z, terrainHeight);
  const land = terrainHeight(x, z) - poolDepth(x, z);
  return inLake(x, z) && x <= bank(z, -1) ? lakeLand(x, z, land) : land;
}
function terrainHeight(x, z) {
  if (onOvalGround(x, z)) return bankHeight(x, z);
  let y = naturalHeight(x, z);
  if (Math.max(Math.abs(x), Math.abs(z)) < 1800) return clubGround(x, z, urbanGrade(x, z, y));
  const land = roadbed(x, z, valleyHeight(x, z, y));
  if (z >= -1800) return land;
  const lowered = cut(x, z, land);
  if (lowered === land) return land;
  const main = nearby(x, z, 14).find((h) => h.p === regional);
  return main ? mix(land, lowered, smooth((main.d - 16) / 13)) : lowered;
}
export const tunnel = { start: 276, end: 376, inside: 10.8, outside: 12 };
export const hills = (x, z) => x > tunnel.start && x < tunnel.end && Math.abs(z) < tunnel.outside;
export const paths = [],
  segments = new Map();
const key = (x, z) => Math.floor(x / 50) * 1000 + Math.floor(z / 50);
export function point(path, s) {
  let { pts, len, loop } = path;
  s = loop ? ((s % len) + len) % len : clamp(s, 0, len);
  let lo = 0,
    hi = pts.length - 1;
  while (hi - lo > 1) {
    let mid = (lo + hi) >> 1;
    if (pts[mid].s > s) hi = mid;
    else lo = mid;
  }
  let a = pts[lo],
    b = pts[hi],
    t = (s - a.s) / (b.s - a.s);
  const sample = {
    x: mix(a.x, b.x, t),
    y: mix(a.y, b.y, t),
    z: mix(a.z, b.z, t),
    a: a.section
      ? Math.atan2(mix(a.section.start.z, a.section.end.z, t), mix(a.section.start.x, a.section.end.x, t))
      : Math.atan2(b.z - a.z, b.x - a.x),
  };
  if (path.merge || path.radial) {
    sample.s = s;
    if (a.groundBlend) sample.groundBlend = mix(a.groundBlend, b.groundBlend ?? 0, t);
  }
  return sample;
}
function path(id, pts, width, loop = false) {
  let len = 0,
    p = { id, pts, width, loop, len };
  pts.forEach((b, i) => {
    if (i) {
      let a = pts[i - 1];
      len += dist(a, b);
      for (
        let x = Math.floor((Math.min(a.x, b.x) - width) / 50);
        x <= Math.floor((Math.max(a.x, b.x) + width) / 50);
        x++
      )
        for (
          let z = Math.floor((Math.min(a.z, b.z) - width) / 50);
          z <= Math.floor((Math.max(a.z, b.z) + width) / 50);
          z++
        ) {
          let k = x * 1000 + z;
          if (!segments.has(k)) segments.set(k, []);
          segments.get(k).push({ a, b, p });
        }
    }
    b.s = len;
  });
  p.len = len;
  paths.push(p);
  return p;
}
function curve(n, f) {
  return Array.from({ length: n + 1 }, (_, i) => f(i / n));
}
function ring(id, rise) {
  const pts = alignment(id);
  for (const p of pts)
    p.y = rise
      ? baseHeight(p.x) + rise
      : naturalHeight(p.x, p.z) + (p.z > 3800 ? 3.6 * smooth((270 - Math.abs(p.x - 59)) / 175) : 0);
  return path(id, pts, rise ? 22 : 30, true);
}
export const inner = ring('I', 12),
  outer = ring('II', 24),
  regional = ring('R', 0);
const roadbed = regionalRoadbed(regional, (x, z, y, d = Infinity, profile) =>
  skiGrade(x, z, clubGrade(x, z, airfieldGrade(x, z, prisonGrade(x, z, y, d), d, profile), d, profile), d),
);
connectFields((s) => point(regional, s));
connectClubs((s) => point(regional, s), naturalHeight);
connectSeafront((s) => point(regional, s));
// Places at the end of a road of their own from the ring.
connectRoad(prison, point(regional, prison.station));
const spurs = [prison, ...airfields, ...clubs, ...accessRoads].filter((f) => f.station);
for (const b of cityBranches) b.kiosk.y = b.lot.y = naturalHeight(b.kiosk.x, b.kiosk.z);
// A single street junction serves both directions of each raised ring.
export const accesses = [];
for (let side of [-1, 1])
  for (let sign of [-1, 1]) {
    for (let [r, h] of [
      [600, 12],
      [1400, 24],
    ]) {
      const ramp = path(
        'A' + r + '/' + side + '/' + sign,
        curve(90, (t) => {
          let x = side * (r + 72 * (1 - smooth(t))),
            z = sign * 390 * t;
          // The road stays level through the junction. Reach deck height
          // before the two surfaces overlap, so a car can also exit.
          return { x, z, y: mix(height(x, z), baseHeight(x) + h, smooth((Math.abs(z) - 10) / 248)) };
        }),
        12,
      );
      const base = ramp.pts[0];
      let access = accesses.find((a) => a.x === base.x);
      if (!access) {
        access = {
          x: base.x,
          z: base.z,
          y: base.y,
          east: true,
          ring: r === 600 ? inner.id : outer.id,
          side: side < 0 ? 'west' : 'east',
          ramps: [],
        };
        accesses.push(access);
      }
      access.ramps.push(ramp);
    }
    // Follow the new tie-ins exactly. The two links cross over the
    // river at different elevations and run level at their merges.
    const from = inner.pts.find((p) => p.x === -sign * 310 && p.z * side > 0);
    const to = outer.pts.find((p) => p.x === sign * 310 && p.z * side > 0);
    path(
      'T' + side + '/' + sign,
      curve(180, (t) => {
        const x = mix(from.x, to.x, t);
        const u = 2 * Math.min(t, 1 - t);
        const z =
          mix(t < 0.5 ? from.z : to.z, side * 990, smooth(u)) +
          side * (t < 0.5 ? -1 : 1) * 520 * u * u * (1 - u);
        const lift = sign === 1 ? 22 : 14;
        const rise =
          t < 0.5 ? mix(12, lift, smooth((t - 0.1) / 0.4)) : mix(lift, 24, smooth((t - 0.5) / 0.4));
        return { x, z, y: baseHeight(x) + rise };
      }),
      14,
    );
  }
// Corner interchanges. Each pair of signed stations (metres around the
// ring) defines where the two branches finish and their travel directions.
// At the street the branches start perpendicular to the kerb. At the deck
// they follow the actual bend, easing into the carriageway over the last 78 m.
function corner(loop, side, x, z, negative, positive) {
  const east = street(z) === 0;
  const base = { x, z, y: height(x, z), ring: loop.id, side, east, ramps: [] };
  accesses.push(base);
  for (const sign of [-1, 1]) {
    const station = sign < 0 ? negative : positive;
    const dir = Math.sign(station);
    const join = Math.abs(station);
    const at = (back) => {
      const q = point(loop, join - back * dir);
      const offset = 21 * smooth(back / 78);
      return { x: q.x - Math.sin(q.a) * offset, z: q.z + Math.cos(q.a) * offset, y: q.y };
    };
    const end = at(78);
    const heading = point(loop, join - 78 * dir).a;
    // Keep a straight throat until both sidewalks have cleared the road.
    const throat = curve(4, (t) => ({
      x: x + (east ? 0 : sign * 16 * t),
      z: z + (east ? sign * 16 * t : 0),
    }));
    const start = throat.pop();
    const handle = dist(base, end) * (loop === inner ? 0.38 : 0.31);
    const control = (start, finish, out, along, t) =>
      mix(start, finish, smooth(t)) +
      3 * t * (1 - t) * ((1 - t) * (handle - 16) * sign * out - t * handle * dir * along);
    const pts = throat.concat(
      curve(80, (t) => ({
        x: control(start.x, end.x, east ? 0 : 1, Math.cos(heading), t),
        z: control(start.z, end.z, east ? 1 : 0, Math.sin(heading), t),
      })),
    );
    const ramp = path(
      'A' + loop.id + '/' + side + '/' + sign,
      [...pts, ...curve(20, (t) => at(78 * (1 - t))).slice(1)],
      12,
    );
    const top = pts.at(-1).s;
    for (const q of pts) {
      const u = clamp((q.s - 10) / (top - 10), 0, 1);
      // Ease the first and last fifths, with a constant grade in between.
      const grade = u < 0.2 ? (u * u) / 0.32 : u > 0.8 ? 1 - (1 - u) ** 2 / 0.32 : (u - 0.1) / 0.8;
      q.y = mix(mix(height(q.x, q.z), base.y, smooth((q.s - 10) / 30)), end.y, grade);
      // Carry the street's cross slope through the pavement cut, then
      // gradually level the deck as it gains clearance over the ground.
      if (q.s < 45) q.groundBlend = 1 - smooth((q.s - 16) / 29);
    }
    ramp.merge = { dir, join, top };
    base.ramps.push(ramp);
  }
}
corner(inner, 'orchards', -400, -682, -3300, 3890);
corner(inner, 'belvedere', 492, 600, -804, 1270);
corner(outer, 'summit', -1000, -1300, -7040, 7890);
corner(outer, 'dunes', 1200, -1125, -9440, 10320);
corner(outer, 'harbor', -1340, 1200, 4890, -4150);
corner(outer, 'gardens', 1110, 1200, -1360, 2110);

// Shared junctions are separate from pavement samples: arc length starts
// at zero on each fork. Both directions meet each ring tangentially.
function bend(a, b, handle) {
  const coordinate = (u, v, axis, t) =>
    mix(u, v, smooth(t)) + 3 * t * (1 - t) * handle * ((1 - t) * axis(a.a) - t * axis(b.a));
  return curve(Math.ceil(dist(a, b) / 5), (t) => ({
    x: coordinate(a.x, b.x, Math.cos, t),
    z: coordinate(a.z, b.z, Math.sin, t),
  }));
}
function incline(pts, start, end) {
  const len = pts.at(-1).s - pts[0].s;
  const ease = Math.min(65, len / 6);
  for (const p of pts) {
    const s = p.s - pts[0].s;
    const run =
      s < ease
        ? (s * s) / (2 * ease)
        : s > len - ease
          ? len - ease - (len - s) ** 2 / (2 * ease)
          : s - ease / 2;
    p.y = mix(start, end, run / (len - ease));
  }
}
// `exit`: a way down to the ground from the middle of a through road
function fork(id, hub, loop, center, exit) {
  const city = loop === outer;
  const side = city || exit ? -1 : 1;
  const offset = exit ? 21 : city ? 23 : 29;
  for (const dir of [-1, 1]) {
    const join = center + dir * (city ? 248 : 300);
    const tail = curve(25, (t) => {
      const back = (1 - t) * 100;
      const p = point(loop, join - dir * back);
      const d = side * offset * smooth(back / 100);
      return { x: p.x - Math.sin(p.a) * d, z: p.z + Math.cos(p.a) * d, y: p.y, a: p.a + (dir < 0 ? PI : 0) };
    });
    const start = { ...hub, a: hub.a + (city ? PI : 0) };
    const lead = bend(start, tail[0], dist(start, tail[0]) * 0.41);
    const branch = path(id + loop.id + dir, [...lead, ...tail.slice(1)], 18);
    // Both branches share the same elevation until their edges separate.
    const split = lead.findIndex((q) => q.s >= (city ? 146 : exit ? 92 : 118));
    for (const q of lead.slice(0, split)) q.y = hub.y;
    incline(lead.slice(split), hub.y, tail[0].y);
    Object.assign(branch, {
      radial: id,
      from: hub,
      fork: { ring: loop.id, join, dir, side, split: lead[split].s },
    });
  }
}
for (const [id, city, region, controls] of radials) {
  const anchors = controls.map(([x, z, y, degrees]) => ({ x, z, y, a: (degrees * PI) / 180 }));
  const pts = [],
    spans = [];
  for (let i = 1; i < anchors.length; i++) {
    const a = anchors[i - 1],
      b = anchors[i];
    const span = bend(a, b, dist(a, b) * 0.39);
    if (pts.length) span[0] = pts.at(-1);
    pts.push(...span.slice(i === 1 ? 0 : 1));
    spans.push(span);
  }
  const main = path(id, pts, 18);
  spans.forEach((span, i) => incline(span, anchors[i].y, anchors[i + 1].y));
  Object.assign(main, { radial: id, from: anchors[0], to: anchors.at(-1) });
  fork(id, main.from, outer, city);
  fork(id, main.to, regional, region);
}
fork(lakeExit.id, exitHub, paths.find((p) => p.id === lakeExit.on), lakeExit.center, true);
// The bridge over the arm of the lake, from the ground to the ground
export const overpass = Object.assign(path(lakeBridge.id, bridgeLine(), lakeBridge.width), { bridge: true });
const cut = mountainCuts(paths.filter((p) => p.radial));

// Share the rock volumes with the drone and its chase camera. Each
// outcrop follows the bank as it bends away from the lip.
for (const fall of waterfalls) {
  const rng = random(57821 - fall.z);
  fall.rocks = [];
  const rock = (x, y, z, radius, rise) => fall.rocks.push({ x, y, z, radius, rise });
  for (const side of [-1, 1]) {
    const spur = 3 + rng() * 13;
    for (let i = 0; i < 24; i++) {
      const dz = i * 4 - 13 + rng() * 4;
      const z = fall.z + dz;
      const edge = bank(z, side);
      const wall = height(edge, z) - fall.bottom;
      const reach = spur * Math.exp(-((dz - 4) ** 2) / 320);
      const w = 3 + rng() * 6 + reach * 0.65;
      const x = edge - side * (reach * 0.55 - 2);
      const h = wall * (0.38 + rng() * 0.24);
      rock(x, fall.bottom + wall * 0.46, z, w, h);
      rock(x - side * w * 0.32, fall.bottom, z + 3, w * 1.2, h * 1.26);
      for (let j = 0; j < 2; j++) {
        const r = 0.8 + rng() ** 2 * Math.min(7, wall * 0.43);
        rock(x - side * (w * 1.25 + rng() * r * 1.8), fall.bottom, z + rng() * 4, r, r * 0.72);
      }
    }
  }
  // A spine of harder rock splits the sheet on two wider reaches.
  if (fall.split) {
    const x = mix(bank(fall.z, -1), bank(fall.z, 1), fall.split);
    const h = fall.top - fall.bottom;
    rock(x, fall.bottom + h * 0.5, fall.z, 8, h * 0.65);
    for (let i = 0; i < 15; i++) {
      const z = fall.z - 9 + i * 2;
      const scale = 1 - smooth((i - 4) / 12);
      const y = fall.bottom + h * scale * 0.42;
      rock(x + rng() * 10 - 5, y, z, 4 + rng() * 7, h * scale * (0.47 + rng() * 0.23));
    }
  }
}

// Stable map codes follow each ring clockwise from the eastern avenue.
for (const [ring, order] of [
  [inner, ['east', 'belvedere', 'west', 'orchards']],
  [outer, ['east', 'gardens', 'harbor', 'west', 'summit', 'dunes']],
]) {
  for (const a of accesses.filter((j) => j.ring === ring.id)) {
    a.code = ring.id + '-' + (order.indexOf(a.side) + 1);
    a.name = a.z === 0 ? a.side + ring.id : a.side;
  }
}
export const onAccess = (x, z, width = 6, depth = 18) =>
  accesses.some(
    (a) => Math.abs(x - a.x) < (a.east ? width : depth) && Math.abs(z - a.z) < (a.east ? depth : width),
  );
export const streetAccess = (a, b) =>
  accesses.find((j) =>
    j.east ? j.z === a.z && j.x > a.x && j.x < b.x : j.x === a.x && j.z > a.z && j.z < b.z,
  );
const openings = accesses.flatMap((a) =>
  a.ramps
    .filter((r) => r.merge)
    .map((r) => ({
      ring: a.ring,
      side: 1,
      center: point(a.ring === 'I' ? inner : outer, r.merge.join - r.merge.dir * 60),
    })),
);
for (const { fork } of paths)
  if (fork) {
    const { ring, join, dir, side } = fork;
    openings.push({
      ring,
      side,
      center: point(paths.find((p) => p.id === ring), join - dir * 52),
      radius: 60,
    });
  }
openings.push({ ring: 'R', side: 0, center: { x: -3900, z: 0 }, radius: 19 });
for (const { driveway: center, exitSide: side } of spurs) openings.push({ ring: 'R', side, center, radius: 23 });
export const mergeGap = (path, p, side, margin = 0) =>
  openings.some(
    (o) => o.ring === path.id && (!side || side === o.side) && dist(o.center, p) < (o.radius ?? 43) + margin,
  );
// The first metres of the exit to the lake, where it is still a road on the ground
const onGround = (path, s) => path.radial === lakeExit.id && s < 24;
// Both the mesh and collision boundary leave the same gaps at merges.
export function hasBarrier(path, side, p) {
  const x = Math.abs(p.x),
    z = Math.abs(p.z);
  if (path === regional) return false;
  if (path.radial) {
    if (!path.fork) return !mergeGap(path, p, side);
    const s = p.s ?? nearby(p.x, p.z).find((h) => h.p === path)?.s;
    if (onGround(path, s)) return false;
    const { dir, side: edge } = path.fork;
    if (s > path.len - (side === -edge * dir ? 105 : 37)) return false;
    return s > path.fork.split || side !== -edge * dir;
  }
  // Only where it is higher than a step
  if (path.bridge) return Math.abs(p.z - lakeBridge.mid) < 129;
  if (path.id.startsWith('T')) return x < 250;
  if (path.merge) {
    const { dir, top } = path.merge;
    const s = p.s ?? nearby(p.x, p.z).find((h) => h.p === path)?.s;
    return s > 9 && s < top + (side === dir ? 55 : 20);
  }
  if (path.loop && mergeGap(path, p, side)) return false;
  if (path.id.startsWith('A')) return z > 9 && z < (Math.sign(p.x * p.z) === side ? 256 : 328);
  if (side === -1 && x > 550 && z > 250 && z < 345) return false;
  return !(side === (path === inner ? -1 : 1) && x >= 230 && x < 313 && z > (path === inner ? 460 : 1300));
}
// Whether a car is held back at the edge of a deck. An opening for a merge is
// longer than the stretch where both roads really touch, and beside a drop
// there is a rail in all of it.
export function railed(path, side, s) {
  const q = point(path, s);
  q.s ??= s;
  if (hasBarrier(path, side, q)) return true;
  if (path === regional || path.bridge || onGround(path, s) || (path.id.startsWith('A') && s <= 9)) return false;
  const edge = side * (path.width / 2 + 0.05);
  return !nearby(q.x - Math.sin(q.a) * edge, q.z + Math.cos(q.a) * edge).some(
    (r) => r.id !== path.id && Math.abs(r.y - q.y) < 1.4,
  );
}
// The same edge as lines of points for the drawing, cut to within 10 cm.
export function railRuns(path, side) {
  const n = Math.ceil(path.len / 2), at = (i) => (i * path.len) / n;
  const held = Array.from({ length: n + 1 }, (_, i) => railed(path, side, at(i)));
  // Nobody fits through a hole of two metres.
  for (let i = 1; i < n; i++)
    if (!held[i] && held[i - 1]) {
      let j = i;
      while (j <= n && !held[j]) j++;
      if (j <= n && j - i === 1) held.fill(true, i, j);
    }
  const runs = [];
  for (let i = 0; i <= n; i++) {
    if (!held[i]) continue;
    let j = i;
    while (j < n && held[j + 1]) j++;
    const cut = (inside, outside) => {
      for (let k = 0; k < 5; k++) {
        const mid = (inside + outside) / 2;
        if (railed(path, side, mid)) inside = mid;
        else outside = mid;
      }
      return inside;
    };
    const from = i ? cut(at(i), at(i - 1)) : 0, to = j < n ? cut(at(j), at(j + 1)) : path.len;
    const end = (s) => {
      const q = point(path, s), k = Math.max(1, path.pts.findIndex((p) => p.s >= s - 1e-6));
      const [a, b] = [path.pts[k - 1], path.pts[k]], t = clamp((s - a.s) / (b.s - a.s), 0, 1);
      return { x: q.x, z: q.z, y: q.y, s, tangent: q.a, groundBlend: mix(a.groundBlend ?? 0, b.groundBlend ?? 0, t) };
    };
    const inner = path.pts.filter((p) => p.s > from + 0.05 && p.s < to - 0.05);
    // A ring without any opening is one closed line.
    runs.push(from || to < path.len ? [end(from), ...inner, end(to)] : path.pts);
    i = j;
  }
  return runs;
}
export function deckHeight(p, x, z) {
  return p.groundBlend ? p.y + p.groundBlend * (height(x, z) - height(p.x, p.z)) : p.y;
}
export function nearby(x, z, margin = 0) {
  let hits = [];
  for (let { a, b, p } of segments.get(key(x, z)) || []) {
    let dx = b.x - a.x,
      dz = b.z - a.z,
      t = a.section
        ? station(a.section, x - a.x, z - a.z)
        : clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
    if (t < 0) continue;
    let d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
    if (d <= p.width / 2 + margin + 1e-8 && !hits.some((h) => h.id === p.id && h.d <= d))
      hits.push({ id: p.id, d, y: mix(deckHeight(a, x, z), deckHeight(b, x, z), t), s: mix(a.s, b.s, t), p });
  }
  return hits.sort((a, b) => a.d - b.d);
}
export function floor(q, x, z, drive) {
  let g = height(x, z),
    old = q.y ?? g,
    opts = [];
  if ((z < shore && (!river(x, z) || bridge(x, z))) || isleAt(x, z) || onPier(x, z)) opts.push({ id: 'G', y: g });
  if (drive) opts.push(...nearby(x, z));
  // Only change surface within a continuous physical seam.
  let ok = opts.filter((v) => Math.abs(v.y - old) < 1.4);
  return (
    ok.find((v) => v.id === q.floor && v.id !== 'G') ||
    ok.find((v) => v.id === 'R') ||
    ok.find((v) => (v.p?.radial || v.p?.bridge) && (q.floor !== 'G' || v.d < 7)) ||
    ok.find((v) => v.id[0] === 'A' && v.d < 5 && v.y > g + 0.01) ||
    ok[0]
  );
}

// On foot on the elevated roads. The regional ring lies on the ground and is
// left out here. Everybody else keeps walking below them.
const decks = new Map(paths.filter((p) => p !== regional).map((p) => [p.id, p]));
export const elevated = (id) => decks.has(id);
const shoulder = 0.36;
// The first metres of a ramp are still the street.
const above = (r) => decks.has(r.id) && (r.s > 2 || !r.id.startsWith('A'));
export const deckUnder = (p) => (decks.has(p.floor) ? nearby(p.x, p.z).find((r) => r.id === p.floor && above(r)) : undefined);
// The bottom of the sea by the beaches and of the pools behind the villas, for
// whoever walks into the water.
// Boats, shots and the camera meet its surface instead, see `height`.
const swimZone = 90, shelf = 45; // metres from the beach and from an island
// `y`: how high somebody is, because the pier is a roof for a swimmer. On the
// beach its sides are walls of stone.
export function seabed(x, z, y = Infinity) {
  if (lake(x, z)) {
    // A pier is a roof as well, except its platform for swimmers.
    const wood = plankAt(x, z);
    return wood && (wood.step || wood.top < y + 0.5) ? undefined : lakeBed(lakeDistance(x, z));
  }
  if (z < shore) return poolOver(x, z)?.floor;
  if (pierHeight(x, z) < y + 0.5) return;
  const i = isleAt(x, z, shelf), d = i ? radial(i, x, z) - i.r : z - shore;
  if (d < 0 || d > (i ? shelf : swimZone)) return;
  return sea - (i ? 0.17 * d : 0.029 * d + 0.0006 * d * d);
}
// The surface of that water
export const waterOver = (x, z) => (z < shore ? poolOver(x, z)?.level ?? (lake(x, z) ? sea : undefined) : sea);
// Where the feet are in the sea: on the sand, or below the chin where it is too
// deep to stand. Whoever is knocked down floats.
const chin = 1.42;
export function wade(p, x = p.x, z = p.z) {
  const bed = p.floor === 'G' && !p.type ? seabed(x, z, p.y) : undefined;
  return bed === undefined ? undefined : Math.max(bed, waterOver(x, z) - (p.fall ? 0.24 : chin));
}
// Metres of water around somebody on foot
export const depthOf = (p) => (!p.boat && !p.drone && wade(p) !== undefined ? Math.max(0, waterOver(p.x, p.z) - p.y) : 0);
export const groundBelow = (p) => deckUnder(p)?.y ?? wade(p) ?? height(p.x, p.z);
// Whether the rail is between a point beside a road and that road.
function fenced(r, x, z) {
  const q = point(r.p, r.s);
  return railed(r.p, (z - q.z) * Math.cos(q.a) > (x - q.x) * Math.sin(q.a) ? 1 : -1, r.s);
}
// The road under the feet after a step, or nothing at the rail. At the foot of
// a ramp the way goes on between the ramp and the street.
export function deckStep(p, x, z) {
  const here = deckUnder(p), base = here?.y ?? height(p.x, p.z);
  if (!here && Math.abs(p.y - base) > 1.4) return;
  const level = (y) => Math.abs(y - base) < 0.5;
  const roads = nearby(x, z).filter(
    (r) => above(r) && level(r.y) && (r.d <= r.p.width / 2 - shoulder || (r.id === here?.id && r.d < here.d)),
  );
  const y = height(x, z);
  const road = here
    ? (roads.find((r) => r.id === here.id) ?? roads[0])
    : roads.find((r) => r.y > y - 0.05 && !(r.d > r.p.width / 2 - 1.2 && fenced(r, x, z)));
  if (road) return { id: road.id, y: road.y };
  if (here && level(y) && !fenced(here, x, z) && floor({ floor: 'G', y }, x, z, false)) return { id: 'G', y };
}
// The highest road that somebody in the air comes down on.
export function deckBelow(x, z, y) {
  let best;
  for (const r of nearby(x, z)) if (decks.has(r.id) && r.y <= y && r.y > height(x, z) + 0.3 && !(best?.y >= r.y)) best = r;
  return best;
}
export const buildings = [],
  walls = [];
const rng = random(702);
const houses = [];
// The beach houses are hollow as well. Their doors come after those of the lots.
for (const [i, v] of villas.entries())
  Object.assign(v, { villa: true, lot: 200 + i, y: height(v.x, v.z), shore: height(v.x, v.z + 7.8), land: height(v.x, v.z - 6.3) });
export function villaAt(x, z, margin = 0, depthMargin = margin) {
  if (z < 4850 - depthMargin) return;
  let best, least = Infinity;
  for (const v of villas) {
    const dx = Math.abs(v.x - x), dz = Math.abs(v.z - z), d = Math.max(dx, dz);
    if (dx <= 7.6 + margin && dz <= 4.6 + depthMargin && d < least) (best = v), (least = d);
  }
  return best;
}
export function houseAt(x, z, margin = 0, depthMargin = margin) {
  if (z > 4800) return villaAt(x, z, margin, depthMargin);
  const manor = manorAt(x, z, margin, depthMargin);
  if (manor || x < 620 - margin || z < 740 - depthMargin) return manor;
  return houses.find((b) => Math.abs(b.x - x) <= 8.5 + margin && Math.abs(b.z - z) <= 7 + depthMargin);
}
function block(x, z, w, d, h, style, details) {
  let b = { x, z, w, d, h, style, y: height(x, z), ...details };
  buildings.push(b);
  walls.push(b);
}
for (let i = 0; i < 42; i++) {
  let { x, z } = home(i);
  block(x, z, 17, 14, 7, 'house');
  const house = buildings.at(-1);
  house.lot = i;
  houses.push(house);
  for (const side of [-1, 1])
    for (const end of [-1, 1]) walls.push({ x: x + 13 + side * 3.2, z: z + end * 4.7, w: 0.24, d: 0.24, low: 2.94 });
  walls.push({ x: x - 3.04, z: z + 9.06, w: 9.45, d: 1.58, low: 0.48 });
}
// The spatial index is shared by foliage placement, suspension and piers.
export const localStreets = [];
const crossBlocks = new Map();
export function onLocalStreet(x, z, margin = 5) {
  for (let i = Math.floor((x - margin) / 200); i <= Math.floor((x + margin) / 200); i++)
    for (let j = Math.floor((z - margin) / 200); j <= Math.floor((z + margin) / 200); j++) {
      const line = crossBlocks.get(i * 100 + j);
      if (line && nearStreet(line, x, z, margin)) return true;
    }
  return false;
}
function clearDeck(x, z, w, d) {
  for (let u = -w / 2; u < w / 2 + 7; u += 7)
    for (let v = -d / 2; v < d / 2 + 7; v += 7)
      if (nearby(x + Math.min(u, w / 2), z + Math.min(v, d / 2), 5).length) return false;
  return true;
}
for (let x = -1500; x <= 1500; x += 200)
  for (let z = -1500; z <= 1500; z += 200) {
    const { zone } = districtAt(x, z);
    if (zone === 'center') {
      for (const i of [-59, 0, 59])
        for (const j of [-59, 0, 59]) {
          const X = x + i,
            Z = z + j;
          if (
            Math.abs(X) < 118 ||
            Math.abs(Z) < 140 ||
            (X < 0 && X > -200 && Z > -400 && Z < 0) ||
            rng() < 0.15
          )
            continue;
          const w = 27 + rng() * 17,
            d = 27 + rng() * 17;
          if (clearDeck(X, Z, w, d))
            block(X, Z, w, d, 16 + rng() ** 2 * (Math.abs(X) < 300 ? 135 : 80), Math.floor(rng() * 7));
        }
      continue;
    }
    const compact = zone === 'compact',
      villa = zone === 'villa';
    const garage = houses.some((h) => Math.abs(h.x - x) < 100 && Math.abs(h.z - z) < 100);
    const gate = yards.some((h) => Math.abs(h.x - x) < 100 && Math.abs(h.z - z) < 100);
    let streetLine;
    if (compact || (zone === 'town' && rng() < 0.38)) {
      streetLine = subdivision(x, z, rng, garage, gate);
      for (const a of streetLine) a.y = height(a.x, a.z);
      localStreets.push(streetLine);
      crossBlocks.set(Math.floor(x / 200) * 100 + Math.floor(z / 200), streetLine);
    }
    const trailers = compact && !garage && rng() < 0.16;
    const coords = compact ? [-66, -33, 0, 33, 66] : villa ? [-49, 49] : [-58, 0, 58];
    for (const i of coords)
      for (const j of coords) {
        const X = x + i + (rng() - 0.5) * 9,
          Z = z + j + (rng() - 0.5) * 9;
        if (Math.abs(X) < 122 || (garage && j >= 33) || (gate && Math.abs(i) <= 33 && j <= -33)) continue;
        const kind = trailers ? 'trailer' : compact && rng() < 0.075 ? 'flats' : zone;
        const floors = kind === 'flats' ? 3 + (rng() < 0.27) : compact ? 1 : 2 + (!villa && rng() < 0.3);
        const w = villa
          ? 28 + rng() * 6
          : compact
            ? kind === 'flats'
              ? 19
              : 10 + rng() * 5
            : 16 + rng() * 4;
        const d = villa ? 20 + rng() * 5 : trailers ? 5 : compact ? 10 + rng() * 4 : 14 + rng() * 4;
        if (streetLine && nearStreet(streetLine, X, Z, Math.hypot(w, d) / 2 + 6)) continue;
        if (!clearDeck(X, Z, w, d)) continue;
        const facing = j < 0 ? -1 : 1;
        const poolZ = Z - facing * 21;
        const swim = villa && rng() < 0.39 && clearDeck(X, poolZ, 16, 10);
        // Short paths for infill lots, longer ones to the public sidewalk.
        const length = Math.min(
          100 - Math.abs(Z - z) - 15 - d / 2,
          j === 0 ? 6 : villa ? 32 : compact ? 14 : 26,
        );
        const style = Math.floor(rng() * 5);
        if (villa) {
          // Hollow, with one plan for all of them: see manor-plan.js. The trees
          // around keep to `plot`.
          const level = floorLevel(X, Z, facing, terrain, swim), pool = swim ? digPool(X, poolZ, facing, terrain, level) : null;
          const site = found(X, Z, facing, terrain, level, swim), end = d / 2 + length, long = end + site.foot;
          const walk = { x: X, z: Z + facing * (end - long / 2), w: 3.5, d: long };
          block(X, Z, 2 * manorHalf.x, 2 * manorHalf.z, roof, style, { kind, floors, pool, facing, walk, plot: { x: X, z: Z, w, d }, ...site });
          walls.push(...settle(buildings.at(-1)));
          if (pool) for (const o of pool.loungers) walls.push({ x: o.x, z: o.z, w: o.w, d: o.d, y: pool.top, low: o.h });
          continue;
        }
        const walk = { x: X, z: Z + (facing * (d + length)) / 2, w: 1.8, d: length };
        const trailer = trailers ? park(X, Z, w, facing, terrain) : undefined;
        block(X, Z, w, d, floors * 3.15, style, { kind, floors, pool: null, facing, walk, ...(trailer && { trailer }) });
        if (trailer) walls.push(trailer.hitch);
      }
  }
// The first district has a continuous retail frontage and a quieter park
// behind the restaurant. Keep the pavement, driveways and crossings clear.
for (let [x, w, h, style] of [
  [-273, 29, 15, 3],
  [-239, 29, 24, 2],
  [-167, 22, 18, 4],
  [-145, 20, 24, 0],
  [-112, 22, 30, 3],
]) {
  block(x, x < -200 ? -36 : -58, w, 21, h, style);
}
for (let x of [-159, -115])
  for (let z of [-135, -247, -300, -352]) {
    block(x, z, 32, 35, 21 + rng() * 58, Math.floor(rng() * 7));
  }
for (let side of [-1, 1])
  for (let x of [-531, -455, -361, -313, -272, -235, -165, -122, 126, 163, 243, 282, 332, 452, 528]) {
    if (side < 0 && x < 0 && x > -300) continue;
    let width = x === -455 ? 40 : 32;
    const height = 14.4 + Math.floor(rng() * 12) * 3.6,
      style = Math.floor(rng() * 7);
    if (side > 0 && [-361, -313, -235, 126, 163].includes(x)) continue;
    if (x === -455) block(-441, side * 39, 28, 38, height, style);
    else block(x, side * 39, width, 38, height, style);
  }
// The five mansions at the lake, with the same rooms inside. After everybody else,
// because others are saved by their place in the list.
for (const h of mansions) {
  const { x, z, facing, style } = h, level = floorLevel(x, z, facing, terrain, true), pool = digPool(x, z - facing * 21, facing, terrain, level);
  const site = found(x, z, facing, terrain, level, true), end = 19.4, long = end + site.foot;
  const walk = { x, z: z + facing * (end - long / 2), w: 3.5, d: long };
  block(x, z, 2 * manorHalf.x, 2 * manorHalf.z, roof, style, { kind: 'villa', floors: 2, pool, facing, walk, plot: h.ground, street: h.street - facing * 1.6, mansion: h, ...site });
  h.building = buildings.at(-1);
  walls.push(...settle(h.building));
  for (const o of pool.loungers) walls.push({ x: o.x, z: o.z, w: o.w, d: o.d, y: pool.top, low: o.h });
}
layStones(planks, terrain);
// The shop entrance and the driveway must stay accessible even with trees
// enabled. Use the same setback as the paving leading up to the lobby.
export function approach({ x, z, w, d }) {
  const alongX = street(x) - w / 2 < street(z) - d / 2;
  const centre = alongX ? x : z,
    offset = Math.round(centre / 200) * 200 - centre;
  const sign = offset > 0 ? 1 : -1,
    half = (alongX ? w : d) / 2;
  const gap = Math.abs(offset) - half - 15;
  const length = gap > 0 && gap < 25 ? gap : Math.min(3.2, Math.max(0.5, gap));
  const X = x + (alongX ? sign * half : 0),
    Z = z + (alongX ? 0 : sign * half);
  return {
    frontX: X,
    frontZ: Z,
    alongX,
    sign,
    length,
    x: X + (alongX ? (sign * length) / 2 : 0),
    z: Z + (alongX ? 0 : (sign * length) / 2),
    w: alongX ? length : 4.95,
    d: alongX ? 4.95 : length,
  };
}
// Every rich house has a garage, see garage-plan.js. It keeps out of the way of
// everything above, and its drive as well.
for (const b of buildings) {
  if (!b.manor) continue;
  const near = walls.filter((o) => Math.abs(o.x - b.x) < 75 && Math.abs(o.z - b.z) < 75);
  const clear = (x, z, r, roofed) =>
    !(roofed ? nearby(x, z, 4).length : nearby(x, z, 2).some((q) => q.y < terrain(x, z) + 6)) && !onLocalStreet(x, z, 5) && !stoneBy(x, z, r) &&
    !near.some((o) => Math.abs(o.x - x) < o.w / 2 + r && Math.abs(o.z - z) < o.d / 2 + r);
  b.garage = planGarage(b, manorHalf, terrain, clear);
  if (b.garage) walls.push(...b.garage.walls);
}
// Render the same footprints used by walkers, vehicles and saved games.
export const deliveryBay = { x: buyer.x, z: buyer.z, w: 8, d: 11 };
export const inDeliveryBay = (p) =>
  p.floor === 'G' &&
  yards.some((y) => Math.abs(y.x - p.x) <= deliveryBay.w / 2 && Math.abs(y.z - p.z) <= deliveryBay.d / 2) &&
  Math.abs(p.y - height(p.x, p.z)) < 2;
export const inYard = (p, y = closestYard(p)) =>
  p.floor === 'G' &&
  Math.abs(p.x - y.x) < 22.3 &&
  p.z >= y.z - 21 &&
  p.z < y.z + 20.65 &&
  Math.abs(p.y - height(p.x, p.z)) < 2;
export const yardWalls = yards.flatMap(({ x, z }) => [
  { x, z: z + 21, w: 46, d: 0.7 },
  ...[-1, 1].flatMap((s) => [
    { x: x + s * 22.65, z, w: 0.7, d: 42 },
    { x: x + s * 14.5, z: z - 21, w: 17, d: 0.7 },
  ]),
]);
// Keep a clear path straight from the centre platform through the doors.
export const showroom = [
  ['car', -27.6, 0x476490],
  ['taxi', -23, 0x15232f],
  ['suv', -18.4, 0x1a5953],
  ['vezel', -13.8, 0xbc0923],
  ['sport', 0, 0xd02018],
  ['tesla', 13.8, 0xf4f4ed],
  ['model3', 18.4, 0xc31121],
  ['modely', 23, 0x174379],
  ['cybertruck', 27.6, 0xb9bdc0],
  ...Object.entries({ lancer: -9.2, supra: -4.6, gtr: 4.6, rx7: 9.2 }).map(([type, offset]) => [
    type, offset, Object.values(sportsPaints[type])[0],
  ]),
].map(([type, offset, color]) => ({ x: dealer.x + offset, z: 36, type, color }));
// The dealership, the used cars and the real estate office
export const openingHours = [8, 20];
export const dealerOpen = (hour) => hour >= openingHours[0] && hour < openingHours[1];
// Towed cars leave the driveway and the pickup bays at ±24 m free.
export const dealerReturnOffsets = [20, -20, 28, -28, 16, -16, 12, -12, 8, -8];
export const venues = [
  { x: 112, name: 'TSUBOHACHI', color: 0xff9149 },
  { x: 142, name: 'TORIKIZOKU', color: 0xff5687 },
  { x: 172, name: 'HYDRATATION DEPARTMENT', color: 0x54ece4 },
];
// The terrace and the room belong to the same venue. The centre aisle
// stays clear all the way from the pavement to the back counter.
export const barFront = 26.3;
export function barAt(p) {
  if (p.floor !== 'G' || p.z <= 16 || p.z >= 47.5) return;
  return venues.find(({ x }) => Math.abs(p.x - x) < 15);
}
export const barWalls = venues.flatMap(({ x }) => [
  { x, z: 47.3, w: 29.8, d: 0.4 },
  ...[-1, 1].flatMap((side) => [
    { x: x + 14.7 * side, z: 36.8, w: 0.4, d: 21 },
    { x: x + 8.45 * side, z: barFront, w: 12.9, d: 0.4 },
    { x: x + 14.27 * side, z: 22.58, w: 0.24, d: 0.24, post: true },
  ]),
]);
export const barberShop = { x: barber.x, z: 27, w: 16, d: 12, entrance: 4 };
export const clothingShop = { ...barberShop, x: clothingStore.x };
const insideShop = (p, shop) =>
  p.floor === 'G' && !(p.y > 4.7) && Math.abs(p.x - shop.x) < shop.w / 2 && Math.abs(p.z - shop.z) < shop.d / 2;
export const inBarberShop = (p) => insideShop(p, barberShop);
export const inClothingStore = (p) => insideShop(p, clothingShop) || inBoutique(p);
export const agencyShop = { ...barberShop, x: agency.x };
export const inAgency = (p) => insideShop(p, agencyShop);
export const agencyCounter = { x: agency.x, z: 29, w: 4.8, d: 1.2, cover: 1.12 };
export const agencyClerk = { x: agency.x, z: 30.2, w: 0.55, d: 0.48, cover: 1.82 };
// Two tables with a model of a neighbourhood, and an armchair in each front corner
export const agencyTables = [-1, 1].map((s) => ({ x: agency.x + s * 4.9, z: 26.6, w: 2.6, d: 1.5, cover: 1.15 }));
export const agencyChairs = [-1, 1].map((s) => ({ x: agency.x + s * 6.8, z: 22.6, w: 0.9, d: 0.9, cover: 0.9 }));
// The bank and the lawyer are on the north side, so their fronts face south.
export const bankShop = { x: bankOffice.x, z: -27, w: 18, d: 12, entrance: 4, south: true };
export const bankCounter = { x: bankOffice.x, z: -29, w: 6, d: 1.2, cover: 1.12 };
export const bankClerk = { x: bankOffice.x, z: -30.2, w: 0.55, d: 0.48, cover: 1.82 };
// A cash machine at each side wall, and an armchair in each front corner
export const bankMachines = [-1, 1].map((s) => ({ x: bankOffice.x + s * 8.3, z: -28, w: 0.8, d: 1.1, cover: 1.7 }));
export const bankChairs = [-1, 1].map((s) => ({ x: bankOffice.x + s * 7.6, z: -23, w: 0.9, d: 0.9, cover: 0.9 }));
export const lawShop = { x: lawyer.x, z: -27, w: 16, d: 12, entrance: 4, south: true };
export const inLawOffice = (p) => insideShop(p, lawShop);
export const lawDesk = { x: lawyer.x, z: -29, w: 4.2, d: 1.4, cover: 1.05 };
export const lawClerk = { x: lawyer.x, z: -30.4, w: 0.55, d: 0.48, cover: 1.82 };
// Bookcases along the back wall, and two armchairs to wait in
export const lawShelves = [-1, 1].map((s) => ({ x: lawyer.x + s * 5.1, z: -32.45, w: 5, d: 0.6, cover: 3 }));
export const lawChairs = [-1, 1].map((s) => ({ x: lawyer.x + s * 6.8, z: -23.4, w: 0.9, d: 0.9, cover: 0.9 }));
export const clothingCounter = { x: clothingShop.x, z: 29, w: 4, d: 1.2, cover: 1.12 };
export const clothingClerk = { x: clothingShop.x, z: 30.2, w: 0.55, d: 0.48, cover: 1.82 };
export const clothingDisplays = [-1, 1].map((s) => ({ x: clothingShop.x + s * 4.6, z: 22.3, w: 3.5, d: 1.5, cover: 2.25 }));
export const clothingRacks = [-1, 1].map((s) => ({ x: clothingShop.x + s * 5, z: 27, w: 3.6, d: 0.8, cover: 2.1 }));
export const barberCounter = { x: barber.x, z: 29, w: 4.8, d: 1.2, cover: 1.12 };
export const barberClerk = { x: barber.x, z: barberCounter.z + 1.2, w: 0.55, d: 0.48, cover: 1.82 };
export const barberChairs = [-1, 1].flatMap((s) =>
  [24, 28.5].map((z) => ({ x: barber.x + s * 5, z, w: 1.3, d: 1.1, cover: 1.24 })),
);
export const interiors = [
  { x: dealer.x, z: 35, w: 62, d: 22, entrance: 8 },
  { x: armory.x, z: 31, w: 24, d: 20, entrance: 4 },
  barberShop,
  clothingShop,
  agencyShop,
  bankShop,
  lawShop,
];
// Which way the front of a shop looks along z
export const facing = (shop) => (shop.south ? 1 : -1);
export const shopWalls = interiors.flatMap(({ x, z, w, d, entrance, south }) => [
  { x, z: z - (facing({ south }) * d) / 2, w, d: 0.4 },
  ...[-1, 1].flatMap((s) => [
    { x: x + (s * w) / 2, z, w: 0.4, d },
    { x: x + (s * (w + entrance)) / 4, z: z + (facing({ south }) * d) / 2, w: (w - entrance) / 2, d: 0.25, glass: true },
  ]),
]);
export const barTables = venues.flatMap(({ x }) =>
  [-1, 1].map((s) => ({ x: x + s * 6, z: 21, w: 1.2, d: 1.2, cover: 1 })),
);
export const loungeTables = venues.flatMap(({ x }) =>
  [-1, 1].flatMap((s) => [32, 38].map((z) => ({ x: x + s * 7, z, w: 1.2, d: 1.2, cover: 1 }))),
);
export const deltaShop = {
  x: blackMarket.x,
  z: blackMarket.z + 6,
  w: 14,
  d: 8,
  h: 4.6,
  y: height(blackMarket.x, blackMarket.z),
};
walls.push(
  deltaShop,
  ...truckingSites.map((site) => ({ ...site, y: height(site.x, site.z) })),
  ...yards.flatMap(({ x, streetZ }) =>
    [-1, 1].flatMap((s) => [30, 40, 50].map((z) => ({ x: x + s * 16, z: streetZ + z, w: 10, d: 4 }))),
  ),
  ...yardWalls,
  ...shopWalls,
  clothingCounter,
  clothingClerk,
  ...clothingDisplays,
  ...clothingRacks,
  ...[-1, 1].map((s) => ({ x: clothingShop.x + s * 4.8, z: 32.35, w: 4, d: 0.8, cover: 2.7 })),
  agencyCounter,
  agencyClerk,
  ...agencyTables,
  ...agencyChairs,
  bankCounter,
  bankClerk,
  ...bankMachines,
  ...bankChairs,
  lawDesk,
  lawClerk,
  ...lawShelves,
  ...lawChairs,
  barberCounter,
  barberClerk,
  ...barberChairs,
  ...[-1, 1].flatMap((s) => [
    { x: barber.x + s * 7.5, z: 26.25, w: 0.84, d: 7.25, cover: 1.12 },
    { x: barber.x + s * 4.6, z: 32.4, w: 3.4, d: 0.6, cover: 2.45 },
    { x: barber.x + s * 2.34, z: 20.53, w: 0.65, d: 0.88, cover: 4 },
  ]),
  ...barTables,
  ...loungeTables,
  ...barWalls,
  { x: armory.x, z: 31, w: 14, d: 1.4, cover: 1.18 },
  { x: dealer.x, z: 42, w: 10, d: 1.2, cover: 1.18 },
  ...venues.flatMap(({ x }) => [
    { x, z: 43, w: 19, d: 1.2, cover: 1.18 },
    ...[-1, 1].map((s) => ({ x: x + s * 8, z: 25.1, w: 10, d: 1, cover: 1.18 })),
  ]),
);
walls.push(...towerWalls);
export const fixtures = [
  [-138, -26, 0.4, 16, 5],
  [-118, -26, 0.4, 16, 5],
  [-128, -34, 20, 0.4, 5],
  [-134, -18, 8, 0.4, 5],
  [-122, -18, 8, 0.4, 5],
  [-128, -28, 10, 1, 1.2],
];
for (let x of [-135, -121]) for (let z of [-22, -30]) fixtures.push([x, z, 1.7, 1.6, 1]);
// On the roof above them, nobody is in the cafe or in a shop.
export const inside = (q) => Math.abs(q.x + 128) < 10 && q.z < -18 && q.z > -34 && !(q.y > 4.7);
// Index static footprints once. A pedestrian step or a parking probe
// only visits the 50 m cells actually covered by its collision radius.
export const liftSolids = buildLifts(height);
walls.push(...liftSolids, ...prisonWalls);
for (const field of airfields) walls.push(field.terminal, field.mast);
for (const b of branches) walls.push(b.kiosk);
for (const c of clubs) walls.push(...clubWalls(c));
for (const l of usedLots) {
  l.y = l.office.y = height(l.x, l.z);
  walls.push(...usedWalls(l));
}
for (const side of [-1, 1])
  walls.push({ x: oval.x + oval.radius + side * 21, z: oval.finish, y: 0, w: 1.1, d: 1.5, h: 9.4 });
walls.push(...displayCars, grandstand);
for (const b of shops) walls.push({ ...b, y: height(b.x, b.z) });
walls.push(...seafrontWalls(), ...pierWalls(), ...lakeWalls());
const wallCells = new Map();
function index(list) {
  for (const b of list)
    for (let i = Math.floor((b.x - b.w / 2) / 50); i <= Math.floor((b.x + b.w / 2) / 50); i++)
      for (let j = Math.floor((b.z - b.d / 2) / 50); j <= Math.floor((b.z + b.d / 2) / 50); j++) {
        const cell = i * 1000 + j;
        if (!wallCells.has(cell)) wallCells.set(cell, []);
        wallCells.get(cell).push(b);
      }
}
index(walls);
// What is planned after the city: the garages of the buildings
export function solidify(list) {
  walls.push(...list);
  index(list);
}
// Use the same footprint index for the airframe and its chase camera.
// Whether a point inside the outline of a building is also inside its walls.
// The towers of the centre have setbacks and open floors, see towers.js.
export const within = (b, x, y, z, r = 0, over = 0, ground = 0) =>
  b.parts
    ? b.parts.some((o) => y < o.to + over && y > o.from - r && Math.abs(o.x - x) < o.w / 2 + r && Math.abs(o.z - z) < o.d / 2 + r)
    : y < (b.y ?? ground) + (b.h ?? b.cover ?? 4.8) + over;
export function flightBlocked(x, y, z, r, rides) {
  if (prisonRoof(x, y, z, r) || towerAloft(x, y, z, r) || hitsCable(x, y, z, r, rides)) return true;
  // Below ground the building above is only a ceiling.
  const cellar = below(x, y, z);
  if (cellar && y + r > cellar.floor + headroom) return true;
  if (outside(x, z, 10 + r) || y < height(x, z) + 0.3 || coastalWall(x, z, r, y - height(x, z)) || pierAloft(x, z, r, y - pierTop)) return true;
  if (z < -1800 && Math.abs(x) < 220) {
    if (river(x, z) && y < waterLevel(x, z - r) + 0.3) return true;
    for (const fall of waterfalls) {
      if (z < fall.z - 40 || z > fall.z + 110) continue;
      for (const rock of fall.rocks) {
        const horizontal = ((x - rock.x) ** 2 + (z - rock.z) ** 2) / (rock.radius + r) ** 2;
        if (horizontal + ((y - rock.y) / (rock.rise + r)) ** 2 < 1) return true;
      }
    }
  }
  for (let i = Math.floor((x - r) / 50); i <= Math.floor((x + r) / 50); i++)
    for (let j = Math.floor((z - r) / 50); j <= Math.floor((z + r) / 50); j++) {
      const list = wallCells.get(i * 1000 + j);
      if (
        list?.some(
          (b) =>
            b.h &&
            b !== cellar?.b &&
            Math.abs(b.x - x) < b.w / 2 + r &&
            Math.abs(b.z - z) < b.d / 2 + r &&
            within(b, x, y, z, r, b.kind === 'compact' || b.kind === 'town' ? 2 : 0.35),
        )
      )
        return true;
    }
  return nearby(x, z, r).some((t) => Math.abs(y - t.y) < 1.4);
}
// Sample the same indexed walls as walking and flight, but allow a shot
// to pass over low counters and under elevated roads.
export function shotBlocked(w, { x, y, z }, blast) {
  const ground = height(x, z);
  if (y <= ground || nearby(x, z).some((deck) => y < deck.y + 0.1 && y > deck.y - 1)) return true;
  if ((x > 4160 && y < ground + 2.55 && prisonDoorBlocks(w,x,z,0,false)) || prisonRoof(x, y, z) || towerAloft(x, y, z, 0, true) || coastalShot(x, z, y - ground)) return true;
  const cellar = below(x, y, z);
  if (cellar && y > cellar.floor + headroom) return true;
  // The houses of the players are hollow.
  const house = w.houseInteriors && houseAt(x, z, 0.4, 1.9);
  if (house && houseStops(house, x, y, z, w.houseDoors?.[house.lot], blast)) return true;
  const cell = wallCells.get(Math.floor(x / 50) * 1000 + Math.floor(z / 50));
  if (
    cell?.some(
      (b) =>
        b !== house &&
        b !== cellar?.b &&
        !(y > ground + (b.low ?? Infinity)) &&
        Math.abs(b.x - x) <= b.w / 2 &&
        Math.abs(b.z - z) <= b.d / 2 &&
        within(b, x, y, z, 0, 0, ground),
    )
  )
    return true;
  if (!w.doors && Math.abs(z + 18) < 0.15 && Math.abs(x + 128) < 2 && y < 4) return true;
  return fixtures.some(([X, Z, W, D, H]) => Math.abs(x - X) <= W / 2 && Math.abs(z - Z) <= D / 2 && y < H);
}
// Counters, tables, planters and exhibited cars. A player who can jump treats
// them by their height, in footing.js. Everybody else is stopped by them.
const low = (b) => (b.low ?? b.h ?? b.cover ?? 9) < 1.5;
export const lowWalls = () => walls.filter(low);
export function wall(x, z, r = 0, climbing = false) {
  // The garage of a building has walls of its own.
  const cellar = pitAt(x, z)?.b;
  for (let i = Math.floor((x - r) / 50); i <= Math.floor((x + r) / 50); i++)
    for (let j = Math.floor((z - r) / 50); j <= Math.floor((z + r) / 50); j++) {
      const list = wallCells.get(i * 1000 + j);
      if (list?.some((b) => b !== cellar && Math.abs(b.x - x) < b.w / 2 + r && Math.abs(b.z - z) < b.d / 2 + r && !(climbing && low(b)))) return true;
    }
  return fixtures.some(([X, Z, w, d, h]) => Math.abs(x - X) < w / 2 + r && Math.abs(z - Z) < d / 2 + r && !(climbing && h < 1.5));
}
export function solid(x, z, r, drive, climbing = false, w) {
  if (x > 4160 && prisonDoorBlocks(w, x, z, r, drive)) return true;
  if (outside(x, z, 10 + r) || coastalWall(x, z, r)) return true;
  // The open door is for pedestrians only.
  if (drive && Math.abs(x - bars.x) < 45 + r && z > barFront - r && z < 47.5 + r) return true;
  // Vehicles collide with the individual breakable panels.
  if (!drive && Math.abs(x) < 87 && Math.abs(z) < 13 && Math.abs(z) > 12.3 - r) return true;
  if (
    drive &&
    interiors.some(
      (b) => b.x !== dealer.x && Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r,
    )
  )
    return true;
  if (drive && Math.abs(x + 128) < 10 + r && Math.abs(z + 26) < 8 + r) return true;
  // The pools and the verandas are for people.
  if (drive && (poolside(x, z, r) || stoneBy(x, z, r))) return true;
  if (drive && z > 4850 && villas.some((v) => onDeck(x - v.x, z - v.z, r))) return true;
  if (
    x > tunnel.start - r &&
    x < tunnel.end + r &&
    Math.abs(z) > tunnel.inside - r &&
    Math.abs(z) < tunnel.outside + r
  )
    return true;
  // Officers step over a median ('kerb'), but not over tables and fences.
  return hitsBase(x, z, r, drive || climbing) || wall(x, z, r, climbing === true);
}
// For somebody up on a roof: only what reaches as high as their feet. The
// buildings themselves, which have a style, are in roofs.js.
export function solidAloft(x, z, r, y) {
  const ground = height(x, z);
  if (outside(x, z, 10 + r) || coastalWall(x, z, r, y - ground, true)) return true;
  for (let i = Math.floor((x - r) / 50); i <= Math.floor((x + r) / 50); i++)
    for (let j = Math.floor((z - r) / 50); j <= Math.floor((z + r) / 50); j++)
      if (
        wallCells.get(i * 1000 + j)?.some(
          (b) =>
            b.style === undefined && Math.abs(b.x - x) < b.w / 2 + r && Math.abs(b.z - z) < b.d / 2 + r &&
            // The roof is drawn a little lower than some of these walls.
            y < (b.y ?? ground) + (b.low ?? b.h ?? b.cover ?? 4.8) - 0.15,
        )
      )
        return true;
  return fixtures.some(([X, Z, w, d, h]) => Math.abs(x - X) < w / 2 + r && Math.abs(z - Z) < d / 2 + r && y < ground + h);
}
// Median ends are semicircles. The spine runs from lo to hi in street
// coordinates, leaving the full crossing and both sidewalks unobstructed.
export const medians = [],
  piers = [],
  medianRadius = 1.8;
const obstacles = new Map();
function registerBase(east, axis, lo, hi, radius) {
  const base = { east, axis, lo, hi, radius };
  // Include the full vehicle envelope in the broad phase.
  for (let u = Math.floor((lo - 5) / 50); u <= Math.floor((hi + 5) / 50); u++)
    for (let v = Math.floor((axis - 5) / 50); v <= Math.floor((axis + 5) / 50); v++) {
      const k = east ? key(u * 50, v * 50) : key(v * 50, u * 50);
      if (!obstacles.has(k)) obstacles.set(k, []);
      obstacles.get(k).push(base);
    }
  return base;
}
export function atMedian({ east, axis }, u, offset = 0) {
  const x = east ? u : axis - offset,
    z = east ? axis + offset : u;
  return { x, z, y: height(x, z) };
}
function intersectsBase(x, z, r, kind) {
  return (
    obstacles.get(key(x, z))?.some(({ east, axis, lo, hi, radius }) => {
      if (kind === 'pier' && lo !== hi) return false;
      if (kind === 'bed' && lo === hi) return false;
      const u = east ? x : z,
        v = east ? z : x;
      return (u - clamp(u, lo, hi)) ** 2 + (v - axis) ** 2 < (radius + r) ** 2;
    }) ?? false
  );
}
export const hitsBase = (x, z, r, drive) => intersectsBase(x, z, r, drive ? 'pier' : 'all');
export const onMedian = (x, z) => intersectsBase(x, z, 0, 'bed');
function pier(x, z, y, a, width, median = false) {
  if (inLake(x, z) && !clearChannel(x, z)) return;
  if (river(x, z)) {
    const mid = (bank(z, -1) + bank(z, 1)) / 2;
    if (Math.abs(x - mid) < 16) return;
  }
  piers.push({ x, z, y, a, width, median });
  registerBase(true, z, x, x, median ? 1.52 : 1.55);
}
function divide(a, b) {
  const east = a.z === b.z,
    axis = east ? a.z : a.x;
  const loop = Math.abs(axis) === 600 ? inner : Math.abs(axis) === 1400 ? outer : null;
  if (!loop) return;
  // Short islands at the last bend before the deck turns away.
  const limit = Math.abs(axis) - 132;
  const lo = Math.max((east ? a.x : a.z) + 20, -limit);
  const hi = Math.min((east ? b.x : b.z) - 20, limit);
  if (hi - lo < 24) return;
  const bed = registerBase(east, axis, lo, hi, medianRadius);

  bed.columns = [];
  medians.push(bed);
  const n = Math.max(1, Math.ceil((hi - lo - 24) / 48));
  for (let i = 0; i <= n; i++) {
    const u = mix(lo + 12, hi - 12, i / n);
    const { x, y, z } = atMedian(bed, u);
    const deck = nearby(x, z).find((v) => v.p === loop && v.d < 3);
    if (!deck) continue;
    bed.columns.push(u);
    pier(x, z, deck.y, point(loop, deck.s).a, loop.width, true);
  }
  return bed;
}
// The planted strip of the avenue along the beach, without columns
for (const { east, axis, lo, hi } of beds) medians.push(Object.assign(registerBase(east, axis, lo, hi, medianRadius), { columns: [], palms: true }));
// Supports under curves and ramps stay outside the street grid. Where
// two decks converge, the existing pier on the main road carries both.
for (const path of paths) {
  if (path === regional) continue;
  const { pts, width } = path;
  for (let i = 4; i < pts.length - 1; i += 6) {
    const { x, y, z } = pts[i],
      next = pts[i + 1];
    if (y - height(x, z) <= 4 || street(z) < 17 || (!river(x, z) && street(x) < 17)) continue;
    if (onLocalStreet(x, z, 9) || piers.some((p) => Math.hypot(x - p.x, z - p.z) < 5)) continue;
    pier(x, z, y, Math.atan2(next.z - z, next.x - x), width);
  }
}

// Lane graph for city navigation. Elevated connectors terminate only at named joins.
const graph = new Map();
function edge(a, b, cost = dist(a, b), line = [a, b], motor = false) {
  if (!graph.has(a)) graph.set(a, []);
  graph.get(a).push({ b, cost, line, motor });
}
const nodes = new Map();
function node(x, z) {
  let k = x + ',' + z;
  if (!nodes.has(k)) nodes.set(k, { x, z, y: height(x, z) });
  return nodes.get(k);
}
const mouths = localStreets.flatMap((line) => [line[0], line.at(-1)]);
const driveways = [
  ...[...cityBranches.map((b) => b.desk), ...clubs.filter((c) => c.city)].map(({ x, z }) => node(x, Math.round(z / 200) * 200)),
  ...[workshop, tuning, barber, clothingStore, ...truckingStops, agency].map(({ x, z }) => node(x, Math.round(z / 200) * 200)),
  ...yards.map((y) => node(y.x, y.streetZ)),
  ...usedLots.map((l) => node(l.x, l.street)),
  ...lots.flatMap((h) => [4, 13].map((dx) => node(h.x + dx, Math.round(h.z / 200) * 200))),
];
export function streetMouths(a, b) {
  const east = a.z === b.z;
  return mouths
    .filter((p) => (east ? p.z === a.z && p.x > a.x && p.x < b.x : p.x === a.x && p.z > a.z && p.z < b.z))
    .sort((u, v) => (east ? u.x - v.x : u.z - v.z));
}
function linkStreet(a, b) {
  const bed = divide(a, b);
  if (!bed) {
    edge(a, b);
    edge(b, a);
    return;
  }
  const { lo, hi } = bed;
  edge(a, b, dist(a, b), [a, atMedian(bed, lo - 8, -4.8), atMedian(bed, hi + 8, -4.8), b]);
  edge(b, a, dist(a, b), [b, atMedian(bed, hi + 8, 4.8), atMedian(bed, lo - 8, 4.8), a]);
}
export const streets = [];
for (let x = -1600; x <= 1600; x += 200)
  for (let z = -1600; z <= 1600; z += 200) {
    if (x === 0) continue;
    let a = node(x, z);
    for (let b of [x < 1600 && node(x === -200 ? 200 : x + 200, z), z < 1600 && node(x, z + 200)].filter(
      Boolean,
    )) {
      // Stop each island and its row of piers before side-street junctions.
      const gates = a.z === b.z ? driveways.filter((p) => p.z === a.z && p.x > a.x && p.x < b.x) : [];
      const junctions = [a, ...[...streetMouths(a, b), ...gates].sort((u, v) => u.x - v.x || u.z - v.z), b];
      for (let i = 1; i < junctions.length; i++) linkStreet(junctions[i - 1], junctions[i]);
      streets.push([a, b]);
    }
  }
for (let side of [-1, 1]) {
  let a = node(1600 * side, 0),
    b = node(3900 * side, 0);
  edge(a, b);
  edge(b, a);
  streets.push([a, b]);
}
export const raceAccess = [node(-3900, 0), node(speedway.x, 0)];
edge(...raceAccess);
edge(raceAccess[1], raceAccess[0]);
// Join the actual mouths to the surrounding grid, not to a deck above it.
for (const line of localStreets) {
  for (let i = 1; i < line.length; i++) {
    edge(line[i - 1], line[i]);
    edge(line[i], line[i - 1]);
  }
}
for (const f of [airfields[0], ...spurs, beachAvenue, ...resorts.map((r) => r.drive), ...lakeRoads]) {
  let last = f.station ? f.driveway : f === airfields[0] ? node(1600, 0) : node(f.driveway.x, f.driveway.z);
  for (const { a, dx, dz, len } of f.segments) {
    const n = Math.ceil(len / 75);
    for (let i = 0; i <= n; i++) {
      const x = a.x + (dx * i) / n,
        z = a.z + (dz * i) / n;
      if (Math.hypot(x - last.x, z - last.z) < 0.01) continue;
      const next = node(x, z);
      edge(last, next);
      edge(next, last);
      last = next;
    }
  }
}
for (let loop of [inner, outer, regional]) {
  let joins = [];
  for (let p of paths.filter((p) => !p.loop)) {
    for (let end of [0, -1]) {
      let a = p.pts.at(end),
        hit = nearby(a.x, a.z).find((v) => v.p === loop && Math.abs(v.y - a.y) < 0.1);
      if (hit) joins.push({ a, s: hit.s });
    }
  }
  if (loop === regional)
    for (const f of spurs) joins.push({ a: f.driveway, s: f.station });
  if (loop === regional) for (let x of [-3900, 3900]) joins.push({ a: node(x, 0), s: nearby(x, 0)[0].s });
  // Intermediate nodes keep navigation on the deck when the street
  // directly below is closer than the next ramp.
  for (let s = 0; s < loop.len; s += 80) {
    if (!joins.some((j) => Math.abs(j.s - s) < 1)) joins.push({ s, a: point(loop, s) });
  }
  joins.sort((a, b) => a.s - b.s);
  joins.forEach(({ a, s }, i) => {
    let { a: b, s: end } = joins[(i + 1) % joins.length],
      l = (end - s + loop.len) % loop.len;
    let line = curve(Math.ceil(l / 20), (t) => point(loop, s + l * t));
    edge(a, b, l * 0.55, line, true);
    edge(b, a, l * 0.55, [...line].reverse(), true);
  });
}
for (let p of paths.filter((p) => !p.loop)) {
  if (p.radial) {
    const last = p.pts.length - 1, stops = new Map();
    for (let i = 0; i < last; i += 16) stops.set(i, i ? p.pts[i] : p.from);
    stops.set(last, p.to ?? p.pts[last]);
    // Where an exit leaves it
    for (const o of paths)
      if (o.fork?.ring === p.id) stops.set(p.pts.findIndex((q) => q.s > o.fork.join), o.pts.at(-1));
    const order = [...stops.keys()].sort((i, j) => i - j);
    for (let k = 1; k < order.length; k++) {
      const line = p.pts.slice(order[k - 1], order[k] + 1), a = stops.get(order[k - 1]), b = stops.get(order[k]);
      const cost = (line.at(-1).s - line[0].s) * 0.55;
      edge(a, b, cost, line, true);
      edge(b, a, cost, line.slice().reverse(), true);
    }
    continue;
  }
  const a = accesses.find((access) => access.ramps.includes(p)) ?? p.pts[0],
    b = p.pts.at(-1);
  edge(a, b, p.len * 0.7, p.pts, true);
  edge(b, a, p.len * 0.7, [...p.pts].reverse(), true);
}
// What comes down to the ground away from the city meets the road there.
for (const q of [exitHub, overpass.pts[0], overpass.pts.at(-1)]) {
  const n = node(q.x, q.z);
  edge(q, n);
  edge(n, q);
}
// Both ramps share one street-level entrance, reachable from either block.
for (const a of accesses) {
  const u = a.east ? a.x : a.z;
  for (const start of [Math.floor(u / 200) * 200, Math.ceil(u / 200) * 200]) {
    const n = a.east ? node(start, a.z) : node(a.x, start);
    edge(a, n);
    edge(n, a);
  }
}
// `streets` keeps to them as long as they lead there, and takes something raised only
// for a place that has no other way.
export function route(q, d, motor = true, streets = false) {
  // From the ring use the exit facing traffic, even when another exit
  // followed by surface streets would be shorter.
  if (d.ramps && q.floor === d.ring) {
    const here = nearby(q.x, q.z).find((h) => h.id === q.floor);
    if (here) {
      const loop = here.p;
      const dir = Math.cos(q.a - point(loop, here.s).a) < 0 ? -1 : 1;
      for (const ramp of d.ramps) {
        const end = point(ramp, ramp.len);
        const join = nearby(end.x, end.z).find((h) => h.p === loop);
        if (dir * Math.cos(end.a - point(loop, join.s).a) >= 0) continue;
        const distance = ((join.s - here.s) * dir + loop.len) % loop.len;
        const via = curve(Math.max(1, Math.ceil(distance / 12)), (t) =>
          point(loop, here.s + dir * distance * t),
        );
        return [q, ...via, ...ramp.pts.slice().reverse(), d];
      }
    }
  }
  if (d.ramps && (!q.floor || q.floor === 'G') && Math.abs((q.y ?? height(q.x, q.z)) - height(q.x, q.z)) < 1)
    motor = false;
  if (d.field === 'mira' && d.place === 'airfield') {
    const { driveway } = airfields[0];
    if (q.x >= driveway.x - 7 && q.z >= driveway.z + 18 && dist(q, d) < 95) return [q, { x: q.x, z: d.z }, d];
    return [...route(q, driveway, motor, streets), { x: driveway.x, z: d.z }, d];
  }
  // A garage of a building: down its drive and its ramp
  if (d.way) {
    const [mouth, ...inside] = d.way, here = pitAt(q.x, q.z);
    if (q.floor === 'G' && here && here === pitAt(d.x, d.z)) return [q, d];
    return [...route(q, mouth, motor, streets), ...inside, d];
  }
  if (d.garage || d.place === 'home') {
    const z = Math.round(d.z / 200) * 200;
    if (q.floor === 'G' && Math.abs(q.x - d.x) < 3 && Math.abs(q.z - d.z) < 35) return [q, d];
    return [...route(q, { x: d.x, z, floor: 'G' }, motor, streets), d];
  }
  if (d.yard) {
    if (inYard(q, d)) return [q, d];
    return [...route(q, { x: d.x, z: d.streetZ, floor: 'G' }, motor, streets), { x: d.x, z: d.streetZ + 18 }, d];
  }
  if (['dealer', 'bars', 'armory', 'barber', 'clothingStore', 'agency', 'bankOffice', 'lawyer'].includes(d.place) && Math.abs(q.z) < 18) {
    return [...route(q, { x: d.x, z: 0 }, motor, streets), d];
  }
  let nearest = (p) => {
    const elevation = p.y ?? height(p.x, p.z);
    let pick,
      best = Infinity;
    for (let a of graph.keys()) {
      let n = dist(a, p) + Math.abs(a.y - elevation) * 15;
      if (n < best && (motor || (!a.s && a.y === height(a.x, a.z)))) {
        best = n;
        pick = a;
      }
    }
    return pick;
  };
  let a = nearest(q),
    b = nearest(d);
  if (Math.abs(q.z) < 18 && Math.abs(d.z) < 18 && Math.abs(q.y - height(q.x, q.z)) < 1)
    return [q, { x: q.x, z: 0 }, { x: d.x, z: 0 }, d];
  let costs = new Map([[a, 0]]),
    prev = new Map(),
    queue = [a];
  while (queue.length) {
    queue.sort((x, y) => costs.get(y) - costs.get(x));
    let u = queue.pop();
    if (u === b) break;
    for (let e of graph.get(u) || []) {
      if (!motor && e.motor) continue;
      let c = costs.get(u) + e.cost * (streets && e.motor ? 30 : 1);
      if (c < (costs.get(e.b) ?? Infinity)) {
        costs.set(e.b, c);
        prev.set(e.b, [u, e.line]);
        queue.push(e.b);
      }
    }
  }
  let points = [d];
  while (prev.has(b)) {
    let [u, line] = prev.get(b);
    points.unshift(...line);
    b = u;
  }
  return [q, ...points];
}
