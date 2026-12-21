import { night } from './events.js';
// Short original arpeggios. The beat index belongs to the shared clock.
// Optional recorded announcers are keyed by language and bulletin.
const tracks = [
  [[48, 55, 60, 64, 62, 55, 59, 52], 12, 'sine'],
  [[45, 57, 60, 52, 64, 57, 65, 52], 7, 'triangle'],
  [[50, 57, 62, 66, 69, 61, 57, 54], 17, 'sine'],
];
const recordings = {};
export function bulletin(w, station) {
  if (w.ambulances?.length) return 'newsCrash';
  if (w.tick - w.alarm < 450) return 'newsBank';
  const next = Math.floor(w.tick / 3600 + 1) % 4;
  if ((w.soloWeather ?? w.weather) === 'auto' && w.tick % 3600 > 2350) {
    if (next === 2) return 'newsRain';
    if (next === 3) return 'newsFog';
  }
  if (night(w) && station === 2) return 'newsRace';
  return (Math.floor(w.tick / 2700) + station) % 2 ? 'newsSea' : 'newsCup';
}
export function radio() {
  let ctx,
    lastBeat,
    lastStation = 0,
    spokenAt = -Infinity,
    clip,
    news = '',
    utterance,
    master;
  const unlock = () => {
    if (!window.AudioContext) return;
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
  function stop() {
    if (clip) clip.pause();
    if (utterance) window.speechSynthesis?.cancel();
    clip = utterance = null;
    news = '';
    lastStation = 0;
    if (master) master.gain.value = 0;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  return (w, c, settings, lang, t) => {
    const station = c?.fm,
      volume = (settings.radioVolume ?? 48) / 100;
    if (!ctx || !station || !volume || !settings.sound || document.hidden) {
      if (lastStation) stop();
      return '';
    }
    const [notes, period, wave] = tracks[station - 1],
      beat = Math.floor(w.tick / period);
    const now = ctx.currentTime;
    const headline = bulletin(w, station);
    const breaking =
      headline !== news && ['newsCrash', 'newsBank'].includes(headline) && w.tick - spokenAt >= 180;
    if (station !== lastStation || breaking || w.tick - spokenAt >= 2700 || w.tick < spokenAt) {
      stop();
      lastStation = station;
      spokenAt = w.tick;
      news = headline;
      const src = recordings[lang]?.[news];
      if (src) {
        clip = new Audio(src);
        clip.volume = volume;
        clip.play().catch(() => {});
      } else if (window.speechSynthesis) {
        const voice = speechSynthesis.getVoices().find((v) => v.localService && v.lang.startsWith(lang));
        if (voice) {
          utterance = new SpeechSynthesisUtterance(t(news));
          utterance.voice = voice;
          utterance.lang = voice.lang;
          utterance.volume = volume;
          speechSynthesis.speak(utterance);
        }
      }
    }
    master.gain.value = volume * (w.tick - spokenAt < 180 || w.ambulances?.length ? 0.12 : 0.46);
    if (lastBeat !== beat) {
      lastBeat = beat;
      for (const offset of [0, beat % 4 === 0 ? -12 : 12]) {
        const osc = ctx.createOscillator(),
          env = ctx.createGain();
        osc.type = wave;
        const midi = notes[beat % 8] + offset + [0, 5, -2, 3][Math.floor(beat / 16) % 4];
        osc.frequency.value = 440 * 2 ** ((midi - 69) / 12);
        env.gain.setValueAtTime(0.001, now);
        env.gain.exponentialRampToValueAtTime(0.16, now + 0.018);
        env.gain.exponentialRampToValueAtTime(0.001, now + period / 22);
        osc.connect(env).connect(master);
        osc.start();
        osc.stop(now + period / 22 + 0.01);
      }
    }
    return t('fm' + station) + (w.tick - spokenAt < 180 ? ' · ' + t(news) : '');
  };
}
