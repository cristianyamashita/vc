// The Cybertruck: flat stainless planes over black trim, with a cutaway cabin
// for the driver. Metres, +X forward, +Z right. Left-hand drive only.
import * as T from 'three';
const { PI, max, min } = Math,
  sides = [-1, 1],
  steel = 'steel',
  glow = 1,
  paint = 2,
  chrome = 3,
  black = 0x11151a,
  trim = 0x292e33,
  brushed = 0xb4b8bc,
  led = 0xe4faff;
export const driverSide = -0.41;

// One panel in pickup space: the cabin puts its glass in the same place.
export const mirror = {
  at: [1, 1.148, 1.03],
  angle: 0.3,
  // Outwards and up, from the foot of the mirror.
  outline: [[0, 0.012], [0.008, 0.142], [0.062, 0.166], [0.236, 0.052], [0.228, 0.008]],
};
export function mirrorPoint(s, out, up, back = 0) {
  const a = -PI / 2 - s * mirror.angle, [x, y, z] = mirror.at;
  return [x + s * out * Math.cos(a) + back * Math.sin(a), y + up, s * z - s * out * Math.sin(a) + back * Math.cos(a)];
}

export function truckWheel(Batch) {
  const wheel = new Batch();
  const disc = (r, z, width, color, n = 32) => wheel.cylinder(0, 0, z, r, width, color, 0, 1, n, PI / 2);
  disc(0.412, 0, 0.272, 0x18191c);
  disc(0.339, 0.127, 0.03, black);
  disc(0.302, 0.143, 0.023, 0x282c32, 14);
  disc(0.245, 0.151, 0.02, black, 14);
  for (let i = 0; i < 42; i++) {
    const a = (i * PI) / 21;
    const block = (r, z, w, h, d, color) =>
      wheel.box(r * Math.cos(a), r * Math.sin(a), z, w, h, d, color, 0, '', null, 0, 0, a);
    block(0.411, 0, 0.042, 0.051, 0.265, 0x222428);
    if (i % 6 !== 0) continue;
    // Folded seven-point wheel cover, with two planes on each blade.
    for (const s of sides) {
      wheel.surface(
        1,
        3,
        (u, v, _, j) => {
          const r = [0.067, 0.227, 0.311, 0.366][j];
          const t = a + u * s * [0.438, 0.263, 0.172, 0.092][j];
          return [r * Math.cos(t), r * Math.sin(t), 0.19 - 0.027 * u - 0.009 * v];
        },
        s > 0 ? 0x34383d : 0x202329,
        paint,
        '',
        s > 0,
      );
    }
    block(0.286, 0.187, 0.061, 0.016, 0.008, 0x11141a);
  }
  disc(0.105, 0.173, 0.022, trim, 7);
  disc(0.066, 0.192, 0.013, black, 7);
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3;
    wheel.cylinder(0.046 * Math.cos(a), 0.046 * Math.sin(a), 0.201, 0.008, 0.011, 0x9198a3, chrome, 1, 6, PI / 2);
  }
  return wheel.build(new T.Group());
}

const nose = 2.76,
  // The front corners are cut back, so the nose has three faces.
  corner = 2.5,
  flat = 0.72,
  wide = 0.99,
  axle = 1.72;
const belt = (x) => 1.135 - x * 0.035;
// Doors and wings turn inwards below a crease above the sills.
const flank = (y) => (y < 0.61 ? 0.94 + 0.238 * (y - 0.42) : 0.985);
const tail = [-nose, belt(-nose), wide],
  bed = [-1.22, 1.561, 0.863],
  ridge = [0.1, 1.845, 0.752],
  windshield = [1.83, 1.32, 0.914],
  cut = [corner, belt(corner), wide];
const roofline = [tail, bed, ridge, windshield, cut];
function top(x) {
  const i = max(1, roofline.findIndex((p) => x <= p[0]));
  const [a, b] = [roofline[i - 1], roofline[i]], f = (x - a[0]) / (b[0] - a[0]);
  return a.map((v, k) => v + f * (b[k] - v));
}
// A point of the sloping upper side, between the belt line and the roof edge.
function upper(x, y) {
  const [, h, w] = top(x);
  return [x, y, wide + ((w - wide) * (y - belt(x))) / (h - belt(x) || 1)];
}

function fenders(b, side, s, skin) {
  // Polygonal cutouts leave room for the tyres to turn and climb a kerb. The
  // leg towards the doors is long and runs down into the sill.
  const lower = [[-nose, 0.42]];
  for (const k of sides) {
    const arch = [[-0.8, 0.36], [-0.4, 0.94], [0.31, 0.94], [0.535, 0.62], [0.555, 0.36]].map(([u, y]) => [k * (axle + u), y]);
    const frame = [[-0.93, 0.36], [-0.455, 1.036], [0.362, 1.036], [0.635, 0.65], [0.655, 0.36]].map(([u, y]) => [k * (axle + u), y]);
    if (k < 0) arch.reverse(), frame.reverse();
    const at = ([x, y], z) => [x, y, s * z];
    for (let j = 1; j < arch.length; j++) {
      const [p, q, r, o] = [arch[j - 1], arch[j], frame[j], frame[j - 1]];
      side(at(p, 1.069), at(q, 1.069), at(r, 1.052), at(o, 1.052), trim);
      side(at(o, 1.052), at(r, 1.052), at(r, flank(r[1]) - 0.004), at(o, flank(o[1]) - 0.004), black);
      side(at(q, 1.069), at(p, 1.069), at(p, 0.688), at(q, 0.688), black);
    }
    lower.push(...arch.map(([x, y]) => [x, max(y, 0.42)]));
  }
  lower.push([corner, 0.42]);
  for (let j = 1; j < lower.length; j++) {
    const [x, y] = lower[j - 1], [u, h] = lower[j];
    if (u - x < 0.001) continue;
    const at = (x, y) => [x, y, s * flank(y)];
    const fold = [max(y, 0.61), max(h, 0.61)];
    if (y < 0.61 || h < 0.61) side(at(x, y), at(u, h), at(u, fold[1]), at(x, fold[0]), skin, paint, steel);
    side(at(x, fold[0]), at(u, fold[1]), [u, belt(u), s * wide], [x, belt(x), s * wide], skin, paint, steel, 4);
  }
  b.box(0, 0.36, s * 0.948, 2 * axle - 1.72, 0.145, 0.139, trim);
}

function pickupDriver(driver) {
  driver.ball(0, 1.268, driverSide, 0.15, 0.224, 0.201, 0x344055);
  driver.ball(0, 1.53, driverSide, 0.111, 0.141, 0.111, 0xaf7955);
  driver.ball(0, 1.61, driverSide, 0.119, 0.089, 0.119, 0x292326);
}

// Black triangular housings on a short arm at the belt line.
function sideMirror(b, s, interior) {
  const { outline } = mirror, n = outline.length;
  const ring = (back, scale) => outline.map(([out, up]) => mirrorPoint(s, 0.07 + (out - 0.07) * scale, 0.05 + (up - 0.05) * scale, back));
  const rows = [ring(0.004, 1.06), ring(-0.05, 1), ring(-0.15, 0.62), ring(-0.19, 0.2)];
  b.surface(n, rows.length - 1, (u, v, i, j) => rows[j][i % n], trim, 0, '', s < 0);
  const face = (back, scale, color, mode) => {
    const r = ring(back, scale);
    for (let i = 1; i < n - 1; i++)
      b.surface(1, 1, (u, v) => (v ? (u ? r[i + 1] : r[i + 1]) : u ? r[i] : r[0]), color, mode, '', s > 0);
  };
  face(0.003, 1.06, black, 0);
  if (!interior) face(0.006, 0.9, 0xaac5d4, chrome);
  b.bar([1.13, belt(1.13) + 0.004, s * 0.965], [1.06, 1.158, s * 1.085], 0.026, black);
}

// `skin`: bare steel, or the paint it got at a shop for used cars
export function pickup(b, driver, brake, plate, interior, skin = brushed) {
  const quad = (a, p, q, r, color, mode = 0, key = '', reverse = false, n = 1) =>
    b.surface(
      n,
      n > 1 ? 2 : 1,
      (u, v) => a.map((_, k) => (1 - v) * ((1 - u) * a[k] + u * p[k]) + v * ((1 - u) * r[k] + u * q[k])),
      color,
      mode,
      key,
      reverse,
    );
  // Across the car, between two points of the right-hand edge.
  const span = ([x, y, w], [u, h, d], color, mode = 0, key = '', n = 1) =>
    quad([x, y, -w], [x, y, w], [u, h, d], [u, h, -d], color, mode, key, false, n);
  const inset = ([x, y, w], by) => [x, y, w - by];
  // Parts that cross the whole car bend with it in a crash, so they need
  // vertices along their width.
  const beam = (x, y, z, dx, dy, dz, color, mode = 0, key = '', batch = b) =>
    batch.shape(new T.BoxGeometry(1, 1, 1, 1, dy > 0.3 ? 2 : 1, 10), x, y, z, dx, dy, dz, color, mode, key);
  // The three faces of the nose, from one height to another.
  const prow = (low, high, out, color, mode = 0, key = '', batch = b) => {
    const f = nose + out, c = corner + out * 0.6, w = wide - 0.004 + out * 0.5;
    const at = (x, y, z) => [x, y, z];
    batch.surface(8, high - low > 0.2 ? 2 : 1, (u, v) => at(f, low + (high - low) * v, flat * (1 - 2 * u)), color, mode, key);
    for (const s of sides)
      batch.surface(2, high - low > 0.2 ? 2 : 1, (u, v) => at(f + (c - f) * u, low + (high - low) * v, s * (flat + (w - flat) * u)), color, mode, key, s > 0);
  };

  // Tonneau cover, glass roof, windscreen and bonnet, each inside its frame.
  // The cover is one sheet, folded into a groove between every two slats.
  const slats = 23;
  b.surface(8, slats * 3, (u, v, i, j) => {
    const k = Math.floor(j / 3), f = min(1, (k + [0, 0.12, 0.24][j % 3]) / slats);
    const [x, y, w] = [0, 1, 2].map((n) => tail[n] + (bed[n] - tail[n]) * f);
    return [x, y - (j % 3 === 1 && k < slats ? 0.011 : 0), (w - 0.05) * (2 * u - 1)];
  }, 0x202428);
  if (interior) span(inset(bed, 0.05), inset(top(-0.16), 0.05), 0xffffff, 0, 'panorama');
  else {
    span(inset(bed, 0.05), inset(ridge, 0.05), 0x10151b, paint);
    span(inset(ridge, 0.05), inset(windshield, 0.05), black, 0, 'tint');
  }
  for (const s of sides)
    for (let i = 1; i < 4; i++) {
      const p = roofline[i - 1], q = roofline[i], at = (o, by) => [o[0], o[1] + 0.001, s * (o[2] - by)];
      quad(at(p, 0.05), at(q, 0.05), at(q, 0), at(p, 0), skin, paint, steel, s < 0);
    }
  span(windshield, [corner, belt(corner), flat + 0.004], skin, paint, steel, 8);
  span([corner, belt(corner), flat + 0.004], [nose, 1.032, flat], skin, paint, steel, 8);
  for (const s of sides) {
    const at = (x, y, z) => [x, y, s * z];
    quad(at(...windshield), at(...cut), at(corner, belt(corner), flat + 0.004), at(...windshield), skin, paint, steel, s < 0);
    quad(at(corner, belt(corner), flat + 0.004), at(...cut), at(nose, 1.032, flat), at(corner, belt(corner), flat + 0.004), skin, paint, steel, s < 0);
  }

  // Chassis. The cabin keeps a deep, flat floor between the axles.
  if (interior) {
    beam(1.86, 0.62, 0, 1.5, 0.55, 1.4, black);
    beam(-1.97, 0.62, 0, 1.28, 0.55, 1.4, black);
    b.box(-0.1, 0.45, 0, 2.5, 0.21, 1.76, black);
  } else {
    b.box(0, 0.62, 0, 2.1, 0.55, 1.4, black);
    for (const k of sides) beam(k * 1.81, 0.62, 0, 1.6, 0.55, 1.4, black);
    b.box(0, 0.872, 0, 2.2, 0.6, 1.79, trim);
    b.box(1.29, 1.166, 0, 0.82, 0.12, 1.81, black);
    b.box(0.85, 1.1, 0, 0.05, 0.12, 1.76, 0xd2d3d0);
    b.box(0.5, 1.15, 0, 0.02, 0.25, 0.41, black);
  }
  beam(1.789, 1.103, 0, 0.081, 0.38, 1.827, trim);
  b.bar([1.826, 1.323, -0.9], [1.826, 1.323, 0.9], 0.016, black);
  // One long blade rests along the driver's edge of the windscreen.
  const blade = (x, z, up = 0.03) => {
    const [, h] = top(x);
    return [x, h + up, -z];
  };
  b.bar(blade(1.8, 0.79), blade(1.28, 0.76, 0.036), 0.024, black, 0, 5);
  b.bar(blade(1.42, 0.795), blade(0.3, 0.665), 0.013, trim, 0, 5);
  b.bar(blade(1.3, 0.76), blade(0.72, 0.71, 0.036), 0.015, black, 0, 5);
  b.box(-1.18, 1.35, 0, 0.09, 0.4, 1.7, black);

  for (const s of sides) {
    const at = (x, y, z) => [x, y, s * z];
    const side = (a, p, q, r, color, mode, key, n) => quad(a, p, q, r, color, mode, key, s < 0, n);
    const up = (x, y) => at(...upper(x, y));
    const eave = (x) => at(...top(x));
    const edge = (x) => at(x, belt(x), wide);
    fenders(b, side, s, skin);
    // Stainless frame around the windows: a wide rail that grows towards the
    // front, where the glass ends in a sharp tip.
    const sill = 0.016, rail = 0.082;
    const glassLine = (x) => up(x, x < 0.1 ? top(x)[1] - rail : ridge[1] - rail + ((x - 0.1) / 1.62) * (belt(1.72) + sill - ridge[1] + rail));
    const low = (x) => up(x, belt(x) + sill);
    const back = -1.1, high = -1.19, tip = 1.72;
    // Steel outside, the dark lining of the pillars inside.
    const sheet = (a, p, q, r, n) => {
      side(a, p, q, r, skin, paint, steel, n);
      if (interior && !n) quad(a, p, q, r, 0x1c1e22, 0, '', s > 0);
    };
    sheet(edge(-nose), edge(bed[0]), eave(bed[0]), eave(-nose), 4);
    sheet(edge(bed[0]), low(back), glassLine(high), eave(bed[0]));
    sheet(glassLine(high), glassLine(0.1), eave(0.1), eave(high));
    sheet(glassLine(high), eave(high), eave(bed[0]), glassLine(high));
    sheet(glassLine(0.1), low(tip), eave(tip), eave(0.1));
    sheet(low(tip), edge(windshield[0]), eave(windshield[0]), eave(tip));
    sheet(edge(windshield[0]), edge(corner), edge(corner), eave(windshield[0]), 4);
    side(edge(back - 0.12), edge(windshield[0]), low(tip), low(back), black);
    if (!interior) {
      side(low(back), low(-0.212), glassLine(-0.212), glassLine(high), black, 0, 'tint');
      side(low(-0.212), low(0.1), glassLine(0.1), glassLine(-0.212), black, 0, 'tint');
      side(low(0.1), low(tip), low(tip), glassLine(0.1), black, 0, 'tint');
    }
    // Door pillars and the upright that carries the mirror.
    const proud = ([x, y, z]) => [x, y, z + s * 0.004];
    for (const [x, w] of [[-0.212, 0.052], [1.075, 0.03]])
      side(...[low(x - w), low(x + w), glassLine(x + w), glassLine(x - w)].map(proud), black);
    b.tube([glassLine(high), glassLine(0.1), low(tip)], 0.008, black, 0, 4);
    b.bar(low(back), glassLine(high), 0.014, black, 0, 4);
    b.bar([-1.02, 0.448, 0.98 * s], [1.02, 0.448, 0.98 * s], 0.012, black);
    // Shut lines follow the door edges down to the crease.
    for (const x of [-1.155, -0.212, 1.13]) {
      const y = Math.abs(x) < 1 ? 0.43 : 0.78;
      b.bar(at(x, max(y, 0.61), 0.986), edge(x), 0.006, trim, 0, 4);
      if (y < 0.61) b.bar(at(x, y, flank(y)), at(x, 0.61, 0.986), 0.006, trim, 0, 4);
    }
    sideMirror(b, s, interior);
    // Marker lamps in the wheel arches and the camera on the front wing.
    for (const k of sides)
      b.box(k * (axle + 0.468), 0.785, s * 1.064, 0.086, 0.02, 0.014, k > 0 ? 0xff8c22 : 0xd41823, glow, '', null, 0, 0, -k * 0.96);
    b.box(1.42, 1.066, s * 0.992, 0.09, 0.026, 0.014, trim);

    // Driving lamps sit in the dark slot below the front panel.
    for (let i = 0; i < 4; i++) b.box(nose - 0.026, 0.612, s * (0.44 + 0.074 * i), 0.02, 0.024, 0.062, led, glow);
    b.surface(1, 1, (u, v) => [nose - 0.018 - 0.2 * u, 0.603 + 0.018 * v, s * (flat + 0.012 + 0.204 * u)], led, glow, '', s > 0);
    // Tow hooks, rear reflectors and the returns of the rear bumper.
    b.box(nose + 0.058, 0.4, s * 0.62, 0.03, 0.05, 0.075, black);
    b.box(-nose - 0.066, 0.53, s * 0.79, 0.012, 0.028, 0.2, 0x951b15);
    b.box(-nose + 0.2, 0.475, s * 0.978, 0.44, 0.25, 0.04, trim);
    b.box(corner - 0.06, 0.468, s * 0.978, 0.17, 0.24, 0.04, trim);
    if (!interior) {
      b.box(-0.3, 1.21, s * 0.41, 0.13, 0.42, 0.47, trim);
      b.box(-0.345, 1.5, s * 0.41, 0.09, 0.22, 0.25, black);
    }
  }

  // Nose, from the bonnet lip down: light bar, stainless face, lamp slot and
  // bumper with a wide intake.
  prow(1.018, 1.032, -0.004, skin, paint, steel);
  prow(0.982, 1.018, -0.03, led, glow);
  prow(0.968, 0.984, -0.012, black);
  prow(0.636, 0.97, 0, skin, paint, steel);
  prow(0.585, 0.638, -0.03, black);
  prow(0.345, 0.59, 0.055, trim);
  // Lips close the steps between one face and the next.
  for (const [low, out] of [[0.588, 0.055], [0.636, 0], [0.97, 0], [0.984, -0.012], [1.018, -0.004]]) {
    for (const s of sides)
      b.surface(6, 1, (u, v, i, j) => {
        const k = max(0, i - 4) / 2;
        return [nose + out - (nose - corner) * k - 0.05 * j, low, s * (i < 4 ? (flat * i) / 4 : flat + (wide - 0.006 - flat) * k)];
      }, black, 0, '', low < 0.6 || low > 0.96 && low < 1 ? s < 0 : s > 0);
  }
  beam(nose + 0.05, 0.42, 0, 0.024, 0.1, 1.17, black);
  for (let i = 0; i < 4; i++) beam(nose + 0.06, 0.385 + i * 0.024, 0, 0.012, 0.007, 1.12, 0x30333b);
  b.face(nose + 0.066, 0.522, 0, 0.32, 0.12, plate, 0xffffff, glow, 0, PI / 2);

  // Tail: a black band holds the lamp, over a plain stainless tailgate.
  const lip = belt(-nose);
  beam(-nose + 0.012, lip - 0.045, 0, 0.05, 0.09, 1.976, black);
  beam(-nose - 0.01, (lip - 0.09 + 0.64) / 2, 0, 0.03, lip - 0.09 - 0.64, 1.944, skin, paint, steel);
  beam(-nose + 0.02, 0.9, 0, 0.05, 0.64, 1.956, trim);
  beam(-nose - 0.014, lip - 0.05, 0, 0.012, 0.017, 1.93, 0xe21e18, glow);
  beam(-nose + 0.05, 0.48, 0, 0.22, 0.27, 1.98, trim);
  beam(-nose - 0.062, 0.44, 0, 0.016, 0.13, 0.62, black);
  beam(-nose - 0.02, 0.622, 0, 0.09, 0.02, 1.9, black);
  b.face(-nose - 0.075, 0.45, 0, 0.32, 0.12, plate, 0xffffff, glow, 0, -PI / 2);
  beam(-nose - 0.026, 0.665, 0, 0.008, 0.024, 0.2, black);
  pickupDriver(driver);
  beam(-nose - 0.02, lip - 0.05, 0, 0.012, 0.026, 1.93, 0xff4334, glow, '', brake);
  return [
    tail,
    bed,
    ...[0, 0.25, 0.5, 0.75, 1].map((t) => bed.map((v, i) => v + t * (ridge[i] - v))),
    windshield,
    [nose, belt(nose), wide],
  ];
}
