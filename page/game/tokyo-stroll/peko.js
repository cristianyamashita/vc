// A courier's rotation follows the player across scooters, taxi runs and reloads.
// Never count an offer or re-entry as a completed trip.
Tokyo.peko = (existingCount = 0) => {
  const { stores, distance, bearing, offset, floor, walkable, cos, bridge } = Tokyo;
  const key = 'vc.tokyoStroll.peko.v1';
  const basu = stores.findIndex((s) => s.model === 'basudev');
  const office = stores.find((s) => s.model === 'brastel');
  // Older saves have a trip number but no list of past stops.
  let serial = existingCount,
    recent = [];
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Number.isSafeInteger(saved?.serial) && saved.serial >= 0 && Array.isArray(saved.recent)) {
      serial = saved.serial;
      recent = saved.recent
        .slice(-49)
        .filter((r) => Number.isInteger(r?.restaurant) && Number.isFinite(r.x) && Number.isFinite(r.z));
    }
  } catch {}
  function complete({ restaurant, parking: { x, z } }) {
    serial++;
    recent.push({ restaurant, x, z });
    if (recent.length > 49) recent.shift();
    try {
      localStorage.setItem(key, JSON.stringify({ serial, recent }));
    } catch {}
  }
  // Distinct storefronts, even if two tenants share one name. Also exclude
  // adjacent pins that would lead to practically the same stop on the street.
  const available = (id) => {
    const s = stores[id];
    if (!s?.restaurant || !s.front) return false;
    if ((serial + 1) % 15 === 0) return id === basu;
    return (
      id !== basu &&
      !recent.some(
        (r) =>
          r.restaurant === id ||
          (stores[r.restaurant]?.front && distance(stores[r.restaurant].front, s.front) < 8),
      )
    );
  };
  const newDoor = (p) => !recent.some((r) => distance(p, r) < 9);
  const special = () => (serial + 1) % 30 === 0;
  function valid(saved) {
    if (saved.serial !== serial || !Number.isInteger(saved.restaurant) || !available(saved.restaurant))
      return false;
    if (saved.key === 'collect' && distance(saved, stores[saved.restaurant].front) > 15) return false;
    const end = saved.key === 'serve' ? saved : saved.customer;
    return (
      newDoor(end.parking) &&
      (special() ? end.office === true && distance(end.parking, office.front) < 12 : !end.office)
    );
  }
  // Walk out from the actual frontage, keeping the server on the pavement
  // and the scooter parallel to this side of the road, clear of crossings.
  function curb(shop, heading, sides) {
    const view = shop.normal;
    for (const side of sides) {
      let kerb;
      for (let step = shop === office ? 1.8 : 0.65; step < 15; step += 0.45) {
        const q = offset(shop.front, view, step, side);
        if (bridge.near(q) || Tokyo.blocked(q, 0.14) || distance(q, shop.front) > 15) break;
        if (floor(q) === 0.125 && walkable(q, 0.38)) kerb = q;
        if (!kerb || floor(q) || distance(q, kerb) < 1.7 || !walkable(q, 0.55)) continue;
        if (distance(q, kerb) > 3.6) break;
        const { edge, f } = Tokyo.network.snap(q);
        if (Math.min(f, 1 - f) * edge.len < 3.5 || !Tokyo.signals.canPullOver(q)) continue;
        if (Math.abs(cos(edge.angle - view)) > 0.55) break;
        const angle = edge.one || cos(edge.angle - heading) > 0 ? edge.angle : edge.angle + Math.PI;
        if (![-0.72, 0.72].every((d) => walkable(offset(q, angle, d), 0.43))) continue;
        return { ...kerb, angle, parking: q };
      }
    }
  }
  const onward = Tokyo.navigation();
  onward.target(Tokyo.scooterStands[0]);
  function destination(stop, nav) {
    const origin = { ...stop.parking, angle: stop.angle };
    if (!special()) {
      // Reserve the office frontage for the paired job. Leave enough of a
      // run-up for the next pickup even when the player ends up in Midori.
      return Tokyo.curbStop(
        origin,
        'serve',
        serial,
        nav,
        onward,
        (p) => distance(p, office.front) > 22 && distance(p, stores[basu].front) > 28 && newDoor(p),
      );
    }
    // Alternate opposite ends of the same facade: the route repeats at 30,
    // but each precise customer/parking location recurs only after 60 trips.
    const side = ((serial + 1) / 30) % 2 ? -1 : 1;
    for (const sign of [side, -side]) {
      const end = curb(
        office,
        origin.angle,
        [5.6, 6, 5.1, 6.4].map((u) => u * sign),
      );
      if (!end || !newDoor(end.parking) || !onward.from(end.parking)) continue;
      nav.target(end.parking);
      const route = nav.from(origin);
      if (route) return { ...end, metres: route.length, office: true };
    }
  }
  function next(player, nav) {
    const choices = [];
    for (const id of district.restaurants) {
      if (!available(id)) continue;
      const shop = stores[id],
        d = distance(player, shop.front);
      if (d < 26 && id !== basu) continue;
      const ahead = cos(bearing(player, shop.front) - player.angle);
      choices.push({ id, shop, score: Math.abs(d - 72) + 54 * (1 - ahead) + (shop.en ? 0 : 13) });
    }
    choices.sort((a, b) => a.score - b.score);
    // Limit route searches once we have a good candidate. Keep looking if
    // nearby storefronts are inaccessible or face the far side of a bridge.
    let best,
      checked = 0;
    for (const { shop, id } of choices) {
      if (best && checked >= 8) break;
      checked++;
      const shift = Math.min(2, shop.span * 0.4);
      const stop = curb(shop, player.angle, [0, 1, -1, shift, -shift]);
      if (!stop) continue;
      nav.target(stop.parking);
      const route = nav.from(player);
      if (!route || (id !== basu && route.length < 20) || (best && route.length >= best.metres)) continue;
      const customer = destination(stop, nav);
      if (!customer) continue;
      best = { ...stop, restaurant: id, metres: route.length, customer };
      if (route.length < 200) break;
    }
    return best;
  }
  return {
    next,
    complete,
    valid,
    get serial() {
      return serial;
    },
  };
};

// Reuse the articulated pedestrian so the server walks and recovers from
// collisions like the rest of the crowd. The bag follows both hands.
Tokyo.waiter = (makePerson, appearance) => {
  const { T, Batch, vec, terrain, distance, offset, bearing, PI, clamp } = Tokyo;
  // IDs without bags, scarves or backpacks leave both hands free for
  // the parcel. Offset the hairstyles from the customer on the same job.
  const uniforms = [
    [11, 0xfff7e6, 0x174138],
    [47, 0xdef0fc, 0x293f71],
    [167, 0x302b39, 0xa73138],
    [35, 0xffe8bd, 0x733b28],
    [71, 0xeff6eb, 0x346861],
    [107, 0x343747, 0xc28739],
    [59, 0xfff6f4, 0x67305b],
  ];
  const [id, shirt, apron] = uniforms[appearance % uniforms.length];
  const actor = makePerson(id, [shirt, 0x27303b, apron, 0x201c19]);
  const { root, torso, limbs } = actor;
  root.name = 'restaurant waiter';
  root.visible = false;
  const cloth = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const uniform = new Batch(),
    parcel = new Batch();
  const green = 0x14845b,
    paper = 0xdfac6d;
  uniform.box(0.119, 0.164, 0, 0.085, 0.42, 0.266, apron);
  uniform.box(0.113, -0.04, 0, 0.126, 0.31, 0.399, apron);
  uniform.box(0, 0.078, 0, 0.302, 0.049, 0.405, 0x112c29);
  uniform.box(0.18, -0.012, 0, 0.009, 0.098, 0.204, 0x275246);
  for (const s of [-1, 1]) {
    uniform.rod(vec(0.15, 0.35, 0.114 * s), vec(0.082, 0.54, 0.082 * s), 0.016, apron);
    uniform.box(0.15, 0.48, 0.039 * s, 0.035, 0.047, 0.079, 0x862424);
    parcel.rod(vec(0, 0.14, 0.087 * s), vec(0, 0.236, 0.074 * s), 0.01, 0x845736);
    parcel.box(0, 0, 0.194 * s, 0.184, 0.047, 0.008, green);
  }
  parcel.box(0, 0.236, 0, 0.019, 0.019, 0.148, 0x845736);
  parcel.box(0, 0, 0, 0.209, 0.29, 0.38, paper);
  parcel.box(0, 0.14, 0, 0.217, 0.032, 0.389, 0xc28a4e);
  parcel.box(0.106, 0.002, 0, 0.007, 0.055, 0.38, green);
  parcel.box(0.11, 0.079, -0.102, 0.006, 0.13, 0.087, 0xfffcef);
  const bag = parcel.mesh(cloth);
  bag.name = 'takeaway';
  torso.add(uniform.mesh(cloth), bag);
  const pos = root.position;
  let home, travel, reach;
  function place(stop) {
    home = stop;
    travel = reach = 0;
    actor.recovery = null;
    root.visible = bag.visible = true;
    pos.set(stop.x, terrain.ground(stop) + 0.012, stop.z);
    root.rotation.y = PI / 2 - bearing(stop, stop.parking);
    animate(0, false);
  }
  function animate(t, walking) {
    actor.animate(t, 2, travel, walking);
    if (!bag.visible) return;
    const extension = clamp(reach / 0.52, 0, 1);
    const angle = 0.18 + extension * 0.66;
    for (const { shoulder, elbow } of limbs) {
      shoulder.rotation.z = angle;
      elbow.rotation.z = PI / 2 - angle;
    }
    bag.position.set(0.304 + 0.291 * Math.sin(angle), 0.441 - 0.291 * Math.cos(angle), 0);
    actor.face.rotation.z = -0.15 * Math.sin(extension * PI);
  }
  function walk(to, dt, t) {
    const d = distance(pos, to),
      step = Math.min(1.72 * dt, d);
    if (d > 0.005) {
      const angle = bearing(pos, to);
      root.rotation.y = PI / 2 - angle;
      const q = offset(pos, angle, step);
      pos.set(q.x, terrain.ground(q) + 0.012, q.z);
      travel += step;
    }
    animate(t, d > step);
    return d <= step;
  }
  function approach(player, parked, dt, t) {
    if (!parked) {
      reach = 0;
      if (walk(home, dt, t)) root.rotation.y = PI / 2 - bearing(home, home.parking);
      return false;
    }
    const side = (home.x - player.x) * Math.cos(player.angle) + (home.z - player.z) * Math.sin(player.angle);
    const handoff = offset(player, player.angle, -0.38, side < 0 ? -0.82 : 0.82);
    if (!walk(handoff, dt, t)) return false;
    root.rotation.y = PI / 2 - bearing(pos, offset(player, player.angle, -0.38));
    reach += dt;
    if (reach < 0.65) return false;
    bag.visible = false;
    return true;
  }
  function leave(dt, t) {
    if (root.visible && walk(home, dt, t)) root.visible = false;
  }
  return { actor, place, approach, leave, dispose: () => cloth.dispose() };
};
