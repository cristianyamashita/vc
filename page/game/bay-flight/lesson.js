import { airports, destinations, tokyo } from './geography.js';
import { atmosphere, fleet, spawn } from './flight.js';

// The lesson uses the same controls, physics and instruments as free flight.
// Substituting a short final avoids making beginners fly the entire GPS leg.
const steps = [
  ['lessonPower', 'W', 'throttle'],
  ['lessonTakeoff', 'IAS', 'hud'],
  ['lessonClimb', '↑', 'view'],
  ['lessonTurn', '← →', 'view'],
  ['lessonCamera', 'C', 'camera'],
  ['lessonPanel', 'X', 'inspect'],
  ['lessonMap', 'M', 'map'],
  ['lessonLand', 'ILS', 'hud'],
  ['lessonStop', '␣', 'brake'],
  ['lessonDone', '✓', ''],
];
const $ = (id) => document.getElementById(id);
const trainingRunway = tokyo
  ? airports[0].strips[0]
  : destinations.find((r) => r.code === 'SFO' && r.id === '01R');
export function lessonFlight(start, r = trainingRunway) {
  return spawn({
    a: fleet.find((a) => a.name === 'Cessna 172'),
    r,
    start,
    approachDistance: 580,
    mode: 'easy',
    weather: { ...atmosphere('clear'), wind: 0, turb: 0 },
  });
}
export function flightLesson({ t, reposition, finish, enterCabin }) {
  let index = 0,
    held = 0,
    reading = '',
    paused = false,
    failed = false;
  const name = () => steps[index][0];
  const count = steps.length - 1;
  function render() {
    const [prompt, key, focus] = steps[index];
    $('coach').dataset.step = prompt;
    const step = Math.min(index + 1, count);
    $('lessonTitle').textContent = t('tutorial') + ' · ' + step + ' / ' + count;
    $('lessonText').textContent = reading
      ? reading === 'six'
        ? t('lessonScan')
        : t('instrument_' + reading) + ' · ' + t('lessonBack')
      : t(prompt);
    $('lessonKey').textContent = key;
    document.querySelector('#coach .progress div').style.width = (100 * step) / count + '%';
    $('continueLesson').textContent = t(
      index === count ? 'finish' : failed ? 'restart' : paused ? 'resume' : 'skip',
    );
    document.querySelector('.focusControl')?.classList.remove('focusControl');
    if (focus) $(focus).classList.add('focusControl');
  }
  function advance() {
    if (index === count) return finish(true);
    index++;
    held = 0;
    reading = '';
    if (name() === 'lessonPanel') enterCabin();
    if (name() === 'lessonLand') reposition('final');
    render();
  }
  function action(type, value) {
    if (name() === 'lessonPanel' && type === 'instrument') {
      if (!value && reading) return advance();
      if (value && value !== 'look') {
        reading = value;
        render();
      }
    }
    if (
      (name() === 'lessonCamera' && type === 'camera' && value) ||
      (name() === 'lessonPanel' && type === 'camera' && !value) ||
      (name() === 'lessonMap' && type === 'route')
    )
      advance();
  }
  function update(s, input, dt) {
    switch (name()) {
      case 'lessonPower':
        if (s.throttle >= 0.99) advance();
        break;
      case 'lessonTakeoff':
        if (!s.ground && s.agl > 4) advance();
        break;
      case 'lessonClimb':
        held = input.pitch > 0.25 ? held + dt : 0;
        if (held >= 0.45 && s.vs > 0) advance();
        break;
      case 'lessonTurn':
        if (Math.abs(s.bank) > 0.23) advance();
        break;
      case 'lessonLand':
        if (s.landed) advance();
        break;
      case 'lessonStop':
        if (s.gs < 0.3 && s.landed) advance();
        break;
    }
  }
  function skip(s) {
    if (name() === 'lessonPower') s.throttle = 1;
    if (name() === 'lessonTakeoff') reposition('air');
    if (name() === 'lessonLand') {
      // Skip ahead to the braking exercise, still on the selected runway.
      reposition('rollout');
    }
    advance();
  }
  return {
    render,
    skip,
    update,
    action,
    pause(value, fail) {
      if (value === paused && failed === fail) return;
      paused = value;
      failed = fail;
      render();
    },
    get rate() {
      return name() === 'lessonTakeoff'
        ? 2
        : name() === 'lessonLand'
          ? 3
          : name() === 'lessonPanel'
            ? 0.4
            : 1;
    },
    get locked() {
      return ['lessonTakeoff', 'lessonPanel', 'lessonLand', 'lessonDone'].includes(name());
    },
    get navigating() {
      return name() === 'lessonMap';
    },
    get complete() {
      return index === count;
    },
    get braking() {
      return name() === 'lessonStop';
    },
  };
}
