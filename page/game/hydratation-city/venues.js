// The south frontage of the central avenue. Geometry is batched with the
// street furniture. The display vehicles use the normal vehicle renderer.
import * as T from 'three';
import {
  dealer,
  armory,
  venues,
  barTables,
  barWalls,
  loungeTables,
  buyer,
  deliveryBay,
  shopWalls,
  interiors,
  yardWalls,
  showroom,
  height,
  PI,
} from './world.js';

export function storefronts({
  add,
  canvas,
  cylinder,
  sphere,
  pavement,
  concrete,
  glass,
  white,
  pool,
  poolGeo,
}) {
  const steel = 0x213038,
    oak = 0xa3633e,
    brass = 0xca9346,
    ivory = 0xebe5d8;
  const glow = (color) => new T.MeshBasicMaterial({ color });
  const amber = glow(0xffbd53),
    ice = glow(0x74e2ed),
    face = new T.PlaneGeometry();
  const sign = (text, x, y, z, w, h, ink, bg, angle = PI) => {
    const map = canvas(1024, 192, (c) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, 1024, 192);
      c.fillStyle = ink;
      c.textBaseline = 'middle';
      c.textAlign = 'center';
      c.font = '900 119px system-ui';
      c.fillText(text, 512, 97, 967);
    });
    add(new T.MeshBasicMaterial({ map }), x, y, z, w, h, 1, face, angle);
  };
  const slab = (x, z, w, d, material) => add(material, x, height(x, z) - 0.036, z, w, 0.1, d);
  const strip = (x, y, z, w, d, material) => add(material, x, y, z, w, 0.028, d);
  for (const wall of shopWalls) {
    const { x, z, w, d } = wall;
    add(wall.glass ? glass : concrete, x, 2.4, z, w, 4.8, d);
    if (wall.glass) {
      const n = Math.ceil(w / 3.2);
      for (let i = 0; i <= n; i++) add(steel, x - w / 2 + (w * i) / n, 2.4, z, 0.105, 4.8, 0.32);
      for (const y of [0.22, 3.9]) add(steel, x, y, z, w, 0.12, 0.32);
    }
  }
  for (const { x, z, w, d } of interiors) {
    const front = z - d / 2;
    slab(x, (z + d / 2 + 15) / 2, w, z + d / 2 - 15, pavement);
    add(steel, x, 5.05, z - 1, w + 1, 0.52, d + 3);
    add(steel, x, 5.4, front - 2.35, w + 1, 1.4, 0.32);
    strip(x, 4.7, front - 2.5, w + 1, 0.18, x === dealer.x ? ice : amber);
    for (let j = -w / 2 + 3; j < w / 2; j += 4) {
      for (const k of [-5, 3]) strip(x + j, 4.77, z + k, 0.14, 6, white);
      if (Math.abs(j) > w / 2 - 5) add(steel, x + j, 2.4, front - 2, 0.27, 4.8, 0.27);
    }
    add(oak, x, 0.53, x === dealer.x ? 42 : 31, x === dealer.x ? 10 : 14, 1.06, 1.2);
  }
  const dx = dealer.x;
  // Low illuminated chevrons lead from the display stands to the
  // center opening, which otherwise looks like another panel of glass.
  for (const side of [-1, 1]) {
    add(ice, dx + 4 * side, 2.08, 24.19, 0.09, 4.16, 0.09);
    for (let i = 0; i < 6; i++) {
      for (const arm of [-1, 1]) {
        add(
          ice,
          dx + side * (5.2 + 4 * i),
          0.032,
          28.1 + arm * 0.36,
          0.96,
          0.014,
          0.14,
          undefined,
          -arm * side * 0.86,
        );
      }
    }
    for (const z of [24.6, 26.1]) {
      add(ice, dx + side * 0.55, 0.032, z, 1.36, 0.014, 0.16, undefined, -side * 0.63);
    }
  }
  sign('A U R A   /   A U T O', dx, 5.43, 21.46, 19, 1.27, '#e4ffff', '#17262d');
  sign('A U R A', dx, 2.95, 45.7, 9, 1.7, '#ebffff', '#213038');
  for (const { x, z, type } of showroom) {
    add(steel, x, 0.038, z, 5.2, 0.06, 6.8);
    for (const s of [-1, 1]) strip(x + 2.52 * s, 0.072, z, 0.055, 6.65, ice);
    add(steel, x + 2, 0.64, z - 3.2, 0.08, 1.16, 0.08);
    sign(
      type === 'car' ? 'SEDAN' : type === 'model3' ? 'MODEL 3' : type.toUpperCase(),
      x + 2,
      1.15,
      z - 3.31,
      1.35,
      0.32,
      '#72ffeb',
      '#14242c',
    );
  }
  for (let i = -3; i <= 3; i++) {
    const x = dx + 8 * i;
    for (const s of [-1, 1]) strip(x + s * 1.8, 0.026, 19, 0.09, 6, ivory);
    strip(x, 0.026, 22, 3.65, 0.09, ivory);
  }
  for (const { x, z } of [
    { x: dx, z: 42 },
    { x: armory.x, z: 31 },
  ]) {
    for (const side of [-1, 1]) {
      add(steel, x + 2.7 * side, 1.24, z, 0.12, 0.4, 0.12);
      add(steel, x + 2.7 * side, 1.58, z, 0.93, 0.56, 0.082);
      add(ice, x + 2.7 * side, 1.56, z - 0.05, 0.28, 0.022, 0.016);
      for (let j = 0; j < 7; j++) add(brass, x + side * (3.4 + j * 0.19), 0.53, z - 0.61, 0.064, 1, 0.052);
    }
    add(steel, x, 1.11, z, x === dx ? 10.2 : 14.2, 0.12, 1.5);
  }
  const ax = armory.x;
  sign('BASTION   /   ARMORY', ax, 5.4, 18.46, 16, 1.26, '#fcd193', '#242d32');
  // A walk-in storefront and a service counter.
  for (let i = -4; i <= 4; i++) {
    add(steel, ax + i * 2.35, 2, 40.6, 2.22, 4, 0.42);
    for (let j = 0; j < 12; j++) add(0x56615d, ax + i * 2.35, 0.5 + j * 0.28, 40.33, 2.1, 0.06, 0.2);
  }

  for (const s of [-1, 1])
    for (let i = 0; i < 14; i++) add(steel, ax + s * (2.25 + i * 0.73), 1.96, 20.79, 0.04, 3.9, 0.04);

  const x = buyer.x;
  slab(x, 37.5, 46, 45, concrete);
  for (const wall of yardWalls) {
    add(concrete, wall.x, 2.6, wall.z, wall.w, 5.2, wall.d);
    add(steel, wall.x, 5.22, wall.z, wall.w + 0.12, 0.24, wall.d + 0.12);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      add(steel, x + s * (6.2 + j * 4), 2.6, 17.63, 0.28, 5.25, 0.38);
      add(steel, x + s * 22.2, 2.55, 21 + j * 9, 0.3, 5.1, 0.4);
    }
    add(steel, x + s * 6.22, 3.27, 18, 0.53, 6.54, 0.9);
    for (let j = 0; j < 9; j++)
      add(j % 2 ? steel : amber, x + s * 6.22, 0.2 + j * 0.36, 17.52, 0.55, 0.36, 0.08);
    const bay = deliveryBay;
    strip(bay.x + (s * bay.w) / 2, 0.03, bay.z, 0.16, bay.d, amber);
    strip(bay.x, 0.03, bay.z + (s * bay.d) / 2, bay.w, 0.16, amber);
    // Painted shipping containers at the edge of the compound.
    for (let j = 0; j < 3; j++) {
      const X = x + s * 16,
        Z = 30 + 10 * j;
      add(j === 1 ? 0x315561 : 0xa4472c, X, 1.37, Z, 10, 2.74, 4);
      for (let k = -11; k <= 11; k++) add(steel, X + k * 0.42, 1.4, Z - 2, 0.052, 2.55, 0.1);
      add(steel, X, 2.73, Z, 10.15, 0.13, 4.12);
    }
  }
  add(steel, x, 5.86, 18, 13, 1.47, 1);
  sign('M O T O R S', x, 5.89, 17.46, 10, 1.35, '#ffcf5b', '#213038');
  sign('M O T O R S', x, 3.03, 59.55, 10, 1.85, '#ffcf5b', '#213038');
  for (let i = 0; i < 3; i++) {
    for (const s of [-1, 1])
      add(amber, x + s * 0.58, 0.028, 22 + i * 3, 1.5, 0.028, 0.24, undefined, s * 0.57);
  }

  // Three distinct music bars with lit signs, open terraces and backlit shelves.
  for (const { x, z, w, d, post } of barWalls) {
    const h = post ? 4 : 4.6;
    add(post ? steel : 0x492b2a, x, height(x, z) + h / 2, z, w, h, d);
  }
  for (const { x, name, color } of venues) {
    const y = height(x, 22),
      neon = glow(color),
      tint = '#' + color.toString(16);
    slab(x, 23, 30, 16, pavement);
    for (const side of [-1, 1]) {
      add(pool, x + 7 * side, y + 0.038, 21, 13, 10, 1, poolGeo, 0, 'flat');
      for (let i = 0; i < 4; i++) {
        const X = x + side * (4 + 2 * i);
        add(steel, X, y + 0.44, 24.4, 0.106, 0.88, 0.106, cylinder);
        add(oak, X, y + 0.89, 24.4, 0.55, 0.13, 0.55, cylinder);
        add(brass, X, y + 0.12, 24.4, 0.48, 0.12, 0.48, cylinder);
      }
      add(oak, x + 8 * side, y + 0.58, 25.1, 10, 1.16, 0.88);
      add(brass, x + 8 * side, y + 1.18, 25.1, 10.1, 0.09, 1.07);
      add(neon, x + 8 * side, y + 1.07, 24.62, 9.9, 0.043, 0.12);
    }
    // Upper storey and lintel above the open four-metre entrance.
    add(steel, x, y + 6.85, 36.8, 29.8, 4.7, 21.4);
    add(steel, x, y + 4.05, 26.3, 4, 0.9, 0.4);
    for (const side of [-1, 1]) {
      add(neon, x + side * 2, y + 1.8, 26.04, 0.079, 3.6, 0.09);
      add(neon, x + side * 2, y + 1.8, 26.57, 0.079, 3.6, 0.09);
    }
    add(neon, x, y + 3.6, 26.04, 4.08, 0.09, 0.09);
    add(steel, x, y + 4.1, 24.7, 29.85, 0.35, 4.6);
    add(neon, x, y + 4.19, 22.34, 29.7, 0.094, 0.08);
    sign(name, x, y + 5.75, 26.06, 14, 2.92, tint, '#17252c');
    for (let i = -7; i <= 7; i++) {
      const X = x + i * 1.9;
      if (Math.abs(i) >= 2) add(steel, X, y + 1.84, 26.13, 0.13, 3.68, 0.24);
      const length = 0.22 + 0.39 * (1 + Math.cos(i * 0.8));
      add(steel, X, y + 3.9 - length / 2, 22.56, 0.027, length, 0.027);
      add(amber, X, y + 3.86 - length, 22.56, 0.16, 0.22, 0.16, sphere);
      if (Math.abs(i) < 6) continue;
      for (let k = 0; k < 22; k++) add(k % 4 ? oak : neon, X, y + 5.28 + k * 0.15, 26.02, 1.72, 0.052, 0.2);
    }
    for (const s of [-1, 1]) {
      add(0x0c1823, x + 8 * s, y + 1.84, 26.09, 9.1, 3.67, 0.12);
      for (const row of [1.55, 2.16, 2.77]) {
        add(brass, x + 8 * s, y + row, 25.87, 9.1, 0.07, 0.44);
        for (let j = -10; j <= 10; j++) {
          const X = x + 8 * s + j * 0.4;
          add(j % 3 ? neon : amber, X, y + row + 0.17, 25.88, 0.15, 0.27, 0.15, cylinder);
          add(0x39544c, X, y + row + 0.36, 25.88, 0.065, 0.13, 0.065, cylinder);
        }
      }
    }
    // Walnut floor, brass inlays, pendant lights and a backlit bar.
    add(0x663e30, x, y - 0.025, 36.85, 29.2, 0.098, 20.9);
    for (let j = -14; j <= 14; j++) add(0x2f2224, x + j, y + 0.025, 36.85, 0.016, 0.005, 20.8);
    add(0x182630, x, y + 0.03, 34.4, 4, 0.01, 16);
    for (const side of [-1, 1]) {
      add(brass, x + side * 1.92, y + 0.038, 34.4, 0.04, 0.008, 16);
      add(neon, x + side * 14.43, y + 3.92, 36.8, 0.08, 0.055, 20.6);
      for (const z of [29, 35, 41]) {
        add(steel, x + side * 4, y + 3.96, z, 0.046, 1.08, 0.046, cylinder);
        add(brass, x + side * 4, y + 3.44, z, 1.03, 0.21, 1.03, cylinder);
        add(white, x + side * 4, y + 3.31, z, 0.94, 0.08, 0.94, cylinder);
        add(pool, x + side * 4, y + 0.046, z, 8, 7, 1, poolGeo, 0, 'flat');
        for (let j = -2; j <= 2; j++) add(oak, x + side * 14.4, y + 2.2, z + j * 0.37, 0.15, 4.4, 0.1);
      }
      add(steel, x + side * 6.3, y + 2.2, 46.99, 6.7, 4.4, 0.2);
      for (const row of [1.3, 2, 2.7, 3.4]) {
        add(brass, x + side * 6.3, y + row, 46.7, 6.7, 0.08, 0.5);
        for (let j = -8; j <= 8; j++) {
          const X = x + side * 6.3 + j * 0.35;
          add(j % 3 ? amber : neon, X, y + row + 0.2, 46.72, 0.16, 0.32, 0.16, cylinder);
          add(0x39544c, X, y + row + 0.42, 46.72, 0.07, 0.13, 0.07, cylinder);
        }
      }
    }
    add(steel, x, y + 0.61, 43, 19, 1.16, 1.18);
    add(oak, x, y + 1.22, 43, 19.1, 0.12, 1.3);
    add(neon, x, y + 1.1, 42.38, 19, 0.052, 0.08);
    add(brass, x, y + 0.17, 42.38, 19, 0.09, 0.08);
    sign(name, x, y + 2.58, 46.95, 5.6, 1.55, tint, '#15232b');
  }
  for (const { x, z } of [...barTables, ...loungeTables]) {
    const y = height(x, z);
    add(steel, x, y + 0.54, z, 0.11, 1.08, 0.11, cylinder);
    add(oak, x, y + 1.06, z, 1.23, 0.09, 1.23, cylinder);
    add(amber, x, y + 1.18, z, 0.16, 0.16, 0.16, cylinder);
  }
}
