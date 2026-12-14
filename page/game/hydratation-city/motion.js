import { dist, mix, clamp } from './world.js';

// Interpolate only what is drawn. A save, a collision or a network packet
// must always see the exact fixed-step state.
export function poseSample(item) {
  const { x, y, z, a, pitch = 0, wheelLift = 0, lean = 0, steer = 0, slip = 0, heave = 0 } = item;
  return { item, x, y, z, a, pitch, wheelLift, lean, steer, slip, heave };
}
export function renderPose(item, previous, fraction) {
  if (previous?.item !== item || dist(item, previous) > 4 || Math.abs(item.y - previous.y) > 2) return item;
  const t = clamp(fraction, 0, 1);
  const pose = { ...item };
  for (const key of ['x', 'y', 'z', 'pitch', 'wheelLift', 'lean', 'steer', 'slip', 'heave']) {
    if (item[key] !== undefined) pose[key] = mix(previous[key], item[key], t);
  }
  const change = item.a - previous.a;
  pose.a = previous.a + Math.atan2(Math.sin(change), Math.cos(change)) * t;
  return pose;
}
