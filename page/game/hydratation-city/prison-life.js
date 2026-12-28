// Routines follow city time. A returning visitor finds everyone partway
// through the same journey without having to simulate the empty compound.
import { cells, prison, tables, watchtowers, atGate } from './prison.js';

const { PI, hypot, atan2, sin, cos } = Math;
const first = 422700;
function path(points) {
  let length = 0;
  const legs = [];
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      [X, Z] = points[i],
      dx = X - x,
      dz = Z - z,
      d = hypot(dx, dz);
    if (!d) continue;
    legs.push({ x, z, dx: dx / d, dz: dz / d, start: length, end: length + d, a: atan2(dz, dx) });
    length += d;
  }
  return { legs, length };
}
function place(n, x, z, a, v = 0, y = 0) {
  n.x = prison.x + x;
  n.z = prison.z + z;
  n.y = prison.y + y;
  n.a = a;
  n.v = v;
}
function follow(n, route, d, speed, back = false) {
  const at = back ? route.length - d : d;
  const leg = route.legs.find((l) => at <= l.end) ?? route.legs.at(-1);
  place(n, leg.x + (at - leg.start) * leg.dx, leg.z + (at - leg.start) * leg.dz, leg.a + (back ? PI : 0), speed);
}
const beds = Array.from({ length: 40 }, (_, i) => {
  const cell = Math.floor(i / 2),
    { x, side: s } = cells[cell],
    upper = i % 2;
  const table = tables[Math.floor(i / 4)],
    facing = i % 4 < 2 ? 1 : -1;
  const seat = [table.x - facing * 0.95, table.z + (upper ? 0.52 : -0.52)];
  const aisle = table.x - facing * 1.78;
  const court = [((cell % 10) - 4.5) * 2.7, s * (upper ? 8 : 3.6)];
  const junction = [22, 0];
  // File out through the grilles, along the covered gallery and into the
  // eastern aisle. Enter each bench from the end, clear of the next table.
  const fromCell = [[x, s * (upper ? 26 : 27.5)], [x, s * 22], [22, s * 22], junction];
  const toTable = [
    [26.4, 0],
    [26.4, 2.5],
    [aisle, 2.5],
    [aisle, seat[1]],
  ];
  const fromCourt = [
    court,
    [court[0] + (upper ? 0 : 1.35), court[1]],
    [court[0] + (upper ? 0 : 1.35), 10.6 * s],
    [19, 10.6 * s],
    junction,
  ];
  return {
    cell,
    x,
    s,
    upper,
    seat,
    facing,
    court,
    after: path([junction, ...toTable]).length,
    breakfast: path([...fromCell, ...toTable]),
    meal: path([...fromCourt, ...toTable]),
  };
});
const schedule = [
  [6, 'breakfast', false, 'eat'],
  [7.5, 'meal', true, 'yard'],
  [11, 'meal', false, 'eat'],
  [13, 'meal', true, 'yard'],
  [17, 'meal', false, 'eat'],
  [19, 'breakfast', true, 'cell'],
];
function inmate(w, n, i) {
  const b = beds[i],
    hour = w.hour;
  const period = schedule.findLast(([start]) => hour >= start);
  const destination = period?.[3] ?? 'cell';
  if (period) {
    const [start, kind, back] = period,
      route = b[kind];
    const elapsed = (hour - start) * 150;
    // Reserve a time at the common doorway, so the nearest cells file
    // out first and the longest walks back to the cells start first.
    const slot = (9 - (b.cell % 10)) * 4 + b.upper * 2 + Number(b.s > 0);
    const crossing = 22 + (back ? 39 - slot : slot) * 1.65;
    const distance = (elapsed - crossing) * 1.42 + (back ? b.after : route.length - b.after);
    if (distance >= 0 && distance < route.length) {
      follow(n, route, distance, w.hourPaused ? 0 : (1.42 * 60) / w.day, back);
      n.routine = 'walk';
      return;
    }
    if (distance < 0) return rest(w, n, b, back ? 'eat' : kind === 'breakfast' ? 'cell' : 'yard', i);
  }
  rest(w, n, b, destination, i);
}
function rest(w, n, b, activity, i) {
  n.routine = activity;
  if (activity === 'cell') {
    place(n, b.x - 1.4, b.s * 27, (-b.s * PI) / 2);
    n.sits = { pose: 'sleep', seat: b.upper ? 2.06 : 0.67 };
  } else if (activity === 'eat') {
    place(n, ...b.seat, b.facing > 0 ? 0 : PI);
    n.sits = { pose: 'bench', seat: 0.51 };
  } else {
    const t = w.tick / 30 + i * 2.7,
      [x, z] = b.court;
    // Pause between short walks and look towards the next person.
    const phase = (t % 14) / 14,
      u = Math.min(1, phase * 3),
      back = Math.min(1, Math.max(0, (phase - 0.5) * 3));
    const stride = u - back,
      heading = i * 2.39,
      walking = u < 1 || (back > 0 && back < 1);
    place(
      n,
      x + 0.55 * cos(heading) * (2 * stride - 1),
      z + 1.3 * sin(heading) * (2 * stride - 1),
      walking ? atan2(1.3 * sin(heading), 0.55 * cos(heading)) + (back ? PI : 0) : atan2(-z, -x) + 0.45 * sin(t),
      walking ? 0.55 : 0,
    );
  }
}
const rounds = [
  path([
    [-41, -32],
    [41, -32],
    [41, 32],
    [-41, 32],
    [-41, -32],
  ]),
  path([
    [-24, -18],
    [-16, -18],
    [-16, 18],
    [-24, 18],
    [-24, -18],
  ]),
];
function duty(w, n, i) {
  const t = w.tick / 30;
  if (i < 4) {
    const tower = watchtowers[i],
      x = tower.x - prison.x,
      z = tower.z - prison.z;
    place(n, x - Math.sign(x) * 0.9, z, atan2(-z, -x) + sin(t * 0.4 + i) * 0.86, 0, tower.h);
  } else if (i === 4) {
    const visitor = Object.values(w.players).find((p) => p.online && atGate(p));
    place(n, -42.4, 1.58, visitor ? atan2(visitor.z - prison.z - 1.58, visitor.x - prison.x + 42.4) : PI);
    if (visitor && (!n.says || w.tick - n.says.at > 300)) n.says = { line: 'visitGranted', at: w.tick };
    if (!visitor) delete n.says;
  } else if (i < 8) {
    const route = rounds[i === 7 ? 1 : 0];
    follow(n, route, (t * 1.34 + (i === 6 ? route.length / 2 : 0)) % route.length, 1.34, i === 7);
  } else {
    const stove = i === 8;
    place(n, stove ? 30.5 : 33.5, stove ? -25.82 : -22.32, stove ? -PI / 2 : PI / 2);
  }
}

// Spawn into the ordinary crowd only within sight of a player or drone.
// Keep IDs, injuries and interactions stable while anyone remains nearby.
export function updatePrison(w) {
  const visible = Object.values(w.players).some(
    (p) => p.online && [p, p.drone].some((q) => q && Math.abs(q.x - prison.x) < 510 && Math.abs(q.z - prison.z) < 510),
  );
  if (!visible) {
    if (w.prisonActive) {
      w.people = w.people.filter((n) => !n.prisonRole);
      delete w.prisonActive;
    }
    return;
  }
  if (!w.prisonActive) {
    w.prisonActive = true;
    for (let i = 0; i < 50; i++) {
      const id = first + i;
      if (w.people.some((n) => n.id === id)) continue;
      const prisonRole = i < 40 ? 'inmate' : i < 44 ? 'watch' : i === 44 ? 'gate' : i < 48 ? 'patrol' : 'cook';
      w.people.push({
        id,
        once: true,
        floor: 'G',
        prisonRole,
        cast: 300 + i,
        cell: beds[i]?.cell,
        shirt: i < 40 ? 0xe86322 : i < 48 ? 0x19384f : 0xfff5da,
      });
    }
  }
  for (const n of w.people) {
    if (!n.prisonRole || n.fall || n.surrenderUntil > w.tick) continue;
    const i = n.id - first;
    delete n.sits;
    if (i < 40) inmate(w, n, i);
    else duty(w, n, i - 40);
  }
}
