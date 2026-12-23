import { LEVELS, course, today } from './courses.js';
import { translator } from './strings.js';
import { icon, stars } from './icons.js';
import { sound } from './audio.js';
import { canRecord, record } from './clip.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const audio = sound();
const storageKey = 'vc.duckfall.v1';
function load(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function store(key, data) {
  try {
    localStorage.setItem(key, data);
  } catch {
    /* Play without a profile. */
  }
}
// The desktop hides both switches, even before it has saved a preference.
let desktop;
try {
  if (window.parent !== window) desktop = window.parent.OS;
} catch {
  // Other embeds can be cross-origin.
}
let lang = desktop?.lang || load('app_lang') || navigator.language.slice(0, 2);
if (!['en', 'pt', 'ja'].includes(lang)) lang = 'en';
let t = translator(lang);
const profile = { best: {}, level: 1, sound: true };
try {
  const data = JSON.parse(load(storageKey));
  if (data?.level >= 1 && data.level <= LEVELS && Number.isInteger(data.level)) profile.level = data.level;
  if (data?.best && typeof data.best === 'object') profile.best = data.best;
  if (typeof data?.sound === 'boolean') profile.sound = data.sound;
} catch {}
const save = () => store(storageKey, JSON.stringify(profile));
audio.set(profile.sound);
let theme = (desktop?.theme || load('app_theme')) === 'dark' ? 'dark' : 'light';
let view, Round, STEP, link, readLink, level, round, playback;
let recording,
  visitor = false;
let pointer = null,
  aim,
  state = 'loading',
  finishTick,
  slowUntil,
  toastTimer;
let then = 0,
  accumulator = 0;
const keys = new Set();

function name(id) {
  if (id.length === 8) {
    const date = new Date(+id.slice(0, 4), +id.slice(4, 6) - 1, +id.slice(6));
    return date.toLocaleDateString(lang, { month: 'short', day: 'numeric' });
  }
  return t('level', { n: id.padStart(2, '0') });
}
function labels() {
  t = translator(lang);
  document.documentElement.lang = lang;
  document.documentElement.dataset.theme = theme;
  $('lang-switcher').value = lang;
  $('audio').querySelector('i').dataset.icon = profile.sound ? 'volume' : 'mute';
  $('audio').setAttribute('aria-pressed', profile.sound);
  $('theme-switcher').querySelector('i').dataset.icon = theme === 'light' ? 'moon' : 'sun';
  document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
  document.querySelectorAll('[data-t]').forEach((el) => (el.textContent = t(el.dataset.t)));
  document.querySelectorAll('[data-label]').forEach((el) => {
    el.title = t(el.dataset.label);
    el.setAttribute('aria-label', el.title);
  });
  $('counter').querySelector('i').innerHTML = icon('duck');
  canvas.setAttribute('aria-label', t('goal'));
  if (round) {
    hud();
    if (state === 'result') outcome();
  }
}
function hud() {
  $('stage').textContent = name(level.id);
  $('progress').textContent = round.saved + ' / ' + level.ducks;
  $('counter').setAttribute('aria-label', t('saved') + ' ' + $('progress').textContent);
  $('ammo').innerHTML = Array.from(
    { length: level.balls },
    (_, i) => '<i class="' + (i < round.remaining ? 'orb' : 'spent') + '"></i>',
  ).join('');
  $('ammo').setAttribute('aria-label', t('ammo') + ' ' + round.remaining);
  $('campaign').setAttribute('aria-pressed', !level.daily);
  $('daily').setAttribute('aria-pressed', level.daily);
}
function mode(next) {
  state = document.body.dataset.state = next;
  $('loading').hidden = !!round;
  $('hud').hidden = !round;
  $('result').hidden = next !== 'result';
  $('myTurn').hidden = next !== 'watch';
  $('retry').hidden = next === 'result';
  $('reticle').hidden = next !== 'play';
  pointer = null;
  keys.clear();
}
function start(id, shots = null, fromLink = false) {
  recording?.(false);
  recording = null;
  $('myTurn').querySelector('span').dataset.t = 'try';
  $('myTurn').querySelector('span').textContent = t('try');
  if (!fromLink && readLink(location.hash))
    history.replaceState(null, '', location.pathname + location.search);
  level = course(String(id));
  playback = shots?.length && shots.length <= level.balls ? shots : null;
  visitor = !!playback && fromLink;
  if (!playback && !level.daily) {
    profile.level = Number(level.id);
    save();
  }
  view.reset(level, !!playback);
  round = new Round(level, event);
  accumulator = then = slowUntil = 0;
  aim = { x: 0, y: 3.6 };
  $('toast').hidden = true;
  if (playback) round.ticks = Math.max(0, playback[0][0] - 65);
  mode(playback ? 'watch' : 'play');
  hud();
  canvas.focus({ preventScroll: true });
}

function event(kind, b) {
  view.event(kind, b);
  audio.play(kind, b);
  if (kind === 'shot' || (kind === 'splash' && b.part.kind === 'duck')) hud();
  if (kind === 'break') slowUntil = round.ticks + (playback ? 40 : 13);
  if (kind === 'win' || kind === 'lose') {
    finishTick = round.ticks;
    mode('settle');
    if (!playback && kind === 'win') {
      const best = profile.best[level.id];
      if (
        !best ||
        round.stars > best.stars ||
        (round.stars === best.stars &&
          (round.shots.length < best.throws ||
            (round.shots.length === best.throws && round.broken > best.broken)))
      ) {
        profile.best[level.id] = { stars: round.stars, throws: round.shots.length, broken: round.broken };
        save();
      }
    }
  }
}
function completed() {
  return Array.from({ length: LEVELS }, (_, i) => profile.best[i + 1]).every(Boolean);
}
function outcome() {
  const won = round.end === 'win';
  const best = profile.best[level.id];
  $('outcome').textContent = t(
    !won
      ? 'lose'
      : !playback && level.id === String(LEVELS) && completed()
        ? 'finish'
        : round.stars === 3
          ? 'perfect'
          : 'win',
  );
  $('stars').innerHTML = stars(round.stars);
  $('stats').innerHTML = [
    ['throws', round.shots.length],
    ['glass', round.broken],
    ['best', best?.throws],
  ]
    .filter(([, n]) => n !== undefined)
    .map(([key, n]) => '<span>' + t(key) + ' <strong>' + Number(n) + '</strong></span>')
    .join('');
  $('again').hidden = visitor || !won;
  $('video').hidden = !won || !canRecord(canvas);
  $('watch').hidden = $('share').hidden = !won;
  $('next').querySelector('span').textContent = t(
    visitor ? 'try' : !won ? 'retry' : level.daily || +level.id === LEVELS ? 'levels' : 'next',
  );
}
function advance() {
  if (visitor || round.end === 'lose') start(level.id);
  else if (level.daily || +level.id === LEVELS) picker();
  else start(+level.id + 1);
}
function picker() {
  const grid = $('levels');
  grid.replaceChildren();
  let total = 0;
  for (let i = 1; i <= LEVELS; i++) {
    const count = profile.best[i]?.stars || 0;
    total += count;
    const btn = document.createElement('button');
    btn.innerHTML = String(i).padStart(2, '0') + '<span>' + stars(count) + '</span>';
    btn.setAttribute('aria-label', name(String(i)) + ' · ★ ' + count + '/3');
    btn.setAttribute('aria-current', String(i) === level.id);
    btn.onclick = () => {
      $('picker').close();
      start(i);
    };
    grid.append(btn);
  }
  $('total').innerHTML = icon('star') + total + ' / ' + LEVELS * 3;
  $('dailyBest').innerHTML = stars(profile.best[today()]?.stars || 0);
  openDialog('picker');
}

function toast(msg) {
  $('toast').textContent = msg;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('toast').hidden = true), 2100);
}
async function copy(url) {
  try {
    await navigator.clipboard.writeText(url);
    $('clipboard').close();
    toast(t('copied'));
  } catch {
    $('url').value = url;
    if (!$('clipboard').open) openDialog('clipboard');
    $('url').select();
  }
}
async function share() {
  const url = new URL(location.pathname, location.href);
  url.hash = link(level.id, round.shots);
  const text = t(round.shots.length === 1 ? 'oneShot' : 'challenge', {
    level: name(level.id),
    n: round.shots.length,
  });
  if (navigator.share && matchMedia('(pointer:coarse)').matches) {
    try {
      await navigator.share({ title: 'Duckfall', text, url: url.href });
      return;
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  await copy(url.href);
}
function openDialog(id) {
  keys.clear();
  pointer = null;
  $(id).showModal();
}
function toggleHelp() {
  if ($('guide').open) $('guide').close();
  else if (!document.querySelector('dialog[open]')) openDialog('guide');
}
function toggleSound() {
  profile.sound = !profile.sound;
  audio.set(profile.sound);
  audio.unlock();
  audio.play('ui');
  save();
  labels();
}
function throwBall() {
  if (state !== 'play' || !round.canThrow) return;
  audio.unlock();
  round.shoot(aim.x, aim.y);
  $('reticle').hidden = true;
}

function bind() {
  $('campaign').onclick = () => (level.daily ? start(profile.level) : picker());
  $('daily').onclick = () => start(today());
  $('today').onclick = () => {
    $('picker').close();
    start(today());
  };
  $('choose').onclick = picker;
  $('again').onclick = $('retry').onclick = $('myTurn').onclick = () => start(level.id);
  $('watch').onclick = () => start(level.id, round.shots, visitor);
  $('video').onclick = () => {
    audio.unlock();
    start(level.id, round.shots, visitor);
    recording = record(canvas, audio, 'Duckfall-' + level.id, () => toast(t('failed')));
    if (recording) {
      $('myTurn').querySelector('span').dataset.t = 'cancel';
      $('myTurn').querySelector('span').textContent = t('cancel');
    }
  };
  $('next').onclick = advance;
  $('share').onclick = share;
  $('copy').onclick = () => copy($('url').value);
  $('fullscreen').hidden = !document.fullscreenEnabled;
  $('fullscreen').onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  };
  $('audio').onclick = () => {
    toggleSound();
    canvas.focus();
  };
  window.addEventListener('pointerdown', () => audio.unlock(), { passive: true });
  window.addEventListener('blur', () => {
    keys.clear();
    pointer = null;
  });
  new ResizeObserver(() => view.resize()).observe(canvas);
  const locate = (e) => {
    const box = canvas.getBoundingClientRect();
    const u = (e.clientX - box.left) / box.width,
      v = (e.clientY - box.top) / box.height;
    aim = view.aim(u, v);
    return u >= 0 && u <= 1 && v >= 0 && v <= 1;
  };
  canvas.onpointerdown = (e) => {
    if (state !== 'play' || !round.canThrow || e.button !== 0 || pointer !== null) return;
    pointer = e.pointerId;
    canvas.setPointerCapture(pointer);
    locate(e);
  };
  canvas.onpointermove = (e) => {
    if (state === 'play' && (e.pointerId === pointer || (e.pointerType === 'mouse' && pointer === null)))
      locate(e);
  };
  canvas.onpointerup = (e) => {
    if (pointer !== e.pointerId) return;
    pointer = null;
    if (locate(e)) throwBall();
    else aim = { x: 0, y: 3.6 };
  };
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    if (e.pointerId === pointer) pointer = null;
  };
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '?' && !e.repeat) {
      e.preventDefault();
      toggleHelp();
      return;
    }
    if (document.querySelector('dialog[open]') || e.target.matches('select,input')) return;
    if (e.code.startsWith('Arrow')) {
      e.preventDefault();
      keys.add(e.code);
      canvas.focus();
    } else if (!e.repeat) {
      if (e.code === 'KeyR') start(level.id);
      if (e.code === 'KeyM') toggleSound();
      if (e.key === 'Escape' && state === 'watch') start(level.id);
      if ((e.code === 'Space' || e.code === 'Enter') && !e.target.closest('button')) {
        e.preventDefault();
        if (state === 'result') advance();
        else if (state === 'watch') start(level.id);
        else throwBall();
      }
    }
  });
  document.addEventListener('keyup', (e) => keys.delete(e.code));
  document.addEventListener('visibilitychange', () => {
    then = 0;
    keys.clear();
  });
}
function steer(dt) {
  if (!keys.size) return;
  const move = (a, b) => dt * 5.1 * (Number(keys.has(a)) - Number(keys.has(b)));
  const bounds = view.aim(0.97, 0.05);
  aim.x = Math.max(-bounds.x, Math.min(bounds.x, aim.x + move('ArrowRight', 'ArrowLeft')));
  aim.y = Math.max(-0.8, Math.min(bounds.y, aim.y + move('ArrowUp', 'ArrowDown')));
}

function step() {
  if (playback && !round.end) {
    const shot = playback[round.shots.length];
    if (shot && shot[0] === round.ticks) round.shoot(shot[1], shot[2]);
    // Skip waiting for the player after a collapse, preserving the phase
    // of the moving shields. Keep stepping while any blocks are moving.
    if (shot && shot[0] - round.ticks > 120 && round.shots.length && round.resting)
      round.ticks = shot[0] - 75;
    if (!shot && round.ticks > playback.at(-1)[0] + 780) {
      start(level.id);
      return;
    }
  }
  round.step();
  if (round.end && round.ticks - finishTick > (recording ? 132 : 93)) {
    recording?.(true);
    recording = null;
    mode('result');
    outcome();
  }
}
function frame(now) {
  const dt = then ? Math.min(0.08, (now - then) * 0.001) : 0;
  then = now;
  if (!document.hidden && !document.querySelector('dialog[open]')) {
    if (state === 'play') steer(dt);
    const rate = round.ticks < slowUntil ? (playback ? 0.32 : 0.53) : 1;
    if (state !== 'result') accumulator += dt * rate;
    while (accumulator >= STEP && state !== 'result') {
      accumulator -= STEP;
      step();
    }
    const show = state === 'play' && round.canThrow;
    $('reticle').hidden = !show;
    if (show) {
      const { u, v } = view.project(aim.x, aim.y);
      $('reticle').style.left = u * 100 + '%';
      $('reticle').style.top = v * 100 + '%';
    }
    view.draw(dt * rate, aim, show);
  }
  requestAnimationFrame(frame);
}

$('help').onclick = toggleHelp;
document
  .querySelectorAll('[data-close]')
  .forEach((btn) => (btn.onclick = () => btn.closest('dialog').close()));
document.querySelectorAll('dialog').forEach((d) => (d.onclose = () => canvas.focus()));
$('lang-switcher').onchange = (e) => {
  lang = e.target.value;
  store('app_lang', lang);
  labels();
  canvas.focus();
};
$('theme-switcher').onclick = () => {
  theme = theme === 'light' ? 'dark' : 'light';
  store('app_theme', theme);
  labels();
  canvas.focus();
};
labels();
async function init() {
  try {
    const [sim, links, graphics] = await Promise.all([
      import('./physics.js'),
      import('./replay.js'),
      import('./view.js'),
    ]);
    ({ Round, STEP } = sim);
    ({ link, readLink } = links);
    view = graphics.createView(canvas);
    const open = () => {
      const entry = readLink(location.hash);
      start(entry?.id || profile.level, entry?.shots, true);
    };
    window.addEventListener('hashchange', open);
    open();
    bind();
    frame(0);
  } catch (err) {
    console.error(err);
    $('loading').hidden = false;
    $('loading').querySelector('span').dataset.t = 'error';
    labels();
    $('loading').querySelector('div').hidden = true;
  }
}
init();
