// All sound is synthesized locally. One continuous graph, with short envelopes
// for relays, hydraulics, touchdown and warnings.
export function soundscape() {
  let ctx,
    master,
    noise,
    engine,
    enginePan,
    air,
    buffet,
    rolling,
    weather,
    voices,
    previous,
    last = -1,
    thunder = -10;
  function oscillator(type, frequency, gain, target) {
    const osc = ctx.createOscillator(),
      level = ctx.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    level.gain.value = gain;
    osc.connect(level).connect(target);
    osc.start();
    return { osc, level };
  }
  function filtered(hz, q, type = 'lowpass', output = master) {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      level = ctx.createGain();
    source.buffer = noise;
    source.loop = true;
    filter.type = type;
    filter.frequency.value = hz;
    filter.Q.value = q;
    level.gain.value = 0;
    source.connect(filter).connect(level).connect(output);
    source.start(0, Math.random() * 3);
    return { filter, level };
  }
  function start() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const channel = noise.getChannelData(0);
    for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1;
    enginePan = ctx.createStereoPanner();
    enginePan.connect(master);
    engine = filtered(550, 1.4, 'lowpass', enginePan);
    air = filtered(1150, 0.45, 'bandpass');
    buffet = filtered(245, 1.1, 'bandpass');
    weather = filtered(3700, 0.6, 'bandpass');
    rolling = filtered(116, 4);
    voices = [1, 1.012, 2.01, 3.97, 8.02, 12.01].map((_, i) =>
      oscillator(i === 0 ? 'triangle' : 'sine', 80, 0, master),
    );
  }
  function burst(hz, vol, duration, white = false, delay = 0) {
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const src = white ? ctx.createBufferSource() : ctx.createOscillator(),
      level = ctx.createGain();
    if (white) {
      src.buffer = noise;
      const filter = ctx.createBiquadFilter();
      filter.frequency.value = hz;
      src.connect(filter).connect(level);
    } else {
      src.frequency.value = hz;
      src.connect(level);
    }
    level.gain.setValueAtTime(0.0001, now);
    level.gain.exponentialRampToValueAtTime(vol, now + 0.016);
    level.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    level.connect(master);
    src.start(now);
    src.stop(now + duration + 0.02);
  }
  function tick(s, inside, volume) {
    if (!ctx) return;
    const adjust = (p, v, delay = 0.085) => p.setTargetAtTime(v, ctx.currentTime, delay);
    adjust(master.gain, volume, 0.045);
    if (!volume) return;
    if (s.weather.kind === 'storm' && Math.sin(s.time * 1.6) > 0.978 && ctx.currentTime > thunder + 3) {
      thunder = ctx.currentTime;
      burst(192, 1.3, 2.5, true, 0.42);
      burst(105, 1.05, 3.3, true, 0.79);
    }
    const prop = s.a.prop;
    const power = s.fuel > 0 ? 0.18 + 0.82 * s.power : 0;
    adjust(enginePan.pan, -s.asymmetry * (inside ? 0.55 : 0.82));
    const cabin = inside ? 0.51 : 1;
    const freqs = prop ? [1, 1.02, 2, 3, 4, 6] : [1, 1.014, 2.51, 4.99, 8.02, 12.01];
    voices.forEach(({ osc, level }, i) => {
      // Keep the original harmonics in sync, let the two sides beat
      // independently as differential thrust builds up.
      const side = i % 2 === 0 ? 1 : -1;
      const sidePower = s.fuel > 0 ? Math.max(0, power + side * 0.41 * s.asymmetry) : 0;
      const spin = prop ? 27 + 48 * sidePower : 52 + 85 * sidePower;
      adjust(osc.frequency, spin * freqs[i] * (1 - 0.004 * (s.a.engines - 1)));
      adjust(
        level.gain,
        [0.093, 0.052, 0.036, 0.019, 0.011, 0.008][i] * sidePower * cabin * (prop ? 1.5 : 1),
      );
    });
    adjust(engine.filter.frequency, (prop ? 290 : 480) + (prop ? 580 : 1400) * s.power);
    adjust(engine.level.gain, power * cabin * (prop ? 0.33 : 0.69));
    adjust(
      air.level.gain,
      Math.min(0.43, (s.speed / s.a.max) * 0.23 + s.weather.wind * 0.0018) * (inside ? 0.59 : 1),
    );
    adjust(weather.level.gain, ['rain', 'storm'].includes(s.weather.kind) ? (inside ? 0.15 : 0.08) : 0);
    // Broadband rumble from separated airflow, strongest at high airspeed.
    const speed = Math.min(1, s.speed / s.a.max);
    const liftDump = prop ? 0 : s.airbrake + 0.38 * s.groundSpoilers;
    const flutter = 1 + 0.11 * Math.sin(s.time * 37) + 0.07 * Math.sin(s.time * 53);
    adjust(buffet.filter.frequency, 140 + speed * (inside ? 195 : 420));
    adjust(buffet.level.gain, liftDump * speed * flutter * (inside ? 0.37 : 0.58), 0.036);
    adjust(rolling.level.gain, s.ground ? Math.min(0.85, s.gs / 60) * (s.wheelBrake ? 1.4 : 0.73) : 0);
    if (previous?.s === s) {
      if (liftDump > 0 && !previous.liftDump) {
        burst(640, 0.19 * cabin, 0.58, true);
        burst(156, 0.07 * cabin, 0.16);
      } else if (!liftDump && previous.liftDump) burst(124, 0.07 * cabin, 0.16);
      if (s.gearDown !== previous.gear || s.flaps !== previous.flaps) {
        burst(850, 0.23, 1.7, true);
        burst(146, 0.22, 0.23);
        burst(103, 0.21, 0.24, false, 1.45);
      }
      if (s.ground && !previous.ground) {
        burst(135, 0.72, 0.5, true);
        burst(1400, 0.16, 0.46, true);
      }
      if (s.ap !== previous.ap) burst(s.ap ? 1320 : 780, 0.06, 0.19);
      if (s.fail && !previous.fail) {
        burst(190, 1, 1.4, true);
        burst(620, 0.6, 0.8, true);
      }
    }
    if (['pull', 'stall', 'fast', 'empty', 'lowFuel'].includes(s.warning) && ctx.currentTime > last + 1.18) {
      last = ctx.currentTime;
      burst(810, 0.092, 0.23);
      burst(603, 0.076, 0.22, false, 0.21);
    }
    previous = { s, gear: s.gearDown, ground: s.ground, flaps: s.flaps, ap: s.ap, fail: s.fail, liftDump };
  }
  // A selector detent has a lighter, shorter click than a switch. Limit
  // bursts during a fast drag or trackpad scroll.
  let nextDetent = 0;
  function click(dial = false) {
    if (!ctx || ctx.currentTime < nextDetent) return;
    nextDetent = ctx.currentTime + (dial ? 0.048 : 0.08);
    burst(dial ? 3460 : 2190, dial ? 0.092 : 0.16, dial ? 0.033 : 0.05, true);
    if (!dial) burst(670, 0.07, 0.058, true, 0.022);
  }
  return { start, tick, click };
}
