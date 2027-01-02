import { prison } from './prison.js';
import { airfields } from './airfields.js';
import { clubs } from './clubs.js';
import { exit, lakeRoads } from './lake.js';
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
const spurs = [...clubs.filter((c) => c.station), prison, ...accessRoads];
// The roads at the beach and at the lake meet in the same nodes.
const corners = new Map();
const corner = (p) => {
  const key = p.x + ',' + p.z;
  if (!corners.has(key)) corners.set(key, p);
  return corners.get(key);
};
const seaLines = [...accessRoads, beachAvenue, ...resorts.map((r) => r.drive), ...lakeRoads].map((f) => ({ line: f.road.map(corner), wide: f === beachAvenue }));
const wideLines = new Set(seaLines.filter((o) => o.wide).map((o) => o.line));
for (const line of [...localStreets, ...[...airfields, ...clubs.filter((c) => c.station), prison].map((f) => f.road), ...seaLines.map((o) => o.line)]) {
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
const decks = paths.map((p) => ({ p, len: p.len, offset: p.loop || p.radial ? 3.6 : p.bridge ? 1.85 : 1.65, joins: [] }));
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
    const away = d.p.bridge || d.p.radial === exit.id;
    const first = access ?? (away ? corner(d.p.pts[0]) : d.p.from ?? d.p.pts[0]),
      last = d.p.bridge ? corner(d.p.pts.at(-1)) : d.p.to ?? d.p.pts.at(-1);
    d.joins.push({ s: 0, node: first }, { s: d.len, node: last });
    if (d.p.bridge) continue;
    // An exit in the middle of a through road
    const through = d.p.fork && decks.find((o) => o.p.id === d.p.fork.ring && !o.p.loop);
    if (through) {
      through.joins.push({ s: d.p.fork.join, node: last });
      continue;
    }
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
        : h.id === 'R' || h.p.radial || h.p.bridge || (h.p.loop && h.d < 5 && abs(h.y - height(q.x, q.z)) > 2),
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
// The cheapest first. A route is planned again in the middle of a chase, so it
// has to fit into a frame.
function push(heap, item) {
  let i = heap.push(item) - 1;
  while (i) {
    const up = (i - 1) >> 1;
    if (heap[up].cost <= item.cost) break;
    heap[i] = heap[up];
    i = up;
  }
  heap[i] = item;
}
function pop(heap) {
  const top = heap[0], item = heap.pop(), n = heap.length;
  if (!n) return top;
  let i = 0;
  for (;;) {
    let k = 2 * i + 1;
    if (k >= n) break;
    if (k + 1 < n && heap[k + 1].cost < heap[k].cost) k++;
    if (heap[k].cost >= item.cost) break;
    heap[i] = heap[k];
    i = k;
  }
  heap[i] = item;
  return top;
}
// How much a stretch near something to stay away from adds to its cost.
function dread({ road, s, sign, len }, avoid) {
  let worst = 0;
  const n = Math.min(6, Math.ceil(len / 60));
  for (const o of avoid)
    for (let i = 0; i <= n; i++) {
      const q = road.p ? point(road.p, s + (sign * len * i) / n) : road.a;
      let gap;
      if (road.p) gap = dist(q, o) + 4 * abs(q.y - (o.y ?? q.y));
      else {
        // The nearest point of a straight street says it all.
        const t = clamp((o.x - road.a.x) * road.dx + (o.z - road.a.z) * road.dz, Math.min(s, s + sign * len), Math.max(s, s + sign * len));
        const near = at(road, t);
        gap = dist(near, o) + 4 * abs(near.y - (o.y ?? near.y));
        i = n;
      }
      if (gap < o.r) worst = Math.max(worst, o.cost * (1 - (0.6 * gap) / o.r));
    }
  return worst;
}
// Dijkstra over directed links. Reject hairpins at the ends of ramps. `escape`
// is how somebody flees: which places to stay away from, whether there is time to
// turn around, how many metres it takes to slow down for a corner, and a taste for
// the expressways, where the patrols are slower. Without `avoid` it is only a change
// of route on the move. `streets` stays off everything raised as long as there is a
// street: some places can be reached in no other way.
function itinerary(start, end, heading, quick, escape, streets, { berth, a: side, jams } = {}) {
  const graph = edges(start, end);
  const queue = [{ node: start.node, to: heading, cost: 0, run: 0 }];
  const costs = new Map();
  const [ring, deck] = streets ? [20, 20] : escape?.avoid ? [0.3, 0.5] : [0.53, 0.76];
  while (queue.length) {
    const q = pop(queue);
    if (q.link && q.cost > costs.get(q.link)) continue;
    // A place at the kerb is only reached on its own side of the street.
    if (q.node === end.node && (!berth || cos(q.to - side) > 0.7)) {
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
      const uTurn = !q.link && quick && escape?.turn !== false && !link.road.p && !link.road.divided && link.len > 18;
      if (turn < -0.35 && !uTurn) continue;
      if (escape && turn < 0.8 && q.run < escape.reach && !uTurn) continue;
      const cost =
        q.cost +
        // Nobody takes a narrow street with parked cars as a shortcut to park.
        link.len * (link.road.p?.loop || link.road.p?.radial ? ring : link.road.p ? deck : berth && link.road.local ? 2.5 : 1) +
        (turn < 0.5 ? 21 : 0) +
        (escape?.avoid ? dread(link, escape.avoid) : 0) +
        (jams?.length ? dread(link, jams) : 0);
      if (cost >= (costs.get(link) ?? Infinity)) continue;
      costs.set(link, cost);
      push(queue, { node: link.node, to: link.to, link, cost, prev: q, run: q.run + link.len });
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
// Along the lane, over to the kerb and straight into the place `d`, a pose.
function berth(line, d) {
  const last = line.at(-1), a = d.a, back = (u, side) => ({ ...last, x: d.x - u * cos(a) - side * sin(a), z: d.z - u * sin(a) + side * cos(a) });
  const shift = (last.z - d.z) * cos(a) - (last.x - d.x) * sin(a), along = (q) => (d.x - q.x) * cos(a) + (d.z - q.z) * sin(a);
  const straight = 8, slope = Math.max(20, 4 * abs(shift));
  line.pop();
  // Other streets that join here leave points in between.
  while (line.length > 1 && along(line.at(-1)) < straight + slope + 2 && abs(line.at(-1).bend) < 0.1) line.pop();
  const room = along(line.at(-1)) - straight - 2;
  if (room > slope) line.push(back(straight + slope, shift));
  if (room > 8) line.push({ ...back(straight, 0), laneOffset: 0 });
  line.push({ ...back(0, 0), laneOffset: 0 });
  for (let i = line.length - 1; i >= 0; i--) {
    const q = line[i], next = line[i + 1];
    q.y = q.floor === 'G' ? height(q.x, q.z) : q.y;
    q.left = next ? next.left + dist(q, next) : 0;
    q.angle = next ? angle(q, next) : line[i - 1] ? angle(line[i - 1], q) : a;
  }
  for (let i = 1; i < line.length; i++) line[i].bend = atan2(sin(line[i].angle - line[i - 1].angle), cos(line[i].angle - line[i - 1].angle));
  return line;
}
export function pilotRoute(c, d, quick = false, escape, streets = false) {
  const driveway = d.place === 'prison' || d.garage || d.yard || d.place === 'tuning' || d.place === 'speedway';
  const start = split(locate(c, true));
  // A place or a home near an elevated route is always on the street.
  const end = split(locate(d.streetZ === undefined ? d : { ...d, z: d.streetZ }, false));
  const links = itinerary(start, end, c.a, quick, escape, streets, d);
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
  if (d.berth) return berth(line, d);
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

// Where to lose the police. Usually far along an expressway, where most cars are faster
// than a patrol, and away from the ones that are near. A car that is only a little
// faster needs the long straights of the outer ring. `tried` counts the best places
// that did not work out.
const havens = paths
  .filter((p) => p.loop)
  .flatMap((p) => {
    const n = Math.round(p.len / 1200);
    return Array.from({ length: n }, (_, i) => ({ ...point(p, ((i + 0.5) * p.len) / n), p, s: ((i + 0.5) * p.len) / n, floor: p.id }));
  });
// For whoever keeps off the expressways: a crossing far across the city, best straight
// on, because every corner costs what the patrols are slower.
const crossings = [...new Set(roads.filter((r) => !r.local && r.b !== paddock).flatMap((r) => [r.a, r.b]))]
  .filter((q) => Math.max(abs(q.x), abs(q.z)) <= 1600);
function hideout(c, threats, tried) {
  // One that is close would be reached before there is room to turn off.
  const ranked = crossings.filter((h) => dist(c, h) > 700).map((h) => {
    const gap = dist(c, h), away = angle(c, h);
    let score = abs(gap - 1500) / 1500 + 0.9 * (1 - cos(away - c.a));
    for (const o of threats) score += cos(angle(c, o) - away) * Math.max(0, 1 - dist(c, o) / 900) * 0.9;
    return { h, score };
  });
  ranked.sort((a, b) => a.score - b.score);
  // The next best ones are around the corner from the best, so take bigger steps.
  const { h } = ranked[(tried * 7) % ranked.length];
  return { x: h.x, y: height(h.x, h.z), z: h.z, floor: 'G' };
}
export function haven(c, threats, slow, tried = 0, streets = false) {
  if (streets) return hideout(c, threats, tried);
  const deck = nearby(c.x, c.z).find((h) => h.id === c.floor && h.p.loop);
  const ranked = havens.map((h) => {
    const gap = dist(c, h), away = angle(c, h), outer = h.p.id === 'R', far = slow && outer ? 3600 : 1900;
    let score = abs(gap - far) / far + (h.p.id === 'I' ? 0.35 : 0) - (slow && outer ? 1.4 : 0);
    for (const o of threats) score += cos(angle(c, o) - away) * Math.max(0, 1 - dist(c, o) / 900) * 0.9;
    if (!deck) score += 0.5 * (1 - cos(away - c.a));
    else if (h.p === deck.p) {
      // Straight on, about a third of the way around, and never back.
      const sign = Math.sign(cos(point(deck.p, deck.s).a - c.a)) || 1;
      const ahead = (((sign * (h.s - deck.s)) % h.p.len) + h.p.len) % h.p.len;
      score = abs(ahead - Math.min(3200, 0.4 * h.p.len)) / 3200 - (slow && !outer ? 0 : 1) - (slow && outer ? 1.4 : 0);
    } else score += 0.6;
    return { h, score };
  });
  ranked.sort((a, b) => a.score - b.score);
  const { h } = ranked[tried % ranked.length];
  return { x: h.x, y: h.y, z: h.z, floor: h.floor };
}

// Where to pull over with nowhere to go: the nearest free kerb with room to slow down,
// halfway between two crossings and on the side the car arrives by. It plans one way at
// a time, because all of them together would hold up a frame.
function* kerb(c, taken, streets) {
  const reach = (c.v * c.v) / 18, need = reach + 45 + abs(c.v) / 2;
  const middle = (r) => ({ x: (r.a.x + r.b.x) / 2, z: (r.a.z + r.b.z) / 2 });
  // Behind the car it takes a way around.
  const cost = (q) => dist(c, q) * (1.6 - 0.6 * cos(angle(c, q) - c.a));
  const near = roads
    .filter((r) => r.len > 60 && r.b !== paddock)
    .map((r) => ({ r, q: middle(r) }))
    .filter(({ q }) => dist(c, q) > need)
    .sort((a, b) => cost(a.q) - cost(b.q))
    .slice(0, 12);
  let best;
  // Up on an expressway they only tell where the first exit is, whatever the side.
  const raised = c.floor !== 'G';
  for (const { r, q } of raised ? near.slice(0, 6) : near) {
    if (!raised && best?.line[0].left < need + 160) break;
    for (const side of raised ? [1] : [-1, 1]) {
      const spot = { x: q.x - (side * 11 * (r.b.z - r.a.z)) / r.len, z: q.z + (side * 11 * (r.b.x - r.a.x)) / r.len, floor: 'G' };
      const line = pilotRoute(c, spot, false, { turn: abs(c.v) < 13, reach }, streets);
      yield;
      const last = line?.at(-1);
      if (!last || line[0].left < need || line[0].left >= best?.line[0].left) continue;
      // On its own side of the street, and with nobody parked there.
      if (!raised && (spot.z - last.z) * cos(last.angle) - (spot.x - last.x) * sin(last.angle) > 0) continue;
      if (taken.some((o) => o !== c && dist(o, last) < 9)) continue;
      best = { spot, line };
    }
  }
  // Then look around that exit.
  const down = raised && best?.line.find((q) => q.floor === 'G');
  if (!down) return best;
  const exit = yield* kerb({ ...down, a: down.angle, v: 13 }, taken, streets);
  const line = exit && pilotRoute(c, exit.spot, false, { turn: false, reach }, streets);
  return line && line[0].left < best.line[0].left + 300 ? { spot: exit.spot, line } : best;
}
export function* layby(c, taken, streets = false) {
  const still = () => ({ ...c, v: 0 });
  // Too fast for every corner near a dead end: brake first.
  const spot = ((yield* kerb({ ...c }, taken, streets)) ?? (yield* kerb(still(), taken, streets)))?.spot;
  if (!spot) return;
  // The car has moved on meanwhile.
  const line = pilotRoute(c, spot, false, { turn: abs(c.v) < 13, reach: (c.v * c.v) / 18 }, streets) ?? pilotRoute(still(), spot, false, undefined, streets);
  return line && { spot, line };
}
