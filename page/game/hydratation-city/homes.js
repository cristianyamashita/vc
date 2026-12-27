import {
  groundLevel,
  balconyFront,
  facadeZ,
  groundPanes,
  upperPanes,
  upperLevel,
  groundWalls,
  housePlan,
  stair,
  tread,
  stepX,
  stairBack,
} from './house-plan.js';
import { balcony, ceilings, high, outer, porch, posts, roof, veranda } from './manor-plan.js';
import { tones as villaTones } from './manor-view.js';
import { bands, trailerRoom, wheel as tyre } from './trailers.js';
import { yard } from './roadside.js';
import { snaps } from './thrown.js';
import * as T from 'three';
import { hipRoof, roofing, stucco } from './relief.js';
import { homeWindow } from './facades.js';
import { random, PI, height, onLocalStreet } from './world.js';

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
    return homeWindow(glass, { canvas, n: i });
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
  const balconyGlass = pane.clone();
  balconyGlass.emissive.set(0xffab60);
  const curtain = new T.MeshStandardMaterial({ color: trim, emissive: 0xffaa64 });
  const solar = new T.MeshStandardMaterial({ color: 0x1c2c4a, roughness: 0.25, metalness: 0.3 });
  const lots = new Map();
  const sliders = [];
  const shifted = new T.Matrix4();
  // One shared hip roof mesh. The lower skirt overhangs the masonry.
  const wheel = new T.CylinderGeometry(0.5, 0.5, 1, 12).rotateX(PI / 2);
  const roofShape = hipRoof();
  // Upper half of a disc, for the arch above a wheel
  const arch = new T.CylinderGeometry(0.5, 0.5, 1, 14, 1, false, PI / 2, PI).rotateX(PI / 2);
  const bottle = new T.CylinderGeometry(0.5, 0.5, 1, 12);
  // The boards of a trailer
  const siding = material(16, 512, (c) => {
    for (let i = 0; i < 18; i++) {
      const y = (i * 512) / 18, shade = c.createLinearGradient(0, y, 0, y + 512 / 18);
      shade.addColorStop(0, '#b9b5a6'), shade.addColorStop(0.16, '#e9e5d8'), shade.addColorStop(0.85, '#d9d5c7'), shade.addColorStop(1, '#8f8b7e');
      c.fillStyle = shade;
      c.fillRect(0, y, 16, 512 / 18 + 1);
    }
  });
  // The net of light on the bottom of a pool: bright where two of the nearest
  // points are equally far away. It repeats without a seam.
  const ripples = canvas(256, 256, (c) => {
    const n = 7, r = random(71), dots = Array.from({ length: n * n }, () => [r(), r()]), image = c.createImageData(256, 256);
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        const u = (x / 256) * n + 0.22 * Math.sin((y / 128) * 2 * PI), v = (y / 256) * n + 0.22 * Math.sin((x / 128) * 2 * PI);
        const i = Math.floor(u), j = Math.floor(v);
        let near = 9, next = 9;
        for (let k = i - 1; k <= i + 1; k++)
          for (let l = j - 1; l <= j + 1; l++) {
            const [p, q] = dots[((k + n) % n) * n + ((l + n) % n)], d = Math.hypot(k + p - u, l + q - v);
            if (d < near) (next = near), (near = d);
            else if (d < next) next = d;
          }
        const line = Math.max(0, 1 - (next - near) * 3.4) ** 2, deep = 0.5 + 0.5 * near;
        image.data.set([30 + 74 * line, 176 - 34 * deep + 66 * line, 196 - 28 * deep + 44 * line, 255], (y * 256 + x) * 4);
      }
    c.putImageData(image, 0, 0);
  });
  ripples.wrapS = ripples.wrapT = T.RepeatWrapping;
  ripples.repeat.set(2.1, 1.2);
  const water = new T.MeshStandardMaterial({ map: ripples, roughness: 0.12, metalness: 0.12, emissive: 0x1493ac, emissiveIntensity: 0 });
  let drift = 0;
  function apartments({ w, d, h, floors }, box, look, own, color) {
    const front = d / 2, accent = [0x2f5d62, 0x9c4a34, 0x3f5476, 0xc98a2e, 0x5b6b45][own % 7 % 5], storey = 3.15;
    const level = (i) => i * storey;
    // A balcony on the street side, `side` 1, or on the garden side, -1
    const balcony = (u, i, wide, out, rail, side = 1) => {
      const y = level(i), v = side * front;
      box(trim, u, y + 0.05, v + (side * out) / 2, wide, 0.2, out);
      box(rail, u, y + 0.62, v + side * (out - 0.04), wide, 0.94, 0.07);
      for (const k of [-1, 1]) box(rail, u + (k * wide) / 2, y + 0.62, v + (side * out) / 2, 0.06, 0.94, out);
      box(metal, u, y + 1.12, v + side * (out - 0.04), wide + 0.06, 0.07, 0.1);
    };
    if (look === 0) {
      // Long balconies, a stair tower and a raised parapet
      box(stucco(accent), w / 2 - 1.5, (h + 1.5) / 2, -front + 1.2, 3.2, h + 1.5, 2.9);
      for (const v of [-1, 1]) box(stucco(color), 0, h + 0.42, v * (front + 0.2), w + 0.6, 0.85, 0.24);
      for (let i = 1; i < floors; i++) balcony(-w * 0.2, i, w * 0.42, 1.2, color, -1);
    } else if (look === 1) {
      // Shutters, a stone ground floor and little iron balconies
      box(concrete, 0, storey / 2, 0, w + 0.12, storey, d + 0.12);
      for (let i = 0; i < floors; i++)
        for (const s of [-1, 1]) {
          box(windows[(i + 1) % 3], w * 0.255 * s, level(i) + 1.68, 0, w * 0.2, 1.7, d + 0.2);
          for (const k of [-1, 1]) for (const v of [-1, 1]) box(accent, s * w * 0.255 + k * w * 0.135, level(i) + 1.68, v * (front + 0.1), w * 0.06, 1.8, 0.08);
          if (i) balcony(s * w * 0.255, i, w * 0.3, 0.8, metal);
        }
    } else if (look === 2) {
      // Timber between the windows, glass balconies and a roof terrace
      for (const v of [-1, 1]) box(timber, 0, h / 2 + storey / 2, v * (front + 0.04), w * 0.14, h - storey, 0.12);
      for (let i = 1; i < floors; i++) for (const s of [-1, 1]) balcony(s * w * 0.27, i, w * 0.4, 1.7, pane, i % 2 ? 1 : s);
      for (const s of [-1, 1]) {
        for (const v of [-1, 1]) box(timber, w * 0.22 + s * w * 0.17, h + 1.35, v * d * 0.3, 0.16, 2.6, 0.16);
        box(timber, w * 0.22 + s * w * 0.17, h + 2.62, 0, 0.18, 0.18, d * 0.72);
      }
      for (let n = 0; n < 8; n++) box(timber, w * (0.05 + n * 0.0486), h + 2.78, 0, 0.09, 0.14, d * 0.78);
      box(pane, 0, h + 0.62, front + 0.2, w, 1, 0.05);
    } else if (look === 3) {
      // Bands of two colours, solid corners and a water tank
      for (let i = 1; i <= floors; i++) box(trim, 0, level(i) - 0.02, 0, w + 0.24, 0.3, d + 0.24);
      for (const s of [-1, 1]) for (const v of [-1, 1]) box(stucco(trim), s * (w / 2 - 0.35), h / 2, v * (front - 0.35), 0.86, h, 0.86);
      box(stucco(accent), 0, h / 2 + 0.7, front + 0.02, w * 0.16, h + 1.4, 0.2);
      for (let i = 1; i < floors; i++) box(windows[i % 3], 0, level(i) + 1.6, front + 0.07, w * 0.1, 2, 0.14);
      for (const v of [-0.7, 0.7]) box(metal, w * 0.28, h + 0.6, v, 2.4, 0.9, 0.14);
      box(0x8fb0c4, w * 0.28, h + 1.9, 0, 2.3, 2.3, 1.9, wheel);
    } else {
      // Coloured balconies that change sides, between tall fins
      for (const k of [-1, 1]) for (const v of [-1, 1]) box(trim, k * (w / 2 + 0.02), h / 2 + 0.3, v * (front - 0.2), 0.3, h + 0.7, 1.1);
      for (let i = 1; i < floors; i++)
        for (const v of [-1, 1]) {
          const s = (i % 2 ? 1 : -1) * v;
          balcony(s * w * 0.255, i, w * 0.42, 1.5, accent, v);
          balcony(-s * w * 0.255, i, w * 0.26, 0.7, metal, v);
        }
      box(solar, w * 0.2, h + 0.6, 0, w * 0.4, 0.08, d * 0.5);
    }
  }
  // Plates of stone with their joints on the slab `o`, whose top is at y
  function plates(o, y) {
    const nx = Math.max(1, Math.round(o.w / 1.3)), nz = Math.max(1, Math.round(o.d / 1.3)), W = o.w / nx, D = o.d / nz;
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++)
        add([0xc6bfae, 0xbab3a2, 0xc1baa9][(i * 5 + j * 3) % 3], o.x + (i + 0.5) * W - o.w / 2, y + 0.004, o.z + (j + 0.5) * D - o.d / 2, W - 0.02, 0.016, D - 0.02);
  }
  // From nearby: those plates, a band of tiles down to the water and the ladder.
  function poolside({ sides, water: w, top, level, facing }) {
    const y = top + 0.03;
    for (const o of sides) plates(o, y);
    const mid = (y + level) / 2 - 0.02, high = y - level + 0.03;
    for (const s of [-1, 1]) {
      add(0x2b7f97, w.x, mid, w.z + s * (w.d / 2 - 0.01), w.w, high, 0.03);
      add(0x2b7f97, w.x + s * (w.w / 2 - 0.01), mid, w.z, 0.03, high, w.d);
      // Two rails bent over the edge
      const x = w.x - w.w / 2 + 1.6 + s * 0.27, edge = w.z + (facing * w.d) / 2;
      for (const [v, foot] of [[0.34, y], [-0.22, level - 0.15]]) add(0xc9d1d4, x, (foot + y + 0.72) / 2, edge + facing * v, 0.045, y + 0.72 - foot, 0.045);
      add(0xc9d1d4, x, y + 0.72, edge + facing * 0.06, 0.045, 0.045, 0.605);
    }
  }
  // The villas of manor-plan.js, all with the same shape. Their stone, roof,
  // columns and balcony are always drawn. The walls and the windows are too, as
  // one block, until manor-view.js draws the hollow house in their place.
  const bodies = new Map(), gone = new T.Matrix4().makeScale(0, 0, 0);
  let hollow;
  function manor(b) {
    const { x, z, y: floor, turn, style, stones, bottom } = b, body = [];
    const wall = stucco(villaTones[style]), clad = [0x8a7a66, 0x6f7478, 0x9a8a72, 0x7d6a58, 0x77807c][style], white = 0xece7da;
    const box = (m, u, y, v, W, H, D) => add(m, x + turn * u, floor + y, z + turn * v, W, H, D);
    // As one piece from a to b along each axis
    const span = (m, x0, x1, y0, y1, z0, z1) => box(m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);
    for (const [i, o] of stones.entries()) {
      // The feet outside are drawn 3 cm above the ground, see the pools.
      const top = o.top + (i ? 0.03 : -0.01);
      add(i ? trim : concrete, o.x, (bottom + top) / 2, o.z, o.w, top - bottom, o.d);
    }
    // Hidden while somebody is close, so in batches of their own
    const solid = (m, u, y, v, W, H, D) => (add(m, x + turn * u, floor + y, z + turn * v, W, H, D, cube, 0, 'manor').body = body);
    solid(wall, 0, ceilings[1] / 2, 0, b.w, ceilings[1], b.d);
    for (const { level, axis, at, holes } of outer) {
      const base = level * high, out = Math.sign(at) * (Math.abs(at) + 0.07);
      // Panes side by side are one window.
      for (let i = 0; i < holes.length; ) {
        let [from, to, low, top, what] = holes[i], door = what === 'door' && top < 2.5;
        for (i++; i < holes.length && holes[i][0] === to && holes[i][3] === top && !door && !(holes[i][4] === 'door' && top < 2.5); i++) (to = holes[i][1]), (low = Math.min(low, holes[i][2]));
        const m = door ? timber : windows[(level + style + (Math.abs(from) > 7 ? 1 : 0)) % 3], y = base + (low + top) / 2, mid = (from + to) / 2;
        axis === 'x' ? solid(m, mid, y, out, to - from, top - low, 0.1) : solid(m, out, y, mid, 0.1, top - low, to - from);
      }
    }
    bodies.set(b, body);

    // The edge of the floor above, all around
    const [lower, upper] = [ceilings[0], high], W = b.w / 2, D = b.d / 2;
    for (const s of [-1, 1]) box(white, 0, (lower + upper) / 2, s * (D + 0.05), b.w + 0.2, upper - lower, 0.1), box(white, s * (W + 0.05), (lower + upper) / 2, 0, 0.1, upper - lower, b.d);
    // Balcony
    span(white, -W, W, lower, upper - 0.02, D + 0.1, veranda.to);
    span(timber, -W + 0.1, W - 0.1, lower - 0.03, lower, D + 0.12, veranda.to - 0.1);
    span(balconyGlass, -balcony.x, balcony.x, upper + 0.06, upper + balcony.rail - 0.04, balcony.z - 0.015, balcony.z + 0.015);
    span(metal, -balcony.x, balcony.x, upper + balcony.rail - 0.04, upper + balcony.rail, balcony.z - 0.03, balcony.z + 0.03);
    for (const s of [-1, 1]) {
      box(balconyGlass, s * balcony.x, upper + balcony.rail / 2, (D + balcony.z) / 2, 0.03, balcony.rail - 0.1, balcony.z - D);
      box(metal, s * balcony.x, upper + balcony.rail - 0.02, (D + balcony.z) / 2, 0.06, 0.04, balcony.z - D);
    }
    for (const [u, v, r, h] of posts) box(white, u, h / 2, v, 2 * r, h, 2 * r);
    // Roof with a wide edge, more of it over the balcony
    span(white, -W - 0.35, W + 0.35, roof - 0.35, roof, -D - 0.35, D + 1.4);
    span(timber, -W - 0.25, W + 0.25, roof - 0.375, roof - 0.35, D, D + 1.32);
    span(0x9b9d98, -W - 0.1, W + 0.1, roof, roof + 0.015, -D - 0.1, D + 1.15);
    span(metal, 3.6, 9.6, roof, roof + 0.95, -2.7, 2.7);
    span(solar, -10, -1.5, roof + 0.12, roof + 0.17, -3, 3);
    // Front door: a roof on two posts, stone beside it and timber up to the eaves
    span(white, -porch.x - 0.15, porch.x + 0.15, porch.canopy, porch.canopy + 0.26, -porch.to - 0.15, -D);
    span(timber, -porch.x, porch.x, porch.canopy - 0.03, porch.canopy, -porch.to, -D);
    for (const s of [-1, 1]) {
      box(concrete, s * 4.25, lower / 2, -D - 0.05, 3.6, lower, 0.1);
      box(clad, s * 4.25, lower / 2, -D - 0.09, 3.4, lower - 0.2, 0.04);
      for (let i = 0; i < 9; i++) box(timber, s * (2.62 + i * 0.4), (upper + roof - 0.35) / 2, -D - 0.09, 0.13, roof - 0.35 - upper, 0.18);
    }
  }
  // The one whose inside is on view, or none
  function open(b) {
    if (hollow === b) return;
    const list = [...(bodies.get(hollow) ?? []).map((o) => [o, o.original]), ...(bodies.get(b) ?? []).map((o) => [o, gone])];
    for (const [{ mesh, index }, matrix] of list) {
      mesh.setMatrixAt(index, matrix);
      mesh.instanceMatrix.addUpdateRange(index * 16, 16);
      mesh.instanceMatrix.needsUpdate = true;
    }
    hollow = b;
  }
  // The path to the street, and what `more` draws from nearby
  function lot(b, more) {
    const { x, z, facing, walk } = b;
    entries.push(walk);
    const key = Math.floor(x / 100) + ',' + Math.floor(z / 100);
    if (!lots.has(key)) lots.set(key, []);
    lots.get(key).push(() => {
      // Short segments follow the grade and stop at a public lane.
      // It starts where the steps of a trailer end.
      const last = b.trailer?.steps.at(-1), skip = last ? Math.abs(last.z - z) + last.d / 2 + walk.d / 2 - Math.abs(walk.z - z) : 0;
      const long = walk.d - skip, slabs = Math.ceil(long / 2.5);
      for (let i = 0; i < slabs; i++) {
        const len = long / slabs,
          start = z + facing * (Math.abs(walk.z - z) - walk.d / 2 + skip + i * len),
          end = start + facing * len;
        if (onLocalStreet(x, (start + end) / 2, 5.6)) break;
        const lo = height(x, start + facing * 0.01),
          hi = height(x, end);
        const slope = new T.Quaternion().setFromAxisAngle(
          new T.Vector3(1, 0, 0),
          -Math.atan((hi - lo) / (end - start)),
        );
        add(
          pavement,
          x,
          (lo + hi) / 2 - 0.07,
          (start + end) / 2,
          walk.w,
          0.17,
          Math.hypot(len, hi - lo) - 0.025,
          cube,
          slope,
          'flat',
        );
      }
      more();
    });
  }
  // A trailer on its slab, see trailers.js: two axles and blocks below it, a tow
  // bar at one end and wooden steps to the door. The windows are where the room
  // has them. Returns what only shows from nearby.
  function trailer(b) {
    const { x, z, w, d, h, style, facing } = b, { level, top, bottom, steps, hitch } = b.trailer, front = d / 2, room = trailerRoom(w);
    const box = (m, u, y, v, W, H, D, geo = cube, turn = 0) => add(m, x + u, level + y, z + facing * v, W, H, D, geo, turn);
    const color = bands[style], base = top - level, bogie = -w * 0.25, axles = [-1, 1].map((s) => bogie + (s * tyre.gap) / 2), hub = base + tyre.radius;
    add(concrete, x, (bottom + top) / 2, z, w + 0.3, top - bottom, d + 0.3);
    box(metal, 0, -0.03, 0, w - 0.06, 0.08, d - 0.06);
    for (const v of [-1, 1]) for (const u of axles) box(0x1c1f21, u, hub, v * (front - tyre.wide / 2 + 0.07), 2 * tyre.radius, 2 * tyre.radius, tyre.wide, wheel);
    // Boards close the gap on some of them.
    if (style % 2) {
      const from = bogie + 1.1, to = w / 2 - 0.05, end = bogie - 1.1;
      for (const v of [-1, 1]) box(timber, (from + to) / 2, base / 2, v * (front - 0.06), to - from, -base, 0.05), box(timber, (end - to) / 2, base / 2, v * (front - 0.06), end + to, -base, 0.05);
    }
    box(siding, 0, h / 2, 0, w, h, d);
    box(color, 0, 0.42, 0, w + 0.04, 0.47, d + 0.04);
    box(trim, 0, h, 0, w + 0.65, 0.22, d + 0.65);
    // Each window with its place on the wall: u and v of the middle, and how far
    // it goes along x and z
    const panes = room.windows.map(({ side, at, w: wide, low, high }, i) => {
      const long = side === 'front' || side === 'back', near = side === 'front' || side === 'right' ? 1 : -1;
      return { long, near, wide, low, high, y: (low + high) / 2, tall: high - low, u: long ? facing * at : near * facing * (w / 2), v: long ? near * front : front + at, glass: windows[(i + style) % 3] };
    });
    for (const o of panes) box(o.glass, o.u, o.y, o.v, o.long ? o.wide : 0.1, o.tall, o.long ? 0.1 : o.wide);
    box(timber, 0, 1.08, front + 0.03, 0.98, 2.12, 0.1);
    // The steps are drawn 3 cm higher, like all the paving.
    for (const o of steps) add(timber, o.x, o.top - 0.01, o.z, o.w, 0.08, o.d + 0.03);
    const [landing, ...flight] = steps;
    add(0x6b5138, landing.x, (bottom + landing.top) / 2 - 0.03, landing.z, landing.w - 0.14, landing.top - bottom - 0.05, landing.d - 0.14);
    entries.push(...steps);
    return () => {
      for (const v of [-1, 1]) {
        box(metal, 0, -0.16, v * 1.1, w - 0.1, 0.2, 0.16);
        for (const u of axles) {
          box(color, u, hub, v * front, 1.12, 1.12, 0.05, arch);
          box(0x15181a, u, hub, v * front, 0.98, 0.98, 0.07, arch);
          box(0xc4c9ca, u, hub, v * (front + 0.035), 0.46, 0.46, 0.09, wheel);
        }
        // Blocks under the beams
        for (const u of [-w / 2 + 0.5, w * 0.08, w / 2 - 0.5]) box(concrete, u, (base - 0.26) / 2, v * (front - 0.32), 0.42, -0.26 - base, 0.42), box(metal, u, -0.17, v * (front - 0.32), 0.3, 0.2, 0.3);
        // Tow bar: two beams that meet, on a leg
        box(metal, w / 2 + 0.56, base + 0.38, v * 0.42, 1.55, 0.12, 0.1, cube, v * facing * Math.atan2(0.84, 1.3));
        box(0xe9ebe8, w / 2 + 0.32, base + 0.7, v * 0.19, 0.3, 0.52, 0.3, bottle), box(0xb4573f, w / 2 + 0.32, base + 0.99, v * 0.19, 0.12, 0.09, 0.12, bottle);
        for (const s of [-1, 1]) box(trim, s * (w / 2 - 0.02), h / 2, v * (front - 0.02), 0.1, h, 0.1);
        for (const o of flight) add(0x6b5138, o.x + v * (o.w / 2 - 0.12), (bottom + o.top) / 2 - 0.04, o.z, 0.09, o.top - bottom - 0.03, o.d);
        box(metal, v * 0.98, 2.5, front + 0.5, 0.05, 0.05, 1);
      }
      const end = w / 2 + 1.2, y = top + 0.38;
      box(0x8b9294, end + 0.02, base + 0.43, 0, 0.3, 0.14, 0.16);
      add(metal, x + end - 0.12, (hitch.y - 0.1 + y) / 2, z, 0.09, y - hitch.y + 0.1, 0.09);
      // Door with its frame, roof, small pane, handle and lamp
      box(trim, 0, 1.13, front, 1.16, 2.26, 0.1);
      box(trim, 0, 2.6, front + 0.55, 2.1, 0.1, 1.1);
      box(windows[0], 0, 1.62, front + 0.085, 0.44, 0.52, 0.01);
      box(0xdba864, facing * 0.38, 1.04, front + 0.1, 0.05, 0.16, 0.05);
      box(light, facing * 0.72, 1.95, front + 0.06, 0.1, 0.17, 0.08);
      // Frames of the windows, with a sill and a bar in the middle of the wide ones
      for (const { long, near, wide, low, y, tall, u, v } of panes) {
        const put = (along, up, off, W, H, D) => (long ? box(trim, u + along, up, v + near * off, W, H, D) : box(trim, u + near * facing * off, up, v + along, D, H, W));
        put(0, y, 0, wide + 0.16, tall + 0.16, 0.07);
        put(0, low - 0.07, 0.05, wide + 0.24, 0.06, 0.16);
        if (wide > 1) put(0, y, 0.05, 0.06, tall, 0.03);
      }
    };
  }
  function neighborhood(b) {
    if (b.kind === 'trailer') return lot(b, trailer(b));
    const { x, z, w, d, h, kind, floors, style, facing } = b;
    const villa = kind === 'villa',
      flat = kind === 'flats';
    const base = villa ? b.y :
      Math.max(...[-1, 1].flatMap((i) => [-1, 1].map((j) => height(x + (i * w) / 2, z + (j * d) / 2)))) + 0.18;
    const box = (m, u, y, v, W, H, D, geo = cube) => add(m, x + u, base + y, z + facing * v, W, H, D, geo);
    if (villa) manor(b);
    else shell();
    function shell() {
      // Five kinds of small apartment blocks, whatever their neighbours are.
      const own = flat ? Math.floor(Math.abs(x * 7.3 + z * 3.1)) : 0, look = flat ? own % 5 : -1;
      const color = flat
        ? [0xe2d7c6, 0xc98a6b, 0xa9bcb2, 0xd9b96f, 0xb9c4cb, 0xb86f55, 0xe8e2d6][Math.floor(own / 5) % 7]
        : [0xe2d7c6, 0xd1b5a4, 0xabbab3, 0xc5ac7e, 0xbcb9b0][style];
      const tile = [0x874a36, 0x464950, 0x535e66, 0x904f3a, 0x695249][style];
      const front = d / 2;
      box(concrete, 0, -1, 0, w + 0.16, 2, d + 0.16);
      box(stucco(color), 0, h / 2, 0, w, h, d);
      box(metal, 0, h, 0, w + 0.65, 0.22, d + 0.65);
      if (!flat || look === 1) box(roofing(tile), 0, h + 0.86, 0, w + 1.12, 1.78, d + 1.12, roofShape);
      if (flat && look !== 1) box(metal, -w * 0.24, h + 0.52, 0, w * 0.22, 1, d * 0.27);
      if (flat) apartments(b, box, look, own, color);
      for (let i = 0; i < floors; i++) {
        const mid = i * 3.15 + 1.68;
        for (const side of [-1, 1]) {
          const span = flat ? 0.37 : 0.222;
          box(windows[(i + style) % 3], w * 0.255 * side, mid, 0, w * span, 1.54, d + 0.09);
        }
        box(windows[(style + 1) % 3], 0, mid, 0, w + 0.09, 1.39, d * 0.28);
        if (i > 0 && look === 0) {
          box(trim, 0, mid - 1.63, front + 0.7, w + 0.7, 0.21, 1.84);
          box(metal, 0, mid - 0.66, front + 1.53, w, 0.09, 0.11);
          box(color, 0, mid - 1.1, front + 1.53, w, 0.85, 0.08);
        }
      }
      box(timber, 0, 1.22, front + 0.06, 1.42, 2.44, 0.15);
      box(metal, 0, 2.63, front + 0.52, 2.43, 0.16, 1.37);
    }
    if (b.pool) {
      // The measures of yard-pools.js, 3 cm higher like all the paving: the feet
      // are drawn that much above the ground.
      const { pool } = b, lift = 0.03, top = pool.top + lift, level = pool.level + lift;
      const slab = (m, o, from, to) => add(m, o.x, (from + to) / 2, o.z, o.w, to - from, o.d);
      for (const o of pool.sides) slab(trim, o, pool.bottom, top);
      for (const o of pool.steps) slab(trim, o, pool.bottom, o.top + lift);
      slab(water, pool.water, level - 0.2, level);
      entries.push(pool.deck, ...pool.steps);
      for (const o of pool.loungers) {
        const part = (m, y, v, W, H, D, tilt = 0) =>
          add(m, o.x, top + y, o.z + facing * v, W, H, D, cube, new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), facing * tilt));
        part(timber, 0.13, 0, o.w, 0.26, o.d);
        part(trim, 0.31, 0.32, o.w - 0.1, 0.1, 1.32);
        part(trim, 0.53, -0.62, o.w - 0.1, 0.1, 0.76, 0.75);
        part(0x2f7d84, 0.68, -0.74, 0.56, 0.1, 0.24, 0.75);
      }
    }
    lot(b, () => {
      if (b.pool) poolside(b.pool);
      const front = d / 2;
      if (villa) {
        // Veranda and porch, with lamps on both sides of the front door
        for (const o of b.stones.slice(1)) if (Math.min(o.w, o.d) > 1) plates(o, o.top + 0.03);
        for (const u of [-2.38, 2.38]) box(metal, u, 1.95, front + 0.05, 0.13, 0.34, 0.1), box(light, u, 1.95, front + 0.115, 0.08, 0.26, 0.05);
        for (const u of [-9.6, 0, 9.6]) box(light, u, 3.155, -front - 2.4, 0.5, 0.02, 0.5);
      } else {
        // Down to the land wherever that falls away in front of the door
        const low = Math.min(...[-1.3, 0, 1.3].flatMap((u) => [0, 1.8].map((v) => height(x + u, z + facing * (front + v))))) - base - 0.12;
        box(concrete, 0, Math.min(-0.24, (0.04 + low) / 2), front + 0.89, 2.6, Math.max(0.56, 0.04 - low), 1.8);
        box(light, 0.49, 2.13, front + 0.15, 0.1, 0.17, 0.08);
      }
      if (kind === 'town' || villa)
        for (const side of [-1, 1]) {
          const X = x + side * w * 0.27,
            Z = z + facing * (front + 4);
          if (onLocalStreet(X, Z, 7)) continue;
          const y = height(X, Z);
          add(concrete, X, y + 0.15, Z, w * 0.38, 0.47, 1.27);
          for (let j = -2; j <= 2; j++)
            spray(X + j * w * 0.07, y + 0.7, Z, w * 0.13, 1.6, j === -1 ? 2 : 1, 4);
        }
    });
  }
  function build(b) {
    const { x, z, w, d } = b;
    const style = (Math.abs(x) + Math.abs(z)) % 3;
    const wall = stucco([trim, 0xa5a39b, 0xe5d6bf][style]);
    const box = (m, X, y, Z, W, H, D, angle = 0) => add(m, x + X, b.y + y, z + Z, W, H, D, cube, angle);
    const { offset: upper, upperWalls, doors, glazing, planters, slab, flooring } = housePlan(b);
    const part = (shape, m, base, top) =>
      box(m, shape.x, (base + top) / 2, shape.z, shape.w, top - base, shape.d);
    // Hollow shell. Keep the balcony and eaves, cut the stairwell through
    // the upper slab, and leave the same opening in every facade layer.
    box(concrete, 0, 0, 0, w + 0.14, groundLevel * 2, d + 0.14);
    // Living room and bedroom windows retain a solid sill for movement
    // but have clear glazing, so the actual street is visible from inside.
    function windowWall(shape, base, top, { at: mid, y, w: width, h }, side = 0) {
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
            shape.z < -6 ? 0.22 : -0.22,
            0.123,
            h + 0.51,
            0.07 + (j % 2) * 0.08,
          );
      }
      panel(oakSill, mid, y - h / 2 - 0.09, 0, width + 0.22, 0.12, 0.45);
    }
    const oakSill = 0x926340;
    for (const shape of groundWalls) {
      if (shape.z > 6 && shape.x < 0) windowWall(shape, groundLevel, 3.4, groundPanes.front);
      else if (shape.d > 13 && shape.x < 0) windowWall(shape, groundLevel, 3.4, groundPanes.left, -1);
      else if (shape.d > 13) windowWall(shape, groundLevel, 3.4, groundPanes.right, 1);
      else part(shape, wall, groundLevel, 3.4);
    }
    for (const shape of slab) part(shape, trim, 3.38, upperLevel);
    for (const shape of upperWalls) {
      if (shape.d > 12) windowWall(shape, upperLevel, 6.76, upperPanes.side, Math.sign(shape.x));
      else if (shape.z < -6) {
        for (const s of [-1, 1]) {
          const x = upper + (s * shape.w) / 4, { rear } = upperPanes;
          windowWall({ ...shape, x, w: shape.w / 2 }, upperLevel, 6.76, { ...rear, at: upper + s * rear.at });
        }
      } else part(shape, stucco(trim), upperLevel, 6.76);
    }
    for (const shape of flooring) part(shape, floorboards, upperLevel, upperLevel + 0.009);
    part(stairBack, trim, groundLevel, upperLevel);
    // The same opening is visible from inside and outside. The two middle
    // panes run on a separate track behind the fixed panes at the ends.
    const cladding = style === 1 ? timber : wall;
    let start = upper - 7.15;
    for (const d of glazing) {
      const end = d.x - d.w;
      box(cladding, (start + end) / 2, 5.24, facadeZ, end - start, 3.04, 0.24);
      start = d.x + d.w;
    }
    const end = upper + 7.15;
    box(cladding, (start + end) / 2, 5.24, facadeZ, end - start, 3.04, 0.24);
    for (const door of doors) {
      const { x: u, z: v, w, base, height: h, slide } = door;
      const y = base + h / 2,
        top = base === upperLevel ? 6.76 : 3.4;
      const slider = { lot: b.lot, bit: door.bit, parts: [], progress: 0 };
      sliders.push(slider);
      // Keep moving parts in the city's instanced material batches.
      function moving(travel, ...args) {
        const matrix = box(...args);
        matrix.slider = slider;
        matrix.travel = travel;
      }
      const span = slide ? w : w * 2;
      box(slide ? wall : cladding, u, (base + h + top) / 2, v, span, top - base - h, slide ? 0.18 : 0.24);
      box(metal, u, base + h, v, span + 0.12, 0.1, 0.26);
      for (const s of [-1, 1]) box(metal, u + (s * span) / 2, y, v, 0.09, h, 0.25);
      if (slide) {
        const travel = slide * w;
        moving(travel, timber, u, y, v, w, h, 0.1);
        // Inlaid brass pull and dark stile on both faces of the pocket door.
        moving(travel, metal, u - slide * (w / 2 - 0.22), y, v, 0.19, h, 0.108);
        moving(travel, 0xdba864, u - slide * (w / 2 - 0.22), base + 1.14, v, 0.057, 0.56, 0.15);
        continue;
      }
      box(metal, u, base + 0.016, v, span, 0.034, 0.22);
      for (const s of [-1, 1]) {
        const travel = (s * w) / 2;
        box(balconyGlass, u + travel * 1.5, y, v + 0.052, w / 2, h, 0.035);
        box(metal, u + travel, y, v + 0.052, 0.067, h, 0.083);
        moving(travel, balconyGlass, u + travel / 2, y, v - 0.05, w / 2, h, 0.035);
        for (const edge of [0, 1])
          moving(travel, metal, u + travel * edge + s * 0.024, y, v - 0.05, 0.055, h, 0.075);
        moving(travel, 0xdba864, u + s * 0.092, base + 1.12, v - 0.05, 0.052, 0.51, 0.12);
        for (let j = 0; j < 7; j++)
          box(
            curtain,
            u + s * (w + 0.1 - j * 0.108),
            y + 0.12,
            v - 0.25,
            0.117,
            h + 0.15,
            0.08 + (j % 2) * 0.08,
          );
      }
    }
    box(floorboards, upper, upperLevel + 0.004, 7.2, 14.4, 0.01, 2.67);
    for (let i = 0; i < stair.steps; i++) {
      const top = groundLevel + ((upperLevel - groundLevel) * (i + 1)) / stair.steps;
      box(timber, stepX(i), (groundLevel + top) / 2, stair.z, tread, top - groundLevel, 2 * stair.half);
    }
    box(metal, upper, 6.91, -0.56, 15.13, 0.28, d - 0.24);
    box(trim, upper, 6.72, -0.56, 15, 0.16, d - 0.32);
    box(timber, 2.1, 1.74, 7.09, 1.8, 3.28, 0.26);
    box(timber, 6.5, 1.74, 7.09, 3, 3.28, 0.26);
    box(timber, 4, 3.1, 7.09, 2, 0.56, 0.26);
    for (const side of [-1, 1]) box(metal, 4 + side, 1.47, 7.18, 0.12, 2.76, 0.25);
    box(metal, 4, 2.82, 7.18, 2.12, 0.12, 0.25);
    box(metal, 0, 3.42, 8.79, 17.69, 0.095, 0.12);
    box(timber, 0, 3.34, 7.86, 16.91, 0.104, 1.8);
    // A clear drive-through opening accommodates a parked car and a person.
    box(metal, 13, 3.12, 0, 7.4, 0.29, 10.8);
    box(timber, 13, 2.91, 0, 7.1, 0.15, 10.5);
    for (const s of [-1, 1])
      for (const f of [-1, 1]) box(metal, 13 + s * 3.2, 1.46, 4.7 * f, 0.24, 2.94, 0.24);
    box(pavement, 13, -0.11, 7, 7.19, 0.267, 25);
    entries.push({ x: x + 13, z: z + 7, w: 7.2, d: 25 }, { x: x + 4, z: z + 13.5, w: 2.4, d: 13 });
    box(pavement, 4, -0.093, 13.5, 2.32, 0.24, 13);
    box(light, 13, 2.82, 0.93, 2.65, 0.07, 0.17);
    for (const s of [-1, 1]) {
      box(metal, 4 + s * 1.61, 2.15, 7.27, 0.25, 0.61, 0.21);
      box(light, 4 + s * 1.61, 2.15, 7.39, 0.17, 0.32, 0.064);
    }
    const key = Math.floor(x / 100) + ',' + Math.floor(z / 100);
    if (!lots.has(key)) lots.set(key, []);
    lots.get(key).push(() => {
      const r = random(x * 807 + z * 41);
      box(concrete, 4, 0.072, 8.03, 2.85, 0.156, 1.46);
      for (let i = 0; i < 9; i++) box(metal, 6.09 + i * 0.214, 1.78, 7.37, 0.062, 3.22, 0.25);
      box(metal, upper, 4.68, balconyFront, 14.6, 0.071, 0.078);
      box(metal, upper, 3.89, balconyFront, 14.6, 0.067, 0.075);
      for (let i = -18; i <= 18; i++) box(metal, upper + i * 0.4, 4.19, balconyFront, 0.045, 1, 0.046);
      for (const pot of planters) {
        part(pot, timber, upperLevel, 4.25);
        for (let k = -1; k <= 1; k++)
          spray(x + pot.x + k * 0.6, b.y + 4.48, z + pot.z, 1.4, 1.28, k === 0 ? 2 : 0, 4, r);
      }
      for (const s of [-1, 1]) {
        box(metal, upper + s * 7.2, 4.68, 7.22, 0.078, 0.071, 2.56);
        for (let i = 0; i < 6; i++) box(metal, upper + s * 7.2, 4.19, 6.08 + i * 0.4, 0.046, 1, 0.045);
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
        const grow = () => tree(o.x, o.z, b.y, o.k, o.flower, false, r);
        if (o.kind === 'tree') snaps(o) ? breakable(o, grow) : grow();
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
    neighborhood,
    open,
    detail(i, j) {
      for (const render of lots.get(i + ',' + j) || []) render();
    },
    update(day, open, delta) {
      for (const slider of sliders) {
        const target = open?.[slider.lot] & slider.bit ? 1 : 0;
        if (slider.progress === target) continue;
        const step = delta * 4;
        slider.progress = target ? Math.min(1, slider.progress + step) : Math.max(0, slider.progress - step);
        const t = slider.progress ** 2 * (3 - 2 * slider.progress);
        for (const { mesh, index, original, travel } of slider.parts) {
          shifted.copy(original);
          shifted.elements[12] += t * travel;
          mesh.setMatrixAt(index, shifted);
          mesh.instanceMatrix.needsUpdate = true;
        }
      }
      balconyGlass.emissiveIntensity = 0.28 * (1 - day);
      // Lamps under the water in the evening
      water.emissiveIntensity = 0.5 * (1 - day);
      drift = (drift + delta) % 1000;
      ripples.offset.set(0.03 * Math.sin(drift * 0.31) + drift * 0.004, 0.035 * Math.cos(drift * 0.23));
      curtain.emissiveIntensity = 0.44 * (1 - day);
      windows.forEach((m, i) => (m.emissiveIntensity = 0.022 + (1 - day) * [0.25, 1.6, 1.13][i]));
    },
  };
}
