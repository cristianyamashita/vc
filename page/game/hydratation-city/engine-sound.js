import { isEmpty } from './fuel.js';
import { recordings } from './engine-loops.js';
import { bodyType, gearLimits, isSport, isTesla, tachometer } from './drivetrain.js';

// Relative amplitudes of the exhaust harmonics, starting at DC. They stand in
// for the recordings until those load, or when a host does not have them.
const compact = [0, 0.15, 0.42, 0.08, 1, 0.05, 0.14, 0.03, 0.18];
const boxer = [0, 0.74, 1, 0.16, 0.6, 0.44, 0.12, 0.23, 0.4, 0.17, 0.11];
const diesel = [0, 1, 0.78, 0.45, 0.6, 0.32, 0.11, 0.24, 0.08, 0.19];
const six = [0, 0.12, 0.34, 0.75, 0.12, 0.06, 1, 0.02, 0.11, 0.34, 0.03, 0.06, 0.23];
const muscle = [0, 0.9, 1, 0.48, 0.78, 0.26, 0.36, 0.47, 0.63, 0.11, 0.27, 0.06, 0.22];
const sport = [0, 0.45, 1, 0.31, 0.52, 0.19, 0.38, 0.13, 0.34, 0.08, 0.18, 0.09, 0.15, 0.08, 0.13, 0.05, 0.09];
const rotary = [0, 0.08, 0.61, 0.04, 0.89, 0.04, 0.43, 0.06, 0.8, 0.08, 0.27, 0.04, 0.45];
const exotic = [0, 0.24, 0.54, 0.13, 0.64, 0.45, 0.16, 0.08, 1, 0.08, 0.52, 0.06, 0.32, 0.05, 0.16, 0.11, 0.36];

// Pitch and output of the stand-in, then the recording, the speed that this
// engine reaches in it (rpm) and the number of gears that can be heard.
const tune = (partials, pitch, level, recording, redline, gears) => ({ partials, pitch, level, recording, redline, gears });
const beetle = tune(boxer, 0.84, 0.42, 'beetle', 4700, 4);
const engines = {
  car: tune(compact, 1, 0.44, 'compact', 6000, 5),
  taxi: tune(compact, 0.94, 0.4, 'compact', 5600, 5),
  vezel: tune(compact, 1.08, 0.47, 'compact', 6300, 6),
  suv: tune(six, 0.83, 0.56, 'six', 4400, 6),
  hilux: tune(diesel, 0.75, 0.68, 'diesel', 2700, 6),
  boxTruck: tune(diesel, 0.61, 0.72, 'truck', 2400, 6),
  flatbed: tune(diesel, 0.57, 0.75, 'truck', 2250, 6),
  bus: tune(diesel, 0.53, 0.69, 'truck', 2150, 5),
  moto: tune(sport, 1.5, 0.72, 'moto', 8200, 6),
  sport: tune(sport, 1, 0.94, 'sport', 7300, 6),
  lancer: tune(sport, 1.06, 0.96, 'sport', 7000, 5),
  supra: tune(six, 0.98, 1, 'turbo', 7100, 6),
  gtr: tune(six, 1.08, 1.07, 'turbo', 7700, 6),
  rx7: tune(rotary, 1.22, 0.94, 'turbo', 8600, 5),
  lamborghini: tune(exotic, 1.25, 1.18, 'lambo', 7600, 7),
  ferrari: tune(exotic, 1.09, 1.14, 'ferrari', 7000, 7),
  fordGT: tune(six, 1.16, 1.12, 'ferrari', 5900, 7),
  mustang: tune(muscle, 0.82, 1.12, 'v8', 5000, 6),
  bentayga: tune(muscle, 0.86, 0.86, 'v8', 4700, 8),
  cayenne: tune(muscle, 0.95, 0.89, 'v8', 5100, 8),
  pajero: tune(six, 0.8, 0.58, 'six', 4200, 4),
  boss429: tune(muscle, 0.73, 1.1, 'v8', 4500, 4),
  singer: tune(boxer, 1.15, 0.98, 'sport', 7700, 6),
  atlantic: tune(muscle, 0.88, 0.81, 'v8', 4100, 4),
  bmw507: tune(muscle, 0.92, 0.77, 'v8', 4300, 4),
  zagato: tune(six, 1.04, 0.88, 'six', 4900, 4),
  dawn: tune(six, 0.77, 0.56, 'six', 3800, 8),
  eType: tune(six, 0.96, 0.85, 'six', 4700, 4),
  deluxe: tune(muscle, 0.68, 0.62, 'v8', 3700, 3),
  willys: tune(compact, 0.76, 0.52, 'compact', 4300, 3),
  opala: tune(six, 0.86, 0.8, 'six', 4300, 4),
  maverick: tune(muscle, 0.78, 0.96, 'v8', 4600, 4),
  beetleBlack: beetle,
  beetleGreen: beetle,
};
const roofless = ['bmw507', 'dawn', 'willys', 'moto'];
// Ambulances have no type of their own.
export const engineOf = (c) => engines[bodyType(c)] ?? (c.source ? engines.hilux : engines.car);
const hasEngine = (c) => c.type !== 'bike' && !isTesla(c);

const range = 85;
const voices = 6;
const clamp = (x, low, high) => Math.min(high, Math.max(low, x));
const ease = (dt, time) => 1 - Math.exp(-dt / time);

// The simulation has one ratio for the city and one for the road. Pick ordinary
// gears from the road speed for the ear and the rev counter alone.
export function gearbox(car) {
  const { recording, redline, gears } = engineOf(car);
  const idle = recordings[recording].loops[0][2] / redline;
  const quick = isSport(car.type);
  let gear = 1, rev = idle, mood = 0, held = 0, shifting = 0, settled = false;
  const top = () => (gearLimits(car)?.fast ?? 120) * 1.05;
  // The first gear runs out at just over a fifth of the top speed.
  const reach = (g) => top() * 0.22 ** ((gears - g) / (gears - 1));
  return (c, load, dt) => {
    car = c;
    const speed = Math.abs(c.v) * 3.6, limits = gearLimits(c);
    // Holding the pedal down at the limiter is cruising, not accelerating.
    if (limits && speed > 0.96 * (c.fast ? limits.fast : limits.slow)) load = Math.min(load, 0.4);
    // Drivers keep the gear for a moment after they lift.
    mood += (load - mood) * ease(dt, load > mood ? 0.25 : 1.6);
    held += dt;
    shifting = Math.max(0, shifting - dt);
    const reverse = c.v < -0.05;
    if (reverse) gear = 1;
    else
      for (let i = settled ? 1 : gears; i && (!settled || held > (quick ? 0.35 : 0.55)); i--) {
        const now = speed / reach(gear);
        const next = now > 0.47 + 0.48 * mood && gear < gears ? 1 : now < 0.23 + 0.3 * mood && gear > 1 ? -1 : 0;
        if (!next) break;
        gear += next;
        if (settled) shifting = quick ? 0.12 : 0.26;
        held = 0;
      }
    // The clutch or converter slips while pulling away.
    const slip = gear === 1 ? 0.26 * load : 0;
    let wanted = Math.min(1, Math.max(idle + slip, speed / (reverse ? top() * 0.24 : reach(gear))));
    const free = c.rev || c.wheelspin || 0;
    wanted += (1 - wanted) * free;
    rev = settled ? rev + (wanted - rev) * ease(dt, free ? 0.1 : 0.05) : wanted;
    settled = true;
    return { rev, load: Math.max(load, free), gear, shifting: shifting > 0 };
  };
}

// How fast a value changes, for values that the simulation moves in steps while
// the screen draws several frames in between.
function rate(value, time, limit) {
  let last = value, waited = 0, speed = 0;
  return (now, dt) => {
    waited += dt;
    if (now === last && waited < 0.12) return speed;
    const step = waited > 0 ? (now - last) / waited : 0;
    // A vehicle that was moved elsewhere at once did not drive there.
    speed += ((Math.abs(step) < limit ? step : 0) - speed) * ease(waited, time);
    last = now;
    waited = 0;
    return speed;
  };
}

// Recordings load when a vehicle that needs them comes near.
const files = new Map();
export function loadEngine(ctx, name) {
  let file = files.get(name);
  if (!file || file.ctx !== ctx || (file.failed && file.tries < 4 && Date.now() > file.failed)) {
    file = { ctx, buffer: null, tries: (file?.ctx === ctx && file.tries) || 0 };
    file.tries++;
    file.ready = fetch(new URL(`audio/${name}.mp3`, import.meta.url))
      .then(async (r) => {
        if (r.ok) return r.arrayBuffer();
        await r.body?.cancel();
        throw Error(r.status);
      })
      .then((data) => ctx.decodeAudioData(data))
      .then((buffer) => (file.buffer = buffer))
      .catch(() => (file.failed = Date.now() + 5000 * file.tries ** 2));
    files.set(name, file);
  }
  return file;
}

// All loops of an engine play together, at the rate that brings each to the
// current speed. Only the two nearest are heard, so the timbre follows the revs.
function recordedEngine(ctx, name, out) {
  const { level, loops } = recordings[name];
  const tone = ctx.createBiquadFilter(), gain = ctx.createGain(), begin = ctx.currentTime;
  gain.gain.value = 0;
  tone.connect(gain).connect(out);
  const layers = loops.map(([start, length, rpm]) => {
    const source = ctx.createBufferSource(), share = ctx.createGain();
    source.buffer = files.get(name).buffer;
    source.loop = true;
    source.loopStart = start;
    source.loopEnd = start + length;
    share.gain.value = 0;
    source.connect(share).connect(tone);
    source.start(begin, start);
    return { source, share, rpm };
  });
  let fresh = true;
  return {
    set(rpm, shift, volume, cutoff, t) {
      let i = layers.findLastIndex((layer) => layer.rpm <= rpm);
      i = clamp(i, 0, layers.length - 2);
      const mix = clamp(Math.log(rpm / layers[i].rpm) / Math.log(layers[i + 1].rpm / layers[i].rpm), 0, 1);
      layers.forEach(({ source, share, rpm: own }, k) => {
        const part = k === i ? (1 - mix) ** 0.7 : k === i + 1 ? mix ** 0.7 : 0;
        const rate = (rpm / own) * shift;
        if (fresh) source.playbackRate.value = rate;
        if (fresh) share.gain.value = part;
        source.playbackRate.setTargetAtTime(rate, t, 0.018);
        share.gain.setTargetAtTime(part, t, 0.025);
      });
      if (fresh) tone.frequency.value = cutoff;
      tone.frequency.setTargetAtTime(cutoff, t, 0.05);
      gain.gain.setTargetAtTime(volume / level, t, 0.03);
      fresh = false;
    },
    stop(t) {
      gain.gain.setTargetAtTime(0, t, 0.05);
      for (const { source } of layers) source.stop(t + 0.4);
      layers[0].source.onended = () => gain.disconnect();
    },
  };
}

// Louder with the throttle and with the revs. Compact cars stay quiet.
const loudness = (engine, rev, load) => 0.34 * engine.level ** 0.85 * (0.36 + 0.64 * load) * (0.45 + 0.55 * rev);
const brightness = (rev, load) => 700 + 1500 * rev + 5200 * load * (0.4 + 0.6 * rev);

export function engineSound(ctx, out, noise) {
  const traffic = new Map();
  let own, searched = -1, near = [], audible = false;
  const recording = (name, output) =>
    audible && loadEngine(ctx, name).buffer ? recordedEngine(ctx, name, output) : null;
  // Guess the throttle from the acceleration.
  const throttle = (v, pull) => (v < 0.2 && pull < 0.2 ? 0 : clamp(0.25 + 0.16 * pull, 0, 1));

  function drive(c, inside, t, dt) {
    if (own && (own.id !== c?.id || own.engine !== engineOf(c) || !c || !hasEngine(c))) {
      own.sound?.stop(t);
      own = null;
      tachometer.id = null;
    }
    if (!c || !hasEngine(c)) return null;
    const engine = engineOf(c);
    const v = Math.abs(c.v);
    own ??= { id: c.id, engine, gears: gearbox(c), pull: rate(v, 0.25, 60) };
    const guess = throttle(v, own.pull(v, dt));
    const { rev, load, shifting, gear } = own.gears(c, c.throttle == null ? guess : Math.abs(c.throttle), dt);
    if (c.id) Object.assign(tachometer, { id: c.id, rev });
    own.sound ??= recording(engine.recording, out);
    // Bouncing off the limiter while held at the redline.
    const cut = (c.rev || c.wheelspin || 0) > 0.95 ? (1 + Math.sin(74 * t + 0.45 * Math.sin(21 * t))) / 2 : 0;
    const closed = inside && !roofless.includes(bodyType(c));
    let volume = loudness(engine, rev, load) * (shifting ? 0.35 : 1) * (1 - 0.6 * cut) * (c.mods?.turbo ? 1.08 : 1);
    if (closed) volume *= 0.72;
    // The engine dies with the last drop.
    if (isEmpty(c)) volume = 0;
    const bright = brightness(rev, load);
    own.sound?.set(rev * engine.redline * (1 - 0.03 * cut), 1, volume, closed ? 300 + 0.05 * bright : bright, t);
    return { rev, load, gear, cut, engine, recorded: !!own.sound };
  }

  function passBy(w, mine, ears, t, dt) {
    if (t - searched > 0.2 || t < searched) {
      searched = t;
      near = [];
      for (const c of [...w.cars, ...(w.ambulances || []), ...(w.crews || [])]) {
        if (c === mine || c.type === 'bike' || c.wreck || c.sinking) continue;
        if (!c.ai && !c.driver && c.source == null && !c.police && Math.abs(c.v || 0) < 0.5) continue;
        const d = Math.hypot(c.x - ears.x, c.z - ears.z, (c.y || 0) - (ears.y || 0));
        // Keep a voice on its car until another is clearly nearer.
        if (d < range) near.push([traffic.has(c.id) ? d * 0.8 : d, c]);
      }
      near = near.sort((a, b) => a[0] - b[0]).slice(0, voices).map(([, c]) => c.id);
    }
    const seen = new Map();
    for (const c of w.cars) if (near.includes(c.id)) seen.set(c.id, c);
    for (const c of [...(w.ambulances || []), ...(w.crews || [])]) if (near.includes(c.id)) seen.set(c.id, c);
    for (const [id, car] of traffic)
      if (!seen.has(id) || seen.get(id) === mine || car.body !== bodyType(seen.get(id))) {
        car.stop(t);
        traffic.delete(id);
      }
    for (const [id, c] of seen) {
      if (c === mine) continue;
      let car = traffic.get(id);
      const x = c.x - ears.x, z = c.z - ears.z;
      const d = Math.hypot(x, z, (c.y || 0) - (ears.y || 0));
      if (!car) traffic.set(id, (car = vehicle(c, d)));
      car.update(c, x, z, d, ears, t, dt);
    }
  }

  function vehicle(c, distance) {
    const side = ctx.createStereoPanner(), road = ctx.createBiquadFilter(), rolling = ctx.createGain();
    side.connect(out);
    // Tyres on the asphalt. For an electric car this is all there is.
    road.type = 'bandpass';
    road.frequency.value = 850;
    road.Q.value = 0.6;
    rolling.gain.value = 0;
    noise.connect(road).connect(rolling).connect(side);
    const engine = hasEngine(c) ? engineOf(c) : null;
    const gears = engine && gearbox(c);
    const receding = rate(distance, 0.08, 150), pull = rate(Math.abs(c.v || 0), 0.25, 60);
    const along = rate(c.x, 0.3, 60), across = rate(c.z, 0.3, 60);
    let sound;
    return {
      body: bodyType(c),
      update(c, x, z, d, ears, t, dt) {
        // Pitch rises as the distance closes and drops as the car goes past.
        const shift = 343 / (343 + receding(d, dt));
        const near = (7 / Math.max(7, d)) ** 1.1 * clamp((range - d) / 25, 0, 1) * (ears.indoors ? 0.3 : ears.cabin ? 0.55 : 1);
        const air = ears.indoors ? 380 : ears.cabin ? 900 : 14000 / (1 + d / 14);
        const right = (z * Math.cos(ears.a) - x * Math.sin(ears.a)) / Math.max(4, d);
        side.pan.setTargetAtTime(clamp(right, -1, 1) * 0.85, t, 0.03);
        // Ambulances follow a path and only have a position.
        const v = Math.abs(c.v ?? Math.hypot(along(c.x, dt), across(c.z, dt)));
        rolling.gain.setTargetAtTime(near * 0.3 * Math.min(1.6, v / 20) ** 1.4, t, 0.05);
        road.frequency.setTargetAtTime(Math.min(air, 600 + 16 * v), t, 0.05);
        if (!engine) return;
        const { rev, load, shifting } = gears(c.v == null ? { ...c, v } : c, throttle(v, pull(v, dt)), dt);
        sound ??= recording(engine.recording, side);
        const volume = near * loudness(engine, rev, load) * (shifting ? 0.45 : 1);
        sound?.set(rev * engine.redline, shift, volume, Math.min(air, brightness(rev, load)), t);
      },
      stop(t) {
        sound?.stop(t);
        rolling.gain.setTargetAtTime(0, t, 0.05);
        setTimeout(() => {
          noise.disconnect(road);
          side.disconnect();
        }, 500);
      },
    };
  }

  // While the sound is off nothing is downloaded, but the needle keeps moving.
  return (c, w, ears, t, dt, on) => {
    audible = on;
    const state = drive(c, ears.cabin, t, dt);
    passBy(w, c, ears, t, dt);
    return state;
  };
}
