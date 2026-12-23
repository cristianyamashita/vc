import * as C from 'cannon-es';

export const STEP = 1 / 120;
export const START = { x: 1.23, y: 3.05, z: 11.7 };
export const GRAVITY = 15;
export const FLIGHT = 0.48;
export const RADIUS = 0.37;
export const COOLDOWN = 104;
const { Vec3, Box, Sphere, Body } = C;

// All shots pass through the selected point on the central vertical plane.
// Physics, aiming guide and playback share the same ballistic equation.
export function arc(x, y, t) {
  const f = t / FLIGHT;
  return {
    x: START.x + (x - START.x) * f,
    y: START.y + (y - START.y) * f + (GRAVITY * t * (FLIGHT - t)) / 2,
    z: START.z * (1 - f),
  };
}

function bodyFor(p) {
  const { kind, x, y, z, w, h, d } = p;
  const size = new Vec3(w / 2, h / 2, d / 2);
  const mass =
    { raft: 0, shield: 0, steel: 5.2, duck: 3.3, ball: 1.35 }[kind] ?? Math.max(0.65, w * h * d * 0.53);
  const shape =
    kind === 'ball'
      ? new Sphere(RADIUS)
      : kind === 'shield'
        ? new C.Cylinder(w / 2, w / 2, d, 20)
        : kind === 'duck'
          ? new Box(new Vec3(0.62, 0.48, 0.7))
          : new Box(size);
  const b = new Body({
    position: new Vec3(x, y, z),
    mass,
    type: kind === 'shield' ? Body.KINEMATIC : mass ? Body.DYNAMIC : Body.STATIC,
    linearDamping: kind === 'ball' ? 0 : 0.06,
    angularDamping: 0.16,
    sleepSpeedLimit: 0.12,
    sleepTimeLimit: 0.52,
  });
  if (kind === 'shield') {
    b.addShape(shape, new Vec3(), new C.Quaternion().setFromAxisAngle(new Vec3(1, 0, 0), Math.PI / 2));
  } else if (kind === 'duck') {
    b.addShape(shape, new Vec3(0, -0.37, 0));
    b.addShape(new Sphere(0.54), new Vec3(0, 0.32, 0.23));
  } else b.addShape(shape);
  b.part = p;
  b.fragile = ['charge', 'blue', 'aqua', 'violet'].includes(kind);
  return b;
}

export class Round {
  constructor(level, emit) {
    this.level = level;
    this.emit = emit;
    this.world = new C.World({ gravity: new Vec3(0, -GRAVITY, 0), allowSleep: true });
    this.world.solver.iterations = 17;
    Object.assign(this.world.defaultContactMaterial, { friction: 0.48, restitution: 0.095 });
    this.ticks = this.saved = this.broken = this.ready = 0;
    this.shots = [];
    this.hits = new Map();
    this.end = '';
    this.shields = [];
    for (const p of level.parts) {
      const b = this.add(p);
      if (b.mass) b.sleep();
      if (p.kind === 'shield') {
        b.position.x += p.range * Math.sin(p.phase);
        this.shields.push(b);
      }
    }
  }
  add(p) {
    const b = bodyFor(p);
    this.world.addBody(b);
    if (b.fragile || p.kind === 'ball') {
      b.addEventListener('collide', (e) => {
        const speed = e.contact.getImpactVelocityAlongNormal();
        if (speed > (b.fragile ? 4.6 : 2.2) && speed > (this.hits.get(b)?.speed || 0))
          this.hits.set(b, { other: e.body, speed });
      });
    }
    this.emit('add', b);
    return b;
  }
  get resting() {
    return this.world.bodies.every((b) => !b.mass || b.sleepState === Body.SLEEPING);
  }
  get remaining() {
    return this.level.balls - this.shots.length;
  }
  get canThrow() {
    return !this.end && this.remaining > 0 && this.ticks >= this.ready;
  }
  get stars() {
    return this.end === 'win' ? Math.min(this.broken ? 3 : 2, this.remaining + 1) : 0;
  }
  shoot(x, y) {
    if (!this.canThrow) return;
    const round = (a) => Math.round(a * 100) / 100;
    x = round(Math.max(-11, Math.min(11, x)));
    y = round(Math.max(-2, Math.min(11, y)));
    const b = this.add({ kind: 'ball', ...START, w: RADIUS * 2, h: RADIUS * 2, d: RADIUS * 2 });
    b.velocity.set(
      (x - START.x) / FLIGHT,
      (y - START.y) / FLIGHT + (GRAVITY * FLIGHT) / 2,
      -START.z / FLIGHT,
    );
    b.angularVelocity.set(-7, 1, -x);
    this.shots.push([this.ticks, x, y]);
    this.ready = this.ticks + COOLDOWN;
    if (this.shots.length === 1) this.wake();
    this.emit('shot', b);
  }
  wake() {
    // Removing a support also wakes pieces that were resting on it.
    for (const b of this.world.bodies) if (b.mass && b.sleepState === Body.SLEEPING) b.wakeUp();
  }
  remove(b) {
    this.world.removeBody(b);
    this.emit('remove', b);
  }
  shatter(b) {
    if (!b.world) return;
    this.broken++;
    this.emit('break', b);
    this.remove(b);
    if (b.part.kind !== 'charge') return;
    const center = b.position;
    const next = [];
    for (const piece of this.world.bodies) {
      if (!piece.mass) continue;
      const v = piece.position.vsub(center);
      const dist = v.length();
      if (dist > 4.6) continue;
      if (piece.fragile && dist < 2.43) next.push(piece);
      v.y = Math.max(0.35, v.y);
      v.z -= 1.35;
      v.normalize();
      piece.wakeUp();
      piece.velocity.addScaledVector((4.6 - dist) * 2.65, v, piece.velocity);
      piece.angularVelocity.x -= 2;
    }
    for (const piece of next) this.shatter(piece);
  }
  step() {
    this.ticks++;
    for (const b of this.shields) {
      const p = b.part;
      const x = p.x + p.range * Math.sin(this.ticks * STEP * p.speed + p.phase);
      b.velocity.x = (x - b.position.x) / STEP;
    }
    if (!this.shots.length && !this.shields.length) return;
    this.world.step(STEP);
    if (!this.shots.length) return;
    for (const [b, { other }] of this.hits) {
      if (b.fragile) {
        this.shatter(b);
        this.wake();
      } else if (other.part.kind === 'shield') {
        b.velocity.z = Math.max(9, Math.abs(b.velocity.z));
        b.velocity.x += other.velocity.x * 0.55;
        this.emit('bounce', b);
      } else if (other.part.kind === 'duck') this.emit('quack', other);
    }
    this.hits.clear();
    let active = false;
    for (let i = this.world.bodies.length - 1; i >= 0; --i) {
      const b = this.world.bodies[i];
      if (!b.mass) continue;
      if (b.position.y < (b.part.kind === 'duck' ? 0.5 : 0.05)) {
        if (b.part.kind === 'duck') this.saved++;
        this.emit('splash', b);
        this.remove(b);
      } else if (b.part.kind === 'ball' && (b.position.z > 14 || b.position.z < -26)) {
        this.remove(b);
      } else if (b.sleepState !== Body.SLEEPING) active = true;
    }
    if (this.end) return;
    if (this.saved === this.level.ducks) this.end = 'win';
    else if (!this.remaining && this.ticks >= this.ready && (!active || this.ticks > this.ready + 4 / STEP))
      this.end = 'lose';
    if (this.end) this.emit(this.end);
  }
}
