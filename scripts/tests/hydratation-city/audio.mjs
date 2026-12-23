import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({ serviceWorkers: 'block' });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/audio.js');
  const levels = await page.evaluate(async () => {
    const { sound } = await import('./audio.js');
    // Render the real oscillators without playing audio. Zero the white
    // noise source in this page so wind cannot mask a motor in an EV.
    Math.random = () => 0.5;
    let context;
    window.AudioContext = class extends OfflineAudioContext {
      constructor() {
        super(1, 24000, 48000);
        context = this;
      }
    };
    async function measure(type, v, rev) {
      const play = sound();
      window.dispatchEvent(new KeyboardEvent('keydown'));
      const car = { type, v, rev, throttle: v ? 1 : 0 };
      play({ v }, car, { cars: [car], rain: 0, tick: 0 }, true);
      const buffer = await context.startRendering();
      const samples = buffer.getChannelData(0).subarray(12000);
      return Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length);
    }
    const result = {};
    for (const type of ['car', 'mustang', 'lamborghini', 'model3', 'tesla', 'modely', 'cybertruck'])
      result[type] = [await measure(type, 0, 1), await measure(type, 16, 0)];
    return result;
  });
  for (const type of ['model3', 'tesla', 'modely', 'cybertruck'])
    assert.deepEqual(levels[type], [0, 0], type);
  for (const type of ['mustang', 'lamborghini']) {
    for (const i of [0, 1]) assert(levels[type][i] > levels.car[i] && levels.car[i] > 0, type);
  }
  console.log('PASS motor levels while revving and driving, silent Tesla motors');

  // Recorded engines, moved frame by frame in an offline context.
  const heard = await browser.newPage({ serviceWorkers: 'block' });
  await heard.goto(page.url());
  const scenes = await heard.evaluate(async () => {
    const { sound } = await import('./audio.js');
    const { engineOf, loadEngine } = await import('./engine-sound.js');
    const { recordings } = await import('./engine-loops.js');
    const { tachometer } = await import('./drivetrain.js');
    const hz = 48000;
    let ctx, seconds;
    window.AudioContext = class extends OfflineAudioContext {
      constructor() {
        super(2, hz * seconds, hz);
        ctx = this;
      }
    };
    const rms = (x) => Math.sqrt(x.reduce((sum, v) => sum + v * v, 0) / x.length);
    // Strongest tone between two frequencies.
    const tone = (x, low, high) => {
      let best = [0, 0];
      for (let f = low; f <= high; f += 0.5) {
        let re = 0, im = 0;
        for (let i = 0; i < x.length; i += 8) {
          const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / x.length), a = (2 * Math.PI * f * i) / hz;
          re += w * x[i] * Math.cos(a);
          im += w * x[i] * Math.sin(a);
        }
        const power = Math.hypot(re, im);
        if (power > best[1]) best = [f, power];
      }
      return best[0];
    };
    // Loudness without the low end, which small speakers do not play.
    const treble = (x) => rms(x.map((v, i) => (i ? v - x[i - 1] : 0)));
    async function render(length, recording, frame, fps = 60) {
      seconds = length;
      const play = sound();
      window.dispatchEvent(new KeyboardEvent('keydown'));
      const file = recording && (await loadEngine(ctx, recording).ready);
      const revs = [];
      const tick = (t) => {
        const [car, cars, ears] = frame(t);
        play({ v: car?.v ?? 0, x: 0, z: 0, a: 0 }, car, { cars, rain: 0, tick: Math.round(t * 30) }, true, { a: 0, ...ears });
        if (car) revs.push(tachometer.rev);
      };
      tick(0);
      for (let t = 1 / fps; t < length; t += 1 / fps)
        ctx.suspend(t).then(() => {
          tick(ctx.currentTime);
          ctx.resume();
        });
      const buffer = await ctx.startRendering();
      return { left: buffer.getChannelData(0), right: buffer.getChannelData(1), revs, file };
    }
    const wheel = (type, v, throttle, cabin) => {
      const car = { id: 'mine', type, sedan: type === 'car', v, throttle, fast: true, x: 0, z: 0 };
      return () => [car, [car], { cabin }];
    };
    const steady = async (...args) => {
      const { left } = await render(1.5, engineOf({ type: args[0] }).recording, wheel(...args));
      const x = left.slice(hz / 2);
      return { rms: rms(x), treble: treble(x), clipped: x.some((v) => Math.abs(v) > 0.95) };
    };
    const result = { names: Object.keys(recordings), files: {}, levels: {} };
    for (const [name, { loops }] of Object.entries(recordings)) {
      const { file } = await render(0.1, name, () => [null, []]);
      const [start, length] = loops.at(-1);
      result.files[name] = [file?.duration, start + length, loops.every(([, , rpm], i) => !i || rpm > loops[i - 1][2])];
    }
    for (const type of ['car', 'mustang', 'ferrari', 'boxTruck', 'moto'])
      result.levels[type] = [await steady(type, 0, 0), await steady(type, 30, 1)];
    result.cabin = [await steady('ferrari', 50, 1), await steady('ferrari', 50, 1, true)];

    // Full throttle from a standstill.
    const car = { id: 'pull', type: 'mustang', v: 0, throttle: 1, fast: true, x: 0, z: 0 };
    result.revs = (
      await render(6, 'v8', (t) => {
        car.v = 11 * t;
        return [car, [car]];
      })
    ).revs;

    // A motorcycle goes past a listener who looks along +X, from left to right.
    // The simulation moves it 30 times a second, whatever the screen does.
    const pass = async (type, recording, fps) => {
      const other = { id: 'other', type, v: 16, ai: true, x: 5, z: 0 };
      const { left, right } = await render(6, recording, (t) => {
        other.z = 16 * (Math.floor(t * 30 + 0.01) / 30 - 3);
        return [null, [other]];
      }, fps);
      const part = (x, a, b) => x.slice(a * hz, b * hz);
      return {
        before: [rms(part(left, 1.5, 2.5)), rms(part(right, 1.5, 2.5))],
        after: [rms(part(left, 3.5, 4.5)), rms(part(right, 3.5, 4.5))],
        middle: rms(part(left, 2.7, 3.3)),
        far: rms(part(left, 0.2, 0.7)),
        tones: [tone(part(left, 1, 2), 90, 170), tone(part(right, 4, 5), 90, 170)],
      };
    };
    result.moto = await pass('moto', 'moto');
    result.fast = await pass('moto', 'moto', 120);
    result.tesla = await pass('model3');
    result.parked = rms(
      (await render(1, 'v8', () => [null, [{ id: 'still', type: 'mustang', v: 0, x: 4, z: 0 }]])).left.slice(hz / 2),
    );
    result.street = rms((await render(1, null, () => [null, []])).left.slice(hz / 2));
    // Both ambulances and unknown types get an engine.
    result.other = [{ source: 'c1' }, { type: 'unknown' }].map((c) => engineOf(c).recording);
    return result;
  });
  for (const name of scenes.names) {
    const [duration, end, rising] = scenes.files[name];
    // The spare sound at both ends hides the delay that MP3 decoders add.
    assert(duration > end + 0.04 && rising, `${name}.mp3 ${duration} ${end}`);
  }
  for (const [type, [idle, full]] of Object.entries(scenes.levels)) {
    assert(full.rms > idle.rms * 2 && idle.rms > 0.006 && !full.clipped, `${type} ${idle.rms} ${full.rms}`);
    if (type !== 'car') assert(full.rms > scenes.levels.car[1].rms * 0.75, type);
  }
  assert(scenes.levels.mustang[1].rms > scenes.levels.car[1].rms * 1.5);
  assert(scenes.cabin[1].treble < scenes.cabin[0].treble * 0.35, 'muffled in the cabin');
  const drops = scenes.revs.filter((rev, i) => i > 1 && rev < scenes.revs[i - 1] - 0.01 && scenes.revs[i - 1] >= scenes.revs[i - 2]);
  assert(drops.length >= 3 && Math.max(...scenes.revs) > 0.9, `gear changes ${drops}`);
  for (const [name, { before, after, middle, far }] of [['moto', scenes.moto], ['tesla', scenes.tesla]]) {
    assert(before[0] > before[1] * 1.3 && after[1] > after[0] * 1.3, `${name} side ${before} ${after}`);
    assert(middle > far * 2 && middle > scenes.street * 2.5, `${name} distance ${middle} ${far}`);
  }
  for (const [coming, going] of [scenes.moto.tones, scenes.fast.tones])
    assert(coming / going > 1.06 && coming / going < 1.13, `pitch ${coming} ${going}`);
  assert(Math.abs(scenes.parked / scenes.street - 1) < 0.15, 'parked cars are off');
  assert.deepEqual(scenes.other, ['diesel', 'compact']);
  console.log('PASS recordings, gear changes, cabin, side, distance and pitch of passing vehicles');

  // A host without the recordings keeps the synthesised engine.
  const bare = await browser.newPage({ serviceWorkers: 'block' });
  const errors = [];
  bare.on('pageerror', (e) => errors.push(e.message));
  await bare.route('**/audio/*.mp3', (route) => route.fulfill({ status: 404, body: '' }));
  await bare.goto(page.url());
  const fallback = await bare.evaluate(async () => {
    const { sound } = await import('./audio.js');
    const { loadEngine } = await import('./engine-sound.js');
    let ctx;
    window.AudioContext = class extends OfflineAudioContext {
      constructor() {
        super(1, 24000, 48000);
        ctx = this;
      }
    };
    const play = sound();
    window.dispatchEvent(new KeyboardEvent('keydown'));
    await loadEngine(ctx, 'v8').ready;
    const car = { id: 'mine', type: 'mustang', v: 16, throttle: 1 };
    play({ v: 16 }, car, { cars: [car, { ...car, id: 'other', ai: true, x: 3, z: 3 }], rain: 0, tick: 0 }, true);
    const x = (await ctx.startRendering()).getChannelData(0).subarray(12000);
    return Math.sqrt(x.reduce((sum, v) => sum + v * v, 0) / x.length);
  });
  assert(fallback > 0.03 && !errors.length, `fallback ${fallback} ${errors}`);
  console.log('PASS synthesised engine without the recordings');
} finally {
  await browser.close();
}
