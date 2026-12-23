// River Strike's original course is measured in canvas pixels, from row 556.
// Run everything in metres with +s upstream, independent of the 3D camera.
export const unit = 0.45;
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (x) => ((x = clamp(x, 0, 1)), x * x * (3 - 2 * x));
export const approach = (a, b, rate, dt) => mix(a, b, 1 - Math.exp(-rate * dt));
export function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function river(s, level = 0) {
  const y = 556 - s / unit;
  const center =
    unit * (92 * Math.sin(0.0022 * y) + 42 * Math.sin(0.0051 * y + 1.7) + 24 * Math.sin(0.0011 * y + 3.9));
  const raw = 300 + 56 * Math.sin(0.0017 * y + 0.6) + 28 * Math.sin(0.0039 * y + 2.1) - level * 5;
  const half = (unit * clamp(raw, 220, 390)) / 2;
  return {
    center,
    half,
    left: Math.max(-294 * unit, center - half),
    right: Math.min(294 * unit, center + half),
  };
}

export const targets = {
  // width, length, drift and approach speed from river-raid.html
  boat: { w: 30, h: 16, value: 80, interval: 1.55, min: 0.52, unlock: 0, drift: 18, speed: [-8, 15] },
  helicopter: { w: 34, h: 18, value: 130, interval: 2.8, min: 0.95, unlock: 8, drift: 28, speed: [18, 44] },
  jet: { w: 36, h: 14, value: 220, interval: 5.4, min: 1.8, unlock: 20, drift: 85, speed: [155, 220] },
  fuel: { w: 34, h: 24, value: 90, interval: 7.2, min: 3.2, unlock: 6, drift: 10, speed: [0, 0] },
};
export const types = Object.keys(targets);
export const altitude = 8;
export const maxFuel = 200;
export const step = 1 / 120;
export const bridgeSpacing = 820;
export const firstBridge = 204;

// Landmarks have a fixed station. Their lateral anchors follow the narrowing banks.
export function obstacles(start, end, level) {
  const list = [];
  for (let i = Math.max(0, Math.floor((start - firstBridge) / bridgeSpacing)); ; i++) {
    const bridge = firstBridge + i * bridgeSpacing;
    if (bridge > end) break;
    if (bridge >= start) {
      const r = river(bridge, level);
      list.push({ type: 'bridge', id: i, s: bridge, x: r.center, half: r.half, pier: r.half * 0.55 });
    }
    const s = bridge + 390 + 55 * Math.sin(i * 17);
    if (s >= start && s <= end) {
      const r = river(s, level);
      list.push({ type: 'island', id: i, s, x: r.center + r.half * (i % 2 ? -0.32 : 0.32), radius: 10 });
    }
  }
  return list;
}

export function terrainHit(x, s, level, features) {
  const r = river(s, level);
  const edge = (28 * 0.46 + 10) * unit;
  if (x <= r.left + edge || x >= r.right - edge) return 'bank';
  for (const f of features) {
    const dx = Math.abs(x - f.x),
      ds = Math.abs(s - f.s);
    if (f.type === 'island' && (dx / (f.radius + 5.8)) ** 2 + (ds / 21) ** 2 < 1) return 'island';
    if (f.type === 'bridge' && ds < 10 && Math.abs(dx - f.pier) < 8.2) return 'bridge';
  }
  return '';
}

export class Flight {
  constructor(emit = () => {}, rng = Math.random) {
    this.emit = emit;
    this.rand = rng;
    this.reset();
  }
  reset() {
    this.t = 0;
    this.run = 0;
    this.s = 0;
    this.x = 0;
    this.vx = 0;
    this.bank = 0;
    this.speed = 90 * unit;
    this.thrust = 0;
    this.advance = 0;
    this.level = 0;
    this.score = 0;
    this.lives = 3;
    this.bridges = 0;
    this.lastBridge = -1;
    this.kills = 0;
    this.fuel = maxFuel;
    this.cooldown = 0;
    this.shield = 2.1;
    this.respawn = 0;
    this.cause = '';
    this.over = false;
    this.shots = [];
    this.contacts = [];
    this.features = obstacles(-100, 900, 0);
    this.timers = {};
    for (const k of types) this.timers[k] = targets[k].interval * this.jitter();
    // Two patrols are visible on the opening straight before the first wave.
    this.spawn('boat', 88, -21, 3);
    this.spawn('boat', 153, 34, -3);
  }
  jitter() {
    return 0.75 + this.rand() * 0.5;
  }
  spawn(type, s = this.run + 590 * unit, x, vx) {
    const spec = targets[type],
      jet = type === 'jet';
    const r = river(s, this.level);
    const side = this.rand() < 0.5 ? -1 : 1;
    const margin = (type === 'fuel' ? 28 : 24) * unit;
    if (x == null) {
      x = jet
        ? side * unit * mix(140.8, 290, this.rand())
        : mix(r.left + margin, r.right - margin, this.rand());
      // Keep a fuel barge from being hidden inside another contact or a pier.
      for (let n = 0; !jet && n < 8; n++) {
        if (
          !terrainHit(x, s, this.level, this.features) &&
          !this.contacts.some((e) => Math.abs(e.x - x) < 17 && Math.abs(e.s - s) < 18)
        )
          break;
        x = mix(r.left + margin, r.right - margin, this.rand());
      }
    }
    this.contacts.push({
      type,
      x,
      s,
      phase: this.rand() * 6.28,
      vx: vx ?? (jet ? -side * mix(45, 85, this.rand()) : spec.drift * (this.rand() * 2 - 1)) * unit,
      v: mix(...spec.speed, this.rand()) * unit,
      w: (spec.w * unit) / 2,
      h: (spec.h * unit) / 2,
    });
  }
  crash(cause) {
    if (cause !== 'empty' && (this.shield > 0 || this.respawn > 0)) return;
    this.cause = cause;
    this.lives = Math.max(0, this.lives - 1);
    this.over = !this.lives || cause === 'empty';
    this.respawn = 1.15;
    this.emit('crash', this);
  }
  move(dt, input) {
    this.thrust = approach(this.thrust, input.power, 3.7, dt);
    const ramp = 0.6 + 0.4 * Math.min(1, this.t / 28);
    this.speed = unit * (150 + 15 * this.level) * ramp * (1 + 0.24 * this.thrust);
    this.run += this.speed * dt;
    this.score += (this.speed * dt * 0.6) / unit;
    this.fuel = Math.max(0, this.fuel - 5.5 * (1 + 0.03 * this.level) * dt);
    if (!this.fuel) {
      this.crash('empty');
      return;
    }
    if (this.respawn > 0) {
      this.respawn -= dt;
      if (this.respawn <= 0) {
        this.advance = 0;
        this.shield = 2.1;
        this.x = river(this.run, this.level).center;
        this.bank = this.vx = 0;
        this.emit('return', this);
      }
    } else {
      this.shield = Math.max(0, this.shield - dt);
      // Short roll response with stronger damping when the stick is released.
      this.vx = approach(this.vx, input.steer * 260 * unit, input.steer ? 9 : 15, dt);
      this.bank = approach(this.bank, (-this.vx / (260 * unit)) * 0.82, 10, dt);
      this.x = clamp(this.x + this.vx * dt, -302 * unit, 302 * unit);
      this.advance = clamp(this.advance + input.power * 165 * unit * dt, -24 * unit, 74 * unit);
    }
    const last = this.s;
    this.s = this.run + this.advance;
    this.features = obstacles(this.s - 250, this.s + 900, this.level);
    if (this.respawn > 0) return;
    if (this.shield > 0) {
      const r = river(this.s, this.level);
      this.x = clamp(this.x, r.left + 11, r.right - 11);
    }
    const hit = terrainHit(this.x, this.s, this.level, this.features);
    if (hit) {
      this.crash(hit);
      if (this.respawn > 0) return;
    }
    for (const f of this.features) {
      if (f.type === 'bridge' && last < f.s + 10 && this.s >= f.s + 10 && f.id > this.lastBridge) {
        this.lastBridge = f.id;
        this.bridges++;
        this.score += 250;
        this.emit('bridge', f);
      }
    }
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (input.fire && this.cooldown <= 0) {
      this.cooldown = 0.18;
      this.shots.push({ x: this.x, s: this.s + 14.4 * unit, origin: this.s, age: 0 });
      this.emit('fire', this);
    }
  }
  traffic(dt) {
    for (const type of types) {
      const spec = targets[type];
      if (this.t < spec.unlock) continue;
      this.timers[type] -= dt;
      if (this.timers[type] <= 0) {
        this.spawn(type);
        this.timers[type] = Math.max(spec.min, spec.interval / (1 + 0.12 * this.level)) * this.jitter();
      }
    }
    for (const e of this.contacts) {
      e.phase += 8 * dt;
      e.s -= e.v * dt;
      e.x += e.vx * dt;
      if (e.type === 'jet') {
        if (Math.abs(e.x) > 370 * unit) e.dead = true;
      } else {
        const heli = e.type === 'helicopter';
        if (heli) e.x += Math.sin(e.phase * 1.8) * 20 * unit * dt;
        else e.vx += Math.sin(e.phase) * 4 * unit * dt;
        const r = river(e.s, this.level),
          margin = heli ? 22 * unit : e.w + 10 * unit;
        const x = clamp(e.x, r.left + margin, r.right - margin);
        if (e.x !== x && !heli) e.vx *= -0.9;
        e.x = x;
        for (const f of this.features) {
          const ds = Math.abs(e.s - f.s);
          if (ds > (f.type === 'bridge' ? 10 : 19)) continue;
          const dx = e.x - f.x;
          const center = f.type === 'bridge' ? f.x + Math.sign(dx) * f.pier : f.x;
          const reach = e.w + (f.type === 'bridge' ? 2.4 : f.radius);
          if (Math.abs(e.x - center) < reach) {
            e.x = center + (e.x < center ? -reach : reach);
            e.vx *= -0.85;
          }
        }
      }
      if (e.s < this.s - 58) e.dead = true;
    }
  }
  collisions(dt) {
    for (const b of this.shots) {
      b.age += dt;
      b.s += (480 * unit + this.speed) * dt;
      const e = this.contacts.find(
        (e) =>
          !e.dead && Math.abs(b.x - e.x) < e.w + 2 * unit && Math.abs(b.s + 6 * unit - e.s) < e.h + 6 * unit,
      );
      if (e) {
        b.dead = e.dead = true;
        this.score += targets[e.type].value;
        this.kills++;
        if (e.type === 'fuel') this.fuel = Math.min(maxFuel, this.fuel + 56);
        this.emit('hit', e);
      }
    }
    if (this.respawn <= 0) {
      for (const e of this.contacts) {
        if (
          e.dead ||
          Math.abs(this.x - e.x) >= e.w + 12.6 * unit ||
          Math.abs(this.s - e.s) >= e.h + 11.4 * unit
        )
          continue;
        e.dead = true;
        this.emit('collision', e);
        this.crash(e.type);
        if (this.respawn > 0) break;
      }
    }
    this.contacts = this.contacts.filter((e) => !e.dead);
    this.shots = this.shots.filter((b) => !b.dead && b.s < this.run + 261);
  }
  tick(dt, input) {
    if (this.over) return;
    this.t += dt;
    this.level = Math.min(10, 0.18 * this.t + (0.018 * this.run * 0.02) / unit);
    this.move(dt, input);
    if (this.over) return;
    this.traffic(dt);
    this.collisions(dt);
  }
}
