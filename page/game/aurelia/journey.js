import { W, R, river, bank, clamp, mix } from './world.js';

// A road graph along shared hex edges keeps convoys out of buildings.
// The river is expensive to cross except at the central stone bridge.
const terrain = new WeakMap();
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function graph(world) {
  const nodes = new Map(),
    gates = new Map(),
    routes = new Map();
  function node(q, r) {
    const id = q + ',' + r;
    if (!nodes.has(id)) nodes.set(id, { x: (q * W) / 2, z: (r * R) / 2, links: new Map() });
    return nodes.get(id);
  }
  const link = (a, b, penalty = 1) => {
    const cost = dist(a, b) * penalty;
    a.links.set(b, cost);
    b.links.set(a, cost);
  };
  for (const c of world.values()) {
    const x = 2 * c.q + c.r,
      z = 3 * c.r;
    const pts = [
      [0, 2],
      [1, 1],
      [1, -1],
      [0, -2],
      [-1, -1],
      [-1, 1],
    ].map(([u, v]) => node(u + x, v + z));
    gates.set(c.key, pts[0]);
    for (let n = 0; n < 6; n++) {
      const a = pts[n],
        b = pts[(n + 1) % 6];
      const water = bank((a.x + b.x) * 0.5, (a.z + b.z) * 0.5) < 0;
      link(a, b, water ? 2.25 : 1);
    }
    if (c.key === '-2,0') {
      const left = { x: river(0) - 6, z: 0, links: new Map(), bridge: -1 },
        right = { x: river(0) + 6, z: 0, links: new Map(), bridge: 1 };
      link(pts[1], right);
      link(pts[2], right);
      link(pts[4], left);
      link(pts[5], left);
      link(left, right);
    }
  }
  return { gates, routes };
}
function shortest(start, end) {
  const open = new Set([start]),
    best = new Map([[start, 0]]),
    prev = new Map();
  while (open.size) {
    let a,
      estimate = Infinity;
    for (const point of open) {
      const value = best.get(point) + dist(point, end);
      if (value < estimate) {
        a = point;
        estimate = value;
      }
    }
    if (a === end) break;
    open.delete(a);
    for (const [b, cost] of a.links) {
      const value = best.get(a) + cost;
      if (value >= (best.get(b) ?? Infinity)) continue;
      best.set(b, value);
      prev.set(b, a);
      open.add(b);
    }
  }
  const path = [];
  for (let n = end; n; n = prev.get(n)) path.unshift(n);
  return path;
}
// Turn onto a paved landing before crossing the bridge. The hex corner on
// either side would otherwise send the wagon through the parapet.
function approach(path) {
  const result = [];
  for (const [i, p] of path.entries()) {
    const prev = path[i - 1],
      next = path[i + 1];
    if (!p.bridge && (prev?.bridge || next?.bridge)) {
      const side = prev?.bridge || next.bridge;
      result.push({ x: river(0) + side * 6.23, z: p.z });
    } else if (p.bridge) {
      const side = p.bridge,
        entry = !!next?.bridge;
      const sign = Math.sign((entry ? prev : next).z);
      const arc = Array.from({ length: 8 }, (_, j) => {
        const angle = (j * Math.PI) / 14;
        return { x: river(0) + side * (4.46 + 1.61 * Math.cos(angle)), z: sign * 1.61 * (1 - Math.sin(angle)) };
      });
      result.push(...(entry ? arc : arc.reverse()));
    } else result.push(p);
  }
  return result;
}
export function itinerary(w, from, to) {
  if (!terrain.has(w)) terrain.set(w, graph(w));
  const { gates, routes } = terrain.get(w),
    id = from + '>' + to;
  if (routes.has(id)) return routes.get(id);
  const path = approach(shortest(gates.get(from), gates.get(to)));
  const points = [];
  const interpolate = (a, b, f) => ({ x: mix(a.x, b.x, f), z: mix(a.z, b.z, f) });
  function add(p) {
    const last = points.at(-1);
    p.s = last ? last.s + dist(last, p) : 0;
    points.push(p);
  }
  add(interpolate(path[0], path[0], 0));
  for (let i = 1; i < path.length - 1; i++) {
    const a = path[i - 1],
      b = path[i],
      c = path[i + 1];
    const radius = Math.min(1.66, dist(a, b) * 0.33, dist(b, c) * 0.33);
    const enter = interpolate(b, a, radius / dist(a, b)),
      exit = interpolate(b, c, radius / dist(b, c));
    for (let n = 0; n <= 4; n++) {
      const f = n / 4;
      add(interpolate(interpolate(enter, b, f), interpolate(b, exit, f), f));
    }
  }
  add(interpolate(path.at(-1), path.at(-1), 0));
  const length = points.at(-1).s;
  function sample(t) {
    const d = clamp(t) * length;
    const j = Math.max(
        1,
        points.findIndex((p) => p.s >= d),
      ),
      a = points[j - 1],
      b = points[j];
    const f = (d - a.s) / (b.s - a.s);
    return { x: mix(a.x, b.x, f), z: mix(a.z, b.z, f), yaw: Math.atan2(b.x - a.x, b.z - a.z) };
  }
  const road = { points, length, sample };
  routes.set(id, road);
  return road;
}
