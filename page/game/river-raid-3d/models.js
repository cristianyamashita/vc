import * as T from 'three';

const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 18, 12);
const tube = new T.CylinderGeometry(1, 1, 1, 12);
const temp = new T.Object3D(),
  point = new T.Vector3(),
  normal = new T.Matrix3();
const up = new T.Vector3(0, 1, 0),
  rgb = new T.Color();
const matte = new T.MeshPhongMaterial({
  vertexColors: true,
  shininess: 15,
  specular: 0x14171a,
  side: T.DoubleSide,
});
const lacquer = new T.MeshPhongMaterial({
  vertexColors: true,
  shininess: 50,
  specular: 0x56585b,
  side: T.DoubleSide,
});
// Polished upper panels pick up a cool grazing highlight from the sky.
lacquer.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    float fresnel=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float sky=smoothstep(-.12,.35,r.y);
    outgoingLight+=vec3(.12,.23,.34)*sky*(.11+.74*fresnel);
    #include <opaque_fragment>
  `,
  );
};
const luminous = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });

// One indexed mesh per finish, even for the small fittings on a vehicle.
export class Parts {
  positions = [];
  colors = [];
  normals = [];
  indices = [];
  add(geometry, color, x, y, z, w = 1, h = 1, d = 1, rotation) {
    temp.position.set(x, y, z);
    temp.scale.set(w, h, d);
    if (rotation?.isQuaternion) temp.quaternion.copy(rotation);
    else temp.rotation.set(...(rotation || [0, 0, 0]));
    temp.updateMatrix();
    normal.getNormalMatrix(temp.matrix);
    const offset = this.positions.length / 3;
    const { position: p, normal: n } = geometry.attributes;
    rgb.set(color);
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(p, i).applyMatrix4(temp.matrix);
      this.positions.push(point.x, point.y, point.z);
      point.fromBufferAttribute(n, i).applyNormalMatrix(normal);
      this.normals.push(point.x, point.y, point.z);
      this.colors.push(rgb.r, rgb.g, rgb.b);
    }
    const ix = geometry.index;
    for (let i = 0; i < (ix ? ix.count : p.count); i++) this.indices.push(offset + (ix ? ix.getX(i) : i));
  }
  box(...args) {
    this.add(cube, ...args);
  }
  oval(...args) {
    this.add(sphere, ...args);
  }
  cyl(color, x, y, z, r, h, rotation) {
    this.add(tube, color, x, y, z, r, h, r, rotation);
  }
  beam(color, a, b, r) {
    const dir = new T.Vector3(...b).sub(new T.Vector3(...a));
    const h = dir.length();
    this.cyl(
      color,
      ...a.map((v, i) => (v + b[i]) / 2),
      r,
      h,
      new T.Quaternion().setFromUnitVectors(up, dir.normalize()),
    );
  }
  face(color, ...pts) {
    const a = new T.Vector3(...pts[0]),
      b = new T.Vector3(...pts[1]),
      c = new T.Vector3(...pts[2]);
    const n = b.sub(a).cross(c.sub(a)).normalize();
    const offset = this.positions.length / 3;
    rgb.set(color);
    for (const p of pts) {
      this.positions.push(...p);
      this.normals.push(n.x, n.y, n.z);
      this.colors.push(rgb.r, rgb.g, rgb.b);
    }
    for (let i = 2; i < pts.length; i++) this.indices.push(offset, offset + i - 1, offset + i);
  }
  // Elliptical fuselage stations [z, width radius, height radius, center y].
  hull(color, x, stations, segments = 22) {
    const offset = this.positions.length / 3;
    rgb.set(color);
    for (const [i, [z, w, h, y]] of stations.entries()) {
      const p = stations[Math.max(0, i - 1)],
        q = stations[Math.min(i + 1, stations.length - 1)];
      for (let j = 0; j < segments; j++) {
        const a = (j * 2 * Math.PI) / segments,
          sn = Math.sin(a),
          cs = Math.cos(a);
        this.positions.push(x + w * cs, y + h * sn, z);
        point
          .set(
            cs / w,
            sn / h,
            -((cs * cs * (q[1] - p[1])) / w + (sn * (sn * (q[2] - p[2]) + q[3] - p[3])) / h) / (q[0] - p[0]),
          )
          .normalize();
        this.normals.push(point.x, point.y, point.z);
        this.colors.push(rgb.r, rgb.g, rgb.b);
        if (i > 0) {
          const k = offset + (i - 1) * segments + j,
            l = offset + (i - 1) * segments + ((j + 1) % segments);
          this.indices.push(k, l, l + segments, k, l + segments, k + segments);
        }
      }
    }
  }
  mesh(material = matte) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    g.setIndex(this.indices);
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = material !== luminous;
    return mesh;
  }
  lights() {
    return this.mesh(luminous);
  }
}

export function canvasTexture(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'), w, h);
  return new T.CanvasTexture(c);
}
const glowMap = canvasTexture(128, 128, (ctx) => {
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [x, a] of [
    [0, 1],
    [0.08, 0.95],
    [0.22, 0.48],
    [0.5, 0.12],
    [1, 0],
  ])
    g.addColorStop(x, 'rgba(255,255,255,' + a + ')');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
});
export function glow(parent, color, size, x, y, z) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      color,
      map: glowMap,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  sprite.scale.setScalar(size);
  sprite.position.set(x, y, z);
  parent.add(sprite);
  return sprite;
}

const steel = 0x647585,
  ink = 0x162332,
  red = 0xfc421a,
  pearl = 0xe7e9e5,
  glass = 0x183244;
const axis = [Math.PI / 2, 0, 0];
export function fighter(player = true) {
  const group = new T.Group(),
    skin = new Parts(),
    trim = new Parts(),
    lamps = new Parts();
  const body = player ? pearl : 0x485461,
    accent = player ? red : 0xff3819;
  const cowl = player ? 0xaebdc6 : 0x353d4d;
  skin.hull(
    body,
    0,
    [
      [-9.5, 0.04, 0.04, 0.12],
      [-8, 0.45, 0.38, 0.14],
      [-6, 0.83, 0.72, 0.2],
      [-3, 1.05, 1, 0.25],
      [-0.5, 1.33, 1.12, 0.26],
      [2.8, 1.37, 0.83, 0.19],
      [5, 0.78, 0.46, 0.05],
      [6.9, 0.27, 0.19, 0],
      [7, 0.01, 0.01, 0],
    ],
    32,
  );
  skin.hull(ink, 0, [
    [-9.6, 0.02, 0.02, 0.13],
    [-9, 0.23, 0.21, 0.14],
    [-8, 0.46, 0.39, 0.14],
  ]);
  // Teardrop canopy, frame, spine and dorsal antenna.
  skin.oval(ink, 0, 1.03, -3, 0.81, 0.8, 2.65, [-0.065, 0, 0]);
  skin.oval(glass, 0, 1.13, -3.08, 0.78, 0.82, 2.51, [-0.065, 0, 0]);
  skin.oval(steel, 0, 1.2, -3.9, 0.76, 0.74, 0.07);
  skin.oval(cowl, 0, 0.99, -0.7, 0.74, 0.52, 1.38);
  skin.hull(cowl, 0, [
    [0.1, 0.6, 0.27, 1.12],
    [2.9, 0.51, 0.28, 0.96],
    [5, 0.21, 0.18, 0.44],
    [6.6, 0.12, 0.14, 0.17],
  ]);
  trim.face(ink, [0, 1.22, 1.4], [0, 1.83, 1.85], [0, 1.8, 2.05], [0, 1.2, 2.14]);
  const exhaust = [],
    nav = [],
    plumes = [];
  const flame = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { phase: { value: 0 }, power: { value: 0 } },
    vertexShader: `varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float phase,power; varying vec2 v;
      void main(){
        float shock=pow(abs(cos(v.y*9.-phase*.71)),6.);
        float glow=(1.-v.y)*(.38+.36*shock+.17*sin(phase+v.x*43.));
        gl_FragColor=vec4(mix(vec3(1.,.43,.06),vec3(.33,.56,1.),v.y),glow*power);
      }`,
  });
  const nozzle = new T.CylinderGeometry(0.105, 0.5, 1, 18, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2);
  for (const k of [-1, 1]) {
    const x = k * 1.11;
    // Separate twin nacelles and leading edge extensions.
    skin.hull(body, x, [
      [-4.25, 0.19, 0.16, 0],
      [-2.65, 0.74, 0.57, 0],
      [-1.2, 1.02, 0.87, 0],
      [2.4, 0.98, 0.94, 0.05],
      [4.5, 0.85, 0.81, 0.03],
      [5.4, 0.78, 0.76, 0],
    ]);
    trim.oval(ink, x, -0.18, -2.54, 0.69, 0.46, 0.34);
    skin.hull(steel, x, [
      [5.35, 0.79, 0.78, 0],
      [5.58, 0.82, 0.81, 0],
      [6.5, 0.69, 0.69, 0],
    ]);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8,
        dx = Math.cos(a),
        dy = Math.sin(a);
      trim.beam(ink, [x + 0.82 * dx, 0.82 * dy, 5.56], [x + 0.695 * dx, 0.695 * dy, 6.51], 0.024);
    }
    trim.cyl(ink, x, 0, 6.48, 0.715, 0.14, axis);
    lamps.cyl(0xff5008, x, 0, 6.565, 0.58, 0.04, axis);
    lamps.cyl(0xffdc94, x, 0, 6.6, 0.395, 0.04, axis);
    if (player) {
      const plume = new T.Mesh(nozzle, flame);
      plume.position.set(x, 0, 6.61);
      group.add(plume);
      plumes.push(plume);
    }
    exhaust.push(glow(group, 0xff6b12, 4.9, x, 0, 6.79));
    glow(group, 0xffda98, 2.2, x, 0, 6.88);
    const wing = (u, v, h = 0) => [
      k * (1.28 + 6.28 * u),
      0.32 - 0.32 * u + h,
      -3.95 + 6.03 * u + (7.03 - 5.58 * u) * v,
    ];
    const panel = (c, a, b, v = 0, w = 1, h = 0) =>
      skin.face(c, wing(a, v, h), wing(a, w, h), wing(b, w, h), wing(b, v, h));
    panel(body, 0, 1);
    panel(cowl, 0, 1, 0, 1, -0.16);
    for (const v of [0, 1]) trim.face(steel, wing(0, v), wing(1, v), wing(1, v, -0.16), wing(0, v, -0.16));
    panel(ink, 0.68, 0.76, 0, 1, 0.015);
    panel(accent, 0.79, 1, 0, 1, 0.02);
    panel(cowl, 0, 0.68, 0.8, 1, 0.015);
    for (const v of [0.11, 0.79, 0.96]) trim.beam(steel, wing(0.16, v, 0.025), wing(0.97, v, 0.025), 0.016);
    for (const u of [0.38, 0.65, 0.96]) trim.beam(steel, wing(u, 0.1, 0.026), wing(u, 0.98, 0.026), 0.014);
    // Roundels and contrasting wing fences.
    for (const [r, c, i] of [
      [0.54, ink, 0],
      [0.39, pearl, 1],
      [0.27, red, 2],
    ]) {
      trim.cyl(c, ...wing(0.53, 0.5, 0.044 + i * 0.013), r, 0.02, [0, 0, -k * 0.051]);
    }
    trim.box(ink, k * 7.57, 0.01, 2.75, 0.14, 0.21, 2.15);
    lamps.oval(k < 0 ? 0xff2635 : 0x13ffac, k * 7.6, 0.05, 3.72, 0.105, 0.09, 0.23);
    nav.push(glow(group, k < 0 ? 0xff1929 : 0x10ffb8, 1.7, k * 7.61, 0.08, 3.87));
    for (const a of [4.43, 6.28]) {
      trim.box(steel, k * a, -0.25, 1.83, 0.13, 0.73, 1.56);
      skin.hull(body, k * a, [
        [-1.35, 0.018, 0.018, -0.55],
        [-0.55, 0.18, 0.18, -0.55],
        [3.47, 0.18, 0.18, -0.55],
      ]);
      trim.cyl(ink, k * a, -0.55, 3.49, 0.16, 0.05, axis);
      trim.cyl(accent, k * a, -0.55, 0.04, 0.19, 0.22, axis);
      for (const j of [-1, 1])
        trim.face(cowl, [k * a, -0.55, 2.31], [k * a + j * 0.51, -0.55, 3.54], [k * a, -0.55, 3.35]);
    }
    // Swept stabilizers with contrasting tips, rudder and navigation strobes.
    const tail = (u, v) => [k * (1.1 + 3.25 * u), 0.02 - 0.32 * u, 3.02 + 3.14 * u + (3.55 - 2.34 * u) * v];
    for (const [from, to, c] of [
      [0, 0.7, body],
      [0.7, 0.79, ink],
      [0.79, 0.83, pearl],
      [0.83, 1, accent],
    ])
      skin.face(c, tail(from, 0), tail(from, 1), tail(to, 1), tail(to, 0));
    trim.beam(steel, tail(0.12, 0.69), tail(0.99, 0.69), 0.02);
    const fin = (u, v, l = 0) => [
      k * (1.33 + u * 1.04 + l),
      0.56 + 3.16 * u,
      1.48 + 3.46 * u + (4.05 - 2.61 * u) * v,
    ];
    for (const l of [-0.059, 0.059]) {
      for (const [a, b, c] of [
        [0, 0.34, cowl],
        [0.34, 0.59, ink],
        [0.59, 0.65, body],
        [0.65, 0.91, accent],
        [0.91, 1, ink],
      ])
        skin.face(c, fin(a, 0, l), fin(b, 0, l), fin(b, 1, l), fin(a, 1, l));
      trim.beam(steel, fin(0.1, 0.79, l), fin(0.9, 0.78, l), 0.018);
    }
    for (const v of [0, 1])
      trim.face(ink, fin(0, v, -0.06), fin(1, v, -0.06), fin(1, v, 0.06), fin(0, v, 0.06));
    trim.beam(ink, fin(1, 0), fin(1, 1), 0.065);
    for (let i = 0; i < 6; i++) trim.box(ink, k * 1.1, 0.985, i * 0.175 + 1.11, 0.45, 0.022, 0.069);
    trim.beam(accent, [k * 0.75, 1.085, -1.1], [k * 0.84, 0.95, 3.6], 0.064);
  }
  lamps.oval(0xff3823, 0, 1.39, 1, 0.12, 0.09, 0.13);
  group.add(skin.mesh(lacquer), trim.mesh(), lamps.lights());
  return { group, exhaust, nav, plumes };
}

function vessel(fuel) {
  const p = new Parts(),
    l = new Parts(),
    g = new T.Group();
  const side = fuel ? 7.5 : 6.85;
  // Welded hull with a raked bow.
  for (const k of [-1, 1]) {
    const top = [
      [-side, 1.33, k * 3],
      [side - 2, 1.33, k * 3],
      [side, 1.33, 0],
    ];
    const bottom = [
      [-side, -0.58, k * 2.31],
      [side - 2.6, -0.58, k * 2.31],
      [side - 0.75, -0.58, 0],
    ];
    for (let i = 0; i < 2; i++) {
      p.face(fuel ? 0x24343d : 0xbc2816, top[i], top[i + 1], bottom[i + 1], bottom[i]);
      p.beam(pearl, top[i], top[i + 1], 0.104);
    }
    p.face(steel, ...top, [-side, 1.33, 0]);
    for (let i = -5; i <= 4; i += 3) p.cyl(ink, i, 1.1, k * 3, 0.44, 0.21, axis);
  }
  p.box(ink, -side, 0.31, 0, 0.12, 2.04, 5.8);
  if (fuel) {
    p.box(0xe09119, -0.5, 1.52, 0, 12.8, 0.4, 5.9);
    for (const k of [-1, 1]) {
      p.cyl(0xffbe25, 2.94 * k - 0.5, 3.41, 0, 2.41, 3.6);
      for (const y of [2, 4.47]) p.cyl(ink, 2.94 * k - 0.5, y, 0, 2.43, 0.48);
      p.cyl(pearl, 2.94 * k - 0.5, 5.23, 0, 1.91, 0.14);
      p.cyl(steel, 2.94 * k - 0.5, 5.43, 0, 0.65, 0.31);
    }
    glow(g, 0xffb918, 9, 0, 5.7, 0);
  } else {
    p.box(0x8c9999, -1, 2.08, 0, 6, 1.55, 4.9);
    p.box(ink, -1, 3.48, 0, 4.7, 1.38, 4.13);
    p.box(pearl, -1, 4.23, 0, 5.43, 0.24, 4.66);
    for (const i of [-3.27, -1.97, -0.43, 1.29]) p.box(pearl, i, 3.5, 0, 0.14, 1.36, 4.28);
    p.cyl(steel, 3.68, 1.98, 0, 1.21, 1.34);
    p.beam(ink, [4, 2.32, 0], [6.9, 2.68, 0], 0.145);
    p.cyl(steel, -2.6, 5.7, 0, 0.107, 3.2);
    p.box(pearl, -2.6, 6.57, 0, 2, 0.34, 0.26);
    p.box(red, -3.43, 6, 0, 1.6, 0.82, 0.07);
    p.box(red, -5, 1.69, 0, 1.72, 0.7, 4.58);
    l.oval(0xff4522, -2.6, 7.34, 0, 0.18, 0.2, 0.18);
    glow(g, 0xff2900, 3.4, -2.6, 7.3, 0);
  }
  g.add(p.mesh());
  if (!fuel) g.add(l.lights());
  return g;
}
function helicopter() {
  const g = new T.Group(),
    p = new Parts(),
    rotor = new Parts();
  p.oval(0x3a4943, 1, 0, 0, 3.8, 1.79, 1.57);
  p.oval(glass, 2.76, 0.33, 0, 2.22, 1.47, 1.54);
  p.oval(0x52635a, 0, 1.15, 0, 2.47, 0.86, 1.33);
  p.beam(0x3e4d43, [-1, 0, 0], [-7.45, 1.13, 0], 0.48);
  p.face(red, [-7.6, 0.92, 0], [-8.4, 3.15, 0], [-7.2, 3.15, 0], [-6, 0.93, 0]);
  for (const k of [-1, 1]) {
    p.box(ink, 0.72, -2.12, k * 1.21, 5.25, 0.16, 0.18);
    for (const x of [-0.75, 2]) p.beam(steel, [x, -0.66, k], [x, -2.1, k * 1.21], 0.106);
    p.box(red, 0.33, -0.04, k * 1.47, 1.48, 0.53, 0.28);
  }
  p.cyl(ink, 0.25, 2.24, 0, 0.21, 1);
  for (let i = 0; i < 2; i++) {
    rotor.box(ink, 0, 0, 0, 14.7, 0.09, 0.33, [0, (Math.PI / 2) * i, 0]);
    p.box(ink, -7.4, 1.3, 0.5, 0.13, 2.81, 0.1, [0, 0, (i * Math.PI) / 2 + 0.46]);
  }
  const blades = rotor.mesh();
  blades.position.set(0.25, 2.7, 0);
  blades.name = 'rotor';
  g.add(p.mesh(), blades);
  glow(g, 0xff1200, 3, -7.43, 3.15, 0);
  return g;
}

export function contactModels() {
  const jet = fighter(false).group;
  jet.rotation.y = Math.PI;
  return { boat: vessel(false), fuel: vessel(true), helicopter: helicopter(), jet };
}

export function bridge() {
  const g = new T.Group(),
    p = new Parts(),
    lamps = new Parts(),
    piers = new Parts();
  const rust = 0xc63d20,
    sunlit = 0xf35b2c,
    shadow = 0x722917;
  p.box(0x4a5154, 0, 19, 0, 274, 1.1, 10.6);
  for (let i = -120; i <= 120; i += 6) p.box(pearl, i, 19.58, 0, 3, 0.05, 0.22);
  for (const k of [-1, 1]) {
    for (const x of [k * 40, k * 84]) {
      const main = Math.abs(x) === 40;
      piers.box(0x8a8780, x, 9, 0, 4, 19, 10);
      piers.box(0x4b5256, x, 1.12, 0, 5.5, 2.6, 11.4);
      piers.box(0xa1a5a3, x, 16.91, 0, 7, 2.42, 11.86);
      for (let i = 0; i < 4; i++) piers.box(i % 2 ? ink : 0xffbc33, x, 3.75 + 1.3 * i, 5.06, 4, 0.96, 0.19);
      if (!main) continue;
      for (const j of [-1, 1]) {
        p.box(rust, x, 31, j * 5.21, 2.18, 30, 1.64);
        p.box(shadow, x, 44.4, j * 5.21, 2.72, 1.12, 2.05);
        lamps.oval(0xff4520, x, 46.5, j * 5.21, 0.45, 0.51, 0.45);
      }
      for (const y of [33, 43]) {
        p.box(rust, x, y, 0, 2, 1.2, 10.62);
        p.beam(shadow, [x, y, -5.3], [x, y - 8, 5.3], 0.49);
        p.beam(rust, [x, y, 5.3], [x, y - 8, -5.3], 0.5);
      }
    }
    const z = 5.27 * k;
    for (const y of [17.98, 20.3]) p.box(rust, 0, y, z, 272, 0.66, 0.72);
    for (let i = -128; i < 128; i += 4) p.beam(shadow, [i, 18, z], [i + 2, 20.3, z], 0.23);
    const cable = (x) =>
      Math.abs(x) < 40 ? 25 + 19 * (x / 40) ** 2 : 23 + 21 * ((84 - Math.abs(x)) / 44) ** 2;
    for (let x = -84; x < 84; x += 4) {
      p.beam(sunlit, [x, cable(x), z], [x + 4, cable(x + 4), z], 0.465);
      p.beam(rust, [x, cable(x), z], [x, 20.25, z], 0.137);
      if (x % 12 === 0) lamps.oval(0xffd88a, x, 20.87, z, 0.32, 0.31, 0.31);
    }
  }
  const deck = new T.Group();
  deck.add(p.mesh(), lamps.lights());
  deck.name = 'deck';
  g.add(deck, piers.mesh());
  for (const k of [-1, 1]) {
    glow(deck, 0xff431b, 6, k * 40, 46, 5.5);
    glow(g, 0xffad26, 5, k * 40, 12, 5.5);
  }
  return g;
}

export function island() {
  const g = new T.Group(),
    p = new Parts(),
    stone = new T.DodecahedronGeometry(1, 0);
  p.add(stone, 0x6b685a, 0, 0.1, 0, 11, 5.34, 16);
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      r = i / 15;
    p.add(
      stone,
      i % 2 ? 0x77756c : 0x4d514c,
      Math.cos(a) * r * 8,
      2.6,
      Math.sin(a) * r * 12,
      4,
      7 - r * 6,
      4,
      [a, a * 0.3, a * 0.61],
    );
  }
  for (let i = 0; i < 5; i++) p.cyl(i % 2 ? pearl : red, 0, 6.2 + i * 1.84, 0, 1.4, 1.88);
  p.cyl(ink, 0, 14.7, 0, 1.8, 0.67);
  g.add(p.mesh());
  glow(g, 0xff490d, 9, 0, 15.5, 0);
  return g;
}

// Timber boathouse, floating dock and mooring posts. Origin is the waterline.
export function lodge() {
  const g = new T.Group(),
    p = new Parts(),
    l = new Parts();
  p.box(0x695343, 1, 1.44, 0, 14, 0.51, 22);
  p.box(0x82684a, -6, 1.24, -8, 15, 0.5, 3.4);
  for (const z of [-10, -3, 3, 10]) for (const x of [-5, 1, 6]) p.cyl(0x463326, x, 1, z, 0.24, 3.8);
  p.box(0x723618, 2, 4.21, 0, 9, 5, 14);
  for (const z of [-5, -2, 2, 5]) {
    p.box(0xdfc599, -2.56, 4.4, z, 0.16, 2.75, 2.34);
    l.box(0xffcc71, -2.68, 4.4, z, 0.14, 2.26, 1.93);
    p.box(ink, -2.78, 4.4, z, 0.13, 2.29, 0.15);
  }
  for (const k of [-1, 1]) {
    p.box(0x313e44, 2 + k * 2.64, 7.97, 0, 6.42, 0.56, 16, [0, 0, -k * 0.52]);
    p.face(0x793917, [-2.5, 6.66, k * 7], [6.5, 6.66, k * 7], [2, 9.63, k * 7]);
    p.box(0x522b13, 2, 4, k * 7, 3.54, 4.6, 0.15);
  }
  p.box(0x635d56, 4, 9, 4, 1.27, 3.5, 1.25);
  g.add(p.mesh(), l.lights());
  return g;
}
