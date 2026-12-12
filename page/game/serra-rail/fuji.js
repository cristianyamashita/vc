// An original lakeside layout. The two mainlines share a timetable but
// retain separate platforms and two independently selectable crossovers.
(() => {
  const { Batch, random, vec, color } = Serra;
  function layout() {
    const loop = (inset) => [
      [0, 114 - inset],
      [85, 114 - inset],
      [175, 114 - inset],
      [227 - inset, 86],
      [249 - inset, 5],
      [229 - inset, -76],
      [174, -110 + inset],
      [80, -110 + inset],
      [0, -110 + inset],
      [-80, -110 + inset],
      [-174, -110 + inset],
      [-222 + inset, -78],
      [-239 + inset, 0],
      [-219 + inset, 83],
      [-171, 114 - inset],
      [-82, 114 - inset],
    ];
    const l = Serra.upgrade({
      nodes: loop(0),
      extra: [loop(12)],
      models: [2, 4],
      assign: [0, 1],
      pilots: [4],
      sidings: [],
      items: [],
      density: 31,
      hills: [],
      extent: 1.5,
      biome: 0,
      fuji: true,
      streets: [
        [
          [24, 146],
          [18, 88],
          [4, 48],
          [14, 18],
          [62, 8],
          [105, 9],
          [141, -7],
          [145, -49],
          [172, -74],
        ],
      ],
      strokes: [
        [245, 0, 42, 'raise'],
        [245, 0, 42, 'raise'],
        [245, 0, 42, 'raise'],
        [245, 0, 42, 'raise'],
      ],
    });
    const initial = Serra.routes(l);
    const at = (track, x, z) => {
      let d = Infinity,
        nearest;
      initial[track].path.forEach((p, i) => {
        const ds = Math.hypot(p.x - x, p.z - z);
        if (ds < d) {
          d = ds;
          nearest = i;
        }
      });
      return (nearest / (initial[track].path.length - 1)) % 1;
    };
    for (const track of [0, 1]) {
      for (const [x, z, name] of [
        [-31, 110, 'Kawaguchiko'],
        [119, -106, 'Arakura'],
        [-122, -106, 'Ōishi'],
      ]) {
        l.stops.push({ track, name, at: at(track, x, z) });
      }
    }
    for (const [track, x, z] of [
      [0, 55, 114],
      [1, 39, -98],
    ]) {
      const link = Serra.junctions.suggest(l, initial, track, at(track, x, z), 1 - track);
      if (link) l.links.push(link);
    }
    l.structures.push({ track: 0, kind: 'climb', at: at(0, 249, 0), length: 72 });
    for (const [x, z, angle = 0] of [
      [31, 24],
      [45, 25],
      [70, 26],
      [111, 29],
      [134, 26],
      [162, -9, 1.45],
      [169, -35, 1.5],
      [-15, 59, 1.7],
      [-12, 26, 1.4],
    ])
      l.items.push({ kind: 'cottage', x, z, angle, size: 0.84 });
    return l;
  }
  function mountain(group, rng) {
    const rock = new Batch(),
      n = 128,
      drift = Array.from({ length: n }, () => rng());
    let last;
    for (let j = 0; j <= 32; j++) {
      const h = j / 32,
        row = [];
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n;
        const ridge = Math.sin(13 * a + 1.3 * h) + 0.4 * Math.sin(37 * a - 3 * h) + 0.5 * drift[i];
        const r = 13 + 142 * (1 - h) ** 1.24 + (1.2 + 3 * (1 - h)) * ridge;
        const y = -3 + 79 * h + Math.sin(7 * a) * h ** 6 * 0.76 + 0.4 * drift[i];
        row.push(vec(-186 + r * Math.cos(a), y, -230 + 0.79 * r * Math.sin(a)));
      }
      if (last)
        for (let i = 0; i < n; i++) {
          const next = (i + 1) % n;
          const limit = 0.635 + Math.cos((13 * i * Math.PI * 2) / n) * 0.079 + drift[i] * 0.075 - 0.1 * rng();
          const shade = color(h > limit ? 0xfffaff : h < 0.23 ? 0x49665e : 0x637a93).multiplyScalar(
            0.81 + 0.28 * drift[i] + rng() * 0.1
          );
          rock.quad(last[i], row[i], row[next], last[next], shade);
        }
      last = row;
    }
    for (let i = 0; i < n; i++)
      rock.quad(last[i], vec(-186, 74, -230), vec(-186, 74, -230), last[(i + 1) % n], 0xd2e2ed);
    for (let i = 0; i < 56; i++) {
      const a = (i * Math.PI) / 28;
      const x = 356 * Math.cos(a),
        z = 297 * Math.sin(a),
        h = 23 + rng() * 30;
      rock.rod(vec(x, -6, z), vec(x + 13, h, z - 3), 62 + rng() * 21, i % 2 ? 0x537677 : 0x496b69, 9, 0.1);
    }
    const m = rock.mesh();
    m.castShadow = false;
    group.add(m);
  }
  function scenery(land) {
    const group = new THREE.Group(),
      b = new Batch(),
      rng = random(3776);
    mountain(group, rng);
    const red = 0xc5331a,
      ink = 0x273438,
      cream = 0xf8e7bf;
    const sphere = new THREE.SphereGeometry(1, 9, 6);
    const rotation = new THREE.Quaternion();
    function blossom(x, z, scale) {
      const y = land.height(x, z);
      if (y < -0.8 || land.onRoad(x, z, 2) || land.clearance(x, z) < 7) return;
      const at = (a, h, c) => vec(x + scale * a, y + h * scale, z + scale * c);
      const wood = 0x513b36;
      b.rod(at(0, -0.35, 0), at(0.21, 3.6, 0), 0.29 * scale, wood, 8, 0.55);
      for (let i = 0; i < 8; i++) {
        const a = 2.4 * i,
          radius = 0.38 + i * 0.33;
        const stem = at(Math.cos(a) * radius, 5.4 - 0.2 * i + rng(), Math.sin(a) * radius);
        b.rod(at(0.19, 2 + rng() * 1.41, 0), stem, scale * 0.16, wood, 7, 0.4);
        for (let j = 0; j < 4; j++) {
          const p = stem.clone().add(vec(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(scale * 1.86));
          const shade = color([0xffc9da, 0xf496ad, 0xffe2ec, 0xeb9aa9][j]).multiplyScalar(0.89 + rng() * 0.2);
          b.add(sphere, p, vec(1.16, 0.87, 1.32).multiplyScalar(scale * (0.7 + rng() * 0.45)), rotation, shade);
        }
      }
      for (let i = 0; i < 55; i++) {
        const a = x + (rng() - 0.5) * 7 * scale,
          c = z + (rng() - 0.5) * 7 * scale;
        b.box(a, land.height(a, c) + 0.05, c, 0.13, 0.023, 0.19, 0xf8aebe, rng() * 6);
      }
    }
    for (const z of [80, -79])
      for (let x = -180; x < 186; x += 13 + rng() * 8) blossom(x, z + rng() * 7, 0.92 + rng() * 0.62);
    for (let i = 0; i < 32; i++) {
      const a = i * 0.197;
      blossom(-111 + 64 * Math.cos(a), 7 + 59 * Math.sin(a), 0.87 + rng() * 0.52);
    }
    for (const x of [-91, -62, -35, -15, 28, 66, 117]) blossom(x, 126 + rng() * 4, 1.1);
    sphere.dispose();
    // Five tiered eaves, railings, gilded finial and a vermilion lakeside gate.
    const x = -35,
      z = 25,
      ground = land.height(x, z);
    b.box(x, ground + 0.5, z, 14, 1.5, 14, 0xbebab1);
    for (let k = 0; k < 5; k++) {
      const y = ground + 1.2 + 4.5 * k,
        w = 5 - k * 0.55;
      b.box(x, y + 1.5, z, w * 1.72, 3, w * 1.72, cream);
      for (let j = -2; j <= 2; j++)
        for (const s of [-1, 1]) {
          b.box(x + j * w * 0.45, y + 1.49, z + w * 0.9 * s, 0.29, 3.25, 0.32, red);
          b.box(x + w * 0.9 * s, y + 1.49, z + j * w * 0.45, 0.32, 3.25, 0.29, red);
          if (Math.abs(j) < 2) b.box(x + j * w * 0.45 + 0.52, y + 1.68, z + w * 0.88 * s, 0.58, 1.32, 0.18, ink);
        }
      for (const s of [-1, 1]) {
        b.box(x, y + 0.45, z + w * s, 2 * w, 0.15, 0.2, red);
        b.box(x + w * s, y + 0.45, z, 0.2, 0.15, 2 * w, red);
      }
      b.box(x, y + 2.96, z, w * 2.22, 0.52, w * 2.22, red);
      for (let i = 0; i < 9; i++) {
        const wide = w + 2.25 - i * 0.38;
        b.box(x, y + 3.26 + i * 0.155, z, wide * 2, 0.21, wide * 2, ink);
      }
      for (const a of [-1, 1])
        for (const c of [-1, 1])
          b.box(x + a * (w + 1.73), y + 3.57, z + c * (w + 1.75), 1.22, 0.38, 1.14, ink, 0, a * 0.3);
    }
    b.rod(vec(x, ground + 23, z), vec(x, ground + 30, z), 0.27, 0xd09c40, 10, 0.2);
    for (let i = 0; i < 7; i++) b.box(x, ground + 24 + 0.6 * i, z, 1.13 - 0.1 * i, 0.17, 1.13 - 0.1 * i, 0xe8b653);
    for (const s of [-1, 1]) {
      b.rod(vec(-99 + s * 4, -4, 45), vec(-99 + s * 3.74, 8, 45), 0.49, red, 12);
      b.box(-99 + s * 4, 0.05, 45, 1.13, 2.65, 1.12, ink);
    }
    b.box(-99, 6.3, 45, 11.7, 0.59, 0.56, red);
    b.box(-99, 8, 45, 13, 0.8, 0.91, red);
    b.box(-99, 8.5, 45, 13.65, 0.44, 1.22, ink);
    b.box(-99, 7, 45, 1.25, 1.74, 0.61, ink);
    group.add(b.mesh());
    return group;
  }
  Serra.fuji = { layout, scenery };
})();
