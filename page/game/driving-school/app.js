import { Exam, tick, gearLabel } from './simulation.js';
import { Tutorial, Practice, lessons } from './tutorial.js';
import { makeCourse, clamp } from './course.js';
import { Sound } from './audio.js';
import { translator } from './strings.js';
import { $, clock, hud, label, icon, map, plan, drivingLabels, highlightKeys, localize } from './ui.js';
import { createSchool } from './school.js';

const key = 'vc.drivingSchool.v1';
const prefs = { course: 0, level: 0, manual: false, muted: false, records: {} };
let lang = 'en';
try {
  lang = localStorage.getItem('app_lang') || 'en';
  document.documentElement.classList.toggle('light', localStorage.getItem('app_theme') === 'light');
  Object.assign(prefs, JSON.parse(localStorage.getItem(key)));
} catch {}
for (const field of ['course', 'level']) if (![0, 1, 2].includes(prefs[field])) prefs[field] = 0;
for (const field of ['records', 'theory'])
  if (!prefs[field] || typeof prefs[field] !== 'object' || Array.isArray(prefs[field])) prefs[field] = {};
function store(name, value) {
  try {
    localStorage.setItem(name, value);
  } catch {
    /* Keep the session playable without storage. */
  }
}
const save = () => store(key, JSON.stringify(prefs));
const recordKey = () => [prefs.course, prefs.level, +prefs.manual].join('-');
if (!['en', 'pt', 'ja'].includes(lang)) lang = 'en';
const sound = new Sound(prefs.muted);
let t = translator(lang),
  mode = 'loading',
  world,
  course,
  exam,
  warning;
let replayTime = 0,
  playing = false,
  previous = 0,
  lag = 0,
  lastEvent = 0,
  lastCue,
  captionUntil = 0,
  helpMode = '';
const down = new Set(),
  drag = { x: 0, y: 0 };
let pointer = null;
const buttons = {
  KeyQ: 'left',
  KeyE: 'right',
  Space: 'hand',
  KeyG: 'recover',
  KeyR: '-1',
  KeyF: '1',
  KeyN: '0',
  KeyK: 'light',
  KeyY: 'wipe',
};
const drivingKeys = [
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ShiftLeft',
  'ShiftRight',
  'KeyJ',
  'KeyL',
  'KeyV',
];

let training = false,
  selectedTask = '',
  previewCourse;
const school = createSchool({
  prefs,
  save,
  enter: () => state('class'),
  home: showMenu,
  drive: () => configure(false),
  practice: studyDrive,
});

function studyDrive(id, task) {
  if (!world) return;
  if (course.id !== id) {
    course = makeCourse(id);
    world.setCourse(course);
  }
  start({ ...course, ...course.exercise(task), training: true, studyDrive: true });
}

function configure(practiceMode) {
  if (!world) return;
  training = practiceMode;
  state('menu');
  setup();
}
$('toSchool').onclick = () => (mode === 'class' ? school.back(true) : showMenu());
$('practical').onclick = () => configure(false);
$('trainCourse').onclick = () => configure(true);
$('driveMode').firstElementChild.onclick = () => configure(true);
$('driveMode').lastElementChild.onclick = () => configure(false);
$('activity').onchange = (event) => {
  selectedTask = event.target.value;
  setup();
  event.target.blur();
};

function selectGroup(id, i) {
  [...$(id).children].forEach((el, n) => el.setAttribute('aria-pressed', String(i === n)));
}
function setup() {
  if (!course || course.id !== prefs.course) {
    course = makeCourse(prefs.course);
    world.setCourse(course);
  } else world.useRoute(course);
  exam = new Exam(course, prefs.level, prefs.manual);
  if (!course.activities.includes(selectedTask)) selectedTask = '';
  const drill = mode === 'menu' && training && selectedTask;
  previewCourse = drill ? { ...course, ...course.exercise(selectedTask) } : course;
  $('activity').replaceChildren(
    new Option(t('wholeCourse'), ''),
    ...course.activities.map((key) => new Option(t(key), key)),
  );
  $('activity').value = selectedTask;
  selectGroup('driveMode', training ? 0 : 1);
  $('startAction').textContent = t(training ? 'startTraining' : 'startExam');
  document.querySelector('#setup .stats').hidden = training;
  $('trainingOptions').hidden = !training;
  selectGroup('courses', prefs.course);
  selectGroup('levels', prefs.level);
  selectGroup('gears', +prefs.manual);
  $('courseName').textContent = drill ? t('shortSection') + ' · ' + 'ABC'[course.id] : t('names', prefs.course);
  $('features').textContent = t('features', prefs.course);
  $('features').hidden = training;
  $('length').textContent = Math.round(previewCourse.route.length) + ' m';
  $('timer').textContent = clock(exam.limit);
  $('threshold').textContent = exam.rules.pass + ' / 100';
  $('best').textContent = prefs.records[recordKey()] ?? '—';
  school.lobby();
  map(previewCourse);
}
for (const [id, field] of [
  ['courses', 'course'],
  ['levels', 'level'],
  ['gears', 'manual'],
]) {
  [...$(id).children].forEach(
    (button, i) =>
      (button.onclick = () => {
        prefs[field] = field === 'manual' ? Boolean(i) : i;
        save();
        setup();
      }),
  );
}
function paintControls() {
  $('repeatCue').disabled = prefs.muted;
  icon($('sound'), prefs.muted ? 'muted' : 'sound');
  label($('sound'), t(prefs.muted ? 'sound' : 'mute'));
  icon($('theme-switcher'), document.documentElement.classList.contains('light') ? 'moon' : 'sun');
  icon($('play'), playing ? 'pause' : 'play');
  label($('play'), t(playing ? 'pause' : 'play'));
}
function translate() {
  t = translator(lang);
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
  $('lang-switcher').value = lang;
  document.title = t('title');
  localize(t);
  school.localize(t, lang);
  paintControls();
  if (mode === 'menu') setup();
  if (mode === 'result') report();
  if (lastCue) $('phrase').textContent = t(lastCue, 'speech');
  if (mode === 'drive' || mode === 'pause') {
    drivingLabels(t, exam);
    hud(exam, t, warning && exam.time - warning.t < 2.4 ? warning : null);
    highlightKeys(down);
  }
}
$('theme-switcher').onclick = () => {
  const on = document.documentElement.classList.toggle('light');
  store('app_theme', on ? 'light' : 'dark');
  paintControls();
};
$('lang-switcher').onchange = (e) => {
  lang = e.target.value;
  store('app_lang', lang);
  translate();
  e.target.blur();
};
$('sound').onclick = () => {
  prefs.muted = !prefs.muted;
  sound.mute(prefs.muted);
  save();
  paintControls();
};
$('screen').hidden = !document.fullscreenEnabled;
$('screen').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
$('keys').onclick = () => {
  const hide = $('hud').classList.toggle('hide-keys');
  $('keys').setAttribute('aria-pressed', String(!hide));
};
function clear() {
  down.clear();
  highlightKeys(down);
  pointer = null;
  drag.x = drag.y = 0;
  for (const el of $('touch').children) el.classList.remove('pressed');
}
let nextFrame = null;
function queueFrame() {
  if (world && mode !== 'class' && nextFrame === null) nextFrame = requestAnimationFrame(frame);
}
function state(next) {
  mode = next;
  clear();
  document.querySelector('main').dataset.state = mode;
  for (const [id, when] of Object.entries({
    lobby: 'home',
    classroom: 'class',
    setup: 'menu',
    paused: 'pause',
    pause: 'drive',
    keys: 'drive',
    hud: 'drive',
    replay: 'replay',
    result: 'result',
    toResults: 'replay',
    loading: 'loading',
  }))
    $(id).hidden = mode !== when;
  $('toSchool').hidden = mode !== 'class' && mode !== 'menu';
  $('retry').hidden = mode !== 'drive' && mode !== 'replay';
  $('subtitle').hidden = true;
  sound.stopVoice();
  lastCue = null;
  if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
  previous = performance.now();
  lag = 0;
  queueFrame();
}
function caption(cue, seconds = 4, skip = 0) {
  lastCue = cue;
  captionUntil = performance.now() + seconds * 1000;
  $('phrase').textContent = t(cue, 'speech');
  $('subtitle').hidden = false;
  sound.speak(cue, skip);
}
function start(run = exam.course) {
  sound.start();
  state('drive');
  exam =
    run.drill === 'tutorial'
      ? new Tutorial(course)
      : run.training
        ? new Practice(run, run.studyDrive ? 0 : prefs.level, run.studyDrive ? false : prefs.manual)
        : new Exam(run, prefs.level, prefs.manual);
  world.useRoute(exam.course);
  lastEvent = 0;
  warning = null;
  drivingLabels(t, exam);
  touchControls();
  hud(exam, t, null);
  events(0);
}
function pause() {
  if (mode === 'drive') state('pause');
  else if (mode === 'pause') {
    state('drive');
    const event = exam.events.findLast((e) => e.cue);
    if (event && exam.time - event.t < 4) caption(event.cue, 4 - exam.time + event.t, exam.time - event.t);
  }
}
function report() {
  const lesson = !!exam.lesson;
  $('reportTitle').textContent = t(lesson ? 'tutorial' : exam.training ? 'trainCourse' : 'report');
  $('afterLesson').hidden = !exam.training;
  $('afterLesson').textContent = t(
    lesson
      ? 'practiceNext'
      : exam.course.studyDrive
        ? 'returnStudy'
        : exam.course.drill
          ? 'morePractice'
          : 'practical',
  );
  $('watch').classList.toggle('primary', !exam.training);
  $('total').hidden = !!exam.training;
  if (lesson) {
    $('verdict').textContent = t('lessonDone');
    $('verdict').style.color = 'var(--accent)';
    $('summary').textContent =
      lessons.length + ' / ' + lessons.length + '  ·  ' + t('automatic') + '  ·  ' + t('learn');
    $('log').textContent = t('trainingSummary');
    $('watch').disabled = false;
    return;
  }
  const revisit = exam.training && exam.passed && exam.events.some((event) => event.tip);
  const practiceVerdict = exam.passed
    ? revisit
      ? 'practiceReview'
      : 'practiceDone'
    : exam.done === 'quit'
      ? 'practiceQuit'
      : 'practiceUnsafe';
  $('verdict').textContent = t(exam.training ? practiceVerdict : exam.passed ? 'pass' : exam.done);
  $('verdict').style.color = exam.passed && !revisit ? 'var(--accent)' : 'var(--note)';
  $('summary').textContent = [
    exam.course.drill ? t(exam.course.drill) : t('names', course.id),
    clock(exam.time),
    Math.round(exam.car.s) + ' m',
  ].join(' · ');
  $('total').textContent = exam.score + ' / 100';
  const log = $('log');
  log.replaceChildren();
  for (const { key, loss, t: when } of exam.events) {
    if (!key) continue;
    const item = document.createElement('button');
    const amount = document.createElement('b');
    amount.textContent = exam.training ? '↗' : '−' + loss;
    item.append(clock(when) + '  ·  ' + t(key), amount);
    item.onclick = () => replay(Math.max(0, when - 3));
    log.append(item);
  }
  if (!log.childElementCount) log.textContent = t(exam.training ? 'practiceClear' : 'perfect');
  $('watch').disabled = exam.time < tick;
}
function finish() {
  state('result');
  report();
  if (exam.lesson) {
    prefs.tutorialDone = true;
    save();
    caption('learnDone');
    return;
  }
  if (exam.training) return;
  if (exam.passed && !exam.course.drill) {
    prefs.records[recordKey()] = Math.max(prefs.records[recordKey()] || 0, exam.score);
    save();
  }
  caption(exam.passed ? 'pass' : 'fail');
}
function replay(from) {
  state('replay');
  $('seek').max = exam.time;
  playing = true;
  seek(from);
  paintControls();
}
function seek(at) {
  replayTime = at;
  lastEvent = exam.events.findIndex((e) => e.t >= at);
  if (lastEvent === -1) lastEvent = exam.events.length;
  sound.stopVoice();
  $('subtitle').hidden = true;
  const event = exam.events.findLast((e) => e.cue && e.t < at);
  if (event && at - event.t < 3.4 && playing) caption(event.cue, 3.4 - at + event.t, at - event.t);
}
function toggle() {
  playing = !playing;
  if (!playing) sound.stopVoice();
  else seek(replayTime >= exam.time ? 0 : replayTime);
  paintControls();
}
function events(time) {
  while (lastEvent < exam.events.length && exam.events[lastEvent].t <= time) {
    const event = exam.events[lastEvent++];
    if (event.cue) caption(event.cue, event.cue === 'finish' ? 6 : 4);
    if (event.key) {
      warning = event;
      sound.tone(event.key === 'hit' ? 120 : 465, 85, 0.17, 0.21, 0, 'triangle');
    }
  }
}
$('start').onclick = () => start(training ? { ...previewCourse, training: true } : course);
$('again').onclick = $('retry').onclick = $('retryPaused').onclick = () => start();
$('tutorial').onclick = () => start({ drill: 'tutorial' });
$('afterLesson').onclick = () => {
  if (exam.course.studyDrive) return school.learn();
  selectedTask = exam.lesson ? '' : exam.course.drill || '';
  configure(!!exam.course.drill);
};
$('repeatCue').onclick = () => sound.speak(exam.lesson.cue);
$('pause').onclick = $('resume').onclick = pause;
$('recenter').onclick = () => {
  exam.action('recover');
  pause();
};
$('end').onclick = () => {
  if (exam.lesson) return showMenu();
  exam.finish('quit');
  finish();
};
$('watch').onclick = () => replay(0);
function showMenu() {
  state('home');
  if (world) setup();
  else school.lobby();
}
$('menu').onclick = $('skip').onclick = showMenu;
$('toResults').onclick = () => {
  state('result');
  report();
};
$('play').onclick = toggle;
$('seek').oninput = (e) => seek(+e.target.value);
$('camera').onchange = $('rate').onchange = (e) => e.target.blur();
function help() {
  if ($('dialog').open) return $('dialog').close();
  helpMode = mode === 'replay' && playing ? 'play' : mode;
  if (mode === 'drive') pause();
  else if (mode === 'replay' && playing) toggle();
  $('dialog').showModal();
}
$('dialog').onclose = () => {
  if (helpMode === 'drive') pause();
  if (helpMode === 'play') toggle();
};
$('help').onclick = $('close').onclick = help;
function openPlan() {
  if ($('plan').open) return $('plan').close();
  if (!world) return;
  const resume = mode === 'drive';
  const canTrain = mode === 'menu' || mode === 'home';
  if (resume) pause();
  function train(key) {
    $('plan').close();
    start({ ...course, ...course.practice(key), training: mode === 'home' || training });
  }
  plan(world, canTrain ? previewCourse : exam.course, canTrain ? null : exam.car, t, canTrain ? train : null);
  $('plan').onclose = () => {
    if (resume && mode === 'pause') pause();
  };
  $('plan').showModal();
}
$('preview').onclick = $('radar').onclick = $('closePlan').onclick = openPlan;
function press(code) {
  if (code === 'KeyH') sound.horn();
  if (exam.lesson && (code === 'KeyD' || code === 'ArrowRight')) exam.action('steerRight');
  let action = buttons[code];
  if (/^Digit[1-5]$/.test(code) && exam.manual) action = code.slice(-1);
  if (!action) return;
  const key = exam.action(action);
  if (key) warning = { key, t: exam.time };
  if (action === 'hand' && (!exam.lesson || exam.car.hand)) sound.tone(250, 80, 0.15, 0.13, 0, 'triangle');
}
document.addEventListener('keydown', (e) => {
  const code = e.code;
  if (e.altKey || e.metaKey || e.ctrlKey || mode === 'loading' || $('decision').open) return;
  if (
    code === 'KeyM' &&
    !e.repeat &&
    !$('dialog').open &&
    !e.target.matches('select') &&
    ['drive', 'pause', 'menu', 'home'].includes(mode)
  ) {
    e.preventDefault();
    openPlan();
    return;
  }
  if ($('plan').open) return;
  if (e.key === '?' && !e.repeat) {
    help();
    e.preventDefault();
    return;
  }
  if ($('dialog').open || e.target.matches('select')) return;
  if (mode === 'class') {
    if (!e.repeat) school.keydown(e);
    return;
  }
  if (code === 'Backspace' && !['menu', 'home'].includes(mode)) {
    e.preventDefault();
    if (!e.repeat) start();
    return;
  }
  if (code === 'Escape' && !e.repeat) {
    if (mode === 'menu') showMenu();
    else if (mode === 'replay') $('toResults').click();
    else pause();
    return;
  }
  if (mode === 'pause' && code === 'KeyG' && !exam.lesson && !e.repeat) {
    $('recenter').click();
    return;
  }
  if (e.target.matches('button') && code === 'Enter') return;
  if (['home', 'menu'].includes(mode) && code === 'KeyT' && !e.repeat) {
    $('tutorial').click();
    return;
  }
  if (['home', 'menu'].includes(mode) && code === 'Enter' && !e.repeat) {
    e.preventDefault();
    if (mode === 'home') configure(false);
    else $('start').click();
    return;
  }
  if (mode === 'replay' && !e.repeat) {
    if (code === 'Space') {
      e.preventDefault();
      toggle();
    }
    if (code === 'KeyC') $('camera').selectedIndex = ($('camera').selectedIndex + 1) % $('camera').length;
  }
  if (mode !== 'drive') return;
  if (
    drivingKeys.includes(code) ||
    buttons[code] ||
    code === 'KeyH' ||
    (exam.manual && /^Digit[1-5]$/.test(code))
  ) {
    e.preventDefault();
    if (!e.repeat) {
      down.add(code);
      highlightKeys(down);
      press(code);
    }
  }
});
document.addEventListener('keyup', (e) => {
  if (down.delete(e.code)) highlightKeys(down);
});
window.addEventListener('blur', () => {
  clear();
  if (mode === 'drive') pause();
  if (mode === 'replay' && playing) toggle();
});
$('scene').onpointerdown = (e) => {
  if (mode !== 'drive' && mode !== 'replay') return;
  pointer = e;
  $('scene').setPointerCapture(e.pointerId);
};
$('scene').onpointermove = (e) => {
  if (pointer?.pointerId !== e.pointerId) return;
  drag.x = clamp((pointer.clientX - e.clientX) * 0.007, -Math.PI, Math.PI);
  drag.y = clamp((e.clientY - pointer.clientY) * 0.004, -0.58, 0.45);
};
$('scene').onlostpointercapture = () => {
  pointer = null;
};
function touchControls() {
  const bar = $('touch');
  bar.replaceChildren();
  bar.hidden = !matchMedia('(pointer:coarse)').matches;
  if (bar.hidden) return;
  const keys = [
    ['KeyQ', 'leftBlink', 'touchSignal', '←'],
    ['KeyE', 'rightBlink', 'touchSignal', '→'],
    ['KeyJ', 'lookLeft', 'touchLook', '←'],
    ['KeyL', 'lookRight', 'touchLook', '→'],
    ['KeyR', 'reverse', 'reverse', 'R'],
    ['KeyF', 'drive', 'drive', 'F'],
    ['KeyA', 'steerLeft', 'touchSteer', '←'],
    ['KeyD', 'steerRight', 'touchSteer', '→'],
    ...(exam.manual
      ? [
          ['down', 'downshift', 'gears', '−'],
          ['up', 'upshift', 'gears', '+'],
        ]
      : []),
    ['Space', 'belt', 'touchPark', 'Ⓟ'],
    ...(exam.manual ? [['ShiftLeft', 'clutch', 'touchClutch', 'Shift']] : []),
    ['KeyS', 'brake', 'brake', 'S'],
    ['KeyW', 'gas', 'touchGas', 'W'],
  ];
  for (const [code, name, short, symbol] of keys) {
    const el = document.createElement('button');
    el.dataset.key = code.replace(/^Key/, '');
    el.dataset.label = name;
    label(el, t(name));
    const text = document.createElement('span');
    text.dataset.t = short;
    text.textContent = t(short);
    el.append(symbol, text);
    bar.append(el);
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId);
      e.preventDefault();
      el.classList.add('pressed');
      down.add(code);
      if (code === 'up' || code === 'down')
        press('Digit' + clamp(exam.car.gear + (code === 'up' ? 1 : -1), 1, 5));
      else press(code);
    };
    el.onlostpointercapture = () => {
      down.delete(code);
      el.classList.remove('pressed');
    };
  }
}
const held = (...keys) => keys.some((code) => down.has(code));
function frame(now) {
  nextFrame = null;
  if (mode === 'class') return;
  const dt = clamp((now - previous) / 1000, 0, 0.2);
  previous = now;
  let c = exam.car,
    time = exam.time;
  if (!pointer) {
    drag.x *= Math.exp(-dt * 12);
    drag.y *= Math.exp(-dt * 12);
  }
  if (mode === 'drive') {
    const input = {
      gas: held('KeyW', 'ArrowUp'),
      brake: held('KeyS', 'ArrowDown'),
      clutch: held('ShiftLeft', 'ShiftRight'),
      steer: Number(held('KeyD', 'ArrowRight')) - Number(held('KeyA', 'ArrowLeft')),
      look: held('KeyJ') ? -1.61 : held('KeyL') ? 1.61 : held('KeyV') ? Math.PI : drag.x,
    };
    lag += dt;
    while (lag >= tick && !exam.done) {
      exam.step(input);
      lag -= tick;
    }
    time = exam.time;
    events(time);
    hud(exam, t, warning && time - warning.t < 2.4 ? warning : null);
    if (exam.done) finish();
  } else if (mode === 'replay') {
    if (playing) {
      replayTime = Math.min(exam.time, replayTime + dt * Number($('rate').value));
      events(replayTime);
      if (replayTime >= exam.time) toggle();
    }
    c = exam.replay(replayTime);
    time = replayTime;
    const incident = exam.events.findLast((e) => (e.loss || e.tip) && e.t <= time && time - e.t < 2.7);
    $('incident').textContent = incident ? t(incident.key) + (incident.loss ? ' −' + incident.loss : '') : '';
    $('replaySpeed').textContent = gearLabel(c) + '   ·   ' + Math.round(Math.abs(c.v) * 3.6) + ' km/h';
    $('replayScore').textContent = exam.lesson
      ? t('tutorial')
      : exam.training
        ? t('trainingMode')
        : c.score + ' / 100';
    $('seek').value = time;
    $('stamp').textContent = clock(time) + ' / ' + clock(exam.time);
  }
  if (now > captionUntil) $('subtitle').hidden = true;
  sound.update(
    c,
    time,
    mode === 'drive' || (mode === 'replay' && playing),
    mode === 'replay' && $('camera').value !== 'cabin',
  );
  world.draw(
    c,
    mode === 'home' ? 'menu' : mode,
    time,
    dt,
    $('camera').value,
    exam.level,
    drag,
    mode === 'home'
      ? $('lobby').getBoundingClientRect()
      : mode === 'menu'
        ? $('setup').getBoundingClientRect()
        : mode === 'result'
          ? $('result').getBoundingClientRect()
          : null,
  );
  queueFrame();
}

translate();
showMenu();
school.restore();
try {
  // Keep theory usable when WebGL or the remote 3D library is unavailable.
  const { createView } = await import('./view.js');
  world = createView($('scene'));
  setup();
  for (const id of ['tutorial', 'trainCourse', 'practical']) $(id).disabled = false;
  $('driveStatus').hidden = true;
  school.render();
  if (mode !== 'class') frame(performance.now());
} catch (err) {
  world = null;
  $('driveStatus').dataset.t = 'error';
  $('driveStatus').textContent = t('error');
  console.warn(err);
}
