// A paramedic shift from the menu to the pay, with keyboard and with touch.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
async function visit(phone) {
  const context = await browser.newContext({
    viewport: phone ? { width: 390, height: 844 } : { width: 960, height: 640 },
    hasTouch: phone, isMobile: phone, serviceWorkers: 'block',
  });
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript(() => localStorage.setItem('app_lang', 'pt'));
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam});' });
  });
  await page.route('**/view.js', async (route) => {
    const response = await route.fetch(), body = await response.text();
    const hook = '    dome.position.copy(camera.position);';
    assert.equal(body.split(hook).length, 2);
    await route.fulfill({ response, body: body.replace(hook, hook + '\n    window.actors = actors;') });
  });
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)');
  const settle = (ms = 400) => page.waitForTimeout(ms);
  const press = (selector, key) => (phone ? page.tap(selector) : page.keyboard.press(key));
  const until = (check) => page.waitForFunction(check);
  const shot = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: `${process.env.HC_SHOTS}/medic-${name}${phone ? '-phone' : ''}.png` });
  };
  // Where people stand and park. The drive itself is covered by other tests.
  const move = (what, to) =>
    page.evaluate(async ([what, to]) => {
      const { height, hospital } = await import('./world.js'), { pavement } = await import('./handling.js');
      const { w, p } = game(), s = p.activity?.patient, u = w.cars.find((c) => c.id === p.activity?.car);
      const side = s && pavement(s.x, s.z + 9) ? -1 : 1;
      const q = {
        hospital, door: { x: hospital.x, z: hospital.z + 9 },
        call: s && { x: s.x + 3, z: s.z + side * 7.5 }, patient: s && { x: s.x - 0.3, z: s.z + side * 1.3 },
        ambulance: u && { x: u.x, z: u.z - side * 2.2 },
      }[to];
      const y = height(q.x, q.z);
      if (what === 'unit') {
        w.cars = w.cars.filter((c) => c === u || Math.hypot(c.x - q.x, c.z - q.z) > 25); delete w.market;
        Object.assign(u, { x: q.x, z: q.z, y, a: 0, v: 0 });
      }
      Object.assign(p, { x: q.x, z: q.z, y, v: 0, floor: 'G', a: (-side * Math.PI) / 2 });
    }, [what, to]);
  await move('player', 'hospital');
  await settle();
  await press('#explore', 'F3');
  await page.locator('#content button', { hasText: 'Iniciar plantão' }).click();
  await page.locator('#content button', { hasText: 'Paramédico' }).click();
  await until(() => game().p.activity?.patient);
  if (await page.locator('#modal[open]').count()) await page.click('#close');
  await settle();
  // A busy computer takes a moment to draw the first line.
  await page.locator('#goal').filter({ hasText: 'Paciente esperando' }).waitFor();
  assert.match(await page.locator('#goal').innerText(), /✚ \d+% · Paciente esperando[^]*Examinar paciente · \d+ m/);
  assert.ok(await page.locator('#care').isHidden());
  await page.evaluate(() => (game().p.activity.patient.needs = ['splint', 'oxygen']));
  // Park, get out and walk to the patient.
  await move('unit', 'call');
  await settle();
  await press('#use', 'f');
  await until(() => !game().w.cars.some((c) => c.driver === game().p.id));
  await move('player', 'patient');
  await page.waitForFunction(() => document.getElementById('use').textContent.includes('Examinar paciente'));
  const scene = () =>
    page.evaluate(() => {
      const { p } = game(), j = p.activity, find = (start) => [...actors].find(([k]) => k.startsWith(start))?.[1];
      const person = find('p' + p.id), patient = find('patient' + j.id + j.call);
      return { kneels: [...actors.keys()].some((k) => k.startsWith('p' + p.id) && k.includes('aid')), shown: !!person?.visible, patient: !!patient?.visible };
    });
  assert.deepEqual(await scene(), { kneels: false, shown: true, patient: true });
  await page.evaluate(() => (game().cam.first = true));
  await press('#use', 'f');
  await until(() => game().p.activity.care);
  await settle();
  assert.deepEqual(await scene(), { kneels: true, shown: true, patient: true }, 'seen from outside, also from first person');
  await page.waitForSelector('#care:visible');
  await shot('choose');
  const { width, height } = page.viewportSize(), bar = await page.locator('#care').boundingBox();
  assert.ok(bar.x >= 0 && bar.x + bar.width <= width && bar.y >= 0 && bar.y + bar.height <= height);
  for (const id of ['radar', 'panels', 'pad'].filter((id) => !phone || id !== 'pad')) {
    const box = await page.locator('#' + id).boundingBox();
    if (!box) continue;
    assert.ok(
      bar.x + bar.width <= box.x || box.x + box.width <= bar.x || bar.y + bar.height <= box.y || box.y + box.height <= bar.y,
      'the buttons do not cover #' + id,
    );
  }
  assert.match(await page.locator('#goal').innerText(), /Perna machucada \+ Falta de ar/);
  const state = () => page.evaluate(() => game().p.activity.patient.state);
  const before = await state();
  await press('#care [data-care="0"]', '1');
  await until(() => game().p.activity.wrong);
  assert.ok((await state()) < before - 8);
  await page.waitForSelector('#care:visible');
  await press('#care [data-care="1"]', '2');
  await until(() => game().p.activity.patient.given.includes('splint'));
  await page.waitForSelector('#care:visible');
  assert.ok(await page.locator('#care [data-care="1"]').isDisabled());
  await press('#care [data-care="2"]', '3');
  await page.waitForFunction(() => document.getElementById('use').textContent.includes('Colocar na maca'));
  await shot('treated');
  assert.ok(await page.locator('#care').isHidden());
  await press('#use', 'f');
  await page.waitForFunction(() => {
    const { w, p } = game(), u = [...actors].find(([k]) => k.startsWith('vehicle:' + p.activity.car + ':'))?.[1];
    return u?.userData.team?.visible && w.tick - p.activity.load > 90;
  });
  assert.equal((await scene()).patient, false, 'on the stretcher');
  await shot('stretcher');
  await until(() => game().p.activity.stage === 1);
  await move('player', 'ambulance');
  await settle();
  await press('#use', 'f');
  await until(() => game().w.cars.some((c) => c.driver === game().p.id));
  await settle();
  assert.match(await page.locator('#goal').innerText(), /A caminho do hospital[^]*Entregar paciente · \d+ m/);
  await move('unit', 'door');
  await page.waitForFunction(() => document.getElementById('use').textContent.includes('Entregar paciente'));
  const cash = await page.evaluate(() => game().p.cash);
  await press('#use', 'f');
  await page.waitForFunction(() => /Paciente entregue · \+\$/.test(document.getElementById('notice').textContent));
  await shot('paid');
  assert.ok((await page.evaluate(() => game().p.cash)) > cash + 900);
  assert.equal(await page.evaluate(() => game().p.activity.stage), 0, 'the next call');
  await press('#explore', 'F3');
  await page.locator('#content button', { hasText: 'Encerrar plantão' }).click();
  await page.waitForFunction(() => /Plantão encerrado · Pacientes 1 · \$/.test(document.getElementById('notice').textContent));
  assert.ok(await page.evaluate(() => !game().p.activity));
  // Every new text exists in the three languages.
  assert.deepEqual(
    await page.evaluate(async () => {
      const { strings } = await import('./strings.js');
      return `aid care bandage splint oxygen cut sprain breathless loadPatient deliverPatient medicGo medicUrgent medicCheck medicWrong
        medicLoad medicBring medicBoard medicPaid medicLost medicCalls shiftOver endShift medicHelp`
        .split(/\s+/).filter((k) => !(strings[k]?.length === 3 && strings[k].every(Boolean)));
    }),
    [],
  );
  assert.deepEqual(errors, []);
  await context.close();
}
await Promise.all([visit(false), visit(true)]);
await browser.close();
console.log('medic-ui ok');
