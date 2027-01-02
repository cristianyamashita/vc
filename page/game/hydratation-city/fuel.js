// What is in the tank of every car, what it costs to fill it and who owns the gas
// stations. `c.fuel` is the share that is left, from 0 to 1, and is only written once
// somebody drives the car: until then fuelOf() reads it from the id, so that a stolen
// car always has the same amount. The places are in fuel-stations.js and the vehicle
// that brings fuel in upkeep.js. No Three.js here, the room server runs it too.
import { branches } from './airfields.js';
import { stalls } from './building-parking.js';
import { bodyType, isTesla, vehicleHash } from './drivetrain.js';
import { stationAt, stations, stationById } from './fuel-stations.js';
import { garages } from './garage-plan.js';
import { speedway } from './speedway.js';
import { dist, height, home } from './world.js';

const { abs, ceil, cos, floor, imul, max, min, PI, round, sin } = Math;

// ---------------------------------------------------------------- Tanks
// Litres, or kWh for the electric ones, and km with each of them: what the real models
// have and their best average. The Vezel is the only hybrid, and it never plugs in.
const tanks = {
  car: [50, 14], suv: [60, 11], taxi: [55, 13], vezel: [40, 25], sport: [70, 9],
  lancer: [55, 9.5], supra: [70, 9], gtr: [65, 8.5], rx7: [76, 8],
  lamborghini: [85, 6.5], ferrari: [86, 7.5], fordGT: [66, 6.5], mustang: [61, 9], hilux: [80, 12],
  bentayga: [85, 7.5], cayenne: [90, 8], pajero: [88, 9],
  boss429: [76, 5], maverick: [62, 6.5], singer: [75, 8], atlantic: [100, 6], bmw507: [110, 7], zagato: [138, 6.5],
  dawn: [82, 7], eType: [64, 8], deluxe: [64, 6.5], opala: [65, 7.5], willys: [57, 6], beetleBlack: [40, 12], beetleGreen: [40, 12],
  moto: [17, 20], boxTruck: [150, 6], flatbed: [200, 5], bus: [250, 3],
  tesla: [75, 7], model3: [75, 7], modely: [75, 6.2], cybertruck: [123, 4.6],
};
// The clock of the city runs faster than ours, and the distances are short. Each km
// counts as this many, or nobody would ever see the gauge move.
export const pace = 5;
export const usesFuel = (c) => !!c && Object.hasOwn(tanks, bodyType(c));
export const isElectric = (c) => isTesla(c);
export function tankOf(c) {
  const [size, distance] = tanks[bodyType(c)];
  return { size, distance, electric: isElectric(c), unit: isElectric(c) ? 'kWh' : 'L', hybrid: bodyType(c) === 'vezel' };
}
// From 50 to 90%, always the same for one car. A rented one comes with a full tank.
export const fuelOf = (c) => c.fuel ?? (c.loan ? 1 : 0.5 + (vehicleHash('tank' + c.id) % 401) / 1000);
export const isEmpty = (c) => usesFuel(c) && fuelOf(c) <= 0;
// Metres of driving that are left, at a normal speed
export const range = (c) => { const { size, distance } = tankOf(c); return (fuelOf(c) * size * distance * 1000) / pace; };
export const few = 0.15;

// Above 110 km/h the air takes more and more, up to three times as much.
const thirst = (v, boost) => min(3, max(1, (abs(v) * 3.6) / 110) ** 1.6) * (boost ? 1.5 : 1);
export function burn(c, metres, boost) {
  if (!metres || !usesFuel(c)) return;
  const { size, distance } = tankOf(c);
  c.fuel = max(0, fuelOf(c) - (metres * pace * thirst(c.v, boost)) / (distance * 1000 * size));
}

// --------------------------------------------------------------- Chargers
// `kind` says what the electricity costs there.
export const prices = { petrol: 1.6, station: 0.42, building: 0.32, home: 0.22 };
export const chargers = [];
const plug = (kind, x, z, a, post, more) => chargers.push({ kind, x, z, a, post, y: height(x, z), ...more });
for (const s of stations) for (const c of s.chargers) plug('station', c.x, c.z, c.a, { ...c.post, a: c.a + PI }, { station: s.id, built: true });
// One more place beside the cars for rent
for (const b of branches) {
  const [p, q, r] = b.bays, far = b.city ? r : [p, q, r].sort((m, n) => dist(n, b.kiosk) - dist(m, b.kiosk))[0];
  const near = b.city ? p : [p, q, r].find((o) => o !== far && dist(o, far) < 6), x = 2 * far.x - near.x, z = 2 * far.z - near.z;
  plug('station', x, z, far.a, { x: x - 3.3 * cos(far.a), z: z - 3.3 * sin(far.a), a: far.a }, { bay: true });
}
// The paddock of the race track has both.
export const paddockPump = { x: speedway.x - 21.5, z: -9, a: 0 };
plug('station', speedway.x + 21, -5, PI / 2, { x: speedway.x + 21, z: -8.6, a: PI / 2 }, { bay: true });
// Outside the garage of every second rich house, and of all houses in Nova and at the lake
for (const g of garages) {
  if (!g.b.mansion && vehicleHash('plug' + round(g.x) + ',' + round(g.z)) % 2) continue;
  const x = g.x + 3.05, z = g.front + g.facing * 0.1;
  plug('home', g.x, g.front + g.facing * 3.2, (g.facing * PI) / 2, { x, z, y: height(g.x, g.front), a: (g.facing * PI) / 2 });
}
for (let lot = 0; lot < 42; lot++) {
  const h = home(lot);
  plug('home', h.x + 13, h.z, PI / 2, { x: h.x + 15.4, z: h.z - 2.4, a: PI }, { nova: true });
}
// The two places at the back of every underground garage
for (const s of stalls) {
  if (!s.pit || s.i) continue;
  const reach = 2.42;
  plug('building', s.x, s.z, s.a, { x: s.x + reach * cos(s.a), z: s.z + reach * sin(s.a), y: s.pit.floor, a: s.a + PI }, { y: s.pit.floor, pit: s.pit });
}
const cells = new Map(), cell = (x, z) => floor(x / 50) * 1000 + floor(z / 50);
for (const c of chargers) {
  c.post.y ??= height(c.post.x, c.post.z);
  for (const k of new Set([-5, 5].flatMap((i) => [-5, 5].map((j) => cell(c.x + i, c.z + j))))) cells.set(k, [...(cells.get(k) ?? []), c]);
}

// The pump or the charger that a vehicle stands at
export function supplyAt(c) {
  if (!usesFuel(c) || (c.floor !== 'G' && c.floor !== 'R')) return;
  if (isElectric(c)) {
    let best;
    for (const o of cells.get(cell(c.x, c.z)) ?? []) {
      const d = dist(o, c);
      if (d < (o.kind === 'home' ? 3.6 : o.kind === 'building' ? 1.5 : 2.5) && abs(o.y - c.y) < 2 && !(best?.d <= d)) best = { o, d };
    }
    return best && { electric: true, kind: best.o.kind, station: best.o.station, price: prices[best.o.kind] };
  }
  if (dist(c, paddockPump) < 5) return { kind: 'petrol', price: prices.petrol };
  const s = stationAt(c.x, c.z);
  if (!s) return;
  const X = c.x - s.x, Z = c.z - s.z, u = -s.dz * X + s.dx * Z, v = s.dx * X + s.dz * Z;
  if (s.pumps.some((o) => abs(o.u - u) < 4.6 && abs(o.v - v) < 3.7)) return { kind: 'petrol', station: s.id, price: prices.petrol };
}
// What is missing, and what it costs. The owner of a station pays what the fuel cost.
export const ownerShare = 0.375;
export function quote(w, p, c) {
  const supply = supplyAt(c);
  if (!supply) return;
  const { size, unit, electric } = tankOf(c), left = fuelOf(c), own = supply.station && ownerOf(w, supply.station) === p.lot;
  const price = supply.price * (own ? 1 - ownerShare : 1), missing = (1 - left) * size;
  return { ...supply, electric, unit, size, left, missing, own, price, full: max(1, ceil(missing * price)) };
}
// A tank that is almost full is not worth stopping for.
export const canRefuel = (c) => abs(c.v || 0) < 1 && usesFuel(c) && fuelOf(c) < 0.97 && !!supplyAt(c);

// --------------------------------------------------------------- Out of fuel
export const helpFee = 150;
export const helpFor = (c) => (isElectric(c) ? { amount: 10, price: 1.5 } : { amount: 8, price: 4 });
export const helpCost = (c) => { const { amount, price } = helpFor(c); return helpFee + round(amount * price); };
export const needsHelp = (c) => isEmpty(c) && !c.help && abs(c.v || 0) < 1;
export function bringFuel(w, c) {
  const { amount } = helpFor(c);
  c.fuel = min(1, fuelOf(c) + amount / tankOf(c).size);
  const p = w.players[c.help?.by];
  if (p) p.fuelNote = { at: w.tick, key: 'fuelArrived' };
  delete c.help;
}

// ------------------------------------------------------------------ Orders
// `fuel:full`, `fuel:20` for that many dollars, and `fuel:help`
export function fuelCommand(w, p, c, key) {
  if (!c || c.driver !== p.id || abs(c.v) >= 1) return 'busy';
  const order = key.slice(5);
  if (order === 'help') {
    if (!needsHelp(c)) return 'busy';
    const cost = helpCost(c);
    if (p.cash < cost) return 'poor';
    p.cash -= cost;
    c.help = { by: p.id, at: w.tick };
    return 'fuelComing';
  }
  const q = quote(w, p, c);
  if (!q || fuelOf(c) >= 0.995) return 'busy';
  if (order !== 'full' && !/^[1-9]\d{0,2}$/.test(order)) return 'busy';
  const wanted = order === 'full' ? q.full : min(+order, q.full), cost = min(wanted, floor(p.cash));
  if (cost < 1) return 'poor';
  const amount = cost >= q.full ? q.missing : cost / q.price;
  p.cash -= cost;
  c.fuel = min(1, q.left + amount / q.size);
  p.fuelDeal = { amount: round(amount * 10) / 10, unit: q.unit, cost };
  if (q.station && !q.own) sold(w, q.station, cost);
  return q.electric ? 'charged' : 'refuelled';
}

// --------------------------------------------------------- Who owns a station
// The player keeps the papers (`p.stations`) and the world says whose each one is
// (`w.estate.stations`), like the homes in estate.js, which calls what is below.
export const ownerOf = (w, id) => w.estate?.stations?.[id];
export const stationDeed = (p, id) => p.stations?.find((d) => d.id === id);
const growth = 0.01, mostGrowth = 0.5, sellingFee = 0.05;
const daily = 0.03; // of the price, on an average day
const margin = 0.6; // dollars per litre for the owner
export const daysHeld = (w, d, day) => max(0, floor((w.tick - d.since) / day));
export const stationWorth = (w, d, day) => round(d.paid * (1 + min(mostGrowth, growth * daysHeld(w, d, day))));
export const stationOffer = (w, d, day) => round(stationWorth(w, d, day) * (1 - sellingFee));
// The litres of a day go from 60 to 140% of the average of the place.
const dice = (text) => {
  let n = 2166136261;
  for (const ch of text) n = imul(n ^ ch.charCodeAt(0), 16777619);
  n = imul(n ^ (n >>> 15), 2654435761);
  return ((n ^ (n >>> 13)) >>> 0) / 2 ** 32;
};
export const usualLitres = (s) => round((s.price * daily) / margin / 10) * 10;
export const litresOn = (id, day) => round((usualLitres(stationById(id)) * (0.6 + 0.8 * dice(id + ':' + day))) / 10) * 10;
export const profit = (litres) => round(litres * margin);
// What was sold since the last payment
export function soldSoFar(w, d, day) {
  const part = min(1, max(0, 1 - (d.next - w.tick) / day));
  return { litres: round(litresOn(d.id, d.day) * part), extra: round(d.extra || 0) };
}
function sold(w, id, cost) {
  const p = Object.values(w.players).find((o) => o.lot === ownerOf(w, id) && stationDeed(o, id));
  const d = p && stationDeed(p, id);
  if (d) d.extra = (d.extra || 0) + cost * ownerShare;
}
// `st:buy:nova` and `st:sell:nova`, at the counter of the real estate office
export function stationCommand(w, p, key, day) {
  const [, order, id] = key.split(':'), s = stationById(id), d = stationDeed(p, id);
  if (!s || !w.estate) return 'busy';
  if (order === 'buy') {
    if (d) return 'busy';
    if (ownerOf(w, id) !== undefined) return 'estateGone';
    if (p.cash < s.price) return 'poor';
    p.cash -= s.price;
    (p.stations ??= []).push({ id, paid: s.price, since: w.tick, next: w.tick + day, day: 0 });
    (w.estate.stations ??= {})[id] = p.lot;
    p.stationDeal = { id, sum: s.price };
    return 'stationBought';
  }
  if (order !== 'sell' || !d) return 'busy';
  const sum = stationOffer(w, d, day);
  p.cash += sum;
  p.stations = p.stations.filter((o) => o !== d);
  if (!p.stations.length) delete p.stations;
  delete w.estate.stations[id];
  p.stationDeal = { id, sum };
  return 'stationSold';
}
// The day's profit of all stations in one sum. Whoever comes back after a while gets one day.
export function collectStations(w, p, day) {
  let sum = 0, litres = 0;
  for (const d of p.stations ?? []) {
    if (w.tick < d.next) continue;
    const sales = litresOn(d.id, d.day), gain = profit(sales) + round(d.extra || 0);
    d.last = { litres: sales, gain };
    d.earned = (d.earned || 0) + gain;
    d.next = w.tick + day;
    d.day++;
    delete d.extra;
    sum += gain, litres += sales;
  }
  p.cash += sum;
  return sum && { sum, litres };
}
// For a save: what is not a station any more, or belongs to two players, goes.
export function restoreStations(w) {
  const held = {};
  for (const p of Object.values(w.players)) {
    if (!p.stations) continue;
    p.stations = p.stations.filter((d) => stationById(d.id) && held[d.id] === undefined && ((held[d.id] = p.lot), true));
    if (!p.stations.length) delete p.stations;
  }
  return held;
}
