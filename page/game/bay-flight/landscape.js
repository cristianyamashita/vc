import * as T from 'three';
import { terrain, solid, at, project, airports, runway, cities, relative, tokyo } from './geography.js';
import { tokyoLandmarks } from './tokyo.js';
import { canvasTexture } from './aircraft.js';

export function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const cube = new T.BoxGeometry(1, 1, 1);
function batch(parent, list, mat, geometry = cube) {
  const mesh = new T.InstancedMesh(geometry, mat, list.length);
  const dummy = new T.Object3D();
  list.forEach(([x, y, z, w, h, d, col, angle = 0, pitch = 0, roll = 0], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(pitch, angle, roll, 'YXZ');
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, new T.Color(col));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function stitchEdges(geo, n) {
  const coords = [...geo.attributes.position.array],
    uv = [...geo.attributes.uv.array],
    index = [];
  const edges = new Map(),
    stride = n + 1;
  const edge = (a, b) => {
    const extra = [];
    for (let i = 1; i < 4; i++) {
      const blend = (buffer, k, axis) =>
        buffer[k * a + axis] + ((buffer[k * b + axis] - buffer[k * a + axis]) * i) / 4;
      const x = blend(coords, 3, 0),
        z = blend(coords, 3, 2);
      extra.push(coords.length / 3);
      coords.push(x, terrain(x, z), z);
      uv.push(blend(uv, 2, 0), blend(uv, 2, 1));
    }
    edges.set(a * 65536 + b, extra);
  };
  for (let i = 0; i < n; i++) {
    edge(i * stride, (i + 1) * stride);
    edge((i + 1) * stride + n, i * stride + n);
    edge(i + 1, i);
    edge(n * stride + i, n * stride + i + 1);
  }
  function face(a, b, c) {
    for (let i = 0; i < 3; i++) {
      const mid = edges.get(a * 65536 + b);
      if (mid) {
        face(a, mid[0], c);
        face(mid[0], mid[1], c);
        face(mid[1], mid[2], c);
        face(mid[2], b, c);
        return;
      }
      [a, b, c] = [b, c, a];
    }
    index.push(a, b, c);
  }
  const indices = geo.index.array;
  for (let i = 0; i < indices.length; i += 3) face(indices[i], indices[i + 1], indices[i + 2]);
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(coords.length), 3));
  geo.setIndex(index);
}
function ground(scene, snow) {
  const tiles = new Map(),
    textures = new Map(),
    loader = new T.TextureLoader();
  const span = 6144;
  const detailed = tokyo
    ? []
    : [
        ['sf', -24576, -18432],
        ['oak', -12288, -18432],
        ['sj', 18432, 24576],
        ['sfo', -21504, -3072],
        ['oakair', -9216, -12288],
      ];
  function material(name) {
    if (textures.has(name)) return textures.get(name);
    const m = new T.MeshLambertMaterial({ color: name ? 0x929180 : 0x777b48 });
    if (name) {
      // Keep a neutral terrain colour until the aerial tile has decoded.
      // An incomplete WebGL texture otherwise renders black through the glass.
      loader.load('data/' + name + '.webp', (map) => {
        map.colorSpace = T.SRGBColorSpace;
        map.anisotropy = 6;
        m.map = map;
        m.color.setHex(0xffffff);
        m.needsUpdate = true;
      });
    }
    m.onBeforeCompile = (shader) => {
      shader.uniforms.snow = snow;
      shader.vertexShader =
        'varying float elevation;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nelevation=position.y;',
        );
      shader.fragmentShader =
        'varying float elevation; uniform float snow;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
    // Submerged imagery must not leak through the water or into the reflection.
    if (elevation < .34) discard;
    #include <map_fragment>
    diffuseColor.rgb = mix(diffuseColor.rgb * vec3(1.04,1.04,.99),vec3(.78,.84,.88),snow*.66);
   `,
        );
    };
    textures.set(name, m);
    return m;
  }
  function make(i, j, near) {
    const x = i * span,
      z = j * span;
    const inside = Math.max(Math.abs(i + 0.5), Math.abs(j + 0.5)) < 8;
    const n = near ? 128 : 32,
      geo = new T.PlaneGeometry(span, span, n, n);
    const a = Math.floor(i / 4),
      b = Math.floor(j / 4);
    let [name, left, top, scale] = [
      inside ? (tokyo ? 'tokyo' : 'bay') + (a + 2) + (b + 2) : '',
      a * 24576,
      b * 24576,
      24576,
    ];
    for (const [key, tx, tz] of detailed)
      if (x >= tx && x + span <= tx + 12288 && z >= tz && z + span <= tz + 12288) {
        name = key;
        left = tx;
        top = tz;
        scale = 12288;
        break;
      }
    const { position, uv } = geo.attributes;
    for (let k = 0; k < position.count; k++) {
      const px = x + span / 2 + position.getX(k),
        pz = z + span / 2 - position.getY(k);
      const y = terrain(px, pz);
      position.setXYZ(k, px, y, pz);
      uv.setXY(k, (px - left) / scale, 1 - (pz - top) / scale);
    }
    // A distant tile shares every 48 m edge sample with its neighbours.
    // Split just the coarse boundary faces, leaving interior detail at 192 m.
    if (!near) stitchEdges(geo, n);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, material(name));
    mesh.receiveShadow = true;
    scene.add(mesh);
    return { mesh, near };
  }
  let last = '';
  return (p) => {
    const cx = Math.floor(p.x / span),
      cz = Math.floor(p.z / span),
      key = cx + ',' + cz;
    if (key === last) return;
    last = key;
    const keep = new Set();
    for (let i = cx - 6; i <= cx + 6; i++)
      for (let j = cz - 6; j <= cz + 6; j++) {
        const range = Math.hypot(cx - i, cz - j);
        if (range > 6.5) continue;
        const k = i + ',' + j,
          old = tiles.get(k),
          near = range <= 2.3;
        keep.add(k);
        if (old?.near === near) continue;
        if (old) {
          old.mesh.geometry.dispose();
          scene.remove(old.mesh);
        }
        tiles.set(k, make(i, j, near));
      }
    for (const [k, v] of tiles)
      if (!keep.has(k)) {
        v.mesh.geometry.dispose();
        scene.remove(v.mesh);
        tiles.delete(k);
      }
  };
}
function facade(sun, night, snow) {
  const m = new T.MeshLambertMaterial();
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { sun, night, snow });
    const decl = 'varying vec3 wall; varying vec3 extent; varying vec3 point;\n';
    shader.vertexShader =
      decl +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    extent=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    point=(instanceMatrix*vec4(position,1.)).xyz;
    wall=position+.5;
  `,
      );
    shader.fragmentShader =
      decl +
      'uniform vec3 sun; uniform float night; uniform float snow;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec3 N=inverseTransformDirection(normal,viewMatrix);
    vec3 V=normalize(cameraPosition-point);
    vec3 R=reflect(-V,N);
    float phase=fract(0.73*extent.z+extent.x*.941);
    float tower=smoothstep(30.,80.,extent.y);
    vec2 uv=vec2((wall.x*extent.x+wall.z*extent.z)/mix(3.,2.3,tower),wall.y*floor(extent.y/3.55));
    vec2 f=fract(uv);
    float glass=step(.09,f.x)*step(.16,f.y)*step(f.x,.79+.18*tower)*step(f.y,.85+.12*tower);
    float detail=clamp(1.-length(fwidth(uv))*.58,0.,1.);
    glass=mix(.46+.34*tower,glass,detail);
    vec2 id=floor(uv);
    float room=fract(sin(dot(id+phase,vec2(2.443,73.91)))*4375.);
    float shine=pow(max(dot(R,sun),0.),64.);
    vec3 sky=mix(vec3(.025,.058,.10),vec3(.44,.67,.83),smoothstep(-.18,.35,R.y))*(1.-.84*night);
    vec3 pane=sky*(.38+.3*tower+.25*phase)+vec3(1.,.72,.38)*shine + outgoingLight*.17;
    pane*=mix(.98,.91+.14*room,detail);
    pane+=night*mix(.16,step(.76,room),detail)*vec3(.97,.65,.32);
    vec3 face=mix(outgoingLight,pane,glass)*(.46+.54*smoothstep(.0,.61,wall.y));
    vec2 roof=wall.xz*extent.xz;
    vec2 edge=min(wall.xz,1.-wall.xz)*extent.xz;
    vec3 tiles=outgoingLight*mix(.43,.96,phase)*(min(edge.x,edge.y)<1.?1.32:.86);
    tiles+=detail*(.032*step(.94,fract(roof.x*.38))+.025*step(.92,fract(roof.y*.4)));
    outgoingLight=abs(N.y)>.9?mix(tiles,vec3(.74,.82,.87),snow*.9):face;
    #include <opaque_fragment>
  `,
      );
  };
  return m;
}
async function urban(scene, items, mat) {
  const data = new DataView(
    await (await fetch(tokyo ? 'data/tokyo-buildings.bin' : 'data/financial.bin')).arrayBuffer(),
  );
  const groups = new Map(),
    rand = random(23),
    colors = [0xd6d4cd, 0x9fafa9, 0xddd3ba, 0xcebda7, 0xb79a85, 0xc6cddd, 0xf8ecd8, 0xbcb7ab, 0xcfccbf];
  function build(x, z, w, d, h, a) {
    const y = terrain(x, z);
    if (y < 0.3) return;
    const id = Math.floor(x / 1024) + ',' + Math.floor(z / 1024) + ',' + (h > 35 ? 1 : 0);
    if (!groups.has(id)) groups.set(id, { x, z, d: h > 35 ? 18800 : 5200, list: [] });
    const list = groups.get(id).list,
      top = y + h,
      bottom = Math.max(0, y - 5);
    const color = colors[Math.floor(rand() * colors.length)];
    list.push([x, (top + bottom) / 2, z, w, top - bottom, d, color, a]);
    solid(x, z, top, w, d, a);
    if (h > 24 && w > 10 && d > 10) {
      const cap = Math.min(8, h * 0.076);
      list.push([x, top + cap / 2, z, w * 0.54, cap, d * 0.49, 0xa5a49d, a]);
      list.push([x, top + cap + 0.6, z, w * 0.34, 1.5, d * 0.29, 0xdddcd7, a]);
      solid(x, z, top + cap + 1, w * 0.54, d * 0.49, a);
    }
  }
  const pyramid = tokyo ? project(139.74556, 35.65861) : project(-122.403, 37.7952),
    sales = tokyo ? project(139.8107, 35.7101) : project(-122.3969, 37.7898);
  for (let k = 0; k < data.byteLength; k += 8) {
    const x = data.getInt16(k, true) - (tokyo ? 24576 : 0),
      z = data.getInt16(k + 2, true);
    if (
      Math.hypot(x - pyramid.x, z - pyramid.z) < (tokyo ? 80 : 42) ||
      Math.hypot(x - sales.x, z - sales.z) < 50
    )
      continue;
    if (tokyo && (runway({ x, z }, 130) || airports.some((a) => protectedApproach(a, { x, z })))) continue;
    build(
      x,
      z,
      data.getUint8(k + 4),
      data.getUint8(k + 5),
      data.getUint8(k + 6),
      (-Math.PI * data.getUint8(k + 7)) / 255,
    );
  }
  for (const city of cities) {
    const { size: n, h } = city;
    for (let i = -n; i < n; i++)
      for (let j = -n; j < n; j++) {
        const radius = Math.hypot(i, j) / n;
        if (radius > 1 + rand() * 0.08 || rand() < 0.12) continue;
        for (let f of [-1, 1])
          for (let s of [-1, 1]) {
            const p = at(city, i * 113 + f * 22, j * 102 + s * 20);
            if (runway(p, 320) || terrain(p.x, p.z) < 1.4) continue;
            const height = 5 + rand() * 8 + Math.max(0, 1 - radius * 1.4) ** 2 * city.high * rand();
            build(p.x, p.z, 17 + rand() * 21, 20 + rand() * 21, height, -h);
          }
      }
  }
  for (const t of groups.values()) {
    items.push({ x: t.x, z: t.z, d: t.d, obj: batch(scene, t.list, mat) });
  }
  if (tokyo) {
    tokyoLandmarks(scene, items, pyramid, sales);
    return;
  }
  const spire = new T.MeshStandardMaterial({ color: 0xece0c9, roughness: 0.4 });
  const tower = new T.Mesh(new T.CylinderGeometry(1.2, 43, 260, 4), spire);
  tower.position.set(pyramid.x, terrain(pyramid.x, pyramid.z) + 130, pyramid.z);
  tower.rotation.y = 0.6;
  tower.castShadow = true;
  scene.add(tower);
  for (let i = 0; i < 9; i++)
    solid(pyramid.x, pyramid.z, tower.position.y - 130 + 29 * (i + 1), 61 - i * 6, 61 - i * 6, -0.17);
  const map = canvasTexture(128, 512, (c, w, h) => {
    c.fillStyle = '#7198ad';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#cddee3';
    for (let i = 0; i < h; i += 8) c.fillRect(0, i, w, 2);
    for (let i = 0; i < w; i += 5) c.fillRect(i, 0, 1, h);
    c.fillStyle = '#dbebf3ab';
    c.fillRect(0, 0, w, 54);
  });
  const crown = new T.Mesh(
    new T.LatheGeometry(
      [
        new T.Vector2(41, 0),
        new T.Vector2(39, 155),
        new T.Vector2(34, 245),
        new T.Vector2(28, 306),
        new T.Vector2(26, 324),
        new T.Vector2(0, 324),
      ],
      32,
    ),
    new T.MeshPhongMaterial({ map, shininess: 28, specular: 0x99bbef }),
  );
  crown.position.set(sales.x, terrain(sales.x, sales.z) - 1, sales.z);
  crown.castShadow = true;
  scene.add(crown);
  solid(sales.x, sales.z, crown.position.y + 324, 62, 62);
}
function bridges(scene, items) {
  const steel = new T.MeshLambertMaterial();
  function span(a, b, width, deck, top, piers, col, wire) {
    const lines = [],
      length = Math.hypot(b.x - a.x, b.z - a.z),
      h = Math.atan2(b.x - a.x, a.z - b.z),
      r = { ...a, h };
    const piece = (v, u, y, w, t, d, c = col, pitch = 0) => {
      const p = at(r, v, u);
      lines.push([p.x, y, p.z, w, t, d, c, -h, pitch]);
    };
    for (let v = 0; v < length; v += 70) {
      const seg = Math.min(70, length - v),
        p = at(r, v + seg / 2);
      piece(v + seg / 2, 0, deck - 3, width, 6, seg, 0x515c69);
      solid(p.x, p.z, deck, width, seg, -h, deck - 7);
      for (let s of [-1, 1]) {
        piece(v + seg / 2, s * width * 0.49, deck - 1, 0.95, 5, seg, col);
        piece(v + seg / 2, s * width * 0.21, deck + 0.1, 0.25, 0.12, seg, 0xeee7c5);
      }
      if (!wire && v % 210 === 0) {
        piece(v, 0, deck / 2, width * 0.6, deck, 6);
        const pier = at(r, v);
        solid(pier.x, pier.z, deck, width * 0.6, 6, -h);
      }
    }
    for (const v of piers) {
      const p = at(r, v);
      piece(v, 0, 6, width * 1.9, 20, 34, 0xaca9a0);
      for (const s of [-1, 1]) {
        piece(v, s * width * 0.55, top / 2, 6, top, 8);
        const q = at(r, v, s * width * 0.55);
        solid(q.x, q.z, top, 6, 8, -h);
      }
      solid(p.x, p.z, 16, width * 1.9, 34, -h);
      for (let y = deck + 28; y < top; y += 26) {
        piece(v, 0, y, width * 1.1, 5, 6);
        solid(p.x, p.z, y + 2.5, width * 1.1, 6, -h, y - 2.5);
      }
    }
    if (wire) {
      const pts = [0, ...piers, length];
      for (let i = 1; i < pts.length; i++) {
        const start = pts[i - 1],
          len = pts[i] - start,
          n = Math.round(len / 23);
        const cable = (t) =>
          deck +
          7 +
          (top - deck - 10) * (i === 1 ? t * t : i === pts.length - 1 ? (1 - t) ** 2 : (t * 2 - 1) ** 2);
        for (let j = 0; j < n; j++) {
          const v = start + (j * len) / n,
            y = cable(j / n),
            next = cable((j + 1) / n);
          for (let s of [-1, 1]) {
            const point = at(r, v, s * width * 0.54);
            solid(point.x, point.z, y, 1.2, 1.2, -h, deck);
            const middle = at(r, v + len / n / 2, s * width * 0.54);
            solid(middle.x, middle.z, Math.max(y, next) + 1, 1.65, len / n, -h, Math.min(y, next) - 1);
            piece(
              v + len / n / 2,
              s * width * 0.54,
              (y + next) / 2,
              1.65,
              1.65,
              Math.hypot(len / n, next - y) + 0.5,
              col,
              Math.atan2(next - y, len / n),
            );
            piece(v, s * width * 0.54, (deck + y) / 2, 0.44, y - deck, 0.44);
          }
        }
      }
    }
    items.push({ obj: batch(scene, lines, steel), x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, d: 25500 });
  }
  if (tokyo) {
    span(project(139.7532, 35.6393), project(139.7745, 35.6332), 30, 57, 126, [735, 1305], 0xe7edf2, true);
    span(project(139.665, 35.4491), project(139.6838, 35.4614), 32, 58, 172, [861, 1321], 0xc6d5dc, true);
    span(project(139.814, 35.6162), project(139.839, 35.6019), 28, 57, 87, [], 0xe2edf2, false);
    span(project(139.8746, 35.4642), project(139.9078, 35.4091), 27, 35, 35, [], 0xc3d0d6, false);
    return;
  }
  span(project(-122.4763, 37.807), project(-122.4798, 37.8305), 30, 73, 227, [660, 1940], 0xce4127, true);
  span(
    project(-122.39, 37.786),
    project(-122.366, 37.807),
    35,
    65,
    160,
    [565, 1270, 1830, 2535],
    0xb2bec7,
    true,
  );
  span(project(-122.359, 37.813), project(-122.319, 37.824), 42, 49, 142, [610], 0xb8c4ca, false);
  span(project(-122.274, 37.572), project(-122.12, 37.618), 31, 28, 28, [], 0xb6b9b8, false);
  span(project(-122.144, 37.491), project(-122.111, 37.509), 29, 25, 25, [], 0x91989a, false);
  span(project(-122.478, 37.943), project(-122.405, 37.934), 28, 52, 52, [], 0xb3b8bd, false);
}
// Keep generated structures out of approach paths, including the crossing
// runways at Concord and SFO.
function protectedApproach(a, p) {
  return a.strips.some((r) => {
    const [v, u] = relative(r, p);
    return Math.abs(u) < r.width / 2 + 96 && v > -1550 && v < r.length + 1550;
  });
}
function pavement(env) {
  const mat = new T.MeshLambertMaterial();
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.wet = env.wet;
    shader.uniforms.snow = env.snow;
    shader.vertexShader =
      'varying vec3 surfacePoint; varying vec2 stripe;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    surfacePoint=(instanceMatrix*vec4(position,1.)).xyz;
    stripe=position.xz;
   `,
      );
    shader.fragmentShader =
      'varying vec3 surfacePoint; varying vec2 stripe; uniform float snow, wet;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec2 uv=surfacePoint.xz;
    float grain=fract(sin(dot(floor(uv*8.),vec2(12.9898,78.233)))*4375.31);
    float skid=1.-smoothstep(.03,.12,abs(abs(stripe.x)-.085));
    skid*=smoothstep(.14,.37,abs(stripe.y));
    float mark=sin(stripe.x*760.)*.15*(1.-smoothstep(.001,.005,fwidth(stripe.x)))+.66;
    grain=mix(.5,grain,1.-smoothstep(.04,.22,length(fwidth(uv))));
    outgoingLight*=1.-.42*skid*mark+.21*(grain-.5);
    float gloss=pow(1.-clamp(normalize(cameraPosition-surfacePoint).y,0.,1.),6.);
    outgoingLight=mix(outgoingLight,.68*outgoingLight+.20*gloss*fogColor,wet);
    outgoingLight=mix(outgoingLight,vec3(.5,.55,.58),snow*.49*grain);
    #include <opaque_fragment>
   `,
      );
  };
  return mat;
}
function fields(scene, items, env) {
  const asphalt = pavement(env),
    matte = new T.MeshLambertMaterial(),
    bright = new T.MeshBasicMaterial();
  for (const a of airports) {
    const group = new T.Group();
    scene.add(group);
    items.push({ obj: group, x: a.x, z: a.z, d: 22500 });
    const parts = [],
      lights = [],
      paving = [];
    for (const r of a.strips) {
      const w = r.width,
        L = r.length;
      function pad(v, u, y, width, depth, c, t = 0.04, arr = parts) {
        const p = at(r, v, u);
        // Separate intersecting pavements by a few centimetres.
        const layer = y <= 0.29 ? a.strips.indexOf(r) * 0.015 : 0;
        arr.push([p.x, a.y + y + layer - t / 2, p.z, width, t, depth, c, -r.h]);
      }
      pad(L / 2, 0, 0.21, w, L, 0x54585b, 0.24, paving);
      // Parallel taxiway with lit intersections and holding bars.
      const taxi = a.side * (w / 2 + 62),
        tw = Math.min(w * 0.55, 25);
      pad(L / 2, taxi, 0.1, tw, L - 74, 0x73767a, 0.21, paving);
      pad(L / 2, taxi, 0.16, 0.53, L - 74, 0xfbc32d);
      const n = Math.ceil(L / 440);
      for (let i = 0; i <= n; i++) {
        const v = 49 + ((L - 98) * i) / n,
          u = a.side * (w / 2 + 31);
        pad(v, u, 0.115, 62, tw, 0x73767a, 0.13, paving);
        pad(v, u, 0.162, 62, 0.45, 0xffc42d);
        for (let offset of [-1, 1]) {
          pad(v, taxi - a.side * 23 + offset, 0.17, 0.39, tw * 0.84, 0xffcd4a);
          pad(v + offset * (tw / 2 + 1), u, 0.53, 0.84, 0.84, 0x318eff, 0.51, lights);
        }
      }
      for (let v = 54; v < L - 54; v += 45)
        pad(v, taxi + (a.side * tw) / 2, 0.56, 0.88, 0.88, 0x47b2ff, 0.58, lights);
      for (let s of [-1, 1]) {
        pad(L / 2, s * (w / 2 - 1), 0.29, 0.45, L, 0xf9f9de);
        for (let v = 0; v < L; v += 42) pad(v, s * (w / 2 + 0.8), 0.61, 1.15, 1.15, 0xfff4ba, 0.53, lights);
      }
      for (let v = 120; v < L - 105; v += 54) pad(v, 0, 0.27, 1.2, 31, 0xf7f8e8);
      for (let dir of [-1, 1]) {
        const end = dir === 1 ? 0 : L;
        for (let i = -6; i <= 6; i++)
          if (i) {
            pad(end + dir * 19, (i * w) / 14, 0.28, w / 23, 27, 0xfffee7);
            pad(end, (i * w) / 14, 0.52, 1.7, 2, 0x35ffad, 0.6, lights);
          }
        for (let s of [-1, 1]) {
          pad(end + dir * 167, s * w * 0.24, 0.29, w * 0.12, 39, 0xfffee8);
          for (let i = 1; i < 6; i++) pad(end - dir * 38 * i, s * 5, 0.86, 1.4, 2.8, 0xffc952, 0.92, lights);
        }
        const label = canvasTexture(256, 256, (c) => {
          c.fillStyle = 'white';
          c.textAlign = 'center';
          c.font = 'bold 195px Arial';
          c.fillText(dir === 1 ? r.id : r.end, 128, 202, 246);
        });
        const sign = new T.Mesh(
          new T.PlaneGeometry(w * 0.73, 31),
          new T.MeshBasicMaterial({ map: label, alphaTest: 0.4 }),
        );
        const p = at(r, end + dir * 67);
        sign.position.set(p.x, a.y + 0.33, p.z);
        sign.rotation.set(-Math.PI / 2, -r.h + (dir === 1 ? 0 : Math.PI), 0, 'YXZ');
        group.add(sign);
      }
      if (r !== a.strips[0]) continue;
      const side = a.side;
      const center = a.code === 'SFO' ? L * 0.8 : L * 0.46;
      const u = side * ({ SFO: 533, SJC: 442, OAK: 389, HND: 495, NRT: 485 }[a.code] || 258);
      function building(v, x, width, depth, height, c) {
        const p = at(r, v, x);
        pad(v, x, height, width, depth, c, height + 8);
        solid(p.x, p.z, r.y + height, width, depth, -r.h);
      }
      for (let j = -2; j <= 2; j++) {
        const v = center + j * 68;
        if (protectedApproach(a, at(r, v, u))) continue;
        building(v, u, 76, 64, 19, 0xbfc4bd);
        pad(v, u, 15, 77, 65, 0x395b72, 8);
        pad(v, u, 20, 83, 69, 0xe9e8dc, 1);
        building(v, u - side * 50, 35, 15, 8, 0x9ba3ab);
      }
      const v = center - 234;
      if (!protectedApproach(a, at(r, v, u))) {
        building(v, u, 13, 13, 56, 0xd4d5c1);
        pad(v, u, 55, 25, 25, 0x2a4f5c, 10);
        pad(v, u, 57, 28, 28, 0xfaf5d8, 2);
        pad(v, u, 60, 2, 2, 0xff3c32, 3, lights);
      }
    }
    batch(group, parts, matte);
    batch(group, lights, bright);
    batch(group, paving, asphalt);
  }
}
function marine(scene, items) {
  const rand = random(28),
    boats = [];
  for (let i = 0; i < 150; i++) {
    const x = tokyo ? -24000 + rand() * 27000 : -21600 + rand() * 15400,
      z = tokyo ? -13500 + rand() * 34500 : -24000 + rand() * 14500;
    if (terrain(x, z) > -3) continue;
    if (tokyo && airports.some((a) => protectedApproach(a, { x, z }))) continue;
    const h = rand() * 6.28,
      L = rand() > 0.92 ? 124 : 9 + rand() * 16;
    boats.push(
      [x, L * 0.058, z, L * 0.23, L * 0.14, L, 0xf7fbff, h],
      [x, L * 0.15, z, L * 0.16, L * 0.08, L * 0.43, 0xddd9c8, h],
    );
    if (L < 40) boats.push([x, L * 0.57, z, 0.22, L * 0.92, 0.21, 0xcdd1cf, h]);
    else
      for (let j = -3; j < 3; j++) {
        const p = at({ x, z, h: -h }, j * 14);
        boats.push([p.x, 25, p.z, 22, 9, 13, j % 2 ? 0xba5347 : 0x246688, h]);
      }
  }
  items.push({
    obj: batch(scene, boats, new T.MeshLambertMaterial()),
    x: tokyo ? -10500 : -15000,
    z: tokyo ? 3750 : -15000,
    d: tokyo ? 34000 : 17300,
  });
}
export async function scenery(scene, env) {
  const items = [],
    land = ground(scene, env.snow);
  fields(scene, items, env);
  bridges(scene, items);
  marine(scene, items);
  await urban(scene, items, facade(env.sun, env.night, env.snow));
  return (p) => {
    land(p);
    for (const t of items) t.obj.visible = (p.x - t.x) ** 2 + (p.z - t.z) ** 2 < t.d * t.d;
  };
}
