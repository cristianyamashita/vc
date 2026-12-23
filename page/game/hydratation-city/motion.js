import { dist, mix, clamp } from './world.js';

// The axle model already includes the rolling angle in slip.
export function travelHeading(q) {
  if (q.bounce !== undefined) return q.bounce;
  const steer = q.type === 'bike' || q.axleMotion ? 0 : Math.atan(Math.tan(q.steer || 0) * 0.5);
  return q.a + steer - (q.slip || 0);
}

// Between two states of a vehicle that is rolling over. Neighbouring steps are
// close, so a straight line between the orientations is enough.
export function blend(a, b, t) {
  const near = a.q[0] * b.q[0] + a.q[1] * b.q[1] + a.q[2] * b.q[2] + a.q[3] * b.q[3] < 0 ? -1 : 1;
  const q = b.q.map((n, i) => mix(a.q[i] * near, n, t));
  const size = Math.hypot(...q) || 1;
  return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z: mix(a.z, b.z, t), q: q.map((n) => n / size) };
}

// Interpolate only what is drawn. A save, a collision or a network packet
// must always see the exact fixed-step state.
export function poseSample(item) {
  const { x, y, z, a, pitch = 0, wheelLift = 0, lean = 0, steer = 0, slip = 0, heave = 0 } = item;
  return { item, x, y, z, a, pitch, wheelLift, lean, steer, slip, heave };
}
export function renderPose(item, previous, fraction) {
  // At 490 km/h with turbo and nitro a normal 30 Hz step covers 4.54 m.
  // Keep interpolating the camera until a jump exceeds one step of travel.
  const maxStep = Math.max(4, Math.abs(item.v || 0) / 30 + 0.1);
  if (previous?.item !== item || dist(item, previous) > maxStep || Math.abs(item.y - previous.y) > 2)
    return item;
  const t = clamp(fraction, 0, 1);
  const pose = { ...item };
  for (const key of ['x', 'y', 'z', 'pitch', 'wheelLift', 'lean', 'steer', 'slip', 'heave']) {
    if (item[key] !== undefined) pose[key] = mix(previous[key], item[key], t);
  }
  const change = item.a - previous.a;
  pose.a = previous.a + Math.atan2(Math.sin(change), Math.cos(change)) * t;
  return pose;
}
