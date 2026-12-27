// The rings that somebody leaves on the water of the sea or of a pool.
import * as T from 'three';
import { depthOf, waterOver } from './world.js';

const each = 3, most = 4; // rings of a person, people
export function waterRings(scene) {
  const shape = new T.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2);
  const people = Array.from({ length: most }, () => Array.from({ length: each }, () => {
    const o = new T.Mesh(shape, new T.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    o.visible = false;
    o.renderOrder = 2;
    scene.add(o);
    return o;
  }));
  return function update(swimmers, t, day) {
    const wet = swimmers.filter((p) => depthOf(p) > 0.03).slice(0, most);
    people.forEach((rings, i) => rings.forEach((o, k) => {
      const p = wet[i];
      o.visible = !!p;
      if (!p) return;
      // Walking makes more of them, and floating keeps a slow one.
      const share = (t * (0.45 + 0.16 * Math.min(4, Math.abs(p.v || 0))) + k / each) % 1, slim = Math.min(1, 0.4 + depthOf(p));
      o.position.set(p.x, waterOver(p.x, p.z) + 0.035 + 0.004 * k, p.z);
      o.scale.setScalar((0.2 + 1.15 * share) * slim);
      o.material.color.setScalar(0.22 + 0.78 * day);
      o.material.opacity = 0.34 * (1 - share) * Math.min(1, share * 6);
    }));
  };
}
