// What the real estate office leaves in the streets: a sign in front of every home for
// sale today, and the marks on the asphalt of the place where the player keeps the car,
// if the main home has neither a garage nor a paved place. Only drawings, nothing here
// is in the way of anybody.
import * as T from 'three';
import { doorOf, frontOf, garage, property, showcase } from './estate.js';
import { onHomeDrive } from './home-parking.js';
import { place as onLand, plot } from './lake.js';
import { visitProps } from './roadside.js';
import { dist, height, nearby, onLocalStreet, solid } from './world.js';

const { abs, atan2, cos, hypot, sin } = Math;
const words = { en: ['FOR SALE', 'Real estate office'], pt: ['VENDE-SE', 'Imobiliária'], ja: ['売物件', '不動産屋'] };
const language = () => document.documentElement.lang.slice(0, 2);

// From the door: metres out to the street and to one side. The first one that is free,
// beside the path and in front of the flowers, else closer to the wall.
const places = [4.8, 3.6, 6.2, 2.4, 7.6, 1.3, 9, 11].flatMap((out) => [2.5, -2.5, 3.6, -3.6, 5, -5, 7, -7].map((side) => [out, side]));
export function signPlace(id, others = []) {
  const o = property(id), { mansion } = o.b;
  // Between the two gates of a mansion at the lake, outside the fence
  const door = mansion ? onLand(mansion, -1, plot.front) : doorOf(id);
  const [nx, nz] = frontOf(o), y = height(door.x, door.z);
  for (const [out, side] of places) {
    // At the lake, off the road and beside the name on the fence
    if (mansion && (out > 3 || abs(side) < 7)) continue;
    const x = door.x + nx * out - nz * side, z = door.z + nz * out + nx * side;
    if (solid(x, z, 0.6) || onHomeDrive(x, z, 0.7) || onLocalStreet(x, z, 5.4) || abs(height(x, z) - y) > 2.4 || others.some((q) => dist(q, { x, z }) < 1.7)) continue;
    // The streets of the grid
    if (abs(z) < 1700 && (abs(x - Math.round(x / 200) * 200) < 13 || abs(z - Math.round(z / 200) * 200) < 13)) continue;
    if (nearby(x, z, 1).some((q) => q.y < y + 4) || visitProps(x, z, (q) => hypot(q.x - x, q.z - z) < (q.r || 0) + 0.8)) continue;
    // It faces the street, turned a little towards the path.
    return { id, x, z, y: height(x, z), turn: atan2(nx, nz) - Math.sign(side) * 0.3 };
  }
}

function drawSign(c, [large, small]) {
  c.fillStyle = '#ffffff', c.fillRect(0, 0, 512, 384);
  c.fillStyle = '#008f7d', c.fillRect(14, 14, 484, 356);
  // A house
  c.fillStyle = '#ffffff';
  c.beginPath(), c.moveTo(256, 38), c.lineTo(340, 104), c.lineTo(318, 104), c.lineTo(318, 160), c.lineTo(194, 160), c.lineTo(194, 104), c.lineTo(172, 104), c.fill();
  c.fillStyle = '#006056', c.fillRect(238, 118, 36, 42);
  c.textAlign = 'center', c.textBaseline = 'middle', c.fillStyle = '#ffffff';
  c.font = '900 92px system-ui, sans-serif', c.fillText(large, 256, 225, 450);
  c.fillStyle = '#006056', c.fillRect(14, 292, 484, 78);
  c.fillStyle = '#ffffff', c.font = '600 46px system-ui, sans-serif', c.fillText(small, 256, 332, 440);
}
function drawBay(c) {
  c.clearRect(0, 0, 512, 256);
  c.strokeStyle = '#f7f5ea', c.lineWidth = 13, c.strokeRect(10, 10, 492, 236);
  // The house again, as seen from behind the car
  c.save(), c.translate(256, 128), c.rotate(Math.PI / 2), c.fillStyle = '#f7f5ea';
  c.beginPath(), c.moveTo(0, -62), c.lineTo(66, -6), c.lineTo(46, -6), c.lineTo(46, 52), c.lineTo(14, 52), c.lineTo(14, 14), c.lineTo(-14, 14), c.lineTo(-14, 52), c.lineTo(-46, 52), c.lineTo(-46, -6), c.lineTo(-66, -6), c.fill();
  c.restore();
}
function picture(w, h) {
  const c = document.createElement('canvas');
  c.width = w, c.height = h;
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace, map.anisotropy = 8;
  return map;
}

const most = 32, bay = { long: 5.4, wide: 2.5, m: 6, n: 3 };
export function estateSigns(scene) {
  const map = picture(512, 384), root = new T.Group(), paint = new T.MeshStandardMaterial({ color: 0xf4f1e6, roughness: 0.6 });
  const face = new T.MeshStandardMaterial({ map, roughness: 0.55 });
  // A post with an arm, and the board that hangs from it. The board is `y` 0 at the ground.
  const box = (w, h, d, x, y) => new T.BoxGeometry(w, h, d).translate(x, y, 0);
  const parts = [
    [box(0.1, 2.1, 0.1, -0.66, 1.05), paint], [box(1.36, 0.08, 0.08, -0.02, 1.98), paint], [box(0.16, 0.06, 0.16, -0.66, 2.12), paint],
    ...[-0.36, 0.42].map((x) => [box(0.02, 0.14, 0.02, x, 1.88), paint]),
    [box(1.06, 0.8, 0.04, 0.03, 1.42), [paint, paint, paint, paint, face, face]],
  ].map(([geometry, material]) => {
    const mesh = new T.InstancedMesh(geometry, material, most);
    mesh.count = 0, mesh.castShadow = true, mesh.frustumCulled = false;
    root.add(mesh);
    return mesh;
  });
  scene.add(root);
  const spot = new T.Object3D();
  let shown, spoken, list = [];
  function place(w) {
    const homes = showcase(w), key = homes.map((o) => o.id).join();
    if (key === shown) return;
    shown = key;
    list = [];
    for (const { id } of homes) {
      const at = signPlace(id, list);
      if (at) list.push(at);
    }
    list.length = Math.min(list.length, most);
    list.forEach(({ x, y, z, turn }, i) => {
      spot.position.set(x, y, z), spot.rotation.y = turn, spot.updateMatrix();
      for (const mesh of parts) mesh.setMatrixAt(i, spot.matrix);
    });
    for (const mesh of parts) mesh.count = list.length, mesh.instanceMatrix.needsUpdate = true;
  }

  // ------------------------------------------------------------ The place of the car
  const mark = picture(512, 256), points = [], uv = [], index = [];
  drawBay(mark.image.getContext('2d')), (mark.needsUpdate = true);
  for (let j = 0; j <= bay.n; j++) for (let i = 0; i <= bay.m; i++) points.push(0, 0, 0), uv.push(i / bay.m, j / bay.n);
  for (let j = 0; j < bay.n; j++) for (let i = 0; i < bay.m; i++) {
    const k = j * (bay.m + 1) + i;
    index.push(k, k + 1, k + bay.m + 1, k + 1, k + bay.m + 2, k + bay.m + 1);
  }
  const sheet = new T.BufferGeometry();
  sheet.setAttribute('position', new T.Float32BufferAttribute(points, 3)), sheet.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)), sheet.setIndex(index);
  const lines = new T.Mesh(sheet, new T.MeshStandardMaterial({ map: mark, transparent: true, roughness: 0.85, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  lines.visible = false, lines.receiveShadow = true;
  scene.add(lines);
  let marked;
  function markBay(p) {
    const g = garage(p), key = g.stall === 'kerb' && g.x + ':' + g.z;
    if (key === marked) return;
    marked = key;
    lines.visible = !!key;
    if (!key) return;
    const at = sheet.attributes.position, c = cos(g.a), s = sin(g.a);
    for (let j = 0, k = 0; j <= bay.n; j++) for (let i = 0; i <= bay.m; i++, k++) {
      const u = (i / bay.m - 0.5) * bay.long, v = (0.5 - j / bay.n) * bay.wide, x = g.x + u * c - v * s, z = g.z + u * s + v * c;
      at.setXYZ(k, x, height(x, z) + 0.06, z);
    }
    at.needsUpdate = true;
    sheet.computeVertexNormals(), sheet.computeBoundingSphere();
  }
  return {
    get list() { return list; },
    update(w, p) {
      if (!w.estate) return void (root.visible = lines.visible = false);
      if (spoken !== language()) {
        spoken = language();
        drawSign(map.image.getContext('2d'), words[spoken] ?? words.en);
        map.needsUpdate = true;
      }
      root.visible = true;
      place(w), markBay(p);
    },
  };
}
