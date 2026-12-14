import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 480 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (m.type() === 'error' || /GL_INVALID|feedback loop/i.test(m.text())) errors.push(m.text());
  });
  await page.route('**/app.js', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  const stats = await page.evaluate(async () => {
    const { createView } = await import('./view.js');
    const { world, join, step } = await import('./core.js');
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
    'PASS lighting transitions, moving probe, wet street, river, elevated road and all presets',
    stats,
  );
} finally {
  await browser.close();
}
