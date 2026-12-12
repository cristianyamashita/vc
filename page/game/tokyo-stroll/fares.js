// Find a kerb and its matching road space together. Never put a rider on
// the deck of the museum, on a bridge or on the far side of a building.
Tokyo.taxiStop = (origin, delivery, serial) => {
  const { sin, cos, offset, clamp, distance, floor, walkable, bridge } = Tokyo;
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
  for (const { p, angle, w } of choices) {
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
          return { ...spot, angle, parking };
        }
      }
    }
  }
};

Tokyo.fares = (player, makePerson) => {
  const { T, distance, offset, bearing, clamp, floor, PI } = Tokyo;
  const wallet = 'vc.tokyoStroll.fares.v1';
  let balance = 0;
  try {
    const amount = Number(localStorage.getItem(wallet));
    if (Number.isSafeInteger(amount) && amount > 0) balance = amount;
  } catch {}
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
  const tip = new T.Mesh(new T.ConeGeometry(0.194, 0.29, 12), material);
  tip.rotation.z = PI;
  tip.position.y = -0.44;
  pin.add(ring, tip);
  marker.add(pin);
  const bay = new T.Mesh(new T.RingGeometry(1.39, 1.51, 48), material);
  bay.rotation.x = -PI / 2;
  bay.scale.x = 1.8;
  marker.add(bay);
  let nav,
    target,
    phase,
    serial = 0,
    fare = 0,
    clean = true,
    elapsed = 0,
    wait = 0;
  function set(stop, delivery) {
    target = stop;
    elapsed = wait = 0;
    rider.root.visible = !!stop && !delivery;
    seat.removeFromParent();
    if (delivery) player.car.body.add(seat);
    marker.visible = !!stop;
    if (!stop) {
      phase = null;
      return;
    }
    phase = stop.key = delivery ? 'dropoff' : 'pickup';
    material.color.set(delivery ? mint : gold);
    pin.position.set(stop.x, 2.8, stop.z);
    bay.position.set(stop.parking.x, 0.058, stop.parking.z);
    bay.rotation.set(-PI / 2, PI / 2 - stop.angle, 0, 'YXZ');
    rider.root.position.set(stop.x, floor(stop) + 0.012, stop.z);
    rider.root.rotation.y = PI / 2 - bearing(stop, stop.parking);
  }
  function request(delivery) {
    const spot = Tokyo.taxiStop(player, delivery, serial);
    if (!spot) {
      set(null);
      UI.toast('noFare');
      return;
    }
    if (delivery) {
      nav ??= Tokyo.navigation();
      nav.target(spot.parking);
      const metres = nav.from(player).length;
      fare = 500 + 90 * Math.ceil(metres / 90);
      clean = true;
    }
    set(spot, delivery);
  }
  function begin(saved) {
    const valid = (p) => p && Number.isFinite(p.x) && Number.isFinite(p.z) && !Tokyo.blocked(p);
    if (valid(saved) && valid(saved.parking) && Number.isFinite(saved.angle) && Number.isSafeInteger(saved.fare)) {
      fare = clamp(saved.fare, 0, 20000);
      serial = Number.isSafeInteger(saved.serial) && saved.serial >= 0 ? saved.serial : 0;
      clean = saved.clean === true;
      set({ ...saved }, saved.key === 'dropoff');
    } else request(false);
  }
  function snapshot() {
    if (target) return { ...target, fare, clean, serial };
  }
  function step(dt, t, rain) {
    if (!target) return;
    pin.rotation.y = -player.view;
    pin.position.y = 2.81 + 0.09 * Math.sin(3.8 * t);
    if (phase === 'pickup' || phase === 'dropoff') {
      const near = distance(player, target.parking) < 4.6 && distance(player, target) < 5.8 && !player.upper;
      wait = near && Math.abs(player.speed) < 0.35 ? wait + dt : 0;
      if (phase === 'pickup') rider.animate(t, rain, 0, false);
      if (wait < 0.45) return;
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
    p.y = floor(p) + 0.012 - 0.52 * clamp((a - 0.76) * 4.2, 0, 1);
    rider.root.rotation.y = PI / 2 - bearing(target, door) + (entering ? 0 : PI);
    rider.animate(t, 2, elapsed * 1.9, true);
    if (f < 1) return;
    if (entering) {
      request(true);
      return;
    }
    const earned = fare + (clean ? 150 : 0);
    balance += earned;
    try {
      localStorage.setItem(wallet, String(balance));
    } catch {}
    UI.toast(clean ? 'paidClean' : 'paid', yen(earned));
    serial++;
    request(false);
  }
  const yen = (n) => '¥' + n.toLocaleString('ja-JP');
  return {
    begin,
    step,
    snapshot,
    end: () => set(null),
    bump: () => {
      clean = false;
    },
    get target() {
      return target;
    },
    get phase() {
      return phase;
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
      return yen(balance);
    },
    get hint() {
      if (!target) return UI.t('noFare');
      if (wait || this.busy) return UI.t(phase);
      if (distance(player, target.parking) < 11) return UI.t('pullOver');
      return phase === 'pickup' ? UI.t('yellow') : UI.t('fare') + ' ' + yen(fare);
    },
  };
};
