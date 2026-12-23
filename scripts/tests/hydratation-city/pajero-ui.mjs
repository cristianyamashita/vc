// The Beetle, the Jeep and the Pajero: sound meshes near and far, needles and
// gear that follow the car, the driver on the right side and panels that bend.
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
  await page.route('**/hydratation-city/cars-test.html', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.164.1/examples/jsm/"}}</script>`,
    }),
  );
  await page.goto(url + 'cars-test.html');
  const cars = await page.evaluate(async () => {
    const T = await import('three');
    // Same order as the game: the scene asks for the cars before the cockpit.
    await import('./view.js');
    const { automobile, Batch } = await import('./models.js');
    const { cockpit } = await import('./cockpit.js');
    const { bodyDamage } = await import('./damage.js');
    const { distantClassic } = await import('./classic-body.js');
    const { distantPajero } = await import('./pajero.js');
    const { neighborhoodModels } = await import('./drivetrain.js');
    const count = (group) => {
      let faces = 0, sound = true;
      group.traverse((m) => {
        if (!m.isMesh) return;
        faces += m.geometry.index.count / 3;
        for (const name of ['position', 'normal']) if (!m.geometry.attributes[name].array.every(Number.isFinite)) sound = false;
      });
      return { faces, sound };
    };
    // How many corners of the model still carry a colour.
    const wearing = (group, paint) => {
      const want = new T.Color(paint);
      let n = 0;
      group.traverse((m) => {
        const c = m.isMesh && m.geometry.attributes.color;
        for (let i = 0; c && i < c.count; i++)
          if (Math.hypot(c.getX(i) - want.r, c.getY(i) - want.g, c.getZ(i) - want.b) < 0.004) n++;
      });
      return n;
    };
    const report = {};
    for (const type of ['beetleBlack', 'beetleGreen', 'willys', 'pajero']) {
      const { color, length, width } = neighborhoodModels[type], scene = new T.Scene(), camera = new T.PerspectiveCamera(70, 1.5, 0.03, 900);
      const outside = automobile(scene, color, 'HC 2049', type), near = count(outside);
      const far = count(type === 'pajero' ? distantPajero(scene, new Batch(), color) : distantClassic(scene, new Batch(), type, color));
      const body = automobile(scene, color, 'HC 2049', type, true), seat = cockpit(body, false, 1), inside = count(body);
      const needles = (v) => {
        seat.update(camera, { type, id: 'x', v, a: 0, x: 0, z: 0, steer: v ? 0.4 : 0, fm: 1 }, 0, 0, 1, 1);
        const turns = [];
        body.traverse((o) => o.isGroup && turns.push(o.rotation.z));
        return turns;
      };
      const still = needles(0), moving = needles(12);
      const moved = still.filter((turn, i) => Math.abs(turn - moving[i]) > 0.02).length;
      // A crash moves the nose and leaves the driver's door alone.
      const mesh = outside.children.filter((m) => m.isMesh);
      const before = mesh.map((m) => m.geometry.attributes.position.array.slice());
      bodyDamage(outside)({ front: { depth: 1, offset: 0.3 } });
      let nose = 0, door = 0;
      mesh.forEach((m, k) => {
        const now = m.geometry.attributes.position.array;
        for (let i = 0; i < now.length; i += 3) {
          const gap = Math.hypot(now[i] - before[k][i], now[i + 1] - before[k][i + 1], now[i + 2] - before[k][i + 2]);
          if (before[k][i] > 1.4) nose = Math.max(nose, gap);
          if (Math.abs(before[k][i]) < 0.4) door = Math.max(door, gap);
        }
      });
      report[type] = { near, far, inside, moved, nose, door, side: Math.sign(camera.position.z), eye: camera.position.y, length, width };
      seat.dispose();
      // Pressed steel dashboards follow a respray at the workshop.
      if (['beetleGreen', 'willys'].includes(type)) {
        const sprayed = automobile(scene, 0x2255cc, 'HC 2049', type, true);
        report[type].spray = [wearing(body, color) > 100, wearing(sprayed, color), wearing(sprayed, 0x2255cc) > 100];
      }
    }
    return report;
  });
  for (const [type, c] of Object.entries(cars)) {
    assert(c.near.sound && c.far.sound && c.inside.sound, type);
    assert(c.near.faces > 40000 && c.near.faces < 150000, type + ' ' + c.near.faces);
    assert(c.far.faces < 9000, type + ' ' + c.far.faces);
    assert(c.moved >= 2, type + ' needles and wheel');
    assert(c.nose > 0.05 && c.door < 0.02, type + ' ' + c.nose + ' ' + c.door);
    assert.equal(c.side, type === 'pajero' ? 1 : -1, type);
  }
  for (const type of ['beetleGreen', 'willys']) assert.deepEqual(cars[type].spray, [true, 0, true], type);
  assert(cars.pajero.eye > cars.beetleBlack.eye + 0.2);
  assert.deepEqual(errors, []);
  console.log('PASS Beetle, Jeep and Pajero', JSON.stringify(Object.fromEntries(Object.entries(cars).map(([k, c]) => [k, [c.near.faces, c.far.faces, c.moved, +c.nose.toFixed(2)]]))));
} finally {
  await browser.close();
}
