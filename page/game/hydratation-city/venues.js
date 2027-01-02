// The south frontage of the central avenue. Geometry is batched with the
// street furniture. The display vehicles use the normal vehicle renderer.
import * as T from 'three';
import {
  truckingSites,
  truckCompany,
  dealer,
  dealerReturnOffsets,
  armory,
  barberShop,
  barberCounter,
  barberChairs,
  clothingShop,
  clothingCounter,
  clothingRacks,
  clothingDisplays,
  deltaShop,
  venues,
  barTables,
  barWalls,
  loungeTables,
  yards,
  deliveryBay,
  shopWalls,
  interiors,
  facing,
  yardWalls,
  showroom,
  height,
  PI,
} from './world.js';

import { addresses, blackDen, visit } from './addresses.js';
import { workLook } from './work-view.js';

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
    ivoryLight = glow(0xfff0d2),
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
  for (const { x, z, w, d, h, entrance } of truckingSites) {
    const depot = entrance === truckCompany;
    const y = height(x, z),
      front = z - d / 2,
      accent = depot ? amber : ice;
    slab(x, front - 1.65, w + 0.6, 4.3, pavement);
    add(steel, x, y + h / 2, z, w, h, d);
    add(white, x, y + h, z, w + 0.4, 0.22, d + 0.4);
    add(accent, x, y + 4.42, front - 0.2, w, 0.14, 0.45);
    sign(
      depot ? 'NOVA CARGO' : 'MIRA AUTO',
      x,
      y + 5.18,
      front - 0.04,
      8,
      1.25,
      '#182531',
      depot ? '#ffbd53' : '#74e2ed',
    );
    for (const dx of [-4, 4]) {
      const office = depot && dx < 0;
      add(office ? glass : concrete, x + dx, y + 2, front - 0.06, 6, 4, 0.12);
      if (office) {
        for (const edge of [-1, 1]) add(white, x + dx + edge, y + 2, front - 0.16, 0.12, 4, 0.12);
        add(steel, x + dx, y + 3.4, front - 0.85, 6.5, 0.18, 1.8);
        add(accent, x + dx, y + 3.4, front - 1.76, 6.5, 0.18, 0.08);
        for (const side of [-1, 1])
          add(steel, x + dx + side * 0.08, y + 1.32, front - 0.18, 0.06, 0.65, 0.12);
        sign('NOVA CARGO', x + dx, y + 2.45, front - 0.16, 1.8, 0.38, '#ffbd53', '#182531');
        strip(x + dx, y + 0.13, entrance.z, 3.4, 0.22, accent);
      } else {
        for (let i = 1; i < 9; i++) add(steel, x + dx, y + i * 0.44, front - 0.14, 6, 0.04, 0.05);
        add(glass, x + dx, y + 2, front - 0.17, 5, 0.35, 0.05);
        for (const edge of [-3.25, 3.25]) add(accent, x + dx + edge, y + 0.65, front - 0.15, 0.18, 1.3, 0.22);
      }
    }
  }
  for (const wall of shopWalls) {
    const { x, z, w, d } = wall;
    add(wall.glass ? glass : concrete, x, 2.4, z, w, 4.8, d);
    if (wall.glass) {
      const n = Math.ceil(w / 3.2);
      for (let i = 0; i <= n; i++) add(steel, x - w / 2 + (w * i) / n, 2.4, z, 0.105, 4.8, 0.32);
      for (const y of [0.22, 3.9]) add(steel, x, y, z, w, 0.12, 0.32);
    }
  }
  for (const shop of interiors) {
    const { x, z, w, d } = shop, to = facing(shop);
    const front = z + (to * d) / 2, back = z - (to * d) / 2;
    slab(x, (back - to * 15) / 2, w, Math.abs(back + to * 15), pavement);
    add(steel, x, 5.05, z + to, w + 1, 0.52, d + 3);
    add(steel, x, 5.4, front + to * 2.35, w + 1, 1.4, 0.32);
    strip(x, 4.7, front + to * 2.5, w + 1, 0.18, x === dealer.x ? ice : amber);
    for (let j = -w / 2 + 3; j < w / 2; j += 4) {
      for (const k of [-5, 3]) strip(x + j, 4.77, z - to * k, 0.14, 6, white);
      if (Math.abs(j) > w / 2 - 5) add(steel, x + j, 2.4, front + to * 2, 0.27, 4.8, 0.27);
    }
    if (x === dealer.x || x === armory.x)
      add(oak, x, 0.53, x === dealer.x ? 42 : 31, x === dealer.x ? 10 : 14, 1.06, 1.2);
  }
  {
    const { x, z, w, d, entrance } = barberShop;
    const front = z - d / 2, back = z + d / 2;
    const leather = 0x942f30, walnut = 0x623e30, mirror = 0x99c5c9;
    // Two striped poles on the door jambs, visible from either direction.
    const stripes = canvas(256, 512, (c) => {
      c.fillStyle = '#fff4df';
      c.fillRect(0, 0, 256, 512);
      for (let i = -2; i < 9; i++) {
        c.fillStyle = i % 2 ? '#176098' : '#d53740';
        c.beginPath();
        c.moveTo(0, i * 64);
        c.lineTo(256, i * 64 - 128);
        c.lineTo(256, i * 64 - 96);
        c.lineTo(0, i * 64 + 32);
        c.fill();
      }
    });
    const pole = new T.MeshBasicMaterial({ map: stripes });
    for (const s of [-1, 1]) {
      const X = x + s * (entrance / 2 + 0.34);
      add(walnut, X, 2.4, front - 0.18, 0.65, 4.8, 0.36);
      add(pole, X, 2.25, front - 0.64, 0.52, 2.34, 0.52, cylinder);
      for (const y of [1, 3.5]) {
        add(brass, X, y, front - 0.64, 0.65, 0.18, 0.65, cylinder);
        add(steel, X, y, front - 0.4, 0.18, 0.11, 0.47);
      }
      add(white, X, 3.72, front - 0.64, 0.53, 0.53, 0.53, sphere);
      add(walnut, x + s * 7.78, 2.4, z, 0.12, 4.8, d);
      add(brass, x + s * 7.63, 3.74, z, 0.1, 0.06, d);
    }
    // Checkerboard tile, upholstered chairs, mirrors and worktops.
    for (let i = 0; i < w; i++)
      for (let j = 0; j < d; j++)
        strip(x - w / 2 + i + 0.5, 0.03, front + j + 0.5, 1, 1, (i + j) % 2 ? steel : ivory);
    for (const chair of barberChairs) {
      const { x: X, z: Z } = chair, s = Math.sign(X - x);
      add(steel, X, 0.09, Z, 1.05, 0.11, 1.05, cylinder);
      add(brass, X, 0.37, Z, 0.24, 0.55, 0.24, cylinder);
      add(leather, X, 0.64, Z, 0.86, 0.23, 0.87);
      add(leather, X - s * 0.37, 1.03, Z, 0.21, 0.76, 0.86);
      add(leather, X - s * 0.39, 1.49, Z, 0.22, 0.22, 0.52);
      add(steel, X + s * 0.57, 0.37, Z, 0.45, 0.08, 0.69);
      for (const side of [-1, 1]) {
        add(brass, X, 0.76, Z + side * 0.47, 0.09, 0.4, 0.08);
        add(walnut, X, 0.94, Z + side * 0.47, 0.85, 0.11, 0.11);
        add(white, x + s * 7.55, 2.32, Z + side * 1.17, 0.09, 2.48, 0.09);
      }
      add(brass, x + s * 7.64, 2.32, Z, 0.14, 2.52, 2.21);
      add(mirror, x + s * 7.55, 2.32, Z, 0.07, 2.33, 2.04);
      add(oak, x + s * 7.42, 1.05, Z, 0.66, 0.12, 2.75);
    }
    add(walnut, x, 0.57, barberCounter.z, barberCounter.w, 1.06, barberCounter.d);
    add(brass, x, 1.12, barberCounter.z, 4.96, 0.1, 1.3);
    add(steel, x, 2.4, back - 0.26, w - 0.4, 4.8, 0.12);
    sign('✂', x, 2.83, back - 0.35, 10, 2.15, '#fad391', '#213038');
    for (const s of [-1, 1])
      for (const y of [1.1, 1.74, 2.38]) {
        add(oak, x + s * 4.6, y, back - 0.63, 3.4, 0.08, 0.55);
        for (let i = 0; i < 8; i++) {
          const X = x + s * (3.38 + i * 0.35);
          add([leather, ivory, brass, mirror][i % 4], X, y + 0.22, back - 0.64, 0.18, 0.36, 0.18, cylinder);
          add(steel, X, y + 0.44, back - 0.64, 0.11, 0.08, 0.11, cylinder);
        }
      }
  }
  {
    const { x, z, w, d } = clothingShop;
    const back = z + d / 2, front = z - d / 2;
    const pine = 0xc69665, teal = 0x153d40, gold = glow(0xffdfa0);
    const colors = [0xb63635, 0xf17f45, 0xffcc59, ivory, 0x179b90, 0x294c69, steel];
    const hanger = new T.MeshBasicMaterial({ map: canvas(256, 256, (ctx) => {
      ctx.fillStyle = '#153d40';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#ffe5af';
      ctx.lineWidth = 13;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.arc(128, 72, 25, Math.PI, Math.PI * 2.5);
      ctx.lineTo(128, 115);
      ctx.lineTo(226, 176);
      ctx.lineTo(30, 176);
      ctx.lineTo(128, 115);
      ctx.stroke();
    }) });
    for (let i = 0; i < w * 2; i++)
      strip(x - w / 2 + i * 0.5 + 0.25, 0.03, z, 0.497, d, i % 3 ? pine : 0xbc895b);
    add(teal, x, 2.4, back - 0.24, w - 0.4, 4.8, 0.06);
    add(hanger, x, 2.97, back - 0.3, 2.75, 2.75, 1, face, PI);
    add(teal, x, 5.4, front - 2.52, w + 1, 1.4, 0.02);
    for (const s of [-1, 1]) {
      add(hanger, x + s * 6.45, 5.4, front - 2.54, 1.39, 1.39, 1, face, PI);
      add(teal, x + s * 2.17, 2.4, front - 0.12, 0.34, 4.8, 0.18);
      add(gold, x + s * 2.17, 2.4, front - 0.23, 0.08, 4.8, 0.04);
      add(ivory, x + s * 7.76, 2.4, z, 0.08, 4.8, d);
      for (const y of [0.75, 1.34, 1.93, 2.52]) {
        add(pine, x + s * 4.8, y, back - 0.65, 4, 0.08, 0.8);
        for (let i = 0; i < 6; i++)
          for (let j = 0; j < 3; j++)
            add(colors[(i + j + Math.round(y * 3)) % colors.length], x + s * (3.25 + i * 0.62),
              y + 0.103 + j * 0.111, back - 0.69, 0.53, 0.103, 0.56);
      }
    }
    for (const { x: X, z: Z, w, d } of clothingDisplays) {
      add(teal, X, 0.15, Z, w, 0.22, d);
      add(gold, X, 0.24, Z, w + 0.02, 0.035, d + 0.02);
    }
    for (const { x: X, z: Z, w, d } of clothingRacks) {
      add(teal, X, 0.11, Z, w, 0.14, d);
      for (const s of [-1, 1]) add(brass, X + s * 1.73, 1.1, Z, 0.06, 2.02, 0.06);
      add(brass, X, 2.08, Z, w, 0.06, 0.06);
      for (let i = 0; i < 7; i++) {
        const cx = X + (i - 3) * 0.48, color = colors[X < x ? i : 6 - i];
        add(brass, cx, 1.95, Z, 0.022, 0.28, 0.022);
        add(color, cx, 1.29, Z, 0.31, 1.05, 0.49);
        for (const s of [-1, 1])
          add(color, cx, 1.58, Z + s * 0.307, 0.28, 0.44, 0.19, undefined,
            new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -s * 0.42));
      }
    }
    add(teal, x, 0.57, clothingCounter.z, clothingCounter.w, 1.06, clothingCounter.d);
    add(pine, x, 1.12, clothingCounter.z, 4.16, 0.1, 1.3);
    add(steel, x + 1.23, 1.38, clothingCounter.z, 0.55, 0.42, 0.16);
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
  const badges = { lancer: 'EVO IX', supra: 'SUPRA', gtr: 'GT-R', rx7: 'RX-7', car: 'SEDAN', vezel: 'VEZEL', model3: 'MODEL 3', modely: 'MODEL Y', tesla: 'MODEL 3 PERFORMANCE' };
  for (const { x, z, type } of showroom) {
    add(steel, x, 0.038, z, 4.12, 0.06, 6.8);
    for (const s of [-1, 1]) strip(x + 1.99 * s, 0.072, z, 0.055, 6.65, ice);
    add(steel, x + 1.65, 0.64, z - 3.2, 0.08, 1.16, 0.08);
    sign(
      badges[type] ?? type.toUpperCase(),
      x + 1.65,
      1.15,
      z - 3.31,
      type === 'tesla' ? 1.97 : 1.35,
      0.32,
      '#72ffeb',
      '#14242c',
    );
  }
  for (const shift of [-24, 0, 24, ...dealerReturnOffsets]) {
    const x = dx + shift;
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
  // Delta's unmarked corrugated workshop. The room that one enters is elsewhere, so the
  // door, the windows, the gates and what stands behind the glass come from its plan.
  {
    const { x, y, z, w, d, h } = deltaShop, front = z - d / 2, tall = 3.05;
    const room = visit(`I:${addresses.indexOf(blackDen)}:0`);
    const look = workLook(room), { half } = room.entry;
    // From the plan of the room to the map
    const at = (u, v) => [blackDen.cx + blackDen.nz * u + blackDen.nx * v, blackDen.cz - blackDen.nx * u + blackDen.nz * v];
    const put = (color, u, up, v, a, b, c) => { const [X, Z] = at(u, v); add(color, X, y + up, Z, a, b, c); };
    const skin = 0x394444, rib = 0x53615d;
    slab(x, front - 2.1, w + 0.5, 4.6, concrete);
    put(look.carpet, 0, 0.02, -d / 2, w, 0.06, d);
    for (const s of [-1, 1]) put(skin, s * (w / 2 - 0.05), h / 2, -d / 2, 0.1, h, d), put(look.wall, s * (w / 2 - 0.11), tall / 2, -d / 2, 0.02, tall, d - 0.2);
    put(skin, 0, h / 2, -d + 0.05, w, h, 0.1), put(look.wall, 0, tall / 2, -d + 0.11, w - 0.2, tall, 0.02);
    put(look.wall, 0, tall + 0.04, -d / 2, w - 0.2, 0.08, d - 0.2);
    for (const s of [-1, 1]) put(ivoryLight, s * 2.3, tall - 0.02, -3.4, 2.2, 0.04, 0.4);
    put(steel, 0, h, -d / 2, w + 0.6, 0.25, d + 0.6);
    // The front wall around the openings
    const panes = room.windows.filter((o) => o.side === 'front').map((o) => [o.at - o.w / 2, o.at + o.w / 2, o.low, o.high]);
    const holes = [...panes, [-half, half, 0, 2.3]].sort((a, b) => a[0] - b[0]);
    const wall = (u0, u1, y0, y1) => y1 > y0 && u1 > u0 && put(skin, (u0 + u1) / 2, (y0 + y1) / 2, -0.06, u1 - u0, y1 - y0, 0.12);
    let from = -w / 2;
    for (const [u0, u1, low, high] of holes) wall(from, u0, 0, h), wall(u0, u1, 0, low), wall(u0, u1, high, h), (from = u1);
    wall(from, w / 2, 0, h);
    const gates = room.items.filter((o) => o.kind === 'shutter');
    for (let u = -w / 2 + 0.14; u < w / 2; u += 0.42) {
      const gate = gates.some((o) => Math.abs(u - o.x) < o.w / 2 + 0.15), hole = holes.find(([u0, u1]) => u > u0 - 0.12 && u < u1 + 0.12);
      const rise = (y0, y1) => y1 - y0 > 0.1 && put(rib, u, (y0 + y1) / 2, 0.02, 0.08, y1 - y0, 0.05);
      if (gate) rise(3.15, 4.45);
      else if (hole) rise(0, hole[2] - 0.1), rise(hole[3] + 0.1, 4.45);
      else rise(0, 4.45);
    }
    for (const o of gates) {
      for (let i = 0; i < 16; i++) put(i % 2 ? 0x6f767a : 0x7c8488, o.x, 0.09 + i * 0.18, 0.04, o.w, 0.17, 0.06);
      for (const s of [-1, 1]) put(steel, o.x + s * (o.w / 2 + 0.05), 1.5, 0.06, 0.12, 3, 0.14);
      put(steel, o.x, 3, 0.12, o.w + 0.2, 0.26, 0.28), put(look.second, o.x, 0.2, 0.08, o.w, 0.1, 0.02);
    }
    for (const [u0, u1, low, high] of panes) {
      const mid = (u0 + u1) / 2, long = u1 - u0;
      put(glass, mid, (low + high) / 2, -0.06, long, high - low, 0.02);
      for (const u of [u0, u1]) put(steel, u, (low + high) / 2, 0, 0.07, high - low + 0.07, 0.16);
      for (const v of [low, high]) put(steel, mid, v, 0, long + 0.07, 0.07, 0.16);
    }
    // The same door as from the inside
    put(look.accent, 0, 1.13, -0.02, 2 * half - 0.06, 2.24, 0.06);
    for (const [v, tallness] of [[0.6, 0.7], [1.62, 0.9]]) put(0x86401f, 0, v, 0.015, 2 * half - 0.4, tallness, 0.02);
    for (const s of [-1, 1]) put(steel, s * (half + 0.03), 1.15, 0.02, 0.1, 2.3, 0.16);
    put(steel, 0, 2.33, 0.02, 2 * half + 0.16, 0.1, 0.16), put(brass, half - 0.16, 1.05, 0.05, 0.14, 0.03, 0.05);
    put(steel, 0, 2.62, 0.5, 2.2, 0.1, 1), put(amber, 0, 2.55, 0.94, 2, 0.05, 0.06);
    sign('Δ   /   07', x, y + 3.87, front - 0.15, 3.8, 0.94, '#ffbf73', '#182322');
    // What one sees through the glass
    for (const o of room.items) {
      const block = (color, up, high, k = 1, u = 0) => put(color, o.x + u, up + high / 2, o.z, o.w * k, high, o.d * k);
      if (o.kind === 'racking')
        for (let i = 0; i < 3; i++) block(0xd9772f, 0.05 + i * 0.95, 0.1, 0.92), block([0xc9a06d, 0x8fa6ad, 0xb98d5c][i], 0.16 + i * 0.95, 0.55, 0.82);
      else if (o.kind === 'crates') block(0xa97c50, 0, o.h * 0.53), block(0x8f6840, o.h * 0.55, o.h * 0.44, 0.84);
      else if (o.kind === 'workbench') {
        block(look.wood, o.h - 0.08, 0.08), block(0x3a4046, 0.28, 0.04, 0.92);
        for (const s of [-1, 1]) for (const e of [-1, 1]) put(0x3a4046, o.x + s * (o.w / 2 - 0.05), (o.h - 0.08) / 2, o.z + e * (o.d / 2 - 0.05), 0.08, o.h - 0.08, 0.08);
        put(0xc4452f, o.x - o.w * 0.3, o.h + 0.09, o.z, 0.42, 0.18, 0.22), put(0x3a6f9a, o.x + o.w * 0.32, o.h + 0.1, o.z + 0.1, 0.18, 0.2, 0.3);
      } else if (o.kind === 'safe') block(0x3a4a52, 0, o.h);
      else if (o.kind === 'hallsofa') block(look.accent, 0.1, 0.35), put(look.accent, o.x, 0.6, o.z - o.d * 0.35, o.w, 0.5, o.d * 0.25);
    }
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

  for (const wall of yardWalls) {
    const y = height(wall.x, wall.z);
    add(concrete, wall.x, y + 2.6, wall.z, wall.w, 5.2, wall.d);
    add(steel, wall.x, y + 5.22, wall.z, wall.w + 0.12, 0.24, wall.d + 0.12);
  }
  for (const { x, z, streetZ, name } of yards) {
    const y = height(x, z);
    slab(x, z - 1.5, 46, 45, concrete);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        add(steel, x + s * (6.2 + j * 4), y + 2.6, streetZ + 17.63, 0.28, 5.25, 0.38);
        add(steel, x + s * 22.2, y + 2.55, streetZ + 21 + j * 9, 0.3, 5.1, 0.4);
      }
      add(steel, x + s * 6.22, y + 3.27, streetZ + 18, 0.53, 6.54, 0.9);
      for (let j = 0; j < 9; j++)
        add(j % 2 ? steel : amber, x + s * 6.22, y + 0.2 + j * 0.36, streetZ + 17.52, 0.55, 0.36, 0.08);
      strip(x + (s * deliveryBay.w) / 2, y + 0.03, z, 0.16, deliveryBay.d, amber);
      strip(x, y + 0.03, z + (s * deliveryBay.d) / 2, deliveryBay.w, 0.16, amber);
      // Stacked stripped shells and corrugated containers leave the central aisle clear.
      for (let j = 0; j < 3; j++) {
        const X = x + s * 16,
          Z = streetZ + 30 + 10 * j;
        if (j === 1) {
          add(steel, X, y + 1.37, Z, 10, 2.74, 4);
          for (let k = -11; k <= 11; k++) add(0x865338, X + k * 0.42, y + 1.4, Z - 2, 0.14, 2.55, 0.15);
          continue;
        }
        for (let k = 0; k < 3; k++)
          for (const end of [-1, 1]) {
            const u = X + end * 2.37,
              v = y + 0.42 + k * 1.32,
              paint = [0x884833, 0x617779, 0xa4977a][(k + j + (end + 1) / 2) % 3];
            add(paint, u, v, Z, 4.4, 0.76, 1.97);
            add(steel, u, v + 0.59, Z, 2.59, 0.55, 1.74);
            add(paint, u, v + 0.9, Z, 2.45, 0.09, 1.77);
            for (const side of [-1, 1])
              add(steel, u + side * 1.43, v - 0.13, Z - 0.86, 0.59, 0.54, 0.39, sphere);
          }
      }
    }
    add(steel, x, y + 5.86, streetZ + 18, 13, 1.47, 1);
    sign(
      '♻   ' + name.toUpperCase() + '   MOTORS',
      x,
      y + 5.89,
      streetZ + 17.46,
      11,
      1.35,
      '#ffcf5b',
      '#213038',
    );
    sign('M O T O R S', x, y + 3.03, streetZ + 59.55, 10, 1.85, '#ffcf5b', '#213038');
    for (let i = 0; i < 3; i++)
      for (const s of [-1, 1])
        add(amber, x + s * 0.58, y + 0.028, streetZ + 22 + i * 3, 1.5, 0.028, 0.24, undefined, s * 0.57);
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
    sign(name, x, y + 6.35, 26.06, name.includes(' ') ? 20 : 15.5, 2.92, tint, '#17252c');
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
    const lines = name.split(' ');
    lines.forEach((line, i) =>
      sign(line, x, y + 2.78 + (lines.length - 1 - 2 * i) * 0.58, 46.95, 5.6, 1.16, tint, '#15232b'),
    );
  }
  for (const { x, z } of [...barTables, ...loungeTables]) {
    const y = height(x, z);
    add(steel, x, y + 0.54, z, 0.11, 1.08, 0.11, cylinder);
    add(oak, x, y + 1.06, z, 1.23, 0.09, 1.23, cylinder);
    add(amber, x, y + 1.18, z, 0.16, 0.16, 0.16, cylinder);
  }
}
