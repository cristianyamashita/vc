import { roadWidth } from './districts.js';
import { localStreets, novaParking } from './world.js';
import * as T from 'three';
import { plazas } from './plazas.js';
import { covers, ironwork, wearPaint } from './street-wear.js';
import { mix, height, streetAccess, medians, streets, PI, random, bayOffset, stopLine } from './world.js';

// All three surfaces share the same height samples on the hill. In particular,
// the cross street must slope across its width instead of cutting into the hill.
function roadY(x, z) {
  const left = Math.floor(x / 4) * 4;
  return mix(height(left, z), height(left + 4, z), (x - left) / 4);
}

export function cityStreets(scene, asphalt, pavement, canvas) {
  const paint = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    map: canvas(256, 256, (c) => {
      c.fillStyle = '#f7f6f1';
      c.fillRect(0, 0, 256, 256);
      const rng = random(507);
      for (let i = 0; i < 19000; i++) {
        c.fillStyle = i % 5 ? '#615d541c' : '#554b3c33';
        c.fillRect(rng() * 256, rng() * 256, 1, 1);
      }
    }),
  });
  paint.map.wrapS = paint.map.wrapT = T.RepeatWrapping;
  wearPaint(paint);
  const iron = ironwork(canvas);
  const batches = new Map(),
    colors = new Map();
  const white = 0xfff9e7,
    amber = 0xffb631,
    edge = 0xc4bcab,
    pavingY = 0.038;
  // One indexed mesh per surface per district. UVs stay continuous through
  // junctions, including on the curved curb stones.
  // "wear" is the age of the paint, see street-wear.js. "lanes" and "uvs" hold
  // two numbers per corner.
  function panel(mat, color, a, b, c, d, { wear = 1, lanes, uvs } = {}) {
    const key = [mat.id, Math.floor(a[0] / 600), Math.floor(a[1] / 600)].join('/');
    if (!batches.has(key)) batches.set(key, { mat, p: [], uv: [], rgb: [], lane: [], index: [] });
    const { p, uv, rgb, lane, index } = batches.get(key);
    const n = p.length / 3;
    const repeat = mat === asphalt ? 15 : mat === pavement ? 6.4 : 2.8;
    if (!colors.has(color)) colors.set(color, new T.Color(color));
    const tint = colors.get(color);
    for (const [i, [x, z, h]] of [a, b, c, d].entries()) {
      p.push(x, roadY(x, z) + h, z);
      uv.push(...(uvs ? uvs[i] : [x / repeat, z / repeat]));
      if (mat === paint) rgb.push(tint.r, tint.g, tint.b, wear);
      if (mat === asphalt) lane.push(...(lanes ? lanes[i] : [0, 0]));
    }
    const flip = (b[0] - a[0]) * (c[1] - a[1]) > (c[0] - a[0]) * (b[1] - a[1]);
    if (flip) index.push(n, n + 2, n + 1, n, n + 3, n + 2);
    else index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const rect = (mat, color, x, z, X, Z, h, more) =>
    panel(mat, color, [x, z, h], [X, z, h], [X, Z, h], [x, Z, h], more);
  // A cover of the given kind, "along" metres long in x and "deep" in z.
  function cover(kind, x, z, h, scale = 1) {
    const [u, v, half] = covers[kind], r = half * scale;
    rect(iron, 0, x - r, z - r, x + r, z + r, h, {
      uvs: [[u, v], [u + 0.5, v], [u + 0.5, v + 0.5], [u, v + 0.5]],
    });
  }
  // A curb profile from the gutter to the top of the concrete lip.
  function border(a, b) {
    for (const [u, y, v, h, color] of [
      [-0.28, -0.022, 0, -0.022, 0x797672],
      [0, -0.024, 0, 0.041, 0x78746a],
      [0, 0.041, 0.22, 0.041, edge],
    ]) {
      const corners = [a(u, y), b(u, y), b(v, h), a(v, h)];
      const long = Math.hypot(corners[1][0] - corners[0][0], corners[1][1] - corners[0][1]) / 2.8;
      panel(paint, color, ...corners, {
        wear: 0.5,
        uvs: [[0, u + y], [long, u + y], [long, v + h], [0, v + h]].map(([a, b]) => [a, b / 2.8]),
      });
    }
  }
  const nodes = new Set();
  // Cut both sidewalks at the parking entrances without routing traffic through the lot.
  const openings = [...localStreets, novaParking.access];
  for (const [a, b] of streets) {
    if (Math.abs(a.x) > 1600 || Math.abs(b.x) > 1600) continue;
    nodes.add(a);
    nodes.add(b);
    const east = a.z === b.z,
      axis = east ? a.z : a.x;
    const start = east ? a.x : a.z,
      end = east ? b.x : b.z;
    const beds = medians.filter((m) => m.east === east && m.axis === axis && m.lo >= start && m.hi <= end);
    const pos = (u, v, h) => (east ? [u, axis + v, h] : [axis + v, u, h]);
    const quad = (mat, color, u, v, U, V, h, more) =>
      panel(mat, color, pos(u, v, h), pos(U, v, h), pos(U, V, h), pos(u, V, h), more);
    const mark = (u, v, U, V, color = white, h = 0.002) =>
      quad(paint, color, u, v, U, V, h, { wear: h < 0.01 ? 0 : 1 });
    const central = east && axis === 0 && start >= -600 && end <= 600;
    const bay = central && start === -200;
    const access = streetAccess(a, b);
    const junction = access && (east ? access.x : access.z);
    const width = roadWidth(east, axis, (start + end) / 2);
    const begin = start + roadWidth(!east, start, axis) + 2,
      finish = end - roadWidth(!east, end, axis) - 2;
    const cuts = new Set([begin, start + 15, end - 15, finish]);
    const mouths = [];
    for (const line of openings)
      for (const p of [line[0], line.at(-1)]) {
        const u = east ? p.x : p.z;
        if ((east ? p.z : p.x) !== axis || u < start || u > end) continue;
        const inside = line[p === line[0] ? 1 : line.length - 2];
        mouths.push({ u, side: Math.sign((east ? inside.z : inside.x) - axis) });
        cuts.add(u - 4.5);
        cuts.add(u + 4.5);
      }
    if (junction) for (const edge of [-6, 6]) cuts.add(junction + edge);
    // Follow both axes of the terrain. Only tessellate the sloped blocks.
    const sample = (u) => (east ? height(u, axis) : height(axis, u));
    for (let u = start + 20; u <= end - 20; u += 8) {
      if (sample(u - 8) !== sample(u) || sample(u + 8) !== sample(u)) cuts.add(u);
    }
    if (east && start < 460 && end > 180)
      for (let x = Math.max(start + 12, 180); x <= Math.min(end - 12, 460); x += 4) cuts.add(x);
    if (east && start === -200) for (const x of [-81, 81]) cuts.add(x);
    if (bay) for (const x of [-184, -176, -87]) cuts.add(x);
    for (const bed of beds) for (const u of [bed.lo - 10, bed.hi + 10]) cuts.add(u);
    const steps = [...cuts].filter((u) => u >= begin && u <= finish).sort((x, y) => x - y);
    for (let i = 1; i < steps.length; i++) {
      const l = steps[i - 1],
        r = steps[i],
        m = (l + r) / 2;
      const lane = width / (width > 8 ? 3 : 2),
        tread = (v, V) => ({ lanes: [v, v, V, V].map((o) => [o / lane, lane]) });
      if (east) quad(asphalt, 0, l, -width, r, width, -0.032, tread(-width, width));
      else for (let v = -width; v < width; v += 4) quad(asphalt, 0, l, v, r, v + 4, -0.032, tread(v, v + 4));
      if (junction && Math.abs(m - junction) < 7) continue;
      if (!beds.some((bed) => m >= bed.lo - 10 && m <= bed.hi + 10)) mark(l, -0.077, r, 0.077, amber);
      for (const s of [-1, 1]) {
        // Shops extend to the back of the pavement. Keep the narrower
        // walkway on the bridges and leave the parking aisle open.
        if (mouths.some((o) => o.side === s && Math.abs(m - o.u) < 4.5)) continue;
        const bridge = east && Math.abs(m) < 81;
        const outside = bridge
          ? 12.55
          : central
            ? s < 0 && m < -200
              ? 21.8
              : 20
            : !east && (m - start < 15 || end - m < 15)
              ? roadWidth(false, axis, m) + 2
              : 15;
        const inset = (u) => (bay && s > 0 ? bayOffset(u) : 0);
        const A = (offset, h) => pos(l, s * (width + inset(l) + offset), h);
        const B = (offset, h) => pos(r, s * (width + inset(r) + offset), h);
        if (inset(m)) {
          panel(asphalt, 0, pos(l, width, -0.032), pos(r, width, -0.032), B(0, -0.032), A(0, -0.032));
        } else mark(l, s * (width - 0.56), r, s * (width - 0.43));
        border(A, B);
        panel(
          pavement,
          0,
          A(0.22, pavingY),
          B(0.22, pavingY),
          pos(r, s * outside, pavingY),
          pos(l, s * outside, pavingY),
        );
        panel(
          paint,
          0x908980,
          pos(l, s * outside, pavingY),
          pos(r, s * outside, pavingY),
          pos(r, s * outside, -0.35),
          pos(l, s * outside, -0.35),
        );
        for (const [offset, width, color, h] of [
          [1.45, 0.32, 0xf7ba32, 0.047],
          [1.45, 0.036, 0xd69825, 0.05],
        ])
          panel(
            paint,
            color,
            A(offset - width / 2, h),
            B(offset - width / 2, h),
            B(offset + width / 2, h),
            A(offset + width / 2, h),
          );
      }
    }
    // Sewers in the lanes, gullies along the curb and boxes on the sidewalk.
    const chance = random(Math.abs(Math.round(start * 3.7 + axis * 1.9)) + (east ? 11 : 5011));
    const free = (u, side) =>
      u < end - 22 &&
      !(junction && Math.abs(u - junction) < 9) &&
      !mouths.some((o) => o.side === side && Math.abs(u - o.u) < 6);
    for (let u = start + 34; u < end - 30; u += 26) {
      const side = chance() < 0.5 ? -1 : 1, at = u + chance() * 12, lane = width / (width > 8 ? 3 : 2);
      const bridge = east && Math.abs(at) < 90;
      if (bridge || !free(at, side)) continue;
      if (chance() < 0.62) cover('sewer', ...pos(at, side * lane * (width > 8 ? 1.5 : 0.5), -0.018));
      if (chance() < 0.3 && free(at + 3, side)) cover('valve', ...pos(at + 3, side * (width - lane * 0.35), -0.018));
      for (const s of [-1, 1]) {
        const along = at + 6 + 9 * (s === side);
        if (!(bay && s > 0) && free(along, s)) cover('gully', ...pos(along, s * (width - 0.31), -0.018));
      }
      if (chance() < 0.5 && free(at + 9, side)) cover('phone', ...pos(at + 9, side * (width + 2.6), pavingY + 0.006));
    }
    for (let u = start + 28; u < end - 24; u += 12) {
      if (junction && Math.abs(u + 1.85 - junction) < 9) continue;
      const median = beds.some((bed) => u > bed.lo - 10 && u < bed.hi + 10) ? 1.8 : 0;
      const count = width > 8 ? 3 : 2;
      for (let i = 1; i < count; i++) {
        const lane = median + ((width - median) * i) / count;
        for (const s of [-1, 1]) mark(u, s * (lane - 0.065), u + 3.7, s * (lane + 0.065));
      }
    }
    for (const sign of [-1, 1]) {
      const u = sign > 0 ? start : end;
      const lane = (east ? 1 : -1) * sign;
      if (width > 8 || (!east && Math.abs(u) < 300)) {
        // Elongated lane arrow, legible at windshield height.
        const v = lane * (width - 1.9);
        const point = (distance, offset) => pos(u + sign * distance, v + offset, 0.007);
        panel(paint, white, point(26, -0.12), point(26, 0.12), point(22, 0.12), point(22, -0.12), { wear: 0 });
        panel(paint, white, point(22, -0.69), point(22, 0.69), point(20, 0.035), point(20, -0.035), { wear: 0 });
      }
      // Leave clearance for the yellow taper on divided approaches.
      const divided = beds.some((bed) => (sign > 0 ? bed.lo - start : end - bed.hi) === 20);
      for (let k = 1 - width; k < width; k++) {
        if (divided && Math.abs(k) <= 1) continue;
        mark(u + sign * 14.25, k - 0.255, u + sign * 17.4, k + 0.255);
      }
      mark(
        u + sign * stopLine,
        (divided ? 1.45 : 0.2) * lane,
        u + sign * (stopLine + 0.38),
        (width - 0.6) * lane,
      );
      for (const s of [-1, 1])
        mark(u + sign * 15.1, (width + 0.28) * s, u + sign * 16.64, (width + 1.65) * s, 0xffbe30, 0.054);
    }
    if (bay) {
      for (let i = 0; i <= 12; i++) {
        const x = -173.5 + i * 7;
        mark(x - 0.055, 10.45, x + 0.055, 13.6);
        if (i < 12) {
          mark(x, 13.47, x + 7, 13.6);
          mark(x, 10.45, x + 1.3, 10.57);
          mark(x + 5.7, 10.45, x + 7, 10.57);
          mark(x, 9.44, x + 3.5, 9.57);
        }
      }
    }
  }
  for (const { x, z } of nodes) {
    const rx = roadWidth(false, x, z) + 2,
      rz = roadWidth(true, z, x) + 2;
    for (let i = -rx; i < rx; i += 4) rect(asphalt, 0, x + i, z - rz, x + i + 4, z + rz, -0.032);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const X = x + rx * sx,
          Z = z + rz * sz;
        const corner = (i) => (offset, h) => [
          X - sx * (2 - offset) * Math.cos((i * PI) / 12),
          Z - sz * (2 - offset) * Math.sin((i * PI) / 12),
          h,
        ];
        for (let i = 0; i < 6; i++) {
          const A = corner(i),
            B = corner(i + 1);
          border(A, B);
          panel(pavement, 0, A(0.22, pavingY), B(0.22, pavingY), [X, Z, pavingY], [X, Z, pavingY]);
          panel(paint, 0xf7ba32, A(1.29, 0.047), B(1.29, 0.047), B(1.61, 0.047), A(1.61, 0.047));
        }
      }
  }
  // Subdivide along the slope. Shared offsets at the bends keep both
  // verges continuous, including across the cuts through the sidewalk.
  for (const line of localStreets) {
    const east = line[0].z === line.at(-1).z || line.at(-1).x - line[0].x === 200;
    const at = (q, v, h) => [q.x + (east ? 0 : v), q.z + (east ? v : 0), h];
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1],
        b = line[i];
      const length = east ? b.x - a.x : b.z - a.z;
      const trim = (p) => roadWidth(!east, east ? p.x : p.z, east ? p.z : p.x);
      const end = length - (i === line.length - 1 ? trim(b) : 0);
      const sample = (u) => ({ x: mix(a.x, b.x, u / length), z: mix(a.z, b.z, u / length) });
      for (let u = i === 1 ? trim(a) : 0; u < end; u += 4) {
        const l = sample(u),
          r = sample(Math.min(u + 4, end));
        const band = (mat, tint, v, w, h) =>
          panel(mat, tint, at(l, v, h), at(r, v, h), at(r, w, h), at(l, w, h));
        band(asphalt, 0, -4.5, 4.5, -0.027);
        for (const s of [-1, 1]) {
          band(paint, white, s * 3.65, s * 3.76, 0.002);
          band(pavement, 0, s * 4, s * 4.5, 0.018);
        }
      }
    }
  }
  // The paving beside the shops: slabs of the sidewalk between bands of darker
  // stone, and a concrete kerb towards the grass.
  for (const { x, z, w, d, open } of plazas) {
    const s = Math.sign(z), left = x - w / 2, right = x + w / 2, near = Math.abs(z) - d / 2;
    const cuts = (from, to, bands, step) => {
      const list = [from, to, ...bands.flatMap((o) => [o - 0.16, o + 0.16])];
      for (let u = Math.ceil(from / step + 0.1) * step; u < to; u += step) if (!bands.some((o) => Math.abs(o - u) < 0.3)) list.push(u);
      return list.filter((u) => u >= from && u <= to).sort((a, b) => a - b);
    };
    const inside = (bands, u) => bands.some((o) => Math.abs(o - u) < 0.16);
    const sloped = height(left, z) !== height(right, z);
    const along = w > 3 ? [left + 0.65, right - 0.65] : [], across = [];
    for (let u = near + 0.65; u < near + d - 3; u += 6.4) across.push(u);
    across.push(near + d - 0.65);
    const xs = cuts(left, right, along, sloped ? 4 : 1e4), zs = cuts(near, near + d, across, 1e4);
    for (let i = 1; i < xs.length; i++)
      for (let j = 1; j < zs.length; j++) {
        const dark = inside(along, (xs[i] + xs[i - 1]) / 2) || inside(across, (zs[j] + zs[j - 1]) / 2);
        rect(dark ? paint : pavement, dark ? 0x7d7870 : 0, xs[i - 1], s * zs[j - 1], xs[i], s * zs[j], pavingY);
      }
    const kerb = (a, b, u, v) => {
      panel(paint, 0x908980, [...a, pavingY], [...b, pavingY], [...b, -0.35], [...a, -0.35]);
      if (u || v)
        panel(paint, edge, [...a, 0.041], [...b, 0.041], [b[0] - u, b[1] - v, 0.041], [a[0] - u, a[1] - v, 0.041], { wear: 0.5 });
    };
    for (let i = 1; i < xs.length; i++) kerb([xs[i - 1], s * (near + d)], [xs[i], s * (near + d)], 0, s * 0.22);
    for (const [side, u] of [[-1, left], [1, right]])
      kerb([u, s * near], [u, s * (near + d)], open === side ? side * 0.22 : 0, 0);
  }
  const { aisle, rows, surfaces, bayWidth, bayDepth, count } = novaParking;
  for (const { x, z, w, d } of surfaces)
    rect(asphalt, 0, x - w / 2, z - d / 2, x + w / 2, z + d / 2, -0.032);

  function parkingCurb(a, b) {
    border(a, b);
    panel(paint, 0x908980, a(0.22, 0.041), b(0.22, 0.041), b(0.22, -0.16), a(0.22, -0.16));
  }
  // White end lines and short T tips leave each bay open towards the aisle.
  const halfRow = (count * bayWidth) / 2;
  const stripe = (u, v, U, V) => rect(paint, white, u, v, U, V, 0.002);
  for (const { x, z, w, d, side } of rows) {
    const front = z - (side * bayDepth) / 2,
      back = z + (side * bayDepth) / 2;
    stripe(x - halfRow - 0.07, back - 0.07, x + halfRow + 0.07, back + 0.07);
    for (let i = 0; i <= count; i++) {
      const u = x - halfRow + i * bayWidth;
      stripe(u - 0.07, front, u + 0.07, back);
      stripe(u - (i ? 0.48 : 0.07), front, u + (i < count ? 0.48 : 0.07), front + side * 0.14);
    }
    // The gaps in the north row are planted. The south gaps lead to garages.
    const corner = (s) => (v, h) => [x + s * (w / 2 + (side < 0 ? v : 0)), z + side * (d / 2 + v), h];
    parkingCurb(corner(-1), corner(1));
    if (side < 0)
      for (const s of [-1, 1])
        parkingCurb(corner(s), (v, h) => [x + s * (w / 2 + v), z + d / 2, h]);
  }
  // Two-way aisle, with the same left-hand circulation as the streets.
  for (const end of [-1, 1])
    for (const dir of [-1, 1]) {
      const x = aisle.x + end * (aisle.w / 2 - 8),
        z = aisle.z - (dir * aisle.d) / 4;
      stripe(x - dir * 1.8, z - 0.12, x + dir * 0.4, z + 0.12);
      const arrow = (u, v) => [x + dir * u, z + v, 0.002];
      panel(paint, white, arrow(0.4, -0.72), arrow(0.4, 0.72), arrow(1.8, 0.03), arrow(1.8, -0.03));
    }
  for (const { mat, p, uv, rgb, lane, index } of batches.values()) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    if (rgb.length) geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 4));
    if (lane.length) geo.setAttribute('lane', new T.Float32BufferAttribute(lane, 2));
    geo.setIndex(index);
    geo.computeVertexNormals();
    mat.side = T.DoubleSide;
    const mesh = new T.Mesh(geo, mat);
    if (mat === asphalt || mat === pavement) mesh.layers.enable(1);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
}
