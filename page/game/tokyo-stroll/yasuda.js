// Former Yasuda Garden. Local +z follows Kokugikan-dori towards the arena.
// Trace the outer edges of the park parcels, keeping the two corner paths
// and the Japanese Sword Museum forecourt in the northwest open.
Tokyo.yasuda = (() => {
  const { T, Batch, sin, cos, distance } = Tokyo;
  const origin = { x: -738, z: 510 };
  const point = (x, z) => ({
    x: origin.x + x * cos(0.4) - z * sin(0.4),
    z: origin.z + x * sin(0.4) + z * cos(0.4),
  });
  const walls = [
    [
      [-55.9, -19.45],
      [-56.27, 69.4],
    ],
    [
      [-52.35, 73.45],
      [-45.45, 73.35],
      [-45.18, 61.65],
      [37.43, 62.8],
      [35.78, -27.3],
      [57.74, -27.7],
      [57.75, -64.1],
    ],
    [
      [53.95, -67.76],
      [-10.18, -66.41],
    ],
  ].map((line) => line.map(([x, z]) => point(x, z)));
  const height = 2.54;
  // Register the same wall before parking bays, trees and pedestrian spawns.
  const sections = [];
  for (const line of walls) {
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1],
        b = line[i],
        width = distance(a, b);
      const yaw = Math.atan2(a.z - b.z, b.x - a.x);
      const edge = (p, d) => ({ x: p.x + d * sin(yaw), z: p.z + d * cos(yaw) });
      Tokyo.footprint([edge(a, -0.21), edge(b, -0.21), edge(b, 0.21), edge(a, 0.21)], height);
      sections.push({ a, width, yaw });
    }
  }

  // One repeating strip for both faces. Draw the grain and masonry once
  // instead of adding thousands of individual boards to the scene.
  function timber(rng) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const c = canvas.getContext('2d');
    c.fillStyle = '#131418';
    c.fillRect(0, 0, 1024, 512);
    for (let x = 0; x < 1024; x += 32) {
      const tone = 35 + Math.floor(rng() * 16);
      c.fillStyle = 'rgb(' + [tone, tone + 2, tone + 6].join(',') + ')';
      c.fillRect(x + 1, 0, 30, 368);
      c.fillStyle = '#ffffff24';
      c.fillRect(x + 1, 0, 1.5, 368);
      for (let j = 0; j < 72; j++) {
        const u = x + 3 + rng() * 26,
          v = rng() * 370;
        c.strokeStyle = j % 3 ? '#100c0f32' : '#c1af920e';
        c.beginPath();
        c.moveTo(u, v);
        c.quadraticCurveTo(u + 4 * rng() - 2, v + 47, u, v + 40 + rng() * 136);
        c.stroke();
      }
      for (const y of [18, 340]) {
        c.fillStyle = '#151417';
        c.fillRect(x + 14, y, 3, 4);
        c.fillStyle = '#827b70';
        c.fillRect(x + 14, y, 3, 1);
      }
    }
    const shade = c.createLinearGradient(0, 0, 0, 368);
    shade.addColorStop(0, '#080709bb');
    shade.addColorStop(0.19, '#110d0700');
    shade.addColorStop(0.83, '#110d0700');
    shade.addColorStop(1, '#0e0c0999');
    c.fillStyle = shade;
    c.fillRect(0, 0, 1024, 368);
    // Stagger the blocks and share a jagged bedding joint between rows.
    const seam = Array.from({ length: 16 }, () => 421 + rng() * 35);
    const yAt = (i) => seam[(i + 16) % 16];
    c.fillStyle = '#252427';
    c.fillRect(0, 368, 1024, 144);
    c.lineJoin = 'round';
    for (const top of [false, true]) {
      for (let i = top ? 0 : -1; i < 16; i += 2) {
        const x = i * 64,
          y = top ? 366 : 518,
          dir = top ? 1 : -1;
        const l = x + 12 + rng() * 17,
          r = x + 99 + rng() * 18;
        c.beginPath();
        c.moveTo(l, y);
        c.lineTo(r, y);
        c.lineTo(x + 127, y + dir * 28);
        c.lineTo(x + 128, yAt(i + 2));
        c.lineTo(x + 64, yAt(i + 1));
        c.lineTo(x, yAt(i));
        c.lineTo(x + 1, y + dir * 28);
        c.closePath();
        const v = 70 + rng() * 40;
        c.fillStyle = 'rgb(' + [v + 4, v + 2, v + 3].join(',') + ')';
        c.fill();
        c.lineWidth = 9;
        c.strokeStyle = '#c2bca531';
        c.stroke();
        c.lineWidth = 3;
        c.strokeStyle = '#201f1e';
        c.stroke();
      }
    }
    const pixels = c.getImageData(0, 368, 1024, 144);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const grain = (rng() - 0.5) * 38;
      for (let j = 0; j < 3; j++) pixels.data[i + j] += grain;
    }
    c.putImageData(pixels, 0, 368);
    const map = new T.CanvasTexture(canvas);
    map.wrapS = T.RepeatWrapping;
    map.anisotropy = 8;
    map.colorSpace = T.SRGBColorSpace;
    return map;
  }

  function build(kit) {
    const { site, light } = kit;
    const { side, solid, finish, rng } = site(
      'Former Yasuda Garden',
      origin.x,
      origin.z,
      390,
      light.snowpack.details(height + 0.1),
    );
    const face = new Batch(),
      uv = [];
    const black = 0x262529;
    for (const { a, width, yaw } of sections) {
      const f = side(a.x, a.z, yaw);
      const n = Math.max(1, Math.round(width / 2.9));
      const step = width / n;
      const mid = width / 2;
      f.box(mid, 1.03, 0, width, 1.9, 0.32, black);
      for (const s of [-1, 1]) {
        const at = (x, y, d) => f.v3(x, y, s * d);
        const surface = (low, high, base, top, v0, v1) => {
          const l = s === 1 ? 0 : width,
            r = width - l;
          face.quad(at(l, low, base), at(r, low, base), at(r, high, top), at(l, high, top), 0xffffff);
          const repeat = width / 3.8;
          uv.push(0, v0, repeat, v0, repeat, v1, 0, v1);
        };
        surface(0.1, 0.64, 0.223, 0.185, 0, 0.28);
        surface(0.65, 1.99, 0.166, 0.166, 0.285, 1);
      }
      f.box(mid, 0.645, 0, width, 0.045, 0.392, 0x1b1a1a);
      f.box(mid, 1.975, 0, width, 0.075, 0.406, 0x2e2a26);
      f.box(mid, 2.195, 0, width, 0.376, 0.375, 0xd6d2c7);
      f.box(mid, 2.034, 0, width, 0.054, 0.38, 0xa5a397);
      f.box(mid, 2.392, 0, width + 0.06, 0.076, 0.49, 0x424343);
      for (let i = 0; i <= n; i++) {
        f.box(step * i, 1.32, 0, 0.104, 1.34, 0.393, black);
        if (i === 0 || i === n) f.box(step * i, 1.28, 0, 0.18, 2.34, 0.42, 0x333132);
      }
      // Both pitches face up so snow settles on the full ridge.
      const tiles = Math.ceil(width / 0.34);
      for (let i = 0; i < tiles; i++) {
        const start = (width * i) / tiles,
          end = (width * (i + 1)) / tiles;
        const tint = i % 3 ? 0x666967 : 0x595b5b;
        for (const s of [-1, 1]) {
          const edge = s * 0.25;
          const l = s > 0 ? start : end,
            r = s > 0 ? end : start;
          solid.quad(f.v3(l, 2.43, edge), f.v3(r, 2.43, edge), f.v3(r, height, 0), f.v3(l, height, 0), tint);
        }
        f.box(start, 2.446, 0, 0.032, 0.046, 0.51, 0x404245);
      }
    }
    const skin = face.mesh(new T.MeshLambertMaterial({ map: timber(rng) }));
    skin.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    // A second row of mature trees behind the street walls, clear of the paths.
    const garden = side(origin.x, origin.z, -0.4);
    function plant(u, v) {
      if (!Tokyo.blocked(point(u, v), 0.8)) garden.tree(u, v, 1.55 + rng() * 0.72);
    }
    for (let v = -17; v < 65; v += 4.2) plant(-54.5 + rng() * 1.5, v + rng());
    for (let u = -8; u < 51; u += 4.4) plant(u, -64.8 + rng());
    for (let v = -22; v < 60; v += 4.2) plant(33 - rng(), v);
    for (let v = -15; v < 60; v += 20)
      garden.face(-60.29 - 0.0093 * v, v, -Math.PI / 2 - 0.01).rail(0, 0, 14, 0x243434);
    finish(skin);
    Tokyo.swordMuseum.build(kit, skin.material.map);
  }
  return { build, walls, point };
})();
