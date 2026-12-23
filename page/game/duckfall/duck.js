import * as T from 'three';

const rubber = (color, roughness = 0.32, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });
const yellow = rubber(0xffba00);
yellow.emissive.set(0x7f3400);
const orange = rubber(0xff5800);
orange.emissive.set(0x641800);
const ink = rubber(0x100e23, 0.25);
const white = new T.MeshBasicMaterial({ color: 0xffffff });
const sphere = new T.SphereGeometry(1, 16, 10);
const templates = [];
let toy;

function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const part = new T.Mesh(geometry, material);
  part.position.set(x, y, z);
  part.castShadow = true;
  parent.add(part);
  return part;
}

function oval(parent, material, x, y, z, rx, ry, rz) {
  const part = mesh(parent, sphere, material, x, y, z);
  part.scale.set(rx, ry, rz);
  return part;
}

// One continuous surface from the flat base through the neck to the head.
// Each section gives half width, height, front, back and lift at the tail.
function body() {
  const sections = [
    [0, -0.85, -0.1, -0.1, 0],
    [0.49, -0.85, 0.5, -0.65, 0],
    [0.61, -0.77, 0.64, -0.77, 0.04],
    [0.72, -0.53, 0.74, -0.87, 0.23],
    [0.7, -0.34, 0.72, -0.96, 0.42],
    [0.61, -0.22, 0.68, -0.89, 0.34],
    [0.49, -0.15, 0.65, -0.67, 0.12],
    [0.46, -0.11, 0.68, -0.41, 0.02],
    [0.53, -0.02, 0.76, -0.32, 0],
    [0.62, 0.15, 0.82, -0.38, 0],
    [0.63, 0.34, 0.81, -0.39, 0],
    [0.55, 0.57, 0.73, -0.31, 0],
    [0.36, 0.75, 0.55, -0.13, 0],
    [0.18, 0.83, 0.38, 0.04, 0],
    [0, 0.85, 0.21, 0.21, 0],
  ];
  const curve = new T.CubicInterpolant(
    sections.map((_, i) => i),
    sections.flat(),
    5,
  );
  const positions = [],
    indices = [];
  const sides = 40;
  for (let row = 0; row <= (sections.length - 1) * 3; row++) {
    const [radius, y, front, back, lift] = curve.evaluate(row / 3);
    for (let j = 0; j < sides; j++) {
      const angle = (j * Math.PI * 2) / sides;
      const c = Math.cos(angle);
      const tail = Math.max(0, -c) ** 5;
      positions.push(
        Math.sin(angle) * radius * (1 - lift * tail),
        Math.max(-0.85, y + lift * tail),
        (front + back + c * (front - back)) * 0.5,
      );
      if (row) {
        const a = row * sides + j,
          b = row * sides + ((j + 1) % sides);
        indices.push(a - sides, b - sides, a, b - sides, b, a);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function sculpt(geometry, shape) {
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...shape(p.getX(i), p.getY(i), p.getZ(i)));
  geometry.computeVertexNormals();
  return geometry;
}

function bill(duck) {
  // A wider upper bill curls up at the corners of the smile.
  for (const [width, height, radius, color] of [
    [0.255, -0.059, 0.065, orange],
    [0.284, -0.015, 0.058, rubber(0x740f08)],
    [0.321, 0.047, 0.075, orange],
  ]) {
    const g = sculpt(new T.SphereGeometry(1, 28, 14), (x, y, z) => [
      x * (width - z * 0.058),
      y * radius + x * x * 0.065 + height * (1 - x * x * 0.75) - z * 0.038,
      z * (height > 0 ? 0.214 : 0.183),
    ]);
    mesh(duck, g, color, 0, 0.054, 0.815);
  }
}

function crown(duck) {
  const hat = new T.Group();
  hat.position.set(-0.08, 0.8, 0.2);
  hat.rotation.z = 0.16;
  duck.add(hat);
  const gold = rubber(0xffa308, 0.21, 0.48);
  const shell = sculpt(new T.CylinderGeometry(0.335, 0.26, 1, 60, 1, true), (x, y, z) => {
    const peak = Math.abs(Math.cos(Math.atan2(x, z) * 2.5)) ** 5;
    return [x, (y + 0.5) * (0.132 + peak * 0.2) - 0.035, z];
  });
  gold.side = T.DoubleSide;
  gold.emissive.set(0x682400);
  mesh(hat, shell, gold);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4;
    oval(hat, gold, 0.335 * Math.sin(a), 0.297, 0.335 * Math.cos(a), 0.04, 0.04, 0.04);
  }
  mesh(hat, new T.TorusGeometry(0.27, 0.034, 8, 32), gold).rotation.x = Math.PI / 2;
  mesh(hat, new T.OctahedronGeometry(0.091), rubber(0xf00043, 0.15), 0, 0.1, 0.303).scale.set(0.82, 1, 0.62);
}

function sailor(duck) {
  const hat = new T.Group();
  hat.position.set(0.04, 0.8, 0.19);
  hat.rotation.z = -0.12;
  duck.add(hat);
  const cloth = rubber(0xfffcf1),
    blue = rubber(0x153a95);
  oval(hat, cloth, 0, 0.108, 0, 0.477, 0.151, 0.477);
  mesh(hat, new T.CylinderGeometry(0.405, 0.345, 0.14, 36), blue);
  oval(hat, blue, 0, 0.255, 0, 0.069, 0.041, 0.069);
  mesh(hat, new T.TorusGeometry(0.06, 0.02, 6, 16), cloth, 0, 0.003, 0.382);
}

function glasses(duck) {
  const lens = rubber(0x1b2c5a, 0.11, 0.62);
  for (const side of [-1, 1]) {
    const frame = new T.Group();
    duck.add(frame);
    frame.position.set(0.326 * side, 0.355, 0.757);
    frame.rotation.y = side * 0.42;
    oval(frame, ink, 0, 0, 0, 0.289, 0.231, 0.058);
    oval(frame, lens, 0, 0, 0.03, 0.246, 0.189, 0.052);
    oval(frame, white, -0.107, 0.067, 0.078, 0.017, 0.077, 0.007).rotation.z = -0.58;
    oval(duck, ink, side * 0.593, 0.383, 0.432, 0.046, 0.043, 0.299).rotation.y = -side * 0.31;
  }
  oval(duck, ink, 0, 0.387, 0.845, 0.144, 0.039, 0.035);
}

function baseModel() {
  const duck = new T.Group();
  mesh(duck, body(), yellow);
  bill(duck);
  const wing = sculpt(new T.SphereGeometry(1, 24, 14), (x, y, z) => [
    x * 0.153 - z * z * 0.145,
    y * 0.204 * (1 + z * 0.38) - 0.073 * z,
    z * 0.47,
  ]);
  for (const side of [-1, 1]) {
    mesh(duck, wing, yellow, side * 0.659, -0.448, -0.071).scale.x = side;
  }
  return duck;
}

function model(style) {
  const duck = (toy ??= baseModel()).clone();
  if (style === 1) {
    glasses(duck);
    return duck;
  }
  for (const side of [-1, 1]) {
    const eye = new T.Group();
    eye.name = 'eye' + side;
    eye.position.set(side * 0.326, 0.323, 0.729);
    eye.rotation.y = side * 0.51;
    duck.add(eye);
    oval(eye, ink, 0, 0, 0, 0.112, 0.132, 0.065);
    oval(eye, white, -0.032, 0.048, 0.056, 0.033, 0.033, 0.015);
  }
  if (style === 0) crown(duck);
  if (style === 2) sailor(duck);
  return duck;
}

export function createDuck(style = 0) {
  const duck = (templates[style] ??= model(style)).clone();
  const eyes = duck.children.filter((part) => part.name.startsWith('eye'));
  duck.userData.animate = (t) => {
    const blink = Math.min(1, Math.abs(((t + style + 0.8) % 3.6) - 1.8) * 14);
    for (const eye of eyes) eye.scale.y = 0.075 + blink * 0.925;
  };
  return duck;
}
