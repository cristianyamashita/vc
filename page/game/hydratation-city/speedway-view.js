import * as T from 'three';
import { grandstand, oval, shops, speedway, trackLine, outsideEdge, outerLine, runout } from './speedway.js';
import { height, PI } from './world.js';
import { strings } from './strings.js';
import { bodyType, isCoupe } from './drivetrain.js';

const red = 0xe62b24,
  chalk = 0xf5f5e8,
  ink = 0x172232,
  cyan = 0x05deec;
export function buildSpeedway({ scene, ribbons, strip, asphalt, add, white, label }) {
  const { half, radius, finish } = oval,
    east = oval.x + radius;
  const surface = (p) => ({ ...p, y: height(p.x, p.z), groundBlend: 1 });
  const line = trackLine.map(surface),
    rim = outerLine.map(surface);
  const main = strip(ribbons, line, -half, half, 0, asphalt);
  // Subdivide the bank across its changing slope so the wheels and the
  // asphalt meet throughout the transition, including at the taper.
  const lane = (u) => (p) => -half - u * (outsideEdge(p.z) - half);
  // Share the normal at every adjoining pair of strips to keep the
  // reflected light continuous across the curved cross section.
  let inner = main.geometry.attributes.normal;
  const normal = new T.Vector3(),
    other = new T.Vector3();
  for (let i = 0; i < 16; i++) {
    const outer = strip(ribbons, line, lane((i + 1) / 16), lane(i / 16), 0, asphalt).geometry.attributes
      .normal;
    for (let j = 0; j < inner.count; j += 2) {
      normal
        .fromBufferAttribute(inner, j)
        .add(other.fromBufferAttribute(outer, j + 1))
        .normalize();
      inner.setXYZ(j, normal.x, normal.y, normal.z);
      outer.setXYZ(j + 1, normal.x, normal.y, normal.z);
    }
    inner = outer;
  }
  for (let i = 0; i < line.length - 1; i += 2) {
    if (outsideEdge(line[i].z) > half + 1)
      strip(ribbons, line.slice(i, i + 2), -half, -half + 0.28, 0.045, 0xffc234);
  }
  strip(ribbons, rim, -runout, 0, -0.015, 0x667b42);
  for (const side of [-1, 1]) {
    const edge = side > 0 ? half : 0;
    const curb = side > 0 ? line : rim;
    strip(ribbons, curb, edge, edge - side * 0.32, 0.028, chalk);
    strip(ribbons, curb, edge, edge + side * 1.6, 0.018, red);
    for (let i = 0; i < curb.length - 1; i += 2)
      strip(ribbons, curb.slice(i, i + 2), edge, edge + side * 1.6, 0.045, chalk);
    for (const end of [-1, 1]) {
      for (const metres of [100, 200, 300]) {
        const z = (end > 0 ? oval.south : oval.north) - end * metres;
        const x = oval.x + side * (radius + outsideEdge(z) + 3);
        add(ink, x, height(x, z) + 0.62, z, 0.15, 1.6, 0.15);
        label(scene, String(metres), x, height(x, z) + 1.3, z, 4, 2, '#eef3ea', '#182132', end > 0 ? PI : 0);
      }
    }
  }
  const approach = [
    { x: -3910, z: 0, y: 0 },
    { x: east + half, z: 0, y: 0 },
  ];
  strip(ribbons, approach, -10, 10, 0.005, asphalt);
  for (const s of [-1, 1]) strip(ribbons, approach, s * 9.5, s * 9.7, 0.04, chalk);
  add(0x535962, speedway.x, -0.16, -6, 54, 0.38, 34);
  for (let i = -2; i <= 2; i++) {
    const x = speedway.x + i * 7;
    for (const side of [-1, 1]) add(chalk, x + side * 2.6, 0.045, -5, 0.13, 0.018, 7);
    add(chalk, x, 0.045, -8.5, 5.32, 0.018, 0.12);
  }
  // Tiered spectator seats face the timing bridge across the main straight.
  const stand = grandstand;
  for (let i = 0; i < 12; i++) {
    const x = stand.x + 7 - i * 1.28,
      y = 1.1 + i * 0.48;
    add(0x707989, x, y / 2, stand.z, 1.3, y, stand.d);
    for (let j = -4; j <= 4; j++)
      add((i + j) % 3 ? 0x143b69 : red, x, y + 0.22, stand.z + j * 12.8, 0.8, 0.43, 11);
  }
  for (let j = -5; j <= 5; j++) add(ink, stand.x - 7, 5, stand.z + j * 11.4, 0.42, 10, 0.42);
  add(chalk, stand.x, 10, stand.z, 18, 0.35, 118);
  add(red, stand.x + 9, 9.65, stand.z, 0.25, 0.95, 118);
  add(ink, stand.x + 8, 0.72, stand.z, 0.28, 1.55, stand.d);
  for (let i = -5; i <= 5; i++)
    add(i % 2 ? chalk : red, stand.x + 8.16, 0.79, stand.z + i * 10.5, 0.07, 1.14, 10.5);
  // Checkerboard, staggered starting grid, bridge and start lights.
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 36; i++)
      add((i + j) % 2 ? ink : chalk, east - 17.5 + i, 0.025, finish + j - 1, 1, 0.04, 1);
  for (let i = 0; i < 12; i++) {
    const x = east + (i % 2 ? 5 : -5),
      z = finish - 10 - i * 7;
    add(chalk, x, 0.022, z, 4, 0.03, 0.18);
    for (const s of [-1, 1]) add(chalk, x + s * 2, 0.022, z - 1, 0.18, 0.03, 2);
  }
  add(ink, east, 8, finish, 43, 2.8, 1.6);
  for (const s of [-1, 1]) {
    add(ink, east + s * 21, 3.6, finish, 1.1, 7.2, 1.5);
    add(red, east + s * 15, 8, finish, 13, 1.3, 1.65);
    label(scene, 'H C   /   0 1', east, 8, finish + s * 0.82, 15, 2.5, '#111d2a', '#ffffff', s > 0 ? 0 : PI);
  }
  for (let i = -2; i <= 2; i++) add(white, east + i * 1.2, 6.25, finish, 0.72, 0.55, 1.45);
  const signs = [];
  for (const { x, z, w, d, h, front, place } of shops) {
    const y = height(x, z),
      face = z + (front * d) / 2;
    const race = place === speedway,
      accent = race ? red : cyan;
    const panel = (color, u, v, f, width, tall, depth) =>
      add(color, x + u, y + v, face + front * f, width, tall, depth);
    add(ink, x, y + h / 2 - 0.25, z, w, h + 0.5, d);
    add(accent, x, y + h, z, w + 0.35, 0.22, d + 0.35);
    panel(ink, 0, 4.1, 1.3, w + 0.4, 0.35, 3.2);
    panel(accent, 0, 4.1, 2.92, w + 0.4, 0.18, 0.1);
    for (const u of [-8.4, 0, 8.4]) {
      if (race) {
        panel(0x4f7585, u, 2, 0.03, 7.9, 3.95, 0.1);
        for (const dx of [-3.95, -1.95, 0, 1.95, 3.95]) panel(0xaab5c1, u + dx, 2, 0.15, 0.11, 4, 0.12);
        panel(0xbbe4e7, u, 1.54, 0.17, 8, 0.14, 0.06);
        panel(white, u, 3.87, 2, 5, 0.09, 0.26);
        if (u) panel(0x6e7278, u, 0.025, 3.62, 8, 0.16, 5.8);
        continue;
      }
      panel(0x354153, u, 1.85, 0.04, 7.55, 3.7, 0.1);
      for (let j = 1; j < 12; j++) panel(0x253044, u, j * 0.31, 0.11, 7.55, 0.05, 0.06);
      for (let j = -2; j <= 2; j++) panel(0x83b8c6, u + j * 1.36, 2.45, 0.14, 1.23, 0.6, 0.08);
      panel(white, u, 3.9, 2, 5, 0.09, 0.26);
      for (const side of [-1, 1]) panel(accent, u + side * 3.85, 1.87, 0.13, 0.19, 3.75, 0.28);
    }
    if (!race) {
      panel(0x4b555d, 0, -0.12, 8, 26, 0.31, 16);
      for (const u of [-12, -4, 4, 12]) panel(cyan, u, 0.055, 7.5, 0.18, 0.02, 13);
    }
    signs.push(
      strings[place.place].map((name) =>
        label(
          scene,
          name.toUpperCase(),
          x,
          y + 5.12,
          face + front * 0.12,
          13,
          1.57,
          race ? '#b81e20' : '#102131',
          race ? '#ffffff' : '#41f9ff',
          front > 0 ? 0 : PI,
        ),
      ),
    );
  }
  return signs;
}

let neon, pool;
const haloGeometry = new T.PlaneGeometry(5.3, 3.1);
export function addTuning(body, car, box, canvas) {
  const type = bodyType(car);
  // Bespoke coupé bodies include the upgraded wing in their paint batch.
  if (car.mods.wing && !body.userData.customWing) {
    const pickup = ['hilux', 'cybertruck'].includes(type);
    const tall = type === 'suv' || pickup;
    const x = pickup ? -2.28 : -1.89,
      y = tall ? 1.79 : isCoupe(type) ? 1.2 : 1.39;
    const mount = type === 'hilux' ? 0.806 : 0.55;
    for (const side of [-1, 1]) {
      box(body, ink, x, y - 0.27, side * mount, 0.13, 0.56, 0.055);
      box(body, ink, x, y, side * 0.97, 0.47, 0.21, 0.05);
    }
    box(body, ink, x, y, 0, 0.4, 0.085, 1.94).rotation.z = -0.14;
    box(body, red, x - 0.2, y + 0.03, 0, 0.03, 0.045, 1.92);
  }
  if (!car.mods.neon) return;
  neon ??= new T.MeshBasicMaterial({ color: 0x00ffff });
  pool ??= new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    map: canvas(128, 128, (ctx) => {
      const halo = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      halo.addColorStop(0, '#00faff');
      halo.addColorStop(0.5, '#00eaff97');
      halo.addColorStop(1, '#00aaff00');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, 128, 128);
    }),
  });
  for (const side of [-1, 1]) {
    box(body, neon, 0, 0.15, side * 0.86, 2.15, 0.045, 0.08).castShadow = false;
    const glow = new T.Mesh(haloGeometry, pool);
    glow.rotation.x = -Math.PI / 2;
    glow.position.set(0, 0.12, side * 0.95);
    body.add(glow);
  }
}
