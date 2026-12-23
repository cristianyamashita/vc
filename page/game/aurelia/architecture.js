import * as T from 'three';
import { banners } from './realms.js';
import { TAU, random, river, slope } from './world.js';
import { Model, stone, tiles, timber, glass, leaf, metal, linen, brick, tone } from './forms.js';

const pale = stone(0xefe0bc),
  limestone = stone(0xc9b694),
  granite = stone(0x827869),
  brass = metal(0xf6bd47),
  oak = timber(0x824923),
  walnut = timber(0x47281e),
  cedar = timber(0xb77941),
  stucco = 0xf9dcaa,
  clay = tiles(0xcf461d),
  teal = tiles(0x1b6573),
  slate = tiles(0x364659),
  windowPane = glass(0x244854),
  blue = 0x096575;
const sides = [-1, 1];
function stairs(m, x, z, w = 1.35, h = 0.36) {
  for (let i = 0; i < 3; i++)
    m.box(x, 0.5 * h * (1 - i / 3) - 0.08, z + i * 0.23, w + i * 0.18, h * (1 - i / 3) + 0.16, 0.44, limestone);
}
function arch(m, x, y, z, width, h, fill, trim, rim = 0.095) {
  const r = width / 2,
    cy = y + h - r;
  m.box(x, y + (h - r) * 0.5, z, width, h - r, 0.071, fill);
  m.cone(x, cy, z, r, r, 0.07, fill, 16, Math.PI / 2);
  for (const j of sides)
    m.box(x + j * (r + rim * 0.5), y + (h - r) / 2, z, width * 0.025 + rim, h - r, 0.122, trim);
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) * Math.PI) / 12;
    m.box(
      x + (r + rim * 0.46) * Math.cos(a),
      cy + (r + rim * 0.46) * Math.sin(a),
      z,
      rim * 1.14,
      (r + rim) * 0.271,
      0.128,
      trim,
      0,
      0,
      a,
    );
  }
}
function doorway(m, x, y, z, w = 1.09, h = 1.66, color = blue) {
  arch(m, x, y, z, w, h, 0x362018, limestone, 0.126);
  arch(m, x, y, z + 0.044, w * 0.86, h * 0.935, color, walnut, 0.049);
  for (const j of [-0.26, 0, 0.26])
    m.box(x + j * w, y + h * 0.365, z + 0.082, 0.023, h * 0.73, 0.021, 0x3d342a);
  for (const dy of [0.26, 0.69]) m.box(x, y + h * dy, z + 0.102, w * 0.77, 0.055, 0.052, walnut);
  m.orb(x + w * 0.19, y + h * 0.48, z + 0.139, 0.054, 0.061, 0.054, brass);
  stairs(m, x, z + 0.12, w + 0.29, y);
}
function windowAt(m, x, y, z, w = 0.54, h = 0.82, trim = walnut, shutters = false) {
  m.box(x, y, z, w + 0.119, h + 0.126, 0.11, trim);
  m.box(x, y, z + 0.063, w, h, 0.052, windowPane);
  m.box(x, y, z + 0.107, 0.041, h, 0.039, cedar);
  m.box(x, y + h * 0.07, z + 0.11, w, 0.048, 0.042, cedar);
  m.box(x, y - h * 0.5 - 0.058, z + 0.025, w + 0.23, 0.092, 0.21, limestone);
  if (shutters)
    for (const j of sides) {
      const dx = x + j * (0.74 * w + 0.07);
      m.box(dx, y, z, w * 0.38, h + 0.044, 0.092, blue);
      for (const s of sides) m.box(dx, y + h * 0.27 * s, z + 0.05, w * 0.36, 0.04, 0.027, walnut);
    }
}
function flowerBox(m, x, y, z, w) {
  m.box(x, y, z, w, 0.22, 0.29, oak);
  for (let i = 0; i < 8; i++) {
    const dx = x + w * (i / 8 - 0.424);
    m.orb(dx, y + 0.18, z, 0.13, 0.13, 0.13, leaf(0x458032), -1);
    m.orb(
      dx,
      y + 0.27 + 0.042 * Math.sin(i),
      z + 0.07,
      0.076,
      0.084,
      0.09,
      i % 3 === 0 ? 0xffc331 : 0xdc332a,
      -1,
    );
  }
}

// A roof with separate gables, deep eaves and a row of ridge caps.
function roof(m, x, y, z, w, d, h, finish = clay, wall = stucco, frame = walnut, cap = true) {
  const half = w * 0.5,
    r = Math.hypot(half, h),
    a = Math.atan2(h, half);
  m.group(x, y, z, 0, () => {
    for (const side of sides) {
      const dz = (side * d) / 2;
      m.face(
        [
          [-half, 0, dz],
          [half, 0, dz],
          [0, h, dz],
        ],
        wall,
      );
      m.box(0, 0.03, dz, w, 0.13, 0.16, frame);
      m.box(0, h * 0.46, dz, 0.114, h * 0.91, 0.15, frame);
      for (const s of sides) {
        m.box(s * half * 0.5, h * 0.48, dz + side * 0.012, r, 0.121, 0.16, frame, 0, 0, -s * a);
        if (w > 2) m.beam([s * half * 0.73, 0.06, dz], [0, h * 0.73, dz], 0.081, 0.132, frame);
      }
      m.box(side * (half * 0.5 + 0.087), h * 0.5 - 0.055, 0, r + 0.42, 0.185, d + 0.6, finish, 0, 0, -side * a);
      m.box(side * (half + 0.183), -0.14, 0, 0.127, 0.16, d + 0.6, frame);
      for (const s of sides)
        m.box(
          side * (half * 0.5 + 0.091),
          h * 0.5 - 0.057,
          (s * (d + 0.6)) / 2,
          r + 0.431,
          0.17,
          0.077,
          frame,
          0,
          0,
          -side * a,
        );
    }
    if (cap) {
      const n = Math.ceil(d * 2.05);
      for (let i = 0; i < n; i++)
        m.cone(
          0,
          h + 0.024,
          ((d + 0.52) / n) * (i + 0.5 - n * 0.5),
          0.142,
          0.113,
          (d + 0.54) / n + 0.024,
          finish,
          7,
          Math.PI / 2,
        );
    }
  });
}
function chimney(m, fx, x, y, z, h = 0.99) {
  m.box(x, y, z, 0.52, h * 1.9, 0.54, brick(0xb07451));
  m.box(x, y + h - 0.085, z, 0.67, 0.14, 0.68, limestone);
  m.box(x, y + h - 0.009, z, 0.38, 0.035, 0.38, 0x271c1c);
  fx.smoke.push([x, y + h, z]);
}
function fence(m, a, b, steps = 5) {
  const dx = (b[0] - a[0]) / steps,
    dz = (b[1] - a[1]) / steps;
  for (let i = 0; i <= steps; i++) {
    const x = a[0] + dx * i,
      z = a[1] + dz * i;
    m.box(x, 0.29, z, 0.119, 0.97, 0.119, oak);
    m.cone(x, 0.837, z, 0.086, 0.009, 0.151, cedar, 4, 0, 0.785);
    if (i < steps) for (const y of [0.24, 0.567]) m.beam([x, y, z], [x + dx, y, z + dz], 0.089, 0.089, cedar);
  }
}
function barrel(m, x, y, z, k = 1) {
  m.group(
    x,
    y,
    z,
    0,
    () => {
      m.cone(0, 0.23, 0, 0.28, 0.346, 0.46, oak, 10);
      m.cone(0, 0.651, 0, 0.346, 0.291, 0.402, cedar, 10);
      for (const v of [0.125, 0.424, 0.735]) m.cone(0, v, 0, 0.35, 0.35, 0.062, 0x493d39, 10);
    },
    k,
  );
}
function shrubs(m, x, z, n, rng, flowers = true) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      dx = x + Math.sin(a) * (0.2 + rng() * 0.46),
      dz = z + Math.cos(a) * (0.21 + rng() * 0.46);
    const r = 0.22 + rng() * 0.36;
    m.orb(dx, r * 0.52, dz, r, r, r, leaf(tone(0x51852c, 0.77 + rng() * 0.63)), 0, a);
    if (flowers)
      for (let j = 0; j < 3; j++)
        m.orb(
          dx + Math.sin(j * 2) * 0.17,
          r * 1.39,
          dz + Math.cos(j * 2) * 0.2,
          0.074,
          0.085,
          0.08,
          i % 2 ? 0xffebc4 : 0xff6d43,
          -1,
        );
  }
}
function spire(m, x, y, z, r, h, finish, n = 12) {
  m.cone(x, y + h * 0.064, z, r * 1.03, r * 0.77, h * 0.142, finish, n);
  m.cone(x, y + h * 0.561, z, r * 0.8, 0.068, h * 0.881, finish, n);
  m.cone(x, y + h * 1.08, z, 0.06, 0.049, h * 0.22, brass, 6);
  m.orb(x, y + h * 1.154, z, 0.137, 0.17, 0.137, brass);
}
function lantern(m, fx, x, z, h = 2.12) {
  m.cone(x, h * 0.46, z, 0.086, 0.06, h * 1.09, walnut, 7);
  m.cone(x, h, z, 0.169, 0.215, 0.41, glass(0xffcb6e), 6);
  m.cone(x, h + 0.33, z, 0.278, 0.04, 0.27, 0x254445, 6);
  m.cone(x, h - 0.25, z, 0.21, 0.162, 0.11, brass, 6);
  fx.lights.push([x, h, z]);
}
function pennant(m, fx, x, y, z, h = 1.82) {
  m.cone(x, y + h * 0.5, z, 0.052, 0.037, h, oak, 7);
  m.orb(x, y + h, z, 0.097, 0.114, 0.097, brass);
  fx.flags.push([x, y + h - 0.09, z]);
}
function home(m, fx, l, rng) {
  const stories = l > 2 ? 3 : l,
    w = 3.64 + l * 0.19,
    d = 3.17 + 0.11 * l,
    height = stories * 2.03;
  const trim = l === 3 ? limestone : walnut;
  const wall = l === 3 ? brick(0xb4633a) : l === 2 ? pale : stucco;
  if (l === 4) {
    townhouse(m, fx, rng);
    return;
  }
  const style = Math.floor(rng() * 17) % 3;
  const cover = l === 2 ? [teal, clay, slate][style] : [tiles(0xad5524), slate, clay][style];
  m.box(0, 0.02, 0, w + 0.26, 0.84, d + 0.25, granite);
  m.box(0, 0.39 + height * 0.5, 0, w, height, d, wall);
  for (let i = 0; i < 4; i++) {
    m.group(0, 0, 0, (i * TAU) / 4, () => {
      const a = (i % 2 ? d : w) / 2,
        z = (i % 2 ? w : d) / 2;
      for (const s of sides) {
        m.box(s * (a - 0.06), 0.38 + height * 0.5, z, 0.16, height + 0.062, 0.133, trim);
      }
      for (let j = 0; j < stories; j++) {
        const floor = 0.4 + j * 2.03;
        m.box(0, floor, z, a * 2 + 0.085, 0.17, 0.167, trim);
        if (j || i !== 0) {
          for (const s of sides) windowAt(m, s * a * 0.5, floor + 1.065, z, 0.57, 0.88, walnut, true);
          m.box(0, floor + 1, z, 0.112, 2.01, 0.156, trim);
          if (i === 0) flowerBox(m, -a * 0.5, floor + 0.43, z + 0.14, 1.16);
        } else {
          doorway(m, -0.5, floor, z + 0.02);
          windowAt(m, 0.914, 1.48, z, 0.652, 0.88, walnut, true);
          flowerBox(m, 0.94, 0.961, z + 0.16, 1.29);
        }
        if (l < 3)
          for (const s of sides)
            m.beam(
              [s * a, floor + 1.18, z + 0.019],
              [s * (a - 0.58), floor + 1.94, z + 0.019],
              0.115,
              0.1,
              trim,
            );
      }
    });
  }
  roof(m, 0, height + 0.39, 0, w, d, 1.81, cover, stucco, walnut);
  windowAt(m, 0, height + 0.99, d * 0.5 + 0.141, 0.47, 0.57);
  chimney(m, fx, -1.14, height + 1.55, -0.67, 1.07);
  // Lean-to with cut logs, a side roof and a tiny kitchen garden.
  m.box(-w / 2 - 0.55, 0.81, -0.57, 1.25, 1.91, 1.92, oak);
  m.box(-w / 2 - 0.53, 1.94, -0.57, 1.83, 0.173, 2.32, cover, 0, 0, 0.42);
  for (let i = 0; i < 6; i++)
    m.cone(
      -w / 2 - 0.25 - (i % 3) * 0.31,
      0.34 + 0.31 * ((i / 3) | 0),
      0.45,
      0.15,
      0.15,
      0.76,
      cedar,
      7,
      Math.PI / 2,
    );
  if (l > 1) {
    m.box(w / 2 + 0.46, 1.2, -0.46, 1.5, 2.68, 2.34, wall);
    roof(m, w / 2 + 0.46, 2.53, -0.46, 1.57, 2.34, 0.92, cover);
    windowAt(m, w / 2 + 0.53, 1.46, 0.71, 0.57, 0.82, walnut, true);
  }
  barrel(m, -1.57, 0.04, 2.04, 0.96);
  fence(m, [-2.88, -1.71], [-2.88, 2.56], 4);
  fence(m, [-2.88, 2.56], [-1.35, 2.88], 2);
  fence(m, [0.65, 2.92], [2.65, 2.51], 2);
  shrubs(m, 1.83, 2.26, 6, rng);
  shrubs(m, -2.36, 1.44, 4, rng);
  lantern(m, fx, -1.07, 2.58, 1.65);
}
function townhouse(m, fx, rng) {
  const style = Math.floor(rng() * 17) % 3;
  const wall = [brick(0xc28863), stone(0xe1b98a), brick(0xa24d33)][style];
  const trim = style === 1 ? stone(0x8a745c) : limestone;
  const tower = style === 1,
    mansard = style === 2;
  const baseFloors = tower ? 4 : 3;
  const top = baseFloors * 1.95 + 0.06;
  const w = mansard ? 4.84 : 4.4,
    d = 3.81;
  const rail = metal(0x29404a);
  function storey(width, depth, base, floors, finish) {
    const h = floors * 1.95 + 0.06;
    m.box(0, base + h * 0.5 - 0.17, 0, width, h + 0.34, depth, finish);
    m.box(0, base + h + 0.04, 0, width + 0.33, 0.23, depth + 0.34, trim);
    for (let k = 0; k < 4; k++)
      m.group(0, 0, 0, (k * TAU) / 4, () => {
        const z = (k % 2 ? width : depth) * 0.5,
          a = (k % 2 ? depth : width) * 0.5;
        for (const s of sides) m.box(s * (a - 0.17), base + h / 2, z, 0.26, h, 0.23, pale);
        if (tower) for (const s of sides) m.box(s * a * 0.265, base + h * 0.5, z + 0.042, 0.118, h, 0.19, trim);
        for (let j = 0; j < floors; j++) {
          const y = base + 0.155 + j * 1.95;
          for (const v of [-1, 0, 1]) {
            if (k === 0 && !base && !j && !v) doorway(m, 0, 0.26, z + 0.08, 0.92, 1.5);
            else windowAt(m, v * a * 0.54, y + 0.803, z, 0.51, tower ? 1.27 : 1.02, trim);
          }
          m.box(0, y, z, 2 * a, 0.096, 0.19, tower ? rail : brass);
          if (mansard && !(k % 2) && !base && j > 0) {
            m.box(0, y - 0.036, z + 0.316, 2 * a - 0.65, 0.135, 0.721, limestone);
            m.box(0, y + 0.528, z + 0.608, 2 * a - 0.72, 0.059, 0.056, rail);
            for (let n = -7; n <= 7; n++)
              m.box((n * (a - 0.39)) / 7, y + 0.27, z + 0.612, 0.037, 0.53, 0.052, rail);
            for (const s of sides) m.box(s * (a - 0.37), y + 0.531, z + 0.316, 0.055, 0.056, 0.626, rail);
            if (k === 0 && j === 1) flowerBox(m, 0.998, y + 0.501, z + 0.71, 1.22);
          }
        }
      });
  }
  storey(w, d, 0, baseFloors, wall);
  if (mansard) {
    // A slate mansard roof with projecting, copper-capped dormers.
    for (let k = 0; k < 4; k++)
      m.group(0, top + 0.151, 0, (k * TAU) / 4, () => {
        const z = (k % 2 ? w : d) * 0.5,
          a = (k % 2 ? d : w) * 0.5;
        m.face(
          [
            [-a, 0, z],
            [a, 0, z],
            [a - 0.51, 1.837, z - 0.51],
            [-a + 0.51, 1.837, z - 0.51],
          ],
          slate,
        );
        for (const x of [-a * 0.49, a * 0.49]) {
          m.box(x, 0.732, z - 0.139, 0.793, 1.28, 0.702, pale);
          windowAt(m, x, 0.716, z + 0.224, 0.501, 0.872, trim);
          roof(m, x, 1.326, z - 0.15, 0.808, 0.717, 0.375, teal, pale, trim, false);
        }
      });
    m.box(0, top + 1.99, 0, w - 0.84, 0.17, d - 0.84, slate);
    chimney(m, fx, -1.45, top + 2.02, -0.67, 0.99);
    chimney(m, fx, 1.47, top + 2.09, 0.62, 0.77);
  } else {
    storey(3.19, 2.81, top, 1, pale);
    if (tower) {
      storey(2.41, 2.26, top + 2.01, 1, wall);
      for (let i = 0; i < 3; i++)
        m.box(0, top + 4.29 + 0.39 * i, 0, 2.16 - 0.61 * i, 0.44, 2.06 - 0.61 * i, i === 1 ? brass : teal);
      m.cone(0, top + 6.07, 0, 0.214, 0.052, 1.79, brass, 8);
      m.orb(0, top + 6.976, 0, 0.121, 0.135, 0.121, glass(0xfad87d), -1);
    } else {
      storey(2.78, 2.43, top + 2.01, 1, pale);
      spire(m, 0, top + 4.164, 0, 1.43, 1.71, teal, 8);
    }
  }
  lantern(m, fx, 2.1, 2.12);
  shrubs(m, -2, 2.14, 6, rng);
}

function belfry(m, fx, x, z, h, era) {
  const w = 2.18;
  m.box(x, h / 2 - 0.25, z, w, h + 0.5, w, limestone);
  for (let i = 0; i < 4; i++)
    m.group(x, 0, z, (i * TAU) / 4, () => {
      const dz = w * 0.5;
      for (const s of sides) {
        m.box(s * (dz - 0.092), h / 2, dz, 0.2, h, 0.15, pale);
        arch(m, s * 0.41, h - 1.37, dz + 0.04, 0.48, 1.016, 0x312825, pale, 0.078);
      }
      windowAt(m, 0, h - 2.48, dz, 0.396, 0.772);
      m.box(0, h - 1.57, dz, w + 0.17, 0.168, 0.198, pale);
      m.box(0, h - 0.21, dz, w + 0.33, 0.21, 0.283, pale);
      if (era > 0) {
        m.cone(0, h - 2.46, dz + 0.13, 0.634, 0.634, 0.144, brass, 20, Math.PI / 2);
        m.cone(0, h - 2.46, dz + 0.22, 0.53, 0.53, 0.087, 0xfff4dd, 20, Math.PI / 2);
        m.beam([0, h - 2.46, dz + 0.27], [0.32, h - 2.29, dz + 0.27], 0.044, 0.054, walnut);
        m.beam([0, h - 2.46, dz + 0.27], [-0.091, h - 2.02, dz + 0.27], 0.05, 0.051, walnut);
      }
    });
  if (era === 0) {
    for (let i = 0; i < 4; i++)
      m.group(x, 0, z, (i * TAU) / 4, () => {
        for (let j = -1; j <= 1; j++) m.box(0.81 * j, h + 0.173, 1.073, 0.48, 0.49, 0.37, pale);
      });
  }
  let top = 1.59;
  // The founder's tower survives conquest. Banners and roof colors
  // reflect the city’s current ruler.
  if (fx.founder === 1) {
    m.cone(x, h + 0.26, z, 1.34, 1.34, 0.35, brass, 16);
    m.orb(x, h + 0.46, z, 1.31, 1.34, 1.31, brass, 1);
    m.cone(x, h + 1.76, z, 0.31, 0.04, 0.93, brass, 10);
    top = 2.08;
  } else if (fx.founder === 2) {
    for (let j = 0; j < 3; j++)
      m.cone(x, h + 0.73 + j * 0.79, z, 1.72 - 0.33 * j, 0.38 - 0.13 * j, 1.6, teal, 8, 0, Math.PI / 8);
    top = 3.08;
  } else if (fx.founder === 3) {
    m.box(x, h + 0.09, z, 2.74, 0.34, 2.74, granite);
    for (let j = 0; j < 4; j++)
      m.group(x, h, z, (j * Math.PI) / 2, () => {
        for (let n = -1; n <= 1; n++) m.box(n * 0.956, 0.52, 1.2, 0.53, 0.64, 0.31, limestone);
        m.box(0, 0.031, 1.22, 2.85, 0.15, 0.38, brass);
      });
    top = 0.5;
  } else if (fx.founder === 4) {
    for (let j = 0; j < 2; j++)
      m.group(x, h + 0.23 + j * 0.89, z, Math.PI / 4, () => {
        const r = 2.25 - j * 0.52;
        m.cone(0, 0, 0, r + 0.1, r, 0.13, brass, 4);
        m.cone(0, 0.54, 0, r, 0.46, 1.1, teal, 4);
      });
    m.orb(x, h + 2.38, z, 0.39, 0.39, 0.39, brass, 1);
    top = 2.53;
  } else
    m.group(x, h + 0.068, z, Math.PI / 4, () => {
      m.cone(0, 0.82, 0, era ? 1.97 : 1.39, 0.21, 1.64, era ? teal : clay, 4);
    });
  pennant(m, fx, x, h + top, z, 2.29);
}
function hall(m, fx, l, rng) {
  const blue = banners[fx.realm].silk;
  const w = 4.92,
    d = 3.51,
    h = 3.01 + 0.41 * (l - 1),
    era = l - 1;
  m.box(0, 0.02, 0, w + 0.48, 0.97, d + 0.64, granite);
  m.box(0, h * 0.5 + 0.37, 0, w, h, d, l === 3 ? brick(0xb56e48) : pale);
  roof(m, 0, h + 0.37, 0, w, d, 1.77, l > 1 ? teal : clay, pale, limestone);
  for (let i = 0; i < 4; i++)
    m.group(0, 0, 0, (i * Math.PI) / 2, () => {
      const z = (i % 2 ? w : d) * 0.5,
        a = (i % 2 ? d : w) * 0.5;
      for (const s of sides) {
        m.box(s * (a - 0.155), 1.81, z, 0.36, 3.38, 0.37, limestone);
        const x = a * s * 0.579;
        arch(m, x, h - 1.51, z + 0.05, 0.652, 1.36, windowPane, limestone, 0.107);
        m.box(x, h - 0.91, z + 0.12, 0.06, 1.06, 0.079, brass);
        m.box(x, h - 0.76, z + 0.101, 0.673, 0.061, 0.069, brass);
        if (i === 0) {
          m.box(s * 2.16, 2.37, z + 0.251, 0.487, 1.51, 0.052, blue);
          m.box(s * 2.16, 2.37, z + 0.303, 0.24, 0.24, 0.05, brass, 0, 0, 0.785);
          m.face(
            [
              [s * 2.16 - 0.24, 1.63, z + 0.288],
              [s * 2.16 + 0.24, 1.63, z + 0.288],
              [s * 2.16, 1.32, z + 0.288],
            ],
            blue,
          );
        }
      }
      if (i === 0) doorway(m, 0, 0.51, z + 0.091, 1.47, 2.068);
      else windowAt(m, 0, 1.77, z, 0.66, 1.16);
      m.box(0, h + 0.25, z, 2 * a + 0.27, 0.228, 0.4, limestone);
    });
  const bannerY = h + 1.01;
  m.box(0, bannerY, d * 0.5 + 0.119, 1.12, 1.365, 0.162, blue);
  m.box(0, bannerY + 0.683, d * 0.5 + 0.163, 1.28, 0.11, 0.159, brass);
  m.cone(0, bannerY + 0.06, d * 0.5 + 0.247, 0.23, 0.23, 0.101, brass, 12, Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    m.box(
      0.357 * Math.sin(angle),
      bannerY + 0.061 + 0.357 * Math.cos(angle),
      d * 0.5 + 0.231,
      0.051,
      0.143,
      0.086,
      brass,
      0,
      0,
      -angle,
    );
  }
  belfry(m, fx, -1.78, -0.54, 6.3 + 0.57 * era, era);
  if (era >= 1) {
    m.cone(2.36, 2.02, -0.5, 1.04, 0.97, 4.59, pale, 12);
    spire(m, 2.36, 4.29, -0.5, 1.21, 2.23, teal);
  }
  if (era >= 2) {
    for (let j = 0; j < 6; j++) {
      const x = (j - 2.5) * 0.83;
      m.cone(x, 1.91, 2.36, 0.148, 0.138, 2.86, pale, 9);
      m.box(x, 3.31, 2.36, 0.36, 0.28, 0.36, brass);
    }
    m.box(0, 3.61, 2.26, 5.12, 0.437, 1.36, pale);
  }
  if (era === 3) {
    m.cone(0.26, 5.18, -0.22, 1.63, 1.45, 1.02, pale, 20);
    m.orb(0.26, 5.69, -0.22, 1.52, 1.42, 1.51, teal, 1);
    spire(m, 0.26, 6.82, -0.22, 0.35, 1.23, brass);
  }
  for (const s of sides) {
    lantern(m, fx, s * 1.67, 2.62, 2.32);
    shrubs(m, 2.39 * s, 1.88, 5, rng);
    m.box(2.84 * s, 0.333, 0.27, 0.86, 0.57, 3.05, limestone);
    for (let i = 0; i < 3; i++) m.orb(2.84 * s, 1.12, -0.7 + i, 0.47, 0.941, 0.51, leaf(0x4b782e), 0, i);
  }
}

function millSails() {
  const wing = new Model();
  for (let k = 0; k < 4; k++)
    wing.group(
      0,
      0,
      0,
      0,
      () => {
        wing.box(0, 1.66, 0, 0.126, 3.31, 0.15, walnut);
        wing.box(0.781, 1.99, 0, 0.066, 2.46, 0.086, oak);
        wing.box(0.39, 1.964, 0.019, 0.729, 2.36, 0.067, 0xfff1cf);
        for (let j = 0; j <= 7; j++) wing.box(0.39, 0.8 + j * 0.344, 0.06, 0.827, 0.047, 0.072, cedar);
        wing.box(0.37, 1.983, 0.062, 0.052, 2.441, 0.048, cedar);
      },
      1,
      0,
      (k * Math.PI) / 2,
    );
  wing.cone(0, 0, 0, 0.302, 0.32, 0.45, oak, 12, Math.PI / 2);
  wing.cone(0, 0, 0.277, 0.182, 0.182, 0.139, brass, 10, Math.PI / 2);
  return wing;
}
function farm(m, fx, l, rng) {
  const x = 0.61,
    z = -0.63,
    hub = 4.23 + l * 0.12;
  m.cone(x, 0.1, z, 1.68, 1.57, 1.14, granite, 16);
  m.cone(x, 2.74, z, 1.57, 1.03, 4.91, pale, 16);
  m.cone(x, 4.97, z, 1.32, 1.32, 0.283, oak, 18);
  spire(m, x, 5.06, z, 1.54, 1.63, clay);
  doorway(m, x, 0.28, z + 1.416, 0.884, 1.512);
  for (let i = 0; i < 6; i++)
    m.group(x, 0, z, (i * TAU) / 6, () => {
      windowAt(m, 0, 3.076, 1.244, 0.39, 0.65);
      if (l >= 2) {
        m.box(0, 2.582, 1.37, 1.77, 0.16, 0.53, cedar);
        m.box(0, 3.36, 1.641, 1.891, 0.084, 0.102, walnut);
        for (const dx of [-0.86, -0.43, 0, 0.43, 0.86]) m.box(dx, 2.978, 1.636, 0.068, 0.82, 0.073, walnut);
      }
    });
  m.cone(x, hub, z + 1.57, 0.166, 0.18, 1.379, walnut, 10, Math.PI / 2);
  fx.spinners.push({ m: millSails(), pivot: [x, hub, z + 2.258], speed: 0.54 + 0.13 * l });
  if (l >= 2) {
    m.box(-1.92, 0.826, -1.41, 1.89, 2.21, 2.08, l === 4 ? brick(0xb3633e) : oak);
    roof(m, -1.92, 1.932, -1.41, 1.89, 2.08, 1.04, clay, pale);
    windowAt(m, -1.91, 1.03, -0.371, 0.77, 0.812);
  }
  if (l >= 3) {
    m.cone(2.14, 1.35, -2.05, 0.761, 0.761, 3.4, pale, 14);
    spire(m, 2.14, 3.01, -2.05, 0.918, 1.06, l === 3 ? slate : teal);
  }
  if (l === 4) {
    m.cone(-0.38, 1.78, -2.41, 0.654, 0.654, 4.31, limestone, 14);
    spire(m, -0.38, 3.9, -2.41, 0.75, 1.23, teal);
  }
  // Paired wheat spikes above strips of short stalks keep rows distinct
  // from the far camera while allowing the tips to sway up close.
  for (let i = -10; i <= 10; i++)
    for (let j = -12; j <= 12; j++) {
      const xx = i * 0.391,
        zz = j * 0.319;
      if (
        xx * xx + zz * zz > 13.89 ||
        (xx - x) ** 2 + (zz - z) ** 2 < 2.99 ||
        (Math.abs(xx - x) < 0.799 && zz >= 0.3) ||
        (xx < -0.86 && zz < -0.146 && l > 1)
      )
        continue;
      const h = 0.85 + rng() * 0.29;
      for (let k = 0; k < 2; k++)
        m.spray(xx + rng() * 0.078, -0.121, zz + rng() * 0.082, 0.788, h, k * 1.57 + rng() * 0.48, 0.045, [
          tone(k ? 0xffba2b : 0xe6941b, 0.77 + rng() * 0.44),
          13,
        ]);
    }
  fence(m, [-2.8, 2.65], [-0.52, 3.88], 3);
  fence(m, [1.48, 3.64], [3.38, 2.02], 3);
  fence(m, [-3.98, -1.25], [-3.76, 1.72], 3);
  barrel(m, -0.532, 0.11, 1.212, 0.82);
  barrel(m, -1.14, 0.097, 1.136, 0.73);
}
export const bridgeHeight = (x) => 1.95 - 1.02 * Math.min(1, (x / 5.68) ** 2);
function bridge(m) {
  const dx = 11.7 / 28;
  for (let i = 0; i < 28; i++) {
    const x = (i - 13.5) * dx;
    const top = bridgeHeight(x);
    const angle = Math.atan2(bridgeHeight(x + dx * 0.5) - bridgeHeight(x - dx * 0.5), dx);
    const base = -0.66 + Math.sqrt(Math.max(0, 1 - (x / 3.87) ** 2)) * 2.064;
    m.box(x, (top + base) / 2, 0, dx + 0.015, top - base, 3.29, limestone, 0, 0, angle);
    m.box(x, top + 0.032, 0, dx + 0.014, 0.124, 3.36, granite, 0, 0, angle);
    if (Math.abs(x) > 4.45) continue;
    for (const s of sides) {
      m.box(x, top + 0.302, s * 1.63, dx - 0.006, 0.59, 0.32, limestone, 0, 0, angle);
      m.box(x, top + 0.658, s * 1.63, dx, 0.165, 0.394, pale, 0, 0, angle);
      m.box(x, top + 0.111, s * 1.14, dx + 0.014, 0.074, 0.568, limestone, 0, 0, angle);
    }
  }
  for (const s of sides) {
    for (const j of sides) {
      const x = j * 3.88;
      m.box(x, 1.01, s * 1.75, 0.72, 2.47, 0.657, granite);
      m.box(x, 2.26, s * 1.75, 0.81, 0.22, 0.802, pale);
      m.orb(x, 2.54, s * 1.75, 0.22, 0.25, 0.22, brass);
    }
    for (let i = 0; i < 23; i++) {
      const x = (i - 11) * 0.322;
      const h = -0.656 + Math.sqrt(1 - (x / 3.87) ** 2) * 2.064;
      m.box(x, h + 0.146, s * 1.676, 0.357, 0.429, 0.205, pale, 0, 0, -x * 0.186);
    }
  }
}
function camp(m, fx, l, rng) {
  const w = 2.861 + 0.24 * l;
  m.box(0, 0.142, -0.65, w + 0.43, 0.617, 3.45, granite);
  m.box(0, 1.33, -1.03, w, 1.97, 1.62, oak);
  for (const side of sides) {
    m.box(w * 0.463 * side, 1.409, 0.781, 0.216, 2.167, 0.216, walnut);
    m.beam([side * w * 0.46, 1.771, 0.771], [side * w * 0.253, 2.366, 0.771], 0.114, 0.14, oak);
  }
  roof(m, 0, 2.31, -0.6, w, 3.12, 1.19, l > 1 ? teal : oak, cedar);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 6 - j; i++) {
      const x = (i - (5 - j) / 2) * 0.5 - 0.71,
        y = 0.425 + j * 0.447;
      m.cone(x, y, 1.45, 0.24, 0.248, 2.439, walnut, 9, Math.PI / 2);
      m.cone(x, y, 2.681, 0.2, 0.216, 0.054, cedar, 9, Math.PI / 2);
    }
  m.cone(2.12, 0.334, 1.82, 0.572, 0.48, 0.926, oak, 12);
  m.cone(2.12, 0.81, 1.82, 0.447, 0.447, 0.043, cedar, 12);
  m.box(2.184, 0.926, 1.748, 0.462, 0.28, 0.121, metal(0xa0a69e), 0, 0, 0.23);
  m.rod([2.212, 0.833, 1.748], [2.86, 1.736, 1.69], 0.054, oak);
  if (l >= 2) {
    const wheel = new Model();
    wheel.ring(0, 0, 0, 1.03, 0.147, cedar);
    for (let j = 0; j < 12; j++)
      wheel.rod([0, 0, 0], [1.07 * Math.cos(j * 0.524), 1.07 * Math.sin(j * 0.524), 0], 0.073, oak);
    fx.spinners.push({ m: wheel, pivot: [2.077, 1.36, 0.724], speed: -0.8 });
  }
  if (l >= 3) chimney(m, fx, -0.712, 3.629, -1.631, 1.018);
  if (l === 4) lantern(m, fx, 2.74, 1.25, 2.41);
  shrubs(m, -2.41, -0.73, 4, rng);
}
function well(m, fx, l, rng) {
  const r = 1.44 + l * 0.082;
  m.cone(0, 0.033, 0, r + 0.334, r + 0.29, 0.624, limestone, 18);
  m.cone(0, 0.821, 0, r - 0.161, r - 0.161, 0.116, metal(0x1991ae), 24);
  for (let i = 0; i < 18; i++)
    m.group(0, 0, 0, (i * TAU) / 18, () => {
      m.box(0, 0.735, r - 0.106, 0.543, 1.06, 0.333, stone(tone(0xc4b597, 0.81 + rng() * 0.43)));
      m.box(0, 1.346, r - 0.106, 0.573, 0.241, 0.434, pale);
    });
  for (const j of sides) m.box(j * 1.319, 1.966, 0, 0.236, 3.21, 0.254, oak);
  m.cone(0, 2.632, 0, 0.159, 0.159, 3.713, cedar, 9, 0, 0, Math.PI / 2);
  m.rod([0, 2.632, 0.163], [0, 1.18, 0.162], 0.029, cedar);
  m.cone(0, 1.318, 0.162, 0.173, 0.261, 0.45, oak, 8);
  roof(m, 0, 3.398, 0, 3.348, 1.611, 1.31, teal, cedar);
  shrubs(m, -1.194, 1.172, 6, rng);
  barrel(m, 1.523, 0.05, 1.166);
  if (l > 1) {
    for (const j of sides) m.cone(j * 1.88, 1.522, -1.484, 0.53, 0.576, 3.22, limestone, 10);
    m.box(0, 3.13, -1.484, 4.738, 0.486, 1.073, stone(0x9f9686));
  }
  if (l > 2) {
    m.cone(0, 3.39, -2.04, 1.26, 1.26, 3.36, brick(0xab7048), 14);
    spire(m, 0, 5.02, -2.04, 1.439, 1.45, teal);
  }
  if (l === 4) lantern(m, fx, 1.74, 1.52);
}
function mine(m, fx, l, rng) {
  for (let i = 0; i < 17; i++) {
    const x = rng() * 4.98 - 2.49,
      z = -2.38 + 2.33 * rng(),
      h = 1.72 + rng() * 1.492;
    m.orb(x, 0.64, z, 1.46, h, 1.623, stone(tone(0x7b7875, 0.69 + rng() * 0.47)), 0, rng(), rng());
  }
  m.box(0, 1.029, 1.535, 2.519, 2.691, 0.661, 0x201818);
  for (const j of sides) {
    m.box(1.328 * j, 1.242, 1.789, 0.383, 3.013, 0.5, oak);
    m.beam([1.34 * j, 1.591, 2.052], [0.43 * j, 2.544, 2.052], 0.25, 0.183, cedar);
    m.box(0.474 * j, 0.156, 2.875, 0.093, 0.151, 2.893, metal(0x626161));
  }
  m.box(0, 2.667, 1.87, 3.336, 0.423, 0.526, oak);
  for (let j = 0; j < 6; j++) m.box(0, 0.097, 1.645 + j * 0.486, 1.457, 0.103, 0.19, oak);
  m.box(-0.125, 0.71, 2.72, 1.344, 0.791, 1.25, oak);
  for (let i = 0; i < 8; i++)
    m.orb(rng() - 0.626, 1.06 + rng() * 0.31, 2.28 + rng(), 0.263, 0.256, 0.22, metal(0xf9b548), -1);
  lantern(m, fx, 1.957, 1.814, 2);
  if (l > 1) {
    for (const j of sides) m.beam([j * 1.51, 1.16, -0.349], [j * 0.74, 5.73, -0.349], 0.245, 0.34, cedar);
    m.box(0, 5.81, -0.349, 2.419, 0.23, 1.45, oak);
    const drum = new Model();
    drum.ring(0, 0, 0, 0.729, 0.128, walnut);
    for (let j = 0; j < 6; j++)
      drum.rod([0, 0, 0], [0.762 * Math.sin(j * 1.047), 0.762 * Math.cos(j * 1.047), 0], 0.063, brass);
    fx.spinners.push({ m: drum, pivot: [0, 4.795, -0.148], speed: 0.56 });
    if (l >= 3) roof(m, 0, 5.921, -0.35, 2.54, 1.49, 0.861, slate);
    if (l === 4) chimney(m, fx, -1.792, 3.859, -0.884, 1.744);
  }
}

export function banner(color = 0x057b79) {
  const geo = new T.PlaneGeometry(1.71, 0.863, 14, 4);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + 0.856,
      y = pos.getY(i) - 0.432;
    pos.setXYZ(i, x - Math.max(0, x - 1.17) * (1 - Math.abs(y + 0.433) * 2.31) * 0.514, y, 0);
  }
  const mat = new T.MeshLambertMaterial({ color, side: T.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec2 uv0;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n uv0=uv;');
    s.fragmentShader =
      'varying vec2 uv0;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      if(uv0.y<.08 || uv0.y>.92 || abs(uv0.x-.36)+abs(uv0.y-.5)*.55<.135)
        diffuseColor.rgb=vec3(1.,.64,.096);`,
      );
  };
  const flag = new T.Mesh(geo, mat);
  const original = pos.array.slice();
  const update = (t, wind) => {
    for (let i = 0; i < pos.count; i++) {
      const x = original[i * 3],
        y = original[i * 3 + 1];
      pos.setXYZ(
        i,
        x,
        y + 0.085 * x * Math.sin(4 * x - t * 2) - 0.059 * x,
        0.14 * x * Math.sin(5 * x - 3.1 * t + y * 0.61) * wind,
      );
    }
    pos.needsUpdate = true;
  };
  return { flag, update };
}
export function parcel(c, b, mat, realm = 0, founder = realm) {
  const group = new T.Group(),
    m = new Model(),
    rng = random(c.seed);
  const fx = { realm, founder, spinners: [], flags: [], lights: [], smoke: [] };
  const makers = { hall, house: home, farm, bridge, camp, mine, well, market, library, dock, forge, dome };
  makers[b.kind](m, fx, b.level, rng);
  if (realm) {
    // Blend the baked roof colours with the household's livery, preserving
    // the material shader and the different surfaces on the roof.
    const dye = tone(banners[realm].silk).toArray();
    for (let n = 0; n < m.types.length; n++) {
      if (m.types[n] !== 2) continue;
      const weight = b.kind === 'hall' ? 0.93 : 0.69;
      for (let j = 0; j < 3; j++) m.colors[n * 3 + j] = m.colors[n * 3 + j] * (1 - weight) + dye[j] * weight;
    }
  }
  const yaw =
    { hall: -0.49, house: 0.26, farm: -0.045, bridge: 0, dock: Math.atan(slope(c.z)) }[b.kind] ??
    rng() * 0.54 - 0.46;
  const water = b.kind === 'bridge' || b.kind === 'dock';
  group.position.set(water ? river(c.z) : c.x, water ? 0 : c.y, c.z);
  if (b.kind === 'house' && c.key === '-1,0') group.position.x += 0.72;
  group.rotation.y = yaw;
  if (b.kind === 'dock') {
    // On diagonal stretches two river hexes may share a latitude. Moor
    // each wharf on its own bank, leaving the middle of the channel open.
    const side = c.x > river(c.z) + 0.1 ? 1 : -1;
    group.position.x += side * 2.16 * Math.cos(yaw);
    group.position.z -= side * 2.16 * Math.sin(yaw);
    if (side === 1) group.rotation.y += Math.PI;
  }
  group.add(m.mesh(mat));
  const animations = [];
  for (const part of fx.spinners) {
    const item = part.m.mesh(mat, false);
    item.position.fromArray(part.pivot);
    group.add(item);
    animations.push((t, wind) => (item.rotation.z = 0.61 + t * part.speed * wind));
  }
  if (fx.boat) {
    const boat = fx.boat.mesh(mat, false);
    boat.position.set(0.417, 0.01, 1.926);
    boat.rotation.y = -0.137;
    group.add(boat);
    animations.push((t) => {
      boat.position.y = 0.048 + 0.068 * Math.sin(t * 1.874);
      boat.rotation.z = 0.051 * Math.sin(t * 1.528);
      boat.rotation.x = 0.029 * Math.cos(t * 1.732);
    });
  }
  const pennants = [];
  for (const pt of fx.flags) {
    const a = banner(realm ? banners[realm].silk : undefined);
    if (realm || b.kind === 'hall') a.flag.scale.setScalar(1.4);
    pennants.push({ flag: a.flag, top: pt[1] });
    a.flag.position.fromArray(pt);
    group.add(a.flag);
    animations.push(a.update);
  }
  group.updateMatrixWorld();
  const points = (arr) => arr.map((pt) => new T.Vector3(...pt).applyMatrix4(group.matrixWorld));
  return {
    group,
    animations,
    flagTop: points(fx.flags)[0],
    raiseFlag(raised) {
      for (const { flag, top } of pennants) {
        flag.position.y = top - 1.71 * (1 - raised);
        flag.scale.y = 1.4 * Math.min(1, raised * 2.4);
        flag.scale.x = 1.4 * Math.min(1, raised * 1.9);
        flag.visible = raised > 0.015;
      }
    },
    lights: points(fx.lights),
    smoke: points(fx.smoke),
    dispose() {
      group.traverse((child) => {
        child.geometry?.dispose();
        if (child.material && child.material !== mat) child.material.dispose();
      });
      group.removeFromParent();
    },
  };
}

function stall(m, x, z, shade, rng) {
  m.group(x, 0, z, 0, () => {
    for (const side of sides) {
      m.box(side * 1.355, 1.127, -0.54, 0.142, 2.67, 0.142, oak);
      m.box(side * 1.355, 0.988, 0.775, 0.14, 2.34, 0.142, oak);
      m.orb(side * 1.355, 2.567, -0.54, 0.117, 0.19, 0.117, brass, -1);
    }
    m.box(0, 0.433, 0.08, 2.771, 1.163, 1.318, oak);
    m.box(0, 1.055, 0.081, 2.925, 0.17, 1.44, cedar);
    m.box(0, 0.41, 0.754, 2.82, 0.15, 0.071, cedar);
    for (let i = 0; i < 7; i++) {
      const dx = (i - 3) * 0.456,
        c = i % 2 ? 0xffe8b6 : shade;
      m.box(dx, 2.329, 0.04, 0.459, 0.107, 1.954, c, 0.266);
      m.box(dx, 1.948, 0.969, 0.459, 0.304, 0.135, c);
      m.cone(dx, 1.832, 0.972, 0.227, 0.228, 0.108, c, 10, Math.PI / 2);
    }
    for (let i = 0; i < 3; i++) {
      const dx = 0.877 * (i - 1);
      for (const s of sides) m.box(dx, 1.195, s * 0.34 + 0.259, 0.886, 0.176, 0.097, walnut);
      for (let j = 0; j < 9; j++)
        m.orb(
          dx + 0.239 * ((j % 3) - 1),
          1.228 + 0.122 * rng(),
          0.027 + 0.22 * ((j / 3) | 0),
          0.156,
          0.154,
          0.148,
          [0xbd2722, 0xf1af32, 0x8ab339][i],
          -1,
        );
    }
  });
}
function market(m, fx, l, rng) {
  stall(m, -1.39, 0.78, 0xc23728, rng);
  stall(m, 1.46, -0.76, 0x107673, rng);
  for (let i = 0; i < 4; i++) barrel(m, 1.12 + rng() * 1.5, 0, 0.93 + rng() * 0.671, 0.79 + rng() * 0.26);
  lantern(m, fx, -0.08, 2.229);
  if (l > 1) stall(m, -1.32, -1.67, 0xc18a29, rng);
  if (l > 2) {
    for (const j of sides) m.box(j * 2.416, 1.54, -1.01, 0.31, 3.919, 0.315, oak);
    roof(m, 0, 3.21, -1.323, 5.464, 2.076, 1.555, teal, pale);
    if (l === 4) pennant(m, fx, 0, 4.839, -1.323);
  }
}
function library(m, fx, l, rng) {
  const h = 3.83 + l * 0.544;
  m.box(0, 0.17, 0, 5.06, 0.89, 3.742, limestone);
  m.box(0, h * 0.5 + 0.263, 0, 4.745, h, 3.423, pale);
  roof(m, 0, h + 0.27, 0, 4.78, 3.523, 2.062, teal, pale, limestone);
  for (let j = 0; j < 4; j++)
    m.group(0, 0, 0, (j * TAU) / 4, () => {
      const d = (j % 2 ? 4.745 : 3.423) * 0.5,
        a = (j % 2 ? 3.423 : 4.745) * 0.5;
      for (const s of sides) {
        const x = a * 0.651 * s;
        arch(m, x, 1.082, d + 0.077, 0.757, h - 1.336, windowPane, limestone, 0.104);
        m.box(x, h * 0.5 + 0.32, d + 0.141, 0.056, h - 1.423, 0.09, brass);
        for (let i = 0; i < 3; i++) m.box(x, 1.534 + i * 0.717, d + 0.141, 0.718, 0.057, 0.076, brass);
        m.box(s * (a - 0.097), h / 2, d, 0.34, h + 0.86, 0.36, limestone);
        m.cone(s * (a - 0.097), h + 0.723, d, 0.24, 0.011, 0.866, brass, 6);
      }
      m.box(0, h + 0.194, d, 2 * a + 0.421, 0.177, 0.412, limestone);
    });
  doorway(m, 0, 0.612, 1.822, 1.329, 2.021, oak);
  m.ring(0, h - 0.238, 1.84, 0.633, 0.091, brass);
  m.cone(0, h - 0.238, 1.822, 0.54, 0.54, 0.186, windowPane, 18, Math.PI / 2);
  for (let i = 0; i < 4; i++) m.box(0, h - 0.238, 1.94, 0.067, 1.184, 0.119, brass, 0, 0, (i * Math.PI) / 4);
  for (const j of sides) {
    lantern(m, fx, j * 1.41, 2.386);
    shrubs(m, 2.127 * j, 1.978, 4, rng);
    if (l >= 2) m.orb(2.44 * j, 1.34, -1.645, 0.65, 2.31, 0.642, leaf(0x38633b));
  }
  if (l >= 3) belfry(m, fx, -1.42, -0.81, h + 2.14, 2);
}
function sailingBoat() {
  const m = new Model();
  m.orb(0, 0.18, 0, 0.87, 0.525, 1.974, oak, 0);
  m.box(0, 0.474, 0, 1.422, 0.21, 2.56, cedar);
  m.rod([0, 0.52, 0], [0, 4.099, 0], 0.066, walnut, 8, 0.033);
  m.rod([-0.112, 0.97, 0], [1.363, 0.96, 0.14], 0.052, oak);
  m.face(
    [
      [0.071, 1.079, 0.049],
      [1.357, 1.052, 0.149],
      [0.069, 3.872, 0.043],
    ],
    linen(0xffeed3),
  );
  m.face(
    [
      [-0.067, 1.362, 0],
      [-0.931, 1.231, -0.104],
      [-0.061, 3.357, 0.018],
    ],
    linen(0xd8d5ae),
  );
  m.face(
    [
      [0, 4.059, 0],
      [0.795, 3.913, 0.104],
      [0, 3.803, 0],
    ],
    blue,
  );
  return m;
}
function dock(m, fx, l) {
  for (let i = 0; i < 16; i++) m.box(-4.61 + i * 0.345, 0.46, -0.685, 0.321, 0.19, 2.23, i % 2 ? cedar : oak);
  for (let j = 0; j < 4; j++)
    for (const s of sides) m.cone(0.492 - j * 1.546, 0.041, -0.684 + s * 1.028, 0.138, 0.121, 2.292, oak, 8);
  fx.boat = sailingBoat();
  barrel(m, -1.56, 0.568, -0.05, 0.732);
  barrel(m, -0.942, 0.568, -0.233, 0.952);
  lantern(m, fx, -0.261, -1.612, 2.19);
  if (l >= 2) {
    m.box(-2.736, 1.488, -0.893, 1.745, 1.8, 1.773, oak);
    roof(m, -2.736, 2.339, -0.893, 1.817, 1.847, 0.864, teal);
    windowAt(m, -2.736, 1.641, 0, 0.661, 0.751);
  }
  if (l >= 3) {
    m.cone(-0.536, 2.03, -1.306, 0.756, 0.449, 3.056, pale);
    m.cone(-0.536, 3.815, -1.306, 0.51, 0.468, 0.689, glass(0xffb52d));
    spire(m, -0.536, 4.167, -1.306, 0.763, 1.01, clay);
  }
  if (l === 4) pennant(m, fx, -2.836, 3.194, -0.893);
}
function forge(m, fx, l, rng) {
  m.box(0, 1.221, 0, 4.73, 2.996, 3.341, brick(0xb35c37));
  roof(m, 0, 2.721, 0, 4.81, 3.34, 1.34, slate, brick(0xbb643a));
  arch(m, -0.812, 0.16, 1.73, 1.681, 1.933, 0x3a1713, granite, 0.16);
  arch(m, -0.812, 0.17, 1.818, 1.17, 1.14, glass(0xff7523), 0x64341f, 0.062);
  fx.lights.push([-0.812, 0.926, 2.23]);
  for (const s of sides) windowAt(m, 1.212 + s * 0.436, 1.362, 1.692, 0.629, 0.984, granite);
  for (let j = 0; j < Math.min(3, l + 1); j++) {
    const x = -1.44 + j * 1.21,
      z = -0.952,
      h = 6.2 + j * 0.75;
    m.cone(x, h / 2, z, 0.54, 0.396, h, brick(0x9b4e37), 14);
    for (const y of [h - 1.483, h - 0.333]) m.cone(x, y, z, 0.498, 0.464, 0.266, limestone, 14);
    fx.smoke.push([x, h, z]);
  }
  if (l >= 3) {
    m.box(1.82, 2.24, -0.831, 1.341, 4.85, 1.743, brick(0x9b4e37));
    m.box(1.82, 4.674, -0.831, 1.532, 0.333, 2.07, limestone);
    windowAt(m, 1.82, 3.816, 0.081);
  }
  if (l === 4) pennant(m, fx, 1.82, 4.71, -0.831);
  for (let j = 0; j < 9; j++)
    m.orb(0.518 + rng() * 2, 0.31, 2.356 + rng() * 0.483, 0.341, 0.36, 0.332, metal(0x616772), -1);
}
function dome(m, fx) {
  for (let i = 0; i < 4; i++) m.cone(0, i * 0.196, 0, 3.558 - i * 0.18, 3.501 - i * 0.18, 0.448, pale, 24);
  m.cone(0, 2.618, 0, 2.375, 2.316, 4.055, limestone, 24);
  for (let i = 0; i < 14; i++)
    m.group(0, 0, 0, (i * TAU) / 14, () => {
      m.cone(0, 2.58, 2.623, 0.176, 0.162, 3.694, pale, 9);
      m.cone(0, 4.231, 2.623, 0.26, 0.24, 0.354, brass, 10);
      m.cone(0, 0.891, 2.623, 0.293, 0.251, 0.413, limestone, 10);
      arch(m, 0.478, 1.64, 2.226, 0.476, 1.868, windowPane, brass, 0.081);
    });
  m.cone(0, 4.558, 0, 2.997, 2.931, 0.425, pale, 32);
  m.cone(0, 4.836, 0, 2.713, 2.688, 0.146, brass, 32);
  m.orb(0, 4.983, 0, 2.563, 2.578, 2.563, teal, 1);
  for (let j = 0; j < 12; j++)
    m.group(0, 4.941, 0, (j * Math.PI) / 6, () => {
      for (let i = 0; i < 9; i++) {
        const pt = (k) => [0, Math.sin((k * Math.PI) / 18) * 2.576, Math.cos((k * Math.PI) / 18) * 2.591];
        m.rod(pt(i), pt(i + 1), 0.055, brass);
      }
    });
  m.rod([0.31, 5.794, 0.163], [3.571, 8.172, 1.464], 0.373, brass, 14, 0.648);
  m.rod([3.573, 8.174, 1.465], [3.676, 8.257, 1.513], 0.564, windowPane, 16);
  for (let j = 0; j < 6; j++) lantern(m, fx, 3.179 * Math.cos(j * 1.047), 3.179 * Math.sin(j * 1.047), 2.467);
}
