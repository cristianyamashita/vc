// Narrow projecting signs are read vertically from the pavement. Share an
// atlas of glyphs and printed posters across all the streamed street cells.
Tokyo.retail = () => {
  const { T, vec, offset, PI } = Tokyo;
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = 2048;
  const c = sheet.getContext('2d');
  const chars = new Map(),
    pitch = 38,
    cols = Math.floor(sheet.width / pitch);
  c.fillStyle = 'white';
  c.font = 'bold 33px serif';
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  const vertical = /^[一-龯ぁ-んァ-ヶ々]{2,7}$/u;
  for (const { name, front } of Tokyo.stores) {
    if (!front || !vertical.test(name)) continue;
    for (const ch of name) {
      if (chars.has(ch)) continue;
      const u = (chars.size % cols) * pitch,
        v = Math.floor(chars.size / cols) * pitch;
      chars.set(ch, [u, v, pitch, pitch]);
      c.fillText(ch, u + pitch / 2, v + pitch / 2 + 2, pitch - 4);
    }
  }
  const menu = Tokyo.menuCards(c);
  const atlas = new T.CanvasTexture(sheet);
  atlas.colorSpace = T.SRGBColorSpace;
  atlas.anisotropy = 6;
  const img = new Image();
  img.onload = () => {
    c.drawImage(img, 0, 1024, 1536, 1024);
    atlas.needsUpdate = true;
  };
  img.src = T.DefaultLoadingManager.resolveURL('./assets/posters.webp');
  const paint = new T.MeshLambertMaterial({
    map: atlas,
    emissiveMap: atlas,
    emissive: 0x595959,
    alphaTest: 0.3,
    side: T.DoubleSide,
    vertexColors: true,
  });
  function draw(b, src, p, angle, y, w, h, tint = 0xffffff) {
    const [x, z, width, height] = src;
    const left = offset(p, angle, 0, w / 2),
      right = offset(p, angle, 0, -w / 2);
    b.quad(
      vec(left.x, y - h / 2, left.z),
      vec(right.x, y - h / 2, right.z),
      vec(right.x, y + h / 2, right.z),
      vec(left.x, y + h / 2, left.z),
      tint,
    );
    const u = (x + 1.4) / 2048,
      r = (x + width - 1.4) / 2048,
      v = 1 - (z + height - 1.4) / 2048,
      t = 1 - (z + 1.4) / 2048;
    (b.uv ??= []).push(u, v, r, v, r, t, u, t);
  }
  function print(b, id, p, angle, y, w, h) {
    draw(b, [256 * (id % 6), 1024 + 512 * Math.floor(id / 6), 256, 512], p, angle, y, w, h);
  }
  function decorate(b, art, store) {
    const {
      front,
      normal,
      span,
      category,
      name,
      sign: { id, colour, bands, dining },
    } = store;
    const spot = (u, v) => offset(front, normal, v, u);
    const box = (u, y, v, w, h, d, col) => {
      const p = spot(u, v);
      b.box(p.x, y, p.z, w, h, d, col, -normal);
    };
    const edge = span * 0.5;
    const posters = /ラーメン|らーめん|麺家|拉麺/.test(name)
      ? [0]
      : /そば|蕎麦|うどん|丸亀/.test(name)
        ? [1]
        : /焼鳥|焼き鳥|串焼/.test(name)
          ? [2, 3]
          : /薬局|ドラッグ|くすり/.test(name)
            ? [8]
            : /理容|美容室|ヘアー|カット|バーバー/.test(name)
              ? [10]
              : /クリーニング/.test(name)
                ? [11]
                : category === 'drinks'
                  ? [3]
                  : category === 'grocery'
                    ? [6, 7]
                    : category === 'coffee'
                      ? [4, 5]
                      : category === 'shop' && id % 4 === 1
                        ? [9]
                        : [];
    if (dining) {
      const card = menu[dining.meal];
      const u = edge - Math.min(0.69, span * 0.23);
      box(u, 1.53, 0.182, 0.565, 0.84, 0.024, 0xfff4dc);
      draw(art, card, spot(u, 0.202), normal, 1.53, 0.532, 0.802);
      if (span > 4 && Tokyo.nearest(front).d > 1.85) {
        const left = 0.59 - edge;
        if (dining.kiosk) {
          // Painted steel ticket machine with a touch panel and payment slot.
          box(left, 1.01, 0.456, 0.65, 1.69, 0.39, 0x343438);
          box(left, 1.75, 0.66, 0.64, 0.16, 0.037, colour);
          box(left, 1.21, 0.66, 0.567, 0.865, 0.04, 0x141c1e);
          draw(art, card, spot(left, 0.686), normal, 1.22, 0.51, 0.764);
          box(left, 0.68, 0.682, 0.326, 0.066, 0.05, 0xaeb6b8);
          box(left, 0.69, 0.712, 0.257, 0.026, 0.016, 0x141a1b);
        } else draw(art, card, spot(left, 0.716), normal, 0.74, 0.52, 0.76);
      }
    } else if (span > 3.5) {
      const n = Math.min(posters.length, span > 5 ? 2 : 1);
      for (let i = 0; i < n; i++) {
        const u = edge - 0.41 - i * 0.53;
        box(u, 1.42, 0.18, 0.48, 0.83, 0.019, 0xf6efdb);
        print(art, posters[i], spot(u, 0.196), normal, 1.42, 0.444, 0.796);
      }
    }
    // Scout for lettering that fits upright. Latin names and striped brand
    // panels retain their horizontal faces on a lower rectangular blade.
    if (dining?.chain || bands || span < 3.62 || !vertical.test(name) || id % 3 === 0) return false;
    const w = 0.55,
      h = Math.max(1.38, 0.35 * name.length + 0.27),
      u = edge - 0.235;
    for (const y of [2.77, 2.42 + h]) box(u, y, 0.39, 0.071, 0.074, 0.81, 0x41464c);
    box(u, 2.61 + h / 2, 0.768, 0.196, h + 0.07, w + 0.064, 0x393439);
    const ink = new T.Color(colour);
    const dark = ink.r + ink.g + ink.b < 1.28;
    for (const s of [-1, 1]) {
      box(u + s * 0.104, 2.61 + h / 2, 0.768, 0.018, h, w, colour);
      [...name].forEach((ch, i) => {
        const y = 2.61 + h / 2 + ((name.length - 1) / 2 - i) * 0.35;
        draw(
          art,
          chars.get(ch),
          spot(u + s * 0.118, 0.768),
          normal + (s * PI) / 2,
          y,
          0.355,
          0.355,
          dark ? 0xfff4d6 : 0x21252d,
        );
      });
    }
    return true;
  }
  function mesh(b) {
    const m = b.mesh(paint);
    m.geometry.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2));
    m.castShadow = false;
    return m;
  }
  return { decorate, mesh };
};
