// The cameras of a replay. The view places its usual camera first and then
// hands it over, as in photo mode. `inside` is that usual camera itself.
import { freeCamera, zoomOf } from './photo.js';

const { abs, atan2, cos, exp, hypot, max, min, sin, tan, PI } = Math;
const clamp = (x, a, b) => max(a, min(b, x));
const wrap = (a) => atan2(sin(a), cos(a));
export const angles = ['behind', 'inside', 'front', 'side', 'above', 'street', 'around', 'free'];
const far = 90; // metres between a free camera and the player

// Turn from the heading of the player, angle above the ground, how far away.
const presets = {
  behind: [0, -0.2, 1], front: [PI, -0.12, 0.95], side: [-PI / 2, -0.09, 1], above: [0, -1.25, 5], around: [0, -0.2, 1.25],
};

export function replayCamera() {
  const eye = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fov: 63, ready: false };
  const free = freeCamera({ far, fast: 9 });
  let angle = 'behind', turn = 0, tilt = 0, zoom = 1, heading = 0, spin = 0, cut = true, shot = null, side = 1;

  const face = (at) => {
    const dx = at.x - eye.x, dy = at.y - eye.y, dz = at.z - eye.z;
    eye.yaw = atan2(dz, dx);
    eye.pitch = clamp(atan2(dy, hypot(dx, dz)), -1.5, 1.5);
  };
  const seen = (a, b, open) => {
    const d = hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    for (let r = 0; r < d - 1; r += 0.6) {
      const k = r / d;
      if (!open(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k)) return false;
    }
    return true;
  };

  // As far as the walls and the ground allow.
  function boom(at, open) {
    const [, down, times] = presets[angle] ?? presets.behind;
    const yaw = heading + (presets[angle]?.[0] ?? 0) + turn + (angle === 'around' ? spin : 0);
    const pitch = clamp(down + tilt, -1.5, 0.3), wanted = lens.size * times * zoom;
    const dx = -cos(yaw) * cos(pitch), dy = -sin(pitch), dz = -sin(yaw) * cos(pitch);
    let back = 0.3;
    const step = max(0.2, wanted / 60);
    while (back < wanted && open(at.x + dx * (back + step), at.y + dy * (back + step), at.z + dz * (back + step))) back += step;
    back = min(back, wanted);
    Object.assign(eye, { x: at.x + dx * back, y: at.y + dy * back, z: at.z + dz * back, fov: 63 });
    face(at);
  }

  // Stands beside the road ahead, as on television, and lets the player go by.
  // The recording knows where that will be.
  function stand(at, open) {
    side = -side;
    for (const [seconds, across, up] of [[1.5, 6, 1.5], [1.5, -6, 1.5], [1, 5, 2.6], [1, -5, 2.6], [0.5, 8, 4], [0.5, -8, 4], [0, 9, 3], [0, -9, 3], [0, 6, 7], [0, -6, 7]]) {
      const there = lens.ahead?.(seconds) ?? { ...at, a: heading };
      const away = across * side * max(1, lens.size / 8);
      const spot = { x: there.x - sin(there.a) * away, y: (there.y ?? at.y - 1) + up, z: there.z + cos(there.a) * away };
      const d = hypot(spot.x - at.x, spot.z - at.z);
      if (d > 3 && d < 70 && open(spot.x, spot.y, spot.z) && seen(spot, at, open)) return { ...spot, age: 0, hidden: 0, d };
    }
    return null;
  }
  function street(q, at, open, delta) {
    if (shot) {
      const d = hypot(shot.x - at.x, shot.z - at.z);
      shot.age += delta;
      shot.hidden = seen(shot, at, open) ? 0 : shot.hidden + delta;
      const still = abs(q.v || 0) < 1.5;
      if (cut || d > 80 || (d > 38 && d > shot.d && shot.age > 1.5) || shot.hidden > 0.4 || (shot.age > 9 && !still) || shot.age > 25) shot = null;
      else shot.d = d;
    }
    const fresh = !shot && delta >= 0 && (shot = stand(at, open));
    if (!shot) return boom(at, open);
    Object.assign(eye, { x: shot.x, y: shot.y, z: shot.z });
    face(at);
    const d = hypot(eye.x - at.x, eye.y - at.y, eye.z - at.z);
    const fov = clamp((360 / PI) * Math.atan((lens.size * 0.42) / d), 12, 63) * zoom;
    eye.fov = fresh ? fov : eye.fov + (fov - eye.fov) * (1 - exp(-delta * 4));
  }

  const lens = {
    size: 7.5, // the usual distance, larger for a truck than for a person
    span: 90, // walls this far away matter
    delta: 0, // recorded time in this frame
    still: 0, // real time in this frame
    input: {}, ahead: null, follow: false, pixels: 0,
    get eye() {
      return angle === 'free' ? free.eye : eye;
    },
    get angle() {
      return angle;
    },
    set angle(next) {
      if (next === 'free' && angle !== 'free') Object.assign(free.eye, eye);
      if (angle === 'free') Object.assign(eye, free.eye);
      if (next !== angle) {
        turn = tilt = spin = 0;
        zoom = 1;
        lens.follow = false;
      }
      angle = next;
      cut = true;
    },
    // Another moment: nothing may glide from the old place to the new one.
    jump() {
      cut = true;
    },
    look(dx, dy) {
      lens.follow = false;
      if (angle === 'free') return free.look(dx, dy);
      turn += dx * 0.005;
      tilt = clamp(tilt - dy * 0.004, -1.5, 1.5);
    },
    zoomBy(amount) {
      if (angle === 'free') free.zoom(zoomOf(free.eye.fov) + amount);
      else zoom = clamp(zoom * exp(-amount * 0.02), 0.5, angle === 'above' ? 1.7 : angle === 'street' ? 1.5 : 4);
    },
    face() {
      lens.follow = !lens.follow;
    },
    place(camera, direction, q, open) {
      const at = { x: q.x, y: q.y + (lens.size < 5 ? 1.15 : 1), z: q.z };
      const aim = (q.wreck?.q ? q.wreck.heading : null) ?? q.a - (q.slip || 0);
      heading = cut || !eye.ready ? aim : heading + wrap(aim - heading) * (1 - exp(-abs(lens.delta) * 7));
      spin += lens.still * 0.28;
      if (angle === 'free') {
        // Goes along when the player gets too far away.
        const e = free.eye, d = hypot(e.x - at.x, e.y - at.y, e.z - at.z), extra = d > far ? 1 - far / d : 0;
        if (cut && d > far * 1.5) Object.assign(e, { x: at.x - cos(heading) * 9, y: at.y + 3, z: at.z - sin(heading) * 9 });
        else if (extra) for (const k of ['x', 'y', 'z']) e[k] += (at[k] - e[k]) * extra;
        free.input = lens.input;
        free.delta = lens.still;
        free.place(camera, direction, q, open);
        if (lens.follow || (cut && d > far * 1.5)) {
          free.face();
          camera.lookAt(e.x + cos(e.yaw), e.y + tan(e.pitch), e.z + sin(e.yaw));
        }
      } else {
        if (angle === 'street') street(q, at, open, lens.delta ? lens.still : 0);
        else boom(at, open);
        eye.ready = true;
        camera.position.set(eye.x, eye.y, eye.z);
        camera.lookAt(eye.x + cos(eye.yaw), eye.y + tan(eye.pitch), eye.z + sin(eye.yaw));
      }
      cut = false;
    },
  };
  return lens;
}
