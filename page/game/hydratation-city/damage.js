import * as T from 'three';
import { clamp, height, PI } from './world.js';

// Retain the original transforms of just the movable street furniture.
// Each panel or pole stays in its material batch even while falling.
export function breakage() {
  const objects = new Map(),
    moved = new Set();
  const pivot = new T.Matrix4(),
    back = new T.Matrix4(),
    matrix = new T.Matrix4(),
    axis = new T.Vector3();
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
      const { o, parts } = item,
        hit = broken[id],
        fence = o.dx || o.dz;
      const age = Math.max(0, tick - hit.tick),
        duration = fence ? 10 : 22;
      const progress = Math.min(1, age / duration);
      if (item.last === progress && item.angle === hit.a) continue;
      item.last = progress;
      item.angle = hit.a;
      moved.add(id);
      const x = Math.cos(hit.a),
        z = Math.sin(hit.a),
        reach = fence ? 1 : 5;
      const slope =
        o.floor && o.floor !== 'G' ? 0 : Math.atan2(height(o.x + x * reach, o.z + z * reach) - o.y, reach);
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
          if (!hit || Math.abs(x) < 1.15) continue;
          const along = clamp((Math.abs(x) - 1.15) / 1.16, 0, 1);
          const lateral = z - hit.offset;
          const crush = hit.depth * (0.32 + 0.68 * Math.exp(-lateral * lateral * 2.4));
          const fold = Math.sin(along * PI);
          const buckle = fold * fold * clamp((y - 0.42) * 2.7, 0, 1);
          position.setXYZ(
            j,
            x - ox - Math.sign(x) * crush * (0.46 * along * along + 0.04 * fold),
            y - oy + crush * (0.25 * buckle - 0.105 * along + 0.037 * Math.sin(19 * x + z * 5) * along),
            z + crush * (0.09 * lateral * along + 0.046 * z * fold),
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
