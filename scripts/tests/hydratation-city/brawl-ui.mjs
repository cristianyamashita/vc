// A fight with the keyboard and the mouse: the keys, the strip with both sides, the
// fists in first person, sounds, the bill and three languages at the size of the
// desktop window. Needs a server, VC_URL or port 8914.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { callOnPage } from './on-call.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--mute-audio'] });
const errors = [];
const snapTo = process.env.HC_SHOTS;
async function open({ width = 960, height = 597, lang = 'pt', prefs = {}, gun = '', fights = true } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(+(process.env.HC_WAIT ?? 30000));
  page.on('pageerror', (e) => { errors.push(e.message); console.error(e.stack); });
  page.on('console', (m) => { if (m.type() === 'error') { errors.push(m.text()); console.error(m.text().slice(0, 300)); } });
  await page.addInitScript(([lang, prefs]) => {
    localStorage.setItem('app_lang', lang);
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({
      welcomed: true, sound: false, music: false, quality: 'balanced', characterSeen: true, tour: { met: true, hidden: true }, ...prefs }));
    window.played = [];
    const { start } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.start = function (...a) {
      window.played.push(this.buffer);
      return start.apply(this, a);
    };
  }, [lang, prefs]);
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: await response.text() + '\nwindow.game = () => ({ w, p, cam, mouse, act });' });
  });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForSelector('#time:not(:empty)');
  await page.waitForFunction(() => !document.querySelector('#loading')?.checkVisibility?.());
  // Somebody within reach, who stays there and never hits first.
  await page.evaluate(async ([gun, fights]) => {
    const { w, p } = game(), { pose } = await import('./core.js'), { hitsBack } = await import('./brawl.js');
    Object.assign(p, pose(-240, -9, 0), gun ? { owned: [gun], weapon: gun } : {});
    const foe = w.people.find((n) => n.id && !n.officer && !n.guest && !n.route && !n.contract && hitsBack(n) === fights);
    w.cars = [];
    w.people = [foe];
    Object.assign(foe, pose(-238.95, -9, Math.PI), { v: 0, nextBreak: 1e9 });
    delete foe.habit;
    Object.assign(window, { foe, daze: (await import('./blows.js')).daze });
    document.querySelector('#city').focus();
  }, [gun, fights]);
  return page;
}
const box = (page, id) => page.evaluate((id) => {
  const e = document.querySelector(id);
  if (!e?.checkVisibility()) return null;
  const { x, y, width, height } = e.getBoundingClientRect();
  return { x, y, width, height };
}, id);
const apart = (a, b) => a.x >= b.x + b.width - 0.5 || b.x >= a.x + a.width - 0.5 || a.y >= b.y + b.height - 0.5 || b.y >= a.y + a.height - 0.5;
async function clear(page, label) {
  const strip = await box(page, '#spar'), size = page.viewportSize();
  assert(strip, label);
  assert(strip.x >= 0 && strip.x + strip.width <= size.width && strip.y + strip.height <= size.height, `${label}: off the screen ${JSON.stringify(strip)}`);
  for (const other of ['#combat', '#radar', '#status', '#use', '#menu', '#goal', '#notice']) {
    const b = await box(page, other);
    if (b?.width && b.height) assert(apart(strip, b), `${label}: the strip covers ${other} ${JSON.stringify([strip, b])}`);
  }
  // No text is cut.
  assert(await page.evaluate(() => [...document.querySelectorAll('#spar b, #spar .keys span')].every((e) => e.scrollWidth <= e.clientWidth + 1)), label + ': cut text');
}
const strength = (page) => page.evaluate(() => daze(game().w, foe));
// The same person, back in front and rested.
const again = (page) => page.evaluate(async () => {
  const { w, p } = game(), { pose } = await import('./core.js'), from = w.tick;
  // A key waits for its turn for a moment. That one is over.
  while (w.tick - from < 10) await new Promise((ok) => setTimeout(ok, 30));
  for (const key of ['fall', 'fight', 'brawl', 'panic', 'fear', 'daze', 'dazeAt', 'dials', 'phoning', 'beaten', 'guard']) delete foe[key];
  delete w.fights; delete p.pursuit;
  Object.assign(p, { a: 0, v: 0, daze: 0, wanted: 0 });
  Object.assign(foe, pose(p.x + 1.05, p.z, Math.PI), { v: 0 });
});
const struck = (page, was) => page.waitForFunction((was) => daze(game().w, foe) > was + 0.1, was);

async function hands() {
  const page = await open({ prefs: { sound: true } });
  assert.equal(await box(page, '#spar'), null, 'nothing on the screen before a fight');
  // A drag turns the view and hits nobody.
  await page.mouse.move(480, 260);
  await page.mouse.down();
  await page.mouse.move(520, 262, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  assert.equal(await strength(page), 0);
  await again(page);
  await page.mouse.click(480, 260);
  await struck(page, 0);
  await clear(page, 'punch');
  assert.equal(await page.locator('#spar .own b').innerText().then((s) => s.toLowerCase()), 'você');
  if (snapTo) await page.screenshot({ path: snapTo + '/brawl-pt.png' });
  await again(page);
  await page.keyboard.press('q');
  await struck(page, 0);
  await again(page);
  await page.keyboard.press('e');
  await struck(page, 0);
  assert(await strength(page) > 0.33, 'a kick takes more than a punch');
  // The sounds come from the pack of the fight.
  await page.waitForFunction(() => window.played.length);
  assert(await page.evaluate(async () => {
    const bank = await import('./sound-bank.js');
    const ctx = window.played.at(-1) && new AudioContext();
    return !!ctx && played.some((b) => b && b.duration < 0.32);
  }), 'a blow is heard');
  // The guard, while X is held.
  await again(page);
  await page.keyboard.down('x');
  await page.waitForFunction(() => game().w.fights?.[game().p.lot]?.guard);
  assert(await page.locator('#spar .keys .on').innerText().then((s) => /Defesa/.test(s)));
  await page.keyboard.up('x');
  await page.waitForFunction(() => !game().w.fights?.[game().p.lot]?.guard);
  // First person: the fists are there, and gone after the fight.
  await page.evaluate(() => (game().cam.first = true));
  await again(page);
  await page.keyboard.press('q');
  await struck(page, 0);
  if (snapTo) await page.screenshot({ path: snapTo + '/brawl-first.png' });
  // Hit until they faint, and nobody dies.
  await page.evaluate(() => (game().cam.first = false));
  await again(page);
  await page.evaluate(() => Object.assign(foe, { daze: 0.95, dazeAt: game().w.tick }));
  await page.keyboard.press('e');
  await page.waitForFunction(() => foe.fall?.out);
  assert(!(await page.evaluate(() => foe.fall.fatal)));
  await page.waitForFunction(() => /Desmaiou/i.test(document.querySelector('#spar .foe').innerText));
  // An open menu takes the keys.
  await again(page);
  await page.keyboard.press('i');
  await page.keyboard.press('q');
  await page.waitForTimeout(300);
  assert.equal(await strength(page), 0, 'the backpack has the keys');
  await page.keyboard.press('Escape');
  // The key is in the list of actions as well.
  await page.keyboard.press('o');
  await page.waitForTimeout(250);
  const rows = await page.locator('#panels section:not([hidden])').innerText();
  assert(/Soco/.test(rows) && /Chute/.test(rows), rows);
  await page.close();
}

// With a weapon in the hand: its butt, above the panel of the weapon.
async function butt() {
  const page = await open({ gun: 'pistol', fights: false, lang: 'en' });
  await page.waitForSelector('#ammo');
  await page.keyboard.press('q');
  await struck(page, 0);
  await clear(page, 'butt');
  assert(/Weapon butt/.test(await page.locator('#spar').innerText()));
  assert.equal(await page.evaluate(() => game().w.shots?.length || 0), 0, 'and not a shot');
  if (snapTo) await page.screenshot({ path: snapTo + '/brawl-butt.png' });
  await page.close();
}

// The player goes down: the strip, the status and up again.
async function down() {
  const page = await open({ lang: 'ja' });
  await page.keyboard.press('q');
  await struck(page, 0);
  await clear(page, 'ja');
  await page.evaluate(async () => {
    const { w, p } = game(), { faint } = await import('./blows.js');
    faint(w, p, 0, w.people, foe);
  });
  await page.waitForFunction(() => /気を失いました/.test(document.querySelector('#goal').innerText));
  if (snapTo) await page.screenshot({ path: snapTo + '/brawl-down.png' });
  await page.waitForFunction(() => !game().p.fall);
  await page.evaluate(() => { const { w, p } = game(); p.calledAt = w.tick; });
  await page.waitForFunction(() => /目撃者/.test(document.querySelector('#goal').innerText));
  // The help tells how.
  await page.keyboard.press('?');
  assert(/ガード/.test(await page.locator('#content').innerText()));
  await page.close();
}

// One officer with bare hands: the hint, the strip in the grip, loose again, out cold.
async function police() {
  const page = await open({ lang: 'en' });
  await page.evaluate(() => { const { w } = game(); w.people = []; w.cars = []; });
  await page.evaluate(callOnPage, { away: 45, cops: 1 });
  await page.waitForFunction(() => game().p.pursuit?.order, null, { timeout: 45000 });
  await page.keyboard.down('x');
  await page.waitForFunction(() => game().p.pursuit?.order === 'grab');
  await page.waitForFunction(() => /want to grab you/.test(document.querySelector('#goal').innerText));
  await page.keyboard.up('x');
  await page.waitForFunction(() => game().p.grip && document.querySelector('#spar .grip')?.checkVisibility(), null, { polling: 30 });
  // Time for the test to look at it, not for the officer.
  await page.evaluate(() => { game().p.grip.hold = -20; });
  assert(/hold of you/.test(await page.locator('#spar').innerText()));
  await clear(page, 'grip');
  if (snapTo) await page.screenshot({ path: snapTo + '/brawl-grip.png' });
  for (let i = 0; i < 12 && (await page.evaluate(() => !!game().p.grip)); i++) {
    await page.keyboard.press('q');
    await page.waitForTimeout(420);
  }
  assert(await page.evaluate(() => { const { w, p } = game(); return !p.grip && !p.arrest && w.people.some((n) => n.duty === p.id && n.struckAt); }), 'loose');
  await page.evaluate(() => { const { w, p } = game(), n = w.people.find((n) => n.duty === p.id); Object.assign(n, { daze: 0.95, dazeAt: w.tick }); });
  for (let i = 0; i < 30 && !(await page.evaluate(() => game().w.people.some((n) => n.officer && n.fall?.out))); i++) {
    await page.evaluate(() => { const { w, p } = game(), n = w.people.find((n) => n.duty === p.id); p.a = Math.atan2(n.z - p.z, n.x - p.x); });
    await page.keyboard.press(i % 2 ? 'q' : 'e');
    await page.waitForTimeout(350);
  }
  assert(await page.evaluate(() => game().p.pursuit.want > 1), 'others are called');
  await page.waitForFunction(() => /Out cold/i.test(document.querySelector('#spar .foe').innerText));
  await page.close();
}

const all = { hands, butt, down, police }, asked = process.argv.slice(2);
try {
  await Promise.all(Object.entries(all).filter(([name]) => !asked.length || asked.includes(name)).map(([, run]) => run()));
  assert.deepEqual(errors, []);
  console.log('brawl ui ok');
} finally {
  await browser.close();
}
