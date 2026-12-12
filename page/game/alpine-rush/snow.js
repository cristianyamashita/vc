// Pack the gradients and height of a tile of snow in one mipmapped texture.
// Lighting can then resolve wind crust and old ski cuts independently of the
// mesh density and the time of day.
function powderMap() {
  const T = THREE,
    n = 1024,
    random = Downhill.random(2071);
  const height = new Float32Array(n * n);
  const index = (x, y) => (y & (n - 1)) * n + (x & (n - 1));
  function octave(nx, ny, strength) {
    const grid = Float32Array.from({ length: nx * ny }, () => random() - 0.5);
    const at = (x, y) => grid[(x & (nx - 1)) + (y & (ny - 1)) * nx];
    const smooth = (v) => v * v * (3 - 2 * v);
    for (let j = 0; j < n; j++) {
      const v = (j * ny) / n,
        y = Math.floor(v),
        fy = smooth(v - y);
      for (let i = 0; i < n; i++) {
        const u = (i * nx) / n,
          x = Math.floor(u),
          fx = smooth(u - x);
        const a = at(x, y) * (1 - fx) + at(x + 1, y) * fx;
        const b = at(x, y + 1) * (1 - fx) + at(x + 1, y + 1) * fx;
        height[j * n + i] += strength * (a + (b - a) * fy);
      }
    }
  }
  for (const spec of [
    [8, 8, 0.52],
    [32, 16, 0.34],
    [64, 32, 0.2],
    [128, 128, 0.112],
    [256, 256, 0.065],
    [512, 512, 0.042],
  ])
    octave(...spec);
  for (let i = 0; i < height.length; i++) height[i] += (random() - 0.5) * 0.035;
  const bytes = new Uint8ClampedArray(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = index(x, y),
        h = height[i];
      bytes[4 * i] = 128 + (height[index(x - 1, y)] - height[index(x + 1, y)]) * 344;
      bytes[4 * i + 1] = 128 + (height[index(x, y - 1)] - height[index(x, y + 1)]) * 344;
      bytes[4 * i + 2] = 250;
      bytes[4 * i + 3] = 127 + h * 236;
    }
  const map = new T.DataTexture(new Uint8Array(bytes.buffer), n, n, T.RGBAFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 4;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}
function powderMaterial(noise) {
  const T = THREE;
  const snow = new T.MeshPhongMaterial({
    color: 0xf2f6ff,
    vertexColors: true,
    normalMap: noise,
    specular: 0x493f38,
    shininess: 26,
  });
  snow.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `
      vec2 p = vNormalMapUv;
      vec4 coarse = texture2D(normalMap,p*.73);
      vec4 detail = texture2D(normalMap,p*3.4+coarse.xy*.013);
      vec4 fine = texture2D(normalMap,p*8.9);
      float distanceToSnow = length(vViewPosition);
      float nearWeight=1.-smoothstep(4.,26.,distanceToSnow);
      // The piste has shallow parallel corduroy, broken up where powder has drifted across it.
      float phase=p.x*116.*6.2831853 + coarse.a*.93;
      float grooming=(1.-smoothstep(.55,1.45,fwidth(phase)))*smoothstep(.12,.76,coarse.a);
      float groove=sin(phase)*grooming;
      vec2 slope=(coarse.xy-.5)*1.41 + (detail.xy-.5)*1.07 + (fine.xy-.5)*.71;
      slope.x+=.080*groove;
      // Pairs of long, arcing ski grooves from earlier runs.
      vec3 line=vec3(p.x*.71,p.x*.52,p.x*.76)+vec3(.32,.17,.59)
        +vec3(.14,.19,.085)*sin(p.y*vec3(1.65,2.37,1.18)+vec3(1.,2.,.9));
      vec3 cut = abs(fract(line)-.5) * vec3(19.72,26.92,18.42)-.17;
      vec3 printMask = (1.-smoothstep(vec3(.012),vec3(.077),abs(cut))) * nearWeight;
      float prints=dot(printMask,vec3(.94,.87,1.));
      slope.x+=dot(printMask*sign(cut),vec3(.14));
      normal=normalize(tbn*vec3(slope,1.));
      float grain=.65*(detail.a-.5)+.39*(coarse.a-.5)+.20*(fine.a-.5);
      float shadows=1.-.111*prints+.02*groove;
      diffuseColor.rgb*=shadows + vec3(.34,.26,.19)*grain;
      // Sub-pixel glints fade before the texture would begin to shimmer.
      float crystal=smoothstep(.76,.92,fine.a)*nearWeight;
      specularStrength *= .7 + crystal*8.;
    `
    );
  };
  return snow;
}

// Soft occlusion is separate from directional shadows and stays under the
// boots on overcast days. Fade and broaden it when a skier leaves the piste.
function contactShadows(scene, texture, count) {
  const T = THREE,
    matrix = new T.Object3D();
  const m = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      opacity: 0.51,
      color: 0x16345c,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    count
  );
  m.frustumCulled = false;
  m.renderOrder = 1;
  scene.add(m);
  let n = 0;
  return {
    add(x, s, y, pitch, heading, height) {
      if (height > 0.8) return;
      matrix.position.set(x, y + 0.019, -s);
      matrix.rotation.set(-Math.PI * 0.5 + pitch, -heading, 0, 'YXZ');
      matrix.scale.set(1.32 * (1 - height), 2.28 * (1 - height), 1);
      matrix.updateMatrix();
      m.setMatrixAt(n++, matrix.matrix);
    },
    flush() {
      m.count = n;
      n = 0;
      m.instanceMatrix.needsUpdate = true;
    },
  };
}

// Dynamic imprints have a shaded wall, a compressed centre and a soft lip.
// One circular buffer carries both the local rider's and the visitors' trails.
function snowTracks(scene, sprite) {
  const T = THREE,
    random = Downhill.random(403);
  const capacity = 2900,
    geometry = new T.BufferGeometry();
  const vertices = new T.BufferAttribute(new Float32Array(18 * capacity), 3);
  vertices.setUsage(T.DynamicDrawUsage);
  const uv = new Float32Array(12 * capacity);
  for (let i = 0; i < capacity; i++) uv.set([0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0], i * 12);
  geometry.setAttribute('position', vertices);
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
  const strip = document.createElement('canvas');
  strip.width = 64;
  strip.height = 2;
  const ctx = strip.getContext('2d'),
    shade = ctx.createLinearGradient(0, 0, 64, 0);
  for (const [offset, color] of [
    [0, '#cee9ff00'],
    [0.13, '#ffffff68'],
    [0.27, '#4666947e'],
    [0.63, '#8299b84e'],
    [0.81, '#ffffff8c'],
    [1, '#cee9ff00'],
  ])
    shade.addColorStop(offset, color);
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 64, 2);
  const map = new T.CanvasTexture(strip);
  map.colorSpace = T.SRGBColorSpace;
  const tracks = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  tracks.frustumCulled = false;
  const limit = 620,
    sprayGeo = new T.BufferGeometry();
  const dots = new T.BufferAttribute(new Float32Array(3 * limit), 3);
  dots.setUsage(T.DynamicDrawUsage);
  sprayGeo.setAttribute('position', dots);
  const spray = new T.Points(
    sprayGeo,
    new T.PointsMaterial({ size: 0.145, map: sprite, transparent: true, opacity: 0.77, depthWrite: false })
  );
  spray.frustumCulled = false;
  scene.add(tracks, spray);
  const motes = Array.from({ length: limit }, () => ({ life: 0 }));
  let ptr = 0,
    spark = 0;
  function add(g, c, dt, guest = false) {
    if (g.height > 0 || g.ramp || g.v < 1) {
      g.previous = null;
      return;
    }
    const old = g.previous;
    if (old && g.s - old.s > (guest ? 0.36 : 0.09) && g.s - old.s < 4) {
      const width = g.board ? 0.186 : guest ? 0.067 : 0.094;
      const offset = g.board ? 0 : guest ? 0.166 : 0.183;
      for (const d of g.board ? [0] : [-offset, offset]) {
        const write = (i, q, w) => {
          const x = q.x + d + w;
          vertices.setXYZ(ptr * 6 + i, x, c.surface(x, q.s) + 0.014, -q.s);
        };
        write(0, old, -width);
        write(1, g, -width);
        write(2, g, width);
        write(3, old, -width);
        write(4, g, width);
        write(5, old, width);
        ptr = (ptr + 1) % capacity;
      }
      vertices.needsUpdate = true;
      g.previous = null;
    }
    if (!g.previous || g.s - g.previous.s >= 4) g.previous = { x: g.x, s: g.s };
    const intensity = g.fallen ? 1.8 : g.stagger > 0.7 ? 1.25 : g.brake ? 1 : Math.abs(g.turn) * 0.84 + 0.16;
    const n = dt * (guest ? 104 : 410) * intensity;
    for (let i = random(); i < n; i++) {
      const d = random() > 0.5 ? 1 : -1;
      Object.assign(motes[spark], {
        x: g.x + d * 0.17,
        y: c.surface(g.x, g.s) + 0.06,
        z: -g.s + 0.24,
        vx: (d * random() - g.turn) * intensity * 4,
        vy: random() * (1.2 + 3 * intensity),
        life: 0.19 + random() * 0.25,
      });
      spark = (spark + 1) % limit;
    }
  }
  function flush(dt) {
    motes.forEach((p, i) => {
      p.life -= dt;
      if (p.life <= 0) dots.setXYZ(i, 0, -999, 0);
      else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy -= dt * 11;
        dots.setXYZ(i, p.x, p.y, p.z);
      }
    });
    dots.needsUpdate = true;
  }
  return {
    add,
    flush,
    shift(distance, rise) {
      for (let i = 0; i < vertices.count; i++) {
        vertices.setY(i, vertices.getY(i) + rise);
        vertices.setZ(i, vertices.getZ(i) + distance);
      }
      vertices.needsUpdate = true;
      for (const p of motes) {
        if (p.life <= 0) continue;
        p.y += rise;
        p.z += distance;
      }
    },
    reset() {
      vertices.array.fill(0);
      vertices.needsUpdate = true;
      for (const p of motes) p.life = 0;
    },
    lighting(hour) {
      tracks.material.opacity = hour === 3 ? 0.4 : 0.85;
      spray.material.color.set(hour === 3 ? 0xb8d8ff : 0xffffff);
    },
  };
}
