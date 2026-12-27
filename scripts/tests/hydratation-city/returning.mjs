// Opens the pages of a test as somebody who has been to the city before, so
// the questions of the first visit do not stand in front of the game. Their
// computer was tested too, so Automatic means the same level on every machine.
import { version } from '../../../page/game/hydratation-city/gauge.js';
const known = (tested) => {
  const key = 'vc.hydratationCity.prefs.v1';
  try {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ tested }));
  } catch {
    // A blank page has no storage.
  }
};
export function returning(browser) {
  for (const make of ['newContext', 'newPage']) {
    const open = browser[make].bind(browser);
    browser[make] = async (...options) => {
      const target = await open(...options);
      await target.addInitScript(known, { version, level: 'high' });
      return target;
    };
  }
  return browser;
}
