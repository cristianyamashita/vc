const Skiers = (() => {
  const starts = [2.4, 5.8, 15, 31, -7, -22, 47, 68, 91, 114, -52, -80];
  const colours = [0x019cd9, 0xf62c63, 0x66bb24, 0xffc012, 0x4e5dfc, 0x00b092, 0xd6442a, 0x8c36be];
  function create(c) {
    const guests = starts.slice(0, c.relax ? 6 : starts.length).map((_, i) => ({
      charge: 0,
      id: i,
      side: i % 2 ? 1 : -1,
      colour: colours[i % colours.length],
      scale: 0.898 + 0.12 * (((i * 13) % 19) / 19),
      pace: [25, 20, 17, 21, 29, 26, 14, 12, 19, 14, 23, 17][i],
    }));
    guests.forEach((g, i) => place(g, c, starts[i] * (c.relax ? 2.4 : 1)));
    return guests;
  }
  function place(g, c, s) {
    g.s = s;
    g.offset = g.side * (g.id === 0 ? 3.42 : g.id === 1 ? 4.06 : 1.7 + (g.id % 4));
    g.dx = g.turn = g.height = g.vy = g.ramp = 0;
    if (c.relax) g.offset *= 1.45;
    g.x = c.center(s) + g.offset;
    g.v = g.stagger = g.impact = g.tuck = 0;
    g.previous = null;
    g.passSide = 0;
  }
  function move(g, r, dt) {
    const c = r.course;
    const targetSpeed =
      g.pace * (c.relax ? 0.75 : 1) * (1 + 0.064 * Math.sin((g.s + c.origin) * 0.087 + g.id)) + c.id * 1.4;
    g.v += (targetSpeed - g.v) * (1 - Math.exp(-dt * 0.63));
    let last = g.s;
    g.s += dt * g.v;
    // Recycle distant visitors only beyond the useful view of the piste.
    if (Math.abs(g.s - r.s) > 133) {
      place(g, c, r.s + Math.sign(r.s - g.s) * 121);
      last = g.s;
      g.v = g.pace * (c.relax ? 0.75 : 1);
    }
    const s = g.s;
    const center = c.center(s);
    const wave = (s + c.origin) * (0.061 + 0.003 * (g.id % 4)) + g.id * 1.73;
    let target = g.side * (2.4 + (g.id % 3) * 0.65) + Math.sin(wave) * 3.35;
    if (c.relax) target = target * 1.3 + g.side * 1.6;
    for (const gate of c.gates) {
      const dist = Math.abs(gate.s - s - 5);
      if (dist < 20) {
        const weight = 0.5 + 0.5 * Math.cos((Math.PI * dist) / 20);
        const inside = gate.x - c.center(gate.s) + g.side * gate.radius * 0.42;
        target += (inside - target) * weight;
      }
    }
    // Steer around rocks and trees before reaching them.
    for (const o of c.obstacles) {
      if (Math.abs(o.s - s - 5) > 14) continue;
      const offset = o.x - c.center(o.s);
      if (Math.abs(target - offset) < 3) {
        const clear = offset + (target >= offset ? 3 : -3);
        target += (clear - target) * Math.min(1, (14 - Math.abs(o.s - s - 5)) / 8);
      }
    }
    // Faster skiers yield to whoever is already occupying their line.
    function yieldTo(ahead, other) {
      if (ahead < -1.6 || ahead > 12 || Math.abs(other - g.offset) > 2.7) return;
      const sign = g.offset === other ? g.side : Math.sign(g.offset - other);
      const clear = other + sign * 2.45;
      if ((target - clear) * sign < 0) target += (clear - target) * Math.min(1, (12 - ahead) / 6);
    }

    for (const other of r.guests) if (other !== g && other.s > g.s) yieldTo(other.s - s, other.offset);
    // Commit to one side for the full pass, including the camera's blind
    // spot behind the player. Re-evaluating the side each frame causes weaving.
    const gap = Math.abs(s - r.s);
    const player = r.x - c.center(r.s);
    if (gap > 16) g.passSide = 0;
    else {
      // Hold the passing line at close range, so a sudden turn can cause contact.
      if (!g.passSide || gap > 2.5) g.passX = player;
      if (!g.passSide)
        g.passSide = Math.abs(player) > c.width - 4 ? -Math.sign(player) : Math.sign(g.offset - player) || g.side;
      const clearance = g.passX + g.passSide * 2.65;
      if ((target - clearance) * g.passSide < 0) target += (clearance - target) * Math.min(1, (16 - gap) * 0.15);
    }
    if (!c.relax && s < 16) target = Downhill.clamp(target, -4.2, 4.2);
    g.stagger = Math.max(0, g.stagger - dt);
    const desired = g.stagger > 0.72 ? g.impact * 2.4 : Downhill.clamp((target - g.offset) * 2.35, -7.8, 7.8);
    const acceleration = (desired - g.dx) * 5;
    g.dx += (desired - g.dx) * (1 - Math.exp(-dt * 5));
    g.offset = Downhill.clamp(g.offset + g.dx * dt, -c.width + 1.8, c.width - 1.8);
    g.x = center + g.offset;
    g.turn += (Downhill.clamp(acceleration * 0.049, -0.84, 0.84) - g.turn) * (1 - Math.exp(-dt * 6));
    g.tuck = 0.17 + 0.35 * (1 - Math.abs(g.turn)) + 0.15 * Math.sin(wave * 0.65);
    g.ramp = 0;
    if (g.height > 0) {
      g.vy -= 15 * dt;
      g.height = Math.max(0, g.height + g.vy * dt);
    } else
      for (const a of c.ramps) {
        if (last <= a.s && s > a.s - a.depth && Math.abs(center + g.offset - a.x) < a.radius) {
          g.ramp = a.rise * Math.min(1, 1 + (s - a.s) / a.depth) ** 1.65;
          if (s >= a.s) {
            g.height = a.rise;
            g.vy = 4.5 + g.v * 0.12;
            g.ramp = 0;
          }
        }
      }
  }
  // Test each pair once per physics step, independently of camera culling.
  // Ellipses include the space occupied by the skis ahead of the boots.
  function bump(a, b, c) {
    const ds = a.s - b.s;
    if (Math.abs(ds) >= 1.42 || a.stagger || b.stagger || a.fallen || b.fallen) return false;
    const dx = a.x - b.x;
    if ((dx / 0.99) ** 2 + (ds / 1.42) ** 2 >= 1) return false;
    const level = (p) => c.surface(p.x, p.s) + p.height + p.ramp;
    if (Math.abs(level(a) - level(b)) > 1.05) return false;

    const side = Math.sign(dx) || Math.sign(b.dx - a.dx) || 1;
    const impact = Math.min(1, Math.hypot(a.v - b.v, a.dx - b.dx) / 14);
    function deflect(p, direction) {
      const edge = c.width - 0.6;
      const mid = c.center(p.s);
      const push = Math.max(0, 1.04 - Math.abs(dx)) * 0.5;
      p.x = mid + Downhill.clamp(p.x - mid + direction * push, -edge, edge);
      if (p.offset !== undefined) p.offset = p.x - mid;
      p.dx = direction * (3.2 + 2.7 * impact);
      p.v *= 0.88 - 0.14 * impact;
      p.stagger = 1;
      p.impact = direction * (0.72 + 0.28 * impact);
      p.charge = 0;
    }
    deflect(a, side);
    deflect(b, -side);
    return true;
  }
  function step(r, dt, emit) {
    const { guests, course } = r;
    for (const g of guests) move(g, r, dt);
    for (let i = 0; i < guests.length; i++) {
      if (bump(r, guests[i], course)) emit('bump');
    }
    for (let i = 1; i < guests.length; i++) for (let j = 0; j < i; j++) bump(guests[i], guests[j], course);
  }
  return { create, step, capacity: starts.length };
})();

// Pose one lightweight copy of the articulated rig for all visitors. Each
// geometry is drawn once with a buffer of transforms and jacket colours.
function skiParty(scene) {
  const T = THREE;
  const rig = new T.Group(),
    pivot = new T.Group();
  rig.add(pivot);
  const pose = buildRider(pivot, true);
  const batches = new Map();
  const material = new T.MeshPhongMaterial({ shininess: 15, specular: 0x252630, side: T.DoubleSide });
  // Build batches after posing, so the hidden snowboard is excluded.
  pose({ height: 0, tuck: 0, turn: 0, charge: 0 }, 0, 0xffffff);
  rig.traverseVisible((obj) => {
    if (!obj.isMesh) return;
    if (!batches.has(obj.geometry)) batches.set(obj.geometry, { parts: [] });
    batches.get(obj.geometry).parts.push(obj);
  });
  for (const [geo, b] of batches) {
    const mesh = (b.mesh = new T.InstancedMesh(geo, material, b.parts.length * Skiers.capacity));
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
  const sight = new T.Line3();
  const closest = new T.Vector3(),
    chest = new T.Vector3();
  function update(r, time, dt, ready, contacts, camera, tracks) {
    const c = r.course;
    sight.start.copy(camera.position);
    sight.end.set(r.x, c.surface(r.x, r.s) + r.height + r.ramp + 0.98, -r.s);
    for (const b of batches.values()) b.mesh.count = 0;
    for (const g of r.guests) {
      if (ready) {
        g.tuck = 0.09 + 0.09 * Math.sin(time * 1.19 + g.id);
        g.turn = 0.09 * Math.sin(time + g.id);
      }
      if (g.s > c.length + 18 || Math.abs(g.s - r.s) > 108) continue;
      const heading =
        Math.atan((c.center(g.s + 1) - c.center(g.s - 1)) * 0.5 + g.dx / Math.max(8, g.v)) +
        (ready ? g.side * 0.16 : 0);
      const pitch = Math.atan(
        c.surface(g.x + Math.sin(heading) * 0.5, g.s + Math.cos(heading) * 0.5) -
          c.surface(g.x - Math.sin(heading) * 0.5, g.s - Math.cos(heading) * 0.5)
      );
      const y = c.surface(g.x, g.s) + g.ramp;
      rig.position.set(g.x, y + g.height, -g.s);
      // An orbit can put a skier between the lens and the player. Cull
      // that rig for the obstructed frames only, keeping its trail continuous.
      if (!ready && Math.abs(g.s - r.s) < 45) tracks.add(g, c, dt, true);
      chest.copy(rig.position);
      chest.y += g.scale;
      sight.closestPointToPoint(chest, true, closest);
      if (chest.distanceToSquared(camera.position) < 3.6 || (!g.stagger && chest.distanceToSquared(closest) < 1.12))
        continue;
      rig.rotation.set(pitch + 0.24 * g.ramp, -heading, 0, 'YXZ');
      rig.scale.setScalar(g.scale);
      pose(g, time + g.id, g.colour);
      rig.updateMatrixWorld();
      for (const b of batches.values()) {
        const mesh = b.mesh;
        for (const part of b.parts) {
          mesh.setColorAt(mesh.count, part.material.color);
          mesh.setMatrixAt(mesh.count++, part.matrixWorld);
        }
      }
      contacts.add(g.x, g.s, y, pitch, heading, g.height);
    }
    for (const { mesh } of batches.values()) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }
  return { update };
}
