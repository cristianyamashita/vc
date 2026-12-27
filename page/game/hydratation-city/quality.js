import { clamp } from './world.js';

const profiles = {
  low: {
    scale: 0.75,
    dpr: 1,
    shadows: false,
    bloom: false,
    wet: false,
    sky: false,
    reflections: false,
    wind: false,
    animation: false,
  },
  balanced: {
    scale: 1,
    dpr: 1.25,
    shadows: true,
    bloom: false,
    wet: false,
    sky: true,
    reflections: true,
    wind: false,
    animation: true,
  },
  high: {
    scale: 1,
    dpr: 1.6,
    shadows: true,
    bloom: true,
    wet: true,
    sky: true,
    reflections: true,
    wind: true,
    animation: true,
  },
  ultra: {
    scale: 1,
    dpr: 2,
    shadows: true,
    bloom: true,
    wet: true,
    sky: true,
    reflections: true,
    wind: true,
    animation: true,
  },
};
export const levels = ['auto', ...Object.keys(profiles)];
export const switches = Object.keys(profiles.high).slice(2);
// A missing override always follows the preset. Validate restored preferences
// before using them to allocate textures or control shader loops.
export const advanced = {
  renderScale: [70, 85, 100, 115, 125],
  shadowPixels: [1024, 2048, 4096],
  reflectionPixels: [64, 128, 256, 512],
  contactSamples: [0, 6, 12, 20],
  bloomPower: [50, 75, 100, 125, 150],
  surfaceDetail: [0, 1],
};
export function restoreGraphics(settings, reset = false) {
  for (const [key, choices] of Object.entries(advanced))
    if (reset || !choices.includes(settings[key])) delete settings[key];
}
// What Automatic stands for on this computer. gauge.js finds it out.
export const autoLevel = (settings) => (profiles[settings.tested?.level] ? settings.tested.level : 'high');
export function preset(settings, key) {
  restoreGraphics(settings, true);
  settings.quality = key;
  for (let k of switches) settings[k] = (profiles[key] || profiles[autoLevel(settings)])[k];
}
// Under Automatic a new result also moves the switches, except for those that
// somebody changed by hand.
export function adopt(settings, tested) {
  const before = profiles[autoLevel(settings)];
  settings.tested = tested;
  if (settings.quality !== 'auto') return;
  const after = profiles[autoLevel(settings)];
  for (const k of switches) if (settings[k] === before[k]) settings[k] = after[k];
}
// The settings as the drawing sees them: Automatic arrives as the level it
// stands for, with `adaptive` set. While gauge.js times a level, `trial` holds
// it and the player's own choices are left out.
export function drawnSettings(settings) {
  const seen = Object.create(settings, {
    trial: { value: null, writable: true },
    adaptive: { get: () => !seen.trial && settings.quality === 'auto' },
    quality: { get: () => seen.trial ?? (settings.quality === 'auto' ? autoLevel(settings) : settings.quality) },
  });
  for (const k of switches)
    Object.defineProperty(seen, k, { get: () => (seen.trial ? profiles[seen.trial] : settings)[k] });
  for (const k of Object.keys(advanced))
    Object.defineProperty(seen, k, { get: () => (seen.trial ? undefined : settings[k]) });
  return seen;
}

// Frame time only affects presentation. Use hysteresis to avoid changing
// resolution every time the player rounds a corner.
export function adaptiveQuality() {
  let scale = 1,
    elapsed = 0,
    previous,
    slow = 0;
  return (settings, fps, delta) => {
    const level = settings.quality, choice = level + !!settings.adaptive;
    const profile = profiles[level] || profiles.high;
    if (previous !== choice) {
      scale = profile.scale;
      previous = choice;
      elapsed = slow = 0;
    }
    if (settings.adaptive) {
      elapsed += delta;
      if (elapsed > 1.75 && fps > 0) {
        slow = fps < 28 ? slow + 1 : 0;
        scale = clamp(scale + (slow >= 2 ? -0.13 : fps > 48 ? 0.055 : 0), 0.53, profile.scale);
        elapsed = 0;
      }
    } else scale = profile.scale;
    // Supersampling changes the buffer only. Do not change fog, LOD or range.
    const ratio = Math.min(devicePixelRatio, profile.dpr) * scale * ((settings.renderScale ?? 100) / 100);
    return {
      ratio,
      scale,
      ultra: level === 'ultra',
      shadowSize: settings.shadowPixels ?? (level === 'ultra' ? 4096 : scale < 0.8 || level === 'balanced' ? 1024 : 2048),
      far: scale < 0.8 ? 950 : level === 'ultra' ? 4200 : 2300,
    };
  };
}
