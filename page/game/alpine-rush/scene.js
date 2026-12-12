function createScene(canvas, sky) {
  const T = THREE;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(56, 1, 0.075, 310);
  const powder = powderMap();
  const snow = powderMaterial(powder);
  const party = skiParty(scene);
  const rider = new T.Group(),
    pivot = new T.Group();
  scene.add(rider);
  rider.add(pivot);
  const pose = buildRider(pivot);
  let terrain,
    course,
    origin = 0,
    mode = 0,
    aspect = 1;
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 32;
  const ctx = sprite.getContext('2d');
  const falloff = ctx.createRadialGradient(16, 16, 3, 16, 16, 16);
  falloff.addColorStop(0, 'white');
  falloff.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = falloff;
  ctx.fillRect(0, 0, 32, 32);
  const particle = new T.CanvasTexture(sprite);
  const tracks = snowTracks(scene, particle);
  const light = alpineLight(scene, sky, particle);
  const contacts = contactShadows(scene, particle, Skiers.capacity + 1);

  const orbit = { yaw: 0, pitch: 0, zoom: 1 };
  const recenter = document.getElementById('recenter');
  function center() {
    recenter.hidden = true;
    orbit.pitch = orbit.yaw = 0;
    orbit.zoom = 1;
  }
  let pointer = null;
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || pointer) return;
    canvas.setPointerCapture(event.pointerId);
    pointer = event;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointer?.pointerId) return;
    recenter.hidden = false;
    if (mode === 2) mode = 0;
    orbit.yaw -= ((e.clientX - pointer.clientX) * Math.PI * 2) / canvas.clientWidth;
    orbit.pitch = Downhill.clamp(orbit.pitch + (e.clientY - pointer.clientY) * 0.005, -0.53, 0.92);
    pointer = e;
  });
  canvas.addEventListener('lostpointercapture', (e) => {
    if (e.pointerId === pointer?.pointerId) pointer = null;
  });
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      recenter.hidden = false;
      if (mode === 2) mode = 0;
      const change = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      orbit.zoom = Downhill.clamp(orbit.zoom * Math.exp(change * 0.00115), 0.58, 2.15);
    },
    { passive: false }
  );
  recenter.onclick = () => {
    mode = 0;
    center();
  };
  canvas.addEventListener('dblclick', recenter.onclick);
  function reset(r, label) {
    if (course !== r.course) {
      terrain?.dispose();
      course = r.course;
      terrain = mountain(scene, course, label, snow, particle);
    }
    origin = course.origin;
    center();
    tracks.reset();
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    aspect = w / h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8, Math.sqrt(2800000 / (w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  function draw(r, time, dt, jacket, ready) {
    if (course.origin !== origin) {
      const shift = course.origin - origin;
      terrain.shift(shift);
      tracks.shift(shift, shift * course.grade);
      origin = course.origin;
    }
    const { s, x, height, v } = r,
      ground = course.surface;
    const y = ground(x, s);
    const slope = Math.atan((course.elevation(s + 1) - course.elevation(s - 1)) * 0.5);
    const heading = Math.atan((course.center(s + 3) - course.center(s - 3)) / 6);
    const facing = heading + Math.atan2(r.dx, Math.max(9, v)) * 0.86;
    const turn = Downhill.clamp(heading * 0.6 + r.turn * 0.17, -0.38, 0.38);
    rider.position.set(x, y + height + r.ramp, -s);
    rider.rotation.order = 'YXZ';
    rider.rotation.set(slope * (1 - Math.min(1, height * 0.6)) + 0.22 * r.ramp, -facing, 0);
    pose(r, time, jacket);
    rider.visible = mode !== 2;
    const departure = ready ? 0 : Math.min(1, r.elapsed * 1.8);
    const distance = (mode === 0 ? 4.64 + 0.78 * departure : 8.42) + Math.max(0, 1.12 - aspect) * 1.45;
    const lift = mode === 0 ? 3.19 + 0.49 * departure : 6.52;
    const yaw = turn + orbit.yaw;
    const pitch = (mode === 0 ? 0.322 : mode === 1 ? 0.468 : 0.18) + (course.grade - 0.235) * 0.67;
    const base = y + r.ramp + height;
    camera.rotation.order = 'YXZ';
    if (mode === 2) {
      camera.position.set(x, base + 1.52, -s);
      camera.rotation.set(-pitch, -turn, -r.turn * 0.034);
    } else {
      // Rotate the chase rig around a point on the torso. Keep the subject
      // framed at every zoom, including the steeper uphill view.
      const radius = Math.hypot(distance, lift - 1.06) * orbit.zoom;
      const elevation = Math.atan2(lift - 1.06, distance) + orbit.pitch;
      const reach = radius * Math.cos(elevation);
      const cx = x - Math.sin(yaw) * reach,
        cs = s - Math.cos(yaw) * reach;
      const target = base + 1.06 - height * 0.42;
      const cy = Math.max(ground(cx, cs) + 0.49, target + radius * Math.sin(elevation));
      camera.position.set(cx, cy, -cs);
      const bias =
        (pitch - Math.atan2(lift - 1.06, distance)) *
        Math.min(1, orbit.zoom) *
        (1 - 0.85 * Math.sin(orbit.yaw * 0.5) ** 2);
      camera.rotation.set(-Math.atan2(cy - target, reach) - bias, -yaw, -r.turn * 0.034);
    }
    camera.fov = 56 + v * 0.38 * departure + Math.max(0, 1.18 - aspect) * 10;
    camera.updateProjectionMatrix();
    light.update(camera, r, time, canvas.height);
    contacts.add(x, s, y + r.ramp, slope, facing, height);
    party.update(r, time, dt, ready, contacts, camera, tracks);
    contacts.flush();
    terrain.update(s, time);
    tracks.add(r, course, dt);
    tracks.flush(dt);
    renderer.render(scene, camera);
  }
  return {
    reset,
    draw,
    setFinish: (text) => terrain.setFinish(text),
    setConditions(weather, hour) {
      light.setConditions(weather, hour, course);
      terrain.lighting(hour);
      tracks.lighting(hour);
    },
    cycle() {
      center();
      mode = (mode + 1) % 3;
      return mode;
    },
  };
}
