// On the page: the reception of a resort, its prices and nights, the room of the
// player, the guests around, and an occupied room with angry guests.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const texts = {
  pt: { desk: 'Recepção', kinds: ['Quarto padrão', 'Suíte', 'Cobertura'], nights: 'diárias', room: 'Seu quarto', out: 'Encerrar a estadia', enter: 'Abrir porta', sleep: /Dormir|Deitar/, expel: 'Expulsar os hóspedes', help: ['Na recepção de um resort', 'luz azul'] },
  en: { desk: 'Reception', kinds: ['Standard room', 'Suite', 'Penthouse'], nights: 'nights', room: 'Your room', out: 'Check out', enter: 'Open door', sleep: /Sleep|Lie down/, expel: 'Throw the guests out', help: ['At the reception of a resort', 'blue light'] },
  ja: { desk: 'フロント', kinds: ['スタンダードルーム', 'スイート', 'ペントハウス'], nights: '泊', room: 'お部屋', out: 'チェックアウト', enter: 'ドアを開ける', sleep: /寝る|眠る|横になる/, expel: '宿泊客を追い出す', help: ['リゾートのフロント', '自分の部屋が青'] },
};
async function open(lang, width, height, touch) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
  page.setDefaultTimeout(25000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript((l) => {
    localStorage.setItem('app_lang', l);
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'balanced', sound: false }));
  }, lang);
  const patch = (file, change) => page.route(`**/hydratation-city/${file}`, async (route) => {
    const response = await route.fetch(), code = await response.text(), next = change(code);
    assert.notEqual(next, code, file);
    await route.fulfill({ response, body: next });
  });
  await patch('app.js', (s) => s.replace('const paused = opening || ', 'const paused = opening || window.hold || ') +
    '\nwindow.game=()=>({w,p,cam});window.turn=(n,input={})=>{for(let i=0;i<n;i++)step(w,{local:input});};');
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  await page.evaluate(async () => {
    const A = await import('./addresses.js'), H = await import('./hotel.js');
    window.hold = true;
    const { w, p } = game();
    Object.assign(w, { hour: 14, hourPaused: true, weather: 'clear', people: [], cars: [] });
    p.cash = 6000;
    Object.assign(window, { H, visit: A.visit });
    window.at = (id, level, x, z, dx = 0, dz = 1) => {
      const a = A.addresses[id];
      Object.assign(p, { x: a.cx + a.nz * x + a.nx * z, z: a.cz - a.nx * x + a.nz * z, y: A.floorY(level), floor: `I:${id}:${level}`, v: 0, vy: 0, a: Math.atan2(a.nz * dz - a.nx * dx, a.nz * dx + a.nx * dz) });
      turn(8);
    };
    window.lobby = A.addresses.find((a) => a.type === 'resort' && a.b.use === 'lobby').id;
  });
  return { page, errors };
}
const use = (page) => page.locator('#use');
const says = (page, text) => use(page).filter({ hasText: text }).waitFor();
const press = async (page) => (await use(page).click(), page.evaluate(() => turn(3)));
try {
  await Promise.all([['pt', 960, 640, false], ['en', 844, 390, true], ['ja', 390, 780, true]].map(async ([lang, width, height, touch]) => {
    const say = texts[lang], { page, errors } = await open(lang, width, height, touch);
    const snap = async (name) => process.env.HC_SHOTS && (await page.waitForTimeout(700), page.screenshot({ path: `${process.env.HC_SHOTS}/hotel-${lang}-${name}.png` }));
    const fits = async () => assert(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth));
    const dialog = page.locator('dialog[open]');
    const stay = () => page.evaluate(() => { const { p } = game(); return { cash: p.cash, stay: p.stay && { grade: p.stay.grade, nights: p.stay.nights } }; });

    // The reception: three kinds of rooms, and the total follows the nights.
    await page.evaluate(() => at(lobby, 0, -19, -15, 0, -1));
    assert(await page.evaluate(() => game().w.people.filter((n) => n.guest).length) >= 6, 'guests in the lobby');
    await says(page, say.desk);
    await snap('lobby');
    await use(page).click();
    const rows = dialog.locator('.weapon-option');
    await rows.first().waitFor();
    assert.equal(await rows.count(), 3);
    for (const [i, name] of say.kinds.entries()) assert((await rows.nth(i).innerText()).includes(name), name);
    const total = async (i) => Number((await rows.nth(i).locator('b').innerText()).replace(/\D/g, ''));
    assert.deepEqual([await total(0), await total(1), await total(2)], [540, 1260, 4500]);
    const picker = dialog.locator('.stay-nights button');
    for (let i = 0; i < 2; i++) await picker.last().click();
    assert.deepEqual([await total(0), await total(1), await total(2)], [900, 2100, 7500]);
    assert(await rows.nth(2).isDisabled(), 'more than the money there is');
    for (const o of await picker.all()) { const q = await o.boundingBox(); assert(q.height >= 30 && q.width >= 30); }
    assert(await dialog.evaluate((o) => o.scrollWidth <= o.clientWidth && o.getBoundingClientRect().right <= innerWidth && o.getBoundingClientRect().bottom <= innerHeight));
    await snap('desk');
    await picker.first().click();
    await rows.nth(1).click();
    await page.waitForFunction(() => game().p.stay);
    await page.evaluate(() => turn(2));
    assert.deepEqual(await stay(), { cash: 6000 - 4 * 420, stay: { grade: 'suite', nights: 4 } });
    await fits();

    // The same reception now knows them. One more night
    if (await dialog.count()) await page.keyboard.press('Escape');
    await says(page, say.desk);
    await use(page).click();
    await dialog.getByText(say.room).first().waitFor();
    await dialog.getByText(say.out).waitFor();
    await snap('stay');
    await dialog.locator('.weapon-option').first().click();
    await page.waitForFunction(() => game().p.stay.nights === 5);
    if (await dialog.count()) await page.keyboard.press('Escape');

    // The own room: a blue light, a door and a bed
    await page.evaluate(() => {
      const { p } = game(), s = visit(`I:${p.stay.at}:${p.stay.level}`).suites.find((o) => o.number === p.stay.number), inwards = Math.sign(s.z - s.door.z);
      window.mine = { s, inwards };
      at(p.stay.at, p.stay.level, s.door.x, s.door.z - inwards * 0.95, 0, inwards);
    });
    await says(page, say.enter);
    await snap('own-door');
    await press(page);
    await page.evaluate(() => {
      const { p } = game(), r = visit(p.floor), { s } = mine;
      const bed = r.items.filter((o) => o.kind === 'kingbed').sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0];
      const spots = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([u, v]) => ({ u, v, x: bed.x - u * (bed.w / 2 + 0.55), z: bed.z - v * (bed.d / 2 + 0.55) }));
      const id = Number(p.floor.split(':')[1]), level = r.level;
      for (const q of spots) {
        at(id, level, q.x, q.z, q.u, q.v);
        if (H.suiteOf(p)?.id === p.stay.id && Math.hypot(p.v) < 0.1 && /sleep|lie/i.test(document.getElementById('use').dataset.action ?? 'sleep')) break;
      }
    });
    assert(!(await page.evaluate(() => Object.keys(game().w.hotel.alarms).length)), 'nobody complains in the own room');
    await says(page, say.sleep);
    await snap('own-room');
    await press(page);
    assert(await page.evaluate(() => { const { w, p } = game(); return !!p.rest || !!w.gestures?.[p.lot]; }));
    await press(page);

    // Somebody else's room, at night: they wake up, complain and can be thrown out.
    await page.evaluate(() => {
      const { w, p } = game();
      w.hour = 23.5;
      const r = visit(`I:${lobby}:2`), s = r.suites.find((o) => o.grade === 'suite' && H.occupied(w, `${lobby}:${o.number}`)), inwards = Math.sign(s.z - s.door.z);
      window.theirs = { s, inwards, id: `${lobby}:${s.number}` };
      at(lobby, 2, s.door.x, s.door.z - inwards * 0.95, 0, inwards);
    });
    await says(page, say.enter);
    await snap('their-door');
    await press(page);
    await page.evaluate(() => { const { s, inwards } = theirs; at(lobby, 2, s.spots[0].x, s.spots[0].z, 0, inwards); });
    assert(await page.evaluate(() => !!game().w.hotel.alarms[theirs.id]));
    await page.locator('.say, .bubble, .speech').filter({ hasText: /\S/ }).first().waitFor({ timeout: 4000 }).catch(() => {});
    await snap('intruder');
    await page.evaluate(() => {
      const { w, p } = game(), n = w.people.find((o) => o.guest?.suite === theirs.id), was = { x: p.x, z: p.z };
      for (let k = 0; k < 16; k++) {
        const u = Math.cos((k * Math.PI) / 8) * 1.1, v = Math.sin((k * Math.PI) / 8) * 1.1;
        Object.assign(p, { x: n.x + u, z: n.z + v, a: Math.atan2(-v, -u) });
        if (H.suiteOf(p)?.id === theirs.id) return turn(1);
      }
      Object.assign(p, was);
    });
    await says(page, say.expel);
    await press(page);
    await page.waitForFunction(() => { turn(15); return !game().w.people.some((n) => n.guest?.suite === theirs.id); }, undefined, { timeout: 25000 });
    assert(await page.evaluate(() => game().p.pursuit || game().w.hotel.alarms[theirs.id]));
    await fits();

    // Help, and nothing went wrong on the way
    const help = await page.evaluate(() => document.getElementById('help')?.textContent ?? document.body.textContent);
    if (help.includes(say.help[0])) for (const text of say.help) assert(help.includes(text), text);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`PASS ${lang} ${width}x${height}: reception, nights, own room and an occupied one`);
  }));
} finally {
  await browser.close();
}
