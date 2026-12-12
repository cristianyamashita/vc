// Bake static scenery in strips so off-camera parts of the mountain cost no draw calls.
function mountain(scene, c, finishLabel, snow, sprite) {
  const T = THREE;
  let rng = Downhill.random(c.seed);
  const ground = c.surface,
    mid = c.center;
  const world = new T.Group();
  scene.add(world);
  const strips = [],
    cars = [];
  const matte = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const night = { value: 0 };
  matte.onBeforeCompile = (shader) => {
    shader.uniforms.afterDark = night;
    shader.fragmentShader =
      'uniform float afterDark;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      // Let warm light through the cabin windows.
      float pane=step(.97,vColor.r)*step(.49,vColor.g)*(1.-step(.36,vColor.b));
      outgoingLight+=vec3(1.,.54,.154)*afterDark*pane;
      #include <opaque_fragment>
    `
      );
  };
  const lamps = [];
  const bulbs = new T.SpriteMaterial({
    map: sprite,
    color: 0xffb451,
    opacity: 0.55,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const cores = new T.SpriteMaterial({
    map: sprite,
    color: 0xffffbc,
    opacity: 0.96,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const lights = Array.from({ length: c.relax ? 0 : 3 }, () => new T.PointLight(0xffddae, 0, 42, 1.87));
  if (lights.length) world.add(...lights);
  const boxGeo = new T.BoxGeometry(),
    rockGeo = new T.DodecahedronGeometry(1);
  const tubeGeo = new T.CylinderGeometry(1, 1, 1, 8);
  const temp = new T.Object3D(),
    vec = new T.Vector3(),
    up = new T.Vector3(0, 1, 0),
    rgb = new T.Color();
  class Batch {
    positions = [];
    colors = [];
    indices = [];
    add(geometry, col, x, y, z, w, h, d, rotation) {
      temp.position.set(x, y, z);
      temp.scale.set(w, h, d);
      if (rotation?.isQuaternion) temp.quaternion.copy(rotation);
      else temp.rotation.set(...(rotation || [0, 0, 0]));
      temp.updateMatrix();
      const offset = this.positions.length / 3;
      const p = geometry.attributes.position,
        colors = geometry.attributes.color;
      rgb.set(col);
      for (let i = 0; i < p.count; i++) {
        vec.fromBufferAttribute(p, i).applyMatrix4(temp.matrix);
        this.positions.push(vec.x, vec.y, vec.z);
        if (colors) this.colors.push(colors.getX(i), colors.getY(i), colors.getZ(i));
        else this.colors.push(rgb.r, rgb.g, rgb.b);
      }
      const ix = geometry.index;
      for (let i = 0; i < (ix ? ix.count : p.count); i++) this.indices.push(offset + (ix ? ix.getX(i) : i));
    }
    box(...args) {
      this.add(boxGeo, ...args);
    }
    line(color, a, b, r) {
      const dir = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const h = dir.length();
      this.add(
        tubeGeo,
        color,
        ...a.map((v, i) => (v + b[i]) * 0.5),
        r,
        h,
        r,
        new T.Quaternion().setFromUnitVectors(up, dir.normalize())
      );
    }
    mesh(parent) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
      g.setIndex(this.indices);
      g.computeVertexNormals();
      const m = new T.Mesh(g, matte);
      parent.add(m);
      m.castShadow = m.receiveShadow = true;
      return m;
    }
  }
  function texture(w, h, paint) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    paint(cv.getContext('2d'), w, h);
    const map = new T.CanvasTexture(cv);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }
  function snowfield(group, start) {
    const p = [],
      colors = [],
      uv = [],
      indices = [];
    const xs = [-95, -64, -49, -38, -32, -28, -25, -22];
    const offsets = [...xs, ...Array.from({ length: 41 }, (_, i) => i - 20), ...xs.map((a) => -a).reverse()];
    const row = offsets.length;
    for (let s = start; s <= start + 50; s += 1) {
      for (let j = 0; j < row; j++) {
        const a = offsets[j],
          x = mid(s) + a,
          y = ground(x, s);
        const edge = Math.min(1, Math.max(0, Math.abs(a) - c.width + 1) * 0.175);
        const d = s + c.origin;
        const light = 0.96 - 0.15 * edge + 0.023 * Math.sin(x * 1.4 + d * 0.125) + 0.013 * Math.cos(3 * x + d * 0.7);
        colors.push(light - 0.113 * edge, light - 0.023 * edge, light + 0.033);
        uv.push(a / 14, s / 14);
        const i = p.length / 3;
        p.push(x, y, -s);
        if (j > 0 && s !== start) indices.push(i - row - 1, i - row, i, i - row - 1, i, i - 1);
      }
    }
    const geo = new T.BufferGeometry();
    for (const [name, arr, n] of [
      ['position', p, 3],
      ['color', colors, 3],
      ['uv', uv, 2],
    ])
      geo.setAttribute(name, new T.Float32BufferAttribute(arr, n));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const m = new T.Mesh(geo, snow);
    m.receiveShadow = true;
    group.add(m);
  }
  // Snow-laden spruce boughs. Each tier has a broken silhouette, dark undersides and a snow cap.
  function spruce(detail) {
    const p = [],
      colors = [];
    function face(a, b, c, col) {
      p.push(...a, ...b, ...c);
      rgb.set(col);
      for (let i = 0; i < 3; i++) colors.push(rgb.r, rgb.g, rgb.b);
    }
    const levels = detail ? 13 : 7;
    const twigs = Downhill.random(401);
    for (let i = 0; i < levels; i++) {
      const t = i / levels,
        y = 0.07 + t * 0.84,
        rad = 0.19 * (1 - t * 0.83),
        n = detail ? 19 : 9;
      const off = rng() * 6;
      for (let j = 0; j < n; j++) {
        const a = off + (2 * Math.PI * j) / n;
        const pt = (da, k, h) => [Math.cos(a + da) * rad * k, y + h, Math.sin(a + da) * rad * k];
        const size = 0.71 + rng() * 0.46,
          droop = rng() * 0.053 - 0.037;
        const left = pt(-4.1 / n, size * 0.49, 0.054),
          right = pt(4.1 / n, size * 0.49, 0.054);
        const tip = pt(0, size, droop),
          base = pt(0, 0, 0.178 - t * 0.043);
        const shoulder = pt(0, size * 0.68, 0.067 + droop);
        const dark = i % 2 ? 0x123044 : 0x14364a;
        face(left, tip, right, dark);
        face(base, tip, left, 0x224455);
        face(base, right, tip, dark);
        if (rng() < 0.68 || i > levels - 3) {
          const white = rng() > 0.38 ? 0xe3f1ff : 0xbdd6ee;
          const end = pt(0, size * 0.96, droop + 0.016);
          face(left, shoulder, end, white);
          face(end, shoulder, right, white);
          face(left, base, shoulder, white);
          face(shoulder, base, right, white);
          if (detail) {
            // Fork each snowy branch into smaller, irregular drooping tips.
            for (const d of [-1, 1]) {
              const bend = (d * (1.45 + twigs() * 0.8)) / n;
              const toe = pt(bend, size * (0.88 + 0.16 * twigs()), droop - 0.022 * twigs());
              const cap = pt(bend * 0.88, size * 0.86, droop + 0.032);
              const flank = pt(bend * 1.56, size * 0.65, droop + 0.018);
              const inner = d === 1 ? right : left;
              face(shoulder, cap, inner, white);
              face(cap, flank, inner, 0xb4d1e8);
              face(cap, toe, flank, white);
              face(end, toe, cap, 0xdceeff);
              face(cap, shoulder, end, white);
              face(flank, toe, tip, 0x17354b);
            }
          }
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }
  const spruceNear = spruce(true),
    spruceFar = spruce(false);
  function trees(group, items, geo) {
    const m = new T.InstancedMesh(geo, matte, items.length);
    for (const [i, [x, s, h]] of items.entries()) {
      temp.position.set(x, ground(x, s) - 0.09, -s);
      temp.scale.set(h, h, h);
      temp.rotation.set(0, i * 1.3, 0);
      temp.updateMatrix();
      m.setMatrixAt(i, temp.matrix);
    }
    m.castShadow = geo === spruceNear;
    m.receiveShadow = true;
    group.add(m);
    return m;
  }
  const ink = 0x142840,
    red = 0xf83223,
    blue = 0x0468ed,
    frost = 0xf6fbff,
    yellow = 0xd4ff36;
  function boulder(batch, x, s, size) {
    const y = ground(x, s);
    const spin = [rng() * 0.35, rng() * 6, rng() * 0.3];
    batch.add(rockGeo, 0x596780, x, y - 0.12, -s, size, size * 0.79, size * 0.92, spin);
    batch.add(rockGeo, 0xe9f6ff, x, y + size * 0.32, -s, size * 0.86, size * 0.57, size * 0.81, spin);
  }
  function chalet(batch, x, s, k) {
    const y = ground(x, s) - 0.34,
      z = -s;
    function block(col, a, b, d, w, h, depth, tilt = 0) {
      batch.box(col, x + a * k, y + b * k, z + d * k, w * k, h * k, depth * k, [0, 0, tilt]);
    }
    block(0x684337, 0, 1.5, 0, 6, 4.7, 4.4);
    for (let j = 0; j < 10; j++) block(0x8f5a38, 0, 0.4 + j * 0.37, 2.2, 6.1, 0.33, 0.1);
    block(0x4a3941, 0, 2.06, 2.22, 6.3, 0.18, 0.36);
    for (const side of [-1, 1]) {
      block(0x583932, side * 2.88, 1.84, 2.28, 0.18, 4, 0.18);
      block(ink, side * 1.75, 4.08, 0, 3.94, 0.25, 5.77, -side * 0.34);
      block(0xf6fbff, side * 1.75, 4.31, 0, 3.96, 0.35, 5.86, -side * 0.34);
      for (let j = 0; j < 2; j++) {
        block(ink, side * 1.75, 1 + j * 1.61, 2.32, 1.05, 1.18, 0.11);
        block(0xffc474, side * 1.75, 1 + j * 1.61, 2.39, 0.86, 0.89, 0.08);
        block(0x704433, side * 1.75, 1 + j * 1.61, 2.46, 0.09, 1, 0.07);
      }
    }
    block(0x604843, 1.74, 4.49, -1, 0.6, 2.21, 0.56);
    block(frost, 1.74, 5.61, -1, 0.7, 0.15, 0.64);
  }
  function logo(ctx, x, y, w) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, y + w * 0.24);
    ctx.lineTo(x - w * 0.12, y - w * 0.27);
    ctx.lineTo(x + w * 0.06, y - w * 0.04);
    ctx.lineTo(x + w * 0.18, y - w * 0.18);
    ctx.lineTo(x + w * 0.5, y + w * 0.24);
    ctx.lineTo(x + w * 0.29, y + w * 0.24);
    ctx.lineTo(x + w * 0.18, y + w * 0.09);
    ctx.lineTo(x + w * 0.04, y + w * 0.24);
    ctx.lineTo(x - w * 0.12, y);
    ctx.lineTo(x - w * 0.3, y + w * 0.24);
    ctx.fill();
  }
  const flags = c.relax
    ? []
    : ['#0060e8', '#f33223', '#072850'].map((col, j) =>
        texture(128, 512, (ctx, w, h) => {
          ctx.fillStyle = col;
          ctx.fillRect(0, 0, w, h);
          logo(ctx, 64, 90, 102);
          ctx.save();
          ctx.transform(1, -0.53, 0, 1, 0, 0);
          ctx.fillRect(0, 391, w, 19);
          ctx.fillStyle = j === 2 ? '#d4ff36' : '#fff';
          ctx.fillRect(0, 427, w, 65);
          ctx.restore();
        })
      );
  function sign(text, finish) {
    return texture(768, 144, (ctx, w, h) => {
      ctx.fillStyle = '#0a2646';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 6;
      ctx.strokeRect(7, 7, w - 14, h - 14);
      if (!finish) {
        ctx.fillStyle = ['#36e19b', '#298bff', '#fa6652'][c.id];
        ctx.beginPath();
        ctx.arc(76, 72, 35, 0, 7);
        ctx.fill();
        ctx.lineWidth = 15;
        ctx.beginPath();
        ctx.moveTo(658, 104);
        ctx.lineTo(716, 46);
        ctx.moveTo(659, 46);
        ctx.lineTo(716, 46);
        ctx.lineTo(716, 103);
        ctx.stroke();
      }
      ctx.fillStyle = 'white';
      ctx.font = 'italic 900 79px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(text.toUpperCase(), 384, 100, finish ? 675 : 510);
    });
  }
  const namePlate = !c.relax && sign(c.name, false),
    finishPlate = !c.relax && sign(finishLabel, true);
  const net =
    !c.relax &&
    texture(256, 128, (ctx, w, h) => {
      ctx.strokeStyle = '#fc5722';
      ctx.lineWidth = 4;
      for (let i = 0; i <= w; i += 16) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, h);
        ctx.moveTo(0, i);
        ctx.lineTo(w, i);
        ctx.stroke();
      }
      ctx.fillStyle = '#ff5621';
      ctx.fillRect(0, 0, w, 14);
      ctx.fillRect(0, h - 12, w, 12);
    });
  const materials = new Map();
  function panel(group, map, x, y, s, w, h, turn = 0) {
    if (!materials.has(map)) materials.set(map, new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.3 }));
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), materials.get(map));
    mesh.position.set(x, y, -s);
    mesh.rotation.y = turn;
    group.add(mesh);
    mesh.castShadow = true;
    return mesh;
  }
  function banner(group, batch, x, s, height, map, side) {
    const y = ground(x, s);
    batch.box(ink, x, y + height * 0.48, -s, 0.059, height * 1.11, 0.059);
    batch.box(frost, x, y + 0.32, -s, 0.067, 0.2, 0.067);
    const w = height * 0.21;
    panel(group, map, x + side * w * 0.5, y + height * 0.6, s, w, height * 0.85, side * -0.14);
  }
  function jump(batch, a) {
    for (let i = 0; i < 12; i++) {
      const s = a.s - a.depth * (1 - i / 12),
        y = ground(a.x, s);
      const h = a.rise * (i / 12) ** 1.65,
        dh = a.rise * ((i + 1) / 12) ** 1.65 - h;
      batch.box(frost, a.x, y + h + dh * 0.5 - 0.19, -s - a.depth / 24, a.radius * 2, 0.43, 0.74, [
        Math.atan((dh * 12) / a.depth) - c.grade,
        0,
        0,
      ]);
    }
    const y = ground(a.x, a.s) + a.rise;
    batch.box(blue, a.x, y - 0.025, -a.s, a.radius * 2, 0.12, 0.19);
    for (const side of [-1, 1]) {
      batch.box(blue, a.x + side * a.radius, y - 0.44, -a.s, 0.12, 2.5, 0.12);
      for (let j = 0; j < 2; j++)
        batch.box(blue, a.x + side * 0.65, y - 0.15 - j * 0.12, -a.s + 1.7 + j * 1.1, 1.72, 0.065, 0.28, [
          0.095,
          -side * 0.55,
          0,
        ]);
    }
  }
  // Two suspended cabins travel in opposite directions along the same cableway.
  const liftX = (s) => 13 + s * 0.18 + 9 * Downhill.clamp((s - 44) / 50, 0, 1);
  // Sample the snow at each support. Interpolate along the same straight spans
  // as the cables, keeping both cars clear of the rising banks.
  const supports = Array.from({ length: 9 }, (_, i) => {
    const s = -56 + i * 50,
      x = liftX(s);
    return { s, x, y: Math.max(ground(x - 2.5, s), ground(x + 2.5, s)) + 9.4 };
  });
  function cable(s, side) {
    const k = Downhill.clamp((s + 56) / 50, 0, supports.length - 1);
    const a = supports[Math.floor(k)],
      b = supports[Math.ceil(k)],
      u = k % 1;
    return [a.x + (b.x - a.x) * u + side * 2.28, a.y + (b.y - a.y) * u, -s];
  }
  function gondola() {
    const b = new Batch();
    b.box(ink, 0, -0.87, 0, 0.089, 1.81, 0.11);
    b.box(ink, 0, -0.05, 0, 0.26, 0.25, 0.69);
    b.box(0x154064, 0, -2.49, 0, 1.94, 1.44, 1.68);
    b.box(red, 0, -3.25, 0, 2.08, 0.57, 1.79);
    b.box(ink, 0, -3.56, 0, 1.85, 0.14, 1.63);
    b.box(red, 0, -1.71, 0, 2.08, 0.19, 1.8);
    b.box(frost, 0, -1.59, 0, 2.05, 0.09, 1.8);
    for (const side of [-1, 1]) {
      b.box(ink, side * 0.99, -2.35, 0, 0.076, 1.24, 1.81);
      b.box(0x2b6280, side * 1.03, -2.4, 0, 0.015, 1, 1.54);
      b.box(ink, side * 1.046, -2.35, 0, 0.028, 1.24, 0.072);
      b.box(ink, side * 0.92, -2.36, 0.876, 0.095, 1.23, 0.086);
      b.box(0x578ba9, side * 0.46, -2.16, 0.86, 0.82, 0.64, 0.034);
    }
    b.box(ink, 0, -2.36, 0.87, 0.08, 1.23, 0.074);
    return b.mesh(world);
  }
  if (!c.relax) for (let i = 0; i < 10; i++) cars.push(gondola());
  function buildStrip(start) {
    const distance = c.origin + start;
    if (c.relax) rng = Downhill.random(c.seed + Math.imul(distance / 50, 2654435761));
    const contains = (s) => s >= start && s < start + 50;
    const group = new T.Group(),
      b = new Batch();
    world.add(group);
    snowfield(group, start);
    const near = [],
      far = [];
    function pine(x, s, h, close) {
      (close ? near : far).push([x, s, h]);
      if (close) b.box(0x453331, x, ground(x, s) + h * 0.12, -s, h * 0.037, h * 0.34, h * 0.037);
    }
    for (let side of [-1, 1]) {
      for (let i = 0; i < 48 + (c.id === 1 ? 38 : 0); i++) {
        const s = start + rng() * 50;
        // Vary the tree line between open vistas and sheltered glades.
        const clearing = c.relax ? 10 * Math.max(0, Math.sin((s + c.origin) / 83 + side * 1.7)) ** 2 : 0;
        const a = c.width + 1 + clearing + rng() ** 1.45 * 53;
        if (!c.relax) {
          if (s >= -12 && s < 35 && (a < 22 || (side > 0 && a < 38))) continue;
          if (side < 0 && s > 0 && s < 95 && a / (s + 4) > 0.33 && a / (s + 4) < 0.6) continue;
          if (s > c.length - 18 && s < c.length + 32 && a < 22) continue;
        }
        const x = mid(s) + side * a;
        if (!c.relax && s < 320 && Math.abs(x - liftX(s)) < 5.5) continue;
        const h = 2.1 + rng() * (a > 29 ? 11 : 7.3);
        if (rng() < (c.id === 2 ? 0.29 : 0.089)) boulder(b, x, s, h * 0.48);
        else pine(x, s, h, a < 25);
      }
      if (c.relax) continue;
      for (let j = 0; j < 2; j++) {
        const s = start + 7 + j * 25;
        if (s < 25 || s >= c.length) continue;
        const x = mid(s) + side * c.width,
          y = ground(x, s);
        b.box(side === 1 ? red : blue, x, y + 0.65, -s, 0.085, 1.55, 0.085);
        b.box(frost, x, y + 1.14, -s, 0.091, 0.28, 0.091);
      }
      if (start === 0 || (start % 150 === 0 && start < c.length - 50)) {
        for (let j = 0; j <= 6; j++) {
          const s = start + 6 + 4 * j,
            x = mid(s) + side * (c.width - 1),
            y = ground(x, s);
          b.box(0xe34017, x, y + 0.58, -s, 0.084, 1.48, 0.084);
          if (j === 6) break;
          const nextX = mid(s + 4) + side * (c.width - 1),
            dy = ground(nextX, s + 4) - y,
            dx = nextX - x;
          const plane = panel(
            group,
            net,
            x + dx / 2,
            y + dy / 2 + 0.6,
            s + 2,
            Math.hypot(4, dy, dx),
            1.04,
            Math.atan2(4, dx)
          );
          plane.rotateZ(Math.atan2(dy, Math.hypot(dx, 4)));
          plane.castShadow = false;
        }
      }
    }
    if (!c.relax) addRaceScenery();

    function addRaceScenery() {
      if (start === -100) {
        // Uphill terminal is visible when the camera looks back at the start.
        const [x, y, z] = cable(-56, 0);
        b.box(ink, x, y - 7, z, 1.28, 15, 1.52);
        b.box(0x203d53, x, y + 0.22, z, 7.4, 1.7, 6.2);
        b.box(red, x, y + 0.58, z, 7.51, 0.46, 6.32);
        b.box(frost, x, y + 1.13, z, 7.78, 0.3, 6.45);
        chalet(b, x + 9, -60, 1.34);
      }
      if (start === 0) {
        chalet(b, -19.5, 27, 1.07);
        for (const [x, s, h] of [
          [-12, 10, 6.6],
          [-15, 11, 6.3],
          [-10.8, 26, 5],
          [13, 11, 5.4],
          [14.4, 15, 6.5],
          [14.5, 12, 7],
          [17, 29, 4],
          [12.7, 27, 3.5],
          [-14, 38, 6],
        ])
          pine(x, s, h, true);
        for (const d of [-1, 1]) banner(group, b, d * 5.85, 5.4, 4.05, flags[2], d);
        const px = -6.68,
          s = 11.8,
          y = ground(px, s);
        for (const d of [-1, 1]) b.box(ink, px + 1.45 * d, y + 1.1, -s, 0.112, 2.48, 0.12);
        panel(group, namePlate, px, y + 2.13, s - 0.08, 4.36, 0.83, 0.12);
      }
      c.gates.forEach(({ x, s, radius }, i) => {
        if (!contains(s)) return;
        for (const d of [-1, 1]) banner(group, b, x + d * radius, s, 2.55, flags[i % 2], d);
        for (let j = 0; j < 8; j++) {
          const px = x - radius + ((j + 0.5) * radius) / 4;
          b.box(i % 2 ? red : blue, px, ground(px, s) + 0.018, -s, radius / 4 + 0.005, 0.023, 0.31, [-c.grade, 0, 0]);
        }
      });
      for (const a of c.ramps) if (contains(a.s)) jump(b, a);
      for (const o of c.obstacles)
        if (contains(o.s)) {
          if (o.rock) boulder(b, o.x, o.s, 1.57);
          else pine(o.x, o.s, 5.6, true);
        }
      if (start >= -50 && start < 300) {
        const s = start + 44,
          [x, y, z] = cable(s, 0);
        b.box(ink, x, y - 8, z, 0.37, 16, 0.39);
        b.box(ink, x, y + 0.12, z, 5.53, 0.29, 0.47);
        for (const d of [-1, 1]) {
          b.line(ink, [x, y - 2.1, z], [x + d * 2.25, y, z], 0.078);
          b.line(ink, cable(s - 50, d), cable(s, d), 0.041);
          b.box(ink, x + 2.28 * d, y, z, 0.56, 0.38, 1.09);
        }
      }
      if (contains(c.length)) {
        const s = c.length,
          x = mid(s),
          y = ground(x, s);
        for (const d of [-1, 1]) {
          b.box(ink, x + d * c.width, y + 2.8, -s, 0.51, 6.9, 0.51);
          b.box(red, x + d * c.width, y + 0.8, -s, 0.78, 2.25, 0.78);
          chalet(b, x + 17 * d, s + 21, 1.84);
        }
        panel(group, finishPlate, x, y + 6.2, s, c.width * 2 + 0.5, 3.7);
        for (let i = 0; i < 40; i++)
          b.box(
            i % 2 ? ink : frost,
            x - c.width + ((i + 0.5) * c.width) / 20,
            ground(x - c.width + ((i + 0.5) * c.width) / 20, s) + 0.035,
            -s,
            c.width / 20,
            0.05,
            0.74,
            [-c.grade, 0, 0]
          );
      }
      // Lamps flank alternating sides of the run. Only the three closest
      // affect nearby snow, clothes and scenery in the night lighting pass.
      for (const offset of [10, 35]) {
        const s = start + offset;
        if (s < 0 || s > c.length + 12) continue;
        const side = offset === 10 ? 1 : -1;
        const x = mid(s) + side * (c.width - 0.72),
          y = ground(x, s);
        const arm = x - side * 2.16;
        b.line(ink, [x, y - 0.1, -s], [x, y + 6.06, -s], 0.071);
        b.line(ink, [x, y + 5.41, -s], [arm, y + 6.03, -s], 0.064);
        b.box(ink, arm, y + 6.1, -s, 1.24, 0.23, 0.54);
        b.box(0xffc474, arm, y + 5.97, -s, 1.15, 0.079, 0.48);
        const glow = new T.Sprite(bulbs);
        glow.position.set(arm, y + 5.82, -s);
        const core = new T.Sprite(cores);
        core.position.copy(glow.position);
        core.scale.set(1.52, 0.41, 1);
        group.add(core);
        glow.scale.set(4.7, 4.7, 1);
        group.add(glow);
        lamps.push({ s, glow, core, side });
      }
    }
    const tall = trees(group, near, spruceNear),
      low = trees(group, far, spruceFar);
    b.mesh(group);
    strips.push({ start, group, tall, low });
  }
  // Retain only a short window on either side of the skier, including the
  // uphill orbit view. Tree instances share their geometry across all strips.
  function stream(s) {
    const first = Math.floor(s / 50) * 50 - 250;
    while (strips.length && strips[0].start < first) {
      const { group } = strips.shift();
      group.removeFromParent();
      for (const mesh of group.children) {
        if (mesh.isInstancedMesh) mesh.dispose();
        else mesh.geometry.dispose();
      }
    }
    const next = strips.length ? strips.at(-1).start + 50 : first;
    for (let start = next; start <= first + 500; start += 50) buildStrip(start);
  }
  if (c.relax) stream(0);
  else for (let start = -150; start < c.length + 210; start += 50) buildStrip(start);
  return {
    shift(distance) {
      for (const row of strips) {
        row.start -= distance;
        row.group.position.z += distance;
        row.group.position.y += distance * c.grade;
      }
    },
    update(s, t) {
      if (c.relax) stream(s);
      if (night.value && lamps.length) {
        for (const lamp of lamps) {
          const strength = 1 - Downhill.clamp((Math.abs(lamp.s - s) - 23) / 38, 0, 1);
          lamp.core.visible = lamp.glow.visible = strength > 0;
          lamp.glow.scale.setScalar(4.7 * strength);
          lamp.core.scale.set(1.52 * strength, 0.41 * strength, 1);
        }
        const middle = Math.round((s - 10) / 25);
        for (const [i, light] of lights.entries()) {
          const lamp = lamps[middle - 1 + i];
          light.intensity = lamp ? 92 * night.value * Math.min(1, (38 - Math.abs(lamp.s - s)) * 0.105) : 0;
          if (lamp) {
            light.position.copy(lamp.glow.position);
            light.position.x -= 3.35 * lamp.side;
          }
        }
      }
      for (const row of strips) {
        row.group.visible = row.start > s - 218 && row.start < s + 200;
        row.low.visible = row.start < s + 120;
        row.tall.castShadow = row.start > s - 95 && row.start < s + 55;
      }
      for (const [i, car] of cars.entries()) {
        const d = i % 2 ? 1 : -1;
        const pos = ((Math.floor(i / 2) * 58 + 48 + d * t * 2.56 + 29000) % 290) - 20 + (d > 0 ? 16 : 0);
        car.position.set(...cable(pos, d));
        car.rotation.set(0, -0.21, 0.022 * Math.sin(t + i));
        car.visible = pos > s - 144 && pos < s + 190;
      }
    },
    lighting(hour) {
      night.value = hour === 3 ? 1 : hour === 2 ? 0.19 : 0;
      bulbs.opacity = 0.69 * night.value;
      cores.opacity = 1.35 * night.value;
      for (const light of lights) light.intensity = 0;
      for (const lamp of lamps) lamp.core.visible = lamp.glow.visible = night.value > 0;
    },
    setFinish(text) {
      if (c.relax) return;
      const next = sign(text, true);
      finishPlate.image = next.image;
      finishPlate.needsUpdate = true;
      next.dispose();
    },
    dispose() {
      world.removeFromParent();
      world.traverse((o) => {
        o.geometry?.dispose();
        if (o.isInstancedMesh) o.dispose();
      });
      cores.dispose();
      bulbs.dispose();
      for (const mat of [matte, ...materials.values()]) {
        mat.map?.dispose();
        mat.dispose();
      }
    },
  };
}
