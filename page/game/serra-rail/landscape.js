(() => {
  const T = THREE;
  const { Batch, vec, color, random, sign } = Serra;
  const wood = 0x653c29,
    plaster = 0xebdfca;
  const vary = (c, f) => color(c).multiplyScalar(f);
  const { turf, roomGlass: windows, grove, pine } = Serra;
  function building(kind, theme) {
    const b = new Batch(),
      w = new Batch();
    const tower = kind === 'tower',
      station = kind === 'station';
    const width = tower ? 4 : station ? 17 : 10,
      depth = tower ? 4 : station ? 5 : 7,
      h = tower ? 13 : 6.9;
    const roof = theme === Serra.themes[1] ? 0xf6faff : theme.roof;
    b.box(0, h / 2 - 1, 0, width, h + 2, depth, plaster);
    b.box(0, 0.19, 0, width + 0.24, 1, depth + 0.25, 0x887c6d);
    if (tower) {
      b.box(0, 10.94, 0, 4.55, 3.89, 4.55, wood);
      b.rod(vec(0, 13, 0), vec(0, 20, 0), 4.08, 0x384652, 4, 0.03);
      b.rod(vec(0, 19, 0), vec(0, 21, 0), 0.08, 0xca973c);
    } else {
      b.box(0, 5.21, 0, width + 0.17, 3.4, depth + 0.17, wood);
      b.box(-width * 0.26, 8.26, 0, 1.08, 3.45, 1.14, 0x904b39);
      b.box(-width * 0.26, 9.99, 0, 1.32, 0.31, 1.4, 0x653626);
      for (const s of [-1, 1]) {
        const z = s * (depth / 2 + 0.09);
        b.quad(
          vec(-width / 2, h, z),
          vec(width / 2, h, z),
          vec(0, h + width * 0.215, z),
          vec(0, h + width * 0.215, z),
          wood
        );
        b.box(width * 0.26 * s, h + width * 0.1, 0, width * 0.612, 0.33, depth + 1.93, roof, 0, -s * 0.4);
        b.box(width * 0.26 * s, h + width * 0.1 - 0.26, 0, width * 0.61, 0.23, depth + 1.86, 0x522d20, 0, -s * 0.4);
        for (let i = 0; i < 9; i++)
          b.box(
            width * 0.26 * s,
            h + width * 0.1 + 0.18,
            (i - 4) * depth * 0.137,
            width * 0.613,
            0.08,
            0.09,
            vary(roof, 0.82),
            0,
            -s * 0.4
          );
        b.box(0, 3.44, z, width + 0.24, 0.23, 0.4, wood);
        b.box(0, 3.38, z + s * 0.52, width - 0.45, 0.28, 1.45, 0x724431);
        b.box(0, 4.46, z + s * 1.13, width - 0.45, 0.16, 0.16, wood);
        for (let x = -width / 2 + 0.5; x < width / 2 - 0.28; x += 0.44)
          b.box(x, 3.96, z + s * 1.13, 0.16, 0.95, 0.14, wood);
      }
    }
    for (let face = 0; face < 4; face++) {
      const yaw = (face * Math.PI) / 2;
      const span = face % 2 ? depth : width;
      const offset = (face % 2 ? width : depth) / 2;
      const panel = (batch, x, y, z, l, a, d, c) =>
        batch.box(
          x * Math.cos(yaw) + (offset + z) * Math.sin(yaw),
          y,
          -x * Math.sin(yaw) + (offset + z) * Math.cos(yaw),
          l,
          a,
          d,
          c,
          yaw
        );
      const count = tower ? 1 : span > 12 ? 5 : span > 6 ? 3 : 1;
      for (let j = 0; j < count; j++)
        for (const y of tower ? [6, 11] : [1.97, 5.45]) {
          const x = ((j - (count - 1) / 2) * span) / count;
          if (y < 2 && x === 0 && face % 2 === 0) {
            panel(b, 0, 1.49, 0.08, 1.46, 2.98, 0.26, wood);
            panel(w, 0, 2.1, 0.23, 1.03, 0.99, 0.07);
            continue;
          }
          panel(b, x, y, 0.19, 1.5, 1.92, 0.14, 0xfff5d5);
          panel(w, x, y, 0.29, 1.26, 1.66, 0.12);
          panel(b, x, y, 0.38, 0.11, 1.7, 0.08, plaster);
          panel(b, x, y + 0.21, 0.38, 1.3, 0.1, 0.08, plaster);
          for (const s of [-1, 1]) panel(b, x + s * 0.97, y, 0.24, 0.44, 1.92, 0.08, 0x235452);
          if (!tower && y > 2) {
            panel(b, x, y - 0.82, 1.17, 1.57, 0.36, 0.44, 0x375e39);
            for (let k = -2; k <= 2; k++) panel(b, x + k * 0.28, y - 0.64, 1.28, 0.23, 0.28, 0.28, 0xe64936);
          }
        }
    }
    if (station) {
      b.box(0, -0.14, 0, 39, 1.45, 8.9, 0x9e9684);
      b.box(0, 0.59, 4, 39, 0.036, 0.16, 0xffd764);
      b.box(0, 3.61, 3.49, 20, 0.24, 2.42, 0x385352);
      for (const x of [-9, -5, 5, 9]) b.box(x, 2, 3.88, 0.18, 3, 0.18, 0x364c4c);
    }
    const object = b.mesh();
    object.add(w.mesh(windows));
    if (station) sign(object, 'SERRA', 5.2, 1.18, 0, 4.38, 4.62, 0, '#fff5cf', '#144944');
    return object;
  }

  // Worn footpaths link nearby chalets. Drape each strip over the sampled
  // ground, stopping before the ballast and water even in edited layouts.
  function paths(items, land) {
    const connected = new Set(land.network.access.map((a) => a.home));
    const homes = items.filter(
      (o) => !connected.has(o) && (o.kind === 'house' || o.kind === 'station' || o.kind === 'tower')
    );
    const strip = new Batch();
    for (const [i, home] of homes.entries()) {
      const door = (o) =>
        vec(o.x, 0, o.z).addScaledVector(
          vec(Math.sin(o.angle), 0, Math.cos(o.angle)),
          o.size * (o.kind === 'tower' ? 2 : 3.65)
        );
      const a = door(home);
      const b = homes
        .slice(i + 1)
        .map(door)
        .sort((p, q) => p.distanceTo(a) - q.distanceTo(a))[0];
      if (!b || a.distanceTo(b) > 42) continue;
      const length = a.distanceTo(b);
      const along = b.clone().sub(a).normalize();
      const side = vec(-along.z, 0, along.x);
      const handle = a.clone().lerp(b, 0.5).addScaledVector(side, 4);
      const curve = new T.QuadraticBezierCurve3(a, handle, b);
      let last;
      for (const p of curve.getPoints(Math.ceil(length))) {
        const edge = (s) => {
          const v = p.clone().addScaledVector(side, s);
          return v.setY(land.height(v.x, v.z) + 0.06);
        };
        if (land.onRoad(p.x, p.z) || land.clearance(p.x, p.z) < 3.4 || land.lake(p.x, p.z) < 1.09) {
          last = null;
          continue;
        }
        const row = [edge(-1.21), edge(-0.98), edge(0.98), edge(1.21)];
        if (last)
          for (let k = 0; k < 3; k++)
            strip.quad(last[k], row[k], row[k + 1], last[k + 1], k === 1 ? 0xc5a277 : 0xab905e);
        last = row;
      }
    }
    return strip.mesh();
  }

  function landscape(layout, id, land, lines) {
    const theme = Serra.themes[id],
      rng = random(70 + id);
    const scene = new T.Group(),
      scenery = new T.Group();
    const extent = layout.extent;
    const halfW = 270 + 190 * (extent - 1),
      halfD = 207 + 124 * (extent - 1);
    const g = new T.PlaneGeometry(halfW * 2, halfD * 2, halfW, halfD);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position,
      colors = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i),
        y = land.network.bedHeight(x, z);
      pos.setY(i, y);
      const f = 0.93 + 0.17 * Math.sin(x * 0.16) * Math.cos(z * 0.175) + rng() * 0.16;
      const c = vary(land.lake(x, z) < (id === 3 ? 1.42 : 1.02) ? 0xe5c994 : theme.ground, f);
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    // Expose rock on the steep faces of railway cuts, retaining the grass
    // and snow along the rim and the gentler slopes.
    const channel = g.attributes.color;
    for (let i = 0; i < pos.count; i++) {
      const up = g.attributes.normal.getY(i);
      if (up > 0.85) continue;
      const x = pos.getX(i),
        z = pos.getZ(i);
      if (land.clearance(x, z) > 14 || land.rawHeight(x, z) - pos.getY(i) < 0.5) continue;
      const rock = vary(theme.rock, 0.93 + 0.16 * Math.sin(pos.getY(i) * 2.7 + x * 0.3 + z * 0.14));
      const c = new T.Color().fromBufferAttribute(channel, i).lerp(rock, 1 - T.MathUtils.smoothstep(up, 0.5, 0.85));
      channel.setXYZ(i, c.r, c.g, c.b);
    }
    // Local occlusion under the foliage and the buildings even in diffuse light.
    function shade(x, z, r, strength) {
      for (let i = Math.max(0, Math.floor((x + halfW - r) / 2)); i <= Math.min(halfW, (x + halfW + r) / 2); i++)
        for (let j = Math.max(0, Math.floor((z + halfD - r) / 2)); j <= Math.min(halfD, (z + halfD + r) / 2); j++) {
          const k = i + j * (halfW + 1);
          const d = (pos.getX(k) - x) ** 2 + (pos.getZ(k) - z) ** 2;
          const v = 1 - strength * Math.max(0, 1 - d / (r * r)) ** 2;
          channel.setXYZ(k, channel.getX(k) * v, channel.getY(k) * v, channel.getZ(k) * v);
        }
    }
    const earth = new T.Mesh(g, turf);
    earth.receiveShadow = true;
    scene.add(earth);
    const water = new T.Mesh(
      new T.PlaneGeometry(2 * halfW - 8, 2 * halfD - 8),
      new T.MeshPhongMaterial({ color: theme.water, shininess: 47 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -1.4, 0);
    scene.add(water);
    const flecks = new Batch();
    for (let i = 0; i < 350; i++) {
      const x = -111 + (rng() - 0.5) * 104,
        z = 7 + (rng() - 0.5) * 96;
      if (land.lake(x, z) < 0.92) flecks.box(x, -1.379, z, 0.3 + rng() * 2, 0.012, 0.04 + rng() * 0.12, 0x7ac9ce);
    }
    // Split woodland into small patches so the orbit camera can see through nearby trees.
    const forest = new T.Group(),
      patches = new Map(),
      seeds = random(700 + id);
    // Give each candidate its own random sequence so adding a building
    // never reshuffles all the other trees on the map.
    for (let i = 0; i < 1550 * extent * extent; i++) {
      const rng = random(seeds() * 0x100000000);
      const x = (rng() - 0.5) * 397 * (i < 1550 ? 1 : extent),
        z = (rng() - 0.5) * 273 * (i < 1550 ? 1 : extent);
      if (i >= 1550 && Math.abs(x) < 198.5 && Math.abs(z) < 136.5) continue;
      if (
        rng() * 100 > layout.density ||
        land.clearance(x, z) < 11 ||
        land.onRoad(x, z, 3) ||
        land.lake(x, z) < 1.05 ||
        layout.items.some(
          (o) => (o.x - x) ** 2 + (o.z - z) ** 2 < (Math.min(10, Serra.spacing[o.kind] * 0.8) * o.size) ** 2
        )
      )
        continue;
      if (Math.abs(z) < 108 * extent && Math.abs(x) < 160 * extent && rng() > 0.34) continue;
      const y = land.height(x, z);
      shade(x, z, 5.5, 0.61);
      const key = Math.floor(x / 29) + Math.floor(z / 29) * 32;
      if (!patches.has(key)) patches.set(key, new Batch());
      const trees = patches.get(key);
      if (id === 2 && rng() < 0.7) {
        trees.rod(vec(x, y - 0.6, z), vec(x, y + 2.6, z), 2.2, theme.rock, 6, 0.5);
      } else pine(trees, x, y, z, 0.56 + rng() * 0.85, id, rng);
    }
    // Clumps of blades near the ballast break up the edge of the roadbed.
    if (id !== 1)
      for (const [index, path] of lines.entries()) {
        for (let j = 0; j < path.path.length; j++) {
          if (path.path[j].y > 0.12 || path.tunnelAt?.((path.length * j) / (path.path.length - 1))) continue;
          const p = path.path[j],
            q = path.path[(j + 1) % path.path.length];
          if (path.config && j === path.path.length - 1) continue;
          const normal = vec(p.z - q.z, 0, q.x - p.x).normalize();
          for (let k = 0; k < 11; k++) {
            const offset = (rng() > 0.52 ? 1 : -1) * (2.12 + rng() ** 2 * 5.8);
            const x = p.x + offset * normal.x + rng() * 0.34,
              z = p.z + offset * normal.z;
            const y = land.height(x, z);
            if (y < -0.92 || land.clearance(x, z) < 2.16 || land.onRoad(x, z, 0.2)) continue;
            const h = 0.125 + rng() ** 1.5 * 0.235;
            for (let n = 0; n < 7; n++) {
              const a = x + rng() * 0.29,
                b = z + rng() * 0.27;
              const tip = vec(a + (rng() - 0.5) * 0.22, y + h * (0.58 + rng() * 0.55), b + (rng() - 0.5) * 0.16);
              const c = vary(id === 2 ? 0xd99a43 : [0xb0ab55, 0x869942, 0x56742b, 0xc4c16b][n % 4], 0.53 + rng() * 0.7);
              flecks.quad(vec(a - 0.033, y - 0.065, b + 0.023), vec(a + 0.029, y - 0.065, b - 0.021), tip, tip, c);
            }
          }
        }
      }
    for (const [i, o] of layout.items.entries()) {
      // Keep planted trees in the save so they return if a road is removed.
      if (Serra.palette.nature.includes(o.kind) && land.onRoad(o.x, o.z, 0.4)) continue;
      const model = Serra.scenery(o.kind, id, i);
      shade(o.x, o.z, Math.min(10, Serra.spacing[o.kind] * 0.96) * o.size, 0.58);
      model.position.set(o.x, land.height(o.x, o.z), o.z);
      model.rotation.y = o.angle;
      model.scale.setScalar(o.size);
      model.userData.index = i;
      scenery.add(model);
    }
    const grass = flecks.mesh();
    grass.castShadow = false;
    for (const b of patches.values()) {
      const tile = grove(b, id);
      tile.geometry.computeBoundingBox();
      tile.userData.bounds = tile.geometry.boundingBox.clone().expandByScalar(8);
      forest.add(tile);
    }
    scene.add(grass, forest, scenery, paths(layout.items, land));
    // A wood base below the tabletop keeps the edge of the model readable in plan view.
    const base = new Batch();
    base.box(0, -8.6, 0, halfW * 2 + 2, 6, halfD * 2 + 2, 0x674230);
    for (let i = -50; i <= 50; i++) base.box(0, -12.3, 18 * i, 1800, 1, 17.92, vary(0x694633, 0.75 + 0.39 * rng()));
    const table = base.mesh();
    table.castShadow = false;
    scene.add(table);
    return { scene, scenery, earth, forest };
  }
  const shared = new Set([turf, windows, Serra.matte, Serra.paint, ...Serra.foliage, Serra.stones, Serra.trackSteel]);
  function dispose(group) {
    group.traverse((obj) => {
      if (obj.isInstancedMesh) obj.dispose();
      obj.geometry?.dispose();
      if (obj.material && !shared.has(obj.material)) {
        obj.material.map?.dispose();
        obj.material.dispose();
      }
    });
    group.removeFromParent();
  }
  Object.assign(Serra, { landscape, building, windows, dispose });
})();
