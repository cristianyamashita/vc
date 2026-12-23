import { R, W, TAU, river, hexAt, RINGS } from './world.js';
import { citySite, districts } from './cities.js';
import { itinerary } from './journey.js';
import { ground, owns, fits, adjacent } from './rules.js';
import {
  foreign,
  town,
  banners,
  capital,
  all,
  baseFor,
  isCity,
  ownedBy,
  campaignPosition,
  isFrontier,
  defense,
} from './realms.js';

export const vertices = (cell, r = R) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (TAU * (i - 0.5)) / 6;
    return [cell.x + Math.cos(a) * r, cell.z + Math.sin(a) * r];
  });
export function available(c, g, preview) {
  if (!preview) return false;
  if (preview === 'foundCity') return citySite(g, c);
  if (preview === 'annex') return !owns(g, c) && adjacent(g, c) && !foreign(g, c.key);
  if (!owns(g, c)) return false;
  if (preview === 'upgradeHome') return g.buildings[c.key]?.kind === 'house' && g.buildings[c.key].level < 2;
  if (g.buildings[c.key]) return false;
  if (preview === 'gather') return !g.cooldowns[c.key];
  return fits(g, c).includes(preview);
}

const colors = {
  meadow: '#9ba957',
  river: '#277f8b',
  forest: '#426b45',
  oreVein: '#929186',
  goldVein: '#a79167',
  ruin: '#a77852',
};
const span = (world) => (RINGS * 2 + (world.size > 1 + 3 * RINGS * (RINGS + 1) ? 4 : 2)) * W;
// The campaign view fits our seat and the chosen enemy to the touch surface.
// Keep its inverse transform with the canvas so pointer and map stay in sync.
const frames = new WeakMap();
function frameMap(canvas, world, g, enemy, choice) {
  const frame = { x: 0, z: 0, side: span(world) };
  if (enemy) {
    const cells = [baseFor(g, world, 0, choice), ...town(g, enemy).owned].map((k) => world.get(k));
    const xs = cells.map((c) => c.x),
      zs = cells.map((c) => c.z);
    frame.x = (Math.max(...xs) + Math.min(...xs)) / 2;
    frame.z = (Math.max(...zs) + Math.min(...zs)) / 2;
    frame.side =
      Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs), 4 * W) + 2.65 * W;
  }
  frames.set(canvas, frame);
  return frame;
}
function campaign(ctx, g, world, enemy, choice) {
  ctx.fillStyle = 'rgba(4,22,25,.36)';
  ctx.fillRect(-128, -128, 256, 256);
  const origin = baseFor(g, world, 0, choice);
  const affected = region(g, world, choice);
  route(ctx, itinerary(world, origin, choice).points, '#fff1bc', [1.5, 1.2]);
  marker(ctx, world.get(origin), 0);
  for (const key of town(g, enemy).owned) {
    if (!isFrontier(g, world, enemy, key)) continue;
    const c = world.get(key),
      selected = choice === key;
    ctx.beginPath();
    for (const [x, z] of vertices(c, 4.87)) ctx.lineTo(x, z);
    ctx.closePath();
    ctx.fillStyle = selected ? '#9e3430' : affected.has(key) ? '#603f26' : '#173336';
    ctx.fill();
    ctx.lineWidth = selected ? 0.89 : 0.49;
    ctx.strokeStyle = selected ? '#fff7d9' : banners[enemy].color;
    ctx.stroke();
    const core = isCity(g, key);
    ctx.fillStyle = selected ? '#fff8db' : '#ffffff';
    if (core) {
      ctx.beginPath();
      for (const [x, y] of [
        [-2, -2.65],
        [-1, -1.9],
        [0, -3],
        [1, -1.9],
        [2, -2.65],
        [1.48, -1.1],
        [-1.48, -1.1],
      ])
        ctx.lineTo(c.x + x, c.z + y);
      ctx.fill();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 3.9px system-ui';
    ctx.fillText(defense(g, world, enemy, 0, key).strength, c.x, c.z + (core ? 1.1 : 0.23));
  }
}
function route(ctx, points, color, dash) {
  ctx.beginPath();
  for (const p of points) ctx.lineTo(p.x, p.z);
  ctx.setLineDash(dash);
  ctx.strokeStyle = '#172c2e';
  ctx.lineWidth = 1.55;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.92;
  ctx.stroke();
  ctx.setLineDash([]);
}
function marker(ctx, c, i, military = false, provincial = false) {
  ctx.save();
  ctx.translate(c.x, c.z);
  const r = military ? 2.9 : 3.97;
  ctx.fillStyle = '#112729';
  ctx.strokeStyle = banners[i].color;
  ctx.lineWidth = 1.21;
  ctx.beginPath();
  if (military) {
    ctx.rotate(Math.PI * 0.25);
    ctx.rect(-r, -r, 2 * r, 2 * r);
  } else ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  ctx.stroke();
  if (provincial) {
    ctx.fillStyle = banners[i].color;
    ctx.beginPath();
    ctx.moveTo(-2.55, -0.4);
    ctx.lineTo(0, -2.55);
    ctx.lineTo(2.55, -0.4);
    ctx.lineTo(1.88, -0.4);
    ctx.lineTo(1.88, 1.9);
    ctx.lineTo(-1.88, 1.9);
    ctx.lineTo(-1.88, -0.4);
    ctx.fill();
  } else if (!military) {
    ctx.beginPath();
    ctx.moveTo(-2.65, -1.88);
    ctx.lineTo(-1.13, -0.6);
    ctx.lineTo(0, -2.32);
    ctx.lineTo(1.13, -0.6);
    ctx.lineTo(2.65, -1.88);
    ctx.lineTo(1.89, 1.65);
    ctx.lineTo(-1.89, 1.65);
    ctx.closePath();
    ctx.fillStyle = banners[i].color;
    ctx.fill();
  } else {
    ctx.fillStyle = '#ff957c';
    ctx.fillRect(-1.85, -1.85, 3.7, 3.7);
  }
  ctx.restore();
}
function region(g, world, key) {
  if (!isCity(g, key)) return new Set();
  return new Set(districts(g, world, ownedBy(g, key)).find((d) => d.key === key).plots);
}
function outlineDistrict(ctx, world, plots) {
  for (const key of plots) {
    const c = world.get(key),
      pts = vertices(c);
    ctx.fillStyle = '#ffda553e';
    ctx.beginPath();
    pts.forEach(([x, z]) => ctx.lineTo(x, z));
    ctx.fill();
    for (let j = 0; j < 6; j++)
      if (!plots.has(c.neighbors[j])) {
        ctx.beginPath();
        ctx.moveTo(...pts[j]);
        ctx.lineTo(...pts[(j + 1) % 6]);
        ctx.lineWidth = 1.45;
        ctx.strokeStyle = '#37200c';
        ctx.stroke();
        ctx.lineWidth = 0.89;
        ctx.strokeStyle = '#fff398';
        ctx.stroke();
      }
  }
}
export function drawMap(canvas, g, world, look, distance, yaw, choice, wide = false) {
  const ctx = canvas.getContext('2d'),
    width = canvas.width,
    enemy = Number(canvas.dataset.enemy),
    frame = frameMap(canvas, world, g, enemy, choice),
    scale = width / frame.side;
  ctx.save();
  ctx.clearRect(0, 0, width, width);
  ctx.translate(width / 2, width / 2);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#182f30';
  ctx.fillRect(-frame.side / 2, -frame.side / 2, frame.side, frame.side);
  ctx.translate(-frame.x, -frame.z);
  for (const c of world.values()) {
    ctx.beginPath();
    vertices(c).forEach(([x, z]) => ctx.lineTo(x, z));
    ctx.closePath();
    const owner = foreign(g, c.key);
    ctx.fillStyle = colors[ground(town(g, owner), c)];
    if (c.type === 'river') ctx.fillStyle = '#8aa963';
    ctx.globalAlpha = owns(g, c) ? 1 : 0.69;
    ctx.fill();
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 0.7;
    ctx.stroke();
    if (owner) {
      ctx.fillStyle = banners[owner].color;
      ctx.globalAlpha = wide ? 0.32 : 0.54;
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.beginPath();
  for (let z = -72; z <= 72; z++) ctx.lineTo(river(z), z);
  ctx.lineWidth = 6.5;
  ctx.strokeStyle = '#57bcbb';
  ctx.stroke();
  ctx.lineWidth = 4.3;
  ctx.strokeStyle = '#278799';
  ctx.stroke();
  for (const id of all) {
    const territory = town(g, id).owned;
    for (const key of territory) {
      const c = world.get(key),
        pts = vertices(c);
      for (let j = 0; j < 6; j++)
        if (!territory.includes(c.neighbors[j])) {
          ctx.beginPath();
          ctx.moveTo(...pts[j]);
          ctx.lineTo(...pts[(j + 1) % 6]);
          ctx.lineWidth = 0.85;
          ctx.strokeStyle = banners[id].color;
          ctx.stroke();
        }
    }
  }
  for (const p of g.politics.pairs) {
    if (!p.route && (!wide || p.pact !== 'alliance')) continue;
    const start = world.get(capital(g, p.a)),
      end = world.get(capital(g, p.b));
    route(
      ctx,
      p.route ? itinerary(world, start.key, end.key).points : [start, end],
      p.route ? '#ffec96' : '#7ef5e4',
      p.route ? [2.4, 1.6] : [1, 2],
    );
  }
  for (const m of g.politics.marches) {
    route(ctx, itinerary(world, m.origin, m.site).points, '#ff7562', [3, 1.6]);
  }
  if (wide && !enemy && choice) outlineDistrict(ctx, world, region(g, world, choice));
  for (const c of world.values()) {
    const id = foreign(g, c.key),
      city = town(g, id),
      b = city.buildings[c.key],
      type = ground(city, c);
    if (b?.kind === 'hall') marker(ctx, c, id, false, c.key !== capital(g, id));
    else if (b) {
      ctx.fillStyle = id ? banners[id].color : b.kind === 'bridge' ? '#d3b897' : '#ffefe0';
      const r = 1.92;
      ctx.beginPath();
      ctx.rect(c.x - r, c.z - r, 2 * r, 2 * r);
      ctx.fill();
      ctx.lineWidth = 0.77;
      ctx.strokeStyle = '#58401e';
      ctx.stroke();
    } else if (type === 'goldVein' || type === 'oreVein' || type === 'ruin') {
      ctx.beginPath();
      ctx.arc(c.x, c.z, wide ? 1.624 : 1.278, 0, TAU);
      ctx.fillStyle = type === 'goldVein' ? '#fee284' : type === 'oreVein' ? '#c8dae1' : '#e69262';
      ctx.fill();
    }
    if (!enemy && c.key === choice) {
      ctx.beginPath();
      ctx.arc(c.x, c.z, 4.39, 0, TAU);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  for (const m of g.politics.marches) marker(ctx, campaignPosition(g, world, m), m.from, true);
  if (enemy) {
    campaign(ctx, g, world, enemy, choice);
    outlineDistrict(ctx, world, region(g, world, choice));
    ctx.restore();
    return;
  }
  if (canvas.id === 'atlas') {
    ctx.restore();
    return;
  }
  ctx.translate(look.x, look.z);
  ctx.rotate(-yaw);
  ctx.beginPath();
  ctx.rect(-distance * 0.43, -distance * 0.29, distance * 0.86, distance * 0.58);
  ctx.strokeStyle = '#fafff6';
  ctx.lineWidth = 0.79;
  ctx.stroke();
  ctx.restore();
}
export function mapTarget(canvas, e, world) {
  const r = canvas.getBoundingClientRect();
  const frame = frames.get(canvas) || { x: 0, z: 0, side: span(world) };
  const x = ((e.clientX - r.left) / r.width - 0.5) * frame.side + frame.x,
    z = ((e.clientY - r.top) / r.height - 0.5) * frame.side + frame.z;
  const c = world.get(hexAt(x, z));
  return (
    c || [...world.values()].sort((a, b) => Math.hypot(x - a.x, z - a.z) - Math.hypot(x - b.x, z - b.z))[0]
  );
}
