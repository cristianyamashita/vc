import { carried } from './pier.js';
import { aboard } from './aviation.js';
import { engineSound } from './engine-sound.js';
import { citySounds } from './city-sounds.js';
import { ready } from './sound-bank.js';
import { equipment } from './skating.js';
import { airborne } from './footing.js';
import { chasing } from './dispatch.js';

// Engines, footsteps, tyres and filtered wind. Only unlock on input. Recordings
// from city-sounds.js take the place of the synthesized effects once they are there.
export function sound() {
  const waves = new Map();
  let ctx,
    master,
    motor,
    engine,
    exhaust,
    activePartials,
    roar,
    noise,
    wind,
    tyre,
    skid,
    siren,
    sirenLevel,
    lastImpact,
    lastShot,
    volley = 0,
    engines,
    city,
    page,
    before = 0,
    last = 0,
    flying = false,
    falling = 0;
  function unlock() {
    if (ctx) return;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    motor = ctx.createOscillator();
    motor.type = 'triangle';
    motor.frequency.value = 30;
    engine = ctx.createGain();
    engine.gain.value = 0;
    motor.connect(engine).connect(master);
    motor.start();
    // One exhaust cycle per two crank revolutions. Uneven pulses add a
    // low growl and upper harmonics underneath the regular engine note.
    exhaust = ctx.createOscillator();
    exhaust.frequency.value = 8;
    roar = ctx.createGain();
    roar.gain.value = 0;
    exhaust.connect(roar).connect(master);
    exhaust.start();
    siren = ctx.createOscillator();
    siren.type = 'triangle';
    sirenLevel = ctx.createGain();
    sirenLevel.gain.value = 0;
    siren.connect(sirenLevel).connect(master);
    siren.start();
    noise = ctx.createBufferSource();
    let buff = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    let a = buff.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    noise.buffer = buff;
    noise.loop = true;
    wind = ctx.createGain();
    wind.gain.value = 0;
    let filter = ctx.createBiquadFilter();
    filter.frequency.value = 740;
    noise.connect(filter).connect(wind).connect(master);
    // Modulate the low-frequency noise with the exhaust pulses.
    const rumble = ctx.createGain();
    rumble.gain.value = 0.6;
    exhaust.connect(rumble.gain);
    filter.connect(rumble).connect(roar);
    skid = ctx.createGain();
    skid.gain.value = 0;
    tyre = ctx.createBiquadFilter();
    tyre.type = 'bandpass';
    tyre.frequency.value = 1480;
    tyre.Q.value = 5;
    noise.connect(tyre).connect(skid).connect(master);
    noise.start();
    engines = engineSound(ctx, master, noise);
    city = citySounds(ctx, master);
    // The camera and the barber sound over a paused city.
    const over = ctx.createGain();
    over.gain.value = 0.31;
    over.connect(ctx.destination);
    page = citySounds(ctx, over);
  }
  // Soles or wheels leaving the ground and touching it again.
  function thump(force, wheels) {
    const t = ctx.currentTime, low = ctx.createOscillator(), body = ctx.createGain();
    low.frequency.setValueAtTime(wheels ? 150 : 105, t);
    low.frequency.exponentialRampToValueAtTime(48, t + 0.09);
    body.gain.setValueAtTime(0.42 * force, t);
    body.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    low.connect(body).connect(master);
    low.start(t);
    low.stop(t + 0.14);
    const scuff = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), level = ctx.createGain();
    scuff.buffer = noise.buffer;
    filter.type = 'bandpass';
    filter.frequency.value = wheels ? 1700 : 620;
    level.gain.setValueAtTime((wheels ? 0.6 : 0.3) * force, t);
    level.gain.exponentialRampToValueAtTime(0.001, t + (wheels ? 0.1 : 0.07));
    scuff.connect(filter).connect(level).connect(master);
    scuff.start(t, Math.random());
    scuff.stop(t + 0.12);
  }
  addEventListener('pointerdown', unlock, { once: true });
  addEventListener('keydown', unlock, { once: true });
  document.addEventListener('visibilitychange', () => {
    if (ctx) document.hidden ? ctx.suspend() : ctx.resume();
  });
  // ears: heading of the camera, whether it is inside the vehicle or a building.
  const play = (p, c, w, on, ears = {}) => {
    if (!ctx) return;
    let t = ctx.currentTime,
      v = Math.abs(p.v);
    master.gain.setTargetAtTime(on ? 0.31 : 0, t, 0.04);
    const listener = p.drone || p, here = { x: listener.x, y: listener.y, z: listener.z, a: ears.a ?? p.a ?? 0 };
    const real = city.frame(w, p, c, { ...ears, ...here }, t, on, ears.music);
    let distance = 180;
    for (const unit of w.cars)
      if (chasing(unit) && !unit.down && !unit.out) distance = Math.min(distance, Math.hypot(unit.x - p.x, unit.z - p.z));
    for (const unit of w.ambulances || [])
      distance = Math.min(distance, Math.hypot(unit.x - p.x, unit.z - p.z));
    if (c?.service != null) distance = 80;
    siren.frequency.setTargetAtTime(805 + 285 * Math.sin(w.tick * 0.16), t, 0.048);
    const wail = (1 - distance / 180) ** 2, recorded = on && city.loop('siren', 1.5 * wail, t, { ease: 0.12 });
    sirenLevel.gain.setTargetAtTime(recorded ? 0 : 0.18 * wail, t, 0.12);
    const shot = w.shots?.findLast(
      (s) => w.tick - s.tick < 5 && Math.hypot(p.x - s.origin.x, p.z - s.origin.z) < 130,
    );
    if (shot && lastShot !== shot.by + ':' + shot.tick) {
      lastShot = shot.by + ':' + shot.tick;
      const boom = shot.weapon === 'launcher' || shot.destroyed;
      const away = Math.hypot(p.x - shot.origin.x, p.z - shot.origin.z);
      // Automatic fire takes turns between three recordings, so that it does not become a note.
      const turn = shot.weapon === 'machineGun' ? ['', 2, 3][(volley = (volley + 1 + (Math.random() < 0.3)) % 3)] : '';
      const name = boom ? 'explosion' : (shot.weapon || 'pistol') + turn;
      const heard = on && city.hit('guns', name, { level: 2.3 / (1 + away / 22), at: away > 2 && shot.origin, ears: here, rate: 0.96 + Math.random() * 0.08 });
      const burst = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        level = ctx.createGain();
      burst.buffer = noise.buffer;
      filter.frequency.setValueAtTime(boom ? 900 : 3200, t);
      filter.frequency.exponentialRampToValueAtTime(boom ? 75 : 220, t + 0.12);
      const duration = boom ? 0.7 : shot.weapon === 'machineGun' ? 0.11 : 0.26;
      level.gain.setValueAtTime(heard ? 0.0001 : 1.25 / (1 + away / 16), t);
      level.gain.exponentialRampToValueAtTime(0.001, t + duration);
      burst.connect(filter).connect(level).connect(master);
      burst.start(t);
      burst.stop(t + duration);
      // A target of a shooting club answers when the bullet arrives.
      if (shot.points !== undefined) {
        const far = Math.hypot(shot.end.x - p.x, shot.end.z - p.z), when = t + 0.06 + far / 343;
        for (const [pitch, share, fade] of shot.plate ? [[1870, 0.3, 0.55], [2790, 0.2, 0.4], [4610, 0.1, 0.22]] : [[620, 0.12, 0.04]]) {
          const ring = ctx.createOscillator(), gain = ctx.createGain();
          ring.type = shot.plate ? 'sine' : 'triangle';
          ring.frequency.setValueAtTime(pitch, when);
          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.setValueAtTime(share / (1 + far / 60), when);
          gain.gain.exponentialRampToValueAtTime(0.0001, when + fade);
          ring.connect(gain).connect(master);
          ring.start(when);
          ring.stop(when + fade);
        }
      }
    }
    const hit = c?.impact;
    if (hit && w.tick - hit.tick < 5 && lastImpact !== c.id + ':' + hit.tick) {
      lastImpact = c.id + ':' + hit.tick;
      const force = Math.min(1, hit.speed / 22);
      const thud = ctx.createOscillator(),
        gain = ctx.createGain();
      thud.frequency.setValueAtTime(128, t);
      thud.frequency.exponentialRampToValueAtTime(34, t + 0.12);
      gain.gain.setValueAtTime(0.8 * force, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      thud.connect(gain).connect(master);
      thud.start(t);
      thud.stop(t + 0.21);
      const heard = on && city.hit('street', hit.speed > 9 ? 'crash' : 'bump', { level: 0.5 + 1.5 * force, rate: 0.93 + Math.random() * 0.14 });
      const crunch = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        level = ctx.createGain();
      crunch.buffer = noise.buffer;
      filter.type = 'bandpass';
      filter.frequency.value = hit.metal ? 1800 : 540;
      level.gain.setValueAtTime(heard ? 0.0001 : force, t);
      level.gain.exponentialRampToValueAtTime(0.001, t + 0.08 + 0.48 * force);
      crunch.connect(filter).connect(level).connect(master);
      crunch.start(t);
      crunch.stop(t + 0.6);
    }
    const craft = aboard(w, p);
    let volume = 0, exhaustLevel = 0, spin = 0;
    if (p.boat) {
      motor.frequency.setTargetAtTime(62 + v * 5, t, 0.05);
      volume = real.boat ? 0 : 0.18 + v * 0.004;
    } else if (craft) {
      motor.frequency.setTargetAtTime((craft.type === 'plane' ? 43 : 68) + v * 1.65, t, 0.12);
      volume = real.plane ? 0 : 0.2 + v * 0.003;
    }
    // A backgrounded tab returns with a long gap. Never catch up on it.
    const heard = p.drone || p;
    const run = engines(p.boat || craft ? null : c, w, { ...ears, x: heard.x, y: heard.y, z: heard.z, a: ears.a ?? p.a ?? 0 }, t, Math.min(0.1, t - before), on);
    before = t;
    if (run) {
      spin = c.wheelspin || 0;
      if (!run.recorded) {
        // Synthesise the exhaust until the recording of this engine is ready.
        const { partials, pitch, level } = run.engine;
        if (partials !== activePartials) {
          if (!waves.has(partials))
            waves.set(partials, ctx.createPeriodicWave(new Float32Array(partials.length), new Float32Array(partials)));
          exhaust.setPeriodicWave(waves.get(partials));
          activePartials = partials;
        }
        const hz = run.rev * 6800 * pitch / 30;
        volume = level * (0.18 + 0.06 * run.load);
        exhaustLevel = level * (0.14 + 0.42 * run.load) * (1 - 0.59 * run.cut);
        motor.frequency.setTargetAtTime(hz, t, 0.07);
        exhaust.frequency.setTargetAtTime(hz * 0.25 * (1 - 0.08 * run.cut), t, 0.025);
      }
    }
    engine.gain.setTargetAtTime(volume, t, 0.05);
    roar.gain.setTargetAtTime(exhaustLevel, t, 0.012);
    const gear = equipment(w, p);
    const wheelNoise = gear === 'skate' ? 0.21 : 0.13;
    const rolling = airborne(w, p) ? 0 : (gear ? wheelNoise : Math.abs(c?.slip || 0) * 1.7) * Math.min(1, v / 8);
    // On launch the driven tyres can squeal even at walking speed.
    tyre.frequency.setTargetAtTime(spin ? 1180 + 160 * spin + 80 * Math.sin(t * 67) : 1480, t, 0.014);
    tyre.Q.setTargetAtTime(spin ? 14 : 5, t, 0.015);
    // Bodywork on the asphalt, while the last contact is recent.
    const wreck = c?.wreck, hard = wreck?.q && wreck.rest === undefined && w.tick - (wreck.hit?.tick ?? -99) < 5;
    const scrape = hard ? 0.5 * Math.min(1, Math.hypot(...wreck.v) / 18) : 0;
    if (scrape) {
      tyre.frequency.setTargetAtTime(620 + 160 * Math.sin(t * 41), t, 0.012);
      tyre.Q.setTargetAtTime(1.6, t, 0.02);
    }
    // Rubber on asphalt. Rollers, skates and bare metal keep their own noise.
    const squeal = gear || airborne(w, p) ? 0 : Math.max(Math.abs(c?.slip || 0) * Math.min(1, v / 8), Math.sqrt(spin));
    const rubber = on && city.loop('skid', 1.7 * Math.min(1, squeal), t, { rate: 0.92 + 0.14 * Math.min(1, squeal), ease: 0.05 }) && !gear;
    skid.gain.setTargetAtTime(Math.max(rubber ? 0 : rolling, scrape, rubber ? 0 : 3.1 * Math.sqrt(spin)), t, spin || scrape ? 0.02 : 0.04);
    wind.gain.setTargetAtTime(0.035 + v * 0.009 + (real.rain ? 0 : w.rain * 0.6), t, 0.15);
    const jump = airborne(w, p);
    if (jump) {
      if (!flying) thump(gear ? 0.5 : 0.22, gear);
      falling = Math.max(0, -jump.vy);
    } else if (flying && falling > 1.4 && !c && !craft) thump(Math.min(1, falling / 6), gear);
    flying = !!jump;
    if (!jump && !p.boat && !craft && !c && !gear && !carried(w, p) && v > 0.5 && t - last > (v > 3 ? 0.25 : 0.42)) {
      last = t;
      if (on && city.step(p, v)) return;
      let osc = ctx.createOscillator(),
        g = ctx.createGain();
      osc.frequency.value = 95;
      g.gain.value = 0.22;
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(g).connect(master);
      osc.start();
      osc.stop(t + 0.11);
    }
  };
  // The output for whoever else has something to say, once there is one.
  play.context = () => ctx;
  // Something only the page knows about, such as a photo. `expect` fetches it.
  play.expect = () => ctx && ready(ctx, 'shop');
  play.effect = (id) => ctx && page.hit('shop', id, { level: 0.6 });
  return play;
}
