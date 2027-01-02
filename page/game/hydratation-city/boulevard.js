import { landmarks, blockProps } from './roadside.js';
import { hedge, plazaSeats } from './plazas.js';
import * as T from 'three';
import { snaps } from './thrown.js';
import { channel, bank, height, street, bayOffset, PI, TAU, random } from './world.js';

export function boulevard({
  add,
  breakable,
  tree,
  spray,
  pavement,
  concrete,
  cube,
  cylinder,
  sphere,
  canvas,
  white,
  lights,
  pool,
  poolGeo,
  plates,
}) {
  const steel = 0x2b4049,
    rng = random(116);
  const sign = (bg, draw) =>
    new T.MeshBasicMaterial({
      map: canvas(256, 256, (c) => {
        c.fillStyle = 'white';
        c.fillRect(0, 0, 256, 256);
        c.fillStyle = bg;
        c.fillRect(6, 6, 244, 244);
        c.fillStyle = 'white';
        draw(c);
      }),
    });
  const arrow = sign('#174e92', (c) => {
    c.beginPath();
    c.moveTo(128, 24);
    c.lineTo(214, 126);
    c.lineTo(153, 126);
    c.lineTo(153, 225);
    c.lineTo(103, 225);
    c.lineTo(103, 126);
    c.lineTo(42, 126);
    c.fill();
  });
  const parking = sign('#16549d', (c) => {
    c.font = 'bold 189px sans-serif';
    c.fillText('P', 66, 198);
  });
  const pedestrian = sign('#136398', (c) => {
    c.beginPath();
    c.moveTo(128, 25);
    c.lineTo(240, 220);
    c.lineTo(16, 220);
    c.fill();
    c.strokeStyle = '#172834';
    c.fillStyle = c.strokeStyle;
    c.lineWidth = 13;
    c.beginPath();
    c.arc(141, 97, 12, 0, TAU);
    c.fill();
    c.beginPath();
    c.moveTo(134, 114);
    c.lineTo(118, 159);
    c.lineTo(84, 192);
    c.moveTo(118, 159);
    c.lineTo(150, 193);
    c.moveTo(97, 146);
    c.lineTo(134, 120);
    c.lineTo(160, 147);
    c.stroke();
  });

  const speed = (n) =>
    new T.MeshBasicMaterial({
      map: canvas(256, 256, (c) => {
        c.fillStyle = '#fff9ec';
        c.fillRect(0, 0, 256, 256);
        c.strokeStyle = '#dc3025';
        c.lineWidth = 24;
        c.beginPath();
        c.arc(128, 128, 110, 0, TAU);
        c.stroke();
        c.fillStyle = '#17222c';
        c.font = 'bold 124px sans-serif';
        c.textAlign = 'center';
        c.fillText(String(n), 128, 172);
      }),
    });
  const limits = [speed(40), speed(60)];
  const restricted = new T.MeshBasicMaterial({
    map: canvas(128, 128, (c) => {
      c.fillStyle = 'white';
      c.fillRect(0, 0, 128, 128);
      c.fillStyle = '#1359aa';
      c.strokeStyle = '#d33631';
      c.lineWidth = 12;
      c.beginPath();
      c.arc(64, 64, 54, 0, TAU);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(24, 24);
      c.lineTo(104, 104);
      c.stroke();
    }),
  });
  const grating = new T.MeshStandardMaterial({
    map: canvas(128, 128, (c) => {
      c.fillStyle = '#232528';
      c.fillRect(0, 0, 128, 128);
      c.fillStyle = '#595959';
      for (let i = 0; i < 128; i += 10) c.fillRect(0, i, 128, 4);
    }),
  });
  const face = new T.PlaneGeometry();
  const disk = new T.CircleGeometry(0.5, 32);
  const shaft = new T.CylinderGeometry(0.5, 0.5, 1, 10);
  const lid = new T.MeshStandardMaterial({
    map: canvas(256, 256, (c) => {
      c.fillStyle = '#444548';
      c.fillRect(0, 0, 256, 256);
      c.translate(128, 128);
      c.rotate(0.68);
      c.fillStyle = '#646364';
      for (let i = -12; i <= 12; i++)
        for (let j = -12; j <= 12; j++) c.fillRect(i * 16 + (j % 2) * 8, j * 16, 11, 6);
      for (let r of [24, 94, 111, 124]) {
        c.beginPath();
        c.arc(0, 0, r, 0, TAU);
        c.strokeStyle = '#25282b';
        c.lineWidth = 6;
        c.stroke();
        c.strokeStyle = '#848280';
        c.lineWidth = 1.7;
        c.stroke();
      }
    }),
  });
  const flat = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -PI / 2);
  const post = (x, z, angle, material, width, h, y) => {
    const depth = 0.07;
    add(0x788185, x, y, z, width, h, depth, cube, angle);
    add(material, x + Math.sin(angle) * 0.044, y, z + Math.cos(angle) * 0.044, width, h, 1, face, angle);
  };
  // Avoid a blank verge between the houses and the shops.
  for (const { x, gate } of hedge) {
    const lush = rng() < 0.45;
    if (gate) continue;
    add(0x67564b, x, 0.335, -21, 2.03, 0.67, 1.15);
    spray(x, 0.88, -21, 3.05, 1.33, 1, 3);
    if (lush) spray(x, 0.99, -20.63, 1.42, 0.74, 2, 3);
  }
  for (let x of [-302, -248, -157, -102, 112, 166]) {
    let s = x < -200 ? -1 : 1,
      z = s * 18.9;
    add(steel, x, 0.39, z, 2.51, 0.15, 0.68);
    for (let j = 0; j < 6; j++) add(0x92552e, x, 0.48, z - 0.29 + j * 0.119, 2.57, 0.08, 0.106);
    for (let j of [-1, 1]) add(steel, x + j, 0.21, z, 0.12, 0.45, 0.62);
  }
  // The same bench beside the shops, along the other axis.
  for (const { x, z, y } of plazaSeats) {
    add(steel, x, y + 0.39, z, 0.68, 0.15, 2.51);
    for (let j = 0; j < 6; j++) add(0x92552e, x - 0.29 + j * 0.119, y + 0.48, z, 0.106, 0.08, 2.57);
    for (const j of [-1, 1]) add(steel, x, y + 0.21, z + j, 0.62, 0.45, 0.12);
  }
  // Build the retaining walls and walkway as continuous ribbons. Reuse
  // vertices at every bend so there are no seams between rotated boxes.
  function quayStrip(material, offset1, y1, offset2, y2, extent, openings) {
    const positions = [],
      uv = [],
      indices = [];
    for (const side of [-1, 1]) {
      for (const { z } of channel) {
        if (Math.abs(z) > extent) continue;
        const x = bank(z, side);
        const n = positions.length / 3;
        positions.push(x + side * offset1, y1, z, x + side * offset2, y2, z);
        uv.push(0, z / 6, Math.hypot(offset2 - offset1, y2 - y1) / 6, z / 6);
        if (z === -extent || (openings && street(z - 6.25) < 12.5)) continue;
        indices.push(n - 2, n, n - 1, n - 1, n, n + 1);
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const tile = material.isMaterial ? material.clone() : new T.MeshStandardMaterial({ color: material });
    tile.side = T.DoubleSide;
    add(tile, 0, 0, 0, 1, 1, 1, geometry, 0, 'flat');
  }
  quayStrip(concrete, -0.38, -3.6, -0.38, -0.06, 1600, false);
  quayStrip(concrete, -0.38, -0.06, 0.45, -0.06, 1600, false);
  quayStrip(0xc3b8a4, -0.46, 0.045, 0.68, 0.045, 1600, true);
  quayStrip(0xb7a994, -0.46, -0.12, -0.46, 0.045, 1600, true);
  quayStrip(pavement, 0.55, -0.002, 6.6, -0.002, 1600, true);
  quayStrip(concrete, 6.6, -0.17, 6.6, -0.002, 1600, true);
  // Widen the promenade into a pocket square between each pair of bridges.
  for (let z = -1500; z <= 1500; z += 200)
    for (const side of [-1, 1]) {
      if (Math.abs(z) === 100 && side > 0) continue;
      const x = bank(z, side) + side * 12;
      add(pavement, x, -0.08, z, 16, 0.226, 28);
      for (const k of [-1, 1]) {
        const px = x + side * 3,
          pz = z + 9 * k;
        add(concrete, px, 0.28, pz, 4.4, 0.56, 2.3);
        spray(px, 0.74, pz, 4.4, 1.44, 1, 4);
        for (let t = 0; t < 4; t++) add(0x9e6942, px, 0.49, pz - k * (1.3 + t * 0.15), 4.35, 0.11, 0.138);
        for (const n of [-1, 1]) add(steel, px + n * 1.6, 0.22, pz - 1.5 * k, 0.15, 0.46, 0.51);
      }
    }
  for (let z = -1600; z <= 1600; z += 200) {
    const left = bank(z, -1),
      right = bank(z, 1),
      width = right - left,
      center = (right + left) / 2;
    for (let x = left - 2; x < right + 2; x += 2) {
      const y = height(x + 1, z),
        rise = height(x + 2, z) - height(x, z);
      // Follow the slope below the asphalt. Level steps would rise through it.
      const tilt = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.atan2(rise, 2));
      const long = Math.hypot(2, rise) + 0.03;
      add(concrete, x + 1, y - 0.6, z, long, 0.88, 25.18, cube, tilt);
      for (const side of [-1, 1]) add(steel, x + 1, y - 0.68, z + side * 12.56, long, 0.27, 0.14, cube, tilt);
    }
    // The abutments close the space between the ground and the deck.
    for (const side of [-1, 1])
      for (let v = -10; v <= 10; v += 5) {
        const x = bank(z + v, side) + side * 0.85,
          top = height(x, z) - 0.3;
        add(concrete, x, (top - 0.7) / 2, z + v, 1.1, top + 0.7, 5.04);
      }
    for (const side of [-1, 1]) {
      const x = center + side * width * 0.31,
        y = height(x, z);
      add(concrete, x, (y - 4.7) / 2, z, 3.6, y + 4.1, 23);
      add(steel, x, y - 1.1, z, 6.6, 0.8, 24.35);
    }
  }

  function draw(o) {
    const { kind, x: X, z: Z, y, east, yaw, s, group, ax, az, lx, lz, slot, arterial } = o;
    const side = Math.sign(Z);
    if (kind === 'signal') {
      const yaw = east ? (-s * PI) / 2 : s === 1 ? PI : 0;
      const at = (u, v) =>
        east ? [X + s * (u - 10.1), Z - s * (v - 8.63)] : [X + s * (v - 8.63), Z + s * (u - 10.1)];
      function part(mat, u, v, h, w, H, d, geo = cube) {
        const [px, pz] = at(u, v);
        add(mat, px, y + h, pz, w, H, d, geo, yaw);
      }
      part(steel, 10.1, 5.03, 5.89, 1.23, 0.15, 0.56);
      part(white, 10.1, 5.03, 5.79, 1.11, 0.085, 0.44);
      if (X < 0) {
        const [px, pz] = at(10, 5);
        add(pool, px, y + 0.031, pz, 14, 1, 14, poolGeo, 0, 'flat');
      }
      part(steel, 10.1, 8.63, 2.91, 0.17, 5.82, 0.17, shaft);
      part(steel, 10.1, 8.63, 0.51, 0.32, 1.02, 0.32, shaft);
      for (const h of [5.13, 5.62]) part(steel, 10.1, 6.48, h, 4.48, 0.085, 0.085);
      part(0x20272b, 9.9, 4.97, 5.36, 1.89, 0.73, 0.38);
      for (const i of [-1, 0, 1]) {
        const v = 4.97 + i * 0.56;
        part(0x101619, 9.68, v, 5.36, 0.5, 0.51, 0.1);
        part(lights[group][Number(east)][i + 1], 9.62, v, 5.36, 0.39, 0.39, 1, disk);
        part(steel, 9.53, v, 5.643, 0.52, 0.054, 0.32);
      }
    }

    if (kind === 'parking') {
      add(steel, X, y + 1.43, Z, 0.09, 2.86, 0.09, shaft);
      post(X, Z, yaw ?? -PI / 2, parking, 0.77, 0.77, y + 2.58);
    }
    if (kind === 'crossing') {
      add(steel, X, 2.9, Z, 0.14, 5.8, 0.14, shaft);
      add(white, X, 5.83, Z, 0.75, 0.18, 0.75, shaft);
    }
    if (kind === 'bollard') {
      add(steel, X, 0.42, Z, 0.17, 0.85, 0.17, cylinder);
      add(white, X, 0.82, Z, 0.175, 0.13, 0.175, cylinder);
    }
    if (kind === 'parkLamp') {
      add(steel, X, 2.6, Z, 0.129, 5.2, 0.129, cylinder);
      add(steel, X, 5.15, Z, 0.69, 0.23, 0.69, cylinder);
      add(white, X, 4.94, Z, 0.49, 0.3, 0.49, cylinder);
      if (o.lit && (X < 175 || X > 465)) add(pool, X, y + 0.056, Z, 13, 1, 13, poolGeo, 0, 'flat');
    }
    if (kind === 'avenue' || kind === 'quay') {
      const quay = kind === 'quay',
        H = quay ? 6.82 : 6.42;
      add(0x344149, X, y + H / 2, Z, 0.13, H, 0.13, cylinder);
      add(0x374648, X, y + H - 0.06, Z - side, 0.17, 0.16, 2.2);
      add(white, X, y + H - 0.16, Z - side * (quay ? 1.49 : 1.36), 0.24, 0.1, 1.15);
      if (quay || X < 180 || X > 460)
        add(
          pool,
          X,
          y + 0.056,
          Z - side * (quay ? 2.68 : 1.35),
          quay ? 17 : 14,
          1,
          quay ? 16 : 14,
          poolGeo,
          0,
          'flat',
        );
    }
    if (kind === 'pedestrian') {
      add(steel, X, y + 1.85, Z, 0.098, 3.7, 0.098, shaft);
      post(X, Z, yaw, pedestrian, 0.74, 0.74, y + 3.38);
      if (o.main) post(X, Z, yaw, arrow, 0.55, 0.55, y + 2.68);
    }
    if (o.dx || o.dz) {
      const { dx, dz } = o;
      const rise = height(X + dx, Z + dz) - height(X - dx, Z - dz);
      const rot = new T.Quaternion().setFromEuler(
        new T.Euler(0, dx ? 0 : -PI / 2, Math.atan2(rise, 2 * (dx + dz)), 'YXZ'),
      );
      const bridge = kind !== 'rail';
      for (const h of [0.44, bridge ? 1.05 : 0.94])
        add(steel, X, y + h, Z, 2 * (dx + dz), 0.076, 0.076, cube, rot);
      for (const t of bridge ? [-0.94, 0, 0.94] : [-0.94, 0.94])
        add(
          steel,
          X + t * dx,
          y + (bridge ? 0.53 : 0.5) + (t * rise) / 2,
          Z + t * dz,
          0.076,
          bridge ? 1.12 : 0.99,
          0.076,
          shaft,
        );
      if (kind === 'riverfront')
        for (let u = -1.5; u < 2; u++) add(steel, X + u, y + 0.53, Z, 0.05, 0.91, 0.051);
    }
    if (kind === 'corner') {
      add(steel, X, y + 1.85, Z, 0.098, 3.7, 0.098, shaft);
      add(steel, X, y + 0.31, Z, 0.19, 0.62, 0.19, shaft);
    }
    if (kind === 'limit') {
      const material = slot % 4 === 0 ? restricted : limits[Number(arterial)];
      add(steel, X, y + 1.65, Z, 0.092, 3.3, 0.092, shaft);
      add(steel, X, y + 0.31, Z, 0.19, 0.62, 0.19, shaft);
      add(0x849098, X, y + 3.07, Z, 0.99, 0.99, 1, disk, yaw + PI);
      add(material, X + 0.06 * Math.sin(yaw), y + 3.07, Z + 0.06 * Math.cos(yaw), 0.98, 0.98, 1, disk, yaw);
    }

    if (kind === 'lamp') {
      add(steel, X, y + 3.23, Z, 0.127, 6.46, 0.127, shaft);
      add(steel, X, y + 0.42, Z, 0.24, 0.84, 0.24, shaft);
      add(steel, ax, y + 6.42, az, east ? 0.14 : 1.84, 0.15, east ? 1.84 : 0.14);
      add(white, lx, y + 6.32, lz, east ? 0.27 : 1.22, 0.12, east ? 1.22 : 0.27);
      if (lx < 175 || lx > 465) {
        const tilt = new T.Quaternion().setFromEuler(
          new T.Euler(
            -Math.atan2(height(lx, lz + 3) - height(lx, lz - 3), 6),
            0,
            Math.atan2(height(lx + 3, lz) - height(lx - 3, lz), 6),
          ),
        );
        add(pool, lx, height(lx, lz) + 0.037, lz, 13, 1, 13, poolGeo, tilt, 'flat');
      }
    }
  }
  function place(o) {
    const { kind, x, z, y } = o;
    if ((o.garden && !o.seafront) || kind === 'bush') return;
    if (kind === 'tree') {
      const grow = () => tree(x, z, y, o.k, o.flower, o.distant);
      if (snaps(o)) breakable(o, grow);
      else grow();
      if (o.park)
        for (let m = 0; m < 5; m++)
          spray(79 * Math.sign(x), 0.61, z + m * 1.65, 2.94, 1.5, m === 4 ? 2 : 1, 4);
      if (o.pit) {
        add(steel, x, y + 0.047, z, 1.82, 0.04, 1.82, cube, 0, 'flat');
        add(0x604934, x, y + 0.064, z, 1.66, 0.033, 1.66, cube, 0, 'flat');
      }
    } else if (kind === 'lid') add(lid, x, y + 0.001, z, 0.77, 0.77, 1, disk, flat, 'flat');
    else if (kind === 'grating')
      add(
        grating,
        x,
        y - 0.014,
        z + (o.bay ? bayOffset(x) : 0),
        o.east ? 0.78 : 0.28,
        0.018,
        o.east ? 0.28 : 0.78,
        cube,
        0,
        'flat',
      );
    else
      breakable(o, () => {
        draw(o);
        plates(o);
      });
  }
  landmarks.forEach((o) => o.seafront || place(o));
  return Object.assign((i, j) => blockProps(i, j).forEach(place), { place });
}
