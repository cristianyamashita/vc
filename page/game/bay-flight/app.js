import * as T from 'three';
import {
  airports,
  coordinates,
  overflights,
  region,
  tokyo,
  at,
  bearing,
  clamp,
  destinations,
  distance,
  extent,
  loadTerrain,
  rad,
  terrain,
} from './geography.js';
import {
  atmosphere,
  defaultStart,
  disconnect,
  effectiveThrottle,
  fleet,
  indicated,
  ft,
  kt,
  linkThrottles,
  mass,
  setThrottle,
  spawn,
  stallSpeed,
  stepFlight,
  weather,
} from './flight.js';
import { airportDirectory, airportMarkers, otherField, airportName } from './airports.js';
import { flightLesson, lessonFlight } from './lesson.js';
import { aircraft } from './aircraft.js';
import { environment } from './atmosphere.js';
import { scenery } from './landscape.js';
import { chart, heading, hud, makeChart, nm } from './instruments.js';
import { cockpit } from './cockpit.js';
import { targets, engageSelected, selectTarget, speedLimits } from './avionics.js';
import { soundscape } from './sound.js';
import { paths, translator } from './language.js';

const $ = (id) => document.getElementById(id);
const settingsKey = 'vc.bayFlight.prefs.v1';
let prefs = { volume: 45, light: 'day', mode: 'easy', kind: 'clear', wind: 5, from: 285 };
try {
  Object.assign(prefs, JSON.parse(localStorage.getItem(settingsKey)));
} catch {}
function save() {
  localStorage.setItem(settingsKey, JSON.stringify(prefs));
}
const sound = soundscape(),
  panel = $('panel'),
  keys = new Set();
let language = localStorage.getItem('app_lang') || navigator.language.slice(0, 2);
if (!['en', 'pt', 'ja'].includes(language)) language = 'en';
const query = new URLSearchParams(location.search);
const city = Object.hasOwn(overflights, query.get('city')) ? query.get('city') : null;
const field = airports.find((a) => a.code === query.get('airport'));
const initialLoad = (key, value) =>
  query.has(key) && Number.isFinite(+query.get(key))
    ? clamp(+query.get(key), key === 'fuel' ? 1 : 0, 100)
    : value;
let t = translator(language),
  config = {
    a: fleet.find((a) => a.name === query.get('plane')) || fleet[0],
    mode: prefs.mode,
    start: city ? 'bay' : field ? 'final' : defaultStart(prefs.mode),
    city: city || region,
    r: (field || airports[0]).strips[0],
    fuel: initialLoad('fuel', 55),
    payload: initialLoad('load', 50),
  };
let state,
  model,
  atlas,
  dest = config.r,
  gpu,
  scene,
  cam,
  landscape,
  sky,
  deck;
let running = false,
  started = false,
  cabin = false,
  active = '',
  loaded = false;
let orbit = 33 * rad,
  elevation = 0.303,
  zoom = 1,
  drag = null,
  stick = null,
  pedal = 0,
  braking = false,
  brakeTap = false,
  lastUi = -1;
const markers = airportMarkers();
let lesson = null;
const simWeather = () => ({ ...atmosphere(prefs.kind), wind: prefs.wind, from: prefs.from });
function icon(el, name) {
  el.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
    paths[name] +
    '" ' +
    (name === 'play' || name === 'jet'
      ? 'fill="currentColor"'
      : name === 'pause'
        ? 'style="stroke-width:4"'
        : '') +
    '/></svg>';
}
function stats(id, values) {
  $(id).replaceChildren(
    ...values.map(([key, value]) => {
      const wrap = document.createElement('span'),
        b = document.createElement('b');
      wrap.textContent = t(key);
      b.textContent = value;
      wrap.append(b);
      return wrap;
    }),
  );
}
function options(id, items, current) {
  $(id).replaceChildren(
    ...items.map((item, i) =>
      Array.isArray(item) ? new Option(item[1], item[0]) : new Option(t(item), item),
    ),
  );
  $(id).value = current;
}
function localize() {
  document.documentElement.lang = language;
  t = translator(language);
  $('lang-switcher').value = language;
  document.querySelectorAll('[data-icon]').forEach((el) => icon(el, el.dataset.icon));
  document.querySelectorAll('[data-t]').forEach((el) => (el.textContent = t(el.dataset.t)));
  $('brake').dataset.key = t('space');
  document
    .querySelectorAll('[data-key]')
    .forEach((el) => el.setAttribute('aria-keyshortcuts', el.id === 'brake' ? 'Space' : el.dataset.key));
  document.querySelectorAll('[data-hint]').forEach((el) => {
    el.title = t(el.dataset.hint) + (el.dataset.key ? ' (' + el.dataset.key + ')' : '');
    el.setAttribute('aria-label', el.title);
  });
  const keys = [
    ['V', 'world'],
    ['X · PgUp / PgDn', 'inspect'],
    ['↑ ↓', 'pitch'],
    ['← → · A D', 'bank'],
    ['Q E', 'rudder'],
    ['W S', 'speed'],
    ['G F L', 'parts'],
    [t('space'), 'braking'],
    ['[ ]', 'trim'],
    ['C M H K', 'keys'],
    ['B', 'airports'],
    ['Z I', 'auto'],
    ['P · Enter', 'go'],
  ];
  $('manual').innerHTML =
    '<button class="primary" id="replay">' +
    t(prefs.learned ? 'replay' : 'tutorial') +
    '</button><p>' +
    t('lessonNote') +
    '</p><p>' +
    t('easyStart') +
    '</p><p>' +
    t('planning') +
    '</p><p>' +
    t('intro') +
    '</p><h3>' +
    t('inspect') +
    '</h3><p>' +
    t('cabinGuide') +
    '</p><p>' +
    t('cabinInputs') +
    '</p><p>' +
    t('cabinNav') +
    '</p><p>' +
    t('cabinThrust') +
    '</p><h3>' +
    t('controls') +
    '</h3><div class="keys">' +
    keys.map(([k, key]) => '<kbd>' + k + '</kbd><span>' + t(key) + '</span>').join('') +
    '</div><p>' +
    t('how') +
    '</p><p>' +
    t('brakeGuide') +
    '</p><p>' +
    t('approach') +
    '</p><h3>' +
    t('source') +
    '</h3><p>' +
    t(tokyo ? 'japanInfo' : 'info') +
    '</p><p>' +
    (tokyo
      ? '<a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a> · <a target="_blank" rel="noopener" href="https://openfreemap.org/">OpenFreeMap</a> · OpenMapTiles · <a target="_blank" rel="noopener" href="https://esa-worldcover.org/en/data-access">© ESA WorldCover project 2021</a> / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium · '
      : '<a target="_blank" rel="noopener" href="https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer">USGS / USDA NAIP</a> · <a target="_blank" rel="noopener" href="https://data.sfgov.org/d/ynuv-fyni">DataSF</a> · ') +
    '<a target="_blank" rel="noopener" href="https://github.com/tilezen/joerd/blob/master/docs/data-sources.md">Mapzen</a> · <a target="_blank" rel="noopener" href="https://ourairports.com/data/">OurAirports</a></p>';
  $('replay').onclick = beginLesson;
  lesson?.render();
  options('difficulty', ['easy', 'sim'], config.mode);
  options('start', [['bay', t(config.city)], 'runway', 'air', 'final'], config.start);
  options('sky', Object.keys(weather), prefs.kind);
  options('time', ['day', 'sunset', 'night'], prefs.light);
  options('course', ['track', 'hold'], 'track');
  options(
    'aircraft',
    fleet.map((a, i) => [i, a.name + ' · ' + t(a.type)]),
    fleet.indexOf(config.a),
  );
  for (const id of ['origin', 'dest'])
    options(
      id,
      airports.map((a) => [a.code, a.code + ' · ' + airportName(a, t)]),
      config.r.code,
    );
  syncSound();
  deckView(deckMode);
  refresh();
}
$('lang-switcher').onchange = (e) => {
  language = e.target.value;
  localStorage.setItem('app_lang', language);
  e.target.blur();
  localize();
};
document.documentElement.classList.toggle('light', localStorage.getItem('app_theme') === 'light');
$('theme-switcher').onclick = () =>
  localStorage.setItem('app_theme', document.documentElement.classList.toggle('light') ? 'light' : 'dark');
$('full').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
$('full').hidden = !document.fullscreenEnabled;

function setPlane() {
  if (model) {
    scene.remove(model.group);
    model.dispose();
  }
  model = aircraft(state.a, sky.env);
  scene.add(model.group);
  if (cabin) deck.attach(state, atlas);
}
// Lift the chase camera clear of the tail on final so the runway stays visible.
const chaseElevation = () => (state.final ? 0.296 : 0.188);
function reset() {
  state = spawn({ ...config, weather: simWeather() });
  setPlane();
  zoom = 1;
  const viewpoint = config.start === 'bay' ? config.city : null;
  // Frame the tower between the airspeed scale and the aircraft on narrow screens.
  const towerOffset = { tokyo: 13, skytree: 14 }[viewpoint];
  const margin = Math.max(0.16, 112 / Math.max(320, $('view').clientWidth));
  const angle = Math.atan((1 - 2 * margin) * cam.aspect * Math.tan(22 * rad));
  orbit = towerOffset ? angle - towerOffset * rad : viewpoint === 'sf' ? 33 * rad : 0;
  elevation = viewpoint === 'sf' ? 0.303 : towerOffset ? 0.246 : chaseElevation();
  if (config.start === 'final') dest = config.r;
  started = running = false;
  clearControls();
  deck?.reset();
  refresh();
}
function start() {
  if (!loaded || panel.open) return;
  if (state.fail && lesson) return beginLesson();
  if (state.fail) reset();
  sound.start();
  running = started = true;
  refresh();
}
function clearControls() {
  keys.clear();
  deck?.up(null, true);
  $('deckHint').hidden = true;
  stick = drag = null;
  pedal = 0;
  braking = brakeTap = false;
  $('stick').hidden = true;
}
function pause() {
  running = false;
  clearControls();
  refresh();
}
let deckMode = '';
function deckView(mode) {
  const changed = deckMode !== mode;
  deckMode = mode;
  const focused = !!mode && mode !== 'look',
    key = mode ? 'pilotView' : 'inspect';
  const inspect = $('inspect');
  document.body.classList.toggle('inspecting', focused);
  document.body.classList.toggle('looking', !!mode);
  $('deckPrev').hidden = $('deckNext').hidden = $('deckList').hidden = !focused;
  if (focused)
    options(
      'deckList',
      deck.list.map((id) => [id, t('instrument_' + id)]),
      mode,
    );
  inspect.title = t(key) + ' (X)';
  inspect.setAttribute('aria-label', inspect.title);
  inspect.querySelector('span').textContent = t(key);
  icon(inspect.querySelector('i'), mode ? 'back' : 'focus');
  $('deckHint').hidden = true;
  if (changed && lesson) {
    lesson.action('instrument', mode);
    // The next lesson shortcut must work before the next periodic HUD update.
    refresh();
  }
}
function deckControls(open) {
  document.body.classList.toggle('deckControls', open);
  $('deckControls').setAttribute('aria-expanded', String(open));
  $('deckControls').classList.toggle('active', open);
}
$('deckPrev').onclick = () => deck.stepFocus(-1);
$('deckNext').onclick = () => deck.stepFocus(1);
$('deckList').onchange = (e) => {
  const id = e.target.value;
  e.target.blur();
  deck.focusInstrument(id);
};
$('inspect').onclick = () => {
  if (cabin) deck?.inspect();
};
$('deckControls').onclick = () => deckControls(!document.body.classList.contains('deckControls'));
function setCamera(value) {
  const held = running && keys.has('Space');
  const pending = running && brakeTap;
  clearControls();
  if (held) keys.add('Space');
  brakeTap = pending;
  deckControls(false);
  deck?.reset();
  cabin = value;
  document.body.classList.toggle('cabin', cabin);
  if (cabin) deck.attach(state, atlas);
  $('view').style.cursor = '';
  $('camera').classList.toggle('active', cabin);
  $('camera').setAttribute('aria-pressed', String(cabin));
  orbit = 0;
  elevation = chaseElevation();
  zoom = 1;
}
function camera() {
  setCamera(!cabin);
  lesson?.action('camera', cabin);
  refresh();
}
function approachStatus(s) {
  const runway = s.final.code + ' ' + s.final.id + ' · ';
  if (s.manualPitch && s.manualPower) return runway + t('aligned');
  if (s.manualPitch) return runway + t('manualPitch');
  if (s.manualPower) return runway + t('manualPower');
  return runway + t('glide');
}
function brakeMode(s) {
  return s.ground ? 'wheelBrakes' : s.a.prop ? 'propDrag' : 'speedBrake';
}
function showBrakes(s) {
  const button = $('brake');
  const tip = t(brakeMode(s)) + ' · ' + t('switch_brake') + ' (' + t('space') + ')';
  if (button.title !== tip) {
    button.title = tip;
    button.setAttribute('aria-label', tip);
  }
  button.classList.toggle('active', s.brake);
  const pct = Math.round(100 * s.airbrake);
  const onPanel = cabin && pct && !s.a.prop && !s.ground && ['quadrant', 'engines'].includes(deckMode);
  const active = running && !lesson && !onPanel && (s.brake || pct > 0);
  const badge = $('brakeState');
  badge.hidden = !active;
  if (active) {
    const kind = s.ground && pct ? (s.wheelBrake ? 'wheelsAndPanels' : 'groundPanels') : brakeMode(s);
    const limit = !s.ground && !pct && s.brake && s.mode === 'easy';
    badge.textContent = limit ? t('brakeLimit') : t(kind) + (pct ? ' · ' + pct + '%' : '');
    badge.style.setProperty('--braking', (s.wheelBrake && !pct ? 100 : pct) + '%');
  } else if (badge.textContent) badge.textContent = '';
  return active;
}
function refresh() {
  if (!state) return;
  const s = state;
  $('dock').hidden = running || !!lesson;
  $('learn').hidden = started || !!prefs.learned;
  $('retryApproach').hidden = !started || !!s.fail || config.start !== 'final' || config.mode !== 'easy';
  $('guide').hidden = !!lesson;
  $('inflight').hidden = !running || (!!lesson && !lesson.braking);
  $('throttle').disabled = !!(lesson?.locked || lesson?.braking);
  $('map').disabled = $('mini').disabled = !!lesson && !lesson.navigating;
  lesson?.pause(!running, !!s.fail);
  $('pause').hidden = !running;
  $('pick').querySelector('strong').textContent = s.a.name;
  $('pick').querySelector('small').textContent =
    config.start === 'bay'
      ? t(config.city)
      : config.r.code + ' · ' + config.r.id + ' · ' + t(config.start === 'final' ? 'practice' : config.start);
  $('fly').querySelector('span').textContent = t(state.fail ? 'restart' : started ? 'resume' : 'fly');
  $('mode').querySelector('span').textContent = t(state.mode);
  $('gear').title = s.a.fixed ? t('fixed') : t('gear') + ' (G)';
  $('gear').setAttribute('aria-label', $('gear').title);
  $('gear').disabled = s.a.fixed || s.ground;
  $('gear').classList.toggle('active', s.gearDown);
  $('flaps').disabled = !!lesson;
  $('flaps').querySelector('span').textContent = t('flaps') + ' ' + s.flaps;
  $('flaps').classList.toggle('active', s.flaps > 0);
  $('lights').classList.toggle('active', s.lights);
  $('ap').classList.toggle('active', !!s.ap);
  $('ap').disabled = s.ground || !!lesson;
  const brakeActive = showBrakes(s);
  $('trim').textContent = 'TRIM ' + s.trim.toFixed(1);
  const throttle = Math.round(effectiveThrottle(s) * 100);
  $('percent').textContent = throttle + '%';
  $('throttle').value = throttle;
  $('throttle').style.setProperty('--pct', $('throttle').value + '%');
  $('remaining').textContent = ((s.fuel / s.a.tank) * 100).toFixed(1) + '%';
  const meter = document.querySelector('.meter div');
  meter.style.width = (s.fuel / s.a.tank) * 100 + '%';
  meter.style.background = s.fuel / s.a.tank < 0.1 ? '#ff745f' : '';
  $('wind').querySelector('span').textContent = heading(s.weather.from * rad) + '  ' + s.weather.wind + ' KT';
  $('target').textContent = dest.code + ' ' + dest.id;
  $('range').textContent = nm(s, dest) + ' NM';
  const msg = s.fail || s.warning;
  $('status').hidden = !msg && !s.ap && !s.final && !brakeActive;
  $('status').classList.toggle('approach', !!s.final && !msg && !brakeActive);
  $('status').classList.toggle('braking', brakeActive);
  $('status').classList.toggle('danger', !!s.fail || ['stall', 'fast', 'pull'].includes(msg));
  $('flightStatus').textContent = msg
    ? t(msg) + (msg === 'landed' ? ' · ' + Math.round(s.touch * ft * 60) + ' FT/M' : '')
    : brakeActive
      ? ''
      : s.final
        ? approachStatus(s)
        : s.ap
          ? 'AP · ' +
            (s.ap.dest?.code || 'HDG') +
            ' · ' +
            Math.round(s.ap.altitude * ft) +
            ' FT · ' +
            Math.round(s.ap.speed * kt) +
            ' KT'
          : '';
  if (!atlas) return;
  if (!cabin) {
    const c = $('radar').getContext('2d');
    c.setTransform(2, 0, 0, 2, 0, 0);
    chart(c, atlas, s, dest, 210, 126);
  }
  hud($('hud'), s, dest, cabin, t);
  markers(s, cam, dest, started && prefs.tags !== false && !lesson && !(cabin && deck?.shifted), cabin);
}
function show(id, title) {
  if (!loaded && id !== 'manual' && id !== 'audio') return;
  active = id;
  clearControls();
  for (const s of panel.querySelectorAll('section')) s.hidden = s.id !== id;
  panel.querySelector('h2').textContent = t(title);
  $('changeWorld').hidden = !['directory', 'setup', 'gps'].includes(id) || !!lesson;
  $('changeWorld').querySelector('span').textContent = t(region);
  panel.querySelector('.scroll').scrollTop = 0;
  if (!panel.open) panel.showModal();
}
panel.onclose = () => {
  clearControls();
  active = '';
};
panel.onclick = (e) => {
  if (
    e.target === panel &&
    (e.clientX < panel.offsetLeft ||
      e.clientX > panel.offsetLeft + panel.offsetWidth ||
      e.clientY < panel.offsetTop ||
      e.clientY > panel.offsetTop + panel.offsetHeight)
  )
    panel.close();
};
$('close').onclick = () => panel.close();
$('world').onclick = $('changeWorld').onclick = () => {
  if (!lesson) show('worlds', 'world');
};
document.querySelector('#worlds [data-region="' + region + '"]').classList.add('current');
// Switching regions replaces the entire WebGL scene, so terrain, buildings,
// collision cells and markers from the previous city cannot leak into it.
$('worlds').onclick = (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  const next = button.closest('[data-region]').dataset.region;
  const { airport, city, plan } = button.dataset;
  if (plan && next === region) {
    $('fields').click();
    return;
  }
  const url = new URL(location.href);
  for (const key of ['airport', 'city', 'plan', 'plane', 'load', 'fuel', 'view'])
    url.searchParams.delete(key);
  url.searchParams.set('region', next);
  if (airport) url.searchParams.set('airport', airport);
  if (city) url.searchParams.set('city', city);
  if (plan) url.searchParams.set('plan', '1');
  if (config.a !== fleet[0]) url.searchParams.set('plane', config.a.name);
  if (cabin) url.searchParams.set('view', 'cockpit');
  if (config.fuel !== 55) url.searchParams.set('fuel', config.fuel);
  if (config.payload !== 50) url.searchParams.set('load', config.payload);
  location.assign(url);
};
$('help').onclick = $('guide').onclick = () => show('manual', 'help');
$('pause').onclick = pause;
$('fly').onclick = start;
$('retryApproach').onclick = () => {
  reset();
  start();
};
$('camera').onclick = camera;
function setRunways(code, id, selected) {
  const list = destinations.filter((r) => r.code === code);
  options(
    id,
    list.map((r) => [r.id, r.id + ' · ' + Math.round(r.length) + ' m']),
    selected || list[0].id,
  );
}
function selectedRunway(origin, id) {
  return destinations.find((r) => r.code === $(origin).value && r.id === $(id).value);
}
function draft() {
  const a = fleet[+$('aircraft').value],
    r = selectedRunway('origin', 'runway');
  return {
    a,
    r,
    mode: $('difficulty').value,
    city: config.city,
    start: $('start').value,
    fuel: +$('loadFuel').value,
    payload: +$('payload').value,
  };
}
function preview() {
  const data = draft(),
    { a, r, fuel, payload } = data;
  const s = spawn({ ...data, start: 'runway' });
  const disabled = data.start === 'bay';
  $('fuelVal').textContent = fuel + '% · ' + Math.round(s.fuel) + ' kg';
  $('loadVal').textContent = payload + '% · ' + Math.round(s.payload) + ' kg';
  stats('stats', [
    ['span', a.span + ' m'],
    ['engines', a.engines],
    ['gear', a.fixed ? t('fixed') : t('retract')],
  ]);
  stats('mass', [
    ['weight', Math.round(mass(s)) + ' kg'],
    ['rotateAt', Math.ceil(indicated(s, stallSpeed(s)) * kt * 1.09) + ' KT'],
    ['length', disabled ? '—' : Math.round(r.length) + ' m'],
  ]);
}
let startChosen = false;
$('hangar').onclick =
  $('pick').onclick =
  $('mode').onclick =
    () => {
      startChosen = false;
      $('aircraft').value = fleet.indexOf(config.a);
      $('difficulty').value = config.mode;
      $('origin').value = config.r.code;
      setRunways(config.r.code, 'runway', config.r.id);
      $('loadFuel').value = config.fuel;
      $('payload').value = config.payload;
      $('start').value = config.start;
      preview();
      show('setup', 'hangar');
    };
$('setup').oninput = (e) => {
  if (e.target.id === 'start') startChosen = true;
  if (e.target.id === 'difficulty' && !startChosen) $('start').value = defaultStart($('difficulty').value);
  if (['origin', 'runway'].includes(e.target.id) && $('start').value === 'bay') $('start').value = 'runway';
  if (e.target.id === 'origin') setRunways($('origin').value, 'runway');
  preview();
};
$('new').onclick = () => {
  config = draft();
  prefs.mode = config.mode;
  save();
  if (config.start !== 'bay' && config.start !== 'final' && dest.code === config.r.code)
    dest = otherField(config.r.code);
  panel.close();
  reset();
  start();
};
let routeDraft;
const directory = airportDirectory({
  show,
  t: (key) => t(key),
  saveTags(value) {
    prefs.tags = value;
    save();
  },
  navigate(target) {
    setRoute(target);
    panel.close();
  },
  launch(r, target, a, startAt) {
    config = { ...routeDraft, r, a, start: startAt };
    prefs.mode = config.mode;
    save();
    dest = target;
    panel.close();
    reset();
    start();
  },
});
$('fields').onclick =
  $('setupRoute').onclick =
  $('gpsFields').onclick =
    () => {
      if (lesson) return;
      routeDraft = active === 'setup' ? draft() : config;
      const target = active === 'gps' ? selectedRunway('dest', 'arrival') : dest;
      directory(routeDraft.r, target, routeDraft.a, prefs.tags !== false);
    };
function navPreview() {
  const r = selectedRunway('dest', 'arrival');
  const c = $('chart').getContext('2d');
  c.setTransform(2, 0, 0, 2, 0, 0);
  chart(c, atlas, state, r, 500, 325, true);
  stats('navdata', [
    ['range', nm(state, r) + ' NM'],
    ['bearing', heading(bearing(state, r))],
    ['RWY', heading(r.h)],
    ['ETA', state.gs > 2 ? Math.ceil(distance(state, r) / state.gs / 60) + ' min' : '—'],
  ]);
}
$('map').onclick = $('mini').onclick = () => {
  $('dest').value = dest.code;
  setRunways(dest.code, 'arrival', dest.id);
  navPreview();
  show('gps', 'gps');
};
$('chart').onclick = (e) => {
  const box = e.currentTarget.getBoundingClientRect();
  const p = {
    x: (((e.clientX - box.left) / box.width - 0.5) * extent * 2 * 500) / 325,
    z: ((e.clientY - box.top) / box.height - 0.5) * extent * 2,
  };
  $('dest').value = airports.slice().sort((a, b) => distance(p, a) - distance(p, b))[0].code;
  $('dest').onchange();
};
$('dest').onchange = () => {
  setRunways($('dest').value, 'arrival');
  navPreview();
};
$('arrival').onchange = navPreview;
function setRoute(target) {
  dest = target;
  if (state.final && state.final !== dest) state.final = null;
  if (state.ap) state.ap.dest = dest;
  refresh();
}
$('direct').onclick = () => {
  setRoute(selectedRunway('dest', 'arrival'));
  panel.close();
  lesson?.action('route');
};
$('navAP').onclick = () => {
  setRoute(selectedRunway('dest', 'arrival'));
  systems();
};
function weatherValues() {
  $('windVal').textContent = $('speed').value + ' KT';
  $('fromVal').textContent = $('from').value + '°';
}
$('weather').onclick = $('wind').onclick = () => {
  $('time').value = prefs.light;
  $('sky').value = prefs.kind;
  $('from').value = prefs.from;
  $('speed').value = prefs.wind;
  weatherValues();
  show('climate', 'weather');
};
$('sky').onchange = () => {
  const w = atmosphere($('sky').value);
  $('speed').value = w.wind;
  $('from').value = w.from;
  weatherValues();
};
$('speed').oninput = $('from').oninput = weatherValues;
$('apply').onclick = () => {
  Object.assign(prefs, {
    light: $('time').value,
    kind: $('sky').value,
    wind: +$('speed').value,
    from: +$('from').value,
  });
  save();
  state.weather = simWeather();
  refresh();
  panel.close();
};
function systems() {
  const s = state;
  stats('telemetry', [
    ['fuel', Math.round(s.fuel) + ' kg'],
    ['rate', Math.round(s.burn || 0) + ' kg/h'],
    ['endurance', s.burn ? Math.round((s.fuel / s.burn) * 60) + ' min' : '—'],
    ['weight', Math.round(mass(s)) + ' kg'],
    ['TAS', Math.round(s.speed * kt) + ' KT'],
    ['GS', Math.round(s.gs * kt) + ' KT'],
    ['AGL', Math.round(s.agl * ft) + ' FT'],
    ['VS', Math.round(s.vs * ft * 60) + ' FT/M'],
    ['VS₀', Math.round(indicated(s, stallSpeed(s)) * kt) + ' KT'],
    ['LAT', coordinates(s).lat.toFixed(4) + '°'],
    ['LON', coordinates(s).lon.toFixed(4) + '°'],
  ]);
  const selected = targets(s, dest);
  $('alt').value = clamp(Math.round(selected.altitude / 100) * 100, 100, 40000);
  const limits = speedLimits(s);
  [$('ias').min, $('ias').max] = limits;
  $('ias').value = clamp(Math.round(selected.speed), ...limits);
  $('course').value = selected.nav ? 'track' : 'hold';
  $('hdgTarget').value = ((Math.round(selected.h / rad) % 360) + 360) % 360;
  $('course').onchange();
  $('engage').textContent = t(s.ap ? 'disengage' : 'engage');
  $('engage').disabled = s.ground || !!s.fail;
  $('fill').disabled = !s.ground || s.gs > 0.5 || !!s.fail;
  $('landingLights').classList.toggle('active', s.lights);
  show('avionics', 'systems');
}
$('course').onchange = () => {
  $('hdgField').hidden = $('course').value !== 'hold';
};
function toggleAP(custom = false) {
  if (state.ap) disconnect(state);
  else {
    const selected = custom
      ? {
          nav: $('course').value !== 'hold',
          speed: +$('ias').value,
          altitude: +$('alt').value,
          h: +$('hdgTarget').value * rad,
        }
      : targets(state, dest);
    engageSelected(state, dest, selected);
  }
  deck?.invalidate();
  refresh();
}
$('systems').onclick = $('fuel').onclick = systems;
$('fill').onclick = () => {
  state.fuel = state.a.tank;
  systems();
  refresh();
};
$('landingLights').onclick = () => {
  state.lights = !state.lights;
  systems();
};
$('engage').onclick = () => {
  toggleAP(true);
  panel.close();
};
$('ap').onclick = () => toggleAP();
$('lights').onclick = () => {
  state.lights = !state.lights;
  refresh();
};
$('gear').onclick = () => {
  if (!state.ground && !state.a.fixed) state.gearDown = !state.gearDown;
  refresh();
};
$('flaps').onclick = () => {
  state.flaps = (state.flaps + 1) % 4;
  refresh();
};
$('throttle').oninput = (e) => {
  setThrottle(state, +e.target.value / 100);
  refresh();
};
$('brake').onpointerdown = (e) => {
  e.currentTarget.setPointerCapture(e.pointerId);
  braking = brakeTap = true;
};
$('brake').onlostpointercapture = () => (braking = false);
function adjustTrim(amount) {
  disconnect(state);
  state.final = null;
  state.trim = clamp(state.trim + amount, -4, 14);
}
for (const sign of [-1, 1])
  $(sign < 0 ? 'trimDown' : 'trimUp').onclick = () => {
    adjustTrim(sign * 0.25);
    refresh();
  };
function deckAction(id, change, index) {
  if (id === 'brake' && !change) {
    braking = false;
    return;
  }
  if (id.startsWith('pedal') && !change) {
    pedal = 0;
    return;
  }
  if (
    panel.open ||
    state.fail ||
    (lesson &&
      id !== 'map' &&
      !(id === 'brake' && lesson.braking) &&
      !(id === 'throttle' && !lesson.locked && !lesson.braking))
  )
    return;
  if (id === 'brake') {
    braking = true;
    brakeTap = running;
  } else if (id.startsWith('pedal')) pedal = id === 'pedalL' ? -1 : 1;
  else if (id === 'flaps' && change) state.flaps = clamp(state.flaps + change, 0, 3);
  else if (id === 'sync') linkThrottles(state, !state.linked);
  else if (id === 'throttle') {
    const current = state.engines[index]?.throttle ?? state.throttle;
    setThrottle(state, (Math.round(current * 100) + change) / 100, index);
  } else if (id === 'trim') {
    adjustTrim(change);
  } else if (id === 'hdg' || id === 'speed' || id === 'altitude') {
    const selected = targets(state, dest);
    if (id === 'hdg') selectTarget(state, dest, 'h', (Math.round(selected.h / rad) + change) * rad);
    else {
      const snap = id === 'speed' ? 1 : 100;
      selectTarget(state, dest, id, Math.round(selected[id] / snap) * snap + change);
    }
  } else if (id === 'nav' || id === 'hold') selectTarget(state, dest, 'nav', id === 'nav');
  else $(id)?.click();
  deck.invalidate();
  refresh();
}
function syncSound() {
  $('volume').value = prefs.volume;
  $('volVal').textContent = prefs.volume + '%';
  $('mute').textContent = t(prefs.volume ? 'mute' : 'unmute');
  icon($('sound').firstElementChild, prefs.volume ? 'volume' : 'mute');
}
$('sound').onclick = () => {
  sound.start();
  syncSound();
  show('audio', 'sound');
};
$('volume').oninput = (e) => {
  prefs.volume = +e.target.value;
  syncSound();
  save();
};
$('mute').onclick = () => {
  prefs.volume = prefs.volume ? 0 : 45;
  syncSound();
  save();
  panel.close();
};
// Keep the player's aircraft and flight plan unmodified throughout a lesson.
let savedFlight;
function practicePosition(position) {
  if (position === 'runway' || position === 'air') {
    state = lessonFlight(position);
    dest = airports[1].strips[0];
  } else {
    state = lessonFlight(position === 'rollout' ? 'runway' : 'final', dest);
    if (position === 'rollout') {
      state.gs = state.speed = 21;
      state.landed = true;
      state.touch = -1;
    }
  }
  setCamera(false);
  clearControls();
}
function lessonUI(active) {
  document.body.classList.toggle('training', active);
  $('coach').hidden = !active;
  for (const id of [
    'fields',
    'world',
    'hangar',
    'mode',
    'weather',
    'wind',
    'systems',
    'fuel',
    'navAP',
    'gpsFields',
    'trimUp',
    'trimDown',
  ])
    $(id).disabled = active;
  if (!active) document.querySelector('.focusControl')?.classList.remove('focusControl');
}
function finishLesson(completed) {
  if (completed) {
    prefs.learned = true;
    save();
  }
  ({ state, dest, started, orbit, elevation, zoom, cabin } = savedFlight);
  savedFlight = lesson = null;
  deck.reset();
  deckControls(false);
  document.body.classList.toggle('cabin', cabin);
  $('view').style.cursor = '';
  $('camera').classList.toggle('active', cabin);
  $('camera').setAttribute('aria-pressed', String(cabin));
  lessonUI(false);
  setPlane();
  pause();
}
function beginLesson() {
  if (!loaded) return;
  if (panel.open) panel.close();
  if (!lesson) savedFlight = { state, dest, started, orbit, elevation, zoom, cabin };
  practicePosition('runway');
  setPlane();
  lessonUI(true);
  lesson = flightLesson({
    t: (key) => t(key),
    reposition: practicePosition,
    finish: finishLesson,
    enterCabin: () => {
      if (!cabin || deckMode) setCamera(true);
    },
  });
  lesson.render();
  start();
}
$('learn').onclick = beginLesson;
$('leave').onclick = () => finishLesson(lesson.complete);
$('continueLesson').onclick = () => {
  if (lesson.complete) finishLesson(true);
  else if (!running) start();
  else {
    lesson.skip(state);
    refresh();
  }
};
const shortcuts = {
  KeyV: 'world',
  KeyX: 'inspect',
  KeyB: 'fields',
  KeyC: 'camera',
  KeyH: 'hangar',
  KeyK: 'weather',
  KeyM: 'map',
  KeyI: 'systems',
  KeyF: 'flaps',
  KeyG: 'gear',
  KeyL: 'lights',
  KeyZ: 'ap',
};
const controls = [
  'KeyW',
  'KeyS',
  'KeyA',
  'KeyD',
  'KeyQ',
  'KeyE',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'BracketLeft',
  'BracketRight',
  'Space',
];
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === '?' || e.key === 'F1') {
    e.preventDefault();
    if (!e.repeat) {
      if (panel.open) panel.close();
      else $('help').click();
    }
    return;
  }
  if (panel.open || !loaded || e.target instanceof HTMLSelectElement) return;
  const code = e.code;
  if (cabin && (code === 'PageUp' || code === 'PageDown')) {
    e.preventDefault();
    if (!e.repeat) deck.stepFocus(code === 'PageUp' ? -1 : 1);
    return;
  }
  if (!controls.includes(code) && !shortcuts[code] && !['KeyP', 'Enter', 'Escape'].includes(code)) return;
  if (code === 'Enter' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible')) return;
  e.preventDefault();
  if (e.repeat) return;
  if (code === 'Escape' && cabin && deck?.shifted) {
    deck.inspect();
    return;
  }
  if (shortcuts[code]) $(shortcuts[code]).click();
  else if (code === 'KeyP' || code === 'Enter') {
    if (running) pause();
    else start();
  } else if (code === 'Escape') pause();
  else {
    if (!running && !state.fail) start();
    if (code === 'Space' && running) brakeTap = true;
    keys.add(code);
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => {
  if (running) pause();
  clearControls();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
$('view').onpointerdown = (e) => {
  if (!loaded) return;
  e.target.setPointerCapture(e.pointerId);
  $('deckHint').hidden = true;
  if (cabin && deck.down(e, running)) return;
  if (cabin && !running && !state.fail) start();
  if ((cabin || e.pointerType !== 'mouse') && running) {
    if (stick) return;
    stick = { pointer: e.pointerId, x: e.clientX, y: e.clientY, pitch: 0, bank: 0 };
    const el = $('stick');
    el.hidden = false;
    el.style.left = e.offsetX - 50 + 'px';
    el.style.top = e.offsetY - 50 + 'px';
  } else drag = { x: e.clientX, y: e.clientY, orbit, elevation };
};
function deckHint(e, hit, adjusting = false) {
  const hint = $('deckHint'),
    view = $('view');
  view.style.cursor = hit?.dial ? 'ns-resize' : hit ? 'pointer' : 'grab';
  hint.hidden = !hit;
  if (!hit) return;
  let text;
  if (hit.focus) {
    text = t('instrument_' + hit.id) + ' · ' + t(hit.id === deckMode ? 'pilotView' : 'enlarge');
  } else {
    let key = 'switch_' + hit.id;
    if (hit.id === 'sync' && !state.linked) key = 'switch_relink';
    if (hit.id === 'rose' && deck.rose) key = 'switch_arc';
    text = t(key);
    if (hit.id === 'brake') text = t(brakeMode(state)) + ' · ' + text;
    if (hit.dial) {
      const sel = targets(state, dest);
      if (hit.id === 'throttle' && !state.linked) text += ' ' + (hit.index + 1);
      const values = {
        altitude: Math.round(sel.altitude) + ' FT',
        speed: Math.round(sel.speed) + ' KT',
        hdg: heading(sel.h),
        range: deck.range + ' NM',
        trim: state.trim.toFixed(2) + '°',
        flaps: state.flaps,
        throttle: Math.round(effectiveThrottle(state, state.engines[hit.index]?.throttle) * 100) + '%',
      };
      text += ' · ' + values[hit.id] + (adjusting ? '' : ' · ' + t('adjust'));
    } else {
      const key = $(hit.id)?.dataset.key;
      if (key) text += ' · ' + key;
    }
  }
  hint.textContent = text;
  hint.style.left =
    clamp(e.offsetX - hint.offsetWidth / 2, 4, view.clientWidth - hint.offsetWidth - 4) + 'px';
  hint.style.top = Math.max(0, e.offsetY - hint.offsetHeight - 12) + 'px';
}
$('view').onpointermove = (e) => {
  if (cabin) {
    if (deck?.move(e)) {
      if (deck.adjusting) deckHint(e, deck.adjusting, true);
      return;
    }
    if (e.pointerType === 'mouse' && !panel.open && !stick) {
      deckHint(e, deck?.pick(e));
    }
  }
  if (stick?.pointer === e.pointerId) {
    stick.bank = clamp((e.clientX - stick.x) / 45, -1, 1);
    stick.pitch = clamp((stick.y - e.clientY) / 45, -1, 1);
    // A small sideways drift during a vertical swipe isn't a turn.
    if (state.final && Math.abs(stick.bank) < 0.24) stick.bank = 0;
    $('stick').firstElementChild.style.transform =
      'translate(' + stick.bank * 37 + 'px,' + -stick.pitch * 37 + 'px)';
  } else if (drag && !cabin) {
    orbit = drag.orbit - (e.clientX - drag.x) * 0.006;
    elevation = clamp(drag.elevation + (e.clientY - drag.y) * 0.003, -0.23, 1.38);
  }
};
$('view').onpointerleave = () => {
  $('deckHint').hidden = true;
};
$('view').onpointerup = (e) => {
  if (cabin) deck.up(e);
};
$('view').onlostpointercapture = (e) => {
  deck?.up(e, true);
  $('deckHint').hidden = true;
  if (stick && stick.pointer !== e.pointerId) return;
  stick = drag = null;
  $('stick').hidden = true;
};
$('view').onwheel = (e) => {
  e.preventDefault();
  if (cabin) {
    deck.wheel(e);
    const target = deck.pick(e);
    if (target?.dial) deckHint(e, target);
  } else zoom = clamp(zoom * Math.exp(e.deltaY * 0.001), 0.72, 2.65);
};
function pilot() {
  const down = (...names) => Number(names.some((name) => keys.has(name)));
  return {
    power: down('KeyW') - down('KeyS'),
    pitch: stick?.pitch ?? down('ArrowUp') - down('ArrowDown'),
    bank: stick?.bank ?? down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'),
    yaw: pedal || down('KeyE') - down('KeyQ'),
    trim: down('BracketRight') - down('BracketLeft'),
    brake: braking || !!down('Space'),
  };
}
let scale = 1,
  chaseOffset = 0,
  frames = 0,
  elapsed = 0;
function resize() {
  const { clientWidth: w, clientHeight: h } = $('view');
  gpu.setPixelRatio(Math.min(1.6, devicePixelRatio) * scale);
  gpu.setSize(w, h, false);
  cam.aspect = w / h;
  // Where controls must stack above the map, raise the aircraft in frame
  // while keeping the runway at nearly the same screen height.
  chaseOffset = w < 470 ? clamp(((185 + 0.13 * w - 0.4 * h) * 0.81) / h, 0, 0.12) : 0;
  cam.updateProjectionMatrix();
}
let previous = 0,
  time = 0;
function frame(now) {
  const elapsedReal = previous ? (now - previous) * 0.001 : 0,
    dt = Math.min(0.15, elapsedReal);
  previous = now;
  time += dt;
  const s = state,
    live = running && !panel.open;
  const input = !live || lesson?.locked ? {} : lesson?.braking ? { brake: pilot().brake } : pilot();
  if (live) {
    const duration = dt * (lesson?.rate || 1);
    const n = Math.ceil(duration * 100);
    // A keyboard or pointer tap can begin and end between rendered frames.
    for (let i = 0; i < n; i++) {
      if (brakeTap && !input.brake && !lesson?.locked) {
        stepFlight(s, { ...input, brakeTap: true }, duration / n);
      } else stepFlight(s, input, duration / n);
      brakeTap = false;
    }
    lesson?.update(s, input, dt);
    if (!drag) {
      orbit *= Math.exp(-dt * 3.35);
      elevation += (chaseElevation() - elevation) * (1 - Math.exp(-dt * 3.35));
    }
    if (s.fail) {
      if (cabin) deck.reset();
      sound.tick(s, cabin, prefs.volume / 100);
      pause();
    }
  }
  sound.tick(s, cabin, live || active === 'audio' ? prefs.volume / 100 : 0);
  landscape(s);
  model.update(s, time, live ? dt : 0);
  model.group.visible = !cabin;
  const shake = s.weather.turb * 0.003 * Math.sin(time * 13) * Number(live);
  if (cabin) {
    deck.prepare(cam, model.group, s, atlas, dt, shake);
  } else {
    const d = Math.max(s.a.span * 1.48, s.a.length * 1.39) * zoom * Math.max(1, 1.58 / cam.aspect);
    const v = at({ ...s, h: s.h + orbit }, -d);
    const y = Math.max(
      terrain(v.x, v.z) + 1.7,
      s.y + d * (elevation - chaseOffset - Math.sin(s.gamma) * 0.65),
      1.5,
    );
    cam.position.set(v.x, y, v.z);
    cam.rotation.set(
      -Math.atan2(y - s.y, d) + (s.final ? 0.08 : started ? 0.054 : 0.094) - chaseOffset + shake,
      -s.h - orbit,
      -s.bank * 0.17,
      'YXZ',
    );
    cam.fov = 44;
  }
  cam.updateProjectionMatrix();
  sky.paint(cam, s, time, lesson ? 'day' : prefs.light, model.group, scale < 0.79);
  if (cabin) deck.draw(s, dest, input, sky.env, time, dt, lesson ? 'day' : prefs.light);
  if (time - lastUi > 0.05) {
    refresh();
    lastUi = time;
  }
  if (!loaded) {
    loaded = true;
    document.querySelector('nav').inert = false;
    document.body.classList.add('ready');
    if (query.get('plan') === '1') $('fields').click();
  }
  frames++;
  elapsed += elapsedReal;
  if (elapsed > 2.5) {
    const ratio = clamp(scale + (frames / elapsed < 28 ? -0.12 : frames / elapsed > 54 ? 0.04 : 0), 0.57, 1);
    if (scale !== ratio) {
      scale = ratio;
      resize();
    }
    frames = elapsed = 0;
  }
  requestAnimationFrame(frame);
}
async function init() {
  localize();
  gpu = new T.WebGLRenderer({
    canvas: $('view'),
    antialias: true,
    logarithmicDepthBuffer: true,
    powerPreference: 'high-performance',
  });
  gpu.shadowMap.enabled = true;
  gpu.shadowMap.autoUpdate = false;
  gpu.shadowMap.type = T.PCFShadowMap;
  scene = new T.Scene();
  cam = new T.PerspectiveCamera(44, 1, 0.47, 62000);
  resize();
  new ResizeObserver(resize).observe($('view'));
  sky = environment(scene, gpu);
  deck = cockpit($('flightDeck'), deckAction, deckView, (dial) => {
    if (running && !panel.open && prefs.volume) sound.click(dial);
  });
  await loadTerrain();
  atlas = makeChart();
  landscape = await scenery(scene, sky.env);
  reset();
  if (query.get('view') === 'cockpit') setCamera(true);
  landscape(state);
  requestAnimationFrame(frame);
}
init().catch((error) => {
  console.error(error);
  $('loader').textContent = t('error');
});
