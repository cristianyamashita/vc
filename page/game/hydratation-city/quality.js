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
export function preset(settings, key) {
  settings.quality = key;
  for (let k of switches) settings[k] = (profiles[key] || profiles.high)[k];
}

// Frame time only affects presentation. Use hysteresis to avoid changing
// resolution every time the player rounds a corner.
export function adaptiveQuality() {
  let scale = 1,
    elapsed = 0,
    previous,
    slow = 0;
  return (settings, fps, delta) => {
    const level = settings.quality || 'auto';
    if (previous !== level) {
      scale = 1;
      previous = level;
      elapsed = slow = 0;
    }
    let profile = profiles[level] || profiles.high;
    if (level === 'auto') {
      elapsed += delta;
      if (elapsed > 1.75 && fps > 0) {
        slow = fps < 28 ? slow + 1 : 0;
        scale = clamp(scale + (slow >= 2 ? -0.13 : fps > 48 ? 0.055 : 0), 0.53, 1);
        elapsed = 0;
      }
    } else scale = profile.scale;
    const ratio = Math.min(devicePixelRatio, profile.dpr) * scale;
    return {
      ratio,
      scale,
      ultra: level === 'ultra',
      shadowSize: level === 'ultra' ? 4096 : scale < 0.8 || level === 'balanced' ? 1024 : 2048,
      far: scale < 0.8 ? 950 : level === 'ultra' ? 4200 : 2300,
    };
  };
}
