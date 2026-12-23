import * as T from 'three';
import { river, random, mix, smooth } from './flight.js';
import { bridge, island, lodge, canvasTexture } from './models.js';

const len = 96;
const rocks = new T.IcosahedronGeometry(1, 0).attributes.position;
const fract = (x) => x - Math.floor(x);
function noise(x, y) {
  const hash = (u, v) => fract(Math.sin(u * 127.1 + v * 311.7) * 43758.5453);
  const i = Math.floor(x),
    j = Math.floor(y),
    u = smooth(x - i),
    v = smooth(y - j);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}

// A meandering gravel shelf gives way to steep broken granite and forest.
function elevation(d, s, k) {
  if (d <= 0) return d * 0.6;
  const z = s + k * 645;
  const hills = noise(d * 0.009, z * 0.011);
  const cliffs = noise(d * 0.023, z * 0.019);
  const detail = noise(d * 0.093, z * 0.097);
  const shelf = 0.5 + 1.5 * detail + 3 * cliffs;
  const ridge = Math.max(0, d - 6 - 14 * cliffs);
  const crags = smooth((d - 8) / 34) * smooth((cliffs - 0.29) * 2.8);
  return (
    Math.min(d * 0.52, shelf) +
    ridge * (0.175 + 0.71 * hills * hills) +
    crags * (12 + 27 * hills) +
    smooth(d / 34) * (detail * 7 + 3 * noise(0.24 * d, 0.2 * z)) +
    Math.max(0, d - 66) * (0.14 + 0.41 * noise(0.013 * z, 0.007 * d))
  );
}

// Draw three independent fir silhouettes. Each tree has a shaded interior,
// sunny branch tips and many smaller boughs. Crossed planes retain volume in turns.
function pines() {
  const rng = random(388);
  const map = canvasTexture(768, 512, (c) => {
    for (let i = 0; i < 3; i++) {
      const cx = 128 + 256 * i;
      c.fillStyle = '#513e2d';
      c.fillRect(cx - 3, 22, 6, 490);
      for (let j = 0; j < 190; j++) {
        const y = 452 - j * 2.36,
          x = cx + Math.sin(y * 0.034 + i) * 2;
        const direction = rng() > 0.5 ? 1 : -1;
        const span = direction * (0.1 + 0.9 * rng()) * (1 + 105 * (y / 460) ** (0.67 + i * 0.24));
        const light = 0.49 + 0.36 * rng() + 0.28 * (1 - y / 458) + 0.18 * (direction < 0);
        for (let n = 0; n < 26; n++) {
          const u = n / 26,
            a = x + span * u,
            b = y + (u - u * u * 0.56) * Math.abs(span) * 0.82 - u * 6;
          const w = 1.2 + (1 - u) * 10 * rng(),
            h = 3 + rng() * 11;
          const f = light * (0.47 + 0.84 * u) * (0.64 + 0.73 * rng());
          c.fillStyle =
            'rgb(' + Math.round(64 * f) + ',' + Math.round(99 * f) + ',' + Math.round(60 * f) + ')';
          c.beginPath();
          c.moveTo(a - w, b + 5);
          c.lineTo(a + direction * (3 + rng() * 6), b - h);
          c.lineTo(a + w, b + 5);
          c.fill();
        }
      }
    }
  });
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function materials(climate) {
  const loader = new T.TextureLoader();
  function tile(path) {
    const tex = loader.load('../../assets/house-planner/textures/' + path + '/color.jpg');
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = 4;
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }
  const rock = { value: tile('rock') },
    grass = { value: tile('grass') };
  const cliffs = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  cliffs.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { rock, grass, snow: climate.snow, wet: climate.rain });
    shader.vertexShader =
      'varying vec3 land;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      land=position;
    `,
      );
    shader.fragmentShader =
      'varying vec3 land; uniform sampler2D rock,grass; uniform float snow,wet;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      vec2 st=vec2(land.z,land.y*1.07+abs(land.x)*.71);
      vec3 gr=texture2D(grass,land.xz*.113).rgb;
      vec3 cr=texture2D(rock,st*.061).rgb;
      float strata=texture2D(rock,st.yx*.018).g;
      float cover=smoothstep(.29,.89,vColor.g+gr.r*.7+cr.g*.44);
      vec3 stone=vec3(1.72,1.62,1.44)*cr*(.68+strata*5.3)+.022;
      vec3 moss=gr*vec3(.74,1.18,.93)*(.45+vColor.r)+vec3(.012,.021,.005);
      vec3 base=mix(stone,moss,cover);
      base*=mix(.38,1.,smoothstep(.04,1.6,land.y))*(1.-wet*.3);
      float powder=smoothstep(.25,.61,vColor.g+gr.g+cr.r);
      base=mix(base,vec3(.7,.79,.85)*(.67+gr.g),snow*powder);
      diffuseColor.rgb=base*vColor.b;
    `,
      );
  };
  const fir = new T.MeshLambertMaterial({
    map: pines(),
    alphaTest: 0.34,
    vertexColors: true,
    side: T.DoubleSide,
  });
  fir.onBeforeCompile = (shader) => {
    shader.uniforms.snow = climate.snow;
    shader.fragmentShader =
      'uniform float snow;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      float frost=smoothstep(.04,.19,diffuseColor.g);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.65,.75,.83),snow*frost);
      #include <color_fragment>
    `,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `
      #include <normal_fragment_begin>
      normal=normalize(normal*.43+mat3(viewMatrix)*vec3(0.,.84,0.));
    `,
        );
  };
  return { cliffs, fir };
}

function surface(positions, colors, indices, uv) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  if (uv) geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function chunk(index, mat, house) {
  const start = index * len,
    rng = random((index + 315) * 32543);
  const g = new T.Group(),
    dynamic = [];
  const ground = [],
    paint = [],
    faces = [],
    trees = [],
    tints = [],
    ix = [],
    uv = [];
  const bands = [
    -3, 0, 0.92, 2.1, 3.8, 5.5, 7, 9, 11, 13, 15, 18, 21, 24, 28, 32, 36, 41, 46, 52, 58, 65, 73, 81, 90, 100,
    110, 122, 136, 151, 168, 188, 213, 244, 280, 326, 380, 445, 530,
  ];
  const houses = [];
  for (const k of [-1, 1]) {
    const dock = (index + (k > 0 ? 0 : 2)) % 5 === 0;
    const shore = (s) => (k > 0 ? river(s).right : river(s).left);
    for (let i = 0; i <= 32; i++) {
      const s = start + i * 3;
      for (const [j, d] of bands.entries()) {
        const n = ground.length / 3;
        const y = elevation(d, s, k),
          x = shore(s) + d * k;
        ground.push(x, y, -s);
        const slope = Math.hypot(elevation(d + 1, s, k) - y, elevation(d, s + 1, k) - y);
        paint.push(
          noise(0.15 * d, 0.084 * s),
          Math.min(1, smooth((d - 2) / 6) * (1.02 - slope * 0.8)),
          0.58 + 0.53 * noise(0.24 * d, 0.19 * s),
        );
        if (i && j) {
          const m = n - bands.length;
          if (k > 0) faces.push(m - 1, m, n, n, n - 1, m - 1);
          else faces.push(m - 1, n, m, n, m - 1, n - 1);
        }
      }
    }
    for (let i = 0; i < 132; i++) {
      const s = start + rng() * len,
        d = rng() ** 2 * 12 - 1,
        x = shore(s) + k * d;
      const y = elevation(d, s, k) - 0.22;
      const size = 0.19 + rng() ** 3 * (1.5 + d * 0.24);
      const shade = 0.48 + rng() * 0.67;
      const first = ground.length / 3;
      for (let j = 0; j < rocks.count; j++) {
        const r = size * (1 + 0.22 * Math.sin(rocks.getY(j) * 5.4 + i));
        ground.push(x + rocks.getX(j) * r, y + rocks.getY(j) * r * 0.76, -s + rocks.getZ(j) * r * 1.43);
        paint.push(0.25, 0, shade);
        faces.push(first + j);
      }
    }
    for (let i = 0; i < 750; i++) {
      const d = 4 + rng() ** 1.54 * 210,
        s = start + rng() * len;
      if ((dock && d < 16 && Math.abs(s - start - 48) < 12) || noise(d * 0.03, s * 0.025) < 0.18) continue;
      const x = shore(s) + k * d,
        y = elevation(d, s, k) - 0.8;
      const slope = Math.abs(elevation(d + 1, s, k) - y - 0.8);
      if (slope > 1.35 || (d < 9 && rng() < 0.69)) continue;
      const h = (5 + 16 * rng()) * (0.63 + 0.72 * noise(d * 0.07, s * 0.047)) * (d < 7 ? 0.53 : 1);
      const w = h * (0.22 + 0.18 * rng()),
        a = rng() * Math.PI;
      const shade = (0.57 + 0.77 * rng()) * (1.15 - 0.43 * smooth((d - 23) / 78));
      const warm = rng() < 0.15 ? 2.63 : 0.7 + rng() * 0.53;
      const u = Math.floor(rng() * 3) / 3;
      for (const b of [a, a + Math.PI / 2]) {
        const dx = w * Math.cos(b),
          dz = w * Math.sin(b),
          n = trees.length / 3;
        trees.push(x - dx, y, -s - dz, x + dx, y, -s + dz, x + dx, y + h, -s + dz, x - dx, y + h, -s - dz);
        for (const scale of [0.31, 0.31, 1.32, 1.32]) {
          const c = scale * shade;
          tints.push(c * warm, c, c * 0.89);
        }
        uv.push(u + 0.001, 0, u + 0.332, 0, u + 0.332, 1, u + 0.001, 1);
        ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
      }
      // Layer two tilted crowns so the top camera also sees the treetops.
      if (d < 135)
        for (const f of [0.28, 0.61]) {
          const n = trees.length / 3;
          const r = w * (1 - f) * 0.91;
          for (let j = 0; j < 6; j++) {
            const b = a + (j * Math.PI) / 3;
            trees.push(x + Math.cos(b) * r, y + h * f, -s + Math.sin(b) * r);
            tints.push(0.47 * shade * warm, 0.62 * shade, 0.51 * shade);
            uv.push(u + 0.166 + Math.cos(b) * 0.117, 0.33 + Math.sin(b) * 0.22);
            ix.push(n + j, n + ((j + 1) % 6), n + 6);
          }
          trees.push(x, y + h * (f + 0.3), -s);
          tints.push(0.83 * shade * warm, shade, 0.92 * shade);
          uv.push(u + 0.166, 0.74);
        }
    }
    if (dock) {
      const cabin = house.clone(),
        s = start + 48;
      cabin.rotation.y = k > 0 ? 0 : Math.PI;
      g.add(cabin);
      houses.push({ cabin, k, s });
    }
    dynamic.push({ k, land: ground.length, wood: trees.length });
  }
  const land = new T.Mesh(surface(ground, paint, faces), mat.cliffs);
  const wood = new T.Mesh(surface(trees, tints, ix, uv), mat.fir);
  land.receiveShadow = true;
  wood.receiveShadow = true;
  g.add(land, wood);

  // The original course tightens by up to 11.25 metres. Shift entire rows,
  // including vegetation and shingle, instead of rebuilding the meshes.
  const rows = [];
  for (const [mesh, name] of [
    [land, 'land'],
    [wood, 'wood'],
  ]) {
    const attr = mesh.geometry.attributes.position;
    const original = new Float32Array(attr.array);
    let first = 0;
    for (const part of dynamic) {
      const end = part[name];
      const list = [];
      for (let i = first; i < end;) {
        const s = -original[i + 2],
          from = i;
        do i += 3;
        while (i < end && Math.abs(s + original[i + 2]) < 2.5);
        const r = river(s);
        list.push({ from, to: i, s, edge: part.k === 1 ? r.right : r.left });
      }
      first = end;
      rows.push({ attr, original, list, k: part.k });
    }
  }
  let last = -100;
  function update(level, cast) {
    wood.castShadow = land.castShadow = cast;
    if (Math.abs(last - level) < 0.07) return;
    last = level;
    for (const { attr, original, list, k } of rows) {
      for (const { from, to, s, edge } of list) {
        const r = river(s),
          dx = (k === 1 ? r.right : r.left) - edge;
        for (let i = from; i < to; i += 3) attr.array[i] = original[i] + dx;
      }
      attr.needsUpdate = true;
    }
    for (const { cabin, k, s } of houses) {
      const r = river(s, level);
      cabin.position.set(k > 0 ? r.right : r.left, 0, -s);
    }
  }
  return {
    g,
    update,
    dispose() {
      g.removeFromParent();
      land.geometry.dispose();
      wood.geometry.dispose();
    },
  };
}

export function valley(scene, climate) {
  const mat = materials(climate),
    chunks = new Map();
  const house = lodge(),
    crossing = bridge(),
    rock = island();
  scene.add(crossing, rock);
  function update(game, cam, view) {
    const current = Math.floor(game.s / len);
    for (const [key, c] of chunks)
      if (key < current - 2 || key > current + 10) {
        c.dispose();
        chunks.delete(key);
      }
    for (let i = current - 2; i <= current + 10; i++) {
      if (!chunks.has(i)) {
        const c = chunk(i, mat, house);
        chunks.set(i, c);
        scene.add(c.g);
      }
      chunks.get(i).update(game.level, i >= current - 1 && i <= current + 2);
    }
    crossing.visible = rock.visible = false;
    for (const f of game.features) {
      if (f.s - game.s < -125) continue;
      if (f.type === 'bridge' && !crossing.visible) {
        crossing.visible = true;
        crossing.position.set(f.x, 0, -f.s);
        crossing.scale.x = f.pier / 40;
        // Cut away only the overhead spans when they pass between camera and jet.
        crossing.getObjectByName('deck').visible =
          view === 'chase' || f.s - game.s > 9 || (f.s - game.s < -10 && f.s + cam.position.z < -8);
      }
      if (f.type === 'island' && !rock.visible) {
        rock.visible = true;
        rock.position.set(f.x, 0, -f.s);
      }
    }
  }
  return update;
}
