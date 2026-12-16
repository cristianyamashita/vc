// Serve page/ at VC_URL. Compare actual road pixels at night, independently
// of passing headlights, shop windows and the camera's local light pool.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8777';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text());
  });
  await page.addInitScript(() =>
    document.addEventListener('DOMContentLoaded', () => {
      if (location.protocol === 'about:') return;
      const lighting = Tokyo.lighting,
        init = Tokyo.life;
      Tokyo.lighting = (gpu, scene, camera) => {
        Object.assign(window, { gpu, scene, camera });
        return (window.light = lighting(gpu, scene, camera));
      };
      Tokyo.life = (...args) => (window.life = init(...args));
    }),
  );
  const results = {};
  for (const [name, x, z, angle] of [
    ['avenue', -919, 766, 3.08],
    ['lane', 30.7, 51.7, -0.069],
  ]) {
    await page.goto(base + '/game/tokyo-stroll/index.html?hour=22#view=' + [x, z, angle, 0, 1, 0].join(','));
    await page.waitForSelector('#loading[hidden]', { state: 'attached' });
    results[name] = await page.evaluate(
      ({ x, z, angle }) => {
        for (const c of [...life.cars, ...life.motorists]) c.g.visible = false;
        camera.position.set(x, 46, z);
        camera.rotation.set(-Math.PI / 2, -angle, 0, 'YXZ');
        const gl = gpu.getContext();
        const glow = scene.getObjectByName('Streetlights');
        light.update(12, 'clear');
        light.render(1, life);
        const offAtNoon = !glow.visible && !glow.material.uniforms.power.value;

        function sample() {
          light.render(1, life);
          const pixels = new Uint8Array(4 * gl.drawingBufferWidth * gl.drawingBufferHeight);
          gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          const values = [];
          for (let i = -22; i <= 22; i++) {
            const p = Tokyo.offset({ x, z }, angle, i, 0.7);
            const q = new Tokyo.T.Vector3(p.x, 0, p.z).project(camera);
            const u = Math.floor(((q.x + 1) * gl.drawingBufferWidth) / 2);
            const v = Math.floor(((q.y + 1) * gl.drawingBufferHeight) / 2);
            const k = 4 * (v * gl.drawingBufferWidth + u);
            values.push((pixels[k] + pixels[k + 1] + pixels[k + 2]) / 3);
          }
          return values;
        }
        light.update(22, 'clear');
        const on = sample();
        const update = light.lamps.update;
        light.lamps.update = () => {
          update();
          glow.material.uniforms.power.value = 0;
        };
        const off = sample();
        light.lamps.update = update;
        const gains = on.map((value, i) => value - off[i]);
        return { offAtNoon, bright: gains.filter((v) => v > 12).length, peak: Math.max(...gains) };
      },
      { x, z, angle },
    );
    await page.goto('about:blank');
  }
  assert.deepEqual(errors, []);
  const { avenue, lane } = results;
  assert(avenue.offAtNoon && lane.offAtNoon);
  assert(avenue.bright > 30 && lane.bright > 0 && lane.bright < avenue.bright, JSON.stringify(results));
  assert(avenue.peak > lane.peak, JSON.stringify(results));
  console.log('PASS public lighting at noon and at night without traffic.', results);
} finally {
  await browser.close();
}
