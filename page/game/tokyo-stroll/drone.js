// Flight has a separate pose. The pilot, saved location and walking camera stay on the ground.
Tokyo.drone = (scene, player, hero) => {
  const { T, Batch, vec, sin, cos, PI, offset, roof, distance, clamp, smoothstep, lerp } = Tokyo;
  const flight = { active: false, first: false, returning: false, launch, home, store, step, follow };
  const velocity = vec();
  const pad = new Batch();
  pad.box(0.41, 0.3, 0, 0.105, 0.042, 0.37, 0x27303b);
  pad.box(0.41, 0.326, 0, 0.078, 0.012, 0.144, 0x4fa79e);
  for (const side of [-1, 1]) pad.box(0.41, 0.339, 0.119 * side, 0.02, 0.027, 0.02, 0x151e29);
  const controller = pad.mesh();
  controller.visible = false;
  hero.torso.add(controller);
  let model, route;
  const rotors = [];
  function quadcopter() {
    const frame = new Batch(),
      leds = new Batch(),
      blades = new Batch();
    const white = 0xe6edf0,
      carbon = 0x222d3b,
      trim = 0x667584;
    const group = new T.Group();
    group.name = 'drone';
    frame.box(0, 0, 0, 0.172, 0.068, 0.263, carbon);
    frame.box(0, 0.041, -0.01, 0.165, 0.041, 0.241, white);
    frame.box(0, 0.063, 0.018, 0.129, 0.012, 0.16, 0xb3c1cc);
    frame.box(0, 0.071, 0.056, 0.054, 0.006, 0.025, carbon);
    frame.box(0, 0, 0.133, 0.124, 0.049, 0.012, trim);
    for (let i = -3; i <= 3; i++) frame.box(i * 0.014, 0, 0.14, 0.007, 0.029, 0.004, carbon);
    for (let i = 0; i < 4; i++) leds.box((i - 1.5) * 0.011, 0.075, 0.057, 0.006, 0.003, 0.012, 0x43ffc9);
    // Suspended gimbal, lens barrel and landing feet.
    frame.box(0, -0.046, -0.095, 0.088, 0.057, 0.073, trim);
    frame.rod(vec(0, -0.046, -0.117), vec(0, -0.046, -0.152), 0.026, carbon, 16);
    frame.rod(vec(0, -0.046, -0.15), vec(0, -0.046, -0.155), 0.019, 0x417291, 16);
    for (const s of [-1, 1]) {
      blades.box(s * 0.066, 0, 0, 0.129, 0.003, 0.021, carbon, 0, s * 0.04);
      blades.box(s * 0.13, s * 0.005, 0, 0.01, 0.003, 0.021, 0xffac38);
      frame.box(s * 0.079, 0.043, -0.027, 0.009, 0.036, 0.144, 0x17b597);
      frame.rod(vec(s * 0.065, -0.088, -0.099), vec(s * 0.065, -0.088, 0.08), 0.007, carbon);
      for (const k of [-1, 1]) {
        const x = s * 0.211,
          z = k * 0.165;
        frame.rod(vec(s * 0.055, -0.028, k * 0.065), vec(s * 0.065, -0.088, k * 0.06), 0.007, trim);
        frame.rod(vec(s * 0.059, 0.005, k * 0.05), vec(x, 0.024, z), 0.021, carbon, 8, 0.7);
        frame.rod(vec(x, -0.006, z), vec(x, 0.051, z), 0.032, white, 14);
        frame.rod(vec(x, 0.051, z), vec(x, 0.079, z), 0.024, carbon, 14);
        frame.rod(vec(x, 0.078, z), vec(x, 0.091, z), 0.013, trim, 12, 0.5);
        leds.rod(vec(x, 0.002, z), vec(x, 0.014, z), 0.033, k > 0 ? 0x38ffb0 : 0xff4731, 14);
      }
    }
    group.add(frame.mesh(), leds.mesh(new T.MeshBasicMaterial({ vertexColors: true })));
    const rotor = blades.mesh(
      new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.58 }),
    );
    const disc = new T.Mesh(
      new T.CircleGeometry(0.135, 32),
      new T.MeshBasicMaterial({
        color: 0xbac8ce,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.15,
        depthWrite: false,
      }),
    );
    disc.rotation.x = -PI / 2;
    for (const x of [-0.211, 0.211])
      for (const z of [-0.165, 0.165]) {
        const fan = rotor.clone(),
          blur = disc.clone();
        fan.position.set(x, 0.079, z);
        blur.position.copy(fan.position);
        group.add(fan, blur);
        rotors.push(fan);
      }
    scene.add(group);
    return group;
  }
  function launch() {
    if (flight.active || player.car) return;
    model ??= quadcopter();
    controller.visible = true;
    const view = player.view;
    const base = Tokyo.bridge.level(player) || Tokyo.floor(player);
    // Shorten takeoff if the player is facing a wall.
    let start = player;
    for (let i = 1; i <= 14; i++) {
      const q = offset(player, view, i * 0.16);
      if (!inside(q) || roof(q) > base + 1.75) break;
      start = q;
    }
    Object.assign(flight, {
      active: true,
      x: start.x,
      z: start.z,
      y: base + 2.1,
      view,
      pitch: -0.16,
      speed: 0,
    });
    velocity.set(0, 0, 0);
  }
  function inside(p) {
    return p.x >= -Tokyo.border && p.x <= Tokyo.east && Math.abs(p.z) <= Tokyo.border;
  }
  function store() {
    if (model) model.visible = false;
    controller.visible = false;
    flight.docking = 0;
    flight.active = flight.returning = false;
    route = null;
  }
  function home() {
    if (!flight.active || flight.returning) return;
    const f = flight,
      range = distance(f, player),
      heading = Tokyo.bearing(f, player);
    const endY = (Tokyo.bridge.level(player) || Tokyo.floor(player)) + 2.26;
    let cruise = Math.max(f.y, endY + 1);
    // Sample the direct corridor once. Climb clear of the skyline before
    // crossing it, then descend at the pilot. Duration stays short even across town.
    for (let d = 0; d < range; d += 0.65) cruise = Math.max(cruise, roof(offset(f, heading, d)) + 2);
    const up = cruise - f.y,
      down = cruise - endY;
    const duration = clamp(0.7 + Math.sqrt(up + range + down) * 0.098, 0.82, 3.8);
    const total = Math.sqrt(up) + Math.sqrt(range) + Math.sqrt(down);
    const climb = Math.sqrt(up) / total;
    route = {
      x: f.x,
      z: f.z,
      y: f.y,
      view: f.view,
      pitch: f.pitch,
      heading: range > 0.35 ? heading : f.view,
      cruise,
      endY,
      climb,
      arrive: climb + Math.sqrt(range) / total,
      duration,
      elapsed: 0,
    };
    f.returning = true;
  }
  function recall(dt) {
    const r = route,
      f = flight;
    const u = Math.min(1, (r.elapsed += dt) / r.duration);
    const across = r.arrive === r.climb ? 1 : smoothstep(u, r.climb, r.arrive);
    const descend = smoothstep(u, r.arrive, 1);
    f.x = lerp(r.x, player.x, across);
    f.z = lerp(r.z, player.z, across);
    f.y = lerp(r.climb ? lerp(r.y, r.cruise, smoothstep(u, 0, r.climb)) : r.cruise, r.endY, descend);
    f.view = r.view + Tokyo.delta(r.view, r.heading) * smoothstep(u, 0, 0.4);
    f.pitch = lerp(r.pitch, -0.42 - 0.96 * across, smoothstep(u, 0, 0.42));
    if (u >= 1) {
      // Final approach from above, just behind the pilot's shoulders.
      const pack = offset(player, player.angle, -0.24);
      const dock = (f.docking = smoothstep(r.elapsed - r.duration, 0, 0.58));
      f.x = lerp(player.x, pack.x, dock);
      f.z = lerp(player.z, pack.z, dock);
      f.y -= 0.95 * dock;
      if (dock >= 1) store();
    }
  }
  function step(dt, keys) {
    if (flight.returning) return recall(dt);
    const f = flight,
      fast = keys('ShiftLeft', 'ShiftRight');
    const forward = keys('KeyW') - keys('KeyS'),
      right = keys('KeyD') - keys('KeyA');
    const lift = keys('Space', 'KeyE') - keys('KeyQ');
    f.view += dt * 1.95 * (keys('ArrowRight') - keys('ArrowLeft'));
    f.pitch = clamp(f.pitch + dt * 1.35 * (keys('ArrowUp') - keys('ArrowDown')), -PI / 2, 1.35);
    const rate = (fast ? 46 : 12) / Math.max(1, Math.hypot(forward, right));
    const ease = 1 - Math.exp(-dt * 9);
    velocity.x = lerp(velocity.x, rate * (sin(f.view) * forward + cos(f.view) * right), ease);
    velocity.z = lerp(velocity.z, rate * (-cos(f.view) * forward + sin(f.view) * right), ease);
    velocity.y = lerp(velocity.y, (fast ? 32 : 9) * lift, ease);
    f.speed = velocity.length();
    // Small sweeps prevent tunnelling through a narrow building at boost speed.
    const count = Math.max(1, Math.ceil((f.speed * dt) / 0.3));
    for (let i = 0; i < count; i++) {
      const floor = roof(f) + 0.36;
      f.y = Math.max(floor, f.y + (velocity.y * dt) / count);
      if (f.y === floor && velocity.y < 0) velocity.y = 0;
      for (const k of ['x', 'z']) {
        const old = f[k];
        f[k] += (velocity[k] * dt) / count;
        if (!inside(f) || roof(f) + 0.35 > f.y) {
          f[k] = old;
          velocity[k] = 0;
        }
      }
    }
  }
  function follow(camera, t) {
    const f = flight;
    const docking = f.docking || 0;
    model.visible = !f.first || !!docking;
    model.scale.setScalar(1 - docking);
    model.position.set(f.x, f.y + 0.018 * sin(t * 4), f.z);
    const bank = f.returning ? 0 : 0.009;
    model.rotation.set(
      clamp(bank * (cos(f.view) * velocity.z - sin(f.view) * velocity.x), -0.25, 0.25),
      -f.view,
      clamp(-bank * (cos(f.view) * velocity.x + sin(f.view) * velocity.z), -0.25, 0.25),
      'YXZ',
    );
    for (const fan of rotors)
      fan.rotation.y = t * (fan.position.x * fan.position.z > 0 ? 1 : -1) * (51 + Math.min(12, f.speed));
    if (docking) return;
    // Retract the chase camera at walls and rooftops. The gimbal can aim vertically.
    let arm = 0;
    const tilt = Math.min(PI / 2, 0.27 - f.pitch);
    if (!f.first)
      for (let i = 1; i <= 15; i++) {
        const d = i * 0.125;
        if (roof(offset(f, f.view, -d * cos(tilt))) + 0.15 > f.y + d * sin(tilt)) break;
        arm = d;
      }
    if (arm < 0.65) {
      arm = 0;
      model.visible = false;
    }
    const eye = offset(f, f.view, -arm * cos(tilt));
    camera.position.set(eye.x, f.y + arm * sin(tilt), eye.z);
    camera.rotation.set(arm ? Math.min(0.15 - tilt, f.pitch) : f.pitch, -f.view, 0, 'YXZ');
  }
  return flight;
};
