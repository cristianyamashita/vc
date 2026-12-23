import * as T from 'three';
import { pieceTop, throwTime } from './thrown.js';
import { clamp, height, PI, smooth } from './world.js';

const pivot = new T.Matrix4(),
  back = new T.Matrix4(),
  axis = new T.Vector3(),
  foot = new T.Vector3(),
  size = new T.Vector3(),
  turn = new T.Quaternion(),
  upright = new T.Quaternion();
const onDeck = (o) => o.floor && o.floor !== 'G';
const airTime = (hit) => (hit.v ? throwTime(hit.v) * 30 : 0);
// How long the fall takes, in ticks.
const fallTime = (o, hit) => (hit.v ? airTime(hit) + 27 : o.dx || o.dz ? 10 : 22);

// Torn off its base: up in an arc, spinning around its middle, then a slide
// along the ground. Everything follows from the record, so that a room, a save
// and a district that loads later all find the piece in the same place.
function fly(o, hit, age) {
  const air = airTime(hit), x = Math.cos(hit.a), z = Math.sin(hit.a), half = pieceTop(o) / 2;
  const t = Math.min(1, age / air), slide = clamp((age - air) / 27, 0, 1);
  const along = hit.d * (0.8 * t + 0.2 * (1 - (1 - slide) ** 2));
  const X = o.x + x * along, Z = o.z + z * along;
  // Lying flat, the thickest part of a lamp or a sign rests on the ground.
  const deck = onDeck(o);
  const rest = (deck ? o.y : height(X, Z)) + (o.kind === 'tree' ? 0.5 * o.k : o.dx || o.dz ? 0.07 : 0.14);
  const seconds = air / 30, rise = 4.905 * seconds * seconds;
  const y = (o.y + half) * (1 - t) + rest * t + 4 * rise * 0.55 * t * (1 - t);
  // Light pieces somersault. It ends lying along the direction of the throw.
  const turns = o.kind === 'tree' ? 0 : half > 3 ? 1 : 2;
  const bounce = 0.35 * Math.sin(PI * clamp((age - air) / 11, 0, 1)) * Math.min(1, hit.v / 30);
  const ground = deck ? 0 : Math.atan2(height(X + x, Z + z) - height(X - x, Z - z), 2);
  axis.set(z, 0, -x);
  // The car takes the foot of a tree with it, so the trunk goes down at once.
  const swing = o.kind === 'tree' ? 1 - (1 - t) ** 3 : t;
  const tilt = (PI / 2 + turns * PI) * (0.9 * swing + 0.1 * smooth(slide * 2)) - ground * t;
  pivot.makeRotationAxis(axis, tilt).setPosition(X, Math.max(rest, y + (t < 1 ? 0 : bounce)), Z);
  // A little yaw, different for each piece.
  pivot.multiply(back.makeRotationY((o.x * 3.7 + o.z * 1.9) % 1.4 * t));
  pivot.multiply(back.makeTranslation(-o.x, -o.y - half, -o.z));
}
// Bent over at the base.
function topple(o, hit, progress) {
  const x = Math.cos(hit.a),
    z = Math.sin(hit.a),
    fence = o.dx || o.dz,
    reach = fence ? 1 : 5;
  const slope = onDeck(o) ? 0 : Math.atan2(height(o.x + x * reach, o.z + z * reach) - o.y, reach);
  const tilt = (PI / 2 - slope) * (progress * (0.57 + 0.43 * progress));
  const lift = (o.kind === 'timber' ? 0.115 : fence ? 0.06 : 0.13) * progress;
  axis.set(z, 0, -x);
  pivot.makeRotationAxis(axis, tilt).setPosition(o.x, o.y + lift, o.z);
  // A top-heavy arm rolls sideways as the shaft lands.
  if (!fence) {
    let arm;
    if (o.kind === 'highway' || o.kind === 'lamp') arm = Math.atan2(o.lz - o.z, o.lx - o.x);
    else if (['avenue', 'quay', 'direction'].includes(o.kind)) arm = (-Math.sign(o.z) * PI) / 2;
    else if (o.kind === 'signal') arm = o.east ? (-o.s * PI) / 2 : o.s === 1 ? 0 : PI;
    else if (o.kind === 'exit') arm = o.sign === 1 ? PI : 0;
    if (arm !== undefined) {
      const roll = arm - hit.a - PI / 2;
      pivot.multiply(back.makeRotationY(Math.atan(Math.tan(roll)) * progress ** 2));
    }
  }
  pivot.multiply(back.makeTranslation(-o.x, -o.y, -o.z));
}
// A crew brings the piece back to its base and stands it up, foot first.
function raise(o, hit, since) {
  const brought = hit.bring ? smooth(clamp(since / hit.bring, 0, 1)) : 1;
  const up = smooth(clamp((since - (hit.bring || 0)) / hit.span, 0, 1));
  pivot.decompose(foot.set(0, 0, 0), turn, size);
  foot.set(o.x, o.y, o.z).applyMatrix4(pivot);
  const X = foot.x + (o.x - foot.x) * brought, Z = foot.z + (o.z - foot.z) * brought;
  const low = foot.y - (onDeck(o) ? o.y : height(foot.x, foot.z));
  // Off the ground while it travels, and back down on the base.
  const carried = (hit.bring ? 0.62 * Math.sin(PI * Math.min(1, brought * 0.86)) ** 0.5 : 0) * (1 - up);
  foot.set(X, (onDeck(o) || brought === 1 ? o.y : height(X, Z)) + low * (1 - up) + carried, Z);
  turn.slerp(upright, up);
  pivot.compose(foot, turn, size.set(1, 1, 1)).multiply(back.makeTranslation(-o.x, -o.y, -o.z));
}
// The transform of a fallen piece at a given moment. The matrix is reused.
export function fallenPose(o, hit, tick) {
  const age = Math.max(0, (hit.up ?? tick) - hit.tick);
  if (hit.v) fly(o, hit, hit.up === undefined ? age : fallTime(o, hit));
  else topple(o, hit, hit.up === undefined ? Math.min(1, age / fallTime(o, hit)) : 1);
  if (hit.up !== undefined) raise(o, hit, tick - hit.up);
  return pivot;
}

// Retain the original transforms of just the movable street furniture.
// Each panel or pole stays in its material batch even while falling.
export function breakage() {
  const objects = new Map(),
    moved = new Set();
  const matrix = new T.Matrix4();
  const hidden = new T.Matrix4().makeTranslation(0, -1000, 0);
  function attach(parent, mesh, index, original, extinguish) {
    const o = original.prop;
    if (!objects.has(o.id)) {
      objects.set(o.id, { o, parts: [] });
      (parent.userData.props ??= []).push(o.id);
    }
    objects.get(o.id).parts.push({ mesh, index, original, extinguish });
  }
  function forget(parent) {
    for (const id of parent.userData.props || []) {
      moved.delete(id);
      objects.delete(id);
    }
  }
  function update({ broken = {}, tick }) {
    for (const id of moved)
      if (!broken[id]) {
        for (const p of objects.get(id).parts) {
          p.mesh.setMatrixAt(p.index, p.original);
          p.mesh.instanceMatrix.needsUpdate = true;
        }
        objects.get(id).last = null;
        moved.delete(id);
      }
    for (const id in broken) {
      const item = objects.get(id);
      if (!item) continue;
      const { o, parts } = item, hit = broken[id];
      const progress =
        hit.up === undefined
          ? Math.min(1, Math.max(0, tick - hit.tick) / fallTime(o, hit))
          : 2 + Math.min(1, (tick - hit.up) / (hit.span + (hit.bring || 0)));
      if (item.last === progress && item.angle === hit.a) continue;
      item.last = progress;
      item.angle = hit.a;
      moved.add(id);
      fallenPose(o, hit, tick);
      for (const p of parts) {
        p.mesh.setMatrixAt(p.index, p.extinguish ? hidden : matrix.multiplyMatrices(pivot, p.original));
        p.mesh.instanceMatrix.needsUpdate = true;
      }
    }
  }
  return { attach, forget, update };
}

// The coachwork, number plate and lights all use the same local deformation.
// Work from the pristine mesh each time so repairs restore the exact normals
// and repeated network snapshots never compound an existing dent.
export function bodyDamage(root) {
  const panels = [...root.children.filter((m) => m.isMesh), ...root.userData.brake.children];
  // The sliding spoiler uses the same body coordinates as the tailgate.
  if (root.userData.spoilerBlade) panels.push(...root.userData.spoilerBlade.children);
  const hinge = root.userData.lampHinge;
  if (hinge) panels.push(...hinge.children);
  let previous = '',
    base;
  // The roof folds down over the seats, more on the side that hit the ground.
  const crush = ({ depth, offset }, y, z) =>
    depth * 0.34 * clamp((y - 0.92) / 0.42, 0, 1) * clamp(1 - Math.abs(z - offset) * 0.42, 0.35, 1);
  return (dents) => {
    const key = dents ? JSON.stringify(dents) : '';
    if (previous === key) return;
    previous = key;
    base ??= panels.map(({ geometry: g }) => ({
      position: g.attributes.position.array.slice(),
      normal: g.attributes.normal.array.slice(),
    }));
    panels.forEach(({ geometry: g, parent }, i) => {
      // Moving lamp covers are built relative to their hinge. Apply the
      // same dent as the bonnet in the closed pose, then return to local space.
      const ox = hinge && parent === hinge ? hinge.position.x : 0;
      const oy = hinge && parent === hinge ? hinge.position.y : 0;
      const { position, normal } = g.attributes;
      position.array.set(base[i].position);
      normal.array.set(base[i].normal);
      if (dents) {
        for (let j = 0; j < position.count; j++) {
          const x = position.getX(j) + ox,
            y = position.getY(j) + oy,
            z = position.getZ(j);
          const hit = x > 0 ? dents.front : dents.rear;
          const drop = dents.roof ? crush(dents.roof, y, z) : 0;
          if (drop) position.setY(j, y - oy - drop);
          if (!hit || Math.abs(x) < 1.15) continue;
          const along = clamp((Math.abs(x) - 1.15) / 1.16, 0, 1);
          const lateral = z - hit.offset;
          const press = hit.depth * (0.32 + 0.68 * Math.exp(-lateral * lateral * 2.4));
          const fold = Math.sin(along * PI);
          const buckle = fold * fold * clamp((y - 0.42) * 2.7, 0, 1);
          position.setXYZ(
            j,
            x - ox - Math.sign(x) * press * (0.46 * along * along + 0.04 * fold),
            y - oy - drop + press * (0.25 * buckle - 0.105 * along + 0.037 * Math.sin(19 * x + z * 5) * along),
            z + press * (0.09 * lateral * along + 0.046 * z * fold),
          );
        }
        g.computeVertexNormals();
      }
      normal.needsUpdate = position.needsUpdate = true;
      g.computeBoundingSphere();
    });
    if (!dents) base = null;
  };
}
