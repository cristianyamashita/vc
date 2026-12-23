// Synthetic turbine, slipstream and ordnance. No streaming or autoplay.
export function audio() {
  let ctx, master, noise, engine, whistle, wind, spray, rotor, pulse;
  let low = 0,
    lightning = 0,
    lastJet;
  function level(gain, pan = 0) {
    const g = ctx.createGain();
    g.gain.value = gain;
    if (!pan || !ctx.createStereoPanner) g.connect(master);
    else {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      g.connect(p).connect(master);
    }
    return g;
  }
  function layer(kind, hz, gain, pan = 0) {
    const output = level(gain, pan);
    let source, freq;
    if (kind === 'sine' || kind === 'triangle') {
      source = ctx.createOscillator();
      source.type = kind;
      freq = source.frequency;
      source.connect(output);
    } else {
      source = ctx.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = kind;
      filter.Q.value = kind === 'bandpass' ? 1.2 : 0.5;
      freq = filter.frequency;
      source.connect(filter).connect(output);
    }
    freq.value = hz;
    return { source, freq, gain: output.gain };
  }
  function sustain(kind, hz) {
    const node = layer(kind, hz, 0);
    node.source.start(0);
    return node;
  }
  function unlock() {
    if (ctx) {
      ctx.resume().catch(() => {});
      return;
    }
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      ctx = new Audio();
    } catch {
      return;
    }
    master = ctx.createGain();
    master.gain.value = 0;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 6;
    master.connect(limiter).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    engine = sustain('lowpass', 180);
    whistle = sustain('sine', 390);
    wind = sustain('bandpass', 640);
    spray = sustain('highpass', 2600);
    rotor = sustain('bandpass', 142);
    pulse = ctx.createOscillator();
    pulse.frequency.value = 22;
    const mod = ctx.createGain();
    mod.gain.value = 1.3;
    pulse.connect(mod).connect(whistle.freq);
    pulse.start();
    ctx.resume().catch(() => {});
  }
  function burst(kind, from, to, volume, duration, pan = 0, delay = 0, attack = 0.006) {
    const { source, freq, gain } = layer(kind, from, volume, pan);
    const start = ctx.currentTime + delay;
    gain.setValueAtTime(0.0001, start);
    gain.linearRampToValueAtTime(volume, start + attack);
    gain.exponentialRampToValueAtTime(0.0001, start + duration);
    freq.setValueAtTime(from, start);
    freq.exponentialRampToValueAtTime(to, start + duration);
    source.start(start, kind === 'lowpass' || kind === 'bandpass' ? Math.random() * 2 : 0);
    source.stop(start + duration + 0.01);
  }
  function event(name, body, game) {
    if (!ctx) return;
    const pan = Math.max(-1, Math.min(1, (body.x - game.x) / 65));
    if (name === 'fire') {
      burst('bandpass', 2400, 220, 0.58, 0.15);
      burst('triangle', 138, 48, 0.23, 0.16);
      burst('lowpass', 940, 117, 0.22, 0.32, -0.34, 0.046);
    }
    if (name === 'hit' || name === 'crash' || name === 'collision') {
      const vol = name === 'crash' ? 1.7 : Math.max(0.41, 1 - (body.s - game.s) / 360);
      burst('lowpass', 1900, 65, 1.66 * vol, 1.05, pan);
      burst('sine', 108, 29, 0.54 * vol, 0.8, pan);
      burst('bandpass', 600, 90, 0.9 * vol, 1.79, -pan, 0.052, 0.11);
      if (body.type === 'fuel') {
        for (let i = 0; i < 3; i++)
          burst('sine', 530 + i * 190, 595 + i * 190, 0.113, 0.37, 0, 0.08 + i * 0.092);
      }
    }
    if (name === 'bridge' || name === 'return') {
      burst('sine', 510, 510, 0.1, 0.27);
      burst('sine', 765, 765, 0.11, 0.42, 0, 0.14);
    }
    if (name === 'reset') {
      low = 0;
      lastJet = null;
      burst('bandpass', 130, 940, 0.15, 1.63, 0, 0, 0.52);
    }
  }
  function update(game, climate, state, enabled) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const play = state === 'playing';
    const set = (param, v, rate = 0.08) => param.setTargetAtTime(v, t, rate);
    set(master.gain, enabled && (play || state === 'over') ? 0.56 : 0, 0.025);
    const power = play && game.respawn <= 0 ? 0.38 + game.speed / 190 : 0;
    set(engine.gain, power ? 1.08 + 0.64 * power : 0);
    set(engine.freq, 124 + 191 * power);
    set(wind.gain, play ? 0.063 + 0.105 * power : 0);
    set(wind.freq, 510 + 390 * power);
    set(whistle.gain, 0.029 * power);
    set(whistle.freq, 260 + power * 326 + Math.sin(t * 1.6) * 5, 0.21);
    set(spray.gain, play ? climate.rain.value * 0.096 : 0);
    if (!play) {
      set(rotor.gain, 0);
      return;
    }
    let nearest = 130;
    for (const e of game.contacts) {
      if (e.type === 'helicopter') nearest = Math.min(nearest, Math.hypot(e.x - game.x, e.s - game.s));
      if (e.type === 'jet' && e.s - game.s < 68 && e.s > game.s && e !== lastJet) {
        lastJet = e;
        burst('bandpass', 1450, 158, 0.49, 1.45, Math.sign(e.vx) * 0.65, 0, 0.31);
      }
    }
    set(rotor.gain, (1 - nearest / 130) * (0.86 + 0.73 * Math.sin(t * 82)), 0.011);
    if (game.fuel < 50 && t > low) {
      burst('sine', 806, 792, 0.118, 0.24);
      low = t + 1.4;
    }
    if (climate.flash.value > 0.21 && t > lightning) {
      burst('lowpass', 290, 52, 2.1, 3.8, 0.23, 0.43, 0.15);
      lightning = t + 8;
    }
  }
  function suspend() {
    if (ctx) ctx.suspend().catch(() => {});
  }
  return { event, unlock, update, suspend };
}
