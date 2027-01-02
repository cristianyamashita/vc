// The photos in the listing of a home: the house from the street and its living room,
// taken by the view of the game while the window is open. The world of the player does
// not change: the view draws a copy of it, seen from there, and the next picture on the
// screen is the usual one again.
import { visit, visitCameraBlocked } from './addresses.js';
import { doorOf, frontOf, property } from './estate.js';
import { floorOf, walled } from './house-plan.js';
import { seatsIn } from './places.js';
import { visitProps } from './roadside.js';
import { height, solid } from './world.js';

const { abs, atan2, cos, hypot, max, min, sin, PI } = Math;
const isHouse = (o) => ['mansion', 'beach', 'lake'].includes(o.kind);
const aim = (x, y, z, to, fov) => ({ x, y, z, yaw: atan2(to.z - z, to.x - x), pitch: atan2(to.y - y, hypot(to.x - x, to.z - z)), fov, ready: true });

// In front of the house and a little to one side, where nothing hides it
function outside(o) {
  const door = doorOf(o.id), [nx, nz] = frontOf(o), ground = height(door.x, door.z);
  const tall = o.b.h ?? 6.5, wide = o.a?.width ?? (o.b.mansion ? o.b.w : 15), tower = tall > 14;
  const to = { x: door.x, y: ground + (tower ? min(tall * 0.42, 24) : tall * 0.42), z: door.z };
  const far = tower ? min(26 + tall * 0.5, 62) : max(11, wide * 0.72 + tall * 0.5);
  const up = tower ? 5 : 2.6;
  let best;
  for (const turn of [0.5, -0.5, 0.3, -0.3, 0.75, -0.75, 0.1, -0.1])
    for (const k of [1, 0.85, 1.2, 0.7]) {
      const c = cos(turn), s = sin(turn), x = door.x + (nx * c - nz * s) * far * k, z = door.z + (nz * c + nx * s) * far * k;
      let score = abs(k - 1) * 3 + abs(abs(turn) - 0.45) * 1.5;
      if (solid(x, z, 0.6)) continue;
      const y = max(height(x, z), ground - 1) + up;
      // To the middle and to both sides of the front
      for (const side of [-0.4, 0, 0.4]) {
        const tx = door.x - nz * side * wide + nx * 1.5, tz = door.z + nx * side * wide + nz * 1.5, long = hypot(tx - x, tz - z);
        for (let d = 0; d < long; d += 1.2) {
          const u = x + ((tx - x) * d) / long, v = z + ((tz - z) * d) / long;
          if (solid(u, v, 0.1)) score += 1.5;
          if (visitProps(u, v, (q) => hypot(q.x - u, q.z - v) < (q.r || 0) + 1.6)) score += d < 8 ? 1.2 : 0.5;
          if (height(u, v) > y - 0.4) score += 3;
        }
      }
      if (!best || score < best.score) best = { score, eye: aim(x, y, z, to, tower ? 62 : 55) };
    }
  // The sun is on the side of the camera.
  return best && { eye: best.eye, floor: 'G', hour: nx < 0 || (!nx && cos(best.eye.yaw) > 0) ? 14.5 : 9.5 };
}

// The sofa or the bed, from the corner with the longest view
function inside(o) {
  const level = o.level ?? 0, room = isHouse(o) ? floorOf(o.b, 0) : visit(`I:${o.a.id}:${level}`);
  const seats = seatsIn(room).filter((q) => !q.other && !q.bath), at = seats.find((q) => q.lean && !q.pose) ?? seats[0];
  if (!at) return;
  const base = at.y ?? room.y, clear = (x, z, r = 0) => {
    const long = hypot(x - at.x, z - at.z);
    if (isHouse(o)) return !walled(o.b, 0, { x, z }, { x: at.x + (x - at.x) * 0.15, z: at.z + (z - at.z) * 0.15 });
    for (let d = 0.9; d <= long + r; d += 0.15) if (visitCameraBlocked(room, at.x + ((x - at.x) * d) / long, base + 1.8, at.z + ((z - at.z) * d) / long)) return false;
    return true;
  };
  let best;
  for (let turn = -1.1; turn <= 1.11; turn += 0.1)
    for (let far = 6; far >= 1.8; far -= 0.3) {
      const a = at.a + turn, x = at.x + cos(a) * far, z = at.z + sin(a) * far;
      // Some room around the camera as well
      if (![0, 1, 2, 3].every((i) => clear(x + 0.35 * cos((i * PI) / 2), z + 0.35 * sin((i * PI) / 2), 0.1))) continue;
      const score = far - 1.6 * abs(abs(turn) - 0.6);
      if (!best || score > best.score) best = { score, x, z };
      break;
    }
  if (!best) return;
  const { x, z } = best;
  return { eye: aim(x, base + 1.75, z, { x: at.x, y: base + 0.95, z: at.z }, 68), floor: isHouse(o) ? 'H0' : room.floor, hour: 11, y: base };
}

const spots = new Map();
export function photoSpot(id, side) {
  const key = side + id;
  if (!spots.has(key)) spots.set(key, (side === 'in' ? inside : outside)(property(id)));
  return spots.get(key);
}

// Takes what the listing asks for. The first picture of a place may lack what is still
// on the way, so there are some more, and the last one is kept.
const moments = [0, 250, 900, 2200], patience = 9000; // ms
export function photographer(city) {
  const kept = new Map();
  let job;
  return {
    get busy() { return !!job; },
    // Draws into the canvas `on` for as long as it is on the page.
    take(id, side, on, done, mine) {
      const spot = photoSpot(id, side), key = side + id + (mine ? '*' : ''); // without the sign once it is theirs
      job = null;
      if (kept.has(key)) {
        on.getContext('2d').drawImage(kept.get(key), 0, 0);
        return done?.();
      }
      if (spot) job = { key, spot, on, done, n: 0, since: undefined };
      return !!spot;
    },
    // Before the picture of the game: the screen only shows what comes last.
    shoot(view, w, p, cam, time, now) {
      if (!job) return;
      if (!job.on.isConnected) return void (job = null);
      // The browser makes the shaders of a new place on the side, see finish.js.
      if (job.waits && job.waits() < 1 && now - job.asked < patience) return;
      if (job.asked !== undefined) job.since ??= now;
      if (now - job.since < moments[job.n]) return;
      const { spot, on, key } = job, { eye } = spot;
      const me = { id: 'photo', lot: p.lot, name: '', x: eye.x, y: spot.y ?? height(eye.x, eye.z), z: eye.z, a: eye.yaw, v: 0, floor: spot.floor, online: true, clothes: p.clothes, hair: p.hair };
      const world = { ...w, hour: spot.hour, rain: 0, cloud: min(w.cloud ?? 0, 0.25), players: { photo: me }, people: [], shots: [] };
      const photo = {
        eye, empty: true,
        place(camera) {
          camera.position.set(eye.x, eye.y, eye.z);
          camera.lookAt(eye.x + cos(eye.yaw), eye.y + Math.tan(eye.pitch), eye.z + sin(eye.yaw));
        },
      };
      const arriving = job.asked === undefined;
      try {
        const waits = view(world, me, { arriving, yaw: 0, pitch: 0, fps: cam.fps, first: false, cinema: false, parking: null, motion: null, previous: null, fraction: 1, photo }, time, 0, null);
        if (arriving) return void Object.assign(job, { asked: now, waits });
      } catch (error) {
        console.error(error);
        return void (job = null);
      }
      const W = city.width, H = city.height, k = min(W / on.width, H / on.height), dw = on.width * k, dh = on.height * k;
      on.getContext('2d').drawImage(city, (W - dw) / 2, (H - dh) / 2, dw, dh, 0, 0, on.width, on.height);
      job.done?.();
      if (++job.n < moments.length) return;
      const copy = document.createElement('canvas');
      copy.width = on.width, copy.height = on.height;
      copy.getContext('2d').drawImage(on, 0, 0);
      kept.set(key, copy);
      if (kept.size > 24) kept.delete(kept.keys().next().value);
      job = null;
    },
  };
}
