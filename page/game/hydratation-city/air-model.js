import * as T from 'three';
import { Batch } from './models.js';
import { airfields, fieldAt, layout, branches, carRent } from './airfields.js';
import { aircraftTypes } from './aviation.js';
import { clamp, dist, flightBlocked, PI } from './world.js';

const ivory = 0xfaf7ed,
  navy = 0x10314a,
  coral = 0xf14821,
  gold = 0xffbe16,
  teal = 0x00a9ad,
  rubber = 0x141a21,
  metal = 0xb4c5cb;

// Rotate the pavement, buildings and illuminated signs with the runway.
export function buildAirfields({ scene, add: put, cylinder, label: sign, canvas, white, asphalt, names }) {
  const green = new T.MeshBasicMaterial({ color: 0x36ffc8 });
  const red = new T.MeshBasicMaterial({ color: 0xff412d });
  for (const f of airfields) {
    const { y, length: south, width } = f;
    const { terminal: b, apron, mast } = layout;
    const north = 0,
      x = 0,
      yaw = Math.atan2(f.dx, f.dz);
    const numbers = f.dx === 1 ? ['09', '27'] : f.dx === -1 ? ['27', '09'] : ['18', '36'];
    function add(color, u, h, v, w, t, d, geo, rotation, kind) {
      const at = fieldAt(f, u, v);
      const rot = rotation
        ? new T.Quaternion()
            .setFromAxisAngle(new T.Vector3(0, 1, 0), yaw + (f.side < 0 ? PI : 0))
            .multiply(rotation)
        : yaw;
      put(color, at.x, h, at.z, w, t, d, geo, rot, kind);
    }
    function label(g, text, u, h, v, w, d, bg, fg, angle = 0) {
      const at = fieldAt(f, u, v);
      sign(g, text, at.x, h, at.z, w, d, bg, fg, angle + yaw);
    }
    const middle = (north + south) / 2;
    const paint = (color, X, Z, w, d) => add(color, X, y + 0.028, Z, w, 0.018, d, undefined, 0, 'flat');
    // Short textured sections keep the asphalt grain uniform along the strip.
    for (let z = north; z < south; z += 20) {
      const length = Math.min(20, south - z);
      add(asphalt, x, y - 0.25, z + length / 2, width, 0.5, length, undefined, 0, 'flat');
    }
    add(0x899195, apron.x, y - 0.25, apron.z, apron.w, 0.5, apron.d);

    for (let z = north + 125; z < south - 105; z += 40) paint(ivory, x, z, 0.9, 21);
    for (const side of [-1, 1]) {
      const edge = x + side * (width / 2 - 1.5);
      paint(ivory, edge, middle, 0.48, south - north);
      for (let z = north; z <= south; z += 25)
        add(white, edge + side * 1.6, y + 0.11, z, 0.35, 0.22, 0.35, cylinder);
      for (const dir of [-1, 1]) {
        const end = dir > 0 ? north : south;
        for (let i = 0; i < 6; i++) {
          const u = x + side * (3.5 + i * 3.05);
          paint(ivory, u, end + dir * 18, 1.9, 26);
          add(dir > 0 ? green : red, u, y + 0.05, end, 0.48, 0.1, 0.48, cylinder);
        }
        paint(ivory, x + 10 * side, end + dir * 94, 5, 28);
      }
    }
    function stencil(text, X, Z, size, reverse = false) {
      const map = canvas(256, 256, (ctx) => {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fffbee';
        ctx.font = '900 244px sans-serif';
        ctx.fillText(text, 128, 212, 242);
      });
      const mark = new T.Mesh(
        new T.PlaneGeometry(size, size),
        new T.MeshBasicMaterial({ map, alphaTest: 0.4 }),
      );
      const at = fieldAt(f, X, Z);
      mark.position.set(at.x, y + 0.044, at.z);
      mark.rotation.set(-PI / 2, yaw, reverse ? PI : 0, 'YXZ');
      scene.add(mark);
    }
    stencil(numbers[0], x, north + 51, 24, true);
    stencil(numbers[1], x, south - 51, 24);
    for (const stand of layout.stands) {
      const ink = stand.bay === 'V1' ? 0x38e1bc : gold;
      for (const s of [-1, 1]) {
        paint(ink, stand.x + 7 * s, stand.z, 0.23, 14);
        paint(ink, stand.x, stand.z + 7 * s, 14, 0.23);
      }
      const length = north - stand.z - 7;
      paint(ink, stand.x, north - length / 2, 0.2, length);
      stencil(stand.bay, stand.x, stand.z + 10, 5);
    }
    // Guide drivers from the row of blue bays to the road mouth.
    paint(ivory, -73, -22, 0.26, 17);
    if (f.station) {
      paint(ivory, -74.5, -30.5, 3.25, 0.26);
      for (let i = 0; i < 7; i++) paint(ivory, -76 - i * 0.36, -30.5, 0.4, 3.2 - i * 0.44);
    } else {
      for (let i = 0; i < 7; i++) paint(ivory, -73, -30.5 - i * 0.36, 3.2 - i * 0.44, 0.4);
    }
    // Glazed counter and cantilevered canopy facing the apron.
    const face = b.z + b.d / 2;
    add(ivory, b.x, y + 2, b.z, b.w, 4, b.d);
    add(navy, b.x, y + 0.49, b.z, b.w + 0.1, 1, b.d + 0.1);
    add(navy, b.x, y + 4.26, b.z + 0.8, b.w + 1.4, 0.55, b.d + 2.8);
    add(gold, b.x, y + 3.94, b.z + 0.8, b.w + 1.45, 0.13, b.d + 2.85);
    const glazing = new T.MeshStandardMaterial({ color: 0x27617a, roughness: 0.1, metalness: 0.35 });
    for (let i = -3; i <= 3; i++) {
      const X = b.x + 2.15 * i;
      add(glazing, X, y + 1.88, face + 0.04, 2, 1.93, 0.09);
      add(white, X, y + 3.89, face + 1, 0.65, 0.06, 0.21);
      add(navy, X, y + 1.38, face + 0.1, 2, 0.055, 0.04);
    }
    add(gold, b.x, y + 1.1, face + 0.29, 4.4, 0.18, 0.65);
    label(
      scene,
      '✈   ' + f.id.toUpperCase() + '   /   ' + numbers.join(' – '),
      b.x,
      y + 2.55,
      b.z - b.d / 2 - 0.02,
      10,
      1.75,
      '#11374d',
      '#fff7d7',
      PI,
    );
    label(
      scene,
      '✈   ' + f.id.toUpperCase() + '   /   ' + numbers.join(' – '),
      b.x,
      y + 3.36,
      face + 0.12,
      8,
      1.03,
      '#11374d',
      '#fff7d7',
    );
    for (const s of [-1, 1]) {
      add(glazing, b.x + s * 8, y + 1.97, b.z, 0.15, 1.88, 8.1);
      for (const d of [-1, 1]) add(coral, b.x + s * 7.8, y + 2, b.z + d * 5, 0.32, 4, 0.25);
    }
    paint(gold, b.x, face + 3, 4, 0.22);
    for (let j = 0; j < 7; j++)
      add(j % 2 ? coral : ivory, mast.x, y + j + 0.5, mast.z, 0.17, 1, 0.17, cylinder);
    for (let i = 0; i < 6; i++) {
      const size = 0.79 - i * 0.091;
      add(
        i % 2 ? ivory : coral,
        mast.x + 0.3 + i * 0.53,
        y + 6.65 - i * 0.1,
        mast.z,
        size,
        0.56,
        size,
        cylinder,
        new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -PI / 2 - 0.19),
      );
    }
  }
  return branches.map(({ kiosk, lot, yaw, bays }) => {
    const { x, y, z } = kiosk;
    const dx = Math.sin(yaw),
      dz = Math.cos(yaw);
    const blue = 0x1161b4,
      sky = 0x3da9ff;
    const box = (color, u, h, v, w, t, d) =>
      put(color, x + u * dz + v * dx, y + h, z - u * dx + v * dz, w, t, d, undefined, yaw);
    if (lot) put(asphalt, lot.x, y - 0.22, lot.z, lot.w, 0.44, lot.d);
    box(ivory, 0, 1.8, 0, 10, 3.6, 8);
    box(blue, 0, 0.54, 0, 10.1, 1.1, 8.1);
    box(blue, 0, 3.7, 0.8, 11.2, 0.43, 10.4);
    box(white, 0, 3.44, 5.7, 9, 0.08, 0.18);
    box(0x163c5c, 0, 1.92, 4, 9, 1.8, 0.12);
    for (const s of [-1, 1]) {
      box(sky, 2.5 * s, 1.94, 4.08, 0.13, 1.9, 0.16);
      box(blue, 4.9 * s, 1.7, 4.13, 0.32, 3.6, 0.32);
    }
    box(sky, 0, 1.07, 4.28, 5, 0.18, 0.75);
    box(blue, 0, 0.028, 7, 4, 0.028, 1.4);
    for (const b of bays) {
      const paint = (color, u, v, length, width) =>
        put(
          color,
          b.x + u * Math.cos(b.a) - v * Math.sin(b.a),
          y + (color === blue ? 0.022 : 0.039),
          b.z + u * Math.sin(b.a) + v * Math.cos(b.a),
          length,
          0.016,
          width,
          undefined,
          -b.a,
        );
      paint(blue, 0, 0, 6.6, 4.6);
      for (const s of [-1, 1]) paint(ivory, 0, s * 2.15, 6.6, 0.15);
      paint(ivory, -3, 0, 0.15, 4.4);
    }
    return names.map((name) =>
      sign(
        scene,
        name.toUpperCase() + '   $' + carRent,
        x + dx * 4.18,
        y + 3.1,
        z + dz * 4.18,
        8.7,
        1.03,
        '#0955a1',
        '#ffffff',
        yaw,
      ),
    );
  });
}

function planeBody(b) {
  // Elliptical cross sections taper from the tail cone to the propeller hub.
  const sections = [
    [-4.45, 1.52, 0.08, 0.09],
    [-3.9, 1.45, 0.19, 0.21],
    [-1.52, 1.31, 0.56, 0.56],
    [-0.8, 1.16, 0.72, 0.57],
    [0.82, 1.13, 0.72, 0.54],
    [1.52, 1.18, 0.59, 0.51],
    [2.42, 1.25, 0.44, 0.43],
  ];
  b.surface(
    24,
    sections.length - 1,
    (u, v, i, j) => {
      const [x, y, w, h] = sections[j];
      return [x, y + Math.cos(u * 2 * PI) * h, Math.sin(u * 2 * PI) * w];
    },
    ivory,
    2,
  );
  b.ball(2.33, 1.26, 0, 0.34, 0.46, 0.47, coral, 2);
  b.box(-0.04, 1.71, 0, 2.17, 0.94, 1.35, 0, 0, 'tint');
  b.box(0.31, 2.25, 0, 1.78, 0.17, 10.35, ivory, 2);
  b.box(-3.8, 1.57, 0, 1.03, 0.106, 3.75, ivory, 2);
  b.box(-4.01, 2.14, 0, 0.9, 1.6, 0.125, navy, 2, '', null, 0, 0, 0.32);
  b.box(-4.23, 2.83, 0, 0.92, 0.3, 0.14, coral, 2, '', null, 0, 0, 0.32);
  for (const s of [-1, 1]) {
    b.box(0.31, 2.25, s * 5.31, 1.78, 0.19, 0.39, coral, 2);
    b.box(0.31, 2.25, s * 4.82, 1.79, 0.184, 0.23, navy, 2);
    b.box(-0.44, 2.24, s * 3.29, 0.023, 0.18, 3.52, 0x949ca5);
    b.box(-3.8, 1.57, s * 1.71, 1.04, 0.117, 0.36, coral, 2);
    b.ball(0.55, 2.28, s * 5.49, 0.1, 0.07, 0.06, s > 0 ? 0x36ff81 : 0xff2d21, 1);
    b.bar([0, 0.89, s * 0.53], [0.38, 2.22, s * 3.19], 0.051, ivory);
    b.tube(
      [
        [-4.2, 1.55, s * 0.12],
        [-0.83, 1.23, s * 0.72],
        [0.84, 1.18, s * 0.72],
        [2.45, 1.3, s * 0.45],
      ],
      0.081,
      navy,
    );
    b.tube(
      [
        [-4.15, 1.44, s * 0.14],
        [-0.83, 1.07, s * 0.71],
        [0.84, 1.02, s * 0.72],
        [2.4, 1.17, s * 0.47],
      ],
      0.043,
      coral,
    );
    for (const X of [-1.1, -0.13, 1.04]) b.bar([X, 1.21, s * 0.68], [X, 2.22, s * 0.68], 0.052, ivory);
    b.box(-0.05, 1.3, s * 0.676, 2.15, 0.33, 0.08, ivory);
  }
  b.box(1.12, 1.53, 0, 0.42, 0.36, 1.3, navy);
  for (const z of [-0.48, -0.32, -0.16, 0.16, 0.32, 0.48]) {
    b.cylinder(0.9, 1.61, z, 0.071, 0.028, metal, 3, 1, 18, 0, PI / 2);
    b.cylinder(0.88, 1.61, z, 0.06, 0.02, rubber, 0, 1, 18, 0, PI / 2);
    b.bar([0.865, 1.61, z], [0.865, 1.65, z + 0.024], 0.006, gold, 1);
  }
}

function trikeBody(b) {
  b.ball(0.27, 0.55, 0, 1.19, 0.36, 0.43, gold, 2);
  b.ball(1.04, 0.76, 0, 0.47, 0.44, 0.42, teal, 2, -0.38);
  b.box(-0.94, 1.09, 0, 0.51, 0.52, 0.62, rubber);
  b.bar([-0.96, 0.47, 0], [-0.16, 2.98, 0], 0.055, metal, 3);
  b.bar([1.28, 0.65, 0], [1.67, 2.86, 0], 0.034, navy);
  b.bar([-1.62, 2.68, 0], [1.95, 2.97, 0], 0.048, navy);
  for (const side of [-1, 1]) {
    const at = (u, v) => [
      1.98 - 3.39 * u - (3.55 - 2.96 * u) * v,
      2.96 - 0.42 * u - v * 0.25 + 0.25 * Math.sin(PI * v) - 0.06 * Math.sin(u * PI * 8) ** 2,
      side * 4.8 * u,
    ];
    for (const [from, to, color] of [
      [0, 0.61, gold],
      [0.61, 0.69, ivory],
      [0.69, 0.93, teal],
      [0.93, 1, navy],
    ])
      for (const reverse of [true, false])
        b.surface(32, 5, (u, v) => at(u, from + v * (to - from)), color, 0, '', reverse);
    b.bar(at(0, 0), at(1, 0), 0.047, navy);
    b.bar([-0.15, 2.83, 0], [0.84, 1.25, side * 0.62], 0.036, metal, 3);
    b.bar([0.84, 1.25, side * 0.62], at(0.81, 0.25), 0.009, navy);
    b.bar([-0.84, 0.38, side * 0.24], [0.8, 0.47, side * 0.3], 0.055, navy);
    b.ball(-0.56, 0.31, side * 1.08, 0.41, 0.15, 0.15, teal, 2);
  }
  b.bar([0.84, 1.25, -0.62], [0.84, 1.25, 0.62], 0.038, navy);
}

function model(scene, type) {
  const b = new Batch(),
    plane = type === 'plane';
  if (plane) planeBody(b);
  else trikeBody(b);
  for (const s of [-1, 0, 1]) {
    const x = s ? -0.56 : plane ? 1.86 : 1.13,
      z = s * (plane ? 1.32 : 1.08);
    b.bar([x, 0.235, z], [x, plane ? 1.02 : 0.64, 0], 0.06, metal, 3);
    b.cylinder(x, 0.23, z, 0.226, 0.16, rubber, 0, 1, 20, PI / 2);
    b.cylinder(x, 0.23, z, 0.106, 0.17, ivory, 0, 1, 16, PI / 2);
  }
  const body = b.build(scene);
  const rotorX = plane ? 2.69 : -1.44;
  b.ball(0, 0, 0, 0.26, 0.19, 0.19, plane ? navy : gold, 2);
  for (const s of [-1, 1]) {
    b.ball(0, s * 0.49, 0, 0.041, 0.53, 0.083, rubber);
    b.ball(0, s * 0.98, 0, 0.042, 0.085, 0.044, gold);
  }
  const prop = b.build(body, rotorX, 1.25, 0);
  const occupants = [];
  for (let i = 0; i < aircraftTypes[type].seats; i++) {
    const x = plane ? (i === 2 ? -0.59 : 0.35) : 0.4 - i * 0.73;
    const z = plane && i !== 2 ? (i ? 0.32 : -0.32) : 0;
    b.box(x - 0.18, 1.16, z, 0.12, 0.58, 0.44, navy);
    b.box(x, 0.89, z, 0.48, 0.12, 0.46, rubber);
    b.build(body);
    b.ball(0, 0.27, 0, 0.16, 0.31, 0.21, i ? coral : navy);
    b.ball(0, 0.65, 0, 0.15, 0.174, 0.145, ivory);
    b.ball(0.081, 0.66, 0, 0.103, 0.09, 0.139, navy, 2);
    for (const s of [-1, 1]) {
      b.tube(
        [
          [0, 0.43, s * 0.18],
          [0.17, 0.21, s * 0.22],
          [0.4, 0.3, s * 0.18],
        ],
        0.055,
        navy,
      );
      b.tube(
        [
          [0, 0.07, s * 0.12],
          [0.33, 0.09, s * 0.12],
          [0.53, -0.25, s * 0.12],
        ],
        0.08,
        rubber,
      );
    }
    occupants.push(b.build(body, x, 0.94, z));
  }
  return { body, prop, occupants };
}

export function aircraftView(scene) {
  const fleet = new Map();
  return (w, flight, q, camera, cam, delta, playerId) => {
    for (const obj of fleet.values()) obj.body.visible = false;
    for (const craft of w.aircraft || []) {
      const key = craft.field + ':' + craft.type;
      let obj = fleet.get(key);
      if (dist(q, craft) > 850) {
        if (obj) obj.body.visible = false;
        continue;
      }
      if (!obj) fleet.set(key, (obj = model(scene, craft.type)));
      const { body, prop, occupants } = obj;
      const local = craft === flight;
      // Ticket flights have a pilot even on the empty return leg.
      const pilot = craft.ticket ? 1 : 0;
      const seat = local ? pilot + craft.crew.indexOf(playerId) : -1;
      const pose = local ? q : craft;
      body.visible = true;
      body.position.set(pose.x, pose.y + 0.02, pose.z);
      body.rotation.set(pose.lean, -pose.a, pose.pitch, 'YZX');
      occupants.forEach((o, i) => (o.visible = i < pilot + craft.crew.length && !(cam.first && i === seat)));
      if (pilot || craft.crew.length) prop.rotation.x += delta * (27 + craft.v * 1.7);
      if (!local) continue;
      if (cam.first) {
        const { x, z } = occupants[seat].position;
        camera.position
          .set(x + 0.11, craft.type === 'plane' ? 1.91 : 1.67, z)
          .applyQuaternion(body.quaternion)
          .add(body.position);
        camera.quaternion.copy(body.quaternion);
        camera.rotateY(-PI / 2 - cam.yaw);
        camera.rotateX(cam.pitch - 0.18);
      } else {
        const a = q.a + cam.yaw;
        const boom = 14 * Math.max(1, 1.1 / camera.aspect);
        const elevation = clamp(0.27 - cam.pitch, -0.12, 1.35);
        const dx = Math.cos(a) * Math.cos(elevation),
          dz = Math.sin(a) * Math.cos(elevation);
        let r = 0;
        while (r < boom && !flightBlocked(q.x - dx * r, q.y + 2 + r * Math.sin(elevation), q.z - dz * r, 0.2))
          r += 0.4;
        camera.position.set(q.x - dx * r, q.y + 2 + r * Math.sin(elevation), q.z - dz * r);
        camera.lookAt(q.x + 5 * Math.cos(a), q.y + 2.65 + 5 * q.pitch, q.z + 5 * Math.sin(a));
      }
    }
  };
}
