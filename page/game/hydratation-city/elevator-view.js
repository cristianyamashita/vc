import * as T from 'three';
import { cabin } from './addresses.js';
import { elevatorRide, rideState, waiting } from './elevators.js';

// Height of the doorway and of the ceiling inside.
const door = 2.16, ceiling = 2.56;

// The back wall of a floor with the doorway cut out of it.
export function backWall(part, color, W, D, lift, top = 3.1) {
  const L = W / 2 + 0.2, z = -D - 0.1;
  if (!lift) return part(color, 0, top / 2, z, 2 * L, top, 0.2);
  const from = lift.x - lift.door / 2, to = lift.x + lift.door / 2;
  part(color, (from - L) / 2, top / 2, z, from + L, top, 0.2);
  part(color, (to + L) / 2, top / 2, z, L - to, top, 0.2);
  part(color, lift.x, (door + top) / 2, z, lift.door, top - door, 0.2);
}

// What does not move: the frame around the doors and the cabin behind them.
// The cabin has its own even light, the lamps of the room do not reach it.
export function cabinParts({ a, level, lift }, part, glow, accent) {
  const { x, z, half } = lift, w = lift.door / 2, steel = 0x7f8a90, dark = 0x262d33;
  for (const s of [-1, 1]) part(steel, x + s * (w + 0.05), door / 2, z - 0.06, 0.12, door, 0.32);
  part(steel, x, door + 0.06, z - 0.06, lift.door + 0.22, 0.12, 0.32);
  part(dark, x, door + 0.34, z + 0.03, 0.74, 0.32, 0.1);
  part(0x8f989c, x, 0.012, z - 0.1, lift.door, 0.024, 0.34);
  // Call buttons on the frame, towards the stairs
  part(dark, x - w - 0.05, 1.16, z + 0.11, 0.085, 0.3, 0.03);
  if (level < a.levels - 1) glow(0xffd27a, x - w - 0.05, 1.225, z + 0.13, 0.05, 0.05, 0.015);
  if (level) glow(0xffd27a, x - w - 0.05, 1.1, z + 0.13, 0.05, 0.05, 0.015);

  const front = z - cabin.wall, back = z - cabin.deep, middle = (front + back) / 2, deep = front - back;
  glow(0x6d5a48, x, -0.02, middle, 2 * half, 0.05, deep);
  glow(0x4c3e33, x, 0.008, middle, 2 * half - 0.3, 0.01, deep - 0.3);
  glow(0xe9e6da, x, ceiling + 0.03, middle, 2 * half, 0.06, deep);
  glow(0xfffdf2, x, ceiling - 0.006, middle, 1.1 * half, 0.02, deep * 0.6);
  // Brushed panels, darker towards the floor, with a mirror at the back.
  const rows = [[0, 0.1, 0x3a3f43], [0.1, 0.5, 0x8d9290], [0.5, 0.96, 0x9ea3a0], [0.96, 1.6, 0xafb3ae], [1.6, ceiling, 0xbdc0ba]];
  for (const [low, high, tone] of rows) {
    const shade = (k) => new T.Color(tone).multiplyScalar(k).getHex(), h = high - low, y = (low + high) / 2;
    glow(shade(1), x, y, back - 0.02, 2 * half, h, 0.04);
    for (const s of [-1, 1]) {
      glow(shade(0.9), x + s * (half + 0.02), y, middle, 0.04, h, deep);
      glow(shade(0.82), x + s * (half + w) / 2, y, front + 0.01, half - w, h, 0.03);
    }
  }
  glow(0xa3a7a2, x, (door + ceiling) / 2, front + 0.01, lift.door, ceiling - door, 0.03);
  glow(0xd6e2e3, x, 1.62, back + 0.008, 1.5 * half, 1.1, 0.02);
  for (const s of [-1, 1]) glow(0x7d827f, x + s * half * 0.78, 1.3, back + 0.012, 0.018, 2.4, 0.03);
  glow(0xc19552, x, 0.92, back + 0.07, 2 * half - 0.2, 0.05, 0.04);
  for (const s of [-1, 1]) glow(0xa9803f, x + s * (half - 0.07), 0.92, middle - 0.16, 0.04, 0.05, deep - 0.5);
  glow(dark, x + 0.36, door + 0.2, front - 0.01, 0.56, 0.27, 0.03);
  // One button for every floor of the building, and the one for this floor is lit.
  const columns = a.levels > 28 ? 4 : a.levels > 14 ? 3 : 2, lines = Math.ceil(a.levels / columns), step = Math.min(0.075, 1 / lines);
  const u = x + half - 0.012, v = front - 0.34;
  glow(0x30383d, u, 1.34, v, 0.02, lines * step + 0.12, columns * 0.075 + 0.07);
  for (let i = 0; i < a.levels; i++)
    glow(i === level ? 0xffb52e : 0xe8ebe4, u - 0.014, 1.34 + (Math.floor(i / columns) - (lines - 1) / 2) * step, v - ((i % columns) - (columns - 1) / 2) * 0.075, 0.016, step * 0.62, 0.046);
  part(accent, x, 0.02, z + 0.62, lift.door, 0.03, 0.9);
}

// The two leaves and the display of one drawn floor.
export function cabinDoors(leaf) {
  const group = new T.Group(), canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 64;
  const map = new T.CanvasTexture(canvas), face = new T.MeshBasicMaterial({ map });
  map.colorSpace = T.SRGBColorSpace;
  const box = new T.BoxGeometry(), plane = new T.PlaneGeometry();
  const leaves = [-1, 1].map((side) => {
    const m = new T.Mesh(box, leaf);
    m.userData.side = side;
    group.add(m);
    return m;
  });
  const outside = new T.Mesh(plane, face), inside = new T.Mesh(plane, face);
  inside.rotation.y = Math.PI;
  group.add(outside, inside);
  let open = 0, shown = '';
  return {
    group,
    update(room, w, tick, delta) {
      const { lift, a, level } = room;
      group.visible = !!lift;
      if (!lift) return;
      const people = Object.values(w.players).filter((q) => q.online !== false);
      const ride = people.map((q) => elevatorRide(w, q)).find((r) => r?.id === a.id && (level === r.from || level === r.to) && tick >= r.at);
      const state = ride && rideState(ride, tick);
      const arriving = state && level === ride.to && tick - ride.at > 25;
      if (state && (level === ride.from ? !arriving && tick - ride.at < 25 : arriving)) open = state.doors;
      else {
        const wanted = +(!state && !!w.elevators && waiting(w, room, people));
        open += (wanted - open) * (1 - Math.exp(-delta * 5));
      }
      const wide = lift.door / 2;
      for (const m of leaves) {
        const { side } = m.userData;
        m.position.set(lift.x + side * wide * (0.5 + 0.97 * open), door / 2, lift.z - 0.13);
        m.scale.set(wide - 0.001, door, 0.05);
      }
      outside.position.set(lift.x, door + 0.34, lift.z + 0.082);
      outside.scale.set(0.66, 0.264, 1);
      // To the left of the way out, clear of the buttons at the top of the screen
      inside.position.set(lift.x + 0.36, door + 0.2, lift.z - cabin.wall - 0.03);
      inside.scale.set(0.52, 0.208, 1);
      const floor = state ? state.floor : level, way = state?.way ?? 0;
      const text = (way > 0 ? '▲ ' : way < 0 ? '▼ ' : '') + (floor + 1);
      if (text === shown) return;
      shown = text;
      const c = canvas.getContext('2d');
      c.fillStyle = '#14181b';
      c.fillRect(0, 0, 160, 64);
      c.fillStyle = '#ffb743';
      c.font = 'bold 50px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, 80, 35, 150);
      map.needsUpdate = true;
    },
  };
}
