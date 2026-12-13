// Posts are placed at the kerb of each approach, not at the ends of the
// source polylines (a single way can run through several intersections).
Tokyo.signposts = (paint, put, posts, crossings) => {
  const { T, Batch, vec, offset, PI, distance, floor, walkable, bridge, network } = Tokyo;
  const metal = 0xa9b3b8,
    white = 0xf3f2e5;
  function place(kind, origin, heading, width, setback, limit) {
    for (let s = setback; s < limit; s += 1.3) {
      const inbound = kind === 'crossing' || kind === 'stop';
      for (const side of inbound ? [1, -1] : [-1, 1]) {
        for (let u = width / 2 + 0.22; u < width / 2 + 3.1; u += 0.35) {
          const p = offset(origin, heading, s, u * side);
          if (floor(p) !== 0.125) continue;
          if (
            bridge.near(p) ||
            bridge.riverfront(p) ||
            Tokyo.doaiSite.driveway(p) ||
            !walkable(p, 0.49) ||
            posts.at(p).some((q) => distance(p, q) < 1.55)
          )
            break;
          // Direction of the approaching viewer. At either end the driver
          // reading an entry restriction is looking into the block.
          const angle = inbound ? heading + PI : heading;
          const item = { ...p, kind, angle, narrow: width < 7 };
          posts.add(item, { left: p.x, right: p.x, top: p.z, bottom: p.z }, 2);
          put(item, 'signposts', item);
          return true;
        }
      }
    }
  }
  // A painted arrow is still legible from a car turning out of a side street.
  function arrow(edge) {
    const { a, angle, len } = edge;
    const p = offset(a, angle, Math.min(13, len * 0.47));
    if (floor(p) || bridge.near(p) || !walkable(p, 0.75)) return;
    const at = (u, s) => {
      const q = offset(p, angle, s, u);
      return vec(q.x, 0.023, q.z);
    };
    paint.quad(at(-0.105, -1.8), at(0.105, -1.8), at(0.105, 0.55), at(-0.105, 0.55), white);
    paint.quad(at(0, 0.55), at(0.56, 0.29), at(0, 1.92), at(-0.56, 0.29), white);
  }
  for (const edge of network.edges) {
    if (!edge.one || edge.len < 10) continue;
    for (const start of [true, false]) {
      const node = start ? edge.a : edge.b;
      const cross = node.edges.filter((e) => Math.abs(Math.sin(e.angle - edge.angle)) > 0.52);
      if (!cross.length) continue;
      const setback = Math.max(...cross.map((e) => e.w)) / 2 + 1.35;
      place(
        start ? 'entry' : 'exit',
        node,
        edge.angle + (start ? 0 : PI),
        edge.w,
        setback,
        Math.min(setback + 7, edge.len - 2),
      );
      if (start && edge.w < 7 && edge.len >= 25) arrow(edge);
    }
  }
  for (const { node, edge, angle, setback, center } of Tokyo.signals.stops) {
    if (place('stop', node, angle + PI, edge.w, setback, Math.min(edge.len - 1, setback + 6))) continue;
    // A narrow lane may have no pavement for a post. Paint the approach.
    const p = offset(center, angle, -2);
    put(p, 'signposts', { ...p, angle, kind: 'stopPaint' });
  }
  for (const { center, axis, dir, width } of crossings)
    place('crossing', center, axis + (dir < 0 ? PI : 0), width, 2.25, 6.6);
  for (const { a, len, w, angle } of network.edges) {
    if (w >= 7 && len >= 68) place('parking', a, angle, w, len / 2, len / 2 + 6);
  }

  // Shared reflective faces, drawn at high resolution for close-up views.
  // Japanese road signs 303, 326-A/B, 407-A and 316.
  const atlas = document.createElement('canvas');
  const columns = 7;
  atlas.width = columns * 256;
  atlas.height = 256;
  const ctx = atlas.getContext('2d');
  const blue = '#0953b7',
    red = '#e42229',
    ink = '#fffefa';
  function path(d, color) {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(d));
  }
  function disc(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * PI);
    ctx.fill();
  }
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  disc(128, 128, 126, red);
  rect(32, 104, 192, 48, ink);
  ctx.translate(256, 0);
  rect(0, 0, 256, 256, ink);
  rect(9, 5, 238, 246, blue);
  path('M128 21 228 105 165 94 165 229 91 229 91 94 28 105Z', ink);
  ctx.translate(256, 0);
  path('M128 2 254 99 254 254 2 254 2 99Z', ink);
  path('M128 10 247 103 247 247 9 247 9 103Z', blue);
  disc(151, 70, 16, ink);
  path(
    'M127 83 155 99 152 127 176 149 167 159 137 135 130 119 116 154 151 194 136 205 95 165 70 197 51 192 85 142 102 97Z',
    ink,
  );
  path('M114 89 76 107 63 147 76 149 89 119 109 114Z', ink);
  for (let i = 0; i < 5; i++) rect(22 + i * 44, 212, 34, 16, ink);
  ctx.translate(256, 0);
  disc(128, 128, 126, red);
  disc(128, 128, 97, blue);
  path('M43 60 60 43 213 196 196 213Z', red);
  ctx.translate(256, 0);
  rect(0, 0, 256, 256, ink);
  ctx.strokeStyle = '#29323d';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 10, 244, 236);
  ctx.scale(1, 3);
  ctx.font = 'bold 39px sans-serif';
  ctx.fillStyle = '#132033';
  ctx.textAlign = 'center';
  ctx.fillText('自転車を除く', 128, 58, 223);
  ctx.setTransform(1, 0, 0, 1, 1280, 0);
  path('M1 12 H255 L128 247Z', ink);
  path('M12 19 H244 L128 233Z', red);
  ctx.font = '900 48px sans-serif';
  ctx.fillStyle = ink;
  ctx.fillText('止まれ', 128, 85, 150);
  ctx.font = 'bold 32px sans-serif';
  ctx.fillText('STOP', 128, 124, 96);
  ctx.translate(256, 0);
  ctx.font = 'bold 81px sans-serif';
  [...'止まれ'].forEach((letter, i) => ctx.fillText(letter, 128, 73 + i * 84));
  const texture = new T.CanvasTexture(atlas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new T.MeshLambertMaterial({
    map: texture,
    emissiveMap: texture,
    emissive: 0x959595,
    alphaTest: 0.42,
  });
  function render(group, b, items) {
    if (!items.length) return;
    const faces = new Batch(),
      uv = [];
    for (const p of items) {
      const { angle, kind } = p;
      const at = (x, y, z) => {
        const q = offset(p, angle, -z, x);
        return vec(q.x, y, q.z);
      };
      if (kind === 'stopPaint') {
        const u = 6.008 / columns,
          v = 6.992 / columns;
        faces.quad(
          at(-0.94, 0.034, 1.36),
          at(0.94, 0.034, 1.36),
          at(0.94, 0.034, -1.36),
          at(-0.94, 0.034, -1.36),
          white,
        );
        uv.push(u, 0.008, v, 0.008, v, 0.992, u, 0.992);
        continue;
      }
      // The same post has a steel back and a single readable front.
      function plate(id, y, w, h) {
        const u = (id + 0.008) / columns,
          v = (id + 0.992) / columns;
        const l = -w / 2,
          r = w / 2,
          lo = y - h / 2,
          hi = y + h / 2;
        if (id === 0 || id === 3) b.rod(at(0, y, 0.055), at(0, y, 0.091), r, metal, 24);
        else if (id === 5) {
          b.quad(at(l, hi, 0.074), at(r, hi, 0.074), at(0, lo, 0.074), at(0, lo, 0.074), metal);
        } else if (id === 2) {
          b.quad(at(l, lo, 0.074), at(r, lo, 0.074), at(r, y + 0.08, 0.074), at(l, y + 0.08, 0.074), metal);
          b.quad(at(l, y + 0.08, 0.074), at(r, y + 0.08, 0.074), at(0, hi, 0.074), at(0, hi, 0.074), metal);
        } else {
          const c = at(0, y, 0.073);
          b.box(c.x, c.y, c.z, w, h, 0.036, metal, -angle);
        }
        for (const dy of [-0.23, 0.23]) {
          const c = at(0, y + h * dy, 0.044);
          b.box(c.x, c.y, c.z, w * 0.71, 0.032, 0.04, 0x83919a, -angle);
        }
        faces.quad(at(l, lo, 0.096), at(r, lo, 0.096), at(r, hi, 0.096), at(l, hi, 0.096), white);
        uv.push(u, 0.008, v, 0.008, v, 0.992, u, 0.992);
      }
      Tokyo.obstacle(p, 0.052);
      const lateral = kind === 'entry' || kind === 'exit';
      b.rod(at(0, 0.1, 0), at(0, lateral ? 3.75 : 3.05, 0), 0.051, 0xe8e6db, 8, 0.88);
      b.rod(at(0, 0.125, 0), at(0, 0.32, 0), 0.085, 0x666e72, 8, 0.81);
      if (kind === 'stop') plate(5, 2.76, 1, 0.94);
      if (kind === 'exit') plate(0, 2.85, 0.81, 0.81);
      if (kind === 'entry') plate(1, 2.85, 0.52, 0.94);
      if (kind === 'crossing') plate(2, 2.85, 0.76, 0.76);
      if (kind === 'parking') plate(3, 2.85, 0.74, 0.74);
      if (p.narrow && (kind === 'exit' || kind === 'entry')) plate(4, 2.21, 0.66, 0.195);
      if (lateral) {
        // Two views of the same arrow for drivers on the cross street.
        // Its tip is always farther into the one-way street, on both faces.
        b.box(p.x, 3.68, p.z, 0.111, 0.46, 0.94, metal, -angle);
        const u = 1.008 / columns,
          v = 1.992 / columns;
        for (const side of [-0.061, 0.061]) {
          const d = Math.sign(side) * 0.47;
          faces.quad(at(side, 3.45, d), at(side, 3.45, -d), at(side, 3.91, -d), at(side, 3.91, d), white);
          // At the forbidden end the viewer looks against the legal flow.
          if (side > 0 !== (kind === 'exit')) uv.push(v, 0.008, v, 0.992, u, 0.992, u, 0.008);
          else uv.push(u, 0.992, u, 0.008, v, 0.008, v, 0.992);
        }
      }
    }
    const mesh = faces.mesh(material);
    mesh.name = 'Road signs';
    mesh.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    mesh.castShadow = false;
    group.add(mesh);
  }
  return render;
};
