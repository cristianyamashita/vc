import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { geometries, smudge } from './shop-rooms.js';
import { stairwell, storey } from './addresses.js';
import { blockPoint, house, storeys } from './seafront.js';
import { passage, plan } from './resort-rooms.js';
import { random } from './world.js';

// The inside of the resorts, from the plans in resort-rooms.js: marble in the
// lobby, corridors with carpet, suites with a balcony. Through the glass one
// sees the real pool, avenue and sea: see `outlook`. seafront-view.js draws the
// buildings from the outside, visit-view.js the stairs and the elevator.
const { PI, abs, cos, floor, max, min, round, sin } = Math;
const { width: W, depth: D, balcony, front, hall, core } = plan;
const top = 3.1;
const looks = {
  beach: { wall: 0xe9e2d4, wood: 0xb38b60, dark: 0x6d5138, accent: 0x1f8f8a, second: 0xe0a24a, sheet: 0xf7f5ef, carpet: ['#2b6f74', '#3b8586', '#d9c08a'], planks: ['#b8946a', '#c19d73', '#ad895f'] },
  river: { wall: 0xe0d7c6, wood: 0x7c5637, dark: 0x453022, accent: 0x44664a, second: 0xb0622f, sheet: 0xf4f0e6, carpet: ['#4a3a34', '#5b4840', '#b98d56'], planks: ['#8a6242', '#94694a', '#7d583a'] },
};
const picture = (w, h, metres, draw) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), random(w + h + round(metres * 10)));
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 8;
  map.repeat.setScalar(1 / metres);
  return map;
};

// The lamps of a hotel are always on. This gives everything the same soft
// light, whatever the hour outside.
const softLight = (lamp) => (more, gain = 1) => {
  const m = new T.MeshStandardMaterial(more);
  m.onBeforeCompile = (shader) => {
    shader.uniforms.lamp = lamp;
    shader.fragmentShader = 'uniform float lamp;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * lamp * ${gain.toFixed(2)} * vec3(1., .93, .83) * (.82 + .18 * inverseTransformDirection(normal, viewMatrix).y);`);
  };
  return m;
  };
const finishes = (indoors) => ({ ceiling: indoors({ roughness: 1 }, 1.7), matte: indoors({ roughness: 0.8 }), polished: indoors({ roughness: 0.22, metalness: 0.1 }), metal: indoors({ roughness: 0.32, metalness: 0.7 }), lit: new T.MeshBasicMaterial(),
  glass: new T.MeshStandardMaterial({ roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.13, depthWrite: false }),
  water: new T.MeshStandardMaterial({ color: 0x2fb3cc, roughness: 0.1, emissive: 0x178aa4, emissiveIntensity: 0.55 }) });
const woodFloor = (indoors, id) => indoors({ roughness: 0.5, map: picture(512, 512, 2.4, (c, rng) => {
  for (let i = 0; i < 12; i++) for (let x = -rng() * 260, n = 0; x < 512; n++) {
    const w = 190 + rng() * 170;
    c.fillStyle = (looks[id]?.planks ?? id)[floor(rng() * 3)];
    c.fillRect(x, (i * 512) / 12, w - 1.5, 512 / 12 - 1.5);
    c.fillStyle = '#00000012';
    for (let k = 0; k < 9; k++) c.fillRect(x + rng() * w * 0.6, (i * 512) / 12 + rng() * 38, 40 + rng() * 90, 1.4);
    x += w;
  }
}) });
const solids = { ...geometries, disk: new T.CylinderGeometry(0.5, 0.5, 1, 40), ring: new T.TorusGeometry(0.46, 0.04, 8, 48).rotateX(PI / 2) };
// What the other homes take from here, see villa-view.js, trailer-view.js and home-view.js
export const hotelKit = { softLight, finishes, woodFloor, picture, solids, furniture, look: looks.beach };

export function resortView(scene, gpu, dome) {
  const lamp = { value: 0.3 }, indoors = softLight(lamp), finish = finishes(indoors);
  const marble = (base, vein, metres) => indoors({ roughness: 0.2, metalness: 0.06, map: picture(1024, 1024, metres, (c, rng) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      c.save();
      c.beginPath();
      c.rect(i * 256, j * 256, 256, 256);
      c.clip();
      c.fillStyle = `rgba(${rng() < 0.5 ? '255,255,255' : '90,70,50'},${rng() * 0.06})`;
      c.fillRect(i * 256, j * 256, 256, 256);
      for (let k = 0; k < 7; k++) {
        let x = i * 256 + rng() * 256, y = j * 256 - 20;
        c.strokeStyle = vein;
        c.globalAlpha = 0.1 + rng() * 0.3;
        c.lineWidth = 0.6 + rng() * 2.4;
        c.beginPath();
        c.moveTo(x, y);
        while (y < j * 256 + 280) c.lineTo((x += (rng() - 0.42) * 46), (y += 16 + rng() * 26));
        c.stroke();
      }
      c.restore();
      c.strokeStyle = '#8d806e66';
      c.lineWidth = 2;
      c.strokeRect(i * 256, j * 256, 256, 256);
    }
  }) });
  const stone = marble('#e6dccb', '#a48f74', 4.8), bath = marble('#dfe3e2', '#8b989b', 2.4);
  const tile = indoors({ roughness: 0.75, map: picture(256, 256, 1.6, (c, rng) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      c.fillStyle = ['#b9ab93', '#c2b49c', '#b1a38b'][floor(rng() * 3)];
      c.fillRect(i * 64, j * 64, 63, 63);
    }
  }) });
  const dressed = {};
  function materials(id) {
    return (dressed[id] ??= {
      wood: woodFloor(indoors, id),
      carpet: indoors({ roughness: 0.97, map: picture(256, 256, 1.5, (c, rng) => {
        const [base, soft, gold] = looks[id].carpet;
        c.fillStyle = base;
        c.fillRect(0, 0, 256, 256);
        c.lineWidth = 10;
        c.strokeStyle = soft;
        for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256], [128, 128]]) for (const r of [28, 58, 88]) c.beginPath(), c.arc(x, y, r, 0, 2 * PI), c.stroke();
        c.lineWidth = 2.4;
        c.strokeStyle = gold;
        for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256], [128, 128]]) c.beginPath(), c.arc(x, y, 44, 0, 2 * PI), c.stroke();
        for (let i = 0; i < 2600; i++) c.fillStyle = rng() < 0.5 ? '#ffffff10' : '#00000014', c.fillRect(rng() * 256, rng() * 256, 2, 2);
      }) }),
    });
  }
  // The numbers of the rooms: ten digits side by side
  const digits = new T.MeshBasicMaterial({ map: picture(640, 96, 1, (c) => {
    c.fillStyle = '#24343a';
    c.fillRect(0, 0, 640, 96);
    c.fillStyle = '#ffe9bf';
    c.font = 'bold 76px Arial';
    c.textAlign = 'center';
    for (let i = 0; i < 10; i++) c.fillText(i, 32 + i * 64, 74);
  }) });
  const digit = Array.from({ length: 10 }, (_, i) => {
    const g = new T.PlaneGeometry(0.1, 0.15), { uv } = g.attributes;
    for (let k = 0; k < 4; k++) uv.setX(k, (i + uv.getX(k)) / 10);
    return g;
  });
  const shade = new T.PlaneGeometry().rotateX(-PI / 2), soft = new T.MeshBasicMaterial({ color: 0, map: smudge(), transparent: true, depthWrite: false, opacity: 0.42 });
  const shapes = solids;

  // ------------------------------------------------------------------ Floor
  function build(parent, room) {
    const { a, level, stair, lift } = room, { resort, use, rear } = a.b, c = looks[resort.id], cloth = materials(resort.id);
    const root = new T.Group(), hallway = new T.Group(), fine = new T.Group();
    root.userData.hotel = true;
    root.add(hallway, fine);
    parent.add(root);
    // The frame of the building is also there on the floors above and below
    // that show through the stairwell, the furniture is not. What stands in
    // the corridor is also seen from the building next door.
    const nook = room.items.find((o) => o.kind === 'lounge'), gates = room.gates ?? [];
    let into = root, batches = new Map(), floors = new Map(), low = [];
    const place = new T.Matrix4(), local = new T.Matrix4(), q = new T.Quaternion(), euler = new T.Euler(), at = new T.Vector3(), size = new T.Vector3(), tone = new T.Color();
    function k(color, x, y, z, w, h, d, shape = 'box', mat = 'matte', rx = 0, ry = 0, rz = 0) {
      const key = shape + mat;
      if (!batches.has(key)) batches.set(key, { shape, mat, list: [] });
      local.compose(at.set(x, y, z), q.setFromEuler(euler.set(rx, ry, rz)), size.set(w, h, d));
      batches.get(key).list.push([new T.Matrix4().multiplyMatrices(place, local), color]);
    }
    const lay = (material, x0, x1, z0, z1, y = 0) => {
      if (x1 <= x0 || z1 <= z0) return;
      const g = new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), { uv, position } = g.attributes;
      for (let i = 0; i < 4; i++) uv.setXY(i, position.getX(i), -position.getZ(i));
      if (!floors.has(material)) floors.set(material, []);
      floors.get(material).push(g);
    };
    function finishUp() {
      for (const { shape, mat, list } of batches.values()) {
        const o = new T.InstancedMesh(shapes[shape], finish[mat], list.length);
        list.forEach(([matrix, color], i) => (o.setMatrixAt(i, matrix), o.setColorAt(i, tone.set(color))));
        o.receiveShadow = mat !== 'lit' && mat !== 'glass';
        o.castShadow = o.receiveShadow;
        if (mat === 'glass') o.renderOrder = 3;
        into.add(o);
      }
      for (const [material, list] of floors) {
        const o = new T.Mesh(mergeGeometries(list), material);
        list.forEach((g) => material === digits || g.dispose());
        o.receiveShadow = true;
        into.add(o);
      }
      if (low.length) {
        const o = new T.InstancedMesh(shade, soft, low.length);
        low.forEach(([x, z, w, d], i) => o.setMatrixAt(i, local.makeScale(w * 1.24 + 0.14, 1, d * 1.24 + 0.14).setPosition(x, 0.008 + (i % 40) * 0.0003, z)));
        o.renderOrder = 1;
        into.add(o);
      }
      batches = new Map(), floors = new Map(), low = [];
    }

    // ---------------------------------------------------- Floor and ceiling
    const L = W / 2, back = -D, hole = stairwell.half, brass = 0xd0a35d, white = 0xf6f2e8, green = 0x3f7a3d, ink = 0x24292c;
    const well = stair.front;
    if (!level) lay(stone, -L, L, back, 0);
    else {
      for (const [x0, x1] of fronts()) lay(tile, x0, x1, -balcony, 0), lay(cloth.wood, x0, x1, -front, -balcony);
      if (nook) lay(cloth.carpet, nook.x - nook.w / 2, nook.x + nook.w / 2, -front, 0);
      lay(cloth.carpet, -L, L, -hall, -front);
      for (const s of [-1, 1]) lay(cloth.wood, min(s * core, s * L), max(s * core, s * L), back, -hall), lay(cloth.carpet, min(s * hole, s * core), max(s * hole, s * core), back, -hall);
      lay(cloth.carpet, -hole, hole, well, -hall);
      k(white, 0, -0.14, well / 2, W, 0.24, -well);
      for (const s of [-1, 1]) k(white, (s * (L + hole)) / 2, -0.14, (well + back) / 2, L - hole, 0.24, well - back);
    }
    // The front without the lounge, which has no balcony
    function fronts() {
      return nook ? [[-L, nook.x - nook.w / 2], [nook.x + nook.w / 2, L]] : [[-L, L]];
    }
    const last = level === a.levels - 1, ceiling = 0xf1ece0, full = last ? top + 0.2 : storey;
    // Without the one above, the sun would shine through the building.
    if (last) k(ceiling, 0, top + 0.12, back / 2, W + 0.4, 0.24, D, 'box', 'ceiling');
    else {
      k(ceiling, 0, top + 0.12, well / 2, W + 0.4, 0.24, -well, 'box', 'ceiling');
      for (const s of [-1, 1]) k(ceiling, (s * (L + hole)) / 2, top + 0.12, (well + back) / 2, L - hole + 0.2, 0.24, well - back, 'box', 'ceiling');
    }
    // A wall along x with holes [from, to, low, high]
    function wall(color, z, holes, tall = full) {
      let x = -L - 0.2;
      for (const [from, to, y0, y1] of [...holes.sort((p, q) => p[0] - q[0]), [L + 0.2, L + 0.2, 0, 0]]) {
        if (from > x) k(color, (x + from) / 2, tall / 2, z, from - x, tall, 0.2);
        if (to > from) {
          if (y0) k(color, (from + to) / 2, y0 / 2, z, to - from, y0, 0.2);
          k(color, (from + to) / 2, (y1 + tall) / 2, z, to - from, tall - y1, 0.2);
        }
        x = to;
      }
    }
    const pane = (x0, x1, y0, y1, z, bars = 2, thick = 0.07) => {
      k(0xffffff, (x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, 0.015, 'box', 'glass');
      for (let i = 0; i <= bars; i++) k(ink, x0 + ((x1 - x0) * i) / bars, (y0 + y1) / 2, z, thick, y1 - y0, thick);
      for (const y of [y0 + thick / 2, y1 - thick / 2]) k(ink, (x0 + x1) / 2, y, z, x1 - x0, thick, thick);
    };
    const windows = [];
    if (level) for (const s of [-1, 1]) for (const u of [13, 24]) windows.push([s * u - 2.1, s * u + 2.1, 0.75, 2.65]);
    else for (const u of [-24, 13, 24].filter((u) => use !== 'spa' && (use !== 'lobby' || u !== -24) && (use !== 'dining' || u > 0))) windows.push([u - 2.1, u + 2.1, 0.9, 2.8]);
    const holes = [...windows, [lift.x - lift.door / 2, lift.x + lift.door / 2, 0, 2.16]];
    if (!level && rear !== undefined) holes.push([rear - 1.6, rear + 1.6, 0, 2.5]);
    wall(c.wall, back - 0.1, holes);
    for (const [x0, x1, y0, y1] of windows) {
      pane(x0, x1, y0, y1, back - 0.06, 2);
      k(c.wood, (x0 + x1) / 2, y0 - 0.03, back + 0.06, x1 - x0 + 0.3, 0.05, 0.34);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k(white, (s > 0 ? x1 : x0) + s * (0.1 + i * 0.13), 1.55, back + 0.1, 0.12, 2.9, i % 2 ? 0.09 : 0.05, 'cylinder');
    }
    for (const s of [-1, 1]) {
      // A window at each end of the corridor
      const x = s * (L + 0.1), z0 = -11.55, z1 = -9.85, y0 = 0.7, y1 = 2.7, tall = full;
      const gate = gates.find((g) => g.end === s);
      if (gate) {
        // Here the corridor goes on into the next building.
        const { half, deep, high } = passage, from = gate.at - half, to = gate.at + half, u = s * (L + deep / 2);
        k(c.wall, x, tall / 2, (back + from) / 2, 0.2, tall, from - back), k(c.wall, x, tall / 2, to / 2, 0.2, tall, -to);
        k(c.wall, x, (high + tall) / 2, gate.at, 0.2, tall - high, 2 * half);
        lay(cloth.carpet, min(s * L, s * (L + deep)), max(s * L, s * (L + deep)), from, to);
        k(white, u, -0.13, gate.at, deep, 0.24, 2 * half + 0.4), k(0xf1ece0, u, high + 0.06, gate.at, deep, 0.12, 2 * half + 0.4, 'box', 'ceiling');
        for (const z of [from - 0.05, to + 0.05]) k(c.wood, u, high / 2, z, deep + 0.06, high, 0.1);
        for (const e of [-1, 1]) for (const z of [from - 0.05, to + 0.05]) k(c.dark, u + e * (deep / 2 + 0.03), high / 2, z, 0.07, high, 0.16);
        for (const e of [-1, 1]) k(c.dark, u + e * (deep / 2 + 0.03), high + 0.05, gate.at, 0.07, 0.12, 2 * half + 0.26);
        k(brass, u, 0.008, gate.at, 0.07, 0.014, 2 * half, 'box', 'metal');
        k(0xfff1d2, u, high - 0.012, gate.at, 0.2, 0.03, 0.2, 'cylinder', 'lit');
      } else if (level) {
        k(c.wall, x, tall / 2, (back + z0) / 2, 0.2, tall, z0 - back), k(c.wall, x, tall / 2, z1 / 2, 0.2, tall, -z1);
        k(c.wall, x, y0 / 2, (z0 + z1) / 2, 0.2, y0, z1 - z0), k(c.wall, x, (y1 + tall) / 2, (z0 + z1) / 2, 0.2, tall - y1, z1 - z0);
        k(0xffffff, x, (y0 + y1) / 2, (z0 + z1) / 2, 0.015, y1 - y0, z1 - z0, 'box', 'glass');
        for (const z of [z0, (z0 + z1) / 2, z1]) k(ink, x, (y0 + y1) / 2, z, 0.08, y1 - y0, 0.07);
      } else {
        k(c.wall, x, tall / 2, back / 2, 0.2, tall, D);
        for (let i = 0; i < 34; i++) k(i % 2 ? c.wood : c.dark, s * (L - 0.03), top / 2, back * ((i + 0.5) / 34), 0.07, top, i % 2 ? 0.34 : 0.3);
      }
    }
    if (!level) {
      // The whole front is glass, with a door in the middle.
      for (const s of [-1, 1]) pane(s > 0 ? 1.75 : -L, s > 0 ? L : -1.75, 0.02, top, -0.12, 10, 0.1);
      k(c.dark, 0, 2.85, -0.12, 3.5, 0.5, 0.22);
      for (let i = 0; i <= 14; i += 2) { const x = (i / 14 - 0.5) * (W - 0.8); if (abs(x) > 2) k(c.wall, x, top / 2, -0.2, 0.55, top, 0.4); }
      for (const [x, z, s] of [[0, -0.12, -1], ...(rear === undefined ? [] : [[rear, back - 0.06, 1]])]) {
        for (const e of [-1, 1]) {
          k(0xffffff, x + e * 0.8, 1.28, z, 1.5, 2.5, 0.02, 'box', 'glass');
          for (const f of [-1, 1]) k(brass, x + e * 0.8 + f * 0.75, 1.28, z, 0.06, 2.5, 0.07, 'box', 'metal');
          for (const y of [0.06, 2.5]) k(brass, x + e * 0.8, y, z, 1.5, 0.09, 0.07, 'box', 'metal');
          k(brass, x + e * 0.2, 1.15, z + s * 0.09, 0.045, 0.9, 0.045, 'cylinder', 'metal');
        }
        k(0x5b2733, x, 0.012, z + s * 1.2, 2.6, 0.02, 1.9);
        k(0x12805f, x, 2.72, z + s * 0.16, 0.6, 0.2, 0.04, 'box', 'lit');
        k(0xffffff, x, 2.72, z + s * 0.19, 0.3, 0.05, 0.02, 'box', 'lit');
      }
    } else {
      // The railing of the balconies
      for (const [x0, x1] of fronts()) {
        const x = (x0 + x1) / 2, w = x1 - x0, n = round(w / 1.4);
        k(0xe8fbff, x, 0.56, -0.07, w, 0.94, 0.02, 'box', 'glass');
        k(0xc9d1d2, x, 1.07, -0.07, w, 0.06, 0.09, 'box', 'metal');
        for (let i = 0; i <= n; i++) k(0xc9d1d2, x0 + (i / n) * w, 0.53, -0.07, 0.04, 1.06, 0.05, 'box', 'metal');
      }
    }
    // Around the stairs and the elevator: wood, a painting and lamps
    const board = level ? core : 6.8;
    for (const s of [-1, 1]) {
      const from = s > 0 ? lift.x + lift.door / 2 + 0.11 : -board, to = s > 0 ? board : lift.x - lift.door / 2 - 0.11;
      if (to > from) k(c.wood, (from + to) / 2, 0.5, back + 0.02, to - from, 1, 0.04), k(brass, (from + to) / 2, 1.02, back + 0.03, to - from, 0.04, 0.06, 'box', 'metal');
    }

    // ------------------------------------------------------------- Ceilings
    const spot = (x, z) => k(0xfff1d2, x, top - 0.012, z, 0.2, 0.03, 0.2, 'cylinder', 'lit');
    if (level) {
      for (let x = -L + 2; x < L; x += 2.75) spot(x, -(front + hall) / 2);
      for (const s of [-1, 1]) for (const z of [-13.6, -16, -18.4]) spot(s * 4.6, z);
      if (nook) for (let x = nook.x - nook.w / 2 + 1.4; x < nook.x + nook.w / 2; x += 2.8) for (const z of [-1.8, -4.7, -7.6]) spot(x, z);
    } else {
      // A coffered ceiling with hidden light, and chandeliers
      for (const x of [-25, -15.2, 15.2, 25]) for (const z of [-3.4, -10, -16.6]) {
        k(0xfff0cf, x, top - 0.015, z, 7.2, 0.02, 0.1, 'box', 'lit'), k(0xfff0cf, x, top - 0.015, z - 4.4 + 2.2, 7.2, 0.02, 0.1, 'box', 'lit');
        spot(x, z - 1.1);
      }
      for (const [x, z, r] of [[0, -3.4, 1.9], [0, -13.4, 2.1], ...(use === 'dining' ? [[-15.5, -7, 1.6], [15.5, -7, 1.6]] : [])]) chandelier(x, z, r);
    }
    function chandelier(x, z, r) {
      k(brass, x, top - 0.12, z, 0.05, 0.3, 0.05, 'cylinder', 'metal');
      for (const [f, y] of [[1, 2.86], [0.62, 2.72], [0.3, 2.6]]) {
        k(brass, x, y, z, r * f, 0.5, r * f, 'ring', 'metal');
        const n = round(26 * f);
        for (let i = 0; i < n; i++) { const t = (i * 2 * PI) / n; k(0xfff1cc, x + 0.46 * r * f * cos(t), y - 0.07, z + 0.46 * r * f * sin(t), 0.055, 0.13, 0.055, 'sphere', 'lit'); }
      }
    }

    // ------------------------------------------------------------ Furniture
    const kinds = furniture({ k, c, brass, white, green, ink, level });
    const flat = new Set(['wall', 'lintel', 'glass', 'rug', 'mat', 'column', 'mirror', 'rail', 'guard', 'header', 'painting']);
    const partition = (o) => ['wall', 'lintel', 'header'].includes(o.kind);
    const shared = (o) => !level || (o.z < -front && (o.z > -hall || abs(o.x) < core)) || (nook && abs(o.x - nook.x) <= nook.w / 2 && o.z > -front);
    const stage = (o) => (partition(o) ? root : shared(o) ? hallway : fine), order = [root, hallway, fine];
    for (const o of [...room.items].sort((p, q) => order.indexOf(stage(p)) - order.indexOf(stage(q)))) {
      if (!kinds[o.kind]) continue;
      if (into !== stage(o)) place.identity(), finishUp(), (into = stage(o));
      const across = abs(o.fx) > abs(o.fz);
      place.makeRotationY(Math.atan2(o.fx ?? 0, o.fz ?? 1)).setPosition(o.x, 0, o.z);
      kinds[o.kind](across ? o.d : o.w, across ? o.w : o.d, o.h, o);
      if (!flat.has(o.kind) && !(level && o.z > -balcony)) low.push([o.x, o.z, o.w, o.d]);
    }
    place.identity();
    if (level) {
      for (const o of room.items) if (o.kind === 'bathfloor') lay(bath, o.x - o.w / 2, o.x + o.w / 2, o.z - o.d / 2, o.z + o.d / 2, 0.012);
      for (const o of room.items) if (o.kind === 'lintel') {
        const s = o.fz, text = String(o.number);
        [...text].forEach((n, i) => {
          const g = digit[n].clone().rotateY(s > 0 ? 0 : PI).translate(o.x + s * ((i - 1) * 0.1 - 1.05), 1.62, o.z + s * 0.095);
          if (!floors.has(digits)) floors.set(digits, []);
          floors.get(digits).push(g);
        });
      }
      // Lamps on the walls of the corridor
      for (const o of room.items) if (o.kind === 'lintel') for (const e of [-1, 1]) {
        k(brass, o.x + e * 1.75, 1.95, o.z + o.fz * 0.13, 0.05, 0.3, 0.08, 'box', 'metal');
        k(0xffe3ad, o.x + e * 1.75, 2.02, o.z + o.fz * 0.18, 0.13, 0.22, 0.13, 'cylinder', 'lit');
      }
    }
    finishUp();
    return { root, hallway, fine };
  }
  function clear(root) {
    root.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      else if (o.isMesh) o.geometry.dispose();
    });
  }

  // ---------------------------------------------------------------- Outlook
  // The rooms are far below the city. What one sees through their glass is the
  // city itself, photographed in every direction from in front of the same
  // floor, and again when the player moves on or time passes.
  const sides = [0, 1, 2, 3].map(() => ({ shot: { value: null }, from: { value: new T.Vector3() }, targets: [], ready: -1, face: 6, hour: 0, cloud: 0, at: { u: 0, level: -1, block: null } }));
  const eye = { value: new T.Vector3() }, normal = { value: new T.Vector2(0, 1) };
  // The walls of a trailer: x and z of both ends. A hotel has glass only at the
  // front and at the back.
  const shell = { value: new T.Vector4() }, corners = { value: 0 };
  // A building with windows on four sides: its middle of the front wall on the map, and
  // whether the pictures of the left and the right side are ready
  const origin = { value: new T.Vector2() }, ready = { value: new T.Vector2() };
  // Metres to what stands in front of the windows of a ground floor, and whether there is a picture of the front only
  const upright = { value: 0 }, alone = { value: 0 };
  // Its corners are nearer than the end of the view in any room.
  const panorama = new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { ahead: sides[0].shot, behind: sides[1].shot, lhs: sides[2].shot, rhs: sides[3].shot, near: sides[0].from, far: sides[1].from, lhsFrom: sides[2].from, rhsFrom: sides[3].from, eye, normalOut: normal, shell, corners, origin, ready, upright, alone },
    vertexShader: `varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position, 1.); }`,
    fragmentShader: `uniform samplerCube ahead, behind, lhs, rhs; uniform vec3 near, far, lhsFrom, rhsFrom, eye; uniform vec2 origin, ready; uniform float upright, alone; uniform vec2 normalOut; uniform vec4 shell; uniform float corners; varying vec3 way;
      void main() {
        vec3 d = normalize(way);
        bool out_ = alone > .5 || dot(d.xz, normalOut) >= 0.;
        float side = 0.;
        if (corners > 1.5) {
          // Four walls: the one through which this ray leaves the building
          vec2 along = vec2(normalOut.y, -normalOut.x), from = eye.xz - origin;
          vec2 p = vec2(dot(from, along), dot(from, normalOut)), v = vec2(dot(d.xz, along), dot(d.xz, normalOut));
          vec2 t = (mix(shell.xy, shell.zw, step(0., v)) - p) * sign(v) / (abs(v) + 1e-5);
          if (t.x < t.y) side = v.x < 0. ? -ready.x : ready.y;
        } else if (corners > .5) {
          // The wall one looks at. The first picture has the front and one end.
          vec2 s = abs(d.xz) + 1e-5, t = (mix(shell.xy, shell.zw, step(0., d.xz)) - eye.xz) * sign(d.xz) / s;
          if (t.x < t.y) out_ = d.x * normalOut.y >= 0.;
        }
        // What lies on the ground stays where it is when one walks along the glass.
        float t = d.y < -.001 ? min(eye.y / -d.y, 70.) : 70.;
        // On the ground floor what stands that many metres from the glass must not lean.
        if (upright > 0.) {
          vec2 along = vec2(normalOut.y, -normalOut.x), from = eye.xz - origin;
          vec2 p = vec2(dot(from, along), dot(from, normalOut)), v = vec2(dot(d.xz, along), dot(d.xz, normalOut));
          vec2 far_ = (mix(shell.xy, shell.zw, step(0., v)) + upright * sign(v) - p) * sign(v) / (abs(v) + 1e-5);
          t = min(t, alone > .5 ? far_.y : min(far_.x, far_.y));
        }
        vec3 v = eye + d * t - (side < 0. ? lhsFrom : side > 0. ? rhsFrom : out_ ? near : far);
        gl_FragColor = vec4(side < 0. ? textureCube(lhs, v).rgb : side > 0. ? textureCube(rhs, v).rgb : out_ ? textureCube(ahead, v).rgb : textureCube(behind, v).rgb, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  panorama.frustumCulled = false;
  panorama.renderOrder = -999;
  panorama.visible = false;
  scene.add(panorama);
  let cube;
  const realFloor = (level) => (level ? storeys.ground + (level - 1) * storeys.floor : 0);
  // Where the floor and the ground in front really are, how far the place of the
  // picture follows the player, and that place on both sides
  function site({ a: { b }, level }) {
    if (!b.trailer) return { nx: b.nx, nz: b.nz, floor: realFloor(level), ground: 0, reach: house.w / 2 - 2, spot: (u, i) => blockPoint(b, u, i ? -house.d - 0.7 : 0.7) };
    // Two opposite corners, so that each one sees along two walls.
    const { trailer: { level: floor, top }, x, z, w, d, facing } = b;
    return { nx: 0, nz: facing, floor, ground: top - 0.1, reach: 0, walls: [x - w / 2, z - d / 2, x + w / 2, z + d / 2], spot: (u, i) => ({ x: x + (i ? -1 : 1) * facing * (w / 2 + 0.6), z: z + (i ? -1 : 1) * facing * (d / 2 + 0.6) }) };
  }
  let place;
  // `elsewhere` gives the site of a building that is no resort, see home-view.js and
  // work-view.js. `used` are the sides with glass: a shop needs only one picture.
  function outlook(room, p, camera, w, quality, floorAt, elsewhere) {
    const { b } = room.a, { level } = room;
    if (place?.room !== room) place = { room, ...(elsewhere ?? site)(room) };
    const { nx, nz, floor, ground, reach, long = 0, walls, box, middle = b, sides: used = [0, 1], spot } = place, above = floor - ground;
    // With a picture of the front only, every direction belongs to it.
    normal.value.set(nx, nz);
    alone.value = used.length > 1 ? 0 : 1;
    upright.value = place.upright ?? 0;
    corners.value = walls ? 1 : used.length > 1 && box ? 2 : 0;
    if (walls ?? box) shell.value.fromArray(walls ?? box);
    origin.value.set(middle.x, middle.z);
    eye.value.set(camera.position.x, max(0.4, camera.position.y - floorAt + above), camera.position.z);
    const size = quality === 'low' ? 384 : quality === 'balanced' ? 768 : 1024;
    const u = (p.x - middle.x) * nz - (p.z - middle.z) * nx, f = box ? (p.x - middle.x) * nx + (p.z - middle.z) * nz - box[1] / 2 : 0;
    for (const [i, o] of sides.entries()) {
      if (!used.includes(i)) { drop(o); continue; }
      const want = i > 1 ? max(-long, min(long, round(f / 8) * 8)) : max(-reach, min(reach, i ? round(u / 11) * 11 : round(u / 4) * 4));
      const stale = o.at.block !== b || o.at.level !== level || abs(o.at.u - want) > (i ? 8 : 3) || abs(o.hour - w.hour) > 0.12 || abs(o.cloud - w.cloud) > 0.25 || o.targets[0]?.width !== (i > 1 ? size / 2 : size);
      if (o.face >= 6 && stale) {
        const wide = i > 1 ? size / 2 : size;
        if (o.targets[0]?.width !== wide) {
          o.targets.forEach((t) => t.dispose());
          o.targets = [0, 1].map(() => new T.WebGLCubeRenderTarget(wide, { type: T.HalfFloatType, generateMipmaps: false, minFilter: T.LinearFilter }));
          o.ready = -1;
        }
        // `seem` is where the picture was taken from for those in the room.
        const { x, z, seem } = spot(want, i);
        o.next = new T.Vector3(x, floor + 1.6, z);
        o.seem = seem ?? { x, z };
        o.above = above + 1.6;
        // A place that was not seen before must not show the last one.
        // In the passage between two buildings there is no window yet.
        const next = o.at.block !== b && b.resort && o.at.block?.resort === b.resort;
        o.fresh = (o.at.block !== b && !next) || o.at.level !== level || o.ready < 0;
        // The left and the right side can wait: until then the other two are seen there.
        if (i > 1 && o.fresh) (o.ready = -1), (o.fresh = false);
        Object.assign(o.at, { block: b, level, u: want }), Object.assign(o, { hour: w.hour, cloud: w.cloud, face: 0 });
      }
    }
    // One picture in each frame, all of them at once on arrival.
    const next = sides.find((o) => o.face < 6);
    // While the shaders are being prepared, every side asks for its own.
    if (next && gpu.asking) for (; next.fresh && next.face < 6; next.face++) shoot(next);
    if (next && gpu.asking) next.face = 0;
    else if (next) {
      do shoot(next); while (next.fresh && next.face < 6);
      next.fresh = false;
    }
    ready.value.set(+(sides[2].ready >= 0), +(sides[3].ready >= 0));
    panorama.visible = gpu.asking || sides[0].ready >= 0;
    panorama.position.copy(camera.position);
  }
  function shoot(o) {
    const target = o.targets[o.ready === 0 ? 1 : 0];
    if (!cube) {
      cube = new T.CubeCamera(0.3, 2600, target);
      cube.coordinateSystem = gpu.coordinateSystem;
      cube.updateCoordinateSystem();
    }
    cube.position.copy(o.next);
    cube.updateMatrixWorld(true);
    const old = gpu.getRenderTarget(), auto = gpu.shadowMap.autoUpdate, seen = panorama.visible, sky = dome.position.clone();
    gpu.shadowMap.autoUpdate = false;
    panorama.visible = false;
    dome.position.copy(o.next);
    dome.updateMatrixWorld();
    gpu.setRenderTarget(target, o.face);
    gpu.clear();
    gpu.render(scene, cube.children[o.face]);
    gpu.setRenderTarget(old);
    dome.position.copy(sky);
    dome.updateMatrixWorld();
    panorama.visible = seen;
    gpu.shadowMap.autoUpdate = auto;
    if (gpu.asking || ++o.face < 6) return;
    o.ready = o.targets.indexOf(target);
    o.shot.value = target.texture;
    o.from.value.set(o.seem.x, o.above, o.seem.z);
  }
  function leave() {
    if (!panorama.visible && !sides[0].targets.length) return;
    panorama.visible = false;
    sides.forEach(drop);
  }
  function drop(o) {
    if (!o.targets.length) return;
    o.targets.forEach((t) => t.dispose());
    Object.assign(o, { targets: [], ready: -1, face: 6 });
    o.at.block = null;
    o.shot.value = null;
  }
  const daylight = (day) => (lamp.value = 0.62 - 0.2 * day);
  // The doors of the suites, see leaf-view.js
  const leaf = (id) => ({ panel: looks[id].wood, inset: new T.Color(looks[id].wood).multiplyScalar(0.84).getHex(), handle: 0xd3a463, frame: 0x24292c, trim: looks[id].dark, wall: looks[id].wall });
  return { build, clear, outlook, leave, daylight, finish, leaf, indoors, stone, bath, tile };
}

// A light under the number of each suite: free, taken or the player's own
const signal = { free: 0x2fd07a, busy: 0xf0503a, yours: 0x35b4ff };
export function doorLights() {
  const group = new T.Group(), place = new T.Matrix4(), tone = new T.Color(), material = new T.MeshBasicMaterial(), bar = new T.BoxGeometry(0.3, 0.035, 0.03);
  let mesh, shown, plan;
  function update(room, status) {
    if (room !== plan) {
      plan = room;
      shown = '';
      mesh?.removeFromParent();
      mesh?.dispose();
      mesh = null;
      if (room.suites?.length) {
        group.add((mesh = new T.InstancedMesh(bar, material, room.suites.length)));
        room.suites.forEach((o, i) => {
          const { x, z, fz } = room.items.find((q) => q.kind === 'lintel' && q.number === o.number);
          mesh.setMatrixAt(i, place.makeTranslation(x - fz * 1.05, 1.505, z + fz * 0.095));
        });
        mesh.frustumCulled = false;
      }
    }
    if (mesh) mesh.visible = !!status;
    if (!mesh || !status) return;
    const states = room.suites.map((o) => status(`${room.a.id}:${o.number}`)), all = states.join();
    if (all === shown) return;
    shown = all;
    states.forEach((state, i) => mesh.setColorAt(i, tone.set(signal[state])));
    mesh.instanceColor.needsUpdate = true;
  }
  return { group, update };
}

// Each piece is drawn with its front towards +z: `w` across, `d` deep.
function furniture({ k, c, brass, white, green, ink, level }) {
  const linen = c.sheet, steel = 0xc3cacc, accent = c.accent, dim = (color, by) => new T.Color(color).multiplyScalar(by).getHex();
  const legs = (color, w, h, d, t = 0.05, mat = 'matte') => { for (const x of [-1, 1]) for (const z of [-1, 1]) k(color, x * (w / 2 - t), h / 2, z * (d / 2 - t), t, h, t, 'box', mat); };
  const cushion = (color, x, y, z, w = 0.42, turn = 0) => k(color, x, y, z, w, 0.36, 0.15, 'rounded', 'matte', -0.28, turn, 0);
  const plate = (x, y, z) => (k(white, x, y, z, 0.27, 0.018, 0.27, 'cylinder', 'polished'), k(0xffffff, x + 0.2, y + 0.07, z - 0.12, 0.07, 0.15, 0.07, 'cylinder', 'glass'));
  function chair(x, z, turn, color = accent) {
    const s = sin(turn), t = cos(turn), at = (u, v) => [x + u * t + v * s, z - u * s + v * t];
    const box = (tone, u, y, v, w, h, d, shape = 'rounded') => { const [X, Z] = at(u, v); k(tone, X, y, Z, w, h, d, shape, 'matte', 0, turn); };
    box(color, 0, 0.46, 0, 0.48, 0.11, 0.48);
    box(color, 0, 0.78, -0.22, 0.46, 0.5, 0.08);
    for (const e of [-1, 1]) for (const f of [-1, 1]) box(c.dark, e * 0.19, 0.21, f * 0.19, 0.04, 0.42, 0.04, 'box');
  }
  function plant(h, pot = white) {
    k(pot, 0, 0.2, 0, 0.46, 0.4, 0.46, 'cylinder', 'polished');
    k(0x4b3524, 0, 0.39, 0, 0.4, 0.04, 0.4, 'cylinder');
    for (let i = 0; i < 9; i++) {
      const t = i * 2.4, lean = 0.35 + 0.07 * (i % 4), y = 0.4 + (h - 0.45) * (0.52 + 0.05 * (i % 3));
      k([green, 0x4f8f48, 0x336b3a][i % 3], sin(t) * 0.17 * h * 0.8, y, cos(t) * 0.17 * h * 0.8, 0.15, (h - 0.4) * 0.92, 0.035, 'sphere', 'matte', cos(t) * lean, 0, -sin(t) * lean);
    }
  }
  function sofa(w, d, color, seats) {
    k(dim(color, 0.8), 0, 0.2, 0, w, 0.2, d, 'rounded');
    k(color, 0, 0.58, -d / 2 + 0.13, w, 0.62, 0.24, 'rounded');
    for (const s of [-1, 1]) k(color, s * (w / 2 - 0.1), 0.42, 0, 0.2, 0.44, d, 'rounded');
    for (let i = 0; i < seats; i++) k(dim(color, 1.12), (i - (seats - 1) / 2) * ((w - 0.42) / seats), 0.38, 0.1, (w - 0.44) / seats, 0.2, d - 0.32, 'rounded');
    for (const s of [-1, 1]) k(c.dark, s * (w / 2 - 0.12), 0.05, d / 2 - 0.12, 0.05, 0.1, 0.05), k(c.dark, s * (w / 2 - 0.12), 0.05, -d / 2 + 0.12, 0.05, 0.1, 0.05);
    if (seats > 1) cushion(c.second, -w / 2 + 0.48, 0.63, -d / 2 + 0.36), cushion(white, w / 2 - 0.48, 0.63, -d / 2 + 0.36);
    else cushion(c.second, 0, 0.62, -d / 2 + 0.34, 0.4);
  }
  const lampOn = (x, y, z, r = 0.3) => (k(brass, x, y + 0.13, z, 0.07, 0.26, 0.07, 'cylinder', 'metal'), k(brass, x, y + 0.012, z, 0.18, 0.024, 0.18, 'cylinder', 'metal'), k(0xffe6b5, x, y + 0.37, z, r, 0.26, r, 'cylinder', 'lit'));
  const bottle = (x, y, z, i) => (k([0x2d5a3a, 0x8b2f2f, 0xd9b25c, 0x3a6fb0, 0xe8e2d0, 0x6b3f22][i % 6], x, y + 0.12, z, 0.075, 0.24, 0.075, 'cylinder', 'polished'), k([0x2d5a3a, 0x8b2f2f, 0xd9b25c][i % 3], x, y + 0.29, z, 0.03, 0.12, 0.03, 'cylinder', 'polished'));
  const board = c.wall, trim = c.dark;
  return {
    wall(w, d, h) {
      k(board, 0, h / 2, 0, w, h, d);
      const long = w > d;
      // A little longer than the wall, whose end may be in sight
      k(trim, 0, 0.06, 0, w + (long ? 0.006 : 0.03), 0.12, d + (long ? 0.03 : 0.006));
    },
    // Around the door of a suite
    lintel(w, d, h) {
      k(board, 0, (h + 2.2) / 2, 0, w, h - 2.2, d);
      for (const s of [-1, 1]) k(trim, s * (w / 2 - 0.035), 1.1, 0, 0.07, 2.2, d + 0.05);
      k(trim, 0, 2.18, 0, w, 0.08, d + 0.05);
      k(ink, 1.05, 1.62, 0.075, 0.4, 0.26, 0.03, 'box', 'polished');
    },
    header(w, d, h, o) {
      k(board, 0, (h + o.low) / 2, 0, w, h - o.low, d);
      k(trim, 0, o.low + 0.04, 0, w, 0.08, d + 0.05);
    },
    painting(w) {
      const tones = [accent, c.second, dim(accent, 1.3), 0xe9d9b4], left = (f) => (f - 0.5) * (w - 0.24);
      k(c.dark, 0, 1.62, 0, w, 1.16, 0.05), k(0xf3ead8, 0, 1.62, 0.025, w - 0.1, 1.06, 0.02);
      k(tones[3], left(0.5), 1.8, 0.04, w - 0.3, 0.5, 0.01), k(tones[0], left(0.5), 1.38, 0.045, w - 0.3, 0.42, 0.012);
      k(tones[1], left(0.68), 1.84, 0.05, 0.3, 0.3, 0.012, 'sphere'), k(tones[2], left(0.3), 1.5, 0.052, 0.8, 0.22, 0.014, 'sphere');
    },
    glass(w, d, h) {
      const long = max(w, d), n = max(1, round(long / 1.4));
      k(0xffffff, 0, h / 2, 0, long, h, 0.02, 'box', 'glass');
      for (let i = 0; i <= n; i++) k(ink, (i / n - 0.5) * (long - 0.06), h / 2, 0, 0.06, h, 0.08);
      for (const y of [0.03, h - 0.03]) k(ink, 0, y, 0, long, 0.06, 0.1);
      k(board, 0, (h + top) / 2 + 0.05, 0, long, top - h + 0.1, 0.12);
    },
    tub(w, d, h) {
      // The water is below the rim, and hides the legs of whoever lies in it.
      for (const s of [-1, 1]) k(white, 0, h / 2, s * (d / 2 - 0.05), w, h, 0.1, 'rounded', 'polished'), k(white, s * (w / 2 - 0.05), h / 2, 0, 0.1, h, d, 'rounded', 'polished');
      k(0xbfe6ea, 0, h - 0.12, 0, w - 0.14, 0.04, d - 0.14, 'box', 'water');
      k(steel, -w / 2 + 0.14, h + 0.12, 0, 0.04, 0.26, 0.04, 'cylinder', 'metal'), k(steel, -w / 2 + 0.22, h + 0.24, 0, 0.18, 0.035, 0.05, 'box', 'metal');
    },
    shower(w, d, h) {
      k(0xe7ebea, 0, 0.03, 0, w, 0.06, d, 'box', 'polished');
      k(0xffffff, 0, h / 2, d / 2, w, h, 0.015, 'box', 'glass'), k(0xffffff, w / 2, h / 2, 0, 0.015, h, d, 'box', 'glass');
      k(steel, 0, h, d / 2, w, 0.03, 0.03, 'box', 'metal'), k(steel, w / 2, h, 0, 0.03, 0.03, d, 'box', 'metal');
      k(steel, 0, 1.35, -d / 2 + 0.05, 0.03, 1.5, 0.03, 'cylinder', 'metal'), k(steel, 0, 2.06, -d / 2 + 0.2, 0.28, 0.025, 0.28, 'cylinder', 'metal');
    },
    toilet(w, d) {
      k(white, 0, 0.6, -d / 2 + 0.1, w, 0.42, 0.18, 'rounded', 'polished');
      k(white, 0, 0.2, 0.02, w * 0.62, 0.4, d * 0.6, 'rounded', 'polished');
      k(white, 0, 0.42, 0.08, w * 0.9, 0.08, d * 0.74, 'sphere', 'polished');
    },
    vanity(w, d, h) {
      k(c.wood, 0, h / 2 - 0.04, 0, w, h - 0.24, d - 0.04);
      k(white, 0, h, 0, w + 0.04, 0.06, d, 'box', 'polished');
      for (const s of [-1, 1]) k(white, s * w * 0.25, h + 0.05, 0.03, 0.42, 0.11, 0.32, 'rounded', 'polished'), k(steel, s * w * 0.25, h + 0.16, -d / 2 + 0.08, 0.03, 0.24, 0.03, 'cylinder', 'metal');
      k(0xc9dfe2, 0, 1.72, -d / 2 + 0.03, w * 0.94, 1.1, 0.02, 'box', 'metal');
      k(0xfff2d6, 0, 2.34, -d / 2 + 0.06, w * 0.94, 0.05, 0.05, 'box', 'lit');
    },
    wardrobe(w, d, h) {
      k(c.dark, 0, h / 2, 0, w, h, d);
      for (const s of [-1, 1]) k(c.wood, (s * w) / 4, h / 2 + 0.02, d / 2, w / 2 - 0.03, h - 0.12, 0.03), k(brass, s * 0.06, 1.1, d / 2 + 0.03, 0.025, 0.5, 0.025, 'cylinder', 'metal');
    },
    kingbed(w, d, h, o) {
      // The head is at the back, against a padded panel. The pillows lean on it.
      k(c.dark, 0, 0.14, 0, w, 0.2, d), k(white, 0, 0.36, 0.04, w - 0.06, 0.28, d - 0.1, 'rounded');
      k(linen, 0, 0.51, 0.3, w + 0.05, 0.13, d - 0.62, 'rounded');
      k(accent, 0, 0.575, d / 2 - 0.44, w + 0.07, 0.05, 0.62, 'rounded');
      for (const s of [-1, 1]) {
        k(white, s * w * 0.24, 0.6, -d / 2 + 0.36, w * 0.4, 0.2, 0.46, 'rounded', 'matte', 0.3);
        k(linen, s * w * 0.24, 0.61, -d / 2 + 0.56, w * 0.34, 0.14, 0.36, 'rounded', 'matte', 0.2);
      }
      k(c.second, 0, 0.67, -d / 2 + 0.72, 0.5, 0.17, 0.3, 'rounded', 'matte', 0.4);
      // Under a window the panel is lower, and in front of the sill.
      const panel = w + (o?.slim ? 0.1 : 1.2), low = o?.bare ? 0.36 : 0, head = -d / 2 + (o?.bare ? 0.1 : -0.02);
      for (let i = 0; i < 6; i++) k(dim(accent, 0.86), (i - 2.5) * (panel / 6), 0.82 - low / 2, head, panel / 6 - 0.03, 1.2 - low, 0.1, 'rounded');
      k(brass, 0, 1.45 - low, head, panel + 0.04, 0.03, 0.1, 'box', 'metal');
      if (o?.bare) return;
      // A picture above it
      k(c.dark, 0, 2.05, -d / 2 - 0.05, 1.5, 0.8, 0.04), k(0xf3ead8, 0, 2.05, -d / 2 - 0.02, 1.4, 0.7, 0.02);
      k(accent, -0.2, 1.92, -d / 2, 0.8, 0.34, 0.02, 'sphere'), k(c.second, 0.28, 2.16, -d / 2, 0.3, 0.3, 0.02, 'sphere');
    },
    nightstand(w, d, h) {
      k(c.wood, 0, h / 2, 0, w, h - 0.08, d), k(c.dark, 0, h - 0.02, 0, w + 0.04, 0.04, d + 0.04), k(brass, 0, h * 0.55, d / 2 + 0.015, 0.14, 0.02, 0.03, 'box', 'metal');
      lampOn(0, h, -0.04);
    },
    tv(w, d, h) {
      k(c.wood, 0, h / 2, 0, w, h - 0.1, d), k(c.dark, 0, h - 0.03, 0, w + 0.04, 0.05, d + 0.03);
      k(ink, 0, 1.42, -d / 2 + 0.05, 1.5, 0.86, 0.05, 'box', 'polished'), k(0x2c4d63, 0, 1.42, -d / 2 + 0.08, 1.42, 0.78, 0.01, 'box', 'lit');
      k(0xd98f4a, 0.3, 1.36, -d / 2 + 0.087, 0.42, 0.42, 0.004, 'sphere', 'lit'), k(0x18303f, 0, 1.13, -d / 2 + 0.09, 1.42, 0.2, 0.004, 'box', 'lit');
      for (let i = 0; i < 3; i++) bottle(-w / 2 + 0.2 + i * 0.13, h, 0.05, i);
      k(white, w / 2 - 0.28, h + 0.06, 0, 0.26, 0.12, 0.2, 'rounded', 'polished');
    },
    rug(w, d, h, o) {
      const shape = o.round ? 'disk' : 'box', tones = [dim(accent, 0.72), 0xe6d9bd, dim(accent, 0.95), 0xe6d9bd];
      tones.forEach((tone, i) => k(tone, 0, 0.012 + i * 0.003, 0, w - i * 0.34, 0.012, d - i * 0.34, shape));
    },
    armchair: (w, d) => sofa(w, d, c.second, 1),
    sofa3: (w, d) => sofa(w, d, c.sofa ?? (level ? 0xd8cdb8 : accent), 3),
    hallsofa: (w, d) => sofa(w, d, accent, 2),
    deckchair(w, d) {
      for (const s of [-1, 1]) k(c.wood, s * (w / 2 - 0.04), 0.28, 0.1, 0.05, 0.05, d - 0.2), k(c.wood, s * (w / 2 - 0.04), 0.14, d / 2 - 0.15, 0.05, 0.28, 0.05), k(c.wood, s * (w / 2 - 0.04), 0.14, -d / 2 + 0.4, 0.05, 0.28, 0.05);
      k(white, 0, 0.35, 0.24, w - 0.1, 0.09, d * 0.66, 'rounded');
      k(white, 0, 0.55, -d / 2 + 0.3, w - 0.1, 0.09, 0.66, 'rounded', 'matte', 0.75);
      k(accent, 0, 0.68, -d / 2 + 0.24, w * 0.6, 0.1, 0.22, 'rounded', 'matte', 0.75);
    },
    sidetable(w, d, h) {
      k(c.wood, 0, h - 0.02, 0, w, 0.04, d, 'cylinder'), k(ink, 0, h / 2, 0, 0.05, h, 0.05, 'cylinder'), k(ink, 0, 0.01, 0, w * 0.6, 0.02, d * 0.6, 'cylinder');
      for (const [x, tone] of [[-0.1, 0xf0a23c], [0.1, 0xe4577c]]) k(tone, x, h + 0.07, 0, 0.075, 0.14, 0.075, 'cylinder', 'polished'), k(white, x + 0.02, h + 0.17, 0, 0.012, 0.12, 0.012, 'cylinder');
    },
    potplant: (w, d, h) => plant(h),
    coffee(w, d, h) {
      k(c.dark, 0, h - 0.03, 0, w, 0.06, d, 'rounded', 'polished'), k(brass, 0, 0.16, 0, w * 0.7, 0.03, d * 0.7, 'box', 'metal'), legs(brass, w - 0.1, h - 0.05, d - 0.1, 0.045, 'metal');
      k(white, -w * 0.22, h + 0.03, 0, 0.3, 0.05, 0.22, 'box'), k(accent, -w * 0.22, h + 0.07, 0.01, 0.27, 0.03, 0.2, 'box');
      k(brass, w * 0.2, h + 0.03, 0, 0.32, 0.05, 0.32, 'cylinder', 'metal');
      for (let i = 0; i < 4; i++) k([0xe0a24a, 0xc4452f, 0x7fa83f][i % 3], w * 0.2 + 0.07 * cos(i * 1.7), h + 0.1, 0.07 * sin(i * 1.7), 0.09, 0.09, 0.09, 'sphere');
    },
    desk(w, d, h) {
      k(c.wood, 0, h - 0.03, 0, w, 0.05, d), legs(c.dark, w, h - 0.05, d), chair(0.1, d / 2 + 0.28, PI, accent);
      k(ink, 0, h + 0.012, 0.02, 0.34, 0.018, 0.24), k(0x9fc3d6, 0, h + 0.13, -0.1, 0.34, 0.22, 0.012, 'box', 'lit', -0.2);
      lampOn(-w / 2 + 0.25, h, -0.08, 0.22);
    },
    dining6(w, d, h) {
      const tw = w - 1.05, td = d - 0.5;
      k(c.wood, 0, h - 0.03, 0, tw, 0.06, td, 'rounded', 'polished'), k(c.dark, 0, h / 2, 0, tw * 0.4, h - 0.06, td * 0.3);
      for (const s of [-1, 1]) for (const z of [-0.7, 0, 0.7]) chair(s * (tw / 2 + 0.22), z * (td / 2.1), (-s * PI) / 2, white), plate(s * (tw / 2 - 0.22), h + 0.01, z * (td / 2.1));
      k(white, 0, h + 0.12, 0, 0.16, 0.24, 0.16, 'cylinder', 'polished');
      for (let i = 0; i < 6; i++) k([0xe4577c, 0xf3c13f, white][i % 3], 0.11 * cos(i), h + 0.34, 0.11 * sin(i), 0.12, 0.11, 0.12, 'sphere');
      k(brass, 0, 2.62, 0, 0.025, 0.95, 0.025, 'cylinder', 'metal'), k(0xffe2a8, 0, 2.1, 0, 0.62, 0.2, 0.62, 'cylinder', 'lit');
    },
    minibar(w, d, h) {
      k(c.dark, 0, h / 2, 0, w, h - 0.06, d), k(white, 0, h, 0, w + 0.06, 0.06, d + 0.06, 'box', 'polished');
      for (const y of [1.62, 2.1]) {
        k(c.wood, 0, y, -d / 2 + 0.14, w, 0.045, 0.28), k(0xffe2a8, 0, y - 0.03, -d / 2 + 0.05, w - 0.1, 0.02, 0.03, 'box', 'lit');
        for (let i = 0; i < 11; i++) bottle((i - 5) * (w / 12), y + 0.02, -d / 2 + 0.14, i * 5 + round(y));
      }
      k(steel, -w * 0.3, h / 2, d / 2 + 0.01, 0.6, h - 0.2, 0.03, 'box', 'metal');
      for (let i = 0; i < 4; i++) k(0xffffff, w * 0.2 + i * 0.1, h + 0.1, 0, 0.07, 0.15, 0.07, 'cylinder', 'glass');
    },
    jacuzzi(w, d, h) {
      k(c.wood, 0, (h - 0.1) / 2, 0, w, h - 0.1, d);
      for (const s of [-1, 1]) k(white, 0, h - 0.03, s * (d / 2 - 0.1), w + 0.08, 0.14, 0.28, 'rounded', 'polished'), k(white, s * (w / 2 - 0.1), h - 0.03, 0, 0.28, 0.14, d + 0.08, 'rounded', 'polished');
      k(0x5fd3e0, 0, h - 0.08, 0, w - 0.4, 0.04, d - 0.4, 'box', 'water');
      for (let i = 0; i < 16; i++) k(0xffffff, (w / 2 - 0.5) * 0.9 * cos(i * 2.4) * ((i % 5) / 5 + 0.2), h - 0.055, (d / 2 - 0.4) * 0.9 * sin(i * 2.4) * ((i % 5) / 5 + 0.2), 0.12, 0.03, 0.12, 'sphere');
      if (w > 3) for (const s of [-1, 1]) k(steel, s * 0.3, h + 0.35, d / 2 - 0.1, 0.04, 0.9, 0.04, 'cylinder', 'metal');
      k(white, w / 2 - 0.3, h + 0.1, -d / 2 + 0.2, 0.34, 0.1, 0.24, 'rounded');
    },
    console(w, d, h) {
      k(c.wood, 0, h - 0.03, 0, w, 0.05, d), legs(brass, w, h - 0.05, d, 0.04, 'metal');
      lampOn(-w * 0.34, h, 0), k(white, w * 0.22, h + 0.16, 0, 0.2, 0.32, 0.2, 'sphere', 'polished');
      for (let i = 0; i < 5; i++) k([0xe4577c, white, 0xf3c13f][i % 3], w * 0.22 + 0.1 * cos(i * 1.3), h + 0.42, 0.1 * sin(i * 1.3), 0.12, 0.12, 0.12, 'sphere');
    },
    column(w, d, h) {
      k(0xe9dfcd, 0, h / 2, 0, w * 0.84, h, d * 0.84, 'cylinder', 'polished'), k(brass, 0, 0.09, 0, w, 0.18, d, 'cylinder', 'metal'), k(brass, 0, h - 0.2, 0, w, 0.12, d, 'cylinder', 'metal');
      k(0xfff0cf, 0, h - 0.29, 0, w * 0.9, 0.04, d * 0.9, 'cylinder', 'lit');
    },
    table4(w, d, h) {
      k(white, 0, h - 0.02, 0, 1.12, 0.04, 1.12, 'disk'), k(white, 0, h - 0.2, 0, 1.06, 0.34, 1.06, 'disk'), k(c.dark, 0, 0.24, 0, 0.1, 0.48, 0.1, 'cylinder'), k(c.dark, 0, 0.02, 0, 0.6, 0.04, 0.6, 'cylinder');
      for (let i = 0; i < 4; i++) { const t = (i * PI) / 2; chair(sin(t) * 0.8, cos(t) * 0.8, t + PI, accent), plate(sin(t) * 0.36, h + 0.01, cos(t) * 0.36); }
      k(brass, 0, h + 0.05, 0, 0.1, 0.1, 0.1, 'cylinder', 'metal'), k(0xffd98a, 0, h + 0.14, 0, 0.05, 0.09, 0.05, 'sphere', 'lit');
    },
    fountain(w, d) {
      k(0xded2bd, 0, 0.24, 0, w, 0.48, d, 'disk', 'polished'), k(0xcfc1a8, 0, 0.5, 0, w + 0.06, 0.07, d + 0.06, 'disk', 'polished');
      k(0x8fdde6, 0, 0.545, 0, w - 0.36, 0.03, d - 0.36, 'disk', 'water');
      k(0xded2bd, 0, 0.8, 0, 0.3, 0.7, 0.3, 'cylinder', 'polished'), k(0xded2bd, 0, 1.18, 0, 1.3, 0.12, 1.3, 'disk', 'polished'), k(0x8fdde6, 0, 1.25, 0, 1.12, 0.03, 1.12, 'disk', 'water');
      k(0xded2bd, 0, 1.45, 0, 0.16, 0.44, 0.16, 'cylinder', 'polished'), k(0xded2bd, 0, 1.7, 0, 0.6, 0.09, 0.6, 'disk', 'polished');
      for (let i = 0; i < 12; i++) { const t = (i * PI) / 6; k(0xe6fbff, 0.64 * cos(t), 0.88, 0.64 * sin(t), 0.035, 0.62, 0.035, 'cylinder', 'water'); }
      for (let i = 0; i < 16; i++) { const t = (i * PI) / 8; k([green, 0xe4577c, 0x4f8f48, 0xf3c13f][i % 4], (w / 2 + 0.02) * cos(t), 0.12, (d / 2 + 0.02) * sin(t), 0.32, 0.3, 0.32, 'sphere'); }
    },
    frontdesk(w, d, h) {
      k(c.dark, 0, h / 2 - 0.04, 0, w, h - 0.08, d - 0.08), k(0xefe6d6, 0, h, 0, w + 0.12, 0.07, d + 0.1, 'box', 'polished');
      const n = max(2, round(w / 0.42));
      for (let i = 0; i < n; i++) k(c.wood, ((i + 0.5) / n - 0.5) * w, h / 2 - 0.02, d / 2 - 0.02, w / n - 0.07, h - 0.26, 0.05);
      k(0xffdf9e, 0, 0.07, d / 2 - 0.03, w - 0.1, 0.03, 0.03, 'box', 'lit'), k(0xffdf9e, 0, h - 0.07, d / 2 + 0.01, w - 0.1, 0.025, 0.03, 'box', 'lit');
      for (let i = 0; i < floor(w / 3); i++) {
        const x = (i - (floor(w / 3) - 1) / 2) * 3;
        k(ink, x, h + 0.26, -0.12, 0.5, 0.32, 0.03, 'box', 'polished'), k(ink, x, h + 0.08, -0.12, 0.05, 0.12, 0.05), k(brass, x + 0.7, h + 0.06, 0.1, 0.11, 0.07, 0.11, 'sphere', 'metal');
      }
      if (w > 2) lampOn(-w / 2 + 0.3, h + 0.03, 0);
    },
    backdrop(w, d, h, o) {
      k(c.dark, 0, h / 2, 0, w, h, d);
      for (let i = 0; i < 22; i++) k(i % 2 ? c.wood : dim(c.wood, 0.84), ((i + 0.5) / 22 - 0.5) * w, h / 2, d / 2, w / 22 - 0.05, h - 0.1, 0.06);
      k(0xffdf9e, 0, h - 0.05, d / 2 + 0.06, w - 0.2, 0.03, 0.04, 'box', 'lit');
      if (o.logo) {
        k(ink, 0, 1.98, d / 2 + 0.07, 6.6, 1.06, 0.06, 'box', 'polished');
        // The sun over two waves
        k(0xffcf7a, 0, 2.86, d / 2 + 0.1, 0.4, 0.4, 0.03, 'sphere', 'lit');
      }
    },
    trolley(w, d, h) {
      k(0x7a2030, 0, 0.24, 0, w - 0.06, 0.05, d - 0.06);
      for (const s of [-1, 1]) k(brass, 0, h, (s * d) / 2 - s * 0.05, w * 0.1, 0.05, 0.05, 'box', 'metal');
      for (const x of [-1, 1]) for (const z of [-1, 1]) k(brass, x * (w / 2 - 0.05), h / 2 + 0.1, z * (d / 2 - 0.05), 0.04, h - 0.2, 0.04, 'cylinder', 'metal'), k(ink, x * (w / 2 - 0.08), 0.08, z * (d / 2 - 0.08), 0.06, 0.16, 0.16, 'cylinder', 'matte', 0, 0, PI / 2);
      k(brass, 0, h, 0, 0.05, 0.05, d - 0.1, 'box', 'metal');
      k(0x3f5470, 0.02, 0.5, -0.22, 0.5, 0.48, 0.34, 'rounded'), k(0x8b5a34, -0.02, 0.44, 0.25, 0.48, 0.36, 0.3, 'rounded'), k(0xb0622f, 0, 0.75, 0.24, 0.4, 0.24, 0.26, 'rounded');
    },
    bar(w, d, h) {
      k(c.dark, 0, h / 2 - 0.04, 0, w, h - 0.08, d - 0.24), k(0x2b2f31, 0, h, 0, w + 0.1, 0.07, d, 'box', 'polished');
      for (let i = 0; i < 20; i++) k(i % 2 ? c.wood : dim(c.wood, 0.8), ((i + 0.5) / 20 - 0.5) * w, h / 2, d / 2 - 0.12, w / 20 - 0.03, h - 0.3, 0.05);
      k(0xffcf7a, 0, h - 0.1, d / 2 - 0.08, w - 0.1, 0.03, 0.03, 'box', 'lit'), k(brass, 0, 0.18, d / 2, w, 0.04, 0.04, 'box', 'metal');
      for (let i = 0; i < 7; i++) k(0xffffff, (i - 3) * (w / 8), h + 0.12, 0.1, 0.08, 0.17, 0.08, 'cylinder', 'glass');
      for (let i = 0; i < 5; i++) k(brass, (i - 2) * (w / 5.4), 2.75, 0, 0.02, 0.7, 0.02, 'cylinder', 'metal'), k(0xffe2a8, (i - 2) * (w / 5.4), 2.34, 0, 0.26, 0.2, 0.26, 'sphere', 'lit');
    },
    backbar(w, d, h) {
      k(c.dark, 0, h / 2, -d / 2 + 0.04, w, h, 0.08), k(c.wood, 0, 0.48, 0, w, 0.96, d);
      k(0x9fb8bd, 0, 1.8, -d / 2 + 0.09, w - 0.3, 1.5, 0.02, 'box', 'metal');
      for (const y of [1.2, 1.66, 2.12]) {
        k(c.wood, 0, y, -0.1, w, 0.045, d - 0.26), k(0xffcf7a, 0, y - 0.03, -0.18, w - 0.1, 0.02, 0.03, 'box', 'lit');
        for (let i = 0; i < 38; i++) if ((i * 7 + round(y * 10)) % 9) bottle((i - 18.5) * (w / 39), y + 0.02, -0.08, i * 5 + round(y * 7));
      }
    },
    stool(w, d, h) {
      k(accent, 0, h - 0.04, 0, w * 0.86, 0.1, d * 0.86, 'cylinder'), k(brass, 0, h / 2, 0, 0.05, h - 0.1, 0.05, 'cylinder', 'metal'), k(brass, 0, 0.015, 0, w * 0.8, 0.03, d * 0.8, 'cylinder', 'metal'), k(brass, 0, 0.28, 0, w * 0.7, 0.05, d * 0.7, 'ring', 'metal');
    },
    piano(w, d) {
      k(0x14161a, 0, 0.8, -0.1, w * 0.96, 0.3, d * 0.8, 'rounded', 'polished'), k(0x14161a, 0.1, 1.32, -0.3, w * 0.86, 0.035, d * 0.74, 'rounded', 'polished', 0, 0, 0.5);
      k(white, 0, 0.86, d / 2 - 0.24, w * 0.8, 0.03, 0.2, 'box', 'polished');
      for (let i = 0; i < 24; i++) if (i % 7 !== 2 && i % 7 !== 6) k(ink, (i / 24 - 0.48) * w * 0.8, 0.885, d / 2 - 0.29, 0.025, 0.02, 0.11);
      for (const [x, z] of [[-w * 0.38, 0.2], [w * 0.38, 0.2], [0, -d * 0.36]]) k(0x14161a, x, 0.33, z, 0.12, 0.66, 0.12, 'box', 'polished');
      // The bench, with its own four legs
      const bench = d / 2 + 0.42;
      k(ink, 0, 0.5, bench, 0.8, 0.12, 0.36, 'rounded');
      for (const x of [-1, 1]) for (const z of [-1, 1]) k(ink, x * 0.34, 0.22, bench + z * 0.12, 0.045, 0.44, 0.045);
    },
    buffet(w, d, h) {
      k(c.wood, 0, h / 2 - 0.04, 0, w, h - 0.08, d - 0.16), k(white, 0, h, 0, w + 0.06, 0.06, d, 'box', 'polished');
      const food = [0xd9b25c, 0xc4452f, 0x7fa83f, 0xf0e6cc, 0xe08a3a, 0x8a4a2a, 0x4f8a3a, 0xe4577c];
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
        const x = (i - 4) * (w / 9.4), z = s * d * 0.24;
        k(steel, x, h + 0.07, z, 0.56, 0.08, 0.5, 'rounded', 'metal');
        for (let j = 0; j < 5; j++) k(food[(i * 3 + s + 1) % 8], x + 0.15 * cos(j * 1.3), h + 0.14, z + 0.13 * sin(j * 1.3), 0.17, 0.12, 0.17, 'sphere');
      }
      for (const s of [-1, 1]) k(brass, s * (w / 2 - 0.1), h + 0.42, 0, 0.04, 0.8, 0.04, 'cylinder', 'metal');
      k(0xffffff, 0, h + 0.62, 0, w - 0.2, 0.02, d * 0.72, 'box', 'glass'), k(0xffdf9e, 0, h + 0.8, 0, w - 0.2, 0.04, 0.06, 'box', 'lit');
    },
    kitchenline(w, d) {
      k(steel, 0, 0.46, 0, w, 0.92, d, 'box', 'metal'), k(0xe4e9e8, 0, 1.6, -d / 2 + 0.02, w, 1.3, 0.04, 'box', 'polished');
      k(0xb4bcbe, 0, 2.35, 0, w * 0.6, 0.5, d * 0.9, 'box', 'metal'), k(0xfff0cf, 0, 2.09, 0, w * 0.56, 0.02, 0.3, 'box', 'lit');
      for (let i = 0; i < 6; i++) k(ink, (i - 2.5) * 0.78, 0.94, 0.05, 0.6, 0.03, 0.6, 'cylinder'), i % 2 || (k(0x8a9294, (i - 2.5) * 0.78, 1.05, 0.05, 0.42, 0.2, 0.42, 'cylinder', 'metal'));
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k([white, brass, 0xc4452f][i % 3], s * (w * 0.32 + i * 0.36), 1.03, 0, 0.26, 0.2, 0.26, 'cylinder', 'polished');
    },
    massage(w, d, h) {
      k(c.wood, 0, h / 2 - 0.1, 0, w * 0.7, h - 0.2, d * 0.7), k(white, 0, h - 0.06, 0, w, 0.16, d, 'rounded'), k(accent, 0, h + 0.03, d * 0.2, w + 0.02, 0.05, d * 0.5, 'rounded');
      k(white, 0, h + 0.08, -d / 2 + 0.24, w * 0.6, 0.12, 0.3, 'rounded');
      for (let i = 0; i < 3; i++) k(0x3c4246, 0, h + 0.07, d * (0.05 + i * 0.13), 0.13, 0.06, 0.1, 'sphere', 'polished');
    },
    mat(w, d) {
      k(0x3a4346, 0, 0.012, 0, w, 0.018, d);
      for (let i = 1; i < 6; i++) k(accent, (i / 6 - 0.5) * w, 0.023, 0, 0.05, 0.004, d);
    },
    treadmill(w, d, h) {
      k(ink, 0, 0.12, 0, w, 0.2, d), k(0x4a5256, 0, 0.225, 0.05, w * 0.7, 0.012, d * 0.86);
      for (const s of [-1, 1]) k(steel, s * (w / 2 - 0.06), 0.75, d / 2 - 0.28, 0.06, 1.15, 0.07, 'box', 'metal', 0.14), k(ink, s * (w / 2 - 0.06), 1.06, d / 2 - 0.52, 0.05, 0.05, 0.6);
      k(ink, 0, h - 0.05, d / 2 - 0.2, w * 0.8, 0.34, 0.06, 'rounded', 'matte', 0.3), k(0x57c4d6, 0, h - 0.05, d / 2 - 0.24, w * 0.5, 0.22, 0.02, 'box', 'lit', 0.3);
    },
    bench(w, d, h) {
      k(accent, 0, 0.46, 0.1, 0.34, 0.1, d * 0.72, 'rounded'), k(ink, 0, 0.22, 0.1, 0.08, 0.44, d * 0.5);
      for (const s of [-1, 1]) k(steel, s * 0.42, h / 2, -d / 2 + 0.2, 0.06, h, 0.06, 'box', 'metal'), [0, 1].forEach((i) => k(i ? 0xb0402f : ink, s * (0.62 + i * 0.07), h - 0.04, -d / 2 + 0.24, 0.42 - i * 0.08, 0.055, 0.42 - i * 0.08, 'cylinder', 'matte', 0, 0, PI / 2));
      k(steel, 0, h - 0.04, -d / 2 + 0.24, 1.6, 0.035, 0.035, 'box', 'metal');
    },
    dumbbells(w, d, h) {
      for (const [y, z] of [[0.4, 0.1], [0.78, 0], [1.14, -0.1]]) {
        k(ink, 0, y, z, w, 0.05, d * 0.5);
        for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k([accent, 0x555c60][i % 2], (i - 4) * (w / 9.6) + s * 0.1, y + 0.1, z, 0.15, 0.1, 0.15, 'cylinder', 'matte', 0, 0, PI / 2);
      }
      for (const s of [-1, 1]) k(ink, s * (w / 2 - 0.05), h / 2, 0, 0.07, h, d * 0.7);
    },
    bike(w, d, h) {
      k(ink, 0, 0.32, d / 2 - 0.36, 0.52, 0.09, 0.52, 'cylinder', 'metal', 0, 0, PI / 2), k(accent, 0, 0.6, 0, 0.09, 0.09, d * 0.62, 'box', 'polished', 0.3);
      k(steel, 0, 0.68, -0.3, 0.05, 0.6, 0.05, 'cylinder', 'metal'), k(ink, 0, 0.98, -0.32, 0.22, 0.08, 0.3, 'rounded'), k(steel, 0, 0.85, d / 2 - 0.36, 0.05, 0.7, 0.05, 'cylinder', 'metal');
      k(ink, 0, h - 0.12, d / 2 - 0.4, 0.5, 0.05, 0.05), k(0x57c4d6, 0, h, d / 2 - 0.32, 0.22, 0.14, 0.03, 'box', 'lit', -0.4), k(ink, 0, 0.04, 0, w * 0.8, 0.06, 0.08), k(ink, 0, 0.04, d / 2 - 0.1, w * 0.8, 0.06, 0.08);
    },
    mirror: (w, d, h) => k(0xa9c2c6, 0, h / 2 + 0.1, 0, w, h - 0.2, 0.03, 'box', 'metal'),
  };
}
