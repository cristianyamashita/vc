// How people sit on each kind of place, and the cloth of a dress: it lies on the
// seat and over the legs of whoever sits, and hangs around the legs on foot.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { addresses, visit } from '../../../page/game/hydratation-city/addresses.js';
import { seatsIn } from '../../../page/game/hydratation-city/places.js';
import { manner } from '../../../page/game/hydratation-city/sitting.js';
import { folds, hang, weave } from '../../../page/game/hydratation-city/skirt.js';

// --- every place of one address of each type
const types = new Set(), seen = { back: 0, arms: 0, table: 0, other: 0 };
for (const a of addresses) {
  if (types.has(a.type)) continue;
  types.add(a.type);
  for (let level = 0; level < Math.min(a.levels, 3); level++) {
    const room = visit(`I:${a.id}:${level}`);
    for (const o of room ? seatsIn(room) : []) {
      if (o.pose === 'sleep') continue;
      assert(!(o.rests && o.rests.arms.some((v) => !(v >= 0 && v < 1))), 'arms of ' + a.type);
      assert(!o.table || (o.table.at > 0 && o.table.high > 0.1 && o.table.high < 0.45), JSON.stringify([a.type, o]));
      for (const skirt of [false, true]) for (const female of [false, true]) for (const own of [false, true]) for (const seed of [1, 2, 3, 4]) {
        const pose = manner({ ...o, skirt, female, own, seed, scale: 0.97 });
        const points = [...pose.arms, ...(pose.legs ?? [])].flatMap((q) => [...(q.at ?? q.ankle ?? q.head ?? [q.thigh]), ...(q.elbow ?? q.knee)]);
        assert(points.every(Number.isFinite), a.type);
        const spread = pose.arms.findIndex((q) => q.at && o.rests && q.at[0] < -0.2);
        if (own && o.rests?.arms.some((v) => !v)) assert(spread >= 0 && !o.rests.arms[spread], 'an arm along the back, where there is room');
        if (!own && o.rests?.arms.every((v) => v)) assert(spread < 0);
        if (pose.way === 'over' && o.rests) assert(pose.arms.every((q, i) => q.thigh === undefined || q.shift * (i ? 1 : -1) >= 0), 'no hand crosses the belly');
        if (o.bath) assert(pose.way === 'bath' && pose.legs);
        else if (skirt && pose.legs) assert.equal(pose.way, 'together');
      }
      seen[o.rests ? (o.rests.arms.every((v) => v) ? 'arms' : 'back') : o.table ? 'table' : 'other']++;
    }
  }
}
assert(seen.back && seen.arms && seen.table, JSON.stringify(seen));
const sofa = { seat: 0.48, lean: 0.2, rests: { back: [0.34, 0.41], arms: [0, 0.5], high: 0.16 } };
assert(manner({ ...sofa, mate: true }).arms.every((q) => !(q.at?.[0] < -0.2)), 'whoever goes along leaves the back to the player');
for (const side of [-1, 1]) for (const gap of [0.76, 0.86, 1.15]) {
  const me = manner({ ...sofa, own: true, beside: { side, gap } }), friend = manner({ ...sofa, mate: true, skirt: true, beside: { side: -side, gap } });
  const apart = gap - Math.abs(me.aside) - Math.abs(friend.aside), arm = me.arms[side > 0 ? 1 : 0];
  assert(me.aside * side >= 0 && friend.aside * side <= 0 && apart > 0.55 && apart < 0.7, 'friends sit close: ' + apart);
  assert(arm.at[0] < -0.2 && Math.abs(arm.at[2]) > Math.abs(me.aside) + apart - 0.35, 'an arm around the shoulders');
  assert(friend.tilt * side < 0, 'and the friend leans on the player');
}
console.log('PASS places', JSON.stringify(seen));

// --- the cloth, with the real dress and without a browser
const file = readFileSync(new URL('../../../page/game/hydratation-city/models/people.glb', import.meta.url));
const size = file.readUInt32LE(12), json = JSON.parse(file.subarray(20, 20 + size)), bin = file.subarray(28 + size);
const kinds = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array }, widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const read = (i) => {
  const a = json.accessors[i], v = json.bufferViews[a.bufferView], Type = kinds[a.componentType];
  const width = v.byteStride ? v.byteStride / Type.BYTES_PER_ELEMENT : widths[a.type];
  return new Type(Uint8Array.from(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + a.count * width * Type.BYTES_PER_ELEMENT)).buffer);
};
const names = { position: 'POSITION', normal: 'NORMAL', uv: 'TEXCOORD_0', color: 'COLOR_0', skinIndex: 'JOINTS_0', skinWeight: 'WEIGHTS_0' };
const out = Object.fromEntries(Object.keys(names).map((k) => [k, []])), index = [], parts = [], span = 2, first = 23;
for (const name of ['top.dress', 'skin.legs']) {
  const { attributes, indices } = json.meshes.find((m) => m.name === 'f.' + name).primitives[0], base = out.position.length / 4;
  for (const k in names) for (const v of read(attributes[names[k]])) out[k].push(v);
  for (const i of read(indices)) index.push(i + base);
  parts.push({ name, base, count: out.position.length / 4 - base });
}
const arrays = { position: Int16Array, normal: Int8Array, uv: Uint16Array, color: Uint8Array, skinIndex: Uint8Array, skinWeight: Uint8Array };
for (const k in arrays) out[k] = arrays[k].from(out[k]);
const rest = json.asset.extras.joints.f.map(([x, y, z]) => ({ x, y, z }));
const woven = weave(out, index, parts, rest, first, span);
assert([...woven.index].every((i) => i < woven.out.position.length / 4));
for (let i = 0; i < woven.out.skinWeight.length; i += 4) assert(Math.abs(woven.out.skinWeight.subarray(i, i + 4).reduce((a, b) => a + b) - 255) < 3);

// A turn about the Z axis around a point, as the matrices of people.js
const bones = new Float32Array((first + folds) * 16);
const put = (b, angle, from, to) => {
  const c = Math.cos(angle), s = Math.sin(angle);
  bones.set([c * span, s * span, 0, 0, -s * span, c * span, 0, 0, 0, 0, span, 0, to[0] - c * from.x + s * from.y, to[1] - s * from.x - c * from.y, 0, 1], b * 16);
};
for (let b = 0; b < first; b++) put(b, 0, { x: 0, y: 0 }, [0, 0]);
const all = (o, c) => Array.from({ length: folds - 20 }, (_, i) => o.points[(i + 20) * 3 + c]), hem = (o, c) => all(o, c).slice(-20);
const standing = hang(woven.net);
for (let i = 0; i < 120; i++) standing.move(bones, null, 1 / 60);
assert(all(standing, 0).every(Number.isFinite));
assert(Math.max(...hem(standing, 1)) < 0.62, 'it hangs down to the knees');
// Setting off holds it back.
const before = hem(standing, 0).reduce((a, b) => a + b) / 20;
for (let i = 0; i < 12; i++) standing.move(bones, null, 1 / 60, [-6, 0, 0]);
assert(hem(standing, 0).reduce((a, b) => a + b) / 20 < before - 0.01, 'it swings');

for (const s of [14, 17]) {
  const knee = [rest[s].x + 0.41, rest[s].y - 0.02];
  put(s, Math.PI / 2, rest[s], [rest[s].x, rest[s].y]);
  put(s + 1, 0, rest[s + 1], knee);
}
const seat = { y: 0.82, front: 0.32, wide: 2 }, seated = hang(woven.net);
for (let i = 0; i < 150; i++) seated.move(bones, seat, 1 / 60);
const [x, y] = [hem(seated, 0), hem(seated, 1)];
assert(all(seated, 1).every((v, i) => v > seat.y - 0.005 || all(seated, 0)[i] > seat.front - 0.005), 'nothing goes through the seat');
// The stiff frame of before stood 0.2 m above the thighs at its hem.
assert(Math.max(...y) < rest[14].y + 0.12, 'it lies on the legs: ' + Math.max(...y));
assert(Math.max(...x) > 0.25, 'and reaches the knees');
const was = Float32Array.from(seated.points);
for (let i = 0; i < 30; i++) seated.move(bones, seat, 1 / 60);
assert(seated.points.every((v, i) => Math.abs(v - was[i]) < 0.02), 'it comes to rest');
console.log('PASS the dress, on foot and seated');
