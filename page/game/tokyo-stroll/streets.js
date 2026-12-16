Tokyo.streets = (scene, light) => {
  const {
    T,
    vec,
    random,
    Batch,
    PI,
    sin,
    cos,
    offset,
    along,
    distance,
    segmentDistance,
    blocked,
    floor,
    nearest,
  } = Tokyo;
  const retail = Tokyo.retail(),
    architecture = Tokyo.architecture(light),
    windows = Tokyo.windows(light),
    finish = Tokyo.streetFinish(light);
  const tileSize = 84,
    cells = new Map();
  function put(p, key, data) {
    if ((key === 'trees' || key === 'poles' || key === 'signposts') && Tokyo.promenade.near(p)) return;
    if (key === 'trees') {
      // Bound all eight leaf clusters before creating geometry, shadows
      // or a collision trunk. Use the actual tree position, not its cell key.
      const { size, raise = 0 } = data;
      const radius = 0.69 * size + Math.hypot(1.25 * size, 0.35);
      const height = (3.6 + 1.88 + 1.25 * 1.19) * size + raise;
      const top = height + Math.max(0, Tokyo.terrain.elevation(data));
      if (Tokyo.express.intersectsDeck(data, radius + 0.4, top)) return;
    }
    if (key === 'poles' && Tokyo.express.underRamp(p, 8, 4)) return;
    if (key === 'signposts' && Tokyo.express.underRamp(p, 3.5)) return;
    const i = Math.floor(p.x / tileSize),
      j = Math.floor(p.z / tileSize),
      id = i * 1000 + j;
    if (!cells.has(id))
      cells.set(id, {
        x: (i + 0.5) * tileSize,
        z: (j + 0.5) * tileSize,
        houses: [],
        stores: [],
        trees: [],
        shrubs: [],
        edges: [],
        poles: [],
        fixtures: [],
        junctions: [],
        signposts: [],
      });
    const cell = cells.get(id);
    cell[key].push(data);
    // A neighbourhood can finish downloading after the first street pass.
    if (cell.detail) {
      release(cell.detail);
      cell.detail = null;
    }
    if (key === 'poles') light.lamps.pole(data);
    return true;
  }
  const fixtures = Tokyo.fixtures(put, architecture);
  Tokyo.lots = [...Tokyo.ryogoku.parking, ...Tokyo.doaiSite.parking, ...fixtures.lots];
  Tokyo.bicycleStands = fixtures.bicycles;
  for (const h of Tokyo.houses)
    if (!h.model || ['station', 'solamachi'].includes(h.model)) put(h, 'houses', h);
  for (const s of Tokyo.stores) if (s.front && !s.model) put(s.front, 'stores', s);
  function ground(areas, y, material, curbs = false) {
    if (curbs) {
      for (const { ring, holes } of areas)
        for (const r of [ring, ...holes]) {
          for (let j = r.length - 1, i = 0; i < r.length; j = i++) {
            const a = r[j],
              c = r[i],
              len = distance(a, c);
            if (len > 0.06) put(a, 'edges', { a, c, len, angle: Tokyo.bearing(a, c) });
          }
        }
    }
    scene.add(Tokyo.terrain.surface(areas, y, material, material === light.water ? 'water' : 'land'));
  }
  ground(Tokyo.blocks, 0.125, light.concrete, true);
  ground(Tokyo.sidewalks, 0.138, light.pavement);
  ground(Tokyo.parks, 0.146, light.grass);
  ground(Tokyo.water, 0.045, light.water);
  Tokyo.terrain.banks(scene, light);

  // A collection of small leaf clusters, with gaps between them for sunlight.
  const leaves = document.createElement('canvas');
  leaves.width = leaves.height = 384;
  const ctx = leaves.getContext('2d'),
    rng = random(53);
  for (let k = 0; k < 94; k++) {
    const d = Math.sqrt(rng()) * 150,
      a = rng() * PI * 2;
    const x = 192 + d * cos(a),
      y = 192 + d * sin(a);
    ctx.strokeStyle = '#393d1f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(192, 192);
    ctx.lineTo(x, y);
    ctx.stroke();
    for (let i = 0; i < 63; i++) {
      const r = rng() * 39,
        t = rng() * PI * 2;
      const l = 50 + rng() * 124;
      ctx.fillStyle = 'rgb(' + [l * 0.71, l, l * 0.4].join(',') + ')';
      ctx.beginPath();
      ctx.ellipse(x + r * cos(t), y + r * sin(t), 3 + rng() * 5, 2.3 + rng() * 2, t, 0, 2 * PI);
      ctx.fill();
    }
  }
  const leafTexture = new T.CanvasTexture(leaves);
  leafTexture.colorSpace = T.SRGBColorSpace;
  const leafMat = new T.MeshLambertMaterial({
    map: leafTexture,
    vertexColors: true,
    alphaTest: 0.43,
    side: T.DoubleSide,
    alphaToCoverage: true,
  });
  leafMat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, light.uniforms);
    s.fragmentShader =
      'uniform float snow,rain;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float frost=smoothstep(.09,.46,diffuseColor.g+vMapUv.y*.23);
        diffuseColor.rgb=mix(diffuseColor.rgb*(1.-rain*.25),vec3(.78,.88,.96),snow*frost*.82);
      `,
      );
  };
  function tree(b, foliage, p, size, r) {
    const h = size * 3.6 + (p.raise || 0);
    Tokyo.obstacle(p, 0.144 * size);
    b.rod(vec(p.x, 0.11, p.z), vec(p.x, h, p.z), size * (p.trunk || 0.144), p.bark || 0x5b5141, 7, 0.43);
    for (let j = 0; j < 8; j++) {
      const a = j * 2.3999,
        dx = sin(a),
        dz = cos(a),
        span = (0.76 + r() * 0.49) * size;
      const s = j < 5 ? 0.69 : 0.43;
      const q = { x: p.x + s * size * dx, z: p.z + s * size * dz };
      const y = h + size * (j < 5 ? r() * 0.85 : 1.3 + r() * 0.58);
      b.rod(vec(p.x, h * 0.61, p.z), vec(q.x, y, q.z), 0.054 * size, 0x655844, 5, 0.26);
      const tint = j < 4 ? 0xb3c494 : j < 6 ? 0xe0ebaf : 0xf7faca;
      for (let i = 0; i < 2; i++) {
        const x = i ? dx : dz,
          z = i ? dz : -dx;
        const at = (u, v) =>
          vec(q.x + x * u * span + z * v * 0.35, y + v * span * 1.19, q.z + z * u * span - x * v * 0.35);
        foliage.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), tint);
      }
    }
  }
  for (const park of Tokyo.parks) {
    const { left, right, top, bottom, ring } = park;
    for (let x = left; x < right; x += 6.5)
      for (let z = top; z < bottom; z += 6.5) {
        const p = { x: x + rng() * 6, z: z + rng() * 6 };
        if (
          (p.x > 1282 && p.x < 1426 && p.z > 344 && p.z < 538) ||
          (p.x > 1212 && p.x < 1301 && p.z > 472 && p.z < 527) ||
          (p.x > 1206 && p.x < 1267 && p.z > 390 && p.z < 430)
        )
          continue;
        if (Tokyo.bridge.riverfront(p)) continue;
        if (p.x > 1160 && p.x < 1212 && p.z > 336 && p.z < 365) continue;
        if (p.x > 781 && p.x < 814 && p.z < -701 && p.z > -749) continue;
        if (p.x > -515 && p.x < -436 && Math.abs(p.z - 423 + (p.x + 442) * 0.073) < 7) continue;
        if (rng() < 0.57 && Tokyo.inside(p, ring) && !blocked(p) && floor(p)) {
          const size = 1.16 + rng() * 0.66;
          if (!Tokyo.kokugikan.onTerrace(p)) put(p, 'trees', { ...p, size });
        }
      }
  }

  // Street furniture is kept on the outside of the actual kerb, including
  // on divided main roads. Wires follow the road, with a shallow catenary.
  const posts = new Tokyo.Grid(5);
  const tracks = new Tokyo.Grid(24);
  for (const line of Tokyo.rails) for (const seg of line.segs) tracks.add(seg, Tokyo.bounds([seg.a, seg.b]), 5);
  const underTracks = (p) => tracks.at(p).some(({ a, b }) => segmentDistance(p, a, b) < 4.2);
  function reserved(p) {
    // Keep bridges, canal railings and landmark approaches clear.
    return (
      underTracks(p) ||
      Tokyo.doaiSite.driveway(p) ||
      Tokyo.bridge.near(p) ||
      Tokyo.bridge.riverfront(p) ||
      (p.x > 1144 && p.x < 1172 && p.z > 335 && p.z < 362) ||
      (p.x > -692 && p.x < -658 && p.z > 204 && p.z < 252) ||
      (p.x > -390 && p.x < -380 && p.z > 891 && p.z < 905) ||
      (p.x > 235 && p.x < 266 && p.z > 26 && p.z < 44) ||
      (p.x > -886 && p.x < -690 && p.z > 794 && p.z < 829) ||
      (p.x < -215 && p.x > -352 && Math.abs(p.z + 748 - (p.x + 215) * 0.7) < 16) ||
      (p.x > 660 && p.x < 959 && Math.abs(p.z + 710 + (p.x - 808) * 0.111) < 12) ||
      (p.x < -870 && p.x > -913 && p.z > 658 && p.z < 719) ||
      (p.x > 874 && p.x < 889 && p.z > 228 && p.z < 272)
    );
  }
  function kerb(path, s, side) {
    // The road graph gives nominal lane widths. Divided roads and flared
    // junctions can put the real pavement several metres farther out.
    for (const extra of [0.36, 0.95, 1.7, 2.6, 3.6]) {
      const p = along(path, s, side * (path.w / 2 + extra));
      if (!floor(p)) continue;
      if (reserved(p) || !Tokyo.walkable(p, 0.24) || posts.at(p).some((q) => distance(q, p) < 5)) break;
      return { ...p, side };
    }
  }
  for (const path of Tokyo.routes) {
    if (path.length < 12) continue;
    const main = path.w >= 7;
    // Opposite rows are staggered. Local streets share one row with
    // utility wires, and only an occasional narrow alley stays unlit.
    if (path.w < 5 && Math.abs(Math.round(path.points[0].x * 10)) % 23 === 0) continue;
    const spacing = main ? 24 : path.w < 5 ? 44 : 36;
    for (const side of main ? [-1, 1] : [-1]) {
      let previous;
      const start = main ? (side < 0 ? 6 : 18) : Math.min(14, path.length / 2);
      for (let s = start; s < path.length; s += spacing) {
        const p =
          kerb(path, s, side) ||
          (!main && kerb(path, s, -side)) ||
          (s + 5 < path.length && kerb(path, s + 5, side)) ||
          kerb(path, s - 5, side);
        if (!p) continue;
        const boulevard = Tokyo.street(p)?.name === 'タワービュー通り';
        const wired =
          !main &&
          previous?.side === p.side &&
          ![0.25, 0.5, 0.75].some((t) =>
            underTracks({ x: Tokyo.lerp(previous.x, p.x, t), z: Tokyo.lerp(previous.z, p.z, t) }),
          );
        const item = { ...p, previous: wired ? previous : null, boulevard, main: boulevard || main };
        if (!put(p, 'poles', item)) continue;
        previous = p;
        posts.add(p, { left: p.x, top: p.z, right: p.x, bottom: p.z }, 5);
        if (main && !boulevard && s + spacing / 2 < path.length) {
          const tree = kerb(path, s + spacing / 2, side);
          if (!tree) continue;
          put(tree, 'trees', { ...tree, size: 0.89 + rng() * 0.28 });
          posts.add(tree, { left: tree.x, top: tree.z, right: tree.x, bottom: tree.z }, 5);
        }
      }
    }
  }
  put({ x: 869.98, z: 256.1 }, 'poles', {
    x: 869.98,
    z: 256.1,
    angle: -0.072,
    side: -1,
    main: true,
    boulevard: true,
  });
  const corner = { x: 882.5, z: 260.65, angle: -0.072, side: 1, main: true, boulevard: true };
  put(corner, 'poles', corner);
  // Planters on the forecourt, clear of the tactile strip and parking exits.
  for (const z of [258.2, 262.4]) {
    const p = { x: 885.3 + (z - 258.2) * 0.07, z };
    put(p, 'trees', { ...p, size: 0.72, planter: true });
  }
  const { StreetBatch, paint: marks } = Tokyo.streetBatches(finish.detail);
  const cream = 0xf3f1df,
    signal = 0xefaf53;
  const signals = (Tokyo.signals = Tokyo.intersections(marks, put));
  for (const cell of cells.values()) {
    for (const junction of cell.junctions) {
      const { foot, axis, dir, primary } = junction;
      // Reuse the traffic signal mast at wide crossings with no room for
      // a standalone pole on the approach.
      if (
        primary &&
        !posts.at(foot).some((p) => distance(p, foot) < 5) &&
        !reserved(foot) &&
        !Tokyo.express.underRamp(foot, 8, 4)
      ) {
        junction.lamp = { ...foot, angle: axis, side: dir, main: true, signal: true };
        light.lamps.pole(junction.lamp);
      }
      posts.add(foot, { left: foot.x, right: foot.x, top: foot.z, bottom: foot.z }, 2);
    }
  }
  // A low railway deck leaves no clearance for a full-height pole.
  // Mount lights on the underside, once across each group of tracks.
  const ceilingLights = new Tokyo.Grid(12);
  for (const line of Tokyo.rails) {
    for (let s = 1; s < line.length; s += 3) {
      const p = along(line, s);
      const { road, d } = nearest(p);
      if (d > -1.25 || floor(p) || blocked(p) || Math.abs(sin(road.angle - p.angle)) < 0.5) continue;
      if (ceilingLights.at(p).some((q) => distance(q, p) < 9)) continue;
      put(p, 'poles', { ...p, main: road.w >= 7, ceiling: true });
      ceilingLights.add(p, { left: p.x, right: p.x, top: p.z, bottom: p.z }, 9);
    }
  }
  // Leave the starting sidewalk clear for the tower viewpoint.
  posts.add({ x: 880.3, z: 265 }, { left: 880.3, right: 880.3, top: 265, bottom: 265 }, 2);
  const signposts = Tokyo.signposts(marks, put, posts, signals.crossings);
  for (const road of Tokyo.routes) {
    if (road.w < 5) continue;
    for (const seg of road.segs) {
      const { a, angle, w, len, one } = seg;
      if (w >= 7 && len > 7) {
        for (let s = 4; s < len - 1; s += 7) {
          const p = offset(a, angle, s);
          if (Tokyo.bridge.near(p) && w === 8.5) continue;
          if (w === 8 && Math.abs(Tokyo.bridge.along(p)) < 3 && Math.abs(Tokyo.bridge.across(p)) < 86) continue;
          marks.box(p.x, 0.012, p.z, 0.12, 0.012, Math.min(3, len - s), one ? cream : signal, -angle);
        }
      }
    }
  }
  const markings = marks.finish(scene);
  function post(b, bulbs, signs, p) {
    const { x, z, angle, side, previous, main } = p;
    if (p.ceiling) {
      const y = 5.58 - Tokyo.terrain.elevation(p);
      b.box(x, y - 0.04, z, 0.49, 0.12, 1.46, 0x4a5057, -angle);
      bulbs.box(x, y - 0.13, z, 0.38, 0.06, 1.34, 0xfff3ce, -angle);
      return;
    }
    Tokyo.obstacle(p, 0.11);
    const metal = p.boulevard ? 0x574238 : 0x626971,
      top = main ? 6.25 : 7.6;
    if (!p.signal) {
      b.rod(vec(x, 0.12, z), vec(x, top, z), 0.099, metal, 9, 0.67);
      b.box(x, 0.42, z, 0.227, 0.63, 0.227, 0x343b3d, -angle);
    } else b.rod(vec(x, 5.8, z), vec(x, top, z), 0.074, metal, 7);
    const at = (u, h, s = 0) => {
      const q = offset(p, angle, s, u);
      return vec(q.x, h, q.z);
    };
    if (p.boulevard) {
      b.box(x, 6.12, z, 0.46, 0.79, 0.46, metal, -angle);
      b.box(x, 6.58, z, 0.56, 0.15, 0.56, metal, -angle);
      bulbs.box(x, 6.16, z, 0.48, 0.59, 0.48, 0xffe6b7, -angle);
      const q = offset(p, angle, 0, -side * 0.67);
      b.box(q.x, 4.75, q.z, 1.42, 0.54, 0.125, metal, -angle);
      for (const s of [-1, 1])
        architecture.sign(
          signs,
          architecture.roadSigns[
            Tokyo.street(p)?.id ?? district.streetNames.findIndex(([name]) => name === 'タワービュー通り')
          ],
          offset(q, angle, s * 0.069),
          4.75,
          angle + (s < 0 ? PI : 0),
          1.38,
          0.49,
        );
    } else if (main) {
      b.rod(at(0, 5.63), at(-side * 1.37, 6.26), 0.044, metal, 6);
      b.rod(at(0, 6.21), at(-side * 1.82, 6.27), 0.053, metal, 6);
      const q = at(-side * 1.61, 6.2);
      b.box(q.x, 6.22, q.z, 0.85, 0.15, 0.31, 0x3b4655, -angle);
      bulbs.box(q.x, 6.13, q.z, 0.83, 0.044, 0.285, 0xffe7ab, -angle);
      if (side > 0 && !p.signal) {
        const street = Tokyo.street(p);
        if (street && Math.abs(cos(angle - Tokyo.bearing(street.a, street.b))) > 0.9) {
          const id = architecture.roadSigns[street.id];
          const s = offset(p, angle, 0, -side * 0.72);
          b.box(s.x, 4.9, s.z, 1.47, 0.52, 0.11, 0x354455, -angle);
          for (const side of [-1, 1])
            architecture.sign(
              signs,
              id,
              offset(s, angle, side * 0.061),
              4.9,
              angle + (side < 0 ? PI : 0),
              1.44,
              0.505,
            );
        }
      }
    } else {
      const q = at(-side * 0.83, 4.67);
      b.rod(at(0, 4.53), at(-side * 0.72, 4.78), 0.043, metal, 6);
      b.box(q.x, 4.77, q.z, 0.43, 0.13, 0.7, 0x57606a, -angle);
      bulbs.box(q.x, 4.67, q.z, 0.38, 0.078, 0.64, 0xfffae8, -angle);
      b.box(x, 7.14, z, 1.72, 0.108, 0.12, metal, -angle);
      b.box(x, 6.43, z, 0.45, 0.61, 0.43, 0x999993, -angle);
      for (let s = -1; s <= 1; s++) b.box(at(s * 0.65, 0).x, 7.32, at(s * 0.65, 0).z, 0.084, 0.33, 0.1, 0x31353a);
    }
    if (previous && distance(p, previous) < 53 && !main) {
      for (const u of [-0.47, 0, 0.48]) {
        const last = offset(previous, previous.angle, 0, u);
        const a = vec(last.x, top - 0.16, last.z),
          end = at(u, top - 0.16);
        let v = a;
        for (let j = 1; j <= 6; j++) {
          const next = a.clone().lerp(end, j / 6);
          next.y -= sin((j / 6) * PI) * (0.46 + u * 0.29);
          b.rod(v, next, 0.014, 0x242838, 4);
          v = next;
        }
      }
    }
  }
  function details(cell) {
    const group = new T.Group(),
      b = new StreetBatch(),
      signs = new Batch(),
      art = new Batch(),
      bulbs = new Batch(),
      contacts = new Batch(),
      panes = new Batch(),
      pools = new Batch(),
      foliage = new Batch();
    const rand = random(Math.round(cell.x * 195 + cell.z));
    for (const { a, c, len, angle } of cell.edges) {
      const x = (a.x + c.x) / 2,
        z = (a.z + c.z) / 2;
      b.box(x, 0.075, z, 0.155, 0.15, len + 0.012, 0xaba9a1, -angle);
      if (len < 4.2) continue;
      const point = { x, z };
      const { road, d } = nearest(point);
      if (!road || d > 1.2 || road.w < 5) continue;
      // Expansion joints and square storm drains along the kerb.
      if (len > 7) {
        const joints = Math.ceil(len / 1.5);
        for (let i = 1; i < joints; i++) {
          const p = offset(point, angle, len * (i / joints - 0.5));
          b.box(p.x, 0.088, p.z, 0.159, 0.13, 0.013, 0x646568, -angle);
        }
        const drain = offset(point, angle, -len * 0.32, -0.28);
        if (!floor(drain)) {
          b.box(drain.x, 0.021, drain.z, 0.4, 0.023, 0.64, 0x42454a, -angle);
          for (let i = -5; i <= 5; i++) {
            const q = offset(drain, angle, i * 0.052);
            b.box(q.x, 0.035, q.z, 0.347, 0.012, 0.028, 0x151e23, -angle);
          }
        }
      }
      const line = offset(point, angle, 0, -0.32);
      b.box(line.x, 0.011, line.z, 0.106, 0.012, len - 0.08, cream, -angle);
      if ((road.w >= 7 || road.w === 5.6) && len > 6) {
        const guide = offset(point, angle, 0, 0.76);
        b.box(guide.x, 0.142, guide.z, 0.29, 0.026, len - 0.09, 0xd7ae45, -angle);
        for (const k of [-0.09, 0, 0.09]) {
          const rib = offset(guide, angle, 0, k);
          b.box(rib.x, 0.16, rib.z, 0.027, 0.012, len - 0.09, 0xf5cc57, -angle);
        }
      }
    }
    for (const prop of cell.fixtures) {
      fixtures.build(b, signs, prop);
      finish.contact(contacts, prop, 0.47, 0.51, 0.67, prop.angle);
    }
    for (const house of cell.houses) architecture.detail(b, signs, house);
    const shopSigns = architecture.shopSigns(cell.stores);
    for (const shop of cell.stores) {
      architecture.storefront(b, shopSigns, shop, retail.decorate(b, art, shop));
      windows.windowPane(panes, pools, shop);
    }
    for (const p of cell.trees) {
      finish.contact(contacts, p, 2.32 * p.size, 2.32 * p.size, 0.25);
      finish.contact(
        contacts,
        p,
        p.planter ? 1.2 : 0.61,
        p.planter ? 1.2 : 0.61,
        0.82,
        -0.07,
        p.planter ? 0.83 : 0,
      );
      if (p.planter) {
        Tokyo.obstacle(p, 0.69);
        b.box(p.x, 0.34, p.z, 1.28, 0.44, 1.28, 0x998f80, 0.07);
        b.box(p.x, 0.55, p.z, 1.39, 0.13, 1.39, 0xcfc8b7, 0.07);
        b.box(p.x, 0.62, p.z, 1.2, 0.028, 1.2, 0x574433, 0.07);
        for (let i = 0; i < 18; i++) {
          const a = (i * PI) / 9;
          const x = p.x + sin(a) * 0.52,
            z = p.z + cos(a) * 0.52;
          b.rod(vec(x, 0.6, z), vec(x, 0.78 + 0.145 * rand(), z), 0.157, i % 3 ? 0x5f8235 : 0x889f4b, 5, 0.64);
        }
      }
      tree(b, foliage, p, p.size, rand);
    }
    for (const { x, z, h, base, r, rooftop } of cell.shrubs) {
      // Overlap the leaf clusters, keeping the centre dark and the tips bright.
      const clusters = rooftop ? 10 : 24;
      for (let j = 0; j < clusters; j++) {
        const a = j * 2.4,
          dx = sin(a),
          dz = cos(a);
        const y = base + h * (0.46 + 0.401 * rand());
        const width = r * (0.61 + 0.37 * rand()),
          height = Math.min(h * 0.35, r * 1.12);
        const at = (u, v) =>
          vec(x + dx * r * 0.43 + dz * u * width, y + v * height, z + dz * r * 0.43 - dx * u * width);
        foliage.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), j % 2 ? 0xd4ed91 : 0x88ad81);
      }
      if (!rooftop) finish.contact(contacts, { x, z }, r * 1.38, r * 1.38, 0.41);
    }
    for (const p of cell.poles) {
      post(b, bulbs, signs, p);
      if (!p.ceiling) finish.contact(contacts, p, 0.58, 0.57, 0.78);
    }
    signposts(group, b, cell.signposts);
    finish.finish(group, contacts);
    windows.finish(group, panes, pools);
    if (cell.junctions.length) {
      const lamps = signals.materials.map(() => new Batch());
      for (const junction of cell.junctions) {
        signals.render(b, lamps, junction);
        if (junction.lamp) post(b, bulbs, signs, junction.lamp);
      }
      lamps.forEach((l, i) => {
        if (!l.vertices.length) return;
        const mesh = l.mesh(signals.materials[i]);
        mesh.castShadow = false;
        group.add(mesh);
      });
    }
    b.finish(group);
    if (art.vertices.length) group.add(retail.mesh(art));
    if (signs.vertices.length) group.add(architecture.signage(signs));
    if (shopSigns) group.add(architecture.signage(shopSigns));
    if (bulbs.vertices.length) group.add(bulbs.mesh(light.light));
    if (foliage.vertices.length) {
      const mesh = foliage.mesh(leafMat),
        uv = [];
      mesh.name = 'Street foliage';
      for (let i = 0; i < foliage.vertices.length; i += 12) uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      mesh.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      const n = mesh.geometry.attributes.normal;
      for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.64, 0.77, n.getZ(i) * 0.64);
      group.add(mesh);
    }
    return group;
  }
  Tokyo.landmarks(scene, architecture, light);
  const facades = Tokyo.facades(scene, light, windows, put, architecture);
  // Window meshes and street details have separate draw distances. Keep the
  // last ring of streamed cells cached so reversing does not rebuild them.
  function release(object) {
    scene.remove(object);
    object.traverse((o) => {
      // Instanced boxes own their transform and tint buffers, but share the cube.
      if (o.isInstancedMesh) o.dispose();
      else o.geometry?.dispose();
    });
  }
  const shellRadius = 605,
    detailRadius = 186,
    stride = 9;
  const ahead = [];
  let last;
  function build(cell, kind) {
    const mesh = kind === 'shell' ? architecture.meshes(cell.houses) : details(cell);
    cell[kind] = mesh;
    Tokyo.terrain.conform(mesh);
    scene.add(mesh);
    return mesh;
  }
  // One inexpensive draw call for the distant skyline above street level.
  // Pack the outer cells only, so no proxy can intersect a detailed building.
  let skyline;
  function horizon(airborne) {
    if (!airborne) {
      if (skyline) skyline.visible = false;
      return;
    }
    if (!skyline) {
      skyline = new T.InstancedMesh(
        new T.BoxGeometry(),
        new T.MeshLambertMaterial({ color: 0xaba9a4 }),
        Tokyo.houses.length,
      );
      const transform = new T.Matrix4();
      for (const cell of cells.values()) {
        if (!cell.houses.length) continue;
        cell.distant = new Float32Array(cell.houses.length * 16);
        cell.houses.forEach(({ x, z, h, left, right, top, bottom }, i) => {
          transform.makeScale((right - left) * 0.84, h, (bottom - top) * 0.84);
          transform.setPosition(x, h / 2, z).toArray(cell.distant, i * 16);
        });
      }
      skyline.frustumCulled = false;
      scene.add(skyline);
    }
    let index = 0;
    for (const cell of cells.values()) {
      if (!cell.distant || cell.shell?.visible) continue;
      skyline.instanceMatrix.array.set(cell.distant, index);
      index += cell.distant.length;
    }
    skyline.count = index / 16;
    skyline.instanceMatrix.needsUpdate = true;
    skyline.visible = true;
  }
  function stream(p) {
    const airborne = p.active && p.y > 16;
    const moved = last && airborne === last.airborne ? distance(last, p) : Infinity;
    if (!facades.regions.dirty && moved < stride) {
      // Prepare one incoming cell per frame instead of building the entire
      // next row at the boundary. Leave it invisible until its normal range.
      if (ahead.length) {
        const { cell, kind } = ahead.pop();
        build(cell, kind).visible = false;
      }
      return;
    }
    ahead.length = 0;
    const predict = moved >= stride && moved < 2 * stride;
    const next = predict && offset(p, Tokyo.bearing(last, p), 1.5 * stride);
    last = { x: p.x, z: p.z, airborne };
    markings(p);
    facades.main(p);
    facades.regions.update(p);
    for (const cell of cells.values()) {
      const d = distance(cell, p);
      if (cell.houses.length && !cell.shell) {
        if (d < shellRadius) build(cell, 'shell');
        else if (next && distance(cell, next) < shellRadius) {
          ahead.push({ cell, kind: 'shell', gap: d - shellRadius });
        }
      }
      if (cell.shell) {
        cell.shell.visible = d < shellRadius;
        cell.shell.castShadow = d < 195;
        if (d > 738) {
          release(cell.shell);
          cell.shell = null;
        }
      }
      if (!cell.detail) {
        if (d < detailRadius) build(cell, 'detail');
        else if (next && distance(cell, next) < detailRadius) {
          ahead.push({ cell, kind: 'detail', gap: d - detailRadius });
        }
      }
      if (cell.detail) {
        cell.detail.visible = d < detailRadius;
        if (d > 264) {
          release(cell.detail);
          cell.detail = null;
        }
      }
    }
    horizon(airborne);
    ahead.sort((a, b) => b.gap - a.gap);
  }
  stream.prepare = facades.regions.prepare;
  return stream;
};
