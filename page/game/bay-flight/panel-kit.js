import * as T from 'three';
import { canvasTexture } from './aircraft.js';

// Millimetres in the captain's view. X runs right, Y down the panel, Z towards
// the pilot. The reference plane is 1 m away. All depths refer to the front face.
const vector = ([x, y, z]) => new T.Vector3(x, -y, z);
export function panelKit(scene) {
  const fixed = new T.Group(),
    moving = new T.Group(),
    actions = new T.Group();
  const controls = new T.Group();
  moving.add(controls);
  scene.add(fixed, moving, actions);
  actions.visible = false;
  const displays = [],
    materials = new Map(),
    faces = [],
    lit = [],
    targets = [];
  const metal = (color) => {
    if (!materials.has(color))
      materials.set(color, new T.MeshPhongMaterial({ color, shininess: 23, specular: 0x22262a }));
    return materials.get(color);
  };
  function group(x, y, z, parent = moving) {
    const g = new T.Group();
    g.position.set(x, -y, z);
    parent.add(g);
    return g;
  }
  function mesh(geo, color, x, y, z, parent = fixed) {
    const m = new T.Mesh(geo, color.isMaterial ? color : metal(color));
    m.position.set(x, -y, z);
    parent.add(m);
    return m;
  }
  function slab(x, y, z, w, h, depth, color, r = 0, parent = fixed) {
    if (!r) return mesh(new T.BoxGeometry(w, h, depth), color, x, y, z - depth / 2, parent);
    const b = Math.min(depth * 0.24, r * 0.37, 3),
      u = w / 2 - b,
      v = h / 2 - b;
    r = Math.min(u, v, r - b);
    const shape = new T.Shape();
    shape.moveTo(-u + r, v);
    shape.lineTo(u - r, v);
    shape.quadraticCurveTo(u, v, u, v - r);
    shape.lineTo(u, -v + r);
    shape.quadraticCurveTo(u, -v, u - r, -v);
    shape.lineTo(-u + r, -v);
    shape.quadraticCurveTo(-u, -v, -u, -v + r);
    shape.lineTo(-u, v - r);
    shape.quadraticCurveTo(-u, v, -u + r, v);
    const geo = new T.ExtrudeGeometry(shape, {
      depth: depth - 2 * b,
      bevelSize: b,
      bevelThickness: b,
      bevelSegments: 2,
      curveSegments: 3,
    });
    return mesh(geo, color, x, y, z - depth + b, parent);
  }
  function barrel(x, y, z, r, depth, color, parent = fixed, segments = 24, base = r) {
    const obj = mesh(new T.CylinderGeometry(r, base, depth, segments), color, x, y, z - depth / 2, parent);
    obj.rotation.x = Math.PI / 2;
    return obj;
  }
  function ring(x, y, z, r, thickness, color, parent = fixed) {
    return mesh(new T.TorusGeometry(r, thickness, 6, 48), color, x, y, z, parent);
  }
  // Raised pointers cast a small contact shadow on the dial. They rotate
  // around the spindle at a different depth from the painted scale.
  function pointers(x, y, diameter, kind) {
    if (['turn', 'hdg', 'att'].includes(kind)) return;
    const u = diameter / 180;
    const hand = (length, width, z) => {
      const points = [
        [0, length],
        [-width, length * 0.71],
        [-width, -14],
        [width, -14],
        [width, length * 0.71],
      ];
      const shape = new T.Shape(points.map(([dx, dy]) => new T.Vector2(dx * u, dy * u)));
      const geo = new T.ExtrudeGeometry(shape, {
        depth: 0.8,
        bevelSegments: 1,
        bevelSize: 0.23,
        bevelThickness: 0.2,
      });
      const color = kind === 'clock' ? 0xffbf3d : 0xf2f7ff;
      const mat = new T.MeshPhongMaterial({ color, emissive: color, emissiveIntensity: 0.43, shininess: 45 });
      const pointer = mesh(geo, mat, x, y, z, moving);
      const shadow = mesh(
        new T.ShapeGeometry(shape),
        new T.MeshBasicMaterial({
          color: 0,
          transparent: true,
          opacity: 0.57,
          depthWrite: false,
        }),
        x + 1,
        y + 1.7,
        14.65,
        moving,
      );
      return (angle) => {
        pointer.rotation.z = shadow.rotation.z = -angle;
      };
    };
    const main = hand(76, kind === 'clock' ? 1.7 : kind === 'alt' ? 2.55 : 3.05, 17.8);
    const short = kind === 'alt' ? hand(47, 5, 16) : null;
    barrel(x, y, 20.3, 8 * u, 6, 0x909da5);
    barrel(x, y, 21, 5.8 * u, 1.5, 0x14191e);
    barrel(x, y, 21.7, 2.6 * u, 1.3, 0x74818b);
    return (longAngle, shortAngle) => {
      main(longAngle);
      short?.(shortAngle);
    };
  }
  function beam(a, b, w, depth, color, parent = fixed, round = false) {
    const p = vector(a),
      q = vector(b),
      dir = q.clone().sub(p);
    const m = round
      ? mesh(new T.CylinderGeometry(w / 2, w / 2, dir.length(), 12), color, 0, 0, 0, parent)
      : mesh(new T.BoxGeometry(w, dir.length(), depth), color, 0, 0, 0, parent);
    m.position.copy(p).lerp(q, 0.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
    return m;
  }
  function tube(points, r, color, parent = fixed) {
    const curve = new T.CatmullRomCurve3(points.map(vector));
    return mesh(new T.TubeGeometry(curve, points.length * 4, r, 10, false), color, 0, 0, 0, parent);
  }
  function bolt(x, y, z, r = 3.6, parent = fixed) {
    barrel(x, y, z, r, 2, 0x1e252c, parent, 10, r * 1.15);
    barrel(x, y, z + 1, r * 0.77, 1, 0x889198, parent, 10);
    slab(x, y, z + 1.1, r * 1.22, r * 0.38, 0.5, 0x222931, 0, parent).rotation.z = Math.sin(x * 2 + y) * 2;
  }
  function bolts(x, y, z, w, h, r = 3.6) {
    for (const side of [-1, 1]) for (const top of [-1, 1]) bolt(x + (side * w) / 2, y + (top * h) / 2, z, r);
  }
  // A visible display has its own map and shares the deck's frame clock.
  // No redraws or texture uploads are needed when the simulation is paused.
  function face(
    x,
    y,
    z,
    w,
    h,
    draw,
    {
      width = w,
      height = h,
      scale = 2,
      live = false,
      lit: emissive = false,
      transparent = false,
      parent = moving,
    } = {},
  ) {
    const map = canvasTexture(Math.ceil(width * scale), Math.ceil(height * scale), () => {});
    const ctx = map.image.getContext('2d');
    ctx.setTransform(map.image.width / width, 0, 0, map.image.height / height, 0, 0);
    const mat =
      live || emissive
        ? new T.MeshBasicMaterial({ map, transparent })
        : new T.MeshPhongMaterial({ map, transparent, specular: 0x121417, shininess: 12 });
    const item = mesh(new T.PlaneGeometry(w, h), mat, x, y, z, parent);
    const update = (d) => {
      ctx.save();
      if (transparent) ctx.clearRect(0, 0, width, height);
      draw(ctx, d, width, height);
      ctx.restore();
      map.needsUpdate = true;
    };
    if (live) displays.push(update);
    else update();
    if (live || emissive) faces.push(mat);
    return item;
  }
  function lamp(x, y, z, w, h, on, parent = moving) {
    const mat = new T.MeshBasicMaterial({ color: 0x141f22 });
    const bulb = slab(x, y, z, w, h, 2, mat, Math.min(h * 0.4, 2), parent);
    lit.push((d, level) => {
      const active = on(d);
      mat.color.setHex(active || 0x172329).multiplyScalar(active ? level : 0.66);
    });
    return bulb;
  }
  // Mount the complete subassembly including its controls, screens and
  // picking planes at the same rake. The bezel and face stay coplanar.
  function mount(x, y, z, angle, tilt, build) {
    const parents = [fixed, moving, actions],
      offsets = parents.map((p) => p.children.length);
    build();
    parents.forEach((parent, i) => {
      const parts = parent.children.slice(offsets[i]);
      if (!parts.length) return;
      const pivot = group(x, y, z, parent),
        origin = group(-x, -y, -z, pivot);
      pivot.rotation.set(tilt, angle, 0, 'YXZ');
      origin.add(...parts);
    });
  }
  // Test the full rectangle in its own coordinates, including a moving or
  // tilted assembly. This also avoids misses on a shared triangle diagonal
  // through the exact centre of a knob.
  const ray = new T.Ray(),
    inverse = new T.Matrix4(),
    point = new T.Vector3();
  const surface = new T.Plane(new T.Vector3(0, 0, 1), 0);
  function intersect(raycaster, hits) {
    ray.copy(raycaster.ray).applyMatrix4(inverse.copy(this.matrixWorld).invert());
    if (ray.direction.z >= 0 || !ray.intersectPlane(surface, point)) return;
    if (Math.abs(point.x) > this.userData.w / 2 || Math.abs(point.y) > this.userData.h / 2) return;
    const distance = point.applyMatrix4(this.matrixWorld).distanceTo(raycaster.ray.origin);
    hits.push({ distance, object: this });
  }
  function hit(id, x, y, z, w, h, extra = {}, parent = actions) {
    const target = group(x, y, z, parent);
    target.userData = { id, w, h, ...extra };
    target.raycast = intersect;
    targets.push(target);
  }
  function update(d, level) {
    for (const fn of displays) fn(d);
    for (const m of faces) m.color.setScalar(level);
    for (const fn of lit) fn(d, level);
  }
  return {
    fixed,
    moving,
    controls,
    targets,
    mount,
    group,
    mesh,
    slab,
    barrel,
    ring,
    pointers,
    beam,
    tube,
    bolt,
    bolts,
    face,
    lamp,
    hit,
    update,
  };
}

// Batch the static trim, screws and bezels into a single coloured mesh. Keep
// displays, interactive parts and lamps separate so only their state changes.
export function batchSolids(parent) {
  parent.updateWorldMatrix(true, true);
  const inverse = parent.matrixWorld.clone().invert();
  const items = [];
  let count = 0,
    indexCount = 0;
  parent.traverse((o) => {
    if (!o.isMesh || !o.material.isMeshPhongMaterial || o.material.map) return;
    items.push(o);
    count += o.geometry.attributes.position.count;
    indexCount += o.geometry.index?.count ?? o.geometry.attributes.position.count;
  });
  if (items.length < 2) return;
  const positions = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const normals = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const colors = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const indices = count > 65535 ? new Uint32Array(indexCount) : new Uint16Array(indexCount);
  const p = new T.Vector3(),
    transform = new T.Matrix4(),
    normal = new T.Matrix3();
  let v = 0,
    k = 0;
  for (const item of items) {
    const { attributes, index } = item.geometry;
    transform.multiplyMatrices(inverse, item.matrixWorld);
    normal.getNormalMatrix(transform);
    const { r, g, b } = item.material.color;
    for (let i = 0; i < attributes.position.count; i++) {
      p.fromBufferAttribute(attributes.position, i).applyMatrix4(transform);
      positions.setXYZ(v + i, p.x, p.y, p.z);
      p.fromBufferAttribute(attributes.normal, i).applyNormalMatrix(normal);
      normals.setXYZ(v + i, p.x, p.y, p.z);
      colors.setXYZ(v + i, r, g, b);
    }
    if (index) for (const i of index.array) indices[k++] = v + i;
    else for (let i = 0; i < attributes.position.count; i++) indices[k++] = v + i;
    v += attributes.position.count;
    item.removeFromParent();
    item.geometry.dispose();
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', positions);
  geometry.setAttribute('normal', normals);
  geometry.setAttribute('color', colors);
  geometry.setIndex(new T.BufferAttribute(indices, 1));
  const coat = new T.MeshPhongMaterial({ vertexColors: true, shininess: 25, specular: 0x202429 });
  // Powder-coated metal, with a little surface grain and soft falloff
  // beneath the overhang. Material coordinates stay fixed as the head turns.
  coat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 localPanel;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
       #include <begin_vertex>
       localPanel = position;
    `,
      );
    shader.fragmentShader =
      'varying vec3 localPanel;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
       #include <color_fragment>
       vec3 P=localPanel;
       vec3 hash3=fract(floor(P*.81)*vec3(.1031,.1030,.0973));
       hash3+=dot(hash3, hash3.yzx + 33.33);
       float grit = fract((hash3.x + hash3.y) * hash3.z);
       float shadow = .34*(1.-smoothstep(0.,68.,abs(-P.y-153.)))+
                      .24*(1.-smoothstep(0.,36.,abs(-P.y-55.)));
       float wash=1.-.22*smoothstep(320.,860.,abs(P.x));
       diffuseColor.rgb *= (.955+grit*.09)*wash*(1.-shadow);
    `,
      );
  };
  const solid = new T.Mesh(geometry, coat);
  solid.receiveShadow = solid.castShadow = true;
  parent.add(solid);
}

export function disposePanel(scene) {
  const used = new Set();
  scene.traverse((o) => {
    if (o.geometry) used.add(o.geometry);
    if (o.material) {
      used.add(o.material);
      if (o.material.map) used.add(o.material.map);
    }
  });
  used.forEach((resource) => resource.dispose());
  scene.clear();
}
