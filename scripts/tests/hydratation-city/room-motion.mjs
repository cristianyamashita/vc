import assert from 'node:assert/strict';
import { createRoomMotion } from '../../../page/game/hydratation-city/room-motion.js';
import { dt, join, move, roomInput, vehicle, world } from '../../../page/game/hydratation-city/core.js';
import { poseSample } from '../../../page/game/hydratation-city/motion.js';
const car = (id, x, z, v, a = 0) => ({ ...vehicle(id, 'tesla', x, z, a), y: 1, v, driver: id });
const state = (tick, ...cars) => ({ tick, cars, players: {} });
const near = (a, b, tolerance = 1e-6) => assert(Math.abs(a - b) < tolerance, a + ' vs ' + b);

// Replay the same steering through local prediction and the room's allowlist.
{
  const w = world(), p = join(w, 'driver', 'Sol');
  w.people = [];
  const drive = (input, type = 'tesla') => {
    const c = { ...vehicle('test', type, -3200, 0), v: 50, fast: true, driver: p.id };
    w.cars = [c];
    for (let i = 0; i < 30; i++) move(w, p, input);
    return c;
  };
  for (const mode of [{ steering: 0 }, { steering: 1 }, { steering: 2 }, { steering: 3 }, { pilot: 1 }]) {
    const raw = { go: 1, turn: 0.8, ...mode };
    const filtered = roomInput(raw);
    assert.deepEqual(drive(filtered), drive(raw));
    for (const key of Object.keys(mode)) assert.equal(filtered[key], mode[key]);
  }
  const invalid = roomInput({ steering: 1.5, pilot: '1', turn: -2, go: 3, fast: true });
  assert.equal(invalid.turn, -1);
  assert.equal(invalid.go, 1);
  for (const key of ['steering', 'pilot', 'fast']) assert(!(key in invalid));
  assert(drive({ pilot: 1 }, 'sport').axleMotion);
  console.log('PASS room input matches manual steering and autopilot prediction');
}

// Two simulated clients racing abreast. Alternate 1 and 2 server ticks,
// add bursts, variable input acknowledgement and occasional skipped packets.
for (const fps of [30, 60, 120]) {
  for (const kmh of [80, 180, 250, 490]) {
    const speed = kmh / 3.6;
    const motion = createRoomMotion(dt);
    const packets = [];
    let arrival = 0;
    for (let i = 1; i <= 330; i++) {
      if (i % 3 === 0 || i % 61 === 0) continue;
      arrival = Math.max(arrival, i * dt + [0.055, 0.015, 0.024, 0.08, 0.042][i % 5]);
      packets.push({ tick: i, ack: i - Number(i % 7 < 4), arrival });
    }
    let packet,
      rival,
      lastX,
      lastGap,
      worst = 0,
      rawWorst = 0;
    for (let i = 0; i < 10 * fps; i++) {
      const now = i / fps;
      const localTick = Math.floor(now / dt + 1e-8);
      while (packets[0]?.arrival <= now) {
        packet = packets.shift();
        const x = speed * packet.tick * dt;
        rival = car('rival', x, 5.9, speed);
        motion.receive(state(packet.tick, car('me', x, 2.9, speed), rival));
      }
      if (!packet) continue;
      const pending = localTick - packet.ack;
      const local = car('me', (packet.tick + pending - 1) * dt * speed, 2.9, speed);
      const previous = poseSample(local);
      local.x += dt * speed;
      motion.frame(packet.tick, pending, now / dt - localTick, 1 / fps);
      const camera = motion.pose(local, true, previous);
      const other = motion.pose(rival);
      near(rival.x, speed * packet.tick * dt);
      near(other.z - camera.z, 3);
      if (now > 1) {
        const gap = other.x - camera.x;
        worst = Math.max(worst, Math.abs(gap));
        if (lastX !== undefined) {
          const forward = other.x - lastX;
          assert(forward > 0 && forward < (1.25 * speed) / fps, [kmh, fps, forward].join(' '));
          rawWorst = Math.max(rawWorst, Math.abs(rival.x - camera.x - lastGap));
        }
        lastGap = rival.x - camera.x;
        lastX = other.x;
      }
    }
    assert(worst < 0.08 && rawWorst > 0.3, [kmh, fps, worst, rawWorst].join(' '));
    console.log(kmh + ' km/h, ' + fps + ' fps | max relative error ' + worst.toFixed(4) + ' m');
  }
}
{
  const motion = createRoomMotion(dt);
  // Heading wraps, curved trajectory, passenger camera and no more packets.
  const first = car('b', 10, 2, 30, Math.PI - 0.03);
  const next = car('b', 8, 2, 30, -Math.PI + 0.03);
  motion.receive(state(1, first));
  motion.receive(state(3, next));
  motion.frame(3, 0, 0, dt);
  const middle = motion.pose(next);
  near(middle.x, 9);
  near(Math.abs(middle.a), Math.PI);
  for (let i = 1; i < 30; i++) {
    motion.frame(3, i, 0, dt);
    motion.pose(next);
  }
  const stopped = motion.pose(next);
  near(stopped.x, 8 - 6 * Math.cos(0.12));
  near(stopped.z, 2 - 6 * Math.sin(0.12));
  motion.frame(3, 31, 0, dt);
  near(motion.pose(next).x, stopped.x);
  const teleported = car('b', 1000, 302, 0, Math.PI);
  motion.receive(state(35, teleported));
  motion.frame(35, 0, 1, dt);
  near(motion.pose(teleported).x, 1000);
  motion.receive(state(36));
  const fresh = car('b', 1001, 302, -4);
  motion.receive(state(37, fresh));
  motion.frame(37, 2, 1, dt);
  assert(motion.pose(fresh).x <= fresh.x);
}
{
  // Limit both cars during a stalled feed. A braking remote car
  // must neither reverse nor keep moving after the prediction horizon.
  const motion = createRoomMotion(dt);
  const local = car('local', 0, 2.9, 40);
  const other = car('other', 10, 5.9, 1);
  motion.receive(state(1, local, car('other', 9.9, 5.9, 2)));
  motion.receive(state(3, local, other));
  let previousX = 10;
  for (let i = 0; i < 25; i++) {
    local.x = i * 40 * dt;
    motion.frame(3, i, 1, dt);
    const shown = motion.pose(other);
    const camera = motion.pose(local, true);
    if (i <= 4) near(camera.x, local.x);
    assert(camera.x <= 8.00001);
    if (i > 20) near(camera.x, 8, 0.001);
    assert(shown.x >= previousX - 0.00001 && shown.x <= 10.04, [i, previousX, shown.x].join(' '));
    previousX = shown.x;
  }
  const parked = car('other', 10.03, 5.9, 0);
  motion.receive(state(28, local, parked));
  motion.frame(28, 0, 1, dt);
  near(motion.pose(parked).x, parked.x);
}
{
  // Slow simulation (100 ms per tick) with a one-second stall and a
  // subsequent burst. The raw local simulation keeps predicting inputs.
  const motion = createRoomMotion(dt);
  const speed = 250 / 3.6;
  let rival,
    tick = 0,
    previous = -1,
    lastPacket = 0;
  for (let frame = 0; frame <= 420; frame++) {
    if (frame % 6 === 0 && (frame < 90 || frame >= 150)) {
      tick += frame === 150 ? 5 : 1;
      lastPacket = frame;
      rival = car('rival', tick * dt * speed, 6, speed);
      motion.receive(state(tick, car('local', rival.x, 3, speed), rival));
    }
    const inputCount = 3 + Math.floor((frame - lastPacket) / 2);
    const local = car('local', (tick + inputCount) * dt * speed, 3, speed);
    motion.frame(tick, inputCount, (frame % 2) / 2, 1 / 60);
    const camera = motion.pose(local, true);
    const shown = motion.pose(rival);
    near(shown.x, camera.x);
    assert(shown.x >= previous - 1e-6 && shown.x <= rival.x + speed * 0.2 + 1e-6);
    previous = shown.x;
  }
}
console.log('PASS racing, timing jitter, wrap, bounded prediction, teleport and ID reuse');
