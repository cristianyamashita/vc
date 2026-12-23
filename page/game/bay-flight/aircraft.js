import * as T from 'three';
import { airfoils } from './wings.js';

export function canvasTexture(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'), w, h);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
function polygon(ctx, color, ...pts) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
}
const ink = '#102541',
  aqua = '#20dfcd',
  gold = '#ffad36';
function crest(c, x, y, k) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.fillStyle = gold;
  c.beginPath();
  c.arc(0, -12, 24, 0, Math.PI * 2);
  c.fill();
  polygon(c, 'white', [-67, 22], [-6, -17], [2, -9], [33, -26], [67, 21], [33, -10], [1, 14], [-9, 4]);
  polygon(c, aqua, [-42, 27], [1, 18], [24, 3], [61, 27], [26, 15], [1, 31]);
  c.restore();
}
function paint(a, reverse, shape) {
  const tone = '#' + a.color.toString(16).padStart(6, '0'),
    small = a.type === 'piston',
    biz = a.type === 'business';
  return canvasTexture(4096, 1024, (c, w, h) => {
    c.fillStyle = '#fafbff';
    c.fillRect(0, 0, w, h);
    c.scale(w / 2000, h / 500);
    const curve = (y, col, x) => {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(0, y + 14);
      c.bezierCurveTo(950, y, 1220, y + x, 1800, -45);
      c.lineTo(2000, -50);
      c.lineTo(2000, 500);
      c.lineTo(0, 500);
      c.fill();
    };
    curve(291, tone, 90);
    curve(297, aqua, 109);
    curve(311, ink, 137);
    curve(413, '#0c1b32', 55);
    const seam = (2000 * shape.seam * a.radius) / a.length;
    c.fillStyle = 'rgba(43,60,72,.55)';
    c.fillRect(seam, 0, 1.15, 500);
    const front = (2000 * shape.end * a.radius) / a.length;
    const entry = Math.max(biz ? 288 : 254, Math.round(front) + 51);
    const doors = small ? [] : biz ? [entry] : [entry, 1000, 1550];
    if (!small) {
      // Access covers and static ports on the forward fuselage.
      c.strokeStyle = '#89969e';
      c.lineWidth = 0.85;
      c.beginPath();
      c.roundRect(front * 0.66, 263, 15, 13, 3);
      c.stroke();
      c.fillStyle = '#617584';
      for (const y of [259, 267]) c.fillRect(front * 0.87, y, 4, 2);
      c.fillStyle = '#e2b261';
      c.fillRect(front * 0.87 - 3, 272, 10, 1.5);
    }
    for (let x = front + 12; x < 1950; x += 42) {
      if (doors.some((d) => Math.abs(d - x) < 25)) continue;
      c.fillStyle = 'rgba(55,78,95,.125)';
      c.fillRect(x, 5, 0.75, 495);
    }
    const label = (txt, x, y, font, col = ink) => {
      c.save();
      c.translate(x, y);
      if (reverse) c.scale(-1, 1);
      c.fillStyle = col;
      c.font = font;
      c.textAlign = 'center';
      c.fillText(txt, 0, 0);
      c.restore();
    };
    label(
      'P A C I F I C A',
      a.engines === 4 ? 980 : small ? 880 : 600,
      small ? 148 : 184,
      'italic 800 60px Arial',
    );
    label('N 2 7 4 P F', 1340, 197, 'bold 20px Arial');
    const window = (x, y, w, h) => {
      c.beginPath();
      c.roundRect(x - w / 2, y - h / 2, w, h, w * 0.34);
      c.fillStyle = '#102536';
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = '#879499';
      c.stroke();
      c.fillStyle = '#53768c';
      c.fillRect(x - w * 0.34, y - h * 0.35, w * 0.68, h * 0.24);
    };
    for (const x of doors) {
      c.beginPath();
      c.roundRect(x - 22, 199, 44, 149, 10);
      c.lineWidth = 4;
      c.strokeStyle = '#d4d8da';
      c.stroke();
      c.strokeStyle = '#73818c';
      c.lineWidth = 2;
      c.stroke();
      c.fillStyle = '#d6632e';
      c.fillRect(x - 6, 209, 12, 3);
      c.fillStyle = '#52667a';
      c.fillRect(x - 7, 276, 14, 3);
      c.fillRect(x + 5, 273, 2, 6);
      c.fillStyle = '#eaeef2';
      c.fillRect(x - 10, 333, 20, 2);
      window(x, 241, 12, 16);
    }
    const n = small ? 2 : biz ? 8 : Math.round(a.length * 0.95);
    for (let i = 0; i < n; i++) {
      const x =
        (small ? 760 : biz ? entry + 99 : entry + 52) + (i * (small ? 540 : biz ? 820 : 1500 - entry)) / n;
      if (!doors.some((d) => Math.abs(d - x) < 36))
        window(x, 239, small ? 205 : biz ? 45 : 16, small ? 106 : biz ? 44 : 25);
      if (a.name.includes('380') || (a.engines === 4 && i < 11)) window(x, 136, 12, 18);
    }
  });
}
function finTexture(a) {
  return canvasTexture(512, 512, (c) => {
    c.fillStyle = ink;
    c.fillRect(0, 0, 512, 512);
    polygon(
      c,
      '#' + a.color.toString(16).padStart(6, '0'),
      [0, 505],
      [200, 440],
      [512, 95],
      [512, 512],
      [0, 512],
    );
    polygon(c, aqua, [0, 504], [215, 447], [512, 130], [512, 176], [227, 461]);
    polygon(c, gold, [0, 0], [512, 0], [512, 21], [0, 21]);
    c.fillStyle = '#ffffff41';
    c.fillRect(394, 0, 2, 451);
    crest(c, 239, 245, 1.81);
  });
}
function surface(parent, mat, vertices, uv, indices) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const mesh = new T.Mesh(g, mat);
  parent.add(mesh);
  return mesh;
}
// Cross sections in fuselage radii, measured aft from the radome. The two
// flight deck rows sweep backwards around the nose, following the window posts.
function forebody(a) {
  const upper = a.name === 'Boeing 747-400',
    double = a.name === 'Airbus A380-800',
    airbus = a.name === 'Airbus A320neo',
    classic = a.name === 'Boeing 737-800',
    piston = a.type === 'piston',
    modern = a.name === 'Boeing 787-9' || a.type === 'regional';
  // Scale along Z, tip and sill elevations, glass height, rake, aft and forward
  // extents of glazing, radome width and additional upper-deck height.
  const profiles = {
    'Airbus A320neo': [1, -0.267, 0.218, 0.329, 0.343, 1.91, 0.82, 0.587, 0],
    'Boeing 737-800': [1.12, -0.29, 0.175, 0.37, 0.32, 2.055, 0.995, 0.56, 0],
    'Boeing 747-400': [1, -0.148, 0.682, 0.24, 0.24, 2.055, 1.08, 0.71, 0.45],
    'Airbus A380-800': [0.895, -0.18, 0.31, 0.24, 0.24, 2.055, 0.91, 0.575, 0.42],
    'Boeing 787-9': [1.09, -0.32, 0.218, 0.29, 0.54, 2.05, 0.85, 0.575, 0],
    'Citation CJ4': [1.06, -0.29, 0.18, 0.49, 0.46, 2.055, 0.95, 0.54, 0],
    'King Air 350': [1.25, -0.215, 0.21, 0.52, 0.385, 2.055, 0.96, 0.61, 0],
    'Cirrus SR22': [1.06, -0.13, 0.135, 0.61, 0.675, 2.54, 1.16, 0.763, 0],
    regional: [1.09, -0.32, 0.218, 0.37, 0.54, 2.05, 0.85, 0.575, 0],
    business: [1.22, -0.32, 0.175, 0.5, 0.54, 2.055, 0.91, 0.575, 0],
    turboprop: [1, -0.32, 0.218, 0.37, 0.395, 2.055, 0.91, 0.575, 0],
    piston: [1.14, -0.13, 0.135, 0.67, 0.56, 2.54, 1.21, 0.763, 0],
  };
  const [stretch, tip, sill, height, rake, end, front, lip, rise] =
    profiles[a.name] || profiles[a.type] || profiles['Airbus A320neo'];
  const seam = piston ? 0.57 : front * 0.68;
  const ring = (z, width, top, bottom, angles, hump = 0) =>
    angles.map((angle) => {
      const t = (angle * Math.PI) / 180,
        c = Math.cos(t);
      return [
        width * Math.sin(t),
        (top + bottom) / 2 + ((top - bottom) / 2) * c + hump * Math.max(0, c) ** 2,
        z,
      ];
    });
  const nose = [0, 32, 55, 74, 94, 123, 152, 180],
    round = [0, 23, 37, upper ? 44 : 51, upper ? 69 : 77, 114, 148, 180];
  const shoulder = sill + height;
  const rows = [
    nose.map(() => [0, tip, 0]),
    ring(
      seam * (piston ? 0.11 : 0.21),
      lip * 0.54,
      tip + (sill - tip) * (piston ? 0.545 : 0.38),
      tip - (piston ? 0.285 : 0.245),
      nose,
    ),
    ring(
      seam * (piston ? 0.36 : 0.54),
      lip * 0.813,
      tip + (sill - tip) * (piston ? 0.758 : 0.635),
      tip - (piston ? 0.45 : upper ? 0.443 : 0.396),
      nose,
    ),
    ring(
      seam,
      lip,
      sill - (piston ? 0.05 : upper ? 0.13 : airbus ? 0.064 : 0.092),
      piston ? -0.745 : upper ? -0.794 : -0.813,
      nose,
    ),
    [
      [0, sill, front],
      [upper ? 0.35 : piston ? 0.597 : 0.474, sill - (classic ? 0.081 : 0.065), front + 0.238],
      [upper ? 0.546 : piston ? 0.85 : 0.703, sill - (airbus ? 0.05 : 0), piston ? 1.93 : 1.566],
      [upper ? 0.674 : piston ? 0.932 : 0.867, sill + (airbus ? 0.026 : 0.015), end],
      [piston ? 0.99 : 0.953, upper ? 0.185 : -0.056, end + 0.09],
      [0.839, -0.52, 1.837],
      [0.52, -0.828, 1.53],
      [0, -0.958, 1.344],
    ],
    [
      [0, shoulder, front + rake],
      [upper ? 0.315 : piston ? 0.49 : 0.414, shoulder - (classic ? 0.064 : 0.028), front + rake + 0.159],
      [
        upper ? 0.483 : piston ? 0.646 : 0.602,
        shoulder - 0.049,
        piston ? 2.12 : modern || classic ? 1.784 : 1.654,
      ],
      [
        upper ? 0.619 : piston ? 0.756 : 0.748,
        shoulder - (airbus ? 0.065 : modern ? 0.099 : 0.083),
        end + (airbus ? 0.04 : modern ? -0.062 : -0.045),
      ],
      [piston ? 0.989 : 0.978, upper ? 0.335 : 0.119, end + 0.45],
      [0.871, -0.473, 2.31],
      [0.535, -0.842, 2.01],
      [0, -0.993, 1.91],
    ],
    ring(piston ? 3.45 : 2.865, 0.997, 0.99, -1, round, rise * 0.956),
    ring(piston ? 3.95 : 3.46, 1, 1, -1, round, rise),
  ];
  if (upper || double || airbus) {
    for (let j = 0; j < 4; j++) rows[6][j][2] -= (1 - j / 4) * (upper ? 0.63 : double ? 0.905 : 0.53);
  }
  if (piston) {
    for (const j of [5, 6, 7]) {
      rows[4][j][2] += 0.21;
      rows[5][j][2] += 0.32;
    }
  }
  for (const row of rows) for (const p of row) p[2] *= stretch;
  return {
    airbus,
    cirrus: a.name.includes('Cirrus'),
    rows,
    round,
    rise,
    seam: seam * stretch,
    end: end * stretch,
    modern,
    piston,
    upper,
  };
}

// The cockpit view sits just aft of the sloping glass, on the captain's side.
export function eyePoint(a) {
  const { rows } = forebody(a);
  const sill = rows[4][0],
    brow = rows[5][0];
  return new T.Vector3(
    -Math.min(a.radius * 0.32, 0.62),
    (sill[1] + brow[1]) * 0.5 * a.radius,
    -0.5 * a.length + brow[2] * a.radius + 0.34,
  );
}

// Separate UVs for the windshield keep frame widths and seals crisp on the
// tightly curved nose. All panes share the actual skin vertices at their edges.
function windscreen(shape) {
  return canvasTexture(1536, 512, (c) => {
    c.fillStyle = '#fafbff';
    c.fillRect(0, 0, 1536, 512);
    for (let i = 0; i < 3; i++) {
      const x = 512 * i;
      c.beginPath();
      if (i === 2 && shape.airbus) {
        c.moveTo(x + 26, 49);
        c.quadraticCurveTo(x + 26, 24, x + 49, 24);
        c.lineTo(x + 318, 24);
        c.lineTo(x + 485, 195);
        c.lineTo(x + 485, 460);
        c.quadraticCurveTo(x + 485, 488, x + 453, 488);
        c.lineTo(x + 26, 488);
        c.closePath();
      } else {
        const inset = i === 0 && shape.cirrus ? -80 : 27;
        c.roundRect(x + inset, 24, 485 - inset, 464, shape.modern || shape.piston ? 55 : 28);
      }
      c.lineWidth = 32;
      c.strokeStyle = '#8998a6';
      c.stroke();
      c.lineWidth = 19;
      c.strokeStyle = '#202934';
      c.stroke();
      const glass = c.createLinearGradient(x, 0, x + 85, 512);
      glass.addColorStop(0, '#0b1520');
      glass.addColorStop(0.18, '#102432');
      glass.addColorStop(0.19, '#24475e');
      glass.addColorStop(0.72, '#35647e');
      glass.addColorStop(1, '#0e1927');
      c.fillStyle = glass;
      c.fill();
      c.save();
      c.clip();
      polygon(c, '#a1e5ff18', [x + 120, 0], [x + 280, 0], [x + 85, 512], [x, 512]);
      polygon(c, '#b7daff0e', [x + 312, 0], [x + 346, 0], [x + 150, 512], [x + 116, 512]);
      c.fillStyle = '#102334';
      c.beginPath();
      c.moveTo(x, 480);
      c.quadraticCurveTo(x + 255, 385, x + 512, 456);
      c.lineTo(x + 512, 512);
      c.lineTo(x, 512);
      c.fill();
      c.restore();
    }
    if (!shape.piston) {
      polygon(c, '#0b141b', [42, 465], [56, 447], [330, 383], [335, 393], [84, 466]);
      polygon(c, '#111b25', [123, 386], [436, 400], [435, 410], [122, 396]);
    }
  });
}

// Interpolate station curves without producing hard facets at the tip or brow.
function loft(points, t, mirror = false, straight = false) {
  const i = Math.min(points.length - 2, Math.floor(t)),
    f = t - i;
  const a = points[i],
    b = points[i + 1],
    prev = points[i - 1],
    next = points[i + 2];
  return a.map((x, k) => {
    const m = prev ? (b[k] - prev[k]) * 0.5 : mirror ? (k === 0 ? b[k] : 0) : k === 2 ? 0 : b[k] - x;
    const n = next ? (next[k] - x) * 0.5 : mirror ? (k === 0 ? -x : 0) : k === 2 ? b[k] - x : 0;
    const smooth = x + (b[k] - x) * f * f * (3 - 2 * f) + f * (1 - f) * ((1 - f) * m - f * n);
    return straight ? T.MathUtils.lerp(smooth, x + (b[k] - x) * f, 0.9) : smooth;
  });
}

function body(parent, a, material) {
  const shape = forebody(a);
  const { rows, round, rise } = shape;
  const R = a.radius,
    L = a.length;
  const tail = [
    [0.32, 1, 0],
    [0.38, 1, 0],
    [0.51, 1, 0],
    [0.67, 1, 0],
    [0.73, 0.986, 0.014],
    [0.79, 0.91, 0.073],
    [0.85, 0.79, 0.15],
    [0.92, 0.59, 0.275],
    [0.965, 0.375, 0.38],
    [0.99, 0.196, 0.45],
    [1, 0.098, 0.47],
  ];
  const steps = 6,
    width = steps * (round.length - 1) + 1;
  const glass = material(windscreen(shape), true);
  let grid = [];
  for (let j = 0; j < width; j++) {
    const across = j / steps;
    const profile = rows.map((row, i) => loft(row, across, true, (i === 4 || i === 5) && across <= 3));
    const angle = T.MathUtils.degToRad(
      T.MathUtils.lerp(round[Math.floor(across)], round[Math.ceil(across)], across % 1),
    );
    // Use the exact analytic circle at the joint with the straight barrel.
    const c = Math.cos(angle);
    profile[7] = [Math.sin(angle), c + rise * Math.max(0, c) ** 2, profile[7][2]];
    const column = [];
    for (let i = 0; i <= 7 * steps; i++) {
      const [x, y, z] = loft(profile, i / steps, false, i >= 4 * steps && i <= 5 * steps && across <= 3);
      column.push([x, y, (z * R) / L, 1 - angle / Math.PI]);
    }
    for (const [u, r, offset] of tail) {
      if (u <= column.at(-1)[2]) continue;
      const h = shape.upper && u >= 0.38 ? 0 : rise;
      column.push([r * Math.sin(angle), offset + r * (c + h * Math.max(0, c) ** 2), u, 1 - angle / Math.PI]);
    }
    grid.push(column);
  }
  // Fair the transitions from the planar glazing into the round hull.
  for (let pass = 0; pass < (shape.piston ? 2 : 4); pass++) {
    grid = grid.map((column, j) =>
      column.map((p, i) => {
        if (i <= steps * 2 || i >= steps * 7 || (j <= 3 * steps && i >= 4 * steps && i <= 5 * steps))
          return p;
        const u = grid[j - 1]?.[i] || p,
          v = grid[j + 1]?.[i] || p;
        return p.map((x, k) =>
          k === 3 || (k === 0 && (j === 0 || j === width - 1))
            ? x
            : 0.32 * x + 0.17 * (u[k] + v[k] + column[i - 1][k] + column[i + 1][k]),
        );
      }),
    );
  }
  for (const sign of [-1, 1]) {
    const v = [],
      uv = [],
      panes = [],
      skin = [],
      glazing = [];
    for (let i = 0; i < grid[0].length; i++) {
      for (let j = 0; j < width; j++) {
        const [x, y, u, t] = grid[j][i];
        v.push(sign * R * x, y * R, (u - 0.5) * L);
        // Keep the paint stripes level as the fuselage narrows at the nose.
        const height = rise && y > 0 ? (Math.sqrt(1 + 4 * rise * y) - 1) / (2 * rise) : y;
        uv.push(u, i >= 7 * steps ? t : 1 - Math.acos(T.MathUtils.clamp(height, -1, 1)) / Math.PI);
        panes.push(j / (steps * 3), i / steps - 4);
        if (!i || !j) continue;
        const k = i * width + j;
        const face = [k - width - 1, k - 1, k];
        if (i > 1) face.push(k - width - 1, k, k - width);
        const index = i > 4 * steps && i <= 5 * steps && j <= 3 * steps ? glazing : skin;
        index.push(...(sign === 1 ? face : face.reverse()));
      }
    }
    // Compute normals across the join before splitting the indices. The two
    // materials never draw the same triangle, even at long viewing distances.
    const shell = surface(parent, material(paint(a, sign > 0, shape)), v, uv, skin.concat(glazing));
    shell.name = 'fuselage';
    const hull = shell.geometry;
    const normals = hull.attributes.normal;
    for (let k = 0; k < normals.count; k++) {
      if (k < width) normals.setXYZ(k, 0, 0, -1);
      else if (k % width === 0 || k % width === width - 1) normals.setX(k, 0);
    }
    hull.setIndex(skin);
    const windows = new T.BufferGeometry();
    windows.setAttribute('position', hull.attributes.position);
    windows.setAttribute('normal', normals);
    windows.setAttribute('uv', new T.Float32BufferAttribute(panes, 2));
    windows.setIndex(glazing);
    const windshield = new T.Mesh(windows, glass);
    windshield.name = 'windshield';
    parent.add(windshield);
  }
}
function wingTexture(side, tip) {
  return canvasTexture(1024, 512, (c, w, h) => {
    c.fillStyle = tip ? ink : '#d5dce1';
    c.fillRect(0, 0, w, h);
    c.fillStyle = tip ? aqua : '#a7b4c0';
    c.fillRect(0, 0, w, 60);
    c.fillStyle = '#e9eff3';
    c.fillRect(0, h - 24, w, 20);
    c.strokeStyle = '#596979';
    c.lineWidth = 2;
    for (const y of [27, 77, 337, 392, 473]) c.strokeRect(0, y, w, 1);
    for (let i = 0; i < w; i += 127) c.strokeRect(i, 337, 127, 138);
    c.strokeStyle = '#838e96';
    c.strokeRect(98, 115, 525, 170);
    c.fillStyle = '#283949';
    c.font = 'bold 27px Arial';
    if (!tip) {
      c.save();
      c.translate(220, 248);
      c.scale(side, 1);
      c.fillText('NO STEP', 0, 0);
      c.restore();
    }
  });
}
// One rotating inset disc per nacelle. The twisted blade pattern stays
// continuous in motion and filters down through mipmaps in the chase camera.
function fanFace() {
  return canvasTexture(512, 512, (c) => {
    c.translate(256, 256);
    c.fillStyle = '#080d14';
    c.fillRect(-256, -256, 512, 512);
    for (let i = 0; i < 20; i++) {
      c.rotate(Math.PI / 10);
      const blade = c.createLinearGradient(-28, 0, 45, 0);
      blade.addColorStop(0, '#111723');
      blade.addColorStop(0.8, '#44505d');
      blade.addColorStop(1, '#83909d');
      c.fillStyle = blade;
      c.beginPath();
      c.moveTo(-3, -37);
      c.quadraticCurveTo(-27, -137, -2, -267);
      c.lineTo(58, -264);
      c.quadraticCurveTo(4, -158, 7, -34);
      c.fill();
    }
    const shade = c.createRadialGradient(0, 0, 40, 0, 0, 256);
    shade.addColorStop(0, '#040914ac');
    shade.addColorStop(0.6, '#00051000');
    shade.addColorStop(1, '#020812c5');
    c.fillStyle = shade;
    c.fillRect(-256, -256, 512, 512);
    c.fillStyle = '#172331';
    c.beginPath();
    c.arc(0, 0, 49, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = 6;
    c.strokeStyle = '#edf2ef';
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(9, -10, 17, 19, -8, 18);
    c.bezierCurveTo(-42, 17, -37, -40, 9, -43);
    c.stroke();
  });
}

export function aircraft(a, env) {
  const group = new T.Group(),
    gear = new T.Group(),
    rotors = [],
    beacons = [],
    surfaces = [];
  group.add(gear);
  const L = a.length,
    R = a.radius,
    B = a.span / 2,
    biz = a.type === 'business',
    piston = a.type === 'piston',
    high = a.name.includes('172') || a.name.startsWith('ATR');
  const material = (map, glass = false) => {
    const m = new T.MeshPhongMaterial({ map, side: T.DoubleSide, shininess: 42, specular: 0x6b7884 });
    if (glass) m.defines = { WINDSHIELD: 1 };
    // Fresnel clear coat. Sample the same sky tint used by the weather system.
    m.onBeforeCompile = (shader) => {
      shader.uniforms.skyTint = env.horizon;
      shader.fragmentShader =
        'uniform vec3 skyTint;\n' +
        shader.fragmentShader
          .replace(
            '#include <lights_phong_fragment>',
            `
          #include <lights_phong_fragment>
          #ifdef WINDSHIELD
            // Only the dark panes reflect like glass. The white posts use the
            // same finish as the adjacent fuselage right up to the joint.
            float pane = 1.0-smoothstep(.18,.65,diffuseColor.r);
            material.specularShininess = mix(shininess,94.,pane);
            material.specularColor = mix(specular, vec3(.033,.065,.1),pane);
          #endif
        `,
          )
          .replace(
            '#include <opaque_fragment>',
            `
       vec3 V=normalize(vViewPosition);
       vec3 R=inverseTransformDirection(reflect(-V,normal),viewMatrix);
       float fresnel=pow(1.-abs(dot(normal,V)),3.);
       vec3 reflected=mix(skyTint*vec3(.08,.17,.23),skyTint,smoothstep(-.18,.2,R.y));
       reflected=mix(reflected,skyTint*vec3(.14,.44,.82),max(R.y,0.));
       outgoingLight=mix(outgoingLight,reflected,.05+fresnel*.48);
       #include <opaque_fragment>
     `,
          );
    };
    return m;
  };
  const mats = new Map();
  function part(geo, col, x, y, z, p = group) {
    if (!mats.has(col))
      mats.set(col, new T.MeshPhongMaterial({ color: col, specular: 0x67798c, shininess: 52 }));
    const m = new T.Mesh(geo, mats.get(col));
    m.position.set(x, y, z);
    p.add(m);
    return m;
  }
  const box = (x, y, z, w, h, d, color, p) => part(new T.BoxGeometry(w, h, d), color, x, y, z, p);
  function barrel(x, y, z, front, rear, len, col, p) {
    const b = part(new T.CylinderGeometry(rear, front, len, 32), col, x, y, z, p);
    b.rotation.x = Math.PI / 2;
    return b;
  }
  function light(x, y, z, color, size, kind) {
    const m = new T.Sprite(
      new T.SpriteMaterial({ map: glow, color, blending: T.AdditiveBlending, depthWrite: false }),
    );
    m.position.set(x, y, z);
    m.scale.setScalar(size);
    group.add(m);
    beacons.push({ m, kind });
  }
  const glow = canvasTexture(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 1, 32, 32, 32);
    g.addColorStop(0, 'white');
    g.addColorStop(0.17, '#ffffffed');
    g.addColorStop(0.38, '#ffffff61');
    g.addColorStop(1, '#fff0');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  body(group, a, material);
  barrel(0, 0.47 * R, 0.499 * L, 0.103 * R, 0.082 * R, 0.008 * L, 0x4a5259);
  const sweep = piston ? 0.028 : a.prop ? 0.06 : biz ? 0.225 : 0.246;
  const root = high ? R * 0.79 : -R * 0.6;
  const wings = airfoils(group, a, { surface, canvasTexture });
  const { foil } = wings;
  for (let side of [-1, 1]) {
    const flex = B * (a.prop ? 0.045 : 0.105);
    const tip = L * (-0.115 + sweep);
    const chord = piston ? 0.165 : 0.064;
    foil(
      side,
      [
        [0.12 * R, root, -0.121 * L, L * (piston ? 0.23 : 0.276), R * 0.48],
        [0.31 * B, root + 0.23 * flex, (-0.115 + sweep * 0.31) * L, L * (piston ? 0.21 : 0.168), R * 0.3],
        [0.72 * B, root + 0.61 * flex, (-0.115 + sweep * 0.72) * L, L * (piston ? 0.185 : 0.099), R * 0.16],
        [B, root + flex, tip, L * chord, R * 0.062],
      ],
      material(wingTexture(side, false)),
      true,
    );
    if (!a.prop && !a.name.includes('787')) {
      foil(
        side,
        [
          [B * 0.998, root + flex, tip, L * chord, R * 0.06],
          [1.015 * B, root + flex + 0.029 * B, tip + 0.017 * L, 0.051 * L, 0.033 * R],
          [1.045 * B, root + flex + 0.139 * B, tip + 0.065 * L, 0.024 * L, 0.024 * R],
        ],
        material(wingTexture(side, true)),
      );
    }
    const tail = biz || a.type === 'turboprop' ? R + (piston ? 0.2 : 0.255) * L : R * 0.46;
    foil(
      side,
      [
        [0, tail, L * 0.316, L * 0.147, R * 0.24],
        [B * 0.41, tail + 0.039 * B, L * 0.446, L * 0.05, R * 0.085],
      ],
      material(wingTexture(side, false)),
    );
    const fin = [
      [side * R * 0.11, R * 0.33, 0.218 * L],
      [side * 0.03 * R, R + (piston ? 0.2 : 0.255) * L, L * 0.416],
      [side * 0.03 * R, R + (piston ? 0.2 : 0.255) * L, L * 0.492],
      [side * R * 0.11, R * 0.33, L * 0.478],
    ];
    surface(group, material(finTexture(a)), fin.flat(), [0, 0, 0, 1, 1, 1, 1, 0], [0, 1, 2, 0, 2, 3]);
    if (side === 1) {
      const back = fin.concat(fin.map(([x, y, z]) => [-x, y, z]));
      surface(
        group,
        material(null),
        back.flat(),
        Array(16).fill(0),
        [0, 4, 5, 0, 5, 1, 2, 6, 7, 2, 7, 3, 1, 5, 6, 1, 6, 2],
      ).material.color.set(ink);
    }
    for (const t of [0.34, 0.53, 0.71]) {
      const z = L * (-0.12 + sweep * t + (piston ? 0.2 : 0.226 - 0.16 * t));
      if (!piston)
        barrel(
          side * t * B,
          root + t * flex * 0.79 - 0.062 * R,
          z,
          0.077 * R,
          0.018 * R,
          L * 0.072,
          0x9eafbf,
        );
    }
    if (a.prop) {
      const flap = box(
        side * B * 0.396,
        root + flex * 0.32,
        L * (piston ? 0.1 : 0.1 + sweep * 0.396 - 0.16 * 0.396),
        B * 0.46,
        R * 0.064,
        L * 0.033,
        0x9cabb6,
      );
      flap.rotation.y = -side * (piston ? 0.04 : Math.atan(((sweep - 0.16) * L) / B));
      surfaces.push(flap);
    }
    light(side * B, root + flex, tip + L * chord, side < 0 ? 0xff2418 : 0x00ff9a, R * 1.6, 'nav');
    light(side * B, root + flex + 0.03 * R, tip, 0xffffff, R * 2.3, 'pulse');
    light(side * R * 1.27, root, -0.107 * L, 0xfff5d7, R * 2, 'beam');
    const gx = side * R * 1.62;
    box(gx, -R * 1.36, L * 0.055, R * 0.12, R * 1.24, R * 0.12, 0x9da6af, gear);
    for (const i of a.type === 'wide' ? [-1, 0, 1] : [0])
      for (const f of [-1, 1]) {
        part(
          new T.CylinderGeometry(R * 0.255, R * 0.255, R * 0.163, 18),
          0x19202a,
          gx + f * 0.12 * R,
          -a.gearY + 0.255 * R,
          L * 0.055 + i * 0.52 * R,
          gear,
        ).rotation.z = Math.PI / 2;
      }
  }
  if (piston) {
    // The propeller mounts directly on the cowl, with paired cooling inlets.
    const z = -0.5 * L,
      y = -0.13 * R;
    for (const side of [-1, 1]) {
      const intake = part(
        new T.SphereGeometry(0.17 * R, 24, 12),
        0x13202c,
        0.377 * R * side,
        y,
        z + 0.06 * R,
      );
      intake.scale.set(1, 0.534, 0.244);
      intake.rotation.y = -side * 0.375;
    }
    barrel(0, y, z - 0.044 * R, 0.166 * R, 0.18 * R, 0.14 * R, 0x434c54);
    barrel(0, y, z - 0.133 * R, 0.19 * R, 0.182 * R, 0.064 * R, a.color);
    const spinner = part(new T.SphereGeometry(0.18 * R, 24, 16), 0xe0e6ef, 0, y, z - 0.178 * R);
    spinner.scale.z = 1.42;
    const rotor = new T.Group();
    rotor.position.set(0, y, z - 0.146 * R);
    group.add(rotor);
    rotors.push(rotor);
    const n = high ? 2 : 3;
    const propeller = new T.SphereGeometry(1, 12, 16);
    const colors = [];
    const bladeColor = new T.Color();
    for (let k = 0; k < propeller.attributes.position.count; k++) {
      bladeColor.setHex(propeller.attributes.position.getY(k) > 0.9 ? 0xf4c252 : 0x30383f);
      colors.push(bladeColor.r, bladeColor.g, bladeColor.b);
    }
    propeller.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    for (let j = 0; j < n; j++) {
      const blade = new T.Group();
      blade.rotation.z = (j * 2 * Math.PI) / n;
      rotor.add(blade);
      const prop = part(propeller, 0xffffff, 0, 0.765 * R, 0, blade);
      prop.material.vertexColors = true;
      prop.scale.set(0.074 * R, 0.755 * R, 0.023 * R);
      prop.rotation.y = 0.4;
    }
  }
  const fan = a.prop ? null : new T.MeshPhongMaterial({ map: fanFace(), side: T.DoubleSide, shininess: 6 });
  for (let i = 0; !piston && i < a.engines; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const off = i > 1 ? 0.61 : 0.337;
    const x = side * (biz ? 1.47 * R : B * off),
      y = biz ? 0.38 * R : high ? root - 0.46 * R : root + off * B * 0.08 - 0.76 * R;
    const z = biz ? 0.253 * L : L * (-0.11 + sweep * off) - 0.59 * R;
    const r = R * (a.prop ? 0.365 : biz ? 0.482 : 0.632);
    box(x, y + r * 0.58, z + r * 0.58, r * 0.34, r * 1.14, r * 2.2, 0xadbcc7);
    barrel(x, y, z + 0.15 * r, r, r * 0.85, r * 2.15, a.color);
    barrel(x, y, z + r * 1.38, r * 0.79, r * 0.58, r * 0.66, 0x586372);
    barrel(x, y, z + r * 1.73, r * 0.52, r * 0.52, r * 0.02, 0x111a24);
    barrel(x, y, z + r * 1.82, r * 0.285, r * 0.13, r * 0.31, 0x939da2);
    const rotor = new T.Group();
    group.add(rotor);
    // Pairs are built from the fuselage out. The quadrant numbers run
    // from the left wing tip to the right tip.
    rotors[a.engines === 4 ? [1, 2, 0, 3][i] : i] = rotor;
    if (fan) {
      const lip = [
        [0.828, -0.928],
        [0.834, -1.175],
        [0.85, -1.247],
        [0.879, -1.281],
        [0.923, -1.29],
        [0.958, -1.273],
        [0.984, -1.235],
        [1, -1.124],
        [1, -0.925],
      ];
      const points = lip.map(([radius, depth]) => new T.Vector2(radius * r, depth * r));
      part(new T.LatheGeometry(points, 48), 0xb5c3ce, x, y, z).rotation.x = Math.PI / 2;
      rotor.position.set(x, y, z - 0.96 * r);
      const disk = new T.CircleGeometry(0.842 * r, 48);
      disk.attributes.position.setZ(0, -0.18 * r);
      rotor.add(new T.Mesh(disk, fan));
      continue;
    }
    barrel(x, y, z - 1.088 * r, 0.799 * r, r, 0.327 * r, 0xe2edf2);
    rotor.position.set(x, y, z - 1.32 * r);
    const n = 6;
    for (let j = 0; j < n; j++) {
      const blade = new T.Group();
      rotor.add(blade);
      blade.rotation.z = (j * 2 * Math.PI) / n;
      const len = R * 1.63;
      box(0, len * 0.52, 0, r * 0.137, len, r * 0.045, 0x39414c, blade).rotation.y = 0.5;
      box(0, len, 0, r * 0.145, len * 0.08, r * 0.06, 0xffbd39, blade);
    }
    barrel(x, y, z - r * 1.41, r * 0.07, r * 0.27, r * 0.35, 0xadb5c1);
  }
  box(0, -R * 1.38, -L * 0.315, 0.1 * R, 1.24 * R, 0.1 * R, 0xa3aab1, gear);
  part(
    new T.CylinderGeometry(0.2 * R, 0.2 * R, 0.26 * R, 20),
    0x1e2226,
    0,
    -a.gearY + 0.2 * R,
    -L * 0.315,
    gear,
  ).rotation.z = Math.PI / 2;
  light(0, R * 1.05, 0.016 * L, 0xff2218, R * 1.5, 'pulse');
  light(0, R * 0.47, 0.505 * L, 0xfff4d8, 0.63 * R, 'nav');
  return {
    group,
    update(s, time, dt) {
      group.position.set(s.x, s.y, s.z);
      group.rotation.set(s.pitch, -s.h, -s.bank, 'YXZ');
      gear.visible = s.gear > 0.01;
      gear.scale.y = s.gear;
      for (let i = 0; i < rotors.length; i++) rotors[i].rotation.z += dt * (6 + 84 * s.engines[i].power);
      wings.update(s);
      for (const f of surfaces) f.rotation.x = 0.19 * s.flaps;
      for (const { m, kind } of beacons)
        m.visible = kind === 'nav' || (kind === 'pulse' ? time % 1.35 < 0.095 : s.lights);
    },
    dispose() {
      const items = new Set();
      group.traverse((o) => {
        if (o.isMesh) items.add(o.geometry);
        if (o.material) {
          items.add(o.material);
          if (o.material.map) items.add(o.material.map);
        }
      });
      items.forEach((item) => item.dispose());
    },
  };
}
