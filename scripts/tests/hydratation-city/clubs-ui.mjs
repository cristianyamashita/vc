// The shooting clubs on the page: desk, choice of the weapon, target card, medal,
// map and guide, in the three languages, in the desktop window and on phones.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
import { clubById, clubPoint } from '../../../page/game/hydratation-city/clubs.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const cases = [
  { lang: 'pt', width: 960, height: 640, club: 'centro', lane: 0, gun: 'pistol',
    say: { any: 'Clube de Tiro', name: 'Clube de Tiro Central', lane: 'Raia 1 · 10 m', map: 'Clubes de tiro', gold: 'Ouro', record: 'Novo recorde', points: 'pontos', lent: 'Emprestada pelo clube', miss: 'Errou' } },
  { lang: 'en', width: 844, height: 390, touch: true, club: 'neve', lane: 1, gun: 'revolver',
    say: { any: 'Shooting Club', name: 'Snowline Shooting Club', lane: 'Lane 2 · 25 m', map: 'Shooting clubs', gold: 'Gold', record: 'New record', points: 'points', lent: 'Lent by the club', miss: 'Miss' } },
  { lang: 'ja', width: 390, height: 780, touch: true, club: 'deserto', lane: 5, gun: 'sniper',
    say: { any: '射撃クラブ', name: 'デザート射撃クラブ', lane: 'レーン 6 · 200 m', map: '射撃クラブ', gold: '金メダル', record: '新記録', points: '点', lent: 'クラブの貸し出し', miss: 'はずれ' } },
];
async function open({ lang, width, height, touch = false }) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript((l) => localStorage.setItem('app_lang', l), lang);
  // The test turns the clock by hand, so a slow computer gives the same result.
  await page.route('**/hydratation-city/app.js', async (route) => {
    const response = await route.fetch(), code = await response.text();
    const held = code.replace('const paused = opening || ', 'const paused = opening || window.hold || ');
    assert.notEqual(held, code);
    await route.fulfill({ response, body: held + '\nwindow.game=()=>({w,p,cam});window.turn=(n,input={})=>{for(let i=0;i<n;i++)step(w,{local:input});};' });
  });
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  await page.evaluate(() => {
    window.hold = true;
    const { w } = game();
    w.hour = 11;
    w.hourPaused = true;
    w.cars = w.cars.filter((c) => !c.ai);
  });
  return { page, errors };
}
const box = (page, selector) => page.evaluate((s) => {
  const e = document.querySelector(s), r = e?.getBoundingClientRect();
  return r?.width && { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
}, selector);
const apart = (a, b) => a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5;
async function fits(page) {
  assert(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth));
}
try {
  await Promise.all(cases.map(async (test) => {
    const { say, touch } = test, club = clubById(test.club), lane = club.lanes[test.lane];
    const { page, errors } = await open(test);
    const snap = (name) => process.env.HC_SHOTS && page.screenshot({ path: `${process.env.HC_SHOTS}/clubs-${test.lang}-${name}.png` });
    const stand = (u, v, turn = 0) => {
      const q = clubPoint(club, u, v);
      return page.evaluate(([x, y, z, a]) => {
        const { p, cam } = game();
        Object.assign(p, { x, y, z, a, v: 0, floor: 'G' });
        cam.yaw = cam.pitch = 0;
        turn(2);
      }, [q.x, club.y, q.z, club.a + turn]);
    };
    const use = async () => {
      await page.waitForTimeout(250);
      if (touch) await page.locator('#use').tap();
      else await page.keyboard.press('f');
    };
    // The desk explains the rules and leads to the other clubs.
    await stand(-6, -10.6, Math.PI);
    await use();
    await page.locator('#modal[open]').waitFor();
    assert.equal(await page.locator('#title').textContent(), say.name);
    assert.equal(await page.locator('#content .weapon-option').count(), 3);
    await fits(page);
    await snap('desk');
    const other = page.locator('#content .weapon-option:not(:disabled)').first();
    const target = await other.locator('strong').textContent();
    await other.click();
    await page.locator('#goal').filter({ hasText: target }).waitFor();
    // The lane offers its weapons, none of which belongs to the player.
    await stand(lane.u, -1.4);
    await use();
    await page.locator('#modal[open]').waitFor();
    const text = await page.locator('#content').textContent();
    assert(text.includes(say.lane) && text.includes(say.lent), text);
    await fits(page);
    await snap('menu');
    await page.locator(`#content [data-choice="range-${test.gun}"], #content .weapon-option`).nth(test.gun === 'revolver' ? 1 : 0).click();
    await page.locator('#range-card:not([hidden])').waitFor();
    await page.locator('#combat:not([hidden])').waitFor();
    assert.equal(await page.evaluate(() => game().p.weapon), test.gun);
    assert.equal(await page.locator('#range-card b').textContent(), say.lane);
    // Nothing on the screen covers the card, nor the card the buttons.
    const card = await box(page, '#range-card');
    assert(card.left >= 0 && card.top >= 0 && card.right <= test.width && card.bottom <= test.height, JSON.stringify(card));
    for (const other of ['#combat', '#use', '#radar', '#goal', '.panel-switches', '#status', '#touch [data-key="ArrowUp"]']) {
      const b = await box(page, other);
      if (b) assert(apart(card, b), `${test.lang}: the card covers ${other} ${JSON.stringify([card, b])}`);
    }
    await snap('card');
    // One shot into the ground, then nine in the middle.
    const fire = (dx, dy) => page.evaluate(([dx, dy, lane, a]) => {
      const { p, cam } = game();
      cam.pitch = Math.atan2(lane.y + dy - 1.58, lane.at + 1.05);
      p.a = a + Math.atan2(dx, lane.at + 1.05);
      const lift = cam.pitch / 1.48;
      turn(1, { lift });
      turn(1, { brake: -1, lift });
      turn(36, { lift });
      return JSON.parse(JSON.stringify(game().w.training[p.lot]));
    }, [dx, dy, lane, club.a]);
    const aimAt = (i) => (lane.kind === 'plates' ? [(i % lane.count - (lane.count - 1) / 2) * lane.gap, 0] : [0, 0]);
    await page.evaluate(() => turn(15)); // the weapon is raised first
    let s = await fire(lane.radius * 3, -lane.radius * 3);
    assert.deepEqual([s.shots, s.points], [1, 0]);
    await page.locator('#range-card strong').filter({ hasText: say.miss }).waitFor();
    for (let i = 0; i < 9; i++) {
      s = await fire(...aimAt(i));
      // A full row of plates needs a moment to stand up again.
      if (s.rise) await page.evaluate(() => turn(45));
    }
    assert.equal(s.shots, 10);
    assert(s.over && s.total === 90 && s.record, JSON.stringify(s));
    const end = page.locator('#range-card');
    await end.filter({ hasText: say.gold }).filter({ hasText: say.record }).filter({ hasText: '90 ' + say.points }).waitFor();
    assert(!(await page.evaluate(() => game().p.pursuit)), 'practice must not call the police');
    assert(apart(await box(page, '#range-card'), await box(page, '#combat')));
    await fits(page);
    await snap('end');
    // The result is in the menu of the lane, and leaving gives the weapon back.
    await use();
    await page.locator('#content .range-result').filter({ hasText: say.gold }).waitFor();
    await snap('again');
    await page.keyboard.press('Escape');
    await stand(0, -12);
    await page.locator('#range-card').waitFor({ state: 'hidden' });
    assert.deepEqual(await page.evaluate(() => [!!game().p.weapon, game().p.owned.length, game().p.scores]), [false, 0, { [club.id]: 90 }]);
    // Ending a series half way.
    await stand(lane.u, -1.4);
    await use();
    await page.locator('#content .weapon-option').first().click();
    await page.locator('#range-card:not([hidden])').waitFor();
    await use();
    await page.locator('#range-card').waitFor({ state: 'hidden' });
    // On the map, a club outside the picture has a mark at the edge that can be chosen.
    await page.keyboard.press('m');
    await page.locator('#modal[open] .map-zoom').waitFor();
    await page.waitForTimeout(300);
    const marks = await page.evaluate(() => {
      const c = [...document.querySelectorAll('#modal canvas')].find((e) => e.width > 400), { width, height } = c;
      const { data } = c.getContext('2d').getImageData(0, 0, width, height), found = [], r = c.getBoundingClientRect();
      for (let y = 0; y < height; y += 2) for (let x = 0; x < width; x += 2) {
        const i = (y * width + x) * 4;
        if (data[i] !== 255 || data[i + 1] !== 138 || data[i + 2] !== 92) continue;
        const near = found.find((f) => Math.hypot(f.x - x, f.y - y) < 40);
        if (near) near.n++;
        else found.push({ x, y, n: 1 });
      }
      return found.filter((f) => f.n > 20).map((f) => ({ x: r.left + (f.x / width) * r.width, y: r.top + ((f.y + 10) / height) * r.height, edge: f.y < 110 || f.y > height - 110 }));
    });
    assert.equal(marks.length, 3, JSON.stringify(marks));
    const far = marks.find((m) => m.edge);
    assert(far && marks.filter((m) => m.edge).length === 2, JSON.stringify(marks));
    await snap('map');
    if (touch) await page.touchscreen.tap(far.x, far.y);
    else await page.mouse.click(far.x, far.y);
    await page.locator('#map-mark:not(:disabled)').click();
    await page.locator('#modal').waitFor({ state: 'hidden' });
    await page.locator('#goal').filter({ hasText: say.any }).waitFor();
    // City life lists the clubs and opens the map with the club and the player in it.
    const located = async (name) => {
      await page.locator('#map-tools:not([hidden])').waitFor();
      await page.waitForFunction((n) => document.querySelector('#goal').textContent.includes(n), name);
      const [x, y] = await page.evaluate(() => {
        const c = [...document.querySelectorAll('#modal canvas')].find((e) => e.width > 400);
        const { data } = c.getContext('2d').getImageData(60, 60, c.width - 120, c.height - 120);
        let n = 0, white = 0;
        for (let i = 0; i < data.length; i += 4) {
          if (data[i] === 255 && data[i + 1] === 138 && data[i + 2] === 92) n++;
          if (data[i] === 255 && data[i + 1] === 255 && data[i + 2] === 255) white++;
        }
        return [n, white];
      });
      assert(x > 100 && y > 100, `the club and the player are in the picture ${x} ${y}`);
    };
    const others = page.locator('#content .city-list button').filter({ hasText: '◎' });
    await page.keyboard.press('F3');
    await page.locator('#content .city-list button').filter({ hasText: say.map }).click();
    await others.nth(2).waitFor();
    assert.equal(await others.count(), 3);
    assert((await others.first().textContent()).includes(' 90'), 'the best result is in the list');
    await fits(page);
    await snap('life');
    const last = (await others.nth(2).textContent()).split(' · ')[0].replace(/^.*◎ /, '');
    await others.nth(2).click();
    await located(last);
    await fits(page);
    await snap('located');
    // The same list inside the map, opened by hand by somebody who knows every island.
    await page.evaluate(async () => {
      const { secrets } = await import('./harbor.js');
      game().p.found = secrets.map((s) => s.place);
    });
    await page.keyboard.press('Escape');
    await page.locator('#modal').waitFor({ state: 'hidden' });
    await page.keyboard.press('m');
    const life = page.locator('#modal[open] select').filter({ has: page.locator(`optgroup[label="${say.map}"]`) });
    await life.scrollIntoViewIfNeeded();
    if (touch) await life.tap();
    else await page.keyboard.press('F3');
    const rows = page.locator('#choices .choice-list button');
    await rows.first().waitFor();
    assert((await rows.count()) > 15);
    const names = (await rows.allTextContents()).map((s) => s.slice(1).split(' · ')[0]);
    assert(names.slice(0, 3).every((n) => n.includes(say.any)), names.join());
    assert(await rows.nth(2).evaluate((e) => e.getBoundingClientRect().bottom < innerHeight), 'the clubs need no scrolling');
    await snap('list');
    if (touch) await rows.nth(1).tap();
    else await page.keyboard.press('2');
    await page.locator('#choices').waitFor({ state: 'detached' });
    await located(names[1]);
    await page.keyboard.press('Escape');
    await page.locator('#modal').waitFor({ state: 'hidden' });
    // The help has its paragraph.
    await page.keyboard.press('F1');
    await page.locator('#content').filter({ hasText: say.map }).waitFor();
    assert.deepEqual(errors, []);
    await page.close();
  }));
  console.log('clubs-ui ok');
} finally {
  await browser.close();
}
