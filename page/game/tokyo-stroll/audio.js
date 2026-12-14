// One decoded buffer for the whole city, including file:// launches.
// Positions are in metres. All spatial sounds follow the camera heading.
Tokyo.audio = () => {
  const { clamp, bearing, distance } = Tokyo;
  const loops = new Map(),
    shots = new Set(),
    strides = new WeakMap();
  const buses = {};
  const filters = {};
  let ctx,
    master,
    bank,
    ready = false,
    failed = false,
    origin = 0;
  let levels,
    muted,
    paused = false,
    sleep,
    frame = 0;
  let car,
    phase,
    alerted = false,
    onFoot = false,
    pendingHorn = false,
    gear = 0,
    lastWalk = 0,
    foot = 0;
  let chat = 0,
    exchange = -1,
    birds = 0,
    thunder = 0,
    platform = 0,
    lastHorn = -1,
    nextCall = 0;
  const random = (lo, hi) => lo + Math.random() * (hi - lo);
  const pan = (p, q) => 0.94 * Math.sin(bearing(p, q) - p.view);
  const fade = (d, reach) => Math.max(0, 1 - d / reach) ** 2;
  function glide(param, value, tau = 0.048) {
    param.setTargetAtTime(value, ctx.currentTime, tau);
  }
  function apply() {
    if (!master) return;
    glide(master.gain, muted || paused ? 0 : levels.volume / 100, 0.015);
    for (const [name, node] of Object.entries(buses)) glide(node.gain, levels[name] / 100);
  }
  const toggle = UI.mixer((value, off) => {
    const wasMuted = muted;
    levels = value;
    muted = off;
    if (muted && !wasMuted) silence();
    if (wasMuted && !off) unlock();
    apply();
  });
  function unavailable() {
    failed = true;
    if (ctx) ctx.close().catch(() => {});
    UI.toast('audioError');
  }
  async function unlock() {
    if (muted || failed || document.hidden) return;
    try {
      if (ctx) {
        if (!paused && ctx.state !== 'running') await ctx.resume();
        return;
      }
      // Create/resume directly in the user gesture, before any async work.
      ctx = new AudioContext({ latencyHint: 'interactive' });
      const resumed = ctx.resume();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -14;
      limiter.knee.value = 10;
      limiter.ratio.value = 6;
      limiter.attack.value = 0.004;
      limiter.release.value = 0.22;
      limiter.connect(master);
      for (const name of ['vehicles', 'ambience', 'voices']) {
        buses[name] = ctx.createGain();
        if (name === 'voices') {
          buses[name].connect(limiter);
          // A short, quiet reflection from the opposite facade.
          const echo = ctx.createDelay(0.15),
            reflection = ctx.createGain();
          echo.delayTime.value = 0.074;
          reflection.gain.value = 0.105;
          buses[name].connect(echo).connect(reflection).connect(limiter);
        } else {
          filters[name] = ctx.createBiquadFilter();
          filters[name].frequency.value = 15000;
          filters[name].Q.value = -3;
          buses[name].connect(filters[name]).connect(limiter);
        }
      }
      apply();
      await resumed;
      const bytes = Uint8Array.from(atob(Tokyo.soundBank.mp3), (s) => s.charCodeAt(0));
      bank = await ctx.decodeAudioData(bytes.buffer);
      const samples = bank.getChannelData(0);
      let peak = 0;
      for (let i = 1; i < bank.sampleRate * 0.14; i++)
        if (Math.abs(samples[i]) > Math.abs(samples[peak])) peak = i;
      origin = peak / bank.sampleRate - 0.05;
      ready = true;
    } catch {
      unavailable();
    }
  }
  for (const event of ['keydown', 'pointerdown', 'touchend', 'click']) {
    addEventListener(
      event,
      () => {
        if (!ctx || ctx.state === 'suspended' || ctx.state === 'interrupted') unlock();
      },
      { capture: true, passive: true },
    );
  }
  function pause(value) {
    if (paused === value) return;
    paused = value;
    apply();
    clearTimeout(sleep);
    if (!ctx || failed) return;
    if (paused) sleep = setTimeout(() => ctx.suspend().catch(() => {}), 100);
    else if (!muted) ctx.resume().catch(() => {});
  }
  addEventListener('pagehide', () => pause(true));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause(true);
  });

  function source(name, bus, gain, rate, side, loop, delay, length) {
    const [index, size] = Tokyo.soundBank.cues[name];
    const start = origin + index / 24000,
      duration = size / 24000;
    const node = ctx.createBufferSource(),
      volume = ctx.createGain(),
      stereo = ctx.createStereoPanner();
    node.buffer = bank;
    node.playbackRate.value = rate;
    volume.gain.value = gain;
    stereo.pan.value = side;
    node.connect(volume).connect(stereo).connect(buses[bus]);
    const when = ctx.currentTime + delay;
    const sound = { node, gain: volume.gain, pan: stereo.pan, name };
    if (loop) {
      node.loop = true;
      node.loopStart = start;
      node.loopEnd = start + duration;
      node.start(when, start + random(0, duration * 0.9));
    } else {
      if (length) {
        volume.gain.setValueAtTime(gain, when + length);
        volume.gain.setTargetAtTime(0, when + length, 0.022);
      }
      shots.add(sound);
      node.onended = () => shots.delete(sound);
      node.start(when, start, length ? length + 0.14 : duration);
    }
    return sound;
  }
  function stop(sound) {
    sound.gain.cancelScheduledValues(ctx.currentTime);
    glide(sound.gain, 0, 0.012);
    sound.node.stop(ctx.currentTime + 0.065);
  }
  function play(name, bus, gain, rate = 1, side = 0, delay = 0, length) {
    if (!ready || paused || muted) return;
    return source(name, bus, gain, rate, side, false, delay, length);
  }
  // Loops live only while their source is audible. Each vehicle retains
  // its own phase even when it changes position in the nearest-car list.
  function loop(id, name, bus, gain, rate = 1, side = 0, tau = 0.075) {
    if (gain < 0.002) return;
    let s = loops.get(id);
    if (!s || s.name !== name) {
      if (s) stop(s);
      s = source(name, bus, 0, rate, side, true, 0);
      loops.set(id, s);
    }
    s.frame = frame;
    glide(s.gain, gain, tau);
    glide(s.node.playbackRate, rate, tau);
    glide(s.pan, side);
  }
  function silence() {
    for (const s of [...loops.values(), ...shots]) stop(s);
    loops.clear();
    shots.clear();
  }
  function reset(life) {
    silence();
    car = life.player.car;
    phase = life.fares.phase;
    alerted = onFoot = false;
    pendingHorn = false;
    nextCall = 0;
    gear = lastWalk = 0;
    const now = ctx?.currentTime || 0;
    chat = now + 1;
    birds = now + random(2, 6);
    thunder = now + random(5, 12);
    platform = now + 2;
  }
  function impact(speed, soft = false) {
    play(soft || speed < 4 ? 'thud' : 'crash', 'vehicles', clamp(speed / 17, 0.29, 1.15), random(0.86, 1.13));
  }
  function honk() {
    // A restored driver may honk as the very first gesture.
    pendingHorn = !ready && !muted;
    if (!ready || ctx.currentTime - lastHorn < 0.36) return;
    lastHorn = ctx.currentTime;
    if (car?.type === 'bicycle') {
      for (const hz of [1230, 1848, 3075]) {
        const bell = ctx.createOscillator(), envelope = ctx.createGain();
        bell.frequency.value = hz;
        envelope.gain.setValueAtTime(0.055, lastHorn);
        envelope.gain.exponentialRampToValueAtTime(0.0001, lastHorn + 0.68);
        bell.connect(envelope).connect(buses.vehicles);
        bell.start(lastHorn);
        bell.stop(lastHorn + 0.7);
      }
      return;
    }
    play('horn', 'vehicles', 0.46, car?.type === 'suv' ? 0.91 : 1, 0, 0, 0.27);
  }

  // Wheel speed is in m/s. Keep a continuous pitch across both speed modes.
  const motorHz = (v) => 72 + (v * 10.5) / (1 + 0.009 * v);
  function motorTone(id, hz, level, side = 0) {
    let tone = loops.get(id);
    if (!tone) {
      const node = ctx.createOscillator(), volume = ctx.createGain(), stereo = ctx.createStereoPanner();
      node.type = 'sine';
      node.frequency.value = hz;
      volume.gain.value = 0;
      stereo.pan.value = side;
      node.connect(volume).connect(stereo).connect(buses.vehicles);
      node.start();
      tone = { node, gain: volume.gain, pan: stereo.pan };
      loops.set(id, tone);
    }
    tone.frame = frame;
    glide(tone.node.frequency, hz, 0.065);
    glide(tone.gain, level);
    glide(tone.pan, side);
  }
  function electric(v, power, braking, volume) {
    const hz = motorHz(v);
    const moving = volume * Math.min(1, v / 2);
    // Put traction above the tyre noise. On lift-off, the motor fades
    // into a lighter inverter tone that sweeps down with regeneration.
    const regen = (braking ? 1 : 0.55 * (1 - power)) * Math.min(1, v / 6);
    motorTone('rotor', hz, moving * (0.006 + 0.012 * power));
    motorTone('traction', 2 * hz, moving * (0.012 + 0.046 * power + 0.009 * regen));
    motorTone('inverter', 410 + 2.7 * hz, moving * (0.007 * power + 0.019 * regen));
  }
  // Road speed at redline in each gear, relative to this car's top speed.
  // The sound bank was recorded at 1800 rpm. Shift earlier in city mode
  // and leave room between upshifts and downshifts on a hill.
  const ratios = [0.18, 0.32, 0.49, 0.66, 0.84, 1];
  function engineRate(p, tune, power) {
    const speed = clamp(Math.abs(p.speed) / tune.speed, 0, 1);
    const shiftAt = p.slow ? 0.68 : 1;
    while (gear < ratios.length - 1 && speed >= ratios[gear] * shiftAt) gear++;
    while (gear > 0 && speed < ratios[gear - 1] * shiftAt - 0.035) gear--;
    const rpm = 880 + 4020 * (speed / ratios[gear]) + 480 * power;
    return (rpm / 1800) * tune.pitch;
  }
  function drive(p, first, wet, t) {
    const v = Math.abs(p.speed),
      power = Math.abs(car.throttle);
    const bike = car.type === 'scooter',
      ev = Tokyo.isTesla(car),
      sport = car.type === 'sport',
      cab = car.type === 'taxi';
    const tune = Tokyo.carTune[car.type];
    // Tyre and wind noise follow ground speed even as engine revs drop.
    const road = bike ? v : v / (1 + 0.012 * v);
    const misfire = !ev && car.damage > 0.7 && t % 3.4 < 0.65;
    const volume = (bike ? 0.61 : first ? 0.77 : 1) * (misfire ? 0.24 : 1) * (cab ? 0.72 : 1);
    if (ev) electric(v, power, car.stops.visible, volume);
    else {
      const rev = bike
        ? (1.12 + Math.min(1.1, v * 0.076) + power * 0.48) * car.spec.pitch
        : engineRate(p, tune, power);
      if (tune) loop('intake', sport ? 'engine' : 'exhaust', 'vehicles',
        tune.bass * (0.22 + power) * volume, rev * (sport ? 0.8 : 0.64), 0, 0.09);
      loop(
        'engine',
        sport ? 'exhaust' : 'engine',
        'vehicles',
        (0.19 + power * 0.34 + road * 0.005) * volume,
        rev * (misfire ? 0.7 : 1),
        0,
        0.115,
      );
    }
    const rolling = bike ? Math.min(v * 0.012, 0.24) : road * 0.009;
    const tyreRate = ev ? 0.92 + road * 0.014 : 0.56 + road * 0.039;
    loop('tyres', 'road', 'vehicles', rolling * (1 + wet * 0.7) * (ev ? 0.56 : 1), tyreRate);
    const slip = (Math.abs(Math.tan(car.steer)) * v * v) / car.wheelbase;
    const brake = car.stops.visible ? clamp((v - 2.2) / 7, 0, 1) : 0;
    const skid = Math.max(ev ? brake * 0.18 : brake, Math.min(1, Math.abs(car.slip || 0) * 2), clamp((slip - 10) / 7, 0, 0.55));
    loop('brake', 'skid', 'vehicles', skid * 0.31 * (1 - 0.4 * wet), 0.72 + road * 0.024, 0, 0.025);
  }
  function traffic(life, p, outside) {
    const nearby = [];
    for (const c of [...life.cars, ...life.pursuit.patrols]) {
      if (c === car || c.parked || !c.g.visible) continue;
      const d = distance(c, p);
      if (d < 38) nearby.push({ c, d });
    }
    nearby.sort((a, b) => a.d - b.d);
    for (const { c, d } of nearby.slice(0, 4)) {
      const v = c.velocity,
        az = bearing(c, p);
      const closing = v * Math.cos(az - c.angle) - p.speed * Math.cos(az - (p.angle ?? p.view));
      const amount = outside * fade(d, 38) * (c.type === 'taxi' ? 0.78 : 1);
      const rate = (1 + closing / 240) * (0.53 + 0.71 * Math.min(v / 8, 1));
      const side = pan(p, c);
      if (Tokyo.isTesla(c)) {
        if (v > 0) motorTone(c, 2 * motorHz(v) * (1 + closing / 240), amount * Math.min(0.034, v * 0.009), side);
      } else {
        // Keep a nearby petrol engine from sounding like the player's motor.
        const engine = amount * (0.082 + Math.min(0.18, v * 0.022)) * (Tokyo.isTesla(car) ? 0.4 : 1);
        loop(c, c.type === 'sport' ? 'exhaust' : 'engine', 'vehicles',
          engine, rate * (Tokyo.carTune[c.type]?.pitch ?? 1), side);
      }
      loop(c.g, 'road', 'vehicles', amount * Math.min(0.18, v * 0.019), rate, side);
    }
    const unit = life.pursuit.patrols.find((c) => c.g.visible);
    for (const c of life.pursuit.patrols) {
      if (!c.g.visible) continue;
      const d = distance(p, c),
        walking = c.officer.root.visible;
      const level = (0.08 + 0.31 * fade(d, 76)) * fade(d, 165) * (walking ? 0.42 : 1);
      loop(c.beacons, 'siren', 'vehicles', level, 1 + c.index * 0.052, pan(p, c));
    }
    if (!life.pursuit.wanted) alerted = onFoot = false;
    if (unit && !alerted && car) {
      play('voice24', 'voices', 0.52, 1, pan(p, unit), 0.55);
      alerted = true;
      nextCall = ctx.currentTime + 3.4;
    }
    if (!car && !onFoot && unit?.officer.root.visible && ctx.currentTime >= nextCall) {
      play('voice25', 'voices', 0.49, 1.08, pan(p, unit.officer));
      onFoot = true;
    }
  }
  function step(gain, side, wet, snow, speed) {
    const rate = random(0.89, 1.1) * (speed > 3 ? 1.09 : 1);
    play('step' + (foot++ % 4), 'ambience', gain * (snow ? 0.38 : 1), rate, side);
    if (wet || snow) play(snow ? 'snow' : 'splash', 'ambience', gain * (snow ? 1.22 : wet * 0.83), rate, side);
  }
  function walkers(life, p, wet, snow, outside, now) {
    if (!car && p.speed && (lastWalk === 0 || p.walk - lastWalk > (p.speed > 3 ? 1.31 : 0.8))) {
      step(p.speed > 3 ? 0.51 : 0.18, foot % 2 ? 0.13 : -0.13, wet, snow, p.speed);
      lastWalk = p.walk;
    }
    let closest,
      nearest = 18,
      partner;
    for (const a of [...life.people, ...life.displaced, ...life.pursuit.patrols.map((c) => c.officer)]) {
      if (!a.root.visible || a.recovery || a.fall) continue;
      const q = a.root.position,
        d = distance(p, q);
      const officer = a.root.name === 'officer';
      if (!officer && d < nearest) {
        closest = a;
        nearest = d;
      }
      if (d > 10) continue;
      const stride = Math.floor(a.travel / (officer ? 1.07 : 0.63));
      const previous = strides.get(a);
      if (previous !== undefined && stride > previous) {
        step((officer ? 0.49 : 0.22) * fade(d, 10) * outside, pan(p, q), wet, snow, officer ? 3.45 : 1);
      }
      strides.set(a, stride);
    }
    if (now >= chat && closest && !life.pursuit.wanted && !car) {
      partner = life.people.find(
        (a) =>
          a !== closest && a.root.visible && !a.recovery && distance(a.root.position, closest.root.position) < 5,
      );
      exchange = (exchange + 1 + Math.floor(random(0, 7))) % 9;
      const id = 2 * exchange;
      const line = (actor, i, delay) => {
        const shot = play('voice' + i, 'voices', 0, random(0.968, 1.045), pan(p, actor.root.position), delay);
        shot.speaker = actor;
      };
      line(closest, id, 0);
      if (partner) line(partner, id + 1, Tokyo.soundBank.cues['voice' + id][1] / 24000 + 0.19);
      chat = now + random(5, 10);
    }
    for (const shot of shots) {
      const a = shot.speaker;
      if (!a) continue;
      const q = a.root.position;
      const gain = a.root.visible && !a.recovery ? 0.53 * fade(distance(p, q), 22) * outside : 0;
      glide(shot.gain, gain);
      glide(shot.pan, pan(p, q));
    }
  }
  function payment() {
    play('ding', 'vehicles', 0.43, 1, 0, 0.16);
  }
  function taxi(fares) {
    const next = fares.phase;
    // The same rider should say goodbye even after a reload during the fare.
    const passenger = 18 + 2 * ((fares.snapshot()?.serial ?? 0) % 3);
    if (next === 'boarding') {
      play('door', 'vehicles', 0.42, 1.15, -0.54);
    } else if (next === 'dropoff' && phase === 'boarding') {
      play('door', 'vehicles', 0.59, 0.96, -0.54);
      play('voice' + passenger, 'voices', 0.7, 1, -0.28, 0.19);
    } else if (next === 'alighting') {
      play('voice' + (passenger + 1), 'voices', 0.7, 1, -0.28);
    } else if (next === 'pickup' && phase === 'alighting') {
      play('door', 'vehicles', 0.56, 1.04, -0.54);
      payment();
    }
    phase = next;
  }
  function surroundings(p, train, outside, wet, snow, night, now) {
    const city = (0.103 - night * 0.035 - snow * 0.042) * outside;
    for (const side of [-1, 1]) {
      loop('city' + side, 'city', 'ambience', city, 0.95 + side * 0.054, side * 0.74);
      loop('rain' + side, 'rain', 'ambience', wet * wet * 0.23 * outside, 0.96 + side * 0.057, side * 0.8);
    }
    if (wet === 1 && now > thunder) {
      play('thunder', 'ambience', 0.44 * outside, random(0.8, 1), random(-0.7, 0.7));
      thunder = now + random(24, 47);
    }
    if (now > birds && !wet && !snow && night < 0.2) {
      play(
        Math.random() < 0.5 ? 'bird0' : 'bird1',
        'ambience',
        0.126 * outside,
        random(0.86, 1.04),
        random(-0.86, 0.86),
      );
      birds = now + random(9, 23);
    }
    if (!train) return;
    const speed = train.speed;
    loop(
      'train',
      'rail',
      'ambience',
      outside * fade(train.d, 105) * Math.min(0.55, 0.065 * speed),
      0.43 + 0.04 * speed,
      pan(p, train),
    );
    if (now > platform && speed > 0 && speed < 9 && train.d < 48 && distance(p, { x: -816, z: 799 }) < 113) {
      play('voice26', 'voices', 0.42 * outside, 1, pan(p, train));
      platform = now + 50;
    }
  }
  // Slightly detuned rotors share the vehicle mixer and loop cleanup.
  function rotorSound(drone, time) {
    for (const side of [-1, 1]) {
      const id = 'rotor' + side;
      if (!loops.has(id)) {
        const node = ctx.createOscillator(), volume = ctx.createGain();
        node.type = 'triangle';
        volume.gain.value = 0;
        node.connect(volume).connect(buses.vehicles);
        node.start();
        loops.set(id, { node, gain: volume.gain });
      }
      const rotor = loops.get(id);
      rotor.frame = frame;
      const power = drone.returning ? 1 : Math.min(1, drone.speed / 20);
      glide(rotor.node.frequency, 143 + side * 3 + power * 44 + Math.sin(time * 4 + side) * 2);
      glide(rotor.gain, 0.023 + 0.01 * power);
    }
  }
  function update(life, uniforms, train, first, time) {
    if (muted) {
      car = life.player.car;
      phase = life.fares.phase;
      pendingHorn = false;
      return;
    }
    if (!ready || paused) return;
    const p = life.player,
      now = ctx.currentTime;
    const wet = uniforms.rain.value,
      snow = uniforms.snow.value;
    frame++;
    if (car !== p.car) {
      const openAir = Tokyo.twoWheels(car || p.car);
      car = p.car;
      gear = 0;
      if (!openAir) play('door', 'vehicles', 0.72, car ? 0.94 : 1.08, 0.34);
      if (car && !Tokyo.isTesla(car) && car.type !== 'bicycle')
        play('start', 'vehicles', 0.46, openAir ? 1.4 * car.spec.pitch : Tokyo.carTune[car.type].pitch, 0, 0.19);
    }
    const cabin = car && first && !Tokyo.twoWheels(car);
    glide(filters.ambience.frequency, cabin ? 1800 : 15000, 0.12);
    glide(filters.vehicles.frequency, cabin ? 3300 : 15000, 0.12);
    const outside = car && !Tokyo.twoWheels(car) ? (first ? 0.37 : 0.66) : 1;
    if (pendingHorn && car) honk();
    if (car?.type === 'bicycle')
      loop('tyres', 'road', 'vehicles', Math.min(0.085, p.speed * 0.009) * (1 + wet), 0.62 + p.speed * 0.05);
    else if (car) drive(p, first, wet, time);
    if (life.fares.phase !== phase) taxi(life.fares);
    const drone = life.drone;
    if (drone.active) {
      rotorSound(drone, time);
      const ground = fade(drone.y, 80);
      if (ground) traffic(life, drone, ground);
      surroundings(drone, train, 0.3 + 0.7 * ground, wet, snow, uniforms.night.value, now);
    } else {
      traffic(life, p, outside);
      walkers(life, p, wet, snow, outside, now);
      surroundings(p, train, outside, wet, snow, uniforms.night.value, now);
    }
    for (const [id, s] of loops) {
      if (s.frame === frame) continue;
      stop(s);
      loops.delete(id);
    }
  }
  return { update, pause, reset, impact, honk, toggle, payment };
};
