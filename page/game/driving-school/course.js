// Metres. Like Hydratation City, +X points east and +Z south. A positive
// offset is to the right of the driver. Distances refer to the axle midpoint.
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const mix = (a, b, t) => a + (b - a) * t;
export const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const offset = (p, side, forward = 0) => ({
  x: p.x + forward * Math.cos(p.a) - side * Math.sin(p.a),
  z: p.z + forward * Math.sin(p.a) + side * Math.cos(p.a),
  a: p.a,
});
export function trace(ctx, points) {
  ctx.beginPath();
  for (const p of points) ctx.lineTo(p.x, p.z);
  ctx.stroke();
}

export const levels = [
  { pass: 60, time: 1.6, loss: 0.55, tolerance: 5, assist: 1 },
  { pass: 70, time: 1.2, loss: 1, tolerance: 2, assist: 0 },
  { pass: 80, time: 1, loss: 1.35, tolerance: 1, assist: 0 },
];
export const layouts = [
  { W: -108, E: 236, H: 128, target: 30, time: 195 },
  { W: -124, E: 246, H: 132, target: 40, time: 275 },
  { W: -137, E: 276, H: 138, target: 50, time: 370 },
];
const gap = 1.85,
  halfRoad = gap * 2;
const hypot = Math.hypot,
  PI = Math.PI;

// Straight tangents joined by circular fillets. Resample the result by arc
// length so driving, route notes, paint and replay share a single reference.
function path(knots) {
  let [x, z] = knots[0],
    d = 0;
  const pieces = [];
  function push(len, at) {
    if (len > 1e-5) {
      pieces.push({ from: d, at });
      d += len;
    }
  }
  function line(X, Z) {
    const a = Math.atan2(Z - z, X - x),
      from = { x, z, a };
    push(hypot(X - x, Z - z), (s) => offset(from, 0, s));
    x = X;
    z = Z;
  }
  for (let i = 1; i < knots.length - 1; i++) {
    const [X, Z, r = 10] = knots[i],
      [u, v] = knots[i - 1],
      [w, h] = knots[i + 1];
    const a = Math.atan2(Z - v, X - u),
      turn = angle(Math.atan2(h - Z, w - X) - a);
    const trim = Math.min(
      r * Math.tan(Math.abs(turn) / 2),
      hypot(X - u, Z - v) * 0.4999,
      hypot(w - X, h - Z) * 0.4999,
    );
    if (trim < 1e-5) {
      line(X, Z);
      continue;
    }
    const radius = trim / Math.tan(turn / 2);
    line(X - trim * Math.cos(a), Z - trim * Math.sin(a));
    const cx = x - radius * Math.sin(a),
      cz = z + radius * Math.cos(a);
    const arc = (s) => ({
      x: cx + radius * Math.sin(a + s / radius),
      z: cz - radius * Math.cos(a + s / radius),
      a: a + s / radius,
    });
    push(turn * radius, arc);
    ({ x, z } = arc(turn * radius));
  }
  line(...knots.at(-1));
  function at(s) {
    let i = pieces.length - 1;
    while (i && pieces[i].from > s) i--;
    return pieces[i].at(s - pieces[i].from);
  }
  const n = Math.ceil(d / 0.5);
  return {
    at,
    length: d,
    points: Array.from({ length: n + 1 }, (_, i) => ({ ...at((i * d) / n), s: (i * d) / n })),
  };
}

function projection(route) {
  return (x, z, from = 0, to = route.length) => {
    let best = Infinity,
      s = from;
    for (
      let i = Math.max(0, Math.floor((from / route.length) * (route.points.length - 1)));
      i < route.points.length;
      i++
    ) {
      const p = route.points[i];
      if (p.s > to) break;
      const ds = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (ds < best) {
        best = ds;
        s = p.s + (x - p.x) * Math.cos(p.a) + (z - p.z) * Math.sin(p.a);
      }
    }
    return clamp(s, from, to);
  };
}

// Each block is laid out from its two access streets. The pavement keeps the
// square elbows of a crank. The route follows the wider arc of the sedan.
function crankLane(x, top, bottom, radius) {
  const mid = (top + bottom) / 2;
  return [
    [x, top, 6],
    [x, mid, radius],
    [x + 14, mid, radius],
    [x + 14, bottom, 6],
  ];
}
function sLane(x, top, bottom) {
  const step = (bottom - top) / 4;
  return [
    [x - 4, top, 6],
    [x - 4, top + step, 6.4],
    [x + 9, top + step, 6.4],
    [x + 9, top + step * 2, 6.4],
    [x - 9, top + step * 2, 6.4],
    [x - 9, top + step * 3, 6.4],
    [x + 4, top + step * 3, 6.4],
    [x + 4, bottom, 6],
  ];
}
function diagonalLane(x, top, bottom, step, radius = 7) {
  return Array.from({ length: 4 }, (_, i) => [x + step * i, i % 2 ? top : bottom, radius]);
}

export function makeCourse(id) {
  const { W, E, H, target, time } = layouts[id];
  const U = 17,
    M = H / 2,
    D = H - 18,
    T = E - 24;
  const reverse = id === 1;
  const lane = reverse ? gap : -gap;
  const narrow = [2.15, 2.02, 1.93][id];
  const roads = [];
  const road = (knots, shift = 0, width = halfRoad, kind = 'road') => {
    const { points } = path(knots);
    const strip = { points: points.map((p) => offset(p, shift)), width, kind };
    roads.push(strip);
    return strip;
  };
  const eastCorner = [E, 0, 21],
    westCorner = [W, 0, 19],
    westReturn = [W, H, 10];
  road([[0, 0], eastCorner, [E, H, 22], westReturn, westCorner, [0, 0]], gap);
  // A long, uninterrupted main street, two parallel service roads and
  // north-south links, including a bypass to the west of the hill.
  for (const z of [U, M, D])
    road([
      [W + gap, z],
      [z === M && id !== 2 ? E - gap : T, z],
    ]);
  for (const x of [W + 23, 47, T])
    road([
      [x, gap],
      [x, H - gap],
    ]);
  road([
    [-38, U],
    [-38, D],
  ]);
  road([
    [T, D],
    [E - gap, D],
  ]);
  const rail = id === 2 ? 150 : 98;

  // Repeated narrow lanes in separate islands. Their mouths open onto
  // the service roads, not into one another or onto the fast perimeter.
  const crankX = id === 2 ? 210 : 184;
  const cranks = [];
  function addCrank(x) {
    const r = x === crankX ? 5.5 : 2.55;
    cranks.push(road(crankLane(x, U, M, r), 0, narrow, 'crank'));
  }
  for (let x = 158; x < T - 21; x += 26) addCrank(x);
  for (const x of [-28, -5, 18]) addCrank(x);
  const sCenters = [-15, 18, 70, 101, 132, 163, 194, 225].filter((x) => x + 14 < T);
  for (const x of sCenters) {
    const lane = sLane(x, M, D);
    if (x > 151) for (const p of lane) p[0] = 2 * x - p[0];
    road(lane, 0, narrow, 's');
  }
  // Paved tips meet the collectors. The inner edge follows the wider
  // turning arc, leaving a solid triangle between each pair of diagonals.
  road(diagonalLane(81, U, M, 21), 0, 2.22, 'angles');
  for (const [x, z] of [
    [102, U],
    [123, M],
  ]) {
    const sign = z === U ? 1 : -1;
    road(
      [
        [x, z],
        [x, z + 11 * sign],
      ],
      0,
      3.35,
      'link',
    );
  }
  road(diagonalLane(W + 30, U, M, (-46 - W - 30) / 3, 2.5), 0, 2.1, 'angles');
  road(
    [
      [57, U],
      [57, M],
    ],
    0,
    2.05,
    'link',
  );
  road(
    [
      [147, M],
      [147, D],
    ],
    0,
    2.05,
    'link',
  );

  // Straight reversing alleys and numbered, closed-end manoeuvring bays.
  const bays = [];
  const bayCenter = (W + 23 - 38) / 2;
  const yard = M + 13;
  road(
    [
      [W + gap, yard],
      [-38, yard],
    ],
    0,
    3.15,
    'yard',
  );
  const pairs = Math.floor((bayCenter - W - 29) / 7.6);
  for (let i = -pairs; i <= pairs; i++) {
    const x = bayCenter + i * 7.6;
    if (i === 0) continue;
    const p = { x, z: yard + 15, a: PI / 2 };
    bays.push(p);
    road(
      [
        [x, yard],
        [x, p.z],
      ],
      0,
      1.94,
      'bay',
    );
  }
  for (const x of [W + 11, -48, 10, 79, 128, T - 15]) {
    if (Math.abs(x - rail) < 7) continue;
    road(
      [
        [x, D],
        [x, D + 8],
      ],
      0,
      2.1,
      'bay',
    );
  }
  const stopBay = { x: bayCenter, z: (yard + D + lane) / 2, a: reverse ? -PI / 2 : PI / 2 };
  road(
    [
      [bayCenter, yard],
      [bayCenter, D],
    ],
    0,
    narrow,
    'passage',
  );
  const passage = [
    [bayCenter, yard, 6.6],
    [bayCenter, D + lane, 6.6],
  ];

  const obstacle = [
    [28, H],
    [16, H - 3.5, 17],
    [-5, H - 3.5, 17],
    [-17, H],
  ];
  const circuit = [[0, 0], eastCorner];
  // B traverses the technical blocks westbound. C returns eastbound via
  // another S and a different crank after the hill and railway crossing.
  function onLane(knots) {
    knots[0][1] += lane;
    knots.at(-1)[1] += lane;
    return knots;
  }
  const crank = onLane(crankLane(crankX, U, M, 5.9));
  const scurve = onLane(sLane(reverse ? 18 : -15, M, D));
  const angles = onLane(diagonalLane(81, U, M, 21));
  const middle = [...passage, ...scurve.slice().reverse(), ...angles, ...crank];
  if (reverse) circuit.push([E, M + lane, 9], ...middle.reverse(), [W, yard, 9], westCorner, [-8, 0]);
  else {
    circuit.push([E, H, 22], ...obstacle, westReturn);
    if (id === 2)
      circuit.push([W, yard, 8], ...middle, [T - gap, M + lane, 7], [T - gap, 2 * gap, 9], [8, 2 * gap]);
    else circuit.push(westCorner, [-8, 0]);
  }
  const route = path(circuit);
  // A is the perimeter exam, but still has a drivable interior for practice.
  const technical = id === 0 ? path([[W, yard], ...middle, [T, M + lane]]) : route;
  const project = projection(technical);
  // Flare just the junction mouths for the swept path of the front wheels.
  // The straight and narrow sections keep their own kerb lines.
  function flare(x, z, r = 8, from = 0) {
    const s = project(x, z, from);
    const points = technical.points.filter((p) => Math.abs(p.s - s) < r);
    if (points.length > 1) roads.push({ points, width: 1.9, kind: 'apron' });
  }
  for (const [x, z] of [...passage, scurve[0], scurve.at(-1), crank[0], crank.at(-1), angles[0], angles.at(-1)])
    flare(x, z);
  if (reverse) flare(E, M + lane, 12);
  if (id !== 0) flare(W, yard, 11);
  if (id === 2) {
    flare(T - gap, M + lane, 10);
    flare(T - gap, 2 * gap, 12, route.length / 2);
  }
  // Road footprint for tyres and curb generation. Nearby cells contain
  // only local samples, including both roads at a junction.
  const cells = new Map();
  const hash = (x, z) => Math.floor(x / 6) + 1024 * Math.floor(z / 6);
  for (const road of roads)
    for (const p of road.points) {
      const k = hash(p.x, p.z);
      for (const i of [-1024, 0, 1024])
        for (const j of [-1, 0, 1]) {
          const key = k + i + j;
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push({ x: p.x, z: p.z, road });
        }
    }
  function paved(x, z, margin = 0, except) {
    return (
      cells
        .get(hash(x, z))
        ?.some((p) => p.road !== except && (p.x - x) ** 2 + (p.z - z) ** 2 <= (p.road.width + margin) ** 2) ??
      false
    );
  }
  // A smooth approach and crest prevent discontinuities in wheel load.
  function height(x, z) {
    if (id !== 2 || x < E - 7 || z < 26 || z > 110) return 0;
    return (
      (1 - Math.cos(((z - 26) * PI) / 42)) * 1.52 * clamp((x - E + 7) / 2, 0, 1) * clamp((E + 6 - x) / 2, 0, 1)
    );
  }
  const near = projection(route);
  const notes = [];
  function add(key, x, z, options = {}) {
    const s = near(x, z);
    notes.push({ key, s, ...options });
    return s;
  }
  add('speed' + target, E - 58, 0, { action: 'speed', target, limit: target });
  add('bend', E - 17, 0, { limit: 25 });
  if (id === 0) add('stop', E, M - 8, { action: 'stop' });
  if (id === 1) add('right', E, M - 9, { turn: 1, limit: 18 });
  if (id === 2) add('hill', E, 53, { action: 'stop' });
  if (id !== 1) {
    add('bend', E, H - 18, { limit: 25 });
    add('rail', rail + 4, H, { action: 'stop' });
    add('avoid', 22, H - 1.7, { turn: 1, limit: 22 });
    add('returnLane', -10, H - 2, { turn: -1, limit: 24 });
    add('bend', W + 15, H, { limit: 25 });
  }
  const sections = [];
  function section(key, knots, limit, turn) {
    const start = project(...knots[0].slice(0, 2)),
      end = project(...knots.at(-1).slice(0, 2));
    sections.push({ key, s: Math.min(start, end) - 6, end: Math.max(start, end) + 6, limit, turn });
  }
  sections.push({
    key: 'bay',
    s: project(stopBay.x, stopBay.z),
    action: 'stop',
    limit: 10,
    turn: 1,
    approach: 19,
  });
  section('sCurve', scurve, 11, -1);
  section('angles', angles, 12, -1);
  section('crank', crank, 10, 1);
  sections.sort((a, b) => a.s - b.s);
  for (const n of sections) {
    n.marker = technical.at(n.s);
    n.sign = technical.at(n.s - (n.approach || 0) - 6);
  }
  // Extract a short drive without moving the painted line, signals, signs
  // or terrain. Only distances along the route get a new origin.
  function segment(base, n, from, to) {
    const length = to - from;
    const at = (s) => base.at(from + s);
    const count = Math.ceil(length * 2);
    const route = {
      length,
      at,
      points: Array.from({ length: count + 1 }, (_, i) => {
        const s = (i * length) / count;
        return { ...at(s), s };
      }),
    };
    const note = { ...n, s: n.s - from, end: n.end ? length : undefined };
    return { route, near: projection(route), notes: [note], drill: n.key, time: Math.ceil(length / 1.6 + 25) };
  }
  function practice(key, lead = key === 'bay' ? 34 : 21) {
    const n = sections.find((n) => n.key === key);
    return segment(technical, n, n.s - lead, n.end ?? n.s);
  }
  function exercise(key) {
    if (sections.some((n) => n.key === key)) return practice(key);
    // The first left in C starts at the crank exit. The second has a
    // straight approach with room to signal and check the blind spot.
    const n = key === 'left' ? notes.findLast((n) => n.key === key) : notes.find((n) => n.key === key);
    const from = n.action === 'speed' ? 0 : n.s - (key === 'hill' || key === 'stop' ? 35 : 42);
    const tail =
      { stop: 10, rail: 16, signal: 21, hill: 23, cross: 12, left: 25, right: 25, bend: 34 }[key] ?? 0;
    const span = segment(route, n, from, n.s + tail);
    if (n.action === 'stop') span.notes[0].stopWindow = 2.5;
    if (key === 'stop' || key === 'rail') span.notes[0].checkBoth = true;
    // Start with green so a normal approach meets amber followed by red.
    if (key === 'signal') span.signalOffset = 10;
    // Judge the stop or light at the line, then continue through the whole
    // crossing. The second leg keeps its speed limit and has no extra cue.
    if (tail) span.notes.push({ key, action: 'exit', s: span.route.length, spoken: true, limit: n.limit });
    return { ...span, roadDrill: true };
  }
  if (id !== 0) {
    notes.push(...sections);
    if (!reverse) add('right', W, yard + 7, { turn: 1, limit: 14 });
    add('signal', reverse ? 57 : 37, M + lane, { action: 'signal' });
    if (reverse) add('right', W + 9, yard, { turn: 1, limit: 17 });
    else {
      add('left', T - gap - 7, M + lane, { turn: -1, limit: 16 });
      add('left', T - gap, 12, { turn: -1, limit: 17 });
    }
  }
  if (id !== 2) add('bend', W, 16, { limit: 23 });
  else add('cross', 55, 2 * gap, { limit: 20, action: 'yield' });
  notes.push({ key: 'finish', s: route.length, action: 'finish', turn: -1 });
  notes.sort((a, b) => a.s - b.s);
  const activities = [
    ...new Set(
      [...notes, ...sections]
        .map((n) => n.key)
        .filter((key) => !['avoid', 'returnLane', 'finish'].includes(key)),
    ),
  ];
  const cones = [];
  if (id !== 1) for (const x of [0, 5, 10]) for (const dz of [-1.1, 1.15]) cones.push({ x, z: H + dz });
  const solids = cones.map((p) => ({ ...p, r: 0.18 }));
  for (const strip of cranks) {
    for (let i = 8; i < strip.points.length - 8; i += 4) {
      const p = strip.points[i];
      for (const side of [-1, 1]) {
        const q = offset(p, side * (narrow + 0.16));
        if (!paved(q.x, q.z, 0.1, strip)) solids.push({ ...q, r: 0.055 });
      }
    }
  }
  for (const side of [-1, 1])
    for (let z = yard + 9; z < D - 8; z += 2.25) {
      solids.push({ x: bayCenter + side * (narrow + 0.16), z, r: 0.055 });
    }
  for (const p of bays)
    for (const side of [-1, 1]) {
      for (const d of [-8, -4, 0]) solids.push({ ...offset(p, side * 2.1, d), r: 0.055 });
    }
  return {
    id,
    W,
    E,
    H,
    M,
    U,
    D,
    T,
    rail,
    bays,
    stopBay,
    target,
    time,
    route,
    near,
    notes,
    roads,
    cones,
    solids,
    paved,
    height,
    sections,
    activities,
    practice,
    exercise,
  };
}
export const light = (t) => ((t + 2) % 17 < 7 ? 'red' : (t + 2) % 17 < 15 ? 'green' : 'amber');

// Instructors on the cross street have their own protected green phase.
// A single trainee leaves the waiting line when the test car approaches.
// Storing the two launch times on the car makes every replay seekable.
export function traffic(course, c, t) {
  const time = Math.max(0, t - (c.trafficAt ?? Infinity));
  const travel = time < 2 ? 1.65 * time * time : 6.6 * (time - 1);
  const max = course.H - course.M - 3;
  const tail = Math.max(0, travel - max + 7);
  const z = course.M - 11 + Math.min(travel, max - 7 + tail - (tail * tail) / 28, max);
  const walk = t - (c.walkAt ?? Infinity);
  return {
    carZ: travel >= max + 7 ? course.M - 11 + max : z,
    walking: walk > 0 && walk < 7.6,
    personZ: 6.6 - clamp(walk, 0, 7.6) * 1.26,
  };
}
