import { agency } from './events.js';
import { wallUnit } from './properties.js';
import * as T from 'three';
import { decorKey, homeKind, local, workKind, visit, floorY, storey, stairwell } from './addresses.js';
import { openings, shops, upperUse } from './shops.js';
import { cabinDoors, cabinParts } from './elevator-view.js';
import { litIndoors } from './lighting.js';
import { leafView } from './leaf-view.js';
import { doorLights, resortView } from './resort-view.js';
import { trailerView } from './trailer-view.js';
import { homeSite, homeView } from './home-view.js';
import { workSite } from './work-view.js';
import { statusOf } from './hotel.js';
import { strings } from './strings.js';
import { assembly, floorBoards, furnisher, look, palettes, shell, smudge } from './shop-rooms.js';

// Keep both ends of an open staircase visible. Recycle just the floor
// that leaves the three-storey window when crossing a landing.
export function visitView(scene, label, gpu, dome) {
  const box = new T.BoxGeometry(),
    round = new T.CylinderGeometry(0.5, 0.5, 1, 20),
    ball = new T.SphereGeometry(0.5, 14, 10);
  // The same lamps as on the people in the room, so that a shop at night is not dark.
  const finish = litIndoors(new T.MeshStandardMaterial({ roughness: 0.74 })),
    lit = new T.MeshBasicMaterial(),
    pieces = assembly([finish, lit]);
  // Soft shade under the furniture.
  const shade = new T.PlaneGeometry().rotateX(-Math.PI / 2),
    shadeMat = new T.MeshBasicMaterial({ color: 0, map: smudge(), transparent: true, depthWrite: false, opacity: 0.5 });
  const leaf = litIndoors(new T.MeshStandardMaterial({ color: 0xaab3b6, roughness: 0.42, metalness: 0.35 }));
  const steel = litIndoors(new T.MeshStandardMaterial({ roughness: 0.32, metalness: 0.7 }));
  const hotels = resortView(scene, gpu, dome), vans = trailerView(), residences = homeView(hotels);
  // Three floors of one building, and the same floor of its neighbours in a
  // resort. The lamps belong to the first three, so there are always as many.
  const slots = Array.from({ length: 5 }, () => {
    const group = new T.Group(), doors = cabinDoors(leaf), leaves = leafView(), lights = doorLights();
    group.add(doors.group, leaves.group, lights.group);
    scene.add(group);
    return { group, doors, leaves, lights, glow: { at: new T.Vector3(), intensity: 28, color: 0xffe5c6 } };
  });
  const lamps = Array.from({ length: 3 }, () => new T.PointLight(0xffe5c6, 28, 13));
  // After the camera has its place: what is seen through the glass
  draw.outlook = (room, p, camera, w, quality) => {
    if (room) hotels.outlook(room, p, camera, w, quality, floorY(room.level), room.home && !(room.home === 'penthouse' && !room.a.b.homes) ? homeSite : ['resort', 'trailer'].includes(room.a.type) ? undefined : workSite);
    else hotels.leave();
  };
  return draw;
  // `p` is where the player is drawn, and `me` the player.
  function draw(room, decor, day, w, tick, delta, p, me) {
    for (const slot of slots) slot.group.visible = false;
    for (const lamp of lamps) lamp.visible = false;
    if (!room) return;
    hotels.daylight(day);
    vans.daylight(day);
    const hotel = room.a.type === 'resort', furnished = hotel || !!(homeKind(room.a, room.level) ?? workKind(room.a, room.level)), wanted = [room];
    for (const i of [room.level - 1, room.level + 1]) if (i >= 0 && i < room.a.levels) wanted.push(visit(`I:${room.a.id}:${i}`));
    if (hotel && p) wanted.push(...nextDoor(room, p));
    const holds = (slot, plan) => slot.current?.a === plan.a && slot.current.level === plan.level;
    const placed = wanted.map((plan) => slots.find((slot) => holds(slot, plan)));
    // A hotel or a home has a lot in it: the floor of the player at once and the others
    // one after the other.
    let budget = furnished ? 1 : 3;
    for (const [i, plan] of wanted.entries()) {
      const colors = decor?.[decorKey(plan.a, plan.level)] || {};
      const finishKey = JSON.stringify(colors), slot = placed[i] ?? slots.find((o) => !placed.includes(o));
      placed[i] = slot;
      if (!holds(slot, plan) || slot.finishKey !== finishKey) {
        if (budget-- <= 0) continue;
        slot.finishKey = finishKey;
        slot.current = plan;
        build(slot, plan, colors);
      }
      slot.group.visible = true;
      slot.doors.update(plan, w, tick, delta);
      slot.leaves.update(w.roomDoors && (w.roomDoors[plan.floor] ?? []), delta);
      slot.lights.update(plan, w.hotel && ((id) => statusOf(w, me ?? {}, id)));
      const own = plan === room, lamp = plan.a === room.a && lamps[plan.level % 3];
      if (furnished && p) {
        if (slot.fine) slot.fine.visible = own;
        if (slot.hallway) slot.hallway.visible = plan.level === room.level;
        // The lamps are everywhere. One of them follows, so that nobody is dark.
        // It changes to the other side of whoever stands close to the front.
        const { x, z } = local(plan.a, p.x, p.z), near = Math.max(0, Math.min(1, (z + 3.4) / 1.2));
        slot.glow.at.set(x + 1.1 * Math.sin(Math.PI * near), 1.9, z + 0.8 - 2 * near);
      }
      if (!lamp) continue;
      if (lamp.parent !== slot.group) slot.group.add(lamp);
      lamp.position.copy(slot.glow.at);
      lamp.color.set(slot.glow.color);
      lamp.intensity = slot.glow.intensity;
      lamp.visible = own || !furnished;
    }
  }
  // The buildings whose corridors one sees from here. From inside a suite there
  // is nothing of them, and what lies behind the main one is seen through it.
  function nextDoor(room, p) {
    const { x, z } = local(room.a, p.x, p.z), nook = room.items.find((o) => o.kind === 'lounge');
    const near = z < -6 && (z > -15.5 || Math.abs(x) < 11), seated = nook && Math.abs(x - nook.x) < nook.w / 2 + 1;
    if (!room.gates.length || !(near || seated)) return [];
    const list = room.gates.map((g) => g.to), [main] = list;
    if (nook) list.push(...main.links.map((g) => g.to).filter((a) => a !== room.a));
    return list.map((a) => visit(`I:${a.id}:${room.level}`));
  }
  function build(slot, room, colors) {
    const { group, glow: light, doors, leaves, lights } = slot;
    slot.fine = slot.hallway = null;
    Object.assign(light, { intensity: 28, color: 0xffe5c6 });
    for (const child of [...group.children]) {
      if (child.isLight || child === doors.group || child === leaves.group || child === lights.group) continue;
      group.remove(child);
      if (child.userData.hotel) hotels.clear(child);
      else if (child.isInstancedMesh) child.dispose();
      else {
        child.material.map.dispose();
        child.geometry.dispose();
        child.material.dispose();
      }
    }
    const { a, width: W, depth: D, level } = room,
      { type, brand, b } = a,
      L = W / 2;
    // Shops, lobbies and stockrooms of the avenue
    const kept = brand != null || type === 'lobby' || type === 'depot',
      shop = shops[brand],
      palette =
        kept && (level ? palettes[['depot', 'studio', 'design'][upperUse(a.id, level)]] : shop ? look(shop) : palettes[type]);
    group.position.set(a.cx, floorY(level), a.cz);
    group.rotation.y = Math.atan2(a.nx, a.nz);
    light.at.set(0, 2.62, -D * 0.45);
    light.intensity = D < 8 ? 8 : 19;
    const dark = 0x25333c,
      oak = colors.oak ?? (palette ? palette.wood : 0xa76c45),
      brass = 0xd3a463,
      cream = 0xfff1d3,
      white = 0xf7f4e9;
    const accent =
      colors.artwork ??
      palette?.accent ??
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
    // Both are drawn by modules of their own.
    const hotel = type === 'resort', van = type === 'trailer', home = !!(room.home ?? room.work), apart = hotel || van || home;
    const wood = !!b.kind || hotel || home || ['planks', 'oak'].includes(palette?.floor);
    const { stair, lift } = room;
    const { half, width: span, steps } = stairwell;
    function slab(x, z, w, d) {
      if (palette) {
        floorBoards(pieces.put, palette, x, z, w, d);
        return part(white, x, -0.16, z, w, 0.08, d);
      }
      const rows = Math.ceil(d / (wood ? 0.29 : 1.2));
      for (let i = 0; i < rows; i++) {
        const color = (wood ? [0xb48662, 0xc39874, 0xb88c67, 0xad805f] : [0xbbbeb7, 0xcaccc5])[
          i % (wood ? 4 : 2)
        ];
        part(color, x, -0.06, z + d / 2 - ((i + 0.5) * d) / rows, w, 0.12, d / rows - 0.005);
      }
      part(white, x, -0.16, z, w, 0.08, d);
    }
    if (van) {
      const looks = vans.build(group, room);
      leaves.build(room, vans.finish, looks);
      contact(room.items.filter((o) => !o.air && o.kind !== 'partition'));
      light.at.set(1.7, 2.1, -2.2);
      light.intensity = 2.2;
      light.color = 0xffe9cf;
    } else if (hotel) {
      Object.assign(slot, (({ fine, hallway }) => ({ fine, hallway }))(hotels.build(group, room)));
      light.intensity = 3.6;
      light.color = 0xffe9cf;
      const wall = room.items.find((o) => o.logo);
      if (wall) sign(strings[b.resort.name][0], wall.x, 1.98, wall.z + 0.3, 6.3, 0.9, '#24292c');
    } else if (home) {
      const { fine, hallway } = residences.build(group, room, colors);
      Object.assign(slot, { fine, hallway });
      light.intensity = 3.6;
      light.color = 0xffe9cf;
      for (const o of room.items) if (o.kind === 'sign') sign(o.text, o.x, o.y, o.z + 0.05, o.w, o.d, '#173043');
    } else if (stair && level) {
      slab(0, stair.front / 2, W, -stair.front);
      for (const s of [-1, 1]) slab((s * (L + half)) / 2, stair.z, L - half, span);
    } else slab(0, -D / 2, W, D);
    // Each level owns its ceiling so it stays closed when the next
    // floor is outside the rendering window.
    // In a shop it has one even tone, or the lamp would burn a spot into it.
    const roof = palette ? (...at) => part(palette.ceiling ?? 0xa79c8e, ...at, box, lit) : (...at) => part(white, ...at);
    if (apart) {
      // It is there already.
    } else if (level + 1 === a.levels) roof(0, 3.2, -D / 2, W + 0.4, 0.2, D + 0.4);
    else {
      roof(0, 3.2, stair.front / 2, W, 0.2, -stair.front);
      for (const s of [-1, 1]) roof((s * (L + half)) / 2, 3.2, stair.z, L - half, 0.2, span);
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
        const x = side * (half + 0.71), text = goingUp ? '▲ ' + (level + 2) : '▼ ' + level;
        // In a narrow building the elevator takes the wall. The sign hangs before the landing.
        if (side > 0 && lift && lift.x - lift.half < x + 0.6) {
          sign(text, x, 2.8, stair.front + 0.05, 1.02, 0.42, '#17574b');
          part(dark, x, 2.8, stair.front, 1.08, 0.48, 0.08);
          continue;
        }
        sign(text, x, 1.9, -D + 0.04, 1.17, 0.52, '#17574b');
        glow(0xffecc2, x, 2.48, -D + 0.06, 1.1, 0.07, 0.1);
      }
    }
    if (hotel) leaves.build(room, hotels.finish, hotels.leaf(b.resort.id));
    else if (home) leaves.build(room, hotels.finish, residences.leaf(room, colors));
    else if (!van) leaves.build(room, { matte: finish, metal: steel }, { panel: oak, inset: new T.Color(oak).multiplyScalar(0.86).getHex(), handle: brass, trim: oak, wall: cream, deep: 0.14 });
    if (lift) cabinParts(room, part, glow, accent);
    if (palette) kit();
    if (a === agency && !level) {
      // The vault sits flush against the lobby wall, leaving the stairs clear.
      const z = -4.8;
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
    if (!home) wallUnit(colors.wallUnit, (c, x, y, z, w, h, d, shape) => {
      const geo = shape === 'cylinder' ? round : shape === 'round' ? ball : box;
      part(c, L - 0.2 + x, 1.97 + y, -D * 0.36 + z, w, h, d, geo);
    });
    for (const { geo, mat, list } of batches.values()) {
      const mesh = new T.InstancedMesh(geo, mat, list.length);
      list.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color);
      });
      group.add(mesh);
    }
    if (palette) pieces.build(group);

    function contact(list) {
      const shadows = new T.InstancedMesh(shade, shadeMat, list.length);
      list.forEach((o, i) => shadows.setMatrixAt(i, new T.Matrix4().makeScale(o.w * 1.28 + 0.16, 1, o.d * 1.28 + 0.16).setPosition(o.x, (van ? 0.02 : 0.006) + i * 0.0004, o.z)));
      shadows.renderOrder = 1;
      group.add(shadows);
    }
    // Walls, front and furniture of a shop, from the same plans as its window.
    function kit() {
      const { put } = pieces;
      shell(put, palette, W, D, lift);
      if (level + 1 < a.levels)
        for (const [x, z, w, d] of [[0, 0.1, W + 0.4, 0.2], [0, -D - 0.1, W + 0.4, 0.2], [-L - 0.1, -D / 2, 0.2, D], [L + 0.1, -D / 2, 0.2, D]])
          part(palette.wall, x, 3.35, z, w, 0.3, d);
      const holes = openings(shop, W, level),
        cuts = [...holes.windows.map((o) => [o.from, o.to, o.low, o.high])];
      if (holes.door) cuts.push([holes.door.u - holes.door.w / 2, holes.door.u + holes.door.w / 2, 0, holes.door.h]);
      cuts.sort((p, q) => p[0] - q[0]);
      let u = -L - 0.2;
      for (const [from, to, low, high] of [...cuts, [L + 0.2, L + 0.2, 0, 0]]) {
        if (from > u) part(palette.wall, (u + from) / 2, 1.6, 0.1, from - u, 3.2, 0.2);
        if (to > from) {
          if (low) part(palette.dado, (from + to) / 2, low / 2, 0.1, to - from, low, 0.2);
          part(palette.wall, (from + to) / 2, (high + 3.2) / 2, 0.1, to - from, 3.2 - high, 0.2);
          if (low) part(oak, (from + to) / 2, low + 0.02, 0.05, to - from + 0.1, 0.05, 0.36);
          const bars = low ? Math.max(1, Math.round((to - from) / 1.5)) : 2;
          for (let i = 0; i <= bars; i++) part(palette.metal, from + ((to - from) * i) / bars, (low + high) / 2, 0.08, 0.06, high - low, 0.08);
          for (const y of low ? [low + 0.05, high - 0.03] : [0.06, 1.02, high - 0.03]) part(palette.metal, (from + to) / 2, y, 0.08, to - from, low ? 0.06 : 0.09, 0.08);
        }
        u = to;
      }
      const lamps = level || !['arcade', 'records', 'ramen', 'gallery'].includes(type);
      if (lamps)
        for (const f of [-2.1, -5, -8.4]) for (const s of [-1, 1]) glow(0xfff3dc, s * W * 0.25, 3.085, f, W * 0.2, 0.03, 0.2);
      const draw = furnisher(put, palette, a.id);
      const under = [];
      for (const o of room.items) {
        if (o.kind === 'rail' || o.kind === 'guard' || o.kind === 'leaf') continue;
        draw(o);
        if (!o.air) under.push(o);
      }
      contact(under);
      // Lower than the lamps, so that the ceiling has no bright spot.
      light.at.y = 1.95;
      light.intensity = type === 'arcade' && !level ? 7 : 12;
      light.color = type === 'arcade' && !level ? 0xc9a8ff : 0xffe9cf;
      if (shop && !level) {
        // Over the way in when tall shelves hide the back wall
        const w = a.shift ? 2.5 : Math.min(W - 2.2, 4.6), h = a.shift ? 0.44 : 0.56, x = a.shift && a.shift - Math.sign(a.shift) * -0.35, z = a.shift ? -7 : -10.98;
        put('box', palette.accent, new T.Matrix4().makeScale(w + 0.12, h + 0.1, 0.08).setPosition(x, 2.78, z));
        sign(shop.name, x, 2.78, z + 0.05, w, h, '#' + new T.Color(palette.accent).getHexString());
      }
    }
  }
}
