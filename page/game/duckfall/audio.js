// Short synthesised cues only. The context is created on the first gesture.
export function sound() {
  let ctx,
    master,
    noise,
    on = true,
    lastBreak = -1,
    lastSplash = -1;
  function unlock() {
    if (!on || !window.AudioContext) return;
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.48;
      master.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  function set(value) {
    on = value;
    if (ctx) master.gain.setTargetAtTime(on ? 0.48 : 0, ctx.currentTime, 0.012);
  }
  function note(start, end, volume, length, type = 'sine', offset = 0) {
    const t = ctx.currentTime + offset;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(volume, t + 0.009);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
    amp.connect(master);
    let node, pitch;
    if (type === 'noise') {
      node = ctx.createBufferSource();
      node.buffer = noise;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      pitch = filter.frequency;
      node.connect(filter).connect(amp);
    } else {
      node = ctx.createOscillator();
      node.type = type;
      pitch = node.frequency;
      node.connect(amp);
    }
    pitch.setValueAtTime(start, t);
    pitch.exponentialRampToValueAtTime(end, t + length * 0.76);
    node.start(t);
    node.stop(t + length);
  }
  function play(event, body) {
    if (!ctx || !on) return;
    const now = ctx.currentTime;
    switch (event) {
      case 'shot':
        note(160, 47, 0.55, 0.19);
        note(350, 1700, 0.29, 0.32, 'noise');
        break;
      case 'break':
        if (body.part.kind === 'charge') {
          note(155, 31, 0.8, 0.62, 'triangle');
          note(380, 90, 0.6, 0.68, 'noise');
        }
        if (now - lastBreak < 0.036) break;
        lastBreak = now;
        note(7200, 1800, 0.38, 0.28, 'noise');
        for (let i = 0; i < 7; i++) {
          const f = 1700 + Math.random() * 5300;
          note(f, f * 0.86, 0.081, 0.19 + Math.random() * 0.21, 'sine', i * 0.018);
        }
        break;
      case 'splash':
        if (now - lastSplash > 0.12) {
          note(2300, 425, 0.31, 0.52, 'noise');
          for (let i = 0; i < 4; i++) note(310 + i * 90, 1030 + i * 80, 0.18, 0.115, 'sine', i * 0.058);
          lastSplash = now;
        }
        if (body.part.kind !== 'duck') break;
      // The two pitches move together like the reeds of a squeaky toy.
      case 'quack':
        for (const f of [463, 634]) note(f, f * 0.59, 0.12, 0.19, 'triangle', 0.09);
        break;
      case 'bounce':
        note(670, 120, 0.32, 0.3, 'triangle');
        break;
      case 'win':
        [523, 659, 784, 1046].forEach((f, i) => note(f, f, 0.22, 0.45, 'triangle', 0.25 + i * 0.09));
        break;
      case 'lose':
        note(310, 164, 0.21, 0.45, 'triangle');
        break;
      case 'ui':
        note(674, 880, 0.1, 0.14);
        break;
    }
  }
  function capture() {
    if (!ctx || !on || !ctx.createMediaStreamDestination) return null;
    const output = ctx.createMediaStreamDestination();
    master.connect(output);
    return { track: output.stream.getAudioTracks()[0], disconnect: () => master.disconnect(output) };
  }
  return { unlock, set, play, capture };
}
