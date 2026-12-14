import { doorX, isIndoors } from './house-plan.js';
import { report, endPursuit, updatePursuit, fatalSpeed } from './police.js';
import {
  balanceMotorcycle,
  barrierContact,
  driveCar,
  resetHandling,
  rebound,
  suspension,
} from './handling.js';
import { gearLimits, sedanColors } from './drivetrain.js';
import {
  roadsideHits,
  strike,
  impactDamage,
  blockedGround,
  vehiclesTouch,
  vehicleBlocks,
  halfWidth,
  halfLength,
  walkers,
  walk,
  clearStep,
  contact,
  knockDown,
  touchesCar,
  yieldingSpeed,
  fallTicks,
} from './contacts.js';
import {
  junctions,
  signalColor,
  paths,
  nearby,
  stopLine,
  bayOffset,
  VERSION,
  PI,
  TAU,
  clamp,
  dist,
  height,
  home,
  houseAt,
  drop,
  buyer,
  inDeliveryBay,
  inYard,
  dealer,
  dealerOpen,
  showroom,
  armory,
  barAt,
  barFront,
  barTables,
  loungeTables,
  takeaway,
  start,
  office,
  hills,
  inside,
  floor,
  point,
  regional,
  inner,
  outer,
  buildings,
  bank,
  waterLevel,
  riverEnd,
  river,
  bridge,
} from './world.js';
export const dt = 1 / 30,
  respawnTicks = 150,
  types = ['car', 'moto', 'bike'],
  prices = { car: 8000, tesla: 14500, cybertruck: 18000, estate: 12500, outfit: 300, shop: 5000 },
  counter = { x: -128, z: -27 };
export const catalog = {
  car: prices.car,
  taxi: 9000,
  suv: 11800,
  sport: 16500,
  tesla: prices.tesla,
  model3: 13500,
  cybertruck: prices.cybertruck,
};
export const canDeliver = (c) => c?.type === 'moto' && !!c.courier;
export const pose = (x, z, a = 0) => ({ x, z, a, y: height(x, z), floor: 'G', v: 0 });
export const vehicle = (id, type, x, z, a = 0) => ({ ...pose(x, z, a), id, type, damage: 0, fast: false });
export function world() {
  let cars = [];
  for (let i = 0; i < 12; i++)
    cars.push(vehicle('park' + i, ['car', 'moto', 'bike', 'sport'][i % 4], -170 + 7 * i, 12));
  for (let i = 0; i < 16; i++) {
    let c = vehicle('cab' + i, i % 3 ? 'car' : 'taxi', -506 + i * 68, 3);
    c.ai = true;
    cars.push(c);
  }
  for (let i = 0; i < 12; i++) {
    let loop = i % 2 ? inner : outer,
      s = i * 395;
    cars.push({
      ...vehicle('loop' + i, 'car', 0, 0),
      ...point(loop, s),
      s,
      loop: loop.id,
      floor: loop.id,
      ai: true,
    });
  }
  const state = {
    version: VERSION,
    houseInteriors: true,
    tick: 0,
    hour: 16,
    day: 60,
    weather: 'auto',
    rain: 0,
    fog: 0,
    cloud: 0,
    players: {},
    cars,
    broken: {},
    doors: false,
    serial: 0,
    people: initialCrowd(),
    red: false,
  };
  populate(state);
  streetParking(state);
  electricParking(state);
  cityLife(state);
  sedanParking(state);
  restock(state);
  return state;
}
// A saved position can be occupied when a player rejoins. Search
// locally first, keeping the player's floor and the rest of their save.
function placeWalker(w, p, origin, maxRing = 8) {
  const others = walkers(w).filter((q) => q !== p);
  for (let ring = 0; ring <= maxRing; ring++) {
    const samples = Math.max(1, ring * 8);
    for (let i = 0; i < samples; i++) {
      const a = (TAU * i) / samples,
        x = origin.x + 0.75 * ring * Math.cos(a),
        z = origin.z + 0.75 * ring * Math.sin(a);
      const f = clearStep(w, origin, x, z, others);
      if (f) {
        Object.assign(p, pose(x, z, origin.a), { y: f.y, floor: f.id });
        return true;
      }
    }
  }
  return false;
}

// Populate the return circuit just once, including when loading an older
// district. Never respawn a vehicle a player has already taken or sold.
function populate(w) {
  if (w.returnCircuit) return;
  w.returnCircuit = true;
  const people = walkers(w);
  for (let i = 0; i < 16; i++) {
    const west = i < 11;
    const c = vehicle(
      'cross' + i,
      i % 4 === 0 ? 'taxi' : 'car',
      west ? 538 - i * 101 : -465 + (i - 11) * 211,
      west ? -1.85 : -197,
      west ? PI : 0,
    );
    if (!free(w, c, c.x, c.z) || contact(c, people)) continue;
    w.cars.push({ ...c, ai: true, north: true, next: west ? 3 : 1 });
  }
  // Apart from the quay, walkers circulate along the eastern shop fronts.
  for (let i = 0; i < 14; i++) {
    const quay = i < 8;
    const z = quay ? 28 + Math.floor(i / 2) * 40 : i % 2 ? 14 : -14;
    const side = i % 2 ? 1 : -1;
    const x = quay ? bank(z, side) + 4 * side : 218 + (i - 8) * 26;
    const a = (i % 4 < 2 ? 0 : PI) + (quay ? PI / 2 : 0);
    const p = { ...pose(x, z, a), id: 16 + i, route: quay ? 'quay' : 'shops' };
    if (clearStep(w, p, x, z, people)) {
      w.people.push(p);
      people.push(p);
    }
  }
}

// Park on the outer lane, leaving the driveways and through traffic clear.
// Populate existing districts once too. Taking or selling a car is permanent.
function streetParking(w) {
  if (w.streetParking) return;
  w.streetParking = true;
  const people = walkers(w);
  for (let row = 0; row < 7; row++) {
    for (const x of [-298, -463]) {
      const c = vehicle('street' + row + x, 'car', x, -6.38 - row * 200, PI);
      if (free(w, c, c.x, c.z) && !contact(c, people) && !roadsideHits(w, c).length) w.cars.push(c);
    }
  }
}

// Introduce each demonstrator exactly once, including in pre-EV saves.
function electricParking(w) {
  const placed = (w.electricParking ??= {});
  for (const [type, x] of [
    ['tesla', -325],
    ['cybertruck', -282],
  ]) {
    if (placed[type]) continue;
    for (const shift of [0, -16, 16, -32, 32]) {
      const c = vehicle('ev-' + type, type, x + shift, -6.25, PI);
      if (!free(w, c, c.x, c.z) || blockedGround(c) || roadsideHits(w, c).length || contact(c, walkers(w)))
        continue;
      w.cars.push(c);
      placed[type] = true;
      break;
    }
  }
}
// A display car has one persistent ID. Taking it releases its slot, not
// another copy of the same car. Skip occupied platforms at opening time.
function restock(w) {
  const people = walkers(w);
  w.dealerStock = true;
  w.awaitingStock = false;
  for (const { x, z, type, color } of showroom) {
    if (w.cars.some((c) => c.exhibit && c.type === type)) continue;
    const car = vehicle('aura-' + (w.serial + 1), type, x, z, -PI / 2);
    if (type === 'car') car.sedan = true;
    if (!free(w, car, x, z) || contact(car, people)) {
      w.awaitingStock = true;
      continue;
    }
    w.serial++;
    car.exhibit = true;
    car.bodyColor = color;
    w.cars.push(car);
  }
}
// Keep the showroom entrance and customer collection spaces clear.
function sedanParking(w) {
  const placed = (w.sedanParking ??= {});
  for (const [i, paint] of Object.keys(sedanColors).entries()) {
    if (placed[paint]) continue;
    for (const side of [-1, 1]) {
      const c = vehicle('model3-' + paint, 'model3', dealer.x + side * (8 + i * 4), 19, -PI / 2);
      c.paint = paint;
      if (!free(w, c, c.x, c.z) || blockedGround(c) || roadsideHits(w, c).length || contact(c, walkers(w)))
        continue;
      w.cars.push(c);
      placed[paint] = true;
      break;
    }
  }
}
// Seed new and existing saves once. Sold vehicles stay sold.
function cityLife(w) {
  if (!w.cityLife || !w.barInteriors) {
    barGuests(w);
    w.barInteriors = true;
  }
  if (w.cityLife) return;
  w.cityLife = true;
  const add = (c) => {
    if (!blockedGround(c) && free(w, c, c.x, c.z) && !roadsideHits(w, c).length && !contact(c, walkers(w)))
      w.cars.push(c);
  };
  for (let i = 0; i < 12; i++) {
    const z = (i < 6 ? 1 : -1) * (1 + (i % 6)) * 200;
    for (const side of [-1, 1]) {
      const x = side * (i % 2 ? 510 : 285);
      add(
        vehicle(
          'avenue' + i + '/' + side,
          ['car', 'suv', 'taxi', 'sport'][i % 4],
          x,
          z + side * 6.25,
          side > 0 ? 0 : PI,
        ),
      );
    }
  }
  // Use the two existing loops so riders also turn and wait at lights.
  for (let i = 0; i < 10; i++) {
    const north = i % 2 === 1,
      courier = i % 3 === 0;
    add({
      ...vehicle(
        'city' + i,
        courier ? 'moto' : i % 4 === 1 ? 'taxi' : 'car',
        (north ? -1 : 1) * (465 - Math.floor(i / 2) * 195),
        north ? -197 : 197,
        north ? 0 : PI,
      ),
      ai: true,
      north,
      next: north ? 1 : 3,
      courier,
    });
  }
  for (const x of [-233, 485, 733]) {
    add({ ...vehicle('courier' + x, 'moto', x, -6.4, PI), courier: true });
  }
}
// Reserve different IDs for guests on the terrace and in the lounge.
// Older saves already have the terrace guests and the street traffic.
function barGuests(w) {
  const tables = [...barTables, ...loungeTables.filter((t) => t.z === 38)];
  const present = new Set([...w.people, ...(w.replacements ?? []).map((r) => r.person)].map((p) => p.id));
  for (const [i, table] of tables.entries()) {
    for (const side of [-1, 1]) {
      const id = 100 + i * 2 + (side > 0 ? 1 : 0);
      if (present.has(id)) continue;
      const person = { ...pose(table.x + side * 1.13, table.z, side > 0 ? PI : 0), id, route: 'bar' };
      if (placeWalker(w, person, person)) w.people.push(person);
    }
  }
}
export function restoreCrowd(w) {
  w.houseInteriors = true;
  w.broken ??= {};
  // A restarted room loads all clients offline. Their patrols must not
  // remain parked in traffic after a disconnect.
  for (const p of Object.values(w.players)) if (!p.online) endPursuit(w, p);
  for (const p of [...w.people, ...Object.values(w.players)]) {
    if (!isIndoors(p)) p.y = height(p.x, p.z);
    if (p.job?.kind === 'heist') p.job.goal = buyer;
    if (p.job?.kind === 'taxi' && w.cars.find((c) => c.id === p.job.car)?.type !== 'taxi') p.job = null;
  }
  for (const c of w.cars) {
    if (c.passenger && !w.players[c.passenger]?.online) releaseSeat(c);
  }
  if (!w.returnCircuit) {
    for (const c of w.cars) {
      const owner = w.players[c.owner];
      if (!owner || !c.stored) continue;
      const g = garage(owner);
      if (free(w, c, g.x, g.z) && !contact({ ...c, ...g }, walkers(w)))
        Object.assign(c, pose(g.x, g.z, PI / 2));
    }
  }
  // A car saved on the old centre line may now be inside a curb. Move
  // it to the nearest free part of the road while preserving ownership.
  for (const c of w.cars) {
    // Reproject saves onto the revised alignments. A car whose old
    // elevated road no longer exists underneath it stays on the same ring.
    if (c.sinking) {
      if (w.players[c.driver]?.online) {
        sync(w.players[c.driver], c);
        continue;
      }
      tow(w, c);
    } else if (c.floor === 'G' && openWater(c.x, c.z)) tow(w, c);
    if (c.type === 'moto' && !c.driver) resetHandling(c);
    const deck = paths.find((path) => path.id === c.floor);
    if (c.loop && c.ai && deck) Object.assign(c, point(deck, c.s));
    else if (deck) {
      const hit = nearby(c.x, c.z).find((v) => v.id === deck.id);
      if (hit) {
        c.y = hit.y;
        if (gearLimits(c) && barrierContact(c, hit)) {
          const centre = point(deck, hit.s);
          if (Math.cos(centre.a - c.a) < 0) centre.a += PI;
          if (free(w, c, centre.x, centre.z)) {
            Object.assign(c, centre, { v: 0 });
            resetHandling(c);
          } else rebound(c, hit, c.x, c.z, w.tick);
        }
      } else {
        const nearest = deck.pts.reduce((best, v) => (dist(c, v) < dist(c, best) ? v : best));
        const q = point(deck, nearest.s);
        if (Math.cos(q.a - c.a) < 0) q.a += PI;
        Object.assign(c, q, { v: 0 });
      }
    } else c.y = height(c.x, c.z);
    if (w.players[c.driver]) sync(w.players[c.driver], c);
    if (!roadsideHits(w, c).length && (c.floor !== 'G' || !blockedGround(c))) continue;
    relocate: for (let d = 0.5; d <= 32; d += 0.5) {
      for (let i = 0; i < 16; i++) {
        const x = c.x + d * Math.cos((i * PI) / 8),
          z = c.z + d * Math.sin((i * PI) / 8);
        const f = floor(c, x, z, c.floor !== 'G');
        if (
          f?.id !== c.floor ||
          roadsideHits(w, c, x, z).length ||
          (c.floor === 'G' && blockedGround(c, x, z)) ||
          !free(w, c, x, z) ||
          contact({ ...c, x, z, y: f.y }, walkers(w))
        )
          continue;
        Object.assign(c, { x, z, y: f.y, v: 0 });
        if (w.players[c.driver]) sync(w.players[c.driver], c);
        break relocate;
      }
    }
  }
  syncPassengers(w);
  // Older worlds were saved with an empty crowd before their first tick.
  if (!w.people.length && !w.replacements?.length) w.people = initialCrowd();
  for (const p of w.people) {
    if (p.route === 'quay') p.x = bank(p.z, p.x) + 4 * Math.sign(p.x);
    placeWalker(w, p, p);
  }
  populate(w);
  streetParking(w);
  electricParking(w);
  cityLife(w);
  sedanParking(w);
  if (!w.dealerStock) restock(w);
}

export function join(w, id, name) {
  let p = w.players[id];
  if (!p) {
    let i = 0;
    while (Object.values(w.players).some((q) => q.lot === i)) i++;
    if (i >= 42) throw Error('lots');
    let h = home(i);
    p = w.players[id] = {
      ...pose(h.x + 7, h.z + 15.5, 0),
      id,
      lot: i,
      cash: 0,
      owned: [],
      receipts: {},
      wanted: 0,
    };
  }
  if (!occupiedCar(w, p) && !placeWalker(w, p, p)) {
    const h = home(p.lot);
    placeWalker(w, p, pose(h.x + 7, h.z + 15.5));
  }
  p.name = name;
  p.online = true;
  return p;
}
export const driver = (w, p) => w.cars.find((c) => c.driver === p.id);
export const occupiedCar = (w, p) => w.cars.find((c) => c.driver === p.id || c.passenger === p.id);

function releaseSeat(c) {
  delete c.passenger;
  delete c.stopRequested;
}

export function leave(w, p) {
  const c = occupiedCar(w, p);
  if (c?.sinking) {
    tow(w, c);
    syncPassengers(w);
  }
  if (c?.passenger === p.id) releaseSeat(c);
  else if (c) {
    c.v = 0;
    if (gearLimits(c) || c.type === 'moto') resetHandling(c);
    delete c.driver;
  }
  endPursuit(w, p);
  p.online = false;
  p.v = 0;
  p.drone = null;
  p.offer = null;
  cancel(w, p);
}
function cancel(w, p) {
  for (const c of [...w.cars]) if (c.loan === p.id) remove(w, c);
  p.job = null;
  p.offer = null;
}
export const destination = (p) => (p.offer?.accepted ? buyer : p.job?.goal);
export const close = (a, b, d) => dist(a, b) < d && Math.abs(a.y - (b.y ?? height(b.x, b.z))) < 2;
export function nearest(w, p) {
  if (isIndoors(p)) return;
  return w.cars
    .filter(
      (c) =>
        (!c.exhibit || (!dealerOpen(w.hour) && atDealer(p) && close(p, c, 4))) &&
        !c.sinking &&
        !c.police &&
        !c.driver &&
        (!c.loan || c.loan === p.id) &&
        (!c.owner || c.owner === p.id) &&
        close(p, c, 5) &&
        Math.abs(c.v) < 2,
    )
    .sort((a, b) => dist(a, p) - dist(b, p))[0];
}
// Passenger access never grants control or changes ownership.
export function availableSeat(w, p) {
  if (p.fall || p.drone || isIndoors(p) || occupiedCar(w, p)) return;
  let best;
  for (const c of w.cars) {
    if (
      c.exhibit ||
      c.sinking ||
      c.police ||
      c.passenger ||
      !gearLimits(c) ||
      Math.abs(c.v) >= 2 ||
      !close(p, c, 5)
    )
      continue;
    if (c.floor !== 'G' && c.floor !== 'R') continue;
    if (!best || dist(p, c) < dist(p, best)) best = c;
  }
  return best;
}

const theft = (c) => c.ai || (!c.loan && !c.owner && !c.stolen && c.type !== 'bike');

export const canSell = (p, c) =>
  !p.job && !c.loan && c.type !== 'bike' && (!p.offer || (!p.offer.accepted && p.offer.car === c.id));

// Resolve the accepted offer by ID, never by the closest parked vehicle.
// On foot the seller must still be in the yard and the driver seat empty.
function handoffCar(w, p, seat) {
  const offer = p.offer;
  if (!offer?.accepted || (!seat && !inYard(p))) return;
  const car = seat || w.cars.find((o) => o.id === offer.car);
  if (
    !car ||
    car.id !== offer.car ||
    car.loan ||
    car.sinking ||
    car.police ||
    (car.owner && car.owner !== p.id) ||
    (seat ? car.driver !== p.id : car.driver) ||
    Math.abs(car.v) > 1 ||
    !inDeliveryBay(car)
  )
    return;
  return car;
}

export function action(w, p) {
  if (p.fall) return '';
  let c = occupiedCar(w, p);
  if (c?.sinking) return '';
  if (p.drone) return 'recall';
  if (c?.passenger === p.id) {
    if (Math.abs(c.v) < 0.1 && (c.floor === 'G' || c.floor === 'R')) return 'exit';
    return c.stopRequested ? 'cancelStop' : 'requestStop';
  }
  if (handoffCar(w, p, c)) return 'handoff';
  if (c) {
    if (Math.abs(c.v) > 1) return '';
    if (inDeliveryBay(c) && canSell(p, c)) return 'sell';
    if (p.job?.car === c.id && close(c, p.job.goal, 10))
      return p.job.courier && !p.job.loaded ? 'loadFood' : 'finish';
    if (close(c, garage(p), 9) && !c.loan && !c.passenger) return 'park';
    return 'exit';
  }
  const house = houseAt(p.x, p.z, 2.8);
  if (
    house &&
    (p.floor === 'G' || p.floor === 'H0') &&
    Math.abs(p.x - house.x - doorX) < 1.7 &&
    Math.abs(p.z - house.z - 7) < 2.8
  )
    return p.floor === 'H0' ? 'leaveHouse' : 'enterHouse';
  if (isIndoors(p)) return '';
  if (inside(p) && close(p, counter, 5)) return 'order';
  if (close(p, armory, 5)) return 'armory';
  if (barAt(p)) return p.z < barFront ? 'bar' : 'barMenu';
  if (close(p, { x: -128, z: -18 }, 3) && !w.doors) return 'open';
  const nearbyCar = nearest(w, p);
  if (nearbyCar) return theft(nearbyCar) ? 'steal' : 'enter';
  if (atDealer(p) && dealerOpen(w.hour)) return 'dealer';
  if (close(p, garage(p), 5)) return 'shop';
  return '';
}
export function atDealer(p) {
  return p.floor === 'G' && Math.abs(p.x - dealer.x) < 31 && p.z > 24 && p.z < 46;
}
export function garage(p) {
  let h = home(p.lot);
  return { x: h.x + 13, z: h.z };
}
const free = (w, c, x, z) => !w.cars.some((o) => o.id !== c.id && vehiclesTouch(c, o, x, z));
function dismount(w, p, c) {
  if (c.floor !== 'G' && c.floor !== 'R') return 'unsafe';
  const riding = c.passenger === p.id;
  for (const side of riding ? [-1, 1] : [1, -1]) {
    let x = c.x - Math.sin(c.a) * 2.4 * side,
      z = c.z + Math.cos(c.a) * 2.4 * side;
    if (clearStep(w, c, x, z, walkers(w))) {
      Object.assign(p, pose(x, z, c.a));
      if (riding) {
        releaseSeat(c);
        return 'ok';
      }
      if (gearLimits(c) || c.type === 'moto') resetHandling(c);
      delete c.driver;
      c.v = 0;
      return 'ok';
    }
  }
  return 'unsafe';
}
function credit(p, id, value) {
  if (Object.hasOwn(p.receipts, id)) return false;
  p.receipts[id] = value;
  p.cash += value;
  return true;
}
function remove(w, c) {
  w.cars.splice(w.cars.indexOf(c), 1);
  const rider = c.passenger && w.players[c.passenger];
  if (rider) {
    releaseSeat(c);
    if (c.floor !== 'G' || !placeWalker(w, rider, c)) {
      const h = home(rider.lot);
      placeWalker(w, rider, pose(h.x + 7, h.z + 15.5));
    }
  }
}
function spawn(w, p, type, loan) {
  for (let i = 0; i < 12; i++) {
    // Queue pickups back from the first one, clear of oncoming traffic.
    let pos = loan ? { x: -113 - i * 6, z: -5.6 } : garage(p);
    let c = vehicle('v' + ++w.serial, type, pos.x, pos.z, loan ? 0 : PI / 2);
    if (!free(w, c, c.x, c.z) || contact(c, walkers(w))) continue;
    if (loan) c.loan = p.id;
    else c.owner = p.id;
    w.cars.push(c);
    return c;
  }
}
function returnHome(w, p) {
  let fine = 0;
  if (p.pursuit || p.wanted > 0) {
    endPursuit(w, p);
    fine = Math.min(150, p.cash);
    p.cash -= fine;
    p.wanted = 0;
  }
  const c = occupiedCar(w, p);
  if (c?.passenger === p.id) releaseSeat(c);
  else if (c) {
    if (gearLimits(c) || c.type === 'moto') resetHandling(c);
    delete c.driver;
    c.v = 0;
  }
  p.drone = null;
  delete p.fall;
  cancel(w, p);
  const h = home(p.lot);
  placeWalker(w, p, pose(h.x + 7, h.z + 15.5));
  return fine;
}

export function command(w, p, key) {
  if (!p.online || p.fall || typeof key !== 'string') return '';
  if (occupiedCar(w, p)?.sinking) return '';
  if (key === 'use') key = action(w, p);
  if (!key) return '';
  if (key === 'recall') {
    p.drone = null;
    return 'ok';
  }
  if (p.drone) return 'recall';
  if (key === 'reset') {
    returnHome(w, p);
    return 'ok';
  }
  let c = occupiedCar(w, p);
  if (c?.passenger === p.id) {
    if (key === 'exit' && action(w, p) === 'exit') {
      const result = dismount(w, p, c);
      if (result !== 'ok') delete c.stopRequested;
      return result;
    } else if (key === 'requestStop' || key === 'cancelStop') {
      if (key === 'requestStop') c.stopRequested = true;
      else delete c.stopRequested;
      return 'ok';
    } else return 'riding';
  }
  if (key === 'ride') {
    const car = availableSeat(w, p);
    if (!car) return 'busy';
    car.passenger = p.id;
    syncPose(p, car);
    return 'ok';
  }
  if (key === 'enterHouse' || key === 'leaveHouse') {
    if (action(w, p) !== key) return 'busy';
    const house = houseAt(p.x, p.z, 2.8);
    const entering = key === 'enterHouse';
    const target = pose(house.x + doorX, house.z + (entering ? 5.3 : 9.3), entering ? -PI / 2 : PI / 2);
    return placeWalker(w, p, target, 1) ? 'ok' : 'busy';
  }
  if (
    key === 'drone' &&
    !c &&
    !isIndoors(p) &&
    !inside(p) &&
    !(barAt(p) && p.z >= barFront) &&
    !hills(p.x, p.z)
  ) {
    p.drone = { ...pose(p.x, p.z, p.a), y: p.y + 5 };
    return 'ok';
  }
  if (key === 'open' && action(w, p) === 'open') {
    w.doors = true;
    return 'ok';
  }
  if (['order', 'dealer', 'armory', 'barMenu'].includes(key) && action(w, p) === key) return key;
  if (key === 'bar' || key === 'leaveBar') {
    const entering = key === 'bar';
    const venue = barAt(p);
    if (!venue || action(w, p) !== (entering ? 'bar' : 'barMenu')) return 'busy';
    // Use the usual pedestrian checks so simultaneous arrivals never overlap.
    const target = pose(venue.x, entering ? 32.5 : 21.5, entering ? PI / 2 : -PI / 2);
    if (!placeWalker(w, p, target, 4)) return 'busy';
    return entering ? 'bar' : 'ok';
  }
  if (key === 'drink' && action(w, p) === 'barMenu') {
    p.toastUntil = w.tick + 180;
    return 'cheers';
  }
  if (key.startsWith('buy-') && !c && atDealer(p)) {
    if (!dealerOpen(w.hour)) return 'dealerClosed';
    const [type, paint, ...extra] = key.slice(4).split('-');
    if (extra.length || (paint !== undefined && (type !== 'model3' || !Object.hasOwn(sedanColors, paint))))
      return 'busy';
    if (!Object.hasOwn(catalog, type)) return 'busy';
    if (p.cash < catalog[type]) return 'poor';
    for (const shift of [0, -8, 8, -16, 16, -24, 24]) {
      const car = vehicle('v' + (w.serial + 1), type, dealer.x + shift, 19, -PI / 2);
      if (
        !free(w, car, car.x, car.z) ||
        blockedGround(car) ||
        contact(car, walkers(w)) ||
        roadsideHits(w, car).length
      )
        continue;
      w.serial++;
      car.owner = p.id;
      if (type === 'car') car.sedan = true;
      if (type === 'model3') car.paint = paint ?? 'white';
      w.cars.push(car);
      p.cash -= catalog[type];
      p.purchase = car.id;
      return 'purchased';
    }
    return 'busy';
  }
  if ((key === 'enter' || key === 'steal') && !c) {
    c = nearest(w, p);
    if (!c) return 'busy';
    if (theft(c)) {
      c.stolen = p.id;
      // Respond at the showroom entrance so the patrol can follow onto the street.
      report(w, p, c.exhibit ? { ...dealer, y: 0, z: 22 } : c);
      delete c.exhibit;
    }
    c.ai = false;
    c.braking = false;
    c.driver = p.id;
    c.stored = false;
    c.v = 0;
    sync(p, c);
    return 'ok';
  }
  if (key === 'cancel' && (!c?.loan || Math.abs(c.v) < 1)) {
    if (c?.loan && dismount(w, p, c) !== 'ok') return 'unsafe';
    cancel(w, p);
    return 'ok';
  }
  if (types.includes(key) && !c && !p.job && action(w, p) === 'order') {
    let v = spawn(w, p, key, true);
    if (!v) return 'busy';
    p.job = { id: 'd' + ++w.serial, kind: 'delivery', car: v.id, goal: { x: v.x, z: v.z }, reward: 600 };
    return 'pickup';
  }
  if (key === 'exit' && c && Math.abs(c.v) < 1) return dismount(w, p, c);
  if (key === 'slow' || key === 'fast') {
    if (!c || !gearLimits(c)) return '';
    c.fast = key === 'fast';
    return key;
  }
  if (key === 'shop' && !c && close(p, garage(p), 5)) return 'shop';
  if (prices[key] && typeof prices[key] === 'number' && !c && close(p, garage(p), 5)) {
    if (p.cash < prices[key]) return 'poor';
    if (['car', 'tesla', 'cybertruck'].includes(key)) {
      if (!spawn(w, p, key, false)) return 'busy';
    } else {
      if (p.owned.includes(key)) return 'busy';
      p.owned.push(key);
    }
    p.cash -= prices[key];
    return 'ok';
  }
  if (key === 'handoff') {
    const car = handoffCar(w, p, c);
    if (!car || !credit(p, p.offer.id, p.offer.price)) return 'busy';
    remove(w, car);
    p.offer = null;
    p.v = 0;
    return 'paid';
  }
  if (!c || Math.abs(c.v) > 1) return 'stop';
  if (key === 'park' && close(c, garage(p), 9) && !c.loan && !c.passenger) {
    let g = garage(p);
    const parked = { ...c, ...pose(g.x, g.z, PI / 2) };
    if (!free(w, parked, g.x, g.z) || contact(parked, walkers(w))) return 'busy';
    if (dismount(w, p, c) !== 'ok') return 'unsafe';
    Object.assign(c, pose(g.x, g.z, PI / 2), { stored: true, owner: p.id });
    return 'park';
  }
  if (key === 'repair') {
    if (p.cash < 100) return 'poor';
    p.cash -= 100;
    c.damage = 0;
    delete c.dents;
    delete c.impact;
    return 'ok';
  }
  if (key === 'sell' && canSell(p, c)) {
    if (p.offer) return 'offer';
    p.offer = {
      id: 's' + ++w.serial,
      car: c.id,
      price: Math.round(
        (c.type === 'cybertruck'
          ? 7200
          : c.type === 'model3'
            ? 5400
            : c.type === 'tesla'
              ? 5850
              : c.type === 'sport'
                ? 4800
                : 1850) *
          (1 - c.damage * 0.75),
      ),
    };
    return 'offer';
  }
  if (key === 'no') {
    p.offer = null;
    return 'ok';
  }
  if (key === 'yes' && p.offer?.car === c.id) {
    p.offer.accepted = true;
    return 'buyer';
  }
  if (key === 'courier' && !p.job && !p.offer && canDeliver(c) && !c.loan) {
    p.job = { id: 'd' + ++w.serial, kind: 'delivery', car: c.id, courier: true, goal: takeaway, reward: 600 };
    return 'collectFood';
  }
  if (key === 'loadFood' && action(w, p) === 'loadFood' && canDeliver(c)) {
    p.job.loaded = true;
    p.job.goal = drop;
    return 'delivery';
  }
  if (key === 'taxi' && c.type !== 'taxi') return 'taxiOnly';
  if (!p.job && !p.offer && ['race', 'taxi', 'heist'].includes(key) && !c.loan) {
    let race = key === 'race';
    p.job = {
      kind: key,
      id: 'j' + ++w.serial,
      car: c.id,
      goal: race ? start : key === 'taxi' ? office : buyer,
      reward: race ? 4200 : key === 'taxi' ? 500 : 1300,
    };
    if (key === 'heist') p.wanted = 50;
    return 'ok';
  }
  if (key === 'finish' && p.job?.car === c.id && action(w, p) === 'finish') {
    let j = p.job;
    if (j.kind === 'race' && (!j.stage || j.stage < 4)) return 'race';
    if (j.kind === 'taxi' && c.type !== 'taxi') return 'taxiOnly';
    if (j.kind === 'delivery' && !j.loaded) return 'pickup';
    if (!credit(p, j.id, j.reward)) return 'busy';
    if (c.loan) remove(w, c);
    p.job = null;
    p.v = 0;
    return 'paid';
  }
  return 'busy';
}
function syncPose(p, c) {
  for (let k of ['x', 'y', 'z', 'a', 'v', 'floor']) p[k] = c[k];
}
function syncPassengers(w) {
  for (const c of w.cars) if (c.passenger) syncPose(w.players[c.passenger], c);
}
function sync(p, c) {
  syncPose(p, c);
  if (p.job?.kind === 'delivery' && !p.job.courier && p.job.car === c.id) {
    p.job.goal = drop;
    p.job.loaded = true;
  }
}
// Refine the last substep so the gap at impact is independent of speed.
function stopAtContact(c, x, z, blocked) {
  let lo = 0,
    hi = 1;
  for (let k = 0; k < 8; k++) {
    const t = (lo + hi) / 2;
    if (blocked(c.x + (x - c.x) * t, c.z + (z - c.z) * t)) hi = t;
    else lo = t;
  }
  c.x += (x - c.x) * lo;
  c.z += (z - c.z) * lo;
  const surface = floor(c, c.x, c.z, c.type !== 'bike');
  if (surface) {
    c.y = surface.y;
    c.floor = surface.id;
  }
}

const openWater = (x, z) => river(x, z) && !bridge(x, z);

// Return the same vehicle and occupants to an unoccupied stretch of bank.
// A crossing or a tree may be directly behind the point of entry.
function tow(w, c) {
  const origin = c.sinking || c;
  const first = origin.x < (bank(origin.z, -1) + bank(origin.z, 1)) / 2 ? -1 : 1;
  const people = walkers(w);
  for (let i = 0; i < 120; i++) {
    const z = origin.z + Math.ceil(i / 2) * (i % 2 ? 4 : -4);
    if (Math.abs(z) > riverEnd || bridge(0, z) || bridge(0, z - 4) || bridge(0, z + 4)) continue;
    for (const side of [first, -first]) {
      const x = bank(z, side) + side * 4.3;
      const q = { ...c, ...pose(x, z, side > 0 ? PI / 2 : -PI / 2) };
      if (blockedGround(q) || roadsideHits(w, q).length || !free(w, q, x, z) || contact(q, people)) continue;
      Object.assign(c, q, { pitch: 0, heave: 0, braking: false });
      delete c.sinking;
      delete c.wheelsUp;
      resetHandling(c);
      if (w.players[c.driver]) sync(w.players[c.driver], c);
      return;
    }
  }
}
function plunge(w, c, p, step) {
  const fall = c.sinking;
  fall.time += step;
  const t = fall.time;
  // Ballistic descent followed by rapid loss of momentum on contact.
  const drift = Math.min(t, 0.77) + 0.23 * (1 - Math.exp(-5 * Math.max(0, t - 0.77)));
  const x = fall.x + fall.dx * drift,
    z = fall.z + fall.dz * drift;
  if (openWater(x, z)) {
    c.x = x;
    c.z = z;
  }
  if (t >= 0.7 && !fall.entry) {
    const scale = 1.6 / Math.hypot(fall.dx, fall.dz);
    const x = c.x + fall.dx * scale,
      z = c.z + fall.dz * scale;
    fall.entry = openWater(x, z) ? { x, z } : { x: c.x, z: c.z };
  }
  const level = waterLevel(c.x, c.z);
  const submerged = Math.max(0, t - 0.77);
  c.y = Math.max(
    fall.y - 4.905 * t * t,
    level - 1.05 * submerged - 0.18 * Math.sin(9 * submerged) * Math.exp(-3 * submerged),
  );
  c.pitch = -fall.end * Math.min(0.55, t * 0.56);
  if (t >= 3.2) tow(w, c);
  sync(p, c);
}

export function move(w, p, input, step = dt, people = walkers(w)) {
  if (p.fall) return;
  const c = occupiedCar(w, p);
  if (c?.passenger === p.id) return;
  if (c?.sinking) return plunge(w, c, p, step);
  const q = p.drone || c || p;
  let throttle = clamp(+input.go || 0, -1, 1),
    turn = clamp(+input.turn || 0, -1, 1);
  if (!c) {
    q.a += turn * step * 2.2 + clamp(+input.yaw || 0, -1, 1);
    q.v = throttle * (p.drone ? 32 : input.run ? 6.4 : 2.5);
    let side = clamp(+input.side || 0, -1, 1) * step * (p.drone ? 22 : 3);
    let x = q.x + Math.cos(q.a) * q.v * step - Math.sin(q.a) * side,
      z = q.z + Math.sin(q.a) * q.v * step + Math.cos(q.a) * side;
    if (p.drone) {
      let y = clamp(q.y + clamp(+input.lift || 0, -1, 1) * step * 16, height(x, z) + 2, height(x, z) + 200);
      if (
        Math.max(Math.abs(x), Math.abs(z)) < 4990 &&
        !buildings.some((b) => Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2 && y < b.y + b.h) &&
        !nearbyDeck(x, z, y)
      )
        Object.assign(q, { x, z, y });
    } else {
      const ox = q.x,
        oz = q.z;
      walk(w, p, x - ox, z - oz, people);
      p.v = Math.hypot(q.x - ox, q.z - oz) / step;
    }
    return;
  }
  const bike = c.type === 'bike';
  const gears = gearLimits(c);
  const heading = c.a;
  let travel, surface;
  let grip = 1 - w.rain * 0.27,
    braking = input.brake || throttle * c.v < 0;
  c.braking = !!braking;
  let slope =
    (height(c.x + Math.cos(c.a), c.z + Math.sin(c.a)) - height(c.x - Math.cos(c.a), c.z - Math.sin(c.a))) / 2;
  if (c.floor !== 'G') {
    surface = nearby(c.x, c.z).find((p) => p.id === c.floor);
    if (surface) {
      const behind = point(surface.p, surface.s - 1),
        ahead = point(surface.p, surface.s + 1);
      slope = ((ahead.y - behind.y) * Math.cos(c.a - ahead.a)) / 2;
    }
  }
  if (gears) {
    if (c.wheelsUp === undefined) suspension(c, step);
    travel = driveCar(
      c,
      throttle,
      turn,
      braking,
      clamp(+input.lift || 0, -1, 1),
      grip,
      slope,
      gears,
      surface,
      step,
    );
  } else {
    const oldV = c.v;
    let a = braking
      ? -Math.sign(c.v) * (bike ? 7 : 16) * grip
      : throttle * (bike ? 3 : 10) * (1 - 0.55 * c.damage) * grip;
    if (Math.abs(c.v) > 0.4 && !braking) a -= 9.81 * slope;
    c.v += a * step;
    if (braking && Math.abs(c.v) < 0.62) c.v = 0;
    c.v *= Math.exp(-step * (throttle ? 0.028 : 0.24));
    c.v = clamp(c.v, bike ? 0 : -9, bike ? 12 : 48);
    c.pitch = !bike
      ? Math.atan(slope)
      : (c.pitch || 0) * 0.75 + clamp(slope + (c.v - oldV) * 0.076, -0.27, 0.27) * 0.25;
    c.steer = (c.steer || 0) * 0.77 + turn * 0.23;
    let omega =
      c.steer * Math.min(1.65, Math.abs(c.v) * 0.23, (15 * grip) / (Math.abs(c.v) || 1)) * Math.sign(c.v);
    c.a += omega * step;
    c.lean = (omega * c.v) / 15;
    travel = c.a;
  }
  let n = Math.max(1, Math.ceil(Math.abs(c.v * step) / 0.5));
  for (let i = 0; i < n; i++) {
    let x = c.x + (Math.cos(travel) * c.v * step) / n,
      z = c.z + (Math.sin(travel) * c.v * step) / n;
    let f = floor(c, x, z, !bike);
    if (gears && surface && rebound(c, f?.id === surface.id ? f : surface, x, z, w.tick)) break;
    if (!f && gears && c.floor === 'G' && openWater(x, z)) {
      const end = c.v < 0 ? -1 : 1;
      const speed = end * clamp(Math.abs(c.v), 3.8, 24);
      c.sinking = { x, z, y: c.y, dx: speed * Math.cos(travel), dz: speed * Math.sin(travel), end, time: 0 };
      c.v = c.heave = 0;
      c.damage = clamp(c.damage + impactDamage(c, 0.45), 0, 1);
      resetHandling(c);
      return plunge(w, c, p, step / n);
    }
    if (f) {
      const hits = roadsideHits(w, c, x, z, f.id);
      if (hits.length) {
        // Stop at the contact point, not half a metre short of the pole.
        if (!i && roadsideHits(w, c).length) c.a = heading;
        else stopAtContact(c, x, z, (u, v) => roadsideHits(w, c, u, v, f.id).length);
        const speed = c.v;
        strike(w, c, hits);
        if (hits.every((o) => (o.kind === 'bridge' || o.kind === 'riverfront') && w.broken[o.id]))
          c.v = speed * 0.6;
        break;
      }
    }
    const blocked = (u, v) =>
      (f.id === 'G' && blockedGround(c, u, v)) ||
      w.cars.some((o) => o !== c && vehicleBlocks(c, o, u, v, f.y, i ? c.a : heading));
    if (!f || blocked(x, z)) {
      if (f && !blocked(c.x, c.z)) stopAtContact(c, x, z, blocked);
      else if (!i) c.a = heading;
      if (Math.abs(c.v) >= 6) c.damage = clamp(c.damage + impactDamage(c, Math.abs(c.v) / 210), 0, 1);
      c.v = 0;
      break;
    }
    const next = { ...c, x, z, y: f.y };
    if (contact(next, people)) {
      for (const hit of people) {
        if (hit.fall || !touchesCar(next, hit.x, hit.y, hit.z)) continue;
        knockDown(w, c, hit, people);
        // Only the responsible driver's impact can start a pursuit.
        if (hit.fall && !bike && Math.abs(c.v) >= fatalSpeed) {
          hit.fall.fatal = true;
          report(w, p, hit, true);
        }
      }
      if (!i) c.a = heading;
      c.v = 0;
      break;
    }
    Object.assign(c, { x, z, y: f.y, floor: f.id });
  }
  if (gears) {
    if (!c.v) resetHandling(c);
    suspension(c, step);
  } else if (!bike) balanceMotorcycle(c, throttle, braking, step);
  sync(p, c);
  if (p.job?.kind === 'race' && p.job.car === c.id && close(c, p.job.goal, 34)) {
    let j = p.job;
    if (!j.stage || j.stage < 4) {
      j.stage = (j.stage || 0) + 1;
      j.goal = [start, { x: 0, z: 3900 }, { x: -3900, z: 0 }, { x: 0, z: -3900 }, start][j.stage];
    }
  }
}

const nearbyDeck = (x, z, y) => nearby(x, z).some((t) => Math.abs(y - t.y) < 1.4);

// The two circuits share the central boulevard. Each right turn follows
// a quarter circle tangent to both straight lane segments.
const southStops = [
  [-597, 3],
  [597, 3],
  [597, 197],
  [-597, 197],
];
const northStops = [
  [-597, -197],
  [597, -197],
  [597, -1.85],
  [-597, -1.85],
];
const bendRadius = 8;
function streetMove(c, dx, dz) {
  const index = c.next ?? 1;
  const [tx, tz] = (c.north ? northStops : southStops)[index];
  const remaining = (tx - c.x) * dx + (tz - c.z) * dz;
  const radius = c.arc?.radius ?? Math.min(bendRadius, Math.max(0, remaining));
  const straight = c.arc ? 0 : Math.max(0, remaining - radius);
  // Reduce speed smoothly before entering the bend.
  c.v = Math.min(c.v, Math.sqrt(25 + 7 * Math.max(0, straight - c.v * dt)));
  const travel = c.v * dt;
  if (!c.arc && travel < straight) {
    const x = c.x + dx * travel,
      z = c.z + dz * travel;
    return { x, z, y: height(x, z) };
  }
  const arc = c.arc ?? { radius, x: tx - (dx + dz) * radius, z: tz + (dx - dz) * radius };
  const target = (index * PI) / 2 || TAU;
  const a = Math.min(target, c.a + (travel - straight) / Math.max(0.001, radius));
  const x = arc.x + Math.sin(a) * radius,
    z = arc.z - Math.cos(a) * radius;
  return {
    x,
    z,
    y: height(x, z),
    a: a % TAU,
    arc: a === target ? undefined : arc,
    next: a === target ? (index + 1) % 4 : index,
  };
}

function traffic(w, c, people) {
  const previousSpeed = c.v;
  const dx = Math.cos(c.a),
    dz = Math.sin(c.a);
  let gap = Infinity;
  for (let b of w.cars) {
    if (c === b || Math.abs(c.y - b.y) > 2) continue;
    const x = b.x - c.x,
      z = b.z - c.z,
      f = x * dx + z * dz;
    // Only brake for traffic that projects into this lane. At 24 m/s
    // anything beyond 26 m is outside the following-speed calculation.
    if (f <= 0 || f > 26) continue;
    const angle = b.a - c.a;
    const lane =
      halfWidth(c) + halfWidth(b) * Math.abs(Math.cos(angle)) + halfLength(b) * Math.abs(Math.sin(angle));
    if (Math.abs(x * dz - z * dx) < lane - 1e-8) gap = Math.min(gap, f);
  }
  if (!c.loop && !c.arc && (Math.abs(dx) > 0.999 || Math.abs(dz) > 0.999)) {
    const east = Math.abs(dx) > 0.999;
    for (const { x, z, group } of junctions) {
      if (Math.abs(east ? z - c.z : x - c.x) >= 8) continue;
      const untilStop = (x - c.x) * dx + (z - c.z) * dz - stopLine - 3;
      if (untilStop < 0 || untilStop > 60) continue;
      const color = signalColor(w.tick, group, east);
      if (color === 'red' || (color === 'amber' && untilStop >= (c.v * c.v) / 12))
        gap = Math.min(gap, untilStop + 6);
    }
  }
  const desired = Math.min(
    c.stopRequested ? Math.max(0, c.v - dt * 5) : Infinity,
    c.loop ? 24 : 12,
    c.v + dt * 3,
    gap < 6.09 ? 0 : (gap - 6) * 1.2,
  );
  c.v = yieldingSpeed(c, people, desired, dt, w.rain);
  let next;
  if (c.loop) {
    const s = c.s + dt * c.v;
    const deck = c.loop === 'I' ? inner : outer;
    next = { ...point(deck, s), s, pitch: Math.atan2(point(deck, s + 2).y - point(deck, s - 2).y, 4) };
  } else if (c.turnTo !== undefined) {
    // Finish a pivot saved by the previous version.
    const a = Math.min(c.turnTo, c.a + dt * 2);
    next = { a: a % TAU, turnTo: a === c.turnTo ? undefined : c.turnTo };
    c.v = 0;
  } else next = streetMove(c, dx, dz);
  c.braking = c.v < previousSpeed || c.v === 0;
  if (!c.loop) {
    const hits = roadsideHits(w, { ...c, ...next });
    if (hits.length) {
      strike(w, c, hits);
      return;
    }
  }
  const proposed = { ...c, ...next };
  if (w.cars.some((o) => o !== c && vehiclesTouch(proposed, o))) {
    c.v = 0;
    c.braking = true;
    return;
  }
  const hit = contact(proposed, people);
  if (hit) {
    knockDown(w, c, hit, people);
    c.braking = true;
    c.v = 0;
    return;
  }
  Object.assign(c, next);
}

// The pedestrian route turns out to meet the zebra on the side street,
// then follows the setback behind the parking bays. Keep a passing lane.
function footway(x, id, direction) {
  const side = id % 2 ? 1 : -1;
  const crossing = clamp((16 - Math.abs(x + 200)) / 7, 0, 1);
  const offset = side > 0 ? bayOffset(x) : 0;
  return side * (9.52 + 2.58 * crossing + offset) + direction * 0.45;
}

function initialCrowd() {
  return Array.from({ length: 16 }, (_, id) => {
    if (!id) return { ...pose(-128, -30, PI / 2), id };
    const x = -276 + id * 10.5;
    const east = id % 4 < 2;
    return { ...pose(x, footway(x, id, east ? 1 : -1), east ? 0 : PI), id };
  });
}

function stroll(w, p, people) {
  if (p.fall || p.route === 'bar') return;
  if (p.id === 0) {
    const x = -128 + Math.sin(w.tick * dt * 1.04);
    walk(w, p, clamp(x - p.x, -dt, dt), 0, people);
    return;
  }
  if (p.route) {
    const quay = p.route === 'quay';
    const stride = (1.18 + (p.id % 4) * 0.16) * dt;
    const axis = quay ? p.z : p.x;
    const direction = (quay ? Math.sin(p.a) : Math.cos(p.a)) > 0 ? 1 : -1;
    const lane = (quay ? bank(p.z, p.x) + Math.sign(p.x) * 4 : Math.sign(p.z) * 14) + direction * 0.56;
    const side = clamp(lane - (quay ? p.x : p.z), -stride, stride);
    const advance = direction * stride;
    const ok = walk(w, p, quay ? side : advance, quay ? advance : side, people);
    p.v = ok ? stride / dt : 0;
    if (!ok || (direction > 0 ? axis >= (quay ? 181 : 375) : axis <= (quay ? 19 : 219)))
      p.a = (p.a + PI) % TAU;
    return;
  }
  const east = p.a === 0;
  const direction = east ? 1 : -1;
  const speed = p.id % 3 ? 1.4 : 2.6;
  const stride = speed * dt;
  const target = footway(p.x + direction * stride, p.id, direction);
  const dx = direction * stride,
    dz = clamp(target - p.z, -stride, stride);
  const scale = stride / Math.hypot(dx, dz);
  const beforeX = p.x,
    beforeZ = p.z;
  if (!walk(w, p, dx * scale, dz * scale, people)) {
    // Pass on the right where space permits, otherwise wait.
    const offset = direction * stride;
    if (Math.abs(p.z + offset - target) < 1.15) walk(w, p, 0, offset, people);
  }
  p.v = Math.hypot(p.x - beforeX, p.z - beforeZ) / dt;
  if (east ? p.x >= -106 : p.x <= -276) p.a = east ? PI : 0;
}

function recoverWalkers(w, people) {
  let changed = false;
  for (const p of people) {
    if (!p.fall) continue;
    const age = w.tick - p.fall.tick;
    if (!p.fall.fatal) {
      if (age >= fallTicks) delete p.fall;
      continue;
    }
    if (age < respawnTicks) continue;
    if (w.players[p.id] === p) {
      const h = home(p.lot);
      if (placeWalker(w, p, pose(h.x + 7, h.z + 15.5))) delete p.fall;
    } else {
      // Remove the victim after the fall animation. A new pedestrian
      // can join that walking route later, away from the incident.
      w.people.splice(w.people.indexOf(p), 1);
      changed = true;
      const quay = p.route === 'quay';
      const origin =
        p.route === 'bar'
          ? pose(p.x, p.z, p.a)
          : p.route
            ? pose(
                quay ? bank(19, p.x) + Math.sign(p.x) * 4 : 218,
                quay ? 19 : Math.sign(p.z) * 14,
                quay ? PI / 2 : 0,
              )
            : initialCrowd()[p.id] || pose(-276, -10);
      (w.replacements ??= []).push({ at: w.tick + 750, person: { ...origin, id: p.id, route: p.route } });
    }
  }
  if (w.replacements?.length)
    w.replacements = w.replacements.filter(({ at, person }) => {
      if (at > w.tick || !placeWalker(w, person, person)) return true;
      w.people.push(person);
      changed = true;
      return false;
    });
  return changed ? walkers(w) : people;
}

export function step(w, inputs = {}) {
  w.tick++;
  const wasOpen = dealerOpen(w.hour);
  w.hour = (w.hour + (24 * dt) / (60 * w.day)) % 24;
  if (dealerOpen(w.hour) && (!wasOpen || (w.awaitingStock && w.tick % 150 === 0))) restock(w);
  let weather =
    w.weather === 'auto' ? ['clear', 'cloud', 'rain', 'fog'][Math.floor(w.tick / 3600) % 4] : w.weather;
  for (let k of ['rain', 'cloud', 'fog'])
    w[k] += ((weather === k || (k === 'cloud' && weather === 'rain') ? 1 : 0) - w[k]) * 0.004;
  w.red = signalColor(w.tick, 0, true) === 'red';
  const people = recoverWalkers(w, walkers(w));
  for (let p of Object.values(w.players))
    if (p.online) {
      move(w, p, inputs[p.id] || {}, dt, people);
      p.wanted = Math.max(0, p.wanted - dt);
      if (p.owned.includes('shop') && w.tick % 1800 === 0) p.cash += 80;
    }
  for (const p of w.people) stroll(w, p, people);
  for (let c of w.cars) if (c.ai && !c.police) traffic(w, c, people);
  // Copy the final pose after both player input and NPC traffic, independent of join order.
  syncPassengers(w);
  for (const p of Object.values(w.players)) {
    if (p.online && p.pursuit && updatePursuit(w, p, dt, people)) {
      const fine = returnHome(w, p);
      p.arrest = { at: w.tick, fine };
    }
  }
}
