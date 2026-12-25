// The ladders, downpipes and gutters that lead up to the roofs, around the
// player only. Where they are and how high they go comes from roofs.js.
import * as T from 'three';
import { buildingsWithin, crown } from './roofs.js';

const { abs, ceil, hypot, max, min } = Math;
const near = 130, // metres to draw them at
  rungsWithin = 75;
const tube = new T.CylinderGeometry(1, 1, 1, 10), rod = new T.CylinderGeometry(1, 1, 1, 6), cube = new T.BoxGeometry(1, 1, 1);
// Half a pipe, open at the top.
const trough = new T.CylinderGeometry(1, 1, 1, 10, 1, true, 0, Math.PI);
const metal = (color, roughness, extra) => new T.MeshStandardMaterial({ color, roughness, metalness: 0.35, ...extra });
const looks = {
  paint: metal(0xe0a51c, 0.55), // service ladders are painted to be seen
  steel: metal(0x8d989c, 0.5),
  zinc: metal(0xa9b2b3, 0.48),
  gutter: metal(0xa9b2b3, 0.48, { side: T.DoubleSide }),
  strap: metal(0x59646a, 0.6),
};

export function roofsView(scene) {
  const group = new T.Group(), meshes = new Map();
  group.name = 'ladders';
  scene.add(group);
  let at, parts;
  const up = new T.Vector3(0, 1, 0), dir = new T.Vector3(), turn = new T.Quaternion();
  const put = (geo, look, x, y, z, w, h, d, q) => {
    const key = look + geo.id;
    if (!parts.has(key)) parts.set(key, { geo, look, items: [] });
    parts.get(key).items.push(new T.Matrix4().compose(new T.Vector3(x, y, z), q ? q.clone() : new T.Quaternion(), new T.Vector3(w, h, d)));
  };
  const bar = (geo, look, a, b, r) => {
    dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const long = dir.length();
    if (long < 0.01) return;
    turn.setFromUnitVectors(up, dir.divideScalar(long));
    put(geo, look, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, long, r, turn);
  };

  function ladder(l, close) {
    const { rung, nx, nz, foot, top, wall } = l, half = 0.22, height = top - foot;
    const p = (side, y, out = 0) => [rung.x - nz * side + nx * out, y, rung.z + nx * side + nz * out];
    for (const s of [-half, half]) {
      // The rails go on above the edge, as handles.
      bar(tube, 'paint', p(s, foot + 0.02), p(s, top + 1), 0.024);
      const back = [l.land.x - nz * s * 1.25, top + 1, l.land.z + nx * s * 1.25];
      bar(tube, 'paint', p(s, top + 1), back, 0.022);
      bar(tube, 'paint', back, [back[0], top, back[2]], 0.022);
      for (let y = foot + 0.8; y < top; y += 2.7) bar(rod, 'steel', p(s, y), [wall.x - nz * s, y, wall.z + nx * s], 0.016);
    }
    if (close) for (let y = 0.15; y < height; y += 0.3) bar(rod, 'steel', p(-half, foot + y), p(half, foot + y), 0.014);
  }
  function downpipe(l, close) {
    const { b, rung, nx, nz, foot, wall, eave } = l, lip = eave.y;
    const p = (y, out = 0) => [rung.x + nx * out, y, rung.z + nz * out];
    bar(tube, 'zinc', p(foot + 0.12), p(lip - 0.02), 0.052);
    if (b.wide) bar(tube, 'zinc', p(lip - 0.05), p(lip - 0.05, -0.07 - b.wide), 0.05);
    bar(tube, 'zinc', p(foot + 0.13), p(foot + 0.03, 0.16), 0.05);
    // Straps to the wall. They are the footholds too.
    for (let y = 0.45; y < lip - foot - 0.2; y += close ? 0.6 : 1.8) {
      put(tube, 'strap', rung.x, foot + y, rung.z, 0.066, 0.045, 0.066);
      bar(rod, 'strap', p(foot + y), [wall.x, foot + y, wall.z], 0.018);
    }
    // The gutter all along that edge of the roof.
    const axis = new T.Vector3(nx ? 0 : 1, 0, nx ? 1 : 0), down = new T.Vector3(0, -1, 0);
    const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(down, axis, new T.Vector3().crossVectors(down, axis)));
    put(trough, 'gutter', eave.x + nx * 0.07, lip + 0.03, eave.z + nz * 0.07, 0.075, 2 * eave.half + 0.1, 0.075, q);
  }

  function build(q) {
    parts = new Map();
    for (const b of buildingsWithin(q.x, q.z, near))
      for (const l of crown(b).ladders) {
        const gap = hypot(l.x - q.x, l.z - q.z);
        if (gap > near + 20) continue;
        (l.kind === 'pipe' ? downpipe : ladder)(l, gap < rungsWithin);
      }
    for (const [key, o] of meshes) if (!parts.has(key)) o.count = 0;
    for (const [key, { geo, look, items }] of parts) {
      let o = meshes.get(key);
      if (!o || o.instanceMatrix.count < items.length) {
        if (o) {
          group.remove(o);
          o.dispose();
        }
        o = new T.InstancedMesh(geo, looks[look], ceil(items.length * 1.4) + 8);
        o.castShadow = o.receiveShadow = true;
        o.frustumCulled = false;
        meshes.set(key, o);
        group.add(o);
      }
      items.forEach((m, i) => o.setMatrixAt(i, m));
      o.count = items.length;
      o.instanceMatrix.needsUpdate = true;
    }
  }
  return {
    update(q) {
      if (at && hypot(q.x - at.x, q.z - at.z) < max(14, min(40, abs(q.v || 0)))) return;
      at = { x: q.x, z: q.z };
      build(q);
    },
  };
}
