// Decode each Sculta part once, then feed the existing paint and shadow batches.
// GLB is Y-up. Turn axial parts toward +Z for wheel rotation and front trim.
Tokyo.vehiclePart = (() => {
  const cache = new Map();
  const axial = new Set([
    'tyre',
    'bikeTyre',
    'blade',
    'rim',
    'hub',
    'spoke',
    'forkSpoke',
    'lug',
    'fender',
    'frame',
    'slat',
    'crest',
    'projector',
    'pixel',
    'fog',
    'lampPod',
    'lampPodR',
    'runningLight',
    'runningLightR',
    'intake',
  ]);
  return (name) => {
    if (cache.has(name)) return cache.get(name);
    const { T } = Tokyo;
    const bytes = Uint8Array.from(atob(Tokyo.vehicleParts[name]), (c) => c.charCodeAt(0));
    const length = new DataView(bytes.buffer).getUint16(0, true);
    const coordinates = new Int16Array(bytes.buffer, 2, length);
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      'position',
      new T.BufferAttribute(
        Float32Array.from(coordinates, (v) => v / 10000),
        3,
      ),
    );
    geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer, 2 + 2 * length), 1));
    if (axial.has(name)) geo.rotateX(Math.PI / 2);
    geo.computeVertexNormals();
    // The Mercer batcher expects a UV channel even for untextured paint.
    geo.setAttribute('uv', new T.BufferAttribute(new Float32Array((length / 3) * 2), 2));
    cache.set(name, geo);
    return geo;
  };
})();

Tokyo.roadWheel = (cab) => {
  const { Batch, T, chrome, PI } = Mercer;
  const b = new Batch();
  const scale = cab ? 1 : 0.352 / 0.322;
  const width = cab ? 1 : 1.16;
  const silver = cab ? 0xc5c9ce : 0xb7c1c9;
  const part = (name, tint, angle = 0, x = 0, y = 0, z = 0) =>
    b.shape(
      Tokyo.vehiclePart(name),
      x,
      y,
      z,
      scale,
      scale,
      width,
      tint,
      name === 'tyre' ? 0 : chrome,
      '',
      0,
      0,
      angle,
    );
  const disc = (r, z, depth, color, finish = 0) =>
    b.cylinder(0, 0, z * width, r * scale, depth * width, color, finish, 1, 32, PI / 2);
  part('tyre', 0x202126);
  part('rim', silver);
  disc(0.212, -0.017, 0.164, 0x101217);
  disc(0.154, 0.069, 0.007, 0x4e555b, chrome);
  // Polished radial taxi covers and paired, swept spokes on the street cars.
  for (let i = 0; i < (cab ? 18 : 5); i++) {
    const angle = (2 * PI * i) / (cab ? 18 : 5);
    if (cab) part('spoke', silver, angle);
    else for (const offset of [-0.098, 0.098]) part('forkSpoke', silver, angle + offset);
  }
  part('hub', silver);
  disc(0.035, 0.121, 0.005, 0x1d2831);
  disc(0.022, 0.125, 0.004, silver, chrome);
  for (let i = 0; i < 5; i++) {
    const a = (2 * PI * i) / 5;
    part('lug', 0x414650, a, Math.cos(a) * 0.058 * scale, Math.sin(a) * 0.058 * scale, 0.115 * width);
  }
  return b.build(new T.Group());
};

// Sweep the last section of the fenders around the nose. The hood, lamp
// housings and air curtains all use the same curved bumper as their datum.
Tokyo.fastback = (b, seam, nose, color, electric = false) => {
  const { PI, chrome, glow, paint } = Mercer;
  const start = seam[0][0], reach = nose - start, width = -seam[4][2];
  const dark = 0x101820, carbon = 0x222932, silver = 0xb7cbda;
  const front = (z) => start + reach * Math.pow(1 - (z / width) ** 2, 0.34);
  // Retain the original section at each end and roll the hood down at its tip.
  const tip = [0.235, 0.25, 0.28, 0.42, 0.59, 0.64, 0.686, 0.709, 0.724, 0.733, 0.759, 0.799, seam[12][1]];
  const lip = [-0.055, -0.018, 0, 0, 0, 0, -0.003, -0.015, -0.034, -0.063, -0.146, -0.236, -reach];
  b.surface(12, 44, (_, v, i) => {
    const a = PI * (v - 0.5), t = Math.cos(a) ** 0.68;
    const [, y, z] = seam[i];
    const drop = i > 8 ? t * (0.91 + 0.09 * t) : t;
    return [start + (reach + lip[i]) * t, y + (tip[i] - y) * drop, -z * Math.sin(a)];
  }, color, paint);
  b.shape(Tokyo.vehiclePart('splitter'), nose, 0.225, 0, 1, 1, 1, carbon, paint);

  // Each pair of heights describes a vertical slice of a curved inlay.
  function band(s, offset, tint, finish, points) {
    b.surface(points.length - 1, 1, (_, v, i) => {
      const [z, low, high] = points[i];
      return [front(z) + offset, v ? high : low, z * s];
    }, tint, finish, '', s > 0);
  }
  for (const s of [-1, 1]) {
    if (electric) {
      // Minimal lower intake, uninterrupted bodywork and a slim T badge.
      band(s, 0.004, dark, 0, [[0, 0.26, 0.365], [0.48, 0.26, 0.359], [0.66, 0.274, 0.306]]);
      b.bar([nose, 0.711, 0], [nose, 0.697, 0.079 * s], 0.011, dark);
      b.bar([nose + 0.005, 0.689, 0.042 * s], [nose + 0.005, 0.673, 0], 0.012, dark);
    } else {
      band(s, 0.004, dark, 0, [
        [0, 0.257, 0.511], [0.14, 0.257, 0.511], [0.28, 0.257, 0.51], [0.413, 0.259, 0.5],
        [0.469, 0.261, 0.481], [0.526, 0.263, 0.367], [0.558, 0.277, 0.294],
      ]);
      for (let i = 0; i < 5; i++) {
        const y = 0.283 + i * 0.045;
        band(s, 0.01, 0x38434b, 0, [0, 0.14, 0.28, 0.4, 0.532 - 0.023 * i].map((z) => [z, y, y + 0.008]));
      }
      band(s, 0.008, dark, 0, [
        [0.54, 0.485, 0.502], [0.61, 0.359, 0.509], [0.66, 0.287, 0.517],
        [0.71, 0.279, 0.524], [0.76, 0.281, 0.534], [0.795, 0.302, 0.53], [0.819, 0.486, 0.516],
      ]);
      for (let i = 0; i < 3; i++) {
        const y = 0.336 + i * 0.055;
        band(s, 0.015, carbon, paint, [[0.651 - i * 0.028, y, y + 0.014], [0.714, y + 0.008, y + 0.021], [0.786, y + 0.017, y + 0.026]]);
      }
    }
    // A raised outer corner, a continuous white blade and three LED elements.
    band(s, 0.008, 0x0c1925, paint, [
      ...(electric ? [[0.31, 0.61, 0.62]] : [[0, 0.608, 0.629], [0.15, 0.608, 0.63], [0.293, 0.604, 0.634]]),
      [0.352, 0.58, 0.638], [0.433, 0.568, 0.646], [0.53, 0.573, 0.657],
      [0.625, 0.58, 0.67], [0.702, 0.591, 0.682], [0.76, 0.61, 0.695],
      [0.81, 0.637, 0.71], [0.85, 0.668, 0.723], [0.874, 0.71, 0.73], [0.884, 0.733, 0.736],
    ]);
    band(s, 0.014, 0xe3f8ff, glow, [
      [0.316, 0.605, 0.614], [0.36, 0.611, 0.63], [0.435, 0.619, 0.638],
      [0.53, 0.63, 0.649], [0.625, 0.643, 0.662], [0.702, 0.655, 0.674],
      [0.76, 0.668, 0.687], [0.81, 0.684, 0.702], [0.85, 0.702, 0.716], [0.874, 0.721, 0.723],
    ]);
    for (const z of [0.487, 0.562, 0.637]) {
      const yaw = Math.atan2(front(z - 0.03) - front(z + 0.03), 0.06);
      const y = 0.596 + (z - 0.487) * 0.115;
      b.shape(Tokyo.vehiclePart('pixel'), front(z) + 0.016, y, z * s, 1, 1, 1, silver, chrome, '', 0, PI / 2 + s * yaw);
      b.shape(Tokyo.vehiclePart('pixel'), front(z) + 0.022, y, z * s, 0.78, 0.68, 0.6, 0xe6f4ff, glow, '', 0, PI / 2 + s * yaw);
    }
  }
  if (electric) b.bar([nose + 0.006, 0.69, 0], [nose + 0.006, 0.601, 0], 0.013, dark);
  else b.shape(Tokyo.vehiclePart('crest'), nose + 0.016, 0.619, 0, 0.92, 0.84, 0.91, silver, chrome, '', 0, PI / 2);
};

// Shared front hard points keep the plates, turn signals and headlight halos aligned.
Tokyo.roadFront = (b, nose, type, color) => {
  const { PI, paint, glow, chrome } = Mercer;
  const suv = type === 'suv';
  const graphite = 0x192028,
    satin = 0x838d9a;
  const face = (name, x, y, z, tint, finish, w = 1, h = 1, yaw = 0) =>
    b.shape(Tokyo.vehiclePart(name), nose + x, y, z, w, h, 1, tint, finish, '', 0, PI / 2 + yaw);

  b.shape(Tokyo.vehiclePart('apron'), nose - 0.145, 0.36, 0, 1, 1.13, 1.03, color, paint);
  face('intake', 0.045, 0.335, 0, graphite, 0, 1.23, 0.88);
  for (let i = 0; i < 3; i++)
    b.box(nose + 0.057, 0.294 + i * 0.031, 0, 0.01, 0.009, 0.84 - 0.05 * i, 0x37404a);
  const h = suv ? 0.86 : 0.69;
  b.box(nose + 0.012, 0.559, 0, 0.032, h * 0.33, 0.822, graphite);
  face('frame', 0.024, 0.559, 0, 0xc5cbd2, chrome, 0.953, h);
  for (let i = -2; i <= 2; i++)
    face('slat', 0.031, 0.559 + i * 0.056 * h, 0, suv ? satin : 0x555f6c, chrome, 0.98, h);
  face('crest', 0.046, 0.589, 0, 0xc7ccd3, chrome);
  for (const s of [-1, 1]) {
    const suffix = s < 0 ? '' : 'R';
    const yaw = -0.12 * s;
    const y = suv ? 0.674 : 0.644;
    face('lampPod' + suffix, 0.016, y, 0.608 * s, satin, chrome, 1.05, 1.09, yaw);
    face('lampPod' + suffix, 0.021, y, 0.608 * s, 0x13202b, 0, 1, 1, yaw);
    face('runningLight' + suffix, 0.046, y, 0.612 * s, 0xe6f9ff, glow, 0.97, 1, yaw);
    for (const dz of [0.51, 0.645]) {
      const depth = 0.051 - 0.12 * (dz - 0.608);
      face('projector', depth, y - 0.022, s * dz, 0xc5cbd2, chrome, 0.78, 0.78, yaw);
      b.cylinder(nose + depth + 0.006, y - 0.022, s * dz, 0.032, 0.014, 0xfff8ea, glow, 1, 16, 0, PI / 2);
    }
    b.box(nose + 0.027, y - 0.003, s * 0.76, 0.018, 0.034, 0.057, 0xea8124, glow, '', 0, yaw);
    face('fog', 0.038, 0.349, 0.655 * s, graphite, 0, 1.27, 0.87);
    b.box(nose + 0.042, 0.35, s * 0.655, 0.009, 0.044, 0.16, graphite);
    b.box(nose + 0.051, 0.35, s * 0.655, 0.009, 0.018, 0.127, 0xfff3e1, glow);
  }
};

// Build each repeated body style once. Paint and deformable panels stay private
// to a car. The wheels and the driver's geometry are safe to share.
Tokyo.roadFleet = (make, plate) => {
  const templates = new Map();
  return (color, id, type) => {
    if (type === 'cybertruck') return Tokyo.cybertruck(color, plate(id));
    if (type === 'sport' || type === 'tesla') return make(color, id, type);
    let model = templates.get(type);
    let registration;
    if (!model) {
      // Reserve magenta for body paint. Tail lights also use the glossy finish.
      model = make(0xff00ff, id, type);
      model.g.removeFromParent();
      templates.set(type, model);
      registration = model.plate;
    } else registration = Mercer.material(plate(id));
    const g = model.g.clone();
    const child = (part) => g.children[model.g.children.indexOf(part)];
    for (const o of g.children) {
      if (o.isSprite) o.material = o.material.clone();
      if (!o.isMesh) continue;
      if (o.material === model.plate) o.material = registration;
      o.geometry = o.geometry.clone();
      const pigment = o.geometry.attributes.paint;
      for (let i = 0; i < pigment.count; i++) {
        if (pigment.getX(i) === 1 && pigment.getY(i) === 0 && pigment.getZ(i) === 1)
          pigment.setXYZ(i, (color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255);
      }
    }
    Mercer.street.add(g);
    return { g, nose: model.nose, wheels: model.wheels.map(child), driver: child(model.driver) };
  };
};

// Folded stainless panels. +X points at the light bar, +Z at the driver.
// Separate flat faces preserve the creases when the city light moves.
Tokyo.cybertruck = (steel, plate) => {
  const { Batch, T, PI, street, halo, paint, glow, chrome } = Mercer;
  const b = new Batch(), black = 0x11151a, trim = 0x292e33, led = 0xe4faff;
  const nose = 2.76, axle = 1.72, radius = 0.432;
  const quad = (a, p, q, r, color, mode = 0, key = '', reverse = false) =>
    b.surface(1, 1, (u, v) => v ? (u ? q : r) : (u ? p : a), color, mode, key, reverse);
  const span = ([x, y, w], [u, h, d], color, mode = 0, key = '') =>
    quad([x, y, -w], [x, y, w], [u, h, d], [u, h, -d], color, mode, key);
  const belt = (x) => 1.135 - x * 0.035;
  const ridge = [0.1, 1.845, 0.752], windshield = [1.83, 1.32, 0.914];
  const bed = [-1.22, 1.561, 0.863], tail = [-nose, belt(-nose), 0.99];
  span(tail, bed, trim);
  for (let i = 1; i < 23; i++) {
    const f = i / 23, x = tail[0] + 1.54 * f, h = tail[1] + (bed[1] - tail[1]) * f;
    b.box(x, h, 0, 0.016, 0.011, 1.86 - 0.25 * f, black);
  }
  span(bed, ridge, 0x202932, paint);
  span(ridge, windshield, black, 0, 'tint');
  span(windshield, [nose, belt(nose), 0.99], steel, paint);
  b.box(0, 0.62, 0, 5.5, 0.55, 1.4, black);
  b.box(0, 0.872, 0, 2.2, 0.6, 1.79, trim);
  b.box(1.29, 1.166, 0, 0.82, 0.12, 1.81, black);
  b.box(1.789, 1.103, 0, 0.081, 0.417, 1.827, trim);
  b.bar([1.826, 1.325, -0.914], [1.826, 1.325, 0.914], 0.022, black);
  b.bar([1.8, 1.341, -0.784], [1.74, 1.357, 0.825], 0.014, trim);
  b.box(-1.18, 1.35, 0, 0.09, 0.4, 1.73, black);
  const wheel = new Batch();
  const disc = (r, z, width, color, n = 32) =>
    wheel.cylinder(0, 0, z, r, width, color, 0, 1, n, PI / 2);
  disc(0.412, 0, 0.272, 0x18191c);
  disc(0.339, 0.127, 0.03, black);
  disc(0.279, 0.143, 0.023, 0x393e42, 14);
  disc(0.245, 0.151, 0.02, black, 14);
  for (let i = 0; i < 42; i++) {
    const a = i * PI / 21;
    const block = (r, z, w, h, d, color) =>
      wheel.box(r * Math.cos(a), r * Math.sin(a), z, w, h, d, color, 0, '', null, 0, 0, a);
    block(0.411, 0, 0.042, 0.051, 0.265, 0x222428);
    if (i % 6 === 0) block(0.178, 0.164, 0.28, 0.094, 0.025, 0x30353b);
  }
  disc(0.105, 0.173, 0.022, trim, 7);
  disc(0.065, 0.185, 0.009, black, 7);
  const tyre = wheel.build(new T.Group());

  for (const s of [-1, 1]) {
    const edge = (x) => [x, belt(x), s * 0.99];
    const corner = ([x, y, w]) => [x, y, w * s];
    const side = (a, p, q, r, color, mode, key) => quad(a, p, q, r, color, mode, key, s < 0);
    // Polygonal cutouts leave room for the tyres to turn and climb a kerb.
    const lower = [[-nose, 0.42]];
    for (const x of [-axle, axle]) {
      const arch = [[-0.55, 0.34], [-0.51, 0.68], [-0.296, 0.93], [0.296, 0.93], [0.51, 0.68], [0.55, 0.34]];
      const inner = arch.map(([u, y]) => [x + u, y, s * 1.067]);
      const outer = arch.map(([u, y]) => [x + u * 1.175, y + (y - 0.34) * 0.161, s * 0.997]);
      for (let j = 1; j < arch.length; j++) {
        const behind = ([u, y]) => [u, y, s * 0.688];
        side(inner[j - 1], inner[j], outer[j], outer[j - 1], trim);
        side(inner[j], inner[j - 1], behind(inner[j - 1]), behind(inner[j]), black);
      }
      lower.push(...inner);
    }
    lower.push([nose, 0.42]);
    for (let j = 1; j < lower.length; j++) {
      const [x, y] = lower[j - 1], [u, h] = lower[j];
      side([x, y, s * 0.975], [u, h, s * 0.975], edge(u), edge(x), steel, paint);
    }
    b.box(0, 0.36, s * 0.948, 2.21, 0.145, 0.139, trim);
    const top = corner(ridge), front = corner(windshield), rear = corner(bed);
    side(edge(-nose), edge(bed[0]), rear, corner(tail), steel, paint);
    side(edge(bed[0]), edge(ridge[0]), top, rear, black, 0, 'tint');
    side(edge(ridge[0]), edge(windshield[0]), front, top, black, 0, 'tint');
    side(edge(windshield[0]), edge(nose), edge(nose), front, steel, paint);
    b.tube([corner(tail), rear, top, front, edge(nose)], 0.033, steel, paint);
    b.tube([edge(-1.22), edge(1.83)], 0.024, black);
    b.bar(edge(-0.212), [-0.212, 1.772, s * 0.784], 0.051, black);
    b.bar(rear, edge(-1.22), 0.051, black);
    b.bar(front, edge(1.83), 0.024, black);
    for (const x of [-1.17, -0.212, 1.18]) {
      const y = Math.abs(x) < 1 ? 0.43 : 0.825;
      b.bar([x, y, s * 0.989], edge(x), 0.009, trim);
      if (y > 0.5) b.bar([x, y, s * 0.989], [x * 0.912, 0.43, s * 0.98], 0.009, trim);
    }
    b.bar([1.085, 1.12, s * 0.969], [1.04, 1.215, s * 1.074], 0.031, black);
    b.box(1.03, 1.226, s * 1.098, 0.153, 0.089, 0.226, trim);
    b.box(0.949, 1.23, s * 1.098, 0.013, 0.064, 0.189, 0xaac5d4, chrome);
    // Front and rear fascias, armoured lower bumpers and Japanese plates.
    const h = belt(s * nose);
    b.box(2.736 * s, (h + 0.52) / 2, 0, 0.05, h - 0.52, 1.974, steel, paint);
    b.box(2.627 * s, 0.487, 0, 0.322, 0.272, 1.98, trim);
    b.box(2.791 * s, 0.45, 0, 0.016, 0.147, 1.23, black);
    b.box(2.765 * s, 0.365, 0, 0.1, 0.05, 1.34, 0x737980, chrome);
    b.face(2.806 * s, 0.48, 0, 0.339, 0.157, plate, 0xffffff, glow, 0, s * PI / 2);
    b.box(2.768 * s, h - 0.065, 0, 0.028, 0.088, 1.973, black);
    b.box(2.786 * s, s > 0 ? 0.977 : 1.152, 0, 0.012, 0.037, 1.918, s > 0 ? led : 0xe21e18, glow);
    b.box(2.792, 0.55, 0.756 * s, 0.014, 0.038, 0.244, led, glow);
    b.box(-2.793, 0.54, 0.747 * s, 0.012, 0.044, 0.225, 0x951b15);
    b.box(-2.77, 1.07, 0.924 * s, 0.024, 0.151, 0.04, 0xcd1814, glow);
    b.box(-0.294, 1.139, s * 0.41, 0.18, 0.55, 0.509, trim);
    b.box(-0.294, 1.462, s * 0.41, 0.176, 0.19, 0.278, black);
  }
  const g = b.build(street), wheels = [];
  for (const s of [-1, 1]) {
    for (const x of [-axle, axle]) {
      const w = tyre.clone();
      w.position.set(x, radius, 0.875 * s);
      w.rotation.y = s > 0 ? 0 : PI;
      g.add(w);
      wheels.push(w);
    }
    halo(g, 2.827, 0.97, s * 0.737, 0.58, led);
    halo(g, -2.82, 1.15, s * 0.789, 0.62, 0xff2318);
  }
  const shade = new Batch(), driver = new Batch();
  shade.shade(0, 0.019, 0, 7.6, 2.98, 0.95);
  shade.shade(0, 0.022, 0, 6.28, 2.47, 0.98);
  shade.build(g);
  driver.ball(0, 1.268, 0.41, 0.15, 0.224, 0.201, 0x344055);
  driver.ball(0, 1.53, 0.41, 0.111, 0.141, 0.111, 0xaf7955);
  driver.ball(0, 1.61, 0.41, 0.119, 0.089, 0.119, 0x292326);
  return { g, wheels, nose, driver: driver.build(g), halfWidth: 1.06, halfLength: 2.8 };
};
