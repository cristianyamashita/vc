// Serve page/ at VC_URL. Exercise real player input, then place traffic
// deterministically so collisions don't depend on the GPU's frame rate.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8777';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
const page = await browser.newPage({ viewport: { width: 960, height: 640 }, locale: 'pt-BR' });
const issues = [];
page.on('pageerror', (e) => issues.push(e.message));
await page.addInitScript(() => {
  document.addEventListener('DOMContentLoaded', () => {
    const create = Tokyo.life;
    Tokyo.life = (...args) => (window.life = create(...args));
  });
});
const key = (k) => page.keyboard.press(k);
const ready = () => page.waitForSelector('#loading[hidden]', { state: 'attached', timeout: 20000 });
const phase = (name) => page.waitForFunction((name) => life.fares.phase === name, name, { timeout: 12000 });
const park = () =>
  page.evaluate(() => {
    const { player: p, fares } = life;
    const { parking, angle } = fares.target;
    Object.assign(p, parking, { angle, view: angle, upper: false, speed: 0 });
  });
try {
  await page.goto(base + '/game/tokyo-stroll/index.html');
  await ready();
  await key('m');
  await page.click('#rank');
  await page.waitForFunction(() => document.querySelector('#action span').textContent === 'Dirigir táxi');
  await key('f');
  await phase('pickup');
  assert.equal(await page.textContent('#mode'), 'Taxista');
  assert.equal(await page.textContent('#goal span'), 'Buscar cliente');
  assert(await page.evaluate(() => life.fares.balance === 0 && Tokyo.walkable(life.fares.target)));
  const passenger = () => page.evaluate(() => {
    const { player, fares } = life;
    const actor = player.car.body.getObjectByName('passenger') ||
      Mercer.street.children.find((root) => root.name === 'passenger');
    const coat = actor.children[0].children.find((node) => node.geometry?.attributes.color);
    return [fares.snapshot().appearance, actor.scale.y, ...coat.geometry.attributes.color.array.slice(0, 3)];
  });
  const firstPassenger = await passenger();
  // Drive straight to the first client from the Ryogoku taxi rank.
  await page.keyboard.down('w');
  await page.waitForFunction(
    () => {
      const { player: p, fares } = life;
      return Tokyo.distance(p, fares.target.parking) < 1.65 + (p.speed * p.speed) / 34;
    },
    null,
    { timeout: 22000 },
  );
  await page.keyboard.up('w');
  await page.keyboard.down('Space');
  await phase('boarding');
  await page.keyboard.up('Space');
  await phase('dropoff');
  assert.deepEqual(await passenger(), firstPassenger);
  const fare = await page.evaluate(() => life.fares.fare);
  assert(fare >= 500);
  await page.reload();
  await ready();
  assert(
    await page.evaluate(
      () => life.fares.phase === 'dropoff' && life.player.car.body.getObjectByName('passenger') !== undefined,
    ),
  );
  assert.deepEqual(await passenger(), firstPassenger);
  await park();
  await phase('alighting');
  assert.deepEqual(await passenger(), firstPassenger);
  await phase('pickup');
  const nextPassenger = await passenger();
  assert.notEqual(nextPassenger[1], firstPassenger[1]);
  assert.notDeepEqual(nextPassenger.slice(2), firstPassenger.slice(2));
  assert.equal(await page.evaluate(() => life.fares.balance), fare + 150);
  await park();
  await phase('dropoff');
  const second = await page.evaluate(() => {
    const p = life.player;
    Tokyo.obstacle(Tokyo.offset(p, p.angle, 3), 0.24);
    p.speed = 12;
    for (let i = 0; i < 5; i++) life.step(1 / 60, 40 + i / 60, { drive: 0, turn: 0, look: 0, strafe: 0 });
    if (!p.car.damage || p.speed !== 0) throw Error('Expected a damaged taxi after striking the obstacle');
    return life.fares.fare;
  });
  await park();
  await phase('pickup');
  await page.reload();
  await ready();
  assert.equal(await page.evaluate(() => life.fares.balance), fare + 150 + second);
  await key('r');
  await page.waitForSelector('#action:visible');
  assert.equal(await page.locator('#steal').count(), 0);
  await key('g');
  assert(await page.evaluate(() => !life.player.car));
  await key('f');
  assert.equal(await page.textContent('#mode'), 'Fuga');
  assert.equal(await page.textContent('#score'), '☆☆☆');
  const handling = await page.evaluate(() => {
    const drive = Tokyo.driving({
      rain: { value: 0 },
      snow: { value: 0 },
      night: { value: 0 },
      clock: { value: 0 },
    }).drive;
    const simulate = (turn) => {
      const p = { ...life.player, angle: 0, view: 0, speed: (turn ? 40 : 50) / 3.6 };
      const input = { drive: turn ? 0 : -1, turn, look: 0 };
      p.car.steer = p.car.throttle = p.car.shift = 0;
      for (let i = 0; i < 60; i++) drive(p, 1 / 60, input, () => true);
      return { speed: p.speed, angle: p.angle, distance: Tokyo.distance(p, life.player) };
    };
    const left = simulate(-1),
      right = simulate(1),
      brake = simulate(0);
    return { left, right, brake };
  });
  assert(handling.left.angle < -1 && handling.right.angle > 1);
  assert(Math.abs(handling.left.angle + handling.right.angle) < 0.001);
  assert(handling.brake.speed === 0 && handling.brake.distance < 7);
  const result = await page.evaluate(() => {
    const { player: p, cars, step } = life;
    const other = cars[1];
    Object.assign(other, Tokyo.offset(p, p.angle, 5), { angle: p.angle, upper: false, parked: true, velocity: 0 });
    other.g.visible = true;
    const input = { drive: 0, turn: 0, look: 0, strafe: 0 };
    const collide = (t) => {
      p.speed = 23;
      for (let i = 0; i < 5; i++) step(1 / 60, t + i / 60, input);
    };
    collide(1);
    const first = p.car.damage;
    collide(2);
    const second = p.car.damage;
    for (let t = 3; t <= 6; t++) collide(t);
    const changed = (c) =>
      c.panels.some(({ mesh, original }) =>
        mesh.geometry.attributes.position.array.some((v, i) => Math.abs(original[i] - v) > 0.1),
      );
    return {
      first,
      second,
      both: changed(p.car) && changed(other),
      rear: other.dents[1],
      front: p.car.dents[0],
      power: Tokyo.damage.power(p.car),
    };
  });
  assert(
    result.first > 0 &&
      result.first <= 0.155 &&
      result.second > result.first &&
      result.second <= 0.31 &&
      result.both &&
      result.rear > 0 &&
      result.front > 0 &&
      result.power < 0.5,
  );
  await page.reload();
  await ready();
  assert(await page.evaluate(() => life.player.car.damage > 0.7));
  assert.equal(await page.textContent('#mode'), 'Fuga');
  await key('r');
  await page.click('#action');
  const hit = () =>
    page.evaluate(() => {
      const { player: p, people } = life;
      const a = people[1],
        q = Tokyo.offset(p, p.angle, 2.38);
      a.root.visible = true;
      a.root.position.set(q.x, 0.01, q.z);
      p.speed = 4;
    });
  await hit();
  await page.waitForFunction(
    () => life.pursuit.wanted && life.people[1].recovery && life.pursuit.patrols[0].g.visible,
  );
  const released = async () => {
    await page.waitForFunction(
      () => !life.player.car && !life.pursuit.wanted && Tokyo.distance(life.player, Tokyo.policeStation) < 1,
      null,
      { timeout: 22000 },
    );
    assert.equal(await page.textContent('#location'), 'Delegacia de Honjo');
    assert(await page.evaluate(() => Tokyo.walkable(life.player) && life.pursuit.units.length === 0));
    assert(await page.isHidden('#dashboard'));
  };
  // Hold a patrol alongside a moving car, outside the old 7.8 m limit.
  // Losing contact for even one step must restart the four-second timer.
  await page.evaluate(() => {
    const { player, pursuit } = life;
    const unit = pursuit.patrols[0];
    const dt = 1 / 60;
    let t = 0;
    function alongside(gap) {
      Object.assign(unit, Tokyo.offset(player, player.angle, -gap), {
        velocity: 0, angle: player.angle, upper: player.upper,
      });
      player.speed = 9;
      pursuit.step(dt, t += dt);
    }
    for (let i = 0; i < 180; i++) alongside(9.5);
    alongside(10.5);
    for (let i = 0; i < 239; i++) alongside(9.5);
    if (pursuit.arrest || !player.car) throw Error('Arrest before four continuous seconds');
    alongside(9.5);
    if (!pursuit.arrest || player.speed || !unit.officer.root.visible || unit.driver.visible)
      throw Error('Missing arrest or officer did not get out');
    if (life.enterExit()) throw Error('Manual exit during arrest');
  });
  await page.waitForSelector('#custody:visible');
  await key('r');
  await key('m');
  assert.equal(await page.isVisible('#atlas'), false);
  assert.equal(await page.textContent('#custody-time'), '15:30 → 20:30');
  await page.waitForFunction(() => life.pursuit.arrest && !life.player.car);
  assert.equal(await page.evaluate(() => life.player.speed), 0);
  await released();
  assert(await page.isHidden('#custody'));
  assert.equal(await page.inputValue('#hour'), '1230');
  await key('r');
  await key('f');
  await hit();
  await page.waitForFunction(() => life.pursuit.wanted === 1);
  await key('f');
  assert(await page.isHidden('#condition'));
  assert.equal(await page.textContent('#score'), '★☆☆');
  // Move off the abandoned car's save radius. Being wanted belongs to
  // the pedestrian as well, even if no parked vehicle is restored.
  await page.evaluate(() => {
    const p = life.player;
    Object.assign(p, Tokyo.offset(p, p.angle, 7));
  });
  await page.reload();
  await ready();
  assert(await page.evaluate(() => !life.player.car && life.pursuit.wanted === 1));
  await page.locator('#hour').evaluate((el) => {
    el.value = '1340';
    el.dispatchEvent(new Event('input'));
  });
  await page.waitForFunction(() => document.querySelector('#goal span').textContent === 'Policial', null, {
    timeout: 15000,
  });
  assert(await page.evaluate(() => life.pursuit.patrols[0].officer.root.visible));
  await released();
  assert.equal(await page.inputValue('#hour'), '200');
  // Leave the first car mid-chase and switch to a second one.
  await key('r');
  await key('f');
  await hit();
  await page.waitForFunction(() => life.pursuit.wanted === 1);
  await key('f');
  await page.waitForFunction(() => life.pursuit.patrols[0].officer.root.visible);
  await page.evaluate(() => {
    const { player: p, cars } = life;
    Object.assign(cars[1], Tokyo.offset(p, p.angle, 0, -1.5), { angle: p.angle, upper: false, parked: true });
    cars[1].g.visible = true;
  });
  await key('f');
  assert(await page.evaluate(() => life.player.car === life.cars[1] && life.pursuit.wanted === 1));
  await page.waitForFunction(() => !life.pursuit.patrols[0].officer.root.visible);
  assert(await page.evaluate(() => life.pursuit.patrols[0].g.visible && life.pursuit.wanted === 1));
  assert(
    await page.evaluate(() => {
      const { pursuit, player: p } = life;
      const c = pursuit.patrols[0];
      Object.assign(c, Tokyo.offset(p, p.angle, -240));
      for (let i = 0; i < 510; i++) pursuit.step(1 / 60, i / 60);
      return pursuit.wanted === 0 && p.car === life.cars[1];
    }),
  );
  // A map jump and a taxi must not drop the wanted level. Only after
  // escaping can the driver accept a passenger again.
  await page.evaluate(() => life.pursuit.report());
  await key('m');
  await page.click('#rank');
  await key('f');
  assert(
    await page.evaluate(() => life.player.car?.type === 'taxi' && life.pursuit.wanted === 1 && !life.fares.target),
  );
  assert.equal(await page.textContent('#mode'), 'Fuga');
  await page.waitForFunction(() => life.pursuit.units.length > 0);
  await page.evaluate(() => {
    const p = life.player;
    Object.assign(life.pursuit.patrols[0], Tokyo.offset(p, p.angle, -240));
    const input = { drive: 0, turn: 0, look: 0, strafe: 0 };
    for (let i = 0; i < 510; i++) life.step(1 / 60, 200 + i / 60, input);
  });
  await phase('pickup');
  await page.waitForFunction(() => document.querySelector('#mode').textContent === 'Taxista');
  assert.equal(await page.evaluate(() => life.fares.balance), fare + 150 + second);
  assert.deepEqual(issues, []);
  console.log(
    'PASS taxi, fares, brake, steering, damage, theft, foot chase, reload, arrest, car swap and escape.',
  );
} finally {
  await browser.close();
}
