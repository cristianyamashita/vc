// The windows beside the front seats, which go down for whoever leans out or holds a
// weapon out of them, and up again after that.
//
// The glass of a body is one mesh for the whole car. The first time a window opens,
// the two front ones are taken out of it: their triangles go to the end of its index,
// behind the part that is drawn, so that dents still know all of it. Each one is then
// a mesh of its own, which follows the dents and sinks into the door.
import * as T from 'three';
import { classicModels } from './classic-body.js';

const { abs, hypot, max, min, sign } = Math;
const upTime = 0.9; // seconds
// Where one pane also covers the seats behind, it is cut at the post of the door:
// [x, y] at its foot and at its top.
const posts = {
  taxi: [[-0.225, 0.963], [-0.254, 1.723]],
  tesla: [[-0.143, 0.971], [-0.287, 1.4]],
  model3: [[-0.143, 0.971], [-0.287, 1.4]],
  mustang: [[-0.627, 0.92], [-0.627, 1.36]],
  maverick: [[-0.437, 0.872], [-0.472, 1.29]],
};
function postOf(type) {
  const seat = classicModels[type]?.classic.seat;
  const [[x, y], [u, v]] = posts[type] ?? (seat === undefined ? [[-9, 0], [-9, 1]] : [[seat - 0.445, 0], [seat - 0.445, 1]]);
  return (at) => x + ((u - x) * (at - y)) / (v - y);
}

// The triangles of the window beside a front seat, as places in the index.
function findPane({ geometry: g }, side) {
  const p = g.attributes.position, index = g.index.array, root = new Map(), found = [];
  const top = (i) => {
    while (root.get(i) !== i) i = root.get(i);
    return i;
  };
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (let n = 0; n < index.length; n += 3) {
    const ids = [index[n], index[n + 1], index[n + 2]];
    if (ids.some((i) => p.getZ(i) * side < 0.3)) continue;
    a.fromBufferAttribute(p, ids[0]);
    b.fromBufferAttribute(p, ids[1]).sub(a);
    c.fromBufferAttribute(p, ids[2]).sub(a);
    b.cross(c);
    // Upright glass that looks to the side, not a windscreen or a roof.
    if (!(abs(b.z) > 0.55 * b.length())) continue;
    for (const i of ids) if (!root.has(i)) root.set(i, i);
    root.set(top(ids[0]), top(ids[1]));
    root.set(top(ids[1]), top(ids[2]));
    found.push(n);
  }
  const boxes = new Map();
  for (const i of root.keys()) {
    const key = top(i), x = p.getX(i), y = p.getY(i);
    const o = boxes.get(key) ?? { x0: x, x1: x, y0: y, y1: y };
    boxes.set(key, { x0: min(o.x0, x), x1: max(o.x1, x), y0: min(o.y0, y), y1: max(o.y1, y) });
  }
  // Rain visors are too low, and the lamps and the windows behind too far away.
  const beside = ({ x0, x1, y0, y1 }) => y1 - y0 > 0.22 && x0 < 0.4 && x1 > 0.05;
  return found.filter((n) => beside(boxes.get(top(index[n]))));
}

function makePane(source, triangles, post, side) {
  const from = source.geometry, p = from.attributes.position, index = from.index.array;
  // Every corner lies between two of the source, at `t` on the way.
  const corners = [], known = new Map(), parts = { still: [], moving: [] };
  const ahead = (i) => p.getX(i) - post(p.getY(i));
  function corner(part, a, b = a, t = 0) {
    const key = part + a + ':' + b;
    if (!known.has(key)) known.set(key, corners.push({ a, b, t, moving: part === 'moving' }) - 1);
    return known.get(key);
  }
  for (const n of triangles) {
    const ids = [index[n], index[n + 1], index[n + 2]];
    for (const [part, way] of [['moving', 1], ['still', -1]]) {
      const shape = [];
      ids.forEach((i, k) => {
        const next = ids[(k + 1) % 3], d = ahead(i) * way, e = ahead(next) * way;
        if (d >= 0) shape.push(corner(part, i));
        if (d * e < 0) shape.push(i < next ? corner(part, i, next, d / (d - e)) : corner(part, next, i, e / (e - d)));
      });
      for (let k = 2; k < shape.length; k++) parts[part].push(shape[0], shape[k - 1], shape[k]);
    }
  }
  if (!parts.moving.length) return;
  const geometry = new T.BufferGeometry(), names = ['position', 'normal', 'uv', 'color'];
  for (const name of names) {
    const { itemSize } = from.attributes[name];
    geometry.setAttribute(name, new T.Float32BufferAttribute(new Float32Array(corners.length * itemSize), itemSize));
  }
  geometry.setIndex([...parts.still, ...parts.moving]);
  const mesh = new T.Mesh(geometry, source.material);
  mesh.castShadow = mesh.receiveShadow = false;
  source.parent.add(mesh);

  let version, last;
  // The lower edge, from back to front: where the glass disappears in the door.
  function sill(at) {
    const list = corners.map((o, i) => o.moving && [at.getX(i), at.getY(i), at.getZ(i)]).filter(Boolean).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const low = min(...list.map((o) => o[1])), high = max(...list.map((o) => o[1])), edge = [];
    for (const o of list) {
      if (o[1] > low + 0.35 * (high - low)) continue;
      while (edge.length > 1) {
        const [a, b] = edge.slice(-2);
        if ((b[0] - a[0]) * (o[1] - a[1]) - (b[1] - a[1]) * (o[0] - a[0]) > 0) break;
        edge.pop();
      }
      if (edge.at(-1)?.[0] !== o[0]) edge.push(o);
    }
    return (x) => {
      if (x <= edge[0][0]) return edge[0];
      const n = edge.findIndex((o) => o[0] >= x);
      if (n < 0) return edge.at(-1);
      const a = edge[n - 1], b = edge[n], t = (x - a[0]) / (b[0] - a[0]);
      return a.map((v, i) => v + (b[i] - v) * t);
    };
  }
  function lower(down) {
    if (version === p.version && last === down) return;
    version = p.version;
    last = down;
    mesh.visible = down < 1 || parts.still.length > 0;
    geometry.setDrawRange(0, down < 1 ? Infinity : parts.still.length);
    for (const name of names) {
      const a = from.attributes[name], b = geometry.attributes[name], size = a.itemSize;
      corners.forEach((o, i) => {
        for (let k = 0; k < size; k++) b.array[i * size + k] = a.array[o.a * size + k] * (1 - o.t) + a.array[o.b * size + k] * o.t;
      });
      b.needsUpdate = true;
    }
    const at = geometry.attributes.position;
    if (down > 0) {
      const edge = sill(at);
      corners.forEach((o, i) => {
        if (!o.moving) return;
        const to = edge(at.getX(i));
        at.setXYZ(i, ...to.map((v, k) => at.array[i * 3 + k] + (v - at.array[i * 3 + k]) * down));
      });
    }
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  }
  const xs = corners.filter((o) => o.moving).map((o) => p.getX(o.a) * (1 - o.t) + p.getX(o.b) * o.t);
  const back = min(...xs) - 0.02, front = max(...xs) + 0.02;
  // Whether something that sticks to the body, like the crack of a bullet, is on this
  // glass while it is down.
  const missing = ({ elements: e }) => last > 0.1 && abs(e[10]) > 0.55 * hypot(e[8], e[9], e[10]) &&
    sign(e[14]) === side && e[12] > max(back, post(e[13])) && e[12] < front;
  return { side, lower, missing };
}

function takeOut(body, type) {
  const panes = [], post = postOf(type);
  for (const mesh of [...body.children]) {
    if (!mesh.isMesh || mesh.material.userData?.cityFinish !== 'tint') continue;
    const sides = [-1, 1].map((side) => [side, findPane(mesh, side)]).filter(([, found]) => found.length);
    const taken = new Set();
    for (const [side, found] of sides) {
      const pane = makePane(mesh, found, post, side);
      if (!pane) continue;
      panes.push(pane);
      for (const n of found) taken.add(n);
    }
    if (!taken.size) continue;
    const { index, attributes } = mesh.geometry, rest = [], out = [];
    for (let n = 0; n < index.count; n += 3) (taken.has(n) ? out : rest).push(index.getX(n), index.getX(n + 1), index.getX(n + 2));
    index.array.set([...rest, ...out]);
    // The marks of bullets keep boxes around the triangles, by this number.
    index.needsUpdate = attributes.position.needsUpdate = true;
    mesh.geometry.setDrawRange(0, rest.length);
  }
  return panes;
}

export function carWindows() {
  // By car, since a car gets another body when the view changes.
  const down = new Map();
  return {
    // `reach` is how far somebody is out on the left (-1) and on the right (1), from
    // 0 to 1. The glass is gone before they get there.
    update(body, car, type, reach, delta) {
      const now = down.get(car.id) ?? { [-1]: 0, 1: 0 };
      for (const side of [-1, 1]) now[side] = max(min(1, (reach[side] || 0) * 4), now[side] - delta / upTime, 0);
      const open = now[-1] || now[1];
      if (open) down.set(car.id, now);
      else down.delete(car.id);
      // Glass that has been down once still follows the dents.
      if (open) body.userData.windows ??= takeOut(body, type);
      for (const pane of body.userData.windows ?? []) pane.lower(now[pane.side]);
    },
  };
}
