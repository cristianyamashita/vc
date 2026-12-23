import { angle, clamp, levels, light, mix, offset, traffic } from './course.js';

const stepToward = (v, to, step) => v + clamp(to - v, -step, step);
export const recoveryPenalty = 10;
const wheelbase = 2.7,
  gears = [0, 138, 83, 55, 40, 32];
export const tick = 1 / 90;
export function gearLabel(c) {
  if (c.stalled) return '!';
  return c.gear < 0 ? 'R' : c.gear ? (c.manual ? 'M' : 'D') + c.gear : 'N';
}
export class Exam {
  constructor(course, level, manual) {
    this.course = course;
    this.rules = levels[level];
    this.level = level;
    this.manual = manual;
    this.limit = Math.round(course.time * this.rules.time);
    this.car = {
      ...course.route.at(0),
      s: 0,
      v: 0,
      steer: 0,
      roll: 0,
      pitch: 0,
      bump: 0,
      spin: 0,
      rpm: 850,
      throttle: 0,
      brake: 0,
      clutch: 0,
      gear: 1,
      manual,
      stalled: false,
      hand: false,
      signal: 0,
      lamps: false,
      wiper: false,
      look: 0,
    };
    this.notes = course.notes.map((n) => ({ ...n }));
    this.time = this.counter = this.index = this.scoreLost = 0;
    this.events = [];
    this.frames = [];
    this.cooldown = {};
    if (!course.drill) this.cue('start');
    else {
      this.cue(course.drill);
      this.note.spoken = true;
    }
    this.record();
  }
  get score() {
    return Math.max(0, 100 - this.scoreLost);
  }
  get note() {
    return this.notes[this.index];
  }
  get distance() {
    const d = this.note.s - this.car.s;
    if (this.note.action !== 'finish' || d > 0) return d;
    const end = this.course.route.at(this.note.s);
    return (end.x - this.car.x) * Math.cos(end.a) + (end.z - this.car.z) * Math.sin(end.a);
  }
  get speed() {
    return Math.abs(this.car.v) * 3.6;
  }
  get signalTime() {
    return this.time + (this.course.signalOffset ?? 0);
  }
  get speedLimit() {
    const n = this.note;
    if (n.action === 'speed') return n.limit;
    if (n.limit && this.distance < 7 + (n.approach || 0)) return n.limit;
    if (this.car.s < this.slowUntil) return this.slowLimit;
    return 35;
  }
  cue(key) {
    this.events.push({ t: this.time, cue: key });
  }
  deduct(key, base, delay = 4) {
    if (this.time < (this.cooldown[key] ?? -1)) return;
    const loss = Math.min(this.score, Math.round(base * this.rules.loss));
    this.scoreLost += loss;
    this.events.push({ t: this.time, key, loss });
    this.cooldown[key] = this.time + delay;
  }
  action(key) {
    const c = this.car;
    if (this.done) return;
    if (key === 'left' || key === 'right') {
      const side = key === 'left' ? -1 : 1;
      c.signal = c.signal === side ? 0 : side;
      this.signalAt = this.time;
      this.cancelAt = undefined;
    }
    if (key === 'hand') c.hand = !c.hand;
    if (key === 'light') c.lamps = !c.lamps;
    if (key === 'wipe') c.wiper = !c.wiper;
    if (key === 'recover') {
      this.deduct('recover', recoveryPenalty, 0);
      Object.assign(c, this.course.route.at(c.s), { v: 0, steer: 0, throttle: 0, hand: false, signal: 0 });
      this.drift = 0;
      this.moving = false;
    }
    if (/^[-0-5]/.test(key)) {
      const gear = Number(key);
      if (this.manual && c.clutch < 0.52) return 'needClutch';
      if ((gear < 0 && c.v > 0.3) || (gear > 0 && c.v < -0.3) || this.speed * (gears[gear] ?? 138) > 6500)
        return 'stopFirst';
      c.gear = gear;
    }
  }
  finish(reason) {
    if (this.done) return;
    this.done = reason;
    this.passed = reason === 'complete' && this.score >= (this.course.drill ? 100 : this.rules.pass);
    this.record();
  }
  record() {
    this.frames.push({ ...this.car, t: this.time, score: this.score });
  }
  replay(t) {
    let lo = 0,
      hi = this.frames.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (this.frames[mid].t <= t) lo = mid;
      else hi = mid;
    }
    const a = this.frames[lo],
      b = this.frames[hi],
      p = clamp((t - a.t) / (b.t - a.t || 1), 0, 1);
    if (p >= 1) return b;
    const out = { ...a, t };
    if (Math.hypot(b.x - a.x, b.z - a.z) < 3) {
      for (const k of [
        'x',
        'z',
        's',
        'v',
        'steer',
        'spin',
        'pitch',
        'roll',
        'look',
        'rpm',
        'bump',
        'throttle',
        'brake',
        'clutch',
      ])
        out[k] = mix(a[k], b[k], p);
      out.a += angle(b.a - a.a) * p;
    }
    return out;
  }
  step(input) {
    if (this.done) return;
    this.counter++;
    this.time = this.counter * tick;
    if (this.time >= this.limit) return this.finish('timeout');
    const c = this.car;
    const { route, height, paved, near } = this.course;
    if (input.gas) this.moving = true;
    const v = Math.abs(c.v),
      assist = this.rules.assist,
      dt = tick;
    const aim = this.course.route.at(c.s + clamp(3.4 + v * 0.32, 3.5, 9));
    const bearing = angle(Math.atan2(aim.z - c.z, aim.x - c.x) - c.a);
    // Pure pursuit from the rear axle only on the learner setting. Driver
    // input always has priority and reversing is entirely manual.
    const help = assist && !input.steer && c.gear > 0 && Math.abs(bearing) < 1.3;
    const correction = Math.atan2(
      2 * wheelbase * Math.sin(bearing),
      Math.hypot(aim.x - c.x, aim.z - c.z) + 1.35,
    );
    const lock = clamp(Math.atan(19 / (v * v + 16)), 0.095, 0.62);
    const target = help ? correction : input.steer * lock;
    c.steer = stepToward(c.steer, clamp(target, -lock, lock), dt * (input.steer ? 1.26 : 2.05) * (0.45 + lock));
    c.look = stepToward(c.look, input.look || 0, dt * 6);
    c.clutch = stepToward(c.clutch, this.manual && input.clutch ? 1 : 0, dt * 4);
    const gear = c.gear;
    const uphill = Math.sin(c.pitch);
    if (c.stalled && c.clutch > 0.8 && input.gas) c.stalled = false;
    if (
      this.manual &&
      this.moving &&
      gear &&
      !c.stalled &&
      c.clutch < 0.35 &&
      v < 0.63 &&
      (input.brake || (gear > 1 && input.gas)) &&
      this.note.action !== 'finish'
    ) {
      c.stalled = true;
      this.deduct('stall', 3);
    }
    const drive = c.stalled ? 0 : gear && 1 - c.clutch;
    const speed = v * 3.6;
    let governor = Infinity;
    if (assist && gear > 0) {
      governor = this.note.action === 'speed' ? this.speedLimit + 0.65 : this.speedLimit - 1;
      if (this.note.action === 'finish' || (this.note.action === 'stop' && !this.note.stopped)) {
        governor = Math.min(governor, Math.sqrt(49 + 47 * Math.max(0, this.distance - 6)));
      }
      for (const n of this.notes.slice(this.index, this.index + 2)) {
        if (n.limit)
          governor = Math.min(
            governor,
            Math.sqrt(n.limit ** 2 + 50 * Math.max(0, n.s - c.s - 4 - (n.approach || 0))),
          );
      }
    }
    const gas = input.gas && !input.brake ? clamp((governor - speed) * 0.45, 0, 1) : 0;
    c.throttle = stepToward(c.throttle, gas, dt * (gas ? 2 : 4.6));
    c.brake = stepToward(c.brake, input.brake ? 1 : clamp((speed - governor) * 0.12, 0, 0.5), dt * 4);
    if (!this.manual && gear > 0) c.gear = speed > 45 ? 3 : speed > 23 ? 2 : 1;
    const revs = speed * (gears[c.gear] ?? 132);
    c.rpm = mix(
      c.rpm,
      c.stalled ? 0 : mix(820 + c.throttle * 5100, Math.max(820 + c.throttle * 710, revs), drive),
      dt * 12,
    );
    const pull = c.rpm > 6350 ? 0 : c.throttle * (gear < 0 ? 2.25 : 3.65 / (1 + 0.22 * (gear - 1)));
    const creep = this.moving && drive && !this.manual ? clamp(1.05 - v * 0.8, 0, 1) : 0;
    const resistance = 0.14 + v * v * 0.003 + (this.offroad ? 1.55 : 0) + (1 - c.throttle) * drive * 0.48;
    const accel = (pull + creep) * Math.sign(gear) * drive - uphill * 9.81;
    let next = stepToward(c.v + accel * dt, 0, dt * (resistance + c.brake * 7.4 + (c.hand ? 9 : 0)));
    if ((c.hand || c.brake > 0.15) && v < 0.06) next = 0;
    if (!this.moving) next = 0;
    // Midpoint bicycle kinematics. Lateral grip is limited by the friction
    // circle under braking. Body pitch and roll follow load with a delay.
    const longitudinal = (next - c.v) / dt;
    c.v = clamp(next, -5, 22);
    const grip = (this.offroad ? 3.3 : 8.5) * Math.sqrt(Math.max(0.22, 1 - (longitudinal / 9) ** 2));
    const yaw = clamp((c.v * Math.tan(c.steer)) / wheelbase, -grip / (v + 0.01), grip / (v + 0.01));
    const beta = Math.atan2(yaw * wheelbase * 0.5 * (c.v < 0 ? -1 : 1), v + 0.001);
    const heading = c.a + beta + (yaw * dt) / 2;
    const previous = { x: c.x, z: c.z, a: c.a };
    c.a += yaw * dt;
    c.x += Math.cos(heading) * c.v * dt;
    c.z += Math.sin(heading) * c.v * dt;
    if (this.barrier()) {
      this.deduct('hit', 15, 3);
      Object.assign(c, previous, { v: 0 });
    }
    c.spin += (dt * c.v) / 0.323;
    const front = offset(c, 0, 1.35),
      back = offset(c, 0, -1.35);
    const bump = (p) => {
      if (Math.abs(p.z - this.course.H) > 6) return 0;
      return 0.024 * clamp(1 - Math.abs(Math.abs(p.x - this.course.rail) - 0.64) / 0.22, 0, 1);
    };
    c.bump = (bump(front) + bump(back)) / 2;
    const slope = (height(front.x, front.z) + bump(front) - height(back.x, back.z) - bump(back)) / wheelbase;
    c.pitch = mix(c.pitch, Math.atan(slope) + clamp(longitudinal, -8, 4) * 0.003, dt * 11);
    c.roll = mix(c.roll, yaw * c.v * 0.006, dt * 8);
    // Project only onto a short, continuous piece of road. Nearby lanes at
    // intersections and the start/finish cannot advance the route.
    const d = v * dt * 1.35 + 0.005;
    c.s = near(c.x, c.z, Math.max(0, c.s - d), Math.min(route.length, c.s + d));
    const center = route.at(c.s),
      dist = Math.hypot(c.x - center.x, c.z - center.z);

    this.offroad = [front, back].some((p) =>
      [-0.78, 0.78].some((s) => {
        const w = offset(p, s);
        return !paved(w.x, w.z);
      }),
    );
    if (this.offroad) this.deduct('curb', 5, 3);
    if (dist > 2.1 && !this.offroad && this.note.key !== 'avoid' && this.note.key !== 'returnLane')
      this.deduct('lane', 5, 4);
    if (dist > 4.8) {
      if (!this.drift) this.cue('wrong');
      this.drift = (this.drift || 0) + dt;
      if (this.drift > 4 || dist > 9) this.action('recover');
    } else this.drift = 0;
    this.contact();
    if (this.course.id > 0 && (!this.course.drill || this.course.roadDrill)) this.crossings();
    if (this.done) return;
    if (this.speed > this.speedLimit + this.rules.tolerance) {
      this.fast = (this.fast || 0) + dt;
      if (this.fast > 0.65) {
        if (this.time > (this.cooldown.fast ?? 0) && this.time - this.events.findLast((e) => e.cue).t > 4)
          this.cue('slow');
        this.deduct('fast', 5);
        this.fast = -2;
      }
    } else this.fast = 0;
    if (Math.abs(yaw * c.v) > 6.7) this.deduct('corner', 4);
    if (c.hand && v > 3) this.deduct('skid', 5);
    if (c.v < -0.5 && gear >= 0 && slope > 0.02) this.deduct('rollback', 10);
    if (this.time >= this.cancelAt) {
      c.signal = 0;
      this.cancelAt = undefined;
    }
    if (!this.drift && !this.done) this.judge(dist);
    if (!this.score) this.finish('failed');
    if (this.counter % 4 === 0 && !this.done) this.record();
  }
  crossings() {
    const c = this.car;
    if (!c.trafficAt && this.note.key === 'signal') {
      const phase = (this.signalTime + 2) % 17;
      c.trafficAt = this.time + (phase < 1.5 ? 0 : 17 - phase);
    }
    if (!c.walkAt && this.note.action === 'yield' && this.distance < 27) c.walkAt = this.time;
    const other = traffic(this.course, c, this.time);
    if (Math.abs(c.x - 48.85) < 3.1 && Math.abs(c.z - other.carZ) < 3.1 && Math.abs(c.z - this.course.M) < 6) {
      this.deduct('collision', 100);
      this.finish('unsafe');
    }
    if (c.walkAt && other.walking && c.x < 55 && c.x > 49 && Math.abs(c.z - 3.7) < 2.5) {
      this.deduct('pedestrian', 50, 9);
      if (this.level > 0) this.finish('unsafe');
    }
  }
  barrier() {
    const { W, E, H, id } = this.course;
    const c = this.car;
    if (c.z > 1 && c.z < H - 1 && c.x > W && c.x < E - 5) return false;
    for (const side of [-0.88, 0.88])
      for (const end of [-2.28, 2.28]) {
        const p = offset(c, side, end);
        if (p.z < -4 || p.z > H + 4.9 || p.x < W - 4.9 || p.x > E + 5.9) return true;
        if (id === 2 && p.z > 27 && p.z < 110 && c.x > E - 6 && (p.x > E + 2 || p.x < E - 5.72)) return true;
      }
    return false;
  }
  contact() {
    const c = this.car;
    const hit = this.course.solids.find((p) => {
      const x = p.x - c.x,
        z = p.z - c.z;
      return (
        Math.abs(x * Math.cos(c.a) + z * Math.sin(c.a)) < 2.26 + p.r &&
        Math.abs(z * Math.cos(c.a) - x * Math.sin(c.a)) < 0.88 + p.r
      );
    });
    if (hit && !this.hit) {
      this.deduct('hit', 15, 1);
      c.v *= 0.18;
    }
    this.hit = !!hit;
  }
  judge(dist) {
    const c = this.car,
      n = this.note,
      d = this.distance;
    if (
      !n.spoken &&
      (d < (n.key === 'finish' ? 46 : Math.max(32, this.speed * 1.05) + (n.approach || 0)) ||
        (n.action === 'speed' && this.time > 4))
    ) {
      this.cue(n.key);
      n.spoken = true;
    }
    const entry = d - (n.approach || 0);
    if (n.turn && entry < 32 && entry > 0 && c.signal === n.turn && this.time - this.signalAt >= 0.65)
      n.signaled = true;
    if (n.action === 'speed' && this.speed >= n.target - 1) n.met = true;
    const checkRequired = n.key === 'rail' || n.checkBoth;
    if (checkRequired && d < 8 && (!n.checkBoth || n.stopped)) {
      if (c.look < -1) n.left = true;
      if (c.look > 1 && c.look < 2.5) n.right = true;
    }
    const stopWindow = n.stopWindow ?? 6;
    if (n.action === 'stop' && d <= stopWindow && this.speed >= 0.4 && !n.stopped) n.hold = 0;
    if (
      n.action === 'stop' &&
      d >= -0.4 &&
      d <= stopWindow &&
      this.speed < 0.4 &&
      dist < (n.key === 'bay' ? 1.2 : 1.9)
    ) {
      n.hold = (n.hold || 0) + tick;
      if (n.hold > 0.6 && !n.stopped) n.stopped = true;
      if (
        n.stopped &&
        (!this.course.drill || this.course.roadDrill) &&
        !n.clear &&
        (!checkRequired || (n.left && n.right))
      ) {
        n.clear = true;
        this.cue(n.key === 'hill' ? 'uphill' : n.key === 'bay' ? 'exitBay' : 'go');
      }
      if (c.hand) n.held = true;
    }
    if (n.action === 'finish') {
      if (
        d <= 4 &&
        dist < 1.7 &&
        this.speed < 0.55 &&
        c.hand &&
        Math.abs(angle(c.a - this.course.route.at(n.s).a)) < 0.48
      ) {
        if (!n.signaled) this.deduct('indicator', 5);
        if (d > 2.6 || d < -0.6) this.deduct('position', 4);
        this.finish('complete');
      }
      return;
    }
    if (n.turn && entry <= 0 && !n.entered) {
      n.entered = true;
      if (!n.signaled) this.deduct('indicator', 5);
      this.cancelAt = this.time + 1.35;
    }
    if (d > 0 && !(this.course.drill && !this.course.roadDrill && n.stopped)) return;
    if (n.end && c.s < n.end) return;
    if (n.action === 'speed' && !n.met) this.deduct('target', 8);
    if (n.action === 'stop') {
      if (!n.stopped) this.deduct('noStop', 25);
      else if (n.key === 'hill' && !n.held) this.deduct('noHand', 5);
      if (checkRequired && !(n.left && n.right)) this.deduct('check', 5);
    }
    if (n.action === 'signal' && light(this.signalTime) === 'red') {
      this.deduct('red', 25);
      if (this.level > 0) this.finish('unsafe');
    }
    if (n.limit && n.action !== 'speed' && !n.end) {
      this.slowUntil = c.s + (n.key === 'bend' ? 27 : 16);
      this.slowLimit = n.limit;
    }
    if (this.course.drill && this.index === this.notes.length - 1) this.finish('complete');
    else this.index++;
  }
}
