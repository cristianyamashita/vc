import { dueFor } from './traffic-stop.js';
import { repeatOptions } from './workshop.js';
import { cityMenu, activityText, objective } from './city-menu.js';
import { radio } from './radio.js';
import { sceneOf, waiting } from './waiting.js';
import { liftRide, lifts, snowGear, stationAt } from './yuki.js';
import { carried, funTurn, pier, pierNear, rideAt, rides, rideWait, snackPrice, stallAt } from './pier.js';
import { atLift, brands, entranceAt, local, onFlight, visit, visitKeys } from './addresses.js';
import { unitAt } from './home-rooms.js';
import { elevatorRide, garageKey, rideState } from './elevators.js';
import { inLookout, inMall, skyLift, tip, tower } from './sky-tower.js';
import { elevatorPanel } from './elevator-panel.js';
import { missions, missionHours, remainingSeconds } from './missions.js';
import {
  fleet, services, workshopParts, rentalExtras, onTrack, neonSettings, neonOrder, vinyls, wrapOrder,
} from './speedway.js';
import { weapons, magazine, maxPitch, mostSpare, roundsOf, steady, wheelChoices, wheelGun, windowChoices, windowWeapon } from './weapons.js';
import { canLean, sideFor, ownSide, spreadAt, steepest } from './drive-by.js';
import { fabrics, accessoryColors, bathing, fits, garments, hides, rack, pieceCost, clothingCost, clothingOrder, tryOn, uncolored } from './clothing.js';
import { hairStyles, cutsFor, cutOn, hairColors, hairPrices, hairSettings, lookCost, hairOrder, lookOrder, firstVisit } from './barber.js';
import { bodyOf, bodies, defaultLevel, physiqueFields, eyeColors, faceShapes, firstLook, readCharacter, skinTones, writeCharacter } from './character.js';
import {
  aircraftTypes,
  availableAircraft,
  ticketPrice,
  aboard,
  reserved,
  nearOffice,
  pendingFlight,
  landingField,
  flightLimits,
  flightCeiling,
} from './aviation.js';
import { fieldsFor, fieldById, standOf, carRent } from './airfields.js';
import { isIndoors, roomName, packAction } from './house-plan.js';
import { activate, carList, choiceKey, keyName, shortcut, showChoices } from './menus.js';
import { canSkate, equipment, escapeMeters, hasBoard, stuck } from './skating.js';
import { sandGrade, sandUnder } from './sand.js';
import { bedding, gestureOf, posing, seatNear } from './gestures.js';
import { wayOut } from './way-out.js';
import { canLeap } from './footing.js';
import { fightPanel } from './fight-panel.js';
import { rangeCard, rangeDesk, rangeMenu } from './club-ui.js';
import { hotelDesk, nightsLeft, ownRoom } from './hotel-ui.js';
import { resortOf, statusOf, suiteOf } from './hotel.js';
import { forSale, numberPlate, usedCarAt, usedShopAt } from './car-market.js';
import { fullOffer, gpsOffer, gpsPrice, legalOffer, paintOffer } from './car-services.js';
import { clubById, clubs, laneAt } from './clubs.js';
import { resortNear, resorts } from './seafront.js';
import { kickOf, trainingOf } from './training.js';
import { soleWindow } from './one-window.js';
import { photoMode } from './photo.js';
import { photographer } from './estate-photo.js';
import { watchCopy } from './saved-copy.js';
import { clock, replayMode } from './replay.js';
import { recentReels, replays } from './replay-store.js';
import { anonymous, createRecorder, fromFile, largest, rate, toFile } from './tape.js';
import { choosing, kneeling, treatments } from './medic.js';
import { prison, cellAt } from './prison.js';
import { shuttle, busStops, lines, nearbyBus, nextStop, stopDistance, stopPay } from './transit.js';
import { arrestTicks } from './police.js';
import { forceSize } from './precinct.js';
import { custodyCut, orderTicks } from './officers.js';
import { alongside, createPair, pairHurdle, trust } from './duo.js';
import { nameOf, wayOf } from './tutor.js';
import { noaOrders } from './noa-orders.js';
import { away } from './valet.js';
import { partnerLook, partnerOf } from './partner.js';
import { createDrill, drills } from './drill.js';
import { createPilot } from './pilot.js';
import { aimDefaults, carried as gunsOf, mouseAim, nextWeapon, perPixel, roundsPanel } from './combat.js';
import { laneAssist } from './lane-assist.js';
import { arcadeSteering, drivingSpecs, steeringSpeed, stickTurn } from './handling.js';
import { platformAction, truckingPay } from './trucks.js';
import { maverickStripe } from './classics.js';
import {
  neighborhoodModels,
  axleLayout,
  paintOptions,
  canRepaint,
  canWrap,
  paintOf,
  sportsPaints,
  premiumModels,
  isModel3,
  isTesla,
  isCar,
  isHeavy,
  isTruck,
  hasPilot,
  gearLimits,
  gearText,
  selectedGear,
  bodyType,
} from './drivetrain.js';
import { navigationCards } from './directions.js';
import { mapPanel, chart, accessName, modelKey } from './navigation.js';
import { poseSample } from './motion.js';
import { tutorGuide } from './tutor-panel.js';
import { createBill } from './bill-panel.js';
import { newsArchive, reporter } from './news.js';
import { createNewspaper } from './news-panel.js';
import { createCarInfo, hasInfo } from './car-info.js';
import { createPlaceInfo, houseKey, placeName, placeOf } from './place-info.js';
import { createWelcome } from './welcome.js';
import { createRoomMotion } from './room-motion.js';
import { adopt, advanced, autoLevel, restoreGraphics, preset, levels, switches } from './quality.js';
import { atCounter, deedOf, doorOf, holds, homeAt, offerAt, tenanted } from './estate.js';
import { dealText, investNotice, tabletMenu } from './tablet.js';
import { atHifi, atPoolTable, hifiHeard, hifiStation } from './hifi.js';
import { pianoPanel } from './piano.js';
import { interiorKey } from './properties.js';
import { lawyerMenu } from './lawyer-panel.js';
import { inBank, quoteTicks } from './invest.js';
import { inCustody } from './officers.js';
import { emptyMenu, fuelGauge, fuelMenu, dealText as fuelDealText, lowFuel, rescueText, stationName } from './fuel-ui.js';
import { estateMenu, estateNotice, homeName, letTo } from './estate-ui.js';
import { menus } from './bar-quarter.js';
import { VERSION, dist, height, snowCover, clamp, dealerOpen, barAt, inAgency, inYard, houseAt } from './world.js';
import {
  world,
  missionBlock,
  restoreCrowd,
  join,
  step,
  move,
  dt,
  respawnTicks,
  recovering,
  action,
  usualAction,
  atDealer,
  nearest,
  command,
  teleportKey,
  weatherModes,
  destination,
  driver,
  occupiedCar,
  rentalCar,
  rentalQuote,
  canReturnAtDesk,
  availableSeat,
  canBrawl,
  canGesture,
  flightSeat,
  garage,
  prices,
  barPrices,
  fridgeMenu,
  withBeer,
  catalog, dealerModel,
  canDeliver,
  canSell,
  salePrice,
} from './core.js';
import { strings } from './strings.js';
import { drawStyle, nameLength, maxStyles, paintStyles, sameStyle, styleOf } from './paint-styles.js';
import { hasMarks, randomMarks, signOrders } from './signature.js';
import { signEditor } from './sign-editor.js';
import { loading } from './loading.js';
import { prefetch } from './glb.js';
import { sound } from './audio.js';
import { voices } from './voices.js';
import { credentials, exportKey, importKey } from './identity.js';
const $ = (id) => document.getElementById(id),
  modal = $('modal'),
  content = $('content'),
  city = $('city');
const pref = 'vc.hydratationCity.prefs.v1',
  settings = {
    wet: true,
    sky: true,
    wind: true,
    animation: true,
    shadows: true,
    reflections: true,
    steering: arcadeSteering,
    laneAssist: false,
    parkedNeon: true,
    parkedHeadlights: true,
    fps: true,
    showKeys: false,
    sound: true,
    voices: true,
    subtitles: true,
    music: true,
    ...aimDefaults,
    ...JSON.parse(localStorage.getItem(pref) || '{}'),
  };
settings.quality ??= settings.auto === false ? 'high' : 'auto';
delete settings.auto;
restoreGraphics(settings);
settings.replay ??= 30;
settings.bloom ??= !['low', 'balanced'].includes(settings.quality);
city.parentElement.classList.toggle('show-keys', settings.showKeys);
let lang = localStorage.getItem('app_lang') || 'en';
function t(k) {
  const text = strings[k]?.[['en', 'pt', 'ja'].indexOf(lang)] || strings[k]?.[0] || k;
  if (typeof text !== 'string' || !text.includes('{mate')) return text;
  const who = partnerOf(p);
  const name = nameOf(who, lang);
  return text.replaceAll('{mate}', name).replaceAll('{mateOf}', (who === 'leo' ? 'do ' : 'da ') + name);
}
for (const control of document.querySelectorAll('[data-shortcut]'))
  shortcut(control, control.dataset.shortcut, control.matches('select') ? control.parentElement : control);
function translate() {
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
  $('lang-switcher').value = lang;
  $('latency').title = t('latency');
  $('time').title = t('environment');
  for (let el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const id of [
    'flight',
    'ascend',
    'descend',
    'level',
    'precision',
    'cruise',
    'altitude',
    'airspeed',
    'skate-modes',
    'skate-normal',
    'skate-fast',
  ]) {
    $(id).title = t(id);
    $(id).setAttribute('aria-label', t(id));
  }
  for (let k of ['help', 'config', 'backpack', 'missions', 'map']) $(k).title = t(k);
  $('view').title = t('camera');
  $('parking').title = t('parking');
  $('lan').title = t('rooms');
  $('lang-switcher').setAttribute('aria-label', t('language'));
  $('theme-switcher').title = t('theme');
  $('close').setAttribute('aria-label', t('closeMenu'));
  $('radar').setAttribute('aria-label', t('map'));
  $('photo').setAttribute('aria-label', t('photo'));
  $('care').setAttribute('aria-label', t('care'));
  $('photo-zoom').setAttribute('aria-label', t('photoZoom'));
  $('photo-orbit').setAttribute('aria-label', t('photoOrbit'));
  replay?.translate();
  piano?.translate();
  newspaper?.label();
}
let replay, newspaper, piano;
$('lang-switcher').onchange = (e) => {
  lang = e.target.value;
  localStorage.setItem('app_lang', lang);
  translate();
  updatePanels();
  city.focus();
};
document.body.classList.toggle('light', localStorage.getItem('app_theme') === 'light');
$('theme-switcher').onclick = () =>
  localStorage.setItem('app_theme', document.body.classList.toggle('light') ? 'light' : 'dark');
let timer;
function notice(s, time = 3200) {
  clearTimeout(timer);
  $('notice').textContent = s;
  timer = setTimeout(() => ($('notice').textContent = ''), time);
}
let solo = world(),
  me = 'local',
  w = solo,
  p = join(w, me, 'Solo'),
  db,
  room = null,
  seq = 0,
  lastState = 0,
  pending = [],
  pin = null,
  entries = [],
  muted = new Set();
translate();
const lane = laneAssist();
const pilot = createPilot((key) => {
  const there = key === 'arrived' || key === 'inGarden';
  if (there) pin = null;
  notice(key === 'duoParked' ? guide.called() + ' · ' + t(key) : t(key));
  if (there) pair.arrived();
}, act);
pilot.prefer(settings.byStreets);
let pilotCar;
let cam = { yaw: 0, pitch: 0, fps: 0, first: false, cinema: false, parking: null };
// Walks beside the player on this screen only and keeps the list of what is done.
const guide = tutorGuide({
  $, t, notice, dialog, element, button, close, act, settings, content,
  savePrefs: () => localStorage.setItem(pref, JSON.stringify(settings)),
  game: { duoMenu, player: () => p, focus: () => city.focus({ preventScroll: true }), driving: () => !!occupiedCar(w, p) },
});
cam.tutor = guide.tutor;
const orders = noaOrders(guide.tutor, {
  options: () => ({ streets: settings.byStreets }),
  say: (key, car, n, total) => notice(
    guide.called() + ' · ' + t(key).replace('{car}', car ? t(modelKey(car.type)) : '').replace('{n}', n).replace('{total}', total), 5200),
});
const pair = createPair(pilot, cam, (key) => notice(guide.called() + ' · ' + t(key), 4200));
const withPartner = () => !room && !guide.hidden && !guide.waiting;
let windowTrigger = false;
function shareRide(d, outside) {
  let hurdle = room ? 'duoNotNow' : pairHurdle(w, p);
  if (!hurdle && !driver(w, p) && command(w, p, 'slide') !== 'ok') hurdle = 'duoNoWheel';
  if (hurdle) return notice(t(hurdle));
  orders.stop();
  guide.callPartner();
  resetKeys();
  pilotCar = driver(w, p).id;
  // Another destination on the way changes nothing about where the player is.
  if (cam.gunner) {
    cam.first = !cam.shoulder;
    outside = true;
  }
  pair.start(w, p, d, outside);
}
function duoHelp() {
  dialog('duoTitle');
  element('strong', guide.called() + ' · ' + t('duoLevel' + trust(p)));
  element('p', (p[partnerOf(p)]?.trips || 0) + ' ' + t('duoTrips') + ' · ' + (p[partnerOf(p)]?.escapes || 0) + ' ' + t('duoEscapes'));
  const hurdle = pairHurdle(w, p);
  if (hurdle) element('p', t(hurdle)).className = 'duo-hurdle';
  for (const id of ['duoTask', 'duoOrders', 'duoHelp', 'drillGo-fight', 'duoRisk']) element('p', t(id));
  button(t('rentalBack'), duoMenu, content, '0');
}
function duoMenu(page = '') {
  dialog('duoTitle');
  const box = element('section');
  box.id = 'duo-menu';
  const actions = element('div', '', box);
  actions.className = 'duo-actions';
  function option(id, key, fn, enabled = true, suffix = '') {
    const b = button(t(id) + suffix, fn, actions, key);
    b.id = id;
    b.disabled = !enabled;
  }
  if (['settings', 'training', 'more'].includes(page)) {
    if (page === 'settings') {
      option('duoClothes', 'Q', () => appearanceMenu('outfits', undefined, partnerOf(p)));
      option('duoBuild', 'B', () => appearanceMenu('duoBuild', undefined, partnerOf(p)));
    } else if (page === 'more') {
      const fetching = orders.fetching, cars = drill || fetching ? [] : away(w, p);
      if (fetching) option('duoFetchStop', 'C', () => { close(); orders.stop(); notice(t('duoTogether')); }, true, ' · ' + fetching.progress.done + '/' + fetching.progress.total);
      else option('duoFetch', 'C', fetchCars, !!cars.length, cars.length ? ' · ' + cars.length : '');
    } else {
      for (const [i, kind] of drills.entries()) option('drill-' + kind, '89'[i], () => startDrill(kind));
    }
    option('rentalBack', '0', duoMenu);
    return;
  }
  const activities = () => option('duoGuide', 'G', guide.open, true, ' · ' + guide.count());
  if (room) return activities();
  $('duo-trust').hidden = $('duo-help').hidden = false;
  $('duo-trust').textContent = t('duoTrust') + ' ' + trust(p) + '/5';
  $('duo-help').title = t('help');
  $('duo-help').setAttribute('aria-label', t('help'));
  $('duo-help').onclick = duoHelp;
  if (drill) option('drillLeave', 'X', leaveDrill);
  if (drill?.kind === 'fight') return;
  const car = !pairHurdle(w, p), seat = driver(w, p);
  const together = car && !!seat && withPartner() && guide.tutor.car === seat.id;
  const foot = fights() && wayOf(w, p) === 'foot' && !p.drone && !p.rest;
  const labels = { convoy: 'duoConvoy', stay: 'duoStay', rear: 'duoRear', hunt: 'duoHunt', follow: 'duoTogether' };
  function request(mode, target) {
    close();
    if (mode === 'convoy') {
      const result = command(w, p, 'exit');
      if (result !== 'ok') return notice(t(result));
    }
    pair.stop();
    if (mode === 'convoy') pilot.cancel();
    orders.stop();
    guide.callPartner();
    orders.start(mode, seat, target);
    notice(t(labels[mode]));
  }
  // She leaves on her own, so the player can go on with anything else meanwhile.
  function fetchCars() {
    close();
    pair.stop();
    orders.stop();
    guide.callPartner();
    if (orders.start('fetch', null, null, w, p)) notice(guide.called() + ' · ' + t('valetGo'), 5200);
    else notice(t('valetNowhere'));
  }
  option('duoCover', '1', () => { close(); shareRide(); }, car);
  option('duoDrive', '2', () => map(null, true), car);
  option('duoFollow', '3', () => request('follow'), foot || car || !!p.climb);
  option('duoWait', '4', () => { close(); orders.stop(); guide.wait(); }, (foot || p.climb) && withPartner() && guide.tutor.way === 'foot');
  option('duoPin', '5', () => { close(); shareRide(pin); }, car && !!pin);
  option('duoConvoy', 'F', () => request('convoy'), together && Math.abs(seat.v) < 1);
  option('duoRear', 'R', () => request('rear'), foot && p.floor === 'G');
  const target = !drill && (foot || car) && orders.find(w, p);
  option('duoHunt', 'A', () => request('hunt', target), !!target);
  option('duoStay', 'S', () => request('stay'), together);
  option('duoSettings', 'Q', () => duoMenu('settings'), !drill && (foot || car));
  activities();
  option('duoFight', 'T', () => startDrill('fight'));
  option('duoTraining', '8', () => duoMenu('training'));
  option('duoMore', 'M', () => duoMenu('more'), !drill);
  if (p.pursuit && !pilot.aimless) option('duoAway', '7', () => { close(); shareRide('away'); }, car);
  if (cam.ride && !pilot.fleeing) option(pair.brisk ? 'duoCalm' : 'duoFaster', 'V', () => { close(); pair.hurry(!pair.brisk); });
  if (cam.ride) option(cam.gunner ? 'duoSit' : 'duoLean', '6', () => { close(); pair.lean(); });
  if (pair.active) option(cam.ride ? 'duoBack' : 'duoPeace', '0', () => { close(); pair.stop(); resetKeys(); });
}
let drill = null;
// Into another city, or back. The saved game is `solo` all along.
function enter(next, player) {
  orders.stop();
  pair.stop();
  pilot.cancel();
  recorder.cut();
  w = next;
  p = player;
  guide.syncPartner(p);
  pending = [];
  pin = null;
  cam.parking = cam.previous = null;
  cam.yaw = cam.pitch = 0;
  cam.first = cam.cinema = cam.zoom = false;
  resetKeys();
  close();
}
function startDrill(kind) {
  if (room) return;
  if (!drill) save();
  drill = createDrill(kind, solo.players.local);
  enter(drill.w, drill.p);
  // The second one is all about shooting, so it starts at the window.
  cam.first = !!drill.goal;
  if (kind === 'fight') guide.callPartner();
  else shareRide(drill.goal, true);
  notice(t('drillGo-' + kind), 6000);
  mouse.capture();
}
function leaveDrill() {
  drill = null;
  enter(solo, solo.players.local);
}
function finishDrill() {
  const { kind } = drill, { end, seconds, shots, hits, damage } = drill.result();
  drill.over = true;
  dialog('drills');
  const box = element('section');
  box.id = 'drill-result';
  element('strong', t(end), box);
  element('p', `${t('drillTime-taken')} ${clock(seconds * rate)}  ·  ${t('drillShots')} ${hits} / ${shots}  ·  ${t('drillDamage')} ${damage}%`, box);
  const actions = element('div', '', box);
  actions.className = 'duo-actions';
  button(t('drillAgain'), () => startDrill(kind), actions, '1');
  const other = drills.find((k) => k !== kind);
  button(t('drill-' + other), () => startDrill(other), actions, '2');
  button(t('drillLeave'), leaveDrill, actions, '3');
}
// The last minutes are kept here and in this browser, reel by reel.
const recorder = createRecorder({
  minutes: settings.replay,
  keep: (reel) => recentReels.keep(reel).catch(() => {}),
  drop: (reel) => recentReels.drop(reel).catch(() => {}),
});
const goesAlong = alongside(dt);
const record = () => {
  const car = occupiedCar(w, p);
  recorder.sample(w, me, car, goesAlong(guide.tutor, cam, car));
};
// Opened in another window, this one stops where it is and never saves again.
const sole = soleWindow(() => !room && elsewhere());
function elsewhere() {
  dialog('elsewhere');
  const box = element('section');
  box.id = 'elsewhere';
  element('p', t('elsewhereText'), box);
  element('small', t('elsewhereHint'), box);
  button(t('elsewhereHere'), () => location.reload(), box, 'Enter');
}
function save() {
  if (!db || room || !sole.holds()) return;
  let tx = db.transaction('saves', 'readwrite');
  tx.objectStore('saves').put({ id: 'solo', world: solo });
  tx.onabort = () => notice(t('lost'));
  // Hand off the write immediately, even if a reload follows the pickup.
  tx.commit?.();
}
async function restore() {
  let req = indexedDB.open('HydratationCityDB', 1);
  req.onupgradeneeded = () => req.result.createObjectStore('saves', { keyPath: 'id' });
  await new Promise((ok, fail) => {
    req.onsuccess = ok;
    req.onerror = fail;
  });
  db = req.result;
  db.onversionchange = () => {
    db.close();
    db = null;
  };
  let get = db.transaction('saves').objectStore('saves').get('solo');
  await new Promise((ok, fail) => {
    get.onsuccess = ok;
    get.onerror = fail;
  });
  // Language and character are asked before anything was ever saved.
  if (!get.result && !localStorage.getItem(pref)) settings.welcomed = false;
  if (get.result) {
    let old = get.result.world;
    if (old?.version !== VERSION || !old.players.local) {
      db.close();
      db = null;
      throw Error();
    }
    w = solo = old;
    restoreCrowd(w);
    p = join(w, 'local', w.players.local.name);
    guide.syncPartner(p);
  }
}
window.addEventListener('pagehide', () => {
  recorder.cut();
  if (room) rememberRoom(room);
  else save();
});
function element(tag, txt, parent = content) {
  let e = document.createElement(tag);
  if (txt) e.textContent = txt;
  parent.append(e);
  return e;
}
let choiceIndex = 0;
function button(text, fn, parent, key = choiceKey(choiceIndex++)) {
  let b = element('button', text, parent);
  shortcut(b, key, b, key !== '+' && key !== '-');
  b.onclick = fn;
  return b;
}
let refreshMap;
// The page of the tablet or of the counter of the bank that is open
let tabletPage = null;
function clearMap() {
  refreshMap = null;
  $('map-tools').hidden = $('map-help').hidden = true;
  $('map-mark').onclick = $('map-layer').onclick = $('map-streets').onclick = null;
  $('map-help').onclick = null;
}
// The way to the screen before this one, on the bar of the menu. Esc then goes back
// instead of closing the menu.
function backTo(fn) {
  $('back').hidden = !fn;
  $('back').onclick = fn ?? null;
}
function dialog(title) {
  $('duo-trust').hidden = $('duo-help').hidden = true;
  delete cam.shopPreview;
  delete cam.appearancePreview;
  clearMap();
  resetKeys();
  choiceIndex = 0;
  delete modal.dataset.prefix;
  modal.classList.remove('tablet');
  tabletPage = null;
  backTo();
  $('title').textContent = t(title);
  content.replaceChildren();
  if (!modal.open) modal.showModal();
}
function close() {
  $('choices')?.close();
  modal.close();
}
$('close').onclick = close;
modal.onclose = () => {
  if (modal.open) return;
  if (sole.lost && !room) return elsewhere();
  delete cam.shopPreview;
  delete cam.appearancePreview;
  delete cam.preview;
  delete cam.previewSlot;
  modal.classList.remove('previewing');
  clearMap();
  city.focus();
  if (drill?.over) leaveDrill();
  // The key or the click that closed the menu gives the mouse back to the game.
  mouse.capture();
};
function help() {
  dialog('help');
  for (let key of [
    'guide',
    'menuHelp',
    'missionHelp',
    'lifeHelp',
    'jobsHelp',
    'medicHelp',
    'bankHelp',
    'gunHelp',
    'wheelHelp',
    'rangeHelp',
    'resortHelp',
    'hotelHelp',
    'seaHelp',
    'manorHelp',
    'leisureHelp',
    'agencyHelp',
    'bankOfficeHelp',
    'tabletHelp',
    'trailerHelp',
    'pierHelp',
    'deckHelp',
    'fightHelp',
    'jumpHelp',
    'gestureHelp',
    'photoHelp',
    'replayHelp',
    'skatingHelp',
    'skiHelp',
    'houseGuide',
    'buildingGuide',
    'homeGuide',
    'furnitureHelp',
    'keys',
    'carInfoHelp',
    'placeInfoHelp',
    'revHelp',
    'fuelGuide',
    'voicesHelp',
    'parkingHelp',
    'reverseHelp',
    'crashHelp',
    'motoHelp',
    'flightHelp',
    'ticketHelp',
    'airHelp',
    'airPilotHelp',
    'airOffer',
    'rentalHelp',
    'trackHelp',
    'tuningHelp',
    'neonHelp',
    'parkedHelp',
    'rideHelp',
    'busHelp',
    'truckHelp',
    'truckingHelp',
    'pursuits',
    'billHelp',
    'lawyerHelp',
    'armoredHelp',
    'roofs',
    'tips',
    'rampTip',
    'mapGuide',
    'graphicsHelp',
    'soloControlsGuide',
    'cityRepairsGuide',
    'laneHelp',
    'radioHelp',
    'pilotHelp',
    'districtHelp',
    'usedHelp',
    'usedAdvice',
    'usedCycle',
    'extraHelp',
    'characterHelp',
    'barberHelp',
    'clothingHelp',
    'soloGuide',
    'tutorHelp',
    'newsHelp',
  ])
    element('p', t(key));
}
$('help').onclick = help;
function change(k) {
  settings[k] = !settings[k];
  if (k === 'showKeys') city.parentElement.classList.toggle('show-keys', settings.showKeys);
  localStorage.setItem(pref, JSON.stringify(settings));
}
$('config').onclick = () => {
  dialog('config');
  const environment = button(t('environment'), environmentPanel, content, 'H');
  environment.id = 'environment-settings';
  environment.hidden = !w.soloControls;
  const steeringRow = element('label', t('keyboardSteering'));
  const steering = element('select', '', steeringRow);
  steering.id = 'keyboard-steering';
  steering.setAttribute('aria-label', t('keyboardSteering'));
  shortcut(steering, 'S', steeringRow);
  for (const [value, key] of ['steerSoft', 'steerQuick', 'steerSharp', 'steerArcade'].entries())
    element('option', t(key), steering).value = value;
  steering.value = settings.steering;
  steering.onchange = () => {
    settings.steering = Number(steering.value);
    localStorage.setItem(pref, JSON.stringify(settings));
  };
  settingRow('laneAssist', 'Z');
  settingRow('parkedNeon', 'N');
  settingRow('parkedHeadlights', 'B');
  aimRows();
  let row = element('label', t('quality')),
    select = element('select', '', row);
  select.id = 'quality';
  select.setAttribute('aria-label', t('quality'));
  shortcut(select, 'Q', row);
  for (let k of levels) element('option', t(k), select).value = k;
  select.value = settings.quality;
  const showTest = graphicsTest(select, () => refreshAll());
  const refresh = graphicsPanel();
  const refreshAll = () => {
    showTest();
    refresh();
    for (let k of switches) $('hc-' + k).checked = settings[k];
  };
  select.onchange = () => {
    preset(settings, select.value);
    localStorage.setItem(pref, JSON.stringify(settings));
    refreshAll();
  };
  for (const k of [...switches, 'fps', 'showKeys']) settingRow(k, choiceKey(choiceIndex++));
  for (const k of ['shadows', 'bloom', 'reflections']) $('hc-' + k).addEventListener('change', refresh);
  settingRow('sound', 'V');
  settingRow('voices', 'O');
  settingRow('subtitles', 'L');
  settingRow('music', 'M');
  recordingRow();
};
// Times the levels on this computer. Automatic follows the result from then on.
let gauge, testing = false;
async function testGraphics(all) {
  const rest = () => new Promise((ok) => setTimeout(ok, 40));
  testing = true;
  try {
    const tested = await gauge.run(w, p, { all, before: settings.tested, rest });
    if (!tested) return false;
    adopt(settings, tested);
    localStorage.setItem(pref, JSON.stringify(settings));
    return true;
  } catch (error) {
    console.warn(error);
    return false;
  } finally {
    // One more pause, so that the frame counter starts after the test.
    await rest();
    testing = false;
  }
}
// The button for the test, and below it what the last one found.
function graphicsTest(select, done) {
  const start = button(t('testGraphics'), async () => {
    start.disabled = true;
    result.textContent = t('testingGraphics');
    const finished = await testGraphics(true);
    if (!start.isConnected) return;
    start.disabled = false;
    if (finished) done();
    else result.textContent = t('testStopped');
  }, content, 'T');
  start.id = 'test-graphics';
  const result = element('p');
  result.id = 'graphics-result';
  result.setAttribute('role', 'status');
  function show() {
    const { level, fps = {} } = settings.tested ?? {};
    select.options[0].textContent = t('auto') + (level ? ` (${t(autoLevel(settings))})` : '');
    const list = levels.filter((k) => fps[k]).map((k) => t(k) + ' ' + (fps[k] > 120 ? '120+' : fps[k])).join(' · ');
    result.textContent = !level ? '' :
      t('testedLevel').replace('{level}', t(level)) + (list && ' ' + t('testedFps').replace('{list}', list));
  }
  show();
  return show;
}
function graphicsPanel() {
  const panel = element('details');
  panel.id = 'advanced-graphics';
  element('summary', t('advancedGraphics'), panel);
  const requirements = { shadowPixels: 'shadows', reflectionPixels: 'reflections', bloomPower: 'bloom' };
  const controls = {};
  for (const [key, values] of Object.entries(advanced)) {
    const row = element('label', t(key), panel);
    const select = controls[key] = element('select', '', row);
    select.id = 'hc-' + key;
    select.setAttribute('aria-label', t(key));
    element('option', t('followPreset'), select).value = '';
    for (const v of values) {
      const label = v === 0 ? t('effectOff') : key === 'surfaceDetail' ? t('effectOn') :
        key === 'contactSamples' ? String(v) : v + (key.endsWith('Pixels') ? ' px' : '%');
      element('option', label, select).value = v;
    }
    select.onchange = () => {
      if (select.value === '') delete settings[key];
      else settings[key] = Number(select.value);
      localStorage.setItem(pref, JSON.stringify(settings));
    };
  }
  function refresh() {
    for (const [key, select] of Object.entries(controls)) {
      select.value = settings[key] ?? '';
      select.disabled = !!requirements[key] && !settings[requirements[key]];
    }
  }
  element('button', t('restoreGraphics'), panel).onclick = () => {
    restoreGraphics(settings, true);
    refresh();
    localStorage.setItem(pref, JSON.stringify(settings));
  };
  refresh();
  return refresh;
}
function settingRow(k, key) {
  const row = element('label', t(k)),
    box = element('input', '', row);
  box.id = 'hc-' + k;
  box.type = 'checkbox';
  shortcut(box, key, row);
  box.checked = settings[k];
  box.onchange = () => change(k);
}
// How the mouse aims, and how much a shot shakes the view.
function aimRows() {
  settingRow('mouseAim', 'F');
  settingRow('invertAim', 'I');
  for (const [k, key, min, max, step] of [['aimSpeed', 'A', 0.2, 3, 0.1], ['shake', 'X', 0, 100, 10]]) {
    const row = element('label', t(k)), box = element('input', '', row), value = element('output', '', row);
    row.className = 'slider';
    Object.assign(box, { type: 'range', id: 'hc-' + k, min, max, step, value: settings[k] });
    box.setAttribute('aria-label', t(k));
    shortcut(box, key, row);
    const show = () => (value.textContent = k === 'shake' ? settings[k] + '%' : settings[k].toLocaleString(lang, { minimumFractionDigits: 1 }) + '×');
    box.oninput = () => {
      settings[k] = Number(box.value);
      localStorage.setItem(pref, JSON.stringify(settings));
      show();
    };
    show();
  }
}
// How much is recorded, here and in the list of replays.
function recordingRow() {
  const row = element('label', t('replayKeep')),
    select = element('select', '', row);
  select.id = 'replay-minutes';
  select.setAttribute('aria-label', t('replayKeep'));
  shortcut(select, 'R', row);
  for (const minutes of [0, 15, 30])
    element('option', minutes ? t('replayMinutes').replace('{n}', minutes) : t('replayOff'), select).value = minutes;
  select.value = settings.replay;
  select.onchange = () => {
    settings.replay = recorder.minutes = Number(select.value);
    localStorage.setItem(pref, JSON.stringify(settings));
    if (settings.replay) return recorder.trim();
    // Turning it off also forgets what was recorded.
    recorder.cut();
    recorder.reels.length = 0;
    recentReels.clear().catch(() => {});
  };
}
function clockText(hour) {
  const minutes = Math.floor(hour * 60 + 1e-8) % 1440;
  return [Math.floor(minutes / 60), minutes % 60].map((n) => String(n).padStart(2, '0')).join(':');
}
function environmentPanel() {
  if (!w.soloControls) return;
  dialog('environment');
  const form = element('form');
  form.id = 'environment';
  const time = element('input', '', element('label', t('gameTime'), form));
  const initial = clockText(w.hour);
  Object.assign(time, { type: 'time', name: 'hour', required: true, value: initial });
  const pauseRow = element('label', t('pauseClock'), form);
  const pause = element('input', '', pauseRow);
  Object.assign(pause, { type: 'checkbox', name: 'paused', checked: !!w.hourPaused });
  shortcut(pause, 'P', pauseRow);
  const row = element('label', t('weather'), form);
  const weather = element('select', '', row);
  weather.name = 'weather';
  weather.setAttribute('aria-label', t('weather'));
  shortcut(weather, 'W', row);
  for (const mode of weatherModes) element('option', t('weather-' + mode), weather).value = mode;
  weather.value = w.soloWeather ?? w.weather;
  let repairs;
  // A room that was started before the crews existed does not know them.
  if (w.crews) {
    repairs = element('select', '', element('label', t('cityRepairs'), form));
    repairs.name = 'repairs';
    for (const mode of ['normal', 'quick']) element('option', t('repairs-' + mode), repairs).value = mode;
    repairs.value = w.soloRepairs ?? 'normal';
    shortcut(repairs, 'R', repairs.parentElement);
  }
  const apply = element('button', t('airUpdate'), form);
  shortcut(apply, 'Enter');
  form.onsubmit = (event) => {
    event.preventDefault();
    if (!w.soloControls) return;
    const minutes = time.value === initial && !pause.checked ? '-' : time.valueAsNumber / 60000;
    close();
    act(`sky:${minutes}:${Number(pause.checked)}:${weather.value}${repairs ? ':' + repairs.value[0] : ''}`);
  };
}
$('time').onclick = environmentPanel;
function explore(page) {
  cityMenu(
    w,
    p,
    cam,
    {
      dialog,
      element,
      button,
      option,
      close,
      t,
      estate,
      setPin(d) {
        pin = d;
        notice(t(d.place));
      },
      locate,
      settings,
      savePrefs() {
        localStorage.setItem(pref, JSON.stringify(settings));
      },
      room,
    },
    page,
  );
}
$('explore').onclick = () => explore();
function act(k) {
  if (k === 'use' && ['vault', 'portMenu'].includes(action(w, p))) return explore(action(w, p));
  if (k === 'elevator' || (k === 'use' && action(w, p) === 'elevator')) return chooseFloor();
  if (k.startsWith('race') || k.startsWith('shift') || k === 'crewJoin' || k === 'cup') {
    pin = null;
    if (pilot.active) pilot.cancel('manual');
  }
  // Keep the choice local. Only the selected action with the exact vehicle
  // ID crosses the network, where proximity and seat availability are checked.
  if (k === 'bus' || (k === 'use' && action(w, p) === 'bus')) return busMenu();
  if (room) {
    const primary = k === 'use' ? action(w, p) : k;
    // Validate the displayed transaction explicitly. A generic "use" on an
    // older snapshot could instead exit the vehicle or enter another one.
    if (primary === 'handoff' || primary === 'sell' || (primary === 'exit' && p.offer?.accepted)) k = primary;
    if (
      ['airfield', 'boardAircraft', 'returnAircraft', 'stopover', 'carRental', 'returnCar'].includes(primary)
    )
      k = primary;
    if (['refuel', 'noFuel', 'speedway', 'tuning', 'barber', 'clothingStore', 'agency', 'bankOffice', 'lawyer'].includes(primary)) k = primary;
    if (
      [
        'salvage',
        'landBoat',
        'aid',
        'detain',
        'extinguish',
        'handover',
        'loadPatient',
        'deliverPatient',
        'takeBag',
        'loadBag',
        'rally',
        'grabCash',
      ].includes(primary)
    )
      k = primary;
    if (primary === 'rob' || (p.job?.mission && primary)) k = primary;
    if (['sit', 'standUp', 'sleep', 'wakeUp', 'eat', 'removePack', 'wearPack', 'fridge', 'drinkBeer', 'jumpOff', 'climbUp', 'climbDown', 'slideDown', 'liftUp', 'liftDown'].includes(primary)) k = primary;
    if (primary === 'takeBoard' || primary === 'stealBoard') k = primary;
    if (['serveStop', 'truckCompany', 'winch', 'deliverCar', 'deliverLoad'].includes(primary)) k = primary;
    if (visitKeys.includes(primary)) k = primary;
    if (['rangeMenu', 'rangeStop', 'rangeDesk'].includes(primary)) {
      if (!w.training) return notice(t('clubUpdate'));
      k = primary;
    }
    if (['hotelDesk', 'greet', 'throwOut'].includes(primary)) k = primary;
    if (['funRide', 'snack'].includes(primary) && !w.funRides) return notice(t('pierUpdate'));
    if (['openDoor', 'closeDoor', 'openWindow', 'closeWindow'].includes(primary)) {
      if (!w.houseDoors) return notice(t('houseUpdate'));
      k = primary;
    }
    if (k === 'handoff' && !w.cityLife) return notice(t('yardUpdate'));
    if (!w.barInteriors && ['bar', 'barMenu', 'leaveBar'].includes(primary)) return notice(t('barUpdate'));
    room.send('action', { key: k, seq: ++seq });
    // Actions and movement have independent high-water marks on the server.
    rememberRoom(room);
    return;
  }
  let result = command(w, p, k);
  if (result === 'lookDone') guide.syncPartner(p);
  if (k === 'repair' && result === 'ok') guide.event('repaired');
  save();
  after(result);
  updatePanels();
}
// The same order for whoever goes along with the player, who pays for it.
function actFor(who, order) {
  const result = command(w, p, who + '.' + order);
  save();
  notice(nameOf(who) + ' · ' + t(result));
  updatePanels();
}
function chooseFloor() {
  elevatorPanel({
    dialog, element, t, title: $('title'),
    go(level) {
      close();
      act(level === 'garage' ? garageKey : 'elevator:' + level);
    },
  }, p);
}
// Walking into the cabin opens its panel once.
let boarded = true;
function checkCabin() {
  const riding = !!elevatorRide(w, p);
  // In the glass elevator of the lookout tower one can look around.
  if (riding && elevatorRide(w, p).id !== skyLift) cam.yaw = cam.pitch = 0;
  const inside = riding || (!!w.elevators && atLift(visit(p.floor), p) === 'cabin');
  if (inside && !boarded && !modal.open && !lensOn() && !$('choices')?.open && action(w, p) === 'elevator') chooseFloor();
  boarded = inside;
}
function option(k, txt = t(k), parent) {
  return button(
    txt,
    () => {
      close();
      act(k);
    },
    parent,
  );
}
function gearLabel(key, limits) {
  return t(key) + ' · ' + Math.round(limits[key]) + ' km/h';
}
function busMenu() {
  const bus = nearbyBus(w, p);
  if (!bus) return notice(t('busy'));
  const route = lines[bus.line];
  dialog('bus');
  $('title').textContent = t('bus') + ' · ' + t('busLine') + ' ' + route.number;
  const trip = element('div', '');
  trip.className = 'bus-route';
  trip.style.borderColor = '#' + route.color.toString(16).padStart(6, '0');
  element('strong', t('nextStop') + ' · ' + t(nextStop(bus).name), trip);
  const stops = route.stops.slice(bus.stop).concat(route.stops.slice(0, bus.stop));
  element(
    'p',
    stops
      .map((s) => t(s.name))
      .filter((n, i, arr) => n !== arr[i - 1])
      .join(' → '),
    trip,
  );
  if (route.hours) element('p', route.hours, trip);
  for (const [digit, key, blocked] of [
    ['1', 'busRide', bus.passenger || (!bus.ai && !bus.driver)],
    ['2', 'busDrive', bus.driver || p.job || p.offer],
  ]) {
    if (route === shuttle && key === 'busDrive') continue;
    const choice = option(key + ':' + bus.id, '');
    choice.className = 'equipment';
    choice.dataset.busKey = digit;
    choice.disabled = !!blocked;
    element('strong', t(key), choice);
    if (blocked) element('span', t('busy'), choice);
  }
  if (route !== shuttle) element('p', t('busPay') + ' · $' + stopPay);
}
function serviceRow(row, item, description, cost) {
  row.className = 'equipment service';
  const details = element('div', '', row);
  element('strong', t(item), details);
  element('small', description, details);
  element('span', cost, row);
}

const money = (n) => '$' + n.toLocaleString(document.documentElement.lang);
const listing = photographer(city);
// `from` opens the menu that led here, if there was one.
function estate(page, from, framed = false) {
  estateMenu({
    w, p, t, framed, dialog: framed ? tabletDialog : dialog, title: $('title'), element, button, option, modal, backTo, from,
    mark(door) {
      close();
      locate(door);
    },
    photo: listing.take,
    // The map with the home chosen on it, and the way back to the listing
    look(id) {
      map({ ...doorOf(id), chosen: true });
      backTo(() => estate(id, from, framed));
    },
  }, page);
}
function tabletDialog(title) {
  dialog(title);
  modal.classList.add('tablet');
}
const tabletAtHand = () => !inCustody(p) && !p.fall && !p.rescue && !p.hospitalUntil && !p.drone;
// Without the frame this is the counter of the bank.
function tablet(page = 'home', framed = true) {
  if (framed && !tabletAtHand()) return notice(t('busy'));
  // The screen that an app of the tablet opens leads back to it.
  const app = (run) => () => {
    run();
    backTo(() => tablet());
  };
  tabletMenu({
    w, p, t, framed, dialog: framed ? tabletDialog : dialog, title: $('title'), element, button, option, modal, backTo, close, act,
    time: clockText(w.hour),
    open: (to) => tablet(to, framed),
    shown: (to) => (tabletPage = { page: to, framed, tick: w.tick }),
    mark(place) {
      close();
      locate(place);
    },
    homes: () => estate(p.deeds?.length || p.lease ? 'mine' : undefined, () => tablet(), true),
    stations: () => estate('stations', () => tablet(), true),
    map: app(() => map()), missions: app(missionMenu), explore: app(() => explore()), help: app(help),
  }, page);
}
$('tablet').onclick = () => tablet();
// In a room the market goes on while the tablet is open.
function refreshTablet() {
  if (!room || !tabletPage || !modal.open) return;
  if (tabletPage.framed ? !tabletAtHand() : !inBank(p)) return close();
  if (w.tick - tabletPage.tick < quoteTicks || document.activeElement?.id === 'invest-units') return;
  const top = modal.scrollTop;
  tablet(tabletPage.page, tabletPage.framed);
  modal.scrollTop = top;
}
// The model of a car behind a dot in its colour
function carName(c, parent) {
  const name = element('strong', '', parent);
  name.className = 'car-name';
  element('i', '', name).style.background = '#' + (paintOf(c) & 0xffffff).toString(16).padStart(6, '0');
  name.append(modelName(c));
}
// What the shops for used cars do on the side, for the car the player came in.
const extras = {
  legalizeCar: () => legalOffer(w, p, salePrice),
  addGps: () => gpsOffer(w, p),
  paintCar: () => paintOffer(w, p),
  fullService: () => fullOffer(w, p, salePrice),
};
function extraServices() {
  dialog('extraServices');
  element('p', t('extraOffer'));
  element('b', t('balance') + ' · ' + money(p.cash));
  // What is done already, or not possible with this car, says so and cannot be chosen.
  const service = (kind, effect, cost, already, done) => {
    const { car, why, price } = extras[kind]();
    const row = button('', () => extraService(kind));
    // A car that was bought here comes after the one the player came in.
    const which = car && !why && car.id !== p.drove ? modelName(car) + ' · ' + numberPlate(car) + '. ' : '';
    serviceRow(row, kind, why ? t(why) : which + t(effect), why && why === already ? '✓ ' + t(done) : cost(price));
    row.disabled = !!why;
  };
  service('legalizeCar', 'legalizeEffect', () => t('legalCost'), 'serviceOwned', 'legalDone');
  service('addGps', 'addGpsEffect', () => money(gpsPrice), 'gpsFitted', 'installed');
  service('paintCar', 'paintCarEffect', () => t('noCharge'));
  service('fullService', 'fullEffect', (price) => (price ? money(price) : t('legalCost') + ' + ' + money(gpsPrice)), 'fullDone', 'fullShort');
  button(t('rentalBack'), () => after('usedCars'), content, 'B');
}
function extraService(kind) {
  const legal = kind === 'legalizeCar', full = kind === 'fullService', offer = extras[kind]();
  const { car, value, price, why } = offer;
  // In a room the car may be gone since the menu was opened.
  if (why) return extraServices();
  if (kind === 'paintCar' || offer.paint) return wrapEditor(car, full ? offer : { price });
  dialog(kind);
  element('b', t('balance') + ' · ' + money(p.cash));
  const card = element('div');
  card.className = 'service-car';
  carName(car, card);
  element('small', [numberPlate(car), value && t('resale') + ' ' + money(value)].filter(Boolean).join(' · '), card);
  if (legal) {
    const list = element('ul');
    list.className = 'service-list';
    for (const part of ['legalPlate', 'legalChassis', 'legalPapers']) element('li', t(part), list);
  } else if (full) fullList(offer);
  else element('p', t('addGpsEffect'));
  if (p.cash < price) element('p', t('poor'));
  const footer = element('div');
  footer.className = 'rental-footer';
  button(t('rentalBack'), extraServices, footer, 'B');
  const [order, label] = full ? ['fullService', 'fullService'] : legal ? ['legalize', 'doLegalize'] : ['installGps', 'installGps'];
  option(order, t(label) + ' · ' + money(price), footer).disabled = p.cash < price;
}
// What the full service still has to do for this car, and what each part costs
function fullList({ legal, gps, paint }, parent) {
  const list = element('ul', '', parent);
  list.className = 'service-list';
  for (const [part, cost] of [['fullPapers', legal && money(legal)], ['fullGps', gps && money(gps)], ['wrap', paint && t('noCharge')]])
    if (cost) element('li', t(part) + ' · ' + cost, list);
}

// At Laguna Tuning for the car the player sits in. At the counter of a shop for used
// cars `counter` is the offer, with a `price` when the rest is done along with it.
// `draft` is what was being chosen when the player went to draw a signature.
const styles = paintStyles(settings, () => localStorage.setItem(pref, JSON.stringify(settings)));
const signaturePattern = vinyls.indexOf('signature');
function wrapEditor(car, counter, draft) {
  const full = !!counter?.price;
  dialog(full ? 'fullService' : 'wrap');
  modal.scrollTop = 0;
  draft ??= { bodyColor: paintOf(car), pattern: 0, ink: '#ffffff', ...car.mods?.vinyl };
  cam.shopPreview = { id: car.id, wrap: draft, counter: !!counter };
  const editor = element('div');
  editor.className = 'neon-editor wrap-editor';
  if (full) fullList(counter, editor);
  const shelf = element('div', '', editor);
  shelf.className = 'style-shelf';
  const palette = {
    white: '#f6f7fa', silver: '#a8b4bd', black: '#101218', red: '#e01528', orange: '#ff640e',
    yellow: '#ffcf08', neonLime: '#a3ec32', neonCyan: '#08e3ce', blue: '#1747ee',
    neonViolet: '#9045ff', neonPink: '#ff3199', green: '#146347',
  };
  function picker(name, value, apply) {
    const label = element('label', t(name), editor);
    const output = element('output', '', label);
    const custom = element('input', '', label);
    custom.type = 'color';
    custom.setAttribute('aria-label', t(name));
    custom.onchange = () => { select(custom.value); refreshStyles(); };
    const colors = element('div', '', editor);
    colors.className = 'neon-colors';
    for (const [key, hex] of Object.entries(palette)) {
      const swatch = element('button', '', colors);
      swatch.dataset.color = hex;
      swatch.style.setProperty('--neon', hex);
      swatch.title = t(key);
      swatch.setAttribute('aria-label', t(key));
      swatch.onclick = () => { select(hex); refreshStyles(); };
    }
    function select(hex) {
      apply(hex);
      custom.value = hex;
      output.value = hex.toUpperCase();
      for (const item of colors.children) item.setAttribute('aria-pressed', String(item.dataset.color === hex));
    }
    select(value);
    const disable = (off) => {
      custom.disabled = off;
      for (const item of colors.children) item.disabled = off;
    };
    return { select, disable };
  }
  const tone = (color) => '#' + color.toString(16).padStart(6, '0');
  const coat = picker('bodyTone', tone(draft.bodyColor), hex => {
    draft.bodyColor = parseInt(hex.slice(1), 16);
  });
  element('strong', t('vinyl'), editor);
  const modes = element('div', '', editor);
  modes.className = 'neon-modes';
  vinyls.forEach((name, i) => {
    const row = button(t(name), () => { pattern(i); refreshStyles(); }, modes);
    row.dataset.pattern = i;
  });
  const draw = button(t('signEdit'), () => {
    dialog('signature');
    modal.scrollTop = 0;
    cam.shopPreview = { id: car.id, wrap: draft, counter: !!counter };
    const done = () => wrapEditor(car, counter, draft);
    backTo(done);
    signEditor({ element, button, t }, draft, done);
  }, modes, 'E');
  draw.className = 'sign-open';
  const ink = picker('vinylTone', draft.ink, hex => { draft.ink = hex; });
  function pattern(index) {
    draft.pattern = index;
    for (const item of modes.querySelectorAll('[data-pattern]')) item.setAttribute('aria-pressed', String(+item.dataset.pattern === index));
    ink.disable(!index);
    draw.hidden = index !== signaturePattern;
    if (!draw.hidden && !hasMarks(draft.marks)) draft.marks = styles.marks() ?? randomMarks();
  }
  // The last paint and the saved ones. Choosing one only changes the preview.
  function refreshStyles() {
    const focused = shelf.contains(document.activeElement) && document.activeElement.dataset.style;
    shelf.replaceChildren();
    const held = styles.find(draft), last = styles.last();
    element('strong', t('paintStyles'), shelf);
    const row = element('div', '', shelf);
    row.className = 'style-row';
    const chip = (style, name, id) => {
      const choice = element('button', '', row);
      choice.dataset.style = id;
      choice.title = name;
      drawStyle(element('canvas', '', choice), style);
      element('span', name, choice);
      choice.setAttribute('aria-pressed', String(style === held || (!held && style === last && sameStyle(style, draft))));
      choice.onclick = () => {
        Object.assign(draft, { marks: undefined }, styleOf(style));
        coat.select(tone(draft.bodyColor));
        ink.select(draft.ink);
        pattern(draft.pattern);
        refreshStyles();
      };
    };
    if (last) chip(last, t('lastPaint'), 'last');
    styles.list.forEach((style, i) => chip(style, style.name, i));
    if (!row.children.length) element('small', t('noStyles'), row);
    const line = element('div', '', shelf);
    line.className = 'neon-line';
    if (held) {
      const name = element('input', '', line);
      name.value = held.name;
      name.maxLength = nameLength;
      name.setAttribute('aria-label', t('styleName'));
      name.onchange = () => { styles.rename(held, name.value); refreshStyles(); };
      name.onkeydown = (e) => e.key === 'Enter' && !e.isComposing && name.blur();
      button(t('deleteStyle'), () => { styles.remove(held); refreshStyles(); }, line, 'D');
    } else {
      const add = button(t('saveStyle'), () => { styles.add(draft, t('styleWord')); refreshStyles(); }, line, 'K');
      if (styles.list.length >= maxStyles) {
        add.disabled = true;
        add.title = t('stylesFull');
      }
    }
    if (focused) row.querySelector('[data-style="' + focused + '"]')?.focus();
    row.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  pattern(draft.pattern);
  refreshStyles();
  const footer = element('div', '', editor);
  footer.className = 'neon-line wrap-footer';
  button(t('rentalBack'), () => (counter ? extraServices() : after('tuning')), footer, 'B');
  const apply = button(t(full ? 'fullService' : 'applyWrap') + ' · ' + (full ? money(counter.price) : t('noCharge')), () => {
    close();
    if (!counter && driver(w, p)?.id !== car.id) return notice(t('busy'));
    const style = styleOf(draft);
    styles.used(style);
    for (const piece of style.marks ? signOrders(style.marks) : []) {
      if (room) room.send('action', { key: piece, seq: ++seq });
      else command(w, p, piece);
    }
    act(wrapOrder(style, counter ? (full ? 'all' : 'dye') : undefined));
  }, footer, 'S');
  apply.className = 'neon-apply';
  if (full && p.cash < counter.price) {
    apply.disabled = true;
    element('p', t('poor'), editor);
  }
}

// Derived from the same limits as the simulation, including factory turbos.
function garageStats(car) {
  const stats = element('div');
  stats.className = 'garage-stats';
  const base = drivingSpecs({ ...car, mods: null });
  const now = drivingSpecs(car);
  const gain = (actual, stock) => '+' + Math.round(100 * (actual / stock - 1)) + '%';
  for (const [name, value] of [
    ['topGear', Math.round(gearLimits(car).fast) + ' km/h'],
    ['pullStat', gain(now.pull, base.pull)],
    ['gripStat', gain(now.corner, base.corner)],
    ['brakeStat', gain(now.brake ?? 16, base.brake ?? 16)],
  ]) {
    const stat = element('div', '', stats);
    element('small', t(name), stat);
    element('strong', value, stat);
  }
}

function neonEditor(shop) {
  const car = driver(w, p);
  if (!car || Math.abs(car.v) > 1) return notice(t('stop'));
  const install = !car.mods?.neon;
  if (install && !shop) return;
  dialog('neon');
  modal.scrollTop = 0;
  const draft = { ...neonSettings(car.mods?.neon) };
  const editor = element('div');
  editor.className = 'neon-editor';
  cam.shopPreview = { id: car.id, draft };
  const top = element('div', '', editor);
  top.className = 'neon-line';
  element('strong', t('neonPlacement'), top);
  const power = button('', () => {
    draft.on = !draft.on;
    refresh();
  }, top, 'P');
  power.className = 'neon-power';
  const status = element('span', '', power);
  const label = element('label', t('neonColor'), editor);
  label.htmlFor = 'neon-custom';
  const hex = element('output', '', label);
  const custom = element('input', '', label);
  custom.id = label.htmlFor;
  custom.type = 'color';
  custom.setAttribute('aria-label', t('neonCustom'));
  custom.title = t('neonCustom');
  custom.oninput = () => changeColor(custom.value);
  const colors = element('div', '', editor);
  colors.className = 'neon-colors';
  for (const [name, color] of Object.entries({
    neonCyan: '#00ffff', neonBlue: '#2878ff', neonViolet: '#ab56ff', neonPink: '#ff3199',
    red: '#ff2424', orange: '#ff820b', yellow: '#ffe526', neonLime: '#57ff29', white: '#ffffff',
  })) {
    const swatch = element('button', '', colors);
    swatch.dataset.color = color;
    swatch.style.setProperty('--neon', color);
    swatch.title = t(name);
    swatch.setAttribute('aria-label', t(name));
    swatch.onclick = () => changeColor(color);
  }
  function changeColor(color) {
    draft.color = color;
    draft.on = true;
    refresh();
  }
  function refresh() {
    status.textContent = t(draft.on ? 'neonOn' : 'neonOff');
    power.setAttribute('aria-pressed', String(draft.on));
    for (const item of colors.children)
      item.setAttribute('aria-pressed', String(item.dataset.color === draft.color));
    custom.value = draft.color;
    hex.value = draft.color.toUpperCase();
  }
  const footer = element('div', '', editor);
  footer.className = 'neon-line';
  if (shop) button(t('rentalBack'), () => after('tuning'), footer, 'B');
  const cost = install ? t('neonInstall') + ' · $' + services.neon : t('airUpdate') + ' · ' + t('noCharge');
  const confirm = button(cost, () => {
    close();
    if (driver(w, p)?.id !== car.id) return notice(t('busy'));
    act(neonOrder(draft, install));
  }, footer, 'S');
  confirm.className = 'neon-apply';
  refresh();
}

// The keys of cuts and pieces. The other letters turn the preview, change tabs or pay.
const pieceKeys = '123456789ABCDFIJKLOUWXYZ';
// `outfits` is the wardrobe of the inventory: only what is already paid for, anywhere.
// `who` is the partner that the shop serves, or '' for the player. `drafts` keeps what
// was being tried on the other one while the menu goes from one to the other.
function appearanceMenu(place, start, who = '', drafts = {}) {
  dialog(place);
  modal.scrollTop = 0;
  if (pin?.place === place) pin = null;
  const closet = place === 'outfits', clothes = closet || place === 'clothingStore', creating = place === 'character';
  const partnerBuild = place === 'duoBuild';
  const hasBust = partnerBuild && who === 'noa';
  const wearer = who ? partnerLook(p, who) : p;
  const current = clothes ? wearer.clothes : who ? { bust: defaultLevel, ...wearer.hair } : { me: firstLook, ...hairSettings(wearer.hair) };
  const draft = structuredClone(start ?? current);
  const first = creating && firstVisit(p);
  // Each body has its own cuts and clothes. A room server from before them
  // knows the first ones only.
  const varied = !!w.elevators, body = () => (draft.me ?? wearer.hair.me ?? firstLook)[0];
  const cuts = {};
  const recut = (look) => look.style !== current.style || look.color !== current.color;
  const order = clothes ? (look) => clothingOrder(look, current)
    : partnerBuild ? (look) => 'me:' + look.me + (hasBust ? ':' + look.bust : '')
    : (look) => creating || look.me !== current.me ? lookOrder(look, recut(look)) : hairOrder(look);
  if (creating) {
    $('create').hidden = true;
    settings.characterSeen = true;
    localStorage.setItem(pref, JSON.stringify(settings));
  }
  const editor = element('div');
  editor.className = 'barber-editor' + (clothes ? ' clothing-editor' : creating || partnerBuild ? ' character-editor' : '');
  const portrait = element('div', '', editor);
  portrait.className = 'barber-portrait';
  // A room knows nothing of who goes along on this screen.
  if (!creating && !room && !partnerBuild) wearerSwitch(portrait);
  const mirror = element('canvas', '', portrait);
  mirror.width = clothes ? 392 : 512;
  mirror.height = 512;
  const preview = { place, draft, mirror, clothes: wearer.clothes, hair: wearer.hair, angle: clothes ? -0.36 : -0.52, refresh };
  cam.appearancePreview = preview;
  mirror.onpointerdown = (e) => {
    mirror.setPointerCapture(e.pointerId);
    const start = preview.angle, x = e.clientX;
    mirror.onpointermove = (move) => {
      preview.angle = start + (move.clientX - x) * Math.PI * 2 / mirror.clientWidth;
    };
  };
  mirror.onlostpointercapture = () => { mirror.onpointermove = null; };
  const rotation = element('div', '', portrait);
  for (const sign of [-1, 1]) {
    const left = sign < 0;
    const turn = button(left ? '↶' : '↷', () => { preview.angle += sign * Math.PI / 4; }, rotation, left ? 'Q' : 'E');
    turn.title = t(left ? 'hairLeft' : 'hairRight');
    turn.setAttribute('aria-label', turn.title);
  }
  const reset = button(t(clothes ? 'clothesReset' : 'hairReset'), () => {
    Object.assign(draft, structuredClone(current));
    refresh();
  }, rotation, 'R');

  const tabs = [], sections = [];
  const titles = { top: 'clothesTop', bottom: 'clothesBottom', swim: 'swimwear', backpack: 'backpack', shoes: 'footwear', hair: 'hairStyle' };
  const pages = partnerBuild ? [['physiqueTab', 'B', ['body'], -0.52], ['characterTab', 'G', ['character'], -0.52]] : clothes ? [
    ['clothesTab', 'T', ['top', 'bottom'], -0.36],
    ['swimTab', 'H', ['swim'], -0.36],
    ['backpacksTab', 'M', ['backpack'], 2.79],
    ['shoesTab', 'S', ['shoes'], -1.02],
  ] : [
    ['hairTab', 'H', ['hair'], -0.52],
    ['characterTab', 'G', ['character'], -0.52],
  ];
  // The first haircut comes with the character. Later ones belong to the barber.
  if (creating) pages.reverse().splice(first ? 2 : 1);
  if (!clothes && !partnerBuild && (!w.characters || who)) pages.length = 1;
  if (!clothes && w.characters && !who) pages.push(['physiqueTab', 'B', ['body'], -0.52]);
  // A room server from before swimwear would refuse the order.
  const swims = !!wearer.wardrobe.swim;
  if (clothes && !swims) pages.splice(1, 1);
  if (pages.length > 1) {
    const nav = element('div', '', editor);
    nav.className = 'clothing-tabs';
    nav.style.setProperty('--tabs', pages.length);
    for (const [title, key, parts, angle] of pages) {
      const tab = button(t(title), () => {
        showParts(parts, angle);
        refresh();
      }, nav, key);
      tab.dataset.category = parts[0];
      const subtotal = element('span', '', tab);
      tabs.push(() => {
        tab.setAttribute('aria-pressed', String(page === parts[0]));
        const price = clothes ? parts.reduce((sum, part) => sum + pieceCost(wearer, part, draft[part]), 0)
          : creating || page === 'hair' || parts[0] !== 'hair' ? 0 : lookCost(current, draft);
        subtotal.textContent = price ? '$' + price : '';
      });
    }
  }
  const options = element('div', '', editor);
  options.className = 'barber-options';
  let page;
  function showParts(parts, angle) {
    page = preview.focus = parts[0];
    preview.angle = angle;
    options.classList.toggle('accessories', clothes && !closet && parts.length === 1);
    options.replaceChildren();
    options.scrollTop = 0;
    choiceIndex = 0;
    sections.length = 0;
    for (const part of parts) sections.push(part === 'body' ? physiqueControls() : part === 'character' ? characterControls() : closet ? ownedControls(part) : partControls(part));
    // A room server from before this option would refuse the order.
    if (closet && (!room || w.backs) && page === 'backpack') sections.push(backControls());
  }
  function section(key, price) {
    const row = element('div', '', options);
    row.className = 'barber-line';
    element('strong', t(key), row);
    if (price) element('span', '$' + price, row);
    return row;
  }
  function wearerSwitch(parent) {
    const row = element('div', '', parent);
    row.className = 'wearers';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', t('wearer'));
    const partner = partnerOf(p);
    for (const [id, name, key] of [['', t('wearerYou'), 'V'], [partner, nameOf(partner), 'N']]) {
      const item = button(name, () => {
        if (id === who) return;
        if (reset.disabled) delete drafts[who];
        else drafts[who] = draft;
        appearanceMenu(place, drafts[id], id, drafts);
        content.querySelector('.wearers [aria-pressed=true]').focus();
      }, row, key);
      item.dataset.wearer = id;
      item.setAttribute('aria-pressed', String(id === who));
    }
  }
  const byName = (list, color) => {
    const entry = Object.entries(list).find(([, value]) => value === color);
    return entry ? t(entry[0]) : color.toUpperCase();
  };
  const paletteOf = (part) => !clothes ? hairColors : part === 'backpack' || part === 'shoes' ? accessoryColors : fabrics;
  // Nothing shows below a dress but leggings, and swimwear takes the place of both.
  const taken = (part) => ['top', 'bottom'].includes(part) && bathing(draft);
  const covered = (part) => taken(part) ? t('underSwim')
    : part === 'bottom' && draft.top.style === 'dress' && draft.bottom.style !== 'legging' ? t('underDress') : '';
  const put = (part, piece) => {
    Object.assign(draft, clothes ? tryOn(wearer, draft, part, { ...draft[part], ...piece }) : piece);
    refresh();
  };
  // One button for each piece in the wardrobe, the same models side by side.
  function ownedControls(part) {
    const line = section(titles[part]), name = element('output', '', line);
    const list = element('div', '', options);
    list.className = 'closet-pieces';
    list.dataset.part = part;
    const models = Object.keys(garments[part]);
    const pieces = wearer.wardrobe[part].filter(({ style }) => fits(body(), style))
      .sort((a, b) => models.indexOf(a.style) - models.indexOf(b.style));
    const items = pieces.map(({ style, color }) => {
      const pick = () => put(part, { style, color });
      const key = pieceKeys[choiceIndex++], item = key ? button('', pick, list, key) : element('button', '', list);
      item.onclick = pick;
      item.dataset.style = style;
      item.dataset.color = color;
      element('i', '', item).style.setProperty('--dye', color);
      element('strong', t('garment-' + style), item);
      element('small', uncolored(style) ? '' : byName(paletteOf(part), color), item);
      return item;
    });
    return () => {
      const { style, color } = draft[part];
      for (const item of items)
        item.setAttribute('aria-pressed', String(item.dataset.style === style && item.dataset.color === color && !taken(part)));
      name.value = covered(part);
      return [t('garment-' + style), name.value || (!uncolored(style) && byName(paletteOf(part), color))].filter(Boolean).join(' · ');
    };
  }
  // What is carried on the back can stay out of sight. It is all still at hand.
  function backControls() {
    section('onBack');
    const list = element('div', '', options);
    list.className = 'back-items';
    const items = [['pack', 'showPack', ','], ['board', 'showBoard', '.']].map(([item, title, key]) => {
      const row = button(t(title), () => {
        const hidden = draft.hidden ?? [];
        draft.hidden = hides(draft, item) ? hidden.filter((other) => other !== item) : [...hidden, item];
        refresh();
      }, list, key);
      row.dataset.back = item;
      row.setAttribute('role', 'switch');
      const state = element('small', '', row);
      return () => {
        const shown = !hides(draft, item);
        row.setAttribute('aria-checked', String(shown));
        state.textContent = t(shown ? 'backShown' : 'backHidden');
        return t(title) + ' · ' + state.textContent;
      };
    });
    return () => items.map((update) => update()).join(' · ');
  }
  function physiqueControls() {
    const fields = hasBust ? [...physiqueFields, 'bust'] : physiqueFields;
    const controls = fields.map((field) => {
      const row = element('label', '', options);
      row.className = 'character-row physique-row';
      const label = t('build-' + field);
      element('strong', label, row);
      const slider = element('input', '', row);
      Object.assign(slider, { type: 'range', min: 0, max: 3, step: 1 });
      slider.dataset.part = field;
      slider.setAttribute('aria-label', label);
      const level = element('output', '', row);
      slider.oninput = () => {
        if (field === 'bust') draft.bust = +slider.value;
        else {
          const look = readCharacter(draft.me);
          draft.me = writeCharacter({ ...look, physique: { ...look.physique, [field]: +slider.value } });
        }
        refresh();
      };
      return (look) => {
        slider.value = field === 'bust' ? draft.bust : look.physique?.[field] ?? defaultLevel;
        level.value = t((field === 'bust' ? 'bustLevel-' : 'buildLevel-') + slider.value);
        slider.setAttribute('aria-valuetext', level.value);
        return label + ' · ' + level.value;
      };
    });
    return () => {
      const look = readCharacter(draft.me);
      return controls.map((update) => update(look)).join(' · ');
    };
  }
  function characterControls() {
    const updates = [];
    const names = [];
    const choices = (title, field, values, label, color) => {
      const row = element('div', '', options);
      row.className = 'character-row';
      element('strong', t(title), row);
      const list = element('div', '', row);
      list.className = color ? 'barber-colors' : 'barber-styles';
      list.dataset.part = field;
      // Names need more room than swatches.
      list.style.setProperty('--choices', color ? values.length : 2);
      for (const value of values) {
        // "Details" are switches. Every other row picks one of its values.
        const toggle = title === 'lookExtras', name = label(value);
        const choose = () => {
          const look = readCharacter(draft.me);
          draft.me = writeCharacter({ ...look, ...(toggle ? { [value]: !look[value] } : { [field]: value }) });
          if (varied && value !== look.body && field === 'body') {
            cuts[look.body] = draft.style;
            draft.style = cuts[value] ?? cutOn(value, draft.style);
          }
          preview.focus = field === 'body' ? 'body' : 'character';
          refresh();
        };
        const item = color ? element('button', '', list) : button(name, choose, list);
        if (color) {
          item.onclick = choose;
          item.style.setProperty('--dye', color(value));
          item.title = name;
          item.setAttribute('aria-label', t(title) + ' · ' + name);
        }
        item.dataset.value = value;
        updates.push((look) => {
          const active = toggle ? look[value] : look[field] === value;
          item.setAttribute('aria-pressed', String(active));
          if (value === 'beard') item.hidden = look.body !== 'm';
          if (active) names.push(name);
        });
      }
    };
    if (!partnerBuild) choices('lookBody', 'body', bodies, (value) => t('body-' + value));
    choices('lookSkin', 'tone', [...skinTones.keys()], (value) => String(value + 1), (value) => skinTones[value]);
    choices('lookFace', 'face', Object.keys(faceShapes), (value) => t('face-' + value));
    choices('lookEyes', 'eyes', Object.keys(eyeColors), (value) => t('eye-' + value), (value) => eyeColors[value]);
    choices('lookExtras', 'extras', ['beard', 'glasses'], (value) => t(value === 'beard' ? 'lookBeard' : 'lookGlasses'));
    return () => {
      names.length = 0;
      const look = readCharacter(draft.me);
      for (const update of updates) update(look);
      return names.join(' · ');
    };
  }
  function partControls(part) {
    const palette = paletteOf(part), colorName = (color) => byName(palette, color);
    const choice = () => clothes ? draft[part] : draft;
    const title = titles[part];
    const label = (style) => t(clothes ? 'garment-' + style : style === 'long' && body() === 'f' ? 'hair-loose' : 'hair-' + style);
    const line = section(title, clothes || creating ? 0 : hairPrices.style);
    if (clothes) {
      const owned = element('select', '', line);
      owned.setAttribute('aria-label', t('wardrobe') + ' · ' + t(title));
      element('option', t('wardrobe'), owned).disabled = true;
      const wearable = wearer.wardrobe[part].filter(({ style }) => fits(body(), style) && !uncolored(style));
      for (const piece of wearable)
        element('option', label(piece.style) + ' · ' + colorName(piece.color), owned);
      owned.selectedIndex = 0;
      owned.onchange = () => {
        put(part, wearable[owned.selectedIndex - 1]);
        owned.selectedIndex = 0;
        owned.blur();
      };
    }
    const styles = element('div', '', options);
    styles.className = 'barber-styles';
    styles.dataset.part = part;
    // What the player already has stays on the list, even if it is not sold here.
    const offered = clothes ? rack(varied ? body() : 'm', part).filter((style) => (varied || style !== 'blazer') && (swims || style !== 'bare'))
      : varied ? cutsFor[body()] : hairStyles.slice(0, 12);
    const extra = clothes ? wearer.wardrobe[part].map(({ style }) => style).filter((style) => fits(body(), style)) : bodyOf(current) === body() ? [current.style] : [];
    for (const style of new Set([...offered, ...extra])) {
      const item = button(label(style), () => put(part, { style }), styles, pieceKeys[choiceIndex++]);
      item.dataset.style = style;
      if (clothes) element('small', '', item);
    }
    const colorLine = clothes ? line : section('hairColor', creating ? 0 : hairPrices.color);
    const name = element('output', '', colorLine);
    const custom = element('input', '', colorLine);
    custom.type = 'color';
    custom.title = t('hairCustom') + (clothes ? ' · ' + t(title) : '');
    custom.setAttribute('aria-label', custom.title);
    custom.oninput = () => put(part, { color: custom.value });
    const colors = element('div', '', options);
    colors.className = 'barber-colors';
    colors.dataset.part = part;
    for (const [key, color] of Object.entries(palette)) {
      const swatch = element('button', '', colors);
      swatch.dataset.color = color;
      swatch.style.setProperty('--dye', color);
      swatch.title = t(key);
      swatch.setAttribute('aria-label', t(key) + (clothes ? ' · ' + t(title) : ''));
      swatch.onclick = () => put(part, { color });
    }
    return () => {
      const { style, color } = choice(), blank = clothes && uncolored(style), off = clothes && taken(part);
      for (const item of styles.children) {
        item.setAttribute('aria-pressed', String(item.dataset.style === style && !off));
        if (clothes) {
          const price = pieceCost(wearer, part, { style: item.dataset.style, color });
          item.lastElementChild.textContent = price ? '$' + price : '✓ ' + t('noCharge');
        }
      }
      for (const item of colors.children) {
        item.setAttribute('aria-pressed', String(item.dataset.color === color && !off && !blank));
      }
      for (const item of [colors, custom]) item.classList.toggle('blank', blank);
      custom.value = color;
      name.value = (clothes && covered(part)) || (blank ? '' : colorName(color));
      return [label(style), name.value].filter(Boolean).join(' · ');
    };
  }
  showParts(pages[0][2], preview.angle);
  const footer = element('div', '', editor);
  footer.className = 'barber-checkout';
  const balance = element('strong', '', footer);
  const pay = button('', () => {
    close();
    if (who) actFor(who, order(draft));
    else act(order(draft));
    // What was chosen for the other one is still waiting to be paid.
    const next = Object.keys(drafts).find((id) => id !== who);
    if (next !== undefined) appearanceMenu(place, drafts[next], next);
  }, footer, 'P');
  const total = element('span', '', pay);
  total.setAttribute('aria-live', 'polite');
  function refresh() {
    preview.cash = p.cash;
    for (const update of tabs) update();
    mirror.setAttribute('aria-label', [t('hairPreview'), ...sections.map((update) => update())].join(' · '));
    // The barber also gives the first full look for free, as in creation.
    const free = partnerBuild || creating || (!clothes && draft.me !== current.me && firstVisit(p));
    const cost = clothes ? clothingCost(wearer, draft) : free ? 0 : lookCost(current, draft);
    reset.disabled = clothes || partnerBuild ? order(current) === order(draft) : draft.me === current.me && !recut(draft);
    balance.textContent = partnerBuild ? t('noCharge') : closet ? t('outfitsMore')
      : creating ? t(first ? 'lookLater' : 'lookBarber')
      : t('balance') + ' · $' + p.cash.toLocaleString(document.documentElement.lang);
    pay.disabled = (reset.disabled && !first) || p.cash < cost;
    total.textContent = partnerBuild ? t('lookUse') : closet ? t('clothesWear')
      : creating ? t('lookUse')
      : !clothes && !cost && !reset.disabled ? t('lookUse') + ' · ' + t('noCharge')
      : clothes && !cost ? t('clothesWear') + ' · ' + t('noCharge')
      : t(p.cash < cost ? 'poor' : 'hairPay') + ' · $' + cost;
  }
  refresh();
}

function choosePaint(type, prefix, price, current) {
  dialog(type);
  modal.scrollTop = 0;
  element('p', t('choosePaint') + ' · ' + price);
  const grid = current !== undefined ? element('div') : content;
  if (grid !== content) grid.className = 'paint-grid';
  for (const [index, [paint, color]] of Object.entries(paintOptions(type)).entries()) {
    const order = prefix + paint;
    const choice = option(order.length > 18 ? prefix + index : order, t(paint), grid);
    choice.className = 'paint-option';
    choice.style.setProperty('--paint', '#' + color.toString(16).padStart(6, '0'));
    const stripe = type === 'maverick' && maverickStripe(color);
    if (stripe) choice.style.setProperty('--stripe', '#' + stripe.toString(16).padStart(6, '0'));
    if (paint === current) {
      choice.setAttribute('aria-label', t(paint));
      choice.setAttribute('aria-current', 'true');
      choice.disabled = true;
    }
  }
}

function repeatTuning(car) {
  dialog('repeatTuning');
  modal.scrollTop = 0;
  const model = type => t(type === 'taxi' ? 'cab' : type);
  element('b', model(p.lastTuning.type) + ' → ' + model(car.type));
  const list = element('div');
  list.className = 'garage-parts repeat-list';
  const rows = repeatOptions(p, car);
  for (const item of rows) {
    const { part, value, blocked, price } = item;
    const row = element('label', '', list);
    const box = element('input', '', row);
    box.type = 'checkbox';
    box.checked = !blocked;
    box.disabled = !!blocked;
    box.value = part;
    box.onchange = update;
    item.box = box;
    const name = element('strong', t(part), row);
    let color;
    if (part === 'bodyTone') color = '#' + value.toString(16).padStart(6, '0');
    if (part === 'vinyl') {
      name.textContent = t(vinyls[value?.pattern ?? 0]);
      color = value?.ink;
    }
    if (part === 'neon') {
      name.textContent += ' · ' + t(value.on ? 'neonOn' : 'neonOff');
      color = value.color;
    }
    if (color) element('small', color.toUpperCase(), name).style.setProperty('--tone', color);
    item.cost = element('span', blocked ? t(blocked) : price ? '$' + price : t('noCharge'), row);
  }
  const footer = element('div');
  footer.className = 'rental-footer';
  const summary = element('div', '', footer);
  summary.setAttribute('aria-live', 'polite');
  const total = element('strong', '', summary);
  element('span', t('balance') + ' · $' + p.cash, summary);
  button(t('rentalBack'), () => after('tuning'), footer, 'B');
  const confirm = button('', () => {
    const mask = rows.reduce((bits, row) => row.box.checked ? bits | row.bit : bits, 0);
    close();
    if (driver(w, p)?.id !== car.id) return notice(t('busy'));
    act('fit-copy-' + mask);
  }, footer, 'Enter');
  const caption = element('strong', '', confirm);
  function update() {
    const turbo2 = rows.find(row => row.part === 'turbo2');
    if (turbo2 && !turbo2.blocked && !car.mods?.turbo) {
      const locked = !rows.find(row => row.part === 'turbo')?.box.checked;
      if (locked) turbo2.box.checked = false;
      turbo2.box.disabled = locked;
      turbo2.cost.textContent = locked ? t('needsTurbo') : '$' + turbo2.price;
    }
    const chosen = rows.filter(row => row.box.checked);
    const price = chosen.reduce((sum, row) => sum + row.price, 0);
    total.textContent = t('billTotal') + ' · $' + price;
    caption.textContent = t(price > p.cash ? 'poor' : 'confirmTuning');
    confirm.disabled = !chosen.length || price > p.cash;
  }
  update();
  if (!confirm.disabled) confirm.focus({ preventScroll: true });
}

function rentalOptions(model) {
  const { base, track } = rentalQuote(model);
  dialog('rentalExtras');
  $('title').textContent += ' · ' + t(model);
  modal.scrollTop = 0;
  element('p', t('extrasHelp'));
  let mask = 0;
  const rows = rentalExtras.map(({ part, price, bit }) => {
    const row = button('', () => {
      mask ^= bit;
      update();
    });
    serviceRow(row, part, t(part + 'Effect'), '+$' + price);
    return { row, price, bit };
  });
  const footer = element('div');
  footer.className = 'rental-footer';
  const summary = element('div', '', footer);
  summary.setAttribute('aria-live', 'polite');
  const subtotal = element('span', '', summary);
  element('span', t('balance') + ' · $' + p.cash, summary);
  button(t('rentalBack'), () => after(track ? 'speedway' : 'carRental'), footer, 'B');
  const confirm = button(
    '',
    () => {
      close();
      act(rentalQuote(model, mask).key);
    },
    footer,
    'R',
  );
  const total = element('strong', '', confirm);
  function update() {
    const { price } = rentalQuote(model, mask);
    for (const item of rows) {
      const chosen = !!(mask & item.bit);
      item.row.setAttribute('aria-pressed', String(chosen));
      item.row.disabled = !chosen && price + item.price > p.cash;
    }
    subtotal.textContent = t(model) + ' $' + base + ' + $' + (price - base);
    total.textContent = t('rentCar') + ' · $' + price;
    confirm.disabled = price > p.cash;
  }
  update();
}

function ticketMenu(field) {
  dialog('buyTicket');
  element('b', field.id.toUpperCase() + ' · ' + t('balance') + ' $' + p.cash);
  element('p', t('ticketHelp'));
  for (const to of fieldsFor(p)) {
    if (to === field) continue;
    const km = (dist(field.office, to.office) / 1000).toLocaleString(document.documentElement.lang, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
    const name = to.ticketsOnly ? t(to.id) + ' (' + to.id.toUpperCase() + ')' : to.id.toUpperCase();
    const label = '→ ' + name + ' · ' + km + ' km · $' + ticketPrice;
    option('ticket:' + to.id, label).disabled = p.cash < ticketPrice;
  }
  if (p.cash < ticketPrice) element('p', t('poor'));
  button(t('rentalBack'), () => after('airfield'), content, '0');
}

function after(key) {
  const what = key === 'lookDone' && action(w, p) === 'barber' ? 'cutDone' : key;
  guide.event(what);
  speak.event(what);
  if (what === 'cutDone' && settings.sound) audio.effect('clippers');
  if (['vault', 'portMenu'].includes(key)) return explore(key);
  if (key === 'skiStation' || key === 'chooseRun') {
    const station = stationAt(p);
    if (!station) return;
    const base = lifts.some((line) => line.base === station);
    dialog(key);
    if (key === 'skiStation') {
      if (base) option('takeLift');
      for (const item of ['skis', 'snowboard'])
        option(item, t(item) + (equipment(w, p) === item ? ' · ' + t('putAway') : ''));
    }
    if (!base && snowGear(equipment(w, p))) {
      if (key === 'skiStation') element('p', t('chooseRun'));
      for (const run of ['run1', 'run2', 'run3']) option(run);
    }
    return;
  }
  if (key === 'environmentSet' || key === 'soloOnly') return notice(t(key));
  if (key === 'teleported') {
    pilot.cancel();
    pin = null;
    cam.previous = null;
    cam.yaw = cam.pitch = 0;
    return notice(t(key));
  }
  if (key === 'missionStarted' || key === 'goodsLoaded' || key === 'mailLoaded' || key === 'mailDelivered') {
    pilot.cancel();
    pin = null;
  }
  if (['airHold', 'airArmed', 'airManual', 'airReturning'].includes(key)) {
    notice(t(key));
    return;
  }
  if (key === 'speedway' || key === 'tuning') {
    const shop = key === 'tuning',
      c = driver(w, p);
    const preview = shop && !c;
    dialog(key);
    if (pin?.place === key) pin = null;
    const heading = shop && c ? element('div') : content;
    element(
      'b',
      (shop && c ? t(c.type === 'taxi' ? 'cab' : c.type) + ' · ' : '') + t('balance') + ' · $' + p.cash, heading,
    );
    if (shop && c) {
      heading.className = 'garage-heading';
      const copy = button(t('repeatTuning'), () => repeatTuning(c), heading, 'R');
      copy.disabled = !repeatOptions(p, c).length;
      if (copy.disabled) copy.title = t('noTuning');
    }
    if (shop) modal.scrollTop = 0;
    if (shop && c) garageStats(c);
    if (preview) element('p', t('tuningHelp'));
    if (!shop) {
      element('p', t('trackOffer'));
      element('p', t('rentalExchange'));
    }
    const models = shop ? null : element('div');
    const parts = shop ? element('div') : null;
    if (parts) parts.className = 'garage-parts';
    for (const [item, price] of Object.entries(shop ? { ...services, ...workshopParts } : fleet)) {
      const fitted = shop && c && (c.mods?.[item] || (item === 'autopilot' && hasPilot(c)));
      if (shop && item === 'neon') {
        const kit = neonSettings(fitted);
        const row = button('', () => neonEditor(true), parts);
        const description = fitted
          ? t(kit.on ? 'neonOn' : 'neonOff') + ' · ' + kit.color.toUpperCase()
          : t('neonEffect');
        serviceRow(row, item, description, fitted ? t('neonEdit') : '$' + price);
        row.disabled = preview || (!fitted && p.cash < price);
        continue;
      }
      const row = shop ? option('fit-' + item, '', parts) : button('', () => rentalOptions(item), models);
      if (!shop) row.dataset.price = price;
      const locked = item === 'turbo2' && !c?.mods?.turbo;
      let description = shop ? t(item + 'Effect') : gearLimits({ type: item }).fast + ' km/h';
      if (shop) row.dataset.part = item;
      if (shop && c && isTesla(c) && (item === 'turbo' || item === 'turbo2'))
        description = t(item + 'Electric');
      if (locked) description = t('needsTurbo') + ' · ' + description;
      else if (shop && c && !fitted && (item === 'turbo' || item === 'turbo2')) {
        const next = { ...c, mods: { ...c.mods, [item]: true } };
        description += ' · ' + Math.round(gearLimits(c).fast) + ' → ' + Math.round(gearLimits(next).fast) + ' km/h';
      }
      serviceRow(row, item, description, fitted ? '✓ ' + t('installed') : '$' + price);
      row.disabled = preview || locked || fitted || p.cash < price;
    }
    if (models) carList(models, t);
    if (shop && c && canWrap(c)) {
      const row = button('', () => wrapEditor(c), parts, 'V');
      serviceRow(row, 'wrap', t(vinyls[c.mods?.vinyl?.pattern ?? 0]), t('noCharge'));
      row.classList.add('wrap-open');
      row.style.setProperty('--tone', '#' + paintOf(c).toString(16).padStart(6, '0'));
    }
    if (shop && c && canRepaint(c.type)) {
      const paints = paintOptions(c.type);
      const current = c.bodyColor == null
        ? c.paint ?? Object.keys(paints)[0]
        : Object.keys(paints).find((key) => paints[key] === c.bodyColor) ?? null;
      const row = button('', () => choosePaint(c.type, 'fit-paint-', t('noCharge'), current), parts);
      serviceRow(row, 'repaint', current ? t(current) : t('choosePaint'), t('noCharge'));
    }
    if (!shop && canReturnAtDesk(w, p, key)) option('returnCar');
    if (!shop && nearest(w, p)?.owner === p.id) option('enter', t('ownCar'));
    return;
  }
  if (key === 'trackRented') {
    pin = null;
    cam.yaw = cam.pitch = 0;
    cam.first = cam.cinema = false;
    notice(t(key));
    return;
  }
  if (key === 'carRental') {
    dialog(key);
    element('p', t('rentalExchange'));
    button(t('rentCar') + ' · $' + carRent, () => rentalOptions('sedan')).disabled = p.cash < carRent;
    if (canReturnAtDesk(w, p, key)) option('returnCar');
    element('p', t('rentalHelp'));
    return;
  }
  if (['visited', 'carRented', 'carReturned', 'alreadyRented'].includes(key)) {
    pin = null;
    cam.yaw = cam.pitch = 0;
    cam.first = cam.cinema = false;
    if (key === 'carRented') {
      const mods = rentalCar(w, p)?.mods;
      const total = rentalExtras.reduce((sum, { part, price }) => sum + (mods?.[part] ? price : 0), carRent);
      notice(t(key) + ' · −$' + total);
    } else notice(t(key));
    return;
  }
  if (key === 'airfield') {
    const field = nearOffice(p);
    if (!field) return notice(t('busy'));
    dialog(key);
    element('b', field.id.toUpperCase() + ' · ' + t('balance') + ' $' + p.cash);
    if (!field.ticketsOnly) {
      element('span', t('airRent'));
      for (const [type, spec] of Object.entries(aircraftTypes)) {
        const b = option(type, t(type) + ' · $' + spec.price);
        b.disabled = !availableAircraft(w, field.id, type);
        if (b.disabled) element('span', ' · ' + t('busy'), b);
      }
    }
    element('span', t('airPassenger'));
    const ticket = button(t('buyTicket') + ' · $' + ticketPrice, () => ticketMenu(field));
    ticket.disabled = !availableAircraft(w, field.id, 'plane');
    if (ticket.disabled) element('span', ' · ' + t('busy'), ticket);
    return;
  }
  if (['rentedAircraft', 'boardedAircraft', 'returned', 'ticketBought'].includes(key)) {
    pin = null;
    cam.yaw = cam.pitch = 0;
    cam.first = cam.cinema = false;
    if (key === 'returned') notice(t(key));
    if (key === 'ticketBought') notice(t(key) + ' · −$' + ticketPrice);
    if (key === 'rentedAircraft') {
      const craft = reserved(w, p);
      if (craft) notice(t(craft.type) + ' · −$' + aircraftTypes[craft.type].price);
    }
    return;
  }
  if (key === 'truckCompany') {
    dialog(key);
    element('p', t('truckOffer'));
    for (const [kind, pay] of Object.entries(truckingPay)) option(kind, t(kind) + ' · $' + pay);
    return;
  }
  if (key === 'freightPaid' || key === 'recoveryPaid') {
    const kind = key === 'freightPaid' ? 'freight' : 'recovery';
    notice(t('paid') + ' · +$' + truckingPay[kind]);
    pin = null;
    return;
  }
  if (key === 'flightSpeed' || key === 'skateSpeed') return;
  if (key === 'busBoarded') {
    pin = null;
    cam.yaw = cam.pitch = 0;
    return;
  }
  if (key === 'stopPaid') {
    notice(t('stopPaid') + ' · +$' + stopPay);
    pin = null;
    return;
  }
  if (pin?.place === 'skate' && (hasBoard(p) || p.boardChase)) pin = null;
  if (key === 'slow' || key === 'fast') {
    if (key === 'slow') pilot.quick = false;
    const c = driver(w, p);
    if (c) notice(gearLabel(key, gearLimits(c)));
    return;
  }
  if (key === 'dealer') {
    dialog('dealer');
    element('p', t('showroom'));
    element('b', t('balance') + ' · ' + money(p.cash));
    const models = element('div');
    for (const [type, price] of Object.entries(catalog)) {
      const paints = paintOptions(type);
      const entry = paints
        ? button('', () => choosePaint(type, 'buy-' + type + '-', money(price)), models)
        : option('buy-' + type, '', models);
      entry.className = 'dealer-option';
      entry.dataset.price = price;
      element('strong', t(type === 'car' ? 'sedan' : type === 'taxi' ? 'cab' : type), entry);
      element('small', Math.round(gearLimits(dealerModel(type)).fast) + ' km/h', entry);
      element('span', money(price), entry);
      entry.disabled = p.cash < price;
    }
    carList(models, t);
  } else if (key === 'refuel' || key === 'noFuel') {
    if (pin?.place === 'fuelStation') pin = null;
    (key === 'refuel' ? fuelMenu : emptyMenu)({ w, p, t, dialog, title: $('title'), element, button, option, close, act }, driver(w, p), usualAction(w, p));
  } else if (key === 'refuelled' || key === 'charged') {
    notice(fuelDealText(p.fuelDeal, t, key), 4000);
  } else if (key === 'stationBought' || key === 'stationSold') {
    notice(t(key) + ' · ' + money(p.stationDeal.sum), 5000);
    estate(key === 'stationSold' ? 'stations' : 'station:' + p.stationDeal.id);
  } else if (key === 'agency') {
    if (pin?.place === 'agency') pin = null;
    estate();
  } else if (key === 'bankOffice') {
    if (pin?.place === 'bankOffice') pin = null;
    tablet(Object.keys(p.invest?.own ?? {}).length ? 'wallet' : 'market', false);
  } else if (key === 'lawyer') {
    if (pin?.place === 'lawyer') pin = null;
    lawyerMenu({ p, t, dialog, element, button, close, pay: () => (close(), act('acquit')) });
  } else if (key === 'acquitted') {
    notice(t(key) + ' · −' + money(p.acquittal.fee), 6000);
  } else if (key === 'investOpened') {
    notice(t(key), 7000);
    tablet('market', false);
  } else if (['investBought', 'investSold'].includes(key)) {
    notice(dealText(key, p.investDeal, t), 5000);
    tablet(p.investDeal.id, !inBank(p));
  } else if (['estateBought', 'estateRented', 'estateSold'].includes(key)) {
    notice(t(key) + ' · ' + money(p.estateDeal.sum), 5000);
    // What to do with a new home comes next, and after a sale the homes that are left.
    estate(key === 'estateSold' ? 'mine' : p.estateDeal.id);
  } else if (['estateLet', 'estateFree'].includes(key)) {
    notice(t(key === 'estateLet' ? 'estateSeeking' : key) + ' · ' + homeName(p.estateDeal.id, t), 5000);
    if (atCounter(w, p)) estate(p.estateDeal.id);
  } else if (key === 'estateMain') {
    if (pin?.place === 'home') pin = null;
    const cars = p.storage?.length || w.cars.some((o) => o.stored && o.owner === p.id);
    notice(t(key) + ' · ' + homeName(p.primary || 'home', t) + (cars ? '. ' + t('estateCars') : ''), 5000);
    if (atCounter(w, p)) estate(p.primary ?? 'mine');
  } else if (key === 'leaseEnded') {
    notice(t(key), 5000);
    estate('mine');
  } else if (key === 'usedCars') {
    const shop = usedShopAt(p);
    if (!shop) return;
    dialog('usedCars');
    $('title').textContent = t(shop.id);
    element('p', t('usedOffer'));
    element('b', t('balance') + ' · ' + money(p.cash));
    const models = element('div');
    // First the one beside the player, then the nearest ones.
    const beside = usedCarAt(w, p), far = (c) => (c === beside ? 0 : dist(c, p));
    for (const c of forSale(w, shop.id).sort((a, b) => far(a) - far(b))) {
      const entry = option('own-' + c.id, '', models);
      entry.className = 'dealer-option';
      entry.dataset.price = c.sale.price;
      carName(c, entry);
      element('small', [numberPlate(c), Math.round(gearLimits(c).fast) + ' km/h', c.damage && t('usedWorn')].filter(Boolean).join(' · '), entry);
      element('span', money(c.sale.price), entry);
      entry.disabled = p.cash < c.sale.price;
    }
    if (models.children.length) carList(models, t);
    else element('p', t('usedEmpty'));
    const footer = element('div');
    footer.className = 'rental-footer';
    button(t('extraServices'), extraServices, footer, ';').id = 'extra-services';
  } else if (['legalized', 'gpsInstalled', 'fullReady'].includes(key)) {
    const car = key === 'legalized' && w.cars.find((c) => c.id === p.drove);
    notice(t(key) + (car ? ' · ' + numberPlate(car) : ''));
  } else if (key === 'purchased') {
    const car = w.cars.find((c) => c.id === p.purchase);
    if (car) pin = { x: car.x, z: car.z, floor: 'G' };
    notice(t('purchased'));
  } else if (key === 'bar') {
    if (pin?.place === 'bars') pin = null;
    notice(barAt(p)?.name || t('bars'));
  } else if (key === 'barMenu') {
    dialog('bars');
    $('title').textContent = barAt(p)?.name || t('bars');
    element('b', t('balance') + ' · $' + p.cash.toLocaleString(document.documentElement.lang));
    for (const item of menus[barAt(p)?.kitchen ?? 'izakaya']) {
      const price = barPrices[item];
      const entry = option(item);
      entry.className = 'bar-option';
      element('strong', '$' + price, entry);
      entry.disabled = p.cash < price;
    }
    option('drink');
    option('leaveBar');
  } else if (key === 'fridge') {
    dialog('fridgeTitle');
    for (const item of fridgeMenu) option(item, t(item === 'drinkBeer' ? 'fridgeBeer' : item));
    if (withBeer(w, p)) option('putBeer');
  } else if (Object.hasOwn(barPrices, key)) {
    notice(t(key) + ' · −$' + barPrices[key]);
  } else if (key === 'barber' || key === 'clothingStore') {
    appearanceMenu(key);
  } else if (key === 'rangeMenu') {
    if (clubs.some((c) => c.name === pin?.place)) pin = null;
    rangeMenu({ w, p, t, dialog, element, option });
  } else if (key === 'hotelDesk') {
    hotelDesk({ w, p, t, dialog, title: $('title'), element, button, option, content, choose: (k) => (close(), act(k)) });
  } else if (key === 'checkedIn') {
    notice(t(key) + ' · ' + t('stayRoom') + ' ' + ownRoom(p, t) + ' · ' + nightsLeft(p.stay.nights, t));
  } else if (key === 'rangeDesk') {
    rangeDesk({
      p, t, dialog, element, button, content,
      pick(door) {
        pilot.cancel();
        pin = door;
        close();
      },
    });
  } else if (key === 'rangeStarted') {
    cam.zoom = false;
    if (!bag.hidden) togglePanel($('backpack'), bag);
    notice(t(key) + ' · ' + t(p.weapon));
  } else if (key === 'armory' || key === 'blackMarket') {
    dialog(key);
    if (pin?.place === key) pin = null;
    const caption = element('div', t(key === 'armory' ? 'lightArms' : 'illegalArms'));
    caption.className = 'stock';
    element('b', t('balance') + ' · $' + p.cash.toLocaleString(document.documentElement.lang), caption);
    for (const [item, spec] of Object.entries(weapons)) {
      if (spec.shop !== key) continue;
      const owned = p.owned.includes(item);
      const row = option('gun-' + item, '');
      row.className = 'weapon-option';
      const info = element('div', '', row);
      element('strong', t(item), info);
      element(
        'small',
        t('power') +
          ' ' +
          spec.power +
          '  ·  ' +
          spec.range +
          ' m  ·  ' +
          (spec.delay * dt).toLocaleString(document.documentElement.lang, { maximumFractionDigits: 2 }) +
          ' s',
        info,
      );
      element('b', owned ? t('inBag') : '$' + spec.price.toLocaleString(document.documentElement.lang), row);
      row.disabled = owned || p.cash < spec.price;
      if (!owned || !p.ammo) continue;
      const { spare } = roundsOf(p, item), full = spare >= mostSpare(item);
      const box = option('ammo-' + item, '');
      box.className = 'weapon-option rounds';
      const what = element('div', '', box);
      element('strong', t('ammo') + ' · ' + t(item), what);
      element('small', '+' + spec.box + '  ·  ' + t('spareRounds') + ' ' + spare + ' / ' + mostSpare(item), what);
      element('b', full ? t('fullBag') : '$' + spec.refill, box);
      box.disabled = full || p.cash < spec.refill;
    }
  } else if (key === 'rounds') {
    // The shop stays open for the next box.
    return after(action(w, p));
  } else if (key === 'armed') {
    cam.zoom = false;
    if (!bag.hidden) togglePanel($('backpack'), bag);
    notice(t(key) + ' · ' + t(p.weapon));
    mouse.capture();
  } else if (key === 'robbed') {
    notice(t(key) + ' · +$' + p.loot);
    return;
  } else if (key === 'order') {
    dialog('delivery');
    element('p', t('orderText'));
    if (!p.job) for (let v of ['car', 'moto', 'bike']) option(v);
    else option('cancel');
  } else if (key === 'offer' && p.offer) {
    dialog('offer');
    element('b', '$ ' + p.offer.price);
    option('yes');
    option('no');
  } else if (key === 'shop') {
    dialog('shop');
    for (let [k, n] of Object.entries(prices)) if (!p.owned.includes(k)) option(k, t(k) + ' · $' + n);
  } else if (key && key !== 'ok') notice(t(key));
  cam.yaw = cam.pitch = 0;
  if (!pin?.ramps && (p.job || p.offer?.accepted)) pin = null;
}
function use() {
  act('use');
}
$('use').onclick = use;
// A tub or a jacuzzi is a seat as well, with words of its own.
const bathKey = (key) => (key === 'sit' && seatNear(w, p)?.bath ? 'bathIn' : key === 'standUp' && gestureOf(w, p)?.bath ? 'bathOut' : key);
$('holster').onclick = () => {
  if (!cam.ride) return act('holster');
  pair.stop();
  resetKeys();
};
function secondaryAction(vehicle) {
  if (flightSeat(w, p)) return 'flightSeat';
  if (cam.ride) return cam.gunner ? 'duoSit' : 'duoLean';
  return vehicle ? platformAction(w, p, vehicle) : availableSeat(w, p) ? 'ride' : pastime();
}
// What the villas have to play with, and the pianos anywhere else
function pastime() {
  if (p.drone || p.fall || recovering(w, p) || p.weapon) return;
  const seat = posing(w, p) && gestureOf(w, p);
  const bed = bedding(w, p);
  if (bed) return bed.covered ? 'uncover' : 'coverUp';
  if (seat?.piano) return piano.on ? undefined : 'playPiano';
  if (seat) return;
  return atPoolTable(p) ? 'playPool' : w.hifi && atHifi(p) ? 'stereo' : undefined;
}
piano = pianoPanel({
  panel: $('piano'), t, prefs: settings, savePrefs: () => localStorage.setItem(pref, JSON.stringify(settings)),
  context: () => audio.context(), soundOn: () => settings.sound, turnSoundOn: () => change('sound'), closed: () => city.focus({ preventScroll: true }),
});
// The table is loaded with the first game.
let pool = null, racking = false;
async function playPool() {
  if (pool?.on || racking) return;
  racking = true;
  try {
    const { poolGame } = await import('./pool.js');
    if (pastime() !== 'playPool' || modal.open || lensOn()) return;
    resetKeys();
    $('pool').hidden = false;
    document.body.classList.add('pool');
    pool = poolGame({
      root: $('pool'), t, me: t('poolMe'), mate: nameOf(partnerOf(p), lang), felt: w.decor?.[interiorKey(p)]?.artwork,
      context: () => audio.context(), volume: () => (settings.sound && !modal.open ? 0.6 : 0),
      closed() {
        pool = null;
        document.body.classList.remove('pool');
        resetKeys();
        city.focus({ preventScroll: true });
      },
    });
  } catch (error) {
    console.warn(error);
    pool?.close();
    pool = null;
    $('pool').hidden = true;
    document.body.classList.remove('pool');
    notice(t('lost'));
  } finally {
    racking = false;
  }
}
function stereoMenu() {
  dialog('stereo');
  const on = hifiStation(w, p);
  if (!settings.sound) button(t('radioSound'), () => (change('sound'), stereoMenu()), content, 'V');
  for (const i of [1, 2, 3, 0]) {
    const row = button(t(i ? 'fm' + i : 'stereoOff'), () => {
      close();
      act('hifi' + i);
    }, content, String(i));
    row.setAttribute('aria-pressed', String(i === on));
  }
  const label = element('label', t('radioLevel')), level = element('input', '', label);
  Object.assign(level, { type: 'range', max: 100, value: settings.radioVolume ?? 48 });
  level.oninput = () => {
    settings.radioVolume = +level.value;
    localStorage.setItem(pref, JSON.stringify(settings));
  };
}
$('passenger').onclick = () => {
  const key = secondaryAction(occupiedCar(w, p));
  if (key === 'playPiano') return piano.open();
  if (key === 'playPool') return void playPool();
  if (key === 'stereo') return stereoMenu();
  if (cam.ride && key) pair.lean();
  else if (key) act(key);
};
function seated(car) {
  return cam.first && car && !car.wreck && !p.drone && !['bike', 'moto'].includes(car.type);
}
function canUseParking(car) {
  if (cam.ride) return false;
  // Speed is signed. Keep the full reverse range available.
  return (
    car?.driver === p.id &&
    isCar(car) &&
    car.v <= 20 / 3.6 &&
    !car.wreck &&
    !car.sinking &&
    !car.ramp &&
    !p.drone &&
    !recovering(w, p)
  );
}
$('parking').onclick = () => {
  const car = driver(w, p);
  cam.parking = !cam.parking && canUseParking(car) ? car.id : null;
};
const levelPitch = -0.34;
function faceRoad() {
  if (cam.gunner) {
    cam.yaw = 0;
    cam.pitch = -0.045;
    delete cam.steady;
    cam.heldUntil = 0;
  }
  if (p.weapon) cam.pitch = 0;
  if (p.drone && cam.flight) cam.flight.pitch = levelPitch;
  if (aboard(w, p) || seated(occupiedCar(w, p))) cam.yaw = cam.pitch = 0;
}
$('level').onclick = faceRoad;
$('precision').onclick = () => act('slow');
$('cruise').onclick = () => act('fast');
$('skate-normal').onclick = () => act('slow');
$('skate-fast').onclick = () => act('fast');
function camera() {
  if (cam.gunner) return void (cam.shoulder = !cam.shoulder);
  if (cam.wheel) return;
  if (cam.parking) {
    cam.parking = null;
    return;
  }
  if (p.drone && cam.flight) {
    cam.flight.first = !cam.flight.first;
    return;
  }
  cam.first = !cam.first;
  cam.cinema = cam.zoom = false;
  cam.yaw = 0;
  if (!p.weapon) cam.pitch = 0;
}
$('view').onclick = camera;
const card = rangeCard($('range-card'), t);
let kicked;
// A weapon in the hand is carried low. It is up while the player aims, and all the
// time on the lane of a shooting club and at the window of the car that Noa drives.
// Only then the space bar is a trigger.
const poised = () => !!cam.gunner || !!cam.wheel || (!!p.weapon && (!!cam.zoom || !!trainingOf(w, p)));
// At the wheel the weapon waits in the pocket. It goes out of the window while the
// right button or Shift is down, and the rest of the keys still drive.
function windowCar() {
  const car = !cam.ride && !cam.parking && !lensOn() && !recovering(w, p) && driver(w, p);
  return car && canLean(w, p, car) ? car : null;
}
const atSill = () => !!cam.gunner || !!cam.wheel;
const gunNow = () => (cam.wheel ? wheelGun(p) : cam.gunner ? windowWeapon(p).item : p.weapon);
const whose = () => (cam.wheel ? 'wheel' : !!cam.gunner);
// `fresh` for the event of a key or a button, which may also take the mouse.
function lean(fresh) {
  const wants = closer || keys.has('ShiftLeft') || keys.has('ShiftRight');
  const car = wants && !modal.open && !$('choices')?.open ? windowCar() : null;
  if (!car) {
    if (!cam.wheel) return;
    cam.wheel = false;
    delete cam.steady;
    keys.delete('Trigger');
    trigger = 0;
    // The view goes back to the road on its own.
    cam.level = true;
    return;
  }
  if (!cam.wheel) {
    cam.wheel = true;
    cam.level = false;
    if ($('notice').textContent === t('wheelTip')) notice('');
    cam.steady = car.a + cam.yaw;
  }
  if (fresh) mouse.capture();
}
function canShoot() {
  if (atSill()) return true;
  if (!p.weapon || steady(w, p)) return !!p.weapon;
  notice(t('longGun'));
  return false;
}
// A room keeps only the last command it got in a step, so one alone can be lost.
// No weapon is ready again within three steps.
const pull = () => (trigger = room ? 3 : 1);
const aim = (on = !cam.zoom) => (cam.zoom = !!on && canShoot());
$('aim').onclick = () => aim();
// Fists, feet and the guard belong to whoever has both feet on the ground.
const fights = () => !lensOn() && !p.fall && !p.rescue && !p.hospitalUntil && !recovering(w, p) && !occupiedCar(w, p) && canBrawl(w, p);
function hit(kind) {
  if (!fights()) return false;
  blow = kind;
  blowLeft = room ? 3 : 8;
  return true;
}
const showFight = fightPanel($('spar'), t);
function flightPanel(craft) {
  dialog('airPilot');
  const form = element('form', '');
  form.id = 'air-pilot';
  const limits = flightLimits(craft.type);
  const hold = craft.autopilot;
  const defaults = craft.airborne
    ? {
        altitude: Math.round(craft.y - height(craft.x, craft.z)),
        airspeed: Math.round(craft.v * 3.6),
      }
    : { altitude: 120, airspeed: craft.type === 'plane' ? 150 : 90 };
  function control(name, unit) {
    const [min, max] = limits[name];
    const group = element('div', '', form);
    const label = element('label', t(name), group);
    const input = element('input', '', label);
    Object.assign(input, {
      type: 'number',
      name,
      required: true,
      min,
      max,
      step: 1,
      inputMode: 'numeric',
      value: clamp(hold?.[name] ?? defaults[name], min, max),
    });
    element('span', unit, label);
    const row = element('div', '', group);
    element('span', min, row);
    const slider = element('input', '', row);
    Object.assign(slider, { type: 'range', min, max, step: 1, value: input.value });
    slider.setAttribute('aria-label', t(name) + ' · ' + unit);
    element('span', max, row);
    slider.oninput = () => (input.value = slider.value);
    input.oninput = () => {
      if (input.validity.valid) slider.value = input.value;
    };
    input.onfocus = () => input.select();
    return input;
  }
  const altitude = control('altitude', 'm');
  const speed = control('airspeed', 'km/h');
  element('p', t(hold?.home ? 'airHomeControl' : craft.airborne ? 'airSteer' : 'airStart'), form);
  if (craft.airborne) {
    const home = element('button', t('airHome') + ' · ' + craft.field.toUpperCase(), form);
    home.type = 'button';
    home.disabled = !!hold?.home;
    home.onclick = () => {
      close();
      act('ap-home');
    };
  }
  const row = element('div', '', form);
  row.className = 'line';
  if (hold) {
    const off = element('button', t('airOff'), row);
    off.type = 'button';
    off.onclick = () => {
      close();
      act('ap-off');
    };
  }
  const apply = element('button', t(hold ? 'airUpdate' : 'airEnable'), row);
  apply.type = 'submit';
  shortcut(apply, 'Enter');
  form.onsubmit = (event) => {
    event.preventDefault();
    close();
    act('ap-' + altitude.valueAsNumber + '-' + speed.valueAsNumber);
  };
  if (matchMedia('(pointer:fine)').matches) altitude.focus();
}
const canSetFlight = (craft) => craft && craft.renter === p.id && !craft.landed;
function togglePilot() {
  if (p.activity?.kind === 'nightRace') return;
  const craft = aboard(w, p);
  if (canSetFlight(craft)) return flightPanel(craft);
  if (pilot.active) {
    pilot.cancel('manual');
    return;
  }
  const c = driver(w, p);
  if (!hasPilot(c)) return;
  const d = goal()[0];
  if (d) pilot.start(c, d);
  else map();
}
$('pilot').onclick = togglePilot;
$('lane').onclick = (e) => {
  change('laneAssist');
  laneButton();
  notice(t('laneAssist') + ' · ' + t(settings.laneAssist ? 'laneOn' : 'laneOff'));
  // Enter goes back to the game after a click with the mouse or a finger.
  if (e.detail) e.currentTarget.blur();
};
// Lit while it is on. The lines of the icon are broken while there is no lane to keep.
function laneButton() {
  $('lane').title = t('laneAssist') + ' · ' + t(settings.laneAssist ? 'laneOn' : 'laneOff');
  $('lane').setAttribute('aria-pressed', String(settings.laneAssist));
  $('lane').classList.toggle('keeping', settings.laneAssist && !!lane.lane);
}
function quickButton(parent, onToggle) {
  const control = button(
    'Hacked Bad Boy',
    () => {
      if (!hasPilot(driver(w, p))) return;
      pilot.quick = !pilot.quick;
      control.setAttribute('aria-pressed', String(pilot.quick));
      onToggle(pilot.quick);
      if (pilot.quick) act('fast');
      else notice(t('pilot'));
    },
    parent,
    'J',
  );
  control.className = 'quick-mode';
  control.setAttribute('aria-pressed', String(pilot.quick));
}
$('fly').onclick = () => act(p.drone ? 'recall' : 'drone');
$('create').onclick = () => appearanceMenu('character');
const bag = $('bag-options'),
  actions = $('action-options');
function togglePanel(trigger, panel) {
  panel.hidden = !panel.hidden;
  trigger.setAttribute('aria-expanded', String(!panel.hidden));
  updatePanels();
  city.focus({ preventScroll: true });
}
$('backpack').onclick = () => togglePanel($('backpack'), bag);
$('menu').onclick = () => togglePanel($('menu'), actions);

// The stations hang below their button, and the car goes on meanwhile.
const stations = $('stations');
function openRadio(open = stations.hidden) {
  stations.hidden = !open;
  $('radio').setAttribute('aria-expanded', String(open));
  updateRadio();
  if (open) placeRadio();
  city.focus({ preventScroll: true });
}
function placeRadio() {
  const main = city.parentElement.getBoundingClientRect(), at = $('radio').getBoundingClientRect();
  stations.style.left = clamp(at.left - main.left, 6, main.width - stations.offsetWidth - 6) + 'px';
}
function updateRadio(vehicle = occupiedCar(w, p)) {
  const drives = vehicle?.driver === p.id, on = vehicle?.fm || 0;
  // Whoever is only riding can turn down what the driver has chosen.
  $('radio').hidden = !drives && !on;
  $('radio').title = t('radio') + ' · ' + t('fm' + on);
  $('radio').classList.toggle('playing', !!on && settings.sound);
  if ($('radio').hidden && !stations.hidden) return openRadio(false);
  if (!panelChanged(stations, [on, drives, settings.sound])) return;
  if (!settings.sound) button(t('radioSound'), () => change('sound'), stations, 'V').className = 'radio-sound';
  if (!drives) element('p', t('radioDriver'), stations);
  for (const i of [1, 2, 3, 0]) {
    const row = button(t('fm' + i), () => {
      act('fm' + i);
      openRadio(false);
    }, stations, String(i));
    row.disabled = !drives;
    row.setAttribute('aria-pressed', String(i === on));
  }
  const label = element('label', t('radioLevel'), stations), level = element('input', '', label);
  level.type = 'range';
  level.max = 100;
  level.value = settings.radioVolume ?? 48;
  level.oninput = () => {
    settings.radioVolume = +level.value;
    localStorage.setItem(pref, JSON.stringify(settings));
  };
  // The arrow keys steer again as soon as the pointer lets go.
  level.onchange = () => city.focus({ preventScroll: true });
}
$('radio').onclick = () => openRadio();
// The click that closes the stations is not a punch.
let radioShut = false;
city.addEventListener('pointerdown', () => {
  radioShut = !stations.hidden;
  if (radioShut) openRadio(false);
});
addEventListener('resize', () => stations.hidden || placeRadio());

const missionPay = (amount) => Array.isArray(amount) ? amount.map(missionPay).join(' – ') : '$' + amount.toLocaleString(document.documentElement.lang);
const countdown = (seconds) =>
  [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');

function missionMenu(selected = p.job?.mission) {
  dialog('missions');
  const board = element('div', '', content);
  board.id = 'mission-board';
  board.dataset.job = p.job?.id || '';
  const active = p.job?.mission;
  if (selected) {
    const { title, steps, reward } = missions[selected];
    const head = element('div', '', board);
    head.className = 'mission-head';
    element('strong', t(title), head);
    element('b', missionPay(reward), head);
    const list = element('ol', '', board);
    for (const [index, point] of steps.entries()) {
      const item = element('li', '', list);
      if (active === selected && index === p.job.stage) item.setAttribute('aria-current', 'step');
      const done = active === selected && index < p.job.stage;
      element('b', done ? '✓' : String(index + 1), item);
      const description = element('div', '', item);
      element('strong', t(point.task), description);
      element('small', point.name + (point.bay ? ' · ' + point.bay : ''), description);
    }
    if (active === selected) {
      button(
        t('missionResume'),
        () => {
          pilot.cancel();
          pin = null;
          close();
        },
        board,
        'M',
      ).className = 'mission-primary';
      const cancel = button(
        t('missionCancel'),
        () => {
          close();
          if (p.job?.mission === selected) act('cancel');
        },
        board,
        '8',
      );
      cancel.disabled = !!p.drone || occupiedCar(w, p)?.passenger === p.id;
    } else {
      const accept = button(
        t('missionAccept'),
        () => {
          close();
          act('mission:' + selected);
        },
        board,
        'Enter',
      );
      accept.className = 'mission-primary';
      accept.dataset.mission = selected;
      accept.focus();
      element('small', '', board).className = 'mission-block';
    }
    button(t('missionList'), () => missionMenu(null), board, '0');
  } else {
    if (!active && (p.job || p.offer)) element('p', t('missionBusy'), board);
    for (const [i, [key, spec]] of Object.entries(missions).entries()) {
      const row = button('', () => missionMenu(key), board, String(i + 1));
      row.className = 'mission-row';
      row.dataset.mission = key;
      const info = element('div', '', row);
      element('strong', t(spec.title), info);
      element('small', spec.steps.map((step) => step.name).filter((name, i, all) => name !== all[i - 1]).join(' → '), info);
      element('small', '', info).className = 'mission-block';
      element('b', missionPay(spec.reward), row);
    }
  }
  element('small', t('missionDelay') + ' · ' + missionHours + ' h', board).className = 'mission-delay';
  refreshMissions(board);
}

function refreshMissions(board) {
  for (const row of board.querySelectorAll('[data-mission]')) {
    const key = row.dataset.mission;
    const active = key === p.job?.mission;
    const block = active ? '' : missionBlock(w, p, key);
    const reason = row.querySelector('.mission-block') || board.querySelector('.mission-block');
    const msg = active
      ? '● ' + t(p.job.goal.task)
      : block === 'missionWait'
        ? t(block) + ' ' + countdown(remainingSeconds(p, key))
        : block && block !== 'missionBusy'
          ? t(block)
          : '';
    if (reason.textContent !== msg) reason.textContent = msg;
    row.classList.toggle('current', active);
    row.disabled = !!block;
  }
}
$('missions').onclick = () => missionMenu();

function switchGear(fast) {
  // The gears are Noa's while she drives. The same two keys tell her how to.
  if (cam.ride) return pair.hurry(fast);
  if (carried(w, p) || snowGear(equipment(w, p))) return;
  if (p.drone || occupiedCar(w, p) || equipment(w, p)) act(fast ? 'fast' : 'slow');
  else if (w.skating) act(fast ? 'skate' : 'roller');
}

// The world keeps moving behind these panels. Only replace the rows when
// their choices change, so a press, focus or scroll survives ordinary ticks.
function panelChanged(panel, state) {
  const signature = panel.hidden ? '' : JSON.stringify([lang, ...state]);
  if (panel.dataset.state === signature) return false;
  panel.dataset.state = signature;
  panel.replaceChildren();
  return !panel.hidden;
}
function updatePanels(
  vehicle = occupiedCar(w, p),
  primary = action(w, p),
  secondary = secondaryAction(vehicle),
) {
  const unavailable =
    !!p.boat ||
    !!aboard(w, p) ||
    !!pendingFlight(w, p) ||
    !!carried(w, p) ||
    !w.skating ||
    !!vehicle ||
    !!p.drone ||
    !!p.fall ||
    recovering(w, p);
  $('backpack').hidden = unavailable && bag.hidden;
  if (bag.hidden && actions.hidden) {
    panelChanged(bag, []);
    panelChanged(actions, []);
    return;
  }
  const gear = equipment(w, p);
  const owned = hasBoard(p);
  const outside = !unavailable && canSkate(p);
  const guns = unavailable ? [] : Object.keys(weapons).filter((key) => p.owned.includes(key));
  const pack = !unavailable && isIndoors(p) && packAction(houseAt(p.x, p.z, 0, 2), p);
  if (panelChanged(bag, [gear, owned, outside, unavailable, !!p.boardChase, guns, p.weapon, p.floor, pack, !!p.rest, !!w.closet])) {
    // A room on an older server only changes clothes at the shop.
    // In a vehicle P is the autopilot, and nobody changes clothes there.
    if (w.closet && !unavailable) button(t('outfits'), () => appearanceMenu('outfits'), bag, 'P').id = 'outfits';
    if (snowGear(gear)) button(t('putAway') + ' · ' + t(gear), () => act(gear), bag, '0');
    if (pack) button(t(pack), () => act(pack), bag, '5');
    if (p.boardChase) {
      element('p', t('finishEscape'), bag);
      button(t('returnBoard'), () => act('returnBoard'), bag, '5');
    } else {
      for (const [key, code] of [
        ['roller', '3'],
        ['skate', '4'],
      ]) {
        const available = key === 'roller' || owned;
        const row = button('', () => act(key), bag, code);
        row.className = 'equipment';
        row.disabled = !available || !outside;
        row.setAttribute('aria-pressed', String(gear === key));
        element('strong', t(key), row);
        element('span', t(!available ? 'missingBoard' : gear === key ? 'putAway' : 'equip'), row);
      }
      for (const [i, item] of guns.entries()) {
        const active = p.weapon === item;
        const row = button(
          '',
          () => act(active ? 'holster' : 'draw-' + item),
          bag,
          ['6', '7', 'X', 'J', 'N'][i],
        );
        row.className = 'equipment';
        row.disabled = !!p.rest || !!p.climb;
        row.setAttribute('aria-pressed', String(active));
        element('strong', t(item), row);
        element('span', t(active ? 'putAway' : 'equip'), row);
      }
      if (!outside) element('p', t(unavailable ? 'onFootOnly' : 'outsideOnly'), bag);
      else if (owned) button(t('dropBoard'), () => act('dropBoard'), bag, '5');
    }
  }
  const c = vehicle?.driver === p.id ? vehicle : null;
  const busy = vehicle?.ramp
    ? vehicle.ramp.unload
      ? 'unloadingCar'
      : 'loadingCar'
    : recovering(w, p) || p.fall
      ? 'busy'
      : '';
  if (
    !panelChanged(actions, [
      busy,
      primary,
      secondary,
      vehicle?.type,
      !!c,
      c?.fast,
      !!c?.mods?.nitro,
      !!c?.mods?.turbo,
      !!c?.mods?.neon && Math.abs(c.v) <= 1,
      hasPilot(c),
      !!c && canSell(p, c),
      canDeliver(c),
      !!c?.loan,
      !!p.job,
      p.job?.goal?.task,
      !!p.offer,
      unavailable,
      !!p.drone,
      p.drone?.fast,
      pilot.active,
      !!canSetFlight(aboard(w, p)),
      !c && fights(),
      !!p.weapon,
      aboard(w, p)?.ticket?.to,
      pilot.quick,
      cam.cinema,
      guide.hidden,
      !!p.weapon,
      withBeer(w, p),
      canGesture(w, p),
      gestureOf(w, p)?.kind,
    ])
  )
    return;
  if (busy) {
    element('p', t(busy), actions);
    return;
  }
  const row = (code, key, label = t(key), run = () => act(key)) => button(label, run, actions, code);
  const photoRow = () => {
    row('[', 'photo', undefined, () => takePhoto());
    row(']', 'replay', undefined, watchRecent);
  };
  if (primary) row('F', primary, t(bathKey(primary)), use);
  if (secondary) row('G', secondary, undefined, () => $('passenger').click());
  if (aboard(w, p) || pendingFlight(w, p)) {
    const flight = aboard(w, p);
    if (flight?.ticket) {
      element('p', t('airPassenger') + ' · ' + flight.ticket.to.toUpperCase(), actions);
      return photoRow();
    }
    if (canSetFlight(flight)) row('P', 'airPilot', undefined, togglePilot);
    if (!primary && p.job?.mission === 'airlift') element('p', t(goal()[1]), actions);
    else if (!primary) {
      const field = flight && landingField(flight);
      element(
        'p',
        t(!flight ? 'boardAircraft' : field && field.id !== flight.field ? 'stopover' : 'stand'),
        actions,
      );
    }
    return photoRow();
  }
  if (c?.mods?.nitro) row('H', 'boost');
  if (c && hasPilot(c)) {
    row('P', pilot.active ? 'takeWheel' : 'pilot', undefined, togglePilot);
    quickButton(actions, () => updatePanels());
  }
  if (c && primary !== 'exit') row('0', 'exit');
  const limits = c && gearLimits(c);
  if (limits || p.drone) {
    for (const [code, key, flight] of [
      ['1', 'slow', 'precision'],
      ['2', 'fast', 'cruise'],
    ]) {
      const quicker = key === 'fast';
      const label = p.drone ? t(flight) : cam.ride ? t(quicker ? 'duoFaster' : 'duoCalm') : gearLabel(key, limits);
      row(code, key, label.replace(/^[12] · /, ''), () => switchGear(quicker)).setAttribute(
        'aria-pressed',
        String(cam.ride ? pair.brisk === quicker : (p.drone || c).fast === quicker),
      );
    }
  }
  if (p.drone) return photoRow();
  if (c) {
    if (c.mods?.neon && Math.abs(c.v) <= 1) row('5', 'neon', t('neon'), () => neonEditor(false));
    row('6', 'repair');
    if (primary !== 'sell' && canSell(p, c)) row('7', 'sell');
    if (c.type !== 'bus' && !p.job && !p.offer && !c.loan) {
      if (c.type === 'taxi') row('J', 'taxi');
      if (canDeliver(c)) row('J', 'courier');
      row('N', 'race');
      row('Y', 'heist');
    }
  }
  if ((p.job || p.offer) && vehicle?.passenger !== p.id) row('8', 'cancel');
  if (!vehicle && w.characters) row('Y', 'character', undefined, () => appearanceMenu('character'));
  if (withBeer(w, p)) {
    if (primary !== 'drinkBeer') row('J', 'drinkBeer');
    row('N', 'putBeer');
  }
  if (!c && fights()) {
    row('Q', 'punch', t(p.weapon ? 'butt' : 'punch'), () => hit(1));
    row('E', 'kick', undefined, () => hit(2));
  }
  if (canGesture(w, p))
    for (const [code, key] of Object.entries(gestureKeys))
      row(code, key).setAttribute('aria-pressed', String(gestureOf(w, p)?.kind === key));
  // The same key looks down the sights of a drawn weapon.
  if (!p.weapon)
    row('Z', 'cinema', t('cinema'), () => {
      cam.parking = null;
      cam.first = false;
      cam.cinema = !cam.cinema;
      updatePanels();
    }).setAttribute('aria-pressed', String(cam.cinema));
  row('9', 'reset', t(p.job || p.offer ? 'reset' : 'returnHome'));
  photoRow();
}
// These also work with the menu closed.
const gestureKeys = { 5: 'wave', 6: 'dance', 7: 'cheer' };
const radar = $('radar').firstElementChild;
// Where Noa or Leo is on the map, while they are not beside the player
function partnerAt() {
  const { tutor } = guide, at = orders.fetching?.spot ?? (guide.hidden || tutor.way === 'away' ? null : tutor);
  return at && dist(at, p) > 15 ? { x: at.x, z: at.z, name: guide.called() } : null;
}
const showDirections = navigationCards($('directions'), t);
function goal() {
  if (!room && orders.goal && !pilot.active && !p.offer?.accepted) return orders.goal;
  const activity = objective(w, p);
  if (activity) return [activity, activity.place];
  const craft = aboard(w, p) || pendingFlight(w, p);
  if (craft?.ticket) return [fieldById(craft.ticket.to).office, 'airfield'];
  if (craft?.autopilot?.home) return [standOf(craft), 'stand'];
  const lesson = guide.aim();
  if (lesson?.first && !pin && !p.job) return [lesson, 'tutor'];
  if (craft && p.job?.mission === 'airlift' && (!pin || craft.landed)) {
    const field = landingField(craft);
    if (field && field.id !== craft.field && dist(field.visitor, p.job.goal) > 10)
      return [field.visitor, 'resumeFlight'];
    if (field?.id === craft.field && p.job.goal.task !== 'returnAircraft')
      return [standOf(craft), 'resumeFlight'];
    return [p.job.goal, p.job.goal.task];
  }
  if (craft && (!pin || !craft.crew.length || craft.landed)) {
    const field = landingField(craft);
    if (field && field.id !== craft.field) return [field.visitor, 'stopover'];
    return [standOf(craft), craft.crew.length ? 'stand' : craft.type];
  }
  if (pilot.active) return [pilot.target, pilot.target.vehicle || pilot.target.place || 'pilot'];
  if (pin?.ramps) return [pin, 'access'];
  if (pin) return [pin, pin.vehicle || pin.place || 'map'];
  const vehicle = occupiedCar(w, p);
  if (vehicle?.type === 'bus' && (vehicle.passenger === p.id || p.job?.kind === 'busDriver'))
    return [nextStop(vehicle), 'nextStop'];
  const target = destination(p);
  if (!target && lesson) return [lesson, 'tutor'];
  if (!target && !vehicle) {
    const car = rentalCar(w, p);
    if (car && !car.driver) return [car, 'rentalCar'];
    const parked = reserved(w, p);
    if (parked?.visit) return [parked, parked.type];
  }
  if (!target) return [null, null];
  if (p.offer?.accepted) return [target, 'buyer'];
  if (p.job.mission) {
    if (p.job.car && p.job.stage && vehicle?.id !== p.job.car) {
      const car = w.cars.find((c) => c.id === p.job.car) ?? p.job.parked;
      if (car) return [car, 'pickup'];
    }
    return [target, target.task];
  }
  if (Object.hasOwn(truckingPay, p.job.kind)) {
    if (vehicle?.id !== p.job.car) {
      const truck = w.cars.find((c) => c.id === p.job.car);
      if (truck) return [truck, 'pickup'];
    }
    return [target, target.place];
  }
  if (p.job.courier && !p.job.loaded) return [target, 'collectFood'];
  return [target, p.job.kind === 'delivery' && !p.job.loaded ? 'pickup' : p.job.kind];
}
const hotelName = (a) => a?.b.resort && t(a.b.resort.name);
function saveSetting(key, value) {
  settings[key] = value;
  localStorage.setItem(pref, JSON.stringify(settings));
}
function locate(d) {
  pilot.cancel();
  pin = d;
  guide.event('marked');
  map(d);
  notice(t(d.place));
}
function map(shown, withDriver = !!cam.ride) {
  const assisted = !withDriver && hasPilot(driver(w, p));
  dialog(withDriver ? 'duoDestination' : assisted ? 'pilotTarget' : 'map');
  $('map-tools').hidden = false;
  refreshMap = mapPanel({
    layer: $('map-layer'),
    lowRoad: $('map-streets'),
    target: $('map-target'),
    mark: $('map-mark'),
    settings,
    saveSetting(key, value) {
      saveSetting(key, value);
      if (key === 'byStreets') pilot.prefer(value, driver(w, p));
    },
    position: $('map-position'),
    help: $('map-help'),
    element,
    button,
    w,
    p,
    t,
    goal,
    mate: partnerAt,
    garage,
    pin,
    pilot: assisted ? pilot : null,
    quickButton,
    job: p.job?.parked ?? destination(p),
    locate,
    driven: withDriver,
    // Marked by the player, or else by the job they are on.
    marked: withDriver && (pin ?? p.job?.parked ?? destination(p)),
    shown: shown?.place && shown,
    modelName,
    teleport(d) {
      close();
      act(teleportKey(d));
    },
    select(d, auto) {
      pilot.cancel();
      pin = d;
      if (d) guide.event('marked');
      if (withDriver && d) shareRide(d);
      else if (auto && d && p.activity?.kind !== 'nightRace') pilot.start(driver(w, p), d);
      close();
    },
  });
}
$('map').onclick = $('radar').onclick = map;
const pressedKeys = $('pressed-keys');
const keySymbols = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Escape: 'Esc' };
function showKey(code, key) {
  const id = 'pressed-' + code;
  const cap = $(id) || element('kbd', '', pressedKeys);
  cap.id = id;
  cap.textContent = code === 'Space' ? t('spaceKey') : keySymbols[key] || key;
  cap.classList.remove('released');
}
pressedKeys.onanimationend = (e) => {
  if (e.target.classList.contains('released')) e.target.remove();
};
const steerKeys = new Map([['KeyA', -1], ['ArrowLeft', -1], ['KeyD', 1], ['ArrowRight', 1]]);
const keys = new Set(),
  steerTaps = new Set(),
  sticks = { x: 0, z: 0 },
  stick = $('stick');
let drag = null,
  yaw = 0,
  // What the simulation took of it on its last tick.
  turned = 0,
  trigger = 0,
  // Ticks left of a tap on the jump key. A room reads the input at its own pace.
  spring = 0,
  // A blow asked for, 1 for the hand and 2 for the foot, and the ticks it waits for its turn.
  blow = 0,
  blowLeft = 0,
  tap;
function release() {
  sticks.x = sticks.z = 0;
  stick.firstElementChild.style.transform = '';
}
function resetKeys() {
  keys.clear();
  if (pressedKeys.childElementCount) pressedKeys.replaceChildren();
  steerTaps.clear();
  trigger = 0;
  windowTrigger = false;
  spring = blow = 0;
  tap = null;
  drag = null;
  yaw = turned = 0;
  release();
}
let focused = -Infinity;
addEventListener('focus', () => (focused = performance.now()));
addEventListener('blur', () => {
  resetKeys();
  // On the way to another window, which would start from here.
  save();
});
document.addEventListener('visibilitychange', () => {
  resetKeys();
  if (document.hidden) save();
});
document.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  const select = e.target.closest('label')?.querySelector('select[data-shortcut]:enabled');
  if (!select) return;
  e.preventDefault();
  resetKeys();
  showChoices(select, t);
});
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  if (e.key === 'Escape' && !e.defaultPrevented && modal.open && !$('back').hidden && !$('choices')?.open) {
    e.preventDefault();
    if (!e.repeat) $('back').click();
    return;
  }
  if (e.target.matches('input:not([type=checkbox],[type=range]),select,textarea,[contenteditable]')) return;
  const key = keyName(e);
  const picker = $('choices');
  if (picker?.open) {
    if (!e.repeat && activate(picker, key, t)) e.preventDefault();
    return;
  }
  if (key === '?') {
    e.preventDefault();
    if (e.repeat) return;
    if (modal.open && !$('duo-help').hidden) return duoHelp();
    if (modal.open && refreshMap) return $('map-help').click();
    modal.open ? close() : help();
    return;
  }
  if (modal.open) {
    // The key that opened the details of the car or of the place closes them too.
    if (key === '/' && ($('car-info') || $('place-info'))) {
      e.preventDefault();
      if (!e.repeat) close();
      return;
    }
    // So does the key of the newspaper.
    if (key === '-' && content.querySelector('.news-paper')) {
      e.preventDefault();
      if (!e.repeat) close();
      return;
    }
    if (key === 'Enter' && e.target.matches('button')) return;
    if (content.querySelector('.lift-panel')?.digit(key)) return e.preventDefault();
    if (!e.repeat && activate(modal, key, t)) e.preventDefault();
    return;
  }
  const lens = lensOn();
  if (lens) {
    if (lens.key(e, key)) keys.add(e.code);
    return;
  }
  if (piano.on && piano.key(e)) return;
  if (key === ']') {
    e.preventDefault();
    if (!e.repeat) watchRecent();
    return;
  }
  if (key === ';') {
    e.preventDefault();
    if (!e.repeat) duoMenu();
    return;
  }
  if (key === '[') {
    e.preventDefault();
    if (!e.repeat) takePhoto();
    return;
  }
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  // While the stations are open, 0 to 3 choose one instead of a gear.
  if (!stations.hidden && (key === 'Escape' || /^[0-4]$/.test(key))) {
    e.preventDefault();
    if (e.repeat) return;
    if (key === 'Escape' || key === '4') openRadio(false);
    else activate(stations, key, t);
    return;
  }
  if (
    pilot.active && !((atSill() || cam.ride) && !/^Key[WASD]$/.test(e.code)) &&
    [
      'KeyW',
      'KeyS',
      'KeyX',
      'KeyA',
      'KeyD',
      'KeyE',
      'Space',
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
    ].includes(e.code)
  )
    pilot.cancel('manual');
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code.startsWith('Shift')) lean(true);
  if (settings.showKeys) showKey(e.code, key);
  // A quick correction can start and end between two 30 Hz physics ticks.
  if (steerKeys.has(e.code) && !p.drone) {
    const car = driver(w, p);
    if (steeringSpeed(car) || (settings.steering === arcadeSteering && car && gearLimits(car))) {
      steerTaps.delete(e.code);
      steerTaps.add(e.code);
    }
  }
  if (key === 'Enter' && e.target.matches('button')) return;
  if (e.code === 'Space' && disengageFlight()) return;
  if (e.code === 'Space' && poised()) pull();
  else if (e.code === 'Space') spring = 3;
  if (!$('care').hidden && /^[123]$/.test(key)) return $('care').children[key - 1].click();
  if (key === 'F') use();
  else if (key === 'G') $('passenger').click();
  else if (key === 'H' && cam.ride) $('holster').click();
  else if (key === 'H' && driver(w, p)?.mods?.nitro) act('boost');
  else if (key === 'H' && p.drone) act('recall');
  else if (key === 'V') change('sound');
  else if (key === '0' && equipment(w, p)) act(equipment(w, p));
  else if (key === '1' || key === '2') switchGear(key === '2');
  else if (activate(document.body, key, t)) {
    e.preventDefault();
    if ($('choices')?.open) resetKeys();
  } else if (gestureKeys[key] && bag.hidden && canGesture(w, p)) act(gestureKeys[key]);
  else if ((key === 'Q' || key === 'E') && bag.hidden && hit(key === 'Q' ? 1 : 2)) return;
  // After every menu that uses the same letter.
  else if (key === 'N') faceRoad();
  else if (key === 'Escape') bag.hidden ? $('menu').click() : $('backpack').click();
});
addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (settings.showKeys) $('pressed-' + e.code)?.classList.add('released');
});
for (const control of $('care').children) control.onclick = () => act('care' + control.dataset.care);
// Photo mode reads the same keys and stick, and drags the view by itself.
const flying = () => ({
  go: held('KeyW') - held('KeyS') - sticks.z,
  side: held('KeyD') - held('KeyA') + sticks.x,
  lift: held('KeyE') - held('KeyQ'),
  run: held('ShiftLeft') || held('ShiftRight'),
  turn: held('ArrowRight') - held('ArrowLeft'),
  tilt: held('ArrowDown') - held('ArrowUp'),
});
function taken() {
  guide.event('photoSaved');
  speak.event('photoSaved');
  if (settings.sound) audio.effect('camera');
}
const photo = photoMode({ $, city, t, notice, reset: resetKeys, controls: flying, taken });
// `scene` is a moment of a replay, which already stands still.
function takePhoto(scene) {
  if (scene) return photo.open(scene);
  if (photo.on || recovering(w, p) || p.fall) return;
  photo.open({ w, p, cam, time: performance.now() / 1000, shared: !!room });
}
replay = replayMode({ $, city, t, notice, reset: resetKeys, controls: flying, takePhoto, save: saveReplay, list: replayMenu });
replay.translate();
// What just happened, from a few seconds before the end.
function watchRecent() {
  if (photo.on) return;
  recorder.cut();
  if (!recorder.reels.length) return replayMenu();
  if (modal.open) close();
  replay.open([...recorder.reels], { start: -20 * rate }, cam);
}
const megabytes = (bytes) => Math.max(0.1, bytes / 1e6).toLocaleString(lang, { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + ' MB';
const moment = (when) => new Date(when).toLocaleString(lang, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
function replayName(value, label, done) {
  const form = element('form');
  form.className = 'replay-name';
  const name = element('input', '', form);
  Object.assign(name, { value, maxLength: 60, required: true, autocomplete: 'off' });
  name.setAttribute('aria-label', t('replayName'));
  const confirm = element('button', label, form);
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!name.value.trim()) return name.focus();
    confirm.disabled = true;
    try {
      await done(name.value.trim());
    } catch (error) {
      console.warn(error);
      close();
      notice(t('replayFull'));
    }
  };
  name.select();
}
function saveReplay(cut) {
  replay.pause();
  dialog('replaySave');
  element('p', t('replaySaveInfo').replace('{n}', clock(cut.to - cut.from)));
  replayName('Replay ' + moment(Date.now()), t('replaySave'), async (name) => {
    // Only the reels the piece goes through.
    let from = cut.from, to = cut.to, reels = [...cut.reels];
    while (reels.length > 1 && reels[0].ticks <= from) {
      from -= reels[0].ticks;
      to -= reels.shift().ticks;
    }
    while (reels.length > 1 && reels.reduce((sum, r) => sum + r.ticks, 0) - reels.at(-1).ticks >= to) reels.pop();
    await replays.save({ name, from, to, reels: anonymous(reels) });
    close();
    notice(t('replaySaved'));
  });
}
async function replayMenu() {
  replay.pause();
  dialog('replayList');
  recorder.cut();
  const recorded = recorder.ticks;
  if (recorded) button(t('replayRecent') + ' · ' + clock(recorded), watchRecent);
  else element('p', t(settings.replay ? 'replayEmpty' : 'replayStopped'));
  recordingRow();
  const file = element('input');
  Object.assign(file, { type: 'file', accept: '.json,application/json', hidden: true, id: 'replay-file' });
  file.onchange = async () => {
    const [chosen] = file.files;
    if (!chosen) return;
    try {
      if (chosen.size > largest) throw Error('size');
      const data = fromFile(await chosen.text());
      await replays.save({ ...data, name: data.name || chosen.name.replace(/\.json$/i, '').slice(0, 60) });
      notice(t('replayImported'));
      if (modal.open && file.isConnected) replayMenu();
    } catch (error) {
      console.warn(error);
      if (!file.isConnected) return;
      problem.textContent = t(error?.name === 'QuotaExceededError' ? 'replayFull' : 'replayInvalid');
      file.value = '';
    }
  };
  button(t('replayImport'), () => file.click(), content, 'I');
  const problem = element('p');
  problem.setAttribute('role', 'alert');
  element('b', t('replaySavedList'));
  const list = element('div');
  let saved = [];
  try {
    saved = await replays.list();
  } catch {
    return element('p', t('lost'), list);
  }
  if (!list.isConnected) return;
  if (!saved.length) element('p', t('replayNone'), list);
  list.style.cssText = 'display:grid;gap:8px';
  for (const entry of saved) {
    const row = element('div', '', list);
    row.className = 'replay-row';
    const watch = button('', async () => {
      const tape = await replays.load(entry.id).catch(() => null);
      if (!tape || !row.isConnected) return notice(t('replayBroken'));
      close();
      replay.open(tape.reels, tape, cam);
    }, row);
    element('strong', entry.name, watch);
    element('small', moment(entry.when) + ' · ' + clock(entry.ticks) + ' · ' + megabytes(entry.size), watch);
    const small = (key, run) => {
      const b = element('button', t(key), row);
      b.onclick = run;
      return b;
    };
    small('replayRename', () => {
      dialog('replayRename');
      replayName(entry.name, t('replaySave'), async (name) => {
        await replays.rename(entry, name);
        replayMenu();
      });
    });
    small('replayExport', async () => {
      const tape = await replays.load(entry.id).catch(() => null);
      if (!tape) return notice(t('replayBroken'));
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([toFile({ ...tape, name: entry.name, when: entry.when })], { type: 'application/json' }));
      link.download = 'hydratation-city-' + (entry.name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'replay') + '.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 20000);
    });
    // A deleted replay can't be recovered, so the button asks once more.
    const remove = small('replayDelete', async () => {
      if (!remove.classList.contains('danger')) {
        remove.classList.add('danger');
        remove.textContent = t('replayDeleteSure');
        remove.onblur = () => {
          remove.classList.remove('danger');
          remove.textContent = t('replayDelete');
        };
        return remove.focus();
      }
      remove.onblur = null;
      await replays.remove(entry.id).catch(() => notice(t('lost')));
      if (modal.open && row.isConnected) replayMenu();
    });
  }
}
city.tabIndex = -1;
const lensOn = () => (photo.on ? photo : replay.on ? replay : pool?.on ? pool : null);
city.ondblclick = () => (lensOn() ? lensOn().face() : faceRoad());
city.onwheel = (e) => {
  if (!lensOn()) {
    // One weapon further for every notch, however fine the wheel reports.
    if (!mouse.on || e.timeStamp - wheeled < 180 || Math.abs(e.deltaY) < 2) return;
    wheeled = e.timeStamp;
    return changeGun(Math.sign(e.deltaY));
  }
  e.preventDefault();
  lensOn().zoomBy(-Math.sign(e.deltaY) * Math.min(6, Math.abs(e.deltaY) * 0.08));
};
let wheeled = 0, closer = false; // the right button is down
let lastSill;
// The mouse and the finger turn the view the same way, in radians.
function look(dx, dy) {
  if (atSill()) {
    const most = cam.wheel ? steepest : 1.2;
    cam.yaw += dx;
    if (cam.steady !== undefined) cam.steady += dx;
    cam.pitch = clamp(cam.pitch - dy, -most, most);
    return;
  }
  if (p.boat || p.rescue || carried(w, p) || aboard(w, p) || posing(w, p) || kneeling(p) || cam.out?.waiting || (occupiedCar(w, p) && !p.drone))
    cam.yaw += dx;
  else yaw += dx;
  cam.pitch = poised() ? clamp(cam.pitch - dy, -maxPitch, maxPitch) : clamp(cam.pitch - dy, -1, 1);
}
// How much finer the aim is through the sight. On the lanes of a shooting club, the
// further the target the finer.
function fineness() {
  if (!cam.zoom || !(p.weapon || cam.gunner)) return 1;
  const spot = p.weapon && laneAt(p);
  return (!cam.gunner && p.weapon === 'sniper' ? 0.2 : 0.5) * (spot ? clamp(25 / spot.lane.at, 0.3, 1) : 1);
}
const aiming = () =>
  !!settings.mouseAim && !document.hidden && !modal.open && !$('choices')?.open && !lensOn() && !recovering(w, p) &&
  (atSill() || (!!p.weapon && !p.fall && !p.drone && !occupiedCar(w, p) && !aboard(w, p)));
const mouse = mouseAim(city, {
  wanted: aiming,
  look(x, y) {
    const speed = perPixel * settings.aimSpeed * fineness();
    look(x * speed, y * speed * (settings.invertAim ? -1 : 1));
  },
  release() {
    keys.delete('Trigger');
    if (closer) aim((closer = false));
    lean();
  },
});
const showRounds = roundsPanel($('ammo'), t), showFuel = fuelGauge($('fuel'), t), watchFuel = lowFuel((text) => notice(text, 5000));
// Without act(), which would level the aim.
function quietly(key) {
  if (room) return act(key);
  const result = command(w, p, key);
  if (result === 'noRounds') notice(t(result));
  return result;
}
function changeGun(by) {
  if (cam.wheel) {
    const next = nextWeapon(wheelChoices(p), wheelGun(p), by);
    if (next) quietly('window-' + next);
    return;
  }
  if (cam.gunner) {
    const { item, shared } = windowWeapon(p), next = nextWeapon(windowChoices(p), shared ? 'shared' : item, by);
    if (next) quietly('window-' + next);
    return;
  }
  if (trainingOf(w, p)) return;
  const next = nextWeapon(gunsOf(p), p.weapon, by);
  if (!next) return;
  cam.zoom = false;
  quietly('draw-' + next);
}
$('reload').onclick = () => quietly(cam.wheel ? 'reloadWheel' : 'reload');
$('ammo').onclick = () => changeGun(1);
city.onpointerdown = (e) => {
  if (mouse.on) return;
  // The first click brings the mouse into the game and does not shoot.
  if (e.pointerType === 'mouse' && mouse.waits) return void mouse.capture();
  city.setPointerCapture(e.pointerId);
  if (lensOn()) return lensOn().touch(e);
  drag = e.pointerId;
  // With empty hands a click hits. The one that brings the window back does not.
  if ((p.weapon || cam.gunner || (performance.now() - focused > 300 && !radioShut && fights())) && e.pointerType === 'mouse' && e.button === 0)
    tap = { x: e.clientX, y: e.clientY };
};
city.onpointermove = (e) => {
  if (mouse.on) return mouse.move(e);
  if (lensOn()) return lensOn().drag(e);
  if (e.pointerId !== drag || cam.parking) return;
  if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 4) tap = null;
  if (p.drone && cam.flight) {
    yaw += e.movementX * 0.004;
    cam.flight.pitch = clamp(cam.flight.pitch - e.movementY * 0.005, -1.56, 1.5);
    return;
  }
  const speed = 0.004 * fineness() * (p.weapon || atSill() ? settings.aimSpeed : 1);
  look(e.movementX * speed, e.movementY * speed * (settings.invertAim && (p.weapon || atSill()) ? -1 : 1));
};
city.onpointerup = (e) => {
  if (!tap || e.pointerId !== drag) return;
  if (!p.weapon && !atSill()) hit(1);
  else if (canShoot()) pull();
};
// The right button aims while it is held, and the left one still fires.
city.oncontextmenu = (e) => {
  if (p.weapon || cam.gunner || windowCar()) e.preventDefault();
};
city.onmousedown = (e) => {
  if (windowCar()) {
    if (e.button === 2) {
      closer = true;
      lean(true);
    } else if (e.button === 0 && cam.wheel) {
      pull();
      keys.add('Trigger');
    }
    return;
  }
  if ((!p.weapon && !cam.gunner) || lensOn()) return;
  if (e.button === 2) aim((closer = true));
  else if (e.button === 0 && (mouse.on || e.buttons & 2) && canShoot()) {
    pull();
    keys.add('Trigger');
  }
};
city.onmouseup = (e) => {
  if (e.button === 0) keys.delete('Trigger');
  if (e.button === 2 && (p.weapon || cam.gunner)) aim((closer = false));
  else if (e.button === 2 && closer) {
    closer = false;
    drag = null;
  }
  lean();
};
city.onlostpointercapture = (e) => {
  photo.lift(e);
  replay.lift(e);
  drag = null;
  tap = null;
  keys.delete('Trigger');
};
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId);
  stick.onpointermove(e);
};
stick.onpointermove = (e) => {
  if (!stick.hasPointerCapture(e.pointerId)) return;
  let r = stick.getBoundingClientRect();
  sticks.x = clamp((e.clientX - r.left - 53) / 40, -1, 1);
  sticks.z = clamp((e.clientY - r.top - 53) / 40, -1, 1);
  stick.firstElementChild.style.transform = 'translate(' + sticks.x * 36 + 'px,' + sticks.z * 36 + 'px)';
};
stick.onlostpointercapture = release;
// A brief tap can start and end between two simulation ticks.
function disengageFlight() {
  const flight = aboard(w, p);
  if (flight?.autopilot && flight.airborne && flight.renter === p.id) {
    act('ap-off');
    return true;
  }
}
for (let el of document.querySelectorAll('[data-key]')) {
  el.onpointerdown = (e) => {
    if (el.id === 'fire') {
      if (!canShoot()) return;
      pull();
    }
    else if (el.dataset.key === 'Space') spring = 3;
    if (el.id === 'airBrake' && disengageFlight()) return;
    el.setPointerCapture(e.pointerId);
    keys.add(el.dataset.key);
  };
  el.onlostpointercapture = () => keys.delete(el.dataset.key);
}
const held = (k) => +keys.has(k);
const leaps = () =>
  !poised() && !p.drone && !p.boat && !p.rescue && !p.rest && canLeap(w, p) && !occupiedCar(w, p) && !aboard(w, p) && !carried(w, p);
// Where the arm out of the window of the driver points, in the world, so that the
// aim stays on the target while the car turns.
function sillInput(car) {
  const speed = 0.045;
  cam.steady ??= car.a + cam.yaw;
  look((held('ArrowRight') - held('ArrowLeft')) * speed, (held('ArrowDown') - held('ArrowUp')) * speed * 0.5);
  cam.yaw = cam.steady - car.a;
  const out = { window: 1, at: Math.atan2(Math.sin(cam.steady), Math.cos(cam.steady)) / Math.PI, tilt: cam.pitch / steepest };
  if (trigger > 0 || held('Trigger') || held('Space')) out.shoot = 1;
  // Somebody on the other seat is not shot across.
  if (guide.tutor?.car === car.id) out.beside = 1;
  return out;
}
function input() {
  if (lensOn()) {
    // A room goes on. Whoever takes a picture or watches a replay stands still, or brakes.
    const car = driver(w, p);
    const rest = { yaw: 0, go: 0, side: 0, turn: 0, lift: 0, brake: car && !pilot.active ? 1 : 0 };
    if (p.weapon && !car) {
      rest.lift = cam.pitch / maxPitch;
      if (cam.zoom) rest.aim = 1;
    }
    return recovering(w, p) ? {} : pilot.controls(w, car, rest, dt);
  }
  if (recovering(w, p)) {
    resetKeys();
    pilot.cancel();
    lane.release();
    return {};
  }
  let side = held('KeyD') - held('KeyA'),
    car = driver(w, p);
  if (cam.ride && !cam.gunner && pilot.companion) {
    // On the seat beside Noa the arrows look around.
    cam.yaw += (held('ArrowRight') - held('ArrowLeft') + sticks.x) * 0.061;
    cam.pitch = clamp(cam.pitch + (held('ArrowUp') - held('ArrowDown') - sticks.z) * 0.03, -1, 1);
    windowTrigger = false;
    steerTaps.clear();
    trigger = spring = yaw = 0;
    lane.release();
    return pilot.controls(w, car, {}, dt);
  }
  if (cam.gunner && pilot.companion) {
    const speed = cam.zoom ? 0.022 : 0.061;
    cam.yaw += (held('ArrowRight') - held('ArrowLeft') + sticks.x) * speed;
    cam.pitch = clamp(cam.pitch + (held('ArrowUp') - held('ArrowDown') - sticks.z) * speed * 0.55, -1.2, 1.2);
    windowTrigger = !!(trigger || held('Trigger') || held('Space'));
    trigger = 0;
    // While the player aims or shoots, the view stays on the target even if the car
    // turns. Otherwise it goes along with the car.
    if (windowTrigger || cam.zoom) cam.heldUntil = w.tick + 40;
    if (w.tick < cam.heldUntil) cam.steady ??= car.a + cam.yaw;
    else delete cam.steady;
    if (cam.steady !== undefined) cam.yaw = cam.steady - car.a;
    steerTaps.clear();
    spring = yaw = 0;
    lane.release();
    return pilot.controls(w, car, {}, dt);
  }
  // Out of the window the arrows aim, and only the letters drive.
  const arrow = (code) => (cam.wheel ? 0 : held(code));
  const forward = held('KeyW') || arrow('ArrowUp');
  const back = held('KeyS') || arrow('ArrowDown');
  const motor = car && gearLimits(car);
  const reverse = back || (motor ? held('KeyX') : 0);
  const speed = p.drone ? 0 : steeringSpeed(car);
  const arcade = motor && !p.drone && !sticks.x && settings.steering === arcadeSteering;
  let turn;
  if (arcade) {
    // Sets preserve press order. Honour the newest tap even if released
    // between ticks, then fall back to the most recently held direction.
    turn = 0;
    for (const code of steerTaps.size ? steerTaps : keys) if (!cam.wheel || !code.startsWith('Arrow')) turn = steerKeys.get(code) ?? turn;
  } else if (speed) {
    const steer = (key) => (keys.has(key) || steerTaps.has(key)) && !(cam.wheel && key.startsWith('Arrow'));
    const right = steer('KeyD') || steer('ArrowRight');
    const left = steer('KeyA') || steer('ArrowLeft');
    turn = right - left + stickTurn(sticks.x, speed);
  } else {
    turn = held('ArrowRight') - held('ArrowLeft') + (car || p.boat || aboard(w, p) ? side : 0) + sticks.x;
  }
  steerTaps.clear();
  const handbrake = cam.wheel ? 0 : held('Space');
  const driving = car && isCar(car) && !p.drone;
  let lift = driving ? held('KeyE') * Math.sign(car.slideSide || turn || 1) : held('KeyE') - held('KeyQ');
  if (motor && reverse) lift = 0;
  if (motor && handbrake && !reverse) {
    const residual = driving && arcade ? 0 : car.steer;
    lift = Math.sign(car.slideSide || turn || residual || 0);
  }
  let a = {
    yaw,
    go: forward - reverse - sticks.z,
    side,
    turn,
    lift,
    brake: handbrake || (motor && forward ? reverse : 0),
    run: held('ShiftLeft') || held('ShiftRight') || sticks.z < -0.8,
  };
  if (driving && !isTesla(car) && held('KeyQ')) a.rev = 1;
  if (motor && !p.drone && !sticks.x) a.steering = settings.steering;
  if (p.weapon && !car && !p.drone && !aboard(w, p)) {
    // A board or skates brake with the same key when they can't jump.
    const shoots = trigger > 0 || held('Trigger') || (handbrake && poised());
    a.brake = shoots ? -1 : equipment(w, p) ? handbrake : 0;
    a.lift = cam.pitch / maxPitch;
    if (cam.zoom) a.aim = 1;
  }
  // On foot, on a board and on inline skates the same key jumps.
  if (leaps()) {
    a.jump = +(handbrake || spring > 0);
    a.brake = Math.min(0, a.brake);
  }
  if (!car && (blowLeft > 0 || keys.has('KeyX')) && fights()) {
    if (blowLeft > 0) a.hit = blow;
    if (keys.has('KeyX')) a.guard = 1;
  }
  blowLeft = Math.max(0, blowLeft - 1);
  const shot = car && cam.wheel ? sillInput(car) : null;
  spring = Math.max(0, spring - 1);
  trigger = Math.max(0, trigger - 1);
  turned = yaw;
  yaw = 0;
  if (settings.laneAssist && driving && !pilot.active) return Object.assign(lane.controls(w, car, a, dt), shot);
  lane.release();
  return Object.assign(pilot.controls(w, car, a, dt), shot);
}
// Use the room socket so this measures a full round trip, independently
// of the simulation tick rate. Colyseus supports one outstanding ping.
let ping;
function updateLatency() {
  const label = $('latency');
  if (!room || !cam.motion || !settings.fps) {
    ping = null;
    label.textContent = '';
    return;
  }
  const now = performance.now();
  if (ping && now - ping.sent < (ping.pending ? 4000 : 1000)) return;
  if (!ping || now - ping.sent >= 4000) label.textContent = '— ms';
  const sample = { sent: now, pending: true };
  ping = sample;
  room.ping((ms) => {
    if (ping !== sample) return;
    sample.pending = false;
    label.textContent = ms + ' ms';
  });
}

function ticketStatus(craft) {
  const wait = craft.ticket.departAt - w.tick;
  if (wait > 0) return t('airWaiting') + ' · ' + Math.ceil(wait * dt) + ' s';
  if (craft.landed) return t(craft.autopilot ? 'airBraking' : 'airTaxi');
  if (craft.autopilot?.final) return t('airLanding');
  return t(craft.airborne ? 'airPassenger' : 'takeoff');
}

const playRadio = radio();
let onAir = { title: '' }, station;
let knownSites = 0,
  lastWorld;
let lastMissionResult, lastHeist, ticketDestination, pierWarned;
// Some names end with the colour, which another coat of paint makes wrong.
const modelName = ({ type, bodyColor }) => {
  const name = t(type === 'car' ? 'sedan' : type === 'taxi' ? 'cab' : type);
  return bodyColor == null || bodyColor === neighborhoodModels[type]?.color ? name : name.replace(/( · |・)[^ ·・]+$/, '');
};
const namedModel = (type) => premiumModels[type] || neighborhoodModels[type] || sportsPaints[type];
function hud(vehicle) {
  if (cam.parking) guide.event('parking');
  if (pilot.active && !pilot.companion) guide.event('pilot');
  if (replay.on) guide.event('replayed');
  guide.update(w, p, !!room);
  $('tutor-menu')?.classList.toggle('playing', pair.active || orders.active);
  if (modal.open && $('mission-board')) {
    const board = $('mission-board');
    if (board.dataset.job !== (p.job?.id || '')) missionMenu();
    else refreshMissions(board);
  }
  $('missions').classList.toggle('equipped', !!p.job?.mission);
  refreshTablet();
  if (p.missionResult && w.tick - p.missionResult.at < 90 && lastMissionResult !== p.missionResult.at) {
    lastMissionResult = p.missionResult.at;
    const { reward } = p.missionResult;
    const { medic, done } = p.missionResult;
    if (medic === 'shiftOver') notice(t(medic) + ' · ' + t('medicCalls') + ' ' + done + ' · ' + missionPay(reward));
    else if (medic) notice(t(medic) + (reward ? ' · +' + missionPay(reward) : ''));
    else notice(reward ? t('missionDone') + ' · +' + missionPay(reward) : t('missionFailed'));
  }
  // The money of an armoured truck, robbed without the mission.
  if (p.heist?.reward && w.tick - p.heist.at < 90 && lastHeist !== p.heist.at) {
    lastHeist = p.heist.at;
    notice(t('heistDone') + ' · +' + missionPay(p.heist.reward), 6000);
  }
  if (modal.open && refreshMap) refreshMap(w, p);
  if (modal.open && $('environment-settings')) $('environment-settings').hidden = !w.soloControls;
  if (modal.open && $('environment') && !w.soloControls) {
    close();
    notice(t('soloOnly'));
  }
  if (!pilot.active && pin?.ramps?.some((r) => r.id === p.floor) && dist(p, pin) > 13) {
    notice(accessName(pin, t));
    pin = null;
  }
  const gear = equipment(w, p);
  $('backpack').classList.toggle('equipped', !!gear || !!p.weapon);
  $('backpack').lastElementChild.textContent = t(p.weapon || gear || 'backpack');
  city.parentElement.classList.toggle('skating', !!gear);
  $('skate-modes').hidden = !gear || snowGear(gear);
  if (gear) {
    $('skate-normal').setAttribute('aria-pressed', String(!p.skateFast));
    $('skate-fast').setAttribute('aria-pressed', String(!!p.skateFast));
  }
  const craft = aboard(w, p);
  if (ticketDestination && !craft && nearOffice(p)?.id === ticketDestination) {
    cam.yaw = cam.pitch = 0;
    notice(t('airArrived') + ' · ' + ticketDestination.toUpperCase());
  }
  ticketDestination = craft?.ticket?.to;
  const riding = craft ? craft.renter !== p.id : vehicle?.passenger === p.id;
  if (
    pin &&
    !pin.ramps &&
    ((!vehicle && pin.place && (resortNear(p, 0)?.name === pin.place || (pin.place === pier.name && pierNear(p)))) || dist(p, pin) <
      (pin.place === 'skiStation'
        ? 12
        : vehicle || ['busStop', 'airfield', 'carRental'].includes(pin.place) || clubs.some((c) => c.name === pin.place) || resorts.some((r) => r.name === pin.place) || pin.place?.startsWith('lake') || pin.place === pier.name
          ? 4
          : 1)) &&
    (!pin.savedName || Math.abs(p.y - pin.y) < 2)
  )
    pin = null;
  // A room whose server is older than the pier has nothing but water here.
  const oldPier = !!room && !w.funRides && pierNear(p, 30);
  if (oldPier && !pierWarned) notice(t('pierUpdate'));
  pierWarned = oldPier;
  let [d, k] = goal(),
    c = riding ? null : vehicle,
    a = action(w, p);
  // Rooms keep running during a visit. A business payout can make the
  // draft affordable, or an arrest can move the player out of the shop.
  if (room && cam.appearancePreview && modal.open && cam.appearancePreview.place !== 'character') {
    if (a !== cam.appearancePreview.place && cam.appearancePreview.place !== 'outfits') close();
    else if (cam.appearancePreview.cash !== p.cash) cam.appearancePreview.refresh();
  }
  // The mark of a car with a GPS goes where the car goes.
  const followed = pin?.tracked && p.gps?.[pin.tracked];
  if (followed) for (const key of ['x', 'z', 'floor']) pin[key] = followed[key];
  const atBar = a === 'bar' || a === 'barMenu';
  const closed = !craft && !p.drone && !p.fall && !dealerOpen(w.hour) && (atDealer(p) ? 'dealer' : inAgency(p) ? 'agency' : inBank(p) ? 'bankOffice' : w.market && usedShopAt(p) && 'used');
  const target = (a === 'steal' || a === 'enter') && nearest(w, p);
  const model =
    target && (target.exhibit || namedModel(target.type) || (p.job?.mission && target.id === p.job.car))
      ? modelName(target)
      : '';
  const offered = a === 'usedCars' && usedCarAt(w, p);
  $('use').classList.toggle(
    'long-action',
    !!model || atBar || !!offered || ['enterBuilding', 'takeBoard', 'stealBoard', 'removePack', 'wearPack', 'fridge', 'jumpOff', 'drinkBeer', 'climbUp', 'climbDown', 'slideDown', 'liftUp', 'liftDown', 'funRide', 'snack'].includes(a),
  );
  const detail =
    a === 'enterBuilding' ? hotelName(entranceAt(p)) ?? brands[entranceAt(p)?.brand] : a === 'bus'
      ? nextStop(nearbyBus(w, p)).number
      : a === 'handoff'
        ? '$ ' + p.offer.price
        : a === 'funRide'
          ? t('ride_' + rideAt(p)) + ' · $' + rides[rideAt(p)].price
        : a === 'usedCars'
          ? offered && modelName(offered) + ' · $' + offered.sale.price.toLocaleString(document.documentElement.lang)
        : a === 'snack'
          ? t('stall_' + stallAt(p).kind) + ' · $' + snackPrice
        : atBar
          ? barAt(p)?.name
          : model;
  const label = (a === 'refuel' || a === 'noFuel') && isTesla(vehicle) ? (a === 'refuel' ? 'charge' : 'noCharge')
    : (a === 'climbUp' || a === 'climbDown') && dist(p, prison) < 65 ? (a === 'climbUp' ? 'towerUp' : 'towerDown')
    : a === 'climbUp' && dist(p, tower) < 9 && p.y > 75 ? 'mastUp'
    : a === 'climbDown' && dist(p, tower) < 9 && p.y > 75 ? 'mastDown'
    : (a === 'openDoor' || a === 'closeDoor') && cellAt(p) >= 0 ? a === 'openDoor' ? 'cellOpen' : 'cellClose'
      : a === 'park' && garage(p).stall !== 'garage' ? 'parkHome' : bathKey(a);
  $('use').textContent = a ? 'F · ' + t(label) + (detail ? ' · ' + detail : '') : '';
  const secondary = secondaryAction(vehicle);
  $('passenger').textContent = secondary ? 'G · ' + t(secondary) : '';
  updatePanels(vehicle ?? null, a, secondary ?? null);
  $('pad').hidden = !!carried(w, p) || !!elevatorRide(w, p) || riding || recovering(w, p);
  $('reverse').hidden = !c || !gearLimits(c);
  $('reverse').title = t('reverse');
  const patient = p.activity?.patient;
  $('care').hidden = !choosing(p, vehicle);
  if (!$('care').hidden)
    treatments.forEach((kind, i) => ($('care').children[i].disabled = patient.given.includes(kind)));
  const status = [];
  const eventLabel = activityText(w, p, t);
  if (eventLabel) status.push(eventLabel);
  if (p.haul) status.push('$ ' + p.haul.value.toLocaleString(document.documentElement.lang) + ' · ' + t('haulHeld'));
  if (onAir.title) status.push(t('fm' + station) + ' · ' + onAir.title);
  if (w.tick - p.cupResult?.at < 150)
    status.push(t('cup') + ' · ' + (p.cupResult.ticks / 30).toFixed(2) + 's · +$1200');
  if ((p.found?.length || 0) > knownSites && lastWorld === me) notice(t('found') + ' · ' + t(p.found.at(-1)));
  knownSites = p.found?.length || 0;
  lastWorld = me;

  if (p.damage) status.push(t('health') + ' · ' + Math.ceil((1 - p.damage) * 100) + '%');
  if (craft?.ticket) {
    const { from, to } = craft.ticket;
    status.push(ticketStatus(craft) + ' · ' + from.toUpperCase() + ' → ' + to.toUpperCase());
  } else if (craft) {
    const spec = aircraftTypes[craft.type];
    if (craft.autopilot?.home) {
      const stage = craft.landed ? 'airBraking' : craft.autopilot.final ? 'airLanding' : 'airReturning';
      status.push('AP · ' + t(stage) + ' · ' + craft.field.toUpperCase());
    } else if (craft.autopilot) {
      const { altitude, airspeed } = craft.autopilot;
      status.push((craft.airborne ? 'AP' : t('airArmed')) + ' · ' + altitude + ' m · ' + airspeed + ' km/h');
      if (altitude + height(craft.x, craft.z) > flightCeiling)
        status.push(t('airCeiling') + ' · ' + flightCeiling + ' m');
    }
    const heading = ((Math.round((craft.a * 180) / Math.PI + 90) % 360) + 360) % 360;
    const speed = Math.ceil(spec.rotate * 3.6);
    if (craft.airborne) {
      status.push(
        (craft.v < spec.stall ? t('stall') : t('approachSpeed') + ' · ' + speed + ' km/h') +
          ' · ' +
          craft.vy.toFixed(1) +
          ' m/s',
      );
      const bearing = Math.atan2(d.z - craft.z, d.x - craft.x) - craft.a;
      const correction = Math.round((Math.atan2(Math.sin(bearing), Math.cos(bearing)) * 180) / Math.PI);
      status.push(
        '↑ ' +
          String(heading).padStart(3, '0') +
          '° · ' +
          (correction < 0 ? '↶ ' : '↷ ') +
          Math.abs(correction) +
          '°',
      );
    } else if (!riding && !craft.landed) status.push(t('takeoff') + ' · W + E · ' + speed + ' km/h');
  }
  if (isTruck(vehicle)) {
    const key = vehicle.ramp
      ? vehicle.ramp.unload
        ? 'unloadingCar'
        : 'loadingCar'
      : vehicle.cargo
        ? 'loadedCar'
        : vehicle.type;
    status.push(
      t(key) +
        (p.job?.car === vehicle.id && Object.hasOwn(truckingPay, p.job.kind) ? ' · $' + p.job.reward : ''),
    );
  }
  const visitedRoom = visit(p.floor);
  if (visitedRoom) {
    const { a, level } = visitedRoom;
    const name = placeName({ room: visitedRoom, a, b: a.b }, p, t);
    const ride = elevatorRide(w, p) && rideState(elevatorRide(w, p), w.tick);
    const floorLabel = ride ? t('elevator') + ' ' + (ride.way < 0 ? '▼ ' : '▲ ') + (ride.floor + 1) + '/' + a.levels : onFlight(visitedRoom, p) ? t('stairs') + ' ' + (level + 1) + ' ↔ ' + (level + 2) :
      (level + 1) + '/' + a.levels;
    const suite = !ride && suiteOf(p), here = local(a, p.x, p.z), flat = !ride && unitAt(visitedRoom.units, here.x, here.z)?.number;
    status.push(name + (a.levels > 1 ? ' · ' + floorLabel : '') + (suite ? ' · ' + t('stayRoom') + ' ' + suite.suite.number + (w.hotel ? ' · ' + t('suite_' + statusOf(w, p, suite.id)) : '') : '') + (flat ? ' · ' + t('aptNumber').replace('#', flat) : ''));
    if (p.stay && a.b.resort && a.b.resort === resortOf(p.stay) && suite?.id !== p.stay.id) status.push(t('stayYours') + ' ' + ownRoom(p, t) + ' · ' + nightsLeft(p.stay.nights, t));
  }
  if (!vehicle && !p.drone && p.floor === 'G') {
    if (inMall(p) && !elevatorRide(w, p)) status.push(t('skyMall'));
    else if (inLookout(p)) status.push(t('belvedere') + ' · ' + Math.round(p.y) + ' m');
    else if (dist(p, tower) < tip.r && p.y > tip.y - 0.5) status.push(t('skyTip') + ' · ' + Math.round(p.y) + ' m');
  }
  const house = !visitedRoom && isIndoors(p) && houseAt(p.x, p.z, 0, 2);
  if (house && house.lot === p.lot && pin?.place === 'home') pin = null;
  if (house) status.push(t(house.mansion?.name ?? houseKey(house, p)) + ' · ' + t(roomName(p, house)));
  const owned = !craft && homeAt(p);
  if (owned && pin?.estate === owned) pin = null;
  const rental = owned && deedOf(p, owned), offer = !craft && !vehicle && !owned && offerAt(w, p);
  // On the landing of a small block: which of the two doors it is
  const mine = visitedRoom?.home === 'flats' && visitedRoom.units.find((o) => o.own), numbered = mine ? ' · ' + t('aptNumber').replace('#', mine.number) : '';
  if (offer) status.push(t('estateForSale') + ' · ' + homeName(offer.id, t) + numbered + ' · ' + money(offer.price));
  if (mine && !owned && holds(p, `a${visitedRoom.a.id}.${visitedRoom.level}`)) status.push(t(p.lease?.id === `a${visitedRoom.a.id}.${visitedRoom.level}` ? 'estateLeased' : 'estateOwned') + numbered);
  if (owned && owned !== 'home') status.push(tenanted(rental) ? letTo(rental.let.who, t) : t(owned === p.primary ? 'home' : p.lease?.id === owned ? 'estateLeased' : 'estateOwned'));
  if (closed && !vehicle && !a)
    status.push(t(closed === 'used' ? 'usedClosed' : closed === 'agency' ? 'agencyClosed' : closed === 'bankOffice' ? 'bankClosed' : w.cars.some((o) => o.exhibit) ? 'nightDealer' : 'dealerClosed'));
  if (vehicle && atDealer(p) && !p.drone) status.push(t('dealerExit'));
  if (c && w.market && dealerOpen(w.hour) && !p.drone && usedShopAt(c)) status.push(t('serviceHint'));
  if (vehicle?.sinking) status.push(t('rescue'));
  if (w.transit && !craft && !vehicle && !a && !p.drone && p.floor === 'G') {
    const stop = busStops.find((s) => dist(s.sign, p) < 6);
    if (stop) {
      let distance = Infinity;
      for (const bus of w.cars)
        if (bus.type === 'bus' && bus.ai && !bus.passenger && lines[bus.line].number === stop.number)
          distance = Math.min(distance, stopDistance(bus, stop));
      status.push(
        t('busLine') +
          ' ' +
          stop.number +
          (stop.number === shuttle.number ? ' · ' + shuttle.hours : '') +
          (isFinite(distance) ? ' · ' + t('nextBus') + ' · ' + Math.ceil(distance) + ' m' : ''),
      );
    }
  }
  if (vehicle?.type === 'bus') {
    status.push(
      t(riding ? 'busPassenger' : 'busDriver') + ' · ' + t('busLine') + ' ' + nextStop(vehicle).number,
    );
  } else if (riding && !craft) {
    const chauffeur = vehicle.ai ? 'NPC' : w.players[vehicle.driver]?.name || t('waitingDriver');
    status.push(t('riding') + ' · ' + chauffeur);
  }
  if (vehicle?.stopRequested)
    status.push(t(riding && vehicle.type === 'bus' ? 'busRequested' : 'stopRequested'));
  else if (c?.passenger) status.push(t('riding') + ' · ' + (w.players[c.passenger]?.name || ''));
  const assisted = hasPilot(c) && !c.wreck;
  if (pilotCar !== c?.id) {
    if (pilotCar) {
      pilot.quick = false;
      pilot.cancel();
    }
    pilotCar = c?.id;
  }
  $('parking').hidden = !canUseParking(c);
  $('parking').setAttribute('aria-pressed', String(!!cam.parking));
  $('fly').hidden =
    !!p.boat ||
    !!craft ||
    !!pendingFlight(w, p) ||
    !!vehicle ||
    recovering(w, p) ||
    a === 'barMenu' ||
    a === 'barber' ||
    a === 'clothingStore' ||
    a === 'agency' ||
    a === 'bankOffice' ||
    a === 'lawyer' ||
    !!house ||
    !!p.boardChase;
  $('pilot').hidden = !assisted && !canSetFlight(craft);
  $('pilot').title = $('pilot').lastElementChild.textContent = t(
    craft ? 'airPilot' : pilot.active ? 'takeWheel' : 'pilot',
  );
  $('pilot').setAttribute('aria-pressed', String(craft ? !!craft.autopilot : pilot.active));
  $('pilot').classList.toggle('airborne', !!craft);
  $('lane').hidden = !c || !isCar(c) || !!c.wreck;
  laneButton();
  updateRadio(vehicle ?? null);
  $('goal').classList.toggle('air-hold', !!craft?.autopilot);
  if (assisted && pilot.quick) status.push('Hacked Bad Boy');
  // The name of the car is a button of its own, which opens its details.
  const badge = $('car-name'), named = hasInfo(vehicle) && !p.rescue && !p.hospitalUntil;
  badge.hidden = !named;
  if (named) {
    const name = modelName({ ...vehicle, type: bodyType(vehicle) });
    if (badge.lastElementChild.textContent !== name) {
      badge.lastElementChild.textContent = name;
      badge.setAttribute('aria-label', name + ' · ' + t('carInfo'));
    }
    badge.title = t('carInfo');
  }
  if (c?.mods?.nitro) {
    const active = c.nitroUntil > w.tick;
    const seconds = Math.ceil(((active ? c.nitroUntil : c.nitroReady) - w.tick) * dt);
    status.push(t('nitro') + ' ' + (seconds > 0 ? (active ? '⚡ ' : '↻ ') + seconds + ' s' : cam.ride ? '✓' : '· H'));
  }
  if (c?.lap && onTrack(c)) {
    const time = (ticks) => (ticks * dt).toFixed(2) + ' s';
    status.push(t('lap') + ' ' + time(w.tick - c.lap.start));
    if (c.bestLap)
      status.push(t('lastLap') + ' ' + time(c.lastLap) + ' · ' + t('bestLap') + ' ' + time(c.bestLap));
  }
  $('goal').classList.toggle('wrong-way', pilot.wrongWay);
  if (pilot.wrongWay) status.push(t('wrongWay'));
  const ride = liftRide(w, p), turn = funTurn(w, p);
  if (ride) status.push(t('takeLift') + ' · ' + Math.ceil(lifts[ride.index].length - ride.s) + ' m');
  else if (turn) status.push(t('ride_' + turn.kind) + ' · ' + (turn.wait ? t('rideStarts') + ' ' : '') + Math.ceil(rideWait(w, turn) * dt) + ' s');
  else if (pilot.aimless) status.push(t('duoDriving') + ' · ' + (pilot.parking ? t('duoParking') + ' ' + Math.round(pilot.remaining) + ' m' : t('duoLosing')));
  else if (pilot.active) status.push(t(!cam.ride ? 'pilot' : pilot.brisk && !pilot.fleeing ? 'duoRushing' : 'duoDriving') + ' · ' + Math.round(pilot.remaining) + ' m');
  else if (k === 'nextStop')
    status.push(
      t(k) + ' · ' + t(d.name) + ' · ' + Math.round(vehicle.ai ? stopDistance(vehicle) : dist(p, d)) + ' m',
    );
  else if (k === 'buyer' && inYard(p)) {
    if (room && !w.cityLife) status.push(t('yardUpdate'));
    else if (a !== 'handoff') status.push(t('parkOffer'));
  } else if (d)
    status.push(
      (d.savedName || (d.ramps ? accessName(d, t) : t(k))) +
        (d.task ? ' · ' + d.name : '') +
        (d.bay ? ' · ' + d.bay : '') +
        (d.branch?.startsWith('central-')
          ? ' · Central · ' + t(d.branch.slice(-2).toUpperCase())
          : d.branch || d.place === 'airfield'
            ? ' · ' + (d.branch || d.field).toUpperCase()
            : '') +
        (d.yard || (d.name && (k === 'deliverLoad' || k === 'towPickup')) ? ' · ' + d.name : '') +
        '   ·   ' +
        Math.round(dist(p, d)) +
        ' m',
    );
  const chase = p.pursuit;
  const custody = p.arrest?.stage, arrested = p.arrest && !custody && w.tick - p.arrest.at < 150;
  $('goal').classList.toggle('pursuit', !!chase || !!arrested || !!custody);
  if (chase) {
    const units = chase.active, there = units - (chase.coming || 0);
    // Between two crews nobody is around: the moment to run.
    const line = chase.traffic
      ? [t('trafficPolice'), ...Object.entries(chase.fines).map(([kind, { kmh, limit }]) => t('traffic_' + kind) + (kmh ? ` ${kmh} / ${limit} km/h` : '')), '$' + dueFor(chase)]
      : [t('wanted'), units ? units + ' ' + t(units === 1 ? 'patrol' : 'patrols') : t('calling')];
    if (chase.coming) line.push((there ? '+' + chase.coming + ' ' : '') + t('arrival') + ' ' + chase.eta + ' s');
    if (chase.left < forceSize && !chase.traffic) line.push(t('copsLeft') + ' ' + chase.left + ' / ' + forceSize);
    status.push(line.join(' · '));
    if (chase.traffic) status.unshift(t(Math.abs(p.v) < 2 ? 'trafficWait' : 'trafficStop'));
    else if (chase.held) status.unshift((chase.order ? t('surrender') + ' · ' : '') + t('arrestIn') + ' ' + Math.ceil((arrestTicks - chase.held) * dt) + ' s');
    if (there && chase.nearest != null) status.push(t('escape') + ' · ' + chase.nearest + ' / ' + chase.limit + ' m');
    if (w.tick - chase.fatalAt < 90) status.push(t('fatal'));
    if (p.weapon && w.people.some((n) => n.duty === p.id && n.weapon)) status.unshift(t('dropGun'));
    else if (p.fall && !p.fall.fatal && chase.order) status.unshift(t('grounded'));
    else if (chase.order && !chase.held && !p.grip && w.people.some((n) => n.duty === p.id && !n.fall)) {
      // Standing still ends it. The time only runs while they move.
      const moving = w.tick - chase.movedAt < 15, left = Math.ceil(Math.max(0, orderTicks - (chase.defied ?? 0)) * dt);
      if (!moving) status.unshift(t('surrender'));
      else status.unshift(t({ stop: 'orderStop', grab: 'orderGrab', tackle: 'orderTackle', fire: 'orderFire' }[chase.order]) + (chase.order === 'stop' ? ' · ' + left + ' s' : ''));
    }
  } else if (custody) {
    status.length = 0;
    status.push(t({ floor: 'grounded', hands: 'handsUp', cuff: 'cuffing', drive: 'toStation' }[custody] ?? 'toPatrol'));
  } else if (arrested) {
    status.unshift(t('arrested'));
  } else if (p.wanted) status.push(t('wanted') + ' ' + Math.ceil(p.wanted));
  else if (p.inquiry) {
    status.push(t(p.inquiry.there ? 'inquiryThere' : 'inquiryCalled') + ' · ' + t('inquiryUnknown'));
    if (p.weapon) status.push(t('inquiryHide'));
  } else if (w.tick - p.clearedAt < 180) status.push(t('inquiryOver'));
  else if (w.tick - p.sweptAt < 300) status.push(t('swept'));
  else if (w.tick - p.escapedAt < 90) status.push(t('escaped'));
  $('goal').classList.toggle('board-chase', !!p.boardChase);
  if (p.boardChase) {
    const meters = Math.min(escapeMeters, Math.floor(dist(p, p.boardChase)));
    status.unshift(t('boardEscape') + ' · ' + meters + ' / ' + escapeMeters + ' m');
  } else if (w.tick - p.boardResult?.at < 105) status.unshift(t(p.boardResult.key));
  if (!vehicle && !p.drone && ['skate', 'roller'].includes(equipment(w, p)) && stuck(p)) status.unshift(t(equipment(w, p) === 'skate' ? 'sandBoard' : 'sandSkates'));
  if (vehicle?.driver === p.id && sandUnder(vehicle) && sandGrade(vehicle).top < 90) status.unshift(t('sandCar'));
  if (w.tick - p.trespassAt < 150) status.unshift(t('policeCalled'));
  if (p.pursuit && w.tick - p.spottedAt < 120) status.unshift(t('inquirySpotted'));
  if (w.tick - p.calledAt < 150) status.unshift(t('witnessCalled'));
  else if (w.tick - p.brawledAt < 1500 && !p.pursuit && w.people?.some((n) => n.phoning !== undefined && dist(n, p) < 60)) status.unshift(t('callingPolice'));
  if (p.fall?.out) status.unshift(t('fainted') + ' · ' + Math.max(0, Math.ceil((p.fall.tick + p.fall.out - w.tick) * dt)) + ' s');
  if (w.tick - p.stayOver?.at < 240) status.unshift(t(p.stayOver.key));
  if (w.tick - p.estateNote?.at < 300) status.unshift(estateNotice(p.estateNote, t));
  if (w.tick - p.fuelNote?.at < 240) status.unshift(t(p.fuelNote.key));
  if (c?.help) status.unshift(rescueText(w, c, t));
  watchFuel(w, c, t);
  if (w.tick - p.investNote?.at < 240) status.unshift(investNotice(p.investNote, t));
  if (w.tick - p.towed?.at < 270) status.unshift(t(p.towed.type) + ' · ' + t('carAtWorkshop'));
  if (p.fall?.fatal)
    status.push(
      t('respawning') + ' · ' + Math.max(0, Math.ceil((respawnTicks - w.tick + p.fall.tick) * dt)) + ' s',
    );
  const remaining = p.hospitalUntil ? Math.max(0, (p.hospitalUntil - w.tick) * dt) : 0;
  const airCrash = p.airCrash + respawnTicks === p.hospitalUntil;
  $('hospital').hidden = !!p.rescue || !p.hospitalUntil || (!airCrash && remaining > 3);
  const unit = p.rescue && w.ambulances?.find((u) => u.id === p.rescue);
  city.classList.toggle('transfer-cut', (unit?.cut != null && Math.abs(w.tick - unit.cut) <= 13) || custodyCut(w, p));
  if (p.rescue) {
    const countdown = unit?.end > w.tick ? ' · ' + Math.ceil((unit.end - w.tick) * dt) + ' s' : '';
    $('goal').textContent = '✚ ' + t(unit?.phase || 'respond') + countdown;
  } else if (p.hospitalUntil) {
    $('treatment').textContent = t('treatment') + ' · ' + Math.ceil(remaining) + ' s';
    $('goal').textContent = t(airCrash ? 'airCrash' : 'wreck');
  } else {
    if (w.tick - p.dischargedAt < 120) {
      if (p.towedAt === p.dischargedAt) status.unshift(t('carTowed'));
      status.unshift(t('awake'));
    }
    // The button in the bar tells the key and that she is there.
    if (pair.active) status.push(t(cam.gunner ? 'duoShooting' : cam.ride ? 'duoSeated' : 'duoCovering') +
      (cam.ride && !cam.gunner && !pilot.fleeing ? ' · ' + t(pair.brisk ? 'duoCalmKey' : 'duoFasterKey') : ''));
    $('goal').textContent = status.join('\n');
  }
  // Indoors the text in the corner opens the details of the place, as the name of a car does.
  const inside = (!!visitedRoom || !!house) && !p.rescue && !p.hospitalUntil && !p.drone;
  if ($('goal').classList.toggle('place', inside)) {
    $('goal').dataset.shortcut = '/';
    $('goal').setAttribute('role', 'button');
    $('goal').title = t('placeInfo');
  } else if ($('goal').dataset.shortcut) {
    delete $('goal').dataset.shortcut;
    $('goal').removeAttribute('role');
    $('goal').removeAttribute('title');
  }
  // Offered until the player opens it once. It stays in Actions afterwards.
  $('create').hidden = !!settings.characterSeen || !!room || !w.characters || !firstVisit(p) ||
    !!vehicle || !!craft || !!p.drone || !!$('goal').textContent;
  const cabin = !cam.parking && !!seated(vehicle);
  const flying = p.drone || craft;
  $('flight').hidden = !flying;
  $('flight').title = t(craft ? 'airControls' : 'flight');
  $('flight').setAttribute('aria-label', $('flight').title);
  $('flight').querySelector('.flight-modes').hidden = !!craft;
  $('airBrake').hidden = !craft || riding;
  $('airBrake').textContent = t(craft?.airborne && craft.autopilot ? 'airOff' : 'airBrake');
  $('ascend').hidden = $('descend').hidden = !!craft && riding;
  city.parentElement.classList.toggle('flying', !!flying);
  if (flying) {
    const d = flying;
    $('precision').setAttribute('aria-pressed', String(!d.fast));
    $('cruise').setAttribute('aria-pressed', String(!!d.fast));
    $('altitude').textContent = '↥ ' + Math.round(d.y - height(d.x, d.z)) + ' m';
    $('airspeed').textContent = Math.round(Math.abs(d.v || 0) * 3.6) + ' km/h';
  }
  const driving = c && isCar(c) && !p.drone;
  const revButton = document.querySelector('#touch [data-key="KeyQ"]');
  revButton.hidden = driving && isTesla(c);
  revButton.textContent = driving ? 'RPM' : '−';
  document.querySelector('#touch [data-key="KeyE"]').textContent = driving ? '↷' : '＋';
  const jumpButton = document.querySelector('#touch [data-key="Space"]'), jumps = leaps();
  jumpButton.classList.toggle('jump', jumps);
  jumpButton.textContent = jumps ? '⤒' : '⬛';
  if (jumps) jumpButton.setAttribute('aria-label', t('jump'));
  else jumpButton.removeAttribute('aria-label');
  city.parentElement.classList.toggle('driving', cabin || !!cam.parking);
  city.parentElement.classList.toggle('parking', !!cam.parking);
  const centreDisplay = cabin && (isModel3(vehicle.type) || vehicle.type === 'modely');
  city.parentElement.classList.toggle('centre-display', centreDisplay);
  // In portrait the centre display is outside the driver's field of view.
  const dashboardSpeed = cabin && !isHeavy(vehicle) && (!centreDisplay || city.width > 1.22 * city.height);
  const drive = driving && !isHeavy(c) ? axleLayout(c).drive : '';
  $('speed').classList.toggle('axles', !!drive);
  $('speed').textContent = craft
    ? ''
    : gear
      ? (p.v * 3.6).toLocaleString(document.documentElement.lang, { maximumFractionDigits: 1 }) + ' km/h'
      : riding
        ? Math.round(Math.abs(vehicle.v) * 3.6) + ' km/h'
        : c
          ? (dashboardSpeed ? '' : Math.round((c.wreck?.v ? Math.hypot(...c.wreck.v) : Math.abs(c.v)) * 3.6) + ' km/h   ·   ') +
            (gearLimits(c) ? gearText(selectedGear(c)) + '   ·   ' : '') +
            (drive ? drive + '   ·   ' : '') +
            Math.round(100 - c.damage * 100) +
            '%'
          : '';
  $('time').disabled = !w.soloControls;
  const observer = p.drone || p;
  const precipitation = snowCover(observer.x, observer.z) > 0.5 ? '❄ ' : '☂ ';
  const sky = w.rain > 0.3 ? precipitation : w.hour < 6 || w.hour > 18 ? '☾ ' : '☀ ';
  $('time').textContent = (w.hourPaused ? 'Ⅱ ' : sky) + clockText(w.hour);
  $('cash').textContent = '$ ' + p.cash;
  $('cash').classList.toggle('debt', p.cash < 0);
  $('fps').textContent = settings.fps ? Math.round(cam.fps) + ' FPS' : '';
  updateLatency();
  $('chat').hidden = !room;
  $('fly').title = $('fly').lastElementChild.textContent = t(p.drone ? 'recall' : 'drone');
}

// A reconnection token belongs to this tab, never to the portable identity
// or a saved game. The SDK rotates it after each successful reconnect.
const roomKey = 'vc.hydratationCity.room.v1';
function rememberRoom(r) {
  if (room !== r) return;
  try {
    if (r) sessionStorage.setItem(roomKey, JSON.stringify({ token: r.reconnectionToken, seq }));
    else sessionStorage.removeItem(roomKey);
  } catch {
    // Storage can be disabled. Joining a room should still work.
  }
}
function previousRoom() {
  try {
    if (performance.getEntriesByType('navigation')[0]?.type !== 'reload') {
      rememberRoom(null);
      return;
    }
    const saved = JSON.parse(sessionStorage.getItem(roomKey));
    if (typeof saved?.token === 'string' && saved.token.includes(':')) return saved;
  } catch {
    rememberRoom(null);
  }
}
const connectTimeout = 5000;
const stateTimeout = 8000;

function soloMode(r, disconnected = false) {
  if (r !== room) return;
  r.reconnection.enabled = false;
  pilot.cancel();
  pilot.quick = false;
  room = null;
  cam.parking = cam.motion = cam.previous = null;
  updateLatency();
  rememberRoom(null);
  w = solo;
  p = w.players.local;
  me = 'local';
  pending = [];
  pin = null;
  entries = [];
  muted.clear();
  $('feed').textContent = '';
  resetKeys();
  close();
  if (disconnected) notice(t('standalone'));
  if (sole.lost) elsewhere();
}
async function roomClient() {
  if (!window.Colyseus)
    await new Promise((ok, fail) => {
      let s = element('script', '', document.head);
      s.onload = ok;
      s.onerror = fail;
      s.src = '/sdk.js';
    });
  return new Colyseus.Client(location.origin);
}
function connectionError(err) {
  if (err.code === 409 || err.message === 'busy') return 'alreadyOnline';
  if (err.message === 'password') return 'wrongPassword';
  if (err.code === 522 || err.message === 'closed') return 'roomUnavailable';
  return 'fail';
}
// Joining can stall in the SDK, the identity challenge or the socket handshake.
// A delayed response must never switch a player back out of the solo world.
async function joinWithin(start, active = () => true) {
  let timeout;
  let expired = false;
  const deadline = new Promise((_, reject) => {
    timeout = setTimeout(() => {
      expired = true;
      reject(Error('timeout'));
    }, connectTimeout);
  });
  const ready = () => !expired && active() && !room;
  try {
    const joined = start(ready).then((r) => {
      if (ready()) attachRoom(r);
      else r.leave();
    });
    await Promise.race([joined, deadline]);
  } finally {
    clearTimeout(timeout);
  }
}
async function roomList() {
  const res = await fetch('/api/rooms', { cache: 'no-store', signal: AbortSignal.timeout(connectTimeout) });
  if (!res.ok) throw Error('unavailable');
  const list = await res.json();
  if (!Array.isArray(list)) throw Error('unavailable');
  return list;
}
async function connect(info, name, pass, ready) {
  const client = await roomClient();
  if (!ready()) throw Error('cancelled');
  const auth = await credentials(info.id);
  if (!ready()) throw Error('cancelled');
  return client.joinById(info.id, { pass, name, version: VERSION, ...auth });
}
async function resumeRoom(saved, ready) {
  const client = await roomClient();
  let r;
  try {
    if (!ready()) throw Error('cancelled');
    r = await client.reconnect(saved.token);
  } catch (err) {
    // 524 means that the server no longer holds the seat. Reauthenticate
    // only the original room and only with a persistent browser identity.
    if (err.code !== 524 || !crypto.subtle || !settings.nick) throw err;
    const id = saved.token.split(':')[0];
    const rooms = await roomList();
    const info = rooms.find((entry) => entry.id === id && entry.open);
    if (!info || info.locked || info.count >= info.cap) throw err;
    return connect(info, settings.nick, '', ready);
  }
  if (ready() && Number.isSafeInteger(saved.seq)) seq = Math.max(seq, saved.seq);
  return r;
}
function attachRoom(r) {
  pair.stop();
  orders.stop();
  drill = null;
  guide.resume();
  save();
  pilot.cancel();
  pilot.quick = false;
  room = r;
  lastState = performance.now();
  cam.parking = cam.motion = cam.previous = null;
  rememberRoom(r);
  pending = [];
  pin = null;
  close();
  let arrivals = 0;
  r.onMessage('state', (data) => {
    if (r !== room) return;
    if (cam.motion && data.w.tick < w.tick) return;
    seq = Math.max(seq, data.seq);
    me = data.id;
    let old = w;
    w = data.w;
    w.people ??= old.people;
    if (w.gone) {
      let cars = new Map(old.cars.map((c) => [c.id, c]));
      for (let id of w.gone) cars.delete(id);
      for (let c of w.cars) cars.set(c.id, c);
      w.cars = [...cars.values()];
    }
    p = w.players[me];
    // The recording follows the server too, so everybody is on the same step.
    record();
    // Capture the authoritative samples before replaying our unacknowledged inputs.
    cam.motion ??= createRoomMotion(dt);
    cam.motion.receive(w);
    cam.previous = null;
    pending = pending.filter((a) => a.seq > data.seq).slice(-8);
    for (let a of pending) {
      cam.previous = poseSample(p.drone || aboard(w, p) || occupiedCar(w, p) || p);
      move(w, p, a);
    }
    lastState = performance.now();
    // Someone new to this room arrives as their solo character. A haircut
    // already bought in the room stays.
    const own = solo.players.local?.hair;
    if (w.characters && firstVisit(p) && own?.me && arrivals++ % 40 === 0 && arrivals < 200)
      act(lookOrder(own, hairOrder(p.hair) === hairOrder(hairSettings()) && (!!w.elevators || hairStyles.indexOf(own.style) < 12)));
  });
  r.onMessage('result', (key) => {
    if (r === room) after(key);
  });
  r.onMessage('chat', (m) => {
    if (r !== room || muted.has(m.who)) return;
    entries.push(m);
    entries = entries.slice(-6);
    $('feed').textContent = entries.slice(-3).map(line).join('\n');
  });
  r.reconnection.minUptime = 0;
  r.reconnection.maxRetries = 5;
  r.onDrop(() => {
    if (r !== room) return;
    cam.motion = cam.previous = null;
    updateLatency();
    pilot.cancel();
    pending = [];
    resetKeys();
    notice(t('reconnect'));
  });
  // Colyseus publishes the replacement token just after this callback.
  r.onReconnect(() =>
    queueMicrotask(() => {
      if (r === room) rememberRoom(r);
      else r.leave();
    }),
  );
  r.onLeave(() => soloMode(r, true));
}
function line(m) {
  return (
    new Date(m.time).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' }) +
    ' ' +
    m.name +
    ' · ' +
    m.text
  );
}
function chat() {
  dialog('chat');
  for (let m of entries)
    button(line(m) + ' · ' + t('mute'), () => {
      muted.add(m.who);
      entries = entries.filter((e) => e.who !== m.who);
      $('feed').textContent = entries.slice(-3).map(line).join('\n');
      chat();
    });
  let field = element('input');
  field.maxLength = 200;
  const submit = () => {
    room?.send('chat', field.value);
    guide.event('chat');
    close();
  };
  field.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      e.stopPropagation();
      submit();
    }
  };
  button(t('send'), submit, content, 'Enter');
  field.focus();
}
$('chat').onclick = chat;
function field(k, type = 'text') {
  let input = element('input');
  input.type = type;
  input.placeholder = t(k);
  input.autocomplete = 'off';
  return input;
}
$('lan').onclick = async () => {
  dialog('rooms');
  if (room) {
    button(t('leave'), () => {
      let r = room;
      soloMode(r);
      r.leave();
    });
    return;
  }
  const loading = element('p', t('loading'));
  try {
    const list = await roomList();
    if (!modal.open || !loading.isConnected) return;
    loading.remove();
    let name = field('nickname'),
      pass = field('password', 'password');
    name.value = settings.nick || '';
    name.maxLength = 22;
    const error = element('div');
    error.setAttribute('role', 'alert');
    error.hidden = true;
    for (let r of list.filter((v) => v.open)) {
      let btn = button(
        (r.locked ? '🔒 ' : '') +
          r.name +
          ' · ' +
          r.count +
          '/' +
          r.cap +
          (r.count >= r.cap ? ' ' + t('full') : ''),
        async () => {
          if (!name.value.trim()) {
            name.focus();
            return;
          }
          const available = [...content.querySelectorAll('button:enabled')];
          for (const b of available) b.disabled = true;
          error.hidden = true;
          settings.nick = name.value;
          localStorage.setItem(pref, JSON.stringify(settings));
          try {
            await joinWithin(
              (ready) => connect(r, settings.nick, pass.value, ready),
              () => modal.open && btn.isConnected,
            );
          } catch (err) {
            if (!modal.open || !btn.isConnected) return;
            if (connectionError(err) === 'fail') {
              close();
              notice(t('standalone'));
              return;
            }
            for (const b of available) b.disabled = false;
            error.hidden = false;
            error.textContent = t(connectionError(err));
          }
        },
      );
      btn.disabled = r.count >= r.cap;
    }
    if (crypto.subtle) {
      element('b', t('identity'));
      element('p', t('keyInfo'));
      let phrase = field('pass', 'password'),
        file = field('import', 'file');
      button(t('export'), async ({ currentTarget }) => {
        try {
          let a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([await exportKey(phrase.value)]));
          a.download = 'city.hcity';
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        } catch {
          phrase.focus();
          currentTarget.lastChild.textContent = t('fail');
        }
      });
      button(t('import'), async ({ currentTarget }) => {
        try {
          await importKey(await file.files[0].text(), phrase.value);
          close();
          notice(t('ok'));
        } catch {
          currentTarget.lastChild.textContent = t('fail');
        }
      });
    } else element('p', t('temporary'));
  } catch {
    if (!modal.open || !loading.isConnected) return;
    close();
    notice(t('standalone'));
  }
};
const audio = sound();
// One line for whoever is talking and one for the host of the radio.
const speak = voices({
  settings, t,
  language: () => lang,
  write(channel, who, text) {
    const row = $('subtitle').querySelector(`[data-from="${channel}"]`);
    row.hidden = !text;
    row.replaceChildren();
    if (who) element('b', who, row);
    row.append(text);
  },
});
const welcome = createWelcome({
  dialog, element, button, modal, t, cam, guide, title: $('title'),
  getLang: () => lang,
  setLang(code) {
    $('lang-switcher').value = code;
    $('lang-switcher').dispatchEvent(new Event('change', { bubbles: true }));
  },
  wear: (look) => act(lookOrder(look)),
  customize(look, next) {
    appearanceMenu('character', look);
    modal.addEventListener('close', () => {
      // Closing without a choice keeps the character of the first question.
      if (firstVisit(p)) act(lookOrder(look));
      next();
    }, { once: true });
  },
  done() {
    settings.welcomed = true;
    localStorage.setItem(pref, JSON.stringify(settings));
  },
});
const showCarInfo = createCarInfo({ dialog, element, button, close, t, modelName });
$('car-name').onclick = () => {
  const c = occupiedCar(w, p);
  if (hasInfo(c)) showCarInfo(w, p, c);
};
const showPlaceInfo = createPlaceInfo({ dialog, element, button, close, t, letTo });
$('goal').onclick = () => {
  if ($('goal').classList.contains('place') && placeOf(p)) showPlaceInfo(w, p);
};
const presentBill = createBill({ dialog, element, button, modal, t, pay: () => act('payBill') });
const archive = newsArchive();
newspaper = createNewspaper({ $, dialog, element, modal, content, t, modelName, archive, getLang: () => lang });
newspaper.label();
const report = reporter((...facts) => {
  archive.note(...facts);
  newspaper.refresh();
});
const patience = 8000; // ms for the residents once the city itself is ready
async function launch() {
  prefetch('people.glb', loading.people);
  let news;
  // A page that the browser prepares in advance is not open yet.
  if (document.prerendering)
    await new Promise((ok) => document.addEventListener('prerenderingchange', ok, { once: true }));
  sole.claim();
  await restore().catch(() => (news = 'lost'));
  if (settings.welcomed === false) localStorage.setItem(pref, JSON.stringify(settings));
  save();
  const saved = previousRoom();
  const view = import('./view.js');
  if (saved) {
    $('lan').disabled = true;
    loading.say(t('reconnect'));
    try {
      await joinWithin((ready) => resumeRoom(saved, ready));
    } catch {
      rememberRoom(null);
      news = 'standalone';
    } finally {
      $('lan').disabled = false;
    }
  }
  const { createView } = await view;
  await loading.stage('build');
  const draw = createView(city, settings);
  gauge = draw.gauge;
  // What was recorded before a reload comes first.
  if (settings.replay)
    recentReels.all().then((reels) => {
      recorder.reels.unshift(...reels.filter((r) => !recorder.reels.some((o) => o.key === r.key)));
      recorder.trim();
    }, () => {});
  const loader = waiting($('waiting'), t);
  let opening = true,
    last = performance.now(),
    lastHud = 0,
    lastParking = null,
    lastRadar = 0,
    lastHeading,
    acc = 0,
    stamp = last,
    count = 0;
  function frame(now) {
    // The test draws the city itself, and its pictures do not count as slow frames.
    if (testing) {
      last = stamp = now;
      count = 0;
      return requestAnimationFrame(frame);
    }
    let delta = Math.min(0.12, (now - last) / 1000);
    last = now;
    count++;
    if (now - stamp > 500) {
      cam.fps = (count * 1000) / (now - stamp);
      count = 0;
      stamp = now;
    }
    // Also recover from a half-open socket that never sends an onLeave event.
    if (room && now - lastState > stateTimeout) {
      const stale = room;
      soloMode(stale, true);
      stale.leave(false);
    }
    const paused = opening || (!room && sole.lost) || (!room && (loader.busy || modal.open || lensOn() || $('choices')?.open));
    if (!paused) {
      acc += delta;
      while (acc >= dt) {
        cam.previous = poseSample(p.drone || aboard(w, p) || occupiedCar(w, p) || p);
        if (pair.active) pair.check(w, p, withPartner());
        let a = input();
        if (!room) {
          const before = p.floor;
          if (drill?.kind === 'fight') a = { hit: a.hit, guard: a.guard };
          step(w, { local: a });
          if (pair.active) pair.tick(w, p, withPartner(), windowTrigger);
          windowTrigger = false;
          if (drill && !drill.over && drill.result()) {
            finishDrill();
            break;
          }
          // Checkpoint the landing before a reload can interrupt pagehide.
          const changedLevel = p.floor !== before && (isIndoors(p) || before === 'H0');
          if (
            changedLevel ||
            w.tick % 150 === 0 ||
            p.boardResult?.at === w.tick ||
            p.missionResult?.at === w.tick ||
            p.arrest?.at === w.tick ||
            w.ambulances?.some((a) => a.at === w.tick) ||
            p.hospitalUntil === w.tick + respawnTicks ||
            p.dischargedAt === w.tick
          )
            save();
        } else if (me !== 'local' && now - lastState < 1000) {
          a.seq = ++seq;
          room.send('input', a);
          pending.push(a);
          move(w, p, a);
        }
        // Closer on an upright phone, which shows little to the sides.
        guide.tutor.narrow = city.clientWidth < city.clientHeight;
        if (!photo.on) {
          if (orders.active && !withPartner()) orders.stop();
          if (!orders.driving) guide.tick(w, p, dt, p.a + cam.yaw + Math.PI * (cam.out?.front || 0));
          if (!room) orders.tick(w, p);
        }
        // Last, with whoever goes along already on this same step.
        if (!room) record();
        acc -= dt;
      }
    }
    if (recovering(w, p)) {
      cam.yaw = cam.pitch = 0;
      cam.first = cam.cinema = false;
    }
    cam.out = wayOut(
      cam.out ?? {}, w, p,
      cam.first || cam.cinema || !!p.weapon || !!p.drone || !!p.fall || !!p.boat || !!p.rescue || !!p.hospitalUntil || posing(w, p) || kneeling(p) ||
        !!carried(w, p) || !!aboard(w, p) || !!occupiedCar(w, p) || isIndoors(p),
      delta,
    );
    checkCabin();
    if (p.drone) cam.flight ??= { first: false, pitch: levelPitch };
    else cam.flight = null;
    const vehicle = occupiedCar(w, p);
    if (cam.parking && (cam.parking !== vehicle?.id || !canUseParking(vehicle))) cam.parking = null;
    if (!opening && (now - lastHud > 110 || cam.parking !== lastParking)) {
      hud(vehicle);
      // What happens in an exercise stays there.
      if (!drill) report(w, p, vehicle, !!room);
      if (!modal.open && !lensOn() && !$('choices')?.open && !recovering(w, p)) presentBill(w, p);
      lastParking = cam.parking;
      lastHud = now;
    }
    // Follow turns at the simulation rate without refreshing the entire HUD.
    const focus = p.drone || p;
    if (now - lastRadar > (focus.a === lastHeading ? 110 : 30)) {
      cam.pilotRoute = pilot.route;
      chart(radar, 0.78, focus, w, p, goal()[0], t, false, cam.pilotRoute, {
        satellite: settings.satellite,
        byStreets: settings.byStreets,
        mate: partnerAt(),
        onRoute: path => showDirections(vehicle?.driver === p.id && !p.drone ? path : null, vehicle?.a),
      });
      lastRadar = now;
      lastHeading = focus.a;
    }
    lean();
    // Told the first times that somebody sits down at the wheel with a weapon.
    const sill = windowCar();
    if (sill?.id !== lastSill) {
      lastSill = sill?.id;
      if (sill && !opening && (settings.wheelTips ?? 0) < 3) {
        settings.wheelTips = (settings.wheelTips ?? 0) + 1;
        localStorage.setItem(pref, JSON.stringify(settings));
        notice(t('wheelTip'), 6000);
      }
    }
    if (cam.level) {
      // The arm is in again.
      const ease = Math.exp(-delta * 5);
      cam.pitch *= ease;
      if (seated(vehicle)) cam.yaw = Math.atan2(Math.sin(cam.yaw), Math.cos(cam.yaw)) * ease;
      if (!vehicle || drag !== null || Math.abs(cam.pitch) + (seated(vehicle) ? Math.abs(cam.yaw) : 0) < 0.004) cam.level = false;
    }
    if (!atSill() && drag === null && !cam.parking && !seated(vehicle) && !posing(w, p) && !kneeling(p) && !cam.out.waiting) cam.yaw = Math.atan2(Math.sin(cam.yaw), Math.cos(cam.yaw)) * Math.exp(-delta * 2.5);
    cam.fraction = paused ? 1 : acc / dt;
    // The aim answers with the frame, not with the next tick of the simulation.
    cam.lead = !room && !paused && p.weapon && !vehicle ? yaw + turned * (1 - cam.fraction) : 0;
    mouse.check();
    cam.motion?.frame(w.tick, pending.length, cam.fraction, delta);
    card(w, lensOn() || vehicle ? null : p, document.documentElement.lang);
    const armed = atSill() ||
      !!p.weapon && !p.fall && !recovering(w, p) && !p.drone && !vehicle && !aboard(w, p);
    $('combat').hidden = $('reticle').hidden = !armed;
    showFight(w, p, !lensOn() && !vehicle && !p.drone && !p.rescue && !p.hospitalUntil && !recovering(w, p));
    // A hit by somebody else flashes. Weak from many of them, a trace stays.
    const struck = w.tick - p.hitAt, faint = p.damage > 0.6 ? 0.3 : 0;
    const red = String(p.fall || p.rescue ? 0 : struck >= 0 && struck < 22 ? Math.max(faint, (p.dazeAt === p.hitAt ? 0.5 : 1) * (1 - struck / 22)).toFixed(2) : faint);
    if ($('struck').style.opacity !== red) $('struck').style.opacity = red;
    showFuel(w, lensOn() || p.drone || p.rescue || p.hospitalUntil ? null : vehicle);
    if (armed) {
      showRounds(w, p, { gunner: whose(), waits: mouse.waits });
      $('reload').hidden = !magazine(w, p, whose());
      $('aim').hidden = $('holster').hidden = !!cam.wheel;
      const holster = $('holster').lastElementChild;
      const label = t(cam.gunner ? 'duoWheel' : 'holster');
      if (holster.textContent !== label) holster.textContent = label;
      const shot = w.shots?.findLast((s) => s.by === p.id);
      const hit = shot?.remaining != null && w.tick - shot.tick < 12;
      // On a lane, every shot throws the aim off a little and shows its points.
      const series = trainingOf(w, p), fresh = series && shot && shot.tick === series.at && w.tick - shot.tick < 24;
      if (fresh && kicked !== shot.tick) {
        kicked = shot.tick;
        const kick = kickOf(clubById(series.club).lanes[series.lane], series.gun, series.shots);
        yaw += kick.yaw;
        cam.pitch = clamp(cam.pitch + kick.pitch, -1.45, 1.45);
      }
      if (cam.zoom && !cam.wheel && !steady(w, p)) cam.zoom = false;
      if (!poised()) cam.pitch = clamp(cam.pitch, -1, 1);
      // Low, only a dot tells where a click would shoot.
      $('reticle').classList.toggle('low', !poised() && !p.raised);
      $('reticle').hidden = !steady(w, p) && !cam.wheel;
      // As wide as the shots go, and faint where the arm does not get.
      const own = cam.wheel && vehicle, far = own && sideFor(own, cam.yaw) !== ownSide(own) && !!(own.passenger || guide.tutor?.car === own.id);
      $('reticle').classList.toggle('blocked', !!far);
      $('reticle').style.setProperty('--open', own ? (1 + spreadAt(own, gunNow()) * 26).toFixed(2) : 1);
      $('combat').classList.toggle('poised', poised());
      $('reticle').classList.toggle('hit', !!hit);
      $('reticle').classList.toggle('scope', p.weapon === 'sniper' && !!cam.zoom);
      $('reticle').lastElementChild.textContent = hit
        ? shot.driver && !shot.remaining ? t('driverDown') : shot.remaining + '%'
        : fresh
          ? series.last ? '+' + series.last : t('rangeMiss')
          : '';
      $('fire').style.setProperty(
        '--ready',
        clamp(1 - ((p.readyAt || 0) - w.tick) / weapons[gunNow()].delay, 0, 1) * 100 + '%',
      );
    } else cam.zoom = false;
    cam.auto = pilot.active;
    if (cam.shopPreview) {
      const there = cam.shopPreview.counter
        ? !vehicle && action(w, p) === 'usedCars' && w.cars.some((c) => c.id === cam.shopPreview.id && !c.driver)
        : vehicle?.id === cam.shopPreview.id && vehicle.driver === p.id;
      if (!modal.open || !there) {
        delete cam.shopPreview;
        if (modal.open) close();
      } else {
        const rect = modal.getBoundingClientRect();
        const side = rect.left > city.clientWidth / 3;
        cam.shopPreview.width = side ? rect.left - 8 : city.clientWidth;
        cam.shopPreview.height = side ? city.clientHeight : rect.top - city.getBoundingClientRect().top - 8;
      }
    }
    // In a room they wear what they have in the solo game, which is where they are dressed.
    guide.syncPartner(p);
    const { hair, clothes } = partnerLook(room ? solo.players.local : p, guide.tutor.who);
    Object.assign(guide.tutor, { hair, clothes });
    cam.mouth = speak.mouth;
    let scene;
    cam.pianist = piano.playing;
    cam.pianoOpen = piano.on;
    if (pool?.on && recovering(w, p)) pool.close();
    if (photo.on) photo.draw(draw, delta);
    else if (pool?.on) pool.frame(modal.open || document.hidden ? 0 : delta);
    else if (replay.on) {
      replay.fps = cam.fps;
      try {
        scene = replay.draw(draw, $('choices')?.open || modal.open ? 0 : delta);
      } catch (error) {
        replay.broken(error);
      }
    } else {
      const flight = cam.first && aboard(w, p),
        place = sceneOf(!p.drone && visit(p.floor), flight || (seated(vehicle) && vehicle), w.houseInteriors && draw.house(p.drone || p));
      if (opening) loader.start(place);
      if (!opening) listing.shoot(draw, w, p, cam, now / 1000, now);
      loader.frame(place, now, (arriving) => {
        cam.arriving = arriving;
        const part = draw(w, p, cam, now / 1000, delta, goal()[0]);
        cam.arriving = false;
        return part;
      });
    }
    if (armed) {
      const { x, y } = cam.reticle ?? { x: 0.5, y: 0.5 };
      $('reticle').style.translate = `${(x - 0.5) * city.clientWidth}px ${(y - 0.5) * city.clientHeight}px`;
      $('aim').setAttribute('aria-pressed', !!cam.zoom);
    }
    const ears = {
      a: (vehicle || p).a + cam.yaw + Math.PI * cam.out.front,
      cabin: seated(vehicle),
      armed: !!(atSill() || cam.guard),
      change: cam.cover?.reload,
      indoors: !vehicle && !p.drone && isIndoors(p),
      music: settings.music,
    };
    if (scene) audio(scene.p, scene.car, scene.w, settings.sound && scene.sound && !modal.open, scene.ears);
    else audio(p, vehicle, w, settings.sound && !modal.open && !lensOn() && !$('choices')?.open, ears);
    if (photo.on || (modal.open && action(w, p) === 'barber')) audio.expect();
    // In a car its own radio, and elsewhere the stereo of the villa around
    const house = vehicle || p.drone ? undefined : hifiHeard(w, p);
    station = vehicle?.fm || house?.fm;
    if (piano.on && !(posing(w, p) && gestureOf(w, p).piano)) piano.close();
    piano.frame(modal.open || lensOn() ? 0 : 0.9);
    onAir = playRadio(w, vehicle ?? house, {
      ctx: audio.context(), volume: ((settings.radioVolume ?? 48) / 100) * (vehicle ? 1 : house?.level ?? 1), on: settings.sound && !replay.on && (!!room || !sole.lost), shared: !!room, spoken: speak.speaking,
    });
    speak.host(lensOn() && !pool?.on ? null : onAir.line);
    const { x, y, z } = p.drone || p;
    speak.frame(audio.context(), w, p, {
      on: settings.sound && settings.voices && !lensOn() && (!!room || !sole.lost), ears: { ...ears, x, y, z }, guide: guide.tutor, steers: !!cam.ride, tour: settings.tour, aim: guide.aim,
      shared: !!room, welcomed: settings.welcomed, radio: station,
    });
    if (!opening) requestAnimationFrame(frame);
  }
  // Behind the opening screen, the first picture prepares the shaders. Two more
  // change everybody to the detailed models. On a slow connection the city opens
  // with the simple ones instead, and they change when the rest arrives.
  await loading.stage('picture');
  draw.prepare(w);
  frame(performance.now());
  loading.waiting();
  if (await Promise.race([draw.people, new Promise((ok) => setTimeout(ok, patience))]))
    for (let i = 0; i < 2; i++) frame(performance.now());
  // On the first start, and when the computer or the window has changed, a short
  // test decides what Automatic stands for. Then the city is drawn as usual again.
  if (settings.quality === 'auto' && gauge.outdated(settings.tested)) {
    loading.say(t('testingGraphics'));
    await testGraphics();
    frame(performance.now());
  }
  opening = false;
  loading.done();
  if (settings.welcomed === false) welcome();
  if (news) notice(t(news));
  // A link straight to one of the exercises with Noa: ?drill=1 or ?drill=2.
  const wanted = drills[new URLSearchParams(location.search).get('drill') - 1];
  if (wanted) startDrill(wanted);
  requestAnimationFrame(frame);
}
// Keep the desktop's existing offline worker in charge when embedded.
async function prepareStandalone() {
  if (!navigator.serviceWorker) return;
  const current = await navigator.serviceWorker.getRegistration();
  if (!current || current.scope === new URL('./', location.href).href)
    await navigator.serviceWorker.register('./standalone.js');
}
// Saving the files for offline use reads all of them again. Open the city first.
launch().then(() => {
  watchCopy($('saved'), { t, notice, dialog, element, button });
  return prepareStandalone();
}, (err) => {
  console.error(err);
  loading.failed();
}).catch(() => {}); // Storage is optional for a running game.
