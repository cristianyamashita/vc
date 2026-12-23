import * as T from 'three';
import { atmosphere } from '../hydratation-city/lighting.js';
import { skyline } from '../hydratation-city/landscape.js';
import { cityReflections } from '../hydratation-city/reflections.js';
import { texture } from './pavement.js';
import { campus } from './campus.js';
import { schoolCar } from './vehicle.js';
import { clamp, offset, traffic } from './course.js';
import { automobile, person } from '../hydratation-city/models.js';
import { peopleReady } from '../hydratation-city/people.js';

export function createView(canvas) {
  const gpu = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  gpu.shadowMap.enabled = true;
  gpu.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(65, 1, 0.055, 980);
  scene.environment = skyline(gpu, texture);
  scene.environmentIntensity = 0.33;
  scene.fog = new T.FogExp2(0xc1d8e4, 0.00325);
  const sky = atmosphere();
  const dome = new T.Mesh(new T.SphereGeometry(820, 40, 20), sky);
  dome.renderOrder = -1000;
  const sun = new T.DirectionalLight(0xffebcc, 2.44),
    ambient = new T.HemisphereLight(0xe1efff, 0xb29a88, 1.64);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -41, right: 41, bottom: -41, top: 41, far: 260 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00013;
  sun.shadow.normalBias = 0.018;
  scene.add(dome, sun, sun.target, ambient);
  for (const o of [dome, sun, ambient]) o.layers.enable(1);
  const reflections = cityReflections(scene, gpu);
  const auto = schoolCar(scene, reflections);
  const trainee = automobile(scene, 0xb6d3db, '20-18', 'car');
  trainee.rotation.y = -Math.PI / 2;
  trainee.userData.driver.visible = true;
  let walker;
  function updateTraffic(c, t, dt) {
    const { carZ, walking, personZ } = traffic(course, c, t);
    const activeTraffic = !course.drill || course.roadDrill === true;
    trainee.visible = course.id !== 0 && activeTraffic;
    trainee.position.set(48.85, 0, carZ);
    for (const wheel of trainee.userData.wheels)
      wheel.rotation.z = ((course.M - carZ) * Math.sign(wheel.position.z)) / 0.323;
    if (!walker && peopleReady()) {
      walker = person(scene, 237, 0xbd6120);
      walker.rotation.y = Math.PI / 2;
    }
    if (walker) {
      walker.visible = course.id === 2 && activeTraffic;
      walker.position.set(51, 0, personZ);
      if (walker.visible) walker.userData.pose(walking ? 1.26 : 0, t, false, dt, 0, true);
    }
  }
  const arrow = new T.Shape();
  arrow.moveTo(-0.57, 0);
  arrow.lineTo(0, 0.6);
  arrow.lineTo(0.57, 0);
  arrow.lineTo(0.57, -0.28);
  arrow.lineTo(0, 0.32);
  arrow.lineTo(-0.57, -0.28);
  arrow.closePath();
  const routeMarker = new T.InstancedMesh(
    new T.ShapeGeometry(arrow).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0x4affda,
      transparent: true,
      opacity: 0.84,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    14,
  );
  routeMarker.frustumCulled = false;
  const temp = new T.Object3D();
  scene.add(routeMarker);
  let world,
    course,
    elapsed = 0,
    w,
    h,
    scale = 1;
  function setCourse(next) {
    world?.dispose();
    course = next;
    world = campus(scene, course);
    const evening = course.id === 2;
    const direction = new T.Vector3(
      ...[
        [53, 74, 31],
        [-28, 61, 48],
        [8, 26, 77],
      ][course.id],
    ).normalize();
    sky.uniforms.sun.value.copy(direction);
    sky.uniforms.cloud.value = [0.09, 0.39, 0.03][course.id];
    sky.uniforms.dusk.value = evening ? 0.64 : 0;
    sun.color.set(evening ? 0xffc08f : 0xffebcc);
    sun.intensity = [2.44, 1.65, 2.6][course.id];
    ambient.intensity = [1.64, 1.85, 1.48][course.id];
    scene.fog.color.set([0xc1d8e4, 0xaec9df, 0xedc4ae][course.id]);
  }
  function draw(c, mode, t, dt, view, level, drag, menuRect) {
    elapsed += dt;
    const W = canvas.clientWidth,
      H = canvas.clientHeight;
    if (!W || !H) return;
    if (w !== W || h !== H) {
      w = W;
      h = H;
      scale = Math.min(devicePixelRatio, 1.6, Math.sqrt(2250000 / (w * h)));
      gpu.setPixelRatio(scale);
      gpu.setSize(w, h, false);
    }
    const menu = mode === 'menu',
      replay = mode === 'replay',
      drive = mode === 'drive' || mode === 'pause';
    const inside = drive || (replay && view === 'cabin');
    const y = auto.update(c, course, t, inside, dt, camera, c.look + (replay ? drag.x : 0), drag.y);
    const aspect = w / h;
    const portrait = menuRect && menuRect.top > h * 0.2 && w < 720 && h > w;
    const shift = !menuRect || portrait ? 0 : (menuRect.right + menuRect.left * 0.25) * 0.48;
    camera.clearViewOffset();
    camera.aspect = aspect;
    if (inside) camera.fov = clamp(91 / aspect + 21, 62, 86);
    else if (menu) {
      const width = portrait ? w : w - shift * 2;
      const distance = clamp((7.05 * h) / (width * 0.87), 6.1, 18);
      const angle = 0.635 + 0.05 * Math.sin(elapsed * 0.19);
      camera.fov = 39;
      camera.position.set(distance * Math.cos(angle), 1.05 + distance * 0.025, distance * Math.sin(angle));
      camera.lookAt(0.25, 1.1, 0);
    } else {
      let side = 3.8,
        back = -6.7,
        up = 2.5;
      let shot = mode === 'result' ? 'orbit' : view;
      if (shot === 'cinema') shot = ['orbit', 'chase', 'track', 'overhead', 'front'][Math.floor(t / 6) % 5];
      if (shot === 'chase') {
        side = 0;
        back = -7.4;
        up = 3.15;
      }
      if (shot === 'front') {
        side = 3.6;
        back = 6.3;
        up = 1.44;
      }
      if (shot === 'overhead') {
        side = 0.01;
        back = -1;
        up = 22;
      }
      if (shot === 'orbit') {
        const a = mode === 'result' ? elapsed * 0.18 : t * 0.39 + 0.54;
        const r = mode === 'result' ? Math.max(6.25, (6.7 * h) / (w - 2 * shift)) : 6.25;
        side = r * Math.sin(a);
        back = r * Math.cos(a);
        up = 2.12;
      }
      const pos =
        shot === 'track' ? offset(course.route.at(Math.round(c.s / 32) * 32), -6.3) : offset(c, side, back);
      camera.position.set(pos.x, Math.max(y, course.height(pos.x, pos.z)) + up, pos.z);
      const focus = offset(c, 0, shot === 'chase' ? 2 : 0);
      camera.lookAt(focus.x, y + 0.81, focus.z);
      camera.fov = shot === 'track' ? clamp(300 / camera.position.distanceTo(auto.car.position), 24, 53) : 49;
    }
    if (menuRect) camera.setViewOffset(w, h, -shift, portrait ? (h - menuRect.top) * 0.5 : 0, w, h);
    else if (replay && !inside) camera.setViewOffset(w, h, 0, Math.min(52, h * 0.11), w, h);
    camera.updateProjectionMatrix();
    updateTraffic(c, t, dt);
    world.update(t + (course.signalOffset ?? 0));
    sky.uniforms.drift.value = elapsed;
    dome.position.copy(camera.position);
    sun.target.position.set(c.x, y, c.z);
    sun.position.copy(sun.target.position).addScaledVector(sky.uniforms.sun.value, 113);
    routeMarker.visible = drive && level !== 2;
    if (routeMarker.visible) {
      let i = 0;
      for (let d = 3 * Math.ceil((c.s + 2) / 3); d < Math.min(c.s + 42, course.route.length); d += 3) {
        const p = course.route.at(d);
        temp.position.set(p.x, 0.067 + course.height(p.x, p.z), p.z);
        temp.rotation.set(0, -p.a - Math.PI / 2, 0);
        temp.updateMatrix();
        routeMarker.setMatrixAt(i++, temp.matrix);
      }
      routeMarker.count = i;
      routeMarker.instanceMatrix.needsUpdate = true;
    }
    if (inside) {
      routeMarker.visible = false;
      auto.reflect(gpu, scene, elapsed, true, scale);
      routeMarker.visible = drive && level !== 2;
    }
    reflections.update({ x: c.x, z: c.z, y, v: c.v }, { reflections: true, quality: 'high' }, 1, elapsed, {
      hour: [13, 10, 17][course.id],
      cloud: sky.uniforms.cloud.value,
    });
    gpu.render(scene, camera);
  }
  // Render the same campus from above, without perspective distortion or
  // the driving camera's distance fog. This runs only when opening the plan.
  function overview(el) {
    const { W, E, H } = course;
    const width = E - W + 24,
      depth = H + 24;
    el.width = 1920;
    el.height = Math.round((el.width * depth) / width);
    const cam = new T.OrthographicCamera(-width / 2, width / 2, depth / 2, -depth / 2, 1, 400);
    cam.position.set((W + E) / 2, 200, H / 2);
    cam.up.set(0, 0, -1);
    cam.lookAt(cam.position.x, 0, cam.position.z);
    const target = new T.WebGLRenderTarget(el.width, el.height, { colorSpace: T.SRGBColorSpace });
    const fog = scene.fog,
      markers = routeMarker.visible;
    const ctx = el.getContext('2d');
    const pixels = ctx.createImageData(el.width, el.height);
    try {
      scene.fog = null;
      dome.visible = routeMarker.visible = false;
      gpu.setRenderTarget(target);
      gpu.render(scene, cam);
      gpu.readRenderTargetPixels(target, 0, 0, el.width, el.height, new Uint8Array(pixels.data.buffer));
    } finally {
      gpu.setRenderTarget(null);
      target.dispose();
      scene.fog = fog;
      routeMarker.visible = markers;
      dome.visible = true;
    }
    ctx.putImageData(pixels, 0, 0);
    ctx.save();
    ctx.scale(1, -1);
    ctx.drawImage(el, 0, -el.height);
    ctx.restore();
    return el.width / width;
  }
  return {
    draw,
    setCourse,
    overview,
    useRoute(next) {
      course = next;
    },
  };
}
