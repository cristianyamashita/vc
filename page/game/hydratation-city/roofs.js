import { prison, watchtowers } from './prison.js';
// The roofs of the houses and buildings, and the way up to them. Every building
// has a downpipe or a steel ladder outside, on the side with the most room, and
// one more at each setback. What is on a roof and how high it is comes from the
// same plans that homes.js and tower-view.js draw. No Three.js here, the room
// server runs it too.
import { airfields, branches } from './airfields.js';
import { onGarageDrive } from './building-parking.js';
import { pitAt } from './garage-pits.js';
import { pavilion, usedLots } from './car-lots.js';
import { clubPoint, clubs, lodge } from './clubs.js';
import { garages, slab } from './garage-plan.js';
import { housePlan, slabEdge, upperLevel } from './house-plan.js';
import { bars as barsIn, blocks as barBlocks, headroom, roofTops } from './bar-quarter.js';
import { place, roof } from './manor-plan.js';
import { blocks, plant, storeys as resortStoreys } from './seafront.js';
import { fireStation, strip as islandField, villas } from './shore.js';
import { sky } from './sky-tower.js';
import { shops } from './speedway.js';
import { storeyAt, towerOf } from './towers.js';
import {
  agencyShop, bankShop, lawShop, facing, buildings, cafe, deltaShop, height, interiors, onLocalStreet, river, solid, truckingSites,
} from './world.js';

const { abs, floor, hypot, max, min, round, sign } = Math;
const clamp = (x, a, b) => max(a, min(b, x));

export const body = 0.3, // from the rungs to whoever climbs
  pace = { climb: 2.1, hurry: 4.2, slide: 6.5 };
const head = 1.75, // to walk under something
  stepUp = 0.32;

// ------------------------------------------------------------------- Shapes
// A shape is { from, to } in metres, `out(x, z)`, the distance to its outline
// and negative inside, `away(x, z)`, the way out of it, and `top(x, z)`.
function box(x, z, w, d, from, to, slope) {
  const out = (X, Z) => {
    const a = abs(X - x) - w, b = abs(Z - z) - d;
    return hypot(max(0, a), max(0, b)) + min(0, max(a, b));
  };
  const away = (X, Z) => (abs(X - x) - w > abs(Z - z) - d ? [sign(X - x) || 1, 0] : [0, sign(Z - z) || 1]);
  return { x, z, w, d, from, to, out, away, sloped: !!slope, top: slope ? (X, Z) => to + slope(X - x, Z - z) : () => to };
}
// The same for the outline of a tower, in metres from its middle: u to the
// right of the front and f towards the street.
function prism(t, poly, from, to, slope, inner = 0) {
  const area = poly.reduce((sum, [u, f], i) => { const [U, F] = poly[(i + 1) % poly.length]; return sum + u * F - U * f; }, 0), s = area > 0 ? 1 : -1;
  const sides = poly.map(([u, f], i) => {
    const [U, F] = poly[(i + 1) % poly.length], long = hypot(U - u, F - f) || 1;
    return [((F - f) / long) * s, (-(U - u) / long) * s, u, f];
  });
  const local = (X, Z) => { const dx = X - t.x, dz = Z - t.z; return [dx * t.nz - dz * t.nx, dx * t.nx + dz * t.nz]; };
  const nearest = (X, Z) => {
    const [u, f] = local(X, Z);
    let best = -Infinity, side;
    for (const e of sides) {
      const d = (u - e[2]) * e[0] + (f - e[3]) * e[1];
      if (d > best) (best = d), (side = e);
    }
    return [best, side, u, f];
  };
  const out = (X, Z) => nearest(X, Z)[0];
  const away = (X, Z) => { const [, [a, b]] = nearest(X, Z); return [a * t.nz + b * t.nx, -a * t.nx + b * t.nz]; };
  const reach = max(...poly.map(([u, f]) => hypot(u, f)));
  return {
    x: t.x, z: t.z, w: reach, d: reach, from, to, inner, poly, away,
    // Only a band along the edge, for a parapet.
    out: inner ? (X, Z) => { const d = out(X, Z); return max(d, -inner - d); } : out,
    top: slope ? (X, Z) => { const [d, , u, f] = nearest(X, Z); return to + slope(u, f, d); } : () => to,
  };
}

const rims = { parapet: 1, cornice: 0.85, bracket: 0.85, corbel: 0.95, band: 0.9, steps: 1.35, screen: 1.1, rail: 1.2, glass: 1.2 };
// The screens around the machines of the tall towers, low enough to look over.
export const screenHeight = 1.05;

function towerShapes(t) {
  const list = [], Y = (n) => storeyAt(t, n), at = (u, f) => ({ x: t.x + t.nz * u + t.nx * f, z: t.z - t.nx * u + t.nz * f });
  const add = (u, f, w, d, y, h, slope) => {
    const q = at(u, f);
    list.push(box(q.x, q.z, (t.nx ? d : w) / 2, (t.nx ? w : d) / 2, y, y + h, slope));
  };
  const rect = (w, d) => [[-w, -d], [w, -d], [w, d], [-w, d]];
  list.push(prism(t, rect(t.w, t.d), t.low - 3, t.base));
  for (const v of t.volumes) {
    const f0 = min(...v.poly.map((p) => p[1])), f1 = max(...v.poly.map((p) => p[1])), [a, b] = v.tilt ?? [0, 0];
    list.push(Object.assign(prism(t, v.poly, Y(v.from), Y(v.to), a || b ? (u, f) => (a + ((b - a) * clamp(f - f0, 0, f1 - f0)) / (f1 - f0)) * t.step : null), { volume: v }));
    if (rims[v.rim]) list.push(prism(t, v.poly, Y(v.to) - 0.2, Y(v.to) + rims[v.rim], null, 0.36));
  }
  for (const { type, u = 0, f = 0, w: W, d: D, h, at: n, ...o } of t.tops) {
    const y = Y(n);
    if (type === 'plant') add(u, f, W + 0.4, D + 0.4, y, h + 0.16);
    else if (type === 'units') for (let k = 0; k < o.n; k++) add(u + ((k % 2) - 0.5) * 2, f + (floor(k / 2) - (o.n / 2 - 1) / 2) * 1.8, 1.5, 1.3, y, 1.34);
    else if (type === 'stairs') add(u, f, 3, 3.6, y, 2.79);
    else if (type === 'chimney') add(u, f, 1.6, 1, y, (o.tall ?? 1.9) + 0.5);
    else if (type === 'tank') add(u, f, 2.6, 2.6, y, 5.8);
    else if (type === 'solar') add(u, f, max(2, W), D, y, 1.05);
    else if (type === 'mast') add(u, f, 0.3, 0.3, y, h);
    else if (type === 'dish') add(u, f, 0.5, 0.5, y, 2.4);
    else if (type === 'lantern') add(u, f, 4.4, 4.4, y - 1, 9);
    else if (type === 'pergola') for (const s of [-1, 1]) add(u + s * (W / 2 + 0.7), f, 0.8, D * 0.8, y, 0.58);
    else if (type === 'garden') for (const s of [-1, 1]) add(u, f + s * (D / 2 - 0.4), W, 0.8, y, 0.58);
    else if (type === 'pool') add(u, f, W, D, y, 1.02);
    else if (type === 'helipad') add(u, f, W * 0.88, W * 0.88, y, 1.46);
    else if (type === 'drum') add(u, f, W * 0.88, W * 0.88, y, h + 0.2);
    else if (type === 'spire') {
      let half = W, from = y;
      for (const k of [0.78, 0.56, 0.36]) {
        add(u, f, half * 0 + W * k, W * k, from, h * 0.15 + 0.1);
        from += h * 0.15;
      }
      half = W * 0.34;
      add(u, f, half * 0.6, half * 0.6, from, h * 0.4);
    } else if (type === 'gable') add(u, f, W, D, y, 0, (dx, dz) => { const across = t.nx ? dz : dx; return max(0, h * (1 - abs(across) / (W / 2))) + 0.17; });
    else if (type === 'sawtooth') {
      const teeth = max(2, round(D / 5)), deep = D / teeth;
      add(u, f, W, D, y, 0, (dx, dz) => {
        const v = clamp(((t.nx ? dx * t.nx : dz * t.nz) + D / 2) / deep, 0, teeth - 1e-6) % 1;
        return 2.3 * (v < 0.6 ? v / 0.6 : (1 - v) / 0.4);
      });
    } else if (type === 'mansard') {
      const tall = t.step + 0.5;
      list.push(Object.assign(prism(t, o.outline, y - 0.1, y + tall, (u, f, d) => -tall * clamp(1 + d / 1.7, 0, 1)), { volume: { poly: o.outline }, lean: 1.7 }));
    }
  }
  return list;
}

// A roof with four slopes and a flat top, as in relief.js.
const hip = (w, d, rise) => (dx, dz) => rise * clamp((1 - max(abs(dx) / w, abs(dz) / d)) / (1 - 0.311), 0, 1);
// The villas are hollow: below the eaves manor-plan.js knows every wall.
function villaShapes(b) {
  const at = (u, v, w, d, from, to) => {
    const { x, z } = place(b, u, v);
    return box(x, z, w / 2, d / 2, b.y + from, b.y + to);
  };
  return [
    at(0, 0, b.w, b.d, -3, roof - 0.3),
    at(0, 0.525, b.w + 0.7, b.d + 1.75, roof - 0.35, roof),
    at(6.6, 0, 6, 5.4, roof, roof + 0.95),
  ];
}
function homeShapes(b) {
  if (b.manor) return villaShapes(b);
  const { x, z, w, d, h, kind, facing } = b, list = [], van = kind === 'trailer', flat = kind === 'flats';
  const base = van ? b.trailer.level : max(...[-1, 1].flatMap((i) => [-1, 1].map((j) => height(x + (i * w) / 2, z + (j * d) / 2)))) + 0.18;
  const own = flat ? floor(abs(x * 7.3 + z * 3.1)) : 0, look = flat ? own % 5 : -1, top = base + h;
  const add = (u, v, W, D, from, to, slope) => list.push(box(x + u, z + facing * v, W / 2, D / 2, from, to, slope));
  add(0, 0, w, d, b.y - 3, top);
  add(0, 0, w + 0.65, d + 0.65, top - 0.11, top + 0.11);
  if (kind !== 'villa' && !van && (!flat || look === 1)) add(0, 0, w + 1.12, d + 1.12, top - 0.03, top - 0.03, hip((w + 1.12) / 2, (d + 1.12) / 2, 1.78));
  if ((flat && look !== 1) || kind === 'villa') add(-w * 0.24, 0, w * 0.22, d * 0.27, top, top + 1.02);
  if (look === 0) {
    add(w / 2 - 1.5, -d / 2 + 1.2, 3.2, 2.9, top, top + 1.5);
    for (const v of [-1, 1]) add(0, v * (d / 2 + 0.2), w + 0.6, 0.24, top, top + 0.85);
  }
  if (look === 2) add(0, d / 2 + 0.2, w, 0.05, top, top + 1.12);
  if (look === 3) add(w * 0.28, 0, 2.4, 2.4, top, top + 3);
  if (look === 4) add(w * 0.2, 0, w * 0.4, d * 0.5, top, top + 0.66);
  return list;
}
function lotShapes(b) {
  const { offset } = housePlan(b);
  return [box(b.x + offset, b.z - 0.56, 7.565, 6.88, b.y + 6.64, b.y + 7.05)];
}

// ------------------------------------------------------------------- Sheds
// The low shops and halls that world.js keeps out of `buildings`. The roof is
// x, z, w, d between `from` and `to`, `body` the walls below it, and `front` the
// way the entrance looks. Whoever walks into an `open` one has that roof overhead.
// `more` holds anything else there: boxes of x, z, w, d, from and to.
const shed = (roof, body, front, y, from, to, more) => ({ ...roof, body, front, y, from: y + from, to: y + to, shed: true, ...more });
const inset = (x, z, w, d) => ({ x, z, w, d });
const shopRoof = ({ x, z, w, d, south }, to = facing({ south })) =>
  shed(inset(x, z + to, w + 1, d + 3), inset(x, z, w + 0.4, d + 0.4), [0, to], 0, 4.79, 5.31, { open: true, more: [[x, z + to * (d / 2 + 2.35), w + 1, 0.32, 4.7, 6.1, true]] });
// The upper floors over the bars, see bar-quarter.js. The rooms below are open.
const barShed = (b) => {
  const from = max(...barsIn.filter((o) => o.block === b).map((o) => o.y)) + headroom, e = 0.3;
  const rim = (x, z, w, d) => [x, z, w, d, b.top - 0.2, b.top + 0.9, true];
  return shed(inset(b.x, b.z, b.w, b.d), b, b.way, 0, from, b.top, {
    // The way up is at an end of the block, where no bar has its front.
    aside: b.style !== 'west', open: true, steel: true, bars: true,
    more: [...[-1, 1].flatMap((s) => [rim(b.x + (s * (b.w - e)) / 2, b.z, e, b.d), rim(b.x, b.z + (s * (b.d - e)) / 2, b.w, e)]), ...roofTops(b).map((o) => [o.x, o.z, o.w, o.d, b.top, b.top + o.h])],
  });
};
export const sheds = [
  ...interiors.filter((b) => ![agencyShop, bankShop, lawShop].includes(b)).map((b) => shopRoof(b)),
  shed(inset(cafe.x, cafe.z, 21, 17), inset(cafe.x, cafe.z, 20.4, 16.4), [0, 1], 0, 4.68, 5.08, { open: true }),
  barShed(barBlocks[0]),
  shed(inset(deltaShop.x, deltaShop.z, deltaShop.w + 0.6, deltaShop.d + 0.6), deltaShop, [0, -1], deltaShop.y, 4.47, 4.72, { steel: true }),
  ...truckingSites.map((b) => shed(inset(b.x, b.z, b.w + 0.4, b.d + 0.4), b, [0, -1], height(b.x, b.z), 5.89, 6.11, { steel: true })),
  ...shops.map((b) => shed(inset(b.x, b.z, b.w + 0.35, b.d + 0.35), b, [0, b.front], height(b.x, b.z), 5.89, 6.11, { steel: true })),
  ...airfields.map((f) => {
    const { x, z } = f.terminal, o = 0.8, w = 17.4, d = 12.8;
    return shed(inset(x + f.dx * o, z + f.dz * o, f.dx ? d : w, f.dx ? w : d), f.terminal, [f.dx, f.dz], f.terminal.y, 3.98, 4.53);
  }),
  ...branches.map(({ kiosk, yaw }) => {
    const dx = round(Math.sin(yaw)), dz = round(Math.cos(yaw)), w = 11.2, d = 10.4;
    return shed(inset(kiosk.x + dx * 0.8, kiosk.z + dz * 0.8, dx ? d : w, dx ? w : d), kiosk, [dx, dz], kiosk.y, 3.49, 3.92);
  }),
  shed(inset(islandField.kiosk.x, islandField.kiosk.z + 0.86, 11.31, 7.74), islandField.kiosk, [0, 1], islandField.kiosk.y, 3.55, 4),
  shed(inset(fireStation.x, fireStation.z, 12.43, 9.54), inset(fireStation.x, fireStation.z, 12, 8.36), [0, 1], height(fireStation.x, fireStation.z), 6.17, 6.4, {
    steel: true,
    more: [[-3.828, -1.57, 1.662, 1.744, 7.1], [3.828, -1.57, 1.662, 1.744, 7.1], [4.931, -3.24, 0.2, 0.2, 9.5]].map(([u, v, w, d, to]) => [fireStation.x + u, fireStation.z + v, w, d, 6.3, to]),
  }),
  // Two storeys: a terrace with a railing beside the upper floor.
  ...villas.map(({ x, z }) => {
    const u = x - 1.916;
    return shed(inset(u, z, 11.68, 9.34), inset(u, z, 10.58, 7.78), [1, 0], height(x, z), 7.67, 7.985, {
      // Below the eaves villa-plan.js knows every wall.
      wide: 0.3, hollow: 7.2,
      more: [
        [x, z, 15, 9, -3, 4.017], [x, z, 16.1, 10.56, 3.7, 4.017],
        ...[-1, 1].map((s) => [x, z + s * 4.789, 13.7, 0.08, 4, 5.1, true]),
        ...[-1, 1].flatMap((s) => [3.935, 6.819].map((v) => [x + v, z + s * 3.807, 0.18, 0.18, 4, 6.9])),
        [x + 5.476, z, 3.57, 8.58, 6.85, 7.035], [x - 4.487, z, 0.74, 0.74, 7.9, 8.33],
      ],
    });
  }),
  ...clubs.map((c) => {
    const back = lodge.back - 0.5, w = lodge.half * 2 + 1.1, d = 1.7 - back;
    return shed(
      { ...clubPoint(c, 0, (1.7 + back) / 2), w: c.dx ? d : w, d: c.dx ? w : d },
      { ...clubPoint(c, 0, (0.4 + lodge.back) / 2), w: c.dx ? 0.4 - lodge.back : lodge.half * 2 + 0.24, d: c.dx ? lodge.half * 2 + 0.24 : 0.4 - lodge.back },
      [-c.dx, -c.dz], c.y, lodge.height, lodge.height + (c.id === 'neve' ? 0.81 : 0.26), { open: true, aside: true, lip: c.id === 'neve' ? 0.6 : 0.1 });
  }),
  // The resorts at the seafront: flat, with a parapet all around
  ...blocks.map((b) => {
    const top = b.h + resortStoreys.parapet, edge = 0.24;
    return shed(inset(b.x, b.z, b.w, b.d), b, [b.nx, b.nz], 0, b.h - 0.3, b.h, {
      steel: true,
      more: [
        ...[-1, 1].map((s) => [b.x + s * (b.w - edge) / 2, b.z, edge, b.d, b.h - 0.2, top, true]),
        ...[-1, 1].map((s) => [b.x, b.z + s * (b.d - edge) / 2, b.w, edge, b.h - 0.2, top, true]),
        ...plant(b).map((o) => [o.x, o.z, o.w, o.d, b.h, b.h + o.h]),
      ],
    });
  }),
  // The offices of the shops for used cars and the garages of the rich houses.
  // New ones go after them: a ladder is known by its place in this list.
  ...usedLots.map((l) => shed({ ...l.at(0, l.office.v + 0.5), w: pavilion.w + 1.6, d: pavilion.d + 2 }, l.office, [0, l.toStreet], l.y, pavilion.h, pavilion.h + 0.34, { open: true })),
  ...garages.map((g) => shed(inset(g.x, g.z + g.facing * 0.25, g.w + 0.6, g.d + 1.1), g, [0, g.facing], g.top - 3.3, 3.3 - slab, 3.3, { open: true })),
];
// The inside face of each observation deck has a break in the railing.
const decks = watchtowers.map(t => {
  const {x,z,y,h} = t, nx=Math.sign(prison.x-x), nz=Math.sign(prison.z-z);
  const more = [
    ...[-1,1].map(s=>[x,z+s*2.9,6,0.16,h,h+1,true]),
    [x-nx*2.9,z,0.16,6,h,h+1,true],
    [x+nx*2.9,z-nz*1.1,0.16,3.8,h,h+1,true],
    [x+nx*2.9,z+nz*2.65,0.16,0.7,h,h+1,true],
  ];
  return shed(inset(x,z,6,6),t,[nx,0],y,h-0.45,h,{steel:true,watch:true,more});
});
// Later buildings go at the end of the list, or somebody on a ladder in a saved game
// would be on another one.
const roofed = [...buildings.filter((b) => !b.mansion), ...sheds, ...decks, shopRoof(agencyShop), shopRoof(bankShop), shopRoof(lawShop), sky, ...buildings.filter((b) => b.mansion), ...barBlocks.slice(1).map(barShed)];
function shedShapes(b) {
  const { body } = b, list = [box(b.x, b.z, b.w / 2, b.d / 2, b.from, b.to)];
  if (!b.open) list.push(box(body.x, body.z, body.w / 2, body.d / 2, b.y - 3, b.to));
  for (const [x, z, w, d, from, to, rim] of b.more ?? [])
    list.push(Object.assign(box(x, z, w / 2, d / 2, b.y + from, b.y + to), rim && { inner: d }));
  return list;
}

// What is below that roof, for somebody outside who falls or stands on the ledge
// around the upper floor. Indoors house-plan.js knows every wall.
function storeys(b) {
  const { offset } = housePlan(b), { x, back, front, bottom } = slabEdge;
  return [
    box(b.x, b.z, 8.5, 7, b.y - 3, b.y + bottom),
    box(b.x, b.z + (front + back) / 2, x, (front - back) / 2, b.y + bottom, b.y + upperLevel),
    box(b.x + offset, b.z - 0.56, 7.15, 6.44, b.y + upperLevel, b.y + 6.7),
  ];
}

// ------------------------------------------------------------- The way up
// Sides of a building, seen from its front: the outward direction and half of
// the width along the wall, in local metres.
const facesOf = (w, d) => ({ left: [-1, 0, d], right: [1, 0, d], back: [0, -1, w], front: [0, 1, w] });
const fitsFoot = (x, z) =>
  !solid(x, z, 0.36) && !river(x, z) && !onLocalStreet(x, z, 3.4) && !pitAt(x, z) && !onGarageDrive(x, z, 0.5);

function towerLadders(t, shapes) {
  const ground = t.low, walls = shapes.filter((s) => s.volume), others = shapes.filter((s) => !s.volume && !s.inner);
  const world = (u, f) => ({ x: t.x + t.nz * u + t.nx * f, z: t.z - t.nx * u + t.nz * f });
  const pitched = t.tops.some((o) => o.type === 'gable');
  let best, most = -Infinity;
  for (const [order, side] of ['back', 'left', 'right', 'front'].entries()) {
    const [nu, nf, half] = facesOf(t.w, t.d)[side];
    // Where the wall of a volume is, `along` metres from the middle of the side.
    const face = (poly, along) => {
      let far = -Infinity;
      for (let i = 0; i < poly.length; i++) {
        const [a, b] = [poly[i], poly[(i + 1) % poly.length]], [s, e] = [a, b].map(([u, f]) => (nu ? f : u));
        if (s === e || min(s, e) > along || max(s, e) < along) continue;
        const k = (along - s) / (e - s);
        far = max(far, (a[0] + (b[0] - a[0]) * k) * nu + (a[1] + (b[1] - a[1]) * k) * nf);
      }
      return far;
    };
    for (const share of side === 'front' ? [0.86, -0.86] : [0.8, -0.8, 0.55, -0.55, 0.3, -0.3, 0]) {
      const along = half * share, stages = [];
      const wallsHere = walls
        .map((s) => {
          const e = face(s.volume.poly, along), v = s.volume;
          const out = max(0.05, ...(v.fins ?? []).map((o) => o.out), ...(v.bands ?? []).map((o) => o.out + 0.05), ...(v.balconies ?? []).filter((o) => o.side === side).map((o) => o.depth + 0.08), v.rim === 'cornice' || v.rim === 'bracket' ? 0.68 : 0, v.braces ? 0.35 : 0, s.lean ? 0.55 : 0, pitched ? 0.42 : 0);
          return { s, e, out: e + out };
        })
        .filter((o) => o.e > -Infinity);
      let y = ground, ok = wallsHere.length > 0;
      for (let k = 0; ok && k < 6; k++) {
        const above = wallsHere.filter((o) => o.s.to > y + 0.6);
        if (!above.length) break;
        const E = max(...above.map((o) => o.out)), high = above.filter((o) => o.out > E - 0.75).sort((a, b) => b.s.to - a.s.to)[0];
        const next = wallsHere.filter((o) => o.s.to > high.s.to + 0.6), then = next.length ? max(...next.map((o) => o.out)) : -Infinity;
        const step = high.s.lean ? high.s.lean + 0.7 : clamp((high.e - then) / 2, 0.45, 0.85);
        const at = (e) => world(nu ? nu * e : along, nf ? nf * e : along);
        const land = at(high.e - step), foot = at(E + body + 0.08), rung = at(E + 0.08);
        const top = max(high.s.top(land.x, land.z), ...others.filter((s) => s.sloped && abs(s.to - high.s.to) < 0.2 && s.out(land.x, land.z) < 0).map((s) => s.top(land.x, land.z)));
        // The head has to stick out of what is above, and nothing stands there.
        const covered = [...walls, ...others].some((s) => s !== high.s && !s.sloped && s.from < top + head && s.top(land.x, land.z) > top + 0.3 && s.out(land.x, land.z) < 0.36);
        if (covered || top <= y + 0.5) (ok = false);
        else stages.push({ x: foot.x, z: foot.z, rung, nx: t.nz * nu + t.nx * nf, nz: -t.nx * nu + t.nz * nf, foot: y, top, land, wall: at(high.e), stage: k });
        y = high.s.to;
      }
      if (!stages.length) continue;
      const [first] = stages;
      if (!fitsFoot(first.x, first.z) || !fitsFoot(first.x + first.nx * 0.7, first.z + first.nz * 0.7)) continue;
      first.foot = height(first.x, first.z);
      if (abs(first.foot - ground) > 6) continue;
      const score = stages.at(-1).top * 10 - stages.length * 4 - order * 3 - (ok ? 0 : 40) - abs(share) * 0.1;
      if (score > most) (most = score), (best = stages);
    }
  }
  return best;
}

function homeLadders(b, shapes) {
  if (b.watch) {
    const nx=b.front[0], z=b.z+Math.sign(prison.z-b.z)*1.55, at=d=>({x:b.x+nx*d,z});
    return [{...at(3.4),nx,nz:0,rung:at(3.1),wall:at(2),land:at(2.22),foot:b.y,top:b.to,stage:0}];
  }
  const own = b.style === 'house', { front = [0, b.facing] } = b, [fx, fz] = front, roof = own || b.shed ? shapes[0] : shapes[shapes.length > 2 && shapes[2].w > shapes[1].w ? 2 : 1], list = [];
  // Behind the houses of the players there is a porch, and beside it just enough
  // room at the corner.
  const corner = own && 7.95 * (housePlan(b).offset > 0 ? 1 : -1);
  const sides = own
    ? [[0, -1, [b.x + corner, b.x - corner]]]
    : (b.shed ? [...(b.aside ? [] : [[-fx, -fz]]), [fz, fx], [-fz, -fx], front] : [[-1, 0], [1, 0], [0, -fz], front]).map(([nx, nz]) => {
        // Along the sides, first towards the back.
        const at = nx ? b.z : b.x, long = nx ? roof.d : roof.w, back = (nx ? -fz : -fx) || 1;
        return [nx, nz, (b.manor ? [0.84, -0.9, 0.2, -0.3] : [0.66, 0.8, -0.8, -0.66, 0.5, -0.5]).map((k) => at + k * back * long)];
      });
  for (const [nx, nz, places] of sides)
    for (const along of places) {
      const edge = nx ? roof.x + nx * roof.w : roof.z + nz * roof.d;
      const { wide = 0 } = b, put = (e) => (nx ? { x: edge + nx * e, z: along } : { x: along, z: edge + nz * e });
      const at = put(body + 0.07 + wide), land = put(-0.5);
      if (own) land.x = clamp(along, roof.x - roof.w + 0.5, roof.x + roof.w - 0.5);
      if (!fitsFoot(at.x, at.z) || !fitsFoot(at.x + nx * 0.7, at.z + nz * 0.7)) continue;
      const top = max(...shapes.filter((s) => s.out(land.x, land.z) < 0).map((s) => s.top(land.x, land.z)));
      list.push({ ...at, nx, nz, eave: { x: nx ? edge : roof.x, z: nx ? roof.z : edge, y: own ? top - 0.12 : roof.top(land.x, land.z) - (b.lip ?? 0.1), half: own ? abs(along - roof.x) + 0.1 : nx ? roof.d : roof.w }, rung: put(0.07 + wide), foot: height(at.x, at.z), top, land, wall: b.shed ? { x: nx ? b.body.x + (nx * b.body.w) / 2 : along, z: nx ? along : b.body.z + (nz * b.body.d) / 2 } : put(own ? -0.37 : roof === shapes[1] ? -0.32 : -0.56), stage: 0 });
      return list;
    }
}

// ----------------------------------------------------------------- Look-up
const plans = new Map();
export function crown(b) {
  let plan = plans.get(b);
  if (plan) return plan;
  const t = towerOf.get(b);
  // The lookout tower brings its own, see sky-tower.js.
  const shapes = b.sky ? b.shapes : t ? towerShapes(t) : b.shed ? shedShapes(b) : b.kind ? homeShapes(b) : lotShapes(b);
  const ladders = b.sky ? b.ladders : (t ? towerLadders(t, shapes) : homeLadders(b, shapes)) ?? [];
  const kind = t || b.steel || b.kind === 'flats' ? 'ladder' : 'pipe';
  for (const l of ladders) Object.assign(l, { b, kind });
  plans.set(b, (plan = { b, shapes, ladders, outside: b.style === 'house' ? [...shapes, ...storeys(b)] : shapes }));
  return plan;
}
const size = 40;
let cells;
const around = (b) => (b.wide ? 7.2 : 3); // a terrace is wider than the roof
// Buildings whose outline is within 3 m of a point.
export function buildingsBy(x, z) {
  if (!cells) {
    cells = new Map();
    for (const b of roofed) {
      const w = b.w / 2 + around(b), d = b.d / 2 + around(b);
      for (let i = floor((b.x - w) / size); i <= floor((b.x + w) / size); i++)
        for (let j = floor((b.z - d) / size); j <= floor((b.z + d) / size); j++) {
          const key = i * 1000 + j;
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push(b);
        }
    }
  }
  const near = cells.get(floor(x / size) * 1000 + floor(z / size));
  return near ? near.filter((b) => abs(b.x - x) < b.w / 2 + around(b) && abs(b.z - z) < b.d / 2 + around(b)) : [];
}
export const buildingsWithin = (x, z, far) => roofed.filter((b) => abs(b.x - x) < far + b.w / 2 && abs(b.z - z) < far + b.d / 2);

// High enough to be on a building instead of in the street beside it.
const above = 2.2;
export const upHigh = (p) => p.floor === 'G' && p.y > height(p.x, p.z) + above;
const shapesBy = (x, z, y) =>
  buildingsBy(x, z).flatMap((b) => (y < b.y + (b.style === 'house' ? 5 : b.manor ? roof - 0.35 : b.hollow ?? -Infinity) ? [] : crown(b).shapes));
const outsideBy = (x, z) => buildingsBy(x, z).flatMap((b) => crown(b).outside);

// The roof under the feet, no higher than `up` above them.
export function roofUnder(x, z, y, up, edge = 0) {
  let top = -Infinity;
  for (const s of outsideBy(x, z)) {
    if (s.out(x, z) > edge) continue;
    const h = s.top(x, z);
    if (h > top && h <= y + up) top = h;
  }
  return top;
}
// What keeps a body of radius r from standing at x, z with the feet at y.
export function roofBlocks(p, x, z, y, r, up = stepUp) {
  for (const s of outsideBy(x, z)) {
    if (s.from >= y + head) continue;
    const out = s.out(x, z);
    if (out >= r || s.top(x, z) - up <= y) continue;
    // Whoever already touches it can still move away.
    const before = s.out(p.x, p.z);
    if (before >= r || out < before - 1e-9) return true;
  }
  return false;
}
// For shots and for the camera of whoever is up there. `over` leaves out the
// parapets.
export function roofStops(x, y, z, r = 0, over = false) {
  for (const s of shapesBy(x, z, y)) if (!s.clear && !(over && s.inner) && y > s.from - r && s.out(x, z) < r && y < s.top(x, z) + r) return true;
  return false;
}
// Falling along a wall: keep clear of it, or the feet end up inside.
export function besideWall(x, z, y, r) {
  for (const s of outsideBy(x, z)) {
    if (s.from >= y + head || s.top(x, z) <= y + stepUp) continue;
    const out = s.out(x, z);
    if (out < r) return { by: r - out, away: s.away(x, z) };
  }
}

// ----------------------------------------------------------------- Climbing
const reachOf = 1.05;
export const laddersOf = (b) => crown(b).ladders;
export const ladderKey = (l) => roofed.indexOf(l.b) + ':' + l.stage;
export function ladderBy(key) {
  const [b, stage] = String(key).split(':');
  return roofed[b] && crown(roofed[b]).ladders[stage];
}
// The ladder somebody can take from where they stand: { ladder, down }. Up needs
// them to look at it. Between two flights that also tells which one they want.
export function ladderAt(p, reach = reachOf) {
  if (p.floor !== 'G') return;
  let best, least = reach, up = false;
  for (const b of buildingsBy(p.x, p.z))
    for (const l of crown(b).ladders)
      for (const down of [false, true]) {
        const at = down ? l.land : l, gap = hypot(at.x - p.x, at.z - p.z);
        if (abs(p.y - (down ? l.top : l.foot)) > 0.7 || gap >= (up === !down ? least : reach) || (up && down)) continue;
        if (!down && Math.cos(p.a ?? 0) * -l.nx + Math.sin(p.a ?? 0) * -l.nz < (l.stage ? 0.2 : -0.5)) continue;
        least = gap;
        up = !down;
        best = { ladder: l, down };
      }
  return best;
}
// Whether a body is on its rungs, for drawing the others.
export function onRungs(p) {
  if (p.floor !== 'G') return;
  for (const b of buildingsBy(p.x, p.z))
    for (const l of crown(b).ladders)
      if (hypot(l.x - p.x, l.z - p.z) < 0.12 && p.y > l.foot + 0.12 && p.y < l.top + 0.4) return l;
}
// Tall towers are climbed faster, or nobody would ever see the top.
const haste = (l) => 1 + clamp((l.top - l.foot - 12) / 50, 0, 1);
export function startClimb(p, { ladder: l, down }) {
  p.climb = { on: ladderKey(l), ...(down && { down: true }) };
  Object.assign(p, { v: 0, a: Math.atan2(-l.nz, -l.nx) });
  if (!down) p.y = max(p.y, l.foot);
}
// The last step to the rungs, or to the edge above them.
function stepTo(p, to, step) {
  const dx = to.x - p.x, dz = to.z - p.z, gap = hypot(dx, dz), k = min(1, (4 * step) / (gap || 1));
  p.x += dx * k;
  p.z += dz * k;
  return gap < 0.1;
}
// One tick. `go` is 1 up and -1 down. Returns 'top' or 'foot' on arrival.
export function climbStep(p, go, { hurry, slide }, step) {
  const l = ladderBy(p.climb.on);
  if (!l) return 'foot';
  const gate = l.top - 0.75; // here the body goes over the edge
  // Over the edge, in both directions, in 0.4 s.
  if (p.climb.over !== undefined) {
    const s = (p.climb.over = clamp(p.climb.over + (step / 0.45) * (p.climb.down ? -1 : 1), 0, 1));
    // `aside`: beside whoever stands in front of the ladder.
    const { aside = 0 } = p.climb;
    p.x = l.x + (l.land.x - l.nz * aside - l.x) * s;
    p.z = l.z + (l.land.z + l.nx * aside - l.z) * s;
    p.y = gate + (l.top - gate) * min(1, s * 1.6) + (s > 0 && s < 1 ? 0.35 * Math.sin(Math.PI * s) : 0);
    p.v = 0;
    if (s >= 1) {
      p.y = l.top;
      return 'top';
    }
    if (s <= 0) {
      delete p.climb.over;
      delete p.climb.down;
    }
    return;
  }
  if (!stepTo(p, p.climb.down ? l.land : l, step)) return;
  if (p.climb.down) {
    p.climb.over = 1;
    return;
  }
  const speed = (slide ? pace.slide : (hurry ? pace.hurry : pace.climb) * go) * haste(l);
  const y = p.y + (slide ? -speed : speed) * step;
  p.v = (y - p.y) / step;
  p.y = clamp(y, l.foot, gate);
  if (y >= gate && go > 0 && !slide) p.climb.over = 0;
  else if (y <= l.foot && (slide || go < 0)) {
    p.v = 0;
    return 'foot';
  }
}
