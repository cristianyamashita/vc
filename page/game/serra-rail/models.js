// All distances are in model metres. Rolling stock faces local +X.
window.Serra = (() => {
  const T = THREE;
  const fleet = [
    { name: 'Aurora E6', number: '006', max: 140, mass: 258, accel: 12, spec: 'electric' },
    { name: 'Brasa 12', number: '012', max: 90, mass: 283, accel: 9, spec: 'steam' },
    { name: 'Shinkansen E5', number: 'E5', max: 320, mass: 229, accel: 24, spec: 'highSpeed' },
    { name: 'Minério D9', number: '009', max: 110, mass: 446, accel: 7, spec: 'diesel' },
    { name: 'Azul L4', number: '004', max: 125, mass: 171, accel: 16, spec: 'metro' },
  ];
  const vec = (x, y, z) => new T.Vector3(x, y, z);
  // Seat coordinates are local to the locomotive (+X forward, +Z to the right).
  const seats = [
    { eye: vec(6.3, 3.36, 0), fov: 42, tilt: 0 },
    { eye: vec(-4.35, 3.76, -1.21), fov: 56, tilt: 0 },
    { eye: vec(0.94, 3.59, 0), fov: 56, tilt: 0.18 },
    { eye: vec(4.15, 3.22, 0), fov: 54, tilt: 0.1 },
    { eye: vec(6.3, 3.36, 0), fov: 42, tilt: 0 },
  ];
  const color = (value) => new T.Color(value);
  const paint = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.46,
    metalness: 0.22,
    side: T.DoubleSide,
  });
  const alloy = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.7, roughness: 0.26, side: T.DoubleSide });
  // The reflected tree line slides across each pane as the car rounds bends.
  const glazing = new T.ShaderMaterial({
    uniforms: {
      skyLight: { value: color(0x87acb3) },
      horizon: { value: color(0x344957) },
      tint: { value: color(0x15252c) },
    },
    vertexShader: `
      varying vec3 vNormal,vWorld;
      varying float pane;
      void main() {
        vWorld=(modelMatrix*vec4(position,1.)).xyz;
        vNormal=mat3(modelMatrix)*normal;
        pane=position.y;
        gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
      }
    `,
    fragmentShader: `
      uniform vec3 skyLight,horizon,tint;
      varying vec3 vWorld,vNormal;
      varying float pane;
      float hash(float x){return fract(sin(x*747.2)*4257.9);}
      void main(){
        vec3 incident=normalize(vWorld-cameraPosition);
        vec3 dir=reflect(incident,normalize(vNormal));
        float h=(pane-2.)*.76;
        float s=atan(dir.x,dir.z)*70.+vWorld.x*.48+vWorld.z*.51;
        float ridge=.085+.13*hash(floor(s))+.09*(1.-abs(fract(s)*2.-1.))+.034*hash(floor(s*17.));
        float fresnel=pow(1.-abs(dot(incident,normalize(vNormal))),2.);
        vec3 reflection=mix(horizon,skyLight,smoothstep(.12,1.28,h+.18*dir.y));
        float shine=pow(.5+.5*cos(s*.21),7.)*.17;
        reflection*=.72+shine+fresnel;
        vec3 col=mix(tint,reflection,smoothstep(ridge-.015,ridge+.02,h));
        col*=1.-.49*smoothstep(.4,.91,abs(dir.y));
        col+=vec3(.014,.018,.02)*step(2.98,pane)+.007*hash(floor(s*119.));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }
    `,
  });
  function glassLight(time) {
    const [sky, horizon, tint] = [
      [0x7298ad, 0x223848, 0x0d1720],
      [0xffd494, 0x865034, 0x331e1b],
      [0x4a687e, 0x182734, 0x0a1217],
      [0xb08054, 0x6a3f2d, 0x2f2420],
    ][time];
    glazing.uniforms.skyLight.value.set(sky);
    glazing.uniforms.horizon.value.set(horizon);
    glazing.uniforms.tint.value.set(tint);
  }
  const matte = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const unitBox = new T.BoxGeometry();
  const cylinders = new Map();
  const up = vec(0, 1, 0);
  const tmp = vec(),
    rotation = new T.Quaternion();

  // Bake small details into a single draw call per object.
  class Batch {
    constructor() {
      this.vertices = [];
      this.colors = [];
      this.indices = [];
    }
    quad(a, b, c, d, tint) {
      const start = this.vertices.length / 3;
      const col = color(tint);
      for (const v of [a, b, c, d]) {
        this.vertices.push(v.x, v.y, v.z);
        this.colors.push(col.r, col.g, col.b);
      }
      this.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
    }
    add(geometry, origin, size, q, tint) {
      const points = geometry.attributes.position;
      const start = this.vertices.length / 3;
      const col = color(tint);
      for (let i = 0; i < points.count; i++) {
        tmp.fromBufferAttribute(points, i).multiply(size).applyQuaternion(q).add(origin);
        this.vertices.push(tmp.x, tmp.y, tmp.z);
        this.colors.push(col.r, col.g, col.b);
      }
      for (const i of geometry.index.array) this.indices.push(start + i);
    }
    box(x, y, z, w, h, d, tint, yaw = 0, roll = 0) {
      rotation.setFromEuler(new T.Euler(0, yaw, roll, 'YXZ'));
      this.add(unitBox, vec(x, y, z), vec(w, h, d), rotation, tint);
    }
    rod(a, b, r, tint, n = 8, top = 1) {
      const key = n + '/' + top;
      if (!cylinders.has(key)) cylinders.set(key, new T.CylinderGeometry(top, 1, 1, n));
      const delta = b.clone().sub(a);
      const len = delta.length();
      rotation.setFromUnitVectors(up, delta.normalize());
      this.add(cylinders.get(key), a.clone().lerp(b, 0.5), vec(r, len, r), rotation, tint);
    }
    mesh(material = matte) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.vertices, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
      g.setIndex(this.indices);
      g.computeVertexNormals();
      const mesh = new T.Mesh(g, material);
      mesh.castShadow = mesh.receiveShadow = true;
      return mesh;
    }
  }

  const iron = 0x151b20,
    steel = 0x62707b,
    rail = 0xc5c9c7,
    glass = 0x18374c;
  const ivory = 0xfff4d7,
    navy = 0x123449,
    gold = 0xffae21,
    red = 0xab3135;
  function base(b, length) {
    b.box(0, 0.95, 0, length, 0.36, 2.68, iron);
    b.box(0, 0.59, 0, 4.9, 0.54, 1.98, 0x414b53);
    for (const s of [-1, 1]) {
      const x = s * (length / 2 - 2.85);
      b.box(x, 0.65, 0, 4, 0.42, 2.25, iron);
      b.box(s * (length / 2 + 0.2), 0.94, 0, 0.85, 0.25, 0.38, iron);
      for (const side of [-1, 1]) {
        b.box(x, 0.62, side * 1.15, 3.65, 0.24, 0.13, 0x23282a);
        b.box(x, 0.86, side * 1.26, 3.55, 0.12, 0.13, 0x101116);
        b.box(x, 0.44, side * 1.24, 1.79, 0.13, 0.13, 0x303535);
        for (let k = -2; k < 3; k++) {
          b.box(k * 0.85, 0.54, side * 1.02, 0.8, 0.56, 0.24, 0x1a2228);
          for (let j = 0; j < 5; j++) b.box(k * 0.85, 0.41 + j * 0.064, side * 1.15, 0.56, 0.021, 0.05, 0x3b4044);
        }
        for (const dx of [-1.17, 1.17]) {
          const wheel = (r, z, w, c) => b.rod(vec(x + dx, 0.46, z * side), vec(x + dx, 0.46, (z + w) * side), r, c, 16);
          wheel(0.46, 0.79, 0.18, iron);
          wheel(0.425, 0.97, 0.04, steel);
          wheel(0.37, 1.01, 0.04, iron);
          wheel(0.18, 1.05, 0.24, 0x505b61);
          wheel(0.115, 1.29, 0.03, 0x282d31);
          wheel(0.064, 1.32, 0.03, steel);
          b.box(x + dx, 0.69, side * 1.24, 0.57, 0.2, 0.09, 0x333b41);
          for (let j = 0; j < 4; j++) b.box(x + dx + (j - 1.5) * 0.13, 0.71, side * 1.3, 0.046, 0.046, 0.06, 0x929994);
          b.box(x + dx * 0.52, 0.635, side * 1.28, 0.24, 0.4, 0.23, 0x0f1315);
          for (let j = 0; j < 4; j++) b.box(x + dx * 0.54, 0.48 + j * 0.095, side * 1.28, 0.29, 0.039, 0.27, 0x44494c);
        }
      }
    }
  }

  // Rolled corners on the coachwork, with a separate brushed metal roof.
  function shell(b, levels) {
    let previous;
    for (const [y, x, z, tint, r = 0.295] of levels) {
      const edge = [];
      for (let quadrant = 0; quadrant < 4; quadrant++) {
        const cx = (quadrant === 0 || quadrant === 3 ? 1 : -1) * (x - r);
        const cz = (quadrant < 2 ? -1 : 1) * (z - r);
        for (let k = 0; k <= 7; k++) {
          const a = (quadrant + k / 7) * Math.PI * 0.5;
          edge.push(vec(cx + Math.cos(a) * r, y, cz - Math.sin(a) * r));
        }
      }
      if (previous)
        edge.forEach((v, i) => {
          const next = (i + 1) % edge.length;
          b.quad(previous[i], previous[next], edge[next], v, tint);
        });
      previous = edge;
    }
    for (let i = 1; i < previous.length - 1; i++)
      b.quad(previous[0], previous[i], previous[i + 1], previous[0], levels.at(-1)[3]);
  }

  function roof(length, height, width) {
    const b = new Batch();
    const rows = [[height, length, width]];
    for (let j = 1; j <= 10; j++) {
      const a = (j * Math.PI) / 20;
      rows.push([
        height + 0.37 * Math.sin(a),
        length - 0.25 * (1 - Math.cos(a)),
        width - 0.42 * (1 - Math.cos(a)),
        0x727d85,
      ]);
    }
    shell(b, rows);
    const roof = b.mesh(alloy);
    // Share normals where the radiused corners meet the long sides.
    const { position, normal } = roof.geometry.attributes;
    const normals = new Map(),
      ids = [];
    for (let i = 0; i < position.count; i++) {
      const key = [position.getX(i), position.getY(i), position.getZ(i)].map((x) => Math.round(x * 1000)).join(',');
      if (!normals.has(key)) normals.set(key, vec(0, 0, 0));
      ids.push(normals.get(key).add(vec().fromBufferAttribute(normal, i)));
    }
    ids.forEach((n, i) => {
      n.normalize();
      normal.setXYZ(i, n.x, n.y, n.z);
    });
    return roof;
  }

  function sign(parent, text, w, h, x, y, z, yaw, ink, bg, logo = false) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = Math.round((canvas.width * h) / w);
    const ctx = canvas.getContext('2d');
    if (bg) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, canvas.height);
    }
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 ' + Math.floor(canvas.height * 0.87) + 'px Arial, sans-serif';
    if (logo) {
      ctx.beginPath();
      ctx.moveTo(9, canvas.height * 0.85);
      ctx.lineTo(78, canvas.height * 0.1);
      ctx.lineTo(105, canvas.height * 0.42);
      ctx.lineTo(125, canvas.height * 0.24);
      ctx.lineTo(178, canvas.height * 0.85);
      ctx.lineTo(131, canvas.height * 0.85);
      ctx.lineTo(78, canvas.height * 0.43);
      ctx.lineTo(42, canvas.height * 0.85);
      ctx.fill();
    }
    ctx.fillText(text, logo ? 339 : 256, canvas.height * 0.56, logo ? 310 : 482);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const board = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false })
    );
    board.position.set(x, y, z);
    board.rotation.y = yaw;
    board.name = text;
    parent.add(board);
    return board;
  }

  function carriage(second) {
    const b = new Batch();
    const panes = new Batch();
    const band = second ? red : navy,
      trim = second ? navy : gold;
    base(b, 17.5);
    shell(b, [
      [1, 8.75, 1.45],
      [1.23, 8.75, 1.45, band],
      [1.87, 8.75, 1.45, ivory],
      [2, 8.75, 1.45, trim],
      [3.32, 8.75, 1.45, band],
      [3.51, 8.75, 1.45, ivory],
      [3.54, 8.75, 1.45, iron],
    ]);
    for (const s of [-1, 1]) {
      b.box(s * 8.87, 2.25, 0, 0.24, 2.58, 1.86, iron);
      b.box(s * 4.25, 3.94, 0, 2.65, 0.128, 1.63, steel);
      for (let j = 0; j < 19; j++) b.box(s * (3.13 + j * 0.12), 4.01, 0, 0.047, 0.03, 1.38, iron);
      for (let j = -2; j <= 2; j++) b.box(s * 8.915 + j * 0.038, 2.25, 0, 0.021, 2.66, 1.96, 0x333531);
      for (let j = -4; j <= 4; j++) {
        const x = j * 1.48;
        b.box(x, 2.69, s * 1.46, 1.446, 1.18, 0.034, 0x82827b);
        b.box(x, 2.69, s * 1.48, 1.393, 1.134, 0.04, 0x0e1720);
        panes.box(x, 2.69, s * 1.503, 1.32, 1.04, 0.025, glass);
        b.box(x, 3.037, s * 1.52, 1.39, 0.035, 0.02, 0x151c24);
        b.box(x, 3.06, s * 1.521, 1.39, 0.019, 0.02, 0xb9bdb9);
        b.box(x, 2.16, s * 1.521, 1.32, 0.03, 0.02, 0x726f67);
      }
      b.box(0, 1.315, s * 1.453, 16.85, 0.035, 0.02, gold);
      for (const d of [-1, 1]) {
        b.box(d * 7.57, 2.25, s * 1.456, 1.3, 2.49, 0.045, 0x0f1d28);

        for (let j = 0; j < 3; j++) b.box(d * 7.57, 0.56 + j * 0.187, s * 1.36, 1.28, 0.055, 0.35, steel);
        b.box(d * 8.23, 2.12, s * 1.484, 0.044, 2.4, 0.044, rail);
        b.box(d * 6.86, 2.12, s * 1.484, 0.044, 2.4, 0.044, rail);
      }
    }
    const obj = b.mesh(paint);
    obj.add(roof(8.75, 3.54, 1.45), panes.mesh(glazing));
    for (const s of [-1, 1]) {
      sign(
        obj,
        fleet[Number(second)].name + '    •    INTERCITY',
        3.4,
        0.26,
        0,
        1.61,
        s * 1.46,
        s > 0 ? 0 : Math.PI,
        '#17304a'
      );
      sign(obj, '2', 0.33, 0.32, s * 8.335, 3.08, s * 1.46, s > 0 ? 0 : Math.PI, '#fff5d7');
    }
    return obj;
  }

  function electric() {
    const group = new T.Group(),
      b = new Batch();
    const panes = new Batch();
    base(b, 14.6);
    shell(b, [
      [1, 7.3, 1.49],
      [1.37, 7.43, 1.49, navy],
      [1.49, 7.5, 1.49, ivory],
      [2.31, 7.5, 1.49, gold],
      [2.46, 7.47, 1.49, ivory],
      [3.61, 7.04, 1.49, navy],
      [3.75, 6.98, 1.46, gold],
      [3.78, 6.98, 1.46, iron],
    ]);
    for (const s of [-1, 1]) {
      // Cab glazing, marker lights, buffers and steps
      b.box(s * 7.31, 3.04, 0, 0.12, 1.06, 2.44, iron, 0, s * 0.35);
      for (const d of [-1, 1]) {
        panes.box(s * 7.36, 3.06, d * 0.588, 0.065, 0.89, 1.07, 0x2d5061, 0, s * 0.35);
        b.rod(vec(s * 7.57, 2.61, d * 0.97), vec(s * 7.4, 3, d * 0.21), 0.022, iron);
        b.box(s * 7.52, 1.84, d * 0.86, 0.105, 0.38, 0.64, navy);
        b.box(s * 7.38, 0.83, d * 0.95, 0.6, 0.25, 0.4, steel);
        b.box(s * 7.68, 0.83, d * 0.95, 0.1, 0.38, 0.5, iron);
        b.box(d * 6.23, 3.03, s * 1.5, 1.05, 1.02, 0.04, iron);
        panes.box(d * 6.23, 3.03, s * 1.528, 0.9, 0.87, 0.02, 0x34556a);
        b.box(d * 5, 2.4, s * 1.5, 1.15, 2.53, 0.055, 0x293c44);
        b.box(d * 5, 2.4, s * 1.54, 1.03, 2.42, 0.036, gold);
        b.box(d * 5, 3, s * 1.57, 0.84, 0.98, 0.035, iron);
        panes.box(d * 5, 3, s * 1.59, 0.74, 0.876, 0.015, glass);
        b.box(d * 6.23, 3.03, s * 1.548, 0.039, 0.89, 0.021, iron);
        b.box(d * 6.86, 2.97, s * 1.58, 0.11, 0.43, 0.18, iron);
        b.box(d * 5, 1.45, s * 1.585, 0.97, 0.051, 0.02, ivory);
        b.box(d * 4.375, 2.37, s * 1.499, 0.025, 2.53, 0.028, 0x393d3e);
        b.box(d * 4.29, 2.37, s * 1.499, 0.016, 2.53, 0.03, 0x65605b);
        b.rod(vec(d * 4.405, 1.05, s * 1.59), vec(d * 4.405, 2.36, s * 1.59), 0.02, rail);
        for (let j = 0; j < 3; j++) b.box(d * 5.453, 1.62 + j * 0.801, s * 1.565, 0.068, 0.13, 0.049, steel);
        for (let j = 0; j < 6; j++) b.box(d * (2.61 + j * 0.285), 1.568, s * 1.495, 0.028, 0.025, 0.019, 0x755236);
        b.box(d * 3.365, 2.073, s * 1.509, 1.35, 0.069, 0.048, 0xcc8212);
        for (let j = 0; j < 3; j++) b.box(d * (2.85 + j * 0.5), 2.129, s * 1.54, 0.059, 0.083, 0.055, 0xcaba92);
        b.rod(vec(s * 7.55, 1.85, d * 0.87), vec(s * 7.61, 1.85, d * 0.87), 0.197, steel, 18);
        b.rod(vec(s * 7.62, 1.85, d * 0.87), vec(s * 7.632, 1.85, d * 0.87), 0.159, iron, 18);
        b.rod(vec(7.54 * s, 0.96, d * 0.528), vec(7.83 * s, 0.86, d * 0.528), 0.078, red);
        b.rod(vec(7.83 * s, 0.86, d * 0.528), vec(7.74 * s, 0.38, d * 0.46), 0.061, iron);
        b.rod(vec(7.74 * s, 0.38, d * 0.46), vec(7.56 * s, 0.44, d * 0.37), 0.048, iron);
        b.box(7.46 * s, 1.29, d * 0.67, 0.078, 0.043, 1.07, steel);
        b.rod(vec(7.71 * s, 0.81, d * 0.95), vec(7.767 * s, 0.81, d * 0.95), 0.227, iron, 16);
        b.box(d * 3.34, 1.77, s * 1.51, 1.42, 0.321, 0.023, 0x18232d);
        b.box(d * 4.69, 2.22, s * 1.59, 0.2, 0.05, 0.07, iron);
        for (let j = 0; j < 3; j++) b.box(d * 5, 0.54 + j * 0.25, s * 1.4, 0.95, 0.06, 0.34, steel);
        b.rod(vec(d * 5.62, 1.1, s * 1.57), vec(d * 5.62, 2.35, s * 1.57), 0.029, rail);
        b.box(d * 3.33, 3.05, s * 1.5, 1.51, 0.74, 0.053, iron);
        for (let j = 0; j < 10; j++) b.box(d * 3.33, 2.742 + j * 0.068, s * 1.54, 1.49, 0.029, 0.031, steel);
        for (let k = -1; k <= 1; k++) b.box(d * 3.33 + k * 0.45, 3.05, s * 1.565, 0.033, 0.74, 0.028, iron);
        if (d > 0) b.box(0, 3.518, s * 1.495, 8.52, 0.12, 0.031, iron);
        if (d > 0) for (let k = -13; k <= 13; k++) b.box(k * 0.302, 3.518, s * 1.52, 0.017, 0.126, 0.03, steel);
      }
      b.box(s * 7.18, 0.7, 0, 0.24, 0.62, 2.65, navy);
      b.box(s * 7.16, 3.66, 0, 0.22, 0.24, 0.76, iron);
      sign(group, fleet[0].name, 1.06, 0.244, s * 7.524, 1.91, 0, (s * Math.PI) / 2, '#132b3b');
      sign(group, '1', 0.245, 0.245, s * 6.28, 1.72, s * 1.502, s > 0 ? 0 : Math.PI, '#0c1e30');
      sign(group, '▰   ▰   ▰    12.4 t     06   •   SR', 3.1, 0.13, 0, 1.23, s * 1.504, s > 0 ? 0 : Math.PI, '#eee9c7');
      sign(group, fleet[0].name, 4.39, 0.83, 0, 2.943, s * 1.5, s > 0 ? 0 : Math.PI, '#fff9e6', null, true);
      sign(group, 'SR   •   140 km/h', 1.24, 0.203, -s * 3.34, 1.77, s * 1.533, s > 0 ? 0 : Math.PI, '#f7e6be');
      sign(group, fleet[0].number, 1.22, 0.23, s * 3.34, 1.77, s * 1.533, s > 0 ? 0 : Math.PI, '#f7e6be');
      b.box(s * 7.62, 0.825, 0, 0.51, 0.344, 0.34, iron);
      b.box(s * 7.89, 0.835, 0, 0.33, 0.244, 0.62, 0x151619);
      b.box(0, 1.152, s * 1.496, 14.02, 0.033, 0.043, steel);
      b.box(0, 2.326, s * 1.492, 8.65, 0.022, 0.02, 0xfbe6b1);
      b.box(0, 3.768, s * 1.5, 13.54, 0.048, 0.1, steel);
      b.box(s * 3.82, 4.18, 0, 2.78, 0.18, 1.8, iron);
      for (let i = 0; i < 28; i++) b.box(s * (2.54 + i * 0.094), 4.29, 0, 0.046, 0.062, 1.71, steel);
      for (const x of [-5.5, -1.78, 1.82, 5.5]) {
        b.box(x, 4.143, 0, 0.032, 0.021, 2.1, 0x495254);
        for (let n = 0; n < 4; n++)
          b.rod(vec(x, 4.184 + n * 0.083, s * 0.81), vec(x, 4.23 + n * 0.083, s * 0.81), 0.109, 0x502e1b, 12);
      }
      b.rod(vec(-5.5, 4.465, s * 0.81), vec(5.5, 4.465, s * 0.81), 0.024, 0xb17c4c);
      b.rod(vec(-3.88, 5.9, 1.1 * s), vec(-3.88, 5.68, 1.3 * s), 0.038, iron);
      b.rod(vec(-3.49, 5.67, s * 0.72), vec(-2.71, 4.83, s * 0.43), 0.023, 0x4c2718);
      b.rod(vec(-4, 4.35, s * 0.52), vec(-1.9, 5.11, s * 0.38), 0.059, 0xa0321d);
      b.rod(vec(-1.9, 5.11, s * 0.38), vec(-3.88, 5.87, s * 0.87), 0.046, iron);
      b.rod(vec(-4.8, 4.18, s * 0.94), vec(4.8, 4.18, s * 0.94), 0.042, 0xa05636);
      for (const x of [-4, -2, 2, 4]) b.rod(vec(x, 4.05, s * 0.94), vec(x, 4.35, s * 0.94), 0.125, iron);
    }
    b.box(-3.88, 5.9, 0, 0.26, 0.08, 2.28, iron);
    b.box(0.76, 4.22, 0, 2.35, 0.3, 1.38, steel);
    group.add(b.mesh(paint), panes.mesh(glazing), roof(6.98, 3.78, 1.46));
    return group;
  }

  // These are parts of the exterior model which the driver sees through the glass.
  function nose(mesh) {
    mesh.userData.fromCab = true;
    return mesh;
  }

  function steam() {
    const b = new Batch(),
      boiler = new Batch(),
      group = new T.Group();
    base(b, 14.6);
    b.box(0, 1.2, 0, 14.8, 0.29, 2.95, red);
    boiler.rod(vec(-4.4, 2.32, 0), vec(6.9, 2.32, 0), 1.03, 0x27323a, 24);
    boiler.rod(vec(6.9, 2.32, 0), vec(7.18, 2.32, 0), 0.87, iron, 24);
    boiler.rod(vec(7.18, 2.32, 0), vec(7.25, 2.32, 0), 0.39, gold, 24);
    for (let i = -3; i < 7; i += 1.5) boiler.rod(vec(i, 2.32, 0), vec(i + 0.093, 2.32, 0), 1.055, 0xbb8b44, 24);
    boiler.rod(vec(5.5, 3.22, 0), vec(5.5, 4.6, 0), 0.35, iron, 14, 1.54);
    boiler.rod(vec(5.5, 4.37, 0), vec(5.5, 4.56, 0), 0.59, 0xbb8b44, 14);
    boiler.rod(vec(1, 3, 0), vec(1, 3.94, 0), 0.53, 0xbf8a3c, 14, 0.78);
    b.box(-5.33, 2.55, 0, 3.8, 2.54, 2.89, red);
    b.box(-5.33, 3.96, 0, 4.22, 0.25, 3.1, iron);
    const rods = new Batch(),
      panes = new Batch();
    boiler.rod(vec(-1.45, 3.2, 0), vec(-1.45, 3.78, 0), 0.46, iron, 18, 0.86);
    boiler.rod(vec(-1.45, 3.78, 0), vec(-1.45, 3.87, 0), 0.41, 0xbd8a45, 18, 0.72);
    boiler.rod(vec(5.5, 3.17, 0), vec(5.5, 3.45, 0), 0.68, iron, 20, 0.82);
    b.box(-5.33, 4.13, 0, 1.2, 0.15, 1.6, steel);
    for (let j = 0; j < 20; j++) {
      const phi = j * Math.PI * 0.1;
      b.rod(
        vec(7.18, 2.32 + 0.77 * Math.cos(phi), 0.77 * Math.sin(phi)),
        vec(7.228, 2.32 + 0.77 * Math.cos(phi), 0.77 * Math.sin(phi)),
        0.041,
        steel,
        6
      );
    }
    b.rod(vec(7.25, 2.32, 0), vec(7.3, 2.32, 0), 0.32, 0x361b1b, 18);
    sign(group, fleet[1].number, 0.44, 0.32, 7.305, 2.32, 0, Math.PI * 0.5, '#ffefab');
    b.box(7.42, 1.01, 0, 0.21, 0.53, 2.93, red);
    for (const s of [-1, 1]) {
      b.box(7.3, 1.53, s * 0.87, 0.34, 0.62, 0.18, iron);
      b.rod(vec(7.15, 1.85, s * 0.87), vec(7.59, 1.85, s * 0.87), 0.237, iron, 14);
      b.rod(vec(7.59, 1.85, s * 0.87), vec(7.642, 1.85, s * 0.87), 0.187, 0xad8c53, 14);
      b.rod(vec(7.48, 0.98, s * 0.97), vec(7.85, 0.98, s * 0.97), 0.153, iron, 12);
      b.rod(vec(7.85, 0.98, s * 0.97), vec(7.97, 0.98, s * 0.97), 0.253, steel, 16);
      b.rod(vec(4.55, 0.964, s * 1.14), vec(5.83, 0.964, s * 1.14), 0.389, iron, 16);
      b.rod(vec(5.82, 0.964, s * 1.14), vec(5.915, 0.964, s * 1.14), 0.362, steel, 16);
      boiler.box(1.88, 1.75, s * 1.17, 10.75, 0.13, 0.62, iron);
      boiler.box(1.88, 1.75, s * 1.49, 10.75, 0.055, 0.02, ivory);
      boiler.rod(vec(-3.74, 2.15, s * 1.14), vec(5.18, 2.15, s * 1.14), 0.076, 0xad603a);
      boiler.rod(vec(5.18, 2.15, s * 1.14), vec(5.79, 1.57, s * 1.14), 0.076, 0xad603a);
      for (let j = 0; j < 7; j++) {
        boiler.rod(vec(j * 1.5 - 3, 2.49, s * 0.97), vec(j * 1.5 - 3, 2.49, s * 1.17), 0.056, steel);
        boiler.box(j * 1.5 - 3, 2.15, s * 1.13, 0.063, 0.214, 0.21, steel);
      }
      for (let j = 0; j < 4; j++) b.box(-6.62, 0.58 + j * 0.201, s * 1.47, 0.84, 0.065, 0.27, steel);
      b.box(-6.98, 2.37, s * 1.488, 0.055, 2.29, 0.054, gold);
      b.box(-5.33, 1.454, s * 1.455, 3.74, 0.052, 0.045, ivory);
      b.box(-5.33, 3.768, s * 1.455, 3.74, 0.043, 0.045, gold);
      b.box(-5.33, 3.05, s * 1.46, 2.95, 1.25, 0.075, ivory);
      for (let i = -1; i <= 1; i++) panes.box(-5.33 + i * 0.95, 3.05, s * 1.51, 0.83, 1.11, 0.074, glass);
      boiler.rod(vec(-4, 2.48, s * 1.14), vec(6.8, 2.48, s * 1.14), 0.045, gold);
      for (let i = -2; i <= 2; i++) {
        b.rod(vec(i * 1.75, 0.83, s * 1.12), vec(i * 1.75, 0.83, s * 1.34), 0.815, iron, 20);
        b.rod(vec(i * 1.75, 0.83, s * 1.34), vec(i * 1.75, 0.83, s * 1.37), 0.69, red, 20);
        const spokes = new Batch();
        for (let j = 0; j < 6; j++) spokes.box(0, 0, 0, 1.31, 0.066, 0.05, steel, 0, (j * Math.PI) / 6);
        const wheel = spokes.mesh(paint);
        wheel.position.set(i * 1.75, 0.83, s * 1.39);
        wheel.name = 'wheel';
        group.add(wheel);
      }
      rods.box(0, 0.83, s * 1.46, 7.4, 0.15, 0.15, rail);
      for (let j = -2; j <= 2; j++) rods.box(j * 1.75, 0.83, s * 1.5, 0.26, 0.25, 0.16, steel);
      sign(group, fleet[1].name, 2.41, 0.52, -5.33, 1.94, s * 1.46, s > 0 ? 0 : Math.PI, '#ffdf9e');
    }
    group.add(b.mesh(paint), nose(boiler.mesh(paint)), panes.mesh(glazing));
    const linkage = rods.mesh(paint);
    group.add(linkage);
    const wheels = group.children.filter((part) => part.name === 'wheel');
    group.userData.turn = (angle) => {
      for (const wheel of wheels) wheel.rotation.z = angle;
      linkage.position.set(0.4 * Math.cos(angle), 0.4 * Math.sin(angle), 0);
    };
    return group;
  }

  // Use the very same triangles as the cab shell. The perimeter is cut in
  // car coordinates, so it wraps over the shoulders without intersecting
  // the body or leaving a gap down the middle of the windscreen.
  const cabGlass = new T.ShaderMaterial({
    uniforms: glazing.uniforms,
    extensions: { derivatives: true },
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    vertexShader: `
      varying vec3 local, outward, world;
      void main() {
        local = position;
        outward = mat3(modelMatrix) * normal;
        world = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * (modelViewMatrix * vec4(position, 1.));
      }
    `,
    fragmentShader: `
      uniform vec3 skyLight, horizon, tint;
      varying vec3 local, outward, world;
      // Rounded intersection of two edges, in model metres.
      float joinEdges(float a, float b, float radius) {
        float t = max(radius - abs(a - b), 0.);
        return min(a,b) - .25*t*t/radius;
      }
      void main() {
        float x = local.x, y = local.y, z = abs(local.z);
        float sill = y - 2.44 - .10*smoothstep(-.2,2.6,x);
        float pillar = x - .15 - .22*z*z - .37*(3.63-y);
        // Sweep the bottom edge back around the nose into the side windows.
        float lip = sill + .34*smoothstep(.9,2.6,x)*(2.54-.22*z*z-x);
        float front = joinEdges(pillar, lip, .35);
        float side = joinEdges(x+1.29, min(sill, 3.27-y), .26);
        side = joinEdges(side, -pillar-.11, .30);
        float edge = max(front,side);
        float aa = clamp(fwidth(edge), .002, .045);
        if (edge < -.037) discard;

        vec3 ray = normalize(world-cameraPosition);
        vec3 n = normalize(outward);
        vec3 r = reflect(ray,n);
        float rim = pow(max(0.,1.-abs(dot(n,ray))), 3.);
        vec3 sky = mix(horizon, skyLight, smoothstep(.1,.88,r.y));
        float shine = .5 + .5*cos(r.x*6. + r.z*3. - r.y*5.);
        vec3 pane = mix(tint, sky, .20 + .36*rim + .22*pow(shine,6.));
        pane *= .55 + .70*smoothstep(.0,1.10,sill);
        pane += skyLight * .14 * smoothstep(.83,.94,r.y);
        pane *= vec3(.78,1.,1.05);
        vec3 seal = tint * (1. - .55*smoothstep(-.03,-.008,edge));
        vec3 col = mix(seal, pane, smoothstep(.038-aa,.038+aa,edge));
        gl_FragColor = vec4(col,1.);
        #include <colorspace_fragment>
      }
    `,
  });

  // A lofted high-speed unit: the lower shell, belt line, crown and
  // windscreen all taper along the nose instead of sharing a box profile.
  function bullet(lead, lamps) {
    const g = new T.Group(),
      body = new Batch(),
      trim = new Batch(),
      windows = new Batch();
    const jade = 0x009b91,
      pink = 0xe53d81,
      porcelain = 0xf0f1e9;
    const gear = new Batch();
    base(gear, lead ? 11.9 : 17.25);
    const chassis = gear.mesh(paint);
    if (lead) {
      chassis.position.x = -2.63;
      chassis.scale.z = 0.91;
    }
    g.add(chassis);
    const profile = [
      [-8.78, 1.46, 3.8, 2.04],
      [-2.2, 1.46, 3.8, 2.04],
      [-0.7, 1.45, 3.75, 2.04],
      [0.35, 1.41, 3.59, 2.04],
      [1.32, 1.36, 3.25, 2.04],
      [2.5, 1.29, 2.58, 2.04],
      [3.52, 1.19, 2.26, 1.97],
      [4.65, 1.07, 2.02, 1.82],
      [6.46, 0.9, 1.77, 1.58],
      [7.7, 0.71, 1.57, 1.4],
      [8.2, 0.55, 1.46, 1.27],
      [8.57, 0.34, 1.32, 1.15],
      [8.73, 0.12, 1.22, 1.07],
      [8.76, 0.015, 1.12, 1.05],
    ];
    const cabFaces = [],
      noseFaces = [],
      shellFaces = [],
      fairings = new Batch();
    const sections = lead ? profile : [profile[0], [8.78, 1.46, 3.8, 2.04]];
    const ring = ([x, w, h, y], s) => {
      const bottom = x < 4 ? 0.52 : 0.52 + Math.max(0, x - 4) ** 2 * 0.019;
      const v = (a, b) => vec(x, a, s * w * b);
      const row = [
        v(bottom, 0),
        v(bottom, 0.78),
        v(bottom + 0.09, 0.94),
        v(bottom + 0.22, 0.99),
        v(y - 0.11, 1),
        v(y, 1),
        v(y + (h - y) * 0.52, 0.994),
        v(y + (h - y) * 0.78, 0.94),
        v(y + (h - y) * 0.91, 0.82),
        v(h - 0.018, 0.58),
        v(h, 0),
      ];
      if (!lead) return row;
      // Round the shoulders so the reflected sky follows a smooth arc.
      const shoulder = [];
      for (let j = 6; j < 10; j++) {
        shoulder.push(row[j].clone().lerp(row[j - 1], 0.23), row[j].clone().lerp(row[j + 1], 0.23));
      }
      return [...row.slice(0, 6), ...shoulder, row[10]];
    };
    for (const s of [-1, 1]) {
      let prev;
      for (const section of sections) {
        const row = ring(section, s);
        if (prev)
          for (let j = 0; j < row.length - 1; j++) {
            const tint = j < 2 ? 0xa2aeb1 : j === 4 ? pink : j > 4 ? jade : porcelain;
            // Mirror the winding as well as the positions to keep both
            // sides facing out and the centreline normals continuous.
            if (s > 0) body.quad(prev[j], row[j], row[j + 1], prev[j + 1], tint);
            else body.quad(prev[j], prev[j + 1], row[j + 1], row[j], tint);
            if (lead) {
              const face = body.indices.slice(-6);
              if (j >= 5 && section[0] > -2.2 && section[0] <= 3.52) cabFaces.push(...face);
              (section[0] > 2.5 ? noseFaces : shellFaces).push(...face);
            }
          }
        prev = row;
      }
      for (const section of [sections[0], sections.at(-1)]) {
        const row = ring(section, s);
        for (let j = 1; j < row.length - 1; j++) {
          body.quad(row[0], row[j], row[j + 1], row[0], iron);
          if (lead) (section[0] > 0 ? noseFaces : shellFaces).push(...body.indices.slice(-6));
        }
      }
      if (lead) {
        fairings.rod(vec(3.95, 2.11, s * 0.68), vec(4.71, 1.97, s * 0.54), 0.115, iron, 12);
        lamps.rod(vec(4.04, 2.155, s * 0.68), vec(4.68, 2.014, s * 0.54), 0.078, ivory, 12);
        fairings.rod(vec(7.75, 1.07, s * 0.724), vec(8.19, 1.036, s * 0.568), 0.037, 0xb0bfbe);
      }
      for (let j = 0; j < (lead ? 4 : 12); j++) {
        const x = -5.71 + j * 1.04;
        trim.box(x, 2.54, s * 1.451, 0.82, 0.69, 0.046, 0x0b2533);
        windows.box(x, 2.54, s * 1.477, 0.72, 0.56, 0.02, glass);
      }
      for (const d of lead ? [-1] : [-1, 1]) {
        trim.box(d * 7.38, 2.07, s * 1.455, 1.03, 2.31, 0.021, 0x576d73);
        trim.box(d * 7.38, 2.07, s * 1.47, 1, 2.26, 0.026, iron);
      }
      sign(g, fleet[2].name, 3.25, 0.42, -3.51, 1.56, s * 1.471, s > 0 ? 0 : Math.PI, '#17606d');
    }
    trim.box(-8.91, 2.11, 0, 0.25, 2.97, 2.43, iron);
    if (!lead) {
      trim.box(8.91, 2.11, 0, 0.25, 2.97, 2.43, iron);
      trim.box(0, 3.84, 0, 3.8, 0.16, 1.3, 0xaabab8);
    }
    const skin = body.mesh(paint);
    // Continuous normals along the body, including across the colour bands.
    const { position, normal } = skin.geometry.attributes;
    const averages = new Map(),
      values = [];
    for (let i = 0; i < position.count; i++) {
      const k = vec().fromBufferAttribute(position, i).toArray().join('/');
      if (!averages.has(k)) averages.set(k, vec());
      values.push(averages.get(k).add(vec().fromBufferAttribute(normal, i)));
    }
    values.forEach((n, i) => {
      n.normalize();
      normal.setXYZ(i, n.x, n.y, n.z);
    });
    g.add(skin, trim.mesh(paint), windows.mesh(glazing));
    if (lead) {
      // Split only after smoothing, so reflections stay continuous across the windscreen sill.
      const front = new T.BufferGeometry();
      for (const [key, attr] of Object.entries(skin.geometry.attributes)) front.setAttribute(key, attr);
      front.setIndex(noseFaces);
      skin.geometry.setIndex(shellFaces);
      const hood = new T.Mesh(front, paint);
      hood.castShadow = hood.receiveShadow = true;
      g.add(nose(hood), nose(fairings.mesh(paint)));
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', position);
      geometry.setAttribute('normal', normal);
      geometry.setIndex(cabFaces);
      const windscreen = new T.Mesh(geometry, cabGlass);
      windscreen.name = 'E5 windscreen';
      g.add(windscreen);
    }
    return g;
  }

  function freight(index) {
    const group = new T.Group(),
      b = new Batch(),
      panes = new Batch();
    const cargo = [0x2b7292, 0xa74938, 0x447154, 0xcca451];
    const orange = 0xe56a23;
    base(b, index < 0 ? 15 : 17.5);
    if (index >= 0) {
      const tint = cargo[index % 4];
      b.box(0, 2.45, 0, 15.3, 2.67, 2.61, tint);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 46; i++) b.box(-7.34 + i * 0.326, 2.44, side * 1.322, 0.12, 2.48, 0.07, tint);
        for (const x of [-0.89, -0.3, 0.3, 0.89]) b.box(side * 7.7, 2.45, x, 0.09, 2.47, 0.07, rail);
        for (let i = 0; i < 37; i++) b.box(-7.2 + i * 0.4, 3.79, 0, 0.06, 0.06, 2.51, tint);
        sign(
          group,
          'SERRA   •   ' + (320 + index),
          4.8,
          0.68,
          0,
          2.65,
          side * 1.37,
          side > 0 ? 0 : Math.PI,
          '#fffcef',
          '#1c3440'
        );
      }
    } else {
      b.box(0, 1.19, 0, 15.2, 0.26, 3.04, orange);
      b.box(-2.6, 2.57, 0, 9.75, 2.57, 2.13, 0x3b464e);
      b.box(4.02, 2.62, 0, 3.78, 2.9, 2.88, orange);
      b.box(4.02, 4.14, 0, 4.1, 0.23, 3.02, iron);
      const hood = new Batch();
      hood.box(6.69, 1.85, 0, 1.64, 1.2, 1.94, orange);
      // Recessed access cover and grab handles on the short diesel hood.
      hood.box(6.97, 2.452, 0, 0.78, 0.012, 1.36, iron);
      hood.box(6.97, 2.465, 0, 0.76, 0.025, 1.34, 0xd95820);
      for (const s of [-1, 1]) {
        hood.box(6.69, 2.455, s * 0.91, 1.64, 0.018, 0.04, ivory);
        for (const x of [6.73, 7.1]) hood.box(x, 2.51, s * 0.54, 0.035, 0.08, 0.035, iron);
        hood.rod(vec(6.71, 2.55, s * 0.54), vec(7.12, 2.55, s * 0.54), 0.021, rail);
        hood.box(7.34, 2.49, s * 0.41, 0.067, 0.035, 0.16, steel);
      }
      hood.box(7.52, 1.78, 0, 0.075, 0.51, 2.08, 0x333b40);
      hood.box(7.54, 1.29, 0, 0.11, 0.13, 2.91, ivory);
      for (let k = 0; k < 6; k++) hood.box(7.57, 1.58 + 0.073 * k, 0, 0.04, 0.026, 1.31, 0x879191);
      for (const s of [-1, 1]) {
        hood.rod(vec(7.49, 1.85, s * 0.87), vec(7.61, 1.85, s * 0.87), 0.185, iron, 16);
        hood.box(6.91, 1.77, s * 1.33, 0.067, 0.88, 0.065, rail);
        hood.box(6.42, 2.21, s * 1.33, 1.04, 0.054, 0.058, rail);
      }
      group.add(nose(hood.mesh(paint)));
      for (const s of [-1, 1]) {
        panes.box(5.92, 3.2, s * 0.673, 0.05, 1.14, 1.19, glass);
        panes.box(4.21, 3.24, s * 1.46, 2.51, 1.02, 0.07, glass);
        b.box(4.12, 3.24, s * 1.52, 0.09, 1.17, 0.053, iron);
        b.box(-2.58, 2.34, s * 1.086, 9.71, 0.77, 0.06, orange);
        b.box(-2.58, 1.85, s * 1.089, 9.71, 0.18, 0.06, ivory);
        for (let i = 0; i < 29; i++) b.box(-6.9 + i * 0.29, 3.3, s * 1.086, 0.135, 0.82, 0.067, iron);
        for (let i = 0; i < 9; i++) b.box(-7.26 + i * 1.13, 1.83, s * 1.437, 0.051, 1.1, 0.051, rail);
        b.box(-2.58, 2.34, s * 1.44, 9.34, 0.068, 0.073, rail);
        sign(group, fleet[3].name, 3.6, 0.5, -2.32, 2.4, s * 1.127, s > 0 ? 0 : Math.PI, '#17262a');
        for (let j = 0; j < 4; j++) b.box(7.597, 1.155, s * (0.32 + j * 0.31), 0.062, 0.44, 0.12, iron, 0, 0.23);
      }
      for (const x of [-5, -2, 1]) b.rod(vec(x, 3.86, 0), vec(x, 4.11, 0), 0.88, iron, 18);
    }
    group.add(b.mesh(paint));
    if (index < 0) group.add(panes.mesh(glazing));
    return group;
  }
  function metro(lead) {
    const g = new T.Group(),
      b = new Batch(),
      panes = new Batch(),
      blue = 0x185aba;
    base(b, lead ? 15 : 17.5);
    const len = lead ? 7.5 : 8.75;
    shell(b, [
      [0.75, len, 1.45],
      [1, len, 1.45, blue],
      [1.66, len, 1.45, 0xd6dde0],
      [2.06, len, 1.45, blue],
      [3.39, len, 1.45, 0x1a3043],
      [3.72, len, 1.45, 0xc4cdd1],
    ]);
    for (const s of [-1, 1]) {
      for (let k = -5; k <= 5; k++) {
        const x = k * 1.23;
        if (k % 4 === 0) {
          b.box(x, 2.25, s * 1.46, 1.17, 2.73, 0.043, iron);
        } else panes.box(x, 2.74, s * 1.456, 1.131, 1.11, 0.055, glass);
      }
      if (lead) {
        panes.box(7.53, 2.74, s * 0.632, 0.06, 1.11, 1.187, glass);
        b.box(7.53, 1.87, 0, 0.051, 0.47, 2.62, blue);
        if (s === 1) sign(g, 'L4', 0.78, 0.27, 7.58, 3.49, 0, Math.PI / 2, '#ffc465', '#0e1722');
        b.rod(vec(7.5, 1.85, s * 0.87), vec(7.62, 1.85, s * 0.87), 0.177, iron, 16);
        b.rod(vec(7.574, 2.26, s * 0.55), vec(7.574, 2.93, s * 0.84), 0.027, iron);
        b.box(7.527, 1.05, s * 0.85, 0.041, 0.12, 0.75, steel);
      }
      sign(g, fleet[4].name, 2.97, 0.32, 2.45, 1.84, s * 1.49, s > 0 ? 0 : Math.PI, '#ffffff');
      b.box(3.78 * s, 4.101, 0, 3.66, 0.25, 1.7, steel);
      for (let k = 0; k < 13; k++) b.box(3.78 * s - 1.48 + k * 0.24, 4.25, 0, 0.11, 0.057, 1.51, rail);
    }
    g.add(b.mesh(paint), panes.mesh(glazing), roof(len, 3.72, 1.45));
    return g;
  }

  // A sliding drawbar and, between coaches, a folding gangway. The end
  // frames follow the two bodies, so the joint can also flex sideways.
  function couplings(cars, id) {
    const links = cars.map((car, i) => {
      if (!i) return;
      const b = new Batch();
      b.box(0.5, 0.92, 0, 1, 0.19, 0.27, iron);
      b.box(0.5, 0.94, 0, 0.29, 0.29, 0.39, 0x393d3e);
      if (id !== 3 && (i > 1 || id === 2 || id === 4)) {
        b.box(0.5, 2.26, 0, 1, 2.39, 1.56, 0x171c20);
        for (let j = 1; j < 9; j++) b.box(j * 0.11, 2.26, 0, 0.046, 2.48, 1.67, 0x34383a);
      }
      const link = b.mesh(paint);
      link.matrixAutoUpdate = false;
      car.add(link);
      return link;
    });
    return (i, prev, next, derailed) => {
      const link = links[i];
      link.visible = !derailed;
      if (derailed) return;
      const inv = cars[i].quaternion.clone().invert();
      const start = vec(next.size - 0.18, 0, 0);
      const span = prev.center
        .clone()
        .addScaledVector(prev.dir, 0.18 - prev.size)
        .sub(next.center)
        .applyQuaternion(inv)
        .sub(start);
      const forward = prev.dir.clone().add(next.dir).applyQuaternion(inv).normalize();
      const side = forward.clone().cross(up).normalize();
      link.matrix.makeBasis(span, forward.clone().cross(side).negate(), side).setPosition(start);
      link.matrixWorldNeedsUpdate = true;
    };
  }
  function train(id) {
    const lamps = new Batch();
    const head = [electric, steam, () => bullet(true, lamps), () => freight(-1), () => metro(true)][id]();
    const cars = [head];
    if (id === 3) for (let k = 0; k < 4; k++) cars.push(freight(k));
    else {
      const car = id === 2 ? bullet(false) : id === 4 ? metro(false) : carriage(id === 1);
      cars.push(car, ...Array.from({ length: [3, 2, 2, 0, 1][id] }, () => car.clone()));
      if (id === 2 || id === 4) {
        const rear = new T.Group();
        rear.add(head.clone());
        rear.children[0].rotation.y = Math.PI;
        cars.push(rear);
      }
    }
    if (id !== 2)
      for (const s of [-1, 1]) lamps.rod(vec(7.54, 1.85, s * 0.87), vec(7.65, 1.85, s * 0.87), 0.13, ivory, 14);
    if (id === 0) lamps.box(7.28, 3.67, 0, 0.02, 0.118, 0.46, ivory);
    const lenses = lamps.mesh(new T.MeshBasicMaterial({ color: 0xfff6cd }));
    head.add(id === 2 ? nose(lenses) : lenses);
    const light = new T.SpotLight(0xffe3b4, 240, 46, 0.36, 0.68, 1.4);
    light.position.set(id === 2 ? 8.83 : 7.76, 2.1, 0);
    light.target.position.set(20, 0, 0);
    head.add(light, light.target);
    const doors3D = Serra.stations.doors(cars, id);
    const cabShell = [];
    head.traverse((part) => {
      if (part.isMesh && !part.userData.fromCab) cabShell.push(part);
    });
    return { cars, light, lenses, model: id, seat: seats[id], doors3D, cabShell, connect: couplings(cars, id) };
  }
  return { fleet, Batch, vec, color, matte, paint, alloy, glassLight, sign, train };
})();
