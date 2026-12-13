// Japanese Sword Museum. The entrance faces the diagonal of the street corner.
// Use the surveyed front edge of the canopy to orient both wings of the building.
Tokyo.swordMuseum = (() => {
  const { T, Batch, sin, cos, PI } = Tokyo;
  const house = Tokyo.houses.find((h) => h.model === 'swordMuseum');
  const { ring } = house;
  const yaw = Math.atan2(ring[6].z - ring[5].z, ring[5].x - ring[6].x);
  const co = cos(yaw),
    si = sin(yaw);
  const origin = { x: (ring[5].x + ring[6].x) / 2 - 12.14 * si, z: (ring[5].z + ring[6].z) / 2 - 12.14 * co };
  const point = (x, z) => ({ x: origin.x + x * co + z * si, z: origin.z - x * si + z * co });
  const local = (p) => {
    const dx = p.x - origin.x,
      dz = p.z - origin.z;
    return [dx * co - dz * si, dx * si + dz * co];
  };
  const left = [-15.76, 0.38],
    right = [15.64, 0],
    front = 6.57,
    half = 7.29;
  const rear = ring
    .slice(11)
    .map(local)
    .concat([local(ring[0])]);
  const bed = [
    [-9.1, 18.6],
    [9.1, 18.6],
    [2.3, 25.65],
    [-2.3, 25.65],
  ];
  const join = ([x, z]) => [Math.sign(x) * 11.4, Tokyo.lerp(front, z, (11.4 - half) / (Math.abs(x) - half))];
  const canopy = [join(right), [11.4, 12.14], [-11.4, 12.14], join(left)];
  const project = (outline) => outline.map(([x, z]) => point(x, z));
  // The survey includes the projecting entrance canopy. Keep its underside open.
  house.groundRing = project([
    local(ring[1]),
    local(ring[2]),
    right,
    [half, front],
    [-half, front],
    left,
    local(ring[9]),
    local(ring[10]),
    ...rear,
  ]);
  house.ring = [...ring.slice(0, 4), ...project(canopy), ...ring.slice(8)];
  Tokyo.footprint(project(bed), 1.09);
  const vault = (z) => 11.9 + 3.5 * Math.sqrt(Math.max(0, 1 - ((z + 6.55) / 9.45) ** 2));
  house.roofAt = (p) => {
    const [x, z] = local(p);
    if (!Tokyo.inside(p, house.groundRing)) return 5.19;
    if (Math.abs(x) < 11.9 && z >= -16 && z <= 2.9) return Math.max(vault(z), z < -10.6 ? 9.35 : 13.41);
    return z < -10.6 ? 9.35 : 13.41;
  };

  // Board marks, form ties, weathering and the darker band along the roofline.
  function concrete(rng) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 1024;
    const c = canvas.getContext('2d');
    const tone = c.createLinearGradient(0, 0, 0, 1024);
    for (const [k, v] of [
      [0, '#777773'],
      [0.08, '#94938e'],
      [0.31, '#c2c0b8'],
      [0.76, '#b5b3ae'],
      [1, '#898883'],
    ])
      tone.addColorStop(k, v);
    c.fillStyle = tone;
    c.fillRect(0, 0, 512, 1024);
    for (let i = 0; i < 4000; i++) {
      c.fillStyle = i % 2 ? '#41392c0b' : '#ffffff0b';
      c.fillRect(rng() * 512, rng() * 1140 - 116, 1 + 6 * rng(), rng() * 150);
    }
    for (let y = 0; y < 1024; y += 7) {
      c.fillStyle = rng() < 0.5 ? '#25231e13' : '#fffbf016';
      c.fillRect(0, y, 512, 1 + rng() * 3);
    }
    for (let x = 0; x < 512; x += 128)
      for (let y = 0; y < 1024; y += 128) {
        c.fillStyle = '#56534c77';
        c.fillRect(x, y, 128, 1);
        c.fillRect(x, y, 1, 128);
        c.fillStyle = '#ffffff52';
        c.fillRect(x + 1, y + 1, 127, 1);
        for (let i = 16; i < 128; i += 48)
          for (let j = 16; j < 128; j += 48) {
            c.fillStyle = '#58554d99';
            c.fillRect(x + i, y + j, 2, 2);
          }
      }
    for (let i = 0; i < 170; i++) {
      const x = rng() * 512;
      c.fillStyle = '#3735260e';
      c.fillRect(x, 0, rng() * 4, 10 + rng() * 146);
      c.fillRect(x, 502, rng() * 4, 10 + rng() * 104);
    }
    const grain = c.getImageData(0, 0, 512, 1024);
    for (let i = 0; i < grain.data.length; i += 4) {
      const v = (rng() - 0.5) * 27;
      for (let j = 0; j < 3; j++) grain.data[i + j] += v;
    }
    c.putImageData(grain, 0, 0);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = T.RepeatWrapping;
    map.anisotropy = 8;
    return map;
  }

  function build({ site, light, put, label }, stoneMap) {
    const { side, solid, bulbs, rng, finish } = site(
      'Japanese Sword Museum',
      origin.x,
      origin.z,
      485,
      light.snowpack.details(16),
    );
    const f = side(origin.x, origin.z, yaw);
    const { box, beam, v3 } = f;
    const dark = 0x353937,
      metal = 0x888781,
      rim = 0xc3c1ba;
    const panels = new Batch(),
      uv = [];
    function face(a, b) {
      const x = b[0] - a[0],
        z = b[1] - a[1];
      return [f.face(a[0], a[1], Math.atan2(-z, x)), Math.hypot(x, z)];
    }
    function wall(a, b, low, high, tint = 0xffffff) {
      const [l, w] = face(a, b);
      panels.quad(l.v3(0, low, 0), l.v3(w, low, 0), l.v3(w, high, 0), l.v3(0, high, 0), tint);
      uv.push(0, low / 13.4, w / 6.7, low / 13.4, w / 6.7, high / 13.4, 0, high / 13.4);
    }
    function slab(outline, y, tint) {
      for (let i = 2; i < outline.length; i++) {
        const p = (j) => v3(outline[j][0], y, outline[j][1]);
        solid.quad(p(0), p(i), p(i - 1), p(0), tint);
      }
    }
    // Flat-roofed side wings, with parapet caps and only a few punched openings.
    for (const [x1, x2, z] of [
      [-24.6, -11.62, 0.38],
      [11.62, 25.42, 0],
    ]) {
      const w = x2 - x1,
        mid = (x1 + x2) / 2;
      const outline = [
        [x1, z],
        [x2, z],
        [x2, -10.5],
        [x1, -10.5],
      ];
      slab(outline, 12.84, 0x777570);
      outline.forEach((a, i) => {
        const b = outline[(i + 1) % 4];
        wall(a, b, 0, 13.34, 0xecf0f3);
        const [l, len] = face(a, b);
        l.box(len / 2, 13.32, 0, len + 0.1, 0.11, 0.2, rim);
        l.box(len / 2, 13.05, -0.09, len, 0.4, 0.11, dark);
      });
      for (const y of [4.46, 9.37]) box(mid, y, z + 0.012, w, 0.038, 0.04, 0x898b88);
      if (mid < 0) {
        for (let i = 0; i < 3; i++) {
          box(mid, 13, -2.18 - 2.97 * i, 6.95, 0.34, 2.22, 0x504b47);
          box(mid, 13.2, -2.18 - 2.97 * i, 6.74, 0.08, 2, 0x886f60);
        }
      } else f.window(17.52, 10.46, 0.06, 0.57, 0.66, 1, 0x495553, metal);
    }
    // Fan-shaped projection. Continuous clerestory wrapping around the corners.
    const outline = [left, [-half, front], [half, front], right];
    for (let i = 1; i < outline.length; i++) {
      const a = outline[i - 1],
        b = outline[i];
      const [l, w] = face(a, b);
      wall(a, b, 0, 6.72);
      wall(a, b, 7.83, 12.71);
      l.window(w / 2, 7.275, 0.055, w - 0.08, 1.04, Math.round(w / 1.64), 0x536866, dark, 'clear');
      l.box(w / 2, 12.71, 0, w + 0.04, 0.085, 0.17, 0x515451);
      l.box(w / 2, 6.69, 0.06, w, 0.08, 0.16, metal);
      if (i === 2) {
        l.box(w / 2, 7.28, 0.132, 7.1, 1.07, 0.044, dark);
        for (let j = 0; j < 12; j++) l.box(w / 2, 6.8 + j * 0.086, 0.17, 7.12, 0.047, 0.083, 0xa1a39c);
        for (const x of [-3.55, -1.18, 1.18, 3.55]) l.box(w / 2 + x, 7.27, 0.21, 0.058, 1.07, 0.055, rim);
      } else {
        for (const u of [0.2, 0.61]) l.window(w * u, 2.34, 0.06, 0.64, 0.83, 1, 0x4d5754, metal);
      }
    }
    slab([...outline, [right[0], -1.2], [left[0], -1.2]], 12.07, 0x777874);
    // Recessed stainless entrance and thin, deep canopy.
    for (let j = -9; j < 9; j++) {
      const x = (j + 0.5) * 0.81;
      const lower = Math.abs(x) < 3.24 ? 3.57 : 0.14;
      box(x, (lower + 4.93) / 2, front + 0.065, 0.799, 4.93 - lower, 0.12, j % 3 ? 0x9e9c93 : 0xa9a69e);
    }
    f.window(0, 1.56, front + 0.103, 6.45, 2.77, 8, 0x172d26, dark, 'clear');
    f.window(0, 3.27, front + 0.103, 6.45, 0.53, 8, 0x263534, dark, 'clear');
    box(0, 0.22, front + 0.17, 6.53, 0.08, 0.09, metal);
    box(0, 1.67, front + 0.17, 6.38, 0.04, 0.03, 0xa9b0a6);
    for (const x of [-1.63, 0, 1.63]) box(x, 1.83, front + 0.15, 0.063, 3.42, 0.075, metal);
    for (const x of [-0.11, 0.11]) box(x, 1.32, front + 0.22, 0.035, 0.62, 0.058, rim);
    box(3.79, 2.12, front + 0.14, 0.37, 0.25, 0.065, 0x222427);
    box(0, 4.98, 9.145, 22.8, 0.22, 5.99, 0x514f49);
    box(0, 5.11, 9.145, 22.87, 0.075, 6.06, 0xbab8ad);
    box(0, 5.15, 9.145, 22.48, 0.025, 5.69, 0x878783);
    for (let j = -5; j <= 5; j++) box(j * 1.84, 4.86, 10.35, 0.22, 0.04, 0.22, 0xffe8bd, bulbs);

    // Barrel roof and the planted crescent facing the pond.
    const section = (j, s, y) => {
      const z = -6.55 + 9.45 * cos((j * PI) / 36);
      return v3(s * 11.62, y ?? vault(z), z);
    };
    for (let i = 0; i < 36; i++) {
      solid.quad(
        section(i, -1),
        section(i, 1),
        section(i + 1, 1),
        section(i + 1, -1),
        i % 2 ? 0xb0aba0 : 0xb6b1a6,
      );
      for (const s of [-1, 1]) {
        const a = section(i, s),
          b = section(i + 1, s);
        solid.quad(section(i, s, 8.46), a, b, section(i + 1, s, 8.46), 0xb3afa8);
        solid.rod(a, b, 0.078, rim, 6);
      }
    }
    box(0, 10.2, -15.94, 23.2, 3.4, 0.16, 0xafa99e);
    slab(rear, 8.66, 0x737e48);
    for (let i = 1; i < rear.length; i++) {
      const a = rear[i - 1],
        b = rear[i];
      const [l, w] = face(b, a);
      wall(a, b, 0, 1.06);
      l.window(w / 2, 3.05, 0.045, w, 3.98, Math.ceil(w / 1.45), 0x456264, dark);
      wall(a, b, 5.04, 9.24);
      l.box(w / 2, 9.24, 0, w + 0.04, 0.1, 0.19, rim);
      l.box(w / 2, 8.67, -0.73, w + 0.2, 0.08, 1.43, 0xb69c83);
    }
    // Equipment within the raised concrete screen above the entrance.
    for (const [x, w, count] of [
      [-6.51, 3.76, 3],
      [0.34, 7.12, 5],
      [5.88, 2.97, 2],
    ]) {
      box(x, 12.54, 4.78, w, 0.92, 2.36, 0xa9aba9);
      box(x, 13.02, 4.78, w + 0.06, 0.1, 2.4, 0xd0cfca);
      for (let i = 0; i < count; i++)
        for (const z of [4.22, 5.34]) {
          const u = x + w * ((i + 0.5) / count - 0.5);
          beam([u, 13.07, z], [u, 13.11, z], 0.48, 0x535657, 12);
          for (const d of [-0.25, 0, 0.25]) box(u + d, 13.13, z, 0.037, 0.033, 0.9, metal);
        }
      for (let i = 0; i < 7; i++) box(x, 12.29 + 0.085 * i, 5.98, w - 0.19, 0.055, 0.047, 0x767a7b);
    }
    // Paved drive with clear approaches from both streets.
    const forecourt = [
      [-24, 0.48],
      [-18, 10],
      [-9.1, 18.6],
      [9.1, 18.6],
      [18, 10],
      [24, 0.48],
    ];
    Tokyo.platform(project(forecourt), () => 0.172);
    slab(forecourt, 0.172, 0x69696b);
    for (let i = -8; i <= 8; i++) box(i * 1.32, 0.193, 9.48, 1.306, 0.016, 5.78, 0x858588);
    for (const s of [-1, 1]) {
      const x = s * 5.7;
      for (const d of [-1.46, 1.46]) box(x + d, 0.193, 15.32, 0.065, 0.018, 4.94, 0xd9d8cc);
      box(x, 0.193, 17.79, 2.98, 0.018, 0.07, 0xd9d8cc);
      Tokyo.lots.push({ ...point(x, 15.25), angle: -yaw });
      for (const u of [8.22, 10.61]) {
        box(s * u, 0.54, 12.37, 0.25, 0.79, 0.25, metal);
        box(s * u, 0.99, 12.37, 0.25, 0.16, 0.25, 0xf4f0e2, bulbs);
        Tokyo.obstacle(point(s * u, 12.37), 0.15);
      }
      for (let j = 0; j < 3; j++) {
        const u = s * (11.7 + j * 1.68),
          z = 9.1 - j * 0.87;
        box(u, 0.194, z, 0.44, 0.09, 0.44, 0x232833);
        beam([u, 0.22, z], [u, 0.92, z], 0.166, 0x23438a, 10, 0.16);
        beam([u, 0.64, z], [u, 0.74, z], 0.09, 0xd5dce2, 10, 0.81);
      }
    }
    label('swordParking', 84, 84, '#244b88', (_, t) => t('P', 42, 44, 'bold 67px Arial', '#fff'));
    box(-14.7, 0.93, 11.9, 0.7, 1.6, 0.32, metal);
    f.sign('swordParking', -14.7, 1.33, 12.07, 0.58, 0.58);
    Tokyo.obstacle(point(-14.7, 11.9), 0.35);
    // Low stone planter along the corner. Share the garden's masonry texture.
    const stones = new Batch(),
      stoneUV = [];
    bed.forEach(([x, z], i) => {
      const [u, v] = bed[(i + 1) % bed.length],
        w = Math.hypot(x - u, z - v);
      stones.quad(v3(x, 0.12, z), v3(u, 0.12, v), v3(u, 0.66, v), v3(x, 0.66, z), 0xffffff);
      stoneUV.push(0, 0, w / 4, 0, w / 4, 0.279, 0, 0.279);
      solid.quad(v3(x, 0.66, z), v3(u, 0.66, v), v3(u, 0.98, v), v3(x, 0.98, z), 0x53632d);
      for (let j = 0; j < w; j += 0.42) {
        const p = point(x + ((u - x) * j) / w, z + ((v - z) * j) / w);
        put(p, 'shrubs', { ...p, base: 0.6, h: 0.47 + rng() * 0.05, r: 0.31 });
      }
    });
    const lawn = Tokyo.terrain.surface([{ ring: project(bed), holes: [] }], 0.985, light.grass, 'land');
    f.tree(6.88, 19.73, 1.72, { raise: 0.92, trunk: 0.28 });
    const masonry = stones.mesh(
      new T.MeshLambertMaterial({ map: stoneMap, side: T.DoubleSide, color: 0xb8b6ae }),
    );
    masonry.geometry.setAttribute('uv', new T.Float32BufferAttribute(stoneUV, 2));
    const shell = panels.mesh(
      new T.MeshLambertMaterial({ map: concrete(rng), side: T.DoubleSide, vertexColors: true }),
    );
    shell.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    finish(new T.Group().add(shell, masonry, lawn));
  }
  return { point, build };
})();
