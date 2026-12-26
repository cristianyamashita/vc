import { airfields } from './airfields.js';
import { clubs } from './clubs.js';
import { accessRoads, avenue as beachAvenue, resorts } from './seafront.js';
import { roadWidth } from './districts.js';
// Split the city's road network at the actual start and finish, retaining
// direction at each merge. A junction on a deck is distinct from one below.
import {
  raceAccess,
  streetAccess,
  streets,
  localStreets,
  streetMouths,
  paths,
  accesses,
  nearby,
  point,
  dist,
  height,
  clamp,
  medians,
} from './world.js';

const { sin, cos, atan2, abs } = Math;
const angle = (a, b) => atan2(b.z - a.z, b.x - a.x);
export const roads = streets.map(([a, b]) => {
  const east = a.z === b.z;
  const divided = medians.some(
    (m) =>
      m.east === east &&
      m.axis === (east ? a.z : a.x) &&
      m.lo >= (east ? a.x : a.z) &&
      m.hi <= (east ? b.x : b.z),
  );
  const len = dist(a, b);
  const width = roadWidth(east, east ? a.z : a.x, east ? (a.x + b.x) / 2 : (a.z + b.z) / 2);
  return {
    len,
    a,
    b,
    east,
    divided,
    width,
    offset: divided ? (width > 8 ? 6.9 : 4.65) : width > 8 ? width / 6 : 2.9,
    joins: [
      { s: 0, node: a },
      { s: len, node: b },
    ],
  };
});
for (const road of roads) {
  for (const node of streetMouths(road.a, road.b)) road.joins.push({ s: dist(node, road.a), node });
  const node = streetAccess(road.a, road.b);
  if (node) road.joins.push({ s: dist(node, road.a), node });
}
for (const f of airfields)
  if (!f.station) {
    const road = roads.find(
      (r) => r.a.z === 0 && r.b.z === 0 && r.a.x < f.driveway.x && r.b.x > f.driveway.x,
    );
    road.joins.push({ s: dist(road.a, f.driveway), node: f.driveway });
  }
const spurs = [...clubs.filter((c) => c.station), ...accessRoads];
// The roads at the beach meet in the same nodes.
const corners = new Map();
const corner = (p) => {
  const key = p.x + ',' + p.z;
  if (!corners.has(key)) corners.set(key, p);
  return corners.get(key);
};
const seaLines = [...accessRoads, beachAvenue, ...resorts.map((r) => r.drive)].map((f) => ({ line: f.road.map(corner), wide: f === beachAvenue }));
const wideLines = new Set(seaLines.filter((o) => o.wide).map((o) => o.line));
for (const line of [...localStreets, ...[...airfields, ...clubs.filter((c) => c.station)].map((f) => f.road), ...seaLines.map((o) => o.line)]) {
  const wide = wideLines.has(line);
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1],
      b = line[i],
      len = dist(a, b);
    roads.push({
      a,
      b,
      len,
      local: !wide,
      width: wide ? 11 : 4,
      offset: wide ? 6.4 : 1.85,
      ...(wide && { divided: true, east: true }),
      joins: [
        { s: 0, node: a },
        { s: len, node: b },
      ],
    });
  }
}
const [gate, paddock] = raceAccess;
roads.push({
  a: gate,
  b: paddock,
  len: dist(gate, paddock),
  width: 10,
  offset: 2.9,
  joins: [
    { s: 0, node: gate },
    { s: dist(gate, paddock), node: paddock },
  ],
});
for (const r of roads) {
  r.dx = (r.b.x - r.a.x) / r.len;
  r.dz = (r.b.z - r.a.z) / r.len;
}
const decks = paths.map((p) => ({ p, len: p.len, offset: p.loop || p.radial ? 3.6 : 1.65, joins: [] }));
function joinLoop(node) {
  const hit = nearby(node.x, node.z).find((h) => h.p.loop && abs(h.y - node.y) < 0.12);
  if (hit) decks.find((d) => d.p === hit.p).joins.push({ s: hit.s, node });
}
for (const f of [...airfields, ...spurs]) if (f.station) joinLoop(f.driveway);
for (const road of roads)
  for (const node of [road.a, road.b]) if (road.b !== paddock && abs(node.x) === 3900) joinLoop(node);
for (const d of decks)
  if (!d.p.loop) {
    const access = accesses.find((a) => a.ramps.includes(d.p));
    const first = access ?? d.p.from ?? d.p.pts[0],
      last = d.p.to ?? d.p.pts.at(-1);
    d.joins.push({ s: 0, node: first }, { s: d.len, node: last });
    if (!access && !d.p.from) joinLoop(first);
    if (!d.p.to) joinLoop(last);
  }
function at(r, s) {
  if (r.p) return point(r.p, s);
  const x = r.a.x + r.dx * s,
    z = r.a.z + r.dz * s;
  return { x, z, y: height(x, z) };
}
function locate(q, source) {
  const matches = nearby(q.x, q.z);
  const deck = matches.find((h) =>
    source
      ? h.id === q.floor
      : q.floor
        ? h.id === q.floor
        : h.id === 'R' || h.p.radial || (h.p.loop && h.d < 5 && abs(h.y - height(q.x, q.z)) > 2),
  );
  if (deck) return { road: decks.find((r) => r.p === deck.p), s: deck.s };
  let best = Infinity,
    hit;
  for (const r of roads) {
    const s = clamp((q.x - r.a.x) * r.dx + (q.z - r.a.z) * r.dz, 0, r.len);
    const score = dist(q, at(r, s)) + (source ? 2 * abs(r.dx * sin(q.a) - r.dz * cos(q.a)) : 0);
    if (score < best) {
      best = score;
      hit = { road: r, s };
    }
  }
  return hit;
}
function split(anchor) {
  const { road, s } = anchor;
  const shared = road.joins.find((j) => abs(j.s - s) < 0.3);
  return { s, node: shared?.node ?? at(road, s), road };
}
function edges(start, end) {
  const graph = new Map();
  for (const r of [...roads, ...decks]) {
    const list = r.joins.slice();
    for (const a of [start, end]) if (a.road === r && !list.some((j) => j.node === a.node)) list.push(a);
    list.sort((a, b) => a.s - b.s);
    if (r.p?.loop) list.push({ node: list[0].node, s: list[0].s + r.len });
    for (let i = 1; i < list.length; i++) {
      for (const sign of [1, -1]) {
        const a = list[sign > 0 ? i - 1 : i],
          b = list[sign > 0 ? i : i - 1],
          len = abs(a.s - b.s);
        if (len < 0.01) continue;
        const from = angle(a.node, at(r, a.s + sign * Math.min(len, 2)));
        const to = angle(at(r, b.s - sign * Math.min(len, 2)), b.node);
        const edge = { node: b.node, road: r, s: a.s, sign, len, from, to };
        if (!graph.has(a.node)) graph.set(a.node, []);
        graph.get(a.node).push(edge);
      }
    }
  }
  return graph;
}
// Dijkstra over directed links. Reject hairpins at the ends of ramps.
function itinerary(start, end, heading, quick) {
  const graph = edges(start, end);
  const queue = [{ node: start.node, to: heading, cost: 0 }];
  const costs = new Map();
  while (queue.length) {
    queue.sort((a, b) => b.cost - a.cost);
    const q = queue.pop();
    if (q.link && q.cost > costs.get(q.link)) continue;
    if (q.node === end.node) {
      const result = [];
      for (let e = q; e.link; e = e.prev) result.unshift(e.link);
      return result;
    }
    for (const link of graph.get(q.node) ?? []) {
      // From the city, reach the selected entrance by street, without
      // descending the same ramp the driver has asked to take.
      if (end.node.ramps && !start.road.p && link.road.p) continue;
      if (
        end.node.ramps &&
        start.road.p?.id === end.node.ring &&
        link.road.p !== start.road.p &&
        !end.node.ramps.includes(link.road.p)
      )
        continue;
      const turn = cos(link.from - q.to);
      const uTurn = !q.link && quick && !link.road.p && !link.road.divided && link.len > 18;
      if (turn < -0.35 && !uTurn) continue;
      const cost =
        q.cost +
        link.len * (link.road.p?.loop || link.road.p?.radial ? 0.53 : link.road.p ? 0.76 : 1) +
        (turn < 0.5 ? 21 : 0);
      if (cost >= (costs.get(link) ?? Infinity)) continue;
      costs.set(link, cost);
      queue.push({ node: link.node, to: link.to, link, cost, prev: q });
    }
  }
}
// Offset the centre line into a travel lane. Intersect adjacent offset
// lines at the corner to keep turns on the correct side of the islands.
function lane(raw) {
  const line = [];
  for (let i = 0; i < raw.length; i++) {
    const q = raw[i],
      prev = raw[i - 1],
      next = raw[i + 1];
    const a = prev ? angle(prev, q) : angle(q, next),
      b = next ? angle(q, next) : a;
    const u = q.side,
      v = next?.side ?? u;
    const bend = atan2(sin(b - a), cos(b - a));
    const shift = abs(bend) > 0.45 ? clamp((u * cos(bend) - v) / sin(bend), -6, 6) : 0;
    const x = q.x - sin(a) * u + cos(a) * shift,
      z = q.z + cos(a) * u + sin(a) * shift;
    const dot = {
      x,
      z,
      y: q.y,
      floor: q.floor,
      laneOffset: u,
      width: q.width,
      canCross: q.canCross,
      angle: b,
      bend,
    };
    if (!line.length || dist(line.at(-1), dot) > 0.2) line.push(dot);
  }
  for (let i = line.length - 1; i >= 0; i--) {
    const q = line[i],
      n = line[i + 1];
    q.left = n ? n.left + dist(q, n) : 0;
    if (n) q.angle = angle(q, n);
  }
  return line;
}
export function pilotRoute(c, d, quick = false) {
  const driveway = d.garage || d.yard || d.place === 'tuning' || d.place === 'speedway';
  const start = split(locate(c, true));
  // A place or a home near an elevated route is always on the street.
  const end = split(locate(d.yard ? { ...d, z: d.streetZ } : d, false));
  const links = itinerary(start, end, c.a, quick);
  if (!links) return;
  if (!links.length && !d.ramps) {
    if (!driveway || dist(c, d) < 4) return;
    return lane([
      { ...c, side: 0 },
      { ...d, side: 0 },
    ]);
  }
  // Arriving via a descending branch completes an exit. From street
  // level, take the branch most closely aligned with the approach.
  if (d.ramps && !d.ramps.includes(links.at(-1)?.road.p)) {
    const incoming = links.at(-1)?.to ?? c.a;
    const ramp = d.ramps.reduce((a, b) =>
      cos(point(a, 0).a - incoming) > cos(point(b, 0).a - incoming) + 0.01 ? a : b,
    );
    const road = decks.find((r) => r.p === ramp);
    links.push({ road, s: 0, sign: 1, len: road.len });
    const ring = decks.find((r) => r.p?.id === d.ring),
      join = ring.joins.find((j) => j.node === ramp.pts.at(-1));
    links.push({
      road: ring,
      s: join.s,
      sign: Math.sign(cos(point(ramp, ramp.len).a - point(ring.p, join.s).a)),
      len: 65,
    });
  }
  const raw = [];
  for (const { road, s, sign, len } of links) {
    const n = road.p ? Math.ceil(len / 6) : 1;
    for (let i = raw.length ? 1 : 0; i <= n; i++) {
      const q = at(road, s + (sign * len * i) / n);
      raw.push({
        x: q.x,
        z: q.z,
        y: q.y,
        floor: road.p?.id ?? 'G',
        side: -road.offset,
        width: road.width,
        canCross: road.p ? road.p.loop || road.p.id === road.p.radial : !road.divided,
      });
    }
  }
  if (!start.road.p && dist(start.node, c) > 9) raw.unshift({ ...c, side: 0 });
  if (driveway) raw.push({ ...d, side: 0 });
  const line = lane(raw);
  if (line.length < 2) return;
  // Pull to the kerb near a building, staying on the road.
  const last = line.at(-1);
  if (last.floor === 'G' && !d.ramps && dist(d, last) > 5) {
    const a = last.angle;
    const projected = (d.z - last.z) * cos(a) - (d.x - last.x) * sin(a);
    const shift = clamp(projected, -3.2, end.road.divided ? 0.5 : 8.75);
    const before = line.at(-2);
    if (dist(before, last) > 30) {
      line.splice(-1, 0, { ...last, x: last.x - 26 * cos(a), z: last.z - 26 * sin(a), left: 26 });
      last.x -= sin(a) * shift;
      last.z += cos(a) * shift;
      last.laneOffset = 0;
      line.at(-2).angle = angle(line.at(-2), last);
      line.at(-2).left = dist(line.at(-2), last);
    }
  }
  return line;
}
