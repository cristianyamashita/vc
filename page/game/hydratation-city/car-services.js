// The extra services of the shops for used cars, which are on no sign. A stolen car
// gets another plate, another chassis number and papers in the name of the player.
// A GPS under the dash shows on the map where a car is, wherever it was left and
// whoever took it. They paint it with stripes like Laguna Tuning, for free too. And
// the full service is all three at once.
//
// They are for the car the player drove into the yard, `p.drove`. What a GPS says is
// kept with the player, `p.gps`, because a room only sends the cars that are close.
// No Three.js here, the room server runs it too.
import { numberPlate, plateOf, sellable, usedAction, usedShopAt } from './car-market.js';
import { bodyType, canWrap } from './drivetrain.js';
import { applyWrap } from './speedway.js';
import { busyCar } from './upkeep.js';
import { dealerOpen, dist } from './world.js';

const { max, round } = Math;
export const legalShare = 0.1; // of what the car would sell for
export const gpsPrice = 300;

const inYard = (w, p) => {
  const shop = usedShopAt(p);
  return shop ? w.cars.filter((c) => usedShopAt(c) === shop) : [];
};
// Nobody touches a car of somebody else, of a rental company, of the police or a lorry.
const accepted = (p, c) =>
  sellable(c) && !c.sale && !c.exhibit && !c.rebuild && !c.wreck && !c.sinking && !c.carrier && !c.cargo && !c.loan &&
  (!c.driver || c.driver === p.id) && (!c.owner || c.owner === p.id);

const share = (value) => max(1, round(value * legalShare));

// The car in question with its price, or `why` there is none
export function legalOffer(w, p, worth) {
  const car = inYard(w, p).find((c) => c.id === p.drove);
  if (!car) return { why: 'serviceNoCar' };
  if (car.owner === p.id) return { car, why: 'serviceOwned' };
  if (!accepted(p, car)) return { car, why: 'serviceRefused' };
  if (busyCar(w, car)) return { car, why: 'serviceJob' };
  const value = worth(car);
  return { car, value, price: share(value) };
}
// First the car the player came with, then one that they just bought here. `why` is
// the reason when there is none.
function served(w, p) {
  const yard = inYard(w, p), brought = yard.find((c) => c.id === p.drove);
  const cars = yard
    .filter((c) => (c === brought || c.owner === p.id) && accepted(p, c) && !busyCar(w, c))
    .sort((a, b) => (b === brought) - (a === brought) || dist(a, p) - dist(b, p));
  if (cars.length) return { cars };
  return { cars, car: brought, why: !brought ? 'serviceNoCar' : accepted(p, brought) ? 'serviceJob' : 'serviceRefused' };
}
const tracked = (p, c) => !!p.gps?.[c.id];
export function gpsOffer(w, p) {
  const { cars, car, why } = served(w, p), next = cars.find((c) => !tracked(p, c));
  if (why) return { car, why };
  return next ? { car: next, price: gpsPrice } : { car: cars[0], why: 'gpsFitted' };
}
export function paintOffer(w, p) {
  const { cars, car, why } = served(w, p), next = cars.find(canWrap);
  if (why) return { car, why };
  return next ? { car: next, price: 0 } : { car: cars[0], why: 'paintRefused' };
}
// Everything at once for one car. What it already has is not charged again: `legal`
// and `gps` are what is left to pay for each. `paint` is false for a car that keeps
// the colour of its body, like a taxi.
export function fullOffer(w, p, worth) {
  const { cars, car, why } = served(w, p), next = cars.find((c) => c.owner !== p.id || !tracked(p, c));
  if (why) return { car, why };
  if (!next) return { car: cars[0], why: 'fullDone' };
  const value = worth(next), legal = next.owner === p.id ? 0 : share(value), gps = tracked(p, next) ? 0 : gpsPrice;
  return { car: next, value, legal, gps, paint: canWrap(next), price: legal + gps };
}

const atCounter = (w, p) => (dealerOpen(w.hour) ? !usedAction(w, p) && 'busy' : 'usedClosed');
export function legalize(w, p, worth) {
  const { car, price, why = atCounter(w, p) } = legalOffer(w, p, worth);
  if (why) return why;
  if (p.cash < price) return 'poor';
  p.cash -= price;
  register(w, p, car);
  return 'legalized';
}
function register(w, p, car) {
  const taken = new Set(w.cars.map(numberPlate));
  do car.plate = plateOf('legal' + ++w.market.n);
  while (taken.has(car.plate));
  car.owner = p.id;
  for (const key of ['stolen', 'theft', 'recover', 'left', 'home']) delete car[key];
}
export function fitGps(w, p) {
  const { car, price, why = atCounter(w, p) } = gpsOffer(w, p);
  if (why) return why;
  if (p.cash < price) return 'poor';
  p.cash -= price;
  (p.gps ??= {})[car.id] = signal(p, car);
  return 'gpsInstalled';
}
// `wrap` is what `parseWrap()` read from the order.
export function paintHere(w, p, wrap) {
  const { car, why = atCounter(w, p) } = paintOffer(w, p);
  if (why) return why;
  applyWrap(car, wrap);
  return 'repainted';
}
export function fullService(w, p, worth, wrap) {
  const { car, price, legal, gps, paint, why = atCounter(w, p) } = fullOffer(w, p, worth);
  if (why) return why;
  if (paint && !wrap) return 'busy';
  if (p.cash < price) return 'poor';
  p.cash -= price;
  if (paint) applyWrap(car, wrap);
  if (legal) register(w, p, car);
  if (gps) (p.gps ??= {})[car.id] = signal(p, car);
  return 'fullReady';
}

const signal = (p, c) => ({
  type: c.type, plate: numberPlate(c), x: round(c.x * 10) / 10, y: round(c.y * 10) / 10, z: round(c.z * 10) / 10, floor: c.floor,
  ...(c.bodyColor != null && { bodyColor: c.bodyColor }),
  ...(c.driver && c.driver !== p.id && { taken: true }),
});
export function ownedModels(w, p) {
  const models = new Set();
  for (const car of w.cars) if (car.owner === p.id) models.add(bodyType(car));
  for (const car of p.storage ?? []) models.add(bodyType(car));
  for (const car of w.towed ?? []) if (car.owner === p.id) models.add(bodyType(car));
  for (const entry of w.dealerReturns ?? []) {
    const car = entry.car ?? entry;
    if (car.owner === p.id) models.add(bodyType(car));
  }
  return models;
}

// Twice a second. A car that was sold, or rebuilt after a fire, leaves its GPS behind.
export function updateGps(w) {
  if (w.tick % 15 !== 4) return;
  for (const p of Object.values(w.players)) {
    // Rooms omit distant vehicles. Send only their model names to the owner.
    if (p.online && p.id !== 'local') p.ownedModels = [...ownedModels(w, p)];
    if (!p.gps) continue;
    for (const id of Object.keys(p.gps)) {
      const same = (c) => c.id === id;
      const car = w.cars.find(same) ?? p.storage?.find(same);
      if (car) p.gps[id] = signal(p, car);
      // On its way to the workshop or to the dealership it is where it was last seen.
      else if (!w.towed?.some(same) && !w.dealerReturns?.some((r) => same(r.car ?? r))) delete p.gps[id];
    }
    if (!Object.keys(p.gps).length) delete p.gps;
  }
}
// The cars of a player that have one, the closest first
export const trackedCars = (p) => Object.entries(p.gps ?? {}).map(([id, at]) => ({ id, ...at })).sort((a, b) => dist(a, p) - dist(b, p));
