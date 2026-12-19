import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flightBlocked } from './world.js';

// +X is the nose. Batch the fixed hardware by finish, leaving only
// the propellers and the stabilised camera free to move.
export function quadcopter(scene) {
  const body = new T.Group();
  const shell = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.17 });
  const lights = new T.MeshBasicMaterial({ vertexColors: true });
  const dark = 0x202c39,
    silver = 0xb4c5ca,
    white = 0xfff9ec,
    black = 0x0c131c;
  function assemble(parent, build) {
    const batches = new Map();
    function part(geo, color, x, y, z, material = shell) {
      const g = geo.index ? geo.toNonIndexed() : geo;
      g.translate(x, y, z);
      const n = g.attributes.position.count;
      const rgb = new Float32Array(n * 3),
        tint = new T.Color(color);
      if (material === lights) tint.multiplyScalar(2.2);
      for (let i = 0; i < n; i++) tint.toArray(rgb, 3 * i);
      g.setAttribute('color', new T.BufferAttribute(rgb, 3));
      if (!batches.has(material)) batches.set(material, []);
      batches.get(material).push(g);
    }
    const box = (color, x, y, z, w, h, d, r = 0, angle = 0, m) =>
      part(
        (r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d)).rotateY(angle),
        color,
        x,
        y,
        z,
        m,
      );
    const drum = (color, x, y, z, r, h, m) => part(new T.CylinderGeometry(r, r, h, 24), color, x, y, z, m);
    build(box, drum, part);
    for (const [m, geos] of batches) {
      const mesh = new T.Mesh(mergeGeometries(geos), m);
      mesh.castShadow = mesh.receiveShadow = m === shell;
      parent.add(mesh);
    }
  }
  const rotors = [];
  const blur = new T.MeshBasicMaterial({
    color: 0xe5f4ff,
    opacity: 0.14,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const blade = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const disc = new T.CircleGeometry(0.189, 48).rotateX(-Math.PI / 2);
  const propeller = new T.Group();
  assemble(propeller, (box) => {
    for (const side of [-1, 1]) {
      box(0x263547, side * 0.097, 0, 0, 0.155, 0.005, 0.028, 0, 0, blade);
      box(0xffac35, side * 0.18, 0, 0, 0.016, 0.005, 0.028, 0, 0, blade);
    }
  });
  assemble(body, (box, drum) => {
    box(dark, 0, -0.016, 0, 0.417, 0.132, 0.25, 0.031);
    box(white, 0, 0.06, 0, 0.412, 0.085, 0.248, 0.026);
    box(silver, -0.028, 0.103, 0, 0.264, 0.012, 0.199, 0.006);
    box(black, -0.107, 0.111, 0, 0.054, 0.006, 0.102, 0.003);
    for (let i = -1.5; i <= 1.5; i++)
      box(0x1ef1af, -0.107, 0.115, i * 0.021, 0.025, 0.003, 0.011, 0, 0, lights);
    box(0x64737b, -0.208, -0.017, 0, 0.012, 0.076, 0.183, 0.005);
    for (let i = -4; i <= 4; i++) box(black, -0.215, -0.017, i * 0.018, 0.004, 0.048, 0.01);
    for (const side of [-1, 1]) {
      box(dark, 0, -0.124, side * 0.096, 0.31, 0.019, 0.022, 0.008);
      box(0x10ae97, 0.117, 0.064, side * 0.124, 0.047, 0.046, 0.003);
      for (const end of [-1, 1]) {
        const x = end * 0.264,
          z = side * 0.319;
        box(dark, x * 0.57, 0, z * 0.57, 0.372, 0.042, 0.064, 0.01, -Math.atan2(z, x));
        box(dark, 0.106 * end, -0.093, side * 0.096, 0.023, 0.063, 0.019, 0.004);
        drum(white, x, 0, z, 0.052, 0.118);
        drum(end > 0 ? 0xff3027 : 0x13f9b2, x, -0.04, z, 0.053, 0.021, lights);
        drum(silver, x, -0.06, z, 0.047, 0.009);
        drum(dark, x, 0.07, z, 0.039, 0.028);
        drum(black, x, 0.092, z, 0.019, 0.022);
        const hub = propeller.clone();
        hub.position.set(x, 0.085, z);
        hub.add(new T.Mesh(disc, blur));
        body.add(hub);
        rotors.push({ hub, sign: side * end });
      }
    }
  });
  const lens = new T.Group();
  lens.position.set(0.148, -0.099, 0);
  assemble(lens, (box, drum, part) => {
    box(dark, 0, 0, 0, 0.087, 0.087, 0.104, 0.015);
    for (const [color, x, r] of [
      [silver, 0.043, 0.038],
      [black, 0.051, 0.034],
      [0x23516e, 0.055, 0.024],
    ])
      part(new T.CylinderGeometry(r, r, 0.008, 24).rotateZ(Math.PI / 2), color, x, 0, 0);
  });
  body.add(lens);
  scene.add(body);
  return {
    body,
    update(q, t, flight, camera) {
      const a = q.a,
        pitch = flight.pitch;
      const dx = Math.cos(a) * Math.cos(pitch),
        dy = Math.sin(pitch),
        dz = Math.sin(a) * Math.cos(pitch);
      body.position.set(q.x, q.y + 0.014 * Math.sin(t * 3.5), q.z);
      body.rotation.set(q.lean || 0, -a, q.pitch || 0, 'YZX');
      lens.rotation.z = pitch - (q.pitch || 0);
      for (const { hub, sign } of rotors) hub.rotation.y = sign * (0.68 + t * 47);
      // Keep both the horizon and lens stable while the aircraft banks.
      // Shorten the boom at walls and under bridges, before clipping.
      let distance = 0;
      if (!flight.first) {
        const desired = 2.85 * Math.max(1, 1.05 / camera.aspect);
        for (let i = 1; i <= 12; i++) {
          const r = (desired * i) / 12;
          if (flightBlocked(q.x - r * dx, q.y - r * dy, q.z - r * dz, 0.16)) break;
          distance = r;
        }
      }
      body.visible = distance > 0.86;
      if (!body.visible) distance = 0;
      camera.position.set(q.x - dx * distance, q.y - dy * distance, q.z - dz * distance);
      camera.lookAt(q.x + dx, q.y + dy, q.z + dz);
      if (body.visible) camera.rotateX(0.076);
    },
  };
}
