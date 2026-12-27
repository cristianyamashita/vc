import { classics, maverickPaints } from './classics.js';
// Road speeds in km/h. Use the same body variant in the renderer, the
// local simulation and a headless room, including for existing saves.
export const sedanColors = { white: 0xf8f9fc, red: 0xc31121, black: 0x10131a };
export const modelYColors = { silver: 0x939ba3, blue: 0x174379, ...sedanColors };
export const vezelColors = { black: 0x12141b, red: 0xbc0923 };
export const hiluxColors = {
  graphite: 0x50545c,
  white: 0xf1f2ef,
  black: 0x101218,
  red: 0xc91623,
  blue: 0x13589e,
  silver: 0xaeb6be,
  green: 0x21564a,
  sand: 0xc8ac80,
  orange: 0xe55a0e,
};
// The first paint of each model is also its showroom finish.
export const sportsPaints = {
  lancer: { ...sedanColors, blue: 0x143c94, silver: 0xa6acb3, yellow: 0xf9c51a },
  supra: { red: 0xe10e15, white: 0xf3f0e9, black: 0x12141c, silver: 0xa6abb2, orange: 0xff610c, blue: 0x084da2 },
  gtr: { blue: 0x154cae, silver: 0xa8aeb7, ...sedanColors, graphite: 0x555664 },
  rx7: { yellow: 0xffbf02, ...sedanColors, blue: 0x204597, silver: 0xa9abad },
};
const workshop = { hilux: hiluxColors, maverick: maverickPaints, ...sportsPaints };
export const canRepaint = (type) => Object.hasOwn(workshop, type);
const palettes = { model3: sedanColors, modely: modelYColors, vezel: vezelColors, ...workshop };
export const paintOptions = (type) => (Object.hasOwn(palettes, type) ? palettes[type] : null);
export const isModel3 = (type) => type === 'tesla' || type === 'model3';
export const isTesla = (c) => isModel3(c?.type) || c?.type === 'modely' || c?.type === 'cybertruck';
export const hasPilot = (c) => isTesla(c) || !!c?.mods?.autopilot;
export const resistance = (c) => (c.mods?.armor ? 1.5 : 1);
export const isTruck = (c) => c?.type === 'boxTruck' || c?.type === 'flatbed';
export const isHeavy = (c) => c.type === 'bus' || isTruck(c);
// One parked example of each special model in the compact districts.
// The factory twin turbos use the workshop boost, already fitted at spawn.
export const neighborhoodModels = {
  ...classics,
  bentayga: {
    id: 'bentayga-s', mass: 2.415,
    color: 0x393a41, length: 5.144, width: 2.01, height: 1.728, wheelbase: 2.995, track: 1.695,
    fast: 290 / 1.2, pull: 6.2, corner: 12.8, brake: 18.5, layout: 'sportUtility',
  },
  cayenne: {
    id: 'cayenne-gts', mass: 2.22,
    color: 0xdb001d, length: 4.93, width: 1.989, height: 1.654, wheelbase: 2.895, track: 1.689,
    fast: 275 / 1.2, pull: 6.35, corner: 13.7, brake: 19.5, layout: 'sportUtility',
  },
  pajero: {
    id: 'pajero-exceed', mass: 2.07,
    color: 0xb8b6ad, length: 4.72, width: 1.785, height: 1.875, wheelbase: 2.725, track: 1.48,
    fast: 210 / 1.2, pull: 4.9, corner: 10.2, brake: 15.5, layout: 'utility',
  },
};

export const premiumModels = {
  lamborghini: { color: 0xff7900, fast: 355 },
  ferrari: { color: 0xe41722, fast: 340 },
  hilux: { color: hiluxColors.graphite, fast: 220 },
  fordGT: { color: 0x095cce, fast: 347 },
  mustang: { color: 0xe9541e, fast: 320 },
};
export const isCoupe = (type) =>
  (type !== 'hilux' && Object.hasOwn(premiumModels, type)) ||
  (type !== 'lancer' && Object.hasOwn(sportsPaints, type));
export const isSport = (type) => type === 'sport' || type === 'tesla' || type === 'lancer' || isCoupe(type);
const speeds = {
  boxTruck: { slow: 55, fast: 115 },
  flatbed: { slow: 55, fast: 110 },
  bus: { slow: 50, fast: 90 },
  moto: { slow: 80, fast: 172.8 },
  vezel: { slow: 80, fast: 180 },
  modely: { slow: 80, fast: 210 },
  model3: { slow: 80, fast: 230 },
  tesla: { slow: 80, fast: 250 },
  cybertruck: { slow: 80, fast: 210 },
  suv: { slow: 70, fast: 180 },
  taxi: { slow: 75, fast: 190 },
  car: { slow: 80, fast: 210 },
  sport: { slow: 80, fast: 250 },
  lancer: { slow: 80, fast: 255 },
  supra: { slow: 80, fast: 285 },
  gtr: { slow: 80, fast: 315 },
  rx7: { slow: 80, fast: 270 },
};
for (const [type, { fast }] of Object.entries({ ...premiumModels, ...neighborhoodModels })) speeds[type] = { slow: 80, fast };

export function vehicleHash(id) {
  let hash = 0;
  for (const ch of id || '') hash = (31 * hash + ch.charCodeAt(0)) >>> 0;
  return hash;
}

export function bodyType(car) {
  if (car.sedan) return 'car';
  if (car.police) return 'car';
  return car.type === 'car' && car.id && vehicleHash(car.id) % 3 === 0 ? 'suv' : car.type;
}

// Gameplay configurations, not specifications for a particular production year.
// front is the static front axle load, bias the fraction of drive torque sent there.
const layouts = {
  fwd: { drive: 'FWD', front: 0.62, bias: 1, height: 0.52 },
  rearEngine: { drive: 'RWD', front: 0.39, bias: 0, height: 0.47 },
  rwd: { drive: 'RWD', front: 0.46, bias: 0, height: 0.46 },
  awd: { drive: 'AWD', front: 0.51, bias: 0.43, height: 0.5 },
  sportUtility: { drive: 'AWD', front: 0.54, bias: 0.4, height: 0.65 },
  utility: { drive: 'AWD', front: 0.54, bias: 0.48, height: 0.71 },
};

const driveByBody = {
  car: 'fwd', taxi: 'fwd', vezel: 'fwd',
  sport: 'rwd', model3: 'rwd', mustang: 'rwd', ferrari: 'rwd', fordGT: 'rwd', supra: 'rwd', rx7: 'rwd',
  tesla: 'awd', lamborghini: 'awd', lancer: 'awd', gtr: 'awd',
  suv: 'utility', hilux: 'utility', cybertruck: 'utility', modely: 'utility',
};

export function axleLayout(c) {
  const type = bodyType(c);
  return layouts[neighborhoodModels[type]?.layout ?? driveByBody[type]];
}

// The taxi and stainless pickup use fixed body materials.
export const canWrap = (c) => isCar(c) && !isHeavy(c) && !['taxi', 'cybertruck'].includes(c.type);
export const bareSteel = 0xb9bdc0; // of a Cybertruck nobody painted
export function paintOf(c) {
  const type = bodyType(c), paints = paintOptions(type);
  return (
    c.bodyColor ??
    (paints && paints[Object.hasOwn(paints, c.paint) ? c.paint : Object.keys(paints)[0]]) ??
    neighborhoodModels[type]?.color ??
    premiumModels[type]?.color ??
    (c.type === 'tesla'
      ? 0xf5f6f8
      : c.type === 'cybertruck'
        ? bareSteel
        : c.police
          ? 0xf0f2f6
          : type === 'taxi'
            ? 0x15232f
            : c.loan
              ? 0x246895
              : [0x10404b, 0xb82118, 0xdedfd9, 0x284f80, 0x28323f, 0xdca137][vehicleHash(c.id) % 6])
  );
}

export function gearLimits(car) {
  const gears = speeds[bodyType(car)];
  if (!gears || !car.mods?.turbo) return gears;
  return { slow: gears.slow * 1.2, fast: gears.fast * (car.mods.turbo2 ? 1.32 : 1.2) };
}

export function isCar(c) {
  return c.type !== 'moto' && !!gearLimits(c);
}

export function selectedGear(car) {
  return car.v < -0.05 ? 'R' : car.fast ? 2 : 1;
}

export function gearText(gear) {
  return gear === 'R' ? 'R' : 'D' + gear;
}

// The engine sound shifts through more gears than the simulation has. While it
// plays, the needle of the car that is heard follows it: 1 is the redline.
export const tachometer = { id: null, rev: 0 };

export function instruments(car) {
  const sport = isSport(car.type);
  const speed = Math.abs(car.v) * 3.6;
  const gear = selectedGear(car);
  const gears = gearLimits(car);
  const limit = gear === 'R' ? 40 : gear === 2 ? gears.fast : gears.slow;
  const redline = sport ? 7900 : 6500;
  const rolling = Math.max(sport ? 950 : 800, redline * Math.min(1, speed / limit));
  const rpm = rolling + (redline - rolling) * (car.rev || car.wheelspin || 0);
  if (car.id && car.id === tachometer.id) return { speed, rpm: redline * tachometer.rev, gear };
  return { speed, rpm, gear };
}
