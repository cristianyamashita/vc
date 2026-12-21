// Body sections run from the tail to the nose, with a separate height
// for the crown and each shoulder. All trim uses the same surface as
// the paint, including the curved corners and open wheel wells.
const { PI, abs, sin, cos, min, max, sqrt } = Math;
const sides = [-1, 1],
  black = 0x080b11,
  trim = 0x171b21,
  paint = 2;
const mix = (a, b, t) => a + (b - a) * t;
const sat = (t) => max(0, min(1, t));
const smooth = (t) => sat(t) ** 2 * (3 - 2 * sat(t));
const points = (n, at) => Array.from({ length: n + 1 }, (_, i) => at(i / n));

export function bodyPanels({ stations, rails, wrap, axle, wheelRadius, arch, crossover, shoulder = 0.081 }) {
  const nose = stations.at(-1)[0],
    tail = stations[0][0];
  function station(x) {
    let i = 1;
    while (i < stations.length - 1 && stations[i][0] < x) i++;
    const a = stations[i - 1],
      b = stations[i],
      t = (x - a[0]) / (b[0] - a[0]);
    return [mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t)];
  }
  function side(x, y, s, d = 0) {
    const [w, top] = station(x);
    const belt = sat((top - y) / 0.143);
    const upper = shoulder * (1 - belt) ** 2.3;
    const lower = 0.072 * sat((0.508 - y) / 0.328) ** 2;
    const door = 0.029 * smooth((1.25 - abs(x)) / 0.711) * smooth((0.731 - y) / 0.254);
    const z = w - upper - lower - door;
    return [wrap(x, y, z), y, s * (z + d)];
  }
  function deck(x, z, d = 0) {
    const [w, h, c] = station(x);
    const t = sat(abs(z) / (w - shoulder));
    const fold = 0.026 * smooth((x - 0.91) / 0.472) * smooth((nose - x) / 0.413);
    const y = mix(c, h, smooth(t)) - 0.007 * sin(PI * t) - fold * sat(1 - abs(t - 0.526) / 0.31);
    return [wrap(x, y, z), y + d, z];
  }

  function shell(b, color) {
    const xs = stations.map(([x]) => x);
    for (const a of [-axle, axle]) xs.push(...points(24, (t) => a - arch * cos(t * PI)));
    const rows = [];
    for (const x of [...new Set(xs)].sort((a, b) => a - b)) {
      const dx = x - (x < 0 ? -axle : axle);
      const atEnd = abs(abs(dx) - arch) < 0.00001;
      const bottom = abs(dx) > arch + 0.000001 ? 0.178 : wheelRadius + sqrt(max(0, arch * arch - dx * dx));
      if (atEnd && dx < 0) rows.push([x, 0.178]);
      rows.push([x, bottom]);
      if (atEnd && dx > 0) rows.push([x, 0.178]);
    }
    for (const s of sides) {
      b.surface(
        rows.length - 1,
        12,
        (u, v, i) => {
          const [x, y] = rows[i];
          return side(x, mix(y, station(x)[1], 1 - (1 - v) ** 1.46), s);
        },
        color,
        paint,
        '',
        s < 0,
      );
      for (const a of [-axle, axle]) {
        const lip = (t, f = 0) => {
          const r = arch + (crossover ? 0.044 : 0.026) * f;
          return side(
            a - r * cos(PI * t),
            wheelRadius + r * sin(PI * t),
            s,
            crossover ? 0.012 - 0.006 * f : 0.006 * (1 - f),
          );
        };
        b.surface(28, 2, lip, crossover ? trim : color, crossover ? 0 : paint, '', s < 0);
        b.surface(
          28,
          1,
          (u, v) => {
            const [x, y, z] = lip(u);
            return [x, y, mix(z, 0.645 * s, v)];
          },
          black,
          0,
          '',
          s > 0,
        );
        b.surface(
          24,
          1,
          (u, v) => {
            const [x, y] = lip(u);
            return [x, mix(0.185, y, v), s * 0.645];
          },
          black,
          0,
          '',
          s < 0,
        );
        for (const k of sides) {
          const x = a + k * arch;
          b.surface(
            1,
            1,
            (u, v) => {
              const y = mix(0.178, wheelRadius, u);
              return [x, y, mix(s * 0.635, side(x, y, s)[2], v)];
            },
            black,
            0,
            '',
            k === s,
          );
        }
      }
      for (const [a, c] of [
        [tail, -axle - arch],
        [-axle + arch, axle - arch],
        [axle + arch, nose],
      ]) {
        b.surface(
          14,
          1,
          (u, v) => {
            const [x, y, z] = side(mix(a, c, u), 0.178, s);
            return [x, y, z * v];
          },
          trim,
          0,
          '',
          s < 0,
        );
      }
    }
    b.box(0, 0.192, 0, 4.116, 0.049, 1.312, black);
    for (const front of [false, true]) {
      b.surface(
        32,
        16,
        (u, v) => {
          const q = 2 * u - 1,
            k = 1 - q * q;
          const x = front
            ? mix(rails.at(-1)[0] - 0.006 + 0.118 * k, nose, v)
            : mix(tail, rails[0][0] + 0.005 - 0.094 * k, v);
          return deck(x, q * (station(x)[0] - shoulder));
        },
        color,
        paint,
      );
    }
    for (const x of [nose, tail]) {
      b.surface(
        52,
        20,
        (u, v) => {
          const q = 2 * u - 1;
          const top = deck(x, q * (station(x)[0] - shoulder))[1];
          const y = mix(0.178, top, v);
          const z = q * side(x, y, 1)[2];
          return [wrap(x, y, z), y, z];
        },
        color,
        paint,
        '',
        x === nose,
      );
    }
  }

  // Interpolate a strip on the curved bumper, also used for the diffuser,
  // reflectors and the light guides around the corners of the trunk.
  function band(b, x, s, rows, d, c, m = 0) {
    const verts = [];
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1],
        e = rows[i],
        n = Math.ceil((e[0] - a[0]) / 0.032);
      for (let k = 0; k < n; k++) verts.push(a.map((v, j) => mix(v, e[j], k / n)));
    }
    verts.push(rows.at(-1));
    b.surface(
      verts.length - 1,
      4,
      (u, v, i) => {
        const [z, l, h] = verts[i],
          y = mix(l, h, v);
        return [wrap(x, y, z) + Math.sign(x) * d, y, s * z];
      },
      c,
      m,
      '',
      s === Math.sign(x),
    );
  }

  return { station, side, deck, shell, band };
}
