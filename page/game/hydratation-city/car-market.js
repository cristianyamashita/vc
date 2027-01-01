// What becomes of the cars. A resident whose car is taken buys another one after
// a while: at the dealership for the garage of a rich house, a used one
// everywhere else. A car that was sold, or left somewhere for long, gets another
// colour and another plate and waits at one of the two shops for used cars. One
// that burnt out is rebuilt at a scrapyard first. Whatever is missing at the kerb
// and in the traffic comes back when nobody is looking.
//
// Residents' cars only exist near the players. The world keeps what is different
// from the first day, `w.market`. No Three.js here, the room server runs it too.
import { isUsedType, rebuildBays, usedLot, usedLots } from './car-lots.js';
import { bodyType, isCar, isHeavy, neighborhoodModels, paintOf, paintOptions, premiumModels, vehicleHash } from './drivetrain.js';
import { spots } from './home-parking.js';
import './building-parking.js';
import { heldBuildings, heldStalls } from './estate.js';
import { dealerOpen, dist, height, yards } from './world.js';

const { abs, ceil, floor, hypot, round } = Math;
const second = 30, minute = 60 * second;
// Until a resident has another car, in minutes
export const waits = { villa: 30, town: 60, poor: 120, block: 60 };
const near = 340, far = 420; // metres: residents' cars come and go here
const paintShop = 3, workshopTime = 10; // minutes
const kerbTime = 10, trafficTime = 4;
export const display = 16; // bays of a shop
const stockAtFirst = 8, stockAtLeast = 6;
const keepTaken = 15; // cars that players took and left somewhere
const unhurt = 0.9;

const eyes = (w) => Object.values(w.players).filter((p) => p.online).map((p) => p.drone ?? p);
const seenBy = (list, q, r) => list.some((e) => dist(e, q) < r);
const stand = (id, type, { x, z, a }) => ({ x, z, a, y: height(x, z), floor: 'G', v: 0, id, type, damage: 0, fast: false });
export const plateOf = (id) => 'HC ' + (1000 + (vehicleHash(id) % 9000));
// The one it was born with, unless somebody paid for another, see car-services.js
export const numberPlate = (c) => c.plate ?? plateOf(c.id);
// A count of its own, so that nothing else in the city depends on it
const serial = (w) => ++w.market.n;
const burntOut = (c) => !!c.wreck?.shot;
// Cars with a GPS of a player stay where they are.
const followed = (w) => new Set(Object.values(w.players).flatMap((p) => Object.keys(p.gps ?? {})));

// ----------------------------------------------------------------------- Looks
// What a car keeps when it changes hands
const parts = ['sedan', 'paint', 'bodyColor', 'mods', 'damage'];
const identity = (c) => {
  const car = { id: c.id, type: c.type };
  for (const key of parts) if (c[key] != null && c[key] !== 0) car[key] = c[key];
  return car;
};
// The colours of the workshop behind the shops, and the faded ones of old cars
const coats = [0x8e2f2b, 0x2f5f8a, 0xd9d4c5, 0x35543f, 0xb98a3a, 0x9da5aa, 0x25292e, 0x5b3a4d, 0x2d7f7b, 0xc2673a, 0x6f7f3f, 0x51606c];
const faded = [0xa79f8c, 0x7d8a8f, 0x8c5a49, 0x6d7a5e, 0xb7a273, 0x5f6e85, 0x93887d, 0x7a4f52];
const apart = (a, b) => [16, 8, 0].reduce((sum, k) => sum + abs(((a >> k) & 255) - ((b >> k) & 255)), 0);
// The same model with another colour and another plate. A taxi leaves its lamp
// and its colours behind.
export function repainted(w, c) {
  const before = paintOf(c), shape = bodyType(c), type = c.type === 'taxi' ? 'car' : c.type, plate = numberPlate(c);
  const car = { type };
  if (c.sedan || type !== c.type) car.sedan = true;
  const other = (id) => plateOf(id) !== plate && (type !== c.type || bodyType({ ...car, id }) === shape) && (type !== 'moto' || (vehicleHash(id) - vehicleHash(c.id)) % 4 !== 0);
  // The body of some models and the colour of a motorcycle depend on it. Short,
  // because a room takes 18 characters for a command.
  const n = serial(w);
  let id = 'u' + n;
  for (let k = 0; !other(id); k++) id = 'u' + n + String.fromCharCode(97 + (k % 26)) + (k > 25 ? floor(k / 26) : '');
  const seed = taste(id), choice = coats.filter((o) => apart(o, before) > 110);
  car.bodyColor = choice[seed % choice.length];
  if (c.mods) {
    const { vinyl, ...mods } = c.mods;
    if (Object.keys(mods).length) car.mods = mods;
  }
  return { id, ...car };
}
const among = (list, seed) => list[seed % list.length];
// Neighbours have numbers that follow each other, and still not the same taste.
const taste = (text) => {
  let n = vehicleHash(text);
  n = Math.imul(n ^ (n >>> 15), 2654435761);
  return (n ^ (n >>> 13)) >>> 0;
};
const dealership = ['car', 'suv', 'vezel', 'sport', 'tesla', 'model3', 'modely', 'cybertruck', 'lancer', 'supra', 'gtr', 'rx7'];
const family = ['car', 'car', 'car', 'suv', 'vezel', 'suv', 'model3', 'hilux', 'car', 'moto'];
const cheap = ['car', 'car', 'beetleGreen', 'car', 'moto', 'car', 'beetleGreen', 'car'];
// Somebody's car, the same one every time for the same `id`
function owned(kind, id) {
  const seed = taste(id + kind), type = among(kind === 'villa' ? dealership : kind === 'town' || kind === 'block' ? family : cheap, seed), car = { id, type };
  const paints = paintOptions(type);
  if (kind === 'poor') {
    if (isCar(car)) car.bodyColor = among(faded, seed >>> 4);
    if (seed % 5 < 3) car.damage = 0.1 + (seed % 7) * 0.025;
  } else if (paints) car.paint = among(Object.keys(paints), seed >>> 4);
  if (kind === 'villa' && type === 'car') car.sedan = true;
  return car;
}
// On the first day some of the garages hold more than the dealership has.
function original(spot) {
  const id = 'home' + spot.i, car = owned(spot.kind, id), seed = taste(id + 'first');
  if (spot.kind === 'villa' && seed % 10 < 4) {
    const type = among([...Object.keys(premiumModels), 'bentayga', 'cayenne'], seed >>> 3), paints = paintOptions(type);
    return { id, type, ...(paints && { paint: among(Object.keys(paints), seed >>> 6) }) };
  }
  return car;
}

// ----------------------------------------------------------------------- Homes
const size = 200, cells = new Map();
for (const s of spots) {
  const key = floor(s.x / size) * 1000 + floor(s.z / size);
  if (!cells.has(key)) cells.set(key, []);
  cells.get(key).push(s);
}
function around(list, r) {
  const found = new Set();
  for (const e of list)
    for (let i = floor((e.x - r) / size); i <= floor((e.x + r) / size); i++)
      for (let j = floor((e.z - r) / size); j <= floor((e.z + r) / size); j++)
        for (const s of cells.get(i * 1000 + j) ?? []) if (dist(s, e) < r) found.add(s);
  return found;
}
// Somebody drove off with it, or it will never drive again.
const lost = (c) => !!(c.driver || c.passenger || c.owner || c.stolen || c.loan || c.carrier || c.sinking || burntOut(c) || c.damage >= unhurt);
function residents(w, tools, list) {
  const { market } = w, here = new Set();
  // The garage or the paved place of a player's home is for the player's own cars.
  const sold = heldBuildings(w);
  const kept = heldStalls(w), free = (spot) => (spot.stall ? kept.has(spot.stall) : sold.has(spot.garage?.b ?? spot.b));
  for (const c of [...w.cars]) {
    if (c.home === undefined) continue;
    const spot = spots[c.home];
    if (!spot || lost(c)) {
      if (spot) {
        market.gone[spot.i] = ceil((w.tick + waits[spot.kind] * minute) / second);
        delete market.kept[spot.i];
      }
      delete c.home;
    } else if (list.length && !seenBy(list, c, free(spot) ? 45 : spot.near ? spot.near + 20 : far) && !tools.busy(w, c)) tools.remove(w, c);
    else here.add(c.home);
  }
  for (const spot of around(list, near)) {
    if ((spot.near && !seenBy(list, spot, spot.near)) || here.has(spot.i) || market.gone[spot.i] !== undefined || free(spot)) continue;
    const c = { ...stand('', '', spot), ...(market.kept[spot.i] ?? original(spot)), home: spot.i };
    if (!w.cars.some((o) => o.id === c.id) && tools.clear(w, c)) w.cars.push(c);
  }
}
// What a resident can pay, and would drive
const suits = { town: (c) => c.sale.price <= 15000, block: (c) => c.sale.price <= 15000, poor: (c) => c.sale.price <= 4200 };
function replacements(w, tools, list) {
  const { gone, kept } = w.market;
  for (const key in gone) {
    const spot = spots[key];
    if (!spot) delete gone[key];
    if (!spot || gone[key] * second > w.tick || seenBy(list, spot, spot.kind === 'villa' ? 35 : 90)) continue;
    // Somebody brought it back, or never drove off with it.
    const back = w.cars.find((c) => c.stolen && !c.ai && dist(c, spot) < 2.5);
    if (back) {
      if (lost({ ...back, stolen: undefined }) || tools.busy(w, back) || followed(w).has(back.id)) continue;
      delete back.stolen;
      delete back.theft;
      delete back.recover;
      back.home = spot.i;
      kept[key] = identity(back);
      delete gone[key];
      continue;
    }
    let car;
    if (spot.kind !== 'villa') {
      const choice = w.cars.filter((c) => c.sale && w.tick - c.sale.since > 8 * minute && suits[spot.kind](c) && !neighborhoodModels[c.type] && !seenBy(list, c, 90) && !tools.busy(w, c));
      const c = choice.sort((a, b) => a.sale.since - b.sale.since)[0];
      if (c) {
        car = identity(c);
        tools.remove(w, c);
      }
    }
    kept[key] = car ?? owned(spot.kind, 'home' + key + '-' + serial(w));
    delete gone[key];
  }
}

// ----------------------------------------------------------------------- Shops
export const forSale = (w, shop) => w.cars.filter((c) => c.sale?.shop === shop);
export const usedShopAt = (p) => (p.floor === 'G' ? usedLots.find((l) => abs(p.x - l.x) < l.w / 2 + 1 && abs(p.z - l.z) < l.d / 2 + 1 && abs(p.y - l.y) < 2) : undefined);
// More than a scrapyard pays, or somebody would get rich carrying cars around.
export const usedPrice = (tools, c) => round((tools.value(c) * 1.4 * (1 - 0.5 * (c.damage || 0)) + (c.mods?.turbo ? 900 : 0)) / 50) * 50;
function exhibit(w, tools, car, list) {
  const count = new Map(usedLots.map((l) => [l.id, forSale(w, l.id)]));
  for (const l of [...usedLots].sort((a, b) => count.get(a.id).length - count.get(b.id).length)) {
    const full = new Set(count.get(l.id).map((c) => c.sale.bay)), start = vehicleHash(car.id) % l.bays.length;
    for (let k = 0; k < l.bays.length; k++) {
      const bay = (start + k * 7) % l.bays.length, at = l.bays[bay];
      if (full.has(bay) || seenBy(list, at, 45)) continue;
      const c = { ...stand('', '', at), ...car };
      c.sale = { shop: l.id, bay, price: usedPrice(tools, c), since: w.tick };
      if (!tools.clear(w, c)) continue;
      w.cars.push(c);
      return true;
    }
  }
}
export const sellable = (c) => isUsedType(c.type) && !isHeavy(c) && !c.police && c.service == null;
// A car that somebody sold or left behind: to the paint shop, and then on sale
export function intake(w, c, wait = paintShop) {
  if (!w.market || !sellable(c)) return;
  w.market.queue.push({ car: repainted(w, c), due: w.tick + wait * minute });
}
function shops(w, tools, list) {
  const { market } = w;
  for (const c of w.cars) {
    if (!c.sale) continue;
    const bay = usedLot(c.sale.shop)?.bays[c.sale.bay];
    // Taken at night, wrecked or pushed out of its bay
    if (lost(c) || !bay || hypot(c.x - bay.x, c.z - bay.z) > 2.5) delete c.sale;
  }
  if (!list.length) return;
  const ready = market.queue.findIndex((q) => q.due <= w.tick);
  if (ready >= 0) {
    const [{ car }] = market.queue.splice(ready, 1);
    if (!exhibit(w, tools, car, list)) {
      market.queue.push({ car, due: w.tick + 20 * second });
      // The oldest ordinary one goes to somebody from out of town.
      const sale = w.cars.filter((c) => c.sale), old = sale.filter((c) => c.sale.price < 9000 && w.tick - c.sale.since > 15 * minute && !seenBy(list, c, 90) && !tools.busy(w, c));
      if (sale.length >= display * usedLots.length - 2 && old.length) tools.remove(w, old.sort((a, b) => a.sale.since - b.sale.since)[0]);
    }
  }
  // Something always turns up.
  if (w.tick >= (market.fed ?? 0)) {
    market.fed = w.tick + 9 * minute;
    if (usedLots.some((l) => forSale(w, l.id).length < stockAtLeast)) stock(w, 0);
  }
}
function stock(w, wait) {
  const n = serial(w), kind = n % 3 ? 'town' : 'poor';
  intake(w, owned(kind, 'trade' + n), wait);
}
// The car itself changes hands where it stands.
export function buyUsed(w, p, id) {
  const c = w.cars.find((o) => o.id === id && o.sale), shop = usedShopAt(p);
  if (!c || shop?.id !== c.sale.shop) return 'busy';
  if (!dealerOpen(w.hour)) return 'usedClosed';
  if (p.cash < c.sale.price) return 'poor';
  p.cash -= c.sale.price;
  c.owner = p.id;
  delete c.sale;
  return 'usedBought';
}
// Beside a car that is for sale, or at the counter
export function usedCarAt(w, p) {
  let best, least = 1.7;
  for (const c of w.cars) {
    if (!c.sale || dist(c, p) > 6) continue;
    const dx = p.x - c.x, dz = p.z - c.z, C = Math.cos(c.a), S = Math.sin(c.a);
    const gap = hypot(Math.max(0, abs(dx * C + dz * S) - 2.4), Math.max(0, abs(dz * C - dx * S) - 1));
    if (gap < least) (least = gap), (best = c);
  }
  return best;
}
export function usedAction(w, p) {
  const shop = w.market && usedShopAt(p);
  return shop && (dist(p, shop.desk) < 3.4 || usedCarAt(w, p)) ? shop : undefined;
}

// ------------------------------------------------------------------ Scrapyards
// What the crew brings is rebuilt: first the hulk, then the body in grey primer.
export function scrap(w, c) {
  if (!w.market || c.loan || !sellable(c)) return;
  const { rebuild } = w.market, free = yards.map((y, i) => ({ i, d: dist(y, c), bay: [0, 1].find((b) => !rebuild.some((r) => r.yard === i && r.bay === b)) }));
  const { i, bay } = free.filter((y) => y.bay !== undefined).sort((a, b) => a.d - b.d)[0] ?? free.sort((a, b) => a.d - b.d)[0];
  const car = identity(c);
  delete car.damage;
  rebuild.push({ car, yard: i, ...(bay !== undefined && { bay }), since: w.tick, due: w.tick + workshopTime * minute });
}
function yardWork(w, tools, list) {
  const { market } = w, wanted = new Map();
  for (const r of market.rebuild) if (r.bay !== undefined) wanted.set('scrap-' + r.yard + r.bay + '-' + r.since, r);
  for (const c of [...w.cars]) if (c.rebuild && !wanted.has(c.id)) tools.remove(w, c);
  for (const [id, r] of wanted) {
    const at = rebuildBays(yards[r.yard])[r.bay], stage = w.tick - r.since < (workshopTime * minute) / 2 ? 1 : 2, old = w.cars.find((c) => c.id === id);
    if (old?.rebuild === stage || seenBy(list, at, old ? 12 : 30)) continue;
    const c = { ...stand(id, r.car.type, at), ...(r.car.sedan && { sedan: true }), rebuild: stage };
    if (stage === 1) c.wreck = { tick: w.tick - 6 * minute, rest: w.tick - 5 * minute, sign: 1, speed: 0, dx: 0, dz: 0, shot: true };
    else c.bodyColor = 0x8b8f91;
    if (old) tools.remove(w, old);
    if (tools.clear(w, c)) w.cars.push(c);
    else if (old) w.cars.push(old);
  }
  const done = market.rebuild.findIndex((r) => r.due <= w.tick && !(r.bay !== undefined && seenBy(list, rebuildBays(yards[r.yard])[r.bay], 30) && w.tick - r.due < 3 * minute));
  if (done >= 0) intake(w, market.rebuild.splice(done, 1)[0].car, 1);
}

// ----------------------------------------------------------- Kerbs and traffic
const base = (id) => id.split('~')[0];
const driving = (c) => c.ai || c.moved?.back?.ai || c.wreck?.back?.ai;
const special = (c) => c.exhibit || c.ring !== undefined || c.police || c.service != null || c.type === 'bus' || c.type === 'bike';
let fleet;
function street(w, tools, list) {
  const { market } = w;
  // The city of the first day says what belongs where.
  fleet ??= tools.fleet().filter((c) => !special(c) && c.home === undefined && !c.sale);
  const now = new Map();
  for (const c of w.cars) {
    const key = base(c.id);
    if (!now.has(key)) now.set(key, []);
    now.get(key).push(c);
  }
  if (market.fresh) {
    // A model there is only one of, gone since before there was a market, comes
    // back once. Later on the shops and scrapyards take care of it.
    const types = new Set([...w.cars, ...(w.towed ?? []), ...(w.dealerReturns ?? []).map((o) => o.car ?? o)].map((c) => c.type));
    market.back = fleet.filter((c) => neighborhoodModels[c.type] && !types.has(c.type)).map((c) => c.id);
  }
  for (const c of fleet) {
    if (neighborhoodModels[c.type] && !market.back?.includes(c.id)) continue;
    const same = now.get(c.id) ?? [], there = same.some((o) => (c.ai ? driving(o) : !lost(o) && !o.wreck && dist(o, c) < 3));
    if (there) {
      if (market.away[c.id] !== undefined) delete market.away[c.id];
      if (market.back) market.back = market.back.filter((id) => id !== c.id);
      continue;
    }
    market.away[c.id] ??= market.fresh ? 0 : ceil((w.tick + (c.ai ? trafficTime : kerbTime) * minute) / second);
    if (market.away[c.id] * second > w.tick || seenBy(list, c, c.ai ? 260 : 120)) continue;
    // One that was only pushed away is brought back, whole.
    const pushed = !c.ai && same.find((o) => !lost(o) && !o.wreck && !o.ai);
    if (pushed && (seenBy(list, pushed, 120) || tools.busy(w, pushed))) continue;
    const next = { ...c, ...(pushed ? identity(pushed) : { id: c.id + '~' + (market.n + 1) }), damage: 0 };
    const paints = !pushed && !c.paint && !c.bodyColor && paintOptions(c.type);
    if (paints) next.paint = among(Object.keys(paints), vehicleHash(next.id));
    // Nobody has to brake for one that was not there a moment ago.
    if (c.ai && w.cars.some((o) => (o.ai || o.driver) && dist(o, c) < 26 && abs(o.y - c.y) < 4)) continue;
    if (pushed) tools.remove(w, pushed);
    if (!(c.floor === 'G' ? tools.clear : tools.open)(w, next)) {
      if (pushed) w.cars.push(pushed);
      continue;
    }
    if (!pushed) market.n++;
    w.cars.push(next);
    delete market.away[c.id];
  }
  delete market.fresh;
}
// The tow crew has taken the car off the street. Restore the same plate
// to the resident's parking space, or let the original driver resume the route.
export function returnCar(w, c) {
  const { home, spot } = c.theft ?? {};
  if (!w.market || (home === undefined && !spot)) return false;
  const car = { ...identity(c), damage: 0 };
  if (c.plate) car.plate = c.plate;
  if (home !== undefined) {
    if (w.market.gone[home] !== undefined || c.home === home) {
      w.market.kept[home] = car;
      delete w.market.gone[home];
    }
  } else (w.market.returns ??= []).push({ ...spot, ...car, fast: false, v: 0 });
  return true;
}

function returned(w, tools, list) {
  if (!w.market.returns?.length) return;
  w.market.returns = w.market.returns.filter((c) => {
    // The ring and the street fleet might have replaced this car in the meantime.
    if (w.cars.some((o) => c.ring !== undefined ? o.ring === c.ring :
      base(o.id) === base(c.id) && (c.ai ? driving(o) : !lost(o) && dist(o, c) < 3))) return false;
    if (seenBy(list, c, 90) || !(c.floor === 'G' ? tools.clear : tools.open)(w, c)) return true;
    if (c.ring !== undefined && w.ringRoad) w.ringRoad.lost = w.ringRoad.lost.filter((i) => i !== c.ring);
    w.cars.push(c);
    return false;
  });
}

// Cars that players took and left. The last ones stay where they are.
function leftBehind(w, tools, list) {
  const left = [], gps = followed(w);
  for (const c of w.cars) {
    if (!c.stolen || c.recover || c.owner || c.driver || c.passenger || c.loan || c.stored || c.ai || c.wreck || c.carrier || c.type === 'bus' || gps.has(c.id) || tools.busy(w, c)) {
      if (c.left !== undefined) delete c.left;
      continue;
    }
    c.left ??= w.tick;
    left.push(c);
  }
  left.sort((a, b) => b.left - a.left);
  for (const c of left.slice(keepTaken)) {
    if (w.tick - c.left < 15 * minute || seenBy(list, c, 230)) continue;
    tools.remove(w, c);
    intake(w, c, 6);
  }
}

// ------------------------------------------------------------------------- All
export function openMarket(w, tools, fresh) {
  if (w.market) return;
  // Past the numbers of cars that a former market may have left
  const n = w.cars.reduce((most, { id }) => Math.max(most, +/^u(\d+)/.exec(id)?.[1] || 0), 0);
  w.market = { n, gone: {}, kept: {}, away: {}, queue: [], rebuild: [], ...(fresh && { fresh: true }) };
  for (let i = 0; i < stockAtFirst * usedLots.length; i++) {
    stock(w, 0);
    exhibit(w, tools, w.market.queue.pop().car, []);
  }
}
export function updateMarket(w, tools) {
  if (!w.market) return;
  const list = eyes(w);
  if (w.tick % 10 === 3) residents(w, tools, list);
  if (w.tick % second === 11) {
    returned(w, tools, list);
    shops(w, tools, list);
    yardWork(w, tools, list);
  }
  if (w.tick % second === 21 && list.length) {
    replacements(w, tools, list);
    leftBehind(w, tools, list);
  }
  if (w.tick % (3 * second) === 27 && list.length) street(w, tools, list);
}
