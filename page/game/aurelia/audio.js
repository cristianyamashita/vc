// Music is streamed. Short construction and resource effects reuse the
// collection's CC0 recordings (see ../voxelcraft/audio/CREDITS.md).
const files = {
  select: 'click_1',
  build: 'place_wood_1',
  foundCity: 'pact',
  conquest: 'horn',
  defeat: 'horn',
  upgrade: 'craft_1',
  clear: 'break_wood_1',
  demolish: 'break_stone_2',
  annex: 'panel_open_1',
  turn: 'panel_close_1',
  trade: 'coins_2',
  exchange: 'coins_2',
  route: 'coins_1',
  gift: 'coins_1',
  ally: 'pact',
  renounce: 'door_close_1',
  war: 'horn',
  summon: 'horn',
  peace: 'pact',
  mediate: 'pact',
  decline: 'panel_close_1',
  march: 'march',
  hire: 'craft_2',
  fortify: 'place_wood_1',
  recall: 'door_open_1',
  battle: 'arrow_hit_1',
  strike: 'strike',
  parry: 'parry',
  envoy: 'envoy',
  research: 'pickup_1',
  advance: 'sleep_1',
  choose: 'coins_1',
  win: 'sleep_1',
  undo: 'place_soft_2',
  forest: 'break_wood_2',
  river: 'swim_1',
  meadow: 'step_grass_2',
  goldVein: 'coins_1',
  oreVein: 'place_stone_1',
  ruin: 'pickup_2',
};
const courtAudio = new Set(['pact', 'horn', 'march', 'strike', 'parry', 'envoy']);
// Keep the music continuous while the valley switches soundscapes. Only
// request a recording on its first use, after a gesture has enabled audio.
function landscape() {
  const tracks = new Map();
  let transition = 0;
  function stop() {
    cancelAnimationFrame(transition);
    for (const track of tracks.values()) {
      track.pause();
      track.volume = 0;
    }
  }
  function mix(name, amount) {
    cancelAnimationFrame(transition);
    if (!amount) {
      stop();
      return;
    }
    if (!tracks.has(name)) {
      const track = new Audio('./audio/' + name + '.mp3');
      track.loop = true;
      track.volume = 0;
      tracks.set(name, track);
    }
    const current = tracks.get(name);
    if (current.paused) current.play().catch(() => {});
    const start = performance.now();
    const levels = Array.from(tracks.values(), (a) => [a, a.volume]);
    const fade = (t) => {
      const f = Math.max(0, Math.min(1, (t - start) / 860));
      for (const [track, from] of levels) {
        const to = track === current ? amount : 0;
        track.volume = Math.min(1, Math.sqrt((1 - f) * from * from + f * to * to));
        if (f === 1 && !to) track.pause();
      }
      if (f < 1) transition = requestAnimationFrame(fade);
    };
    transition = requestAnimationFrame(fade);
  }
  return { mix, stop };
}

export function acoustics(settings) {
  const tune = new Audio('./audio/valley.mp3');
  tune.loop = true;
  tune.preload = 'none';
  const ambience = landscape();
  let unlocked = false,
    winter = false;
  const buffers = new Map(),
    playing = new Set();
  function sync() {
    tune.volume = settings.music / 100;
    if (!unlocked || !settings.sound || document.hidden || !settings.music) {
      tune.pause();
    } else if (tune.paused) tune.play().catch(() => {});
    const audible = unlocked && settings.sound && !document.hidden;
    const name = settings.weather === 'rain' && !winter ? 'rain' : settings.light === 'night' ? 'night' : 'day';
    ambience.mix(name, audible ? (settings.ambience / 100) * (winter ? 0.39 : 1) : 0);
    if (!audible) for (const item of playing) item.pause();
  }
  function resume() {
    if (!unlocked || (settings.music && settings.sound && tune.paused)) {
      unlocked = true;
      sync();
    }
  }
  function play(name) {
    if (!settings.sound || !settings.effects || !unlocked || !files[name]) return;
    const file = files[name];
    let a = buffers.get(file);
    if (!a) {
      a = new Audio((courtAudio.has(file) ? './audio/' : '../voxelcraft/audio/') + file + '.mp3');
      buffers.set(file, a);
      a.onended = a.onpause = () => playing.delete(a);
    }
    a.volume =
      (settings.effects / 100) *
      (name === 'select' ? 0.18 : name === 'turn' ? 0.27 : ['strike', 'parry'].includes(name) ? 0.37 : 0.48);
    a.currentTime = 0;
    playing.add(a);
    a.play().catch(() => playing.delete(a));
  }
  window.addEventListener('pointerdown', resume, { capture: true, passive: true });
  window.addEventListener('keydown', resume, true);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => {
    tune.pause();
    ambience.stop();
  });
  window.addEventListener('pageshow', sync);
  return {
    play,
    sync,
    season(value) {
      const snowy = value === 3;
      if (winter !== snowy) {
        winter = snowy;
        sync();
      }
    },
  };
}
