// What the button with the name of the car shows: the full name, the plate, whose the
// car is and the work done on it. Nothing here changes the car.
import { numberPlate } from './car-market.js';
import { ownedModels } from './car-services.js';
import { bodyType, hasPilot, neighborhoodModels } from './drivetrain.js';
import { usesFuel } from './fuel.js';
import { fuelFacts } from './fuel-ui.js';
import { neonSettings, services, vinyls, workshopParts } from './speedway.js';

export const hasInfo = (c) => !!c && c.type !== 'bike' && c.type !== 'bus';

// Whose car it is, as a key of the strings, and whether it is the player's own.
export function ownership(c, p) {
  if (c.owner === p.id) return { key: 'carYours', own: true };
  if (c.owner) return { key: 'carOfPlayer', by: c.owner };
  if (c.loan) return { key: c.rental ? 'carHired' : 'carLent' };
  return { key: c.stolen ? 'carStolen' : 'carNotYours' };
}

// A new model with a brand in its name goes here too. The plain city cars have none.
const brands = {
  honda: ['vezel'],
  mitsubishi: ['lancer', 'pajero'],
  toyota: ['supra', 'hilux'],
  nissan: ['gtr'],
  mazda: ['rx7'],
  lamborghini: ['lamborghini'],
  ferrari: ['ferrari'],
  ford: ['fordGT', 'mustang', 'boss429', 'maverick'],
  porsche: ['cayenne', 'singer'],
  bentley: ['bentayga'],
  bugatti: ['atlantic'],
  bmw: ['bmw507'],
  aston: ['zagato'],
  rolls: ['dawn'],
  jaguar: ['eType'],
  chevrolet: ['deluxe', 'opala'],
  jeep: ['willys'],
  volkswagen: ['beetleBlack', 'beetleGreen'],
  tesla: ['tesla', 'model3', 'modely', 'cybertruck'],
};
export const brandOf = (type) => Object.keys(brands).find((brand) => brands[brand].includes(type));

// The models of that brand the player owns, also those in the garage or on a tow truck.
// A room only sends the nearby cars, so its server sends the list of models.
export function sameBrand(w, p, c) {
  const brand = brandOf(bodyType(c));
  return { brand, models: brand ? [...new Set([...ownedModels(w, p), ...(p.ownedModels ?? [])])].filter((type) => brandOf(type) === brand) : [] };
}

// Parts in the order of the workshop. Some models leave the factory with one.
export function upgrades(c) {
  const mods = c.mods ?? {}, list = [];
  for (const part of Object.keys({ ...services, ...workshopParts })) {
    const fitted = part === 'autopilot' ? hasPilot(c) : mods[part];
    if (!fitted) continue;
    const factory = (part === 'autopilot' && !mods.autopilot) || (part === 'turbo' && Object.hasOwn(neighborhoodModels, c.type));
    list.push({ part, factory });
  }
  if (mods.vinyl?.pattern) list.push({ part: 'vinyl', factory: false });
  return list;
}

export function createCarInfo({ dialog, element, button, close, t, modelName }) {
  return (w, p, c) => {
    dialog('carInfo');
    const sheet = element('div'), about = element('dl', '', sheet);
    sheet.id = 'car-info';
    sheet.className = 'info-sheet';
    const fact = (label, value, name) => {
      element('dt', t(label), about);
      const answer = element('dd', value, about);
      answer.className = name;
      return answer;
    };
    fact('carName', modelName({ ...c, type: bodyType(c) }), 'name');
    fact('carPlate', numberPlate(c), 'plate');
    const { key, own, by } = ownership(c, p);
    const whose = fact('carOwned', t(own ? 'carYes' : 'carNo'), 'whose');
    whose.classList.toggle('own', !!own);
    element('small', t(key) + (w.players[by]?.name ? ' · ' + w.players[by].name : ''), whose);
    if (!own) {
      const { brand, models } = sameBrand(w, p, c);
      const same = fact('carBrand', brand ? t(models.length ? 'carYes' : 'carNo') : '—', 'brand');
      element('small', !brand ? t('brandNone')
        : models.length ? t('brandOwned') + models.map((type) => modelName({ type })).join(', ')
        : t('brandMissing').replace('{brand}', t('brand_' + brand)), same);
    }
    if (w.fuel && usesFuel(c))
      for (const [label, value] of fuelFacts(c, t)) element('dt', label, about), element('dd', value, about);
    const fitted = upgrades(c);
    element('h3', t('carUpgrades') + (fitted.length ? ' · ' + fitted.length : ''), sheet);
    if (!fitted.length) element('p', t('carStock'), sheet);
    else {
      const list = element('ul', '', sheet);
      for (const { part, factory } of fitted) {
        const row = element('li', '', list);
        const name = element('strong', t(part), row);
        if (factory) element('em', t('carFactory'), name);
        const neon = part === 'neon' && neonSettings(c.mods.neon);
        const electric = /^turbo/.test(part) && hasPilot(c) && !c.mods.autopilot;
        element('small', neon ? t(neon.on ? 'neonOn' : 'neonOff') + ' · ' + neon.color.toUpperCase()
          : part === 'vinyl' ? t(vinyls[c.mods.vinyl.pattern]) + ' · ' + c.mods.vinyl.ink.toUpperCase()
          : t(part + (electric ? 'Electric' : 'Effect')), row);
      }
    }
    const ok = button('OK', close, undefined, 'Enter');
    ok.className = 'main';
    ok.focus({ focusVisible: false, preventScroll: true });
  };
}
