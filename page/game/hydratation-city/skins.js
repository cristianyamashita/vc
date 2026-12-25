// Smooth body panels through a net of hand-placed points, with rounded openings
// for the windows. Every panel reads its normals from the same surface, so the
// paint shows no seam between a roof, a pillar and a door.
import * as T from 'three';

const { PI, abs, ceil, hypot, max, min, sign, sqrt } = Math;
export const mix = (a, b, t) => a + (b - a) * t;
export const sat = (t) => max(0, min(1, t));
export const line = (n, at) => Array.from({ length: n + 1 }, (_, i) => at(i / n));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => {
  const l = hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

// Cubic between p1 and p2 at uneven distances a, b, c, so that close points
// next to distant ones do not make the surface ripple.
function curve(p0, p1, p2, p3, a, b, c, t) {
  const out = [0, 0, 0], h = t * t * (3 - 2 * t), m = t * (1 - t) * (1 - t) * b, n = t * t * (1 - t) * b;
  for (let i = 0; i < 3; i++) {
    const s = (p2[i] - p1[i]) / b;
    const q = p0 ? (((p1[i] - p0[i]) / a) * b + s * a) / (a + b) : s;
    const r = p3 ? (((p3[i] - p2[i]) / c) * b + s * c) / (b + c) : s;
    out[i] = p1[i] + (p2[i] - p1[i]) * h + q * m - r * n;
  }
  return out;
}

// Rows run along the car and columns across it. A mirrored net starts at the
// centre line and also covers the other side with negative columns.
export function skin(net, mirrored = false) {
  const rows = net.length, cols = net[0].length;
  const gap = (n, m, at) =>
    Array.from({ length: n - 1 }, (_, i) => {
      let d = 0;
      for (let j = 0; j < m; j++) d += sqrt(hypot(...sub(at(i + 1, j), at(i, j))));
      return max(0.02, d / m);
    });
  const along = gap(rows, cols, (i, j) => net[i][j]), across = gap(cols, rows, (i, j) => net[j][i]);
  function half(u, v) {
    const i = min(rows - 2, max(0, ~~u)), j = min(cols - 2, max(0, ~~v)), f = u - i;
    const point = (k) => curve(net[i - 1]?.[k], net[i][k], net[i + 1][k], net[i + 2]?.[k], along[i - 1], along[i], along[i + 1], f);
    const first = point(j), second = point(j + 1);
    const before = j ? point(j - 1) : mirrored ? [second[0], second[1], -second[2]] : null;
    return curve(before, first, second, j + 2 < cols ? point(j + 2) : null, across[j - 1] ?? across[0], across[j], across[j + 1], v - j);
  }
  const reflect = (v, p) => (v < 0 && mirrored ? [p[0], p[1], -p[2]] : p);
  const raw = (u, v) => {
    const e = 0.004, a = min(rows - 1 - e, max(e, u)), c = min(cols - 1 - e, max(e, v));
    return unit(cross(sub(half(a + e, c), half(a - e, c)), sub(half(a, c + e), half(a, c - e))));
  };
  // Outwards means away from the middle of the net.
  const centre = [0, 1, 2].map((k) => (k === 2 && mirrored ? 0 : net.flat().reduce((sum, p) => sum + p[k], 0) / rows / cols));
  let votes = 0;
  for (const u of [0.2, 0.5, 0.8]) for (const v of [0.2, 0.5, 0.8]) {
    const at = [u * (rows - 1), v * (cols - 1)];
    votes += sign(dot(raw(...at), sub(half(...at), centre)));
  }
  const outward = votes < 0 ? -1 : 1;
  const normal = (u, v) => reflect(v, raw(u, mirrored ? abs(v) : v).map((x) => x * outward));
  const at = (u, v, d = 0) => {
    const p = reflect(v, half(u, mirrored ? abs(v) : v));
    if (!d) return p;
    const n = normal(u, v);
    return [p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d];
  };

  // Places a grid on the surface. `where` maps the grid to rows and columns.
  function panel(b, nu, nv, where, color, mode = 0, { key = '', d = 0, inside = false } = {}) {
    const position = [], normals = [], uv = [], index = [], turn = inside ? -1 : 1;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const [u, v] = where(i / nu, j / nv), n = normal(u, v), p = reflect(v, half(u, mirrored ? abs(v) : v));
        for (let k = 0; k < 3; k++) {
          position.push(p[k] + n[k] * d);
          normals.push(n[k] * turn);
        }
        uv.push(i / nu, j / nv);
      }
    const get = (list, i) => [list[3 * i], list[3 * i + 1], list[3 * i + 2]];
    const face = (a, c, e) => {
      const p = get(position, a), n = cross(sub(get(position, c), p), sub(get(position, e), p));
      const side = dot(n, get(normals, a)) + dot(n, get(normals, c)) + dot(n, get(normals, e));
      if (hypot(...n) > 1e-9) index.push(...(side < 0 ? [a, e, c] : [a, c, e]));
    };
    for (let j = 1; j <= nv; j++)
      for (let i = 1; i <= nu; i++) {
        const c = j * (nu + 1) + i, a = c - nu - 2;
        face(a, a + 1, c);
        face(a, c, c - 1);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    b.shape(g, 0, 0, 0, 1, 1, 1, color, mode, key);
  }
  const patch = (b, nu, nv, [u0, u1, v0, v1], ...rest) => panel(b, nu, nv, (s, t) => [mix(u0, u1, s), mix(v0, v1, t)], ...rest);
  const trace = (n, where, d = 0) => line(n, (t) => at(...where(t), d));
  return { at, normal, panel, patch, trace };
}

// Around a square of side 2, from its first corner and back.
function border(t) {
  const k = (t % 1) * 4, i = ~~k, f = 2 * (k - i) - 1;
  return [[f, -1], [1, f], [-f, 1], [-1, -f]][i];
}
// A window in rows and columns: four corners, each with its own rounding.
export function opening(corners, round) {
  const radius = [round].flat();
  const place = ([p, q]) =>
    [0, 1].map((k) => mix(mix(corners[0][k], corners[1][k], (p + 1) / 2), mix(corners[3][k], corners[2][k], (p + 1) / 2), (q + 1) / 2));
  const shape = ([p, q]) => {
    const r = radius[(q < 0 ? (p < 0 ? 0 : 1) : p < 0 ? 3 : 2) % radius.length], x = min(1 - r, max(r - 1, p)), y = min(1 - r, max(r - 1, q));
    const dx = p - x, dy = q - y, l = hypot(dx, dy);
    return l ? [x + (r * dx) / l, y + (r * dy) / l] : [p, q];
  };
  return {
    // The edge, or the whole pane from its middle outwards.
    edge: (t, scale = 1) => place(shape(border(t)).map((x) => x * scale)),
    pane: (t, k) => place(shape(border(t)).map((x) => x * k)),
    // What is left of the panel around the opening.
    rest: (panel) => (t, k) => {
      const [p, q] = border(t), inner = place(shape([p, q]));
      const [u0, u1, v0, v1] = panel, outer = [mix(u0, u1, (p + 1) / 2), mix(v0, v1, (q + 1) / 2)];
      return [mix(inner[0], outer[0], k), mix(inner[1], outer[1], k)];
    },
  };
}

// A free-form sheet turned to face the given direction.
export function sheet(b, nu, nv, at, facing, color, mode = 0, key = '') {
  const i = nu >> 1, j = nv >> 1, k = min(i, nu - 1), m = min(j, nv - 1), corner = (a, c) => at(a / nu, c / nv, a, c);
  const p = corner(k, m), n = cross(sub(corner(k + 1, m), p), sub(corner(k, m + 1), p));
  b.surface(nu, nv, at, color, mode, key, dot(n, facing) < 0);
}
// A bar of any section along a path: section points are [across, up], or
// [across, forward] on an upright bar.
export function sweep(b, path, section, color, mode = 0, closed = true) {
  const n = closed ? section.length : section.length - 1;
  const last = path.length - 1, loop = hypot(...sub(path[last], path[0])) < 1e-6;
  const heading = path.map((p, i) => unit(sub(path[i < last ? i + 1 : loop ? 1 : last], path[i ? i - 1 : loop ? last - 1 : 0])));
  // Level sections, unless the path climbs too steeply to tell which way is up.
  // Then each section follows from the one before.
  const steep = heading.some((h) => abs(h[1]) > 0.9);
  const ref = abs(heading[0][1]) > 0.8 ? [1, 0, 0] : [0, 1, 0];
  let out;
  const rings = path.map((p, i) => {
    const ahead = heading[i];
    out = unit(out && steep ? sub(out, ahead.map((v) => v * dot(out, ahead))) : cross(ahead, ref));
    const up = cross(out, ahead);
    return section.map(([x, y]) => p.map((v, k) => v + out[k] * x + up[k] * y));
  });
  const middle = rings[0].reduce((sum, p) => sum.map((v, k) => v + p[k] / section.length), [0, 0, 0]);
  const at = (u, v, i, j) => rings[j][i % section.length];
  const [p, q, r] = [rings[0][0], rings[0][1], rings[1][0]];
  b.surface(n, path.length - 1, at, color, mode, '', dot(cross(sub(q, p), sub(r, p)), sub(p, middle)) < 0);
  if (!closed || loop) return;
  for (const [ring, other] of [[rings[0], rings[1]], [rings.at(-1), rings.at(-2)]])
    for (let i = 1; i < section.length - 1; i++) {
      const tri = [ring[0], ring[i], ring[i + 1]];
      const back = dot(cross(sub(tri[1], tri[0]), sub(tri[2], tri[0])), sub(ring[0], other[0])) < 0;
      b.surface(1, 1, (u, v) => (v ? tri[2] : u ? tri[1] : tri[0]), color, mode, '', back);
    }
}
// Rounded rectangle for `sweep`, w wide and h tall.
export const slab = (w, h, r, n = 3) =>
  [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]].flatMap(([x, y, a]) =>
    line(n, (t) => {
      const angle = ((a + 90 * t) * PI) / 180;
      return [x * (w / 2 - r) + r * Math.cos(angle), y * (h / 2 - r) + r * Math.sin(angle)];
    }));
// Circle or part of one for `sweep`, and the points of a wheel opening.
export const tubeSection = (r, n = 8) => line(n - 1, (t) => [r * Math.cos((2 * PI * t * (n - 1)) / n), r * Math.sin((2 * PI * t * (n - 1)) / n)]);
export const samples = (length, step) => max(1, ceil(length / step));

// Upholstery: a box with soft, rounded faces, and a pleated panel laid on it.
let cushion;
export function pad(b, x, y, z, w, h, d, color, rz = 0, ry = 0, mode = 0) {
  if (!cushion) {
    const n = 4.5;
    cushion = new T.BoxGeometry(1, 1, 1, 7, 7, 7);
    const { position, normal } = cushion.attributes;
    for (let i = 0; i < position.count; i++) {
      // Closer points near the edges, where the surface bends.
      const p = [position.getX(i), position.getY(i), position.getZ(i)].map((v) => Math.sin(PI * v) * 0.5);
      const k = 0.5 / p.reduce((sum, v) => sum + abs(v) ** n, 0) ** (1 / n), q = p.map((v) => v * k);
      position.setXYZ(i, ...q);
      normal.setXYZ(i, ...unit(q.map((v) => sign(v) * abs(2 * v) ** (n - 1))));
    }
  }
  b.shape(cushion, x, y, z, w, h, d, color, mode, '', rz.isQuaternion ? rz : 0, ry, rz);
}
// `at(u, v)` is the flat panel, `lift` the direction in which pleats rise.
export function pleats(b, count, rows, at, lift, depth, color, mode = 0) {
  sheet(b, count * 4, rows, (u, v) => {
    const p = at(u, v), k = depth * sqrt(abs(Math.sin(PI * count * u))) * min(1, 12 * v, 12 * (1 - v));
    return [p[0] + lift[0] * k, p[1] + lift[1] * k, p[2] + lift[2] * k];
  }, lift, color, mode);
}

// The pieces every closed body is made of: painted panels with their lining, the
// frame around a window, and the pane with its rubber and bright edge. Panels of
// the lining overlap, so that no light shows between them.
const lap = ([a, c, d, e]) => [max(0, a - 0.05), c + 0.05, d - sign(d || 1) * 0.06, e + sign(e) * 0.06];
export function coachwork(b, { color, lining, far, inside, seal = 0x191a1c, bright = 0xeceeec }) {
  const n = (k) => (far ? max(2, Math.round(k / 4)) : k);
  const mirror = (s, at) => (s < 0 ? (u, v) => { const q = at(u, v); return [q[0], -q[1]]; } : at);
  return {
    n,
    cover(net, nu, nv, region, { lined = true, c = color } = {}) {
      net.patch(b, n(nu), n(nv), region, c, 2);
      if (!far && lined) net.patch(b, ceil(nu / 2), ceil(nv / 2), lap(region), lining, 0, { d: -0.024, inside: true });
    },
    around(net, pane, region, s = 1, c = color) {
      net.panel(b, n(64), n(4), mirror(s, pane.rest(region)), c, 2);
      if (!far) net.panel(b, 40, 2, mirror(s, pane.rest(lap(region))), lining, 0, { d: -0.024, inside: true });
    },
    // Trim over the inner joint of two nets, such as the roof and the windscreen.
    joint: (net, where) => far || sweep(b, net.trace(44, where, -0.022), tubeSection(0.016, 7), lining),
    glass(net, pane, s = 1, { key = 'tint', trim = true } = {}) {
      const at = mirror(s, pane.pane), edge = (t) => at(t, 1);
      if (far || !inside) net.panel(b, n(40), 1, at, far ? 0x263744 : 0xffffff, 0, { key: far ? '' : key, d: -0.004 });
      if (far) return;
      sweep(b, net.trace(56, edge, 0.003), tubeSection(0.011, 6), seal);
      if (trim) sweep(b, net.trace(56, edge, 0.012), tubeSection(0.0052, 6), bright, 3);
    },
  };
}
