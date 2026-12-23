import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const url = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const pref = 'vc.hydratationCity.prefs.v1';
const errors = [];
async function open(options, lang) {
  const context = await browser.newContext({ serviceWorkers: 'block', ...options });
  if (lang) await context.addInitScript((l) => localStorage.setItem('app_lang', l), lang);
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('**/hydratation-city/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: await response.text() + '\nwindow.game = () => ({w,p,cam,guide,act,settings});' });
  });
  await page.goto(url);
  await page.waitForSelector('#time:not(:empty)');
  await page.waitForSelector('#tutor:not([hidden])');
  return page;
}
const tour = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)).tour, pref);
// Nothing of the card may cover another control, nor leave the screen.
const clear = (page, where) => page.evaluate(() => {
  const box = (e) => e.getBoundingClientRect(), a = box(document.querySelector('#tutor'));
  const out = a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight ? ['screen'] : [];
  for (const q of ['header', '#create', '#goal', '#status', '#radar', '#backpack', '#menu', '#explore', '#missions', '#use', '#passenger', '#touch button', '#touch #stick'])
    for (const e of document.querySelectorAll(q)) {
      const b = box(e);
      if (b.width && getComputedStyle(e).visibility !== 'hidden' && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push(q);
    }
  return out;
}).then((out) => assert.deepEqual(out, [], where));
const fits = (page, where) => page.evaluate(() => {
  const m = document.querySelector('#modal'), b = m.getBoundingClientRect();
  return [m.scrollWidth - m.clientWidth, m.scrollHeight - m.clientHeight, b.right > innerWidth, b.bottom > innerHeight,
    [...m.querySelectorAll('.tour-body button, .tour-tools button')].filter((o) => o.scrollWidth > o.clientWidth + 1).map((o) => o.innerText)];
}).then((o) => assert.deepEqual(o, [0, 0, false, false, []], where));

const desktop = async () => {
  const page = await open({ viewport: { width: 960, height: 640 } }, 'pt');
  const key = (k) => page.keyboard.press(k), card = page.locator('#tutor');
  const says = (text) => card.filter({ hasText: text }).waitFor({ timeout: 20000 });
  await says('Meu nome é Noa');
  await says('Pedir ajuda');
  await clear(page, 'greeting');
  await page.click('#tutor-begin');
  await says('Andar pela rua');
  assert.equal((await tour(page)).task, 'walk');
  // Doing it ticks it off, and the next one is offered.
  await page.keyboard.down('w');
  await says('Feito! Andar pela rua');
  await page.keyboard.up('w');
  assert.deepEqual((await tour(page)).done, ['walk']);
  assert.equal(await page.evaluate(() => game().cam.tutor.act?.kind), 'cheer');
  await clear(page, 'party');
  await page.click('#tutor-next');
  await says('Aperte');
  await page.keyboard.press('Space', { delay: 250 });
  await says('Feito! Pular');
  // The list by keyboard
  await key('F9');
  const modal = page.locator('#modal[open]');
  await modal.waitFor();
  await fits(page, 'menu');
  assert.equal(await modal.locator('.tour-list .ready').count(), 2);
  for (const letter of 'QWERTYUIO') {
    await key(letter);
    await fits(page, 'group ' + letter);
  }
  // A place far away: the GPS leads there, or the trip is made at once.
  await key('T');
  await page.locator('[data-task="barber"]').click();
  await says('Siga o GPS');
  await page.locator('#goal').filter({ hasText: 'Barbearia' }).waitFor({ timeout: 10000 });
  await clear(page, 'far target');
  await page.click('#tutor-direct');
  await page.waitForFunction(async () => {
    const { barber } = await import('./world.js');
    return Math.hypot(game().p.x - barber.x, game().p.z - barber.z) < 40;
  });
  await page.waitForFunction(() => {
    const { p, cam } = game();
    return cam.tutor.way === 'foot' && Math.hypot(p.x - cam.tutor.x, p.z - cam.tutor.z) < 6;
  });
  // Something that costs more than the player has offers a job first and comes back to it.
  await key('F9');
  await key('E');
  await page.locator('[data-task="dealer"]').click();
  await says('Ganhar dinheiro');
  await page.click('#tutor-earn');
  assert.equal((await tour(page)).task, 'delivery');
  // A done one can be done again and stays ticked.
  await key('F9');
  await key('Q');
  await page.locator('[data-task="jump"]').click();
  await says('Aperte');
  await page.keyboard.press('Space', { delay: 250 });
  await says('Feito! Pular');
  assert.deepEqual((await tour(page)).done, ['walk', 'jump']);
  // Leo takes over, goes away and comes back; everything survives a reload.
  await key('F9');
  await page.click('#tour-swap');
  await key('Escape');
  await says('Leo');
  assert.equal(await page.evaluate(() => game().cam.tutor.who), 'leo');
  await key('F9');
  await page.click('#tour-call');
  await page.waitForFunction(() => game().cam.tutor.way === 'away' && document.querySelector('#tutor').hidden);
  await page.locator('#notice').filter({ hasText: 'Pedir ajuda' }).waitFor();
  await page.reload();
  await page.waitForFunction(() => window.game && document.querySelector('#time').textContent);
  await page.waitForTimeout(400);
  assert.equal(await card.isVisible(), false);
  assert.deepEqual(Object.entries(await tour(page)).filter(([k]) => ['done', 'who', 'hidden'].includes(k)).sort(), [['done', ['walk', 'jump']], ['hidden', true], ['who', 'leo']]);
  // Asking for help in Actions brings the guide back and opens the list.
  await key('o');
  await page.locator('#action-options button').filter({ hasText: 'Pedir ajuda' }).click();
  await modal.waitFor();
  await key('Escape');
  await page.waitForFunction(() => game().cam.tutor.way === 'foot' && !document.querySelector('#tutor').hidden);
  await page.locator('#action-options button').filter({ hasText: 'Atividades' }).waitFor();
  await key('o');
  // Starting over asks first.
  await key('F9');
  await page.click('#tour-reset');
  assert.equal((await tour(page)).done.length, 2);
  await page.click('#tour-reset-yes');
  assert.deepEqual((await tour(page)).done, []);
  await key('Escape');
  // Photos: the card leaves and the tutor stays in the picture.
  await key('F4');
  await page.waitForSelector('body.photo');
  assert.equal(await card.evaluate((e) => getComputedStyle(e).display === 'none' || getComputedStyle(e).visibility === 'hidden' || !e.getClientRects().length), true);
  await key('F4');
  await page.context().close();
  console.log('PASS checklist, GPS, trips, money, swap, reset, reload');
};
// In the cabin the guide is drawn at a fixed place beside the player.
const cabin = async () => {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 640, height: 480 } });
  // A guide chosen under an old name becomes the present one.
  await context.addInitScript((key) => localStorage.setItem(key, JSON.stringify({ quality: 'low', tour: { met: true, who: 'nina' } })), pref);
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/hydratation-city/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: await response.text() + '\nwindow.game = () => ({w,p,cam,act});' });
  });
  await page.route('**/hydratation-city/view.js', async (route) => {
    const response = await route.fetch(), body = await response.text(), hook = '    dome.position.copy(camera.position);';
    assert.equal(body.split(hook).length, 2);
    await route.fulfill({ response, body: body.replace(hook, hook + '\n    window.actors = actors; window.onDraw?.(q);') });
  });
  await page.goto(url);
  await page.waitForFunction(() => window.game && window.actors && document.querySelector('#time').textContent);
  await page.evaluate(async () => {
    const { lifts } = await import('./yuki.js'), { height } = await import('./world.js'), { p, act, cam } = game(), { x, z } = lifts[0].base;
    if (cam.tutor.who !== 'noa') throw Error(cam.tutor.who);
    Object.assign(p, { x, z, y: height(x, z), floor: 'G', v: 0 });
    act('takeLift');
    document.querySelector('#modal').close();
  });
  await page.waitForFunction(() => game().p.v > 12, null, { timeout: 25000 });
  const rows = await page.evaluate(() => new Promise((done) => {
    const rows = [];
    window.onDraw = (q) => {
      const g = [...actors].find(([k]) => k.startsWith('tutorNoa'))[1], c = Math.cos(q.a), s = Math.sin(q.a), dx = g.position.x - q.x, dz = g.position.z - q.z;
      rows.push([dx * c + dz * s, dz * c - dx * s, g.position.y - q.y]);
      if (rows.length === 30) done(rows, (window.onDraw = null));
    };
  }));
  for (const row of rows) row.forEach((v, i) => assert(Math.abs(v - rows[0][i]) < 0.002 && Math.abs(v - [0, 0.55, 0.03][i]) < 0.03, 'steady in the cabin: ' + row));
  // The tag over the head is written in the language of the page.
  await page.evaluate(() => {
    const s = document.querySelector('#lang-switcher');
    s.value = 'ja';
    s.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await page.waitForFunction(() => [...actors].some(([k]) => k.startsWith('tutorノア')) && document.querySelector('#tutor').innerText.includes('ノア'));
  await context.close();
  console.log('PASS steady in the cabin of the lift');
};
const phone = (width, height) => async () => {
  const page = await open({ viewport: { width, height }, hasTouch: true, isMobile: true });
  for (const [lang, begin, title] of [['en', 'Yes', 'What do you want'], ['pt', 'Sim', 'O que você quer'], ['ja', '', '']]) {
    await page.evaluate((l) => {
      const s = document.querySelector('#lang-switcher');
      s.value = l;
      s.dispatchEvent(new Event('change', { bubbles: true }));
    }, lang);
    await page.waitForFunction((l) => document.documentElement.lang.startsWith(l), lang);
    await page.waitForTimeout(250);
    if (begin) assert.match(await page.locator('#tutor-begin').innerText(), new RegExp(begin));
    await clear(page, lang + ' greeting ' + width);
    await page.locator('#tutor-menu').tap();
    if (title) assert.match(await page.locator('#modal').innerText(), new RegExp(title));
    for (const i of [0, 2, 4]) {
      await page.locator('.tour-groups button').nth(i).tap();
      await fits(page, `${lang} ${width} group ${i}`);
    }
    // Every text of the card in this language and size
    const worst = await page.evaluate(async () => {
      document.querySelector('#modal').close();
      const { tasks } = await import('./tutor-tasks.js'), { guide, settings } = game(), out = [];
      const others = ['#touch button', '#radar', '#create', '#goal', '#backpack', '#menu', '#explore', '#missions', '#status'];
      for (const task of tasks.filter((o) => !o.room)) {
        Object.assign(settings.tour, { task: task.id, met: true, small: false });
        guide.refresh();
        const a = document.querySelector('#tutor').getBoundingClientRect();
        if (a.right > innerWidth || a.bottom > innerHeight - 4) out.push(task.id + ' leaves the screen');
        for (const q of others)
          for (const e of document.querySelectorAll(q)) {
            const b = e.getBoundingClientRect();
            if (b.width && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push(task.id + ' over ' + q);
          }
      }
      Object.assign(settings.tour, { task: null, met: false });
      guide.refresh();
      return out;
    });
    assert.deepEqual(worst, [], lang + ' ' + width);
  }
  await page.context().close();
  console.log('PASS phone', width, 'x', height, 'in three languages');
};
try {
  await Promise.all([desktop().then(cabin), phone(390, 780)(), phone(844, 390)()]);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
