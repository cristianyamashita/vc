// Draws the bars, their streets and the skate park. Where everything stands comes from
// bar-quarter.js and skatepark.js, which are also what people bump into and sit on.
import * as T from 'three';
import { areas, bars, blocks, decor, gates, headroom, roofTops, seats, spot, strings, tables, walls } from './bar-quarter.js';
import { columns, coping, heights, middle, pieces, pointOf, rows, skatepark, step } from './skatepark.js';
import { openGround } from './building-parking-view.js';
import { height, naturalHeight, random } from './world.js';

const { PI, abs, atan2, ceil, cos, floor, hypot, max, min, round, sin } = Math;
const steel = 0x2b3238, oak = 0x9a623c, dark = 0x33231d, brass = 0xc9973f, cream = 0xefe4cd, leaf = 0x4c7a45;
const up = new T.Vector3(0, 1, 0), from = new T.Vector3(), along = new T.Vector3();
// Holes in the lawn, where this paving and the ditch are instead
export const openings = [...areas, skatepark];

// The looks of the blocks: walls, frames, eaves, awnings
const looks = {
  japan: { wall: [0x4a3a33, 0x5b4a3f, 0x3b3f45], base: 0x4b3024, frame: 0x2a1c16, inside: 0xb98d5f, floor: 0x6a4631, ceiling: 0x4a3427 },
  china: { wall: [0x8f2f28, 0xa9473a, 0x6d2a2c], base: 0x7d1f1c, frame: 0xc9973f, inside: 0xd8b37a, floor: 0x7a3b2c, ceiling: 0x5d2620 },
  west: { wall: [0x8c4a38, 0xd9ccb2, 0x7a5a48], base: 0x27443c, frame: 0x1d2b2a, inside: 0xd9c6a4, floor: 0x8a6a4c, ceiling: 0xe3d8c3 },
};
const eaves = { dark: [0x363c44, 0x59626c], green: [0x1f6b52, 0xd9a441], red: [0x9c2a22, 0xd9a441], brick: [0xcbbfa6, 0xe4dac4], cream: [0x7a5a48, 0xcbbfa6] };

// Each name once across and once from top to bottom, all in two pictures
function signboards(canvas) {
  const size = 2048, W = 512, H = 92, V = 128, L = 340;
  const paint = (b) => {
    const glow = '#' + b.color.toString(16).padStart(6, '0');
    if (b.west) return b.id % 3 === 0 ? ['#1d2b2a', '#f3dcae'] : b.id % 3 === 1 ? ['#5b1f1c', '#ffe6b8'] : ['#10202e', glow];
    return b.block.style === 'china' ? (b.id % 2 ? ['#a11d17', '#ffd75e'] : ['#1a1214', glow]) : [['#17191d', glow], ['#f4e9d2', '#a1241c'], ['#3a2217', '#ffe2ad']][b.id % 3];
  };
  const flat = canvas(size, size, (c) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const b of bars) {
      const x = (b.id % 4) * W, y = floor(b.id / 4) * H, [bg, ink] = paint(b), first = b.west || b.big ? b.name : b.second, second = b.west || b.big ? b.second : b.name;
      c.fillStyle = bg;
      c.fillRect(x, y, W, H);
      c.strokeStyle = c.fillStyle = ink;
      c.lineWidth = 3;
      c.strokeRect(x + 5, y + 5, W - 10, H - 10);
      c.font = `900 46px ${b.west ? 'Georgia, serif' : '"Hiragino Mincho ProN", "Yu Mincho", serif'}`;
      c.fillText(first, x + W / 2, y + 37, W - 40);
      c.font = '700 20px system-ui';
      c.fillText(second, x + W / 2, y + 73, W - 60);
    }
  });
  const tall = canvas(size, size, (c) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const b of bars) {
      const x = (b.id % 16) * V, y = floor(b.id / 16) * L, [bg, ink] = paint(b);
      c.fillStyle = bg;
      c.fillRect(x, y, V, L);
      c.strokeStyle = c.fillStyle = ink;
      c.lineWidth = 5;
      c.strokeRect(x + 6, y + 6, V - 12, L - 12);
      const letters = [...(b.west ? b.name : b.second)].filter((o) => o !== ' ').slice(0, 7), pitch = min(74, (L - 40) / letters.length);
      c.font = `900 ${min(78, pitch * 0.98)}px ${b.west ? 'Georgia, serif' : '"Hiragino Mincho ProN", "Yu Mincho", serif'}`;
      letters.forEach((o, i) => c.fillText(o, x + V / 2, y + L / 2 + (i - (letters.length - 1) / 2) * pitch, V - 30));
    }
  });
  const part = (x, y, w, h) => [x / size, 1 - (y + h) / size, (x + w) / size, 1 - y / size];
  return { flat, tall, across: (b) => part((b.id % 4) * W, floor(b.id / 4) * H, W, H), down: (b) => part((b.id % 16) * V, floor(b.id / 16) * L, V, L) };
}
// Many upright rectangles in one mesh. (nx, nz) is the way each one looks.
function sheets() {
  const position = [], uv = [], normal = [], index = [];
  return {
    add(x, y, z, w, h, nx, nz, [a, b, c, d] = [0, 0, 1, 1]) {
      const n = position.length / 3, rx = (nz * w) / 2, rz = (-nx * w) / 2;
      position.push(x - rx, y - h / 2, z - rz, x + rx, y - h / 2, z + rz, x + rx, y + h / 2, z + rz, x - rx, y + h / 2, z - rz);
      uv.push(a, b, c, b, c, d, a, d);
      for (let i = 0; i < 4; i++) normal.push(nx, 0, nz);
      index.push(n, n + 1, n + 2, n, n + 2, n + 3);
    },
    mesh(material, parent) {
      if (!index.length) return;
      const g = new T.BufferGeometry();
      for (const [name, list, size] of [['position', position, 3], ['normal', normal, 3], ['uv', uv, 2]]) g.setAttribute(name, new T.Float32BufferAttribute(list, size));
      g.setIndex(index);
      const o = new T.Mesh(g, material);
      parent.add(o);
      return o;
    },
  };
}
// Stone slabs for Asiatown, red cobbles for the western street. 4 m to a side.
function pattern(canvas, style) {
  const map = canvas(512, 512, (c) => {
    const rng = random(style === 'asia' ? 91 : 47);
    c.fillStyle = style === 'asia' ? '#5f5b57' : '#5c4a40';
    c.fillRect(0, 0, 512, 512);
    const tone = (r, g, b) => { const k = 0.86 + rng() * 0.26; return `rgb(${r * k},${g * k},${b * k})`; };
    if (style === 'asia') for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) {
      c.fillStyle = tone(146, 139, 130);
      c.fillRect(i * 128 + (j % 2) * 64 + 1.5, j * 64 + 1.5, 125, 61);
      // The slab that goes over the edge comes back on the other side.
      if (j % 2 && i === 3) c.fillRect(-64 + 1.5, j * 64 + 1.5, 125, 61);
    } else for (let j = 0; j < 20; j++) for (let i = 0; i < 20; i++) {
      c.fillStyle = (floor(i / 10) + floor(j / 10)) % 2 ? tone(158, 116, 96) : tone(150, 132, 114);
      c.fillRect(i * 25.6 + 1, j * 25.6 + 1, 23.6, 23.6);
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return new T.MeshStandardMaterial({ map, roughness: 0.88 });
}

export function barQuarterView({ scene, add, flush, canvas, cylinder, sphere, white, entries, pool, poolGeo }) {
  const root = new T.Group();
  root.name = 'bar-quarter';
  scene.add(root);
  entries.push(...areas, skatepark);
  const glow = (color, more) => new T.MeshBasicMaterial({ color, ...more });
  const neon = new Map(), lit = (color) => { if (!neon.has(color)) neon.set(color, glow(color)); return neon.get(color); };
  const amber = lit(0xffbd53), red = lit(0xf2432c), paper = lit(0xffe9c0), boards = signboards(canvas);
  const pane = new T.MeshStandardMaterial({ color: 0xbfdde0, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide });
  const tilt = new T.Quaternion(), turn = new T.Quaternion();
  const beam = (c, a, b, thick, geo = cylinder) => {
    from.set(...a);
    along.set(...b).sub(from);
    const long = along.length();
    add(c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, thick, long, thick, geo, new T.Quaternion().setFromUnitVectors(up, along.divideScalar(long)));
  };
  const lantern = (c, x, y, z, k = 1) => {
    add(c, x, y, z, 0.36 * k, 0.46 * k, 0.36 * k, sphere);
    for (const s of [-1, 1]) add(steel, x, y + s * 0.22 * k, z, 0.18 * k, 0.05, 0.18 * k, cylinder);
  };
  const plant = (x, y, z, k = 1) => {
    add(0x8d5b41, x, y + 0.25 * k, z, 0.56 * k, 0.5 * k, 0.56 * k, cylinder);
    for (let i = 0; i < 6; i++) add(leaf, x + 0.17 * k * cos(i * 2.4), y + (0.6 + (i % 3) * 0.17) * k, z + 0.17 * k * sin(i * 2.4), 0.4 * k, 0.5 * k, 0.4 * k, sphere);
  };

  // ------------------------------------------------------------------ The ground
  for (const style of ['asia', 'west']) {
    const material = pattern(canvas, style);
    for (const o of areas) {
      if (o.style !== style) continue;
      const nx = ceil(o.w / 2), nz = ceil(o.d / 2), g = new T.PlaneGeometry(o.w, o.d, nx, nz).rotateX(-PI / 2).translate(o.x, 0, o.z), { position, uv } = g.attributes;
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i), z = position.getZ(i);
        position.setY(i, naturalHeight(x, z) + 0.03);
        uv.setXY(i, x / 4, z / 4);
      }
      g.computeVertexNormals();
      openGround(g, blocks);
      const m = new T.Mesh(g, material);
      m.receiveShadow = true;
      root.add(m);
      // A kerb of stone around it
      for (const s of [-1, 1]) for (const east of [true, false]) {
        const long = east ? o.w : o.d, n = ceil(long / 2);
        for (let i = 0; i < n; i++) {
          const t = ((i + 0.5) / n - 0.5) * long, x = o.x + (east ? t : (s * o.w) / 2), z = o.z + (east ? (s * o.d) / 2 : t);
          add(0x8d867d, x, naturalHeight(x, z) - 0.17, z, east ? long / n : 0.24, 0.42, east ? 0.24 : long / n);
        }
      }
    }
  }

  // -------------------------------------------------------------- The skate park
  {
    const g = new T.BufferGeometry(), position = [], uv = [], index = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
      const [x, z] = pointOf(i, j);
      position.push(x, heights[j * columns + i] + naturalHeight(x, z) + 0.02, z);
      uv.push(i / (columns - 1), 1 - j / (rows - 1));
      if (i && j) { const a = j * columns + i, b = a - 1, c = a - columns, d = c - 1; index.push(d, b, c, c, b, a); }
    }
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    const k = 24, map = canvas(skatepark.w * k, skatepark.d * k, (c) => {
      const rng = random(5150), X = (x) => (x - skatepark.x + skatepark.w / 2) * k, Z = (z) => (z - skatepark.z + skatepark.d / 2) * k;
      c.fillStyle = '#aaa9a3';
      c.fillRect(0, 0, c.canvas.width, c.canvas.height);
      for (let i = 0; i < 9000; i++) { c.fillStyle = rng() < 0.5 ? '#ffffff10' : '#00000012'; c.fillRect(rng() * c.canvas.width, rng() * c.canvas.height, 2 + rng() * 22, 1 + rng() * 5); }
      // Colours along the bottom of the ditch, and letters in both bowls
      const tones = ['#008f7d', '#f2b632', '#e4573d', '#2e6fb0', '#f3efe4'];
      for (let n = 0; n < 4; n++) {
        c.strokeStyle = tones[n];
        c.lineWidth = 0.5 * k;
        c.beginPath();
        for (let z = -170; z <= -104; z += 1) c.lineTo(X(middle(z) - 0.95 + n * 0.62 + 0.25 * sin(z / 5 + n)), Z(z));
        c.stroke();
      }
      for (const [z, text, tone] of [[-172, 'VALA', '#008f7d'], [-102, 'RIO', '#e4573d']]) {
        c.fillStyle = tone;
        c.beginPath();
        c.arc(X(71), Z(z), 4.1 * k, 0, 2 * PI);
        c.fill();
        c.strokeStyle = '#f3efe4';
        c.lineWidth = 8;
        c.stroke();
        c.fillStyle = '#f3efe4';
        c.font = `900 ${2.7 * k}px system-ui`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(text, X(71), Z(z), 7 * k);
      }
      c.fillStyle = '#008f7d';
      c.fillRect(X(66), Z(-82.4), 10 * k, 10.8 * k);
      c.strokeStyle = '#f2b632';
      c.lineWidth = 10;
      c.strokeRect(X(68.4), Z(-79.7), 5.2 * k, 5.4 * k);
      c.fillStyle = '#2e6fb0';
      c.fillRect(X(62), Z(-62.2), 18 * k, 3 * k);
      c.strokeStyle = '#00000030';
      c.lineWidth = 2;
      for (let z = -185; z < -54; z += 5) c.strokeRect(0, Z(z), c.canvas.width, 1);
    });
    const ground = new T.Mesh(g, new T.MeshStandardMaterial({ map, roughness: 0.8 }));
    ground.receiveShadow = true;
    root.add(ground);
    for (const [a, b] of coping()) beam(0xb9c1c4, [a[0], 0.03, a[1]], [b[0], 0.03, b[1]], 0.1);
    for (const o of pieces) {
      if (o.kind === 'rail') {
        add(0xd9dfe2, o.x, o.cover, o.z, 0.09, 0.09, o.d);
        for (const s of [-1, 0, 1]) add(steel, o.x, o.cover / 2, o.z + s * (o.d / 2 - 0.3), 0.07, o.cover, 0.07);
      } else {
        add(0x77736b, o.x, o.cover / 2, o.z, o.w, o.cover, o.d);
        for (const s of [-1, 1]) add(0xd9dfe2, o.x + (o.w < o.d ? (s * o.w) / 2 : 0), o.cover, o.z + (o.w < o.d ? 0 : (s * o.d) / 2), o.w < o.d ? 0.06 : o.w, 0.06, o.w < o.d ? o.d : 0.06);
      }
    }
    // Four tall lamps, clear of the ditch
    for (const z of [-158, -122, -90, -60]) {
      add(steel, 61.5, 3.4, z, 0.16, 6.8, 0.16, cylinder);
      add(steel, 62.3, 6.75, z, 1.8, 0.1, 0.3);
      add(white, 62.9, 6.66, z, 0.9, 0.07, 0.34);
      add(pool, 65, 0.06, z, 13, 1, 13, poolGeo, 0, 'flat');
    }
  }

  // ------------------------------------------------------------------- The bars
  const halves = [true, false].map((south) => {
    const shell = new T.Group(), rooms = new T.Group(), names = sheets(), blades = sheets(), glass = sheets();
    root.add(shell, rooms);
    const mine = bars.filter((b) => b.fz > 0 === south), blocksHere = blocks.filter((b) => b.z > 0 === south);
    for (const b of blocksHere) { const inside = mine.filter((o) => o.block === b); upstairs(b, inside); blanks(b, inside); }
    for (const b of mine) front(b, names, blades, glass);
    if (south) for (const g of gates) gate(g);
    for (const s of strings) if (s.a[1] > 0 === south) garland(s);
    for (const o of tables) if (o.out && o.z > 0 === south) tableAt(o);
    for (const o of seats) if (o.of === undefined && o.z > 0 === south) chair(o);
    for (const o of decor) if (o.z > 0 === south) thing(o);
    for (const o of walls) if (o.bollard && o.z > 0 === south) {
      add(steel, o.x, o.y + 0.45, o.z, 0.2, 0.9, 0.2, cylinder);
      add(brass, o.x, o.y + 0.8, o.z, 0.215, 0.07, 0.215, cylinder);
    }
    flush(shell);
    names.mesh(new T.MeshBasicMaterial({ map: boards.flat }), shell);
    blades.mesh(new T.MeshBasicMaterial({ map: boards.tall }), shell);
    const windows = glass.mesh(pane, shell);
    windows.renderOrder = 2;
    for (const b of mine) room(b);
    for (const o of tables) if (!o.out && o.z > 0 === south) tableAt(o);
    for (const o of seats) if (o.of !== undefined && o.z > 0 === south) chair(o);
    flush(rooms);
    for (const o of rooms.children) o.castShadow = false;
    return { rooms, z: south ? [15, 185] : [-137, -70] };
  });

  function palette(b) { return looks[b.style ?? b.block.style]; }
  // `u` along the front, `v` inwards and `y` above the floor of the bar
  function put(b, c, u, v, y, w, h, d, geo, kind) {
    const q = spot(b, u, v);
    return add(c, q.x, b.y + y, q.z, b.nx ? d : w, h, b.nx ? w : d, geo, 0, kind);
  }
  function front(b, names, blades, glass) {
    const look = palette(b), { w, door, gate: half } = b, L = w / 2, asia = !b.west, lower = b.y - 0.35;
    for (const o of walls) {
      if (o.of !== b.id || !o.tall) continue;
      if (!o.front) { add(look.wall[b.block.top * 10 % 3 | 0], o.x, (lower + b.y + headroom) / 2, o.z, o.w, b.y + headroom - lower, o.d); continue; }
      // Wood or tiles below, the window, and a board for the name above
      const long = b.nx ? o.d : o.w, inner = (c, y, h, deep, out = 0) => add(c, o.x + b.nx * out, b.y + y, o.z + b.nz * out, b.nx ? deep : long, h, b.nx ? long : deep);
      inner(look.base, 0.3, 1.3, 0.24);
      inner(look.base, 3.45, 1.7, 0.24);
      inner(look.frame, 0.98, 0.07, 0.36);
      inner(look.frame, 2.62, 0.09, 0.3);
      glass.add(o.x, b.y + 1.8, o.z, long, 1.62, b.nx, b.nz);
      for (let i = 0, n = max(1, round(long / 1.25)); i <= n; i++) {
        const t = (i / n - 0.5) * (long - 0.1);
        add(look.frame, o.x + (b.nx ? 0 : t), b.y + 1.8, o.z + (b.nx ? t : 0), 0.09, 1.66, 0.09);
      }
    }
    put(b, look.base, door, 0.12, 3.45, 2 * half, 1.7, 0.24);
    for (const s of [-1, 1]) put(b, look.frame, door + s * half, 0.12, 1.3, 0.14, 2.64, 0.34);
    // The step at the door and the light on the street
    put(b, 0x77706a, door, -0.1, 0.01, 2 * half, 0.05, 0.5);
    if (b.big || b.id % 2) put(b, pool, 0, b.big ? -5 : -1.6, 0.05, b.big ? 24 : 7, 1, b.big ? 12 : 5, poolGeo, 'flat');
    const title = spot(b, 0, -0.06), wide = min(w - 0.7, b.big ? 13 : 6.4), high = wide * (92 / 512);
    names.add(title.x + b.nx * 0.1, b.y + 3.44, title.z + b.nz * 0.1, wide, high, b.nx, b.nz, boards.across(b));
    put(b, steel, 0, -0.06, 3.44, wide + 0.16, high + 0.16, 0.16);
    put(b, lit(b.color), 0, -0.1, 3.44 - high / 2 - 0.1, wide, 0.05, 0.06);
    if (b.big) {
      // The same name towards the street behind, over the back door
      const back = spot(b, 0, b.d + 0.08);
      names.add(back.x - b.nx * 0.1, b.y + 3.44, back.z - b.nz * 0.1, 9, 1.62, -b.nx, -b.nz, boards.across(b));
      put(b, steel, 0, b.d + 0.06, 3.44, 9.2, 1.8, 0.16);
      put(b, look.base, 0, b.d - 0.1, 3.45, 2.6, 1.7, 0.24);
      // The kitchen side: barred windows, posters, a pipe, machines and a shelf of crates
      for (const s of [-1, 1]) {
        for (const u of [4.6, 11.2]) {
          put(b, oak, s * u, b.d + 0.05, 1.9, 2.3, 1.25, 0.12);
          put(b, amber, s * u, b.d + 0.1, 1.9, 2.1, 1.05, 0.08);
          for (let i = -4; i <= 4; i++) put(b, look.frame, s * u + i * 0.25, b.d + 0.17, 1.9, 0.06, 1.1, 0.06);
          put(b, eaves[b.block.roof][0], s * u, b.d + 0.34, 2.72, 2.7, 0.08, 0.7);
        }
        [0xb3261e, 0xefe4cd, 0xe8c15a].forEach((c, i) => put(b, c, s * (7 + i * 0.85), b.d + 0.03, 1.75 + (i % 2) * 0.12, 0.66, 0.95, 0.06));
        put(b, steel, s * 13.2, b.d + 0.1, 2.1, 0.14, 4.3, 0.14, cylinder);
        put(b, 0xd7d9d6, s * 7.85, b.d + 0.2, 0.55, 0.95, 0.75, 0.4);
        put(b, look.base, s * 8.1, b.d + 0.03, 0.5, 11.6, 1, 0.06);
      }
      for (const s of [-1, 1]) for (const u of [3.2, 7.4]) lantern(red, ...Object.values(spot(b, s * u, b.d + 0.5)).flatMap((q, i) => (i ? [b.y + 2.7, q] : [q])), 1.15);
    }
    if (asia) {
      // Cloths in the door, lanterns beside it and a small roof over the front
      for (let i = 0, n = b.big ? 6 : 3; i < n; i++) put(b, b.id % 2 ? 0x24466b : 0x9c2a22, door + ((i + 0.5) / n - 0.5) * 2 * half, -0.06, 2.28, (2 * half) / n - 0.05, 0.62, 0.03);
      const roof = eaves[b.block.roof], lanterns = b.big ? [-12, -9, -6, -3, 3, 6, 9, 12] : [-L + 0.6, door < 0 ? L - 0.6 : 0.4, 0.4 * (door < 0 ? 1 : -1) * L];
      tilt.setFromAxisAngle(along.set(b.nz, 0, -b.nx), 0.36);
      const q = spot(b, 0, -0.62);
      add(roof[0], q.x, b.y + 4.42, q.z, b.nx ? 1.5 : w, 0.12, b.nx ? w : 1.5, undefined, slope(b.nx, b.nz, 0.36));
      for (let i = 0, n = round(w / 0.62); i < n; i++) { const r = spot(b, ((i + 0.5) / n - 0.5) * w, -0.62); add(roof[1], r.x, b.y + 4.5, r.z, b.nx ? 1.5 : 0.1, 0.07, b.nx ? 0.1 : 1.5, undefined, slope(b.nx, b.nz, 0.36)); }
      lanterns.forEach((u, i) => { const r = spot(b, u, -0.95); lantern(b.block.style === 'china' || i % 2 === 0 ? red : paper, r.x, b.y + 3.0, r.z, b.big ? 1.2 : 1); });
    } else {
      // A striped awning and two lamps on the wall
      const n = round(w / 0.7), tones = [[0xf5efe2, 0xa8352b], [0xf5efe2, 0x1f5c50], [0xf5efe2, 0x274a6d]][b.id % 3];
      for (let i = 0; i < n; i++) {
        const r = spot(b, ((i + 0.5) / n - 0.5) * (w - 0.5), -0.75), width = (w - 0.5) / n;
        add(tones[i % 2], r.x, b.y + 2.78, r.z, b.nx ? 1.55 : width, 0.05, b.nx ? width : 1.55, undefined, slope(b.nx, b.nz, 0.3));
        put(b, tones[i % 2], ((i + 0.5) / n - 0.5) * (w - 0.5), -1.5, 2.46, width, 0.22, 0.04);
      }
      for (const s of [-1, 1]) put(b, amber, s * (L - 0.45), -0.2, 3.5, 0.2, 0.34, 0.2, sphere);
    }
    // A sign that sticks out over the street, seen from both ends of it
    if (b.big || b.id % 2 === 0) for (const s of b.big ? [-1, 1] : [1]) {
      const u = s * (L - (b.big ? 1 : 0.5)), q = spot(b, u, -0.95), h = b.big ? 4 : 2.9, wd = h * (128 / 340), y = b.y + 5.2 + h / 2;
      if (y + h / 2 > b.block.top + 0.4) continue;
      put(b, steel, u, -0.95, 5.2 + h / 2, 0.16, h + 0.14, wd + 0.14);
      for (const k of [-1, 1]) {
        blades.add(q.x + k * -b.nz * 0.1, y, q.z + k * b.nx * 0.1, wd, h, k * -b.nz, k * b.nx, boards.down(b));
        put(b, steel, u, -0.3, 5.2 + h / 2 + k * h * 0.4, 0.08, 0.08, 0.8);
      }
    }
    if (b.hatch) {
      const s = -Math.sign(door);
      put(b, oak, s * (L - 2.4), -0.16, 1.08, 3.9, 0.07, 0.5);
      for (let i = 0; i < 3; i++) put(b, [0xf29a17, 0xefe4cd, 0xb3261e][i], s * (L - 1.2 - i * 1.1), -0.18, 1.19, 0.11, 0.16, 0.11, cylinder);
    } else if (!b.big) {
      const q = spot(b, door - Math.sign(door || 1) * 1.45, -0.45);
      // The menu on a board beside the door
      add(0x1d2422, q.x, b.y + 0.5, q.z, b.nx ? 0.08 : 0.6, 0.95, b.nx ? 0.6 : 0.08, undefined, slope(b.nx, b.nz, -0.14));
      for (let i = 0; i < 4; i++) add(cream, q.x + b.nx * 0.05, b.y + 0.76 - i * 0.14, q.z + b.nz * 0.05, b.nx ? 0.03 : 0.42, 0.03, b.nx ? 0.42 : 0.03);
    }
    if (b.big) {
      for (const s of [-1, 1]) {
        put(b, oak, s * 8, -1.2, 0.56, 10, 1.12, 0.84);
        put(b, brass, s * 8, -1.2, 1.15, 10.1, 0.07, 1);
        put(b, lit(b.color), s * 8, -1.66, 1.02, 9.9, 0.05, 0.06);
      }
    }
  }
  function slope(nx, nz, angle) { return new T.Quaternion().setFromAxisAngle(along.set(nz, 0, -nx), angle); }
  function room(b) {
    const look = palette(b), { w, d } = b, tone = lit(b.color);
    put(b, look.floor, 0, d / 2, -0.02, w, 0.1, d, undefined, 'flat');
    put(b, look.ceiling, 0, d / 2, headroom - 0.08, w, 0.12, d, undefined, 'flat');
    for (const s of [-1, 1]) put(b, look.inside, s * (w / 2 - 0.24), d / 2, 2.1, 0.06, 4.2, d - 0.4);
    if (!b.big) put(b, look.inside, 0, d - 0.24, 2.1, w - 0.4, 4.2, 0.06);
    else for (const s of [-1, 1]) put(b, look.inside, (s * (w / 2 + 1.3)) / 2, d - 0.24, 2.1, w / 2 - 1.5, 4.2, 0.06);
    const u = b.big ? -8 : 0, W = b.big ? 9.4 : w - 2.8, bar = b.big ? d - 3 : d - 2.5, shelf = b.big ? d - 0.6 : d - 0.5;
    put(b, look.base, u, bar, 0.53, W, 1.06, 0.66);
    put(b, oak, u, bar, 1.09, W + 0.12, 0.07, 0.8);
    put(b, tone, u, bar - 0.37, 0.98, W, 0.04, 0.05);
    put(b, dark, u, shelf + 0.12, 1.5, W, 2.7, 0.14);
    for (const y of [1.25, 1.85, 2.45]) {
      put(b, oak, u, shelf, y, W, 0.05, 0.36);
      put(b, tone, u, shelf + 0.03, y - 0.04, W, 0.025, 0.03);
      for (let i = 0, n = floor(W / 0.34); i < n; i++) if ((i * 7 + b.id + round(y * 10)) % 5) {
        const U = u + ((i + 0.5) / n - 0.5) * (W - 0.2), c = [0x6b3a14, 0x2f5c3a, 0xefe4cd, 0xb8702c, 0x394a6b][(i + b.id) % 5];
        put(b, c, U, shelf, y + 0.15, 0.11, 0.25, 0.11, cylinder);
        put(b, c, U, shelf, y + 0.32, 0.04, 0.1, 0.04, cylinder);
      }
    }
    for (let i = 0, n = floor(W / 1.6); i < n; i++) {
      const U = u + ((i + 0.5) / n - 0.5) * W;
      put(b, steel, U, bar - 0.1, 3.5, 0.025, 1.3, 0.025);
      if (b.west) put(b, brass, U, bar - 0.1, 2.84, 0.4, 0.2, 0.4, cylinder), put(b, paper, U, bar - 0.1, 2.72, 0.34, 0.05, 0.34, cylinder);
      else { const q = spot(b, U, bar - 0.1); lantern(i % 2 ? red : paper, q.x, b.y + 2.7, q.z, 0.9); }
      // Taps, plates and glasses on the counter
      if (i % 2) put(b, brass, U, bar + 0.1, 1.28, 0.07, 0.32, 0.07, cylinder), put(b, brass, U, bar, 1.42, 0.05, 0.05, 0.24);
      else put(b, cream, U, bar - 0.1, 1.14, 0.3, 0.03, 0.3, cylinder), put(b, 0xa85a22, U, bar - 0.1, 1.18, 0.16, 0.06, 0.16, sphere);
    }
    for (const v of b.big ? [4, 9, 14] : [3.2]) for (const k of b.big ? [-9, 0, 9] : [0]) put(b, white, k, v, headroom - 0.17, 1.5, 0.05, 0.5);
    // Posters on the walls
    for (const s of [-1, 1]) for (let i = 0; i < (b.big ? 5 : 2); i++) put(b, [0xb3261e, 0xe8c15a, 0x24466b, 0xefe4cd, 0x1f5c50][(i + b.id + s + 5) % 5], s * (w / 2 - 0.29), 2 + i * 2.6, 2.15, 0.03, 0.95, 0.66);
  }
  // The floors above: windows, machines, and the edge of the roof
  function upstairs(b, mine) {
    const look = palette(b), low = max(...mine.map((o) => o.y)) + headroom, base = min(...mine.map((o) => o.y)) + headroom, n = blocks.indexOf(b), rng = random(900 + n * 17);
    const wall = b.roof === 'cream' ? 0xd9ccb2 : look.wall[n % 2], [edge, trim] = eaves[b.roof], h = b.top - base;
    add(wall, b.x, base + h / 2, b.z, b.w + 0.08, h, b.d + 0.08);
    if (b.core) add(wall, b.core.x, base / 2 - 1, b.core.z, b.core.w - 0.1, base + 2.1, b.core.d - 0.1);
    const storeys = max(1, floor((b.top - low - 0.9) / 2.9));
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const long = nx ? b.d : b.w, far = (nx ? b.w : b.d) / 2, count = floor((long - 1) / 2.3);
      const on = (c, t, y, w, hh, d, out = 0, geo) => add(c, b.x + nx * (far + out) + (nx ? 0 : t), y, b.z + nz * (far + out) + (nx ? t : 0), nx ? d : w, hh, nx ? w : d, geo);
      for (let s = 0; s < storeys; s++) {
        const y = low + 1.9 + s * 2.9;
        on(trim, 0, y - 1.3, long, 0.12, 0.16, 0.05);
        for (let i = 0; i < count; i++) {
          const t = ((i + 0.5) / count - 0.5) * (long - 1), luck = rng();
          on(look.frame, t, y, 1.45, 1.5, 0.1, 0.02);
          on(luck < 0.5 ? (luck < 0.14 ? paper : amber) : 0x26343c, t, y, 1.25, 1.3, 0.06, 0.06);
          on(look.frame, t, y, 0.06, 1.3, 0.05, 0.1);
          if (luck > 0.86) on(0xd7d9d6, t, y - 1.02, 0.85, 0.6, 0.34, 0.2), on(steel, t, y - 1.02, 0.44, 0.44, 0.04, 0.38, sphere);
          else if (b.style !== 'west' && luck > 0.74) { on(look.frame, t, y - 0.72, 1.9, 0.09, 0.7, 0.35); for (let k = -4; k <= 4; k++) on(look.frame, t + k * 0.22, y - 0.35, 0.04, 0.7, 0.04, 0.66); on(look.frame, t, y, 1.9, 0.06, 0.06, 0.66); }
          else if (b.style === 'west') on(trim, t, y + 0.84, 1.7, 0.18, 0.2, 0.08), on(trim, t, y - 0.82, 1.6, 0.1, 0.26, 0.1);
        }
      }
      // The parapet, and the eave along it
      on(edge, 0, b.top + 0.35, long, 1.1, 0.3, -0.15);
      if (b.style === 'west') on(trim, 0, b.top + 0.78, long + 0.7, 0.24, 0.6, 0.05), on(trim, 0, b.top - 0.1, long + 0.3, 0.18, 0.3, 0.05);
      else {
        const lean = slope(nx, nz, 0.42), deep = 1.5, x = b.x + nx * (far + 0.5), z = b.z + nz * (far + 0.5);
        add(edge, x, b.top + 0.45, z, nx ? deep : long + 1.6, 0.14, nx ? long + 1.6 : deep, undefined, lean);
        for (let i = 0, k = round(long / 0.75); i < k; i++) { const t = ((i + 0.5) / k - 0.5) * long; add(trim === 0xd9a441 ? edge : trim, x + (nx ? 0 : t), b.top + 0.55, z + (nx ? t : 0), nx ? deep : 0.14, 0.1, nx ? 0.14 : deep, undefined, lean); }
        if (b.style === 'china') {
          on(trim, 0, b.top + 0.98, long, 0.14, 0.34, -0.15);
          // The corners turn up.
          for (const s of [-1, 1]) { const t = s * (long / 2 + 0.75); beam(trim, [b.x + nx * (far + 0.7) + (nx ? 0 : t * 0.985), b.top + 0.2, b.z + nz * (far + 0.7) + (nx ? t * 0.985 : 0)], [b.x + nx * (far + 1.35) + (nx ? 0 : t * 1.0), b.top + 1, b.z + nz * (far + 1.35) + (nx ? t * 1.0 : 0)], 0.16); }
        }
      }
    }
    add(0x6d6a66, b.x, b.top - 0.02, b.z, b.w - 0.5, 0.06, b.d - 0.5);
    for (const o of roofTops(b)) {
      if (o.kind === 'tank') add(0xb9a88b, o.x, b.top + o.h / 2 + 0.2, o.z, o.w, o.h - 0.4, o.d, cylinder), add(steel, o.x, b.top + 0.2, o.z, o.w * 0.9, 0.4, o.d * 0.9);
      else if (o.kind === 'hut') add(wall, o.x, b.top + o.h / 2, o.z, o.w, o.h, o.d), add(edge, o.x, b.top + o.h, o.z, o.w + 0.3, 0.12, o.d + 0.3);
      else add(0xc9ccca, o.x, b.top + o.h / 2, o.z, o.w, o.h, o.d), add(steel, o.x, b.top + o.h, o.z, 1.1, 0.06, 1.1, cylinder);
    }
  }

  // Walls without a bar of their own get windows, posters, shutters and pipes.
  function blanks(b, mine) {
    const look = palette(b), rng = random(300 + blocks.indexOf(b));
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const long = nx ? b.d : b.w, far = (nx ? b.w : b.d) / 2, middleOf = nx ? b.z : b.x;
      if (mine.some((o) => o.big && nx === -o.nx && nz === -o.nz)) continue;
      const taken = mine.filter((o) => o.nx === nx && o.nz === nz).map((o) => { const c = (nx ? o.fz : o.fx) - middleOf; return [c - o.w / 2, c + o.w / 2]; }).sort((a, c) => a[0] - c[0]);
      let start = -long / 2;
      for (const [a, c] of [...taken, [long / 2, long / 2]]) {
        const room = a - start, n = floor(room / 3);
        for (let i = 0; i < n; i++) {
          const t = start + ((i + 0.5) / n) * room, y = height(b.x + nx * (far + 0.6) + (nx ? 0 : t), b.z + nz * (far + 0.6) + (nx ? t : 0)), luck = (rng() * 0.25 + i * 0.41) % 1;
          const on = (color, u, h, w, H, d, out = 0.03, geo) => add(color, b.x + nx * (far + out) + (nx ? 0 : t + u), y + h, b.z + nz * (far + out) + (nx ? t + u : 0), nx ? d : w, H, nx ? w : d, geo);
          on(look.base, 0, 0.5, room / n, 1, 0.07);
          on(steel, 1.35, 2.1, 0.11, 4.2, 0.11, 0.07, cylinder);
          if (luck < 0.4) {
            on(look.frame, 0, 2, 1.9, 1.3, 0.1);
            on(amber, 0, 2, 1.7, 1.1, 0.08, 0.06);
            for (let k = -3; k <= 3; k++) on(look.frame, k * 0.27, 2, 0.05, 1.1, 0.05, 0.11);
          } else if (luck < 0.75) [-0.8, 0, 0.8].forEach((u, k) => on([0xb3261e, 0xefe4cd, 0xe8c15a, 0x24466b, 0x1f5c50][floor(luck * 100 + k) % 5], u, 1.95 + (k % 2) * 0.1, 0.66, 0.95, 0.05));
          else {
            on(0x77807f, 0, 1.3, 2, 2.6, 0.12);
            for (let k = 0; k < 8; k++) on(0x5c6564, 0, 0.3 + k * 0.32, 2, 0.04, 0.05, 0.1);
            on(amber, 0, 2.95, 0.5, 0.16, 0.14, 0.1);
          }
        }
        start = max(start, c);
      }
    }
  }

  // ------------------------------------------------------------- On the streets
  function tableAt(o) {
    const high = o.kind === 'high', y = o.y + 0.03, top = high ? 1.03 : 0.72, size = high ? 0.72 : 0.86;
    if (high && !o.west && round(o.x + o.z) % 3 === 0) {
      // Some of them are barrels.
      add(oak, o.x, y + 0.5, o.z, 0.62, 1, 0.62, cylinder);
      for (const h of [0.2, 0.8]) add(steel, o.x, y + h, o.z, 0.64, 0.06, 0.64, cylinder);
    } else add(steel, o.x, y + top / 2, o.z, 0.08, top, 0.08, cylinder), add(steel, o.x, y + 0.03, o.z, 0.46, 0.05, 0.46, cylinder);
    add(oak, o.x, y + top, o.z, size, 0.06, size, high ? cylinder : undefined);
    add(amber, o.x + 0.12, y + top + 0.1, o.z, 0.09, 0.14, 0.09, cylinder);
    add(0xefe4cd, o.x - 0.16, y + top + 0.05, o.z + 0.1, 0.24, 0.03, 0.24, cylinder);
    if (o.kind !== 'parasol') return;
    const c = bars[o.on].color;
    add(steel, o.x, y + 1.3, o.z, 0.06, 2.6, 0.06, cylinder);
    for (const [h, r] of [[2.34, 2.5], [2.46, 1.8], [2.56, 1.05]]) add(h === 2.46 ? 0xf5efe2 : c, o.x, y + h, o.z, r, 0.1, r, cylinder);
  }
  function chair(o) {
    const y = o.y + 0.03, c = cos(o.a), s = sin(o.a);
    if (o.kind === 'stool') {
      add(steel, o.x, y + o.seat / 2, o.z, 0.07, o.seat, 0.07, cylinder);
      add(steel, o.x, y + 0.03, o.z, 0.38, 0.04, 0.38, cylinder);
      add(0x8f2f28, o.x, y + o.seat - 0.05, o.z, 0.38, 0.08, 0.38, cylinder);
      return;
    }
    add(oak, o.x, y + o.seat - 0.05, o.z, 0.42, 0.05, 0.42);
    for (const i of [-1, 1]) for (const j of [-1, 1]) add(dark, o.x + i * 0.17, y + (o.seat - 0.07) / 2, o.z + j * 0.17, 0.045, o.seat - 0.07, 0.045);
    turn.setFromAxisAngle(up, -o.a);
    add(oak, o.x - c * 0.2, y + o.seat + 0.3, o.z - s * 0.2, 0.04, 0.24, 0.42, undefined, turn.clone());
    for (const i of [-1, 1]) add(dark, o.x - c * 0.2 - s * i * 0.18, y + o.seat + 0.18, o.z - s * 0.2 + c * i * 0.18, 0.04, 0.46, 0.04);
  }
  function thing({ kind, x, y, z, w, d, a }) {
    if (kind === 'plant') return plant(x, y + 0.03, z, 1.2);
    if (kind === 'crates') { for (let i = 0; i < 3; i++) add([0xd9a22e, 0x2f6c94, 0xb3261e][i], x, y + 0.18 + i * 0.3, z + (i % 2) * 0.08, 0.66, 0.28, 0.5); return; }
    if (kind === 'machine') {
      add(round(z) % 2 ? 0xb3261e : 0xe9ebe8, x, y + 0.97, z, w, 1.86, d);
      add(paper, x + 0.41, y + 1.3, z, 0.02, 0.9, 0.8);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) add([0x2f6c94, 0xb3261e, 0x1f8a5f, 0xe8a33a][(i + j) % 4], x + 0.43, y + 1.02 + i * 0.28, z - 0.32 + j * 0.128, 0.05, 0.19, 0.08);
      return void add(steel, x + 0.41, y + 0.42, z, 0.02, 0.2, 0.6);
    }
    if (kind === 'planter') {
      add(0x8a7f72, x, y + 0.31, z, w, 0.62, d);
      for (let i = 0; i < 9; i++) add(i % 4 === 1 ? 0xc96f86 : leaf, x + ((i + 0.5) / 9 - 0.5) * (w - 0.3), y + 0.74 + (i % 3) * 0.07, z + (i % 2 - 0.5) * 0.5, 0.52, 0.5, 0.52, sphere);
      return;
    }
    const long = max(w, d), q = (u, v, yy, W, H, D, c) => add(c, x + cos(a) * v - sin(a) * u, y + yy, z + sin(a) * v + cos(a) * u, w > d ? W : D, H, w > d ? D : W);
    for (let i = 0; i < 4; i++) q(0, -0.2 + i * 0.14, 0.46, long, 0.05, 0.11, oak);
    for (let i = 0; i < 2; i++) q(0, -0.3, 0.68 + i * 0.16, long, 0.11, 0.05, oak);
    for (const s of [-1, 1]) q(s * (long / 2 - 0.3), 0, 0.22, 0.08, 0.44, 0.5, steel), q(s * (long / 2 - 0.3), -0.32, 0.56, 0.08, 0.5, 0.05, steel);
  }
  function garland({ a, b, lanterns, far }) {
    const n = far ? 7 : lanterns ? 4 : 9, high = far ? 3.9 : 5.15, ya = naturalHeight(...a) + high, yb = far ? 3.3 : naturalHeight(...b) + high, at = (t) => [a[0] + (b[0] - a[0]) * t, ya + (yb - ya) * t - 0.55 * 4 * t * (1 - t) * (far ? 0.7 : 1), a[1] + (b[1] - a[1]) * t];
    for (let i = 0; i < 8; i++) beam(0x1b1b1d, at(i / 8), at((i + 1) / 8), 0.025);
    for (let i = 0; i < n; i++) {
      const [x, y, z] = at((i + 0.5) / n);
      if (lanterns) lantern(i % 3 === 1 ? paper : red, x, y - 0.3, z, far ? 0.85 : 1);
      else add(amber, x, y - 0.09, z, 0.12, 0.16, 0.12, sphere);
    }
    // The ones of the terraces end at a post between the trees.
    if (far) add(steel, b[0], 1.65, b[1], 0.1, 3.3, 0.1, cylinder);
  }
  function gate({ x, z, wide, along: axis, text, sub }) {
    const y = naturalHeight(x, z), ew = axis === 'x', [nx, nz] = ew ? [0, 1] : [1, 0], on = (c, t, h, w, H, d, geo) => add(c, x + (ew ? t : 0), y + h, z + (ew ? 0 : t), ew ? w : d, H, ew ? d : w, geo);
    for (const s of [-1, 1]) {
      on(0xb3261e, (s * wide) / 2, 3.1, 0.46, 6.2, 0.46, cylinder);
      on(0x77706a, (s * wide) / 2, 0.25, 0.78, 0.5, 0.78);
      on(brass, (s * wide) / 2, 5.1, 0.54, 0.16, 0.54, cylinder);
    }
    on(0xb3261e, 0, 5.3, wide + 1.2, 0.34, 0.4);
    on(0x1f6b52, 0, 6.15, wide + 0.6, 0.2, 0.44);
    on(0xb3261e, 0, 6.5, wide + 1.4, 0.3, 0.46);
    for (const s of [-1, 1]) {
      add(0x1f6b52, x + nx * s * 0.5, y + 6.85, z + nz * s * 0.5, ew ? wide + 2 : 1.3, 0.12, ew ? 1.3 : wide + 2, undefined, slope(s * nx, s * nz, 0.5));
      beam(brass, [x + (ew ? s * (wide / 2 + 0.9) : 0), y + 7.05, z + (ew ? 0 : s * (wide / 2 + 0.9))], [x + (ew ? s * (wide / 2 + 1.6) : 0), y + 7.6, z + (ew ? 0 : s * (wide / 2 + 1.6))], 0.18);
    }
    on(brass, 0, 7.14, wide + 1.8, 0.2, 0.24);
    const map = canvas(1024, 192, (c) => {
      c.fillStyle = '#16211f';
      c.fillRect(0, 0, 1024, 192);
      c.strokeStyle = c.fillStyle = '#ffd75e';
      c.lineWidth = 8;
      c.strokeRect(8, 8, 1008, 176);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = '900 92px "Hiragino Mincho ProN", "Yu Mincho", serif';
      c.fillText(text, 512, 72, 940);
      c.font = '700 40px system-ui';
      c.fillText(sub, 512, 150, 940);
    }), material = new T.MeshBasicMaterial({ map });
    for (const s of [-1, 1]) {
      const o = new T.Mesh(new T.PlaneGeometry(4.2, 0.79), material);
      o.position.set(x + nx * s * 0.24, y + 5.74, z + nz * s * 0.24);
      o.rotation.y = atan2(s * nx, s * nz);
      root.add(o);
    }
    on(steel, 0, 5.74, 4.3, 0.86, 0.42);
    for (const t of [-0.36, 0.36]) { const q = [x + (ew ? t * wide : 0), y + 4.75, z + (ew ? 0 : t * wide)]; lantern(red, ...q, 1.5); }
  }

  const gap = (v, [a, b]) => max(a - v, v - b, 0);
  return {
    update(q, reach) {
      const far = hypot(gap(q.x, [60, 186]), gap(q.z, [-185, 185]));
      root.visible = far < max(700, reach ?? 0);
      for (const { rooms, z } of halves) rooms.visible = hypot(gap(q.x, [82, 186]), gap(q.z, z)) < 70 && q.y < 45;
    },
  };
}
