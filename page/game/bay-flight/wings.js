import * as T from 'three';

// Simplified span stations (fractions of the semispan) and flight deflections
// in degrees, from root to tip. Zero identifies a ground-only panel. Split
// every layout at the wing kink so each hinge runs along one straight line.
const layouts = {
  'Airbus A320neo': [[0.16, 0.235, 0.31, 0.43, 0.56, 0.69], [0, 32, 39, 39, 0], 55],
  'Boeing 737-800': [[0.16, 0.235, 0.31, 0.407, 0.5, 0.6, 0.7], [0, 34, 39, 39, 35, 0], 59],
  'Boeing 747-400': [[0.16, 0.235, 0.31, 0.405, 0.505, 0.61, 0.71], [0, 34, 40, 40, 36, 0], 58],
  'Airbus A380-800': [
    [0.15, 0.23, 0.31, 0.38, 0.45, 0.52, 0.59, 0.655, 0.72],
    [0, 31, 35, 38, 38, 35, 32, 0],
    56,
  ],
  'Boeing 787-9': [[0.155, 0.235, 0.31, 0.39, 0.47, 0.55, 0.63, 0.71], [0, 33, 36, 38, 38, 34, 0], 56],
  'Embraer E195-E2': [[0.16, 0.235, 0.31, 0.43, 0.55, 0.67], [0, 34, 39, 39, 34], 57],
  'Gulfstream G650': [[0.185, 0.31, 0.46, 0.61], [32, 39, 37], 55],
  'Citation CJ4': [[0.185, 0.31, 0.445, 0.58], [31, 40, 36], 58],
};

// The top and underside share one small atlas across both wings. At shallow
// chase angles the ribs on the underside make the raised surfaces legible.
function panelTexture(canvasTexture) {
  return canvasTexture(512, 512, (c, w) => {
    c.fillStyle = '#8897a5';
    c.fillRect(0, 0, w, 512);
    const skin = c.createLinearGradient(0, 0, 0, 248);
    skin.addColorStop(0, '#b7c1cb');
    skin.addColorStop(0.06, '#d4dce3');
    skin.addColorStop(0.9, '#cbd4db');
    skin.addColorStop(1, '#e8edf1');
    c.fillStyle = skin;
    c.fillRect(5, 6, 502, 239);
    c.fillStyle = '#303e4b';
    c.fillRect(0, 260, w, 252);
    for (let x = 12; x < 500; x += 82) {
      c.fillStyle = '#a1adb7';
      c.fillRect(x, 266, 70, 234);
      c.fillStyle = '#53697c';
      c.fillRect(x + 3, 274, 63, 222);
      c.fillStyle = '#24303d';
      c.fillRect(x + 4, 275, 61, 12);
      c.fillStyle = '#d4dce1';
      c.fillRect(x - 4, 265, 8, 234);
    }
    c.fillStyle = '#e2e9ee';
    c.fillRect(0, 480, w, 20);
    c.fillRect(0, 267, w, 9);
    c.fillStyle = '#263644';
    c.fillRect(236, 271, 40, 122);
    c.fillStyle = '#8797a5';
    c.fillRect(243, 272, 26, 117);
    c.fillStyle = '#435464';
    for (let x = 16; x < 506; x += 20) for (const y of [15, 237, 492]) c.fillRect(x, y, 3, 3);
  });
}

function wellTexture(canvasTexture) {
  return canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#233242';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#425465';
    for (const x of [9, 140]) c.fillRect(x, 17, 107, 210);
    c.fillStyle = '#2e3d4a';
    for (const x of [15, 146]) c.fillRect(x, 25, 95, 192);
    for (const y of [37, 181, 198]) {
      c.fillStyle = '#142433';
      c.fillRect(0, y, w, 11);
      c.fillStyle = '#82909b';
      c.fillRect(0, y, w, 5);
    }
    c.fillStyle = '#677889';
    for (const x of [2, 119, 247]) c.fillRect(x, 2, 7, 249);
    c.fillRect(107, 215, 42, 32);
    c.fillStyle = '#b8c7d1';
    c.fillRect(116, 225, 24, 14);
  });
}

// Cross-section points on a tapered airfoil. The spoiler occupies the top
// skin between points 3 and 5. Point 6 is the trailing edge.
const section = [
  [0, 0],
  [0.08, 0.76],
  [0.31, 1],
  [0.525, 0.733],
  [0.68, 0.54],
  [0.79, 0.354],
  [1, 0],
  [0.79, -0.169],
  [0.69, -0.25],
  [0.27, -0.44],
  [0.08, -0.39],
  [0, 0],
];
const up = new T.Vector3(0, 1, 0);
const mix = (a, b, t) => a.clone().lerp(b, t);

// Build local quads with independent normals along machined edges.
function faces(origin) {
  const vertices = [],
    uv = [],
    indices = [];
  function quad(a, b, c, d, v0 = 0.5, v1 = 0.5) {
    const i = vertices.length / 3;
    for (const p of d ? [a, b, c, d] : [a, b, c])
      vertices.push(p.x - origin.x, p.y - origin.y, p.z - origin.z);
    uv.push(0, 1 - v0, 1, 1 - v0, 1, 1 - v1);
    indices.push(i, i + 1, i + 2);
    if (d) {
      uv.push(0, 1 - v1);
      indices.push(i, i + 2, i + 3);
    }
  }
  return { quad, vertices, uv, indices };
}

export function airfoils(group, a, { surface, canvasTexture }) {
  const layout = layouts[a.name];
  const moving = [];
  const finish =
    layout &&
    new T.MeshPhongMaterial({
      map: panelTexture(canvasTexture),
      side: T.DoubleSide,
      shininess: 58,
      specular: 0x5f6b74,
    });
  const recess = layout && new T.MeshPhongMaterial({ map: wellTexture(canvasTexture), side: T.DoubleSide });
  const steel = layout && new T.MeshPhongMaterial({ color: 0xc3cbd2, shininess: 70, specular: 0x909da5 });
  const rod = layout && new T.CylinderGeometry(0.7, 1, 1, 8);
  function mesh(f, material, origin, name) {
    const m = surface(group, material, f.vertices, f.uv, f.indices);
    m.position.copy(origin);
    m.name = name;
    return m;
  }

  function spoiler(side, inner, outer, index, bay) {
    const inboard = inner[5].distanceTo(inner[7]),
      outboard = outer[5].distanceTo(outer[7]);
    const depth = (inboard + outboard) / 2;
    const root = inner.slice(3, 6),
      tip = outer.slice(3, 6);
    const floor = (points, width) => points.map((p) => p.clone().addScaledVector(up, -width * 0.34));
    const inside = floor(root, inboard),
      outside = floor(tip, outboard);
    // Recessed well and vertical end walls replace the cut-out, avoiding
    // overlapping polygons even when the panels are fully retracted.
    for (let j = 0; j < 2; j++) {
      bay.quad(inside[j], outside[j], outside[j + 1], inside[j + 1], j * 0.5, (j + 1) * 0.5);
      if (!index) bay.quad(root[j], root[j + 1], inside[j + 1], inside[j]);
      bay.quad(tip[j], tip[j + 1], outside[j + 1], outside[j]);
    }
    bay.quad(root[0], tip[0], outside[0], inside[0]);
    bay.quad(inside[2], outside[2], outer[7], inner[7]);

    const left = root.map((p, i) => mix(p, tip[i], 0.006));
    const right = tip.map((p, i) => mix(p, root[i], 0.006));
    const bottom = (p) => p.clone().addScaledVector(up, -depth * 0.13);
    const pivot = left[0];
    const f = faces(pivot);
    for (let j = 0; j < 2; j++) {
      const l = left[j],
        r = right[j],
        l2 = left[j + 1],
        r2 = right[j + 1];
      const v0 = j ? 0.27 : 0,
        v1 = j ? 0.488 : 0.27;
      f.quad(l, r, r2, l2, v0, v1);
      f.quad(bottom(l), bottom(r), bottom(r2), bottom(l2), 0.51 + v0, 0.51 + v1);
      for (const edge of [left, right]) f.quad(edge[j], edge[j + 1], bottom(edge[j + 1]), bottom(edge[j]));
    }
    for (const end of [0, 2]) f.quad(left[end], right[end], bottom(right[end]), bottom(left[end]));
    const panel = mesh(f, finish, pivot, 'spoiler');
    const flight = layout[1][index],
      ground = layout[2];
    const axis = right[0].clone().sub(pivot).normalize();
    // A small actuator under each panel follows the moving attachment.
    const jack = new T.Mesh(rod, steel);
    jack.name = 'spoiler-actuator';
    group.add(jack);
    const base = mix(inside[2], outside[2], 0.5);
    const pin = bottom(mix(left[1], right[1], 0.5)).sub(pivot);
    const delta = new T.Vector3();
    const radius = depth * 0.19;
    moving.push((s) => {
      const angle = ((flight * s.airbrake + (ground - flight) * s.groundSpoilers) * Math.PI) / 180;
      panel.setRotationFromAxisAngle(axis, -side * angle);
      jack.visible = angle > 0.03;
      if (!jack.visible) return;
      delta.copy(pin).applyQuaternion(panel.quaternion).add(pivot).sub(base);
      jack.position.copy(base).addScaledVector(delta, 0.5);
      jack.scale.set(radius, delta.length(), radius);
      jack.quaternion.setFromUnitVectors(up, delta.normalize());
    });
  }

  // The flap has a separate hinge behind the spoiler. Each piece follows the
  // sweep and dihedral of its own wing section when extended for landing.
  function flap(side, start, end) {
    // Leave a narrow joint at each end, also when both flaps are flush.
    const inner = start.map((p, i) => mix(p, end[i], 0.002));
    const outer = end.map((p, i) => mix(p, start[i], 0.002));
    const pivot = inner[5],
      axis = outer[5].clone().sub(pivot).normalize();
    const f = faces(pivot);
    f.quad(inner[5], outer[5], outer[6], inner[6], 0, 0.488);
    f.quad(inner[7], outer[7], outer[6], inner[6], 0, 0.488);
    f.quad(inner[5], outer[5], outer[7], inner[7]);
    for (const edge of [inner, outer]) f.quad(edge[5], edge[6], edge[7]);
    const panel = mesh(f, finish, pivot, 'flap');
    const chord = inner[5].distanceTo(inner[6]);
    moving.push((s) => {
      panel.setRotationFromAxisAngle(axis, side * 0.19 * s.flaps);
      panel.position.set(
        pivot.x,
        pivot.y - chord * 0.049 * s.flaps,
        pivot.z + chord * (0.006 + 0.081 * s.flaps),
      );
    });
  }

  function foil(side, rows, material, main = false) {
    const slots = main && layout;
    const positions = [],
      uv = [],
      indices = [];
    const origin = new T.Vector3();
    const bay = faces(origin);
    // Retain the original texture locations when adding the hinge stations.
    const xs = rows.map((r) => r[0]);
    const breaks = slots ? slots[0].map((x) => (x * a.span) / 2) : [];
    const stations = [...new Set([...xs, ...breaks])].sort((a, b) => a - b);
    const columns = stations.map((x, i) => {
      const next = Math.max(
        1,
        xs.findIndex((v) => v >= x),
      );
      const t = (x - xs[next - 1]) / (xs[next] - xs[next - 1]);
      const [, y, z, chord, thickness] = rows[next - 1].map((v, j) => v + (rows[next][j] - v) * t);
      const cut = slots && x > breaks[0] && x <= breaks.at(-1);
      return section.map(([v, h], j) => {
        const p = new T.Vector3(side * x, y + h * thickness, z + chord * v);
        positions.push(p.x, p.y, p.z);
        uv.push((next - 1 + t) / (rows.length - 1), 1 - v);
        if (i && j && !(cut && j >= 4 && j <= 7)) {
          const n = section.length,
            k = i * n + j;
          indices.push(k - n - 1, k - n, k, k - n - 1, k, k - 1);
        }
        return p;
      });
    });
    surface(group, material, positions, uv, indices);
    if (!slots) return;
    const panels = breaks.map((x) => columns[stations.indexOf(x)]);
    const kink = slots[0].indexOf(0.31);
    for (let i = 1; i < panels.length; i++) spoiler(side, panels[i - 1], panels[i], i - 1, bay);
    flap(side, panels[0], panels[kink]);
    flap(side, panels[kink], panels.at(-1));
    for (const edge of [panels[0], panels.at(-1)]) bay.quad(edge[5], edge[6], edge[7]);
    mesh(bay, recess, origin, 'spoiler-wells');
  }
  return {
    foil,
    update(s) {
      for (const move of moving) move(s);
    },
  };
}
