// Render on the same timeline as the locally predicted driver. A snapshot
// carries simulation ticks, not the wall time at which its packet arrived.
import { clamp, dist, height, mix } from './world.js';
import { blend, renderPose, travelHeading } from './motion.js';
import { moving, spin } from './tumble.js';
import { airborne, gravity, support } from './footing.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const horizon = 0.2;
const fields = ['x', 'y', 'z', 'pitch', 'wheelLift', 'lean', 'steer', 'slip', 'heave'];
const pace = (q) => (q.wreck?.v ? Math.hypot(...q.wreck.v) : Math.abs(q.v));
const key = (q) => (q.type ? 'car:' : 'player:') + q.id;

// A jump keeps falling between two snapshots and stops on what is below.
const drop = (q, { vy, land }, s) =>
  vy === undefined ? q.y : Math.max(Math.min(q.y, land), q.y + (vy - (gravity * s) / 2) * s);
// A wreck in the air keeps flying and spinning until the next snapshot.
function coast(q, seconds) {
  const k = q.wreck, [x, y, z] = k.v;
  const pose = { ...q, x: q.x + x * seconds, z: q.z + z * seconds, wreck: { ...k, q: spin(k.q, k.w, seconds) } };
  const lowest = q.floor === 'G' || q.floor === 'R' ? height(pose.x, pose.z) - 0.2 : q.y - 0.4;
  pose.y = Math.max(Math.min(q.y, lowest), q.y + (y - 4.905 * seconds) * seconds);
  return pose;
}
function project(q, rate, seconds) {
  if (seconds && moving(q)) return coast(q, seconds);
  if (seconds && rate.vy !== undefined && !q.v && !q.fall) return { ...q, y: drop(q, rate, seconds) };
  if (!seconds || !q.v || q.fall) return q;
  // Braking may bring the vehicle to a stop within the prediction window.
  if (q.type && (q.v + rate.accel * seconds) * q.v < 0) seconds = -q.v / rate.accel;
  const yaw = rate.yaw * seconds;
  // Match driveCar's travel direction, including reverse and lateral slip.
  const heading = travelHeading(q) + yaw / 2;
  const distance = seconds * (q.v + 0.5 * rate.accel * seconds);
  return {
    ...q,
    v: q.v + rate.accel * seconds,
    x: q.x + (q.type ? Math.cos(heading) * distance : rate.x * seconds),
    z: q.z + (q.type ? Math.sin(heading) * distance : rate.z * seconds),
    y: rate.vy === undefined ? q.y + rate.y * seconds : drop(q, rate, seconds),
    a: q.a + yaw,
  };
}

function sample(track, time) {
  const { before, current, rate, at, span } = track;
  if (!before || time >= at) return project(current, rate, clamp(time - at, 0, horizon));
  const t = clamp(1 + (time - at) / span, 0, 1);
  const pose = { ...current, a: before.a + wrap(current.a - before.a) * t };
  for (const k of fields) if (current[k] !== undefined) pose[k] = mix(before[k] ?? 0, current[k], t);
  if (before.wreck?.q && current.wreck?.q)
    pose.wreck = { ...current.wreck, q: blend({ ...before, q: before.wreck.q }, { ...current, q: current.wreck.q }, t).q };
  return pose;
}

export function createRoomMotion(step) {
  let tracks = new Map(),
    clock,
    end,
    delta;
  function receive(w) {
    const next = new Map();
    const at = w.tick * step;
    function record(item) {
      const id = key(item);
      const old = tracks.get(id);
      const span = old ? at - old.at : 0;
      const current = { ...item };
      // Never blend through respawns, a driver change or a long disconnect.
      const continuous =
        span > 0 &&
        span < 0.4 &&
        old.current.driver === current.driver &&
        !current.fall &&
        !old.current.fall &&
        dist(current, old.current) < 2 + span * Math.max(pace(current), pace(old.current), 8) &&
        Math.abs(current.y - old.current.y) < 3 + span * 15;
      const before = continuous ? old.current : null;
      const rate = { yaw: 0, accel: 0, x: 0, y: 0, z: 0 };
      if (before && current.v) {
        rate.yaw = clamp(wrap(current.a - before.a) / span, -3, 3);
        rate.accel = clamp((current.v - before.v) / span, -18, 12);
        for (const k of ['x', 'y', 'z']) rate[k] = (current[k] - before[k]) / span;
      }
      const jump = !item.type && airborne(w, item);
      if (jump) {
        rate.vy = jump.vy;
        rate.land = Math.max(jump.base, item.floor === 'G' ? support(w, item.x, item.z, item.y) : jump.base);
      } else if (old?.rate.vy !== undefined) rate.y = 0;
      next.set(id, { current, before, at, span, rate, drawn: continuous ? old.drawn : null });
    }
    for (const c of w.cars) record(c);
    for (const u of w.crews ?? []) record(u);
    for (const p of Object.values(w.players)) record(p);
    tracks = next;
  }
  function frame(tick, pending, fraction, elapsed) {
    end = (tick + pending) * step;
    const limit = tick * step + horizon;
    const target = Math.min(limit, end + (fraction - 1) * step);
    delta = elapsed;
    // Slew the clock instead of jumping a full tick when an acknowledgement
    // covers two inputs or packets arrive together in one animation frame.
    if (clock === undefined || Math.abs(target - clock) > 0.45) clock = target;
    else {
      // If the room itself falls behind, ease both cars to the same
      // prediction limit. Inputs and local physics continue independently.
      const advance = elapsed * clamp((limit - clock) / 0.075, 0, 1);
      clock += advance;
      clock += clamp((target - clock) * (1 - Math.exp(-elapsed * 7)), -advance * 0.8, advance * 0.15);
      clock = Math.min(clock, limit);
    }
  }
  function pose(item, local = false, previous) {
    const track = tracks.get(key(item));
    if (!track || clock === undefined) return item;
    if (local && !item.wreck) {
      // Preserve immediate input and wheel feedback. Reconcile only the
      // fractional time difference between the camera and the other cars.
      const age = clock - end;
      if (age <= 0 && age >= -step && previous?.item === item)
        return renderPose(item, previous, 1 + age / step);
      // A very stale acknowledgement can put the input replay far beyond
      // the visible timeline. Use the last shared snapshot until it catches up.
      if (age < -horizon) return sample(track, clock);
      return project(item, track.rate, age);
    }
    // Once the horizon expires hold the last estimate, including for a
    // passenger whose camera follows a vehicle driven by another client.
    const target = sample(track, clock);
    let result = target;
    const last = track.drawn;
    if (
      last &&
      clock < track.at + horizon &&
      clock > last.time &&
      clock - last.time < horizon &&
      (target.v || track.rate.vy !== undefined || moving(target)) &&
      !target.fall
    ) {
      // Advance the displayed pose before damping prediction error. Filtering
      // the raw position instead would lag several metres behind at race speed.
      const expected = project(last.pose, last.rate, clock - last.time);
      if (dist(expected, target) < 5) {
        const t = 1 - Math.exp(-delta * 24);
        result = { ...target, a: expected.a + wrap(target.a - expected.a) * t };
        for (const k of fields) if (target[k] !== undefined) result[k] = mix(expected[k] ?? 0, target[k], t);
      }
    }
    track.drawn = { pose: result, time: clock, rate: track.rate };
    return result;
  }
  return { receive, frame, pose };
}
