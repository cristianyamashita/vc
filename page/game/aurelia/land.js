import * as T from 'three';
import { W, TAU, river, width, bank, slope, relief, random, noise, smooth, hexAt } from './world.js';
import { turfMaterial } from './materials.js';
import { Model, stone, timber, metal, glass, tone, leaf, pine, grass, instances, pose } from './forms.js';

const extent = 192;
function backdropHeight(x, z) {
  const r = Math.hypot(x, z);
  const angle = Math.atan2(x, z);
  const ridges =
    noise(x * 0.02, z * 0.02) + 0.53 * noise(x * 0.069, z * 0.069) + 0.21 * noise(x * 0.17, z * 0.17);
  const barrier = 1 - Math.abs(r - 117 - 15 * Math.sin(angle * 11)) / 63;
  const pass = smooth(7, 31, Math.abs(x - river(z)));
  return (
    smooth(82, 122, r) * Math.max(0.15, barrier) * pass * (7 + 39 * Math.pow(Math.min(1.18, ridges), 2.4)) +
    6 * smooth(101, 180, r)
  );
}
function terrainColor(x, z, y, d) {
  const t = noise(x * 0.074, z * 0.074),
    b = noise(x * 0.31, z * 0.31);
  const field = tone(0x769746)
    .lerp(tone(0x9caf51), smooth(0.23, 0.69, t))
    .lerp(tone(0x418451), smooth(0.44, 0.8, noise(x * 0.038, z * 0.035, 563)));
  const bluff = tone(0x636860)
    .lerp(tone(0xb9b59c), b)
    .lerp(tone(0xedf4f9), smooth(19, 24, y + t * 6));
  const bed = tone(0x63b6ad).lerp(tone(0xe6d092), smooth(-1.3, 0.27, y));
  return bed.lerp(field, smooth(-0.1, 1.38, d + (b - 0.5) * 0.69)).lerp(bluff, smooth(5, 11, y + 2 * t));
}

function groundMesh(size, n, mat, outer = false) {
  const pts = [],
    colors = [],
    indices = [];
  const span = outer ? 55 : 44,
    cols = n / span;
  const patches = Array.from({ length: cols * cols }, () => []);
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const x = (i / n - 0.5) * size,
        z = (j / n - 0.5) * size;
      const d = bank(x, z),
        y = relief(x, z, d) + backdropHeight(x, z);
      const col = terrainColor(x, z, y, d);
      pts.push(x, y, z);
      colors.push(col.r, col.g, col.b);
      if (i < n && j < n) {
        if (outer && x >= -94 && x < 94 && z >= -94 && z < 94) continue;
        const a = i + j * (n + 1),
          b = a + n + 1;
        const key = Math.floor(j / span) * cols + Math.floor(i / span);
        patches[key].push(a, b, b + 1, a, b + 1, a + 1);
        indices.push(a, b, b + 1, a, b + 1, a + 1);
      }
    }
  const geom = new T.BufferGeometry();
  geom.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  // Patches share vertices and smooth normals across their seams, while
  // the renderer can cull each patch independently for both cameras.
  geom.setIndex(indices);
  geom.computeVertexNormals();
  const root = new T.Group(),
    point = new T.Vector3();
  for (const patch of patches) {
    if (!patch.length) continue;
    const geo = new T.BufferGeometry(),
      bounds = new T.Box3();
    for (const [key, a] of Object.entries(geom.attributes)) geo.setAttribute(key, a);
    geo.setIndex(patch);
    for (const i of patch) bounds.expandByPoint(point.fromArray(pts, i * 3));
    bounds.min.y = Math.min(0, bounds.min.y);
    geo.boundingSphere = bounds.getBoundingSphere(new T.Sphere());
    const m = new T.Mesh(geo, mat);
    m.receiveShadow = !outer;
    root.add(m);
  }
  return root;
}

export function entrance(c, b) {
  if (b.kind === 'bridge') return [c.x, c.z];
  if (b.kind === 'farm') return [c.x + 0.51, c.z + 3.94];
  if (b.kind === 'house') return [c.x + 0.21 + (c.key === '-1,0' ? 0.72 : 0), c.z + 3.33];
  if (b.kind === 'hall') return [c.x - 1.49, c.z + 3.65];
  return [c.x, c.z + (b.kind === 'well' ? 2.58 : 3.11)];
}
// Bend the lane around developed lots. A frontage is fixed, but the
// intermediate points can move along the outside wall of each building.
function route(control, nodes, bridge) {
  const path = new T.CatmullRomCurve3(control.map(([x, z]) => new T.Vector3(x, 0, z)));
  const clearance = { hall: 3.83, farm: 3.96, well: 2.07, house: 3.32, dome: 3.21, mine: 3.27 };
  const samples = path.getSpacedPoints(24);
  const a = samples[0],
    b = samples.at(-1);
  const blocks = nodes.filter(
    ({ c, b }) => b.kind !== 'bridge' && Math.abs(c.x - a.x) < 28 && Math.abs(c.z - a.z) < 28,
  );
  const keep = bridge ? 6 : 1;
  const dx = b.x - a.x,
    dz = b.z - a.z;
  // Offset a perfectly straight intersection to one side of the obstacle.
  for (const { c, b: building } of blocks) {
    const r = clearance[building.kind] || 2.96;
    const mid = samples.reduce((best, p) =>
      Math.hypot(p.x - c.x, p.z - c.z) < Math.hypot(best.x - c.x, best.z - c.z) ? p : best,
    );
    if (Math.hypot(mid.x - c.x, mid.z - c.z) > 1.17) continue;
    const side = Math.sign((mid.z - c.z) * dx - (mid.x - c.x) * dz) || 1;
    for (let i = keep; i < samples.length - 1; i++) {
      const p = samples[i];
      const off =
        (side * r * (1 - smooth(0.06, r * 1.89, Math.hypot(p.x - c.x, p.z - c.z)))) /
        Math.max(1, Math.hypot(dx, dz));
      p.x -= off * dz;
      p.z += off * dx;
    }
  }
  for (let pass = 0; pass < 8; pass++) {
    for (let i = keep; i < samples.length - 1; i++) {
      const p = samples[i],
        l = samples[i - 1],
        h = samples[i + 1];
      p.x = p.x * 0.32 + (l.x + h.x) * 0.34;
      p.z = p.z * 0.32 + (l.z + h.z) * 0.34;
      for (const { c, b } of blocks) {
        const r = clearance[b.kind] || 2.96;
        const x = p.x - c.x,
          z = p.z - c.z,
          sq = x * x + z * z;
        if (sq >= r * r || sq < 0.001) continue;
        const factor = r / Math.sqrt(sq);
        p.x = c.x + x * factor;
        p.z = c.z + z * factor;
      }
    }
  }
  return new T.CatmullRomCurve3(samples);
}

export function pathsBetween(g, world) {
  // Connect each plot to its closest developed neighbour. Extra links go
  // around the green. Leave the river open except for the stone bridge.
  const nodes = Object.entries(g.buildings)
    .filter(([, b]) => b.kind !== 'dock')
    .map(([k, b]) => ({ c: world.get(k), b, pt: entrance(world.get(k), b) }));
  const paths = [];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const bankSide = (c) => Math.sign(c.x - river(c.z));
  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[i];
    const options = nodes
      .slice(0, i)
      .filter((o) => o.b.kind === 'bridge' || a.b.kind === 'bridge' || bankSide(o.c) === bankSide(a.c));
    options.sort((l, r) => dist(a.pt, l.pt) - dist(a.pt, r.pt));
    const link = options[0];
    if (!link || dist(a.pt, link.pt) > W * 2.55) continue;
    const bridge = [a, link].find((n) => n.b.kind === 'bridge');
    const start = bridge ? bridge.pt : link.pt;
    const end = bridge ? (bridge === a ? link : a).pt : a.pt;
    const control = bridge
      ? [
          start,
          [start[0] + 5.1 * Math.sign(end[0] - start[0]), start[1]],
          [start[0] + 6.11 * Math.sign(end[0] - start[0]), end[1] - 0.126],
          end,
        ]
      : [start, [(start[0] + end[0]) / 2 + Math.sin(i) * 0.69, (start[1] + end[1]) / 2 + 1.04], end];
    const line = route(control, nodes, !!bridge);
    if (!bridge && line.getPoints(10).some((v) => bank(v.x, v.z) < 0.2)) continue;
    paths.push({ line, bridge: !!bridge });
  }
  return paths;
}

export function trailMap(u) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const c = canvas.getContext('2d', { alpha: false }),
    s = canvas.width / extent;
  c.scale(s, s);
  c.translate(extent / 2, extent / 2);
  const texture = new T.CanvasTexture(canvas);
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  texture.flipY = false;
  const material = turfMaterial(u, texture, extent);
  const ground = groundMesh(extent, 352, material),
    outer = groundMesh(440, 220, material, true);
  const reset = (g, w, paths) => {
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#00ff00';
    c.fillRect(-extent / 2, -extent / 2, extent, extent);
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    for (const { line } of paths) {
      const points = line.getPoints(34);
      c.moveTo(points[0].x, points[0].z);
      for (let i = 1; i < points.length; i++) {
        const v = points[i];
        c.lineTo(v.x, v.z);
      }
    }
    const widths =
      g.age >= 2
        ? [
            [2.16, '#73ff00'],
            [1.97, '#c1ff00'],
            [1.64, '#ffff00'],
          ]
        : [
            [1.88, '#36ff00'],
            [1.46, '#bcff00'],
            [1.16, '#eeff00'],
          ];
    for (const [width, color] of widths) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
    for (const [key, b] of Object.entries(g.buildings)) {
      if (b.kind === 'bridge' || b.kind === 'dock') continue;
      const cell = w.get(key);
      const size = b.kind === 'hall' ? 4.55 : b.kind === 'well' ? 2.15 : b.kind === 'farm' ? 2.25 : 3.42;
      c.save();
      c.translate(cell.x, cell.z);
      c.scale(1.14, 1.02);
      const grd = c.createRadialGradient(0, 0, 0.12, 0, 0, size);
      grd.addColorStop(0, '#d1f200');
      grd.addColorStop(0.7, '#c4f900');
      grd.addColorStop(1, 'rgba(160,255,0,0)');
      c.fillStyle = grd;
      c.fillRect(-size, -size, size * 2, size * 2);
      c.restore();
    }
    c.globalCompositeOperation = 'multiply';
  };
  const blots = new Map();
  function shade(x, z, r, amount = 0.46, stretch = 1) {
    const k = Math.round(amount * 12);
    if (!blots.has(k)) {
      const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      gradient.addColorStop(0, 'rgba(0,0,0,' + k / 12 + ')');
      gradient.addColorStop(0.48, 'rgba(0,0,0,' + k / 21 + ')');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      blots.set(k, gradient);
    }
    c.save();
    c.translate(x, z);
    c.scale(r, stretch * r);
    c.fillStyle = blots.get(k);
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  function lamp(x, z) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    const radius = 3.17;
    const gradient = c.createRadialGradient(x, z, 0, x, z, radius);
    gradient.addColorStop(0, '#0000ff');
    gradient.addColorStop(0.41, '#000079');
    gradient.addColorStop(1, '#000000');
    c.fillStyle = gradient;
    c.fillRect(x - radius, z - radius, 2 * radius, 2 * radius);
    c.restore();
  }
  return { ground, outer, texture, material, reset, shade, lamp };
}

function conifer(rng, detail) {
  const m = new Model();
  const trunk = timber(0x634133);
  const tint = [0x326240, 0x2f6651, 0x396846, 0x164f3d, 0x518042][Math.floor(rng() * 5)];
  m.cone(0, 1.85, 0, 0.144, 0.052, 4.04, trunk, 6);
  const layers = detail ? 7 : 4,
    pieces = detail ? 14 : 7;
  for (let j = 0; j < layers; j++) {
    const f = j / (layers - 1),
      y = 0.84 + f * 2.58,
      w = 1.13 - f * 0.72;
    const top = [0, y + 1.15 + rng() * 0.23 - 0.36 * f, 0],
      points = [];
    for (let k = 0; k < pieces; k++) {
      const angle = ((k + j * 1.63) * TAU) / pieces;
      const r = w * (k % 2 ? 0.64 + 0.28 * rng() : 0.97 + 0.25 * rng());
      points.push([r * Math.sin(angle), y + (k % 2 ? 0.23 : -0.025) - rng() * 0.23, r * Math.cos(angle)]);
    }
    for (let k = 0; k < pieces; k++) {
      const a = points[k],
        b = points[(k + 1) % pieces];
      const shade = 0.67 + 0.65 * f + rng() * 0.32;
      m.face([a, b, top], pine(tone(tint, shade)));
      if (detail) {
        m.face([a, [0, y - 0.13, 0], b], pine(tone(tint, shade * 0.58)));
        if (k % 2 === 0) {
          const theta = Math.atan2(a[0], a[2]);
          m.spray(a[0] * 1.17, y - 0.28, a[2] * 1.17, 0.91 * w + 0.31, 0.959 + w * 0.21, theta, -w * 0.74, [
            tone(tint, shade * 1.21),
            12,
          ]);
        }
      }
    }
  }
  return m;
}
const crowns = [0x669738, 0x75a839, 0x4e8c36, 0x78a648, 0xd1b844, 0xf4a7a3, 0xe2893c, 0x477d39];
function hardwood(rng, detail, style) {
  const m = new Model(),
    tint = crowns[style % crowns.length];
  const wood = timber(0x674332);
  m.cone(0, 1.01, 0, 0.185, 0.1, 2.28, wood, 7);
  for (let i = 0; i < (detail ? 9 : 4); i++) {
    const a = i * 2.4,
      x = Math.cos(a) * (0.63 + 0.29 * rng()),
      z = Math.sin(a) * (0.61 + 0.32 * rng());
    const y = 1.92 + rng() * 0.82 + i * 0.057,
      k = 0.59 + rng() * 0.41;
    if (detail) m.rod([0, 0.92 + rng() * 0.51, 0], [x, y, z], 0.086, wood, 5, 0.051);
    const color = leaf(tone(tint, 0.74 + 0.33 * (y - 1.98) + 0.12 * rng()));
    m.orb(x, y, z, k, k * (1 + 0.16 * rng()), k * 0.93, color, detail ? 0 : -1, a);
    if (detail)
      for (let j = 0; j < 6; j++) {
        const b = j * 2.39 + a,
          r = k * (0.81 + 0.15 * Math.sin(b));
        m.spray(
          x + Math.sin(b) * r,
          y - 0.62 + 0.181 * j,
          z + Math.cos(b) * r,
          1.32 * k + 0.4,
          1.14 * k + 0.37,
          b,
          -0.29,
          [tone(tint, 0.87 + 0.14 * j), 11],
        );
      }
    if (detail)
      m.orb(
        x * 1.48,
        y + 0.27,
        z * 1.54,
        k * 0.52,
        k * 0.6,
        k * 0.56,
        leaf(tone(tint, 1.14 + rng() * 0.13)),
        -1,
        a,
      );
  }
  m.orb(0, 3.24, 0, 0.95, 1.076, 0.921, leaf(tone(tint, 1.21)), detail ? 0 : -1);
  if (detail)
    for (let i = 0; i < 13; i++) {
      const a = i * 2.393,
        r = 0.95 - i * 0.041;
      m.spray(Math.sin(a) * r, 2.811 + 0.092 * i, Math.cos(a) * r, 1.48, 1.09, a, -0.56, [
        tone(tint, 1.28),
        11,
      ]);
    }
  return m;
}
function bushes(rng, i) {
  const m = new Model();
  for (let j = 0; j < 5; j++) {
    const a = j * 2.4;
    m.spray(Math.cos(a) * 0.42, 0.087, Math.sin(a) * 0.38, 0.94, 0.88, 1.57 - a, -0.26, [
      [0x628729, 0x94a437, 0x438643][i % 3],
      11,
    ]);
    m.orb(
      Math.cos(a) * 0.35,
      0.23 + rng() * 0.16,
      Math.sin(a) * 0.29,
      0.34,
      0.29 + rng() * 0.33,
      0.35,
      leaf(tone([0x5f8626, 0x91a935, 0x347039][i % 3], 0.74 + rng() * 0.57)),
      -1,
      a,
    );
  }
  return m;
}
function boulder(rng, i) {
  const m = new Model(),
    color = [0x838479, 0x9e9985, 0xb2aa95, 0x717572, 0x726754][i % 5];
  m.orb(0, 0.28, 0, 0.99, 0.61 + rng() * 0.28, 0.84, color, 0, rng(), rng() * 0.42);
  m.orb(0.74, 0.1, 0.21, 0.43, 0.37, 0.5, tone(color, 1.13), -1, rng());
  return m;
}
function tuft(rng, i) {
  const m = new Model();
  m.spray(0, -0.066, 0, 1.013, 0.55, 0.54, 0.124, [0x718e37, 14]);
  m.spray(0, -0.056, 0, 0.884, 0.464, 2.11, -0.138, [0x8aa33d, 14]);
  const color = [0x8fa63e, 0xb7b948, 0x749b43, 0x95b948, 0xa8ae38][i % 5];
  for (let j = 0; j < 8; j++) {
    const a = j * 2.4,
      x = Math.cos(a) * rng() * 0.31,
      z = Math.sin(a) * rng() * 0.31,
      h = 0.19 + rng() * 0.23;
    const end = [x * 1.5 - 0.04, h, z * 1.5];
    m.face(
      [[x - 0.056, -0.055, z - 0.022], end, [x + 0.054, -0.055, z + 0.022]],
      grass(tone(color, 0.78 + rng() * 0.68)),
      new T.Vector3(0, 1, 0),
    );
    if (i >= 2 && j < 3)
      m.orb(
        end[0],
        h,
        end[2],
        0.074,
        0.056,
        0.07,
        [0xffecb9, 0xf2bf32, 0xffffff, 0xf26441, 0xb591ff][i % 5],
        -1,
      );
  }
  return m;
}
function reeds(rng) {
  const m = new Model();
  for (let i = 0; i < 13; i++) {
    const a = rng() * TAU,
      x = Math.cos(a) * rng() * 0.44,
      z = Math.sin(a) * rng() * 0.41,
      y = rng() * 0.64 + 0.56;
    m.face(
      [
        [x - 0.045, -0.25, z],
        [x * 1.48, y, z * 1.48],
        [x + 0.045, -0.25, z + 0.05],
      ],
      grass(tone(0x899737, 0.65 + rng() * 0.62)),
      new T.Vector3(0, 1, 0),
    );
    if (i % 4 === 0) m.cone(x * 1.48, y, z * 1.48, 0.048, 0.042, 0.29, 0x93532d, 5);
  }
  return m;
}

export function floraKit() {
  const rng = random(88293);
  const models = {};
  function make(k, n, fn) {
    models[k] = Array.from({ length: n }, (_, i) => {
      const geo = fn(i).geometry();
      geo.userData.shared = true;
      return geo;
    });
  }
  make('fir', 4, () => conifer(rng, true));
  make('farFir', 3, () => conifer(rng, false));
  make('tree', 8, (i) => hardwood(rng, true, i));
  make('farTree', 4, (i) => hardwood(rng, false, i));
  make('bush', 3, (i) => bushes(rng, i));
  make('rock', 5, (i) => boulder(rng, i));
  make('tuft', 5, (i) => tuft(rng, i));
  make('rush', 1, () => reeds(rng));
  return models;
}

function oreCluster(m, rng, x, y, z, gold, dug, detail) {
  const colors = [0x646562, 0x757681, 0x888685, 0xaaa498, 0x706d67];
  const accent = gold ? 0xf7b736 : 0xa2bbcc;
  for (let i = 0; i < (detail ? 12 : 6); i++) {
    const a = 2.4 * i,
      radius = Math.sqrt(i) * 0.83;
    const xx = Math.cos(a) * radius,
      zz = Math.sin(a) * radius;
    const k = (i < 3 ? 1.29 : 0.59) + rng() * 0.61,
      h = k * (0.88 + rng() * 0.35) * (dug ? 0.61 : 1);
    const bottom = relief(x + xx, z + zz);
    m.orb(x + xx, bottom + h * 0.27, z + zz, k, h, k * 0.86, colors[i % 5], 0, a, rng() * 0.43);
    if (!dug && i < 6)
      for (let j = 0; j < 3; j++) {
        const t = a + j * 0.67;
        const u = Math.cos(t) * k * 0.63,
          v = Math.sin(t) * k * 0.55;
        const w = 0.21 + rng() * 0.25;
        m.orb(
          x + xx + u,
          bottom + h * 0.92,
          z + zz + v,
          w,
          w * (1 + rng()),
          w * 0.92,
          metal(tone(accent, 0.79 + rng() * 0.64)),
          -1,
          rng(),
          rng() - 0.5,
        );
      }
  }
}
function ruin(m, x, z, rng) {
  for (let i = 0; i < 6; i++) {
    const xx = x + 2.21 * Math.sin(i * 1.047),
      zz = z + 2.21 * Math.cos(i * 1.047),
      y = relief(xx, zz);
    const h = 1 + Math.floor(rng() * 5);
    m.box(xx, y + 0.12, zz, 0.93, 0.44, 0.93, stone(0xb0a890));
    for (let j = 0; j < h; j++)
      m.cone(xx, y + 0.62 + j * 0.59, zz, 0.368, 0.353, 0.57, stone(0xc7bb9f), 9, 0, i);
    m.box(xx, y + 0.45 + h * 0.59, zz, 0.86, 0.27, 0.86, stone(0xa3a38d));
  }
  m.box(x, relief(x, z) + 0.54, z, 1.35, 0.97, 1.18, stone(0x8a9174));
  m.orb(x, relief(x, z) + 1.42, z, 0.43, 0.56, 0.43, metal(0xffbc42), -1);
}
// As the settlement industrialises, street lamps mark the lanes. Their
// indirect pools of light share the trail texture's otherwise unused blue.
function lampposts(g, world, paths, m, map) {
  if (g.age < 2) return;
  const lights = [],
    iron = metal(0x264340),
    gold = metal(0xf0bb62);
  const crowded = (x, z) => lights.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 30);
  for (const [i, p] of paths.entries()) {
    if (p.bridge || (g.age === 2 && i % 2)) continue;
    const a = p.line.getPointAt(0.47),
      tangent = p.line.getTangentAt(0.47);
    for (const side of [1, -1]) {
      const x = a.x + 1.18 * side * tangent.z,
        z = a.z - 1.18 * side * tangent.x;
      if (bank(x, z) < 1.23 || crowded(x, z)) continue;
      const c = world.get(hexAt(x, z));
      if (!c || (g.buildings[c.key] && Math.hypot(c.x - x, c.z - z) < 3.48)) continue;
      const y = relief(x, z),
        h = g.age === 3 ? 2.63 : 2.29;
      m.cone(x, y + 0.17, z, 0.209, 0.152, 0.42, iron, 7);
      m.cone(x, y + h * 0.5, z, 0.091, 0.053, h, iron, 7);
      m.cone(x, y + h - 0.21, z, 0.163, 0.216, 0.119, gold, 7);
      if (g.age === 3) {
        m.orb(x, y + h + 0.037, z, 0.214, 0.247, 0.214, glass(0xffefad), 0);
        m.cone(x, y + h + 0.277, z, 0.104, 0.028, 0.136, iron, 7);
      } else {
        m.cone(x, y + h + 0.061, z, 0.17, 0.232, 0.42, glass(0xffcf6e), 6);
        m.cone(x, y + h + 0.375, z, 0.31, 0.031, 0.27, iron, 6);
      }
      map.lamp(x, z);
      lights.push(new T.Vector3(x, y + h, z));
      break;
    }
  }
  return lights;
}

// Each species uses one instanced draw call. Pack only visible transforms
// when the view changes. Keep off-screen casters for the cached sun pass.
function vegetationBatch(mesh, matrices) {
  const bounds = mesh.geometry.boundingSphere;
  const spheres = matrices.map((matrix) => {
    const s = bounds.clone().applyMatrix4(matrix);
    s.radius += s.radius * 0.38 + 0.34;
    return s;
  });
  const indices = Uint32Array.from(matrices, (_, i) => i);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return (frustum, full, omit) => {
    let count = 0,
      changed = false;
    for (let i = 0; i < spheres.length; i++) {
      if (!full && !frustum.intersectsSphere(spheres[i])) continue;
      if (omit && omit(matrices[i].elements[12], matrices[i].elements[14])) continue;
      if (indices[count] !== i) {
        indices[count] = i;
        mesh.setMatrixAt(count, matrices[i]);
        changed = true;
      }
      count++;
    }
    mesh.count = count;
    mesh.visible = count > 0;
    if (changed) mesh.instanceMatrix.needsUpdate = true;
  };
}

export function populate(world, g, kit, mat, map, paths) {
  const root = new T.Group(),
    bins = new Map(),
    landmarks = new Model();
  // Coarse picking volumes track the trees and outcrops instead of
  // raycasting hundreds of thousands of instanced triangles on every move.
  const targets = (root.userData.targets = []);
  function target(key, x, y, z, radius) {
    targets.push({ key, sphere: new T.Sphere(new T.Vector3(x, y, z), radius) });
  }
  const roadSamples = paths.flatMap((p) => p.line.getPoints(15));
  const alongRoad = (x, z, pad = 1) => roadSamples.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < pad * pad);
  const scatter = (k, rng, x, z, s = 1, index, y = relief(x, z), sy = s) => {
    const options = kit[k],
      geo = options[index ?? Math.floor(rng() * options.length)];
    if (!bins.has(geo)) bins.set(geo, { k, items: [] });
    bins.get(geo).items.push(pose(x, y, z, TAU * rng(), s, sy));
    if (k !== 'tuft' && k !== 'rush') {
      const tree = k.toLowerCase().includes('fir') || k.toLowerCase().includes('tree');
      map.shade(x, z, s * (tree ? 2.55 : 1.46), tree ? 0.52 : 0.43);
    }
  };
  for (const cell of world.values()) {
    const { x, z, key, ring } = cell,
      rng = random(cell.seed);
    const building = g.buildings[key],
      type = g.cleared.includes(key) ? 'meadow' : cell.type;
    const mined = !!g.cooldowns[key],
      far = ring > 4;
    const trees = [];
    if (building) {
      if (!['bridge', 'dock'].includes(building.kind))
        map.shade(x, z, building.kind === 'well' ? 2.42 : 4.3, 0.63, 0.86);
    } else if (type === 'oreVein' || type === 'goldVein') {
      oreCluster(landmarks, rng, x, cell.y, z, type === 'goldVein', mined, !far);
      map.shade(x, z, 4.8, 0.63);
      target(key, x, cell.y + 0.87, z, mined ? 1.89 : 2.42);
    } else if (type === 'ruin') {
      ruin(landmarks, x, z, rng);
      map.shade(x, z, 3.8, 0.45);
      target(key, x, cell.y + 1.44, z, 2.51);
    }
    const forest = type === 'forest';
    const count = building
      ? building.kind === 'camp'
        ? 5
        : 0
      : forest
        ? mined
          ? 5
          : 15
        : type === 'meadow'
          ? ring < 2
            ? 1
            : 2 + Math.floor(rng() * 4)
          : 1;
    for (let i = 0; i < count * 5 && trees.length < count; i++) {
      const a = rng() * TAU;
      const r = forest && !building ? Math.sqrt(rng()) * 4.75 : 3.18 + 1.38 * rng();
      const xx = x + r * Math.sin(a),
        zz = z + r * Math.cos(a);
      if (
        bank(xx, zz) < 0.94 ||
        alongRoad(xx, zz, 1.34) ||
        trees.some((t) => (t.x - xx) ** 2 + (t.z - zz) ** 2 < 2.53)
      )
        continue;
      if (building && zz > z) continue;
      if (ring === 1 && z > 0 && xx < 10 && zz < 10) continue;
      const fir = rng() < (forest ? 0.74 : 0.31),
        scale = (forest ? 0.76 : 0.55) + rng() * (forest ? 0.86 : 0.48);
      const opt = rng(),
        index = opt > 0.91 ? 5 : opt > 0.82 ? 4 : opt > 0.76 ? 6 : Math.floor(4 * rng());
      scatter(
        fir ? (far ? 'farFir' : 'fir') : far ? 'farTree' : 'tree',
        rng,
        xx,
        zz,
        scale,
        !fir && !far ? index : undefined,
      );
      if (forest) {
        const base = relief(xx, zz);
        target(key, xx, base + scale * (fir ? 1.83 : 2.72), zz, (fir ? 1.11 : 1.48) * scale);
        if (fir) target(key, xx, base + 3.13 * scale, zz, 0.69 * scale);
      }
      trees.push({ x: xx, z: zz });
    }
    const n = far ? 8 : 47;
    for (let i = 0; i < n; i++) {
      const a = rng() * TAU,
        r = Math.sqrt(rng()) * 4.82,
        xx = x + r * Math.sin(a),
        zz = z + r * Math.cos(a);
      if (bank(xx, zz) < 0.45 || alongRoad(xx, zz, 0.9) || (building && r < 3.58)) continue;
      if (i < 3) scatter('rock', rng, xx, zz, 0.16 + rng() * 0.47);
      else if (i < 6) scatter('bush', rng, xx, zz, 0.53 + rng() * 0.71);
      else
        scatter(
          'tuft',
          rng,
          xx,
          zz,
          0.56 + rng() * 0.71,
          rng() < 0.78 ? Math.floor(rng() * 2) : 2 + Math.floor(rng() * 3),
        );
    }
  }
  // Break the shoreline with boulders, reed beds and smaller submerged stones.
  const rng = random(5889);
  for (let z = -78; z < 78; z += 0.36 + rng() * 0.71)
    for (const side of [-1, 1]) {
      const edge = width(z) * Math.hypot(1, slope(z)),
        x = river(z) + side * (edge + rng() * 2.48 - 1.36);
      if (alongRoad(x, z, 1.54)) continue;
      const k = rng();
      if (k < 0.48) scatter('rock', rng, x, z, 0.25 + rng() * 0.84);
      else if (k < 0.75 && bank(x, z) > -0.71) scatter('rush', rng, x, z, 0.66 + rng() * 0.73);
      else if (bank(x, z) > 0.25) scatter('bush', rng, x, z, 0.72 + rng() * 0.45);
    }
  for (let i = 0; i < 444; i++) {
    const a = rng() * TAU,
      r = 69 + rng() * 14,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (world.has(hexAt(x, z)) || bank(x, z) < 1.5) continue;
    scatter('farFir', rng, x, z, 0.61 + rng() * 1.21, undefined, relief(x, z) + backdropHeight(x, z));
  }
  const batches = [];
  for (const [geo, { k, items }] of bins) {
    const mesh = instances(geo, mat, items, !['tuft', 'farFir', 'farTree', 'rush'].includes(k));
    if (k === 'tuft' || k === 'rush') mesh.layers.set(1);
    batches.push(vegetationBatch(mesh, items));
    root.add(mesh);
  }
  const frustum = new T.Frustum(),
    projection = new T.Matrix4(),
    previous = new T.Matrix4();
  let lastFull = null,
    omit = null;
  root.userData.sightline = (fn) => {
    omit = fn;
    lastFull = null;
  };
  root.userData.prepare = (camera, full) => {
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (lastFull === full && ((full && !omit) || previous.equals(projection))) return;
    lastFull = full;
    previous.copy(projection);
    frustum.setFromProjectionMatrix(projection);
    for (const batch of batches) batch(frustum, full, omit);
  };
  root.userData.lights = lampposts(g, world, paths, landmarks, map) || [];
  if (landmarks.v.length) root.add(landmarks.mesh(mat));
  map.texture.needsUpdate = true;
  return root;
}
