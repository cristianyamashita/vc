import * as T from 'three';
import { terrain, solid } from './geography.js';

// Two tapered trusses. Each one uses one instanced draw for all structural
// members and a second for the aircraft warning lights, even at close range.
export function tokyoLandmarks(scene, items, tower, skytree) {
  const white = 0xf2f1eb,
    red = 0xec4017,
    steel = 0xcdd6de,
    glass = 0x2e536b;
  const tube = new T.CylinderGeometry(1, 1, 1, 10);
  const meshMat = new T.MeshStandardMaterial({ metalness: 0.17, roughness: 0.46 });
  const beaconMat = new T.MeshBasicMaterial({ color: 0xff2920 });
  const up = new T.Vector3(0, 1, 0);
  function structure(site, tree) {
    const base = terrain(site.x, site.z);
    const group = new T.Group();
    group.position.set(site.x, base, site.z);
    const parts = [],
      beacons = [];
    function beam(a, b, r, color) {
      const length = a.distanceTo(b);
      const q = new T.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize());
      const mat = new T.Matrix4().compose(a.clone().lerp(b, 0.5), q, new T.Vector3(r, length, r));
      (color === undefined ? beacons : parts).push({ mat, color });
    }
    function ring(y, h, r, color, lights = false) {
      beam(new T.Vector3(0, y, 0), new T.Vector3(0, y + h, 0), r, color);
      solid(site.x, site.z, base + y + h, 1.9 * r, 1.9 * r, 0, base + y);
      if (lights)
        for (let i = 0; i < 6; i++) {
          const a = new T.Vector3(r * Math.cos((i * Math.PI) / 3), y + h, r * Math.sin((i * Math.PI) / 3));
          beam(a, a.clone().addScaledVector(up, 2.7), 1.5);
        }
    }
    const count = tree ? 12 : 4;
    const levels = tree
      ? [
          [0, 46],
          [78, 34],
          [185, 24],
          [303, 17],
          [356, 15],
          [445, 11],
          [495, 9],
        ]
      : [
          [0, 67],
          [28, 49],
          [60, 34],
          [98, 22],
          [145, 15],
          [201, 10],
          [249, 6],
        ];
    const paint = (y) => (tree ? white : y < 55 || Math.floor((y - 55) / 32) % 2 === 1 ? red : white);
    for (let j = 1; j < levels.length; j++) {
      const [low, lower] = levels[j - 1],
        [high, upper] = levels[j];
      const n = Math.ceil((high - low) / (tree ? 21 : 14));
      const point = (i, t) => {
        const a = (2 * Math.PI * i) / count + Math.PI / 4;
        const r = lower + (upper - lower) * t;
        return new T.Vector3(Math.sin(a) * r, low + (high - low) * t, Math.cos(a) * r);
      };
      for (let row = 0; row < n; row++) {
        const y = low + (row * (high - low)) / n;
        const color = paint(y);
        for (let i = 0; i < count; i++) {
          const a = point(i, row / n),
            b = point(i + 1, row / n);
          const c = point(i, (row + 1) / n),
            d = point(i + 1, (row + 1) / n);
          beam(a, c, tree ? 1.15 : 1.7, color);
          beam(a, b, 0.83, color);
          beam(a, d, tree ? 0.65 : 1.02, color);
          beam(b, c, tree ? 0.65 : 1.02, color);
        }
        solid(
          site.x,
          site.z,
          base + low + ((row + 1) * (high - low)) / n,
          (lower + ((upper - lower) * row) / n) * 1.6,
          (lower + ((upper - lower) * row) / n) * 1.6,
          0,
          base + y,
        );
      }
    }
    if (tree) {
      ring(0, 490, 7, steel);
      for (let j = 0; j < 8; j++) ring(321 + j * 4, 4, 19 + j * 1.74, j % 2 ? glass : white, j === 7);
      ring(353, 5, 32, white, true);
      ring(438, 14, 20, glass);
      ring(452, 4, 21, white, true);
      ring(490, 45, 8, steel);
      ring(535, 67, 5, white, true);
      ring(602, 32, 2.7, white, true);
    } else {
      ring(0, 145, 5, red);
      ring(0, 20, 33, white);
      ring(136, 5, 21, white);
      ring(141, 9, 22, glass);
      ring(150, 4, 23, white, true);
      ring(242, 10, 12, glass);
      ring(252, 4, 13, white, true);
      for (let i = 0; i < 7; i++) ring(256 + i * 11, 11, 4.4 - 0.43 * i, i % 2 ? white : red, i === 6);
    }
    for (const list of [parts, beacons]) {
      const mesh = new T.InstancedMesh(tube, list === parts ? meshMat : beaconMat, list.length);
      list.forEach(({ mat, color }, i) => {
        mesh.setMatrixAt(i, mat);
        if (color !== undefined) mesh.setColorAt(i, new T.Color(color));
      });
      mesh.castShadow = list === parts;
      group.add(mesh);
    }
    scene.add(group);
    items.push({ obj: group, x: site.x, z: site.z, d: 27000 });
  }
  structure(tower, false);
  structure(skytree, true);
}
