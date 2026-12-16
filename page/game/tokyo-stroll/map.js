Tokyo.map = (life, travel, stream, firstPerson) => {
  const { t, $ } = UI,
    { floor, blocked, distance, offset, bearing, delta, tower, PI } = Tokyo;
  const player = life.player;
  // Snap each starting point to a stretch where a car and a pedestrian can
  // both fit. Bearings are independent of vector tile line direction.
  function parkingAt(p, angle, side) {
    for (const d of [2.65, 3.25, 4.25, 5.25]) {
      const parking = offset(p, angle, d > 4.25 ? 1 : 3, -side * d);
      const clear = [-1.5, 0, 1.5].every((k) => {
        const q = offset(parking, angle, k);
        return (
          !floor(q) && !floor(offset(q, angle, 0, 0.94)) && !floor(offset(q, angle, 0, -0.94)) && !blocked(q, 1)
        );
      });
      if (clear) return parking;
    }
  }
  function place(key, x, z, angle, side = 1, pitch = 0) {
    const start = { x, z };
    for (let s = 0; s < 45; s++)
      for (const sign of [-1, 1]) {
        const p = offset(start, angle, s * sign);
        if (!floor(p) || blocked(p, 0.45) || blocked(offset(p, angle, -3.8), 0.35)) continue;
        const parking = parkingAt(p, angle, side);
        if (parking) return { ...p, angle, parking, key, pitch };
      }
    throw new Error('No starting position at ' + key);
  }
  // The numbered marker belongs on the landmark. Start on its approach
  // with a separate sight line, leaving the car parallel to the kerb.
  const landmarks = [
    { ...place('ryogoku', -824, 817.6, -1.48, -1, 0.05), lookAt: { x: -846, z: 802 }, point: { x: -816, z: 799 } },
    { ...place('kokugikan', -898, 645, 0.236, -1, 0.13), lookAt: Tokyo.arena, point: Tokyo.arena },
    {
      ...place('yokoami', -441.8, 422, -0.069, -1, 0.12),
      lookAt: { x: -542, z: 430 },
      point: { x: -521, z: 410 },
    },
    {
      ...place('honjo', 238, -140, Math.PI - 0.065, 1, 0.05),
      lookAt: { x: 233, z: -118 },
      point: { x: 228, z: -120 },
    },
    {
      ...place('azuma', -268.33, -797.51, 2.183, -1, 0.28),
      lookAt: { x: -134, z: -776 },
      point: { x: -255, z: -776 },
    },
    place('towerView', 880.3, 265, -0.073, 1, 0.08),
    { ...place('skytree', 800, -714.5, 1.469, -1, 0.89), lookAt: tower, point: tower },
    {
      ...place('brastel', -675.8, 210, 3.61, 1, 0.593),
      lookAt: { x: -669.9, z: 231 },
      point: { x: -663, z: 237 },
      quickTravel: false,
    },
    { ...place('olinas', 1149, 351, 3.07, 1, 0.584), lookAt: { x: 1210, z: 295 }, point: { x: 1215, z: 302 } },
    { ...place('castalia', 263.6, 34, -0.069, 1, 0.568), lookAt: { x: 236, z: 34.8 }, point: { x: 229, z: 35 } },
    {
      ...place('basudev', -387.45, 898, -0.07, 1, 0.268),
      lookAt: { x: -383, z: 897.8 },
      point: { x: -381, z: 898 },
      quickTravel: false,
    },
    // A car stays on the perimeter road when the arrival itself is in the park.
    {
      ...Tokyo.landing({ x: 1260, z: 508 }, 0),
      key: 'kinshi',
      lookAt: { x: 1274.55, z: 497.35 },
      point: { x: 1274.55, z: 497.35 },
      pitch: 0.089,
    },
    {
      ...Tokyo.landing(Tokyo.museum.point(48, 128), 0),
      key: 'museum',
      point: Tokyo.museum.point(0, 0),
      lookAt: Tokyo.museum.point(2, 58),
      pitch: 0.31,
    },
    {
      ...Tokyo.landing(Tokyo.asakusa.point(0, 16), -Tokyo.asakusa.yaw),
      key: 'sensoji',
      point: Tokyo.asakusa.origin,
      lookAt: Tokyo.asakusa.origin,
      pitch: 0.22,
    },
  ];
  // Only numbered shortcuts appear on the plan. Keep all storefronts and existing links usable.
  const places = landmarks.filter((p) => p.quickTravel !== false);
  const brastel = landmarks.find((p) => p.key === 'brastel');
  brastel.parking = offset(brastel, brastel.angle, -3.04, -2.65);
  for (const p of landmarks) {
    const shop = Tokyo.stores.find((s) => s.model === p.key);
    if (shop) shop.arrival = p;
  }
  const home = landmarks.find((p) => p.key === 'towerView');
  const skytree = landmarks.find((p) => p.key === 'skytree');
  const { west, north, south, east } = district,
    sheet = document.createElement('canvas');
  const scale = 1.5,
    width = east - west,
    height = south - north;
  sheet.width = width * scale;
  sheet.height = height * scale;
  const c = sheet.getContext('2d');
  c.scale(scale, scale);
  c.translate(-west, -north);
  c.fillStyle = '#314459';
  c.fillRect(west, north, width, height);
  function path(ctx, points) {
    ctx.moveTo(points[0].x, points[0].z);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].z);
  }
  function areas(list, color) {
    c.fillStyle = color;
    for (const { ring, holes } of list) {
      c.beginPath();
      path(c, ring);
      for (const r of holes) path(c, r);
      c.fill('evenodd');
    }
  }
  areas(Tokyo.parks, '#37695a');
  areas(Tokyo.water, '#2487ac');
  areas(Tokyo.houses, '#485c70');
  c.lineJoin = 'round';
  c.lineCap = 'round';
  for (const routes of [Tokyo.paths, Tokyo.rails, Tokyo.routes]) {
    for (const route of routes) {
      c.strokeStyle =
        route.w >= 7 ? '#d4dfe1' : route.w ? '#92a6bb' : routes === Tokyo.rails ? '#24323e' : '#697f83';
      c.lineWidth = route.w || (routes === Tokyo.rails ? 3 : 1.28);
      c.beginPath();
      path(c, route.points);
      c.stroke();
    }
  }
  for (const r of Tokyo.express.tracks) {
    c.strokeStyle = r.ramp ? '#6dc995' : '#21805f';
    c.lineWidth = r.half * 2;
    c.beginPath();
    path(c, r.points);
    c.stroke();
  }
  c.strokeStyle = '#7eb6da';
  c.lineWidth = 1.12;
  for (const section of Tokyo.riverWalls) {
    c.beginPath();
    path(c, section);
    c.stroke();
  }
  c.strokeStyle = '#182727';
  for (const fence of Tokyo.kokugikan.fences) {
    c.beginPath();
    path(c, fence.map(([u, v]) => Tokyo.kokugikan.point(u, v)));
    c.stroke();
  }
  for (const run of [...Tokyo.yasuda.walls, ...Tokyo.doaiSite.boundaries]) {
    c.beginPath();
    path(c, run);
    c.stroke();
  }
  c.strokeStyle = '#ffbb76';
  c.lineWidth = 2;
  c.setLineDash([8, 7]);
  c.strokeRect(Tokyo.west, Tokyo.north, Tokyo.east - Tokyo.west, Tokyo.south - Tokyo.north);
  function arrow(ctx, x, y, r, a, color = '#22e3bf') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#102439';
    ctx.lineWidth = 0.22 * r;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(0.75 * r, r);
    ctx.lineTo(0, 0.62 * r);
    ctx.lineTo(-0.75 * r, r);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }
  function dot(ctx, x, y, r, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * PI);
    ctx.fill();
  }
  const mini = $('mini'),
    m = mini.getContext('2d');
  const plan = $('plan'),
    g = plan.getContext('2d');
  const mid = plan.width / 2,
    centerX = (east + west) / 2,
    centerZ = (north + south) / 2;
  let unit, focusX, focusZ, zoomLevel;
  const mx = (x) => mid + (x - focusX) * unit,
    my = (z) => mid + (z - focusZ) * unit;
  function centerMap(x, z) {
    const r = mid / unit;
    focusX = Tokyo.clamp(x, west + r, east - r);
    focusZ = r >= height / 2 ? centerZ : Tokyo.clamp(z, north + r, south - r);
  }
  function changeZoom(step, x = mid, y = mid) {
    const next = Tokyo.clamp(zoomLevel + step, 0, 5);
    const dx = (x - mid) / unit,
      dz = (y - mid) / unit;
    zoomLevel = next;
    unit = (plan.width / width) * 2 ** zoomLevel;
    centerMap(focusX + dx - (x - mid) / unit, focusZ + dz - (y - mid) / unit);
    drawPlan();
  }
  $('zoomIn').onclick = () => (zoomLevel === 0 ? changeZoom(1, mx(player.x), my(player.z)) : changeZoom(1));
  $('zoomOut').onclick = () => changeZoom(-1);
  $('trace').onchange = () => {
    $('jumpHint').hidden = $('trace').checked;
  };
  const navigation = Tokyo.navigation();
  let destination,
    manualJob,
    routed,
    driving,
    guide,
    arrived = false;
  function navigate(place) {
    if (place && Tokyo.isTesla(player.car)) {
      if ($('atlas').open) $('atlas').close();
      if (!life.pilot.start(place)) return;
      guide = life.pilot.guide();
      arrived = false;
      manualJob = destination = null;
      player.store = null;
      routed = null;
      return;
    }
    // A GPS pin overrides a stolen car's handoff only for this trip.
    manualJob = place && life.fares.phase === 'deliver' ? life.fares.target : null;
    destination = place;
    player.store = place?.store;
    routed = null;
    arrived = false;
    if ($('atlas').open) $('atlas').close();
  }
  function directions(ctx, x, z, radius, scale) {
    if (scale < 1.4) return;
    ctx.save();
    ctx.strokeStyle = '#233b56';
    ctx.lineWidth = Math.max(0.5, 2.2 / scale);
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.beginPath();
    const size = Math.min(1.9, 4 / scale);
    for (const { a, b, len, one, angle } of Tokyo.network.edges) {
      if (
        !one ||
        len < 23 ||
        Math.abs((a.x + b.x) / 2 - x) > radius + len / 2 ||
        Math.abs((a.z + b.z) / 2 - z) > radius + len / 2
      )
        continue;
      const step = len / Math.ceil(len / 83);
      for (let s = step / 2; s < len; s += step) {
        const p = offset(a, angle, s);
        const tip = offset(p, angle, 2.1 * size);
        const tail = offset(p, angle, -2.1 * size);
        const left = offset(p, angle, 0.55 * size, -size);
        const right = offset(p, angle, 0.55 * size, size);
        ctx.moveTo(tail.x, tail.z);
        ctx.lineTo(tip.x, tip.z);
        ctx.moveTo(left.x, left.z);
        ctx.lineTo(tip.x, tip.z);
        ctx.lineTo(right.x, right.z);
      }
    }
    ctx.stroke();
    ctx.restore();
  }
  function route(ctx, width) {
    if (!guide || arrived || (life.pursuit.wanted && !life.fares.target)) return;
    ctx.beginPath();
    path(ctx, guide.points);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#102537';
    ctx.lineWidth = width * 1.48;
    ctx.stroke();
    ctx.strokeStyle = ['pickup', 'collect'].includes(life.fares.phase) ? '#ffca49' : '#54edd2';
    ctx.lineWidth = width;
    ctx.stroke();
    // Keep the order visible on loops, even when the pin is behind the car.
    ctx.beginPath();
    ctx.strokeStyle = '#13384a';
    ctx.lineWidth = width * 0.28;
    for (let i = 1; i < guide.points.length; i++) {
      const a = guide.points[i - 1],
        b = guide.points[i];
      const len = distance(a, b),
        angle = bearing(a, b);
      if (len < width * 4) continue;
      const step = len / Math.ceil(len / (width * 16));
      for (let s = step / 2; s < len; s += step) {
        const left = offset(a, angle, s - width * 0.35, -width * 0.32);
        const tip = offset(a, angle, s + width * 0.3);
        const right = offset(a, angle, s - width * 0.35, width * 0.32);
        ctx.moveTo(left.x, left.z);
        ctx.lineTo(tip.x, tip.z);
        ctx.lineTo(right.x, right.z);
      }
    }
    ctx.stroke();
    dot(ctx, guide.end.x, guide.end.z, width * 1.5, '#ffcc63');
  }
  // Offset the stands on the overview so their pins don't cover landmark buttons.
  const scooterPins = [];
  function markers(ctx, project, r) {
    if (ctx === g) scooterPins.length = 0;
    if (!player.car && !life.pursuit.wanted) {
      if (ctx === m) {
        for (const bike of life.bicycles) {
          if (!bike.g.visible || distance(player, bike) > 63 || distance(player, bike) < 6) continue;
          const [x, y] = project(bike);
          dot(m, x, y, r * 0.77, '#102439');
          m.drawImage(UI.badges.bicycle, x - r * 0.67, y - r * 0.67, r * 1.34, r * 1.34);
        }
      }
      for (const bike of life.scooters) {
        if (ctx === m && (!bike.g.visible || distance(player, bike) > 63 || distance(player, bike) < 8)) continue;
        const [u, v] = project(bike);
        let x = u,
          y = v;
        if (ctx === g) {
          if (u < 0 || v < 0 || u > plan.width || v > plan.height) continue;
          const overlaps = () =>
            places.some((p) => Math.hypot(mx((p.point || p).x) - x, my((p.point || p).z) - y) < 59) ||
            Math.hypot(mx(player.x) - x, my(player.z) - y) < 49;
          for (let i = 0; i < 8 && overlaps(); i++) {
            x = u + 68 * Math.cos((PI * i) / 4);
            y = v + 68 * Math.sin((PI * i) / 4);
          }
          if (x !== u || y !== v) {
            ctx.beginPath();
            ctx.moveTo(u, v);
            ctx.lineTo(x, y);
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#102439';
            ctx.stroke();
          }
          scooterPins.push({ x, y, bike });
        }
        dot(ctx, x, y, r * 0.84, '#102439');
        ctx.drawImage(UI.badges.courier, x - r * 0.72, y - r * 0.72, 1.44 * r, 1.44 * r);
      }
    }
    const target = life.pilot.destination || (manualJob ? destination : life.fares.target);
    if (target) {
      const [x, y] = project(
        (life.pilot.active || player.express) && guide
          ? guide.end
          : manualJob || target.key === 'deliver'
            ? target.parking
            : target,
      );
      const color = ['pickup', 'collect'].includes(target.key) ? '#ffcd54' : '#50f3c4';
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = '#102439';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-r, -r * 1.5);
      ctx.lineTo(r, -r * 1.5);
      ctx.fill();
      dot(ctx, 0, -r * 1.6, r * 1.18, '#102439');
      dot(ctx, 0, -r * 1.6, r, color);
      ctx.fillStyle = '#102439';
      if (target.key === 'pickup') {
        dot(ctx, 0, -r * 1.88, r * 0.31, '#102439');
        ctx.beginPath();
        ctx.arc(0, -r * 1.04, r * 0.53, Math.PI, Math.PI * 2);
        ctx.fill();
      } else if (UI.badges[target.key]) {
        ctx.drawImage(UI.badges[target.key], -r, -2.6 * r, 2 * r, 2 * r);
      } else {
        ctx.fillRect(-0.37 * r, -2.23 * r, 0.14 * r, 1.28 * r);
        ctx.fillRect(-0.27 * r, -2.23 * r, 0.78 * r, 0.65 * r);
      }
      ctx.restore();
    }
    for (const unit of life.pursuit.units) {
      const [x, y] = project(unit);
      dot(ctx, x, y, r * 0.82, '#102439');
      dot(ctx, x, y, r * 0.64, '#ff4457');
      dot(ctx, x, y, r * 0.27, '#fff');
    }
  }
  const bookmarks = Tokyo.bookmarks(life, firstPerson, travel, navigate, drawPlan);
  const savedPins = [];
  const pinAt = (x, y) => savedPins.find((p) => Math.hypot(p.x - x, p.y - y) < 25);
  const tip = $('bookmark-tip');
  function drawBookmarks() {
    tip.hidden = true;
    savedPins.length = 0;
    for (const entry of bookmarks.entries) {
      const u = mx(entry.x),
        v = my(entry.z);
      if (u < 0 || v < 0 || u > plan.width || v > plan.height) continue;
      // Keep nearby views individually selectable, including two levels of a bridge.
      for (let i = 0; i < 8; i++) {
        const x = u + 65 * Math.sin(i * PI / 4),
          y = v - 65 * Math.cos(i * PI / 4);
        if (x < 24 || y < 24 || x > plan.width - 24 || y > plan.height - 24) continue;
        if (
          places.some((p) => Math.hypot(mx((p.point || p).x) - x, my((p.point || p).z) - y) < 55) ||
          scooterPins.some((p) => Math.hypot(p.x - x, p.y - y) < 51) ||
          savedPins.some((p) => Math.hypot(p.x - x, p.y - y) < 50)
        ) continue;
        savedPins.push({ x, y, entry });
        g.beginPath();
        g.moveTo(u, v);
        g.lineTo(x, y);
        g.strokeStyle = '#ffcd54';
        g.lineWidth = 4;
        g.stroke();
        dot(g, u, v, 6, '#ffcd54');
        dot(g, x, y, 24, '#102439');
        dot(g, x, y, 20, '#ffcd54');
        arrow(g, x, y, 13, entry.view, '#102439');
        break;
      }
    }
  }
  function gatePin(r) {
    // Split markers sharing a toll gate in opposite directions at low zoom.
    const other = Tokyo.express.entries.find((o) => o !== r && distance(o.mouth, r.mouth) * unit < 62);
    const shift = other ? (r.mouth.x > other.mouth.x ? 31 : -31) : 0;
    return [mx(r.mouth.x) + shift, my(r.mouth.z)];
  }
  function drawPlan() {
    $('zoomOut').disabled = zoomLevel === 0;
    $('zoomIn').disabled = zoomLevel === 5;
    g.fillStyle = '#1b2c40';
    g.fillRect(0, 0, plan.width, plan.height);
    g.drawImage(sheet, mx(west), my(north), width * unit, height * unit);
    g.save();
    g.translate(mx(0), my(0));
    g.scale(unit, unit);
    directions(g, focusX, focusZ, mid / unit, unit);
    route(g, 6 / unit);
    g.restore();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 28px sans-serif';
    places.forEach((p, i) => {
      const x = mx((p.point || p).x),
        y = my((p.point || p).z);
      if (distance(player, p) < 48) dot(g, x, y, 34, '#fff0ba');
      dot(g, x, y, 28, '#102334');
      dot(g, x, y, 24, '#69e2c4');
      g.fillStyle = '#132334';
      g.fillText(i + 1, x, y + 1);
    });
    const nearby = places.findIndex((p) => distance(player, p) < 48);
    const nearPin = places.some((p) => distance(player, p.point || p) * unit < 39);
    if (!nearPin || life.fares.target || life.pursuit.wanted)
      arrow(g, mx(player.x), my(player.z), 20, player.view);
    markers(g, (p) => [mx(p.x), my(p.z)], 28);
    drawBookmarks();
    if (!$('ramps').hidden) {
      Tokyo.express.entries.forEach((r, i) => {
        const [x, y] = gatePin(r);
        g.fillStyle = '#ffffff';
        g.fillRect(Math.min(x, mx(r.mouth.x)), y - 2, Math.abs(x - mx(r.mouth.x)), 4);
        dot(g, x, y, 29, '#fff');
        dot(g, x, y, 25, '#00743f');
        g.fillStyle = 'white';
        g.fillText(String.fromCharCode(65 + i), x, y + 1);
      });
    }
    if (life.drone.active) arrow(g, mx(life.drone.x), my(life.drone.z), 22, life.drone.view);
    [...$('places').children].forEach((el, i) => el.classList.toggle('here', i === nearby));
  }
  const directory = Tokyo.directory(life, travel, parkingAt, drawPlan, sheet, plan, navigate);
  function startRamp(r) {
    const car = player.car?.type === 'bicycle' ? null : player.car;
    if (life.fares.busy) return;
    const q = Tokyo.express.pose(r);
    const saved = car ? { id: life.cars.indexOf(car), dents: car.dents, bike: car.spec?.id } : { id: 0 };
    const hacked = life.pilot.hacked;
    travel({
      ...q,
      view: q.angle,
      pitch: 0,
      driving: true,
      vehicle: { ...q, ...saved },
      trip: car ? life.fares.snapshot() : null,
    });
    if (Tokyo.isTesla(car)) life.pilot.hacked = hacked;
  }
  $('motorways').onclick = () => {
    directory.mode(false);
    $('destinations').setAttribute('aria-pressed', 'false');
    $('motorways').setAttribute('aria-pressed', 'true');
    $('travel-panel').hidden = $('jumpHint').hidden = true;
    const list = $('ramps');
    list.hidden = false;
    list.replaceChildren();
    zoomLevel = 0;
    unit = plan.width / width;
    centerMap(centerX, centerZ);
    Tokyo.express.entries.forEach((r, i) => {
      const button = document.createElement('button');
      const line = document.createElement('span');
      line.textContent =
        String.fromCharCode(65 + i) +
        '  ' +
        Tokyo.express.label(r.name) +
        ' → ' +
        Tokyo.express.label(r.road.name);
      const tag = document.createElement('small');
      tag.textContent = t(r.extra ? 'extraRamp' : 'mappedRamp');
      button.append(line, tag);
      button.onclick = () => startRamp(r);
      button.disabled = life.fares.busy;
      list.append(button);
    });
    drawPlan();
  };
  function open() {
    if ($('atlas').open) return;
    const tesla = Tokyo.isTesla(player.car);
    $('trace').checked = tesla;
    $('directions').querySelector('strong').textContent = t(tesla ? 'traceAuto' : 'trace');
    $('auto-job').hidden = life.fares.phase !== 'deliver';
    $('jumpHint').hidden = tesla;
    zoomLevel = 0;
    unit = plan.width / width;
    if (!tesla && !manualJob && life.fares.target && (life.fares.phase === 'deliver' || player.car?.type === 'scooter')) {
      // Fit the whole route, including any detour around a one-way block.
      const { parking } = life.fares.target;
      const b = Tokyo.bounds([player, parking, ...(guide?.points || [])]);
      const span = Math.max(b.right - b.left, b.bottom - b.top);
      while (zoomLevel < 5 && 2 * span * unit < plan.width * 0.74) {
        unit *= 2;
        zoomLevel++;
      }
      centerMap(b.x, b.z);
    } else centerMap(centerX, centerZ);
    bookmarks.open();
    directory.mode(false);
    $('atlas').showModal();
  }
  places.forEach((p, i) => {
    const button = document.createElement('button');
    button.innerHTML = '<b>' + (i + 1) + '</b><span data-t="' + p.key + '">' + t(p.key) + '</span>';
    const address = {
      olinas: 'Taihei 4-1-2 · 太平四丁目1-2',
      castalia: 'Honjo 3-7-11 · 本所三丁目7-11',
    }[p.key];
    if (address) button.title = address;
    button.onclick = () => {
      if ($('trace').checked) return navigate(p);
      $('atlas').close();
      travel(p);
    };
    $('places').append(button);
  });
  const cursor = (e) => {
    const box = plan.getBoundingClientRect();
    return {
      x: ((e.clientX - box.left) * plan.width) / box.width,
      y: ((e.clientY - box.top) * plan.height) / box.height,
    };
  };
  let drag;
  plan.onwheel = (e) => {
    if (!$('shops').hidden) return;
    e.preventDefault();
    const { x, y } = cursor(e);
    changeZoom(e.deltaY < 0 ? 1 : -1, x, y);
  };
  plan.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    plan.setPointerCapture(e.pointerId);
    drag = { ...cursor(e), id: e.pointerId, focusX, focusZ };
  };
  plan.onpointerleave = () => (tip.hidden = true);
  plan.onpointermove = (e) => {
    if (!$('shops').hidden) return;
    const { x, y } = cursor(e);
    if (!drag) {
      const pin = pinAt(x, y);
      tip.hidden = !pin;
      if (pin) {
        tip.textContent = pin.entry.name;
        tip.style.left = Tokyo.clamp((100 * pin.x) / plan.width, 29, 71) + '%';
        tip.style.top = (100 * pin.y) / plan.height + '%';
        tip.style.transform = pin.y < 150 ? 'translate(-50%, 17px)' : 'translate(-50%, calc(-100% - 17px))';
      }
      return;
    }
    if (drag.id !== e.pointerId) return;
    if (Math.hypot(x - drag.x, y - drag.y) > 12) drag.moved = true;
    if (!drag.moved) return;
    centerMap(drag.focusX - (x - drag.x) / unit, drag.focusZ - (y - drag.y) / unit);
    drawPlan();
  };
  plan.onlostpointercapture = () => (drag = null);
  plan.onpointerup = (e) => {
    if (!drag || drag.id !== e.pointerId || drag.moved) return;
    const { x, y } = cursor(e);
    if (!$('shops').hidden) return directory.click(x, y, jump);
    if (!$('ramps').hidden) {
      const r = Tokyo.express.entries.find((r) => {
        const [u, v] = gatePin(r);
        return Math.hypot(u - x, v - y) < 31;
      });
      if (r) startRamp(r);
      return;
    }
    if (!life.pilot.active && $('trace').checked && life.fares.phase === 'deliver' && !manualJob) {
      const goal = life.fares.target.parking;
      if (Math.hypot(mx(goal.x) - x, my(goal.z) - y) < 15) return $('auto-job').click();
    }
    const saved = pinAt(x, y);
    if (saved) return bookmarks.select(saved.entry);
    const bike = scooterPins.find((p) => Math.hypot(p.x - x, p.y - y) < 24)?.bike;
    if (bike) {
      if ($('trace').checked) return jump(bike);
      const { angle, upper, dents } = bike;
      const q = Tokyo.landing(offset(bike, angle, -2.25, 1.05), angle, stream);
      if (q)
        travel({
          x: q.x,
          z: q.z,
          angle,
          upper,
          lookAt: bike,
          firstPerson: true,
          pitch: -0.23,
          vehicle: {
            x: bike.x, z: bike.z, angle, upper, dents,
            hasDriver: bike.hasDriver, id: life.cars.indexOf(bike),
          },
          trip: bike.delivery,
        });
      return;
    }
    const index = places.findIndex((p) => Math.hypot(mx((p.point || p).x) - x, my((p.point || p).z) - y) < 30);
    if (index !== -1) return $('places').children[index].click();
    const target = { x: focusX + (x - mid) / unit, z: focusZ + (y - mid) / unit };
    jump(target);
  };
  function jump(target) {
    if (target.z < north || target.z > south) return;
    if (Tokyo.isTesla(player.car) && $('trace').checked && $('shops').hidden)
      return navigate({ ...target, key: 'custom', parking: target });
    const arrival = Tokyo.landing(target, player.view, $('trace').checked && $('shops').hidden ? null : stream);
    if (!arrival) return UI.toast('edge');
    if ($('trace').checked && $('shops').hidden) return navigate(arrival);
    travel(arrival);
  }
  $('map').onclick = $('locator').onclick = $('goal').onclick = open;
  $('google-maps').onclick = $('atlas-google-maps').onclick = () => {
    const { lat, lon } = Tokyo.coordinates(life.drone.active ? life.drone : player);
    const query = lat.toFixed(7) + '%2C' + lon.toFixed(7);
    window.open('https://www.google.com/maps/search/?api=1&query=' + query, '_blank', 'noopener,noreferrer');
  };
  for (const id of ['tesla', 'cybertruck']) $(id).onclick = () => travel(linked(id));
  $('auto-job').onclick = () => navigate(Tokyo.isTesla(player.car) ? life.fares.target : null);
  $('rank').onclick = () => travel(linked('taxi'));
  $('eats').onclick = () => travel(linked('eats'));
  $('cycle').onclick = () => {
    const nearby = [...life.bicycles].sort((a, b) => distance(player, a) - distance(player, b));
    for (const bike of nearby) {
      const { x, z, upper } = bike;
      stream(bike);
      // Prefer a clear stretch of pavement over a bike facing a wall.
      const angle = [bike.angle, bike.angle + PI].find((a) => {
        for (let s = -0.55; s < 14; s += 0.45) {
          const point = offset(bike, a, s);
          if (!Tokyo.walkable(point, 0.4) || floor(point) > 0.15 || Tokyo.express.underRamp(point)) return false;
        }
        return true;
      });
      if (angle === undefined) continue;
      const approaches = [-1.12, 1.12, -0.85, 0.85].map((side) => offset(bike, angle, -0.65, side));
      approaches.sort((a, b) => floor(b) - floor(a));
      for (const q of approaches) {
        if (!Tokyo.walkable(q, 0.38)) continue;
        return travel({
          ...q, angle, upper, lookAt: bike, pitch: -0.16, firstPerson: false,
          vehicle: { x, z, angle, upper, hasDriver: false, id: life.cars.indexOf(bike) },
        });
      }
    }
    UI.toast('noRoute');
  };
  function location(player) {
    if (distance(player, Tokyo.policeStation) < 32) return t('policeStation');
    const nearby = landmarks.find((p) => distance(player, p) < 48);
    if (nearby) return t(nearby.key);
    if (Tokyo.museum.onDeck(player)) return t('museum');
    if (player.x > 1174 && player.x < 1419 && player.z > 201 && player.z < 337) return t('olinas');
    if (player.x > 1172 && player.x < 1433 && player.z > 344 && player.z < 547) return t('kinshi');
    if (distance(player, tower) < 105) return t('skytree');
    if (distance(player, Tokyo.arena) < 95) return t('kokugikan');
    if (Tokyo.street(player)?.name === 'タワービュー通り') return t('towerView');
    return directory.label(Tokyo.neighbourhood(player));
  }
  function shops(ctx, w, h, zoom) {
    const targets = [];
    const cr = Math.cos(player.view),
      sr = Math.sin(player.view);
    for (const store of Tokyo.stores) {
      const dx = (store.x - player.x) * zoom,
        dz = (store.z - player.z) * zoom;
      if (Math.abs(dx) > w || Math.abs(dz) > w) continue;
      const x = w / 2 + dx * cr + dz * sr,
        y = h / 2 + dz * cr - dx * sr;
      if (x < 0 || x > w || y < 0 || y > h) continue;
      const active = store === player.store;
      dot(ctx, x, y, active ? 10 : 6, '#112f40');
      dot(ctx, x, y, active ? 8 : 4, active ? '#ffdb63' : '#76e8cd');
      targets.push({ x, y, store, d: active ? -1 : dx * dx + dz * dz });
    }
    targets.sort((a, b) => a.d - b.d);
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    let last;
    for (const { x, y, store, d } of targets) {
      const label = directory.label(store);
      const width = Math.min(ctx.measureText(label).width + 18, 181);
      const u = Tokyo.clamp(x, width / 2 + 4, w - width / 2 - 4),
        v = y > 45 ? y - 25 : y + 25;
      if (
        (last && Math.abs(v - last) < 42) ||
        (Math.abs(u - w / 2) < width / 2 + 21 && Math.abs(v - h / 2) < 39) ||
        (u + width / 2 > w - 65 && v < 76)
      )
        continue;
      ctx.fillStyle = '#102236e8';
      ctx.beginPath();
      ctx.roundRect(u - width / 2, v - 16, width, 32, 6);
      ctx.fill();
      ctx.fillStyle = d < 0 ? '#ffdb63' : '#e7fff8';
      ctx.fillText(label, u, v, width - 16);
      if (last) break;
      last = v;
    }
    ctx.textBaseline = 'alphabetic';
  }
  function draw() {
    const flying = life.drone.active;
    const focus = flying ? life.drone : player;
    const { x, z, view } = focus;
    if (manualJob && manualJob !== life.fares.target) {
      manualJob = destination = null;
      player.store = null;
    }
    const job = manualJob ? null : life.fares.target;
    const request = life.pilot.destination || job || destination || skytree;
    if (routed !== request || driving !== !!player.car) {
      routed = request;
      driving = !!player.car;
      navigation.target(request.parking, driving);
      arrived = false;
    }
    guide = player.express
      ? Tokyo.express.itinerary(player.express)
      : life.pilot.guide() || navigation.from(player);
    // Along a divided street, the opposite lane may be a long detour by
    // road even though the arrival point is just across the crossing.
    const closeToGoal =
      !player.express && !job && !!guide && (distance(player, guide.end) < 11 || distance(player, request) < 6);
    if (destination && closeToGoal && !arrived) UI.toast('arrived');
    arrived = closeToGoal;
    const w = mini.width,
      h = mini.height;
    m.fillStyle = '#192734';
    m.fillRect(0, 0, w, h);
    m.save();
    m.translate(w / 2, h / 2);
    m.rotate(-view);
    const zoom = flying ? 160 / (80 + focus.y) : player.car ? 1.52 : 2.46;
    m.scale(zoom, zoom);
    m.drawImage(sheet, west - x, north - z, width, height);
    m.save();
    m.translate(-x, -z);
    if (!flying) {
      directions(m, x, z, Math.hypot(w, h) / (2 * zoom), zoom);
      route(m, 8 / zoom);
    }
    m.restore();
    for (const car of player.express ? life.motorists : life.cars)
      if (car !== player.car && car.g.visible) {
        if (Tokyo.twoWheels(car)) continue;
        dot(m, car.x - x, car.z - z, 4.1, '#1b2a38');
        dot(m, car.x - x, car.z - z, 3.15, '#ffcd78');
      }
    dot(m, tower.x - x, tower.z - z, 7, '#f7bc62');
    m.restore();
    if (!flying && !job && !life.pursuit.wanted) shops(m, w, h, zoom);
    arrow(m, w / 2, h / 2, 22, 0);
    const project = (p) => {
      const dx = (p.x - x) * zoom,
        dz = (p.z - z) * zoom;
      const u = dx * Math.cos(view) + dz * Math.sin(view),
        v = dz * Math.cos(view) - dx * Math.sin(view);
      const k = Math.max(1, Math.abs(u) / (w / 2 - 25), Math.abs(v) / (h / 2 - 60));
      return [w / 2 + u / k, h / 2 + v / k];
    };
    if (flying && distance(focus, player) * zoom > 26) {
      const [u, v] = project(player);
      dot(m, u, v, 16, '#172733');
      m.fillStyle = '#ffdc80';
      m.textAlign = 'center';
      m.font = 'bold 20px sans-serif';
      m.fillText('H', u, v + 7);
    } else if (!flying) markers(m, project, 21);
    m.save();
    m.translate(w - 34, 34);
    dot(m, 0, 0, 23, '#0b192adc');
    m.rotate(-view);
    m.fillStyle = '#fff';
    m.textAlign = 'center';
    m.font = 'bold 19px sans-serif';
    m.fillText('N', 0, 10);
    m.fillStyle = '#f56758';
    m.beginPath();
    m.moveTo(-5, -10);
    m.lineTo(0, -20);
    m.lineTo(5, -10);
    m.fill();
    m.restore();
    $('location').textContent = location(focus);
    if (flying) return;
    // Use the car's heading, independent of the player's look direction.
    // Do not flag parking manoeuvres, sidewalks or the crossing itself.
    const first = guide?.points[0];
    const start = driving && !player.express && (first?.edge ? first : Tokyo.network.snap(player));
    const wrongWay =
      driving &&
      !player.express &&
      player.speed > 1.5 &&
      start.edge.one &&
      distance(player, start) <= start.edge.w / 2 &&
      Math.min(start.f, 1 - start.f) * start.edge.len > 4 &&
      Math.cos(player.angle - start.edge.angle) < -0.8;
    $('location').parentElement.hidden = wrongWay;
    $('wrong-way').hidden = !wrongWay;
    const goal = $('goal');
    // During a delivery the police stay marked in red, but the arrow still
    // leads to the turnoff. Resume tracking the closest unit on foot.
    const police =
      !player.express &&
      !life.fares.target &&
      life.pursuit.units.sort((a, b) => distance(a, player) - distance(b, player))[0];
    const target = guide?.off
      ? t('exitRamp') + ' ' + Tokyo.express.label(guide.off.name)
      : police
        ? t(police.root ? 'officer' : 'patrol')
        : request.store
          ? directory.label(request.store)
          : (request.name ?? t(request.key));
    goal.classList.toggle('pursued', !!police);
    goal.querySelector('span').textContent = target;
    goal.querySelector('i').hidden = !police && (!guide || (arrived && driving));
    if (!guide && !police) {
      goal.querySelector('b').textContent = t('noRoute');
      return;
    }
    const d = police
      ? distance(player, police)
      : !player.express && !life.pilot.active && job && guide.length < 30
        ? distance(player, job.parking)
        : guide.length;
    $('goal').querySelector('b').textContent =
      d > 1000
        ? (d / 1000).toLocaleString(document.documentElement.lang, { maximumFractionDigits: 2 }) + ' km'
        : Math.round(d) + ' m';
    if (arrived && !police) goal.querySelector('b').textContent = t('arrived');
    const aim =
      police ||
      (!player.express && !life.pilot.active && job && guide.length < 22
        ? job.parking
        : arrived
          ? destination?.lookAt || destination?.point || tower
          : guide.aim);
    goal.querySelector('i').style.transform = 'rotate(' + delta(view, bearing(player, aim)) + 'rad)';
  }
  function inspect(store) {
    open();
    directory.inspect(store);
  }
  function linked(id = window.location.hash.slice(1)) {
    if (id.startsWith('view=')) return Tokyo.position.fromLink(id.slice(5), life, stream);
    if (id === 'eats') {
      const stand = Tokyo.scooterStands[0];
      return {
        ...offset(stand, stand.angle, -2.38, 1.54),
        key: 'eats',
        angle: stand.angle,
        lookAt: stand,
        pitch: -0.2,
        firstPerson: true,
      };
    }
    if (id === 'taxi' || id === 'tesla' || id === 'cybertruck') {
      const station = landmarks.find((p) => p.key === 'ryogoku');
      return {
        ...station,
        ...offset(station.parking, station.angle, id === 'taxi' ? 2.48 : 3.78, -3.89),
        key: id,
        lookAt: offset(station.parking, station.angle, 0.34),
        pitch: -0.18,
        firstPerson: true,
      };
    }
    if (id === 'asakusa') return { ...landmarks.find((p) => p.key === 'sensoji'), firstPerson: true };
    if (id === 'museum-front') return { ...landmarks.find((p) => p.key === 'museum'), firstPerson: true };
    if (id === 'basudev-sign')
      return {
        ...landmarks.find((p) => p.key === 'basudev'),
        x: -386.31,
        z: 900.8,
        lookAt: { x: -382.9, z: 898.63 },
        pitch: 0.48,
        firstPerson: true,
      };
    // Start on the centre stripe with the parked car out of the camera's line of sight.
    const point = Tokyo.bridge.point;
    if (id === 'brastel-entry')
      return { ...brastel, ...point(0.71, -38.78), lookAt: point(8.75, -39.43), pitch: 0.085, firstPerson: true };
    if (id === 'brastel-river')
      return {
        ...brastel,
        ...point(-0.65, -71.55),
        lookAt: point(-2.6, -30),
        pitch: 0.398,
        firstPerson: true,
        parking: point(-0.67, -77.2),
      };
    return landmarks.find((p) => p.key === id);
  }
  window.addEventListener('hashchange', () => {
    const next = linked();
    if (next) travel(next);
  });
  return {
    draw,
    open,
    home,
    policeStation: Tokyo.policeStation,
    navigate,
    inspect,
    startRamp,
    get manualRoute() {
      return !!manualJob && manualJob === life.fares.target;
    },
    get start() {
      return linked() || home;
    },
  };
};
