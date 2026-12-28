// Watches a recording: the time bar, the speed, the cameras and the piece to
// save. The game itself stands still meanwhile, or goes on if it is a room.
import { angles, replayCamera } from './replay-camera.js';
import { createTape, rate } from './tape.js';
import { maxPitch } from './weapons.js';
import { aboard } from './aviation.js';
import { occupiedCar } from './core.js';
import { isHeavy } from './drivetrain.js';
import { sharedRide } from './duo.js';

const { max, min, hypot } = Math;
const clamp = (x, a, b) => max(a, min(b, x));
const speeds = [0.25, 0.5, 1, 2, 4];
const droneTilt = -0.34;

export const clock = (ticks) => {
  const s = Math.floor(ticks / rate + 1e-6), two = (n) => String(n).padStart(2, '0');
  return (s >= 3600 ? Math.floor(s / 3600) + ':' + two(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + two(s % 60);
};

export function replayMode({ $, city, t, notice, controls, reset, takePhoto, save, list }) {
  const bar = $('replay'), time = $('replay-time'), marks = $('replay-marks');
  const pace = $('replay-speed'), view = $('replay-camera');
  const fingers = new Map();
  let tape = null, at = 0, playing = false, speed = 1, lens, cam, take = null, from = 0, to = 0;
  let frame = null, shown = '', failed = 0;

  // Only the time and the bar change at every frame.
  function show() {
    const now = clock(at);
    if (now !== shown) $('replay-now').textContent = shown = now;
    time.value = at;
    time.setAttribute('aria-valuetext', now);
    time.parentElement.style.setProperty('--at', (tape.ticks ? at / tape.ticks : 0) * 100 + '%');
  }
  function cuts() {
    const track = time.parentElement.style, percent = (n) => (tape.ticks ? n / tape.ticks : 0) * 100 + '%';
    track.setProperty('--from', percent(from));
    track.setProperty('--to', percent(to));
    const whole = !from && to === tape.ticks;
    time.parentElement.classList.toggle('cut', !whole);
    $('replay-from').setAttribute('aria-pressed', String(from > 0));
    $('replay-to').setAttribute('aria-pressed', String(to < tape.ticks));
    $('replay-length').textContent = whole ? '' : clock(to - from);
  }
  function play(on) {
    playing = on;
    // From the end, it starts over.
    if (on && at >= tape.ticks - 1) go(from < tape.ticks - rate ? from : 0);
    bar.classList.toggle('playing', on);
    $('replay-play').setAttribute('aria-label', t(on ? 'replayPause' : 'replayPlay'));
    $('replay-play').title = t(on ? 'replayPause' : 'replayPlay');
  }
  function go(next) {
    const back = next < at || next - at > rate;
    at = clamp(next, 0, tape.ticks);
    if (back) lens.jump();
    show();
  }
  const focus = () => city.focus({ preventScroll: true });
  // How far away the camera usually stands, from what the player is in.
  function size(w, p, car) {
    if (p.drone) return 4;
    if (aboard(w, p)) return 15;
    if (p.boat) return 9;
    if (!car) return 4.2;
    return isHeavy(car) || car.ramp ? 14 : ['bike', 'moto'].includes(car.type) ? 5.6 : 7.8;
  }

  const mode = {
    get on() {
      return !!tape;
    },
    get state() {
      return { at, playing, speed, angle: lens?.angle, from, to, ticks: tape?.ticks, frame, lens };
    },
    open(reels, { from: first, to: last, start = 0 } = {}, live = {}) {
      const next = createTape(reels, { from: first, to: last });
      if (next.ticks < 2) return notice(t('replayEmpty'));
      reset();
      if (tape) mode.close(true);
      tape = next;
      lens = replayCamera();
      lens.ahead = (seconds) => tape.where(min(tape.ticks, at + seconds * rate));
      cam = { yaw: 0, pitch: 0, fps: live.fps || 60, first: false, cinema: false, parking: null, replay: true, motion: { pose: (item) => item } };
      from = 0;
      to = tape.ticks;
      at = clamp(start < 0 ? tape.ticks + start : start, 0, tape.ticks);
      take = null;
      failed = 0;
      shown = '';
      time.max = tape.ticks;
      $('replay-total').textContent = clock(tape.ticks);
      marks.replaceChildren(
        ...tape.marks.map((m) => {
          const mark = document.createElement('i');
          mark.className = m.kind;
          mark.style.left = (m.t / tape.ticks) * 100 + '%';
          return mark;
        }),
      );
      const moments = tape.marks.length > 0;
      $('replay-before').disabled = $('replay-after').disabled = !moments;
      view.value = lens.angle;
      setSpeed(1);
      bar.hidden = false;
      document.body.classList.add('replay');
      cuts();
      go(at);
      play(true);
      focus();
      return true;
    },
    close(next) {
      if (!tape) return;
      tape = frame = null;
      playing = false;
      fingers.clear();
      reset();
      document.body.classList.remove('replay', 'replay-free');
      if (next) return;
      bar.hidden = true;
      focus();
    },
    get cut() {
      return { reels: tape.reels, from: tape.from + Math.round(from), to: tape.from + Math.round(to) };
    },
    pause: () => tape && play(false),
    face: () => {
      if (lens.angle !== 'free') setAngle('free');
      lens.face();
      focus();
    },
    touch: (e) => fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }),
    lift: (e) => fingers.delete(e.pointerId),
    // One finger or the mouse turns the camera and two fingers zoom.
    drag(e) {
      const last = fingers.get(e.pointerId);
      if (!last) return;
      const now = { x: e.clientX, y: e.clientY };
      const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
      fingers.set(e.pointerId, now);
      if (other) {
        const apart = (a) => max(20, hypot(a.x - other.x, a.y - other.y));
        return mode.zoomBy(50 * Math.log(apart(now) / apart(last)));
      }
      const dx = now.x - last.x, dy = now.y - last.y;
      if (lens.angle !== 'inside') return lens.look(dx, dy);
      cam.yaw += dx * 0.004;
      cam.pitch = clamp(cam.pitch - dy * 0.004, -1, 1);
    },
    zoomBy: (amount) => lens.zoomBy(amount),
    // Whether the key moves the free camera.
    key(e, name) {
      const inside = bar.contains(e.target) && e.target !== time;
      if (inside && e.target.matches('select') && /^(Arrow|Home|End|Page|Enter|Space)/.test(e.code)) return false;
      if (name === 'Tab' || (inside && /^(Enter|Space)$/.test(e.code))) return false;
      const far = e.shiftKey ? 30 : 5;
      const run = {
        Escape: mode.close, ']': mode.close, Enter: () => save(mode.cut), L: list, '[': photo, ' ': () => play(!playing),
        ArrowLeft: () => go(at - far * rate), ArrowRight: () => go(at + far * rate), Home: () => go(0), End: () => go(tape.ticks),
        ArrowUp: () => faster(1), ArrowDown: () => faster(-1), '+': () => mode.zoomBy(4), '-': () => mode.zoomBy(-4),
        ',': () => step(-1), '.': () => step(1), B: () => moment(-1), N: () => moment(1), I: () => mark('from'), O: () => mark('to'),
        C: () => setAngle(angles[(angles.indexOf(lens.angle) + 1) % angles.length]), R: mode.face,
      }[name] ?? (angles[name - 1] && (() => setAngle(angles[name - 1])));
      if (!run) return true;
      e.preventDefault();
      // Holding a key keeps moving through the recording, and nothing else.
      if (!e.repeat || /^(Arrow(Left|Right)|[,.+-])$/.test(name)) run();
      return false;
    },
    draw(render, delta) {
      const passed = playing ? delta * speed : 0;
      if (playing) {
        at = min(tape.ticks, at + passed * rate);
        if (at >= tape.ticks) play(false);
        show();
      }
      frame = tape.at(at);
      const { w, p, mate, fraction } = frame;
      if (!p) throw Error('player');
      if (frame.take !== take) lens.jump();
      take = frame.take;
      const car = occupiedCar(w, p), inside = lens.angle === 'inside';
      lens.size = size(w, p, car);
      lens.delta = passed;
      lens.still = delta;
      lens.input = lens.angle === 'free' ? controls() : {};
      Object.assign(cam, {
        fraction, first: inside, photo: inside ? null : lens, fps: mode.fps || cam.fps, zoom: false,
        flight: p.drone ? { first: inside, pitch: cam.pitch + droneTilt } : null,
        ...sharedRide(mate, car),
      });
      // The arms follow the aim of that moment.
      const armed = p.weapon && !car && !p.drone, own = cam.pitch, turned = cam.yaw;
      if (armed) cam.pitch = clamp((p.aim || 0) + (inside ? own : 0), -maxPitch, maxPitch);
      if (cam.gunner && inside) {
        cam.yaw = cam.outside.a - car.a + turned;
        cam.pitch = clamp(cam.outside.aim + own, -maxPitch, maxPitch);
      }
      render(w, p, cam, at / rate + 1000, passed, null);
      cam.pitch = own;
      cam.yaw = turned;
      if (playing) tape.prepare(at);
      failed = 0;
      return {
        w, p, car, sound: playing && speed === 1,
        ears: {
          a: inside ? (car || p).a + cam.yaw : lens.eye.yaw, cabin: inside && !!car && !cam.gunner, indoors: false,
          armed: cam.gunner || cam.guard, change: cam.cover?.reload,
        },
      };
    },
    // A file may pass the checks and still hold something that can't be drawn.
    broken(error) {
      console.warn(error);
      if (++failed < 3) return;
      mode.close();
      notice(t('replayBroken'));
    },
  };
  function setSpeed(next) {
    speed = next;
    pace.value = next;
  }
  const faster = (by) => setSpeed(speeds[clamp(speeds.indexOf(speed) + by, 0, speeds.length - 1)]);
  function setAngle(next) {
    lens.angle = next;
    view.value = next;
    cam.yaw = cam.pitch = 0;
    document.body.classList.toggle('replay-free', next === 'free');
    if (next === 'free' && !matchMedia('(pointer: coarse)').matches) notice(t('replayFree'));
  }
  // One recorded step at a time, while it stands still.
  function step(by) {
    play(false);
    at = clamp(Math.round(at) + by, 0, tape.ticks);
    show();
  }
  function moment(by) {
    const lead = 2 * rate, list = tape.marks.map((m) => max(0, m.t - lead));
    const next = by > 0 ? list.find((m) => m > at + 2) : list.findLast((m) => m < at - rate);
    if (next !== undefined) go(next);
    else if (by < 0) go(0);
  }
  function mark(end) {
    const here = Math.round(at);
    if (end === 'from') from = from === here ? 0 : here;
    else to = to === here ? tape.ticks : here;
    // The other end gives way instead of refusing.
    if (from >= to - 2) end === 'from' ? (to = tape.ticks) : (from = 0);
    if (from >= to - 2) from = 0;
    cuts();
  }
  function photo() {
    if (!frame) return;
    play(false);
    takePhoto({ w: frame.w, p: frame.p, cam, time: at / rate + 1000, eye: lens.angle === 'inside' ? null : { ...lens.eye } });
  }

  for (const key of angles) view.add(new Option('', key));
  for (const value of speeds) pace.add(new Option(value + '×', value));
  time.oninput = () => go(+time.value);
  time.onpointerup = focus;
  pace.onchange = () => {
    setSpeed(+pace.value);
    focus();
  };
  view.onchange = () => {
    setAngle(view.value);
    focus();
  };
  const click = (id, run) =>
    ($(id).onclick = () => {
      run();
      if (tape && !document.querySelector('dialog[open]')) focus();
    });
  click('replay-play', () => play(!playing));
  click('replay-back', () => go(at - 5 * rate));
  click('replay-on', () => go(at + 5 * rate));
  click('replay-before', () => moment(-1));
  click('replay-after', () => moment(1));
  click('replay-from', () => mark('from'));
  click('replay-to', () => mark('to'));
  click('replay-save', () => save(mode.cut));
  click('replay-list', list);
  click('replay-photo', photo);
  click('replay-close', () => mode.close());
  mode.translate = () => {
    [...view.options].forEach((o, i) => (o.textContent = i + 1 + ' · ' + t('angle-' + o.value)));
    for (const [id, key] of Object.entries({
      'replay-time': 'replayTime', 'replay-speed': 'replaySpeed', 'replay-camera': 'camera', 'replay-back': 'replayBack', 'replay-on': 'replayOn',
      'replay-before': 'replayBefore', 'replay-after': 'replayAfter', 'replay-from': 'replayFrom', 'replay-to': 'replayTo', 'replay-photo': 'photo',
    })) {
      $(id).setAttribute('aria-label', t(key));
      $(id).title = t(key);
    }
    bar.setAttribute('aria-label', t('replay'));
    if (tape) play(playing);
  };
  return mode;
}
