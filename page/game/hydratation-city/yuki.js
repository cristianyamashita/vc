// Metres in the north-up map. Keep the two unloading bays on one snow terrace.
const point = (x, z) => ({ x, z });
export const summit = 430, valley = 145;
export const lifts = [
  { base: point(2220, -4500), top: point(2023, -4840) },
  { base: point(1075, -3850), top: point(2009, -4840) },
];
export const stations = lifts.flatMap(({ base, top }) => [base, top]);
const mix = (a, b, t) => a + (b - a) * t;
const unit = (t) => Math.max(0, Math.min(1, t));
const smooth = (t) => unit(t) ** 2 * (3 - 2 * unit(t));
const between = (a, b, t) => point(mix(a.x, b.x, t), mix(a.z, b.z, t));
function bend(a, corner, b) {
  return Array.from({ length: 17 }, (_, i) => {
    const t = i / 16;
    return between(between(a, corner, t), between(corner, b, t), t);
  });
}
export const runs = [
  [
    point(1984, -4824),
    ...bend(point(1340, -4670), point(1190, -4630), point(1165, -4480)),
    point(1064, -3930),
    point(1070, -3860),
  ],
  [
    point(1995, -4803),
    ...bend(point(1380, -3956), point(1260, -3796), point(1160, -3824)),
    point(1086, -3845),
  ],
  [
    point(2026, -4800),
    ...bend(point(2110, -4540), point(2130, -4474), point(2170, -4450)),
    point(2238, -4410),
  ],
];
export const halfPiste = 17;
export const gates = runs.map(([a, b]) => {
  const angle = Math.atan2(b.z - a.z, b.x - a.x);
  const dx = Math.cos(angle),
    dz = Math.sin(angle);
  const x = a.x + dx * 15,
    z = a.z + dz * 15;
  const posts = [-1, 1].map((side) => point(x - side * dz * 11, z + side * dx * 11));
  return { x, z, angle, posts };
});
function distance(a, b, x, z) {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  const t = unit(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz));
  return Math.hypot(x - a.x - t * dx, z - a.z - t * dz);
}
export function onPiste(x, z, margin = 0) {
  if (x < 960 || x > 2300 || z > -3700) return false;
  return runs.some((run) => run.some((b, i) => i && distance(run[i - 1], b, x, z) < halfPiste + margin));
}
export function skiClearing(x, z) {
  if (x < 960 || x > 2300 || z > -3700) return false;
  return (
    stations.some((s) => Math.hypot(x - s.x, z - s.z) < 55) ||
    lifts.some(({ base, top }) => distance(base, top, x, z) < 12) ||
    onPiste(x, z, 8)
  );
}

// A longer, gentler western face and a shorter east face ending at runway level.
// Blend out before reaching the regional highway, its access road or the apron.
export function skiGrade(x, z, land, ringDistance) {
  if (x <= 670 || x >= 2450 || z >= -3580 || ringDistance <= 70) return land;
  const r = Math.hypot(x - 2016, z + 4840);
  // Share the level summit, then roll the fall line in broad waves. Fade the
  // undulations before each runout so both loading bays stay level.
  const s = Math.max(0, r - 38);
  const west = mix(summit, valley, unit(s / 1244))
    - 4 * Math.sin(2 * Math.PI * s / 245) * smooth(s / 85) * smooth((1190 - s) / 140);
  const east = mix(summit, 250, unit(s / 334))
    - 1.8 * Math.sin(2 * Math.PI * s / 160) * smooth(s / 55) * smooth((300 - s) / 90);
  const fan = Math.max(0, z + 4840);
  const y = mix(west, east, smooth((x - 1980 + fan * 0.42) / (96 + fan * 0.5)));
  const weight =
    smooth((x - 670) / 330) *
    smooth((2450 - x) / 225) *
    smooth((-3580 - z) / 220) *
    smooth((ringDistance - 70) / 115) *
    (1 - smooth((x - 1930) / 295) * smooth((z + 4350) / 320));
  return mix(land, y, weight);
}

// Match PlaneGeometry's triangle diagonal exactly, including the finer X grid
// west of 1700. Fade the correction outside the ski area to avoid a seam.
export const surfaceWeight = (x, z) =>
  smooth((x - 960) / 60) * smooth((2280 - x) / 30) * smooth((-3730 - z) / 60);
export function skiSurface(x, z, sample) {
  const fade = surfaceWeight(x, z);
  if (!fade) return sample(x, z);
  const dx = x < 1700 ? 12.5 : 25;
  const a = Math.floor(x / dx) * dx,
    b = Math.floor(z / 25) * 25;
  const u = (x - a) / dx,
    v = (z - b) / 25;
  if (!u && !v) return sample(x, z);
  const lower = u + v <= 1;
  const corner = lower ? sample(a, b) : sample(a + dx, b + 25);
  const y =
    corner +
    (sample(a + dx, b) - corner) * (lower ? u : 1 - v) +
    (sample(a, b + 25) - corner) * (lower ? v : 1 - u);
  return fade === 1 ? y : mix(sample(x, z), y, fade);
}

export const hanger = 3.2;
export function cabinAt(line, s) {
  const u = unit(s / line.length) * (line.nodes.length - 1);
  const i = Math.min(Math.floor(u), line.nodes.length - 2);
  const t = u - i,
    a = line.nodes[i],
    b = line.nodes[i + 1];
  const sag = 4 * t * (1 - t) * (i === 0 || i === line.nodes.length - 2 ? 0.45 : 1.5);
  return { ...between(a, b, t), y: mix(a.y, b.y, t) - sag, a: line.a };
}

// Nodes give the cabin floor height. The support is offset sideways so the
// cabin travels under the crossarm, clear of both the mast and the snow.
export function buildLifts(height) {
  const solids = [];
  for (const gate of gates) {
    gate.y = height(gate.x, gate.z) + 4.8;
    for (const post of gate.posts) {
      post.y = height(post.x, post.z);
      Object.assign(post, { w: 0.28, d: 0.28, h: gate.y - post.y });
      solids.push(post);
    }
  }
  for (const line of lifts) {
    const { base, top } = line;
    line.length = Math.hypot(top.x - base.x, top.z - base.z);
    line.a = Math.atan2(top.z - base.z, top.x - base.x);
    const count = Math.ceil(line.length / 78);
    // Keep the loading bay clear of cars and walkers while cabins dispatch.
    solids.push({ ...base, w: 2, d: 2, h: 2.6, y: height(base.x, base.z) });
    line.nodes = Array.from({ length: count + 1 }, (_, i) => {
      const p = between(base, top, i / count);
      const end = !i || i === count;
      p.y = height(p.x, p.z) + (end ? 0.18 : 13);
      if (i === count - 1) p.y = height(top.x, top.z) + 5;
      const mast = point(p.x - 3 * Math.sin(line.a), p.z + 3 * Math.cos(line.a));
      mast.y = height(mast.x, mast.z);
      Object.assign(mast, { w: 0.86, d: 0.86, h: p.y + hanger - mast.y });
      solids.push(mast);
      p.mast = mast;
      if (end) {
        const rack = point(p.x + 4 * Math.sin(line.a), p.z - 4 * Math.cos(line.a));
        Object.assign(rack, { w: 3.6, d: 0.8, h: 2, y: height(rack.x, rack.z) });
        solids.push(rack);
        p.rack = rack;
      }
      return p;
    });
  }
  return solids;
}

// Test the overhead parts separately. The snow below remains passable.
export function hitsCable(x, y, z, r, rides) {
  if (x < 1000 || x > 2300 || z > -3800) return false;
  for (const gate of gates) {
    if (Math.abs(y - gate.y) <= 0.8 + r && distance(...gate.posts, x, z) < 0.12 + r) return true;
  }
  for (const line of lifts) {
    const dx = x - line.base.x,
      dz = z - line.base.z;
    const c = Math.cos(line.a),
      s = Math.sin(line.a);
    const along = dx * c + dz * s;
    const across = dz * c - dx * s;
    if (along < -3 - r || along > line.length + 3 + r || Math.abs(across) > r + 4) continue;
    for (const node of [line.nodes[0], line.nodes.at(-1)]) {
      if (
        Math.abs(y - node.y - hanger - 0.58) < 0.46 + r &&
        Math.abs((x - node.x) * c + (z - node.z) * s) < 2.35 + r
      )
        return true;
    }
    for (const node of line.nodes) {
      if (
        across >= -0.65 - r &&
        Math.abs(y - node.y - hanger) < 0.36 + r &&
        Math.abs((x - node.x) * c + (z - node.z) * s) < 0.33 + r
      )
        return true;
    }
    if (rides && Math.abs(across) < r + 0.94) {
      for (const ride of Object.values(rides)) {
        if (lifts[ride.index] !== line || Math.abs(along - ride.s) > 1.1 + r) continue;
        const floor = cabinAt(line, ride.s).y;
        if (y > floor - 0.16 - r && y < floor + 2.4 + r) return true;
      }
    }
    if (along < -r || along > line.length + r || Math.abs(across) > r + 0.12) continue;
    if (Math.abs(y - cabinAt(line, along).y - hanger) < r + 0.2) return true;
  }
  return false;
}

export const snowGear = (key) => key === 'skis' || key === 'snowboard';
export const liftRide = (w, p) => w.liftRides?.[p.lot];
export function stationAt(p) {
  if (p.floor !== 'G' || p.z > -3750) return;
  return stations.find((s) => Math.hypot(p.x - s.x, p.z - s.z) <= 12);
}
