// The quilt over somebody in bed. Everything is in metres from the middle of their
// hips on the mattress: +x towards the feet, y up. `quilt` comes from places.js or
// house-plan.js, the height of the mattress is `seat`.
import * as T from 'three';

const { abs, max, min, sin } = Math;
const smooth = (v) => { const t = min(1, max(0, v)); return t * t * (3 - 2 * t); };
// How high the cloth is over the middle of the body, from the chest to past the toes
const ridge = [[-0.4, 0.33], [-0.22, 0.335], [0, 0.325], [0.25, 0.315], [0.5, 0.29], [0.75, 0.25], [0.9, 0.285], [1, 0.285], [1.06, 0.2], [1.11, 0.05]];
const high = (x) => {
  const i = ridge.findIndex(([u], k) => k && (u >= x || k === ridge.length - 1)), [a, p] = ridge[i - 1], [b, q] = ridge[i];
  return p + (q - p) * smooth((x - a) / (b - a));
};
const from = ridge[0][0], to = ridge.at(-1)[0], flat = 0.05, fold = 0.2;
const shapes = new Map();
let material;

// A wide skirt or a blazer comes up to the cloth. Its depth is that of something 10 cm
// closer to the camera, so they stay under it, but not at the edge below the chin.
function cloth() {
  const made = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: T.DoubleSide });
  made.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 closer = projectionMatrix * (mvPosition + vec4(0., 0., .1 * smoothstep(${from.toFixed(2)}, ${(from + 0.12).toFixed(2)}, position.x), 0.));
      gl_Position.z = closer.z / closer.w * gl_Position.w;`);
  };
  return made;
}

function shape(wide, color) {
  const key = wide.toFixed(2) + ':' + color;
  if (shapes.has(key)) return shapes.get(key);
  const long = 44, across = 32, position = [], paint = [], index = [];
  const cloth = new T.Color(color), lining = new T.Color(color).lerp(new T.Color(0xffffff), 0.72);
  for (let i = 0; i <= long; i++) for (let j = 0; j <= across; j++) {
    // The first two rows turn the edge at the chest down and under.
    const x = from + ((to - from) * max(0, i - 2)) / (long - 2), z = ((j / across) * 2 - 1) * wide, side = abs(z);
    // Over the body, down to the arms and from there to the mattress
    const body = 1 - smooth((side - 0.17) / 0.14), arm = (1 - smooth((side - (wide - 0.14)) / 0.13)) * (1 - smooth((x - 0.16) / 0.3));
    const top = high(x), over = flat + (top - flat) * max(body, 0.62 * arm);
    const crease = 0.006 * sin(x * 17 + z * 9) + 0.005 * sin(z * 26 - x * 7), turned = x < from + fold && i > 1 ? 0.014 : 0;
    const y = max(flat - 0.012, over + crease * smooth((over - flat) / 0.1) + turned);
    position.push(x + (i === 0 ? 0.035 : 0), i === 0 ? max(flat - 0.02, y - 0.05) : i === 1 ? y - 0.012 : y, z);
    const { r, g, b } = x < from + fold ? lining : cloth;
    paint.push(r, g, b);
  }
  for (let i = 0; i < long; i++) for (let j = 0; j < across; j++) {
    const a = i * (across + 1) + j, b = a + across + 1;
    index.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(paint, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  shapes.set(key, geometry);
  return geometry;
}

// Puts the quilt over the person `g`, or takes it away. `on` is where they lie.
export function coverUp(g, on, chosen) {
  const quilt = on?.covered && on.quilt, { cover } = g.userData;
  const color = chosen ?? quilt?.color, key = quilt && quilt.wide + ':' + color;
  if (cover && cover.name !== key) {
    cover.removeFromParent();
    delete g.userData.cover;
  }
  if (!quilt) return;
  let mesh = g.userData.cover;
  if (!mesh) {
    material ??= cloth();
    mesh = g.userData.cover = new T.Mesh(shape(quilt.wide, color), material);
    mesh.name = key;
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
  }
  // People are not all of the same size, beds are: only the length follows the legs.
  const size = g.scale.y || 1;
  mesh.scale.set(1, 1 / size, 1 / size);
  mesh.position.y = on.seat / size;
}
