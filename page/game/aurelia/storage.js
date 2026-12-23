import { makeWorld } from './world.js';
import { newGame, validGame, validSettlement, capacity } from './rules.js';
import { initPolitics, needsFrontier, registerCapitals, ids } from './realms.js';

export const keys = {
  game: 'vc.aurelia.game.v1',
  prefs: 'vc.aurelia.prefs.v1',
  lang: 'app_lang',
  theme: 'app_theme',
};
export function read(key) {
  try {
    return localStorage.getItem(keys[key]);
  } catch {
    return null;
  }
}
export function save(key, value) {
  try {
    localStorage.setItem(keys[key], typeof value === 'string' ? value : JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function preferences() {
  let data = {};
  try {
    data = JSON.parse(read('prefs')) || {};
  } catch {}
  return {
    sound: data.sound !== false,
    music: Number.isFinite(data.music) ? Math.max(0, Math.min(100, data.music)) : 46,
    ambience: Number.isFinite(data.ambience) ? Math.max(0, Math.min(100, data.ambience)) : 32,
    effects: Number.isFinite(data.effects) ? Math.max(0, Math.min(100, data.effects)) : 55,
    light: ['day', 'dusk', 'night'].includes(data.light) ? data.light : 'day',
    grid: !!data.grid,
    weather: data.weather === 'rain' ? 'rain' : 'clearSky',
    quality: ['auto', 'high', 'eco'].includes(data.quality) ? data.quality : 'auto',
  };
}
export function restoreGame(raw) {
  if (raw)
    try {
      const g = JSON.parse(raw);
      let world = makeWorld(g.seed, g.politics?.extended === true);
      // Upgrade a pre-diplomacy save in memory. Its original is left
      // untouched until the first successful player order.
      if (!Object.hasOwn(g, 'politics') && validSettlement(g, world)) {
        if (needsFrontier(g, world)) world = makeWorld(g.seed, true);
        initPolitics(g, world);
      }
      const s = g.politics;
      if (s && !Object.hasOwn(s, 'cities') && Array.isArray(s.crowns)) {
        // In the earlier diplomacy rules, a siege won tribute only. No
        // historical siege changes borders retroactively or revokes a win.
        if (
          !validSettlement(g, world) ||
          !s.crowns.every((i) => ids.includes(i)) ||
          new Set(s.crowns).size !== s.crowns.length ||
          s.realms[0].capital !== '0,0'
        )
          return null;
        registerCapitals(g);
        for (const m of s.marches) m.origin = s.realms[m.from].capital;
        for (const r of s.realms.slice(1)) {
          if (!Number.isInteger(r.pop) || r.pop < 2 || r.pop > 200 || world.get(r.capital)?.ring < 4)
            return null;
          // The old AI used its own housing allowance. Keep residents
          // who relied on it in the original town hall, even after a siege.
          const extra = r.pop - capacity(r);
          if (extra > 0) r.buildings[r.capital].legacyBeds = extra;
        }
        delete s.crowns;
      }
      if (validGame(g, world)) return { world, g, saveStatus: 'saved' };
    } catch {}
  return null;
}
export function loadGame() {
  const raw = read('game'),
    saved = restoreGame(raw);
  if (saved) return saved;
  const world = makeWorld(),
    g = newGame(world);
  return { world, g, saveStatus: raw ? 'invalidSave' : save('game', g) ? 'saved' : 'noSave' };
}
