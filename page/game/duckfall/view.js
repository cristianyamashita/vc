import * as T from 'three';
import { lagoon } from './lagoon.js';
import { props, ball } from './props.js';
import { effects } from './effects.js';
import { START, arc, FLIGHT } from './physics.js';

export function createView(canvas) {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(35, 1, 0.15, 350);
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  const sea = lagoon(scene, renderer, camera);
  const model = props(sea);
  const fx = effects(scene);
  const solids = new T.Group(),
    glass = new T.Group();
  const held = ball();
  const preview = new T.Group();
  scene.add(solids, glass, preview);
  const guide = new T.Group();
  const dot = new T.SphereGeometry(1, 12, 8),
    white = new T.MeshBasicMaterial({ color: 0xffffff });
  for (let i = 0; i < 11; i++) guide.add(new T.Mesh(dot, white));
  preview.add(guide, held);
  const objects = new Map(),
    swimmers = [];
  const point = new T.Vector3();
  const target = new T.Vector3(0, 3.09, 0);
  const azimuth = Math.atan2(START.x, START.z);
  const origin = new T.Vector3();
  const look = new T.Vector3();
  let time = 0,
    board = 7,
    shake = 0,
    replay = false,
    watchTime = 0;
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  function reset(level, watch) {
    replay = watch;
    watchTime = 0;
    board = level.width;
    shake = 0;
    sea.reset(level);
    fx.clear();
    solids.clear();
    glass.clear();
    objects.clear();
    swimmers.length = 0;
    resize();
  }
  function resize() {
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    const ratio = Math.min(devicePixelRatio, 1.85, Math.sqrt(2150000 / (width * height)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const viewHeight = Math.max(replay ? 12.7 : 10.66, (board + 1.75) / camera.aspect);
    camera.fov = (Math.atan(viewHeight / 35) * 360) / Math.PI;
    camera.updateProjectionMatrix();
    camera.position.set(Math.sin(azimuth) * 17.5, 5.32, Math.cos(azimuth) * 17.5);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    // The launcher stays within thumb reach even in tall portrait windows.
    origin.set(0, -0.835, 0).unproject(camera).sub(camera.position);
    origin.multiplyScalar((START.z - camera.position.z) / origin.z).add(camera.position);
  }
  function aim(u, v) {
    const ray = point
      .set(u * 2 - 1, 1 - v * 2, 0.2)
      .unproject(camera)
      .sub(camera.position);
    ray.multiplyScalar(-camera.position.z / ray.z).add(camera.position);
    return { x: ray.x, y: ray.y };
  }
  function project(x, y) {
    point.set(x, y, 0).project(camera);
    return { u: (1 + point.x) * 0.5, v: (1 - point.y) * 0.5 };
  }
  function event(type, b) {
    if (type === 'add') {
      const m = model(b.part);
      objects.set(b, m);
      (b.fragile ? glass : solids).add(m);
    } else if (type === 'remove') {
      const m = objects.get(b);
      objects.delete(b);
      if (b.part.kind === 'duck') {
        swimmers.push({ m, x: b.position.x, z: b.position.z, vx: b.velocity.x, vz: b.velocity.z, age: 0 });
      } else m.removeFromParent();
    } else if (type === 'splash') {
      sea.splash(b.position);
      fx.burst(type, b);
    } else if (type === 'break') {
      fx.burst(type, b);
      shake = Math.max(shake, b.part.kind === 'charge' ? 0.105 : 0.039);
    } else if (type === 'win') {
      fx.burst(type);
    }
  }
  function draw(dt, aimPoint, show) {
    time += dt;
    watchTime += dt;
    const angle =
      replay && motion ? azimuth + 0.39 * Math.sin(Math.min(watchTime * 0.55, Math.PI / 2)) : azimuth;
    camera.position.set(Math.sin(angle) * 17.5, 5.32 + (replay ? angle * 2.4 : 0), Math.cos(angle) * 17.5);
    look.copy(target);
    if (replay) look.y += 0.74;
    if (motion) {
      look.x += shake * Math.sin(129 * time);
      look.y += shake * Math.cos(167 * time);
    }
    shake *= Math.exp(-11 * dt);
    camera.lookAt(look);
    camera.updateMatrixWorld();

    for (const [b, m] of objects) {
      m.position.copy(b.position);
      m.quaternion.copy(b.quaternion);
      if (b.part.kind === 'duck') {
        const duck = m.children[0];
        duck.userData.animate(time + b.part.x);
        duck.rotation.y = (b.part.x > 0 ? -0.38 : 0.38) + 0.11 * Math.sin(time * 1.4 + b.part.x);
      } else if (b.part.kind === 'ball') {
        const blend = replay ? 0 : Math.max(0, Math.min(1, (b.position.z - 6) / (START.z - 6)));
        m.position.y += (origin.y - START.y) * blend ** 2;
        m.scale.setScalar(1 + (held.scale.x - 1) * blend);
      } else if (b.part.kind === 'shield') m.rotation.z = -b.position.x * 0.48;
    }
    for (const s of swimmers) {
      s.age += dt;
      const t = s.age;
      s.x += s.vx * dt * 0.18;
      s.z += s.vz * dt * 0.16;
      s.vx *= Math.exp(-dt * 2.4);
      s.vz *= Math.exp(-dt * 2.4);
      s.m.position.set(s.x, 0.5 + 0.097 * Math.sin(t * 5) + 0.15 * Math.sin(14 * t) * Math.exp(-2 * t), s.z);
      s.m.rotation.set(0.12 * Math.sin(t * 4), 0.34 * Math.sin(t * 2), 0.18 * Math.cos(t * 4));
      s.m.children[0].userData.animate(time);
    }
    held.visible = guide.visible = show;
    if (show) {
      const scale = Math.min(1.44, Math.max(0.8, Math.tan((camera.fov * Math.PI) / 360) * 2.94));
      held.scale.setScalar(scale);
      held.position.copy(origin);
      held.position.y += 0.018 * Math.sin(time * 3);
      held.rotation.set(0.62 + 0.065 * aimPoint.y, -0.21 + time * 0.12, 0.49 - aimPoint.x * 0.074);
      for (let i = 0; i < guide.children.length; i++) {
        const f = 0.116 + (i + ((time * 1.9) % 1)) * 0.062;
        const m = guide.children[i];
        m.position.copy(arc(aimPoint.x, aimPoint.y, f * FLIGHT));
        m.position.y += (origin.y - START.y) * Math.max(0, 1 - f * 2.05) ** 2;
        m.scale.setScalar(0.026 * (1 + f) * Math.min(1, (0.806 - f) * 17));
      }
    }
    fx.update(dt);
    sea.draw(time, look, glass, preview);
  }
  return { reset, resize, event, aim, project, draw };
}
