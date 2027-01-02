// Everything the tutor teaches: where each activity takes place, what it costs
// and how to tell that the player has just done it. It only reads the world, so
// it works the same way alone and in a room.
import { addresses, visit } from './addresses.js';
import { branches, carRent, fieldsFor } from './airfields.js';
import { aboard, aircraftTypes, landingField, ticketPrice } from './aviation.js';
import { hairPrices } from './barber.js';
import { garments } from './clothing.js';
import { usedLots } from './car-lots.js';
import { clubs } from './clubs.js';
import { catalog, driver, garage, homeFood, occupiedCar } from './core.js';
import { hasPilot, isCar, isTesla } from './drivetrain.js';
import { elevatorRide } from './elevators.js';
import { bankFront, bases, meet, night } from './events.js';
import { airborne } from './footing.js';
import { benches, gestureOf } from './gestures.js';
import { beach, boatOf, docks, marinas } from './harbor.js';
import { isIndoors } from './house-plan.js';
import { allHomes, homeAt, kinds, mainHome, property } from './estate.js';
import { islands, isleAt } from './shore.js';
import { equipment, hasBoard, nearestBoard } from './skating.js';
import { fleet, speedway, tuning } from './speedway.js';
import { trainingOf } from './training.js';
import { busStops } from './transit.js';
import { weapons } from './weapons.js';
import { barOutside } from './bar-quarter.js';
import {
  agency, armory, barber, bars, cafe, closestYard, clothingStore, dealer, dealerOpen, dist, home, houseAt, truckCompany, venues,
} from './world.js';
import { funRide } from './pier.js';
import { liftRide, lifts, snowGear, stationAt } from './yuki.js';

const closest = (p, list, at = (o) => o) => {
  let best, reach = Infinity;
  for (const o of list) {
    const d = dist(p, at(o));
    if (d < reach) [best, reach] = [o, d];
  }
  return best && at(best);
};
const place = ({ x, z }, label, key = label) => ({ x, z, floor: 'G', place: key, label });
const shops = addresses.filter((a) => a.brand != null);
const towers = addresses.filter((a) => a.levels >= 3);
// Somewhere to stand in front of the door.
const door = (a, label) => place({ x: a.x + a.nx * 1.1, z: a.z + a.nz * 1.1 }, label);

// The nearest empty vehicle of a kind that the player may drive off with.
function empty(w, p, test, label) {
  const free = w.cars.filter((c) =>
    test(c) && !c.driver && !c.ai && !c.exhibit && !c.sale && !c.rebuild && !c.police && !c.wreck && !c.sinking && !c.breakdown && !c.carrier &&
    !c.ramp && !c.stored && (!c.loan || c.loan === p.id) && (!c.owner || c.owner === p.id) && c.floor === 'G');
  const car = closest(p, free);
  return car && place(car, label);
}
const drives = (w, p) => !!driver(w, p);
const myHome = (w, p) => {
  const main = mainHome(p);
  return main ? place(main, 'home') : novaHome(w, p);
};
// The stairs, the bed and the kitchen that the guide describes are those of Nova.
const novaHome = (w, p) => {
  const h = home(p.lot);
  return place({ x: h.x + 2, z: h.z + 9 }, 'home');
};
const terminal = (w, p, all = true) =>
  place(closest(p, fieldsFor(p).filter((f) => all || !f.ticketsOnly), (f) => f.office), 'airfield');
const pier = (w, p, free) => place(closest(p, free ? docks.filter((d) => marinas.includes(d) || p.found?.includes(d.place)) : marinas), 'portMenu');
// The ones that are still missing, or all of them once none is.
const fresh = (list, have) => {
  const left = list.filter((i) => !have?.includes(i.place));
  return left.length ? left : list;
};
const ashore = (p) => p.floor === 'G' && !!isleAt(p.x, p.z);
const base = (i) => () => place(bases[i], bases[i].place);
const station = (w, p) => place(closest(p, lifts, (line) => line.base), 'skiStation');
const guns = (p) => Object.keys(weapons).filter((key) => p.owned.includes(key));

// How each fact is read from the world. `now` and `was` below are two of these.
export function snapshot(w, p) {
  const car = occupiedCar(w, p), craft = aboard(w, p), boat = boatOf(w, p), room = visit(p.floor);
  const lift = !!liftRide(w, p), elevator = !!elevatorRide(w, p), jump = airborne(w, p);
  const foot = !car && !craft && !p.boat && !p.drone && !p.rescue && !p.hospitalUntil && !p.fall && !lift && !elevator && !funRide(w, p);
  const house = !room && isIndoors(p) && houseAt(p.x, p.z, 0, 2);
  return {
    x: p.x, z: p.z, foot, gear: (foot && equipment(w, p)) || '', jump: foot && !!jump && !jump.edge,
    act: gestureOf(w, p)?.kind, rest: p.rest?.kind, apple: ['apple', 'sandwich'].includes(p.barItem) ? p.toastUntil : 0,
    toast: !homeFood.includes(p.barItem) ? p.toastUntil || 0 : 0,
    car: car?.id, type: car?.type, drives: car?.driver === p.id, isCar: !!car && isCar(car), kmh: car ? Math.abs(car.v) * 3.6 : 0,
    damage: car?.damage || 0, cargo: car?.cargo, radio: car?.fm || 0, lap: car?.lastLap,
    cash: p.cash, job: p.job && { id: p.job.id, kind: p.job.kind, reward: p.job.reward || 0 },
    role: p.activity?.role, vault: p.activity?.kind === 'vault', race: p.activity?.kind === 'nightRace', offer: p.offer?.accepted ? p.offer.price : 0,
    result: p.missionResult?.at, medic: p.missionResult?.medic, reward: p.missionResult?.reward || 0,
    me: p.hair?.me, homes: (p.deeds?.length || 0) + (p.lease ? 1 : 0), styles: p.styles?.length || 0, guns: guns(p).length,
    boat: boat && Math.abs(boat.v) > 2 ? (boat.jet ? 'jet' : 'speedboat') : '',
    isles: islands.filter((i) => p.found?.includes(i.place)).length, loot: p.loot?.length || 0, cup: p.cupResult?.at,
    lift, elevator, building: !!room, atHome: !!homeAt(p), station: !!stationAt(p),
    drone: !!p.drone, ticket: !!craft?.ticket, flies: craft?.renter === p.id && craft.airborne,
    landed: craft?.renter === p.id && !craft.airborne ? landingField(craft)?.id : '', field: craft?.field,
    escaped: p.escapedAt, bought: p.purchase, series: trainingOf(w, p)?.over,
  };
}
const paid = (kind) => (now, was) =>
  was.job?.kind === kind && now.job?.id !== was.job.id && now.cash >= was.cash + was.job.reward && was.job.reward > 0;
const shift = (role) => (now, was) => was.role === role && now.role === undefined && now.cash > was.cash;

// `at` gives the target, `phase` chooses between the texts how_<id>, how_<id>1…
// and `done` compares two moments. `seen` holds what the page noticed by itself
// since the last look, and `far` adds up metres on foot and on each kind of gear.
const table = {
  start: {
    walk: { done: (now, was, seen, far) => far.foot > 25 },
    jump: { done: (now, was) => now.jump && !was.jump },
    map: { done: (now, was, seen) => seen.has('marked') },
    character: { had: (p) => !!p.hair?.me, done: (now, was, seen) => now.me !== was.me || seen.has('lookDone') },
    gesture: { done: (now, was) => ['wave', 'dance', 'cheer'].includes(now.act) && now.act !== was.act },
    bench: { at: (w, p) => place(closest(p, benches), 'tourBench'), near: 3, done: (now, was) => now.act === 'bench' && was.act !== 'bench' },
    photo: { done: (now, was, seen) => seen.has('photoSaved') },
    replay: { done: (now, was, seen) => seen.has('replayed') },
    sky: { solo: true, done: (now, was, seen) => seen.has('environmentSet') },
  },
  street: {
    roller: { done: (now, was, seen, far) => far.roller > 25 },
    skate: {
      at: (w, p) => !hasBoard(p) && w.boards?.length && place(nearestBoard(w, p), 'skate'), near: 6,
      phase: (w, p) => +hasBoard(p), had: hasBoard, done: (now, was, seen, far) => far.skate > 25,
    },
    bus: {
      at: (w, p) => place(closest(p, busStops, (s) => s.sign), 'busStop'), near: 9,
      done: (now) => now.type === 'bus' && !now.drives,
    },
  },
  car: {
    drive: { at: (w, p) => !drives(w, p) && empty(w, p, (c) => isCar(c), 'tourFreeCar'), near: 6, done: (now) => now.drives && now.isCar },
    speed: { at: (w, p) => !drives(w, p) && empty(w, p, (c) => isCar(c), 'tourFreeCar'), near: 6, phase: (w, p) => +drives(w, p), done: (now) => now.drives && now.kmh >= 100 },
    parking: { at: (w, p) => !drives(w, p) && empty(w, p, (c) => isCar(c), 'tourFreeCar'), near: 6, phase: (w, p) => +drives(w, p), done: (now, was, seen) => seen.has('parking') },
    radio: { at: (w, p) => !drives(w, p) && empty(w, p, (c) => isCar(c), 'tourFreeCar'), near: 6, phase: (w, p) => +drives(w, p), done: (now, was) => now.drives && now.car === was.car && now.radio !== was.radio },
    pilot: {
      at: (w, p) => !hasPilot(driver(w, p)) && empty(w, p, isTesla, 'tourTesla'), near: 6,
      phase: (w, p) => +hasPilot(driver(w, p)), done: (now, was, seen) => seen.has('pilot'),
    },
    moto: { at: (w, p) => driver(w, p)?.type !== 'moto' && empty(w, p, (c) => c.type === 'moto', 'moto'), near: 6, done: (now) => now.type === 'moto' && now.drives },
    rental: { cost: carRent, at: (w, p) => place(closest(p, branches, (b) => b.desk), 'carRental'), near: 6, done: (now, was, seen) => seen.has('carRented') },
    repair: { cost: 100, phase: (w, p) => +drives(w, p), done: (now, was, seen) => (now.drives && now.car === was.car && was.damage > 0 && !now.damage && now.cash < was.cash) || seen.has('repaired') },
    tuning: { at: () => place(tuning, 'tuning'), near: 12, phase: (w, p) => +drives(w, p), done: (now, was, seen) => ['installed', 'neonSaved', 'repainted', 'tuningApplied'].some((k) => seen.has(k)) },
    garage: { at: (w, p) => place(garage(p), 'garage'), near: 9, phase: (w, p) => +drives(w, p), done: (now, was, seen) => seen.has('park') },
    dealer: { cost: Math.min(...Object.values(catalog)), at: () => place(dealer, 'dealer'), near: 12, closed: (w) => !dealerOpen(w.hour), phase: (w) => +!dealerOpen(w.hour), done: (now, was, seen) => seen.has('purchased') || (!!now.bought && now.bought !== was.bought) },
    used: { cost: 2600, at: (w, p) => place(closest(p, usedLots, (l) => l.desk), 'usedCars'), near: 26, closed: (w) => !dealerOpen(w.hour), phase: (w) => +!dealerOpen(w.hour), done: (now, was, seen) => seen.has('usedBought') },
    sell: {
      at: (w, p) => (p.offer?.accepted ? place(closestYard(driver(w, p) ?? p), 'yard') : null), near: 24,
      phase: (w, p) => (p.offer?.accepted ? 2 : +drives(w, p)), done: (now, was) => was.offer > 0 && !now.offer && now.cash >= was.cash + was.offer,
    },
    carrier: { at: (w, p) => driver(w, p)?.type !== 'flatbed' && empty(w, p, (c) => c.type === 'flatbed', 'flatbed'), near: 12, done: (now, was) => now.type === 'flatbed' && now.drives && !!now.cargo && !was.cargo },
    trackRent: { cost: fleet.mustang, at: () => place(speedway, 'speedway'), near: 9, done: (now, was, seen) => seen.has('trackRented') },
    lap: { at: () => place(speedway, 'speedway'), near: 130, phase: (w, p) => +drives(w, p), done: (now, was) => now.car === was.car && !!now.lap && now.lap !== was.lap },
  },
  work: {
    delivery: { at: () => place(cafe, 'tourCafe'), near: 9, done: paid('delivery') },
    taxi: { at: (w, p) => driver(w, p)?.type !== 'taxi' && empty(w, p, (c) => c.type === 'taxi', 'cab'), near: 6, phase: (w, p) => +(driver(w, p)?.type === 'taxi'), done: paid('taxi') },
    busDriver: { at: (w, p) => place(closest(p, busStops, (s) => s.sign), 'busStop'), near: 9, done: paid('busDriver') },
    freight: { at: () => place(truckCompany, 'truckCompany'), near: 7, done: paid('freight') },
    recovery: { at: () => place(truckCompany, 'truckCompany'), near: 7, done: paid('recovery') },
    mission: { done: (now, was) => now.result !== was.result && !now.medic && now.reward > 0 && was.role === undefined && !was.race },
    medic: { at: base(0), near: 18, done: (now, was) => now.result !== was.result && !!now.medic && now.medic !== 'shiftOver' && now.reward > 0 },
    fireman: { at: base(1), near: 18, done: shift(1) },
    constable: { at: base(2), near: 18, done: shift(2) },
    race: { phase: (w, p) => +drives(w, p), done: paid('race') },
    nightRace: { at: () => place(meet, 'nightRace'), near: 30, closed: (w) => !night(w), phase: (w) => +!night(w), done: (now, was) => was.race && !now.race && now.result !== was.result && now.cash > was.cash },
    heist: { phase: (w, p) => +drives(w, p), done: paid('heist') },
  },
  city: {
    building: { at: (w, p) => door(closest(p, shops), 'tourShop'), near: 4, done: (now, was) => now.building && !was.building },
    elevator: { at: (w, p) => !visit(p.floor) && door(closest(p, towers), 'tourTower'), near: 4, phase: (w, p) => +!!visit(p.floor), done: (now, was) => now.elevator && !was.elevator },
    bar: { at: (w, p) => place(closest(p, venues, barOutside), 'bars'), near: 9, done: (now, was) => now.toast > was.toast },
    barber: { cost: (p) => (p.hair?.me ? hairPrices.style : 0), at: () => place(barber, 'barber'), near: 9, done: (now, was, seen) => seen.has('hairDone') || seen.has('cutDone') },
    clothes: { cost: Math.min(...Object.values(garments.bottom)), at: () => place(clothingStore, 'clothingStore'), near: 9, done: (now, was, seen) => seen.has('clothingDone') },
    home: { at: myHome, near: 5, done: (now, was) => now.atHome && !was.atHome },
    sleep: { at: (w, p) => !isIndoors(p) && novaHome(w, p), near: 5, phase: (w, p) => +isIndoors(p), done: (now, was) => now.rest === 'sleep' && was.rest !== 'sleep' },
    eat: { at: (w, p) => !isIndoors(p) && novaHome(w, p), near: 5, phase: (w, p) => +isIndoors(p), done: (now, was, seen) => seen.has('ate') || seen.has('ateSandwich') || now.apple > was.apple },
    decorate: { cost: 250, at: (w, p) => !isIndoors(p) && (kinds[property(p.primary)?.kind]?.decor ? myHome : novaHome)(w, p), near: 5, phase: (w, p) => +isIndoors(p), had: (p) => !!p.styles?.length, done: (now, was) => now.styles > was.styles },
    // The rent of any trailer, which is the cheapest home
    property: { cost: Math.max(...allHomes().filter((o) => o.kind === 'trailer').map((o) => o.rent)), at: () => place(agency, 'agency'), near: 9, closed: (w) => !dealerOpen(w.hour), phase: (w) => +!dealerOpen(w.hour), had: (p) => !!(p.deeds?.length || p.lease), done: (now, was) => now.homes > was.homes },
  },
  sea: {
    beach: { at: () => place(beach, 'beach'), near: 0, done: (now) => now.foot && dist(now, beach) < 45 },
    jet: { cost: 150, at: (w, p) => !p.boat && pier(w, p, true), near: 12, phase: (w, p) => +!!p.boat, done: (now) => now.boat === 'jet' },
    speedboat: { cost: 350, at: (w, p) => !p.boat && pier(w, p, true), near: 12, phase: (w, p) => +!!p.boat, done: (now) => now.boat === 'speedboat' },
    island: {
      cost: (p) => (p.boat ? 0 : 150),
      at: (w, p) => (p.boat ? place(closest(p, fresh(islands, p.found)), 'tourIsland') : pier(w, p, true)), near: 12,
      phase: (w, p) => +!!p.boat, had: (p) => islands.some((i) => p.found?.includes(i.place)), done: (now, was) => now.isles > was.isles,
    },
    treasure: {
      cost: (p) => (p.boat || ashore(p) ? 0 : 150),
      at: (w, p) => (ashore(p) || p.boat ? place(closest(p, fresh(islands, p.loot)), 'tourTreasure') : pier(w, p, true)), near: 9,
      phase: (w, p) => (ashore(p) ? 2 : +!!p.boat), had: (p) => !!p.loot?.length, done: (now, was) => now.loot > was.loot,
    },
    cup: { cost: (p) => (p.boat ? 0 : 150), at: (w, p) => (p.boat ? place(marinas[1].berth, 'soraPier') : place(marinas[1], 'soraPier')), near: 34, phase: (w, p) => +!!p.boat, had: (p) => !!p.records?.cup, done: (now, was) => now.cup !== was.cup },
  },
  snow: {
    station: { at: station, near: 0, done: (now) => now.station },
    lift: { at: station, near: 13, done: (now) => now.lift },
    ski: { at: (w, p) => (snowGear(equipment(w, p)) ? null : station(w, p)), near: 13, phase: (w, p) => (snowGear(equipment(w, p)) ? 1 : 0), done: (now, was, seen, far) => far.snow > 300 },
  },
  air: {
    drone: { done: (now) => now.drone },
    ticket: { cost: ticketPrice, at: (w, p) => terminal(w, p), near: 6, done: (now, was) => was.ticket && !now.ticket && !now.flies && now.foot },
    fly: { cost: aircraftTypes.trike.price, at: (w, p) => !aboard(w, p) && terminal(w, p, false), near: 6, phase: (w, p) => +!!aboard(w, p), done: (now) => !!now.flies },
    land: {
      cost: aircraftTypes.trike.price,
      at: (w, p) => {
        const craft = aboard(w, p);
        if (!craft) return terminal(w, p, false);
        // The usual goal in the air is the way back to the stand.
        return { first: true, ...place(closest(craft, fieldsFor(p).filter((f) => f.id !== craft.field), (f) => f.visitor), 'tourOtherField') };
      },
      near: 6, phase: (w, p) => +!!aboard(w, p), done: (now, was) => !!now.landed && !!now.field && now.landed !== now.field && !was.landed,
    },
  },
  bold: {
    range: {
      at: (w, p) => { const c = closest(p, clubs, (c) => c.door); return place(c, c.place); },
      near: 9, had: (p) => !!p.scores, done: (now, was) => !!now.series && !was.series,
    },
    gun: { cost: Math.min(...Object.values(weapons).map((s) => s.price)), at: () => place(armory, 'armory'), near: 9, had: (p) => guns(p).length > 0, done: (now, was) => now.guns > was.guns },
    escape: { done: (now, was) => !!now.escaped && now.escaped !== was.escaped },
  },
  friends: {
    room: { room: true, done: () => true },
    chat: { room: true, done: (now, was, seen) => seen.has('chat') },
    vault: { room: true, at: () => place(bankFront, 'vault'), near: 30, done: (now, was) => was.vault && !now.vault && now.cash > was.cash },
  },
};

export const groups = Object.keys(table);
export const tasks = groups.flatMap((group) => Object.entries(table[group]).map(([id, spec]) => ({ id, group, near: 14, ...spec })));
export const taskById = (id) => tasks.find((task) => task.id === id);
// Some need the solo world and others need company.
export const available = (shared) => tasks.filter((task) => (shared ? !task.solo : !task.room));

// The place to go to, or nothing for what can be done anywhere.
export const targetOf = (task, w, p) => task.at?.(w, p) || null;
// What to have in hand before going there.
export const costOf = (task, p) => (typeof task.cost === 'function' ? task.cost(p) : task.cost || 0);
// Once the job itself has started, the game's own GPS leads the way.
export const working = ({ id }, p) =>
  (id === 'mission' ? !!p.job?.mission : p.job?.kind === id) || p.activity?.kind === id;
export const phaseOf = (task, w, p) => (working(task, p) ? 'Job' : task.phase?.(w, p) || '');

// Called several times a second. Returns what has been done since the last call.
export function watcher() {
  let was, who, far = {};
  const watch = (w, p, seen, shared) => {
    const now = snapshot(w, p);
    const first = !was || who !== p.id + shared;
    if (first) {
      who = p.id + shared;
      watch.reset();
    }
    const before = first ? now : was;
    was = now;
    const moved = dist(now, before);
    const kind = !now.gear ? 'foot' : snowGear(now.gear) ? 'snow' : now.gear;
    // A jump across the map is not a walk.
    if (now.foot && before.foot && moved < 9) far[kind] += moved;
    return available(shared).filter((task) => task.done(now, before, seen, far)).map((task) => task.id);
  };
  // Starting an activity over also starts its metres over.
  watch.reset = () => (far = { foot: 0, roller: 0, skate: 0, snow: 0 });
  return watch;
}
// What an older saved game already shows.
export const alreadyDone = (p) => tasks.filter((task) => task.had?.(p)).map((task) => task.id);
