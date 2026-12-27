// Times real pictures of the city to find the level that this computer can
// hold. Automatic follows the result, see `autoLevel()` in quality.js.
// There is no Three.js in here, so the tests can run the choice alone.
import { pose } from './core.js';

// Raise it when the city becomes heavier: everybody is tested again.
export const version = 1;
// The game also simulates, plays sound and draws the map. Measured in the same
// street, its frames take about this much longer than the pictures alone.
const overhead = 1.8;
// Milliseconds after which one picture tells enough about a level.
const hopeless = 150;
// Frames per second that a level must reach in the busy streets. Other places
// can cost half as much again, and Automatic lowers the resolution there.
const least = { ultra: 75, high: 50, balanced: 32 };
// The end of the bridge, facing Central: water, towers, trees and traffic. The
// surroundings of the player would not do, because a quiet place takes half the
// time of this one. It is far enough from the dealership not to use up the cars
// that `prepare()` in view.js keeps ready there.
const place = { x: -60, z: -14, a: Math.PI };

export const fpsOf = (ms) => Math.round(1000 / (ms * overhead));
const holds = (times, level) => !!times[level] && fpsOf(times[level]) >= least[level];

// `times` has the milliseconds of one picture for each level that was timed.
export function recommend(times) {
  if (holds(times, 'high')) return holds(times, 'ultra') ? 'ultra' : 'high';
  return holds(times, 'balanced') ? 'balanced' : 'low';
}
// The opening screen only times what can still change the answer.
export function nextLevel(times) {
  if (!times.high) return 'high';
  // Balanced saves about a third. Far below its limit it is not worth the wait.
  if (!holds(times, 'high')) return times.balanced || fpsOf(times.high) < least.balanced / 3 ? null : 'balanced';
  return times.ultra || fpsOf(times.high) < least.ultra ? null : 'ultra';
}
// Another computer, a much larger or smaller window, or a heavier city.
// A detail that the browser did not tell is not compared.
export function outdated(tested, { gpu, pixels }) {
  if (tested?.version !== version || !tested.level) return true;
  if (tested.gpu && gpu && tested.gpu !== gpu) return true;
  if (tested.pixels && Math.abs(Math.log2(pixels / tested.pixels)) > 0.7) return true;
  // The first start is busy with other things. A low result is checked once more.
  return !!tested.again;
}

export function createGauge(gpu, draw, settings) {
  const gl = gpu.getContext(), pixel = new Uint8Array(4), canvas = gpu.domElement;
  function here() {
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      gpu: gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '',
      pixels: Math.round(canvas.clientWidth * canvas.clientHeight * devicePixelRatio ** 2),
    };
  }
  const view = () => ({ yaw: 0, pitch: 0, fps: 0, first: false, cinema: false, parking: null, fraction: 1 });
  // Reading one pixel back waits for the graphics card.
  const settle = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  // Milliseconds per picture, of `count` in a row that are `step` seconds apart.
  let clock = 0;
  function shoot(count, step, w, p, cam) {
    const from = performance.now();
    for (let i = 0; i < count; i++) {
      p.x += Math.cos(p.a) * p.v * step;
      draw(w, p, cam, (clock += step), step, null);
    }
    settle();
    return (performance.now() - from) / count;
  }
  function time(level, world, look) {
    // The same light for everybody, and a visitor who is not in the city.
    const w = { ...world, hour: 12, rain: 0 };
    const p = {
      ...pose(place.x, place.z, place.a), v: 3, id: 'gauge', lot: -1, name: '',
      hair: look.hair, clothes: look.clothes, cash: 0, owned: [], receipts: {}, wanted: 0,
    };
    const cam = view();
    settings.trial = level;
    clock = Math.max(clock, performance.now() / 1000);
    try {
      // The first ones build the street and compile its materials.
      let each = Infinity;
      for (let i = 0; i < 4 && (i < 2 || each < hopeless); i++) each = Math.min(each, shoot(1, 1 / 60, w, p, cam));
      if (each > hopeless) return each;
      // The reflections take a new picture of the city every tenth of a second,
      // which costs more than the rest of a frame. Every round has two of them.
      const step = Math.max(1 / 60, each / 1000), count = Math.ceil(0.21 / step);
      // Whatever else the computer is doing only adds time, so the best round counts.
      let best = Infinity;
      for (let i = 0; i < 3; i++) best = Math.min(best, shoot(count, step, w, p, cam));
      return best;
    } finally {
      settings.trial = null;
    }
  }
  return {
    outdated: (tested) => outdated(tested, here()),
    // `all` times every level, for somebody who asked. `rest` lets the page breathe
    // between two of them. Gives null if the page was hidden, which slows it down.
    async run(w, p, { all, before, rest }) {
      const times = {}, queue = ['high', 'balanced', 'low', 'ultra'];
      // Without a graphics card one picture takes seconds. What is already on the
      // screen tells that at once, and the opening does not wait for the street.
      if (!all) {
        settle();
        clock = performance.now() / 1000;
        const each = shoot(1, 1 / 60, w, { ...p, v: 0 }, view());
        if (each > 4 * hopeless) times.high = each;
      }
      for (let level; (level = all ? queue.shift() : nextLevel(times)); ) {
        await rest();
        if (document.hidden) return null;
        times[level] = time(level, w, p);
      }
      const level = recommend(times), fps = {};
      for (const key in times) fps[key] = fpsOf(times[key]);
      const again = !all && !before?.again && ['low', 'balanced'].includes(level);
      return { version, level, fps, ...here(), ...(again && { again }) };
    },
  };
}
