// The Cybertruck: a left-hand cabin with one working screen, and a body whose
// wide panels bend with the lamps and the plate in a crash.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const url = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.route('**/hydratation-city/cabin-test.html', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.164.1/examples/jsm/"}}</script>`,
    }),
  );
  await page.goto(url + 'cabin-test.html');
  const cabin = await page.evaluate(async () => {
    const T = await import('three');
    const { automobile } = await import('./models.js');
    const { cockpit } = await import('./cockpit.js');
    const { bodyDamage } = await import('./damage.js');
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(70, 1.5, 0.03, 900), result = {};
    const gpu = new T.WebGLRenderer();
    gpu.setSize(320, 200);
    const car = { type: 'cybertruck', v: 12, a: 0, x: 0, z: 0, steer: 0 };
    for (const passenger of [false, true]) {
      const body = automobile(scene, 0xb9bdc0, 'HC 2049', 'cybertruck', true), seat = cockpit(body, passenger, 1);
      // The game hides whoever sits behind the camera.
      body.userData.driver.removeFromParent();
      const at = (state) => {
        seat.update(camera, { ...car, ...state }, 0, 0, 1, 1);
        body.updateMatrixWorld(true);
        const planes = [];
        body.traverseVisible((m) => m.isMesh && m.material.map?.isRenderTargetTexture && planes.push(m));
        return planes.length;
      };
      seat.reflect(gpu, scene, 1, true, 1);
      const forward = at({}), reverse = at({ v: -3 });
      // What the driver's eyes meet: the wheel ahead, the screen to its right.
      at({});
      const hit = (x, y, z) => {
        const ray = new T.Raycaster(camera.position, new T.Vector3(x, y, z).sub(camera.position).normalize());
        return ray.intersectObject(body, true)[0]?.point.toArray();
      };
      const finite = [];
      body.traverse((m) => m.isMesh && finite.push(m.geometry.attributes.position.array.every(Number.isFinite)));
      result[passenger ? 'passenger' : 'driver'] = {
        eye: camera.position.toArray(), forward, reverse, finite: finite.every(Boolean), wheel: hit(0.44, 1.19, -0.41), screen: hit(0.53, 1.083, 0.02),
        seats: body.userData.cabin.driverSide,
      };
      seat.dispose();
      body.removeFromParent();
    }
    // After a hard crash, the plate and the lamps still lie in front of the bumper.
    const body = automobile(scene, 0xb9bdc0, 'HC 2049', 'cybertruck', false);
    // The bumper sinks as it folds: search around the height of the plate.
    const plates = () =>
      [1, -1].map((k) => {
        for (let y = 0.6; y > 0.25; y -= 0.02) {
          const ray = new T.Raycaster(new T.Vector3(k * 6, y, 0.05), new T.Vector3(-k, 0, 0));
          const [first] = ray.intersectObject(body, true);
          if (first?.object.material.map?.image?.width && first.face.normal.x * k > 0.7) return Math.abs(first.point.x);
        }
        return null;
      });
    body.updateMatrixWorld(true);
    result.whole = plates();
    const dent = bodyDamage(body);
    dent({ front: { depth: 0.8, offset: 0 }, rear: { depth: 0.8, offset: 0 } });
    body.traverse((m) => m.isMesh && m.geometry.computeBoundingSphere());
    result.dented = plates();
    return result;
  });
  // The original has the wheel on the left.
  assert.equal(cabin.driver.seats, -0.41);
  assert(cabin.driver.eye[2] < -0.3 && cabin.passenger.eye[2] > 0.3, JSON.stringify([cabin.driver.eye, cabin.passenger.eye]));
  assert(cabin.driver.finite && cabin.passenger.finite);
  assert(Math.hypot(cabin.driver.wheel[0] - 0.44, cabin.driver.wheel[2] + 0.41) < 0.05, 'wheel ' + cabin.driver.wheel);
  assert(Math.hypot(cabin.driver.screen[0] - 0.53, cabin.driver.screen[2] - 0.02) < 0.08, 'screen ' + cabin.driver.screen);
  // Three mirrors, and the rear camera on the screen only in reverse.
  for (const seat of [cabin.driver, cabin.passenger]) assert.deepEqual([seat.forward, seat.reverse], [3, 4]);
  for (const side of [0, 1]) {
    assert(cabin.whole[side] && cabin.dented[side], 'plate hidden ' + JSON.stringify([cabin.whole, cabin.dented]));
    assert(cabin.whole[side] - cabin.dented[side] > 0.15);
  }

  // Drive it in the city, forwards and backwards.
  await page.goto(url + 'world.js');
  await page.evaluate(async () => {
    localStorage.setItem('app_lang', 'pt');
    const { world, join, vehicle } = await import('./core.js');
    const w = world(), p = join(w, 'local', 'Sol');
    const c = vehicle('truck', 'cybertruck', -422, 197.4, 0);
    w.cars = [c]; delete w.market;
    w.people = [];
    w.hour = 10;
    Object.assign(p, { x: c.x, z: c.z, a: 0, car: c.id });
    c.driver = p.id;
    await new Promise((resolve, reject) => {
      const db = indexedDB.open('HydratationCityDB', 1);
      db.onupgradeneeded = () => db.result.createObjectStore('saves', { keyPath: 'id' });
      db.onerror = reject;
      db.onsuccess = () => {
        const tx = db.result.transaction('saves', 'readwrite');
        tx.objectStore('saves').put({ id: 'solo', world: w });
        tx.oncomplete = resolve;
      };
    });
  });
  await page.goto(url);
  await page.waitForFunction(() => document.getElementById('speed')?.textContent.trim(), null, { timeout: 30000 });
  await page.waitForSelector('#loading', { state: 'detached', timeout: 30000 }).catch(() => {});
  const reads = (test) =>
    page.waitForFunction(([pattern, over]) => {
      const text = document.getElementById('speed').textContent;
      return new RegExp(pattern).test(text) && !(parseInt(text) <= over);
    }, test, { timeout: 20000 });
  await reads(['km/h', -1]);
  await page.keyboard.down('w');
  await reads(['km/h', 25]);
  // Behind the wheel the screen of the car shows the speed, not the game.
  await page.keyboard.press('c');
  await reads(['^D', 0]);
  if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/cybertruck-drive.png' });
  await page.keyboard.up('w');
  await page.keyboard.down('s');
  await reads(['^R', 0]);
  await page.waitForTimeout(700);
  if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/cybertruck-reverse.png' });
  await page.keyboard.up('s');
  assert.deepEqual(errors, []);
  console.log('Cybertruck: left-hand cabin, screen, rear camera, mirrors and dents checked');
} finally {
  await browser.close();
}
