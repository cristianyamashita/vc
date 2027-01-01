import { canRepaint, canWrap, hasPilot, paintOptions } from './drivetrain.js';
import { services, workshopParts, parseNeon, neonSettings, parseWrap, applyWrap } from './speedway.js';

const prices = { ...services, ...workshopParts };
// Stable bits let the room validate and price a whole selection in one command.
const items = [...Object.keys(prices), 'bodyTone', 'vinyl'];

function remember(p, car, changes) {
  if (p.lastTuning?.id !== car.id) p.lastTuning = { id: car.id, type: car.type, work: {} };
  // A later car may need the base turbo even if this one already had it.
  if (changes.turbo2) p.lastTuning.work.turbo = true;
  Object.assign(p.lastTuning.work, changes);
}

export function rememberNeon(p, car, kit) {
  remember(p, car, { neon: kit });
}

export function repeatOptions(p, car) {
  const last = p.lastTuning;
  if (!last || last.id === car.id) return [];
  const rows = [];
  items.forEach((part, i) => {
    if (!Object.hasOwn(last.work, part)) return;
    const value = last.work[part];
    const finish = part === 'bodyTone' || part === 'vinyl';
    const fitted = !finish && (car.mods?.[part] || (part === 'autopilot' && hasPilot(car)));
    const blocked = finish && !canWrap(car) ? 'notCompatible'
      : fitted && part !== 'neon' ? 'installed' : null;
    rows.push({ part, value, bit: 1 << i, blocked, price: fitted || finish ? 0 : prices[part] });
  });
  return rows;
}

function repeat(p, car, key) {
  if (!/^fit-copy-[1-9]\d{0,3}$/.test(key)) return 'busy';
  const mask = Number(key.slice(9));
  const selected = repeatOptions(p, car).filter(row => !row.blocked && (mask & row.bit));
  if (selected.reduce((bits, row) => bits | row.bit, 0) !== mask) return 'busy';
  const work = Object.fromEntries(selected.map(row => [row.part, row.value]));
  if (work.turbo2 && !work.turbo && !car.mods?.turbo) return 'busy';
  const total = selected.reduce((sum, row) => sum + row.price, 0);
  if (total > p.cash) return 'poor';

  for (const { part, value } of selected) {
    if (part === 'bodyTone') {
      car.bodyColor = value;
      delete car.paint;
    } else if (part === 'vinyl' && !value) {
      if (car.mods) delete car.mods.vinyl;
    } else (car.mods ??= {})[part] = value;
  }
  p.cash -= total;
  remember(p, car, work);
  return 'tuningApplied';
}

export function fit(p, car, key) {
  if (key.startsWith('fit-copy-')) return repeat(p, car, key);
  const kit = parseNeon(key);
  const part = kit ? 'neon' : key.slice(4);
  if (part.startsWith('paint-') && canRepaint(car.type)) {
    const paint = part.slice(6);
    if (!Object.hasOwn(paintOptions(car.type), paint)) return 'busy';
    car.paint = paint;
    delete car.bodyColor;
    remember(p, car, { bodyTone: paintOptions(car.type)[paint] });
    return 'repainted';
  }
  const wrap = parseWrap(key, p.sign);
  if (wrap && canWrap(car)) {
    applyWrap(car, wrap);
    delete p.sign;
    remember(p, car, { bodyTone: wrap.bodyColor, vinyl: car.mods?.vinyl ?? null });
    return 'repainted';
  }
  if (part === 'turbo2' && !car.mods?.turbo) return 'busy';
  if (!Object.hasOwn(prices, part) || car.mods?.[part] || (part === 'autopilot' && hasPilot(car)))
    return 'busy';
  if (p.cash < prices[part]) return 'poor';
  (car.mods ??= {})[part] = kit ?? true;
  p.cash -= prices[part];
  remember(p, car, { [part]: part === 'neon' ? neonSettings(kit) : true });
  return 'installed';
}
