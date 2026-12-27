// The beach house next to the player, hollow and furnished, with real walls and
// glass on the real beach. There is one for each colour, which moves to the
// nearest house. The others are the solid model of shore-models.js.
import * as T from 'three';
import { leafView } from './leaf-view.js';
import { hotelKit } from './resort-view.js';
import { villaPlants, villaShell } from './shore-models.js';
import { deck, doors, ground, high, items, low, outdoors, outer, rise, stair, upper } from './villa-plan.js';
import { dist, height } from './world.js';
import { villas } from './shore.js';

const { PI, abs, atan2, hypot, max, min, round } = Math;
const reach = 70;

// The kitchen of a home, drawn like the furniture of resort-view.js
export function fittings({ k, look, white, ink, brass }) {
  const steel = 0xc3cacc;
  return {
    counter(w, d, h, o) {
      k(white, 0, h / 2 - 0.02, -0.02, w, h - 0.1, d - 0.06), k(ink, 0, 0.05, 0, w - 0.04, 0.1, d - 0.12), k(look.wood, 0, h - 0.02, 0, w + 0.03, 0.05, d + 0.03, 'box', 'polished');
      const n = round(w / 0.6);
      for (let i = 0; i < n; i++) k(0xe6dfd0, (i + 0.5 - n / 2) * (w / n), h / 2, d / 2 - 0.04, w / n - 0.03, h - 0.22, 0.03), k(brass, (i + 0.5 - n / 2) * (w / n), h - 0.17, d / 2 - 0.01, 0.16, 0.02, 0.03, 'box', 'metal');
      if (o.sink) {
        k(steel, -0.35, h + 0.008, 0.02, 0.62, 0.02, 0.42, 'box', 'metal'), k(0x59666a, -0.35, h + 0.014, 0.02, 0.5, 0.02, 0.32, 'box', 'metal'), k(steel, -0.35, h + 0.18, -0.2, 0.035, 0.34, 0.035, 'cylinder', 'metal'), k(steel, -0.35, h + 0.34, -0.1, 0.03, 0.03, 0.22, 'box', 'metal');
        for (const s of [-1, 0, 1]) k(white, s * 0.72, 1.85, -d / 2 + 0.17, 0.7, 0.7, 0.34), k(brass, s * 0.72 + 0.26, 1.6, -d / 2 + 0.35, 0.02, 0.16, 0.03, 'box', 'metal');
        k(0xfff0cf, 0, 1.49, -d / 2 + 0.2, w - 0.2, 0.02, 0.05, 'box', 'lit');
      }
      if (o.stove) {
        k(ink, 0.72, h + 0.01, 0, 0.62, 0.02, 0.5, 'box', 'polished');
        for (const s of [-1, 1]) for (const v of [-1, 1]) k(0x51595c, 0.72 + s * 0.15, h + 0.022, v * 0.12, 0.2, 0.01, 0.2, 'cylinder', 'metal');
        k(0xc4452f, 0.87, h + 0.1, -0.12, 0.24, 0.15, 0.24, 'cylinder', 'polished'), k(ink, 0.72, 0.5, d / 2 - 0.02, 0.54, 0.4, 0.03, 'box', 'polished');
        k(look.dark, -0.7, h + 0.02, 0.05, 0.42, 0.03, 0.26), k(0xe0a24a, -0.78, h + 0.08, 0.05, 0.1, 0.09, 0.1, 'sphere'), k(0x7fa83f, -0.66, h + 0.08, 0.07, 0.1, 0.09, 0.1, 'sphere');
      }
    },
    fridge(w, d, h) {
      k(0xdfe5e5, 0, h / 2, 0, w, h, d, 'rounded', 'polished'), k(ink, 0, h * 0.64, d / 2 + 0.002, w - 0.04, 0.02, 0.01);
      for (const [y, tall] of [[h * 0.4, 0.5], [h * 0.8, 0.3]]) k(steel, -w / 2 + 0.1, y, d / 2 + 0.03, 0.03, tall, 0.03, 'box', 'metal');
    },
  };
}

export function villaView(scene) {
  const lamp = { value: 0.3 }, indoors = hotelKit.softLight(lamp), { solids } = hotelKit;
  const finish = { ...hotelKit.finishes(indoors), plain: new T.MeshStandardMaterial({ roughness: 0.82 }) };
  const wood = hotelKit.woodFloor(indoors, 'beach'), outside = new T.MeshStandardMaterial({ roughness: 0.7, map: wood.map });
  const tiles = indoors({ roughness: 0.3, map: hotelKit.picture(256, 256, 0.8, (c, rng) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      c.fillStyle = ['#b9d3d0', '#c6dcd9', '#aecac7'][Math.floor(rng() * 3)];
      c.fillRect(i * 64, j * 64, 62, 62);
    }
  }) });
  const built = new Map();
  let shown;

  function build(color) {
    const tint = new T.Color(color), root = new T.Group(), leaves = [leafView(), leafView()];
    const look = { ...hotelKit.look, wall: 0xf1ebde, accent: tint.clone().lerp(new T.Color(0x1f6f78), 0.45).getHex() };
    const batches = new Map(), place = new T.Matrix4(), local = new T.Matrix4(), q = new T.Quaternion(), euler = new T.Euler(), at = new T.Vector3(), size = new T.Vector3(), tone = new T.Color();
    const k = (paint, x, y, z, w, h, d, shape = 'box', mat = 'matte', rx = 0, ry = 0, rz = 0) => {
      const key = shape + mat;
      if (!batches.has(key)) batches.set(key, { shape, mat, list: [] });
      local.compose(at.set(x, y, z), q.setFromEuler(euler.set(rx, ry, rz)), size.set(w, h, d));
      batches.get(key).list.push([new T.Matrix4().multiplyMatrices(place, local), paint]);
    };
    const lay = (material, x0, x1, z0, z1, y) => {
      const g = new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), { uv, position } = g.attributes;
      for (let i = 0; i < 4; i++) uv.setXY(i, position.getX(i), -position.getZ(i));
      const o = new T.Mesh(g, material);
      o.receiveShadow = true;
      root.add(o);
    };
    const ink = 0x24292c, brass = 0xd0a35d, white = 0xf6f2e8;
    // Everything outside, as on the solid model
    villaShell({
      box: (x, y, z, w, h, d, paint) => k(paint, x, y, z, w, h, d, 'box', 'plain'),
      bar: ([x0, y0, z0], [x1, y1, z1], r, paint) => k(paint, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, abs(x1 - x0) + 2 * r, abs(y1 - y0) + 2 * r, abs(z1 - z0) + 2 * r, 'box', 'plain'),
      post: (x, y, z, r, h, paint) => k(paint, x, y, z, 2 * r, h, 2 * r, 'cylinder', 'plain'),
    }, color);
    villaPlants((x, y, z, w, h, d, paint) => k(paint, x, y, z, w, h, d, 'sphere', 'plain'));

    // ------------------------------------------------------------ The shell
    for (const { level, axis, at: line, from, to, holes } of outer) {
      const base = level ? high : low, tall = (level ? upper.top + 0.2 : ground.top) - base, side = Math.sign(line);
      const piece = (a, b, y0, y1) => {
        if (b - a < 0.001 || y1 - y0 < 0.001) return;
        for (const [mat, off, paint] of [['plain', 0.05, 0xf4efe4], ['matte', -0.05, look.wall]]) {
          const z = line + side * off, x = (a + b) / 2, y = base + (y0 + y1) / 2;
          axis === 'x' ? k(paint, x, y, z, b - a, y1 - y0, 0.1, 'box', mat) : k(paint, z, y, x, 0.1, y1 - y0, b - a, 'box', mat);
        }
      };
      const strip = (paint, along, y, long, h, thick, mat = 'plain') => (axis === 'x' ? k(paint, along, base + y, line, long, h, thick, 'box', mat) : k(paint, line, base + y, along, thick, h, long, 'box', mat));
      let a = from;
      for (const [x0, x1, y0, y1, what] of holes) {
        piece(a, x0, 0, tall);
        piece(x0, x1, 0, y0);
        piece(x0, x1, y1, tall);
        a = x1;
        const mid = (x0 + x1) / 2, long = x1 - x0, n = max(1, round(long / 1.4));
        if (what === 'door') {
          for (const x of [x0, x1]) strip(y1 < 2.5 ? look.dark : ink, x, y1 / 2, 0.07, y1, 0.24);
          strip(y1 < 2.5 ? look.dark : ink, mid, y1, long, 0.07, 0.24);
          continue;
        }
        strip(0xffffff, mid, (y0 + y1) / 2, long, y1 - y0, 0.015, 'glass');
        for (let i = 0; i <= n; i++) strip(ink, x0 + (long * i) / n, (y0 + y1) / 2, 0.06, y1 - y0, 0.09);
        for (const y of [y0 + 0.03, y1 - 0.03]) strip(ink, mid, y, long, 0.06, 0.1);
        if (y0 > 0.5) strip(look.wood, mid, y0 - 0.02, long + 0.14, 0.05, 0.34, 'matte');
        // Light curtains gathered at both ends
        if (y1 - y0 > 1.5) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
          const along = (s > 0 ? x1 : x0) - s * (0.07 + i * 0.1), depth = line - side * (0.17 + (i % 2) * 0.03), h = y1 - max(0.03, y0 - 0.4) + 0.1, y = base + y1 + 0.1 - h / 2;
          axis === 'x' ? k(0xfaf5ea, along, y, depth, 0.11, h, 0.06, 'cylinder') : k(0xfaf5ea, depth, y, along, 0.06, h, 0.11, 'cylinder');
        }
      }
      piece(a, to, 0, tall);
    }
    // Floors and ceilings, with the opening of the stairs
    const { foot, top, half } = stair, back = stair.z - half, front = stair.z + half;
    const open = (draw, x0, x1, z0, z1) => { for (const o of [[x0, x1, z0, back], [x0, x1, front, z1], [x0, foot, back, front], [top, x1, back, front]]) if (o[1] > o[0] && o[3] > o[2]) draw(...o); };
    lay(wood, -7.4, 7.4, -4.4, 4.4, low + 0.004);
    lay(tiles, 4.5, 7.4, -4.4, -1.94, low + 0.009);
    open((...o) => lay(wood, ...o, high + 0.006), upper.x0 + 0.1, upper.x1, -upper.z, upper.z);
    lay(outside, upper.x1, 6.9, -4.85, 4.85, high + 0.004);
    for (const s of [-1, 1]) lay(outside, -6.9, upper.x1, min(s * upper.z, s * 4.85), max(s * upper.z, s * 4.85), high + 0.004);
    open((x0, x1, z0, z1) => k(0xf8f3e8, (x0 + x1) / 2, ground.top - 0.01, (z0 + z1) / 2, x1 - x0, 0.03, z1 - z0, 'box', 'ceiling'), -7.4, 7.4, -4.4, 4.4);
    // The edge of the floor around the stairs
    const lip = (high + ground.top) / 2, deep = high - ground.top + 0.05;
    for (const z of [back, front]) k(look.wall, (foot + top) / 2, lip, z, top - foot + 0.06, deep, 0.05);
    for (const x of [foot, top]) k(look.wall, x, lip, stair.z, 0.05, deep - (x === top ? 0.06 : 0), 2 * half);
    k(0xf8f3e8, (upper.x0 + upper.x1) / 2, upper.top + 0.03, 0, upper.x1 - upper.x0 - 0.1, 0.06, 2 * upper.z - 0.1, 'box', 'ceiling');
    for (const [x, z, y] of [[-5.6, 0.6, ground.top], [-3.6, 2.6, ground.top], [-1.4, 0.6, ground.top], [2.2, -3.3, ground.top], [5.9, -3, ground.top], [5.6, -0.4, ground.top], [-3.9, 1.6, upper.top], [1.75, -2.6, upper.top], [1.75, 2.4, upper.top]])
      k(0xfff1d2, x, y - 0.04, z, 0.24, 0.03, 0.24, 'cylinder', 'lit');

    // ------------------------------------------------------------ The stairs
    const tread = (top - foot) / stair.steps, up = (high - low) / stair.steps;
    for (let i = 0; i < stair.steps; i++) {
      const x = foot + (i + 0.5) * tread, y = low + (i + 1) * up;
      k(white, x, (low + y) / 2 - 0.02, stair.z, tread, y - low - 0.04, 2 * half);
      k(look.wood, x - 0.015, y - 0.02, stair.z, tread + 0.03, 0.04, 2 * half);
      k(white, x, (low + y) / 2 + 0.05, front + 0.06, tread, y - low + 0.1, 0.12);
      if (i % 2) k(ink, x, y + 0.45, front + 0.06, 0.03, 0.86, 0.03, 'cylinder', 'metal');
    }
    const slope = atan2(high - low, top - foot), long = hypot(high - low, top - foot);
    k(look.wood, (foot + top) / 2, rise((foot + top) / 2) + 1, front + 0.06, long, 0.06, 0.08, 'box', 'matte', 0, 0, slope);

    // ------------------------------------------------------------- Furniture
    const extra = fittings({ k, look, white, ink, brass });
    for (const [level, list] of [[0, items[0]], [1, items[1]], [0, outdoors]]) {
      const kinds = { ...hotelKit.furniture({ k, c: look, brass, white, green: 0x3f7a3d, ink, level }), ...extra };
      for (const o of list) {
        if (!kinds[o.kind]) continue;
        const across = abs(o.fx) > abs(o.fz);
        place.makeRotationY(atan2(o.fx, o.fz)).setPosition(o.x, level ? high : low, o.z);
        kinds[o.kind](across ? o.d : o.w, across ? o.w : o.d, o.h, o);
      }
    }
    place.identity();
    // A mat at the door and lamps on both sides of it
    k(0x6b5138, 2.2, low + 0.012, -5.05, 1.1, 0.02, 0.6, 'box', 'plain');
    for (const s of [-1, 1]) k(ink, 2.2 + s * 0.95, 2.2, -4.56, 0.12, 0.26, 0.1, 'box', 'plain'), k(0xffe6b0, 2.2 + s * 0.95, 2.2, -4.63, 0.08, 0.18, 0.06, 'box', 'lit');
    for (const x of [-4.4, 0.9, 6]) k(0xffe6b0, x, 3.42, 4.56, 0.16, 0.05, 0.08, 'box', 'lit');

    for (const { shape, mat, list } of batches.values()) {
      const o = new T.InstancedMesh(solids[shape], finish[mat], list.length);
      list.forEach(([matrix, paint], i) => (o.setMatrixAt(i, matrix), o.setColorAt(i, tone.set(paint))));
      o.castShadow = o.receiveShadow = mat !== 'lit' && mat !== 'glass';
      if (mat === 'glass') o.renderOrder = 3;
      root.add(o);
    }
    const looks = { panel: look.wood, inset: new T.Color(look.wood).multiplyScalar(0.84).getHex(), handle: brass, frame: ink, trim: look.dark, wall: look.wall };
    leaves.forEach((leaf, level) => {
      leaf.build({ doors: doors.filter((o) => o.level === level) }, finish, looks, 2.27);
      leaf.group.position.y = level ? high : low;
      root.add(leaf.group);
    });
    root.visible = false;
    scene.add(root);
    return { root, leaves };
  }

  return {
    // The house that is drawn here at the moment
    near(q) {
      let best, least = reach;
      if (q.z > 4700) for (const v of villas) {
        const d = dist(v, q);
        if (d < least) (best = v), (least = d);
      }
      return best;
    },
    update(b, open = 0, day, delta) {
      const home = b && (built.get(b.color) ?? built.set(b.color, build(b.color)).get(b.color));
      if (shown && shown !== home) shown.root.visible = false;
      shown = home;
      if (!home) return;
      lamp.value = 0.52 - 0.24 * day;
      home.root.visible = true;
      home.root.position.set(b.x, height(b.x, b.z), b.z);
      home.leaves.forEach((leaf, level) => {
        const list = doors.filter((o) => o.level === level);
        // Another house: its doors are as they are, without moving.
        leaf.update(list.flatMap((o, i) => (open & o.bit ? [i] : [])), home.lot === b.lot ? delta : 9);
      });
      home.lot = b.lot;
    },
  };
}
