// Fit a free jump to the actual available ground. Stream the destination
// before testing furniture, since trees and posts are made on demand.
Tokyo.landing = function (target, view, prepare) {
  const { offset, clamp, walkable, west, north, south, east, distance, bearing, cos, sin } = Tokyo;
  const center = { x: clamp(target.x, west + 1, east - 1), z: clamp(target.z, north + 1, south - 1) };
  prepare?.(center);
  let p;
  for (let d = 0; !p && d <= 210; d += d < 12 ? 0.55 : 1.7) {
    const count = Math.max(1, Math.ceil(d * 4));
    for (let j = 0; j < count; j++) {
      const q = offset(center, (j * 2 * Math.PI) / count, d);
      if (!walkable(q, 0.45)) continue;
      if (d > 0 && !walkable(offset(q, bearing(center, q), 0.75), 0.32)) continue;
      p = q;
      break;
    }
  }
  if (!p) return;
  // Find parking separately, so park paths and riverbanks are also reachable.
  let best = Infinity,
    parking,
    angle;
  for (const route of Tokyo.routes) {
    if (route.w < 5) continue;
    for (const r of route.segs) {
      const s = clamp((p.x - r.a.x) * sin(r.angle) - (p.z - r.a.z) * cos(r.angle), 0, r.len);
      if (distance(p, offset(r.a, r.angle, s)) > best + 5) continue;
      for (const step of [0, 4, -4, 9, -9]) {
        for (const side of [0, -1, 1]) {
          const a = offset(r.a, r.angle, s + step, side * (r.w / 2 - 1.45)),
            d = distance(a, p);
          if (d < 3.1 || d >= best) continue;
          if (
            ![-1.6, 0, 1.6].every((k) => {
              const pos = offset(a, r.angle, k);
              return !Tokyo.floor(pos) && !Tokyo.blocked(pos, 1);
            })
          )
            continue;
          best = d;
          parking = a;
          angle = r.angle;
        }
      }
    }
  }
  if (!parking) return;
  const lookAt = distance(center, p) > 1 ? center : offset(p, view, 5);
  return {
    ...p,
    upper: Tokyo.bridge.elevated(p, angle),
    key: 'custom',
    parking,
    angle,
    lookAt,
    point: center,
    pitch: 0.05,
  };
};

// Keep the last pose, not the destination marker. A link can stay in the URL
// long after the player has walked, driven or jumped somewhere else.
Tokyo.position = (() => {
  const key = 'vc.tokyoStroll.position.v1';
  const pose = ({ x, z, angle, upper, express }) => ({ x, z, angle, upper: !!upper, express });
  function save({ player, cars, fares, pursuit }, firstPerson) {
    const { view, pitch, car } = player;
    const state = {
      ...pose(player),
      view,
      pitch,
      firstPerson,
      driving: !!car,
      hash: location.hash,
      wanted: pursuit.wanted,
    };
    // Keep the car within reach after getting out, too.
    const vehicle =
      car ||
      cars
        .filter((c) => c.parked && c.g.visible && Tokyo.distance(player, c) < 5.6)
        .sort((a, b) => Tokyo.distance(player, a) - Tokyo.distance(player, b))[0];
    if (vehicle) {
      state.vehicle = {
        ...pose(vehicle),
        id: cars.indexOf(vehicle),
        hasDriver: vehicle.hasDriver,
        dents: vehicle.dents,
        bike: vehicle.spec?.id,
      };
      state.trip = car ? fares.snapshot() : vehicle.delivery;
    }
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // Storage may be unavailable for a local file or a private window.
    }
  }
  // The public URL also works when the sender is playing from a local file.
  // A driver can look sideways, so keep the car's heading separate from the camera.
  function link({ player: p, cars }, firstPerson) {
    const fields = [p.x, p.z, Tokyo.delta(0, p.view), p.pitch, Number(firstPerson), Number(!!p.upper)];
    if (p.car) fields.push(cars.indexOf(p.car), Tokyo.delta(0, p.angle));
    if (p.express) fields.push(p.express.id, p.express.s, p.express.side, Number(p.express.take));
    const url = new URL(document.querySelector('link[rel="canonical"]').href);
    url.hash = 'view=' + fields.map((n) => Number(n.toFixed(6))).join(',');
    return url.href;
  }
  function fromLink(value, life, stream) {
    const fields = value.split(',');
    if (![6, 8, 12].includes(fields.length) || !fields.every((s) => /^-?\d{1,4}(\.\d{1,6})?$/.test(s))) return;
    const [x, z, view, pitch, first, upper, id, angle = view] = fields.map(Number);
    if (![0, 1].includes(first) || ![0, 1].includes(upper) || pitch < -0.91 || pitch > 1.42) return;
    const state = { x, z, view, pitch, angle, upper: !!upper, firstPerson: !!first };
    if (fields.length === 12) {
      const [id, s, side, take] = fields.slice(8).map(Number);
      state.express = { id, s, side, take };
    }
    if (id !== undefined) {
      if (!Number.isInteger(id) || !life.cars[id]) return;
      state.driving = true;
      state.vehicle = { ...pose(state), id };
    }
    return restore(state, life, stream);
  }
  function load(life, stream) {
    // A newly opened landmark link always wins over a previous visit.
    if (location.hash && performance.getEntriesByType('navigation')[0]?.type !== 'reload') return;
    let state;
    try {
      state = JSON.parse(localStorage.getItem(key));
    } catch {
      return;
    }
    if (!state || (location.hash && state.hash !== location.hash)) return;
    return restore(state, life, stream);
  }
  function restore(state, { cars }, stream) {
    const { view, pitch, firstPerson, driving, vehicle } = state;
    if (state.express) {
      const q = Tokyo.express.restore(state.express, state);
      if (!q || !driving || !vehicle || !cars[vehicle.id] || cars[vehicle.id].type === 'bicycle') return;
      if (Tokyo.distance(state, q) > 0.5) {
        Object.assign(state, q);
        Object.assign(vehicle, q);
      }
      state.express = vehicle.express = q.express;
    }
    const valid = (p) =>
      p && [p.x, p.z, p.angle].every(Number.isFinite) && (state.express || !Tokyo.blocked(p));
    if (!valid(state) || !Number.isFinite(view) || !Number.isFinite(pitch)) return;
    stream(state);
    const place = {
      ...pose(state),
      view,
      pitch: Tokyo.clamp(pitch, -0.91, 1.42),
      firstPerson: firstPerson === true,
      wanted: state.wanted,
    };
    if (
      valid(vehicle) &&
      Number.isInteger(vehicle.id) &&
      cars[vehicle.id] &&
      Tokyo.distance(state, vehicle) < 5.6
    ) {
      place.vehicle = { ...pose(vehicle), id: vehicle.id, dents: vehicle.dents, bike: vehicle.bike };
      if (typeof vehicle.hasDriver === 'boolean') place.vehicle.hasDriver = vehicle.hasDriver;
      place.trip = state.trip;
      place.driving = driving === true;
      if (place.driving && !place.express && !place.upper && cars[vehicle.id].type !== 'bicycle') {
        // Older versions saved cars on the street surface inside the ramp.
        Tokyo.express.enter(place, place.angle, cars[vehicle.id].type === 'scooter');
        if (place.express) Object.assign(place.vehicle, pose(place));
      }
    }
    if (!place.driving && !Tokyo.walkable(place)) {
      const nearby = Tokyo.landing(place, view);
      if (nearby) nearby.wanted = state.wanted;
      return nearby;
    }
    return place;
  }
  return { save, load, link, fromLink };
})();
