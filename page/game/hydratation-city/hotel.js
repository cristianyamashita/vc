// The rooms of the resorts: how much they cost, which ones have guests and which
// one a player has, for how many nights. A stay is kept on the player (`p.stay`)
// and the rest in the world (`w.hotel`). No Three.js here, the room server runs
// it too.
import { addresses, floorY, local, visit } from './addresses.js';
import { suiteAt } from './resort-rooms.js';
import { resorts } from './seafront.js';

const { abs, floor, sin } = Math;
// Price of a night, from the cheapest to the best
export const nightly = { room: 180, suite: 420, penthouse: 1500 };
export const mostNights = 14, checkout = 12; // the hour at which a night ends
const second = 30;
export const outFor = 10 * 60 * second; // whoever was thrown out does not come back before

const dice = (text, n) => {
  let seed = n * 47.3;
  for (const c of text) seed = (seed * 31 + c.charCodeAt(0)) % 100003;
  const x = sin(seed * 12.9898 + 3.1) * 43758.5453;
  return x - floor(x);
};

export const newHotel = () => ({ day: 0, away: {}, floors: {}, alarms: {} });

// Every suite of a resort: { id, at, level, number, grade }, the main building first
const lists = new Map();
export function suitesOf(resort) {
  if (!lists.has(resort))
    lists.set(resort, addresses.filter((a) => a.b.resort === resort && a.type === 'resort').flatMap((a) =>
      Array.from({ length: a.levels - 1 }, (_, i) => visit(`I:${a.id}:${i + 1}`).suites.map(({ number, grade }) => ({
        id: `${a.id}:${number}`, at: a.id, level: i + 1, number, grade,
      }))).flat()));
  return lists.get(resort);
}
export const resortOf = (stay) => resorts.find((r) => r.blocks.includes(addresses[stay.at].b));

const holder = (w, id) => Object.values(w.players).find((q) => q.stay?.id === id);
// Whether a family of the city stays there today
export const occupied = (w, id) => dice(id, w.hotel.day) < 0.6 && !(w.hotel.away[id] > w.tick) && !holder(w, id);
export const vacancies = (w, resort, grade) => suitesOf(resort).filter((o) => o.grade === grade && !occupied(w, o.id) && !holder(w, o.id));

// The suite somebody is in, with its id
export function suiteOf(p) {
  const room = visit(p.floor);
  if (!room?.suites?.length || abs(p.y - floorY(room.level)) > 1.5) return;
  const { x, z } = local(room.a, p.x, p.z), suite = suiteAt(room.suites, x, z);
  return suite && { suite, room, id: `${room.a.id}:${suite.number}` };
}
// 'yours', 'busy' or 'free', for the light at the door
export const statusOf = (w, p, id) => (p.stay?.id === id ? 'yours' : occupied(w, id) || holder(w, id) ? 'busy' : 'free');

// In front of the reception of a resort
export function atDesk(room, p) {
  if (room?.a.b.use !== 'lobby' || room.level) return false;
  const { x, z } = local(room.a, p.x, p.z);
  return abs(x + 19) < 5.4 && z < -14 && z > -16.7;
}

// `stay:suite:3` books three nights, or adds them to a stay of the same kind.
export function hotelCommand(w, p, key) {
  const room = visit(p.floor);
  if (!w.hotel || !atDesk(room, p)) return 'busy';
  if (p.pursuit) return 'stayWanted';
  const { resort } = room.a.b, [, grade, count] = key.split(':'), here = p.stay && resortOf(p.stay) === resort;
  if (grade === 'out') {
    if (!here) return 'busy';
    // The night that has begun is not given back.
    p.cash += (p.stay.nights - 1) * nightly[p.stay.grade];
    delete p.stay;
    return 'checkedOut';
  }
  const nights = Number(count);
  if (!Object.hasOwn(nightly, grade) || !Number.isInteger(nights) || nights < 1 || nights > mostNights) return 'busy';
  const cost = nights * nightly[grade];
  if (p.stay) {
    if (!here || p.stay.grade !== grade) return 'stayElsewhere';
    if (p.stay.nights + nights > mostNights) return 'stayLimit';
    if (p.cash < cost) return 'poor';
    p.cash -= cost;
    p.stay.nights += nights;
    return 'stayLonger';
  }
  const free = vacancies(w, resort, grade);
  if (!free.length) return 'hotelFull';
  if (p.cash < cost) return 'poor';
  // Close to the lobby and as high up as possible
  const main = addresses[free[0].at], best = free.filter((o) => o.at === main.id).sort((a, b) => b.level - a.level || a.number - b.number)[0];
  p.cash -= cost;
  p.stay = { ...best, nights };
  return 'checkedIn';
}

// At noon one night is over, and some guests leave while others arrive.
export function noon(w) {
  if (!w.hotel) return;
  w.hotel.day++;
  w.hotel.away = {};
  for (const p of Object.values(w.players)) {
    if (!p.stay || --p.stay.nights > 0) continue;
    delete p.stay;
    p.stayOver = { at: w.tick, key: 'stayEnded' };
  }
}
