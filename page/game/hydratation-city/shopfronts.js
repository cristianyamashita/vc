import * as T from 'three';
import { bays, footing } from './addresses.js';
import { planters } from './footing.js';
import { height } from './world.js';
import { openings, shops } from './shops.js';
import { furnisher, geometries, look } from './shop-rooms.js';
import { shopGlass } from './shop-windows.js';

// The ground floor of the avenue: seven kinds of front built from real pieces,
// signs from one atlas, awnings, what each shop leaves on the pavement, and the
// panes, where the shader shows a picture of the room behind them.
const { PI } = Math;
const hex = (color) => new T.Color(color).getHex();
const tone = (color, by) => new T.Color(color).multiplyScalar(by).getHex();
const mixed = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t).getHex();
const coarse = () => matchMedia('(pointer: coarse)').matches;

// One row per name and, below them, one drawing per shop for the hanging signs.
const fonts = {
  serif: '700 92px Georgia,"Hiragino Mincho ProN","Times New Roman",serif',
  sans: '700 90px "Helvetica Neue",Arial,sans-serif',
  slab: '700 88px Rockwell,"American Typewriter","Roboto Slab",Georgia,serif',
  script: 'italic 700 96px "Snell Roundhand","Brush Script MT","Segoe Script",Georgia,cursive',
  wide: '800 80px "Avenir Next","Segoe UI",Arial,sans-serif',
  thin: '300 88px "Helvetica Neue","Segoe UI",Arial,sans-serif',
  mono: '700 86px Menlo,"Courier New",monospace',
  round: '700 88px "Arial Rounded MT Bold","Hiragino Maru Gothic ProN",Verdana,sans-serif',
};
function emblem(c, type, ink) {
  const arc = (x, y, r, a = 0, b = 7) => (c.beginPath(), c.arc(x, y, r, a, b));
  const box = (x, y, w, h, r = 6) => (c.beginPath(), c.roundRect(x, y, w, h, r), c.fill());
  c.fillStyle = c.strokeStyle = ink;
  c.lineWidth = 13;
  c.lineCap = c.lineJoin = 'round';
  const line = (...p) => {
    c.beginPath();
    p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  };
  switch (type) {
    case 'coffee':
      box(-52, -20, 84, 66, 20);
      arc(38, 8, 20, -1.4, 1.4), c.stroke();
      for (const x of [-34, -10, 14]) line([x, -40], [x + 6, -54], [x, -68]);
      break;
    case 'flowers':
      for (let i = 0; i < 6; i++) arc(Math.cos(i * 1.047) * 34, Math.sin(i * 1.047) * 34 - 8, 21), c.fill();
      break;
    case 'grocer':
      c.font = '800 92px "Helvetica Neue",Arial,sans-serif';
      c.fillText('24', 0, 6);
      break;
    case 'gallery':
      c.strokeRect(-52, -46, 104, 92);
      line([-34, 28], [-8, -10], [12, 14], [26, -4], [38, 28]);
      break;
    case 'market':
      arc(0, 12, 46), c.fill();
      line([0, -30], [8, -62]);
      break;
    case 'design':
      line([-34, -62], [-34, 60]), line([-34, 4], [36, 4], [36, 60]);
      break;
    case 'bakery':
      c.beginPath(), c.ellipse(0, 6, 68, 40, 0, 0, 7), c.fill();
      c.globalCompositeOperation = 'destination-out';
      for (const x of [-32, 0, 32]) line([x - 8, 24], [x + 10, -12]);
      c.globalCompositeOperation = 'source-over';
      break;
    case 'studio':
      line([0, -28], [66, 30], [-66, 30], [0, -28]);
      arc(8, -46, 17, 2.6, 7.4), c.stroke();
      break;
    case 'books':
      line([0, -34], [0, 48]), line([0, -34], [-62, -46], [-62, 36], [0, 48], [62, 36], [62, -46], [0, -34]);
      break;
    case 'pharmacy':
      box(-20, -60, 40, 120, 4), box(-60, -20, 120, 40, 4);
      break;
    case 'electronics':
      c.beginPath();
      [[16, -70], [-40, 12], [-4, 12], [-16, 70], [42, -14], [6, -14]].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.fill();
      break;
    case 'ramen':
      arc(0, 0, 58, 0, PI), c.fill();
      for (const x of [-26, 0, 26]) line([x, -14], [x + 5, -34], [x - 3, -56]);
      break;
    case 'pets':
      arc(0, 24, 32), c.fill();
      for (const [x, y] of [[-46, -8], [-18, -40], [18, -40], [46, -8]]) arc(x, y, 16), c.fill();
      break;
    case 'records':
      arc(0, 0, 60), c.fill();
      c.globalCompositeOperation = 'destination-out';
      arc(0, 0, 9), c.fill();
      c.lineWidth = 4;
      for (const r of [28, 44]) arc(0, 0, r), c.stroke();
      c.globalCompositeOperation = 'source-over';
      break;
    case 'laundry':
      for (const [x, y, r] of [[-20, 16, 38], [36, -18, 24], [-12, -48, 14]]) arc(x, y, r), c.stroke();
      break;
    default:
      box(-62, 8, 124, 46, 16);
      line([0, 8], [0, -34]);
      arc(0, -46, 20), c.fill();
  }
}
function lettering(canvas) {
  const s = coarse() ? 0.5 : 1;
  const map = canvas(2048 * s, 3072 * s, (c) => {
    c.scale(s, s);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const { id, name, ink, tint, font, sign, type } of shops) {
      c.save();
      c.translate((id % 2) * 1024 + 512, Math.floor(id / 2) * 128 + 66);
      c.font = fonts[font];
      // Joined-up capitals cannot be read.
      const written = font === 'script' ? name.replace(/(\p{L})(\p{L}*)/gu, (_, a, b) => a + b.toLowerCase()) : name;
      if (font === 'wide' || font === 'thin') c.letterSpacing = '9px';
      if (sign === 'neon') {
        // The tube is nearly white and the glow around it has the colour.
        c.fillStyle = c.strokeStyle = c.shadowColor = ink;
        c.shadowBlur = 16;
        c.lineWidth = 3;
        c.strokeText(written, 0, 0, 940);
        c.shadowBlur = 0;
        c.fillText(written, 0, 0, 940);
        c.globalAlpha = 0.55;
        c.fillStyle = '#fffdf4';
        c.fillText(written, 0, 0, 940);
      } else {
        c.fillStyle = ink;
        c.fillText(written, 0, 0, 960);
        if (font === 'script') (c.strokeStyle = ink), (c.lineWidth = 2.5), c.strokeText(written, 0, 0, 960);
      }
      c.restore();
      c.save();
      c.translate((id % 8) * 256 + 128, 2048 + Math.floor(id / 8) * 256 + 128);
      c.fillStyle = tint;
      c.fillRect(-128, -128, 256, 256);
      c.save();
      c.beginPath();
      c.rect(-128, -128, 256, 256);
      c.clip();
      emblem(c, type, ink);
      c.restore();
      // The parts cut out of a drawing show the board.
      c.globalCompositeOperation = 'destination-over';
      c.fillStyle = tint;
      c.fillRect(-128, -128, 256, 256);
      c.restore();
    }
  });
  map.anisotropy = 8;
  return map;
}

export function shopfronts({ canvas, cladding, concrete }) {
  // Walls. The drawn maps are pale so that each piece keeps its own colour.
  const drawn = (w, h, base, lines) =>
    canvas(w, h, (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, w, h);
      lines(c);
    });
  const surfaces = {
    plain: new T.MeshStandardMaterial({ roughness: 0.68, metalness: 0.03 }),
    metal: new T.MeshStandardMaterial({ roughness: 0.42, metalness: 0.35 }),
    concrete,
    brick: cladding(
      drawn(256, 256, '#fff', (c) => {
        for (let j = 0; j < 8; j++)
          for (let i = 0; i < 5; i++) {
            const v = 196 + ((i * 53 + j * 91) % 59);
            c.fillStyle = `rgb(${v},${v - 5},${v - 10})`;
            c.fillRect(i * 64 - (j % 2) * 32 + 1.5, j * 32 + 1.5, 61, 29);
          }
      }), 0.9, { surface: 'brick', metres: 1.8, depth: 1.3, tint: 0.5, stain: 0.25, joint: 1, shift: 0.125 }),
    tiles: cladding(
      drawn(256, 256, '#b9bcbc', (c) => {
        for (let j = 0; j < 8; j++)
          for (let i = 0; i < 8; i++) {
            const v = 238 + ((i * 7 + j * 13) % 17);
            c.fillStyle = `rgb(${v},${v},${v})`;
            c.fillRect(i * 32 + 1, j * 32 + 1, 30, 30);
          }
      }), 0.8, { surface: 'plaster', metres: 2.4, depth: 0.15, tint: 0.1, stain: 0.12, joint: 2 }),
    boards: cladding(
      drawn(256, 256, '#f4f2ee', (c) => {
        for (let i = 0; i < 8; i++) {
          const v = 224 + ((i * 37) % 30);
          c.fillStyle = `rgb(${v},${v},${v - 4})`;
          c.fillRect(i * 32, 0, 29, 256);
          c.fillStyle = '#77736c';
          c.fillRect(i * 32 + 29, 0, 3, 256);
        }
      }), 1.2, { surface: 'plaster', metres: 2.4, depth: 0.5, tint: 0.3, stain: 0.2, joint: 3 }),
    slats: cladding(
      drawn(256, 256, '#e8e8e6', (c) => {
        for (let i = 0; i < 12; i++) {
          const g = c.createLinearGradient(0, (i * 256) / 12, 0, ((i + 1) * 256) / 12);
          g.addColorStop(0, '#8d908f');
          g.addColorStop(0.2, '#f6f6f4');
          g.addColorStop(0.75, '#d9dad8');
          g.addColorStop(1, '#7b7e7e');
          c.fillStyle = g;
          c.fillRect(0, (i * 256) / 12, 256, 256 / 12);
        }
      }), 1.2, { surface: 'concrete', metres: 3.6, depth: 0.1, tint: 0.1, stain: 0.3, joint: 4 }),
  };
  const lamps = new T.MeshBasicMaterial();
  const letters = lettering(canvas);
  const signs = new T.MeshStandardMaterial({
    map: letters, emissiveMap: letters, emissive: 0xffffff, roughness: 0.6, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  const night = { value: 0 };
  signs.onBeforeCompile = (shader) => {
    shader.uniforms.night = night;
    shader.vertexShader =
      'attribute vec4 cell;attribute float power;varying float vPower;\n' +
      shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=vEmissiveMapUv=cell.xy+uv*cell.zw;vPower=power;');
    shader.fragmentShader =
      'varying float vPower;uniform float night;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        // Painted boards catch a little of the street, tubes and boxes light up.
        'totalEmissiveRadiance=texture2D(emissiveMap,vEmissiveMapUv).rgb*(vPower*(.18+3.2*night)+.35*night);',
      );
  };
  const panes = shopGlass();

  const walls = new Map(), stalls = new Map(), glass = [], names = [];
  const drop = (batches, x, size, surface, shape, color, matrix) => {
    const key = [Math.floor((x + 600) / size), surface, shape].join();
    if (!batches.has(key)) batches.set(key, { surface, shape, list: [] });
    batches.get(key).list.push([matrix, color]);
  };

  function front(bay, base, low) {
    const { x, z, nx, nz, width: W, shop } = bay, L = W / 2, Y = height(x, z), top = base - Y, foot = low - Y;
    const facing = new T.Matrix4().makeRotationY(Math.atan2(nx, nz)).setPosition(x, Y, z);
    const euler = new T.Euler(0, 0, 0, 'YXZ'), q = new T.Quaternion();
    const at = (u, v, f, w, h, d, rx = 0, ry = 0, rz = 0) =>
      new T.Matrix4().compose(new T.Vector3(u, v, f), q.setFromEuler(euler.set(rx, ry, rz)), new T.Vector3(w, h, d)).premultiply(facing);
    let shape = 'box';
    const piece = (surface, color, u, v, f, w, h, d, ...turn) => drop(walls, x, 240, surface, shape, color, at(u, v, f, w, h, d, ...turn));
    const as = (kind, draw) => {
      shape = kind;
      draw();
      shape = 'box';
    };
    // From edge to edge instead of from the middle.
    const slab = (surface, color, u0, u1, v0, v1, f0 = -0.3, f1 = 0.04) =>
      u1 - u0 > 0.01 && v1 - v0 > 0.01 && piece(surface, color, (u0 + u1) / 2, (v0 + v1) / 2, (f0 + f1) / 2, u1 - u0, v1 - v0, f1 - f0);
    const lit = (color, ...rest) => piece('lamps', color, ...rest);
    const pane = (u0, u1, v0, v1, f, clear = 1) =>
      glass.push({ matrix: at((u0 + u1) / 2, (v0 + v1) / 2, f, u1 - u0, v1 - v0, 1), room: [u0 + L, v0, W, typeof shop === 'object' ? shop.id : shop === 'lobby' ? 32 : 33], clear });
    const text = (u, v, f, h, power, color) => {
      const { id } = shop;
      names.push({ matrix: at(u, v, f, h * 8, h, 1), cell: [(id % 2) / 2, 1 - (Math.floor(id / 2) + 1) / 24, 0.5, 1 / 24], power, color });
    };
    const badge = (u, v, f, w, h, ry, power) => {
      const { id } = shop, r = 1.02;
      names.push({ matrix: at(u, v, f, w, h, 1, 0, ry), cell: [((id % 8) + 0.02) / 8, 1 - (17 + 2 * Math.floor(id / 8) + 1 - 0.04) / 24, 0.96 / 8 / r, 1.92 / 24 / r], power });
    };
    // Bars of a window or a door, `n` across and `m` up.
    const grid = (surface, color, u0, u1, v0, v1, f, t, n = 1, m = 1, deep = 0.08) => {
      for (let i = 0; i <= n; i++) piece(surface, color, u0 + ((u1 - u0) * i) / n, (v0 + v1) / 2, f, i && i < n ? t * 0.7 : t, v1 - v0 + t, deep);
      for (let j = 0; j <= m; j++) piece(surface, color, (u0 + u1) / 2, v0 + ((v1 - v0) * j) / m, f, u1 - u0 + t, j && j < m ? t * 0.7 : t, deep);
    };
    // The wall around the openings, down into the slope and up to `head`.
    const { door, windows } = openings(typeof shop === 'object' ? shop : null, W);
    const du0 = door.u - door.w / 2, du1 = door.u + door.w / 2;
    const cuts = [...windows.map((o) => [o.from, o.to, o.low, o.high]), [du0, du1, 0, door.h]].sort((p, q) => p[0] - q[0]);
    const wall = (surface, color, head = 3, { sill = surface, sillColor = color, f0, f1 } = {}) => {
      let u = -L;
      for (const [a, b, lo, hi] of [...cuts, [L, L]]) {
        slab(surface, color, u, a, foot, head, f0, f1);
        if (b > a) {
          slab(sill, sillColor, a, b, foot, lo, f0, f1);
          slab(surface, color, a, b, hi, head, f0, f1);
        }
        u = b;
      }
    };
    // Whatever is left of the ground floor up to the offices.
    const crown = (from, color = 0xb7b4aa, surface = 'concrete') => {
      slab(surface, color, -L, L, from, top, -0.4, 0.06);
      slab('plain', tone(color, 0.86), -L, L, from - 0.05, from + 0.05, -0.2, 0.17);
    };
    const threshold = (color = 0x8f8d86) => slab('plain', color, du0 - 0.1, du1 + 0.1, foot, 0.03, -0.9, 0.32);
    // A door with one or two leaves. The lower part is solid when `panel` is given.
    const leaves = (surface, color, f, { panel = 0, bars = 1, handle = 0xc79a55 } = {}) => {
      const n = door.w > 1.5 ? 2 : 1, w = door.w / n;
      for (let i = 0; i < n; i++) {
        const u0 = du0 + i * w + 0.03, u1 = u0 + w - 0.06, low = panel || 0.12;
        pane(u0, u1, low, door.h - 0.08, f);
        if (panel) {
          slab(surface, color, u0, u1, 0.03, panel, f - 0.03, f + 0.03);
          slab(surface, tone(color, 1.22), u0 + 0.13, u1 - 0.13, 0.17, panel - 0.12, f + 0.02, f + 0.045);
        }
        grid(surface, color, u0, u1, low, door.h - 0.08, f + 0.01, 0.1, 1, bars, 0.07);
        slab(surface, color, u0 - 0.03, u0 + 0.06, 0.03, door.h - 0.04, f - 0.03, f + 0.04);
        slab(surface, color, u1 - 0.06, u1 + 0.03, 0.03, door.h - 0.04, f - 0.03, f + 0.04);
        slab(surface, color, u0, u1, 0.03, 0.16, f - 0.03, f + 0.04);
        const side = n === 2 ? (i ? u0 + 0.1 : u1 - 0.1) : door.u > 0 ? u0 + 0.1 : u1 - 0.1;
        piece('metal', handle, side, 1.08, f + 0.09, 0.035, 0.62, 0.04);
      }
    };

    if (typeof shop === 'string') {
      // The building's own doors, on the walls to the side.
      const home = shop === 'lobby', paint = home ? 0xc4b7a2 : 0xaeb0ab;
      wall('plain', paint, 3.2);
      slab('plain', tone(paint, 0.7), -L, L, foot, 0.42, -0.2, 0.09);
      if (home) {
        for (const s of [-1, 1]) slab('plain', 0xe5dccb, door.u + s * 1.12 - 0.17, door.u + s * 1.12 + 0.17, foot, 2.72, -0.2, 0.14);
        slab('plain', 0xe5dccb, du0 - 0.42, du1 + 0.42, 2.6, 2.92, -0.2, 0.22);
        leaves('plain', 0x5a3d2b, -0.18, { panel: 0.75, bars: 2 });
        lit(0xffe3b0, door.u - 1.12, 2.16, 0.24, 0.13, 0.26, 0.13);
        piece('metal', 0x9a9c9a, door.u + 1.12, 1.45, 0.15, 0.17, 0.3, 0.03);
      } else {
        slab('slats', 0x9fa6a5, du0, du1, 0.03, door.h, -0.2, -0.14);
        slab('metal', 0x59605f, du0 - 0.12, du1 + 0.12, door.h, door.h + 0.34, -0.2, 0.2);
        for (const s of [-1, 1]) slab('metal', 0xd2a22c, door.u + s * (door.w / 2 + 0.05) - 0.06, door.u + s * (door.w / 2 + 0.05) + 0.06, foot, 1.1, -0.1, 0.1);
        lit(0xffe9c4, door.u, door.h + 0.5, 0.14, 0.4, 0.1, 0.14);
      }
      for (const o of windows) {
        pane(o.from, o.to, o.low, o.high, -0.16);
        grid('metal', 0x39424a, o.from, o.to, o.low, o.high, -0.13, 0.07, 2, 2);
        slab('plain', 0xddd6c8, o.from - 0.1, o.to + 0.1, o.low - 0.1, o.low, -0.25, 0.14);
        if (!home) for (let i = 1; i < 7; i++) piece('metal', 0x59605f, o.from + ((o.to - o.from) * i) / 7, (o.low + o.high) / 2, 0.05, 0.025, o.high - o.low, 0.025);
      }
      threshold();
      crown(3.2, paint, 'plain');
      return;
    }

    const { accent, wood } = look(shop), tint = hex(shop.tint), ink = hex(shop.ink), dark = 0x25292c, cream = 0xf1e8d4;
    const pale = new T.Color(tint).getHSL({}).l > 0.72, deepTint = tone(tint, 0.72);
    let fascia = [3, 3.86], letter = 0.62;
    const board = (color, f = 0.2, margin = 0.2, surface = 'plain') => slab(surface, color, -L + margin, L - margin, fascia[0], fascia[1], -0.1, f);
    const middle = () => (fascia[0] + fascia[1]) / 2;
    const name = (f, power, h = letter) => {
      const size = Math.min(h, (W - 0.9) / 8);
      if (shop.sign === 'letters') for (let i = 0; i < 3; i++) text(0, middle(), f + 0.035 * i, size, i === 2 ? power : 0, i < 2 ? 0x55534f : undefined);
      else text(0, middle(), f, size, power);
    };
    switch (shop.front) {
      case 'glass': {
        const frame = pale || shop.type === 'pharmacy' ? 0xdfe3e2 : 0x2b3135;
        wall('metal', frame, 3);
        for (const { from, to, low: lo, high } of windows) {
          pane(from, to, lo, high, -0.1);
          grid('metal', frame, from, to, lo, high, -0.06, 0.07, Math.max(1, Math.round((to - from) / 1.45)), 1);
          piece('metal', frame, (from + to) / 2, door.h, -0.05, to - from, 0.06, 0.09);
        }
        pane(du0, du1, door.h, 2.95, -0.1);
        leaves('metal', frame, -0.1, { handle: 0xb8bfc1 });
        break;
      }
      case 'timber': {
        const paint = tint, trim = tone(tint, 1.35);
        wall('boards', paint, 3);
        for (const { from, to, low: lo, high } of windows) {
          const n = Math.max(2, Math.round((to - from) / 0.95));
          pane(from, to, lo, high, -0.12);
          grid('plain', paint, from, to, lo, high, -0.06, 0.1, n, 1, 0.12);
          piece('plain', paint, (from + to) / 2, high - 0.5, -0.06, to - from, 0.07, 0.1);
          for (let i = 0; i < n * 2; i++) piece('plain', paint, from + ((to - from) * (i + 0.5)) / n / 2, high - 0.25, -0.07, 0.035, 0.5, 0.05);
          for (let i = 0; i < n; i++) {
            const t = (to - from) / n;
            slab('plain', trim, from + i * t + 0.12, from + (i + 1) * t - 0.12, 0.16, lo - 0.14, 0, 0.075);
          }
          slab('plain', trim, from - 0.08, to + 0.08, lo - 0.07, lo, -0.2, 0.2);
        }
        for (const u of [-L + 0.22, L - 0.22, du0 - 0.12, du1 + 0.12]) {
          slab('plain', trim, u - 0.12, u + 0.12, foot, 3, -0.1, 0.13);
          slab('plain', paint, u - 0.16, u + 0.16, 2.84, 3, -0.1, 0.2);
        }
        leaves('plain', paint, -0.14, { panel: 0.82, bars: 1 });
        slab('plain', trim, -L, L, 3.86, 3.97, -0.1, 0.36);
        break;
      }
      case 'brick': {
        const clay = { 13: 0x9c5a44, 17: 0x3c4148, 25: 0xd9cdb6, 26: 0xa4513a }[shop.id] ?? 0x9c5a44;
        wall('brick', clay, 3.97);
        fascia = [3.02, 3.8];
        for (const { from, to, low: lo, high } of windows) {
          const n = Math.max(2, Math.round((to - from) / 0.8));
          pane(from, to, lo, high, -0.2);
          grid('metal', dark, from, to, lo, high, -0.16, 0.07, n, 3, 0.06);
          slab('plain', cream, from - 0.14, to + 0.14, lo - 0.13, lo, -0.25, 0.17);
          slab('plain', cream, from - 0.14, to + 0.14, high, high + 0.2, -0.2, 0.08);
        }
        slab('plain', cream, du0 - 0.14, du1 + 0.14, door.h, door.h + 0.2, -0.2, 0.08);
        leaves('plain', pale ? accent : tint, -0.2, { panel: 0.9, bars: 2 });
        for (const u of [-0.32, 0, 0.32]) {
          piece('metal', dark, u * W, 3.92, 0.32, 0.04, 0.04, 0.6);
          piece('metal', dark, u * W, 3.84, 0.62, 0.26, 0.16, 0.26, 0.5);
          lit(0xffdf9e, u * W, 3.77, 0.6, 0.16, 0.03, 0.16, 0.5);
        }
        break;
      }
      case 'recess': {
        // The glass stands back under a lit soffit.
        const paint = pale ? 0x33373b : tint, deep = -0.86;
        for (const s of [-1, 1]) slab('plain', paint, s < 0 ? -L : L - 0.42, s < 0 ? -L + 0.42 : L, foot, 3, deep - 0.05, 0.06);
        slab('plain', paint, -L, L, 2.8, 3, deep - 0.05, 0.06);
        // The highest corner of the ground stays under the floor.
        const rise = Math.max(...[-L, L].map((u) => height(x + nz * u, z - nx * u) - Y));
        slab('plain', 0x6f7376, -L, L, foot, 0.04 + Math.max(0, rise), -1, 0.03);
        for (let i = 0; i < 4; i++) lit(0xffeccb, ((i + 0.5) / 4 - 0.5) * (W - 1.4), 2.79, -0.42, 0.2, 0.03, 0.2);
        for (const { from, to, low: lo, high } of windows) {
          pane(from, to, lo, high, deep);
          grid('metal', dark, from, to, lo, high, deep + 0.03, 0.06, Math.max(1, Math.round((to - from) / 1.7)), 1);
          slab('plain', wood, from, to, 0.03, 0.34, deep + 0.05, deep + 0.36);
          slab('metal', dark, from, to, 0, lo, deep - 0.05, deep + 0.05);
        }
        // Between the openings, at the depth of the glass
        let u = -L + 0.42;
        for (const [a, b] of [...cuts, [L - 0.42]]) {
          slab('plain', tone(paint, 0.8), u, a, foot, 2.8, deep - 0.05, deep + 0.05);
          u = b;
        }
        slab('metal', dark, du0, du1, door.h, 2.8, deep - 0.05, deep + 0.05);
        leaves('metal', dark, deep, { handle: 0xd6b26a });
        break;
      }
      case 'hatch': {
        // The kitchen or the stall sells straight to the pavement.
        const planks = tone(wood, 0.9);
        wall('boards', planks, 3);
        for (const { from, to, low: lo, high } of windows) {
          pane(from, to, lo, high, -0.26, 0);
          grid('plain', tone(planks, 0.6), from, to, lo, high, -0.04, 0.12, Math.max(1, Math.round((to - from) / 2.6)), 1, 0.18);
          slab('plain', tone(wood, 1.35), from - 0.1, to + 0.1, lo - 0.08, lo, -0.25, 0.42);
          for (let u = from + 0.3; u < to; u += 1.2) piece('plain', tone(planks, 0.6), u, lo - 0.24, 0.2, 0.06, 0.28, 0.3, 0.5);
        }
        pane(du0, du1, 0.1, door.h, -0.2);
        grid('plain', tone(planks, 0.55), du0, du1, 0.1, door.h, -0.17, 0.09, door.w > 1.5 ? 6 : 4, 5, 0.05);
        if (shop.awning === 'noren') {
          // A small tiled roof
          piece('slats', 0x3b4349, 0, 3.02, 0.42, W - 0.1, 0.09, 1.15, 0.36);
          piece('plain', 0x2f363b, 0, 2.8, 0.96, W - 0.06, 0.12, 0.1);
        }
        break;
      }
      case 'shutter': {
        const paint = mixed(tint, 0x8b8f8c, 0.35);
        wall('plain', paint, 3, { sill: 'slats', sillColor: 0x9aa09f });
        slab('plain', tone(paint, 0.6), -L, L, foot, 0.3, -0.1, 0.08);
        for (const { from, to, low: lo, high } of windows) {
          pane(from, to, lo, high, -0.16);
          grid('metal', dark, from, to, lo, high, -0.12, 0.08, Math.max(2, Math.round((to - from) / 1.05)), 2);
          slab('slats', 0xb4b9b7, from, to, high - 0.36, high, -0.08, 0);
          slab('metal', 0x5d6463, from - 0.12, to + 0.12, high - 0.02, high + 0.3, -0.1, 0.3);
          for (const u of [from - 0.05, to + 0.05]) slab('metal', 0x5d6463, u - 0.05, u + 0.05, foot, high, -0.1, 0.1);
        }
        slab('metal', 0x5d6463, du0 - 0.08, du1 + 0.08, door.h, door.h + 0.32, -0.1, 0.3);
        slab('slats', 0xb4b9b7, du0, du1, door.h - 0.22, door.h, -0.08, 0);
        leaves('metal', dark, -0.16, { panel: 0.7, bars: 1, handle: 0xd2a22c });
        break;
      }
      default: {
        // Small glazed tiles with a thick frame around each window
        const glaze = { 3: 0xf0dbd6, 5: 0xf3ead8, 7: 0xf2f0ea, 19: 0xf6f3ee, 24: 0x9fd2cd, 28: 0xaed6ea }[shop.id] ?? 0xeeeae0;
        const frame = shop.id === 7 ? 0x2a2d30 : pale ? accent : tint;
        wall('tiles', glaze, 3.97);
        slab('tiles', frame, -L, L, foot, 0.24, -0.1, 0.075);
        for (const { from, to, low: lo, high } of windows) {
          pane(from, to, lo, high, -0.12);
          grid('plain', frame, from, to, lo, high, 0, 0.17, 1, 1, 0.3);
          if (to - from > 2.4) piece('plain', frame, (from + to) / 2, (lo + high) / 2, -0.05, 0.08, high - lo, 0.1);
        }
        slab('plain', frame, du0 - 0.14, du1 + 0.14, door.h, door.h + 0.14, -0.2, 0.15);
        for (const u of [du0 - 0.07, du1 + 0.07]) slab('plain', frame, u - 0.07, u + 0.07, 0, door.h, -0.2, 0.15);
        leaves('plain', frame, -0.14, { bars: 1, handle: 0xe8e2d2 });
      }
    }
    threshold(shop.front === 'timber' ? 0xb9b2a3 : undefined);
    const flush = shop.front === 'brick' || shop.front === 'tile';
    const ground = { glass: 0x33383b, recess: pale ? 0x33373b : tint, hatch: tone(wood, 0.62), shutter: tone(tint, 0.9), timber: deepTint }[shop.front];
    if (!flush) slab('plain', ground, -L, L, 3, 3.97, -0.35, 0.06);
    if (shop.sign === 'light') {
      // A box with tubes inside
      slab('metal', 0x8b9294, -L + 0.18, L - 0.18, fascia[0] - 0.03, fascia[1] + 0.03, 0, 0.27);
      slab('lamps', tint, -L + 0.22, L - 0.22, fascia[0], fascia[1], 0.2, 0.3);
      name(0.31, 1, 0.66);
    } else if (shop.sign === 'neon') {
      if (flush) board(0x1d2024, 0.1, 0.9);
      name(flush ? 0.13 : 0.1, 1.5, 0.74);
    } else if (shop.sign === 'band') {
      board(tint, 0.16, 0.24);
      for (const v of [fascia[0] + 0.05, fascia[1] - 0.05]) slab('plain', ink, -L + 0.32, L - 0.32, v - 0.012, v + 0.012, 0.15, 0.17);
      name(0.18, 0.18);
    } else {
      if (flush && new T.Color(ink).getHSL({}).l > 0.6) board(pale ? accent : tint, 0.1, 0.9);
      name(0.13, 0.4);
    }
    crown(3.97);

    // Awnings hang below the name and reach over the pavement.
    const wide = W - 0.5, hang = (color, u, w, f, h) => piece('plain', color, u, 2.72 - h / 2, f, w, h, 0.02);
    if (shop.awning === 'stripes') {
      const n = 2 * Math.round(wide / 0.95) + 1, t = wide / n;
      for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) / 2) * t, c = i % 2 ? cream : tint;
        piece('plain', c, u, 2.86, 0.68, t + 0.004, 0.035, 1.34, 0.21);
        hang(c, u, t + 0.004, 1.33, 0.2);
        as('cylinder', () => piece('plain', c, u, 2.53, 1.33, t * 0.98, 0.02, 0.16, PI / 2));
      }
    } else if (shop.awning === 'plain') {
      piece('plain', tint, 0, 2.88, 0.6, wide, 0.04, 1.2, 0.24);
      piece('plain', deepTint, 0, 2.63, 1.18, wide, 0.24, 0.025);
      for (const s of [-1, 1]) piece('metal', dark, (s * wide) / 2, 2.66, 0.6, 0.03, 0.03, 1.15);
    } else if (shop.awning === 'metal') {
      piece('metal', 0x747c7e, 0, 2.99, 0.6, wide, 0.07, 1.2);
      piece('metal', pale ? accent : tint, 0, 2.99, 1.21, wide, 0.13, 0.03);
      for (let i = 0; i < 3; i++) lit(0xfff0d2, (i - 1) * wide * 0.32, 2.945, 0.62, 0.9, 0.02, 0.1);
    } else if (shop.awning === 'noren') {
      const from = Math.min(...windows.map((o) => o.from), du0), to = Math.max(...windows.map((o) => o.to), du1);
      const n = Math.round((to - from) / 0.62), t = (to - from) / n;
      piece('plain', tone(wood, 0.6), (from + to) / 2, 2.62, 0.2, to - from + 0.2, 0.045, 0.045);
      for (let i = 0; i < n; i++) {
        const u = from + (i + 0.5) * t, over = u > du0 && u < du1;
        piece('plain', i % 4 === 1 ? ink : tint, u, 2.6 - (over ? 0.24 : 0.2), 0.2, t - 0.035, over ? 0.48 : 0.4, 0.015);
      }
      for (const s of [-1, 1]) {
        as('sphere', () => lit(0xf0693a, s * (L - 0.24), 2.3, 0.5, 0.36, 0.44, 0.36));
        for (const v of [2.08, 2.52]) as('cylinder', () => piece('plain', dark, s * (L - 0.24), v, 0.5, 0.19, 0.04, 0.19));
      }
    }
    // A sign across the pavement, round, square or a tall board.
    if (!bay.side && (bay.i + shop.id) % 3) {
      const s = door.u > 0 ? -1 : 1, u = s * (L - 0.34), v = 4.62, f = 0.86;
      piece('metal', dark, u, v + 0.56, 0.56, 0.05, 0.05, 1.12);
      if (shop.id % 4 === 1) as('cylinder', () => piece('plain', tint, u, v, f, 0.98, 0.1, 0.98, 0, 0, PI / 2));
      else slab('plain', tint, u - 0.055, u + 0.055, v - 0.49, v + 0.49, f - 0.49, f + 0.49);
      for (const e of [-1, 1]) badge(u + e * 0.06, v, f, shop.id % 4 === 1 ? 0.66 : 0.92, shop.id % 4 === 1 ? 0.66 : 0.92, (e * PI) / 2, shop.sign === 'neon' || shop.sign === 'light' ? 0.8 : 0.14);
    }
    if (shop.type === 'pharmacy' && !bay.side) {
      const s = door.u > 0 ? 1 : -1;
      for (const [w, h] of [[0.7, 0.24], [0.24, 0.7]]) lit(0x35d48f, s * (L - 0.4), 4.7, 0.72, 0.1, w, h);
      piece('metal', dark, s * (L - 0.4), 4.7, 0.26, 0.05, 0.05, 0.5);
    }
  }

  function stall(o) {
    const palette = look(o.shop), y = height(o.x, o.z);
    const put = (shape, color, matrix, glow) => drop(stalls, o.x, 60, glow ? 'lamps' : 'plain', shape, color, matrix);
    const world = new T.Matrix4().makeRotationY(Math.atan2(o.nx, o.nz)).setPosition(o.x, y, o.z);
    furnisher((shape, color, matrix, glow) => put(shape, color, matrix.premultiply(world), glow), palette, Math.round(o.x))(
      { kind: o.kind, x: 0, z: 0, w: o.long, d: o.deep, h: o.h }, 0, 0, 0, 0);
  }

  function building(b) {
    const { sill: base, low } = footing(b);
    for (const bay of bays) if (bay.b === b) front(bay, base, low);
    for (const o of planters(b)) stall(o);
  }

  const parts = { walls: [], stalls: [] };
  function finish(scene) {
    const color = new T.Color(), materials = { ...surfaces, lamps };
    for (const [kind, batches] of [['walls', walls], ['stalls', stalls]]) {
      for (const { surface, shape, list } of batches.values()) {
        const mesh = new T.InstancedMesh(geometries[shape], materials[surface], list.length);
        list.forEach(([matrix, tint], i) => {
          mesh.setMatrixAt(i, matrix);
          mesh.setColorAt(i, color.set(tint));
        });
        mesh.receiveShadow = surface !== 'lamps';
        mesh.castShadow = surface !== 'lamps';
        mesh.computeBoundingSphere();
        if (kind === 'walls') mesh.layers.enable(1);
        parts[kind].push(mesh);
        scene.add(mesh);
      }
      batches.clear();
    }
    const plane = (list, material, attributes) => {
      const geometry = new T.PlaneGeometry();
      for (const [key, size, read] of attributes)
        geometry.setAttribute(key, new T.InstancedBufferAttribute(new Float32Array(list.flatMap(read)), size));
      const mesh = new T.InstancedMesh(geometry, material, list.length);
      list.forEach((o, i) => {
        mesh.setMatrixAt(i, o.matrix);
        mesh.setColorAt(i, color.set(o.color ?? 0xffffff));
      });
      mesh.frustumCulled = false;
      mesh.layers.enable(1);
      scene.add(mesh);
      return mesh;
    };
    plane(glass, panes.material, [['room', 4, (o) => o.room], ['clear', 1, (o) => o.clear]]).receiveShadow = true;
    plane(names, signs, [['cell', 4, (o) => o.cell], ['power', 1, (o) => o.power]]).renderOrder = 2;
  }
  function update(gpu, q, day, res, low, busy) {
    night.value = 1 - day;
    lamps.color.setScalar(1 + 1.9 * (1 - day));
    panes.material.emissiveIntensity = 0.7 + 4 * (1 - day);
    const reach = (low ? 70 : 135) * res;
    for (const mesh of parts.stalls) {
      const { center, radius } = mesh.boundingSphere;
      mesh.visible = !busy && Math.hypot(center.x - q.x, center.z - q.z) < reach + radius;
    }
    panes.bake(gpu);
  }
  return { building, finish, update, glass: panes, things: parts.stalls, surfaces };
}
