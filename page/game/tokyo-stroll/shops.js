// POI coordinates and entrances are distinct. A point can be in the
// middle of a building, or on a different floor from the street.
Tokyo.arrival = function (shop, parkingAt) {
  const { offset, distance, routes, clamp, sin, cos, floor, walkable, blocked, PI } = Tokyo;
  if (shop.model === 'nakamise') {
    const start = offset(shop.front, shop.normal, 4);
    return { ...Tokyo.landing(start, shop.normal + PI), key: 'store', lookAt: shop.front, store: shop };
  }
  if (shop.arrival) return { ...shop.arrival, store: shop };
  const target = shop.front || shop;
  let arrival,
    best = Infinity;
  // Prefer a view across the street. Look for a free curb in either
  // direction, penalising approaches with a building between us and the door.
  for (const route of routes) {
    if (route.w < 5) continue;
    for (const { a, b, len, angle, w } of route.segs) {
      if (
        target.x < Math.min(a.x, b.x) - 120 ||
        target.x > Math.max(a.x, b.x) + 120 ||
        target.z < Math.min(a.z, b.z) - 120 ||
        target.z > Math.max(a.z, b.z) + 120
      )
        continue;
      const t = clamp((target.x - a.x) * sin(angle) - (target.z - a.z) * cos(angle), 0, len);
      const base = offset(a, angle, t);
      if (distance(base, target) > Math.min(best + 12, 120)) continue;
      for (const step of [0, 3, -3, 6, -6, 10, -10, 16, -16]) {
        if (t + step < 0 || t + step > len) continue;
        for (const side of [-1, 1]) {
          // The offset from the mapped centreline varies at surveyed
          // curbs. Probe both sides of the nominal edge at each candidate.
          for (const shift of [0, 1.3, -1.25, 2.6]) {
            const p = offset(base, angle, step, side * (w / 2 + 1.04 + shift));
            const d = distance(p, target);
            if (d > best + 10 || d < 2.1 || !floor(p) || !walkable(p, 0.44)) continue;
            const view = Tokyo.bearing(p, target);
            const facing = shop.front ? cos(view - shop.normal + PI) : 1;
            let score = d + 22 * (1 - facing) + Math.max(0, 8 - d) * 3;
            if (score >= best) continue;
            if (shop.front) {
              for (let s = 1; s < d - 0.4; s += 0.8) {
                if (blocked(offset(p, view, s), 0.13)) {
                  score += 65;
                  break;
                }
              }
            }
            if (score >= best) continue;
            for (const dir of [1, -1]) {
              const heading = angle + (dir === 1 ? 0 : PI);
              const parking = parkingAt(p, heading, side * dir);
              if (!parking) continue;
              arrival = {
                ...p,
                key: 'store',
                lookAt: target,
                angle: heading,
                parking,
                pitch: -0.025,
                store: shop,
              };
              best = score;
              break;
            }
          }
        }
      }
    }
  }
  return arrival;
};

// One directory listing and arrival per shop, even when its windows
// wrap around a corner. Index the faces once, outside the pointer loop.
Tokyo.shopFronts = Tokyo.stores.filter((s) => s.front);
for (const store of Tokyo.stores)
  for (const face of store.extraFronts || []) Tokyo.shopFronts.push({ ...face, model: store.model, store });

// Hit the actual width of the window or sign in the street. Test intervening
// buildings only for a hit, so hovering never raycasts the whole city.
Tokyo.shopAt = (pointer) => {
  const { origin, direction } = pointer.ray;
  // Roof signs and menu boards have separate faces from the shop window.
  // Only raycast their small batches, even when the whole city is loaded.
  const hit = pointer.intersectObjects(Tokyo.shopSigns, false)[0];
  let nearest = hit && hit.distance < 125 ? hit.distance : Infinity,
    shop = Number.isFinite(nearest) ? hit.object.userData.shop : undefined;
  for (const s of Tokyo.shopFronts) {
    const reach = Math.min(nearest, s.model ? 125 : 55);
    const x = origin.x - s.front.x,
      z = origin.z - s.front.z;
    if (Math.abs(x) > reach || Math.abs(z) > reach) continue;
    const sn = Math.sin(s.normal),
      cs = Math.cos(s.normal);
    const facing = direction.z * cs - direction.x * sn;
    if (facing < 0.025) continue;
    const d = (x * sn - z * cs - 0.11) / facing;
    if (d < 0.1 || d >= reach) continue;
    const y = origin.y + d * direction.y;
    if (y < 0.16 || y > (s.model ? 5.2 : 3.75)) continue;
    const side = (x + direction.x * d) * cs + (z + direction.z * d) * sn;
    if (Math.abs(side) > s.span / 2) continue;
    nearest = d;
    shop = s.store || s;
  }
  if (shop) {
    for (let d = 0.4; d < nearest - 0.3; d += 0.45) {
      if (
        Tokyo.obscured(
          { x: origin.x + direction.x * d, y: origin.y + direction.y * d, z: origin.z + direction.z * d },
          shop,
        )
      )
        return;
    }
    return shop;
  }
};

Tokyo.directory = (life, travel, parkingAt, drawPlan, sheet, plan, navigate) => {
  const { $, t } = UI,
    { stores, distance, clamp } = Tokyo;
  const ctx = plan.getContext('2d'),
    size = plan.width;
  const query = $('query'),
    category = $('category'),
    results = $('results');
  const center = size / 2,
    radius = 147,
    zoom = center / radius;
  const japanese = () => document.documentElement.lang === 'ja';
  const label = (store) => (!japanese() && store.en) || store.name;
  const normalize = (value) =>
    value
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[\u0300-\u036f\s.・’'–-]/g, '');
  const aliases = {
    サバイチャイ: 'Sabai Chai',
    まいばすけっと: 'My Basket',
    安安: 'An An',
    丸亀製麺: 'Marugame Udon',
    東京ソラマチ: 'Tokyo Solamachi',
    'セブン-イレブン': 'Seven Eleven',
  };
  const clock = (hour) => String(Math.floor(hour)).padStart(2, '0') + (hour % 1 ? ':30' : ':00');
  const entries = stores.map((store) => {
    const area = Tokyo.neighbourhood(store);
    const town = area.en.replace(/-ch[oō]me$/i, '');
    const station = store.x > -912 && store.x < -680 && store.z > 735 && store.z < 836 ? '両国 Ryogoku' : '';
    const mall =
      store.x > 608 && store.x < 1005 && store.z > -866 && store.z < -738 ? 'ソラマチ Solamachi Skytree' : '';
    const suffix = store.number ? '-' + store.number : '';
    const anchor = normalize(
      [
        store.name,
        store.en,
        store.branch,
        aliases[store.name] || '',
        area.name,
        town + suffix,
        station,
        mall,
      ].join(' '),
    );
    return { store, area, anchor, suffix, town };
  });
  let matches = [],
    selected,
    visible = [],
    next,
    limit;
  // Place the local street names parallel to their mapped segments,
  // leaving the middle of the plan clear for the selected shop.
  function streetLabels(pos, px, py) {
    const used = new Set();
    const labels = [];
    ctx.save();
    ctx.font = 'bold 23px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#203246';
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#f3f6ff';
    const candidates = [];
    for (let dz = -110; dz <= 110; dz += 15)
      for (let dx = -110; dx <= 110; dx += 15) {
        const p = { x: pos.x + dx, z: pos.z + dz };
        const s = Tokyo.street(p);
        if (!s || s.name.length > 12 || Tokyo.segmentDistance(p, s.a, s.b) > 8) continue;
        const { a, b } = s;
        const angle = Tokyo.bearing(a, b);
        const along = (p.x - a.x) * Math.sin(angle) - (p.z - a.z) * Math.cos(angle);
        const point = Tokyo.offset(a, angle, clamp(along, 0, distance(a, b)));
        const x = px(point.x),
          y = py(point.z);
        if (Math.abs(x - center) < 200 && Math.abs(y - center) < 150) continue;
        if (x < 125 || y < 125 || x > size - 125 || y > size - 125) continue;
        candidates.push({ name: s.name, x, y, angle, score: Math.abs(distance(point, pos) - 86) });
      }
    for (const p of candidates.sort((a, b) => a.score - b.score)) {
      if (used.has(p.name) || labels.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 295)) continue;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan(Math.tan(p.angle - Math.PI / 2)));
      ctx.strokeText(p.name, 0, 0, 210);
      ctx.fillText(p.name, 0, 0, 210);
      ctx.restore();
      used.add(p.name);
      labels.push(p);
    }
    ctx.restore();
    return labels;
  }
  function detail() {
    const pos = selected?.store || life.player;
    ctx.fillStyle = '#243647';
    ctx.fillRect(0, 0, size, size);
    ctx.save();
    ctx.translate(center, center);
    ctx.scale(zoom, zoom);
    ctx.translate(-pos.x, -pos.z);
    const { west, north, east, south } = district;
    ctx.drawImage(sheet, west, north, east - west, south - north);
    if (pos.front) {
      const ring = Tokyo.houses[pos.building].ring;
      ctx.beginPath();
      for (const p of ring) ctx.lineTo(p.x, p.z);
      ctx.closePath();
      ctx.fillStyle = '#ffce695f';
      ctx.fill();
      ctx.strokeStyle = '#ffcf69';
      ctx.lineWidth = 0.62;
      ctx.stroke();
      ctx.beginPath();
      for (const side of [-0.5, 0.5]) {
        const p = Tokyo.offset(pos.front, pos.normal, 0, pos.span * side);
        ctx.lineTo(p.x, p.z);
      }
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
    ctx.restore();
    visible = [];
    const tags = [];
    const px = (x) => center + (x - pos.x) * zoom,
      py = (z) => center + (z - pos.z) * zoom;
    const streets = streetLabels(pos, px, py);
    const player = life.player;
    if (distance(pos, player) < radius) {
      ctx.fillStyle = '#32d7b4';
      ctx.beginPath();
      ctx.arc(px(player.x), py(player.z), 16, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 27px sans-serif';
    for (const entry of matches) {
      const s = entry.store,
        x = px(s.x),
        y = py(s.z);
      if (x < 0 || y < 0 || x > size || y > size) continue;
      visible.push({ entry, x, y });
      const active = entry === selected;
      const colour = active ? '#ffce69' : s.front ? '#77efce' : '#c0cfe6';
      ctx.fillStyle = colour;
      ctx.strokeStyle = '#102637';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, active ? 19 : 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const text = label(s);
      const w = Math.min(410, ctx.measureText(text).width + 31),
        tx = clamp(x, w / 2 + 5, size - w / 2 - 5),
        ty = y - 49;
      if (
        !active &&
        (ty < 25 ||
          streets.some((p) => Math.abs(tx - p.x) < w / 2 + 83 && Math.abs(ty - p.y) < 83) ||
          tags.some((b) => Math.abs(b.tx - tx) < (w + b.w) / 2 + 13 && Math.abs(b.ty - ty) < 54) ||
          (Math.abs(ty - center) < 95 && Math.abs(tx - center) < 281))
      )
        continue;
      tags.push({ text, tx, ty, w, active, colour });
    }
    for (const { text, tx, ty, w, active, colour } of tags.reverse()) {
      ctx.fillStyle = active ? colour : '#102637eb';
      ctx.beginPath();
      ctx.roundRect(tx - w / 2, ty - 22, w, 44, 9);
      ctx.fill();
      ctx.fillStyle = active ? '#172c42' : '#fff';
      ctx.fillText(text, tx, ty, w - 20);
    }
    ctx.fillStyle = '#12283d';
    ctx.fillRect(22, size - 65, 50 * zoom + 32, 46);
    ctx.fillStyle = '#f6f8fc';
    ctx.fillRect(38, size - 31, 50 * zoom, 4);
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('50 m', 38 + 25 * zoom, size - 47);
  }
  function select(entry) {
    selected = entry;
    for (const button of results.children) {
      const active = button.entry === entry;
      button.classList.toggle('selected', active);
      button.setAttribute('aria-pressed', String(active));
    }
    next = entry && Tokyo.arrival(entry.store, parkingAt);
    $('visit').disabled = $('directions-shop').disabled = !next;
    detail();
  }
  // Keep the result list small on mobile even for an unfiltered district.
  function more() {
    const end = Math.min(matches.length, limit + 45);
    for (; limit < end; limit++) {
      const entry = matches[limit],
        { store, area } = entry;
      const button = document.createElement('button');
      button.entry = entry;
      const name = document.createElement('span'),
        line = document.createElement('small'),
        dist = document.createElement('b');
      name.textContent = label(store);
      button.title = store.name;
      const address = japanese() ? area.name + entry.suffix.slice(1) : entry.town + entry.suffix;
      const hours = store.open == null ? '' : clock(store.open) + '–' + clock(store.close);
      line.textContent = [address, hours || t(store.category), store.front ? '' : t('pinOnly')]
        .filter(Boolean)
        .join(' · ');
      button.title += ' · ' + line.textContent;
      dist.textContent = Math.round(entry.d) + ' m';
      button.append(name, line, dist);
      button.onclick = () => select(entry);
      results.append(button);
    }
  }
  function filter() {
    const words = query.value.trim().split(/\s+/).map(normalize);
    matches = entries.filter(
      ({ anchor, store }) =>
        (!category.value || category.value === store.category) && words.every((w) => anchor.includes(w)),
    );
    $('count').textContent = matches.length;
    results.replaceChildren();
    results.scrollTop = 0;
    limit = 0;
    more();
    select(matches[0]);
  }
  results.onscroll = () => {
    if (results.scrollTop + results.clientHeight >= results.scrollHeight - 70) more();
  };
  query.oninput = category.onchange = filter;
  function mode(shops) {
    $('motorways').setAttribute('aria-pressed', 'false');
    $('ramps').hidden = true;
    $('zoom').hidden = shops;
    $('jumpHint').hidden = shops || $('trace').checked;
    $('travel-panel').hidden = shops;
    $('shops').hidden = !shops;
    $('directory').setAttribute('aria-pressed', String(shops));
    $('destinations').setAttribute('aria-pressed', String(!shops));
    if (!shops) {
      drawPlan();
      return;
    }
    query.placeholder = t('search');
    for (const entry of entries) entry.d = distance(entry.store, life.player);
    entries.sort((a, b) => a.d - b.d);
    filter();
  }
  $('destinations').onclick = () => mode(false);
  $('directory').onclick = () => {
    query.value = '';
    category.value = '';
    mode(true);
  };
  $('directions-shop').onclick = () => {
    if (next) navigate(next);
  };
  $('visit').onclick = () => {
    if (!next) return;
    $('atlas').close();
    travel(next);
  };
  addEventListener('translate', () => {
    if ($('atlas').open) mode(!$('shops').hidden);
  });
  function reveal(entry) {
    const i = matches.indexOf(entry);
    if (i < 0) return;
    while (limit <= i) more();
    select(entry);
    results.children[i].scrollIntoView({ block: 'nearest' });
  }
  function inspect(store) {
    query.value = label(store);
    category.value = '';
    mode(true);
    reveal(matches.find((e) => e.store === store));
  }
  function click(x, y, jump) {
    const item = visible
      .filter((p) => Math.hypot(p.x - x, p.y - y) < 31)
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    if (!item) {
      const pos = selected?.store || life.player;
      return jump({ x: pos.x + (x - center) / zoom, z: pos.z + (y - center) / zoom });
    }
    reveal(item.entry);
  }
  return { mode, click, label, inspect };
};
