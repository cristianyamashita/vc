// The face of Noa in the city: speaking, out of breath, in the car and in a photo.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }));
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(40000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({
      welcomed: true, characterSeen: true, quality: 'medium', music: false, tour: { met: true, hidden: false, done: [], who: 'noa', small: true },
    }));
  });
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({ w, p, cam, guide, speak, photo, car: driver(w, p) });' });
  });
  // A camera in front of the face, and the faces of the last picture.
  await page.route('**/view.js', async (route) => {
    const response = await route.fetch(), hook = '    dome.position.copy(camera.position);';
    let body = await response.text();
    assert.equal(body.split(hook).length, 2);
    body = body.replace(hook, hook + '\n    window.faces = faces; window.actors = actors; window.close?.(camera, T, { w, p, cam, tutor, driven });');
    await route.fulfill({ response, body });
  });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForFunction(() => window.game && !document.getElementById('loading') && game().guide.tutor.way === 'foot');
  const { shapes } = await page.evaluate(async () => ({ shapes: (await import('./expressions.js')).shapes }));
  const look = () => page.evaluate((shapes) => {
    const shown = faces.mate.find(Boolean)?.shown;
    return shown && Object.fromEntries(shapes.map((s, i) => [s, +shown[i].toFixed(3)]));
  }, shapes);
  const snap = async (name) => process.env.HC_SHOTS && page.screenshot({ path: `${process.env.HC_SHOTS}/face-${name}.png` });
  await page.evaluate(() => {
    const { w } = game();
    w.hour = 11;
    w.rain = 0;
    window.close = (camera, T, { tutor, driven }) => {
      const g = [...actors].find(([id, g]) => g.visible && (driven ? g.userData.mateFace : id.startsWith('tutor')))?.[1];
      if (!g) return;
      const rider = driven && g.getObjectByName('occupant'), to = new T.Vector3(...(driven ? [0.05, 0, 0] : [0.05, 1.56, 0]));
      (driven ? [...function* () { const all = []; g.traverse((o) => o.name === 'occupant' && o.userData.face === faces.mate[0] && all.push(o)); yield* all; }()][0] ?? rider : g).localToWorld(to);
      const turn = -(driven ? g.rotation.y : g.rotation.y) + (driven ? 0.55 : 0.35), away = driven ? 0.75 : 0.95;
      camera.position.set(to.x + Math.cos(turn) * away, to.y + 0.04, to.z + Math.sin(turn) * away);
      camera.lookAt(to);
      camera.fov = 30;
      camera.near = 0.05;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    };
  });
  await page.mouse.click(480, 320);
  await page.waitForFunction(() => faces.mate[0]?.shown[1] > 0.3);
  const calm = await look();
  assert(calm.smile > 0.3 && calm.open < 0.1, 'a friendly face ' + JSON.stringify(calm));
  await snap('calm');

  // A real line, from its recording.
  await page.evaluate(() => {
    window.heard = [];
    const watch = () => {
      const { mouth } = game().speak;
      if (mouth?.who === 'guide') heard.push([mouth.id, mouth.level, faces.mate[0]?.shown[0] ?? 0]);
      requestAnimationFrame(watch);
    };
    watch();
    const ask = setInterval(() => (heard.length ? clearInterval(ask) : game().speak.event('photoSaved')), 300);
  });
  await page.waitForFunction(() => heard.some(([, , open]) => open > 0.3));
  await snap('talking');
  await page.waitForFunction(() => heard.length > 20 && !game().speak.mouth);
  const heard = await page.evaluate(() => window.heard);
  const open = heard.map(([, , o]) => o);
  assert(Math.max(...open) > 0.3 && Math.min(...open.slice(-8)) < 0.15, 'the mouth follows the voice and closes');

  // Cheering, then worn out after a run.
  await page.evaluate(() => { const { w, guide } = game(); guide.tutor.act = { kind: 'cheer', at: w.tick }; });
  await page.waitForFunction(() => faces.mate[0]?.shown[1] > 0.6);
  await snap('cheering');
  await page.keyboard.down('Shift');
  await page.keyboard.down('w');
  await page.waitForFunction((i) => faces.mate[0]?.shown[i] > 0.35 && faces.mate[0].shown[0] > 0.12, shapes.indexOf('plead'), { timeout: 45000 });
  await snap('tired');
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');

  // A photo: everybody smiles and nobody blinks.
  await page.evaluate(() => { game().p.pursuit = null; });
  await page.keyboard.press('[');
  await page.waitForFunction(() => game().photo.on);
  await page.waitForTimeout(200);
  const posed = await look();
  assert(posed.smile > 0.6 && posed.blink === 0, 'posing ' + JSON.stringify(posed));
  await snap('photo');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !game().photo.on);

  // On the seat beside the player the figure is baked, and the face moves all the same.
  await page.evaluate(() => {
    const { w, p } = game(), car = w.cars.find((c) => c.type === 'taxi' && !c.ai && !c.driver && !c.service && !c.police) ?? w.cars.find((c) => !c.ai && !c.driver && c.type !== 'bike' && c.type !== 'moto' && c.service == null);
    Object.assign(car, { x: p.x, z: p.z, y: p.y, v: 0, driver: p.id });
    p.car = car.id;
  });
  await page.waitForFunction(() => game().guide.tutor.way === 'car' && faces.mate[0], null, { timeout: 15000 });
  await page.waitForTimeout(900);
  const seated = await look();
  assert(seated.smile > 0.3, 'in the car ' + JSON.stringify(seated));
  await snap('car');
  await page.evaluate(() => { const { w, car } = game(); car.impact = { tick: w.tick, speed: 9, metal: true }; });
  await page.waitForFunction((i) => faces.mate[0]?.shown[i] > 0.5, shapes.indexOf('stare'));
  await snap('scared');
  assert.deepEqual(errors, []);
  console.log('PASS the face of Noa: friendly, speaking a recorded line, cheering, tired, in a photo and in the car');
} finally {
  await browser.close();
}
