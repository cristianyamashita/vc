// The first picture after the hospital or the police station: the player faces
// the street with the building behind, and the camera looks at them. It goes
// around to their back when they start to move. No Three.js here.
const { abs, atan2, cos, hypot, max, sin } = Math;
const fresh = 150, // ticks. An older exit is no news after a reload.
  around = 1.1; // seconds that the camera needs to go to the back

const freedAt = (p) =>
  max(p.dischargedAt ?? -Infinity, p.arrest?.exitUntil && !p.arrest.stage ? p.arrest.at : -Infinity);

// `busy`: something else needs the usual camera, such as a vehicle or a weapon.
// `out` keeps `front`, from 1 (their face) to 0 (their back).
export function wayOut(out, w, p, busy, delta) {
  const at = freedAt(p);
  out.front ??= 0;
  // Another room can have a younger clock.
  if (out.at > w.tick) out.at = undefined;
  if (at > (out.at ?? -Infinity)) {
    out.at = at;
    out.waiting = w.tick - at < fresh;
    out.front = +out.waiting;
    delete out.spot;
  }
  if (out.waiting) {
    // They leave the police station by themselves first.
    if (p.arrest?.exitUntil > w.tick || !out.spot) out.spot = { x: p.x, z: p.z, a: p.a };
    const { x, z, a } = out.spot;
    if (busy || hypot(p.x - x, p.z - z) > 0.06 || abs(atan2(sin(p.a - a), cos(p.a - a))) > 0.02) out.waiting = false;
  } else if (out.front) out.front = busy ? 0 : max(0, out.front - delta / around);
  return out;
}
