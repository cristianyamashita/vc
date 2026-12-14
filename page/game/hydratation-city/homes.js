import {
  groundLevel,
  upperLevel,
  groundWalls,
  housePlan,
  stair,
  stairSides,
  stairBack,
} from './house-plan.js';
import { yard } from './roadside.js';
import * as T from 'three';
import { random, PI } from './world.js';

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
    return glass;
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
  const lots = new Map();
  function build(b) {
    const { x, z, w, d } = b;
    const style = (Math.abs(x) + Math.abs(z)) % 3;
    const wall = [trim, 0xa5a39b, 0xe5d6bf][style];
    const box = (m, X, y, Z, W, H, D, angle = 0) => add(m, x + X, b.y + y, z + Z, W, H, D, cube, angle);
    const { offset: upper, upperWalls, slab } = housePlan(b);
    const part = (shape, m, base, top) =>
      box(m, shape.x, (base + top) / 2, shape.z, shape.w, top - base, shape.d);
    // Hollow shell. Keep the balcony and eaves, cut the stairwell through
    // the upper slab, and leave the same opening in every facade layer.
    box(concrete, 0, 0, 0, w + 0.14, groundLevel * 2, d + 0.14);
    // Living room and bedroom windows retain a solid sill for movement
    // but have clear glazing, so the actual street is visible from inside.
    function windowWall(shape, base, top, mid, width, y, h, side = 0) {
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
            -0.22,
            0.123,
            h + 0.51,
            0.07 + (j % 2) * 0.08,
          );
      }
      panel(oakSill, mid, y - h / 2 - 0.09, 0, width + 0.22, 0.12, 0.45);
    }
    const oakSill = 0x926340;
    for (const shape of groundWalls) {
      if (shape.z > 6 && shape.x < 0) windowWall(shape, groundLevel, 3.4, -3.34, 7.78, 1.71, 2.12);
      else part(shape, wall, groundLevel, 3.4);
    }
    for (const shape of slab) part(shape, trim, 3.38, upperLevel);
    for (const shape of upperWalls) {
      if (shape.d > 12) windowWall(shape, upperLevel, 6.76, 0.72, 3.66, 5.23, 1.81, Math.sign(shape.x));
      else part(shape, style === 1 && shape.z > 5.6 ? timber : trim, upperLevel, 6.76);
    }
    box(floorboards, upper, upperLevel + 0.004, -4.65, 13.89, 0.01, 4.3);
    for (const side of [-1, 1]) {
      const width = 5.74 + side * upper;
      box(floorboards, side * (1.2 + width / 2), upperLevel + 0.004, 1.61, width, 0.01, 8.22);
    }
    for (const shape of stairSides) part(shape, trim, groundLevel, upperLevel);
    part(stairBack, trim, groundLevel, upperLevel);
    box(wall, 4, 3.11, 6.88, 2, 0.58, 0.24);
    box(trim, 5.25, 2.93, -2.29, 1.7, 0.92, 0.18);
    for (const side of [-1, 1]) box(trim, side * 2.765, 6.46, -2.41, 1.77, 0.52, 0.18);
    const tread = (stair.foot - stair.top) / stair.steps;
    for (let i = 0; i < stair.steps; i++) {
      const top = groundLevel + ((upperLevel - groundLevel) * (i + 1)) / stair.steps;
      box(
        timber,
        0,
        (groundLevel + top) / 2,
        stair.foot - (i + 0.5) * tread,
        2 * stair.half,
        top - groundLevel,
        tread,
      );
    }
    box(metal, upper, 6.91, -0.56, 15.13, 0.28, d - 0.24);
    box(trim, upper, 6.72, -0.56, 15, 0.16, d - 0.32);
    const bay = (u, y, v, width, h, rot, id) => {
      box(metal, u, y, v, width + 0.26, h + 0.25, 0.18, rot);
      box(windows[id], u + Math.sin(rot) * 0.105, y, v + Math.cos(rot) * 0.105, width, h, 0.064, rot);
      box(trim, u, y - h / 2 - 0.13, v, width + 0.4, 0.13, 0.46, rot);
    };
    box(timber, 2.1, 1.74, 7.09, 1.8, 3.28, 0.26);
    box(timber, 6.5, 1.74, 7.09, 3, 3.28, 0.26);
    box(timber, 4, 3.1, 7.09, 2, 0.56, 0.26);
    for (const side of [-1, 1]) box(metal, 4 + side, 1.47, 7.18, 0.12, 2.76, 0.25);
    box(metal, 4, 2.82, 7.18, 2.12, 0.12, 0.25);
    // Open door against the inside of the entrance hall.
    box(timber, 5.06, 1.48, 5.8, 0.1, 2.63, 1.86);
    for (const s of [-1, 1]) {
      bay(upper + s * 3.51, 5.06, 5.93, 5.2, 2.18, 0, s < 0 ? 1 : 2);
      bay(4.15 * s, 1.72, -7.03, 5.43, 2.2, PI, style);
      bay(upper + 3.52 * s, 5.11, -7.04, 4.87, 1.79, PI, 2);
      bay(8.52 * s, 1.75, -0.9, 5.14, 1.8, (s * PI) / 2, 0);
    }
    box(metal, 0, 3.42, 8.79, 17.69, 0.095, 0.12);
    box(timber, 0, 3.34, 7.86, 16.91, 0.104, 1.8);
    // A clear drive-through opening accommodates a parked car and a person.
    box(metal, 13, 3.12, 0, 7.4, 0.29, 10.8);
    box(timber, 13, 2.91, 0, 7.1, 0.15, 10.5);
    for (const s of [-1, 1])
      for (const f of [-1, 1]) box(metal, 13 + s * 3.2, 1.46, 4.7 * f, 0.24, 2.94, 0.24);
    box(pavement, 13, -0.11, 5, 7.19, 0.267, 21);
    entries.push({ x: x + 13, z: z + 5, w: 7.2, d: 21 }, { x: x + 4, z: z + 12, w: 2.4, d: 10 });
    box(pavement, 4, -0.093, 12, 2.32, 0.24, 10);
    box(light, 13, 2.82, 0.93, 2.65, 0.07, 0.17);
    for (const s of [-1, 1]) {
      box(metal, 4 + s * 1.61, 2.15, 7.27, 0.25, 0.61, 0.21);
      box(light, 4 + s * 1.61, 2.15, 7.39, 0.17, 0.32, 0.064);
    }
    const key = Math.floor(x / 100) + ',' + Math.floor(z / 100);
    if (!lots.has(key)) lots.set(key, []);
    lots.get(key).push(() => {
      const r = random(x * 807 + z * 41);
      box(0xb88a51, 4.98, 1.37, 5.06, 0.08, 0.55, 0.06);
      box(concrete, 4, 0.072, 8.03, 2.85, 0.156, 1.46);
      for (let i = 0; i < 9; i++) box(metal, 6.09 + i * 0.214, 1.78, 7.37, 0.062, 3.22, 0.25);
      box(metal, upper, 4.68, 8.48, 14.6, 0.071, 0.078);
      box(metal, upper, 3.89, 8.48, 14.6, 0.067, 0.075);
      for (let i = -18; i <= 18; i++) box(metal, upper + i * 0.4, 4.19, 8.48, 0.045, 1, 0.046);
      for (const s of [-1, 1]) {
        box(metal, upper + s * 7.2, 4.68, 7.22, 0.078, 0.071, 2.56);
        box(timber, upper + s * 5.72, 3.98, 7.74, 2.47, 0.54, 0.66);
        for (let k = -1; k <= 1; k++)
          spray(x + upper + s * 5.72 + k * 0.71, b.y + 4.48, z + 7.72, 1.65, 1.34, k === 0 ? 2 : 0, 4, r);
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
        if (o.kind === 'tree') tree(o.x, o.z, b.y, o.k, o.flower, false, r);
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
    detail(i, j) {
      for (const render of lots.get(i + ',' + j) || []) render();
    },
    update(day) {
      windows.forEach((m, i) => (m.emissiveIntensity = 0.022 + (1 - day) * [0.25, 1.6, 1.13][i]));
    },
  };
}
