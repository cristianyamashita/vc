// Chuo-Sobu local services on the mapped elevated tracks. The timetable
// is compressed for the simulation. Each carriage follows its two bogies.
Tokyo.railway = (scene, lighting) => {
  const { T, Batch, vec, distance, bearing, PI } = Tokyo;
  const yellow = 0xffc400,
    alloy = 0xd7d9d8,
    shadow = 0x303841,
    rubber = 0x1a2229;
  const shade = new T.MeshLambertMaterial({ vertexColors: true });
  const windows = new T.MeshBasicMaterial({ vertexColors: true });
  const cabinLight = new T.Color(0xfff0c1);
  function coach(cab) {
    const b = new Batch(),
      glass = new Batch();
    b.box(0, 0.68, 0, 19.67, 0.42, 2.76, shadow);
    b.box(0, 2.25, 0, 19.58, 2.96, 2.88, alloy);
    b.box(0, 3.76, 0, 19.5, 0.23, 2.7, 0x8b969c);
    b.box(0, 4.02, 0, 6.6, 0.38, 1.82, 0x919898);
    b.box(0, 0.42, 0, 9, 0.45, 2.19, 0x4a525b);
    for (const side of [-1, 1]) {
      b.box(side * 9.88, 2.06, 0, 0.21, 2.85, 2.12, rubber);
      b.box(side * 6.86, 0.49, 0, 3.02, 0.68, 2.51, shadow);
      for (const dx of [-1, 1]) {
        const x = side * 6.86 + dx;
        b.rod(vec(x, 0.42, -1.24), vec(x, 0.42, 1.24), 0.41, rubber, 10);
      }
      const panel = (x, y, w, h, z, c, body = b) => body.box(x, y, side * z, w, h, 0.03, c);
      panel(0, 1.61, 19.53, 0.38, 1.447, yellow);
      panel(0, 3.49, 19.53, 0.14, 1.448, yellow);
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 4.69;
        panel(x, 2.04, 1.66, 2.28, 1.46, 0x78868a);
        for (const s of [-1, 1]) {
          panel(x + s * 0.392, 2.04, 0.747, 2.21, 1.486, alloy);
          panel(x + s * 0.392, 1.6, 0.747, 0.37, 1.51, yellow);
          panel(x + s * 0.4, 2.5, 0.56, 0.91, 1.51, 0x8ba1a3, glass);
        }
      }
      for (const x of [-8.67, -4.69, 0, 4.69, 8.67]) {
        const w = Math.abs(x) > 8 ? 1.18 : 2.53;
        panel(x, 2.48, w + 0.16, 1.29, 1.46, rubber);
        panel(x, 2.48, w, 1.13, 1.484, 0xa4b3b5, glass);
        panel(x, 2.48, 0.061, 1.22, 1.506, shadow);
        panel(x, 2.83, w, 0.04, 1.51, shadow);
      }
    }
    if (cab) {
      b.box(9.84, 2.48, 0, 0.15, 2.49, 2.86, rubber);
      b.box(9.95, 2.91, 0, 0.1, 1.09, 2.45, 0x263c50);
      b.box(10, 1.69, 0, 0.063, 0.57, 2.85, yellow);
      b.box(10.01, 2.87, 0, 0.03, 1.2, 0.094, shadow);
      for (const s of [-1, 1]) glass.box(10.04, 2.18, s * 1.03, 0.05, 0.15, 0.4, 0xfff7c4);
      glass.box(10.03, 3.55, 0, 0.04, 0.13, 0.77, 0xff9823);
    }
    const car = new T.Group();
    car.add(b.mesh(shade), glass.mesh(windows));
    return car;
  }
  const body = coach(false),
    head = coach(true);
  // Join OSM track pieces across vector-tile seams. Toward Kinshicho
  // stay on the through tracks instead of following yard sidings.
  const sections = Tokyo.rails
    .filter((r) => r.points[0].z > 550)
    .map((r) => {
      const points = r.points.slice();
      if (points[0].x > points.at(-1).x) points.reverse();
      return points;
    });
  function service(dir) {
    const west = sections.filter((r) => r[0].x <= district.west + 1).sort((a, b) => a[0].z - b[0].z);
    const points = west[dir > 0 ? 0 : 1].slice();
    while (points.at(-1).x < district.east - 1) {
      const end = points.at(-1);
      const candidates = sections.filter((r) => distance(r[0], end) < 0.65 && r.at(-1).x > end.x);
      if (!candidates.length) break;
      const next = candidates.sort((a, b) => dir * (a.at(-1).z - b.at(-1).z))[0];
      points.push(...next.slice(1));
    }
    const curve = new T.CatmullRomCurve3(points.map((p) => vec(p.x, 6.69, p.z)));
    curve.arcLengthDivisions = 1300;
    const length = curve.getLength();
    let l = 0,
      r = 1;
    for (let i = 0; i < 18; i++) {
      const u = (l + r) / 2;
      if (curve.getPointAt(u).x < -778) l = u;
      else r = u;
    }
    const station = l * length;
    const group = new T.Group();
    group.name = 'Sōbu';
    for (let i = 0; i < 10; i++) group.add((i === 0 || i === 9 ? head : body).clone());
    scene.add(group);
    // Include acceleration, the station stop and the last car clearing each edge.
    const speed = 18, ramp = 18, dwell = 10;
    const duration = (distance) => Math.ceil((distance + 108) / speed + ramp / 2);
    const start = -duration(dir > 0 ? station : length - station);
    const period = duration(station) + duration(length - station) + dwell;
    return (t, p) => {
      const seconds = ((t - start + (dir < 0 ? -6 : 49)) % period) + start;
      const tt = seconds < 0 ? seconds : Math.max(0, seconds - dwell);
      const d = Math.abs(tt) < ramp ? 0.5 * tt * tt : speed * (Math.abs(tt) - ramp * 0.5);
      const center = station + dir * Math.sign(tt) * d;
      group.visible = p.z > 215 && center > -108 && center < length + 108;
      if (!group.visible) return;
      let nearest;
      for (const [i, car] of group.children.entries()) {
        const s = center + dir * (4.5 - i) * 20.12;
        car.visible = s >= 0 && s <= length;
        if (!car.visible) continue;
        const a = curve.getPointAt(Math.max(0, (s - 6.86) / length));
        const b = curve.getPointAt(Math.min(1, (s + 6.86) / length));
        car.position.copy(a).lerp(b, 0.5);
        const d = distance(car.position, p);
        if (d < 105 && (!nearest || d < nearest.d))
          nearest = { x: car.position.x, z: car.position.z, d, speed: Math.min(speed, Math.abs(tt)) };
        car.rotation.y = PI / 2 - bearing(a, b) + (dir < 0 ? PI : 0) + (i === 9 ? PI : 0);
      }
      return nearest;
    };
  }
  const east = service(1),
    west = service(-1);
  return (t, p) => {
    windows.color.set(0x64798a).lerp(cabinLight, lighting.uniforms.night.value);
    const a = east(t, p),
      b = west(t, p);
    return !b || (a && a.d < b.d) ? a : b;
  };
};
