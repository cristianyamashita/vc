// Homes that a player buys, sells or rents to live in: what each one is worth, which
// ones the real estate office shows today and who holds what. The player keeps the
// deeds (`p.deeds`), the lease (`p.lease`) and the main home (`p.primary`), and the
// world says who holds an address (`w.estate.held`), because a room does not send the
// deeds of the others. No Three.js here, the room server runs it too.
//
// The gas stations are for sale there too, with rules of their own in fuel.js.
//
// An id is `a` and the number of the address, with the floor after a dot where only
// one floor is for sale, or `b` and the lot of a beach house or of a mansion at the lake. `t` is reserved for plots
// of land. The works that a plot or a home gets one day go on the `works` of its deed:
// `invested()` counts them, so that they will be part of what it is worth.
//
// A home that is up for rent has a `let` on its deed: `{ next }` while nobody has come,
// where `next` is the tick at which somebody does, and `{ next, who, left }` with a
// tenant, where `next` is the end of the day they pay for, `who` a number that the page
// turns into a name and `left` the days that remain.
import { addresses, local, visit, visitPose } from './addresses.js';
import { districtAt } from './districts.js';
import { kerbsBy, pads, spots } from './home-parking.js';
import { stallOf, wayTo } from './building-parking.js';
import { unitAt } from './home-rooms.js';
import { collectStations, restoreStations } from './fuel.js';
import { doorstepOf } from './house-plan.js';
import { mansionAt, mansions } from './lake.js';
import { villas } from './shore.js';
import { dealerOpen, height, home, houseAt, inAgency } from './world.js';

const { floor, imul, max, min, round } = Math;
// `label` is a key of strings.js and the name of the place on the map, `shown` how many
// the office shows at a time, and `decor` whether the colours of the furniture can change.
export const kinds = {
  trailer: { price: 12000, shown: 4, label: 'place_trailer' },
  compact: { price: 30000, shown: 4, label: 'smallHouse', decor: true },
  flat: { price: 45000, shown: 4, label: 'flat', decor: true },
  town: { price: 90000, shown: 4, label: 'place_town', decor: true },
  beach: { price: 220000, shown: 2, label: 'beachHouse' },
  mansion: { price: 400000, shown: 3, label: 'mansion', decor: true },
  penthouse: { price: 600000, shown: 3, label: 'penthouse', decor: true },
  // All five are shown until somebody has them, each at its own price, see lake.js.
  lake: { price: 1540000, shown: mansions.length, label: 'lakeHomes', decor: true },
};
export const rentShare = 0.03, growth = 0.01, mostGrowth = 0.5, sellingFee = 0.05;
export const mostLate = 2; // days without the rent
const shortestWait = 1 / 6, stay = { least: 5, most: 10 }; // days
// A day is an hour of play. The clock of the city does not count: one can set it.
export const dayTicks = 60 * 60 * 30;
export const today = (w) => floor(w.tick / dayTicks);

// The three homes that everybody could buy before there was an office, one address for
// each lot, and what they cost then. villaKey() in properties.js reads the villas too.
export const catalogues = {
  flat: addresses.filter((a) => a.type === 'flats'),
  mansion: addresses.filter((a) => a.type === 'villa'),
  penthouse: addresses.filter((a) => a.penthouse),
};
export const firstPrices = { flat: 6800, mansion: 12500, penthouse: 20500 };
export const firstId = (key, lot) => {
  const a = catalogues[key]?.[lot];
  return a && 'a' + a.id + (key === 'flat' ? '.0' : key === 'penthouse' ? '.' + (a.levels - 1) : '');
};

// ----------------------------------------------------------------- What there is
const types = { trailer: 'trailer', compact: 'compact', flats: 'flat', town: 'town', villa: 'mansion' };
const districtShare = { Porto: -0.06, Delta: -0.04, Nori: 0, Nova: 0.04, Lima: 0, Mira: 0.04, Sora: 0.04, Laguna: 0 };
const homes = new Map(), byBuilding = new Map();
function add(id, kind, b, more) {
  const o = { id, kind, b, ...more };
  homes.set(id, o);
  byBuilding.set(b, [...(byBuilding.get(b) ?? []), o]);
}
for (const a of addresses) {
  if (a.type === 'flats') for (let level = 0; level < a.levels; level++) add(`a${a.id}.${level}`, 'flat', a.b, { a, level });
  else if (a.penthouse) add(`a${a.id}.${a.levels - 1}`, 'penthouse', a.b, { a, level: a.levels - 1 });
  else if (types[a.type]) add('a' + a.id, types[a.type], a.b, { a });
}
// The ones on the islands are only for whoever has found them.
export const beachHouses = villas.filter((b) => b.z < 5000);
for (const b of beachHouses) add('b' + b.lot, 'beach', b);
for (const { building: b } of mansions) add('b' + b.lot, 'lake', b);

const between = (list, of) => {
  const all = list.map(of), low = Math.min(...all), high = max(...all);
  return (o) => (high > low ? (2 * (of(o) - low)) / (high - low) - 1 : 0);
};
const paved = new Set(pads.map((p) => p.b));
for (const [kind, { price }] of Object.entries(kinds)) {
  const list = [...homes.values()].filter((o) => o.kind === kind);
  const size = between(list, kind === 'penthouse' ? (o) => o.level : (o) => o.b.w * o.b.d);
  const extra = list.map((o) => {
    o.district = districtAt(o.b.x, o.b.z)?.name;
    o.parking = kind === 'mansion' || kind === 'lake' || stallOf(o.b, o.level) ? 'garage' : paved.has(o.b) ? 'pad' : undefined;
    o.pool = !!o.b.pool;
    return (districtShare[o.district] ?? 0) + 0.08 * size(o) + (kind === 'flat' ? 0.02 * o.level : 0) + (o.parking === 'pad' ? 0.08 : 0) + (o.pool ? 0.08 : 0);
  });
  // `price` is the average of the kind.
  const usual = extra.reduce((sum, n) => sum + n, 0) / list.length, step = price < 100000 ? 100 : 1000;
  for (const [i, o] of list.entries()) {
    o.price = o.b.mansion?.price ?? round((price * (1 + max(-0.2, min(0.2, extra[i] - usual)))) / step) * step;
    o.rent = rentOf(o.price);
  }
}
function rentOf(price) {
  return max(10, round((price * rentShare) / 10) * 10);
}
export const property = (id) => homes.get(id);
export const allHomes = () => [...homes.values()];

// ------------------------------------------------------------------ Who holds it
export const holder = (w, id) => w.estate?.held[id];
export const deedOf = (p, id) => p.deeds?.find((d) => d.id === id);
export const holds = (p, id) => !!deedOf(p, id) || p.lease?.id === id;
// The buildings in which a player has a home: nobody else parks there.
export const heldBuildings = (w) => new Set(Object.keys(w.estate?.held ?? {}).map((id) => homes.get(id)?.b));

// Their places in the garage of a building
export const heldStalls = (w) => new Set(Object.keys(w.estate?.held ?? {}).map((id) => homes.get(id)).map((o) => o && stallOf(o.b, o.level)?.stall).filter(Boolean));

export const invested = (deed) => deed.paid + (deed.works ?? []).reduce((sum, o) => sum + (o.cost || 0), 0);
export const daysOwned = (w, deed) => max(0, floor((w.tick - deed.since) / dayTicks));
export const worth = (w, deed) => round(invested(deed) * (1 + min(mostGrowth, growth * daysOwned(w, deed))));
export const saleOffer = (w, deed) => round(worth(w, deed) * (1 - sellingFee));

// What a tenant pays per day follows what the home cost its owner, not today's value.
export const income = (deed) => rentOf(invested(deed));
export const tenanted = (deed) => deed?.let?.who !== undefined;
// The names in estate-ui.js, in their order
const sexes = 'fmfmfmfmmfmfmfmfmf';
export const tenantSex = (who) => sexes[who % sexes.length];

// What the office shows today, the same for everybody, without what is taken.
const dice = (text) => {
  let n = 2166136261;
  for (const c of text) n = imul(n ^ c.charCodeAt(0), 16777619);
  n = imul(n ^ (n >>> 15), 2654435761);
  return (n ^ (n >>> 13)) >>> 0;
};
let shown = { day: -1, list: [] };
export function showcase(w) {
  const day = today(w);
  if (shown.day !== day) {
    const list = Object.entries(kinds).flatMap(([kind, { shown: count }]) =>
      [...homes.values()].filter((o) => o.kind === kind).map((o) => ({ o, n: dice(o.id + ':' + day) })).sort((a, b) => a.n - b.n).slice(0, count).map(({ o }) => o));
    shown = { day, list };
  }
  return shown.list.filter((o) => holder(w, o.id) === undefined);
}

// ------------------------------------------------------------------------ Places
// The way from the house to its street
export const frontOf = ({ a, b }) => (a ? [a.nx, a.nz] : [0, b.facing ?? -1]);
// In front of its door
export function doorOf(id) {
  const o = homes.get(id);
  if (!o) return;
  const { kind, a, b } = o, label = b.mansion?.name ?? kinds[kind].label;
  if (a) return { ...visitPose(a, -1), v: 0, place: label, estate: id };
  const { x, z } = doorstepOf(b);
  return { x, z, a: (-frontOf(o)[1] * Math.PI) / 2, y: height(x, z), floor: 'G', v: 0, place: label, estate: id };
}
// The main home if it is not the house in Nova
export const mainHome = (p) => (p.primary && holds(p, p.primary) ? doorOf(p.primary) : undefined);
export const residence = (p) => mainHome(p) ?? { ...home(p.lot), floor: 'G', place: 'home' };

// Where the cars of whoever lives there are kept: in the garage of a mansion, on the paved
// place in front of the house, or at the kerb, for each floor of a block another one.
// `garage` is for the way there: over a drive that starts at the street.
// `reach` is from where a car can be stored: across the whole street at a kerb.
const bays = new Map();
export function bayOf(id) {
  if (!bays.has(id)) {
    const o = homes.get(id), stall = stallOf(o.b, o.level);
    if (stall) {
      const { x, z, a } = stall;
      bays.set(id, { x, z, a, stall: 'garage', garage: false, reach: 9, way: wayTo(stall) });
      return bays.get(id);
    }
    const own = spots.find((s) => (s.garage?.b ?? s.b) === o.b), kerbs = own ? [] : kerbsBy(doorOf(id));
    const at = own ?? kerbs[(o.level ?? 0) % kerbs.length];
    bays.set(id, at && { x: at.x, z: at.z, a: at.a, stall: own?.garage ? 'garage' : o.parking === 'pad' ? 'pad' : 'kerb', garage: !!o.parking, reach: o.parking ? 9 : o.kind === 'beach' ? 17 : 14 });
  }
  return bays.get(id);
}
// The one of the player goes along to the main home, otherwise it is beside the house in Nova.
export function garage(p) {
  const bay = p.primary && holds(p, p.primary) && bayOf(p.primary), h = home(p.lot);
  return bay ? { ...bay } : { x: h.x + 13, z: h.z, a: Math.PI / 2, stall: 'garage', garage: true, reach: 9 };
}

// The home of the player around them, or 'home' for the house in Nova
export function homeAt(p) {
  const room = visit(p.floor);
  if (room) {
    const id = 'a' + room.a.id, at = local(room.a, p.x, p.z);
    // In a small block the home is one of the two apartments of the floor.
    if (room.home === 'flats' && !unitAt(room.units, at.x, at.z)?.own) return;
    return [id, `${id}.${room.level}`].find((o) => holds(p, o));
  }
  if (!p.floor?.startsWith('H')) return;
  // The villas and the beach houses are real houses on the map.
  const b = houseAt(p.x, p.z, 1, 2);
  if (!b) return;
  if (b.lot === p.lot) return 'home';
  return byBuilding.get(b)?.find((o) => holds(p, o.id))?.id;
}
export function propertyAt(p) {
  const id = homeAt(p);
  return id === 'home' ? id : homes.get(id)?.kind;
}

// The home for sale today that somebody is in, or at whose door they are
export function offerAt(w, p) {
  if (!w.estate) return;
  const room = visit(p.floor), house = !room && p.floor?.startsWith('H') && houseAt(p.x, p.z, 1, 2);
  if (!room && !house && p.floor !== 'G') return;
  return showcase(w).find((o) => {
    if (room) return o.a === room.a && (o.level === undefined || o.level === room.level);
    if (house) return o.b === house;
    // At the lake the sign is at the gate, and all of the land belongs to the house.
    if (o.b.mansion) return mansionAt(p.x, p.z, 8) === o.b.mansion;
    if (Math.abs(o.b.x - p.x) > 45 || Math.abs(o.b.z - p.z) > 45) return;
    const door = doorOf(o.id);
    return Math.hypot(door.x - p.x, door.z - p.z) < 14;
  });
}

// ------------------------------------------------------------------------ Orders
export const atCounter = (w, p) => !!w.estate && inAgency(p) && dealerOpen(w.hour);
function give(w, p, id) {
  delete w.estate.held[id];
  if (p.primary === id) delete p.primary;
}
function endLease(w, p) {
  const { id } = p.lease;
  delete p.lease;
  give(w, p, id);
}
// `re:buy:a1133.19`, `re:rent:a27`, `re:sell:b210`, `re:let:a27`, `re:free:a27`,
// `re:quit` and `re:live:home`
export function estateCommand(w, p, key) {
  const [, order, id] = key.split(':'), counter = atCounter(w, p);
  if (!w.estate) return 'busy';
  const deed = deedOf(p, id);
  // These also work from inside the home.
  if (['live', 'let', 'free'].includes(order) && !counter && homeAt(p) !== id) return 'busy';
  if (order === 'live') {
    if (id !== 'home' && (!holds(p, id) || tenanted(deed))) return 'busy';
    if (id === 'home') delete p.primary;
    else p.primary = id;
    // Whoever moves in no longer looks for a tenant.
    if (deed) delete deed.let;
    return 'estateMain';
  }
  // To live in it, to let it or to leave it empty: one of the three.
  if (order === 'let') {
    if (!deed || deed.let) return 'busy';
    if (p.primary === id) delete p.primary;
    seek(w, deed);
    p.estateDeal = { id };
    return 'estateLet';
  }
  if (order === 'free') {
    if (!deed?.let) return 'busy';
    delete deed.let;
    p.estateDeal = { id };
    return 'estateFree';
  }
  if (!counter) return 'busy';
  if (order === 'quit') {
    if (!p.lease) return 'busy';
    endLease(w, p);
    return 'leaseEnded';
  }
  if (order === 'sell') {
    if (!deed) return 'busy';
    const sum = saleOffer(w, deed);
    p.cash += sum;
    p.estateDeal = { id, sum };
    p.deeds = p.deeds.filter((d) => d !== deed);
    give(w, p, id);
    return 'estateSold';
  }
  // Somebody may buy the home they rent, even when the office no longer shows it.
  const o = homes.get(id), mine = p.lease?.id === id;
  if (!o || deed || !['buy', 'rent'].includes(order) || (order === 'rent' && mine)) return 'busy';
  if (!mine && !showcase(w).includes(o)) return 'estateGone';
  const cost = order === 'buy' ? o.price : o.rent;
  if (p.cash < cost) return 'poor';
  p.cash -= cost;
  p.estateDeal = { id, sum: cost };
  if (order === 'buy') {
    if (mine) delete p.lease;
    (p.deeds ??= []).push(newDeed(w, o, o.price));
    w.estate.held[id] = p.lot;
    return 'estateBought';
  }
  // One rented home at a time
  if (p.lease) endLease(w, p);
  p.lease = { id, kind: o.kind, rent: o.rent, due: w.tick + dayTicks, owed: 0, late: 0 };
  w.estate.held[id] = p.lot;
  p.primary = id;
  return 'estateRented';
}
const newDeed = (w, o, paid) => ({ id: o.id, kind: o.kind, paid, since: w.tick, level: 0, works: [] });

// Somebody comes within a day.
export function seek(w, deed) {
  const share = (dice(deed.id + ':' + w.tick) % 1000) / 999;
  deed.let = { next: w.tick + round(dayTicks * (shortestWait + (1 - shortestWait) * share)) };
}
// The tenants pay at the end of each day. The rent of several homes is one notice.
function collect(w, p, note) {
  let sum = 0, gone, came;
  for (const deed of p.deeds ?? []) {
    const { let: rental } = deed;
    if (!rental || w.tick < rental.next) continue;
    if (!tenanted(deed)) {
      const n = dice(deed.id + ':' + w.tick + ':who');
      Object.assign(rental, { next: w.tick + dayTicks, who: n % 1000, left: stay.least + (n >>> 12) % (stay.most - stay.least + 1) });
      came = deed;
      continue;
    }
    sum += income(deed);
    deed.earned = (deed.earned || 0) + income(deed);
    rental.next = w.tick + dayTicks;
    if (--rental.left) continue;
    gone = { id: deed.id, who: rental.who };
    seek(w, deed);
  }
  p.cash += sum;
  if (gone) note('tenantLeft', sum, gone);
  else if (sum) note('tenantPaid', sum);
  else if (came) note('tenantCame', income(came), { id: came.id, who: came.let.who });
}
// The rent, day by day, for whoever is playing. Whoever comes back after a while owes
// or receives one day and not all of those in between.
export function updateEstate(w) {
  if (!w.estate || w.tick % 30 !== 7) return;
  for (const p of Object.values(w.players)) {
    if (!p.online) continue;
    const note = (key, sum, more) => (p.estateNote = { at: w.tick, key, ...(sum && { sum }), ...more });
    collect(w, p, note);
    const sales = collectStations(w, p, dayTicks);
    if (sales) note('stationPaid', sales.sum, { litres: sales.litres });
    const { lease } = p;
    if (!lease) continue;
    if (w.tick >= lease.due) {
      if (lease.owed) lease.late++;
      if (lease.late >= mostLate) {
        endLease(w, p);
        note('leaseLost');
        continue;
      }
      lease.owed += lease.rent;
      lease.due = w.tick + dayTicks;
      if (p.cash < lease.owed) note('rentLate', lease.owed);
    }
    if (!lease.owed || p.cash < lease.owed) continue;
    p.cash -= lease.owed;
    note('rentPaid', lease.owed);
    Object.assign(lease, { owed: 0, late: 0 });
  }
}

// ------------------------------------------------------------------------- Saves
export const newEstate = () => ({ held: {}, stations: {} });
// Safe to run twice. The homes of older saves become deeds at the price of that time.
export function restoreEstate(w) {
  const held = {};
  for (const p of Object.values(w.players)) {
    const old = new Set((p.homes ?? []).filter((key) => firstPrices[key]));
    // The garage used to sell the villa as well.
    if (p.owned?.includes('estate')) {
      old.add('mansion');
      p.owned = p.owned.filter((key) => key !== 'estate');
    }
    for (const key of old) {
      const id = firstId(key, p.lot);
      if (id && !deedOf(p, id)) (p.deeds ??= []).push(newDeed(w, homes.get(id), firstPrices[key]));
      if (p.primary === key) p.primary = id;
    }
    if (p.homes) p.homes = p.homes.filter((key) => !firstPrices[key]);
    p.deeds = (p.deeds ?? []).filter((d) => homes.has(d.id) && held[d.id] === undefined && ((held[d.id] = p.lot), true));
    if (!p.deeds.length) delete p.deeds;
    if (p.lease && (!homes.has(p.lease.id) || held[p.lease.id] !== undefined)) delete p.lease;
    if (p.lease) held[p.lease.id] = p.lot;
    if (p.primary && !holds(p, p.primary)) delete p.primary;
  }
  w.estate = { ...w.estate, held, stations: restoreStations(w) };
}
// The lot of a guest who is gone is used again.
export function vacate(w, lot) {
  for (const list of [w.estate?.held, w.estate?.stations]) for (const id in list) if (list[id] === lot) delete list[id];
}
