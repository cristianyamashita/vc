import * as T from 'three';
import { approach, clamp, altitude, river, smooth, mix } from './flight.js';
import { atmosphere, water } from './atmosphere.js';
import { fighter, contactModels, canvasTexture } from './models.js';
import { effects } from './effects.js';
import { valley } from './valley.js';

function wakes() {
  const map = canvasTexture(256, 256, (ctx) => {
    for (let i = 0; i < 3800; i++) {
      const f = Math.random(),
        side = Math.random() < 0.5 ? -1 : 1;
      const x = 128 + (f * 85 + 16) * side + (Math.random() - 0.5) * (27 + 37 * f);
      ctx.fillStyle = 'rgba(240,255,255,' + (0.075 + 0.5 * Math.random()) * (1 - f) + ')';
      ctx.beginPath();
      ctx.ellipse(x, 256 * f, Math.random() * 7, Math.random() * 5, 0, 0, 7);
      ctx.fill();
    }
  });
  return new T.Mesh(
    new T.PlaneGeometry(16, 30).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
}
export function createView(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(56, 1, 0.4, 2200);
  const sky = atmosphere(scene),
    land = valley(scene, sky.climate),
    reflect = water(scene, sky.climate);
  const hero = fighter(),
    models = contactModels();
  const pool = {},
    wake = wakes(),
    point = new T.Vector3();
  const fx = effects(scene, sky.climate, hero.group);
  cam.layers.enable(1);
  scene.add(hero.group);
  const fireLight = new T.PointLight(0xff7115, 5, 6);
  fireLight.position.set(0, 0.53, 7.8);
  hero.group.add(fireLight);
  let clock = 0,
    roll = 0,
    quality = 1,
    perf = 0,
    frames = 0;
  let camX = 0,
    shake = 0;
  const size = new T.Vector2();
  function aircraft(game, ready) {
    const { x, s, bank, thrust } = game;
    hero.group.visible = game.respawn <= 0;
    const wobble = 0.093 * Math.sin(clock * 2.8) + 0.047 * Math.sin(clock * 4.13);
    hero.group.position.set(x, altitude + wobble + 0.33 * thrust, -s);
    hero.group.rotation.set(
      0.046 + 0.018 * thrust + wobble * 0.043,
      bank * 0.24,
      bank + wobble * 0.07,
      'YXZ',
    );
    if (ready) hero.group.rotation.z -= 0.035;
    for (const plume of hero.plumes) {
      const power = clamp(0.27 + thrust * 0.72 + game.speed * 0.0009, 0, 1);
      plume.material.uniforms.power.value = power;
      plume.material.uniforms.phase.value = clock * 48;
      plume.scale.z = 1.4 + 3.2 * power + 0.24 * Math.sin(clock * 70);
    }
    for (const burst of hero.exhaust)
      burst.scale.setScalar(4.62 + 1.1 * thrust + 0.36 * Math.sin(clock * 69));
    for (const light of hero.nav) light.material.opacity = clock % 1.1 < 0.13 ? 1 : 0.54;
    for (const objects of Object.values(pool)) for (const o of objects) o.visible = false;
    for (const e of game.contacts) {
      const arr = (pool[e.type] ??= []);
      let body = arr.find((o) => !o.visible);
      if (!body) {
        body = models[e.type].clone();
        arr.push(body);
        scene.add(body);
        if (e.type === 'boat' || e.type === 'fuel') {
          const splash = wake.clone();
          splash.name = 'wake';
          body.add(splash);
        }
      }
      body.visible = true;
      body.position.set(e.x, 0, -e.s);
      if (e.type === 'boat' || e.type === 'fuel') {
        body.rotation.y = e.vx > 0 ? 0.36 : Math.PI - 0.36;
        body.position.y = 0.09 * Math.sin(clock * 2 + e.x);
        body.rotation.z = 0.021 * Math.cos(clock * 1.7 + e.s);
        const trail = body.getObjectByName('wake');
        trail.rotation.z = -body.rotation.z;
        trail.position.set(-17, 0.23 - body.position.y + 17 * body.rotation.z, 0);
        trail.rotation.y = -Math.PI / 2;
        trail.scale.set(1, 0.92, 0.86 + 0.12 * Math.sin(clock * 4));
      } else if (e.type === 'helicopter') {
        body.position.y = altitude + 1.6 + 0.84 * Math.cos(clock * 3 + e.x * 0.09);
        body.rotation.set(0, e.vx > 0 ? -0.52 : 3.6, -0.07);
        body.getObjectByName('rotor').rotation.y = clock * 39;
      } else {
        body.position.y = altitude + 1;
        body.rotation.set(0, Math.PI + Math.atan2(e.vx, e.v), e.vx * 0.009);
      }
    }
  }
  function camera(game, prefs, ready, dt) {
    const high = prefs.view === 'high',
      overhead = prefs.view === 'top',
      portrait = cam.aspect < 1;
    const angle = overhead ? 1.48 : high ? 0.72 : ready ? 0.165 : 0.31;
    const height = overhead ? 177 : high ? 57 : ready ? 11.75 : 21;
    const behind = overhead ? -43 : high ? 40 : ready ? 33 : 38;
    const ratio = overhead ? clamp(0.76 / cam.aspect, 1, 1.42) : clamp(1.2 / cam.aspect, 1, 1.87);
    // Ease the chase rig down to the pilot's level as it threads the bridge.
    const trail = behind * ratio;
    const bridge = game.features.find((f) => f.type === 'bridge' && f.s - game.s > -trail - 84);
    const gap = bridge ? bridge.s - game.s + trail : Infinity;
    const dip = high || overhead ? 0 : smooth((112 - gap) / 87) * smooth((gap + 78) / 64);
    cam.fov = (overhead ? 60 : high ? 59 : ready ? 54 : 57) + game.thrust * 3.5 + (portrait ? 7 : 0);
    cam.updateProjectionMatrix();
    const bias = overhead ? 0.25 : high ? 0.52 : 0.78;
    const middle = river(game.s, game.level).center;
    camX = approach(camX, game.x, 16, dt);
    const dx = clamp((middle - game.x) * (1 - bias) + (camX - game.x) * 0.43, -22, 22);
    const safe = river(game.s - trail, game.level);
    const x = overhead ? game.x + dx : clamp(game.x + dx, safe.left + 8, safe.right - 8);
    const bob = 0.22 * Math.sin(clock * 1.27);
    const jitter = shake * Math.sin(clock * 71);
    cam.position.set(
      ready ? game.x : x,
      altitude + mix(height * ratio, 5.7, dip) + bob + jitter,
      -game.s + trail + jitter,
    );
    roll = approach(roll, game.bank * 0.055, 4, dt);
    cam.rotation.set(-mix(angle, 0.018, dip), 0, roll + jitter * 0.016, 'YXZ');
    cam.updateMatrixWorld();
    shake = approach(shake, 0, 6, dt);
  }
  function project(x, y, s) {
    point.set(x, y, -s).project(cam);
    return { x: (point.x + 1) * 0.5, y: (1 - point.y) * 0.5, visible: Math.abs(point.z) <= 1 };
  }
  function render(game, prefs, state, dt) {
    clock += dt;
    const ready = state === 'ready';
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    if (state === 'playing') {
      perf += dt;
      frames++;
      if (perf > 1.75) {
        const fps = frames / perf;
        quality = clamp(quality + (fps < 32 ? -0.13 : fps > 51 ? 0.07 : 0), 0.65, 1);
        perf = frames = 0;
      }
    }
    const ratio = Math.min(devicePixelRatio, 1.6, Math.sqrt(2600000 / (width * height))) * quality;
    renderer.getSize(size);
    if (size.x !== width || size.y !== height || ratio !== renderer.getPixelRatio()) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      cam.aspect = width / height;
    }
    camera(game, prefs, ready, dt);
    sky.sky.position.copy(cam.position);
    sky.update(game, prefs, dt, clock);
    land(game, cam, prefs.view);
    aircraft(game, ready);
    fx.update(game, dt, clock, state === 'playing');
    reflect(renderer, cam, game, sky.sky, quality);
    renderer.render(scene, cam);
  }
  function event(name, body) {
    if (['hit', 'crash', 'collision'].includes(name)) {
      fx.explosion(body, name === 'crash');
      shake = name === 'crash' ? 1.17 : 0.18;
    }
    if (name === 'reset') {
      fx.reset();
      camX = roll = shake = 0;
    }
  }
  return { render, project, event, climate: sky.climate };
}
