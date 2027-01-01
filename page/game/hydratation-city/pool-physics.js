// A pool table with real measures: nine feet long, in metres, kilograms left out
// because every ball weighs the same. Balls slide, roll, spin, throw each other and
// bounce off the cushions. No Three.js and no DOM: the picture is in pool-view.js.
// The middle of the table is at (0, 0), x goes along it, z across and y is up.
const { PI, abs, atan2, cos, exp, hypot, max, min, sign, sin, sqrt } = Math;

export const R = 0.028575, table = { x: 1.27, z: 0.635 };
export const head = -table.x / 2, foot = table.x / 2; // the two spots
export const step = 0.001, hardest = 7.6; // seconds, and the speed of the strongest shot
const g = 9.81, slide = 0.2, roll = 0.011, spinLoss = 10.5, bounce = 0.95, cling = 0.055;
const corner = 0.085, side = 0.066;
// Where the balls fall, and how close their middle has to get
export const pockets = [-1, 0, 1].flatMap((i) => [-1, 1].map((k) => (i
  ? { x: i * (table.x + 0.02), z: k * (table.z + 0.02), r: 0.062, i, k }
  : { x: 0, z: k * (table.z + 0.05), r: 0.052, i, k })));
// The point of a pocket to aim at
export const mouths = pockets.map(({ i, k, x, z }) => (i ? { x: x - i * 0.045, z: z - k * 0.045, i, k } : { x, z: z - k * 0.05, i, k }));

// The cushions as [from, to] of their edges, with the jaws at both ends
export const rails = [];
for (const k of [-1, 1]) {
  for (const i of [-1, 1]) {
    const z = k * table.z, far = i * (table.x - corner), near = i * side;
    rails.push([[far + i * 0.047, z + k * 0.047], [far, z], [near, z], [near - i * 0.012, z + k * 0.05]]);
  }
  const x = k * table.x, end = table.z - corner;
  rails.push([[x + k * 0.047, -end - 0.047], [x, -end], [x, end], [x + k * 0.047, end + 0.047]]);
}
const edges = rails.flatMap((p) => p.slice(1).map((b, i) => [...p[i], ...b]));

const ball = (n, x, z) => ({ n, x, z, vx: 0, vz: 0, wx: 0, wy: 0, wz: 0, down: false });
// The cue ball and a full rack, with the 8 in the middle and two different corners
export function rack(random = Math.random) {
  const rest = [2, 3, 4, 5, 6, 7, 10, 11, 12, 13, 14, 15], order = [];
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  const pair = random() < 0.5 ? [1, 9] : [9, 1];
  for (let i = 0; i < 15; i++) order.push(i === 4 ? 8 : i === 10 ? pair[0] : i === 14 ? pair[1] : rest.pop());
  const balls = [ball(0, head, 0)];
  for (let row = 0, i = 0; row < 5; row++) for (let j = 0; j <= row; j++)
    balls.push(ball(order[i++], foot + row * R * 1.7355, (j - row / 2) * R * 2.004));
  return balls.sort((a, b) => a.n - b.n);
}
export const moving = (b) => !b.down && (b.vx !== 0 || b.vz !== 0 || b.wy !== 0 || b.wx !== 0 || b.wz !== 0);
export const quiet = (balls) => !balls.some(moving);
export const copy = (balls) => balls.map((b) => ({ ...b }));

// `power` from 0 to 1 along `angle`. `across` and `up` tell where the tip meets the
// cue ball, in radii: to the right and above the middle.
export function strike(b, { angle, power, across = 0, up = 0 }) {
  const v = 0.12 + (hardest - 0.12) * power ** 1.6, c = cos(angle), s = sin(angle), far = hypot(across, up), k = (far > 0.5 ? 0.5 / far : 1) * ((2.5 * v) / R);
  Object.assign(b, { vx: v * c, vz: v * s, wx: k * up * s, wz: -k * up * c, wy: k * across });
}

// The friction of the cloth during dt
function cloth(b, dt) {
  const ux = b.vx + b.wz * R, uz = b.vz - b.wx * R, u = hypot(ux, uz), loss = slide * g * dt;
  if (u > 3.5 * loss) {
    const x = ux / u, z = uz / u, turn = (2.5 * loss) / R;
    b.vx -= loss * x;
    b.vz -= loss * z;
    b.wx += turn * z;
    b.wz -= turn * x;
  } else {
    // What is left of the slip ends, and the ball only rolls.
    b.vx -= (2 / 7) * ux;
    b.vz -= (2 / 7) * uz;
    const v = hypot(b.vx, b.vz), slow = roll * g * dt, left = v > slow ? 1 - slow / v : 0;
    b.vx *= left;
    b.vz *= left;
    b.wx = b.vz / R;
    b.wz = -b.vx / R;
  }
  b.wy = abs(b.wy) > spinLoss * dt ? b.wy - sign(b.wy) * spinLoss * dt : 0;
  b.x += b.vx * dt;
  b.z += b.vz * dt;
}
function meet(a, b, events) {
  const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz;
  if (d2 >= 4 * R * R || d2 === 0) return;
  const d = sqrt(d2), nx = dx / d, nz = dz / d, push = R - d / 2;
  a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push;
  const closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
  if (closing <= 0) return;
  // Slow balls that touch each other stop instead of trembling.
  const jn = (closing * (1 + (closing < 0.02 ? 0 : bounce))) / 2;
  const slip = (a.vx - b.vx) * nz - (a.vz - b.vz) * nx + R * (a.wy + b.wy);
  const jt = max(-cling * jn, min(cling * jn, -slip / 7));
  a.vx += jt * nz - jn * nx; a.vz += -jt * nx - jn * nz;
  b.vx += jn * nx - jt * nz; b.vz += jn * nz + jt * nx;
  const turn = (2.5 * jt) / R;
  a.wy += turn; b.wy += turn;
  events?.push({ kind: 'ball', a: a.n, b: b.n, speed: closing });
}
function cushion(b, events) {
  if (abs(b.x) < table.x - R && abs(b.z) < table.z - R) return;
  for (const [x0, z0, x1, z1] of edges) {
    const ex = x1 - x0, ez = z1 - z0, t = max(0, min(1, ((b.x - x0) * ex + (b.z - z0) * ez) / (ex * ex + ez * ez)));
    const dx = b.x - x0 - ex * t, dz = b.z - z0 - ez * t, d = hypot(dx, dz);
    if (d >= R || d === 0) continue;
    const nx = dx / d, nz = dz / d, vn = b.vx * nx + b.vz * nz;
    b.x += nx * (R - d);
    b.z += nz * (R - d);
    if (vn >= 0) continue;
    // A hard hit loses more in the rubber.
    const jn = -vn * (1 + max(0.55, 0.86 - 0.045 * -vn)), slip = b.vx * nz - b.vz * nx - R * b.wy;
    const jt = max(-0.2 * jn, min(0.2 * jn, (-slip * 2) / 7));
    b.vx += jn * nx + jt * nz;
    b.vz += jn * nz - jt * nx;
    b.wy -= (2.5 * jt) / R;
    // The edge is above the middle and takes part of the roll.
    b.wx *= 0.6;
    b.wz *= 0.6;
    events?.push({ kind: 'rail', n: b.n, speed: -vn });
  }
}
function fall(b, events) {
  if (abs(b.x) < table.x - 0.09 && abs(b.z) < table.z - 0.02) return;
  let hole = pockets.find((o) => hypot(b.x - o.x, b.z - o.z) < o.r);
  // Nothing leaves the table, whatever happens in the jaws.
  if (!hole && (abs(b.x) > table.x + 0.06 || abs(b.z) > table.z + 0.06))
    hole = pockets.reduce((m, o) => (hypot(b.x - o.x, b.z - o.z) < hypot(b.x - m.x, b.z - m.z) ? o : m));
  if (!hole) return;
  const speed = hypot(b.vx, b.vz);
  Object.assign(b, { down: true, hole: pockets.indexOf(hole), fallAt: [b.vx, b.vz], vx: 0, vz: 0, wx: 0, wy: 0, wz: 0 });
  events?.push({ kind: 'pot', n: b.n, speed, hole: b.hole });
}
export function advance(balls, dt = step, events) {
  const live = [];
  for (const b of balls) if (!b.down) {
    if (moving(b)) cloth(b, dt);
    live.push(b);
  }
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], b = live[j];
    if (abs(a.x - b.x) < 2 * R && abs(a.z - b.z) < 2 * R) meet(a, b, events);
  }
  for (const b of live) if (moving(b)) cushion(b, events), fall(b, events);
}
// A whole shot at once, for whoever thinks before playing. Changes `balls`.
export function play(balls, shot, dt = step * 2) {
  const events = [];
  strike(balls[0], shot);
  for (let i = 0; i < 30 / dt && !quiet(balls); i++) advance(balls, dt, events);
  return events;
}

// ------------------------------------------------------------------ Aiming
// What the cue ball meets first along `angle`: a ball and where both are then, or
// the cushion.
export function sight(balls, angle) {
  const c = cos(angle), s = sin(angle), q = balls[0];
  let best = Infinity, target;
  for (const b of balls) {
    if (b.n === 0 || b.down) continue;
    const dx = b.x - q.x, dz = b.z - q.z, along = dx * c + dz * s, off = abs(dx * s - dz * c);
    if (along <= 0 || off >= 2 * R) continue;
    const d = along - sqrt(4 * R * R - off * off);
    if (d < best) (best = max(0, d)), (target = b);
  }
  if (!target) {
    const tx = c ? ((c > 0 ? table.x - R : R - table.x) - q.x) / c : Infinity, tz = s ? ((s > 0 ? table.z - R : R - table.z) - q.z) / s : Infinity;
    best = max(0, min(tx, tz));
  }
  const at = { x: q.x + c * best, z: q.z + s * best };
  return { ...at, far: best, ball: target?.n, course: target && atan2(target.z - at.z, target.x - at.x) };
}
export const placeable = (balls, x, z) => abs(x) <= table.x - R && abs(z) <= table.z - R && !balls.some((b) => b.n && !b.down && hypot(b.x - x, b.z - z) < 2.02 * R);
// The free spot nearest to a wish, for a ball that comes back
export function freeSpot(balls, x, z) {
  for (let r = 0; r < 2; r += R / 2) for (let i = 0; i < (r ? 24 : 1); i++) {
    const u = x + r * cos((i * PI) / 12), v = z + r * sin((i * PI) / 12);
    if (placeable(balls, u, v)) return { x: u, z: v };
  }
  return { x: head, z: 0 };
}
// Something between two points that a ball would touch on its way
const blockedWay = (balls, ax, az, bx, bz, skip) => {
  const ex = bx - ax, ez = bz - az, long = ex * ex + ez * ez;
  return balls.some((b) => {
    if (b.down || skip.includes(b.n)) return false;
    const t = max(0, min(1, ((b.x - ax) * ex + (b.z - az) * ez) / long));
    return hypot(b.x - ax - ex * t, b.z - az - ez * t) < 2 * R;
  });
};
// Straight shots that send one of `legal` into a pocket, the easiest first
export function chances(balls, legal) {
  const q = balls[0], list = [];
  for (const b of balls) {
    if (b.down || !legal(b.n)) continue;
    for (const o of mouths) {
      const dx = o.x - b.x, dz = o.z - b.z, far = hypot(dx, dz), gx = b.x - (dx / far) * 2 * R, gz = b.z - (dz / far) * 2 * R;
      const near = hypot(gx - q.x, gz - q.z), cut = ((gx - q.x) * dx + (gz - q.z) * dz) / (near * far || 1);
      if (cut < 0.2 || (!o.i && abs(dz) / far < 0.5) || !(abs(gx) < table.x - R && abs(gz) < table.z - R)) continue;
      if (blockedWay(balls, b.x, b.z, o.x, o.z, [0, b.n]) || blockedWay(balls, q.x, q.z, gx, gz, [0, b.n])) continue;
      // The arriving ball needs enough speed for both ways.
      const need = sqrt(0.5 + far * 1.1 + (near * 0.5) / cut) / cut;
      list.push({ n: b.n, angle: atan2(gz - q.z, gx - q.x), power: max(0.16, min(0.95, (need * 1.35 / hardest) ** (1 / 1.6))), ease: cut / (0.25 + far * (0.5 + near)) });
    }
  }
  return list.sort((a, b) => b.ease - a.ease);
}
export const glide = (from, to, rate, dt) => to + (from - to) * exp(-rate * dt);
