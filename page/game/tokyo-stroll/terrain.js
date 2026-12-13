// Local road profiles, in metres in the district's east/south coordinate system.
// Span endpoints follow the OSM water crossings used by build_tokyo.py.
// Approach lengths and rises are rounded from the Sumida PLATEAU 2025 DEM.
// The DEM drops to the river under a span, so interpolate a crown there instead.
Tokyo.terrain = (() => {
  const { T, Grid, smoothstep, bridge, bounds } = Tokyo;
  const zones = new Grid(48);
  const spans = [];
  const patches = [];
  function span(x, z, endX, endZ, rise, crown, approach, halfWidth, rail = true) {
    const length = Math.hypot(endX - x, endZ - z);
    const dx = (endX - x) / length,
      dz = (endZ - z) / length;
    const half = length / 2;
    const fade = approach * 0.84;
    const at = (u, v) => ({ x: x + dx * u - dz * v, z: z + dz * u + dx * v });
    function profile(p) {
      const v = Math.abs((p.z - z) * dx - (p.x - x) * dz);
      if (v >= halfWidth + fade) return 0;
      const u = Math.abs((p.x - x) * dx + (p.z - z) * dz - half);
      if (u >= half + approach) return 0;
      const deck = rise * (1 - smoothstep(u, half, half + approach));
      const arch = crown * (1 - smoothstep(u, 0, Math.max(half, 19)));
      return (deck + arch) * (1 - smoothstep(v, halfWidth, halfWidth + fade));
    }
    const corners = [];
    for (const u of [-approach, length + approach])
      for (const v of [-halfWidth - fade, halfWidth + fade]) corners.push(at(u, v));
    zones.add(profile, bounds(corners));
    spans.push({ at, length, halfWidth, rail });
  }
  // Sumida, north to south. Kuramaebashi has two independent levels (bridge.js).
  span(-150, -1048, -41, -964, 2.7, 0.85, 85, 3);
  span(-224, -754, -331, -829, 2.65, 1.08, 107, 11.3, false); // Azumabashi already has red parapets.
  span(-364, -554, -468, -617, 2.98, 1.12, 117, 11.4);
  span(-567, -128, -677, -185, 2.87, 1.05, 108, 10.9);
  span(-1124, 980, -1250, 955, 3.12, 1.12, 108, 15);
  // Narrower crossings of the canals, including the ones around Skytree.
  for (const [x, z, ex, ez, width] of [
    [12, -908, 20, -932, 9],
    [216, -842, 222, -858, 13],
    [446, -758, 451, -773, 5],
    [587, -714, 587, -724, 10],
    [711, -709, 711, -718, 3],
    [885, -727, 884, -737, 3],
    [1069, -732, 1078, -742, 11],
    [1271, -639, 1274, -651, 7],
    [1449, -586, 1458, -598, 7],
    [1489, -539, 1521, -529, 9],
    [1499, -428, 1521, -430, 7],
    [1514, -183, 1530, -185, 7],
    [551, -118, 559, -118, 10],
    [562, 60, 570, 60, 6],
    [565, 242, 582, 241, 13],
    [614, 869, 627, 867, 16],
    [101, 1159, 101, 1170, 6],
    [333, 1144, 335, 1170, 12],
    [548, 1130, 551, 1166, 6],
  ])
    span(x, z, ex, ez, 1.43, 0.24, 68, width);

  // The Yokoami street bottoms out below both portals. Blend back into
  // the side streets and leave the river and the expressway piers level.
  zones.add(
    (p) =>
      -bridge.dip *
      (1 - smoothstep(Math.abs(bridge.across(p)), 12, 68)) *
      (1 - smoothstep(Math.abs(bridge.along(p)), 5.5, 17)),
    bounds([bridge.point(-17, -68), bridge.point(17, -68), bridge.point(-17, 68), bridge.point(17, 68)]),
  );
  zones.add(
    (p) => {
      const u = -bridge.along(p),
        v = Math.abs(bridge.across(p));
      return (
        bridge.westRise *
        smoothstep(u, 142, 162) *
        (1 - smoothstep(u, 162, 282)) *
        (1 - smoothstep(v, 12, 100))
      );
    },
    bounds([
      bridge.point(-282, -100),
      bridge.point(-282, 100),
      bridge.point(-142, -100),
      bridge.point(-142, 100),
    ]),
  );

  function elevation(p) {
    let y = 0;
    for (const profile of zones.at(p)) {
      const h = profile(p);
      if (Math.abs(h) > Math.abs(y)) y = h;
    }
    return y;
  }
  // floor() is deliberately a kerb/platform query. Route planning must
  // still recognise asphalt even when it is above or below the datum.
  function ground(p, upper = p.upper, curb = Tokyo.floor(p)) {
    if (p.express) return p.express.y;
    const deck = upper && bridge.level(p, upper);
    if (deck) return deck;
    if (bridge.near(p)) {
      const u = bridge.along(p);
      if ((u < -3.39 && u > -5.93) || (u > 3.39 && u < 5.2)) curb = 0.159;
    }
    return elevation(p) + curb;
  }

  // Split long edges only around profiles. Adjacent faces reuse exactly the
  // same edge midpoints so there are no cracks in the ramps.
  function surface(areas, lift, material, kind) {
    const asphalt = kind === 'asphalt',
      water = kind === 'water';
    const xyz = [],
      uv = [],
      triangles = [],
      splits = new Map();
    const v = new T.Vector2();
    function vertex(x, z) {
      v.x = x;
      v.z = z;
      const i = xyz.length;
      xyz.push(x, water ? lift : lift + elevation(v), z);
      if (asphalt) uv.push(x / 2800 + 0.5, 0.5 - z / 2800);
      else uv.push(x / 3.6, z / 3.6);
      return i;
    }
    const length2 = (a, b) => (xyz[a] - xyz[b]) ** 2 + (xyz[a + 2] - xyz[b + 2]) ** 2;
    function split(a, b, d) {
      if (d < 4) return false;
      if (d > 96 * 96) return true;
      v.x = (xyz[a] + xyz[b]) / 2;
      v.z = (xyz[a + 2] + xyz[b + 2]) / 2;
      if (xyz[a + 1] === lift && xyz[b + 1] === lift && !zones.at(v).length) return false;
      return d > 17 * 17 || Math.abs(elevation(v) + lift - (xyz[a + 1] + xyz[b + 1]) / 2) > 0.007;
    }
    const pending = [];
    // Pair vertex offsets in a single numeric key. Revisit faces split
    // by their neighbours, even when they met the error limit themselves.
    const pair = (a, b) => Math.min(a, b) * 1e7 + Math.max(a, b);
    function sew(a, b, c) {
      const ab = splits.get(pair(a, b)),
        bc = splits.get(pair(b, c)),
        ca = splits.get(pair(c, a));
      if (ab) {
        sew(a, ab, c);
        sew(ab, b, c);
      } else if (bc) {
        sew(b, bc, a);
        sew(bc, c, a);
      } else if (ca) {
        sew(c, ca, b);
        sew(ca, a, b);
      } else triangles.push(a / 3, b / 3, c / 3);
    }
    function face(a, b, c) {
      const ab = length2(a, b),
        bc = length2(b, c),
        ca = length2(c, a);
      let d = ab;
      if (bc > ab && bc >= ca) {
        [a, b, c] = [b, c, a];
        d = bc;
      } else if (ca > ab && ca > bc) {
        [a, b, c] = [c, a, b];
        d = ca;
      }
      if (water || (!split(a, b, d) && !split(b, c, length2(b, c)) && !split(c, a, length2(c, a)))) {
        pending.push(a, b, c);
        return;
      }
      const key = pair(a, b);
      let mid = splits.get(key);
      if (mid === undefined) {
        mid = vertex((xyz[a] + xyz[b]) / 2, (xyz[a + 2] + xyz[b + 2]) / 2);
        splits.set(key, mid);
      }
      face(a, mid, c);
      face(mid, b, c);
    }
    const contour = (r) => r.map((p) => new T.Vector2(p.x, p.z));
    for (const { ring, holes } of areas) {
      const base = xyz.length;
      for (const r of [ring, ...holes]) for (const p of r) vertex(p.x, p.z);
      for (const [a, b, c] of T.ShapeUtils.triangulateShape(contour(ring), holes.map(contour)))
        face(base + 3 * a, base + 3 * c, base + 3 * b);
    }
    for (let i = 0; i < pending.length; i += 3) sew(pending[i], pending[i + 1], pending[i + 2]);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(triangles);
    g.computeVertexNormals();
    // A flat plane used to cover the entire district. Cull the denser
    // geometry in patches, sharing the position, normal and UV buffers.
    const group = new T.Group();
    group.userData.terrain = kind;
    const tiles = new Map();
    for (let i = 0; i < triangles.length; i += 3) {
      const a = triangles[i],
        b = triangles[i + 1],
        c = triangles[i + 2];
      const x = Math.floor(xyz[a * 3] / 360),
        z = Math.floor(xyz[a * 3 + 2] / 360);
      const id = x * 100 + z;
      if (!tiles.has(id)) tiles.set(id, []);
      tiles.get(id).push(a, b, c);
    }
    const p = new T.Vector3();
    for (const indices of tiles.values()) {
      const patch = new T.BufferGeometry(),
        box = new T.Box3();
      for (const [name, attr] of Object.entries(g.attributes)) patch.setAttribute(name, attr);
      patch.setIndex(indices);
      for (const i of indices) box.expandByPoint(p.fromBufferAttribute(g.attributes.position, i));
      patch.boundingBox = box;
      patch.boundingSphere = box.getBoundingSphere(new T.Sphere());
      const mesh = new T.Mesh(patch, material);
      mesh.receiveShadow = true;
      patches.push(mesh);
      group.add(mesh);
    }
    return group;
  }
  function update(eye, far) {
    for (const patch of patches)
      patch.visible = patch.geometry.boundingSphere.distanceToPoint(eye) < far + 16;
  }
  function asphalt(material) {
    // Cut water out of the surface instead of raising the flat river along
    // with the bridge. Put islands inside water polygons back in separately.
    const { west, north, east, south } = district;
    const ring = [
      { x: west - 50, z: north - 50 },
      { x: east + 50, z: north - 50 },
      { x: east + 50, z: south + 50 },
      { x: west - 50, z: south + 50 },
    ];
    const land = [{ ring, holes: Tokyo.water.map((w) => w.ring) }];
    for (const w of Tokyo.water) for (const ring of w.holes) land.push({ ring, holes: [] });
    return surface(land, 0, material, 'asphalt');
  }
  function near(x, z, r = 0) {
    const p = { x, z };
    if (zones.at(p).length) return true;
    if (!r) return false;
    for (let i = -r; i <= r + 48; i += 48)
      for (let j = -r; j <= r + 48; j += 48) {
        p.x = x + i;
        p.z = z + j;
        if (zones.at(p).length) return true;
      }
    return false;
  }
  function staticHeight(p, y) {
    // Blend into level roofs and overhead infrastructure.
    return y < 12 ? y + elevation(p) * (1 - smoothstep(y, 3, 12)) : y;
  }
  function conform(group) {
    group.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh) return;
      const pos = o.geometry.attributes.position;
      const p = { x: 0, z: 0 };
      for (let i = 0; i < pos.count; i++) {
        p.x = pos.getX(i);
        p.z = pos.getZ(i);
        pos.setY(i, staticHeight(p, pos.getY(i)));
      }
    });
  }
  function banks(scene, light) {
    const { Batch, vec, distance } = Tokyo;
    const walls = new Batch(),
      rails = new Batch();
    // The map cuts bridge footprints out of the water for collision.
    // Keep the water visible under the deck and cap the exposed earth
    // only at the banks, leaving an open channel between the piers.
    const rivers = spans.filter((s) => s.length > 100);
    const channel = new Batch();
    function overWater(p) {
      return rivers.some(
        ({ at, length, halfWidth }) =>
          Tokyo.segmentDistance(p, at(10, 0), at(length - 10, 0)) < halfWidth + 5 &&
          Tokyo.distance(p, at(0, 0)) > halfWidth + 2 &&
          Tokyo.distance(p, at(length, 0)) > halfWidth + 2,
      );
    }
    for (const { ring, holes } of Tokyo.water)
      for (const r of [ring, ...holes]) {
        for (let j = r.length - 1, i = 0; i < r.length; j = i++) {
          const a = r[j],
            b = r[i],
            n = Math.ceil(distance(a, b) / 2.5);
          let p = a,
            h = elevation(a);
          for (let k = 1; k <= n; k++) {
            const q = { x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n };
            const y = elevation(q);
            if (Math.max(h, y) > 0.005) {
              const open = overWater(p) && overWater(q);
              walls.quad(
                vec(p.x, open ? h - 0.86 : -0.08, p.z),
                vec(q.x, open ? y - 0.86 : -0.08, q.z),
                vec(q.x, y + 0.12, q.z),
                vec(p.x, h + 0.12, p.z),
                open ? 0x72777a : 0x868787,
              );
            }
            p = q;
            h = y;
          }
        }
      }
    for (const { at, length, halfWidth, rail } of spans) {
      if (!rail) continue;
      const count = Math.ceil(length / 2.25);
      const angle = Tokyo.bearing(at(0, 0), at(1, 0));
      const metal = length > 100 ? 0x496971 : 0x566467;
      for (const side of [-1, 1]) {
        const v = side * halfWidth;
        for (let i = 0; i <= count; i++) {
          const p = at((length * i) / count, v);
          rails.box(p.x, 0.68, p.z, 0.13, 1.12, 0.14, metal, -angle);
          if (i === count) continue;
          const q = at((length * (i + 1)) / count, v);
          for (const y of [0.22, 0.63, 1.17]) {
            const thick = y < 0.3;
            rails.box(
              (p.x + q.x) / 2,
              y,
              (p.z + q.z) / 2,
              thick ? 0.31 : 0.1,
              thick ? 0.32 : 0.08,
              length / count + 0.018,
              thick ? 0xaaa99f : metal,
              -angle,
            );
          }
        }
      }
    }
    // Abutments, pier caps and a ribbed soffit following each long span.
    for (const { at, length, halfWidth } of rivers) {
      const angle = Tokyo.bearing(at(0, 0), at(1, 0));
      const width = 2 * halfWidth;
      // Water polygons are clipped at the shore-side railing of each span.
      // Overlap their edges slightly, just below the undisturbed water plane.
      const river = (u, v) => {
        const p = at(u, v);
        return vec(p.x, 0.043, p.z);
      };
      const edge = halfWidth + 6;
      channel.quad(river(0, -edge), river(0, edge), river(length, edge), river(length, -edge), 0xffffff);
      for (const f of [0.04, 0.33, 0.67, 0.96]) {
        const p = at(length * f, 0),
          h = elevation(p) - 0.62;
        const end = f < 0.1 || f > 0.9;
        walls.box(p.x, h / 2 - 0.1, p.z, end ? width : width * 0.78, h + 0.2, 3.28, 0x918f86, -angle);
        walls.box(p.x, h - 0.36, p.z, width, 0.85, 4.56, 0xaba99c, -angle);
      }
      const n = Math.ceil(length / 4);
      for (let i = 0; i < n; i++) {
        const p = at((length * (i + 0.5)) / n, 0);
        rails.box(p.x, -0.42, p.z, width, 0.78, length / n + 0.02, 0x686969, -angle);
        rails.box(p.x, -0.84, p.z, width, 0.19, 0.23, 0x495456, -angle);
      }
    }
    // The independent Route 315 deck covers a flat collision corridor.
    // Cover its unused ground markings up to the edge of the sidewalks.
    const at = (u, v) => {
      const p = bridge.point(u, v);
      return vec(p.x, 0.166, p.z);
    };
    channel.quad(at(-141, -13), at(-141, 13), at(-23, 13), at(-23, -13), 0xffffff);
    const water = channel.mesh(light.water);
    water.castShadow = false;
    scene.add(water);
    const mesh = rails.mesh(light.snowpack.details(6));
    conform(mesh);
    scene.add(mesh, walls.mesh(light.snowpack.groundDetails));
  }
  return { elevation, ground, surface, asphalt, staticHeight, conform, near, banks, update };
})();
