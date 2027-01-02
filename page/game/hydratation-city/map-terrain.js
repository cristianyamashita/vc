import { usedLots } from './car-lots.js';
import { roof as canopy, stations as fuelStations } from './fuel-stations.js';
import { lakeRoads, mansions, outline as lakeShore, planks } from './lake.js';
import { accessRoads } from './seafront.js';
import { garages } from './garage-plan.js';
import { pads } from './home-parking.js';
import { carports, drives } from './building-parking.js';
import { pits } from './garage-pits.js';
import { avenue } from './districts.js';
// A north-up relief raster shared by the map and the rotating GPS. Sample
// the actual road cuts and mountain grades only on first use.
import {
  buildings,
  yards,
  novaParking,
  localStreets,
  channel,
  terrain as ground,
  interiors,
  mix,
  paths,
  random,
  smooth,
  snowCover,
  streets,
} from './world.js';
import { blockProps, landmarks } from './roadside.js';
import { plazas } from './plazas.js';
import { areas, blocks as barBlocks } from './bar-quarter.js';
import { circles as ditch, pieces as parkPieces, skatepark } from './skatepark.js';
import { toMap, towerOf } from './towers.js';

function terrain() {
  const image = document.createElement('canvas');
  const size = 1024,
    n = 256,
    stride = n + 1;
  image.width = image.height = size;
  const ctx = image.getContext('2d');
  const pixels = ctx.createImageData(size, size);
  const noise = random(1973);
  const samples = new Float32Array(stride * stride);
  const texture = new Float32Array(samples.length);
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      samples[j * stride + i] = ground((i / n - 0.5) * 10000, (j / n - 0.5) * 10000);
      texture[j * stride + i] = noise() - 0.5;
    }
  }
  const field = (x, z) => {
    const i = Math.floor(x),
      j = Math.floor(z),
      k = j * stride + i;
    const u = smooth(x - i),
      v = smooth(z - j);
    return mix(mix(texture[k], texture[k + 1], u), mix(texture[k + stride], texture[k + stride + 1], u), v);
  };
  const grass = [100, 134, 82],
    snow = [211, 228, 241],
    rock = [105, 113, 92],
    sand = [199, 158, 104];
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = (i * n) / size,
        z = (j * n) / size;
      const k = Math.floor(z) * stride + Math.floor(x);
      const dx = mix(samples[k + 1] - samples[k], samples[k + stride + 1] - samples[k + stride], z % 1);
      const dz = mix(samples[k + stride] - samples[k], samples[k + stride + 1] - samples[k + 1], x % 1);
      const grain = field(x / 6, z / 6) * 30 + field(x, z) * 25 + (noise() - 0.5) * 22;
      const desert = smooth((i / size - 0.68) * 25);
      const ridge = smooth((0.32 - j / size) * 25);
      const cover = snowCover((i / size - 0.5) * 10000, (j / size - 0.5) * 10000);
      const light = 1 + Math.tanh((dx + dz) * 0.04) * 0.52;
      const offset = (j * size + i) * 4;
      for (let c = 0; c < 3; c++) {
        const base = mix(mix(grass[c], sand[c], desert), rock[c], ridge);
        pixels.data[offset + c] = mix(base, snow[c], cover) * mix(light, 1, cover * 0.55) + grain;
      }
      pixels.data[offset + 3] = 255;
    }
  ctx.putImageData(pixels, 0, 0);
  return image;
}

export function trace(lines) {
  const path = new Path2D();
  for (const pts of lines) {
    path.moveTo(pts[0].x, pts[0].z);
    for (let i = 1; i < pts.length; i++) path.lineTo(pts[i].x, pts[i].z);
  }
  return path;
}

export const riverOutline = [
  ...channel.map(({ left: x, z }) => ({ x, z })),
  ...channel.map(({ right: x, z }) => ({ x, z })).reverse(),
];

function atlas() {
  const water = trace([riverOutline]);
  water.closePath();
  const lake = trace([lakeShore.map(([x, z]) => ({ x, z }))]);
  lake.closePath();
  const roads = new Map();
  for (const p of paths) {
    if (!roads.has(p.width)) roads.set(p.width, []);
    roads.get(p.width).push(p.pts);
  }
  return {
    land: terrain(),
    water,
    lake,
    rural: trace([...accessRoads, ...lakeRoads.filter((f) => f.half > 5)].map((f) => [...f.road, f.gate])),
    private: trace(lakeRoads.filter((f) => f.half < 5).map((f) => [...f.road, f.gate])),
    streets: trace(streets),
    avenues: trace(streets.filter(avenue)),
    local: trace(localStreets),
    promenades: trace(
      [-1, 1].map((s) =>
        channel
          .filter((row) => Math.abs(row.z) <= 1600)
          .map((row) => ({ x: (s < 0 ? row.left : row.right) + s * 4, z: row.z })),
      ),
    ),
    decks: Array.from(roads, ([width, lines]) => [width, trace(lines)]),
    drives: [...garages.map((g) => g.drive), ...pads.flatMap((p) => [p, p.drive]), ...drives, ...pits.map((p) => p.open)],
    roofs: [...buildings, ...carports.map(({ x, z, w, d }) => ({ x, z, w, d, h: 2.7, style: 6, kind: 'garage' })), ...garages.map(({ x, z, w, d }) => ({ x, z, w: w + 0.6, d: d + 1, h: 4, style: 6, kind: 'garage' })), ...usedLots.map(({ office: { x, z, w, d } }) => ({ x, z, w: w + 1.6, d: d + 2, h: 4, style: 5, kind: 'office' })), ...fuelStations.flatMap((s) => [{ ...s.at(canopy.u, canopy.v), ...s.size(canopy.w, canopy.d), h: 5, style: 5, kind: 'office' }, { ...s.shop, h: 4, style: 5, kind: 'office' }]), ...interiors, ...barBlocks.map((b) => ({ ...b, h: b.top, style: { japan: 5, china: 3, west: 2 }[b.style], kind: 'bars' }))],
    trees: landmarks.filter((o) => o.kind === 'tree'),
  };
}

let tiles;
export function drawTerrain(ctx, center, scale, rotation) {
  tiles ??= atlas();
  const { width, height } = ctx.canvas;
  const radius = Math.hypot(width, height) / (2 * scale) + 65;
  const visible = (o) => Math.abs(o.x - center.x) < radius && Math.abs(o.z - center.z) < radius;
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);
  ctx.translate(-center.x, -center.z);
  ctx.drawImage(tiles.land, -5000, -5000, 10000, 10000);
  function stroke(path, ink, w) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = w;
    ctx.stroke(path);
  }
  stroke(tiles.lake, '#dcc08a', 34);
  stroke(tiles.water, '#c1ae84', 6);
  ctx.fillStyle = '#1f7f7a';
  ctx.fill(tiles.lake);
  ctx.fillStyle = '#216378';
  ctx.fill(tiles.water);
  stroke(tiles.rural, '#b3afa1', 17);
  stroke(tiles.rural, '#50565a', 14);
  for (const h of mansions) {
    for (const [o, color] of [[h.ground, '#5d8f45'], [h.court, '#c8bca6'], [h.parking, '#5a636b']]) ctx.fillStyle = color, ctx.fillRect(o.x - o.w / 2, o.z - o.d / 2, o.w, o.d);
  }
  stroke(tiles.private, '#c8bca6', 6);
  ctx.fillStyle = '#b48453';
  for (const o of planks) ctx.fillRect(o.x - o.w / 2, o.z - o.d / 2, o.w, o.d);
  ctx.fillStyle = '#f7f3ea';
  for (const { yacht: o } of mansions) ctx.fillRect(o.x - o.w / 2, o.z - o.d / 2, o.w, o.d);
  stroke(tiles.promenades, '#c9b89e', 7);
  stroke(tiles.streets, '#b3afa1', 28);
  ctx.fillStyle = '#b3afa1';
  for (const { x, z, w, d } of plazas) ctx.fillRect(x - w / 2, z - d / 2, w, d);
  // The pedestrian streets of the bars, and the skate park with its ditch
  for (const { x, z, w, d, style } of areas) ctx.fillStyle = style === 'asia' ? '#a89a90' : '#b59a82', ctx.fillRect(x - w / 2, z - d / 2, w, d);
  if (visible(skatepark)) {
    const { x, z, w, d } = skatepark;
    ctx.fillStyle = '#c9c8c2';
    ctx.fillRect(x - w / 2, z - d / 2, w, d);
    for (const [grow, color] of [[0, '#7f8a90'], [-2.6, '#a3adb0']]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const [u, v, r] of ditch) ctx.moveTo(u + r + grow, v), ctx.arc(u, v, r + grow, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.fillStyle = '#008f7d';
    for (const o of parkPieces) ctx.fillRect(o.x - o.w / 2, o.z - o.d / 2, o.w, o.d);
  }
  ctx.fillStyle = '#686866';
  for (const { x, z, w, d } of [...novaParking.surfaces, ...usedLots, ...usedLots.map((l) => l.way), ...fuelStations.flatMap((s) => [s, ...s.ways])]) ctx.fillRect(x - w / 2, z - d / 2, w, d);
  if (scale > 0.3) {
    ctx.fillStyle = '#a99a83';
    for (const { x, z, w, d } of tiles.drives) if (visible({ x, z })) ctx.fillRect(x - w / 2, z - d / 2, w, d);
  }
  stroke(tiles.local, '#686866', 9);
  stroke(tiles.streets, '#50565a', 16);
  stroke(tiles.avenues, '#393e43', 22);
  if (scale > 0.65) {
    ctx.setLineDash([4, 5]);
    stroke(tiles.avenues, '#d9d0aa', 0.65);
    ctx.setLineDash([]);
  }
  ctx.fillStyle = '#918e85';
  for (const buyer of yards) ctx.fillRect(buyer.x - 23, buyer.z - 21, 46, 42);
  const palette = ['#afa99d', '#83929a', '#b4ada8', '#976e59', '#a49b8a', '#879298', '#bcb6a3'];
  for (const b of tiles.roofs) {
    if (!visible(b)) continue;
    const x = b.x - b.w / 2,
      z = b.z - b.d / 2,
      shadow = Math.min(19, (b.h ?? 10) * 0.32);
    ctx.fillStyle = '#17212373';
    ctx.fillRect(x + shadow, z + shadow * 0.8, b.w, b.d);
    ctx.fillStyle = '#414442';
    ctx.fillRect(x, z, b.w, b.d);
    ctx.fillStyle = b.style === 'house' ? '#98573f' : palette[b.style ?? 1];
    ctx.fillRect(x + 1, z + 1, b.w - 2, b.d - 2);
    if (b.manor) {
      ctx.fillStyle = '#d5d3bd';
      for (const o of b.stones.slice(1)) ctx.fillRect(o.x - o.w / 2, o.z - o.d / 2, o.w, o.d);
    }
    if (b.pool) {
      ctx.fillStyle = '#d5d3bd';
      for (const o of [b.pool.deck, ...b.pool.steps]) ctx.fillRect(o.x - o.w / 2, o.z - o.d / 2, o.w, o.d);
      ctx.fillStyle = '#35bace';
      ctx.fillRect(b.pool.x - b.pool.water.w / 2, b.pool.z - b.pool.water.d / 2, b.pool.water.w, b.pool.water.d);
    }
    if (scale > 0.45) {
      ctx.fillStyle = '#ffffff42';
      ctx.fillRect(x + 1, z + 1, b.w - 2, b.style === 'house' ? b.d / 2 : 1.1);
      const tower = towerOf.get(b);
      if (tower) {
        // The storeys above, in the colour of their walls
        for (const { poly, to, tone, extra } of [...tower.volumes].sort((p, q) => p.to - q.to)) {
          if (extra) continue;
          ctx.beginPath();
          for (const [u, f] of poly) {
            const at = toMap(tower, u, f);
            ctx.lineTo(at.x, at.z);
          }
          ctx.closePath();
          ctx.fillStyle = '#' + tone.toString(16).padStart(6, '0');
          ctx.fill();
          ctx.fillStyle = `rgba(255,252,240,${0.3 + (0.3 * to) / tower.F})`;
          ctx.fill();
          ctx.strokeStyle = '#2c30304d';
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      } else if (b.style !== 'house' && !b.kind) {
        ctx.fillStyle = '#32383285';
        ctx.fillRect(x + 5, z + 5, 8, 6);
        ctx.fillStyle = '#cdcac1';
        ctx.fillRect(x + 4, z + 4, 7, 5);
      }
    }
  }
  function canopy(o) {
    if (!visible(o)) return;
    const r = 3.4 * o.k;
    const disc = (offset, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(o.x + offset, o.z + offset, r, 0, 2 * Math.PI);
      ctx.fill();
    };
    disc(r * 0.48, '#20382299');
    if (snowCover(o.x, o.z) > 0.45) {
      disc(0, '#335b5d');
      disc(-r * 0.33, '#a2beca');
      return;
    }
    disc(0, o.flower ? '#a48175' : '#345c36');
    disc(-r * 0.33, o.flower ? '#c19583' : '#477342');
  }
  if (scale > 0.22) for (const tree of tiles.trees) canopy(tree);
  if (scale > 0.45) {
    for (
      let i = Math.max(-17, Math.floor((center.x - radius) / 100));
      i < 17 && i * 100 <= center.x + radius;
      i++
    )
      for (
        let j = Math.max(-17, Math.floor((center.z - radius) / 100));
        j < 17 && j * 100 <= center.z + radius;
        j++
      )
        for (const o of blockProps(i, j)) if (o.kind === 'tree') canopy(o);
  }
  for (const [w, path] of tiles.decks) {
    ctx.save();
    ctx.translate(5, 6);
    stroke(path, '#101f2359', w + 4);
    ctx.restore();
    stroke(path, '#ccc6b6', Math.max(5 / scale, w + 3));
    stroke(path, '#414c52', Math.max(3 / scale, w));
    if (scale > 0.45) stroke(path, '#d6bc7c', 0.9);
  }
  ctx.restore();
}
