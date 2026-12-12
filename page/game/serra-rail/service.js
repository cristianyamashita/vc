// Simulation time drives the timetable, door interlocks and traffic control.
// A pause freezes all three, including on slower displays and at 4x speed.
(() => {
  const { wrap, clamp, ops, fleet, junctions: J } = Serra;
  const tolerance = Serra.stations.tolerance;
  const profiles = [
    { count: 3, skip: 1, limit: 90, margin: tolerance, hint: 'missionHint' },
    { count: 2, skip: 2, limit: 110, margin: tolerance, hint: 'expressHint' },
    { count: 3, skip: 1, limit: 70, margin: 2, hint: 'precisionHint' },
  ];
  const active = (tr) => (tr.mission && !tr.mission.done ? tr.mission : null);
  const adhesion = (weather) => ({ rain: 0.78, heavy: 0.59, snowing: 0.52 })[weather] ?? 1;
  function reset(tr, l) {
    Object.assign(tr, {
      auto: l.pilots.includes(tr.model),
      mission: null,
      request: -1,
      doors: 0,
      open: false,
      dwell: 0,
      platform: null,
      served: null,
      controlIn: 0,
      hold: false,
      blocked: false,
      aspect: 0,
      boarded: false,
      slip: false,
    });
  }
  function next(tr, r, stops) {
    if (tr.model === 3) return;
    const mission = active(tr);
    if (mission) {
      const call = mission.calls[mission.index];
      const stop = stops.find((s) => s.track === tr.track && s.marker === call.marker);
      if (stop) return { stop, d: call.metres - mission.travel };
    }
    let best;
    for (const stop of stops) {
      if (stop.track !== tr.track) continue;
      let d = J.along(r, tr.distance, stop.marker);
      if (tr.direction < 0) d = wrap(-d, r.length);
      if (d > r.length - tolerance) d -= r.length;
      // On approach to a merge, skip stops behind the exit. Start braking
      // for a nearby platform while the last cars are still changing lines.
      if (tr.transfer && d < tr.transfer.link.length - tr.transfer.s) d += r.length;
      if (tr.served === stop && d <= tolerance) d += r.length;
      if (!best || d < best.d) best = { stop, d };
    }
    return best;
  }
  function schedule(tr, r, stops, type = 0) {
    const profile = profiles[type];
    if (tr.model === 3 || tr.transfer || tr.direction < 0) return [];
    const ordered = stops
      .filter((s) => s.track === tr.track)
      .map((stop) => ({ stop, d: J.along(r, tr.distance, stop.marker) }))
      .map((s) => ({ ...s, d: s.d > r.length - profile.margin ? s.d - r.length : s.d }))
      .sort((a, b) => a.d - b.d);
    if (!ordered.length) return [];
    let previous = 0,
      seconds = 0;
    return Array.from({ length: profile.count }, (_, i) => {
      const n = ordered.length > 1 ? i * profile.skip : i;
      const { stop, d } = ordered[n % ordered.length];
      const metres = d + Math.floor(n / ordered.length) * r.length;
      seconds +=
        metres <= profile.margin ? 3 : Math.round((metres - previous) / (profile.limit * 0.155) + 7 + (i ? 5 : 0));
      previous = metres;
      return { name: stop.name, marker: stop.marker, metres, due: seconds };
    });
  }
  function start(tr, calls, type = 0) {
    if (!calls.length) return;
    tr.served = null;
    tr.request = -1;
    if (calls[0].metres <= profiles[type].margin && tr.speed < 0.1) {
      tr.power = 0;
      tr.brake = 100;
    }
    tr.controlIn = 0;
    tr.allowed = profiles[type].limit;
    tr.mission = { type, calls, clock: 0, travel: 0, index: 0, score: 0, penalty: 0, done: false };
  }
  function finishCall(tr, ctx, missed) {
    const m = tr.mission;
    if (!m || m.done) return;
    const call = m.calls[m.index];
    call.missed = missed;
    const late = Math.max(0, Math.abs((call.arrived ?? m.clock) - call.due) - 3);
    call.points = missed ? 0 : Math.max(0, Math.round(1000 - 45 * call.error - 12 * late - m.penalty));
    m.penalty = 0;
    m.score += call.points;
    m.index++;
    if (m.index === m.calls.length) {
      m.done = true;
      const scores = ctx.layout.scores;
      const key = tr.track * profiles.length + m.type;
      scores[key] = Math.max(scores[key] || 0, m.score);
      ctx.save();
    }
    ctx.onCall?.(tr, call);
  }
  function open(tr, stop) {
    if (
      !stop ||
      (tr.transfer && tr.transfer.s < tr.transfer.link.length) ||
      tr.speed > 0.1 ||
      tr.derail ||
      tr.doors ||
      tr.open ||
      tr.served === stop
    )
      return false;
    Object.assign(tr, { speed: 0, power: 0, brake: 100, platform: stop, dwell: 0, open: true, boarded: false });
    const m = tr.mission;
    if (m && !m.done) {
      const call = m.calls[m.index];
      if (Math.abs(call.metres - m.travel) <= tolerance + 0.1 && Math.abs(call.marker - stop.marker) < 0.1) {
        call.arrived = m.clock;
        call.error = Math.abs(call.metres - m.travel);
      }
    }
    return true;
  }
  function cycle(tr, ctx, dt) {
    if (!tr.open && !tr.doors) return;
    tr.doors = clamp(tr.doors + (tr.open ? 1 : -1) * dt * 1.7, 0, 1);
    if (tr.open && tr.doors === 1) {
      tr.dwell += dt;
      if (!tr.boarded && tr.dwell >= 3.5) {
        tr.boarded = true;
        tr.passengers = Math.min(144, tr.passengers - Math.min(3, tr.passengers) + 9);
      }
      if (tr.auto && tr.dwell >= 4) tr.open = false;
    }
    if (!tr.open && tr.doors === 0) {
      tr.served = tr.platform;
      tr.platform = null;
      const m = tr.mission;
      if (m && !m.done && m.calls[m.index].arrived != null) finishCall(tr, ctx, false);
      tr.controlIn = 0;
    }
  }
  function openCommand(tr, ctx) {
    if (tr.open) {
      if (!tr.boarded) return 'boarding';
      tr.open = false;
      return;
    }
    const dest = next(tr, ctx.lines[tr.track], ctx.stops);
    const margin = profiles[active(tr)?.type || 0].margin;
    if (!dest || Math.abs(dest.d) > margin || !open(tr, dest.stop))
      return margin < tolerance ? 'alignPrecise' : 'alignStop';
  }
  // The displayed service limit also applies to scored runs. Autopilots
  // reserve a margin for the most restrictive curve even in poor weather.
  function safeSpeed(tr, r, physics) {
    const curve = physics ? ops.advisory(tr, r, physics) : fleet[tr.model].max;
    return Math.min(profiles[active(tr)?.type || 0].limit, curve, Math.round(fleet[tr.model].max * Math.sqrt(tr.grip)));
  }
  function regulate(tr, point, room, physics) {
    let speed = Math.min(72, tr.allowed * 0.87, physics ? physics.floor * 0.8 : 72);
    if (tr.transfer) speed = Math.min(speed, 42);
    if (tr.request >= 0) speed = Math.min(speed, 52);
    const reserve = Math.min(room - 4, point?.d ?? Infinity);
    const braking = 1.75 * tr.grip * Math.sqrt(260 / tr.mass);
    if (Number.isFinite(reserve)) speed = Math.min(speed, 3.6 * Math.sqrt(2 * braking * Math.max(0, reserve - 0.5)));
    const { max, accel } = fleet[tr.model];
    const change = (speed - tr.speed) * 1.3 + tr.grade * ops.gravity;
    tr.power = clamp(100 * (change / (accel * tr.grip) + tr.speed / max), 0, 100);
    tr.brake = clamp(-change / (0.36 * tr.grip * Math.sqrt(260 / tr.mass)), 0, 100);
    if (tr.brake > 0) tr.power = 0;
  }
  function step(tr, ctx, blocks, dt) {
    const { lines, weather, physics, events, stops } = ctx;
    let r = lines[tr.track];
    tr.grip = adhesion(weather);
    const mission = tr.mission;
    if (mission && !mission.done && !tr.derail) {
      mission.clock += dt;
      if (tr.speed > (tr.allowed || 90) + 1) mission.penalty += dt * 18;
    }
    if (tr.derail) {
      tr.derail.elapsed += dt;
      return;
    }
    let room = J.gap(tr, r, blocks);
    if (tr.direction > 0 && !tr.transfer) {
      for (const post of r.signals || []) {
        const d = J.along(r, tr.distance, post.d);
        if (d < 150 && J.aspect(r, post.d, blocks, tr) === 2) room = Math.min(room, d - ops.nose(tr));
      }
    }
    const turn = J.nearest(tr, r);
    tr.blocked = false;
    if (turn && tr.request === turn.link.index) {
      if (!J.clear(turn.link, lines, blocks, tr)) {
        room = Math.min(room, turn.d - 12 - ops.nose(tr));
        tr.blocked = true;
      } else if (turn.d <= 11 && room > 12) {
        J.enter(tr, turn.link, turn.d, lines);
        r = lines[tr.track];
        tr.served = null;
        room = J.gap(tr, r, blocks);
        tr.controlIn = 0;
      }
    }
    const route = J.route(tr, lines);
    const point = next(tr, r, stops);
    if (
      tr.served &&
      Math.abs(J.delta(tr.distance - tr.served.marker, r.length)) > Math.min(ops.tail(tr) + tolerance, r.length * 0.4)
    )
      tr.served = null;
    tr.aspect = room < 55 ? 2 : room < 125 ? 1 : 0;
    if (!tr.platform && tr.auto && point && point.d < 0.97 && point.d >= -tolerance && tr.speed < 3.8) {
      tr.speed = 0;
      open(tr, point.stop);
    }
    cycle(tr, ctx, dt);
    tr.controlIn -= dt;
    if (tr.controlIn <= 0) {
      tr.allowed = safeSpeed(tr, route, physics);
      if (tr.auto && !tr.platform) regulate(tr, point, room, physics);
      tr.controlIn = 0.12;
    }
    tr.slip = tr.grip < 1 && tr.power > tr.grip * 100 && tr.speed < 30;
    // Signal protection remains active under manual control. A stopped
    // train cannot be pushed through a red signal by a downhill gradient.
    const distance = Math.max(0, room - 2);
    const cap = Math.sqrt(2 * 2.7 * tr.grip * distance) * 3.6;
    if (tr.speed > cap) tr.speed = Math.max(cap, tr.speed - 32 * dt);
    tr.hold = distance < 0.15;
    if (tr.hold) tr.speed = 0;
    const travel = ops.step(tr, route, dt, physics, events) || 0;
    if (distance < Math.abs(travel)) {
      tr.distance = wrap(tr.distance - route.sign * travel, r.length);
      tr.speed = 0;
    } else {
      J.advance(tr, travel);
      if (mission && !mission.done) {
        mission.travel += travel;
        if (mission.travel > mission.calls[mission.index].metres + profiles[mission.type].margin)
          finishCall(tr, ctx, true);
      }
    }
  }
  Serra.service = { profiles, reset, step, next, openCommand, start, schedule, adhesion, safeSpeed };
})();
