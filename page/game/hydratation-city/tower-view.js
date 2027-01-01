import * as T from 'three';
import { bays } from './addresses.js';
import { approach } from './roadside.js';
import { onGarageDrive } from './building-parking.js';
import { relief } from './relief.js';
import { screenHeight } from './roofs.js';
import { buildingNames, glazes, porch, storeyAt, toMap, towerOf } from './towers.js';
import { height, random, street } from './world.js';

// Draws the buildings that towers.js describes. The walls with windows are plain
// quads joined into a few big meshes: the shader puts the rooms behind them. The
// rest is instanced boxes. Small parts are only shown near the observer.
const { PI, abs, atan2, floor, hypot, max, min, round, sign, tan } = Math;
const tint = (color, by) => new T.Color(color).multiplyScalar(by).getHex();
const fonts = [
  '700 46px Georgia,"Hiragino Mincho ProN","Times New Roman",serif',
  '600 44px "Avenir Next","Hiragino Kaku Gothic ProN","Segoe UI",Arial,sans-serif',
  '300 46px "Helvetica Neue","Hiragino Kaku Gothic ProN","Segoe UI",Arial,sans-serif',
  '700 44px Rockwell,"American Typewriter","Hiragino Mincho ProN",Georgia,serif',
];
const masonry = new Set(['brick', 'sash', 'loft']);

function prism(points) {
  // Points across x and up y, one metre along z
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  const geo = new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
  geo.computeVertexNormals();
  return geo;
}
function archway() {
  const shape = new T.Shape();
  shape.absarc(0, 0, 0.5, 0, PI, false);
  shape.absarc(0, 0, 0.37, PI, 0, true);
  return new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -0.5);
}

export function towerView({ add, canvas, cladding, concrete, pavement, facades, faces, spray, entries, retail, cube }) {
  const shapes = {
    box: cube,
    cylinder: new T.CylinderGeometry(0.5, 0.5, 1, 18),
    cone: new T.ConeGeometry(0.5, 1, 18),
    spire: new T.ConeGeometry(0.7071, 1, 4, 1, false, PI / 4),
    ball: new T.SphereGeometry(0.5, 12, 8),
    dome: new T.SphereGeometry(0.5, 18, 8, 0, 2 * PI, 0, PI / 2),
    gable: prism([[-0.5, -0.5], [0.5, -0.5], [0, 0.5]]),
    // A north light: upright on the street side
    shed: prism([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5]]),
    arch: archway(),
    disc: new T.CylinderGeometry(0.5, 0.5, 1, 18, 1, false, 0, PI).rotateX(-PI / 2).rotateZ(PI / 2),
  };
  const bars = cladding(
    canvas(128, 128, (c) => {
      c.fillStyle = '#fff';
      for (let i = 0; i < 8; i++) c.fillRect(i * 16 + 5, 0, 5, 128);
      c.fillRect(0, 0, 128, 8);
      c.fillRect(0, 118, 128, 6);
    }), 0.96, { surface: 'concrete', metres: 3.6 });
  bars.alphaTest = 0.45;
  bars.side = T.DoubleSide;
  bars.metalness = 0.4;
  const fan = canvas(256, 192, (c) => {
    c.fillStyle = '#c1bbb0';
    c.fillRect(0, 0, 256, 192);
    c.fillStyle = '#35393d';
    c.beginPath();
    c.arc(94, 95, 81, 0, 7);
    c.fill();
    c.fillStyle = '#aeaea9';
    for (let i = 16; i <= 174; i += 8) c.fillRect(10, i, 176, 3);
    c.fillStyle = '#456675';
    c.fillRect(193, 25, 47, 13);
  });
  const door = canvas(512, 384, (c) => {
    const glass = c.createLinearGradient(0, 0, 0, 384);
    glass.addColorStop(0, '#253342');
    glass.addColorStop(0.3, '#627786');
    glass.addColorStop(0.82, '#2e434e');
    glass.addColorStop(1, '#18292f');
    c.fillStyle = glass;
    c.fillRect(0, 0, 512, 384);
    c.fillStyle = '#9faeae50';
    c.fillRect(0, 42, 512, 7);
    c.fillRect(0, 193, 512, 18);
    c.fillStyle = '#212e36';
    for (const i of [0, 98, 251, 404, 502]) c.fillRect(i, 0, 10, 384);
    for (const j of [0, 69, 360]) c.fillRect(0, j, 512, 12);
    c.fillStyle = '#d6d1bf';
    for (const i of [226, 280]) c.fillRect(i, 185, 6, 95);
  });
  const cells = canvas(512, 512, (c) => {
    c.fillStyle = '#c3c8cb';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        c.fillStyle = '#1a2b4a';
        c.fillRect(i * 128 + 4, j * 128 + 4, 120, 120);
        c.fillStyle = '#5b78a34d';
        for (let k = 1; k < 6; k++) c.fillRect(i * 128 + 4 + k * 20, j * 128 + 4, 1.5, 120), c.fillRect(i * 128 + 4, j * 128 + 4 + k * 20, 120, 1.5);
      }
  });
  const lobby = new T.MeshStandardMaterial({ roughness: 0.29, metalness: 0.23, map: door, emissiveMap: door, emissive: 0xffd7a0 });
  const joined = (options, more) => relief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, ...more }), options);
  const surfaces = {
    concrete,
    plaster: relief(new T.MeshStandardMaterial({ roughness: 0.84 }), { surface: 'plaster', metres: 2.4, depth: 1.4, tint: 0.9, stain: 0.3 }),
    brick: retail.surfaces.brick,
    louvre: retail.surfaces.slats,
    boards: retail.surfaces.boards,
    plain: retail.surfaces.plain,
    metal: retail.surfaces.metal,
    slate: relief(new T.MeshStandardMaterial({ roughness: 0.8 }), { surface: 'tile', metres: 2.5, depth: 0.9, stain: 0.25 }),
    bars,
    fan: new T.MeshStandardMaterial({ map: fan }),
    solar: cladding(cells, 3.2, { surface: 'concrete', metres: 3.6, depth: 0 }),
    lobby,
    glass: new T.MeshStandardMaterial({ roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.38, depthWrite: false }),
    water: new T.MeshStandardMaterial({ roughness: 0.08, metalness: 0.1 }),
    lamp: new T.MeshBasicMaterial(),
  };
  surfaces.solar.roughness = 0.25;
  const skins = {
    deck: joined({ surface: 'grain', metres: 1.6, depth: 1, tint: 0.6, stain: 0.5 }),
    slate: joined({ surface: 'tile', metres: 2.5, depth: 1.1, stain: 0.3 }, { roughness: 0.8 }),
  };
  const kinds = Object.keys(faces), looks = Object.values(faces);
  const bases = looks.map(({ base }) => new T.Color(base));
  // Four names per row and the digits below them
  const writing = canvas(2048, 1152, (c) => {
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    buildingNames.forEach((name, i) => {
      const font = (i + floor(i / 4)) % 4;
      c.font = fonts[font];
      c.letterSpacing = font === 2 ? '6px' : '2px';
      c.fillText(font === 1 || font === 2 ? name.toUpperCase() : name, 256 + (i % 4) * 512, floor(i / 4) * 64 + 33, 490);
    });
    c.letterSpacing = '0px';
    c.font = '600 92px "Avenir Next","Segoe UI",Arial,sans-serif';
    for (let i = 0; i < 10; i++) c.fillText(i, i * 100 + 50, 1090);
  });
  writing.anisotropy = 8;
  const night = { value: 0 };
  const lettering = new T.MeshStandardMaterial({
    map: writing, emissiveMap: writing, emissive: 0xffffff, roughness: 0.6, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  lettering.onBeforeCompile = (shader) => {
    shader.uniforms.night = night;
    shader.vertexShader = 'attribute vec4 cell;attribute float power;varying float vPower;\n' +
      shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=vEmissiveMapUv=cell.xy+uv*cell.zw;vPower=power;');
    shader.fragmentShader = 'varying float vPower;uniform float night;\n' +
      shader.fragmentShader.replace('#include <emissivemap_fragment>',
        'totalEmissiveRadiance=diffuseColor.rgb*(vPower*(.18+3.4*night)+.25*night);');
  };

  const walls = new Map(), bulk = new Map(), fine = new Map(), joints = new Map(), texts = [];
  const part = (map, key, make) => map.get(key) ?? (map.set(key, make()), map.get(key));
  const quarter = (x, z) => floor(x / 600) + ':' + floor(z / 600);

  function sidewalks(b) {
    // Paving between a building of the avenue and the cross street
    const { x, z, w, d } = b;
    for (const side of [-1, 1]) {
      const X = x + (side * w) / 2, gap = street(X) - 15;
      if (gap <= 0 || gap > 10 || (round(X / 200) * 200 - X) * side <= 0) continue;
      const y = height(X), rise = height(X + side * gap) - y;
      const tilt = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), atan2(side * rise, gap));
      add(pavement, X + (side * gap) / 2, y + rise / 2 - 0.072, z, hypot(gap, rise), 0.213, d, cube, tilt, 'flat');
    }
  }

  function building(b) {
    const t = towerOf.get(b), { w, d, base, low, roof, step, F, x, z, nx, nz, avenue, civic } = t;
    const rng = random(4001 + t.id * 131), turn = atan2(nx, nz);
    for (let i = 0; i < 4; i++) rng();
    const facing = new T.Matrix4().makeRotationY(turn).setPosition(x, 0, z);
    const euler = new T.Euler(0, 0, 0, 'YXZ'), q = new T.Quaternion();
    const place = (u, y, f, sx, sy, sz, rx = 0, ry = 0, rz = 0) =>
      new T.Matrix4().compose(new T.Vector3(u, y, f), q.setFromEuler(euler.set(rx, ry, rz)), new T.Vector3(sx, sy, sz)).premultiply(facing);
    let shape = 'box', store = bulk;
    const put = (surface, color, ...at) => {
      // The drawing of the concrete is grey already.
      if (surface === 'concrete' && color !== 0xffffff) color = tint(color, 1.7);
      // Shapes that few buildings have are drawn together for the whole city.
      const rare = shape !== 'box' || ['solar', 'boards', 'brick', 'lobby', 'water'].includes(surface);
      const key = [store === fine ? floor(x / 200) + ':' + floor(z / 200) : rare || quarter(x, z), surface, shape].join();
      part(store, key, () => ({ surface, shape, list: [] })).list.push([place(...at), color]);
    };
    const as = (kind, draw) => {
      const was = shape;
      shape = kind;
      draw();
      shape = was;
    };
    const small = (draw) => {
      const was = store;
      store = fine;
      draw();
      store = was;
    };
    const Y = (n) => storeyAt(t, n);
    const write = (i, u, y, f, tall, color, power, ry = 0) =>
      texts.push({ matrix: place(u, y, f, tall * 8, tall, 1, 0, ry), cell: [(i % 4) / 4, 1 - ((floor(i / 4) + 1) * 64) / 1152, 0.25, 64 / 1152], power, color });

    // The corners of an outline as straight walls, with what the ends need to
    // meet the next wall when they stand `out` metres in front.
    function edgesOf(poly) {
      const n = poly.length, list = poly.map((p, i) => {
        const e = poly[(i + 1) % n], du = e[0] - p[0], df = e[1] - p[1], L = hypot(du, df);
        const nu = df / L, nf = -du / L;
        return { p, q: e, L, nu, nf, u: (p[0] + e[0]) / 2, f: (p[1] + e[1]) / 2, ry: atan2(nu, nf), side: abs(nf) >= abs(nu) ? (nf > 0 ? 'front' : 'back') : nu > 0 ? 'right' : 'left', square: max(abs(nf), abs(nu)) > 0.99 };
      });
      for (const [i, e] of list.entries()) {
        const next = list[(i + 1) % n], turn = Math.asin(max(-1, min(1, e.nu * next.nf - e.nf * next.nu)));
        e.after = next.before = tan(turn / 2);
      }
      return list;
    }
    // `s` runs along the wall to the right, `o` out of it.
    const on = (e, surface, color, s, y, o, sx, sy, sz, rx = 0, rz = 0) =>
      put(surface, color, e.u + s * e.nf + o * e.nu, y, e.f - s * e.nu + o * e.nf, sx, sy, sz, rx, e.ry, rz);
    const strip = (e, surface, color, y, o, sy, sz) => {
      const reach = o + sz / 2, a = e.after * reach, c = e.before * reach;
      on(e, surface, color, (c - a) / 2, y, o, e.L + a + c + 0.01, sy, sz);
    };
    const ring = (edges, surface, color, y, o, sy, sz, only) => {
      for (const e of edges) if (!e.hidden && (!only || only(e))) strip(e, surface, color, y, o, sy, sz);
    };

    // Seeds that every wall of the building shares. Whole 512ths.
    const seed = [floor(rng() * 512) / 512, floor(rng() * 512) / 512];
    const toWorld = (u, f) => toMap(t, u, f);
    function wall(e, face, tone, glaze, from, to, rise) {
      const i = kinds.indexOf(face), { wide = 3.6, span = 1 } = looks[i];
      const mesh = part(walls, i + ':' + quarter(x, z), () => ({ i, position: [], normal: [], uv: [], plot: [], tone: [], glaze: [] }));
      const n = max(1, round(e.L / wide)), shift = floor(rng() * 4) * span, row = floor(rng() * 4);
      const c = new T.Color(tone).multiplyScalar(1.12), paint = [c.r / bases[i].r, c.g / bases[i].g, c.b / bases[i].b], glass = glazes[glaze ?? 'clear'];
      const normal = [e.nu * nz + e.nf * nx, 0, -e.nu * nx + e.nf * nz];
      const corner = ([u, f], right, level) => {
        const at = toWorld(u, f), y = Y(level);
        mesh.position.push(at.x, y, at.z);
        mesh.normal.push(...normal);
        mesh.uv.push((shift + (right ? n : 0)) / 4, (level + row) / 4);
        mesh.plot.push(y - base, max(0, Y(to) - y), ...seed);
        mesh.tone.push(...paint);
        mesh.glaze.push(...glass);
      };
      const tp = to + rise(e.p[1]), tq = to + rise(e.q[1]);
      for (const [end, right, level] of [[e.p, 1, from], [e.q, 0, tq], [e.q, 0, from], [e.p, 1, from], [e.p, 1, tp], [e.q, 0, tq]]) corner(end, right, level);
    }
    function sheet(kind, triangles, color) {
      const mesh = part(joints, kind + ':' + quarter(x, z), () => ({ kind, position: [], normal: [], color: [] }));
      const c = new T.Color(color), a = new T.Vector3(), v = new T.Vector3();
      for (const tri of triangles) {
        const at = tri.map(([u, y, f]) => {
          const { x, z } = toWorld(u, f);
          return new T.Vector3(x, y, z);
        });
        a.subVectors(at[1], at[0]).cross(v.subVectors(at[2], at[0])).normalize();
        for (const p of at) mesh.position.push(p.x, p.y, p.z), mesh.normal.push(a.x, a.y, a.z), mesh.color.push(c.r, c.g, c.b);
      }
    }
    function cap(poly, color, y, up = true) {
      const outline = poly.map(([u, f]) => new T.Vector2(u, f));
      sheet('deck', T.ShapeUtils.triangulateShape(outline, []).map((tri) => {
        const at = tri.map((i) => [poly[i][0], y(poly[i][1]), poly[i][1]]);
        // Upwards when the outline turns the other way seen from above
        return up ? [at[0], at[2], at[1]] : at;
      }), color);
    }

    for (const v of t.volumes) {
      const { poly, from, to, face, tone, glaze, blank = {}, tilt = [0, 0] } = v, edges = edgesOf(poly);
      const f0 = min(...poly.map((p) => p[1])), f1 = max(...poly.map((p) => p[1]));
      const rise = (f) => tilt[0] + ((tilt[1] - tilt[0]) * (f - f0)) / (f1 - f0);
      const y0 = Y(from), y1 = Y(to), H = y1 - y0, kind = typeof face === 'string' ? face : face.front;
      const rough = masonry.has(kind) ? 'brick' : ['stone', 'piers'].includes(kind) ? 'concrete' : 'plaster';
      const pale = tint(tone, 1.12), dark = tint(tone, 0.72);
      for (const e of edges) {
        if (v.open === e.side) {
          e.hidden = true;
          continue;
        }
        const drawn = blank[e.side] && e.square ? null : typeof face === 'string' ? face : face[e.side];
        if (drawn) wall(e, drawn, tone, glaze, from, to, rise);
        else on(e, rough, tone, 0, (y0 + y1) / 2, -0.1, e.L, H, 0.2);
        // Bands of colour that run up beside the windows
        if (v.stripes && drawn === 'render' && e.L > 9)
          for (const s of [-1, 1]) on(e, 'plaster', v.stripes.color, s * e.L * 0.18, (y0 + y1) / 2, 0.02, v.stripes.w * 0.5, H, 0.12);
      }
      const shades = { gravel: 0x8b8983, tiles: 0xb9ab97, zinc: 0x7b858b };
      if (v.deck !== 'none') cap(poly, shades[v.deck], (f) => Y(to + rise(f)) + 0.01);
      if (v.under) cap(poly, 0xa79a88, () => y0 - 0.01, false);

      for (const { every, at, from: first = 1, out, h, color, front } of v.bands ?? []) {
        const levels = [...(at ?? [])];
        if (every) for (let k = first; k < to; k += every) if (k > from) levels.push(k);
        const only = front && ((e) => e.nf > 0.25 || (poly.length < 12 && e.nf > -0.5));
        for (const k of new Set(levels)) if (k >= from && k <= to) ring(edges, rough === 'brick' ? 'concrete' : 'plaster', color ?? (rough === 'brick' ? 0xc9bda9 : pale), Y(k), out / 2 - 0.05, h, out + 0.1, only);
      }
      for (const { every, out, w: wide, tone: same, over = 0 } of v.fins ?? [])
        for (const e of edges) {
          if (e.L < 3 || (blank[e.side] && e.square) || e.hidden) continue;
          const face = typeof v.face === 'string' ? v.face : v.face[e.side], bay = looks[kinds.indexOf(face)]?.wide ?? 3.6, n = max(1, round(e.L / bay));
          for (let k = 0; k <= n; k += every) {
            // Nothing stands in front of the door.
            const s = (k / n - 0.5) * (e.L - (same ? wide * 0.6 : 0)), foot = !from && e.side === 'front' && abs(e.u + s) < 4 ? Y(1) + 0.35 : y0;
            on(e, same ? rough : 'metal', same ? tone : 0x59646a, s, (foot + y1 + over) / 2, out / 2 - 0.05, wide, y1 - foot + over, out + 0.1);
          }
        }
      if (v.grooves) for (let k = 1; k < 6; k++) ring(edges, 'plain', tint(tone, 0.5), y0 + (H * k) / 6, 0.005, 0.035, 0.03);
      if (v.lit) ring(edges, 'lamp', 0xffd9a0, y0 + 0.95, 0.32, 0.05, 0.05);
      if (v.braces)
        for (const e of edges) {
          const n = max(1, round(H / (e.L * 1.15))), h = H / n, long = hypot(e.L, h), lean = atan2(h, e.L);
          for (let k = 0; k < n; k++) for (const s of [-1, 1]) on(e, 'metal', v.braces.color, 0, y0 + (k + 0.5) * h, 0.24, long, v.braces.w, 0.4, 0, s * lean);
          for (let k = 0; k <= n; k++) strip(e, 'metal', v.braces.color, y0 + k * h, 0.24, v.braces.w * 0.9, 0.42);
          on(e, 'metal', v.braces.color, e.L / 2, (y0 + y1) / 2, 0.2, v.braces.w * 1.3, H, 0.6);
        }

      const top = Y(to);
      const parapet = (h, color = tone, surface = rough) => {
        ring(edges, surface, color, top + h / 2, -0.16, h, 0.36);
        ring(edges, 'plain', tint(color, 0.85), top + h + 0.04, -0.14, 0.1, 0.52);
      };
      switch (v.rim) {
        case 'parapet':
          parapet(0.95);
          break;
        case 'cornice':
        case 'bracket':
          parapet(0.8);
          ring(edges, 'plain', pale, top - 0.12, 0.17, 0.26, 0.4);
          ring(edges, 'plain', pale, top + 0.14, 0.32, 0.28, 0.7);
          if (v.rim === 'bracket')
            small(() => {
              for (const e of edges) {
                const n = round(e.L / 1.2);
                if (!e.hidden && !blank[e.side]) for (let k = 0; k <= n; k++) on(e, 'plain', pale, (k / n - 0.5) * (e.L - 0.3), top - 0.4, 0.22, 0.2, 0.5, 0.44);
              }
            });
          break;
        case 'corbel':
          for (const [i, o] of [0.06, 0.14, 0.22].entries()) ring(edges, 'brick', tone, top - 0.36 + i * 0.2, o / 2, 0.2, o + 0.1);
          parapet(0.9);
          break;
        case 'band':
          ring(edges, 'plaster', pale, top + 0.35, 0.02, 1.1, 0.4);
          break;
        case 'steps':
          parapet(1.3);
          ring(edges, 'concrete', pale, top + 0.02, 0.08, 0.36, 0.3);
          break;
        case 'screen':
          ring(edges, 'louvre', dark, top + screenHeight / 2, -0.1, screenHeight, 0.16);
          ring(edges, 'metal', dark, top + screenHeight + 0.04, -0.1, 0.12, 0.3);
          break;
        case 'rail':
          ring(edges, 'plain', pale, top + 0.12, -0.16, 0.26, 0.36);
          small(() => ring(edges, 'bars', 0x3d474b, top + 0.72, -0.16, 0.96, 0.03));
          break;
        case 'glass':
          ring(edges, 'plain', pale, top + 0.1, -0.12, 0.22, 0.3);
          small(() => {
            ring(edges, 'glass', 0xb9d3d6, top + 0.68, -0.12, 0.94, 0.03);
            ring(edges, 'metal', 0x8b9599, top + 1.18, -0.12, 0.05, 0.07);
          });
      }

      for (const { side, from: first, to: last = to, mode, depth, rail, accent } of v.balconies ?? []) {
        const e = edges.filter((o) => o.side === side && o.square).sort((a, c) => c.L - a.L)[0];
        const out = min(depth, (t.free[side] ?? 9) - 0.8);
        if (!e || e.L < 5 || out < 0.6) continue;
        const n = max(1, round(e.L / 3.6)), bay = e.L / n;
        for (let level = max(first, from); level < last; level++) {
          const runs = [], y = Y(level);
          if (mode === 'full') runs.push([0, n]);
          else if (mode === 'pairs') for (let k = (n % 3) >> 1; k < n; k += 3) runs.push([k, min(n, k + 2)]);
          else if (mode === 'corner') runs.push([0, 2], [n - 2, n]);
          else for (let k = (level + v.from) % 2; k < n; k += 2) runs.push([k, k + 1]);
          for (const [a, c] of runs) {
            if (c <= a || a < 0) continue;
            const s = ((a + c) / 2) * bay - e.L / 2, wide = (c - a) * bay - (mode === 'full' ? 0.1 : 0.5), solid = rail === 'solid';
            on(e, 'plaster', 0xe4dfd4, s, y - 0.04, out / 2, wide, 0.2, out);
            if (solid) on(e, 'plaster', accent ?? pale, s, y + 0.5, out - 0.06, wide, 0.9, 0.1);
            small(() => {
              const surface = rail === 'glass' ? 'glass' : 'bars', color = rail === 'glass' ? 0xb9d3d6 : 0x2f383c;
              if (!solid) {
                on(e, surface, color, s, y + 0.54, out - 0.05, wide, 0.94, 0.025);
                on(e, 'metal', rail === 'glass' ? 0x9aa4a8 : 0x2f383c, s, y + 1.03, out - 0.05, wide, 0.05, 0.07);
              }
              for (const k of [-1, 1]) on(e, solid ? 'plaster' : surface, solid ? accent ?? pale : color, s + k * (wide / 2 - 0.04), y + 0.52, out / 2, solid ? 0.1 : 0.025, solid ? 0.94 : 0.9, out - 0.1);
              if (mode === 'full') for (let k = 2; k < n; k += 2) on(e, 'plaster', pale, k * bay - e.L / 2, y + step / 2, out / 2 - 0.1, 0.12, step - 0.2, out - 0.3);
              // Somebody lives here: a table, a plant or the washing.
              const lives = rng(), at = s + (rng() - 0.5) * wide * 0.5;
              if (out > 1) {
                if (lives < 0.22) as('cylinder', () => (on(e, 'plain', 0xe9e3d6, at, y + 0.7, out * 0.45, 0.62, 0.05, 0.62), on(e, 'plain', 0x4b5357, at, y + 0.38, out * 0.45, 0.06, 0.62, 0.06)));
                else if (lives < 0.45) as('cylinder', () => on(e, 'plain', 0xa9674a, at, y + 0.26, out * 0.45, 0.42, 0.42, 0.42)), as('ball', () => on(e, 'plain', [0x4f7a3f, 0x3f6b3e, 0x6b8f45][floor(rng() * 3)], at, y + 0.78, out * 0.45, 0.72, 0.8, 0.66));
                else if (lives < 0.56) on(e, 'plain', [0xf0ece4, 0xc9785a, 0x86a0b0, 0xe0b45c][floor(rng() * 4)], at, y + 0.72, out - 0.02, 1.1, 0.72, 0.05);
              }
            });
          }
        }
      }
    }

    // Everything that stands on a roof
    const leafy = (u, y, f, size, tall, kind = rng() < 0.25 ? 2 : rng() < 0.5 ? 0 : 1, n = 3) => {
      const at = toWorld(u, f);
      spray(at.x, y + tall * 0.45, at.z, size, tall, kind, n);
    };
    function planted(u, y, f, wide, deep, tall = 0.55, box = 0x8f7a62) {
      put('boards', box, u, y + tall / 2, f, wide, tall, deep);
      put('plain', 0x4a3a2c, u, y + tall, f, wide - 0.12, 0.04, deep - 0.12);
      const long = max(wide, deep), n = max(1, round(long / 1.5));
      for (let k = 0; k < n; k++) {
        const s = ((k + 0.5) / n - 0.5) * long;
        leafy(wide > deep ? u + s : u, y + tall, wide > deep ? f : f + s, 1.7, 1.25, undefined, 2);
      }
    }
    const units = (u, y, f, n) => {
      for (let k = 0; k < n; k++) {
        const U = u + ((k % 2) - 0.5) * 2, V = f + (floor(k / 2) - (n / 2 - 1) / 2) * 1.8;
        put('metal', 0xb9bebd, U, y + 0.72, V, 1.5, 1.1, 1.3);
        as('cylinder', () => put('metal', 0x3a4246, U, y + 1.3, V, 1, 0.08, 1));
      }
    };
    for (const o of t.tops) {
      const { type, u = 0, f = 0, w: W, d: D, h, at } = o, y = Y(at);
      if (type === 'plant') {
        const color = o.color ?? 0xb9bab4;
        put('louvre', color, u, y + h / 2, f, W, h, D);
        put('metal', tint(color, 0.7), u, y + h + 0.08, f, W + 0.4, 0.16, D + 0.4);
        if (W > 5) units(u, y + h + 0.1, f, 2);
        put('plain', 0x4b5357, u + W * 0.25, y + 1.05, f + D / 2 + 0.03, 1, 2.1, 0.08);
      } else if (type === 'units') units(u, y, f, o.n);
      else if (type === 'stairs') {
        put('plaster', 0xc9c4b8, u, y + 1.3, f, 2.8, 2.6, 3.4);
        put('metal', 0x5b666b, u, y + 2.72, f + 0.1, 3.1, 0.14, 3.9);
        put('plain', t.accent, u, y + 1.05, f + 1.72, 1, 2.1, 0.08);
      } else if (type === 'chimney') {
        const tall = o.tall ?? 1.9;
        put('brick', 0x8a4a38, u, y + tall / 2, f, 1.5, tall, 0.9);
        put('concrete', 0xb7b4aa, u, y + tall + 0.08, f, 1.7, 0.16, 1.1);
        for (const s of [-1, 1]) as('cylinder', () => put('plain', 0xb06a48, u + s * 0.36, y + tall + 0.4, f, 0.34, 0.56, 0.34));
      } else if (type === 'tank') {
        for (const s of [-1, 1]) for (const k of [-1, 1]) put('metal', 0x4b4f50, u + s * 1.05, y + 1.4, f + k * 1.05, 0.14, 2.8, 0.14);
        put('metal', 0x4b4f50, u, y + 2.8, f, 2.7, 0.14, 2.7);
        as('cylinder', () => {
          put('boards', 0x8a5f41, u, y + 4.3, f, 3, 2.9, 3);
          for (const k of [3.2, 4.2, 5.2]) put('metal', 0x3c3f40, u, y + k, f, 3.06, 0.07, 3.06);
        });
        as('cone', () => put('metal', 0x565b5d, u, y + 6.35, f, 3.4, 1.2, 3.4));
      } else if (type === 'solar') {
        const n = max(1, floor(D / 2.3)), wide = max(2, W);
        for (let k = 0; k < n; k++) {
          const V = f + ((k + 0.5) / n - 0.5) * D;
          put('solar', 0xffffff, u, y + 0.75, V, wide, 0.07, 1.7, 0.42);
          for (const s of [-1, 1]) put('metal', 0x8b9599, u + s * wide * 0.42, y + 0.36, V - 0.4, 0.07, 1, 0.07);
        }
      } else if (type === 'mast') {
        put('metal', 0x7c878c, u, y + h / 2, f, 0.18, h, 0.18);
        for (let k = 1; k < 4; k++) put('metal', 0x9aa4a8, u, y + h * (0.5 + k * 0.13), f, 1.5 - k * 0.32, 0.06, 0.06);
        if (o.red) as('ball', () => put('lamp', 0xff3325, u, y + h + 0.2, f, 0.5, 0.5, 0.5));
      } else if (type === 'dish') {
        put('metal', 0x7c878c, u, y + 0.8, f, 0.2, 1.6, 0.2);
        as('dome', () => put('plain', 0xe9ebea, u, y + 1.9, f, 2.6, 1.3, 2.6, -2.2));
      } else if (type === 'flag') {
        as('cylinder', () => put('metal', 0xc7ced2, u, y + h / 2, f, 0.1, h, 0.1));
        put('plain', o.color, u + 0.85, y + h - 0.6, f, 1.7, 1.05, 0.03, 0, 0.2);
      } else if (type === 'lantern') {
        // A corner turret with a copper dome
        as('cylinder', () => {
          put('concrete', t.volumes[0].tone, u, y + 1.1, f, 4.4, 4.2, 4.4);
          put('plain', 0xe2dbcc, u, y + 3.24, f, 4.9, 0.24, 4.9);
          for (let k = 0; k < 6; k++) put('lamp', 0x8a6a3c, u + 2.17 * Math.sin(k * 1.047), y + 1.7, f + 2.17 * Math.cos(k * 1.047), 0.62, 1.5, 0.3);
        });
        as('dome', () => put('metal', 0x6fa394, u, y + 3.34, f, 4.6, 5.4, 4.6));
        as('cone', () => put('metal', 0xc9a24f, u, y + 7, f, 0.3, 2.2, 0.3));
      } else if (type === 'pergola') {
        const beam = 0x9b7350, n = max(3, round(W / 0.9));
        for (const s of [-1, 1]) {
          for (const k of [-1, 1]) put('plain', beam, u + (s * W) / 2, y + 1.3, f + (k * D) / 2, 0.16, 2.6, 0.16);
          put('plain', beam, u, y + 2.6, f + (s * D) / 2, W + 0.5, 0.18, 0.12);
        }
        small(() => {
          for (let k = 0; k <= n; k++) put('plain', beam, u + (k / n - 0.5) * W, y + 2.76, f, 0.09, 0.16, D + 0.7);
          put('plain', 0xb98a5c, u, y + 0.72, f, 1.9, 0.07, 0.9);
          for (const s of [-1, 1]) put('plain', 0xb98a5c, u, y + 0.42, f + s * 0.8, 1.7, 0.07, 0.36), put('metal', 0x4b5357, u + s * 0.8, y + 0.36, f, 0.06, 0.7, 0.8);
        });
        for (const s of [-1, 1]) planted(u + s * (W / 2 + 0.7), y, f, 0.8, D * 0.8);
      } else if (type === 'garden') {
        cap([[u - W / 2, f - D / 2], [u + W / 2, f - D / 2], [u + W / 2, f + D / 2], [u - W / 2, f + D / 2]], 0x6f8a4a, () => y + 0.06);
        for (const s of [-1, 1]) planted(u, y, f + s * (D / 2 - 0.4), W, 0.8);
        if (o.trees)
          for (const s of [-1, 1]) {
            const U = u + s * W * 0.24;
            as('cylinder', () => put('plain', 0x5b4534, U, y + 1.5, f, 0.24, 3, 0.24));
            leafy(U, y + 2.4, f, 4.2, 3.8, s > 0 ? 2 : 0, 5);
          }
        else small(() => put('boards', 0x9b7350, u, y + 0.44, f, min(2.4, W * 0.5), 0.1, 0.5));
      } else if (type === 'pool') {
        put('plaster', 0xe9e4d8, u, y + 0.5, f, W, 1, D);
        put('water', 0x2f93ad, u, y + 1.02, f, W - 0.9, 0.05, D - 0.9);
        small(() => {
          for (let k = 0; k < 3; k++) put('plain', 0xf4f1ea, u + W / 2 + 1.1, y + 0.34, f + (k - 1) * 1.5, 1.9, 0.12, 0.66, 0, 0, 0.12);
        });
      } else if (type === 'hedges') {
        // On the ledge between two outlines
        const [l, r, k, e] = o.outer, [L, R, , E] = o.inner;
        if (e - E > 1.4) for (let s = l + 2.2; s < r - 1; s += 4.4) planted(s, y, e - 0.85, 3, 0.8);
        for (const [a, c] of [[l, L], [r, R]]) if (abs(a - c) > 1.1) for (let s = k + 2; s < e - 2; s += 5) planted(a - sign(a) * 0.75, y, s, 0.75, 3);
      } else if (type === 'skygarden') {
        const [l, r, k, e] = o.outer, tall = 2 * step;
        for (const U of [l + 0.6, l + (r - l) / 3, l + ((r - l) * 2) / 3, r - 0.6]) for (const V of [k + 0.6, e - 0.6]) as('cylinder', () => put('plaster', 0xe4dfd4, U, y + tall / 2, V, 0.7, tall, 0.7));
        for (const s of [k + 1.6, e - 1.6]) planted((l + r) / 2, y, s, (r - l) * 0.8, 1);
        for (const s of [-1, 1])
          for (const V of [k + 2.6, e - 2.6]) {
            const U = s * (r - l) * 0.26;
            as('cylinder', () => put('plain', 0x5b4534, U, y + 1.4, V, 0.22, 2.8, 0.22));
            leafy(U, y + 2.3, V, 3.6, 3.2, s > 0 ? 0 : 1, 4);
          }
        ring(edgesOf([[l, k], [r, k], [r, e], [l, e]]), 'glass', 0xb9d3d6, y + 0.6, -0.1, 1.1, 0.03);
        put('lamp', 0xffd9a0, (l + r) / 2, y + tall - 0.1, (k + e) / 2, (r - l) * 0.7, 0.05, 0.2);
      } else if (type === 'sawtooth') {
        const n = max(2, round(D / 5)), deep = D / n;
        for (let k = 0; k < n; k++) {
          const V = f + ((k + 0.5) / n - 0.5) * D;
          // The prism runs along the front, so its section turns a quarter.
          as('shed', () => put('metal', 0x7f898d, u, y + 1.15, V, deep, 2.3, W, 0, -PI / 2));
          put('glass', 0x9fb9c4, u, y + 1.2, V + deep / 2 + 0.03, W - 0.6, 1.8, 0.04);
          const m = round(W / 1.6);
          for (let s = 0; s <= m; s++) put('metal', 0x39424a, u + (s / m - 0.5) * (W - 0.6), y + 1.2, V + deep / 2 + 0.05, 0.08, 1.9, 0.06);
        }
      } else if (type === 'gable') {
        as('gable', () => {
          put('plaster', o.color, u, y + h / 2 - 0.12, f, W, h, D);
          put('louvre', o.zinc, u, y + h / 2 + 0.12, f, W + 0.7, h + 0.1, D - 0.5);
        });
        for (const s of [-1, 1]) {
          const lean = atan2(h, W / 2), long = hypot(h, W / 2) + 0.5;
          for (const V of [-1, 1]) put('metal', tint(o.zinc, 0.8), u + s * W * 0.255, y + h / 2 + 0.12, f + V * (D / 2 + 0.1), long, 0.24, 0.6, 0, 0, -s * lean);
          // Roof windows
          for (let k = -1; k <= 1; k++) put('glass', 0x9fb9c4, u + s * W * 0.25, y + h / 2 + 0.36, f + k * D * 0.28, 1.7, 0.06, 1.2, 0, 0, -s * lean);
        }
        const wide = W * 0.24;
        for (const V of [-1, 1]) {
          put('metal', 0x2f383c, u, y + h * 0.3, f + V * (D / 2 + 0.01), wide, h * 0.44, 0.1);
          put('lamp', 0x4a5a60, u, y + h * 0.3, f + V * (D / 2 + 0.05), wide - 0.24, h * 0.44 - 0.24, 0.06);
        }
      } else if (type === 'mansard') {
        const inner = [], { outline } = o, edges = edgesOf(outline), tall = step + 0.5, lean = 1.7;
        for (let k = 0; k < outline.length; k++) {
          const a = edges[(k + outline.length - 1) % outline.length], c = edges[k], den = a.nu * c.nf - a.nf * c.nu;
          const da = a.nu * outline[k][0] + a.nf * outline[k][1] - lean, dc = c.nu * outline[k][0] + c.nf * outline[k][1] - lean;
          inner.push([(da * c.nf - dc * a.nf) / den, (dc * a.nu - da * c.nu) / den]);
        }
        outline.forEach((p, k) => {
          const e = outline[(k + 1) % outline.length], P = inner[k], E = inner[(k + 1) % outline.length], top = y + tall;
          sheet('slate', [[[p[0], y, p[1]], [E[0], top, E[1]], [e[0], y, e[1]]], [[p[0], y, p[1]], [P[0], top, P[1]], [E[0], top, E[1]]]], o.color);
        });
        cap(inner, 0x6d7274, () => y + tall);
        ring(edgesOf(inner), 'metal', 0x565b5d, y + tall + 0.06, 0, 0.2, 0.3);
        ring(edges, 'plain', 0xe2dbcc, y + 0.02, 0.24, 0.34, 0.62);
        for (const e of edges) {
          const n = floor(e.L / 3.6);
          for (let k = 0; k < n; k++) {
            const s = ((k + 0.5) / n - 0.5) * (e.L - 1.6);
            on(e, 'plain', 0xe2dbcc, s, y + 1.75, -0.75, 1.5, 2.1, 1.3);
            on(e, 'plain', 0x2f383c, s, y + 1.72, -0.08, 1.1, 1.6, 0.06);
            on(e, 'lamp', rng() < 0.4 ? 0xb98a4a : 0x2a3238, s, y + 1.72, -0.04, 0.96, 1.46, 0.05);
            on(e, 'plain', 0xe2dbcc, s, y + 1.72, 0, 0.06, 1.5, 0.05);
            as('gable', () => on(e, 'metal', o.color, s, y + 3.05, -0.78, 1.8, 0.56, 1.5));
          }
        }
      } else if (type === 'spire') {
        let half = W, at = y;
        for (const k of [0.78, 0.56, 0.36]) {
          half = W * k;
          put('concrete', o.color, u, at + h * 0.075, f, half, h * 0.15, half);
          put('metal', o.crown, u, at + h * 0.15, f, half + 0.3, 0.2, half + 0.3);
          put('lamp', 0xffd9a0, u, at + 0.12, f, half + 0.5, 0.06, half + 0.5);
          at += h * 0.15;
        }
        as('spire', () => put('metal', o.crown, u, at + h * 0.2, f, half * 0.95, h * 0.4, half * 0.95));
        as('cylinder', () => put('metal', 0xc7ced2, u, at + h * 0.5, f, 0.2, h * 0.32, 0.2));
        as('ball', () => put('lamp', 0xff3325, u, at + h * 0.67, f, 0.5, 0.5, 0.5));
      } else if (type === 'drum') {
        as('cylinder', () => {
          put('louvre', 0xb9bab4, u, y + h / 2, f, W, h, W);
          put('metal', 0x6f787c, u, y + h + 0.1, f, W + 0.5, 0.2, W + 0.5);
        });
        units(u, y + h + 0.2, f, 4);
      } else if (type === 'halo') {
        const edges = edgesOf(o.poly);
        ring(edges, 'metal', 0xc7ced2, y + 3.3, 0.35, 0.5, 0.9);
        ring(edges, 'lamp', 0xdff1ff, y + 3.02, 0.5, 0.06, 0.2);
        for (const [k, e] of edges.entries()) if (k % 4 === 0) on(e, 'metal', 0x9aa4a8, 0, y + 2.5, 0.1, 0.2, 1.6, 0.2);
      } else if (type === 'helipad') {
        as('cylinder', () => {
          put('concrete', 0x8b9092, u, y + 1.2, f, W, 0.4, W);
          put('plain', 0xf2f4f2, u, y + 1.42, f, W * 0.82, 0.04, W * 0.82);
          put('concrete', 0x5f676b, u, y + 1.44, f, W * 0.76, 0.04, W * 0.76);
          put('concrete', 0x9a9d9c, u, y + 0.5, f, W * 0.5, 1, W * 0.5);
        });
        for (const s of [-1, 1]) put('plain', 0xffffff, u + s * W * 0.13, y + 1.48, f, W * 0.07, 0.03, W * 0.42);
        put('plain', 0xffffff, u, y + 1.48, f, W * 0.2, 0.03, W * 0.07);
        for (let k = 0; k < 12; k++) as('ball', () => put('lamp', 0x55ffa0, u + W * 0.48 * Math.sin(k * 0.5236), y + 1.5, f + W * 0.48 * Math.cos(k * 0.5236), 0.26, 0.26, 0.26));
      } else if (type === 'cross') {
        put('plain', 0xffffff, u, y - 1.4, f, 4.4, 4.4, 0.16);
        for (const [a, c] of [[3.2, 1.05], [1.05, 3.2]]) put('lamp', 0xd23a3a, u, y - 1.4, f + 0.1, a, c, 0.14);
      }
    }

    // Boxes of the air conditioning and iron fire stairs on the old houses
    if (t.units && t.front)
      small(() => {
        for (let level = 1; level < F - 1; level++)
          for (const s of [-0.62, 0.1, 0.7]) if (rng() < 0.4) put('fan', 0xffffff, s * w + rng() * 2, Y(level) + 0.62, d + 0.3, 1.05, 0.8, 0.55);
      });
    for (const { u, f, to } of t.escapes ?? []) {
      const iron = 0x2b3134, wide = 5.2, out = 1.25;
      for (let level = 1; level < to; level++) {
        const y = Y(level), s = level % 2 ? 1 : -1;
        put('metal', iron, u, y, f + out / 2, wide, 0.09, out);
        small(() => {
          put('bars', iron, u, y + 0.52, f + out, wide, 0.96, 0.03);
          for (const k of [-1, 1]) put('bars', iron, u + (k * wide) / 2, y + 0.52, f + out / 2, 0.03, 0.96, out);
        });
        if (level + 1 >= to) continue;
        const run = wide - 1.6, long = hypot(run, step);
        for (const k of [0.32, 0.92]) put('metal', iron, u, y + step / 2, f + k, long, 0.16, 0.05, 0, 0, s * atan2(step, run));
        small(() => {
          for (let k = 0; k < 11; k++) put('metal', iron, u + s * ((k + 0.5) / 11 - 0.5) * run, y + ((k + 0.5) / 11) * step, f + 0.62, 0.26, 0.04, 0.6);
        });
      }
      put('metal', iron, u + wide / 2 - 0.5, Y(1) - 1.3, f + out - 0.1, 0.5, 2.6, 0.05);
    }

    // From the ground to the first storey
    const stoneColor = { stone: 0xb7b2a6, brick: t.volumes[0].tone, dark: 0x5a6064 }[t.plinth];
    const skin = t.plinth === 'brick' ? 'brick' : 'concrete';
    if (avenue && bays.some((bay) => bay.b === b)) {
      // Shops are built in front of a smaller core, with a plain wall at the back.
      const deep = 1.02;
      put('concrete', 0xffffff, 0, (low + base) / 2, -deep / 2, 2 * w - 2 * deep, base - low, 2 * d - deep);
      put('concrete', 0xffffff, 0, (low + base) / 2, -(d - 0.2), 2 * w + 0.085, base - low, 0.485);
      retail.building(b);
    } else put(skin, stoneColor, 0, (low + base) / 2, 0, 2 * w + 0.085, base - low, 2 * d + 0.085);
    put('metal', 0x36444a, 0, base - 0.074, 0, 2 * w + 0.17, 0.105, 2 * d + 0.17);
    put('plain', 0xc6c0b4, 0, base + 0.02, 0, 2 * w + 0.21, 0.094, 2 * d + 0.21);
    if (avenue) sidewalks(b);
    else {
      // Pillars and shrubs break up the wall where the ground falls away.
      const outline = edgesOf([[-w, -d], [w, -d], [w, d], [-w, d]]);
      for (const e of outline) {
        const n = max(2, round(e.L / 7.2));
        for (let k = 0; k <= n; k++) {
          const s = (k / n - 0.5) * (e.L - 0.7);
          if (e.side === 'front' && abs(s) < 5) continue;
          on(e, skin, tint(stoneColor, 0.92), s, (low + base) / 2, 0.1, 0.8, base - low, 0.26);
        }
        for (let s = -e.L / 2 + 2; s < e.L / 2 - 1.5; s += 2.7) {
          if (rng() < 0.4 || (e.side === 'front' && abs(s) < 6.4)) continue;
          const u = e.u + s * e.nf + e.nu * 0.95, f = e.f - s * e.nu + e.nf * 0.95, at = toWorld(u, f);
          if (street(at.x) < 15.4 || street(at.z) < 15.4 || onGarageDrive(at.x, at.z, 1.5)) continue;
          leafy(u, height(at.x, at.z), f, 2.5, 1.3, rng() < 0.12 ? 2 : rng() < 0.5 ? 0 : 1, 2);
        }
      }
    }
    if (!avenue || civic) entrance(t, { put, as, small, write, place });
    if (t.sign && t.name !== undefined) {
      // Letters on the roof that light up at night
      const tall = 2.3, v = t.volumes.find((o) => o.to === F && !o.extra), f = max(...v.poly.map((p) => p[1])), us = v.poly.map((p) => p[0]), u = (min(...us) + max(...us)) / 2, y = Y(F) + 2.4 + (v.tilt ? v.tilt[1] * step : 0);
      const color = [0x7de3ff, 0xffd27a, 0xff8f6b, 0xffffff, 0x9dffc6][t.id % 5], wide = min(tall * 8, max(...us) - min(...us) + 3);
      write(t.name, u, y + 1.2, f + 0.12, wide / 8, color, 1.4);
      for (const s of [-1, 0, 1]) put('metal', 0x4b5357, u + s * wide * 0.32, y + 0.2, f - 0.1, 0.12, 2.6, 0.12);
      put('metal', 0x4b5357, u, y + 0.35, f - 0.05, wide * 0.8, 0.1, 0.1);
    }
    if (t.mural && t.name !== undefined) {
      // A faded name painted on the brick
      write(t.name, 0, Y(F) - 0.75, d + 0.36, min(1.5, w * 0.16), 0xf1e8d6, 0.02);
    }
  }

  // The way in, at the same place and with the same path as before
  function entrance(t, { put, as, small, write, place }) {
    const { b, d, civic, accent, step, base } = t, entry = approach(b), type = t.door.type;
    const { alongX, sign, frontX: X, frontZ: Z, length } = entry, y = height(X, Z), f0 = d + 0.04;
    const angle = alongX ? (sign * PI) / 2 : sign === 1 ? 0 : PI;
    const part = (surface, color, u, v, f, ...size) => put(surface, color, u, y + v, f0 + f, ...size);
    const lamp = (u, v, f, w, h, d, color = 0xffe9bc) => part('lamp', color, u, v, f, w, h, d);
    const glass = (w, h, f = 0.12) => part('lobby', 0xffffff, 0, h / 2, f - t.door.back / 2, w, h, 0.3 + t.door.back);
    const lanterns = (u, v = 2.15) => {
      for (const s of [-1, 1]) {
        part('metal', 0x2b3134, s * u, v, 0.22, 0.2, 0.52, 0.2);
        lamp(s * u, v, 0.24, 0.14, 0.38, 0.2);
      }
    };
    const leaves = (w, h, color, f = 0.32) => {
      // Two wooden doors with panels
      for (const s of [-1, 1]) {
        part('plain', color, (s * w) / 4, h / 2, f, w / 2 - 0.03, h, 0.12);
        for (const k of [0.27, 0.7]) part('plain', tint(color, 0.7), (s * w) / 4, h * k, f + 0.065, w / 2 - 0.36, h * 0.33, 0.02);
        part('metal', 0xd2a95a, s * 0.12, h * 0.46, f + 0.12, 0.05, 0.34, 0.08);
      }
    };
    const stone = { stone: 0xd2cabb, brick: 0xcdbfa9, dark: 0x8d9396 }[t.plinth], wood = 0x9b7350, steel = 0x36444a;
    let nameAt = [3.55, 0.3, 0.42, 0xf5eedc, 0.4];
    if (civic) {
      const navy = 0x153357, wide = 2 * t.w;
      part('lobby', 0xffffff, 0, 2.1, 0.08, wide, 4.2, 0.32);
      glass(4.12, 3.16);
      if (civic === 'precinct') {
        part('plain', navy, 0, 3.7, 1.04, 10.8, 1.07, 2.28);
        part('metal', 0xe0ad57, 0, 3.19, 2.19, 10.8, 0.055, 0.04);
        for (const s of [-1, 1]) {
          lamp(s * 1.42, 3.15, 1.47, 1.9, 0.05, 0.22);
          for (const u of [3.2, 5.2, 8, 10.8, 13.6]) part('concrete', 0xffffff, s * u, 2.1, 0.31, 0.34, 4.2, 0.3);
          part('plain', navy, s * 9.46, 1.28, 0.27, 13, 0.36, 0.05);
        }
      } else {
        part('plain', 0x0d5358, 0, 3.68, 1.02, 10, 0.97, 2.25);
        for (const s of [-1, 1]) {
          lamp(s * 3.83, 3.68, 2.16, 0.62, 0.2, 0.04);
          lamp(s * 3.83, 3.68, 2.16, 0.2, 0.62, 0.04);
        }
      }
    } else if (type === 'stoop') {
      part('concrete', stone, 0, 1.7, 0.1, 3, 3.5, 0.34);
      leaves(1.7, 2.5, accent);
      lamp(0, 2.86, 0.24, 1.6, 0.42, 0.16);
      part('concrete', stone, 0, 3.5, 0.35, 3.5, 0.24, 0.9);
      lanterns(1.24);
      small(() => {
        for (const s of [-1, 1]) part('bars', 0x2b3134, s * 1.5, 0.5, 0.85, 0.04, 0.96, 1.3);
      });
      nameAt = [3.2, 0.29, 0.26, 0x2b3134, 0];
    } else if (type === 'arch') {
      for (const s of [-1, 1]) part('concrete', stone, s * 1.55, 1.25, 0.2, 0.56, 2.5, 0.6);
      as('arch', () => part('concrete', stone, 0, 2.5, 0.2, 3.66, 3.66, 0.6));
      as('disc', () => part('lamp', 0xc9a066, 0, 2.5, 0.08, 2.8, 2.8, 0.3));
      for (const a of [-0.6, 0, 0.6]) part('metal', 0x2b3134, 0.66 * Math.sin(a), 2.5 + 0.66 * Math.cos(a), 0.25, 0.06, 1.3, 0.06, 0, 0, -a);
      part('plain', accent, 0, 2.5, 0.2, 2.6, 0.12, 0.3);
      leaves(2.5, 2.46, accent);
      lanterns(2.25, 2.3);
      nameAt = [4.72, 0.52, 0.4, 0xf5eedc, 0.3];
      if (t.name !== undefined) part('plain', tint(accent, 0.8), 0, 4.72, 0.22, 4.2, 0.62, 0.56);
    } else if (type === 'awning') {
      part('concrete', stone, 0, 1.7, 0.06, 4.4, 3.4, 0.26);
      glass(3.3, 3, 0.16);
      const n = 7;
      for (let k = 0; k < n; k++) part('plain', k % 2 ? 0xf2ebdc : accent, ((k + 0.5) / n - 0.5) * 4.6, 3.35, 1.05, 4.6 / n + 0.004, 0.05, 2.2, 0.3);
      part('plain', accent, 0, 2.86, 2.08, 4.6, 0.36, 0.04);
      for (const s of [-1, 1]) part('metal', 0xc79a55, s * 2.26, 3.02, 1.05, 0.04, 0.04, 2.15, 0.3);
      lanterns(2.62, 2);
      nameAt = [2.86, 2.115, 0.3, 0xf5eedc, 0.3];
    } else if (type === 'portal') {
      for (const s of [-1, 1]) {
        as('cylinder', () => part('concrete', stone, s * 2.75, 1.9, 0.71, 0.52, 3.2, 0.52));
        for (const [v, h] of [[0.17, 0.34], [3.55, 0.3]]) part('concrete', stone, s * 2.75, v, 0.71, 0.72, h, 0.72);
        part('concrete', stone, s * 2.75, 1.85, 0.08, 0.6, 3.7, 0.3);
      }
      glass(4.6, 3.3);
      part('concrete', stone, 0, 4.02, 0.6, 6.7, 0.66, 1.3);
      part('concrete', tint(stone, 1.08), 0, 4.42, 0.66, 7.1, 0.16, 1.56);
      if (t.kind === 'mansard' || t.kind === 'court') as('gable', () => part('concrete', stone, 0, 5.12, 0.6, 7, 1.24, 1.2));
      for (const s of [-1, 1]) lamp(s * 1.2, 3.66, 0.7, 0.5, 0.05, 0.5);
      nameAt = [4.02, 1.262, 0.42, 0x3a352e, 0];
    } else if (type === 'vestibule') {
      const tall = min(4.3, max(3.5, base - y + step - 0.3));
      glass(5.4, tall, 0.14);
      for (const s of [-1, 1]) {
        part('metal', steel, s * 2.85, tall / 2, 0.26, 0.3, tall, 0.62);
        lamp(s * 2.66, tall / 2, 0.42, 0.04, tall - 0.4, 0.06, 0xfff1d6);
      }
      part('metal', steel, 0, tall + 0.14, 0.26, 6, 0.3, 0.62);
      for (const s of [-1, 1]) part('metal', 0x55636a, s * 1.35, tall / 2, 0.32, 0.08, tall, 0.1);
      part('metal', 0x55636a, 0, 2.6, 0.32, 5.4, 0.08, 0.1);
      for (const s of [-1, 1]) trough(s * 4.1);
      nameAt = [tall + 0.14, 0.585, 0.27, 0xf5eedc, 0.6];
    } else if (type === 'marquee') {
      const tall = min(4.6, max(3.6, base - y + step - 0.4));
      glass(6.6, tall, 0.1);
      for (const u of [-3.3, -1.65, 1.65, 3.3]) part('metal', 0x59646a, u, tall / 2, 0.3, 0.14, tall, 0.16);
      part('metal', steel, 0, 3.56, 1.3, 7.8, 0.18, 2.6, -0.06);
      part('boards', wood, 0, 3.44, 1.3, 7.5, 0.05, 2.4, -0.06);
      lamp(0, 3.62, 2.62, 7.8, 0.07, 0.04, 0xfff1d6);
      for (const s of [-1, 1]) {
        part('metal', 0x9aa4a8, s * 2.9, 4.35, 1.15, 0.05, 0.05, 2.5, 0.62);
        lamp(s * 1.8, 3.38, 1.3, 1.6, 0.04, 0.12);
        trough(s * 4.1);
      }
      nameAt = [3.98, 2.3, 0.62, 0xf5eedc, 0.9];
    } else if (type === 'steel') {
      part('metal', 0x2b3134, 0, 1.75, 0.08, 5, 3.6, 0.24);
      part('lobby', 0xffffff, 0, 1.6, 0.16, 4.4, 3.2, 0.2);
      part('boards', accent, -3.6, 1.6, 0.2, 2.3, 3.1, 0.12);
      part('metal', 0x59646a, -0.9, 3.42, 0.3, 7.6, 0.1, 0.1);
      part('louvre', 0x7f898d, 0, 3.96, 0.95, 5.8, 0.08, 2, 0.16);
      for (const s of [-1, 1]) {
        part('metal', 0x2b3134, s * 2.7, 4.3, 0.85, 0.05, 0.05, 1.9, 0.5);
        part('metal', 0x2b3134, s * 1.5, 4.7, 0.4, 0.05, 0.05, 0.8);
        as('cone', () => part('metal', 0x2b3134, s * 1.5, 4.6, 0.8, 0.5, 0.3, 0.5));
        lamp(s * 1.5, 4.44, 0.8, 0.26, 0.05, 0.26);
      }
      nameAt = [5.15, 0.5, 0.5, 0xf1e8d6, 0.3];
      if (t.name !== undefined) part('metal', 0x2b3134, 0, 5.15, 0.22, 5, 0.72, 0.52);
    } else {
      // A flat roof on two walls
      glass(4.12, 3.16);
      for (const s of [-1, 1]) {
        part('concrete', stone, s * 2.3, 1.5, 0.4, 0.34, 3.9, 1);
        lamp(s * 2.3, 2.1, 0.92, 0.07, 0.6, 0.04);
      }
      part('metal', steel, 0, 3.42, 1.05, 6.4, 0.26, 2.3);
      part('boards', wood, 0, 3.28, 1.05, 6.2, 0.04, 2.1);
      part('plain', accent, 0, 3.52, 2.22, 6.4, 0.6, 0.06);
      for (const s of [-1, 1]) lamp(s * 1.1, 3.25, 1.1, 0.42, 0.04, 0.42);
      nameAt = [3.53, 2.255, 0.5, 0xf5eedc, 0.6];
    }
    function trough(u) {
      part('concrete', 0x8d9396, u, 0.31, 0.71, 2.1, 0.62, 0.7);
      const at = toMap(t, u, f0 + 0.71);
      spray(at.x, y + 1, at.z, 1.9, 1.1, 0, 3);
    }
    for (const o of porch(b)) {
      if (o.kind !== 'pot') continue;
      as('cylinder', () => put('concrete', 0xb49a80, o.u, height(o.x, o.z) + 0.33, d + o.f, 0.72, 0.66, 0.72));
      spray(o.x, height(o.x, o.z) + 1.05, o.z, 1.25, 1.15, t.id % 3 ? 1 : 2, 5);
    }
    if (!civic) {
      const [v, f, tall, color, power] = nameAt;
      if (t.name !== undefined) write(t.name, 0, y + v, f0 + f, tall, color, power);
      // The number beside the door
      const text = String(t.number), h = 0.3, u = type === 'steel' ? 2.95 : type === 'marquee' ? 3.75 : type === 'vestibule' ? 3.42 : type === 'canopy' ? 2.86 : type === 'stoop' ? 1.95 : type === 'arch' ? 2.75 : 3.42;
      part('metal', 0x24303a, u, 1.95, 0.06, 0.2 + text.length * 0.19, 0.42, 0.06);
      [...text].forEach((n, k) => {
        const s = u + (k - (text.length - 1) / 2) * 0.19;
        texts.push({ matrix: place(s, y + 1.95, f0 + 0.1, 0.24, h, 1), cell: [(n * 100) / 2048, 0, 100 / 2048, 124 / 1152], power: 0.4, color: 0xf5eedc });
      });
    }
    // The path to the pavement
    const endY = height(X + (alongX ? length * sign : 0), Z + (alongX ? 0 : length * sign));
    const rotation = new T.Quaternion().setFromEuler(new T.Euler(-atan2(endY - y, length), angle, 0, 'YXZ'));
    add(pavement, X + (alongX ? (sign * length) / 2 : 0), (y + endY) / 2 - 0.095, Z + (alongX ? 0 : (sign * length) / 2), 4.95, 0.224, hypot(length, endY - y), cube, rotation, 'flat');
    entries.push(entry);
  }

  const near = [];
  function finish(scene) {
    const attribute = (list, n) => new T.BufferAttribute(new Float32Array(list), n);
    const show = (geometry, material) => {
      const mesh = new T.Mesh(geometry, material);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.layers.enable(1);
      scene.add(mesh);
    };
    for (const o of walls.values()) {
      const geometry = new T.BufferGeometry();
      for (const [key, n] of [['position', 3], ['normal', 3], ['uv', 2], ['plot', 4], ['tone', 3], ['glaze', 3]]) geometry.setAttribute(key, attribute(o[key], n));
      show(geometry, facades[o.i]);
    }
    for (const o of joints.values()) {
      const geometry = new T.BufferGeometry();
      for (const key of ['position', 'normal', 'color']) geometry.setAttribute(key, attribute(o[key], 3));
      show(geometry, skins[o.kind]);
    }
    const color = new T.Color();
    for (const [store, detail] of [[bulk, false], [fine, true]])
      for (const { surface, shape, list } of store.values()) {
        const mesh = new T.InstancedMesh(shapes[shape], surfaces[surface], list.length);
        list.forEach(([matrix, tone], i) => {
          mesh.setMatrixAt(i, matrix);
          mesh.setColorAt(i, color.set(tone));
        });
        mesh.castShadow = !(detail ? ['glass', 'fan', 'plain', 'metal'] : ['lamp', 'glass', 'water']).includes(surface);
        mesh.receiveShadow = surface !== 'lamp';
        mesh.computeBoundingSphere();
        if (detail) near.push(mesh);
        else mesh.layers.enable(1);
        scene.add(mesh);
      }
    const plane = new T.PlaneGeometry();
    plane.setAttribute('cell', new T.InstancedBufferAttribute(new Float32Array(texts.flatMap((o) => o.cell)), 4));
    plane.setAttribute('power', new T.InstancedBufferAttribute(new Float32Array(texts.map((o) => o.power)), 1));
    const names = new T.InstancedMesh(plane, lettering, texts.length);
    texts.forEach((o, i) => {
      names.setMatrixAt(i, o.matrix);
      names.setColorAt(i, color.set(o.color));
    });
    names.frustumCulled = false;
    names.renderOrder = 2;
    scene.add(names);
    for (const store of [walls, bulk, fine, joints]) store.clear();
    texts.length = 0;
  }
  const coarse = matchMedia('(pointer: coarse)').matches;
  function update(q, day, res, low, busy) {
    night.value = 1 - day;
    surfaces.lamp.color.setScalar(0.62 + 2.2 * (1 - day));
    lobby.emissiveIntensity = 0.05 + 1.1 * (1 - day);
    const reach = (low ? 90 : coarse ? 150 : 260) * res;
    for (const mesh of near) {
      const { center, radius } = mesh.boundingSphere;
      mesh.visible = !busy && hypot(center.x - q.x, center.z - q.z) < reach + radius;
    }
  }
  return { building, finish, update, near };
}
