import { writeCharacter } from './character.js';
import { Batch, canvasMap, person } from './models.js';
import { prison, entrances, automatic, cellOpen, prisonWalls, cells, rooms, tables } from './prison.js';
import { random, PI } from './world.js';

const sand = 0xd6b68e,
  cream = 0xf0dab3,
  rust = 0x994427,
  iron = 0x30383b,
  trim = 0x616461,
  linen = 0xe4e1cc,
  blue = 0x44747b,
  amber = 0xffb531;

export function prisonPerson(scene, npc, pose, weapon) {
  const i = npc.cast,
    inmate = npc.prisonRole === 'inmate',
    cook = npc.prisonRole === 'cook';
  const look = inmate
    ? {
        style: ['buzz', 'crew', 'fade', 'crop'][i % 4],
        color: i % 9 === 0 ? 0x73665d : 0x281e19,
        me: writeCharacter({
          body: 'm',
          tone: (i * 3) % 8,
          face: i % 3 ? 'square' : 'oval',
          eyes: ['brown', 'hazel', 'green', 'blue'][i % 4],
          beard: i % 3 !== 0,
        }),
      }
    : undefined;
  const clothes = inmate
    ? {
        top: { style: i % 3 ? 'tee' : 'tank', color: npc.shirt },
        bottom: { style: 'cargo', color: 0xc3501b },
        shoes: { style: 'boots', color: 0x282422 },
      }
    : undefined;
  const actor = person(scene, i, npc.shirt, null, false, !inmate && !cook, pose, look, clothes, weapon);
  if (inmate && pose === 'bench') actor.userData.dining = true;
  if (cook) actor.userData.toil = 'reach';
  return actor;
}

export function buildPrison(scene, label, strings) {
  const b = new Batch(),
    signs = [],
    rng = random(4227);
  const plaster = canvasMap('unit-prison', 512, 512, (g) => {
    g.fillStyle = '#fffaf3';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 30000; i++) {
      g.fillStyle = i % 2 ? '#7542201a' : '#5234200d';
      g.fillRect(512 * rng(), 512 * rng(), 1 + 3 * rng(), 1 + 3 * rng());
    }
    g.fillStyle = '#59351627';
    for (let i = 0; i < 512; i += 128) g.fillRect(0, i, 512, 2);
    g.fillRect(0, 0, 2, 512);
    for (let i = 0; i < 16; i++) g.fillRect(512 * rng(), 0, 1 + 5 * rng(), 64 * rng());
  });
  const box = (...args) => b.box(...args);
  const stone = (x, y, z, w, h, d, c) => box(x, y, z, w, h, d, c, 0, plaster, 4);
  function sign(key, x, y, z, w, h, dir) {
    signs.push(
      strings[key].map((text) =>
        label(
          scene,
          text.toUpperCase(),
          prison.x + x,
          prison.y + y,
          prison.z + z,
          w,
          h,
          '#29373a',
          '#ffde9b',
          (dir * PI) / 2,
        ),
      ),
    );
  }
  // Apron, taxiway markings and the pedestrian approach.
  stone(0, -0.23, 0, 96, 0.48, 82, 0xd9b486);
  stone(-69, -0.25, 0, 50, 0.53, 42, 0x726f68);
  stone(-50, -0.16, 0, 12, 0.37, 41, 0xc4ae91);
  for (let i = 0; i < 9; i++) box(-57, 0.035, i * 1.6 - 6.4, 3, 0.02, 0.65, cream);
  for (const s of [-1, 1]) {
    box(-72, 0.03, s * 12.5, 29, 0.02, 0.16, amber);
    box(-80, 0.03, s * 18, 22, 0.02, 4, 0xb6a38d);
    for (let i = 0; i < 5; i++) box(-64 + i * 3, 0.04, s * 16, 0.1, 0.02, 6, cream);
  }
  for (const piece of prisonWalls) {
    const { w, d, h, kind } = piece,
      x = piece.x - prison.x,
      z = piece.z - prison.z;
    if (kind === 'tower') {
      stone(x, 3.8, z, 4, 7.6, 4, sand);
      stone(x, 7.6, z, 6, 0.45, 6, rust);
      const nx = Math.sign(-x),
        nz = Math.sign(-z);
      for (const s of [-1, 1]) {
        for (const y of [8.17, 8.8]) {
          box(x, y, z + s * 2.9, 6, 0.08, 0.08, iron);
          box(x - nx * 2.9, y, z, 0.08, 0.08, 6, iron);
          box(x + nx * 2.9, y, z - nz * 1.1, 0.08, 0.08, 3.8, iron);
          box(x + nx * 2.9, y, z + nz * 2.65, 0.08, 0.08, 0.7, iron);
        }
        for (const end of [-1, 1]) {
          box(x + s * 2.9, 9, z + end * 2.9, 0.15, 2.5, 0.15, iron);
          box(x + s * 2.9, 8.33, z + nz * (end > 0 ? 2.3 : 0.8), 0.08, 1, 0.08, iron);
        }
        box(x + s * 2.8, 10.1, z, 0.15, 0.12, 1.8, 0xfff2b5, 1);
      }
      box(x, 10.32, z, 6.3, 0.24, 6.3, iron);
      box(x, 10.53, z, 6, 0.18, 6, rust);
      b.cylinder(x, 11.8, z, 0.05, 2.6, iron);
      b.ball(x, 13.1, z, 0.22, 0.22, 0.22, 0xff3021, 1);
      b.shade(x, 0.03, z, 11, 11);
    } else if (kind === 'outer' || kind === 'wall') {
      stone(x, h / 2, z, w, h, d, kind === 'outer' ? sand : cream);
      if (h < 2) continue;
      stone(x, 0.52, z, w + 0.04, 1, d + 0.04, 0xa27554);
      box(x, 1.13, z, w + 0.06, 0.19, d + 0.06, rust);
      if (kind !== 'outer') continue;
      stone(x, h, z, w + 0.36, 0.28, d + 0.36, 0x86624a);
      for (const y of [6.4, 6.7, 7]) box(x, y, z, w > d ? w : 0.04, 0.04, d > w ? d : 0.04, iron);
      const n = Math.ceil(Math.max(w, d) / 6);
      for (let i = 0; i <= n; i++) {
        const X = x + (w > d ? w : 0) * (i / n - 0.5),
          Z = z + (d > w ? d : 0) * (i / n - 0.5);
        stone(X, 3, Z, 1.15, 6, 1.15, 0xb9936d);
        box(X, 6.55, Z, 0.09, 1.1, 0.09, iron);
      }
    } else if (kind === 'gate') {
      for (let i = -6; i <= 6; i++) box(x, 2.25, z + i * 0.24, 0.18, 4.5, 0.1, iron);
      for (const y of [0.2, 2.1, 4.35]) box(x, y, z, 0.28, 0.25, 3, iron);
      box(x, 0.82, z, 0.25, 1.2, 3, trim);
      box(x - 0.14, 1.2, z, 0.06, 0.17, 3, amber);
    } else if (kind === 'bars') {
      for (let i = -3; i <= 3; i++) box(x + i * 0.228, 1.9, z, 0.052, 3.8, 0.06, iron);
      for (const y of [0.16, 1.05, 2.54, 3.6]) box(x, y, z, w, 0.09, 0.09, iron);
    } else if (kind === 'cot') {
      box(x, 0.39, z, w, 0.65, d, blue);
      box(x, 0.78, z, w, 0.16, d, linen);
      box(x - 0.85, 0.91, z, 0.45, 0.12, 0.75, 0xffffff);
      b.cylinder(x + 1.4, 1, z, 0.025, 2, trim);
      box(x + 1.4, 1.78, z, 0.18, 0.3, 0.11, 0xbddeeb);
    } else if (kind === 'desk' || kind === 'counter') {
      box(x, h / 2, z, w, h, d, kind === 'desk' ? 0x784e38 : trim);
      box(x, h, z, w + 0.1, 0.1, d + 0.1, linen);
    }
  }
  stone(-44, 5.32, 0, 1.6, 1.64, 12, 0xad7a52);
  sign('prison', -44.82, 5.3, 0, 10.4, 1.24, -1);
  for (const s of [-1, 1]) {
    stone(-44, 3, s * 5.4, 2, 6.4, 1.4, cream);
    box(-45.04, 3.9, s * 5.4, 0.1, 0.34, 0.6, amber, 1);
    stone(0, 0, s * 25.5, 47, 0.09, 10.6, 0xa69a86);
    stone(0, 3.94, s * 25.5, 47.5, 0.32, 11, 0xb99974);
    box(0, 3.92, s * 20, 47.6, 0.42, 0.17, rust);
    for (let x = -18.4; x < 19; x += 9.2) {
      box(x, 1.91, s * 20.5, 0.18, 3.82, 0.18, iron);
      box(x, 3.71, s * 22, 2, 0.08, 0.16, 0xfff6cc, 1);
    }
    b.shade(0, 0.05, s * 25, 68, 16);
  }
  for (const [i, { x, side: s }] of cells.entries()) {
    const z = s * 27;
    for (let j = -3; j <= 3; j++) box(x + j * 0.23, 3.17, s * 24, 0.052, 1.26, 0.06, iron);
    for (const y of [2.54, 3.6]) box(x, y, s * 24, 1.4, 0.09, 0.09, iron);
    for (const y of [0.47, 1.86]) {
      box(x - 1.4, y, z, 1.18, 0.13, 2.5, iron);
      box(x - 1.4, y + 0.13, z, 1.1, 0.14, 2.38, blue);
      box(x - 1.4, y + 0.25, z + s * 0.87, 0.86, 0.14, 0.44, linen);
    }
    for (const dx of [-1.94, -0.86]) for (const dz of [-1.2, 1.2]) box(x + dx, 1.12, z + dz, 0.07, 2.24, 0.07, iron);
    for (let j = 1; j <= 5; j++) box(x - 1.4, j * 0.35, z - s * 1.2, 1, 0.045, 0.06, trim);
    // Toilet behind a half-height privacy screen, wall-mounted sink and tap.
    box(x + 1.45, 0.56, s * 29.55, 0.62, 1, 0.32, linen);
    b.cylinder(x + 1.45, 0.28, s * 29.1, 0.32, 0.48, linen, 1.25);
    b.cylinder(x + 1.45, 0.53, s * 29.1, 0.24, 0.03, trim);
    box(x + 1.8, 0.9, s * 27.25, 0.62, 0.24, 0.78, linen);
    box(x + 1.8, 1.03, s * 27.25, 0.4, 0.02, 0.5, trim);
    box(x + 2, 1.13, s * 27.25, 0.06, 0.26, 0.06, iron);
    box(x, 2.95, s * 29.79, 1.72, 0.63, 0.12, blue);
    for (let j = -3; j <= 3; j++) box(x + j * 0.23, 2.95, s * 29.7, 0.05, 0.68, 0.05, iron);
    label(
      scene,
      String(i + 1).padStart(2, '0'),
      prison.x + x,
      prison.y + 2.89,
      prison.z + s * 23.91,
      0.87,
      0.43,
      '#30383b',
      '#ffcf87',
      s > 0 ? PI : 0,
    );
  }
  for (const { x, z, w, d, name, front } of rooms) {
    stone(x, 0, z, w, 0.09, d, 0xbdb39e);
    stone(x, 4.16, z, w + 1.6, 0.32, d + 1.6, sand);
    box(x, 4.36, z, w + 1.7, 0.12, d + 1.7, rust);
    const door = x + (front * w) / 2;
    box(door, 3.5, z, 0.34, 1, 3, cream);
    sign(name, door + front * 0.19, 3.45, z, 4.8, 0.76, front);
    for (const s of [-1, 1]) {
      box(door, 1.52, z + s * 1.5, 0.42, 3, 0.16, iron);
      box(x, 3.91, z + (s * d) / 4, 3.6, 0.1, 0.22, 0xfff3cd, 1);
    }
    b.shade(x, 0.05, z, w * 1.6, d * 1.6);
  }
  const trays = new Batch();
  for (const { x, z } of tables) {
    box(x, 0.8, z, 1.05, 0.1, 2.2, linen);
    for (const s of [-1, 1]) {
      box(x + 0.95 * s, 0.46, z, 0.46, 0.1, 2.2, blue);
      box(x, 0.4, z + s * 0.8, 0.14, 0.8, 0.14, iron);
      box(x, 0.26, z + s * 0.8, 2, 0.34, 0.08, trim);
      for (const side of [-1, 1]) {
        const X = x + side * 0.257,
          Z = z + s * 0.52;
        trays.box(X, 0.87, Z, 0.45, 0.04, 0.57, trim);
        trays.cylinder(X, 0.909, Z, 0.173, 0.044, linen);
        trays.ball(X - 0.04, 0.94, Z, 0.09, 0.043, 0.12, 0xe7d7b6);
        trays.ball(X + 0.065, 0.955, Z, 0.063, 0.032, 0.093, 0x824527);
        trays.ball(X + 0.04, 0.95, Z - 0.102, 0.054, 0.037, 0.042, 0x64913e);
        trays.cylinder(X, 0.963, Z + 0.224, 0.044, 0.15, blue);
      }
    }
    b.shade(x, 0.05, z, 4, 4);
  }
  for (let i = -5; i <= 5; i++) box(37.6, 1.16, i * 2, 0.9, 0.12, 1.6, iron);
  for (const z of [-14, -12]) {
    box(-33, 1.31, z, 0.12, 0.65, 1, iron);
    box(-33.08, 1.32, z, 0.04, 0.52, 0.86, blue);
    box(-33.36, 0.93, z, 0.25, 0.06, 0.68, iron);
    box(-34, 0.5, z, 0.68, 0.82, 0.67, blue);
    box(-34.3, 1, z, 0.1, 0.8, 0.67, blue);
  }
  for (const z of [-16, -14, -12, -10, 12, 14]) {
    box(-38, 1.12, z, 1.2, 2.22, 1.95, z > 0 ? linen : trim);
    for (let j = 1; j <= 4; j++) box(-37.37, j * 0.46, z, 0.08, 0.09, 0.48, iron);
  }
  for (const s of [-1, 1]) box(-26.79, 2.05, 16, 0.07, s > 0 ? 1.45 : 0.4, s > 0 ? 0.4 : 1.45, 0xb72f23);
  // Kitchen behind the north wall of the dining room.
  stone(32, 0, -22, 14, 0.09, 12, 0xaaa694);
  stone(32, 4.16, -22.4, 15.6, 0.32, 12, sand);
  box(32, 4.36, -22.45, 15.7, 0.12, 12, rust);
  box(32, 3.5, -16, 3, 1, 0.32, cream);
  signs.push(
    strings.prisonKitchen.map((text) =>
      label(
        scene,
        text.toUpperCase(),
        prison.x + 32,
        prison.y + 3.48,
        prison.z - 15.79,
        4.1,
        0.77,
        '#29373a',
        '#ffde9b',
      ),
    ),
  );
  for (const x of [28.5, 30.5, 32.5, 34.5]) {
    box(x, 1.08, -27, 1.86, 0.1, 1.15, iron);
    b.cylinder(x, 1.15, -27, 0.44, 0.08, 0xef6726, 1);
    b.cylinder(x, 1.42, -27, 0.42, 0.5, 0x9fa8a9);
    b.cylinder(x, 1.68, -27, 0.43, 0.055, iron);
    for (const s of [-1, 1]) box(x + s * 0.44, 1.51, -27, 0.25, 0.07, 0.09, iron);
    for (const dx of [-0.45, 0, 0.45]) b.cylinder(x + dx, 0.8, -26.27, 0.074, 0.1, iron, 0, 1, 10, PI / 2);
  }
  box(31.5, 2.7, -27, 8.4, 0.37, 1.8, trim);
  box(31.5, 3.4, -27, 2, 1.2, 1, iron);
  for (const z of [-21.2, -18.8]) {
    box(37.8, 1.3, z, 1.4, 2.6, 2.35, 0xb7c1be);
    box(37.04, 1.36, z + 0.8, 0.12, 1.5, 0.1, iron);
  }
  for (const x of [28, 32, 36]) box(x, 3.91, -22, 2.7, 0.1, 0.25, 0xfff3cd, 1);
  for (const x of [30, 32, 34]) {
    box(x, 1.04, -21, 1.5, 0.06, 1, 0xbe8958);
    for (let j = 0; j < 6; j++)
      b.ball(
        x + ((j % 3) - 1) * 0.32,
        1.15,
        -21.2 + Math.floor(j / 3) * 0.37,
        0.095,
        0.09,
        0.095,
        j % 2 ? 0xb82b16 : 0x659848,
      );
  }
  // Open-air court with painted lines and hoops at both ends.
  stone(0, -0.05, 0, 30, 0.16, 16, 0xad7350);
  for (const s of [-1, 1]) {
    box(0, 0.04, s * 7, 28, 0.018, 0.1, cream);
    box(s * 14, 0.04, 0, 0.1, 0.018, 14, cream);
    box(s * 14.6, 1.9, 0, 0.12, 3.8, 0.12, iron);
    box(s * 14.45, 3.4, 0, 0.18, 1.1, 1.9, linen);
    for (let i = 0; i < 16; i++) {
      const rim = (j) => [s * 14 + 0.29 * Math.cos((j * PI) / 8), 3.05, 0.29 * Math.sin((j * PI) / 8)];
      b.bar(rim(i), rim(i + 1), 0.033, rust);
    }
    for (const x of [-9, 0, 9]) {
      box(x, 0.5, s * 13, 4, 0.14, 0.67, 0x865539);
      for (const dx of [-1.6, 1.6]) box(x + dx, 0.24, s * 13, 0.3, 0.48, 0.58, iron);
    }
  }
  box(0, 0.04, 0, 0.1, 0.018, 14, cream);
  for (let i = 0; i < 40; i++) {
    const arc = (j) => [2 * Math.cos((j * PI) / 20), 0.045, 2 * Math.sin((j * PI) / 20)];
    b.bar(arc(i), arc(i + 1), 0.045, cream);
  }
  b.build(scene, prison.x, prison.y, prison.z);
  const meals = trays.build(scene, prison.x, prison.y, prison.z);
  const slides = [];
  function slide(batch, x, z, dx, dz, opened) {
    const mesh = batch.build(scene, prison.x + x, prison.y, prison.z + z);
    let fraction;
    slides.push((w, dt) => {
      const target = opened(w) ? 1 : 0;
      fraction ??= target;
      fraction += Math.sign(target - fraction) * Math.min(Math.abs(target - fraction), dt * 2.8);
      mesh.position.x = prison.x + x + dx * fraction;
      mesh.position.z = prison.z + z + dz * fraction;
    });
  }
  for (const [i, { x, side }] of cells.entries()) {
    const grille = new Batch();
    for (let j = -3; j <= 3; j++) grille.box(j * 0.23, 1.27, 0, Math.abs(j) === 3 ? 0.1 : 0.052, 2.54, 0.08, iron);
    for (const y of [0.16, 1.05, 2.49]) grille.box(0, y, 0, 1.45, 0.09, 0.09, iron);
    grille.box(0.55, 1.19, 0, 0.28, 0.36, 0.15, trim);
    slide(grille, x, side * 23.87, -1.53, 0, (w) => cellOpen(w, i));
  }
  for (const door of entrances) {
    for (const s of [-1, 1]) {
      const leaf = new Batch(),
        width = door.width / 2,
        offset = (s * width) / 2;
      const panel = (u, y, w, h, d, color) =>
        door.across ? leaf.box(u, y, 0, w, h, d, color) : leaf.box(0, y, u, d, h, w, color);
      if (door.gate) {
        for (let j = -4; j <= 4; j++) panel(j * 0.23, 2.25, 0.1, 4.5, 0.16, iron);
        for (const y of [0.17, 2.1, 4.35]) panel(0, y, width, 0.22, 0.24, iron);
        panel(0, 0.82, width, 1.2, 0.22, trim);
        panel(0, 1.2, width, 0.17, 0.27, amber);
      } else {
        panel(0, 1.5, width, 3, 0.12, blue);
        panel(0, 2, width - 0.28, 0.64, 0.14, iron);
        panel(0, 2, width - 0.4, 0.53, 0.15, 0x87b4bc);
        panel(-s * 0.6, 1.1, 0.06, 0.45, 0.24, cream);
      }
      const along = offset + (door.across ? door.x : door.z);
      slide(
        leaf,
        door.across ? along : door.x - 0.33,
        door.across ? door.z + 0.3 : along,
        door.across ? s * width : 0,
        door.across ? 0 : s * width,
        (w) => automatic(w, door),
      );
    }
  }
  return {
    signs,
    update(w, dt) {
      meals.visible = w.people.some((n) => n.routine === 'eat');
      for (const move of slides) move(w, dt);
    },
  };
}
