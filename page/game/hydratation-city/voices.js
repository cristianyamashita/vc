// Who speaks now. cues.js notices the moments; this picks a line, one person at
// a time, places the voice in the street and writes the subtitle. The files with
// the voices come when their owner gets close to having something to say.
import { nearness, sideOf } from './city-sounds.js';
import { cues, ownVoice, voiceOf } from './cues.js';
import { resortNear } from './seafront.js';
import { broken, lasts, need, sound } from './sound-bank.js';
import { nameOf } from './tutor.js';
import { loudness as voiceAt, syllables } from './expressions.js';
import { dist } from './world.js';
import { lines } from './voice-lines.js';

const loudness = { you: 0.85, guide: 0.85, cop: 1.15, hq: 0.9, ped: 1.1, guest: 1, aid: 1 };
const spoken = ['poor', 'cutDone', 'lookDone', 'photoSaved'];
const close = 7; // metres up to which a voice has its full level

// A line that has not been heard for the longest time, and never the last one.
export function chooser(random = Math.random) {
  const heard = new Map();
  let turn = 0;
  return (pack, options) => {
    const list = options.map((id) => [id, heard.get(pack + id) ?? -1]), oldest = Math.min(...list.map(([, at]) => at));
    const fresh = list.filter(([, at]) => at === oldest), [id] = fresh[Math.floor(random() * fresh.length)];
    heard.set(pack + id, turn++);
    return id;
  };
}
// The packs that this place and moment may call for.
export function wanted(w, p, { guide, radio } = {}) {
  const out = new Set([ownVoice(p)]), near = (w.people || []).filter((n) => !n.fall && dist(n, p) < 45);
  if (guide) out.add(guide);
  for (const n of near) if (!n.officer && !n.guest && dist(n, p) < 30) out.add(voiceOf(n));
  for (const n of near) if (n.officer) out.add(voiceOf(n));
  if (p.pursuit || p.arrest?.stage || p.weapon) for (const pack of ['police-m', 'police-f', 'dispatch']) out.add(pack);
  else if (w.cars.some((c) => c.stolen === p.id && c.driver === p.id)) out.add('dispatch');
  if (p.activity?.role === 0) for (const pack of ['patient-m', 'patient-f']) out.add(pack);
  if (p.z > 4200 && resortNear(p, 20)) out.add('resort');
  if (radio) out.add('fm' + radio);
  return out;
}

// `write(channel, who, text)` shows a subtitle, and takes it away without text.
export function voices({ settings, t, language, write }) {
  const listen = cues(), choose = chooser(), rested = new Map(), said = {};
  let output, waiting = [], current = null, events = [], looked = -1, spokenAt = 0;
  const text = (id, name) => lines[id]?.[Math.max(0, ['en', 'pt', 'ja'].indexOf(language()))].replace('{name}', name ? nameOf(name) : '');
  const show = (channel, id, who, name) => {
    const words = id && settings.subtitles ? text(id, name) : '';
    if (said[channel] === (words || '')) return;
    said[channel] = words || '';
    write(channel, words ? who : '', words || '');
  };
  const label = (cue) => (cue.who === 'you' || cue.who === 'guest' ? '' : cue.who === 'guide' ? nameOf(cue.name) : t('voice_' + cue.who));
  function finish(ctx, fade = 0.05) {
    if (!current) return;
    if (current.source) {
      current.gain.gain.cancelScheduledValues(ctx.currentTime);
      current.gain.gain.setTargetAtTime(0, ctx.currentTime, fade);
      current.source.stop(ctx.currentTime + fade * 5);
    }
    current = null;
    show('talk');
  }
  function place(entry, ears, t) {
    const { at, far = 60, who } = entry.cue;
    const level = loudness[who] * (at ? nearness(Math.hypot(at.x - ears.x, at.z - ears.z), close, far) * (ears.cabin ? 0.75 : 1) : 1);
    entry.gain?.gain.setTargetAtTime(level, t, 0.05);
    if (at && entry.side) entry.side.pan.setTargetAtTime(sideOf(at, ears), t, 0.05);
    return level;
  }
  function start(ctx, cue, ears) {
    const t = ctx.currentTime, buffer = sound(ctx, cue.pack, cue.id, true), entry = { cue, from: t, ends: t + lasts(cue.pack, cue.id) + 0.15 };
    if (buffer) {
      entry.source = ctx.createBufferSource();
      entry.gain = ctx.createGain();
      entry.side = ctx.createStereoPanner();
      entry.source.buffer = buffer;
      entry.gain.gain.value = place({ cue }, ears, t);
      entry.side.pan.value = cue.at ? sideOf(cue.at, ears) : 0;
      entry.source.connect(entry.gain).connect(entry.side).connect(output);
      entry.source.start();
    } else entry.ends += 0.6; // only written
    entry.clock = ctx;
    current = entry;
    show('talk', cue.id, label(cue), cue.name);
  }
  const speak = {
    // What only the page knows, such as a photo or an empty wallet.
    event: (name) => void (spoken.includes(name) && events.push(name)),
    get speaking() {
      return !!current;
    },
    // For the face of whoever speaks: the line and how its sound is at this moment.
    get mouth() {
      if (!current) return null;
      const { cue, from, ends, source, clock } = current, at = clock.currentTime - from;
      const over = at > ends - from - 0.15, { buffer } = source ?? {};
      return { who: cue.who, id: cue.id, ...(over ? { level: 0, bright: 0.5 } : buffer ? voiceAt(buffer.getChannelData(0), buffer.sampleRate, at) : syllables(at)) };
    },
    // The host of the radio, written like everybody else.
    host(line) {
      show('radio', line?.id, line && t('voice_' + line.pack));
    },
    frame(ctx, w, p, { on, ears, guide, steers, tour, aim, shared, welcomed, radio }) {
      if (!ctx) return;
      if (!on) {
        finish(ctx);
        waiting = [];
        if (!settings.voices || !settings.sound) events = [];
        return;
      }
      const now = ctx.currentTime;
      if (!output) {
        output = ctx.createGain();
        output.gain.value = 0.8;
        output.connect(ctx.destination);
      }
      if (Math.abs(w.tick - looked) >= 15) {
        looked = w.tick;
        for (const pack of wanted(w, p, { guide: tour && !tour.hidden && tour.who, radio })) need(pack);
      }
      for (const cue of listen(w, p, { guide, steers, tour, aim, shared, welcomed, events })) offer(cue, now);
      events = [];
      if (current && now >= current.ends) finish(ctx);
      if (current) place(current, ears, now);
      // Whoever waited too long has missed the moment.
      waiting = waiting.filter((c) => now < c.from + (c.patience ?? 2.5));
      const ready = waiting.filter((c) => now >= c.from).sort((a, b) => b.rank - a.rank || a.from - b.from);
      for (const cue of ready) {
        if (current && cue.rank < current.cue.rank + 2) break;
        if (cue.at && nearness(Math.hypot(cue.at.x - ears.x, cue.at.z - ears.z), close, cue.far ?? 60) < 0.03) {
          waiting.splice(waiting.indexOf(cue), 1);
          continue;
        }
        if (!sound(ctx, cue.pack, cue.id, true) && !broken(ctx, cue.pack, cue.id)) continue;
        waiting.splice(waiting.indexOf(cue), 1);
        finish(ctx, 0.03);
        start(ctx, cue, ears);
        spokenAt = now;
        if (cue.then) offer({ key: cue.key + '+', gap: 0, ...cue.then, wait: lasts(cue.pack, cue.id) + 0.35, patience: 4 }, now);
        break;
      }
    },
  };
  function offer(cue, now) {
    if (now < (rested.get(cue.key) ?? -Infinity)) return;
    if (cue.chance !== undefined && Math.random() > cue.chance) return;
    // Small talk leaves some silence around it.
    if (!cue.rank && !cue.then && !cue.key.endsWith('+') && now - spokenAt < 1.5) return;
    if (rested.size > 300) for (const key of [...rested.keys()].slice(0, 100)) rested.delete(key);
    rested.set(cue.key, now + cue.gap);
    waiting.push({ ...cue, id: choose(cue.pack, cue.say), from: now + (cue.wait ?? 0) });
  }
  return speak;
}
