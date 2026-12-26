import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 480 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (m.type() === 'error' || /GL_INVALID|feedback loop/i.test(m.text())) errors.push(m.text());
  });
  await page.route('**/app.js', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
  // Inspect the actual lights used by the renderer without exposing the scene in the game.
  await page.route('**/view.js', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace('return draw;', 'draw.scene = scene; return draw;');
    await route.fulfill({ response, body });
  });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  const stats = await page.evaluate(async () => {
    const { createView } = await import('./view.js');
    const { world, join, step, vehicle } = await import('./core.js');
    const { Matrix4, Vector3 } = await import('three');
    const { halfLength } = await import('./contacts.js');
    const { preset } = await import('./quality.js');
    const { point, outer } = await import('./world.js');
    const state = world(),
      p = join(state, 'local', 'Test');
    step(state, {});
    const canvas = document.querySelector('#city');
    const settings = {};
    preset(settings, 'ultra');
    const draw = createView(canvas, settings),
      gl = canvas.getContext('webgl2');
    let t = 20;
    const render = (dt = 0.017) => {
      draw(state, p, { first: false, yaw: 0, pitch: 0.435, fps: 60 }, (t += dt), dt);
      const code = gl.getError();
      if (code !== gl.NO_ERROR || gl.isContextLost()) throw Error('WebGL error ' + code + ' at ' + t);
    };
    function sample() {
      render();
      const pixels = new Uint8Array(canvas.width * canvas.height * 4);
      gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      return pixels;
    }
    const change = (a, b) => {
      let sum = 0;
      for (let i = 0; i < a.length; i += 4)
        sum += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
      return sum / (a.length * 0.75);
    };
    p.drone = { x: -220, z: -5, y: 1.75, a: 0.31 };
    state.hour = 21;
    state.cloud = state.rain = 1;
    render();
    const night = sample();
    settings.bloom = false;
    const plain = sample();
    settings.reflections = false;
    const matte = sample();
    settings.reflections = true;
    settings.bloom = true;
    state.cloud = state.rain = 0;
    state.hour = 12;
    const noon = sample();
    for (let i = 0; i < 9; i++) {
      p.drone.x += 1;
      render(0.11);
    }
    for (const profile of ['low', 'balanced', 'high', 'ultra', 'auto']) {
      preset(settings, profile);
      state.rain = state.cloud = 0.93;
      state.hour = 17.46;
      p.drone = { x: 74, z: 64, y: 1.9, a: 2.91 };
      render();
    }
    delete p.drone;
    const car = state.cars[0];
    Object.assign(car, point(outer, 1500), { floor: outer.id, driver: p.id });
    render();
    car.v = 85;
    for (let i = 1; i <= 12; i++) {
      Object.assign(car, point(outer, 1500 + i * car.v * 0.06));
      render(0.06);
    }
    const beams = () => {
      render();
      const lamps = [];
      let slots = 0;
      draw.scene.traverseVisible((o) => {
        if (o.isSpotLight) slots++;
        if (o.isSpotLight && o.intensity > 0) lamps.push(o);
      });
      if (slots !== 2) throw Error('Headlight transition changes the shader light count');
      return lamps;
    };
    state.hour = 22;
    const coupe = vehicle('coupe', 'maverick', 197.4, -463, Math.PI / 2);
    coupe.driver = p.id;
    state.cars = [coupe];
    const pair = beams();
    if (pair.length !== 2) throw Error('Expected one beam per headlight');
    if (pair.some((lamp) => lamp.intensity !== 970 / 2)) throw Error('Uneven headlight intensity');
    const offsets = pair.map((lamp) => {
      const from = lamp.getWorldPosition(new Vector3());
      const to = lamp.target.getWorldPosition(new Vector3());
      const sameSide = (from.x - coupe.x) * (to.x - coupe.x) > 0;
      if (from.z < coupe.z + 2 || to.z < from.z + 15 || to.y >= from.y || !sameSide)
        throw Error('Headlight missed its side of the road');
      return from.x - coupe.x;
    });
    offsets.sort((a, b) => a - b);
    if (Math.abs(offsets[0] + 0.667) > 0.02 || Math.abs(offsets[1] - 0.667) > 0.02)
      throw Error('Beams must line up with the Maverick lenses');
    // Sample the projected texture along the road behind the bumper as the car turns.
    const spill = draw.scene.getObjectByName('vehicleLightSpill');
    const map = spill.material.map.image;
    const inverse = new Matrix4();
    function redAt(distance) {
      const d = halfLength(coupe) + distance;
      const point = new Vector3(coupe.x - d * Math.cos(coupe.a), coupe.y, coupe.z - d * Math.sin(coupe.a));
      const u = point.applyMatrix4(inverse).x + 0.5;
      const alpha = map.getContext('2d').getImageData(u * map.width, map.height / 2, 1, 1).data[3];
      return alpha * spill.instanceColor.getX(0);
    }
    for (const heading of [Math.PI / 2, 0]) {
      coupe.a = heading;
      render();
      if (!spill.visible || spill.count !== 1) throw Error('Expected rear spill only for the driven car');
      spill.getMatrixAt(0, inverse);
      inverse.invert();
      if (!(redAt(0.5) > redAt(2))) throw Error('Tail lights should fade away from the bumper');
    }
    const running = redAt(0.5);
    coupe.braking = true;
    render();
    if (!(redAt(0.5) > running)) throw Error('Brake lights should intensify the rear spill');
    coupe.braking = false;
    state.hour = 12;
    state.rain = state.cloud = 0;
    if (beams().length) throw Error('Headlights stayed on in clear daylight');
    state.rain = 1;
    if (beams().length !== 2) throw Error('Missing rain headlights');
    delete coupe.driver;
    state.cars.push({ ...vehicle('motorcycle', 'moto', 197.4, -453), driver: p.id });
    if (beams().length !== 1) throw Error('Motorcycle needs one beam');
    delete state.cars[1].driver;
    if (beams().length) throw Error('Headlights left behind after exiting');
    return {
      hdr: !!gl.getExtension('EXT_color_buffer_float'),
      glare: change(night, plain),
      wet: change(plain, matte),
      cycle: change(night, noon),
    };
  });
  assert.deepEqual(errors, []);
  if (stats.hdr) assert(stats.glare > 0.05);
  assert(stats.wet > 1 && stats.cycle > 15);
  console.log(
    'PASS paired headlights, tail lights, braking, motorcycle, lighting transitions, moving probe, wet street, river, elevated road and all presets',
    stats,
  );
} finally {
  await browser.close();
}
