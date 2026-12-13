// Kuramaebashi-dori / Route 315. Project the sloping approaches in metres
// along the bridge and across it. Both levels share the same XZ coordinates.
Tokyo.bridge = (() => {
  const { sin, cos, PI, clamp, vec, Batch, T } = Tokyo;
  const dip = 0.6,
    westRise = 4.32 - dip;
  const yaw = -0.44,
    co = cos(yaw),
    si = sin(yaw),
    x = -697.05,
    z = 263.77;
  const along = (p) => (p.x - x) * co - (p.z - z) * si;
  const across = (p) => (p.x - x) * si + (p.z - z) * co;
  const point = (u, v) => ({ x: x + u * co + v * si, z: z - u * si + v * co });
  function riverfront(p) {
    const u = along(p),
      v = across(p);
    return v > -157 && v < 143 && u < -1 && u > -31;
  }
  // Absolute deck heights. The centre of the street below is at -dip.
  // Keep the original 4.32 m deck separation through both portals.
  const height = (u) => {
    if (u < -11) return westRise + 1.24 * sin(PI * clamp((u + 162) / 151, 0, 1)) ** 2;
    const t = clamp((77 - u) / 66, 0, 1);
    // Ease only the first and last 15% of the approach.
    const ramp = t < 0.15 ? (t * t) / 0.3 : t > 0.85 ? 0.85 - (1 - t) ** 2 / 0.3 : t - 0.075;
    return (westRise * ramp) / 0.85;
  };
  const near = (p) =>
    p.x > -854 &&
    p.x < -618 &&
    p.z > 172 &&
    p.z < 317 &&
    Math.abs(across(p)) < 11.8 &&
    along(p) > -162 &&
    along(p) < 77;
  const elevated = (p, angle) => near(p) && (Math.abs(along(p)) > 6.1 || Math.abs(sin(angle + yaw)) > 0.72);
  function level(p, upper = p.upper) {
    return near(p) && upper ? height(along(p)) + (Math.abs(across(p)) > 8.46 ? 0.125 : 0) : 0;
  }
  function allowed(from, to, r = 0.28) {
    const inside = near(to);
    if (!inside && !near(from)) return true;
    const u = along(to);
    // The west abutment meets raised ground, not the zero datum.
    const joinsBank = u < -160 || u > 75;
    if (from.upper) {
      if (!joinsBank && Math.abs(across(to)) > 11.48 - r) return false;
      if (!inside && !joinsBank) return false;
      to.upper = inside;
      return true;
    }
    if (!inside) return true;
    if (joinsBank) {
      to.upper = true;
      return true;
    }
    return Math.abs(u) <= 5.93 - r;
  }
  // Ease the chase camera down as either the player or the camera
  // enters the arch. The elevated approaches have no overhead limit.
  function ceiling(p, eye, y) {
    if (p.upper || Math.abs(along(p)) > 6.1) return y;
    const distance = Math.min(Math.abs(across(p)), Math.abs(across(eye)));
    if (distance > 22) return y;
    const u = Math.min(6, Math.abs(along(eye)));
    const cap = Math.min(2.76, arch(u) - 0.18) - dip;
    return Tokyo.lerp(Math.min(y, cap), y, Tokyo.smoothstep(distance, 12, 22));
  }
  const arch = (x) => 3.205 - 1.19 * (x / 6) ** 2;
  function build({ site, label }, light) {
    const { side, solid, bulbs, finish } = site(
      'Kuramaebashi',
      x,
      z,
      670,
      light.snowpack.details(height(-86) + 0.4),
    );
    const deck = side(x, z, yaw);
    const pavement = new Batch(),
      uv = [];
    label('clearance', 571, 133, '#ffce21', (c, t) => {
      t('制限高  3.0 m', 285, 72, 'bold 68px Arial', '#272224', 424);
      for (const x of [50, 521]) {
        c.lineWidth = 11;
        c.strokeStyle = '#cf3221';
        c.fillStyle = 'white';
        c.beginPath();
        c.arc(x, 66, 38, 0, 2 * PI);
        c.fill();
        c.stroke();
      }
    });
    label('route315', 228, 200, '#164ba2', (_, t) => {
      t('都 道', 114, 36, 'bold 34px sans-serif', 'white');
      t('315', 114, 114, 'bold 96px Arial', '#fff');
    });
    const grey = 0x99948a;
    const beam = (u, v, w, h, d, y, c, b = solid) => {
      const slope = Math.atan2(height(u + w / 2) - height(u - w / 2), w);
      deck.box(
        u,
        dip + (height(u - w / 2) + height(u + w / 2)) / 2 + y,
        v,
        w / cos(slope) + 0.012,
        h,
        d,
        c,
        b,
        slope,
      );
    };
    const sections = [-162];
    for (let u = -158; u < -11; u += 4) sections.push(u);
    sections.push(-11, 11);
    for (let u = 15; u < 77; u += 4) sections.push(u);
    sections.push(77);
    for (let i = 1; i < sections.length; i++) {
      const l = sections[i - 1],
        r = sections[i];
      const w = r - l,
        u = (r + l) / 2;
      beam(u, 0, w, 1.06, 22.96, -0.588, grey);
      const point = (x, y) => {
        const p = deck.at(x, y);
        uv.push(p.x / 2800 + 0.5, 0.5 - p.z / 2800);
        return vec(p.x, dip + height(x), p.z);
      };
      pavement.quad(point(l, -8.55), point(l, 8.55), point(r, 8.55), point(r, -8.55), 0xffffff);
      beam(u, 0, w, 0.029, 0.23, 0.02, 0xf7b341);
      for (const s of [-1, 1]) {
        beam(u, s * 10.01, w, 0.24, 3.05, 0.014, 0xbcb7ad);
        beam(u, s * 11.43, w, 0.28, 0.27, 0.22, 0xd6d2c5);
        for (const h of [0.55, 1.22]) beam(u, s * 11.41, w, 0.078, 0.104, h, 0x687b79);
        beam(u, s * 8.14, w, 0.019, 0.119, 0.025, 0xfffcec);
      }
    }
    for (const s of [-1, 1]) {
      for (let a = -161.8; a < 77; a += 1.36)
        deck.box(a, dip + height(a) + 0.72, s * 11.41, 0.069, 1.03, 0.074, 0x657779);
      for (let a = -159; a < 75; a += 6) beam(a, 4.24 * s, 3, 0.02, 0.136, 0.031, 0xf5f4db);
    }
    // Girders and cutwaters under the raised river span.
    for (const u of [-111, -61]) {
      const h = height(u) - 1.12;
      deck.box(u, dip + h / 2 - 0.21, 0, 3.6, h + 0.42, 19.7, 0x8b8982);
      deck.box(u, dip + h - 0.37, 0, 5, 0.78, 21.7, 0xb2afa4);
    }
    const asphalt = pavement.mesh(light.surfaces.asphalt);
    asphalt.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    // Hidden in the mirror pass with the other road materials.
    asphalt.name = '315';
    // Carry the road in the same group as the abutments.
    for (const s of [-1, 1]) {
      deck.box(s * 7.21, 1.72, 0, 2.48, 3.51, 22.93, grey);
      deck.box(s * 7.21, 3.09, 0, 2.87, 0.52, 22.91, grey);
      for (let j = -10; j <= 10; j += 2) deck.box(s * 6.02, 1.51, j, 0.17, 3.21, 0.14, 0x777672);
      const portal = deck.face(0, s * 11.53, s < 0 ? PI : 0);
      // Curved soffit above the two pavements. Follow the arch with the
      // hazard band, reversing its diagonal at the crown.
      for (let i = 0; i < 36; i++) {
        const x = i / 3 - 6,
          b = x + 1 / 3;
        const top = (t) => t + 0.27 * Math.sin((t * PI) / 6);
        const at = (t, h, d) => portal.v3(t, arch(t) + h, d);
        solid.quad(
          at(x, 0, 0.075),
          at(b, 0, 0.075),
          portal.v3(b, 4.4, 0.075),
          portal.v3(x, 4.4, 0.075),
          i % 6 === 0 ? 0xaba597 : 0xb9b2a4,
        );
        solid.quad(
          at(x, 0, 0.096),
          at(b, 0, 0.096),
          at(top(b), 0.479, 0.096),
          at(top(x), 0.479, 0.096),
          i % 2 ? 0x2a2b29 : 0xf1ae32,
        );
        solid.quad(at(x, 0, 0.095), at(x, 0, -11.54), at(b, 0, -11.54), at(b, 0, 0.095), 0x888479);
      }
      portal.box(0, 4.31, 0.089, 12.55, 0.125, 0.139, 0xc6c1b7);
      portal.sign('clearance', 0, 4.0, 0.165, 2.48, 0.52);
      portal.box(-5.25, 5.32, -0.31, 0.083, 2.33, 0.083, 0x7d8082);
      portal.sign('route315', -5.25, 5.93, -0.23, 1.02, 0.89);
      for (const edge of [-1, 1]) {
        portal.box(edge * 5.94, 2.79, 0.024, 0.36, 0.27, 0.23, 0x464943);
        portal.box(edge * 5.94, 2.79, 0.154, 0.27, 0.2, 0.04, 0xffba34, bulbs);
      }
      deck.box(s * 4.26, 0.079, 0, 1.74, 0.159, 23.66, 0xb6b3ad);
      for (let i = -8; i < 9; i += 8) deck.box(s * 3.48, 3.153, i, 0.22, 0.11, 1.56, 0xffe9c2, bulbs);
    }
    // Retaining walls follow the deck edges without protruding through the asphalt.
    for (const v of [-11.4, 11.4]) {
      for (let i = 1; i < sections.length; i++) {
        const l = sections[i - 1],
          r = sections[i];
        if (l < 9 && r > -140) continue;
        solid.quad(
          deck.v3(l, 0, v),
          deck.v3(l, dip + height(l) - 0.1, v),
          deck.v3(r, dip + height(r) - 0.1, v),
          deck.v3(r, 0, v),
          0x9e9b91,
        );
      }
    }
    // The portal, lights, sidewalks and signs share the lower street datum.
    finish(asphalt).position.y = -dip;
  }
  return { dip, westRise, ceiling, near, level, elevated, allowed, along, across, point, riverfront, build };
})();
