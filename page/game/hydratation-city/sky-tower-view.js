// Draws the lookout tower and the shopping centre at its foot. Every wall, ladder
// and floor is where sky-tower.js says, which is what people bump into and stand on.
import * as T from 'three';
import {
  benches, boutique, brand, centre, column, counters, deck, gates, hall, legAt, legs, mallTop, plants, shaft, sky, skyLift, skyRideState, stops, stores, tables, telescopes, tip, tower, ceiling, guard, atSkyLift,
} from './sky-tower.js';
import { elevatorRide } from './elevators.js';
import { assembly, furnisher, look } from './shop-rooms.js';
import { ladderBy } from './roofs.js';

const { PI, abs, cos, hypot, max, sin } = Math, TAU = 2 * PI;
const copper = 0xbc6a48, bone = 0xe8ddd2, steel = 0x8d989c, dark = 0x2b3840, pale = 0xefeae0, teal = 0x008f7d, deep = 0x006056, oak = 0xb58a5e, leaf = 0x4c7a45, yellow = 0xe0a51c;

export function skyTowerView({ scene, add, flush, canvas, cylinder, sphere, white, entries }) {
  const { x: X, z: Z } = tower, root = new T.Group(), shop = new T.Group();
  root.name = 'sky-tower';
  root.add(shop);
  scene.add(root);
  entries.push({ x: centre.x, z: centre.z, w: centre.w + 5, d: centre.d + 5 });
  const glass = new T.MeshStandardMaterial({ color: 0xbfe0e6, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.2, depthWrite: false, side: T.DoubleSide });
  const metal = (color, more) => new T.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.25, ...more });
  const put = (geometry, material, x, y, z, parent = root, shadow = true) => {
    const o = new T.Mesh(geometry, material);
    o.position.set(X + x, y, Z + z);
    o.castShadow = shadow && !material.transparent;
    o.receiveShadow = !material.transparent;
    parent.add(o);
    return o;
  };
  const box = (c, u, y, v, w, h, d, turn = 0) => add(c, X + u, y, Z + v, w, h, d, undefined, turn);
  const post = (c, u, y, v, w, h, d = w) => add(c, X + u, y, Z + v, w, h, d, cylinder);
  const bar = (c, a, b, thick) => {
    const way = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), long = way.length();
    add(c, X + (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Z + (a[2] + b[2]) / 2, thick, long, thick, cylinder, new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize()));
  };
  // A flat plate with round or square holes, `h` thick, its top at y.
  const plate = (outline, holes, h) => {
    const shape = new T.Shape(outline);
    shape.holes = holes.map((q) => new T.Path(q));
    return new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }).rotateX(PI / 2);
  };
  const round = (r, n = 64) => Array.from({ length: n }, (_, i) => new T.Vector2(r * cos((i * TAU) / n), r * sin((i * TAU) / n)));
  const square = (u, v, w, d) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new T.Vector2(u + (a * w) / 2, v + (b * d) / 2));
  const tube = (r, h, open = true) => new T.CylinderGeometry(r, r, h, 64, 1, open);

  // ------------------------------------------------------------- The shopping centre
  const { west, east, north, south, arm, gate } = hall, half = shaft.half, mid = (north + south) / 2;
  const sky0 = 9.6; // the round skylight, so that the tower is seen from inside
  const stone = metal(0xc9c2b4, { metalness: 0, roughness: 0.5 });
  {
    const map = canvas(512, 512, (c) => {
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) (c.fillStyle = (i + j) % 2 ? '#d8d2c5' : '#cbc4b5'), c.fillRect(i * 128, j * 128, 126, 126);
    });
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(centre.w / 4, centre.d / 4);
    const ground = put(new T.PlaneGeometry(centre.w, centre.d).rotateX(-PI / 2), new T.MeshStandardMaterial({ map, roughness: 0.35 }), 0, 0.045, mid);
    ground.castShadow = false;
  }
  put(plate(square(0, mid, centre.w + 1.6, centre.d + 1.6), [round(sky0)], mallTop - ceiling), metal(pale, { metalness: 0, roughness: 0.8 }), 0, mallTop, 0);
  put(new T.CylinderGeometry(3.2, sky0, 2.6, 48, 1, true), glass, 0, mallTop + 1.3, 0);
  for (let i = 0; i < 16; i++) { const a = (i * TAU) / 16; bar(steel, [sky0 * cos(a), mallTop, sky0 * sin(a)], [3.2 * cos(a), mallTop + 2.6, 3.2 * sin(a)], 0.09); }
  put(new T.TorusGeometry(3.2, 0.1, 8, 48).rotateX(PI / 2), metal(copper), 0, mallTop + 2.6, 0);
  put(new T.TorusGeometry(sky0, 0.14, 8, 64).rotateX(PI / 2), metal(copper), 0, mallTop + 0.05, 0);
  // Outside: glass between slim pillars, a stone foot, the copper band above
  const facade = (alongX, at, from, to) => {
    const long = to - from, middle = (from + to) / 2, n = Math.max(1, Math.round(long / 2.3));
    const o = put(new T.BoxGeometry(alongX ? long : 0.06, ceiling - 0.5, alongX ? 0.06 : long), glass, alongX ? middle : at, (ceiling + 0.5) / 2, alongX ? at : middle, root, false);
    o.renderOrder = 2;
    alongX ? box(stone, middle, 0.25, at, long, 0.5, 0.3) : box(stone, at, 0.25, middle, 0.3, 0.5, long);
    for (let i = 0; i <= n; i++) { const q = from + (i * long) / n; alongX ? box(dark, q, ceiling / 2, at, 0.12, ceiling, 0.24) : box(dark, at, ceiling / 2, q, 0.24, ceiling, 0.12); }
    alongX ? box(dark, middle, 3.1, at, long, 0.1, 0.16) : box(dark, at, 3.1, middle, 0.16, 0.1, long);
  };
  for (const u of [west, east]) facade(false, u, north, -gate), facade(false, u, gate, south);
  for (const v of [north, south]) facade(true, v, west, -gate), facade(true, v, gate, east);
  for (const s of [-1, 1]) {
    box(copper, 0, mallTop + 0.1, s < 0 ? north - 0.85 : south + 0.85, centre.w + 1.8, 1, 0.14);
    box(copper, s * (east + 0.85), mallTop + 0.1, mid, 0.14, 1, centre.d + 1.8);
  }
  const name = (text, w, h, back, ink, font = '800 104px system-ui') => new T.MeshBasicMaterial({
    map: canvas(Math.round((w / h) * 160), 160, (c) => {
      const { width } = c.canvas;
      c.fillStyle = back, c.fillRect(0, 0, width, 160);
      c.fillStyle = ink, c.font = font, c.textAlign = 'center', c.textBaseline = 'middle';
      c.letterSpacing = '12px', c.fillText(text, width / 2, 86, width - 30);
    }),
  });
  const board = name(brand, 7, 1.3, '#006056', '#ffffff');
  for (const { u, v, nx, nz } of gates) {
    const o = put(new T.PlaneGeometry(7, 1.3), board, u + nx * 1.1, mallTop + 0.1, v + nz * 1.1, root, false);
    o.rotation.y = Math.atan2(nx, nz);
    nx ? box(deep, u + nx * 1, mallTop + 0.1, v, 0.16, 1.5, 7.2) : box(deep, u, mallTop + 0.1, v + nz * 1, 7.2, 1.5, 0.16);
    // The canopy and the frame of the entrance
    nx ? box(pale, u + nx * 1.4, 3.35, v, 2.6, 0.14, 2 * gate + 0.8) : box(pale, u, 3.35, v + nz * 1.4, 2 * gate + 0.8, 0.14, 2.6);
    for (const s of [-1, 1]) nx ? box(copper, u, ceiling / 2, v + s * gate, 0.4, ceiling, 0.24) : box(copper, u + s * gate, ceiling / 2, v, 0.24, ceiling, 0.4);
    const pane = put(new T.PlaneGeometry(2 * gate, ceiling - 3.4), glass, u, (ceiling + 3.4) / 2, v, root, false);
    pane.rotation.y = nx ? PI / 2 : 0;
    for (const s of [-0.85, 0.85]) post(steel, u + (nx ? 0 : s), 0.45, v + (nx ? s : 0), 0.2, 0.9);
  }
  // The lamps of the hall. A white strip becomes a lamp by night, see view.js.
  for (const s of [-1, 1]) {
    for (const u of [5.6, 11]) box(white, s * u, ceiling - 0.08, 0, 1.6, 0.06, 0.4);
    for (const v of [-11.6, -15]) box(white, s * 2.4, ceiling - 0.08, v, 1.6, 0.06, 0.4);
  }
  for (const u of [-9.5, 9.5]) for (const v of [-8.5, -13.5, 8]) box(white, u, ceiling - 0.08, v, 2.6, 0.06, 0.5);

  // ------------------------------------------------------------------------ The shops
  const { put: piece, build } = assembly();
  for (const o of stores) {
    const { id, u, s, w, front, back, door, shop: of, open } = o, dir = back > front ? 1 : -1, tint = of?.tint ?? (id === 'clothes' ? '#153d40' : '#b94722'), side = s * arm;
    const L = w / 2, d = abs(back - front), v = (front + back) / 2, palette = of ? look(of) : { wall: id === 'clothes' ? 0xefe7da : 0xf0e6d0 };
    const title = name(of?.name ?? o.name, w, 0.9, tint, of?.ink ?? '#fff1cf');
    const sign = put(new T.PlaneGeometry(w, 0.9), title, u, 3.75, front - dir * 0.14, root, false);
    sign.rotation.y = dir > 0 ? PI : 0;
    box(new T.Color(tint).getHex(), u, 3.75, front, w, 1, 0.24);
    box(pale, u, (4.25 + ceiling) / 2, front, w, ceiling - 4.25, 0.14);
    // A floor of its own and the wall at the back
    add({ books: 0x8e6544, electronics: 0x3d4148, clothes: 0xc69665, food: 0xb8a387 }[id], X + u, 0.056, Z + v, w, 0.02, d, undefined, 0, 'flat');
    box(palette.wall, u, 1.7, back - dir * 0.24, w - 0.2, 3.4, 0.1);
    if (open) continue;
    box(palette.wall, side, ceiling / 2, v, 0.16, ceiling, d);
    for (const [a, b] of [[-L, door - 1.1], [door + 1.1, L]]) if (b > a) {
      const pane = put(new T.PlaneGeometry(b - a, 3.2), glass, u + (a + b) / 2, 1.65, front, root, false);
      pane.renderOrder = 2;
      box(dark, u + (a + b) / 2, 0.1, front, b - a, 0.2, 0.14);
    }
    for (const q of [door - 1.1, door + 1.1]) box(dark, u + q, 1.63, front, 0.1, 3.25, 0.16);
    if (!of) continue;
    const draw = furnisher((shape, color, matrix, glow) => piece(shape, color, matrix.premultiply(new T.Matrix4().makeTranslation(X + u, 0.06, Z + front)), glow), palette, of.id);
    for (const q of o.items) draw(q);
  }
  build(shop, (o, glow) => { o.castShadow = false; o.receiveShadow = !glow; });
  const colors = [0xb63635, 0xf17f45, 0xffcc59, 0xf4ecdd, 0x179b90, 0x294c69, 0x7f8c8a];
  boutique.rails.forEach(({ u, v, d }, n) => {
    for (const s of [-1, 1]) box(steel, u, 0.75, v + s * (d / 2 - 0.05), 0.05, 1.5, 0.05);
    box(steel, u, 1.5, v, 0.05, 0.05, d);
    for (let i = 0; i < 9; i++) box(colors[(i + n * 2) % 7], u, 1, v - d / 2 + 0.2 + i * 0.2, 0.44, 0.84, 0.09);
  });
  for (const { u, v, w, d } of boutique.tables) {
    box(oak, u, 0.42, v, w, 0.84, d);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) box(colors[(i * 2 + j) % 7], u - 0.6 + i * 0.4, 0.89 + j * 0.09, v, 0.34, 0.08, 0.46);
  }
  for (const { u, v, w, d } of boutique.counter) box(0x153d40, u, 0.53, v, w, 1.06, d), box(oak, u, 1.09, v, w + 0.1, 0.06, d + 0.1), box(dark, u + 0.8, 1.3, v, 0.5, 0.36, 0.06);
  boutique.dolls.forEach(({ u, v }, i) => {
    post(dark, u, 0.05, v, 0.5, 0.1), post(steel, u, 0.5, v, 0.05, 0.9);
    add(colors[i * 4], X + u, 1.22, Z + v, 0.42, 0.66, 0.26, sphere), add(0x294c69, X + u, 0.82, Z + v, 0.36, 0.5, 0.26, sphere), add(pale, X + u, 1.68, Z + v, 0.19, 0.25, 0.21, sphere);
  });
  const menu = { hotdog: ['HOT DOG', '#b94722'], candy: ['CANDY', '#a8506c'], soda: ['SODA', '#115884'] };
  for (const { kind, u, v, w, d } of counters) {
    const [text, tint] = menu[kind], tone = new T.Color(tint).getHex();
    box(tone, u, 0.53, v, w, 1.06, d), box(pale, u, 1.09, v, w + 0.06, 0.07, d + 0.1);
    box(tone, u, 2.75, v, w, 0.7, 0.3);
    const o = put(new T.PlaneGeometry(w - 0.1, 0.6), name(text, w, 0.6, tint, '#fff6e0'), u, 2.75, v - 0.17, root, false);
    o.rotation.y = PI;
    for (let i = 0; i < 4; i++) {
      const at = u - 0.9 + i * 0.3;
      if (kind === 'hotdog') add(0xd9a35c, X + at, 1.19, Z + v - 0.1, 0.14, 0.12, 0.34, sphere), add(0xa33a26, X + at, 1.24, Z + v - 0.1, 0.07, 0.08, 0.38, sphere);
      else if (kind === 'candy') add([0xe07f9a, 0xe0b04a, 0x7fa83f, 0x5fa8c9][i], X + at, 1.28, Z + v - 0.1, 0.22, 0.28, 0.22, sphere);
      else post([0xb8302c, 0xe8a33a, 0x5f9f4a, 0x2f6c94][i], at, 1.25, v - 0.1, 0.11, 0.26);
    }
    box(steel, u + 0.8, 1.35, v + 0.05, 0.5, 0.46, 0.4);
  }
  for (const { u, v } of tables) {
    post(oak, u, 0.74, v, 0.9, 0.05), post(dark, u, 0.38, v, 0.08, 0.72), post(dark, u, 0.07, v, 0.5, 0.04);
  }
  for (const { u, v, w, d, h } of benches) box(oak, u, h - 0.04, v, w, 0.08, d), [-1, 1].forEach((s) => box(dark, u, (h - 0.04) / 2, v + s * (d / 2 - 0.3), w - 0.1, h - 0.08, 0.08));
  for (const { u, v } of plants) {
    post(0xcfc8b8, u, 0.32, v, 0.76, 0.56);
    for (let i = 0; i < 7; i++) add(leaf, X + u + 0.24 * cos(i * 2.4), 0.85 + (i % 3) * 0.3, Z + v + 0.24 * sin(i * 2.4), 0.5, 0.75, 0.5, sphere);
  }

  // ------------------------------------------------------- The legs and the shaft
  for (const { c, s } of legs) {
    bar(bone, [legAt(0) * c, 0, legAt(0) * s], [legAt(69.6) * c, 69.6, legAt(69.6) * s], 1.02);
    post(copper, legAt(0.5) * c, 0.3, legAt(0.5) * s, 1.3, 0.5);
  }
  for (const y of [14, 31, 51]) put(new T.TorusGeometry(legAt(y), 0.28, 10, 64).rotateX(PI / 2), metal(y === 31 ? 0xd6d4cb : copper), 0, y, 0);
  for (const a of [-1, 1]) for (const b of [-1, 1]) box(steel, a * half, deck.ceiling / 2, b * half, 0.14, deck.ceiling, 0.14);
  for (let y = shaft.height + 0.1; y < deck.ceiling; y += y < 4 ? 3.3 : 4.6) {
    if (y > deck.y - 1.6 && y < deck.y + shaft.height) continue;
    for (const s of [-1, 1]) box(steel, 0, y, s * half, 2 * half, 0.1, 0.1), box(steel, s * half, y, 0, 0.1, 0.1, 2 * half);
  }
  for (const [u, v, turn] of [[half, 0, PI / 2], [0, -half, 0], [0, half, 0]]) put(new T.PlaneGeometry(2 * half, deck.ceiling), glass, u, deck.ceiling / 2, v, root, false).rotation.y = turn;
  // Above and beside the two doors
  const level = (from, to) => { const o = put(new T.PlaneGeometry(2 * half, to - from), glass, -half, (from + to) / 2, 0, root, false); o.rotation.y = PI / 2; };
  level(shaft.height, deck.y), level(deck.y + shaft.height, deck.ceiling);
  for (const y of stops) {
    for (const s of [-1, 1]) {
      box(copper, -half, y + shaft.height / 2, s * shaft.door, 0.18, shaft.height, 0.1);
      box(pale, -half, y + shaft.height / 2, (s * (half + shaft.door)) / 2, 0.06, shaft.height, half - shaft.door);
    }
    box(copper, -half, y + shaft.height + 0.06, 0, 0.18, 0.14, 2 * shaft.door + 0.2);
    box(dark, -half - 0.08, y + 1.15, shaft.door + 0.24, 0.05, 0.28, 0.12), box(0xffc451, -half - 0.11, y + 1.15, shaft.door + 0.24, 0.02, 0.07, 0.07);
  }

  // ---------------------------------------------------------------- The lookout
  const shaftHole = square(0, 0, 2 * half - 0.1, 2 * half - 0.1), floor = metal(0xa9835b, { metalness: 0, roughness: 0.6 });
  const crown = metal(0xdedfd8, { metalness: 0.05 });
  put(new T.CylinderGeometry(deck.r, 5, 1.4, 64, 1, true), metal(0xdedfd8, { metalness: 0.05, side: T.DoubleSide }), 0, deck.y - 0.7, 0);
  put(plate(round(deck.r), [shaftHole], 0.12), floor, 0, deck.y, 0);
  put(plate(round(5), [shaftHole], 0.1), crown, 0, deck.y - 1.3, 0);
  for (const [r, c] of [[6.3, 0x8a6746], [3.4, 0x8a6746]]) put(new T.RingGeometry(r, r + 0.12, 64).rotateX(-PI / 2), metal(c), 0, deck.y + 0.012, 0, root, false);
  put(new T.TorusGeometry(deck.r - 0.05, 0.2, 10, 72).rotateX(PI / 2), metal(copper), 0, deck.y - 0.05, 0);
  const band = put(tube(deck.glass, deck.ceiling - deck.y), glass, 0, (deck.y + deck.ceiling) / 2, 0, root, false);
  band.renderOrder = 3;
  for (let i = 0; i < 24; i++) { const a = ((i + 0.5) * TAU) / 24; post(0xd9dcd8, deck.glass * cos(a), (deck.y + deck.ceiling) / 2, deck.glass * sin(a), 0.09, deck.ceiling - deck.y); }
  // A handrail at the glass, and a foot of steel
  put(new T.TorusGeometry(deck.glass - 0.22, 0.035, 8, 72).rotateX(PI / 2), metal(copper), 0, deck.y + 1.05, 0);
  put(tube(deck.glass, 0.14), metal(dark, { side: T.DoubleSide }), 0, deck.y + 0.07, 0);
  for (const { u, v, a } of telescopes) {
    post(dark, u, deck.y + 0.05, v, 0.42, 0.1), post(steel, u, deck.y + 0.6, v, 0.1, 1.1);
    bar(teal, [u - 0.28 * cos(a), deck.y + 1.3, v - 0.28 * sin(a)], [u + 0.3 * cos(a), deck.y + 1.24, v + 0.3 * sin(a)], 0.2);
  }
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * TAU) / 8; box(white, 5.4 * cos(a), deck.ceiling - 0.05, 5.4 * sin(a), 0.9, 0.05, 0.3, -a + PI / 2); }
  // Its roof, with the hatch of each ladder
  const [first, second] = sky.ladders, hatch = { w: 1, d: 0.95 }, at = (l) => l.x - X - l.nx * 0.02;
  put(plate(round(deck.r), [square(at(first), 0, hatch.w, hatch.d)], deck.top - deck.ceiling), crown, 0, deck.top, 0);
  put(new T.TorusGeometry(deck.r, 0.2, 10, 72).rotateX(PI / 2), metal(copper), 0, deck.top - 0.1, 0);
  const fence = (r, y, n) => {
    for (const h of [0.12, 1.05, guard]) put(new T.TorusGeometry(r, h > 1 ? 0.045 : 0.03, 8, 64).rotateX(PI / 2), metal(h === 1.05 ? copper : steel), 0, y + h, 0);
    for (let i = 0; i < n; i++) { const a = (i * TAU) / n; post(steel, r * cos(a), y + guard / 2, r * sin(a), i % 6 ? 0.03 : 0.07, guard); }
  };
  fence(deck.r - 0.08, deck.top, 120);

  // ------------------------------------------------------------------- The mast
  for (const { r, from, to } of column) post(r > 0.5 ? 0xb2b9bb : 0x53585e, 0, (from + to) / 2, 0, 2 * r, to - from);
  put(new T.ConeGeometry(0.78, 1.2, 24), metal(copper), 0, column[1].from + 0.5, 0);
  put(new T.CylinderGeometry(1.5, 1.7, 0.3, 32), metal(copper), 0, deck.top + 0.1, 0);
  put(plate(round(tip.r, 40), [square(at(second), 0, hatch.w, hatch.d)], 0.14), metal(0xb7bcb9), 0, tip.y, 0);
  for (let i = 0; i < 6; i++) { const a = ((i + 0.5) * TAU) / 6; bar(steel, [0.2 * cos(a), tip.y - 2.2, 0.2 * sin(a)], [(tip.r - 0.2) * cos(a), tip.y - 0.15, (tip.r - 0.2) * sin(a)], 0.09); }
  fence(tip.r - 0.06, tip.y, 42);
  // Hoops behind the back of whoever climbs the mast
  const hoop = new T.TorusGeometry(0.46, 0.022, 6, 20, PI).rotateX(PI / 2).rotateY(PI / 2), hoops = metal(yellow);
  const back = second.x - X;
  for (let y = deck.top + 2.6; y < tip.y - 0.5; y += 1.5) put(hoop, hoops, back, y, 0);
  for (const a of [-0.9, 0, 0.9]) bar(yellow, [back + 0.46 * cos(a), deck.top + 2.6, 0.46 * sin(a)], [back + 0.46 * cos(a), tip.y - 0.6, 0.46 * sin(a)], 0.035);
  // The lids open for whoever is on the way through
  const lids = sky.ladders.map((l, i) => {
    const hinge = new T.Group(), y = i ? tip.y : deck.top;
    hinge.position.set(X + at(l), y + 0.02, Z - hatch.d / 2);
    const lid = new T.Mesh(new T.BoxGeometry(hatch.w, 0.05, hatch.d), metal(yellow));
    lid.position.z = hatch.d / 2;
    lid.castShadow = true;
    hinge.add(lid);
    root.add(hinge);
    return { hinge, l, open: 0 };
  });
  const lamp = new T.MeshBasicMaterial({ color: 0xff3b2f });
  put(new T.SphereGeometry(0.34, 16, 12), lamp, 0, tip.mast, 0, root, false);

  // --------------------------------------------------------------- The cabin
  const cabin = new T.Group(), inner = half - 0.1, leaves = [];
  root.add(cabin);
  const part = (w, h, d, m, u, y, v) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(u, y, v); o.receiveShadow = true; cabin.add(o); return o; };
  part(2 * inner, 0.1, 2 * inner, metal(0x4c3e33), 0, 0.01, 0);
  part(2 * inner, 0.1, 2 * inner, metal(0xe9e6da), 0, shaft.height + 0.2, 0);
  part(0.5, 0.02, 0.5, new T.MeshBasicMaterial({ color: 0xfffdf2 }), 0, shaft.height + 0.14, 0);
  const brass = metal(0xc19552, { metalness: 0.5 });
  for (const s of [-1, 1]) part(2 * inner - 0.3, 0.06, 0.06, brass, 0, 0.95, s * (inner - 0.1));
  part(0.06, 0.06, 2 * inner - 0.3, brass, inner - 0.1, 0.95, 0);
  for (const a of [-1, 1]) for (const b of [-1, 1]) part(0.07, shaft.height + 0.2, 0.07, metal(dark), a * (inner - 0.03), (shaft.height + 0.2) / 2, b * (inner - 0.03));
  const pane = new T.MeshStandardMaterial({ color: 0x9fc3cb, roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.45 });
  // The doors of both stops. They stay shut where the cabin is not.
  for (const [stop, y] of stops.entries()) for (const s of [-1, 1]) {
    const o = put(new T.BoxGeometry(0.05, shaft.height, shaft.door), pane, -half + 0.06, y + shaft.height / 2, 0, root, false);
    leaves.push({ o, s, stop });
  }
  flush(root);
  let open = 0;
  return {
    update(w, p, q, tick, delta, day, reach) {
      const far = hypot(q.x - X, q.z - Z);
      root.visible = far < max(reach, 700);
      shop.visible = far < 75 && q.y < 30;
      if (!root.visible) return;
      lamp.color.setHex(day < 0.5 && (w.tick / 30) % 2 > 1 ? 0x4a0e0a : 0xff3b2f);
      const ease = 1 - Math.exp(-delta * 5), mine = elevatorRide(w, p), people = Object.values(w.players).filter((o) => o.online !== false);
      // One's own ride, or the cabin waits where one is.
      const ride = mine?.id === skyLift && mine, state = ride && skyRideState(ride, tick);
      const y = state ? q.y : q.y > deck.y - 20 ? deck.y : 0;
      cabin.position.set(X, y, Z);
      const near = !ride && people.some((o) => atSkyLift(o) && abs(o.y - y) < 1);
      open = state ? state.doors : open + (near - open) * ease;
      for (const { o, s, stop } of leaves) o.position.z = Z + s * shaft.door * (0.5 + 0.96 * (abs(y - stops[stop]) < 0.3 ? open : 0));
      for (const lid of lids) {
        const busy = [...people, ...(w.force?.officers ?? [])].some((o) => o.climb && ladderBy(o.climb.on) === lid.l && o.y > lid.l.top - 3.4);
        lid.open += (busy - lid.open) * ease;
        lid.hinge.rotation.x = -1.9 * lid.open;
      }
    },
  };
}
