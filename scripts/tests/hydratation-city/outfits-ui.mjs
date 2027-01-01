// The person at the counter of both shops, the wardrobe in the inventory and Noa's.
// HC_SHOTS=<dir> keeps pictures.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: await response.text() + '\nwindow.game = () => ({w,p,cam,guide});' });
  });
  // Who was drawn with a skateboard on the back. 1 is the player, 3 is Noa.
  await page.route('**/models.js', async (route) => {
    const response = await route.fetch(), head = 'look, clothes, weapon) {\n';
    const body = await response.text();
    assert(body.includes(head));
    await route.fulfill({ response, body: body.replace(head, head + '  if (clothes && !fixedPose) (window.boards ??= {})[index] = packed;\n') });
  });
  await page.addInitScript(() => localStorage.setItem('app_lang', localStorage.getItem('app_lang') ?? 'pt'));
  const snap = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/outfits-' + name + '.png' });
  };
  const key = (k) => page.keyboard.press(k);
  const wait = (selector, hasText) => page.locator(selector).filter({ hasText }).first().waitFor();
  const closed = () => page.waitForSelector('#modal[open]', { state: 'detached' }).catch(() => assert.fail('still open'));
  const ready = () => page.waitForFunction(() =>
    document.querySelector('#modal[open] .barber-portrait canvas')?.getContext('2d').getImageData(0, 0, 1, 1).data[3] > 0);
  const picture = () => page.locator('.barber-portrait canvas').evaluate((c) => c.toDataURL());
  const looks = () => page.evaluate(() => {
    const { p } = game();
    return structuredClone({ clothes: p.clothes, hair: p.hair, cash: p.cash, noa: p.noa });
  });
  const pressed = () => page.locator('.wearers [aria-pressed=true]').textContent();
  const checkout = page.locator('.barber-checkout button');
  const checkLayout = async (width, height) => {
    await page.setViewportSize({ width, height });
    const spare = await page.locator('#modal').evaluate((el) => [el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight]);
    assert.deepEqual(spare, [0, 0], width + 'x' + height + ' ' + spare);
  };
  const sizes = async () => {
    for (const size of [[1280, 800], [900, 600], [780, 380], [960, 640]]) await checkLayout(...size);
  };
  const stand = (place, dz, cash) => page.evaluate(async ([place, dz, cash]) => {
    const { pose } = await import('./core.js'), at = (await import('./world.js'))[place];
    Object.assign(game().p, pose(at.x, at.z + dz, Math.PI / 2), { cash });
    game().w.people = [];
  }, [place, dz, cash]);
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  await stand('clothingStore', 0, 1000);
  await key(';');
  await key('3');
  await page.waitForFunction(() => game().guide.tutor.way === 'foot');
  const before = await looks();

  // The shop: something for each one, without losing the first choice on the way.
  await wait('#use', 'Loja de roupas');
  await key('f');
  await ready();
  assert.match(await pressed(), /Você/);
  await page.click('[data-style="hoodie"]');
  await wait('.barber-checkout button', 'Pagar · $180');
  await sizes();
  await snap('shop-you');
  const you = await picture();
  await key('n');
  await ready();
  assert.match(await pressed(), /Noa/);
  await page.waitForFunction((you) => document.querySelector('.barber-portrait canvas').toDataURL() !== you, you);
  assert(await checkout.isDisabled());
  assert.equal(await page.locator('[data-part="top"] [data-style="dress"]').count(), 1);
  await page.click('[data-style="dress"]');
  await page.click('[data-part="top"] [data-color="#9755eb"]');
  await wait('.barber-checkout button', 'Pagar · $220');
  await sizes();
  await snap('shop-noa');
  await key('p');
  await wait('#notice', 'Noa · Roupa trocada');
  // The player's sweater is still on the counter.
  await wait('.barber-checkout button', 'Pagar · $180');
  assert.match(await pressed(), /Você/);
  await key('p');
  await closed();
  let now = await looks();
  assert.equal(now.cash, 600);
  assert.equal(now.clothes.top.style, 'hoodie');
  assert.deepEqual(now.noa.clothes.top, { style: 'dress', color: '#9755eb' });
  await page.waitForFunction(() => game().guide.tutor.clothes.top.style === 'dress');
  await page.waitForTimeout(500);
  await snap('worn');

  // The barber cuts her hair and leaves the rest of her alone.
  await stand('barber', 0, 600);
  await wait('#use', 'Barbearia');
  await key('f');
  await ready();
  assert.equal(await page.locator('.clothing-tabs button').count(), 3);
  await sizes();
  await key('n');
  await ready();
  assert.equal(await page.locator('.clothing-tabs button').count(), 0);
  await page.click('[data-style="bob"]');
  await page.click('[data-color="#ff70af"]');
  await wait('.barber-checkout button', 'Pagar · $130');
  await sizes();
  await snap('barber-noa');
  await key('p');
  await wait('#notice', 'Noa · Novo visual salvo');
  await closed();
  now = await looks();
  assert.equal(now.cash, 470);
  assert.deepEqual(now.hair, before.hair);
  assert.deepEqual([now.noa.hair.style, now.noa.hair.color], ['bob', '#ff70af']);
  await page.waitForFunction(() => game().guide.tutor.hair.style === 'bob');

  // The wardrobe in the inventory, out in the street.
  await stand('barber', -13, 470);
  await key('i');
  await page.waitForSelector('#outfits');
  await page.waitForTimeout(300);
  await snap('bag');
  await key('q');
  await ready();
  await wait('#title', 'Roupas');
  assert.equal(await page.locator('.closet-pieces[data-part="top"] button').count(), 2);
  assert(await checkout.isDisabled());
  await page.click('.closet-pieces [data-style="tee"]');
  await wait('.barber-checkout button', 'Vestir');
  await sizes();
  await snap('closet-you');
  await key('p');
  await closed();
  await wait('#notice', 'Roupa trocada');
  now = await looks();
  assert.equal(now.clothes.top.style, 'tee');
  assert.equal(now.cash, 470);
  await key('i');

  // Her menu opens on her.
  await key(';');
  await page.click('#duoSettings');
  await page.waitForSelector('#duoClothes');
  await snap('menu-noa');
  await key('q');
  await ready();
  assert.match(await pressed(), /Noa/);
  await wait('.barber-line output', 'Só a legging aparece');
  await snap('closet-noa');
  await page.click('.closet-pieces [data-style="hoodie"]');
  await key('p');
  await closed();
  // She wears it from the next picture on.
  await page.waitForFunction(() => game().guide.tutor.clothes.top.style === 'hoodie');
  now = await looks();
  assert.equal(now.noa.clothes.top.style, 'hoodie');

  // Swimwear and bare feet: bought once for each one, in a chosen color.
  await stand('clothingStore', 0, 1000);
  await wait('#use', 'Loja de roupas');
  await key('f');
  await ready();
  assert.equal(await page.locator('.clothing-tabs button').count(), 4);
  await key('h');
  await wait('.clothing-tabs [aria-pressed=true]', 'Praia');
  const man = !!await page.locator('[data-style="trunks"]').count(), mine = man ? 'trunks' : 'onepiece';
  assert.deepEqual(await page.locator('[data-part="swim"] [data-style]').evaluateAll((all) => all.map((b) => b.dataset.style)),
    man ? ['none', 'trunks'] : ['none', 'bikini', 'onepiece']);
  await page.click(`[data-style="${mine}"]`);
  await page.click('[data-part="swim"] [data-color="#ef622c"]');
  await wait('.barber-checkout button', man ? 'Pagar · $65' : 'Pagar · $95');
  await sizes();
  await snap('swim-you');
  // The shoes came off with the clothes. There is no color for bare feet.
  await key('s');
  await wait('[data-part="shoes"] [aria-pressed=true]', 'Descalço');
  assert(!await page.locator('[data-part="shoes"] .barber-colors').isVisible());
  await sizes();
  await snap('bare-you');
  await key('n');
  await ready();
  await key('h');
  assert.equal(await page.locator('[data-part="swim"] [data-style="trunks"]').count(), 0);
  for (const [style, color, price] of [['bikini', '#009c95', 80], ['onepiece', '#9755eb', 95]]) {
    await page.click(`[data-style="${style}"]`);
    await page.click(`[data-part="swim"] [data-color="${color}"]`);
    await wait('.barber-checkout button', 'Pagar · $' + price);
    await page.waitForTimeout(200);
    await snap('swim-' + style);
    await key('p');
    await wait('#notice', 'Noa · Roupa trocada');
    // Back to the player, whose choice is still waiting.
    assert.match(await pressed(), /Você/);
    if (style === 'bikini') {
      await key('n');
      await ready();
      await key('h');
    }
  }
  await key('p');
  await closed();
  now = await looks();
  assert.equal(now.cash, 1000 - 80 - 95 - (man ? 65 : 95));
  assert.deepEqual([now.clothes.swim, now.clothes.shoes.style], [{ style: mine, color: '#ef622c' }, 'bare']);
  assert.deepEqual([now.noa.clothes.swim, now.noa.clothes.shoes.style], [{ style: 'onepiece', color: '#9755eb' }, 'bare']);
  await page.waitForFunction(() => game().guide.tutor.clothes.swim.style === 'onepiece');
  await page.waitForTimeout(700);
  await snap('swim-worn');

  // At home in the wardrobe: from the one-piece to the bikini, and back to dry clothes.
  await stand('barber', -13, 470);
  await key(';');
  await key('q');
  await key('q');
  await ready();
  await key('h');
  assert.equal(await page.locator('.closet-pieces[data-part="swim"] button').count(), 3);
  await page.click('.closet-pieces [data-style="bikini"]');
  await sizes();
  await snap('closet-swim');
  await key('p');
  await closed();
  await page.waitForFunction(() => game().guide.tutor.clothes.swim.style === 'bikini');
  const original = await looks();
  await key(';');
  await page.click('#duoSettings');
  await page.click('#duoBuild');
  await ready();
  const bust = page.locator('input[data-part="bust"]');
  assert.equal(await bust.inputValue(), '1');
  const previousBuild = await picture();
  await bust.press('End');
  assert(await checkout.isEnabled());
  await page.waitForFunction((old) => document.querySelector('.barber-portrait canvas').toDataURL() !== old, previousBuild);
  await key('r');
  assert.equal(await bust.inputValue(), '1');
  await bust.press('End');
  await page.locator('input[data-part="hips"]').press('End');
  await sizes();
  await snap('noa-build');
  await key('p');
  await closed();
  await page.waitForFunction(() => game().guide.tutor.hair.me === 'f3000hql');
  assert.equal((await looks()).noa.hair.bust, 3);
  assert.deepEqual((await looks()).hair, original.hair);
  assert.equal((await looks()).cash, original.cash);
  await key('i');
  await key('q');
  await ready();
  await key('h');
  await page.click('.closet-pieces [data-style="none"]');
  await key('p');
  await closed();
  now = await looks();
  assert.equal(now.cash, 470);
  assert.equal(now.clothes.swim.style, 'none');
  assert.notEqual(now.clothes.shoes.style, 'bare');
  assert.equal(now.clothes.top.style, 'tee');
  await key('i');

  // Barefoot with everyday clothes.
  await key('i');
  await key('q');
  await ready();
  await key('s');
  await page.click('.closet-pieces [data-style="bare"]');
  await wait('.barber-checkout button', 'Vestir');
  await key('p');
  await closed();
  now = await looks();
  assert.deepEqual([now.clothes.shoes.style, now.clothes.swim.style], ['bare', 'none']);
  await key('i');
  await page.waitForTimeout(500);
  await snap('bare-worn');

  // What shows on the back, for the player and for her.
  await page.evaluate(() => { const { p } = game(); if (!p.owned.includes('skate')) p.owned.push('skate'); });
  await key('i');
  await key('q');
  await ready();
  await key('m');
  const shown = () => page.locator('.back-items button').evaluateAll((all) => all.map((b) => b.getAttribute('aria-checked')));
  assert.deepEqual(await shown(), ['true', 'true']);
  await page.waitForTimeout(300);
  await sizes();
  await snap('back-both');
  let last = await picture();
  for (const [k, state, name] of [['.', ['true', 'false'], 'pack'], [',', ['false', 'false'], 'none'], ['.', ['false', 'true'], 'board']]) {
    await key(k);
    assert.deepEqual(await shown(), state);
    await page.waitForFunction((old) => document.querySelector('.barber-portrait canvas').toDataURL() !== old, last);
    last = await picture();
    await snap('back-' + name);
  }
  await key('.');
  await key('p');
  await closed();
  assert.deepEqual((await looks()).clothes.hidden, ['pack', 'board']);
  await key('i');
  await page.waitForTimeout(600);
  await snap('back-street');
  assert.equal(await page.evaluate(() => boards[1]), false);
  await key(';');
  await page.click('#duoSettings');
  await page.click('#duoClothes');
  await ready();
  await key('m');
  assert.deepEqual(await shown(), ['true', 'false']);
  await key('.');
  await key('p');
  await closed();
  now = await looks();
  assert.deepEqual([now.clothes.hidden, now.noa.clothes.hidden], [['pack', 'board'], []]);
  await page.waitForFunction(() => game().guide.tutor.clothes.hidden.length === 0);
  await page.waitForTimeout(600);
  await snap('back-noa');
  await page.waitForFunction(() => boards[3] === true && boards[1] === false);

  // Kept after a reload, with a full wardrobe and in the other languages.
  await page.evaluate(async () => {
    const { p } = game(), { fabrics, garments } = await import('./clothing.js');
    for (const style of ['tee', 'hoodie', 'jacket'])
      for (const color of Object.values(fabrics))
        if (!p.wardrobe.top.some((o) => o.style === style && o.color === color)) p.wardrobe.top.push({ style, color });
  });
  await page.reload();
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  await page.waitForFunction(() => game().guide.tutor.hair.style === 'bob');
  assert.deepEqual((await looks()).noa, now.noa);
  for (const [lang, title, name] of [['ja', '服', 'ノア'], ['en', 'Clothes', 'Noa']]) {
    await page.selectOption('#lang-switcher', lang);
    await key('i');
    await page.click('#outfits');
    await ready();
    await wait('#title', title);
    await wait('.wearers', name);
    await sizes();
    await snap('closet-' + lang);
    await key('Escape');
    await closed();
    await key('i');
  }
  await page.click('#theme-switcher');
  await key('i');
  await page.click('#outfits');
  await ready();
  await snap('closet-light');
  assert.deepEqual(errors, []);
  console.log('PASS shop and barber for two, swimwear and bare feet, wardrobe in the inventory and in the menu of Noa, reload, EN/PT/JA');
} finally {
  await browser.close();
}
