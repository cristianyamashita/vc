import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on('pageerror', (e) => { errors.push(e.message); console.error(e.message, e.stack); });
  page.on('console', (m) => { if (m.type() === 'error') { errors.push(m.text()); console.error(m.text().slice(0, 200)); } });
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({
      welcomed: true, sound: false, music: false, quality: 'high', characterSeen: true,
      tour: { met: true, hidden: true },
    }));
  });
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: await response.text() +
      '\nwindow.game = () => ({w, p, cam, pair, pilot, guide, car: driver(w,p)});' });
  });
  const key = (k) => page.keyboard.press(k);
  const snap = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/duo-' + name + '.png' });
  };
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForSelector('#time:not(:empty)');
  const female = process.argv.includes('--female'), partner = female ? 'Léo' : 'Noa';
  if (female) {
    await page.evaluate(() => { game().p.hair.me = 'f2000'; });
    await page.waitForFunction(() => game().guide.tutor.who === 'leo' && document.querySelector('#tutor-menu').textContent.includes('Léo'));
  }
  // The only button stays above the map, even after dismissing Noa.
  assert.equal(await page.locator('header #noa').count(), 0);
  assert.equal((await page.locator('#tutor-menu').innerText()).replace(/\s+/g, ' ').trim(), '; ' + partner);
  await page.click('#tutor-menu');
  await page.waitForSelector('#duoCover');
  await key('Escape');
  await key(';');
  await page.waitForSelector('#duoCover');
  assert(await page.isDisabled('#duoCover'));
  assert(await page.isDisabled('#duoConvoy'));
  assert(await page.isEnabled('#duoRear'));
  assert.match(await page.innerText('#duoGuide'), /Guia do jogo · \d+\/\d+/);
  assert.equal(await page.locator('#duo-menu p, #duo-menu small').count(), 0);
  assert.equal(await page.innerText('#title'), 'Dupla com ' + partner);
  await page.click('#duoGuide');
  assert.equal(await page.locator('#tour-swap').count(), 0);
  assert.match(await page.innerText('.tour-top strong'), new RegExp(partner));
  await key('Escape');
  await key(';');
  if (female) {
    await page.click('#duoSettings');
    await page.click('#duoBuild');
    assert.equal(await page.locator('input[data-part="bust"]').count(), 0);
    await key('g');
    await page.click('[data-part=tone] button:nth-child(2)');
    await key('p');
    await page.waitForFunction(() => game().p.leo?.hair.me === 'm1010');
    assert.equal(await page.evaluate(() => game().p.hair.me), 'f2000');
    await key(';');
  }
  await page.click('#duoFight');
  await page.waitForFunction(() => game().w.drill === 'fight' && game().guide.tutor.fight?.kind);
  assert.equal(await page.evaluate(() => game().guide.tutor.who), female ? 'leo' : 'noa');
  await key('q');
  await page.waitForFunction(() => game().w.fights?.[game().p.lot]?.kind === 'punch');
  await key(';');
  await key('x');
  await page.waitForFunction(() => !game().w.drill);
  await key(';');
  await key('3');
  await page.waitForFunction(() => game().guide.tutor.way === 'foot');
  await key(';');
  await key('4');
  assert(await page.evaluate(() => game().guide.waiting));
  await page.evaluate(async () => {
    const { w,p } = game();
    const { pose, vehicle } = await import('./core.js');
    Object.assign(p, pose(-240, 3, 0));
    w.people = [];
    w.cars = [Object.assign(vehicle('pair-car', 'car', -240, 3, 0), { driver: p.id })];
    w.hour = 12;
    w.rain = 0;
  });
  await page.waitForFunction(() => game().car?.id === 'pair-car');
  await key(';');
  await snap('menu');
  await key('3');
  await page.waitForFunction(() => game().guide.tutor.car === 'pair-car');
  await key(';');
  await page.click('#duoStay');
  await key('f');
  await page.waitForFunction(() => !game().car && game().guide.tutor.car === 'pair-car');
  await key('f');
  await page.waitForFunction(() => game().car && game().guide.tutor.car === 'pair-car');
  await key(';');
  await page.click('#duoConvoy');
  await page.waitForFunction(() => !game().car && game().guide.tutor.soloDriver);
  await key('f');
  await page.waitForFunction(() => game().car && !game().guide.tutor.soloDriver);
  await key(';');
  await key('1');
  await page.waitForFunction(() => game().pair.active && game().guide.tutor.car === 'pair-car');
  await page.keyboard.down('w');
  await page.waitForFunction(() => game().car.v > 4);
  await page.keyboard.up('w');
  await snap('cover');
  assert.equal(await page.evaluate(() => game().w.shots?.length || 0), 0);
  await page.evaluate(async () => {
    const { w,p,car } = game();
    const { vehicle } = await import('./core.js');
    const { report, enlist } = await import('./police.js');
    const patrol = Object.assign(vehicle('unit', 'car', car.x - 22, car.z, 0), { police: 'beat', cops: 2 });
    w.cars.push(patrol);
    report(w,p,p);
    enlist(w,patrol,p);
  });
  await page.waitForFunction(() => game().cam.cover && game().w.cars.find((c) => c.id === 'unit').damage > 0, null, { timeout: 12000 });
  assert.equal(await page.evaluate(() => game().guide.tutor.who), female ? 'leo' : 'noa');
  await snap('defend');
  await page.evaluate(async () => {
    const { w,p } = game();
    const { endPursuit } = await import('./police.js');
    endPursuit(w,p);
    w.cars.length = 1;
    delete p.readyAt;
  });
  console.log('PASS call, wait, live pursuit, automatic cover and manual driving');
  await key(';');
  await key('2');
  await page.waitForSelector('.map-layout');
  await key('W');
  // On the seat beside her, without a weapon, and still there after looking around.
  await page.waitForFunction(() => game().cam.ride && game().pilot.active);
  await page.waitForFunction(() => game().car.v > 5);
  assert(await page.evaluate(() => !game().cam.gunner && document.querySelector('#combat').hidden));
  assert(await page.evaluate(() => document.querySelector('#tutor-menu').classList.contains('playing')));
  assert.equal(await page.locator('#passenger').innerText(), 'G · Sair pela janela');
  await snap('seat');
  // Faster with 2, calmly with 1, and both in the menu. The gears stay hers.
  const status = (text) => page.locator('#goal').filter({ hasText: text }).waitFor();
  await status('Janela G · Dirigir H · Mais rápido 2');
  await key('2');
  await page.waitForFunction(() => game().pair.brisk && game().pilot.brisk && game().car.fast && game().cam.ride);
  await page.locator('#notice').filter({ hasText: 'Pode deixar, vou acelerar!' }).waitFor();
  await status(partner + ' ao volante, com pressa');
  await status('Mais calma 1');
  await page.waitForFunction(() => game().car.v * 3.6 > 55);
  await snap('faster');
  await key(';');
  await page.waitForSelector('#duoCalm');
  assert.equal((await page.locator('#duoCalm').innerText()).replace(/\s+/g, ' ').trim(), 'V Vá com calma');
  assert.equal(await page.locator('#duoFaster').count(), 0);
  await snap('pace');
  await key('v');
  await page.waitForFunction(() => !game().pilot.brisk && !game().car.fast && game().pilot.active);
  await page.locator('#notice').filter({ hasText: 'Tá bom, vou com calma.' }).waitFor();
  await key(';');
  await page.waitForSelector('#duoFaster');
  await key('v');
  await page.waitForFunction(() => game().pilot.brisk);
  await key('1');
  await page.waitForFunction(() => !game().pair.brisk && !game().pilot.brisk && game().cam.ride);
  await key('Space');
  await key('c');
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => game().cam.yaw < -0.3);
  await page.keyboard.up('ArrowLeft');
  await snap('cabin');
  await key('c');
  assert(await page.evaluate(() => game().cam.ride && game().pilot.active && !game().w.shots?.length));
  // Out of the window, back and out again.
  await key('g');
  await page.waitForFunction(() => game().cam.gunner);
  await page.click('#passenger');
  await page.waitForFunction(() => game().cam.ride && !game().cam.gunner && game().pilot.active);
  await key('g');
  await page.waitForFunction(() => game().cam.gunner);
  await page.waitForSelector('#reticle');
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => game().cam.yaw > 0.45);
  await page.keyboard.up('ArrowRight');
  await snap('passenger');
  assert.equal(await page.locator('#holster span').innerText(), 'Dirigir');
  assert(await page.evaluate(() => {
    const a = document.querySelector('#combat').getBoundingClientRect();
    const b = document.querySelector('#speed').getBoundingClientRect();
    return b.right <= a.left || b.top >= a.bottom;
  }));
  await key('Space');
  await page.waitForFunction(() => game().p.readyAt > 0);
  // Space never brakes. A slide can only be Noa's own, once the shot has brought the police.
  assert(await page.evaluate(() => game().pilot.companion && (game().pilot.fleeing || !game().car.brakeSlide) && !game().p.weapon));
  await key('a');
  await page.waitForFunction(() => !game().pair.active && !game().cam.gunner && !game().cam.ride);
  await page.waitForSelector('#reticle', { state: 'hidden' });
  await key(';');
  await key('5');
  await page.waitForFunction(() => game().pilot.companion);
  // The shots brought the police, and she loses them where it goes best.
  await page.evaluate(async () => {
    const { w, p } = game();
    const { endPursuit } = await import('./police.js');
    endPursuit(w, p);
    w.cars.length = 1;
  });
  await page.waitForFunction(() => game().pilot.companion && !game().pilot.fleeing);
  // Anywhere without police: only offered in a chase, and not twice.
  await key('h');
  await page.waitForFunction(() => !game().pilot.active && !game().cam.ride);
  await key(';');
  await page.waitForSelector('#duoCover');
  assert.equal(await page.locator('#duoAway').count(), 0);
  await key('Escape');
  await page.evaluate(async () => {
    const { w, p, car } = game();
    const { vehicle } = await import('./core.js');
    const { report, enlist } = await import('./police.js');
    const patrol = Object.assign(vehicle('unit', 'car', car.x - 60 * Math.cos(car.a), car.z - 60 * Math.sin(car.a), car.a), { police: 'beat', cops: 2 });
    w.cars.push(patrol);
    report(w, p, p);
    enlist(w, patrol, p);
  });
  await key(';');
  await page.waitForSelector('#duoAway');
  await snap('away');
  await key('7');
  await page.waitForFunction(() => game().pilot.aimless && game().pilot.fleeing && game().cam.ride && !game().cam.gunner);
  await page.locator('#goal').filter({ hasText: 'fugindo da polícia' }).waitFor();
  await key(';');
  await page.waitForSelector('#duoCover');
  assert.equal(await page.locator('#duoAway').count(), 0);
  await key('Escape');
  await page.evaluate(async () => {
    const { w, p } = game();
    const { endPursuit } = await import('./police.js');
    endPursuit(w, p);
    w.cars.length = 1;
  });
  await page.locator('#goal').filter({ hasText: 'vai encostar em' }).waitFor();
  await page.waitForFunction(() => !game().pilot.active && !game().cam.ride && Math.abs(game().car.v) < 1, null, { timeout: 60000 });
  await page.locator('#notice').filter({ hasText: 'Tudo calmo. O volante é seu.' }).waitFor();
  // The point that was marked before is still there, and the map of Noa offers it.
  await key('m');
  await page.waitForSelector('.map-layout');
  assert.equal(await page.locator('#map-marked').count(), 0);
  await key('Escape');
  await key(';');
  await key('2');
  assert.equal((await page.locator('#map-marked').innerText()).replace(/\s+/g, ' '), 'P Ponto marcado · Oficina');
  await snap('marked');
  await key('p');
  await page.waitForFunction(() => game().pilot.companion && !game().pilot.aimless && game().pilot.target.place === 'workshop');
  // The checkbox of the map changes the way she is on, and stays.
  await key('m');
  await page.waitForSelector('#map-streets');
  const low = () => page.getAttribute('#map-streets', 'aria-pressed');
  assert.equal(await low(), 'false');
  assert.equal(await page.getAttribute('#map-streets', 'title'), 'Ignorar vias expressas');
  await key('/');
  assert.equal(await low(), 'true');
  await snap('streets');
  await key('Escape');
  assert(await page.evaluate(() => game().pilot.companion && game().pilot.route.every((q) => q.floor === 'G') &&
    JSON.parse(localStorage.getItem('vc.hydratationCity.prefs.v1')).byStreets === true));
  await key('h');
  await page.waitForFunction(() => !game().pilot.active && !game().cam.gunner && !game().cam.ride);
  // From the eyes of the driver straight to those of the passenger, and out to theirs.
  await page.evaluate(() => { game().cam.first = true; });
  await key(';');
  await key('5');
  await page.waitForFunction(() => game().cam.ride && game().cam.first && game().guide.tutor.car === 'pair-car');
  await page.waitForTimeout(400);
  await snap('eyes');
  await key('g');
  await page.waitForFunction(() => game().cam.gunner && !game().cam.shoulder);
  // Another destination on the way: she drives on, and the player stays at the window.
  const before = await page.evaluate(() => game().pilot.target.x);
  await key('m');
  await page.waitForSelector('.map-layout');
  await key('3');
  await page.waitForFunction((before) => game().pilot.companion && game().pilot.target.x !== before, before);
  assert(await page.evaluate(() => game().cam.ride && game().cam.gunner && !game().cam.shoulder));
  await key('h');
  await page.waitForFunction(() => !game().cam.ride);
  // On foot the menu says what is missing. As a passenger, after an arrest long ago, she
  // takes the car, and the player keeps the seat.
  await page.evaluate(async () => {
    const { w, p } = game();
    const { pose } = await import('./core.js');
    const c = w.cars[0];
    delete c.driver;
    c.owner = p.id;
    Object.assign(c, pose(-240, 3, 0), { v: 0 });
    Object.assign(p, pose(-240, 5.2, 0), { v: 0, arrest: { at: w.tick - 900, exitUntil: w.tick - 800 } });
  });
  await page.waitForFunction(() => !game().car);
  await key(';');
  assert(await page.isDisabled('#duoDrive'));
  await key('?');
  await page.waitForSelector('.duo-hurdle');
  assert.equal(await page.locator('.duo-hurdle').innerText(), 'Entre em um carro primeiro, ao volante ou de carona (G).');
  await snap('hurdle');
  await key('Escape');
  await key('g');
  await page.waitForFunction(() => game().w.cars[0].passenger === game().p.id);
  await page.waitForSelector('#tutor-menu');
  await key(';');
  await key('2');
  await page.waitForSelector('.map-layout');
  await key('3');
  await page.waitForFunction(() => game().cam.ride && game().pilot.companion && game().car.v > 3);
  assert(await page.evaluate(() => game().w.cars[0].driver === game().p.id && !game().w.cars[0].passenger && !game().p.pursuit));
  await key('h');
  await page.waitForFunction(() => !game().cam.ride);
  assert.deepEqual(errors, []);
  console.log('PASS real map route, passenger camera, shooting, manual takeover');
} finally {
  await browser.close();
}
