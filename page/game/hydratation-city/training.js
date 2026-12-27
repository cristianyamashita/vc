// Practice at the shooting clubs: a series of shots at the target of one lane,
// with a weapon of the club or with an own one. `w.training` keeps a series for
// each plot, so everybody in a room sees the same holes and plates.
import { clubAt, clubById, clubLocal, clubPoint, laneAt, stance } from './clubs.js';

const arms = ['pistol', 'revolver', 'machineGun', 'sniper'];
export const roundsOf = (gun) => (gun === 'machineGun' ? 30 : 10);
// What makes sense on a lane: it has to reach, and a telescope needs distance.
export const armsFor = (weapons, lane) =>
  arms.filter((gun) => weapons[gun].range > lane.at + 4 && (gun !== 'sniper' || lane.at >= 50));

export const medals = [
  ['gold', 90],
  ['silver', 75],
  ['bronze', 55],
];
export const medalOf = (total) => medals.find(([, from]) => total >= from)?.[0];
export const trainingOf = (w, p) => w.training?.[p.lot];
export const lent = (w, p) => {
  const s = trainingOf(w, p);
  return !!s?.lent && s.gun === p.weapon;
};
export const seriesOn = (w, club, index) =>
  Object.values(w.training || {}).find((s) => s.club === club.id && s.lane === index);

// Sideways position of a target that moves, in metres. The same for everybody.
export const swayOf = (lane, tick) =>
  lane.kind === 'mover' ? lane.sway * Math.sin((tick / 30 / lane.period) * Math.PI * 2) : 0;
export const plateAt = (lane, i) => (i - (lane.count - 1) / 2) * lane.gap;
// The board around the rings.
export const boardOf = (lane) => lane.radius * 1.14;
export const ringsAt = (lane, x, y) => Math.max(0, 10 - Math.floor((Math.hypot(x, y) / lane.radius) * 10));

// Where a line of fire from the gallery of a club meets one of its targets.
export function markAt(w, q, origin, d, range) {
  const club = w.training && clubAt(q);
  if (!club) return;
  const from = clubLocal(club, origin);
  const along = d.x * club.dx + d.z * club.dz, across = d.z * club.dx - d.x * club.dz;
  if (from.v > 1 || along < 0.1) return;
  let best;
  for (const lane of club.lanes) {
    const t = (lane.at - from.v) / along;
    if (t > range || (best && t > best.t)) continue;
    const x = from.u + across * t - lane.u - swayOf(lane, w.tick), y = origin.y + d.y * t - club.y - lane.y;
    if (lane.kind === 'plates') {
      const down = seriesOn(w, club, lane.index)?.down ?? 0;
      for (let i = 0; i < lane.count; i++) {
        const dx = x - plateAt(lane, i);
        if (Math.hypot(dx, y) <= lane.radius && !((down >> i) & 1)) best = { t, lane, plate: i, x: dx, y, points: 10 };
      }
    } else if (Math.max(Math.abs(x), Math.abs(y)) <= boardOf(lane)) best = { t, lane, x, y, points: ringsAt(lane, x, y) };
  }
  return best && { club: club.id, ...best, lane: best.lane.index };
}
// How far a shot throws the aim off, in radians, so every shot has to be aimed.
// It is measured in rings: a target further away is not harder only for that.
const kicks = { pistol: 1, revolver: 1.5, machineGun: 0.5, sniper: 1.2 };
export function kickOf(lane, gun, n) {
  const ring = (lane.radius / (lane.kind === 'plates' ? 2 : 10)) * (kicks[gun] ?? 1);
  return {
    pitch: Math.atan2(ring * (1.4 + 0.5 * Math.sin(n * 2.1)), lane.at),
    yaw: Math.atan2(ring * 1.1 * Math.sin(n * 4.7 + 1), lane.at),
  };
}
// Shooting from a lane towards the butt is what the place is for.
export function onRange(w, p, end) {
  const spot = w.training && laneAt(p);
  if (!spot) return false;
  const { u, v } = clubLocal(spot.club, end);
  return v > 0 && Math.abs(u) < spot.club.half + 1;
}

const cm = (n) => Math.round(n * 1000) / 1000;
export function score(w, p, mark) {
  const s = trainingOf(w, p);
  if (!s || s.over) return;
  const own = mark && mark.club === s.club && mark.lane === s.lane;
  s.shots++;
  s.last = own ? mark.points : 0;
  s.points += s.last;
  s.at = w.tick;
  if (own) {
    s.marks.push([cm(mark.x), cm(mark.y), mark.points, ...(mark.plate === undefined ? [] : [mark.plate])]);
    if (mark.plate !== undefined) {
      s.down |= 1 << mark.plate;
      const { count } = clubById(s.club).lanes[s.lane];
      if (s.down === (1 << count) - 1) s.rise = w.tick + 40;
    }
  }
  if (s.shots < s.rounds) return;
  s.over = w.tick;
  s.total = Math.round((s.points * 10) / s.rounds);
  s.record = s.total > (p.scores?.[s.club] ?? 0);
  if (s.record) p.scores = { ...p.scores, [s.club]: s.total };
}

export function beginTraining(w, p, spot, gun) {
  const lent = !p.owned.includes(gun);
  w.training[p.lot] = {
    club: spot.club.id, lane: spot.lane.index, gun, lent, rounds: roundsOf(gun),
    shots: 0, points: 0, marks: [], down: 0, from: w.tick,
  };
  delete p.pocket;
  p.weapon = gun;
  p.aim = 0;
  p.a = spot.club.a;
  p.v = 0;
  // The key that started it is not the first shot.
  p.readyAt = Math.max(p.readyAt || 0, w.tick + 12);
}
export const standAt = ({ club, lane }) => clubPoint(club, lane.u, stance);
// The club gets its weapon back when somebody leaves the lane.
export function endTraining(w, p) {
  const s = trainingOf(w, p);
  if (!s) return;
  delete w.training[p.lot];
  if (s.lent && p.weapon === s.gun) {
    delete p.weapon;
    delete p.aim;
    delete p.raised;
  }
}
export function updateTraining(w) {
  for (const lot of Object.keys(w.training || {})) {
    const s = w.training[lot], p = Object.values(w.players).find((o) => String(o.lot) === lot);
    if (!p) {
      delete w.training[lot];
      continue;
    }
    if (s.rise && w.tick >= s.rise) {
      s.down = 0;
      delete s.rise;
    }
    const spot = p.online && laneAt(p);
    if (!spot || spot.club.id !== s.club || spot.lane.index !== s.lane || p.weapon !== s.gun) endTraining(w, p);
  }
}
