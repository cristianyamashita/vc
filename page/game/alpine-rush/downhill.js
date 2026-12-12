// Course coordinates are metres across (x) and downhill (s). The renderer uses z = -s.
const Downhill = (() => {
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const courses = [
    {
      name: 'Azure Pass',
      length: 840,
      altitude: 2840,
      grade: 0.235,
      width: 14,
      gates: 14,
      radius: 4.6,
      bend: 10,
      seed: 120,
    },
    {
      name: 'Pine Hollow',
      length: 1080,
      altitude: 2270,
      grade: 0.28,
      width: 12,
      gates: 20,
      radius: 3.9,
      bend: 14,
      seed: 18,
    },
    {
      name: 'Ember Ridge',
      length: 1340,
      altitude: 3510,
      grade: 0.335,
      width: 11,
      gates: 26,
      radius: 3.4,
      bend: 17,
      seed: 32,
    },
  ];
  const gravity = 15;
  function random(seed) {
    return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  }
  function course(id, relax = false) {
    const data = courses[id],
      rng = random(data.seed);
    const { radius, bend } = data;
    const length = relax ? Infinity : data.length;
    const count = relax ? 0 : data.gates;
    const width = data.width + (relax ? 4 : 0);
    const grade = data.grade * (relax ? 0.88 : 1);
    const c = { ...data, id, relax, origin: 0, length, width, grade };
    const center = (s) => {
      if (relax) {
        s += c.origin;
        return bend * (1.26 * Math.sin(s / 74) - 0.53 * Math.sin(s / 31) + 0.88 * Math.sin(s / 161));
      }
      // Ease into the first turn from a straight start apron.
      const u = clamp(s / 55, 0, 1);
      const path =
        id === 0
          ? 0.78 * Math.sin(s / 38) - 0.42 * Math.sin(s / 21) + 0.5 * Math.sin(s / 73)
          : id === 1
            ? -0.86 * Math.sin(s / 48) + 0.36 * Math.sin(s / 18) + 0.48 * Math.sin(s / 85)
            : 0.71 * Math.sin(s / 32) - 0.32 * Math.sin(s / 16) - 0.42 * Math.sin(s / 61);
      return bend * path * u * u * (3 - 2 * u);
    };
    const elevation = (s) => {
      const distance = s + c.origin;
      return (
        -grade * s +
        0.65 * Math.sin(distance / 23) -
        0.27 * Math.sin(distance / 10) +
        (relax ? 2.1 * Math.sin(distance / 56) : 1.1 * (1 - Math.cos(Math.min(Math.PI, s * 0.046))))
      );
    };
    function surface(x, s) {
      const w = x - center(s);
      const edge = Math.max(0, Math.abs(w) - width + 2);
      const bank = Math.min(edge, 42);
      const d = s + c.origin;
      return (
        elevation(s) +
        0.0015 * Math.min(w * w, 900) +
        bank * (0.18 + 0.055 * Math.sin(d * 0.07 + w * 0.05) + 0.042 * Math.cos(d * 0.135 - w * 0.15))
      );
    }
    const gates = [],
      ramps = [],
      obstacles = [];
    const spacing = count ? (length - 66) / (count - 1) : 0;
    for (let i = 0; i < count; i++) {
      const s = 24 + spacing * i;
      const offset = (i % 2 ? 1 : -1) * (i === 0 ? 0 : (0.28 + rng() * 0.25) * width);
      gates.push({ s, x: center(s) + offset, radius });
      if (i % 3 === 1 && i < count - 1) {
        const lip = s + spacing * 0.52;
        ramps.push({
          s: lip,
          x: center(lip) + (i % 2 ? 1 : -1) * (i === 1 ? 0 : 3.5 + id * 0.24),
          radius: 3.4,
          rise: 1.4,
          depth: 7,
        });
      }
      if (i > 0) {
        const side = i % 2 ? 1 : -1,
          pos = s + spacing * 0.34;
        obstacles.push({
          s: pos,
          x: center(pos) + side * (i % 3 === 0 && id > 0 ? (id === 1 ? 2.7 : 1.2) : width - 1.8 - rng() * 2),
          radius: 1.5,
          rock: i % 3 !== 1,
        });
      }
    }
    return Object.assign(c, { center, elevation, surface, gates, obstacles, ramps });
  }
  const fresh = (course, board) => ({
    course,
    board,
    guests: Skiers.create(course),
    stagger: 0,
    impact: 0,
    s: 0,
    x: 0,
    v: 0,
    dx: 0,
    turn: 0,
    tuck: 0,
    brake: false,
    elapsed: 0,
    maxSpeed: 0,
    score: 0,
    next: 0,
    passed: 0,
    streak: 0,
    tricks: 0,
    crashes: 0,
    fallen: 0,
    height: 0,
    vy: 0,
    charge: 0,
    ramp: 0,
    trick: null,
    done: false,
  });
  function takeOff(r, boost) {
    r.vy = boost;
    r.height = Math.max(0.01, r.ramp);
    r.ramp = r.charge = 0;
  }
  function jump(r) {
    if (r.fallen || r.stagger > 0.6 || r.height || r.done || r.v < 3) return;
    takeOff(r, 6 + 2.5 * r.charge + 1.4 * r.ramp);
  }
  function trick(r, kind) {
    if (r.height <= 0 || r.trick || r.fallen) return;
    r.trick = { kind, t: 0, duration: kind === 'spin' ? (r.board ? 0.45 : 0.55) : 0.63 };
  }
  function crash(r, emit) {
    r.fallen = 1.25;
    r.stagger = 0;
    r.v *= 0.23;
    r.streak = r.charge = r.ramp = 0;
    r.crashes++;
    emit('crash');
  }
  function step(r, keys, dt, emit) {
    if (r.done) return;
    const c = r.course;
    r.elapsed += dt;
    const airborne = r.height > 0;
    r.fallen = Math.max(0, r.fallen - dt);
    r.stagger = Math.max(0, r.stagger - dt);
    const steer = r.fallen ? 0 : r.stagger > 0.72 ? r.impact * 0.24 : Number(!!keys.right) - Number(!!keys.left);
    r.brake = keys.down && !airborne && !r.fallen;
    r.tuck += (Number(!!keys.up && !r.brake && !r.fallen) - r.tuck) * dt * 5;
    r.turn += (steer - r.turn) * dt * (r.board ? 6 : 9);
    r.charge = keys.jump && !airborne && !r.fallen ? Math.min(1, r.charge + dt * 1.65) : 0;
    const sideways = r.x - c.center(r.s);
    if (!airborne) {
      const target = ((c.relax ? 15 : 21) + c.id * 2 + r.tuck * 9 - (r.board ? 1 : 0)) * (1 - 0.21 * Math.abs(r.turn));
      const friction = Math.abs(sideways) > c.width - 2 ? 7 : 0;
      r.v = clamp(r.v + dt * (r.fallen ? -2 : r.brake ? -22 : (target - r.v) * 0.45 - friction), 0, 38);
      // Follow the downhill direction, with a mild tendency to drift back towards the piste.
      const spring = r.fallen ? 3 : steer ? 0.14 : 0.47;
      const bank = c.relax ? Math.sign(sideways) * Math.max(0, Math.abs(sideways) - c.width + 5) * 3.7 : 0;
      const across = steer * Math.min(12, r.v * 0.63) - (sideways * spring + bank) * Math.min(1, r.v / 3);
      r.dx += (across - r.dx) * dt * (r.board ? 5 : 7);
    } else r.dx = clamp(r.dx + steer * dt * 5, -13, 13);
    r.maxSpeed = Math.max(r.v, r.maxSpeed);
    const old = r.s;
    r.s = Math.min(c.length, r.s + dt * r.v);
    r.x += r.dx * dt + c.center(r.s) - c.center(old);
    const away = r.x - c.center(r.s);
    if (Math.abs(away) > c.width - 0.55) {
      r.x = c.center(r.s) + Math.sign(away) * (c.width - 0.56);
      r.dx = -Math.sign(away) * 3;
      if (!c.relax && !r.fallen && !airborne && r.v > 7) crash(r, emit);
    }
    if (airborne) {
      r.vy -= gravity * dt;
      r.height = Math.max(0, r.height + r.vy * dt);
      const move = r.trick;
      if (move) move.t = Math.min(1, move.t + dt / move.duration);
      if (!r.height) {
        r.vy = 0;
        if (move && move.t < 0.94) crash(r, emit);
        else if (move) {
          const points = move.kind === 'spin' ? 250 : 350;
          if (!c.relax) r.score += points;
          r.tricks++;
          emit(move.kind, c.relax ? 0 : points);
        } else emit('land');
        r.trick = null;
      }
    } else if (!r.fallen) {
      r.ramp = 0;
      for (const a of c.ramps) {
        if (Math.abs(r.x - a.x) < a.radius && old <= a.s && r.s > a.s - a.depth) {
          r.ramp = a.rise * clamp(1 + (r.s - a.s) / a.depth, 0, 1) ** 1.65;
          if (r.s >= a.s && r.v > 5) takeOff(r, 5.5 + r.v * 0.13);
        }
      }
      for (const o of c.obstacles) {
        if ((r.x - o.x) ** 2 + (r.s - o.s) ** 2 < o.radius ** 2) {
          crash(r, emit);
          break;
        }
      }
    }
    Skiers.step(r, dt, emit);
    // Keep the rendered world close to zero even after hours of gliding.
    // 3500 m is a whole number of both terrain strips and snow texture tiles.
    if (c.relax && r.s >= 3500) {
      c.origin += 3500;
      for (const p of [r, ...r.guests]) {
        p.s -= 3500;
        if (p.previous) p.previous.s -= 3500;
      }
    }
    const gate = c.gates[r.next];
    if (gate && r.s >= gate.s) {
      r.next++;
      if (!r.fallen && Math.abs(gate.x - r.x) <= gate.radius) {
        const points = 100 + 25 * Math.min(4, r.streak++);
        r.passed++;
        r.score += points;
        r.v = Math.min(36, r.v + 3);
        emit('gate', points);
      } else {
        r.streak = 0;
        r.v *= 0.82;
        emit('miss');
      }
    }
    if (r.s === c.length) {
      r.done = true;
      emit('finish');
    }
  }
  return { clamp, random, courses, course, fresh, step, jump, trick };
})();
