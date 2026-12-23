import { Flight, step, clamp } from './flight.js';
import { audio } from './audio.js';
import { instruments } from './instruments.js';
import { translate } from './strings.js';

const $ = (id) => document.getElementById(id);
const key = 'vc.riverStrike3d.v1';
const prefs = { best: 0, sound: true, weather: 'auto', hour: 'auto', view: 'chase' };
const cameras = ['chase', 'high', 'top'];
let lang = navigator.language.slice(0, 2),
  light = false;
try {
  lang = localStorage.getItem('app_lang') || lang;
  light = localStorage.getItem('app_theme') === 'light';
  const saved = JSON.parse(localStorage.getItem(key));
  if (saved) {
    if (Number.isFinite(saved.best)) prefs.best = saved.best;
    prefs.sound = saved.sound !== false;
    if (cameras.includes(saved.view)) prefs.view = saved.view;
    for (const id of ['weather', 'hour'])
      if ([...$(id).options].some((o) => o.value === saved[id])) prefs[id] = saved[id];
  }
} catch {}
if (!['pt', 'ja', 'en'].includes(lang)) lang = 'en';
const t = (id) => translate(lang, id);
function save(k = key, value = JSON.stringify(prefs)) {
  try {
    localStorage.setItem(k, value);
  } catch {}
}
function icon(el, name) {
  const use = el.querySelector('use'),
    href = '#i-' + name;
  if (use.getAttribute('href') !== href) use.setAttribute('href', href);
}
const sound = audio(),
  hud = instruments($),
  game = new Flight(event);
const down = new Set(),
  pointer = { steer: 0, power: 0, fire: false };
let state = 'loading',
  view,
  last = 0,
  clock = 0,
  debt = 0,
  queuedShot = false;
let message = '',
  until = 0,
  stickId = null;
function label(button, text) {
  const el = button.querySelector('span');
  if (el.textContent !== text) el.textContent = text;
}
function environment() {
  const c = view?.climate;
  const weather =
    prefs.weather === 'auto'
      ? c?.rain.value > 0.45
        ? 'rain'
        : c?.snow.value > 0.45
          ? 'snow'
          : 'clear'
      : prefs.weather;
  const hour = prefs.hour === 'auto' ? (c?.night.value > 0.5 ? 'night' : 'day') : prefs.hour;
  label($('skyButton'), t(weather));
  label($('hourButton'), t(hour));
  icon($('skyButton'), weather === 'clear' ? 'sun' : weather);
  icon($('hourButton'), hour);
}
function cause() {
  return t(['island', 'bank', 'empty', 'bridge'].includes(game.cause) ? game.cause : 'collision');
}
function presentation() {
  document.body.dataset.state = state;
  $('start').hidden = state === 'loading' || state === 'playing';
  $('pause').hidden = !['playing', 'paused'].includes(state);
  $('result').hidden = !['over', 'paused'].includes(state);
  $('loading').hidden = state !== 'loading';
  icon($('pause'), state === 'paused' ? 'play' : 'pause');
  label($('start'), t(state === 'over' ? 'retry' : state === 'paused' ? 'resume' : 'start'));
  $('result').querySelector('b').textContent =
    state === 'paused' ? t('paused') : t('result') + ' · ' + cause();
  label($('result'), t('hits') + ' ' + game.kills + ' · ' + t('bridges') + ' ' + game.bridges);
  icon($('sound'), prefs.sound ? 'audio' : 'mute');
  $('sound').setAttribute('aria-pressed', prefs.sound);
  label($('camera'), t(prefs.view));
  document.documentElement.classList.toggle('light', light);
  icon($('theme-switcher'), light ? 'night' : 'sun');
  environment();
}
function localize() {
  document.documentElement.lang = lang;
  $('lang-switcher').value = lang;
  document.querySelectorAll('[data-i]').forEach((el) => (el.textContent = t(el.dataset.i)));
  document.querySelectorAll('[data-hint]').forEach((el) => {
    el.title = t(el.dataset.hint);
    el.setAttribute('aria-label', el.title);
  });
  presentation();
}
function event(name, body) {
  view?.event(name, body);
  sound.event(name, body, game);
  if (name === 'bridge' || (name === 'hit' && body.type === 'fuel')) {
    message = name === 'bridge' ? 'bonus' : 'refill';
    until = clock + 1.34;
  }
  if (name === 'crash' && game.over) {
    state = 'over';
    prefs.best = Math.max(prefs.best, Math.floor(game.score));
    save();
    presentation();
    clear();
  }
}
function clear() {
  down.clear();
  queuedShot = false;
  pointer.steer = pointer.power = 0;
  pointer.fire = false;
  stickId = null;
  $('stick').firstElementChild.style.transform = '';
}
function launch() {
  if (!view || state === 'playing') return;
  if (prefs.sound) sound.unlock();
  if (state !== 'paused') {
    game.reset();
    event('reset', game);
    until = 0;
  }
  state = 'playing';
  last = performance.now();
  debt = 0;
  presentation();
  $('scene').focus({ preventScroll: true });
}
function pause() {
  if (state === 'playing') {
    state = 'paused';
    clear();
    presentation();
    sound.update(game, view.climate, state, prefs.sound);
  } else if (state === 'paused') launch();
}
function help() {
  if ($('guide').open) {
    $('guide').close();
    return;
  }
  if (state === 'playing') pause();
  $('scene').focus({ preventScroll: true });
  $('guide').showModal();
}
function toggleSound() {
  prefs.sound = !prefs.sound;
  if (prefs.sound) sound.unlock();
  presentation();
  save();
}
function camera() {
  prefs.view = cameras[(cameras.indexOf(prefs.view) + 1) % cameras.length];
  presentation();
  save();
}
function theme() {
  light = !light;
  save('app_theme', light ? 'light' : 'dark');
  presentation();
}
$('start').onclick = launch;
$('pause').onclick = pause;
$('camera').onclick = camera;
$('help').onclick = $('close').onclick = help;
$('guide').onclose = () => $('scene').focus({ preventScroll: true });
$('theme-switcher').onclick = theme;
$('sound').onclick = toggleSound;
$('lang-switcher').onchange = (e) => {
  lang = e.target.value;
  save('app_lang', lang);
  localize();
  e.target.blur();
};
for (const id of ['weather', 'hour']) {
  $(id).value = prefs[id];
  $(id).onchange = (e) => {
    prefs[id] = e.target.value;
    save();
    environment();
    e.target.blur();
  };
}
$('expand').hidden = !document.fullscreenEnabled;
$('expand').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $('expand').hidden = true;
  }
};
document.querySelectorAll('header button').forEach((b) => b.addEventListener('click', () => b.blur()));
const playKeys = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'];
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.key === '?') {
    if (!e.repeat) help();
    e.preventDefault();
    return;
  }
  if ($('guide').open || e.target.tagName === 'SELECT') return;
  if (e.target.tagName === 'BUTTON' && ['Enter', 'Space'].includes(e.code)) return;
  if (playKeys.includes(e.code)) {
    e.preventDefault();
    if (state === 'playing') {
      down.add(e.code);
      if (e.code === 'Space' && !e.repeat) queuedShot = true;
    }
    return;
  }
  if (e.repeat) return;
  const action = {
    Enter: launch,
    NumpadEnter: launch,
    KeyP: pause,
    Escape: pause,
    KeyC: camera,
    KeyM: toggleSound,
  }[e.code];
  if (action) {
    e.preventDefault();
    action();
  }
});
window.addEventListener('keyup', (e) => down.delete(e.code));
function pauseOnBlur() {
  if (state === 'playing') {
    if (game.score > prefs.best) {
      prefs.best = Math.floor(game.score);
      save();
    }
    pause();
  }
  clear();
}
window.addEventListener('blur', pauseOnBlur);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pauseOnBlur();
    sound.suspend();
  } else last = performance.now();
});
function drag(e) {
  if (stickId !== e.pointerId) return;
  const rect = $('stick').getBoundingClientRect();
  const x = e.clientX - rect.left - rect.width / 2,
    y = e.clientY - rect.top - rect.height / 2;
  const reach = Math.max(32, Math.hypot(x, y));
  pointer.steer = clamp((x / reach) * 1.22, -1, 1);
  pointer.power = Math.abs(y) < 11 ? 0 : clamp((-y / reach) * 1.22, -1, 1);
  $('stick').firstElementChild.style.transform =
    'translate(' + (x / reach) * 31 + 'px,' + (y / reach) * 31 + 'px)';
}
$('stick').onpointerdown = (e) => {
  stickId = e.pointerId;
  e.currentTarget.setPointerCapture(stickId);
  drag(e);
};
$('stick').onpointermove = drag;
$('stick').onlostpointercapture = () => {
  stickId = null;
  pointer.power = pointer.steer = 0;
  $('stick').firstElementChild.style.transform = '';
};
$('shoot').onpointerdown = (e) => {
  e.currentTarget.setPointerCapture(e.pointerId);
  pointer.fire = queuedShot = true;
};
$('shoot').onlostpointercapture = () => {
  pointer.fire = false;
};
function input() {
  const key = (a, b) => Number(down.has(a) || down.has(b));
  return {
    steer: pointer.steer || key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft'),
    power: pointer.power || key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown'),
    fire: pointer.fire || queuedShot || down.has('Space'),
  };
}
function frame(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  clock += dt;
  if (state === 'playing') {
    const controls = input();
    debt += dt;
    while (debt >= step && state === 'playing') {
      game.tick(step, controls);
      queuedShot = false;
      debt -= step;
    }
  }
  view.render(game, prefs, state, dt);
  hud(game, view, state, prefs.best, lang, clock);
  sound.update(game, view.climate, state, prefs.sound);
  environment();
  const note =
    state !== 'playing'
      ? ''
      : game.respawn > 0
        ? cause()
        : clock < until
          ? t(message)
          : game.fuel <= 50
            ? t('low')
            : '';
  if ($('notice').textContent !== note) $('notice').textContent = note;
  requestAnimationFrame(frame);
}
localize();
try {
  const { createView } = await import('./view.js');
  view = createView($('scene'));
  state = 'ready';
  presentation();
  last = performance.now();
  requestAnimationFrame(frame);
} catch (e) {
  console.error(e);
  $('loading').querySelector('i').hidden = true;
  $('loading').querySelector('span').dataset.i = 'error';
  localize();
}
