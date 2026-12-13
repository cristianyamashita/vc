// Fixtures are positioned from POIs. Keep freestanding objects off the
// carriageway and put the geometry into the same batches as the street.
Tokyo.fixtures = (put, architecture) => {
  const { T, vec, offset, nearest, distance, sin, cos, PI, blocked, floor, obstacle } = Tokyo;
  const locations = new Tokyo.Grid(4);
  const lots = [];
  for (const [x, z, kind] of district.furniture) {
    const point = { x: x / 10, z: z / 10 },
      { road, d } = nearest(point);
    if (!road || d > 11) continue;
    const angle = road.angle;
    const side = Math.sign((point.x - road.a.x) * cos(angle) + (point.z - road.a.z) * sin(angle)) || 1;
    if (kind === 'parking') {
      if (Math.abs(point.x - 884.7) < 0.6 && Math.abs(point.z - 247.2) < 0.6) continue;
      // Some OSM parking points are in underground garages. Require a
      // clear surface bay and a clear approach before parking a vehicle.
      const facing = angle - (side * PI) / 2;
      if (
        d > 2.7 &&
        d < 7.6 &&
        [-2.15, 0, 2.15, d].every((s) => {
          const q = offset(point, facing, s);
          return !Tokyo.express.underRamp(q) && !blocked(q, 1.07) && floor(q);
        })
      ) {
        lots.push({ ...point, angle: facing });
        // The source point is the centre of a bay, so keep its sign clear of the car.
        Object.assign(point, offset(point, angle, 1.65));
      }
    }
    const bike = kind.startsWith('bicycle');
    for (const shift of [0, 0.6, 1.2, 2, -0.55, -1.2, 3]) {
      const p = offset(point, angle, 0, shift * side);
      if (Tokyo.express.underRamp(p, 4)) continue;
      if (!floor(p) || blocked(p, bike ? 1 : 0.36) || locations.at(p).some((q) => distance(q, p) < 2.7)) continue;
      if (bike && (!floor(offset(p, angle, 0.86)) || !floor(offset(p, angle, -0.86)))) continue;
      const item = { ...p, angle, side, kind };
      put(p, 'fixtures', item);
      locations.add(p, { left: p.x, right: p.x, top: p.z, bottom: p.z }, 3);
      obstacle(p, bike ? 0.45 : 0.21);
      break;
    }
  }
  const tyre = new T.TorusGeometry(0.298, 0.026, 4, 18);
  const wheelRotation = new T.Quaternion();
  const upright = vec(0, 1, 0);
  const white = 0xeee9d9,
    metal = 0x60696b;
  function build(b, signs, p) {
    const { angle, side, kind } = p;
    const at = (s, y, u = 0) => {
      const q = offset(p, angle, s, u);
      return vec(q.x, y, q.z);
    };
    const box = (s, y, u, w, h, d, c) => {
      const q = at(s, y, u);
      b.box(q.x, y, q.z, w, h, d, c, -angle);
    };
    if (kind.startsWith('bicycle')) {
      const paint = kind === 'bicycle_rental' ? 0xb62924 : 0x464e55;
      wheelRotation.setFromAxisAngle(upright, PI / 2 - angle);
      for (const s of [-0.535, 0.535]) {
        b.add(tyre, at(s, 0.46), vec(1, 1, 1), wheelRotation, 0x262627);
        for (let i = 0; i < 6; i++) {
          const dx = cos((PI * i) / 6) * 0.28,
            dy = sin((PI * i) / 6) * 0.28;
          b.rod(at(s - dx, 0.46 - dy), at(s + dx, 0.46 + dy), 0.0065, metal, 4);
        }
      }
      const frame = (s, y, t, h, c = paint) => b.rod(at(s, y), at(t, h), 0.025, c, 5);
      frame(-0.535, 0.46, -0.18, 0.96);
      frame(-0.535, 0.46, -0.055, 0.445);
      frame(-0.055, 0.445, -0.19, 1.034);
      frame(-0.055, 0.445, 0.414, 0.85);
      frame(-0.14, 0.71, 0.409, 0.88);
      frame(0.535, 0.46, 0.354, 1.233);
      b.rod(at(0.354, 1.233, -0.216), at(0.354, 1.233, 0.216), 0.022, 0x343737, 6);
      box(-0.19, 1.048, 0, 0.18, 0.08, 0.29, 0x2a2121);
      box(0.595, 0.935, 0, 0.29, 0.242, 0.294, metal);
      for (const h of [0.87, 0.95, 1.03]) box(0.595, h, 0, 0.31, 0.023, 0.31, 0x283132);
      return;
    }
    const bus = kind === 'bus_stop',
      metro = kind === 'subway_entrance';
    const height = bus ? 2.37 : 3.14;
    box(0, height / 2, 0, 0.082, height, 0.081, metal);
    box(0, 0.29, 0, 0.27, 0.31, 0.27, 0x4b555c);
    if (bus) {
      box(0, 1.29, 0, 0.46, 1.16, 0.123, 0x286b45);
      box(0, 1.29, 0, 0.414, 1.04, 0.13, white);
      for (let j = 0; j < 8; j++) box(0, 1.66 - j * 0.105, 0, 0.365, 0.026, 0.14, j === 0 ? 0xc05b26 : metal);
    }
    const w = bus ? 0.76 : metro ? 1 : 0.63;
    box(0, height, 0, w, 0.6, 0.136, 0x344451);
    for (const s of [-1, 1])
      architecture.sign(
        signs,
        bus ? 29 : metro ? 30 : 28,
        offset(p, angle, s * 0.077),
        height,
        angle + (s < 0 ? PI : 0),
        w,
        0.59,
      );
  }
  return { build, lots };
};
