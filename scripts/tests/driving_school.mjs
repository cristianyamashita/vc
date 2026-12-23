// Run with node scripts/tests/driving_school.mjs. The test driver is only
// allowed the same digital pedal, steering and indicator inputs as a player.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { angle, light, makeCourse, traffic } from '../../page/game/driving-school/course.js';
import { Exam, tick, gearLabel } from '../../page/game/driving-school/simulation.js';
import { Practice, Tutorial, lessons } from '../../page/game/driving-school/tutorial.js';
import { translator } from '../../page/game/driving-school/strings.js';
import { instructions } from '../../page/game/driving-school/instructions.js';

const courses = [0, 1, 2].map(makeCourse);
const idle = { gas: false, brake: false, steer: 0 };
function completeTutorial(course) {
  const lesson = new Tutorial(course);
  const drive = (input, seconds = 0.5) => {
    for (let i = 0; i < Math.ceil(seconds / tick); i++) lesson.step({ ...idle, look: 0, ...input });
  };
  assert.equal(lesson.limit, Infinity);
  assert.ok(lesson.rules.assist && !lesson.manual);
  drive({}, 3); // Let the engine settle at idle.
  const parkedFrames = lesson.frames.length;
  drive({}, 5);
  assert.equal(lesson.frames.length, parkedFrames);
  assert.ok(lesson.frames.at(-1).t >= lesson.time - tick * 4);
  lesson.action('hand');
  lesson.action('right');
  drive({ gas: true, look: Math.PI });
  drive({});
  assert.equal(lesson.car.s, 0);
  assert.equal(lesson.checked.size, 0);
  drive({ look: -1.61 });
  assert.equal(lesson.stage, 0);
  drive({ look: 1.61 }, 0.8);
  assert.equal(lesson.stage, 1);
  lesson.action('left');
  drive({ gas: true });
  assert.equal(lesson.stage, 1);
  lesson.action('right');
  drive({});
  assert.equal(lesson.stage, 2);
  drive({ gas: true }, 16);
  assert.equal(lesson.stage, 3);
  assert.equal(lesson.speed, 0);
  drive({ steer: -1 });
  assert.equal(lesson.stage, 3);
  if (course.id === 0) lesson.action('steerRight');
  drive({ steer: course.id === 0 ? 0 : 1 });
  assert.equal(lesson.stage, 4);
  drive({ gas: true, steer: 1 }, 3);
  assert.equal(lesson.speed, 0);
  drive({ gas: true }, 14);
  assert.equal(lesson.stage, 5);
  assert.ok(lesson.distance > 0 && lesson.distance < 6);
  lesson.action('hand');
  drive({ gas: true, brake: true }, 1);
  assert.equal(lesson.stage, 5);
  drive({ brake: true }, 1);
  assert.equal(lesson.stage, 6);
  assert.ok(!lesson.done);
  lesson.action('hand');
  drive({});
  assert.equal(lesson.done, 'complete');
  assert.ok(lesson.replay(lesson.time).hand);
  assert.deepEqual(
    lesson.events.map((ev) => ev.cue),
    lessons.map((step) => step.cue),
  );
  assert.equal(lesson.scoreLost, 0);
}
function completeLap(course, level, Mode = Exam) {
  const exam = new Mode(course, level, false),
    c = exam.car;
  let input;
  while (!exam.done) {
    const n = exam.note,
      d = exam.distance;
    if (n.turn && !n.entered && d < 26 + (n.approach || 0) && c.signal !== n.turn)
      exam.action(n.turn > 0 ? 'right' : 'left');
    const stop =
      (n.action === 'stop' && (!n.stopped || (n.checkBoth && !(n.left && n.right)))) ||
      (n.action === 'signal' &&
        (light(exam.signalTime) === 'red' || (light(exam.signalTime) === 'amber' && d > 7))) ||
      n.action === 'finish' ||
      (n.action === 'yield' && traffic(course, c, exam.time).walking);
    const brake = stop && d < (c.v * c.v) / 12 + c.v * 0.17 + 1.35;
    if (brake && exam.speed < 0.4 && !c.hand) exam.action('hand');
    if (!brake && c.hand) exam.action('hand');
    if (exam.counter % 5 === 0) {
      if (exam.training) {
        assert.ok(exam.time < 1000, 'Training lap did not finish');
        const { cue } = exam.guidance();
        assert.ok(translator('pt')(cue));
      }
      const aim = course.route.at(c.s + Math.min(12, 3.1 + c.v * 0.35));
      const a = angle(Math.atan2(aim.z - c.z, aim.x - c.x) - c.a);
      const steer = Math.atan2(5.4 * Math.sin(a), Math.hypot(aim.x - c.x, aim.z - c.z) + 1.35);
      let goal = n.action === 'speed' ? n.limit : Math.min(31, exam.speedLimit - 0.6);
      for (const nxt of exam.notes.slice(exam.index, exam.index + 2)) {
        if (nxt.limit)
          goal = Math.min(
            goal,
            Math.sqrt(nxt.limit ** 2 + 49 * Math.max(0, nxt.s - c.s - 6 - (nxt.approach || 0))),
          );
      }
      const turn = steer - c.steer * 0.88;
      input = {
        gas: !brake && exam.speed < goal,
        brake: brake || exam.speed > goal + 2,
        look:
          n.checkBoth && n.stopped
            ? n.left
              ? 1.4
              : -1.4
            : n.key === 'rail' && d < 8
              ? d > 2.5
                ? -1.4
                : 1.4
              : 0,
        steer: level && Math.abs(turn) > 0.016 ? Math.sign(turn) : 0,
      };
    }
    exam.step(input);
  }
  assert.equal(exam.done, 'complete');
  assert.equal(exam.passed, true);
  assert.equal(exam.score, 100);
  assert.equal(exam.index, exam.notes.length - 1);
  assert.ok(exam.notes.every((note) => note.spoken));
  assert.equal(exam.replay(0).x, course.route.at(0).x);
  assert.equal(exam.replay(exam.time).s, c.s);
  const before = JSON.stringify(exam.car);
  for (const frame of exam.frames.filter((_, i) => i % 20 === 0)) {
    const played = exam.replay(frame.t);
    assert.equal(played.x, frame.x);
    assert.equal(played.signal, frame.signal);
    assert.equal(played.gear, frame.gear);
    assert.ok(Number.isFinite(exam.replay(frame.t + tick).pitch));
  }
  assert.equal(before, JSON.stringify(exam.car));
  return exam;
}
for (const course of courses) {
  completeTutorial(course);
  assert.equal(course.activities.length, [8, 8, 12][course.id]);
  for (const key of course.activities) {
    const span = { ...course, ...course.exercise(key) };
    assert.ok(span.route.points.every((p) => course.paved(p.x, p.z)));
    const mark = span.route.at(span.notes[0].s);
    const positions = span.roadDrill
      ? course.notes.filter((n) => n.key === key).map((n) => course.route.at(n.s))
      : course.sections.filter((n) => n.key === key).map((n) => n.marker);
    assert.ok(positions.some((p) => Math.hypot(p.x - mark.x, p.z - mark.z) < 0.01));
    const test = completeLap(span, 0, Practice);
    assert.ok(test.course.drill === key);
    assert.ok(!test.events.some((ev) => ev.tip), key + ' should be possible without a warning');
  }
  const practice = completeLap(course, 0, Practice);
  assert.equal(practice.limit, Infinity);
  assert.ok(practice.training);
  let previous = Infinity;
  for (const level of [0, 1, 2]) {
    const exam = completeLap(course, level);
    assert.ok(exam.limit < previous);
    previous = exam.limit;
  }
  for (const note of course.notes) {
    assert.ok(instructions[note.key]);
    for (const lang of ['en', 'ja', 'pt']) assert.ok(translator(lang)(note.key));
  }
  assert.deepEqual(course.sections.map((n) => n.key).sort(), ['angles', 'bay', 'crank', 'sCurve']);
  for (const road of course.roads) {
    for (let i = 1; i < road.points.length; i++) {
      const a = road.points[i - 1],
        b = road.points[i];
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1, 'No artificial connection between adjacent lanes');
    }
  }
  for (const section of course.sections) {
    const drill = { ...course, ...course.practice(section.key) };
    const p = drill.route.at(drill.notes[0].s);
    assert.ok(Math.hypot(p.x - section.marker.x, p.z - section.marker.z) < 0.01);
    assert.ok(drill.route.points.every((p) => course.paved(p.x, p.z)));
    if (course.id !== 0) assert.ok(course.notes.includes(section));
    for (const level of [0, 1, 2]) completeLap(drill, level);
  }
}
for (const [key, lines] of Object.entries(instructions)) {
  assert.equal(lines.length, 3);
  assert.match(lines[2], /[ぁ-ん]/);
  const data = await readFile(new URL('../../page/game/driving-school/audio/' + key + '.mp3', import.meta.url));
  assert.ok(data.length > 4500);
}
function approach(id, key, delta = 0.02) {
  const course = courses[id],
    e = new Exam(course, 1, false);
  e.index = e.notes.findIndex((n) => n.key === key);
  const s = e.note.s - delta;
  e.moving = true;
  Object.assign(e.car, course.route.at(s), { s, v: 4 });
  return e;
}
for (const [id, task, reason] of [
  [0, 'stop', 'noStop'],
  [1, 'bay', 'noStop'],
  [2, 'angles', 'indicator'],
  [0, 'rail', 'check'],
  [1, 'right', 'indicator'],
  [1, 'signal', 'red'],
  [0, 'speed30', 'target'],
]) {
  const e = approach(id, task);
  e.step(idle);
  assert.ok(e.events.some((ev) => ev.key === reason && ev.loss > 0));
  if (reason === 'red') assert.equal(e.done, 'unsafe');
}
const pedestrian = approach(2, 'cross');
pedestrian.car.walkAt = 0.001;
pedestrian.step(idle);
assert.equal(pedestrian.done, 'unsafe');
const obstacle = approach(0, 'avoid');
Object.assign(obstacle.car, obstacle.course.cones[0]);
obstacle.car.s = obstacle.course.near(obstacle.car.x, obstacle.car.z);
obstacle.step(idle);
assert.ok(obstacle.events.some((ev) => ev.key === 'hit'));
const late = new Exam(courses[0], 1, false);
late.counter = Math.round(late.limit / tick) - 1;
late.step(idle);
assert.equal(late.done, 'timeout');
const mt = new Exam(courses[0], 1, true);
assert.equal(mt.action('-1'), 'needClutch');
for (let i = 0; i < 30; i++) mt.step({ ...idle, clutch: true });
mt.action('-1');
assert.equal(gearLabel(mt.car), 'R');
for (let i = 0; i < 80; i++) mt.step({ ...idle, gas: true });
assert.ok(mt.car.v < 0 && mt.car.x < 0);
for (let i = 0; i < 60; i++) mt.step({ ...idle, brake: true });
assert.equal(mt.car.stalled, true);
for (let i = 0; i < 30; i++) mt.step({ ...idle, gas: true, clutch: true });
assert.equal(mt.car.stalled, false);
mt.action('1');
assert.equal(gearLabel(mt.car), 'M1');
const reverse = new Exam(courses[0], 0, false);
for (let i = 0; i < 130; i++) reverse.step({ ...idle, gas: true });
assert.equal(reverse.action('-1'), 'stopFirst');
reverse.action('recover');
assert.equal(reverse.car.v, 0);
assert.ok(reverse.score < 100);
const learner = new Practice(courses[2], 1, false);
assert.deepEqual(learner.guidance().keys, ['J', 'L']);
for (let i = 0; i < 30; i++) learner.step({ ...idle, look: -1.6 });
assert.deepEqual(learner.guidance().keys, ['L']);
for (let i = 0; i < 60; i++) learner.step({ ...idle, look: 1.6 });
assert.deepEqual(learner.guidance().keys, ['W']);
learner.action('recover');
assert.equal(learner.score, 100);
assert.equal(learner.events.at(-1).tip, true);
learner.counter = Math.floor(5000 / tick);
learner.step(idle);
assert.ok(!learner.done);
learner.moving = true;
learner.index = learner.notes.findIndex((n) => n.key === 'rail');
learner.car.s = learner.note.s - 1;
assert.deepEqual(learner.guidance().keys, ['S']);
learner.note.stopped = true;
assert.deepEqual(learner.guidance().keys, ['S', 'J', 'L']);
learner.note.left = true;
assert.deepEqual(learner.guidance().keys, ['S', 'L']);
learner.index = learner.notes.findIndex((n) => n.key === 'hill');
learner.note.stopped = true;
assert.deepEqual(learner.guidance().keys, ['Space']);
learner.index = learner.notes.findIndex((n) => n.key === 'signal');
learner.time = 1;
learner.car.s = learner.note.s - 2;
assert.deepEqual(learner.guidance().keys, ['S']);
learner.time = 7;
assert.deepEqual(learner.guidance().keys, ['W']);
const manualLesson = new Practice({ ...courses[0], ...courses[0].exercise('stop') }, 0, true);
manualLesson.moving = true;
manualLesson.car.s = manualLesson.note.s - 1;
manualLesson.note.stopped = true;
assert.deepEqual(manualLesson.guidance().keys, ['Shift', 'S', 'J', 'L']);
const manualStraight = new Practice(courses[1], 1, true);
manualStraight.moving = true;
manualStraight.car.v = 8;
manualStraight.car.clutch = 1;
assert.deepEqual(manualStraight.guidance().keys, ['Shift', '2']);
console.log(
  'Driving school: three tutorials, three training laps, 28 coached exercises, nine exams, 36 section runs, grading, transmission, replay and Japanese voice files passed.',
);
