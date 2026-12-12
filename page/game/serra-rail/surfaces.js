// Deterministic textures made at startup. No network requests or canvas readback.
(() => {
  const T = THREE;
  const { random, vec, color } = Serra;
  function texture(canvas) {
    const map = new T.CanvasTexture(canvas);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 6;
    return map;
  }
  // Periodic value noise, in progressively finer octaves.
  function grain(gravel) {
    const n = 512,
      rng = random(gravel ? 55 : 103);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = n;
    const ctx = canvas.getContext('2d');
    const data = ctx.createImageData(n, n);
    const noise = new Float32Array(n * n);
    for (let m = 4; m <= 256; m *= 2) {
      const values = Float32Array.from({ length: m * m }, () => rng() - 0.5);
      const step = m / n;
      for (let y = 0; y < n; y++) {
        const row = Math.floor(y * step),
          dy = y * step - row;
        for (let x = 0; x < n; x++) {
          const column = Math.floor(x * step),
            dx = x * step - column;
          const lerp = (r) => values[r * m + column] * (1 - dx) + values[r * m + ((column + 1) % m)] * dx;
          noise[y * n + x] += (lerp(row) * (1 - dy) + lerp((row + 1) % m) * dy) * (m < 32 ? 40 : 67);
        }
      }
    }
    for (let i = 0; i < noise.length; i++) {
      const v = noise[i],
        a = (rng() - 0.5) * (gravel ? 162 : 73);
      const value = 181 + v * (gravel ? 0.31 : 1) + a;
      data.data.set([value - v * 0.26, value, value - v * 0.12, 255], i * 4);
    }
    ctx.putImageData(data, 0, 0);
    if (gravel) {
      for (let i = 0; i < 36000; i++) {
        const x = rng() * n,
          y = rng() * n,
          r = 1 + rng() * 2;
        ctx.fillStyle = ['#64574f99', '#b9ada0dd', '#ded5caba', '#ecece5c9', '#58483d77'][i % 5];
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + r, y - r);
        ctx.lineTo(x + r * 1.3, y + r);
        ctx.lineTo(x - r, y + 0.6 * r);
        ctx.fill();
      }
    } else {
      for (let i = 0; i < 29000; i++) {
        const x = rng() * n,
          y = rng() * n;
        ctx.strokeStyle = ['#46330b46', '#efefa855', '#6e76254f', '#f0de8b59'][i % 4];
        ctx.lineWidth = 0.5 + rng() * 0.75;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + rng() * 4 - 2, y - rng() * 4);
        ctx.stroke();
      }
    }
    return texture(canvas);
  }
  const gravel = grain(true),
    field = grain(false);
  field.repeat.set(45, 34.5);
  const turf = new T.MeshLambertMaterial({ map: field, vertexColors: true });
  const stones = new T.MeshStandardMaterial({
    map: gravel,
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.93,
    bumpMap: gravel,
    bumpScale: 0.095,
    envMapIntensity: 0.14,
  });
  const trackSteel = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.24,
    metalness: 0.73,
    envMapIntensity: 1.02,
  });
  const roomGlass = new T.MeshStandardMaterial({ color: 0x1f3442, metalness: 0.35, roughness: 0.13, envMapIntensity: 0.5 });

  // Draw each branch in layers, from inner wood to needle tips. Planes around
  // the trunk share this atlas so a stand of pines fits in one draw call.
  function needles(snow) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d'),
      rng = random(391);
    function stroke(x, y, u, v, w, c) {
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(u, v);
      ctx.stroke();
    }
    ctx.lineCap = 'round';
    for (let i = 0; i < 150; i++) {
      const y = 946 - i * 6;
      const t = y / 960;
      const length = (0.26 + 0.74 * rng()) * (14 + 198 * Math.pow(t, 0.8));
      const side = i % 2 ? -1 : 1;
      const slope = 0.1 + rng() * 0.47;
      const base = 38 + rng() * 54 + (1 - t) * 26;
      const end = y + slope * length;
      stroke(256, y, 256 + length * side, end, 1.4 + t * 2, '#42382b');
      for (let j = 0; j < length; j += 3.4) {
        const x = 256 + side * j;
        const z = y + slope * j + Math.sin((j / length) * Math.PI) * 12 * t;
        const spread = (0.4 + 0.6 * rng()) * (0.75 + 0.55 * t) * (1.35 - (0.78 * j) / length);
        const len = (8 + rng() * 23) * spread;
        const tailX = x + side * len,
          tailY = z + (rng() - 0.23) * len * 1.85;
        const tone = base + 17 * rng() + (14 * j) / length;
        stroke(x, z, tailX, tailY, 4.2, 'rgb(' + tone * 0.56 + ',' + tone * 0.83 + ',' + tone * 0.67 + ')');
        for (let k = 0; k < 12; k++) {
          const f = rng(),
            a = x + f * (tailX - x),
            b = z + f * (tailY - z);
          const value = tone * (0.83 + 0.71 * rng());
          const ice = snow && k % 3 === 0;
          stroke(
            a,
            b,
            a + (1 + rng() * 10) * side,
            b + 14 * rng() - 9,
            ice ? 5 : 1.2 + rng() * 2.7,
            ice ? '#d2dce0' : 'rgb(' + value * 0.67 + ',' + value + ',' + value * 0.84 + ')'
          );
        }
      }
    }
    stroke(256, 46, 254, 6, 3, '#657856');
    const map = texture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.ClampToEdgeWrapping;
    return map;
  }
  const foliage = [false, true].map(
    (frozen) =>
      new T.MeshLambertMaterial({
        map: needles(frozen),
        side: T.DoubleSide,
        alphaTest: 0.32,
        vertexColors: true,
        alphaToCoverage: true,
        emissive: 0x040607,
      })
  );
  function pine(batch, x, y, z, size, id, rng) {
    const h = size * (8 + rng() * 5.4),
      w = h * (0.163 + rng() * 0.066);
    const rotation = rng() * Math.PI;
    batch.rod(vec(x, y - 0.8, z), vec(x, y + h * 0.93, z), h * 0.012, 0x614736, 6, 0.18);
    const tint = color(id === 2 ? 0xe5c073 : 0xd4ddce).multiplyScalar(0.82 + rng() * 0.52);
    const list = (batch.leaves ??= []);
    // Spread the lower branches in depth as well as width for overhead views.
    for (let k = 0; k < 4; k++) {
      const a = rotation + (k * Math.PI) / 2,
        dx = Math.sin(a),
        dz = Math.cos(a);
      const edge = h * (0.056 + rng() * 0.044);
      const v = (s, offset, dy) => vec(x + s * w * dx + dz * offset, y + dy, z + s * w * dz - dx * offset);
      list.push([v(-1, edge, h * 0.065), v(1, edge, h * 0.065), v(1, 0, h), v(-1, 0, h), tint]);
    }
  }
  function grove(batch, id) {
    const base = batch.mesh();
    if (!batch.leaves) return base;
    const cards = new Serra.Batch(),
      uv = [];
    for (const args of batch.leaves) {
      cards.quad(...args);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    }
    const canopy = cards.mesh(foliage[Number(id === 1)]);
    canopy.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    // A rounded lighting normal avoids four distinct planar highlights.
    const normal = canopy.geometry.attributes.normal;
    for (let i = 0; i < normal.count; i++) {
      const nx = normal.getX(i),
        nz = normal.getZ(i);
      normal.setXYZ(i, nx * 0.65, 0.76, nz * 0.65);
    }
    canopy.material.shadowSide = T.DoubleSide;
    base.add(canopy);
    return base;
  }
  Object.assign(Serra, { turf, stones, trackSteel, roomGlass, foliage, pine, grove });
})();
