// Road speeds in km/h. Use the same body variant in the renderer, the
// local simulation and a headless room, including for existing saves.
export const sedanColors = { white: 0xf8f9fc, red: 0xc31121, black: 0x10131a };
export const modelYColors = { silver: 0x939ba3, blue: 0x174379, ...sedanColors };
export const vezelColors = { black: 0x12141b, red: 0xbc0923 };
const dealerPaints = { model3: sedanColors, modely: modelYColors, vezel: vezelColors };
export const paintOptions = (type) => (Object.hasOwn(dealerPaints, type) ? dealerPaints[type] : null);
export const isModel3 = (type) => type === 'tesla' || type === 'model3';
export const isTesla = (c) => isModel3(c?.type) || c?.type === 'modely' || c?.type === 'cybertruck';
export const hasPilot = (c) => isTesla(c) || !!c?.mods?.autopilot;
export const resistance = (c) => (c.mods?.armor ? 1.5 : 1);
export const isTruck = (c) => c?.type === 'boxTruck' || c?.type === 'flatbed';
export const isHeavy = (c) => c.type === 'bus' || isTruck(c);
export const premiumModels = {
  lamborghini: { color: 0xff7900, fast: 355 },
  ferrari: { color: 0xe41722, fast: 340 },
  hilux: { color: 0xf1f2ef, fast: 220 },
  fordGT: { color: 0x095cce, fast: 347 },
  mustang: { color: 0xe9541e, fast: 320 },
};
export const isCoupe = (type) => type !== 'hilux' && Object.hasOwn(premiumModels, type);
export const isSport = (type) => type === 'sport' || type === 'tesla' || isCoupe(type);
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
};
for (const [type, { fast }] of Object.entries(premiumModels)) speeds[type] = { slow: 80, fast };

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

export function gearLimits(car) {
  const gears = speeds[bodyType(car)];
  if (!gears || !car.mods?.turbo) return gears;
  return { slow: gears.slow * 1.2, fast: gears.fast * 1.2 };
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

export function instruments(car) {
  const sport = isSport(car.type);
  const speed = Math.abs(car.v) * 3.6;
  const gear = selectedGear(car);
  const gears = gearLimits(car);
  const limit = gear === 'R' ? 40 : gear === 2 ? gears.fast : gears.slow;
  const rpm = Math.max(sport ? 950 : 800, (sport ? 7900 : 6500) * Math.min(1, speed / limit));
  return { speed, rpm, gear };
}
