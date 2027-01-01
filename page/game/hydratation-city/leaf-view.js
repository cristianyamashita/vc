// The doors between the rooms of a home, an apartment or a suite. They swing on
// their hinges, and the glass ones of a balcony slide behind the fixed pane. The
// sash of a window (`sash`) is glass on hinges, `base` metres above the floor.
import * as T from 'three';

const { PI, abs, atan2, cos, max, min, sin } = Math;
const box = new T.BoxGeometry();
const seconds = 0.45;
const turn = (from, to) => atan2(sin(to - from), cos(to - from));

// `looks` gives the colors, for all the doors or as a function of each one.
export function leafView() {
  const group = new T.Group(), place = new T.Matrix4(), size = new T.Matrix4(), tone = new T.Color();
  let doors = [], sets = [], frames;
  const clear = () => {
    for (const o of [...group.children]) o.dispose(), group.remove(o);
    doors = [];
    sets = [];
  };
  // Pieces of a leaf 1 m wide and high: [set, color, x, y, z, w, h, d], where
  // the sizes are functions of the leaf. x goes from the hinges to the lock.
  function pieces({ glass, sash, long, h }, { panel, inset, handle, frame }) {
    if (glass) {
      const list = [['glass', 0xffffff, long / 2, h / 2, 0, long, h, 0.02]];
      for (const x of [0.04, long - 0.04]) list.push(['matte', frame, x, h / 2, 0, 0.07, h, 0.05]);
      for (const y of [0.04, h - 0.04]) list.push(['matte', frame, long / 2, y, 0, long, 0.07, 0.05]);
      list.push(['metal', handle, long - 0.05, sash ? h / 2 : 1.05, 0.05, 0.03, sash ? 0.16 : 0.5, 0.05]);
      return list;
    }
    const list = [['matte', panel, long / 2, h / 2, 0, long - 0.01, h - 0.006, 0.045]];
    for (const [y, high] of [[0.56, 0.72], [1.5, 0.92]]) list.push(['matte', inset, long / 2, y, 0, long - 0.32, high, 0.055]);
    list.push(['metal', handle, long - 0.09, 1.02, 0, 0.035, 0.035, 0.17]);
    for (const s of [-1, 1]) list.push(['metal', handle, long - 0.15, 1.02, s * 0.08, 0.15, 0.03, 0.025]);
    return list;
  }
  function build(room, materials, looks, high = 3.1) {
    const colors = typeof looks === 'function' ? looks : () => looks;
    clear();
    const batches = {};
    const add = (set, entry) => (batches[set] ??= []).push(entry);
    doors = room.doors.map((o, index) => {
      const long = max(o.w, o.d), [hx, hz] = o.hinge, [sx, sz] = o.swing;
      const shut = atan2(hz, -hx), leaf = { ...o, index, long, shut, sweep: turn(shut, atan2(-sz, sx)) * 0.97, open: null, pivot: [o.x + (hx * long) / 2, o.z + (hz * long) / 2] };
      for (const [set, color, ...at] of pieces(leaf, colors(leaf))) add(set, { leaf, color, at });
      return leaf;
    });
    const fixed = doors.filter((o) => o.frame).flatMap((o) => {
      const looks = colors(o);
      const thick = min(o.w, o.d), across = o.w > o.d, list = [];
      const post = (along, y, wide, tall, deep) => list.push({ color: looks.trim, at: across ? [o.x + along, y, o.z, wide, tall, deep] : [o.x, y, o.z + along, deep, tall, wide] });
      for (const s of [-1, 1]) post(s * (o.long / 2 - 0.02), o.h / 2, 0.05, o.h, thick + 0.05);
      post(0, o.h + 0.03, o.long, 0.07, thick + 0.05);
      // As thick as the walls beside it, with no edge between them
      post(0, (o.h + high) / 2 + 0.03, o.long + 0.01, high - o.h - 0.06, looks.deep ?? thick);
      list.at(-1).color = looks.wall;
      return list;
    });
    const mesh = (material, list) => {
      const o = new T.InstancedMesh(box, material, list.length);
      list.forEach(({ color }, i) => o.setColorAt(i, tone.set(color)));
      o.castShadow = o.receiveShadow = material !== materials.glass;
      if (!o.castShadow) o.renderOrder = 3;
      o.frustumCulled = false;
      o.userData.moves = !!list[0].leaf;
      // Painted or not, a shot leaves splinters in it.
      if (o.userData.moves && material === materials.matte) o.userData.made = 'wood';
      group.add(o);
      return o;
    };
    sets = Object.entries(batches).map(([set, list]) => ({ list, mesh: mesh(materials[set], list) }));
    if (!fixed.length) return;
    frames = mesh(materials.matte, fixed);
    fixed.forEach(({ at: [x, y, z, w, h, d] }, i) => frames.setMatrixAt(i, size.makeScale(w, h, d).setPosition(x, y, z)));
  }
  // `open` is the list of the open ones. Without it, as in a room on an older
  // server, nobody can close them.
  function update(open, delta) {
    let changed = false;
    for (const o of doors) {
      const target = !open || open.includes(o.index) ? 1 : 0;
      if (o.open === target) continue;
      changed = true;
      o.open = o.open === null ? target : o.open + min(abs(target - o.open), delta / seconds) * (target > o.open ? 1 : -1);
      const t = o.open * o.open * (3 - 2 * o.open), slides = o.glass && !o.sash, a = o.shut + (slides ? 0 : o.sweep * t), slide = slides ? t * (o.long - 0.1) : 0, aside = slides ? 0.06 : 0;
      o.at = [...[0, 1].map((i) => o.pivot[i] + o.hinge[i] * slide + o.swing[i] * aside), a];
    }
    if (!changed) return;
    for (const { list, mesh } of sets) {
      list.forEach(({ leaf, at: [x, y, z, w, h, d] }, i) => {
        const [u, v, a] = leaf.at;
        place.makeRotationY(a).setPosition(u, leaf.base ?? 0, v).multiply(size.makeScale(w, h, d).setPosition(x, y, z));
        mesh.setMatrixAt(i, place);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  return { group, build, update, clear };
}
