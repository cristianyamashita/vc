import { isIndoors, roomName } from './house-plan.js';
import { arrestTicks } from './police.js';
import { createPilot } from './pilot.js';
import { sedanColors, isTesla, gearLimits, gearText, selectedGear } from './drivetrain.js';
import { mapPanel, chart, accessName } from './navigation.js';
import { poseSample } from './motion.js';
import { createRoomMotion } from './room-motion.js';
import { preset, levels, switches } from './quality.js';
import { VERSION, dist, clamp, dealerOpen, barAt, inYard, houseAt } from './world.js';
import {
  world,
  restoreCrowd,
  join,
  step,
  move,
  dt,
  respawnTicks,
  action,
  atDealer,
  nearest,
  command,
  destination,
  driver,
  occupiedCar,
  availableSeat,
  garage,
  prices,
  catalog,
  canDeliver,
  canSell,
} from './core.js';
import { strings } from './strings.js';
import { sound } from './audio.js';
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
    fps: true,
    sound: true,
    ...JSON.parse(localStorage.getItem(pref) || '{}'),
  };
settings.quality ??= settings.auto === false ? 'high' : 'auto';
delete settings.auto;
settings.bloom ??= !['low', 'balanced'].includes(settings.quality);
let lang = localStorage.getItem('app_lang') || 'en';
const t = (k) => strings[k]?.[['en', 'pt', 'ja'].indexOf(lang)] || strings[k]?.[0] || k;
function translate() {
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
  $('lang-switcher').value = lang;
  $('latency').title = t('latency');
  for (let el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (let k of ['help', 'config']) $(k).title = t(k);
}
translate();
$('lang-switcher').onchange = (e) => {
  lang = e.target.value;
  localStorage.setItem('app_lang', lang);
  translate();
  city.focus();
};
document.body.classList.toggle('light', localStorage.getItem('app_theme') === 'light');
$('theme-switcher').onclick = () =>
  localStorage.setItem('app_theme', document.body.classList.toggle('light') ? 'light' : 'dark');
let timer;
function notice(s) {
  clearTimeout(timer);
  $('notice').textContent = s;
  timer = setTimeout(() => ($('notice').textContent = ''), 3200);
}
$('notice').textContent = t('loading');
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
const pilot = createPilot((key) => {
  if (key === 'arrived') pin = null;
  notice(t(key));
});
let pilotCar;
let cam = { yaw: 0, pitch: 0, fps: 0, first: false, cinema: false };
function save() {
  if (!db || room) return;
  let tx = db.transaction('saves', 'readwrite');
  tx.objectStore('saves').put({ id: 'solo', world: solo });
  tx.onabort = () => notice(t('lost'));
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
  }
}
window.addEventListener('pagehide', () => {
  if (room) rememberRoom(room);
  else save();
});
function element(tag, txt, parent = content) {
  let e = document.createElement(tag);
  if (txt) e.textContent = txt;
  parent.append(e);
  return e;
}
function button(text, fn, parent) {
  let b = element('button', text, parent);
  b.onclick = fn;
  return b;
}
function dialog(title) {
  resetKeys();
  $('title').textContent = t(title);
  content.replaceChildren();
  if (!modal.open) modal.showModal();
}
function close() {
  modal.close();
}
$('close').onclick = close;
modal.onclose = () => {
  city.focus();
};
function help() {
  dialog('help');
  for (let key of [
    'guide',
    'houseGuide',
    'keys',
    'rideHelp',
    'pursuits',
    'tips',
    'rampTip',
    'pilotHelp',
    'districtHelp',
    'soloGuide',
  ])
    element('p', t(key));
}
$('help').onclick = help;
function change(k) {
  settings[k] = !settings[k];
  localStorage.setItem(pref, JSON.stringify(settings));
}
$('config').onclick = () => {
  dialog('config');
  let row = element('label', t('quality')),
    select = element('select', '', row);
  select.id = 'quality';
  for (let k of levels) element('option', t(k), select).value = k;
  select.value = settings.quality;
  select.onchange = () => {
    preset(settings, select.value);
    localStorage.setItem(pref, JSON.stringify(settings));
    for (let k of switches) document.getElementById('hc-' + k).checked = settings[k];
  };
  for (let k of [...switches, 'fps', 'sound']) {
    let l = element('label', t(k)),
      b = element('input', '', l);
    b.id = 'hc-' + k;
    b.type = 'checkbox';
    b.checked = settings[k];
    b.onchange = () => change(k);
  }
};
function act(k) {
  if (room) {
    const primary = k === 'use' ? action(w, p) : k;
    // Validate the displayed transaction explicitly. A generic "use" on an
    // older snapshot could instead exit the vehicle or enter another one.
    if (primary === 'handoff' || primary === 'sell' || (primary === 'exit' && p.offer?.accepted)) k = primary;
    if (primary === 'enterHouse' || primary === 'leaveHouse') {
      if (!w.houseInteriors) return notice(t('houseUpdate'));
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
  save();
  after(result);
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
  return t(key) + ' · ' + limits[key] + ' km/h';
}
function after(key) {
  if (key === 'slow' || key === 'fast') {
    if (key === 'slow') pilot.quick = false;
    const c = driver(w, p);
    if (c) notice(gearLabel(key, gearLimits(c)));
    return;
  }
  if (key === 'dealer') {
    dialog('dealer');
    element('p', t('showroom'));
    const money = (n) => '$' + n.toLocaleString(document.documentElement.lang);
    element('b', t('balance') + ' · ' + money(p.cash));
    for (const [type, price] of Object.entries(catalog)) {
      const entry =
        type === 'model3'
          ? button('', () => {
              dialog('model3');
              element('p', t('choosePaint') + ' · ' + money(price));
              for (const [paint, color] of Object.entries(sedanColors)) {
                const choice = option('buy-model3-' + paint, t(paint));
                choice.className = 'paint-option';
                choice.style.setProperty('--paint', '#' + color.toString(16).padStart(6, '0'));
              }
            })
          : option('buy-' + type, '');
      entry.className = 'dealer-option';
      element('strong', t(type === 'car' ? 'sedan' : type === 'taxi' ? 'cab' : type), entry);
      element('small', gearLimits({ type }).fast + ' km/h', entry);
      element('span', money(price), entry);
      entry.disabled = p.cash < price;
    }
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
    option('drink');
    option('leaveBar');
  } else if (key === 'armory') {
    dialog('armory');
    element('p', t('noStock'));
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
$('passenger').onclick = () => act('ride');
function seated(car) {
  return cam.first && car && !p.drone && !['bike', 'moto'].includes(car.type);
}
function faceRoad() {
  if (seated(occupiedCar(w, p))) cam.yaw = cam.pitch = 0;
}
function camera() {
  cam.first = !cam.first;
  cam.cinema = false;
  cam.pitch = cam.yaw = 0;
}
$('view').onclick = camera;
function togglePilot() {
  if (pilot.active) {
    pilot.cancel('manual');
    return;
  }
  const c = driver(w, p);
  if (!isTesla(c)) return;
  const d = goal()[0];
  if (d) pilot.start(c, d);
  else map();
}
$('pilot').onclick = togglePilot;
function quickButton(parent, onToggle) {
  const control = button(
    'Hacked Bad Boy',
    () => {
      if (!isTesla(driver(w, p))) return;
      pilot.quick = !pilot.quick;
      control.setAttribute('aria-pressed', String(pilot.quick));
      onToggle(pilot.quick);
      if (pilot.quick) act('fast');
      else notice(t('pilot'));
    },
    parent,
  );
  control.className = 'quick-mode';
  control.setAttribute('aria-pressed', String(pilot.quick));
}
$('fly').onclick = () => act(p.drone ? 'recall' : 'drone');
$('menu').onclick = () => {
  dialog('actions');
  let c = driver(w, p);
  const primary = action(w, p);
  if (primary) option(primary);
  if (availableSeat(w, p)) option('ride');
  if (c) {
    if (isTesla(c)) {
      button('P · ' + t(pilot.active ? 'takeWheel' : 'pilot'), () => {
        close();
        togglePilot();
      });
      quickButton(content, close);
    }
    if (primary !== 'exit') option('exit');
    const limits = gearLimits(c);
    if (limits)
      for (const key of ['slow', 'fast']) {
        const selected = key === (c.fast ? 'fast' : 'slow');
        option(key, gearLabel(key, limits)).setAttribute('aria-pressed', String(selected));
      }
    option('repair');
    if (primary !== 'sell' && canSell(p, c)) option('sell');
    if (!p.job && !p.offer && !c.loan) {
      if (c.type === 'taxi') option('taxi');
      if (canDeliver(c)) option('courier');
      option('race');
      option('heist');
    }
  }
  if ((p.job || p.offer) && occupiedCar(w, p)?.passenger !== p.id) option('cancel');
  button(t('cinema'), () => {
    cam.first = false;
    cam.cinema = !cam.cinema;
    close();
  });
  option('reset');
};
const radar = $('radar').firstElementChild;
function goal() {
  if (pilot.active) return [pilot.target, pilot.target.vehicle || pilot.target.place || 'pilot'];
  if (pin?.ramps) return [pin, 'access'];
  const target = destination(p);
  if (!target) return pin ? [pin, pin.vehicle || pin.place || 'map'] : [null, null];
  if (p.offer?.accepted) return [target, 'buyer'];
  if (p.job.courier && !p.job.loaded) return [target, 'collectFood'];
  return [target, p.job.kind === 'delivery' && !p.job.loaded ? 'pickup' : p.job.kind];
}
function map() {
  const electric = isTesla(driver(w, p));
  dialog(electric ? 'pilotTarget' : 'map');
  mapPanel({
    element,
    button,
    w,
    p,
    t,
    goal,
    garage,
    pin,
    pilot: electric ? pilot : null,
    quickButton,
    job: destination(p),
    select(d, auto) {
      pilot.cancel();
      pin = d;
      if (auto && d) pilot.start(driver(w, p), d);
      close();
    },
  });
}
$('map').onclick = $('radar').onclick = map;
const keys = new Set(),
  sticks = { x: 0, z: 0 },
  stick = $('stick');
let drag,
  yaw = 0;
function release() {
  sticks.x = sticks.z = 0;
  stick.firstElementChild.style.transform = '';
}
function resetKeys() {
  keys.clear();
  drag = null;
  yaw = 0;
  release();
}
addEventListener('blur', resetKeys);
document.addEventListener('visibilitychange', () => {
  resetKeys();
  if (document.hidden) save();
});
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.target.matches('input,select')) return;
  if (e.key === '?' && !e.repeat) {
    modal.open ? close() : help();
    return;
  }
  if (modal.open) return;
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  if (
    pilot.active &&
    [
      'KeyW',
      'KeyS',
      'KeyA',
      'KeyD',
      'KeyQ',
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
  let fn = {
    KeyF: use,
    KeyG: $('passenger').onclick,
    KeyB: $('fly').onclick,
    KeyC: camera,
    KeyR: faceRoad,
    KeyM: map,
    KeyP: togglePilot,
    KeyH: () => act('recall'),
    Digit1: () => act('slow'),
    Digit2: () => act('fast'),
    KeyV: () => change('sound'),
    Enter: () => room && chat(),
  }[e.code];
  if (fn) fn();
});
addEventListener('keyup', (e) => keys.delete(e.code));
city.tabIndex = -1;
city.ondblclick = faceRoad;
city.onpointerdown = (e) => {
  city.setPointerCapture(e.pointerId);
  drag = e.pointerId;
};
city.onpointermove = (e) => {
  if (e.pointerId !== drag) return;
  let dx = e.movementX * 0.004;
  if (occupiedCar(w, p) && !p.drone) cam.yaw += dx;
  else yaw += dx;
  cam.pitch = clamp(cam.pitch - e.movementY * 0.004, -1, 1);
};
city.onlostpointercapture = () => (drag = null);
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
for (let el of document.querySelectorAll('[data-key]')) {
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId);
    keys.add(el.dataset.key);
  };
  el.onlostpointercapture = () => keys.delete(el.dataset.key);
}
const held = (k) => +keys.has(k);
function input() {
  let side = held('KeyD') - held('KeyA'),
    car = driver(w, p);
  const forward = held('KeyW') || held('ArrowUp');
  const reverse = held('KeyS') || held('ArrowDown');
  let a = {
    yaw,
    go: forward - reverse - sticks.z,
    side,
    turn: held('ArrowRight') - held('ArrowLeft') + (car ? side : 0) + sticks.x,
    lift: held('KeyE') - held('KeyQ'),
    brake: held('Space') || +(forward && reverse && !!car && (car.type === 'moto' || !!gearLimits(car))),
    run: held('ShiftLeft') || held('ShiftRight') || sticks.z < -0.8,
  };
  yaw = 0;
  return pilot.controls(w, car, a, dt);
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

function hud() {
  if (!pilot.active && pin?.ramps?.some((r) => r.id === p.floor) && Math.abs(p.z) > 13) {
    notice(accessName(pin, t));
    pin = null;
  }
  const vehicle = occupiedCar(w, p);
  const riding = vehicle?.passenger === p.id;
  if (pin && !pin.ramps && dist(p, pin) < (vehicle ? 4 : 1)) pin = null;
  let [d, k] = goal(),
    c = riding ? null : vehicle,
    a = action(w, p);
  const closed = !p.drone && !p.fall && atDealer(p) && !dealerOpen(w.hour);
  const exhibit = closed && a === 'steal' && nearest(w, p);
  const model = exhibit?.exhibit
    ? t(exhibit.type === 'car' ? 'sedan' : exhibit.type === 'taxi' ? 'cab' : exhibit.type)
    : '';
  const detail =
    a === 'handoff' ? '$ ' + p.offer.price : a === 'bar' || a === 'barMenu' ? barAt(p)?.name : model;
  $('use').textContent = a ? 'F · ' + t(a) + (detail ? ' · ' + detail : '') : '';
  $('passenger').textContent = availableSeat(w, p) ? 'G · ' + t('ride') : '';
  $('pad').hidden = riding;
  const status = [];
  const house = isIndoors(p) && houseAt(p.x, p.z);
  if (house && house.lot === p.lot && pin?.place === 'home') pin = null;
  if (house) status.push(t(house.lot === p.lot ? 'home' : 'residence') + ' · ' + t(roomName(p, house)));
  if (closed && !vehicle && !a)
    status.push(t(w.cars.some((o) => o.exhibit) ? 'nightDealer' : 'dealerClosed'));
  if (vehicle && atDealer(p) && !p.drone) status.push(t('dealerExit'));
  if (vehicle?.sinking) status.push(t('rescue'));
  if (riding) {
    const chauffeur = vehicle.ai ? 'NPC' : w.players[vehicle.driver]?.name || t('waitingDriver');
    status.push(t('riding') + ' · ' + chauffeur);
  }
  if (vehicle?.stopRequested) status.push(t('stopRequested'));
  else if (c?.passenger) status.push(t('riding') + ' · ' + (w.players[c.passenger]?.name || ''));
  const ev = isTesla(c);
  if (pilotCar !== c?.id) {
    if (pilotCar) {
      pilot.quick = false;
      pilot.cancel();
    }
    pilotCar = c?.id;
  }
  $('fly').hidden = ev || riding || a === 'barMenu' || !!house;
  $('pilot').hidden = !ev;
  $('pilot').textContent = 'P · ' + t(pilot.active ? 'takeWheel' : 'pilot');
  $('pilot').setAttribute('aria-pressed', String(pilot.active));
  if (ev) status.push(t(c.type) + (pilot.quick ? ' · Hacked Bad Boy' : ''));
  $('goal').classList.toggle('wrong-way', pilot.wrongWay);
  if (pilot.wrongWay) status.push(t('wrongWay'));
  if (pilot.active) status.push(t('pilot') + ' · ' + Math.round(pilot.remaining) + ' m');
  else if (k === 'buyer' && inYard(p)) {
    if (room && !w.cityLife) status.push(t('yardUpdate'));
    else if (a !== 'handoff') status.push(t('parkOffer'));
  } else if (d) status.push((d.ramps ? accessName(d, t) : t(k)) + '   ·   ' + Math.round(dist(p, d)) + ' m');
  const chase = p.pursuit;
  const arrested = p.arrest && w.tick - p.arrest.at < 150;
  $('goal').classList.toggle('pursuit', !!chase || !!arrested);
  if (chase) {
    const call = chase.calls[0];
    const incoming = chase.calls.reduce((sum, c) => sum + (c.at === call.at ? c.count : 0), 0);
    const units = chase.active || incoming;
    const line = [t('wanted'), units + ' ' + t(units === 1 ? 'patrol' : 'patrols')];
    if (call)
      line.push(
        (chase.active ? '+' + incoming + ' ' : '') +
          t('arrival') +
          ' ' +
          Math.max(0, Math.ceil((call.at - w.tick) * dt)) +
          ' s',
      );
    status.push(line.join(' · '));
    if (chase.held) status.unshift(t('arrestIn') + ' ' + Math.ceil((arrestTicks - chase.held) * dt) + ' s');
    if (chase.active) status.push(t('escape') + ' · ' + chase.nearest + ' / ' + chase.limit + ' m');
    if (w.tick - chase.fatalAt < 90) status.push(t('fatal'));
  } else if (arrested) {
    status.unshift(t('arrested') + (p.arrest.fine ? ' · ' + t('fine') + ' $' + p.arrest.fine : ''));
  } else if (p.wanted) status.push(t('wanted') + ' ' + Math.ceil(p.wanted));
  else if (w.tick - p.escapedAt < 90) status.push(t('escaped'));
  if (p.fall?.fatal)
    status.push(
      t('respawning') + ' · ' + Math.max(0, Math.ceil((respawnTicks - w.tick + p.fall.tick) * dt)) + ' s',
    );
  $('goal').textContent = status.join('\n');
  const cabin = !!seated(vehicle);
  const drift = c && gearLimits(c) && !p.drone;
  document.querySelector('[data-key="KeyQ"]').textContent = drift ? '↶' : '−';
  document.querySelector('[data-key="KeyE"]').textContent = drift ? '↷' : '＋';
  city.parentElement.classList.toggle('driving', cabin);
  $('speed').textContent = riding
    ? Math.round(Math.abs(vehicle.v) * 3.6) + ' km/h'
    : c
      ? (cabin ? '' : Math.round(Math.abs(c.v) * 3.6) + ' km/h   ·   ') +
        (gearLimits(c) ? gearText(selectedGear(c)) + '   ·   ' : '') +
        Math.round(100 - c.damage * 100) +
        '%'
      : '';
  $('time').textContent =
    (w.rain > 0.3 ? '☂ ' : w.hour < 6 || w.hour > 18 ? '☾ ' : '☀ ') +
    [Math.floor(w.hour), Math.floor(w.hour * 60) % 60].map((n) => String(n).padStart(2, '0')).join(':');
  $('cash').textContent = '$ ' + p.cash;
  $('fps').textContent = settings.fps ? Math.round(cam.fps) + ' FPS' : '';
  updateLatency();
  $('chat').hidden = !room;
  $('fly').textContent = t(p.drone ? 'recall' : 'drone');
  chart(radar, 0.78, p.drone || p, w, p, d, t, false, pilot.route);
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
  cam.motion = cam.previous = null;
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
  save();
  pilot.cancel();
  pilot.quick = false;
  room = r;
  lastState = performance.now();
  cam.motion = cam.previous = null;
  rememberRoom(r);
  pending = [];
  pin = null;
  close();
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
    // Capture the authoritative samples before replaying our unacknowledged inputs.
    cam.motion ??= createRoomMotion(dt);
    cam.motion.receive(w);
    cam.previous = null;
    pending = pending.filter((a) => a.seq > data.seq).slice(-8);
    for (let a of pending) {
      cam.previous = poseSample(p.drone || occupiedCar(w, p) || p);
      move(w, p, a);
    }
    lastState = performance.now();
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
  dialog('Chat');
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
    close();
  };
  field.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      e.stopPropagation();
      submit();
    }
  };
  button(t('send'), submit);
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
      button(t('export'), async (e) => {
        try {
          let a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([await exportKey(phrase.value)]));
          a.download = 'city.hcity';
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        } catch {
          phrase.focus();
          e.target.textContent = t('fail');
        }
      });
      button(t('import'), async (e) => {
        try {
          await importKey(await file.files[0].text(), phrase.value);
          close();
          notice(t('ok'));
        } catch {
          e.target.textContent = t('fail');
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
async function launch() {
  await restore().catch(() => notice(t('lost')));
  save();
  const saved = previousRoom();
  const view = import('./view.js');
  let failedToResume = false;
  if (saved) {
    $('lan').disabled = true;
    $('notice').textContent = t('reconnect');
    try {
      await joinWithin((ready) => resumeRoom(saved, ready));
    } catch {
      rememberRoom(null);
      failedToResume = true;
    } finally {
      $('lan').disabled = false;
    }
  }
  const { createView } = await view,
    draw = createView(city, settings);
  $('notice').textContent = '';
  if (failedToResume) notice(t('standalone'));
  let last = performance.now(),
    lastHud = 0,
    acc = 0,
    stamp = last,
    count = 0;
  function frame(now) {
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
    if (!modal.open || room) {
      acc += delta;
      while (acc >= dt) {
        cam.previous = poseSample(p.drone || occupiedCar(w, p) || p);
        let a = input();
        if (!room) {
          const before = p.floor;
          step(w, { local: a });
          // Checkpoint the landing before a reload can interrupt pagehide.
          const changedLevel = p.floor !== before && (isIndoors(p) || before === 'H0');
          if (changedLevel || w.tick % 150 === 0 || p.arrest?.at === w.tick) save();
        } else if (me !== 'local' && now - lastState < 1000) {
          a.seq = ++seq;
          room.send('input', a);
          pending.push(a);
          move(w, p, a);
        }
        acc -= dt;
      }
    }
    if (now - lastHud > 110) {
      hud();
      lastHud = now;
    }
    if (drag === null && !seated(occupiedCar(w, p))) cam.yaw *= Math.exp(-delta * 2.5);
    cam.fraction = modal.open && !room ? 1 : acc / dt;
    cam.motion?.frame(w.tick, pending.length, cam.fraction, delta);
    cam.auto = pilot.active;
    draw(w, p, cam, now / 1000, delta, goal()[0]);
    audio(p, occupiedCar(w, p), w, settings.sound && !modal.open);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
// Keep the desktop's existing offline worker in charge when embedded.
async function prepareStandalone() {
  if (!navigator.serviceWorker) return;
  const current = await navigator.serviceWorker.getRegistration();
  if (!current || current.scope === new URL('./', location.href).href)
    await navigator.serviceWorker.register('./standalone.js');
}
prepareStandalone().catch(() => {}); // Storage is optional for a running game.
launch().catch((err) => {
  console.error(err);
  $('notice').textContent = t('error');
});
