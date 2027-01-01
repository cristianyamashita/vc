// The pool table on its own: a small scene with its own renderer, made when a game
// starts and thrown away afterwards, so the city is not drawn meanwhile.
import * as T from 'three';
import { R, glide, pockets, rails, sight, table } from './pool-physics.js';

const { PI, abs, atan, atan2, cos, max, min, sin, tan } = Math;
export const paints = ['#f6f1e4', '#f2c230', '#1f4fa3', '#d2362c', '#5a2f82', '#e67a22', '#1c6b3a', '#7a1f1f', '#15161a'];
const back = 0.047, wide = 0.15, edge = 0.037;

function skin(n) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = 512;
  c.height = 256;
  const paint = paints[n > 8 ? n - 8 : n];
  g.fillStyle = n > 8 ? paints[0] : paint;
  g.fillRect(0, 0, 512, 256);
  if (n > 8) (g.fillStyle = paint), g.fillRect(0, 62, 512, 132);
  if (n) for (const x of [128, 384]) {
    g.fillStyle = paints[0];
    g.beginPath();
    g.arc(x, 128, 36, 0, 2 * PI);
    g.fill();
    g.fillStyle = '#15161a';
    g.font = '700 44px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(n, x, 131);
    if (n === 6 || n === 9) g.fillRect(x - 12, 150, 24, 4);
  } else for (const [x, y] of [[0, 128], [128, 128], [256, 128], [384, 128], [512, 128], [64, 20], [320, 236]]) {
    // Red dots show how the cue ball spins.
    g.fillStyle = '#c8392f';
    g.beginPath();
    g.arc(x, y, 9, 0, 2 * PI);
    g.fill();
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
function grain(draw, size, repeat) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const map = new T.CanvasTexture(c);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(...repeat);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

export function poolView(canvas, { felt = 0x1f6b4d } = {}) {
  const gpu = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(42, 1, 0.03, 30);
  gpu.toneMapping = T.ACESFilmicToneMapping;
  gpu.shadowMap.enabled = true;
  gpu.shadowMap.type = T.PCFSoftShadowMap;
  scene.background = new T.Color(0x14100d);
  scene.fog = new T.Fog(0x14100d, 3.6, 8);

  // What the balls mirror: three lamps in a dark room
  const maker = new T.PMREMGenerator(gpu), around = new T.Scene();
  around.background = new T.Color(0x2a221c);
  for (const x of [-0.9, 0, 0.9]) {
    const lamp = new T.Mesh(new T.BoxGeometry(0.5, 0.05, 0.4), new T.MeshBasicMaterial({ color: new T.Color(0xffedc8).multiplyScalar(9) }));
    lamp.position.set(x, 1.3, 0);
    around.add(lamp);
  }
  const env = maker.fromScene(around, 0.01);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.55;
  maker.dispose();
  scene.add(new T.HemisphereLight(0xfff0da, 0x35281f, 0.5));
  for (const x of [-0.8, 0, 0.8]) {
    const lamp = new T.SpotLight(0xffe6bd, 4.2, 6, 0.95, 0.7, 1.6);
    lamp.position.set(x, 1.35, 0);
    lamp.target.position.set(x * 1.05, 0, 0);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(1024, 1024);
    lamp.shadow.camera.near = 0.3;
    lamp.shadow.bias = -0.0006;
    lamp.shadow.normalBias = 0.002;
    scene.add(lamp, lamp.target);
  }

  const add = (geometry, material, shadow = true) => {
    const o = new T.Mesh(geometry, material);
    o.castShadow = shadow;
    o.receiveShadow = true;
    scene.add(o);
    return o;
  };
  const wool = grain((g, n) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, n, n);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},0.05)`;
      g.fillRect(Math.random() * n, Math.random() * n, 2, 1);
    }
  }, 256, [10, 5]);
  const boards = grain((g, n) => {
    g.fillStyle = '#5b3018';
    g.fillRect(0, 0, n, n);
    for (let i = 0; i < 240; i++) {
      g.strokeStyle = `rgba(${i % 2 ? '25,10,4' : '150,88,48'},${0.06 + Math.random() * 0.13})`;
      g.lineWidth = 0.5 + Math.random() * 2;
      const y = Math.random() * n;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(n / 3, y + 9 * Math.random(), (2 * n) / 3, y - 9 * Math.random(), n, y);
      g.stroke();
    }
  }, 512, [1.4, 1.4]);
  const cloth = new T.MeshStandardMaterial({ color: felt, map: wool, roughness: 0.95, envMapIntensity: 0.3 });
  const wood = new T.MeshPhysicalMaterial({ map: boards, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const dark = new T.MeshStandardMaterial({ color: 0x060606, roughness: 1, envMapIntensity: 0 }), brass = new T.MeshStandardMaterial({ color: 0xc9a062, metalness: 0.9, roughness: 0.3 });
  const chalk = new T.MeshStandardMaterial({ color: 0xd9dcd2, roughness: 1 });

  const X = table.x + back, Z = table.z + back;
  add(new T.PlaneGeometry(2 * X + 0.1, 2 * Z + 0.1).rotateX(-PI / 2), cloth, false);
  // The frame around the cushions, cut out where the pockets are
  const frame = new T.Shape(), hole = new T.Path(), OX = table.x + wide, OZ = table.z + wide, r = 0.05;
  frame.moveTo(-OX + r, -OZ).lineTo(OX - r, -OZ).quadraticCurveTo(OX, -OZ, OX, -OZ + r).lineTo(OX, OZ - r).quadraticCurveTo(OX, OZ, OX - r, OZ)
    .lineTo(-OX + r, OZ).quadraticCurveTo(-OX, OZ, -OX, OZ - r).lineTo(-OX, -OZ + r).quadraticCurveTo(-OX, -OZ, -OX + r, -OZ);
  // Around the hole from pocket to pocket: each one as an arc outside the cloth
  const loop = [[-1, -1], [0, -1], [1, -1], [1, 1], [0, 1], [-1, 1]];
  const arcs = loop.map(([i, k]) => {
    const o = pockets.find((q) => q.i === i && q.k === k), along = Math.sqrt(o.r ** 2 - (Z - abs(o.z)) ** 2), down = i && Math.sqrt(o.r ** 2 - (X - abs(o.x)) ** 2);
    // Where the circle crosses the cloth on its long side and, in a corner, on the short one
    const long = [o.x - (i || k) * along, k * Z], other = i ? [i * X, o.z - k * down] : [o.x + k * along, k * Z];
    const [enter, leave] = i ? (i * k > 0 ? [other, long] : [long, other]) : [other, long], out = atan2(k, i);
    const turnOf = ([x, z]) => { const a = atan2(z - o.z, x - o.x) - out; return out + atan2(sin(a), cos(a)); };
    const a0 = turnOf(enter), a1 = turnOf(leave);
    return { o, at: (n, r) => { const a = a0 + ((a1 - a0) * n) / 20; return [o.x + r * cos(a), o.z + r * sin(a)]; } };
  });
  arcs.forEach(({ o, at }, n) => { for (let i = 0; i <= 20; i++) n || i ? hole.lineTo(...at(i, o.r)) : hole.moveTo(...at(i, o.r)); });
  hole.closePath();
  frame.holes.push(hole);
  const flat = (shape, high, bevel) => new T.ExtrudeGeometry(shape, { depth: high, bevelEnabled: !!bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 20 }).rotateX(PI / 2);
  add(flat(frame, 0.13, 0.006), wood).position.y = edge;
  add(new T.BoxGeometry(2 * OX - 0.16, 0.22, 2 * OZ - 0.16), wood).position.y = -0.24;
  for (const x of [-1, 1]) for (const z of [-1, 1]) add(new T.CylinderGeometry(0.075, 0.05, 0.62, 20), wood).position.set(x * (OX - 0.2), -0.55, z * (OZ - 0.2));
  for (const o of pockets) {
    const disc = add(new T.CircleGeometry(o.r, 32).rotateX(-PI / 2), dark, false);
    disc.position.set(o.x, 0.0006, o.z);
  }
  for (const { o, at } of arcs) {
    const path = new T.CatmullRomCurve3(Array.from({ length: 21 }, (_, i) => { const [x, z] = at(i, o.r + 0.003); return new T.Vector3(x, edge + 0.007, z); }));
    add(new T.TubeGeometry(path, 30, 0.0045, 8), brass);
  }
  for (const line of rails) {
    const shape = new T.Shape(line.map(([x, z]) => new T.Vector2(x, z)));
    add(flat(shape, 0.033, 0.0015), cloth).position.y = 0.0345;
  }
  // Diamonds on the frame, the line of the break and its spots
  const jewel = new T.CircleGeometry(0.006, 4).rotateX(-PI / 2);
  for (let i = -3; i <= 3; i++) for (const k of [-1, 1]) {
    if (i) add(jewel, chalk, false).position.set((i * table.x) / 4, edge + 0.0066, k * (table.z + 0.1));
    if (abs(i) < 2) add(jewel, chalk, false).position.set(k * (table.x + 0.1), edge + 0.0066, (i * table.z) / 2);
  }
  const faint = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22 });
  add(new T.PlaneGeometry(0.003, 2 * table.z).rotateX(-PI / 2), faint, false).position.set(-table.x / 2, 0.0007, 0);
  add(new T.CircleGeometry(0.007, 16).rotateX(-PI / 2), faint, false).position.set(table.x / 2, 0.0007, 0);
  const ground = add(new T.PlaneGeometry(14, 14).rotateX(-PI / 2), new T.MeshStandardMaterial({ color: 0x4a3626, map: boards.clone(), roughness: 0.6, envMapIntensity: 0.3 }), false);
  ground.material.map.repeat.set(9, 9);
  ground.position.y = -0.86;

  const sphere = new T.SphereGeometry(R, 40, 28), balls = [];
  for (let n = 0; n < 16; n++) {
    const o = add(sphere, new T.MeshPhysicalMaterial({ map: skin(n), roughness: 0.16, clearcoat: 0.7, clearcoatRoughness: 0.05 }));
    o.quaternion.setFromEuler(new T.Euler(n * 1.3, n * 2.1, n * 0.7));
    balls.push(o);
  }
  const cue = new T.Group(), stick = (a, b, from, to, material) => {
    const o = new T.Mesh(new T.CylinderGeometry(a, b, to - from, 18).rotateZ(PI / 2), material);
    o.position.x = -(from + to) / 2;
    o.castShadow = true;
    cue.add(o);
  };
  const plain = (color, roughness = 0.35) => new T.MeshStandardMaterial({ color, roughness });
  stick(0.0062, 0.0062, 0, 0.012, plain(0x3b6fa8, 0.9)), stick(0.0064, 0.0062, 0.012, 0.035, plain(0xf0ead9)), stick(0.0115, 0.0064, 0.035, 0.8, plain(0xd9b077)), stick(0.0118, 0.0115, 0.8, 0.82, brass), stick(0.0145, 0.0118, 0.82, 1.44, plain(0x241510, 0.25));
  // The cylinders point along +x: the narrow end has to be the tip.
  scene.add(cue);
  const glow = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false });
  const line = () => { const o = new T.Mesh(new T.PlaneGeometry(1, 0.004).rotateX(-PI / 2).translate(0.5, 0, 0), glow); o.renderOrder = 2; scene.add(o); return o; };
  const way = line(), course = line(), leave = line(), ghost = new T.Mesh(new T.RingGeometry(R - 0.003, R, 40).rotateX(-PI / 2), glow);
  scene.add(ghost);
  const lay = (o, x, z, a, long) => { o.visible = long > 0.004; o.position.set(x, 0.002, z); o.rotation.y = -a; o.scale.x = max(0.001, long); };

  const turn = new T.Quaternion(), axis = new T.Vector3(), eye = new T.Vector3(0, 2, 0.01), look = new T.Vector3(), wishEye = new T.Vector3(), wishLook = new T.Vector3();
  const up = new T.Vector3(0, 1, 0), wishUp = new T.Vector3(), ray = new T.Raycaster(), floor = new T.Plane(new T.Vector3(0, 1, 0), -R), spot = new T.Vector3();
  let W = 0, H = 0, fresh = true;
  return {
    spin(state, dt) {
      for (const b of state) {
        const w = Math.hypot(b.wx, b.wy, b.wz);
        if (b.down || !w) continue;
        balls[b.n].quaternion.premultiply(turn.setFromAxisAngle(axis.set(b.wx / w, b.wy / w, b.wz / w), w * dt));
      }
    },
    // Where a point of the screen is on the table
    point(e) {
      const box = canvas.getBoundingClientRect();
      ray.setFromCamera(new T.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), camera);
      return ray.ray.intersectPlane(floor, spot) && { x: spot.x, z: spot.z };
    },
    // `aim`: { angle, pull, across, up } while somebody aims, and nothing otherwise
    draw({ state, aim, guide, overhead, angle, tilt, follow, delta }) {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (w !== W || h !== H) {
        W = w;
        H = h;
        gpu.setPixelRatio(min(2, devicePixelRatio));
        gpu.setSize(w, h, false);
        camera.aspect = w / max(1, h);
        camera.updateProjectionMatrix();
      }
      for (const b of state) {
        const o = balls[b.n];
        if (b.down) {
          b.fell = (b.fell ?? 0) + delta;
          const hole = pockets[b.hole];
          o.visible = !!hole && b.fell < 0.45;
          if (!o.visible) continue;
          const k = min(1, b.fell / 0.16);
          o.position.set(b.x + (hole.x - b.x) * k, R - 4.9 * b.fell ** 2 * 1.2, b.z + (hole.z - b.z) * k);
        } else {
          delete b.fell;
          o.visible = true;
          o.position.set(b.x, R, b.z);
        }
      }
      const q = state[0], c = cos(angle), s = sin(angle);
      cue.visible = !!aim;
      way.visible = course.visible = leave.visible = ghost.visible = false;
      if (aim) {
        // Over the cushion behind the ball
        const behind = min(c > 0.01 ? (q.x + table.x) / c : c < -0.01 ? (q.x - table.x) / c : 9, s > 0.01 ? (q.z + table.z) / s : s < -0.01 ? (q.z - table.z) / s : 9);
        const pitch = max(0.055, min(0.5, atan(0.038 / max(0.05, behind - 0.02)))), away = R + 0.012 + aim.pull, x = aim.across * R, y = aim.up * R;
        cue.position.set(q.x - s * x - c * cos(pitch) * away, R + y + sin(pitch) * away, q.z + c * x - s * cos(pitch) * away);
        cue.rotation.set(0, -angle, -pitch, 'YXZ');
        if (guide) {
          const seen = sight(state, angle);
          lay(way, q.x + c * R, q.z + s * R, angle, seen.far - R);
          ghost.visible = true;
          ghost.position.set(seen.x, 0.002, seen.z);
          if (seen.course !== undefined) {
            const hit = state[seen.ball], full = cos(seen.course - angle), side = Math.sign(sin(angle - seen.course)) || 1, turnTo = seen.course + (side * PI) / 2;
            lay(course, hit.x + cos(seen.course) * R, hit.z + sin(seen.course) * R, seen.course, 0.05 + 0.34 * full);
            lay(leave, seen.x, seen.z, turnTo, 0.3 * (1 - full * full) ** 0.5);
          }
        }
      }
      // ------------------------------------------------------------ Camera
      const half = tan((camera.fov * PI) / 360), ease = fresh ? 1e9 : 5;
      if (overhead) {
        // The long side of the table goes along the long side of the screen.
        const upright = camera.aspect < 1, long = OX + 0.06, short = OZ + 0.2;
        wishEye.set(0, max((upright ? short : long) / (half * camera.aspect), (upright ? long : short) / half), 0.001);
        wishLook.set(0, 0, 0);
        wishUp.set(upright ? 1 : 0, 0, upright ? 0 : -1);
      } else {
        const d = (follow ? 1.25 : 1.9) * (camera.aspect < 1 ? 1.35 : 1), lift = follow ? tilt : 0.72;
        const px = follow ? q.x : 0, pz = follow ? q.z : 0;
        wishEye.set(px - c * d * cos(lift), R + d * sin(lift), pz - s * d * cos(lift));
        wishLook.set(px + c * (follow ? 0.45 : 0.1), 0, pz + s * (follow ? 0.45 : 0.1));
        wishUp.set(0, 1, 0);
      }
      const rate = follow && !overhead ? 11 : ease;
      for (const axisName of ['x', 'y', 'z']) {
        eye[axisName] = fresh ? wishEye[axisName] : glide(eye[axisName], wishEye[axisName], rate, delta);
        look[axisName] = fresh ? wishLook[axisName] : glide(look[axisName], wishLook[axisName], rate, delta);
        up[axisName] = fresh ? wishUp[axisName] : glide(up[axisName], wishUp[axisName], rate, delta);
      }
      fresh = false;
      camera.position.copy(eye);
      camera.up.copy(up).normalize();
      camera.lookAt(look);
      gpu.render(scene, camera);
    },
    dispose() {
      scene.traverse((o) => {
        o.geometry?.dispose();
        if (o.material) o.material.map?.dispose(), o.material.dispose();
        o.shadow?.map?.dispose();
      });
      env.dispose();
      gpu.dispose();
      gpu.forceContextLoss();
    },
  };
}
