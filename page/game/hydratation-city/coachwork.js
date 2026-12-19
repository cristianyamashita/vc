// Local Tokyo Stroll road kit, adapted for the city's shared material batches.
import * as T from 'three';
import { isCoupe } from './drivetrain.js';
import parts from './vehicle-parts.js';
const { PI } = Math;
const glow = 1,
  paint = 2,
  chrome = 3;
// Decode each Sculta part once, then feed the existing paint and shadow batches.
// GLB is Y-up. Turn axial parts toward +Z for wheel rotation and front trim.
export const vehiclePart = (() => {
  const cache = new Map();
  const axial = new Set([
    'tyre',
    'rim',
    'hub',
    'spoke',
    'forkSpoke',
    'lug',
    'frame',
    'slat',
    'crest',
    'projector',
    'pixel',
    'fog',
    'lampPod',
    'lampPodR',
    'runningLight',
    'runningLightR',
    'intake',
  ]);
  return (name) => {
    if (cache.has(name)) return cache.get(name);
    const bytes = Uint8Array.from(atob(parts[name]), (c) => c.charCodeAt(0));
    const length = new DataView(bytes.buffer).getUint16(0, true);
    const coordinates = new Int16Array(bytes.buffer, 2, length);
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      'position',
      new T.BufferAttribute(
        Float32Array.from(coordinates, (v) => v / 10000),
        3,
      ),
    );
    geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer, 2 + 2 * length), 1));
    if (axial.has(name)) geo.rotateX(Math.PI / 2);
    geo.computeVertexNormals();
    // The Mercer batcher expects a UV channel even for untextured paint.
    geo.setAttribute('uv', new T.BufferAttribute(new Float32Array((length / 3) * 2), 2));
    cache.set(name, geo);
    return geo;
  };
})();

export const roadWheel = (Batch, cab) => {
  const b = new Batch();
  const scale = cab ? 1 : 0.352 / 0.322;
  const width = cab ? 1 : 1.16;
  const silver = cab ? 0xc5c9ce : 0xb7c1c9;
  const part = (name, tint, angle = 0, x = 0, y = 0, z = 0) =>
    b.shape(
      vehiclePart(name),
      x,
      y,
      z,
      scale,
      scale,
      width,
      tint,
      name === 'tyre' ? 0 : chrome,
      '',
      0,
      0,
      angle,
    );
  const disc = (r, z, depth, color, finish = 0) =>
    b.cylinder(0, 0, z * width, r * scale, depth * width, color, finish, 1, 32, PI / 2);
  part('tyre', 0x202126);
  part('rim', silver);
  disc(0.212, -0.017, 0.164, 0x101217);
  disc(0.154, 0.069, 0.007, 0x4e555b, chrome);
  // Polished radial taxi covers and paired, swept spokes on the street cars.
  for (let i = 0; i < (cab ? 18 : 5); i++) {
    const angle = (2 * PI * i) / (cab ? 18 : 5);
    if (cab) part('spoke', silver, angle);
    else for (const offset of [-0.098, 0.098]) part('forkSpoke', silver, angle + offset);
  }
  part('hub', silver);
  disc(0.035, 0.121, 0.005, 0x1d2831);
  disc(0.022, 0.125, 0.004, silver, chrome);
  for (let i = 0; i < 5; i++) {
    const a = (2 * PI * i) / 5;
    part('lug', 0x414650, a, Math.cos(a) * 0.058 * scale, Math.sin(a) * 0.058 * scale, 0.115 * width);
  }
  return b.build(new T.Group());
};

// Sweep the last section of the fenders around the nose. The hood, lamp
// housings and air curtains all use the same curved bumper as their datum.
export const fastback = (b, seam, nose, color, type) => {
  const electric = type === 'tesla';
  const start = seam[0][0],
    reach = nose - start,
    width = -seam[4][2];
  const dark = 0x101820,
    carbon = 0x222932,
    silver = 0xb7cbda;
  const front = (z) => start + reach * Math.pow(1 - (z / width) ** 2, 0.34);
  // Retain the original section at each end and roll the hood down at its tip.
  const tip = [0.235, 0.25, 0.28, 0.42, 0.59, 0.64, 0.686, 0.709, 0.724, 0.733, 0.759, 0.799, seam[12][1]];
  const lip = [-0.055, -0.018, 0, 0, 0, 0, -0.003, -0.015, -0.034, -0.063, -0.146, -0.236, -reach];
  b.surface(
    12,
    44,
    (_, v, i) => {
      const a = PI * (v - 0.5),
        t = Math.cos(a) ** 0.68;
      const [, y, z] = seam[i];
      const drop = i > 8 ? t * (0.91 + 0.09 * t) : t;
      return [start + (reach + lip[i]) * t, y + (tip[i] - y) * drop, -z * Math.sin(a)];
    },
    color,
    paint,
  );
  if (type === 'fordGT') {
    // Continue the paint over the rounded nose to the edge of the grille.
    for (const s of [-1, 1])
      b.surface(
        1,
        5,
        (u, v, i, j) => {
          const k = 12 - j;
          const z = 0.031 + u * 0.17;
          const t = k === 12 ? 1 : Math.pow(1 - (z / seam[k][2]) ** 2, 0.34);
          const y =
            k === 12
              ? tip[k] + ((seam[11][1] - tip[k]) * z) / -seam[11][2]
              : seam[k][1] + (tip[k] - seam[k][1]) * t * (0.91 + 0.09 * t);
          return [start + (reach + lip[k]) * t + 0.006 * v, y + 0.005, s * z];
        },
        0xf6f7fc,
        paint,
        '',
        s < 0,
      );
  }
  b.shape(vehiclePart('splitter'), nose, 0.225, 0, 1, 1, 1, carbon, paint);

  // Each pair of heights describes a vertical slice of a curved inlay.
  function band(s, offset, tint, finish, points) {
    b.surface(
      points.length - 1,
      1,
      (_, v, i) => {
        const [z, low, high] = points[i];
        return [front(z) + offset, v ? high : low, z * s];
      },
      tint,
      finish,
      '',
      s > 0,
    );
  }
  for (const s of [-1, 1]) {
    if (isCoupe(type)) {
      const angular = type === 'lamborghini';
      const muscle = type === 'mustang';
      const intake = muscle
        ? [
            [0, 0.37, 0.66],
            [0.2, 0.37, 0.66],
            [0.34, 0.38, 0.655],
            [0.44, 0.55, 0.65],
          ]
        : angular
          ? [
              [0, 0.246, 0.438],
              [0.29, 0.246, 0.41],
              [0.41, 0.25, 0.27],
            ]
          : [
              [0, 0.248, 0.49],
              [0.21, 0.25, 0.48],
              [0.37, 0.26, 0.45],
              [0.56, 0.27, 0.285],
            ];
      band(s, 0.009, dark, 0, intake);
      band(
        s,
        0.012,
        carbon,
        0,
        angular
          ? [
              [0.34, 0.44, 0.45],
              [0.47, 0.26, 0.48],
              [0.71, 0.26, 0.54],
              [0.83, 0.42, 0.55],
            ]
          : [
              [0.54, 0.29, 0.32],
              [0.67, 0.28, 0.49],
              [0.78, 0.31, 0.52],
              [0.81, 0.41, 0.5],
            ],
      );
      const lamp = muscle
        ? [
            [0.45, 0.55, 0.66],
            [0.63, 0.56, 0.69],
            [0.81, 0.6, 0.7],
          ]
        : [
            [0.35, 0.57, 0.59],
            [0.58, 0.55, 0.655],
            [0.74, 0.59, 0.7],
            [0.855, 0.69, 0.733],
          ];
      band(s, 0.015, dark, paint, lamp);
      const line = (z, y) => [front(z) + 0.032, y, z * s];
      const led = 0xe5f9ff;
      if (angular) {
        b.tube([line(0.4, 0.58), line(0.63, 0.602), line(0.81, 0.697)], 0.014, led, glow);
        b.bar(line(0.63, 0.602), line(0.55, 0.645), 0.012, led, glow);
      } else if (muscle) {
        for (const z of [0.49, 0.536, 0.582]) b.bar(line(z, 0.577), line(z + 0.026, 0.648), 0.011, led, glow);
        b.cylinder(...line(0.705, 0.63), 0.047, 0.033, led, glow, 1, 16, 0, PI / 2);
      } else {
        for (const z of [0.584, 0.675]) b.ball(...line(z, 0.611), 0.025, 0.032, 0.04, led, glow);
        b.tube(
          [line(0.46, 0.612), line(0.636, 0.66), line(0.75, 0.69), line(0.835, 0.714)],
          0.011,
          led,
          glow,
        );
      }
      continue;
    }
    if (electric) {
      // Minimal lower intake, uninterrupted bodywork and a slim T badge.
      band(s, 0.004, dark, 0, [
        [0, 0.26, 0.365],
        [0.48, 0.26, 0.359],
        [0.66, 0.274, 0.306],
      ]);
      b.bar([nose, 0.711, 0], [nose, 0.697, 0.079 * s], 0.011, dark);
      b.bar([nose + 0.005, 0.689, 0.042 * s], [nose + 0.005, 0.673, 0], 0.012, dark);
    } else {
      band(s, 0.004, dark, 0, [
        [0, 0.257, 0.511],
        [0.14, 0.257, 0.511],
        [0.28, 0.257, 0.51],
        [0.413, 0.259, 0.5],
        [0.469, 0.261, 0.481],
        [0.526, 0.263, 0.367],
        [0.558, 0.277, 0.294],
      ]);
      for (let i = 0; i < 5; i++) {
        const y = 0.283 + i * 0.045;
        band(
          s,
          0.01,
          0x38434b,
          0,
          [0, 0.14, 0.28, 0.4, 0.532 - 0.023 * i].map((z) => [z, y, y + 0.008]),
        );
      }
      band(s, 0.008, dark, 0, [
        [0.54, 0.485, 0.502],
        [0.61, 0.359, 0.509],
        [0.66, 0.287, 0.517],
        [0.71, 0.279, 0.524],
        [0.76, 0.281, 0.534],
        [0.795, 0.302, 0.53],
        [0.819, 0.486, 0.516],
      ]);
      for (let i = 0; i < 3; i++) {
        const y = 0.336 + i * 0.055;
        band(s, 0.015, carbon, paint, [
          [0.651 - i * 0.028, y, y + 0.014],
          [0.714, y + 0.008, y + 0.021],
          [0.786, y + 0.017, y + 0.026],
        ]);
      }
    }
    // A raised outer corner, a continuous white blade and three LED elements.
    band(s, 0.008, 0x0c1925, paint, [
      ...(electric
        ? [[0.31, 0.61, 0.62]]
        : [
            [0, 0.608, 0.629],
            [0.15, 0.608, 0.63],
            [0.293, 0.604, 0.634],
          ]),
      [0.352, 0.58, 0.638],
      [0.433, 0.568, 0.646],
      [0.53, 0.573, 0.657],
      [0.625, 0.58, 0.67],
      [0.702, 0.591, 0.682],
      [0.76, 0.61, 0.695],
      [0.81, 0.637, 0.71],
      [0.85, 0.668, 0.723],
      [0.874, 0.71, 0.73],
      [0.884, 0.733, 0.736],
    ]);
    band(s, 0.014, 0xe3f8ff, glow, [
      [0.316, 0.605, 0.614],
      [0.36, 0.611, 0.63],
      [0.435, 0.619, 0.638],
      [0.53, 0.63, 0.649],
      [0.625, 0.643, 0.662],
      [0.702, 0.655, 0.674],
      [0.76, 0.668, 0.687],
      [0.81, 0.684, 0.702],
      [0.85, 0.702, 0.716],
      [0.874, 0.721, 0.723],
    ]);
    for (const z of [0.487, 0.562, 0.637]) {
      const yaw = Math.atan2(front(z - 0.03) - front(z + 0.03), 0.06);
      const y = 0.596 + (z - 0.487) * 0.115;
      b.shape(
        vehiclePart('pixel'),
        front(z) + 0.016,
        y,
        z * s,
        1,
        1,
        1,
        silver,
        chrome,
        '',
        0,
        PI / 2 + s * yaw,
      );
      b.shape(
        vehiclePart('pixel'),
        front(z) + 0.022,
        y,
        z * s,
        0.78,
        0.68,
        0.6,
        0xe6f4ff,
        glow,
        '',
        0,
        PI / 2 + s * yaw,
      );
    }
  }
  if (isCoupe(type)) return;
  if (electric) b.bar([nose + 0.006, 0.69, 0], [nose + 0.006, 0.601, 0], 0.013, dark);
  else b.shape(vehiclePart('crest'), nose + 0.016, 0.619, 0, 0.92, 0.84, 0.91, silver, chrome, '', 0, PI / 2);
};

// Shared front hard points keep the plates, turn signals and headlight halos aligned.
export const roadFront = (b, nose, type, color) => {
  const suv = type === 'suv';
  const graphite = 0x192028,
    satin = 0x838d9a;
  const face = (name, x, y, z, tint, finish, w = 1, h = 1, yaw = 0) =>
    b.shape(vehiclePart(name), nose + x, y, z, w, h, 1, tint, finish, '', 0, PI / 2 + yaw);

  b.shape(vehiclePart('apron'), nose - 0.145, 0.36, 0, 1, 1.13, 1.03, color, paint);
  face('intake', 0.045, 0.335, 0, graphite, 0, 1.23, 0.88);
  for (let i = 0; i < 3; i++)
    b.box(nose + 0.057, 0.294 + i * 0.031, 0, 0.01, 0.009, 0.84 - 0.05 * i, 0x37404a);
  const h = suv ? 0.86 : 0.69;
  b.box(nose + 0.012, 0.559, 0, 0.032, h * 0.33, 0.822, graphite);
  face('frame', 0.024, 0.559, 0, 0xc5cbd2, chrome, 0.953, h);
  for (let i = -2; i <= 2; i++)
    face('slat', 0.031, 0.559 + i * 0.056 * h, 0, suv ? satin : 0x555f6c, chrome, 0.98, h);
  face('crest', 0.046, 0.589, 0, 0xc7ccd3, chrome);
  for (const s of [-1, 1]) {
    const suffix = s < 0 ? '' : 'R';
    const yaw = -0.12 * s;
    const y = suv ? 0.674 : 0.644;
    face('lampPod' + suffix, 0.016, y, 0.608 * s, satin, chrome, 1.05, 1.09, yaw);
    face('lampPod' + suffix, 0.021, y, 0.608 * s, 0x13202b, 0, 1, 1, yaw);
    face('runningLight' + suffix, 0.046, y, 0.612 * s, 0xe6f9ff, glow, 0.97, 1, yaw);
    for (const dz of [0.51, 0.645]) {
      const depth = 0.051 - 0.12 * (dz - 0.608);
      face('projector', depth, y - 0.022, s * dz, 0xc5cbd2, chrome, 0.78, 0.78, yaw);
      b.cylinder(nose + depth + 0.006, y - 0.022, s * dz, 0.032, 0.014, 0xfff8ea, glow, 1, 16, 0, PI / 2);
    }
    b.box(nose + 0.027, y - 0.003, s * 0.76, 0.018, 0.034, 0.057, 0xea8124, glow, '', 0, yaw);
    face('fog', 0.038, 0.349, 0.655 * s, graphite, 0, 1.27, 0.87);
    b.box(nose + 0.042, 0.35, s * 0.655, 0.009, 0.044, 0.16, graphite);
    b.box(nose + 0.051, 0.35, s * 0.655, 0.009, 0.018, 0.127, 0xfff3e1, glow);
  }
};

// Keep the GT's twin stripes flush with the curved bonnet and crown.
function stripes(b, rings) {
  const center = Math.floor(rings[0].length / 2);
  for (const s of [-1, 1]) {
    b.surface(
      1,
      rings.length - 1,
      (u, v, i, j) => {
        const [x, y] = rings[j][center];
        const [, h, width] = rings[j][center + 1];
        const z = 0.031 + u * 0.17;
        return [x, y + 0.005 + ((h - y) * z) / width, s * z];
      },
      0xf6f7fc,
      paint,
      '',
      s < 0,
    );
  }
}

export function coupeTrim(b, brake, type, tail, color, sections, roof) {
  const dark = 0x11171e,
    red = 0xff2521;
  const gt = type === 'fordGT',
    muscle = type === 'mustang',
    wedge = type === 'lamborghini';
  if (gt) {
    stripes(b, roof);
    stripes(
      b,
      sections.filter((ring) => ring[0][0] < -1.81),
    );
    stripes(
      b,
      sections.filter((ring) => ring[0][0] > 1.02),
    );
  }
  if (wedge) {
    for (let i = 0; i < 6; i++) {
      const x = -1.56 + i * 0.106;
      b.box(x, 0.948 + i * 0.053, 0, 0.133, 0.028, 1.38 - i * 0.032, dark, paint, '', null, 0, 0, 0.23);
    }
  }
  b.box(tail - 0.013, 0.615, 0, 0.032, 0.255, 1.496, dark);
  b.box(tail - 0.024, 0.28, 0, 0.084, 0.132, 1.532, dark);
  for (const s of [-1, 1]) {
    for (const z of [0.12, 0.27, 0.42]) b.box(tail - 0.035, 0.247, z * s, 0.095, 0.153, 0.019, 0x343943);
    const pipe = gt ? 0.295 : wedge ? 0.57 : 0.62;
    b.cylinder(tail - 0.035, 0.295, s * pipe, 0.07, 0.081, 0xb1bbc6, chrome, 1, 20, 0, PI / 2);
    b.cylinder(tail - 0.079, 0.295, s * pipe, 0.052, 0.01, dark, 0, 1, 20, 0, PI / 2);
    if (muscle) {
      for (const z of [0.395, 0.535, 0.675]) {
        const strip = (x, y) => [x, y, s * (z + (y - 0.62) * 0.185)];
        b.bar(strip(tail - 0.035, 0.53), strip(tail - 0.035, 0.716), 0.041, 0x98121c, paint);
        b.bar(strip(tail - 0.076, 0.546), strip(tail - 0.076, 0.705), 0.021, red, glow);
        brake.bar(strip(tail - 0.082, 0.546), strip(tail - 0.082, 0.705), 0.032, red, glow);
      }
      b.box(0, 0.365, 0.913 * s, 1.97, 0.081, 0.026, dark);
      b.box(0, 0.428, 0.917 * s, 1.97, 0.011, 0.024, dark);
      continue;
    }
    if (gt) {
      const arch = [
        [-0.48, 1.298, 0.61 * s],
        [-1.038, 1.117, 0.722 * s],
        [-1.72, 0.856, 0.773 * s],
      ];
      b.tube(arch, 0.066, color, paint, 10);
      b.tube([arch[1], [-1.11, 0.851, 0.834 * s]], 0.042, color, paint);
      b.box(1.546, 0.883, s * 0.394, 0.378, 0.02, 0.195, dark);
    }
    // Recessed cooling ducts ahead of the rear arches.
    const mouth = [
      [-0.94, 0.39],
      [-0.84, 0.72],
      [wedge ? -0.08 : -0.29, 0.665],
      [-0.62, 0.345],
    ];
    const edge = mouth.map(([x, y]) => [x, y, s * 0.934]);
    b.surface(1, 1, (_, __, i, j) => edge[j ? 3 - i : i], dark, 0, '', s > 0);
    b.tube(edge, 0.022, color, paint);
    b.bar(edge[3], [0.62, 0.278, s * 0.935], 0.032, dark);
    if (wedge) {
      for (const z of [0.29, 0.45, 0.61]) {
        for (const lamp of [b, brake]) {
          const p = (u, y) => [tail - (lamp === b ? 0.041 : 0.055), y, (z + u) * s];
          lamp.tube([p(0.101, 0.688), p(0, 0.624), p(0.101, 0.564)], lamp === b ? 0.016 : 0.022, red, glow);
        }
      }
      b.bar([-2.09, 0.81, s * 0.49], [-2.19, 1.016, s * 0.49], 0.036, dark);
      b.box(-2.175, 1.035, 0.871 * s, 0.25, 0.108, 0.021, dark);
    } else {
      const r = gt ? 0.115 : 0.093;
      for (const z of gt ? [0.574] : [0.425, 0.655]) {
        b.cylinder(tail - 0.032, 0.63, z * s, r + 0.016, 0.045, 0x580916, paint, 1, 32, 0, PI / 2);
        b.shape(
          new T.TorusGeometry(r, 0.018, 6, 32),
          tail - 0.06,
          0.63,
          z * s,
          1,
          1,
          1,
          red,
          glow,
          '',
          0,
          PI / 2,
        );
        brake.cylinder(tail - 0.065, 0.63, z * s, r, 0.012, red, glow, 1, 24, 0, PI / 2);
      }
    }
  }
  if (wedge) b.box(-2.175, 1.03, 0, 0.21, 0.048, 1.747, dark, paint);
  else b.box(-2.239, muscle ? 0.853 : 0.808, 0, 0.129, 0.072, 1.49, muscle ? dark : color, paint);
}
