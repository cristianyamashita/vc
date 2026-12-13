// Find a kerb and its matching road space together. Never put a handoff on
// the deck of the museum, on a bridge or on the far side of a building.
Tokyo.curbStop = (origin, key, serial, nav, onward) => {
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

// Start at the physical shop window. Walk its outward normal to the first
// open strip of road so the collection point is on this side of the block.
Tokyo.foodOrder = (player, serial, last, nav) => {
  const { stores, walkable, floor, offset, bearing, distance, cos, bridge } = Tokyo;
  const onward = Tokyo.navigation();
  onward.target(Tokyo.scooterStands[0]);
  const choices = [];
  stores.forEach((shop, index) => {
    if (shop.category !== 'dining' || !shop.front || index === last) return;
    const d = distance(player, shop.front);
    if (d < 26) return;
    const ahead = cos(bearing(player, shop.front) - player.angle);
    choices.push({ shop, index, score: Math.abs(d - 72) + 54 * (1 - ahead) + (shop.en ? 0 : 13) });
  });
  choices.sort((a, b) => a.score - b.score);
  let best;
  for (const { shop, index } of choices.slice(0, 48)) {
    const view = shop.normal;
    let stop;
    for (const side of [0, 1, -1, 2, -2]) {
      let kerb;
      for (let step = 0.65; step < 15; step += 0.45) {
        const q = offset(shop.front, view, step, side);
        if (bridge.near(q) || Tokyo.blocked(q, 0.14)) break;
        if (floor(q) === 0.125 && walkable(q, 0.38)) kerb = q;
        if (!kerb || floor(q) || distance(q, kerb) < 1.7 || !walkable(q, 0.55)) continue;
        const { edge, f } = Tokyo.network.snap(q);
        if (Math.min(f, 1 - f) * edge.len < 3.5 || !Tokyo.signals.canPullOver(q)) continue;
        if (distance(q, kerb) > 3.6 || Math.abs(cos(edge.angle - view)) > 0.55) break;
        const angle = edge.one || cos(edge.angle - player.angle) > 0 ? edge.angle : edge.angle + Math.PI;
        if (![-0.72, 0.72].every((d) => walkable(offset(q, angle, d), 0.43))) continue;
        stop = { ...kerb, angle, parking: q, restaurant: index };
        break;
      }
      if (stop) break;
    }
    if (!stop) continue;
    nav.target(stop.parking);
    const route = nav.from(player);
    if (!route || route.length < 20 || (best && route.length >= best.metres)) continue;
    const customer = Tokyo.curbStop({ ...stop.parking, angle: stop.angle }, 'serve', serial, nav, onward);
    if (!customer) continue;
    best = { ...stop, metres: route.length, customer };
    if (route.length < 200) break;
  }
  return best;
};

Tokyo.fares = (player, makePerson, sound, savePosition, hitPedestrian, suspended) => {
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
  function repair() {
    const car = player.car;
    if (!car) return;
    const cost = Tokyo.damage.repairCost(car);
    if (!cost) return;
    Tokyo.damage.reset(car);
    credit(-cost);
    return cost;
  }
  const outfit = [0xffb528, 0x203556, 0xb94136, 0xf7f2e9];
  const rider = makePerson(17, outfit);
  const seat = makePerson(17, outfit, true).root;
  seat.removeFromParent();
  seat.position.set(-0.93, 0.6, -0.39);
  rider.root.name = 'passenger';
  rider.root.visible = false;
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
    orders = 0,
    retryFrom,
    fare = 0,
    clean = true,
    elapsed = 0,
    wait = 0;
  function set(stop, key) {
    target = stop;
    elapsed = wait = 0;
    rider.root.visible = key === 'pickup' || key === 'serve';
    if (rider.root.visible) {
      rider.fatalHit = null;
      rider.root.rotation.z = 0;
    }
    if (player.car?.type === 'scooter') player.car.loaded.visible = key === 'serve';
    seat.removeFromParent();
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
    pin.position.set(point.x, Tokyo.terrain.elevation(point) + 2.8, point.z);
    bay.position.set(stop.parking.x, Tokyo.terrain.elevation(stop.parking) + 0.058, stop.parking.z);
    bay.rotation.set(-PI / 2, PI / 2 - stop.angle, 0, 'YXZ');
    rider.root.position.set(stop.x, Tokyo.terrain.ground(stop) + 0.012, stop.z);
    rider.root.rotation.y = PI / 2 - bearing(stop, stop.parking);
  }
  function nextOrder(last) {
    nav ??= Tokyo.navigation();
    const job = Tokyo.foodOrder(player, orders, last, nav);
    if (!job) {
      retryFrom = { x: player.x, z: player.z };
      set(null);
      return;
    }
    retryFrom = null;
    // Lock both legs and the quoted payout at dispatch.
    fare = 350 + 70 * Math.ceil((job.metres + job.customer.metres) / 100);
    set(job, 'collect');
  }
  function foodStep(dt, t, rain) {
    if (phase === 'serve') rider.animate(t, rain, 0, false);
    wait = stopped() ? wait + dt : 0;
    if (wait < 0.6) return;
    player.speed = 0;
    if (phase === 'collect') {
      set({ ...target.customer, restaurant: target.restaurant }, 'serve');
      UI.toast('mealTaken');
    } else {
      credit(fare);
      UI.toast('mealPaid', yen(fare));
      orders++;
      nextOrder(target.restaurant);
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
    set(spot, key);
  }
  function begin(saved) {
    const valid = (p) => p && Number.isFinite(p.x) && Number.isFinite(p.z) && !Tokyo.blocked(p);
    const taxi = player.car.type === 'taxi';
    const validStop = (s) => valid(s) && valid(s.parking) && Number.isFinite(s.angle);
    const count = Number.isSafeInteger(saved?.serial) && saved.serial >= 0 ? saved.serial : 0;
    if (player.car.type === 'scooter') {
      if (
        validStop(saved) &&
        Number.isSafeInteger(saved.fare) &&
        saved.fare > 0 &&
        saved.fare <= 20000 &&
        Tokyo.stores[saved.restaurant]?.category === 'dining' &&
        (saved.key === 'serve' || (saved.key === 'collect' && validStop(saved.customer)))
      ) {
        fare = saved.fare;
        orders = count;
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
      serial = count;
      clean = saved.clean === true;
    } else deliveries = count;
    set({ ...saved }, saved.key);
  }
  function snapshot() {
    if (phase === 'collect' || phase === 'serve') return { ...target, fare, serial: orders };
    if (phase === 'deliver') return { ...target, fare, serial: deliveries };
    if (target) return { ...target, fare, clean, serial };
  }
  function stopped() {
    return (
      !player.upper &&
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
  function step(dt, t, rain) {
    // The waiting customer is a separate pedestrian, outside the street crowd.
    if (rider.root.visible && (phase === 'pickup' || phase === 'serve' || rider.fatalHit)) {
      if (hitPedestrian(rider, t)) {
        if (target) {
          set(null);
          rider.root.visible = true;
        }
        return;
      }
    }
    // Keep the passenger or food on board and the trip in the save, but
    // give the GPS to the pursuit and never pay while the player is wanted.
    if (suspended()) {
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
    snapshot,
    payDelivery,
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
        if (distance(player, target.parking) < 10) return UI.t('pullOver');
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
