// The buildings, ranges and targets of the shooting clubs. What never moves is
// batched for each club. Plates, moving targets and bullet holes follow the
// series in `w.training`, so everybody in a room sees the same.
import * as T from 'three';
import { weaponBody } from './arsenal.js';
import { clubBox, clubNear, clubPoint, clubs, lanePitch, lodge } from './clubs.js';
import { cast, stucco } from './relief.js';
import { boardOf, plateAt, seriesOn, swayOf } from './training.js';

const { PI } = Math;
const looks = {
  centro: { wall: () => cast(0x59646a), lining: 0xb4b9b6, trim: 0xc8452f, frame: 0x262d31, roof: 0x363f44, floor: 0x8f938f, desk: 0x9a6a41, ground: 0x7f8579, side: () => cast(0x8d9290), butt: 0x4a3c30, sand: 0x8d7a5e, panel: 0xd9d4c8 },
  neve: { wall: () => stucco(0x6d4a32), lining: 0xb08a63, trim: 0x2f6f8f, frame: 0x3a271a, roof: 0x44505a, floor: 0x7a5a3d, desk: 0xa87a4c, ground: 0xe9eff4, side: () => stucco(0x7b5b40), butt: 0x5d452f, sand: 0xf1f5f8, panel: 0xe6d6bd, snow: true },
  deserto: { wall: () => stucco(0xc98f62), lining: 0xe3c39b, trim: 0x1f7a78, frame: 0x6b4428, roof: 0xb67a50, floor: 0xb58a66, desk: 0x8a5a38, ground: 0xd3ad77, side: () => stucco(0xbd8a5c), butt: 0x7d5b3c, sand: 0xdab680, panel: 0xf0dfc4, desert: true },
};

// Black in the middle from the seventh ring on, like the paper of a real one.
export function paintTarget(ctx, size, holes = []) {
  const middle = size / 2, scale = middle / 1.14;
  ctx.fillStyle = '#f3ead2';
  ctx.fillRect(0, 0, size, size);
  for (let ring = 1; ring <= 10; ring++) {
    const r = (scale * (11 - ring)) / 10;
    ctx.beginPath();
    ctx.arc(middle, middle, r, 0, PI * 2);
    ctx.fillStyle = ring === 10 ? '#d8432f' : ring > 6 ? '#1f2326' : ring % 2 ? '#f3ead2' : '#ece0c2';
    ctx.fill();
    ctx.lineWidth = Math.max(0.8, size / 260);
    ctx.strokeStyle = ring > 6 ? '#f3ead2' : '#4a4438';
    ctx.stroke();
  }
  for (const { x, y, r, color } of holes) {
    ctx.beginPath();
    ctx.arc(middle + x * scale, middle - y * scale, r, 0, PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#ffffffd9';
    ctx.lineWidth = Math.max(1, r * 0.3);
    ctx.stroke();
  }
}

// A triangular prism: its high edge lies away from the shooter.
function wedge() {
  const a = [-0.5, 1, -0.5], b = [0.5, 1, -0.5], c = [-0.5, 0, 0.5], d = [0.5, 0, 0.5], e = [-0.5, 0, -0.5], f = [0.5, 0, -0.5];
  const g = new T.BufferGeometry();
  const faces = [a, c, d, a, d, b, a, e, c, b, d, f, a, b, f, a, f, e];
  g.setAttribute('position', new T.Float32BufferAttribute(faces.flat(), 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(faces.flatMap(([x, y]) => [x + 0.5, y]), 2));
  g.computeVertexNormals();
  return g;
}

export function clubView({ scene, add, flush, label, canvas, white, asphalt, cylinder, sphere, spray, names }) {
  const slope = wedge(), disc = new T.CircleGeometry(0.5, 14), plane = new T.PlaneGeometry();
  const face = canvas(512, 512, (ctx) => paintTarget(ctx, 512));
  const paper = new T.MeshStandardMaterial({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -24, map: face, emissiveMap: face, emissive: 0xffffff, emissiveIntensity: 0.22, roughness: 0.9, side: T.DoubleSide });
  const steel = new T.MeshStandardMaterial({ color: 0xf4f1e6, emissive: 0xffffff, emissiveIntensity: 0.16, roughness: 0.5, metalness: 0.2 });
  const hole = new T.MeshBasicMaterial({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -48, color: 0x0d0f10, side: T.DoubleSide });
  const glass = new T.MeshStandardMaterial({ color: 0x9fc6d0, transparent: true, opacity: 0.3, roughness: 0.12, metalness: 0.2, depthWrite: false });
  const signs = [], views = [];

  for (const c of clubs) {
    const root = new T.Group(), look = looks[c.id], { y } = c;
    scene.add(root);
    // Local axes: x to the shooter's right, z back from the range.
    const yaw = Math.atan2(-c.dx, -c.dz), flat = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw);
    const spin = (rx = 0, ry = 0, rz = 0) => flat.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)));
    const box = (color, u, h, v, w, t, d, geo, rot = flat, kind) => {
      const q = clubPoint(c, u, v);
      return add(color, q.x, y + h, q.z, w, t, d, geo, rot, kind);
    };
    const text = (words, u, h, v, w, t, bg, fg, turn = 0) => {
      const q = clubPoint(c, u, v);
      return label(root, words, q.x, y + h, q.z, w, t, bg, fg, yaw + turn);
    };
    const wall = look.wall(), side = look.side();
    const { back, half, door, height: H } = lodge;

    // Car park, with the bays facing the building.
    const { lot, range, near } = c;
    add(asphalt, lot.x, y - 0.22, lot.z, lot.w, 0.44, lot.d, undefined, 0, 'flat');
    // Out of town the land around lies a little lower: a shoulder leads down.
    if (!c.city)
      for (const b of [lot, range]) add(look.ground, b.x, y - 0.32, b.z, b.w + (b === lot ? 3 : 1.6), 0.4, b.d + (b === lot ? 3 : 1.6), undefined, 0, 'flat');
    for (const s of [-1, 1]) {
      for (let i = 0; i <= 5; i++) box(0xf2eedf, s * (4.1 + 3 * i), 0.012, back - 5.1, 0.12, 0.02, 4.8, undefined, flat, 'flat');
      box(0xf2eedf, s * 11.6, 0.012, back - 2.65, 15.12, 0.02, 0.12, undefined, flat, 'flat');
      for (let i = 0; i < 5; i++) box(0xbfc2bd, s * (5.6 + 3 * i), 0.07, back - 2.95, 1.7, 0.13, 0.18);
    }
    // Way from the car park to the door.
    box(look.floor, 0, 0.012, back - 1.6, 5, 0.03, 3, undefined, flat, 'flat');
    for (let i = -2; i <= 2; i++) box(look.trim, i, 0.034, back - 0.62, 0.7, 0.012, 0.16, undefined, flat, 'flat');

    // Floor of the building and of the range behind it.
    box(look.floor, 0, -0.17, (back + 0.8) / 2, half * 2 + 0.24, 0.36, 0.8 - back);
    box(look.ground, 0, -0.27, 0.8 + (c.length + 2.5) / 2, c.half * 2 + 1.4, 0.5, c.length + 2.5, undefined, flat, 'flat');
    // Boards across the reception and the line nobody crosses without a lane.
    for (let v = back + 1; v < -3.4; v += 1.2) box(look.frame, 0, 0.014, v, half * 2 - 0.3, 0.008, 0.03, undefined, flat, 'flat');
    box(0xf2c230, 0, 0.016, -2.75, c.half * 2 - 0.6, 0.012, 0.12, undefined, flat, 'flat');

    // Walls, with a band of windows beside the door.
    for (const s of [-1, 1]) {
      box(wall, (s * (door + half)) / 2, H / 2, back, half - door, H, 0.24);
      box(wall, s * half, H / 2, 0.4 - (0.4 - back) / 2, 0.24, H, 0.4 - back);
      box(look.trim, (s * (door + half)) / 2, 0.42, back - 0.14, half - door, 0.14, 0.05);
      for (const u of [4.4, 6.4, 8.4]) {
        box(look.frame, s * u, 2.05, back - 0.13, 1.62, 1.12, 0.05);
        box(glass, s * u, 2.05, back - 0.17, 1.46, 0.96, 0.03);
      }
      box(look.frame, s * door, 1.35, back, 0.18, 2.7, 0.36);
      // Lamps beside the door.
      box(look.frame, s * (door + 0.45), 2.45, back - 0.2, 0.16, 0.34, 0.2);
      box(white, s * (door + 0.45), 2.25, back - 0.24, 0.12, 0.1, 0.16);
    }
    box(look.frame, 0, 2.78, back, door * 2 + 0.36, 0.2, 0.36);
    box(wall, 0, 3.28, back, door * 2, 0.84, 0.24);
    // Canopy over the door.
    box(look.roof, 0, 2.95, back - 1.1, door * 2 + 1.6, 0.14, 2);
    box(look.trim, 0, 2.95, back - 2.12, door * 2 + 1.6, 0.2, 0.06);
    for (const s of [-1, 1]) box(look.frame, s * (door + 0.6), 1.45, back - 2, 0.1, 2.9, 0.1);

    // A brighter lining on the inside.
    for (const s of [-1, 1]) {
      box(look.lining, (s * (door + half)) / 2, H / 2, back + 0.13, half - door - 0.2, H - 0.1, 0.03);
      box(look.lining, s * (half - 0.135), H / 2, back / 2 + 0.2, 0.03, H - 0.1, -back - 0.2);
      box(look.frame, s * (half - 0.16), 0.12, back / 2 + 0.2, 0.05, 0.24, -back - 0.2);
    }

    // Roof as far as the counters, on posts and beams.
    const deep = 1.7 - back + 0.5, middle = (1.7 + back - 0.5) / 2;
    box(look.roof, 0, H + 0.13, middle, half * 2 + 1.1, 0.26, deep);
    box(look.trim, 0, H + 0.13, 1.72, half * 2 + 1.12, 0.3, 0.08);
    for (const v of [-11, -8, -5, -2.4]) box(look.frame, 0, H - 0.12, v, half * 2 - 0.2, 0.22, 0.16);
    if (look.snow) {
      box(0xf4f8fb, 0, H + 0.38, middle, half * 2 + 0.8, 0.26, deep - 0.3);
      for (let i = 0; i < 26; i++) {
        const long = 0.14 + ((i * 37) % 17) * 0.018;
        box(0xe2f1f8, -half + 0.4 + i * 0.8, H - long / 2, 1.74, 0.05, long, 0.05, cylinder);
      }
      box(0xf4f8fb, 0, 3.09, back - 1.1, door * 2 + 1.5, 0.14, 1.9);
      for (const s of [-1, 1]) {
        box(0xf4f8fb, s * 6.4, 0.1, back - 0.75, 8, 0.6, 1.1, slope);
        // Firewood and a pair of skis against the wall.
        for (let i = 0; i < 12; i++) box(i % 3 ? 0x8a6242 : 0xa4784f, s * (half + 0.42), 0.16 + 0.24 * Math.floor(i / 4), back + 1.1 + 0.26 * (i % 4), 0.7, 0.23, 0.23, cylinder, spin(0, 0, PI / 2));
      }
      for (const i of [0, 1]) box([0xd3374a, 0x2f6f8f][i], 2.7 + i * 0.24, 1, back - 0.24, 0.09, 1.9, 0.03, undefined, spin(0.09, 0, 0.05 - 0.1 * i));
    }
    if (look.desert) {
      for (let u = -9.6; u <= 9.7; u += 1.6) box(look.frame, u, H - 0.16, back - 0.32, 0.17, 0.9, 0.17, cylinder, spin(PI / 2));
      for (const [u, v, tall] of [[-13.4, back - 0.4, 2.4], [13.2, back + 0.6, 3.1], [-14.6, back + 3, 1.7], [15, back - 1.4, 1.4]]) {
        box(0x4e7a45, u, tall / 2 - 0.3, v, 0.42, tall + 0.6, 0.42, cylinder);
        box(0x4e7a45, u, tall, v, 0.42, 0.42, 0.42, sphere);
        if (tall < 2) continue;
        for (const s of [-1, 1]) {
          box(0x4e7a45, u + s * 0.4, tall * 0.52 + s * 0.12, v, 0.26, 0.7, 0.26, cylinder, spin(0, 0, PI / 2));
          box(0x4e7a45, u + s * 0.68, tall * 0.68 + s * 0.12, v, 0.26, 0.9, 0.26, cylinder);
          box(0x4e7a45, u + s * 0.68, tall * 0.68 + 0.45 + s * 0.12, v, 0.26, 0.26, 0.26, sphere);
        }
      }
      for (const [u, v, r] of [[-12.6, back + 1.4, 0.9], [-13.5, back + 2, 0.6], [12.4, back - 0.9, 0.8], [14.2, back + 1.8, 1.1]])
        box(0xa8794f, u, r * 0.2, v, r * 1.5, r, r * 1.2, sphere, spin(0.2, r * 7, 0.1));
    }
    if (c.city)
      for (const s of [-1, 1]) {
        box(look.wall(), s * 6.6, 0.28, back - 0.85, 7.4, 0.56, 0.9);
        const q = (u) => clubPoint(c, s * u, back - 0.85);
        for (let u = 3.4; u < 10; u += 0.8) spray(q(u).x, y + 0.72, q(u).z, 0.95, 0.75, Math.round(u * 10) % 3 ? 1 : 2, 4);
      }

    // Reception: counter, pegboard for the weapons, ear protectors and cups.
    box(look.desk, -6, 0.52, back + 1.9, 6, 1.04, 0.62);
    box(look.frame, -6, 1.07, back + 1.92, 6.16, 0.07, 0.76);
    for (let i = 0; i < 9; i++) box(look.frame, -8.7 + i * 0.675, 0.52, back + 2.22, 0.04, 0.96, 0.02);
    box(0x1d2429, -4.3, 1.3, back + 1.75, 0.56, 0.36, 0.05, undefined, spin(-0.18));
    box(0x1d2429, -4.3, 1.14, back + 1.72, 0.2, 0.08, 0.16);
    box(look.panel, -5.9, 2, back + 0.17, 6.4, 1.9, 0.08);
    box(look.frame, -5.9, 2.98, back + 0.19, 6.56, 0.08, 0.14);
    box(look.frame, -5.9, 1.02, back + 0.19, 6.56, 0.08, 0.14);
    box(look.desk, 6.1, 0.42, back + 0.75, 4.6, 0.09, 0.5);
    for (const s of [-1, 1]) box(look.frame, 6.1 + s * 2, 0.2, back + 0.75, 0.09, 0.38, 0.42);
    // A cabinet with cups and a row of ear protectors.
    box(look.frame, half - 0.36, 1.1, -9.4, 0.42, 2.2, 2.6);
    for (let i = 0; i < 3; i++) {
      box(look.panel, half - 0.38, 0.72 + i * 0.56, -9.4, 0.44, 0.03, 2.4);
      for (let j = 0; j < 4; j++) {
        const v = -10.35 + j * 0.62, h = 0.75 + i * 0.56, metal = [0xe0b23c, 0xc3c9cc, 0xb87a45][(i + j) % 3];
        box(metal, half - 0.46, h + 0.03, v, 0.13, 0.05, 0.13, cylinder);
        box(metal, half - 0.46, h + 0.11, v, 0.03, 0.12, 0.03, cylinder);
        box(metal, half - 0.46, h + 0.23, v, 0.17, 0.16, 0.17, sphere);
      }
    }
    box(look.desk, -half + 0.3, 1.5, -6.5, 0.12, 0.09, 3);
    for (let i = 0; i < 5; i++) {
      const v = -7.7 + i * 0.6, color = [0xc8452f, 0x2f6f8f, 0xe0b23c][i % 3];
      for (const s of [-1, 1]) box(color, -half + 0.42, 1.3, v + s * 0.09, 0.12, 0.17, 0.06, sphere);
      box(0x1d2429, -half + 0.42, 1.43, v, 0.04, 0.03, 0.2);
    }
    for (const u of [-6.4, 0, 6.4]) for (const v of [-9.6, -4.6]) box(white, u, H - 0.27, v, 1.9, 0.07, 0.26);

    // One booth for each lane.
    const n = c.lanes.length;
    for (let i = 0; i <= n; i++) {
      const u = (i - n / 2) * lanePitch;
      box(look.frame, u, 1.08, 0.18, 0.12, 2.16, 0.1);
      box(look.frame, u, 1.08, -1.68, 0.12, 2.16, 0.1);
      box(look.panel, u, 0.62, -0.75, 0.05, 1.12, 1.78);
      box(glass, u, 1.66, -0.75, 0.035, 0.9, 1.78);
      box(look.frame, u, 2.14, -0.75, 0.1, 0.06, 1.95);
      box(look.frame, u, 2.95, 0.3, 0.12, 1.5, 0.12);
    }
    box(look.frame, 0, 3.02, 0.34, half * 2, 0.62, 0.08);
    for (const lane of c.lanes) {
      box(look.desk, lane.u, 0.98, -0.25, lanePitch - 0.16, 0.08, 0.52);
      box(look.panel, lane.u, 0.48, -0.06, lanePitch - 0.16, 0.94, 0.05);
      box(0x20262a, lane.u, 1.025, -0.27, 0.9, 0.014, 0.4);
      box(white, lane.u, H - 0.27, -1, 1.5, 0.07, 0.2);
      text(lane.index + 1 + '  ·  ' + lane.at + ' m', lane.u, 3.02, 0.29, 2.3, 0.46, '#20262a', '#ffe08a');
    }
    for (const s of [-1, 1]) box(wall, (s * (half + c.half)) / 2, 1.3, 0.3, Math.abs(half - c.half) + 0.24, 2.6, 0.24);

    // The range: side walls, the butt behind the targets and the distances.
    const long = c.length, far = long + 0.3;
    for (const s of [-1, 1]) {
      const u = s * (c.half + 0.3);
      for (let v = 0.3; v < far; v += 20) {
        const d = Math.min(20, far - v);
        box(side, u, c.wall / 2 - 0.2, v + d / 2, 0.6, c.wall + 0.4, d);
        box(look.snow ? 0xf4f8fb : look.frame, u, c.wall + 0.06, v + d / 2, 0.76, look.snow ? 0.22 : 0.12, d);
      }
      for (let v = 6; v < far - 1; v += 8) box(look.frame, u - s * 0.33, c.wall / 2, v, 0.1, c.wall, 0.22);
    }
    const wide = c.half * 2 + 1.2;
    box(look.butt, 0, 2.3, long + 1.6, wide, 5.4, 2.6);
    for (let i = 0; i < 12; i++) box(i % 2 ? look.butt : look.frame, 0, 0.36 + i * 0.41, long + 0.25, wide, 0.34, 0.16);
    box(look.snow ? 0xf4f8fb : look.frame, 0, 5.08, long + 1.6, wide + 0.2, 0.2, 2.9);
    box(look.sand, 0, -0.02, long - 0.3, wide - 0.9, 1.5, 1.2, slope);
    for (const mark of new Set(c.lanes.map((l) => l.at)))
      for (const s of [-1, 1]) text(mark + '', s * (c.half - 0.06), Math.min(1.9, c.wall - 0.5), mark - 0.4, 1.15, 0.66, '#20262a', '#ffffff', -s * PI * 0.36);
    // Strips on the floor lead from each lane to its target.
    for (let i = 1; i < n; i++) box(look.frame, (i - n / 2) * lanePitch, 0.0, Math.min(long, 26) / 2 + 0.6, 0.06, 0.03, Math.min(long, 26) - 1, undefined, flat, 'flat');
    // In town, beams overhead keep a high shot inside, and carry the light.
    if (c.city)
      for (const v of [6.5, 13, 19.5]) {
        box(side, 0, 3.95, v, wide, 1.1, 0.4);
        for (const u of [-6.4, 0, 6.4]) box(white, u, 3.36, v, 1.8, 0.08, 0.22);
      }
    else
      for (const lane of c.lanes) {
        const u = Math.sign(lane.u) * (c.half - 0.35), v = lane.at - 2.4;
        box(look.frame, u, 1.9, v, 0.1, 3.8, 0.1);
        box(look.frame, u - Math.sign(lane.u) * 0.45, 3.76, v, 1, 0.07, 0.1);
        box(white, u - Math.sign(lane.u) * 0.7, 3.7, v, 0.8, 0.06, 0.22);
      }

    // The sign over the door, a board at the road and the target as an emblem.
    signs.push(names[c.name].map((name) => text(name.toUpperCase(), 0, H + 0.98, back - 0.24, 8.4, 1.1, '#182226', '#ffe6b0')));
    // The raised middle of the front carries it above the canopy.
    box(wall, 0, H + 0.7, back, 12.4, 1.9, 0.36);
    box(look.snow ? 0xf4f8fb : look.trim, 0, H + 1.72, back, 12.7, 0.18, 0.56);
    for (const s of [-1, 1]) box(white, s * 3, H + 1.6, back - 0.6, 1.4, 0.06, 0.14);
    const post = (u, v) => {
      for (const s of [-1, 1]) box(look.frame, u + s * 1.7, 1.3, v, 0.14, 2.9, 0.14);
      box(0x182226, u, 2.35, v, 3.7, 1.5, 0.12);
      signs.push(names[c.name].map((name) => text(name.toUpperCase(), u, 1.95, v - 0.08, 3.5, 0.62, '#182226', '#ffe6b0')));
      emblem(u, 2.68, v - 0.09, 0.72, 0);
      emblem(u, 2.35, v + 0.09, 1.1, PI);
    };
    function emblem(u, h, v, size, turn, tilt = 0) {
      const q = clubPoint(c, u, v), o = new T.Mesh(plane, paper);
      o.position.set(q.x, y + h, q.z);
      o.rotation.set(tilt, yaw + turn, 0, 'YXZ');
      o.scale.set(size, size, 1);
      root.add(o);
      return o;
    }
    post(c.dx ? -15.5 : 15.5, near + 1);
    for (const s of [-1, 1]) emblem(s * 5.35, H + 0.98, back - 0.24, 1.1, 0);
    for (const [u, v, size] of [[half - 0.17, -6.4, 1.2], [half - 0.17, -4.7, 1], [-half + 0.17, -10.6, 1.1]]) emblem(u, 2, v, size, u > 0 ? -PI / 2 : PI / 2);
    // Rules, as pictures: ears, eyes and only down the range.
    for (const [i, icon] of ['🎧', '🥽', '🎯'].entries()) {
      const map = canvas(256, 256, (ctx) => {
        ctx.fillStyle = '#f3ead2';
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = ['#2f6f8f', '#1f7a78', '#c8452f'][i];
        ctx.fillRect(0, 0, 256, 26);
        ctx.fillRect(0, 230, 256, 26);
        ctx.font = '142px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(icon, 128, 136);
      });
      const q = clubPoint(c, 4.4 + i * 1.7, back + 0.17), o = new T.Mesh(plane, new T.MeshStandardMaterial({ map, roughness: 0.8 }));
      o.position.set(q.x, y + 2.1, q.z);
      o.rotation.y = yaw + PI;
      o.scale.set(1.2, 1.2, 1);
      root.add(o);
    }

    // Targets. Only these move.
    const targets = c.lanes.map((lane) => {
      const g = new T.Group(), q = clubPoint(c, lane.u, lane.at);
      g.position.set(q.x, y, q.z);
      g.rotation.y = yaw;
      root.add(g);
      const part = (material, x, h, z, w, t, d, geo = plane) => {
        const o = new T.Mesh(geo, material);
        o.position.set(x, h, z);
        o.scale.set(w, t, d);
        o.castShadow = true;
        o.receiveShadow = true;
        g.add(o);
        return o;
      };
      const size = boardOf(lane) * 2;
      if (lane.kind === 'plates') {
        const span = lane.gap * lane.count;
        for (const s of [-1, 1]) box(look.frame, lane.u + (s * span) / 2, 0.55, lane.at + 0.12, 0.1, 1.2, 0.1);
        box(look.frame, lane.u, lane.y - lane.radius - 0.06, lane.at + 0.1, span + 0.2, 0.1, 0.16);
        box(look.trim, lane.u, 0.12, lane.at + 0.12, span + 0.3, 0.1, 0.5);
        const plates = Array.from({ length: lane.count }, (_, i) => {
          const hinge = new T.Group();
          hinge.position.set(plateAt(lane, i), lane.y - lane.radius, 0);
          g.add(hinge);
          const o = new T.Mesh(cylinder, steel);
          o.position.y = lane.radius;
          o.rotation.x = PI / 2;
          o.scale.set(lane.radius * 2, 0.03, lane.radius * 2);
          o.castShadow = true;
          hinge.add(o);
          return { hinge, angle: 0 };
        });
        return { lane, g, plates };
      }
      const moves = lane.kind === 'mover', frame = new T.MeshStandardMaterial({ color: look.frame, roughness: 0.8 });
      part(paper, 0, lane.y, 0.03, size, size, 1);
      part(frame, 0, lane.y, -0.02, size + 0.09, size + 0.09, 0.05, box.geo ??= new T.BoxGeometry());
      if (moves) {
        part(frame, 0, (lane.y - size / 2) / 2 + 0.1, -0.04, 0.08, lane.y - size / 2, 0.08, box.geo);
        part(frame, 0, 0.17, -0.04, 0.7, 0.14, 0.34, box.geo);
        const rail = lane.sway * 2 + 1;
        for (const s of [-1, 1]) box(0x9aa2a4, lane.u, 0.05, lane.at + 0.04 + s * 0.13, rail, 0.05, 0.05);
        for (const s of [-1, 1]) box(look.trim, lane.u + (s * rail) / 2, 0.15, lane.at + 0.04, 0.12, 0.3, 0.5);
      } else
        for (const s of [-1, 1]) part(frame, s * size * 0.42, lane.y / 2, -0.04, 0.08, lane.y, 0.08, box.geo);
      return { lane, g, moves, base: q };
    });
    const holes = new T.InstancedMesh(disc, hole, 90);
    holes.count = 0;
    holes.frustumCulled = false;
    root.add(holes);
    flush(root);
    const { x, z } = clubBox(c, 0, long / 2, 1, 1);
    views.push({ c, root, targets, holes, yaw, flat, x, z, reach: long / 2 + 20, drawn: '' });
  }

  const place = new T.Matrix4(), at = new T.Vector3(), size = new T.Vector3();
  let clock = 0;
  // The weapons on the wall load their model only when somebody comes close.
  function hang(view) {
    const { c, flat, root } = view;
    view.rack = ['pistol', 'revolver', 'machineGun', 'sniper'].map((gun, i) => {
      const o = weaponBody(gun, {}), spot = [[-8.2, 2.5], [-8.2, 1.75], [-6.2, 1.8], [-6, 2.5]][i];
      const q = clubPoint(c, spot[0] + (gun === 'sniper' ? 1.2 : gun === 'machineGun' ? 1.6 : 0), lodge.back + 0.27);
      o.position.set(q.x, c.y + spot[1], q.z);
      o.quaternion.copy(flat);
      o.scale.setScalar(i < 2 ? 1.6 : 1.25);
      root.add(o);
      return o;
    });
  }

  function update(w, q, fraction, delta, reach) {
    const now = w.tick + fraction;
    // Rooms report the time in steps, so the moving targets keep a clock.
    clock = Math.abs(now - clock) > 20 ? now : clock + delta * 30 + (now - clock - delta * 30) * (1 - Math.exp(-delta * 5));
    for (const view of views) {
      const { c, root, targets, holes } = view;
      const gap = Math.hypot(q.x - view.x, q.z - view.z) - view.reach;
      root.visible = gap < reach;
      if (gap > 160) continue;
      if (!view.rack && clubNear(q, 14) === c) hang(view);
      let marks = 0;
      for (const { lane, g, plates, moves, base } of targets) {
        const s = seriesOn(w, c, lane.index);
        if (plates) {
          plates.forEach((plate, i) => {
            const down = s && (s.down >> i) & 1;
            plate.angle += ((down ? -1.45 : 0) - plate.angle) * (1 - Math.exp(-delta * (down ? 17 : 6)));
            plate.hinge.rotation.x = plate.angle;
          });
          continue;
        }
        const sway = moves ? swayOf(lane, clock) : 0;
        if (moves) g.position.set(base.x - c.dz * sway, c.y, base.z + c.dx * sway);
        for (const [x, y] of s?.marks ?? []) {
          if (marks >= 90) break;
          const { x: X, z: Z } = clubPoint(c, lane.u + sway + x, lane.at - 0.036);
          const wide = 0.028 + lane.at * 0.0004;
          holes.setMatrixAt(marks++, place.compose(at.set(X, c.y + lane.y + y, Z), view.flat, size.set(wide, wide, 1)));
        }
      }
      if (marks || holes.count) {
        holes.count = marks;
        holes.instanceMatrix.needsUpdate = true;
      }
    }
  }
  return { signs, update };
}
