import * as T from 'three';
import { R, W, relief } from './world.js';
import { ids, banners, town } from './realms.js';
import { owns } from './rules.js';
import { vertices, available } from './map.js';

function terrain(x, z) {
  return Math.max(0.045, relief(x, z)) + 0.091;
}
function band(points, key, n, size, inset = 0, segments = 16) {
  const a = (Math.PI * n) / 3,
    dx = Math.cos(a),
    dz = Math.sin(a);
  const x = key.x + dx * (W * 0.5 - inset),
    z = key.z + dz * (W * 0.5 - inset);
  const w = R * 0.5 - inset / Math.sqrt(3);
  function point(s, j) {
    const u = ((2 * j) / segments - 1) * (w + (s * size) / Math.sqrt(3));
    const xx = x + dx * size * s - dz * u,
      zz = z + dz * size * s + dx * u;
    return [xx, terrain(xx, zz), zz];
  }
  for (let j = 0; j < segments; j++)
    points.push(
      ...point(1, j),
      ...point(-1, j),
      ...point(1, j + 1),
      ...point(-1, j),
      ...point(-1, j + 1),
      ...point(1, j + 1),
    );
}
function fill(points, c) {
  const pts = vertices(c, R - 0.134);
  const add = (x, z) => points.push(x, terrain(x, z) - 0.029, z);
  for (let i = 0; i < 6; i++) {
    const [x, z] = pts[i],
      [u, v] = pts[(i + 1) % 6];
    for (let j = 0; j < 8; j++) {
      const a = x + ((u - x) * j) / 8,
        b = z + ((v - z) * j) / 8,
        d = (u - x) / 8,
        h = (v - z) / 8;
      for (let k = 0; k < 6; k++) {
        const point = (t, r) => add(c.x + ((a + d * t - c.x) * r) / 6, c.z + ((b + h * t - c.z) * r) / 6);
        point(0, k);
        point(0, k + 1);
        point(1, k + 1);
        if (k) {
          point(0, k);
          point(1, k + 1);
          point(1, k);
        }
      }
    }
  }
}
function layer(root, color, opacity, order) {
  const mat = new T.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const mesh = new T.Mesh(new T.BufferGeometry(), mat);
  root.add(mesh);
  mesh.renderOrder = order;
  mesh.layers.set(1);
  mesh.visible = false;
  return (pts) => {
    mesh.visible = !!pts.length;
    mesh.geometry.dispose();
    mesh.geometry = new T.BufferGeometry();
    if (pts.length) mesh.geometry.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  };
}
export function borders(scene) {
  const root = new T.Group();
  scene.add(root);
  const grid = layer(root, 0xfff2c3, 0.37, 1),
    edge = layer(root, 0xffcc66, 0.79, 2),
    shadow = layer(root, 0x483323, 0.53, 1);
  const owned = layer(root, 0xa3dfdc, 0.12, 1),
    free = layer(root, 0x7afbd7, 0.91, 2);
  const focus = layer(root, 0xffd575, 1, 3),
    surface = layer(root, 0xffcf64, 0.163, 2);
  const over = layer(root, 0xfff8d0, 0.858, 4),
    surfaceOver = layer(root, 0xffefbc, 0.081, 3);
  const foreignEdges = ids.map((i) => layer(root, banners[i].color, 0.93, 2));
  const gridFor = new WeakMap();
  function rebuild(world, g, preview, showGrid) {
    const zone = [],
      rim = [],
      valid = [],
      wash = [];
    if (!gridFor.has(world)) {
      const lines = [];
      for (const c of world.values())
        for (let i = 0; i < 6; i++) {
          if (i < 3 || !world.has(c.neighbors[i])) band(lines, c, i, 0.033, 0, 12);
        }
      gridFor.set(world, lines);
    }
    grid(showGrid || preview ? gridFor.get(world) : []);
    for (const c of world.values()) {
      if (owns(g, c))
        for (let i = 0; i < 6; i++) {
          if (!g.owned.includes(c.neighbors[i])) {
            band(zone, c, i, 0.058, 0.079);
            band(rim, c, i, 0.106, 0.086);
          }
        }
      if (available(c, g, preview)) {
        fill(wash, c);
        for (let j = 0; j < 6; j++) band(valid, c, j, 0.064, 0.138);
      }
    }
    for (const i of ids) {
      const plots = town(g, i).owned,
        lines = [];
      for (const k of plots) {
        const c = world.get(k);
        for (let n = 0; n < 6; n++)
          if (!plots.includes(c.neighbors[n])) {
            band(lines, c, n, 0.092, 0.162);
            band(rim, c, n, 0.135, 0.162);
          }
      }
      foreignEdges[i - 1](lines);
    }
    edge(zone);
    shadow(rim);
    owned(wash);
    free(valid);
  }
  function outline(c, ring, inside, weight) {
    const bandPts = [],
      wash = [];
    if (c) {
      for (let j = 0; j < 6; j++) band(bandPts, c, j, weight, 0.137);
      fill(wash, c);
    }
    ring(bandPts);
    inside(wash);
  }
  return {
    root,
    rebuild,
    select: (c) => outline(c, focus, surface, 0.106),
    hover: (c) => outline(c, over, surfaceOver, 0.056),
  };
}
