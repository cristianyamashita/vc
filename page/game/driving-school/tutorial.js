import { angle, light, traffic } from './course.js';
import { Exam, tick } from './simulation.js';

// Use road speed so the suggested gear remains visible while the learner
// has the clutch down and the engine drops to idle.
const shiftSpeeds = [0, 25, 42, 62, 80, Infinity];

export const lessons = [
  { cue: 'tutorial', keys: ['J', 'L'], hold: true },
  { cue: 'learnSignal', keys: ['E'] },
  { cue: 'learnMove', keys: ['W'], hold: true },
  { cue: 'learnTurn', keys: ['D'] },
  { cue: 'learnFollow', keys: ['W'], hold: true },
  { cue: 'learnBrake', keys: ['S'], hold: true },
  { cue: 'learnPark', keys: ['Space'] },
];

// A full training lap shares the physical and traffic checks with a test.
// Keep observations in the replay, but do not award points or apply a timer.
export class Practice extends Exam {
  constructor(course, level, manual) {
    super({ ...course, time: Infinity, training: true }, level, manual);
    this.training = true;
    this.looked = new Set();
  }
  judge(dist) {
    const { car, note, distance } = this;
    if (!this.moving) {
      if (car.look < -1) this.looked.add('J');
      if (car.look > 1 && car.look < 2.5) this.looked.add('L');
    }
    if (note.turn && distance < 35 && car.look * note.turn > 1 && Math.abs(car.look) < 2.5) note.checked = true;
    super.judge(dist);
  }
  // The prompts reflect the actual pedals, road position, lights and crossing
  // traffic. A learner who stops too early needs a nudge to roll forward.
  guidance() {
    const { car: c, note: n, distance: d, speed, manual } = this;
    const prompt = (cue, ...keys) => ({ cue, keys });
    const brake = (cue) => (manual && speed < 12 ? prompt('trainingClutch', 'Shift', 'S') : prompt(cue, 'S'));
    const brakingDistance = 0.55 * Math.abs(c.v) + (c.v * c.v) / 9;
    const entry = d - (n.approach || 0);
    const parking = n.action === 'finish';
    if (c.stalled) return prompt('restart', 'Shift', 'W');
    if (this.drift || this.offroad) return prompt('returnToRoute', 'G');
    if (parking && d < -0.8) {
      if (speed > 0.6 && c.gear !== -1) return brake('stopFirst');
      if (c.gear !== -1) return manual ? prompt('reverse', 'Shift', 'R') : prompt('reverse', 'R');
      return prompt('trainingReverse', 'W');
    }
    if (parking && d <= 2.6) return speed > 0.5 ? brake('trainingStop') : prompt('park', 'Space');
    if (n.action === 'stop' && d <= (n.stopWindow ?? 6) && !n.stopped)
      return brake(speed < 0.4 ? 'hold' : 'trainingStop');
    if ((n.key === 'rail' || n.checkBoth) && n.stopped && !(n.left && n.right))
      return prompt(
        n.key === 'rail' ? 'trainingRail' : 'lookBoth',
        ...(manual ? ['Shift'] : []),
        'S',
        ...(!n.left ? ['J'] : []),
        ...(!n.right ? ['L'] : []),
      );
    if (n.key === 'hill' && n.stopped && !n.held) return prompt('park', 'Space');
    if (c.hand) return prompt('trainingHand', 'Space');
    if (manual && (c.gear <= 0 || (c.gear > 1 && speed < 8))) return prompt('trainingFirst', 'Shift', '1');
    if (c.gear <= 0) return prompt('drive', 'F');
    if (!this.moving && this.looked.size < 2)
      return prompt('trainingLook', ...['J', 'L'].filter((k) => !this.looked.has(k)));
    if (n.action === 'signal') {
      const phase = light(this.signalTime);
      if (phase === 'red' || (phase === 'amber' && d > brakingDistance)) {
        if (d < Math.max(6, brakingDistance + 3))
          return brake(phase === 'red' ? 'trainingRed' : 'trainingStop');
        return prompt(phase === 'red' ? 'trainingRed' : 'amber');
      }
      if (phase === 'green' && speed < 2) return prompt('trainingGreen', 'W');
    }
    if (n.action === 'yield' && traffic(this.course, c, this.time).walking)
      return d < Math.max(6, brakingDistance + 4) ? brake('yield') : prompt('yield');
    if (
      (parking || (n.action === 'stop' && !n.stopped)) &&
      d < brakingDistance + (n.stopWindow || parking ? 1 : 4) &&
      speed > 2
    )
      return brake('trainingStop');
    if (n.turn && entry > 0 && entry < 32 && !n.signaled && c.signal !== n.turn)
      return n.turn > 0 ? prompt('rightBlink', 'E') : prompt('leftBlink', 'Q');
    if ((n.key === 'avoid' || n.key === 'returnLane') && d < 30 && d > 4 && !n.checked)
      return prompt('trainingChange', n.turn > 0 ? 'L' : 'J');
    if (n.limit && n.action !== 'speed' && entry < brakingDistance + 12 && speed > n.limit + 1)
      return prompt('trainingBrake', 'S');
    if (speed > this.speedLimit + 1) return prompt('trainingSlow', 'S');
    if (manual && speed > shiftSpeeds[c.gear]) return prompt('trainingShift', 'Shift', String(c.gear + 1));
    if (!this.moving || speed < 1.5) return prompt('ready', 'W');
    if (n.action === 'speed' && !n.met) return prompt('trainingAccelerate', 'W');
    if ((parking || n.action === 'stop') && !n.stopped && d < 12) return prompt('trainingRoll');
    if (n.end && d > 0 && d < 15) return prompt('trainingEntry');
    const ahead = this.course.route.at(c.s + Math.min(8, 3 + Math.abs(c.v) * 0.55));
    const turn = angle(ahead.a - c.a);
    if (Math.abs(turn) > 0.12)
      return this.rules.assist ? prompt('trainingAssist') : prompt('trainingBend', turn > 0 ? 'D' : 'A');
    return prompt('trainingProceed');
  }
  deduct(key, base, delay = 4) {
    if (this.time < (this.cooldown[key] ?? -1)) return;
    this.cooldown[key] = this.time + delay;
    this.events.push({ t: this.time, key, tip: true });
  }
  record() {
    // Waiting for a key is unlimited. Keep just the endpoints of a stationary
    // interval so replay timing stays accurate without storing every tick.
    const last = this.frames.at(-1),
      prev = this.frames.at(-2);
    if (
      !this.done &&
      !this.car.v &&
      prev &&
      Object.keys(this.car).every((k) => this.car[k] === last[k] && last[k] === prev[k])
    ) {
      last.t = this.time;
      return;
    }
    super.record();
  }
}

// Use the same marked stopping lane, vehicle, controls and replay as the exam.
// Extra approach distance leaves room for the first acceleration exercise.
export class Tutorial extends Practice {
  constructor(course) {
    super({ ...course, ...course.practice('bay', 48), drill: 'tutorial' }, 0, false);
    this.stage = 0;
    this.checked = new Set();
    const { route } = this.course;
    this.turnAt = route.points.find((p) => angle(p.a - this.car.a) > 0.02).s;
  }
  get lesson() {
    return lessons[this.stage];
  }
  get speedLimit() {
    return 10;
  }
  deduct() {} // There is no score or time limit in a lesson.
  action(key) {
    // A tap can begin and end between two physics frames.
    if (this.lesson.cue === 'learnTurn' && key === 'steerRight') this.turning = true;
    if (
      (this.lesson.cue === 'learnSignal' && key === 'right') ||
      (this.lesson.cue === 'learnPark' && key === 'hand') ||
      ['light', 'wipe'].includes(key)
    )
      return super.action(key);
  }
  advance() {
    this.stage++;
    this.cue(this.lesson.cue);
  }
  step(input) {
    const cue = this.lesson.cue;
    const drive = cue === 'learnMove' || cue === 'learnFollow';
    const accelerating = drive && input.gas && !(cue === 'learnFollow' && input.steer);
    // The instructor holds the car at the corner and before the line when
    // the learner needs more time. Only the learner's own brake counts.
    const waiting =
      cue === 'learnTurn' ||
      cue === 'learnPark' ||
      (drive && !accelerating) ||
      (cue === 'learnBrake' && this.distance < 1.6);
    this.input = input;
    if (cue === 'learnTurn' && input.steer > 0) this.turning = true;
    super.step({
      gas: accelerating,
      brake: waiting || input.brake,
      steer: cue === 'learnTurn' && this.turning ? 1 : 0,
      look: input.look,
    });
  }
  judge() {
    const c = this.car;
    switch (this.lesson.cue) {
      case 'tutorial':
        if (c.look < -1 && this.input.look < -1) this.checked.add('J');
        if (c.look > 1 && this.input.look > 1 && this.input.look < 2.5) this.checked.add('L');
        if (this.checked.size === 2) this.advance();
        break;
      case 'learnSignal':
        if (c.signal === 1) this.advance();
        break;
      case 'learnMove':
        if (c.s >= this.turnAt - 0.8) this.advance();
        break;
      case 'learnTurn':
        if (this.turning && c.steer > 0.25) this.advance();
        break;
      case 'learnFollow':
        if (this.distance < 9) c.signal = 0;
        if (this.distance <= 6) this.advance();
        break;
      case 'learnBrake':
        this.held = !this.input.gas && this.input.brake && this.speed < 0.4 ? (this.held || 0) + tick : 0;
        if (this.held >= 0.6) this.advance();
        break;
      case 'learnPark':
        if (c.hand) this.finish('complete');
        break;
    }
  }
}
