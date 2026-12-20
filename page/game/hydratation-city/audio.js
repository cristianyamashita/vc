import { liftRide } from './yuki.js';
import { aboard } from './aviation.js';
import { instruments, isTesla } from './drivetrain.js';
import { equipment } from './skating.js';

// Local engine harmonics, footsteps and filtered wind. Only unlock on input.
export function sound() {
  let ctx,
    master,
    motor,
    engine,
    noise,
    wind,
    skid,
    siren,
    sirenLevel,
    lastImpact,
    lastShot,
    last = 0;
  function unlock() {
    if (ctx) return;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    motor = ctx.createOscillator();
    motor.type = 'triangle';
    engine = ctx.createGain();
    motor.connect(engine).connect(master);
    motor.start();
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
    let filter = ctx.createBiquadFilter();
    filter.frequency.value = 740;
    noise.connect(filter).connect(wind).connect(master);
    skid = ctx.createGain();
    skid.gain.value = 0;
    const tyre = ctx.createBiquadFilter();
    tyre.type = 'bandpass';
    tyre.frequency.value = 1480;
    tyre.Q.value = 5;
    noise.connect(tyre).connect(skid).connect(master);
    noise.start();
  }
  addEventListener('pointerdown', unlock, { once: true });
  addEventListener('keydown', unlock, { once: true });
  document.addEventListener('visibilitychange', () => {
    if (ctx) document.hidden ? ctx.suspend() : ctx.resume();
  });
  return (p, c, w, on) => {
    if (!ctx) return;
    let t = ctx.currentTime,
      v = Math.abs(p.v);
    master.gain.setTargetAtTime(on ? 0.31 : 0, t, 0.04);
    let distance = 180;
    for (const unit of w.cars)
      if (unit.police) distance = Math.min(distance, Math.hypot(unit.x - p.x, unit.z - p.z));
    for (const unit of w.ambulances || [])
      distance = Math.min(distance, Math.hypot(unit.x - p.x, unit.z - p.z));
    if (c?.service != null) distance = 80;
    if (p.boat) {
      motor.frequency.setTargetAtTime(62 + v * 5, t, 0.05);
      engine.gain.setTargetAtTime(0.18 + v * 0.004, t, 0.05);
    }
    siren.frequency.setTargetAtTime(805 + 285 * Math.sin(w.tick * 0.16), t, 0.048);
    sirenLevel.gain.setTargetAtTime(0.18 * (1 - distance / 180) ** 2, t, 0.12);
    const shot = w.shots?.findLast(
      (s) => w.tick - s.tick < 5 && Math.hypot(p.x - s.origin.x, p.z - s.origin.z) < 130,
    );
    if (shot && lastShot !== shot.by + ':' + shot.tick) {
      lastShot = shot.by + ':' + shot.tick;
      const boom = shot.weapon === 'launcher' || shot.destroyed;
      const burst = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        level = ctx.createGain();
      burst.buffer = noise.buffer;
      filter.frequency.setValueAtTime(boom ? 900 : 3200, t);
      filter.frequency.exponentialRampToValueAtTime(boom ? 75 : 220, t + 0.12);
      const duration = boom ? 0.7 : shot.weapon === 'machineGun' ? 0.11 : 0.26;
      level.gain.setValueAtTime(1.25 / (1 + Math.hypot(p.x - shot.origin.x, p.z - shot.origin.z) / 16), t);
      level.gain.exponentialRampToValueAtTime(0.001, t + duration);
      burst.connect(filter).connect(level).connect(master);
      burst.start(t);
      burst.stop(t + duration);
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
      const crunch = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        level = ctx.createGain();
      crunch.buffer = noise.buffer;
      filter.type = 'bandpass';
      filter.frequency.value = hit.metal ? 1800 : 540;
      level.gain.setValueAtTime(force, t);
      level.gain.exponentialRampToValueAtTime(0.001, t + 0.08 + 0.48 * force);
      crunch.connect(filter).connect(level).connect(master);
      crunch.start(t);
      crunch.stop(t + 0.6);
    }
    const craft = aboard(w, p);
    if (craft) motor.frequency.setTargetAtTime((craft.type === 'plane' ? 43 : 68) + v * 1.65, t, 0.12);
    else if (c && c.type !== 'bike') {
      const hz = isTesla(c)
        ? 155 + v * 9
        : c.type === 'moto'
          ? 41 + (v % 19) * 4 + v * 0.6
          : instruments(c).rpm / 30;
      motor.frequency.setTargetAtTime(hz, t, 0.07);
    }
    if (!p.boat)
      engine.gain.setTargetAtTime(
        craft
          ? 0.2 + v * 0.003
          : isTesla(c)
            ? Math.min(0.057, v * 0.006)
            : c && c.type !== 'bike'
              ? 0.24 + v * 0.002
              : 0,
        t,
        0.05,
      );
    const gear = equipment(w, p);
    const wheelNoise = gear === 'skate' ? 0.21 : 0.13;
    skid.gain.setTargetAtTime(
      (gear ? wheelNoise : Math.abs(c?.slip || 0) * 1.7) * Math.min(1, v / 8),
      t,
      0.04,
    );
    wind.gain.setTargetAtTime(0.035 + v * 0.009 + w.rain * 0.6, t, 0.15);
    if (!p.boat && !craft && !c && !gear && !liftRide(w, p) && v > 0.5 && t - last > (v > 3 ? 0.25 : 0.42)) {
      last = t;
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
}
