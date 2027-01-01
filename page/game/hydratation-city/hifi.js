// The stereo of the villas: where it stands, who reaches it and how loud it is
// from somewhere else. Its station is in `w.hifi` by lot, so it stays on. Which
// song is on comes from radio.js. No Three.js here, the rules use it too.
import { high, items, manorNear, place } from './manor-plan.js';

const { abs, hypot, max, min } = Math;
const unit = items[0].find((o) => o.kind === 'hifi'), table = items[0].find((o) => o.kind === 'billiards');
const inside = (p) => p.floor === 'H0' || p.floor === 'H1';
const villa = (p, reach = 20) => manorNear(p.x, p.z, reach);
// Metres from somebody to the edge of a piece of furniture on the ground floor
function gap(p, o) {
  const b = p.floor === 'H0' && villa(p);
  if (!b || abs(p.y - b.y) > 1) return Infinity;
  const x = b.turn * (p.x - b.x), z = b.turn * (p.z - b.z);
  return hypot(max(0, abs(x - o.x) - o.w / 2), max(0, abs(z - o.z) - o.d / 2));
}
export const atHifi = (p) => gap(p, unit) < 1.3;
export const atPoolTable = (p) => gap(p, table) < 1.1;
export function tuneHifi(w, p, station) {
  if (!w.hifi || !atHifi(p)) return 'busy';
  const { lot } = villa(p);
  if (station) w.hifi[lot] = station;
  else delete w.hifi[lot];
  return 'ok';
}
export const hifiStation = (w, p) => w.hifi?.[villa(p)?.lot] || 0;
// The station that is heard here and its level, from 0 to 1. The walls take most of it.
export function hifiHeard(w, p) {
  const b = w.hifi && villa(p, 50), fm = b && w.hifi[b.lot];
  if (!fm) return;
  const at = place(b, unit.x, unit.z), d = hypot(at.x - p.x, at.z - p.z), up = abs(p.y - b.y) > high / 2;
  const level = inside(p) ? (up ? 0.38 : 1) * max(0.35, 1 - max(0, d - 4) / 24) : 0.34 * max(0, 1 - max(0, d - 8) / 30);
  return level > 0.01 ? { fm, level: min(1, level) } : undefined;
}
