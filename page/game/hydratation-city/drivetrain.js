// Road speeds in km/h. Use the same body variant in the renderer, the
// local simulation and a headless room, including for existing saves.
export const sedanColors = { white: 0xf8f9fc, red: 0xc31121, black: 0x10131a };
export const isTesla = (c) => c?.type === 'tesla' || c?.type === 'model3' || c?.type === 'cybertruck';
export const hasPilot = (c) => isTesla(c) || !!c?.mods?.autopilot;
export const resistance = (c) => (c.mods?.armor ? 1.5 : 1);
export const isTruck = (c) => c?.type === 'boxTruck' || c?.type === 'flatbed';
export const isHeavy = (c) => c.type === 'bus' || isTruck(c);
export const premiumModels = {
  lamborghini: { color: 0xffbb08, fast: 355 },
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

// Gameplay configurations, not specifications for a particular production year.
// front is the static front axle load, bias the fraction of drive torque sent there.
const layouts = {
  fwd: { drive: 'FWD', front: 0.62, bias: 1, height: 0.52 },
  rwd: { drive: 'RWD', front: 0.46, bias: 0, height: 0.46 },
  awd: { drive: 'AWD', front: 0.51, bias: 0.43, height: 0.5 },
  utility: { drive: 'AWD', front: 0.54, bias: 0.48, height: 0.71 },
};

export function axleLayout(c) {
  const type = bodyType(c);
  if (type === 'car' || type === 'taxi') return layouts.fwd;
  if (type === 'suv' || type === 'hilux' || type === 'cybertruck') return layouts.utility;
  if (type === 'tesla' || type === 'lamborghini') return layouts.awd;
  return layouts.rwd;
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
