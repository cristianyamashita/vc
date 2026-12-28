// Leaning out of the window beside the passenger of a car: how far out somebody is, which way they
// face and what the drive does to their body. One of these serves Noa, who covers
// the player, and the player, while Noa drives. view.js draws them and people.js
// bends the skeleton.
const { abs, atan2, cos, exp, max, min, sin } = Math;
const ease = (rate, delta) => 1 - exp(-rate * delta);
const smooth = (x) => (x = max(0, min(1, x))) * x * (3 - 2 * x);
const wrap = (a) => atan2(sin(a), cos(a));
const outTime = 0.55, backTime = 0.7; // seconds

export function windowSeat() {
  let who = '', out = 0, course = 0, speed = 0, damage = 0, clock = 0;
  const feel = { side: 0, surge: 0, jolt: 0, shake: 0 };
  // What the body notices of the drive: curves, brakes and knocks.
  function ride(q, car, delta) {
    if (!(delta > 0)) return;
    const push = (q.v - speed) / delta;
    speed = q.v;
    const turn = max(-1, min(1, ((car.yawRate || 0) * q.v) / 11));
    feel.side += (turn - feel.side) * ease(7, delta);
    feel.surge += (max(-1, min(1, push / 11)) - feel.surge) * ease(6, delta);
    const hurt = (car.damage || 0) - damage;
    damage = car.damage || 0;
    if (hurt > 0.004 || abs(push) > 90) feel.jolt = min(1, feel.jolt + 0.35 + hurt * 4);
    feel.jolt *= exp(-5 * delta);
    clock += delta;
    feel.shake = sin(clock * 41) * feel.jolt + sin(clock * 23) * min(1, abs(q.v) / 55) * 0.08;
  }
  return {
    feel,
    get out() { return out; },
    // `aim` is the direction in the frame of the car, and `wanted` whether there is
    // any reason to be outside.
    step({ id, q, car, aim, wanted, delta }) {
      if (id + car.id !== who) {
        who = id + car.id;
        out = course = 0;
        speed = q.v;
        damage = car.damage || 0;
        feel.side = feel.surge = feel.jolt = 0;
      }
      ride(q, car, delta);
      out = wanted ? min(1, out + delta / outTime) : max(0, out - delta / backTime);
      // Straight ahead through the window, and only then towards the target.
      const goal = aim * smooth(out * 2 - 0.8);
      course += wrap(goal - course) * ease(wanted ? 13 : 8, delta);
      if (!out) course = 0;
      return out;
    },
    // A moment of a replay, which already knows how far out they were and which way.
    hold({ id, q, car, out: far, course: turn, delta }) {
      if (who !== 'replay' + id + car.id) {
        who = 'replay' + id + car.id;
        speed = q.v;
        damage = car.damage || 0;
        feel.side = feel.surge = feel.jolt = 0;
      }
      ride(q, car, delta);
      out = far;
      course = wrap(turn);
    },
    stop() {
      who = '';
      out = 0;
    },
    get course() { return course; },
    // How far through the opening, and how far up on the sill after that.
    get through() { return smooth(out * 1.8); },
    get up() { return smooth(out * 1.9 - 0.9); },
  };
}

// The place of the eyes on the way from the seat to the window, in the frame of the
// car: `eye` is where they end, on the side of that window.
export function eyesAt({ through, up }, eye) {
  const side = eye.z < 0 ? -1 : 1;
  const seat = { x: 0.02, y: 1.17, z: side * 0.37 };
  const past = { x: 0.06, y: min(1.3, eye.y - 0.5), z: eye.z + side * 0.24 };
  const mix = (a, b, c) => a + (b - a) * through + (c - b) * up;
  return { x: mix(seat.x, past.x, eye.x), y: mix(seat.y, past.y, eye.y), z: mix(seat.z, past.z, eye.z) };
}
