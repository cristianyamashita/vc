import * as T from 'three';
import { Batch } from './models.js';
import { weapons } from './weapons.js';

// Camera space, looking down -Z. Build only the models actually equipped.
function model(parent, key) {
  const b = new Batch();
  const steel = 0x48565f,
    black = 0x1f2931,
    brass = 0xe4a956,
    glove = 0x343a3e;
  const long = key === 'sniper' || key === 'machineGun';
  const tube = (y, a, z, r, color) => b.bar([0, y, a], [0, y, z], r, color, 0, 16);
  let length;
  if (key === 'launcher') {
    length = 0.86;
    tube(0, 0.1, -length, 0.094, 0x626747);
    for (const z of [0.05, -0.15, -0.52, -0.8]) tube(0, z, z - 0.035, 0.101, black);
    tube(0, -0.72, -0.75, 0.096, brass);
    b.box(-0.082, 0.076, -0.37, 0.072, 0.06, 0.125, black);
  } else {
    const silver = key === 'revolver' ? 0xadb5ba : steel;
    length = long ? (key === 'sniper' ? 0.95 : 0.74) : key === 'revolver' ? 0.39 : 0.29;
    b.box(0, -0.092, -0.064, 0.06, 0.165, 0.084, black);
    b.box(0, 0, long ? -0.2 : -0.124, 0.069, 0.075, long ? 0.48 : 0.245, silver);
    tube(0.005, -0.12, -length, long ? 0.024 : 0.022, black);
    if (key === 'revolver') {
      tube(-0.014, -0.046, -0.161, 0.059, steel);
      tube(0.005, -0.19, -0.37, 0.028, silver);
    }
    if (long) {
      b.box(0, 0, -0.48, 0.076, 0.092, 0.24, key === 'sniper' ? 0x79604d : steel);
      b.box(0, -0.12, -0.29, 0.057, 0.196, 0.092, black);
      for (let i = 0; i < 11; i++) b.box(0, 0.046, -0.36 - i * 0.02, 0.082, 0.014, 0.012, black);
      tube(0.005, -length + 0.08, -length, 0.033, black);
    }
    if (key === 'sniper') {
      b.box(0, 0.056, -0.22, 0.04, 0.05, 0.18, black);
      tube(0.094, -0.042, -0.4, 0.04, black);
      tube(0.094, -0.04, -0.105, 0.051, steel);
      tube(0.094, -0.039, -0.032, 0.041, 0x1b5257);
    } else {
      for (const side of [-1, 1]) {
        b.box(side * 0.022, 0.045, -0.035, 0.014, 0.021, 0.02, black);
        b.box(side * 0.022, 0.048, -0.024, 0.006, 0.006, 0.004, brass, 1);
      }
      b.box(0, 0.045, -0.226, 0.01, 0.02, 0.018, brass);
      for (let i = 0; i < 6; i++) b.box(0, 0.002, -0.018 - i * 0.011, 0.072, 0.049, 0.005, black);
    }
  }
  b.bar([0.11, -0.34, 0.17], [0.022, -0.128, -0.022], 0.064, 0x444f55);
  b.ball(0.015, -0.109, -0.047, 0.067, 0.074, 0.083, glove);
  for (let i = 0; i < 4; i++) b.box(-0.024, -0.065 - i * 0.024, -0.096, 0.074, 0.022, 0.043, glove);
  if (long || key === 'launcher') {
    b.bar([-0.29, -0.35, -0.18], [-0.038, -0.109, -0.46], 0.056, 0x444f55);
    b.ball(-0.035, -0.074, -0.46, 0.059, 0.068, 0.075, glove);
  }
  const body = b.build(parent);
  body.traverse((o) => (o.castShadow = false));
  return { body, length };
}

export function weaponView(scene) {
  const rig = new T.Group(),
    models = new Map(),
    effects = [];
  scene.add(rig);
  const spark = new T.IcosahedronGeometry(1, 1);
  const flash = new T.Mesh(spark, new T.MeshBasicMaterial({ color: 0xffda73 }));
  rig.add(flash);
  const from = new T.Vector3(),
    to = new T.Vector3();
  return (w, p, cam, camera, key) => {
    rig.visible = !!key && !(cam.zoom && key === 'sniper');
    if (rig.visible) {
      if (!models.has(key)) models.set(key, model(rig, key));
      for (const [name, { body }] of models) body.visible = name === key;
      const last = w.shots?.findLast((s) => s.by === p.id);
      const kick = Math.max(0, 1 - (w.tick - last?.tick + (cam.fraction || 0)) / 5) || 0;
      const scale = Math.tan((camera.fov * Math.PI) / 360) / 0.62;
      rig.position.set(
        Math.min(0.155, camera.aspect * 0.14) * scale,
        (-0.155 + kick * 0.025) * scale - (key === 'launcher' || key === 'sniper' ? 0.09 : 0),
        -0.35 + kick * 0.05,
      );
      rig.position.applyQuaternion(camera.quaternion).add(camera.position);
      rig.quaternion.copy(camera.quaternion);
      rig.rotateY(0.105 * scale);
      rig.rotateX((0.085 + kick * (key === 'launcher' ? 0.055 : 0.12)) * scale);
      flash.visible = kick > 0.55;
      flash.position.set(0, 0, -models.get(key).length - 0.05);
      flash.scale.set(0.064 * kick, 0.064 * kick, 0.15 * kick);
    }
    let i = 0;
    for (const shot of w.shots || []) {
      const age = w.tick - shot.tick + (cam.fraction || 0);
      const blast = shot.impact && (weapons[shot.weapon].blast || shot.destroyed);
      if (age > (blast ? 14 : 5)) continue;
      if (!effects[i]) {
        const line = new T.Line(
          new T.BufferGeometry().setFromPoints([from, to]),
          new T.LineBasicMaterial({ color: 0xffdf9c, transparent: true }),
        );
        const impact = new T.Mesh(spark, new T.MeshBasicMaterial({ transparent: true, depthWrite: false }));
        line.frustumCulled = false;
        scene.add(line, impact);
        effects[i] = { line, impact };
      }
      const { line, impact } = effects[i++];
      if (shot.by === p.id && rig.visible) flash.getWorldPosition(from);
      else from.copy(shot.origin);
      to.copy(shot.end);
      line.visible = age < 3;
      line.material.opacity = 0.8 * (1 - age / 3);
      const positions = line.geometry.attributes.position;
      positions.setXYZ(0, from.x, from.y, from.z);
      positions.setXYZ(1, to.x, to.y, to.z);
      positions.needsUpdate = true;
      impact.visible = shot.impact;
      impact.position.copy(to);
      const f = age / (blast ? 15 : 6);
      impact.scale.setScalar(blast ? 0.4 + Math.sqrt(f) * 3.6 : 0.058 + 0.073 * f);
      impact.material.color.setHex(blast ? (f < 0.22 ? 0xffd46c : f < 0.5 ? 0xff782c : 0x4c4845) : 0xffdc88);
      impact.material.opacity = 1 - f;
    }
    for (; i < effects.length; i++) effects[i].line.visible = effects[i].impact.visible = false;
  };
}
