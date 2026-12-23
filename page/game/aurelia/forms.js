import * as T from 'three';
import { TAU } from './world.js';

// Small mesh builder for the valley's models. Baking the parts into a single
// indexed mesh keeps a house with hundreds of details to one draw call.
const box = new T.BoxGeometry(),
  rock = new T.DodecahedronGeometry(1, 0);
const ball = new T.IcosahedronGeometry(1, 0),
  round = new T.IcosahedronGeometry(1, 1);
const cyl = new Map(),
  palette = new Map();
const tr = new T.Matrix4(),
  combined = new T.Matrix4(),
  normal = new T.Matrix3();
const p = new T.Vector3(),
  scale = new T.Vector3(),
  rotation = new T.Quaternion(),
  angles = new T.Euler(),
  up = new T.Vector3(0, 1, 0);

export const stone = (color) => [color, 1],
  tiles = (color) => [color, 2],
  timber = (color) => [color, 3],
  glass = (color) => [color, 4],
  leaf = (color) => [color, 5],
  metal = (color) => [color, 6],
  linen = (color) => [color, 7],
  brick = (color) => [color, 8],
  pine = (color) => [color, 9],
  grass = (color) => [color, 10];

export function tone(value, mul = 1) {
  if (value?.isColor) return value.clone().multiplyScalar(mul);
  if (!palette.has(value)) palette.set(value, new T.Color(value));
  return palette.get(value).clone().multiplyScalar(mul);
}
const geoColor = (c) => (c?.isColor ? c : palette.get(c) || tone(c));
const matrix = (x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) =>
  tr.compose(
    p.set(x, y, z),
    rx?.isQuaternion ? rx : rotation.setFromEuler(angles.set(rx, ry, rz, 'YXZ')),
    scale.set(w, h, d),
  );

export class Model {
  constructor() {
    this.v = [];
    this.n = [];
    this.colors = [];
    this.index = [];
    this.types = [];
    this.base = new T.Matrix4();
    this.sprays = [];
  }
  group(x, y, z, yaw, fn, size = 1, rx = 0, rz = 0) {
    const previous = this.base;
    this.base = previous.clone().multiply(matrix(x, y, z, size, size, size, rx, yaw, rz));
    fn(this);
    this.base = previous;
  }
  paint(paint) {
    this.type = Array.isArray(paint) ? paint[1] : 0;
    this.tint = geoColor(this.type ? paint[0] : paint);
  }
  vertex(v, n) {
    v.applyMatrix4(combined);
    this.v.push(v.x, v.y, v.z);
    n.applyNormalMatrix(normal);
    this.n.push(n.x, n.y, n.z);
    this.colors.push(this.tint.r, this.tint.g, this.tint.b);
    this.types.push(this.type);
  }
  shape(geo, x, y, z, w, h, d, paint, rx, ry, rz) {
    combined.multiplyMatrices(this.base, matrix(x, y, z, w, h, d, rx, ry, rz));
    normal.getNormalMatrix(combined);
    const start = this.v.length / 3,
      { position, normal: n } = geo.attributes;
    this.paint(paint);
    for (let i = 0; i < position.count; i++)
      this.vertex(p.fromBufferAttribute(position, i), scale.fromBufferAttribute(n, i));
    if (geo.index) for (const i of geo.index.array) this.index.push(start + i);
    else for (let i = 0; i < position.count; i++) this.index.push(start + i);
  }
  box(x, y, z, w, h, d, paint, rx, ry, rz) {
    this.shape(box, x, y, z, w, h, d, paint, rx, ry, rz);
  }
  orb(x, y, z, w, h, d, paint, detail = 0, ry = 0, rz = 0) {
    this.shape(detail > 0 ? round : detail < 0 ? ball : rock, x, y, z, w, h, d, paint, 0, ry, rz);
  }
  cone(x, y, z, base, top, h, paint, n = 10, rx, ry, rz) {
    const ratio = Math.round((top / base) * 1000) / 1000;
    const key = n + '_' + ratio;
    if (!cyl.has(key)) cyl.set(key, new T.CylinderGeometry(ratio, 1, 1, n));
    this.shape(cyl.get(key), x, y, z, base, h, base, paint, rx, ry, rz);
  }
  rod(a, b, r, paint, n = 6, rt = r) {
    const [x, y, z] = a,
      [u, v, w] = b;
    const dir = new T.Vector3(u - x, v - y, w - z);
    this.cone(
      (x + u) * 0.5,
      (y + v) * 0.5,
      (z + w) * 0.5,
      r,
      rt,
      dir.length(),
      paint,
      n,
      rotation.setFromUnitVectors(up, dir.normalize()),
    );
  }
  beam(a, b, w, d, paint) {
    const [x, y, z] = a,
      [u, v, t] = b;
    const dir = new T.Vector3(u - x, v - y, t - z);
    this.box(
      (x + u) * 0.5,
      (y + v) * 0.5,
      (z + t) * 0.5,
      w,
      dir.length(),
      d,
      paint,
      rotation.setFromUnitVectors(up, dir.normalize()),
    );
  }
  face(verts, paint, customNormal) {
    const a = verts[0],
      b = verts[1],
      c = verts[2];
    const first = this.v.length / 3;
    const n =
      customNormal ||
      new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
        .cross(new T.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]))
        .normalize();
    combined.copy(this.base);
    normal.getNormalMatrix(combined);
    this.paint(paint);
    for (const point of verts) this.vertex(p.fromArray(point), scale.copy(n));
    for (let i = 1; i < verts.length - 1; i++) this.index.push(first, first + i, first + i + 1);
  }
  // A tube lying upright in the XY plane.
  ring(x, y, z, r, t, paint, steps = 16) {
    for (let i = 0; i < steps; i++) {
      const pt = (a) => [x + r * Math.cos(a), y + r * Math.sin(a), z];
      this.rod(pt((i * TAU) / steps), pt(((i + 1) * TAU) / steps), t, paint, 5);
    }
  }
  spray(x, y, z, w, h, yaw, lean, paint) {
    const dx = Math.cos(yaw) * w * 0.5,
      dz = -Math.sin(yaw) * w * 0.5;
    const u = Math.sin(yaw) * lean,
      v = Math.cos(yaw) * lean;
    this.sprays.push(this.v.length / 3);
    const normal = new T.Vector3(Math.sin(yaw) * 0.62, 0.83, Math.cos(yaw) * 0.62);
    this.face(
      [
        [x - dx, y, z - dz],
        [x + dx, y, z + dz],
        [x + dx + u, y + h, z + dz + v],
        [x - dx + u, y + h, z - dz + v],
      ],
      paint,
      normal,
    );
  }
  geometry() {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(this.v, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    geo.setAttribute('surface', new T.Float32BufferAttribute(this.types, 1));
    if (this.sprays.length) {
      const uv = new Float32Array((this.v.length / 3) * 2);
      for (const k of this.sprays) uv.set([0.005, 0.005, 0.995, 0.005, 0.995, 0.995, 0.005, 0.995], k * 2);
      geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    }
    geo.setIndex(this.index);
    geo.computeBoundingSphere();
    return geo;
  }
  mesh(material, casts = true) {
    const mesh = new T.Mesh(this.geometry(), material);
    if (material.customDepth && mesh.geometry.hasAttribute('uv'))
      mesh.customDepthMaterial = material.customDepth;
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    return mesh;
  }
}

export function instances(geometry, material, matrices, casts = true) {
  const mesh = new T.InstancedMesh(geometry, material, matrices.length);
  for (let i = 0; i < matrices.length; i++) mesh.setMatrixAt(i, matrices[i]);
  if (material.customDepth && mesh.geometry.hasAttribute('uv')) mesh.customDepthMaterial = material.customDepth;
  mesh.castShadow = casts;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}
export const pose = (x, y, z, yaw = 0, s = 1, sy = s) => matrix(x, y, z, s, sy, s, 0, yaw, 0).clone();
export function disposeGroup(root) {
  root.traverse((m) => {
    if (m.isInstancedMesh) m.dispose();
    if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose();
  });
  root.removeFromParent();
}
