import {
  groundLevel,
  balconyFront,
  facadeZ,
  groundPanes,
  upperPanes,
  upperLevel,
  groundWalls,
  housePlan,
  stair,
  tread,
  stepX,
  stairBack,
} from './house-plan.js';
import { yard } from './roadside.js';
import { snaps } from './thrown.js';
import * as T from 'three';
import { hipRoof, roofing, stucco } from './relief.js';
import { homeWindow } from './facades.js';
import { random, PI, height, onLocalStreet } from './world.js';

// Components are shared by every lot. Only the block near the camera gets
// the individual slats, railings, plantings, steps and door hardware.
export function residences({
  breakable,
  add,
  cube,
  canvas,
  concrete,
  pavement,
  entries,
  tree,
  spray,
  floorboards,
}) {
  const rng = random(233);
  const metal = 0x303a3b,
    trim = 0xdcd9ca;
  const material = (w, h, draw, gloss = 0.8) =>
    new T.MeshStandardMaterial({ map: canvas(w, h, draw), roughness: gloss });
  const timber = material(384, 256, (c) => {
    for (let x = 0; x < 384; x += 16) {
      const l = 32 + rng() * 13;
      c.fillStyle = 'hsl(24,38%,' + l + '%)';
      c.fillRect(x, 0, 16, 256);
      c.fillStyle = '#261810';
      c.fillRect(x, 0, 1.7, 256);
      for (let n = 0; n < 40; n++) {
        c.fillStyle = rng() < 0.65 ? '#25120320' : '#ffdda323';
        c.fillRect(x + 2 + rng() * 13, rng() * 256, 0.7, 58);
      }
    }
  });
  const windows = Array.from({ length: 3 }, (_, i) => {
    const glass = material(
      512,
      256,
      (c) => {
        const grad = c.createLinearGradient(0, 0, 0, 256);
        grad.addColorStop(0, '#20292f');
        grad.addColorStop(0.41, '#71828b');
        grad.addColorStop(0.92, '#293944');
        c.fillStyle = grad;
        c.fillRect(0, 0, 512, 256);
        // Curtain pleats, pendant lights, blinds and a reflected skyline.
        for (let x = 0; x < 512; x += 8) {
          if (x > 66 + 36 * i && x < 445 - i * 22) continue;
          c.fillStyle = x % 16 ? '#c5b8a9b0' : '#ded9c796';
          c.fillRect(x, 4, 8, 245);
        }
        c.fillStyle = '#1f34435d';
        for (let x = 0; x < 512; x += 30) c.fillRect(x, 155 + rng() * 55, 31, 106);
        c.fillStyle = '#202327';
        c.fillRect(269, 0, 2, 93);
        c.fillStyle = '#ffd594';
        c.beginPath();
        c.arc(270, 97, 25, PI, 2 * PI);
        c.fill();
        for (let x = 0; x < 512; x += 128) {
          for (let y = 0; y < 18 + ((x / 128 + i) % 3) * 21; y += 6) {
            c.fillStyle = '#e0d8c86a';
            c.fillRect(x, y, 128, 4);
          }
          c.fillStyle = '#171e24';
          c.fillRect(x, 0, 6, 256);
        }
      },
      0.18,
    );
    glass.metalness = 0.24;
    glass.emissiveMap = glass.map;
    glass.emissive.set(0xffad63);
    return homeWindow(glass, { canvas, n: i });
  });
  const light = new T.MeshBasicMaterial({ color: 0xffe5aa });
  const pane = new T.MeshStandardMaterial({
    color: 0x91c7da,
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const balconyGlass = pane.clone();
  balconyGlass.emissive.set(0xffab60);
  const curtain = new T.MeshStandardMaterial({ color: trim, emissive: 0xffaa64 });
  const solar = new T.MeshStandardMaterial({ color: 0x1c2c4a, roughness: 0.25, metalness: 0.3 });
  const lots = new Map();
  const sliders = [];
  const shifted = new T.Matrix4();
  // One shared hip roof mesh. The lower skirt overhangs the masonry.
  const wheel = new T.CylinderGeometry(0.5, 0.5, 1, 12).rotateX(PI / 2);
  const roofShape = hipRoof();
  const water = new T.MeshStandardMaterial({ color: 0x28b8c3, roughness: 0.1, metalness: 0.15 });
  function apartments({ w, d, h, floors }, box, look, own, color) {
    const front = d / 2, accent = [0x2f5d62, 0x9c4a34, 0x3f5476, 0xc98a2e, 0x5b6b45][own % 7 % 5], storey = 3.15;
    const level = (i) => i * storey;
    // A balcony on the street side, `side` 1, or on the garden side, -1
    const balcony = (u, i, wide, out, rail, side = 1) => {
      const y = level(i), v = side * front;
      box(trim, u, y + 0.05, v + (side * out) / 2, wide, 0.2, out);
      box(rail, u, y + 0.62, v + side * (out - 0.04), wide, 0.94, 0.07);
      for (const k of [-1, 1]) box(rail, u + (k * wide) / 2, y + 0.62, v + (side * out) / 2, 0.06, 0.94, out);
      box(metal, u, y + 1.12, v + side * (out - 0.04), wide + 0.06, 0.07, 0.1);
    };
    if (look === 0) {
      // Long balconies, a stair tower and a raised parapet
      box(stucco(accent), w / 2 - 1.5, (h + 1.5) / 2, -front + 1.2, 3.2, h + 1.5, 2.9);
      for (const v of [-1, 1]) box(stucco(color), 0, h + 0.42, v * (front + 0.2), w + 0.6, 0.85, 0.24);
      for (let i = 1; i < floors; i++) balcony(-w * 0.2, i, w * 0.42, 1.2, color, -1);
    } else if (look === 1) {
      // Shutters, a stone ground floor and little iron balconies
      box(concrete, 0, storey / 2, 0, w + 0.12, storey, d + 0.12);
      for (let i = 0; i < floors; i++)
        for (const s of [-1, 1]) {
          box(windows[(i + 1) % 3], w * 0.255 * s, level(i) + 1.68, 0, w * 0.2, 1.7, d + 0.2);
          for (const k of [-1, 1]) for (const v of [-1, 1]) box(accent, s * w * 0.255 + k * w * 0.135, level(i) + 1.68, v * (front + 0.1), w * 0.06, 1.8, 0.08);
          if (i) balcony(s * w * 0.255, i, w * 0.3, 0.8, metal);
        }
    } else if (look === 2) {
      // Timber between the windows, glass balconies and a roof terrace
      for (const v of [-1, 1]) box(timber, 0, h / 2 + storey / 2, v * (front + 0.04), w * 0.14, h - storey, 0.12);
      for (let i = 1; i < floors; i++) for (const s of [-1, 1]) balcony(s * w * 0.27, i, w * 0.4, 1.7, pane, i % 2 ? 1 : s);
      for (const s of [-1, 1]) {
        for (const v of [-1, 1]) box(timber, w * 0.22 + s * w * 0.17, h + 1.35, v * d * 0.3, 0.16, 2.6, 0.16);
        box(timber, w * 0.22 + s * w * 0.17, h + 2.62, 0, 0.18, 0.18, d * 0.72);
      }
      for (let n = 0; n < 8; n++) box(timber, w * (0.05 + n * 0.0486), h + 2.78, 0, 0.09, 0.14, d * 0.78);
      box(pane, 0, h + 0.62, front + 0.2, w, 1, 0.05);
    } else if (look === 3) {
      // Bands of two colours, solid corners and a water tank
      for (let i = 1; i <= floors; i++) box(trim, 0, level(i) - 0.02, 0, w + 0.24, 0.3, d + 0.24);
      for (const s of [-1, 1]) for (const v of [-1, 1]) box(stucco(trim), s * (w / 2 - 0.35), h / 2, v * (front - 0.35), 0.86, h, 0.86);
      box(stucco(accent), 0, h / 2 + 0.7, front + 0.02, w * 0.16, h + 1.4, 0.2);
      for (let i = 1; i < floors; i++) box(windows[i % 3], 0, level(i) + 1.6, front + 0.07, w * 0.1, 2, 0.14);
      for (const v of [-0.7, 0.7]) box(metal, w * 0.28, h + 0.6, v, 2.4, 0.9, 0.14);
      box(0x8fb0c4, w * 0.28, h + 1.9, 0, 2.3, 2.3, 1.9, wheel);
    } else {
      // Coloured balconies that change sides, between tall fins
      for (const k of [-1, 1]) for (const v of [-1, 1]) box(trim, k * (w / 2 + 0.02), h / 2 + 0.3, v * (front - 0.2), 0.3, h + 0.7, 1.1);
      for (let i = 1; i < floors; i++)
        for (const v of [-1, 1]) {
          const s = (i % 2 ? 1 : -1) * v;
          balcony(s * w * 0.255, i, w * 0.42, 1.5, accent, v);
          balcony(-s * w * 0.255, i, w * 0.26, 0.7, metal, v);
        }
      box(solar, w * 0.2, h + 0.6, 0, w * 0.4, 0.08, d * 0.5);
    }
  }
  function neighborhood(b) {
    const { x, z, w, d, h, kind, floors, style, facing, walk } = b;
    const villa = kind === 'villa',
      flat = kind === 'flats',
      van = kind === 'trailer';
    const base =
      Math.max(...[-1, 1].flatMap((i) => [-1, 1].map((j) => height(x + (i * w) / 2, z + (j * d) / 2)))) +
      (van ? 0.52 : 0.18);
    const box = (m, u, y, v, W, H, D, geo = cube) => add(m, x + u, base + y, z + facing * v, W, H, D, geo);
    // Five kinds of small apartment blocks, whatever their neighbours are.
    const own = flat ? Math.floor(Math.abs(x * 7.3 + z * 3.1)) : 0, look = flat ? own % 5 : -1;
    const color = flat
      ? [0xe2d7c6, 0xc98a6b, 0xa9bcb2, 0xd9b96f, 0xb9c4cb, 0xb86f55, 0xe8e2d6][Math.floor(own / 5) % 7]
      : [0xe2d7c6, 0xd1b5a4, 0xabbab3, 0xc5ac7e, 0xbcb9b0][style];
    const tile = [0x874a36, 0x464950, 0x535e66, 0x904f3a, 0x695249][style];
    const front = d / 2;
    if (!van) box(concrete, 0, -1, 0, w + 0.16, 2, d + 0.16);
    else {
      box(metal, 0, -0.14, 0, w - 0.2, 0.29, d - 0.18);
      for (const side of [-1, 1])
        for (const offset of [-0.6, 0.6])
          box(metal, offset, -0.26, side * (front - 0.18), 0.88, 0.87, 0.42, wheel);
    }
    box(van ? trim : stucco(villa ? trim : color), 0, h / 2, 0, w, h, d);
    box(van ? trim : metal, 0, h, 0, w + 0.65, 0.22, d + 0.65);
    if ((!villa && !van && !flat) || look === 1) box(roofing(tile), 0, h + 0.86, 0, w + 1.12, 1.78, d + 1.12, roofShape);
    if (van) box(color, 0, 0.42, 0, w + 0.04, 0.47, d + 0.04);
    if ((flat && look !== 1) || villa) box(metal, -w * 0.24, h + 0.52, 0, w * 0.22, 1, d * 0.27);
    if (flat) apartments(b, box, look, own, color);
    for (let i = 0; i < floors; i++) {
      const mid = i * 3.15 + 1.68;
      for (const side of [-1, 1]) {
        const span = villa ? 0.35 : flat ? 0.37 : 0.222;
        box(windows[(i + style) % 3], w * 0.255 * side, mid, 0, w * span, villa ? 2.43 : 1.54, d + 0.09);
      }
      box(windows[(style + 1) % 3], 0, mid, 0, w + 0.09, 1.39, d * 0.28);
      if (i > 0 && (villa || look === 0)) {
        box(trim, 0, mid - 1.63, front + 0.7, w + 0.7, 0.21, 1.84);
        box(metal, 0, mid - 0.66, front + 1.53, w, 0.09, 0.11);
        box(villa ? pane : color, 0, mid - 1.1, front + 1.53, w, 0.85, 0.08);
      }
    }
    box(timber, 0, 1.22, front + 0.06, villa ? 2.8 : 1.42, 2.44, 0.15);
    box(metal, 0, 2.63, front + 0.52, villa ? 5 : 2.43, 0.16, 1.37);
    if (villa) {
      box(timber, w * 0.36, h / 2, front + 0.15, 1.54, h, 0.35);
      box(concrete, -w * 0.33, 1.58, front + 0.18, w * 0.29, 3.16, 0.4);
      box(metal, -w * 0.33, 1.36, front + 0.4, w * 0.25, 2.72, 0.05);
      // An overhanging terrace and timber sun screens on the garden side.
      box(trim, 0, 3.17, -front - 1.2, w * 0.92, 0.2, 2.6);
      for (let i = -3; i <= 3; i++) box(timber, i * w * 0.14, 1.51, -front - 2.29, 0.17, 3.16, 0.19);
      box(concrete, 0, -0.25, -front - 1.22, w * 0.92, 0.56, 2.66);
      for (const side of [-1, 1])
        for (let n = 0; n < 5; n++) box(timber, side * (w / 2 + 0.09), 3.21, -2 + n * 0.6, 0.36, 5.75, 0.12);
      for (let i = 0; i < 6; i++)
        box(trim, -w * 0.33, 0.26 + i * 0.45, front + 0.441, w * 0.25, 0.036, 0.022);
    }
    if (b.pool) {
      const y =
        Math.max(...[-8, 8].flatMap((dx) => [-5, 5].map((dz) => height(x + dx, b.pool.z + dz)))) - base;
      box(trim, 0, y - 0.8, -21, 16, 1.83, 10);
      box(water, 0, y + 0.13, -21, 14, 0.09, 8);
      entries.push(b.pool);
      for (const side of [-1, 1]) {
        box(timber, side * 9, y + 0.21, -21, 1.1, 0.22, 2.55);
        box(trim, side * 9, y + 0.37, -21, 1.05, 0.11, 2.42);
        box(trim, side * 9, y + 0.53, -21.89, 1.05, 0.28, 0.54);
      }
    }
    entries.push(walk);
    const key = Math.floor(x / 100) + ',' + Math.floor(z / 100);
    if (!lots.has(key)) lots.set(key, []);
    lots.get(key).push(() => {
      // Short segments follow the grade and stop at a public lane.
      const slabs = Math.ceil(walk.d / 2.5);
      for (let i = 0; i < slabs; i++) {
        const len = walk.d / slabs,
          start = z + facing * (front + i * len),
          end = start + facing * len;
        if (onLocalStreet(x, (start + end) / 2, 5.6)) break;
        const lo = height(x, start),
          hi = height(x, end);
        const slope = new T.Quaternion().setFromAxisAngle(
          new T.Vector3(1, 0, 0),
          -Math.atan((hi - lo) / (end - start)),
        );
        add(
          pavement,
          x,
          (lo + hi) / 2 - 0.07,
          (start + end) / 2,
          walk.w,
          0.17,
          Math.hypot(len, hi - lo) - 0.025,
          cube,
          slope,
          'flat',
        );
      }
      box(concrete, 0, -0.24, front + 0.89, 2.6, 0.56, 1.8);
      box(light, 0.49, 2.13, front + 0.15, 0.1, 0.17, 0.08);
      if (kind === 'town' || villa)
        for (const side of [-1, 1]) {
          const X = x + side * w * 0.27,
            Z = z + facing * (front + 4);
          if (onLocalStreet(X, Z, 7)) continue;
          const y = height(X, Z);
          add(concrete, X, y + 0.15, Z, w * 0.38, 0.47, 1.27);
          for (let j = -2; j <= 2; j++)
            spray(X + j * w * 0.07, y + 0.7, Z, w * 0.13, 1.6, j === -1 ? 2 : 1, 4);
        }
    });
  }
  function build(b) {
    const { x, z, w, d } = b;
    const style = (Math.abs(x) + Math.abs(z)) % 3;
    const wall = stucco([trim, 0xa5a39b, 0xe5d6bf][style]);
    const box = (m, X, y, Z, W, H, D, angle = 0) => add(m, x + X, b.y + y, z + Z, W, H, D, cube, angle);
    const { offset: upper, upperWalls, doors, glazing, planters, slab, flooring } = housePlan(b);
    const part = (shape, m, base, top) =>
      box(m, shape.x, (base + top) / 2, shape.z, shape.w, top - base, shape.d);
    // Hollow shell. Keep the balcony and eaves, cut the stairwell through
    // the upper slab, and leave the same opening in every facade layer.
    box(concrete, 0, 0, 0, w + 0.14, groundLevel * 2, d + 0.14);
    // Living room and bedroom windows retain a solid sill for movement
    // but have clear glazing, so the actual street is visible from inside.
    function windowWall(shape, base, top, { at: mid, y, w: width, h }, side = 0) {
      const axis = side ? 'z' : 'x',
        size = side ? 'd' : 'w',
        centre = shape[axis];
      const section = (start, end, lo, hi) =>
        part({ ...shape, [axis]: (start + end) / 2, [size]: end - start }, wall, lo, hi);
      const a = mid - width / 2,
        b = mid + width / 2;
      section(centre - shape[size] / 2, a, base, top);
      section(b, centre + shape[size] / 2, base, top);
      section(a, b, base, y - h / 2);
      section(a, b, y + h / 2, top);
      const panel = (m, u, v, depth, w, H, d) =>
        side ? box(m, shape.x + side * depth, v, u, d, H, w) : box(m, u, v, shape.z + depth, w, H, d);
      panel(pane, mid, y, 0, width, h, 0.045);
      for (let i = 0; i <= 4; i++) panel(metal, a + (i * width) / 4, y, 0, 0.078, h, 0.22);
      for (const s of [-1, 1]) {
        panel(metal, mid, y + (s * h) / 2, 0, width + 0.13, 0.11, 0.24);
        for (let j = 0; j < 6; j++)
          panel(
            trim,
            mid + s * (width / 2 + 0.15 - j * 0.112),
            y - 0.04,
            shape.z < -6 ? 0.22 : -0.22,
            0.123,
            h + 0.51,
            0.07 + (j % 2) * 0.08,
          );
      }
      panel(oakSill, mid, y - h / 2 - 0.09, 0, width + 0.22, 0.12, 0.45);
    }
    const oakSill = 0x926340;
    for (const shape of groundWalls) {
      if (shape.z > 6 && shape.x < 0) windowWall(shape, groundLevel, 3.4, groundPanes.front);
      else if (shape.d > 13 && shape.x < 0) windowWall(shape, groundLevel, 3.4, groundPanes.left, -1);
      else if (shape.d > 13) windowWall(shape, groundLevel, 3.4, groundPanes.right, 1);
      else part(shape, wall, groundLevel, 3.4);
    }
    for (const shape of slab) part(shape, trim, 3.38, upperLevel);
    for (const shape of upperWalls) {
      if (shape.d > 12) windowWall(shape, upperLevel, 6.76, upperPanes.side, Math.sign(shape.x));
      else if (shape.z < -6) {
        for (const s of [-1, 1]) {
          const x = upper + (s * shape.w) / 4, { rear } = upperPanes;
          windowWall({ ...shape, x, w: shape.w / 2 }, upperLevel, 6.76, { ...rear, at: upper + s * rear.at });
        }
      } else part(shape, stucco(trim), upperLevel, 6.76);
    }
    for (const shape of flooring) part(shape, floorboards, upperLevel, upperLevel + 0.009);
    part(stairBack, trim, groundLevel, upperLevel);
    // The same opening is visible from inside and outside. The two middle
    // panes run on a separate track behind the fixed panes at the ends.
    const cladding = style === 1 ? timber : wall;
    let start = upper - 7.15;
    for (const d of glazing) {
      const end = d.x - d.w;
      box(cladding, (start + end) / 2, 5.24, facadeZ, end - start, 3.04, 0.24);
      start = d.x + d.w;
    }
    const end = upper + 7.15;
    box(cladding, (start + end) / 2, 5.24, facadeZ, end - start, 3.04, 0.24);
    for (const door of doors) {
      const { x: u, z: v, w, base, height: h, slide } = door;
      const y = base + h / 2,
        top = base === upperLevel ? 6.76 : 3.4;
      const slider = { lot: b.lot, bit: door.bit, parts: [], progress: 0 };
      sliders.push(slider);
      // Keep moving parts in the city's instanced material batches.
      function moving(travel, ...args) {
        const matrix = box(...args);
        matrix.slider = slider;
        matrix.travel = travel;
      }
      const span = slide ? w : w * 2;
      box(slide ? wall : cladding, u, (base + h + top) / 2, v, span, top - base - h, slide ? 0.18 : 0.24);
      box(metal, u, base + h, v, span + 0.12, 0.1, 0.26);
      for (const s of [-1, 1]) box(metal, u + (s * span) / 2, y, v, 0.09, h, 0.25);
      if (slide) {
        const travel = slide * w;
        moving(travel, timber, u, y, v, w, h, 0.1);
        // Inlaid brass pull and dark stile on both faces of the pocket door.
        moving(travel, metal, u - slide * (w / 2 - 0.22), y, v, 0.19, h, 0.108);
        moving(travel, 0xdba864, u - slide * (w / 2 - 0.22), base + 1.14, v, 0.057, 0.56, 0.15);
        continue;
      }
      box(metal, u, base + 0.016, v, span, 0.034, 0.22);
      for (const s of [-1, 1]) {
        const travel = (s * w) / 2;
        box(balconyGlass, u + travel * 1.5, y, v + 0.052, w / 2, h, 0.035);
        box(metal, u + travel, y, v + 0.052, 0.067, h, 0.083);
        moving(travel, balconyGlass, u + travel / 2, y, v - 0.05, w / 2, h, 0.035);
        for (const edge of [0, 1])
          moving(travel, metal, u + travel * edge + s * 0.024, y, v - 0.05, 0.055, h, 0.075);
        moving(travel, 0xdba864, u + s * 0.092, base + 1.12, v - 0.05, 0.052, 0.51, 0.12);
        for (let j = 0; j < 7; j++)
          box(
            curtain,
            u + s * (w + 0.1 - j * 0.108),
            y + 0.12,
            v - 0.25,
            0.117,
            h + 0.15,
            0.08 + (j % 2) * 0.08,
          );
      }
    }
    box(floorboards, upper, upperLevel + 0.004, 7.2, 14.4, 0.01, 2.67);
    for (let i = 0; i < stair.steps; i++) {
      const top = groundLevel + ((upperLevel - groundLevel) * (i + 1)) / stair.steps;
      box(timber, stepX(i), (groundLevel + top) / 2, stair.z, tread, top - groundLevel, 2 * stair.half);
    }
    box(metal, upper, 6.91, -0.56, 15.13, 0.28, d - 0.24);
    box(trim, upper, 6.72, -0.56, 15, 0.16, d - 0.32);
    box(timber, 2.1, 1.74, 7.09, 1.8, 3.28, 0.26);
    box(timber, 6.5, 1.74, 7.09, 3, 3.28, 0.26);
    box(timber, 4, 3.1, 7.09, 2, 0.56, 0.26);
    for (const side of [-1, 1]) box(metal, 4 + side, 1.47, 7.18, 0.12, 2.76, 0.25);
    box(metal, 4, 2.82, 7.18, 2.12, 0.12, 0.25);
    box(metal, 0, 3.42, 8.79, 17.69, 0.095, 0.12);
    box(timber, 0, 3.34, 7.86, 16.91, 0.104, 1.8);
    // A clear drive-through opening accommodates a parked car and a person.
    box(metal, 13, 3.12, 0, 7.4, 0.29, 10.8);
    box(timber, 13, 2.91, 0, 7.1, 0.15, 10.5);
    for (const s of [-1, 1])
      for (const f of [-1, 1]) box(metal, 13 + s * 3.2, 1.46, 4.7 * f, 0.24, 2.94, 0.24);
    box(pavement, 13, -0.11, 7, 7.19, 0.267, 25);
    entries.push({ x: x + 13, z: z + 7, w: 7.2, d: 25 }, { x: x + 4, z: z + 13.5, w: 2.4, d: 13 });
    box(pavement, 4, -0.093, 13.5, 2.32, 0.24, 13);
    box(light, 13, 2.82, 0.93, 2.65, 0.07, 0.17);
    for (const s of [-1, 1]) {
      box(metal, 4 + s * 1.61, 2.15, 7.27, 0.25, 0.61, 0.21);
      box(light, 4 + s * 1.61, 2.15, 7.39, 0.17, 0.32, 0.064);
    }
    const key = Math.floor(x / 100) + ',' + Math.floor(z / 100);
    if (!lots.has(key)) lots.set(key, []);
    lots.get(key).push(() => {
      const r = random(x * 807 + z * 41);
      box(concrete, 4, 0.072, 8.03, 2.85, 0.156, 1.46);
      for (let i = 0; i < 9; i++) box(metal, 6.09 + i * 0.214, 1.78, 7.37, 0.062, 3.22, 0.25);
      box(metal, upper, 4.68, balconyFront, 14.6, 0.071, 0.078);
      box(metal, upper, 3.89, balconyFront, 14.6, 0.067, 0.075);
      for (let i = -18; i <= 18; i++) box(metal, upper + i * 0.4, 4.19, balconyFront, 0.045, 1, 0.046);
      for (const pot of planters) {
        part(pot, timber, upperLevel, 4.25);
        for (let k = -1; k <= 1; k++)
          spray(x + pot.x + k * 0.6, b.y + 4.48, z + pot.z, 1.4, 1.28, k === 0 ? 2 : 0, 4, r);
      }
      for (const s of [-1, 1]) {
        box(metal, upper + s * 7.2, 4.68, 7.22, 0.078, 0.071, 2.56);
        for (let i = 0; i < 6; i++) box(metal, upper + s * 7.2, 4.19, 6.08 + i * 0.4, 0.046, 1, 0.045);
        for (let k = 0; k < 4; k++) box(metal, 13 + s * 3.2, 2.12 + k * 0.2, 0, 0.1, 0.118, 9.41);
      }
      // Raised flower bed set behind the public footway.
      box(concrete, -3.04, 0.22, 9.06, 9.45, 0.52, 1.58);
      box(0x594733, -3.04, 0.49, 9.06, 9.16, 0.047, 1.3);
      for (let i = 0; i < 9; i++) {
        spray(x - 7.1 + i, b.y + 0.86, z + 9.08, 2.26, 1.38, i % 2, 5, r);
        if (i % 3 === style) spray(x - 7.1 + i, b.y + 1.14, z + 9.1, 1.75, 0.55, 2, 4, r);
      }
      // Garden porch and a private hedge leave the garage accessible.
      box(timber, 0, 0.087, -8.49, 14.9, 0.24, 3.07);
      box(metal, 0, 2.94, -8.49, 15, 0.14, 3.07);
      for (const s of [-1, 1]) box(metal, 7.31 * s, 1.5, -9.9, 0.14, 3, 0.14);
      for (const o of yard(x, z)) {
        const grow = () => tree(o.x, o.z, b.y, o.k, o.flower, false, r);
        if (o.kind === 'tree') snaps(o) ? breakable(o, grow) : grow();
        else
          breakable(o, () => {
            box(timber, o.x - x, 0.57, -18, 2, 1.24, 0.18);
            spray(o.x, b.y + 0.93, z - 17.62, 3.2, 1.94, 1, 4, r);
          });
      }
    });
  }
  return {
    build,
    neighborhood,
    detail(i, j) {
      for (const render of lots.get(i + ',' + j) || []) render();
    },
    update(day, open, delta) {
      for (const slider of sliders) {
        const target = open?.[slider.lot] & slider.bit ? 1 : 0;
        if (slider.progress === target) continue;
        const step = delta * 4;
        slider.progress = target ? Math.min(1, slider.progress + step) : Math.max(0, slider.progress - step);
        const t = slider.progress ** 2 * (3 - 2 * slider.progress);
        for (const { mesh, index, original, travel } of slider.parts) {
          shifted.copy(original);
          shifted.elements[12] += t * travel;
          mesh.setMatrixAt(index, shifted);
          mesh.instanceMatrix.needsUpdate = true;
        }
      }
      balconyGlass.emissiveIntensity = 0.28 * (1 - day);
      curtain.emissiveIntensity = 0.44 * (1 - day);
      windows.forEach((m, i) => (m.emissiveIntensity = 0.022 + (1 - day) * [0.25, 1.6, 1.13][i]));
    },
  };
}
