import { gearLabel, recoveryPenalty } from './simulation.js';
import { light, traffic, trace } from './course.js';
import { lessons } from './tutorial.js';
import { drawSign } from './signs.js';
export const $ = (id) => document.getElementById(id);
export const clock = (seconds) =>
  Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0') +
  ':' +
  Math.floor(seconds % 60)
    .toString()
    .padStart(2, '0');
const paths = {
  home: 'M3 10L12 3L21 10V21H15V14H9V21H3Z',
  prev: 'M15 5L8 12L15 19',
  next: 'M9 5L16 12L9 19',
  yes: 'M12 3a9 9 0 1 1-.01 0',
  tick: 'M4 12L9 17L20 6',
  flag: 'M5 22V3Q9 1 13 3T21 3V14Q17 16 13 14T5 14',
  wheel: 'M12 2a10 10 0 1 1-.01 0M12 10a2 2 0 1 1-.01 0M2 11Q7 9 10 12M22 11Q17 9 14 12M12 14V22',
  car: 'M4 10L6 5H18L20 10L22 12V18H2V12ZM4 10H20M5 14H7M17 14H19M5 18V20M19 18V20',
  paper: 'M7 5H4V22H20V5H17M8 2H16V7H8ZM8 12H16M8 16H13',
  cards: 'M4 6H2V21H17V19M6 2H22V17H6ZM10 10L13 13L18 7',
  grid: 'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
  lesson: 'M2 9l10-5 10 5-10 5zM6 11v5q6 5 12 0v-5M22 9v7',
  pause: 'M8 5v14 M16 5v14',
  play: 'M6 4l14 8L6 20Z',
  close: 'M5 5l14 14M5 19L19 5',
  sound: 'M10 4L4 9H2v6h2l6 5z M14 9q3 3 0 6M17 5q7 7 0 14',
  muted: 'M10 4L4 9H2v6h2l6 5z M15 9l6 6M15 15l6-6',
  screen: 'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
  sun: 'M17 12a5 5 0 1 0-10 0a5 5 0 1 0 10 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M19 5l-1 1M6 18l-1 1',
  moon: 'M20 14A9 9 0 0 1 10 3a9.2 9.2 0 1 0 10 11Z',
  route: 'M7 17H5a2.5 2.5 0 1 0 .1 0M8 19h9a3.5 3.5 0 0 0 0-7H7a3.5 3.5 0 0 1 0-7h9M17 3a2.5 2.5 0 1 0 .1 0',
  retry: 'M3 4v6h6M3 10a9 9 0 1 1 1 7',
  keyboard:
    'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15.5h8',
  timer: 'M12 6a8 8 0 1 0 .01 0M12 14l3-4M10 2h4M18 7l2-2',
  trophy: 'M6 4h12v6a6 6 0 0 1-12 0zM6 6H2q0 7 5 7M18 6h4q0 7-5 7M12 16v5M8 21h8',
  score: 'M12 2l8 3v7q0 6-8 10-8-4-8-10V5zM8 12l3 3 5-6',
  video: 'M3 6h12v12H3zM15 10l6-4v12l-6-4',
  wave: 'M2 10v4M6 6v12M10 3v18M14 7v10M18 5v14M22 10v4',
  go: 'M12 21V3M5 10l7-7 7 7',
  left: 'M17 21v-9q0-4-4-4H4M9 3 4 8l5 5',
  right: 'M7 21v-9q0-4 4-4h9M15 3l5 5-5 5',
  bend: 'M5 21Q5 9 19 8M13 3l6 5-5 6',
  stop: 'M8 2h8l6 6v8l-6 6H8l-6-6V8zM7 12h10',
  crank: 'M17 21v-8H7V3M2 8l5-5 5 5',
  sCurve: 'M17 21c0-7-12-1-12-7s14-2 14-7q0-3-5-3H6M8 2 5 4l3 3',
  angles: 'M2 20 8 5l7 14 6-15M15 6l6-2 1 6',
  bay: 'M19 21V3H5v18M9 17V7h6v10z',
  finish: 'M5 21V3q4 3 8 1t7 0v10q-3-2-7 0t-8-1',
  rail: 'M3 4l18 16M3 20 21 4M12 12v10M4 12h2M18 12h2',
  hill: 'M2 19h20V6zM4 11l11-8M10 3h5v5',
  signal: 'M7 2h10v20H7zM12 6h.1m-.1 6h.1m-.1 6h.1',
};
export function icon(el, name) {
  if (el.dataset.drawn === name) return;
  el.dataset.drawn = name;
  el.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[name] + '"/></svg>';
}
export function label(el, text) {
  el.title = text;
  el.setAttribute('aria-label', text);
}
const pedalKeys = { clutch: 'Shift', brake: 'S', gas: 'W' };
const keyGroups = [
  { A: 'steerLeft', D: 'steerRight', Space: 'belt' },
  { Q: 'leftBlink', E: 'rightBlink', G: 'recoverKey' },
  { J: 'lookLeft', L: 'lookRight', V: 'lookBack' },
  { F: 'drive', N: 'neutral', R: 'reverse' },
  { H: 'horn', K: 'lights', Y: 'wipers' },
];
const arrows = { W: '↑', S: '↓', A: '←', D: '→' };
function keycap(key) {
  const k = document.createElement('kbd');
  k.dataset.key = key;
  k.textContent = arrows[key] ? key + ' / ' + arrows[key] : key;
  return k;
}

export function localize(t) {
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll('[data-label]')) label(el, t(el.dataset.label));
  for (const el of document.querySelectorAll('[data-icon]')) icon(el, el.dataset.icon);
  $('guide').replaceChildren();
  function add(tag, name) {
    const item = document.createElement(tag);
    item.textContent = t(name);
    $('guide').append(item);
  }
  add('h3', 'study');
  add('p', 'studyTip');
  add('p', 'onTrackHint');
  add('p', 'mockTip');
  add('p', 'paperKeys');
  add('h3', 'practical');
  add('p', 'basics');
  add('p', 'lessonTip');
  add('p', 'practiceHint');
  add('h3', 'controls');
  const bindings = document.createElement('div');
  bindings.id = 'bindings';
  for (const [key, name] of [
    ['W', 'gas'],
    ['S', 'brake'],
    ...keyGroups.flatMap(Object.entries),
    ['Shift', 'clutch'],
    ['1–5', 'gears'],
    ['Esc', 'pause'],
    ['Backspace', 'retry'],
    ['T', 'tutorial'],
    ['M', 'siteMap'],
    ['?', 'help'],
  ]) {
    const div = document.createElement('div');
    div.className = 'binding';
    const mt = name === 'clutch' || name === 'gears';
    div.append(keycap(key), t(name === 'recoverKey' ? 'reset' : name) + (mt ? ' (MT)' : ''));
    bindings.append(div);
  }
  $('guide').append(bindings);
  add('p', 'keyTips');
  add('p', 'practiceTip');
  add('h3', 'rules');
  for (const key of ['grade', 'mtTip', 'safety', 'levels', 'review']) add('p', key);
  add('h3', 'sourceLinks');
  const links = document.createElement('div');
  links.id = 'sources';
  const lang = document.documentElement.lang;
  for (const [name, url] of [
    [
      'sourceNpa',
      lang === 'ja'
        ? 'https://www.npa.go.jp/bureau/traffic/index.html'
        : 'https://www.npa.go.jp/english/bureau/traffic/document/r8_followtherules_' +
          (lang === 'pt-BR' ? 'pt' : 'en02') +
          '.pdf',
    ],
    ['sourceMlit', 'https://www.mlit.go.jp/road/sign/sign/douro/ichiran.pdf'],
    ['sourceRules', 'https://www.npa.go.jp/bureau/traffic/20261106kyousoku.pdf'],
    [
      'sourceExam',
      'https://www.police.pref.fukushima.jp/03.tetuduki/-jyouhoukoukai/reiki_int/reiki_honbun/u244RG00003530.html',
    ],
    ['sourceScore', 'https://www.police.pref.kochi.lg.jp/docs/2023110700484/'],
  ]) {
    const a = document.createElement('a');
    a.textContent = t(name);
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    links.append(a);
  }
  $('guide').append(links);
  ['time', 'passScore', 'best'].forEach((key, i) =>
    label(document.querySelectorAll('.stats > span')[i], t(key)),
  );
}
function arrowsOnPath(ctx, route, scale, step) {
  for (let s = 32; s < route.length - 12; s += step) {
    const p = route.at(s);
    ctx.save();
    ctx.translate(p.x, p.z);
    ctx.rotate(p.a);
    ctx.scale(1 / scale, 1 / scale);
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'white';
    ctx.beginPath();
    ctx.moveTo(-4, -6);
    ctx.lineTo(3, 0);
    ctx.lineTo(-4, 6);
    ctx.stroke();
    ctx.restore();
  }
}
export function plan(world, course, car, t, train) {
  const el = $('aerial'),
    scale = world.overview(el),
    ctx = el.getContext('2d');
  const { W, E, H, route, sections } = course;
  $('planName').textContent =
    t('siteMap') + ' ' + 'ABC'[course.id] + ' · ' + (course.drill ? t(course.drill) : t('names', course.id));
  $('training').hidden = !train;
  $('drills').replaceChildren();
  ctx.save();
  ctx.translate(el.width / 2, el.height / 2);
  ctx.scale(scale, scale);
  ctx.translate(-(W + E) / 2, -H / 2);
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0a2237';
  ctx.lineWidth = 2.36;
  trace(ctx, route.points);
  ctx.strokeStyle = '#55f9d6';
  ctx.lineWidth = 1.24;
  trace(ctx, route.points);
  arrowsOnPath(ctx, route, scale, 47);
  const position = car ?? route.at(0);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#122434';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.arc(position.x, position.z, 3.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  $('pins').replaceChildren();
  if (train)
    for (const [i, n] of sections.entries()) {
      const pin = document.createElement('button');
      const point = ctx.getTransform().transformPoint({ x: n.marker.x, y: n.marker.z });
      pin.style.left = (point.x * 100) / el.width + '%';
      pin.style.top = (point.y * 100) / el.height + '%';
      pin.textContent = i + 1;
      label(pin, t(n.key));
      $('pins').append(pin);
      const button = document.createElement('button'),
        badge = document.createElement('b');
      badge.textContent = i + 1;
      button.append(badge, t(n.key));
      pin.onclick = button.onclick = () => train(n.key);
      $('drills').append(button);
    }
  ctx.restore();
}
export function map(course, c) {
  const el = $(c ? 'mini' : 'map'),
    ctx = el.getContext('2d'),
    w = el.width,
    h = el.height;
  const { W, E, H, route, roads } = course;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  const scale = c ? 5.9 : Math.min((w - 46) / (E - W), (h - 40) / H);
  if (c) {
    ctx.translate(w / 2, h * 0.72);
    ctx.scale(scale, scale);
    ctx.rotate(-c.a - Math.PI / 2);
    ctx.translate(-c.x, -c.z);
  } else {
    ctx.translate(w / 2, h / 2);
    ctx.scale(scale, scale);
    ctx.translate(-(W + E) / 2, -H / 2);
  }
  ctx.strokeStyle = c ? '#58717d' : '#82969c';
  for (const road of roads) {
    ctx.lineWidth = road.width * 2;
    trace(ctx, road.points);
  }
  ctx.strokeStyle = '#102133';
  ctx.lineWidth = c ? 2.4 : 8 / scale;
  trace(ctx, route.points);
  ctx.lineWidth = c ? 1.32 : 5 / scale;
  ctx.strokeStyle = '#42efcb';
  trace(ctx, route.points);
  if (c) {
    ctx.strokeStyle = '#9bb1ba';
    trace(ctx, route.points.slice(0, Math.round(c.s * 2)));
    for (const n of course.notes.filter((n) => n.action === 'stop' || n.action === 'signal')) {
      const p = route.at(n.s);
      ctx.fillStyle = '#ffba64';
      ctx.beginPath();
      ctx.arc(p.x, p.z, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const q of course.cones) {
      ctx.fillStyle = '#ff9243';
      ctx.fillRect(q.x - 0.5, q.z - 0.5, 1, 1);
    }
  } else {
    arrowsOnPath(ctx, route, scale, route.length / 8);
    ctx.fillStyle = '#ffcf69';
    ctx.strokeStyle = '#142635';
    ctx.lineWidth = 4 / scale;
    ctx.beginPath();
    const start = route.at(0);
    ctx.arc(start.x, start.z, 11 / scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  if (c) {
    ctx.translate(w / 2, h * 0.72);
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.lineTo(14, 14);
    ctx.lineTo(0, 9);
    ctx.lineTo(-14, 14);
    ctx.closePath();
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#112536';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fill();
    ctx.resetTransform();
  }
}
export function drivingLabels(t, exam) {
  const lesson = !!exam.lesson;
  const practice = !!exam.training && !lesson;
  $('hud').classList.toggle('lesson', lesson);
  $('hud').classList.toggle('training', practice);
  $('nav').dataset.prompt = '';
  $('gearKeys').querySelector('kbd').classList.remove('suggest');
  $('coach').hidden = $('skip').hidden = !lesson;
  $('coach').dataset.status = '';
  $('recenter').hidden = lesson;
  $('recenter').firstElementChild.textContent = t(practice ? 'returnToRoute' : 'reset');
  $('pauseTitle').textContent = t(lesson ? 'lessonPaused' : practice ? 'practicePause' : 'paused');
  $('end').textContent = t(lesson ? 'exitLesson' : practice ? 'practiceEnd' : 'end');
  $('legend').replaceChildren();
  for (const group of keyGroups) {
    const column = document.createElement('div');
    for (const [key, name] of Object.entries(group)) {
      if (lesson && !lessons.some((step) => step.keys.includes(key))) continue;
      const item = document.createElement('span');
      item.append(keycap(key), t(name));
      if (name === 'recoverKey' && !practice) {
        const cost = document.createElement('b');
        cost.textContent = '−' + Math.round(recoveryPenalty * exam.rules.loss);
        item.append(cost);
      }
      column.append(item);
    }
    if (column.childElementCount) $('legend').append(column);
  }
  $('gearKeys').hidden = !exam.manual;
  $('dash').classList.toggle('manual', exam.manual);
  $('pedals').replaceChildren();
  for (const name of exam.manual ? ['clutch', 'brake', 'gas'] : ['brake', 'gas']) {
    const el = document.createElement('span'),
      bar = document.createElement('i');
    el.append(keycap(pedalKeys[name]), t(name));
    bar.id = name;
    bar.style.setProperty('--fill', { brake: '#ff6c72', gas: '#3feac0', clutch: '#ffe185' }[name]);
    el.append(bar);
    $('pedals').append(el);
  }
}
const trainingSigns = {
  stop: 'halt',
  rail: 'railAhead',
  signal: 'signalsAhead',
  cross: 'zebra',
  bend: 'bendRight',
  speed30: 'limit30',
  speed40: 'limit40',
  speed50: 'limit50',
};
function trainingHud(exam, t) {
  const { cue, keys } = exam.guidance();
  const { note, index } = exam;
  const status = [index, cue, ...keys].join('-');
  const nav = $('nav');
  if (nav.dataset.prompt === status) return;
  nav.dataset.prompt = status;
  const sign = trainingSigns[note.key];
  const symbol = $('maneuver');
  if (sign) {
    if (symbol.dataset.drawn !== sign) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 120;
      drawSign(canvas.getContext('2d'), sign);
      symbol.replaceChildren(canvas);
      symbol.dataset.drawn = sign;
    }
  } else icon(symbol, note.key in paths ? note.key : note.turn ? (note.turn > 0 ? 'right' : 'left') : 'go');
  $('task').textContent =
    t(note.key) + (note.limit && note.action !== 'speed' ? ' · ' + note.limit + ' km/h' : '');
  const text = $('next');
  text.replaceChildren();
  if ($('touch').hidden) for (const key of keys) text.append(keycap(key));
  text.append(t(cue));
  const highlighted = new Set(keys);
  if (highlighted.has('Shift')) highlighted.add('ShiftLeft');
  if (keys.some((k) => /^[1-5]$/.test(k))) {
    highlighted.add('1–5');
    highlighted.add(cue === 'trainingFirst' ? 'down' : 'up');
  }
  for (const el of $('hud').querySelectorAll('#legend kbd,#pedals kbd,#gearKeys kbd,#touch button'))
    el.classList.toggle('suggest', highlighted.has(el.dataset.key));
}
const aliases = {
  ArrowUp: 'W',
  ArrowDown: 'S',
  ArrowLeft: 'A',
  ArrowRight: 'D',
  ShiftLeft: 'Shift',
  ShiftRight: 'Shift',
};
export function highlightKeys(down) {
  const pressed = new Set();
  for (const code of down) {
    pressed.add(aliases[code] ?? (code.startsWith('Digit') ? '1–5' : code.replace(/^Key/, '')));
  }
  for (const k of $('hud').querySelectorAll('kbd')) k.classList.toggle('pressed', pressed.has(k.dataset.key));
}
function tutorialHud(exam, t) {
  const { stage, lesson, checked } = exam;
  const status = stage + '-' + [...checked].join('');
  $('lineDistance').textContent = stage >= 2 && stage < 6 ? Math.max(0, exam.distance).toFixed(1) + ' m' : '';
  if ($('coach').dataset.status === status) return;
  $('coach').dataset.status = status;
  $('stepCount').textContent = t('tutorial') + '  ' + (stage + 1) + ' / ' + lessons.length;
  $('steps').replaceChildren(
    ...lessons.map((_, i) => {
      const bar = document.createElement('i');
      if (i <= stage) bar.className = i === stage ? 'current' : 'done';
      return bar;
    }),
  );
  $('lessonText').textContent = t(lesson.cue, 'speech');
  const touch = !$('touch').hidden;
  $('gesture').textContent = t(lesson.hold ? 'holdKey' : touch ? 'tapControl' : 'pressKey');
  $('lessonKeys').replaceChildren();
  for (const key of lesson.keys) {
    const chip = keycap(key);
    if (touch)
      chip.textContent = $('touch')
        .querySelector('[data-key="' + key + '"]')
        .getAttribute('aria-label');
    if (checked.has(key)) {
      chip.classList.add('done');
      chip.append(' ✓');
    }
    $('lessonKeys').append(chip);
  }
  for (const el of $('hud').querySelectorAll('#legend kbd,#pedals kbd,#touch button')) {
    const key = el.dataset.key;
    el.classList.toggle('suggest', lesson.keys.includes(key) && !checked.has(key));
  }
}
export function hud(exam, t, message) {
  const c = exam.car,
    n = exam.note,
    d = exam.distance;
  $('velocity').textContent = Math.round(exam.speed);
  $('velocity').style.color = exam.speed > exam.speedLimit ? '#ff9d75' : '';
  $('gear').textContent = gearLabel(c);
  $('limit').textContent = exam.speedLimit;
  for (const [key, value] of [
    ['gas', c.throttle],
    ['brake', c.brake],
    ['clutch', c.clutch],
  ]) {
    $(key)?.style.setProperty('--level', Math.round(value * 100) + '%');
  }
  $('parking').style.color = c.hand ? '#ff6966' : '';
  $('indL').style.color = c.signal < 0 && exam.time % 0.8 < 0.41 ? '#49ff94' : '';
  $('indR').style.color = c.signal > 0 && exam.time % 0.8 < 0.41 ? '#49ff94' : '';
  $('progress').value = c.s / exam.course.route.length;
  map(exam.course, c);
  if (exam.lesson) return tutorialHud(exam, t);
  const key = n.key;
  const parking = n.action === 'finish';
  const precision = (parking || n.action === 'stop' || n.action === 'signal') && d < 10;
  $('gap').textContent =
    (precision ? d.toFixed(1) : Math.ceil(Math.max(0, n.end && d < 0 ? n.end - c.s : d))) + ' m';
  $('notice').hidden = !message;
  if (message) {
    $('notice').classList.toggle('loss', !!message.loss);
    $('notice').textContent = t(message.key) + (message.loss ? '  −' + message.loss : '');
  }
  if (exam.training) return trainingHud(exam, t);
  $('points').textContent = exam.score;
  $('remaining').textContent = clock(Math.ceil(exam.limit - exam.time));
  $('remaining').style.color = exam.limit - exam.time < 20 ? '#ff8982' : '';
  icon($('maneuver'), key in paths ? key : n.turn ? (n.turn > 0 ? 'right' : 'left') : 'go');
  $('task').textContent = t(key);
  let help = t('step') + ' ' + (exam.index + 1) + ' / ' + exam.notes.length;
  if (!exam.moving) help = 'W ↑  ·  ' + t('ready');
  else if (n.action === 'signal') help = t(light(exam.time) === 'red' ? 'redLight' : light(exam.time));
  else if (n.action === 'yield' && c.walkAt)
    help = traffic(exam.course, c, exam.time).walking ? t('yield') : t('continue');
  else if (parking && d < -0.8) help = 'R · ' + t('reverse');
  else if (parking && d <= 4) help = exam.speed > 0.55 ? 'S ↓ · ' + t('brake') : 'Space · ' + t('park');
  else if (parking && d < 12 && exam.speed < 1) help = 'W ↑ · ' + t('continue');
  else if (n.action === 'stop' && d < 7) {
    if (n.stopped)
      help =
        key === 'rail' && !(n.left && n.right)
          ? 'J L · ' + t('lookBoth')
          : key === 'hill' && !n.held
            ? 'Space · ' + t('park')
            : t('continue');
    else help = 'S ↓ · ' + t('hold');
  } else if (n.turn && !n.entered && d < 32 + (n.approach || 0))
    help = (n.turn > 0 ? 'E' : 'Q') + ' · ' + t(n.turn > 0 ? 'rightBlink' : 'leftBlink');
  if (n.limit && d < 35 && n.action !== 'speed') help += ' · ' + n.limit + ' km/h';
  if (c.hand) help = 'Space · ' + t('release');
  if (!c.gear) help = t('noDrive');
  if (c.stalled) help = 'Shift + W · ' + t('restart');
  $('next').textContent = help;
}
