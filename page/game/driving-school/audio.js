import { recordings } from '../hydratation-city/engine-loops.js';
import { clamp } from './course.js';

export class Sound {
  constructor(muted) {
    this.muted = muted;
    this.samples = new Map();
    this.loops = [];
  }
  async buffer(path) {
    if (!this.samples.has(path)) {
      this.samples.set(
        path,
        fetch(path)
          .then((r) => r.arrayBuffer())
          .then((b) => this.ctx.decodeAudioData(b)),
      );
    }
    return this.samples.get(path);
  }
  gain(volume, output) {
    const g = this.ctx.createGain();
    g.gain.value = volume;
    g.connect(output);
    return g;
  }
  start() {
    if (this.ctx) {
      this.ctx.resume();
      return;
    }
    const ctx = (this.ctx = new AudioContext());
    this.master = this.gain(this.muted ? 0 : 1, ctx.destination);
    this.ambient = this.gain(0, this.master);
    this.engine = ctx.createBiquadFilter();
    this.engine.type = 'lowpass';
    this.engine.frequency.value = 960;
    this.engine.connect(this.ambient);
    this.buffer('../hydratation-city/audio/compact.mp3')
      .then((buffer) => {
        this.loops = recordings.compact.loops.map(([start, duration, rpm]) => {
          const source = ctx.createBufferSource(),
            level = this.gain(0, this.engine);
          source.buffer = buffer;
          source.loop = true;
          source.loopStart = start;
          source.loopEnd = start + duration;
          source.connect(level);
          source.start(0, start);
          return { source, level, rpm };
        });
      })
      .catch(console.warn);
    const air = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = air.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1;
    const source = ctx.createBufferSource();
    source.buffer = air;
    source.loop = true;
    this.road = this.gain(0, this.ambient);
    const wind = ctx.createBiquadFilter();
    wind.type = 'bandpass';
    wind.frequency.value = 620;
    wind.Q.value = 0.56;
    source.connect(wind);
    wind.connect(this.road);
    source.start();
  }
  mute(value) {
    this.muted = value;
    if (this.ctx) this.master.gain.setTargetAtTime(value ? 0 : 1, this.ctx.currentTime, 0.015);
  }
  tone(f, end, level, duration, delay = 0, type = 'sine') {
    if (!this.ctx) return;
    const wave = this.ctx.createOscillator(),
      start = this.ctx.currentTime + delay;
    wave.type = type;
    wave.frequency.value = f;
    wave.frequency.exponentialRampToValueAtTime(end, start + duration);
    const env = this.gain(0, this.master);
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(level, start + 0.009);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    wave.connect(env);
    wave.start(start);
    wave.stop(start + duration);
  }
  horn() {
    for (const f of [370, 466]) this.tone(f, f, 0.055, 0.7, 0, 'sawtooth');
  }
  stopVoice() {
    this.current = null;
    this.voice?.stop();
    this.voice = null;
  }
  async speak(key, skip = 0) {
    if (!this.ctx) return;
    this.stopVoice();
    const token = (this.current = {});
    try {
      const buffer = await this.buffer('audio/' + key + '.mp3');
      if (this.current !== token || skip > buffer.duration) return;
      const source = (this.voice = this.ctx.createBufferSource());
      source.buffer = buffer;
      source.connect(this.master);
      source.onended = () => {
        if (this.voice === source) this.voice = null;
      };
      source.start(0, skip);
    } catch (err) {
      console.warn(key, err);
    }
  }
  update(c, t, active, outside) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.ambient.gain.setTargetAtTime(active ? (this.voice ? 0.46 : 0.8) : 0, now, 0.05);
    if (!active) return;
    const speed = Math.abs(c.v);
    this.road.gain.setTargetAtTime(0.022 + speed * 0.007, now, 0.09);
    this.engine.frequency.setTargetAtTime(outside ? 3900 : 1080, now, 0.1);
    this.loops.forEach(({ source, level, rpm }, i) => {
      const next = this.loops[i + (c.rpm < rpm ? -1 : 1)]?.rpm;
      const weight = next ? clamp(1 - (c.rpm - rpm) / (next - rpm), 0, 1) : 1;
      source.playbackRate.setTargetAtTime(clamp(c.rpm / rpm, 0.4, 1.92), now, 0.036);
      level.gain.setTargetAtTime(c.stalled ? 0 : Math.sqrt(weight) * (0.23 + c.throttle * 0.39), now, 0.04);
    });
    if (c.bump > 0.002 && !this.overRail) this.tone(95, 42, 0.12, 0.14, 0, 'triangle');
    this.overRail = c.bump > 0.002;
    const pulse = c.signal && t % 0.8 < 0.41;
    if (pulse !== this.pulse && c.signal) this.tone(pulse ? 1390 : 990, 720, 0.114, 0.084, 0, 'triangle');
    this.pulse = pulse;
    if (c.gear === -1 && t % 1.1 < 0.53 && !this.reverse) this.tone(980, 980, 0.042, 0.48);
    this.reverse = t % 1.1 < 0.53;
    if (t > (this.chirp ?? 1) || this.chirp > t + 9) {
      this.tone(1860, 2700, 0.014, 0.18);
      this.tone(2790, 2050, 0.012, 0.24, 0.2);
      this.chirp = t + 4 + Math.random() * 4;
    }
  }
}
