import { prisonLine } from './shuttle.js';
import { districtAt } from './districts.js';
import { dist, height, PI } from './world.js';

// Each line follows the inside lane of a counterclockwise loop. Stop coordinates
// are distances along a street axis, in travel order from the southwest corner.
const radius = 7,
  lane = 2.6,
  quarter = PI / 2;
export const stopPay = 200;
function line(number, color, left, top, right, bottom, platforms) {
  const corners = [
    [left + lane, bottom - lane],
    [right - lane, bottom - lane],
    [right - lane, top + lane],
    [left + lane, top + lane],
  ];
  const sections = [],
    stops = [];
  let length = 0;
  for (let i = 0; i < 4; i++) {
    const [x, z] = corners[i],
      [X, Z] = corners[(i + 1) % 4];
    const dx = Math.sign(X - x),
      dz = Math.sign(Z - z);
    const run = Math.hypot(X - x, Z - z) - 2 * radius;
    const a = -i * quarter;
    sections.push({ x: x + dx * radius, z: z + dz * radius, dx, dz, run, a, start: length });
    for (const u of platforms[i]) {
      const d = (u - x) * dx + (u - z) * dz;
      const px = x + dx * d,
        pz = z + dz * d;
      const sign = { x: px + dz * (10 - lane), z: pz - dx * (10 - lane) };
      stops.push({
        x: px,
        z: pz,
        a,
        sign,
        s: length + d - radius,
        number,
        name: districtAt(sign.x, sign.z).name,
      });
    }
    length += run + quarter * radius;
  }
  return { number, color, sections, stops, length };
}

export const lines = [
  line(101, 0x008c88, 200, -200, 1000, 800, [[650, 902], [310], [305], [100, 715]]),
  line(102, 0xe2652c, -1000, 200, 200, 1000, [[-883, -310], [715, 310], [-335], [315, 875]]),
  line(103, 0x3978dc, -200, -1000, 1000, -200, [[305, 900], [-900], [902, 320], [-710, -310]]),
  line(104, 0x9153c7, -1000, -800, -200, 200, [[-900, -340], [-300, -700], [-900], [-100]]),
];
export const shuttle = prisonLine();
lines.push(shuttle);
export const inService = (hour) => hour >= 8 && hour < 19;
export const busStops = lines.flatMap((l) => l.stops);
export const nextStop = (c) => lines[c.line].stops[c.stop];
export const following = (c) => (c.stop + 1) % lines[c.line].stops.length;
export const stopDistance = (c, stop = nextStop(c)) => {
  const d = stop.s - c.s;
  return d < 0 ? d + lines[c.line].length : d;
};

export function busPose(route, s) {
  s %= route.length;
  const section = route.sections.findLast((part) => s >= part.start);
  const { dx, dz, run } = section;
  const d = s - section.start,
    turn = Math.max(0, (d - run) / radius);
  const forward = Math.min(run, d) + radius * Math.sin(turn);
  const side = radius * (1 - Math.cos(turn));
  const x = section.x + dx * forward + dz * side;
  const z = section.z + dz * forward - dx * side;
  return { x, z, y: height(x, z), a: section.a - turn, s, arc: turn > 0 };
}

export function busSpeed(c) {
  const section = lines[c.line].sections.findLast((part) => c.s >= part.start);
  const bend = Math.max(0, section.start + section.run - c.s);
  if (section.speed) return Math.min(section.speed, Math.sqrt(8 * stopDistance(c)), Math.sqrt(section.exit ** 2 + 7 * bend));
  return Math.min(15, Math.sqrt(8 * stopDistance(c)), Math.sqrt(25 + 7 * bend));
}

// Match the route on the GPS to the actual street used by the bus. If a
// human driver leaves the line, the ordinary street navigator takes over.
const legs = new Map();
export function busGuide(p, stop) {
  if (p.floor !== 'G') return;
  if (!legs.has(stop)) {
    const line = lines.find((l) => l.number === stop.number);
    const previous = line.stops.at(line.stops.indexOf(stop) - 1);
    const points = [];
    const end = stop.s > previous.s ? stop.s : stop.s + line.length;
    for (let s = previous.s; s < end; s += 5) points.push(busPose(line, s));
    points.push(stop);
    legs.set(stop, points);
  }
  const points = legs.get(stop);
  let best = 0;
  for (let i = 1; i < points.length; i++) if (dist(points[i], p) < dist(points[best], p)) best = i;
  if (dist(points[best], p) < 13) return [p, ...points.slice(Math.min(best + 1, points.length - 1))];
}

export function busMove(c, tick, dt) {
  const arrive = stopDistance(c) <= c.v * dt + 0.001;
  const q = busPose(lines[c.line], arrive ? nextStop(c).s : c.s + c.v * dt);
  if (arrive) Object.assign(q, { stop: following(c), v: 0, waitUntil: tick + 180 });
  return q;
}

export function nearbyBus(w, p) {
  if (p.floor !== 'G') return;
  let best;
  for (const c of w.cars) {
    if (c.type !== 'bus' || c.wreck || c.sinking || c.floor !== 'G' || Math.abs(c.y - p.y) >= 2) continue;
    if (dist(c, p) > 9.5 || (best && dist(c, p) >= dist(best, p))) continue;
    best = c;
  }
  return best;
}
