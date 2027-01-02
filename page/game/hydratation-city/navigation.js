import { prison } from './prison.js';
import { lifts, runs, stations } from './yuki.js';
import { outerLine, trackLine, oval, speedway, tuning } from './speedway.js';
import { fieldsFor, branches, fieldAt, fieldById } from './airfields.js';
import { usedLots } from './car-lots.js';
import { nearestStation, stations as fuelStations } from './fuel-stations.js';
import { stationName } from './fuel-ui.js';
import { ownedModels, trackedCars } from './car-services.js';
import { clubPoint, clubs, lodge } from './clubs.js';
import { head as pierHead, park, pier, pontoon, rides, walkway } from './pier.js';
import { bridge, lakeRoads, mansions, outline as lakeShore, shorefront } from './lake.js';
import { accessRoads, avenue as shoreRoad, circles, promenade, resorts } from './seafront.js';
import { aboard, pendingFlight } from './aviation.js';
import { avenue, districtAt, districts } from './districts.js';
import { horizontalAt, horizontals, verticalAt, verticals } from './street-names.js';
import { addresses } from './addresses.js';
import { floorName } from './elevator-panel.js';
import { selectKey, showAddresses, showChoices } from './menus.js';
import { occupiedCar, salePrice } from './core.js';
import { escapeMeters, hasBoard, nearestBoard } from './skating.js';
import { busGuide, busStops, lines } from './transit.js';
import { marinas, secrets, docks } from './harbor.js';
import { meet, bases, bankFront } from './events.js';
import { chasing } from './dispatch.js';
import { residence as mainResidence } from './estate.js';
import { homeName, ownHomes } from './estate-ui.js';
import { outside, shore } from './shore.js';
import { drawTerrain, riverOutline } from './map-terrain.js';
import { pilotRoute } from './pilot-route.js';
import { doorX } from './house-plan.js';
import { isCar, isTesla } from './drivetrain.js';
import {
  channel,
  snowLine,
  height,
  accesses,
  streets,
  paths,
  point,
  route,
  home,
  cafe,
  yards,
  truckCompany,
  workshop,
  closestYard,
  localStreets,
  dealer,
  bars,
  agency,
  bankOffice,
  lawyer,
  armory,
  barber,
  clothingStore,
  blackMarket,
  drop,
  dist,
  clamp,
} from './world.js';
export const ringColor = { I: '#008666', II: '#1265b5', link: '#7352ac' };

const accessLabel = (a, t) => t(a.name);
export const accessName = (a, t) => t('express') + ' ' + a.ring + ' · ' + accessLabel(a, t);
const ink = { I: '#3ad7a3', II: '#61baff', R: '#abc2c1', link: '#cbadff' };
const snowRegion = [
  { x: -5000, z: -5000 },
  ...Array.from({ length: 201 }, (_, i) => {
    const x = i * 50 - 5000;
    return { x, z: snowLine(x) };
  }),
  { x: 5000, z: -5000 },
];
const estuary = channel.filter((row) => row.z >= shore - 150);
const midpoints = paths
  .filter((p) => p.radial && !p.fork)
  .map((p) => ({
    ...point(p, p.len / 2),
    floor: p.id,
    code: p.id,
    place: p.id,
    ring: 'link',
  }));
const active = '#ffd06a';
const businesses = [dealer, bars, armory, barber, clothingStore, agency, bankOffice, lawyer, blackMarket, truckCompany, workshop, tuning, speedway, ...yards];
const markers = {
  cars: '#c1d1d2',
  tesla: '#55ffe2',
  courier: '#ff9443',
  skate: '#c495ff',
  busStop: '#6fc5ff',
  aircraft: '#c4ff68',
  clubs: '#ff8a5c',
  usedCars: '#ffffff',
  fuel: '#ffb638',
  resorts: '#35c9c0',
  lake: '#2f9fd0',
  mansions: '#f2c14e',
  park: '#ff5f9e',
  bars: '#ff7196',
  shops: '#ffe1a4',
  yard: '#ffc054',
  player: '#ff9b7c',
  mate: '#7445d6',
  armored: '#58e06c',
};

// Zero heading points east. The same silhouettes rotate with the radar.
const headings = {
  plane:
    'M14 0 L11 -2.5 H5 L-1 -13 H-5 L-2 -2 H-9 L-12 -6 H-14 L-13 0 -14 6 H-12 L-9 2 H-2 L-5 13 H-1 L5 2.5 H11 Z',
  trike: 'M12 0 L-8 -12 -4 0 -8 12 Z',
  player: 'M16 0 L-10 -10 -6 0 -10 10 Z',
};

const headingPaths = {};
function headingMarker(ctx, type, x, y, angle, size, color) {
  const path = (headingPaths[type] ??= new Path2D(headings[type]));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  ctx.strokeStyle = '#081a25';
  ctx.lineWidth = type === 'player' ? 5 : 4;
  ctx.stroke(path);
  ctx.fillStyle = color;
  ctx.fill(path);
  ctx.restore();
}

// The needle follows the map rotation. Keep the N legible at every heading.
function compass(ctx, rotation) {
  ctx.save();
  ctx.translate(ctx.canvas.width - 32, 32);
  ctx.beginPath();
  ctx.arc(0, 0, 23, 0, Math.PI * 2);
  ctx.fillStyle = '#0a1a23ed';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#ffffffad';
  ctx.stroke();
  ctx.save();
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.moveTo(0, -21);
  ctx.lineTo(9, -8);
  ctx.lineTo(0, -11);
  ctx.lineTo(-9, -8);
  ctx.fillStyle = '#ff6258';
  ctx.fill();
  ctx.restore();
  ctx.font = '800 18px system-ui';
  ctx.fillStyle = '#fff';
  ctx.fillText('N', 0, 0);
  ctx.restore();
}

function rentalTarget(branch, w, p) {
  if (!w.cars.some((c) => c.rental && c.driver === p.id)) return branch.desk;
  return (
    branch.bays.find((b) => !w.cars.some((c) => c.driver !== p.id && !c.stored && dist(c, b) < 4)) ??
    branch.bays[0]
  );
}
// Project into heading-up radar space before clipping edge markers. Keep
// shields upright and the full map north-up for panning and picking points.
// The names of the streets of the grid, outside the city where each one ends. Zoomed in,
// they stay at the edge of the map, like the numbers of a ruler.
const cityEdge = 1600;
function streetNames(ctx, X, Z, W, H, scale) {
  const [west, east] = [-1, 1].map((s) => X({ x: s * cityEdge, z: 0 }));
  const [north, south] = [-1, 1].map((s) => Z({ x: 0, z: s * cityEdge }));
  ctx.save();
  ctx.font = '700 20px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const wide = 44, tall = 26, apart = 200 * scale;
  const plate = (name, x, y) => {
    ctx.fillStyle = '#0e252de6';
    ctx.beginPath();
    ctx.roundRect(x - wide / 2, y - tall / 2, wide, tall, 6);
    ctx.fill();
    ctx.fillStyle = '#fff6d7';
    ctx.fillText(name, x, y + 1);
  };
  // Seen from far away there is only room for some of them.
  const row = (list, at, room, edges, limit, put) => {
    const step = Math.ceil(room / apart);
    for (let i = 0; i < list.length; i += step) {
      const u = at(list[i]);
      if (u > room / 2 && u < limit - room / 2) for (const edge of edges) put(list[i], u, edge);
    }
  };
  const top = Math.max(tall / 2 + 2, north - 28), bottom = Math.min(H - tall / 2 - 2, south + 28);
  const left = Math.max(wide / 2 + 2, west - 28), right = Math.min(W - wide / 2 - 2, east + 28);
  if (north < H && south > 0) row(verticals, (x) => X({ x, z: 0 }), wide + 4, [top, bottom], W, (x, u, y) => {
    // The corners belong to the streets that end at the sides.
    if (u > left + wide && u < right - wide || y < north || y > south) plate(verticalAt(x), u, y);
  });
  if (west < W && east > 0) row(horizontals, (z) => Z({ x: 0, z }), tall + 4, [left, right], H, (z, u, x) => plate(horizontalAt(z), x, u));
  ctx.restore();
}
export function chart(
  canvas,
  scale,
  center,
  w,
  p,
  d,
  t,
  large = false,
  guide,
  { satellite = false, preview = false, byStreets = false, onRoute, mate } = {},
) {
  const ctx = canvas.getContext('2d'),
    W = canvas.width,
    H = canvas.height;
  const q = p.drone || p;
  const flight = aboard(w, p);
  // A car that rolls over would spin the radar with it.
  const facing = (p.drone ? null : occupiedCar(w, p)?.wreck?.heading) ?? q.a;
  const rotation = large ? 0 : -Math.PI / 2 - facing;
  const c = Math.cos(rotation) * scale,
    s = Math.sin(rotation) * scale;
  const X = (a) => W / 2 + (a.x - center.x) * c - (a.z - center.z) * s,
    Z = (a) => H / 2 + (a.x - center.x) * s + (a.z - center.z) * c;
  const circle = (o, r, c) => {
    ctx.beginPath();
    ctx.fillStyle = c;
    ctx.arc(X(o), Z(o), r, 0, Math.PI * 2);
    ctx.fill();
  };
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
  if (satellite) drawTerrain(ctx, center, scale, rotation);
  else {
    if (center.z - Math.hypot(W, H) / (2 * scale) < -3000) {
      ctx.beginPath();
      for (const row of snowRegion) ctx.lineTo(X(row), Z(row));
      ctx.fillStyle = '#365364';
      ctx.fill();
    }
    ctx.beginPath();
    for (const row of riverOutline) ctx.lineTo(X(row), Z(row));
    ctx.fillStyle = '#205572';
    ctx.fill();
    ctx.beginPath();
    for (const [x, z] of lakeShore) ctx.lineTo(X({ x, z }), Z({ x, z }));
    ctx.fill();
    if (scale > 0.14) for (const road of localStreets) line(road, '#466069', Math.max(1.25, 8 * scale));
    for (const road of streets) {
      const main = avenue(road);
      line(road, main ? '#819aa1' : '#526970', main ? Math.max(3, 21 * scale) : Math.max(1.75, 14 * scale));
    }
    for (const path of paths) {
      const color = path.radial ? ink.link : ink[path.id] || '#809ba4';
      line(path.pts, color, Math.max(large ? 4 : 3, path.width * scale));
    }
    for (const a of accesses)
      for (const ramp of a.ramps) line(ramp.pts, ink[a.ring], Math.max(large ? 9 : 6, ramp.width * scale));
  }
  ctx.save();
  ctx.translate(X({ x: 0, z: 5000 }), Z({ x: 0, z: 5000 }));
  ctx.rotate(rotation);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#195674';
  ctx.fillRect(-5000, 0, 10000, 5000);
  ctx.fillStyle = '#dbbf87';
  // Follow the same curved banks as the channel, without painting over navigable water.
  for (const side of [-1, 1]) {
    const edge = side < 0 ? 'left' : 'right';
    ctx.beginPath();
    ctx.moveTo(side * 5000, 0);
    ctx.lineTo(side * 5000, side < 0 ? -150 : -35);
    if (side > 0) ctx.lineTo(210, -35);
    for (const row of estuary) ctx.lineTo(row[edge], row.z - shore);
    ctx.fill();
  }
  for (const island of secrets)
    if (p.found?.includes(island.place) && island.z > 5000) {
      ctx.beginPath();
      ctx.arc(island.x, island.z - 5000, island.r, 0, Math.PI * 2);
      ctx.fillStyle = '#789f62';
      ctx.fill();
      ctx.lineWidth = 12;
      ctx.strokeStyle = '#ebca85';
      ctx.stroke();
    }
  ctx.restore();
  if (large || center.x < -3650) {
    const width = Math.max(5, oval.half * 2 * scale);
    line(
      [
        { x: -3900, z: 0 },
        { x: oval.x + oval.radius, z: 0 },
      ],
      '#57636a',
      Math.max(3, 20 * scale),
    );
    line(trackLine, '#ff795e', width + 4);
    if (scale > 0.14) {
      line(outerLine, '#ff795e', 4);
      ctx.beginPath();
      for (const point of outerLine) ctx.lineTo(X(point), Z(point));
      for (let i = trackLine.length - 1; i >= 0; i--) ctx.lineTo(X(trackLine[i]), Z(trackLine[i]));
      ctx.fillStyle = '#5f7180';
      ctx.fill();
    }
    line(trackLine, '#46535e', width);
    ctx.setLineDash([Math.max(4, 20 * scale), Math.max(4, 20 * scale)]);
    line(trackLine, '#ffffff', Math.max(1.6, scale * 0.4));
    ctx.setLineDash([]);
  }
  if (center.z - Math.hypot(W, H) / (2 * scale) < -3750) {
    for (const [i, run] of runs.entries()) {
      const width = Math.max(3, 14 * scale);
      line(run, '#184655', width + 2);
      line(run, i === 2 ? '#708bff' : '#28d5a2', width);
    }
    for (const { base, top } of lifts) {
      line([base, top], '#722c39', Math.max(4, 5 * scale + 2));
      line([base, top], '#ff6366', Math.max(2, 5 * scale));
    }
  }
  // The road around the lake, its bridge, and the gardens and piers of the mansions
  if (center.z + Math.hypot(W, H) / (2 * scale) > 2600 && center.x < 1500) {
    const area = (o, color) => {
      ctx.beginPath();
      for (const [i, k] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = { x: o.x + (i * o.w) / 2, z: o.z + (k * o.d) / 2 }; ctx.lineTo(X(q), Z(q)); }
      ctx.fillStyle = color;
      ctx.fill();
    };
    ctx.lineCap = 'butt';
    for (const f of lakeRoads) if (f.half > 5 || scale > 0.3) line([...f.road, f.gate], '#aab7bc', Math.max(f.half > 5 ? 2 : 1, 2 * f.half * scale));
    line([{ x: bridge.x, z: bridge.z0 }, { x: bridge.x, z: bridge.z1 }], '#819aa1', Math.max(3, bridge.width * scale));
    for (const h of mansions) {
      if (scale > 0.12) area(h.ground, '#3f6b48');
      if (scale > 0.3) area(h.court, '#899195'), area(h.building, '#f3e8d4'), area(h.building.pool.water, '#4fc3d9');
      for (const o of h.pier) area(o, '#d9b98c');
      if (scale > 0.3) area(h.yacht, '#f7f3ea');
    }
    ctx.lineCap = 'round';
  }
  // The avenue at the beach and the two resorts with their gardens and pools
  if (center.z + Math.hypot(W, H) / (2 * scale) > 3700 && center.x < 2200) {
    ctx.lineCap = 'butt';
    const plot = (o, color, r = 0) => {
      if (o.r) return circle(o, (o.r + r) * scale, color);
      const x = o.w / 2 + r, z = o.d / 2 + r;
      ctx.beginPath();
      for (const [i, k] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) ctx.lineTo(X({ x: o.x + i * x, z: o.z + k * z }), Z({ x: o.x + i * x, z: o.z + k * z }));
      ctx.fillStyle = color;
      ctx.fill();
    };
    if (scale > 0.12) for (const r of resorts) plot(r.ground, '#3f6b48');
    for (const f of accessRoads) line([...f.road, f.gate], '#aab7bc', Math.max(2, 14 * scale));
    line([{ x: promenade.west, z: 4843 }, { x: promenade.east, z: 4843 }], '#f0e3c4', Math.max(2, 12 * scale));
    line([shoreRoad.road[0], shoreRoad.road.at(-1)], '#819aa1', Math.max(3, 22 * scale));
    for (const c of circles) circle(c, c.r * scale, '#819aa1');
    for (const r of resorts) {
      line(r.drive.road, '#aab7bc', Math.max(1.5, 8 * scale));
      if (scale < 0.3) continue;
      plot(r.parking, '#899195');
      plot(r.terrace, '#d8c6a2');
      for (const o of r.pool.parts) plot(o, '#4fc3d9');
      plot(r.pool.bridge, '#a9794b');
      if (r.court) plot({ ...r.court, w: 18, d: 36 }, '#3a7fb0');
      for (const b of r.blocks) plot(b, '#f3e8d4');
    }
    for (const s of [{ ...walkway, z0: 4849 }, park, pierHead, pontoon]) plot({ x: (s.x0 + s.x1) / 2, z: (s.z0 + s.z1) / 2, w: s.x1 - s.x0, d: s.z1 - s.z0 }, '#d9b98c');
    if (scale > 0.3) {
      circle(rides.carousel, 7 * scale, '#ff8f7a');
      plot({ x: rides.wheel.x, z: rides.wheel.z, w: 36, d: 3 }, '#35b8a8');
      plot({ x: rides.ship.x, z: rides.ship.z, w: 4, d: 12 }, '#4d6fa8');
      circle(rides.tower, 3.4 * scale, '#c77dd8');
    }
    ctx.lineCap = 'round';
  }
  line(prison.road.concat(prison.arrival), '#485461', Math.max(2, 14 * scale));
  line([{ x: 4183, z: 855 }, { x: 4271, z: 855 }], '#a97d54', Math.max(5, 74 * scale));
  // The road, the car park, the building and the range of each shooting club.
  for (const c of clubs) {
    ctx.lineCap = 'butt';
    if (c.road) {
      line([...c.road, clubPoint(c, 0, c.near + 9)], '#34434b', Math.max(4, 16 * scale));
      line([...c.road, clubPoint(c, 0, c.near + 9)], '#aab7bc', Math.max(2, 12 * scale));
    }
    if (scale > 0.3) {
      line([clubPoint(c, 0, c.near), clubPoint(c, 0, lodge.back - 1.5)], '#899195', 40 * scale);
      line([clubPoint(c, 0, 0), clubPoint(c, 0, c.length + 3)], '#c9c0a4', c.half * 2 * scale);
      line([clubPoint(c, 0, lodge.back), clubPoint(c, 0, 0.6)], '#7d4a3a', lodge.half * 2 * scale);
    }
    ctx.lineCap = 'round';
  }
  const visibleFields = fieldsFor(p);
  for (const field of visibleFields) {
    const { width, road, office } = field;
    const ends = [field, field.end];
    ctx.lineCap = 'butt';
    if (road) {
      line([...road, office], '#34434b', Math.max(4, 16 * scale));
      line([...road, office], '#aab7bc', Math.max(2, 12 * scale));
      line([fieldAt(field, -92, -34), fieldAt(field, 28, -34)], '#899195', 68 * scale);
    } else {
      line([fieldAt(field, 0, -field.apron.w), field], '#899195', field.apron.d * scale);
    }
    line(ends, '#d3dad6', Math.max(6, width * scale + 2));
    line(ends, '#38434b', Math.max(4, width * scale));
    ctx.setLineDash([Math.max(4, scale * 24), Math.max(4, scale * 20)]);
    line(ends, '#ffffff', Math.max(1, scale));
    ctx.setLineDash([]);
    ctx.lineCap = 'round';
  }
  let roadPath;
  if (d) {
    const direct =
      p.boat ||
      d.z > 5000 ||
      flight ||
      pendingFlight(w, p) ||
      d.rental ||
      d.visit ||
      (d.place === 'skiStation' && p.z < -3700 && p.x > 900 && p.x < 2400);
    const path = direct
      ? [p, d]
      : guide
        ? [p, ...guide]
        : (busStops.includes(d) && busGuide(p, d)) || route(p, d, true, byStreets);
    if (!direct) roadPath = path;
    if (preview) ctx.setLineDash([1, 17]);
    line(path, '#21302c', large ? 11 : 9);
    line(path, active, large ? 6 : 5);
    if (preview) ctx.setLineDash([]);
  }
  onRoute?.(roadPath);
  // Owned vehicles appear only as an explicitly selected GPS destination.
  const mine = car => (p.id != null && car.owner === p.id) || p.gps?.[car.id];
  for (const car of w.cars)
    if (!mine(car) && !car.police && !car.exhibit && !car.sale && !car.rebuild && !car.carrier) circle(car, large ? 2.6 : 2, markers.cars);
  if (w.transit) {
    for (const { sign, number } of busStops) {
      const x = X(sign),
        y = Z(sign),
        r = large ? 8 : 5;
      if (x < -r || x > W + r || y < -r || y > H + r) continue;
      ctx.fillStyle = '#102932';
      ctx.fillRect(x - r - 2, y - r - 2, 2 * r + 4, 2 * r + 4);
      ctx.fillStyle = markers.busStop;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
      if (large && scale >= 1.8) {
        ctx.font = 'bold 18px system-ui';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#102932';
        ctx.lineWidth = 5;
        ctx.strokeText(number, x, y - 14);
        ctx.fillText(number, x, y - 14);
      }
    }
    for (const car of w.cars)
      if (car.type === 'bus') {
        circle(car, large ? 6 : 4, '#fff');
        circle(car, large ? 4.5 : 3, '#' + lines[car.line].color.toString(16).padStart(6, '0'));
      }
  }
  for (const c of w.cars)
    if (!mine(c) && !c.exhibit && !c.sale && !c.rebuild && !c.driver && !c.carrier && isTesla(c)) {
      circle(c, large ? 10 : 4, '#102932');
      circle(c, large ? 7 : 3, markers.tesla);
    }
  for (const c of w.cars) if (c.courier && !c.driver && !mine(c)) circle(c, large ? 5 : 3, markers.courier);
  if (p.boardChase) {
    ctx.beginPath();
    ctx.arc(X(p.boardChase), Z(p.boardChase), escapeMeters * scale, 0, Math.PI * 2);
    ctx.strokeStyle = markers.skate;
    ctx.lineWidth = 3;
    ctx.stroke();
    const owner = w.people.find((npc) => npc.id === p.boardChase.owner);
    if (owner) circle(owner, large ? 8 : 6, '#ff5361');
  } else if (!hasBoard(p)) {
    for (const b of w.boards || []) {
      circle(b, large ? 7 : 5, '#211632');
      circle(b, large ? 5 : 3.5, markers.skate);
    }
  }
  for (const poi of businesses) {
    if (poi.yard) {
      const size = large ? 12 : 6;
      ctx.fillStyle = '#182826';
      ctx.fillRect(X(poi) - size, Z(poi) - size, size * 2, size * 2);
      ctx.fillStyle = markers.yard;
      ctx.fillRect(X(poi) - size * 0.68, Z(poi) - size * 0.68, size * 1.36, size * 1.36);
      continue;
    }
    circle(poi, large ? 7 : 4, '#0c252b');
    circle(poi, large ? 4.5 : 2.7, poi === bars ? markers.bars : markers.shops);
  }
  // On top of the shops of the avenue, where they spend the day.
  for (const c of w.cars)
    if (c.armored && !c.armored.taken && !c.wreck) {
      circle(c, large ? 11 : 5.5, '#102932');
      circle(c, large ? 9 : 4, markers.armored);
      if (!large) continue;
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#102932';
      ctx.fillText('$', X(c), Z(c) + 5);
    }
  // The ones on their round are smaller.
  const patrols = w.cars.filter(chasing);
  for (const c of w.cars)
    if (c.police === 'beat' || c.police === 'home') {
      circle(c, large ? 5.5 : 4, '#fff');
      circle(c, large ? 4 : 2.8, '#156df4');
    }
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
  for (const other of Object.values(w.players))
    if (
      other.online &&
      other !== p &&
      !secrets.some((i) => dist(i, other) < i.r && !p.found?.includes(i.place))
    )
      circle(other, 7, markers.player);
  if (d) {
    if (preview || satellite) circle(d, large ? 14 : 9, '#17242c');
    circle(d, large ? 10 : 7, active);
  }
  for (const spot of [
    prison.arrival,
    ...marinas.filter((m) => !m.private || scale > 0.45),
    meet,
    bankFront,
    ...bases,
    ...secrets.filter((s) => p.found?.includes(s.place)),
  ]) {
    circle(spot, large ? 5 : 3, '#f4c565');
    if (large && scale > 0.12) {
      ctx.save();
      ctx.fillStyle = '#fff2bc';
      ctx.font = 'bold 19px sans-serif';
      ctx.textAlign = 'center';
      const runway = fieldById(spot.place)?.runway;
      const y = Z(spot) - 12 - (runway ? (runway.d * scale) / 2 + 7 : 0);
      if (runway) {
        ctx.strokeStyle = '#14332b';
        ctx.lineWidth = 5;
        ctx.strokeText(t(spot.place), X(spot), y);
      }
      ctx.fillText(t(spot.place), X(spot), y);
      ctx.restore();
    }
  }
  const placeLabelY = (o) => Z(o) + (o === clothingStore ? 202 : o === armory || o === bars || o === barber ? 139 : 76);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (large) {
    ctx.font = 'bold 27px system-ui';
    ctx.fillStyle = 'white';
    // Clear of the names of the streets at the edges
    ctx.fillText('N', 76, 62);
    ctx.beginPath();
    ctx.moveTo(76, 82);
    ctx.lineTo(64, 114);
    ctx.lineTo(76, 108);
    ctx.lineTo(88, 114);
    ctx.fill();
    if (scale >= 0.16) {
      ctx.save();
      ctx.font = '700 24px system-ui';
      ctx.strokeStyle = '#0e252de0';
      ctx.lineWidth = 7;
      ctx.fillStyle = '#fff6d7';
      for (const area of districts) {
        const label = { x: area.x, z: area.z < 0 ? -825 : area.z > 0 ? 885 : -295 };
        if (X(label) < 55 || X(label) > W - 55 || Z(label) < 18 || Z(label) > H - 18) continue;
        if (X(label) < 130 && Z(label) < 134) continue;
        ctx.strokeText(area.name, X(label), Z(label));
        ctx.fillText(area.name, X(label), Z(label));
      }
      ctx.restore();
    }
    if (scale > 0.2) {
      const labels = [
        [t('home'), mainResidence(p), -1],
        ['Maré', cafe, 1],
        ['Alto', drop, 1],
        ...businesses.map((b) => [t(b.place) + (b.yard ? ' · ' + b.name : ''), b, 1]),
      ];
      for (const [name, o, s] of labels) {
        if (scale < 1 && businesses.includes(o)) continue;
        const y = s < 0 ? Z(o) - 68 : placeLabelY(o);
        if (X(o) < 40 || X(o) > W - 40 || y < 14 || y > H - 14) continue;
        ctx.strokeStyle = '#102128';
        ctx.lineWidth = 8;
        ctx.strokeText(name, X(o), y);
        ctx.fillText(name, X(o), y);
      }
    }
  }
  if (large) streetNames(ctx, X, Z, W, H, scale);
  const targets = [];
  for (const branch of branches) {
    if (!branch.city && scale < 1.9) continue;
    const access = rentalTarget(branch, w, p);
    const x = X(access),
      z = Z(access);
    circle(access, large ? 15 : 8, '#07529c');
    ctx.save();
    ctx.fillStyle = 'white';
    ctx.font = 'bold ' + (large ? 21 : 13) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('P', x, z);
    ctx.restore();
    targets.push({ access, x, z, cx: x, cz: z });
  }
  for (const station of stations) {
    const x = X(station), z = Z(station);
    const r = large ? 9 : 5;
    circle(station, r + 2, '#fff');
    circle(station, r, '#d3374a');
    targets.push({ access: { ...station, place: 'skiStation', floor: 'G' }, x, z, cx: x, cz: z, radius: r + 7 });
  }
  const edge = [];
  // A house on every mansion at the lake
  if (scale > 0.07) for (const h of mansions) {
    const x = X(h.arrival), z = Z(h.arrival), r = large ? 12 : 6;
    if (x < 0 || x > W || z < 0 || z > H) continue;
    if (d === h.arrival) circle(h.arrival, r + 8, active);
    circle(h.arrival, r * 1.2, '#3b2a08');
    circle(h.arrival, r, markers.mansions);
    ctx.beginPath();
    for (const [u, v] of [[0, -0.68], [0.68, -0.05], [0.44, -0.05], [0.44, 0.52], [-0.44, 0.52], [-0.44, -0.05], [-0.68, -0.05]]) ctx.lineTo(x + u * r, z + v * r);
    ctx.fillStyle = '#3b2a08';
    ctx.fill();
    targets.push({ access: h.arrival, x, z, cx: x, cz: z, radius: r + 7 });
  }
  for (const c of [...clubs, ...resorts, pier, shorefront]) {
    const goal = c.arrival ?? c.door, resort = !!c.arrival;
    const x = X(goal), z = Z(goal), r = large ? 17 : 8;
    const off = x < 0 || x > W || z < 0 || z > H;
    if (off && !large) continue;
    let cx = x, cz = z;
    if (off) {
      // Outside the picture: a mark at the edge says which way and how far, inside the
      // names of the streets.
      const dx = x - W / 2, dz = z - H / 2;
      const f = Math.min((W / 2 - 74) / Math.abs(dx), (H / 2 - 54) / Math.abs(dz));
      cx = W / 2 + dx * f;
      cz = H / 2 + dz * f;
      // The compass and the width of the map have the upper corners.
      if (cz < 140 && cx < 120) cz = 150;
      if (cz < 120 && cx > W - 195) cx = W - 195;
      // Two of them in the same direction are one above the other.
      while (edge.some((o) => Math.abs(o.x - cx) < 420 && Math.abs(o.z - cz) < 44)) cz += cz > H / 2 ? -46 : 46;
      // The middle of a small map belongs to the player and the destination.
      if (Math.abs(cz - H / 2) < H * 0.2 && Math.abs(dz) * f > H * 0.2) continue;
      edge.push({ x: cx, z: cz });
    }
    const mark = (radius, color) => {
      ctx.beginPath();
      ctx.arc(cx, cz, radius, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    };
    if (scale > 0.6 && !resort) for (const lane of c.lanes) circle(clubPoint(c, lane.u, lane.at), Math.max(2, 1.1 * scale), '#d8432f');
    if (d === goal) mark(r + 9, active);
    if (c === pier) {
      // A star
      mark(r * 1.18, '#4a1230');
      mark(r, markers.park);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5, q = r * (i % 2 ? 0.34 : 0.76);
        ctx.lineTo(cx + q * Math.cos(a), cz + q * Math.sin(a));
      }
      ctx.closePath();
      ctx.fillStyle = '#fff';
      ctx.fill();
    } else if (c === shorefront) {
      // Waves
      mark(r * 1.18, '#06303a');
      mark(r, markers.lake);
      ctx.beginPath();
      for (const v of [-0.34, 0.02, 0.38]) for (let i = 0; i <= 12; i++) ctx[i ? 'lineTo' : 'moveTo'](cx + (i / 6 - 1) * r * 0.62, cz + v * r + Math.sin(i * 1.05) * r * 0.12);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = r * 0.16;
      ctx.stroke();
    } else if (resort) {
      // A parasol
      mark(r * 1.18, '#083c40');
      mark(r, markers.resorts);
      ctx.beginPath();
      ctx.arc(cx, cz, r * 0.66, Math.PI, 0);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.fillRect(cx - r * 0.07, cz, r * 0.14, r * 0.62);
      ctx.fillRect(cx - r * 0.3, cz + r * 0.55, r * 0.6, r * 0.13);
    // Rings of a target
    } else for (const [part, color] of [[1.18, '#3a1810'], [1, markers.clubs], [0.72, '#fff4e4'], [0.44, '#d8432f']]) mark(r * part, color);
    if (large) {
      const right = cx > W / 2;
      ctx.save();
      ctx.font = 'bold 22px sans-serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = off ? (right ? 'right' : 'left') : cx < 150 ? 'left' : cx > W - 150 ? 'right' : 'center';
      const arrow = '→↘↓↙←↖↑↗'[(Math.round(Math.atan2(z - cz, x - cx) / (Math.PI / 4)) + 8) % 8];
      const name = t(c.name) + (off ? ` · ${(dist(p, goal) / 1000).toLocaleString(document.documentElement.lang || 'en', { maximumFractionDigits: 1 })} km ${arrow}` : '');
      const tx = off ? cx + (right ? -r - 12 : r + 12) : cx, tz = off ? cz : cz + r + 18;
      ctx.lineJoin = 'round';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#2a120c';
      ctx.strokeText(name, tx, tz);
      ctx.fillStyle = '#ffd3bd';
      ctx.fillText(name, tx, tz);
      ctx.restore();
    }
    targets.push({ access: goal, x: cx, z: cz, cx, cz, radius: r + 9 });
  }
  for (const l of usedLots) {
    // A price tag
    const x = X(l.desk), z = Z(l.desk), r = large ? 15 : 8;
    if (d === l.desk) circle(l.desk, r + 9, active);
    ctx.save();
    ctx.fillStyle = '#1c2529';
    ctx.fillRect(x - r - 2, z - r - 2, 2 * r + 4, 2 * r + 4);
    ctx.fillStyle = markers.usedCars;
    ctx.fillRect(x - r, z - r, 2 * r, 2 * r);
    ctx.fillStyle = '#1c2529';
    ctx.font = 'bold ' + (large ? 25 : 14) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', x, z + 1);
    // The streets around the first one are full of names on a map of the city.
    if (large && scale > 0.45) {
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = x < 190 ? 'left' : x > W - 190 ? 'right' : 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#1c2529';
      ctx.strokeText(t(l.id), x, z + r + 19);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(t(l.id), x, z + r + 19);
    }
    ctx.restore();
    targets.push({ access: l.desk, x, z, cx: x, cz: z, radius: r + 9 });
  }
  for (const s of fuelStations) {
    // A drop
    const x = X(s), z = Z(s), r = large ? 14 : 7;
    if (d?.station === s.id) circle(s, r + 9, active);
    ctx.save();
    ctx.fillStyle = '#1c2529';
    ctx.beginPath();
    ctx.arc(x, z, r + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = markers.fuel;
    ctx.beginPath();
    ctx.moveTo(x, z - r * 0.9);
    ctx.quadraticCurveTo(x + r * 0.75, z, x + r * 0.55, z + r * 0.35);
    ctx.arc(x, z + r * 0.25, r * 0.56, 0.18, Math.PI - 0.18);
    ctx.quadraticCurveTo(x - r * 0.75, z, x, z - r * 0.9);
    ctx.fill();
    ctx.restore();
    targets.push({ access: s.arrival, x, z, cx: x, cz: z, radius: r + 9 });
  }
  for (const { office } of visibleFields) {
    const x = X(office),
      z = Z(office);
    circle(office, large ? 17 : 9, '#0c3044');
    ctx.save();
    ctx.fillStyle = '#8eeaff';
    ctx.font = 'bold ' + (large ? 26 : 15) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✈', x, z);
    ctx.restore();
    targets.push({ access: office, x, z, cx: x, cz: z });
  }
  for (const access of large ? [...accesses, ...midpoints] : accesses) {
    const link = access.ring === 'link';
    const selected = d === access;
    const x = X(access),
      z = Z(access);
    const off = x < 0 || x > W || z < 0 || z > H;
    if (off && (large || !selected)) continue;
    const r = large ? (scale < 0.16 ? 0.76 : 1) : 0.72;
    let cx = x,
      cz = link ? z : z + (large && access.z > 0 ? 58 : -58) * r;
    if (off) {
      const dx = x - W / 2,
        dz = z - H / 2;
      const f = Math.min((W / 2 - 34) / Math.abs(dx), (H / 2 - 27) / Math.abs(dz));
      cx = W / 2 + dx * f;
      cz = H / 2 + dz * f;
    }
    cx = clamp(cx, 39 * r, W - 39 * r);
    cz = clamp(cz, 31 * r, H - 31 * r);
    if (!large && cx > W - 82 && cz < 76) cz = 76;
    const border = selected ? active : ink[access.ring];
    if (!off && !link) {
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
    ctx.fillStyle = 'white';
    ctx.font = 'bold 25px system-ui';
    ctx.fillText(access.code, 0, 0);
    ctx.restore();
    targets.push({ access, x, z, cx, cz });
  }
  if (large)
    for (const place of businesses) {
      if (scale <= 1 && !place.yard && place !== speedway) continue;
      const x = X(place),
        z = Z(place);
      targets.push({ access: place, x, z, cx: x, cz: scale > 1 ? placeLabelY(place) : z });
    }
  for (const craft of w.aircraft || []) {
    if (craft === flight || secrets.some((i) => dist(i, craft) < i.r && !p.found?.includes(i.place)))
      continue;
    const x = X(craft),
      y = Z(craft);
    if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
    const angle = craft.a + rotation;
    let cx = x,
      cy = y;
    // Fan out the two parked aircraft along the runway when their stands
    // would overlap each other and the rental office at city scale.
    const parked = large && !craft.crew.length && !craft.ticket && !craft.visit && !craft.airborne;
    const field = parked && fieldById(craft.field);
    if (field && scale < 1.4) {
      const spread = Math.min(1, (1.4 - scale) / 0.8);
      const along = (craft.type === 'plane' ? -36 : 36) * spread;
      const across = 24 * field.side * spread;
      cx = clamp(x + field.dx * along + field.dz * across, 18, W - 18);
      cy = clamp(y + field.dz * along - field.dx * across, 18, H - 18);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(cx, cy);
      ctx.lineWidth = 2;
      ctx.strokeStyle = markers.aircraft;
      ctx.stroke();
      circle(craft, 3, markers.aircraft);
    }
    if (field) targets.push({ access: field.office, x, z: y, cx, cz: cy, radius: 20 });
    headingMarker(ctx, craft.type, cx, cy, angle, large ? 1.2 : 0.8, markers.aircraft);
  }
  // Noa or Leo away from the player, at the edge when they are off the map
  if (mate) {
    const x = X(mate) - W / 2, z = Z(mate) - H / 2, r = large ? 21 : 10;
    const ratio = Math.min(1, (W / 2 - r - 3) / Math.abs(x), (H / 2 - r - 3) / Math.abs(z));
    ctx.save();
    ctx.translate(W / 2 + x * ratio, H / 2 + z * ratio);
    for (const [size, color] of [[r + 2, '#102932'], [r, '#fff'], [r - 2, markers.mate]]) {
      ctx.beginPath();
      ctx.arc(0, 0, size, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.font = `bold ${large ? 22 : 11}px system-ui`;
    ctx.fillText([...mate.name][0], 0, 0.5);
    if (large) {
      // The name stays on the map, and off the arrow of the player.
      const at = x * ratio, left = at > W / 2 - 110 || (at > 110 - W / 2 && X(q) - W / 2 > at);
      ctx.textAlign = left ? 'right' : 'left';
      ctx.font = 'bold 24px system-ui';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#102932';
      ctx.strokeText(mate.name, left ? -29 : 29, 0.5);
      ctx.fillText(mate.name, left ? -29 : 29, 0.5);
    }
    ctx.restore();
  }
  const focus = flight || q;
  headingMarker(
    ctx,
    flight?.type || 'player',
    X(focus),
    Z(focus),
    focus.a + rotation,
    large ? 1.3 : 1,
    'white',
  );
  if (!large) {
    compass(ctx, rotation);
    const district = districtAt(q.x, q.z);
    if (district) {
      ctx.save();
      ctx.font = 'bold 21px system-ui';
      ctx.textAlign = 'left';
      ctx.strokeStyle = '#102128';
      ctx.lineWidth = 6;
      ctx.strokeText(district.name, 13, H - 20);
      ctx.fillStyle = '#fff';
      ctx.fillText(district.name, 13, H - 20);
      ctx.restore();
    }
  }
  return targets;
}

const placesKey = 'vc.hydratationCity.places.v1';
const coordinates = (p) => [p.x, p.z].map((v) => 3 * Math.round(v / 3)).join(' / ') + ' m';

function savedPlaces(side, element, button, t, current, pick) {
  let places = [];
  try {
    const data = JSON.parse(localStorage.getItem(placesKey));
    if (Array.isArray(data))
      for (const item of data) {
        if (
          !item ||
          typeof item.savedName !== 'string' ||
          !item.savedName.trim() ||
          ![item.x, item.z, item.y].every(Number.isFinite) ||
          outside(item.x, item.z)
        )
          continue;
        const { x, y, z, floor, savedName } = item;
        places.push({ x, y, z, floor, savedName });
      }
  } catch {
    /* Storage may be unavailable in private browsing. */
  }
  let snapshot;
  const toggle = button(
    '+  ' + t('saveHere'),
    () => {
      editor.hidden = !editor.hidden;
      toggle.setAttribute('aria-expanded', String(!editor.hidden));
      status.textContent = '';
      if (!editor.hidden) {
        const { x, y, z, floor } = current();
        snapshot = { x, y, z, floor };
        name.value = '';
        name.focus();
      }
    },
    side,
    'A',
  );
  toggle.setAttribute('aria-expanded', 'false');
  const editor = element('form', '', side);
  editor.className = 'map-editor';
  editor.hidden = true;
  const name = element('input', '', editor);
  name.type = 'text';
  name.maxLength = 40;
  name.required = true;
  name.placeholder = t('placeName');
  name.setAttribute('aria-label', name.placeholder);
  button(t('savePlace'), null, editor, 'Enter');
  const saved = element('select', '', side);
  saved.className = 'map-saved';
  saved.setAttribute('aria-label', t('savedPlaces'));
  selectKey(saved, 'L');
  const status = element('small', '', side);
  status.setAttribute('role', 'status');
  function populate() {
    saved.replaceChildren();
    const prompt = element('option', t('savedPlaces') + ' (' + places.length + ')', saved);
    prompt.disabled = prompt.selected = true;
    prompt.value = '';
    places.forEach((d, i) => (element('option', d.savedName + ' · ' + coordinates(d), saved).value = i));
    saved.disabled = !places.length;
  }
  populate();
  saved.onchange = () => pick(places[saved.value]);
  editor.onsubmit = (event) => {
    event.preventDefault();
    const savedName = name.value.trim();
    if (!savedName || places.some((d) => d.savedName === savedName)) {
      status.textContent = t(savedName ? 'placeExists' : 'placeName');
      name.select();
      return;
    }
    const next = [{ ...snapshot, savedName }, ...places];
    try {
      localStorage.setItem(placesKey, JSON.stringify(next));
    } catch {
      status.textContent = t('placeError');
      return;
    }
    places = next;
    populate();
    toggle.click();
    status.textContent = t('placeSaved') + ' · ' + savedName;
    toggle.focus();
  };
  return () => places;
}

function mapKey(pane, help, element, t) {
  help.hidden = false;
  help.title = t('legend');
  help.setAttribute('aria-label', help.title);
  help.setAttribute('aria-expanded', 'false');
  const key = element('div', '', pane);
  key.tabIndex = 0;
  key.id = 'map-legend';
  key.hidden = true;
  help.setAttribute('aria-controls', key.id);
  element('b', t('legend'), key);
  for (const [label, color, symbol] of [
    ['you', 'white', '➤'],
    ['north', '#ff6258', '▲ N'],
    ['guidance', active, '━●'],
    ['partnerName', markers.mate],
    ['otherPlayers', markers.player],
    ['police', 'linear-gradient(#ed2647 50%, #156df4 50%)'],
    ['carsOnMap', markers.cars],
    ['freeTesla', markers.tesla],
    ['courierBike', markers.courier],
    ['armoredTruck', markers.armored, '$'],
    ['skate', markers.skate],
    ['busStop', markers.busStop, '■'],
    ['airfield', '#8eeaff', '✈'],
    ['takeLift', '#ff6366', '●━'],
    ['skiRuns', '#28d5a2', '━━'],
    ['run3', '#708bff', '━━'],
    ['planeOnMap', markers.aircraft, '✈'],
    ['trike', markers.aircraft, '➤'],
    ['carRental', '#07529c', 'P'],
    ['usedCars', markers.usedCars, '$'],
    ['fuelStations', markers.fuel, '⛽'],
    ['shootingClubs', markers.clubs, '◎'],
    ['resorts', markers.resorts, '☂'],
    ['lake', markers.lake, '≈'],
    ['lakeHomes', markers.mansions, '⌂'],
    ['pierPark', markers.park, '★'],
    ['bars', markers.bars],
    ['shopsMap', markers.shops],
    ['yard', markers.yard],
    ['access', ink.I, 'I-1'],
    ['access', ink.II, 'II-1'],
    ['regionalLinks', ink.link, 'NE'],
    ['regionalRoad', ink.R, '━━'],
  ]) {
    const row = element('div', '', key);
    const icon = element('i', symbol, row);
    if (symbol) icon.style.color = color;
    else icon.style.background = color;
    element(
      'span',
      label === 'access' ? t('access') + ' · ' + t('express') + ' ' + symbol.split('-')[0] : t(label),
      row,
    );
  }
  element('p', t('axes'), key);
  element('p', t('mapGuide'), key);
  help.onclick = () => {
    key.hidden = !key.hidden;
    help.setAttribute('aria-expanded', String(!key.hidden));
    if (!key.hidden) key.scrollTop = 0;
  };
}

const closestUsed = (p) => usedLots.map((l) => l.desk).sort((a, b) => dist(p, a) - dist(p, b))[0];

export const modelKey = (type) => (type === 'car' ? 'sedan' : type === 'taxi' ? 'cab' : type);
// `tracked` keeps the mark on a car that moves on.
const carTarget = (car) => ({ x: car.x, z: car.z, floor: car.floor, vehicle: modelKey(car.type), tracked: car.id });

function carFinder(side, element, w, p, t, pick) {
  const cars = element('select', '', side);
  cars.className = 'map-cars';
  cars.setAttribute('aria-label', t('findCar'));
  selectKey(cars, 'C');
  cars.onkeydown = (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (!event.repeat) showChoices(cars, t);
  };
  const prompt = element('option', t('findCar'), cars);
  prompt.value = '';
  prompt.disabled = prompt.selected = true;
  const owned = ownedModels(w, p);
  for (const type of p.ownedModels ?? []) owned.add(type);
  const available = new Map();
  for (const car of w.cars) {
    if (
      !isCar(car) ||
      car.type === 'bus' ||
      car.exhibit ||
      car.sale ||
      car.rebuild ||
      car.breakdown ||
      car.wreck ||
      car.ramp ||
      (car.loan && car.loan !== p.id) ||
      car.carrier ||
      car.police ||
      car.sinking ||
      car.driver ||
      car.ai ||
      car.owner
    )
      continue;
    const old = available.get(car.type);
    if (!old || dist(p, car) < dist(p, old)) available.set(car.type, car);
  }
  const names = new Intl.Collator(document.documentElement.lang, { numeric: true, sensitivity: 'base' });
  const models = [...available.values()].map((car) => ({
    car, name: t(modelKey(car.type)) + (owned.has(car.type) ? ' *' : ''),
  }));
  for (const { car, name } of models.sort((a, b) => names.compare(a.name, b.name))) {
    const distance = Math.round(dist(p, car)) + ' m';
    const price = p.offer?.car === car.id ? p.offer.price : salePrice(car);
    const amount = '$' + price.toLocaleString(document.documentElement.lang);
    const option = element('option', [name, distance, amount].join(' · '), cars);
    option.value = car.type;
    Object.assign(option.dataset, { name, distance, price, amount });
  }
  cars.disabled = cars.options.length === 1;
  cars.onchange = () => {
    const car = available.get(cars.value);
    if (car) pick({ x: car.x, z: car.z, floor: car.floor, vehicle: modelKey(car.type) });
  };
}

// The home of a listing: a house on a pin, and its name
function listed(canvas, home, x, y, t) {
  const c = canvas.getContext('2d'), name = homeName(home.estate, t);
  c.save();
  c.translate(x, y);
  c.fillStyle = '#008f7d', c.strokeStyle = '#ffffff', c.lineWidth = 5;
  c.beginPath(), c.moveTo(0, 0), c.lineTo(-20, -30), c.arc(0, -50, 30, Math.PI * 0.77, Math.PI * 0.23), c.closePath(), c.stroke(), c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath(), c.moveTo(0, -69), c.lineTo(20, -52), c.lineTo(14, -52), c.lineTo(14, -35), c.lineTo(-14, -35), c.lineTo(-14, -52), c.lineTo(-20, -52), c.fill();
  c.font = '700 26px system-ui', c.textAlign = 'center', c.textBaseline = 'middle';
  const wide = c.measureText(name).width + 28, at = clamp(0, wide / 2 + 8 - x, canvas.width - wide / 2 - 8 - x);
  c.fillStyle = '#006056';
  c.beginPath(), c.roundRect(at - wide / 2, 12, wide, 40, 10), c.fill();
  c.fillStyle = '#ffffff', c.fillText(name, at, 33);
  c.restore();
}
export function mapPanel({
  layer,
  lowRoad,
  target,
  mark,
  settings,
  saveSetting,
  position,
  help,
  element,
  button,
  w,
  p,
  t,
  goal,
  mate,
  garage,
  pin,
  select,
  teleport,
  pilot,
  quickButton,
  job,
  locate,
  driven,
  marked,
  shown,
  modelName,
}) {
  const root = element('div');
  root.className = 'map-layout';
  const pane = element('div', '', root);
  pane.className = 'map-pane';
  const canvas = element('canvas', '', pane);
  canvas.width = canvas.height = 1000;
  canvas.setAttribute('aria-label', t('map'));
  const side = element('div', '', root);
  side.className = 'map-options';
  let auto = !!pilot;
  let preview;
  const jump = button(t('teleport'), () => teleport(preview ?? goal()[0]), side, 'Z');
  jump.id = 'map-teleport';
  const back = button(t('teleportLast'), () => teleport(p.cameFrom), side, 'V');
  back.id = 'map-teleport-last';
  function updateTeleport() {
    jump.hidden = !w.soloControls;
    jump.disabled = !(preview ?? goal()[0]);
    back.hidden = !w.soloControls || !p.cameFrom;
    if (p.cameFrom) back.title = coordinates(p.cameFrom);
  }
  layer.setAttribute('aria-pressed', String(!!settings.satellite));
  layer.onclick = () => {
    saveSetting('satellite', !settings.satellite);
    layer.setAttribute('aria-pressed', String(settings.satellite));
    draw();
  };
  // For whoever drives, for the autopilot and for Noa at the wheel.
  lowRoad.title = t('byStreets');
  lowRoad.setAttribute('aria-pressed', String(!!settings.byStreets));
  lowRoad.onclick = () => {
    saveSetting('byStreets', !settings.byStreets);
    lowRoad.setAttribute('aria-pressed', String(settings.byStreets));
    draw();
  };
  mark.disabled = true;
  mark.onclick = () => {
    if (preview) pick(preview);
  };
  function pick(d) {
    select(d, auto);
  }
  if (pilot) {
    const toggle = button(
      t('pilot'),
      () => {
        auto = !auto;
        toggle.setAttribute('aria-pressed', String(auto));
        if (preview) draw();
      },
      side,
      'P',
    );
    toggle.setAttribute('aria-pressed', 'true');
    quickButton(side, (enabled) => {
      if (enabled) {
        auto = true;
        toggle.setAttribute('aria-pressed', 'true');
      }
      if (preview) draw();
    });
    if (job) button(t('autoJob'), () => pick(job), side, 'T');
  }
  // For Noa at the wheel: the point that is on the map already.
  if (marked) {
    const kind = marked.vehicle || marked.place || marked.task;
    const name = marked.savedName ?? (marked.ramps ? accessName(marked, t) : kind ? t(kind) : coordinates(marked));
    button(t('markedSpot') + ' · ' + name, () => pick(marked), side, 'P').id = 'map-marked';
  }
  carFinder(side, element, w, p, t, pick);
  const owned = trackedCars(p);
  if (owned.length) {
    const cars = element('select', '', side);
    cars.id = 'map-my-cars';
    cars.setAttribute('aria-label', t('myCars'));
    selectKey(cars, '[');
    const title = element('option', t('myCars'), cars);
    title.selected = title.disabled = true;
    for (const car of owned)
      element('option', [modelName(car), car.plate, Math.round(dist(p, car)) + ' m', car.taken && t('gpsTaken')].filter(Boolean).join(' · '), cars).value = car.id;
    cars.onchange = () => pick(carTarget({ ...owned.find((c) => c.id === cars.value), ...p.gps?.[cars.value] }));
  } else {
    const empty = button(t('myCars'), () => { hint.hidden = !hint.hidden; }, side, '[');
    empty.id = 'map-my-cars';
    const hint = element('small', t('myCarsNone'), side);
    hint.hidden = true;
  }
  const rail = element('div', '', pane);
  rail.className = 'map-zoom';
  const zoom = element('input', '', rail);
  zoom.type = 'range';
  zoom.min = 0;
  zoom.max = 100;
  zoom.value = Number.isFinite(settings.mapZoom) ? settings.mapZoom : 30;
  zoom.setAttribute('aria-label', t('zoom'));
  zoom.setAttribute('aria-orientation', 'vertical');
  const size = element('output', '', pane);
  const format = new Intl.NumberFormat(document.documentElement.lang, { maximumFractionDigits: 1 });
  const distance = (m) => (m < 1000 ? Math.round(m) + ' m' : format.format(m / 1000) + ' km');
  let center, scale, targets, pan;
  function draw() {
    const level = zoom.valueAsNumber;
    // A logarithmic scale keeps fine adjustments useful at neighbourhood level.
    const span = level <= 30 ? 10000 * 0.35 ** (level / 30) : 3500 * (1 / 14) ** ((level - 30) / 70);
    scale = canvas.width / span;
    const focus = p.drone || p;
    const limit = 5000 - span / 2;
    // Keep both rings in view at city scale, then follow the player.
    const margin = span * clamp((60 - level) / 80, 0, 0.36);
    const axis = (k) =>
      clamp(
        pan?.[k] ?? (k === 'z' && focus.z > 3500 ? focus.z : focus[k] - clamp(focus[k], -margin, margin)),
        -limit,
        limit + (k === 'z' ? 5000 : 0),
      );
    center = { x: axis('x'), z: axis('z') };
    if (pan) pan = center;
    const destination = preview ?? goal()[0];
    updateTeleport();
    target.hidden = !destination;
    target.textContent = destination ? coordinates(destination) : '';
    target.title = t(preview ? 'previewRoute' : 'markedPoint');
    target.setAttribute('aria-label', target.title + ' ' + target.textContent);
    const guide = preview ? (auto ? pilotRoute(p, preview, pilot.quick, undefined, settings.byStreets) : null) : pilot?.route;
    targets = chart(canvas, scale, center, w, p, destination, t, true, guide, {
      satellite: settings.satellite,
      preview: !!preview,
      byStreets: settings.byStreets,
      mate: mate?.(),
    });
    if (preview?.chosen) listed(canvas, preview, (preview.x - center.x) * scale + canvas.width / 2, (preview.z - center.z) * scale + canvas.height / 2, t);
    size.textContent = distance(span);
    zoom.setAttribute('aria-valuetext', size.textContent);
  }
  // The player and all of these places in one picture
  function frame(places) {
    const all = [p.drone || p, ...places], [x, z] = ['x', 'z'].map((k) => all.map((o) => o[k]));
    const [west, east, north, south] = [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)];
    const span = clamp(Math.max(east - west, south - north) * 1.45, 900, 10000);
    zoom.value = span > 3500 ? (30 * Math.log(span / 10000)) / Math.log(0.35) : 30 + (70 * Math.log(span / 3500)) / Math.log(1 / 14);
    pan = { x: (west + east) / 2, z: (north + south) / 2 };
  }
  // Opened to locate something
  if (shown?.chosen) {
    // From a listing: the home is chosen already, with the streets around it.
    preview = shown;
    pan = { x: shown.x, z: shown.z };
    zoom.value = 62;
    mark.disabled = false;
  } else if (shown) frame([shown]);
  zoom.oninput = () => {
    saveSetting('mapZoom', zoom.valueAsNumber);
    draw();
  };
  const adjust = (delta) => {
    zoom.value = zoom.valueAsNumber + delta;
    zoom.oninput();
  };
  button('+', () => adjust(5), rail, '+').setAttribute('aria-label', t('zoomIn'));
  rail.append(zoom);
  button('−', () => adjust(-5), rail, '-').setAttribute('aria-label', t('zoomOut'));
  canvas.onwheel = (e) => {
    e.preventDefault();
    adjust(-Math.sign(e.deltaY) * 3);
  };
  let drag;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, center };
  };
  canvas.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return;
    const x = e.clientX - drag.x,
      z = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(x, z) < 5) return;
    drag.moved = true;
    const factor = canvas.width / (canvas.getBoundingClientRect().width * scale);
    pan = { x: drag.center.x - x * factor, z: drag.center.z - z * factor };
    draw();
  };
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    if (drag?.id === e.pointerId) drag = null;
  };
  button(t('allAddresses'), openAddresses, side, 'R').id = 'map-addresses';
  const saved = savedPlaces(side, element, button, t, () => p, pick);
  mapKey(pane, help, element, t);
  position.title = t('axes');
  position.setAttribute('aria-label', t('coordinates'));
  position.textContent = coordinates(p);
  const residence = home(p.lot);
  // By car to the garage, and on foot to the door
  const homeTarget =
    w.cars.some((c) => c.driver === p.id || c.passenger === p.id)
      ? { ...garage(p), floor: 'G', ...(p.primary && { place: 'garage' }) }
      : p.primary && p.primary !== 'home'
        ? mainResidence(p)
        : { x: residence.x + doorX, z: residence.z + 8.8, floor: 'G', place: 'home' };
  const poi = element('div', '', side);
  poi.className = 'map-places';
  const board = !hasBoard(p) && !p.boardChase && nearestBoard(w, p);
  const stops = w.transit ? busStops.map(s => ({ ...s.sign, name: s.name, number: s.number, floor: 'G', place: 'busStop' })) : [];
  const shortcuts = [
    [t('home'), homeTarget],
    [t('usedCars'), closestUsed(p), '.'],
    [t('tuning'), tuning, 'I'],
    [t('fuelStation'), nearestStation(p).arrival, 'G'],
    ['Maré', { x: -128, z: -17 }],
    ['Alto', drop],
    [t('yard'), closestYard(p)],
    [t('dealer'), dealer],
    [t('bars'), bars],
    [t('armory'), armory],
    ...(board ? [[t('skate'), { ...board, floor: 'G', place: 'skate' }]] : []),
    ...(stops.length ? [[t('busStop'), stops.reduce((a, b) => dist(p, a) < dist(p, b) ? a : b), '0']] : []),
    [t('blackMarket'), blackMarket, 'D'],
    [t('barber'), barber, 'O'],
    [t('clothingStore'), clothingStore, 'Q'],
    [t('agency'), agency, 'H'],
    [t('bankOffice'), bankOffice, 'N'],
    [t('lawyer'), lawyer, 'J'],
    [t('truckCompany'), truckCompany, 'E'],
    [t('workshop'), workshop, 'W'],
    [t('skiStation'), { ...lifts[0].base, z: lifts[0].base.z + 8, floor: 'G', place: 'skiStation' }, 'K'],
    // Last, so that the numbers of the other places stay what they were
    [t('skatepark'), { x: 71, z: -91, floor: 'G', place: 'skatepark' }],
  ];
  for (const [label, d, key] of shortcuts)
    button(label, () => pick(d), poi, key).setAttribute('aria-pressed', String(pin === d));

  function openAddresses() {
    const entries = [];
    function add(label, target, alias = '', choose = pick) {
      const metres = dist(p, target);
      entries.push({ label, alias, metres, distance: distance(metres), selected: target === pin, choose: () => choose(target) });
    }
    // List every branch of a service whose shortcut picks the nearest one.
    for (const [label, d] of shortcuts)
      if (!yards.includes(d) && !stops.includes(d) && !usedLots.some(l => l.desk === d) && !d.station) add(label, d);
    add(t('speedway'), speedway);
    for (const door of ownHomes(p)) add(homeName(door.estate, t), door, t('estateMine'));
    for (const yard of yards) add(t('yard') + ' · ' + yard.name, yard);
    for (const stop of stops) add([t('busStop'), stop.number, t(stop.name)].join(' · '), stop);
    for (const [i, station] of stations.entries())
      add(t('skiStation') + ' · ' + (i + 1), { ...station, place: 'skiStation', floor: 'G' });
    for (const a of accesses) add(a.code + ' · ' + accessName(a, t), a, t('ramps'));
    for (const link of midpoints)
      add(link.code + ' · ' + t('regionalLinks') + ' · ' + t(link.place), link, t('express'));
    for (const field of fieldsFor(p)) add(t('airfield') + ' ' + field.id.toUpperCase(), field.office);
    for (const s of fuelStations) add(stationName(s.id, t), s.arrival, t('fuelStations'), driven || (pilot && auto) ? pick : locate);
    for (const branch of branches) {
      const name = branch.city ? 'Central · ' + t(branch.id.slice(-2).toUpperCase()) : t('airfield') + ' ' + branch.id.toUpperCase();
      add(t('carRental') + ' · ' + name, rentalTarget(branch, w, p));
    }
    const courier = w.cars
      .filter(c => c.courier && !c.driver && (!c.owner || c.owner === p.id))
      .sort((a, b) => Number(a.ai || false) - Number(b.ai || false) || dist(a, p) - dist(b, p))[0];
    if (courier) add(t('courierBike'), { x: courier.x, z: courier.z, floor: courier.floor, vehicle: 'courierBike' });
    for (const [category, places] of [
      ['shootingClubs', clubs.map(c => c.door)],
      ['usedCars', usedLots.map(l => l.desk)],
      ['resorts', resorts.map(r => r.arrival)],
      ['pierPark', [pier.arrival]],
      ['lake', [shorefront.arrival]],
      ['lakeHomes', mansions.map(h => h.arrival)],
    ]) {
      for (const d of places)
        add(t(d.place), d, t(category) + ' ' + t('explore'), driven || (pilot && auto) ? pick : locate);
    }
    for (const d of [prison.arrival, ...marinas, meet, ...bases, bankFront, ...secrets.filter(i => p.found?.includes(i.place))]) {
      const dock = p.boat && docks.find(m => m.place === d.place);
      add(t(d.place), dock ? { ...dock.berth, place: d.place } : d, t('explore'));
    }
    if (p.cameFrom) add(t('teleportLast'), p.cameFrom, coordinates(p.cameFrom));
    for (const d of saved()) add(d.savedName, d, t('savedPlaces'));
    entries.sort((a, b) => a.metres - b.metres);

    // Keep named destinations ahead of the thousands of building entrances.
    const doors = [];
    for (const a of addresses) {
      if (a.type === 'rental') continue; // The branch above also handles returns.
      const name = [a.b.resort && t(a.b.resort.name), floorName(a, 0, t), districtAt(a.x, a.z)?.name, '#' + (a.id + 1)]
        .filter(Boolean).join(' · ');
      const x = a.x + a.nx, z = a.z + a.nz;
      doors.push({ x, z, y: height(x, z), floor: 'G', savedName: name });
    }
    doors.sort((a, b) => dist(p, a) - dist(p, b));
    for (const d of doors) add(d.savedName, d);
    showAddresses(entries, t);
  }
  if (pin) button(t('clearPin'), () => select(null), side, 'X');
  draw();
  canvas.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return;
    const moved = drag.moved;
    drag = null;
    if (moved) return;
    const rect = canvas.getBoundingClientRect();
    const u = ((e.clientX - rect.left) * canvas.width) / rect.width,
      v = ((e.clientY - rect.top) * canvas.height) / rect.height;
    const hit = targets
      .map((target) => ({
        ...target,
        distance: Math.min(Math.hypot(target.x - u, target.z - v), Math.hypot(target.cx - u, target.cz - v)),
      }))
      .filter((o) => o.distance < (o.radius ?? 39))
      .sort((a, b) => a.distance - b.distance)[0];
    preview = hit?.access ?? {
      x: center.x + (u - canvas.width / 2) / scale,
      z: center.z + (v - canvas.height / 2) / scale,
    };
    mark.disabled = false;
    draw();
  };
  // A remote pilot can move while the map viewer stays still.
  const aircraftState = () => (w.aircraft || []).map((c) => [c.x, c.z, c.a, c.crew.length]).join('|');
  const gpsState = () => pin?.tracked && JSON.stringify(p.gps?.[pin.tracked]);
  let last = coordinates(p),
    lastGps = gpsState(),
    lastAircraft = aircraftState();
  return (world, player) => {
    w = world;
    p = player;
    updateTeleport();
    const value = coordinates(p);
    const aircraft = aircraftState();
    const gps = gpsState();
    if (value !== last || aircraft !== lastAircraft || gps !== lastGps) {
      lastAircraft = aircraft;
      lastGps = gps;
      position.textContent = last = value;
      draw();
    }
  };
}
