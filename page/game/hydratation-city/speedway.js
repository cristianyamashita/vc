import { hasMarks } from './signature.js';

// The west oval is a ground surface. Distances are in metres, measured
// outwards from the centreline. Both ends share the same cross section.
export const oval = {
  x: -4375,
  north: -1050,
  south: 1690,
  radius: 250,
  half: 18,
  extra: 32,
  taper: 400,
  finish: 110,
};
export const speedway = { x: -4048, z: -14, floor: 'G', place: 'speedway' };
export const tuning = { x: -300, z: 822, floor: 'G', place: 'tuning' };
export const shops = [
  { x: speedway.x, z: -26, w: 26, d: 12, h: 6, front: 1, place: speedway },
  { x: tuning.x, z: 838, w: 26, d: 14, h: 6, front: -1, place: tuning },
];
export const fleet = { mustang: 600, fordGT: 850, ferrari: 1350, lamborghini: 1200 };
// Display cars stay in the showroom. Rentals leave from separate clear bays.
export const displayCars = Object.keys(fleet).map((type, i) => ({
  type,
  id: 'display-' + type,
  x: speedway.x + [-11, -7, 7, 11][i],
  z: -16.4,
  y: 0.08,
  a: Math.PI / 2,
  floor: 'G',
  v: 0,
  w: 2.1,
  d: 4.9,
  h: 1.36,
}));
export const grandstand = { x: oval.x + oval.radius - 36, z: oval.finish, y: 0, w: 16, d: 116, h: 10 };
export const services = { turbo: 1200, nitro: 900, armor: 1500, wing: 700, autopilot: 2400, neon: 350 };
// Permanent upgrades only. Keep the rental bit mask and its prices unchanged.
export const workshopParts = { turbo2: 1800, tires: 850, brakes: 650 };
export const vinyls = ['noVinyl', 'twinStripes', 'offsetStripe', 'raceBand', 'signature'];
// Body colour, pattern index and vinyl colour fit the 18-character room limit. The
// shops for used cars take the same order as `dye-v`, or `all-v` with everything else.
export function wrapOrder({ bodyColor, pattern, ink }, at = 'fit') {
  return at + '-v' + bodyColor.toString(16).padStart(6, '0') + pattern + ink.slice(1);
}
// The drawing of a signature does not fit. It comes before, see `takeSignature()`.
export function parseWrap(key, marks) {
  const match = /^(?:fit|dye|all)-v([0-9a-f]{6})([0-9])([0-9a-f]{6})$/i.exec(key);
  if (!match || !vinyls[+match[2]]) return null;
  const wrap = { bodyColor: parseInt(match[1], 16), pattern: +match[2], ink: '#' + match[3].toLowerCase() };
  if (vinyls[wrap.pattern] !== 'signature') return wrap;
  return hasMarks(marks) ? { ...wrap, marks } : null;
}
export function applyWrap(c, { bodyColor, pattern, ink, marks }) {
  c.bodyColor = bodyColor;
  delete c.paint;
  if (pattern) (c.mods ??= {}).vinyl = { pattern, ink, ...(marks && { marks }) };
  else if (c.mods) delete c.mods.vinyl;
}
// Slot 0 is steady underbody light. Accept the retired projection slots
// from older clients and saves without changing colour, power or ownership.
const defaultNeon = { mode: 'neonSolid', color: '#00ffff', on: true };
export function neonSettings(kit) {
  if (!/^#[0-9a-f]{6}$/i.test(kit?.color)) return defaultNeon;
  if (kit.mode === 'neonSolid') return kit;
  return { mode: 'neonSolid', color: kit.color, on: kit.on };
}
export function neonOrder({ color, on }, install) {
  return (install ? 'fit-' : '') + 'led:0:' + Number(on) + ':' + color.slice(1);
}
export function parseNeon(key) {
  const parts = /^(?:fit-)?led:[0-5]:([01]):([0-9a-f]{6})$/i.exec(key);
  if (!parts) return;
  return { mode: 'neonSolid', on: parts[1] === '1', color: '#' + parts[2].toLowerCase() };
}
// One bit per option keeps even a fully equipped Lamborghini within the
// room's 18-character action limit. Keep the order stable across clients.
export const rentalExtras = Object.entries(services).map(([part, price], i) => ({
  part,
  price: price / 5,
  bit: 1 << i,
}));
export const inPaddock = (p) =>
  p.floor === 'G' && Math.abs(p.x - speedway.x) <= 23 && p.z >= -20 && p.z <= 10;
export const inWorkshop = (p) => Math.abs(p.x - tuning.x) <= 13 && p.z >= 810 && p.z <= 847;

const { x: cx, north, south, radius, half, finish } = oval;
const grade = Math.tan((25 * Math.PI) / 180);
const extraGrade = Math.tan((50 * Math.PI) / 180) - grade;
export const runout = 55;
function bankBlend(z) {
  const u = Math.max(0, Math.min(1, 1 + Math.max(north - z, z - south) / oval.taper));
  return u * u * (3 - 2 * u);
}
export const outsideEdge = (z) => half + oval.extra * bankBlend(z);
export function onTrack({ x, z }) {
  if (!onOvalGround(x, z)) return false;
  const d = trackOffset(x, z);
  return d >= -half && d <= outsideEdge(z);
}
export function trackOffset(x, z) {
  return Math.hypot(x - cx, Math.max(north - z, z - south, 0)) - radius;
}
export const onOvalGround = (x, z) => x < -4000 && z > -1500 && z < 2100;
export function bankHeight(x, z) {
  const blend = bankBlend(z);
  if (!blend) return 0;
  const d = trackOffset(x, z),
    outer = half + oval.extra * blend;
  if (d <= -half || d >= outer + runout) return 0;
  // Match the original grade at the seam, then increase it continuously
  // over 12 m before the high lane reaches its full 50-degree banking.
  const q = Math.max(0, Math.min(d, outer) - half);
  const rise = grade * (Math.min(d, outer) + half) + extraGrade * (q < 12 ? (q * q) / 24 : q - 6);
  return blend * rise * (1 - Math.max(0, d - outer) / runout);
}
export function trackRoll(c) {
  if (!onOvalGround(c.x, c.z) || !bankBlend(c.z)) return 0;
  const dx = Math.sin(c.a),
    dz = -Math.cos(c.a);
  return Math.atan((bankHeight(c.x + dx, c.z + dz) - bankHeight(c.x - dx, c.z - dz)) / 2);
}

// Clockwise in map space. Positive strip offsets point into the oval.
export const trackLine = [];
for (const side of [1, -1]) {
  const start = side > 0 ? north : south,
    end = side > 0 ? south : north;
  for (let z = start; side * (end - z) > 0; z += side * 10)
    trackLine.push({ x: cx + side * radius, z, tangent: (side * Math.PI) / 2 });
  for (let i = 0; i < 160; i++) {
    const a = (Math.PI * i) / 160;
    trackLine.push({
      x: cx + side * radius * Math.cos(a),
      z: end + side * radius * Math.sin(a),
      tangent: a + (side * Math.PI) / 2,
    });
  }
}
trackLine.push(trackLine[0]);

export const outerLine = trackLine.map(({ x, z, tangent }) => {
  const d = outsideEdge(z);
  return { x: x + Math.sin(tangent) * d, z: z - Math.cos(tangent) * d, tangent };
});

// A clean lap must stay on the asphalt and cross the opposite straight
// in the reverse direction. The same finish line works in either direction.
export function timeLap(w, c, previousZ) {
  if (!onTrack(c)) {
    delete c.lap;
    return;
  }
  const direction = (c.z >= finish) - (previousZ >= finish);
  if (!direction) return;
  if (c.x < cx) {
    if (c.lap?.direction === -direction) c.lap.halfway = true;
    return;
  }
  if (c.lap?.halfway && c.lap.direction === direction) {
    c.lastLap = w.tick - c.lap.start;
    c.bestLap = Math.min(c.bestLap ?? Infinity, c.lastLap);
  }
  c.lap = { direction, start: w.tick };
}
