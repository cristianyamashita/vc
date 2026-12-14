import { doorX } from './house-plan.js';
import { isTesla } from './drivetrain.js';
import {
  channel,
  accesses,
  streets,
  paths,
  route,
  home,
  cafe,
  buyer,
  dealer,
  bars,
  armory,
  drop,
  dist,
  clamp,
} from './world.js';
export const ringColor = { I: '#008666', II: '#1265b5' };

export const accessName = (a, t) => t('express') + ' ' + a.ring + ' · ' + t(a.side);
const ink = { I: '#3ad7a3', II: '#61baff' };
const active = '#ffd06a';

// Both the map and the radar use north-up coordinates. Each shield points
// to the common entrance, where the two directional ramps split.
export function chart(canvas, scale, center, w, p, d, t, large = false, guide) {
  const ctx = canvas.getContext('2d'),
    W = canvas.width,
    H = canvas.height;
  const X = (a) => W / 2 + (a.x - center.x) * scale,
    Z = (a) => H / 2 + (a.z - center.z) * scale;
  ctx.fillStyle = '#122a32';
  ctx.fillRect(0, 0, W, H);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const line = (pts, color, width) => {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    for (const a of pts) ctx.lineTo(X(a), Z(a));
    ctx.stroke();
  };
  ctx.beginPath();
  for (const row of channel) ctx.lineTo(W / 2 + (row.left - center.x) * scale, Z(row));
  for (let i = channel.length - 1; i >= 0; i--)
    ctx.lineTo(W / 2 + (channel[i].right - center.x) * scale, Z(channel[i]));
  ctx.fillStyle = '#205572';
  ctx.fill();
  for (const road of streets) line(road, '#526970', Math.max(1.75, 14 * scale));
  for (const path of paths) {
    const color = ink[path.id] || (path.loop ? '#abc2c1' : '#809ba4');
    line(path.pts, color, Math.max(large ? 4 : 3, path.width * scale));
  }
  for (const a of accesses)
    for (const ramp of a.ramps) line(ramp.pts, ink[a.ring], Math.max(large ? 9 : 6, ramp.width * scale));
  if (d) {
    const path = guide ? [p, ...guide] : route(p, d);
    line(path, '#21302c', large ? 11 : 9);
    line(path, active, large ? 6 : 5);
  }
  const circle = (o, r, c) => {
    ctx.beginPath();
    ctx.fillStyle = c;
    ctx.arc(X(o), Z(o), r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const car of w.cars) if (!car.police && !car.exhibit) circle(car, large ? 2.6 : 2, '#c1d1d2');
  for (const c of w.cars)
    if (!c.exhibit && !c.driver && isTesla(c)) {
      circle(c, large ? 10 : 4, '#102932');
      circle(c, large ? 7 : 3, '#55ffe2');
    }
  for (const c of w.cars) if (c.courier && !c.driver) circle(c, large ? 5 : 3, '#ff9443');
  for (const poi of [dealer, bars, armory, buyer]) {
    circle(poi, large ? 7 : 4, '#0c252b');
    circle(poi, large ? 4.5 : 2.7, poi === bars ? '#ff7196' : '#ffe1a4');
  }
  const patrols = w.cars.filter((c) => c.police);
  for (const unit of p.pursuit?.distant || []) if (!patrols.some((c) => c.id === unit.id)) patrols.push(unit);
  for (const unit of patrols) {
    const x = X(unit) - W / 2,
      z = Z(unit) - H / 2;
    const ratio = Math.min(1, (W / 2 - 11) / Math.abs(x), (H / 2 - 11) / Math.abs(z));
    if (ratio < 1 && (large || (unit.police && unit.police !== p.id))) continue;
    ctx.save();
    ctx.translate(W / 2 + x * ratio, H / 2 + z * ratio);
    if (ratio < 1) {
      ctx.rotate(Math.atan2(z, x));
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(4, -5);
      ctx.lineTo(4, 5);
      ctx.fill();
    }
    const r = large ? 10 : 7;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    for (const sign of [-1, 1]) {
      ctx.fillStyle = sign < 0 ? '#ed2647' : '#156df4';
      ctx.beginPath();
      ctx.arc(0, 0, r - 1.5, 0, Math.PI, sign < 0);
      ctx.fill();
    }
    ctx.restore();
  }
  for (const other of Object.values(w.players)) if (other.online && other !== p) circle(other, 7, '#ff9b7c');
  if (d) circle(d, large ? 10 : 7, active);
  const placeLabelY = (o) => Z(o) + (o === armory || o === bars ? 139 : 76);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (large) {
    ctx.font = 'bold 27px system-ui';
    ctx.fillStyle = 'white';
    ctx.fillText('N', 46, 38);
    ctx.beginPath();
    ctx.moveTo(46, 58);
    ctx.lineTo(34, 90);
    ctx.lineTo(46, 84);
    ctx.lineTo(58, 90);
    ctx.fill();
    if (scale > 0.2) {
      const labels = [
        [t('home'), home(p.lot), -1],
        ['Maré', cafe, 1],
        ['Alto', drop, 1],
        [t('yard'), buyer, 1],
        [t('dealer'), dealer, 1],
        [t('bars'), bars, 1],
        [t('armory'), armory, 1],
      ];
      for (const [name, o, s] of labels) {
        if (scale < 1 && [dealer, bars, armory, buyer].includes(o)) continue;
        const y = s < 0 ? Z(o) - 113 : placeLabelY(o);
        if (X(o) < 40 || X(o) > W - 40 || y < 14 || y > H - 14) continue;
        ctx.strokeStyle = '#102128';
        ctx.lineWidth = 8;
        ctx.strokeText(name, X(o), y);
        ctx.fillText(name, X(o), y);
      }
    }
  }
  const targets = [];
  for (const access of accesses) {
    const selected = d === access;
    const x = X(access),
      z = Z(access);
    const off = x < 0 || x > W || z < 0 || z > H;
    if (off && (large || !selected)) continue;
    const r = large ? 1 : 0.72;
    let cx = x,
      cz = z - 64 * r;
    if (off) {
      const dx = x - W / 2,
        dz = z - H / 2;
      const f = Math.min((W / 2 - 34) / Math.abs(dx), (H / 2 - 27) / Math.abs(dz));
      cx = W / 2 + dx * f;
      cz = H / 2 + dz * f;
    }
    cx = clamp(cx, 39 * r, W - 39 * r);
    cz = clamp(cz, 31 * r, H - 31 * r);
    const border = selected ? active : ink[access.ring];
    if (!off) {
      ctx.lineWidth = 5 * r;
      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.moveTo(cx, cz);
      ctx.lineTo(x, z);
      ctx.stroke();
      circle(access, 12 * r, '#0d1d27');
      circle(access, 8 * r, border);
    }
    ctx.save();
    ctx.translate(cx, cz);
    ctx.scale(r, r);
    ctx.fillStyle = ringColor[access.ring];
    ctx.strokeStyle = selected ? active : '#f1fffd';
    ctx.lineWidth = selected ? 6 : 3;
    ctx.beginPath();
    ctx.roundRect(-34, -23, 68, 46, 9);
    ctx.fill();
    ctx.stroke();
    // Motorway pictogram plus ring number, matching the blue and green signs.
    ctx.lineWidth = 3.7;
    ctx.strokeStyle = 'white';
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(-14 + side * 6, -12);
      ctx.lineTo(-14 + side * 10, 12);
    }
    ctx.moveTo(-26, -4);
    ctx.lineTo(-2, -4);
    ctx.stroke();
    ctx.fillStyle = 'white';
    ctx.font = 'bold 28px system-ui';
    ctx.fillText(access.ring, 16, 1);
    ctx.restore();
    targets.push({ access, x, z, cx, cz });
  }
  if (large && scale > 1)
    for (const place of [buyer, dealer, armory, bars]) {
      const x = X(place),
        z = Z(place);
      targets.push({ access: place, x, z, cx: x, cz: placeLabelY(place) });
    }
  const q = p.drone || p;
  ctx.save();
  ctx.translate(X(q), Z(q));
  ctx.rotate(q.a);
  ctx.scale(large ? 1.3 : 1, large ? 1.3 : 1);
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.strokeStyle = '#081a25';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = 'white';
  ctx.fill();
  ctx.restore();
  return targets;
}

export function mapPanel({ element, button, w, p, t, goal, garage, pin, select, pilot, quickButton, job }) {
  const root = element('div');
  root.className = 'map-layout';
  const canvas = element('canvas', '', root);
  canvas.width = canvas.height = 1000;
  canvas.setAttribute('aria-label', t('map'));
  const side = element('div', '', root);
  side.className = 'map-options';
  let auto = !!pilot;
  function pick(d) {
    select(d, auto);
  }
  if (pilot) {
    const toggle = button(
      t('pilot'),
      () => {
        auto = !auto;
        toggle.setAttribute('aria-pressed', String(auto));
      },
      side,
    );
    toggle.setAttribute('aria-pressed', 'true');
    quickButton(side, (enabled) => {
      if (enabled) {
        auto = true;
        toggle.setAttribute('aria-pressed', 'true');
      }
    });
    if (job) button(t('autoJob'), () => pick(job), side);
  } else {
    const ev = element('div', '', side);
    ev.className = 'map-places ev';
    for (const type of ['tesla', 'cybertruck', 'model3']) {
      const car = w.cars
        .filter((c) => c.type === type && !c.exhibit && !c.driver && (!c.owner || c.owner === p.id))
        .sort((a, b) => dist(p, a) - dist(p, b))[0];
      if (car) button(t(type), () => pick({ x: car.x, z: car.z, floor: car.floor, vehicle: type }), ev);
    }
  }
  const zoom = element('div', '', side);
  zoom.className = 'map-zoom';
  let center, scale, targets;
  function draw(span) {
    scale = canvas.width / span;
    center = span === 600 ? { x: p.x, z: p.z } : { x: 0, z: 0 };
    targets = chart(canvas, scale, center, w, p, goal()[0], t, true, pilot?.route);
    for (const el of zoom.children) el.setAttribute('aria-pressed', String(Number(el.dataset.span) === span));
  }
  for (const [name, span] of [
    ['10 km', 10000],
    [Intl.NumberFormat(document.documentElement.lang).format(3.5) + ' km', 3500],
    ['600 m', 600],
  ])
    button(name, () => draw(span), zoom).dataset.span = span;
  element('b', t('ramps'), side);
  const list = element('div', '', side);
  list.className = 'map-ramps';
  const sorted = [...accesses].sort((a, b) => dist(p, a) - dist(p, b));
  for (const a of sorted) {
    const b = button('', () => pick(a), list);
    b.dataset.access = a.ring + '-' + a.side;
    b.setAttribute('aria-pressed', String(pin === a));
    b.title = accessName(a, t);
    const shield = element('strong', a.ring, b);
    shield.style.background = ringColor[a.ring];
    const text = element('span', t(a.side), b);
    if (a === sorted[0]) element('small', t('nearestRamp'), text);
    element('span', Math.round(dist(p, a)) + ' m', b);
  }
  const residence = home(p.lot);
  const homeTarget = w.cars.some((c) => c.driver === p.id || c.passenger === p.id)
    ? { ...garage(p), garage: true, floor: 'G' }
    : { x: residence.x + doorX, z: residence.z + 8.8, floor: 'G', place: 'home' };
  const poi = element('div', '', side);
  poi.className = 'map-places';
  for (const [key, d] of [
    [t('home'), homeTarget],
    ['Maré', { x: -128, z: -17 }],
    ['Alto', drop],
    ['Motors', buyer],
    [t('dealer'), dealer],
    [t('bars'), bars],
    [t('armory'), armory],
  ])
    button(key, () => pick(d), poi).setAttribute('aria-pressed', String(pin === d));
  const courier = w.cars
    .filter((c) => c.courier && !c.driver && (!c.owner || c.owner === p.id))
    .sort((a, b) => Number(a.ai || false) - Number(b.ai || false) || dist(a, p) - dist(b, p))[0];
  if (courier)
    button(
      t('courierBike'),
      () => pick({ x: courier.x, z: courier.z, floor: courier.floor, vehicle: 'courierBike' }),
      poi,
    );
  if (pin) button(t('clearPin'), () => select(null), side);
  draw(3500);
  canvas.onclick = (e) => {
    const rect = canvas.getBoundingClientRect();
    const u = ((e.clientX - rect.left) * canvas.width) / rect.width,
      v = ((e.clientY - rect.top) * canvas.height) / rect.height;
    const hit = targets.find(
      ({ x, z, cx, cz }) => (Math.abs(cx - u) < 38 && Math.abs(cz - v) < 32) || Math.hypot(x - u, z - v) < 27,
    );
    pick(hit?.access ?? { x: center.x + (u - 500) / scale, z: center.z + (v - 500) / scale });
  };
}
