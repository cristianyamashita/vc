// The cloth of dresses and skirts. The pack moves it with the thighs, like trousers
// without a seam between the legs, which leaves a stiff frame around somebody who
// sits. Here a net of nodes hangs from the hips instead: it has weight, swings with
// the steps, rests on the legs and lies on the seat. Every node is one more bone of
// the skeleton, so the cloth is still drawn by the same skinned mesh. No Three.js.
const { PI, abs, atan2, cos, exp, floor, hypot, max, min, round, sin, sqrt } = Math;
const columns = 20, rows = 7, nodes = columns * rows, tau = 2 * PI, middle = -0.012;
export const folds = nodes;
const garment = /^(top\.dress|bottom\.(skirt|pleats))$/, coat = /^top\.(hoodie|jacket|blazer)$/, leg = /^(skin\.legs|bottom\.legging)$/;
export const flows = (parts) => parts.some(({ name }) => garment.test(name));
const lining = 129; // the alpha of the dark shorts under every skirt
const smooth = (x) => (x = max(0, min(1, x))) * x * (3 - 2 * x);

// How thick each leg is, as spheres along its bones in the bind pose
function legsOf(out, parts, rest, k) {
  const list = parts.filter(({ name }) => leg.test(name) || garment.test(name)), p = out.position;
  return [14, 17].map((thigh) => {
    const side = Math.sign(rest[thigh].z), spheres = [];
    const levels = [0.9, 0.84, 0.77, 0.7, 0.63, 0.56, 0.5, 0.42, 0.34, 0.24, 0.13];
    for (const y of levels) {
      const at = [];
      for (const { name, base, count } of list)
        for (let i = base * 4; i < (base + count) * 4; i += 4)
          if ((leg.test(name) || out.color[i + 3] === lining) && abs(p[i + 1] * k - y) < 0.028 && p[i + 2] * side > 0) at.push([p[i] * k, p[i + 2] * k]);
      const bone = y > rest[thigh + 1].y ? thigh : thigh + 1;
      let x = rest[bone].x, z = rest[bone].z, r = y > 0.5 ? 0.06 + (y - 0.5) * 0.08 : 0.05;
      if (at.length > 5) {
        const ends = [0, 1].map((c) => [min(...at.map((q) => q[c])), max(...at.map((q) => q[c]))]);
        x = (ends[0][0] + ends[0][1]) / 2;
        z = (ends[1][0] + ends[1][1]) / 2;
        r = (ends[0][1] - ends[0][0] + ends[1][1] - ends[1][0]) / 4;
      }
      spheres.push({ bone, x, y, z, r });
    }
    return spheres;
  });
}

// Ties the cloth below the hips to the net, in a merged figure: `out` has its vertex
// data, `first` is the bone of the first node. It also gives the cloth an inside,
// which shows when somebody sits, and takes away the skin that is never seen.
export function weave(out, index, parts, rest, first, span) {
  const k = span / 32767, { position: p, skinIndex, skinWeight, color, normal, uv } = out;
  const cloth = [];
  let hem = Infinity, top = rest[14].y;
  for (const { name, base, count } of parts) {
    if (coat.test(name)) {
      let low = Infinity;
      for (let i = base * 4; i < (base + count) * 4; i += 4) low = min(low, p[i + 1] * k);
      top = min(top, low + 0.03);
    }
    if (!garment.test(name)) continue;
    for (let i = base; i < base + count; i++) if (color[i * 4 + 3] !== lining) cloth.push(i), (hem = min(hem, p[i * 4 + 1] * k));
  }
  const tall = (top - hem) / (rows - 1);
  const place = (i) => {
    const x = p[i * 4] * k - middle, y = p[i * 4 + 1] * k, z = p[i * 4 + 2] * k;
    const u = ((atan2(z, x) / tau + 1) % 1) * columns, v = max(0, min(rows - 1.001, (top - y) / tall));
    const c = floor(u) % columns, r = floor(v), f = u - floor(u), g = v - r, next = (c + 1) % columns;
    return { at: [r * columns + c, r * columns + next, (r + 1) * columns + c, (r + 1) * columns + next], by: [(1 - f) * (1 - g), f * (1 - g), (1 - f) * g, f * g], size: hypot(x, z), y };
  };
  const size = new Float32Array(nodes), sum = new Float32Array(nodes), hold = Array.from({ length: columns }, () => new Float32Array(first));
  const low = [];
  for (const i of cloth) {
    const o = place(i);
    if (o.y > top + tall * 0.6) continue;
    o.at.forEach((n, j) => {
      const w = o.by[j] ** 2;
      size[n] += o.size * w;
      sum[n] += w;
      if (n < columns) for (let m = i * 4; m < i * 4 + 4; m++) hold[n][skinIndex[m]] += skinWeight[m] * w;
    });
    if (o.y < top) low.push([i, o]);
  }
  const home = new Float32Array(nodes * 3);
  for (let n = 0; n < nodes; n++) {
    const r = floor(n / columns), a = ((n % columns) / columns) * tau, wide = sum[n] ? size[n] / sum[n] : 0.17;
    home.set([cos(a) * wide + middle, top - r * tall, sin(a) * wide], n * 3);
  }
  for (const [i, { at, by }] of low) {
    let left = 255;
    for (let j = 0; j < 4; j++) {
      const w = j === 3 ? left : min(left, round(by[j] * 255));
      skinIndex[i * 4 + j] = first + at[j];
      skinWeight[i * 4 + j] = w;
      left -= w;
    }
  }
  // The inside: the same cloth turned over and in the shade
  const inner = new Map(), swung = new Set(low.map(([i]) => i)), faces = [];
  const legs = legsOf(out, parts, rest, k);
  const skins = parts.filter(({ name }) => name === 'skin.legs'), covered = hem + 0.17;
  const bare = (i) => skins.some(({ base, count }) => i >= base && i < base + count) && p[i * 4 + 1] * k > covered;
  for (let f = 0; f < index.length; f += 3) {
    const t = [index[f], index[f + 1], index[f + 2]];
    if (t.every(bare)) continue;
    faces.push(...t);
    if (t.every((i) => swung.has(i))) faces.push(...[t[0], t[2], t[1]].map((i) => (inner.has(i) || inner.set(i, p.length / 4 + inner.size), inner.get(i))));
  }
  // Under the cloth the legs are drawn thinner, so they never show through it.
  const thin = (i, by) => {
    const [x, y, z] = [p[i * 4] * k, p[i * 4 + 1] * k, p[i * 4 + 2] * k], list = legs[z < 0 ? 0 : 1];
    const o = list.reduce((a, b) => (abs(b.y - y) < abs(a.y - y) ? b : a)), middle = smooth((y - 0.84) / 0.08);
    p[i * 4] = (x + (o.x - x) * by) / k;
    p[i * 4 + 2] = (z + (o.z * (1 - middle) - z) * by) / k;
  };
  for (const { name, base, count } of parts) {
    if (name !== 'skin.legs' && !garment.test(name)) continue;
    for (let i = base; i < base + count; i++)
      if (name === 'skin.legs') thin(i, 0.42 * smooth((p[i * 4 + 1] * k - hem + 0.02) / 0.1));
      else if (color[i * 4 + 3] === lining) thin(i, 0.3);
  }
  const more = {};
  for (const [key, from] of Object.entries(out)) {
    const wide = key === 'uv' ? 2 : 4, to = (more[key] = new from.constructor(from.length + inner.size * wide));
    to.set(from);
    for (const [i, j] of inner) for (let c = 0; c < wide; c++) to[j * wide + c] = key === 'normal' ? -from[i * wide + c]
      : key === 'position' && c < 3 ? from[i * wide + c] - (normal[i * 4 + c] / 127) * (0.005 / k) : key === 'color' && c < 3 ? from[i * wide + c] * 0.74 : from[i * wide + c];
  }
  const total = more.position.length / 4;
  return {
    out: more, index: new (total > 65535 ? Uint32Array : Uint16Array)(faces),
    net: {
      first, span, home, tall,
      hold: hold.map((list) => {
        const all = list.reduce((a, b) => a + b, 0) || 1, some = [];
        list.forEach((w, b) => w / all > 0.004 && some.push([b, w / all]));
        return some.length ? some : [[0, 1]];
      }),
      legs, hip: rest[14],
    },
  };
}

// The net in motion. `move` runs after the skeleton has its pose: `bones` are its
// matrices, which also receive those of the nodes. `seat` is what somebody sits on
// ({ y, front, wide }), `push` the acceleration that the cloth feels.
export function hang({ first, span, home, hold, legs, hip, tall }) {
  const p = new Float32Array(nodes * 3), q = new Float32Array(nodes * 3);
  const spheres = legs.map((list) => new Float32Array(list.length * 4));
  const bind = new Float32Array(nodes * 9), now = new Float32Array(9), up = new Float32Array(16);
  const length = (a, b) => hypot(home[a * 3] - home[b * 3], home[a * 3 + 1] - home[b * 3 + 1], home[a * 3 + 2] - home[b * 3 + 2]);
  const at = (r, c) => r * columns + ((c + columns) % columns);
  const links = [];
  for (let r = 1; r < rows; r++)
    for (let c = 0; c < columns; c++) {
      links.push([at(r - 1, c), at(r, c), 1, 1]);
      if (r > 1) links.push([at(r - 2, c), at(r, c), 0, 0.5]);
      links.push([at(r - 1, c), at(r, c + 1), 0.5, 0.05], [at(r - 1, c + 1), at(r, c), 0.5, 0.05]);
    }
  for (let r = 1; r < rows; r++) for (let c = 0; c < columns; c++) links.push([at(r, c), at(r, c + 1), 0.9, 0.16], [at(r, c), at(r, c + 2), 0, 0.12]);
  for (const o of links) o.push(length(o[0], o[1]));

  // Down the cloth, around it and out of it
  function frame(from, n, out, o) {
    const r = floor(n / columns), c = n % columns, a = at(max(0, r - 1), c) * 3, b = at(min(rows - 1, r + 1), c) * 3, l = at(r, c - 1) * 3, m = at(r, c + 1) * 3;
    let dx = from[b] - from[a], dy = from[b + 1] - from[a + 1], dz = from[b + 2] - from[a + 2], s = hypot(dx, dy, dz) || 1;
    dx /= s, dy /= s, dz /= s;
    const ax = from[m] - from[l], ay = from[m + 1] - from[l + 1], az = from[m + 2] - from[l + 2];
    let nx = dy * az - dz * ay, ny = dz * ax - dx * az, nz = dx * ay - dy * ax;
    s = hypot(nx, ny, nz);
    if (s < 1e-5) return false;
    nx /= s, ny /= s, nz /= s;
    out[o] = dx, out[o + 1] = dy, out[o + 2] = dz;
    out[o + 3] = ny * dz - nz * dy, out[o + 4] = nz * dx - nx * dz, out[o + 5] = nx * dy - ny * dx;
    out[o + 6] = nx, out[o + 7] = ny, out[o + 8] = nz;
    return true;
  }
  for (let n = 0; n < nodes; n++) frame(home, n, bind, n * 9);

  const carry = (e, b, x, y, z, w, to, o) => {
    b *= 16;
    for (let c = 0; c < 3; c++) to[o + c] += w * ((e[b + c] * x + e[b + 4 + c] * y + e[b + 8 + c] * z) / span + e[b + 12 + c]);
  };
  // Where the cloth would be if it followed the thighs, to start from
  function start(bones) {
    p.fill(0);
    for (let n = columns; n < nodes; n++) {
      const x = home[n * 3], y = home[n * 3 + 1], z = home[n * 3 + 2];
      const low = smooth((hip.y + 0.03 - y) / 0.16), right = smooth(z / 0.15 + 0.5);
      carry(bones, 0, x, y, z, 1 - low, p, n * 3);
      carry(bones, 14, x, y, z, low * (1 - right), p, n * 3);
      carry(bones, 17, x, y, z, low * right, p, n * 3);
    }
    q.set(p);
  }
  const away = new Float32Array(columns * 3);
  function pin(bones) {
    for (let n = 0; n < columns; n++) {
      const a = (n / columns) * tau, x = cos(a) / span, z = sin(a) / span;
      for (let c = 0; c < 3; c++) away[n * 3 + c] = bones[c] * x + bones[8 + c] * z;
    }
    for (let n = 0; n < columns; n++) {
      p.fill(0, n * 3, n * 3 + 3);
      for (const [b, w] of hold[n]) carry(bones, b, home[n * 3], home[n * 3 + 1], home[n * 3 + 2], w, p, n * 3);
      for (let c = 0; c < 3; c++) q[n * 3 + c] = p[n * 3 + c];
    }
    legs.forEach((list, i) => {
      spheres[i].fill(0);
      list.forEach((o, j) => (carry(bones, o.bone, o.x, o.y, o.z, 1, spheres[i], j * 4), (spheres[i][j * 4 + 3] = o.r + 0.009)));
    });
  }
  const aim = new Float32Array(3);
  function collide(n, seat) {
    // The hem moves over the knee, where it would show.
    const o = n * 3, more = n >= nodes - 2 * columns ? 0.006 : 0;
    let x = p[o], y = p[o + 1], z = p[o + 2], touched = false;
    for (const s of spheres)
      for (let j = 0; j + 4 < s.length; j += 4) {
        const ux = s[j + 4] - s[j], uy = s[j + 5] - s[j + 1], uz = s[j + 6] - s[j + 2], vx = x - s[j], vy = y - s[j + 1], vz = z - s[j + 2];
        const t = max(0, min(1, (ux * vx + uy * vy + uz * vz) / (ux * ux + uy * uy + uz * uz + 1e-9)));
        const ex = vx - ux * t, ey = vy - uy * t, ez = vz - uz * t, r = s[j + 3] + (s[j + 7] - s[j + 3]) * t + more, d = ex * ex + ey * ey + ez * ez;
        if (!seat) {
          // A leg on its way past would leave the cloth behind. It stays on its own side.
          const side = (n % columns) * 3, ox = away[side], oy = away[side + 1], oz = away[side + 2], along = ex * ox + ey * oy + ez * oz, off = d - along * along;
          if (off >= r * r || along < -0.3) continue;
          const f = sqrt(r * r - off) - along;
          if (f <= 0) continue;
          x += ox * f, y += oy * f, z += oz * f;
          touched = true;
          continue;
        }
        if (d >= r * r || d < 1e-9) continue;
        const f = r / sqrt(d) - 1;
        x += ex * f, y += ey * f, z += ez * f;
        touched = true;
      }
    if (seat && y < seat.y && x < seat.front && abs(z) < seat.wide) {
      const under = seat.y - y, ahead = seat.front - x, beside = seat.wide - abs(z);
      if (under < ahead + 0.02 && under < beside + 0.02) y = seat.y;
      else if (ahead < beside) x = seat.front;
      else z = Math.sign(z) * seat.wide;
      touched = true;
    }
    // Figures in an aircraft have their hips at zero, not the ground.
    if (y < 0.006 && !(seat?.y < 0.15)) y = 0.006;
    p[o] = x, p[o + 1] = y, p[o + 2] = z;
    // Cloth does not slide freely over what it lies on.
    if (touched) for (let c = 0; c < 3; c++) q[o + c] += (p[o + c] - q[o + c]) * 0.35;
  }
  const h = 1 / 60;
  function step(bones, seat, push) {
    // A hanging skirt keeps its cut, a seated one gives way to its weight.
    const shape = seat ? 0 : 0.035, keep = seat ? 0.93 : 0.965;
    for (let n = columns; n < nodes; n++) {
      const o = n * 3, loose = floor(n / columns) / (rows - 1);
      for (let c = 0; c < 3; c++) {
        const v = (p[o + c] - q[o + c]) * keep;
        q[o + c] = p[o + c];
        p[o + c] += max(-0.09, min(0.09, v)) + (push[c] - (c === 1 ? 9.81 : 0)) * h * h;
      }
      if (!shape) continue;
      aim.fill(0);
      carry(bones, 0, home[o], home[o + 1], home[o + 2], 1, aim, 0);
      for (let c = 0; c < 3; c++) p[o + c] += (aim[c] - p[o + c]) * shape * (1.6 - loose);
    }
    for (let k = 0; k < 7; k++) {
      for (const [a, b, pull, press, long] of links) {
        const i = a * 3, j = b * 3, x = p[j] - p[i], y = p[j + 1] - p[i + 1], z = p[j + 2] - p[i + 2], d = hypot(x, y, z) || 1e-6;
        // On a seat the width of the cloth falls into folds.
        const f = ((d - long) / d) * (d > long ? pull : seat && press < 0.2 ? press * 0.3 : press);
        if (!f) continue;
        const give = a < columns ? 0 : 0.5, take = 1 - give;
        p[i] += x * f * give, p[i + 1] += y * f * give, p[i + 2] += z * f * give;
        p[j] -= x * f * take, p[j + 1] -= y * f * take, p[j + 2] -= z * f * take;
      }
      for (let n = columns; n < nodes; n++) collide(n, seat);
    }
  }
  function show(bones) {
    for (let n = 0; n < nodes; n++) {
      const e = (first + n) * 16, o = n * 3;
      if (n < columns) {
        up.fill(0);
        for (const [b, w] of hold[n]) for (let c = 0; c < 16; c++) up[c] += bones[b * 16 + c] * w;
        bones.set(up, e);
        continue;
      }
      // With no clear direction the last one stays.
      if (frame(p, n, now, 0))
        for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++)
          bones[e + c * 4 + r] = (now[r] * bind[n * 9 + c] + now[3 + r] * bind[n * 9 + 3 + c] + now[6 + r] * bind[n * 9 + 6 + c]) * span;
      for (let r = 0; r < 3; r++)
        bones[e + 12 + r] = p[o + r] - (bones[e + r] * home[o] + bones[e + 4 + r] * home[o + 1] + bones[e + 8 + r] * home[o + 2]) / span;
      bones[e + 15] = 1;
    }
  }
  let ready = false, rest = 0, level;
  const still = [0, 0, 0];
  return {
    // Somebody far away is not followed, and starts again on coming back.
    forget: () => (ready = false),
    move(bones, seat, dt, push = still) {
      pin(bones);
      // Down on another seat, or up again
      if (abs((seat?.y ?? 0) - (level ?? 0)) > 0.06) ready = false;
      level = seat?.y;
      if (!ready) {
        start(bones);
        pin(bones);
        for (let i = 0; i < 60; i++) step(bones, seat, still);
        ready = true;
        rest = 0;
      } else for (rest = min(rest + dt, 0.07); rest >= h; rest -= h) step(bones, seat, push);
      show(bones);
    },
    points: p,
  };
}

// What the cloth feels of the way somebody moves: it stays behind at the start, goes
// on at the stop, and the air holds it back on a run. `e` is the matrix of the figure.
export function sway() {
  const push = [0, 0, 0];
  let x, z, vx = 0, vz = 0;
  return (e, dt) => {
    if (!(dt > 0)) return push;
    const u = x === undefined ? 0 : (e[12] - x) / dt, w = x === undefined ? 0 : (e[14] - z) / dt, far = hypot(u, w) > 14;
    x = e[12], z = e[14];
    const k = 1 - exp(-dt * 9), ax = far ? 0 : ((u - vx) * k) / dt, az = far ? 0 : ((w - vz) * k) / dt;
    far ? (vx = vz = 0) : ((vx += (u - vx) * k), (vz += (w - vz) * k));
    const limit = (v) => max(-6, min(6, v)), fx = limit(-0.6 * ax - 0.9 * vx), fz = limit(-0.6 * az - 0.9 * vz), s = hypot(e[0], e[2]) || 1;
    push[0] = (fx * e[0] + fz * e[2]) / s;
    push[2] = (fx * e[8] + fz * e[10]) / s;
    return push;
  };
}
