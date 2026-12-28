// The extra services of the shops for used cars, which are on no sign. A stolen car
// gets another plate, another chassis number and papers in the name of the player.
// And a GPS under the dash shows on the map where a car is, wherever it was left and
// whoever took it.
//
// Both are for the car the player drove into the yard, `p.drove`. What a GPS says is
// kept with the player, `p.gps`, because a room only sends the cars that are close.
// No Three.js here, the room server runs it too.
import { numberPlate, plateOf, sellable, usedAction, usedShopAt } from './car-market.js';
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

// The car in question with its price, or `why` there is none
export function legalOffer(w, p, worth) {
  const car = inYard(w, p).find((c) => c.id === p.drove);
  if (!car) return { why: 'serviceNoCar' };
  if (car.owner === p.id) return { car, why: 'serviceOwned' };
  if (!accepted(p, car)) return { car, why: 'serviceRefused' };
  if (busyCar(w, car)) return { car, why: 'serviceJob' };
  const value = worth(car);
  return { car, value, price: max(1, round(value * legalShare)) };
}
// First the car the player came with, then one that they just bought here.
export function gpsOffer(w, p) {
  const yard = inYard(w, p), brought = yard.find((c) => c.id === p.drove);
  const cars = yard
    .filter((c) => (c === brought || c.owner === p.id) && accepted(p, c) && !busyCar(w, c))
    .sort((a, b) => (b === brought) - (a === brought) || dist(a, p) - dist(b, p));
  const car = cars.find((c) => !p.gps?.[c.id]);
  if (car) return { car, price: gpsPrice };
  if (cars.length) return { car: cars[0], why: 'gpsFitted' };
  return brought ? { car: brought, why: accepted(p, brought) ? 'serviceJob' : 'serviceRefused' } : { why: 'serviceNoCar' };
}

const atCounter = (w, p) => (dealerOpen(w.hour) ? !usedAction(w, p) && 'busy' : 'usedClosed');
export function legalize(w, p, worth) {
  const { car, price, why = atCounter(w, p) } = legalOffer(w, p, worth);
  if (why) return why;
  if (p.cash < price) return 'poor';
  p.cash -= price;
  const taken = new Set(w.cars.map(numberPlate));
  do car.plate = plateOf('legal' + ++w.market.n);
  while (taken.has(car.plate));
  car.owner = p.id;
  for (const key of ['stolen', 'theft', 'recover', 'left', 'home']) delete car[key];
  return 'legalized';
}
export function fitGps(w, p) {
  const { car, price, why = atCounter(w, p) } = gpsOffer(w, p);
  if (why) return why;
  if (p.cash < price) return 'poor';
  p.cash -= price;
  (p.gps ??= {})[car.id] = signal(p, car);
  return 'gpsInstalled';
}

const signal = (p, c) => ({
  type: c.type, plate: numberPlate(c), x: round(c.x * 10) / 10, y: round(c.y * 10) / 10, z: round(c.z * 10) / 10, floor: c.floor,
  ...(c.bodyColor != null && { bodyColor: c.bodyColor }),
  ...(c.driver && c.driver !== p.id && { taken: true }),
});
// Twice a second. A car that was sold, or rebuilt after a fire, leaves its GPS behind.
export function updateGps(w) {
  if (w.tick % 15 !== 4) return;
  for (const p of Object.values(w.players)) {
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
