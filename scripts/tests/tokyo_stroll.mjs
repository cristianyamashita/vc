// Serve page/ at VC_URL and install Playwright locally or set NODE_PATH.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8777';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
const page = await browser.newPage({ viewport: { width: 960, height: 640 }, locale: 'pt-BR' });
const issues = [];
page.on('pageerror', (e) => issues.push(e.message));
page.on('console', (m) => {
  if (
    (m.type() === 'error' && /WebGL|shader|CORS policy/i.test(m.text())) ||
    /INVALID_FRAMEBUFFER|feedback loop|context lost/i.test(m.text())
  )
    issues.push(m.text());
});
page.on('response', (r) => {
  if (r.status() >= 400 && r.url().startsWith(base)) issues.push(r.url());
});
const key = (code) => page.keyboard.press(code);
const fits = () =>
  page.evaluate(
    () =>
      document.body.scrollHeight <= innerHeight &&
      document.body.scrollWidth <= innerWidth &&
      document.querySelector('header').offsetHeight <= 44 &&
      [...document.querySelectorAll('header button,header select,main button')].every((el) => {
        const r = el.getBoundingClientRect();
        return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
      }),
  );
const actors = () =>
  page.evaluate(() =>
    Mercer.street.children
      .filter((o) => o.visible && ['pedestrian', 'car'].includes(o.name))
      .map((o) => [o.name, o.position.x, o.position.z]),
  );
const travel = async (i) => {
  await key('m');
  await page.locator('#places button').nth(i).click();
  if (i < 9) await page.waitForSelector('#action:visible');
};
const pose = () =>
  page.evaluate(() => {
    const hero = Mercer.street.children.find((o) => o.name === 'pedestrian');
    return {
      position: hero.position.toArray(),
      first: document.querySelector('#camera').getAttribute('aria-pressed'),
      driving: !document.querySelector('#speed').hidden,
    };
  });
async function checkReload() {
  const before = await pose();
  await page.reload();
  await page.waitForSelector('#loading', { state: 'hidden' });
  assert.deepEqual(await pose(), before);
}
// Compare the actual camera rather than just checking the serialized angles.
const gaze = () =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        const scene = Mercer.street.parent;
        const previous = scene.onAfterRender;
        scene.onAfterRender = (renderer, world, camera) => {
          if (!camera.isPerspectiveCamera || camera.position.y < 0) return;
          scene.onAfterRender = previous;
          resolve(camera.getWorldDirection(new THREE.Vector3()).toArray());
        };
      }),
  );
async function checkView(link, before, direction) {
  const url = new URL(link);
  assert.equal(
    url.origin + url.pathname,
    'https://cristianyamashita.github.io/vc/page/game/tokyo-stroll/index.html',
  );
  assert.match(url.hash, /^#view=/);
  await page.goto(base + '/game/tokyo-stroll/index.html' + url.hash);
  await page.waitForSelector('#loading', { state: 'hidden' });
  await page.waitForFunction(
    ([x, , z]) => {
      const p = Mercer.street.children.find((o) => o.name === 'pedestrian').position;
      return Math.hypot(p.x - x, p.z - z) < 0.001;
    },
    before.position,
    { timeout: 4000 },
  );
  const after = await pose();
  assert.equal(after.first, before.first);
  assert.equal(after.driving, before.driving);
  assert(Math.abs(after.position[1] - before.position[1]) < 0.001);
  assert((await gaze()).every((n, i) => Math.abs(n - direction[i]) < 0.001));
}
try {
  await page.goto(base + '/index.html');
  const card = page.locator('#games article[data-card-id="tokyo-stroll"]');
  assert.equal(await card.locator('.row').getAttribute('data-seq'), '#145');
  await page.goto(base + '/' + (await card.locator('a.link').getAttribute('href')));
  await page.waitForSelector('#loading', { state: 'hidden' });
  assert(await fits());
  assert.equal(await page.textContent('#action span'), 'Entrar no carro');
  await page.waitForFunction(
    () => {
      const scene = Mercer.street.parent;
      // Each ground material is now shared by independently culled terrain patches.
      const ground = scene.children.filter((g) => g.userData.terrain && g.children[0]?.material?.normalMap);
      const sun = scene.children.find((m) => m.isDirectionalLight);
      return (
        ground.length >= 3 &&
        ground.every((g) => g.children.every((m) => m.material.normalMap.image?.complete && m.receiveShadow)) &&
        sun.shadow.map &&
        sun.intensity > 1
      );
    },
    null,
    { timeout: 6000 },
  );
  // Click the west-side convenience store in the starting view.
  await page.mouse.click(254, 332);
  await page.waitForSelector('#atlas:visible', { timeout: 3500 });
  assert.match(await page.textContent('#results .selected small'), /Taihei 1-11-9/);
  await page.click('#directions-shop');
  await page.waitForFunction(() => document.querySelector('#goal span').textContent === '7-Eleven');
  assert.equal(await page.textContent('#location'), 'Tower View-dōri');
  await key('m');
  await page.check('#trace');
  await page.locator('#places button').first().click();
  await page.waitForFunction(() => document.querySelector('#goal span').textContent === 'Ryōgoku');
  assert.equal(await page.textContent('#location'), 'Tower View-dōri');
  assert.match(await page.textContent('#goal b'), /km$/);
  await key('r');
  const before = await actors();
  await page.keyboard.down('w');
  await page.waitForFunction(
    (z) => Mercer.street.children.find((o) => o.name === 'pedestrian').position.z < z - 0.5,
    before[0][2],
  );
  await page.keyboard.up('w');
  const after = await actors();
  for (const kind of ['pedestrian', 'car']) {
    assert(before.filter((a) => a[0] === kind).length >= 3);
    assert(
      before.some(
        (a, i) =>
          i > 0 &&
          a[0] === kind &&
          after[i]?.[0] === kind &&
          Math.hypot(a[1] - after[i][1], a[2] - after[i][2]) > 0.05,
      ),
    );
  }
  await key('f');
  await page.waitForSelector('#speed:visible');
  await page.keyboard.down('w');
  await page.waitForFunction(() => Number(document.querySelector('#speed b').textContent) > 12);
  await page.keyboard.up('w');
  await page.keyboard.down('Space');
  await page.waitForFunction(() => document.querySelector('#speed b').textContent === '0');
  await page.keyboard.up('Space');
  await key('c');
  assert.equal(await page.textContent('#camera span'), '1ª pessoa');
  await checkReload();
  assert.equal(await page.textContent('#speed b'), '0');
  // The lower centre of the first-person frame should show the red
  // sports car's bonnet, with the road still visible above it.
  const bonnet = await page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    const world = document.querySelector('#world');
    const ctx = document.createElement('canvas').getContext('2d');
    const { width, height } = world;
    ctx.drawImage(world, width * 0.33, height * 0.85, width * 0.34, height * 0.07, 0, 0, 60, 16);
    const { data } = ctx.getImageData(0, 0, 60, 16);
    return [0, 1, 2].map((c) => data.filter((_, i) => i % 4 === c).sort()[480]);
  });
  assert(bonnet[0] > Math.max(bonnet[1], bonnet[2]) + 20, 'Red bonnet visible after reload');
  await key('f');
  await page.waitForSelector('#speed', { state: 'hidden' });
  for (const weather of ['rain', 'heavy', 'snowing', 'clear']) {
    await page.selectOption('#weather', weather);
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
  }
  // Look at the same Tower View signal from each direction. The first
  // visible surface at each lamp must use the expected phase material.
  await page.evaluate(() => {
    const { T, vec, offset, signals } = Tokyo;
    const center = { x: 874.33, z: 205.29 };
    const meshes = [];
    Mercer.street.parent.traverseVisible((obj) => {
      if (obj.isMesh) meshes.push(obj);
    });
    for (const heading of [3.0696, 3.0696 + Math.PI]) {
      for (let i = 0; i < 3; i++) {
        const p = offset(center, heading, -1, (i - 1) * 0.43);
        const ray = new T.Raycaster(vec(p.x, 5.02, p.z), vec(Math.sin(heading), 0, -Math.cos(heading)), 0, 1);
        const hit = ray.intersectObjects(meshes, false)[0];
        if (hit?.object.material !== signals.materials[3 + i]) throw Error('Wrong signal face at ' + heading);
      }
    }
  });
  // Run both approaches north of the Tower View parking lot against the
  // real lamp cycle. Include the slippery-road case and the reverse axis.
  await page.evaluate(() => {
    const { routes, nearest, along, signals } = Tokyo;
    for (const [x, z, start, red, lamp, grip] of [
      [870, 184, 6, 0, 5, 1],
      [831, 217, 76, 14, 2, 0.57],
      [903, 222, 3, 14, 2, 1],
    ]) {
      const road = nearest({ x, z }).road;
      const path = routes.find((r) => r.segs.includes(road));
      const ai = Tokyo.drivers(
        { grip: () => grip, animate() {} },
        [],
        { x: 0, z: 0 },
        () => true,
        () => 0.5,
      );
      const s = road.start + start,
        lateral = ai.lane(path, 1);
      const car = { ...along(path, s, lateral), path, s, lateral, dir: 1, nose: 2.31, wheelbase: 2.83, pace: 9 };
      function run(from, seconds) {
        for (let i = 0; i < seconds * 60; i++) {
          const q = ai.advance(car, 1 / 60, from + i / 60);
          if (!q) throw Error('Vehicle left the approach');
          Object.assign(car, q);
        }
      }
      signals.refresh(red);
      if (signals.materials[lamp].color.getHex() !== 0xff3b22) throw Error('Expected red lamp');
      run(red, 8);
      const gap = signals.stopDistance(car, red + 8, car.velocity, grip);
      if (car.velocity || gap > 0.1) throw Error('Missed stop bar on approach ' + x);
      const stopped = car.s;
      run(red + 8, 6);
      if (car.s !== stopped) throw Error('Rolled through red');
      signals.refresh(red + 14);
      if (signals.materials[lamp - 2].color.getHex() !== 0x23ffb6) throw Error('Expected green lamp');
      run(red + 14, 3);
      if (car.s < stopped + 4) throw Error('Did not resume on green');
    }
  });
  await page.locator('#hour').evaluate((el) => {
    el.value = 1350;
    el.dispatchEvent(new Event('input'));
  });
  assert.equal(await page.textContent('#time'), '22:30');
  // Body hidden from the camera but still casting under the nearest streetlamp.
  await page.waitForFunction(
    () => {
      const hero = Mercer.street.children.find((o) => o.name === 'pedestrian');
      let casts = false;
      hero.traverseVisible((o) => {
        if (o.isMesh && o.castShadow && !o.material.colorWrite) casts = true;
      });
      const lamp = Mercer.street.parent.children.find((o) => o.isSpotLight && o.castShadow);
      return casts && lamp?.shadow.map && lamp.intensity > 0;
    },
    null,
    { timeout: 3500 },
  );
  for (const lang of ['ja', 'en', 'pt']) {
    await page.selectOption('#lang-switcher', lang);
    assert.equal(await page.getAttribute('html', 'lang'), lang);
    assert(await fits());
    await key('?');
    assert(await page.locator('#guide').isVisible());
    assert.doesNotMatch(await page.textContent('#guide'), /brastel|ブラステル/i);
    await key('Escape');
  }
  await page.click('#theme-switcher');
  assert.equal(await page.evaluate(() => localStorage.app_theme), 'light');
  await key('c');
  const names = await page.locator('#places span').allTextContents();
  assert.equal(names.length, 12);
  assert.deepEqual(await page.locator('#places b').allTextContents(), names.map((_, i) => String(i + 1)));
  assert.deepEqual(names.slice(7), [
    'Olinas Kinshichō',
    'Castalia Honjo-Azumabashi',
    'Parque Kinshi',
    'Museu Edo-Tóquio',
    'Sensō-ji, Asakusa',
  ]);
  for (let i = 0; i < names.length; i++) {
    await travel(i);
    await page.waitForFunction((name) => document.querySelector('#location').textContent === name, names[i], {
      timeout: 3000,
    });
    if (i === 0) {
      const train = await page.evaluate(() => {
        const car = Mercer.street.parent.children.find(
          (o) => o.visible && o.name === 'Sōbu' && o.children.some((c) => Math.abs(c.position.x + 824) < 100),
        );
        return car?.children.length;
      });
      assert.equal(train, 10);
      await page.waitForFunction(
        () => Tokyo.shopSigns.some((mesh) => mesh.userData.shop === Tokyo.stationStreet.kojiro),
        null,
        { timeout: 3500 },
      );
      await page.evaluate(() => {
        const { point, racks } = Tokyo.stationStreet;
        for (let u = 0; u <= 222; u += 0.25) {
          for (const v of [3.7, 12.75])
            if (!Tokyo.walkable(point(u, v), 0.32)) throw Error('Obstructed Ryogoku sidewalk at ' + u + ', ' + v);
          const lane = point(u, 8.5);
          if (Tokyo.floor(lane) || !Tokyo.walkable(lane, 1.3)) throw Error('Blocked Sobu frontage road');
        }
        // Cross under both tracks from the shopping street, then turn
        // beside Beck's to reach the ticket gates on the west side.
        for (const u of [-14.75, -8.83]) {
          for (let v = 0.6; v >= -18; v -= 0.2) {
            if (!Tokyo.walkable(point(u, v), 0.38) || !Tokyo.floor(point(u, v)))
              throw Error('Blocked west concourse at ' + u + ', ' + v);
          }
          if (Tokyo.roof(point(u, -7)) < 5.5) throw Error('Missing concourse roof');
        }
        for (let u = -28.1; u < 7; u += 0.2)
          if (!Tokyo.walkable(point(u, -18.02), 0.33)) throw Error('Blocked taxi-side pavement');
        for (const [u, v] of [[-25, -6], [-11.9, -0.86], [-11.9, -3], [-11.9, -7.1], [-11.9, -11], [-5, -6]])
          if (Tokyo.walkable(point(u, v))) throw Error('Missing concourse collision');
        for (const [model, angle] of [['newDays', Math.PI / 2], ['becks', -Math.PI / 2], ['irorian', 0]]) {
          const s = Tokyo.stores.find((t) => t.model === model);
          if (!s || Math.abs(s.normal + Tokyo.stationStreet.yaw - angle) > 0.01 ||
              !Tokyo.walkable(Tokyo.offset(s.front, s.normal, 1.2), 0.33))
            throw Error('Misplaced west exit shop ' + model);
        }
        // The three café windows select the same shop, while the
        // closed shutters on the avenue have no storefront hit target.
        for (const [u, v, angle, model] of [
          [-9, -6, Math.PI / 2, 'becks'], [-3, 4, 0, 'becks'], [-3, -17, Math.PI, 'becks'],
          [-15, -6, -Math.PI / 2, 'newDays'], [-22, -19, Math.PI, 'irorian'],
          [-28, -8.5, Math.PI / 2, undefined],
        ]) {
          const p = point(u, v), a = angle - Tokyo.stationStreet.yaw;
          const ray = new Tokyo.T.Raycaster(
            new Tokyo.T.Vector3(p.x, 1.6, p.z), new Tokyo.T.Vector3(Math.sin(a), 0, -Math.cos(a)),
          );
          if (Tokyo.shopAt(ray)?.model !== model) throw Error('Incorrect station shop at ' + u + ', ' + v);
        }
        const { kojiro } = Tokyo.stationStreet;
        for (let d = 0.5; d < 2.5; d += 0.15) {
          if (!Tokyo.walkable(Tokyo.offset(kojiro.front, kojiro.normal, d), 0.32))
            throw Error('Blocked Kojirō entrance');
        }
        for (const rack of racks)
          for (const d of [-0.86, 0, 0.86]) {
            const p = Tokyo.offset(rack, rack.angle, d);
            if (!Tokyo.floor(p) || !Tokyo.walkable(p, 0.22)) throw Error('Invalid station bicycle parking');
          }
        for (const name of ['焼肉ライク', 'てんや', 'Pepper Lunch', '松屋']) {
          const shop = Tokyo.stores.find(s => s.name === name && s.front && Tokyo.distance(s.front, point(90,2)) < 102);
          if (!shop || !Tokyo.walkable(Tokyo.offset(shop.front, shop.normal, 1.5), 0.35))
            throw Error('Missing or obstructed entrance ' + name);
        }
      });
    }
    if (names[i] === 'Sensō-ji, Asakusa') {
      await page.waitForFunction(() => Mercer.street.parent.getObjectByName('Kaminarimon')?.visible);
      await page.evaluate(() => {
        const { point, blocks } = Tokyo.asakusa;
        for (let v = 16; v >= -385; v -= 0.2) {
          // Pass to the right of the censer, then climb both flights.
          const p = point(v < -350 && v > -366 ? 2 : 0, v);
          if (!Tokyo.walkable(p, 0.38)) throw Error('Obstructed Sensō-ji approach at ' + v);
        }
        for (const [u, v] of [[4.4, 0], [-10.2, -313], [0, -358.5], [0, -401]])
          if (Tokyo.walkable(point(u, v))) throw Error('Missing temple collision');
        for (const [v, y] of [[-372, 0.56], [-374, 0.96], [-378.6, 2], [-384, 3.04]])
          if (Math.abs(Tokyo.floor(point(0, v)) - y) > 0.01) throw Error('Broken temple stairs');
        for (const { s, bays } of blocks)
          for (const { shop, v } of bays) {
            if (!shop) continue;
            const p = point(0, v), a = s * Math.PI / 2 - Tokyo.asakusa.yaw;
            const ray = new Tokyo.T.Raycaster(
              new Tokyo.T.Vector3(p.x, 1.6, p.z), new Tokyo.T.Vector3(Math.sin(a), 0, -Math.cos(a)),
            );
            if (Tokyo.shopAt(ray) !== shop) throw Error('Wrong Nakamise counter at ' + v);
          }
      });
    }
    if (names[i] === 'Kokugikan') {
      await page.evaluate(() => {
        const { point } = Tokyo.kokugikan;
        for (let v = 120; v >= 65; v -= 0.25)
          if (!Tokyo.walkable(point(0, v))) throw Error('Blocked Kokugikan gate');
        for (let u = -51; u <= 51; u += 0.25) {
          const p = point(u, 83);
          if (!Tokyo.walkable(p) || Tokyo.floor(p) > 0.16) throw Error('Broken inner court');
          let edge = 85;
          while (edge < 125 && Tokyo.floor(point(u, edge))) edge += 0.1;
          for (let d = 3; d <= 6; d += 0.5)
            if (!Tokyo.walkable(point(u, edge - d))) throw Error('Blocked outer pavement');
        }
        for (const u of [-42, 42]) {
          let previous = 0;
          for (let v = 83; v >= 60; v -= 0.2) {
            const p = point(u, v);
            const y = Tokyo.floor(p);
            if (!Tokyo.walkable(p) || y < previous || y > previous + 0.18 || Tokyo.museum.onDeck(p))
              throw Error('Broken Kokugikan steps');
            previous = y;
          }
          if (previous < 6) throw Error('No access to the upper terrace');
        }
        for (const [u, v] of [[28, 100.5], [-42, 87.86], [36, 108]])
          if (Tokyo.walkable(point(u, v))) throw Error('Missing tower or fence collision');

        // West exit: both arms of the canopy are walkable up to the ticket gates.
        const west = Tokyo.ryogoku.point;
        for (let u = -19; u < 17; u += 0.25)
          if (!Tokyo.walkable(west(u, 3.61), 0.33)) throw Error('Blocked Edo Noren pavement');
        for (let v = -2.8; v < 27; v += 0.25)
          if (!Tokyo.walkable(west(17, v), 0.33)) throw Error('Blocked station approach');
        const cab = Tokyo.ryogoku.taxis[1];
        for (let d = 0; d <= 30; d += 0.25) {
          const p = Tokyo.offset(cab, cab.angle, d);
          if (!Tokyo.walkable(p, 1) || Tokyo.floor(p) > 0.15) throw Error('Blocked station taxi lane');
        }
        for (const [u, v] of [[14.95, 12.7], [9.2, -4.14], [7.5, 18.1]])
          if (Tokyo.walkable(west(u, v))) throw Error('Missing station collision');
        for (const [u, v, height] of [[-9, -3, 13], [0, 3, 4.69], [17, 14, 5.36]])
          if (Math.abs(Tokyo.roof(west(u, v)) - height) > 0.1) throw Error('Incorrect west exit roof');

        // Dōai hospital. The open forecourt replaces a block in the survey.
        const hospital = Tokyo.doaiSite.point;
        for (let v = -10; v <= 26; v += 0.25) {
          if (!Tokyo.walkable(hospital(42.5, v), 0.48)) throw Error('Blocked hospital walkway');
          for (const u of [27.72, 32.28]) {
            const p = hospital(u, v);
            if (!Tokyo.walkable(p, 1.07) || Tokyo.floor(p) > 0.15) throw Error('Blocked hospital driveway');
          }
        }
        for (let v = -70; v <= 17; v += 0.25) {
          if (Tokyo.walkable(hospital(-0.78, v))) throw Error('Missing hospital wall');
          if (!Tokyo.walkable(hospital(-1.63, v), 0.33)) throw Error('Blocked hospital side pavement');
        }
        for (const u of [4, 25, 35, 40, 46, 64])
          if (Tokyo.walkable(hospital(u, 17))) throw Error('Missing hospital fence');
        for (const [u, v, h] of [
          [43, -5, 4.6],
          [20, -20, 22.5],
          [70, -18, 49.9],
          [17, -64, 30.4],
        ])
          if (Math.abs(Tokyo.roof(hospital(u, v)) - h) > 0.1) throw Error('Incorrect hospital roof');

        // The DoCoMo rooftop is lower than the offset oval tower.
        const tower = Tokyo.roof({ x: -563.4, z: 559.7 });
        const deck = Tokyo.roof({ x: -579, z: 543 });
        const plant = Tokyo.roof({ x: -573.4, z: 522.7 });
        if (Math.abs(tower - 156.2) > 0.1 || Math.abs(deck - 129.92) > 0.1 || Math.abs(plant - 135.84) > 0.1)
          throw Error('Incorrect DoCoMo roof levels');
        const museum = Tokyo.swordMuseum.point;
        // Both driveways lead under the canopy, which is solid only at roof height.
        for (const s of [-1, 1]) {
          for (let x = 16; x >= 0; x -= 0.25) {
            const p = museum(s * x, 10.5 + Math.max(0, x - 9) * 0.65);
            if (!Tokyo.walkable(p, 0.33)) throw Error('Blocked Sword Museum approach');
          }
        }
        if (!Tokyo.walkable(museum(0, 7)) || Tokyo.walkable(museum(0, 6)) || Tokyo.walkable(museum(0, 21)))
          throw Error('Incorrect museum entrance or planter collision');
        const canopy = Tokyo.roof(museum(0, 10));
        if (canopy < 5 || canopy > 5.5 || Tokyo.roof(museum(0, -6.5)) < 15)
          throw Error('Incorrect Sword Museum drone clearance');
        const garden = Tokyo.yasuda.point;
        for (let v = -65; v < 70; v += 0.5) {
          if (!Tokyo.walkable(garden(-58.2, v))) throw Error('Blocked Yasuda pavement');
          if (v < -20 && !Tokyo.walkable(garden(-56, v))) throw Error('Sword Museum frontage enclosed');
          if (v >= -19 && v <= 69 && Tokyo.walkable(garden(-56, v))) throw Error('Missing Yasuda wall');
        }
        for (const [u, v] of [[-55, 70.5], [55.7, -66.1]])
          if (!Tokyo.walkable(garden(u, v))) throw Error('Blocked garden entrance');
      });
    }
    if (i === 10) {
      const museum = await page.evaluate(() => {
        const { point } = Tokyo.museum;
        const player = Mercer.street.children.find((o) => o.name === 'pedestrian').position;
        const deck = Tokyo.floor(player);
        const stairs = (step) => {
          let last = 0;
          for (let i = 0; i <= 110; i++) {
            const p = step(i * 0.2),
              height = Tokyo.floor(p);
            if (!Tokyo.walkable(p) || height < last - 0.001 || height - last > 0.18) return false;
            last = height;
          }
          return last === deck;
        };
        return {
          aboveStreet: deck > 7 && Math.abs(deck - player.y) < 0.1,
          stationSteps: stairs((d) => point(32, 143 - d)),
          westSteps: stairs((d) => point(-39 + d, 137)),
          underGallery: Array.from({ length: 106 }, (_, k) => point(15, 70 - k)).every(
            (p) => Tokyo.walkable(p) && Tokyo.floor(p) === deck,
          ),
          piers: [-1, 1].every((s) => [-1, 1].every((t) => Tokyo.blocked(point(s * 26.55, t * 32.7)))),
        };
      });
      assert.deepEqual(museum, {
        aboveStreet: true,
        stationSteps: true,
        westSteps: true,
        underGallery: true,
        piers: true,
      });
    }
    if (i >= 9) continue; // Park and museum parking is on a perimeter road.
    if (i === 6) assert.equal(await page.textContent('#goal b'), 'Chegou');
    await key('f');
    await page.waitForSelector('#speed:visible');
    await key('f');
    await page.waitForSelector('#speed', { state: 'hidden' });
  }
  // Screen/world transforms include all four asymmetric bounds. A river
  // click or a building click must put the player on an accessible bank.
  const jump = async (x, z, limit) => {
    await key('m');
    const box = await page.locator('#plan').boundingBox();
    await page.mouse.click(box.x + ((x + 1670) * box.width) / 3200, box.y + ((z + 1465) * box.height) / 3200);
    await page.waitForSelector('#atlas', { state: 'hidden', timeout: 3000 });
    await page.waitForFunction(
      ([x, z, limit]) => {
        const p = Mercer.street.children.find((o) => o.name === 'pedestrian').position;
        return Tokyo.walkable(p) && Math.hypot(x - p.x, z - p.z) < limit;
      },
      [x, z, limit],
      { timeout: 3000 },
    );
  };
  await jump(1425, 818, 1);
  for (const [x, z] of [[-1530, -80], [320, 1500], [-1520, 1480]]) {
    await jump(x, z, 18);
    await checkReload();
    assert(await page.evaluate(() => {
      const p = Mercer.street.children.find((o) => o.name === 'pedestrian').position;
      const gps = Tokyo.navigation();
      gps.target(Tokyo.arena);
      return Tokyo.inBounds(p) && gps.from(p)?.length > 500;
    }));
  }
  await jump(-849, 390, 85);
  await jump(-3, -422, 14);
  await checkReload();
  await key('m');
  await page.click('#zoomIn');
  await page.click('#zoomIn');
  const plan = await page.locator('#plan').boundingBox();
  const cx = plan.x + plan.width / 2,
    cy = plan.y + plan.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 50, cy + 35, { steps: 4 });
  await page.mouse.up();
  assert(await page.isVisible('#atlas'));
  await page.mouse.click(cx, cy);
  await page.waitForSelector('#atlas', { state: 'hidden', timeout: 3000 });
  await key('m');
  await page.check('#trace');
  await page.mouse.click(cx + 94, cy + 72);
  await page.waitForFunction(() => document.querySelector('#goal span').textContent === 'Ponto no mapa');
  // Verify continuous lanes on both levels, and no false turns at the
  // former 2D intersections of Route 315 and the Brastel frontage.
  const crossing = await page.evaluate(() => {
    const origin = { x: -697.05, z: 263.77 };
    const heights = [];
    for (const [heading, begin, end] of [
      [3.582, -42, 42],
      [2.011, -168, 89],
    ]) {
      let last = Tokyo.offset(origin, heading, begin, -1.79),
        peak = -Infinity,
        low = Infinity;
      for (let i = begin + 0.25; i <= end; i += 0.25) {
        const p = Tokyo.offset(origin, heading, i, -1.79);
        if (!Tokyo.bridge.allowed(last, p, 0.91) || Tokyo.blocked(p, 0.91) || Tokyo.floor(p))
          throw Error('Blocked lane at ' + JSON.stringify(p));
        const h = Tokyo.terrain.ground(p);
        low = Math.min(low, h);
        if (Math.abs(h - Tokyo.terrain.ground(last)) > 0.04) throw Error('Height discontinuity');
        peak = Math.max(h, peak);
        last = p;
      }
      heights.push([low, peak]);
    }
    const turns = district.guide.filter(([x, z]) => Math.hypot(x / 10 - origin.x, z / 10 - origin.z) < 12);
    return [
      heights,
      turns.every((n) => n.length === 5),
      !district.junctions.some(([x, z]) => Math.hypot(x / 10 - origin.x, z / 10 - origin.z) < 12),
    ];
  });
  const [[underpass, overpass], separated, noJunction] = crossing;
  assert(separated && noJunction);
  assert(Math.abs(underpass[0] + 0.6) < 0.01 && underpass[1] > -0.3);
  assert(overpass[0] === 0 && Math.abs(overpass[1] - 4.96) < 0.01);
  const riverbank = await page.evaluate(() => {
    const { point } = Tokyo.bridge;
    const separated = Tokyo.riverWalls.every(([a, b]) => {
      const center = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
      return Tokyo.blocked(center) && !Tokyo.walkable(center);
    });
    const curb = Array.from({ length: 47 }, (_, i) => point(6.73, -45.3 + i * 0.25));
    return {
      separated,
      highWall: Tokyo.blocked(point(-18.47, -39)),
      sidewalk: curb.every((p) => Tokyo.floor(p) > 0 && Tokyo.walkable(p, 0.29)),
      portico: Tokyo.walkable(point(9.78, -37.1)) && Tokyo.blocked(point(10.91, -37.1)),
      riverPath: Tokyo.walkable(point(-21.1, -39)),
      underpass: Tokyo.walkable(point(0, 0)),
    };
  });
  assert.deepEqual(riverbank, {
    separated: true,
    highWall: true,
    sidewalk: true,
    portico: true,
    riverPath: true,
    underpass: true,
  });
  await key('m');
  await page.click('#directory');
  for (const [name, address] of [
    ['Brastel', 'Yokoami 2-6-2'],
    ['ブラステル', 'Yokoami 2-6-2'],
    ['Olinas', 'Taihei 4-1-2'],
    ['BasuDev', 'Midori 1-18-3'],
  ]) {
    await page.fill('#query', name);
    assert((await page.textContent('#results small')).includes(address));
    assert(await page.isEnabled('#visit'));
  }
  await page.click('#visit');
  await page.waitForFunction(() => document.querySelector('#location').textContent === 'BasuDev');
  // Verify the surveyed scene, the separation between POIs and signs
  // and a street-level arrival under the elevated station tracks.
  const coverage = await page.evaluate(() => ({
    addresses: Tokyo.houses.filter((h) => h.address >= 0).length,
    stores: Tokyo.stores.length,
    fronts: Tokyo.stores.filter((s) => s.front).length,
    models: Tokyo.houses
      .filter((h) => h.model)
      .map((h) => h.model)
      .sort(),
    upper: Tokyo.stores.find((s) => s.name === '東京ソラマチ')?.front,
  }));
  assert(
    coverage.addresses > 15000 &&
      coverage.stores > 1500 &&
      coverage.fronts > 1200 &&
      coverage.fronts < coverage.stores,
  );
  assert.deepEqual(coverage.models, [
    'asahi',
    'basudev',
    'brastel',
    'castalia',
    'doai',
    'doaiEmergency',
    'doaiLink',
    'doaiLobby',
    'doaiPassage',
    'doaiPlant',
    'doaiShop',
    'doaiTower',
    'doaiWall',
    'docomo',
    'hall',
    'kokugikan',
    'memorial',
    'museum',
    'museumPlaza',
    'noren',
    'norenCanopy',
    'norenPassage',
    'norenSoba',
    'olinas',
    'olinasCore',
    'olinasNorth',
    'olinasOffice',
    'sensojiCloister',
    ...Array(4).fill('sensojiCourt'),
    'sensojiGate',
    'sensojiGate',
    'sensojiHall',
    'sensojiLodge',
    'sensojiLodge',
    ...Array(13).fill('sensojiMarket'),
    'sensojiPagoda',
    'sobuClinic',
    'sobuHotel',
    'solamachi',
    'station',
    'sumoEntry',
    'sumoGallery',
    'sumoGallery',
    'sumoGate',
    'sumoLift',
    'swordMuseum',
  ]);
  assert.equal(coverage.upper, undefined);
  await key('m');
  await page.click('#directory');
  await page.fill('#query', 'my basket Honjo');
  assert.match(await page.textContent('#results small'), /Honjo 3-22-11 · 08:00–23:00/);
  await page.fill('#query', 'my basket Midori');
  assert.equal(await page.textContent('#count'), '1');
  assert.match(await page.textContent('#results small'), /Midori 2-13-7/);
  await page.fill('#query', 'Marugame Ryogoku');
  assert.equal(await page.textContent('#count'), '1');
  assert.match(await page.textContent('#results small'), /Yokoami 1-3-13/);
  await page.click('#visit');
  await page.waitForSelector('#action:visible');
  await page.waitForFunction(() => {
    const p = Mercer.street.children.find((o) => o.name === 'pedestrian').position;
    return Math.hypot(p.x + 841, p.z - 806) < 17 && !Tokyo.blocked(p) && Tokyo.floor(p) > 0;
  });
  await key('f');
  await page.waitForSelector('#speed:visible');
  await key('f');
  await page.waitForSelector('#speed', { state: 'hidden' });
  // Sample the whole suggested route, including both sides of every crossing.
  const metres = await page.evaluate(() => {
    const p = { x: -812, z: 808 };
    const network = district.guide.map(([x, z, next]) => ({ x: x / 10, z: z / 10, next }));
    let a,
      b,
      best = Infinity;
    for (const n of network) {
      const m = network[n.next];
      if (!m) continue;
      const dist = Tokyo.segmentDistance(p, n, m);
      if (dist < best) {
        a = n;
        b = m;
        best = dist;
      }
    }
    let length = 0;
    while (b) {
      const len = Tokyo.distance(a, b);
      const angle = Tokyo.bearing(a, b);
      for (let s = 0; s < len; s += 0.4) {
        const q = Tokyo.offset(a, angle, s);
        if (Tokyo.floor(q) || Tokyo.blocked(q, 0.88)) throw Error('Route blocked at ' + JSON.stringify(q));
      }
      length += len;
      if (length > 5000) throw Error('Cyclic route');
      a = b;
      b = network[a.next];
    }
    return length;
  });
  assert(metres > 2500 && metres < 3300);
  await key('r');
  await page.setViewportSize({ width: 375, height: 760 });
  assert(await fits());
  await key('m');
  await page.click('#directory');
  await page.selectOption('#category', 'grocery');
  await page.fill('#query', '7-Eleven Taihei 1');
  assert.equal(await page.textContent('#count'), '1');
  assert.match(await page.textContent('#results small'), /Taihei 1-11-9/);
  assert(
    await page.evaluate(
      () => document.querySelector('#atlas').scrollWidth <= document.querySelector('#atlas').clientWidth,
    ),
  );
  await page.fill('#query', '丸亀製麺');
  assert.equal(await page.textContent('#count'), '0');
  assert(await page.isDisabled('#visit'));
  assert(await page.isDisabled('#directions-shop'));
  await page.selectOption('#category', 'dining');
  assert(Number(await page.textContent('#count')) > 0);
  for (const q of ['ラーメン・餃子・定食 小次郎 両国店', 'kojiro ryogoku 3-25-6', '白井ビル']) {
    await page.fill('#query', q);
    assert.equal(await page.textContent('#count'), '1');
    assert.match(await page.textContent('#results small'), /Ryōgoku 3-25-6/);
    assert(await page.isEnabled('#visit'));
  }
  await page.fill('#query', '');
  await page.locator('#query').pressSequentially('marugame');
  assert(await page.isVisible('#atlas'));
  await key('Escape');
  await page.waitForSelector('#atlas', { state: 'hidden' });
  // The mall logo and red restaurant fascia are separate
  // from their ground floor shop windows. Clicking them opens the same POI.
  await page.setViewportSize({ width: 960, height: 640 });
  for (const [id, x, y, address] of [
    ['olinas', 573, 438, 'Taihei 4-1-2'],
    ['basudev', 376, 133, 'Midori 1-18-3'],
  ]) {
    await page.evaluate((id) => (location.hash = id), id);
    await page.waitForFunction(
      (id) => document.querySelector('#location').textContent.toLowerCase().startsWith(id),
      id,
      { timeout: 3500 },
    );
    if (id === 'basudev') await key('c');
    await page.waitForFunction(
      ([x, y]) => {
        const world = document.querySelector('#world');
        world.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, pointerType: 'mouse' }));
        return world.style.cursor === 'pointer';
      },
      [x, y],
      { timeout: 3500 },
    );
    await page.mouse.click(x, y);
    await page.waitForSelector('#atlas:visible', { timeout: 3500 });
    assert((await page.textContent('#results .selected small')).includes(address));
    await key('Escape');
  }
  for (const [id, v] of [
    ['brastel-entry', -38.78],
    ['brastel-river', -71.55],
  ]) {
    await page.evaluate((id) => (location.hash = id), id);
    await page.waitForFunction(
      (v) => {
        const pos = Mercer.street.children.find((o) => o.name === 'pedestrian').position;
        return Math.abs(Tokyo.bridge.across(pos) - v) < 0.1 && Tokyo.walkable(pos);
      },
      v,
      { timeout: 3500 },
    );
    assert.equal(await page.textContent('#location'), 'Brastel');
    assert.equal(await page.textContent('#camera span'), '1ª pessoa');
    if (id === 'brastel-entry') {
      // The unbranded glass entrance still opens the business listing.
      await page.mouse.click(594, 389);
      await page.waitForSelector('#atlas:visible', { timeout: 3500 });
      assert((await page.textContent('#results .selected small')).includes('Yokoami 2-6-2'));
      await key('Escape');
    }
  }
  // Tilt down to sample the road beneath the camera, out of passing traffic.
  // Sample away from the player's shadow. Use the median to ignore flakes.
  await page.mouse.move(480, 210);
  await page.mouse.down();
  await page.mouse.move(480, 530);
  await page.mouse.up();
  await page.locator('#hour').evaluate((el) => {
    el.value = 810;
    el.dispatchEvent(new Event('input'));
  });
  const asphalt = async (weather) => {
    await page.selectOption('#weather', weather);
    return page.evaluate(async () => {
      await new Promise(requestAnimationFrame);
      const world = document.querySelector('#world');
      const ctx = document.createElement('canvas').getContext('2d');
      const { width, height } = world;
      ctx.drawImage(world, width * 0.34, height * 0.49, width * 0.32, height * 0.24, 0, 0, 64, 24);
      const { data } = ctx.getImageData(0, 0, 64, 24);
      return [0, 1, 2].map((c) => data.filter((_, i) => i % 4 === c).sort()[64 * 12]);
    });
  };
  const dry = await asphalt('clear');
  const white = await asphalt('snowing');
  const restored = await asphalt('clear');
  assert(
    white.every((channel, i) => channel > 195 && channel > dry[i] + 30),
    'Snow covers the road',
  );
  assert(
    restored.every((channel, i) => Math.abs(channel - dry[i]) < 15),
    'Dry asphalt returns',
  );
  // A taxi waits at the Ryōgoku curb. Watch the driven car rather than a
  // passing taxi when testing the brake and reverse lamps.
  await page.evaluate(() => (location.hash = 'taxi'));
  await page.waitForFunction(() => document.querySelector('#location').textContent === 'Ryōgoku');
  await page.waitForSelector('#action:visible');
  assert(
    (await page.evaluate(() => Mercer.street.children.filter((o) => o.userData.taxi && o.visible).length)) >= 2,
  );
  await key('f');
  await page.waitForSelector('#speed:visible');
  const cabLight = (name) =>
    page.waitForFunction(
      (name) => {
        const hero = Mercer.street.children.find((o) => o.name === 'pedestrian');
        return Mercer.street.children.some(
          (o) =>
            o.userData.taxi &&
            Tokyo.distance(o.position, hero.position) < 0.01 &&
            o.getObjectByName(name)?.visible,
        );
      },
      name,
      { timeout: 3000 },
    );
  await page.keyboard.down('w');
  await page.waitForFunction(() => Number(document.querySelector('#speed b').textContent) > 8);
  await page.keyboard.up('w');
  await page.keyboard.down('Space');
  await cabLight('brake lights');
  await page.waitForFunction(() => document.querySelector('#speed b').textContent === '0');
  await page.keyboard.up('Space');
  await checkReload();
  await page.keyboard.down('s');
  await cabLight('reverse lights');
  await page.keyboard.up('s');
  // Tower View is one-way south. The car faces with traffic, leaving the
  // near kerb on its left and the no-entry post on the opposite corner.
  await page.evaluate(() => (location.hash = 'towerView'));
  await page.waitForFunction(() => document.querySelector('#location').textContent === 'Tower View-dōri');
  const walking = await page.textContent('#goal b');
  await key('f');
  await page.waitForSelector('#speed:visible');
  assert.notEqual(await page.textContent('#goal b'), walking);
  const directions = await page.evaluate(() => {
    const { network, offset, distance, navigation } = Tokyo;
    const { edge } = network.snap({ x: 875, z: 245 });
    if (!edge.one || edge.b.z <= edge.a.z) throw Error('Expected southbound traffic on Tower View');
    const first = offset(edge.a, edge.angle, edge.len * 0.2);
    const last = offset(edge.a, edge.angle, edge.len * 0.8);
    const nav = navigation();
    nav.target(last);
    const straight = nav.from(first).length;
    nav.target(first);
    const loop = nav.from(last);
    if (loop.points[1] !== edge.b || loop.points.at(-2) !== edge.a) throw Error('Reversed a partial block');
    nav.target(first, false);
    const back = nav.from(last).length;
    if (Math.abs(straight - back) > 0.01 || Math.abs(back - distance(first, last)) > 0.01)
      throw Error('Incorrect walking route or partial block length');
    const deadEnd = network.edges.find((e) => e.one && e.b.edges.length === 1 && e.len > 20);
    nav.target(first);
    if (nav.from(offset(deadEnd.a, deadEnd.angle, 10))) throw Error('Routed backwards out of a dead end');
    // Sample from every block. Check the first partial segment, intervening
    // junctions and the final partial segment, including after a missed turn.
    let checked = 0;
    for (const e of network.edges) {
      const route = nav.from(offset(e.a, e.angle, e.len / 2));
      if (!route) continue;
      checked++;
      for (let i = 1; i < route.points.length; i++) {
        const a = route.points[i - 1],
          b = route.points[i];
        if (distance(a, b) < 0.01) continue;
        const road = a.edge || b.edge || a.edges.find((s) => s.a === b || s.b === b);
        if (!road || (road.one && (b.x - a.x) * road.dx + (b.z - a.z) * road.dz < 0))
          throw Error('Illegal GPS segment at ' + a.x + ', ' + a.z);
      }
    }
    return { checked, detour: loop.length - back, signs: !!Mercer.street.parent.getObjectByName('Road signs') };
  });
  assert(directions.signs && directions.detour > 50 && directions.checked > 3000);
  const onPavement = (raised) => {
    const pos = Mercer.street.children.find((o) => o.name === 'pedestrian').position;
    const car = Mercer.street.children.find((o) => o.name === 'car' && Tokyo.distance(pos, o.position) < 0.01);
    return (
      car &&
      (raised ? Tokyo.floor(pos) > 0.1 && car.position.y > 0.075 : !Tokyo.floor(pos) && car.position.y < 0.065)
    );
  };
  await page.keyboard.down('a');
  await page.keyboard.down('w');
  await page.waitForFunction(onPavement, true, { timeout: 5500 });
  await page.keyboard.up('a');
  await page.keyboard.up('w');
  await page.keyboard.down('Space');
  await page.waitForFunction(() => document.querySelector('#speed b').textContent === '0');
  await page.keyboard.up('Space');
  await checkReload();
  assert(await page.evaluate(onPavement, true));
  await page.keyboard.down('s');
  await page.waitForFunction(onPavement, false, { timeout: 6500 });
  await page.keyboard.up('s');
  // Chrome treats sibling file: images as cross-origin in WebGL. Check
  // that the same clickable facade works when opened from the filesystem.
  assert.equal(await page.evaluate(() => typeof Tokyo.fileTextures), 'undefined');
  await page.goto(new URL('../../page/game/tokyo-stroll/index.html#basudev-sign', import.meta.url).href);
  await page.waitForSelector('#loading', { state: 'hidden' });
  await page.waitForFunction(() => {
    const sign = Mercer.street.parent.getObjectByName('BasuDev fascia');
    const art = sign?.material.map.image;
    return sign?.userData.shop?.model === 'basudev' && art?.complete && art.naturalWidth === 1536;
  });
  assert.equal(await page.textContent('#location'), 'BasuDev');
  assert.equal(await page.getAttribute('#camera', 'aria-pressed'), 'true');
  await page.mouse.click(400, 259);
  await page.waitForSelector('#atlas:visible', { timeout: 3500 });
  assert.match(await page.textContent('#results .selected small'), /Midori 1-18-3/);
  // A reload after walking away from a jump must not reapply #basudev-sign.
  await key('Escape');
  await travel(10);
  await page.waitForFunction(() => document.querySelector('#location').textContent === 'Museu Edo-Tóquio');
  const start = await pose();
  await page.keyboard.down('w');
  await page.waitForFunction(
    (z) => {
      const p = Mercer.street.children.find((o) => o.name === 'pedestrian').position;
      return Math.abs(p.z - z) > 0.7;
    },
    start.position[2],
    { timeout: 4000 },
  );
  await page.keyboard.up('w');
  await checkReload();
  assert.equal(await page.textContent('#location'), 'Museu Edo-Tóquio');
  // Share from a local file with clipboard access denied, then visit the
  // link on a different origin with an unrelated position already saved.
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await page.mouse.move(480, 310);
  await page.mouse.down();
  await page.mouse.move(590, 260);
  await page.mouse.up();
  const onFoot = await pose(),
    looking = await gaze();
  await page.click('#share');
  await page.waitForSelector('#share-dialog:visible');
  const walkingLink = await page.inputValue('#share-url');
  assert.equal(
    await page.locator('#share-url').evaluate((el) => el.selectionEnd - el.selectionStart),
    walkingLink.length,
  );
  await key('Escape');
  await checkView(walkingLink, onFoot, looking);
  // A driver's camera can point away from the car's heading. Reopen the
  // view in the same tab after changing both location and camera mode.
  await key('r');
  await page.waitForSelector('#action:visible');
  await key('f');
  await page.waitForSelector('#speed:visible');
  await key('c');
  await page.mouse.move(450, 310);
  await page.mouse.down();
  await page.mouse.move(315, 275);
  await page.mouse.up();
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (url) => (window.copied = url) } });
  });
  await page.click('#share');
  assert.equal(await page.textContent('#status'), 'Link copiado');
  const drivingLink = await page.evaluate(() => window.copied);
  const driver = await pose(),
    sideways = await gaze();
  await travel(7);
  await key('c');
  await checkView(drivingLink, driver, sideways);
  assert.equal(await page.textContent('#speed b'), '0');
  await key('r');
  await page.waitForSelector('#speed', { state: 'hidden' });
  await checkReload();
  assert.equal((await pose()).driving, false);
  assert.deepEqual(issues, []);
  console.log(
    'PASS Tokyo Stroll controls, reload, pedestrians, traffic, route, landmarks, shop search, map, time, weather and layout.',
  );
} finally {
  await browser.close();
}
