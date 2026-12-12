'use strict';

const $ = (id) => document.getElementById(id);
const one = (selector) => document.querySelector(selector);
const all = (selector) => document.querySelectorAll(selector);
const languages = ['en', 'pt', 'ja'];
const cards = {
  kamakura: 'japan',
  rio: 'brazil',
  lofoten: 'norway',
  provence: 'france',
  mara: 'kenya',
  lisbon: 'portugal',
};
const key = 'vc.postcards.v1';
const prefs = {
  id: 'kamakura',
  size: 54,
  level: 'easy',
  cloth: 'walnut',
  sound: false,
  tiltPreview: true,
  tiltPlay: true,
  saves: {},
  times: {},
};
let lang = navigator.language.slice(0, 2),
  theme = 'light';
try {
  Object.assign(prefs, JSON.parse(localStorage.getItem(key)));
  // Migrate the previous default felt surface once. Keep selected colors and saved puzzles.
  if (!prefs.studio && prefs.cloth === 'jade') prefs.cloth = 'walnut';
  prefs.studio = true;
  lang = localStorage.getItem('app_lang') || lang;
  if (localStorage.getItem('app_theme') === 'dark') theme = 'dark';
} catch {}
if (!languages.includes(lang)) lang = 'en';
const t = (k) => (k ? words[k][languages.indexOf(lang)] : '');
const title = (id) => [t(id), t(cards[id])].filter(Boolean).join(' · ');
const gameKey = () => [prefs.id, prefs.size, prefs.level].join('/');
const source = (id) => (id === 'photo' ? photoUrl : textureSource('art/' + id + '.webp'));
const puzzle = new Puzzle($('table'), changed, sound);
let photoUrl,
  playing = false,
  busy = false,
  elapsed = 0,
  started = 0;
let toastTimer,
  audio,
  loadId = 0;
const tilted = () => (playing ? prefs.tiltPlay : prefs.tiltPreview);
const finished = () => playing && puzzle.groups.length === 0;

function toast(text) {
  clearTimeout(toastTimer);
  $('toast').textContent = text;
  $('toast').hidden = false;
  toastTimer = setTimeout(() => ($('toast').hidden = true), 3000);
}
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify(prefs));
  } catch {
    toast(t('failed'));
  }
}
function info(el, text) {
  el.setAttribute('aria-label', text);
  el.title = text;
}
function pressed(id, value) {
  $(id).setAttribute('aria-pressed', value);
}
function sound(which) {
  if (!prefs.sound || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume();
  const notes = which === 'win' ? [523, 659, 784, 1047] : which === 'snap' ? [695, 1010] : [523];
  const duration = which === 'win' ? 0.5 : 0.09;
  notes.forEach((frequency, i) => {
    const oscillator = audio.createOscillator(),
      gain = audio.createGain();
    const start = audio.currentTime + i * (duration === 0.5 ? 0.12 : 0.024);
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.96, start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.13, start + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + duration);
  });
}
function tools() {
  $('sound').innerHTML = icon(prefs.sound ? 'on' : 'off');
  info($('sound'), t(prefs.sound ? 'off' : 'on'));
  $('theme-switcher').innerHTML = icon(theme);
  $('screen').hidden = !document.fullscreenEnabled;
  const mode = document.fullscreenElement ? 'exit' : 'expand';
  $('screen').innerHTML = icon(mode);
  info($('screen'), t(mode));
  pressed(
    'tilt',
    puzzle.studio && puzzle.view && puzzle.preview !== playing ? puzzle.view.pitch > 0.001 : tilted(),
  );
  pressed('guide', !!puzzle.guide);
  pressed('edges', !!puzzle.edges);
  $('rotate').hidden = prefs.level !== 'expert';
  if (playing) {
    $('count').textContent = puzzle.locked.length + ' / ' + prefs.size;
    $('bar').max = prefs.size;
    $('bar').value = puzzle.locked.length;
    for (const id of ['rotate', 'shuffle', 'edges', 'hint', 'pause', 'guide']) $(id).disabled = finished();
    $('edges').disabled = !puzzle.groups.some((g) => g.ids.some((id) => puzzle.pieces[id].edge));
  }
}
function setLocale() {
  document.documentElement.lang = lang;
  document.documentElement.dataset.theme = theme;
  document.title = t('name');
  $('lang-switcher').value = lang;
  all('[data-t]').forEach((el) => (el.textContent = t(el.dataset.t)));
  all('[data-tip]').forEach((el) => info(el, t(el.dataset.tip)));
  $('table').removeAttribute('title');
  $('photos').removeAttribute('title');
  for (const option of $('size').options) option.textContent = option.value + t('pieces');
  selection();
  tools();
  if (!puzzle.studio) {
    one('#tilt span').textContent = '2D';
    info($('tilt'), t('flat'));
    one('#manual [data-t="move"]').textContent = t('flat') + ' ' + t('pan');
  }
}

function selection() {
  $('destination').textContent = t(prefs.id);
  $('country').textContent = t(cards[prefs.id]);
  $('size').value = prefs.size;
  $('level').value = prefs.level;
  $('cloth').value = prefs.cloth;
  one('main').dataset.cloth = prefs.cloth;
  all('.options select').forEach(
    (select) => (select.previousElementSibling.textContent = select.selectedOptions[0].textContent),
  );
  const save = prefs.saves[gameKey()];
  one('#start span').textContent = t(save ? 'resume' : 'start');
  $('start').title = save ? save.locked.length + ' / ' + prefs.size : t('start');
  $('photos').replaceChildren();
  for (const id of Object.keys(cards)) {
    const b = document.createElement('button');
    const img = new Image();
    img.src = id === 'photo' ? photoUrl : 'art/' + id + '-small.webp';
    img.alt = '';
    b.append(img);
    info(b, title(id));
    b.setAttribute('aria-pressed', id === prefs.id);
    b.classList.toggle(
      'done',
      Object.keys(prefs.times).some((k) => k.startsWith(id + '/')),
    );
    b.onclick = () => choose(id);
    $('photos').append(b);
  }
}
function library() {
  $('grid').replaceChildren();
  for (const id of Object.keys(cards)) {
    const button = document.createElement('button'),
      img = new Image();
    img.src = source(id);
    img.alt = '';
    const label = document.createElement('span'),
      detail = document.createElement('small');
    label.textContent = title(id);
    const latest = Object.keys(prefs.saves)
      .reverse()
      .find((k) => k.startsWith(id + '/'));
    if (latest) {
      const [, size, level] = latest.split('/');
      detail.textContent =
        t('resume') + ' · ' + prefs.saves[latest].locked.length + ' / ' + size + ' · ' + t(level);
    } else if (Object.keys(prefs.times).some((k) => k.startsWith(id + '/')))
      detail.textContent = '✓ ' + t('complete');
    button.append(img, label, detail);
    button.onclick = () => {
      $('library').close();
      if (latest) {
        const [, size, level] = latest.split('/');
        prefs.size = Number(size);
        prefs.level = level;
      }
      choose(id);
    };
    $('grid').append(button);
  }
  $('remove').hidden = !photoUrl;
  openModal('library');
}

async function choose(id) {
  const ticket = ++loadId;
  playing = false;
  busy = true;
  document.body.classList.remove('playing');
  $('start').disabled = true;
  prefs.id = id;
  selection();
  tools();
  const image = new Image();
  image.src = source(id);
  try {
    await image.decode();
    if (ticket !== loadId) return;
    puzzle.setup(image, prefs.size, prefs.level, true, tilted());
    $('start').disabled = false;
    busy = false;
    persist();
  } catch (error) {
    if (ticket === loadId) {
      toast(t('badPhoto'));
      console.error(error);
    }
  }
}
function step(delta) {
  const ids = Object.keys(cards);
  choose(ids[(ids.indexOf(prefs.id) + delta + ids.length) % ids.length]);
}
function start(reset = false) {
  if (busy) return;
  playing = true;
  document.body.classList.add('playing');
  const save = reset ? null : prefs.saves[gameKey()];
  puzzle.setup(puzzle.image, prefs.size, prefs.level, false, tilted(), save);
  elapsed = save?.elapsed || 0;
  started = 0;
  tick();
  changed();
  sound('start');
  if (prefs.level === 'expert' && !save) toast(t('rotate') + ' · R');
}
function leave() {
  puzzle.cancel();
  saveProgress();
  choose(prefs.id);
}
function formatTime(ms) {
  const part = (value) => String(Math.floor(value)).padStart(2, '0');
  return part(ms / 60000) + ':' + part((ms / 1000) % 60);
}
function tick() {
  const now = performance.now();
  if (started) elapsed += now - started;
  started = playing && !finished() && !document.hidden && !one('dialog[open]') ? now : 0;
  $('clock').textContent = formatTime(elapsed);
}
function saveProgress() {
  if (!playing || finished()) return;
  tick();
  const id = gameKey();
  delete prefs.saves[id];
  prefs.saves[id] = { ...puzzle.export(), elapsed };
  persist();
}
function changed() {
  tools();
  if (!finished()) {
    saveProgress();
    return;
  }
  tick();
  const id = gameKey();
  delete prefs.saves[id];
  prefs.times[id] = Math.min(prefs.times[id] ?? Infinity, elapsed);
  persist();
  puzzle.zoom(1);
  sound('win');
  one('#success img').src = source(prefs.id);
  one('#success strong').textContent = title(prefs.id);
  one('#success p').textContent = [prefs.size + t('pieces'), t(prefs.level), formatTime(elapsed)].join('  ·  ');
  openModal('success');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    one('#success .print').animate(
      [
        { transform: 'translateY(8px) rotate(3deg)', opacity: 0 },
        { transform: 'rotate(-1deg)', opacity: 1 },
      ],
      { duration: 360 },
    );
  }
}
function openModal(id) {
  puzzle.cancel();
  $(id).showModal();
  tick();
}
function confirmAction(label, message, action) {
  one('#confirm h2').textContent = $('yes').textContent = t(label);
  one('#confirm p').textContent = t(message);
  $('yes').onclick = () => {
    $('confirm').close();
    action();
  };
  openModal('confirm');
}

// Keep the image out of localStorage. Only a resized, metadata-free copy is retained.
async function storePhoto(blob) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('PostcardsDB', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('photos', { keyPath: 'id' });
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('photos', blob === undefined ? 'readonly' : 'readwrite');
      const photos = tx.objectStore('photos');
      const op =
        blob === undefined
          ? photos.get('photo')
          : blob === null
            ? photos.delete('photo')
            : photos.put({ id: 'photo', blob });
      tx.oncomplete = () => {
        db.close();
        resolve(op.result?.blob);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
function usePhoto(blob) {
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  if (blob) {
    cards.photo = '';
    photoUrl = URL.createObjectURL(blob);
  } else {
    delete cards.photo;
    photoUrl = null;
  }
}
async function replacePhoto(blob) {
  try {
    await storePhoto(blob);
    usePhoto(blob);
    for (const records of [prefs.saves, prefs.times]) {
      for (const id of Object.keys(records)) if (id.startsWith('photo/')) delete records[id];
    }
    choose(blob ? 'photo' : 'kamakura');
  } catch {
    toast(t('failed'));
  }
}
async function importPhoto(file) {
  if (!file) return;
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, 1920 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
    if (!blob) throw new Error();
    if (photoUrl) confirmAction('replace', 'lostPhoto', () => replacePhoto(blob));
    else replacePhoto(blob);
  } catch {
    toast(t('badPhoto'));
  }
}

all('.dialog-top [data-close]').forEach((b) => {
  b.dataset.tip = 'close';
  b.dataset.icon = 'close';
});
all('[data-icon]').forEach((el) => el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)));
all('[data-close]').forEach((b) => (b.onclick = () => b.closest('dialog').close()));
all('dialog').forEach((d) => {
  d.onclose = tick;
  d.onclick = (e) => {
    const rect = d.getBoundingClientRect();
    if (
      e.target === d &&
      (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
    )
      d.close();
  };
});
for (const option of $('size').options) option.value = option.textContent;
all('.options select').forEach((select) => {
  const value = document.createElement('strong');
  value.setAttribute('aria-hidden', 'true');
  select.before(value);
});
$('lang-switcher').onchange = (e) => {
  lang = e.target.value;
  try {
    localStorage.setItem('app_lang', lang);
  } catch {}
  setLocale();
};
$('theme-switcher').onclick = () => {
  theme = theme === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem('app_theme', theme);
  } catch {}
  setLocale();
};
$('sound').onclick = () => {
  prefs.sound = !prefs.sound;
  sound('start');
  tools();
  persist();
};
$('screen').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
document.onfullscreenchange = tools;
$('help').onclick = () => openModal('manual');
$('album').onclick = library;
$('upload').onclick = $('import').onclick = () => {
  $('library').close();
  $('file').click();
};
$('file').onchange = (e) => {
  importPhoto(e.target.files[0]);
  e.target.value = '';
};
$('remove').onclick = () => {
  $('library').close();
  confirmAction('remove', 'lostPhoto', () => replacePhoto(null));
};
$('prev').onclick = () => step(-1);
$('next').onclick = () => step(1);
$('size').onchange = (e) => {
  prefs.size = Number(e.target.value);
  choose(prefs.id);
};
$('level').onchange = (e) => {
  prefs.level = e.target.value;
  choose(prefs.id);
};
$('cloth').onchange = (e) => {
  prefs.cloth = e.target.value;
  selection();
  puzzle.paint();
  persist();
};
$('tilt').onclick = () => {
  prefs[playing ? 'tiltPlay' : 'tiltPreview'] =
    puzzle.studio && puzzle.view ? puzzle.view.pitch < 0.001 : !tilted();
  puzzle.tilted = tilted();
  if (puzzle.studio) {
    puzzle.resetView();
    if (tilted()) toast(t('orbit'));
  } else puzzle.resize();
  tools();
  persist();
};
$('start').onclick = () => start();
$('back').onclick = leave;
$('pause').onclick = () => openModal('paused');
$('view').onclick = () => {
  one('#reference img').src = source(prefs.id);
  one('#reference h2').textContent = title(prefs.id);
  openModal('reference');
};
$('guide').onclick = () => {
  puzzle.guide = !puzzle.guide;
  puzzle.paint();
  changed();
};
$('edges').onclick = () => {
  puzzle.selected = null;
  puzzle.edges = !puzzle.edges;
  puzzle.paint();
  tools();
};
$('shuffle').onclick = () => puzzle.shuffle();
$('rotate').onclick = () => puzzle.rotate();
$('hint').onclick = () => puzzle.hint();
$('plus').onclick = () => puzzle.zoom(puzzle.view.zoom * 1.3);
$('minus').onclick = () => puzzle.zoom(puzzle.view.zoom / 1.3);
$('fit').onclick = $('recenter').onclick = () => puzzle.resetView();
$('restart').onclick = () => (finished() ? start(true) : confirmAction('restart', 'reset', () => start(true)));
$('again').onclick = () => {
  $('success').close();
  start(true);
};
$('another').onclick = () => {
  $('success').close();
  step(1);
};
document.onkeydown = (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key.toLowerCase();
  if (key === '?' && $('manual').open) {
    $('manual').close();
    return;
  }
  if (key === ' ' && $('paused').open) {
    event.preventDefault();
    $('paused').close();
    return;
  }
  if (one('dialog[open]') || busy) return;
  if (key === '?') openModal('manual');
  if (event.target.matches('select,input')) return;
  if (key === '+' || key === '=') $('plus').click();
  if (key === '-') $('minus').click();
  if (key === '0') $('fit').click();
  if (playing) {
    if (key === ' ' && !finished()) {
      event.preventDefault();
      openModal('paused');
    }
    if (key === 'r') puzzle.rotate();
  } else {
    if (key === 'arrowleft') step(-1);
    if (key === 'arrowright') step(1);
  }
};
document.onvisibilitychange = () => {
  if (document.hidden) {
    puzzle.cancel();
    saveProgress();
  }
  tick();
};
window.addEventListener('pagehide', saveProgress);
setInterval(() => {
  if (playing && started) tick();
}, 500);
setInterval(() => {
  if (playing && started && !puzzle.drag) saveProgress();
}, 15000);
async function init() {
  if (location.protocol === 'file:' && window.THREE) {
    await new Promise((resolve) => {
      const script = document.createElement('script');
      // The offline web app already caches the original image files.
      script.src = new URL('art/local.js', document.baseURI).href;
      script.onload = script.onerror = resolve;
      document.head.append(script);
    });
  }
  if (location.protocol !== 'file:' || window.postcardMaps) puzzle.enable3D();
  setLocale();
  try {
    usePhoto(await storePhoto());
  } catch {
    /* Built-in puzzles also work without IndexedDB. */
  }
  choose(Object.hasOwn(cards, prefs.id) ? prefs.id : 'kamakura');
}
init();
