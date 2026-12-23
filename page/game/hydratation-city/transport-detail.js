// Shared cabin parts. Vehicle coordinates are in metres, with +X forward.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { person } from './models.js';
import { peopleReady } from './people.js';

const rounded = mergeVertices(new RoundedBoxGeometry(1, 1, 1, 1, 0.15));
export function trim(b, x, y, z, w, h, d, color, mode = 0, rz = 0) {
  b.shape(rounded, x, y, z, w, h, d, color, mode, '', 0, 0, rz);
}

// A seated figure has no animated joints. Bake the pose into one mesh per
// finish so a passing bus doesn't need a draw call for each limb.
export function seatedPerson(parent, x, y, z, color, passenger = false, pose = passenger ? 'traveler' : 'operator', look = {}) {
  const group = new T.Group();
  person(group, passenger ? 1 : 0, color, null, false, false, pose, look.hair, look.clothes);
  if (peopleReady()) {
    parent.add(group);
    group.position.set(x, y, z);
    return group;
  }
  group.updateMatrixWorld();
  const parts = new Map();
  group.traverseVisible((o) => {
    if (!o.isMesh) return;
    if (!parts.has(o.material)) parts.set(o.material, []);
    parts.get(o.material).push(o.geometry.applyMatrix4(o.matrixWorld));
  });
  group.clear();
  for (const [material, geometries] of parts) {
    const mesh = new T.Mesh(mergeGeometries(geometries), material);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  parent.add(group);
  group.position.set(x, y, z);
  return group;
}

// A small in-world screen. Repaint at most every other simulation tick,
// independently of render rate. Geometry follows the normal actor lifecycle.
export function display(parent, x, y, z, w, h, width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const material = new T.MeshBasicMaterial({ map });
  const panel = new T.Mesh(new T.PlaneGeometry(w, h), material);
  panel.rotation.y = -Math.PI / 2;
  panel.position.set(x, y, z);
  parent.add(panel);
  let last;
  return {
    update(item, tick) {
      const frame = Math.floor(tick / 2);
      if (last === frame) return;
      last = frame;
      ctx.save();
      ctx.fillStyle = '#071320';
      ctx.fillRect(0, 0, width, height);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      paint(ctx, item);
      ctx.restore();
      map.needsUpdate = true;
    },
    dispose() {
      map.dispose();
      material.dispose();
    },
  };
}

export function readout(ctx, value, x, y, size, color = '#f6fdff') {
  ctx.font = 'bold ' + size + 'px Arial, sans-serif';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}
