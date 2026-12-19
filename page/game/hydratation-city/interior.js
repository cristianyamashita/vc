import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  groundLevel as low,
  upperLevel as high,
  lowerFurniture as downstairs,
  upperFurniture as upstairs,
  stair,
} from './house-plan.js';
import { random, PI } from './world.js';

// Only one furnished interior is in range at a time. Reuse the same batched
// meshes at each lot, leaving the structural walls and steps there permanently.
export function furnish({ add, canvas, cylinder, sphere }) {
  const round = new RoundedBoxGeometry(1, 1, 1, 2, 0.13);
  const oak = 0xa6744b,
    walnut = 0x5b3829,
    ink = 0x252c31,
    sage = 0x416861,
    sand = 0xe3cfab,
    linen = 0xfff4de,
    clay = 0xbd5f40,
    brass = 0xd6a450,
    blue = 0x416782,
    mint = 0x9ac6b9;
  const ceramic = new T.MeshStandardMaterial({ color: 0xfdfcf6, roughness: 0.19 });
  const steel = new T.MeshStandardMaterial({ color: 0x93a4af, metalness: 0.6, roughness: 0.27 });
  const light = new T.MeshBasicMaterial({ color: 0xffe6ac });
  const glass = new T.MeshStandardMaterial({
    color: 0x8cc4cc,
    transparent: true,
    opacity: 0.3,
    roughness: 0.12,
    depthWrite: false,
  });
  const rng = random(927);
  function surface(cols, rows, wood) {
    const map = canvas(1024, 1024, (c) => {
      c.fillStyle = wood ? '#543325' : '#e6e3d8';
      c.fillRect(0, 0, 1024, 1024);
      const W = 1024 / cols,
        H = 1024 / rows;
      for (let i = 0; i < cols; i++) {
        const shift = wood ? H * rng() : 0;
        for (let j = -1; j < rows; j++) {
          const x = i * W,
            z = j * H + shift;
          c.fillStyle = wood
            ? 'hsl(29, 37%, ' + (48 + 10 * rng()) + '%)'
            : 'hsl(171, 21%, ' + (48 + 12 * rng()) + '%)';
          c.fillRect(x, z, W - 1.8, H - 1.8);
          if (wood)
            for (let k = 0; k < 32; k++) {
              c.fillStyle = k % 2 ? '#3c24161a' : '#fff4d920';
              c.fillRect(x + rng() * W, z + rng() * H, 1, 48);
            }
        }
      }
    });
    return new T.MeshStandardMaterial({ map, roughness: wood ? 0.63 : 0.32 });
  }
  const floor = surface(46, 8, true),
    tile = surface(15, 14, false);
  const art = new T.MeshStandardMaterial({
    map: canvas(480, 384, (c) => {
      c.fillStyle = '#ede1c6';
      c.fillRect(0, 0, 480, 384);
      c.fillStyle = '#d9764b';
      c.beginPath();
      c.arc(316, 126, 75, 0, 2 * PI);
      c.fill();
      for (let i = 0; i < 3; i++) {
        c.fillStyle = ['#9aafa0', '#44736e', '#213b44'][i];
        c.beginPath();
        c.moveTo(0, 384);
        for (let x = 0; x <= 480; x++) c.lineTo(x, 189 + 65 * i + 41 * Math.sin(x / 85 + i * 3.4));
        c.lineTo(480, 384);
        c.fill();
      }
    }),
  });
  const ground = (m, x, y, z, w, h, d, g, rot) => add(m, x, y + low, z, w, h, d, g, rot);
  const upper = (m, x, y, z, w, h, d, g, rot) => add(m, x, y + high, z, w, h, d, g, rot);
  function picture(draw, x, y, z, a, w = 1.6) {
    draw(walnut, x, y, z, w + 0.12, w * 0.8 + 0.12, 0.09, undefined, a);
    draw(art, x + 0.053 * Math.sin(a), y, z + 0.053 * Math.cos(a), w, w * 0.8, 0.025, undefined, a);
  }
  function plant(draw, x, y, z, k) {
    draw(clay, x, y + 0.23 * k, z, 0.56 * k, 0.46 * k, 0.56 * k, cylinder);
    draw(walnut, x, y + 0.47 * k, z, 0.51 * k, 0.04 * k, 0.51 * k, cylinder);
    for (let j = 0; j < 11; j++) {
      const a = j * 2.4,
        r = (0.08 + 0.024 * j) * k;
      const tilt = new T.Quaternion().setFromEuler(new T.Euler(0, a, 0.14 + j * 0.108, 'YXZ'));
      draw(
        [0x30604a, 0x588253, 0x719c51][j % 3],
        x - r * Math.cos(a),
        y + (0.96 - j * 0.028) * k,
        z + r * Math.sin(a),
        0.18 * k,
        k,
        0.34 * k,
        sphere,
        tilt,
      );
    }
  }
  function rug(draw, x, z, w, d, color) {
    draw(color, x, 0.024, z, w, 0.024, d);
    for (const side of [-1, 1]) {
      draw(sand, x + side * (w / 2 - 0.16), 0.04, z, 0.045, 0.008, d - 0.26);
      draw(sand, x, 0.04, z + side * (d / 2 - 0.16), w - 0.26, 0.008, 0.045);
    }
  }
  function pendant(draw, x, z, y) {
    draw(ink, x, (3 + y) / 2, z, 0.029, 3 - y, 0.029, cylinder);
    draw(brass, x, y, z, 0.68, 0.18, 0.68, cylinder);
    draw(light, x, y - 0.1, z, 0.61, 0.07, 0.61, cylinder);
  }
  function books(draw, x, y, z) {
    for (let i = 0; i < 6; i++) {
      const h = 0.26 + rng() * 0.16;
      draw([clay, mint, linen, blue][i % 4], x + i * 0.082, y + h / 2, z, 0.076, h, 0.23);
    }
  }
  ground(floor, 0, 0.004, 0, 16.6, 0.01, 13.6);
  // Oak treads, dark nosings and a continuous brass handrail.
  const run = (stair.foot - stair.top) / stair.steps,
    rise = (high - low) / stair.steps;
  for (let i = 0; i < stair.steps; i++) {
    const z = stair.foot - (i + 0.5) * run;
    ground(oak, 0, (i + 1) * rise, z, 2.19, 0.022, run);
    ground(walnut, 0, (i + 1) * rise - 0.014, z + run / 2, 2.19, 0.053, 0.033);
  }
  for (const s of [-1, 1]) {
    const rot = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.atan2(rise, run));
    ground(brass, s, 1 + (high - low) / 2, 0.8, 0.062, 0.063, Math.hypot(high - low, 6.6), undefined, rot);
  }
  picture(upper, 0, 1.62, -6.69, 0, 2.25);
  pendant(upper, 0, -4.9, 2.55);
  pendant(ground, 3.55, 2.6, 2.74);
  // Entry console along the stair wall, clear of the path to the bathroom.
  const table = downstairs.hallTable;
  ground(oak, table.x, 0.69, table.z, table.w, 0.43, table.d, round);
  for (const s of [-1, 1]) {
    ground(walnut, table.x, 0.25, table.z + s * 1.04, 0.49, 0.5, 0.1);
    ground(walnut, table.x + 0.31, 0.68, table.z + s * 0.58, 0.038, 0.32, 1.13);
    ground(brass, table.x + 0.34, 0.72, table.z + s * 0.58, 0.06, 0.04, 0.29);
  }
  picture(ground, 1.34, 1.99, table.z, PI / 2, 1.68);
  plant(ground, table.x, 0.91, table.z - 0.81, 0.68);
  ground(ceramic, table.x, 0.95, table.z + 0.6, 0.42, 0.1, 0.42, sphere);
  rug(ground, 4.2, 1.57, 2.4, 5.85, sage);
  // Living room
  const { sofa, coffee, console: media, kitchen, fridge, island, shower, toilet, vanity } = downstairs;
  rug(ground, -4.55, 2.46, 4.8, 4.95, 0x8c493b);
  ground(sage, sofa.x, 0.31, sofa.z, sofa.w, 0.46, sofa.d, round);
  ground(sage, sofa.x + 0.44, 0.78, sofa.z, 0.29, 0.82, sofa.d, round);
  for (let j = -1; j <= 1; j++) {
    ground(mint, sofa.x - 0.08, 0.55, sofa.z + j * 1.1, 0.95, 0.22, 1.08, round);
    ground(sage, sofa.x + 0.27, 0.89, sofa.z + j * 1.1, 0.32, 0.68, 1.06, round);
    if (j) {
      ground(sage, sofa.x, 0.63, sofa.z + j * 1.76, 1.13, 0.55, 0.25, round);
      ground(j < 0 ? sand : clay, sofa.x - 0.02, 0.91, sofa.z + j * 1.26, 0.29, 0.64, 0.66, round, j * 0.29);
    }
  }
  ground(walnut, coffee.x, 0.27, coffee.z, 0.89, 0.4, 1.85, round);
  ground(oak, coffee.x, 0.52, coffee.z, coffee.w, 0.13, coffee.d, round);
  plant(ground, coffee.x, 0.58, coffee.z + 0.45, 0.39);
  ground(blue, coffee.x, 0.61, coffee.z - 0.36, 0.51, 0.055, 0.36, undefined, 0.23);
  ground(oak, media.x, 0.37, media.z, media.w, 0.6, media.d);
  ground(ink, -8.13, 1.58, media.z, 0.14, 1.63, 2.98);
  ground(0x172537, -8.05, 1.58, media.z, 0.035, 1.5, 2.84);
  plant(ground, -7.45, 0, 5.52, 1.31);
  pendant(ground, -4.85, 2.46, 2.5);
  // Kitchen, tiled backsplash and island
  ground(tile, kitchen.x, 1.43, -6.73, kitchen.w, 1.5, 0.04);
  for (let j = 0; j < 8; j++) {
    const x = kitchen.x + (j - 3.5) * 0.81;
    ground(sage, x, 0.47, kitchen.z, 0.796, 0.94, 0.85);
    ground(brass, x, 0.78, -5.87, 0.35, 0.035, 0.065);
    ground(oak, x, 2.29, -6.49, 0.796, 1.04, 0.52);
    ground(ink, x, 1.88, -6.21, 0.3, 0.025, 0.043);
  }
  ground(light, kitchen.x, 1.75, -6.39, kitchen.w, 0.038, 0.14);
  ground(linen, kitchen.x, 0.97, kitchen.z, kitchen.w, 0.115, 0.94);
  ground(steel, fridge.x, 1.15, fridge.z, fridge.w, 2.3, fridge.d, round);
  ground(ink, fridge.x, 1.6, -4.65, 0.98, 0.048, 0.03);
  ground(ink, fridge.x + 0.35, 1, -4.63, 0.04, 0.83, 0.064);
  ground(steel, -3.04, 1.037, -6.3, 1.21, 0.049, 0.64);
  ground(ink, -3.04, 1.068, -6.3, 1.05, 0.02, 0.52);
  ground(steel, -3.04, 1.29, -6.63, 0.052, 0.52, 0.052, cylinder);
  ground(steel, -3.04, 1.54, -6.46, 0.06, 0.06, 0.37);
  ground(ink, -5.75, 1.04, -6.28, 1.4, 0.036, 0.71);
  for (let i = 0; i < 4; i++)
    ground(steel, -6.05 + (i % 2) * 0.6, 1.07, -6.46 + Math.floor(i / 2) * 0.34, 0.3, 0.02, 0.3, cylinder);
  ground(walnut, island.x, 0.48, island.z, island.w, 0.96, island.d);
  ground(linen, island.x, 1, island.z, island.w + 0.14, 0.1, island.d + 0.14);
  for (const dx of [-0.92, 0.92]) pendant(ground, island.x + dx, island.z, 2.27);
  ground(ceramic, island.x, 1.13, island.z, 0.65, 0.17, 0.65, sphere);
  for (let j = 0; j < 5; j++)
    ground(
      j % 2 ? clay : brass,
      island.x + 0.19 * Math.cos(j * 1.26),
      1.25,
      island.z + 0.19 * Math.sin(j * 1.26),
      0.2,
      0.2,
      0.2,
      sphere,
    );
  // Bathroom
  ground(tile, 5.82, 0.015, -4.55, 4.89, 0.01, 4.37);
  ground(tile, 5.82, 1.5, -6.73, 4.88, 3, 0.04);
  ground(oak, vanity.x, 0.48, vanity.z, vanity.w, 0.84, vanity.d);
  ground(ceramic, vanity.x, 0.94, vanity.z, 0.84, 0.16, vanity.d, round);
  ground(steel, 3.44, 1.76, vanity.z, 0.065, 1.21, 1.9);
  ground(light, 3.46, 2.46, vanity.z, 0.13, 0.061, 1.9);
  ground(ceramic, toilet.x, 0.35, toilet.z, 0.74, 0.64, 1.02, sphere);
  ground(ceramic, toilet.x, 0.7, toilet.z - 0.35, 0.78, 0.86, 0.31, round);
  ground(ceramic, toilet.x, 0.62, toilet.z + 0.12, 0.72, 0.08, 0.8, cylinder);
  ground(ceramic, shower.x, 0.09, shower.z, shower.w, 0.16, shower.d);
  ground(glass, shower.x, 1.24, -4.69, shower.w, 2.4, 0.046);
  ground(glass, 6.37, 1.24, shower.z, 0.05, 2.4, shower.d);
  for (const x of [6.37, 8.18]) ground(steel, x, 1.24, -4.69, 0.05, 2.4, 0.053);
  ground(steel, 7.32, 1.52, -6.55, 0.06, 1.86, 0.06, cylinder);
  ground(steel, 7.32, 2.4, -6.28, 0.42, 0.069, 0.42, cylinder);
  pendant(ground, 5.55, -4, 2.72);
  // Distinct bedroom palettes, beds, work desks, shelving and wardrobes.
  for (const s of [-1, 1]) {
    const [bed, desk, closet, color] =
      s < 0
        ? [upstairs.double, upstairs.leftDesk, upstairs.leftCloset, sage]
        : [upstairs.twin, upstairs.rightDesk, upstairs.rightCloset, blue];
    rug(upper, bed.x, -0.17, bed.w + 0.76, 4.1, color);
    upper(walnut, bed.x, 0.37, bed.z, bed.w, 0.58, bed.d, round);
    upper(oak, bed.x, 0.96, bed.z - 1.4, bed.w + 0.08, 1.76, 0.21, round);
    upper(linen, bed.x, 0.75, bed.z, bed.w, 0.41, bed.d, round);
    upper(color, bed.x, 0.97, bed.z + 0.48, bed.w + 0.04, 0.19, bed.d - 0.89, round);
    upper(sand, bed.x, 1.075, bed.z + 0.99, bed.w, 0.048, 0.49, round);
    for (const dx of [-1, 1])
      upper(linen, bed.x + dx * bed.w * 0.235, 1.06, bed.z - 0.93, bed.w * 0.44, 0.25, 0.59, round);
    upper(oak, closet.x, 1.35, closet.z, closet.w, 2.7, closet.d);
    for (let n = -1; n <= 1; n++) {
      upper(sand, closet.x + s * 0.42, 1.36, closet.z + n * 0.82, 0.034, 2.56, 0.8);
      upper(walnut, closet.x + s * 0.46, 1.37, closet.z + n * 0.82 + 0.28, 0.06, 0.48, 0.049);
    }
    upper(oak, desk.x, 0.82, desk.z, desk.w, 0.12, desk.d);
    for (const dz of [-1, 1]) upper(walnut, desk.x, 0.4, desk.z + dz * 1.1, 0.72, 0.8, 0.11);
    books(upper, desk.x - 0.21, 0.88, desk.z - 0.86);
    plant(upper, desk.x, 0.88, desk.z + 0.83, 0.54);
    upper(color, desk.x, 0.9, desk.z, 0.51, 0.039, 0.72, undefined, s * 0.14);
    picture(upper, s * 1.34, 1.99, desk.z, (s * PI) / 2, 1.54);
    picture(upper, bed.x, 2.38, -2.25, 0, 1.02);
    pendant(upper, s * 4, 1.58, 2.56);
  }
  return floor;
}
