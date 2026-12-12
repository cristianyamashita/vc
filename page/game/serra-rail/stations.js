// Platforms are attached to rail distances, so dragging a track also moves
// its stop board. The locomotive aligns with the board at the far end.
(() => {
  const T = THREE,
    { vec, Batch, wrap, clamp, random } = Serra;
  const half = 31,
    tolerance = 6;
  function doors(cars, model) {
    if (model === 3) return [];
    const leaves = [];
    const tint = [0xffae21, 0x123449, 0x009b91, 0, 0x185aba][model];
    for (const [i, car] of cars.entries()) {
      if (!i && model < 2) continue;
      const cab = i === 0 || i === cars.length - 1;
      const xs =
        model === 4 ? [-4.92, 0, 4.92] : model === 2 ? (cab ? [i ? 7.38 : -7.38] : [-7.38, 7.38]) : [-7.57, 7.57];
      for (const side of [-1, 1]) {
        const parts = [];
        const width = model === 2 ? 0.495 : 0.59;
        for (const sign of [-1, 1]) {
          const body = new Batch();
          for (const center of xs) {
            const x = center + (sign * width) / 2;
            const panel = (h, y, ink, z = 1.517, w = width - 0.014) => body.box(x, y, side * z, w, h, 0.046, ink);
            if (model === 2) {
              panel(1.05, 1.45, 0xf0f1e9);
              panel(0.105, 2, 0xe53d81);
              panel(1.145, 2.618, tint);
            } else panel(model === 4 ? 2.69 : 2.41, 2.25, tint);
            panel(0.95, 2.64, 0x1b2732, 1.55, width - 0.095);
            panel(0.82, 2.66, 0x3e6071, 1.56, width - 0.14);
            panel(0.05, 2.02, 0xd9d5bb, 1.568, width * 0.58);
          }
          const leaf = body.mesh(Serra.paint);
          leaf.name = 'door';
          car.add(leaf);
          parts.push({ leaf, dx: sign * (width + 0.035) });
        }
        leaves.push({ car, side, parts, xs });
      }
    }
    return leaves;
  }
  function position(r, d, side, offset) {
    const v = r
      .point(d + 0.4)
      .sub(r.point(d - 0.4))
      .normalize();
    const p = r.point(d);
    p.x -= v.z * side * r.sign * offset;
    p.z += v.x * side * r.sign * offset;
    return p;
  }
  function plan(layout, lines, land) {
    const stops = [];
    function add({ track, at, name }, index, preferred = 1) {
      const r = lines[track],
        center = r.length * at;
      if (
        r.length < 145 ||
        stops.some((s) => s.track === track && Math.abs(Serra.junctions.delta(s.center - center, r.length)) < 76)
      )
        return false;
      for (const side of [preferred, -preferred]) {
        let valid = true;
        for (let i = -half; i <= half; i += 2) {
          const d = center + i,
            p = position(r, d, side, 4.5);
          if (
            r.tunnelAt(d) ||
            p.y > 0.11 ||
            land.clearance(p.x, p.z) < 3.45 ||
            land.onRoad(p.x, p.z, 1.8) ||
            r.branches.some((b) => b.along(d) < b.length) ||
            r.links.some((l) => Math.abs(Serra.junctions.delta(l.start - d, r.length)) < 14) ||
            r.incoming.some((l) => Math.abs(Serra.junctions.delta(l.end - d, r.length)) < 14)
          ) {
            valid = false;
            break;
          }
        }
        if (!valid) continue;
        stops.push({
          track,
          at,
          center,
          side,
          index,
          name: name || 'P' + (index + 1),
          marker: wrap(center + r.sign * half, r.length),
        });
        return true;
      }
      return false;
    }
    (layout.stops || []).forEach((s, i) => add(s, i));
    // Existing station buildings serve nearby lines where a platform fits.
    for (const [index, o] of layout.items.filter((o) => o.kind === 'station').entries()) {
      for (const [track, r] of lines.entries()) {
        let dist = 34,
          j = -1;
        r.path.forEach((p, k) => {
          const d = Math.hypot(p.x - o.x, p.z - o.z);
          if (d < dist) {
            dist = d;
            j = k;
          }
        });
        if (j === -1) continue;
        const d = (j * r.length) / (r.path.length - 1);
        const near = position(r, d, 1, 4);
        const preferred = Math.hypot(near.x - o.x, near.z - o.z) < dist ? 1 : -1;
        for (const shift of [0, 8, -8, 16, -16, 24, -24]) {
          if (
            add(
              { track, at: wrap(d + shift, r.length) / r.length, name: index ? 'Serra ' + (index + 1) : 'Serra' },
              -1,
              preferred
            )
          )
            break;
        }
      }
    }
    return stops;
  }
  function person(rng) {
    const body = new Batch(),
      skin = [0xf6c09b, 0xc68768, 0x9a6045][Math.floor(rng() * 3)];
    const jacket = [0xdc6544, 0x337a9e, 0xe3aa36, 0x38405c, 0x618674, 0xcf687c][Math.floor(rng() * 6)];
    const legs = 0x303842;
    for (const k of [-1, 1]) {
      body.rod(vec(0, 0.07, k * 0.103), vec(0, 0.79, k * 0.09), 0.084, legs, 7);
      body.box(0.042, 0.066, k * 0.103, 0.28, 0.12, 0.15, 0x241d1b);
      body.rod(vec(0.035, 0.85, 0.262 * k), vec(0, 1.29, 0.21 * k), 0.073, jacket, 7);
      body.rod(vec(0.035, 0.77, 0.26 * k), vec(0.035, 0.88, 0.26 * k), 0.061, skin);
    }
    body.rod(vec(0, 0.68, 0), vec(0, 1.34, 0), 0.209, jacket, 9, 1.13);
    body.rod(vec(0, 1.33, 0), vec(0, 1.64, 0), 0.144, skin, 10, 1.11);
    body.rod(vec(-0.013, 1.565, 0), vec(-0.02, 1.726, 0), 0.174, 0x342727, 10, 0.78);
    if (rng() > 0.4) body.box(-0.21, 1.08, 0, 0.235, 0.42, 0.33, 0x684638);
    const model = body.mesh();
    model.scale.setScalar(0.82 + rng() * 0.22);
    return model;
  }
  function build(stops, lines) {
    const group = new T.Group(),
      mesh = new Batch();
    for (const [index, stop] of stops.entries()) {
      const { side, marker, track, name } = stop,
        r = lines[track],
        rng = random(223 + index);
      const point = (s, off, y) => position(r, marker + r.sign * s, side, off).setY(y);
      const angle = (s) => {
        const dir = point(s + 0.5, 3, 0).sub(point(s - 0.5, 3, 0));
        return -Math.atan2(dir.z, dir.x);
      };
      const box = (s, off, y, w, h, b, c) => {
        const p = point(s, off, y);
        mesh.box(p.x, y, p.z, w, h, b, c, angle(s));
      };
      // Sweep the lip and the tactile strip round the same bends as the rail.
      const sections = [
        [2.11, -1.8],
        [2.11, 0.94],
        [2.4, 0.94],
        [2.72, 0.94],
        [5.96, 0.94],
        [5.96, -1.8],
      ];
      const colors = [0x797770, 0xe9e0cc, 0xe2b341, 0xb8b9b6, 0x746d64];
      let prev;
      for (let i = -62; i <= 0; i++) {
        const row = sections.map(([x, y]) => point(i, x, y));
        if (prev) for (let j = 0; j < 5; j++) mesh.quad(prev[j], prev[j + 1], row[j + 1], row[j], colors[j]);
        if (i === -62 || i === 0) mesh.quad(row[0], row[1], row[4], row[5], 0x8f8b82);
        prev = row;
        if (i % 4 === 0) box(i, 4.36, 0.943, 0.027, 0.008, 3.18, 0x808587);
      }
      for (const s of [-49, -18]) {
        for (let i = -5; i <= 5; i++) {
          box(s + i, 4.26, 4.03, 1.1, 0.14, 3.91, 0x2f525d);
          box(s + i, 2.34, 3.92, 1.12, 0.18, 0.12, 0xeca449);
          box(s + i, 4.05, 3.88, 1.06, 0.08, 0.17, 0xffefd2);
        }
        for (const k of [-4, 0, 4]) {
          box(s + k, 5.49, 2.44, 0.13, 3.12, 0.15, 0x465457);
          box(s + k, 4.34, 3.82, 0.15, 0.17, 3.42, 0x516773);
        }
        box(s, 5.22, 1.4, 3.5, 0.135, 0.56, 0xa26039);
        box(s, 5.5, 1.69, 3.5, 0.54, 0.114, 0x90512d);
        for (const k of [-1.45, 1.45]) box(s + k, 5.18, 1.17, 0.1, 0.48, 0.41, 0x38414a);
        const signPoint = point(s, 5.12, 2.99);
        box(s, 5.2, 2.99, 4.86, 0.91, 0.11, 0x19514a);
        box(s, 5.17, 2.45, 4.86, 0.13, 0.22, 0x5cd4aa);
        Serra.sign(
          group,
          name,
          4.53,
          0.67,
          signPoint.x,
          signPoint.y,
          signPoint.z,
          angle(s) + (side > 0 ? Math.PI : 0),
          '#fffcea',
          '#19514a'
        );
      }
      box(-0.48, 3, 2.18, 0.109, 2.62, 0.109, 0x37444b);
      box(-0.48, 3, 3.22, 0.24, 1.06, 1.06, 0x137b68);
      const board = point(-0.62, 3, 3.22);
      Serra.sign(group, 'S', 0.86, 0.86, board.x, board.y, board.z, angle(0) - Math.PI / 2, '#ffffff', '#137b68');
      stop.people = Array.from({ length: 12 }, (_, i) => {
        const pedestrian = person(rng),
          home = point(-3 - i * 4.75, 3.27 + rng() * 1.14, 0.96);
        const yaw = angle(-3 - i * 4.75) + (side * Math.PI) / 2;
        pedestrian.position.copy(home);
        pedestrian.rotation.y = yaw;
        group.add(pedestrian);
        return { pedestrian, home, yaw };
      });
    }
    if (mesh.vertices.length) group.add(mesh.mesh());
    return group;
  }
  function animate(stops, trains) {
    for (const tr of trains) {
      for (const set of tr.doors3D) {
        const station = tr.platform,
          center = set.car.position;
        const dx = station ? station.people[5].home : undefined;
        const onPlatform = station && center.distanceToSquared(dx) < 36 ** 2;
        const open = tr.doors && onPlatform && set.side === station.side ? tr.doors : 0;
        for (const { leaf, dx } of set.parts) leaf.position.x = open * dx;
      }
    }
    for (const stop of stops) {
      const tr = trains.find((o) => o.platform === stop && o.doors > 0);
      // Give the departing consist time to clear the platform before
      // showing the next group of waiting passengers.
      if (!tr && (!stop.busy || trains.some((o) => o.served === stop))) continue;
      stop.busy = !!tr;
      const targets = [];
      if (tr)
        for (const { car, side, xs } of tr.doors3D) {
          if (side !== stop.side || car.position.distanceToSquared(stop.people[5].home) > 36 ** 2) continue;
          for (const x of xs)
            targets.push(
              vec(x, 1, side * 1.45)
                .applyQuaternion(car.quaternion)
                .add(car.position)
            );
        }
      for (const [i, { pedestrian, home, yaw }] of stop.people.entries()) {
        const dest = targets.reduce(
          (best, q) => (!best || q.distanceToSquared(home) < best.distanceToSquared(home) ? q : best),
          null
        );
        const progress = dest ? clamp(((tr.dwell || 0) - i * 0.12) / 2, 0, 1) : 0;
        const leaving = i % 4 === 0;
        const t = dest && leaving ? 1 - progress : progress;
        pedestrian.visible = t < 0.97;
        pedestrian.position.copy(home);
        pedestrian.rotation.y = yaw;
        if (dest && t > 0) {
          pedestrian.position.lerp(dest, t);
          pedestrian.position.y += Math.abs(Math.sin(t * 18)) * 0.07;
          pedestrian.rotation.y = Math.atan2(home.z - dest.z, dest.x - home.x) + (leaving ? Math.PI : 0);
        }
      }
    }
  }
  Serra.stations = { doors, plan, build, animate, tolerance };
})();
