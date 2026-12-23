import * as T from 'three';
import { river, slope, smooth } from './world.js';
import { Model, linen, timber, metal } from './forms.js';

// A shallow-draught river trader. The yard and sail hinge aft to leave
// enough clearance under the bridge. The hull and cargo follow the water.
function merchant(material, tint) {
  const hull = new Model(),
    rig = new Model(),
    oak = timber(0x75462b),
    rail = timber(0xb97438);
  const root = new T.Group();
  hull.orb(0, 0.091, 0, 0.624, 0.391, 1.84, oak, 0);
  hull.box(0, 0.346, 0, 0.926, 0.091, 2.34, rail);
  for (const side of [-1, 1]) {
    const a = [0.51 * side, 0.462, -1.18],
      b = [0.51 * side, 0.462, 0.87];
    hull.rod(a, b, 0.065, oak);
    hull.rod(b, [0, 0.56, 1.641], 0.067, oak);
    hull.rod(a, [0, 0.49, -1.55], 0.061, oak);
    for (let i = 0; i < 3; i++) {
      const z = -0.88 + 0.41 * i;
      hull.box(0.213 * side, 0.543, z, 0.366, 0.32, 0.363, timber(i === 1 ? 0xad6a39 : 0xce924c));
      hull.box(0.213 * side, 0.713, z, 0.067, 0.018, 0.38, 0x4e3829);
    }
  }
  hull.cone(0, 0.607, 0.758, 0.216, 0.22, 0.414, rail, 9);
  hull.cone(0, 0.788, 0.758, 0.231, 0.232, 0.058, metal(0x3e4034), 9);
  hull.orb(0, 0.85, 0.758, 0.224, 0.119, 0.216, 0xe0bd73, -1);
  hull.box(0, 0.245, -1.565, 0.122, 0.532, 0.266, timber(0x553525));
  rig.cone(0, 1.365, 0, 0.045, 0.025, 2.736, oak, 7);
  rig.rod([-0.899, 2.17, 0], [0.899, 2.17, 0], 0.045, rail);
  for (let i = 0; i < 8; i++) {
    const edge = (v, d) => [
      v * (0.91 - 0.21 * d),
      2.116 - 1.72 * d,
      0.064 + 0.172 * (1 - v * v) + 0.389 * Math.sin(Math.PI * d),
    ];
    const a = (i - 4) / 4,
      b = (i - 3) / 4;
    for (let j = 0; j < 8; j++) {
      const q = j / 8,
        r = (j + 1) / 8;
      rig.face(
        [edge(a, q), edge(a, r), edge(b, r), edge(b, q)],
        linen(i === 1 || i === 6 || j === 7 ? tint : 0xffe9b9),
      );
    }
  }
  rig.face(
    [
      [0, 2.68, 0],
      [0, 2.39, 0],
      [0.69, 2.461, -0.24],
    ],
    linen(tint),
  );
  const mast = rig.mesh(material, false);
  mast.position.set(0, 0.414, 0.214);
  root.add(hull.mesh(material, false), mast);
  return { root, mast };
}

export function riverTraffic(scene, material, u) {
  const vessels = [0xb9291b, 0x20665e, 0x99542c].map((color) => merchant(material, color));
  const path = new T.CatmullRomCurve3(
    Array.from({ length: 269 }, (_, i) => {
      const z = i - 134;
      return new T.Vector3(river(z), 0, z);
    }),
  );
  path.arcLengthDivisions = 680;
  const length = path.getLength();
  const start = path.getLengths(268)[146];
  for (const { root } of vessels) scene.add(root);
  const direction = new T.Vector3(),
    position = new T.Vector3();
  let travel = start;
  return (time, dt, active) => {
    if (active) travel = (travel + 2.08 * dt) % length;
    else travel = start;
    for (const [i, { root, mast }] of vessels.entries()) {
      const wake = u.wakes.value[i];
      root.visible = active;
      if (!active) {
        wake.set(999, 999, 0, 1);
        continue;
      }
      const distance = (travel / length + i / vessels.length) % 1;
      path.getPointAt(distance, position);
      path.getTangentAt(distance, direction);
      const { x, z } = position;
      const clearance = smooth(4, 9, Math.abs(z));
      const phase = time * 1.88 + i * 2.417;
      root.scale.setScalar((1 - smooth(108, 134, Math.abs(z))) * 0.9);
      root.position.set(x, 0.038 * Math.sin(phase), z);
      root.rotation.set(0.018 * Math.cos(phase), Math.atan(slope(z)), 0.046 * Math.sin(phase * 0.75), 'YXZ');
      mast.rotation.x = -1.47 * (1 - clearance) + 0.065 * clearance * Math.sin(time * 1.32);
      mast.rotation.y = 0.218 * clearance * Math.sin(phase * 0.55);
      wake.set(x, z, direction.x, direction.z);
    }
  };
}
