// Find a kerb and its matching road space together. Never put a handoff on
// the deck of the museum, on a bridge or on the far side of a building.
Tokyo.curbStop = (origin, key, serial, nav, onward, accept) => {
  const { sin, cos, offset, clamp, distance, floor, walkable, bridge } = Tokyo;
  const delivery = key !== 'pickup';
  const heading = origin.angle + (delivery ? [0, 1.1, -1.1, 0.5][serial % 4] : 0);
  const range = delivery ? 185 + 41 * (serial % 5) : 52;
  const aim = offset(origin, heading, range);
  const choices = [];
  for (const path of Tokyo.routes) {
    if (path.w < 5.5 || path.length < 18) continue;
    for (const road of path.segs) {
      const { a, angle, len } = road;
      const s = clamp((aim.x - a.x) * sin(angle) - (aim.z - a.z) * cos(angle), 0, len);
      const p = offset(a, angle, s);
      if (distance(aim, p) > range + 240) continue;
      const d = distance(origin, p);
      if (d < range * 0.55 || d > range * 2.5 + 80) continue;
      const dir = path.one || cos(angle - heading) > 0 ? 1 : -1;
      choices.push({
        p,
        angle: angle + (dir < 0 ? Math.PI : 0),
        w: path.w,
        cost: distance(p, aim) + 18 * (1 - Math.abs(cos(angle - heading))),
      });
    }
  }
  choices.sort((a, b) => a.cost - b.cost);
  let fallback;
  streets: for (const { p, angle, w } of choices) {
    for (const step of [0, 6, -6, 12, -12, 18, -18]) {
      for (const side of [-1, 1]) {
        for (let r = Math.max(1.6, w / 2 - 1); r < Math.min(16, w / 2 + 5); r += 0.45) {
          const spot = offset(p, angle, step, side * r);
          if (floor(spot) !== 0.125 || bridge.near(spot) || !walkable(spot, 0.5)) continue;
          const parking = offset(spot, angle, 0, -side * 2.45);
          if (
            ![-1.6, 0, 1.6].every((k) => {
              const q = offset(parking, angle, k);
              return !floor(q) && walkable(q, 1);
            })
          )
            continue;
          if (distance(origin, parking) < range * 0.45) continue;
          if (key === 'serve') {
            if (accept && !accept(parking)) continue;
            // Leave room for a scooter on the customer's side of the road,
            // clear of cross traffic and intersections.
            const { edge, f } = Tokyo.network.snap(parking);
            if (Math.min(f, 1 - f) * edge.len < 6 || Math.abs(cos(edge.angle - angle)) < 0.9) continue;
            // Exclude outbound dead ends where there is no route back into town.
            if (!Tokyo.signals.canPullOver(parking) || !onward.from(parking)) continue;
          }
          // A road clipped at the edge of the district can be unreachable
          // in this direction. Try another street before offering the fare.
          nav.target(parking);
          const route = nav.from(origin);
          if (!route) {
            // On an outbound one-way cut off by the map boundary there may
            // be no legal route at all. Keep a delivery pin for when the
            // driver rejoins the network, never draw a wrong-way shortcut.
            if (key === 'deliver' && !fallback) fallback = { ...spot, angle, parking };
            continue streets;
          }
          return { ...spot, angle, parking, metres: route.length };
        }
      }
    }
  }
  return fallback;
};

Tokyo.yen = (n) => '¥' + n.toLocaleString('ja-JP');

Tokyo.fares = (player, makePerson, sound, savePosition, hitPedestrian, suspended, outfits) => {
  const { T, distance, offset, bearing, clamp, floor, PI } = Tokyo;
  const wallet = 'vc.tokyoStroll.fares.v1',
    yen = Tokyo.yen;
  // Keep the existing integer wallet. A negative balance is an interest-free
  // loan, so trips and deliveries pay it down before adding cash.
  let balance = 0;
  try {
    const amount = Number(localStorage.getItem(wallet));
    if (Number.isSafeInteger(amount)) balance = amount;
  } catch {}
  function credit(amount) {
    balance += amount;
    try {
      localStorage.setItem(wallet, String(balance));
    } catch {}
  }
  const garageKey = 'vc.tokyoStroll.bikes.v1';
  const owned = new Set(['stock']);
  try {
    const ids = JSON.parse(localStorage.getItem(garageKey));
    if (Array.isArray(ids)) for (const spec of Tokyo.bikes) if (ids.includes(spec.id)) owned.add(spec.id);
  } catch {}
  function changeBike(id) {
    const bike = player.car;
    const spec = Tokyo.bikes.find((b) => b.id === id);
    if (!spec || bike?.type !== 'scooter' || spec === bike.spec) return false;
    bike.equip(spec);
    if (!owned.has(id)) {
      owned.add(id);
      credit(-spec.price);
      try {
        localStorage.setItem(garageKey, JSON.stringify([...owned]));
      } catch {}
    }
    player.speed = Math.min(player.speed, spec.speed);
    savePosition?.();
    return true;
  }
  function repair() {
    const car = player.car;
    if (!car) return;
    const cost = Tokyo.damage.repairCost(car);
    if (!cost) return;
    Tokyo.damage.reset(car);
    credit(-cost);
    return cost;
  }
  // The pedestrian builder has seven silhouettes. Cycling them alongside
  // the 17 outfits gives 119 combinations before a pair repeats.
  const combinations = 7 * outfits.length;
  let appearance = Math.floor(Math.random() * combinations);
  let rider, seat, waiter;
  function release(root) {
    if (!root) return;
    root.removeFromParent();
    // Each actor owns its geometry. Materials are shared with the crowd.
    root.traverse((node) => node.geometry?.dispose());
  }
  function assignPeople(saved) {
    const taxi = player.car.type === 'taxi';
    const id =
      Number.isInteger(saved) && saved >= 0 && saved < combinations ? saved : (appearance + 1) % combinations;
    if (rider && appearance === id && !!seat === taxi) return;
    appearance = id;
    release(rider?.root);
    release(seat);
    if (waiter) {
      release(waiter.actor.root);
      waiter.dispose();
    }
    const outfit = outfits[id % outfits.length];
    rider = makePerson(id, outfit);
    rider.root.name = 'passenger';
    rider.root.visible = false;
    seat = waiter = null;
    if (taxi) {
      seat = makePerson(id, outfit, true).root;
      seat.removeFromParent();
      seat.position.set(-0.93, 0.6, -0.39);
    } else waiter = Tokyo.waiter(makePerson, id);
  }
  const marker = new T.Group();
  marker.visible = false;
  Mercer.street.add(marker);
  const gold = 0xffc54a,
    mint = 0x36efba;
  const material = new T.MeshBasicMaterial({ color: gold, side: T.DoubleSide });
  const pin = new T.Group();
  const ring = new T.Mesh(new T.TorusGeometry(0.32, 0.087, 8, 24), material);
  const badges = {};
  for (const key of ['deliver', 'collect', 'serve']) {
    const tex = new T.CanvasTexture(UI.badges[key]);
    tex.colorSpace = T.SRGBColorSpace;
    badges[key] = new T.SpriteMaterial({ map: tex, depthWrite: false });
  }
  const badgeFace = new T.Sprite(badges.deliver);
  badgeFace.scale.setScalar(0.96);
  const tip = new T.Mesh(new T.ConeGeometry(0.194, 0.29, 12), material);
  tip.rotation.z = PI;
  pin.add(ring, badgeFace, tip);
  marker.add(pin);
  const bay = new T.Mesh(new T.RingGeometry(1.39, 1.51, 48), material);
  bay.rotation.x = -PI / 2;
  bay.scale.x = 1.8;
  marker.add(bay);
  let nav,
    target,
    phase,
    serial = 0,
    deliveries = 0,
    courier,
    retryFrom,
    fare = 0,
    clean = true,
    elapsed = 0,
    wait = 0;
  function set(stop, key) {
    target = stop;
    elapsed = wait = 0;
    if (key === 'collect') waiter.place(stop);
    else if (waiter && key !== 'serve') waiter.actor.root.visible = false;
    if (rider) rider.root.visible = key === 'pickup' || key === 'serve';
    if (rider?.root.visible) {
      rider.recovery = null;
      rider.animate(0, 2, 0, false);
    }
    if (player.car?.type === 'scooter') player.car.loaded.visible = key === 'serve';
    seat?.removeFromParent();
    if (key === 'dropoff') player.car.body.add(seat);
    marker.visible = !!stop;
    if (!stop) {
      phase = null;
      return;
    }
    phase = stop.key = key;
    material.color.set(key === 'pickup' || key === 'collect' ? gold : mint);
    badgeFace.visible = !!badges[key];
    if (badgeFace.visible) badgeFace.material = badges[key];
    ring.visible = !badgeFace.visible;
    tip.position.y = badgeFace.visible ? -0.55 : -0.44;
    const point = key === 'deliver' ? stop.parking : stop;
    pin.visible = true;
    pin.position.set(point.x, Tokyo.terrain.elevation(point) + 2.8, point.z);
    bay.position.set(stop.parking.x, Tokyo.terrain.elevation(stop.parking) + 0.058, stop.parking.z);
    bay.rotation.set(-PI / 2, PI / 2 - stop.angle, 0, 'YXZ');
    if (key !== 'pickup' && key !== 'dropoff' && key !== 'serve') return;
    rider.root.position.set(stop.x, Tokyo.terrain.ground(stop) + 0.012, stop.z);
    rider.root.rotation.y = PI / 2 - bearing(stop, stop.parking);
  }
  function nextOrder() {
    nav ??= Tokyo.navigation();
    const job = courier.next(player, nav);
    if (!job) {
      retryFrom = { x: player.x, z: player.z };
      set(null);
      return;
    }
    retryFrom = null;
    // Lock both legs and the quoted payout at dispatch.
    fare = 350 + 70 * Math.ceil((job.metres + job.customer.metres) / 100);
    assignPeople();
    set(job, 'collect');
  }
  function foodStep(dt, t, rain) {
    if (phase === 'collect') {
      wait = stopped() ? wait + dt : 0;
      pin.visible = wait < 0.25;
      if (!waiter.approach(player, wait >= 0.25, dt, t)) return;
    } else {
      waiter.leave(dt, t);
      rider.animate(t, rain, 0, false);
      wait = stopped() ? wait + dt : 0;
      if (wait < 0.6) return;
    }
    player.speed = 0;
    if (phase === 'collect') {
      set({ ...target.customer, restaurant: target.restaurant }, 'serve');
      UI.toast('mealTaken');
    } else {
      credit(fare);
      UI.toast('mealPaid', yen(fare));
      courier.complete(target);
      nextOrder();
    }
    sound?.payment();
    savePosition?.();
  }
  function request(key) {
    nav ??= Tokyo.navigation();
    const car = key === 'deliver';
    const spot = Tokyo.curbStop(player, key, car ? deliveries : serial, nav);
    if (!spot) {
      set(null);
      UI.toast(car ? 'noRoute' : 'noFare');
      return;
    }
    if (car) {
      // Quote the initial route once. Detours and re-entering don't change the reward.
      fare = 1500 + 200 * Math.ceil((spot.metres ?? 0) / 100);
    } else if (key === 'dropoff') {
      fare = 500 + 90 * Math.ceil(spot.metres / 90);
      clean = true;
    }
    if (key === 'pickup') assignPeople();
    set(spot, key);
  }
  function begin(saved) {
    if (player.car.type === 'bicycle') return;
    const valid = (p) => p && Number.isFinite(p.x) && Number.isFinite(p.z) && !Tokyo.blocked(p);
    const taxi = player.car.type === 'taxi';
    const validStop = (s) => valid(s) && valid(s.parking) && Number.isFinite(s.angle);
    const count = Number.isSafeInteger(saved?.serial) && saved.serial >= 0 ? saved.serial : 0;
    if (player.car.type === 'scooter') {
      courier ??= Tokyo.peko(count);
      if (
        validStop(saved) &&
        Number.isSafeInteger(saved.fare) &&
        saved.fare > 0 &&
        saved.fare <= 20000 &&
        (saved.key === 'serve' || (saved.key === 'collect' && validStop(saved.customer))) &&
        courier.valid(saved)
      ) {
        assignPeople(saved.appearance);
        fare = saved.fare;
        set({ ...saved }, saved.key);
      } else nextOrder();
      return;
    }
    if (
      !validStop(saved) ||
      !Number.isSafeInteger(saved.fare) ||
      (taxi ? !['pickup', 'dropoff'].includes(saved.key) : saved.key !== 'deliver')
    ) {
      request(taxi ? 'pickup' : 'deliver');
      return;
    }
    fare = clamp(saved.fare, 0, 20000);
    if (taxi) {
      assignPeople(saved.appearance);
      serial = count;
      clean = saved.clean === true;
    } else deliveries = count;
    set({ ...saved }, saved.key);
  }
  function snapshot() {
    if (phase === 'collect' || phase === 'serve') return { ...target, appearance, fare, serial: courier.serial };
    if (phase === 'deliver') return { ...target, fare, serial: deliveries };
    if (target) return { ...target, appearance, fare, clean, serial };
  }
  function stopped() {
    return (
      !player.express && !player.upper &&
      Math.abs(player.speed) < 0.35 &&
      distance(player, target.parking) < 4.6 &&
      distance(player, target) < 5.8
    );
  }
  function payDelivery() {
    if (phase !== 'deliver' || !stopped()) return false;
    set(null);
    deliveries++;
    credit(fare);
    const label = UI.t(balance < 0 ? 'debt' : 'available');
    UI.toast('delivered', yen(fare) + ' · ' + label + ' ' + yen(Math.abs(balance)));
    return true;
  }
  function step(dt, t, rain, detour = false) {
    // The waiting customer is a separate pedestrian, outside the street crowd.
    const recovering = (phase === 'pickup' || phase === 'serve') && hitPedestrian(rider, t);
    const serverDown = waiter?.actor.root.visible && hitPedestrian(waiter.actor, t);
    // Keep the passenger or food on board and the trip in the save, but
    // give the GPS to the pursuit and never pay while the player is wanted.
    if (detour || suspended() || recovering || serverDown) {
      marker.visible = false;
      wait = 0;
      return;
    }
    if (!target) {
      if (retryFrom && distance(player, retryFrom) > 25) nextOrder();
      return;
    }
    marker.visible = phase !== 'boarding' && phase !== 'alighting';
    pin.rotation.y = -player.view;
    pin.position.y = Tokyo.terrain.elevation(pin.position) + 2.81 + 0.09 * Math.sin(3.8 * t);
    if (phase === 'collect' || phase === 'serve') return foodStep(dt, t, rain);
    if (phase === 'pickup' || phase === 'dropoff' || phase === 'deliver') {
      wait = stopped() ? wait + dt : 0;
      if (phase === 'pickup') rider.animate(t, rain, 0, false);
      if (wait < 0.45) return;
      if (phase === 'deliver') return true;
      player.speed = 0;
      phase = phase === 'pickup' ? 'boarding' : 'alighting';
      seat.removeFromParent();
      marker.visible = false;
      rider.root.visible = true;
    }
    const entering = phase === 'boarding';
    const side =
      (target.x - player.x) * Math.cos(player.angle) + (target.z - player.z) * Math.sin(player.angle) < 0 ? -1 : 1;
    const door = offset(player, player.angle, -0.63, side * 0.81);
    const length = distance(door, target);
    elapsed += dt;
    const f = clamp(elapsed / (0.58 + length / 2.5), 0, 1);
    const a = entering ? f : 1 - f;
    const walk = clamp(a * 1.32, 0, 1);
    const p = rider.root.position;
    p.x = target.x + (door.x - target.x) * walk;
    p.z = target.z + (door.z - target.z) * walk;
    p.y = Tokyo.terrain.ground(p) + 0.012 - 0.52 * clamp((a - 0.76) * 4.2, 0, 1);
    rider.root.rotation.y = PI / 2 - bearing(target, door) + (entering ? 0 : PI);
    rider.animate(t, 2, elapsed * 1.9, true);
    if (f < 1) return;
    if (entering) {
      request('dropoff');
      return;
    }
    const earned = fare + (clean ? 150 : 0);
    credit(earned);
    UI.toast(clean ? 'paidClean' : 'paid', yen(earned));
    serial++;
    request('pickup');
  }
  return {
    begin,
    step,
    repair,
    changeBike,
    owns: (id) => owned.has(id),
    snapshot,
    payDelivery,
    get pedestrians() {
      return [rider, waiter?.actor];
    },
    get canDeliver() {
      return phase === 'deliver' && stopped();
    },
    end: () => {
      retryFrom = null;
      set(null);
    },
    bump: () => {
      clean = false;
    },
    get target() {
      return suspended() ? null : target;
    },
    get phase() {
      return suspended() ? null : phase;
    },
    get busy() {
      return phase === 'boarding' || phase === 'alighting';
    },
    get balance() {
      return balance;
    },
    get fare() {
      return fare;
    },
    get amount() {
      return yen(Math.max(0, balance));
    },
    get hint() {
      if (player.car?.type === 'scooter') {
        if (!target) return UI.t('noOrder');
        if (phase === 'collect' && wait) return UI.t('waiter');
        if (distance(player, target.parking) < 10) return UI.t('pullOver');
        if (target.office) return UI.t('brastel');
        const place = phase === 'collect' ? Tokyo.stores[target.restaurant] : Tokyo.neighbourhood(target);
        return (document.documentElement.lang !== 'ja' && place.en) || place.name;
      }
      if (!target) return UI.t('noFare');
      if (wait || this.busy) return UI.t(phase);
      if (distance(player, target.parking) < 11) return UI.t('pullOver');
      return phase === 'pickup' ? UI.t('yellow') : UI.t('fare') + ' ' + yen(fare);
    },
  };
};
