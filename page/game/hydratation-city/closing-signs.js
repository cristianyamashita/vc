// The sign of every place that closes at night: one at the entrance and one on the
// counter, with the hours. They are only there while the place is closed, and they are
// drawings: nobody walks into them.
import * as T from 'three';
import { pavilion, usedLots, yardSize } from './car-lots.js';
import { agencyCounter, agencyShop, bankCounter, bankShop, dealer, dealerOpen, openingHours } from './world.js';

const { PI, abs, max } = Math;
const [from, to] = openingHours;
const words = {
  en: ['CLOSED', `Open from ${from}:00 to ${to}:00`],
  pt: ['FECHADO', `Aberto das ${from}h às ${to}h`],
  ja: ['閉店中', `営業時間 ${from}:00～${to}:00`],
};
const language = () => document.documentElement.lang.slice(0, 2);

// `y` is the middle of the board and `w` its width. `hang` is the height of what it
// hangs from; the others stand on a counter, beside whoever walks up to the middle of
// it, or are fixed to a post.
const shape = 0.6;
export const closingSigns = [
  // Above the heads of those who walk in
  { place: 'agency', x: agencyShop.x, y: 2.95, z: agencyShop.z - agencyShop.d / 2 - 0.02, w: 1.9, turn: PI, hang: 4.79 },
  { place: 'agency', x: agencyCounter.x - 0.93, y: 1.43, z: agencyCounter.z - 0.3, w: 0.9, turn: PI },
  { place: 'bankOffice', x: bankShop.x, y: 2.95, z: bankShop.z + bankShop.d / 2 + 0.02, w: 1.9, turn: 0, hang: 4.79 },
  { place: 'bankOffice', x: bankCounter.x + 0.93, y: 1.43, z: bankCounter.z + 0.3, w: 0.9, turn: 0 },
  { place: 'dealer', x: dealer.x, y: 3.05, z: 23.98, w: 2.3, turn: PI, hang: 4.79 },
  { place: 'dealer', x: dealer.x - 1.2, y: 1.53, z: 41.7, w: 1.1, turn: PI },
  ...usedLots.flatMap((l) => {
    const turn = l.toStreet > 0 ? 0 : PI, v = 4.4 - yardSize.d / 2 + pavilion.d / 4;
    return [
      // On the post of the gate to the right of whoever arrives, and on the counter of the office
      { place: l.id, ...l.at(-l.post - 0.35, yardSize.d / 2 - 0.22), y: l.y + 1.9, w: 1.7, turn },
      { place: l.id, ...l.at(-1.1, v + 0.2), y: l.y + 1.4, w: 0.9, turn },
    ];
  }),
];

function draw(c, [large, small]) {
  c.fillStyle = '#ffffff', c.fillRect(0, 0, 800, 480);
  c.fillStyle = '#b3261e', c.fillRect(16, 16, 768, 290);
  c.textAlign = 'center', c.textBaseline = 'middle';
  c.fillStyle = '#ffffff', c.font = '900 170px system-ui, sans-serif', c.fillText(large, 400, 170, 710);
  c.fillStyle = '#1d2b30', c.font = '800 78px system-ui, sans-serif', c.fillText(small, 400, 392, 730);
}

export function closingSignsView(scene) {
  const canvas = document.createElement('canvas');
  canvas.width = 800, canvas.height = 480;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace, map.anisotropy = 8;
  // Lit from within, to be read at night
  const face = new T.MeshBasicMaterial({ map }), frame = new T.MeshStandardMaterial({ color: 0x24383a, roughness: 0.6 });
  const board = new T.BoxGeometry(1, shape, 0.04), cube = new T.BoxGeometry(1, 1, 1);
  const signs = closingSigns.map((s) => {
    const root = new T.Group();
    root.position.set(s.x, s.y, s.z), root.rotation.y = s.turn, root.visible = false;
    const plate = new T.Mesh(board, [frame, frame, frame, frame, face, face]);
    plate.scale.set(s.w, s.w, 1);
    root.add(plate);
    if (s.hang) {
      const long = s.hang - s.y - (s.w * shape) / 2;
      for (const k of [-1, 1]) {
        const rod = new T.Mesh(cube, frame);
        rod.scale.set(0.025, long, 0.025), rod.position.set(k * s.w * 0.4, s.hang - s.y - long / 2, 0);
        root.add(rod);
      }
    }
    scene.add(root);
    return { s, root };
  });
  let spoken;
  return {
    update(w, q, reach) {
      const closed = !dealerOpen(w.hour);
      if (closed && spoken !== language()) {
        spoken = language();
        draw(canvas.getContext('2d'), words[spoken] ?? words.en);
        map.needsUpdate = true;
      }
      for (const { s, root } of signs) root.visible = closed && max(abs(q.x - s.x), abs(q.z - s.z)) < Math.min(reach, 260);
    },
  };
}
