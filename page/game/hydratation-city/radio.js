// Three stations with their own songs, host and ads. The song and what is said
// follow the shared clock, so everybody in a room hears about the same.
import { night } from './events.js';
import { broken, lasts, need, needTune, sound, tuneFile } from './sound-bank.js';

const second = 30, songTicks = 90 * second, cycle = 120 * second;
export const songs = [
  ['sunday-tide', 'windows-down'],
  ['rev-limit', 'paint-and-chrome'],
  ['late-edition', 'city-lights'],
];
export const title = (song) => song.replace(/(^|-)(\w)/g, (_, gap, letter) => (gap && ' ') + letter.toUpperCase()).replace(' And ', ' and ');
export const playing = (tick, station) => ({
  song: songs[station - 1][Math.floor(tick / songTicks) % 2],
  at: (tick % songTicks) / second,
});
// Seconds of the two minutes between one weather and the next at which somebody
// talks: the host, an ad and the forecast.
export const talks = [4, 44, 82];
const trips = [[11, 12], [12], [12, 13]], ads = 9;
// The forecast of each station that speaks of the sun or its light. The sun is up
// from 6 to 18, so these are for the day, from the first light on.
const sunlit = [8, 5, 8], daylight = (hour) => hour >= 5 && hour < 17;
// The same news once the stars are out.
const starlit = [13, 13, 14], dark = (hour) => hour >= 18.5 || hour < 5;
const own = (station, n) => ['fm' + station, `fm${station}-${n}`];
export function talk(w, station, part) {
  const turn = Math.floor(w.tick / cycle), { hour } = w;
  if (part === 1) return ['ads', 'ad' + (1 + ((turn + station * 3) % ads))];
  // The host announces what the clock of the weather is about to bring.
  if (part === 2 && (w.soloWeather ?? w.weather) === 'auto') {
    const next = [8, 5, 6, 7][(turn + 1) % 4];
    if (next !== sunlit[station - 1] || daylight(hour)) return own(station, next);
    if (dark(hour)) return own(station, starlit[station - 1]);
    // At dusk a tip that fits any hour, or the name of the station if it was just given.
    return own(station, talk(w, station, 0)[1] === own(station, 12)[1] ? 2 - (turn % 2) : 12);
  }
  const now = [...trips[station - 1]];
  if (station === 2 && night(w)) now.unshift(10);
  if (part === 0) {
    if (w.rain > 0.3) now.unshift(9);
    if (hour >= 5 && hour < 11) now.unshift(3);
    // Good evening is not good night.
    if (hour >= 19 || (hour < 4 && station !== 3)) now.unshift(4);
    now.push(1 + (turn % 2));
  }
  return own(station, now[(turn + station) % now.length]);
}
// What interrupts the programme, and which event it belongs to.
export function breaking(w, station) {
  if (w.ambulances?.length && station !== 2) return { event: 'crash', say: own(station, 10) };
  if (w.tick - w.alarm < 450 && station !== 1) return { event: 'bank' + w.alarm, say: own(station, 11) };
}

export function radio() {
  let player, output, music, host, station = 0, song = null, link = '', wanted = null, tuned = -Infinity;
  let line = null, source = null, last = 0, told = '', crashed = -Infinity, left = [0, -Infinity];
  // A browser lets a page start music only after a touch. Loading the player in
  // it is enough for everything that comes later.
  const touched = () => {
    if (!player) {
      player = new Audio();
      player.preload = 'auto';
      player.load();
    } else if (station && player.paused && link) player.play().catch(() => {});
  };
  window.addEventListener('pointerdown', touched);
  window.addEventListener('keydown', touched);
  function hush() {
    source?.stop();
    source = line = null;
  }
  function off(ctx) {
    if (station) left = [station, ctx?.currentTime ?? 0];
    hush();
    player?.pause();
    station = 0;
    song = null;
  }
  function load(next, at) {
    song = next;
    wanted = { song: next, at };
    needTune(next);
  }
  document.addEventListener('visibilitychange', () => document.hidden && off(output?.context));

  // Returns what the display shows and what the host is saying now.
  return (w, c, { ctx, volume, on, shared, spoken }) => {
    const next = (on && volume > 0 && !document.hidden && c?.fm) || 0;
    if (!ctx || !player || !next) {
      if (station) off(ctx);
      return { title: '' };
    }
    const t = ctx.currentTime;
    if (!output) {
      output = ctx.createGain();
      music = ctx.createGain();
      host = ctx.createGain();
      ctx.createMediaElementSource(player).connect(music).connect(output);
      host.connect(output);
      output.connect(ctx.destination);
    }
    if (next !== station) {
      hush();
      player.pause();
      const back = left[0] === next && t - left[1] < 90;
      station = next;
      last = w.tick;
      tuned = t;
      need('fm' + station);
      const { song: now, at } = playing(w.tick, station);
      load(now, at);
      // The station says its name, unless it was on a moment ago.
      if (!back) line = { say: own(station, 1 + (Math.floor(w.tick / second) % 2)), from: t + 1.2, until: t + 9 };
    }
    // ------------------------------------------------------------ The song
    if (wanted) {
      const file = tuneFile(wanted.song);
      if (file) {
        URL.revokeObjectURL(link);
        player.src = link = URL.createObjectURL(file);
        // The song went on while it was on its way.
        player.currentTime = Math.min(88, wanted.at + (wanted.at ? t - tuned : 0));
        player.play().catch(() => {});
        wanted = null;
      }
    } else if (player.ended) {
      const now = playing(w.tick, station), other = songs[station - 1].find((s) => s !== song);
      tuned = t;
      // In a room the clock decides. Alone it stops with every menu.
      if (shared && now.at < 80) load(now.song, now.at < 3 ? 0 : now.at);
      else load(other, 0);
    } else if (player.duration - player.currentTime < 20) needTune(songs[station - 1].find((s) => s !== song));

    // ------------------------------------------------------- Who is talking
    const was = last % cycle, now = w.tick % cycle, passed = w.tick - last;
    last = w.tick;
    if (passed > 0 && passed < 5 * second) {
      const part = talks.findIndex((at) => was < at * second && now >= at * second);
      if (part >= 0 && !line) line = { say: talk(w, station, part), from: t, until: t + 12 };
      const ahead = talks.findIndex((at) => now < at * second && now > (at - 15) * second);
      if (ahead >= 0) need(talk(w, station, ahead)[0]);
    }
    const news = breaking(w, station);
    if (news && news.event !== told) {
      told = news.event;
      if (news.event !== 'crash' || t - crashed > 120) {
        if (news.event === 'crash') crashed = t;
        if (!line?.ends) line = { say: news.say, from: t + 1, until: t + 15 };
      }
    } else if (!news && told === 'crash') told = '';
    if (line?.ends < t) hush();
    else if (line && !line.ends && t >= line.from) {
      const [pack, id] = line.say, buffer = sound(ctx, pack, id, true);
      if (buffer && !spoken) {
        source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(host);
        source.start();
        line.ends = t + lasts(pack, id) + 0.25;
      } else if (t > line.until || broken(ctx, pack, id)) line = null;
    }
    output.gain.setTargetAtTime(volume * (spoken ? 0.45 : 1), t, 0.12);
    host.gain.value = 1.25;
    music.gain.setTargetAtTime(line?.ends ? 0.24 : 1, t, line?.ends ? 0.1 : 0.4);
    return { title: wanted ? '' : title(song), line: line?.ends ? { pack: line.say[0], id: line.say[1] } : null };
  };
}
