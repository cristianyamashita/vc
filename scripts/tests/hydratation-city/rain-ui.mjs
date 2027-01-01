// No rain or snow under a roof, a bridge or an awning, and rain in the open. The
// drops are painted in one strong colour here, and the pictures are counted.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
// Looking up, so that only the roof is in the picture: [x, z, floor, in the open]
const places = {
  apartment: [0, 0, 'I:1:1'], tower: [0, 0, 'I:1133:3'], house: [0, 0, 'I:0:0'], 'two storeys': [0, 0, 'I:78:0'], shop: [0, 0, 'I:2513:0'],
  'own house': [636, 766], mansion: [-544.8, -1547.8], 'beach house': [-2935, 4860], dealer: [-336, 36], bar: [142, 35], 'police station': [-531, -26],
  tunnel: [326, 3], bridge: [-267.5, -736.4], lawn: [-128, 90, 'G', true], coast: [-3620, 4870, 'G', true], mountains: [2460, -3300, 'G', true],
};
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const names = Object.keys(places), half = Math.ceil(names.length / 2);
  await Promise.all([names.slice(0, half), names.slice(half)].map(async (list) => {
    const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' }), errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const patch = (file, change) => page.route(`**/hydratation-city/${file}`, async (route) => {
      const response = await route.fetch(), code = await response.text(), next = change(code);
      assert.notEqual(next, code, file);
      await route.fulfill({ response, body: next });
    });
    await patch('app.js', (s) => s + '\nwindow.game=()=>({w,p,cam});');
    const paint = (fade) => `if(${fade}<.02)discard;gl_FragColor=vec4(1.,0.,1.,1.);return;`;
    await patch('weather.js', (s) => s.replace('gl_FragColor=vec4(.64,.79,.91,strength);', paint('strength')).replace('gl_FragColor=vec4(.89,.95,1.,fade*strength);', paint('strength*fade')));
    await page.addInitScript(() => localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'balanced', bloom: false, sound: false })));
    await page.goto(base);
    await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
    for (const name of list) {
      const [x, z, floor = 'G', outside] = places[name];
      await page.evaluate(async ([x, z, floor]) => {
        const { w, p, cam } = game(), { height } = await import('./world.js'), A = await import('./addresses.js');
        Object.assign(w, { hour: 11, hourPaused: true, weather: 'rain', soloWeather: 'rain', rain: 1, people: [] });
        const [, , level] = floor.split(':'), at = floor === 'G' ? { x, z, y: height(x, z) } : { ...A.visitPose(A.visit(floor).a, +level), y: A.floorY(+level) };
        Object.assign(p, { ...at, floor, a: 0, v: 0, vy: 0 });
        Object.assign(cam, { first: true, yaw: 0, pitch: 0.9 });
      }, [x, z, floor]);
      await page.waitForTimeout(1500);
      const image = (await page.screenshot()).toString('base64');
      const drops = await page.evaluate(async (image) => {
        const picture = await createImageBitmap(await (await fetch('data:image/png;base64,' + image)).blob()), c = new OffscreenCanvas(picture.width, picture.height).getContext('2d');
        c.drawImage(picture, 0, 0);
        const { data } = c.getImageData(0, 0, picture.width, picture.height);
        let n = 0;
        for (let i = 0; i < data.length; i += 4) n += data[i] - data[i + 1] > 90 && data[i + 2] - data[i + 1] > 90;
        return n;
      }, image);
      assert(outside ? drops > 60 : drops === 0, `${name}: ${drops}`);
    }
    assert.deepEqual(errors, []);
    await page.close();
  }));
  console.log('PASS', names.length, 'places: dry under cover, rain and snow in the open');
} finally {
  await browser.close();
}
