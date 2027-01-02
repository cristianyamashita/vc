import { pitAt } from './garage-pits.js';
import { fit, rememberNeon } from './workshop.js';
import { takeSignature } from './signature.js';
import { boatOf, boatAction, boatCommand, steerBoat, detachBoat, discover } from './harbor.js';
import { rescue, updateRescues } from './rescue.js';
import { travelHeading } from './motion.js';
import { abandon, eventAction, eventCommand, updateEvents } from './events.js';
import { caring, kneeling } from './medic.js';
import { housing, propertyAt } from './properties.js';
import { atTeller, inBank, investCommand, updateInvest } from './invest.js';
import { burn, canRefuel, fuelCommand, isEmpty, needsHelp, stationCommand, usesFuel } from './fuel.js';
import { atCounter, dayTicks as playDay, estateCommand, garage, mainHome, newEstate, restoreEstate, updateEstate, vacate } from './estate.js';
import { outside } from './shore.js';
import { lifts, liftRide, cabinAt, stationAt, snowGear, runs } from './yuki.js';
import { atBlackMarket, blocked as furnished, doorOf, floorY, onFlight, visitPose, entranceAt, visit, visitAction, visitKeys } from './addresses.js';
import { inMall, inShaft, landing, skyAction, takeSkyLift } from './sky-tower.js';
import { elevatorRide, garageKey, rideElevator, rideKey, rideToGarage, takeElevator } from './elevators.js';
import { grabCash, onDutyNow, openTruck, richest, standGuard, updateArmored } from './armored.js';
import { missions, remainingSeconds, missionHours, advanceMission } from './missions.js';
import {
  fleet, parseWrap, rentalExtras, speedway, tuning, inPaddock, timeLap, parseNeon,
} from './speedway.js';
import { weapons, fire, shotFrom, windowShot, holster, pocket, victim, rob, returnFire, inSight, mostSpare, reload, reloading, roundsOf, wheelChoices, windowChoices } from './weapons.js';
import { leanOut } from './drive-by.js';
import { flee } from './alarm.js';
import { brawling, updateBrawls } from './brawl.js';
import { blows, stanceOf } from './blows.js';
import { clearScene, detain, handOver, inCustody, onDuty, release, restoreOfficers, returnToCar, updateCustody } from './officers.js';
import { acquit, charge, chargeDeaths, holdToAccount, hospitalFee, payBill, present, sentence, stationFee } from './billing.js';
import { habit, homeward } from './habits.js';
import { deskAt, laneAt } from './clubs.js';
import { armsFor, beginTraining, endTraining, seriesOn, standAt, trainingOf, updateTraining } from './training.js';
import { carried, leaveRide, rideAction, rideCommand, snackPrice, snacks, stallAt, strolls, updateRides, visitors } from './pier.js';
import { driverOf, pullOut } from './drivers.js';
import { alleys, atDoor, barInside, barOutside, guests, menus, noCars, walkers as alleyWalkers } from './bar-quarter.js';
import { inPark } from './skatepark.js';
import { bedding, gestureOf, gestures, onBench, seatNear, startGesture, stopGesture, updateGestures } from './gestures.js';
import { tuneHifi } from './hifi.js';
import { inLeaf, leafNear, seatsIn, toggleLeaf } from './places.js';
import { atDesk, checkout, hotelCommand, newHotel, noon } from './hotel.js';
import { cellAt, toggleCell } from './prison.js';
import { updatePrison } from './prison-life.js';
import { updateTenants } from './tenants.js';
import { guestCommand, guestStep, personNear, restoreGuests, updateGuests } from './guests.js';
import { airborne, canLeap, leap, settle, updateJumps, vaultRail } from './footing.js';
import { garments, restoreClothes, buyRedJacket, buyClothes } from './clothing.js';
import { hairSettings, shapeLook, styleHair } from './barber.js';
import { partnerOrder, restorePartners, servePartner } from './partner.js';
import { flightFields, fieldsFor, fieldById, standOf, branches, carRent } from './airfields.js';
import {
  aboard,
  aircraftTypes,
  atStand,
  atVisitorBay,
  availableAircraft,
  availableFlight,
  flyAircraft,
  flyTicket,
  taxiToApron,
  ticketPrice,
  teleportAircraft,
  nearOffice,
  parked,
  pendingFlight,
  setAutopilot,
  visitorField,
  reserved,
} from './aviation.js';
import { districtAt, districts, roadWidth } from './districts.js';
import { startTransfer, beginTransfer, updateLoad, truckingPay, winchGap } from './trucks.js';
import { hardSpeed, jolt, ricochet, shove, slide } from './ricochet.js';
import { cruise, keepRing, openRing } from './ring-traffic.js';
import { aheadOnRing, bendRadius, circuits, laneAngle, laneOf, northStops, ringLane, southStops, streetCorner } from './lanes.js';
import { bodies, vehicles } from './dispatch.js';
import { backsUp, berth, negotiate, rejoin, shifted, shiftSpeed, stationary } from './right-of-way.js';
import { burnt, busyCar, restoreUpkeep, updateUpkeep } from './upkeep.js';
import { buyUsed, intake, openMarket, returnCar, scrap, updateMarket, usedAction, usedCarAt } from './car-market.js';
import { fitGps, fullService, legalize, paintHere, updateGps } from './car-services.js';
import { bodyMass, lift, loose, loosen, overturn, returned, severeSpeed, tumble } from './tumble.js';
import { shuttle, inService, busMove, busPose, busSpeed, following, lines, nearbyBus, nextStop, stopPay } from './transit.js';
import {
  boardAction,
  checkEscape,
  equipment,
  moveSkater,
  populatePark,
  populateSkating,
  roll,
  ski,
  skateCommand,
  skaterSpawn,
  stow,
} from './skating.js';
import {
  nearbyDoor,
  inDoorway,
  isIndoors,
  balconyAction,
  furnitureAction,
  packAction,
  restPose,
  restoreStair,
} from './house-plan.js';
import { updateInquiries } from './inquiry.js';
import { bookFines, watchDriver, writeFine } from './traffic-stop.js';
import { stolenCar, spotStolenCars, report, endPursuit, standDown, updatePursuit, fatalSpeed } from './police.js';
import { createForce, footOfficers, mourn, nextShift, updateForce } from './precinct.js';
import { swimming } from './seafront.js';
import { sandUnder, sink } from './sand.js';
import { climbStep, ladderAt, ladderBy, roofUnder, startClimb, upHigh } from './roofs.js';
import {
  arcadeSteering,
  balanceMotorcycle,
  steerMotorcycle,
  barrierContact,
  driveCar,
  updateClutch,
  resetClutch,
  resetHandling,
  rebound,
  suspension,
} from './handling.js';
import {
  neighborhoodModels,
  gearLimits, isCar, isHeavy, isTruck, premiumModels,
  sportsPaints, sedanColors, vezelColors, paintOptions,
} from './drivetrain.js';
import {
  roadsideHits,
  dent,
  strike,
  impactDamage,
  blockedGround,
  bumperTouches,
  vehiclesTouch,
  vehicleBlocks,
  halfWidth,
  halfLength,
  walkers,
  radius,
  walk,
  clearStep,
  contact,
  contactAngle,
  knockDown,
  touchesCar,
  crossingTarget,
  yieldingSpeed,
  dead,
  fallLasts,
  fallTicks,
} from './contacts.js';
import { ashore } from './lake.js';
import {
  solid,
  lake,
  truckCompany,
  buildings,
  workshop,
  truckingStops,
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
  hospital,
  policeStation,
  home,
  houseAt,
  drop,
  closestYard,
  inDeliveryBay,
  inYard,
  dealer,
  dealerOpen,
  dealerReturnOffsets,
  showroom,
  armory,
  inAgency,
  inLawOffice,
  inBarberShop,
  inClothingStore,
  barAt,
  barRoom,
  takeaway,
  start,
  office,
  hills,
  inside,
  floor,
  deckUnder,
  elevated,
  groundBelow,
  depthOf,
  point,
  regional,
  inner,
  outer,
  flightBlocked,
  bank,
  waterLevel,
  riverEnd,
  river,
  bridge,
} from './world.js';
export const dt = 1 / 30,
  respawnTicks = 150,
  stationExitTicks = 72,
  types = ['car', 'moto', 'bike'],
  prices = { car: 8000, tesla: 14500, modely: 15800, cybertruck: 18000, outfit: garments.top.jacket, shop: 5000 },
  counter = { x: -128, z: -27 };
export const barPrices = { beer: 8, fries: 6, friedChicken: 12, yakitori: 9, ramen: 14, gyoza: 10, sushi: 18, burger: 11, pizza: 13 };
// From the fridge at home, for free. A beer to walk around with lasts 4 min.
export const fridgeMenu = ['sandwich', 'drinkBeer', 'carryBeer'];
const beerTicks = 7200;
export const homeFood = ['apple', 'sandwich', 'bottle', 'carriedBeer'];
export const withBeer = (w, p) => p.barItem === 'carriedBeer' && p.toastUntil > w.tick;
export const catalog = {
  car: prices.car,
  taxi: 9000,
  suv: 11800,
  vezel: 12800,
  sport: 16500,
  tesla: prices.tesla,
  model3: 13500,
  modely: prices.modely,
  cybertruck: prices.cybertruck,
  lancer: 19000,
  supra: 28000,
  gtr: 31500,
  rx7: 23000,
};
const standardResale = 1850;
// Motors pays 40% of the showroom price for ordinary models and 50% for
// the four Japanese sports cars. Common fleet vehicles trade for less.
const resaleValues = {
  car: standardResale,
  taxi: 2250,
  lancer: catalog.lancer / 2,
  supra: catalog.supra / 2,
  gtr: catalog.gtr / 2,
  rx7: catalog.rx7 / 2,
  boxTruck: 8600,
  flatbed: 10000,
  hilux: 12000,
  mustang: 18000,
  cayenne: 21000,
  bentayga: 28000,
  fordGT: 30000,
  lamborghini: 35000,
  // Collector values reflect the model's rarity, independent of top speed or paint.
  beetleBlack: 2500,
  beetleGreen: 2500,
  willys: 4200,
  pajero: 6500,
  deluxe: 8000,
  opala: 11000,
  maverick: 14500,
  eType: 25000,
  dawn: 32000,
  boss429: 38000,
  singer: 41000,
  ferrari: 45000,
  bmw507: 52000,
  zagato: 65000,
  atlantic: 85000,
};
for (const [type, price] of Object.entries(catalog)) resaleValues[type] ??= price * 0.4;
// The display floor is smaller than the order book. Keep existing resale values intact.
for (const [type, resale] of Object.entries(resaleValues)) catalog[type] ??= Math.round(resale / 0.4);

export function dealerModel(type) {
  return Object.hasOwn(neighborhoodModels, type) ? { type, mods: { turbo: true } } : { type };
}

// What it costs to replace somebody else's vehicle: what Motors would pay for it.
const replacements = { bus: 12000, moto: 1500, bike: 200, plane: 6000, trike: 4000 };
export const vehicleValue = ({ type }) => replacements[type] ?? resaleValues[type] ?? standardResale;

function saleQuote(car) {
  const base = resaleValues[car.type] ?? standardResale;
  return { base, price: Math.round(base * (1 - (car.damage ?? 0) * 0.75)) };
}
export const salePrice = (car) => saleQuote(car).price;

function restoreOffer(w, p) {
  const { offer } = p;
  if (offer.accepted && offer.goal?.streetZ == null) offer.goal = closestYard(p);
  // A damaged Beetle can legitimately sell for less than the old flat rate.
  // Remember the base so later repairs or damage never reprice the same offer.
  if (offer.base != null) return;
  const car = w.cars.find((c) => c.id === offer.car);
  if (!car) return;
  const wasGeneric =
    offer.price <= standardResale &&
    (Object.hasOwn(neighborhoodModels, car.type) ||
      Object.hasOwn(premiumModels, car.type) ||
      isTruck(car) ||
      car.type === 'suv' ||
      car.type === 'taxi');
  if (offer.accepted && !wasGeneric) return;
  const { base, price } = saleQuote(car);
  offer.base = base;
  offer.price = Math.max(offer.price, price);
}

export const canDeliver = (c) => c?.type === 'moto' && !!c.courier;
export const pose = (x, z, a = 0) => ({ x, z, a, y: height(x, z), floor: 'G', v: 0 });
export const vehicle = (id, type, x, z, a = 0) => ({ ...pose(x, z, a), id, type, damage: 0, fast: false });
const centralFleet = ['taxi', 'car', 'suv', 'sport', 'tesla', 'model3', 'cybertruck', 'moto', 'modely', 'vezel'];
export function world() {
  let cars = [];
  for (let i = 0; i < 12; i++)
    cars.push(vehicle('park' + i, ['car', 'moto', 'bike', 'sport'][i % 4], -170 + 7 * i, 12));
  for (let i = 0; i < 16; i++) {
    let c = vehicle('cab' + i, centralFleet[i % centralFleet.length], -506 + i * 68, -1.7);
    c.ai = true;
    cars.push(c);
  }
  for (let i = 0; i < 12; i++) {
    let loop = i % 2 ? inner : outer,
      s = i * 395;
    cars.push({
      ...vehicle('loop' + i, 'car', 0, 0),
      ...ringLane(loop, s),
      s,
      loop: loop.id,
      floor: loop.id,
      ai: true,
    });
  }
  const state = {
    version: VERSION,
    boats: [],
    ambulances: [],
    crews: [],
    houseInteriors: true,
    houseDoors: {},
    roomDoors: {},
    hifi: {},
    hotel: newHotel(),
    estate: newEstate(),
    elevators: {},
    tick: 0,
    hour: 16,
    day: 60,
    weather: 'auto',
    rain: 0,
    fog: 0,
    cloud: 0,
    players: {},
    aircraft: [],
    cars,
    broken: {},
    doors: false,
    serial: 0,
    people: initialCrowd(),
    gestures: {},
    jumps: {},
    training: {},
    funRides: {},
    red: false,
  };
  restoreAircraft(state);
  populate(state);
  streetParking(state);
  electricParking(state);
  cityLife(state);
  dealerParking(state);
  neighborhoodTraffic(state);
  openRing(state, vehicle, (c) => clearRing(state, c));
  populateBuses(state);
  populateSkating(state, placeWalker);
  populatePark(state, placeWalker);
  restock(state);
  truckParking(state);
  premiumParking(state);
  neighborhoodParking(state);
  openMarket(state, marketTools);
  footPatrols(state);
  neighbors(state);
  createForce(state);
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
        delete p.rest;
        if (w.elevators) delete w.elevators[p.lot];
        Object.assign(p, pose(x, z, origin.a), { y: f.y, floor: f.id });
        if (p.packOff && !isIndoors(p)) delete p.packOff;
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
      west ? 1.7 : -202.6,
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
const clearRing = (w, c) => free(w, c, c.x, c.z) && !contact(c, walkers(w));
function streetParking(w) {
  if (w.streetParking) return;
  w.streetParking = true;
  const people = walkers(w);
  for (let row = 0; row < 7; row++) {
    for (const x of [-298, -463]) {
      const c = vehicle('street' + row + x, 'car', x, (row === 0 || row === 6 ? -8.5 : -6.38) - row * 200, 0);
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
    ['modely', -305],
  ]) {
    if (placed[type]) continue;
    for (const shift of [0, -16, 16, -32, 32]) {
      const c = vehicle('ev-' + type, type, x + shift, -8.3, 0);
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
function restock(w, only) {
  const people = walkers(w);
  w.dealerStock = showroom.length;
  if (!only) w.awaitingStock = false;
  for (const { x, z, type, color } of showroom) {
    if (only && !only.includes(type)) continue;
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
function dealerParking(w) {
  // A second set is accessible even while the showroom is closed. A taken
  // or sold example stays gone on subsequent visits and on save migration.
  const parked = w.sportsParking ??= {};
  for (const [type, offset] of Object.entries({ lancer: -42, supra: -24, gtr: 27, rx7: 42 })) {
    if (parked[type]) continue;
    for (const shift of [0, -42, 48]) {
      const x = dealer.x + offset + shift;
      const c = vehicle('street-' + type, type, x, -8.4, 0);
      if (!clearParking(w, c)) continue;
      w.cars.push(c);
      parked[type] = true;
      break;
    }
  }
  // Preserve the individual colour flags in existing Model 3 saves.
  for (const [type, paints, placed, side] of [
    ['model3', sedanColors, w.sedanParking ??= {}, -1],
    ['vezel', vezelColors, w.vezelParking ??= {}, 1],
  ]) {
    for (const [i, paint] of Object.keys(paints).entries()) {
      if (placed[paint]) continue;
      for (const sign of [side, -side]) {
        const c = vehicle(type + '-' + paint, type, dealer.x + sign * (8 + i * 4), 19, -PI / 2);
        if (!clearParking(w, c)) continue;
        c.paint = paint;
        w.cars.push(c);
        placed[paint] = true;
        break;
      }
    }
  }
}

// Clear the road once the stretcher is clear. Keep just the car's identity
// and equipment while the ambulance takes its occupants to the hospital.
function recoverWrecks(w) {
  for (let i = w.cars.length - 1; i >= 0; i--) {
    const c = w.cars[i];
    // A motorcycle that lost its rider lies there until somebody picks it up.
    if (c.wreck?.dropped && c.wreck.rest && !c.wreck.sunk) {
      const y = c.floor === 'G' ? height(c.x, c.z) : c.wreck.back.y, next = { ...c, y, wreck: undefined };
      const near = (q) => q.online && !q.fall && !q.hospitalUntil && !q.drone && !occupiedCar(w, q) && dist(q, c) < 2.8 && Math.abs(q.y - y) < 1.5;
      if (c.wreck.lift || Object.values(w.players).some(near)) {
        if (free(w, next, c.x, c.z) && !contact(next, walkers(w)) && lift(c, y)) {
          delete c.wreck;
          c.y = y;
        }
        continue;
      }
    }
    if (!c.wreck || c.driver || c.passenger || w.tick - c.wreck.tick < respawnTicks) continue;
    if (c.wreck.back) {
      if (w.tick % 15 === 0) returned(w, c, (q) => free(w, q, q.x, q.z) && !contact(q, walkers(w)));
      continue;
    }
    // What is left of a burnt car stays until it is towed.
    if (burnt(c)) continue;
    w.cars.splice(i, 1);
    if (isHeavy(c)) continue;
    const unit = w.ambulances.find((u) => u.source === c.id && u.at === c.wreck.tick);
    if (!unit) continue;
    const car = { id: c.id, type: c.type };
    for (const key of ['sedan', 'paint', 'bodyColor', 'mods', 'fm', 'bestLap'])
      if (c[key] != null) car[key] = c[key];
    (w.dealerReturns ??= []).push({ car, rescue: unit.id });
  }
  if (!w.dealerReturns?.length) return;
  w.dealerReturns = w.dealerReturns.filter((entry) => {
    if (entry.retryAt > w.tick || w.ambulances.some((u) => u.id === entry.rescue)) return true;
    const { car } = entry;
    for (const offset of dealerReturnOffsets) {
      const parked = { ...vehicle(car.id, car.type, dealer.x + offset, 19, -PI / 2), ...car };
      if (!clearParking(w, parked)) continue;
      w.cars.push(parked);
      return false;
    }
    // The row by the dealership is full.
    entry.since ??= w.tick;
    if (w.market && w.tick - entry.since > 18000) {
      intake(w, car);
      return false;
    }
    entry.retryAt = w.tick + 30;
    return true;
  });
}

// Seed new and existing saves once. Sold vehicles stay sold.
function cityLife(w) {
  // Tells a client that this room understands the character orders.
  w.characters = true;
  // Cars need fuel, see fuel.js.
  w.fuel = true;
  // And that clothes already paid for go on anywhere.
  w.closet = true;
  w.barInteriors = true;
  if (!w.barQuarter) {
    openBars(w);
    w.barQuarter = true;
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
          z + side * (Math.abs(z) === 1200 ? 10 : 6.25),
          side > 0 ? PI : 0,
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
        north ? -202.6 : 202.6,
        north ? 0 : PI,
      ),
      ai: true,
      north,
      next: north ? 1 : 3,
      courier,
    });
  }
  for (const x of [-233, 485, 733]) {
    add({ ...vehicle('courier' + x, 'moto', x, -8.4, 0), courier: true });
  }
}
// The guests of the bars and those who walk the streets between them. Older saves have
// 24 guests where the three first bars were, and maybe a car or a player on what was a
// lawn: the cars go to the kerb of the next street.
function openBars(w) {
  const old = (p) => p.route === 'bar' || p.route?.startsWith('alley');
  w.people = w.people.filter((p) => !old(p));
  if (w.replacements) w.replacements = w.replacements.filter((r) => !old(r.person));
  for (const c of w.cars) {
    if (c.floor !== 'G' || c.driver || c.passenger || c.wreck || !(noCars(c.x, c.z, 1) || inPark(c.x, c.z, 1))) continue;
    for (let i = 0; i < 24; i++) {
      const next = { ...c, ...pose(104 + (i % 12) * 7, i < 12 ? 193.6 : -206.4, 0) };
      if (!free(w, next, next.x, next.z) || blockedGround(next) || contact(next, walkers(w))) continue;
      Object.assign(c, next);
      break;
    }
  }
  for (const p of Object.values(w.players))
    if (p.floor === 'G' && !occupiedCar(w, p) && (noCars(p.x, p.z, 0) || inPark(p.x, p.z)) && p.y < height(p.x, p.z) + 4 && solid(p.x, p.z, radius)) {
      if (placeWalker(w, p, p.z > 0 ? pose(116.5, p.z) : pose(122, -108.5), 12)) stow(w, p);
    }
  for (const o of guests) {
    const person = { ...pose(o.x, o.z, o.a), id: o.id, route: 'bar', ...(o.serves && { serves: true }) };
    if (placeWalker(w, person, person, 1)) w.people.push(person);
  }
  for (const [i, [line, part, way]] of alleyWalkers.entries()) {
    const { axis, start, end, middle } = alleys[line], along = start + (end - start) * part;
    const at = axis === 'z' ? [middle - way * walkLane, along, (way * PI) / 2] : [along, middle + way * walkLane, way > 0 ? 0 : PI];
    const person = { ...pose(...at), id: 380 + i, route: 'alley' + line };
    if (placeWalker(w, person, person)) w.people.push(person);
  }
}
// A persistent population per neighborhood. A sold car must not come
// back on reload. Keep the routes in the simulation, not in network packets.
function neighborhoodTraffic(w) {
  if (w.districts) return;
  w.districts = true;
  const people = walkers(w);
  const add = (c) => {
    if (free(w, c, c.x, c.z) && !blockedGround(c) && !roadsideHits(w, c).length && !contact(c, people))
      w.cars.push(c);
  };
  for (const [id, stops] of circuits) {
    const { zone } = districts[id - 1];
    const models =
      zone === 'compact'
        ? ['moto', 'car', 'car', 'moto']
        : zone === 'villa'
          ? ['tesla', 'sport', 'model3', 'cybertruck', 'suv']
          : ['car', 'suv', 'taxi', 'car'];
    for (let i = 0; i < 8; i++) {
      const j = i % 4,
        next = (j + 1) % 4;
      const [x, z] = stops[j],
        [X, Z] = stops[next];
      const t = i < 4 ? 0.21 : 0.68;
      const type = models[i % models.length];
      add({
        ...vehicle('local' + id + '-' + i, type, x + (X - x) * t, z + (Z - z) * t, (j * PI) / 2),
        ai: true,
        district: id,
        next,
        courier: type === 'moto' && i === 0,
      });
    }
    const { x, z } = districts[id - 1];
    for (let i = 0; i < 4; i++) {
      const X = x ? x + (i % 2 ? 40 : -40) : i % 2 ? 260 : -260;
      const Z = (z ? Math.sign(z) * 1000 : 0) + (i < 2 ? -200 : 0);
      add(vehicle('curb' + id + '-' + i, models[i], X, Z - (Z ? 6.4 : 8.45)));
    }
  }
  add(vehicle('nova-compact', 'car', 663, 793.6));
  add(vehicle('nova-rider', 'moto', 682, 793.6));
}

// Distribute the collection across the four compact districts. Remember
// successful placements individually, so a blocked bay can be tried again
// without replacing a car already moved, garaged or sold.
// Factory paint that changed with the model. Cars painted since keep theirs.
const oldPaint = { beetleGreen: 0x408f48, willys: 0xe11818 };
function neighborhoodParking(w) {
  for (const c of w.cars) if (oldPaint[c.type] && c.bodyColor === oldPaint[c.type]) c.bodyColor = neighborhoodModels[c.type].color;
  const placed = w.classicParking ??= {};
  const people = walkers(w);
  const blocks = [
    // District, street, preferred curb position, direction.
    [1, -800, -934, 1, 'boss429'],
    [1, -1000, -1270, -1, 'atlantic'],
    [1, -1400, -850, 1, 'beetleBlack'],
    [3, -800, 870, -1, 'singer'],
    [3, -1000, 1350, 1, 'dawn'],
    [3, -1400, 1080, -1, 'maverick'],
    [7, 800, -870, 1, 'eType'],
    [7, 1000, -1320, -1, 'deluxe'],
    [7, 1400, -1080, 1, 'beetleGreen'],
    [9, 800, 738, -1, 'opala'],
    [9, 800, 712, 1, 'bentayga'],
    [9, 800, 739, 1, 'cayenne'],
    [9, 800, 766, 1, 'pajero'],
    [9, 1000, 916, 1, 'willys'],
    [9, 1000, 1280, -1, 'bmw507'],
    [9, 1400, 1050, 1, 'zagato'],
  ];
  const drives = buildings.filter((b) => b.lot != null).map(garage);
  for (const [district, street, start, facing, type] of blocks) {
    if (placed[type]) continue;
    const id = neighborhoodModels[type].id ?? 'classic-' + type;
    if (w.cars.some((c) => c.id === id)) {
      placed[type] = true;
      continue;
    }
    for (const offset of [0, 9, -9, 18, -18, 27, -27, 36, -36, 45, -45]) {
      const x = start + offset;
      const z = street - facing * (roadWidth(true, street, x) - 1.6);
      if (districtAt(x, z)?.id !== district || Math.abs(x - Math.round(x / 200) * 200) < 25) continue;
      const car = vehicle(id, type, x, z, facing > 0 ? 0 : PI);
      // Keep the full garage opening clear, including alternate bays in old saves.
      if (drives.some((g) => z > g.z && z < g.z + 34 && Math.abs(g.x - x) < halfLength(car) + 3.2)) continue;
      if (blockedGround(car) || roadsideHits(w, car).length || !free(w, car, x, z) || contact(car, people)) continue;
      car.mods = { turbo: true };
      car.bodyColor = neighborhoodModels[type].color;
      w.cars.push(car);
      placed[type] = true;
      break;
    }
  }
}

function premiumParking(w) {
  if (!w.premiumParking) placePremiumCars(w);
  // Assign a colour only once, including street vehicles from older saves.
  // A Hilux already in use or in a garage keeps its original graphite finish.
  const paints = Object.keys(paintOptions('hilux'));
  let i = 0;
  for (const c of w.cars) {
    if (c.type !== 'hilux' || !c.id.startsWith('premium-')) continue;
    const paint = paints[i++ % paints.length];
    if (c.paint == null && c.bodyColor == null)
      c.paint = c.owner || c.driver || c.stolen || c.stored ? 'graphite' : paint;
  }
}

// One car per street segment in front of a villa, plus both banks downtown.
// Run once per save so a stolen, stored or sold vehicle stays that way.
function placePremiumCars(w) {
  w.premiumParking = true;
  const people = walkers(w);
  const models = Object.keys(premiumModels);
  let count = 0;
  function park(x, streetZ, facing) {
    const z = streetZ - facing * (roadWidth(true, streetZ, x) - 1.6);
    const car = vehicle('premium-' + count, models[count % models.length], x, z, facing > 0 ? 0 : PI);
    if (blockedGround(car) || roadsideHits(w, car).length || !free(w, car, x, z) || contact(car, people))
      return false;
    w.cars.push(car);
    count++;
    return true;
  }
  for (const side of [-1, 1]) {
    park(side * 155, -400, side);
    park(side * 340, -200, -side);
    park(side * 525, 0, side);
    park(side * 145, 200, -side);
    park(side * 345, 400, side);
  }
  const occupied = new Set();
  for (const { kind, x, z, facing } of buildings) {
    if (kind !== 'villa') continue;
    const row = Math.round(z / 200);
    if (Math.abs(row) < 4 || Math.abs(row) > 7) continue;
    const column = Math.floor(x / 200);
    const segment = column + '/' + row;
    if (occupied.has(segment) || facing !== ((row + column) % 2 ? 1 : -1)) continue;
    if (park(x, row * 200, facing)) occupied.add(segment);
  }
}

// Park on the outer lanes, clear of bus stops and garage entrances. The
// first platform has a sedan lined up across the street from the houses.
function truckParking(w) {
  if (w.trucks) return;
  w.trucks = true;
  const people = walkers(w);
  for (const [i, [x, z, a, boxX, boxZ = z]] of [
    [665, 806.4, PI, 690, 793.6],
    [-417, -8.45, 0, -436], // West of the intersection, clear of the Lancer.
    [-354, -806.4, 0, -320],
    [438, 993.6, 0, 472],
  ].entries()) {
    const add = (c) => {
      if (blockedGround(c) || !free(w, c, c.x, c.z) || roadsideHits(w, c).length || contact(c, people))
        return false;
      w.cars.push(c);
      return true;
    };
    if (add(vehicle('flatbed' + i, 'flatbed', x, z, a)) && i === 0)
      add({ ...vehicle('platform-car', 'car', x + winchGap, z, a), sedan: true, bodyColor: 0xba2538 });
    add(vehicle('box' + i, 'boxTruck', boxX, boxZ));
  }
}

function scheduledBus(line, index, waitUntil, id = 'b' + lines[line].number + '-' + index) {
  const route = lines[line];
  return {
    ...vehicle(id, 'bus', 0, 0),
    ...busPose(route, route.stops[index].s),
    line,
    stop: (index + 1) % route.stops.length,
    ai: true,
    waitUntil,
  };
}

function updateShuttle(w) {
  w.shuttleOpen = inService(w.hour);
  const line = lines.indexOf(shuttle);
  const bus = w.cars.find((c) => c.type === 'bus' && c.line === line);
  if (w.shuttleOpen) {
    if (bus) return;
    const c = scheduledBus(line, 0, w.tick + 180);
    if (free(w, c, c.x, c.z) && !contact(c, walkers(w))) w.cars.push(c);
    else w.shuttleOpen = false;
  } else if (bus && !bus.driver && !bus.carrier && !bus.wreck) {
    // At closing time leave a rider at the nearer terminal, clear of traffic.
    if (bus.passenger) {
      const stop = shuttle.stops.reduce((a, b) => dist(a, bus) < dist(b, bus) ? a : b);
      const rider = w.players[bus.passenger];
      if (rider && placeWalker(w, rider, pose(stop.sign.x, stop.sign.z))) releaseSeat(bus);
    }
    remove(w, bus);
  }
}

function populateBuses(w) {
  updateShuttle(w);
  if (w.transit) return;
  w.transit = true;
  const people = walkers(w);
  for (const [line, route] of lines.entries()) {
    if (route === shuttle) continue;
    for (const index of route.stops.keys()) {
      const wait = line === 0 && index === 0 ? 540 : 60 + 30 * ((index + line) % 5);
      const c = scheduledBus(line, index, w.tick + wait);
      if (free(w, c, c.x, c.z) && !contact(c, people)) w.cars.push(c);
    }
  }
}

// Resume in place if the driver left the bus in its lane. Otherwise reuse
// its fleet slot at a free stop only after all players have left the area.
function recoverBus(w, c, people) {
  // With the driver dead at the wheel it waits, see settleDown.
  if (c.driver || c.passenger || c.sinking || (c.slain !== undefined && c.moved)) return;
  c.idleSince ??= w.tick;
  if (w.tick - c.idleSince < 900) return;
  const route = lines[c.line];
  if (c.floor === 'G') {
    for (const part of route.sections) {
      const dx = c.x - part.x,
        dz = c.z - part.z;
      const along = dx * part.dx + dz * part.dz;
      if (
        along < 0 ||
        along > part.run ||
        Math.abs(dx * part.dz - dz * part.dx) > 0.25 ||
        Math.cos(c.a - part.a) < 0.999
      )
        continue;
      const q = busPose(route, part.start + along);
      const aligned = { ...c, ...q };
      if (!free(w, aligned, q.x, q.z) || contact(aligned, people)) continue;
      const stop = route.stops.findIndex((s) => s.s > q.s + 1);
      Object.assign(c, q, { ai: true, fast: false, stop: Math.max(stop, 0), waitUntil: w.tick + 180 });
      delete c.stolen;
      delete c.slain;
      delete c.idleSince;
      return;
    }
  }
  const visible = (q) =>
    Object.values(w.players).some(
      (p) => p.online && (dist(p, q) < 440 || (p.drone && dist(p.drone, q) < 650)),
    );
  if (visible(c)) return;
  for (const index of route.stops.keys()) {
    const replacement = scheduledBus(c.line, index, w.tick + 180, c.id);
    if (
      visible(replacement) ||
      !free(w, replacement, replacement.x, replacement.z) ||
      contact(replacement, people)
    )
      continue;
    w.cars[w.cars.indexOf(c)] = replacement;
    return;
  }
}

function migrateDistricts(w) {
  for (const p of Object.values(w.players)) {
    const oldX = [-320, -347, -374, -434, -464, -494][p.lot % 6],
      oldZ = -32 - 200 * Math.floor(p.lot / 6);
    const h = home(p.lot);
    if (!occupiedCar(w, p) && (isIndoors(p) || (Math.abs(p.x - oldX) < 20 && Math.abs(p.z - oldZ) < 22)))
      Object.assign(p, pose(h.x + 7, h.z + 15.5));
    else if (!occupiedCar(w, p) && p.floor === 'G' && p.x > 447 && p.x < 537 && p.z > 16 && p.z < 48)
      p.x -= 350;
  }
  for (const p of [...w.people, ...(w.replacements ?? []).map((r) => r.person)])
    if (p.route === 'bar' && p.x > 400) p.x -= 350;
  for (const c of w.cars) {
    if (c.ai && !c.loop && (!c.police || c.police === 'beat') && c.type !== 'bus') {
      if (/^cab[0-9]+$/.test(c.id) && !c.passenger)
        c.type = centralFleet[Number(c.id.slice(3)) % centralFleet.length];
      const stops = c.north ? northStops : southStops;
      const i = c.next ?? 1,
        [x, z] = stops[i];
      if (i % 2) c.z = z;
      else c.x = x;
      c.a = (((i + 3) % 4) * PI) / 2;
      delete c.arc;
      delete c.turnTo;
    }
  }
}
// Two existing walking routes cover the west and east shopping streets.
function footPatrols(w) {
  for (const npc of [...w.people, ...(w.replacements || []).map((r) => r.person)])
    if (footOfficers.includes(npc.id)) npc.officer = true;
}
function restoreAircraft(w) {
  w.aircraft ??= [];
  for (const f of flightFields)
    for (const type of Object.keys(f.stands)) {
      const c = w.aircraft.find((v) => v.field === f.id && v.type === type);
      if (w.airRepairs?.some((r) => r.field === f.id && r.type === type)) continue;
      if (!c) w.aircraft.push(parked(f, type));
      else if (c.renter && !w.players[c.renter]?.online) returnAircraft(w, c);
      else if (c.ticket && c.crew.some((id) => !w.players[id]?.online)) returnAircraft(w, c);
    }
}
export function restoreCrowd(w) {
  w.gestures ??= {};
  w.jumps ??= {};
  w.training ??= {};
  w.funRides ??= {};
  w.boats ??= [];
  w.ambulances ??= [];
  for (const b of w.boats) {
    b.crew = b.crew.filter((id) => w.players[id]?.boat === b.id);
    if (b.crew.length) b.owner = b.crew[0];
  }
  // Guest accounts do not survive a restart of a private room.
  if (w.crewJob?.members.some((m) => !w.players[m.id])) delete w.crewJob;
  if (w.raceGrid && !Object.values(w.players).some((p) => p.activity?.id === w.raceGrid.id)) {
    delete w.raceGrid;
    w.rivals = [];
  }
  if (
    w.islandOwner != null &&
    !Object.values(w.players).some((p) => p.lot === w.islandOwner && p.homes?.includes('sol'))
  )
    delete w.islandOwner;
  w.boats = w.boats.filter((b) => w.players[b.owner] || b.crew.length);
  for (const p of Object.values(w.players)) {
    p.hair = hairSettings(p.hair);
    restoreClothes(p);
    restorePartners(p);
    if (p.boat && !boatOf(w, p)) delete p.boat;
    if (p.rescue && !w.ambulances.some((u) => u.id === p.rescue)) {
      delete p.rescue;
      p.hospitalUntil = w.tick + 1;
    }
    if (!p.online && p.activity) abandon(w, p, credit);
  }
  updateSoloControls(w);
  restoreAircraft(w);
  // A room restart returns rented aircraft and drops guest identities.
  for (const p of Object.values(w.players)) if (!p.online && p.job?.mission) cancel(w, p);
  const activeMissions = new Set(Object.values(w.players).map((p) => p.job?.id));
  w.people = w.people.filter((n) => !n.contract || n.fall?.fatal || activeMissions.has(n.contract));
  for (const c of w.aircraft) if (c.mission && !activeMissions.has(c.mission)) delete c.mission;
  w.houseInteriors = true;
  w.houseDoors ??= {};
  w.roomDoors ??= {};
  w.hifi ??= {};
  restoreGuests(w);
  restoreEstate(w);
  w.elevators = {};
  w.broken ??= {};
  restoreUpkeep(w);
  if (!w.districts) migrateDistricts(w);
  // A restarted room loads all clients offline. Their patrols must not
  // remain parked in traffic after a disconnect.
  createForce(w);
  restoreOfficers(w);
  for (const p of Object.values(w.players))
    if (!p.online) {
      if (inCustody(p)) jail(w, p);
      endPursuit(w, p);
      leaveLift(w, p);
      stow(w, p);
    }
  for (const p of [...w.people, ...Object.values(w.players)]) {
    const room = visit(p.floor);
    // Older saves placed each floor on a separate, descending plane.
    if (room && p.y === -100 - 6 * room.level) p.y = floorY(room.level);
    // The shops and the trailers were refurnished. Nobody wakes up inside a counter
    // or wedged beside a new wall.
    if (room && furnished(room, p.x, p.z, room.a.type === 'trailer' ? 0.33 : 0.2, false, p.y, w.roomDoors)) Object.assign(p, visitPose(room.a, room.level));
    // The homes got new plans: whoever was on a seat that is gone stands on the landing.
    if ((room?.home || room?.work) && w.gestures?.[p.lot]?.kind === 'bench' && !seatsIn(room).some((q) => dist(q, p) < 0.3)) {
      delete w.gestures[p.lot];
      Object.assign(p, visitPose(room.a, room.level));
    }
    // The stairs moved to the back of the deeper rooms. Nobody hangs where they used to be.
    if (room && Math.abs(p.y - floorY(room.level)) > 0.05 && !onFlight(room, p) && w.gestures?.[p.lot]?.kind !== 'bench') p.y = floorY(room.level);
    // The villas have become houses on the map. Whoever was in one of their old
    // rooms wakes up at its front door.
    if (room?.a.type === 'villa') {
      Object.assign(p, visitPose(room.a, -1));
      if (p.lot !== undefined) delete w.gestures?.[p.lot];
    }
    if (p.floor === 'HS') restoreStair(houseAt(p.x, p.z), p);
    if (p.climb && !ladderBy(p.climb.on)) delete p.climb;
    // The ride of the lookout tower ended with the game that was saved.
    if (!p.climb && inShaft(p)) Object.assign(p, landing(0));
    if (!p.boat && !p.rescue && !isIndoors(p) && !aboard(w, p) && !carried(w, p) && !p.climb) {
      // Whoever was on a roof is still there.
      if (elevated(p.floor) && !deckUnder(p)) p.floor = 'G';
      const ground = groundBelow(p), roof = upHigh(p) ? roofUnder(p.x, p.z, p.y, 0.5, 0.2) : -Infinity;
      p.y = roof > p.y - 1 ? roof : ground;
    }
    if (p.job?.kind === 'heist' && p.job.goal?.streetZ == null) p.job.goal = closestYard(p);
    if (p.offer) restoreOffer(w, p);
    if (p.job?.kind === 'taxi' && w.cars.find((c) => c.id === p.job.car)?.type !== 'taxi') p.job = null;
  }
  for (const c of w.cars) {
    resetClutch(c);
    if (c.passenger && !w.players[c.passenger]?.online) releaseSeat(c);
    if (c.type === 'bus' && c.driver && !w.players[c.driver]?.online) {
      const driver = w.players[c.driver];
      if (driver?.job?.kind === 'busDriver') driver.job = null;
      delete c.driver;
      c.v = 0;
    }
  }
  if (!w.returnCircuit || !w.districts) {
    for (const c of w.cars) {
      const owner = w.players[c.owner];
      if (!owner || !c.stored) continue;
      const g = garage(owner);
      if (free(w, c, g.x, g.z) && !contact({ ...c, ...g }, walkers(w)))
        Object.assign(c, pose(g.x, g.z, g.a));
    }
  }
  // A car saved on the old centre line may now be inside a pier. Move
  // it to the nearest free part of the road while preserving ownership.
  for (const c of w.cars) {
    // A wreck stays as it fell, on its roof or at the bottom of the river.
    if (c.carrier || c.wreck?.q) continue;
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
    if (c.loop && c.ai && deck) Object.assign(c, laneOf(c).at(0, 0));
    else if (deck) {
      const hit = nearby(c.x, c.z).find((v) => v.id === deck.id);
      if (hit) {
        c.y = hit.y;
        if (isCar(c) && barrierContact(c, hit)) {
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
  for (const c of w.cars) if (c.cargo) updateLoad(w, c);
  syncPassengers(w);
  // Older worlds were saved with an empty crowd before their first tick.
  if (!w.people.length && !w.replacements?.length) w.people = initialCrowd();
  for (const p of w.people) {
    if (p.prisonRole) continue;
    if (p.route === 'quay') p.x = bank(p.z, p.x) + 4 * Math.sign(p.x);
    placeWalker(w, p, p);
  }
  populate(w);
  streetParking(w);
  electricParking(w);
  openRing(w, vehicle, (c) => clearRing(w, c));
  cityLife(w);
  dealerParking(w);
  neighborhoodTraffic(w);
  populateBuses(w);
  populateSkating(w, placeWalker);
  populatePark(w, placeWalker);
  if (!w.dealerStock) restock(w);
  // The original seven stands used a boolean. Later saves record a count.
  // Realign only unclaimed exhibits and do not replace cars taken overnight.
  else if (w.dealerStock === true || w.dealerStock < showroom.length) {
    // Move outside cars first so the adjacent stand is already clear.
    const outsideFirst = [...showroom].sort((a, b) => Math.abs(b.x - dealer.x) - Math.abs(a.x - dealer.x));
    for (const slot of outsideFirst) {
      const demo = w.cars.find((c) => c.exhibit && c.type === slot.type);
      if (!demo || demo.x === slot.x) continue;
      if (!free(w, demo, slot.x, slot.z) || contact({ ...demo, x: slot.x, z: slot.z }, walkers(w))) continue;
      demo.x = slot.x;
    }
    const additions = Object.keys(sportsPaints);
    if (w.dealerStock === true) additions.push('modely');
    if (w.dealerStock === true || w.dealerStock === 8) additions.push('vezel');
    restock(w, additions);
  }
  truckParking(w);
  premiumParking(w);
  neighborhoodParking(w);
  // What was taken before there was a market comes back without waiting.
  openMarket(w, marketTools, true);
  footPatrols(w);
  neighbors(w);
}

// Room snapshots only include nearby players. Publish eligibility from the
// full roster and drop temporary overrides as soon as play is shared.
function updateSoloControls(w) {
  w.soloControls = Object.values(w.players).filter((p) => p.online).length === 1;
  if (!w.soloControls) {
    delete w.hourPaused;
    delete w.soloWeather;
    delete w.soloRepairs;
  }
}

export function join(w, id, name) {
  let p = w.players[id];
  if (!p) {
    let i = 0;
    while (Object.values(w.players).some((q) => q.lot === i)) i++;
    if (i >= 42) throw Error('lots');
    // A guest's lot can be reused after a room restart.
    if (w.skating) delete w.skating[i];
    if (w.liftRides) delete w.liftRides[i];
    if (w.funRides) delete w.funRides[i];
    if (w.jumps) delete w.jumps[i];
    if (w.elevators) delete w.elevators[i];
    vacate(w, i);
    let h = home(i);
    p = w.players[id] = {
      ...pose(h.x + 7, h.z + 15.5, 0),
      id,
      lot: i,
      cash: 0,
      hair: hairSettings(),
      owned: [],
      receipts: {},
      wanted: 0,
    };
  }
  if (!p.wardrobe?.backpack || !p.wardrobe?.shoes) restoreClothes(p);
  const speed = p.v;
  if (
    !p.boat &&
    !p.rescue &&
    !carried(w, p) &&
    !p.rest &&
    !aboard(w, p) &&
    !occupiedCar(w, p) &&
    !placeWalker(w, p, p)
  ) {
    stow(w, p);
    const h = home(p.lot);
    placeWalker(w, p, pose(h.x + 7, h.z + 15.5));
  } else if (equipment(w, p)) p.v = speed;
  p.name = name;
  p.online = true;
  // Magazines are counted in the solo game only.
  if (id === 'local') p.ammo ??= {};
  updateSoloControls(w);
  return p;
}
export const driver = (w, p) => w.cars.find((c) => c.driver === p.id);
export const occupiedCar = (w, p) => w.cars.find((c) => c.driver === p.id || c.passenger === p.id);
export const leavingStation = (w, p) => p.arrest?.exitUntil > w.tick;
export { inCustody };
export const recovering = (w, p) => !!p.hospitalUntil || leavingStation(w, p) || inCustody(p);

function releaseSeat(c) {
  delete c.passenger;
  delete c.stopRequested;
}

function returnAircraft(w, craft) {
  const stand = standOf(craft);
  const crew = craft.crew;
  w.aircraft[w.aircraft.indexOf(craft)] = parked(fieldById(craft.field), craft.type);
  for (const [i, id] of crew.entries()) {
    const passenger = w.players[id];
    if (passenger) placeWalker(w, passenger, pose(stand.x - 3, stand.z + i, PI));
  }
}
export function leave(w, p) {
  // Leaving the game does not get anybody out of the handcuffs.
  if (inCustody(p)) jail(w, p);
  abandon(w, p, credit);
  if (p.boat) {
    detachBoat(w, p, true);
    const h = home(p.lot);
    Object.assign(p, pose(h.x + 7, h.z + 15.5));
  }
  leaveLift(w, p);
  const rental = reserved(w, p);
  if (rental) returnAircraft(w, rental);
  const flight = aboard(w, p);
  if (flight) {
    flight.crew.splice(flight.crew.indexOf(p.id), 1);
    const stand = standOf(flight);
    placeWalker(w, p, pose(stand.x - 3, stand.z, PI));
  }
  stow(w, p);
  const c = occupiedCar(w, p);
  if (c?.sinking) {
    tow(w, c);
    syncPassengers(w);
  }
  if (c?.passenger === p.id) releaseSeat(c);
  else if (c) {
    c.v = 0;
    if (gearLimits(c)) resetHandling(c);
    delete c.driver;
  }
  endPursuit(w, p);
  delete p.haul;
  p.online = false;
  updateSoloControls(w);
  p.v = 0;
  p.drone = null;
  p.offer = null;
  cancel(w, p);
}
function cancel(w, p) {
  if (p.job?.mission === 'target') w.people = w.people.filter((n) => n.contract !== p.job.id);
  if (p.job?.mission === 'airlift') {
    const plane = w.aircraft.find((c) => c.mission === p.job.id);
    if (plane) {
      if (plane.renter) returnAircraft(w, plane);
      else delete plane.mission;
    }
  }
  for (const c of [...w.cars]) if (c.loan === p.id && (!c.rental || !p.online)) remove(w, c);
  p.job = null;
  p.offer = null;
}
export const destination = (p) => (p.offer?.accepted ? (p.offer.goal ?? closestYard(p)) : p.job?.goal);
export const close = (a, b, d) => dist(a, b) < d && Math.abs(a.y - (b.y ?? height(b.x, b.z))) < 2;
export function nearest(w, p) {
  if (isIndoors(p)) return;
  return w.cars
    .filter(
      (c) =>
        // At night, limit access to the stand in front of the player.
        (!c.exhibit || (!dealerOpen(w.hour) && atDealer(p) && Math.abs(p.x - c.x) < 2.3 && close(p, c, 4))) &&
        !c.sinking &&
        !c.breakdown &&
        !c.wreck &&
        !c.rebuild &&
        // The seller of a shop for used cars goes home at night.
        (!c.sale || !dealerOpen(w.hour)) &&
        !c.police &&
        !c.armored &&
        !c.carrier &&
        !c.ramp &&
        (!c.cargo || !w.cars.some((load) => load.id === c.cargo && load.owner && load.owner !== p.id)) &&
        c.type !== 'bus' &&
        !c.driver &&
        (!c.loan || c.loan === p.id) &&
        (!c.owner || c.owner === p.id) &&
        // In front of a lorry its cab is farther away.
        close(p, c, isHeavy(c) ? 6.6 : 5) &&
        Math.abs(c.v) < 2,
    )
    .sort((a, b) => dist(a, p) - dist(b, p))[0];
}
// Whether the passenger may move over to the free wheel. Nothing that would be a theft.
export function canSlide(w, p, c = occupiedCar(w, p)) {
  return c?.passenger === p.id && !c.driver && !theft(c) && !c.sale && !c.exhibit &&
    (!c.loan || c.loan === p.id) && (!c.owner || c.owner === p.id) && nearest(w, p) === c;
}
// Passenger access never grants control or changes ownership.
export function availableSeat(w, p) {
  if (
    aboard(w, p) ||
    pendingFlight(w, p) ||
    recovering(w, p) ||
    p.fall ||
    p.drone ||
    p.boardChase ||
    isIndoors(p) ||
    occupiedCar(w, p)
  )
    return;
  let best;
  for (const c of w.cars) {
    if (
      c.exhibit ||
      c.sale ||
      c.rebuild ||
      c.service != null ||
      c.sinking ||
      c.breakdown ||
      c.wreck ||
      c.slain !== undefined ||
      c.police ||
      c.armored ||
      c.carrier ||
      c.ramp ||
      c.type === 'bus' ||
      c.passenger ||
      !isCar(c) ||
      Math.abs(c.v) >= 2 ||
      !close(p, c, 5)
    )
      continue;
    if (!best || dist(p, c) < dist(p, best)) best = c;
  }
  return best;
}

const theft = (c) => c.forTheft || c.ai || (!c.loan && !c.owner && !c.stolen && c.type !== 'bike');

export const canSell = (p, c) =>
  !p.job &&
  !c.carrier &&
  !c.cargo &&
  !c.loan &&
  c.type !== 'bike' &&
  c.type !== 'bus' &&
  (!p.offer || (!p.offer.accepted && p.offer.car === c.id));

// Resolve the accepted offer by ID, never by the closest parked vehicle.
// On foot the seller must still be in the yard and the driver seat empty.
function handoffCar(w, p, seat) {
  const offer = p.offer;
  if (!offer?.accepted || (!seat && !inYard(p))) return;
  const car = seat || w.cars.find((o) => o.id === offer.car);
  if (
    !car ||
    car.id !== offer.car ||
    car.carrier ||
    car.cargo ||
    car.loan ||
    car.sinking ||
    car.wreck ||
    car.police ||
    (car.owner && car.owner !== p.id) ||
    (seat ? car.driver !== p.id : car.driver) ||
    Math.abs(car.v) > 1 ||
    (!seat && !inYard(p, closestYard(car))) ||
    !inDeliveryBay(car)
  )
    return;
  return car;
}

// On a lane of a shooting club, or at its reception. Nobody lends a weapon to
// somebody the police are looking for.
function clubAction(w, p) {
  if (p.floor !== 'G' || occupiedCar(w, p) || p.pursuit) return '';
  if (laneAt(p)) return trainingOf(w, p) && !trainingOf(w, p).over ? 'rangeStop' : 'rangeMenu';
  return deskAt(p) ? 'rangeDesk' : '';
}
const counterAt = (p) => p.floor === 'G' && branches.find((b) => close(p, b.desk, 4.5));
export const rentalCar = (w, p) => w.cars.find((c) => c.rental && c.loan === p.id);
const inBay = (c, b) => c.floor === 'G' && Math.abs(c.v) < 0.15 && b.bays.some((bay) => close(c, bay, 3.5));
// At a pump with a tank that is not full, or stopped with an empty one: a menu, from
// which one can also do what the key does otherwise (`usualAction`).
export function action(w, p) {
  const key = usualAction(w, p), c = w.fuel && (key === 'exit' || key === 'park') && occupiedCar(w, p);
  if (!c || c.driver !== p.id) return key;
  return needsHelp(c) ? 'noFuel' : canRefuel(c) ? 'refuel' : key;
}
export function usualAction(w, p) {
  if (inCustody(p)) return 'skipArrest';
  if (recovering(w, p) || p.fall || p.boardChase || liftRide(w, p) || elevatorRide(w, p)) return '';
  if (carried(w, p)) return rideAction(w, p);
  let c = occupiedCar(w, p);
  if (c?.sinking || c?.ramp) return '';
  if (p.drone) return 'recall';
  if (p.boat) return boatAction(w, p);
  const extra = eventAction(w, p, c);
  if (extra) return extra;
  if (!c && openTruck(w, p)) return 'grabCash';
  if (!c && !onBench(w, p) && !p.job && !p.activity && !p.offer && (!reserved(w, p) || reserved(w, p).visit) && !aboard(w, p)) {
    const port = boatAction(w, p);
    if (port && (!reserved(w, p) || port === 'salvage')) return port === 'portMenu' && canSit(w, p, 1.1) ? 'sit' : port;
  }
  const flight = aboard(w, p);
  if (flight?.ticket) return '';
  if (flight?.renter === p.id && p.job?.mission === 'airlift') return missionFlightAction(flight, p.job);
  if (flight?.renter === p.id && visitorField(flight)) return 'stopover';
  if (flight) {
    if (flight.renter === p.id) return atStand(flight) ? 'returnAircraft' : '';
    return atStand(flight) || atVisitorBay(flight) ? 'exit' : '';
  }
  if (p.rest) return p.rest.kind === 'sit' ? 'standUp' : 'wakeUp';
  if (onBench(w, p)) return w.gestures[p.lot].pose === 'sleep' ? 'wakeUp' : 'standUp';
  if (!c && stationAt(p) && !pendingFlight(w, p) && Math.abs(p.v) < 2) return 'skiStation';
  const fun = !c && upright(w, p) && !airborne(w, p) && (rideAction(w, p) || (stallAt(p) && 'snack'));
  if (fun) return fun;
  const room = visit(p.floor);
  if (room && !c) return visitAction(room, p, w.elevators) || roomAction(w, room, p);
  if (!c && canLeap(w, p)) {
    const lift = !airborne(w, p) && !p.climb && skyAction(w, p);
    if (lift) return lift;
    // On a ladder, or on a roof, nothing of the street below is within reach.
    if (p.climb) return p.climb.slide ? '' : 'slideDown';
    const way = !airborne(w, p) && ladderAt(p);
    if (way) return way.down ? 'climbDown' : 'climbUp';
    if (upHigh(p)) return '';
    const cell = cellAt(p);
    if (cell >= 0) return w.roomDoors?.prison?.includes(cell) ? 'closeDoor' : 'openDoor';
  }
  // Nor is it from an expressway: up there it is only cars and people.
  if (!c && elevated(p.floor)) {
    const target = victim(w, p);
    if (target && p.raised) return 'rob';
    const car = nearest(w, p);
    return car ? (theft(car) ? 'steal' : 'enter') : target ? 'rob' : '';
  }
  const rental = reserved(w, p);
  if (rental && !c && !p.job && !p.offer && close(p, rental, 4.5) && p.floor === 'G') return 'boardAircraft';
  if (rental && !rental.visit) return '';
  if (c?.passenger === p.id) {
    if (Math.abs(c.v) < 0.1) return 'exit';
    return c.stopRequested ? 'cancelStop' : 'requestStop';
  }
  if (handoffCar(w, p, c)) return 'handoff';
  if (c) {
    if (Math.abs(c.v) > 1) return '';
    if (p.job?.mission && p.job.car === c.id) {
      const job = p.job;
      if (!job.stage || c.loan !== p.id || c.floor !== 'G' || !close(c, job.goal, 10)) return 'exit';
      return Math.abs(c.v) < 0.1 ? job.goal.task : '';
    }
    if (isCar(c) && !isHeavy(c) && !c.loan && !c.police && c.floor === 'G' && close(c, tuning, 8))
      return 'tuning';
    if (c.rental && c.loan === p.id && !c.passenger && (inPaddock(c) || branches.some((b) => inBay(c, b))))
      return 'returnCar';
    if (c.type === 'bus')
      return p.job?.kind === 'busDriver' && p.job.car === c.id && c.floor === 'G' && close(c, nextStop(c), 9)
        ? 'serveStop'
        : 'exit';
    if (p.job?.car === c.id && Object.hasOwn(truckingPay, p.job.kind)) {
      const job = p.job;
      if (c.loan !== p.id || c.floor !== 'G' || !close(c, job.goal, 10)) return 'exit';
      if (Math.abs(c.v) >= 0.1) return '';
      if (job.kind === 'freight') return c.type === 'boxTruck' ? 'deliverLoad' : 'exit';
      if (c.type === 'flatbed') {
        if (!job.loaded && !c.cargo) return 'winch';
        if (job.loaded && c.cargo === job.target) return 'deliverCar';
      }
      return 'exit';
    }
    if (inDeliveryBay(c) && canSell(p, c)) return 'sell';
    if (p.job?.car === c.id && (p.job.kind === 'heist' ? inDeliveryBay(c) : close(c, p.job.goal, 10)))
      return p.job.courier && !p.job.loaded ? 'loadFood' : 'finish';
    if (!isTruck(c) && close(c, garage(p), garage(p).reach) && !c.loan && !c.passenger) return 'park';
    return 'exit';
  }
  const house = houseAt(p.x, p.z, 2.8);
  // The tenant of a mansion or of a beach house
  const resident = p.floor !== 'G' && personNear(w, p);
  if (resident && !(nearbyDoor(house, p)?.score < resident.score)) return resident.key;
  if (house?.villa) {
    const way = villaAction(w, house, p);
    if (way) return way;
  }
  const furniture = furnitureAction(house, p, house?.manor && propertyAt(p) === 'mansion');
  if (furniture) return furniture;
  if (balconyAction(house, p)) return canLeap(w, p) && !airborne(w, p) ? 'jumpOff' : '';
  const door = !house?.villa && nearbyDoor(house, p);
  if (door) return w.houseDoors?.[house.lot] & door.bit ? 'closeDoor' : 'openDoor';
  if (entranceAt(p)) return 'enterBuilding';
  const board = boardAction(w, p);
  if (board) return board;
  if (isIndoors(p)) return withBeer(w, p) ? 'drinkBeer' : '';
  if (p.job?.mission === 'airlift' && !p.job.stage && p.floor === 'G' && close(p, p.job.goal, 4.5))
    return 'collectPlane';
  if (p.floor === 'G' && close(p, speedway, 7)) {
    const parked = nearest(w, p);
    if (!parked || parked.owner === p.id || parked.rental) return 'speedway';
  }
  // A chair, a stool or a bench right there comes before a counter that
  // serves from farther away.
  if (seatAtHand(w, p)) return restKey(seatNear(w, p, 1.1));
  const branch = counterAt(p);
  if (branch) {
    const car = rentalCar(w, p);
    // Leave F available for pickup after booking at this same counter.
    if (car?.rental === branch.id && !car.collected && inBay(car, branch)) return '';
    return 'carRental';
  }
  if (!rental && w.aircraft && nearOffice(p)) return 'airfield';
  if (p.floor === 'G' && close(p, truckCompany, 4.5)) return 'truckCompany';
  if (inside(p) && close(p, counter, 5)) return 'order';
  if (p.floor === 'G' && close(p, armory, 5)) return 'armory';
  if (inBarberShop(p)) return 'barber';
  if (inClothingStore(p)) return 'clothingStore';
  if (atCounter(w, p)) return 'agency';
  if (atTeller(w, p)) return 'bankOffice';
  if (inLawOffice(p)) return 'lawyer';
  const practice = clubAction(w, p);
  if (practice) return practice;
  // Pointing the weapon at somebody comes before anything else. With the weapon
  // low, a door, a car or a seat is what they are after.
  const target = victim(w, p);
  if (target && p.raised) return 'rob';
  const bar = barAt(p);
  if (bar) {
    // Inside, the menu is for whoever is not beside a chair.
    if (barRoom(p)) return canSit(w, p, 0.75) ? 'sit' : 'barMenu';
    return !atDoor(bar, p) && canSit(w, p, 1.1) ? 'sit' : 'bar';
  }
  if (close(p, { x: -128, z: -18 }, 3) && !w.doors) return 'open';
  const nearbyCar = nearest(w, p);
  const bus = nearbyBus(w, p);
  if (bus && (!nearbyCar || dist(bus, p) < dist(nearbyCar, p))) return 'bus';
  const shop = dealerOpen(w.hour) && usedAction(w, p), offered = shop && usedCarAt(w, p);
  // Whoever drives up to the counter still gets to talk to the seller.
  const seller = shop && dist(p, shop.desk) < 3.4 ? dist(p, shop.desk) : Infinity;
  if (shop && (!nearbyCar || Math.min(seller, offered ? dist(offered, p) : Infinity) < dist(nearbyCar, p))) return 'usedCars';
  if (nearbyCar) return theft(nearbyCar) ? 'steal' : 'enter';
  if (p.floor === 'G' && close(p, tuning, 8)) return 'tuning';
  if (atDealer(p) && dealerOpen(w.hour)) return 'dealer';
  if (close(p, garage(p), 5)) return 'shop';
  if (target) return 'rob';
  if (canSit(w, p)) return restKey(seatNear(w, p));
  return '';
}
// Not before somebody at gunpoint, the open door of a bar or a car that is closer.
function seatAtHand(w, p) {
  if (!canSit(w, p, 1.1) || (p.raised && victim(w, p))) return false;
  const bar = barAt(p), car = nearest(w, p), bus = nearbyBus(w, p);
  if (bar && (barRoom(p) ? !canSit(w, p, 0.75) : atDoor(bar, p))) return false;
  const gap = (c) => dist(c, p) - halfWidth(c) - 0.5 - 0.3 * Math.cos(Math.atan2(c.z - p.z, c.x - p.x) - p.a);
  return ![car, bus].some((c) => c && gap(c) < seatNear(w, p, 1.1).score);
}
const restKey = (seat) => (seat.pose === 'sleep' ? 'sleep' : 'sit');
// Inside a building: whichever is closer and more in front, a door between two
// rooms, a place to sit or lie down or somebody to talk to. Older servers have
// none of them.
function roomAction(w, room, p) {
  if (!w.roomDoors || airborne(w, p)) return '';
  if (w.hotel && atDesk(room, p)) return 'hotelDesk';
  if (atBlackMarket(room, p)) return 'blackMarket';
  const leaf = leafNear(room, p), seat = canRest(w, p) && seatNear(w, p), other = personNear(w, p);
  if (other && !(leaf?.score < other.score) && !(seat?.score < other.score)) return other.key;
  if (leaf && !(seat?.score < leaf.score)) return w.roomDoors[room.floor]?.includes(leaf.index) ? 'closeDoor' : 'openDoor';
  return seat ? restKey(seat) : '';
}

// In a beach house: the rail of the terrace, a door or a place to rest.
function villaAction(w, house, p) {
  if (airborne(w, p) || balconyAction(house, p)) return '';
  const door = nearbyDoor(house, p), seat = canRest(w, p) && seatNear(w, p);
  if (door && !(seat?.score < door.score)) return (w.houseDoors?.[house.lot] & door.bit ? 'close' : 'open') + (door.sash ? 'Window' : 'Door');
  return seat && p.floor !== 'G' ? restKey(seat) : '';
}

// On their own feet, and so subject to gravity.
const upright = (w, p) =>
  !p.rest && !p.drone && !p.boat && !p.rescue && !p.hospitalUntil && canLeap(w, p) && !carried(w, p) && !aboard(w, p) && !occupiedCar(w, p);
// Gestures need both feet on the ground. The weapon waits in the pocket, except
// in the middle of a series at a shooting club.
export const canGesture = (w, p) => !trainingOf(w, p) && canRest(w, p);
const canRest = (w, p) =>
  !!w.gestures &&
  !p.rest &&
  !p.drone &&
  !p.boat &&
  !p.rescue &&
  !p.fall &&
  !p.boardChase &&
  !airborne(w, p) &&
  !recovering(w, p) &&
  !equipment(w, p) &&
  !carried(w, p) &&
  !aboard(w, p) &&
  !occupiedCar(w, p);
const canSit = (w, p, reach) => p.floor === 'G' && canRest(w, p) && !!seatNear(w, p, reach);
// Stand up where the player was before sitting down.
function leaveBench(w, p) {
  if (!placeWalker(w, p, gestureOf(w, p).from, 3)) return false;
  stopGesture(w, p);
  return true;
}
export function atDealer(p) {
  return p.floor === 'G' && Math.abs(p.x - dealer.x) < 31 && p.z > 24 && p.z < 46;
}
export { garage };
// The car that is stored moves along when the player does, once there is room for it.
function moveStored(w) {
  if (w.tick % 30 !== 11) return;
  for (const c of w.cars) {
    const p = c.stored && c.floor === 'G' && !c.driver && !c.passenger && w.players[c.owner], g = p && garage(p);
    if (!g || dist(c, g) < 12) continue;
    const there = { ...c, ...pose(g.x, g.z, g.a) };
    if (clearParking(w, there)) Object.assign(c, pose(g.x, g.z, g.a));
  }
}
const free = (w, c, x, z) => !vehicles(w).some((o) => o.id !== c.id && vehiclesTouch(c, o, x, z));
function dismount(w, p, c) {
  const riding = c.passenger === p.id;
  const platform = c.type === 'bus' && c.floor === 'G' && lines[c.line].stops.find((s) => close(c, s, 9));
  const distances = riding || c.type === 'bus' ? [-2.4, 2.4] : [2.4, -2.4];
  const exits = distances.map((side) => ({ x: c.x - Math.sin(c.a) * side, z: c.z + Math.cos(c.a) * side }));
  if (platform) exits.unshift(platform.sign);
  // Against the rail of an expressway, or between two cars that stopped there, or in
  // the garage of a building with cars on both sides.
  if (elevated(c.floor) || (c.floor === 'G' && pitAt(c.x, c.z)))
    for (const along of [-1, 1].map((d) => d * (halfLength(c) + 0.9))) exits.push({ x: c.x + Math.cos(c.a) * along, z: c.z + Math.sin(c.a) * along });
  for (const { x, z } of exits) {
    const f = clearStep(w, c, x, z, walkers(w));
    if (f) {
      Object.assign(p, pose(x, z, c.a), { y: f.y, floor: f.id });
      if (riding) {
        releaseSeat(c);
        return 'ok';
      }
      if (gearLimits(c)) resetHandling(c);
      if (p.job?.kind === 'busDriver') p.job = null;
      // Distant vehicles are omitted from room snapshots. Keep their last stop on the GPS.
      if (p.job?.mission && p.job.car === c.id) p.job.parked = { x: c.x, y: c.y, z: c.z, floor: c.floor };
      p.drove = c.id;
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
    if (!placeWalker(w, rider, c)) {
      const h = home(rider.lot);
      placeWalker(w, rider, pose(h.x + 7, h.z + 15.5));
    }
  }
}
function spawn(w, p, type, loan) {
  for (let i = 0; i < 12; i++) {
    // Queue pickups back from the first one, clear of oncoming traffic.
    let pos = loan ? { x: -113 - i * 6, z: -5.6 } : garage(p);
    let c = vehicle('v' + ++w.serial, type, pos.x, pos.z, loan ? 0 : pos.a);
    if (!free(w, c, c.x, c.z) || contact(c, walkers(w))) continue;
    if (loan) c.loan = p.id;
    else Object.assign(c, { owner: p.id, fuel: 1 });
    w.cars.push(c);
    return c;
  }
}
function clearParking(w, c) {
  return !blockedGround(c) && !roadsideHits(w, c).length && free(w, c, c.x, c.z) && !contact(c, walkers(w));
}

const marketTools = {
  remove,
  clear: clearParking,
  // On an expressway
  open: (w, c) => clearRing(w, c),
  busy: busyCar,
  value: vehicleValue,
  fleet: () => world().cars,
};

// Use the job slot and the same receipt ledger as the other paid activities.
export function missionBlock(w, p, key) {
  if (!Object.hasOwn(missions, key)) return 'busy';
  if (remainingSeconds(p, key)) return 'missionWait';
  if (p.job || p.offer) return 'missionBusy';
  if (occupiedCar(w, p)?.passenger === p.id) return 'riding';
  if (p.drone || p.boardChase || recovering(w, p) || p.fall || reserved(w, p) || aboard(w, p)) return 'busy';
  if (key === 'armored' && !p.owned.some((item) => weapons[item])) return 'needFirearm';
  if (key === 'armored' && p.haul) return 'busy';
  if (key === 'armored' && !richest(w)) return onDutyNow(w) ? 'armoredNone' : 'armoredNight';
  if (key === 'target' && !p.owned.some((item) => weapons[item] && !weapons[item].blast))
    return 'needFirearm';
  if (key === 'airlift' && !mailPlane(w)) return 'planeBusy';
}

const mailPlane = (w) => availableAircraft(w, 'mira', 'plane');

function startMission(w, p, key) {
  const blocked = missionBlock(w, p, key);
  if (blocked) return blocked;
  const { reward, type, steps } = missions[key];
  const id = 'mission-' + ++w.serial;
  const job = { id, kind: 'mission', mission: key, reward, stage: 0, goal: { ...steps[0] } };
  const { x, z } = job.goal;
  if (type) {
    // A reserved vehicle cannot be taken or sold by another player.
    for (const offset of [0, 12, -12, 24, -24, 36, -36]) {
      const car = vehicle('v-' + id, type, x + offset, z, PI);
      if (!clearParking(w, car)) continue;
      car.loan = p.id;
      if (key === 'theft') car.forTheft = true;
      w.cars.push(car);
      job.car = car.id;
      job.goal.x = car.x;
      break;
    }
    if (!job.car) return 'busy';
  } else if (key === 'target') {
    const npc = { id: 10000 + w.serial, contract: id };
    if (!placeWalker(w, npc, pose(x, z, PI / 2))) return 'busy';
    w.people.push(npc);
    Object.assign(job.goal, { x: npc.x, z: npc.z });
  } else if (key === 'armored') {
    // Somebody at the bank knows which one carries the most.
    const c = richest(w);
    job.target = c.id;
    Object.assign(job.goal, { x: c.x, z: c.z });
  } else {
    mailPlane(w).mission = id;
  }
  p.job = job;
  return 'missionStarted';
}

function completeMission(w, p) {
  const { id, mission, reward } = p.job;
  if (!credit(p, id, reward)) return 'busy';
  (p.missionReady ??= {})[mission] = Date.now() + missionHours * 3600000;
  p.missionResult = { at: w.tick, reward };
  p.job = null;
  return 'ok';
}

function missionFlightAction(c, job) {
  if (c.mission !== job.id || c.airborne || c.v >= 0.15) return '';
  if (job.goal.task === 'returnAircraft' && c.landed && atStand(c)) return 'returnAircraft';
  const visitor = visitorField(c);
  if (visitor && dist(c, job.goal) <= 6.5) return job.goal.task;
  // Landing locks the throttle until the plane is serviced, even on a diversion.
  return visitor || (c.landed && atStand(c)) ? 'resumeFlight' : '';
}

function missionFlight(w, p, key) {
  const job = p.job;
  const plane = w.aircraft.find((c) => c.mission === job.id);
  if (!plane || !key || action(w, p) !== key) return 'busy';
  if (key === 'collectPlane') {
    stow(w, p);
    pocket(p);
    plane.renter = p.id;
    plane.crew.push(p.id);
    syncPose(p, plane);
    advanceMission(job);
    return 'boardedAircraft';
  }
  if (key === 'returnAircraft') {
    returnAircraft(w, plane);
    return completeMission(w, p);
  }
  // Service turns the plane towards the runway, just like a regular stopover.
  const bay = visitorField(plane)?.visitor ?? standOf(plane);
  if (w.aircraft.some((other) => other !== plane && dist(other, bay) < 12)) return 'busy';
  Object.assign(plane, bay, { landed: false, v: 0, vy: 0, pitch: 0, lean: 0 });
  for (const id of plane.crew) syncPose(w.players[id], plane);
  if (key === 'resumeFlight') return 'ok';
  advanceMission(job);
  return key === 'loadMail' ? 'mailLoaded' : 'mailDelivered';
}

// Assign each manifest its own receipt, including on the next lap.
function dispatch(w, p, truck, kind, first = 0) {
  const id = 't' + ++w.serial;
  for (let i = 0; i < truckingStops.length; i++) {
    const index = (first + i) % truckingStops.length;
    const stop = truckingStops[index];
    const job = {
      id,
      index,
      kind,
      car: truck.id,
      reward: truckingPay[kind],
      goal: { ...stop, place: 'deliverLoad' },
    };
    if (kind === 'recovery') {
      // Check for space ahead of the car for the platform and its extended ramp.
      const car = vehicle('repair' + id, 'car', stop.x, stop.z, PI);
      const at = pose(car.x - winchGap, car.z, PI);
      if (!clearParking(w, car) || !clearParking(w, { ...truck, ...at })) continue;
      Object.assign(car, {
        loan: p.id,
        breakdown: true,
        damage: 1,
        dents: { front: { depth: 0.85, offset: 0 } },
      });
      w.cars.push(car);
      job.target = car.id;
      job.goal = { ...stop, x: at.x, place: 'towPickup' };
    }
    p.job = job;
    return true;
  }
  return false;
}

function hireDriver(w, p, kind) {
  const type = kind === 'freight' ? 'boxTruck' : 'flatbed';
  const id = 'work' + ++w.serial;
  for (const offset of [0, 12, -12, 24, -24]) {
    const truck = vehicle(id, type, 740 + offset, 806.4, PI);
    if (!clearParking(w, truck)) continue;
    if (!dispatch(w, p, truck, kind)) return 'busy';
    stow(w, p);
    truck.loan = truck.driver = p.id;
    w.cars.push(truck);
    sync(p, truck);
    return 'ok';
  }
  return 'busy';
}

function truckingAction(w, p, truck, key) {
  const job = p.job;
  const car =
    job.kind === 'recovery' && w.cars.find((o) => o.id === job.target && o.breakdown && o.loan === p.id);
  if (key === 'winch') {
    if (!car || car.carrier || car.driver || car.passenger) return 'busy';
    // Line up at the stop only if the truck and the full ramp path fit.
    const aligned = { ...truck, ...pose(car.x - winchGap, car.z, PI) };
    if (!clearParking(w, aligned) || !beginTransfer(w, p, truck, car, false, aligned)) return 'rampBlocked';
    sync(p, truck);
    return 'ok';
  }
  if (key === 'deliverCar' && (!car || car.carrier !== truck.id)) return 'busy';
  if (!credit(p, job.id, job.reward)) return 'busy';
  if (car) {
    delete truck.cargo;
    remove(w, car);
  }
  if (!dispatch(w, p, truck, job.kind, job.index + 1)) {
    // All recovery sites are occupied. Return the loan and leave the driver on the sidewalk.
    if (dismount(w, p, truck) !== 'ok') placeWalker(w, p, pose(workshop.x, workshop.z + 5));
    cancel(w, p);
  }
  return job.kind === 'freight' ? 'freightPaid' : 'recoveryPaid';
}

function relocatePlayer(w, p, destination, fined = true) {
  // Nobody gets away with the bags like this.
  delete p.haul;
  leaveLift(w, p);
  holster(p);
  stow(w, p);
  if (p.pursuit || p.wanted > 0) {
    endPursuit(w, p);
    if (fined) p.cash -= clamp(p.cash, 0, 150);
    p.wanted = 0;
  }
  const c = occupiedCar(w, p);
  if (c?.passenger === p.id) releaseSeat(c);
  else if (c) {
    if (gearLimits(c)) resetHandling(c);
    delete c.driver;
    c.v = 0;
  }
  p.drone = null;
  delete p.fall;
  cancel(w, p);
  placeWalker(w, p, destination);
}

// On foot next to whatever they were driving, with empty hands.
function handsFree(w, p, cop) {
  leaveLift(w, p);
  stow(w, p);
  stopGesture(w, p);
  holster(p);
  delete p.fall;
  delete p.rest;
  p.drone = null;
  const c = occupiedCar(w, p);
  if (!c) return;
  if (c.passenger === p.id) releaseSeat(c);
  else {
    if (gearLimits(c)) resetHandling(c);
    delete c.driver;
  }
  c.v = 0;
  // On the side where the police is.
  const right = (cop.z - c.z) * Math.cos(c.a) - (cop.x - c.x) * Math.sin(c.a) > 0;
  const side = (halfWidth(c) + 0.5) * (right ? 1 : -1);
  placeWalker(w, p, { ...c, x: c.x - Math.sin(c.a) * side, z: c.z + Math.cos(c.a) * side });
}
function jail(w, p) {
  p.wanted = Math.max(p.wanted, 1);
  relocatePlayer(w, p, pose(policeStation.x, policeStation.z, PI / 2), false);
  handOver(w, p);
  p.arrest = { at: w.tick, exitUntil: w.tick + stationExitTicks };
  present(w, p, 'station', stationFee);
}

export function flightSeat(w, p) {
  if (recovering(w, p) || p.fall || p.drone || p.boardChase || occupiedCar(w, p) || aboard(w, p)) return;
  return availableFlight(w, p);
}

function flightCommand(w, p, key) {
  const flight = aboard(w, p);
  if (flight) {
    if (flight.ticket) return 'busy';
    if (key.startsWith('ap-')) return flight.renter === p.id ? setAutopilot(flight, key) : 'busy';
    if (key === 'stopover' && flight.renter === p.id) {
      const field = visitorField(flight);
      if (!field || w.aircraft.some((o) => o !== flight && dist(o, field.visitor) < 12)) return 'busy';
      const crew = flight.crew;
      Object.assign(flight, field.visitor, {
        visit: field.id,
        crew: [],
        v: 0,
        vy: 0,
        pitch: 0,
        lean: 0,
        landed: false,
      });
      for (const id of crew) {
        const player = w.players[id];
        if (player) placeWalker(w, player, pose(flight.x - 3 * field.dz, flight.z + 3 * field.dx, flight.a));
      }
      return 'visited';
    }
    if (key === 'returnAircraft' && flight.renter === p.id && atStand(flight)) {
      returnAircraft(w, flight);
      return 'returned';
    }
    if (key === 'exit' && flight.renter !== p.id && (atStand(flight) || atVisitorBay(flight))) {
      if (!placeWalker(w, p, pose(flight.x - 3, flight.z))) return 'busy';
      flight.crew.splice(flight.crew.indexOf(p.id), 1);
      return 'ok';
    }
    return 'busy';
  }
  const rental = reserved(w, p);
  if (key === 'boardAircraft' || key === 'flightSeat') {
    const craft = key === 'flightSeat' ? flightSeat(w, p) : rental;
    if (!craft || (rental && action(w, p) !== 'boardAircraft')) return 'busy';
    stow(w, p);
    delete craft.visit;
    craft.crew.push(p.id);
    syncPose(p, craft);
    return 'boardedAircraft';
  }
  if (rental || action(w, p) !== 'airfield' || p.job || p.offer || p.pursuit) return 'busy';
  if (key === 'airfield') return key;
  const field = nearOffice(p);
  const ticket = key.startsWith('ticket:');
  if (!ticket && field.ticketsOnly) return 'busy';
  const destination = ticket && fieldsFor(p).find((f) => f.id === key.slice(7));
  if (ticket && (!destination || destination === field)) return 'busy';
  const craft = availableAircraft(w, field.id, ticket ? 'plane' : key);
  if (!craft) return 'busy';
  const price = ticket ? ticketPrice : aircraftTypes[key].price;
  if (p.cash < price) return 'poor';
  stow(w, p);
  p.cash -= price;
  if (ticket) {
    // A passenger can buy the next flight immediately after disembarking.
    // Leave room for the previous plane to take off and clear the approach.
    let departAt = w.tick;
    for (const other of w.aircraft)
      if (other.ticket?.from === field.id) departAt = Math.max(departAt, other.ticket.departAt + 30 / dt);
    craft.ticket = { from: field.id, to: destination.id, departAt };
    craft.crew.push(p.id);
    syncPose(p, craft);
    return 'ticketBought';
  }
  craft.renter = p.id;
  p.a = Math.atan2(craft.z - p.z, craft.x - p.x);
  return 'rentedAircraft';
}

export function canReturnAtDesk(w, p, desk) {
  const car = rentalCar(w, p);
  if (!car || car.driver || car.passenger) return false;
  if (desk === 'speedway') return inPaddock(car);
  const branch = desk === 'carRental' && counterAt(p);
  return !!branch && inBay(car, branch);
}

// The desk and the simulation share prices. Only the model and selected
// parts travel over the wire, never the client's total or a custom mods object.
export function rentalQuote(model, mask = 0) {
  const track = model !== 'sedan';
  if (track && !Object.hasOwn(fleet, model)) return;
  if (!Number.isInteger(mask) || mask < 0 || mask >= 2 ** rentalExtras.length) return;
  const base = track ? fleet[model] : carRent;
  let price = base;
  const mods = {};
  for (const extra of rentalExtras) {
    if (!(mask & extra.bit)) continue;
    mods[extra.part] = true;
    price += extra.price;
  }
  const key = mask ? 'car:' + model + ':' + mask : track ? 'track-' + model : 'rentCar';
  return { key, track, type: track ? model : 'car', base, price, mods: mask ? mods : undefined };
}

function rentalCommand(w, p, key) {
  const car = rentalCar(w, p);
  const prompt = action(w, p);
  if (key === 'returnCar') {
    if (!car || (prompt !== 'returnCar' && !canReturnAtDesk(w, p, prompt))) return 'busy';
    if (car.driver && dismount(w, p, car) !== 'ok') return 'unsafe';
    remove(w, car);
    return 'carReturned';
  }
  if (key === 'speedway' || key === 'carRental') return key === prompt ? key : 'busy';
  const [, model, mask] = key.split(':');
  const quote = key.startsWith('car:')
    ? rentalQuote(model, Number(mask))
    : rentalQuote(key === 'rentCar' ? 'sedan' : key.slice(6));
  if (!quote || quote.key !== key) return 'busy';
  const { track, type, price, mods } = quote;
  if (prompt !== (track ? 'speedway' : 'carRental')) return 'busy';
  if (car && (car.driver || car.passenger)) return 'rentalOccupied';
  if (p.cash < price) return 'poor';
  const branch = track ? null : counterAt(p);
  const bays = track
    ? [-14, -7, 0, 7, 14].map((offset) => ({ x: speedway.x + offset, z: -5, a: PI / 2 }))
    : branch.bays;
  // The current rental's own bay can be reused without modifying the live world.
  const parking = car ? { ...w, cars: w.cars.filter((c) => c !== car) } : w;
  for (const { x, z, a } of bays) {
    const next = vehicle('v' + (w.serial + 1), type, x, z, a);
    if (!clearParking(parking, next)) continue;
    // Exchange only after all checks succeed, including a free pickup bay.
    if (car) remove(w, car);
    w.serial++;
    next.loan = p.id;
    next.rental = track ? 'speedway' : branch.id;
    if (mods) next.mods = mods;
    w.cars.push(next);
    p.cash -= price;
    if (track) {
      stow(w, p);
      Object.assign(next, { driver: p.id, collected: true, fast: true });
      sync(p, next);
      return 'trackRented';
    }
    Object.assign(next, { sedan: true, bodyColor: 0x228add });
    p.a = Math.atan2(z - p.z, x - p.x);
    return 'carRented';
  }
  return 'busy';
}

export const weatherModes = ['auto', 'clear', 'cloud', 'rain', 'fog'];
function setEnvironment(w, key) {
  const match = /^sky:(\d{1,4}|-):([01]):([a-z]+)(:q|:n)?$/.exec(key);
  if (!match || +match[1] >= 1440 || !weatherModes.includes(match[3])) return 'busy';
  // A weather-only change must not roll back a live room clock.
  if (match[1] !== '-') {
    const wasOpen = dealerOpen(w.hour);
    w.hour = +match[1] / 60;
    updateShuttle(w);
    if (!wasOpen && dealerOpen(w.hour)) restock(w);
  }
  w.hourPaused = match[2] === '1';
  if (match[4]) w.soloRepairs = match[4] === ':q' ? 'quick' : undefined;
  if (match[3] !== (w.soloWeather ?? w.weather)) {
    w.soloWeather = match[3];
    updateWeather(w, 1);
  }
  return 'environmentSet';
}

// Decimetres and a road index fit in the room's 18-character action key.
export function teleportKey({ x, z, floor }) {
  const road = paths.findIndex((path) => path.id === floor) + 1;
  return `t:${Math.round(x * 10)}:${Math.round(z * 10)}:${road}`;
}

function teleport(w, p, c, key) {
  if (p.haul) return 'busy';
  const match = /^t:(-?\d{1,5}):(-?\d{1,5}):(\d{1,2})$/.exec(key);
  if (!match || +match[3] > paths.length) return 'busy';
  const x = +match[1] / 10,
    z = +match[2] / 10;
  if (outside(x, z)) return 'busy';
  const flight = aboard(w, p);
  if (flight) {
    if (flight.ticket) return 'busy';
    if (!teleportAircraft(w, flight, x, z, walkers(w))) return 'unsafe';
    syncPose(p, flight);
    return 'teleported';
  }
  const motor = c && c.type !== 'bike';
  const deck = motor && !c.passenger && paths[+match[3] - 1];
  const people = walkers(w).filter((q) => q !== p);
  // Try the requested point first, then look for open space around buildings,
  // parked vehicles and water. Never move the player on a failed attempt.
  for (let r = 0; r <= 48; r++) {
    const samples = r ? Math.min(32, r * 8) : 1;
    for (let i = 0; i < samples; i++) {
      const angle = (TAU * i) / samples;
      const q = pose(x + r * Math.cos(angle), z + r * Math.sin(angle), p.a);
      if (!c) {
        const f = clearStep(w, q, q.x, q.z, people);
        if (!f) continue;
        Object.assign(p, q, { y: f.y, floor: f.id });
        delete p.rest;
        delete p.packOff;
        p.drone = null;
        if (snowGear(equipment(w, p))) stow(w, p);
        return 'teleported';
      }
      const road = deck
        ? nearby(q.x, q.z).find((hit) => hit.id === deck.id)
        : floor(q, q.x, q.z, motor);
      if (!road || (c.passenger && road.id !== 'G' && road.id !== 'R')) continue;
      Object.assign(q, { floor: road.id, y: road.y });
      const next = { ...c, ...q };
      if (
        !clearBody(w, next, people, q.x, q.z, q.a) ||
        w.aircraft.some((craft) => vehiclesTouch(next, craft))
      )
        continue;
      // Scripted traffic would otherwise jump back to its original route.
      Object.assign(c, q, { ai: false, braking: false, pitch: 0, heave: 0, spring: 0 });
      delete c.stopRequested;
      delete c.wheelsUp;
      delete c.lap;
      resetHandling(c);
      if (c.cargo) updateLoad(w, c);
      syncPose(p, c);
      return 'teleported';
    }
  }
  return 'unsafe';
}

export function command(w, p, key) {
  if (!p.online || typeof key !== 'string') return '';
  if (key === 'payBill') return payBill(p);
  if (key.startsWith('sig-')) return takeSignature(p, key);
  if ((liftRide(w, p) || elevatorRide(w, p)) && key !== 'reset') return 'busy';
  if (carried(w, p) && key !== 'reset') return key === 'use' || key === 'leaveRide' ? rideCommand(w, p, 'leaveRide') : 'busy';
  if (p.rescue && key === 'hurry' && w.soloControls) {
    p.hurry = true;
    return 'ok';
  }
  if (inCustody(p)) {
    if (key !== 'use' && key !== 'skipArrest') return 'busy';
    p.arrest.skip = true;
    return 'ok';
  }
  // An officer has them by the arm.
  if (p.grip && key !== 'reset') return 'busy';
  if (p.boat) {
    if (key === 'use') key = boatAction(w, p);
    if (key === 'reset') detachBoat(w, p, true);
    else return boatCommand(w, p, key, placeWalker, credit);
  }
  if (key.startsWith('sky:') || key.startsWith('t:')) {
    updateSoloControls(w);
    if (!w.soloControls) return 'soloOnly';
    if (key.startsWith('sky:')) return setEnvironment(w, key);
    const c = occupiedCar(w, p);
    if (recovering(w, p) || p.fall || c?.sinking || c?.ramp) return 'busy';
    if (p.activity) return 'busy';
    const from = { x: p.x, z: p.z, floor: p.floor };
    const result = teleport(w, p, c, key);
    if (result === 'teleported') {
      p.skipSpot = true;
      // The way back. Going back leaves this place as the next one to return to.
      p.cameFrom = from;
    }
    return result;
  }
  if (recovering(w, p) || p.fall) return '';
  let c = occupiedCar(w, p);
  if (c?.sinking || c?.ramp) return '';
  if (key === 'use') key = action(w, p);
  if (!key) return '';
  // Changing clothes is not tied to a place, and whoever sits stays seated.
  const mate = partnerOrder(key);
  if (mate) return w.soloControls ? servePartner(p, mate, action(w, p)) : 'soloOnly';
  if (key.startsWith('kit:') && action(w, p) !== 'clothingStore') return buyClothes(p, key, false);
  // The stereo of a villa, see hifi.js. Nobody has to get up for it.
  if (/^hifi[0-3]$/.test(key)) return tuneHifi(w, p, +key[4]);
  if (key === 'coverUp' || key === 'uncover') {
    const bed = bedding(w, p);
    if (!bed || !bed.covered !== (key === 'coverUp')) return 'busy';
    if (key === 'coverUp') bed.covered = true;
    else delete bed.covered;
    return 'ok';
  }
  if (onBench(w, p)) {
    // Anything else starts by getting up.
    if (!leaveBench(w, p)) return 'busy';
    if (key === 'standUp' || key === 'wakeUp') return 'ok';
  }
  if (Object.hasOwn(gestures, key)) {
    if (!canGesture(w, p)) return 'busy';
    if (key === 'dance' && gestureOf(w, p)?.kind === key) stopGesture(w, p);
    else startGesture(w, p, key);
    return 'ok';
  }
  if (/^fm[0-3]$/.test(key) && c && c.driver === p.id) {
    c.fm = +key[2];
    return 'ok';
  }
  if (!p.drone && !aboard(w, p) && /^(style\.|buy\.|expand\.|lift$)/.test(key))
    return housing(w, p, key, placeWalker);
  if (!p.drone && !p.rest && !aboard(w, p)) {
    if (['portMenu', 'jet', 'speedboat', 'boardBoat', 'salvage'].includes(key)) {
      if (c || p.job || p.offer || p.activity || (reserved(w, p) && key !== 'salvage')) return 'busy';
      const result = boatCommand(w, p, key, placeWalker, credit);
      if (p.boat) stow(w, p);
      return result;
    }

    if (key === 'vault' && eventAction(w, p, c) === key) return key;
    if (
      /^(shift[012]|crew.*|abortEvent|race[01][012]|aid|care[012]|loadPatient|deliverPatient|detain|extinguish|handover|takeBag|loadBag|rally)$/.test(
        key,
      )
    ) {
      const res = eventCommand(w, p, c, key, { ...eventTools, free: (unit) => clearParking(w, unit) });
      if (/^(shift|aid)/.test(key) && res === 'ok') {
        stow(w, p);
        if (key === 'aid') pocket(p);
        else holster(p);
      }
      return res;
    }
    if (key === 'coralGT') {
      if (c || !close(p, garage(p), 8) || !(p.loot?.length >= 4) || p.owned.includes(key)) return 'busy';
      const g = garage(p);
      const reward = vehicle('coral' + ++w.serial, 'fordGT', g.x, g.z, g.a);
      if (!clearParking(w, reward)) return 'busy';
      Object.assign(reward, {
        owner: p.id,
        stored: true,
        bodyColor: 0xff684d,
        mods: { wing: true, neon: true, nitro: true },
      });
      p.owned.push(key);
      w.cars.push(reward);
      return 'delivered';
    }
    if (/^retrieve[0-3]$/.test(key) && !c && close(p, garage(p), 8)) {
      const index = +key.at(-1),
        g = garage(p),
        stored = p.storage?.[index] && { ...p.storage[index], ...pose(g.x, g.z, g.a) };
      if (!stored || !clearParking(w, stored)) return 'busy';
      w.cars.push(stored);
      p.storage.splice(index, 1);
      return 'ok';
    }
  }

  if (p.activity && ['reset', 'cancel'].includes(key)) {
    abandon(w, p, credit);
    if (key === 'cancel') return 'ok';
    c = occupiedCar(w, p);
  }
  if (
    p.activity &&
    !key.startsWith('fuel:') &&
    ![
      'refuel',
      'noFuel',
      'exit',
      'enter',
      'steal',
      'fast',
      'slow',
      'openDoor',
      'closeDoor',
      'enterBuilding',
      'leaveBuilding',
      'boost',
      'repair',
      'holster',
    ].includes(key)
  )
    return 'busy';

  if (['funRide', 'leaveRide', 'leaveQueue'].includes(key)) return rideCommand(w, p, key);
  if (key === 'snack') {
    const stall = action(w, p) === key && stallAt(p);
    if (!stall) return 'busy';
    if (p.cash < snackPrice) return 'poor';
    p.cash -= snackPrice;
    pocket(p);
    p.barItem = snacks[stall.kind];
    p.toastUntil = w.tick + 180;
    delete p.damage;
    delete p.healAt;
    return stall.kind === 'soda' ? 'cheers' : 'ateSnack';
  }
  if (snowGear(key) || key === 'takeLift' || key === 'skiStation' || /^run[123]$/.test(key))
    return skiCommand(w, p, key);
  if (key === 'liftUp' || key === 'liftDown') {
    if (action(w, p) !== key) return 'busy';
    stow(w, p);
    pocket(p);
    return takeSkyLift(w, p, walkers(w));
  }
  if (key === garageKey) {
    const res = rideToGarage(w, p, placeWalker);
    if (res === 'ok') stow(w, p);
    return res;
  }
  if (rideKey.test(key)) {
    return action(w, p) === 'elevator' ? takeElevator(w, p, key, placeWalker) : 'busy';
  }
  if (visitKeys.includes(key)) {
    if (action(w, p) !== key) return 'busy';
    const room = visit(p.floor);
    const a = room ? doorOf(room, p) : entranceAt(p);
    const level = room ? -1 : 0;
    const target = visitPose(a, level);
    if (!placeWalker(w, p, target, level < 0 ? 5 : 2)) return 'doorBlocked';
    stow(w, p);
    return 'ok';
  }
  if (key === 'grabCash') return action(w, p) === key ? grabCash(w, p) : 'busy';
  if (key.startsWith('mission:')) return startMission(w, p, key.slice(8));
  if (p.job?.mission === 'airlift') {
    if (key === 'cancel' && aboard(w, p)) {
      const plane = aboard(w, p);
      if (plane.airborne || plane.v >= 0.15) return 'stop';
      cancel(w, p);
      return 'ok';
    }
    if (['collectPlane', 'loadMail', 'unloadMail', 'returnAircraft', 'resumeFlight'].includes(key))
      return missionFlight(w, p, key);
    if (key === 'stopover') return 'busy';
  }
  if (['loadGoods', 'leaveCar', 'leaveTruck'].includes(key)) {
    if (!p.job?.mission || c?.driver !== p.id || action(w, p) !== key) return 'busy';
    if (key === 'loadGoods') {
      advanceMission(p.job);
      return 'goodsLoaded';
    }
    if (dismount(w, p, c) !== 'ok') return 'unsafe';
    remove(w, c);
    return completeMission(w, p);
  }
  if (
    aboard(w, p) ||
    pendingFlight(w, p) ||
    key.startsWith('ticket:') ||
    Object.hasOwn(aircraftTypes, key) ||
    ['airfield', 'boardAircraft', 'returnAircraft', 'flightSeat', 'stopover'].includes(key)
  )
    return flightCommand(w, p, key);
  if (key === 'recall') {
    p.drone = null;
    return 'ok';
  }
  if (p.drone && (key === 'slow' || key === 'fast')) {
    p.drone.fast = key === 'fast';
    return 'flightSpeed';
  }
  if (p.drone) return 'recall';
  if (key === 'holster') {
    holster(p);
    return 'ok';
  }
  if (key === 'reload' || key === 'reloadWheel')
    return p.drone || !p.ammo || (c && c.driver !== p.id) ? 'busy' : reload(w, p, c && key === 'reloadWheel' ? 'wheel' : !!c);
  // More rounds for a weapon somebody already has.
  if (key.startsWith('ammo-')) {
    const item = key.slice(5), spec = Object.hasOwn(weapons, item) && weapons[item];
    if (!spec || c || !p.ammo || action(w, p) !== spec.shop || !p.owned.includes(item)) return 'busy';
    const mag = roundsOf(p, item);
    if (mag.spare >= mostSpare(item)) return 'fullBag';
    if (p.cash < spec.refill) return 'poor';
    p.cash -= spec.refill;
    mag.spare = Math.min(mostSpare(item), mag.spare + spec.box);
    return 'rounds';
  }
  // Which weapon goes out of the window, at the wheel or beside Noa.
  if (key.startsWith('window-')) {
    const item = key.slice(7);
    if (c?.driver !== p.id || !(p.ammo ? windowChoices : wheelChoices)(p).includes(item)) return 'busy';
    delete p.reload;
    if (item === 'shared') delete p.pocket;
    else p.pocket = item;
    return 'ok';
  }
  if (key.startsWith('gun-') || key.startsWith('draw-')) {
    const item = key.slice(key.indexOf('-') + 1);
    if (c || p.boardChase || p.climb || p.rest || !Object.hasOwn(weapons, item)) return 'busy';
    const spec = weapons[item];
    if (key.startsWith('gun-')) {
      if (action(w, p) !== spec.shop || p.owned.includes(item)) return 'busy';
      if (p.cash < spec.price) return 'poor';
      p.cash -= spec.price;
      p.owned.push(item);
    } else if (!p.owned.includes(item)) return 'busy';
    // Skis and snowboards need both hands.
    if (snowGear(equipment(w, p))) stow(w, p);
    stopGesture(w, p);
    holster(p);
    p.weapon = item;
    return 'armed';
  }
  if (key === 'rangeStop') {
    if (!trainingOf(w, p)) return 'busy';
    endTraining(w, p);
    return 'ok';
  }
  if (key.startsWith('range-')) {
    const gun = key.slice(6), spot = laneAt(p);
    if (c || !w.training || clubAction(w, p) !== 'rangeMenu' || !armsFor(weapons, spot.lane).includes(gun)) return 'busy';
    const other = seriesOn(w, spot.club, spot.lane.index);
    if (other && other !== trainingOf(w, p)) return 'laneTaken';
    endTraining(w, p);
    stow(w, p);
    const at = standAt(spot);
    if (clearStep(w, p, at.x, at.z, walkers(w))) Object.assign(p, at);
    beginTraining(w, p, spot, gun);
    return 'rangeStarted';
  }
  if (key === 'rob') {
    const target = !c && !p.boardChase && !isIndoors(p) && victim(w, p);
    return target ? rob(w, p, target) : 'busy';
  }
  if (key === 'reset') {
    const dest = mainHome(p);
    if (dest) {
      relocatePlayer(w, p, dest);
      return 'ok';
    }
    const h = home(p.lot);
    relocatePlayer(w, p, pose(h.x + 7, h.z + 15.5));
    return 'ok';
  }
  if (snowGear(equipment(w, p)) && p.v > 2 && (key === 'roller' || key === 'skate')) return 'skiStop';
  if (!c && equipment(w, p) && !snowGear(equipment(w, p)) && (key === 'slow' || key === 'fast')) {
    p.skateFast = key === 'fast';
    return 'skateSpeed';
  }
  if (
    !c &&
    (p.boardChase || ['roller', 'skate', 'takeBoard', 'stealBoard', 'dropBoard', 'returnBoard'].includes(key))
  )
    return skateCommand(w, p, key);
  if (c?.passenger === p.id) {
    if (key === 'exit' && action(w, p) === 'exit') {
      const result = dismount(w, p, c);
      if (result !== 'ok') delete c.stopRequested;
      return result;
    } else if (key === 'requestStop' || key === 'cancelStop') {
      if (key === 'requestStop') c.stopRequested = true;
      else delete c.stopRequested;
      return 'ok';
    } else if (key === 'slide') {
      if (!canSlide(w, p, c)) return 'busy';
      releaseSeat(c);
      return command(w, p, 'enter');
    } else return 'riding';
  }
  if (key === 'boost') {
    if (!c?.mods?.nitro || c.nitroReady > w.tick) return 'busy';
    c.nitroUntil = w.tick + 5 / dt;
    c.nitroReady = c.nitroUntil + 15 / dt;
    return 'ok';
  }
  if (key.startsWith('led:')) {
    const kit = parseNeon(key);
    if (!kit || !c?.mods?.neon || c.driver !== p.id || c.wreck) return 'busy';
    if (Math.abs(c.v) > 1) return 'stop';
    c.mods.neon = kit;
    if (action(w, p) === 'tuning') rememberNeon(p, c, kit);
    return 'neonSaved';
  }
  if (key === 'tuning' || key.startsWith('fit-')) {
    if (action(w, p) !== 'tuning') return 'busy';
    if (key === 'tuning') return key;
    if (!c) return 'busy';
    return fit(p, c, key);
  }
  if (
    key.startsWith('track-') ||
    key.startsWith('car:') ||
    ['speedway', 'carRental', 'rentCar', 'returnCar'].includes(key)
  )
    return rentalCommand(w, p, key);
  if (key === 'truckCompany' || Object.hasOwn(truckingPay, key)) {
    if (p.job || p.offer || action(w, p) !== 'truckCompany') return 'busy';
    return key === 'truckCompany' ? key : hireDriver(w, p, key);
  }
  if (['winch', 'deliverCar', 'deliverLoad'].includes(key)) {
    if (!c || c.driver !== p.id || action(w, p) !== key) return 'busy';
    return truckingAction(w, p, c, key);
  }
  if (key === 'loadCar' || key === 'unloadCar') {
    const truck = startTransfer(w, p, c, key);
    if (!truck) return 'rampBlocked';
    if (theft(truck)) {
      truck.stolen = p.id;
      sentence(p, 'theft');
      report(w, p, truck);
    }
    sync(p, truck);
    return 'ok';
  }
  if (key === 'ride') {
    const car = availableSeat(w, p);
    if (!car) return 'busy';
    stow(w, p);
    car.passenger = p.id;
    syncPose(p, car);
    return 'ok';
  }
  if (key === 'bus' && action(w, p) === 'bus') return 'bus';
  if (!c && (key.startsWith('busRide:') || key.startsWith('busDrive:'))) {
    const bus = nearbyBus(w, p);
    if (!bus || action(w, p) !== 'bus' || key.slice(key.indexOf(':') + 1) !== bus.id) return 'busy';
    if (key.startsWith('busRide:')) {
      if (bus.passenger || (!bus.ai && !bus.driver)) return 'busy';
      stow(w, p);
      bus.passenger = p.id;
      if (bus.ai) bus.waitUntil = Math.min(bus.waitUntil, w.tick + 45);
    } else {
      if (lines[bus.line] === shuttle || bus.driver || p.job || p.offer) return 'busy';
      stow(w, p);
      pullOut(w, bus, walkers(w));
      if (bus.stolen !== p.id) {
        sentence(p, 'theft');
        report(w, p, bus);
      }
      bus.stolen = bus.driver = p.id;
      bus.ai = false;
      delete bus.idleSince;
      bus.braking = false;
      p.job = { id: 'b' + ++w.serial, kind: 'busDriver', car: bus.id, goal: nextStop(bus), reward: stopPay };
    }
    syncPose(p, bus);
    return 'busBoarded';
  }
  if (key === 'serveStop' && action(w, p) === 'serveStop') {
    if (!credit(p, p.job.id, p.job.reward)) return 'busy';
    c.v = 0;
    if (c.stopRequested && c.passenger) dismount(w, w.players[c.passenger], c);
    c.stop = following(c);
    p.job.id = 'b' + ++w.serial;
    p.job.goal = nextStop(c);
    return 'stopPaid';
  }
  if (key === 'removePack' || key === 'wearPack') {
    if (packAction(houseAt(p.x, p.z, 0, 2), p) !== key) return 'busy';
    if (key === 'removePack') p.packOff = true;
    else delete p.packOff;
    return 'ok';
  }
  if (key === 'sit' || key === 'sleep') {
    if (action(w, p) !== key) return 'busy';
    const { x, y, z, a, floor } = p;
    if (floor === 'G' || visit(floor) || houseAt(x, z, 0, 2)?.villa) {
      const { score, far, ...seat } = seatNear(w, p);
      pocket(p);
      Object.assign(p, { x: seat.x, z: seat.z, y: seat.y, a: seat.a });
      startGesture(w, p, 'bench', { ...seat, from: { x, y, z, a, floor } });
      return 'ok';
    }
    const others = walkers(w).filter((q) => q !== p && Math.abs(q.y - y) < 1.5);
    const place = restPose(houseAt(x, z), p, key, (at) => others.some((q) => dist(q, at) < 0.6));
    if (!place) return 'busy';
    p.rest = { kind: key, x, y, z, a, floor };
    pocket(p);
    Object.assign(p, place);
    delete p.toastUntil;
    return 'ok';
  }
  if (key === 'standUp' || key === 'wakeUp') {
    // Reuse the free-space search if someone has occupied the original spot.
    return action(w, p) === key && placeWalker(w, p, p.rest, 2) ? 'ok' : 'busy';
  }
  if (key === 'eat') {
    if (action(w, p) !== key) return 'busy';
    pocket(p);
    p.barItem = 'apple';
    p.toastUntil = w.tick + 120;
    delete p.damage;
    delete p.healAt;
    return 'ate';
  }
  if (key === 'fridge') return action(w, p) === key ? key : 'busy';
  if (fridgeMenu.includes(key)) {
    // A beer already in hand can be finished anywhere.
    const open = action(w, p) === 'fridge';
    if (!open && !(key === 'drinkBeer' && withBeer(w, p))) return 'busy';
    pocket(p);
    p.barItem = { sandwich: 'sandwich', drinkBeer: 'bottle', carryBeer: 'carriedBeer' }[key];
    p.toastUntil = w.tick + (key === 'carryBeer' ? beerTicks : 180);
    if (key === 'carryBeer') return 'beerInHand';
    if (key === 'drinkBeer') return 'cheers';
    delete p.damage;
    delete p.healAt;
    return 'ateSandwich';
  }
  if (key === 'putBeer') {
    if (!withBeer(w, p)) return 'busy';
    delete p.toastUntil;
    return 'ok';
  }
  if (key === 'jumpOff') {
    if (action(w, p) !== key) return 'busy';
    vaultRail(w, p);
    return 'ok';
  }
  if (key === 'climbUp' || key === 'climbDown' || key === 'slideDown') {
    if (action(w, p) !== key) return 'busy';
    if (key === 'slideDown') p.climb.slide = true;
    else {
      stow(w, p);
      pocket(p);
      startClimb(p, ladderAt(p));
    }
    return key;
  }
  if (['openDoor', 'closeDoor', 'openWindow', 'closeWindow'].includes(key)) {
    if (!w.houseDoors || action(w, p) !== key) return 'busy';
    const cell = cellAt(p);
    if (cell >= 0) return toggleCell(w, cell);
    const room = visit(p.floor);
    if (room) {
      const { index, door } = leafNear(room, p);
      if (key === 'closeDoor' && walkers(w).some((q) => inLeaf(room, door, q, radius))) return 'doorBlocked';
      toggleLeaf(w, room, index);
      return 'ok';
    }
    const house = houseAt(p.x, p.z, 2.8);
    const door = nearbyDoor(house, p);
    if (key === 'closeDoor' && walkers(w).some((q) => inDoorway(house, door, q, radius)))
      return 'doorBlocked';
    w.houseDoors[house.lot] ^= door.bit;
    return 'ok';
  }
  if (
    key === 'drone' &&
    !c &&
    !isIndoors(p) &&
    !inside(p) &&
    !inBarberShop(p) &&
    !inClothingStore(p) &&
    !inMall(p) &&
    !inAgency(p) &&
    !inBank(p) &&
    !inLawOffice(p) &&
    !barRoom(p) &&
    !hills(p.x, p.z)
  ) {
    // Launch below low overpasses. Do not place a rotor inside a facade.
    let altitude = 5;
    while (altitude >= 2 && flightBlocked(p.x, p.y + altitude, p.z, 0.55, w.liftRides)) altitude -= 0.5;
    if (altitude < 2) return 'flightBlocked';
    stow(w, p);
    p.drone = { ...pose(p.x, p.z, p.a), y: p.y + altitude, fast: false };
    return 'ok';
  }
  if (key === 'open' && action(w, p) === 'open') {
    w.doors = true;
    return 'ok';
  }
  if (key.startsWith('hair:')) return action(w, p) === 'barber' ? styleHair(p, key) : 'busy';
  if (key.startsWith('me:')) return shapeLook(p, key, action(w, p) === 'barber');
  if (key.startsWith('kit:')) return action(w, p) === 'clothingStore' ? buyClothes(p, key) : 'busy';
  if (key.startsWith('own-') && !c) return w.market ? buyUsed(w, p, key.slice(4)) : 'busy';
  if (key === 'legalize' && !c) return w.market ? legalize(w, p, salePrice) : 'busy';
  if (key === 'installGps' && !c) return w.market ? fitGps(w, p) : 'busy';
  if ((key === 'fullService' || /^(dye|all)-v/.test(key)) && !c) {
    const wrap = parseWrap(key, p.sign);
    if (!w.market || (!wrap && key !== 'fullService')) return 'busy';
    const result = key.startsWith('dye') ? paintHere(w, p, wrap) : fullService(w, p, salePrice, wrap);
    if (['repainted', 'fullReady'].includes(result)) delete p.sign;
    return result;
  }
  if (['order', 'dealer', 'usedCars', 'armory', 'barber', 'clothingStore', 'blackMarket', 'barMenu', 'rangeMenu', 'rangeDesk', 'hotelDesk', 'agency', 'bankOffice', 'lawyer'].includes(key) && action(w, p) === key)
    return key;
  if (key === 'acquit') return action(w, p) === 'lawyer' ? acquit(w, p) : 'busy';
  // The tablet works anywhere, also in a car. Whoever is under arrest or hurt has no hand free.
  if (key.startsWith('iv:')) return inCustody(p) || p.fall || p.rescue || p.hospitalUntil ? 'busy' : investCommand(w, p, key);
  if (key === 'refuel' || key === 'noFuel') return action(w, p) === key ? key : 'busy';
  if (key.startsWith('fuel:')) return w.fuel ? fuelCommand(w, p, c, key) : 'busy';
  if (key.startsWith('st:')) return !c && atCounter(w, p) ? stationCommand(w, p, key, playDay) : 'busy';
  if (key.startsWith('re:')) return c || aboard(w, p) ? 'busy' : estateCommand(w, p, key);
  if (key.startsWith('stay:')) return action(w, p) === 'hotelDesk' ? hotelCommand(w, p, key) : 'busy';
  if (key === 'greet' || key === 'throwOut') return action(w, p) === key ? guestCommand(w, p, key, walkers(w)) : 'busy';
  if (key === 'bar' || key === 'leaveBar') {
    const entering = key === 'bar';
    const venue = barAt(p);
    if (!venue || action(w, p) !== (entering ? 'bar' : 'barMenu')) return 'busy';
    // Use the usual pedestrian checks so simultaneous arrivals never overlap.
    const to = entering ? barInside(venue) : barOutside(venue), target = pose(to.x, to.z, to.a);
    if (!placeWalker(w, p, target, 4)) return 'busy';
    stow(w, p);
    return entering ? 'bar' : 'ok';
  }
  if (key === 'drink' || Object.hasOwn(barPrices, key)) {
    if (action(w, p) !== 'barMenu' || (key !== 'drink' && !menus[barAt(p).kitchen].includes(key))) return 'busy';
    if (key !== 'drink') {
      if (p.cash < barPrices[key]) return 'poor';
      p.cash -= barPrices[key];
    }
    p.barItem = key;
    p.toastUntil = w.tick + 180;
    return key === 'drink' ? 'cheers' : key;
  }
  if (key.startsWith('buy-') && !c && atDealer(p)) {
    if (!dealerOpen(w.hour)) return 'dealerClosed';
    const [type, code, ...extra] = key.slice(4).split('-');
    const colors = paintOptions(type);
    // The picker sends a palette index for orders above the room's 18-character limit.
    const paint = colors && /^\d$/.test(code) ? Object.keys(colors)[code] ?? '' : code;
    if (extra.length || (paint !== undefined && (!colors || !Object.hasOwn(colors, paint)))) return 'busy';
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
      car.fuel = 1;
      Object.assign(car, dealerModel(type));
      if (type === 'car') car.sedan = true;
      if (colors) car.paint = paint ?? Object.keys(colors)[0];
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
    stow(w, p);
    const occupied = !!driverOf(w, c), people = walkers(w);
    pullOut(w, c, people);
    if (theft(c)) {
      c.stolen = p.id;
      sentence(p, 'theft');
      if (isCar(c) && !isHeavy(c)) {
        c.fast = true;
        stolenCar(w, c, occupied, people);
      } else report(w, p, c);
      delete c.exhibit;
      delete c.sale;
      delete c.forTheft;
    }
    if (p.job?.mission && p.job.car === c.id) {
      delete p.job.parked;
      if (!p.job.stage) advanceMission(p.job);
    }
    if (c.rental) c.collected = true;
    c.ai = false;
    for (const key of ['loop', 's', 'shift']) delete c[key];
    c.braking = false;
    c.driver = p.id;
    // Storage reserves a space for the player, but does not legalize the car.
    if (c.stolen && c.stored && isCar(c) && !isHeavy(c)) delete c.owner;
    delete c.recover;
    c.stored = false;
    c.v = 0;
    sync(p, c);
    return 'ok';
  }
  if (key === 'cancel' && p.job?.mission && c?.loan && Math.abs(c.v) >= 1) return 'stop';
  if (key === 'cancel' && c?.type === 'bus') return Math.abs(c.v) < 1 ? dismount(w, p, c) : 'stop';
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
    if (['car', 'tesla', 'modely', 'cybertruck'].includes(key)) {
      if (!spawn(w, p, key, false)) return 'busy';
    } else {
      if (p.owned.includes(key)) return 'busy';
      if (key === 'outfit') {
        buyRedJacket(p);
        return 'ok';
      }
      p.owned.push(key);
    }
    p.cash -= prices[key];
    return 'ok';
  }
  if (key === 'handoff') {
    const car = handoffCar(w, p, c);
    if (!car || !credit(p, p.offer.id, p.offer.price)) return 'busy';
    remove(w, car);
    intake(w, car);
    p.offer = null;
    p.v = 0;
    return 'paid';
  }
  if (!c || Math.abs(c.v) > 1) return 'stop';
  if (key === 'park' && !isHeavy(c) && close(c, garage(p), garage(p).reach) && !c.loan && !c.passenger) {
    let g = garage(p);
    const parked = { ...c, ...pose(g.x, g.z, g.a) };
    const existing = w.cars.find((o) => o !== c && o.stored && o.owner === p.id && dist(o, g) < 2);
    if (existing && (p.storage?.length || 0) < (p.slots || 1) - 1 && !p.offer) {
      if (dismount(w, p, c) !== 'ok') return 'unsafe';
      w.cars.splice(w.cars.indexOf(c), 1);
      (p.storage ??= []).push({ ...c, ...pose(g.x, g.z, g.a), stored: true, owner: p.id });
      return 'park';
    }
    if (!free(w, parked, g.x, g.z) || contact(parked, walkers(w))) return 'busy';
    if (dismount(w, p, c) !== 'ok') return 'unsafe';
    Object.assign(c, pose(g.x, g.z, g.a), { stored: true, owner: p.id });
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
      ...saleQuote(c),
    };
    return 'offer';
  }
  if (key === 'no') {
    p.offer = null;
    return 'ok';
  }
  if (key === 'yes' && p.offer?.car === c.id) {
    p.offer.accepted = true;
    p.offer.goal = closestYard(c);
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
  if (c.type !== 'bus' && !p.job && !p.offer && ['race', 'taxi', 'heist'].includes(key) && !c.loan) {
    let race = key === 'race';
    p.job = {
      kind: key,
      id: 'j' + ++w.serial,
      car: c.id,
      goal: race ? start : key === 'taxi' ? office : closestYard(c),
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
  for (let k = 0; k < 18; k++) {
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

// A few centimetres of bumper overlap can produce a perfectly frontal
// normal on box-shaped bodies. Let the rounded corner slip past if the
// adjacent space is clear, without passing through solid geometry.
function cornerContact(w, c, people, incoming, normal, blocked, step) {
  if (Math.cos(normal - incoming) < 0.92) return normal;
  const reach = Math.min(halfWidth(c) * 0.24, Math.abs(c.v) * step * 0.5);
  for (const side of [-1, 1]) {
    const x = c.x - side * reach * Math.sin(incoming);
    const z = c.z + side * reach * Math.cos(incoming);
    if (blocked(x + 0.03 * Math.cos(incoming), z + 0.03 * Math.sin(incoming))) continue;
    if (!clearBody(w, c, people, x, z, c.a)) continue;
    c.x = x;
    c.z = z;
    return incoming - side * 1.25;
  }
  return normal;
}

// Integrate a short impact impulse independently of throttle and gear.
function settleImpact(w, c, people, step) {
  const { x: dx, z: dz } = c.recoil;
  const decay = Math.exp(-6 * step);
  const x = c.x + (dx * (1 - decay)) / 6;
  const z = c.z + (dz * (1 - decay)) / 6;
  const road = clearBody(w, c, people, x, z, c.a);
  if (!road || w.aircraft?.some((o) => !o.crew.length && vehicleBlocks(c, o, x, z, road.y, c.a))) {
    delete c.recoil;
    return;
  }
  c.x = x;
  c.z = z;
  c.y = road.y;
  if (Math.hypot(dx, dz) * decay < 0.08) delete c.recoil;
  else c.recoil = { x: dx * decay, z: dz * decay };
}

function collide(w, c, travel, normal, hits, other) {
  const speed = Math.abs(c.v), heading = travel + (c.v < 0 ? PI : 0);
  const fraction = clamp(Math.cos(normal - travel) * Math.sign(c.v), 0, 1);
  const light = isCar(c) && !isHeavy(c);
  const movable =
    light && other && isCar(other) && !isHeavy(other) && !other.patients && !other.race &&
    !other.exhibit && !other.sinking && !other.wreck && !other.loop && !other.police;
  const rolling = other && !other.crew && !other.wreck;
  const otherTravel = rolling ? travelHeading(other) : 0;
  const alignment = rolling ? Math.cos(otherTravel - normal) : 0;
  const otherSpeed = rolling ? (other.v || 0) * alignment : 0;
  const impact = Math.max(0, speed * fraction - otherSpeed);
  const share = movable ? bodyMass(c) / (bodyMass(c) + bodyMass(other)) : 0;
  const side = Math.sin(normal - c.a);
  // Hard enough to throw the car off its line. See ricochet.js.
  const hard = isCar(c) && impact >= hardSpeed;
  if (hits) strike(w, c, hits, impact);
  else {
    if (impact > 1) c.impact = { tick: w.tick, speed: impact, metal: true, ...(other && !other.crew && { car: true }) };
    if (impact >= 6) dent(c, impact, Math.sign(c.v), side * 0.88);
  }
  resetHandling(c);
  if (movable && impact >= 3) {
    other.impact = { speed: impact, tick: w.tick, metal: true };
    // Resolve both cars from their incoming velocities. Otherwise the first
    // driver's step can stop the oncoming car before its own wreck check.
    const oncoming = otherSpeed < 0;
    const crash = severe(c, speed - Math.max(0, otherSpeed), fraction);
    const before = { ...other };
    if (oncoming && severe(other, Math.abs(other.v), Math.abs(alignment))) {
      wreck(w, other, { speed: Math.abs(other.v), travel: otherTravel, normal: normal + PI, other: c });
      // What c ran into is the car as it was, not the one already in the air.
      if (crash) return wreck(w, c, { speed, travel: heading, normal, other: before });
    } else if (crash ? !loose(other) : !hard) {
      const push = Math.min(10, impact * share * 0.85);
      if (crash) {
        // Somebody is inside: the car is knocked away, not thrown in the air.
        const w0 = impact * share, u = Math.cos(otherTravel) * other.v, v = Math.sin(otherTravel) * other.v;
        shove(w, other, { x: u + Math.cos(normal) * w0, z: v + Math.sin(normal) * w0, w: 2.4 * Math.sin(other.a - normal) });
      } else other.recoil = { x: Math.cos(normal) * push, z: Math.sin(normal) * push };
      if (oncoming && !crash) other.v *= 1 - Math.abs(alignment);
      if (impact >= 6) dent(other, impact * share, -Math.cos(other.a - normal), Math.sin(other.a - normal));
    }
  }
  if (severe(c, speed - Math.max(0, otherSpeed), fraction)) {
    const thrown = other && loose(other);
    wreck(w, c, { speed, travel: heading, normal, hits, other });
    if (thrown && isCar(other)) dent(other, speed * 0.6, -Math.cos(other.a - normal), Math.sin(other.a - normal));
    return;
  }
  if (hits?.every((o) => (o.kind === 'bridge' || o.kind === 'riverfront') && w.broken[o.id])) {
    c.v *= 0.6;
    return;
  }
  if (hard) {
    ricochet(w, c, { travel: heading, normal, hits, other }, (x, z, a) => clearBody(w, c, walkers(w), x, z, a));
    return;
  }
  if (!isCar(c) && impact >= unseating && fraction > 0.5) return unseat(w, c, impact, heading, normal, other);
  if (c.type === 'bike' || fraction > 0.98 || speed < 0.6) {
    const following = otherSpeed > 0 && Math.abs(alignment) > 0.9;
    c.v = following ? Math.sign(c.v) * Math.min(speed, otherSpeed) * 0.95 : 0;
    if (light && impact >= 3) {
      const bounce = Math.min(5, impact * (0.18 - share * 0.1));
      c.recoil = { x: -Math.cos(normal) * bounce, z: -Math.sin(normal) * bounce };
    }
    c.braking = true;
    return;
  }
  // Preserve most of the tangent velocity. Only the normal component
  // reverses, with more rebound at higher approach speeds.
  const tangent = Math.sin(travel - normal) * 0.96;
  const reflected = -Math.cos(travel - normal) * (0.22 + Math.min(0.26, impact / 100));
  c.v *= Math.hypot(tangent, reflected);
  c.bounce = normal + Math.atan2(tangent, reflected);
}

function clearBody(w, c, people, x, z, a) {
  const next = { ...c, x, z, a };
  const road = floor(c, x, z, true);
  if (road?.id !== c.floor || barrierContact(next, road)) return;
  next.y = road.y;
  if (
    (c.floor === 'G' && (blockedGround(next) || bumperTouches(next, next.x, next.z, c))) ||
    roadsideHits(w, next).length ||
    !free(w, next, x, z) ||
    contact(next, people)
  )
    return;
  return road;
}

// Let the body follow the new velocity without swinging the tail through
// the object we just grazed, a nearby pedestrian or the opposite rail.
function alignBounce(w, c, people, step) {
  const delta = c.bounce - c.a;
  const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
  const a = c.a + clamp(turn, -4 * step, 4 * step);
  if (!clearBody(w, c, people, c.x, c.z, a)) return;
  c.a = a;
  if (Math.abs(turn) <= 4 * step) delete c.bounce;
}

function hospitalize(w, patient, source) {
  rescue(w, patient, source);
  // Paid on the way out, with everything else they owe.
  patient.hospitalDue = hospitalFee;
  standDown(w, patient);
  patient.wanted = 0;
}
// A scrape at top speed should still be a scrape. Require an angle of at least
// 30 degrees to the surface, measured from actual travel.
const severe = (c, speed, fraction) => isCar(c) && speed > severeSpeed && fraction >= 0.5;
// tumble.js takes over from here: speed, angle and obstacle decide the rest.
function wreck(w, c, crash) {
  const state = overturn(w, c, crash);
  const side = Math.sin(crash.normal - crash.travel);
  resetHandling(c);
  c.v = c.pitch = c.heave = c.spring = 0;
  c.wreck = state;
  c.damage = 1;
  c.dents = { front: { depth: 1, offset: side }, rear: { depth: 0.85, offset: -side } };
  wreckOccupants(w, c);
}

function wreckOccupants(w, c) {
  delete c.loan;
  delete c.rental;
  for (const id of [c.driver, c.passenger]) {
    const patient = w.players[id];
    // Predictions have no access to another player's account.
    if (!id || !patient || patient.cash === undefined || patient.hospitalUntil) continue;
    hospitalize(w, patient, c);
    if (patient.job?.car === c.id) {
      if (patient.job.mission) patient.missionResult = { at: w.tick, reward: 0 };
      if (c.wreck.shot) cancel(w, patient);
      else patient.job = null;
    }
    if (patient.offer?.car === c.id) patient.offer = null;
    syncPose(patient, c);
  }
}

function crashAircraft(w, craft) {
  if (craft.mission)
    for (const p of Object.values(w.players))
      if (p.job?.id === craft.mission) {
        p.job = null;
        p.missionResult = { at: w.tick, reward: 0 };
      }
  for (const id of craft.crew) {
    const patient = w.players[id];
    if (!patient || patient.cash === undefined || patient.hospitalUntil) continue;
    patient.v = 0;
    patient.airCrash = w.tick;
    hospitalize(w, patient, craft);
  }
}

function destroyTarget(w, c) {
  if (c.crew) {
    crashAircraft(w, c);
    w.aircraft.splice(w.aircraft.indexOf(c), 1);
    (w.airRepairs ??= []).push({ field: c.field, type: c.type, at: w.tick + 900 });
    return;
  }
  if (c.police) {
    // Whoever was inside is lost with it. It is still a police car, burnt out.
    mourn(w, c);
    c.police = 'off';
    delete c.path;
    c.cops = 0;
  }
  if (c.cargo) {
    const load = w.cars.find((o) => o.id === c.cargo);
    delete c.cargo;
    delete c.ramp;
    if (load) {
      delete load.carrier;
      delete load.onRamp;
      load.damage = 1;
      destroyTarget(w, load);
    }
  }
  resetHandling(c);
  delete c.slain;
  c.ai = false;
  c.v = 0;
  c.wreck = { tick: w.tick, sign: 1, speed: 0, dx: 0, dz: 0, shot: true };
  wreckOccupants(w, c);
  for (const player of Object.values(w.players)) {
    if (player.offer?.car === c.id) player.offer = null;
    if (player.job?.car === c.id || player.job?.target === c.id) {
      if (player.job.mission) player.missionResult = { at: w.tick, reward: 0 };
      cancel(w, player);
    }
  }
}

function discharge(w, p) {
  if (!placeWalker(w, p, pose(hospital.x, hospital.z, PI / 2), 20)) return;
  if (w.dealerReturns?.some((entry) => entry.rescue === p.rescue)) p.towedAt = w.tick;
  const c = occupiedCar(w, p);
  if (c?.driver === p.id) delete c.driver;
  if (c?.passenger === p.id) releaseSeat(c);
  delete p.hospitalUntil;
  delete p.airCrash;
  p.dischargedAt = w.tick;
  present(w, p, 'hospital', p.hospitalDue ?? 0);
  delete p.hospitalDue;
}

const openWater = (x, z) => river(x, z) && !bridge(x, z);

// Return the same vehicle and occupants to an unoccupied stretch of bank.
// A crossing or a tree may be directly behind the point of entry.
function tow(w, c) {
  const origin = c.sinking || c;
  if (lake(origin.x, origin.z)) return haulOut(w, c, origin);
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
// The same at the lake: up over the beach, a little further along where it is taken.
function haulOut(w, c, origin) {
  const people = walkers(w);
  for (let i = 0; i < 80; i++) {
    const a = i * 2.4, r = i * 3, { x, z, out } = ashore(origin.x + r * Math.cos(a), origin.z + r * Math.sin(a));
    const q = { ...c, ...pose(x, z, Math.atan2(out.z, out.x)) };
    if (river(x, z) || blockedGround(q) || roadsideHits(w, q).length || !free(w, q, x, z) || contact(q, people)) continue;
    Object.assign(c, q, { pitch: 0, heave: 0, braking: false });
    delete c.sinking;
    delete c.wheelsUp;
    resetHandling(c);
    if (w.players[c.driver]) sync(w.players[c.driver], c);
    return;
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

// Horizontal and vertical speeds are in m/s. Keep inertia in world space
// so a yaw change alone cannot instantly redirect the aircraft.
function fly(q, go, side, lift, step, rides) {
  const speed = q.fast ? 32 : 10;
  const scale = speed / Math.max(1, Math.hypot(go, side));
  const c = Math.cos(q.a),
    s = Math.sin(q.a);
  const response = 1 - Math.exp(-step * (go || side ? 5 : 9));
  let vx = (q.vx || 0) + ((go * c - side * s) * scale - (q.vx || 0)) * response;
  let vz = (q.vz || 0) + ((go * s + side * c) * scale - (q.vz || 0)) * response;
  let vy = (q.vy || 0) + (lift * speed * 0.5 - (q.vy || 0)) * (1 - Math.exp(-step * 8));
  if (Math.hypot(vx, vz) < 0.01) vx = vz = 0;
  if (Math.abs(vy) < 0.01) vy = 0;
  // Resolve lift independently, so even when facing a wall it is
  // possible to climb out or slide sideways along the facade.
  const ground = height(q.x, q.z);
  const y = clamp(q.y + vy * step, ground + 2, ground + 200);
  if (y !== q.y && !flightBlocked(q.x, y, q.z, 0.55, rides)) q.y = y;
  else vy = 0;
  if (vx && !flightBlocked(q.x + vx * step, q.y, q.z, 0.55, rides)) q.x += vx * step;
  else vx = 0;
  if (vz && !flightBlocked(q.x, q.y, q.z + vz * step, 0.55, rides)) q.z += vz * step;
  else vz = 0;
  const base = height(q.x, q.z);
  q.y = clamp(q.y, base + 2, base + 200);
  q.pitch = (-0.26 * (vx * c + vz * s)) / 32;
  q.lean = (0.3 * (vz * c - vx * s)) / 32;
  Object.assign(q, { vx, vy, vz, v: Math.hypot(vx, vz) });
}

// The room server shares this allowlist with the simulation. Steering
// profiles are discrete choices, not axes that can be clamped to [-1, 1].
const inputAxes = ['go', 'side', 'lift', 'turn', 'yaw', 'brake', 'run'];
export function roomInput(message) {
  const input = {};
  for (const key of inputAxes) input[key] = clamp(Number(message[key]) || 0, -1, 1);
  if ([0, 1, 2, arcadeSteering].includes(message.steering)) input.steering = message.steering;
  if (message.pilot === 1) input.pilot = 1;
  if (message.rev === 1) input.rev = 1;
  if (message.jump === 1) input.jump = 1;
  if (message.aim === 1) input.aim = 1;
  if (message.guard === 1) input.guard = 1;
  if (message.hit === 1 || message.hit === 2) input.hit = message.hit;
  // Out of the window of a car, see drive-by.js.
  if (message.window === 1) {
    for (const key of ['at', 'tilt']) input[key] = clamp(Number(message[key]) || 0, -1, 1);
    input.window = 1;
    if (message.shoot === 1) input.shoot = 1;
  }
  // The bend that lane assist follows, no tighter than a street corner.
  if (Number.isFinite(message.arc)) input.arc = clamp(message.arc, -0.25, 0.25);
  return input;
}

// Only the responsible driver's impact can start a pursuit.
function blame(w, p, hit, speed) {
  if (!hit.fall || speed < fatalSpeed) return;
  hit.fall.fatal = true;
  hit.fall.by = p.id;
  report(w, p, hit, true);
}
function leaveQuay(c, travel) {
  const end = c.v < 0 ? -1 : 1;
  const speed = end * clamp(Math.abs(c.v), 3.8, 24);
  c.sinking = { x: c.x, z: c.z, y: c.y, dx: speed * Math.cos(travel), dz: speed * Math.sin(travel), end, time: 0 };
  c.v = c.heave = 0;
  c.damage = clamp(c.damage + impactDamage(c, 0.45), 0, 1);
  resetHandling(c);
}
// A motorcycle or a bicycle stops and its riders do not. They fly on over what
// it hit and slide along the ground, and the machine tumbles beside them.
const unseating = 6,
  hardLanding = 80 / 3.6;
function unseat(w, c, impact, travel, normal, other) {
  const speed = Math.abs(c.v), n = 1.25 * impact;
  const along = { x: Math.cos(travel), z: Math.sin(travel) };
  const riders = [c.driver, c.passenger].map((id) => w.players[id]).filter(Boolean);
  const tip = 1.6 * (Math.sign(c.lean || Math.sin(travel - normal)) || (w.tick % 2 ? 1 : -1));
  delete c.driver;
  if (c.passenger) releaseSeat(c);
  resetHandling(c);
  const damage = clamp((c.damage || 0) + impactDamage(c, impact / 45), 0, 0.9);
  loosen(
    w, c,
    [along.x * speed - Math.cos(normal) * n, 1.4 + impact * 0.05, along.z * speed - Math.sin(normal) * n],
    // It tips to the side it leaned to, while the blow turns it and lifts the tail.
    [
      Math.sin(normal) * 0.06 * impact + Math.cos(c.a) * tip,
      2.4 * Math.sin(normal - travel),
      -Math.cos(normal) * 0.06 * impact + Math.sin(c.a) * tip,
    ],
  );
  if (other) jolt(w, other, normal, impact, bodyMass(c) + 0.08 * riders.length, c);
  c.wreck.dropped = true;
  c.damage = damage;
  for (const p of riders) {
    const pace = Math.min(speed * 0.72, 13);
    Object.assign(p, { v: 0, a: travel, drone: null });
    p.fall = { tick: w.tick, a: travel, push: { x: along.x * pace, z: along.z * pace }, own: true };
    if (impact >= hardLanding) p.fall.fatal = true;
    if (canLeap(w, p) && (p.floor === 'G' || elevated(p.floor))) {
      p.y += 0.85;
      w.jumps[p.lot] = { vy: Math.min(4, 1.8 + impact * 0.09), at: w.tick, base: groundBelow(p) };
    }
  }
}
// The rest of the way of somebody who was thrown off.
function skidAlong(w, p, people, step) {
  const { push } = p.fall, speed = Math.hypot(push.x, push.z);
  const before = { x: p.x, z: p.z };
  walk(w, p, push.x * step, push.z * step, people, step);
  const moved = Math.hypot(p.x - before.x, p.z - before.z);
  // Something stopped the slide, or friction did.
  const left = moved < speed * step * 0.2 ? 0 : speed - (airborne(w, p) ? 0 : 11 * step);
  if (left <= 0.3) delete p.fall.push;
  else Object.assign(push, { x: (push.x * left) / speed, z: (push.z * left) / speed });
}
// Knocked off course. The wheels have no say until the car stops sliding.
function spinOut(w, p, c, input, turn, step, people) {
  const previousZ = c.z;
  const end = slide(w, c, people, step, {
    input, turn, water: openWater, onPerson: (hit, speed) => blame(w, p, hit, speed),
  });
  if (end === 'water') {
    leaveQuay(c, c.bounce);
    return plunge(w, c, p, step);
  }
  c.braking = !!input.brake || +input.go < 0;
  if (c.lap || c.x < -4000) timeLap(w, c, previousZ);
  if (!c.v && !c.skid) resetHandling(c, true);
  suspension(c, step);
  sync(p, c);
}

// Off the edge of a roof. A house of two floors hurts, and from higher up it takes
// an ambulance. The hop over the rail of a balcony, up to 5.4 m, is still safe.
function landFrom(w, p) {
  const { dropped } = p;
  delete p.dropped;
  if (dropped < 6 || p.hospitalUntil) return;
  p.damage = Math.min(1, (p.damage || 0) + (dropped - 4) * 0.1);
  p.healAt = w.tick + 450;
  p.fall ??= { tick: w.tick, a: p.a, own: true };
  if (dropped < 9.5 && p.damage < 1) return;
  p.fall.fatal = p.fall.own = true;
  delete p.damage;
  delete p.healAt;
}
function climbing(w, p, input, step) {
  // Whoever is hit or taken away lets go.
  const ladder = ladderBy(p.climb.on);
  if (p.fall || p.hospitalUntil || !upright(w, p) || !ladder || dist(p, ladder) > 4) {
    delete p.climb;
    return;
  }
  // Space lets go.
  if (!input.jump) delete p.sprung;
  else if (!p.sprung && w.jumps && p.climb.over === undefined && !p.climb.down) {
    delete p.climb;
    p.sprung = true;
    w.jumps[p.lot] = { vy: 0, at: w.tick, base: height(p.x, p.z) };
    return;
  }
  const end = climbStep(p, clamp(+input.go || 0, -1, 1), { hurry: !!input.run, slide: p.climb.slide }, step);
  if (end) {
    delete p.climb;
    p.v = 0;
    if (end === 'foot') p.y = Math.max(height(p.x, p.z), roofUnder(p.x, p.z, p.y + 0.3, 0.3));
  }
  return true;
}

export function move(w, p, input, step = dt, people = walkers(w)) {
  if (inCustody(p)) return;
  if (p.dropped) landFrom(w, p);
  if (p.climb && climbing(w, p, input, step)) return;
  if (p.fall || p.hospitalUntil || p.rest || onBench(w, p) || caring(p)) {
    // Knocked over in the air or on top of a car that drives off.
    if (p.fall?.push && !p.hospitalUntil) skidAlong(w, p, people, step);
    if (p.fall && upright(w, p)) settle(w, p, step);
    return;
  }
  if (p.boat) return steerBoat(w, p, input, step, credit);
  if (p.activity?.kind === 'nightRace' && w.tick < p.activity.start) {
    const car = driver(w, p);
    if (car && isCar(car)) updateClutch(car, 0, input.rev === 1 && !isEmpty(car), false, step);
    return;
  }
  if (liftRide(w, p)) return rideLift(w, p, step);
  if (carried(w, p)) return;
  if (elevatorRide(w, p)) return rideElevator(w, p, placeWalker);
  if (leavingStation(w, p)) {
    // Walk to the sidewalk, respecting other players and parked vehicles.
    const dz = clamp(policeStation.z + 4.5 - p.z, 0, step * 2);
    p.v = dz && walk(w, p, 0, dz, people) ? dz / step : 0;
    return;
  }
  const c = occupiedCar(w, p);
  if (c?.passenger === p.id || c?.ramp) return;
  if (c?.sinking) return plunge(w, c, p, step);
  const flight = aboard(w, p);
  if (flight) {
    if (flight.renter !== p.id) return;
    return finishFlightStep(w, flight, flyAircraft(w, flight, input, step, people));
  }
  const q = p.drone || c || p;
  let throttle = clamp(+input.go || 0, -1, 1),
    turn = clamp(+input.turn || 0, -1, 1);
  if (!c) {
    if (!p.drone && snowGear(equipment(w, p))) return ski(w, p, input, throttle, turn, step, people);
    if (!p.drone && equipment(w, p)) return roll(w, p, input, throttle, turn, step, people);
    q.a += turn * step * 2.2 + clamp(+input.yaw || 0, -1, 1);
    const side = clamp(+input.side || 0, -1, 1);
    const act = !p.drone && gestureOf(w, p);
    const leaps = !p.drone && !p.grip && canLeap(w, p);
    const moves = throttle || side || turn || (leaps && input.jump);
    if (act && !gestures[act.kind].walking && moves) stopGesture(w, p);
    if (kneeling(p) && moves) delete p.activity.kneel;
    if (p.drone) return fly(q, throttle, side, clamp(+input.lift || 0, -1, 1), step, w.liftRides);
    const ox = q.x,
      oz = q.z;
    // The water of a pool holds one back, and the sea more and more.
    const wet = swimming(p) ? 0.6 : 1 - 0.55 * Math.min(1, depthOf(p) / 1.2);
    // Behind the guard, or in the middle of a blow, nobody runs.
    const f = !p.drone && stanceOf(w, p), busy = f && f.kind && w.tick - f.at < blows[f.kind].lasts;
    const pace = p.grip ? 0 : input.guard ? 0.62 : busy ? (f.kind === 'kick' ? 0.3 : 0.75) : 1;
    const forward = throttle * wet * pace * (input.run && pace === 1 ? 6.4 : 2.5);
    if (leaps) leap(w, p, input);
    const over = leaps && airborne(w, p)?.over;
    if (Number.isFinite(over)) walk(w, p, Math.cos(over) * 2.6 * step, Math.sin(over) * 2.6 * step, people, step);
    else walk(
      w,
      p,
      (Math.cos(q.a) * forward - Math.sin(q.a) * side * wet * pace * 3) * step,
      (Math.sin(q.a) * forward + Math.cos(q.a) * side * wet * pace * 3) * step,
      people,
      step,
    );
    if (leaps) settle(w, p, step);
    if (p.packOff && !isIndoors(p) && !airborne(w, p)) delete p.packOff;
    p.v = Math.hypot(q.x - ox, q.z - oz) / step;
    return;
  }
  const bike = c.type === 'bike';
  const car = isCar(c);
  // Whoever drives an errand for the player is not in `players` and never runs out.
  const fueled = w.players[p.id] === p && usesFuel(c), dry = fueled && isEmpty(c);
  const startX = c.x, startZ = c.z;
  if (dry) {
    // It rolls on until it stops. The brakes still work.
    if (throttle * c.v >= 0) throttle = 0;
    input = { ...input, rev: 0 };
  }
  const gears = gearLimits(c);
  const lying = people.find((o) => dead(o) && touchesCar(c, o.x, o.y, o.z));
  people = walking(w, people);
  if (c.skid) return spinOut(w, p, c, input, turn, step, people);
  if (car && c.recoil) settleImpact(w, c, people, step);
  const previousZ = c.z;
  const oldV = c.v;
  const heading = c.a;
  let travel, surface;
  let grip = 1 - w.rain * 0.27,
    braking = input.brake || throttle * c.v < 0;
  c.braking = !!braking;
  const sand = sandUnder(c);
  if (sand) grip *= sand.grip;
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
  if (car) {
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
      c.nitroUntil > w.tick && !dry,
      input,
    );
  } else {
    let a = braking
      ? -Math.sign(c.v) * (bike ? 7 : 16) * grip
      : throttle * (bike ? 3 : 10) * (1 - 0.55 * c.damage) * grip;
    if (!bike) {
      // A leaned motorcycle shares its contact patches between cornering
      // and drive/brake force. Leave the upright launch and stoppie intact.
      const used = clamp(Math.abs(Math.tan((c.lean || 0) * 0.88)) * 9.81 / (12.8 * grip), 0, 0.92);
      a *= Math.sqrt(1 - used ** 2);
    }
    if (Math.abs(c.v) > 0.4 && !braking) a -= 9.81 * slope;
    c.v += a * step;
    if (braking && Math.abs(c.v) < 0.62) c.v = 0;
    c.v *= Math.exp(-step * (throttle ? 0.028 : 0.24));
    if (bike) {
      c.v = clamp(c.v, 0, 12);
      c.pitch = (c.pitch || 0) * 0.75 + clamp(slope + (c.v - oldV) * 0.076, -0.27, 0.27) * 0.25;
    } else {
      const limit = (c.fast ? gears.fast : gears.slow) / 3.6;
      c.v = clamp(c.v, -9, Math.max(limit, oldV - 8 * grip * step));
      if (!throttle && Math.abs(c.v) < 0.05) c.v = 0;
      c.pitch = Math.atan(slope);
    }
    if (bike) {
      c.steer = (c.steer || 0) * 0.77 + turn * 0.23;
      const omega = c.steer * Math.min(1.65, c.v * 0.23, (15 * grip) / (c.v || 1));
      c.a += omega * step;
      c.lean = (omega * c.v) / 15;
      travel = c.a;
    } else travel = steerMotorcycle(c, turn, grip, braking, step, input.steering === arcadeSteering);
  }
  if (sand) c.v = sink(sand, oldV, c.v, step);
  if (!c.v) delete c.bounce;
  if (c.bounce !== undefined) {
    c.a = heading;
    travel = c.bounce;
  }
  let n = Math.max(1, Math.ceil(Math.abs(c.v * step) / 0.5));
  for (let i = 0; i < n; i++) {
    let x = c.x + (Math.cos(travel) * c.v * step) / n,
      z = c.z + (Math.sin(travel) * c.v * step) / n;
    let f = floor(c, x, z, !bike);
    if (!bike && surface) {
      const speed = Math.abs(c.v), dx = x - c.x, dz = z - c.z;
      const rail = rebound(c, f?.id === surface.id ? f : surface, x, z, w.tick);
      if (rail) {
        const incoming = travel + (c.v < 0 ? PI : 0);
        if (severe(c, speed, rail.fraction)) {
          c.a = heading;
          wreck(w, c, { speed, travel: incoming, normal: rail.normal, rail });
        } else if (rail.hard) {
          const ends = Math.cos(rail.normal - c.a), side = Math.sin(rail.normal - c.a);
          c.impact = { tick: w.tick, speed: rail.impact, metal: true };
          dent(c, rail.impact * 0.72, Math.sign(ends), Math.sign(side) * 0.8);
          ricochet(w, c, { travel: incoming, normal: rail.normal, rail });
        }
        break;
      }
      // It may have been pushed off the wall.
      x = c.x + dx;
      z = c.z + dz;
    }
    if (!f && car && c.floor === 'G' && openWater(x, z)) {
      leaveQuay(c, travel);
      return plunge(w, c, p, step / n);
    }
    if (!f) {
      if (!i) c.a = heading;
      c.v = 0;
      break;
    }
    const hits = roadsideHits(w, c, x, z, f.id);
    const previous = i ? c.a : heading;
    const from = { x: c.x, z: c.z, a: previous };
    const walled = (u, v) => blockedGround(c, u, v) || bumperTouches(c, u, v, from);
    const ground = f.id === 'G' && walled(x, z);
    const other =
      vehicles(w).find((o) => o !== c && vehicleBlocks(c, o, x, z, f.y, previous)) ||
      w.aircraft?.find((o) => !o.crew.length && vehicleBlocks(c, o, x, z, f.y, previous));
    if (hits.length || ground || other) {
      const blocked = hits.length
        ? (u, v) => roadsideHits(w, c, u, v, f.id).length
        : ground
          ? walled
          : (u, v) => vehicleBlocks(c, other, u, v, f.y, previous);
      if (blocked(c.x, c.z)) c.a = previous;
      const incoming = travel + (c.v < 0 ? PI : 0);
      if (!blocked(x, z)) {
        // Only the steering rotation clipped a corner.
        c.steer = 0;
        travel = previous;
        i--;
        continue;
      }
      if (!blocked(c.x, c.z)) stopAtContact(c, x, z, blocked);
      const angle = contactAngle(c, incoming, blocked);
      const normal = cornerContact(w, c, people, incoming, angle, blocked, step);
      collide(w, c, travel, normal, hits.length ? hits : null, ground || hits.length ? null : other);
      break;
    }
    const next = { ...c, x, z, y: f.y };
    if (contact(next, people)) {
      for (const hit of people) {
        if (hit.fall || !touchesCar(next, hit.x, hit.y, hit.z)) continue;
        knockDown(w, c, hit, people);
        if (!bike) blame(w, p, hit, Math.abs(c.v));
      }
      if (!i) c.a = heading;
      c.v = 0;
      break;
    }
    Object.assign(c, { x, z, y: f.y, floor: f.id });
  }
  if (fueled) burn(c, Math.hypot(c.x - startX, c.z - startZ));
  // Thrown off: the rider goes on without the machine.
  if (c.driver !== p.id) return;
  if (c.bounce !== undefined && c.v) alignBounce(w, c, people, step);
  if (car) {
    if (c.lap || c.x < -4000) timeLap(w, c, previousZ);
    if (!c.v) resetHandling(c, true);
    // The car rides up over somebody on the ground.
    if (lying && c.over !== lying.id) c.spring = (c.spring || 0) + 0.7 * Math.min(1, Math.abs(c.v) / 6);
    if (lying) c.over = lying.id;
    else delete c.over;
    suspension(c, step);
  } else if (!bike) balanceMotorcycle(c, oldV, throttle, braking, step);
  sync(p, c);
  if (p.job?.kind === 'race' && p.job.car === c.id && close(c, p.job.goal, 34)) {
    let j = p.job;
    if (!j.stage || j.stage < 4) {
      j.stage = (j.stage || 0) + 1;
      j.goal = [start, { x: 0, z: 3900 }, { x: -3900, z: 0 }, { x: 0, z: -3900 }, start][j.stage];
    }
  }
}

function streetMove(c, dx, dz, travel) {
  const index = c.next ?? 1;
  const [tx, tz] = streetCorner(c);
  const remaining = (tx - c.x) * dx + (tz - c.z) * dz;
  const radius = c.arc?.radius ?? Math.min(bendRadius, Math.max(0, remaining));
  const straight = c.arc ? 0 : Math.max(0, remaining - radius);
  if (travel === undefined) {
    // Reduce speed smoothly before entering the bend.
    c.v = Math.min(c.v, Math.sqrt(25 + 7 * Math.max(0, straight - c.v * dt)));
    travel = c.v * dt;
  }
  if (!c.arc && travel < straight) {
    const x = c.x + dx * travel,
      z = c.z + dz * travel;
    return { x, z, y: height(x, z) };
  }
  const arc = c.arc ?? { radius, x: tx - (dx + dz) * radius, z: tz + (dx - dz) * radius };
  const target = (index * PI) / 2 || TAU;
  const a = Math.min(target, c.a + (travel - straight) / Math.max(0.001, radius));
  if (travel < 0 && a < target - PI / 2) {
    // Back out along the entry tangent, keeping the same destination.
    const entry = target - PI / 2;
    const x = arc.x + Math.sin(entry) * radius,
      z = arc.z - Math.cos(entry) * radius;
    return { x, z, y: height(x, z), a: entry, arc: undefined };
  }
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

function signalDistance(w, c) {
  const dx = Math.cos(laneAngle(c)),
    dz = Math.sin(laneAngle(c));
  let gap = Infinity;
  if (!c.arc && (Math.abs(dx) > 0.999 || Math.abs(dz) > 0.999)) {
    const east = Math.abs(dx) > 0.999;
    for (const { x, z, group } of junctions) {
      if (Math.abs(east ? z - c.z : x - c.x) >= 8) continue;
      const untilStop = (x - c.x) * dx + (z - c.z) * dz - stopLine - 3;
      if (untilStop < 0 || untilStop > 60) continue;
      const color = signalColor(w.tick, group, east);
      if (color === 'red' || (color === 'amber' && untilStop >= (c.v * c.v) / 12))
        gap = Math.min(gap, untilStop);
    }
  }
  return gap;
}

// Use the same routes for checking a blocked turn and for backing up.
// Neither operation advances the platform timetable.
function routeOffset(c, metres) {
  if (c.type === 'bus') {
    const route = lines[c.line];
    const s = c.s + metres;
    return busPose(route, s < 0 ? s + route.length : s);
  }
  if (c.shift) return shifted(c, metres) ?? {};
  if (c.loop) return laneOf(c).at(metres, 0);
  return streetMove(c, Math.cos(c.a), Math.sin(c.a), metres);
}

// Rebuild waiting times from live traffic after a reload. Keep them out
// of saves and room snapshots.
const stoppedSince = new WeakMap(),
  arrived = new WeakMap();
const entryDistance = 14,
  reverse = 'reverse';

// Keep the entry direction throughout a bend. Signed distance decreases
// as the driver crosses the centre and becomes negative on the way out.
function approach(c, x, z) {
  const a = laneAngle(c);
  let turn,
    heading = a;
  if (c.type === 'bus') {
    const part = lines[c.line].sections.findLast((p) => c.s >= p.start);
    heading = part.a;
    turn = part.start + part.run - c.s < 36;
  } else {
    const [tx, tz] = streetCorner(c);
    turn = Math.abs(tx - x) < 5 && Math.abs(tz - z) < 5;
    if (c.arc) heading = ((((c.next ?? 1) + 3) % 4) * PI) / 2;
  }
  const d = (x - c.x) * Math.cos(a) + (z - c.z) * Math.sin(a);
  return { c, d, turn, dir: (Math.round((heading * 2) / PI) + 4) % 4 };
}

function conflicts(a, b) {
  return a.dir !== b.dir && (a.turn || b.turn || a.dir % 2 !== b.dir % 2);
}

// Only ask the queue to reverse if it actually obstructs the path. A
// straight projection from the nose can be misleading halfway round a bend.
function blocksRoute(c, other) {
  for (let d = 0.25; d <= 12; d += 0.25) {
    if (vehiclesTouch({ ...c, ...routeOffset(c, d) }, other)) return true;
  }
  return false;
}

// Pass the request down a packed queue. Each driver still checks their
// own rear clearance before moving, even if the whole queue must wait.
function makeRoom(w, c, orders) {
  if (orders.get(c) === reverse || c.v > 0 || (c.stopRequested && c.type !== 'bus') || w.tick < c.waitUntil)
    return;
  orders.set(c, reverse);
  const dx = Math.cos(c.a),
    dz = Math.sin(c.a);
  for (const b of w.cars) {
    if (!b.ai || (b.police && b.police !== 'beat') || b.loop || b === c || Math.abs(c.y - b.y) >= 2) continue;
    const x = c.x - b.x,
      z = c.z - b.z;
    const behind = dx * x + dz * z;
    if (
      behind > 0 &&
      behind < halfLength(c) + halfLength(b) + 1.8 &&
      Math.abs(dz * x - dx * z) < 2 &&
      Math.cos(c.a - b.a) > 0.85
    )
      makeRoom(w, b, orders);
  }
}

// Decide once from the pre-move positions, independent of fleet order.
// Surface routes meet at multiples of 200 m, including unsignalled turns.
function junctionOrders(w) {
  const groups = new Map(),
    orders = new Map();
  for (const c of w.cars) {
    if (!c.ai || (c.police && c.police !== 'beat') || c.loop || c.turnTo !== undefined) continue;
    if (c.v > 0) stoppedSince.delete(c);
    const stop = signalDistance(w, c);
    if (Number.isFinite(stop)) {
      orders.set(c, stop);
      continue;
    }
    const x = Math.round(c.x / 200) * 200,
      z = Math.round(c.z / 200) * 200;
    if (Math.abs(c.x - x) > 32 || Math.abs(c.z - z) > 32) {
      arrived.delete(c);
      continue;
    }
    if (c.v === 0 && !stoppedSince.has(c)) stoppedSince.set(c, w.tick);
    const item = approach(c, x, z);
    if (!c.arc && item.d < -halfLength(c) - 3.5) continue;
    if (item.d <= 20 && !arrived.has(c)) arrived.set(c, w.tick);
    item.arrival = item.d < entryDistance ? -1 : (arrived.get(c) ?? w.tick);
    const key = x + ',' + z;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    // Clear the box first. Outside, the longest wait wins ties between queues.
    group.sort((a, b) => a.arrival - b.arrival || a.d - b.d || a.c.id.localeCompare(b.c.id));
    const first = group[0];
    if (!group.some((item) => conflicts(first, item) && Math.abs(first.c.y - item.c.y) < 2)) continue;
    // Hold followers outside as well, so a continuous stream cannot
    // starve the other approach. Let committed vehicles finish clearing.
    for (const item of group.slice(1)) {
      if (Math.abs(first.c.y - item.c.y) >= 2) continue;
      if (!conflicts(first, item) && item.d < entryDistance) continue;
      const { c, d } = item;
      if (!orders.has(c)) orders.set(c, Math.max(0, d - entryDistance));
      if (d < 11 && (c.v < 0 || (w.tick - stoppedSince.get(first.c) >= 24 && blocksRoute(first.c, c))))
        makeRoom(w, c, orders);
    }
  }
  return orders;
}

function traffic(w, c, people, orders, nearby) {
  const order = orders.get(c);
  const bus = c.type === 'bus';
  if (bus && w.tick < c.waitUntil) return;
  const previousSpeed = c.v;
  const dx = Math.cos(laneAngle(c)),
    dz = Math.sin(laneAngle(c));
  const backing = order !== reverse && backsUp(c);
  if (order === reverse || backing) {
    const v = Math.max(-1.6, Math.min(0, c.v) - dt * 3);
    const next = routeOffset(c, v * dt);
    const proposed = { ...c, ...next };
    c.braking = true;
    c.v = 0;
    if (
      !contact(proposed, people) &&
      !blockedGround(proposed) &&
      !roadsideHits(w, proposed).length &&
      !vehicles(w).some((b) => b !== c && vehiclesTouch(proposed, b))
    )
      Object.assign(c, next, { v });
    if (backing) {
      c.backing -= dt;
      if (!c.v || c.backing <= 0) c.held = c.backing = 0;
    }
    return;
  }
  if (c.v < 0) c.v = 0;
  // Read live positions in simulation order. A 26 m lookahead plus the
  // widest projected footprint fits inside 30 m, even on diagonal lanes.
  const cars = vehicles(w);
  nearby.length = 0;
  for (const b of cars) {
    if (b !== c && Math.abs(b.x - c.x) <= 30 && Math.abs(b.z - c.z) <= 30) nearby.push(b);
  }
  const count = nearby.length;
  for (const b of bodies(w)) nearby.push(b);
  let gap = (order ?? Infinity) + 6, front;
  for (let b of nearby) {
    if (c === b || (b.carrier && !b.onRamp) || Math.abs(c.y - b.y) > 2) continue;
    const x = b.x - c.x,
      z = b.z - c.z,
      f = x * dx + z * dz;
    // Only brake for traffic that projects into this lane. At 24 m/s
    // anything beyond 26 m is outside the following-speed calculation.
    if (f <= 0 || f > 26) continue;
    const angle = b.a - laneAngle(c);
    const lane =
      halfWidth(c) + halfWidth(b) * Math.abs(Math.cos(angle)) + halfLength(b) * Math.abs(Math.sin(angle));
    if (Math.abs(x * dz - z * dx) >= lane - 1e-8) continue;
    const ahead = f - (isHeavy(c) ? 1.8 : 0) - (isHeavy(b) ? 1.8 : 0) - (!bus && (!b.driver || c.wary === b.id) && stationary(b) ? berth : 0);
    // A driver holding for our turn may be on the tangent but outside
    // the swept path. Proceed slowly only when the bend itself is clear.
    if (c.arc && ahead < 7.5 && order === undefined && orders.has(b) && b.v <= 0 && !blocksRoute(c, b))
      gap = Math.min(gap, 7.5);
    else if (ahead < gap) {
      gap = ahead;
      front = b;
    }
  }
  // Where nobody can drive around it, the body does not stay as long.
  if (front?.body && c.v < 0.4 && !(c.held < 150)) front.body.held = (front.body.held || 0) + 1;
  // Give way to an ambulance, pass what blocks the lane or return to it.
  const rule = negotiate(w, c, front, order !== undefined);
  if (c.shift) gap = (order ?? Infinity) + 6;
  if (rule?.stop !== undefined) gap = Math.min(gap, rule.stop + 6);
  const desired = Math.min(
    c.stopRequested && !bus ? Math.max(0, c.v - dt * 5) : Infinity,
    bus ? busSpeed(c) : c.loop ? cruise(c) : c.armored?.alarm !== undefined ? 17 : 12,
    // Shot to pieces, see armored.js.
    c.armored?.failing ? Math.max(0, c.v - dt * 6) : Infinity,
    c.v + dt * 3,
    gap < 6.09 ? 0 : (gap - 6) * 1.2,
    rule?.speed === undefined ? Infinity : Math.max(rule.speed, c.v - dt * 6),
    c.shift ? Math.max(shiftSpeed(w, c), 0) : Infinity,
  );
  c.v = yieldingSpeed(c, c.loop ? aheadOnRing(c, people) : people, desired, dt, w.rain);
  let next;
  if (bus) next = busMove(c, w.tick, dt);
  else if (c.shift) next = shifted(c, c.v * dt);
  else if (c.loop) {
    next = laneOf(c).at(dt * c.v, 0);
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
      c.v = 0;
      c.braking = true;
      return;
    }
  }
  const proposed = { ...c, ...next };
  // The collision test reaches at most 8.6 m. Fall back to all cars
  // for discontinuous moves, e.g. a route reset from an old save.
  nearby.length = count;
  const candidates = Math.abs(proposed.x - c.x) > 20 || Math.abs(proposed.z - c.z) > 20 ? cars : nearby;
  const shiftedBody = c.shift && { ...c, a: proposed.a };
  const meets = shiftedBody
    ? (o) => vehicleBlocks(shiftedBody, o, proposed.x, proposed.z, proposed.y, c.a)
    : (o) => vehiclesTouch(proposed, o);
  if (candidates.some((o) => o !== c && meets(o))) {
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
  if (bus && next.waitUntil && c.stopRequested && c.passenger) dismount(w, w.players[c.passenger], c);
}

// Keep both directions on the pavement, including the full setback behind
// the parking bays. The gap between lanes must also clear shoulders on bends.
const walkLane = 0.52;
function footway(x, id, direction) {
  const side = id % 2 ? 1 : -1;
  const crossing = clamp((16 - Math.abs(x + 200)) / 7, 0, 1);
  const offset = side > 0 ? bayOffset(x) : 0;
  return side * (11.52 + 4.3 * crossing + offset) + direction * walkLane;
}

// Both sidewalks of the street in front of Nova's houses, one block at a time.
const novaWalk = { z: 800, offset: 13.5, blocks: [[618, 786], [814, 986]] };
const novaResidents = [
  [632, -1, 0], [668, -1, PI], [716, -1, 0], [760, -1, PI], [640, 1, PI], [690, 1, 0], [735, 1, PI], [775, 1, PI],
  [836, -1, 0], [900, -1, PI], [960, -1, PI], [850, 1, 0], [915, 1, PI], [970, 1, 0],
];
// Residents joined after the first worlds were saved.
function neighbors(w) {
  const present = new Set([...w.people, ...(w.replacements ?? []).map((r) => r.person)].map((p) => p.id));
  for (const [i, [x, side, a]] of novaResidents.entries()) {
    const right = a ? -1 : 1;
    const person = { ...pose(x, novaWalk.z + side * novaWalk.offset + right * walkLane, a), id: 40 + i, route: 'nova' };
    if (!present.has(person.id) && placeWalker(w, person, person)) w.people.push(person);
  }
  for (const [i, [line, part, way]] of visitors.entries()) {
    const { axis, start, end, middle } = strolls[line], along = start + (end - start) * part, z = axis === 'z';
    const at = z ? [middle - way * walkLane, along, (way * PI) / 2] : [along, middle + way * walkLane, way > 0 ? 0 : PI];
    const person = { ...pose(...at), id: 60 + i, route: 'pier' + line };
    if (!present.has(person.id) && placeWalker(w, person, person)) w.people.push(person);
  }
}

// The stretch a resident walks up and down, its centre line and the side
// away from the traffic or the water.
function walkway(p) {
  const pier = p.route?.startsWith('pier') && strolls[+p.route[4]];
  if (pier) return { ...pier, middle: () => pier.middle };
  const alley = p.route?.startsWith('alley') && alleys[+p.route[5]];
  if (alley) return { ...alley, middle: () => alley.middle };
  if (p.route === 'quay') {
    const out = Math.sign(p.x);
    return { axis: 'z', start: 19, end: 181, out, middle: (z) => bank(z, out) + out * 4 };
  }
  if (p.route === 'nova') {
    const out = Math.sign(p.z - novaWalk.z),
      [start, end] = novaWalk.blocks[p.x < 800 ? 0 : 1];
    return { axis: 'x', start, end, out, middle: () => novaWalk.z + out * novaWalk.offset };
  }
  if (p.route) {
    const out = Math.sign(p.z);
    return { axis: 'x', start: 219, end: 375, out, middle: () => out * 14 };
  }
  return { axis: 'x', start: -276, end: -106, out: p.id % 2 ? 1 : -1, middle: (x) => footway(x, p.id, 0) };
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
  if (p.prisonRole) return;
  if (p.guest) return guestStep(w, p, people);
  if (p.guard) return standGuard(w, p, people, policing);
  if (p.fall) {
    delete p.stride;
    delete p.fear;
  }
  if (p.brawl && brawling(w, p, people)) return;
  if (!p.fall && (p.officer ? onDuty(w, p, people) : !(p.surrenderUntil > w.tick) && flee(w, p, people))) return;
  if (p.fall || p.contract || p.route === 'bar' || p.surrenderUntil > w.tick) {
    // Whatever happened, the break is over.
    if (p.habit) p.habit.until = w.tick;
    return;
  }
  if (p.route === 'skater') return moveSkater(w, p, people, dt);
  if (p.id === 0) {
    const x = -128 + Math.sin(w.tick * dt * 1.04);
    walk(w, p, clamp(x - p.x, -dt, dt), 0, people);
    return;
  }
  const { axis, start, end, out, middle } = walkway(p);
  const quay = axis === 'z';
  const lateral = quay ? 'x' : 'z';
  const heading = homeward(p);
  const direction = (quay ? Math.sin(heading) : Math.cos(heading)) > 0 ? 1 : -1;
  const right = quay ? -direction : direction;
  const lane = (along) => middle(along) + right * walkLane;
  const path = { axis, lateral, direction, lane, middle, out, ends: [start, end] };
  if ((p.route || Math.abs(p.x + 200) > 24 || p.habit) && habit(w, p, people, path)) return;
  const speed = p.route ? 1.18 + (p.id % 4) * 0.16 : p.id % 3 ? 1.4 : 2.6;
  const stride = speed * dt;
  const crossing = !p.route && Math.abs(p.x + 200) < 9;
  // Close up on the zebra so a group can clear it together.
  const followingGap = crossing ? 0.8 : 1.1;
  let advance = stride,
    sidestep = 0;
  for (const q of people) {
    if (q === p || q.fall || Math.abs(q.y - p.y) > 1.55) continue;
    const ahead = (q[axis] - p[axis]) * direction;
    if (ahead <= 0 || ahead > followingGap + stride) continue;
    const across = q[lateral] - p[lateral];
    // Only follow someone in front, so walkers already abreast keep moving.
    const inFront = Math.abs(across) < ahead;
    if (inFront && q.route === p.route && q.a === p.a && w.players[q.id] !== q && !q.contract) {
      // Match the slower pace instead of cutting into oncoming traffic on bends.
      advance = Math.min(advance, Math.max(0, ahead - followingGap));
    } else if (ahead < 2 * radius + stride) {
      // At touching distance (e.g. a saved queue), widen any existing gap.
      // Exactly face to face, both step to their own right.
      const clearance = 2 * radius - Math.abs(across);
      if (clearance > Math.abs(sidestep)) sidestep = clearance * (across ? -Math.sign(across) : right);
    }
  }

  const next = p[axis] + direction * advance;
  let target = lane(next);
  if (sidestep > 0) target = Math.max(target, p[lateral] + sidestep);
  if (sidestep < 0) target = Math.min(target, p[lateral] + sidestep);
  p.v = 0;
  if (crossing) {
    target = crossingTarget(w, p, direction, advance, target);
    if (target === undefined) return;
  }

  const side = clamp(target - p[lateral], -stride, stride);
  const scale = stride / Math.max(stride, Math.hypot(advance, side));
  const dx = quay ? side : direction * advance,
    dz = quay ? direction * advance : side;
  const beforeX = p.x,
    beforeZ = p.z;
  const moved = walk(w, p, dx * scale, dz * scale, people);
  p.v = Math.hypot(p.x - beforeX, p.z - beforeZ) / dt;
  const atEnd = direction > 0 ? p[axis] >= end : p[axis] <= start;
  if (atEnd || (p.route && !moved && !sidestep && advance > 0)) p.a = (p.a + PI) % TAU;
}

// Take a resident off the street, after the fall animation or into the care
// of a paramedic. A new pedestrian can join that walking route later, away
// from the incident.
function replaceWalker(w, p) {
  w.people.splice(w.people.indexOf(p), 1);
  if (p.contract || p.unit || p.once) return;
  const way = p.route && walkway(p);
  const origin =
    p.route === 'skater'
      ? skaterSpawn(p.id)
      : p.route === 'bar'
        ? pose(p.x, p.z, p.a)
        : way
          ? way.axis === 'z'
            ? pose(way.middle(way.start), way.start, PI / 2)
            : pose(way.start, way.middle(way.start), 0)
          : initialCrowd()[p.id] || pose(-276, -10);
  (w.replacements ??= []).push({
    // The station sends nobody else to walk the beat before the next shift.
    at: p.officer ? nextShift : Math.max(w.tick + 150, (p.fall?.tick ?? w.tick) + 750),
    person: { ...origin, id: p.id, route: p.route, officer: p.officer, ...(p.serves && { serves: true }) },
  });
}
const eventTools = { credit, vehicle, replace: replaceWalker, place: placeWalker };

// Whoever died stays where they fell for a minute, and for up to two and a half
// while somebody is near. Then they fade away, unless nobody can see it.
export const bodyTicks = 60 * 30;
const longestBody = 150 * 30,
  mostBodies = 16,
  blockingTicks = 12 * 30; // spent by the traffic behind them
export const fadeTicks = 50;
function carriedOff(w, p, age) {
  const { fall } = p;
  if (fall.gone !== undefined) return w.tick - fall.gone >= fadeTicks;
  const near = Object.values(w.players).some((q) => q.online && dist(q.drone ?? q, p) < 45);
  const others = age > respawnTicks ? w.people.filter((q) => dead(q) && q.fall.gone === undefined && q.fall.tick > fall.tick).length : 0;
  if (!(age >= (near ? longestBody : bodyTicks) || p.held >= blockingTicks || others >= mostBodies)) return false;
  if (!near) return true;
  fall.gone = w.tick;
  return false;
}
// Everybody who is in the way of a car. It passes over the dead, but not over
// a player who is waiting for the ambulance.
// For the drivers. The guests of the bars stand where no car can go, so nobody brakes for them.
const walking = (w, people) => people.filter((p) => (p.route !== 'bar' || p.fall) && (!dead(p) || w.players[p.id] === p));

function recoverWalkers(w, people) {
  let changed = false;
  for (const p of people) {
    if (!p.fall) continue;
    const age = w.tick - p.fall.tick;
    if (!p.fall.fatal) {
      if (age >= fallLasts(p.fall)) delete p.fall;
      continue;
    }
    if (w.players[p.id] === p) {
      if (age < fallTicks) continue;
      const { own } = p.fall;
      delete p.fall;
      if (own) {
        hospitalize(w, p, p);
        continue;
      }
      standDown(w, p);
      p.wanted = 0;
      rescue(w, p, p);
    } else if (carriedOff(w, p, age)) {
      replaceWalker(w, p);
      changed = true;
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

function finishFlightStep(w, flight, crashed) {
  for (const id of flight.crew) if (w.players[id]) syncPose(w.players[id], flight);
  for (const craft of crashed) {
    const pilot = !craft.ticket && w.players[craft.renter];
    if (pilot) charge(pilot, 'cars', vehicleValue(craft));
    crashAircraft(w, craft);
    w.aircraft[w.aircraft.indexOf(craft)] = parked(fieldById(craft.field), craft.type);
  }
}

function ticketStep(w, c, people) {
  if (w.tick < c.ticket.departAt) return;
  if (!c.landed || c.autopilot) return finishFlightStep(w, c, flyTicket(w, c, dt, people));
  const ready = taxiToApron(w, c, dt, people);
  const passenger = w.players[c.crew[0]];
  if (passenger) syncPose(passenger, c);
  if (!ready) return;
  if (c.ticket.to === c.field) return returnAircraft(w, c);
  const { x, z, a } = fieldById(c.ticket.to).office;
  if (passenger && !placeWalker(w, passenger, pose(x, z, a ?? Math.atan2(c.z - z, c.x - x)))) return;
  c.crew = [];
  c.landed = false;
  c.ticket = { from: c.ticket.to, to: c.field, departAt: w.tick + 3 / dt };
}

function updateWeather(w, rate) {
  const mode = w.soloWeather ?? w.weather;
  const cycle = Math.floor(w.tick / 3600) % (weatherModes.length - 1);
  const weather = mode === 'auto' ? weatherModes[1 + cycle] : mode;
  for (const k of ['rain', 'cloud', 'fog'])
    w[k] += ((weather === k || (k === 'cloud' && weather === 'rain') ? 1 : 0) - w[k]) * rate;
}

// A car that was pushed away: its driver goes back to the lane, or it is taken
// back to its place once nobody is looking.
function settleDown(w, c, people) {
  if (c.driver || c.passenger) return void delete c.moved;
  if (c.skid || c.wreck) return;
  c.moved.rest ??= w.tick;
  // Another one already goes round the ring road in its place. See keepRing.
  if (c.slain !== undefined && c.loop === 'R') return;
  rejoin(w, c, people);
  if (c.moved && w.tick % 15 === 0) returned(w, c, (q) => free(w, q, q.x, q.z) && !contact(q, people), 'moved');
}
// Whatever a driver runs into is charged to them. A walker breaks nothing.
function answerable(w, p, act) {
  const c = driver(w, p);
  if (!c || !(c.v || c.skid || c.wreck)) return act();
  const things = w.cars.filter((o) => Math.abs(o.x - c.x) < 24 && Math.abs(o.z - c.z) < 24);
  holdToAccount(w, p, { things, driven: c, value: vehicleValue }, act);
}
// While this lasts, the weapon in the hand waits in the pocket.
const handsFull = (w, p) =>
  !!(
    p.drone || p.fall || p.boat || p.rescue || p.hospitalUntil || p.rest || p.climb || p.boardChase ||
    recovering(w, p) ||
    snowGear(equipment(w, p)) ||
    occupiedCar(w, p) ||
    aboard(w, p) ||
    pendingFlight(w, p) ||
    carried(w, p) ||
    gestureOf(w, p) ||
    kneeling(p)
  );
// Both feet on the ground, and nothing else to do with the hands.
export const canBrawl = (w, p) =>
  !handsFull(w, p) && !equipment(w, p) && !inCustody(p) && !elevatorRide(w, p) && !trainingOf(w, p) && !swimming(p) && !caring(p);
// Called directly by the solo client, never from network input.
export function rearShot(w, p, noa, cop) {
  if (!w.soloControls || w.players.local !== p || cop.duty !== p.id || cop.fall) return false;
  let fired = false;
  holdToAccount(w, p, { things: [...w.cars, ...(w.aircraft ?? [])], value: vehicleValue }, () => {
    fired = shotFrom(w, p, null, noa, 'pistol', walkers(w), destroyTarget, false, cop);
  });
  return !!fired;
}
export function passengerShot(w, p, car, yaw, pitch, cover) {
  if (!w.soloControls || w.players.local !== p || !p.online || !car || driver(w, p) !== car ||
      car.passenger || car.wreck || car.sinking || car.ramp || car.carrier || !isCar(car) || isHeavy(car) ||
      p.fall || p.drone || p.rescue || recovering(w, p) || (!cover && p.readyAt > w.tick)) return false;
  let fired = false;
  holdToAccount(w, p, { things: [...w.cars, ...(w.aircraft ?? [])], value: vehicleValue }, () => {
    fired = windowShot(w, p, car, yaw, pitch, cover, walkers(w), destroyTarget);
  });
  return !!fired;
}
const policing = { inSight, returnFire, destroy: (...hit) => destroyTarget(...hit) };
const armoredTools = {
  vehicle,
  credit,
  remove,
  clear: clearParking,
  advance: advanceMission,
  complete: completeMission,
  fail(w, p) {
    p.missionResult = { at: w.tick, reward: 0 };
    cancel(w, p);
  },
};
export function step(w, inputs = {}) {
  w.tick++;
  if (w.shots?.length) w.shots = w.shots.filter((shot) => w.tick - shot.tick < 15);
  if (w.airRepairs?.length)
    w.airRepairs = w.airRepairs.filter((r) => {
      if (w.tick < r.at) return true;
      w.aircraft.push(parked(fieldById(r.field), r.type));
      return false;
    });
  const wasOpen = dealerOpen(w.hour), hour = w.hour;
  if (!w.hourPaused) w.hour = (w.hour + (24 * dt) / (60 * w.day)) % 24;
  if (w.shuttleOpen !== inService(w.hour)) updateShuttle(w);
  if (hour < checkout && w.hour >= checkout) noon(w);
  if (dealerOpen(w.hour) && (!wasOpen || (w.awaitingStock && w.tick % 150 === 0))) restock(w);
  updateWeather(w, 0.004);
  w.red = signalColor(w.tick, 0, true) === 'red';
  updateRescues(w, discharge);
  for (const p of Object.values(w.players))
    if (!p.rescue && p.hospitalUntil && w.tick >= p.hospitalUntil) discharge(w, p);
  recoverWrecks(w);
  updateUpkeep(w, { remove, clear: clearParking, scrap, returnCar });
  updateMarket(w, marketTools);
  updateEstate(w);
  updateInvest(w);
  moveStored(w);
  updateGps(w);
  updatePrison(w);
  const people = recoverWalkers(w, walkers(w));
  updateGestures(w, (p) => canGesture(w, p));
  updateRides(w, {
    place: placeWalker,
    free: (p) => upright(w, p) && !p.fall && !p.boardChase && !inCustody(p) && !elevatorRide(w, p),
    board: (p) => {
      stow(w, p);
      stopGesture(w, p);
      pocket(p);
    },
  });
  updateJumps(w, (p) => upright(w, p));
  for (let p of Object.values(w.players))
    if (p.online) {
      if (p.dischargedAt !== w.tick) answerable(w, p, () => move(w, p, inputs[p.id] || {}, dt, people));
      if (p.activity) updateEvents(w, p, occupiedCar(w, p), eventTools);
      if ((p.z < -1800 || p.skipSpot || p.z > 2000) && !aboard(w, p)) discover(p);
      checkEscape(w, p);
      p.wanted = Math.max(0, p.wanted - dt);
      if (w.islandOwner === p.lot && p.homes?.includes('sol') && w.tick % 1800 === 0) p.cash += 160;
      if (p.owned.includes('shop') && w.tick % 1800 === 0) p.cash += 80;
    }
  // The pilot keeps flying after the passenger has disembarked.
  for (const c of w.aircraft) if (c.ticket) ticketStep(w, c, people);
  // Resolve damage only on the authoritative step, never during input replay.
  for (const p of people)
    if (w.tick >= p.healAt) {
      delete p.damage;
      delete p.healAt;
    }
  for (const p of Object.values(w.players)) {
    // Both hands are needed for almost everything else.
    if (
      p.toastUntil > w.tick &&
      homeFood.includes(p.barItem) &&
      (p.weapon || p.drone || p.fall || p.rest || p.boat || p.rescue || recovering(w, p) || equipment(w, p) || occupiedCar(w, p) || aboard(w, p))
    )
      delete p.toastUntil;
    if (!p.online) continue;
    const full = handsFull(w, p);
    if (p.weapon && full) pocket(p);
    else if (!p.weapon && p.pocket && !full && !(p.toastUntil > w.tick)) {
      p.weapon = p.pocket;
      delete p.pocket;
    }
    if (p.reload) reloading(w, p);
    // Nobody shoots in an elevator.
    const input = (!elevatorRide(w, p) && inputs[p.id]) || {};
    const car = full && (input.window || p.window) && !p.weapon && driver(w, p);
    if (car) {
      const out = () => leanOut(w, p, car, input, people, destroyTarget);
      if (input.shoot || p.window?.wish) holdToAccount(w, p, { things: [...w.cars, ...(w.aircraft ?? [])], value: vehicleValue }, out);
      else out();
    } else if (p.window) delete p.window;
    if (!p.weapon) continue;
    if (input.brake < 0)
      holdToAccount(w, p, { things: [...w.cars, ...(w.aircraft ?? [])], value: vehicleValue }, () => fire(w, p, input, people, destroyTarget));
    else fire(w, p, input, people, destroyTarget);
  }
  updateBrawls(w, inputs, people, (p) => canBrawl(w, p));
  updateTraining(w);
  for (const p of Object.values(w.players)) {
    if (p.job?.mission !== 'target') continue;
    const target = w.people.find((n) => n.contract === p.job.id);
    if (target && !target.fall?.fatal) {
      // The mark on the map follows a target on the run.
      if (target.panic && dist(target, p.job.goal) > 4) Object.assign(p.job.goal, { x: target.x, z: target.z });
      continue;
    }
    if (target?.fall.missionHit) completeMission(w, p);
    else {
      p.job = null;
      p.missionResult = { at: w.tick, reward: 0 };
    }
  }
  updateGuests(w, people);
  updateTenants(w);
  for (const p of w.people) stroll(w, p, people);
  const orders = junctionOrders(w), afoot = walking(w, people), nearby = [];
  for (let c of w.cars) {
    if (c.cargo) {
      const unloaded = updateLoad(w, c, people);
      if (unloaded) sync(w.players[unloaded.driver], unloaded);
      const job = w.players[c.driver]?.job;
      if (
        !c.ramp &&
        c.cargo &&
        job?.kind === 'recovery' &&
        job.car === c.id &&
        job.target === c.cargo &&
        !job.loaded
      ) {
        job.loaded = true;
        job.goal = workshop;
      }
    }
    // Nobody at the wheel, or somebody who lost the connection.
    const driven = w.players[c.driver]?.online;
    if (!driven && c.recoil) settleImpact(w, c, people, dt);
    if (!driven && c.skid) slide(w, c, people, dt);
    if (c.moved) settleDown(w, c, people);
    if (c.wreck) {
      const author = w.players[c.driver];
      if (author) {
        answerable(w, author, () => tumble(w, c, people));
        syncPose(author, c);
      } else tumble(w, c, people);
    }
    else if (c.ai && (!c.police || c.police === 'beat')) traffic(w, c, afoot, orders, nearby);
    else if (c.type === 'bus' && w.tick % 30 === 0) recoverBus(w, c, people);
  }
  // Copy the final pose after both player input and NPC traffic, independent of join order.
  syncPassengers(w);
  updateArmored(w, people, armoredTools);
  for (const p of Object.values(w.players)) if (p.online) watchDriver(w, p, driver(w, p), inSight);
  spotStolenCars(w, inSight);
  for (const p of Object.values(w.players)) {
    if (!p.online) continue;
    if (inCustody(p)) {
      const end = updateCustody(w, p, people);
      if (end === 'over') jail(w, p);
      else if (end) {
        release(w, p);
        delete p.arrest;
        report(w, p, p, false, true);
      }
    } else if (p.pursuit) {
      const end = updatePursuit(w, p, dt, people, policing);
      if (!end) continue;
      if (end === 'fine') {
        writeFine(w, p);
        standDown(w, p);
        continue;
      }
      bookFines(p);
      if (!detain(w, p, people, (cop) => handsFree(w, p, cop))) {
        standDown(w, p);
        jail(w, p);
      }
    }
  }
  chargeDeaths(w, people);
  updateInquiries(w, people);
  updateForce(w, people, returnToCar);
  keepRing(w, vehicle, (c) => clearRing(w, c));
  clearScene(w);
}

function skiCommand(w, p, key) {
  const gear = equipment(w, p);
  if (snowGear(key) && key === gear) {
    if (p.v > 2) return 'skiStop';
    stow(w, p);
    return 'ok';
  }
  if (action(w, p) !== 'skiStation') return 'busy';
  if (key === 'skiStation') return key;
  const station = stationAt(p);
  const index = lifts.findIndex((line) => line.base === station);
  if (key === 'takeLift') {
    if (index < 0) return 'busy';
    w.liftRides ??= {};
    if (Object.values(w.liftRides).some((r) => r.index === index && r.s < 14)) return 'busy';
    stow(w, p);
    pocket(p);
    w.liftRides[p.lot] = { index, s: 0, gear: snowGear(gear) ? gear : null };
    Object.assign(p, cabinAt(lifts[index], 0), { v: 0 });
    return 'ok';
  }
  if (snowGear(key)) {
    stow(w, p);
    pocket(p);
    w.skating[p.lot] = key;
    p.v = 0;
    return index < 0 ? 'chooseRun' : 'ok';
  }
  if (index >= 0 || !snowGear(gear)) return 'busy';
  const target = runs[Number(key.at(-1)) - 1][1];
  p.a = Math.atan2(target.z - p.z, target.x - p.x);
  return 'ok';
}

function leaveLift(w, p) {
  leaveRide(w, p, placeWalker);
  const ride = liftRide(w, p);
  if (!ride) return;
  const line = lifts[ride.index];
  const end = ride.s > line.length / 2 ? line.top : line.base;
  delete w.liftRides[p.lot];
  const at = pose(end.x, end.z + 8, 2.2);
  if (!placeWalker(w, p, at, 14)) Object.assign(p, at);
  if (ride.gear) w.skating[p.lot] = ride.gear;
}

function rideLift(w, p, step) {
  const ride = liftRide(w, p), line = lifts[ride.index];
  // Accelerate out of the bay, then slow over the same stopping distance.
  const remaining = line.length - ride.s;
  p.v = Math.min(p.v + 2.4 * step, 15, Math.sqrt(4.8 * remaining));
  ride.s = Math.min(line.length, ride.s + p.v * step);
  Object.assign(p, cabinAt(line, ride.s));
  if (ride.s >= line.length) leaveLift(w, p);
}
