import { agency } from './events.js';
import { wallUnit } from './properties.js';
import * as T from 'three';
import { brands, branding, visit, floorY, storey, stairwell } from './addresses.js';

// Keep both ends of an open staircase visible. Recycle just the floor
// that leaves the three-storey window when crossing a landing.
export function visitView(scene, label) {
  const box = new T.BoxGeometry(),
    round = new T.CylinderGeometry(0.5, 0.5, 1, 20),
    ball = new T.SphereGeometry(0.5, 14, 10);
  const finish = new T.MeshStandardMaterial({ roughness: 0.74 }),
    lit = new T.MeshBasicMaterial();
  const slots = Array.from({ length: 3 }, () => {
    const group = new T.Group();
    const light = new T.PointLight(0xffe5c6, 28, 13);
    group.add(light);
    scene.add(group);
    return { group, light };
  });
  return (room, decor) => {
    for (const slot of slots) slot.group.visible = false;
    if (!room) return;
    for (let i = Math.max(0, room.level - 1); i <= Math.min(room.level + 1, room.a.levels - 1); i++) {
      const slot = slots[i % 3];
      const plan = visit('I:' + room.a.id + ':' + i);
      slot.group.visible = true;
      const colors = decor?.['a' + plan.a.id + (plan.a.penthouse ? '-' + i : '')] || {};
      const finishKey = JSON.stringify(colors);
      if (slot.current?.a === plan.a && slot.current.level === i && slot.finishKey === finishKey) continue;
      slot.finishKey = finishKey;
      slot.current = plan;
      build(slot, plan, colors);
    }
  };
  function build({ group, light }, room, colors) {
    for (const child of [...group.children]) {
      if (child === light) continue;
      group.remove(child);
      if (child.isInstancedMesh) child.dispose();
      else {
        child.material.map.dispose();
        child.geometry.dispose();
        child.material.dispose();
      }
    }
    const { a, width: W, depth: D, level } = room,
      { type, brand, b } = a,
      L = W / 2;
    group.position.set(a.x, floorY(level), a.z);
    group.rotation.y = Math.atan2(a.nx, a.nz);
    light.position.set(0, 2.62, -D * 0.45);
    light.intensity = D < 8 ? 8 : 19;
    const dark = 0x25333c,
      oak = colors.oak ?? 0xa76c45,
      brass = 0xd3a463,
      cream = 0xfff1d3,
      white = 0xf7f4e9;
    const accent =
      colors.artwork ??
      branding[brand] ??
      (type === 'clinic'
        ? 0x147571
        : type === 'precinct'
          ? 0x183960
          : [0x28615b, 0x8b493a, 0x365475, 0x9d602f, 0x4b7052][(b.style ?? 0) % 5]);
    const batches = new Map();
    const part = (color, x, h, z, w, t, d, geo = box, mat = finish) => {
      const key = geo.id + '-' + mat.id;
      if (!batches.has(key)) batches.set(key, { geo, mat, list: [] });
      const matrix = new T.Matrix4().makeScale(w, t, d).setPosition(x, h, z);
      batches.get(key).list.push([matrix, new T.Color(color)]);
      return matrix;
    };
    const glow = (...args) => part(...args, box, lit);
    const sign = (text, x, h, z, w, t, bg, angle = 0) =>
      label(group, text, x, h, z, w, t, bg, '#fff5d5', angle);
    const wood = !!b.kind || [0, 1, 6].includes(brand);
    const { stair } = room;
    const { half, width: span, steps } = stairwell;
    function slab(x, z, w, d) {
      const rows = Math.ceil(d / (wood ? 0.29 : 1.2));
      for (let i = 0; i < rows; i++) {
        const color = (wood ? [0xb48662, 0xc39874, 0xb88c67, 0xad805f] : [0xbbbeb7, 0xcaccc5])[
          i % (wood ? 4 : 2)
        ];
        part(color, x, -0.06, z + d / 2 - ((i + 0.5) * d) / rows, w, 0.12, d / rows - 0.005);
      }
      part(white, x, -0.16, z, w, 0.08, d);
    }
    if (stair && level) {
      slab(0, stair.front / 2, W, -stair.front);
      for (const s of [-1, 1]) slab((s * (L + half)) / 2, stair.z, L - half, span);
    } else slab(0, -D / 2, W, D);
    // Each level owns its ceiling so it stays closed when the next
    // floor is outside the rendering window.
    if (level + 1 === a.levels) part(white, 0, 3.2, -D / 2, W + 0.4, 0.2, D + 0.4);
    else {
      part(white, 0, 3.2, stair.front / 2, W, 0.2, -stair.front);
      for (const s of [-1, 1]) part(white, (s * (L + half)) / 2, 3.2, stair.z, L - half, 0.2, span);
    }
    if (stair) {
      const rail = (x, z, w, d) => {
        part(dark, x, 0.94, z, w, 0.09, d);
        part(brass, x, 0.995, z, w, 0.025, d);
        const count = Math.ceil(Math.max(w, d) / 0.38);
        for (let i = 0; i <= count; i++) {
          const f = i / count - 0.5;
          part(dark, x + f * (w - 0.09), 0.45, z + f * (d - 0.09), 0.045, 0.9, 0.045);
        }
      };
      rail(0, stair.front, half * 2, 0.09);
      if (!level) rail(half, stair.z, 0.09, span);
      if (level + 1 === a.levels) rail(-half, stair.z, 0.09, span);
      const tread = (2 * half) / steps,
        rise = storey / steps;
      if (level + 1 < a.levels) {
        for (let i = 0; i < steps; i++) {
          const x = -half + (i + 0.5) * tread,
            top = (i + 1) * rise;
          part(wood ? oak : 0x737e84, x, top - 0.16, stair.z, tread, 0.32, span);
          part(wood ? cream : 0xc6c6bd, x, top - 0.025, stair.z, tread + 0.012, 0.05, span);
          part(brass, x - tread / 2 + 0.02, top + 0.002, stair.z, 0.044, 0.01, span);
          part(dark, x, top + 0.42, stair.front - 0.065, 0.045, 0.87, 0.045);
        }
        const slope = Math.atan2(storey, 2 * half);
        for (const s of [-1, 1]) {
          const matrix = part(wood ? oak : brass, 0, 0, 0, 1, 1, 1);
          matrix
            .makeRotationZ(slope)
            .scale(new T.Vector3(Math.hypot(2 * half, storey), 0.09, 0.1))
            .setPosition(0, storey / 2 + 0.96, stair.z + s * (span / 2 - 0.065));
        }
      }
      for (const side of [-1, 1]) {
        const goingUp = side < 0;
        if (goingUp ? level + 1 === a.levels : !level) continue;
        const x = side * (half + 0.71);
        sign(goingUp ? '▲ ' + (level + 2) : '▼ ' + level, x, 1.9, -D + 0.04, 1.17, 0.52, '#17574b');
        glow(0xffecc2, x, 2.48, -D + 0.06, 1.1, 0.07, 0.1);
      }
    }
    for (const side of [-1, 1]) {
      const z = side > 0 ? 0 : -D;
      if (stair && level + 1 < a.levels) {
        part(cream, 0, 3.3, z + side * 0.1, W + 0.4, 0.4, 0.2);
        part(white, side * (L + 0.1), 3.3, -D / 2, 0.2, 0.4, D);
      }
      part(cream, 0, 1.55, z + side * 0.1, W + 0.4, 3.1, 0.2);
      part(white, side * (L + 0.1), 1.55, -D / 2, 0.2, 3.1, D);
      part(accent, side * (L - 0.01), 0.48, -D / 2, 0.035, 0.96, D);
      part(dark, side * (L - 0.03), 0.07, -D / 2, 0.065, 0.14, D);
      part(oak, side * (L - 0.03), 1, -D / 2, 0.07, 0.08, D);
      for (let j = 0; j < Math.ceil(D / 5); j++) {
        const f = (-D * (j + 0.5)) / Math.ceil(D / 5);
        if (stair && f < stair.front + 0.2 && W * 0.23 < half + 1.5) continue;
        glow(0xffedc0, side * W * 0.23, 3.075, f, Math.min(W * 0.24, 3), 0.045, 0.36);
        if (!b.kind) {
          part(oak, side * (L - 0.05), 1.96, f, 0.08, 1.28, 1.8);
          part(cream, side * (L - 0.1), 1.96, f, 0.03, 1.17, 1.67);
          part(accent, side * (L - 0.13), 1.96, f, 0.035, 0.97, 1.46);
          part(brass, side * (L - 0.16), 2.1, f, 0.04, 0.51, 0.51, ball);
        }
      }
      if (side < 0 && stair) continue;
      for (const s of [-1, 1]) {
        if (side < 0 && (brand != null || (s === 1 && room.items.some((o) => o.kind === 'kitchen'))))
          continue;
        const glass = type === 'office' && [1, 4].includes(b.style);
        const x = s * W * 0.26,
          w = W * (type === 'villa' || type === 'flats' || glass ? 0.35 : 0.23);
        part(dark, x, 1.73, z - side * 0.04, w, 1.77, 0.09);
        glow(0xadcbd5, x, 1.73, z - side * 0.092, w - 0.12, 1.64, 0.025);
        part(dark, x, 1.73, z - side * 0.12, 0.064, 1.7, 0.06);
        part(oak, x, 0.83, z - side * 0.12, w + 0.2, 0.09, 0.27);
        for (let j = 0; j < 4; j++) part(white, x, 2.53 - j * 0.1, z - side * 0.125, w, 0.05, 0.08);
      }
      if (side < 0 || level) continue;
      part(dark, 0, 1.24, z - side * 0.05, 1.94, 2.48, 0.11);
      for (const s of [-1, 1]) {
        part(b.kind ? oak : accent, s * 0.443, 1.2, z - side * 0.12, 0.86, 2.4, 0.055);
        part(brass, s * 0.13, 1.19, z - side * 0.19, 0.055, 0.59, 0.1);
      }
      sign('↗', 0, 2.72, z - side * 0.13, 1.5, 0.43, '#17574b', side > 0 ? Math.PI : 0);
    }
    if (brand != null) {
      const z = stair ? stair.front + stairwell.aisle : -D + 0.14;
      part(accent, 0, 2.75, z - 0.06, Math.min(W - 1, 5), 0.7, 0.1);
      sign(brands[brand], 0, 2.75, z, Math.min(W - 1, 5), 0.7, accent);
    }
    if (type === 'clinic' || type === 'precinct') {
      for (const s of [-1, 1]) {
        const x = s * W * 0.32,
          z = (stair.front + stairwell.aisle) * 0.55 + 0.14;
        if (type === 'clinic') {
          part(accent, x, 1.75, z, 1.9, 1.9, 0.1);
          glow(white, x, 1.75, z + 0.08, 1.34, 0.42, 0.06);
          glow(white, x, 1.75, z + 0.09, 0.42, 1.34, 0.06);
        } else {
          part(accent, x, 1.75, z, 2.2, 2.2, 0.1);
          sign('★', x, 1.75, z + 0.08, 1.95, 1.7, '#183960');
        }
      }
    }
    if (a === agency && !level) {
      // The vault sits flush against the lobby wall, leaving the stairs clear.
      const z = -Math.min(4.8, D * 0.44);
      part(dark, L - 0.16, 1.4, z, 0.26, 2.8, 3.8);
      part(0x78848a, L - 0.32, 1.33, z, 0.08, 2.34, 2.45);
      part(0x374752, L - 0.38, 1.33, z, 0.05, 2.14, 2.23);
      sign('◈  CENTRAL BANK', L - 0.34, 2.68, z, 3.45, 0.36, '#16413f', -Math.PI / 2);
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        part(brass, L - 0.47, 1.32 + Math.cos(a) * 0.86, z + Math.sin(a) * 0.86, 0.12, 0.107, 0.107, ball);
      }
      for (const s of [-1, 1])
        part(brass, L - 0.49, 1.33, z, 0.14, s === 1 ? 1.3 : 0.105, s === 1 ? 0.105 : 1.3);
      part(0xbabec0, L - 0.55, 1.33, z, 0.29, 0.48, 0.48, ball);
      for (let i = 0; i < 3; i++) glow(0x6ceacc, L - 0.42, 1.12 + 0.2 * i, z + 1.42, 0.07, 0.1, 0.26);
    }
    if (type === 'terminal') {
      for (let i = 0; i < 3; i++)
        sign(['A1', 'A2', 'V1'][i], (i - 1) * 1.35, 2.44, -D + 0.2, 1.25, 0.58, '#173043');
    }

    wallUnit(colors.wallUnit, (c, x, y, z, w, h, d, shape) => {
      const geo = shape === 'cylinder' ? round : shape === 'round' ? ball : box;
      part(c, L - 0.2 + x, 1.97 + y, -D * 0.36 + z, w, h, d, geo);
    });
    for (const { kind, x, z, w, d, h } of room.items) {
      const item = (color, u, v, f, ...size) => part(color, x + u, v, z + f, ...size);
      const slab = (color, v, t) => item(color, 0, v, 0, w, t, d);
      const screen = () => {
        item(dark, 0, 1.06, 0, 0.08, 0.38, 0.09);
        item(dark, 0, 1.29, 0, 0.76, 0.47, 0.08);
        item(0x468696, 0, 1.29, 0.05, 0.69, 0.4, 0.025);
        item(dark, 0, 0.94, 0.3, 0.53, 0.035, 0.18);
      };
      switch (kind) {
        case 'rail':
        case 'guard':
          break;
        case 'console':
          slab(oak, 0.32, 0.64);
          item(dark, 0, 1.46, 0, 3.1, 1.43, 0.11);
          item(0x426577, 0, 1.46, 0.07, 2.97, 1.29, 0.04);
          break;
        case 'partition':
          slab(cream, h / 2, h);
          slab(oak, 0.1, 0.2);
          break;
        case 'bars':
          for (let i = -7; i <= 7; i++) item(dark, i * 0.2, 1.52, 0, 0.06, 3.04, 0.06);
          break;
        case 'bed':
          slab(oak, 0.22, 0.44);
          slab(white, 0.56, 0.28);
          item(colors.duvet ?? accent, 0, 0.71, 0.36, w, 0.15, d - 0.72);
          item(oak, 0, 0.56, -d / 2, w, 1.12, 0.09);
          for (const s of [-1, 1]) item(cream, s * 0.49, 0.8, -0.94, 0.86, 0.22, 0.49);
          break;
        case 'sofa': {
          const seatColor = colors.couch ?? accent;
          slab(dark, 0.19, 0.25);
          item(seatColor, 0, 0.64, -0.4, w, 0.88, 0.25);
          for (const s of [-1, 1]) {
            item(seatColor, s * w * 0.22, 0.42, 0.1, w * 0.43, 0.27, 0.78);
            item(seatColor, s * (w / 2 - 0.09), 0.5, 0, 0.18, 0.54, 1);
            item(brass, s * w * 0.32, 0.73, -0.12, 0.4, 0.38, 0.19);
          }
          break;
        }
        case 'bistro':
          item(dark, 0, 0.38, 0, 0.12, 0.76, 0.12, round);
          item(oak, 0, 0.8, 0, 1, 0.09, 1, round);
          item(white, 0, 0.94, 0, 0.18, 0.19, 0.18, round);
          for (const s of [-1, 1]) {
            item(dark, 0, 0.25, s * 0.7, 0.095, 0.5, 0.095, round);
            item(accent, 0, 0.5, s * 0.7, 0.48, 0.1, 0.48, round);
          }
          break;
        case 'plant':
          item(oak, 0, 0.34, 0, 0.67, 0.68, 0.67, round);
          for (let i = 0; i < 12; i++) {
            const u = 0.35 * Math.sin(i * 2.4),
              v = 0.35 * Math.cos(i * 2.4);
            item(0x467346, u, 0.88, v, 0.25, 0.69, 0.24, ball);
            item(i % 2 ? 0xe77c65 : 0xe4ab41, u, 1.26 + (i % 3) * 0.12, v, 0.28, 0.28, 0.28, ball);
          }
          break;
        case 'shelf':
          slab(dark, 1.03, 2.06);
          for (let j = 0; j < 4; j++) {
            item(oak, 0, 0.22 + j * 0.47, 0.02, w, 0.07, d + 0.05);
            const count = Math.floor(w / 0.21);
            for (let i = 0; i < count; i++)
              item(
                [accent, brass, cream, 0x975145, 0x227970][(i * 3 + j) % 5],
                ((i + 0.5) * w) / count - w / 2,
                0.43 + j * 0.47,
                0.19,
                0.17,
                0.32 - (i % 3) * 0.05,
                0.22,
              );
          }
          break;
        case 'exhibit':
          slab(white, 0.46, 0.92);
          item(
            accent,
            0,
            1.28,
            0,
            0.73,
            0.73,
            0.73,
            type === 'gallery' ? ball : type === 'design' ? box : round,
          );
          break;
        case 'lift':
          slab(dark, 0.12, 0.24);
          for (const s of [-1, 1]) {
            item(accent, s * 1.38, 1.28, 0, 0.22, 2.56, 0.4);
            item(brass, s * 0.88, 0.54, 0, 1.12, 0.18, 0.3);
            for (let i = 0; i < 4; i++) item(dark, s * 0.8, 0.38 + i * 0.21, -1.35, 0.79, 0.19, 0.79, round);
          }
          break;
        case 'crates':
          for (let i = -1; i <= 1; i++)
            for (let j = -1; j <= 1; j++)
              for (let k = 0; k < 2 + (i === j); k++) {
                item(oak, i, 0.45 + k * 0.91, j, 0.96, 0.9, 0.96);
                item(brass, i, 0.45 + k * 0.91, j, 0.14, 0.91, 0.97);
              }
          break;
        case 'table':
        case 'dining':
          slab(oak, h * 0.8, 0.1);
          for (const s of [-1, 1])
            for (const f of [-1, 1]) {
              item(dark, s * w * 0.38, h * 0.4, f * d * 0.3, 0.09, h * 0.8, 0.09);
              if (kind === 'dining') {
                item(accent, s * 0.79, 0.46, f * 1.2, 0.58, 0.14, 0.52);
                item(dark, s * 0.79, 0.22, f * 1.2, 0.14, 0.44, 0.14, round);
                item(accent, s * 0.79, 0.72, f * 1.43, 0.58, 0.54, 0.11);
              }
            }
          break;
        default:
          slab(accent, 0.43, 0.86);
          slab(wood ? oak : white, 0.88, 0.08);
          slab(brass, 0.16, 0.06);
          if (kind === 'desk' || kind === 'reception') screen();
          if (kind === 'kitchen') {
            item(dark, 0, 0.94, 0, 1, 0.04, 0.62);
            item(cream, 0, 2.04, -0.2, w, 0.75, 0.46);
            for (const s of [-1, 1]) item(dark, s * 0.45, 2, -0.2, 0.03, 0.65, 0.49);
          }
          if (kind === 'counter') {
            for (let i = -3; i <= 3; i++) {
              const f = i * 0.55;
              if (type === 'coffee') {
                item(cream, 0.19, 1.035, f, 0.22, 0.23, 0.22, round);
                item(0x472817, 0.19, 1.154, f, 0.19, 0.01, 0.19, round);
                item(cream, 0.32, 1.04, f, 0.1, 0.085, 0.07);
              } else if (type === 'bakery') {
                item(brass, 0, 1.06, f, 0.66, 0.27, 0.39, ball);
                for (const u of [-0.14, 0, 0.14]) item(cream, u, 1.18, f, 0.04, 0.02, 0.14);
              } else {
                item(cream, 0, 1.11, f, 0.26, 0.38, 0.26, round);
                item(0x467346, 0, 1.42, f, 0.07, 0.48, 0.07);
                item(i % 2 ? 0xd05d45 : brass, 0, 1.66, f, 0.32, 0.32, 0.32, ball);
              }
            }
            for (const f of [-1.7, 0, 1.7]) {
              item(dark, 0, 2.77, f, 0.035, 0.64, 0.035);
              item(brass, 0, 2.41, f, 0.45, 0.2, 0.45, round);
              item(cream, 0, 2.31, f, 0.27, 0.14, 0.27, ball, lit);
            }
          }
      }
    }
    for (const { geo, mat, list } of batches.values()) {
      const mesh = new T.InstancedMesh(geo, mat, list.length);
      list.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color);
      });
      group.add(mesh);
    }
  }
}
