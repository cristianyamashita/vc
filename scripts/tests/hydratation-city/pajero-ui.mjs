// The Beetle, the Jeep and the Pajero: sound meshes near and far, needles and
// gear that follow the car, the driver on the right side and panels that bend.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const url = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.route('**/hydratation-city/cars-test.html', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.164.1/examples/jsm/"}}</script>`,
    }),
  );
  await page.goto(url + 'cars-test.html');
  const cars = await page.evaluate(async () => {
    const T = await import('three');
    // Same order as the game: the scene asks for the cars before the cockpit.
    await import('./view.js');
    const { automobile, Batch } = await import('./models.js');
    const { cockpit } = await import('./cockpit.js');
    const { bodyDamage } = await import('./damage.js');
    const { distantClassic } = await import('./classic-body.js');
    const { distantPajero } = await import('./pajero.js');
    const { neighborhoodModels } = await import('./drivetrain.js');
    const count = (group) => {
      let faces = 0, sound = true;
      group.traverse((m) => {
        if (!m.isMesh) return;
        faces += m.geometry.index.count / 3;
        for (const name of ['position', 'normal']) if (!m.geometry.attributes[name].array.every(Number.isFinite)) sound = false;
      });
      return { faces, sound };
    };
    // How many corners of the model still carry a colour.
    const wearing = (group, paint) => {
      const want = new T.Color(paint);
      let n = 0;
      group.traverse((m) => {
        const c = m.isMesh && m.geometry.attributes.color;
        for (let i = 0; c && i < c.count; i++)
          if (Math.hypot(c.getX(i) - want.r, c.getY(i) - want.g, c.getZ(i) - want.b) < 0.004) n++;
      });
      return n;
    };
    const report = {};
    for (const type of ['beetleBlack', 'beetleGreen', 'willys', 'pajero']) {
      const { color, length, width } = neighborhoodModels[type], scene = new T.Scene(), camera = new T.PerspectiveCamera(70, 1.5, 0.03, 900);
      const outside = automobile(scene, color, 'HC 2049', type), near = count(outside);
      const far = count(type === 'pajero' ? distantPajero(scene, new Batch(), color) : distantClassic(scene, new Batch(), type, color));
      const body = automobile(scene, color, 'HC 2049', type, true), seat = cockpit(body, false, 1), inside = count(body);
      const needles = (v) => {
        seat.update(camera, { type, id: 'x', v, a: 0, x: 0, z: 0, steer: v ? 0.4 : 0, fm: 1 }, 0, 0, 1, 1);
        const turns = [];
        body.traverse((o) => o.isGroup && turns.push(o.rotation.z));
        return turns;
      };
      const still = needles(0), moving = needles(12);
      const moved = still.filter((turn, i) => Math.abs(turn - moving[i]) > 0.02).length;
      // A crash moves the nose and leaves the driver's door alone.
      const mesh = outside.children.filter((m) => m.isMesh);
      const before = mesh.map((m) => m.geometry.attributes.position.array.slice());
      bodyDamage(outside)({ front: { depth: 1, offset: 0.3 } });
      let nose = 0, door = 0;
      mesh.forEach((m, k) => {
        const now = m.geometry.attributes.position.array;
        for (let i = 0; i < now.length; i += 3) {
          const gap = Math.hypot(now[i] - before[k][i], now[i + 1] - before[k][i + 1], now[i + 2] - before[k][i + 2]);
          if (before[k][i] > 1.4) nose = Math.max(nose, gap);
          if (Math.abs(before[k][i]) < 0.4) door = Math.max(door, gap);
        }
      });
      report[type] = { near, far, inside, moved, nose, door, side: Math.sign(camera.position.z), eye: camera.position.y, length, width };
      seat.dispose();
      // Pressed steel dashboards follow a respray at the workshop.
      if (['beetleGreen', 'willys'].includes(type)) {
        const sprayed = automobile(scene, 0x2255cc, 'HC 2049', type, true);
        report[type].spray = [wearing(body, color) > 100, wearing(sprayed, color), wearing(sprayed, 0x2255cc) > 100];
      }
    }
    return report;
  });
  for (const [type, c] of Object.entries(cars)) {
    assert(c.near.sound && c.far.sound && c.inside.sound, type);
    assert(c.near.faces > 40000 && c.near.faces < 150000, type + ' ' + c.near.faces);
    assert(c.far.faces < 9000, type + ' ' + c.far.faces);
    assert(c.moved >= 2, type + ' needles and wheel');
    assert(c.nose > 0.05 && c.door < 0.02, type + ' ' + c.nose + ' ' + c.door);
    assert.equal(c.side, type === 'pajero' ? 1 : -1, type);
  }
  // The Pajero alone: a bare bonnet with an air intake, and live instruments.
  const pajero = await page.evaluate(async () => {
    const T = await import('three');
    const { automobile } = await import('./models.js');
    const { cockpit } = await import('./cockpit.js');
    const { outside: air } = await import('./pajero-cabin.js');
    const { neighborhoodModels } = await import('./drivetrain.js');
    const scene = new T.Scene(), { color } = neighborhoodModels.pajero, shell = automobile(scene, color, 'HC 2049', 'pajero');
    shell.updateMatrixWorld(true);
    const top = (x, z) => new T.Raycaster(new T.Vector3(x, 3, z), new T.Vector3(0, -1, 0)).intersectObject(shell, true)[0];
    let uneven = 0;
    for (let x = 1; x < 1.8; x += 0.02) for (let z = 0.34; z < 0.78; z += 0.02) uneven = Math.max(uneven, Math.abs(top(x, z).point.y - top(x, -z).point.y));
    // Height over the bonnet beside it, along the middle, and how dark the mouth is.
    const rise = [1.6, 1.44, 1.29, 1.2, 0.96].map((x) => top(x, 0).point.y - top(x, 0.36).point.y);
    const { face, object } = top(1.38, 0), shade = object.geometry.attributes.color;
    const mouth = Math.max(shade.getX(face.a), shade.getY(face.a), shade.getZ(face.a));

    const body = automobile(scene, color, 'HC 2049', 'pajero', true), seat = cockpit(body, false, 1), camera = new T.PerspectiveCamera(70, 1.5, 0.03, 900);
    body.rotation.order = 'YXZ';
    const part = Object.fromEntries(['altimeter', 'inclinometer', 'compass', 'clock'].map((name) => [name, body.getObjectByName(name)]));
    let v = 0;
    const read = ({ y = 5, a = 0, nose = 0, side = 0, hour = 10.5, rain = 0, speed = v, frames = 240, turn = 0 }) => {
      body.rotation.set(side, 0, nose);
      const step = (speed - v) / frames;
      for (let i = 0; i < frames; i++) {
        v += step;
        a += turn / 30;
        seat.update(camera, { type: 'pajero', id: 'x', v, a, x: 0, y, z: 0, steer: 0, fm: 1 }, 0, 0, 1 / 30, 1, { hour, rain });
      }
      const { x, z } = part.inclinometer.rotation;
      return { needle: part.altimeter.rotation.z, nose: -x, side: z, compass: part.compass.material.map.image.toDataURL(), clock: part.clock.material.map.image.toDataURL() };
    };
    const level = read({}), again = read({}), climb = read({ y: 105, nose: 0.2 }), left = read({ side: -0.15 }), turned = read({ a: Math.PI / 2 });
    const round = read({ a: 2 * Math.PI }), later = read({ hour: 22.75 }), wet = read({ rain: 1 });
    const push = read({ speed: 18, frames: 60 }), bend = read({ frames: 60, turn: 0.4 }), brake = read({ speed: 0, frames: 40 });
    // The panel also works without the world, as in the garage.
    seat.update(camera, { type: 'pajero', id: 'x', v: 0, a: 0, x: 0, z: 0, steer: 0, fm: 1 }, 0, 0, 1 / 30, 1);
    seat.dispose();
    return {
      uneven, rise, mouth,
      needle: climb.needle - level.needle,
      level: [level.nose, level.side], climb: [climb.nose, climb.side], left: [left.nose, left.side],
      push: push.nose, brake: brake.nose, bend: bend.side,
      compass: [level.compass === again.compass, level.compass === turned.compass, level.compass === round.compass, level.compass === wet.compass],
      clock: [level.clock === turned.clock, level.clock === later.clock],
      air: [air({ hour: 15 }, { x: 0, y: 5, z: 0 }), air({ hour: 3 }, { x: 0, y: 5, z: 0 }), air({ hour: 15 }, { x: 0, y: 200, z: -3600 }), air({ hour: 15 }, { x: 3000, y: 20, z: 1500 })],
    };
  });
  assert(pajero.uneven < 0.02, 'nothing stands on one side of the bonnet: ' + pajero.uneven);
  assert(pajero.rise[0] < 0.03 && pajero.rise[3] > pajero.rise[0] + 0.03 && pajero.rise[4] < pajero.rise[3] - 0.02, 'air intake ' + pajero.rise);
  assert(pajero.mouth < 0.02, 'open towards the front: ' + pajero.mouth);
  const about = (now, want, gap, what) => now.forEach((n, i) => assert(Math.abs(n - want[i]) < gap, what + ' ' + now));
  about([pajero.needle], [-Math.PI / 2], 0.02, 'a quarter turn every 100 m');
  about(pajero.level, [0, 0], 0.005, 'level');
  about(pajero.climb, [0.2, 0], 0.01, 'nose up');
  about(pajero.left, [0, -0.15], 0.01, 'left side down');
  assert(pajero.push > 0.1 && pajero.brake < -0.1 && pajero.bend < -0.1, 'the ball swings: ' + [pajero.push, pajero.brake, pajero.bend]);
  assert.deepEqual(pajero.compass, [true, false, true, false]);
  assert.deepEqual(pajero.clock, [true, false]);
  const [day, night, snow, desert] = pajero.air;
  assert(day > night + 8 && snow < 6 && desert > day + 5, 'outside ' + pajero.air);
  for (const type of ['beetleGreen', 'willys']) assert.deepEqual(cars[type].spray, [true, 0, true], type);
  assert(cars.pajero.eye > cars.beetleBlack.eye + 0.2);
  assert.deepEqual(errors, []);
  console.log('PASS Beetle, Jeep and Pajero', JSON.stringify(Object.fromEntries(Object.entries(cars).map(([k, c]) => [k, [c.near.faces, c.far.faces, c.moved, +c.nose.toFixed(2)]]))));
} finally {
  await browser.close();
}
