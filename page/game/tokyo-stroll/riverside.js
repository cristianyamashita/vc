// Use one repeating sheet along the entire bank, including the open
// spaces between pickets. Keep the concrete joints visible at street level.
Tokyo.riverFinish = (rng) => {
  const { T } = Tokyo;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const c = canvas.getContext('2d');
  const weather = c.createLinearGradient(0, 0, 0, 512);
  for (const [y, tint] of [
    [0, '#a5a39b'],
    [0.09, '#dbd6c8'],
    [0.65, '#bdbbb4'],
    [1, '#63645f'],
  ])
    weather.addColorStop(y, tint);
  c.fillStyle = weather;
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2900; i++) {
    c.fillStyle = i % 2 ? '#514a3811' : '#fbf8e712';
    c.fillRect(rng() * 512, rng() * 590 - 130, 1 + rng() * 5, rng() * 172);
  }
  for (let y = 0; y < 512; y += 78) {
    c.fillStyle = '#4241388c';
    c.fillRect(0, y, 512, 2);
    c.fillStyle = '#ffffff54';
    c.fillRect(0, y + 2, 512, 1);
  }
  c.fillStyle = '#4e4940';
  c.fillRect(0, 0, 3, 512);
  const grain = c.getImageData(0, 0, 512, 512);
  for (let i = 0; i < grain.data.length; i += 4) {
    const d = (rng() - 0.5) * 31;
    for (let j = 0; j < 3; j++) grain.data[i + j] += d;
  }
  c.putImageData(grain, 0, 0);
  for (let i = 0; i < 16; i++) {
    c.fillStyle = '#bfc4c6';
    c.fillRect(32 * i, 520, i ? 6 : 13, 240);
    c.fillStyle = '#f4f3ea';
    c.fillRect(32 * i, 520, i ? 4 : 8, 240);
  }
  for (const y of [521, 743]) {
    c.fillStyle = '#b0b3b2';
    c.fillRect(0, y, 512, 17);
    c.fillStyle = '#fcfaf2';
    c.fillRect(0, y, 512, 11);
  }
  c.fillStyle = '#334628';
  c.fillRect(0, 782, 512, 242);
  for (let i = 0; i < 5600; i++) {
    c.fillStyle = ['#18351e', '#4d682c', '#344f26', '#254529', '#60823f', '#325230'][i % 6];
    c.beginPath();
    c.ellipse(rng() * 512, 787 + rng() * 244, 3 + rng() * 6, 2 + rng() * 4, rng() * Math.PI, 0, Math.PI * 2);
    c.fill();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = T.RepeatWrapping;
  map.anisotropy = 8;
  const material = new T.MeshLambertMaterial({ map, side: T.DoubleSide, alphaTest: 0.42 });
  return () => {
    const skin = new Tokyo.Batch(),
      uv = [];
    function panel(a, b, c, d, start, end, top = 3, base = 506, rightTop = top) {
      skin.quad(a, b, c, d, 0xffffff);
      uv.push(start, 1 - base / 1024, end, 1 - base / 1024, end, 1 - rightTop / 1024, start, 1 - top / 1024);
    }
    function mesh() {
      const result = skin.mesh(material);
      result.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      result.castShadow = false;
      return result;
    }
    return { panel, mesh };
  };
};

Tokyo.riverside = ({ site, light }, riverFinish) => {
  const { T, Batch, bridge, vec, distance, promenade } = Tokyo;
  const { side, finish, rng } = site('Yokoami river wall', -697, 264, 587);
  const { point } = bridge;
  const concrete = new Batch();
  function face(a, b) {
    return side(a.x, a.z, Math.atan2(a.z - b.z, b.x - a.x));
  }
  const rock = new T.IcosahedronGeometry(1, 0);
  rock.setIndex(Array.from({ length: rock.attributes.position.count }, (_, i) => i));
  const turn = new T.Quaternion();
  const v = (p, y) => vec(p.x, y, p.z);
  const spans = (Tokyo.riverWalls = []);
  for (const run of promenade.runs) {
    const mid = run[Math.floor(run.length / 2)].center;
    const part = site('Sumida promenade', mid.x, mid.z, 380 + run.at(-1).s / 2, light.snowpack.details(8));
    const surface = part.solid,
      { panel, mesh } = riverFinish();
    for (let i = 1; i < run.length; i++) {
      const a = run[i - 1],
        b = run[i];
      const tunnel = a.portal && b.portal;
      const at = (p, d) => ({ x: Tokyo.lerp(p.wall.x, p.edge.x, d), z: Tokyo.lerp(p.wall.z, p.edge.z, d) });
      function barrier(key, thickness, high) {
        const l = a[key],
          r = b[key];
        const yaw = Math.atan2(l.z - r.z, r.x - l.x),
          len = distance(l, r);
        const frame = part.side(l.x, l.z, yaw);
        frame.footprint(len / 2, 0, len + 0.02, thickness, high);
        spans.push([l, r]);
      }
      if (!tunnel) {
        barrier('wall', 0.44, 3.51);
        // The high wall sits on the river side of the walk, behind
        // the piers. Cap and horizontal reveal follow the same joints.
        for (const sign of [-1, 1]) {
          const wall = (p, y) => v(at(p, (0.215 * sign) / distance(p.wall, p.edge)), y);
          panel(wall(a, 0), wall(b, 0), wall(b, 3.42), wall(a, 3.42), a.s / 3.35, b.s / 3.35);
          surface.rod(wall(a, 2.94), wall(b, 2.94), 0.038, 0x79796f, 4);
        }
        const cap = (p, s, y) => v(at(p, (s * 0.265) / distance(p.wall, p.edge)), y);
        surface.quad(cap(a, -1, 3.5), cap(b, -1, 3.5), cap(b, 1, 3.5), cap(a, 1, 3.5), 0xb6b5ae);
        for (const s of [-1, 1])
          surface.quad(cap(a, s, 3.5), cap(b, s, 3.5), cap(b, s, 3.37), cap(a, s, 3.37), 0xa6a49c);
        if (i === 1 || i === run.length - 1 || a.portal || b.portal) {
          const p = i === 1 || a.portal ? a : b;
          surface.quad(cap(p, -1, 0.06), cap(p, 1, 0.06), cap(p, 1, 3.5), cap(p, -1, 3.5), 0x98978e);
        }
        // Sloped stone apron behind the path. The two access stairs
        // have their own abutments at Kuramaebashi.
        surface.quad(
          v(a.wall, a.h + 0.47),
          v(b.wall, b.h + 0.47),
          v(b.inner, b.h),
          v(a.inner, a.h),
          0x85867e,
        );
        if (distance(a.wall, a.inner) > 4.5 && Math.abs(bridge.across(a.center)) > 25) {
          for (let j = 0; j < 8; j++) {
            const t = rng(),
              d = 0.1 + rng() * 0.29;
            const p = promenade.mix(promenade.mix(a.wall, b.wall, t), promenade.mix(a.inner, b.inner, t), d);
            const radius = 0.12 + rng() * 0.19;
            turn.setFromEuler(new T.Euler(rng(), rng() * Math.PI, rng()));
            surface.add(
              rock,
              v(p, Tokyo.lerp(a.h, b.h, t) + 0.47 * (1 - d)),
              vec(radius, radius * 0.68, radius),
              turn,
              [0x70726d, 0x919086, 0x626664, 0x77756c][j % 4],
            );
          }
        }
      }
      const edge = (p, h) => v(p.edge, p.h + h);
      surface.quad(v(a.inner, a.h), v(b.inner, b.h), edge(b, 0), edge(a, 0), 0x777a7c);
      panel(v(a.edge, 0), v(b.edge, 0), edge(b, 0), edge(a, 0), a.s / 3.35, b.s / 3.35, 330, 506);
      if (a.open && b.open) continue;
      if (!tunnel) barrier('edge', 0.14, Math.max(a.h, b.h) + 1.06);
      surface.rod(edge(a, 0.055), edge(b, 0.055), 0.076, 0xb6b3aa, 5);
      if (a.ivy && b.ivy) {
        const back = (p) => v(promenade.mix(p.edge, p.inner, 0.22), p.h + 0.78);
        for (const p of [a, b]) {
          if (p === a ? run[i - 2]?.ivy : run[i + 1]?.ivy) continue;
          panel(
            edge(p, 0),
            v(promenade.mix(p.edge, p.inner, 0.22), p.h),
            back(p),
            edge(p, 0.77),
            0,
            0.38,
            793,
            1017,
          );
        }
        panel(edge(a, 0.06), edge(b, 0.06), edge(b, 0.77), edge(a, 0.77), a.s / 1.9, b.s / 1.9, 793, 1017);
        panel(edge(a, 0.77), edge(b, 0.77), back(b), back(a), a.s / 1.9, b.s / 1.9, 793, 1017);
        panel(
          v(promenade.mix(a.edge, a.inner, 0.22), a.h),
          v(promenade.mix(b.edge, b.inner, 0.22), b.h),
          back(b),
          back(a),
          a.s / 1.9,
          b.s / 1.9,
          793,
          1017,
        );
      } else {
        panel(edge(a, 0.094), edge(b, 0.094), edge(b, 1.02), edge(a, 1.02), i, i + 1, 522, 758);
        surface.rod(edge(a, 1.035), edge(b, 1.035), 0.042, 0xe2e2dc, 6);
        surface.rod(edge(a, 0), edge(a, 1.055), 0.044, 0xe1e2df, 5);
        if (i % 3 === 0) {
          const disc = (t) => v(promenade.mix(a.edge, a.inner, t), a.h + 0.61);
          surface.rod(disc(-0.02), disc(0.02), 0.069, 0xffaf30, 9);
        }
      }
    }
    Tokyo.terrain.conform(part.finish(mesh()));
  }
  rock.dispose();
  // Crossheads support both expressway decks. Keep a clear span over
  // the 315 and leave the route on the upper deck independent.
  for (const [u, v] of [
    [-19.09, -142],
    [-14.33, -105],
    [-12.46, -70],
    [-11.56, -30],
    [-11.69, 31],
    [-11.83, 72],
    [-11.97, 111],
  ]) {
    const p = point(u, v),
      pier = side(p.x, p.z, -0.44);
    const { box, beam } = pier;
    concrete.rod(pier.v3(0, 0.04, 0), pier.v3(0, 2.0, 0), 1.73, 0xaaa599, 18);
    concrete.rod(pier.v3(0, 1.91, 0), pier.v3(0, 7.85, 0), 1.29, 0xcac9c4, 20);
    box(0, 8.854, 0, 15.918, 1.44, 2.364, 0xc6c2b7, concrete);
    pier.footprint(0, 0, 3.46, 3.46, 9.54);
    for (const s of [-1, 1]) {
      for (const z of [-1.17, 1.17]) {
        concrete.quad(
          pier.v3(0, 6.36, z),
          pier.v3(s * 1.36, 6.36, z),
          pier.v3(s * 7.96, 8.17, z),
          pier.v3(0, 8.17, z),
          0xc6c1b6,
        );
        beam([s * 0.94, 6.79, z * 1.069], [s * 7.08, 8.459, z * 1.069], 0.071, 0x777c79);
        beam([s * 7.08, 8.459, z * 1.069], [s * 7.08, 9.907, z * 1.069], 0.072, 0x757b7b);
      }
      concrete.quad(
        pier.v3(s * 1.36, 6.36, -1.17),
        pier.v3(s * 7.96, 8.17, -1.17),
        pier.v3(s * 7.96, 8.17, 1.17),
        pier.v3(s * 1.36, 6.36, 1.17),
        0x9c9a93,
      );
      for (const x of [1.49, 4.5, 6.9]) {
        box(x * s, 9.791, 0, 1.32, 0.498, 1.629, 0x656965);
        for (let k = 0; k < 6; k++)
          box(x * s - 0.55 + 0.212 * k, 9.586, -0.891, 0.051, 0.681, 0.081, 0x9d9e98);
      }
      beam([0, 2.06, s * 1.266], [0, 6.51, s * 1.266], 0.109, 0x737976);
      beam([0, 6.51, s * 1.266], [s * 0.94, 6.79, s * 1.266], 0.091, 0x737976);
      for (let h = 2.4; h < 6.64; h += 1.153) box(0, h, s * 1.27, 0.347, 0.035, 0.25, 0x535755);
    }
  }
  // Continuous centre stripe between the two neighbouring junctions.
  const marks = [
    [-86, 2.017],
    [-12.43, -0.05],
    [86, 0.61],
  ];
  for (let j = 1; j < marks.length; j++) {
    const [v0, u0] = marks[j - 1],
      [v1, u1] = marks[j];
    const a = point(u0, v0),
      b = point(u1, v1),
      w = distance(a, b);
    const line = face(a, b);
    const n = Math.ceil(w / 2);
    for (let i = 0; i < n; i++)
      line.box((w * (i + 0.5)) / n, 0.016, 0, w / n + 0.004, 0.014, 0.116, 0xe6a344);
  }
  const stone = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true });
  stone.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, light.uniforms, { aggregate: { value: light.concrete.map } });
    s.vertexShader =
      'varying vec3 local; varying float vertical;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlocal=position;vertical=abs(normal.y);',
      );
    s.fragmentShader =
      'varying vec3 local; varying float vertical;uniform float rain;uniform sampler2D aggregate;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
     #include <color_fragment>
     vec2 wall=vec2(dot(local.xz,vec2(-.426,.905)),local.y);
     vec2 uv=vertical>.62 ? local.xz : wall;
     float grain=texture2D(aggregate,uv*.431).r;
     float runoff=texture2D(aggregate,uv*vec2(.82,.081)).g;
     float damp=1.-smoothstep(.14,.72,local.y);
     diffuseColor.rgb*=clamp(.412+1.49*grain+1.32*runoff,.5,1.27)*(1.-.39*damp-.16*rain);
   `,
      );
  };
  light.snowpack.cover(stone, 'vertical * (local.y < .06 ? .55 : 1.)');
  Tokyo.terrain.conform(finish(concrete.mesh(stone)));
};
